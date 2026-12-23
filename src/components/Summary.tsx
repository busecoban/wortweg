import { type ReactNode, useEffect, useRef } from 'react'
import type { Word } from '../types'
import { Segments } from './Segments'
import { WordLabel } from './WordLabel'

export interface Result {
  word: Word
  correct: boolean
}

interface SummaryProps {
  title: string
  results: Result[]
  /** Heading of the word list, which is hidden when it has no words. */
  listTitle: string
  listWords: Word[]
  onClose: () => void
  /** Shown above the summary. */
  notice?: ReactNode
  /** Shown between the result and the word list. */
  children?: ReactNode
  /** Adds a button that starts another round. */
  onRestart?: () => void
}

export function Summary({
  title,
  results,
  listTitle,
  listWords,
  onClose,
  notice,
  onRestart,
  children,
}: SummaryProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  // Moves the focus, and the scroll position, from the last question to the top.
  useEffect(() => heading.current?.focus(), [])

  const correctCount = results.filter((result) => result.correct).length

  return (
    <main>
      {notice}
      <div className="summary-result">
        <h1 ref={heading} className="overline" tabIndex={-1}>
          {title}
        </h1>
        <p className="big-number">
          {correctCount} <small>/ {results.length} doğru</small>
        </p>
      </div>
      <Segments
        large
        segments={results.map(({ correct }) => (correct ? 'correct' : 'wrong'))}
        label={`${correctCount} doğru, ${results.length - correctCount} yanlış`}
      />

      {children}

      {listWords.length > 0 && (
        <section className="panel">
          <h2 className="word-list-title">{listTitle}</h2>
          <ul className="word-list">
            {listWords.map((word) => (
              <li key={word.id}>
                <WordLabel word={word} />
                <span>{word.tr}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="summary-buttons push-down">
        {onRestart && (
          <button type="button" className="primary-button" onClick={onRestart}>
            Bir tur daha
          </button>
        )}
        <button
          type="button"
          className={onRestart ? 'secondary-button' : 'primary-button'}
          onClick={onClose}
        >
          Tamam
        </button>
      </div>
    </main>
  )
}
