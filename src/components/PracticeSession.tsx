import { useState } from 'react'
import { pickPracticeRound, pickSetVerbRound, pickVerbRound } from '../logic/practice'
import { createQuestion, type Question } from '../logic/question'
import type { ProgressById } from '../logic/session'
import type { PracticeMode, Vocabulary } from '../types'
import { QuestionCard } from './QuestionCard'
import { SessionHeader } from './SessionHeader'
import { Summary, type Result } from './Summary'

interface PracticeSessionProps {
  mode: PracticeMode
  /** Limits the round to the words of this set. */
  setId?: string
  /** Practises the tenses of one verb. */
  verbId?: string
  /** Practises every verb of the set, seen or not. */
  allVerbs?: boolean
  vocabulary: Vocabulary
  progress: ProgressById
  onClose: () => void
  onRestart: () => void
  /** Called with the result when the last question is answered. */
  onFinish: (correct: number, total: number) => void
}

/**
 * One practice round. The answers are only counted for the summary: practice never changes the
 * progress of a word. Give each round its own `key`.
 */
export function PracticeSession({
  mode,
  setId,
  verbId,
  allVerbs,
  vocabulary,
  progress,
  onClose,
  onRestart,
  onFinish,
}: PracticeSessionProps) {
  const [questions] = useState<Question[]>(() =>
    (verbId
      ? pickVerbRound(vocabulary.words.find((word) => word.id === verbId)!, Math.random)
      : allVerbs && setId
        ? pickSetVerbRound(vocabulary.words, setId, Math.random)
        : pickPracticeRound(mode, vocabulary, progress, Math.random, setId)
    ).map(({ word, type, tense }) =>
      createQuestion(word, type, vocabulary.words, Math.random, tense && [tense]),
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
        onAnswer={(correct) => {
          const newResults = [...results, { word: question.word, correct }]
          setResults(newResults)
          if (newResults.length === questions.length) {
            onFinish(newResults.filter((result) => result.correct).length, questions.length)
          }
        }}
        onNext={() => setPosition(position + 1)}
      />
    </main>
  )
}
