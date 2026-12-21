import { render, screen, within } from '@testing-library/react'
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
      name: '5 kelimeden 2 tanesi görüldü, 1 tanesi 3. kutuda veya üstünde',
    }),
  ).toBeInTheDocument()
  expect(within(locked).getByRole('img', { name: 'Kilitli' })).toBeInTheDocument()
  expect(within(locked).queryByText(/\/ 5/)).not.toBeInTheDocument()
  expect(screen.getAllByRole('img', { name: 'Kilitli' })).toHaveLength(1)
})
