#!/usr/bin/env node
// Which way of drawing the same story is understood fastest? Render-only: every style draws the same stories
// (Haiku's replies from an earlier run), so only the drawing differs. Ideas from comics (see README):
//   anim      the panel today, as the eval sees it: its frames in order (what a reader sees over ~15 s).
//   still     the panel today at rest: the end frame alone (what a glance mostly gets).
//   numbered  the end frame, a step number on each part where a beat happens, and the numbered captions below:
//             one establishing shot plus callouts, read in one look, no motion.
//   strip     a comic strip: one small panel per beat, read left to right, top to bottom. Each panel shows only
//             the part that acts, its picture, the caption and what changed (✓ ✗). Closure fills the gaps.
//   steps     no drawing: the point as a headline, then one numbered line per beat. The words-only control.
// Scores per style: links (retell graded against the key links), match (1 of 5 tasks), words, rows, moving.
// Usage: node evals/zoom/styles.js [--run pics2] [--samples 2] [--only t02] [--sheet out.png] [--no-judge]
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadVariant } from './pipeline.js';
import { panel, storyTimes } from './frames.js';
import { grade, match, retell } from './judges.js';
import { spend } from './llm.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const runName = arg('run', 'pics2'), samples = Number(arg('samples', 2)), only = arg('only'), sheet = arg('sheet');
const judge = !process.argv.includes('--no-judge');
const V = await loadVariant('mod/hooks');
const { Canvas } = V.canvas;
const { pic } = await import('../../mod/hooks/pic.js');
const fixtures = JSON.parse(readFileSync(here('./data/fixtures.json'), 'utf8'));
const runs = [runName, 'pics'].map((n) => { try { return JSON.parse(readFileSync(here(`./data/runs/${n}.json`), 'utf8')); } catch { return { items: [] }; } });
const W = 66;

const wrap = (s, w) => {
  const out = []; let line = '';
  for (const word of String(s).split(/\s+/).filter(Boolean)) {
    if (line && (line + ' ' + word).length > w) { out.push(line); line = word; } else line = line ? line + ' ' + word : word;
  }
  if (line) out.push(line);
  return out.map((l) => l.slice(0, w));
};
const crop = (cv) => { let h = cv.h; while (h > 1 && cv.g[h - 1].every(([ch]) => ch === ' ' || ch === '')) h--; cv.g = cv.g.slice(0, h); cv.h = h; return cv; };
const head = (cv, st) => cv.put(1, 0, (st.title ?? '').slice(0, W - 2), 'bold x166');
const marks = (st, b) => Object.entries(b.set ?? {}).flatMap(([id, s]) => {
  const p = st.parts.find((q) => q.id === id);
  return p && s.state === 'ok' ? [[`✓ ${p.label}`, 'bold green']] : p && s.state === 'bad' ? [[`✗ ${p.label}`, 'bold red']] : p && s.state === 'new' ? [[`+ ${p.label}`, 'bold cyan']] : [];
});
const label = (st, id) => st.parts.find((q) => q.id === id)?.label ?? id;

const STYLES = {
  anim: (st, part) => ({ frames: storyTimes(V, st).map((t) => panel(V, st, t, part, { head: false })), cols: 3, moving: true }),
  still: (st, part) => ({ frames: [panel(V, st, 1, part, { head: false })] }),
  numbered: (st, part) => {
    const end = panel(V, st, 1, part, { head: false });
    const steps = st.beats.flatMap((b, i) => wrap(b.say ?? '', W - 8).map((l, k) => [l, k ? '' : i]));
    const cv = new Canvas(W, end.h + steps.length + 1);
    end.g.forEach((row, y) => row.forEach((c, x) => (cv.g[y][x] = c)));
    // The step numbers: on the part each beat happens at, after its name.
    const at = {};
    st.beats.forEach((b, i) => { const id = b.at ?? b.flow?.[1]; if (id) (at[id] ??= []).push(i + 1); });
    for (const p of st.parts) if (at[p.id]) cv.put(1 + p.col * 32 + 3 + p.label.length, 1 + p.row * 8, ` ${at[p.id].join(',')} `, 'bold black on-yellow');
    let y = end.h;
    for (const [l, i] of steps) { cv.put(6, y, l, ''); if (i !== '') cv.put(2, y, ` ${i + 1} `, 'bold black on-yellow'); y++; }
    return { frames: [cv] };
  },
  strip: (st) => {
    const n = st.beats.length, PW = 32, PH = 8;
    const cv = new Canvas(W, 1 + Math.ceil(n / 2) * PH + 2);
    head(cv, st);
    st.beats.forEach((b, i) => {
      const x = 1 + (i % 2) * (PW + 1), y = 1 + Math.floor(i / 2) * PH;
      const id = b.at ?? b.flow?.[1] ?? st.parts[0]?.id, p = st.parts.find((q) => q.id === id);
      cv.box(x, y, PW, PH, 'dim');
      if (p) pic(cv, x + 1, y + 1, p.pic, { label: p.label });
      cv.put(x + 14, y + 1, ` ${i + 1} `, 'bold black on-yellow');
      cv.put(x + 18, y + 1, (p?.label ?? '').slice(0, PW - 19), 'bold');
      const cap = wrap(b.say ?? '', PW - 15).slice(0, 3);
      cap.forEach((l, k) => cv.put(x + 14, y + 2 + k, l, ''));
      const m = marks(st, b)[0] ?? (b.flow ? [`← ${label(st, b.flow[0])}`.slice(0, PW - 15), 'cyan'] : null);
      if (m) cv.put(x + 14, y + 6, m[0].slice(0, PW - 15), m[1]);
    });
    if (st.point) cv.put(1, cv.h - 1, `▶ ${st.point}`.slice(0, W - 2), 'bold yellow');
    return { frames: [crop(cv)] };
  },
  steps: (st) => {
    const rows = [];
    st.beats.forEach((b, i) => {
      const m = marks(st, b).map(([t]) => t[0]).join(' ');
      wrap(`${label(st, b.at ?? b.flow?.[1])}: ${b.say ?? ''}${m ? '  ' + m : ''}`, W - 6).forEach((l, k) => rows.push([k ? '   ' + l : l, k ? -1 : i]));
    });
    const cv = new Canvas(W, rows.length + 4);
    head(cv, st);
    rows.forEach(([l, i], y) => { if (i >= 0) cv.put(1, 2 + y, ` ${i + 1} `, 'bold black on-yellow'); cv.put(5, 2 + y, l, i >= 0 ? '' : ''); });
    if (st.point) cv.put(1, rows.length + 3, `▶ ${st.point}`.slice(0, W - 2), 'bold yellow');
    return { frames: [crop(cv)] };
  },
};
const words = (frames) => frames.reduce((a, f) => Math.max(a, (f.lines(false).join(' ').match(/[\p{L}\p{N}]{2,}/gu) ?? []).length), 0);

// The stories: the end cut of each task, from the run's first sample that has one.
const items = [];
for (const f of fixtures) {
  if (only && f.id !== only) continue;
  const c = f.cuts.find((x) => x.cut === 'end');
  const it = runs.flatMap((r) => r.items).find((x) => x.id === f.id && x.cut === 'end' && x.story);
  if (it) items.push({ f, c, story: it.story });
}
const media = here('./data/media/styles/');
mkdirSync(media, { recursive: true });
const jobs = [];
for (const it of items) {
  it.out = {};
  for (const [s, draw] of Object.entries(STYLES)) {
    const r = draw(it.story, it.c.part);
    it.out[s] = { img: `${media}${it.f.id}-${s}.png`, words: words(r.frames), rows: r.frames[0].h, moving: !!r.moving };
    jobs.push({ out: it.out[s].img, frames: r.frames.map((f) => f.lines(true)), cols: r.cols ?? 1 });
  }
}
const py = spawnSync('python3', [here('./png.py')], { input: JSON.stringify(jobs), maxBuffer: 1 << 28 });
if (py.status !== 0) throw new Error('png.py failed: ' + py.stderr);
console.log(`${items.length} stories x ${Object.keys(STYLES).length} styles drawn to ${media}`);

if (sheet) {
  // One story in every style, side by side, for people to look at.
  const it = items[0], parts = Object.keys(STYLES).filter((s) => s !== 'anim');
  const cvs = parts.map((s) => STYLES[s](it.story, it.c.part).frames[0]);
  const cv = new Canvas(cvs.reduce((a, c) => a + c.w + 3, 0), Math.max(...cvs.map((c) => c.h)) + 2);
  let x = 0;
  cvs.forEach((c, k) => { cv.put(x + 1, 0, parts[k].toUpperCase(), 'bold white on-x24'); c.g.forEach((row, y) => row.forEach((cell, i) => (cv.g[y + 2][x + i] = cell))); x += c.w + 3; });
  spawnSync('python3', [here('./png.py')], { input: JSON.stringify([{ out: sheet, frames: [cv.lines(true)], cols: 1 }]) });
  console.log('sheet:', sheet);
}
if (!judge) process.exit(0);

const res = {};
await Promise.all(items.flatMap((it) => Object.keys(STYLES).flatMap((s) => Array.from({ length: samples }, async (_, k) => {
  const salt = `st${k}`, img = [it.out[s].img];
  const t = await retell({ images: img }, salt);
  const [g, m] = await Promise.all([grade(t, it.c.links, salt), match(img, it.f.choices, it.f.answerChoice, salt)]);
  (res[s] ??= []).push({ id: it.f.id, links: g.of ? g.got / g.of : 0, match: m ? 1 : 0, retell: t });
  process.stdout.write('.');
}))));
console.log('\n');
const mean = (a, k) => a.reduce((x, r) => x + r[k], 0) / Math.max(1, a.length);
const per = (s, k) => mean(items.map((it) => it.out[s]), k);
console.log('style      links  match  words  rows  moving');
for (const s of Object.keys(STYLES)) console.log(`${s.padEnd(9)}  ${mean(res[s], 'links').toFixed(2)}   ${mean(res[s], 'match').toFixed(2)}   ${per(s, 'words').toFixed(0).padStart(4)}  ${per(s, 'rows').toFixed(0).padStart(4)}   ${STYLES[s] === STYLES.anim ? 'yes' : 'no'}`);
// Paired: each style against anim, per story, with a bootstrap 90% interval.
const byId = (s) => Object.fromEntries(items.map((it) => [it.f.id, mean(res[s].filter((r) => r.id === it.f.id), 'links')]));
const a = byId('anim');
for (const s of Object.keys(STYLES).filter((x) => x !== 'anim')) {
  const b = byId(s), d = items.map((it) => b[it.f.id] - a[it.f.id]);
  const boots = Array.from({ length: 2000 }, () => { let x = 0; for (let i = 0; i < d.length; i++) x += d[(Math.random() * d.length) | 0]; return x / d.length; }).sort((p, q) => p - q);
  console.log(`${s.padEnd(9)} − anim  links ${(mean(d.map((v) => ({ v })), 'v')).toFixed(2)}  [${boots[100].toFixed(2)}, ${boots[1900].toFixed(2)}]`);
}
mkdirSync(here('./results/'), { recursive: true });
// Numbers to results/ (in git); the retells hold real session text, so they go to data/ (git-ignored).
const nums = Object.fromEntries(Object.entries(res).map(([s, a]) => [s, a.map(({ retell, ...r }) => r)]));
writeFileSync(here(`./results/styles-${runName}.json`), JSON.stringify({ run: runName, samples, at: new Date().toISOString(), res: nums }, null, 1) + '\n');
writeFileSync(here(`./data/styles-${runName}-texts.json`), JSON.stringify(res, null, 1) + '\n');
console.log(`model calls ${spend.calls} (+${spend.cached} cached), failed ${spend.failed}, $${spend.usd.toFixed(2)}`);
