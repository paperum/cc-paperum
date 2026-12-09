// The WHAT picture: the product as the person who uses it sees it. One still picture with a path through
// it: a ● moves stop by stop, and each stop lights up with what happens there. It plays once.
// Visual signs, most understood per second first:
//   1 color  = who or what kind ("paint": the same color for the same kind of thing everywhere)
//   2 route  = numbered stops shown from the start (1 2 3), a stop turns to a green ✓ once passed
//   3 signs  = one emoji per stop, beside its caption (👆 you click, 🤖 the computer, 🏆 a win)
//   4 pips   = ●●○ under the picture: how far along the walk is
//   5 fun    = the ● pulses on its way and leaves a dotted trail, the stop flashes when reached,
//              the last stop sparkles
// It is drawn again only when the product changes, not on every step.
import { clean } from './slots.js';
import { isWide } from './canvas.js';

export const PROD_W = 62, PROD_H = 15; // the frame's inside: 14 picture rows and the caption row
const ROWS = PROD_H - 1, COLS = 60;
const MOVE_T = 16; // 0.8 s from one stop to the next
const STOP_T = 50; // a stop: the move in, then it holds lit with its caption (2.5 s in all)
const ZOOM_GAP = 20; // the end holds 1 s before ZOOM's turn

const GOAL = 'Draw one picture of the product that shows the flow or the relations, of any type, that best show it as the person who uses it sees it, and the path through the picture that shows that flow or those relations: the places it passes, in order. Not the code.';
// With the files this task changed: a session about two products drew the wrong one without them.
const GOAL_FILES = GOAL.replace('of the product that', 'of the product whose files this task changed, that');

export function productFlowPrompt({ task, steps = [], answer = '', history = [], files = [] }) {
  return [
    ...(history.length ? ['Earlier in this session, oldest first:', '<session>', ...history.slice(-30), '</session>', ''] : []),
    `A person gave this ${history.length ? 'current ' : ''}task to a coding assistant:`,
    '<task>', task.slice(0, 3000), '</task>',
    ...(steps.length ? ['', 'Steps the assistant took so far:', '<steps>', ...steps.slice(-40), '</steps>'] : []),
    ...(answer ? ['', 'The assistant answered:', '<answer>', answer.slice(0, 6000), '</answer>'] : []),
    ...(files.length ? ['', 'Files this task changed:', '<files>', ...files.slice(-30), '</files>'] : []),
    '',
    files.length ? GOAL_FILES : GOAL,
    `Draw it in a terminal, as text: box-drawing characters, letters and emoji. ${COLS} columns wide at most (an emoji takes 2), ${ROWS} rows at most.`,
    'Make it clear in one glance: an emoji beside each main thing, few words, the same color for the same kind of thing.',
    'Each stop has one emoji sign that shows what happens there.',
    '',
    'Answer with JSON only, in this shape:',
    '{"title": "<the product\'s name, max 40 chars>", "rows": ["<one row of the picture>"], "path": [{"at": "<text that is in the picture, where this stop is>", "sign": "<one emoji>", "say": "<what happens here, max 50 chars>"}], "paint": [{"at": "<text in the picture>", "color": "<red, green, blue, magenta or cyan>"}]}',
    'paint colors every place of that text: 2 to 5 entries, one color per kind of thing (the user\'s things one color, the system\'s another, success green, errors red).',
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

export const productFrames = (p) => p.path.length * STOP_T + ZOOM_GAP;

// Display columns of the text before index i of row r.
const colOf = (r, i) => [...r.slice(0, i)].reduce((a, ch) => a + width(ch), 0);

const COLORS = new Set(['red', 'green', 'blue', 'magenta', 'cyan']); // yellow is kept for "here"
// One emoji, or '' (the caption has room for one sign only).
const fitSign = (v) => { const ch = [...String(v ?? '')].find((c) => isWide(c)); return ch || ''; };
const SAY = 50;

/** The model's reply as { title, rows, path: [{ x, y, w, say, sign }], paint: [{ at, color }] }; a stop whose
 *  text is not in the picture is dropped. Throws when the picture is empty or fewer than 2 stops are found. */
export function fitProductFlow(text) {
  const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  let rows = (Array.isArray(raw.rows) ? raw.rows : []).filter((r) => typeof r === 'string').slice(0, ROWS).map(fitRow);
  // The blank columns every row starts with are cut, and blank rows at the top and bottom: WHAT is as small as its picture.
  const indent = Math.min(...rows.filter((r) => r.trim()).map((r) => r.length - r.trimStart().length));
  if (indent > 0 && Number.isFinite(indent)) rows = rows.map((r) => r.slice(indent));
  while (rows.length && !rows[0].trim()) rows.shift();
  while (rows.length && !rows.at(-1).trim()) rows.pop();
  while (rows.length && !rows.at(-1).trim()) rows.pop();
  while (rows.length && !rows[0].trim()) rows.shift();
  const path = (Array.isArray(raw.path) ? raw.path : []).flatMap((s) => {
    const at = typeof s?.at === 'string' ? s.at.trim() : '';
    if (!at) return [];
    const y = rows.findIndex((r) => r.includes(at));
    if (y < 0) return [];
    const i = rows[y].indexOf(at);
    return [{ at, x: colOf(rows[y], i), y, w: colOf(at, at.length), say: clean(typeof s.say === 'string' ? s.say : '', SAY), sign: fitSign(s.sign) }];
  });
  const paint = (Array.isArray(raw.paint) ? raw.paint : []).flatMap((e) => {
    const at = typeof e?.at === 'string' ? e.at.trim() : '';
    const color = typeof e?.color === 'string' ? e.color.trim().toLowerCase() : '';
    return at && COLORS.has(color) && rows.some((r) => r.includes(at)) ? [{ at, color }] : [];
  }).slice(0, 6);
  if (!rows.length) throw new Error('no picture');
  if (path.length < 2) throw new Error(`${path.length} stop found in the picture`);
  return { title: clean(typeof raw.title === 'string' ? raw.title : '', 40), rows, path, paint };
}

const word = (ch) => /[\p{L}\p{N}]/u.test(ch ?? '');
// Color every place of each paint text; a match inside a longer word ("X" in "TEXT") is skipped.
function paintRows(cv, p, ox, oy) {
  for (const { at, color } of p.paint ?? []) {
    p.rows.forEach((r, y) => {
      for (let i = r.indexOf(at); i >= 0; i = r.indexOf(at, i + 1)) {
        if (word(r[i - 1]) && word(at[0]) || word(r[i + at.length]) && word(at.at(-1))) continue;
        const x0 = ox + colOf(r, i), w = colOf(at, at.length);
        for (let x = x0; x < x0 + w; x++) { const c = cv.g[oy + y]?.[x]; if (c) c[1] = `bold ${color}`; }
      }
    });
  }
}

// The cells from stop a to stop b: along the row first, then up or down.
function route(a, b) {
  const [ax, ay] = a, [bx, by] = b, cells = [];
  for (let x = ax; x !== bx; x += Math.sign(bx - ax)) cells.push([x, ay]);
  for (let y = ay; y !== by; y += Math.sign(by - ay)) cells.push([bx, y]);
  cells.push([bx, by]);
  return cells;
}

const blank = (cv, x, y) => cv.g[y]?.[x]?.[0] === ' ';
// The badge cell of a stop, one space away from its text so it does not read as part of a word: left of
// the text, else right of it; none when there is no room.
function badgeAt(cv, s, ox, oy) {
  const x = ox + s.x, y = oy + s.y;
  const free = (a, b) => { for (let i = a; i <= b; i++) if (i < 0 || i >= cv.w || !blank(cv, i, y)) return false; return true; };
  if (free(x - 2, x - 1) && (x - 3 < 0 || blank(cv, x - 3, y))) return [x - 2, y];
  if (free(x + s.w, x + s.w + 1) && (x + s.w + 2 >= cv.w || blank(cv, x + s.w + 2, y))) return [x + s.w + 1, y];
  return undefined;
}

const SPARK = ['✦', '✧', '·', '*'], SPARK_C = ['bold magenta', 'bold cyan', 'bold green', 'bold yellow'];

/** The room the picture needs, at most PROD_W x PROD_H: its widest row with a margin for the stop marks,
 *  or its longest caption; its rows with one blank row above and below, and the caption row. */
export function productSize(p) {
  const wide = Math.max(...p.rows.map((r) => colOf(r, r.length)));
  const n = p.path.length;
  const cap = Math.max(0, ...p.path.map((s) => (n <= 8 ? n : 5) + 2 + (s.sign ? 3 : 0) + s.say.length)) + 2;
  return { w: Math.min(PROD_W, Math.max(wide + 4, cap)), h: Math.min(PROD_H, p.rows.length + 2 + 1) };
}

/** Frame f of the flow picture: the picture with its colors and numbered stops, a ● moving to the next stop,
 *  the stop lit with its sign and caption. */
export function productScene(cv, f, p) {
  const wide = Math.max(...p.rows.map((r) => colOf(r, r.length)));
  const rows = cv.h - 1; // the picture's rows: the canvas less its caption row
  const ox = Math.max(0, Math.floor((cv.w - wide) / 2));
  const oy = Math.max(0, Math.floor((rows - p.rows.length) / 2));
  p.rows.forEach((r, k) => cv.put(ox, oy + k, r, ''));
  paintRows(cv, p, ox, oy);
  const n = p.path.length;
  const k = Math.min(n - 1, Math.floor(f / STOP_T));
  const into = f >= n * STOP_T ? STOP_T : f - k * STOP_T;
  const moving = k > 0 && into < MOVE_T;
  const mid = (s) => [ox + s.x + Math.floor(s.w / 2), oy + s.y];
  const badges = p.path.map((s) => badgeAt(cv, s, ox, oy));

  // The numbered stops: a passed stop is a green ✓, the next ones a dim number, the current one lit.
  badges.forEach((b, j) => {
    if (!b) return;
    const [x, y] = b;
    if (j < k) cv.g[y][x] = ['✓', 'bold green'];
    else if (j === k && !moving) cv.g[y][x] = [n > 9 ? '●' : String(j + 1), 'bold black on-yellow'];
    else cv.g[y][x] = [n > 9 ? '○' : String(j + 1), 'dim'];
  });

  const to = p.path[k];
  if (moving) {
    const cells = route(mid(p.path[k - 1]), mid(to));
    const m = Math.min(cells.length - 1, Math.floor(cells.length * (into + 1) / MOVE_T));
    // On text the ● does not hide it: the text takes the color (a covered letter read as a typo).
    const mark = ([x, y], dot, on, off) => {
      const c = cv.g[y]?.[x];
      if (c) cv.g[y][x] = c[0] === ' ' ? [dot, on] : [c[0], off];
    };
    cells.slice(0, m).forEach((c) => mark(c, '·', 'yellow', 'yellow'));
    mark(cells[m], into % 4 < 2 ? '●' : '◉', 'bold yellow', 'bold black on-yellow');
  } else {
    // At the stop: its text lit (a white flash for the first frames), its sign and caption under the picture.
    const lit = into < 3 && k > 0 ? 'bold black on-white' : 'bold black on-yellow';
    for (let x = ox + to.x; x < ox + to.x + to.w; x++) { const c = cv.g[oy + to.y]?.[x]; if (c) cv.g[oy + to.y][x] = [c[0], lit]; }
    // The last stop sparkles: stars twinkle in the empty cells around it.
    if (k === n - 1 && n > 1) {
      const [x0, x1, y] = [ox + to.x - 2, ox + to.x + to.w + 1, oy + to.y];
      [[x0, y - 1], [x1, y - 1], [x0, y + 1], [x1, y + 1], [x0 - 1, y], [x1 + 1, y]].forEach(([x, yy], i) => {
        if (blank(cv, x, yy) && yy < rows) cv.g[yy][x] = [SPARK[(i + (f >> 1)) % 4], SPARK_C[(i + (f >> 2)) % 4]];
      });
    }
  }
  // The caption row: ●●○ how far along, the stop's sign, what happens there.
  const pips = n <= 8 ? p.path.map((_, j) => (j < k || (j === k && !moving) ? '●' : '○')).join('') : `${k + 1}/${n}`;
  const say = moving ? '' : to.say;
  const signW = !moving && to.sign ? 3 : 0;
  const all = pips.length + 2 + signW + say.length;
  let x = Math.max(1, Math.floor((cv.w - all) / 2));
  cv.put(x, cv.h - 1, pips, 'bold yellow');
  x += pips.length + 2;
  if (signW) { cv.put(x, cv.h - 1, to.sign, ''); x += signW; }
  if (say) cv.put(x, cv.h - 1, say, 'bold yellow');
}
