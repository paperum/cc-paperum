#!/usr/bin/env node
// Builds the ZOOM eval's fixed test set from real Claude Code session logs, once.
// Usage: node evals/zoom/fixtures.js [n=20]
// Writes evals/zoom/data/fixtures.json (git-ignored: it holds real session text).
//
// Each task gives two cut points, as the pane sees them:
//   mid: the steps up to half way, no answer (the picture the pane draws while Claude works)
//   end: all steps and the answer (the picture drawn when the turn ends)
// For each cut, frozen once:
//   part      the ◉ part ZOOM zooms into, chosen the way the mod chooses it (map call + busiestPart)
//   links     3-5 key points of the source, written by Opus with its own prompt. The generator and its
//             repair loop never see them, so a variant cannot be tuned to them.
//   choices   the task plus 4 other tasks for the matching test: up to 2 from the same project (hard), the rest random.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fitMap, mapPrompt, mechSystem } from '../../mod/hooks/mech.js';
import { busiestPart, partOf } from '../../mod/hooks/page.js';
import { ask, json, spend } from './llm.js';

const FILL = process.argv.includes('--fill'); // only ask again for cuts that have too few links
const N = Number(process.argv.find((a) => /^\d+$/.test(a)) || 20);
const FIXTURES = new URL('./data/fixtures.json', import.meta.url);
if (!FILL && existsSync(FIXTURES)) { console.log('evals/zoom/data/fixtures.json exists: the test set is frozen. Delete it to build a new one, or pass --fill.'); process.exit(0); }
const ROOT = join(homedir(), '.claude/projects');
// Projects of code work only. Data runs and projects with personal or client data are left out.
const KEEP = /^-Users-rantene-gits-(cc-motion|semantic-enricher|semantic-enricher-pi|span|GEO-1|zoom-test)$|^-private-tmp-(snake|rebase)-demo$/;
const FILE_TOOLS = ['Edit', 'MultiEdit', 'Write', 'NotebookEdit'];

let seed = 20261205;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const shuffle = (a) => a.map((x) => [rnd(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

const textOf = (content) => (typeof content === 'string' ? content : Array.isArray(content) ? content.filter((b) => b.type === 'text').map((b) => b.text).join('\n') : '');
// A prompt the person typed: not a tool result, not a command, not a system note.
const typed = (d) => {
  if (d.type !== 'user' || d.isSidechain || d.isMeta) return undefined;
  const c = d.message?.content;
  if (Array.isArray(c) && c.some((b) => b.type === 'tool_result')) return undefined;
  const t = textOf(c).trim();
  if (!t || t.startsWith('<') || t.startsWith('[') || t.startsWith('Caveat:')) return undefined;
  return t;
};
// A step as the mod writes it (register.tsx, tool.call).
const stepOf = (b) => { const f = b.input ?? {}; return `${b.name} ${String(f.file_path ?? f.command ?? f.pattern ?? f.description ?? '')}`.slice(0, 120); };

function turnsOf(file, project) {
  const rows = readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } });
  const turns = [];
  let cur;
  for (const d of rows) {
    const t = typed(d);
    if (t) { cur = { project, session: d.sessionId, task: t, steps: [], times: [Date.parse(d.timestamp)], answer: '' }; turns.push(cur); continue; }
    if (!cur || d.type !== 'assistant' || d.isSidechain) continue;
    const blocks = Array.isArray(d.message?.content) ? d.message.content : [];
    for (const b of blocks) if (b.type === 'tool_use') { cur.steps.push(stepOf(b)); cur.times.push(Date.parse(d.timestamp)); }
    const say = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    if (say) cur.answer = say; // the last text of the turn is its answer
    cur.end = Date.parse(d.timestamp);
  }
  // The session so far, as the mod keeps it.
  const history = [];
  for (const t of turns) {
    t.history = history.slice(-30);
    history.push('ASKED: ' + t.task.slice(0, 400), 'ANSWERED: ' + t.answer.slice(0, 600));
  }
  return turns;
}

const LINKS_SYSTEM = 'You write short, exact summaries. Reply with JSON only.';
const linksPrompt = (c) => [
  'A coding assistant got a task. Below are the task, the steps it took' + (c.answer ? ', and its answer.' : ' so far (it is still working).'),
  '<task>', c.task.slice(0, 3000), '</task>', '<steps>', ...c.steps.slice(-40), '</steps>',
  ...(c.answer ? ['<answer>', c.answer.slice(0, 6000), '</answer>'] : []),
  '', `A small diagram will explain one part of the software: "${c.part?.label ?? 'the part the task works on'}"${c.part?.files?.length ? ` (files: ${c.part.files.join(', ')})` : ''}.`,
  'Write the 3 to 5 key points a viewer must take away: what this part does, and what this task ' + (c.answer ? 'changed or found in it' : 'is doing to it') + '.',
  'Each point is one plain fact from the source, max 80 characters. No point about how the assistant worked (reading files, running tools).',
  'Answer: {"links": ["...", "..."]}',
].join('\n');

if (FILL) {
  const fx = JSON.parse(readFileSync(FIXTURES, 'utf8'));
  for (const f of fx) for (const c of f.cuts) if (c.links.length < 3) {
    const l = await ask('opus', linksPrompt(c), { system: LINKS_SYSTEM });
    c.links = (json(l.text ?? '')?.links ?? []).filter((x) => typeof x === 'string').slice(0, 5);
    console.log(f.id, c.cut, c.links.length, 'links');
  }
  writeFileSync(FIXTURES, JSON.stringify(fx, null, 1) + '\n');
  process.exit(0);
}

const all = [];
for (const dir of readdirSync(ROOT).filter((d) => KEEP.test(d))) {
  for (const f of readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.jsonl'))) {
    const p = join(ROOT, dir, f);
    if (statSync(p).size > 60e6) continue;
    for (const t of turnsOf(p, dir.replace(/^-Users-rantene-gits-|^-private-tmp-/, ''))) {
      const changed = t.steps.filter((s) => FILE_TOOLS.includes(s.split(' ')[0]));
      if (t.steps.length >= 4 && changed.length >= 1 && t.task.length >= 15 && t.task.length <= 1500 && t.answer.length > 40) all.push(t);
    }
  }
}
// Round robin over projects, so no one project fills the set.
const byProject = new Map();
const head = (t) => t.task.slice(0, 30).toLowerCase();
const seen = new Set();
// The same prompt asked again (a demo run twice) counts once: else the matching test has two right answers.
for (const t of shuffle(all).filter((t) => !seen.has(head(t)) && seen.add(head(t)))) byProject.set(t.project, [...(byProject.get(t.project) ?? []), t]);
const picked = [];
while (picked.length < N && [...byProject.values()].some((l) => l.length)) for (const l of byProject.values()) if (l.length && picked.length < N) picked.push(l.shift());
console.log(`${all.length} usable turns in ${byProject.size} projects; picked ${picked.length}:`, Object.fromEntries([...byProject.keys()].map((k) => [k, picked.filter((t) => t.project === k).length])));

const out = [];
await Promise.all(picked.map(async (t, i) => {
  const cuts = [];
  const half = Math.max(2, Math.floor(t.steps.length / 2));
  for (const [cut, steps, answer, at] of [['mid', t.steps.slice(0, half), '', t.times[half]], ['end', t.steps, t.answer, t.end]]) {
    const input = { task: t.task, steps, answer, history: t.history };
    const m = await ask('haiku', mapPrompt(input), { system: mechSystem, effort: 'low' });
    let part;
    try {
      const map = fitMap(m.text);
      const changed = steps.filter((s) => FILE_TOOLS.includes(s.split(' ')[0]));
      const id = busiestPart(map, changed) ?? map.here ?? partOf(map, steps.at(-1) ?? '');
      const p = map.parts.find((x) => x.id === id);
      if (p) part = { label: p.label, files: p.files };
    } catch { /* no map: ZOOM shows the whole task, as the mod does */ }
    const c = { ...input, part };
    const l = await ask('opus', linksPrompt(c), { system: LINKS_SYSTEM });
    const links = (json(l.text ?? '')?.links ?? []).filter((x) => typeof x === 'string').slice(0, 5);
    // Minutes of work up to this cut: the pane asks for a new picture at most every 12 s while Claude works.
    cuts.push({ cut, ...c, links, workSecs: Math.round(((at ?? t.end) - t.times[0]) / 1000) });
  }
  const same = shuffle(picked.filter((x) => x !== t && x.project === t.project)).slice(0, 2);
  const other = shuffle(picked.filter((x) => x !== t && !same.includes(x))).slice(0, 4 - same.length);
  out[i] = { id: `t${String(i + 1).padStart(2, '0')}`, project: t.project, cuts, choices: shuffle([t, ...same, ...other]).map((x) => x.task.slice(0, 300)), answerChoice: undefined, task300: t.task.slice(0, 300) };
  out[i].answerChoice = out[i].choices.indexOf(out[i].task300);
  delete out[i].task300;
  process.stdout.write('.');
}));
writeFileSync(FIXTURES, JSON.stringify(out, null, 1) + '\n');
console.log(`\nwrote evals/zoom/data/fixtures.json: ${out.length} tasks, ${out.length * 2} cuts. Calls ${spend.calls} (+${spend.cached} cached), $${spend.usd.toFixed(3)}, failed ${spend.failed}`);
for (const f of out) for (const c of f.cuts) if (c.links.length < 3) console.log(`warning: ${f.id} ${c.cut} has ${c.links.length} links`);
