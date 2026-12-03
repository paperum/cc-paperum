// The words a scene can take from the real task. One entry per scene:
// key: [kind, count, max characters, hint]. Kinds: text, list (exactly `count` texts), ints.
export const slots = {
  overview: { map: ['list', 3, 17, 'links between parts of the code, like "ui ─▶ api"'] },
  find: { query: ['text', 1, 40, 'the search'], files: ['list', 3, 27, 'files that match'] },
  bug: { chain: ['list', 4, 9, 'call chain from the failing command to the cause'], fix: ['text', 1, 12, 'the fix'] },
  refactor: { before: ['ints', 1, 0, 'lines before'], after: ['ints', 1, 0, 'lines after'] },
  cover: {},
  pr: { commits: ['list', 3, 5, 'one word per commit'], title: ['text', 1, 23, 'PR title'], why: ['text', 1, 18, 'the reason'] },
  commit: { changes: ['list', 6, 22, 'changed lines, each starts with "+ " or "- "'], msg: ['text', 1, 30, 'commit message'] },
  conflict: { ours: ['text', 1, 20, 'our change'], theirs: ['text', 1, 20, 'their change'], clash: ['text', 1, 30, 'where they clash'], result: ['text', 1, 29, 'the merged result'] },
  lint: { cmd: ['text', 1, 8, 'the check command'], counts: ['ints', 4, 0, 'errors left after each round, last is 0'] },
  tdd: { file: ['text', 1, 24, 'the code file'], tests: ['list', 4, 26, 'test names'] },
  plan: { files: ['list', 3, 11, 'files to read'], steps: ['list', 4, 22, 'plan steps'] },
  review: { lines: ['list', 6, 27, 'diff lines, each starts with "+ " or "- "'], findings: ['list', 2, 28, 'problems in diff lines 1 and 5'] },
  subagents: { jobs: ['list', 3, 22, 'one job per subagent'] },
  init: { sources: ['list', 4, 12, 'files or folders read'], facts: ['list', 4, 16, 'facts written to CLAUDE.md, like "test: npm test"'] },
  history: { q: ['text', 1, 27, 'the question, starts with "? "'], commit: ['text', 1, 40, 'commit id and date'], msg: ['text', 1, 56, 'the commit message that answers it'] },
  screenshot: {},
  compact: { kept: ['text', 1, 50, 'what is kept'] },
  upgrade: { dep: ['text', 1, 12, 'the dependency, like "lodash 4 → 5"'], modules: ['list', 3, 6, 'modules that use it'], files: ['list', 6, 20, 'files that use it, the first 3 break'] },
  issue: { stages: ['list', 5, 10, 'stages from issue to PR'] },
  perf: { steps: ['list', 4, 7, 'steps of the slow path, the second one is the slow one'] },
};

// Raster cells take width-1 characters only: keep Latin, arrows, boxes and blocks.
export const clean = (s, max) =>
  [...String(s).replace(/\s+/g, ' ').trim()]
    .map((ch) => {
      const c = ch.codePointAt(0) ?? 0;
      return (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0x24f) || (c >= 0x2190 && c <= 0x25ff) ? ch : '?';
    })
    .slice(0, max)
    .join('');

// Keeps only the params that fit the scene's slots; anything else falls back to the sample words.
export function fit(scene, params) {
  const out = {};
  const want = slots[scene] || {};
  for (const [key, [kind, n, max]] of Object.entries(want)) {
    const v = params && typeof params === 'object' ? params[key] : undefined;
    if (v === undefined || v === null) continue;
    if (kind === 'text') {
      const s = clean(v, max);
      if (typeof v === 'string' && s) out[key] = s;
    } else if (kind === 'list') {
      if (!Array.isArray(v) || v.length < n) continue;
      const l = v.slice(0, n).map((x) => clean(x, max));
      if (l.every(Boolean)) out[key] = l;
    } else {
      const l = (Array.isArray(v) ? v : [v]).slice(0, n).map(Number);
      if (l.length === n && l.every((x) => Number.isInteger(x) && x >= 0 && x <= 9999)) out[key] = n === 1 ? l[0] : l;
    }
  }
  return out;
}

export const describe = (scene) =>
  Object.entries(slots[scene] || {})
    .map(([key, [kind, n, max, hint]]) => `${key} (${kind === 'text' ? `text, max ${max} chars` : kind === 'list' ? `${n} texts, max ${max} chars each` : n === 1 ? 'a whole number' : `${n} whole numbers`}: ${hint})`)
    .join('; ');
