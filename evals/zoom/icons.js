#!/usr/bin/env node
// Can a person tell what each part picture shows? Each picture is drawn alone, with no name, as the pane draws it.
// Usage: node evals/zoom/icons.js [--variant mod/hooks] [--name work] [--samples 2]
// For every picture, per sample:
//   guess  the judge says in a few words what it sees (no list given); a second ask grades the guess
//          against the picture's meaning in PICS: yes = 1, part = 0.5
//   pick   the judge picks the picture's name from the full list. A wrong pick shows what it is mistaken for.
//   look   a strict 1-5 model rating of how clean it looks. Printed only: on 2026-12-05 it found 0 of the 8 pictures a
//          person called strange (chance: about 1), so it does not flag anything.
//   human  icons-human.json: the pictures people called strange, each by the hash of the drawing they saw. The flag
//          holds while that drawing is unchanged; a redrawn one is shown as "redrawn: needs a human look".
// A picture is flagged when its guess score is below 0.5, a pick is wrong, or a person called this drawing strange.
// Writes evals/zoom/results/icons-<name>.json.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ask, json, spend } from './llm.js';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const dir = arg('variant', 'mod/hooks');
const name = arg('name', 'work');
const samples = Number(arg('samples', 2));
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const base = new URL(dir.endsWith('/') ? dir : dir + '/', pathToFileURL(process.cwd() + '/'));
const { Canvas } = await import(new URL('canvas.js', base).href);
const { pic, PICS } = await import(new URL('pic.js', base).href);
const { ICONS } = await import(new URL('icons.js', base).href);

const JUDGE = 'sonnet';
const SYS = 'You judge pictures for a study. You answer with JSON only, no other text.';
const names = Object.keys(PICS).filter((n) => ICONS[n]);

// One image per picture. The file name holds a hash of the drawing, so a redrawn picture is never read from the cache.
const media = here('./data/media/icons/');
mkdirSync(media, { recursive: true });
const img = {}, hash = {};
const jobs = names.map((n) => {
  const cv = new Canvas(16, 8);
  pic(cv, 2, 1, n);
  hash[n] = createHash('sha1').update(JSON.stringify(ICONS[n])).digest('hex').slice(0, 10);
  img[n] = `${media}${n}-${hash[n]}.png`;
  return { out: img[n], frames: [cv.lines(true)], cols: 1 };
});
const py = spawnSync('python3', [here('./png.py')], { input: JSON.stringify(jobs) });
if (py.status !== 0) throw new Error('png.py failed: ' + py.stderr);

let human = {};
try { human = JSON.parse(readFileSync(here('./icons-human.json'), 'utf8')).strange ?? {}; } catch {}
const list = names.map((n) => `${n} (${PICS[n]})`).join('\n');
const rows = await Promise.all(names.map(async (n) => {
  const per = await Promise.all(Array.from({ length: samples }, async (_, s) => {
    const salt = `i${s}`;
    const g = await ask(JUDGE, [
      'The image shows one small pixel-art picture, 12 x 12 pixels, as a terminal draws it. It stands for one part of a',
      'diagram about software. What does it show? Name the object in 1 to 4 words, as a person would on first sight.',
      'Answer: {"guess": "<1-4 words>"}',
    ].join('\n'), { system: SYS, images: [img[n]], salt });
    const guess = g.ok ? String(json(g.text)?.guess ?? '') : '';
    const m = guess ? await ask(JUDGE, [
      `A picture was drawn to show: ${PICS[n]}.`, `A viewer who saw it said it shows: "${guess}".`,
      'Did the viewer see the intended object? "yes" = the same object or a close one. "part" = related but not it. "no" = something else.',
      'Answer: {"match": "yes"|"part"|"no"}',
    ].join('\n'), { system: SYS, salt }) : undefined;
    const mv = m?.ok ? json(m.text)?.match : 'no';
    const p = await ask(JUDGE, [
      'The image shows one small pixel-art picture, 12 x 12 pixels. Which picture from this list is it?', list,
      'Answer: {"pick": "<name>"}',
    ].join('\n'), { system: SYS, images: [img[n]], salt });
    const pick = p.ok ? String(json(p.text)?.pick ?? '').trim().toLowerCase() : '';
    const l = await ask(JUDGE, [
      'The image shows one small pixel-art icon, 12 x 12 pixels, drawn with half-block characters in a terminal. It will',
      'sit beside other icons in a panel. Rate how it looks. Be strict: compare it with a good, hand-made 16-bit icon set.',
      '5 = clean and natural, a designer would ship it. 3 = clear but plain or a bit off. 1 = strange, messy or broken.',
      'Look for: odd shapes, broken lines, noise, stray pixels, flat or wrong colors, poor proportions, too much empty space.',
      'Answer: {"look": <1-5>, "odd": "<what looks off, max 12 words, or empty>"}',
    ].join('\n'), { system: SYS, images: [img[n]], salt });
    const lj = l.ok ? json(l.text) : undefined;
    return { guess, guessScore: mv === 'yes' ? 1 : mv === 'part' ? 0.5 : 0, pick, look: Number.isFinite(lj?.look) ? lj.look : 1, odd: String(lj?.odd ?? '') };
  }));
  const guess = per.reduce((a, x) => a + x.guessScore, 0) / per.length;
  const picked = per.filter((x) => x.pick === n).length / per.length;
  const look = per.reduce((a, x) => a + x.look, 0) / per.length;
  process.stdout.write('.');
  return { name: n, guess, picked, look, hash: hash[n], human: human[n] === undefined ? '' : human[n] === hash[n] ? 'strange' : 'redrawn: needs a human look',
    flagged: guess < 0.5 || picked < 1 || human[n] === hash[n], odd: per.map((x) => x.odd).filter(Boolean), guesses: per.map((x) => x.guess), mistakenFor: per.map((x) => x.pick).filter((x) => x !== n) };
}));
console.log();

mkdirSync(here('./results/'), { recursive: true });
writeFileSync(here(`./results/icons-${name}.json`), JSON.stringify({ name, dir, samples, at: new Date().toISOString(), rows }, null, 1) + '\n');
rows.sort((a, b) => b.flagged - a.flagged || a.look - b.look || a.guess + a.picked - (b.guess + b.picked));
console.log(`\n${name}: ${rows.length} pictures, ${rows.filter((r) => r.flagged).length} flagged   (guess = named without a list, pick = chosen from the list)\n`);
for (const r of rows) console.log(`${r.flagged ? '✗' : ' '} ${r.name.padEnd(9)} look ${r.look.toFixed(1)}  guess ${r.guess.toFixed(2)}  pick ${r.picked.toFixed(2)}   seen as: ${r.guesses.join(' / ')}${r.mistakenFor.length ? `   picked: ${r.mistakenFor.join(', ')}` : ''}${r.human ? `   HUMAN: ${r.human}` : ''}${r.odd.length ? `\n            odd: ${r.odd.join(' | ')}` : ''}`);
// How far the look judge agrees with people, on the drawings people saw: of those they called strange, how many
// are among the lowest looks.
const seen = Object.keys(human).filter((n) => human[n] === hash[n]);
if (seen.length) {
  const low = new Set(rows.slice(0, seen.length).map((r) => r.name));
  const hit = seen.filter((n) => low.has(n));
  console.log(`\nlook judge vs people: ${hit.length} of ${seen.length} strange drawings among the ${seen.length} lowest looks (chance: about ${(seen.length ** 2 / rows.length).toFixed(1)}).`);
}
const mean = (k) => rows.reduce((a, r) => a + r[k], 0) / rows.length;
console.log(`mean look ${mean('look').toFixed(2)}, mean guess ${mean('guess').toFixed(2)}, mean pick ${mean('picked').toFixed(2)}   model calls ${spend.calls} (+${spend.cached} cached), $${spend.usd.toFixed(2)}`);
