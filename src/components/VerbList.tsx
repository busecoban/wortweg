import { useState, type Ref } from 'react'
import { getWordLevel } from '../logic/levels'
import { searchWords } from '../logic/search'
import type { ProgressById } from '../logic/session'
import { describeVerb, getVerb, isSeparable } from '../logic/verbs'
import type { Vocabulary, Word } from '../types'
import { SearchIcon } from './icons'

const PAGE_SIZE = 30

type Filter = 'seen' | 'irregular' | 'separable' | 'all'

const FILTERS: [Filter, string][] = [
  ['seen', 'Gördüklerim'],
  ['irregular', 'Düzensiz'],
  ['separable', 'Ayrılan'],
  ['all', 'Hepsi'],
]

interface VerbListProps {
  vocabulary: Vocabulary
  progress: ProgressById
  /** The row that gets the focus back after its page was closed. */
  focusedId?: string
  focusRef: Ref<HTMLButtonElement>
  onOpen: (word: Word) => void
}

/** The verbs to look up. All but "Gördüklerim" also list A1–A2 verbs that were not asked yet. */
export function VerbList({ vocabulary, progress, focusedId, focusRef, onOpen }: VerbListProps) {
  const [filter, setFilter] = useState<Filter>(() =>
    vocabulary.words.some((word) => getVerb(word) && progress[word.id]) ? 'seen' : 'all',
  )
  const [query, setQuery] = useState('')
  const [pages, setPages] = useState(1)

  const verbs = vocabulary.words.filter((word) => getVerb(word))
  const listed = verbs.filter((word) => getWordLevel(word, vocabulary) === 'A1–A2')
  const matches = (entry: Filter) => {
    if (entry === 'seen') return verbs.filter((word) => progress[word.id])
    if (entry === 'irregular') return listed.filter((word) => getVerb(word)!.irregular)
    if (entry === 'separable') return listed.filter((word) => isSeparable(getVerb(word)!))
    return listed
  }
  const isSearching = query.trim() !== ''
  // The search looks at every verb, whatever filter is chosen.
  const found = isSearching
    ? searchWords(verbs, query)
    : [...matches(filter)].sort((a, b) => a.de.localeCompare(b.de, 'de'))
  const shown = found.slice(0, pages * PAGE_SIZE)

  return (
    <>
      <label className="search">
        <SearchIcon />
        <input
          type="search"
          aria-label="Fiillerde ara"
          placeholder="Fiillerde ara"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPages(1)
          }}
        />
      </label>

      <div className="filters" role="group" aria-label="Filtre">
        {FILTERS.map(([entry, name]) => (
          <button
            key={entry}
            type="button"
            aria-pressed={!isSearching && entry === filter}
            onClick={() => {
              setFilter(entry)
              setQuery('')
              setPages(1)
            }}
          >
            {name} {matches(entry).length}
          </button>
        ))}
      </div>

      {found.length === 0 && (
        <p className="route-hint">{isSearching ? 'Uygulamada yok.' : 'Bu filtrede fiil yok.'}</p>
      )}

      <ul className="my-words">
        {shown.map((word) => (
          <li key={word.id}>
            <button
              ref={word.id === focusedId ? focusRef : undefined}
              type="button"
              onClick={() => onOpen(word)}
            >
              <span className="word-text">
                <span lang="de">{word.de}</span>
                <span lang="de">{describeVerb(getVerb(word)!, word.de).replace(/^[^·]*· /, '')}</span>
                <span>{word.tr}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {shown.length < found.length && (
        <button type="button" className="secondary-button" onClick={() => setPages(pages + 1)}>
          Daha fazla göster
        </button>
      )}
    </>
  )
}
