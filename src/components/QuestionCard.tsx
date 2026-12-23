import { useEffect, useRef, useState } from 'react'
import type { Question, QuestionOption } from '../logic/question'
import { getSentence, TENSE_NAMES } from '../logic/verbs'
import type { QuestionType } from '../types'
import { CheckIcon, CrossIcon, RepeatIcon } from './icons'
import { VerbLine } from './VerbSheet'
import { ArticleLabel, WordLabel } from './WordLabel'

const INSTRUCTIONS: Record<QuestionType, string> = {
  meaning: 'Anlamını seç',
  article: 'Artikeli seç',
  sentence: 'Eksik kelimeyi seç',
  reverse: 'Almancasını seç',
  plural: 'Çoğulunu seç',
  conjugation: 'Fiili çek',
}
/** Longer words need a smaller font to fit on a phone. */
const LONG_WORD_LENGTH = 11

interface QuestionCardProps {
  question: Question
  /** A wrong answer in practice does not bring the word back tomorrow. */
  isPractice?: boolean
  /** The word is asked for the first time. */
  isNew?: boolean
  /** Offers to skip a new word after a correct answer. The next card follows at once. */
  onSkip?: () => void
  /** A wrong answer brings the same type of question back tomorrow. */
  keepsType?: boolean
  onAnswer: (correct: boolean) => void
  onNext: () => void
}

/** Asks one question and then shows the full card. Give each question its own `key`. */
export function QuestionCard({
  question,
  isPractice = false,
  isNew = false,
  onSkip,
  keepsType = false,
  onAnswer,
  onNext,
}: QuestionCardProps) {
  const [selected, setSelected] = useState<QuestionOption | null>(null)
  const card = useRef<HTMLElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)
  const { word, type, options, hint } = question

  // The focused button of the previous question is gone, so the focus moves to this question.
  useEffect(() => card.current?.focus(), [])

  useEffect(() => {
    if (selected) nextButton.current?.focus({ preventScroll: true })
  }, [selected])

  function select(option: QuestionOption) {
    setSelected(option)
    onAnswer(option.correct)
  }

  return (
    <section ref={card} className="question" aria-label="Soru" tabIndex={-1}>
      {isNew && <p className="new-word">Yeni kelime</p>}
      <div className="prompt">
        <p className="instruction">
          {INSTRUCTIONS[type]}
          {question.conjugation && (
            <span className="tense-tag" lang="de">
              {TENSE_NAMES[question.conjugation.tense]}
            </span>
          )}
        </p>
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
              <OptionText option={option} />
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
              {question.conjugation ? (
                <p lang="de">{getSentence(question.conjugation)}</p>
              ) : (
                <>
                  <p lang="de">{word.sentence.replace('___', word.de)}</p>
                  <p className="full-card-translation">{word.sentenceTr}</p>
                </>
              )}
              <VerbLine word={word} />
            </div>
            {!selected.correct && !isPractice && (
              <p className="repeat-note">
                <RepeatIcon />
                {keepsType ? 'Yarın aynı soru tipiyle tekrar gelecek' : 'Yarın tekrar gelecek'}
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
          {onSkip && selected.correct && (
            <button type="button" className="secondary-button" onClick={onSkip}>
              Bunu zaten biliyorum
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function Prompt({ question: { word, type, conjugation } }: { question: Question }) {
  if (conjugation) {
    const gap = <span className="gap" role="img" aria-label="boşluk" />
    return (
      <>
        <h2 className="prompt-sentence" lang="de">
          {conjugation.subject} {gap} {conjugation.frame}
          {conjugation.answer.length > 1 && <> {gap}</>}.
        </h2>
        <p lang="de">
          <strong>{word.de}</strong>
        </p>
      </>
    )
  }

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

  const text = type === 'reverse' ? word.tr : word.de
  const size = text.length >= LONG_WORD_LENGTH ? 'prompt-word prompt-word-long' : 'prompt-word'
  return (
    <h2 className={size}>
      {type === 'reverse' && word.tr}
      {type === 'article' && <span lang="de">{word.de}</span>}
      {(type === 'meaning' || type === 'plural') && <WordLabel word={word} />}
    </h2>
  )
}

function OptionText({ option }: { option: QuestionOption }) {
  if (option.article) return <ArticleLabel article={option.article} />
  return option.word ? <WordLabel word={option.word} /> : option.label
}

function getOptionState(option: QuestionOption, selected: QuestionOption | null): string {
  if (!selected) return ''
  if (option.correct) return 'option-correct'
  return option === selected ? 'option-wrong' : ''
}
