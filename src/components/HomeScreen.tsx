import { useEffect, useRef } from 'react'
import { getRoute, getSetProgress, isSetUnlocked, pickSession } from '../logic/session'
import type { StoredData } from '../storage'
import type { LocalDate, Vocabulary } from '../types'
import { fillSegments, Segments } from './Segments'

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

  return (
    <main>
      <header className="home-header">
        <h1 ref={heading} tabIndex={-1}>
          Wortweg
        </h1>
        <span className="home-date">{formatDate(today)}</span>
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

      {cardCount > 0 ? (
        <button type="button" className="primary-button" onClick={onStart}>
          Başla
        </button>
      ) : (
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
  const { advanced, needed, total } = getSetProgress(set.id, vocabulary, data.progress)
  const isLast = set === route[route.length - 1]

  return (
    <section className="panel set-panel">
      <div className="set-panel-header">
        <span>Açık set</span>
        <span className="set-panel-count">
          {advanced} / {total}
        </span>
      </div>
      <h2 className="set-panel-title">
        <span lang="de">{set.title}</span> <small>· {set.titleTr}</small>
      </h2>
      <Segments
        segments={fillSegments(advanced, total)}
        label={`${total} kelimeden ${advanced} tanesi 3. kutuda veya üstünde`}
      />
      {!isLast && (
        <p className="set-panel-note">{needed} kelime 3. kutuya gelince sıradaki set açılır</p>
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
