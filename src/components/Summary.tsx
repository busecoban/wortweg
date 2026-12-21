import { useEffect, useRef } from 'react'
import { addDays } from '../logic/dates'
import type { ProgressById } from '../logic/session'
import type { Word } from '../types'
import { Segments } from './Segments'
import { WordLabel } from './WordLabel'

export interface Result {
  word: Word
  correct: boolean
}

interface SummaryProps {
  results: Result[]
  progress: ProgressById
  onClose: () => void
}

export function Summary({ results, progress, onClose }: SummaryProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  // Moves the focus, and the scroll position, from the last question to the top.
  useEffect(() => heading.current?.focus(), [])

  const correctCount = results.filter((result) => result.correct).length
  const wordsForTomorrow = [...new Set(results.map((result) => result.word))].filter((word) => {
    // There is no entry if other progress was imported in another tab.
    const entry = progress[word.id]
    return entry !== undefined && entry.dueDate === addDays(entry.lastSeen, 1)
  })

  return (
    <main>
      <div className="summary-result">
        <h1 ref={heading} className="overline" tabIndex={-1}>Bugün bitti</h1>
        <p className="big-number">
          {correctCount} <small>/ {results.length} doğru</small>
        </p>
      </div>
      <Segments
        large
        segments={results.map(({ correct }) => (correct ? 'correct' : 'wrong'))}
        label={`${correctCount} doğru, ${results.length - correctCount} yanlış`}
      />

      {wordsForTomorrow.length > 0 && (
        <section className="panel">
          <h2 className="word-list-title">Yarın tekrar gelecek {wordsForTomorrow.length} kelime</h2>
          <ul className="word-list">
            {wordsForTomorrow.map((word) => (
              <li key={word.id}>
                <WordLabel word={word} />
                <span>{word.tr}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <button type="button" className="primary-button push-down" onClick={onClose}>
        Tamam
      </button>
    </main>
  )
}
