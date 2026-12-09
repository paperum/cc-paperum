#!/usr/bin/env node
// Can a model predict how much people agree on a picture's name? MultiPic: ~99 people named each of 750 drawings;
// the truth is the % who gave the most common name. The model sees only the drawing (no name) and estimates
// what 100 English speakers would call it. Predicted agreement = its largest count.
// Writes results/crowd-<model>.json; agree.py-style scores are computed in crowd_score.py.
// Usage: node evals/recognize/crowd.js [--model haiku] [--n 750] [--salt x]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask, json, spend } from '../zoom/llm.js';

const args = {};
for (let k = 2; k < process.argv.length; k += 2) args[process.argv[k].replace(/^--/, '')] = process.argv[k + 1];
const model = args.model ?? 'haiku';
const salt = args.salt ?? '';
const DIR = `${process.env.HOME}/research-data/multipic`;
const lines = readFileSync(`${DIR}/english/English_MultiPic_CSV.csv`, 'utf8').replace(/^﻿/, '').trim().split('\n');
const head = lines[0].split(';');
const rows = lines.slice(1).map((l) => Object.fromEntries(l.split(';').map((v, i) => [head[i], v])))
  .slice(0, Number(args.n ?? 750));

const SYS = 'You predict how people name pictures. Answer with JSON only.';
const Q = `100 English speakers each see this drawing and name it with one word or a short name.
Predict their answers: list the names they would give and how many people give each. Counts add up to 100.
Reply: {"names": {"name": count, ...}}`;

// MultiPic PNGs have transparent backgrounds; white-background copies (made once by a PIL one-liner) are in white/
const WHITE = `${DIR}/white`;

const out = await Promise.all(rows.map(async (r) => {
  const res = await ask(model, Q, { system: SYS, images: [`${WHITE}/${r.PICTURE}.png`], salt });
  const names = res.ok ? json(res.text)?.names : null;
  const counts = names ? Object.values(names).map(Number).filter((x) => x > 0) : [];
  const total = counts.reduce((a, b) => a + b, 0);
  const top = names ? Object.entries(names).sort((a, b) => b[1] - a[1])[0]?.[0] : null;
  return { picture: r.PICTURE, name: r.NAME1, people: Number(r.PERCENTAGE_MODAL_NAME.replace(',', '.')),
    predicted: total ? +(100 * Math.max(...counts) / total).toFixed(1) : null, model_top: top, names };
}));
const dir = fileURLToPath(new URL('./results/', import.meta.url));
writeFileSync(`${dir}crowd-${model}.json`, JSON.stringify({ model, spend, rows: out }, null, 1));
console.log(JSON.stringify({ model, spend, parsed: out.filter((r) => r.predicted != null).length, n: out.length }));
