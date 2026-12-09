// The ZOOM picture made the way register.tsx draw() makes it, for one cut of a fixture:
//   1. the picture (Haiku, mechPrompt) and, beside it, still or motion (mechShowPrompt); a reply that
//      cannot be read is asked once more; keepSourced drops made-up counts
//   2. the check: checkMech + the cover check (mechCoverPrompt)
//   3. when it finds problems, one repair (mechRepairPrompt), kept only when it has fewer problems
// A failure anywhere gives { story: undefined, failed: '<why>' }: the run counts it as a 0, never drops it.
// Latency: shownMs = when the first picture appears; finalMs = when the repaired one would replace it.
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ask } from './llm.js';

/** A variant = a folder with the mod's hooks modules: mod/hooks itself, or a copy made by snap.js. */
export async function loadVariant(dir) {
  const abs = new URL(dir.endsWith('/') ? dir : dir + '/', pathToFileURL(process.cwd() + '/'));
  if (!existsSync(new URL('mech.js', abs))) throw new Error(`no mech.js in ${dir}`);
  const [mech, page, canvas, icons] = await Promise.all(['mech.js', 'page.js', 'canvas.js', 'icons.js'].map((f) => import(new URL(f, abs).href)));
  // This file follows register.tsx draw() by hand. It cannot run a variant's own register.tsx, so a variant that
  // changes the pipeline there (retry, repair, caps) is not measured. Say so loudly.
  const reg = new URL('register.tsx', abs), cur = new URL('../../mod/hooks/register.tsx', import.meta.url);
  const drift = existsSync(reg) && readFileSync(reg, 'utf8') !== readFileSync(cur, 'utf8');
  if (drift) console.warn(`WARNING: ${dir}/register.tsx differs from mod/hooks/register.tsx. The eval runs the pipeline of pipeline.js, which follows mod/hooks. Check that draw() did not change.`);
  // ZOOM2=1: ZOOM v2 (zoom2.js) in place of the v1 prompt, reader and repair; the rest of mech.js is shared.
  const z2 = new URL('zoom2.js', abs);
  let M = mech;
  if (process.env.ZOOM2 === '1') {
    if (!existsSync(z2)) throw new Error(`ZOOM2=1 but no zoom2.js in ${dir}`);
    const z = await import(z2.href);
    M = { ...mech, mechPrompt: z.zoom2Prompt, fitMech: z.fitZoom2, mechRepairPrompt: z.zoom2RepairPrompt, draw2: z.ZOOM2_DRAW };
  }
  return { dir, mech: M, page, canvas, icons, cells: await import(new URL('cells.js', abs).href), drift };
}

export async function makePicture(V, cut, sample) {
  const M = V.mech;
  const input = { task: cut.task, steps: cut.steps, answer: cut.answer, history: cut.history, whole: false, part: cut.part };
  const source = [...input.history, input.task, ...input.steps, input.answer].join('\n');
  const salt = `s${sample}`;
  const usage = { calls: 0, usd: 0 };
  // Token caps and time limits as in register.tsx: a reply the app would cut off is cut off here too.
  const call = async (prompt, extra, maxMs, maxTokens, model) => {
    // The model live ZOOM uses (register.tsx ZOOM_MODEL); ZOOM_MODEL=haiku to test another.
    const r = await ask(model ?? process.env.ZOOM_MODEL ?? 'sonnet', prompt, { system: M.mechSystem, effort: 'low', salt: salt + extra, timeoutMs: maxMs, maxTokens });
    usage.calls++;
    usage.usd += r.usd ?? 0;
    return r;
  };
  // 1. The picture, read with one more try, as register.tsx ask() does.
  const draw = async (prompt, tag) => {
    let ms = 0;
    for (const k of ['', '-again']) {
      // v2 (ZOOM2=1) draws on its own model and limits, as register.tsx does with ZOOM_V2.
      const d = M.draw2 ?? { ms: 30000, tokens: 1500 };
      const r = await call(prompt, tag + k, d.ms, d.tokens, d.model);
      ms += r.ms ?? d.ms;
      if (!r.ok) return { ms, failed: `no answer (${r.reason})` };
      try { return { story: M.keepSourced(M.fitMech(r.text), source), text: r.text, ms }; } catch (err) { if (k) return { ms, failed: `unreadable: ${err.message}` }; }
    }
  };
  const [a, show] = await Promise.all([
    draw(M.mechPrompt(input), 'draw'),
    call(M.mechShowPrompt(input), 'show', 15000, 60).then((r) => ({ show: r.ok ? M.fitShow(r.text) : 'motion', ms: r.ms ?? 15000 })),
  ]);
  const shownMs = Math.max(a.ms, show.ms);
  if (!a.story) return { failed: a.failed, shownMs, usage };
  a.story.show = show.show;
  const first = a.story;
  // 2. The check.
  const done = input.answer !== '';
  const cover = async (story, links, tag) => {
    const c = await call(M.mechCoverPrompt(input, story, links), tag, 15000, 400);
    return { ...(c.ok ? M.fitCover(c.text) : { links: [], problems: [] }), ms: c.ms ?? 15000 };
  };
  const c = await cover(first, undefined, 'cover');
  const problems = [...M.checkMech(first, { done }), ...c.problems];
  let finalMs = shownMs + c.ms;
  if (!problems.length) return { story: first, first, repaired: false, problemsBefore: 0, shownMs, finalMs, usage };
  // 3. One repair, kept only when it has fewer problems.
  const json = a.text.slice(a.text.indexOf('{'), a.text.lastIndexOf('}') + 1);
  const b = await draw(M.mechRepairPrompt(input, json, problems), 'repair');
  finalMs += b.ms;
  if (!b.story) return { story: first, first, repaired: false, repairFailed: b.failed, problemsBefore: problems.length, shownMs, finalMs, usage };
  b.story.show = first.show;
  const c2 = c.links.length ? await cover(b.story, c.links, 'cover2') : { problems: [], ms: 0 };
  finalMs += c2.ms;
  const left = M.checkMech(b.story, { done }).length + c2.problems.length;
  const keep = left < problems.length;
  return { story: keep ? b.story : first, first, repaired: keep, problemsBefore: problems.length, problemsAfter: left, shownMs, finalMs, usage };
}
