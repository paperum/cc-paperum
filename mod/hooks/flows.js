// The flow language: one-cell symbols that draw how Claude Code works, and the 15 flow families
// found in 573 episodes of real session notes).
// 17 symbols came from that grouping; 3 more (owner, task break, thread stub) fill its gaps:
// who acts, where a new task starts, and a thread that goes on in another episode.
// Each family has a tile: two symbols and a word on its own color. The tile won the sign eval
// (evals/facts/familysigns.mjs run v3: 14/15 named right alone, nice 7.3, cool 8.7; one-cell signs 4/15).
// It also stands out (evals/facts/signs.mjs run v8): at a blurred glance a tile is 3.5x louder than any
// other spot of its size (never under 2.4x), and Sonnet names which tile it is 8/8; a one-cell glyph is
// 0.43x (quieter than the words around it) and 0/8. Bright or two-row tiles are louder but much less nice.
// No emoji (user, 2026-12-02): only symbols with a text glyph in Menlo or Apple Symbols.
import { Canvas } from './canvas.js';
import { plainStep } from './page.js';

// The color of each symbol. Base colors only, so the picture follows the theme; never plain white.
const INK = {
  '○': 'cyan', '■': 'yellow', '▶': 'green', '◆': 'magenta', '✕': 'red', '☺': 'bold', '⚑': 'blue',
  '✓': 'green', '✗': 'red', '~': 'yellow', '°': 'dim', '!': 'bold red', '$': 'yellow', '▣': 'cyan',
  '↺': 'bold', '║': 'bold', '…': 'bold magenta',
  '→': 'dim', '┬': 'dim', '├': 'dim', '└': 'dim', '(': 'dim', ')': 'dim',
};

// The 15 families: [two symbols, word, name, rough episode count, 256-color tile, drawing rows].
// In a drawing, {n} is family n folded into one step, drawn as its tile.
export const FLOW_FAMILIES = [
  ['⊞✓', 'build', 'Build and verify', 160, 25, [
    '○ → (■ → ▶ ◆) ┬ ✗  → ■fix ↺',
    '              └ ✓° → ✕fix → ▶ ◆✗ → ■fix → ⚑']],
  ['✗⇧', 'ship', 'Failure triage and ship', 16, 28, [
    '▶suite ◆✗ → (▶rerun ┬ ✗ at HEAD → °',
    '                    ├ ✓ alone   → ~',
    '                    └ mine      → ■fix)↺each → ▶suite ◆✓° → ⚑commit → ⚑push //']],
  ['✗⌕', 'debug', 'Root-cause hunt', 66, 124, [
    '◆✗ → (○ → ◆guess ✗)↺ → ◆cause ┬ ours → ■fix → ▶ ◆✓',
    '                              └ °    → ⚑note']],
  ['★↻', 'eval', 'Eval loop', 120, 90, [
    '■fixture → ▶control ◆✓ ◆✗ → (▶║×3 $ → ◆score ┬ ✓    → ⚑README',
    '                                             ├ ✗    → {3} → ■fix ↺',
    '                                             ├ ~    → ▶repeat ↺',
    '                                             └ dead → ✕idea)']],
  ['≶★', 'bench', 'Measure and pick', 37, 130, [
    '○measure → ■harness → (■variant → ▶ $ → ◆score ◆parity)↺ → ◆best → {1}']],
  ['◔↻', 'watch', 'Long-run watch and resume', 57, 30, [
    '…▣ → ▶run $≤20 → (○watch)↺ ┬ ✓ done → ◆score',
    '║ other work {1}    ├ !      → ✕stop → (○probe)↺ → ↺▣',
    '                           ├ ✗ bug  → ✕stop → {3} → ■fix → ↺▣',
    '                           └ $ cap  → ✕stop → ↺▣ …']],
  ['⋔⊕', 'fanout', 'Fan-out, fan-in', 6, 55, [
    '‹me› ■brief → ▶║×3 → (◆each as it lands)↺ → ◆all ✓ → ■merge → ▶full',
    '║‹a1› ○ → ■ → ◆✓',
    '║‹a2› ○ → ■ → ◆✓',
    '║‹a3› ○ → ◆✗ → ■ → ◆✓',
    '║‹me› ■harness']],
  ['≡✓', 'audit', 'Faithfulness audit', 23, 61, [
    '○target\'s rules → (○layer → ◆ ┬ ✓ match → next layer',
    '                             └ ✗ → ○confirm ┬ real  → ⚑defect',
    '                                            └ false → ✕drop)↺ → ⚑report']],
  ['⌕§', 'source', 'Source hunt', 30, 94, [
    '○data → ◆leads → (○fetch ┬ ! blocked → ○other route ↺',
    '                         └ ◆ ┬ ✓ → keep',
    '                             └ ✗ → ✕drop)↺ → ⚑write-up   (all ✗ → ☺ pivot)']],
  ['⇣☰', 'gather', 'Gather and report', 20, 23, [
    '○list → (○║×n fetch ┬ ✓)↺ until enough → ■report → ◆length → ■trim → ⚑',
    '                    └ ! → ○fallback ↺']],
  ['◐◉', 'render', 'Render, look, fix', 60, 133, [
    '(■ → ▶render → ○look ┬ ✓ → next part)↺ → ⚑publish',
    '                     └ ✗ → ✕undo or ■fix ↺']],
  ['⇄↻', 'replay', 'Live test loop', 22, 166, [
    '‹you› ☺! tried it',
    '‹me›  → ○their session → ◆fault → ■fix → ▶◆ tests → ▶restart → ▶replay ↺']],
  ['¶✎', 'write', 'Section-by-section write-up', 20, 58, [
    '○context → ■outline → (■section)↺×n → ◆numbers → ○preview ┬ ✓ → ⚑publish',
    '                                                          └ ✗ → ■fix ↺']],
  ['⊘✓', 'guard', 'Guarded action', 23, 88, [
    '! risky → ○scope → ▣backup → ◆proof ┬ proven   → ✕delete → ⚑freed',
    '                                    ├ unsure   → ° leave out',
    '                                    ├ blocked  → ■same change, safer way',
    '                                    └ needs OK → ☺? ask']],
  ['⏚⌁', 'setup', 'Setup and bring-up', 12, 66, [
    '○needs → ☺? choices → (■install/start → ◆ ┬ ✓)↺ → ▶smoke ◆✓ → {4}',
    '                                          └ ✗! → ■patch env ↺']],
];

/** Family n's tile (1-based): its text and color. */
export function flowTile(n) {
  const [pair, word, , , bg] = FLOW_FAMILIES[n - 1];
  return [` ${pair} ${word} `, `bold x231 on-x${bg}`];
}

export const FLOW_SYMBOLS = [
  ['Steps', [['○', 'look'], ['■', 'make'], ['▶', 'run'], ['◆', 'check'], ['✕', 'end a path'], ['☺', 'user'], ['⚑', 'record']]],
  ['Links', [['→', 'next'], ['( )↺', 'repeat'], ['┬├└', 'branch'], ['║', 'in parallel']]],
  ['Marks', [['✓✗~', 'pass, fail, noisy'], ['°', 'old, not mine'], ['!', 'blocked'], ['$', 'cost'], ['▣', 'saved state']]],
  ['Lanes', [['‹who›', 'owner of a lane'], ['//', 'a new task starts'], ['…', 'thread goes on elsewhere']]],
  ['Family', [['{1}', 'a whole family folded into one step; each family below has its tile']]],
];

// A whole session in the language: tasks joined by //, each family folded into its tile.
export const FLOW_SESSION = [
  '‹you› ☺ task 1  ‹me› {1} → {2} //',
  '‹you› ☺ task 2  ‹me› {6} ┬ ✓ → {4}',
  '                                └ ! → ☺? key …',
  '‹you› ☺ task 3  ‹me› {7} ║‹a1› {9} ║‹a2› {10} → {13} → ⚑',
];

// One row of a drawing, each symbol in its color; the words stay plain. Returns the x after it.
export function ink(cv, x, y, s) {
  const chars = [...s];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    // A model writes the live lines (flowsPrompt): an open ‹ or { without its end is drawn as a plain char.
    if (ch === '‹' && chars.indexOf('›', i) > i) {
      // An owner tag ‹…› is one color as a whole.
      const end = chars.indexOf('›', i);
      const tag = chars.slice(i, end + 1).join('');
      cv.put(x, y, tag, 'bold cyan');
      x += end + 1 - i;
      i = end;
    } else if (ch === '{' && FLOW_FAMILIES[Number(chars.slice(i + 1, chars.indexOf('}', i)).join('')) - 1] && chars.indexOf('}', i) > i + 1) {
      // {n}: family n folded, drawn as its tile.
      const end = chars.indexOf('}', i);
      const [text, color] = flowTile(Number(chars.slice(i + 1, end).join('')));
      cv.put(x, y, text, color);
      x += text.length;
      i = end;
    } else if (ch === '/' && chars[i + 1] === '/') {
      cv.put(x, y, '//', 'bold red');
      x += 2;
      i++;
    } else {
      cv.put(x, y, ch, INK[ch] ?? '');
      x++;
    }
  }
  return x;
}

// The live block (user, 2026-12-03): the session read in batches of FLOW_BATCH rows. The model finds the
// families of work in a batch and draws each as its tile and one line; a last family that does not end in
// the batch is left out, and the next batch starts at its first row. Every 30 s the block shows the next batch.
// rows: the batch, oldest first: 'ASKED: …' for a prompt of the person, else a step in plain words.
// first: the log row number of rows[0].
export const FLOW_BATCH = 50;
export const FLOWS_H = 100;
export function flowsPrompt(rows, first = 1) {
  const symbols = FLOW_SYMBOLS.map(([group, items]) => `${group}: ${items.map(([s, what]) => `${s} ${what}`).join(', ')}`).join('\n');
  const families = FLOW_FAMILIES.map(([pair, word, name, , , rows], k) => `{${k + 1}} ${pair} ${word}: ${name}\n${rows.join('\n')}`).join('\n\n');
  return [
    'A flow language for how Claude Code works. Its symbols:',
    symbols,
    '',
    'Its 15 flow families, each drawn in the language:',
    families,
    '',
    'What Claude Code did in this session, oldest first, one numbered row per step (ASKED: is a prompt from the person):',
    rows.map((s, i) => `${first + i}. ${s}`).join('\n'),
    '',
    'Goal: the families of work in these rows, oldest first, each drawn in the language as at most 6 short steps, every step with the numbers of the log rows it comes from. ' +
      'Leave out a last family that does not end within these rows, and give its first row as next (null when the last family ends here).',
    'Give each family an "about": at most 6 plain words naming what that work was about (for example "NOW block JSON error"), no symbols.',
    'Answer as JSON only: {"lines":[{"family":<1-15>,"about":"<plain words>","steps":[{"draw":"<one step in the language>","rows":[<log row numbers>]}]}],"next":<row number or null>}',
  ].join('\n');
}

/** One step of the log: the step in plain words and its result, so a ✓ or ✗ in a line can be true.
 *  (Eval f1, f2: without results 47 of 71 false lines drew a ✓ or ✗ the log could not show.) */
export function flowStep(tool, f, failed) {
  return plainStep(tool, f).slice(0, 120) + (failed ? ' → failed' : tool === 'Bash' ? ' → ok' : '');
}

/** The first balanced {...} in the text that is valid JSON. The old cut (first "{" to last "}") broke when the
 *  reply had a "{" or "}" outside the JSON, e.g. a note after it ("Expected '}'", 2026-12-03). Throws when none. */
function firstJsonObject(text) {
  let err;
  for (let s = text.indexOf('{'); s !== -1; s = text.indexOf('{', s + 1)) {
    let depth = 0, inStr = false;
    for (let i = s; i < text.length; i++) {
      const c = text[i];
      if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) {
        try { return JSON.parse(text.slice(s, i + 1)); } catch (e) { err ??= e; }
        break;
      }
    }
  }
  throw err ?? new Error('no JSON object in the reply');
}

/** The model's answer for a batch of rows first..last: { lines: [family, line][], next }; throws when broken.
 *  A step that names no row of the batch is dropped, so a line draws only logged work.
 *  (Eval f1-f4s: free lines padded the family's drawing; 50 of 120 lines drew a step that did not happen.)
 *  next: the first row of the next batch, the left-out family's first row, else last + 1. */
export function fitFlowLines(text, first, last) {
  const j = firstJsonObject(text);
  const inBatch = (r) => Number.isInteger(r) && r >= first && r <= last;
  // Each line: [family, its steps joined, the first log row it comes from] (the row puts it in time order
  // with the person's asks, 2026-12-03).
  const lines = (j.lines ?? [])
    .map((l) => {
      const kept = (Array.isArray(l.steps) ? l.steps : []).filter((s) => Array.isArray(s?.rows) && s.rows.length && s.rows.every(inBatch));
      const steps = kept.map((s) => String(s.draw ?? '').split('\n').join(' ').trim()).filter(Boolean).join(' → ');
      const about = String(l.about ?? '').split('\n').join(' ').trim().split(' ').slice(0, 8).join(' ');
      const line = steps && about ? `${about}: ${steps}` : steps;
      return [Number(l.family), line, Math.min(...kept.flatMap((s) => s.rows))];
    })
    .filter(([n, line]) => FLOW_FAMILIES[n - 1] && line);
  // next = first: no family ends in the batch; the caller waits for more rows or moves on.
  const next = inBatch(j.next) ? j.next : last + 1;
  return { lines, next };
}

/** A session transcript (.jsonl text) as the rows the live block reads, oldest first:
 *  'ASKED: …' for a prompt of the person, else a main-agent step in plain words with its result (flowStep). */
export function flowRows(jsonl) {
  const rd = flowReader();
  rd.add(jsonl + '\n');
  return rd.rows();
}

/** flowRows in parts, for a transcript too big for one read (the mod reads at most 4 MiB at a time; a long
 *  session's transcript was 132 MB, 2026-12-03). add() takes the next text; a cut line waits for its end. */
export function flowReader() {
  const items = []; // [row] for a prompt, [plain step, tool, tool_use id] for a step
  const failed = new Set();
  let carry = '';
  return {
    add(text) {
      const lines = (carry + text).split('\n');
      carry = lines.pop() ?? '';
      for (const l of lines) {
        let j;
        try { j = JSON.parse(l); } catch { continue; }
        // The summary written when the context ran out is not a prompt of the person (2026-12-03).
        if (j.isSidechain || j.isMeta || j.isCompactSummary) continue;
        const c = j.message?.content;
        if (Array.isArray(c)) for (const b of c) if (b.type === 'tool_result' && b.is_error) failed.add(b.tool_use_id);
        // A prompt is a string, or a list of parts (text with a pasted image): its text parts.
        const raw = typeof c === 'string' ? c : Array.isArray(c) ? c.filter((b) => b.type === 'text').map((b) => b.text).join(' ') : '';
        // Pasted text comes inside a pasted_content tag: the tag showed as if typed (2026-12-03). The opening
        // tag becomes "[pasted]", the closing one goes.
        const said = unpaste(raw).trim();
        if (j.type === 'user' && !said.startsWith('<') && said.length > 3) items.push(['ASKED: ' + said.split('\n').join(' ').slice(0, 200)]);
        if (j.type === 'assistant' && Array.isArray(c)) for (const b of c) if (b.type === 'tool_use') items.push([plainStep(b.name, b.input ?? {}).slice(0, 120), b.name, b.id]);
      }
    },
    // The same result words as flowStep, read when the rows are asked for: a failure may come later.
    rows: () => items.map(([s, tool, id]) => (tool === undefined ? s : s + (failed.has(id) ? ' → failed' : tool === 'Bash' ? ' → ok' : ''))),
  };
}

// A line cut into rows of at most n chars, at ' → ' where it can.
function wrap(line, n) {
  const out = [];
  let row = '';
  for (const part of line.split(' → ')) {
    const add = row ? row + ' → ' + part : part;
    if ([...add].length <= n || !row) row = add;
    else { out.push(row + ' →'); row = part; }
  }
  if (row) out.push(row);
  return out.map((r) => [...r].slice(0, n).join(''));
}

/** The NOW block alone, w columns wide: a batch's families, each its tile with its line wrapped under it.
 *  batch null: it waits for work. Shown on the flows page and under the task page (the person, 2026-12-03). */
// Each pasted_content tag (with or without a backslash or slash after "<") cut out: an opening tag becomes
// "[pasted] ", a closing one nothing.
function unpaste(s) {
  let out = '', i = 0;
  for (;;) {
    const at = s.indexOf('pasted_content', i);
    const lt = at < 0 ? -1 : s.lastIndexOf('<', at);
    const gt = at < 0 ? -1 : s.indexOf('>', at);
    if (at < 0 || lt < i || at - lt > 2 || gt < 0) return out + s.slice(i);
    const closing = s.slice(lt + 1, at).includes('/');
    out += s.slice(i, lt) + (closing ? '' : '[pasted] ');
    i = gt + 1;
  }
}

/** The short form of a person's request, for the log's ☺ line (user 2026-12-03: "can we summarize user
 *  wordings?"; prompt approved as is). Eval: evals/facts/asksummary.mjs. */
export const ASK_WORDS = 8;
// "Reply with only those words" added 2026-12-03: a reply talked about the request ("The request is
// ambiguous, but it seems to…") instead of shortening it (user: "its wrong").
export const askPrompt = (text) => `Write what the person asked for in at most ${ASK_WORDS} words, in their own language. Reply with only those words.\n\nRequest: «${text}»`;

export function nowCanvas(w, batch) {
  // One time line (user 2026-12-03: "requests should be in the same time line as families, interwoven"):
  // the person's asks (☺, the user sign of the legend) and the families, ordered by their first log row.
  // An ask from before the batch (the one its steps answer) comes first.
  // An ask wraps at spaces, at most 3 lines; a longer one ends in '…'.
  const words = (s) => {
    const out = [];
    let row = '';
    for (const word of s.split(' ')) {
      if (row && row.length + 1 + word.length > w - 4) { out.push(row); row = word; } else row = row ? `${row} ${word}` : word;
    }
    if (row) out.push(row);
    const kept = out.slice(0, 3).map((r) => r.slice(0, w - 4));
    if (out.length > 3) kept[2] = kept[2].slice(0, w - 5) + '…';
    return kept;
  };
  const items = batch
    ? [...(batch.asks ?? []).map((a) => [a.at, 0, words(a.text)]), ...batch.lines.map(([n, line, at]) => [at ?? batch.last, 1, n, wrap(line, w - 4)])]
      // Newest first (user 2026-12-03: "in focus always from current to prev, and the past is scrollable
      // like in a terminal"): the current steps on top, the past under them, reached by scrolling the pane.
      // Each ask sits just under the steps that answer it; in a tie the family goes above the ask.
      .sort((a, b) => b[0] - a[0] || b[1] - a[1])
    : [];
  const rows = items.reduce((k, it) => k + (it[1] ? 1 + it[3].length : it[2].length), 0);
  // No header: no NOW tile and no steps line (user 2026-12-03: "remove", "NOW - not needed").
  const cv = new Canvas(w, Math.max(1, rows));
  let y = 0;
  if (batch && !batch.lines.length) cv.put(3, y++, 'no family ends in these steps', 'dim');
  if (!batch) cv.put(3, y++, 'reading the session…', 'dim');
  for (const it of items) {
    if (!it[1]) { cv.put(1, y, '☺', 'bold yellow'); for (const r of it[2]) cv.put(3, y++, r, 'bold yellow'); continue; }
    const [tile, color] = flowTile(it[2]);
    cv.put(1, y++, tile, color);
    for (const r of it[3]) ink(cv, 3, y++, r);
  }
  return cv;
}

/** The legend, the 15 families and a session example, one under the other, w columns wide.
 *  batch: the live block, { lines: [family, line][], first, last } (log rows), drawn on top when given;
 *  null says it waits for work. Each line goes under its tile, wrapped at the pane's edge. */
export function flowsCanvas(w = 88, batch) {
  const now = batch !== undefined ? nowCanvas(w, batch) : undefined;
  const rows = (now ? now.h + 1 : 0) + 2 + FLOW_SYMBOLS.length + 1 + FLOW_FAMILIES.reduce((n, f) => n + 1 + f[5].length + 1, 0) + 2 + FLOW_SESSION.length;
  // At most FLOWS_H lines on screen (the person, 2026-12-03); what falls below is cut.
  const cv = new Canvas(w, Math.min(rows, FLOWS_H));
  let y = 0;
  if (now) {
    for (; y < Math.min(now.h, cv.h); y++) cv.g[y] = now.g[y];
    y++;
  }
  cv.put(0, y, ' FLOWS ', 'bold black on-cyan');
  cv.put(8, y, 'how Claude Code works: 15 families from 573 real episodes', 'bold cyan');
  y += 2;
  for (const [name, items] of FLOW_SYMBOLS) {
    cv.put(0, y, name.padEnd(6), 'dim');
    let x = 7;
    for (const [sym, what] of items) {
      x = ink(cv, x, y, sym) + 1;
      cv.put(x, y, what);
      x += what.length + 3;
    }
    y++;
  }
  y++;
  FLOW_FAMILIES.forEach(([, , name, n, , lines], k) => {
    const x = ink(cv, 0, y, `{${k + 1}}`) + 1;
    cv.put(x, y, name, 'bold');
    cv.put(x + name.length + 1, y, `~${n}`, 'dim');
    y++;
    for (const l of lines) ink(cv, 3, y++, l);
    y++;
  });
  cv.put(0, y++, 'A session: tasks joined by //, each family folded into its tile', 'bold');
  y++;
  for (const l of FLOW_SESSION) ink(cv, 3, y++, l);
  return cv;
}
