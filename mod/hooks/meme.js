// A picture built from a known meme scene: the scene carries the relation (one thing chosen over
// another, a plan that fails at the last step, ...), each slot is one emoji and a short label.
// Text cells only (Apple Terminal): emoji are 2 cells wide, labels a few words.
import { clean } from './slots.js';
import { isWide } from './canvas.js';

export const MEME_W = 64, MEME_H = 13;
const BEAT = 60; // frames per panel, as in mech.js

// scene: [meaning, slot names, min slots, max slots]
export const SCENES = {
  drake: ['one option was chosen over another', 'the rejected one, the chosen one', 2, 2],
  fine: ['a failure was ignored as if all was well', 'who ignores it, the failure', 2, 2],
  plan: ['a plan worked step by step, then failed at the last step', 'step 1, step 2, step 3, the step that failed', 4, 4],
  wheel: ['work repeated with no way out', 'what repeats, the missing way out', 2, 2],
  brain: ['something grew to bigger and bigger levels', '2 to 4 levels, smallest first', 2, 4],
  panik: ['a problem caused alarm, then a fix made it calm', 'the problem, the fix', 2, 2],
  buttons: ['a hard choice between two options, not yet made', 'option 1, option 2', 2, 2],
  pigeon: ['something was given a wrong name or label', 'the real thing, the wrong name', 2, 2],
};

export function memePrompt({ task, answer = '', steps = [] }) {
  return [
    'A person gave this task to a coding assistant:', '<task>', task.slice(0, 3000), '</task>',
    ...(answer ? ['', 'The assistant answered:', '<answer>', answer.slice(0, 6000), '</answer>'] : steps.length ? ['', 'Steps so far:', ...steps.slice(-40)] : []),
    '',
    'Show the main idea of what was found or done as one picture built from one of these scenes. Each scene has a fixed meaning that people know from memes. Pick the scene whose meaning is the main idea, and fill its slots. Each slot is one emoji and a label of at most 3 words. The picture should be readable without the words.',
    'Scenes, their meaning, and their slots in order:',
    ...Object.entries(SCENES).map(([k, [m, s]]) => ` ${k}: ${m}. Slots: ${s}.`),
    'Use the real names and numbers of this task in the labels. Write in English.',
    '',
    'Answer with JSON only: {"scene": "<scene>", "title": "<max 50 chars>", "point": "<the one point to remember, max 60 chars>", "slots": [{"emoji": "<one emoji>", "label": "<max 3 words, max 14 chars>"}]}',
    'Begin your reply with the character { right now.',
  ].join('\n');
}

// Checks a reply and returns a story safe to draw. Throws when nothing usable is left.
export function fitMeme(text) {
  const raw = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  if (!(raw.scene in SCENES)) throw new Error(`unknown scene "${raw.scene}"`);
  const [, , lo, hi] = SCENES[raw.scene];
  const slots = (Array.isArray(raw.slots) ? raw.slots : []).slice(0, hi).map((s) => ({
    emoji: (typeof s?.emoji === 'string' ? [...s.emoji].find(isWide) : undefined) ?? '🔹',
    label: clean(s?.label ?? '', 14),
  }));
  if (slots.length < lo) throw new Error(`scene ${raw.scene} needs ${lo} slots, got ${slots.length}`);
  // One beat per panel the scene reveals.
  const n = raw.scene === 'plan' ? 4 : raw.scene === 'brain' ? slots.length : 2;
  return { template: raw.scene, title: clean(raw.title ?? '', 56), point: clean(raw.point ?? '', 60), slots, beats: Array.from({ length: n }, () => ({})) };
}

export const memeFrames = (m) => m.beats.length * BEAT;

const vline = (cv, x, y0, y1) => { for (let y = y0; y <= y1; y++) cv.put(x, y, '│', 'dim'); };
const hline = (cv, y) => cv.put(0, y, '─'.repeat(MEME_W), 'dim');

// Panel i is shown once t passes its start; the last 12% of the time holds the whole picture.
export function memeScene(cv, t, m) {
  const n = m.beats.length;
  const shown = (i) => t >= (0.88 * i) / n;
  const s = m.slots;
  const L = (x, y, sl, c = 'bold') => cv.put(x, y, sl.label, c);
  ({
    drake() {
      vline(cv, 12, 0, 12); hline(cv, 6);
      cv.put(3, 2, '🙅', ''); cv.put(6, 3, '✋', '');
      cv.put(16, 2, `${s[0].emoji} ${s[0].emoji} ${s[0].emoji}`, ''); L(16, 4, s[0], 'bold red'); cv.put(56, 2, '👎', '');
      if (shown(1)) {
        cv.put(3, 9, '😎', ''); cv.put(6, 9, '👉', '');
        cv.put(16, 8, `${s[1].emoji} ${s[1].emoji} ${s[1].emoji}`, ''); L(16, 10, s[1], 'bold green'); cv.put(56, 8, '👍', '');
      }
    },
    fine() {
      cv.put(20, 4, '🙂', ''); cv.put(18, 6, s[0].emoji, ''); cv.put(21, 6, '🍵', ''); L(16, 8, s[0]);
      if (shown(1)) {
        for (let x = 1; x < 62; x += 3) { cv.put(x, 0, '🔥', ''); cv.put(x, 12, '🔥', ''); }
        for (let y = 2; y <= 10; y += 2) { cv.put(1, y, '🔥', ''); cv.put(60, y, '🔥', ''); }
        cv.put(40, 5, s[1].emoji, ''); cv.put(43, 5, '❌', ''); L(38, 7, s[1], 'bold red');
      }
    },
    plan() {
      for (let i = 0; i < 4; i++) {
        const x = i * 16;
        if (i) vline(cv, x, 0, 12);
        if (!shown(i)) continue;
        cv.box(x + 3, 0, 10, 3, 'bold'); cv.put(x + 7, 1, s[i].emoji, '');
        L(x + 2, 4, s[i], i < 3 ? 'bold' : 'bold red');
        cv.put(x + 7, 6, i < 3 ? '✅' : '💥', '');
        cv.put(x + 4, 9, '🦹', ''); cv.put(x + 7, 8, i < 3 ? '👉' : '😱', '');
      }
    },
    wheel() {
      cv.box(4, 1, 26, 11, 'bold yellow');
      // The runner goes around the wheel: the one thing that moves.
      const k = Math.floor(t * 40) % 4;
      const at = [[14, 2], [26, 6], [14, 10], [6, 6]][k];
      cv.put(6, 2, '↻', 'bold yellow'); cv.put(27, 10, '↺', 'bold yellow');
      cv.put(at[0], at[1], s[0].emoji, ''); L(10, 6, s[0]);
      if (shown(1)) { cv.put(40, 3, '🚪', ''); cv.put(43, 3, '🚫', ''); L(38, 5, s[1], 'bold red'); cv.put(38, 8, '🔁 🔁 🔁 🔁', ''); }
    },
    brain() {
      s.forEach((sl, i) => {
        if (!shown(i)) return;
        const y = i * 3 + 1;
        if (i) hline(cv, y - 1);
        cv.put(1, y, '🧠' + ' ✨'.repeat(i), ''); cv.put(14, y, sl.emoji, ''); L(17, y, sl);
        cv.put(34, y, '█'.repeat(4 + i * 8), ['dim', '', 'yellow', 'bold yellow'][i]);
      });
    },
    panik() {
      cv.box(0, 0, 31, 13, 'red');
      cv.put(3, 2, '😱', ''); cv.put(7, 2, '🚨 🚨', ''); cv.put(3, 6, `${s[0].emoji} ${s[0].emoji} ${s[0].emoji}`, ''); L(3, 9, s[0], 'bold red');
      if (shown(1)) {
        cv.box(33, 0, 31, 13, 'green');
        cv.put(36, 2, '😌', ''); cv.put(40, 2, '🔧', ''); cv.put(36, 6, `${s[1].emoji} ✅ ✅`, ''); L(36, 9, s[1], 'bold green');
      }
    },
    buttons() {
      cv.box(6, 0, 52, 6, 'bold');
      cv.put(14, 1, '🔴', ''); cv.put(17, 1, s[0].emoji, ''); L(12, 3, s[0]);
      cv.put(42, 1, '🔴', ''); cv.put(45, 1, s[1].emoji, ''); L(40, 3, s[1]);
      if (shown(1)) { cv.put(30, 9, '😰', ''); cv.put(26, 8, '💦', ''); cv.put(34, 8, '💦', ''); cv.put(30, 11, '❓', ''); }
    },
    pigeon() {
      cv.put(3, 8, '🧑', ''); cv.put(6, 7, '👉', ''); cv.put(18, 7, s[0].emoji, ''); L(14, 9, s[0]);
      if (shown(1)) { cv.put(34, 1, '💭', ''); cv.put(38, 1, s[1].emoji, ''); cv.put(41, 1, '❓', ''); L(34, 3, s[1], 'bold red'); }
    },
  })[m.template]();
}
