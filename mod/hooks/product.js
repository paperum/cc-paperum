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
    // A text-style emoji (🗺 🖼 🖥): the model counts it 2 cells, Terminal draws it in 1 with its picture spilling
    // over the next. A space after it makes the 2 cells: the picture spills into the space.
    if (ch.codePointAt(0) >= 0x1f000 && PICT.test(ch) && !isWide(ch) && w < COLS) { out += ' '; w++; }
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
  rows = snapBoxes(rows);
  const path =(Array.isArray(raw.path) ? raw.path : []).flatMap((s) => {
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

/** A saved picture read again by fitProductFlow; the saved one as it is when that fails. */
export function refitProduct(p) {
  try {
    return fitProductFlow(JSON.stringify({ title: p.title, rows: p.rows, paint: p.paint, path: p.path.map((s) => ({ at: s.at, say: s.say, sign: s.sign })) }));
  } catch { return p; }
}

// Box right lines: the model miscounts emoji and long text, so a row's right line ends 1-8 columns off its box's
// corner and the line breaks (2026-12-10). Each box (┌ ┐ on one row, └ under the ┌) is mended, smallest first:
// a line too far right loses spaces before it; when text fills that room, the box is widened to hold it; a line
// too far left gets spaces before it. The rows are worked on as cells, an emoji being two (its char, then '').
const TL = new Set(['┌', '╭', '┏', '╔']), TR = new Set(['┐', '╮', '┓', '╗']), BL = new Set(['└', '╰', '┗', '╚']);
const VERT = new Set(['│', '┃', '║', '┤', '┨', '╢']), BR = new Set(['┘', '╯', '┛', '╝']);
const BOX = new Set([...TL, ...TR, ...BL, ...VERT, ...BR, '─', '━', '═', '┬', '┴', '┼', '├']);
const HLINE = { '┌': '─', '╭': '─', '┏': '━', '╔': '═' };
// One miscounted cell (an emoji, text one too long) moves every line after it in that row, left lines of later
// boxes too (2026-12-10 game pictures). Each row inside boxes is set again segment by segment: each box line the
// row should have (its box's left and right columns) is matched to the nearest vertical line near it, and the
// segment before that line gives or takes cells to put the line on its column: spaces first, then line cells
// (─ of an arrow). Words are never pushed together: a box whose text does not fit is reported, to be widened.
const HORIZ = new Set(['─', '━', '═']);
function realign(g, boxes) {
  const over = new Map();
  g.forEach((row, y) => {
    const here = boxes.filter((bx) => bx.y0 < y && y < bx.y1);
    // Boxes that cross each other on purpose (one sticking out of another): the row is left as drawn.
    if (here.some((p) => here.some((q) => p.a < q.a && q.a < p.b && p.b < q.b))) return;
    const edges = here.flatMap((bx) => [{ x: bx.a, bx }, { x: bx.b, bx }]).sort((p, q) => p.x - q.x);
    if (!edges.length) return;
    const out = [];
    let cur = 0, drift = 0;
    for (const { x: e, bx } of edges) {
      let v = -1;
      for (let d = 0; d <= 8 && v < 0; d++) {
        for (const x of [e + drift + d, e + drift - d]) if (v < 0 && x >= cur && VERT.has(row[x])) v = x;
      }
      if (v < 0) continue;
      const seg = row.slice(cur, v);
      let need = e - (out.length + seg.length);
      // Too short: an arrow (──▶) gets longer in its line, any other segment gets spaces at its end.
      if (need > 0) {
        let h = seg.length - 1;
        while (h >= 0 && !HORIZ.has(seg[h])) h--;
        if (h >= 0) seg.splice(h, 0, ...Array(need).fill(seg[h]));
        else seg.push(...Array(need).fill(' '));
      }
      // Too long: spaces from the right end, one kept before the line; then cells of a line (an arrow's ─).
      for (const ok of [(i) => seg[i] === ' ' && seg[i - 1] === ' ', (i) => HORIZ.has(seg[i]) && HORIZ.has(seg[i - 1])]) {
        for (let i = seg.length - 1; i > 0 && need < 0; i--) if (ok(i)) { seg.splice(i, 1); need++; }
      }
      if (need < 0 && e === bx.b) over.set(bx, Math.max(over.get(bx) ?? 0, -need));
      out.push(...seg, row[v]);
      drift = out.length - 1 - e;
      cur = v + 1;
    }
    g[y] = [...out, ...row.slice(cur)];
  });
  return over;
}

// Lines outside boxes: a vertical line (or a corner it ends in) after an emoji, one or two columns right of the
// line it continues in the row above, is moved back: spaces or ─ cells are taken from just before it.
const DOWN = new Set(['│', '┃', '║', '┐', '┬', '┼', '┤', '├', '╮', '▼']);
const ENDS = new Set([...VERT, '┘', '└', '┴', '┼', '├', '╯', '╰', '▼', '▲']);
function alignStems(g) {
  for (let y = 1; y < g.length; y++) {
    const row = g[y], up = g[y - 1];
    let wide = 0;
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '') { wide++; continue; }
      if (!wide || !ENDS.has(row[x]) || DOWN.has(up[x])) continue;
      const k = [1, 2].find((d) => d <= wide && DOWN.has(up[x - d]));
      if (!k) continue;
      const before = row.slice(x - k - 1, x);
      if (before.every((ch) => ch === ' ') || before.every((ch) => HORIZ.has(ch))) { row.splice(x - k, k); x -= k; wide -= k; }
    }
  }
}

// No emoji in a box row (user, 2026-12-10): in the live pane every line after an emoji on its row moved 1 column
// right, so box lines broke. An emoji in a box row, or with a line after it, leaves its cells (inside a box the
// text closes up and the right border stays). It goes to the row above its box, else the row below, right of any
// line there and not past the box's right edge. With no room it is dropped (the stop's caption shows its sign).
const PICT = /\p{Extended_Pictographic}/u;
const LINE = (n) => (n >= 0x2190 && n <= 0x21ff) || (n >= 0x2500 && n <= 0x25ff);
const isEmoji = (ch) => !!ch && (isWide(ch) || (ch.codePointAt(0) >= 0x1f000 && PICT.test(ch)));
const lastLine = (row) => { let l = -1; row.forEach((ch, x) => { if (ch && LINE(ch.codePointAt(0))) l = x; }); return l; };
function emojiAway(g, boxes) {
  const boxRow = (y) => boxes.some((bx) => y >= bx.y0 && y <= bx.y1);
  const taken = [];
  for (let y = 0; y < g.length; y++) {
    const row = g[y];
    for (let x = row.length - 1; x >= 0; x--) {
      if (!isEmoji(row[x]) || !(boxRow(y) || lastLine(row) > x)) continue;
      const inner = boxes.find((bx) => y > bx.y0 && y < bx.y1 && x > bx.a && x < bx.b && VERT.has(row[bx.b]));
      const home = inner ?? boxes.find((bx) => y >= bx.y0 && y <= bx.y1 && x >= bx.a - 3 && x <= bx.b + 3);
      let n = row[x + 1] === '' ? 2 : 1;
      if (inner && row[x + n] === ' ' && x + n < inner.b) n++;
      taken.push({ ch: row[x], x, y, home });
      if (inner) { row.splice(x, n); row.splice(inner.b - n, 0, ...Array(n).fill(' ')); }
      else row.splice(x, n, ...Array(n).fill(' '));
    }
  }
  for (const { ch, x, y, home } of taken) {
    const w = isWide(ch) ? 2 : 1;
    for (const ty of home ? [home.y0 - 1, home.y1 + 1] : [y - 1, y + 1]) {
      if (ty < 0 || ty > g.length || (ty === g.length && g.length >= ROWS) || boxRow(ty)) continue;
      if (ty === g.length) g.push([]);
      const row = g[ty];
      const x0 = Math.max(home ? home.a + 1 : x, lastLine(row) + 2);
      const end = home ? home.b + 1 : COLS;
      if (x0 + w > end) continue;
      while (row.length < x0 + w) row.push(' ');
      if (row.slice(x0 - 1, x0 + w + 1).some((c) => c !== undefined && c !== ' ')) continue;
      row.splice(x0, w, ...(w === 2 ? [ch, ''] : [ch]));
      break;
    }
  }
  for (const row of g) while (row.length && row[row.length - 1] === ' ') row.pop();
  while (g.length && !g[g.length - 1].length) g.pop();
}

function findBoxes(g) {
  const boxes = [];
  g.forEach((row, y) => row.forEach((ch, a) => {
    if (!TL.has(ch)) return;
    let b = a + 1;
    while (b < row.length && !TR.has(row[b]) && !TL.has(row[b])) b++;
    if (!TR.has(row[b])) return;
    let y1 = y + 1;
    while (y1 < g.length && !BL.has(g[y1][a])) y1++;
    boxes.push({ y0: y, y1, a, b, line: HLINE[ch] });
  }));
  return boxes;
}

function snapBoxes(rows) {
  const g = rows.map((r) => Array.from(r).flatMap((ch) => (width(ch) === 2 ? [ch, ''] : width(ch) ? [ch] : [])));
  let boxes = findBoxes(g);
  // A box left open at the bottom of the picture gets its bottom row.
  const open = boxes.filter((bx) => bx.y1 === g.length && bx.y0 < g.length - 1);
  if (open.length && g.length < ROWS) {
    const bottom = [];
    for (const bx of open) {
      while (bottom.length < bx.a) bottom.push(' ');
      bottom.push({ '┌': '└', '╭': '╰', '┏': '┗', '╔': '╚' }[g[bx.y0][bx.a]], ...Array(bx.b - bx.a - 1).fill(bx.line), { '┐': '┘', '╮': '╯', '┓': '┛', '╗': '╝' }[g[bx.y0][bx.b]]);
    }
    g.push(bottom);
    boxes = findBoxes(g);
  }
  // A box whose text does not fit is widened on its top and bottom rows, and the rows are set again.
  for (let pass = 0; pass < 4; pass++) {
    const over = realign(g, boxes);
    if (!over.size) break;
    for (const [bx, k] of [...over].sort((p, q) => q[0].b - p[0].b)) {
      // The gap after the box gives the room when it can, so what stands right of the box keeps its place.
      for (const y of [bx.y0, bx.y1]) if (g[y]) {
        g[y].splice(bx.b, 0, ...Array(k).fill(bx.line));
        const gap = g[y].slice(bx.b + k + 1, bx.b + 2 * k + 2);
        if (gap.length === k + 1 && gap.every((ch) => ch === ' ')) g[y].splice(bx.b + k + 1, k);
      }
    }
    boxes = findBoxes(g);
  }
  alignStems(g);
  emojiAway(g, boxes);
  boxes.sort((p, q) => p.b - p.a - (q.b - q.a));
  for (const box of boxes) {
    const { y0, y1, a, line } = box;
    for (let y = y0 + 1; y < y1; y++) {
      const row = g[y], b = box.b;
      if (VERT.has(row[b])) continue;
      // This row's right line: the nearest vertical line from 4 columns left of the corner to 8 right of it.
      let c = -1;
      for (let d = 1; d <= 8 && c < 0; d++) { if (VERT.has(row[b + d])) c = b + d; else if (d <= 4 && b - d > a && VERT.has(row[b - d])) c = b - d; }
      if (c < 0) continue;
      if (c < b) { row.splice(c, 0, ...Array(b - c).fill(' ')); continue; }
      const k = c - b;
      // Keep one space before the line: take k spaces from the run just before it.
      let s = 0;
      while (s < k + 1 && row[c - 1 - s] === ' ') s++;
      if (s >= k + 1) { row.splice(c - k, k); continue; }
      // Another box on this row: the line found may be its edge, and a box crossing this one's edge is drawn on
      // purpose; the row is left as it is.
      if (row.slice(a + 1, c).some((ch) => BOX.has(ch))) continue;
      // The text fills the box: widen it by k, on its top, its bottom and every row already in line.
      g[y0].splice(b, 0, ...Array(k).fill(line));
      g[y1].splice(b, 0, ...Array(k).fill(line));
      for (let yy = y0 + 1; yy < y1; yy++) if (yy !== y && VERT.has(g[yy][b])) g[yy].splice(b, 0, ...Array(k).fill(' '));
      box.b = b + k;
    }
    // The bottom-right corner onto the line: line cells taken away or added just before it.
    const bot = g[y1], b = box.b;
    if (!bot || BR.has(bot[b])) continue;
    let c = -1;
    for (let d = 1; d <= 8 && c < 0; d++) { if (BR.has(bot[b + d])) c = b + d; else if (d <= 4 && b - d > a && BR.has(bot[b - d])) c = b - d; }
    if (c > b && bot.slice(b, c).every((ch) => ch === line)) bot.splice(b, c - b);
    else if (c >= 0 && c < b) bot.splice(c, 0, ...Array(b - c).fill(line));
  }
  return g.map((row) => row.join(''));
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
