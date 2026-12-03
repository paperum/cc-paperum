#!/usr/bin/env node
// Writes ANSI frames of some sample tasks as JSON on stdout. tools/make-media.py turns them into GIFs and PNGs.
// Usage: node tools/dump-frames.js bug find perf > frames.json
import { readFileSync } from 'node:fs';
import { frame } from '../evals/render.js';

const tasks = JSON.parse(readFileSync(new URL('../evals/tasks.json', import.meta.url), 'utf8'));
const ids = process.argv.slice(2);
const N = 60;
const out = {};
for (const id of ids) {
  const task = tasks.find((t) => t.id === id);
  if (!task) throw new Error(`unknown task "${id}"`);
  out[id] = Array.from({ length: N + 1 }, (_, i) => frame(task, i / N, { color: true }));
}
process.stdout.write(JSON.stringify(out));
