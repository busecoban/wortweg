import { useEffect, useRef, type ReactNode } from 'react'
import { getPracticeWords } from '../logic/practice'
import { getUnseenWords, isNewWordsPaused, pickSession } from '../logic/session'
import type { StoredData } from '../storage'
import type { LocalDate, QuestionType, Vocabulary } from '../types'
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
  data: StoredData
  today: LocalDate
  /** Moves the focus to the heading, because the focused button of the round is gone. */
  focusHeading: boolean
  onStart: (type: QuestionType) => void
  /** Starts a session with new words on top of the daily task. */
  onStartNewWords: () => void
}

/** Offers one practice mode for each question type, and new words once the day is done. */
export function PracticeScreen({
  vocabulary,
  data,
  today,
  focusHeading,
  onStart,
  onStartNewWords,
}: PracticeScreenProps) {
  const { progress } = data
  const { reviews, newWords } = pickSession({
    vocabulary,
    progress,
    daily: data.daily,
    newPerDay: data.settings.newPerDay,
    today,
  })
  // New words before the daily task is done would use up its new words.
  const isDayDone = reviews.length + newWords.length === 0
  const newCount = Math.min(data.settings.newPerDay, getUnseenWords(vocabulary, progress).length)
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

      <h2 className="practice-heading">Yeni kelime</h2>
      <div className="practice-modes">
        <button
          type="button"
          className="practice-mode"
          disabled={!isDayDone || newCount === 0}
          onClick={onStartNewWords}
        >
          <span className="practice-mode-title">Yeni kelime al</span>{' '}
          <span className="practice-mode-count">{newCount} kelime</span>{' '}
          <span className="practice-mode-description">{describeNewWords(isDayDone, newCount, isNewWordsPaused(progress, data.daily, today))}</span>
        </button>
      </div>
    </main>
  )
}

function describeNewWords(isDayDone: boolean, count: number, isPaused: boolean): string {
  if (count === 0) return 'Açık setlerde yeni kelime kalmadı.'
  if (!isDayDone) return 'Önce Bugün ekranındaki işi bitir.'
  if (isPaused) return 'Tekrarların birikmişti. Yeni kelime almak yükü artırır.'
  return 'Bu pratik değil: kelimeler ilerlemene eklenir ve yarın tekrar olarak gelir.'
}
