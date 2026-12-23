import { getWeek, WEEKLY_GOAL } from '../logic/week'
import type { LocalDate } from '../types'
import { CheckIcon } from './icons'

const SHORT_NAMES = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz']
const NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']

/** The studied days of this week, towards the weekly goal. */
export function WeekPanel({ studiedDays, today }: { studiedDays?: LocalDate[]; today: LocalDate }) {
  const week = getWeek(studiedDays ?? [], today)

  return (
    <section className="panel week">
      <div className="boxes-header">
        <h2 className="settings-title">Bu hafta</h2>
        <span>
          {week.filter((day) => day.studied).length} / {WEEKLY_GOAL} gün
        </span>
      </div>
      <ul className="week-days">
        {week.map(({ date, studied }, index) => (
          <li key={date} aria-current={date === today ? 'date' : undefined}>
            <span className={studied ? 'week-dot week-dot-studied' : 'week-dot'} aria-hidden="true">
              {studied && <CheckIcon />}
            </span>
            <span aria-hidden="true">{SHORT_NAMES[index]}</span>
            <span className="visually-hidden">
              {NAMES[index]}: {studied ? 'çalışıldı' : 'çalışılmadı'}
            </span>
          </li>
        ))}
      </ul>
      <p className="boxes-note">
        Haftada {WEEKLY_GOAL} gün yeter. Bir gün kaçırırsan hiçbir şey sıfırlanmaz.
      </p>
    </section>
  )
}
