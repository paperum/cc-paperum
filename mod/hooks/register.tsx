import type { CoreEngineInterface, Register } from 'claude-code'

import { Canvas } from './canvas.js'
import { bgOf, colorOf, hex, rows } from './cells.js'
import type { ZoomProps } from './zoomclient.js'
import { scenes } from './scenes.js'
import { checkMech, fitCover, fitMap, fitMech, fitShow, keepSourced, mapPrompt, mechShowPrompt, MECH_H, mechCoverPrompt, mechFrames, mechPrompt, mechRepairPrompt, mechScene, mechSystem, MECH_W } from './mech.js'
import type { Mech } from './mech.js'
import { fitManga, mangaPrompt, mangaScene } from './manga.js'
import type { Manga } from './manga.js'
import { ACCENTS, accent, busiestPart, doingScene, pageHeight, PAGE_H, PAGE_W, pageScene, partOf, plainStep, sameThing, setAccent, waitScene, ZOOM_TOP, zoomRows } from './page.js'
import { fitProductFlow, productFlowPrompt, productFrames, productScene } from './product.js'
import type { Product } from './product.js'
import type { PlanItem } from './page.js'
import { tasks } from './tasks.js'
import { MEME_H, MEME_W, MEMES } from './memes.js'
import { memeStoryStill, SAMPLE_STORY, STORY_H, STORY_W, type MemeStory } from './memestory.js'
import { fitPick, memePickPrompt } from './memepick.js'
import { memeFrames, memeScene } from './meme.js'
import { ASK_WORDS, askPrompt, fitFlowLines, FLOW_BATCH, flowReader, FLOWS_H, flowsCanvas, flowsPrompt, nowCanvas } from './flows.js'
import type { Meme } from './meme.js'
import type { Cost } from '../types'

const PANE = 'cc-paperum'
const KEY = 'view'
const W = PAGE_W
// The docked pane asks to be as wide as the engine allows (45% of the terminal; user 2026-12-03 "increase pane
// width"). A width the person dragged the dock to still wins.
const PANE_COLS = 400
// One page: the whole map (still), the task machine (the only part that moves), the live step (still).
const H = PAGE_H
const TICK_MS = 50
const HOLD = 50 // frames the end state stays
const EVERY_MS = 12000 // while a task runs, a new picture at most this often
const FILE_TOOLS = ['Edit', 'MultiEdit', 'Write', 'NotebookEdit'] // tools that change a file
// The picture made for the current task, and how long the model took to write it.
// scene: an emoji meme scene (demos only). pick: the real meme picture of the task, made by its own
// call and shown after the mechanism as one still picture (all its panels at once).
type Pic = { story: Mech; secs: string; scene?: Meme; pick?: MemeStory }
const PICK_FRAMES = 40 // the picture, then its labels and caption come in over 2 s, then it holds
// All frames of the task picture: the mechanism, then its meme when there is one.
const picFrames = (p: Pic): number => mechFrames(p.story) + (p.pick ? PICK_FRAMES : p.scene ? memeFrames(p.scene) : 0)
let lastPick: MemeStory | undefined // the last real meme of this session, for /motion story
let taskPic: Pic | undefined
// Level 2: the map of the thing the current task builds, still, under the session row.
let bigPic: Pic | undefined
// Level 1: the things the session built, oldest first (each one's map title). A map that says "new"
// adds one; any other map renames the last. newFor = the task whose map added the last one.
let things: string[] = []
let newFor = ''
let live: Pic | undefined // the task picture on screen now
// The session as a comic: one panel per step, told by an unseen narrator. Made when a turn ends.
let comic: Manga | undefined
// Subject level: one full task explained in motion. /motion <id> shows one; the next task picture replaces it.
type Subject = { title: string; scene: (cv: Canvas, t: number) => void; frames?: number; titleAt?: (t: number) => string }
// The built-in demos were project-specific and are not shipped. Add your own here.
const SUBJECTS: Record<string, Subject> = {}
let fixed: Subject | undefined
// Files the mod writes go to the user's ~/.claude folder, which always exists.
const HOME_DIR = `${typeof process !== 'undefined' && process.env?.HOME ? process.env.HOME : '.'}/.claude`
const SHOW_FILE = `${HOME_DIR}/cc-paperum-show.txt`
// Open tabs claim different accent colors: a tab takes the first color no live tab holds, and renews its
// claim every minute. A claim that is not renewed for 15 minutes is free again. With more tabs than colors,
// the extra tabs pick by hash.
const ACCENT_FILE = `${HOME_DIR}/cc-paperum-accents.json`
let accentAt = 0
async function claimAccent($: Pick<CoreEngineInterface, 'fs'>, id: string, force = false): Promise<void> {
  const now = Date.now()
  if (!force && now - accentAt < 60_000) return
  accentAt = now
  let book: Record<string, { n: number; at: number }> = {}
  try { book = JSON.parse(await $.fs.read(ACCENT_FILE) as string) } catch { /* first claim */ }
  for (const k of Object.keys(book)) if (!(now - (book[k]?.at ?? 0) < 15 * 60_000)) delete book[k]
  const used = new Set(Object.entries(book).filter(([k]) => k !== id).map(([, v]) => v.n))
  const mine = book[id]?.n
  const n = mine !== undefined && ACCENTS.includes(mine) && !used.has(mine) ? mine : ACCENTS.find(a => !used.has(a))
  book[id] = { n: n ?? 0, at: now }
  if (n === undefined) setAccent(id)
  else setAccent(n)
  void $.fs.write(ACCENT_FILE, JSON.stringify(book)).catch(() => undefined)
}
const FIXED_FRAMES = 10 * 40 // 10 slots (8 panels, 2 page holds), 2 s each at 50 ms a frame
let memes = false // /motion memes: the meme template pictures, 3 s each, big (the pane asks for more rows)
let story = false // /motion story: a task told with real meme pictures, one per step (loops)
let flows: Canvas | undefined // /motion flows: the flow language and its 15 families, until another /motion
// Where the pane was last drawn (the person saw no pane while the engine said it was placed, 2026-12-02).
let seen = { surface: '', placement: '', cols: 0, rows: 0, n: 0 }
let bodyCols = W // the pane's width now, from its last render
const MEME_FRAMES = 60
let hold = false // a demo picture from the .show file stays until the next prompt
let wordsOnly = '' // set when the model chose no picture for the current task: words explain it better
let history: string[] = [] // earlier asks and answers of this session
let samples = false // true after /motion: play the 20 ready samples
let sample = 0
let pinned = false
let still = false // true after /motion stop: show the end frame only, nothing moves
let shown = '' // the cells on screen now
let frameNo = 0
let asked = 0
let drawing = 0 // model calls in flight
let task = ''
let steps: string[] = []
let doing: string[] = [] // the same steps in plain words, for the panel while no picture is ready
let agentNow = '' // 'thinking…' before the first step of a prompt, 'done' when the turn ended, '' working
// Claude Code's own to-do list (TodoWrite, or TaskCreate/TaskUpdate), for the HOW row.
let plan: PlanItem[] = []
const PLAN_TOOLS = ['TodoWrite', 'TaskCreate', 'TaskUpdate', 'TaskList', 'TaskGet']
let lastAsk = 0
// 1 WHAT: the product as its user sees it. Drawn again only when the product changes. prodNo = its frame.
let product: { p: Product; secs: string } | undefined
let prodNo = 0
// 2 ZOOM: the task picture (live) plays once WHAT has stopped, rests ZOOM_REST frames, then plays again.
// zoomNo = its frame. (It was panel 4 under HOW; HOW is gone, 2026-12-02.)
let zoomNo = 0
// ZOOM is a Client (zoomclient.tsx) with its own frame clock: a frame of its picture does not run ui.render, so
// the rest of the pane is not drawn again (NJJ-89: the pane showed 8 changes a second of the 20 asked for).
// The hooks module decides when it plays; the Client posts { done } when the play and its rest are over.
// zoomNo is then only the frame it shows while not playing: 0, or the end frame.
const ZOOM_CLIENT = true
let zoomPlay = false
let zoomEpoch = 0
let zoomBand: { y: number; h: number; story: Mech } | undefined // set by grid(): where the Client sits
const ZOOM_REST = 60 // 3 s on the end frame
let zoomFor: Mech | undefined // the picture zoomH was measured for
let zoomH = 0
const whatDone = (): boolean => !product || prodNo > productFrames(product.p)
let prodBusy = false
let prodAgain = false
let showComic = false // /motion comic: the session comic in place of the page, until the next prompt

// What the mod's own model calls cost this session. Haiku 5.5 list price, $ per 1M tokens, prompts
// under 100K (claude-api skill, cached 2026-11-03). Cache read 0.1x and cache write 1.25x of input.
// On a claude.ai login nothing is billed: this is the list price, not a bill.
const PRICE = { in: 0.10, out: 0.50, read: 0.01, write: 0.125 }
// Opus 5.5: $4 in, $20 out, cache read $0.20, 5-minute cache write 1.25x (claude-api skill, 2026-12-02).
const OPUS_PRICE = { in: 4, out: 20, read: 0.20, write: 5 }
// Sonnet 5.5: $2 in, $10 out, cache read $0.10, write 1.25x (claude-api skill models.md, 2026-12-03).
const SONNET_PRICE = { in: 2, out: 10, read: 0.10, write: 2.5 }
let cost: Cost = { calls: 0, tokIn: 0, tokOut: 0, usd: 0, by: {} }
type Ask = Parameters<CoreEngineInterface['model']['complete']>[0]
async function complete($: Pick<CoreEngineInterface, 'model'>, kind: string, req: Ask) {
  const r = await $.model.complete(req)
  if (r.isAnswered) {
    const u = r.usage
    const p = req.model === 'opus' ? OPUS_PRICE : req.model === 'sonnet' ? SONNET_PRICE : PRICE
    const usd = (u.input_tokens * p.in + u.output_tokens * p.out + u.cache_read_input_tokens * p.read + u.cache_creation_input_tokens * p.write) / 1e6
    const k = (cost.by[kind] ??= { calls: 0, usd: 0 })
    k.calls++
    k.usd += usd
    cost.calls++
    cost.tokIn += u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens
    cost.tokOut += u.output_tokens
    cost.usd += usd
  }
  return r
}
const money = (usd: number): string => '$' + (usd < 0.01 ? usd.toFixed(4) : usd.toFixed(2))
const tok = (n: number): string => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n))

// The cost goes to a document, not to the pane. It is rewritten after each save.
const COST_DOC = `${HOME_DIR}/cc-paperum-cost.md`
// The last model answer that was not valid JSON, with its length, to see why.
const BAD_DOC = `${HOME_DIR}/cc-paperum-bad-answer.txt`
const started = new Date().toISOString().slice(0, 16).replace('T', ' ')
function costDoc(): string {
  return [
    '# What cc-paperum costs',
    '',
    'Written by the mod itself. It counts the tokens of every small-model call the pane makes and prices them at list price.',
    '',
    `- Session started: ${started} (UTC). Updated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} (UTC).`,
    `- Calls: ${cost.calls}. Tokens in: ${tok(cost.tokIn)}. Tokens out: ${tok(cost.tokOut)}.`,
    `- **Total: ${money(cost.usd)}** at list price.`,
    '',
    '| Kind | What it is | Calls | $ |',
    '|---|---|---|---|',
    ...Object.entries(cost.by).map(([k, v]) => `| ${k} | ${KINDS[k] ?? ''} | ${v.calls} | ${money(v.usd)} |`),
    '',
    '## How it is priced',
    '',
    '- Model: Haiku, except `product` (WHAT) and `scene` (meme fill), which use Opus 5.5 at $4 in, $20 out per 1M tokens.',
    '- Haiku 5.5 list price per 1M tokens: $0.10 in, $0.50 out (claude-api reference, cached 2026-11-03).',
    '- Cache read $0.01 and cache write $0.125: worked out as 0.1x and 1.25x of the input price.',
    '- On a claude.ai login nothing is billed. This is the list price, not a bill.',
    '- The count covers this session. A new session starts again from 0.',
    '',
  ].join('\n')
}
const KINDS: Record<string, string> = {
  picture: 'task picture: draw, choose moving or still, repair',
  map: 'whole map of the session',
  check: 'check of a picture against the source',
  scene: 'real meme picture of the main change, shown after the picture',
  comic: 'session comic when a turn ends',
  product: 'WHAT picture: the product as its user sees it',
  flows: 'NOW block of /motion flows: families of work, one batch of steps every 30 s',
}

// The map part being built now: the map's ◉ part, else the part of the last step.
function herePart(): { label: string; files?: string[] } | undefined {
  const m = bigPic?.story
  const id = busiestPart(m, steps.filter(s => FILE_TOOLS.includes(s.split(' ')[0] ?? ''))) ?? m?.here ?? partOf(m, steps.at(-1) ?? '')
  return (m?.parts as { id: string; label: string; files?: string[] }[] | undefined)?.find(p => p.id === id)
}
function nowPart(): string {
  return herePart()?.label ?? ''
}

// Story and memes are drawn as colored text too: a Raster did not show in the person's
// Apple Terminal dock while text did (2026-12-02).
function grid(): Canvas {
  zoomBand = undefined
  if (flows) return flows
  if (story) return storyCanvas()
  if (memes) return memeCanvas()
  // The meme no longer takes over the pane after the picture: it waits for /motion story (2026-12-02).
  const one = samples ? (tasks[sample] ?? tasks[0]!) : undefined
  // A sample, a subject, a demo picture or the comic: one big picture with its title, not the page.
  if (one || fixed || (live && hold) || (showComic && comic)) {
    const cv = new Canvas(W, MECH_H + 2)
    const t = one ? Math.min(1, frameNo / 90) : fixed ? Math.min(1, frameNo / (fixed.frames ?? FIXED_FRAMES)) : live ? Math.min(1, frameNo / mechFrames(live.story)) : 1
    const title = one ? one.prompt : fixed ? (fixed.titleAt?.(t) ?? fixed.title) : live ? live.story.title : 'the session so far'
    cv.put(0, 0, title.slice(0, W), 'bold')
    const sub = new Canvas(MECH_W, MECH_H)
    if (one) scenes[one.scene]?.(sub, t, one.params || {})
    else if (fixed) fixed.scene(sub, t)
    else if (live) mechScene(sub, t, live.story)
    else mangaScene(sub, 1, comic!)
    for (let y = 0; y < MECH_H; y++) for (let x = 0; x < MECH_W; x++) cv.g[y + 2]![x + 1] = sub.g[y]![x]!
    return cv
  }
  // ZOOM is as tall as its picture: the page fits the screen (2026-12-02).
  const zs = live?.story
  if (zs && zoomFor !== zs) { zoomFor = zs; zoomH = zoomRows((c, t) => mechScene(c, t, zs)) }
  const cv = new Canvas(W, zs ? pageHeight(zoomH) : H)
  pageScene(cv, {
    whole: bigPic?.story,
    mapBusy: busy.big,
    plan,
    doing,
    state: agentNow,
    tasks: things,
    changed: steps.filter(s => FILE_TOOLS.includes(s.split(' ')[0] ?? '')),
    title: product?.p.title || bigPic?.story.title || task.split('\n').join(' ') || undefined,
    note: prodBusy ? (product ? 'updating…' : '') : product ? `made in ${product.secs} s` : '',
    step: steps.at(-1) ?? '',
    stepText: doing.at(-1),
    zoom: !!task,
    // 2 ZOOM: the task picture, else Claude Code's steps while it is on the way.
    zoomTitle: live?.story.title,
    zoomCaption: !!live,
    memeReady: !!live?.pick,
    drawZoom: live
      ? ZOOM_CLIENT && zoomH > 2 ? () => undefined : c => mechScene(c, Math.min(1, zoomNo / mechFrames(live!.story)), live!.story)
      : c => doingScene(c, doing, busy.task, agentNow || (wordsOnly ? 'working · ' + wordsOnly : busy.task || doing.length ? '' : 'waiting'), 0),
    // 1 WHAT: the product picture, else the ☺ that waits for it.
    drawWhat: product ? c => productScene(c, prodNo, product!.p) : c => waitScene(c, '', prodBusy, frameNo),
  })
  if (ZOOM_CLIENT && zs && zoomH > 2) zoomBand = { y: ZOOM_TOP + 1, h: zoomH - 2, story: zs }
  // 4 MEME under the page (2026-12-02): the task's meme, a scroll down from the page. A still picture:
  // every step at once, one under the other. Wider than the page (STORY_W); a narrower pane cuts its right side.
  // The NOW block of the flows under the page (the person, 2026-12-03: "add it to the panel"), then the meme.
  // At most FLOWS_H lines in all.
  const pick = live?.pick
  // Every panel keeps its place; no panel ever replaces another (user 2026-12-03: "replacing constantly is
  // disturbing. dont use it"). The panels flow by the pane's width, each placed where it fits:
  // NOW to the right of the pictures when NOW_MIN columns are left there, else under them; then the MEME to
  // the right when MEME_MIN columns are left, else under the rest. The meme is drawn whole, fit to the pane's
  // width (user 2026-12-03: "the meme should always be seen full"); a short pane scrolls down to it.
  const rows = Math.max(20, seen.rows || 40)
  const nowW = Math.min(W, bodyCols - W - 2)
  const nowRight = nowW >= NOW_MIN
  const now = nowCanvas(nowRight ? nowW : W, flowBatch)
  // The page's empty bottom rows are cut, so NOW under it starts one row after its last drawn row (user
  // 2026-12-03: "remove the gap").
  let ph = cv.g.length
  while (ph > 1 && cv.g[ph - 1]!.every(([ch]) => ch === ' ')) ph--
  const nh = now.g.length
  const leftH = nowRight ? Math.max(ph, nh) : ph + 1 + nh
  const leftW = nowRight ? W + 2 + nowW : W
  const room = bodyCols - leftW - 2
  const memeRight = room >= MEME_MIN
  const mc = pick ? stillOf(pick, memeRight ? room : Math.max(30, Math.min(bodyCols, STORY_W)), rows - 1) : undefined
  const mh = mc ? mc.g.length + 1 : 0
  const all = new Canvas(Math.max(leftW, mc ? (memeRight ? leftW + 2 + mc.w : mc.w) : 0),
    mc && memeRight ? Math.max(leftH, mh) : leftH + (mc ? 1 + mh : 0))
  paste(all, cv, 0, 0, W)
  if (nowRight) paste(all, now, W + 2, 0, nowW)
  else paste(all, now, 0, ph + 1, W)
  if (!mc) return all
  const [mx, my] = memeRight ? [leftW + 2, 0] : [0, leftH + 1]
  all.put(mx, my, ' 4 MEME ', `bold black ${accent.on}`)
  all.put(mx + 9, my, 'the task as a meme', `bold ${accent.fg}`)
  paste(all, mc, mx, my + 1, mc.w)
  return all
}

const MEME_MIN = 50, NOW_MIN = 40

/** src's first w columns onto dst at (x, y), as many rows as fit. */
function paste(dst: Canvas, src: Canvas, x: number, y: number, w: number, from = 0, to = src.g.length): void {
  for (let r = from; r < to && y + r - from < dst.g.length; r++) {
    for (let c = 0; c < w && x + c < dst.w; c++) dst.g[y + r - from]![x + c] = src.g[r]?.[c] ?? [' ', '']
  }
}

// The still meme is drawn once per story and room: it does not move.
let stillKey = ''
let stillFor: MemeStory | undefined
let stillCv: Canvas | undefined
function stillOf(s: MemeStory, w = STORY_W, h = Infinity): Canvas {
  const key = `${w}x${h}`
  if (stillFor !== s || stillKey !== key || !stillCv) { stillFor = s; stillKey = key; stillCv = memeStoryStill(s, w, h) }
  return stillCv
}

// JSON round trip: the host refuses props that hold `undefined` (it drops those keys here).
const zoomProps = (b: { story: Mech; h: number }): ZoomProps =>
  JSON.parse(
    JSON.stringify({
      story: b.story,
      zh: b.h,
      play: zoomPlay && !still,
      at: still ? mechFrames(b.story) : zoomNo,
      epoch: zoomEpoch,
      rest: ZOOM_REST,
    }),
  )
// What the Client is told, as one string: when it changes the pane is drawn again.
const zoomSig = (): string => (zoomBand ? `${zoomPlay && !still}|${zoomEpoch}|${still ? 'end' : zoomNo}` : '')
const key = (cv: Canvas): string => cv.g.map(r => r.map(([ch, c]) => ch + c).join('|')).join('\n')

// The meme view: each picture centered in MEME_W x MEME_H (clipped to the pane); the last row names it.
const memeSize = (): [number, number] => [Math.min(MEME_W, bodyCols), MEME_H + 1]
function memeCanvas(): Canvas {
  const [cols, rows] = memeSize()
  const i = Math.floor(frameNo / MEME_FRAMES) % MEMES.length
  const meme = MEMES[i]!
  const cv = new Canvas(cols, rows)
  const dx = Math.floor((cols - meme.w) / 2), dy = Math.floor((MEME_H - meme.h) / 2)
  meme.rows.forEach((row, r) => {
    for (let k = 0; k * 13 < row.length; k++) {
      const x = k + dx, at = k * 13
      if (x >= 0 && x < cols) cv.g[dy + r]![x] = [row[at]!, `#${row.slice(at + 1, at + 7)} on-#${row.slice(at + 7, at + 13)}`]
    }
  })
  cv.put(0, rows - 1, `${i + 1}/${MEMES.length}  ${meme.name}`, 'dim')
  return cv
}

// The meme story view: the same still picture as under the page, every step at once (2026-12-02).
// It tells the current task's meme when there is one, else a sample.
function storyCanvas(): Canvas {
  return stillOf(live?.pick ?? lastPick ?? SAMPLE_STORY, Math.max(30, bodyCols), Math.max(20, seen.rows || 40))
}

const asks = { task: 0, big: 0 }

// The session's memory lives in $.state: a reload of the mod starts the module's variables over.
const SAVED = { plugin: 'cc-paperum', key: 'saved' } as const
function save($: Pick<CoreEngineInterface, 'state' | 'fs'>): void {
  if (cost.calls) void $.fs.write(COST_DOC, costDoc()).catch(() => undefined)
  // The log is saved here too: a save without it wiped it, and the log was gone after a reload (2026-12-03).
  void $.state.set(SAVED, { history, task, cost, tasks: things, ...(flowBatch ? { flows: { lines: flowLines, oldest: flowOldest, at: flowAt, asks: flowBatch.asks, last: flowBatch.last } } : {}), ...(product ? { product: product.p } : {}), ...(comic ? { comic } : {}), ...(bigPic ? { big: bigPic as unknown as { story: object; secs: string } } : {}), ...(taskPic ? { zoom: { story: taskPic.story as unknown as object, secs: taskPic.secs, ...(taskPic.pick ? { pick: taskPic.pick as unknown as object } : {}) } } : {}) })
}

// Asks the small model to write a picture; a newer ask of the same kind wins over an older one.
// The first picture is shown at once. If the check finds problems, one repair replaces it.
// One drawing of each kind at a time. A newer ask used to throw the running one away: with a tool
// call every few seconds and a picture taking longer than EVERY_MS, no picture reached the pane until
// the task was over (2026-12-02 test). Now a newer ask waits and runs once, with the latest steps.
const busy = { task: false, big: false }
const again: { task?: string; big?: string } = {}
function draw($: Pick<CoreEngineInterface, 'model' | 'ui' | 'clock' | 'state' | 'fs' | 'http' | 'env' | 'session'>, answer: string, whole = false): void {
  const kind = whole ? 'big' : 'task'
  if (busy[kind]) {
    again[kind] = answer
    return
  }
  busy[kind] = true
  const mine = ++asks[kind]
  // 4 ZOOM shows the inside of the ◉ part (approved 2026-12-02); before the map has one, the whole task.
  const here = whole ? undefined : herePart()
  const input = { task, steps, answer, history: [...history], whole, part: here && { label: here.label, files: here.files } }
  drawing++
  void (async () => {
    const t0 = await $.clock.now()
    const ask = async (prompt: string, retry = true): Promise<{ story: Mech; text: string } | undefined> => {
      const r = await complete($, whole ? 'map' : 'picture', { model: 'haiku', prompt, system: mechSystem, effort: 'low', maxTokens: whole ? 800 : 1500, timeoutMs: 30000 })
      if (mine !== asks[kind]) return undefined
      if (!r.isAnswered) return void $.ui.log(`no picture (${r.reason})`)

      const source = [...input.history, input.task, ...input.steps, input.answer].join('\n')
      let story: Mech
      try {
        story = whole ? fitMap(r.text) : fitMech(r.text)
      } catch (err) {
        // A broken answer (2026-12-02: "Expected '}'"): keep it to see why, then ask once more.
        const note = `${new Date().toISOString()} ${whole ? 'map' : 'picture'} ${(err as Error).message} out_tokens=${r.usage.output_tokens} chars=${r.text.length}\n${r.text}\n`
        void $.fs.write(BAD_DOC, note).catch(() => undefined)
        if (retry) return ask(prompt, false)
        throw err
      }

      return { story: keepSourced(story, source), text: r.text }
    }
    const put = async (story: Mech): Promise<void> => {
      const pic = { story, secs: (((await $.clock.now()) - t0) / 1000).toFixed(1) }
      // The whole map is still: a new one replaces it by a jump, and the task picture keeps playing.
      if (whole) {
        // A map of an earlier prompt that came in late would put the wrong thing on top.
        if (input.task !== task) return
        bigPic = pic
        const name = story.title || 'this task'
        // A "new" map of the same product (same first words) is not a new thing.
        const same = things.length > 0 && sameThing(things.at(-1) ?? '', name)
        if (!things.length || (story.isNew && newFor !== input.task && !same)) {
          things = [...things.slice(-11), name]
          // A new thing: its own WHAT picture, not the last thing's.
          if (things.length > 1) drawProduct($)
          newFor = input.task
        } else things = [...things.slice(0, -1), name]
        save($)
      }
      else if (hold) return
      // A picture of an earlier prompt that came in late: the new task is shown instead.
      else if (input.task !== task) return
      else if (story.show === 'none') {
        // No picture fits: the task panel goes empty rather than keep an old, unrelated picture.
        live = undefined
        wordsOnly = 'no picture: words explain this step better'
      } else {
        taskPic = pic
        live = pic
        fixed = undefined
        wordsOnly = ''
        frameNo = 0
        zoomNo = 0
        zoomPlay = false
        zoomEpoch++
        save($)
      }
      samples = false
      void $.ui.open({ id: PANE, title: 'cc-paperum', columns: PANE_COLS })
    }
    try {
      // Is a picture worth it here, and moving or still? A short separate ask, run beside the drawing.
      const choose = async (): Promise<string> => {
        if (whole) return 'still'
        const r = await complete($, 'picture', { model: 'haiku', prompt: mechShowPrompt(input), system: mechSystem, effort: 'low', maxTokens: 60, timeoutMs: 15000 })
        return r.isAnswered ? fitShow(r.text) : 'motion'
      }
      // The real meme of the main change: its own call, beside the drawing (one call for both picked
      // the wrong scene: facts eval e3 37/52 vs e2 40/52). A failed check shows no meme.
      const source = [...input.history, input.task, ...input.steps, input.answer].join('\n')
      // A meme is for the main change: a task that changed no file gets none.
      const changed = input.steps.some(s => FILE_TOOLS.includes(s.split(' ')[0] ?? ''))
      // The meme is on demand: drawn for a task that changed a file, shown only by /motion story.
      // One model call picks a template (or "none") and fills its boxes; a failed check shows nothing.
      const sceneAsk = whole || !changed ? Promise.resolve(undefined) : (async () => {
        const r = await complete($, 'scene', { model: 'sonnet', prompt: memePickPrompt(input), system: mechSystem, effort: 'low', maxTokens: 4000, timeoutMs: 90000 })
        try { return r.isAnswered ? fitPick(r.text, source) : undefined } catch { return undefined }
      })().catch(() => undefined)
      const attach = (pick: MemeStory | undefined, to: Mech): void => {
        if (!pick || mine !== asks[kind] || live?.story !== to) return
        live.pick = pick
        lastPick = pick
        save($)
      }
      const [a, show] = await Promise.all([ask(whole ? mapPrompt(input) : mechPrompt(input)), choose()])
      if (!a || mine !== asks[kind]) return
      a.story.show = show as Mech['show']
      await put(a.story)
      // The map has no beats: nothing for the check and repair, which look at the beats.
      if (whole) return
      void sceneAsk.then(pick => attach(pick, a.story))
      if (a.story.show === 'none') return
      // Check against the source: a separate ask writes the source as a chain of links and says
      // which links the picture shows. The repair is kept only if it has fewer problems.
      const cover = async (story: Mech, links?: string[]): Promise<{ links: string[]; problems: string[] }> => {
        const c = await complete($, 'check', { model: 'haiku', prompt: mechCoverPrompt(input, story, links), system: mechSystem, effort: 'low', maxTokens: 400, timeoutMs: 15000 })
        return c.isAnswered ? fitCover(c.text) : { links: [], problems: [] }
      }
      const done = answer !== ''
      const c = await cover(a.story)
      if (mine !== asks[kind]) return
      const problems = [...checkMech(a.story, { done }), ...c.problems]
      if (!problems.length) return save($)
      const b = await ask(mechRepairPrompt(input, a.text.slice(a.text.indexOf('{'), a.text.lastIndexOf('}') + 1), problems))
      if (!b) return
      const left = checkMech(b.story, { done }).length + (c.links.length ? (await cover(b.story, c.links)).problems.length : 0)
      if (mine === asks[kind] && left < problems.length) {
        const pick = live?.pick
        await put(b.story)
        if (pick && live) live.pick = pick
        else void sceneAsk.then(p => attach(p, b.story))
      }
    } catch (err) {
      $.ui.log(`no picture (${(err as Error).message})`)
    } finally {
      drawing--
      save($)
      busy[kind] = false
      const next = again[kind]
      if (next !== undefined) {
        delete again[kind]
        draw($, next, whole)
      }
    }
  })()
}

// The comic of the session so far; a newer ask wins over an older one.
let comicAsk = 0

// The NOW block of /motion flows (the person, 2026-12-03): the session read in batches of FLOW_BATCH rows,
// the next batch every FLOW_MS while the page is shown. Sonnet finds the families of work in a batch and draws
// each; a last family that does not end in the batch is left out, and the next batch starts at its first row.
// The rows come from the session transcript (flowRows), so they hold the whole session and survive a reload.
// Eval: evals/facts/flowlines.mjs b1s, Sonnet: 117/127 lines true, 37/40 batches leave the open family out.
let flowBatch: { lines: [number, string, number][]; first: number; last: number; asks: { at: number; text: string }[] } | null = null
let flowAt = 0 // the first row of the next new batch; 0 before the first batch
let flowOldest = 0 // the first row read so far; the past walk goes on from it
let flowLines: [number, string, number][] = [] // every family line read so far
const askShort = new Map<string, string>() // the short form of each group of asks, by its log rows
let flowSeen = 0 // the session's rows at the last call: a short batch is read again only when rows were added
let flowBusy = false
const FLOW_MS = 30000
// The transcript is read in parts from where the last read ended: one read takes at most 4 MiB, and a long
// session's transcript was 132 MB (the NOW block never showed, 2026-12-03).
let flowRd = flowReader()
let flowOff = 0
const FLOW_CHUNK = 2 * 1024 * 1024
function nextFlows($: Pick<CoreEngineInterface, 'model' | 'ui' | 'state' | 'fs' | 'session'>): void {
  if (flowBusy) return
  flowBusy = true
  void (async () => {
    try {
      const { transcriptPath } = await $.session.info()
      await claimAccent($, transcriptPath)
      const { size } = await $.fs.stat(transcriptPath)
      if (size < flowOff) {
        flowRd = flowReader()
        flowOff = 0
      }
      while (flowOff < size) {
        const length = Math.min(FLOW_CHUNK, size - flowOff)
        flowRd.add((await $.fs.read(transcriptPath, { offset: flowOff, length })) as string)
        flowOff += length
      }
      const rows = flowRd.rows()
      // The log starts at the current steps and walks back into the past (user 2026-12-03: "make the log have
      // in focus always from current to prev, and the past is scrollable like in a terminal"). The first batch
      // is the newest FLOW_BATCH rows. Then each call reads new rows when there are any, else the batch just
      // before the oldest read, until the session's start. All batches are kept, newest first.
      if (!flowAt) flowAt = flowOldest = Math.max(1, rows.length - FLOW_BATCH + 1)
      const fresh = rows.length >= flowAt && rows.length !== flowSeen
      const back = !fresh && flowOldest > 1
      if (!fresh && !back) return
      const first = fresh ? flowAt : Math.max(1, flowOldest - FLOW_BATCH)
      const part = fresh ? rows.slice(first - 1, first - 1 + FLOW_BATCH) : rows.slice(first - 1, flowOldest - 1)
      const last = first + part.length - 1
      const short = fresh && part.length < FLOW_BATCH
      if (fresh) flowSeen = rows.length
      // 16000 tokens, not 4000: Sonnet's thinking used them all and the reply had no text ("no NOW block
      // (empty-reply)" lines in the chat, 2026-12-03). A failed read is not shown in the chat: the same
      // rows are read again at the next tick. Failures are counted in the cost document instead.
      const flowsCall = () => complete($, 'flows', { model: 'sonnet', prompt: flowsPrompt(part, first), effort: 'low', maxTokens: 16000, timeoutMs: 90000 })
      let r = await flowsCall()
      if (!r.isAnswered) {
        const k = (cost.by[`flows failed: ${r.reason}`] ??= { calls: 0, usd: 0 })
        k.calls++
        return
      }
      // A broken reply is asked once more before it counts as a failure (same as the map and picture calls).
      try {
        fitFlowLines(r.text, first, last)
      } catch {
        const again = await flowsCall()
        if (again.isAnswered) r = again
      }
      // A reply that is not valid JSON (2026-12-03: "Expected '}'" in the chat every 30 s, as the same rows
      // are read again each tick) is handled like an unanswered call: counted in the cost document, not shown
      // in the chat. The broken reply is kept in BAD_DOC to see why.
      let got: ReturnType<typeof fitFlowLines>
      try {
        got = fitFlowLines(r.text, first, last)
      } catch (err) {
        const k = (cost.by['flows failed: bad-json'] ??= { calls: 0, usd: 0 })
        k.calls++
        void $.fs.write(BAD_DOC, `${new Date().toISOString()} flows rows ${first}-${last} ${(err as Error).message} out_tokens=${r.usage.output_tokens} chars=${r.text.length}\n${r.text}\n`).catch(() => undefined)
        return
      }
      if (fresh) {
        // A full batch where no family ends moves on anyway; a short one waits for more rows.
        flowAt = got.next > first || short ? got.next : last + 1
      } else flowOldest = first // a family still open at the batch's end is left out: it was cut by the newer batch
      flowLines = [...flowLines, ...got.lines]
      // The person's asks in the rows read, and the one just before them (the one the oldest steps answer).
      const ask = (s: string, i: number) => (s.startsWith('ASKED: ') ? [{ at: i + 1, text: s.slice('ASKED: '.length) }] : [])
      const inRead = rows.flatMap(ask).filter(a => a.at >= flowOldest)
      const before = rows.slice(0, flowOldest - 1).flatMap(ask).slice(-1)
      // Asks in short, only where needed (user 2026-12-03: "summarize only long or multiple user requests"):
      // asks with no family between them make one group, shown as one ☺ line. A group of one ask of at most
      // ASK_WORDS words shows as typed; any other group gets one Sonnet call over all its asks, kept by the
      // group's rows. At most ASK_WORDS words; a longer answer is cut. No answer: the asks as typed.
      // Eval: evals/facts/asksummary.mjs a2 (single asks), 36/40 within 8 words, all 40 true to the request.
      const groups: { at: number; text: string }[][] = []
      for (const a of [...before, ...inRead]) {
        const g = groups.at(-1)
        const prev = g?.at(-1)
        if (g && prev && !flowLines.some(([, , at]) => at > prev.at && at <= a.at)) g.push(a)
        else groups.push([a])
      }
      const wordsOf = (s: string) => s.split('\n').join(' ').split(' ').filter(Boolean)
      const keyOf = (g: { at: number }[]) => g.map(a => a.at).join(',')
      const needs = groups.filter(g => (g.length > 1 || wordsOf(g[0]!.text).length > ASK_WORDS) && !askShort.has(keyOf(g)))
      await Promise.all(needs.map(async g => {
        const s = await complete($, 'ask', { model: 'sonnet', prompt: askPrompt(g.map(a => a.text).join('\n')), effort: 'low', maxTokens: 100, timeoutMs: 30000 })
        const words = s.isAnswered ? wordsOf(s.text) : []
        if (words.length) askShort.set(keyOf(g), words.length > ASK_WORDS ? `${words.slice(0, ASK_WORDS).join(' ')}…` : words.join(' '))
      }))
      const asks = groups.map(g => ({ at: g[0]!.at, text: askShort.get(keyOf(g)) ?? g.map(a => a.text).join(' · ') }))
      flowBatch = { lines: flowLines, first: flowOldest, last: rows.length, asks }
      save($)
      if (flows) {
        flows = flowsCanvas(STORY_W, flowBatch)
        shown = ''
      }
    } catch (err) {
      // No transcript file yet is normal before the first prompt: say nothing then.
      if (!/ENOENT/.test((err as Error).message)) $.ui.log(`no NOW block (${(err as Error).message})`)
    } finally {
      flowBusy = false
    }
  })()
}
function drawComic($: Pick<CoreEngineInterface, 'model' | 'ui' | 'state' | 'fs'>, answer: string): void {
  const mine = ++comicAsk
  const input = { history: [...history], task, answer }
  void (async () => {
    try {
      const r = await complete($, 'comic', { model: 'haiku', prompt: mangaPrompt(input), system: mechSystem, effort: 'low', maxTokens: 600, timeoutMs: 20000 })
      if (mine === comicAsk && r.isAnswered) {
        comic = fitManga(r.text)
        save($)
      }
    } catch (err) {
      $.ui.log(`no comic (${(err as Error).message})`)
    }
  })()
}

// 1 WHAT: the product as the person who uses it sees it. One at a time; an ask that comes while one is
// drawn runs once after it, with the latest steps. A broken answer is asked once more.
function drawProduct($: Pick<CoreEngineInterface, 'model' | 'ui' | 'clock' | 'state' | 'fs'>, answer = ''): void {
  if (prodBusy) {
    prodAgain = true
    return
  }
  prodBusy = true
  drawing++
  const changed = steps.filter(s => FILE_TOOLS.includes(s.split(' ')[0] ?? ''))
  // The files this task changed name the product (2026-12-02): without them a session about two products drew the other one.
  const files = [...new Set(changed.map(s => s.split(' ').slice(1).join(' ')))]
  const input = { task, steps: changed, answer, history: [...history], files }
  void (async () => {
    const t0 = await $.clock.now()
    try {
      for (const last of [false, true]) {
        // Opus for WHAT (user 2026-12-02): ~$0.03 a task at list price. Opus 5.5 always thinks: room for it.
        // One picture with the flow or relations moving through it (user 2026-12-03: "not to change images but to represent flow").
        const r = await complete($, 'product', { model: 'opus', prompt: productFlowPrompt(input), system: mechSystem, effort: 'low', maxTokens: 8000, timeoutMs: 120000 })
        if (!r.isAnswered) return void $.ui.log(`no product picture (${r.reason})`)
        try {
          product = { p: fitProductFlow(r.text), secs: (((await $.clock.now()) - t0) / 1000).toFixed(1) }
          prodNo = 0
          return
        } catch (err) {
          void $.fs.write(BAD_DOC, `${new Date().toISOString()} product ${(err as Error).message} chars=${r.text.length}\n${r.text}\n`).catch(() => undefined)
          if (last) throw err
        }
      }
    } catch (err) {
      $.ui.log(`no product picture (${(err as Error).message})`)
    } finally {
      drawing--
      prodBusy = false
      save($)
      if (prodAgain) {
        prodAgain = false
        drawProduct($, answer)
      }
    }
  })()
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'motion',
      description: 'Moving explainer pane. /motion memes shows the meme pictures, /motion story shows the meme of the current task (else a sample). /motion stop shows still end frames, /motion play moves again; /motion plays 20 samples, /motion task goes back, /motion comic shows the session comic, /motion cost shows what the pane cost, /motion flows shows the flow language and its 15 families',
    })
    // This session's accent color (the transcript file name is unique per session).
    // Not awaited: the pane opens first, the color comes a moment later (waiting here made tab switches slow).
    void (async () => {
      try {
        const info = await $.session.info()
        await claimAccent($, info.transcriptPath, true)
      } catch (err) { $.ui.log(`no accent claim (${(err as Error).message})`) }
    })()
    const { value } = await $.state.get(SAVED)
    if (value) {
      history = value.history
      task = value.task
      comic = value.comic
      bigPic = value.big as unknown as Pic | undefined
      things = value.tasks ?? []
      // A saved picture of the old kind (frames that change) is dropped and drawn again as one picture with
      // its flow (2026-12-03: "i still see changing images").
      if (value.product?.path) product = { p: value.product as Product, secs: 'before' }
      else if (value.product && task) drawProduct($)
      // 4 ZOOM keeps its picture over a reload: before, it fell back to "reading the task…" until the next
      // prompt (2026-12-02). Shown still, at its last frame; WHAT and ZOOM do not play again.
      if (value.zoom) {
        taskPic = { story: value.zoom.story as unknown as Mech, secs: value.zoom.secs, ...(value.zoom.pick ? { pick: value.zoom.pick as unknown as MemeStory } : {}) }
        lastPick = taskPic.pick
        live = taskPic
        zoomNo = mechFrames(taskPic.story) + 1
        frameNo = picFrames(taskPic)
      }
      if (product) prodNo = productFrames(product.p) + 1
      if (value.cost) cost = value.cost
      // The log read so far survives a reload and shows at once, not after the next model call.
      if (value.flows) {
        flowLines = value.flows.lines
        flowOldest = value.flows.oldest
        flowAt = value.flows.at
        flowBatch = { lines: flowLines, first: flowOldest, last: value.flows.last, asks: value.flows.asks ?? [] }      }
    }
    void $.ui.open({ id: PANE, title: 'cc-paperum', columns: PANE_COLS })
    // A one-time ask to play a subject when the mod loads: the file names it and is then emptied.
    const ask = await $.fs.read(SHOW_FILE).catch(() => '')
    if (ask.trim() === 'story') {
      story = true
      frameNo = 0
      void $.ui.open({ id: PANE, title: 'cc-paperum', columns: PANE_COLS, rows: STORY_H + 2 })
      void $.fs.write(SHOW_FILE, '').catch(() => undefined)
    }
    if (ask.trim() === 'flows') {
      flows = flowsCanvas(STORY_W, flowBatch)
      nextFlows($)
      void $.fs.write(SHOW_FILE, '').catch(() => undefined)
    }
    // The NOW block moves on one batch every FLOW_MS; it is on the task page and on the flows page.
    nextFlows($)
    $.clock.every(FLOW_MS, () => nextFlows($))
    if (ask.trim() === 'memes') {
      memes = true
      frameNo = 0
      void $.ui.open({ id: PANE, title: 'cc-paperum', columns: PANE_COLS, rows: MEME_H + 2 })
      void $.fs.write(SHOW_FILE, '').catch(() => undefined)
    }
    // A ready picture as JSON ({story, scene}): shown as the task picture until the next prompt.
    if (ask.trim().startsWith('{')) {
      try {
        const p = JSON.parse(ask) as { story: Mech; scene?: Meme }
        live = { story: p.story, scene: p.scene, secs: 'demo' }
        hold = true
        samples = false
        fixed = undefined
        frameNo = 0
      } catch { /* not a picture */ }
      void $.fs.write(SHOW_FILE, '').catch(() => undefined)
    }
    if (SUBJECTS[ask.trim()]) {
      fixed = SUBJECTS[ask.trim()]
      frameNo = 0
      void $.fs.write(SHOW_FILE, '').catch(() => undefined)
    }
    $.clock.every(TICK_MS, () => {
      const last = fixed && !samples ? (fixed.frames ?? FIXED_FRAMES) : live && !samples ? picFrames(live) : 90
      // A picture plays once and then stays on its end frame. Only the samples loop.
      if (!still) {
        // The waiting ☺ walks for as long as the picture is on the way.
        if (frameNo < last || samples || memes || story || (!live && drawing > 0)) frameNo++
        // WHAT and ZOOM take turns, so only one panel moves at a time: WHAT plays, then ZOOM plays and rests
        // on its end frame, then WHAT plays again. (Before 2026-12-03 WHAT played once and then stood still:
        // "why the WHAT has no motion?") With no ZOOM picture, WHAT rests ZOOM_REST and plays again.
        // (HOW is gone, 2026-12-02: ZOOM showed the same, and better.)
        const pf = product ? productFrames(product.p) : 0
        if (product && prodNo <= pf) {
          if (++prodNo > pf) zoomNo = 0
        } else if (live && !hold && ZOOM_CLIENT && zoomBand) {
          // The Client plays ZOOM and posts { done } (ui.message below). Only the start is decided here.
          if (zoomPlay) { /* playing */ }
          else if (zoomNo === 0) { zoomPlay = true; zoomEpoch++ }
          else if (product) prodNo = 0
          else zoomNo = 0
        } else if (live && !hold) {
          if (zoomNo <= mechFrames(live.story) + ZOOM_REST) zoomNo++
          else if (product) prodNo = 0
          else zoomNo = 0
        } else if (product && ++prodNo > pf + ZOOM_REST) prodNo = 0
        if (samples && frameNo > last + HOLD) {
          frameNo = 0
          if (!pinned) sample = (sample + 1) % tasks.length
        }
      }
      const now = key(grid()) + zoomSig()
      if (now === shown) return
      shown = now
      void $.ui.invalidate('ui.render')
    })

    return next(e)
  })

  // A first picture from the task alone, as soon as the prompt is sent.
  on('prompt.submit', async ($, e, next) => {
    const text = e.text.trim()
    if (e.isMeta || e.command || text.length < 4) return next(e)
    task = text
    hold = false
    story = false
    // flows stays while Claude works (the person, 2026-12-03); only another /motion leaves it.
    // A new prompt does not remove the picture (the person, 2026-12-03: "a new prompt should not remove the
    // image, just a new image or words should"). It stays until a new picture or the words replace it.
    // This undoes the 2026-12-02 rule that showed the status at once.
    doing = []
    wordsOnly = ''
    agentNow = 'thinking…'
    if (!live) frameNo = 0
    // A to-do list that is all done belongs to the task before.
    if (plan.every(p => p.status === 'completed')) plan = []
    history.push('ASKED: ' + text.slice(0, 400))
    save($)
    steps = []
    // 0: the first real step draws at once. Nothing is drawn from the prompt alone (user 2026-12-03: the
    // panels are not allowed to guess); until a step happens they show "waiting".
    lastAsk = 0
    showComic = false

    return next(e)
  })

  // While the task runs: a new picture from the real steps so far.
  on('tool.call', async ($, e, next) => {
    const f = e as unknown as Record<string, unknown>
    const what = f.file_path ?? f.command ?? f.pattern ?? f.description ?? ''
    steps.push(`${e.tool} ${String(what)}`.slice(0, 120))
    if (steps.length > 200) steps = steps.slice(-100)
    if (f.agentId === undefined && PLAN_TOOLS.includes(e.tool)) {
      // The to-do list: TodoWrite sends it whole; TaskCreate adds one (its id is in the result).
      const r = await next(e)
      if (e.tool === 'TodoWrite' && Array.isArray(f.todos)) {
        plan = (f.todos as { content: string; status: string }[]).map((t, i) => ({ id: String(i), text: t.content, status: t.status }))
      } else if (e.tool === 'TaskCreate') {
        const id = (r.result as { task?: { id?: string } } | undefined)?.task?.id
        if (id) plan = [...plan, { id, text: String(f.subject ?? ''), status: 'pending' }]
      } else if (e.tool === 'TaskUpdate') {
        const st = f.status as string | undefined
        plan = st === 'deleted' ? plan.filter(p => p.id !== f.taskId) : plan.map(p => (p.id === f.taskId ? { ...p, status: st ?? p.status, text: (f.subject as string | undefined) ?? p.text } : p))
      }
      return r
    }
    if (f.agentId === undefined) {
      doing = [...doing.slice(-20), plainStep(e.tool, f)]
      agentNow = ''
      // 4 ZOOM follows the work: a new task picture at most every EVERY_MS.
      const now = await $.clock.now()
      if (task && now - lastAsk > EVERY_MS) {
        lastAsk = now
        draw($, '')
        // The task map comes with the first real step, from what the session did, not from the prompt.
        if (steps.length === 1) draw($, '', true)
      }
      // WHAT is drawn when the first file of the task is touched: the files name the product.
      if (task && FILE_TOOLS.includes(e.tool) && steps.filter(s => FILE_TOOLS.includes(s.split(' ')[0] ?? '')).length === 1) drawProduct($)
    }

    return next(e)
  })

  // When the turn ends: a picture of what Claude did and answered.
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) agentNow = 'done'
    if (e.agentId === undefined && e.reason === 'answer' && task && e.answer.trim().length > 20) {
      draw($, e.answer)
      draw($, e.answer, true)
      // The product changed when the turn changed a file.
      if (!product || steps.some(s => FILE_TOOLS.includes(s.split(' ')[0] ?? ''))) drawProduct($, e.answer)
      void drawComic($, e.answer)
      history.push('ANSWERED: ' + e.answer.trim().slice(0, 600))
      if (history.length > 60) history = history.slice(-40)
      save($)
    }

    return next(e)
  })

  // The reply says when the pane is open but not drawn (the person saw nothing, 2026-12-02).
  on('command.run', { command: 'motion' }, async ($, e) => {
   const out = await (async (): Promise<{ text: string }> => {
    const id = e.args.trim()
    await $.ui.open({ id: PANE, title: 'cc-paperum', columns: PANE_COLS })
    frameNo = 0
    // The flow language: 20 symbols and the 15 flow families of real sessions, still.
    flows = id === 'flows' ? flowsCanvas(STORY_W, flowBatch) : undefined
    if (flows) {
      shown = ''
      if (!flowBatch) nextFlows($)
      return { text: `Showing the flow language: 20 symbols and 15 flow families from 573 real episodes. On top, NOW reads this session ${FLOW_BATCH} steps at a time and shows the families that end in them; the next batch every 30 s. It stays while Claude works; /motion task goes back.` }
    }
    if (id === 'stop' || id === 'play') {
      still = id === 'stop'
      if (still) frameNo = fixed && !samples ? (fixed.frames ?? FIXED_FRAMES) : live && !samples ? picFrames(live) : 90 // the end frame carries the point
      shown = ''

      return { text: still ? 'Stopped. The pane shows the end frame of each picture. /motion play starts it again.' : 'Playing.' }
    }
    if (id === 'cost') {
      const rows = Object.entries(cost.by).map(([k, v]) => `  ${k.padEnd(8)} ${String(v.calls).padStart(4)} calls  ${money(v.usd)}`)

      return { text: [`cc-paperum this session: ${cost.calls} Haiku calls, ${tok(cost.tokIn)} tokens in, ${tok(cost.tokOut)} out, ${money(cost.usd)} at list price.`, ...rows, `A claude.ai login bills $0; this is the list price. Written to ${COST_DOC}.`].join('\n') }
    }
    if (SUBJECTS[id]) {
      samples = false
      story = false
      fixed = SUBJECTS[id]

      return { text: `Showing the "${id}" task in motion. Your next picture replaces it.` }
    }
    fixed = undefined
    story = id === 'story'
    if (story) {
      samples = false
      memes = false
      await $.ui.open({ id: PANE, title: 'cc-paperum', columns: PANE_COLS, rows: STORY_H + 2 })
      const s = live?.pick ?? lastPick
      return { text: s ? `Showing this task's meme: ${s.title}. Your next prompt goes back.` : 'No meme for a task yet: showing a sample story. Your next prompt goes back.' }
    }
    memes = id === 'memes'
    if (memes) {
      samples = false
      await $.ui.open({ id: PANE, title: 'cc-paperum', columns: PANE_COLS, rows: MEME_H + 2 })
      return { text: `Showing ${MEMES.length} meme pictures, 3 s each, in full color. /motion task goes back.` }
    }
    if (id === 'comic') {
      samples = false
      live = undefined
      showComic = true

      return { text: comic ? 'Showing the session comic. Your next picture replaces it.' : 'No comic yet: it is made when a turn ends.' }
    }
    if (id === 'task') {
      samples = false
      showComic = false

      return { text: 'Showing the picture of your current task.' }
    }
    const found = tasks.findIndex(t => t.id === id)
    if (id && found < 0) {
      return { text: `Unknown id "${id}". Use: task, or one of ${tasks.map(t => t.id).join(', ')}` }
    }
    samples = true
    pinned = found >= 0
    if (pinned) sample = found

    return { text: pinned ? `Playing sample "${id}".` : 'Playing the 20 samples. Your next task switches back to its own picture.' }
   })()
    const pane = (await $.ui.panes()).find(p => p.id === PANE)
    const why = pane && 'reason' in pane ? String((pane as { reason?: unknown }).reason ?? '') : ''
    const where = !pane ? ' [pane not open]' : !pane.isShown ? ` [pane open but not drawn${why ? `: ${why}` : ''}]` : ''
    const drawn = seen.n ? ` [drawn ${seen.n}x on ${seen.surface}, seat ${seen.placement}, ${seen.cols}x${seen.rows}]` : ' [never drawn]'
    return { text: out.text + where + drawn }
  })

  // The ZOOM Client says its picture and rest have played: WHAT plays again (or ZOOM, with no WHAT).
  on('ui.message', async ($, e, next) => {
    const d = e.data as { done?: number } | null
    if (e.element === 'zoom' && d && typeof d === 'object' && d.done === zoomEpoch && zoomPlay) {
      zoomPlay = false
      zoomNo = product && live ? mechFrames(live.story) + 1 : 0
      if (product) prodNo = 0
      shown = ''
      void $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    seen = { surface: e.surface, placement: String((e.props as { placement?: unknown }).placement ?? '?'), cols: e.props.bodyColumns, rows: e.props.scroll?.bodyRows ?? 0, n: seen.n + 1 }
    if (e.surface !== 'terminal') {
      const { Text } = $.ui.resolve(e)

      return <Text>cc-paperum draws in the terminal only.</Text>
    }
    const { Box, Button, Client, Text } = $.ui.resolve(e)
    const textRows = (c: Canvas) => rows(c).map((spans, y) => (
      <Text key={String(y)} wrap="clip">
        {spans.map((s, i) => {
          const w = s.c.split(' ')
          return <Text key={String(i)} color={hex(colorOf(s.c))} backgroundColor={hex(bgOf(s.c))} bold={w.includes('bold')} dimColor={w.includes('dim')}>{s.text}</Text>
        })}
      </Text>
    ))
    // The cells x0..x1, y0..y1 of a canvas, as a canvas of their own.
    const part = (c: Canvas, x0: number, x1: number, y0: number, y1: number): Canvas => {
      const o = new Canvas(Math.max(0, x1 - x0), Math.max(0, y1 - y0))
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) o.g[y - y0]![x - x0] = c.g[y]?.[x] ?? [' ', '']
      return o
    }
    bodyCols = e.props.bodyColumns
    // One key freezes the picture where it is; the same key starts it again.
    const toggle = (): void => {
      still = !still
      shown = ''
    }

    return (
      <Box flexDirection="column">
        <Box key={KEY} flexDirection="column">
              {(() => {
                const cv = grid()
                const band = zoomBand
                if (!band) return textRows(cv)
                // The page column: the rows above ZOOM's picture, then the picture (a Client, with the frame's two
                // side cells beside it), then the rows below. NOW and MEME stand in a column of text to its right.
                const w = PAGE_W
                const end = band.y + band.h
                return (
                  <Box flexDirection="row">
                    <Box flexDirection="column">
                      {textRows(part(cv, 0, w, 0, band.y))}
                      <Box flexDirection="row">
                        <Box flexDirection="column">{textRows(part(cv, 0, 1, band.y, end))}</Box>
                        <Client key="zoom" module="./zoomclient.tsx" props={zoomProps(band)} width={MECH_W} height={band.h} />
                        <Box flexDirection="column">{textRows(part(cv, w - 1, w, band.y, end))}</Box>
                      </Box>
                      {textRows(part(cv, 0, w, end, cv.g.length))}
                    </Box>
                    {cv.w > w ? <Box flexDirection="column">{textRows(part(cv, w, cv.w, 0, cv.g.length))}</Box> : null}
                  </Box>
                )
              })()}
            </Box>
        <Button key="freeze" hotkey="p" plain onPress={toggle}>freeze / play</Button>
      </Box>
    )
  })
}
