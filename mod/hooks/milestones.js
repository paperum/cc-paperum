// The few steps of the agent's work that really change something: worth a new ZOOM picture.
// Most steps (reads, searches, listings, a second edit of the same file) are not: they only lead up to one.
// A key step is one of:
//   test   a test run that turns from pass to fail or from fail to pass (or its first result)
//   build  the same for a build, type check or lint
//   error  a command that fails with an error not seen before in this task
//   commit a git commit, push, merge or rebase
//   new    the first change to a file in this task (later edits of it are not new)

const TEST = /\b(test|tests|jest|vitest|pytest|mocha|rspec|playwright)\b/;
const BUILD = /\b(tsc|build|compile|lint|eslint|ruff|mypy|check|vet|make)\b/;
const COMMIT = /\bgit\s+(commit|push|merge|rebase)\b/;
const FILE_TOOLS = ['Edit', 'MultiEdit', 'Write', 'NotebookEdit'];
const MAX = 12;

const short = (s, n = 60) => String(s).replace(/\s+/g, ' ').trim().slice(0, n);
const base = (f) => String(f).split('/').filter(Boolean).slice(-2).join('/');

// The first line that names the error, short.
function firstError(text) {
  const line = text.split('\n').map((l) => l.trim())
    .find((l) => /error|fail|exception|traceback|cannot|not found|denied/i.test(l) && !/\b0\s+(fail|failed|errors?)\b/i.test(l));
  return line ? short(line, 90) : '';
}

// Pass or fail from a command's output: the error flag first, then the usual words of test and build tools.
export function outcome(text = '', isError = false) {
  const t = text.slice(-4000);
  const m = t.match(/(\d+)\s+(failed|failing|fail)\b/i);
  const failed = m && Number(m[1]) > 0;
  if (isError || failed || /\b(FAIL|FAILED)\b|error TS\d+|Traceback/.test(t)) return { ok: false, why: (failed ? `${m[1]} failed` : firstError(t)) || 'failed' };
  const p = t.match(/(\d+)\s+(passed|passing|pass)\b/i);
  return { ok: true, why: p ? `${p[1]} passed` : 'ok' };
}

export function milestones() {
  const keys = [];
  const last = {}; // kind of check -> its last result: 'ok' | 'bad'
  const files = new Set();
  const errors = new Set();
  const add = (kind, line) => {
    keys.push({ kind, line });
    if (keys.length > MAX) keys.shift();
    return { kind, line };
  };
  return {
    /** One step that has run: tool name, its input, and what it resolved to. Returns the key step, or undefined. */
    see(tool, input = {}, r = {}) {
      if (FILE_TOOLS.includes(tool)) {
        const f = input.file_path ?? input.notebook_path;
        if (!f || r.isError || files.has(f)) return undefined;
        files.add(f);
        return add('new', `${tool === 'Write' ? 'wrote' : 'changed'} ${base(f)}`);
      }
      if (tool !== 'Bash' || r.isReadOnly) return undefined;
      const cmd = short(input.command ?? '', 300);
      if (COMMIT.test(cmd)) {
        if (r.isError) return undefined;
        const msg = cmd.match(/-m\s+["']([^"']+)/)?.[1];
        return add('commit', msg ? `commit: ${short(msg)}` : short(cmd.match(COMMIT)[0]));
      }
      const check = TEST.test(cmd) ? 'test' : BUILD.test(cmd) ? 'build' : undefined;
      const o = outcome(r.text, r.isError);
      if (check) {
        const now = o.ok ? 'ok' : 'bad', before = last[check];
        last[check] = now;
        if (before === now) return undefined;
        const turn = before === undefined ? (o.ok ? 'pass' : 'fail') : o.ok ? 'now pass' : 'now fail';
        return add(check, `${check}s ${turn}: ${o.why} (${short(cmd, 40)})`);
      }
      if (!r.isError) return undefined;
      const why = short(o.why, 50);
      if (errors.has(why)) return undefined;
      errors.add(why);
      return add('error', `error: ${why} (${short(cmd, 40)})`);
    },
    /** The key steps so far, oldest first, one plain line each. */
    keys: () => keys.map((k) => k.line),
  };
}
