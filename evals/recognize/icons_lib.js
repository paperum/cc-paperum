// Shared icon eval: a model imitates ~30 people naming a 12x12 icon; a grader judges which names agree.
//   meaning  = share of names with the same meaning as the most common name (do people agree on ONE meaning?)
//   intended = share of names that point to the icon's intended idea (money: coin, dollar)
import { ask, json } from '../zoom/llm.js';

// Where the icon is seen. People read an icon through its context: in a coding tool a curved arrow is "undo", not "return".
export const CONTEXT = 'The icon appears in Claude Code, a terminal app where developers write code with an AI assistant.';
export const Q = (context = CONTEXT) => `About 30 English speakers each see this small pixel-art icon${context ? '' : ', as it appears in a computer terminal,'} and name what
it shows, with one word or a short name.${context ? `\nContext: ${context} The people are developers who use it.` : ''} Predict their answers: list the names they would give and how many people give
each (counts add to 30).
Reply: {"names": {"name": count, ...}}`;
export const RULE = `Two people named the same small picture. The first name is the most common one.
For each line: does the second name MEAN the same thing as the first?
YES: synonym, spelling, plural or regional variant, or a more exact name for the same thing ("tick"/"checkmark",
"page"/"document", "cog"/"gear", "magnifier"/"magnifying glass", "pc"/"computer").
NO: a broader name ("gear"/"icon", "tick"/"symbol"), a different thing ("clock"/"timer" is YES, "clock"/"compass" is NO),
or a part or something nearby.
Judge every line by these rules alone, the same way each time.`;
// Icons stand for an idea: a name agrees when it points a viewer to the icon's intended meaning (money: coin, dollar).
export const RULE_INTENDED = `An icon is meant to show the idea named first. A person who saw the icon gave the second name.
For each line: does the second name point to the SAME idea as the first?
YES when the second name is the idea itself, a synonym, or a common object or symbol that stands for it:
("money"/"coin", "money"/"dollar", "idea"/"lightbulb", "fail"/"X", "done"/"checkmark", "search"/"magnifying glass",
"settings"/"gear", "time"/"clock", "bug"/"ladybug", "model"/"robot", "home"/"house", "loop"/"refresh arrows").
NO when it is a different idea ("money"/"button", "umbrella"/"mushroom", "brain"/"heart", "time"/"compass").
Judge every line by these rules alone, the same way each time.`;

const norm = (w) => String(w).toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
export const key = (a, b) => `${norm(a)}\t${norm(b)}`;
export const same = new Map(), sameIdea = new Map();
export const topOf = (c) => Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0];

// Each pair is graded twice (different order); a third grade breaks ties.
export async function grade(pairs, { grader = 'sonnet', intended = false, context = CONTEXT } = {}) {
  const store = intended ? sameIdea : same, tag = intended ? 'i' : 'g';
  const rule = (intended ? RULE_INTENDED : RULE) + (context ? `\nContext: ${context} Judge the names as they would be meant there.` : '');
  const todo = [...new Set(pairs.map(([a, b]) => key(a, b)))].filter((k) => !store.has(k));
  for (const k of todo) { const [a, b] = k.split('\t'); if (a === b) store.set(k, true); }
  const rest = todo.filter((k) => !store.has(k));
  const one = async (keys, run) => {
    const out = new Map(); const batches = [];
    for (let i = 0; i < keys.length; i += 40) batches.push(keys.slice(i, i + 40));
    await Promise.all(batches.map(async (batch) => {
      const list = batch.map((k, i) => { const [a, b] = k.split('\t'); return `${i}. "${a}" / "${b}"`; }).join('\n');
      const r = await ask(grader, `${rule}\n${list}\nReply: {"yes": [line numbers that are yes]}`,
        { system: 'You compare names. Answer with JSON only.', salt: `icons-${tag}${run}` });
      if (!r.ok) throw new Error(`grader failed: ${r.reason}`);  // never score with a missing grade
      const yes = new Set(json(r.text)?.yes ?? []);
      batch.forEach((k, i) => out.set(k, yes.has(i)));
    }));
    return out;
  };
  const g1 = await one(rest, 1), g2 = await one([...rest].reverse(), 2);
  const split = rest.filter((k) => g1.get(k) !== g2.get(k));
  const g3 = split.length ? await one(split, 3) : new Map();
  for (const k of rest) store.set(k, g1.get(k) === g2.get(k) ? g1.get(k) : g3.get(k));
}

export async function crowd(png, { model = 'haiku', salt = '', context = CONTEXT } = {}) {
  const r = await ask(model, Q(context), { system: 'You predict how people name things. Answer with JSON only.', images: [png], salt });
  if (!r.ok) throw new Error(`crowd failed: ${r.reason}`);
  return json(r.text)?.names ?? null;
}

// Scores need grade() to have run on these names first (scoreAll does both).
export function scoreNames(name, names) {
  const ents = Object.entries(names).map(([n, c]) => [n, Number(c)]).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]);
  const total = ents.reduce((s, [, c]) => s + c, 0), top = ents[0][0];
  const pct = (f) => +(100 * ents.filter(([n]) => f(n)).reduce((s, [, c]) => s + c, 0) / total).toFixed(1);
  const meaning = pct((n) => same.get(key(top, n))), intended = pct((n) => sameIdea.get(key(name, n)));
  return { top, meaning, intended, agree: Math.max(meaning, intended), sameIntended: !!sameIdea.get(key(name, top)), word: +(100 * ents[0][1] / total).toFixed(1) };
}

// items: [{name, names}] -> grades all pairs in one go, then scores each
export async function scoreAll(items, opts = {}) {
  const ok = items.filter((i) => i.names && Object.keys(i.names).length);
  await grade(ok.flatMap((i) => Object.keys(i.names).map((n) => [topOf(i.names), n])), opts);
  await grade(ok.flatMap((i) => Object.keys(i.names).map((n) => [i.name, n])), { ...opts, intended: true });
  for (const i of ok) i.score = scoreNames(i.name, i.names);
  return items;
}
