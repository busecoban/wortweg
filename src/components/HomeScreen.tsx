import { useEffect, useRef } from 'react'
import { addDays } from '../logic/dates'
import {
  countDueReviews,
  getRoute,
  getSetProgress,
  isNewWordsPaused,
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
}

export function HomeScreen({
  vocabulary,
  data,
  today,
  focusHeading,
  onStart,
}: HomeScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (focusHeading) heading.current?.focus()
  }, [focusHeading])

  const { reviews, newWords } = pickSession({
    vocabulary,
    progress: data.progress,
    daily: data.daily,
    newPerDay: data.settings.newPerDay,
    today,
  })
  const cardCount = reviews.length + newWords.length
  const tomorrowCount = countDueReviews(data.progress, addDays(today, 1))

  return (
    <main>
      <header className="screen-header">
        <h1 ref={heading} tabIndex={-1}>
          Wortweg
        </h1>
        <span>{formatDate(today)}</span>
      </header>

      {cardCount > 0 ? (
        <>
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

          {isNewWordsPaused(data.progress, data.daily, today) && (
            <p className="home-note">Tekrarlar birikti. Bugün yeni kelime yok, önce bunlar.</p>
          )}
        </>
      ) : (
        <div className="home-work">
          <h2 className="home-done-title">Bugün tamam ✓</h2>
          <p className="home-note">
            {tomorrowCount > 0
              ? `Yarın ${tomorrowCount} tekrar seni bekliyor.`
              : 'Yarın görüşürüz!'}
          </p>
        </div>
      )}

      <OpenSet vocabulary={vocabulary} data={data} />

      {cardCount > 0 && (
        <button type="button" className="primary-button" onClick={onStart}>
          Başla
        </button>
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
          İyi bildiğin kelime: {advanced}. {needed} olunca sıradaki set açılır.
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
