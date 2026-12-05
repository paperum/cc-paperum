#!/usr/bin/env node
// Runs the ZOOM eval for one variant on the frozen test set.
// Usage: node evals/zoom/run.js [--variant mod/hooks] [--name base] [--samples 2] [--only t01,t02] [--no-judge]
// Writes evals/zoom/data/runs/<name>.json (stories, retells: git-ignored)
//    and evals/zoom/results/<name>.json (numbers only).
// Compare two runs with compare.js. Each picture is scored on three questions:
//   understand  retell (full picture, letters masked, a 2-frame glance, its words alone) graded against the
//               frozen key links; 1-of-5 matching (full and masked); claims the source does not support
//   look        lints (frames.js)
//   flow        the motion budget (frames.js), picture swaps per minute while Claude works, stability mid -> end
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { glanceTimes, lints, motion, panel, storyTimes, wordsOnly } from './frames.js';
import { correctness, grade, match, retell } from './judges.js';
import { CLI, spend } from './llm.js';
import { loadVariant, makePicture } from './pipeline.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const dir = arg('variant', 'mod/hooks');
const name = arg('name', dir === 'mod/hooks' ? 'base' : basename(dir));
const samples = Number(arg('samples', 2));
const only = arg('only', '')?.split(',').filter(Boolean);
const judge = !process.argv.includes('--no-judge');

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const fixtures = JSON.parse(readFileSync(here('./data/fixtures.json'), 'utf8')).filter((f) => !only?.length || only.includes(f.id));
const V = await loadVariant(dir);
const media = here(`./data/media/${name}/`);
mkdirSync(media, { recursive: true });

const items = fixtures.flatMap((f) => f.cuts.map((c) => ({ f, c }))).flatMap((x) => Array.from({ length: samples }, (_, s) => ({ ...x, s, key: `${x.f.id}-${x.c.cut}-s${s}` })));
console.log(`${name}: ${fixtures.length} tasks, ${items.length} pictures (${samples} per cut)`);

// 1. The pictures.
await Promise.all(items.map(async (it) => { it.pic = await makePicture(V, it.c, it.s); process.stdout.write(it.pic.story ? '.' : 'x'); }));
console.log();

// 2. Images: the story sheet, the same with letters masked, a 2-frame glance, and a GIF for people.
const jobs = [];
for (const it of items) {
  const st = it.pic.story;
  if (!st) continue;
  const lines = (t, mask, head = true) => panel(V, st, t, it.c.part, { mask, head }).lines(true);
  it.img = { sheet: `${media}${it.key}.png`, masked: `${media}${it.key}-masked.png`, bare: `${media}${it.key}-bare.png`, glance: `${media}${it.key}-glance.png`, gif: `${media}${it.key}.gif` };
  const ts = storyTimes(V, st);
  jobs.push({ out: it.img.sheet, frames: ts.map((t) => lines(t, false)), cols: 3 });
  // masked: no words, no digits, no part name or title. bare: the picture without the frame line's part name and
  // title, for the 1-of-5 match (else the title often repeats the task's words and matching is word matching).
  jobs.push({ out: it.img.masked, frames: ts.map((t) => lines(t, true, false)), cols: 3 });
  jobs.push({ out: it.img.bare, frames: ts.map((t) => lines(t, false, false)), cols: 3 });
  jobs.push({ out: it.img.glance, frames: glanceTimes(it.key).map((t) => lines(t, false)), cols: 2 });
  const F = V.mech.mechFrames(st);
  const gf = Array.from({ length: Math.floor(F / 3) + 1 }, (_, k) => lines(Math.min(1, (k * 3) / F), false));
  jobs.push({ out: it.img.gif, frames: gf, ms: gf.map((_, k) => (k === gf.length - 1 ? 3000 : 150)) });
}
const py = spawnSync('python3', [here('./png.py')], { input: JSON.stringify(jobs), maxBuffer: 1 << 28 });
if (py.status !== 0) throw new Error('png.py failed: ' + py.stderr);

// 3. Scores.
await Promise.all(items.map(async (it) => {
  const { f, c, s, pic } = it;
  const done = c.answer !== '';
  // A failed picture scores 0 on understanding and the worst on wrong claims. compare.js gives it the worst
  // value seen on the other "lower is better" measures, so failing on hard tasks never helps.
  const zero = { links: 0, linksMasked: 0, linksGlance: 0, linksWords: 0, linksGain: 0, match: 0, matchMasked: 0, wrongShare: 1 };
  it.score = { failed: pic.failed ?? null, shownSecs: pic.shownMs / 1000, finalSecs: (pic.finalMs ?? pic.shownMs) / 1000, usd: pic.usage.usd, calls: pic.usage.calls, repaired: !!pic.repaired };
  if (!pic.story) { Object.assign(it.score, zero); process.stdout.write('x'); return; }
  Object.assign(it.score, lints(V, pic.story, c.part, { done }), motion(V, pic.story, c.part));
  if (!judge) return;
  const salt = `j${s}`;
  const tell = async (src) => { const t = await retell(src, salt); const g = await grade(t, c.links, salt); return { t, g }; };
  const [full, masked, glance, words, m1, m2, cor] = await Promise.all([
    tell({ images: [it.img.sheet] }), tell({ images: [it.img.masked] }), tell({ images: [it.img.glance] }), tell({ words: wordsOnly(pic.story, c.part) }),
    match([it.img.bare], f.choices, f.answerChoice, salt), match([it.img.masked], f.choices, f.answerChoice, salt),
    correctness([it.img.sheet], c, salt),
  ]);
  const share = (g) => (g.of ? g.got / g.of : 0);
  Object.assign(it.score, {
    links: share(full.g), linksMasked: share(masked.g), linksGlance: share(glance.g), linksWords: share(words.g),
    linksGain: share(full.g) - share(words.g), // what the drawing adds over its words read as plain text
    contradicts: full.g.wrong, match: m1 ? 1 : 0, matchMasked: m2 ? 1 : 0,
    // wrong claims as a share of the claims, so a picture that says little does not win by saying little
    wrong: cor.wrong, claims: cor.claims, wrongShare: cor.ok ? cor.wrong / Math.max(1, cor.claims, cor.wrong) : 1,
  });
  it.text = { retell: full.t, retellMasked: masked.t, retellGlance: glance.t, retellWords: words.t, wrongClaims: cor.list };
  process.stdout.write('.');
}));
console.log();

// Flow across pictures: how much the picture changes from the mid cut to the end cut of the same task (part
// names kept). A picture that changes its cast every 12 s is hard to follow.
for (const it of items.filter((x) => x.c.cut === 'mid')) {
  const end = items.find((x) => x.f === it.f && x.s === it.s && x.c.cut === 'end');
  const names = (p) => new Set((p?.story?.parts ?? []).flatMap((q) => q.label.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []));
  const a = names(it.pic), b = names(end?.pic);
  it.score.stability = a.size || b.size ? [...a].filter((x) => b.has(x)).length / new Set([...a, ...b]).size : 0;
}

const rows = items.map((it) => ({ id: it.f.id, cut: it.c.cut, s: it.s, ...it.score }));
mkdirSync(here('./data/runs/'), { recursive: true });
mkdirSync(here('./results/'), { recursive: true });
writeFileSync(here(`./data/runs/${name}.json`), JSON.stringify({ name, dir, samples, items: items.map((it) => ({ key: it.key, id: it.f.id, cut: it.c.cut, s: it.s, img: it.img, story: it.pic.story, first: it.pic.first, score: it.score, text: it.text })) }, null, 1));
writeFileSync(here(`./results/${name}.json`), JSON.stringify({ name, dir, samples, judged: judge, cli: CLI, pipelineDrift: V.drift, at: new Date().toISOString(), rows }, null, 1) + '\n');

// The summary.
const mean = (k, f = () => true) => { const v = rows.filter(f).map((r) => r[k]).filter((x) => typeof x === 'number'); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
const fmt = (x, d = 2) => (Number.isNaN(x) ? '-' : x.toFixed(d));
const show = [
  ['UNDERSTAND', ''], ['links', 'key links retold, full picture'], ['linksMasked', '… letters masked (the drawing alone)'], ['linksGlance', '… 2-frame glance'],
  ['linksWords', '… its words alone, no picture'], ['linksGain', 'what the drawing adds over its words'], ['match', '1-of-5 matching, full'], ['matchMasked', '1-of-5 matching, masked'], ['wrongShare', 'share of claims not supported (lower = better)'],
  ['LOOK', ''], ['emptyPics', 'parts drawn as an empty box'], ['dimShare', 'share of grey cells during the beats'], ['ink', 'filled share of the end frame'], ['maxWords', 'most words in a frame'],
  ['problems', 'checkMech problems'], ['actingShare', 'parts that act'], ['cutText', 'texts cut short'], ['lowContrastLight', 'low-contrast text, light theme'], ['lowContrastDark', 'low-contrast text, dark theme'], ['height', 'panel rows'],
  ['FLOW', ''], ['movingSecsPerMin', 'seconds moving per minute'], ['cellsPerMovingSec', 'cells changed per moving second'], ['maxRegions', 'most areas moving at once'], ['flashesPerMin', 'flashes per minute'], ['jumpCells', 'cells that jump when the loop restarts'],
  ['loopSecs', 'loop length (s)'], ['stability', 'part names kept, mid -> end'],
  ['COST', ''], ['shownSecs', 'seconds until the picture shows'], ['finalSecs', 'seconds until the final picture'], ['usd', 'USD per picture (CLI-reported)'], ['repaired', 'repaired share'],
];
console.log(`\n${name}  (${rows.length} pictures, ${rows.filter((r) => r.failed).length} failed)`);
for (const [k, label] of show) {
  if (!label) { console.log(`\n  ${k}`); continue; }
  const b = (x) => (typeof x === 'boolean' ? +x : x);
  rows.forEach((r) => (r[k] = b(r[k])));
  console.log(`  ${label.padEnd(42)} ${fmt(mean(k)).padStart(7)}   mid ${fmt(mean(k, (r) => r.cut === 'mid')).padStart(6)}  end ${fmt(mean(k, (r) => r.cut === 'end')).padStart(6)}`);
}
console.log(`\nmodel calls ${spend.calls} (+${spend.cached} cached), failed ${spend.failed}, $${spend.usd.toFixed(2)} CLI-reported`);
