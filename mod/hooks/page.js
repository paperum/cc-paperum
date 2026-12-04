// One page, two panels read from top to bottom:
//   1 WHAT  the product as the person who uses it sees it: a moving picture in a frame. It plays once.
//           The header ends with the session's things.
//   2 ZOOM  the inside of the ◉ part (the part this task changed most): the task picture, which loops.
// The software map is still asked for: it picks the ◉ part.
import { Canvas } from './canvas.js';
import { MECH_W, MECH_H } from './mech.js';
import { PROD_W, PROD_H } from './product.js';

export const PAGE_W = MECH_W + 2; // 66: the old task picture plus the frame's two sides
// WHAT header, frame top, the picture and its caption, frame bottom
const TOP_H = 1 + 1 + PROD_H + 1;
export const ZOOM_TOP = TOP_H; // the row of ZOOM's frame top; its picture starts one row below
// 2 ZOOM under WHAT: the frame's top (with the panel's name), the picture's rows, the frame's bottom.
// A task picture uses 5-12 of its MECH_H rows plus a caption, so ZOOM is as tall as its picture, not MECH_H:
// the page fits the screen.
const ZOOM_ROWS = 12; // the rows ZOOM takes when no picture says otherwise (the steps list)
export const pageHeight = (zoomRows = ZOOM_ROWS) => TOP_H + 1 + zoomRows + 1;
export const PAGE_H = pageHeight();
// The rows a picture needs: its tallest frame (drawn at several points of its play), plus the caption row.
export function zoomRows(draw) {
  let top = 0;
  for (const t of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
    const c = new Canvas(MECH_W, MECH_H);
    draw(c, t);
    for (let y = 0; y < MECH_H - 1; y++) if (c.g[y].some(([ch]) => ch && ch !== ' ')) top = Math.max(top, y);
  }
  return Math.min(MECH_H, top + 1 + 1);
}
const BAND = 'on-x240'; // a mid grey: x236 looked black on a dark terminal
// Each Claude Code session has its own accent color, so tabs differ at a glance. It frames the panels and
// fills the header tags. Red, green and yellow keep their meaning (bad, good, look here) and are not used as accents.
// Six hues that are far apart: orange, blue, pink, purple, teal, brown. Near neighbours (blue and cyan) looked the same.
// Each has contrast of at least 3:1 against both a white and a black terminal, and black tag text on it is readable.
export const ACCENTS = [166, 33, 169, 99, 30, 136];
export const accent = { n: 166, fg: 'x166', on: 'on-x166' };
// n: an accent number from ACCENTS, or any text (picked by its hash).
export function setAccent(n) {
  if (typeof n !== 'number') {
    let h = 0;
    for (const ch of String(n ?? '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    n = ACCENTS[h % ACCENTS.length];
  }
  accent.n = n;
  accent.fg = `x${n}`;
  accent.on = `on-x${n}`;
}
setAccent('');

// The part of the whole map a step belongs to: the part with the longest file name found in the step.
export function partOf(whole, step) {
  let best, size = 0;
  for (const p of whole?.parts ?? []) {
    for (const f of p.files ?? []) {
      const name = f.split('/').filter(Boolean).at(-1) ?? '';
      for (const k of [f, name]) if (k.length > size && k.length > 2 && step.includes(k)) { best = p.id; size = k.length; }
    }
  }
  return best;
}

// The part this task changed most: the part with the most file-changing steps. Ties go to the latest.
export function busiestPart(whole, changed = []) {
  const count = new Map();
  let best, top = 0;
  for (const s of changed) {
    const id = partOf(whole, s);
    if (!id) continue;
    const n = (count.get(id) ?? 0) + 1;
    count.set(id, n);
    if (n >= top) { best = id; top = n; }
  }
  return best;
}

// Two titles name the same product when their first two words match ("URL shortener with accounts",
// "URL shortener: links and clicks").
export const sameThing = (a, b) => {
  const head = (t) => t.toLowerCase().split(':')[0].split(' ').filter(Boolean).slice(0, 2).join(' ');
  return head(a) === head(b);
};

// A tool call in plain words: "reads src/mech.js", "runs: Start the game server".
export function plainStep(tool, f) {
  const file = (p) => String(p ?? '').split('/').filter(Boolean).slice(-2).join('/');
  if (tool === 'Read') return `reads ${file(f.file_path)}`;
  if (tool === 'Edit' || tool === 'MultiEdit' || tool === 'NotebookEdit') return `changes ${file(f.file_path ?? f.notebook_path)}`;
  if (tool === 'Write') return `writes ${file(f.file_path)}`;
  if (tool === 'Bash') return `runs: ${f.description ?? f.command ?? ''}`;
  if (tool === 'Grep') return `searches the code for "${f.pattern ?? ''}"`;
  if (tool === 'Glob') return `looks for files ${f.pattern ?? ''}`;
  if (tool === 'Agent' || tool === 'Task') return `asks a helper: ${f.description ?? ''}`;
  if (tool === 'WebSearch') return `searches the web: ${f.query ?? ''}`;
  if (tool === 'WebFetch') return `reads a web page`;
  if (tool.startsWith('mcp__')) return `uses ${tool.split('__').slice(1).join(' ')}`;
  return `uses ${tool}`;
}

// The task panel while no picture of this task is ready: what Claude Code does now, newest step last.
// state = 'thinking…' before the first step, 'done' when the turn ended, else '' (working). tick moves
// the ☺ in the header while Claude Code works, so the panel shows it is alive.
export function doingScene(cv, doing, drawing, state = '', tick = 0) {
  const busy = state !== 'done' && state !== 'waiting';
  const walk = busy ? [0, 1, 2, 1][Math.floor(tick / 5) % 4] : 0;
  cv.put(1 + walk, 0, '☺', 'bold cyan');
  cv.put(5, 0, `Claude Code: ${state || 'working'}`, 'bold');
  if (drawing) cv.put(MECH_W - 21, 0, 'picture on the way…', 'dim');
  const fit = Math.floor((MECH_H - 2) / 2);
  const last = doing.slice(-fit);
  if (!last.length) cv.put(3, 2, busy ? 'reading the task…' : 'the inside of the ◉ part shows here when a task starts', busy ? 'cyan' : 'dim');
  last.forEach((s, i) => {
    const now = i === last.length - 1 && busy;
    cv.put(1, 2 + i * 2, now ? '☺ ' : '✓ ', now ? 'bold cyan' : 'green');
    cv.put(4, 2 + i * 2, s.slice(0, MECH_W - 5), now ? 'bold' : 'dim');
  });
}

// The WHAT panel while its picture is on the way: what is drawn, and a walking ☺. part = the thing's name.
export function waitScene(cv, part, drawing, tick = 0) {
  const msg = drawing ? `drawing ${part || 'what the user sees'}…` : 'no picture yet';
  const y = Math.floor(cv.h / 2) - 1;
  const x = Math.max(1, Math.floor((cv.w - msg.length) / 2));
  cv.put(x, y, msg, drawing ? 'cyan' : 'dim');
  if (drawing) cv.put(x + [0, 2, 4, 6, 4, 2][Math.floor(tick / 4) % 6], y + 2, '☺', 'bold cyan');
}


const TAG = 9; // the panel tag (" 1 WHAT ") takes the first columns
const short = (t, n) => (t.length <= n ? t : t.slice(0, n - 1).trimEnd() + '…');

// The session's things, at the right end of the WHAT header: the one before, then the current one.
// Shown only once the session has built more than one thing.
function sessionTail(all) {
  // One entry per product: a later title of the same product replaces the one before.
  const tasks = all.reduce((out, t) => (out.length && sameThing(out.at(-1), t) ? [...out.slice(0, -1), t] : [...out, t]), []);
  if (tasks.length < 2) return '';
  const [a, b] = tasks.slice(-2).map((t) => short(t.split(':')[0], 14));
  return ` ${tasks.length > 2 ? '… ' : ''}${a} ─▶ ◉ ${b} `;
}

// page = { whole, tasks, changed, step, zoom, title, note, drawWhat(canvas), drawZoom(canvas), zoomTitle,
//   zoomCaption, memeReady }. drawWhat draws WHAT into PROD_W x PROD_H; drawZoom draws ZOOM into MECH_W x MECH_H.
// zoom = mark the part this task changed most (◉). tasks = the session's things for the WHAT header;
// changed = this task's steps that changed a file.
export function pageScene(cv, page) {
  const { whole, step = '' } = page;
  const cc = step ? partOf(whole, step) : undefined;
  // The part this task changed most; before any change, the map's own pick, then the part of the step now.
  const hereId = page.zoom ? (busiestPart(whole, page.changed) ?? whole?.here ?? cc) : undefined;
  const R = PAGE_W - 1;

  // 1 WHAT: the header, then the picture in its frame.
  cv.put(0, 0, ' '.repeat(PAGE_W), BAND);
  cv.put(0, 0, ' 1 WHAT ', `bold black ${accent.on}`);
  const tail = sessionTail(page.tasks ?? []);
  // The title first: the note only when the title still has room beside it.
  const note = page.note && PAGE_W - TAG - tail.length - page.note.length - 3 >= Math.min(24, (page.title ?? '').length) ? ` ${page.note} ` : '';
  cv.put(TAG, 0, short(page.title || 'waiting for a task', Math.max(8, PAGE_W - TAG - 1 - tail.length - note.length)), `bold white ${BAND}`);
  if (note) cv.put(PAGE_W - tail.length - note.length, 0, note, `${accent.fg} ${BAND}`);
  if (tail) cv.put(PAGE_W - tail.length, 0, tail, 'bold black on-white');
  const fb = 2 + PROD_H;
  cv.put(0, 1, '┌' + '─'.repeat(PAGE_W - 2) + '┐', accent.fg);
  cv.put(0, fb, '└' + '─'.repeat(PAGE_W - 2) + '┘', accent.fg);
  for (let y = 2; y < fb; y++) { cv.put(0, y, '│', accent.fg); cv.put(R, y, '│', accent.fg); }
  const sub = new Canvas(PROD_W, PROD_H);
  page.drawWhat?.(sub);
  for (let y = 0; y < PROD_H; y++) for (let x = 0; x < PROD_W; x++) cv.g[2 + y][2 + x] = sub.g[y][x];

  // 2 ZOOM: the inside of the ◉ part, as a moving picture, in a yellow frame. The panel's
  // name sits in the frame's top line. The picture's used rows, then its caption (its last row).
  const zy = TOP_H;
  const zh = cv.h - TOP_H - 4;
  const zb = zy + 1 + zh;
  cv.put(0, zy, '┌' + '─'.repeat(PAGE_W - 2) + '┐', accent.fg);
  cv.put(0, zb, '└' + '─'.repeat(PAGE_W - 2) + '┘', accent.fg);
  for (let y = zy + 1; y < zb; y++) { cv.put(0, y, '│', accent.fg); cv.put(R, y, '│', accent.fg); }
  const here = whole?.parts.find((p) => p.id === hereId);
  cv.put(1, zy, ' 2 ZOOM ', `bold black ${accent.on}`);
  const into = ` inside ◉ ${here ? here.label : 'the part worked on now'}`;
  const zt = page.zoomTitle ? ` · ${page.zoomTitle}` : '';
  // A meme waits for this task: the tag at the right end points down to it, under the page.
  const meme = page.memeReady ? ' 😂 meme ↓ ' : '';
  cv.put(9, zy, short(into + zt, PAGE_W - 12 - meme.length - 1) + ' ', `bold ${accent.fg}`);
  if (meme) cv.put(PAGE_W - 2 - meme.length - 1, zy, meme, `bold black ${accent.on}`);
  const zc = new Canvas(MECH_W, MECH_H);
  page.drawZoom?.(zc);
  const copy = (from, to) => { for (let x = 0; x < MECH_W; x++) cv.g[to][1 + x] = zc.g[from][x]; };
  for (let y = 0; y < zh - 1; y++) copy(y, zy + 1 + y);
  copy(page.zoomCaption ? MECH_H - 1 : zh - 1, zb - 1);
}
