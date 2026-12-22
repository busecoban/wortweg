import { expect, test } from 'vitest'
import catalogue from '../../scripts/set-catalogue.json'
import type { Vocabulary } from '../types'
import { validateWords } from './validateWords'
import vocabularyJson from './words.json'

const vocabulary = vocabularyJson as Vocabulary

test('the vocabulary follows all data rules', () => {
  expect(validateWords(vocabulary)).toEqual([])
})

test('the catalogue uses every set id and word id only once', () => {
  const setIds = catalogue.map((set) => set.id)
  const wordIds = catalogue.flatMap((set) => set.words.map((word) => word.id))

  expect(new Set(setIds).size).toBe(setIds.length)
  expect(new Set(wordIds).size).toBe(wordIds.length)
})

test.each(vocabulary.sets)('set "$id" is complete and matches the catalogue', (set) => {
  const words = vocabulary.words
    .filter((word) => word.setId === set.id)
    .map(({ id, de, article, plural, pos }) => ({ id, de, article, plural, pos }))
  const position = catalogue.findIndex((entry) => entry.id === set.id)

  expect({ id: set.id, title: set.title, titleTr: set.titleTr, words }).toEqual(catalogue[position])
  expect(set.order).toBe(position + 1)
})

test('every set of the catalogue is in the vocabulary', () => {
  expect(vocabulary.sets.map((set) => set.id)).toEqual(catalogue.map((set) => set.id))
})
