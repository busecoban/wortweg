import { useEffect, useRef, useState } from 'react'
import { describeVerb, getVerb } from '../logic/verbs'
import type { Word } from '../types'
import { VerbTable } from './VerbTable'

/** The short line of a verb, which opens its table. Shows nothing for other words. */
export function VerbLine({ word }: { word: Word }) {
  const [isOpen, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const wasOpen = useRef(false)
  const verb = getVerb(word)

  useEffect(() => {
    if (isOpen) heading.current?.focus()
    else if (wasOpen.current) opener.current?.focus()
    wasOpen.current = isOpen
  }, [isOpen])

  if (!verb) return null

  return (
    <>
      <button
        ref={opener}
        type="button"
        className="verb-line"
        lang="de"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {describeVerb(verb, word.de)}
      </button>
      {isOpen && (
        <div
          className="sheet-backdrop"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false)
          }}
        >
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
            <div className="sheet-head">
              <h2 id="sheet-title" ref={heading} lang="de" tabIndex={-1}>
                {word.de}
              </h2>
              <span>{word.tr}</span>
            </div>
            <VerbTable verb={verb} infinitive={word.de} />
            <button type="button" className="primary-button" onClick={() => setOpen(false)}>
              Kapat
            </button>
          </div>
        </div>
      )}
    </>
  )
}
