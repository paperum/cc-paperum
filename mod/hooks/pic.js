// Color pictures for parts and slots: 12 x 12 pixels drawn as 12 cells x 6 rows of half-blocks
// in 256 colors (Apple Terminal shows them). Emoji are too small in a pane; these are 6x their area.
import { ICONS } from './icons.js';
import { clean } from './slots.js';

export const PIC_W = 12;
const PIC_H = 6;
// Name -> what it stands for, as the prompt lists them.
export const PICS = {
  done: 'a check mark: passed, works, fixed', fail: 'a red X: failed, wrong', stop: 'a stop sign: blocked, limit, no way out',
  doc: 'a page: a text file, a report', person: 'a person: the user, a reviewer', model: 'an AI model or robot', loop: 'circle arrows: repeat, retry, loop',
  money: 'a coin: cost, price', bug: 'a bug', fire: 'fire: crash, alarm', time: 'a clock: time, wait, schedule', gear: 'a gear: a machine, a setting, an engine',
  server: 'a server rack: a backend, a service', code: 'a code editor: a source file, a function, a script', terminal: 'a terminal: a command, the shell, a CLI',
  browser: 'a browser window: a website, a web page, a UI', database: 'a database: stored data, a table, a cache', board: 'a game board: a grid, a map of cells',
  game: 'a game pad: a game, a player\'s input', lock: 'a lock: a secret, auth, a guard', search: 'a magnifier: search, find, inspect',
  chart: 'a bar chart: numbers, metrics, a score table', folder: 'a folder: a repo, a directory', message: 'a speech bubble: a message, a chat, a prompt, a reply',
  network: 'linked nodes: an API, a request, a network, a graph', flag: 'a flag: a goal, an option, a milestone', package: 'a box: a package, a dependency, a release',
  branch: 'a git branch: a branch, a merge, a fork', warning: 'a warning sign: a risk, a caution', idea: 'a light bulb: an idea, a plan, a fix to try',
  bolt: 'a lightning bolt: an event, a trigger, a hook, fast', list: 'a clipboard checklist: steps, a todo list, a queue', test: 'a flask: a test, an experiment, an eval',
  cloud: 'a cloud: hosting, deploy, online', image: 'a picture: an image, a screenshot, media', play: 'a play button: run, start, launch',
  trash: 'a bin: delete, remove, clean up', eye: 'an eye: watch, review, a reader, what is seen', shield: 'a shield: security, privacy, a safe check',
  pin: 'a map pin: a place, a location', trophy: 'a cup: win, best, a high score', puzzle: 'a puzzle piece: a plugin, a module, an add-on',
  pen: 'a pencil: write, edit, a change', funnel: 'a funnel: filter, narrow down', book: 'an open book: docs, a guide, a README',
  mail: 'an envelope: email, a notice', people: 'two people: a team, users, players', keyboard: 'a keyboard: typing, input, keys',
};
export const picList = Object.entries(PICS).map(([k, v]) => `${k} (${v})`).join(', ');
// Words the model often writes for a picture under another name.
const ALIAS = {
  file: 'doc', page: 'doc', report: 'doc', document: 'doc', user: 'person', reviewer: 'person', ai: 'model', robot: 'model', agent: 'model', llm: 'model',
  retry: 'loop', repeat: 'loop', cost: 'money', coin: 'money', price: 'money', crash: 'fire', clock: 'time', timer: 'time', wait: 'time', settings: 'gear', engine: 'gear',
  check: 'done', ok: 'done', pass: 'done', passed: 'done', error: 'fail', failed: 'fail', blocked: 'stop', backend: 'server', service: 'server', api: 'network',
  script: 'code', source: 'code', function: 'code', shell: 'terminal', cli: 'terminal', command: 'terminal', web: 'browser', ui: 'browser', screen: 'browser', app: 'browser',
  db: 'database', data: 'database', table: 'database', grid: 'board', map: 'pin', gamepad: 'game', input: 'keyboard', secret: 'lock', auth: 'lock', key: 'lock',
  find: 'search', inspect: 'search', metrics: 'chart', score: 'chart', repo: 'folder', directory: 'folder', chat: 'message', prompt: 'message', reply: 'message',
  goal: 'flag', release: 'package', dependency: 'package', merge: 'branch', git: 'branch', risk: 'warning', plan: 'idea', event: 'bolt', hook: 'bolt', trigger: 'bolt',
  steps: 'list', todo: 'list', queue: 'list', eval: 'test', experiment: 'test', deploy: 'cloud', screenshot: 'image', run: 'play', start: 'play', delete: 'trash',
  review: 'eye', reader: 'eye', security: 'shield', privacy: 'shield', place: 'pin', win: 'trophy', plugin: 'puzzle', module: 'puzzle', edit: 'pen', write: 'pen',
  filter: 'funnel', docs: 'book', readme: 'book', guide: 'book', email: 'mail', team: 'people', users: 'people', players: 'people',
};
export const fitPic = (v) => {
  if (typeof v !== 'string') return undefined;
  const k = v.trim().toLowerCase();
  return k in PICS ? k : ALIAS[k];
};

// Words in part names that point at a picture, beyond PICS and ALIAS.
const WORDS = { sonnet: 'model', haiku: 'model', opus: 'model', claude: 'model', gpt: 'model', judge: 'eye', assert: 'test', equal: 'test', tests: 'test', spec: 'test', log: 'list', logs: 'list', cart: 'money', budget: 'money', usd: 'money', token: 'money', tokens: 'money' };
// The picture a part kind falls back to when no word of its name fits.
const KIND_PIC = { box: 'package', tank: 'database', belt: 'list', gate: 'lock', gears: 'gear', split: 'branch', meter: 'chart', slot: 'folder', switch: 'branch', sieve: 'funnel', scale: 'chart', clutch: 'gear', number: 'chart', verdict: 'eye', tags: 'list', bars: 'chart', thing: 'doc' };
// A picture for a part Haiku gave none (or a name not in PICS): first a word of its name, then its
// "thing" icon, then its kind. So a part is never drawn as an empty box.
export function guessPic(label, kind, icon) {
  const words = String(label ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z]+/g) ?? [];
  for (const w of words) {
    const k = fitPic(w) ?? WORDS[w] ?? (w.length > 3 && w.endsWith('s') ? fitPic(w.slice(0, -1)) ?? WORDS[w.slice(0, -1)] : undefined);
    // A check's result is drawn by its state; a ✓ or ✗ from its name could say the opposite.
    if (k && ICONS[k] && !(kind === 'verdict' && (k === 'done' || k === 'fail'))) return k;
  }
  const t = icon === 'table' ? 'database' : fitPic(icon);
  if (t && ICONS[t]) return t;
  return KIND_PIC[kind];
}

const BACK = 244; // mid grey: both black and white pixels show on it
const rgb = (i) => { const lv = [0, 95, 135, 175, 215, 255]; if (i >= 232) { const v = 8 + 10 * (i - 232); return [v, v, v]; } return [lv[((i - 16) / 36) | 0], lv[(((i - 16) / 6) | 0) % 6], lv[(i - 16) % 6]]; };
// 256-color index -> a darker grey of the same lightness, for a part outside the current beat.
function grey(i) {
  const lv = [0, 95, 135, 175, 215, 255];
  const [r, g, b] = i >= 232 ? [8 + 10 * (i - 232)] .flatMap((v) => [v, v, v]) : [lv[((i - 16) / 36) | 0], lv[(((i - 16) / 6) | 0) % 6], lv[(i - 16) % 6]];
  return 232 + Math.round(((0.3 * r + 0.59 * g + 0.11 * b) / 255) * 9);
}

// Draws picture `name` with its top left at x, y. dim = grey. A name with no picture draws a
// colored box with the first word of `label` in it, so a part is never left empty.
export function pic(cv, x, y, name, { dim = false, label = '', color = 'blue' } = {}) {
  const rows = ICONS[name];
  if (!rows) {
    const c = dim ? 'dim' : `bold ${color}`;
    cv.box(x, y, PIC_W, PIC_H, c);
    const w = clean(label.split(' ')[0] ?? '', PIC_W - 2);
    cv.put(x + Math.floor((PIC_W - w.length) / 2), y + 2, w, c);
    return;
  }
  rows.forEach((row, r) => {
    for (let k = 0; k < PIC_W; k++) {
      let t = parseInt(row.slice(k * 4, k * 4 + 2), 16), b = parseInt(row.slice(k * 4 + 2, k * 4 + 4), 16);
      if (dim) { t = t && grey(t); b = b && grey(b); }
      // A pixel near black or white vanishes on a dark or a light terminal: give it a mid grey backing.
      // Only near-grey pixels: bright yellow or light blue still show on both themes, and a grey patch at their edge looks dirty.
      const edge = (v) => { const [r, g, bl] = rgb(v); const l = 0.3 * r + 0.59 * g + 0.11 * bl; return (l < 70 || l > 200) && Math.max(r, g, bl) - Math.min(r, g, bl) < 60; };
      if (!cv.g[y + r] || x + k < 0 || x + k >= cv.w) continue;
      if (t && !b && edge(t)) { cv.g[y + r][x + k] = ['▀', `x${t} on-x${BACK}`]; continue; }
      if (b && !t && edge(b)) { cv.g[y + r][x + k] = ['▄', `x${b} on-x${BACK}`]; continue; }
      const cell = t && b ? ['▀', `x${t} on-x${b}`] : t ? ['▀', `x${t}`] : b ? ['▄', `x${b}`] : null;
      if (cell && cv.g[y + r] && x + k >= 0 && x + k < cv.w) cv.g[y + r][x + k] = cell;
    }
  });
}
