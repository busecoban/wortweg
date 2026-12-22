import { useEffect, useRef, useState } from 'react'
import { NEW_PER_DAY_OPTIONS, type StoredData } from '../storage'
import type { Article, LocalDate } from '../types'
import { Backup } from './Backup'
import { HowItWorks } from './HowItWorks'
import { BackIcon } from './icons'
import { ResetProgress } from './ResetProgress'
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
  onReset: () => void
  onClose: () => void
}

export function SettingsScreen({ data, today, onChange, onReset, onClose }: SettingsScreenProps) {
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const helpButton = useRef<HTMLButtonElement>(null)
  const wasHelpOpen = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)

  // The button that opened the settings is gone.
  useEffect(() => heading.current?.focus(), [])

  // The button that opened the help page gets the focus back.
  useEffect(() => {
    if (!isHelpOpen && wasHelpOpen.current) helpButton.current?.focus()
    wasHelpOpen.current = isHelpOpen
  }, [isHelpOpen])

  if (isHelpOpen) {
    return <HowItWorks onClose={() => setIsHelpOpen(false)} />
  }

  return (
    <main>
      <header className="screen-header screen-header-back">
        <button type="button" className="icon-button" aria-label="Geri" onClick={onClose}>
          <BackIcon />
        </button>
        <h1 ref={heading} tabIndex={-1}>
          Ayarlar
        </h1>
      </header>

      <button
        ref={helpButton}
        type="button"
        className="secondary-button"
        onClick={() => setIsHelpOpen(true)}
      >
        Nasıl çalışır?
      </button>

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

      <section className="panel">
        <label className="switch-row">
          <span>
            <span className="settings-title">Kelimeyi sesli oku</span>
            <span className="settings-note">Telefonun Almanca sesiyle; ses yoksa okunmaz</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={data.settings.readAloud ?? false}
            onChange={(event) =>
              onChange({
                ...data,
                settings: { ...data.settings, readAloud: event.target.checked },
              })
            }
          />
        </label>
      </section>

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

      <ResetProgress onReset={onReset} />
    </main>
  )
}
