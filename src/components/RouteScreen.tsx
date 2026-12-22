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
import { CheckIcon, LockIcon } from './icons'
import { SetSegments } from './Segments'
import { WordList } from './WordList'

interface RouteScreenProps {
  vocabulary: Vocabulary
  progress: ProgressById
}

/** The list of all seen words, as opposed to the words of the set with this id. */
const SEEN = 'seen'

export function RouteScreen({ vocabulary, progress }: RouteScreenProps) {
  /** The word list that is open: `SEEN` or a set id. */
  const [openList, setOpenList] = useState<string | null>(null)
  /** The list that was closed last; its button gets the focus back. */
  const [closedList, setClosedList] = useState<string | null>(null)
  const sets = getRoute(vocabulary).map((set) => ({
    set,
    state: getSetState(set.id, vocabulary, progress),
    setProgress: getSetProgress(set.id, vocabulary, progress),
  }))
  const finishedCount = sets.filter(({ state }) => state === 'finished').length

  // In route order.
  const seenWords = sets
    .flatMap(({ set }) => vocabulary.words.filter((word) => word.setId === set.id))
    .filter((word) => progress[word.id] !== undefined)

  if (openList) {
    const set = vocabulary.sets.find(({ id }) => id === openList)
    return (
      <WordList
        title={set ? set.titleTr : 'Gördüğüm kelimeler'}
        words={set ? vocabulary.words.filter((word) => word.setId === set.id) : seenWords}
        progress={progress}
        onClose={() => {
          setClosedList(openList)
          setOpenList(null)
        }}
      />
    )
  }

  return (
    <main>
      <header className="screen-header">
        <h1>Rota</h1>
        <span>
          {finishedCount} / {sets.length} set bitti
        </span>
      </header>
      <button
        type="button"
        className="secondary-button"
        disabled={seenWords.length === 0}
        autoFocus={closedList === SEEN}
        onClick={() => setOpenList(SEEN)}
      >
        Gördüğüm kelimeler ({seenWords.length})
      </button>
      <p className="route-hint">Kelimelerini görmek için bir sete dokun.</p>
      <ol className="route">
        {sets.map(({ set, ...rest }) => (
          <RouteSet
            key={set.id}
            set={set}
            {...rest}
            autoFocus={closedList === set.id}
            onOpen={() => setOpenList(set.id)}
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
        {state === 'locked' && <LockIcon label="Kilitli" />}
      </span>
      <div className="route-set-header">
        <h2 lang="de">{set.title}</h2>
        {state === 'finished' && <span>Bitti</span>}
        {state === 'open' && (
          <span>
            {setProgress.seen} / {setProgress.total} görüldü
          </span>
        )}
      </div>
      <p className="route-set-translation">{set.titleTr}</p>
      {state === 'open' && <SetSegments {...setProgress} />}
      {state !== 'locked' && (
        // Covers the whole entry, so that a tap anywhere on it opens the words.
        <button
          type="button"
          className="route-set-button"
          aria-label={`${set.titleTr} kelimeleri`}
          autoFocus={autoFocus}
          onClick={onOpen}
        />
      )}
    </li>
  )
}
