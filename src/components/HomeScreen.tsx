import { addDays } from '../logic/dates'
import { INTERVALS } from '../logic/scheduler'
import {
  countDueReviews,
  countOpenCards,
  isNewWordsPaused,
  pickSession,
  type ProgressById,
} from '../logic/session'
import type { StoredData } from '../storage'
import type { Box, LocalDate, Vocabulary } from '../types'
import { ScreenHeader } from './ScreenHeader'
import { WeekPanel } from './WeekPanel'

const BOXES: Box[] = [1, 2, 3, 4, 5]

interface HomeScreenProps {
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  focusHeading: boolean
  onStart: () => void
  onSettings: () => void
}

export function HomeScreen({
  vocabulary,
  data,
  today,
  focusHeading,
  onStart,
  onSettings,
}: HomeScreenProps) {
  const input = {
    vocabulary,
    progress: data.progress,
    daily: data.daily,
    newPerDay: data.settings.newPerDay,
    today,
  }
  const { reviews, newWords, followUps } = pickSession(input)
  const cardCount = countOpenCards(input)
  const tomorrowCount = countDueReviews(data.progress, addDays(today, 1))

  return (
    <main>
      <ScreenHeader
        title="Bugün"
        aside={formatDate(today)}
        focus={focusHeading}
        onSettings={onSettings}
      />

      {cardCount > 0 ? (
        <>
          <div className="home-work">
            <div>
              <p className="overline">Bugünün işi</p>
              <p className="big-number">
                {cardCount} <small>kart</small>
              </p>
            </div>
            <ul className="home-counts">
              <li>{reviews.length} tekrar</li>
              <li>{newWords.length} yeni kelime</li>
            </ul>
          </div>

          {newWords.length + followUps.length > 0 && (
            <p className="home-hint">Yeni kelimeler ilk gün iki üç farklı soruyla gelir.</p>
          )}
          {isNewWordsPaused(data.progress, data.daily, today) && (
            <p className="home-note">Tekrarlar birikti. Bugün yeni kelime yok, önce bunlar.</p>
          )}

          <button type="button" className="primary-button" onClick={onStart}>
            Başla
          </button>
        </>
      ) : (
        <div className="home-done">
          <h2 className="home-done-title">Bugün tamam ✓</h2>
          <p className="home-note">
            {tomorrowCount > 0
              ? `Yarın ${tomorrowCount} tekrar seni bekliyor.`
              : 'Yarın görüşürüz!'}
          </p>
        </div>
      )}

      <WeekPanel studiedDays={data.studiedDays} today={today} />
      <Boxes progress={data.progress} />
    </main>
  )
}

/** How many words are in each Leitner box. */
function Boxes({ progress }: { progress: ProgressById }) {
  const entries = Object.values(progress)
  const counts = BOXES.map(
    (box) => entries.filter((entry) => !entry.learned && entry.box === box).length,
  )
  const largest = Math.max(1, ...counts)

  return (
    <section className="panel">
      <div className="boxes-header">
        <h2 className="settings-title">Leitner kutuları</h2>
        <span>{entries.length} kelime</span>
      </div>
      <p className="boxes-note">
        Doğru bildiğin kelime bir sonraki kutuya geçer, daha seyrek sorulur.
      </p>
      <ul className="boxes">
        {BOXES.map((box, index) => (
          <li key={box}>
            <span className="box-name">
              Kutu {box} <small>{describeInterval(INTERVALS[box])}</small>
            </span>
            <span className="box-bar" aria-hidden="true">
              <span style={{ width: `${(counts[index] / largest) * 100}%` }} />
            </span>
            <span className="box-count">{counts[index]}</span>
          </li>
        ))}
        <li className="box-learned">
          <span>Öğrenildi</span>
          <span className="box-count">{entries.filter((entry) => entry.learned).length}</span>
        </li>
      </ul>
    </section>
  )
}

function describeInterval(days: number): string {
  return days === 1 ? 'her gün' : `${days} günde bir`
}

function formatDate(date: LocalDate): string {
  return new Date(`${date}T12:00`).toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}
