import { describe, expect, test } from 'vitest'
import { createDeck, getHardDeck, getSeenDeck, getSetDeck, moveCard, showAgain } from './cards'
import { makeProgress, makeRandom, makeVocabulary } from './testData'

const vocabulary = makeVocabulary({ a: 3, b: 2 })
const ids = (words: { id: string }[]) => words.map((word) => word.id)

describe('decks', () => {
  const progress = {
    a1: makeProgress({ wrongCount: 1 }),
    a2: makeProgress({ wrongCount: 3 }),
    a3: makeProgress(),
  }

  test('hard words come with the most mistakes first', () => {
    expect(ids(getHardDeck(vocabulary, progress))).toEqual(['a2', 'a1'])
  })

  test('seen words are only those asked before', () => {
    expect(ids(getSeenDeck(vocabulary, progress, makeRandom())).sort()).toEqual(['a1', 'a2', 'a3'])
  })

  test('a set deck has all words of the set', () => {
    expect(ids(getSetDeck('b', vocabulary))).toEqual(['b1', 'b2'])
  })
})

describe('moving through a deck', () => {
  const deck = createDeck(getSetDeck('a', vocabulary))

  test('never goes before the first card', () => {
    expect(moveCard(deck, -1).position).toBe(0)
    expect(moveCard(moveCard(deck, 1), -1).position).toBe(0)
  })

  test('puts a card to be shown again at the end', () => {
    const next = showAgain(showAgain(deck))

    expect(ids(next.cards)).toEqual(['a3', 'a1', 'a2'])
    expect(next.position).toBe(0)
    expect(next.again).toEqual(['a1', 'a2'])
    expect(showAgain(showAgain(next)).again).toEqual(['a1', 'a2', 'a3'])
  })
})
