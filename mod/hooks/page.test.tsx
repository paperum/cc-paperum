import { expect, test } from 'claude-code/testing'
import { fitMech } from './mech.js'
import { fitProductFlow } from './product.js'
import { SAMPLE_STORY } from './memestory.js'

const PANE = {
  plugin: 'cc-paperum', component: 'Pane', requestId: 'cc-paperum', surface: 'terminal',
  props: { title: 'cc-paperum', isFocused: false, bodyColumns: 200, placement: 'dock', scroll: { offset: 0, bodyRows: 60 }, view: {} },
} as const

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

// The page draws its panels from what the session saved: WHAT, ZOOM, NOW and the MEME.
test('the page draws every panel from the saved session', async ($, on) => {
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
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)
  const text = JSON.stringify(await ui.drawn())
  for (const s of ['1 WHAT', '2 ZOOM', '4 MEME', 'Tic tac toe', 'Win check', 'create tic tac toe']) expect(text).toContain(s)
  await ui.unmount()
})
