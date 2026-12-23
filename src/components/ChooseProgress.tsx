import { useEffect, useRef, useState } from 'react'
import type { AccountState, Summary } from '../sync/account'
import type { LocalDate } from '../types'

interface ChooseProgressProps {
  choice: NonNullable<AccountState['choice']>
  today: LocalDate
  onChoose: (which: 'device' | 'account') => void
  onCancel: () => void
}

/** The device and the account have different progress; the two are not merged. */
export function ChooseProgress({ choice, today, onChoose, onCancel }: ChooseProgressProps) {
  const [which, setWhich] = useState<'device' | 'account'>('device')
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  const options = [
    { value: 'device', name: 'Bu cihaz', summary: choice.device },
    { value: 'account', name: 'Hesabın', summary: choice.account },
  ] as const

  return (
    <main>
      <header className="screen-header">
        <h1 ref={heading} tabIndex={-1}>
          Hangi ilerleme kalsın?
        </h1>
      </header>
      <p>
        {choice.atSignIn
          ? 'Hem bu cihazda hem hesabında ilerleme var.'
          : 'İlerleme hem bu cihazda hem başka bir cihazda değişmiş.'}{' '}
        İkisi birleştirilmez.
      </p>

      <fieldset className="progress-options">
        <legend className="visually-hidden">Kalacak ilerleme</legend>
        {options.map(({ value, name, summary }) => (
          <label key={value} className="panel progress-option">
            <input
              type="radio"
              name="progress"
              checked={which === value}
              onChange={() => setWhich(value)}
            />
            <span>
              <span className="settings-title">{name}</span>
              <span>{summary.words} kelime öğreniliyor</span>
              <span className="settings-note">Son çalışma: {formatLast(summary, today)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <p className="settings-note">
        Seçmediğin ilerleme silinir. Emin değilsen önce {choice.atSignIn ? 'vazgeç' : 'çıkış yap'} ve
        Ayarlar’dan yedek al.
      </p>
      <button type="button" className="primary-button push-down" onClick={() => onChoose(which)}>
        {which === 'device' ? 'Bu cihazdakini kullan' : 'Hesabındakini kullan'}
      </button>
      <button type="button" className="secondary-button" onClick={onCancel}>
        {choice.atSignIn ? 'Vazgeç, giriş yapma' : 'Çıkış yap, bu cihazdakiyle devam et'}
      </button>
    </main>
  )
}

function formatLast({ lastStudied }: Summary, today: LocalDate): string {
  if (!lastStudied) return 'henüz yok'
  if (lastStudied === today) return 'bugün'
  return new Date(`${lastStudied}T00:00`).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
  })
}
