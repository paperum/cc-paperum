#!/usr/bin/env node
// Improve icons with the eval: Opus redraws an icon, the eval (a model imitating ~30 people) scores each version,
// the best version is kept, and Opus tries again with what "people" saw.
// Score = share of people whose name points to the intended idea (intended); ties -> agreement on one meaning.
// Usage: node evals/recognize/icons_improve.js [--icons a,b,c [--merge 1] | --misread 1] [--rounds 3] [--versions 4] [--artist opus]
// Writes results/icons-improve.json and results/icons-improve.html (before / after). Does not change icons/.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ask, json, spend } from '../zoom/llm.js';
import { crowd, scoreAll } from './icons_lib.js';

const args = {};
for (let k = 2; k < process.argv.length; k += 2) args[process.argv[k].replace(/^--/, '')] = process.argv[k + 1];
const ROUNDS = Number(args.rounds ?? 3), VERSIONS = Number(args.versions ?? 4), artist = args.artist ?? 'opus';
const HERE = fileURLToPath(new URL('.', import.meta.url));
const PY = `${process.env.HOME}/research-data/venv-recognize/bin/python`;
const WORK = `${process.env.HOME}/research-data/icons/improve`;
mkdirSync(WORK, { recursive: true });

const { palette, icons } = JSON.parse(execFileSync(PY, ['-I', `${HERE}icons_grid.py`, 'dump'], { maxBuffer: 1 << 24 }).toString());
let names = args.icons?.split(',');
if (!names) {
  const rows = JSON.parse(readFileSync(`${HERE}results/icons-crowd-haiku.json`, 'utf8')).rows.filter((r) => r.score);
  names = (args.misread ? rows.filter((r) => !r.sameIntended) : rows.filter((r) => r.score.agree < 80)).map((r) => r.name);
}
names = names.filter((n) => icons[n]);
console.error(`${names.length} icons: ${names.join(', ')}`);

const render = (grids) => {
  const f = `${WORK}/grids-${process.pid}-${Math.random().toString(36).slice(2)}.json`;
  writeFileSync(f, JSON.stringify(grids));
  execFileSync(PY, ['-I', `${HERE}icons_grid.py`, 'render', f, WORK]);
};
const valid = (g) => Array.isArray(g) && g.length === 12 && g.every((r) => typeof r === 'string' && r.length === 12 && [...r].every((c) => c === '.' || palette[c]));
const pal = Object.entries(palette).map(([k, v]) => `${k}=${v}`).join(' ');
const names3 = (n) => Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, c]) => `${k} ${c}`).join(', ');

async function evaluate(name, keys) {  // keys of rendered PNGs in WORK
  const items = await Promise.all(keys.map(async (k) => ({ key: k, name, names: await crowd(`${WORK}/${k}.png`) })));
  await scoreAll(items);
  return items;
}
const better = (a, b) => a.score.intended > b.score.intended || (a.score.intended === b.score.intended && a.score.meaning > b.score.meaning);

async function improve(name) {
  render({ [`${name}-0`]: icons[name] });
  let [best] = await evaluate(name, [`${name}-0`]);
  best.grid = icons[name];
  const start = best, history = [];
  for (let round = 1; round <= ROUNDS; round++) {
    const prompt = `You draw tiny icons for a computer terminal: 12 x 12 pixels, shown on a dark grey background (#1e1e1e).
The icon must make people think of the idea "${name}". It should read at a glance, at small size.
Draw with these colour letters only, "." = empty (background): ${pal}
Current best version (rows top to bottom), shown in the image:
${best.grid.join('\n')}
When about 30 people see it, they say: ${names3(best.names)}.
${best.score.intended}% of them name something that points to "${name}". Make that share higher.
Think about what goes wrong, and use the most common, familiar symbol for "${name}". Bold shapes, strong contrast,
no tiny detail. Draw ${VERSIONS} clearly different versions (different symbols or layouts, not small tweaks).
Reply with JSON only: {"versions": [[12 strings of 12 letters], ...]}`;
    const r = await ask(artist, prompt, { system: 'You are a pixel-art icon designer. Answer with JSON only.', images: [`${WORK}/${best.key}.png`], salt: `improve-${round}` });
    const grids = (r.ok ? json(r.text)?.versions ?? [] : []).filter(valid).slice(0, VERSIONS);
    if (!grids.length) { history.push({ round, error: r.ok ? 'no valid grid' : r.reason }); continue; }
    const keys = grids.map((_, i) => `${name}-${round}-${i}`);
    render(Object.fromEntries(keys.map((k, i) => [k, grids[i]])));
    const items = await evaluate(name, keys);
    items.forEach((it, i) => { it.grid = grids[i]; });
    history.push({ round, versions: items.map((it) => ({ key: it.key, score: it.score, names: it.names, grid: it.grid })) });
    for (const it of items) if (better(it, best)) best = it;
  }
  const pick = ({ key, score, names, grid }) => ({ key, score, names, grid });
  console.error(`${name}: ${start.score.intended}% -> ${best.score.intended}% (${best.score.top})`);
  return { name, before: pick(start), after: pick(best), history };
}

// --merge 1: keep earlier results for icons not run now
const results = args.merge ? JSON.parse(readFileSync(`${HERE}results/icons-improve.json`, 'utf8')).results.filter((r) => !names.includes(r.name)) : [];
await Promise.all(names.map(async (n) => { try { results.push(await improve(n)); } catch (e) { console.error(n, 'failed:', e.message); } }));
results.sort((a, b) => (b.after.score.intended - b.before.score.intended) - (a.after.score.intended - a.before.score.intended));
writeFileSync(`${HERE}results/icons-improve.json`, JSON.stringify({ artist, rounds: ROUNDS, versions: VERSIONS, spend, results }, null, 1));

// Before / after page
const img = (k) => `data:image/png;base64,${readFileSync(`${WORK}/${k}.png`).toString('base64')}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cell = (v, label) => `<div class="v"><img src="${img(v.key)}" alt=""><div class="s ${v.score.intended >= 80 ? 'yes' : v.score.intended >= 50 ? 'mid' : 'no'}">${v.score.intended.toFixed(0)}%</div><div class="l">${label}</div><small>${esc(names3(v.names))}</small></div>`;
const improved = results.filter((r) => r.after.key !== r.before.key).length;
const page = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Icon redraws</title><style>
:root{--bg:#fafaf7;--fg:#1d1d1b;--muted:#6b6b66;--card:#fff;--line:#e4e4de;--yes:#1f7a4d;--mid:#a86b00;--no:#b3402e}
@media (prefers-color-scheme:dark){:root{--bg:#161615;--fg:#ececea;--muted:#9a9a94;--card:#21211f;--line:#33332f;--yes:#5cc28d;--mid:#e0a43c;--no:#ef7f6b}}
body{background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,sans-serif;padding:24px 16px;max-width:1100px;margin:auto}
h1{font-size:24px;margin:0 0 6px} p{color:var(--muted);max-width:760px}
.row{display:grid;grid-template-columns:120px 1fr 1fr;gap:12px;align-items:start;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;margin:10px 0}
.name{font-weight:700;font-size:17px;padding-top:8px} .v{display:grid;grid-template-columns:96px 1fr;column-gap:10px}
.v img{width:96px;height:96px;image-rendering:pixelated;border-radius:6px;grid-row:span 3} .s{font-size:20px;font-weight:700}
.l{color:var(--muted);font-size:12px} small{color:var(--muted);font-size:12px}
.yes{color:var(--yes)} .mid{color:var(--mid)} .no{color:var(--no)}
@media (max-width:600px){.row{grid-template-columns:1fr}}
</style></head><body><h1>Icon redraws</h1>
<p>Opus redrew each icon ${ROUNDS} times (${VERSIONS} versions each time). The score is the share of about 30 people who would name something that
means the icon's idea, as imitated by the eval. ${improved} of ${results.length} icons got a better version. Nothing in icons/ was changed.</p>
${results.map((r) => `<div class="row"><div class="name">${esc(r.name)}</div>${cell(r.before, 'before')}${cell(r.after, r.after.key === r.before.key ? 'no better version' : 'after')}</div>`).join('\n')}
</body></html>`;
writeFileSync(`${HERE}results/icons-improve.html`, page);
console.log(JSON.stringify({ icons: results.length, improved, spend }));
