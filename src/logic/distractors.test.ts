import { describe, expect, test } from 'vitest'
import vocabularyJson from '../data/words.json'
import type { Vocabulary, Word } from '../types'
import { pickDistractors, shuffle } from './distractors'
import { makeRandom, makeWord } from './testData'

/** Ids of all words that can appear next to the answer. */
function findPossibleIds(answer: Word, words: Word[]): string[] {
  const ids = Array.from({ length: 50 }, (_, seed) =>
    pickDistractors(answer, words, makeRandom(seed + 1)).map((word) => word.id),
  )
  return [...new Set(ids.flat())].sort()
}

describe('pickDistractors', () => {
  const answer = makeWord('a1', { de: 'kochen', tr: 'pişirmek, yemek yapmak' })

  test('picks two words with the same part of speech from the same set', () => {
    const words = [
      answer,
      makeWord('a2'),
      makeWord('a3'),
      makeWord('a4'),
      makeWord('noun', { pos: 'noun' }),
      makeWord('b1', { setId: 'b' }),
    ]

    expect(pickDistractors(answer, words, makeRandom())).toHaveLength(2)
    expect(findPossibleIds(answer, words)).toEqual(['a2', 'a3', 'a4'])
  })

  test('uses other sets only for the missing options', () => {
    const words = [
      answer,
      makeWord('a2'),
      makeWord('b1', { setId: 'b' }),
      makeWord('b2', { setId: 'b' }),
      makeWord('noun', { pos: 'noun', setId: 'b' }),
    ]

    const [first, second] = pickDistractors(answer, words, makeRandom())

    expect(first.id).toBe('a2')
    expect(second.setId).toBe('b')
    expect(findPossibleIds(answer, words)).toEqual(['a2', 'b1', 'b2'])
  })

  test.each([
    ['the German form', { de: 'kochen' }],
    ['the whole Turkish meaning', { tr: 'pişirmek, yemek yapmak' }],
    ['one of several Turkish meanings', { tr: 'yemek yapmak' }],
  ])('skips a word that shares %s with the answer', (_, changes) => {
    const words = [answer, makeWord('a2', changes), makeWord('a3'), makeWord('a4')]

    expect(findPossibleIds(answer, words)).toEqual(['a3', 'a4'])
  })

  test.each([
    ['German form', { de: 'gehen' }],
    ['Turkish meaning', { tr: 'gitmek' }],
  ])('never picks two words with the same %s', (_, changes) => {
    const words = [
      answer,
      makeWord('a2', changes),
      makeWord('a3', changes),
      makeWord('a4'),
    ]

    for (let seed = 1; seed <= 50; seed++) {
      const ids = pickDistractors(answer, words, makeRandom(seed)).map((word) => word.id)
      expect(ids).toContain('a4')
    }
  })

  test('gives the same result for the same random numbers', () => {
    const words = [answer, ...['a2', 'a3', 'a4', 'a5'].map((id) => makeWord(id))]

    expect(pickDistractors(answer, words, makeRandom(7))).toEqual(
      pickDistractors(answer, words, makeRandom(7)),
    )
  })

  // Stricter than the fallback rule: options from the same topic make better questions. Only a
  // set whose other words mean the same as each other may lend one option from elsewhere.
  test('finds two options for every published word, nearly always from the same set', () => {
    const { words } = vocabularyJson as Vocabulary
    const borrowing: string[] = []

    for (const word of words) {
      const options = pickDistractors(word, words, makeRandom())
      expect(options, word.id).toHaveLength(2)
      expect(options[0].setId, word.id).toBe(word.setId)
      if (options[1].setId !== word.setId) borrowing.push(word.id)
    }

    // Listed by name, so that a new case is noticed.
    expect(borrowing).toEqual(['beliebt', 'toll', 'super', 'sportlich', 'aktiv', 'muede'])
  })
})

test('shuffle can produce every order and keeps the original list', () => {
  const items = ['x', 'y', 'z']
  const orders = Array.from({ length: 100 }, (_, seed) =>
    shuffle(items, makeRandom(seed + 1)).join(''),
  )

  expect(new Set(orders).size).toBe(6)
  expect(items).toEqual(['x', 'y', 'z'])
})

describe('a note in brackets', () => {
  test('does not make a different meaning', () => {
    const answer = makeWord('rechnung', { tr: 'fatura, hesap' })
    const words = [answer, makeWord('konto', { tr: 'hesap (banka)' }), makeWord('a'), makeWord('b')]

    const picked = pickDistractors(answer, words, makeRandom())

    expect(picked.map((word) => word.id).sort()).toEqual(['a', 'b'])
  })
})
