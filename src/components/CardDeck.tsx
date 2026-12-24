import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createDeck, moveCard, showAgain } from '../logic/cards'
import type { ProgressById } from '../logic/session'
import type { CardFront, Word } from '../types'
import { SessionHeader } from './SessionHeader'
import { WordLabel } from './WordLabel'

/** How far a finger has to move sideways to count as a swipe. */
export const SWIPE_DISTANCE = 60

interface CardDeckProps {
  words: Word[]
  front: CardFront
  progress: ProgressById
  onClose: () => void
}

/** Cards to look through, without questions. Nothing here changes the progress. */
export function CardDeck({ words, front, progress, onClose }: CardDeckProps) {
  const [deck, setDeck] = useState(() => createDeck(words))
  const [isTurned, setTurned] = useState(false)
  const start = useRef<number>(null)
  const swiped = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)

  const card = useRef<HTMLDivElement>(null)

  const word = deck.cards[deck.position]
  const isFinished = word === undefined

  // The button that opened the deck is gone, and on the first card one button is disabled.
  useEffect(() => {
    if (deck.position === 0) card.current?.focus()
  }, [deck.position])

  // The last button is gone when the deck ends.
  useEffect(() => {
    if (isFinished) heading.current?.focus()
  }, [isFinished])

  function change(next: ReturnType<typeof createDeck>) {
    setDeck(next)
    setTurned(false)
  }

  if (isFinished) {
    const again = deck.cards.filter(({ id }) => deck.again.includes(id))
    return (
      <main>
        <div className="summary-result">
          <h1 ref={heading} tabIndex={-1}>
            {deck.cards.length} kart bitti
          </h1>
          <p>
            {again.length > 0 && `${again.length} kartı tekrar görmek istedin. `}İlerlemen
            değişmedi.
          </p>
        </div>
        {again.length > 0 && (
          <section className="panel">
            <h2 className="word-list-title">Tekrar gösterdiklerin</h2>
            <ul className="word-list">
              {again.map((entry) => (
                <li key={entry.id}>
                  <WordLabel word={entry} />
                  <span>{entry.tr}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="summary-buttons push-down">
          {again.length > 0 && (
            <button
              type="button"
              className="primary-button"
              onClick={() => change(createDeck(again))}
            >
              Bu kelimelere tekrar bak
            </button>
          )}
          <button
            type="button"
            className={again.length > 0 ? 'secondary-button' : 'primary-button'}
            onClick={onClose}
          >
            Kapat
          </button>
        </div>
      </main>
    )
  }

  const next = () => change(moveCard(deck, 1))
  const previous = () => change(moveCard(deck, -1))

  function endSwipe(event: PointerEvent) {
    const distance = start.current === null ? 0 : event.clientX - start.current
    start.current = null
    swiped.current = Math.abs(distance) >= SWIPE_DISTANCE
    if (!swiped.current) return
    if (distance > 0) next()
    else if (deck.position > 0) previous()
  }

  return (
    <main>
      <SessionHeader
        answered={deck.position}
        total={deck.cards.length}
        closeLabel="Kartları kapat"
        label={`${deck.cards.length} karttan ${deck.position + 1}. kart`}
        onClose={onClose}
      />
      <p className="home-hint">
        {deck.position + 1} / {deck.cards.length}
      </p>

      {/* The buttons below do the same, so the card needs no keyboard handling of its own. */}
      <div
        ref={card}
        tabIndex={-1}
        className="study-card"
        aria-live="polite"
        onClick={() => {
          // The click that ends a swipe must not turn the next card.
          if (!swiped.current) setTurned(!isTurned)
          swiped.current = false
        }}
        onPointerDown={(event) => {
          start.current = event.clientX
          swiped.current = false
        }}
        onPointerUp={endSwipe}
        onPointerCancel={() => (start.current = null)}
      >
        {!progress[word.id] && <p className="new-word">Yeni kelime</p>}
        {isTurned ? (
          <>
            <p className="study-word-small">
              <WordLabel word={word} showPlural />
            </p>
            <p className="word-meaning">{word.tr}</p>
            <hr />
            <p lang="de">{word.sentence.replace('___', word.de)}</p>
            <p className="settings-note">{word.sentenceTr}</p>
          </>
        ) : front === 'tr' ? (
          <p className="study-word">{word.tr}</p>
        ) : (
          <>
            <p className="study-word">
              <WordLabel word={word} />
            </p>
            {word.plural && (
              <p className="settings-note" lang="de">
                die {word.plural}
              </p>
            )}
          </>
        )}
        {!isTurned && <p className="settings-note">Çevirmek için dokun</p>}
      </div>

      <div className="card-buttons">
        <button
          type="button"
          className="secondary-button"
          disabled={!isTurned && deck.position === 0}
          onClick={isTurned ? () => change(showAgain(deck)) : previous}
        >
          {isTurned ? 'Tekrar göster' : 'Önceki'}
        </button>
        <button
          type="button"
          className="primary-button"
          onClick={isTurned ? next : () => setTurned(true)}
        >
          {isTurned ? 'Sonraki' : 'Çevir'}
        </button>
      </div>
      <button
        type="button"
        className="text-button"
        disabled={isTurned && deck.position === 0}
        onClick={isTurned ? previous : next}
      >
        {isTurned ? 'Önceki kart' : 'Çevirmeden geç'}
      </button>
    </main>
  )
}
