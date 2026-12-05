#!/usr/bin/env node
// Checks the model judges against people. Reads the JSON files people download from human-<run>.html.
// Usage: node evals/zoom/human-score.js <answers.json> [more.json ...]
// For each panel: the person's retell is graded against the same key links as the model's retell (same grader),
// then the rank agreement (Spearman) is computed between
//   person's links score   and  judge links score   (does the judge understand what people understand?)
//   person's clarity 1-5   and  judge links score
//   person's "pulls the eye" and the motion measures (moving seconds, flashes)
// Rule of thumb: rho >= 0.5 over 30+ panels = the judge can stand in for people on that measure. Below 0.3 = do not trust it.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { grade } from './judges.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const fixtures = JSON.parse(readFileSync(here('./data/fixtures.json'), 'utf8'));
const answers = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')));
if (!answers.length) { console.error('usage: human-score.js <answers.json> ...'); process.exit(1); }
const runs = {};
const rowsOf = (run) => (runs[run] ??= JSON.parse(readFileSync(here(`./data/runs/${run}.json`), 'utf8')).items);

const rank = (v) => { const s = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]); const r = Array(v.length); for (let i = 0; i < s.length;) { let j = i; while (j + 1 < s.length && s[j + 1][0] === s[i][0]) j++; for (let k = i; k <= j; k++) r[s[k][1]] = (i + j) / 2; i = j + 1; } return r; };
const pearson = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); va += (a[i] - ma) ** 2; vb += (b[i] - mb) ** 2; } return va && vb ? c / Math.sqrt(va * vb) : NaN; };
const spearman = (a, b) => pearson(rank(a), rank(b));

const pts = [];
for (const ans of answers) {
  for (const it of ans.items.filter((x) => x.retell.trim() || x.clear)) {
    const row = rowsOf(ans.run).find((x) => x.key === it.key);
    const [id, cut] = it.key.split('-');
    const links = fixtures.find((f) => f.id === id).cuts.find((c) => c.cut === cut).links;
    const g = await grade(it.retell, links, 'human');
    pts.push({ who: ans.who, key: it.key, human: g.of ? g.got / g.of : 0, judge: row.score.links ?? 0, clear: it.clear, pull: it.pull, moving: row.score.movingSecsPerMin, flashes: row.score.flashesPerMin });
  }
}
const pair = (a, b, f = () => true) => { const p = pts.filter((x) => f(x)); return { n: p.length, rho: spearman(p.map((x) => x[a]), p.map((x) => x[b])) }; };
const show = (label, { n, rho }) => console.log(`  ${label.padEnd(46)} n=${String(n).padStart(3)}  rho=${Number.isFinite(rho) ? rho.toFixed(2) : '-'}`);
console.log(`${pts.length} answers from ${new Set(pts.map((x) => x.who)).size} people\n`);
console.log(`  mean links retold: people ${(pts.reduce((s, x) => s + x.human, 0) / pts.length).toFixed(2)}, judge ${(pts.reduce((s, x) => s + x.judge, 0) / pts.length).toFixed(2)}`);
show('people links  vs  judge links', pair('human', 'judge'));
show('people clarity  vs  judge links', pair('clear', 'judge', (x) => x.clear));
show('people clarity  vs  people links', pair('clear', 'human', (x) => x.clear));
show('people "pulls the eye"  vs  moving seconds', pair('pull', 'moving', (x) => x.pull));
show('people "pulls the eye"  vs  flashes', pair('pull', 'flashes', (x) => x.pull));
