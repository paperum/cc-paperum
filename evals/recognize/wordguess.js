#!/usr/bin/env node
// Can a model stand in for a person naming a drawing? Data: WordGuess-160 (TU-Berlin sketches; one person typed
// a guess after each stroke; the last guess is their answer). We show the model the finished sketch, ask "What is
// this?", and compare with the person:
//   same_as_person  the model's answer names the same thing as the person's answer
//   agree           the model is right exactly when the person is right (right = names the sketch's category)
// Right/wrong is graded the same way for both, by one grader model, in batches. The sample is balanced:
// half sketches the person named right, half the person named wrong.
// Usage: node evals/recognize/wordguess.js [--name wg-haiku] [--model haiku] [--grader sonnet] [--n 100] [--salt x]
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask, json, spend } from '../zoom/llm.js';

const args = {};
for (let k = 2; k < process.argv.length; k += 2) args[process.argv[k].replace(/^--/, '')] = process.argv[k + 1];
const name = args.name ?? 'wg-haiku';
const model = args.model ?? 'haiku';
const grader = args.grader ?? 'sonnet';
const N = Number(args.n ?? 100);
const salt = args.salt ?? '';
const DATA = process.env.WORDGUESS_DIR ?? `${process.env.HOME}/research-data/wordguess`;

// All sketches with the person's final guess and the path of the finished drawing (last stroke image)
const sketches = [];
for (const f of ['temporal_train', 'temporal_validation', 'temporal_test']) {
  for (const v of Object.values(JSON.parse(readFileSync(`${DATA}/split/${f}.json`, 'utf8')))) {
    // Only the finished drawing is kept: final/<category index>/<sketch id>.png (the per-stroke images were deleted)
    const img = [`${DATA}/final/${v.sketch_category_index}/${v.sketch_id}.png`].find(existsSync);
    sketches.push({ category: v.sketch_category, person: v.sequence.at(-1)[1], img, id: `${v.sketch_category_index}/${v.sketch_id}` });
  }
}
const missing = sketches.filter((s) => !s.img).length;
if (missing === sketches.length) { console.error(`No sketch images found under ${DATA}. Extract the archive there first.`); process.exit(1); }

// Grade many (a, b) pairs in one call: does b name the same thing as a?
const GRADE_SYS = 'You compare short answers. Answer with JSON only.';
const norm = (w) => w.toLowerCase().replace(/\(.*?\)/g, '').replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
async function gradeAll(pairs) {
  const out = new Map();
  const todo = [...new Set(pairs.map(([a, b]) => JSON.stringify([a, b])))].map((x) => JSON.parse(x));
  for (const [a, b] of todo) if (norm(a) === norm(b)) out.set(JSON.stringify([a, b]), true);
  const rest = todo.filter(([a, b]) => !out.has(JSON.stringify([a, b])));
  const batches = [];
  for (let i = 0; i < rest.length; i += 40) batches.push(rest.slice(i, i + 40));
  await Promise.all(batches.map(async (batch) => {
    const list = batch.map(([a, b], i) => `${i}. object "${a}" / answer "${b}"`).join('\n');
    const r = await ask(grader, `For each line: does the answer name the object? Count it as yes if it is the same
thing, a synonym, a spelling variant, or the everyday name for it (object "car (sedan)", answer "car" = yes;
object "sea turtle", answer "tortoise" = no; object "rifle", answer "gun" = yes). A different object is no.
${list}
Reply: {"yes": [line numbers that are yes]}`, { system: GRADE_SYS, salt });
    const yes = new Set(r.ok ? (json(r.text)?.yes ?? []) : []);
    if (!r.ok) console.error('grader failed on a batch:', r.reason);
    batch.forEach(([a, b], i) => out.set(JSON.stringify([a, b]), yes.has(i)));
  }));
  return (a, b) => out.get(JSON.stringify([a, b]));
}

// 1. Was the person right? Then a balanced, seeded sample.
const okPerson = await gradeAll(sketches.map((s) => [s.category, s.person]));
for (const s of sketches) s.personRight = okPerson(s.category, s.person);
// Labels for all sketches, used to train the classifier (train.py)
mkdirSync(`${DATA}/labels`, { recursive: true });
writeFileSync(`${DATA}/labels/person_right.json`, JSON.stringify(sketches.map(({ img, ...s }) => s)));
let h = 20261206;
const rnd = () => ((h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 2 ** 32;
const pick = (xs, n) => xs.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, x]) => x);
const usable = sketches.filter((s) => s.img);
const sample = [...pick(usable.filter((s) => s.personRight), N / 2), ...pick(usable.filter((s) => !s.personRight), N / 2)];

// 2. Ask the model, with no hints
const NAME_SYS = 'You name pictures. Answer with the name only.';
// People knew they were guessing a hand-drawn sketch of one object (a Pictionary-style game), so the model is told too.
// Without this, a model reads thick black lines as real objects ("black plastic cable tie" for a wrist-watch).
const NAME_Q = args.prompt === 'plain' ? 'What is this? Answer in 1 to 4 words.'
  : 'This is a quick hand-drawn sketch of one object. What object is it? Answer in 1 to 4 words.';
await Promise.all(sample.map(async (s) => {
  const r = await ask(model, NAME_Q, { system: NAME_SYS, images: [s.img], salt });
  s.model = r.ok ? r.text.trim().replace(/^["']|["'.]$/g, '') : '';
}));

// 3. Grade the model against the category and against the person
const okCat = await gradeAll(sample.map((s) => [s.category, s.model]));
const samePerson = await gradeAll(sample.map((s) => [s.person, s.model]));
for (const s of sample) { s.modelRight = okCat(s.category, s.model); s.sameAsPerson = samePerson(s.person, s.model); }

const count = (xs, f) => xs.filter(f).length;
const a = count(sample, (s) => s.personRight && s.modelRight), b = count(sample, (s) => s.personRight && !s.modelRight);
const c = count(sample, (s) => !s.personRight && s.modelRight), d = count(sample, (s) => !s.personRight && !s.modelRight);
const n = sample.length, po = (a + d) / n, pe = ((a + b) * (a + c) + (c + d) * (b + d)) / (n * n);
const summary = {
  name, model, grader, salt, spend, sketches: sketches.length, sketches_without_image: missing,
  people_right_overall: `${count(sketches, (s) => s.personRight)}/${sketches.length}`,
  sample: n,
  same_as_person: `${count(sample, (s) => s.sameAsPerson)}/${n}`,
  agree_right_wrong: `${a + d}/${n}`,
  kappa: +((po - pe) / (1 - pe)).toFixed(2),
  table: { person_right: { model_right: a, model_wrong: b }, person_wrong: { model_right: c, model_wrong: d } },
};
const dir = fileURLToPath(new URL('./results/', import.meta.url));
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${name}.json`, JSON.stringify({ summary, rows: sample.map(({ img, ...s }) => s) }, null, 1));
console.log(JSON.stringify(summary, null, 1));
