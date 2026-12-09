// Canvas cells as Text rows. Shared by the hooks module and the ZOOM Client module (zoomclient.tsx).

const DEF = 0x01000000; // the terminal's default color
const RGB = {
  red: 0xe05555, green: 0x3fb950, yellow: 0xd29922, cyan: 0x39a0c0,
  magenta: 0xb070d0, blue: 0x5080e0, dim: 0x808080, black: 0x101010, white: 0xe8e8e8,
};
// xterm 256-color index -> RGB ("x214"), as Apple Terminal shows it.
const LV = [0, 95, 135, 175, 215, 255];
const x256 = (n) => {
  if (n >= 232) { const v = 8 + 10 * (n - 232); return (v << 16) | (v << 8) | v; }
  const i = n - 16;
  return (LV[Math.floor(i / 36)] << 16) | (LV[Math.floor(i / 6) % 6] << 8) | LV[i % 6];
};
// "#rrggbb" is a full color (the meme pictures); Apple Terminal on macOS 26 shows it.
// Text on the terminal's own background uses the theme's ANSI color names (the theme keeps them readable on its
// background, light or dark). Fixed RGB is for solid blocks and for text that always sits on a block.
const ANSI = ['red', 'green', 'yellow', 'cyan', 'magenta', 'blue'];
const named = (k) => (k.length === 7 && k[0] === '#' ? parseInt(k.slice(1), 16) : k.length > 1 && k[0] === 'x' && Number.isInteger(Number(k.slice(1))) ? x256(Number(k.slice(1))) : RGB[k]);
export const colorOf = (c) => {
  for (const k of c.split(' ')) {
    if (ANSI.includes(k)) return k;
    if (k === 'dim') continue; // grey + faint was too faint on both themes: dim is the default color, faint
    const v = named(k);
    if (v !== undefined) return v;
  }
  return DEF;
};
// A color word with "on-" is the cell's background: a solid block.
export const bgOf = (c) => {
  for (const k of c.split(' ')) {
    // "on-@key" is a Claude Code theme key: a background that follows the person's theme, light or dark.
    if (k.startsWith('on-@')) return k.slice(4);
    if (k.startsWith('on-')) return named(k.slice(3)) ?? DEF;
  }
  return DEF;
};
export const hex = (n) => (n === DEF ? undefined : typeof n === 'string' ? n : '#' + n.toString(16).padStart(6, '0'));

// The page as Text rows, one span a run of cells of one color: a Raster takes only 1-cell
// characters, and the picture has emoji. The empty second cell of an emoji is skipped.
export function rows(cv) {
  return cv.g.map((row) => {
    const out = [];
    for (const [ch, c] of row) {
      if (ch === '') continue;
      const last = out[out.length - 1];
      if (last && last.c === c) last.text += ch;
      else out.push({ text: ch, c });
    }
    return out;
  });
}
