import { describe, expect, test } from 'vitest'
import { createQuestion } from './question'
import { makeRandom, makeWord } from './testData'

const lake = makeWord('see-der', { de: 'See', article: 'der', pos: 'noun', tr: 'göl' })
const sea = makeWord('see-die', { de: 'See', article: 'die', pos: 'noun', tr: 'deniz' })
const forest = makeWord('wald', { de: 'Wald', article: 'der', pos: 'noun', tr: 'orman' })
const tree = makeWord('baum', { de: 'Baum', article: 'der', pos: 'noun', tr: 'ağaç' })
const words = [lake, sea, forest, tree]

describe('createQuestion', () => {
  test('offers Turkish meanings for a meaning question', () => {
    const { options, hint } = createQuestion(forest, 'meaning', [forest, tree, lake], makeRandom())

    expect(options.map((option) => option.label).sort()).toEqual(['ağaç', 'göl', 'orman'])
    expect(options.filter((option) => option.correct).map((option) => option.label)).toEqual([
      'orman',
    ])
    expect(hint).toBeNull()
  })

  test('offers German words without articles for a sentence question', () => {
    const { options } = createQuestion(forest, 'sentence', [forest, tree, lake], makeRandom())

    expect(options.map((option) => option.label).sort()).toEqual(['Baum', 'See', 'Wald'])
    expect(options.find((option) => option.correct)?.label).toBe('Wald')
  })

  test('offers the three articles for an article question', () => {
    const { options } = createQuestion(forest, 'article', words, makeRandom())

    expect(options.map((option) => option.article).sort()).toEqual(['das', 'der', 'die'])
    expect(options.find((option) => option.correct)?.article).toBe('der')
  })

  test('gives the meaning as a hint only for the article of a homograph', () => {
    expect(createQuestion(lake, 'article', words, makeRandom()).hint).toBe('göl')
    expect(createQuestion(forest, 'article', words, makeRandom()).hint).toBeNull()
    expect(createQuestion(lake, 'sentence', words, makeRandom()).hint).toBeNull()
  })

  test.each(['meaning', 'article', 'sentence'] as const)(
    'puts the correct %s option in every position',
    (type) => {
      const positions = Array.from({ length: 50 }, (_, seed) =>
        createQuestion(forest, type, words, makeRandom(seed + 1)).options.findIndex(
          (option) => option.correct,
        ),
      )

      expect(new Set(positions)).toEqual(new Set([0, 1, 2]))
    },
  )
})
