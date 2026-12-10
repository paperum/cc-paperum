// One page: ZOOM is the big square, WHAT a small square in its top-right corner.
//   1 WHAT  the product as the person who uses it sees it: a moving picture. It plays once.
//           The header ends with the session's things.
//   2 ZOOM  the inside of the ◉ part (the part this task changed most). It wraps around WHAT: a strip
//           left of WHAT says what the picture shows (title, point, facts), and the task picture, which
//           loops, takes the full width under WHAT.
// No frames: WHAT has its own background color, and each panel's tag has its own color.
// The software map is still asked for: it picks the ◉ part.
import { Canvas } from './canvas.js';
import { MECH_W, MECH_H } from './mech.js';

export const PAGE_W = MECH_W + 2; // ZOOM's picture and its frame, one column on each side
const WHAT_BG = 'on-x236'; // WHAT's background: it parts WHAT from ZOOM without a frame
const TOP_BG = 'on-@userMessageBackground'; // a theme key: a soft grey that follows the theme
const WAIT_SIZE = { w: 40, h: 6 }; // WHAT's room before its picture comes
export const ZOOM_X = 1; // the column where ZOOM's picture starts, inside its frame
const ZOOM_ROWS = 10; // the rows ZOOM takes when no picture says otherwise (the steps list)
// Where things go: WHAT is as big as its picture (whatSize), the strip left of it holds ZOOM's words, and
// ZOOM's picture starts under the taller of the two, after one blank row. top = that row.
// In a pane narrower than the page (page.cols), WHAT moves left so its right edge stays in view; the strip keeps
// at least 12 columns, so in a very narrow pane WHAT can still be cut.
export function pageLayout(page) {
  const { w, h } = page.whatSize ?? WAIT_SIZE;
  const wx = Math.max(Math.min(PAGE_W, page.cols ?? PAGE_W) - w, Math.min(PAGE_W - w, 14));
  const sw = wx - 2;
  return { ww: w, wh: h, wx, sx: 0, sw, top: 1 + Math.max(h, stripText(page, sw).length) + 1 };
}
// ZOOM is as tall as its picture, not MECH_H, so the page fits the screen.
export const pageHeight = (zoomRows = ZOOM_ROWS, top = pageLayout({}).top) => top + zoomRows + 1; // + the frame's bottom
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
//   zoomPoint, zoomFacts, zoomCaption, memeReady, whatSize }. drawWhat draws WHAT into whatSize (w x h); drawZoom draws
//   ZOOM into MECH_W x MECH_H. zoom = mark the part this task changed most (◉). tasks = the session's things
//   for the WHAT header; changed = this task's steps that changed a file.
export function pageScene(cv, page) {
  const { whole, step = '' } = page;
  const cc = step ? partOf(whole, step) : undefined;
  // The part this task changed most; before any change, the map's own pick, then the part of the step now.
  const hereId = page.zoom ? (busiestPart(whole, page.changed) ?? whole?.here ?? cc) : undefined;
  const zoomC = zoomAccent();

  // The header: WHAT's tag and the product's name, the session's things at the right end.
  cv.put(0, 0, ' '.repeat(PAGE_W), BAND);
  cv.put(0, 0, ' 1 WHAT ', `bold black ${accent.on}`);
  const tail = sessionTail(page.tasks ?? []);
  // The title first: the note only when the title still has room beside it.
  const note = page.note && PAGE_W - TAG - tail.length - page.note.length - 3 >= Math.min(24, (page.title ?? '').length) ? ` ${page.note} ` : '';
  cv.put(TAG, 0, short(page.title || 'waiting for a task', Math.max(8, PAGE_W - TAG - 1 - tail.length - note.length)), `bold white ${BAND}`);
  if (note) cv.put(PAGE_W - tail.length - note.length, 0, note, `${accent.fg} ${BAND}`);
  if (tail) cv.put(PAGE_W - tail.length, 0, tail, 'bold black on-white');

  // 1 WHAT in the top-right corner, as big as its picture, on its own background.
  const L = pageLayout(page);
  const sub = new Canvas(L.ww, L.wh);
  page.drawWhat?.(sub);
  for (let y = 0; y < L.wh; y++) for (let x = 0; x < L.ww; x++) {
    const [ch, st = ''] = sub.g[y][x];
    // Text with no color of its own is white on the dark background, in either terminal theme.
    cv.g[1 + y][L.wx + x] = [ch || ' ', /on-/.test(st) ? st : `${onDark(st)} ${WHAT_BG}`.trim()];
  }

  // 2 ZOOM, the strip left of WHAT: its tag, the part it looks into, then what the picture shows.
  const here = whole?.parts.find((p) => p.id === hereId);
  cv.put(L.sx, 1, ' 2 ZOOM ', `bold black ${zoomC.on}`);
  const meme = page.memeReady ? ' 😂 meme ↓ ' : '';
  if (meme) cv.put(L.sx + 9, 1, meme, `bold black ${zoomC.on}`);
  cv.put(L.sx, 2, short(`inside ◉ ${here ? here.label : 'the part worked on now'}`, L.sw), zoomC.fg);
  stripText(page, L.sw).forEach(([t, st], i) => { if (i > 1) cv.put(L.sx, 1 + i, t, st); });
  // The top (WHAT and the words about ZOOM) is one area, the picture under it another: the words sit on the
  // theme's own soft background, so the eye sees where the top ends and the picture starts.
  for (let y = 1; y < L.top - 1; y++) for (let x = 0; x < L.wx - 1; x++) {
    const [ch, st = ''] = cv.g[y][x];
    if (!/on-/.test(st)) cv.g[y][x] = [ch || ' ', `${st} ${TOP_BG}`.trim()];
  }

  // 2 ZOOM, the picture: the full width under WHAT. Its used rows, then its caption (its last row).
  const zh = cv.h - L.top - 1; // the last row is the frame's bottom
  const zc = new Canvas(MECH_W, MECH_H);
  page.drawZoom?.(zc);
  const copy = (from, to) => { for (let x = 0; x < MECH_W; x++) cv.g[to][ZOOM_X + x] = zc.g[from][x]; };
  for (let r = 0; r < zh - 1; r++) copy(r, L.top + r);
  copy(page.zoomCaption ? MECH_H - 1 : zh - 1, L.top + zh - 1);
  zoomFrame(cv, L, zoomC.fg);
}

// ZOOM's frame: a thick line in ZOOM's color round the picture only (not the words above it), so the eye
// sees at once where the picture is. Half blocks on top and bottom, full blocks on the sides.
function zoomFrame(cv, L, color) {
  const st = color, r = PAGE_W - 1, t = L.top - 1, b = cv.h - 1;
  const put = (x, y, ch) => { if (y >= 0 && y < cv.h && x >= 0 && x < cv.w) cv.g[y][x] = [ch, st]; };
  for (let x = 0; x <= r; x++) { put(x, t, '▄'); put(x, b, '▀'); }
  // The top edge says the words above are about this picture.
  const say = ' ▲ the words above, drawn ▼ ';
  cv.put(4, t, say, `bold x255 ${color.replace(/^x/, 'on-x')}`);
  for (let y = t + 1; y < b; y++) { put(0, y, '█'); put(r, y, '█'); }
}

// WHAT's text on its fixed dark background: the terminal's own colors (ANSI names, the default) change with
// its theme, so a light theme's dark blue on this grey cannot be read. Every color becomes a fixed light one.
const LIGHT = { red: 'x203', green: 'x114', yellow: 'x221', blue: 'x75', magenta: 'x177', cyan: 'x80', white: 'x255', black: 'x250' };
function onDark(st) {
  const words = st.split(' ').filter((w) => w && w !== 'dim');
  const dim = st.split(' ').includes('dim');
  let fg = dim ? 'x245' : 'x253';
  const out = words.filter((w) => {
    if (/^x\d+$/.test(w)) { fg = w; return false; }
    if (w in LIGHT) { fg = LIGHT[w]; return false; }
    return true;
  });
  return [...out, fg].join(' ');
}

// The strip's lines as [text, style]: the tag and the part (drawn apart), a blank, the title, the point, the facts.
function stripText(page, n) {
  const out = [['', ''], ['', '']];
  const para = (text, style, prefix = '') => {
    for (const line of wrap(text, n - prefix.length)) { out.push([prefix + line, style]); prefix = ' '.repeat(prefix.length); }
  };
  if (page.zoomTitle) { out.push(['', '']); para(page.zoomTitle, 'bold', '▼ '); }
  if (page.zoomPoint) { out.push(['', '']); para(page.zoomPoint, 'bold', '★ '); }
  if (page.zoomFacts?.length) { out.push(['', '']); page.zoomFacts.forEach((f, i) => para(f, '', `${i + 1} `)); }
  return out;
}

// ZOOM's color: the next accent after WHAT's, so the two panels differ at a glance.
function zoomAccent() {
  const n = ACCENTS[(ACCENTS.indexOf(accent.n) + 1) % ACCENTS.length];
  return { fg: `x${n}`, on: `on-x${n}` };
}
// Words into lines of at most n characters.
function wrap(text, n) {
  const out = [];
  let cur = '';
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    if (cur && cur.length + 1 + w.length > n) { out.push(cur); cur = ''; }
    cur = cur ? `${cur} ${w}` : w.slice(0, n);
  }
  if (cur) out.push(cur);
  return out;
}
