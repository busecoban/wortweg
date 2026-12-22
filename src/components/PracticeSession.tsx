import { useState } from 'react'
import { pickPracticeRound } from '../logic/practice'
import { createQuestion, type Question } from '../logic/question'
import type { ProgressById } from '../logic/session'
import type { QuestionType, Vocabulary } from '../types'
import { QuestionCard } from './QuestionCard'
import { SessionHeader } from './SessionHeader'
import { Summary, type Result } from './Summary'

interface PracticeSessionProps {
  type: QuestionType
  vocabulary: Vocabulary
  progress: ProgressById
  onClose: () => void
  onRestart: () => void
}

/**
 * One round of a single question type. The answers are only counted for the summary: practice
 * never changes the stored progress. Give each round its own `key`.
 */
export function PracticeSession({
  type,
  vocabulary,
  progress,
  onClose,
  onRestart,
}: PracticeSessionProps) {
  const [questions] = useState<Question[]>(() =>
    pickPracticeRound(type, vocabulary, progress, Math.random).map((word) =>
      createQuestion(word, type, vocabulary.words, Math.random),
    ),
  )
  const [position, setPosition] = useState(0)
  const [results, setResults] = useState<Result[]>([])

  if (position >= questions.length) {
    return (
      <Summary
        title="Tur bitti"
        results={results}
        listTitle="Yanlış bildiğin kelimeler"
        listWords={results.filter(({ correct }) => !correct).map(({ word }) => word)}
        onClose={onClose}
        onRestart={onRestart}
      />
    )
  }

  const question = questions[position]

  return (
    <main>
      <SessionHeader
        answered={results.length}
        total={questions.length}
        closeLabel="Pratiği kapat"
        onClose={onClose}
      />
      <QuestionCard
        key={position}
        question={question}
        isPractice
        onAnswer={(correct) => setResults([...results, { word: question.word, correct }])}
        onNext={() => setPosition(position + 1)}
      />
    </main>
  )
}
