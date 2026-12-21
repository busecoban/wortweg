import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { makeWord } from '../logic/testData'
import type { Word } from '../types'
import { WordLabel } from './WordLabel'

const parents: Partial<Word> = { de: 'Eltern', article: 'die', plural: 'Eltern', pos: 'noun' }

test.each<[string, Partial<Word>, string]>([
  ['a noun', { de: 'Tür', article: 'die', plural: 'Türen', pos: 'noun' }, 'die Tür · die Türen'],
  [
    'a noun with an unchanged plural',
    { de: 'Fenster', article: 'das', plural: 'Fenster', pos: 'noun' },
    'das Fenster · die Fenster',
  ],
  ['a singular-only noun', { de: 'Obst', article: 'das', pos: 'noun' }, 'das Obst'],
  ['a plural-only noun', parents, 'die Eltern'],
  ['a verb', { de: 'kochen' }, 'kochen'],
])('shows %s', (_, changes, text) => {
  const { container } = render(<WordLabel word={makeWord('word', changes)} showPlural />)

  expect(container.textContent).toBe(text)
})

test('colours the article but not the plural', () => {
  const word = makeWord('haus', { de: 'Haus', article: 'das', plural: 'Häuser', pos: 'noun' })
  const { container } = render(<WordLabel word={word} showPlural />)

  expect(container.querySelectorAll('.article')).toHaveLength(1)
  expect(container.querySelector('.article')).toHaveClass('article-das')
  expect(container.querySelector('.plural')).toHaveTextContent('die Häuser')
})
