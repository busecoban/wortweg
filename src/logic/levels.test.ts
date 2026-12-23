import { describe, expect, test } from 'vitest'
import { getCurrentSet, getEarlierWords, getLevelProgress, getLevels } from './levels'
import { pickSession } from './session'
import { makeLevels, makeProgress } from './testData'

const vocabulary = makeLevels()
const firstLevel = Object.fromEntries(
  ['a1', 'a2', 'a3'].map((id) => [id, makeProgress({ dueDate: '2026-06-01' })]),
)

describe('levels', () => {
  test('lists the levels that have sets', () => {
    expect(getLevels(vocabulary)).toEqual(['A1–A2', 'B1'])
    expect(getLevels({ ...vocabulary, sets: vocabulary.sets.slice(0, 1) })).toEqual(['A1–A2'])
  })

  test('the current set is the first one with a new word', () => {
    expect(getCurrentSet(vocabulary, {})?.id).toBe('a')
    expect(getCurrentSet(vocabulary, firstLevel)?.id).toBe('b')
  })

  test('counts the seen words of a level', () => {
    expect(getLevelProgress('A1–A2', vocabulary, firstLevel)).toEqual({ seen: 3, total: 3 })
    expect(getLevelProgress('B1', vocabulary, firstLevel)).toEqual({ seen: 0, total: 3 })
  })

  test('new words go on from the last A1–A2 set into the first B1 set', () => {
    const { newWords } = pickSession({
      vocabulary,
      progress: { a1: firstLevel.a1, a2: firstLevel.a2 },
      daily: { date: '2026-05-10', newIntroducedToday: 0 },
      newPerDay: 2,
      today: '2026-05-10',
    })

    expect(newWords.map((word) => word.id)).toEqual(['a3', 'b1'])
  })

  test('knows the words of an earlier level that belong to a set', () => {
    expect(getEarlierWords(vocabulary.sets[1], vocabulary).map((word) => word.id)).toEqual(['a2'])
  })
})
