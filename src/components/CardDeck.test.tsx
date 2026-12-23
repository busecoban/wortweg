import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { makeProgress, makeVocabulary } from '../logic/testData'
import type { CardFront } from '../types'
import { CardDeck } from './CardDeck'

const { words } = makeVocabulary({ a: 3 })

function renderDeck(front: CardFront = 'de') {
  const onClose = vi.fn()
  const view = render(
    <CardDeck words={words} front={front} progress={{ a1: makeProgress() }} onClose={onClose} />,
  )
  const card = view.container.querySelector('.study-card')!
  return { card, onClose }
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

function swipe(card: Element, distance: number) {
  fireEvent.pointerDown(card, { clientX: 200 })
  fireEvent.pointerUp(card, { clientX: 200 + distance })
  fireEvent.click(card)
}

test('turns a card to show the meaning', () => {
  renderDeck()

  expect(screen.queryByText('tr-a1')).not.toBeInTheDocument()
  click('Çevir')

  expect(screen.getByText('tr-a1')).toBeInTheDocument()
})

test('shows the meaning first when asked to', () => {
  renderDeck('tr')

  expect(screen.getByText('tr-a1')).toBeInTheDocument()
  expect(screen.queryByText('de-a1')).not.toBeInTheDocument()
})

test('moves with swipes, without turning the card', () => {
  const { card } = renderDeck()

  swipe(card, 100)
  expect(screen.getByText('de-a2')).toBeInTheDocument()
  expect(screen.queryByText('tr-a2')).not.toBeInTheDocument()

  swipe(card, -100)
  expect(screen.getByText('de-a1')).toBeInTheDocument()
})

test('shows a card again at the end and lists it when the deck is done', () => {
  const { onClose } = renderDeck()

  click('Çevir')
  click('Tekrar göster')
  click('Çevirmeden geç')
  click('Çevirmeden geç')
  expect(screen.getByText('de-a1')).toBeInTheDocument()
  click('Çevirmeden geç')

  expect(screen.getByRole('heading', { name: '3 kart bitti' })).toHaveFocus()
  expect(screen.getByText(/1 kartı tekrar görmek istedin/)).toBeInTheDocument()
  click('Bu kelimelere tekrar bak')
  expect(screen.getByText('1 / 1')).toBeInTheDocument()
  click('Kartları kapat')
  expect(onClose).toHaveBeenCalled()
})
