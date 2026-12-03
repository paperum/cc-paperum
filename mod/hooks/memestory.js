// A task told as a row of real meme pictures, one per step. Each picture gets short labels on its
// parts (who is the train, who is the bus), and beside it the step number, a big number and a caption.
// The labels come in a moment after the picture, so the eye first sees the scene, then the names.
import { MEME_PICS } from './meme_pics.js';
import { big, bigWidth } from './visual.js';
import { Canvas } from './canvas.js';

// STORY_H: the rows /motion story opens with; the still picture is taller and scrolls.
export const STORY_W = 88, STORY_H = 43; // fits an 89-column pane
const ON = 'bold x231 on-x16'; // a label on a picture: white on black, readable on any photo
const ON_WHITE = 'bold x16 on-x255'; // a label in a meme's own white text box
const SIDE = 24; // the text goes beside the picture when this many columns are left, else under it

// A built-in sample story, shown by /motion story before the first real meme exists.
// A meme is one picture with all its panels: the change is read inside it, never played as frames.
// A label is [x, y, text, color?]: x and y are fractions of the picture's width and height.
export const SAMPLE_STORY = {
  title: 'Sample story · one option chosen',
  point: 'Pick one option and say why.',
  panels: [
    { pic: 'choice', big: '1 OF 2', tone: 'green', say: ['Two options were on the table.', 'One was rejected,', 'the other was chosen.'],
      labels: [[0.12, 0.17, 'slow way', ON_WHITE], [0.60, 0.17, 'fast way', ON_WHITE]] },
  ],
};

export const storyFrames = (s) => s.panels.length * 80; // 4 s a panel at 50 ms a frame

// A picture's row packs 13 characters a cell: block, then text and back color as 6 hex digits each.
const cellAt = (row, c) => [row[13 * c], `#${row.slice(13 * c + 1, 13 * c + 7)} on-#${row.slice(13 * c + 7, 13 * c + 13)}`];

// Words of the caption, wrapped to w columns.
function wrap(lines, w) {
  const out = [];
  let cur = '';
  for (const word of lines.join(' ').split(' ')) {
    if (cur && cur.length + 1 + word.length > w) { out.push(cur); cur = word; } else cur = cur ? `${cur} ${word}` : word;
  }
  if (cur) out.push(cur);
  return out;
}

export function memeStoryScene(cv, t, s) {
  const n = s.panels.length;
  const at = Math.min(n - 1, Math.floor(t * n));
  const local = t * n - at; // 0..1 inside this panel
  cv.put(0, 0, s.title, 'bold');
  if (n > 1) {
    cv.put(s.title.length + 3, 0, `step ${at + 1} of ${n}`, 'dim');
    cv.put(STORY_W - 2 * n - 1, 0, s.panels.map((_, i) => (i === at ? '●' : '○')).join(' '), 'bold yellow');
  }
  drawPanel(cv, 1, s.panels[at], local, at === n - 1 ? s.point : '');
}

// The width the story is drawn at and the scale of its pictures: STORY_W and 1, unless memeStoryStill is
// asked to fit a smaller pane.
let SW = STORY_W, SCALE = 1;

// The whole story as one still picture (2026-12-02): every step at once, one under the other, each drawn
// whole with its labels and caption. Nothing comes in or goes away.
// w, h: the room it must fit whole (user 2026-12-03: "the meme should always be seen full"). The pictures
// are made smaller, in steps of 5%, until the story fits w x h (at least 30% of their size).
export function memeStoryStill(s, w = STORY_W, h = Infinity) {
  SW = Math.min(STORY_W, w);
  const n = s.panels.length;
  const tallAt = () => 2 + s.panels.reduce((a, p) => a + (n > 1 ? 1 : 0) + panelHeight(p, s.point) + 1, 0);
  // The step's text goes to the right of its picture (user 2026-12-03: "showing the steps to the right of
  // the images"): the pictures are first made narrow enough to leave SIDE columns, then smaller till it fits h.
  const widest = Math.max(...s.panels.map((p) => MEME_PICS[p.pic].w));
  let tall = 0;
  for (SCALE = Math.min(1, Math.floor(20 * (SW - SIDE - 2) / widest) / 20); ; SCALE = +(SCALE - 0.05).toFixed(2)) {
    tall = tallAt();
    if (tall <= h || SCALE <= 0.2) break;
  }
  const cv = new Canvas(SW, tall);
  cv.put(0, 0, s.title.slice(0, SW), 'bold');
  let y = 2;
  s.panels.forEach((p, i) => {
    if (n > 1) { cv.put(0, y, ` step ${i + 1} of ${n} `, 'bold x16 on-x226'); y++; }
    y += drawPanel(cv, y, p, 1, i === n - 1 ? s.point : '') + 1;
  });
  SW = STORY_W;
  SCALE = 1;
  return cv;
}

// Rows one panel takes when drawn whole.
function panelHeight(p, point) {
  const scratch = new Canvas(SW, scaled(p.pic).h + 30);
  return drawPanel(scratch, 0, p, 1, point);
}

// ---- Smaller pictures: a cell is 2 x 2 pixels (a quadrant block, its text and back color) ----
// Bits of a block: top left 8, top right 4, bottom left 2, bottom right 1; a set bit has the text color.
const QUAD = { ' ': 0, '▗': 1, '▖': 2, '▄': 3, '▝': 4, '▐': 5, '▞': 6, '▟': 7, '▘': 8, '▚': 9, '▌': 10, '▙': 11, '▀': 12, '▜': 13, '▛': 14, '█': 15 };
const BLOCK = Object.fromEntries(Object.entries(QUAD).map(([ch, b]) => [b, ch]));
const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const far = (a, b) => { const x = rgb(a), y = rgb(b); return (x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2; };
const scaledPics = new Map();

/** MEME_PICS[name] at SCALE: nearest pixels, each new cell's 4 pixels drawn with its two most different colors. */
function scaled(name) {
  const pic = MEME_PICS[name];
  if (SCALE === 1) return pic;
  const key = `${name} ${SCALE}`;
  if (scaledPics.has(key)) return scaledPics.get(key);
  // The source as pixels: px(x, y), x < 2w, y < 2h.
  const px = (x, y) => {
    const row = pic.rows[y >> 1], at = 13 * (x >> 1);
    const bit = ((y & 1) ? 2 : 8) >> (x & 1);
    return (QUAD[row[at]] ?? 0) & bit ? row.slice(at + 1, at + 7) : row.slice(at + 7, at + 13);
  };
  const w = Math.max(1, Math.round(pic.w * SCALE)), h = Math.max(1, Math.round(pic.h * SCALE));
  const rows = [];
  for (let cy = 0; cy < h; cy++) {
    let row = '';
    for (let cx = 0; cx < w; cx++) {
      const four = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) =>
        px(Math.min(2 * pic.w - 1, Math.floor((2 * cx + dx) * pic.w / w)), Math.min(2 * pic.h - 1, Math.floor((2 * cy + dy) * pic.h / h))));
      const fg = four[0];
      const bg = four.reduce((b, c) => (far(fg, c) > far(fg, b) ? c : b), fg);
      const bits = four.reduce((a, c, i) => a | (far(c, fg) <= far(c, bg) ? 8 >> i : 0), 0);
      row += BLOCK[bits] + fg + bg;
    }
    rows.push(row);
  }
  const out = { w, h, rows };
  scaledPics.set(key, out);
  return out;
}

// Draws one panel with its top at row y0; local (0..1) is how far into the panel the story is: the parts
// come in at set points of it (1 = all shown). point: the story's point, on its last panel. Returns the rows used.
function drawPanel(cv, y0, p, local, point) {
  const pic = scaled(p.pic);
  // A tall picture sits at the left with the text beside it; a wide one fills the width with the text under it.
  const side = SW - pic.w - 2 >= SIDE;
  const x0 = side ? 0 : Math.floor((SW - pic.w) / 2);
  let bottom = y0 + pic.h;
  pic.rows.forEach((row, r) => { for (let c = 0; c < pic.w; c++) if (cv.g[y0 + r]) cv.g[y0 + r][x0 + c] = cellAt(row, c); });
  // The meme's own words show with the picture; our labels come in a moment later.
  const put = (fx, fy, text, c) => {
    const x = Math.min(x0 + Math.round(fx * pic.w), x0 + pic.w - text.length);
    cv.put(Math.max(x0, x), y0 + Math.min(pic.h - 1, Math.round(fy * pic.h)), text, c);
  };
  for (const [fx, fy, text, c] of p.words ?? []) put(fx, fy, text, c ?? ON_WHITE);
  if (local > 0.25) {
    for (const [fx, fy, text, c] of p.labels) {
      put(fx, fy, text, c ?? ON);
    }
  }
  // The text: big number, caption, and the point on the last panel.
  const X = side ? pic.w + 2 : 0, Y = side ? y0 + 1 : y0 + pic.h + 1, W = SW - X;
  let cx = X, cy = Y;
  // The big font only when it leaves the caption room (40 columns under a wide picture); else plain text.
  const large = p.big && bigWidth(p.big) <= (side ? W : SW - 40);
  const bw = !p.big ? 0 : large ? bigWidth(p.big) : p.big.length;
  if (local > 0.15 && p.big) {
    if (large) big(cv, X, Y, p.big, `bold ${p.tone}`); else cv.put(X, Y + 1, p.big, `bold ${p.tone}`);
    bottom = Math.max(bottom, Y + 3);
  }
  if (side) cy = p.big ? Y + 4 : Y; else if (p.big) cx = X + bw + 3;
  if (local > 0.35) {
    const lines = wrap(p.say, SW - cx);
    lines.forEach((l, j) => cv.put(cx, cy + j, l, 'bold'));
    bottom = Math.max(bottom, cy + lines.length);
  }
  if (local > 0.6 && point) {
    if (side) {
      const lines = wrap([point], W);
      lines.forEach((l, j) => cv.put(X, cy + 6 + j, l, 'bold yellow'));
      bottom = Math.max(bottom, cy + 6 + lines.length);
    } else { cv.put(0, Y + 4, point, 'bold yellow'); bottom = Math.max(bottom, Y + 5); }
  }
  return bottom - y0;
}
