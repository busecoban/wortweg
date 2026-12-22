import { useState } from 'react'
import {
  getRoute,
  getSetProgress,
  getSetState,
  type ProgressById,
  type SetProgress,
  type SetState,
} from '../logic/session'
import type { Vocabulary, WordSet } from '../types'
import { CheckIcon } from './icons'
import { ScreenHeader } from './ScreenHeader'
import { SetSegments } from './Segments'

interface RouteScreenProps {
  vocabulary: Vocabulary
  progress: ProgressById
  focusHeading: boolean
  /** The set that was open last; its entry gets the focus back. */
  closedSetId: string | null
  onOpenSet: (setId: string) => void
  onSettings: () => void
}

export function RouteScreen({
  vocabulary,
  progress,
  focusHeading,
  closedSetId,
  onOpenSet,
  onSettings,
}: RouteScreenProps) {
  const sets = getRoute(vocabulary).map((set) => ({
    set,
    state: getSetState(set.id, vocabulary, progress),
    setProgress: getSetProgress(set.id, vocabulary, progress),
  }))
  const finishedCount = sets.filter(({ state }) => state === 'finished').length
  // A set that was just closed takes the focus instead of the heading.
  const [focusSetId] = useState(closedSetId)

  return (
    <main>
      <ScreenHeader
        title="Rota"
        aside={`${finishedCount} / ${sets.length} set bitti`}
        focus={focusHeading && !focusSetId}
        onSettings={onSettings}
      />
      <p className="route-hint">
        Bütün setler açık. Yeni kelimeler bu sırayla gelir; kelimelerini görmek için bir sete
        dokun.
      </p>
      <ol className="route">
        {sets.map(({ set, ...rest }) => (
          <RouteSet
            key={set.id}
            set={set}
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
  autoFocus: boolean
  onOpen: () => void
}

function RouteSet({ set, state, setProgress, autoFocus, onOpen }: RouteSetProps) {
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
      <p className="route-set-translation">{set.titleTr}</p>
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
