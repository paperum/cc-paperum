// The visual language of cc-paperum: bold parts that explain without long text.
// Every part takes the canvas, a place and p (0..1, how far it has come in).
//   big      large 3-row letters and numbers, for the one number that matters
//   chip     a word on a solid color: a name, a kind, a verdict
//   stamp    a large ✓ or ✗ on a solid block: the verdict of a step
//   arrow    a thick arrow that grows: this leads to that
//   flow     chips joined by arrows, coming in one by one: a chain of steps
//   bars     labelled bars that fill: how much, compared
//   counter  a big number that counts up
//   icon     a small 3x3 picture of a thing: doc, table, person, model, board, game
//   burst    speed lines from both sides: the twist of the story
//   vs       a belief struck out, the fact beside it
import { cl, ez, typed } from './canvas.js';

const FONT = {
  0: ['█▀█', '█ █', '█▄█'], 1: ['▀█ ', ' █ ', '▄█▄'], 2: ['▀▀█', '█▀▀', '█▄▄'], 3: ['▀▀█', ' ▀█', '▄▄█'],
  4: ['█ █', '▀▀█', '  █'], 5: ['█▀▀', '▀▀█', '▄▄█'], 6: ['█▀▀', '█▀█', '█▄█'], 7: ['▀▀█', '  █', '  █'],
  8: ['█▀█', '█▀█', '█▄█'], 9: ['█▀█', '▀▀█', '▄▄█'],
  A: ['█▀█', '█▀█', '█ █'], B: ['█▀▄', '█▀▄', '█▄▀'], C: ['█▀▀', '█  ', '█▄▄'], D: ['█▀▄', '█ █', '█▄▀'],
  E: ['█▀▀', '█▀▀', '█▄▄'], F: ['█▀▀', '█▀▀', '█  '], G: ['█▀▀', '█ █', '█▄█'], H: ['█ █', '█▀█', '█ █'],
  I: ['▀█▀', ' █ ', '▄█▄'], J: ['  █', '  █', '█▄█'], K: ['█ █', '█▀▄', '█ █'], L: ['█  ', '█  ', '█▄▄'],
  M: ['█▄ ▄█', '█ ▀ █', '█   █'], N: ['█▄ █', '█ ▀█', '█  █'], O: ['█▀█', '█ █', '█▄█'], P: ['█▀█', '█▀▀', '█  '],
  Q: ['█▀█', '█ █', '▀▀█'], R: ['█▀█', '█▀▄', '█ █'], S: ['█▀▀', '▀▀█', '▄▄█'], T: ['▀█▀', ' █ ', ' █ '],
  U: ['█ █', '█ █', '█▄█'], V: ['█ █', '█ █', ' ▀ '], W: ['█   █', '█ ▄ █', '▀▄▀▄▀'], X: ['█ █', ' █ ', '█ █'],
  Y: ['█ █', ' █ ', ' █ '], Z: ['▀▀█', ' █ ', '█▄▄'],
  '$': ['▄█▀', '▀█▄', '▀█▀'], '.': [' ', ' ', '▄'], ',': [' ', ' ', '▄'], '%': ['█ ▄', ' ▄▀', '▀ █'],
  '!': ['█', '█', '▄'], '?': ['▀▀█', ' ▄▀', ' ▄ '], '/': ['  █', ' █ ', '█  '], '+': ['   ', '▄█▄', ' ▀ '],
  '-': ['   ', '▀▀▀', '   '], ' ': [' ', ' ', ' '], '×': ['   ', '▀▄▀', '▀ ▀'],
};

/** Width of a text in big letters. */
export const bigWidth = (s) => [...String(s).toUpperCase()].reduce((w, ch) => w + (FONT[ch] ?? FONT[' '])[0].length + 1, -1);

/** Large letters, 3 rows high. Returns the width used. */
export function big(cv, x, y, s, c = 'bold') {
  let at = x;
  for (const ch of String(s).toUpperCase()) {
    const g = FONT[ch] ?? FONT[' '];
    g.forEach((row, r) => [...row].forEach((k, i) => k !== ' ' && cv.put(at + i, y + r, k, c)));
    at += g[0].length + 1;
  }
  return at - x - 1;
}

/** A word on a solid color. Returns the width used. */
export function chip(cv, x, y, text, color = 'yellow') {
  const s = ` ${text} `;
  cv.put(x, y, s, `bold black on-${color}`);
  return [...s].length;
}

/** A large ✓ (ok) or ✗ (bad) on a 5 x 3 solid block. It lands at p >= 0.5. */
export function stamp(cv, x, y, ok, p = 1) {
  if (p < 0.5) return;
  const color = ok ? 'green' : 'red';
  cv.fill(x, y, 5, 3, `on-${color}`);
  const g = ok ? ['   ▄▀', '▀▄▀  ', '     '] : ['▀▄ ▄▀', ' ▄▀▄ ', '▀   ▀'];
  g.forEach((row, r) => [...row].forEach((k, i) => k !== ' ' && cv.put(x + i, y + r, k, `bold black on-${color}`)));
}

/** A thick arrow that grows to len cells. */
export function arrow(cv, x, y, len, p = 1, c = 'bold yellow') {
  const n = Math.round(len * ez(cl(p)));
  if (n < 1) return;
  cv.put(x, y, '━'.repeat(n - 1) + '▶', c);
}

/** A thick arrow down, h rows. */
export function down(cv, x, y, h, p = 1, c = 'bold yellow') {
  const n = Math.round(h * ez(cl(p)));
  for (let r = 0; r < n; r++) cv.put(x, y + r, r === n - 1 ? '▼' : '┃', c);
}

/** Chips joined by arrows, coming in one by one. nodes: [[text, color]]. */
export function flow(cv, x, y, nodes, p = 1, gap = 3) {
  const step = 1 / nodes.length;
  let at = x;
  nodes.forEach(([text, color], i) => {
    const q = cl((p - i * step) / step);
    if (q <= 0) return;
    if (i > 0) { arrow(cv, at, y, gap, q * 2); at += gap; }
    if (q >= 0.5 || i === 0) at += chip(cv, at, y, text, color);
  });
}

/** Labelled bars that fill. rows: [{ label, value, max, color, text? }]. */
export function bars(cv, x, y, w, rows, p = 1, labelW = 8) {
  rows.forEach((r, i) => {
    const q = ez(cl((p - i * 0.15) / 0.6));
    cv.put(x, y + i, r.label.slice(0, labelW - 1), 'bold');
    const bw = w - labelW - 7;
    const n = Math.round(bw * q * cl(r.value / r.max));
    cv.put(x + labelW, y + i, '█'.repeat(n), `bold ${r.color}`);
    cv.put(x + labelW + n, y + i, '░'.repeat(Math.max(0, bw - n)), 'dim');
    if (q > 0.9) cv.put(x + labelW + bw + 1, y + i, r.text ?? String(r.value), 'bold');
  });
}

/** A big number that counts up to n. */
export function counter(cv, x, y, n, p = 1, c = 'bold', fmt = (v) => v.toLocaleString('en-US')) {
  return big(cv, x, y, fmt(Math.round(n * ez(cl(p)))), c);
}

const ICONS = {
  doc: ['┏━┓', '┃≡┃', '┗━┛'],
  table: ['┏┳┓', '┣╋┫', '┗┻┛'],
  person: [' ● ', '▐█▌', ' ▀ '],
  model: ['╭─╮', '│◈│', '╰─╯'],
  board: ['▛▀▜', '▌▦▐', '▙▄▟'],
  game: ['┏━┓', '┃▶┃', '┗━┛'],
};
/** A small 3 x 3 picture of a thing. A mark (one character) can replace its middle. */
export function icon(cv, x, y, kind, c = 'bold', mark) {
  ICONS[kind].forEach((row, r) => cv.put(x, y + r, r === 1 && mark ? row[0] + mark + row[2] : row, c));
}

/** Speed lines rushing in from both sides toward a middle gap of width gap. */
export function burst(cv, x, y, w, gap, p = 1, rows = 3) {
  const s = ez(cl(p));
  const side = Math.floor((w - gap) / 2);
  for (let r = 0; r < rows; r++) {
    const len = Math.round(s * (side - Math.abs(r - (rows - 1) / 2) * 2));
    if (len <= 0) continue;
    cv.put(x + side - len, y + r, '━'.repeat(len), 'bold red');
    cv.put(x + side + gap, y + r, '━'.repeat(len), 'bold red');
  }
}

/** A short text that types out. */
export function say(cv, x, y, s, p = 1, c = 'bold') {
  cv.put(x, y, typed(s, ez(cl(p))), c);
}
