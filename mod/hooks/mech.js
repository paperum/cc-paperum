// A machine is a picture made for one task out of mechanical parts: tanks that fill, belts that
// carry items, gates that block, gears that turn, a flow that splits, a meter, a slot only one
// may hold. The model writes the machine; this file checks it and draws it.
import { clean } from './slots.js';
import { cl, ez, isWide, lerp, ph } from './canvas.js';
import { big, bigWidth, chip, stamp } from './visual.js';
import { fitPic, guessPic, pic, picList, PIC_W } from './pic.js';

const STATES = { hide: null, off: ['○', 'dim'], on: ['●', ''], new: ['+', 'cyan'], ok: ['✓', 'green'], bad: ['✗', 'red'] };
const CART_W = 30, CART_H = 7;
const CART_COLOR = { w: 'white', s: 'dim', r: 'red', g: 'green', b: 'blue', c: 'cyan', y: 'yellow', m: 'magenta' };
const SAY = 34, BEAT = 60, MAX_BEATS = 10;
// Two grids. OLD: emoji in the names, 3 x 2 cells of 21 x 6 (machines made before the pictures).
// PICS: each part has a 12 x 6 color picture beside its drawing, 3 x 3 cells of 32 x 8.
const OLD = { COLS: 3, ROWS: 2, CW: 21, CH: 6, LABEL: 16, MAX: 6 };
const PICS = { COLS: 3, ROWS: 3, CW: 32, CH: 8, LABEL: 28, MAX: 8 };
// The columns stretch to fill the width: a picture with 2 columns of parts gets 2 wide columns, not 2 of 3.
const geo = (m) => {
  if (!m.pics) return OLD;
  const used = Math.max(0, ...(m.parts ?? []).map((p) => p.col), m.cartoon?.col ?? 0) + 1;
  return used >= PICS.COLS ? PICS : { ...PICS, CW: Math.floor(MECH_W / used) };
};
const { COLS, ROWS, CW, LABEL } = PICS, MAX_PARTS = PICS.MAX;
export const MECH_W = PICS.COLS * PICS.CW, MECH_H = PICS.ROWS * PICS.CH + 1;

const num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? cl(v, a, b) : d);
const txt = (v, n) => (typeof v === 'string' || typeof v === 'number' ? clean(String(v), n) : undefined);
// One emoji that the canvas draws 2 cells wide, else undefined (a narrow one like ⚖ would misalign the boxes).
const emoji = (v) => {
  if (typeof v !== 'string') return undefined;
  const ch = [...v.trim()].filter((c) => c !== '️')[0];
  return ch && isWide(ch) ? ch : undefined;
};
const list = (v, n, f) =>(Array.isArray(v) ? v.slice(0, n).map(f).filter((x) => x !== undefined) : undefined);
// What each kind of part may hold: name -> a function that checks one value.
const ICON_KINDS = ['doc', 'table', 'person', 'model', 'board', 'game'];
const KINDS = {
  box: { text: (v) => txt(v, 14) },
  tank: { level: (v) => num(v, 0, 1), text: (v) => txt(v, 7) },
  belt: { n: (v) => num(v, 0, 8), moving: (v) => (typeof v === 'boolean' ? v : undefined), text: (v) => txt(v, 16) },
  gate: { open: (v) => (typeof v === 'boolean' ? v : undefined), waiting: (v) => num(v, 0, 6), text: (v) => txt(v, 16) },
  gears: { speed: (v) => num(v, 0, 2), text: (v) => txt(v, 16) },
  split: { shares: (v) => list(v, 3, (x) => num(x, 0, 1e9)), names: (v) => list(v, 3, (x) => txt(x, 9)) },
  meter: { value: (v) => num(v, 0, 1e12), max: (v) => num(v, 0, 1e12), unit: (v) => txt(v, 9) },
  slot: { holders: (v) => list(v, 2, (x) => txt(x, 5)) },
  // Decision parts. pick and on are kept as strings, so they jump and never slide through a middle value.
  switch: { pick: (v) => (v === 0 || v === 1 ? 'ab'[v] : undefined), ways: (v) => list(v, 2, (x) => txt(x, 9)) },
  sieve: { strict: (v) => num(v, 0, 1), caught: (v) => num(v, 0, 1e9), passed: (v) => num(v, 0, 1e9) },
  // wins, not a tilt: the model mixed up which way a tilt sign points (3 of 7 scales in d2-d2c tipped to the losing side).
  scale: { wins: (v) => (v === 'left' || v === 'right' ? v : undefined), left: (v) => txt(v, 12), right: (v) => txt(v, 12) },
  clutch: { on: (v) => (Number.isInteger(v) && v >= 0 && v <= 2 ? String(v) : undefined), names: (v) => list(v, 3, (x) => txt(x, 5)) },
  // Bold parts, drawn with the visual language (src/visual.js).
  number: { value: (v) => num(v, -1e12, 1e12), unit: (v) => txt(v, 5) },
  verdict: { ok: (v) => (typeof v === 'boolean' ? v : undefined), text: (v) => txt(v, 11) },
  tags: { names: (v) => list(v, 3, (x) => txt(x, 9)) },
  bars: { values: (v) => list(v, 3, (x) => num(x, 0, 1e12)), names: (v) => list(v, 3, (x) => txt(x, 7)) },
  thing: { icon: (v) => (ICON_KINDS.includes(v) ? v : undefined), text: (v) => txt(v, 12) },
};
const START = {
  box: { text: '' }, tank: { level: 0.3, text: '' }, belt: { n: 3, moving: true, text: '' }, gate: { open: true, waiting: 0, text: '' },
  gears: { speed: 1, text: '' }, split: { shares: [1, 1], names: ['', ''] }, meter: { value: 0, max: 0, unit: '' }, slot: { holders: [] },
  switch: { pick: '', ways: ['', ''] }, sieve: { strict: 0.5 }, scale: { wins: '', left: '', right: '' }, clutch: { on: '', names: [] },
  number: { value: 0, unit: '' }, verdict: { text: '' }, tags: { names: [] }, bars: { values: [], names: [] }, thing: { icon: 'doc', text: '' },
};
function params(kind, raw, notes) {
  const out = {};
  for (const [k, check] of Object.entries(KINDS[kind])) {
    if (raw && raw[k] !== undefined) {
      const v = check(raw[k]);
      if (v !== undefined) out[k] = v;
      if (notes && typeof raw[k] === 'string' && typeof v === 'string' && v.length < raw[k].trim().length) notes.push(`text "${raw[k].trim()}" is cut to "${v}": too long for a ${kind}`);
    }
  }
  return out;
}

export const mechSystem = 'You are a fast JSON writer. You never reason, plan or think before the answer. Your reply is the JSON object and nothing else, started at once.';

// The parts for a decision: what was chosen, against what, and what tipped it.
const DECIDE_KINDS = [
  ' switch {"pick": 0|1, "ways": ["<max 9>", "<max 9>"]}   a choice between two ways: the picked way runs on, the other ends closed. No pick = not decided yet',
  ' sieve  {"strict": 0-1, "caught": number, "passed": number} a check and how strict it is: a finer mesh catches more. Only numbers the source gives',
  ' scale  {"left": "<max 12>", "right": "<max 12>", "wins": "left"|"right"} two sides weighed; the side that won goes down. No wins = not weighed yet',
  ' clutch {"on": 0-2, "names": ["<max 5>"]}               one drive, up to 3 wheels; only the engaged wheel turns: one at a time',
];

// When a part gets a picture, and the one optional cartoon. Shared by the grid and the template prompts.
const PIC_RULES = [
  `Pictures, "pic", from this list: ${picList}. A picture must add, never repeat. Give one to the first part, to set the scene: what kind of thing this is (a game, a web page, a person, a database). Other parts get a picture only when it tells the viewer something their name and drawing do not; most need none: leave "pic" out. Never pick a picture that fits only loosely.`,
  'With a picture, the picture names the thing, so the label does not say it again: the label says what is new about it. Not pic "database" + label "Cache database", but pic "database" + label "kept after restart".',
  `"cartoon" (optional): one ASCII-art panel, ${CART_W} x ${CART_H} characters, of the thing this task works on, drawn in a free cell. Give it ONLY when that thing has a real shape you can draw: a game board, a grid, a snake, a robot on a path, a maze, a chart. Leave it out for code ideas (a crash, a cache, keys, a crop, a check, a config): those do not read as drawings. Draw with characters as strokes and shapes, never as writing: no words, no numbers; box lines ─│╭╮╰╯┼, blocks █▀▄░, marks · o @ * x ▲ ◆ ●. Show the change: before ▶ after side by side, or the thing in its new state. Shape: "cartoon": {"rows": [${CART_H} strings of exactly ${CART_W} characters], "colors": [${CART_H} strings of ${CART_W} color letters, one per character: . default, w white, s grey, r red, g green, b blue, c cyan, y yellow, m magenta]}. Red = wrong or removed, green = right or added.`,
];

const KIND_LINES = (all) => all.slice(all.indexOf('Kinds of part, the values each holds, and what it stands for:'), all.findIndex((l) => l.startsWith('States:')) + 1);
const mechFormat = [
  'Answer with JSON only, in this shape:',
  '{"show": "motion"|"still", "title": "<max 50 chars>", "point": "<the one point to remember, max 60 chars>",',
  ' "facts": ["<one thing the viewer must see: a property of the problem or of the fix, max 60 chars>"],',
  ' "parts": [{"id": "<id>", "kind": "<kind>", "label": "<max 24 chars>", "col": <0-1>, "row": <0-2>, "state": "<state>", "pic": "<picture name, only if it adds; else leave out>", "note": "<what happens in this part, in plain words, max 56 chars; leave out if the label says it all>", <values of that kind>}],',
  ' "pipes": [["<from id>", "<to id>"]],',
  ' "beats": [{"fact": <index of the fact this beat shows>, "at": "<id in focus>", "flow": ["<from id>", "<to id>"], "set": {"<id>": {<new values and/or "state">}}, "say": "<caption, 5 words or fewer, max 34 chars>"}]}',
  'Kinds of part, the values each holds, and what it stands for:',
  ' box    {"text": "<max 14>"}                            a plain step. Only a step with no picture fits it: any thing the viewer knows by sight is a thing, not a box.',
  ' tank   {"level": 0-1, "text": "<max 7>"}               something that fills or drains: memory, disk, cache, quota. The level is drawn, never printed.',
  ' belt   {"n": 0-8, "moving": true|false, "text": ""}    items that wait or move in order: queue, batch, chunks, jobs',
  ' gate   {"open": true|false, "waiting": 0-6, "text": ""} lets through or blocks: limit, lock, flag, check, login',
  ' gears  {"speed": 0-2, "text": "<max 16>"}              work that repeats or drives other work: schedule, loop, build, retry',
  ' split  {"shares": [numbers], "names": ["<max 9>"]}     one flow divided in up to 3: shards, rollout, routes',
  ' meter  {"value": number, "max": number, "unit": ""}    one number that changes: count, time, size, errors. Only numbers the source gives.',
  ' slot   {"holders": ["<max 5>"]}                        one place only one may hold; two holders is a clash: id, lock, key',
  ' number  {"value": number, "unit": "<max 5>"}             the one number that matters, drawn big. Only numbers the source gives.',
  ' verdict {"ok": true|false, "text": "<max 11>"}           the result of a check or of a belief: a big ✓ or ✗',
  ' tags    {"names": ["<max 9>"]}                           up to 3 kinds or names, each on a solid color',
  ' bars    {"values": [numbers], "names": ["<max 7>"]}      up to 3 amounts side by side. Only numbers the source gives.',
  ' thing   {"icon": "doc"|"table"|"person"|"model"|"board"|"game", "text": "<max 12>"}  one thing shown by its picture',
  ...DECIDE_KINDS,
  'States: hide (appears when a beat first uses it), off, on, new, ok, bad.',
  `At most ${MAX_PARTS} parts, one per grid cell (${COLS} columns, ${ROWS} rows), and at most ${MAX_BEATS} beats. Every beat field is optional. "flow" sends a token through a pipe. "set" changes a part: numbers move smoothly to the new value. 2 to 6 facts; each fact is shown by a beat that makes a part act. One beat is one action on one or two parts; the viewer watches only those. The drawing carries the story, the words only name it: few words everywhere.`,
  ...PIC_RULES,
];

// Templates: the model picks the shape of the story and fills its roles; the code places the parts
// and draws the arrows. So arrows only go the ways the template allows (right, then down), never
// all ways. cells = the grid cell of each role (col, row on the 3 x 3 grid). seqs = the arrows:
// each list joins its roles that are present, in order. pack = groups whose present roles move up
// to the first cells of the group, so a chain of 3 has no hole.
// A snake fills the grid in reading order with short arrows only: right, down, left, down, right.
// A ring of n parts, in order: right, down, then back along the left edge to the start.
const RING = { 1: [[0, 0]], 2: [[0, 0], [1, 0]], 3: [[0, 0], [1, 0], [1, 1]], 4: [[0, 0], [1, 0], [1, 1], [0, 1]],
  5: [[0, 0], [1, 0], [1, 1], [1, 2], [0, 2]], 6: [[0, 0], [1, 0], [1, 1], [1, 2], [0, 2], [0, 1]],
  7: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2]], 8: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]] };
// Three to a row: right, right, down, left, left, down, right, right.
const SNAKE = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1], [0, 2], [1, 2], [2, 2]];
function snake(_, roles, use) {
  return { shape: `${roles.join(' → ')}`, use,
    roles, cells: Object.fromEntries(roles.map((r, i) => [r, SNAKE[i]])), seqs: [roles], pack: [roles] };
}
export const TEMPLATES = {
  chain: snake('step', ['step1', 'step2', 'step3', 'step4', 'step5', 'step6', 'step7', 'step8'], 'one thing goes through steps in order: a request, a pipeline, a build. Use as many steps as the story has, up to 8'),
  trace: snake('symptom', ['symptom', 'suspect', 'clue1', 'clue2', 'cause', 'fix'], 'a bug hunt, an unmasking: from what went wrong, past the suspect everyone blamed first (it turns "off": not guilty), through the clues, to the hidden cause, then the fix. Start the symptom "bad" and the cause "hide". Short: symptom, cause, fix. Long: add the suspect and the clues only when the source names them'),
  timeline: snake('then', ['then1', 'then2', 'then3', 'then4', 'then5', 'then6', 'then7', 'then8'], 'a history: one thing that changed over time on its own, told by dates or versions; every part is that same thing later on, with the same picture. Not before/after a fix (compare), not good and bad news (swing)'),
  compare: { roles: ['before1', 'before2', 'before3', 'after1', 'after2', 'after3', 'third1', 'third2', 'third3'], shape: 'before1 → [before2 → before3],  after1 → [after2 → after3],  [third1 → third2 → third3]', use: 'the old way next to the new way, or what we expected next to what really happened: lines with the same steps, only the changed step differs. Also two or three options set side by side. Each row compares one thing: the parts on one row have the same kind and picture, only the value differs. A part is "bad" only where the source says that way is wrong. A third line only when the source has three ways: what we expected, what happened, and the fix; or three options tried',
    cells: { before1: [0, 0], before2: [0, 1], before3: [0, 2], after1: [1, 0], after2: [1, 1], after3: [1, 2], third1: [2, 0], third2: [2, 1], third3: [2, 2] },
    seqs: [['before1', 'before2', 'before3'], ['after1', 'after2', 'after3'], ['third1', 'third2', 'third3']], pack: [['before1', 'before2', 'before3'], ['after1', 'after2', 'after3'], ['third1', 'third2', 'third3']] },
  // Shapes taken from memes: the plan that backfires, the mood swing, the iceberg, the trade.
  plan: { roles: ['plan1', 'plan2', 'backfire', 'realize'], shape: 'plan1 → plan2 → backfire → realize',
    use: 'a plan that goes fine, fine, then backfires; realize is the same thing seen again, now with the problem: the double take. It has the same picture as backfire',
    cells: { plan1: [0, 0], plan2: [1, 0], backfire: [1, 1], realize: [0, 1] }, seqs: [['plan1', 'plan2', 'backfire', 'realize']], pack: [['plan1', 'plan2', 'backfire', 'realize']] },
  swing: snake('news', ['news1', 'news2', 'news3', 'news4', 'news5', 'news6', 'news7', 'news8'], 'good news and bad news that take turns: each part is one piece of news, its state flips between "ok" and "bad" each time. Short: 2 or 3 news. Long: up to 8'),
  iceberg: { roles: ['top1', 'top2', 'top3', 'under1', 'under2', 'under3', 'deep1', 'deep2', 'deep3'], shape: 'top1 → under1 → [deep1],  [top2 → under2 → deep2],  [top3 → under3 → deep3]',
    use: 'what shows on top looks fine; under it, hidden, is what really happens. Start the parts below the top "hide" and reveal them going down. Also a status that says ok while the real problem grows. Short: top1 and under1. Long: deep parts and more columns only when the source names them',
    cells: { top1: [0, 0], top2: [1, 0], top3: [2, 0], under1: [0, 1], under2: [1, 1], under3: [2, 1], deep1: [0, 2], deep2: [1, 2], deep3: [2, 2] },
    seqs: [['top1', 'under1', 'deep1'], ['top2', 'under2', 'deep2'], ['top3', 'under3', 'deep3']] },
  cycle: { roles: ['turn1', 'turn2', 'turn3', 'turn4', 'turn5', 'turn6', 'turn7', 'turn8'], shape: 'turn1 → turn2 → … → turn8 → turn1, a ring',
    use: 'a round trip that comes back to its start: a trade, a request and its reply, a feedback loop, an event loop. 3 to 8 turns',
    cells: (has) => { const on = ['turn1', 'turn2', 'turn3', 'turn4', 'turn5', 'turn6', 'turn7', 'turn8'].filter((r) => has.has(r)); return Object.fromEntries(on.map((r, i) => [r, RING[on.length][i]])); },
    seqs: [['turn1', 'turn2', 'turn3', 'turn4', 'turn5', 'turn6', 'turn7', 'turn8', 'turn1']], pack: [['turn1', 'turn2', 'turn3', 'turn4', 'turn5', 'turn6', 'turn7', 'turn8']] },
  decide: { roles: ['optionA', 'optionB', 'whyA', 'whyB', 'verdict', 'result'], shape: 'optionA → [whyA] → verdict ← [whyB] ← optionB, verdict → [result]',
    use: 'a choice between two options: the verdict shows which won and what tipped it. Short: the two options and the verdict. Long: what each option leads to, then the verdict',
    cells: (has) => (has.has('whyA') || has.has('whyB')
      ? { optionA: [0, 0], optionB: [1, 0], whyA: [0, 1], whyB: [1, 1], verdict: [0, 2], result: [1, 2] }
      : { optionA: [0, 0], optionB: [1, 0], verdict: [0, 1], result: [0, 2] }),
    seqs: [['optionA', 'whyA', 'verdict', 'result'], ['optionB', 'whyB', 'verdict']] },
  clash: { roles: ['writerA', 'writerB', 'tryA', 'tryB', 'shared', 'fix'], shape: 'writerA → [tryA] → shared ← [tryB] ← writerB, shared → [fix]',
    use: 'two things reach for one place at the same time; the fix (a lock, an order) makes them take turns. Short: writerA, writerB, shared. Long: tryA and tryB, what each one does to the shared place on its way, then the fix',
    cells: (has) => (has.has('tryA') || has.has('tryB')
      ? { writerA: [0, 0], writerB: [1, 0], tryA: [0, 1], tryB: [1, 1], shared: [0, 2], fix: [1, 2] }
      : { writerA: [0, 0], writerB: [1, 0], shared: [0, 1], fix: [0, 2] }),
    seqs: [['writerA', 'tryA', 'shared', 'fix'], ['writerB', 'tryB', 'shared']] },
  loop: { roles: ['start', 'step', 'step2', 'check', 'done'], shape: 'start → [step → step2] → check → [done], check → start',
    use: 'try, check, go back and change until it passes: tests until green, retries. Short: start and check. Long: up to two steps before the check',
    cells: (has) => (has.has('step2')
      ? { start: [0, 0], step: [1, 0], step2: [1, 1], check: [0, 1], done: [0, 2] }
      : has.has('step') ? { start: [0, 0], step: [1, 0], check: [1, 1], done: [1, 2] }
      // With no step the loop goes straight down the right side, so the way back has room.
      : { start: [1, 0], check: [1, 1], done: [1, 2] }),
    seqs: [['start', 'step', 'step2', 'check', 'done'], ['check', 'start']], pack: [['step', 'step2']] },
  fork: { roles: ['input', 'gate', 'path1', 'path2', 'path3'], shape: '[input] → gate → path1 | path2 | [path3]', use: 'a gate sends each input one way or another: a condition, a route, a flag, error handling. Short: gate and two paths',
    cells: { input: [0, 0], gate: [0, 1], path1: [0, 2], path2: [1, 2], path3: [1, 0] }, seqs: [['input', 'gate', 'path1'], ['gate', 'path2'], ['gate', 'path3']] },
  layers: { roles: ['caller', 'wrapper', 'core', 'side', 'store'], shape: 'caller → [wrapper] → core → [store], wrapper → [side]', use: 'a call goes down through layers and the answer flows back up the same arrows; the wrapper may change it on the way (retry, cache, check). Short: caller and core',
    cells: { caller: [0, 0], wrapper: [0, 1], core: [0, 2], side: [1, 1], store: [1, 2] }, seqs: [['caller', 'wrapper', 'core', 'store'], ['wrapper', 'side']] },
  fan: { roles: ['split', 'worker1', 'worker2', 'join', 'result'], shape: 'split → worker1 | worker2 → [join] → [result]', use: 'work split up, done side by side, then joined: parallel agents, batches. Short: split and two workers',
    cells: { split: [0, 0], worker1: [0, 1], worker2: [1, 1], join: [0, 2], result: [1, 2] }, seqs: [['split', 'worker1', 'join', 'result'], ['split', 'worker2', 'join']] },
  funnel: { roles: ['input', 'filter', 'output', 'dropped', 'use'], shape: 'input → filter → output → [use], filter → [dropped]', use: 'many things in, a filter lets few through: search, dedupe, checks, ranking. Short: input, filter, output',
    cells: { input: [0, 0], filter: [0, 1], output: [1, 1], dropped: [0, 2], use: [1, 2] }, seqs: [['input', 'filter', 'output', 'use'], ['filter', 'dropped']] },
};
const TPL_LABEL = 24;
const tplFormat = [
  'Answer with JSON only, in this shape:',
  '{"show": "motion"|"still", "title": "<max 50 chars>", "point": "<the one point to remember, max 60 chars>",',
  ' "facts": ["<one thing the viewer must see: a property of the problem or of the fix, max 60 chars>"],',
  ' "tracks": {"names": ["<what the left column is, 1-3 words>", "<the right column>", "<the third, if any>"], "link": "<how each column leads to the next, 1-2 words: became, fixed by, hides, fights, vs>"},',
  ' "template": "<template name>",',
  ' "parts": [{"id": "<id>", "role": "<a role of the template>", "kind": "<kind>", "label": "<max 24 chars>", "state": "<state>", "pic": "<picture name, only if it adds; else leave out>", "note": "<what happens in this part, in plain words, max 56 chars; leave out if the label says it all>", <values of that kind>}],',
  ' "beats": [{"fact": <index of the fact this beat shows>, "at": "<id in focus>", "flow": ["<from id>", "<to id>"], "set": {"<id>": {<new values and/or "state">}}, "say": "<caption, 5 words or fewer, max 34 chars>"}]}',
  'Templates. Pick the one whose shape is the story. The code places the parts and draws the arrows; you only fill the roles. Each template has a short and a long form: roles in [ ] are optional. A small story fills few roles, a rich one fills them all; keep at least 2 parts.',
  ...Object.entries(TEMPLATES).map(([k, t]) => ` ${k.padEnd(9)}${t.shape.padEnd(60)} ${t.use}`),
  'Which template: find the turn of the story first, then pick by it, in this order:',
  ' - one plan or fix that worked at first, then made things worse -> plan (not trace, not loop)',
  ' - good news and bad news that take turns ("good news: … bad news: …", "looked bad, then fine, then bad again") -> swing (not trace, not iceberg, not timeline), even when one news has a cause',
  ' - before and after a change ("before: … after: …", "went from X to Y"), or what we expected next to what really happened -> compare (not timeline, not chain)',
  ' - two things that act on one place at the same time -> clash (not timeline)',
  ' - looks fine on top, but a problem is hidden under it -> iceberg (not trace)',
  ' - tried again and again, changing something each time, until it passes -> loop (not timeline, not plan)',
  ' - it comes back round to where it started, a ring -> cycle (not chain)',
  ' - a bug hunted down to a hidden cause -> trace. Only for a hunt; a bad result alone is not a trace',
  ' - otherwise: a choice between two ways -> decide; one and the same thing seen at several times -> timeline; steps in order -> chain',
  `The picture is wide: ${COLS} columns of ${ROWS} rows, up to ${MAX_PARTS} parts. A rich source needs the room: use the long form, a third line or column, and up to 6 facts, so the viewer sees the whole idea, not a cut-down one.`,
  'Give "tracks" when the columns are separate stories side by side (compare, clash, iceberg): the reader must see what each column is and how they relate. Leave it out for one story. Use the room: give each part a "note", what happens there in plain words, so the picture says more than its names. Short or long: one part per thing the source names. A source that names 3 things gets 3 parts, even if the template has 6 roles; never invent a part to fill a role. A source that names 8 things gets 8 parts: use the long form, with its optional roles.',
  ...KIND_LINES(mechFormat),
  `At most ${MAX_BEATS} beats. Every beat field is optional. "flow" sends a token along one arrow of the template, either way. "set" changes a part: numbers move smoothly to the new value. 2 to 6 facts; each fact is shown by a beat that makes a part act. One beat is one action on one or two parts; the viewer watches only those. The drawing carries the story, the words only name it: few words everywhere.`,
  'A turn makes the story worth watching: something fails, a hidden cause shows up, the expected option loses. Show one in a beat when the source has one; never make one up.',
  ...PIC_RULES,
].join('\n');

// history = the earlier asks and answers of the session, oldest first. whole = draw the task map:
// the thing the current task works on, with the part it changes marked. A session that moves to a
// different thing gets a new map ("new"), so a game task is not drawn as the mod built before it.
// part = the ◉ part of the task map ({label, files}): ZOOM shows its inside.
const ZOOM_GOAL = (label) => `Show how the part '${label}' works inside, as this task changes it.`;
// WHAT (the panel above ZOOM) shows the product as its user sees it. ZOOM must add to it, not say it again.
const WHAT_RULE = 'The panel beside this picture, WHAT, already shows the product as its user sees it, in the steps below. This picture is a zoom into ONE of those steps: the one this task changed most. Show only the inside of that step, what the user never sees: the files, functions, data, rules and numbers that make it work, and how this task changed them. Every box is a piece of code or data (a file, a function, a table, a value), never a step of the user. The title says which step this is the inside of, in new words, not WHAT\'s title.';
export function mechPrompt({ task, steps = [], keys = [], answer = '', history = [], whole = false, part, what }) {
  const goal = whole
    ? 'Design a small machine of the thing being built in the current task, the code or product, as it stands now: its main parts and how they act together when it runs. The title names that thing. If the current task goes on with the thing of the earlier asks, also when it only tracks, checks or reports that work, build it from all of them, oldest first; if it starts building a different thing, build it from the current task only. Each part is a piece of that thing that runs or holds data when it is used, not a word of the current ask. How the session tracked, checked or reported its work is not a part.'
    : part
    ? ZOOM_GOAL(part.label)
    : answer
    ? 'Design a picture that a viewer understands at first sight: the main idea of what the assistant did and answered.'
    : steps.length
      ? 'The assistant is still working. Design a small moving machine that explains the idea it is working on now.'
      : 'Design a small moving machine that explains this task: how the problem works and how it gets solved.';
  const extra = whole
    ? ['', 'Add to the JSON: "new": true if the current task starts building a different thing than the asks before it, else false; "here": "<id of the part the current task changes>"; on every part "files": ["<file or folder of that part, from the session>"]; and in every pipe a third item: what goes along it, at most 12 characters.']
    : [];
  return [
    ...(history.length ? ['Earlier in this session, oldest first:', '<session>', ...history.slice(-30), '</session>', ''] : []),
    `A person gave this ${history.length ? 'current ' : ''}task to a coding assistant:`,
    '<task>', task.slice(0, 3000), '</task>',
    ...(steps.length ? ['', 'Steps the assistant took so far:', '<steps>', ...steps.slice(keys.length && !whole ? -12 : -40), '</steps>'] : []),
    // The few steps that really changed something: a test that turned, a new error, a commit, a file changed.
    ...(keys.length && !whole && !answer ? ['', 'Key changes so far, oldest first. The picture is about these, most of all the last one; the other steps are only context:', '<key>', ...keys, '</key>'] : []),
    ...(answer ? ['', 'The assistant answered:', '<answer>', answer.slice(0, 6000), '</answer>'] : []),
    ...(part && !whole ? ['', 'The part:', '<part>', `name: ${part.label}`, ...(part.files?.length ? [`files: ${part.files.join(', ')}`] : []), '</part>'] : []),
    ...(what && !whole ? ['', WHAT_RULE, '<what>', `title: ${what.title}`, ...what.stops.map((x) => `- ${x}`), '</what>'] : []),
    '',
    goal,
    'If the source is a decision, show the option that was not taken and what tipped it.',
    ...(whole ? [] : ['"show": "motion" when the idea is something that changes or flows over time, "still" when it is a structure or a choice seen at once.']),
    'Show the idea, not the order of the assistant\'s work. If the source has a mechanism, where one thing causes another, show how it works: the parts act and the viewer sees the cause lead to the effect. If something in the source failed or went wrong, the viewer sees it fail, then what came of it. If the source compares things, the viewer sees at once what is the same and what differs. Use the real names, files, commands and numbers of this task. Write in English.',
    '',
    whole ? mechFormat.join('\n') : tplFormat,
    ...extra,
    '',
    'Begin your reply with the character { right now.',
  ].join('\n');
}

// The task map alone: only what the map draws (parts, files, worded pipes, here, new). The full machine
// format (facts, kinds, beats) made the map call take about 20 s for fields the map never drew.
const MAP_GOAL = 'Design a small machine of the thing being built in the current task, the code or product, as it stands now: its main parts and how they act together when it runs. The title names that thing. If the current task goes on with the thing of the earlier asks, also when it only tracks, checks or reports that work, build it from all of them, oldest first; if it starts building a different thing, build it from the current task only. Each part is a piece of that thing that runs or holds data when it is used, not a word of the current ask. How the session tracked, checked or reported its work is not a part.';
// Each part and pipe gets an emoji.
const MAP_ICONS = 'Give each part and each pipe one emoji that shows what it is or what flows.';
export function mapPrompt({ task, steps = [], answer = '', history = [] }) {
  return [
    ...(history.length ? ['Earlier in this session, oldest first:', '<session>', ...history.slice(-30), '</session>', ''] : []),
    `A person gave this ${history.length ? 'current ' : ''}task to a coding assistant:`,
    '<task>', task.slice(0, 3000), '</task>',
    ...(steps.length ? ['', 'Steps the assistant took so far:', '<steps>', ...steps.slice(-40), '</steps>'] : []),
    ...(answer ? ['', 'The assistant answered:', '<answer>', answer.slice(0, 6000), '</answer>'] : []),
    '',
    MAP_GOAL,
    'The viewer does not know the code. Show the mechanism of the thing, not the order of the assistant\'s work. Use the real names and files of this session. Write in English.',
    MAP_ICONS,
    '',
    'Answer with JSON only, in this shape:',
    '{"title": "<max 50 chars>", "new": true if the current task starts building a different thing than the asks before it, else false, "here": "<id of the part the current task changes>",',
    ` "parts": [{"id": "<id>", "label": "<max 24 chars>", "icon": "<one emoji>", "col": <0-${COLS - 1}>, "row": <0-${ROWS - 1}>, "files": ["<file or folder of that part, from the session>"]}],`,
    ' "pipes": [["<from id>", "<to id>", "<what goes along it, max 12 chars>", "<one emoji>"]]}',
    `At most ${MAX_PARTS} parts, one per grid cell.`,
    '',
    'Begin your reply with the character { right now.',
  ].join('\n');
}
export const fitMap = (text) => fitMech(text, true);

// A separate, short ask: is a picture worth it here at all? Asked apart from the drawing prompt,
// which always drew (0 of 14 real asks of this session got "none" when the drawer chose).
// It runs beside the drawing, so it adds no wait.
export function mechShowPrompt({ task, steps = [], answer = '' }) {
  return [
    'A person gave this task to a coding assistant:', '<task>', task.slice(0, 1500), '</task>',
    ...(answer ? ['The assistant answered:', '<answer>', answer.slice(0, 3000), '</answer>'] : steps.length ? ['Steps so far:', ...steps.slice(-10)] : []),
    '',
    'A small diagram of a mechanism is shown beside the chat for every task. Which kind fits this one? Answer with JSON only: {"picture": "motion"|"still"}. motion: something changes or flows over time. still: a structure or a choice seen at once.',
    'Begin your reply with the character { right now.',
  ].join('\n');
}
export function fitShow(text) {
  try { const v = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)).picture; return v === 'still' ? 'still' : 'motion'; } // never "none": every task gets a picture
  catch { return 'motion'; }
}

// One more ask: the same task, the last machine, and what the check found wrong with it.
export function mechRepairPrompt(input, lastJson, problems) {
  return [
    mechPrompt(input).replace(/\nBegin your reply[^\n]*$/, ''),
    'This machine was made for it:', lastJson, '',
    'A check found these problems:', ...problems.map((x) => '- ' + x), '',
    'Write the whole machine again without these problems. Keep every part, place and beat that is right. For a link the picture does not show, make room: give it a part or a beat, in place of the one that matters least.', '',
    'Begin your reply with the character { right now.',
  ].join('\n');
}

// What a part shows, in words, with every number it takes over the beats.
function describe(m) {
  const pct = (x) => `${Math.round(x * 100)}%`;
  return m.parts.map((p) => {
    const seq = (name, f) => {
      const out = [f(p.v[name])];
      for (const b of m.beats) { const to = b.set?.[p.id]?.[name]; if (to !== undefined && f(to) !== out.at(-1)) out.push(f(to)); }
      return out.join(' -> ');
    };
    const v = p.v;
    const what = {
      box: () => v.text, tank: () => `${v.text}, ${seq('level', (x) => (x < 0.15 ? 'nearly empty' : x > 0.85 ? 'nearly full' : x < 0.5 ? 'low' : 'high'))}`, belt: () => `${v.text}, items ${seq('n', (x) => Math.round(x))}`,
      gate: () => `${v.text}, ${seq('open', (x) => (x ? 'open' : 'shut'))}` + (seq('waiting', (x) => Math.round(x)) === '0' ? '' : `, waiting ${seq('waiting', (x) => Math.round(x))}`),
      gears: () => `${v.text}, ${seq('speed', (x) => (x > 0 ? 'turning' : 'stopped'))}`,
      split: () => v.shares.map((x, i) => `${v.names[i] ?? ''} ${pct(x / (v.shares.reduce((a, b) => a + b, 0) || 1))}`).join(', '),
      meter: () => `${seq('value', short)} ${v.unit}`, slot: () => `held by ${seq('holders', (x) => x.join(' and ') || 'nobody')}`,
      switch: () => `ways ${v.ways.join(' / ')}, ${seq('pick', (x) => (x ? 'took ' + v.ways['ab'.indexOf(x)] : 'not decided'))}`,
      sieve: () => `${seq('strict', (x) => (x > 0.66 ? 'fine mesh' : x < 0.33 ? 'coarse mesh' : 'medium mesh'))}` + (v.caught === undefined ? '' : `, caught ${seq('caught', short)}`) + (v.passed === undefined ? '' : `, passed ${seq('passed', short)}`),
      scale: () => `${v.left} against ${v.right}, ${seq('wins', (x) => (x ? (x === 'left' ? v.left : v.right) + ' wins' : 'level'))}`,
      clutch: () => `wheels ${v.names.join(', ')}, ${seq('on', (x) => (x === '' ? 'none engaged' : 'drives ' + v.names[+x]))}`,
      number: () => `${seq('value', short)} ${v.unit}`,
      verdict: () => `${v.text}, ${seq('ok', (x) => (x === undefined ? 'not decided' : x ? 'passed ✓' : 'failed ✗'))}`,
      tags: () => seq('names', (x) => x.join(', ')),
      bars: () => v.values.map((x, i) => `${v.names[i] ?? ''} ${short(x)}`).join(', '),
      thing: () => `${v.icon}: ${v.text}`,
    }[p.kind]();
    return `- ${p.label} (a ${p.kind}): ${what}`;
  });
}

// The check against the source: a second, separate ask. It sees the source and what the picture
// shows. It writes the source as a short chain of links and says which links the picture shows.
// With `links` given it judges those same links again: this is how a repair is measured.
export function mechCoverPrompt({ task, steps = [], answer = '' }, m, links) {
  const name = Object.fromEntries(m.parts.map((p) => [p.id, p.label]));
  const shown = 'whether a part or an arrow of the diagram carries it, in any words. A caption alone names a link but does not show it.';
  return [
    'A small diagram was made to explain the source below.',
    '<source>', 'TASK: ' + task.slice(0, 3000),
    ...(answer ? ['ANSWER: ' + answer.slice(0, 6000)] : steps.length ? ['STEPS SO FAR:', ...steps.slice(-40)] : []), '</source>',
    '', 'What the diagram shows:', '<diagram>',
    'Title: ' + m.title, 'Point: ' + m.point,
    'Parts:', ...describe(m),
    'Arrows: ' + m.pipes.map(([a, b]) => `${name[a]} -> ${name[b]}`).join('; '),
    'Captions, in order: ' + m.beats.map((b) => b.say).filter(Boolean).join(' | '), '</diagram>', '',
    ...(links
      ? ['These are the links of the source\'s chain:', ...links.map((x, i) => `${i + 1}. ${x}`), '', `For each link, in the same order, say ${shown}`]
      : [`Write the source as a chain of 3 to 5 links: the links without which a reader cannot retell it. Then say for each link ${shown}`]),
    'Answer with JSON only: {"chain": [{"link": "<max 60 chars>", "shown": true|false}]}',
    '', 'Begin your reply with the character { right now.',
  ].join('\n');
}
// Returns the links of the chain, and the problems: links the picture does not show.
// A reply that cannot be read counts as no problem.
export function fitCover(text) {
  try {
    const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    const chain = (Array.isArray(raw.chain) ? raw.chain : []).slice(0, 5).filter((x) => x && typeof x.link === 'string' && x.link.trim());
    return {
      links: chain.map((x) => txt(x.link, 80)),
      problems: [
        ...chain.filter((x) => x.shown === false).map((x) => `no part or arrow shows this link of the source (a caption alone is not enough): ${txt(x.link, 80)}`),
      ],
    };
  } catch { return { links: [], problems: [] }; }
}

// Checks a model's reply and returns a machine that is safe to draw. Throws when nothing usable is left.
// map = a task map (mapPrompt): it has no beats.
export function fitMech(text, map = false) {
  const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  // The model may decide that words explain this better: then there is no picture.
  // Every task gets a picture: a reply of show "none" is drawn as a motion picture.
  const parts = [];
  const notes = [];
  const taken = new Set();
  const facts = list(raw.facts, 6, (x) => txt(x, 60)) ?? [];
  for (const p of Array.isArray(raw.parts) ? raw.parts : []) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || parts.some((x) => x.id === p.id)) continue;
    const kind = p.kind in KINDS ? p.kind : 'box';
    if (!map) {
      const full = clean(p.label ?? p.id, 60);
      if (!full.trim()) continue;
      const ic = emoji(p.icon);
      parts.push({ id: p.id, role: p.role, kind, label: full, ...(fitPic(p.pic) ? { pic: fitPic(p.pic) } : {}), state: p.state in STATES ? p.state : 'on', files: list(p.files, 4, (x) => txt(x, 80)) ?? [], ...(clean(p.note ?? '', 56).trim() ? { note: clean(p.note, 56) } : {}), v: { ...START[kind], ...params(kind, p, notes) }, ...(ic ? { icon: ic } : {}) });
      continue;
    }
    // The model's cell if it is free, else the first free cell: no part is lost to a clash.
    let { col, row } = p;
    const ok = Number.isInteger(col) && Number.isInteger(row) && col >= 0 && col < COLS && row >= 0 && row < ROWS;
    if (!ok || taken.has(`${col},${row}`)) {
      const free = Array.from({ length: COLS * ROWS }, (_, i) => [i % COLS, (i / COLS) | 0]).find(([c, r]) => !taken.has(`${c},${r}`));
      if (!free) { notes.push(`part "${p.id}" is not drawn: there are only ${MAX_PARTS} cells`); continue; }
      [col, row] = free;
    }
    const full = clean(p.label ?? p.id, 60);
    if (!full.trim()) continue;
    taken.add(`${col},${row}`);
    const ic = emoji(p.icon);
    parts.push({ id: p.id, kind, label: full, ...(fitPic(p.pic) ? { pic: fitPic(p.pic) } : {}), col, row, state: p.state in STATES ? p.state : 'on', files: list(p.files, 4, (x) => txt(x, 80)) ?? [], ...(clean(p.note ?? '', 56).trim() ? { note: clean(p.note, 56) } : {}), v: { ...START[kind], ...params(kind, p, notes) }, ...(ic ? { icon: ic } : {}) });
  }
  const tpl = map ? undefined : placeTemplate(raw.template, parts, notes);
  // A label may run into the next cell when that cell is empty. In a template, arrows pass right of
  // the left column's names, so those stay short.
  for (const p of parts) {
    const room = MECH_W - p.col * CW - 2;
    const max = tpl ? (p.col < COLS - 1 ? TPL_LABEL : LABEL) : p.col === COLS - 1 ? room : taken.has(`${p.col + 1},${p.row}`) ? LABEL : Math.min(room, LABEL + CW);
    if (p.label.length > max) {
      notes.push(`label "${p.label}" does not fit: at most ${max} characters there`);
      p.label = clean(p.label, max);
    }
  }
  if (parts.length < 2) throw new Error('fewer than 2 usable parts');
  const by = Object.fromEntries(parts.map((p) => [p.id, p]));
  const pair = (e) => Array.isArray(e) && e.length >= 2 && e.length <= 4 && by[e[0]] && by[e[1]] && e[0] !== e[1];
  // A map pipe may carry a third item, what goes along it (a word or two, drawn on the arrow), and a
  // fourth, one emoji for it.
  const pipes = tpl ? tpl.pipes : (Array.isArray(raw.pipes) ? raw.pipes : []).filter(pair).slice(0, 10).map(([a, b, w, e]) => {
    const word = typeof w === 'string' && w.trim() ? clean(w, 12) : '';
    const ic = emoji(e);
    return ic ? [a, b, word, ic] : word ? [a, b, word] : [a, b];
  });
  const beats = [];
  for (const b of Array.isArray(raw.beats) ? raw.beats : []) {
    if (!b || typeof b !== 'object' || beats.length >= MAX_BEATS) continue;
    const out = {};
    if (Number.isInteger(b.fact) && b.fact >= 0 && b.fact < facts.length) out.fact = b.fact;
    if (by[b.at]) out.at = b.at;
    else if (b.at !== undefined) notes.push(`a beat is at "${b.at}", which is not a part`);
    if (b.flow !== undefined && !pair(b.flow)) notes.push(`a beat flows ${JSON.stringify(b.flow)}, which does not join two parts`);
    if (pair(b.flow) && tpl && !pipes.some(([x, y]) => (x === b.flow[0] && y === b.flow[1]) || (x === b.flow[1] && y === b.flow[0]))) notes.push(`a beat flows ${b.flow[0]} → ${b.flow[1]}, which is not an arrow of the template ${tpl.name}`);
    else if (pair(b.flow)) {
      out.flow = [b.flow[0], b.flow[1]];
      if (!tpl && !pipes.some(([x, y]) => x === b.flow[0] && y === b.flow[1])) pipes.push(out.flow);
    }
    const set = {};
    for (const [id, ch] of Object.entries(b.set && typeof b.set === 'object' ? b.set : {})) {
      if (!by[id]) notes.push(`a beat sets "${id}", which is not a part`);
      if (!by[id] || !ch || typeof ch !== 'object') continue;
      const v = params(by[id].kind, ch, notes);
      if (ch.state in STATES) v.state = ch.state;
      if (Object.keys(v).length) set[id] = v;
    }
    if (Object.keys(set).length) out.set = set;
    const say = clean(b.say ?? '', SAY);
    if (say) out.say = say;
    if (Object.keys(out).length) beats.push(out);
  }
  if (!beats.length && !map) throw new Error('no usable beats');
  // The first part sets the scene (a game, a page, a person): it gets a picture, which the words alone do not give.
  // The model often leaves it out; then one is taken from a word of its name, or none when no word has one.
  // (nopics, 2026-12-09: without it the model chose a picture in 1 of 20 stories, and scores fell.)
  if (!map && parts[0] && !parts[0].pic) {
    const g = guessPic(parts[0].label, undefined, parts[0].icon);
    if (g && !(parts[0].kind === 'verdict' && (g === 'done' || g === 'fail'))) parts[0].pic = g;
  }
  // A compare row sets one thing side by side: a picture on one side only reads as a difference that is not there.
  // A part with no picture takes the picture of its row (the same role number), so both sides look alike.
  if (tpl?.name === 'compare') {
    const rowOf = (p) => String(p.role ?? '').slice(-1);
    for (const p of parts) if (!p.pic) {
      const mate = parts.find((q) => q !== p && q.pic && rowOf(q) === rowOf(p));
      if (mate) p.pic = mate.pic;
    }
  }
  const cartoon = map ? undefined : fitCartoon(raw.cartoon, parts, tpl, notes);
  const here = parts.find((p) => p.id === raw.here || p.label === raw.here)?.id;
  // Track names and the word that links them; a compare without them is before → after.
  const tn = list(raw.tracks?.names, 3, (x) => clean(String(x), 24));
  const tracks = tn?.length >= 2 ? { names: tn, link: clean(raw.tracks.link ?? '', 14) }
    : tpl?.name === 'compare' ? { names: ['before', 'after', 'third'], link: 'became' } : undefined;
  return { pics: true, ...(tracks ? { tracks } : {}), ...(tpl ? { template: tpl.name } : {}), show: raw.show === 'still' ? 'still' : 'motion', title: clean(raw.title ?? '', 56), point: clean(raw.point ?? '', 60), facts, parts, pipes, beats, notes, here, ...(cartoon ? { cartoon } : {}), ...(typeof raw.new === 'boolean' ? { isNew: raw.new } : {}) };
}

// Gives each part its template role and cell, drops what does not fit, and returns the template's arrows.
// A part with no role, or a role already taken, gets the first free role. An unknown template is a chain.
function placeTemplate(name, parts, notes) {
  if (!(name in TEMPLATES)) { if (name !== undefined) notes.push(`template "${name}" does not exist: drawn as a chain`); name = 'chain'; }
  const t = TEMPLATES[name], roles = t.roles, of = {};
  for (const p of parts) if (roles.includes(p.role) && !of[p.role]) of[p.role] = p;
  for (const p of parts) {
    if (of[p.role] === p) continue;
    const free = roles.find((r) => !of[r]);
    if (!free) { notes.push(`part "${p.id}" is not drawn: template ${name} has no free role`); p.drop = true; continue; }
    if (p.role !== undefined) notes.push(`part "${p.id}" has role "${p.role}", which is not free in template ${name}: it is ${free}`);
    of[free] = p;
    p.role = free;
  }
  // A packed group closes its gaps: the roles present move up to the first roles of the group.
  for (const g of t.pack ?? []) {
    const got = g.filter((r) => of[r]).map((r) => of[r]);
    g.forEach((r, i) => { if (got[i]) { of[r] = got[i]; got[i].role = r; } else delete of[r]; });
  }
  // The short or the long form: the cells depend on which roles are present.
  const cell = typeof t.cells === 'function' ? t.cells(new Set(Object.keys(of))) : t.cells;
  for (const [r, p] of Object.entries(of)) [p.col, p.row] = cell[r];
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].drop) parts.splice(i, 1);
  const pipes = [];
  for (const seq of t.seqs) {
    const ids = seq.filter((r) => of[r]).map((r) => of[r].id);
    for (let i = 1; i < ids.length; i++) if (ids[i] !== ids[i - 1] && !pipes.some(([a, b]) => a === ids[i - 1] && b === ids[i])) pipes.push([ids[i - 1], ids[i]]);
  }
  return { name, pipes };
}

// The cells of a line through corner points, each step along one axis, ending with its head.
const BIT = (dx, dy) => (dx > 0 ? 8 : dx < 0 ? 4 : dy > 0 ? 2 : 1);
function poly(pts) {
  pts = pts.filter((q, i) => !i || q[0] !== pts[i - 1][0] || q[1] !== pts[i - 1][1]);
  const out = [];
  let back = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    if (ax !== bx && ay !== by) return out;
    const dx = Math.sign(bx - ax), dy = Math.sign(by - ay), fwd = BIT(dx, dy);
    if (!i) back = BIT(-dx, -dy);
    for (let x = ax, y = ay; x !== bx || y !== by; x += dx, y += dy) {
      out.push([x, y, GLYPH[back | fwd] ?? '─']);
      back = BIT(-dx, -dy);
    }
  }
  const [x, y] = pts.at(-1), [px, py] = pts.at(-2) ?? [x - 1, y];
  out.push([x, y, x > px ? '▶' : x < px ? '◀' : y > py ? '▼' : '▲']);
  return out;
}
// The cells of a template's arrow. Right and down are straight. The rest run only where no drawing
// ever is: the left edge of a cell (x 0 or 32) and the name rows. Drawings reach x 29 to 31, so no
// arrow runs down between the columns. The templates keep the cells these arrows pass through empty.
// The cartoon: rows padded or cut to its size, colors checked; dropped when it writes words or is near empty.
// It goes in a free cell that no arrow passes through, bottom right first; with no such cell it is not drawn.
function fitCartoon(c, parts, tpl, notes) {
  if (!c || typeof c !== 'object' || !Array.isArray(c.rows)) return undefined;
  const rows = Array.from({ length: CART_H }, (_, y) => { const r = [...String(c.rows[y] ?? '').replace(/[\t\n]/g, ' ')].slice(0, CART_W); while (r.length < CART_W) r.push(' '); return r.join(''); });
  if (rows.some((r) => /[A-Za-z]{3,}|\d{2,}/.test(r))) { notes.push('the cartoon writes words: not drawn'); return undefined; }
  if (rows.join('').replace(/ /g, '').length < 20) return undefined;
  const colors = Array.from({ length: CART_H }, (_, y) => [...String(c.colors?.[y] ?? '')].slice(0, CART_W).map((k) => (k in CART_COLOR ? k : '.')).join('').padEnd(CART_W, '.'));
  const used = new Set(parts.map((p) => `${p.col},${p.row}`));
  const m = { template: tpl?.name, parts };
  const G = geo({ pics: true });
  const wires = new Set();
  for (const [a, b] of tpl?.pipes ?? []) {
    const A = parts.find((p) => p.id === a), B = parts.find((p) => p.id === b);
    if (A && B) for (const [x, y] of wire(m, A, B, G)) wires.add(`${Math.floor(x / G.CW)},${Math.floor(y / G.CH)}`);
  }
  // A free cell in the columns the parts use first, so the columns can stretch; else any free cell.
  const inUse = Math.max(...parts.map((p) => p.col)) + 1;
  for (const lim of [inUse, COLS]) for (let i = COLS * ROWS - 1; i >= 0; i--) {
    const col = i % COLS, row = (i / COLS) | 0, k = `${col},${row}`;
    if (col < lim && !used.has(k) && !wires.has(k)) return { rows, colors, col, row };
  }
  notes.push('no free cell for the cartoon: not drawn');
  return undefined;
}

function wire(m, a, b, G) {
  const def = () => path(a, b, a.label.length, b.label.length, G);
  if (!m.template) return def();
  const X = (p) => p.col * G.CW, Y = (p) => p.row * G.CH, R = (p) => X(p) + 3 + p.label.length;
  if ((a.row === b.row && b.col > a.col) || (a.col === b.col && b.row > a.row)) return def();
  if (a.col < b.col) return poly([[R(a), Y(a)], [X(b), Y(a)], [X(b), Y(b) > Y(a) ? Y(b) - 1 : Y(b) + 1]]);
  if (a.col > b.col && b.row < a.row) return poly([[X(a) - 2, Y(a)], [X(b), Y(a)], [X(b), Y(b) + 1]]);
  if (a.col > b.col && b.row > a.row) {
    // The cell beside the target is taken: come in along the free row above the target.
    if (m.parts.some((p) => p.col === a.col && p.row === b.row)) return poly([[X(a), Y(a) + 1], [X(a), Y(b) - 1], [X(b) + 1, Y(b) - 1]]);
    return poly([[X(a), Y(a) + 1], [X(a), Y(b)], [R(b), Y(b)]]);
  }
  if (a.col > b.col || a.col === 0) return def();
  return poly([[X(a) - 2, Y(a)], [X(a) - 12, Y(a)], [X(a) - 12, Y(b)], [X(b) - 2, Y(b)]]);
}

// The numbers written in a text: every run of digits (with one decimal point inside), as strings.
function numbersIn(text) {
  const out = new Set();
  let cur = '';
  for (const ch of text + ' ') {
    if (ch >= '0' && ch <= '9') cur += ch;
    else if (ch === '.' && cur && !cur.includes('.')) cur += ch;
    else { if (cur) out.add(String(Number(cur.endsWith('.') ? cur.slice(0, -1) : cur))); cur = ''; }
  }
  return out;
}
// A sieve shows a count only when the source has that number. The model makes such counts up
// (caught 0, passed 23 where the source says 2 of 25), so the code drops them, at the start and in every beat.
export function keepSourced(m, source) {
  const have = numbersIn(source);
  const ok = (id, name, n) => {
    if (have.has(String(Math.round(n * 100) / 100))) return true;
    m.notes.push(`${name} ${n} on "${id}" is not a number of the source: not drawn`);
    return false;
  };
  for (const p of m.parts) {
    if (p.kind !== 'sieve') continue;
    for (const name of ['caught', 'passed']) {
      if (p.v[name] !== undefined && !ok(p.id, name, p.v[name])) delete p.v[name];
      for (const b of m.beats) {
        const ch = b.set?.[p.id];
        if (ch?.[name] !== undefined && !ok(p.id, name, ch[name])) delete ch[name];
      }
    }
  }
  return m;
}

// What is wrong with a machine, in words the model can act on. done = the task is solved, so the
// picture must end in the fixed state. An empty list means nothing was found.
// Rows of a compare whose parts are not the same kind.
export function rowMismatch(m) {
  const rows = {};
  for (const p of m.parts) (rows[p.row] ??= []).push(p);
  return Object.entries(rows).filter(([, ps]) => ps.length > 1 && new Set(ps.map((p) => p.kind)).size > 1)
    .map(([row, ps]) => ({ row: Number(row), ids: ps.map((p) => p.id), kinds: ps.map((p) => p.kind) }));
}

export function checkMech(m, { done = true } = {}) {
  const out = [...m.notes];
  const shown = new Set(m.beats.map((b) => b.fact));
  m.facts.forEach((f, i) => { if (!shown.has(i)) out.push(`no beat shows fact ${i}: "${f}"`); });
  const acts = new Set(m.beats.flatMap((b) => [...(b.flow ?? []), ...Object.keys(b.set ?? {})]));
  for (const p of m.parts) if (!acts.has(p.id)) out.push(`part "${p.id}" never acts: no beat sets it or flows through it`);
  // A compare row sets one thing side by side: a different kind on the same row hides what differs.
  if (m.template === 'compare') for (const r of rowMismatch(m)) out.push(`row ${r.row + 1} compares ${r.ids.join(' and ')}, but they are ${r.kinds.join(' and ')}: on one row use the same kind, only the value differs`);
  if (done) {
    const v = Object.fromEntries(m.parts.map((p) => [p.id, { ...p.v }]));
    for (const b of m.beats) for (const [id, ch] of Object.entries(b.set ?? {})) Object.assign(v[id], ch);
    for (const p of m.parts) {
      if (p.kind === 'slot' && v[p.id].holders.length > 1) out.push(`slot "${p.id}" still holds two at the end, which draws as a clash; the fixed state has one holder`);
    }
  }
  return out;
}

// Where ZOOM only says WHAT again: its title is WHAT's, or most of its parts are WHAT's stops in other order.
const WORD = (x) => String(x).toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'its', 'are', 'was', 'not', 'you', 'your', 'this', 'that', 'then', 'gets', 'get']);
export function repeatsWhat(m, what) {
  if (!what) return [];
  const seen = new Set([what.title, ...what.stops].flatMap(WORD).filter((w) => !STOP_WORDS.has(w)));
  const same = (x) => { const w = WORD(x).filter((v) => !STOP_WORDS.has(v)); return w.length > 0 && w.every((v) => seen.has(v)); };
  const out = [];
  if (WORD(m.title).join(' ') === WORD(what.title).join(' ')) out.push(`the title "${m.title}" is the WHAT panel's title; name what this picture adds`);
  const rep = m.parts.filter((p) => same(p.label));
  if (m.parts.length && rep.length * 2 >= m.parts.length) out.push(`parts ${rep.map((p) => `"${p.label}"`).join(', ')} only repeat the WHAT panel's steps; show what happens inside them instead`);
  return out;
}

// The cells a pipe runs through, in order, ending with its head. Pipes leave from the label row.
function path(a, b, la, lb, G = OLD) {
  const { CW, CH } = G;
  const ax = a.col * CW, bx = b.col * CW, ay = a.row * CH, by = b.row * CH;
  const p = [];
  if (a.col === b.col) {
    const d = by > ay ? 1 : -1;
    for (let y = ay + d; (by - y) * d > 0; y += d) p.push([ax, y, (by - y - d) * d > 0 ? '│' : d > 0 ? '▼' : '▲']);
    return p;
  }
  const right = b.col > a.col;
  const from = right ? ax + 2 + la + 1 : ax - 2;
  const to = right ? bx - 2 : bx + 2 + lb + 1;
  const d = right ? 1 : -1;
  for (let x = from; (to - x) * d > 0; x += d) p.push([x, ay, '─']);
  if (ay === by) { p.push([to, ay, right ? '▶' : '◀']); return p; }
  // Another row: leave along the part's own free column, cross in the free row between the two
  // rows of parts, and come in from above or below. No pipe runs along a name it does not belong to.
  p.length = 0;
  // The free row just above the lower of the two parts.
  const gy = Math.max(ay, by) - 1;
  if (ay < by) {
    for (let y = ay + 1; y < gy; y++) p.push([ax, y, '│']);
    p.push([ax, gy, right ? '└' : '┘']);
    for (let x = ax + d; x !== bx; x += d) p.push([x, gy, '─']);
    p.push([bx, gy, '▼']);
  } else {
    p.push([ax, gy, right ? '┌' : '┐']);
    for (let x = ax + d; x !== bx; x += d) p.push([x, gy, '─']);
    p.push([bx, gy, right ? '┘' : '└']);
    for (let y = gy - 1; y > by + 1; y--) p.push([bx, y, '│']);
    p.push([bx, by + 1, '▲']);
  }
  return p
}
const MASK = { '│': 3, '─': 12, '┘': 5, '┐': 6, '└': 9, '┌': 10, '┤': 7, '├': 11, '┴': 13, '┬': 14, '┼': 15 };
const GLYPH = Object.fromEntries(Object.entries(MASK).map(([g, m]) => [m, g]));

const UP = ' ▁▂▃▄▅▆▇█';
const SPIN = '|/─\\';
const short = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : String(Math.round(n * 10) / 10));
// A part outside the current beat is drawn grey and still: c === 'dim'.
// Each part's name has the color of its role, so the eye sorts the parts before reading:
// blue = a thing or an amount, cyan = work that moves, magenta = a check or a choice.
// Red and green stay for bad and good, yellow for where to look.
const ROLE = { number: 'blue', tags: 'blue', bars: 'blue', thing: 'blue', verdict: 'magenta', box: 'blue', tank: 'blue', meter: 'blue', slot: 'blue', belt: 'cyan', gears: 'cyan', split: 'cyan', clutch: 'cyan', gate: 'magenta', sieve: 'magenta', switch: 'magenta', scale: 'magenta' };
const hi = (c, k = '') => (c === 'dim' ? 'dim' : `bold ${k || c}`.trim());
const or = (c, k) => (c === 'dim' ? 'dim' : c || k);

// One drawing per kind. x, y = top left of a 16 x 4 area; f = frame number (0 = stand still);
// c = the part's color; old = its values before the change, drawn as a grey trace.
const DRAW = {
  // The one number that matters, in big letters; plain bold when it is too wide for the cell.
  number(cv, x, y, v, f, c) {
    const s = short(v.value);
    const col = c === 'dim' ? 'dim' : `bold ${c || 'yellow'}`;
    if (bigWidth(s) <= 18) {
      big(cv, x, y, s, col);
      cv.put(x, y + 3, v.unit, hi(c));
    } else cv.put(x, y + 1, `${s} ${v.unit}`, col);
  },
  // A big ✓ or ✗ on a solid block; a yellow ? while not decided.
  verdict(cv, x, y, v, f, c) {
    if (c === 'dim') cv.put(x, y + 1, `[${v.ok === undefined ? '?' : v.ok ? '✓' : '✗'}]`, 'dim');
    else if (v.ok === undefined) { cv.fill(x, y, 5, 3, 'on-yellow'); cv.put(x + 2, y + 1, '?', 'bold black on-yellow'); }
    else stamp(cv, x, y, v.ok);
    cv.put(x + 6, y + 1, v.text, c === 'dim' ? 'dim' : v.ok === false ? 'bold red' : v.ok ? 'bold green' : 'bold');
  },
  tags(cv, x, y, v, f, c) {
    v.names.forEach((n, i) => (c === 'dim' ? cv.put(x, y + i, ` ${n} `, 'dim') : chip(cv, x, y + i, n, ['cyan', 'magenta', 'blue'][i])));
  },
  bars(cv, x, y, v, f, c) {
    const max = Math.max(...v.values, 1e-9);
    v.values.forEach((n, i) => {
      const w = Math.round(cl(n / max) * 6);
      cv.put(x, y + i, (v.names[i] ?? '').padEnd(7), c === 'dim' ? 'dim' : 'bold');
      cv.put(x + 8, y + i, '█'.repeat(w) + '░'.repeat(6 - w), c === 'dim' ? 'dim' : `bold ${['cyan', 'magenta', 'blue'][i]}`);
      cv.put(x + 15, y + i, short(n), hi(c));
    });
  },
  thing(cv, x, y, v, f, c) {
    // The 3 x 3 box sign of v.icon read as a blank frame (NJJ-126). The color picture beside the part, picked
    // from v.icon by guessPic, shows the thing; here only its text.
    cv.put(x, y + 1, v.text, hi(c));
  },
  box(cv, x, y, v, f, c) {
    if (!v.text) return;
    const w = v.text.length + 2;
    cv.put(x, y, '┌' + '─'.repeat(w) + '┐', or(c, 'blue'));
    cv.put(x, y + 1, '│' + ' '.repeat(w) + '│', or(c, 'blue'));
    cv.put(x + 2, y + 1, v.text, hi(c));
    cv.put(x, y + 2, '└' + '─'.repeat(w) + '┘', or(c, 'blue'));
  },
  tank(cv, x, y, v, f, c, old) {
    const e = Math.round(cl(v.level) * 24);
    for (let i = 0; i < 3; i++) {
      cv.put(x, y + i, '│       │', 'dim');
      const h = cl(e - 8 * (2 - i), 0, 8);
      if (h) cv.put(x + 1, y + i, UP[h].repeat(7), or(c, 'blue'));
    }
    cv.put(x, y + 3, '└───────┘', 'dim');
    cv.put(x + 10, y + 1, v.text, hi(c, c || ''));
    // The old level as a grey mark on the side: how full it was before.
    if (old && Math.abs(old.level - v.level) > 0.04) cv.put(x + 8, y + 2 - cl(Math.round(old.level * 3) - 1, 0, 2), '◂', 'dim');
  },
  belt(cv, x, y, v, f, c, old) {
    const n = Math.round(v.n);
    const off = v.moving ? Math.floor(f / 4) : 0;
    cv.put(x, y, v.text, or(c, ''));
    for (let i = 0; i < n; i++) cv.put(x + ((i * 2 + off) % 16), y + 1, '▣', or(c, 'cyan'));
    cv.put(x, y + 2, '◎' + (off % 2 ? '━═' : '═━').repeat(7) + '◎', 'dim');
    cv.put(x, y + 3, `${n} ${v.moving ? 'moving' : 'stopped'}`, v.moving ? or(c, '') : or(c, 'red'));
    if (old && Math.round(old.n) !== n) cv.put(x + 11, y + 3, `was ${Math.round(old.n)}`, 'dim');
  },
  gate(cv, x, y, v, f, c) {
    const w = Math.round(v.waiting);
    cv.put(x, y, v.text, or(c, ''));
    cv.put(x, y + 2, '─'.repeat(8) + '┴' + '─'.repeat(7), 'dim');
    if (v.open) {
      cv.put(x + 9, y + 1, '╱', or(c, 'green'));
      for (let i = 0; i < 3; i++) { const at = (i * 5 + Math.floor(f / 3)) % 16; if (at !== 9) cv.put(x + at, y + 1, '●', or(c, 'green')); }
      cv.put(x, y + 3, 'open', hi(c, 'green'));
    } else {
      cv.put(x + 8, y + 1, '█', hi(c, 'red'));
      cv.put(x + 8 - w, y + 1, '●'.repeat(w), or(c, 'red'));
      cv.put(x, y + 3, w ? `shut, ${w} wait` : 'shut', hi(c, 'red'));
    }
  },
  gears(cv, x, y, v, f, c) {
    const turn = v.speed > 0 ? Math.floor((f * v.speed) / 4) : 0;
    const col = v.speed > 0 ? or(c, 'cyan') : 'dim';
    for (let i = 0; i < 2; i++) {
      const even = (turn + i) % 2 === 0;
      cv.put(x + i * 5, y, even ? '╭─┴─╮' : '╭┴─┴╮', col);
      cv.put(x + i * 5, y + 1, `┤ ${SPIN[(((i ? -turn : turn) % 4) + 4) % 4]} ├`, col);
      cv.put(x + i * 5, y + 2, even ? '╰─┬─╯' : '╰┬─┬╯', col);
    }
    cv.put(x + 11, y + 1, v.speed > 0 ? (v.speed > 1.3 ? 'fast' : 'turns') : 'stop', v.speed > 0 ? or(c, '') : or(c, 'red'));
    cv.put(x, y + 3, v.text, hi(c));
  },
  split(cv, x, y, v, f, c) {
    const sum = v.shares.reduce((a, b) => a + b, 0) || 1;
    // The token goes down the lanes in turn, each lane as often as its share.
    let pick = ((f / 8) | 0) * 0.618 % 1, lane = f ? 0 : -1;
    if (f) v.shares.forEach((s, i) => { if (pick >= 0) { lane = i; pick -= s / sum; } });
    v.shares.forEach((s, i) => {
      const fork = v.shares.length === 1 ? '─' : i === 0 ? '┬' : i === v.shares.length - 1 ? '└' : '├';
      cv.put(x, y + i, fork, 'dim');
      cv.put(x + 1, y + i, i === lane ? '●' : '▶', i === lane ? 'bold yellow' : 'dim');
      cv.put(x + 3, y + i, `${Math.round((s / sum) * 100)}% ${v.names[i] ?? ''}`.slice(0, 13), or(c, ''));
    });
  },
  meter(cv, x, y, v, f, c, old) {
    const max = Math.max(v.max, v.value, old?.value ?? 0, 1e-9);
    const n = Math.round(cl(v.value / max) * 16);
    const o = old ? Math.round(cl(old.value / max) * 16) : n;
    cv.put(x, y, `${short(max >= 20 ? Math.round(v.value) : v.value)} ${v.unit}`, hi(c));
    cv.put(x, y + 1, '█'.repeat(n), or(c, 'cyan'));
    if (o > n) cv.put(x + n, y + 1, '░'.repeat(o - n), 'dim');
    cv.put(x, y + 2, '├───┼───┼───┼──┤', 'dim');
    cv.put(x, y + 3, '0', 'dim');
    cv.put(x + 16 - short(max).length, y + 3, short(max), 'dim');
    if (old && o !== n) cv.put(x + 3, y + 3, `was ${short(old.value)}`, 'dim');
  },
  slot(cv, x, y, v, f, c) {
    const [a, b] = v.holders;
    const clash = v.holders.length > 1;
    const col = clash ? hi(c, 'red') : a ? or(c, 'green') : 'dim';
    cv.put(x + 3, y, '┌───────┐', col);
    cv.put(x + 3, y + 1, '│       │', col);
    cv.put(x + 3, y + 2, '└───────┘', col);
    if (clash) {
      const in_ = Math.floor(f / 6) % 2;
      cv.put(x + 4, y + 1, in_ ? a.padEnd(7) : b.padStart(7), col);
      cv.put(x, y + 1, a.slice(0, 2) + '▶', or(c, 'red'));
      cv.put(x + 13, y + 1, '◀' + b.slice(0, 2), or(c, 'red'));
      cv.put(x + 3, y + 3, 'two at once', hi(c, 'red'));
    } else if (a) {
      cv.put(x + 4 + Math.floor((7 - a.length) / 2), y + 1, a, hi(c, 'green'));
      cv.put(x + 3, y + 3, 'one holder', or(c, 'green'));
    } else cv.put(x + 5, y + 1, 'free', 'dim');
  },
  // A track that forks. The picked way is a green track; the other ends in a red stop. A token runs
  // along the main track into the picked way.
  switch(cv, x, y, v, f, c) {
    const pick = v.pick ? 'ab'.indexOf(v.pick) : -1;
    cv.put(x, y + 1, '━━━━━◆', or(c, 'magenta'));
    for (let i = 0; i < 2; i++) {
      const row = y + i * 2, took = pick === i, shut = pick >= 0 && !took;
      cv.put(x + 6, row, i ? '╲' : '╱', took ? hi(c, 'green') : 'dim');
      cv.put(x + 7, row, took ? '━' : shut ? '⊣' : '─', took ? hi(c, 'green') : shut ? or(c, 'red') : 'dim');
      cv.put(x + 8, row, v.ways[i] ?? '', took ? hi(c, 'green') : 'dim');
    }
    if (f && pick >= 0) {
      const k = Math.floor(f / 2) % 9;
      if (k < 6) cv.put(x + k, y + 1, '●', 'bold yellow');
      else cv.put(x + 6, y + pick * 2, '●', 'bold yellow');
    }
  },
  // Items fall onto a mesh. A strict check is a fine mesh: it catches more.
  sieve(cv, x, y, v, f, c, old) {
    for (let i = 0; i < 7; i++) cv.put(x + 1 + i * 2, y, f && (Math.floor(f / 3) + i) % 2 ? ' ' : '▼', or(c, ''));
    const gap = 1 + Math.round((1 - v.strict) * 3);
    let mesh = '';
    for (let i = 0; i < 14; i++) mesh += i % gap === 0 ? '╥' : ' ';
    cv.put(x, y + 1, '┌' + mesh + '┐', or(c, 'magenta'));
    if (v.caught !== undefined) cv.put(x, y + 2, `caught ${short(v.caught)}`, hi(c, 'red'));
    if (v.passed !== undefined) cv.put(x, y + 3, `passed ${short(v.passed)}`, or(c, 'green'));
    if (old?.caught !== undefined && v.caught !== undefined && Math.round(old.caught) !== Math.round(v.caught)) cv.put(x + 11, y + 2, `was ${short(old.caught)}`, 'dim');
  },
  // A beam on a pivot. It tips down to the heavier side; that side's name is bold.
  scale(cv, x, y, v, f, c) {
    const s = v.wins === 'left' ? -1 : v.wins === 'right' ? 1 : 0;
    const col = or(c, 'magenta');
    if (s === 0) {
      cv.put(x, y + 1, '━━━━━━━┳━━━━━━━', col);
      cv.put(x + 7, y + 2, '▲', 'dim');
      cv.put(x, y, v.left, col);
      cv.put(x + 15 - v.right.length, y + 3, v.right, col);
    } else if (s < 0) {
      cv.put(x + 7, y + 1, '╱▔▔▔▔▔▔▔', col);
      cv.put(x, y + 2, '▁▁▁▁▁▁▁▲', col);
      cv.put(x, y + 3, '✓ ' + v.left, hi(c));
      cv.put(x + 15 - v.right.length, y, v.right, 'dim');
    } else {
      cv.put(x, y + 1, '▔▔▔▔▔▔▔╲', col);
      cv.put(x + 7, y + 2, '▲▁▁▁▁▁▁▁', col);
      cv.put(x, y, v.left, 'dim');
      cv.put(x + 13 - v.right.length, y + 3, '✓ ' + v.right, hi(c));
    }
  },
  // One drive shaft over up to 3 wheels. Only the engaged wheel turns.
  clutch(cv, x, y, v, f, c) {
    const n = Math.max(2, v.names.length);
    const on = v.on === '' ? -1 : +v.on;
    cv.put(x, y, f && on >= 0 ? (Math.floor(f / 3) % 2 ? '━═' : '═━').repeat(8) : '━'.repeat(16), on >= 0 ? or(c, 'cyan') : 'dim');
    for (let i = 0; i < n; i++) {
      const wx = x + i * 6, go = i === on;
      cv.put(wx + 2, y + 1, go ? '┃' : '╎', go ? hi(c, 'cyan') : 'dim');
      cv.put(wx + 1, y + 2, go ? `(${SPIN[Math.floor(f / 3) % 4]})` : '( )', go ? hi(c, 'cyan') : 'dim');
      cv.put(wx, y + 3, v.names[i] ?? '', go ? hi(c) : 'dim');
    }
  },
};

export const mechFrames = (m) => BEAT * m.beats.length;

// Draws one frame of a machine, t in 0..1. Beats share the first 88% of the time.
// Staging, as in a comic: one beat is one panel. Only the parts of the current beat are in color
// and move; the rest is grey and still. A beat has three phases: the corners mark where to look,
// the action happens, the result holds. After the last beat every part shows its end state next
// to a grey trace of how it started.
const DASH = { '─': '┄', '│': '┆' };
// The flows' colors: fixed, so they read on light and dark themes, and white text reads on them. Not red, green
// or yellow: those mean bad, good and look here.
const FLOWS = [33, 172]; // two colors only: neighbour flows differ, the picture stays calm
const TRACK_BG = 'on-@memoryBackgroundColor'; // a theme key: a soft blue-grey, not WHAT's grey

function wrapWords(text, n) {
  const out = [];
  let line = '';
  for (const w of text.split(/\s+/)) {
    if (line && (line + ' ' + w).length > n) { out.push(line); line = w; } else line = line ? line + ' ' + w : w;
  }
  if (line) out.push(line);
  return out.map((l) => (l.length > n ? l.slice(0, n - 1) + '…' : l));
}

export function mechScene(cv, t, m) {
  const B = m.beats.length;
  const f = Math.round(t * mechFrames(m));
  const u = Math.min(0.9999, ph(t, 0, 0.88)) * B;
  const end = t >= 0.88;
  const cur = end ? B : Math.floor(u);
  const q = u - Math.floor(u);
  const G = geo(m);
  // Flow hint 1: each part gets its step number, in the order the story visits it, before its name.
  const order = [];
  for (const b of m.beats) for (const id of [b.at, ...(b.flow ?? []), ...Object.keys(b.set ?? {})]) if (id && !order.includes(id)) order.push(id);
  for (const p of m.parts) if (!order.includes(p.id)) order.push(p.id);
  // A compare has no order: the parts on one row share one number, so the rows read as pairs.
  // Steps placed in reading order by ZOOM v2 (zoom2.js) are numbered in that order, which is the order of their arrows.
  const step = m.template === 'compare'
    ? Object.fromEntries(m.parts.map((p) => [p.id, p.row + 1]))
    : m.readOrder ? Object.fromEntries(m.parts.map((p, i) => [p.id, i + 1]))
    : Object.fromEntries(order.map((id, i) => [id, i + 1]));
  const parts = m.pics ? m.parts.map((p) => ({ ...p, label: `${step[p.id]} ${p.label}` })) : m.parts;
  m = { ...m, parts };
  const part = Object.fromEntries(parts.map((p) => [p.id, p]));
  // Flow hint 2: an arrow the story has gone along is solid and colored; one it has not reached yet is dashed.
  const went = new Set();
  const state = Object.fromEntries(m.parts.map((p) => [p.id, p.state]));
  const val = Object.fromEntries(m.parts.map((p) => [p.id, { ...p.v }]));
  const old = {};
  const act = new Set();
  const mark = {};
  let say = '', focus, dot, flowNow;
  const show = (id) => state[id] === 'hide' && (state[id] = 'on');
  m.beats.forEach((b, i) => {
    if (i > cur) return;
    const now = i === cur;
    // Look first (0 to 0.25), then act (0.25 to 0.7), then hold.
    const k = now ? ez(ph(q, 0.25, 0.7)) : 1;
    // The picture builds up: a part that has acted keeps its color. A beat change only lights the new parts,
    // and nothing goes grey at once (that was a flash of 100 to 350 cells in one tick). The yellow corners and
    // the solid name still mark the part of the current beat.
    for (const id of [b.at, ...(b.flow ?? []), ...Object.keys(b.set ?? {})]) if (id) act.add(id);
    if (now) {
      focus = b.at;
      for (const id of Object.keys(b.set ?? {})) old[id] = { ...val[id] };
    }
    if (b.at) show(b.at);
    if (b.flow) {
      if (!now || q >= 0.25) { went.add(b.flow.join('>')); went.add([...b.flow].reverse().join('>')); }
      show(b.flow[0]);
      if (!now || q >= 0.25) show(b.flow[1]);
      if (now) { flowNow = b.flow.join('>'); if (q >= 0.25 && q < 0.7 && !b.set) dot = [b.flow, ph(q, 0.25, 0.7)]; else if (q >= 0.25 && q < 0.5) dot = [b.flow, ph(q, 0.25, 0.5)]; }
    }
    // With a flow, the token arrives first and the change follows it.
    const ks = now && b.flow ? ez(ph(q, 0.5, 0.8)) : k;
    for (const [id, ch] of Object.entries(b.set ?? {})) {
      if (ks > 0) show(id);
      for (const [name, to] of Object.entries(ch)) {
        if (name === 'state') { if (ks >= 0.5) { if (now && to !== state[id]) mark[id] = to; state[id] = to; } }
        else if (typeof to === 'number') val[id][name] = lerp(val[id][name] ?? to, to, ks);
        else if (ks >= 0.5) val[id][name] = to;
      }
    }
    if (b.say) say = b.say;
  });
  if (end) for (const p of m.parts) old[p.id] = p.v;
  // Flows: the arrows split into chains (follow each arrow on to the next unused one from its end), and each
  // chain has its own color, on its arrows and on its parts' step numbers, so two flows never read as one.
  const flowOf = {};
  let nFlows = 0;
  for (const [a0, b0] of m.pipes) {
    if (flowOf[`${a0}>${b0}`] !== undefined) continue;
    const k = nFlows++;
    let next = [a0, b0];
    while (next) {
      flowOf[next.join('>')] = k;
      const to = next[1];
      next = m.pipes.find(([a, b]) => a === to && flowOf[`${a}>${b}`] === undefined);
    }
  }
  const flowColor = (k) => `x${FLOWS[k % FLOWS.length]}`;
  const partFlow = {};
  for (const [a, b] of m.pipes) { const k = flowOf[`${a}>${b}`]; partFlow[b] ??= k; partFlow[a] ??= k; }
  // Progress inside a flow: done arrows are solid, the current one bold, the ones not reached yet dashed and faint.
  const RANK = { future: 0, went: 1, now: 2 };
  const lines = new Map();
  for (const [a, b] of m.pipes) {
    if (state[a] === 'hide' || state[b] === 'hide') continue;
    const st = flowNow === `${a}>${b}` || flowNow === `${b}>${a}` ? 'now' : end || went.has(`${a}>${b}`) ? 'went' : 'future';
    const c = m.pics ? flowColor(flowOf[`${a}>${b}`]) : st === 'now' ? 'cyan' : 'dim';
    for (const [x, y, ch] of wire(m, part[a], part[b], G)) {
      const key = `${x},${y}`, o = lines.get(key), mk = MASK[ch];
      const win = !o || RANK[st] > RANK[o.st];
      if (!o) lines.set(key, { x, y, ch, c, st });
      else if (mk && MASK[o.ch]) lines.set(key, { x, y, ch: GLYPH[mk | MASK[o.ch]] ?? ch, c: win ? c : o.c, st: win ? st : o.st });
      else if (!mk) lines.set(key, { x, y, ch, c: win ? c : o.c, st: win ? st : o.st });
    }
  }
  // Tracks: columns whose arrows never cross into another column. A ┊ line parts them.
  const cols = new Set(m.parts.map((p) => p.col));
  const tracks = m.pics && m.template && cols.size > 1
    && !m.pipes.some(([a, b]) => part[a] && part[b] && part[a].col !== part[b].col);
  if (tracks) for (const c of cols) if (c > 0) for (let y = 0; y < MECH_H - 1; y++) cv.put(c * G.CW - 1, y, '┊', 'dim');
  const header = tracks && m.tracks;
  for (const { x, y, ch, c, st } of lines.values()) {
    if (!m.pics) { cv.put(x, y, ch, c); continue; }
    cv.put(x, y, st === 'future' ? DASH[ch] ?? ch : ch, st === 'now' ? `bold ${c}` : st === 'future' ? `dim ${c}` : c);
  }
  // The cartoon: the thing this task works on, drawn in its free cell, still.
  if (m.cartoon) {
    const { rows, colors, col, row } = m.cartoon;
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ' ') cv.put(col * G.CW + 1 + i, row * G.CH + j, ch, `bold ${CART_COLOR[colors[j][i]] ?? 'white'}`); }));
  }
  for (const p of parts) {
    const s = STATES[state[p.id]];
    if (!s) continue;
    const on = end || act.has(p.id);
    const x = p.col * G.CW, y = p.row * G.CH;
    // The part's color picture, grey outside its beat; its drawing stands to the right of it. Most parts have
    // none: a picture is drawn only when the model said it adds something; then the drawing starts at the left.
    const dx = m.pics && p.pic ? PIC_W + 3 : 2;
    if (m.pics && p.pic) pic(cv, x + 2, y + 1, p.pic, { dim: !on, label: p.label, color: ROLE[p.kind] });
    // Figures are drawn still: no spinning gears or running belts. The only motion is the token
    // on its way and a value that changes, once, in the current beat. Too much motion loses the eye.
    DRAW[p.kind](cv, x + dx, y + 1, val[p.id], 0, on ? s[1] : 'dim', old[p.id]);
    // The part's note: what happens there, in plain words, on the two free rows under its drawing.
    if (m.pics && p.note) wrapWords(p.note, G.CW - dx - 2).slice(0, 2).forEach((l, i) => cv.put(x + dx, y + 5 + i, l, on ? '' : 'dim'));
    // Names are bold; the part to look at now, and a part that ends ok or bad, sit on a solid color.
    const solid = p.id === focus && !end ? 'yellow' : end && state[p.id] === 'ok' ? 'green' : end && state[p.id] === 'bad' ? 'red' : '';
    cv.put(x, y, `${s[0]} ${p.label}`, !on ? 'dim' : solid ? `bold black on-${solid}` : `bold ${s[1] || ROLE[p.kind] || ''}`.trim());
    if (m.pics) cv.put(x + 2, y, String(step[p.id]), on ? `bold x255 on-${flowColor(partFlow[p.id] ?? 0)}` : 'dim');
    if (p.id === focus && !end) {
      // Panel corners: where to look now. They stand still; they do not blink.
      const r = m.pics ? G.CW - 1 : 18, d = m.pics ? 6 : 4;
      cv.put(x + 1, y + 1, '┏', 'bold yellow'); cv.put(x + r, y + 1, '┓', 'bold yellow');
      cv.put(x + 1, y + d, '┗', 'bold yellow'); cv.put(x + r, y + d, '┛', 'bold yellow');
    }
    // A state that just changed gets a mark beside its name, as a comic would draw it.
    if (mark[p.id] === 'bad') cv.put(x + 3 + p.label.length, y, '!!', 'bold red');
    if (mark[p.id] === 'ok') cv.put(x + 3 + p.label.length, y, '✦', 'bold green');
  }
  if (dot) {
    const [[a, b], k] = dot;
    // A flow against its arrow (an answer going back up) runs the token backwards along it.
    const back = !m.pipes.some(([x, y]) => x === a && y === b) && m.pipes.some(([x, y]) => x === b && y === a);
    const p = back ? wire(m, part[b], part[a], G).reverse() : wire(m, part[a], part[b], G);
    const at = Math.min(p.length - 1, Math.floor(k * p.length));
    // The token leaves a short bright trail: speed lines.
    for (let i = Math.max(0, at - 3); i < at; i++) cv.put(p[i][0], p[i][1], MASK[p[i][2]] === 12 ? '━' : p[i][2], 'bold yellow');
    if (p.length) cv.put(p[at][0], p[at][1], '●', 'bold yellow');
  }
  // The caption stands whole and still. The row of dots shows which panel of the story this is.
  if (say && !end) cv.put(1, MECH_H - 1, say, 'bold');
  const dots = m.beats.map((_, i) => (i < cur ? '●' : i === cur ? '◉' : '○')).join(' ');
  cv.put(MECH_W - dots.length - 1, MECH_H - 1, dots, 'dim');
  // Every second track has a slight background of the theme's own (the soft blue-grey of memory notes),
  // so the tracks read as separate panels on a light or a dark theme.
  if (header) {
    const cs = [...cols].sort((a, b) => a - b);
    cs.forEach((c, i) => {
      if (i % 2 === 0) return;
      const x0 = c * G.CW, x1 = Math.min(cv.w, cs[i + 1] !== undefined ? cs[i + 1] * G.CW - 1 : cv.w);
      for (let y = 0; y < Math.min(cv.h, MECH_H - 1); y++) for (let x = x0; x < x1; x++) {
        const [ch, st = ''] = cv.g[y][x];
        if (!/on-/.test(st)) cv.g[y][x] = [ch, `${st} ${TRACK_BG}`.trim()];
      }
    });
  }
  // Tracks get a header row: each column's name on its flow's color, and the word that links it to the next
  // column on the line between them ("BEFORE ┊ became ▶ AFTER"), so the reader sees how the stories relate.
  if (header) {
    const keep = cv.h >= MECH_H ? MECH_H - 1 : cv.h; // the caption row stays where it is
    for (let y = keep - 1; y > 0; y--) cv.g[y] = cv.g[y - 1];
    cv.g[0] = Array.from({ length: cv.w }, () => [' ', '']);
    // The link sits centered on the line between two tracks, on its own grey chip with an arrow, so it reads as
    // the relation between them, not as part of a name. Each name fits in the room left beside the links.
    const cs = [...cols].sort((a, b) => a - b);
    const links = cs.map((c, i) => {
      if (!i) return undefined;
      const text = ` ${m.tracks.link || 'then'} ━▶ `;
      return { x: Math.max(0, c * G.CW - 1 - Math.floor(text.length / 2)), text };
    });
    cs.forEach((c, i) => {
      const name = m.tracks.names[i];
      if (!name) return;
      const first = parts.filter((p) => p.col === c).sort((a, b) => a.row - b.row)[0];
      const from = links[i] ? links[i].x + links[i].text.length + 1 : c * G.CW;
      const to = links[i + 1] ? links[i + 1].x - 1 : cv.w;
      const room = to - from - 2;
      if (room >= 3) cv.put(from, 0, ` ${clean(name.toUpperCase(), room)} `, 'bold'); // plain bold: the flows already carry the colors
    });
    for (const l of links) if (l) cv.put(l.x, 0, l.text, 'bold x255 on-x240');
  }
}
