import { useState } from 'react'
import { addDays } from '../logic/dates'
import { createQuestion, type Question } from '../logic/question'
import { getOpenTypes, questionType } from '../logic/scheduler'
import { countQuestions, getFollowUps, pickSession, type ProgressById } from '../logic/session'
import type { StoredData } from '../storage'
import type { LocalDate, QuestionType, Vocabulary, Word, WordProgress } from '../types'
import { QuestionCard } from './QuestionCard'
import { SessionHeader } from './SessionHeader'
import { Summary, type Result } from './Summary'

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
  const [beforeSkip, setBeforeSkip] = useState<WordProgress>()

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
      today,
    })
    return [...reviews, ...newWords, ...followUps]
  }

  function createNextCard(): Card | null {
    if (openWords.length === 0) return null
    const [word] = openWords
    const entry = data.progress[word.id]
    const openType = entry && getOpenTypes(entry, today)[0]
    const type = openType ?? questionType(entry?.box ?? 1, word.pos)
    return {
      question: createQuestion(word, type, vocabulary.words, Math.random),
      isNew: !entry,
    }
  }

  if (!card) {
    const wordsForTomorrow = getWordsForTomorrow(results, data.progress)
    return (
      <Summary
        title={extraWords ? 'Yeni kelimeler bitti' : 'Bugün bitti'}
        results={results}
        listTitle={`Yarın tekrar gelecek ${wordsForTomorrow.length} kelime`}
        listWords={wordsForTomorrow}
        onClose={onClose}
      />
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
      <QuestionCard
        key={cardNumber}
        question={card.question}
        isNew={card.isNew}
        skip={
          card.isNew
            ? {
                onSkip: () => setBeforeSkip(onSkip(word)),
                onUndo: () => beforeSkip && onUndoSkip(word, beforeSkip),
              }
            : undefined
        }
        onAnswer={(correct) => {
          setResults([...results, { word, correct }])
          onAnswer(word, correct, card.question.type)
        }}
        onNext={() => {
          setCard(createNextCard())
          setCardNumber(cardNumber + 1)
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
