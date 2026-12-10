// A tiny text canvas: a grid of [char, color] cells, drawn as ANSI text.
// Only the 16 base colors are used, so the picture follows the user's theme.

const SGR = {
  dim: '2', bold: '1', black: '30', red: '31', green: '32', yellow: '33', blue: '34', magenta: '35', cyan: '36', white: '37',
  // Backgrounds: a color word with "on-" fills the cell behind the character.
  'on-black': '40', 'on-red': '41', 'on-green': '42', 'on-yellow': '43', 'on-blue': '44', 'on-magenta': '45', 'on-cyan': '46', 'on-white': '47',
};

export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Progress 0..1 of t inside the window [a, b]. */
export const ph = (t, a, b) => cl((t - a) / (b - a));
export const ez = (x) => x * x * (3 - 2 * x);
export const lerp = (a, b, x) => a + (b - a) * x;
export const typed = (s, q) => s.slice(0, Math.round(s.length * q));

export function paint(s, color, on = true) {
  if (!on || !color) return s;
  // xN / on-xN: one of the 256 colors (the pictures of src/pic.js).
  const code = (k) => (k.startsWith('on-x') ? `48;5;${k.slice(4)}` : k.startsWith('x') ? `38;5;${k.slice(1)}` : SGR[k]);
  return `\x1b[${color.split(' ').map(code).join(';')}m${s}\x1b[0m`;
}

/** True for an emoji, which a terminal draws two cells wide. */
// Only emoji with emoji presentation (Unicode Emoji_Presentation) are wide. Apple Terminal draws a text-style emoji
// (🖼 🗺 🖥) one cell wide even with U+FE0F, its picture spilling over the next cell (tested 2026-12-10).
const EMOJI = /\p{Emoji_Presentation}/u;
export const isWide = (ch) => EMOJI.test(String.fromCodePoint(ch.codePointAt(0) ?? 0x20));

export class Canvas {
  constructor(w = 64, h = 7) {
    this.w = w;
    this.h = h;
    this.g = Array.from({ length: h }, () => Array.from({ length: w }, () => [' ', '']));
  }

  put(x, y, s, c = '') {
    x = Math.round(x);
    y = Math.round(y);
    if (y < 0 || y >= this.h) return;
    for (const ch of String(s)) {
      if (ch === '\ufe0f') continue;
      // No U+FE0F: Claude Code's renderer counted it as one more cell, so each emoji took 3 cells and moved the
      // rest of its row right (WHAT box lines broke, 2026-12-10). Terminal draws an emoji 2 cells without it.
      if (x >= 0 && x < this.w) this.g[y][x] = [ch, c];
      x++;
      // An emoji is two cells wide in a terminal: the second cell is empty text.
      if (isWide(ch)) { if (x >= 0 && x < this.w) this.g[y][x] = ['', c]; x++; }
    }
  }

  box(x, y, w, h, c = '') {
    this.put(x, y, '┌' + '─'.repeat(w - 2) + '┐', c);
    for (let r = 1; r < h - 1; r++) {
      this.put(x, y + r, '│', c);
      this.put(x + w - 1, y + r, '│', c);
    }
    this.put(x, y + h - 1, '└' + '─'.repeat(w - 2) + '┘', c);
  }

  // A solid block of background color.
  fill(x, y, w, h, c) {
    for (let r = 0; r < h; r++) this.put(x, y + r, ' '.repeat(Math.max(0, w)), c);
  }

  hbar(x, y, w, frac, c = '') {
    const n = Math.round(w * cl(frac));
    this.put(x, y, '░'.repeat(w), 'dim');
    this.put(x, y, '█'.repeat(n), c);
  }

  lines(color = true) {
    return this.g.map((row) => {
      let out = '';
      let run = '';
      let cur = null;
      const flush = () => {
        if (run) out += paint(run, cur, color);
        run = '';
      };
      for (const [ch, c] of row) {
        if (c !== cur) {
          flush();
          cur = c;
        }
        run += ch;
      }
      if (cur) flush();
      else out += run.replace(/\s+$/, '');
      return out;
    });
  }
}
