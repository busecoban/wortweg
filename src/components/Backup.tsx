import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { exportFile } from '../exportFile'
import { parseData, serializeData, type StoredData } from '../storage'
import type { LocalDate } from '../types'

interface BackupProps {
  data: StoredData
  today: LocalDate
  /** Returns whether the imported data was saved. */
  onImport: (data: StoredData) => boolean
  /** A signed-in user's import reaches the account and the other devices. */
  isSynced?: boolean
}

/** Export of the stored data to a file, and import that asks before it replaces anything. */
export function Backup({ data, today, onImport, isSynced }: BackupProps) {
  const [imported, setImported] = useState<StoredData | null>(null)
  const [message, setMessage] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const confirmation = useRef<HTMLParagraphElement>(null)

  // The buttons are replaced, so the focus moves to the question and back to the heading.
  useEffect(() => {
    if (imported) confirmation.current?.focus()
  }, [imported])

  function closeConfirmation() {
    setImported(null)
    heading.current?.focus()
  }

  async function handleExport() {
    setMessage('')
    try {
      await exportFile(`wortweg-${today}.json`, serializeData(data))
    } catch {
      setMessage('Dosya dışa aktarılamadı.')
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return

    const newData = parseData(await readText(file), today)
    // Allows the same file to be selected again.
    input.value = ''
    setImported(newData)
    setMessage(newData ? '' : 'Bu dosya okunamadı. İlerlemen değişmedi.')
  }

  function confirmImport(newData: StoredData) {
    // The app shows its own warning if the data could not be saved.
    if (onImport(newData)) setMessage('İlerleme içe aktarıldı.')
    closeConfirmation()
  }

  return (
    <section className="panel settings-panel">
      <h2 ref={heading} className="settings-title" tabIndex={-1}>
        {isSynced ? 'Yedek' : 'İlerleme bu cihazda'}
      </h2>
      <p className="settings-note">
        {isSynced
          ? 'İlerlemen Google hesabınla eşitleniyor. Ayrıca bir kopya saklamak istersen dosya olarak dışa aktar.'
          : 'Tarayıcı verisini silersen ilerlemen de silinir. Yedek almak ya da başka bir cihaza taşımak için dosya olarak dışa aktar.'}
      </p>

      {imported ? (
        <>
          <p ref={confirmation} role="alert" tabIndex={-1}>
            Dosyada {countWords(imported)} kelimenin ilerlemesi var. Bu cihazdaki {countWords(data)}{' '}
            kelimenin ilerlemesi ve ayarlar silinip yerine dosyadakiler gelecek.
            {isSynced && ' Hesabındaki ilerleme de değişir.'}
          </p>
          <div className="button-row">
            <button type="button" className="secondary-button" onClick={closeConfirmation}>
              Vazgeç
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => confirmImport(imported)}
            >
              Değiştir
            </button>
          </div>
        </>
      ) : (
        <div className="button-row">
          <button type="button" className="secondary-button" onClick={() => void handleExport()}>
            Dışa aktar
          </button>
          <label className="secondary-button">
            <input
              type="file"
              accept=".json,application/json"
              className="visually-hidden"
              onChange={(event) => void handleFile(event)}
            />
            İçe aktar
          </label>
        </div>
      )}

      <p role="status">{message}</p>
    </section>
  )
}

function countWords(data: StoredData): number {
  return Object.keys(data.progress).length
}

/** Returns an empty text, which is not valid data, if the file cannot be read. */
async function readText(file: File): Promise<string> {
  try {
    return await file.text()
  } catch {
    return ''
  }
}
