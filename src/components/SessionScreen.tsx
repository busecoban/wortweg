import { useEffect, useRef, useState } from 'react'
import { addDays } from '../logic/dates'
import { hasPluralQuestion } from '../logic/plural'
import { getTensesForBox, getVerb } from '../logic/verbs'
import { createQuestion, type Question } from '../logic/question'
import { getOpenTypes, reviewType } from '../logic/scheduler'
import { countQuestions, getFollowUps, pickSession, type ProgressById } from '../logic/session'
import type { StoredData } from '../storage'
import type { LocalDate, QuestionType, Vocabulary, Word, WordProgress } from '../types'
import { QuestionCard } from './QuestionCard'
import { SessionHeader } from './SessionHeader'
import { SkipNotice } from './SkipNotice'
import { Summary, type Result } from './Summary'
import { WeekPanel } from './WeekPanel'

interface SessionScreenProps {
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  /** New words of a set, learned outside the daily task. The session then asks only these. */
  extraWords?: Word[]
  onAnswer: (word: Word, correct: boolean, type: QuestionType) => void
  /** Skips a new word and returns the progress it had, for taking this back. */
  onSkip: (word: Word) => WordProgress | undefined
  onUndoSkip: (word: Word, previous: WordProgress) => void
  onClose: () => void
}

interface Card {
  question: Question
  isNew: boolean
  keepsType: boolean
}

/**
 * Asks the cards of today, or the new words of a set, one by one. The next card is always the
 * first one that is still open in the stored data, so an interrupted session continues where it
 * stopped.
 */
export function SessionScreen({
  vocabulary,
  data,
  today,
  extraWords,
  onAnswer,
  onSkip,
  onUndoSkip,
  onClose,
}: SessionScreenProps) {
  const openWords = getOpenWords()
  const [card, setCard] = useState(createNextCard)
  const [cardNumber, setCardNumber] = useState(1)
  const [results, setResults] = useState<Result[]>([])
  /** The word skipped on the card before this one. */
  const [skipped, setSkipped] = useState<{ word: Word; previous: WordProgress } | null>(null)
  const [isUndone, setIsUndone] = useState(false)
  const notice = useRef<HTMLDivElement>(null)

  // The undo button is gone once it was used.
  useEffect(() => {
    if (isUndone) notice.current?.focus()
  }, [isUndone])

  function getOpenWords(): Word[] {
    const { progress, daily, settings } = data
    if (extraWords) {
      const unseen = extraWords.filter((word) => progress[word.id] === undefined)
      return [...unseen, ...getFollowUps(extraWords, progress, today)]
    }
    const { reviews, newWords, followUps } = pickSession({
      vocabulary,
      progress,
      daily,
      newPerDay: settings.newPerDay,
      newWordsLevel: settings.newWordsLevel,
      newWordsStartSet: settings.newWordsStartSet,
      today,
    })
    return [...reviews, ...newWords, ...followUps]
  }

  function createNextCard(words = openWords): Card | null {
    if (words.length === 0) return null
    const [word] = words
    return createCard(word, data.progress[word.id])
  }

  function createCard(word: Word, entry: WordProgress | undefined): Card {
    const openType = entry && getOpenTypes(entry, today)[0]
    const type =
      openType ??
      reviewType(
        entry?.box ?? 1,
        word.pos,
        Math.random,
        entry?.retryType,
        hasPluralQuestion(word) ? 'plural' : getVerb(word) ? 'conjugation' : undefined,
      )
    return {
      question: createQuestion(
        word,
        type,
        vocabulary.words,
        Math.random,
        getTensesForBox(entry?.box ?? 1),
      ),
      isNew: !entry,
      // The check of a skipped word goes back to box 1, where only the meaning is asked.
      keepsType: entry !== undefined && entry.box >= 3 && !entry.skipCheck,
    }
  }

  function showCard(next: Card | null) {
    setCard(next)
    setCardNumber(cardNumber + 1)
  }

  function skipWord(word: Word) {
    const previous = onSkip(word)
    if (previous) setSkipped({ word, previous })
    setIsUndone(false)
    // `data` is still from before the skip, so the word is left out by hand.
    showCard(createNextCard(openWords.filter((open) => open.id !== word.id)))
  }

  function undo() {
    if (!skipped) return
    onUndoSkip(skipped.word, skipped.previous)
    setIsUndone(true)
    // After the last card, the word has to be asked again right away.
    if (!card) showCard(createCard(skipped.word, skipped.previous))
  }

  const skipNotice = (
    <SkipNotice ref={notice} word={skipped?.word} isUndone={isUndone} onUndo={undo} />
  )

  if (!card) {
    const wordsForTomorrow = getWordsForTomorrow(results, data.progress)
    return (
      <Summary
        title={extraWords ? 'Yeni kelimeler bitti' : 'Bugün bitti'}
        results={results}
        listTitle={`Yarın tekrar gelecek ${wordsForTomorrow.length} kelime`}
        listWords={wordsForTomorrow}
        onClose={onClose}
        notice={skipNotice}
      >
        {!extraWords && <WeekPanel studiedDays={data.studiedDays} today={today} />}
      </Summary>
    )
  }

  const { word } = card.question
  const answered = results.length
  const total = answered + countQuestions(openWords, data.progress, today)

  return (
    <main>
      <SessionHeader
        answered={answered}
        total={total}
        closeLabel="Oturumu kapat"
        onClose={onClose}
      />
      {skipNotice}
      <QuestionCard
        key={cardNumber}
        question={card.question}
        isNew={card.isNew}
        keepsType={card.keepsType}
        onSkip={card.isNew ? () => skipWord(word) : undefined}
        onAnswer={(correct) => {
          setResults([...results, { word, correct }])
          onAnswer(word, correct, card.question.type)
        }}
        onNext={() => {
          setSkipped(null)
          setIsUndone(false)
          showCard(createNextCard())
        }}
      />
    </main>
  )
}

/** The words of this session that are due the next day. */
function getWordsForTomorrow(results: Result[], progress: ProgressById): Word[] {
  return [...new Set(results.map((result) => result.word))].filter((word) => {
    // There is no entry if other progress was imported in another tab.
    const entry = progress[word.id]
    return entry !== undefined && entry.dueDate === addDays(entry.lastSeen, 1)
  })
}
