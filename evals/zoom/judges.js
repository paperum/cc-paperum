// The model judges of the ZOOM eval. The judge is Sonnet; the picture is drawn by Haiku. Both are Claude
// models, so they may share habits: trust a judge score only as far as human-score.js shows it agrees with people.
// Every judge answers JSON on a fixed rubric. A judge failure is a 0 (or a loss), never dropped.
import { ask, json } from './llm.js';

const JUDGE = 'sonnet';
const SYS = 'You judge pictures for a study. You answer with JSON only, no other text.';

const RETELL = [
  'The image shows frames, in order (numbered), of a small animated panel. The panel sits beside the chat of a',
  'coding assistant, and explains one part of the software the assistant is working on.',
  'You know nothing else about the task. Say only what the panel shows; where you cannot tell, say "unclear".',
  'In 3 to 5 short sentences: what does this part do, and what is the task changing or finding in it?',
  'Answer: {"retell": "<your sentences>"}',
].join('\n');
const RETELL_TEXT = (words) => [
  'Below are only the words of a small panel beside a coding assistant\'s chat: its title, the names of its parts,',
  'and its captions. The panel explains one part of the software the assistant is working on. You know nothing else.',
  '<words>', words, '</words>',
  'In 3 to 5 short sentences: what does this part do, and what is the task changing or finding in it? Where you cannot tell, say "unclear".',
  'Answer: {"retell": "<your sentences>"}',
].join('\n');

/** A reader's retell from the picture (images) or from its words alone (words). */
export async function retell({ images, words }, salt) {
  const r = words !== undefined
    ? await ask(JUDGE, RETELL_TEXT(words), { system: SYS, salt })
    : await ask(JUDGE, RETELL, { system: SYS, images, salt });
  return r.ok ? String(json(r.text)?.retell ?? '') : '';
}

/** How many key links a retell states. Graded against links that were written apart from the picture. */
export async function grade(retellText, links, salt) {
  if (!retellText.trim() || !links.length) return { got: 0, of: links.length, wrong: 0 };
  const r = await ask(JUDGE, [
    'Key points about a piece of software and a task:',
    ...links.map((l, i) => `${i + 1}. ${l}`),
    '', 'A reader who saw only a small picture wrote:', '<reader>', retellText, '</reader>', '',
    'For each key point, in order: does the reader state it, with the same meaning, in any words?',
    '"yes" = all of the point. "part" = some of it (a point may hold two facts; one of them is "part"). "no" = not stated, or only vague.',
    'Also count the reader\'s statements that contradict a key point.',
    'Answer: {"got": ["yes"|"part"|"no", ...], "contradicts": <number>}',
  ].join('\n'), { system: SYS, salt });
  const j = r.ok ? json(r.text) : undefined;
  const got = Array.isArray(j?.got) ? j.got.slice(0, links.length).reduce((n, x) => n + (x === 'yes' ? 1 : x === 'part' ? 0.5 : 0), 0) : 0;
  return { got, of: links.length, wrong: Number.isFinite(j?.contradicts) ? j.contradicts : 0 };
}

/** 1 of 5: which task does the picture explain? Returns true when right. */
export async function match(images, choices, answer, salt) {
  const r = await ask(JUDGE, [
    'The image shows frames of a small animated panel beside a coding assistant\'s chat. It explains one part of the software',
    'for the task the assistant was given. Which of these tasks was it?',
    ...choices.map((c, i) => `${i + 1}. ${c.replace(/\s+/g, ' ')}`),
    'Answer: {"pick": <1-5>}',
  ].join('\n'), { system: SYS, images, salt });
  return r.ok && json(r.text)?.pick === answer + 1;
}

/** Claims of the picture that the source does not support: wrong numbers, wrong direction, made-up parts. */
export async function correctness(images, cut, salt) {
  const r = await ask(JUDGE, [
    'A small animated panel (frames in the image) was drawn to explain the source below.',
    '<source>', 'TASK: ' + cut.task.slice(0, 3000), 'STEPS: ' + cut.steps.slice(-40).join('\n'),
    ...(cut.answer ? ['ANSWER: ' + cut.answer.slice(0, 6000)] : ['(the assistant is still working)']), '</source>',
    'List each claim the panel makes (a part, an arrow, a number, a caption, a result) that the source contradicts or does',
    'not support. Simplification is fine; a wrong fact, a made-up number, a wrong direction or a wrong result is not.',
    'While the assistant is still working, showing what the task asks to build or find is supported by the task.',
    'Answer: {"claims": <about how many claims the panel makes>, "wrong": ["<claim, max 80 chars>", ...]}',
  ].join('\n'), { system: SYS, images, salt });
  const j = r.ok ? json(r.text) : undefined;
  return { claims: Number.isFinite(j?.claims) ? j.claims : 0, wrong: Array.isArray(j?.wrong) ? j.wrong.length : 0, list: j?.wrong ?? [], ok: !!j };
}

/** Pairwise: which panel would a developer rather have beside the chat? first|second|same. */
export async function prefer(imageFirst, imageSecond, salt) {
  const r = await ask(JUDGE, [
    'Two images. Each shows frames, in order, of a small animated panel that sits beside a coding assistant\'s chat while',
    'a developer works. Both explain the same task. Which panel would the developer rather have there?',
    'Judge only: clear at a glance, tidy, easy to read, calm (does not pull the eye from the chat). Not: how much it says.',
    'Answer: {"better": "first"|"second"|"same", "why": "<max 15 words>"}',
  ].join('\n'), { system: SYS, images: [imageFirst, imageSecond], salt });
  const b = r.ok ? json(r.text)?.better : undefined;
  return b === 'first' || b === 'second' || b === 'same' ? b : 'fail';
}
