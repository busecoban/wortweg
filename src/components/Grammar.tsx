import { useEffect, useRef, useState, type ReactNode } from 'react'
import { grammar } from '../data/grammar'
import type { GrammarQuestion, GrammarTopic } from '../logic/grammar'
import {
  answerRound,
  createRound,
  getScore,
  getTopics,
  shuffleOptions,
  type GrammarScores,
  type Round,
} from '../logic/grammarRound'
import { BackIcon, CheckIcon, CrossIcon } from './icons'
import { SessionHeader } from './SessionHeader'

interface GrammarProps {
  /** The topic to open; the list of topics if missing. */
  topicId?: string
  /** Closing the topic leaves for the route instead of the list of topics. */
  direct?: boolean
  scores: GrammarScores
  onScore: (topicId: string, score: number) => void
  onClose: () => void
}

/** The grammar topics, their rules and their questions. No word progress changes here. */
export function Grammar({ topicId, direct, scores, onScore, onClose }: GrammarProps) {
  const [openId, setOpenId] = useState(topicId)
  const topics = getTopics(grammar)
  const topic = topics.find((entry) => entry.id === openId)

  if (!topic) return <Units scores={scores} onOpen={setOpenId} onClose={onClose} />
  return (
    <Topic
      key={topic.id}
      topic={topic}
      next={topics[topics.indexOf(topic) + 1]}
      onScore={(score) => onScore(topic.id, score)}
      onOpen={setOpenId}
      closeName={direct ? 'Rotaya dön' : 'Bütün konular'}
      onClose={direct ? onClose : () => setOpenId(undefined)}
    />
  )
}

/** A heading that takes the focus when its page opens. */
function Heading({ children }: { children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <h1 ref={heading} tabIndex={-1}>
      {children}
    </h1>
  )
}

function BackHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="screen-header screen-header-back">
      <button type="button" className="icon-button" aria-label="Geri" onClick={onBack}>
        <BackIcon />
      </button>
      <Heading>{title}</Heading>
    </header>
  )
}

interface UnitsProps {
  scores: GrammarScores
  onOpen: (topicId: string) => void
  onClose: () => void
}

function Units({ scores, onOpen, onClose }: UnitsProps) {
  const [levelId, setLevelId] = useState(grammar.levels[0].id)
  const level = grammar.levels.find((entry) => entry.id === levelId)!

  return (
    <main>
      <BackHeader title="Gramer" onBack={onClose} />
      {grammar.levels.length > 1 && (
        <div className="tabs" role="group" aria-label="Seviye">
          {grammar.levels.map(({ id }) => (
            <button key={id} type="button" aria-pressed={id === levelId} onClick={() => setLevelId(id)}>
              {id}
            </button>
          ))}
        </div>
      )}
      <p className="home-hint">Kilit yok, istediğin konudan başla.</p>
      {level.units.map((unit, index) => (
        <section key={unit.id} className="panel">
          <h2 className="word-list-title">
            {index + 1}. {unit.titleTr} ·{' '}
            {unit.topics.filter((topic) => scores[topic.id] !== undefined).length} /{' '}
            {unit.topics.length} konu
          </h2>
          <ul className="my-words">
            {unit.topics.map((topic) => (
              <li key={topic.id}>
                <button type="button" onClick={() => onOpen(topic.id)}>
                  <span className="word-text">
                    <span>{topic.titleTr}</span>
                  </span>
                  <span>
                    {scores[topic.id] !== undefined &&
                      `✓ ${scores[topic.id]} / ${topic.questions.length}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}

/** Turns `**words**` into bold text. */
function Marked({ text }: { text: string }) {
  return text
    .split('**')
    .map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part))
}

interface TopicProps {
  topic: GrammarTopic
  next?: GrammarTopic
  onScore: (score: number) => void
  onOpen: (topicId: string) => void
  /** Where closing the topic leads. */
  closeName: string
  onClose: () => void
}

function Topic({ topic, next, onScore, onOpen, closeName, onClose }: TopicProps) {
  const [round, setRound] = useState<Round | null>(null)
  const [asked, setAsked] = useState(0)
  /** Only the first round of all questions counts for the score. */
  const [isRepeat, setRepeat] = useState(false)

  if (!round) {
    return (
      <main>
        <BackHeader title={topic.titleTr} onBack={onClose} />
        <p className="home-hint" lang="de">
          {topic.title}
        </p>
        {topic.rule.map((line) => (
          <p key={line}>
            <Marked text={line} />
          </p>
        ))}
        <div className="grammar-table">
          <table>
            <thead>
              <tr>
                {topic.table.head.map((cell, index) => (
                  <th key={index} scope="col">
                    <Marked text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topic.table.rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) => (
                    <td key={column}>
                      <Marked text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section className="panel">
          <ul className="examples">
            {topic.examples.map((example) => (
              <li key={example.de}>
                <p lang="de">
                  <Marked text={example.de} />
                </p>
                <p className="settings-note">{example.tr}</p>
              </li>
            ))}
          </ul>
        </section>
        <button
          type="button"
          className="primary-button push-down"
          onClick={() => setRound(createRound(topic.questions))}
        >
          Sorulara geç ({topic.questions.length})
        </button>
      </main>
    )
  }

  if (round.queue.length === 0) {
    return (
      <main>
        <div className="summary-result">
          <Heading>Konu bitti</Heading>
          <p className="big-number">
            {getScore(round)} <small>/ {round.total} doğru</small>
          </p>
        </div>
        {round.wrong.length > 0 && (
          <section className="panel">
            <h2 className="word-list-title">Yanlış yaptıkların</h2>
            <ul className="examples">
              {round.wrong.map((question) => (
                <li key={question.question}>
                  <p lang="de">{question.sentence}</p>
                  <p className="settings-note">{question.why}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="summary-buttons push-down">
          {next && (
            <button type="button" className="primary-button" onClick={() => onOpen(next.id)}>
              Sıradaki konu: {next.titleTr}
            </button>
          )}
          {round.wrong.length > 0 && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setRepeat(true)
                setRound(createRound(round.wrong))
              }}
            >
              Yanlışları tekrar sor
            </button>
          )}
          <button type="button" className="secondary-button" onClick={onClose}>
            {closeName}
          </button>
        </div>
      </main>
    )
  }

  return (
    <main>
      <SessionHeader
        answered={round.total - round.queue.length}
        total={round.total}
        closeLabel="Konuyu kapat"
        onClose={onClose}
      />
      <Exercise
        key={asked}
        tag={topic.titleTr}
        question={round.queue[0]}
        onNext={(correct) => {
          const next = answerRound(round, correct)
          if (next.queue.length === 0 && !isRepeat) onScore(getScore(next))
          setRound(next)
          setAsked(asked + 1)
        }}
      />
    </main>
  )
}

interface ExerciseProps {
  tag: string
  question: GrammarQuestion
  onNext: (correct: boolean) => void
}

function Exercise({ tag, question, onNext }: ExerciseProps) {
  const [options] = useState(() => shuffleOptions(question, Math.random))
  const [selected, setSelected] = useState<(typeof options)[number] | null>(null)
  const card = useRef<HTMLElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)

  useEffect(() => card.current?.focus(), [])
  useEffect(() => {
    if (selected) nextButton.current?.focus({ preventScroll: true })
  }, [selected])

  const parts = question.question.split('___')

  return (
    <section ref={card} className="question" aria-label="Soru" tabIndex={-1}>
      <div className="prompt">
        <p className="instruction">
          <span className="tense-tag">{tag}</span>
        </p>
        <h2 className="prompt-sentence" lang="de">
          {parts.map((part, index) => (
            <span key={index}>
              {index > 0 && <span className="gap" role="img" aria-label="boşluk" />}
              {part}
            </span>
          ))}
        </h2>
      </div>
      <div className="options">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            className={`option ${
              !selected ? '' : option.correct ? 'option-correct' : option === selected ? 'option-wrong' : ''
            }`}
            disabled={selected !== null}
            onClick={() => setSelected(option)}
          >
            <span lang="de">{option.label}</span>{' '}
            {selected && option.correct && <CheckIcon label="Doğru cevap" />}
            {selected === option && !option.correct && <CrossIcon label="Senin cevabın" />}
          </button>
        ))}
      </div>
      <div className="feedback" role="status">
        {selected && (
          <>
            <p className="result">{selected.correct ? 'Doğru' : 'Yanlış'}</p>
            {!selected.correct && (
              <div className="full-card">
                <p lang="de">{question.sentence}</p>
                <p className="full-card-translation">{question.why}</p>
              </div>
            )}
          </>
        )}
      </div>
      {selected && (
        <div className="question-buttons">
          <button
            ref={nextButton}
            type="button"
            className="primary-button"
            onClick={() => onNext(selected.correct)}
          >
            Devam
          </button>
        </div>
      )}
    </section>
  )
}
