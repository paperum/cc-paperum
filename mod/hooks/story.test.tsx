import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'cc-paperum', component: 'Pane', requestId: 'cc-paperum',
  props: { title: 'cc-paperum', isFocused: false, bodyColumns: 89, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

for (const mode of ['story', 'memes'] as const) {
  test(`/motion ${mode} draws a picture in the pane`, async ($, on) => {
    on('command.register', () => ({ value: { command: 'motion' } }))
    on('ui.open', () => ({ value: { isPlaced: true } }))
    on('ui.panes', () => ({ value: [{ id: 'cc-paperum', title: 'cc-paperum', isShown: true, isFocused: false, isPlaced: true }] }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
    await $.command.run({ command: 'motion', args: mode, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 89 } })
    const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
    // Drawn as colored text (a Raster did not show in Apple Terminal's dock): many cells have a full-color background.
    const all = await ui.findAll({ type: 'Text' })
    const colored = all.filter((n) => { const c = String((n as unknown as { props: { backgroundColor?: string } }).props.backgroundColor ?? ''); return c.startsWith('#') && c.length === 7 }).length
    expect(colored).toBeGreaterThan(200)
    await ui.unmount()
  })
}
