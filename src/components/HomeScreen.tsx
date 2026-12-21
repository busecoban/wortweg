import { useEffect, useRef } from 'react'
import {
  allowMoreNewWords,
  getRoute,
  getSetProgress,
  isSetUnlocked,
  pickSession,
} from '../logic/session'
import type { StoredData } from '../storage'
import type { LocalDate, Vocabulary } from '../types'
import { SetSegments } from './Segments'

interface HomeScreenProps {
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  /** Moves the focus to the heading, because the focused button of the session is gone. */
  focusHeading: boolean
  onStart: () => void
  /** Starts a session with more new words than the daily goal. */
  onStartExtra: () => void
}

export function HomeScreen({
  vocabulary,
  data,
  today,
  focusHeading,
  onStart,
  onStartExtra,
}: HomeScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (focusHeading) heading.current?.focus()
  }, [focusHeading])

  const input = {
    vocabulary,
    progress: data.progress,
    daily: data.daily,
    newPerDay: data.settings.newPerDay,
    today,
  }
  const { reviews, newWords } = pickSession(input)
  const cardCount = reviews.length + newWords.length
  const extraWords = pickSession({ ...input, daily: allowMoreNewWords(data.daily, today) }).newWords

  return (
    <main>
      <header className="screen-header">
        <h1 ref={heading} tabIndex={-1}>
          Wortweg
        </h1>
        <span>{formatDate(today)}</span>
      </header>

      <div className="home-work">
        <p className="overline">Bugünün işi</p>
        <p className="big-number">
          {cardCount} <small>kart</small>
        </p>
      </div>

      <dl className="home-counts">
        <div className="panel">
          <dt>tekrar</dt>
          <dd>{reviews.length}</dd>
        </div>
        <div className="panel">
          <dt>yeni kelime</dt>
          <dd>{newWords.length}</dd>
        </div>
      </dl>

      <OpenSet vocabulary={vocabulary} data={data} />

      {cardCount > 0 && (
        <button type="button" className="primary-button" onClick={onStart}>
          Başla
        </button>
      )}
      {cardCount === 0 && extraWords.length > 0 && (
        <>
          <p className="home-done">Bugünün işi bitti. İstersen devam edebilirsin.</p>
          <button type="button" className="primary-button" onClick={onStartExtra}>
            {extraWords.length} yeni kelime daha
          </button>
        </>
      )}
      {cardCount === 0 && extraWords.length === 0 && (
        <p className="home-done">Bugün için kart kalmadı. Yarın görüşürüz!</p>
      )}
    </main>
  )
}

/** The last open set, whose progress decides when the next one opens. */
function OpenSet({ vocabulary, data }: Pick<HomeScreenProps, 'vocabulary' | 'data'>) {
  const route = getRoute(vocabulary)
  const openSets = route.filter((set) => isSetUnlocked(set.id, vocabulary, data.progress))
  const set = openSets[openSets.length - 1]
  const setProgress = getSetProgress(set.id, vocabulary, data.progress)
  const { advanced, needed, seen, total } = setProgress
  const isLast = set === route[route.length - 1]

  return (
    <section className="panel set-panel">
      <div className="set-panel-header">
        <span>Açık set</span>
        <span className="set-panel-count">
          {seen} / {total} görüldü
        </span>
      </div>
      <h2 className="set-panel-title">
        <span lang="de">{set.title}</span> <small>· {set.titleTr}</small>
      </h2>
      <SetSegments {...setProgress} />
      {!isLast && (
        <p className="set-panel-note">
          3. kutuda {advanced} kelime var. {needed} olunca sıradaki set açılır.
        </p>
      )}
    </section>
  )
}

function formatDate(date: LocalDate): string {
  return new Date(`${date}T12:00`).toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}
