import { useState } from 'react'
import { grammar } from '../data/grammar'
import type { GrammarUnit } from '../logic/grammar'
import { getNextTopic, getTopics, type GrammarScores } from '../logic/grammarRound'
import { getCurrentSet, getEarlierWords, getLevels } from '../logic/levels'
import {
  getRoute,
  getSetProgress,
  getSetState,
  type ProgressById,
  type SetProgress,
  type SetState,
} from '../logic/session'
import { getVerb } from '../logic/verbs'
import type { Level, Vocabulary, WordSet } from '../types'
import { CheckIcon } from './icons'
import { ScreenHeader } from './ScreenHeader'
import { SetSegments } from './Segments'

export type RouteTab = 'words' | 'grammar'

const TABS: [RouteTab, string][] = [
  ['words', 'Kelimeler'],
  ['grammar', 'Gramer'],
]

interface RouteScreenProps {
  vocabulary: Vocabulary
  progress: ProgressById
  focusHeading: boolean
  /** The set that was open last; its entry gets the focus back. */
  closedSetId: string | null
  newWordsLevel?: Level
  newWordsStartSet?: string
  tab: RouteTab
  scores: GrammarScores
  /** The grammar topic that was open last; its entry gets the focus back. */
  closedTopicId?: string
  onTab: (tab: RouteTab) => void
  onOpenSet: (setId: string) => void
  onOpenTopic: (topicId: string) => void
  onSettings: () => void
}

/** Two routes: the sets of words, and the grammar topics in the order of the book. */
export function RouteScreen({
  vocabulary,
  progress,
  focusHeading,
  closedSetId,
  newWordsLevel,
  newWordsStartSet,
  tab,
  scores,
  closedTopicId,
  onTab,
  onOpenSet,
  onOpenTopic,
  onSettings,
}: RouteScreenProps) {
  const sets = getRoute(vocabulary).map((set) => ({
    set,
    state: getSetState(set.id, vocabulary, progress),
    setProgress: getSetProgress(set.id, vocabulary, progress),
  }))
  const levels = getLevels(vocabulary)
  // The level of the set that was open, or else of the one the new words come from.
  const [level, setLevel] = useState<Level>(() => {
    const open = vocabulary.sets.find((set) => set.id === closedSetId)
    const current = getCurrentSet(vocabulary, progress, newWordsLevel ?? 'A1–A2', newWordsStartSet)
    return (open ?? current)?.level ?? levels[levels.length - 1]
  })
  const [grammarLevelId, setGrammarLevelId] = useState(grammar.levels[0].id)
  const grammarLevel = grammar.levels.find(({ id }) => id === grammarLevelId)!
  const shown = sets.filter(({ set }) => set.level === level)
  const topics = getTopics({ levels: [grammarLevel] })
  const aside =
    tab === 'words'
      ? `${shown.filter(({ state }) => state === 'finished').length} / ${shown.length} set bitti`
      : `${topics.filter(({ id }) => scores[id] !== undefined).length} / ${topics.length} konu bitti`
  // A set that was just closed takes the focus instead of the heading.
  const [focusSetId, setFocusSetId] = useState(closedSetId)
  const [focusTopicId, setFocusTopicId] = useState(closedTopicId)

  /** Coming back to a list must not move the focus into it again. */
  function forgetClosed() {
    setFocusSetId(null)
    setFocusTopicId(undefined)
  }

  return (
    <main>
      <ScreenHeader
        title="Rota"
        aside={aside}
        focus={focusHeading && !closedSetId && !(tab === 'grammar' && closedTopicId)}
        onSettings={onSettings}
      />

      <div className="route-bar">
        <div className="route-tabs" role="group" aria-label="Rota">
          {TABS.map(([value, name]) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === tab}
              onClick={() => {
                forgetClosed()
                onTab(value)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {tab === 'words' ? (
          <LevelPicker
            levels={levels}
            value={level}
            onChange={(value) => {
              forgetClosed()
              setLevel(value as Level)
            }}
          />
        ) : (
          <LevelPicker
            levels={grammar.levels.map(({ id }) => id)}
            value={grammarLevelId}
            onChange={setGrammarLevelId}
          />
        )}
      </div>

      {tab === 'words' ? (
        <ol className="route">
          {shown.map(({ set, ...rest }) => (
            <RouteSet
              key={set.id}
              set={set}
              earlierCount={getEarlierWords(set, vocabulary).length}
              verbCount={
                vocabulary.words.filter((word) => word.setId === set.id && getVerb(word)).length
              }
              {...rest}
              autoFocus={focusSetId === set.id}
              onOpen={() => onOpenSet(set.id)}
            />
          ))}
        </ol>
      ) : (
        <TopicRoute
          units={grammarLevel.units}
          scores={scores}
          focusTopicId={focusTopicId}
          onOpen={onOpenTopic}
        />
      )}
    </main>
  )
}

interface LevelPickerProps {
  levels: string[]
  value: string
  onChange: (level: string) => void
}

/** A single level is only named. */
function LevelPicker({ levels, value, onChange }: LevelPickerProps) {
  if (levels.length < 2) return <span className="level-picker">{value}</span>
  return (
    <select
      className="level-picker"
      aria-label="Seviye"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {levels.map((level) => (
        <option key={level} value={level}>
          {level}
        </option>
      ))}
    </select>
  )
}

interface TopicRouteProps {
  units: GrammarUnit[]
  scores: GrammarScores
  focusTopicId?: string
  onOpen: (topicId: string) => void
}

function TopicRoute({ units, scores, focusTopicId, onOpen }: TopicRouteProps) {
  const nextId = getNextTopic(grammar, scores)?.id

  return (
    <>
      {units.map((unit, index) => (
        <section key={unit.id}>
          <h2 className="route-unit">
            {index + 1}. {unit.titleTr}
          </h2>
          <p className="route-set-translation">
            {unit.topics.filter(({ id }) => scores[id] !== undefined).length} / {unit.topics.length}{' '}
            konu
          </p>
          <ol className="route route-unit-topics">
            {unit.topics.map((topic) => {
              const score = scores[topic.id]
              const state = score === undefined ? (topic.id === nextId ? 'started' : 'new') : 'finished'
              return (
                <li key={topic.id} className={`route-set route-topic route-set-${state}`}>
                  <span className="route-marker" />
                  <div className="route-set-header">
                    <h3>{topic.titleTr}</h3>
                    <span>
                      {score !== undefined && `${score} / ${topic.questions.length}`}
                      {topic.id === nextId && 'Sıradaki'}
                    </span>
                  </div>
                  <p className="route-set-translation">{topic.questions.length} soru</p>
                  <button
                    type="button"
                    className="route-set-button"
                    aria-label={`${topic.titleTr} konusu`}
                    autoFocus={focusTopicId === topic.id}
                    onClick={() => onOpen(topic.id)}
                  />
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </>
  )
}

interface RouteSetProps {
  set: WordSet
  state: SetState
  setProgress: SetProgress
  earlierCount: number
  verbCount: number
  autoFocus: boolean
  onOpen: () => void
}

function RouteSet({
  set,
  state,
  setProgress,
  earlierCount,
  verbCount,
  autoFocus,
  onOpen,
}: RouteSetProps) {
  return (
    <li className={`route-set route-set-${state}`}>
      <span className="route-marker">
        {state === 'finished' && <CheckIcon />}
      </span>
      <div className="route-set-header">
        <h2 lang="de">{set.title}</h2>
        {state === 'finished' && <span>Bitti</span>}
        {state === 'started' && (
          <span>
            {setProgress.seen} / {setProgress.total} görüldü
          </span>
        )}
      </div>
      <p className="route-set-translation">
        {set.titleTr}
        {earlierCount > 0 && ` · ${earlierCount} kelime A1–A2’den`}
      </p>
      {verbCount > 0 && (
        <p className="route-set-verbs">
          <span className="route-tag">FİİL</span>
          {verbCount} fiil · çekim pratiği
        </p>
      )}
      {state === 'started' && <SetSegments {...setProgress} />}
      {/* Covers the whole entry, so that a tap anywhere on it opens the set. */}
      <button
        type="button"
        className="route-set-button"
        aria-label={`${set.titleTr} kelimeleri`}
        autoFocus={autoFocus}
        onClick={onOpen}
      />
    </li>
  )
}
