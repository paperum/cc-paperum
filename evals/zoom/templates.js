#!/usr/bin/env node
// Does the model pick the right ZOOM template, and the short or the long form?
// Runs only the first picture call (as pipeline.js makePicture step 1) on the made-up cases of template-cases.js.
// Usage: node evals/zoom/templates.js [--variant mod/hooks] [--samples 2] [--only plan,mood]
import { CASES } from './template-cases.js';
import { loadVariant } from './pipeline.js';
import { ask, spend } from './llm.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const V = await loadVariant(arg('variant', 'mod/hooks'));
const samples = Number(arg('samples', 2));
const only = arg('only', '')?.split(',').filter(Boolean);
const cases = CASES.filter((c) => !only.length || only.some((o) => c.id.startsWith(o)));
const M = V.mech;

async function one(c, s) {
  const input = { task: c.task, steps: [], answer: c.answer, history: [], whole: false, part: c.part };
  for (const k of ['', '-again']) {
    // The model and time limit of live ZOOM (register.tsx ZOOM_MODEL, 60 s).
    const r = await ask(process.env.ZOOM_MODEL ?? 'sonnet', M.mechPrompt(input), { system: M.mechSystem, effort: 'low', salt: `tpl${s}${k}`, timeoutMs: 60000, maxTokens: 1500 });
    if (!r.ok) return { failed: r.reason };
    try {
      const m = M.fitMech(r.text);
      // compare: rows whose parts differ in kind, and parts drawn "bad" (at the start or by a beat)
      const bad = new Set([...m.parts.filter((p) => p.state === 'bad').map((p) => p.id), ...m.beats.flatMap((b) => Object.entries(b.set ?? {}).filter(([, v]) => v.state === 'bad').map(([id]) => id))]);
      return { template: m.template, parts: m.parts.length, notes: m.notes ?? [], rowsOff: m.template === 'compare' && M.rowMismatch ? M.rowMismatch(m).length : 0, bad: bad.size };
    } catch (err) { if (k) return { failed: 'unreadable' }; }
  }
}

const rows = await Promise.all(cases.flatMap((c) => Array.from({ length: samples }, (_, s) => one(c, s).then((r) => ({ c, s, ...r })))));
let right = 0, ok = 0, len = 0, failed = 0;
const cmp = { n: 0, rows: 0 }, nb = { n: 0, clean: 0 };
const byTpl = {};
for (const r of rows) {
  const t = (byTpl[r.c.expect] ??= { n: 0, right: 0, len: 0, got: {} });
  t.n++;
  if (r.failed) { console.log(`! ${r.c.id} s${r.s} ${r.failed}`); failed++; t.got.FAILED = (t.got.FAILED ?? 0) + 1; continue; }
  t.got[r.template] = (t.got[r.template] ?? 0) + 1;
  const hit = r.template === r.c.expect, fine = hit || !!r.c.also?.includes(r.template);
  const sized = r.parts >= r.c.parts[0] && r.parts <= r.c.parts[1];
  right += hit; ok += fine; t.right += hit;
  if (hit) { len += sized; t.len += sized; }
  const rowsBad = r.template === 'compare' && r.rowsOff > 0, falseBad = !!r.c.noBad && r.bad > 0;
  if (r.template === 'compare') { cmp.n++; cmp.rows += !rowsBad; }
  if (r.c.noBad) { nb.n++; nb.clean += !falseBad; }
  console.log(`${hit ? '✓' : fine ? '~' : '✗'} ${r.c.id.padEnd(16)} s${r.s}  got ${String(r.template).padEnd(9)} parts ${r.parts} (want ${r.c.parts.join('-')})${hit && !sized ? '  WRONG LENGTH' : ''}${rowsBad ? `  ROWS OFF ${r.rowsOff}` : ''}${falseBad ? `  FALSE BAD ${r.bad}` : ''}`);
}
console.log(`\ncompare rows: every row one kind in ${cmp.rows}/${cmp.n} compare pictures; no false "bad" in ${nb.clean}/${nb.n} pictures of a source with nothing wrong`);
console.log('\nper template: right / n, right length / right, what it picked');
for (const [k, t] of Object.entries(byTpl)) console.log(` ${k.padEnd(9)} ${t.right}/${t.n}   length ${t.len}/${t.right}   ${JSON.stringify(t.got)}`);
const n = rows.length;
console.log(`\nright template ${right}/${n} (${Math.round((100 * right) / n)}%), not wrong ${ok}/${n}, right length ${len}/${right}, failed ${failed}`);
console.log(`model calls ${spend.calls} (+${spend.cached} cached), $${spend.usd.toFixed(2)} CLI-reported`);
