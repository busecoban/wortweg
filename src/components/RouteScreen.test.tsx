import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import type { ProgressById } from '../logic/session'
import { makeProgress, makeVocabulary } from '../logic/testData'
import { RouteScreen } from './RouteScreen'

function renderRoute(progress: ProgressById, closedSetId: string | null = null) {
  const onOpenSet = vi.fn()
  render(
    <RouteScreen
      vocabulary={makeVocabulary({ a: 5, b: 5, c: 5 })}
      progress={progress}
      focusHeading={false}
      closedSetId={closedSetId}
      onOpenSet={onOpenSet}
      onSettings={() => {}}
    />,
  )
  return onOpenSet
}

test('shows finished, started and new sets, all of which can be opened', () => {
  const known = ['a1', 'a2', 'a3', 'a4', 'a5', 'b1']
  const progress = Object.fromEntries(known.map((id) => [id, makeProgress({ box: 3 })]))
  const onOpenSet = renderRoute({ ...progress, b2: makeProgress() })

  expect(screen.getByText('1 / 3 set bitti')).toBeInTheDocument()

  const [finished, started, untouched] = screen.getAllByRole('listitem')
  expect(within(finished).getByText('Bitti')).toBeInTheDocument()
  expect(within(started).getByText('2 / 5 görüldü')).toBeInTheDocument()
  expect(
    within(started).getByRole('img', {
      name: '5 kelimeden 2 tanesi görüldü, 1 tanesi iyi biliniyor',
    }),
  ).toBeInTheDocument()
  expect(within(untouched).queryByText(/\/ 5/)).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'c kelimeleri' }))
  expect(onOpenSet).toHaveBeenCalledWith('c')
})

test('focuses the set that was closed', () => {
  renderRoute({}, 'b')

  expect(screen.getByRole('button', { name: 'b kelimeleri' })).toHaveFocus()
})
