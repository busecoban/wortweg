import { describe, expect, test } from 'vitest'
import type { Word } from '../types'
import {
  getPracticeWords,
  pickPracticeRound,
  pickSetVerbRound,
  PRACTICE_ROUND_SIZE,
  type PracticeCard,
} from './practice'
import type { ProgressById } from './session'
import { makeProgress, makeRandom, makeVocabulary, makeWord } from './testData'

const getIds = (words: Word[]) => words.map((word) => word.id)
const getCardIds = (cards: PracticeCard[]) => cards.map(({ word }) => word.id)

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

describe('hard words and sets', () => {
  const vocabulary = makeVocabulary({ a: 3, b: 2 })
  const progress = {
    a1: makeProgress({ wrongCount: 2 }),
    a2: makeProgress({ wrongCount: 1, box: 5, learned: true }),
    a3: makeProgress(),
    b1: makeProgress({ wrongCount: 1 }),
  }

  test('hard words are the ones with mistakes that are not learned', () => {
    expect(getIds(getPracticeWords('hard', vocabulary, progress))).toEqual(['a1', 'b1'])
  })

  test('a set id limits the words to that set', () => {
    expect(getIds(getPracticeWords('mixed', vocabulary, progress, 'a'))).toEqual(['a1', 'a2', 'a3'])
  })
})

describe('question types of a round', () => {
  const vocabulary = {
    sets: [],
    words: Array.from({ length: 10 }, (_, index) =>
      makeWord(`w${index}`, index < 5 ? { pos: 'noun', article: 'das' } : {}),
    ),
  }
  const progress: ProgressById = Object.fromEntries(
    vocabulary.words.map((word) => [word.id, makeProgress({ wrongCount: 1 })]),
  )

  test.each(['mixed', 'hard'] as const)('a %s round mixes them, articles for nouns only', (mode) => {
    const cards = [1, 2, 3].flatMap((seed) =>
      pickPracticeRound(mode, vocabulary, progress, makeRandom(seed)),
    )

    expect(new Set(cards.map(({ type }) => type))).toEqual(
      new Set(['meaning', 'article', 'sentence', 'reverse']),
    )
    expect(cards.filter(({ word, type }) => type === 'article' && word.pos !== 'noun')).toEqual([])
  })

  test('other rounds ask their own type', () => {
    const cards = pickPracticeRound('sentence', vocabulary, progress, makeRandom())

    expect(new Set(cards.map(({ type }) => type))).toEqual(new Set(['sentence']))
  })
})

describe('pickPracticeRound', () => {
  const vocabulary = makeVocabulary({ a: 15 })
  const seenAll: ProgressById = Object.fromEntries(
    vocabulary.words.map((word) => [word.id, makeProgress()]),
  )

  test('has a fixed number of different words', () => {
    const ids = getCardIds(pickPracticeRound('meaning', vocabulary, seenAll, makeRandom()))

    expect(ids).toHaveLength(PRACTICE_ROUND_SIZE)
    expect(new Set(ids).size).toBe(PRACTICE_ROUND_SIZE)
  })

  test('is shorter when fewer words were asked before', () => {
    const progress = { a1: makeProgress(), a2: makeProgress() }

    const ids = getCardIds(pickPracticeRound('meaning', vocabulary, progress, makeRandom()))

    expect(ids.sort()).toEqual(['a1', 'a2'])
  })

  test('is empty when no word was asked before', () => {
    expect(pickPracticeRound('meaning', vocabulary, {}, makeRandom())).toEqual([])
  })

  test('depends on the random numbers', () => {
    const pick = (seed: number) =>
      getCardIds(pickPracticeRound('meaning', vocabulary, seenAll, makeRandom(seed)))

    expect(pick(1)).toEqual(pick(1))
    expect(pick(1)).not.toEqual(pick(2))
  })
})

describe('plural questions in practice', () => {
  const vocabulary = {
    sets: [],
    words: [
      makeWord('house', { pos: 'noun', article: 'das', de: 'Haus', plural: 'Häuser' }),
      makeWord('window', { pos: 'noun', article: 'das', de: 'Fenster', plural: 'Fenster' }),
      makeWord('go'),
    ],
  }
  const progress: ProgressById = Object.fromEntries(
    vocabulary.words.map((word) => [word.id, makeProgress({ wrongCount: 1 })]),
  )

  test('the plural round takes only nouns with a plural to ask for', () => {
    expect(getIds(getPracticeWords('plural', vocabulary, progress))).toEqual(['house'])
  })

  test.each(['mixed', 'hard'] as const)('a %s round asks the plural of those only', (mode) => {
    const cards = Array.from({ length: 20 }, (_, seed) =>
      pickPracticeRound(mode, vocabulary, progress, makeRandom(seed + 1)),
    ).flat()

    const asked = cards.filter(({ type }) => type === 'plural')
    expect(new Set(getCardIds(asked))).toEqual(new Set(['house']))
  })
})

test('the verb round takes only words with verb forms', () => {
  const words = [makeWord('gehen', { de: 'gehen' }), makeWord('unknown')]
  const progress = { gehen: makeProgress(), unknown: makeProgress() }

  const found = getPracticeWords('conjugation', { sets: [], words }, progress)

  expect(getIds(found)).toEqual(['gehen'])
})

test('the verb round of a set asks each of its verbs once, seen or not', () => {
  const words = [
    makeWord('gehen', { de: 'gehen', setId: 'a' }),
    makeWord('tisch', { setId: 'a' }),
    makeWord('sehen', { de: 'sehen', setId: 'b' }),
  ]

  const cards = pickSetVerbRound(words, 'a', () => 0)

  expect(cards.map(({ word, type }) => [word.id, type])).toEqual([['gehen', 'conjugation']])
})
