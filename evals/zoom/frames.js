// ZOOM frames as the pane shows them, plus the measures that need no model: lints and the motion budget.
// V = a variant's modules: { mech, page, canvas, icons } (see pipeline.js loadVariant).
// A frame is the ZOOM panel only: its frame line (with the part's name and the picture's title), the picture's
// rows, the caption row, the frame's bottom. WHAT above it is not part of this eval.

const TICK_MS = 50; // zoomclient.tsx
const REST = 60; // register.tsx ZOOM_REST: frames the end frame rests before the next play

/**
 * The ZOOM panel at time t (0..1) as a Canvas. mask = every letter and digit drawn as ▪ (the words gone, the
 * drawing kept). head = false leaves the part's name and the title out of the frame line: the part's name comes
 * from the test set, not from the variant, and the title often repeats the task's words.
 */
export function panel(V, story, t, part, { mask = false, head = true } = {}) {
  const { Canvas } = V.canvas;
  const { MECH_W, MECH_H, mechScene } = V.mech;
  const zh = V.page.zoomRows((c, tt) => mechScene(c, tt, story));
  const W = MECH_W + 2;
  const cv = new Canvas(W, zh + 2);
  const acc = 'x166';
  cv.put(0, 0, '┌' + '─'.repeat(W - 2) + '┐', acc);
  cv.put(0, zh + 1, '└' + '─'.repeat(W - 2) + '┘', acc);
  for (let y = 1; y <= zh; y++) { cv.put(0, y, '│', acc); cv.put(W - 1, y, '│', acc); }
  cv.put(1, 0, ' 2 ZOOM ', 'bold black on-x166');
  const title = ` inside ◉ ${part?.label ?? 'the part worked on now'}${story.title ? ` · ${story.title}` : ''} `;
  if (head) cv.put(9, 0, [...title].slice(0, W - 11).join(''), `bold ${acc}`);
  const zc = new Canvas(MECH_W, MECH_H);
  mechScene(zc, t, story);
  for (let y = 0; y < zh - 1; y++) for (let x = 0; x < MECH_W; x++) cv.g[1 + y][1 + x] = zc.g[y][x];
  for (let x = 0; x < MECH_W; x++) cv.g[zh][1 + x] = zc.g[MECH_H - 1][x];
  if (mask) for (const row of cv.g) for (const cell of row) if (/[\p{L}\p{N}]/u.test(cell[0])) cell[0] = '▪';
  return cv;
}

/**
 * Times to show a reader: each beat when its action is done and its caption is up, then the end.
 * A variant that times its beats differently can export mechStoryTimes(story); else this follows mech.js today
 * (the beats fill t 0..0.88, then the end).
 */
export function storyTimes(V, story) {
  if (V.mech.mechStoryTimes) return V.mech.mechStoryTimes(story);
  const B = story.beats.length;
  return [...Array.from({ length: B }, (_, i) => ((i + 0.72) / B) * 0.88), 1];
}

/** A glance: two moments at random (seeded), as a person who looks over for a second sees it. */
export function glanceTimes(seedText) {
  let h = 0;
  for (const ch of seedText) h = (Math.imul(h, 31) + ch.codePointAt(0)) | 0;
  const r = () => { h = (Math.imul(h ^ (h >>> 13), 0x5bd1e995) + 0x6d2b79f5) | 0; return ((h >>> 0) % 10000) / 10000; };
  return [r(), r()].sort((a, b) => a - b);
}

/** The words a reader of the picture gets as plain text: the frame title, the part names, the captions. */
export function wordsOnly(story, part) {
  return [
    `Panel title: inside ${part?.label ?? 'the part worked on now'}${story.title ? ` · ${story.title}` : ''}`,
    'Names in the picture: ' + story.parts.map((p) => p.label).join(', '),
    'Captions, in order: ' + story.beats.map((b) => b.say).filter(Boolean).join(' | '),
  ].join('\n');
}

// Contrast, with the variant's own cells.js: the colors the terminal is really sent. Text in an ANSI color name
// on the terminal's background is left out: the terminal theme picks that color to be readable there.
// Fixed colors (RGB, x256) are checked on a dark and a light theme.
const ANSI_RGB = { red: [224, 85, 85], green: [63, 185, 80], yellow: [210, 153, 34], cyan: [57, 160, 192], magenta: [176, 112, 208], blue: [80, 128, 224] };
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const THEMES = { dark: { bg: [30, 30, 36], fg: [225, 225, 230] }, light: { bg: [255, 255, 255], fg: [20, 20, 20] } };
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
// The share of letter and digit cells with a fixed color that has contrast under 3:1 on a theme.
function lowContrast(V, frames, theme) {
  const T = THEMES[theme];
  const { colorOf, bgOf, hex } = V.cells;
  let n = 0, low = 0;
  for (const cv of frames) for (const row of cv.g) for (const [ch, c] of row) {
    if (!/[\p{L}\p{N}]/u.test(ch)) continue;
    const f = colorOf(c), b = bgOf(c);
    const fDef = typeof f !== 'string' && hex(f) === undefined, bDef = hex(b) === undefined || typeof b === 'string'; // a theme key follows the theme
    if (bDef && (fDef || typeof f === 'string')) continue; // the theme's own colors
    const fg = fDef ? T.fg : typeof f === 'string' ? ANSI_RGB[f] : rgb(f);
    const bg = bDef ? T.bg : rgb(b);
    n++;
    if (ratio(fg, bg) < 3) low++;
  }
  return n ? low / n : 0;
}

/** Lints that need no model. Floors as well as ceilings, so an empty picture does not win. */
export function lints(V, story, part, { done }) {
  const frames = storyTimes(V, story).map((t) => panel(V, story, t, part));
  const end = frames.at(-1);
  const cells = (cv) => cv.g.flat().filter(([ch]) => ch && ch !== ' ');
  // Ink inside the frame only: the frame line and border alone are about 12% of the panel.
  const inside = (cv) => cv.g.slice(1, -1).flatMap((r) => r.slice(1, -1)).filter(([ch]) => ch && ch !== ' ').length;
  const area = (end.w - 2) * (end.h - 2);
  const words = (cv) => cv.g.map((r) => r.map((c) => c[0]).join('')).join('\n').match(/\p{L}{2,}/gu)?.length ?? 0;
  const problems = V.mech.checkMech(story, { done });
  const acts = new Set(story.beats.flatMap((b) => [...(b.flow ?? []), ...Object.keys(b.set ?? {})]));
  return {
    parts: story.parts.length,
    beats: story.beats.length,
    emptyPics: story.parts.filter((p) => p.pic && p.pic !== 'none' && !V.icons.ICONS[p.pic]).length, // parts drawn as the empty fallback box
    dimShare: avg(frames.slice(0, -1).map((cv) => { const c = cells(cv); return c.length ? c.filter(([, k]) => k.split(' ').includes('dim')).length / c.length : 0; })),
    ink: inside(end) / area, // floor and ceiling: an empty panel and a crowded one both score badly
    maxWords: Math.max(...frames.map(words)),
    cutText: story.notes.filter((n) => /cut to|does not fit|not drawn/.test(n)).length,
    problems: problems.length, // checkMech: facts with no beat, parts that never act, end-state clashes
    actingShare: story.parts.length ? story.parts.filter((p) => acts.has(p.id)).length / story.parts.length : 0,
    lowContrastDark: lowContrast(V, frames, 'dark'),
    lowContrastLight: lowContrast(V, frames, 'light'),
    height: end.h,
  };
}
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

/**
 * The motion budget over one minute of the panel as zoomclient.tsx plays it: the play, REST frames on the
 * end frame, again. A picture that never moves gets 0 here and is caught by the floors and the
 * understanding scores, not rewarded.
 */
export function motion(V, story, part) {
  const F = V.mech.mechFrames(story);
  const loop = F + 1 + REST;
  const key = (cv) => cv.g.map((r) => r.map((c) => c[0] + '\u0001' + c[1]).join('\u0002'));
  const shots = Array.from({ length: F + 1 }, (_, f) => key(panel(V, story, Math.min(1, f / F), part)));
  const W = shots[0][0].split('\u0002').length;
  let moving = 0, cellsMoved = 0, flashes = 0, maxRegions = 0, settle = 0;
  const ticks = Math.round(60000 / TICK_MS);
  const nonSpace = shots[F].join('').split('\u0002').filter((c) => c[0] !== ' ').length || 1;
  // Diff of play frame f-1 -> f. The rest frames repeat the end frame: no change. f = 0 after a rest is a jump back.
  const diffs = shots.map((s, f) => {
    const prev = f === 0 ? shots[F] : shots[f - 1];
    const changed = [];
    for (let y = 0; y < s.length; y++) {
      const a = s[y].split('\u0002'), b = prev[y].split('\u0002');
      for (let x = 0; x < W; x++) if (a[x] !== b[x]) changed.push([x, y]);
    }
    return changed;
  });
  for (let k = 0; k < ticks; k++) {
    const f = k % loop;
    if (f > F || f === 0) continue; // f = 0 is the jump back to the start: counted apart, as jumpCells
    const ch = diffs[f];
    if (!ch.length) continue;
    moving++;
    cellsMoved += ch.length;
    if (ch.length > 0.25 * nonSpace) flashes++;
    maxRegions = Math.max(maxRegions, regions(ch));
  }
  for (let f = F; f > 0; f--) if (diffs[f].length) { settle = f; break; }
  return {
    movingSecsPerMin: (moving * TICK_MS) / 1000,
    cellsPerMovingSec: moving ? cellsMoved / ((moving * TICK_MS) / 1000) : 0,
    maxRegions,
    flashesPerMin: flashes,
    loopSecs: (loop * TICK_MS) / 1000,
    settleSecs: (settle * TICK_MS) / 1000,
    jumpCells: diffs[0].length, // cells that change at once when the loop starts again
  };
}
// Groups of changed cells: cells closer than 3 columns or 2 rows are one moving area.
function regions(cells) {
  const seen = new Set();
  let n = 0;
  for (let i = 0; i < cells.length; i++) {
    if (seen.has(i)) continue;
    n++;
    const stack = [i];
    seen.add(i);
    while (stack.length) {
      const [x, y] = cells[stack.pop()];
      for (let j = 0; j < cells.length; j++) if (!seen.has(j) && Math.abs(cells[j][0] - x) <= 3 && Math.abs(cells[j][1] - y) <= 2) { seen.add(j); stack.push(j); }
    }
  }
  return n;
}
