import { useEffect, useRef, type Ref } from 'react'
import type { Account, AccountState } from '../sync/account'

interface AccountPanelProps {
  account: Account
  state: AccountState
  deleteButton: Ref<HTMLButtonElement>
  onDelete: () => void
}

/** The "Hesap" group of the settings. */
export function AccountPanel({ account, state, deleteButton, onDelete }: AccountPanelProps) {
  return (
    <section className="panel settings-panel">
      <h2 className="settings-title">Hesap</h2>
      {state.email === undefined ? (
        <>
          <p className="settings-note">
            İlerlemeni cihazlar arasında taşı. İsteğe bağlı: giriş yapmazsan hiçbir veri
            cihazından çıkmaz.
          </p>
          <button
            type="button"
            className="primary-button"
            disabled={state.status === 'busy'}
            onClick={() => void account.signIn()}
          >
            {state.status === 'busy' ? 'Giriş yapılıyor…' : 'Google ile giriş yap'}
          </button>
          <p role="status">
            {state.status === 'error' && 'Giriş yapılamadı. Bağlantını kontrol edip tekrar dene.'}
          </p>
        </>
      ) : (
        <>
          <p>
            Google hesabı
            <span className="settings-note account-line">{state.email}</span>
          </p>
          <p role="status">
            {STATUS[state.status === 'synced' || state.status === 'error' ? state.status : 'waiting']}
            <span className="settings-note account-line">
              {state.syncedAt ? `Son eşitleme: ${formatTime(state.syncedAt)}` : 'Henüz eşitlenmedi'}
            </span>
          </p>
          <button type="button" className="secondary-button" onClick={() => void account.signOut()}>
            Çıkış yap
          </button>
          {state.deleteFailed && (
            <p role="alert">Hesap silinmedi. Bağlantını kontrol edip tekrar dene.</p>
          )}
          <p className="settings-note">Çıkış yapınca ilerleme bu cihazda kalır.</p>
          <button ref={deleteButton} type="button" className="secondary-button" onClick={onDelete}>
            Hesabı sil
          </button>
        </>
      )}
    </section>
  )
}

const STATUS = {
  synced: 'Eşitlendi',
  waiting: 'Eşitleme bekliyor',
  error: 'Eşitlenemedi',
}

function formatTime(time: number): string {
  return new Date(time).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Asks before the account and its stored progress are deleted. */
export function DeleteAccount({ onDelete, onClose }: { onDelete: () => void; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <main>
      <header className="screen-header">
        <h1 ref={heading} tabIndex={-1}>
          Hesabı sil?
        </h1>
      </header>
      <p>
        Google hesabınla saklanan ilerleme ve ayarlar silinir. Bu cihazdaki ilerleme kalır, hesap
        olmadan devam edersin.
      </p>
      <p className="settings-note">Google senden bir kez daha giriş yapmanı isteyebilir.</p>
      <button type="button" className="primary-button push-down" onClick={onDelete}>
        Hesabı sil
      </button>
      <button type="button" className="secondary-button" onClick={onClose}>
        Vazgeç
      </button>
    </main>
  )
}
