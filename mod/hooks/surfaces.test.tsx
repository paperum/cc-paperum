import { expect, test } from 'claude-code/testing'
import { fitMech } from './mech.js'
import { fitProductFlow } from './product.js'
import { SAMPLE_STORY } from './memestory.js'

// The pane on the terminal and on the desktop app. The terminal's drawing must not change for the desktop's sake
// (NJJ-122): its hash is pinned below. The desktop draws the same page, in a monospaced face.
const product = fitProductFlow(JSON.stringify({
  title: 'Tic tac toe',
  rows: ['   TIC TAC TOE', '', '  ┌───┬───┐', '  │ X │ O │', '  └───┴───┘', '', '  Your turn   X wins!'],
  path: [{ at: 'Your turn', say: 'you pick a square' }, { at: 'X wins!', say: 'three in a row' }],
}))
const zoom = fitMech(JSON.stringify({
  show: 'motion', title: 'Win check', point: 'Every move runs the same 8 lines.',
  facts: ['Each move is checked', 'Eight lines can win'],
  parts: [
    { id: 'move', kind: 'thing', label: 'Player move', col: 0, row: 0, icon: 'game', text: 'a click' },
    { id: 'check', kind: 'gate', label: 'Three in a row?', col: 1, row: 0, open: false, waiting: 0 },
  ],
  pipes: [['move', 'check']],
  beats: [{ fact: 0, at: 'move', flow: ['move', 'check'], say: 'a move lands' }, { fact: 1, at: 'check', set: { check: { open: true } }, say: 'X wins' }],
}))
const SAVED = {
  history: ['ASKED: create tic tac toe'], task: 'create tic tac toe', tasks: ['Tic tac toe'],
  product, zoom: { story: zoom, secs: '1.0', pick: SAMPLE_STORY },
  flows: { lines: [[1, 'game page: ○ look → ■ make page → ▶ run', 14]], oldest: 1, at: 20, last: 20, asks: [{ at: 12, text: 'create tic tac toe' }] },
}

// A short stable hash of a string (FNV-1a), so the pinned value is one line.
const hash = (s: string): string => {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0
  return h.toString(16)
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`the page draws every panel on the ${surface}`, async ($, on) => {
    on('command.register', () => ({ value: { command: 'motion' } }))
    on('ui.open', () => ({ value: { isPlaced: true } }))
    on('state.get', () => ({ value: { value: SAVED, version: 1 } }))
    on('fs.read', () => ({ value: '' }))
    on('env.get', () => ({ value: '/home/test' }))
    on('ui.log', () => ({ value: undefined }))
    on('session.info', () => ({ value: { transcriptPath: '/none.jsonl' } }))
    on('fs.stat', () => ({ value: { kind: 'file', size: 0, mtimeMs: 0, isLink: false } }))
    on('clock.every', () => ({ value: undefined }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    await $.session.start({ cwd: '/', surface, isInteractive: true })
    const ui = await $.ui.mount({
      plugin: 'cc-paperum', component: 'Pane', requestId: 'cc-paperum', surface,
      props: { title: 'cc-paperum', isFocused: false, bodyColumns: 200, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
    })
    const text = JSON.stringify(await ui.drawn())
    for (const s of surface === 'desktop' ? ['WHAT', 'ZOOM', 'MEME', 'Tic tac toe', 'Win check'] : ['1 WHAT', '2 ZOOM', '4 MEME', 'Tic tac toe', 'Win check', 'create tic tac toe']) expect(text).toContain(s)
    if (surface === 'terminal') {
      // Pinned from HEAD 9a8ebaf, before the desktop work: the terminal draws exactly what it drew then.
      // A Client's handle is new on every mount, so it is left out.
      const fixed = JSON.stringify(JSON.parse(text, (k, v) => (k === 'handle' ? 0 : v)))
      expect(`${hash(fixed)} ${fixed.length}`).toBe('c14191da 94638')
      expect(text).not.toContain('"mono"')
    } else {
      // One SVG picture, under the size the element takes (131072 characters), and no Client.
      expect(text).toContain('<svg ')
      expect(text).not.toContain('zoomclient')
      const src = text.slice(text.indexOf('<svg '), text.indexOf('</svg>') + 6)
      expect(src.length).toBeLessThan(131072)
    }
    await ui.unmount()
  })
}
