#!/usr/bin/env node
// Compares two runs of the ZOOM eval, and says whether B may replace A.
// Usage: node evals/zoom/compare.js <A> <B> [--prefer]     (names in evals/zoom/results/)
//        node evals/zoom/compare.js <A>                    (A/A: sample 0 against sample 1 of the same run = the noise)
// Differences are paired by picture (task, cut, sample). The 95% interval is a bootstrap over tasks: the 20
// tasks are the unit, not the 80 pictures (the cuts and samples of one task are not independent). With 20
// clusters a percentile bootstrap is a little too narrow: treat a result near the edge as a tie.
//
// The gate uses few measures on purpose (more measures = more false alarms):
//   understanding  B - A not below -0.05 (lower end of the interval)          non-inferiority
//   wrong claims   B - A not above +0.05 (upper end)                          non-inferiority
//   floors         share of B's pictures outside the floors not above A's + 0.05
//   motion         B - A not above 10% of A's mean (upper end), for moving seconds, flashes, moving areas.
//                  BUDGET is a warning only: its numbers are a first guess, not yet checked with people.
//   failures       B fails no more pictures than A
//   pairwise       with --prefer: B preferred >= 50%, lower end of the interval >= 40%
// Every other measure is shown with its interval for the reader, and does not block.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { prefer } from './judges.js';
import { spend } from './llm.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const load = (n) => JSON.parse(readFileSync(here(`./results/${n}.json`), 'utf8'));
const [an, bn] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
if (!an) { console.error('usage: compare.js <A> [B] [--prefer]'); process.exit(1); }
const A = load(an), B = bn ? load(bn) : A;
if (bn && A.cli !== B.cli) console.warn(`WARNING: A ran on CLI ${A.cli}, B on ${B.cli}. The model aliases may differ: rerun both on one version.`);
if (B.pipelineDrift) console.warn('WARNING: B changed register.tsx; the eval did not run that pipeline (see pipeline.js).');
const pairs = bn
  ? A.rows.map((a) => ({ id: a.id, a, b: B.rows.find((b) => b.id === a.id && b.cut === a.cut && b.s === a.s) })).filter((p) => p.b)
  : A.rows.filter((r) => r.s === 0).map((a) => ({ id: a.id, a, b: A.rows.find((b) => b.id === a.id && b.cut === a.cut && b.s === 1) })).filter((p) => p.b);
const ids = [...new Set(pairs.map((p) => p.id))];

const HIGHER = ['understand', 'links', 'linksMasked', 'linksGlance', 'linksWords', 'linksGain', 'match', 'matchMasked', 'actingShare', 'stability'];
const LOWER = ['wrongShare', 'contradicts', 'emptyPics', 'dimShare', 'maxWords', 'problems', 'cutText', 'lowContrastLight', 'lowContrastDark',
  'movingSecsPerMin', 'cellsPerMovingSec', 'maxRegions', 'flashesPerMin', 'jumpCells', 'shownSecs', 'finalSecs', 'usd'];
const INFO = ['ink', 'parts', 'beats', 'height', 'loopSecs', 'settleSecs', 'repaired'];
const FLOORS = { ink: [0.08, 0.55], beats: [2, 8], parts: [2, 12], actingShare: [0.6, 1] };
const BUDGET = { movingSecsPerMin: 20, flashesPerMin: 6, maxRegions: 4 };
// Understanding in one number: the mean of the retell and matching scores (each 0..1).
const UNDER = ['links', 'linksMasked', 'linksGlance', 'match'];

// A failed picture takes the worst value seen for a "lower is better" measure, so failing never helps.
const all = [...A.rows, ...B.rows];
const worst = Object.fromEntries(LOWER.map((k) => [k, Math.max(0, ...all.map((r) => r[k]).filter(Number.isFinite))]));
const val = (r, k) => {
  if (k === 'understand') return UNDER.reduce((s, x) => s + (r[x] ?? 0), 0) / UNDER.length;
  if (r.failed && LOWER.includes(k) && !Number.isFinite(r[k])) return worst[k];
  return typeof r[k] === 'boolean' ? +r[k] : r[k];
};

const rng = (seed) => { let h = seed; return () => { h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0; return (h >>> 0) / 2 ** 32; }; };
// Mean of per-picture values over a list of tasks (a task picked twice counts twice), with a task bootstrap.
function boot(per, f) {
  const meanOf = (list) => { const v = list.flatMap((id) => per.get(id) ?? []); return v.length ? v.reduce((s, x) => s + f(x), 0) / v.length : NaN; };
  const r = rng(7);
  const bs = Array.from({ length: 2000 }, () => meanOf(ids.map(() => ids[Math.floor(r() * ids.length)]))).filter(Number.isFinite).sort((x, y) => x - y);
  return { m: meanOf(ids), lo: bs[Math.floor(0.025 * bs.length)], hi: bs[Math.floor(0.975 * bs.length)] };
}
function diff(k) {
  const per = new Map(ids.map((id) => [id, pairs.filter((p) => p.id === id).map((p) => [val(p.a, k), val(p.b, k)]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))]));
  const d = boot(per, ([x, y]) => y - x);
  return { k, a: boot(per, ([x]) => x).m, d: d.m, lo: d.lo, hi: d.hi };
}

const fmt = (x) => (Number.isFinite(x) ? (Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(3)) : '-');
console.log(bn ? `${an} -> ${bn}  (${pairs.length} paired pictures, ${ids.length} tasks)` : `A/A noise: ${an} sample 0 -> sample 1  (${pairs.length} pairs, ${ids.length} tasks)`);
console.log(`  ${'measure'.padEnd(18)} ${'A'.padStart(8)} ${'B-A'.padStart(8)}   95% interval`);
const R = {};
for (const k of [...HIGHER, ...LOWER, ...INFO]) {
  const r = (R[k] = diff(k));
  if (!Number.isFinite(r.d)) continue;
  const sign = HIGHER.includes(k) ? 1 : LOWER.includes(k) ? -1 : 0;
  const v = sign > 0 ? (r.lo > 0 ? 'better' : r.hi < 0 ? 'worse' : '') : sign < 0 ? (r.hi < 0 ? 'better' : r.lo > 0 ? 'worse' : '') : '';
  console.log(`  ${k.padEnd(18)} ${fmt(r.a).padStart(8)} ${fmt(r.d).padStart(8)}   [${fmt(r.lo)}, ${fmt(r.hi)}]`.padEnd(58) + v);
}

const side = (rows) => rows.filter((r) => !r.failed);
const outside = (rows) => rows.filter((r) => r.failed || Object.entries(FLOORS).some(([k, [lo, hi]]) => !(val(r, k) >= lo && val(r, k) <= hi))).length / (rows.length || 1);
const Ar = pairs.map((p) => p.a), Br = pairs.map((p) => p.b);
const mean = (rows, k) => { const v = side(rows).map((r) => val(r, k)).filter(Number.isFinite); return v.reduce((s, x) => s + x, 0) / (v.length || 1); };
const overBudget = Object.entries(BUDGET).filter(([k, max]) => mean(Br, k) > max).map(([k, max]) => `${k} ${fmt(mean(Br, k))} > ${max}`);
const moreMotion = Object.keys(BUDGET).filter((k) => R[k].hi > 0.1 * Math.max(R[k].a, 1e-9)).map((k) => `${k} +${fmt(R[k].d)} [${fmt(R[k].lo)}, ${fmt(R[k].hi)}]`);
const fails = (rows) => rows.filter((r) => r.failed).length;

let pref;
if (process.argv.includes('--prefer') && bn) {
  const runs = (n) => JSON.parse(readFileSync(here(`./data/runs/${n}.json`), 'utf8')).items;
  const ra = runs(an), rb = runs(bn);
  const jobs = ra.filter((x) => x.s === 0 && x.img).map((x) => [x, rb.find((y) => y.key === x.key && y.img)]).filter(([, y]) => y);
  const per = new Map();
  let failed = 0;
  await Promise.all(jobs.map(async ([x, y]) => {
    const [p1, p2] = await Promise.all([prefer(x.img.sheet, y.img.sheet, 'p1'), prefer(y.img.sheet, x.img.sheet, 'p2')]);
    for (const [p, bIs] of [[p1, 'second'], [p2, 'first']]) {
      if (p === 'fail') { failed++; continue; }
      if (!per.has(x.id)) per.set(x.id, []);
      per.get(x.id).push(p === bIs ? 1 : p === 'same' ? 0.5 : 0);
    }
  }));
  pref = boot(per, (x) => x);
  console.log(`\n  pairwise judge: B preferred ${(100 * pref.m).toFixed(0)}% [${(100 * pref.lo).toFixed(0)}, ${(100 * pref.hi).toFixed(0)}], ${[...per.values()].flat().length} judgements, both orders, ties = half, ${failed} judge failures left out`);
}

console.log('\nGATE (may B replace A?)');
const u = R.understand, w = R.wrongShare;
const checks = [
  ['understanding not worse (lower end >= -0.05)', u.lo >= -0.05, `B-A ${fmt(u.d)} [${fmt(u.lo)}, ${fmt(u.hi)}]`],
  ['wrong claims not worse (upper end <= +0.05)', w.hi <= 0.05, `B-A ${fmt(w.d)} [${fmt(w.lo)}, ${fmt(w.hi)}]`],
  ['floors held by each picture', outside(Br) <= outside(Ar) + 0.05, `outside: A ${fmt(outside(Ar))}, B ${fmt(outside(Br))}`],
  ['motion not more than A (+10%)', !moreMotion.length, moreMotion.join(', ')],
  ['no more failed pictures', fails(Br) <= fails(Ar), `A ${fails(Ar)}, B ${fails(Br)}`],
  ...(pref ? [['pairwise judge prefers B', pref.m >= 0.5 && pref.lo >= 0.4, `${(100 * pref.m).toFixed(0)}% [${(100 * pref.lo).toFixed(0)}, ${(100 * pref.hi).toFixed(0)}]`]] : []),
];
for (const [label, ok, why] of checks) console.log(`  ${ok ? 'pass' : 'FAIL'}  ${label.padEnd(46)} ${why}`);
if (overBudget.length) console.log(`  warn  over the motion budget (a first guess): ${overBudget.join(', ')}`);
if (!bn) console.log('\n  A/A: B is the same variant. A "better" or "worse" above is noise; a FAIL in the gate means the gate is too tight.');
if (spend.calls) console.log(`\nmodel calls ${spend.calls} (+${spend.cached} cached), $${spend.usd.toFixed(2)}`);
