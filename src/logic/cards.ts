import type { Vocabulary, Word } from '../types'
import { shuffle, type Random } from './distractors'
import { getRoute, type ProgressById } from './session'
import { isHard } from './stages'

/** The words with mistakes, the most often wrong first. */
export function getHardDeck({ words }: Vocabulary, progress: ProgressById): Word[] {
  return words
    .filter((word) => progress[word.id] && isHard(progress[word.id]))
    .sort((a, b) => progress[b.id].wrongCount - progress[a.id].wrongCount)
}

/** Every word that was asked before, in random order. */
export function getSeenDeck(
  { words }: Vocabulary,
  progress: ProgressById,
  random: Random,
): Word[] {
  return shuffle(
    words.filter((word) => progress[word.id]),
    random,
  )
}

/** All words of a set, also those not asked yet. */
export function getSetDeck(setId: string, { words }: Vocabulary): Word[] {
  return words.filter((word) => word.setId === setId)
}

export function getSetsInOrder(vocabulary: Vocabulary) {
  return getRoute(vocabulary)
}

export interface Deck {
  /** The cards in the order they are shown. */
  cards: Word[]
  position: number
  /** Ids of the words that were asked to be shown again. */
  again: string[]
}

export const createDeck = (cards: Word[]): Deck => ({ cards, position: 0, again: [] })

/** A deck is finished when the position is behind its last card. */
export function moveCard(deck: Deck, step: 1 | -1): Deck {
  return { ...deck, position: Math.max(0, deck.position + step) }
}

/** Puts the current card at the end, so that the next one takes its place. */
export function showAgain({ cards, position, again }: Deck): Deck {
  const card = cards[position]
  return {
    cards: [...cards.slice(0, position), ...cards.slice(position + 1), card],
    position,
    again: again.includes(card.id) ? again : [...again, card.id],
  }
}
