import { useEffect, useRef } from 'react'
import { STAGE_NAMES } from '../logic/stages'
import type { Word, WordProgress, WordSet } from '../types'
import { BackIcon } from './icons'
import { WordLabel } from './WordLabel'

interface WordPageProps {
  word: Word
  set: WordSet
  /** Missing for a word that was not asked yet. */
  entry?: WordProgress
  onOpenSet: (setId: string) => void
  onClose: () => void
}

/** Everything about one word. Looking a word up changes nothing. */
export function WordPage({ word, set, entry, onOpenSet, onClose }: WordPageProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <main>
      <header className="screen-header">
        <button type="button" className="icon-button" aria-label="Geri" onClick={onClose}>
          <BackIcon />
        </button>
      </header>

      <div className="word-head">
        <h1 ref={heading} className="prompt-word prompt-word-long" tabIndex={-1}>
          <WordLabel word={word} />
        </h1>
        {word.plural && <p lang="de">die {word.plural}</p>}
        <p className="word-meaning">{word.tr}</p>
      </div>

      <section className="panel">
        <p lang="de">{word.sentence.replace('___', word.de)}</p>
        <p className="settings-note">{word.sentenceTr}</p>
      </section>

      <section className="panel">
        <p className="settings-title">{describe(entry)}</p>
        <p className="settings-note">
          {set.titleTr} setinde · Rota’da {set.order}. set
        </p>
      </section>

      {!entry && <p className="home-hint">Bakmak ilerlemeni değiştirmez.</p>}
      <button type="button" className="secondary-button push-down" onClick={() => onOpenSet(set.id)}>
        Seti aç
      </button>
    </main>
  )
}

function describe(entry: WordProgress | undefined): string {
  if (!entry) return 'Henüz görmedin'
  return entry.learned ? STAGE_NAMES.learned : `Kutu ${entry.box}`
}
