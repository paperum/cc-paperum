#!/usr/bin/env node
// Meaning agreement on ManyNames: the share of people whose name MEANS the same as the most common name.
//   same meaning = same thing: synonym, spelling variant, or a more exact name for it (truck / pickup truck).
//   A broader name (vehicle for truck), a different object, or a name verifiers marked wrong counts against.
// A grader model decides "same meaning" for each unique (top name, other name) pair, in batches.
// Then a model sees the photo with the red box (what people saw) and predicts what 100 people would call it.
// Its predicted meaning agreement is graded the same way.
// Usage: node evals/recognize/meaning.js [--model haiku] [--grader sonnet] [--n 3000] [--salt x]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask, json, spend } from '../zoom/llm.js';

const args = {};
for (let k = 2; k < process.argv.length; k += 2) args[process.argv[k].replace(/^--/, '')] = process.argv[k + 1];
const model = args.model ?? 'haiku';
const grader = args.grader ?? 'sonnet';
const salt = args.salt ?? '';
const DIR = `${process.env.HOME}/research-data/manynames`;
// --sample sample-25315.json --truth-only 1: grade people's names for a bigger set, no model calls (for CLIP training)
const sample = JSON.parse(readFileSync(`${DIR}/${args.sample ?? 'sample.json'}`, 'utf8')).slice(0, Number(args.n ?? 30000));

const norm = (w) => String(w).toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
const key = (a, b) => `${norm(a)}\t${norm(b)}`;
const same = new Map();
async function grade(pairs) {
  const todo = [...new Set(pairs.map(([a, b]) => key(a, b)))].filter((k) => !same.has(k));
  for (const k of todo) { const [a, b] = k.split('\t'); if (a === b) same.set(k, true); }
  const rest = todo.filter((k) => !same.has(k));
  // Each pair is graded twice (different batch order); a third grade breaks ties. Self-agreement is reported.
  const one = async (keys, run) => {
    const out = new Map();
    const batches = [];
    for (let i = 0; i < keys.length; i += 40) batches.push(keys.slice(i, i + 40));
    await Promise.all(batches.map(async (batch) => {
      const list = batch.map((k, i) => { const [a, b] = k.split('\t'); return `${i}. "${a}" / "${b}"`; }).join('\n');
      const r = await ask(grader, `${GRADE_RULE}\n${list}\nReply: {"yes": [line numbers that are yes]}`,
        { system: 'You compare names. Answer with JSON only.', salt: `${salt}g${run}` });
      if (!r.ok) console.error('grader batch failed:', r.reason);
      const yes = new Set(r.ok ? (json(r.text)?.yes ?? []) : []);
      batch.forEach((k, i) => out.set(k, yes.has(i)));
    }));
    return out;
  };
  const g1 = await one(rest, 1);
  const g2 = await one([...rest].reverse(), 2);
  const split = rest.filter((k) => g1.get(k) !== g2.get(k));
  const g3 = split.length ? await one(split, 3) : new Map();
  for (const k of rest) same.set(k, g1.get(k) === g2.get(k) ? g1.get(k) : g3.get(k));
  gradeStats.pairs += rest.length; gradeStats.split += split.length;
}
const gradeStats = { pairs: 0, split: 0 };
const GRADE_RULE = `Two people named the same object in a photo. The first name is the most common one.
For each line: does the second name MEAN the same thing as the first?
YES when the second name is:
- a synonym, spelling, plural or regional variant ("sofa"/"couch", "plane"/"airplane", "pants"/"trousers", "horse"/"horses")
- a more exact name for the same kind of thing ("truck"/"pickup truck", "table"/"side table")
- for people: a more exact word for the same person, including a role or activity ("person"/"woman", "man"/"surfer",
  "woman"/"tennis player", "man"/"batter")
NO when the second name is:
- broader than the first ("truck"/"vehicle", "man"/"person", "woman"/"person", "apple"/"fruit")
- a different kind of thing ("truck"/"car", "cup"/"bowl", "man"/"woman")
- a part or something nearby ("truck"/"wheel", "woman"/"skirt")
Judge every line by these rules alone, the same way each time.`;

// Agreement of a name->count map, against its own most common name. extraWrong = names that count against.
function agreement(counts, extraWrong = 0) {
  const ents = Object.entries(counts).map(([n, c]) => [n, Number(c)]).filter(([, c]) => c > 0);
  if (!ents.length) return null;
  const top = ents.sort((a, b) => b[1] - a[1])[0][0];
  const total = ents.reduce((s, [, c]) => s + c, 0) + extraWrong;
  const agree = ents.filter(([n]) => same.get(key(top, n))).reduce((s, [, c]) => s + c, 0);
  return { top, meaning: +(100 * agree / total).toFixed(1), word: +(100 * ents[0][1] / total).toFixed(1) };
}
const topOf = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];

// 1. Human meaning agreement
const sum = (o) => Object.values(o).reduce((a, b) => a + Number(b), 0);
await grade(sample.flatMap((s) => Object.keys(s.responses).map((n) => [topOf(s.responses), n])));
for (const s of sample) s.people = agreement(s.responses, sum(s.incorrect));
if (args['truth-only']) {
  const file = `${fileURLToPath(new URL('./results/', import.meta.url))}meaning-truth-${sample.length}.json`;
  writeFileSync(file, JSON.stringify({ grader, spend, grader_self_agreement: `${gradeStats.pairs - gradeStats.split}/${gradeStats.pairs}`,
    rows: sample.map(({ id, domain, people }) => ({ id, domain, people })) }));
  console.log(JSON.stringify({ n: sample.length, spend, grader_self_agreement: `${gradeStats.pairs - gradeStats.split}/${gradeStats.pairs}` }));
  process.exit(0);
}

// 2. Model prediction from the photo
const Q = `About 30 English speakers each see this photo and name the object inside the red box, with one word or a
short name. Predict their answers: list the names they would give and how many people give each (counts add to 30).
Reply: {"names": {"name": count, ...}}`;
await Promise.all(sample.map(async (s) => {
  const r = await ask(model, Q, { system: 'You predict how people name things. Answer with JSON only.', images: [`${DIR}/box/${s.id}.jpg`], salt });
  s.modelNames = r.ok ? json(r.text)?.names ?? null : null;
}));
await grade(sample.filter((s) => s.modelNames).flatMap((s) => Object.keys(s.modelNames).map((n) => [topOf(s.modelNames), n])));
await grade(sample.filter((s) => s.modelNames).map((s) => [s.people.top, topOf(s.modelNames)]));
for (const s of sample) {
  s.model = s.modelNames ? agreement(s.modelNames) : null;
  s.sameTop = s.model ? !!same.get(key(s.people.top, s.model.top)) : null;
}

const ok = sample.filter((s) => s.model);
const mean = (xs) => +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1);
const summary = {
  model, grader, spend, n: sample.length, parsed: ok.length,
  grader_self_agreement: `${gradeStats.pairs - gradeStats.split}/${gradeStats.pairs}`,
  people_mean_meaning: mean(sample.map((s) => s.people.meaning)), people_mean_word: mean(sample.map((s) => s.people.word)),
  model_mean_meaning: mean(ok.map((s) => s.model.meaning)),
  model_top_same_meaning_as_people_top: `${ok.filter((s) => s.sameTop).length}/${ok.length}`,
};
const dir = fileURLToPath(new URL('./results/', import.meta.url));
writeFileSync(`${dir}meaning-${model}.json`, JSON.stringify({ summary, rows: sample }, null, 1));
console.log(JSON.stringify(summary, null, 1));
