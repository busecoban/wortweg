import { useEffect, useRef, type ReactNode } from 'react'
import { getPracticeWords } from '../logic/practice'
import type { ProgressById } from '../logic/session'
import type { QuestionType, Vocabulary } from '../types'
import { ArticleLabel } from './WordLabel'

interface PracticeMode {
  type: QuestionType
  title: ReactNode
  description: string
  /** Shown instead of the description while there is nothing to practise. */
  emptyNote: string
}

const EMPTY_NOTE = 'Önce Bugün ekranında birkaç kelime öğren.'

const MODES: PracticeMode[] = [
  {
    type: 'meaning',
    title: 'Anlam',
    description: 'Kelimenin Türkçe anlamını seç.',
    emptyNote: EMPTY_NOTE,
  },
  {
    type: 'article',
    title: (
      <span lang="de">
        <ArticleLabel article="der" /> / <ArticleLabel article="die" /> /{' '}
        <ArticleLabel article="das" />
      </span>
    ),
    description: 'İsmin artikelini seç.',
    emptyNote: 'Önce Bugün ekranında birkaç isim öğren.',
  },
  {
    type: 'sentence',
    title: 'Cümle',
    description: 'Cümledeki boşluğa uyan kelimeyi seç.',
    emptyNote: EMPTY_NOTE,
  },
]

interface PracticeScreenProps {
  vocabulary: Vocabulary
  progress: ProgressById
  /** Moves the focus to the heading, because the focused button of the round is gone. */
  focusHeading: boolean
  onStart: (type: QuestionType) => void
}

/** Offers one practice mode for each question type. */
export function PracticeScreen({
  vocabulary,
  progress,
  focusHeading,
  onStart,
}: PracticeScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (focusHeading) heading.current?.focus()
  }, [focusHeading])

  return (
    <main>
      <header className="screen-header">
        <h1 ref={heading} tabIndex={-1}>
          Pratik
        </h1>
      </header>
      <p className="practice-note">
        Gördüğün kelimelerle istediğin kadar çalış. Buradaki cevaplar günlük tekrarlarını
        değiştirmez.
      </p>
      <div className="practice-modes">
        {MODES.map(({ type, title, description, emptyNote }) => {
          const wordCount = getPracticeWords(type, vocabulary, progress).length
          return (
            <button
              key={type}
              type="button"
              className="practice-mode"
              disabled={wordCount === 0}
              onClick={() => onStart(type)}
            >
              <span className="practice-mode-title">{title}</span>{' '}
              <span className="practice-mode-count">{wordCount} kelime</span>{' '}
              <span className="practice-mode-description">
                {wordCount === 0 ? emptyNote : description}
              </span>
            </button>
          )
        })}
      </div>
    </main>
  )
}
