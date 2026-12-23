import { useEffect, useRef } from 'react'

/** Shown once, when every A1–A2 word was asked. */
export function LevelDone({ onClose }: { onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <main>
      <div className="home-done">
        <h1 ref={heading} className="home-done-title" tabIndex={-1}>
          A1–A2 bitti ✓
        </h1>
        <p className="home-note">
          A1–A2 kelimelerinin hepsini gördün. Yeni kelimeler artık B1’den gelecek; tekrarlar aynen
          devam eder.
        </p>
      </div>
      <button type="button" className="primary-button push-down" onClick={onClose}>
        Devam
      </button>
    </main>
  )
}
