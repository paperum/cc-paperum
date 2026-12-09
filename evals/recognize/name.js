#!/usr/bin/env node
// Naming eval: the model is asked "what is it?" with no hints, and its answer is checked against the human answer.
// The human answer is the item's label: the word a person drew (Quick, Draw!) or the label a person gave (Columbia).
// Columbia "unclear" items have no human name; they are reported apart (what did the model call them?).
// A grader model decides if the two answers name the same thing.
// Usage: node evals/recognize/name.js [--name haiku-name] [--model haiku] [--grader sonnet] [--salt x]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask, json, spend } from '../zoom/llm.js';

const args = {};
for (let k = 2; k < process.argv.length; k += 2) args[process.argv[k].replace(/^--/, '')] = process.argv[k + 1];
const name = args.name ?? 'haiku-name';
const model = args.model ?? 'haiku';
const grader = args.grader ?? 'sonnet';
const salt = args.salt ?? '';
const items = JSON.parse(readFileSync(`${process.env.HOME}/research-data/recognize/items.json`, 'utf8'));

const NAME_SYS = 'You name pictures. Answer with the name only.';
const NAME_Q = 'What is this? Answer in 1 to 4 words.';
const GRADE_SYS = 'You compare two short answers. Answer with JSON only.';
const GRADE_Q = (human, model) => `A person said a picture shows: "${human}". A model said it shows: "${model}".
Do they name the same thing? Rules: "same" if they mean the same object, or the model names a kind of what the
person said (person "food", model "pizza" = same). "near" if closely related but not the same (person "cake",
model "bread"). "different" otherwise. Reply: {"match": "same" | "near" | "different"}`;

const rows = await Promise.all(items.map(async (it, i) => {
  const r = await ask(model, NAME_Q, { system: NAME_SYS, images: [it.src], salt });
  const guess = r.ok ? r.text.trim().replace(/^["']|["'.]$/g, '') : null;
  let match = null;
  if (guess && it.label !== 'unclear') {
    const g = await ask(grader, GRADE_Q(it.label.replace(/_/g, ' '), guess), { system: GRADE_SYS, salt });
    match = (g.ok && json(g.text)?.match) || null;
  }
  return { i, source: it.source, truth: it.truth, label: it.label, guess, match };
}));

const rate = (xs, m) => xs.length ? `${xs.filter((x) => x.match === m).length}/${xs.length}` : 'n/a';
const group = (pred) => { const xs = rows.filter(pred); return { n: xs.length, same: rate(xs, 'same'), near: rate(xs, 'near'), different: rate(xs, 'different') }; };
const summary = {
  name, model, grader, salt, spend,
  columbia_named: group((r) => r.source === 'columbia' && r.label !== 'unclear'),
  quickdraw_recognized: group((r) => r.source === 'quickdraw' && r.truth === 'yes'),
  quickdraw_not_recognized: group((r) => r.source === 'quickdraw' && r.truth === 'no'),
  columbia_unclear_guesses: rows.filter((r) => r.label === 'unclear').map((r) => r.guess),
};
const dir = fileURLToPath(new URL('./results/', import.meta.url));
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${name}.json`, JSON.stringify({ summary, rows }, null, 1));
console.log(JSON.stringify(summary, null, 1));
