import { useState } from 'react'
import { createQuestion, type Question } from '../logic/question'
import { questionType } from '../logic/scheduler'
import { pickSession } from '../logic/session'
import type { StoredData } from '../storage'
import type { LocalDate, Vocabulary, Word } from '../types'
import { CrossIcon } from './icons'
import { QuestionCard } from './QuestionCard'
import { fillSegments, Segments } from './Segments'
import { Summary, type Result } from './Summary'

interface SessionScreenProps {
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  onAnswer: (word: Word, correct: boolean) => void
  onClose: () => void
}

/**
 * Asks the cards of today one by one. The next card is always the first one that is
 * still open in the stored data, so an interrupted session continues where it stopped.
 */
export function SessionScreen({ vocabulary, data, today, onAnswer, onClose }: SessionScreenProps) {
  const { reviews, newWords } = pickSession({
    vocabulary,
    progress: data.progress,
    daily: data.daily,
    newPerDay: data.settings.newPerDay,
    today,
  })
  const openWords = [...reviews, ...newWords]
  const [question, setQuestion] = useState(createNextQuestion)
  const [questionNumber, setQuestionNumber] = useState(1)
  const [results, setResults] = useState<Result[]>([])

  function createNextQuestion(): Question | null {
    if (openWords.length === 0) return null
    const [word] = openWords
    const type = questionType(data.progress[word.id]?.box ?? 1, word.pos)
    return createQuestion(word, type, vocabulary.words, Math.random)
  }

  if (!question) return <Summary results={results} progress={data.progress} onClose={onClose} />

  const answered = results.length
  const total = answered + openWords.length

  return (
    <main>
      <header className="session-header">
        <button
          type="button"
          className="icon-button"
          aria-label="Oturumu kapat"
          onClick={onClose}
        >
          <CrossIcon />
        </button>
        <Segments
          segments={fillSegments(answered, total)}
          label={`${total} karttan ${answered} tanesi cevaplandı`}
        />
      </header>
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
