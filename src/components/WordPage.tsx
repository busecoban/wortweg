import { useEffect, useRef } from 'react'
import { STAGE_NAMES } from '../logic/stages'
import { describeVerb, getVerb, isSeparable } from '../logic/verbs'
import type { Word, WordProgress, WordSet } from '../types'
import { BackIcon } from './icons'
import { VerbTable } from './VerbTable'
import { WordLabel } from './WordLabel'

interface WordPageProps {
  word: Word
  set: WordSet
  /** Missing for a word that was not asked yet. */
  entry?: WordProgress
  onOpenSet: (setId: string) => void
  onClose: () => void
  /** Starts a round with the forms of this verb. */
  onPractiseVerb: (wordId: string) => void
}

/** Everything about one word. Looking a word up changes nothing. */
export function WordPage({
  word,
  set,
  entry,
  onOpenSet,
  onClose,
  onPractiseVerb,
}: WordPageProps) {
  const verb = getVerb(word)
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

      {verb && (
        <>
          <p className="verb-tags">
            {verb.irregular && <span>düzensiz</span>}
            {isSeparable(verb) && <span>ayrılan</span>}
            {verb.aux === 'sein' && <span>Perfekt: sein</span>}
          </p>
          <p className="verb-parts" lang="de">
            {describeVerb(verb, word.de)}
          </p>
          <h2 className="practice-heading">Çekim</h2>
          <VerbTable verb={verb} infinitive={word.de} />
        </>
      )}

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
      {verb && (
        <button type="button" className="primary-button" onClick={() => onPractiseVerb(word.id)}>
          Bu fiilin çekimini pratik et
        </button>
      )}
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
