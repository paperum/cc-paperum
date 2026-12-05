#!/usr/bin/env node
// Makes a one-file HTML form for people, so the model judges can be checked against humans.
// Usage: node evals/zoom/human.js [run=base] [n=30]   ->  evals/zoom/data/human-<run>.html
// The person sees each panel as it plays (a GIF), writes what they understood, and rates it.
// The form saves to the browser as they go, and "Download answers" gives a JSON file for human-score.js.
// Items are a seeded pick of sample 0, mid and end cuts mixed. The task is never shown.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [run = 'base', n = '30'] = process.argv.slice(2);
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const items = JSON.parse(readFileSync(here(`./data/runs/${run}.json`), 'utf8')).items.filter((x) => x.s === 0 && x.img);
let h = 20261205;
const r = () => ((h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 2 ** 32;
const pick = items.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).slice(0, +n).map(([, x]) => x);
const cards = pick.map((x, i) => {
  const gif = readFileSync(x.img.gif).toString('base64');
  return `<section class="card" data-key="${x.key}">
  <h2>${i + 1} of ${pick.length}</h2>
  <img src="data:image/gif;base64,${gif}" alt="ZOOM panel ${i + 1}">
  <label>In 2 to 4 sentences: what does this part of the software do, and what is the task changing or finding in it?
    <textarea name="retell" rows="4"></textarea></label>
  <fieldset><legend>How clear is it? (1 = I could not tell, 5 = clear at once)</legend>${[1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="clear-${i}" value="${v}">${v}</label>`).join('')}</fieldset>
  <fieldset><legend>Would it pull your eye away from the chat? (1 = not at all, 5 = a lot)</legend>${[1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="pull-${i}" value="${v}">${v}</label>`).join('')}</fieldset>
</section>`;
}).join('\n');
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ZOOM panel check</title>
<style>
:root{--bg:#f7f7f5;--fg:#1d1d1f;--card:#fff;--line:#d8d8d4;--acc:#c2560a}
@media (prefers-color-scheme:dark){:root{--bg:#18181b;--fg:#e8e8ea;--card:#222226;--line:#3a3a40;--acc:#f08a3c}}
body{background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,sans-serif;margin:0;padding:24px 16px}
main{max-width:980px;margin:auto}.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px;margin:0 0 24px}
img{max-width:100%;border-radius:6px;display:block;margin:8px 0 12px}textarea{width:100%;box-sizing:border-box;font:inherit;margin-top:4px}
fieldset{border:0;padding:0;margin:12px 0}fieldset label{margin-right:16px}h2{font-size:15px;color:var(--acc);margin:0}
button{font:inherit;padding:10px 18px;border-radius:8px;border:0;background:var(--acc);color:#fff;cursor:pointer}
</style></head><body><main>
<h1>ZOOM panel check</h1>
<p>Each panel sits beside a coding assistant's chat and explains the part of the code it works on. You do not know the task.
Watch each panel once or twice (it loops), then answer. Do not look things up. Your answers are kept in this browser until you download them.</p>
<label>Your initials <input id="who" size="6"></label>
${cards}
<button id="dl">Download answers</button>
</main><script>
const K='zoom-human-${run}';
const save=()=>{const s={who:who.value,items:[...document.querySelectorAll('.card')].map((c,i)=>({key:c.dataset.key,retell:c.querySelector('textarea').value,
 clear:+(c.querySelector('input[name=clear-'+i+']:checked')?.value||0),pull:+(c.querySelector('input[name=pull-'+i+']:checked')?.value||0)}))};
 try{localStorage.setItem(K,JSON.stringify(s))}catch{};return s};
try{const s=JSON.parse(localStorage.getItem(K)||'null');if(s){who.value=s.who||'';document.querySelectorAll('.card').forEach((c,i)=>{const it=s.items[i];if(!it)return;
 c.querySelector('textarea').value=it.retell;for(const k of['clear','pull'])if(it[k])c.querySelector('input[name='+k+'-'+i+'][value="'+it[k]+'"]').checked=true})}}catch{}
document.addEventListener('input',save);
dl.onclick=()=>{const s=save();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({run:'${run}',...s},null,1)],{type:'application/json'}));
 a.download='zoom-human-${run}-'+(s.who||'anon')+'.json';a.click()};
</script></body></html>`;
writeFileSync(here(`./data/human-${run}.html`), html);
console.log(`${pick.length} panels -> evals/zoom/data/human-${run}.html (${(html.length / 1e6).toFixed(1)} MB)`);
