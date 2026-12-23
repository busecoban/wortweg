import { useState } from 'react'
import { getCurrentSet, getEarlierWords, getLevels } from '../logic/levels'
import {
  getRoute,
  getSetProgress,
  getSetState,
  type ProgressById,
  type SetProgress,
  type SetState,
} from '../logic/session'
import type { Level, Vocabulary, WordSet } from '../types'
import { CheckIcon } from './icons'
import { ScreenHeader } from './ScreenHeader'
import { SetSegments } from './Segments'

interface RouteScreenProps {
  vocabulary: Vocabulary
  progress: ProgressById
  focusHeading: boolean
  /** The set that was open last; its entry gets the focus back. */
  closedSetId: string | null
  newWordsLevel?: Level
  newWordsStartSet?: string
  onOpenSet: (setId: string) => void
  onSettings: () => void
}

export function RouteScreen({
  vocabulary,
  progress,
  focusHeading,
  closedSetId,
  newWordsLevel,
  newWordsStartSet,
  onOpenSet,
  onSettings,
}: RouteScreenProps) {
  const sets = getRoute(vocabulary).map((set) => ({
    set,
    state: getSetState(set.id, vocabulary, progress),
    setProgress: getSetProgress(set.id, vocabulary, progress),
  }))
  const levels = getLevels(vocabulary)
  // The tab of the set that was open, or else of the level the new words come from.
  const [level, setLevel] = useState<Level>(() => {
    const open = vocabulary.sets.find((set) => set.id === closedSetId)
    const current = getCurrentSet(vocabulary, progress, newWordsLevel ?? 'A1–A2', newWordsStartSet)
    return (open ?? current)?.level ?? levels[levels.length - 1]
  })
  const shown = sets.filter(({ set }) => set.level === level)
  const finishedCount = shown.filter(({ state }) => state === 'finished').length
  // A set that was just closed takes the focus instead of the heading.
  const [focusSetId, setFocusSetId] = useState(closedSetId)

  return (
    <main>
      <ScreenHeader
        title="Rota"
        aside={`${finishedCount} / ${shown.length} set bitti`}
        focus={focusHeading && !closedSetId}
        onSettings={onSettings}
      />
      {levels.length > 1 && (
        <div className="filters" role="group" aria-label="Seviye">
          {levels.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === level}
              onClick={() => {
                setLevel(name)
                // Coming back to the tab must not move the focus into the list again.
                setFocusSetId(null)
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <p className="route-hint">
        Bütün setler açık. Yeni kelimeler bu sırayla gelir; kelimelerini görmek için bir sete
        dokun.
      </p>
      <ol className="route">
        {shown.map(({ set, ...rest }) => (
          <RouteSet
            key={set.id}
            set={set}
            earlierCount={getEarlierWords(set, vocabulary).length}
            {...rest}
            autoFocus={focusSetId === set.id}
            onOpen={() => onOpenSet(set.id)}
          />
        ))}
      </ol>
    </main>
  )
}

interface RouteSetProps {
  set: WordSet
  state: SetState
  setProgress: SetProgress
  earlierCount: number
  autoFocus: boolean
  onOpen: () => void
}

function RouteSet({
  set,
  state,
  setProgress,
  earlierCount,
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
