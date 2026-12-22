import { useEffect, useRef, useState } from 'react'
import type { Question, QuestionOption } from '../logic/question'
import type { QuestionType } from '../types'
import { CheckIcon, CrossIcon, RepeatIcon } from './icons'
import { ArticleLabel, WordLabel } from './WordLabel'

const INSTRUCTIONS: Record<QuestionType, string> = {
  meaning: 'Anlamını seç',
  article: 'Artikeli seç',
  sentence: 'Eksik kelimeyi seç',
}
/** Longer words need a smaller font to fit on a phone. */
const LONG_WORD_LENGTH = 11

interface QuestionCardProps {
  question: Question
  /** A wrong answer in practice does not bring the word back tomorrow. */
  isPractice?: boolean
  /** The word is asked for the first time. */
  isNew?: boolean
  /** Offers to skip a new word after a correct answer. */
  skip?: { onSkip: () => void; onUndo: () => void }
  onAnswer: (correct: boolean) => void
  onNext: () => void
}

/** Asks one question and then shows the full card. Give each question its own `key`. */
export function QuestionCard({
  question,
  isPractice = false,
  isNew = false,
  skip,
  onAnswer,
  onNext,
}: QuestionCardProps) {
  const [selected, setSelected] = useState<QuestionOption | null>(null)
  const [isSkipped, setIsSkipped] = useState(false)
  const card = useRef<HTMLElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const { word, type, options, hint } = question

  // The focused button of the previous question is gone, so the focus moves to this question.
  useEffect(() => card.current?.focus(), [])

  useEffect(() => {
    if (selected) nextButton.current?.focus({ preventScroll: true })
  }, [selected, isSkipped])

  function select(option: QuestionOption) {
    setSelected(option)
    onAnswer(option.correct)
  }

  if (skip && isSkipped) {
    return (
      <section className="question" aria-label="Soru">
        <div className="prompt">
          <p className="full-card-word">
            <WordLabel word={word} />
          </p>
          <p className="full-card-meaning">{word.tr}</p>
        </div>
        <div className="panel skipped-note" role="status">
          <h2 className="settings-title">Kutu 4’e geçti</h2>
          <p>
            1 hafta sonra bir kez kontrol için soracağız. Doğru bilirsen yoluna devam eder, yanlış
            yaparsan Kutu 1’e döner.
          </p>
        </div>
        <div className="question-buttons push-down">
          <button ref={nextButton} type="button" className="primary-button" onClick={onNext}>
            Devam
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              setIsSkipped(false)
              skip.onUndo()
            }}
          >
            Geri al, normal öğreneyim
          </button>
        </div>
      </section>
    )
  }

  return (
    <section ref={card} className="question" aria-label="Soru" tabIndex={-1}>
      {isNew && <p className="new-word">Yeni kelime</p>}
      <div className="prompt">
        <p className="instruction">{INSTRUCTIONS[type]}</p>
        <Prompt question={question} />
        {hint && <p className="hint">{hint}</p>}
      </div>

      <div className="options">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            className={`option ${getOptionState(option, selected)}`}
            disabled={selected !== null}
            onClick={() => select(option)}
          >
            <span lang={type === 'meaning' ? undefined : 'de'}>
              {option.article ? <ArticleLabel article={option.article} /> : option.label}
            </span>{' '}
            {selected && option.correct && <CheckIcon label="Doğru cevap" />}
            {selected === option && !option.correct && <CrossIcon label="Senin cevabın" />}
          </button>
        ))}
      </div>

      <div className="feedback" role="status">
        {selected && (
          <>
            <p className="result">{selected.correct ? 'Doğru' : 'Yanlış'}</p>
            <div className="full-card">
              <p className="full-card-word">
                <WordLabel word={word} showPlural />
              </p>
              <p className="full-card-meaning">{word.tr}</p>
              <p lang="de">{word.sentence.replace('___', word.de)}</p>
              <p className="full-card-translation">{word.sentenceTr}</p>
            </div>
            {!selected.correct && !isPractice && (
              <p className="repeat-note">
                <RepeatIcon />
                Yarın tekrar gelecek
              </p>
            )}
          </>
        )}
      </div>

      {selected && (
        <div className="question-buttons">
          <button ref={nextButton} type="button" className="primary-button" onClick={onNext}>
            Devam
          </button>
          {skip && selected.correct && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setIsSkipped(true)
                skip.onSkip()
              }}
            >
              Bunu zaten biliyorum
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function Prompt({ question: { word, type } }: { question: Question }) {
  if (type === 'sentence') {
    const [before, after] = word.sentence.split('___')
    return (
      <h2 className="prompt-sentence" lang="de">
        {before}
        <span className="gap" role="img" aria-label="boşluk" />
        {after}
      </h2>
    )
  }

  const size = word.de.length >= LONG_WORD_LENGTH ? 'prompt-word prompt-word-long' : 'prompt-word'
  return (
    <h2 className={size}>
      {type === 'article' ? <span lang="de">{word.de}</span> : <WordLabel word={word} />}
    </h2>
  )
}

function getOptionState(option: QuestionOption, selected: QuestionOption | null): string {
  if (!selected) return ''
  if (option.correct) return 'option-correct'
  return option === selected ? 'option-wrong' : ''
}
