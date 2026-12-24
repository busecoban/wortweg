import { describe, expect, test } from 'vitest'
import type { Article, Word } from '../types'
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

describe('reverse questions', () => {
  const noun = (id: string, article: Article, changes: Partial<Word> = {}) =>
    makeWord(id, { pos: 'noun', article, ...changes })
  const answer = noun('treppe', 'die')
  const words = [
    answer,
    noun('tuer', 'die'),
    noun('wand', 'die'),
    noun('lampe', 'die'),
    noun('keller', 'der'),
    noun('stufe', 'das', { tr: answer.tr }),
  ]

  test.each([1, 2, 3, 4, 5, 6])('offer German words with mixed articles (seed %i)', (seed) => {
    const { options } = createQuestion(answer, 'reverse', words, makeRandom(seed))

    expect(options.filter((option) => option.correct).map((option) => option.label)).toEqual([
      'de-treppe',
    ])
    expect(options.map((option) => option.word?.article)).toContain('der')
    // Same meaning as the answer, so it would be a second correct option.
    expect(options.map((option) => option.label)).not.toContain('de-stufe')
  })
})

describe('the plural of a noun with a homograph', () => {
  const bench = makeWord('n1', { pos: 'noun', article: 'die', de: 'Bank', plural: 'Bänke' })
  const bank = makeWord('n2', { pos: 'noun', article: 'die', de: 'Bank', plural: 'Banken' })

  test('shows the meaning and never offers the other plural', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const question = createQuestion(bench, 'plural', [bench, bank], makeRandom(seed))

      expect(question.hint).toBe(bench.tr)
      expect(question.options.map(({ label }) => label)).not.toContain('die Banken')
    }
  })
})
