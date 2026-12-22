import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { makeProgress, makeVocabulary } from '../logic/testData'
import { RouteScreen } from './RouteScreen'

test('shows finished, open and locked sets with the progress of open sets', () => {
  const vocabulary = makeVocabulary({ a: 5, b: 5, c: 5, d: 5 })
  const advancedIds = ['a1', 'a2', 'a3', 'a4', 'a5', 'b1', 'b2', 'b3', 'b4', 'c1']
  const progress = Object.fromEntries(advancedIds.map((id) => [id, makeProgress({ box: 3 })]))
  render(<RouteScreen vocabulary={vocabulary} progress={{ ...progress, c2: makeProgress() }} />)

  expect(screen.getByText('1 / 4 set bitti')).toBeInTheDocument()

  const [finished, almostFinished, open, locked] = screen.getAllByRole('listitem')
  expect(within(finished).getByText('Bitti')).toBeInTheDocument()
  expect(within(almostFinished).getByText('4 / 5 görüldü')).toBeInTheDocument()
  expect(within(open).getByText('2 / 5 görüldü')).toBeInTheDocument()
  expect(
    within(open).getByRole('img', {
      name: '5 kelimeden 2 tanesi görüldü, 1 tanesi iyi biliniyor',
    }),
  ).toBeInTheDocument()
  expect(within(locked).getByRole('img', { name: 'Kilitli' })).toBeInTheDocument()
  expect(within(locked).queryByText(/\/ 5/)).not.toBeInTheDocument()
  expect(screen.getAllByRole('img', { name: 'Kilitli' })).toHaveLength(1)
})

const getGroups = () =>
  screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
const getWords = () =>
  screen.getAllByRole('listitem').map((item) => item.textContent)

test('lists the words of a set by how well they are known, and returns', () => {
  const vocabulary = makeVocabulary({ a: 4, b: 3 })
  const progress = {
    a1: makeProgress({ box: 5, learned: true }),
    a2: makeProgress({ box: 3 }),
    a3: makeProgress({ box: 2 }),
  }
  render(<RouteScreen vocabulary={vocabulary} progress={progress} />)
  expect(screen.queryByRole('button', { name: 'b kelimeleri' })).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'a kelimeleri' }))

  expect(screen.getByRole('heading', { name: 'a' })).toHaveFocus()
  expect(getGroups()).toEqual([
    'Öğreniliyor · 1 kelime',
    'İyi bilinen · 1 kelime',
    'Öğrenildi · 1 kelime',
    'Yeni · 1 kelime',
  ])
  expect(getWords()).toEqual(['de-a3tr-a3', 'de-a2tr-a2', 'de-a1tr-a1', 'de-a4tr-a4'])

  fireEvent.click(screen.getByRole('button', { name: 'Rotaya dön' }))
  expect(screen.getByRole('button', { name: 'a kelimeleri' })).toHaveFocus()
})

test('also opens the words of a finished set', () => {
  const vocabulary = makeVocabulary({ a: 2 })
  const known = makeProgress({ box: 3 })
  render(<RouteScreen vocabulary={vocabulary} progress={{ a1: known, a2: known }} />)
  expect(screen.getByText('Bitti')).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'a kelimeleri' }))

  expect(screen.getAllByRole('listitem')).toHaveLength(2)
})

test('lists all seen words without the new ones', () => {
  const vocabulary = makeVocabulary({ a: 3 })
  const progress = { a1: makeProgress({ box: 4 }), a2: makeProgress() }
  render(<RouteScreen vocabulary={vocabulary} progress={progress} />)

  fireEvent.click(screen.getByRole('button', { name: 'Gördüğüm kelimeler (2)' }))

  expect(getGroups()).toEqual(['Öğreniliyor · 1 kelime', 'İyi bilinen · 1 kelime'])
  expect(getWords()).toEqual(['de-a2tr-a2', 'de-a1tr-a1'])
  fireEvent.click(screen.getByRole('button', { name: 'Rotaya dön' }))
  expect(screen.getByRole('button', { name: /^Gördüğüm kelimeler/ })).toHaveFocus()
})

test('has no list of seen words before the first answer', () => {
  render(<RouteScreen vocabulary={makeVocabulary({ a: 3 })} progress={{}} />)

  expect(screen.getByRole('button', { name: 'Gördüğüm kelimeler (0)' })).toBeDisabled()
})
