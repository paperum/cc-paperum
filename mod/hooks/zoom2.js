// ZOOM v2: all 15 shapes of v1 (mech.js TEMPLATES), drawn on Opus as WHAT is, with two layout fixes:
//   - a shape of steps in order (chain, trace, timeline) reads left to right on every line, wrapped
//     onto lines of 3 (4 parts: 2 + 2), numbered in arrow order: one flow, never read as two.
//     v1 snaked: right, then back left on the second line.
//   - a compare keeps each part on the row of its role (before2 and after2 on row 2), so each row
//     compares one thing across the columns. v1 packed each column upward, so rows could slip.
// The prompt, the reader and the repair are v1's; only the placing and the model differ.
import { fitMech, mechPrompt, mechRepairPrompt } from './mech.js';

// The drawing call: Sonnet with v1's limits. Opus (120 s, 4000 tokens) was tested on 2026-12-09: no clearer, +$0.12 and +12 s a picture.
export const ZOOM2_DRAW = { model: 'sonnet', ms: 30000, tokens: 1500 };
export const zoom2Prompt = mechPrompt;
export const zoom2RepairPrompt = mechRepairPrompt;

const STEPS = new Set(['chain', 'trace', 'timeline']);
// Parts per line: 4 parts are 2 + 2, more are lines of 3.
const perLine = (n) => (n <= 3 ? n : n === 4 ? 2 : 3);

export function fitZoom2(text) {
  const m = fitMech(text);
  if (STEPS.has(m.template)) {
    // The parts in arrow order: follow the pipes from the part no pipe enters.
    const next = Object.fromEntries(m.pipes.map(([a, b]) => [a, b]));
    const into = new Set(m.pipes.map(([, b]) => b));
    const order = [];
    for (let id = m.parts.find((p) => !into.has(p.id))?.id; id && !order.includes(id); id = next[id]) order.push(id);
    for (const p of m.parts) if (!order.includes(p.id)) order.push(p.id);
    const by = Object.fromEntries(m.parts.map((p) => [p.id, p]));
    m.parts = order.map((id) => by[id]);
    const k = perLine(m.parts.length);
    m.parts.forEach((p, i) => { p.col = i % k; p.row = Math.floor(i / k); });
    m.readOrder = true;
    // The cartoon's free cell was one of the old places: it may now hold a part.
    if (m.cartoon && m.parts.some((p) => p.col === m.cartoon.col && p.row === m.cartoon.row)) delete m.cartoon;
  }
  if (m.template === 'compare') {
    // The role the model gave (fitMech has already packed it upward), when it is a free row of that column.
    const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    const asked = Object.fromEntries((Array.isArray(raw.parts) ? raw.parts : []).map((p) => [p?.id, String(p?.role ?? '')]));
    const taken = new Set();
    for (const p of m.parts) {
      const a = asked[p.id];
      const r = a && a.slice(0, -1) === String(p.role).slice(0, -1) && !taken.has(a) ? Number(a.slice(-1)) : Number(String(p.role).slice(-1));
      taken.add(`${String(p.role).slice(0, -1)}${r}`);
      if (r >= 1 && r <= 3) p.row = r - 1;
    }
  }
  return m;
}
