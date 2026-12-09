#!/usr/bin/env node
// Does ZOOM add information to WHAT, or say it again?
// For each 'end' cut of the fixtures: draw WHAT (Opus, as register.tsx drawProduct), then ZOOM twice (Haiku):
// "before" without WHAT's words, "after" with them plus one repair when repeatsWhat flags it (as register.tsx).
// A Sonnet judge scores what ZOOM adds over WHAT: 0 the same things, 1 some new, 2 mostly new; and if ZOOM is
// still about the task. Usage: node evals/zoom/what.js [--variant mod/hooks] [--samples 1] [--only t01,t02]
import { readFileSync } from 'node:fs';
import { loadVariant } from './pipeline.js';
import { ask, spend } from './llm.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const V = await loadVariant(arg('variant', 'mod/hooks'));
const P = await import(new URL('product.js', new URL(V.dir.endsWith('/') ? V.dir : V.dir + '/', `file://${process.cwd()}/`)).href);
const M = V.mech;
const samples = Number(arg('samples', 1));
const afterModel = arg('after-model', 'haiku'); // the model that draws the "after" ZOOM
const only = arg('only', '').split(',').filter(Boolean);
const fixtures = JSON.parse(readFileSync(new URL('./data/fixtures.json', import.meta.url), 'utf8'));
const cuts = fixtures.filter((f) => !only.length || only.includes(f.id)).flatMap((f) => f.cuts.filter((c) => c.cut === 'end').map((c) => ({ id: f.id, ...c })));

const json = (t) => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
async function zoom(input, salt, model = 'haiku') {
  for (const k of ['', '-again']) {
    const r = await ask(model, M.mechPrompt(input), { system: M.mechSystem, effort: 'low', salt: salt + k, timeoutMs: 30000, maxTokens: 1500 });
    if (!r.ok) return { failed: r.reason };
    try { return { m: M.fitMech(r.text), text: r.text }; } catch { if (k) return { failed: 'unreadable' }; }
  }
}
const words = (m) => [`title: ${m.title}`, `boxes: ${m.parts.map((p) => p.label).join(' | ')}`, ...m.beats.filter((b) => b.say).map((b) => `- ${b.say}`)].join('\n');
const whatWords = (w) => [`title: ${w.title}`, ...w.stops.map((s) => `- ${s}`)].join('\n');

const JUDGE = (task, w, z) => [
  'A screen shows two pictures about one coding task. The top one, WHAT, shows the product as its user sees it. The one under it, ZOOM, should add what WHAT does not show: what happens inside (code, data, rules, cause, numbers).',
  '<task>', task.slice(0, 1500), '</task>',
  '<what>', w, '</what>',
  '<zoom>', z, '</zoom>',
  'Score how much ZOOM adds over WHAT: 0 = mostly the same things or steps in other words; 1 = some new things; 2 = mostly new things that WHAT does not show.',
  'Also say if ZOOM is still about this task (true/false).',
  'Answer JSON only: {"adds": 0|1|2, "onTask": true|false, "why": "<max 15 words>"}',
].join('\n');
async function judge(task, w, m, salt) {
  const r = await ask('sonnet', JUDGE(task, whatWords(w), words(m)), { system: 'You judge pictures. Answer JSON only.', effort: 'low', salt, timeoutMs: 60000, maxTokens: 200 });
  try { return json(r.text); } catch { return undefined; }
}

async function one(c, s) {
  const files = [...new Set(c.steps.filter((x) => /^(Edit|Write|MultiEdit) /.test(x)).map((x) => x.split(' ').slice(1).join(' ')))];
  const pr = await ask('opus', P.productFlowPrompt({ task: c.task, steps: c.steps, answer: c.answer, history: c.history, files }), { system: M.mechSystem, effort: 'low', salt: `what${s}`, timeoutMs: 120000, maxTokens: 8000 });
  let p;
  try { p = P.fitProductFlow(pr.text); } catch { return { failed: 'no WHAT' }; }
  const what = { title: p.title, stops: p.path.map((x) => x.say) };
  const base = { task: c.task, steps: c.steps, answer: c.answer, history: c.history, whole: false, part: c.part };
  const [a, b0] = await Promise.all([zoom(base, `wz${s}`), zoom({ ...base, what }, `wzw${s}`, afterModel)]);
  if (!a?.m || !b0?.m) return { failed: a?.failed || b0?.failed };
  let b = b0, repaired = false;
  const flags = M.repeatsWhat(b0.m, what);
  if (flags.length) {
    const r = await ask(afterModel, M.mechRepairPrompt({ ...base, what }, b0.text.slice(b0.text.indexOf('{'), b0.text.lastIndexOf('}') + 1), flags), { system: M.mechSystem, effort: 'low', salt: `wzr${s}`, timeoutMs: 30000, maxTokens: 1500 });
    try { const m = M.fitMech(r.text); if (M.repeatsWhat(m, what).length < flags.length) { b = { m }; repaired = true; } } catch {}
  }
  const [ja, jb] = await Promise.all([judge(c.task, what, a.m, `j${s}`), judge(c.task, what, b.m, `j${s}`)]);
  return { what, a: a.m, b: b.m, ja, jb, flagA: M.repeatsWhat(a.m, what).length > 0, flagB: flags.length > 0, repaired };
}

const rows = await Promise.all(cuts.flatMap((c) => Array.from({ length: samples }, (_, s) => one(c, s).then((r) => ({ c, s, ...r })))));
const sum = { n: 0, a: 0, b: 0, a2: 0, b2: 0, a0: 0, b0: 0, offA: 0, offB: 0, flagA: 0, flagB: 0, repaired: 0 };
for (const r of rows) {
  if (r.failed || !r.ja || !r.jb) { console.log(`! ${r.c.id} s${r.s} ${r.failed ?? 'no judge'}`); continue; }
  sum.n++; sum.a += r.ja.adds; sum.b += r.jb.adds;
  sum.a2 += r.ja.adds === 2; sum.b2 += r.jb.adds === 2; sum.a0 += r.ja.adds === 0; sum.b0 += r.jb.adds === 0;
  sum.offA += !r.ja.onTask; sum.offB += !r.jb.onTask; sum.flagA += r.flagA; sum.flagB += r.flagB; sum.repaired += r.repaired;
  console.log(`${r.c.id} s${r.s}  WHAT "${r.what.title}"\n   before ${r.ja.adds}${r.ja.onTask ? '' : ' OFF'}  "${r.a.title}"  ${r.ja.why}\n   after  ${r.jb.adds}${r.jb.onTask ? '' : ' OFF'}  "${r.b.title}"${r.repaired ? ' (repaired)' : ''}  ${r.jb.why}`);
}
const pc = (x) => `${Math.round((100 * x) / sum.n)}%`;
console.log(`\n${sum.n} cases. adds (0-2), mean: before ${(sum.a / sum.n).toFixed(2)}, after ${(sum.b / sum.n).toFixed(2)}`);
console.log(`adds 2 (mostly new): before ${pc(sum.a2)}, after ${pc(sum.b2)}.  adds 0 (same as WHAT): before ${pc(sum.a0)}, after ${pc(sum.b0)}`);
console.log(`off task: before ${sum.offA}, after ${sum.offB}.  repeatsWhat flagged: before ${sum.flagA}, after ${sum.flagB} (repaired ${sum.repaired})`);
console.log(`spend: ${JSON.stringify(spend)}`);
