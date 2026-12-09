#!/usr/bin/env node
// LLM crowd for the cc-motion icons: a model sees each 12x12 icon (rendered by icons_eval.py render) and predicts
// what 30 people would call it. Graded in icons_lib.js (agreement on one meaning, and agreement with the intended idea).
// Context: icon = Claude Code + where this icon is seen (results/icons-context.json, from icons_context.js);
//          global = Claude Code only; none = no context.
// --runs N pools N crowds (N x 30 people): one run is noisy (14 of 148 icons moved 20+ points between two runs).
// --theme light reads the light-background renders (icons_eval.py render --theme light).
// Usage: node evals/recognize/icons_crowd.js [--theme dark|light] [--context icon|global|none] [--runs 3] [--model haiku] [--grader sonnet] [--salt s]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spend } from '../zoom/llm.js';
import { crowd, scoreAll, CONTEXT } from './icons_lib.js';

const args = {};
for (let k = 2; k < process.argv.length; k += 2) args[process.argv[k].replace(/^--/, '')] = process.argv[k + 1];
const model = args.model ?? 'haiku', grader = args.grader ?? 'sonnet', mode = args.context ?? 'icon', RUNS = Number(args.runs ?? 1);
const RES = fileURLToPath(new URL('./results/', import.meta.url));
const where = mode === 'icon' ? JSON.parse(readFileSync(`${RES}icons-context.json`, 'utf8')) : {};
const contextOf = (name) => mode === 'none' ? '' : `${CONTEXT}${where[name] ? ` This icon is shown ${where[name]}.` : ''}`;
const theme = args.theme ?? 'dark';
const DIR = `${process.env.HOME}/research-data/icons/png${theme === 'dark' ? '' : `-${theme}`}`;
const names = readdirSync(DIR).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();

const runs = await Promise.all(names.flatMap((name) => Array.from({ length: RUNS }, async (_, run) => ({
  name, run, names: await crowd(`${DIR}/${name}.png`, { model, context: contextOf(name), salt: `${args.salt ?? ''}${run ? `r${run}` : ''}` }).catch(() => null),
}))));
// Pooled crowd: counts summed over runs
const rows = names.map((name) => {
  const mine = runs.filter((r) => r.name === name && r.names), pool = {};
  for (const r of mine) for (const [n, c] of Object.entries(r.names)) { const k = n.toLowerCase(); pool[k] = (pool[k] ?? 0) + Number(c); }
  return { name, context: contextOf(name), names: mine.length ? pool : null, runs: mine };
});
// The judge sees the shared context only (one rule per batch); the idea it judges against is the icon name.
await scoreAll([...rows, ...runs], { grader, context: mode === 'none' ? '' : CONTEXT });
// Shape kept for icons_eval.py: model.meaning = the icon's agreement (larger of the two views)
for (const r of rows) if (r.score) {
  Object.assign(r, { model: { top: r.score.top, meaning: r.score.agree }, intended: r.score.intended, sameIntended: r.score.sameIntended });
  r.runIntended = r.runs.map((x) => x.score?.intended); r.runs = r.runs.map((x) => x.names);
}
const suffix = { icon: '', global: '-global', none: '-nocontext' }[mode] + (theme === 'dark' ? '' : `-${theme}`) + (args.salt ? `-${args.salt}` : '');
writeFileSync(`${RES}icons-crowd-${model}${suffix}.json`, JSON.stringify({ model, grader, mode, theme, runs: RUNS, spend, rows }, null, 1));
console.log(JSON.stringify({ n: rows.length, parsed: rows.filter((r) => r.score).length, spend, sameIntended: rows.filter((r) => r.sameIntended).length }));
