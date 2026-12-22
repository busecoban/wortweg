import { useEffect, useRef } from 'react'
import { UNLOCK_BOX, type ProgressById } from '../logic/session'
import type { Word, WordProgress } from '../types'
import { WordLabel } from './WordLabel'

interface WordListProps {
  title: string
  words: Word[]
  progress: ProgressById
  onClose: () => void
}

/** The same names as on the help page, in the order in which they are listed. */
const GROUPS = ['Öğreniliyor', 'İyi bilinen', 'Öğrenildi', 'Yeni'] as const

/** Words grouped by how well they are known. */
export function WordList({ title, words, progress, onClose }: WordListProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  // Moves the focus, and the scroll position, to the top of the list.
  useEffect(() => heading.current?.focus(), [])

  return (
    <main>
      <header className="screen-header">
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
      </header>

      <button type="button" className="secondary-button word-list-back" onClick={onClose}>
        Rotaya dön
      </button>

      {GROUPS.map((group) => {
        const groupWords = words.filter((word) => getGroup(progress[word.id]) === group)
        if (groupWords.length === 0) return null
        return (
          <section key={group} className="panel">
            <h2 className="word-list-title">
              {group} · {groupWords.length} kelime
            </h2>
            <ul className="word-list">
              {groupWords.map((word) => (
                <li key={word.id}>
                  <WordLabel word={word} />
                  <span>{word.tr}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </main>
  )
}

function getGroup(entry: WordProgress | undefined): (typeof GROUPS)[number] {
  if (!entry) return 'Yeni'
  if (entry.learned) return 'Öğrenildi'
  return entry.box >= UNLOCK_BOX ? 'İyi bilinen' : 'Öğreniliyor'
}
