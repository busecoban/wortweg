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
import { fillSegments, Segments } from './Segments'

interface RouteScreenProps {
  vocabulary: Vocabulary
  progress: ProgressById
}

export function RouteScreen({ vocabulary, progress }: RouteScreenProps) {
  const sets = getRoute(vocabulary).map((set) => ({
    set,
    state: getSetState(set.id, vocabulary, progress),
    setProgress: getSetProgress(set.id, vocabulary, progress),
  }))
  const finishedCount = sets.filter(({ state }) => state === 'finished').length

  return (
    <main>
      <header className="screen-header">
        <h1>Rota</h1>
        <span>
          {finishedCount} / {sets.length} set bitti
        </span>
      </header>
      <ol className="route">
        {sets.map(({ set, ...rest }) => (
          <RouteSet key={set.id} set={set} {...rest} />
        ))}
      </ol>
    </main>
  )
}

interface RouteSetProps {
  set: WordSet
  state: SetState
  setProgress: SetProgress
}

function RouteSet({ set, state, setProgress: { advanced, total } }: RouteSetProps) {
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
            {advanced} / {total}
          </span>
        )}
      </div>
      <p className="route-set-translation">{set.titleTr}</p>
      {state === 'open' && (
        <Segments
          segments={fillSegments(advanced, total)}
          label={`${total} kelimeden ${advanced} tanesi 3. kutuda veya üstünde`}
        />
      )}
    </li>
  )
}
