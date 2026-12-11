// Color pictures for parts and slots: 12 x 12 pixels drawn as 12 cells x 6 rows of half-blocks
// in 256 colors (Apple Terminal shows them). Emoji are too small in a pane; these are 6x their area.
import { ICONS } from './icons.js';
import { clean } from './slots.js';

export const PIC_W = 12;
const PIC_H = 6;
// Name -> what the picture shows: what it stands for; where a developer sees it. The prompt lists them all.
// Written by evals/recognize/icons_meanings.js (meaning) and icons_context.js (where); edit freely.
export const PICS = {
  archive: 'a lidded storage box: archive, old sessions, stored away; seen beside old chat sessions moved out of the active list',
  atom: 'a cyan atom with red nucleus: React, component, UI; seen next to a React component file in the project tree',
  bandage: 'a diagonal tan bandage: quick fix, patch, workaround; seen on a quick temporary patch the AI applied to failing code',
  battery: 'a mostly full green battery: capacity, remaining context, usage; seen in the status bar showing remaining context window capacity',
  bell: 'a yellow bell: notification, alert, task done; seen in the corner when a long-running task finishes in the background',
  board: 'a game board: a grid, a map of cells; seen next to a spreadsheet-like layout of cells in a game level file',
  bolt: 'a lightning bolt: an event, a trigger, a hook, fast; seen beside a pre-commit script configured to run on file save',
  book: 'an open book: docs, a guide, a README; seen next to the project\'s README and setup guide files',
  bookmark: 'a white bookmark outline: saved spot, revisit, marked line; seen beside a saved line in a file you want to revisit later',
  braces: 'orange curly braces: JSON, object, config; seen beside a JSON config file in the project tree',
  brackets: 'green square brackets: array, list, items; seen next to an array value shown while inspecting a variable',
  brain: 'a pink brain: thinking, reasoning, planning; seen while the AI is reasoning before writing its reply',
  branch: 'a git branch: a branch, a merge, a fork; seen in the status bar showing which line of git work you\'re on',
  bridge: 'a stone bridge over water: adapter, integration, connection; seen next to an adapter layer connecting two separate services',
  broom: 'a yellow broom: cleanup, remove dead code, tidy; seen on a button that removes unused imports and dead code',
  browser: 'a browser window: a website, a web page, a UI; seen beside a local preview link of the frontend you\'re building',
  brush: 'a paintbrush with blue paint: theme, colors, styling; seen next to the theme and color settings for the terminal',
  bug: 'a bug; seen beside an issue reported in the tracker for this repo',
  building: 'a blue office building: organization, company, team; seen next to the organization name on your team account',
  calendar: 'a red-topped calendar: date, schedule, history; seen beside the date filter when browsing past sessions',
  camera: 'a gray camera: screenshot, capture, image; seen on a button to attach a screenshot to your prompt',
  card: 'a blue credit card: payment, billing, account; seen beside a single task item in the project\'s planning view',
  cart: 'a red shopping cart: cost, usage, spending, billing; seen next to the usage cost shown for the current session',
  chart: 'a bar chart: numbers, metrics, a score table; seen beside a benchmark results summary after a performance run',
  checkbox: 'a green check in a box: done, completed, passed; seen next to each step in the AI\'s todo list for a task',
  cloud: 'a cloud: hosting, deploy, online; seen beside the production environment after pushing a release',
  code: 'a code editor: a source file, a function, a script; seen next to a .py file the AI is about to edit',
  commit: 'a green ring on a line: commit, history point, revision; seen on each dot in the git history timeline',
  compass: 'a compass with red needle: explore, navigate, orient; seen beside a prompt asking the AI to explore an unfamiliar repo',
  cone: 'an orange-white traffic cone: under construction, work in progress; seen next to a section of the app still under construction',
  copy: 'two overlapping pages: copy, duplicate, clipboard; seen on a button in the corner of a code snippet',
  cube: 'a blue cube: package, dependency, module, build artifact; seen beside a package listed in the project\'s dependencies',
  cursor: 'a white mouse pointer: cursor, selection, edit location, click; seen at the exact spot in a file where editing will happen',
  database: 'a blue cylinder: database, storage, schema, migration; seen next to a SQL schema file or migration script',
  diamond: 'a cyan gem: premium, valuable, special feature; seen beside a premium plan feature in account settings',
  dice: 'a die showing five: random, seed, chance; seen next to a seed setting for randomized test data',
  diff: 'red minus and green plus: diff, removed, added lines; seen on the panel showing added and removed lines before applying',
  doc: 'a page: a text file, a report; seen beside a plain notes.txt file in the project folder',
  done: 'a check mark: passed, works, fixed; seen next to the test suite after every test runs green',
  door: 'a brown door: exit, leave, quit session; seen on the menu option to leave the current session',
  download: 'an arrow into a tray: download, fetch, install; seen beside a package the AI is fetching from the registry during install',
  drop: 'a blue droplet: drop, drag file, liquid; seen in the status bar when a dragged file hovers over the prompt input',
  exclaim: 'a red exclamation circle: warning, alert, attention; seen before a warning line in the build output after compiling',
  eye: 'an eye: watch, review, a reader, what is seen; seen next to a pull request awaiting a teammate\'s look before merging',
  fail: 'a red X: failed, wrong; seen beside a test name in red after the suite finishes running',
  fingerprint: 'a white fingerprint: identity, verify, sign, authenticate; seen in the prompt when verifying your identity before pushing signed commits',
  fire: 'fire: crash, alarm; seen at the top of a stack trace after the server suddenly goes down',
  flag: 'a flag: a goal, an option, a milestone; seen next to a command-line option the AI suggests passing to the CLI',
  floppy: 'a blue floppy disk: save, store, persist; seen on the button you press after finishing edits to a config file',
  folder: 'a folder: a repo, a directory; seen beside each directory name in the project tree sidebar',
  funnel: 'a funnel: filter, narrow down; seen above the log panel when showing only lines matching a keyword',
  game: 'a game pad: a game, a player\'s input; seen beside a side project in your workspace built with a physics engine',
  gear: 'a gear: a machine, a setting, an engine; seen in the corner of the window where you adjust model and theme preferences',
  ghost: 'a white ghost: suggestion, placeholder, hidden, phantom; seen beside greyed-out suggested text appearing ahead of your cursor',
  gift: 'a red gift box: release, bonus, new feature; seen in a banner announcing a new release with free extra usage',
  hammer: 'a grey hammer: build, compile, fix; seen next to the build task while the project compiles',
  hash: 'a purple hash sign: commit ID, number, tag, channel; seen beside a commit identifier in the git log view',
  heart: 'a red heart: favorite, star, like, health; seen next to a repository you starred on the project\'s web page',
  home: 'a small house: home, start, dashboard, root; seen on the button returning you to the starting dashboard view',
  hourglass: 'a yellow hourglass: waiting, running, in progress, timeout; seen beside a long-running command while the terminal waits for output',
  idcard: 'a blue ID card with portrait: account, profile, identity, user; seen on the account panel showing your signed-in profile details',
  idea: 'a light bulb: an idea, a plan, a fix to try; seen beside a suggested change the AI proposes after reading an error',
  image: 'a picture: an image, a screenshot, media; seen next to a pasted screenshot attached to your prompt',
  inbox: 'a paper in a tray: inbox, incoming requests, notifications; seen atop the panel collecting incoming review requests and notifications',
  info: 'a blue circle with i: info, note, details, hint; seen beside a neutral note in the output explaining a deprecated flag',
  key: 'a gold key: credential, API key, secret, access; seen beside an API credential entry in the environment variables panel',
  keyboard: 'a keyboard: typing, input, keys; seen in the help panel listing shortcut combinations for common actions',
  laptop: 'an open laptop: local machine, device, environment, runtime; seen beside the local machine entry when choosing where code runs',
  link: 'a gray chain link: URL, reference, source, connection; seen next to a URL the AI cites from documentation it consulted',
  list: 'a clipboard checklist: steps, a todo list, a queue; seen above the AI\'s numbered plan of tasks before it starts editing',
  lock: 'a lock: a secret, auth, a guard; seen beside a .env file the AI is told not to read',
  loop: 'circle arrows: repeat, retry, loop; seen on the button rerunning a flaky test that just timed out',
  magnet: 'a red-blue horseshoe magnet: snap, attach, dock, pull; seen beside a pane that snaps to the window edge when dragged',
  mail: 'an envelope: email, a notice; seen next to a notification sent when a background job finishes',
  medal: 'a gold medal on red-blue ribbon: achievement, success, milestone; seen in a banner after the whole test suite passes for the first time',
  menu: 'three white bars on blue: menu, options, list; seen in the top corner opening the list of panels and commands',
  merge: 'orange and blue joining into green: merge, branch, combine; seen beside the branch name in the status bar when switching work',
  message: 'a speech bubble: a message, a chat, a prompt, a reply; seen beside each turn in the conversation history with the AI',
  microphone: 'a gray microphone on stand: voice input, dictation, audio; seen next to the prompt box for dictating instructions instead of typing',
  microscope: 'a gray microscope: debug, inspect, examine closely; seen beside the debugger panel while stepping through variables line by line',
  model: 'an AI model or robot; seen in the status bar beside the name of the assistant currently answering you',
  money: 'a coin: cost, price; seen in the session summary showing token usage after a long conversation',
  monitor: 'a monitor showing text lines: display, screen, output; seen next to settings for how output appears on your local display',
  moon: 'a yellow crescent moon with stars: dark mode, night, theme; seen in the settings menu when switching the terminal theme for late-night work',
  network: 'cyan nodes linked to a center: network, remote, connections; seen beside a log line when the assistant fetches data from a remote endpoint',
  next: 'a green right arrow: next, continue, proceed; seen at the bottom of a paginated list of suggested changes',
  notebook: 'a blue spiral notebook: notebook, notes, cells; seen next to a .ipynb file the assistant is editing cell by cell',
  package: 'a cardboard box: package, dependency, install; seen beside a line in the dependency list when installing from npm or pip',
  palette: 'a paint palette with colors: theme, colors, styling; seen in the settings panel where you choose terminal colors and themes',
  paperclip: 'a paperclip: attachment, attached file; seen next to a screenshot or file you attached to your prompt',
  pen: 'a pencil: write, edit, a change; seen beside a file the assistant just modified in your project',
  people: 'two people: a team, users, players; seen in the shared workspace view listing everyone on your organization\'s account',
  percent: 'an orange percent sign: percentage, usage, ratio; seen next to the context window usage indicator in the status bar',
  person: 'a person: the user, a reviewer; seen beside your own messages in the conversation history',
  phone: 'a blue phone screen: mobile, device, companion app; seen in settings when connecting the session to a mobile companion app',
  pie: 'a four-color pie chart: breakdown, distribution, usage share; seen in the usage dashboard breaking down tokens by category',
  pin: 'a red map pin: location, current directory, here; seen beside the current working directory shown at session start',
  play: 'a play button: run, start, launch; seen on a button to execute the test command the assistant proposed',
  plug: 'a power plug: connect, integration, plugin, server; seen next to the list of connected MCP servers in settings',
  plus: 'a green plus: add, new, create; seen on a button to start a fresh conversation session',
  podium: 'a trophy on podium: best, ranking, top results; seen on the benchmark results screen comparing top-scoring solutions',
  printer: 'a printer: print, export, output; seen in the export menu when saving the conversation transcript to paper',
  puzzle: 'a puzzle piece: a plugin, a module, an add-on; seen in the extensions list showing installed MCP add-ons',
  question: 'a blue question mark: help, unknown, ask; seen next to the slash command that shows available commands and tips',
  receipt: 'a receipt: billing, charges, invoice, log; seen in the billing page listing past charges for your subscription',
  rocket: 'a rocket: deploy, launch, ship, release; seen beside the deploy step after the build finishes successfully',
  ruler: 'a yellow ruler: length, width, measure, indentation; seen in the editor settings for line length and indentation width',
  safe: 'a gray safe: secrets, API keys, secure storage; seen next to the stored API keys section in configuration',
  scissors: 'red-handled scissors: truncated, cut, trimmed output; seen beside a long tool output that was shortened to save context',
  search: 'a magnifier: search, find, inspect; seen beside a log line when the assistant greps through your codebase',
  send: 'a blue right arrow: send, submit, next; seen at the right end of the prompt input box',
  server: 'a server rack: a backend, a service; seen beside the localhost process the assistant started for your app',
  shield: 'a shield: security, privacy, a safe check; seen in the permission prompt before the assistant runs a shell command',
  shuffle: 'crossing arrows: shuffle, randomize, random order; seen in test runner options that randomize test execution order',
  skull: 'a white skull: crashed, killed, dead process; seen beside a process that crashed or was forcibly killed',
  sliders: 'three colored sliders: settings, preferences, adjust, tune; seen at the top of the settings panel for adjusting preferences',
  snowflake: 'a cyan snowflake: frozen, pinned, locked version; seen next to a dependency version locked so it never updates',
  sort: 'letters A to Z with down arrow: sort, order, alphabetize; seen at the column header of the file list in the sidebar',
  speaker: 'a speaker with sound waves: sound, chime, notification, audio; seen in settings for the chime when a long task finishes',
  spider: 'a gray spider with red eye: bug, debug, defect; seen beside the debugger panel while hunting a failing test',
  stamp: 'a red rubber stamp: approve, sign off, certify; seen beside a pull request after a reviewer formally approves the AI\'s changes',
  star: 'a yellow star: favorite, starred, bookmark, highlight; seen next to a repository you marked as a favorite in the project list',
  stop: 'a stop sign: blocked, limit, no way out; seen in a message when the AI hits its usage cap and cannot continue',
  stopwatch: 'a stopwatch with red hand: timing, benchmark, duration, performance; seen beside a benchmark result showing how long a function took to run',
  sun: 'a yellow sun with rays: light mode, bright theme, daytime; seen in the settings menu when switching the app to its light appearance',
  sync: 'green and blue opposing arrows: sync, pull, push, exchange; seen in the status bar while local changes are pulled from the remote branch',
  table: 'a grid with blue header: table, rows, data, schema; seen in the sidebar listing schemas and records for a Postgres connection',
  tag: 'an orange luggage tag: release, version, label; seen next to a commit marking it as a release version like v2.1.0',
  target: 'a red bullseye: focus, goal, pinpoint; seen beside the specific line the AI focuses on when fixing a bug',
  terminal: 'a terminal: a command, the shell, a CLI; seen before a line the AI runs in bash, like npm install',
  test: 'a green checkmark in a box: test passed, verified, done; seen next to a spec file while the AI runs a suite of checks',
  thumbdown: 'a thumbs down: unhelpful, reject, dislike; seen under an AI reply, for telling the assistant its answer was unhelpful',
  thumbup: 'a thumbs up: helpful, approve, like; seen under an AI reply, for telling the assistant its answer was helpful',
  time: 'a clock: time, wait, schedule; seen beside a job queued to run nightly at 2 AM',
  toggle: 'on and off switches: setting, enable, disable; seen in settings next to an on/off option like auto-accept edits',
  traffic: 'a traffic light: status, pipeline stage, go/stop; seen in a deploy dashboard showing red, yellow, or green pipeline stages',
  trash: 'a bin: delete, remove, clean up; seen beside an unused file the AI suggests removing from the project',
  tree: 'a green tree: file tree, project structure, hierarchy; seen in the sidebar showing nested folders and files of the project',
  trend: 'a rising green line: growth, improvement, increase; seen on a chart showing code coverage rising over recent commits',
  trenddown: 'a falling red line: decrease, reduction, decline; seen on a chart showing bundle size shrinking after a refactor',
  trophy: 'a cup: win, best, a high score; seen beside the fastest run on a performance leaderboard after optimization',
  truck: 'a delivery truck: ship, deploy, release; seen next to a release being shipped out to production servers',
  umbrella: 'a blue umbrella: coverage, protection, safety; seen beside a coverage report showing which code paths the suite protects',
  undo: 'a curved back arrow: undo, revert, roll back; seen on a button next to an edit the AI just made to a file',
  upload: 'a green up arrow into tray: upload, push, send; seen next to a file being pushed from your laptop to a remote server',
  warning: 'a warning sign: a risk, a caution; seen beside a line the linter flags as possibly unsafe but not broken',
  wifi: 'a wifi signal: connected, online, network; seen in the status bar showing whether the app is connected online',
  wrench: 'a gray wrench with yellow tip: settings, configure, tools, fix; seen beside project configuration options for build and editor preferences',
};
// A picture not shipped in icons.js (icons/icons.py DROPPED, NJJ-126) is left out of the prompt and of every lookup.
for (const k of Object.keys(PICS)) if (!ICONS[k]) delete PICS[k];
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
  return k in PICS ? k : ALIAS[k] in PICS ? ALIAS[k] : undefined;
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
    const k = fitPic(w) ?? fitPic(WORDS[w]) ?? (w.length > 3 && w.endsWith('s') ? fitPic(w.slice(0, -1)) ?? fitPic(WORDS[w.slice(0, -1)]) : undefined);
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
