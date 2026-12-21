import { NEW_PER_DAY_OPTIONS, type StoredData } from '../storage'
import type { Article, LocalDate } from '../types'
import { Backup } from './Backup'
import { ArticleLabel } from './WordLabel'

const ARTICLE_COLOURS: [Article, string][] = [
  ['der', 'mavi'],
  ['die', 'kırmızı'],
  ['das', 'yeşil'],
]

interface SettingsScreenProps {
  data: StoredData
  today: LocalDate
  /** Returns whether the new data was saved. */
  onChange: (data: StoredData) => boolean
}

export function SettingsScreen({ data, today, onChange }: SettingsScreenProps) {
  return (
    <main>
      <header className="screen-header">
        <h1>Ayarlar</h1>
      </header>

      <fieldset className="panel settings-panel">
        <legend className="settings-title">Günde yeni kelime</legend>
        <p className="settings-note">Tekrarlar bu sayıya dahil değil.</p>
        <div className="choices">
          {NEW_PER_DAY_OPTIONS.map((count) => (
            <label key={count} className="choice">
              <input
                type="radio"
                name="newPerDay"
                className="visually-hidden"
                checked={data.settings.newPerDay === count}
                onChange={() =>
                  onChange({ ...data, settings: { ...data.settings, newPerDay: count } })
                }
              />
              {count}
            </label>
          ))}
        </div>
      </fieldset>

      <Backup data={data} today={today} onImport={onChange} />

      <section className="panel">
        <h2 className="settings-title">Artikel renkleri</h2>
        <ul className="word-list">
          {ARTICLE_COLOURS.map(([article, colour]) => (
            <li key={article}>
              <ArticleLabel article={article} />
              <span>{colour}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
