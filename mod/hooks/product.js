// The WHAT picture: the product as the person who uses it sees it (approved goal, 2026-12-02). The model
// draws up to 3 frames of text (box lines and emoji) with a caption each; they play in order, once.
// It is drawn again only when the product changes, not on every step.
import { clean } from './slots.js';
import { isWide } from './canvas.js';

export const PROD_W = 62, PROD_H = 15; // the frame's inside: 14 picture rows and the caption row
const ROWS = PROD_H - 1, COLS = 60, MAX_FRAMES = 3;
const FRAME_T = 60; // 3 s a frame at 50 ms
const IN_T = 14; // the rows come in, top to bottom, over the first 0.7 s of a frame

const GOAL = 'Draw the product as the person who uses it sees it: the screen, the people, and one thing they do. Not the code.';
// With the files this task changed (approved 2026-12-02): a session about two products drew the wrong one.
const GOAL_FILES = 'Draw the product whose files this task changed, as the person who uses it sees it: the screen, the people, and one thing they do. Not the code.';

// files = the paths this task changed; without them the goal names no product (the prompt before 2026-12-02).
// goal: a goal sentence to test in place of the approved one (evals only).
export function productPrompt({ task, steps = [], answer = '', history = [], files = [], goal }) {
  return [
    ...(history.length ? ['Earlier in this session, oldest first:', '<session>', ...history.slice(-30), '</session>', ''] : []),
    `A person gave this ${history.length ? 'current ' : ''}task to a coding assistant:`,
    '<task>', task.slice(0, 3000), '</task>',
    ...(steps.length ? ['', 'Steps the assistant took so far:', '<steps>', ...steps.slice(-40), '</steps>'] : []),
    ...(answer ? ['', 'The assistant answered:', '<answer>', answer.slice(0, 6000), '</answer>'] : []),
    ...(files.length ? ['', 'Files this task changed:', '<files>', ...files.slice(-30), '</files>'] : []),
    '',
    goal ?? (files.length ? GOAL_FILES : GOAL),
    `Draw it in a terminal, as text: box-drawing characters, letters and emoji. ${COLS} columns wide at most (an emoji takes 2), ${ROWS} rows at most.`,
    `1 to ${MAX_FRAMES} frames, shown one after the other.`,
    '',
    'Answer with JSON only, in this shape:',
    '{"title": "<the product\'s name, max 40 chars>", "frames": [{"rows": ["<one row of the picture>"], "say": "<what happens in this frame, max 56 chars>"}]}',
    '',
    'Begin your reply with the character { right now.',
  ].join('\n');
}

// Display width of one character: an emoji 2, joiners and skin tones 0 (they would draw as extra squares).
const skip = (n) => n === 0xfe0f || n === 0x200d || (n >= 0x1f3fb && n <= 0x1f3ff) || n < 0x20 || (n >= 0x7f && n < 0xa0);
const width = (ch) => (skip(ch.codePointAt(0) ?? 0) ? 0 : isWide(ch) ? 2 : 1);

// A row cut to the width; a joined emoji (👨‍👩) keeps only its first emoji.
function fitRow(s) {
  let out = '', w = 0, joined = false;
  for (const ch of String(s).split('\t').join('  ')) {
    const n = ch.codePointAt(0) ?? 0;
    if (n === 0x200d) { joined = true; continue; }
    if (joined) { joined = false; continue; }
    const cw = width(ch);
    if (!cw) continue;
    if (w + cw > COLS) break;
    out += ch;
    w += cw;
  }
  return out.trimEnd();
}

// Checks the model's reply. Throws when no frame with a picture is left.
export function fitProduct(text) {
  const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const frames = (Array.isArray(raw.frames) ? raw.frames : []).slice(0, MAX_FRAMES).map((f) => {
    const rows = (Array.isArray(f?.rows) ? f.rows : []).filter((r) => typeof r === 'string').slice(0, ROWS).map(fitRow);
    while (rows.length && !rows.at(-1).trim()) rows.pop();
    while (rows.length && !rows[0].trim()) rows.shift();
    return { rows, say: clean(typeof f?.say === 'string' ? f.say : '', 56) };
  }).filter((f) => f.rows.length);
  if (!frames.length) throw new Error('no frame with a picture');
  return { title: clean(typeof raw.title === 'string' ? raw.title : '', 40), frames };
}

export const productFrames = (p) => (p.path ? p.path.length * STOP_T + ZOOM_GAP : p.frames.length * FRAME_T);

// ---- WHAT as one picture with a flow moving through it (to test; not live until its goal is approved) ----
// The person's rule (2026-12-03): "not to change images but to represent flow". One still picture; a ● moves
// along the path of one use, stop by stop, and each stop lights up with what happens there.
const MOVE_T = 16; // 0.8 s from one stop to the next
const STOP_T = 50; // a stop: the move in, then it holds lit with its caption (2.5 s in all)
const ZOOM_GAP = 20; // the end holds 1 s before ZOOM's turn
// The person's wording (2026-12-03): "one picture representing the flow or relations of any type that
// represents best how the person who uses it sees it". The path is what moves through the picture.
const FLOW_GOAL = 'Draw one picture of the product that shows the flow or the relations, of any type, that best show it as the person who uses it sees it, and the path through the picture that shows that flow or those relations: the places it passes, in order. Not the code.';
// With the changed files, the product is named by them, as in GOAL_FILES.
const FLOW_GOAL_FILES = FLOW_GOAL.replace('of the product that', 'of the product whose files this task changed, that');

export function productFlowPrompt(input) {
  const lines = productPrompt({ ...input, goal: input.files?.length ? FLOW_GOAL_FILES : FLOW_GOAL }).split('\n');
  const at = lines.findIndex((l) => l.startsWith('1 to '));
  return [
    ...lines.slice(0, at),
    '',
    'Answer with JSON only, in this shape:',
    '{"title": "<the product\'s name, max 40 chars>", "rows": ["<one row of the picture>"], "path": [{"at": "<text that is in the picture, where this stop is>", "say": "<what happens here, max 56 chars>"}]}',
    '',
    'Begin your reply with the character { right now.',
  ].join('\n');
}

// Display columns of the text before index i of row r.
const colOf = (r, i) => [...r.slice(0, i)].reduce((a, ch) => a + width(ch), 0);

/** The model's reply as { title, rows, path: [{ x, y, w, say }] }; a stop whose text is not in the picture is
 *  dropped. Throws when the picture is empty or fewer than 2 stops are found. */
export function fitProductFlow(text) {
  const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const rows = (Array.isArray(raw.rows) ? raw.rows : []).filter((r) => typeof r === 'string').slice(0, ROWS).map(fitRow);
  while (rows.length && !rows.at(-1).trim()) rows.pop();
  while (rows.length && !rows[0].trim()) rows.shift();
  const path = (Array.isArray(raw.path) ? raw.path : []).flatMap((s) => {
    const at = typeof s?.at === 'string' ? s.at.trim() : '';
    if (!at) return [];
    const y = rows.findIndex((r) => r.includes(at));
    if (y < 0) return [];
    const i = rows[y].indexOf(at);
    return [{ at, x: colOf(rows[y], i), y, w: colOf(at, at.length), say: clean(typeof s.say === 'string' ? s.say : '', 56) }];
  });
  if (!rows.length) throw new Error('no picture');
  if (path.length < 2) throw new Error(`${path.length} stop found in the picture`);
  return { title: clean(typeof raw.title === 'string' ? raw.title : '', 40), rows, path };
}

/** Frame f of the flow picture: the picture still, a ● moving to the next stop, the stop lit with its caption. */
export function productFlowScene(cv, f, p) {
  const wide = Math.max(...p.rows.map((r) => colOf(r, r.length)));
  const ox = Math.max(0, Math.floor((PROD_W - wide) / 2));
  const oy = Math.max(0, Math.floor((ROWS - p.rows.length) / 2));
  p.rows.forEach((r, k) => cv.put(ox, oy + k, r, ''));
  const k = Math.min(p.path.length - 1, Math.floor(f / STOP_T));
  const into = f >= p.path.length * STOP_T ? STOP_T : f - k * STOP_T;
  const to = p.path[k];
  const mid = (s) => [ox + s.x + Math.floor(s.w / 2), oy + s.y];
  if (k > 0 && into < MOVE_T) {
    // The ● on its way: along the row first, then up or down, the trail dim behind it.
    const [ax, ay] = mid(p.path[k - 1]), [bx, by] = mid(to);
    const cells = [];
    for (let x = ax; x !== bx; x += Math.sign(bx - ax)) cells.push([x, ay]);
    for (let y = ay; y !== by; y += Math.sign(by - ay)) cells.push([bx, y]);
    cells.push([bx, by]);
    const n = Math.min(cells.length - 1, Math.floor(cells.length * (into + 1) / MOVE_T));
    // On text the ● does not hide it: the text takes the color (a covered letter read as a typo, 2026-12-03).
    const mark = ([x, y], dot, on, off) => {
      const c = cv.g[y]?.[x];
      if (c) cv.g[y][x] = c[0] === ' ' ? [dot, on] : [c[0], off];
    };
    cells.slice(0, n).forEach((c) => mark(c, '·', 'yellow', 'yellow'));
    mark(cells[n], '●', 'bold yellow', 'bold black on-yellow');
    return;
  }
  // At the stop: its text lit, its caption under the picture.
  for (let x = ox + to.x; x < ox + to.x + to.w; x++) if (cv.g[oy + to.y]?.[x]) cv.g[oy + to.y][x] = [cv.g[oy + to.y][x][0], 'bold black on-yellow'];
  const n = `${k + 1}/${p.path.length} `;
  if (to.say) cv.put(Math.max(1, Math.floor((PROD_W - to.say.length - n.length) / 2)), PROD_H - 1, n + to.say, 'bold yellow');
}

// Draws frame number f (0 = start). Each frame's rows come in from the top, then it holds. After the
// last frame the picture stays on it.
export function productScene(cv, f, p) {
  if (p.path) return productFlowScene(cv, f, p);
  const i = Math.min(p.frames.length - 1, Math.floor(f / FRAME_T));
  const fr = p.frames[i];
  const into = i === p.frames.length - 1 && f >= productFrames(p) ? FRAME_T : f - i * FRAME_T;
  const shown = Math.ceil(fr.rows.length * Math.min(1, (into + 1) / IN_T));
  const wide = Math.max(...fr.rows.map((r) => [...r].reduce((a, ch) => a + width(ch), 0)));
  const x = Math.max(0, Math.floor((PROD_W - wide) / 2));
  const y = Math.max(0, Math.floor((ROWS - fr.rows.length) / 2));
  fr.rows.slice(0, shown).forEach((r, k) => cv.put(x, y + k, r, ''));
  const n = p.frames.length > 1 ? `${i + 1}/${p.frames.length} ` : '';
  if (fr.say) cv.put(Math.max(1, Math.floor((PROD_W - fr.say.length - n.length) / 2)), PROD_H - 1, n + fr.say, 'bold yellow');
}
