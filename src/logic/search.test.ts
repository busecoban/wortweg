import { expect, test } from 'vitest'
import { searchWords } from './search'
import { makeWord } from './testData'

const words = [
  makeWord('1', { de: 'Haus', article: 'das', plural: 'Häuser', pos: 'noun', tr: 'ev' }),
  makeWord('2', { de: 'Insel', article: 'die', pos: 'noun', tr: 'ada' }),
  makeWord('3', { de: 'gehen', tr: 'İşe gitmek' }),
  makeWord('4', { de: 'Straße', article: 'die', pos: 'noun', tr: 'sokak' }),
  makeWord('5', { de: 'Krankenhaus', article: 'das', pos: 'noun', tr: 'hastane' }),
]
const find = (query: string) => searchWords(words, query).map((word) => word.id)

test.each([
  ['haus', ['1', '5']],
  ['das Haus', ['1']],
  ['INSEL', ['2']],
  ['işe', ['3']],
  ['ise', ['3']],
  ['hauser', ['1']],
  ['Häuser', ['1']],
  ['strasse', ['4']],
  [' ev ', ['1']],
  ['', []],
  ['xyz', []],
])('search for "%s" finds %j', (query, expected) => {
  expect(find(query)).toEqual(expected)
})

test('puts an exact match before words that only start with it', () => {
  const list = [makeWord('a', { de: 'Eis' }), makeWord('b', { de: 'Ei' })]

  expect(searchWords(list, 'ei').map((word) => word.id)).toEqual(['b', 'a'])
})
