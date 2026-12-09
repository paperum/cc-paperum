// Model calls for the ZOOM eval, through the `claude` CLI, so the eval needs no API key.
// Each call is isolated: no settings sources (so no plugins, no hooks, no cc-paperum inside the call),
// no MCP servers, no tools, our own system prompt, no saved session.
// Every reply is cached on disk by a hash of (model, system, prompt, images, salt). A run is repeatable,
// and a new sample of the same prompt is asked with a new salt.
import { execSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const CACHE = new URL('./data/cache/', import.meta.url);
mkdirSync(CACHE, { recursive: true });

const MAX = Number(process.env.ZOOM_EVAL_JOBS || 6);
let running = 0;
const queue = [];
const slot = () => new Promise((r) => (running < MAX ? (running++, r()) : queue.push(r)));
const free = () => { const n = queue.shift(); if (n) n(); else running--; };

export const spend = { calls: 0, cached: 0, usd: 0, failed: 0 };
// Each failed call, with its reason, to data/failures.jsonl: a count alone cannot tell a rate limit from a timeout.
const FAILS = new URL('./data/failures.jsonl', import.meta.url);
const logFail = (model, timeoutMs, reason, ms) => {
  spend.failed++;
  appendFileSync(FAILS, JSON.stringify({ at: new Date().toISOString(), run: process.env.ZOOM2 === '1' ? 'v2' : 'v1', model, timeoutMs, ms, reason: String(reason).slice(0, 300) }) + '\n');
};

/**
 * One model call. images = paths of PNG files, sent before the text.
 * Returns { ok, text, ms, usd, cached }. A failure is { ok: false, reason }, never a throw.
 */
export async function ask(model, prompt, opts = {}) {
  // A crash or a rate limit is tried twice more, after a pause: the eval runs many calls at once, the app does not.
  // A timeout is not tried again: in the app it is a real failure, and here it counts as one.
  for (let i = 0; ; i++) {
    const r = await ask1(model, prompt, opts);
    if (r.ok || i === 2 || r.reason === 'timeout') return r;
    await new Promise((res) => setTimeout(res, 5000 * (i + 1)));
  }
}
// The CLI version is part of the cache key: "haiku" and "sonnet" are aliases that move with it, so a cached A and
// a fresh B from another version would mix a model change into the comparison.
export const CLI = execSync('claude --version').toString().trim().split(' ')[0];
// The app calls the model directly; the eval starts the CLI for each call, about 2.5 s (measured 2.4-4.2 s).
// That time is added to each time limit and taken off each reported time, so latency and timeouts match the app.
const START_MS = 2500;
async function ask1(model, prompt, { system = 'You answer briefly.', images = [], salt = '', effort, maxTokens, timeoutMs = 120000 } = {}) {
  const imgs = images.map((p) => readFileSync(p).toString('base64'));
  const key = createHash('sha256').update(JSON.stringify([CLI, model, system, prompt, createHash('sha256').update(imgs.join()).digest('hex'), salt, effort ?? '', maxTokens ?? ''])).digest('hex').slice(0, 32);
  const file = new URL(`${key}.json`, CACHE);
  if (existsSync(file)) { spend.cached++; return { ...JSON.parse(readFileSync(file, 'utf8')), cached: true }; }
  await slot();
  try {
    const t0 = Date.now();
    const content = [...imgs.map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data } })), { type: 'text', text: prompt }];
    const args = ['-p', '--model', model, '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence', '--tools', '',
      '--system-prompt', system, '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', ...(effort ? ['--effort', effort] : [])];
    const out = await run(args, JSON.stringify({ type: 'user', message: { role: 'user', content } }) + '\n', timeoutMs + 1.5 * START_MS, maxTokens);
    const res = out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }).find((d) => d.type === 'result');
    spend.calls++;
    if (!res || res.is_error || typeof res.result !== 'string') { logFail(model, timeoutMs, res?.result ?? 'no result', Date.now() - t0 - START_MS); return { ok: false, reason: res?.result ?? 'no result', ms: Math.max(0, Date.now() - t0 - START_MS) }; }
    // The CLI's result is the last text block only; a reply split into blocks is joined, as the app gets it whole.
    const blocks = out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }).filter((d) => d.type === 'assistant').flatMap((d) => d.message?.content ?? []).filter((c) => c.type === 'text').map((c) => c.text);
    const r = { ok: true, text: blocks.length > 1 ? blocks.join('') : res.result, ms: Math.max(0, Date.now() - t0 - START_MS), usd: res.total_cost_usd ?? 0 };
    spend.usd += r.usd;
    writeFileSync(file, JSON.stringify(r));
    return r;
  } catch (err) {
    logFail(model, timeoutMs, err.message || err);
    return { ok: false, reason: String(err.message || err) };
  } finally { free(); }
}

function run(args, input, timeoutMs, maxTokens) {
  return new Promise((resolve, reject) => {
    // Run outside the repo, so no project settings or CLAUDE.md of the repo are picked up.
    const p = spawn('claude', args, { cwd: tmpdir(), env: { ...process.env, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', ...(maxTokens ? { CLAUDE_CODE_MAX_OUTPUT_TOKENS: String(maxTokens) } : {}) } });
    let out = '', err = '';
    const t = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('timeout')); }, timeoutMs);
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', (e) => { clearTimeout(t); reject(e); });
    p.on('close', (code) => { clearTimeout(t); code === 0 || out ? resolve(out) : reject(new Error(`claude exited ${code}: ${err.slice(0, 300)}`)); });
    // A CLI that quits early (rate limit, crash) closes its stdin: the close handler above reports it, not a crash of the run.
    p.stdin.on('error', () => {});
    p.stdin.end(input);
  });
}

/** The first JSON object in a reply, or undefined. */
export function json(text) {
  try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { return undefined; }
}
