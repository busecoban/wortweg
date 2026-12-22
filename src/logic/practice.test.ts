import { describe, expect, test } from 'vitest'
import type { Word } from '../types'
import { getPracticeWords, pickPracticeRound, PRACTICE_ROUND_SIZE } from './practice'
import type { ProgressById } from './session'
import { makeProgress, makeRandom, makeVocabulary, makeWord } from './testData'

const getIds = (words: Word[]) => words.map((word) => word.id)

describe('getPracticeWords', () => {
  const vocabulary = {
    sets: [],
    words: [
      makeWord('haus', { pos: 'noun', article: 'das' }),
      makeWord('gehen'),
      makeWord('auto', { pos: 'noun', article: 'das' }),
    ],
  }

  test('contains only words that were asked before', () => {
    const progress = { haus: makeProgress(), gehen: makeProgress() }

    expect(getIds(getPracticeWords('meaning', vocabulary, progress))).toEqual(['haus', 'gehen'])
    expect(getIds(getPracticeWords('sentence', vocabulary, progress))).toEqual(['haus', 'gehen'])
  })

  test('contains only nouns for article questions', () => {
    const progress = { haus: makeProgress(), gehen: makeProgress() }

    expect(getIds(getPracticeWords('article', vocabulary, progress))).toEqual(['haus'])
  })

  test('contains words in every box, also words that are not due or already learned', () => {
    const progress = {
      haus: makeProgress({ box: 1, dueDate: '2099-01-01' }),
      gehen: makeProgress({ box: 5, learned: true }),
    }

    expect(getIds(getPracticeWords('sentence', vocabulary, progress))).toEqual(['haus', 'gehen'])
  })
})

describe('pickPracticeRound', () => {
  const vocabulary = makeVocabulary({ a: 15 })
  const seenAll: ProgressById = Object.fromEntries(
    vocabulary.words.map((word) => [word.id, makeProgress()]),
  )

  test('has a fixed number of different words', () => {
    const ids = getIds(pickPracticeRound('meaning', vocabulary, seenAll, makeRandom()))

    expect(ids).toHaveLength(PRACTICE_ROUND_SIZE)
    expect(new Set(ids).size).toBe(PRACTICE_ROUND_SIZE)
  })

  test('is shorter when fewer words were asked before', () => {
    const progress = { a1: makeProgress(), a2: makeProgress() }

    const ids = getIds(pickPracticeRound('meaning', vocabulary, progress, makeRandom()))

    expect(ids.sort()).toEqual(['a1', 'a2'])
  })

  test('is empty when no word was asked before', () => {
    expect(pickPracticeRound('meaning', vocabulary, {}, makeRandom())).toEqual([])
  })

  test('depends on the random numbers', () => {
    const pick = (seed: number) =>
      getIds(pickPracticeRound('meaning', vocabulary, seenAll, makeRandom(seed)))

    expect(pick(1)).toEqual(pick(1))
    expect(pick(1)).not.toEqual(pick(2))
  })
})
