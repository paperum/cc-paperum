// One scene per mechanic. Each scene draws one frame: scene(canvas, t, params), t in 0..1.
// Rule: one scene explains one point. The last ~12% of the time holds the end state.
import { ph, ez, lerp, typed } from './canvas.js';

function overview(cv, t, p) {
  const keys = [[3, 1], [7, 3], [10, 2], [13, 1], [16, 3], [18, 2]];
  const bx = lerp(0, 42, ph(t, 0, 0.6));
  let found = 0;
  for (let r = 1; r <= 3; r++) {
    for (let i = 0; i < 20; i++) {
      const x = 2 + 2 * i;
      const key = keys.some(([a, b]) => a === i && b === r);
      if (key && x < bx) {
        cv.put(x, r, '■', 'bold cyan');
        found++;
      } else cv.put(x, r, '▪', 'dim');
    }
  }
  if (t < 0.6) for (let r = 0; r <= 4; r++) cv.put(bx, r, '│', 'yellow');
  const map = p.map || ['ui   ─▶ api', 'api  ─▶ db', 'jobs ─▶ queue'];
  cv.put(46, 0, 'map', 'dim');
  map.forEach((m, i) => found >= 2 * (i + 1) && cv.put(46, 1 + i, m, 'cyan'));
  cv.put(2, 5, `read ${found} of 60 files`, found === 6 ? 'bold' : '');
}

function find(cv, t, p) {
  const names = p.files || ['auth/session.ts', 'middleware/jwt.ts', 'routes/login.ts'];
  const pass = { 4: 0, 11: 1, 19: 2 };
  let n = 0;
  cv.put(22, 0, p.query || 'grep "auth"', 'yellow');
  for (let r = 1; r <= 5; r++) cv.put(28, r, '▐', 'yellow');
  for (let i = 0; i < 25; i++) {
    const s = (i / 25) * 0.65;
    const q = ph(t, s, s + 0.22);
    const row = 1 + (i % 5);
    if (q <= 0) continue;
    if (q < 1) {
      cv.put(lerp(0, 27, q), row, '▪', i in pass ? 'bold cyan' : 'dim');
      continue;
    }
    if (i in pass) {
      const k = pass[i];
      const q2 = ph(t, s + 0.22, s + 0.3);
      if (q2 < 1) cv.put(lerp(29, 33, q2), 1 + 2 * k, '▪', 'bold cyan');
      else {
        cv.put(34, 1 + 2 * k, '▪ ' + names[k], 'cyan');
        n++;
      }
    }
  }
  cv.put(0, 6, '412 files', 'dim');
  cv.put(34, 6, `${n} match${n === 1 ? '' : 'es'}`, n === 3 ? 'bold' : '');
}

function bug(cv, t, p) {
  const chain = p.chain || ['npm test', 'render()', 'getUser()', 'parse()'];
  const walking = t < 0.55;
  const cur = Math.min(3, Math.floor(ph(t, 0, 0.55) * 4));
  const fixed = t > 0.68;
  const back = Math.floor(ph(t, 0.68, 0.88) * 4.99);
  chain.forEach((l, i) => {
    const x = 1 + 16 * i;
    let c = i === 0 ? 'red' : 'dim';
    if (walking && i === cur) c = i === 0 ? 'bold red' : 'bold yellow';
    if (!walking && i === 3) c = 'bold red';
    if (fixed && 3 - i < back) c = 'bold green';
    cv.box(x, 1, 13, 3, c);
    cv.put(x + 2, 2, l, c);
    if (i < 3) cv.put(x + 13, 2, '──▶', 'dim');
  });
  const allGreen = fixed && back >= 4;
  cv.put(1, 4, allGreen ? '✓ passes' : '✗ fails here', allGreen ? 'green' : 'red');
  if (walking) cv.put(lerp(7, 55, ph(t, 0, 0.55)), 0, '▼', 'yellow');
  else cv.put(49, 4, fixed ? '✓ ' + (p.fix || 'null handled') : 'cause is here', fixed ? 'green' : 'bold red');
  const b = ph(t, 0.68, 0.88);
  if (b > 0 && b < 1) cv.put(lerp(55, 7, b), 5, '◀ fix', 'green');
}

function refactor(cv, t, p) {
  const before = [[0, 30], [4, 26], [8, 28], [12, 22], [8, 6], [4, 6], [0, 4]];
  const after = [[0, 22], [2, 20], [2, 24], [2, 18], [2, 16], [0, 3], [0, 0]];
  for (let r = 0; r < 7; r++) {
    const q = ez(ph(t, 0.1 + r * 0.08, 0.3 + r * 0.08));
    const ind = Math.round(lerp(before[r][0], after[r][0], q));
    const len = Math.round(lerp(before[r][1], after[r][1], q));
    cv.put(1 + ind, r, '━'.repeat(len), q >= 1 ? 'cyan' : q > 0 ? 'yellow' : '');
  }
  cv.put(46, 1, 'tests', 'dim');
  cv.put(46, 2, '✓ ✓ ✓ ✓ ✓ ✓', 'bold green');
  cv.put(46, 3, 'same behavior', 'dim');
  const n = Math.round(lerp(p.before || 42, p.after || 18, ph(t, 0.1, 0.86)));
  cv.put(46, 5, `${n} lines`, t > 0.86 ? 'bold' : '');
}

function cover(cv, t) {
  const order = [2, 5, 9, 13, 14, 18, 22, 27, 28, 31, 33, 36, 7, 20, 25];
  const rest = [38, 39, 11];
  const kf = ph(t, 0.08, 0.8) * order.length;
  const k = Math.floor(kf);
  const shade = ['░░', '▒▒', '▓▓'][Math.floor((kf - k) * 3)];
  for (let i = 0; i < 40; i++) {
    const x = 2 + (i % 10) * 3;
    const y = 1 + Math.floor(i / 10);
    const oi = order.indexOf(i);
    if (rest.includes(i)) cv.put(x, y, '░░', 'dim');
    else if (oi < 0) cv.put(x, y, '██', 'green');
    else if (oi < k) cv.put(x, y, '██', 'bold green');
    else if (oi === k) cv.put(x, y, shade, 'bold yellow');
    else cv.put(x, y, '░░', 'dim');
  }
  const pct = Math.round(((22 + k) / 40) * 100);
  cv.put(36, 1, 'coverage', 'dim');
  cv.hbar(36, 2, 20, pct / 100, 'green');
  cv.put(57, 2, pct + '%', 'bold');
  cv.put(36, 4, `+${k} tests`, 'cyan');
  cv.put(2, 6, '██ tested   ░░ not tested', 'dim');
}

function pr(cv, t, p) {
  cv.put(0, 5, 'main ──●─────●' + '─'.repeat(48), 'dim');
  cv.put(13, 4, '│', 'dim');
  cv.put(13, 3, '╭' + '─'.repeat(17), 'dim');
  (p.commits || ['fix', 'retry', 'tests']).forEach((s, i) => {
    if (t <= 0.04 + i * 0.1) return;
    cv.put(16 + 6 * i, 3, '●', 'bold cyan');
    cv.put(15 + 6 * i, 2, s, 'cyan');
  });
  const m = ph(t, 0.32, 0.42);
  if (m > 0 && m < 1) cv.put(lerp(31, 35, m), 3, '▸', 'yellow');
  if (t > 0.4) {
    cv.box(36, 0, 27, 5, '');
    cv.put(38, 0, ' PR #42 ', 'bold');
    cv.put(38, 1, typed(p.title || 'Add retry to upload', ph(t, 0.44, 0.58)), 'bold');
    cv.put(38, 2, typed('why: ' + (p.why || 'uploads time out'), ph(t, 0.58, 0.7)));
    cv.put(38, 3, typed('3 commits · tests ✓', ph(t, 0.7, 0.8)));
  }
  if (t > 0.84) {
    cv.put(49, 4, '┬');
    cv.put(49, 5, '◉', 'bold green');
    cv.put(42, 6, 'ready for review', 'bold green');
  }
}

function commit(cv, t, p) {
  const d = p.changes || ['+ retry(upload, 3)', '- upload(file)', '+ if (timeout) wait(2)', '+ test("retries")', '- // TODO flaky', '+ log.warn("retry")'];
  let left = 0;
  d.forEach((s, i) => {
    const q = ez(ph(t, 0.15 + i * 0.05, 0.45 + i * 0.05));
    if (q >= 1) return;
    left++;
    const txt = s.slice(0, Math.max(1, Math.round(s.length * (1 - q))));
    cv.put(lerp(2, 29, q), lerp(i, 3, q), txt, s[0] === '+' ? 'green' : 'red');
  });
  if (t > 0.4) {
    cv.put(30, 3, '●', 'bold yellow');
    cv.put(32, 3, typed(p.msg || 'fix: retry upload on timeout', ph(t, 0.5, 0.82)), 'bold');
  }
  cv.put(2, 6, left ? '6 changes' : '6 changes → 1 message', 'dim');
}

function conflict(cv, t, p) {
  const g = ph(t, 0, 0.35);
  const n = Math.round(24 * g);
  const res = t > 0.62;
  cv.put(0, 1, 'ours', 'cyan');
  cv.put(5, 1, '─'.repeat(n), 'cyan');
  cv.put(0, 5, 'theirs', 'magenta');
  cv.put(7, 5, '─'.repeat(Math.max(0, n - 2)), 'magenta');
  cv.put(8, 0, p.ours || 'retries: 1 → 3', 'cyan');
  cv.put(8, 6, p.theirs || 'timeout: 30 → 60', 'magenta');
  if (g < 1) return;
  cv.put(29, 1, '╮', 'cyan');
  cv.put(29, 2, '│', 'cyan');
  cv.put(29, 5, '╯', 'magenta');
  cv.put(29, 4, '│', 'magenta');
  if (!res) {
    cv.put(29, 3, '✗', Math.floor(t * 16) % 2 ? 'bold red' : 'red');
    cv.put(32, 3, p.clash || 'both changed line 12', 'red');
  } else {
    cv.put(29, 3, '●', 'bold green');
    cv.put(30, 3, '──▶', 'green');
    cv.put(34, 3, typed(p.result || 'timeout = 60, retries = 3', ph(t, 0.62, 0.85)), 'bold green');
  }
}

function lint(cv, t, p) {
  const counts = p.counts || [12, 5, 1, 0];
  const L = ph(t, 0, 0.85) * 3.5;
  const lap = Math.min(3, Math.floor(L));
  const f = L - lap;
  const idx = lap + (f > 0.3 ? 1 : 0);
  const n = idx === 0 ? null : counts[Math.min(idx, 4) - 1];
  const done = n === 0;
  cv.box(2, 1, 12, 3, '');
  cv.put(4, 2, p.cmd || 'run lint');
  cv.box(22, 1, 14, 3, done ? 'bold green' : n ? 'red' : 'dim');
  cv.put(24, 2, n === null ? '…' : `${n} error${n === 1 ? '' : 's'}`, done ? 'bold green' : 'red');
  cv.box(44, 1, 9, 3, done ? 'dim' : '');
  cv.put(47, 2, 'fix', done ? 'dim' : '');
  cv.put(14, 2, '───────▶', 'dim');
  cv.put(36, 2, '───────▶', 'dim');
  cv.put(7, 5, '╰' + '─'.repeat(40) + '╯', 'dim');
  cv.put(7, 4, '▲', 'dim');
  cv.put(48, 4, '│', 'dim');
  if (t < 0.85) {
    if (f < 0.5) cv.put(lerp(4, 50, f * 2), 0, '●', 'bold yellow');
    else cv.put(lerp(48, 7, (f - 0.5) * 2), 5, '●', 'bold yellow');
  }
  cv.put(2, 6, `round ${lap + 1}`, 'dim');
  if (done) cv.put(55, 2, '✓ clean', 'bold green');
}

function tdd(cv, t, p) {
  const tests = p.tests || ['adds item', 'removes item', 'totals price', 'empty cart'];
  const lens = [18, 14, 20, 12];
  cv.put(2, 0, 'tests', 'dim');
  cv.box(32, 0, 30, 6, 'dim');
  cv.put(34, 0, ` ${p.file || 'cart.js'} `, 'dim');
  let pass = 0;
  tests.forEach((s, i) => {
    if (t < i * 0.06) return;
    const q = ph(t, 0.32 + i * 0.13, 0.43 + i * 0.13);
    const ok = q >= 1;
    if (ok) pass++;
    cv.put(2, 1 + i, (ok ? '✓ ' : '✗ ') + s, ok ? 'bold green' : 'red');
    if (q > 0) cv.put(34, 1 + i, '━'.repeat(Math.round(lens[i] * q)), ok ? 'cyan' : 'yellow');
  });
  if (t < 0.32) cv.put(34, 2, '(no code yet)', 'dim');
  cv.put(2, 6, `${pass}/${tests.length} pass`, pass === tests.length ? 'bold green' : 'red');
}

function plan(cv, t, p) {
  const files = p.files || ['auth.ts', 'db.ts', 'routes.ts'];
  const steps = p.steps || ['add OAuth client', 'swap session', 'migrate users', 'remove old login'];
  cv.put(1, 0, 'read', 'dim');
  cv.put(16, 0, 'plan', 'dim');
  cv.put(45, 0, 'edits', 'dim');
  const rd = Math.floor(ph(t, 0, 0.3) * 3);
  files.forEach((f, i) => cv.put(1, 1 + 2 * i, '▤ ' + f, t < 0.3 && i === rd ? 'bold yellow' : i < rd || t >= 0.3 ? 'cyan' : 'dim'));
  const open = t > 0.7;
  const done = Math.min(4, Math.floor(ph(t, 0.72, 0.9) * 4.99));
  steps.forEach((s, i) => {
    const q = ph(t, 0.15 + i * 0.11, 0.26 + i * 0.11);
    if (q <= 0) return;
    const d = open && i < done;
    cv.put(16, 1 + i, (d ? '✓ ' : '○ ') + typed(s, q), d ? 'green' : '');
  });
  for (let r = 0; r < 7; r++) {
    if (!open) cv.put(41, r, '║', 'bold red');
    else if (r === 0 || r === 6) cv.put(41, r, '║', 'green');
  }
  if (t > 0.58) cv.put(16, 6, open ? 'you: yes' : 'claude: ok to start?', open ? 'bold green' : 'bold yellow');
  cv.put(45, 2, `${open ? done : 0} files changed`, open && done > 0 ? 'bold' : 'dim');
  if (!open) cv.put(45, 3, 'locked', 'red');
}

function review(cv, t, p) {
  const L = p.lines ? p.lines.map((s, i) => (p.findings && i === 0 ? [s, p.findings[0]] : p.findings && i === 4 ? [s, p.findings[1]] : [s])) : [
    ['+ for (i = 0; i <= n; i++)', 'bug: off by one'],
    ['+   total += price[i]'],
    ['- return total'],
    ['+ return total * tax'],
    ['+ db.query("…" + id)', 'risk: SQL injection'],
    ['+ log(total)'],
  ];
  const kf = ph(t, 0.05, 0.78) * 6.99;
  const k = Math.floor(kf);
  if (k < 6) cv.put(2 + (kf - k) * 27, 6, '▲', 'yellow');
  let f = 0;
  let ok = 0;
  L.forEach(([s, flag], i) => {
    cv.put(2, i, s, i < k ? (flag ? 'bold' : 'dim') : s[0] === '+' ? 'green' : 'red');
    if (i === k) cv.put(0, i, '▶', 'bold yellow');
    if (i >= k) return;
    if (flag) {
      cv.put(31, i, '◀ ' + flag, 'bold red');
      f++;
    } else {
      cv.put(31, i, '✓', 'green');
      ok++;
    }
  });
  cv.put(34, 6, `${f} finding${f === 1 ? '' : 's'} · ${ok} lines fine`, k >= 6 ? 'bold' : 'dim');
}

function subagents(cv, t, p) {
  cv.box(0, 1, 11, 3, '');
  cv.put(3, 2, 'main', 'bold');
  cv.put(11, 2, '──', 'dim');
  ['┌', '│', '┼', '│', '└'].forEach((ch, r) => cv.put(13, r, ch, 'dim'));
  let back = 0;
  [0, 2, 4].forEach((y, i) => {
    cv.put(14, y, '──▶', 'dim');
    const q = ph(t, 0.12, 0.42 + 0.08 * i);
    const r = ph(t, 0.62 + 0.04 * i, 0.78 + 0.04 * i);
    cv.put(18, y, '▓'.repeat(Math.round(26 * q)), r > 0 ? 'dim' : 'yellow');
    if (p.jobs && q > 0.3) cv.put(19, y, ` ${p.jobs[i]} `, 'bold');
    if (r > 0 && r < 1) cv.put(lerp(16, 12, r), y, '●', 'bold cyan');
    if (r >= 1) back++;
    cv.put(46, y, r >= 1 ? '0.4k summary back' : `${Math.round(40 * q)}k tokens read`, r >= 1 ? 'cyan' : 'dim');
  });
  cv.put(0, 6, 'main context', 'dim');
  cv.hbar(13, 6, 20, (4 + back / 3) / 20, 'cyan');
  if (back === 3) cv.put(35, 6, '120k read · 1.2k returned', 'bold');
}

function init(cv, t, p) {
  const src = p.sources || ['package.json', 'Makefile', 'src/', 'tests/'];
  const facts = p.facts || ['build: make all', 'test: npm test', 'style: 2 spaces', 'layout: src/ api'];
  cv.box(23, 0, 20, 7, 'cyan');
  cv.put(25, 0, ' CLAUDE.md ', 'bold cyan');
  src.forEach((s, i) => {
    const a = 0.05 + i * 0.12;
    const q = ph(t, a, a + 0.14);
    cv.put(1, 2 * i, s, q > 0 ? '' : 'dim');
    if (q > 0 && q < 1) cv.put(lerp(14, 22, q), 2 * i, '●', 'yellow');
    if (q >= 1) cv.put(25, 1 + i, facts[i]);
  });
  [1, 3, 5].forEach((y, i) => {
    const on = t > 0.62 + i * 0.09;
    cv.put(43, y, '───▶', on ? 'cyan' : 'dim');
    cv.put(48, y, `session ${i + 1}`, on ? 'bold' : 'dim');
    if (on) cv.put(58, y, '✓', 'green');
  });
}

function history(cv, t, p) {
  const cur = 11 - Math.round(ph(t, 0.08, 0.6) * 8);
  const hit = t >= 0.6;
  cv.put(4, 3, '─'.repeat(56), 'dim');
  for (let i = 0; i < 12; i++) {
    const found = i === 3 && hit;
    cv.put(4 + 5 * i, 3, found ? '◉' : i > cur ? '○' : '●', found ? 'bold green' : i === cur ? 'bold yellow' : i > cur ? 'dim' : '');
  }
  cv.put(57, 2, 'HEAD', 'dim');
  cv.put(36, 0, p.q || '? why is the timeout 60 s', 'yellow');
  cv.put(4 + 5 * cur, 4, '▲', hit ? 'green' : 'yellow');
  if (hit) {
    cv.put(4, 5, p.commit || 'a41f9c  2023-03-02', 'dim');
    cv.put(4, 6, typed(p.msg || '"raise timeout: EU link is slow"', ph(t, 0.62, 0.82)), 'bold cyan');
  } else cv.put(Math.max(0, 4 + 5 * cur - 3), 5, 'reading', 'dim');
}

function screenshot(cv, t) {
  const r = t < 0.3 ? 0 : t < 0.6 ? 1 : 2;
  const draw = (x0, built) => {
    const c = (bad) => (built ? (bad ? 'red' : r === 2 ? 'green' : '') : '');
    const off = built && r === 0;
    cv.box(x0, 0, 23, 7, 'dim');
    cv.put(x0 + 2, 0, built ? ' built ' : ' mock ', 'dim');
    cv.put(x0 + 2, 1, '▀'.repeat(19), c(false));
    for (const dy of [0, 1]) {
      cv.put(x0 + 2, 2 + dy, '████████', c(false));
      cv.put(x0 + (off ? 13 : 12), (off ? 3 : 2) + dy, '████████', c(off));
    }
    if (!off) cv.put(x0 + (built && r === 1 ? 2 : 8), 5, '[ Buy ]', c(built && r === 1));
  };
  draw(0, false);
  draw(40, true);
  const a = [0, 0.3, 0.6][r];
  const q = ph(t, a, a + 0.25);
  if (q < 1) cv.put(38, 1 + Math.round(q * 4), '▸', 'yellow');
  cv.put(27, 1, `round ${r + 1}`, 'dim');
  cv.put(25, 3, '◀ compare ▶', q < 1 ? 'yellow' : 'dim');
  if (q < 1) cv.put(lerp(37, 24, q), 5, '◂', 'yellow');
  cv.put(27, 4, ['38% off', '12% off', 'match ✓'][r], r === 2 ? 'bold green' : 'bold red');
}

function compact(cv, t, p) {
  const G = { u: ['█', 'cyan'], a: ['▒', ''], t: ['▓', 'dim'] };
  const flat = (seg) => seg.flatMap(([k, n]) => Array(n).fill(k));
  const cells = flat([['u', 2], ['t', 8], ['a', 3], ['t', 7], ['u', 1], ['t', 9], ['a', 3], ['t', 8], ['u', 2], ['t', 7], ['a', 3], ['t', 4]]);
  const more = flat([['u', 2], ['t', 6], ['a', 3], ['u', 1]]);
  let used;
  cv.put(2, 2, '░'.repeat(60), 'dim');
  if (t < 0.5) {
    used = Math.round(cells.length * ph(t, 0, 0.42));
    for (let i = 0; i < used; i++) cv.put(2 + i, 2, ...G[cells[i]]);
  } else {
    const q = ez(ph(t, 0.5, 0.68));
    const w = Math.round(lerp(cells.length, 9, q));
    if (q < 1) for (let i = 0; i < w; i++) cv.put(2 + i, 2, ...G[cells[Math.floor((i * cells.length) / w)]]);
    else cv.put(2, 2, '◆'.repeat(9), 'bold cyan');
    const ex = Math.round(more.length * ph(t, 0.72, 0.9));
    for (let i = 0; i < ex; i++) cv.put(11 + i, 2, ...G[more[i]]);
    used = w + ex;
  }
  const pct = Math.round((used / 60) * 100);
  cv.put(2, 0, `context ${pct}%`, pct > 90 ? 'bold red' : 'bold');
  if (t >= 0.42 && t < 0.5) cv.put(16, 0, 'almost full', 'red');
  cv.put(2, 4, '█ you  ▒ claude  ▓ tool output  ◆ summary', 'dim');
  if (t > 0.68) cv.put(2, 5, 'kept: ' + (p.kept || 'goal, decisions, open files'), 'cyan');
}

function upgrade(cv, t, p) {
  const red = lerp(0, 62, ph(t, 0.08, 0.45));
  const grn = lerp(0, 62, ph(t, 0.45, 0.86));
  let b = 0;
  let f = 0;
  const node = (x, y, s, breaks) => {
    let c = 'dim';
    let m = '· ';
    if (breaks && x < red) {
      c = 'bold red';
      m = '✗ ';
      b++;
    }
    if (x < grn) {
      c = breaks ? 'bold green' : '';
      if (breaks) {
        m = '✓ ';
        f++;
      }
    }
    cv.put(x, y, m + s, c);
  };
  cv.put(1, 3, p.dep || 'lodash 4 → 5', 'bold yellow');
  cv.put(14, 3, '───', 'dim');
  ['┌', '│', '┼', '│', '└'].forEach((ch, r) => cv.put(17, 1 + r, ch, 'dim'));
  [1, 3, 5].forEach((r) => {
    cv.put(18, r, '──▶', 'dim');
    cv.put(30, r, '───┴───▶', 'dim');
    cv.put(33, r - 1, '┌───▶', 'dim');
  });
  const mods = p.modules || ['utils', 'api', 'ui'];
  const fl = p.files || ['date.ts', 'str.ts', 'fetch.ts', 'auth.ts', 'form.ts', 'list.ts'];
  mods.forEach((s, i) => node(22, 1 + 2 * i, s, i < 2 ? 1 : 0));
  fl.forEach((s, i) => node(39, i, s, i < 3 ? 1 : 0));
  for (const [x, c] of [[red, 'red'], [grn, 'green']]) {
    const col = Math.round(x);
    if (col <= 0 || col >= 62) continue;
    for (let r = 0; r < 6; r++) if ([-1, 0, 1].every((d) => cv.g[r][col + d][0] === ' ')) cv.put(col, r, '╎', c);
  }
  cv.put(1, 6, `${b} breaks → ${f} fixed`, f === 5 ? 'bold green' : b ? 'red' : 'dim');
}

function issue(cv, t, p) {
  const st = p.stages || ['issue #123', 'reproduce', 'fix', 'test', 'open PR'];
  const note = ['read', 'fails ✗', 'patch', 'passes ✓', 'linked'];
  const s = Math.floor(ph(t, 0, 0.85) * 5);
  st.forEach((l, i) => {
    const x = 13 * i;
    const c = i < s ? 'green' : i === s ? 'bold yellow' : 'dim';
    cv.box(x, 1, 12, 3, c);
    cv.put(x + 1, 2, l, c);
    if (i < 4) cv.put(x + 12, 2, '▶', 'dim');
    if (i < s) cv.put(x + 1, 4, note[i], i === 1 ? 'red' : 'green');
  });
  if (s < 5) cv.put(lerp(5, 62, Math.min(1, ph(t, 0, 0.85) / 0.92)), 0, '▼', 'yellow');
  if (s >= 4) cv.put(13, 6, 'same test: ✗ before the fix, ✓ after', 'bold');
}

function perf(cv, t, p) {
  const nm = p.steps || ['parse', 'query', 'render', 'send'];
  const fn = [60, 960, 120, 60].map((ms, i) => [nm[i], ms]);
  const g = ez(ph(t, 0, 0.3));
  const s = ez(ph(t, 0.52, 0.84));
  let total = 0;
  cv.put(1, 0, 'profile', 'dim');
  fn.forEach(([n, ms], i) => {
    const hot = i === 1;
    let v = ms * g;
    if (hot) v = lerp(v, 70, s);
    total += v;
    const w = g > 0 ? Math.max(1, Math.round(v / 24)) : 0;
    cv.put(1, 1 + i, n, hot && t > 0.34 ? 'bold' : '');
    cv.put(9, 1 + i, '█'.repeat(w), hot ? (s >= 1 ? 'bold green' : t > 0.34 ? 'bold red' : '') : 'dim');
    cv.put(10 + w, 1 + i, `${Math.round(v)} ms`, 'dim');
  });
  if (t > 0.34 && t < 0.52) cv.put(30, 3, '▲ 80% of the time', 'bold red');
  cv.put(1, 6, `total ${Math.round(total)} ms`, s >= 1 ? 'bold green' : 'bold');
  if (s >= 1) cv.put(18, 6, 'was 1200 ms', 'dim');
}

export const scenes = {
  overview, find, bug, refactor, cover, pr, commit, conflict, lint, tdd,
  plan, review, subagents, init, history, screenshot, compact, upgrade, issue, perf,
};
