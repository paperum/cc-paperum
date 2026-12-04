// Color pictures for parts and slots: 12 x 12 pixels drawn as 12 cells x 6 rows of half-blocks
// in 256 colors (Apple Terminal shows them). Emoji are too small in a pane; these are 6x their area.
import { ICONS } from './icons.js';
import { clean } from './slots.js';

export const PIC_W = 12;
const PIC_H = 6;
// Name -> what it stands for, as the prompt lists them.
export const PICS = {
  done: 'a check mark: passed, works, fixed', fail: 'a red X: failed, wrong', stop: 'a stop sign: blocked, limit, no way out',
  doc: 'a document or file', person: 'a person: the user, a reviewer', model: 'an AI model or robot', loop: 'circle arrows: repeat, retry, loop',
  money: 'a coin: cost, price', bug: 'a bug', fire: 'fire: crash, alarm', time: 'a clock: time, wait, schedule', gear: 'a gear: a machine, a setting, a tool',
};
export const picList = Object.entries(PICS).map(([k, v]) => `${k} (${v})`).join(', ');
export const fitPic = (v) => (typeof v === 'string' && v.trim().toLowerCase() in PICS ? v.trim().toLowerCase() : undefined);

const BACK = 244; // mid grey: both black and white pixels show on it
const rgb = (i) => { const lv = [0, 95, 135, 175, 215, 255]; if (i >= 232) { const v = 8 + 10 * (i - 232); return [v, v, v]; } return [lv[((i - 16) / 36) | 0], lv[(((i - 16) / 6) | 0) % 6], lv[(i - 16) % 6]]; };
// 256-color index -> a darker grey of the same lightness, for a part outside the current beat.
function grey(i) {
  const lv = [0, 95, 135, 175, 215, 255];
  const [r, g, b] = i >= 232 ? [8 + 10 * (i - 232)] .flatMap((v) => [v, v, v]) : [lv[((i - 16) / 36) | 0], lv[(((i - 16) / 6) | 0) % 6], lv[(i - 16) % 6]];
  return 232 + Math.round(((0.3 * r + 0.59 * g + 0.11 * b) / 255) * 9);
}

// Draws picture `name` with its top left at x, y. dim = grey. A name with no picture draws a
// colored box with the first word of `label` in it, so a part is never left empty.
export function pic(cv, x, y, name, { dim = false, label = '', color = 'blue' } = {}) {
  const rows = ICONS[name];
  if (!rows) {
    const c = dim ? 'dim' : `bold ${color}`;
    cv.box(x, y, PIC_W, PIC_H, c);
    const w = clean(label.split(' ')[0] ?? '', PIC_W - 2);
    cv.put(x + Math.floor((PIC_W - w.length) / 2), y + 2, w, c);
    return;
  }
  rows.forEach((row, r) => {
    for (let k = 0; k < PIC_W; k++) {
      let t = parseInt(row.slice(k * 4, k * 4 + 2), 16), b = parseInt(row.slice(k * 4 + 2, k * 4 + 4), 16);
      if (dim) { t = t && grey(t); b = b && grey(b); }
      // A pixel near black or white vanishes on a dark or a light terminal: give it a mid grey backing.
      const edge = (v) => { const [r, g, bl] = rgb(v); const l = 0.3 * r + 0.59 * g + 0.11 * bl; return l < 70 || l > 200; };
      if (!cv.g[y + r] || x + k < 0 || x + k >= cv.w) continue;
      if (t && !b && edge(t)) { cv.g[y + r][x + k] = ['▀', `x${t} on-x${BACK}`]; continue; }
      if (b && !t && edge(b)) { cv.g[y + r][x + k] = ['▄', `x${b} on-x${BACK}`]; continue; }
      const cell = t && b ? ['▀', `x${t} on-x${b}`] : t ? ['▀', `x${t}`] : b ? ['▄', `x${b}`] : null;
      if (cell && cv.g[y + r] && x + k >= 0 && x + k < cv.w) cv.g[y + r][x + k] = cell;
    }
  });
}
