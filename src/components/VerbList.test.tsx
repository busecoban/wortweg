import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { vocabulary } from '../data/vocabulary'
import { makeProgress } from '../logic/testData'
import { WordsScreen } from './WordsScreen'

const fahren = vocabulary.words.find((word) => word.de === 'fahren')!

function renderVerbs() {
  const onPractiseVerb = vi.fn()
  render(
    <WordsScreen
      vocabulary={vocabulary}
      progress={{ [fahren.id]: makeProgress({ box: 3 }) }}
      today="2026-05-10"
      focusHeading={false}
      onSettings={() => {}}
      onOpenSet={() => {}}
      onPractiseVerb={onPractiseVerb}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Fiiller' }))
  return { onPractiseVerb }
}

test('lists the seen verbs and opens the table of one', () => {
  const { onPractiseVerb } = renderVerbs()

  fireEvent.click(screen.getByRole('button', { name: /er fährt · fuhr/ }))
  expect(screen.getByText('fährst')).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Perfekt' }))
  expect(screen.getByText('bin gefahren')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Bu fiilin çekimini pratik et' }))

  expect(onPractiseVerb).toHaveBeenCalledWith(fahren.id)
})

test('comes back to the verbs and the row after a verb page', () => {
  renderVerbs()

  fireEvent.click(screen.getByRole('button', { name: /er fährt · fuhr/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Geri' }))

  expect(screen.getByRole('button', { name: /er fährt · fuhr/ })).toHaveFocus()
})
