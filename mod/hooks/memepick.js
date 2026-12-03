// A meme picture for the current task. One model call picks the template whose meaning matches
// the main change and fills its text boxes; checks decide if it may show. A failed check shows nothing.
// The pictures are in meme_pics.js; this file marks their text boxes. To add a template, add its picture
// to meme_pics.js (see examples/memes/choice.svg) and one entry to PICKS.
import { MEME_PICS } from './meme_pics.js';

const ON = 'bold x231 on-x16'; // words on a photo: white on black
const PAPER = 'bold x16 on-x255'; // words in the meme's own white box: black on white

// A box is [slot, x0, y0, x1, y1, style] in fractions of the picture. One slot may have several boxes
// (the same text in each). Words are the meme's own text: [x, y, text, style].
export const PICKS = {
  choice: { name: 'Choice (example)', means: 'one option was rejected and another chosen', slots: ['the rejected option', 'the chosen option'],
    boxes: [[0, 0.03, 0.04, 0.47, 0.36, PAPER], [1, 0.53, 0.04, 0.97, 0.36, PAPER]] },
};
void ON;

// A box in cells of its picture: left, top, width, rows.
function cells(key, b) {
  const pic = MEME_PICS[key];
  const x0 = Math.round(b[1] * pic.w), y0 = Math.round(b[2] * pic.h);
  const w = Math.max(1, Math.round(b[3] * pic.w) - x0), rows = Math.max(1, Math.round(b[4] * pic.h) - y0 + (b[4] === b[2] ? 1 : 0));
  return { x0, y0, w, rows };
}

// What each slot holds at most: the smallest of its boxes (a label on a photo loses a space each side).
export function room(key) {
  const t = PICKS[key];
  return t.slots.map((_, i) => t.boxes.filter((b) => b[0] === i).map((b) => { const c = cells(key, b); return b[5] === PAPER ? c : { ...c, w: c.w - 2 }; })
    .reduce((a, c) => (c.w * c.rows < a.w * a.rows ? c : a)));
}

// Words wrapped to w columns; a word longer than w is cut into pieces of w.
function wrap(text, w) {
  const out = [];
  let cur = '';
  for (let word of text.split(' ').filter(Boolean)) {
    while (word.length > w) {
      if (cur) { out.push(cur); cur = ''; }
      out.push(word.slice(0, w));
      word = word.slice(w);
    }
    if (cur && cur.length + 1 + word.length > w) { out.push(cur); cur = word; } else cur = cur ? `${cur} ${word}` : word;
  }
  if (cur) out.push(cur);
  return out;
}

export function memePickPrompt({ task, answer = '', steps = [] }, only) {
  return [
    'A person gave this task to a coding assistant:', '<task>', task.slice(0, 3000), '</task>',
    ...(answer ? ['', 'The assistant answered:', '<answer>', answer.slice(0, 6000), '</answer>'] : steps.length ? ['', 'Steps so far:', ...steps.slice(-40)] : []),
    '',
    'Pick the meme template whose meaning is true of the main change in this task, including how it ended. Fill its boxes with words from the task.',
    '',
    'Templates (meaning, then key. Boxes in order, with the most characters each holds):',
    ...Object.entries(PICKS).filter(([k]) => !only || k === only).map(([k, t]) => {
      const r = room(k);
      return ` ${t.means[0].toUpperCase() + t.means.slice(1)} -> ${k}. Boxes: ${t.slots.map((s, i) => `${s} (${r[i].w * r[i].rows})`).join(', ')}.`;
    }),
    '',
    'Answer with JSON only: {"template": "<key>", "boxes": ["<text>", ...], "big": "<the one number that matters, with its unit, or empty>", "say": "<what happened, max 90 chars>", "title": "<max 50 chars>", "point": "<the one point to remember, max 60 chars>"}',
    'If no template fits, answer {"template": "none"}.',
    'Begin your reply with the character { right now.',
  ].join('\n');
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

// The numbers a source states, in digits ("2,100" is 2100) or as a word ("three" is 3).
function sourceNumbers(text) {
  const out = numbersIn(text);
  let cur = '';
  for (const ch of text.toLowerCase() + ' ') {
    if (ch >= 'a' && ch <= 'z') cur += ch;
    else { if (WORDS.includes(cur)) out.add(String(WORDS.indexOf(cur))); cur = ''; }
  }
  return out;
}

// The numbers in a text, as written ("2,100" is 2100).
function numbersIn(text) {
  const out = new Set();
  let cur = '';
  for (const ch of text + ' ') {
    if (ch >= '0' && ch <= '9') cur += ch;
    else if ((ch === '.' || ch === ',') && cur) cur += ch;
    else {
      while (cur.endsWith('.') || cur.endsWith(',')) cur = cur.slice(0, -1);
      if (cur) out.add(String(Number(cur.split(',').join(''))));
      cur = '';
    }
  }
  return out;
}

const str = (v, max) => (typeof v === 'string' ? v.split('\n').join(' ').trim().slice(0, max) : '');

// Checks a reply against the boxes and the source. Returns a one-panel story for memeStoryScene,
// or throws with the reason (the caller shows nothing then).
export function fitPick(text, source, only) {
  const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  if (raw.template === 'none') throw new Error('no template fits');
  if (only && raw.template !== only) throw new Error(`asked to fill "${only}", got "${raw.template}"`);
  const t = PICKS[raw.template];
  if (!t) throw new Error(`unknown template "${raw.template}"`);
  const boxes = Array.isArray(raw.boxes) ? raw.boxes.map((b) => str(b, 200)) : [];
  if (boxes.length !== t.slots.length || boxes.some((b) => !b)) throw new Error(`${raw.template} needs ${t.slots.length} filled boxes, got ${boxes.filter(Boolean).length}`);
  // The big number keeps whole words only, up to 12 characters.
  let big = '';
  for (const w of str(raw.big, 200).toUpperCase().split(' ').filter(Boolean)) {
    if ((big ? big.length + 1 : 0) + w.length > 12) break;
    big = big ? `${big} ${w}` : w;
  }
  const say = str(raw.say, 120), title = str(raw.title, 56), point = str(raw.point, 70);
  // Nothing made up: every number shown must be a number of the source.
  const have = sourceNumbers(source);
  for (const s of [...boxes, big, say, title, point]) for (const n of numbersIn(s)) if (!have.has(n)) throw new Error(`${n} is not a number of the task`);
  const pic = MEME_PICS[raw.template];
  const labels = [];
  for (const b of t.boxes) {
    const c = cells(raw.template, b);
    const paper = b[5] === PAPER;
    const lines = wrap(boxes[b[0]], paper ? c.w : c.w - 2); // a label on a photo has a space each side
    if (lines.length > c.rows) throw new Error(`"${boxes[b[0]]}" does not fit box "${t.slots[b[0]]}" (${c.w} x ${c.rows})`);
    // Paper boxes are centered like a meme's caption; words on a photo start at the box's left top.
    const top = paper ? c.y0 + Math.floor((c.rows - lines.length) / 2) : c.y0;
    lines.forEach((l, j) => {
      const text = paper ? l : ` ${l} `;
      const x = paper ? c.x0 + Math.floor((c.w - l.length) / 2) : c.x0;
      labels.push([x / pic.w, (top + j) / pic.h, text, b[5]]);
    });
  }
  return {
    title: title || t.name, point,
    template: raw.template,
    panels: [{ pic: raw.template, big, tone: 'yellow', say: say ? [say] : [], labels, words: t.words ?? [] }],
  };
}
