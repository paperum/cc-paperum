// A comic page of how the session goes, told by an unseen narrator, one panel per step.
// Panel size = importance (weight 1-3). A panel takes a point of view only when a belief met
// the facts: who 'you' or 'cc' with right: false gets a red ✗ when the panel that proved it
// wrong comes in. twist: true marks a turn in the story (!! and speed lines).
// The newest panel comes in last, by a jump; the others stand still.
// page = { panels: [{ text, weight: 1-3, who?: 'you'|'cc', right?: boolean, twist?: boolean }] }

const TAG = { you: ['YOU THOUGHT', 'yellow'], cc: ['CC THOUGHT', 'cyan'] };
const MAX_PANELS = 6;
const MAX_LINES = 3; // text lines in one panel; more is cut

function wrap(text, w) {
  const lines = [];
  let cur = '';
  for (const word of text.split(' ')) {
    if (cur && (cur + ' ' + word).length > w) { lines.push(cur); cur = word; }
    else cur = cur ? cur + ' ' + word : word;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Rows of panels: a weight-3 panel fills a row alone; the others share a row (up to 3), width by
// weight. Each row is as tall as its longest text needs. When the rows do not fit, the oldest
// rows leave the page; their panels get no box. Spare lines go to the last row.
export function mangaLayout(panels, W, H) {
  const rows = [];
  for (const [i, p] of panels.entries()) {
    const last = rows.at(-1);
    if (p.weight >= 3 || !last || last.big || last.items.length >= 3) rows.push({ big: p.weight >= 3, items: [i] });
    else last.items.push(i);
  }
  for (const r of rows) {
    const ws = r.items.map((i) => panels[i].weight);
    const sum = ws.reduce((a, b) => a + b, 0);
    let x = 0;
    r.boxes = r.items.map((i, k) => {
      const w = k === r.items.length - 1 ? W - x : Math.round((W * ws[k]) / sum);
      const b = { x, w };
      x += w;
      return b;
    });
    r.h = 2 + Math.min(MAX_LINES, ...r.items.map((i, k) => wrap(panels[i].text, r.boxes[k].w - 3 - (panels[i].twist && r.boxes[k].w > 30 ? 11 : 0)).length));
  }
  while (rows.length > 1 && rows.reduce((a, r) => a + r.h, 0) > H) rows.shift();
  const boxes = [];
  let y = 0;
  rows.forEach((r, ri) => {
    const h = ri === rows.length - 1 ? H - y : r.h;
    r.items.forEach((i, k) => (boxes[i] = { ...r.boxes[k], y, h }));
    y += h;
  });
  return boxes;
}

// play: the page is told panel by panel. Panel k comes in during t in [k/n, (k+1)/n); only it
// moves (its text types out), the panels before it stand still. Without play, the newest jumps in.
export function mangaScene(cv, t, page, play = false) {
  const panels = page.panels.slice(-MAX_PANELS);
  const boxes = mangaLayout(panels, cv.w, cv.h);
  const n = panels.length;
  const shown = play ? Math.min(n, 1 + Math.floor(t * n)) : t >= 0.3 ? n : n - 1;
  // The share of the moving panel's text shown: it types out in the first 60% of its turn.
  const typed = play && t < 1 ? Math.min(1, (t * n - (shown - 1)) / 0.6) : 1;
  panels.slice(0, shown).forEach((p, i) => {
    if (!boxes[i]) return;
    const { x, y, w, h } = boxes[i];
    // A belief is proved wrong by a later panel that is shown.
    const wrong = p.who && p.right === false && i < shown - 1;
    const [tag, tagColor] = TAG[p.who] ?? ['', ''];
    const edge = wrong ? 'dim' : p.twist ? 'bold red' : tagColor || '';
    const heavy = p.twist || p.weight >= 3;
    const [tl, tr, bl, br, hz, vt] = heavy ? ['┏', '┓', '┗', '┛', '━', '┃'] : ['┌', '┐', '└', '┘', '─', '│'];
    cv.put(x, y, tl + hz.repeat(w - 2) + tr, edge);
    for (let r = 1; r < h - 1; r++) { cv.put(x, y + r, vt, edge); cv.put(x + w - 1, y + r, vt, edge); }
    cv.put(x, y + h - 1, bl + hz.repeat(w - 2) + br, edge);
    const lines = p.twist && w > 30 ? 11 : 0;
    if (lines) for (let r = 1; r < h - 1; r++) cv.put(x + w - 9, y + r, '╱ ╱ ╱ ╱'.slice(r % 2, 7 + (r % 2)), 'dim');
    if (tag) cv.put(x + 2, y, ` ${tag} `, wrong ? 'dim' : tagColor + ' bold');
    const moving = play && i === shown - 1;
    let left = moving ? Math.round(p.text.length * typed) : Infinity;
    wrap(p.text, w - 3 - lines).slice(0, h - 2).forEach((line, k) => {
      const part = line.slice(0, Math.max(0, left));
      left -= line.length + 1;
      cv.put(x + 2, y + 1 + k, part, wrong ? 'dim' : i === shown - 1 ? 'bold' : '');
    });
    if (wrong) cv.put(x + w - 3, y + h - 2, '✗', 'bold red');
    if (p.twist) cv.put(x + w - 4, y, '!!', 'bold red');
  });
}

// The model writes the panels from the session so far.
export function mangaPrompt({ history = [], task = '', answer = '' }) {
  return [
    'A person and a coding assistant worked in one session. What happened, oldest first:',
    '<session>', ...history.slice(-30), ...(task ? ['ASKED: ' + task.slice(0, 400)] : []), ...(answer ? ['ANSWERED: ' + answer.slice(0, 600)] : []), '</session>',
    '',
    `Tell how the session went as a comic page of at most ${MAX_PANELS} panels, oldest first, in the voice of an unseen narrator. The page must reach the end of the session: the last panel is the last line of the session. Older steps may share one panel. The panel that matters most is the biggest. Give a point of view only to a belief that the facts later proved wrong.`,
    'Answer with JSON only: {"panels": [{"text": "<max 34 chars>", "weight": 1|2|3, "who": "you"|"cc" (only for a belief proved wrong), "right": false (with who), "twist": true (only where the story turns)}]}',
    'Begin your reply with the character { right now.',
  ].join('\n');
}
export function fitManga(text) {
  const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  const panels = (Array.isArray(raw.panels) ? raw.panels : []).filter((p) => p && typeof p.text === 'string' && p.text.trim()).slice(-MAX_PANELS).map((p) => ({
    text: p.text.trim().slice(0, 60),
    weight: [1, 2, 3].includes(p.weight) ? p.weight : 1,
    ...(p.who === 'you' || p.who === 'cc' ? { who: p.who, right: p.right === false ? false : true } : {}),
    ...(p.twist === true ? { twist: true } : {}),
  }));
  if (!panels.length) throw new Error('no panels');
  return { panels };
}
