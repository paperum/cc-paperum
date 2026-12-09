import { expect, test } from 'claude-code/testing'
import { fitMech, TEMPLATES } from './mech.js'

const fit = (template: string, parts: object[], beats: object[] = [{ at: parts[0] && (parts[0] as { id: string }).id, say: 'go' }]) =>
  fitMech(JSON.stringify({ template, parts, beats })) as unknown as { template: string; pipes: string[][]; notes: string[]; beats: { flow?: string[] }[]; parts: { id: string; col: number; row: number }[] }
const box = (id: string, role?: string) => ({ id, role, kind: 'box', label: id })

test('a chain packs its steps and snakes: right, right, down, left, left', () => {
  const m = fit('chain', [box('a', 'step1'), box('c', 'step3'), box('d', 'step4')])
  expect(m.parts.map((p) => [p.id, p.col, p.row])).toEqual([['a', 0, 0], ['c', 1, 0], ['d', 2, 0]])
  expect(m.pipes).toEqual([['a', 'c'], ['c', 'd']])
  const six = fit('chain', ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => box(id)))
  expect(six.parts.map((p) => [p.col, p.row])).toEqual([[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]])
})

test('the code draws the arrows: a flow off the template is dropped, a flow back up an arrow is kept', () => {
  const m = fit('layers', [box('ui', 'caller'), box('wrap', 'wrapper'), box('llm', 'core')], [{ flow: ['ui', 'llm'], say: 'skip' }, { flow: ['llm', 'wrap'], say: 'back up' }])
  expect(m.pipes).toEqual([['ui', 'wrap'], ['wrap', 'llm']])
  expect(m.beats.map((b) => b.flow)).toEqual([undefined, ['llm', 'wrap']])
  expect(m.notes.some((n) => n.includes('not an arrow'))).toBe(true)
})

test('an unknown template is a chain, and a part with no free role is dropped', () => {
  const m = fit('spiral', ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((id) => box(id)))
  expect(m.template).toBe('chain')
  expect(m.parts.length).toBe(8)
})

test('every template, short and long, places its roles in distinct cells', () => {
  for (const [name, t] of Object.entries(TEMPLATES)) for (let n = 2; n <= t.roles.length; n++) {
    const m = fit(name, t.roles.slice(0, n).map((r) => box(r, r)))
    expect(new Set(m.parts.map((p) => `${p.col},${p.row}`)).size).toBe(m.parts.length)
    expect(m.notes).toEqual([])
  }
})
