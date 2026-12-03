// A story is a diagram made for one task: short labels on a 3x3 grid, arrows between them,
// and beats that play in order. The model writes the story; this file checks it and draws it.
import { clean } from './slots.js';
import { ph, typed } from './canvas.js';

const STATES = { hide: null, off: ['○', 'dim'], on: ['●', ''], new: ['+', 'cyan'], ok: ['✓', 'green'], bad: ['✗', 'red'] };
const COLS = 3, ROWS = 3, CW = 21, LABEL = 16, SAY = 62, MAX_NODES = 9, MAX_BEATS = 8;

export const storyFormat = [
  'Answer with JSON only, in this shape:',
  '{"title": "<the task, max 54 chars>", "point": "<the one point the viewer should keep, max 58 chars>",',
  ' "nodes": [["<id>", "<label, max 16 chars>", <column 0-2>, <row 0-2>, "<state>"]],',
  ' "edges": [["<from id>", "<to id>"]],',
  ' "beats": [{"at": "<id in focus>", "go": ["<from id>", "<to id>"], "set": {"<id>": "<state>"}, "rename": {"<id>": "<new label>"}, "say": "<caption, max 60 chars>"}]}',
  'States: hide (not shown yet), off (grey), on, new, ok (green check), bad (red cross).',
  `At most ${MAX_NODES} nodes, one per grid cell, and at most ${MAX_BEATS} beats. Every beat field is optional. "go" moves a dot along an edge.`,
].join('\n');

// Sent as the system prompt. Without it the model often thinks first, and a picture takes 8-12 s instead of 3.
export const storySystem = 'You are a fast JSON writer. You never reason, plan or think before the answer. Your reply is the JSON object and nothing else, started at once.';

export function storyPrompt({ task, steps = [], answer = '' }) {
  const goal = answer
    ? 'Design a small moving diagram that explains the main point of what the assistant did and answered.'
    : steps.length
      ? 'The assistant is still working. Design a small moving diagram that explains what it is doing now and why.'
      : 'Design a small moving diagram that explains this task: what the problem is and how it gets solved.';
  return [
    'A person gave this task to a coding assistant:',
    '<task>', task.slice(0, 3000), '</task>',
    ...(steps.length ? ['', 'Steps the assistant took so far:', '<steps>', ...steps.slice(-40), '</steps>'] : []),
    ...(answer ? ['', 'The assistant answered:', '<answer>', answer.slice(0, 6000), '</answer>'] : []),
    '',
    goal,
    'The viewer does not know the code. The diagram is a 3x3 grid of short labels joined by arrows; beats play in order like a story. Use the real names, files, commands and numbers of this task. Write in English.',
    'You have no tools. Answer straight away, without thinking it over first: the JSON only.',
    '',
    storyFormat,
    '',
    'Begin your reply with the character { right now.',
  ].join('\n');
}

// Reads the model's reply. Returns a safe story, or throws with the reason.
export function fitStory(text) {
  const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const nodes = [];
  const taken = new Set();
  for (const n of Array.isArray(raw.nodes) ? raw.nodes : []) {
    if (!Array.isArray(n) || nodes.length >= MAX_NODES) continue;
    const [id, label, col, row, state] = n;
    const key = `${col},${row}`;
    if (typeof id !== 'string' || !Number.isInteger(col) || !Number.isInteger(row)) continue;
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS || taken.has(key) || nodes.some((x) => x.id === id)) continue;
    const l = clean(label ?? id, 40);
    if (!l) continue;
    taken.add(key);
    nodes.push({ id, label: l, col, row, state: state in STATES ? state : 'off' });
  }
  // A label may run into free space on its right: the row's end, or an empty next cell.
  for (const n of nodes) {
    const room = n.col === COLS - 1 ? 64 - n.col * CW - 2 : taken.has(`${n.col + 1},${n.row}`) ? LABEL : LABEL + 8;
    n.label = clean(n.label, room);
  }
  if (nodes.length < 2) throw new Error('fewer than 2 usable nodes');
  const has = (id) => nodes.some((n) => n.id === id);
  const pair = (e) => Array.isArray(e) && e.length === 2 && has(e[0]) && has(e[1]) && e[0] !== e[1];
  const edges = (Array.isArray(raw.edges) ? raw.edges : []).filter(pair).slice(0, 16).map(([a, b]) => [a, b]);
  const beats = [];
  for (const b of Array.isArray(raw.beats) ? raw.beats : []) {
    if (!b || typeof b !== 'object' || beats.length >= MAX_BEATS) continue;
    const out = {};
    if (has(b.at)) out.at = b.at;
    if (pair(b.go)) {
      out.go = [b.go[0], b.go[1]];
      if (!edges.some(([x, y]) => x === b.go[0] && y === b.go[1])) edges.push(out.go);
    }
    const set = Object.entries(b.set && typeof b.set === 'object' ? b.set : {}).filter(([id, s]) => has(id) && s in STATES);
    if (set.length) out.set = Object.fromEntries(set);
    const ren = Object.entries(b.rename && typeof b.rename === 'object' ? b.rename : {}).filter(([id]) => has(id)).map(([id, l]) => [id, clean(l, LABEL)]).filter(([, l]) => l);
    if (ren.length) out.rename = Object.fromEntries(ren);
    if (typeof b.say === 'string' && clean(b.say, SAY)) out.say = clean(b.say, SAY);
    if (Object.keys(out).length) beats.push(out);
  }
  if (!beats.length) throw new Error('no usable beats');
  return { title: clean(raw.title ?? '', 56), point: clean(raw.point ?? '', 60), nodes, edges, beats };
}

// The cells an arrow runs through, in order, ending with its head.
function path(a, b, la, lb) {
  const ax = a.col * CW, bx = b.col * CW, ay = a.row * 2, by = b.row * 2;
  const p = [];
  if (a.col === b.col) {
    const d = by > ay ? 1 : -1;
    for (let y = ay + d; (by - y) * d > 0; y += d) p.push([ax, y, y + d === by ? (d > 0 ? '▼' : '▲') : '│']);
    return p;
  }
  const right = b.col > a.col;
  const from = right ? ax + 2 + la + 1 : ax - 2;
  const to = right ? bx - 2 : bx + 2 + lb + 1;
  const d = right ? 1 : -1;
  const head = right ? '▶' : '◀';
  if (ay === by) {
    for (let x = from; (to - x) * d > 0; x += d) p.push([x, ay, '─']);
    p.push([to, ay, head]);
    return p;
  }
  for (let x = from; (to - x) * d > 0; x += d) p.push([x, ay, '─']);
  const dy = by > ay ? 1 : -1;
  p.push([to, ay, right ? (dy > 0 ? '┐' : '┘') : dy > 0 ? '┌' : '└']);
  for (let y = ay + dy; (by - y) * dy > 0; y += dy) p.push([to, y, '│']);
  p.push([to, by, head]);
  return p;
}

// Line glyphs as sets of directions (up 1, down 2, left 4, right 8), so crossing lines can merge.
const MASK = { '│': 3, '─': 12, '┘': 5, '┐': 6, '└': 9, '┌': 10, '┤': 7, '├': 11, '┴': 13, '┬': 14, '┼': 15 };
const GLYPH = Object.fromEntries(Object.entries(MASK).map(([g, m]) => [m, g]));

export const storyFrames = (story) => 24 * story.beats.length;

// Draws one frame of a story, t in 0..1. Beats share the first 88% of the time.
export function storyScene(cv, t, story) {
  const B = story.beats.length;
  const u = Math.min(0.9999, ph(t, 0, 0.88)) * B;
  const cur = t >= 0.88 ? B : Math.floor(u);
  const q = u - Math.floor(u);
  const state = Object.fromEntries(story.nodes.map((n) => [n.id, n.state]));
  const label = Object.fromEntries(story.nodes.map((n) => [n.id, n.label]));
  const node = Object.fromEntries(story.nodes.map((n) => [n.id, n]));
  const walked = new Set();
  let say = '', sayQ = 1, focus, dot;
  const show = (id) => state[id] === 'hide' && (state[id] = 'off');
  story.beats.forEach((b, i) => {
    if (i > cur) return;
    const now = i === cur;
    const landed = !now || q >= (b.go ? 0.6 : 0.3);
    if (b.at && (now || !b.go)) show(b.at);
    if (b.go) {
      show(b.go[0]);
      if (landed) { show(b.go[1]); walked.add(b.go.join('>')); }
      else dot = [b.go, q / 0.6];
    }
    if (landed) {
      Object.assign(state, b.set);
      Object.assign(label, b.rename);
    }
    if (b.say) { say = b.say; sayQ = now ? ph(q, 0, 0.45) : 1; }
    if (now) focus = b.at;
  });
  const lines = new Map();
  for (const [a, b] of story.edges) {
    if (state[a] === 'hide' || state[b] === 'hide') continue;
    const p = path(node[a], node[b], label[a].length, label[b].length);
    const c = walked.has(`${a}>${b}`) ? 'cyan' : 'dim';
    for (const [x, y, ch] of p) {
      const k = `${x},${y}`, o = lines.get(k), m = MASK[ch];
      // Where two arrows meet, their lines join into one glyph; an arrowhead is never covered.
      if (!o) lines.set(k, { x, y, ch, c });
      else if (m && MASK[o.ch]) lines.set(k, { x, y, ch: GLYPH[m | MASK[o.ch]] ?? ch, c: c === 'cyan' ? c : o.c });
      else if (!m) lines.set(k, { x, y, ch, c: c === 'cyan' ? c : o.c });
    }
  }
  for (const { x, y, ch, c } of lines.values()) cv.put(x, y, ch, c);
  for (const n of story.nodes) {
    const s = STATES[state[n.id]];
    if (!s) continue;
    const c = n.id === focus ? 'bold yellow' : s[1];
    cv.put(n.col * CW, n.row * 2, `${s[0]} ${label[n.id]}`, c);
  }
  if (dot) {
    const [[a, b], k] = dot;
    const p = path(node[a], node[b], label[a].length, label[b].length);
    if (p.length) { const [x, y] = p[Math.min(p.length - 1, Math.floor(k * p.length))]; cv.put(x, y, '●', 'bold yellow'); }
  }
  if (say) cv.put(1, 6, typed(say, sayQ), 'bold');
}
