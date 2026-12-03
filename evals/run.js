#!/usr/bin/env node
// Mechanical eval: is each diagram small, fast, moving, and settled at the end?
// It does not judge meaning. For that see evals/blind.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { frame, W, LINES } from './render.js';

const tasks = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
const N = 90;
const LIMIT = { msPerFrame: 1, minDistinct: 20, maxPoint: 60 };
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const wide = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠\u{1f000}-\u{1ffff}]/u;

const rows = tasks.map((task) => {
  const t0 = performance.now();
  const frames = [];
  for (let i = 0; i < N; i++) frames.push(frame(task, i / (N - 1)));
  const ms = (performance.now() - t0) / N;
  const plain = frames.map((f) => f.map(strip));
  const bare = plain.map((f) => f.slice(1, -1).join('\n'));
  const width = Math.max(...plain.flat().map((l) => [...l].length));
  const at = (t) => bare[Math.round(t * (N - 1))];
  const checks = {
    size: width <= W && plain.every((f) => f.length === LINES),
    fast: ms <= LIMIT.msPerFrame,
    moves: new Set(bare).size >= LIMIT.minDistinct,
    settles: at(0.93) === at(1),
    changes: at(0) !== at(1),
    narrow: !plain.flat().some((l) => wide.test(l)),
    point: !!task.point && task.point.length <= LIMIT.maxPoint && !!task.prompt,
  };
  return { id: task.id, ms: +ms.toFixed(3), width, distinct: new Set(bare).size, checks, pass: Object.values(checks).every(Boolean) };
});

for (const r of rows) {
  const bad = Object.entries(r.checks).filter(([, v]) => !v).map(([k]) => k);
  console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.id.padEnd(11)} ${String(r.ms).padStart(6)} ms/frame  width ${r.width}  ${String(r.distinct).padStart(2)}/${N} distinct frames  ${bad.join(',')}`);
}
const passed = rows.filter((r) => r.pass).length;
console.log(`\n${passed}/${rows.length} pass`);
writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify({ limits: LIMIT, rows }, null, 2) + '\n');
process.exit(passed === rows.length ? 0 : 1);
