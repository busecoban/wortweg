import { useState } from 'react'
import { addDays } from '../logic/dates'
import { createQuestion, type Question } from '../logic/question'
import { questionType } from '../logic/scheduler'
import { pickSession, type ProgressById } from '../logic/session'
import type { StoredData } from '../storage'
import type { LocalDate, Vocabulary, Word } from '../types'
import { QuestionCard } from './QuestionCard'
import { SessionHeader } from './SessionHeader'
import { Summary, type Result } from './Summary'

interface SessionScreenProps {
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  /** New words on top of the daily task. The session then asks only these. */
  extraWords?: Word[]
  onAnswer: (word: Word, correct: boolean) => void
  onClose: () => void
}

/**
 * Asks the cards of today, or the extra words, one by one. The next card is always the first one that is
 * still open in the stored data, so an interrupted session continues where it stopped.
 */
export function SessionScreen({
  vocabulary,
  data,
  today,
  extraWords,
  onAnswer,
  onClose,
}: SessionScreenProps) {
  const { reviews, newWords } = pickSession({
    vocabulary,
    progress: data.progress,
    daily: data.daily,
    newPerDay: data.settings.newPerDay,
    today,
  })
  const openWords = extraWords
    ? extraWords.filter((word) => data.progress[word.id] === undefined)
    : [...reviews, ...newWords]
  const [question, setQuestion] = useState(createNextQuestion)
  const [questionNumber, setQuestionNumber] = useState(1)
  const [results, setResults] = useState<Result[]>([])

  function createNextQuestion(): Question | null {
    if (openWords.length === 0) return null
    const [word] = openWords
    const type = questionType(data.progress[word.id]?.box ?? 1, word.pos)
    return createQuestion(word, type, vocabulary.words, Math.random)
  }

  if (!question) {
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

  const answered = results.length
  const total = answered + openWords.length

  return (
    <main>
      <SessionHeader
        answered={answered}
        total={total}
        closeLabel="Oturumu kapat"
        onClose={onClose}
      />
      <QuestionCard
        key={questionNumber}
        question={question}
        onAnswer={(correct) => {
          setResults([...results, { word: question.word, correct }])
          onAnswer(question.word, correct)
        }}
        onNext={() => {
          setQuestion(createNextQuestion())
          setQuestionNumber(questionNumber + 1)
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
