import { useEffect, useRef, useState } from 'react'

/** Deletes all stored data, after a confirmation. */
export function ResetProgress({ onReset }: { onReset: () => void }) {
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
            Bütün ilerlemen ve ayarların silinecek. Bu geri alınamaz; saklamak istersen önce dışa
            aktar.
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
