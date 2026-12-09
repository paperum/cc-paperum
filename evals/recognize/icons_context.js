#!/usr/bin/env node
// Writes a context per icon: where in a coding tool a person would see it. It says WHERE, never WHAT:
// it must not name the idea or a synonym, or the eval would just read the answer back.
// Opus writes them; contexts that contain the icon's name are rejected. Edit results/icons-context.json by hand freely.
// Usage: node evals/recognize/icons_context.js
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ask, json, spend } from '../zoom/llm.js';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const PY = `${process.env.HOME}/research-data/venv-recognize/bin/python`;
const { icons } = JSON.parse(execFileSync(PY, ['-I', `${HERE}icons_grid.py`, 'dump'], { maxBuffer: 1 << 24 }).toString());
// Meanings the mod already uses (mod/hooks/pic.js PICS): name -> 'a coin: cost, price'
const src = readFileSync(`${HERE}../../mod/hooks/pic.js`, 'utf8');
const PICS = Object.fromEntries([...src.matchAll(/(\w+): '([^']+)'/g)].map((m) => [m[1], m[2]]));
const names = Object.keys(icons).sort();
const file = `${HERE}results/icons-context.json`;
let out = {};
try { out = JSON.parse(readFileSync(file, 'utf8')); } catch {}

const leaks = (name, ctx) => ctx.toLowerCase().includes(name.toLowerCase());
const todo = names.filter((n) => !out[n]);
for (let i = 0; i < todo.length; i += 40) {
  const batch = todo.slice(i, i + 40);
  const list = batch.map((n) => `${n}${PICS[n] ? ` (means: ${PICS[n].split(': ')[1] ?? PICS[n]})` : ''}`).join('\n');
  const r = await ask('opus', `These are small icons in Claude Code, a terminal app where developers write code with an AI assistant.
For each icon, write ONE short context: where on screen, or in which moment of coding work, a developer sees it.
Example: "undo" -> "on a button next to an edit the AI just made to a file".
Rules: say WHERE or WHEN, never WHAT the icon means. Do not use the icon's name, a synonym, or a word that gives the answer.
Under 15 words. Make it realistic for a coding tool.
Icons:
${list}
Reply with JSON only: {"name": "context", ...}`, { system: 'You write short UI contexts. Answer with JSON only.', salt: 'ctx1' });
  if (!r.ok) throw new Error(r.reason);
  for (const [n, c] of Object.entries(json(r.text) ?? {})) if (batch.includes(n) && typeof c === 'string' && !leaks(n, c)) out[n] = c;
}
writeFileSync(file, JSON.stringify(out, null, 1));
console.log(JSON.stringify({ icons: names.length, contexts: Object.keys(out).length, missing: names.filter((n) => !out[n]), spend }));
