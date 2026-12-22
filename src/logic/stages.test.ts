import { expect, test } from 'vitest'
import { getStage, isHard } from './stages'
import { makeProgress } from './testData'

test.each([
  [undefined, 'new'],
  [makeProgress({ box: 2 }), 'learning'],
  [makeProgress({ box: 3 }), 'known'],
  [makeProgress({ box: 5, learned: true }), 'learned'],
] as const)('the stage of %j is %s', (entry, expected) => {
  expect(getStage(entry)).toBe(expected)
})

test('a word is hard after a mistake, until it is learned', () => {
  expect(isHard(makeProgress())).toBe(false)
  expect(isHard(makeProgress({ wrongCount: 1 }))).toBe(true)
  expect(isHard(makeProgress({ wrongCount: 1, learned: true }))).toBe(false)
})
