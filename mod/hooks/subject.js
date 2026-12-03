// Subject level: one full task explained in motion, as a two-page comic in the 64 x 13 task panel.
// A page holds four panels. Panels are told one by one: only the newest moves, the rest stand
// still. After a short hold the page turns. Every panel holds a small moving drawing.
// A panel: { x, y, w, h, cap, foot?, tag?, heavy?, belief?, color?, capBg?, tagBg?,
//            draw(cv, x0, y0, iw, p, wrong) }   p: 0..1 while the panel is the one that moves.
// foot: time and cost of that step, set into the bottom border.
import { cl } from './canvas.js';

const SLOTS = 10; // page 1: 4 panels + hold, page 2: 4 panels + hold

export function frame(cv, x, y, w, h, cap, o = {}) {
  const c = o.color ?? (o.heavy ? 'bold' : '');
  const [tl, tr, bl, br, hz, vt] = o.heavy ? ['┏', '┓', '┗', '┛', '━', '┃'] : ['┌', '┐', '└', '┘', '─', '│'];
  cv.put(x, y, tl + hz.repeat(w - 2) + tr, c);
  for (let r = 1; r < h - 1; r++) { cv.put(x, y + r, vt, c); cv.put(x + w - 1, y + r, vt, c); }
  cv.put(x, y + h - 1, bl + hz.repeat(w - 2) + br, c);
  // The caption sits on a solid color, so the eye finds it first.
  cv.put(x + 1, y, ` ${cap} `, o.wrong ? 'dim' : `bold black on-${o.capBg ?? (o.heavy ? 'yellow' : 'white')}`);
  if (o.tag) cv.put(x + w - o.tag.length - 3, y, ` ${o.tag} `, o.wrong ? 'dim' : `bold black on-${o.tagBg ?? 'cyan'}`);
  if (o.foot) cv.put(x + w - o.foot.length - 3, y + h - 1, ` ${o.foot} `, 'bold black on-yellow');
}

export { big } from './visual.js';

// t: 0..1 over the whole story. t = 1 is the finished second page.
export function subjectScene(cv, t, pages) {
  const slot = Math.min(SLOTS - 1, Math.floor(cl(t) * SLOTS));
  const page = slot < 5 ? 0 : 1;
  const k = slot < 5 ? slot : slot - 5; // the panel on this page that moves now (4 = hold)
  const local = t >= 1 ? 1 : cl((t * SLOTS - slot) / 0.85);
  pages[page].forEach((pn, i) => {
    if (i > k) return;
    const p = i < k ? 1 : local;
    const wrong = pn.belief && k >= i + 1; // proved wrong once the panel after it is shown
    frame(cv, pn.x, pn.y, pn.w, pn.h, pn.cap, {
      heavy: pn.heavy, color: wrong ? 'dim' : pn.color, capBg: pn.capBg, tag: pn.tag, tagBg: pn.tagBg, wrong,
      foot: i < k || p >= 1 ? pn.foot : undefined,
    });
    pn.draw(cv, pn.x + 2, pn.y + 1, pn.w - 4, p, wrong);
  });
}
