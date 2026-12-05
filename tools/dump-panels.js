#!/usr/bin/env node
// Writes ANSI frames of the three real panels (WHAT, ZOOM, NOW) as JSON on stdout, for one sample task.
// The pictures are drawn by the mod's own renderers (product.js, mech.js, flows.js) from hand-written
// model replies, so no model call is made. tools/make-media.py turns the frames into GIFs.
// Usage: node tools/dump-panels.js | python3 tools/make-media.py docs/media
import { Canvas } from '../mod/hooks/canvas.js';
import { fitProductFlow, productFrames, productScene, PROD_H, PROD_W } from '../mod/hooks/product.js';
import { fitMech, mechFrames, mechScene, MECH_H, MECH_W } from '../mod/hooks/mech.js';
import { nowCanvas } from '../mod/hooks/flows.js';

const TASK = 'create tic tac toe';

// ---- WHAT: the game as its player sees it, and one use of it (a flow moving through the picture) ----
const what = fitProductFlow(JSON.stringify({
  title: 'Tic tac toe',
  rows: [
    '          🎮 TIC  TAC  TOE',
    '',
    '     👤 You: X        🤖 Computer: O',
    '',
    '            ┌───┬───┬───┐',
    '            │ X │ O │   │',
    '            ├───┼───┼───┤',
    '            │   │ X │   │',
    '            ├───┼───┼───┤',
    '            │   │ O │ X │',
    '            └───┴───┴───┘',
    '',
    '      Your turn          🏆 X wins!',
  ],
  path: [
    { at: 'Your turn', sign: '👆', say: 'you pick a free square' },
    { at: 'Computer: O', sign: '🤖', say: 'the computer answers with O' },
    { at: 'X wins!', sign: '🏆', say: 'three in a row ends the game' },
  ],
  paint: [
    { at: 'X', color: 'cyan' },
    { at: 'You', color: 'cyan' },
    { at: 'O', color: 'magenta' },
    { at: 'Computer', color: 'magenta' },
    { at: 'X wins!', color: 'green' },
  ],
}));

// ---- ZOOM: inside the part the task changes (the win check), as a small machine ----
const zoom = fitMech(JSON.stringify({
  show: 'motion',
  title: 'Win check',
  point: 'Every move runs the same 8 lines.',
  facts: ['Each move is checked at once', 'Eight lines can win', 'A full board is a draw'],
  parts: [
    { id: 'move', kind: 'thing', label: 'Player move', col: 0, row: 0, icon: 'game', text: 'a click', pic: 'person' },
    { id: 'board', kind: 'thing', label: 'Board', col: 1, row: 0, icon: 'board', text: '9 squares' },
    { id: 'lines', kind: 'number', label: 'Lines to check', col: 0, row: 1, value: 8, unit: 'lines', pic: 'gear' },
    { id: 'check', kind: 'gate', label: 'Three in a row?', col: 1, row: 1, open: false, waiting: 0 },
    { id: 'result', kind: 'verdict', label: 'Result', col: 0, row: 2, ok: false, text: 'playing', pic: 'done' },
    { id: 'turn', kind: 'switch', label: 'Next turn', col: 1, row: 2, ways: ['you', 'computer'] },
  ],
  pipes: [['move', 'board'], ['board', 'lines'], ['lines', 'check'], ['check', 'result'], ['check', 'turn']],
  beats: [
    { fact: 0, at: 'move', flow: ['move', 'board'], say: 'a move lands' },
    { fact: 1, at: 'lines', flow: ['board', 'lines'], say: 'check all 8 lines' },
    { fact: 1, at: 'check', flow: ['lines', 'check'], set: { check: { open: false } }, say: 'no line is full' },
    { fact: 1, at: 'turn', flow: ['check', 'turn'], set: { turn: { pick: 1 } }, say: 'computer plays' },
    { fact: 2, at: 'check', set: { check: { open: true } }, say: 'three X in a row' },
    { fact: 2, at: 'result', flow: ['check', 'result'], set: { result: { ok: true, text: 'X wins', state: 'ok' } }, say: 'X wins' },
  ],
}));

// ---- NOW: the session log in plain words, newest on top; it grows one step at a time ----
const steps = [
  { at: 12, text: 'create tic tac toe', ask: true },
  { at: 14, family: 1, line: 'game page: ○ look → ■ make page → ▶ run' },
  { at: 20, family: 1, line: 'win check: ■ make → ▶ test ✗ → ■ fix → ▶ test ✓' },
  { at: 27, family: 1, line: 'computer player: ■ make → ▶ play ✓' },
];
const batchAt = (n) => ({
  asks: steps.filter((s) => s.ask).map((s) => ({ at: s.at, text: s.text })),
  lines: steps.slice(0, n + 1).filter((s) => s.family).map((s) => [s.family, s.line, s.at]),
  last: steps[n].at,
});

const lines = (cv, color) => cv.lines(color);
const out = {};

// WHAT: every 2nd tick, so the GIF is smaller and plays at the mod's pace (50 ms a tick, 2 ticks a frame).
{
  const frames = [];
  const n = productFrames(what);
  for (let f = 0; f <= n; f += 2) { const cv = new Canvas(PROD_W, PROD_H); productScene(cv, f, what); frames.push(lines(cv, true)); }
  out.what = { title: `WHAT · ${TASK}`, ms: 100, hold: 2500, frames };
}
// ZOOM: the machine plays its beats once.
{
  const frames = [];
  const n = mechFrames(zoom);
  const total = Math.round(n / 0.88);
  for (let f = 0; f <= total; f += 2) { const cv = new Canvas(MECH_W, MECH_H); mechScene(cv, Math.min(1, f / total), zoom); frames.push(lines(cv, true)); }
  out.zoom = { title: `ZOOM · ${TASK}`, ms: 100, hold: 2500, frames };
}
// NOW: one frame per step, a second each.
{
  const frames = steps.slice(1).map((_, i) => lines(nowCanvas(62, batchAt(i + 1)), true));
  out.now = { title: `NOW · ${TASK}`, ms: 1000, hold: 2500, frames };
}
process.stdout.write(JSON.stringify(out));
