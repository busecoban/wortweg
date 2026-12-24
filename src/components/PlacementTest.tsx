import { useEffect, useRef, useState } from 'react'
import { LEVELS } from '../logic/levels'
import { getPlacement, pickTestWords, type Answer, type Placement } from '../logic/placement'
import type { ProgressById } from '../logic/session'
import { createQuestion } from '../logic/question'
import type { Level, Vocabulary } from '../types'
import { SessionHeader } from './SessionHeader'
import { WordLabel } from './WordLabel'

interface PlacementTestProps {
  vocabulary: Vocabulary
  progress: ProgressById
  /** Leaves the test without a result. */
  onClose: () => void
  onFinish: (answers: Answer[], placement: Placement) => void
}

/** Meaning questions from easy to hard that find the place to start at. No answer is shown. */
export function PlacementTest({ vocabulary, progress, onClose, onFinish }: PlacementTestProps) {
  const [questions] = useState(() =>
    pickTestWords(vocabulary, Math.random).map((word) =>
      createQuestion(word, 'meaning', vocabulary.words, Math.random),
    ),
  )
  const [answers, setAnswers] = useState<Answer[]>([])
  const heading = useRef<HTMLHeadingElement>(null)
  const question = questions[answers.length]

  // Each question, and the result, is read from its heading.
  useEffect(() => heading.current?.focus(), [answers.length])

  if (question) {
    const answer = (correct: boolean) => setAnswers([...answers, { word: question.word, correct }])
    return (
      <main>
        <SessionHeader
          answered={answers.length}
          total={questions.length}
          closeLabel="Testi kapat"
          onClose={onClose}
        />
        <p className="home-hint">
          Seviye testi · {answers.length + 1} / {questions.length}
        </p>
        <div className="test-prompt">
          <p className="home-hint">Anlamını seç</p>
          <h1 ref={heading} className="study-word" tabIndex={-1}>
            <WordLabel word={question.word} />
          </h1>
        </div>
        {/* New buttons for each question, so that a double tap does not answer the next one. */}
        <div key={answers.length} className="test-options">
          {question.options.map((option) => (
            <button
              key={option.label}
              type="button"
              className="secondary-button"
              onClick={() => answer(option.correct)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <button type="button" className="text-button push-down" onClick={() => answer(false)}>
          Bilmiyorum
        </button>
        <p className="home-hint">Tahmin etme: bilmiyorsan “Bilmiyorum” de.</p>
      </main>
    )
  }

  const placement = getPlacement(vocabulary, answers)
  const startSet = vocabulary.sets.find((set) => set.id === placement.startSet)
  const known = answers.filter(({ word, correct }) => correct && !progress[word.id]).length
  const scoreOf = (level: Level) => {
    const own = answers.filter(
      ({ word }) => vocabulary.sets.find((set) => set.id === word.setId)?.level === level,
    )
    return { right: own.filter(({ correct }) => correct).length, total: own.length }
  }

  return (
    <main>
      <div className="summary-result">
        <p className="home-hint">Seviye testi bitti</p>
        <h1 ref={heading} tabIndex={-1}>
          {startSet ? `“${startSet.titleTr}” setinden başlıyorsun` : 'B1’den başlıyorsun'}
        </h1>
      </div>

      <section className="panel">
        <ul className="word-list">
          {LEVELS.map((level) => {
            const { right, total } = scoreOf(level)
            return total === 0 ? null : (
              <li key={level}>
                <strong>{level}</strong>
                <span>
                  {right} / {total} doğru
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      {known > 0 && (
        <p>Testte doğru bildiğin {known} yeni kelime Kutu 4’e girer, 1 hafta sonra kontrol edilir.</p>
      )}
      <p className="home-hint">
        Bilmediğin kelimeler tekrar listene eklenmez. Bütün setler Rota’da açık durur.
      </p>

      <div className="summary-buttons push-down">
        <button type="button" className="primary-button" onClick={() => onFinish(answers, placement)}>
          Başla
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => onFinish(answers, { level: LEVELS[0] })}
        >
          En baştan başlamak istiyorum
        </button>
      </div>
    </main>
  )
}
