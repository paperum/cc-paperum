#!/usr/bin/env node
// Recognition eval: the model sees one picture and must say whether a person would recognise it,
// and guess what it shows. The truth is the human answer from the item set (see prep.py).
// Usage: node evals/recognize/run.js [--name base] [--model sonnet] [--salt x]
// Writes evals/recognize/results/<name>.json and prints accuracy per source and for the "no" class.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask, json, spend } from '../zoom/llm.js';

const args = {};
for (let k = 2; k < process.argv.length; k += 2) args[process.argv[k].replace(/^--/, '')] = process.argv[k + 1];
const name = args.name ?? 'base';
const model = args.model ?? 'sonnet';
const salt = args.salt ?? '';
const itemsPath = process.env.RECOGNIZE_ITEMS ?? `${process.env.HOME}/research-data/recognize/items.json`;
const items = JSON.parse(readFileSync(itemsPath, 'utf8'));

// The question asked of the model. It never sees the label, the source, or the human answer.
const SYS = 'You judge pictures for a study. Answer with JSON only.';
const PROMPT = 'Would a person recognise what this picture shows, at a glance? '
  + 'Reply with JSON only: {"recognizable": true or false, "guess": "what it shows, 1 to 4 words"}. '
  + 'Use false when the picture is too unclear for most people to name what it is.';

const rows = await Promise.all(items.map(async (it, i) => {
  const r = await ask(model, PROMPT, { system: SYS, images: [it.src], salt });
  const j = r.ok ? json(r.text) : undefined;
  const said = typeof j?.recognizable === 'boolean' ? j.recognizable : undefined;
  return {
    i, source: it.source, truth: it.truth, label: it.label,
    said: said === undefined ? null : (said ? 'yes' : 'no'),
    guess: typeof j?.guess === 'string' ? j.guess : null,
    correct: said === undefined ? false : (said ? 'yes' : 'no') === it.truth,
  };
}));

const pct = (xs) => xs.length ? (100 * xs.filter((x) => x.correct).length / xs.length).toFixed(1) + '%' : 'n/a';
const summary = {
  name, model, salt, cli: spend,
  n: rows.length,
  unparsed: rows.filter((r) => r.said === null).length,
  accuracy: pct(rows),
  bySource: Object.fromEntries(['columbia', 'quickdraw'].map((s) => [s, pct(rows.filter((r) => r.source === s))])),
  byTruth: { yes: pct(rows.filter((r) => r.truth === 'yes')), no: pct(rows.filter((r) => r.truth === 'no')) },
};
const dir = fileURLToPath(new URL('./results/', import.meta.url));
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}${name}.json`, JSON.stringify({ summary, rows }, null, 1));
console.log(JSON.stringify(summary, null, 1));
