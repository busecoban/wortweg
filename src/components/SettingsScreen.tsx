import { useEffect, useRef, useState } from 'react'
import { LEVELS } from '../logic/levels'
import { NEW_PER_DAY_OPTIONS, type StoredData } from '../storage'
import type { Account, AccountState } from '../sync/account'
import type { Article, LocalDate } from '../types'
import { AccountPanel, DeleteAccount } from './AccountPanel'
import { Backup } from './Backup'
import { HowItWorks } from './HowItWorks'
import { BackIcon } from './icons'
import { Privacy } from './Privacy'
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
  /** Starts the placement test. */
  onTest: () => void
  /** `null` while the app offers no sign-in. */
  account: Account | null
  accountState: AccountState | null
}

type Page = 'help' | 'privacy' | 'delete'

export function SettingsScreen({
  data,
  today,
  onChange,
  onReset,
  onClose,
  onTest,
  account,
  accountState,
}: SettingsScreenProps) {
  const [page, setPage] = useState<Page | null>(null)
  const helpButton = useRef<HTMLButtonElement>(null)
  const privacyButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const lastPage = useRef<Page | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  // The button that opened the settings is gone.
  useEffect(() => heading.current?.focus(), [])

  // The button that opened a page gets the focus back.
  useEffect(() => {
    if (!page && lastPage.current) {
      const buttons = { help: helpButton, privacy: privacyButton, delete: deleteButton }
      // After the account was deleted its button is gone.
      const button = buttons[lastPage.current].current
      if (button) button.focus()
      else heading.current?.focus()
    }
    lastPage.current = page
  }, [page])

  const isSynced = accountState?.email !== undefined
  const closePage = () => setPage(null)
  if (page === 'help') return <HowItWorks onClose={closePage} />
  if (page === 'privacy') return <Privacy onClose={closePage} />
  if (page === 'delete' && account) {
    return (
      <DeleteAccount
        onDelete={() => {
          void account.deleteAccount()
          closePage()
        }}
        onClose={closePage}
      />
    )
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

      {account && accountState && (
        <AccountPanel
          account={account}
          state={accountState}
          deleteButton={deleteButton}
          onDelete={() => setPage('delete')}
        />
      )}

      <fieldset className="panel settings-panel">
        <legend className="settings-title">Yeni kelimelerin seviyesi</legend>
        <p className="settings-note">Gördüğün kelimelerin tekrarı her iki seviyede de sürer.</p>
        <div className="choices">
          {LEVELS.map((level) => (
            <label key={level} className="choice">
              <input
                type="radio"
                name="newWordsLevel"
                className="visually-hidden"
                checked={(data.settings.newWordsLevel ?? LEVELS[0]) === level}
                onChange={() =>
                  onChange({
                    ...data,
                    settings: {
                      ...data.settings,
                      newWordsLevel: level,
                      newWordsStartSet: undefined,
                    },
                  })
                }
              />
              {level}
            </label>
          ))}
        </div>
        <button type="button" className="secondary-button" onClick={onTest}>
          Seviye testi
        </button>
      </fieldset>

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

      {/* A signed-in user's progress is kept in the account too. */}
      {!isSynced && <Backup data={data} today={today} onImport={onChange} />}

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

      <ResetProgress onReset={onReset} isSynced={isSynced} />

      <section className="panel settings-panel">
        <h2 className="settings-title">Yardım</h2>
        <button
          ref={helpButton}
          type="button"
          className="secondary-button"
          onClick={() => setPage('help')}
        >
          Nasıl çalışır?
        </button>
        {account && (
          <button
            ref={privacyButton}
            type="button"
            className="secondary-button"
            onClick={() => setPage('privacy')}
          >
            Gizlilik
          </button>
        )}
      </section>
    </main>
  )
}
