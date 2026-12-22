import { expect, test } from 'vitest'
import { searchWords } from './search'
import { makeWord } from './testData'

const words = [
  makeWord('1', { de: 'Haus', article: 'das', pos: 'noun', tr: 'ev' }),
  makeWord('2', { de: 'Insel', article: 'die', pos: 'noun', tr: 'ada' }),
  makeWord('3', { de: 'gehen', tr: 'İşe gitmek' }),
]
const find = (query: string) => searchWords(words, query).map((word) => word.id)

test.each([
  ['haus', ['1']],
  ['das Haus', ['1']],
  ['INSEL', ['2']],
  ['işe', ['3']],
  [' ev ', ['1']],
  ['xyz', []],
])('search for "%s" finds %j', (query, expected) => {
  expect(find(query)).toEqual(expected)
})
