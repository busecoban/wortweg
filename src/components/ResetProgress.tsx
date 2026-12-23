import { useEffect, useRef, useState } from 'react'

/** Deletes all stored data, after a confirmation. */
interface ResetProgressProps {
  onReset: () => void
  /** A signed-in user's reset reaches the account and the other devices. */
  isSynced?: boolean
}

export function ResetProgress({ onReset, isSynced }: ResetProgressProps) {
  const [isAsking, setIsAsking] = useState(false)
  const wasAsking = useRef(false)
  const button = useRef<HTMLButtonElement>(null)
  const question = useRef<HTMLParagraphElement>(null)

  // The buttons are replaced, so the focus moves to the question and back.
  useEffect(() => {
    if (isAsking) question.current?.focus()
    else if (wasAsking.current) button.current?.focus()
    wasAsking.current = isAsking
  }, [isAsking])

  return (
    <section className="panel settings-panel">
      <h2 className="settings-title">Baştan başla</h2>
      {isAsking ? (
        <>
          <p ref={question} role="alert" tabIndex={-1}>
            Bütün ilerlemen ve ayarların silinecek. Bu geri alınamaz; saklamak istersen önce{' '}
            {isSynced ? 'çıkış yapıp ' : ''}dışa aktar.
            {isSynced && ' Hesabındaki ve diğer cihazlarındaki ilerleme de silinir.'}
          </p>
          <div className="button-row">
            <button type="button" className="secondary-button" onClick={() => setIsAsking(false)}>
              Vazgeç
            </button>
            <button type="button" className="primary-button" onClick={onReset}>
              Sil
            </button>
          </div>
        </>
      ) : (
        <button
          ref={button}
          type="button"
          className="secondary-button"
          onClick={() => setIsAsking(true)}
        >
          İlerlemeyi sıfırla
        </button>
      )}
    </section>
  )
}
