import { useEffect, useRef, useState } from 'react'
import { getHardDeck, getSeenDeck, getSetDeck } from '../logic/cards'
import { getRoute, pickSession } from '../logic/session'
import type { StoredData } from '../storage'
import type { CardFront, LocalDate, Vocabulary, Word } from '../types'
import { BackIcon } from './icons'

const FRONTS: [CardFront, string][] = [
  ['de', 'Almanca'],
  ['tr', 'Türkçe'],
]

interface CardPickerProps {
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  onStart: (words: Word[]) => void
  onFront: (front: CardFront) => void
  onClose: () => void
}

/** Choosing which cards to look through. */
export function CardPicker({
  vocabulary,
  data,
  today,
  onStart,
  onFront,
  onClose,
}: CardPickerProps) {
  const [isChoosingSet, setChoosingSet] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [isChoosingSet])

  const { progress, daily, settings } = data
  const newWords = pickSession({
    vocabulary,
    progress,
    daily,
    newPerDay: settings.newPerDay,
    newWordsLevel: settings.newWordsLevel,
    newWordsStartSet: settings.newWordsStartSet,
    today,
  }).newWords
  const hard = getHardDeck(vocabulary, progress)
  const seenCount = vocabulary.words.filter((word) => progress[word.id]).length
  const sets = getRoute(vocabulary)

  const decks = [
    {
      title: 'Bugünün yeni kelimeleri',
      count: `${newWords.length} kelime`,
      note: 'Bugün sorulacak, henüz görmediğin kelimeler.',
      disabled: newWords.length === 0,
      open: () => onStart(newWords),
    },
    {
      title: 'Zorlandıklarım',
      count: `${hard.length} kelime`,
      note: 'En çok yanlış yaptığın kelimeler.',
      disabled: hard.length === 0,
      open: () => onStart(hard),
    },
    {
      title: 'Gördüklerim, karışık',
      count: `${seenCount} kelime`,
      note: 'Şimdiye kadar gördüğün bütün kelimeler.',
      disabled: seenCount === 0,
      open: () => onStart(getSeenDeck(vocabulary, progress, Math.random)),
    },
    {
      title: 'Bir set seç',
      count: `${sets.length} set`,
      note: 'Rota’dan bir set; görmediklerin de dahil.',
      disabled: false,
      open: () => setChoosingSet(true),
    },
  ]

  return (
    <main>
      <header className="screen-header screen-header-back">
        <button
          type="button"
          className="icon-button"
          aria-label="Geri"
          onClick={isChoosingSet ? () => setChoosingSet(false) : onClose}
        >
          <BackIcon />
        </button>
        <h1 ref={heading} tabIndex={-1}>
          {isChoosingSet ? 'Bir set seç' : 'Kartlar'}
        </h1>
      </header>

      {isChoosingSet ? (
        <div className="deck-list deck-inline">
          {sets.map((set) => (
            <button
              key={set.id}
              type="button"
              className="deck"
              onClick={() => onStart(getSetDeck(set.id, vocabulary))}
            >
              <span className="deck-title">{set.titleTr}</span>
              <span className="deck-note">{set.level}</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <p>Kartlara bakmak ilerlemeni değiştirmez: kutular ve tekrar günleri aynı kalır.</p>
          <div className="deck-list">
            {decks.map((deck) => (
              <button
                key={deck.title}
                type="button"
                className="deck"
                disabled={deck.disabled}
                onClick={deck.open}
              >
                <span className="deck-title">{deck.title}</span>{' '}
                <span className="deck-note">{deck.count}</span>
                <span className="deck-note">{deck.note}</span>
              </button>
            ))}
          </div>

          <fieldset className="panel settings-panel">
            <legend className="settings-title">Ön yüz</legend>
            <p className="settings-note">Kartın ilk açıldığında gösterdiği dil</p>
            <div className="choices">
              {FRONTS.map(([front, name]) => (
                <label key={front} className="choice">
                  <input
                    type="radio"
                    name="cardFront"
                    className="visually-hidden"
                    checked={(settings.cardFront ?? 'de') === front}
                    onChange={() => onFront(front)}
                  />
                  {name}
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
    </main>
  )
}
