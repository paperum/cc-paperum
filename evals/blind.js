#!/usr/bin/env node
// Blind meaning test. Writes a sheet of the 20 diagrams with no prompt and no caption,
// in a shuffled order. A reader who never saw the code must match each to its prompt.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { storyboard } from './render.js';

const tasks = JSON.parse(readFileSync(new URL('./tasks.json', import.meta.url), 'utf8'));
let seed = 20261130;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const order = tasks.map((t) => [rnd(), t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const letter = (i) => String.fromCharCode(65 + i);

const sheet = [
  'Each diagram below is shown as 3 still frames (early, middle, end) of one short animation.',
  'Each animation explains one of these Claude Code prompts. Each prompt is used once.',
  '',
  'PROMPTS',
  ...tasks.map((t) => t.prompt).sort().map((p, i) => `  ${String(i + 1).padStart(2)}. ${p}`),
  '',
  ...order.flatMap((t, i) => [`===== DIAGRAM ${letter(i)} =====`, storyboard(t, { n: 3, bare: true }), '']),
].join('\n');

mkdirSync(new URL('./blind/', import.meta.url), { recursive: true });
writeFileSync(new URL('./blind/sheet.txt', import.meta.url), sheet + '\n');
writeFileSync(new URL('./blind/key.json', import.meta.url), JSON.stringify(Object.fromEntries(order.map((t, i) => [letter(i), t.prompt])), null, 2) + '\n');
console.log('wrote evals/blind/sheet.txt and evals/blind/key.json');
