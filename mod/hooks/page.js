// 2026-12-02, later: HOW is gone. ZOOM showed the same thing (the task's parts and what flows) and looked
// better, so ZOOM takes HOW's place as panel 2: WHAT, ZOOM, NOW. WHAT plays once, then ZOOM loops.
// The map is still asked for: it picks the ◉ part that ZOOM shows. The notes below are the page before that.
// One page, three panels shown at the same time, read from top to bottom (approved 2026-12-02):
//   1 WHAT  the product as the person who uses it sees it: a moving picture, in a frame. Drawn again only
//           when the product changes. Its frames play once. The header ends with the session's things.
//   2 HOW   the software map drawn as boxes: each part an emoji in a box, its name under it; arrows with
//           an emoji for what flows. When WHAT stops, HOW moves: each pipe's emoji travels along its
//           arrow in turn. ◉ yellow box = the part this task changed most, ✎ = parts changed.
//   3 NOW   one row: the work's steps, done ✓, now ☺, to come ○ (from Claude Code's to-do list).
//   and the live line: the step Claude Code takes now, in plain words.
//   4 ZOOM  (brought back 2026-12-02) the inside of the ◉ part: the moving task picture, in a yellow frame.
//           Order of movement: WHAT plays once, then ZOOM plays once, then HOW loops.
// Rule: only one panel moves at a time; the other two stay still. A still panel changes by a jump.
import { Canvas } from './canvas.js';
import { MECH_W, MECH_H } from './mech.js';
import { PROD_W, PROD_H } from './product.js';

export const PAGE_W = MECH_W + 2; // 66: the old task picture plus the frame's two sides
const HOW_H = 10; // a row for long arrows, two rows of boxes (box 3, name 1), one row of arrows between them
// WHAT header, frame top, the picture and its caption, frame bottom
const TOP_H = 1 + 1 + PROD_H + 1;
export const ZOOM_TOP = TOP_H; // the row of ZOOM's frame top; its picture starts one row below
// 2 ZOOM under WHAT: the frame's top (with the panel's name), the picture's rows, the frame's bottom.
// (The NOW row and the live line under it were removed 2026-12-03.)
// A task picture uses 5-12 of its MECH_H rows plus a caption (48 pictures, evals/decide, 2026-12-02), so ZOOM
// is as tall as its picture, not MECH_H: the page went from 59 rows to about 45 and fits the screen.
export const ZOOM_ROWS = 12; // the rows ZOOM takes when no picture says otherwise (the steps list)
export const pageHeight = (zoomRows = ZOOM_ROWS) => TOP_H + 1 + zoomRows + 1;
void HOW_H; // the HOW boxes are not drawn now; drawBoxes stays for the samples and a way back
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

// "Edit /Users/me/gits/x/src/mech.js" -> "Edit src/mech.js": the tool and the last two path parts.
export function shortStep(step) {
  const [tool, ...rest] = step.split(' ');
  const what = rest.join(' ');
  if (!what.startsWith('/')) return step;
  return `${tool} ${what.split('/').filter(Boolean).slice(-2).join('/')}`;
}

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


const TAG = 9; // the level tags (" 1 WHAT ", " 2 HOW ", " 3 NOW ") take the first columns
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

// Level 3: how the work goes now, one row. With Claude Code's to-do list: done ✓, now ☺, to come ○.
// Without one: the steps done so far and the step now. The oldest drop off the left.
// plan = [{text, status}]; doing = the steps in plain words; state = 'thinking…' | 'done' | ''.
function drawNow(cv, y, plan, doing, state) {
  cv.put(0, y, ' '.repeat(PAGE_W), BAND);
  cv.put(0, y, ' 3 NOW ', 'bold black on-white');
  // A step by its file: "changes shortener/server.js" -> "✎ server.js", "reads x/app.js" -> "reads app.js".
  // The same step again and again shows once, with a count.
  const named = (s) => {
    const [verb, ...rest] = s.split(' ');
    const file = rest.join(' ').split('/').at(-1);
    if (verb === 'changes' || verb === 'writes') return `✎ ${file}`;
    if (verb === 'reads') return `reads ${file}`;
    return s;
  };
  const runs = [];
  for (const s of doing.map(named)) {
    if (runs.length && runs.at(-1)[0] === s) runs.at(-1)[1]++;
    else runs.push([s, 1]);
  }
  const steps = runs.slice(-6).map(([s, n]) => (n > 1 ? `${s} ×${n}` : s));
  const all = plan.length
    ? plan.map((p) => [p.status === 'completed' ? '✓' : p.status === 'in_progress' ? '☺' : '○', p.text])
    : [...steps.map((s, i) => [i === steps.length - 1 && state !== 'done' ? '☺' : '✓', s]),
      ...(state === 'thinking…' ? [['☺', 'thinking…']] : state === 'done' ? [['✓', 'done']] : [])];
  if (!all.length) return cv.put(TAG, y, 'the steps show here when the task starts', `white ${BAND}`);
  const text = (it) => `${it[0]} ${it[1]}`;
  // Shorter step names before fewer steps: the first width at which all of them fit.
  const fits = (n) => all.map((it) => text([it[0], short(it[1], n)])).join(' ─▶ ').length <= PAGE_W - TAG - 1;
  // Below 18 the names stop saying anything: older steps drop off the left instead.
  const n = [24, 18].find(fits) ?? 18;
  const items = all.map((it) => [it[0], short(it[1], n)]);
  // Keep the step now in view: drop from the left until it fits, but never past the step now.
  // With no step now (the turn ended), the last step is the one to keep.
  const at = items.findIndex((it) => it[0] === '☺');
  const now = at < 0 ? items.length - 1 : at;
  let first = 0;
  const room = PAGE_W - TAG - 1;
  while (first < now && items.slice(first).map(text).join(' ─▶ ').length + 2 > room) first++;
  let x = TAG;
  if (first) { cv.put(x, y, '… ', `white ${BAND}`); x += 2; }
  for (const [i, it] of items.slice(first).entries()) {
    if (x >= PAGE_W - 2) break;
    if (i) { cv.put(x, y, ' ─▶ ', `white ${BAND}`); x += 4; }
    const style = it[0] === '☺' ? `bold cyan ${BAND}` : it[0] === '✓' ? `green ${BAND}` : `white ${BAND}`;
    const t = text(it).slice(0, PAGE_W - x - 1);
    cv.put(x, y, t, style);
    x += t.length;
  }
}

// Level 2: the software map as boxes, from row y0, HOW_H rows. The model's grid is 2 columns x 3 rows;
// it is drawn turned: 3 boxes across, 2 down (a part's model row is its place across).
const NO_ICON = '📦';
// flow = the HOW frame number while HOW moves, else undefined (still). While it moves, the pipes take turns
// in the map's order: the active pipe's emoji travels along its line from the first part to the second,
// waits at the arrow head, then the next pipe goes. The others keep their emoji in the middle.
const STEP_T = 2; // ticks per cell: 10 cells a second at 50 ms
const REST_T = 10; // ticks the emoji waits at the arrow head
function drawBoxes(cv, y0, whole, cc, hereId, touched, flow) {
  const parts = whole.parts;
  const across = Math.max(2, ...parts.map((p) => p.row + 1));
  const down = Math.max(1, ...parts.map((p) => p.col + 1));
  const CW = Math.floor(PAGE_W / across);
  const top = y0 + (down === 1 ? 2 : 1);
  const gap = top + 4; // the row between the two rows of boxes (under the names)
  const cx = (p) => p.row * CW + Math.floor(CW / 2); // the emoji takes cx-1 and cx
  const by = (p) => top + p.col * 5;
  const by_ = Object.fromEntries(parts.map((p) => [p.id, p]));
  // Default colour, not white: white text is invisible on a light terminal.
  const line = 'dim';
  const heads = [];
  // Each pipe, in the map's order: its emoji, where it rests (mid) and the cells it travels (path, from
  // the first part to the second; a pipe with no room to travel has a one-cell path).
  const flows = [];
  const pipes = whole.pipes.map(([a, b, , ic], i) => [by_[a], by_[b], ic, i]).filter(([a, b]) => a && b);
  // Pipes first, so a box drawn later is never cut by a line. A long pipe first, so a short one wins a cell.
  const far = ([a, b]) => Math.abs(a.row - b.row) > 1;
  const run = (from, to, y, forward) => {
    const xs = [];
    for (let x = from; x <= to; x++) xs.push([x, y]);
    return forward ? xs : xs.reverse();
  };
  for (const [a, b, ic, i] of [...pipes.filter(far), ...pipes.filter((p) => !far(p))]) {
    const dx = b.row - a.row, dy = b.col - a.col;
    if (!dy && Math.abs(dx) === 1) {
      // Side by side: an arrow between the boxes' middle rows, the emoji on it.
      const y = by(a) + 1;
      const from = Math.min(cx(a), cx(b)) + 3, to = Math.max(cx(a), cx(b)) - 4;
      for (let x = from; x <= to; x++) cv.put(x, y, '─', line);
      heads.push(dx > 0 ? [to, y, '▶', i] : [from, y, '◀', i]);
      // The emoji travels from from+2 on: from+1 is where ☺ stands beside the left box.
      flows[i] = { ic, mid: [Math.floor((from + to) / 2) - 1, y], path: run(from + 2, to - 2, y, dx > 0) };
    } else if (!dy) {
      // Two apart in the same row: over the middle box (the first row) or under it, in the row between.
      const y = a.col ? gap : top - 1;
      const from = Math.min(cx(a), cx(b)) - 1, to = Math.max(cx(a), cx(b)) - 1;
      for (let x = from + 1; x < to; x++) cv.put(x, y, '┄', line);
      cv.put(from, y, a.col ? '└' : '┌', line);
      cv.put(to, y, a.col ? '┘' : '┐', line);
      heads.push(dx > 0 ? [to - 1, y, '▶', i] : [from + 1, y, '◀', i]);
      flows[i] = { ic, mid: [Math.floor((from + to) / 2) - 1, y], path: run(from + 1, to - 3, y, dx > 0).map(([x]) => [dx > 0 ? x : x + 1, y]) };
    } else if (!dx) {
      heads.push([cx(a) - 1, gap, dy > 0 ? '▼' : '▲', i]);
      flows[i] = { ic, mid: [cx(a) + 1, gap], path: [[cx(a) + 1, gap]] };
    } else {
      const x = Math.floor((cx(a) + cx(b)) / 2) + (Math.abs(dx) > 1 ? 3 : 0);
      heads.push([x - 1, gap, dy > 0 ? (dx > 0 ? '↘' : '↙') : dx > 0 ? '↗' : '↖', i]);
      flows[i] = { ic, mid: [x, gap], path: [[x, gap]] };
    }
  }
  // Which pipe moves now, and how far along it is. A one-cell pipe still gets a turn: its head lights up.
  const order = flows.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
  const turn = (i) => Math.max(6, flows[i].path.length) * STEP_T + REST_T;
  let active = -1, at = 0;
  if (flow !== undefined && order.length) {
    let t = flow % order.reduce((n, i) => n + turn(i), 0);
    for (const i of order) {
      if (t < turn(i)) { active = i; at = Math.min(flows[i].path.length - 1, Math.floor(t / STEP_T)); break; }
      t -= turn(i);
    }
  }
  for (const [x, y, h, i] of heads) cv.put(x, y, h, i === active ? 'bold yellow' : '');
  for (const [i, f] of flows.entries()) {
    if (!f?.ic) continue;
    const [x, y] = i === active ? f.path[at] : f.mid;
    cv.put(x, y, f.ic);
  }
  for (const p of parts) {
    const x = cx(p) - 3, y = by(p);
    const here = p.id === hereId;
    const box = here ? 'bold yellow' : touched.has(p.id) ? '' : line;
    cv.box(x, y, 6, 3, box);
    cv.put(x + 1, y + 1, '    ');
    cv.put(x + 2, y + 1, p.icon ?? NO_ICON);
    // Claude Code stands beside the part it works in now.
    if (p.id === cc) cv.put(x + 7, y + 1, '☺', 'bold cyan');
    const name = short((here ? '◉ ' : touched.has(p.id) ? '✎ ' : '') + p.label, CW - 1);
    cv.put(cx(p) - Math.floor(name.length / 2), y + 3, name, here ? 'bold yellow' : touched.has(p.id) ? 'bold' : '');
  }
}

// page = { whole, tasks, changed, mapBusy, plan, doing, state, title, note, step, stepText, zoom, drawWhat(canvas), flow,
//   drawZoom(canvas), zoomTitle }. drawZoom draws 4 ZOOM, the moving picture of the ◉ part, into MECH_W x MECH_H.
// flow = the HOW frame number once WHAT has stopped (HOW moves), else undefined.
// drawWhat draws the WHAT picture into a PROD_W x PROD_H canvas. WHAT moves first; when it stops, HOW moves
// (flow). Only one of the two moves at a time. zoom = mark the part this task changed most (◉).
// tasks = the session's things for the WHAT header; changed = this task's steps that changed a file.
export function pageScene(cv, page) {
  const { whole, step = '' } = page;
  const cc = step ? partOf(whole, step) : undefined;
  // The part this task changed most; before any change, the map's own pick, then the part of the step now.
  const hereId = page.zoom ? (busiestPart(whole, page.changed) ?? whole?.here ?? cc) : undefined;
  const touched = new Set((page.changed ?? []).map((s) => partOf(whole, s)).filter(Boolean));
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

  void cc; void touched; // HOW drew these; ZOOM's title names the ◉ part (hereId) only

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
  // A meme waits for this task: the tag at the right end says how to see it (on demand, 2026-12-02).
  // Since 2026-12-02 (later) the meme is drawn under the page: the tag points down to it.
  const meme = page.memeReady ? ' 😂 meme ↓ ' : '';
  cv.put(9, zy, short(into + zt, PAGE_W - 12 - meme.length - 1) + ' ', `bold ${accent.fg}`);
  if (meme) cv.put(PAGE_W - 2 - meme.length - 1, zy, meme, `bold black ${accent.on}`);
  const zc = new Canvas(MECH_W, MECH_H);
  page.drawZoom?.(zc);
  const copy = (from, to) => { for (let x = 0; x < MECH_W; x++) cv.g[to][1 + x] = zc.g[from][x]; };
  for (let y = 0; y < zh - 1; y++) copy(y, zy + 1 + y);
  copy(page.zoomCaption ? MECH_H - 1 : zh - 1, zb - 1);

  // No 3 NOW row and no live line (user 2026-12-03: "ok remove"): the log beside the page shows the steps.
}
void drawNow; // kept for the samples and a way back
