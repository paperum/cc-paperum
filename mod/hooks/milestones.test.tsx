import { expect, test } from 'claude-code/testing'
import { milestones, outcome } from './milestones.js'

test('reads and repeated edits are not key steps; the first edit of a file is', () => {
  const m = milestones()
  expect(m.see('Read', { file_path: 'src/a.ts' })).toBeUndefined()
  expect(m.see('Bash', { command: 'ls src' }, { text: 'a.ts', isReadOnly: true })).toBeUndefined()
  expect(m.see('Edit', { file_path: 'src/a.ts' })?.kind).toBe('new')
  expect(m.see('Edit', { file_path: 'src/a.ts' })).toBeUndefined()
  expect(m.keys()).toEqual(['changed src/a.ts'])
})

test('a test run is key only when it turns from pass to fail or back', () => {
  const m = milestones()
  expect(m.see('Bash', { command: 'bun test' }, { text: '12 pass\n0 fail' })?.line).toBe('tests pass: 12 passed (bun test)')
  expect(m.see('Bash', { command: 'bun test' }, { text: '12 pass\n0 fail' })).toBeUndefined()
  expect(m.see('Bash', { command: 'bun test' }, { text: '11 pass\n1 fail', isError: true })?.line).toBe('tests now fail: 1 failed (bun test)')
  expect(m.see('Bash', { command: 'bun test' }, { text: '12 pass\n0 fail' })?.line).toBe('tests now pass: 12 passed (bun test)')
})

test('a new error is key, the same error again is not; a commit is key', () => {
  const m = milestones()
  const err = { text: 'Error: cannot find module x', isError: true }
  expect(m.see('Bash', { command: 'node run.js' }, err)?.kind).toBe('error')
  expect(m.see('Bash', { command: 'node run.js' }, err)).toBeUndefined()
  expect(m.see('Bash', { command: 'git commit -m "Fix the cache key"' }, { text: '1 file changed' })?.line).toBe('commit: Fix the cache key')
})

test('outcome reads the usual words of test tools', () => {
  expect(outcome('Tests: 3 failed, 9 passed').ok).toBe(false)
  expect(outcome('9 passed in 1.2s').ok).toBe(true)
  expect(outcome('src/a.ts(3,1): error TS2304: Cannot find name').ok).toBe(false)
})
