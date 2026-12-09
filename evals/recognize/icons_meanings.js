#!/usr/bin/env node
// Writes the agent's picture list: for each icon, "what it shows: what it can stand for" (the style of PICS in
// mod/hooks/pic.js). Opus looks at the icon image. Icons already in PICS keep their text unless --redo lists them.
// Usage: node evals/recognize/icons_meanings.js [--redo a,b,c]   -> results/icons-meanings.json
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask, json, spend } from '../zoom/llm.js';

const args = {};
for (let k = 2; k < process.argv.length; k += 2) args[process.argv[k].replace(/^--/, '')] = process.argv[k + 1];
const HERE = fileURLToPath(new URL('.', import.meta.url));
const PNG = `${process.env.HOME}/research-data/icons/png`;
const ctx = JSON.parse(readFileSync(`${HERE}results/icons-context.json`, 'utf8'));
const src = readFileSync(`${HERE}../../mod/hooks/pic.js`, 'utf8');
const body = src.slice(src.indexOf('export const PICS = {'), src.indexOf('};', src.indexOf('export const PICS = {')));
const PICS = Object.fromEntries([...body.matchAll(/(\w+): '((?:[^'\\]|\\.)*)'/g)].map((m) => [m[1], m[2].replace(/\\'/g, "'")]));
const redo = new Set(args.redo?.split(',') ?? []);
const out = {};
for (const n of Object.keys(ctx)) if (PICS[n] && !redo.has(n)) out[n] = PICS[n];
const todo = Object.keys(ctx).filter((n) => !out[n]).sort();
for (let i = 0; i < todo.length; i += 8) {
  const batch = todo.slice(i, i + 8);
  const r = await ask('opus', `These are small icons in Claude Code, a terminal app where developers code with an AI assistant.
An AI agent picks one icon to show beside each part of a diagram of its work. Write the line the agent reads for each icon,
in this style: "a coin: cost, price", "a magnifier: search, find, inspect", "a red X: failed, wrong".
First what the picture shows (a few words, as it is actually drawn), then 2-4 things it can stand for in coding work.
Under 12 words. The images are in this order: ${batch.join(', ')}.
Where each is seen: ${batch.map((n) => `${n}: ${ctx[n]}`).join('; ')}
Reply with JSON only: {"name": "line", ...}`, { system: 'You write short UI labels. Answer with JSON only.', images: batch.map((n) => `${PNG}/${n}.png`), salt: 'mean1' });
  if (!r.ok) throw new Error(r.reason);
  for (const [n, v] of Object.entries(json(r.text) ?? {})) if (batch.includes(n) && typeof v === 'string') out[n] = v.replace(/'/g, '’');
}
writeFileSync(`${HERE}results/icons-meanings.json`, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ icons: Object.keys(ctx).length, lines: Object.keys(out).length, missing: Object.keys(ctx).filter((n) => !out[n]), spend }));
