import { describe, expect, test } from 'vitest'
import words from '../data/words.json'
import type { Vocabulary } from '../types'
import { applyPlacement, getPlacement, pickTestWords } from './placement'
import { getUnseenWords } from './session'
import { makeLevels, makeProgress, makeRandom, makeVocabulary } from './testData'

const vocabulary = words as Vocabulary
const test30 = pickTestWords(vocabulary, makeRandom())
const answers = (isRight: (index: number) => boolean) =>
  test30.map((word, index) => ({ word, correct: isRight(index) }))

describe('the test words', () => {
  test('are 30 words of different sets, A1–A2 first', () => {
    const sets = test30.map((word) => vocabulary.sets.find((set) => set.id === word.setId)!)

    expect(new Set(sets).size).toBe(30)
    expect(sets.map((set) => set.level)).toEqual([
      ...Array(18).fill('A1–A2'),
      ...Array(12).fill('B1'),
    ])
    expect(sets.map((set) => set.order)).toEqual(sets.map((set) => set.order).sort((a, b) => a - b))
  })
})

describe('the starting point', () => {
  test('is B1 if most A1–A2 answers are right', () => {
    expect(getPlacement(vocabulary, answers((index) => index > 2))).toEqual({ level: 'B1' })
  })

  test('is else the first A1–A2 set with a mistake', () => {
    const placement = getPlacement(vocabulary, answers((index) => index < 5 || index % 2 === 0))

    expect(placement).toEqual({ level: 'A1–A2', startSet: test30[5].setId })
  })
})

describe('applying the result', () => {
  const data = {
    version: 1 as const,
    progress: { a1: makeProgress() },
    settings: { newPerDay: 10 },
    daily: { date: '2026-05-10', newIntroducedToday: 0 },
  }
  const levels = makeLevels()
  const [a1, a2, a3] = levels.words
  const given = [
    { word: a1, correct: true },
    { word: a2, correct: true },
    { word: a3, correct: false },
  ]

  test('puts only new words answered correctly into box 4', () => {
    const result = applyPlacement(data, given, { level: 'B1' }, '2026-05-10')

    expect(Object.keys(result.progress).sort()).toEqual(['a1', 'a2'])
    expect(result.progress.a1).toBe(data.progress.a1)
    expect(result.progress.a2).toMatchObject({ box: 4, dueDate: '2026-05-17', skipCheck: true })
    expect(result.settings.newWordsLevel).toBe('B1')
  })

  test('new words start at the chosen set, the earlier ones follow', () => {
    const { sets, words: list } = makeVocabulary({ a: 1, b: 1, c: 1 })

    const ids = getUnseenWords({ sets, words: list }, {}, 'A1–A2', 'b').map((word) => word.id)

    expect(ids).toEqual(['b1', 'c1', 'a1'])
  })
})
