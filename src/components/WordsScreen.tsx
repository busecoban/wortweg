import { useEffect, useRef, useState } from 'react'
import { addDays } from '../logic/dates'
import { getLevels, getWordLevel } from '../logic/levels'
import type { ProgressById } from '../logic/session'
import { getStage, isHard, STAGE_NAMES } from '../logic/stages'
import { searchWords } from '../logic/search'
import { getVerb } from '../logic/verbs'
import type { LocalDate, Vocabulary, Word, WordProgress } from '../types'
import { SearchIcon } from './icons'
import { ScreenHeader } from './ScreenHeader'
import { WordLabel } from './WordLabel'
import { VerbList } from './VerbList'
import { WordPage } from './WordPage'

/** The number of words that are shown before the button for older ones. */
export const PAGE_SIZE = 30

type Filter = 'learning' | 'hard' | 'known' | 'learned' | 'all'

/** "Hepsi" comes after these: it lists every word of the app, seen or not. */
const FILTERS: {
  filter: Exclude<Filter, 'all'>
  name: string
  matches: (entry: WordProgress) => boolean
}[] = [
  {
    filter: 'learning',
    name: STAGE_NAMES.learning,
    matches: (entry) => getStage(entry) === 'learning',
  },
  { filter: 'hard', name: 'Zorlandıklarım', matches: isHard },
  { filter: 'known', name: STAGE_NAMES.known, matches: (entry) => getStage(entry) === 'known' },
  {
    filter: 'learned',
    name: STAGE_NAMES.learned,
    matches: (entry) => getStage(entry) === 'learned',
  },
]

interface WordsScreenProps {
  vocabulary: Vocabulary
  progress: ProgressById
  today: LocalDate
  focusHeading: boolean
  onSettings: () => void
  /** Leaves for the page of a set on the route. */
  onOpenSet: (setId: string) => void
  onPractiseVerb: (wordId: string) => void
}

/**
 * The words that were asked before, the last seen first, or all words from A to Z. The search looks
 * at every word of the app.
 */
export function WordsScreen({
  vocabulary,
  progress,
  today,
  focusHeading,
  onSettings,
  onOpenSet,
  onPractiseVerb,
}: WordsScreenProps) {
  const [tab, setTab] = useState<'words' | 'verbs'>('words')
  const hasVerbs = vocabulary.words.some((word) => getVerb(word))
  // Before the first session the other filters are empty.
  const [filter, setFilter] = useState<Filter>(() =>
    vocabulary.words.some((word) => progress[word.id]) ? 'learning' : 'all',
  )
  const [query, setQuery] = useState('')
  const [pages, setPages] = useState(1)
  const [openWord, setOpenWord] = useState<Word | null>(null)
  /** The word whose page was just closed; its row gets the focus back. */
  const [closedWordId, setClosedWordId] = useState<string>()
  const closedRow = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!openWord) closedRow.current?.focus()
  }, [openWord])

  const seen = vocabulary.words
    .filter((word) => progress[word.id] !== undefined)
    .sort((a, b) => progress[b.id].lastSeen.localeCompare(progress[a.id].lastSeen))
  const isSearching = query.trim() !== ''
  const showLevel = getLevels(vocabulary).length > 1
  // The search looks at every word, whatever filter is chosen.
  const found = isSearching ? searchWords(vocabulary.words, query) : listFilter(filter)
  // Search results show the seen words first.
  const sorted = isSearching
    ? [...found].sort((a, b) => Number(!progress[a.id]) - Number(!progress[b.id]))
    : found
  const shown = sorted.slice(0, pages * PAGE_SIZE)
  const moreCount = Math.min(PAGE_SIZE, sorted.length - shown.length)

  function listFilter(wanted: Filter): Word[] {
    if (wanted === 'all') {
      return [...vocabulary.words].sort((a, b) => a.de.localeCompare(b.de, 'de'))
    }
    const { matches } = FILTERS.find((entry) => entry.filter === wanted)!
    return seen.filter((word) => matches(progress[word.id]))
  }

  function chooseFilter(wanted: Filter) {
    setFilter(wanted)
    setQuery('')
    setPages(1)
  }

  function renderRows(words: Word[]) {
    return (
      <ul className="my-words">
        {words.map((word) => (
          <li key={word.id}>
            <button
              ref={word.id === closedWordId ? closedRow : undefined}
              type="button"
              onClick={() => {
                setClosedWordId(word.id)
                setOpenWord(word)
              }}
            >
              <span className="word-text">
                <span>
                  <WordLabel word={word} showPlural={isSearching} />
                  {showLevel && (
                    <small className="level-tag">{getWordLevel(word, vocabulary)}</small>
                  )}
                </span>
                <span>{word.tr}</span>
              </span>
              <span>{describeProgress(progress[word.id])}</span>
            </button>
          </li>
        ))}
      </ul>
    )
  }

  if (openWord) {
    return (
      <WordPage
        word={openWord}
        set={vocabulary.sets.find((set) => set.id === openWord.setId)!}
        entry={progress[openWord.id]}
        onOpenSet={onOpenSet}
        onPractiseVerb={onPractiseVerb}
        onClose={() => setOpenWord(null)}
      />
    )
  }

  return (
    <main>
      <ScreenHeader
        title="Kelimelerim"
        aside={`${seen.length} kelime`}
        focus={focusHeading}
        onSettings={onSettings}
      />

      {hasVerbs && (
        <div className="tabs" role="group" aria-label="Liste">
          <button type="button" aria-pressed={tab === 'words'} onClick={() => setTab('words')}>
            Kelimeler
          </button>
          <button type="button" aria-pressed={tab === 'verbs'} onClick={() => setTab('verbs')}>
            Fiiller
          </button>
        </div>
      )}

      {tab === 'verbs' ? (
        <VerbList
          vocabulary={vocabulary}
          progress={progress}
          focusedId={closedWordId}
          focusRef={closedRow}
          onOpen={(word) => {
            setClosedWordId(word.id)
            setOpenWord(word)
          }}
        />
      ) : (
        <>
      <label className="search">
        <SearchIcon />
        <input
          type="search"
          aria-label="Bütün kelimelerde ara"
          placeholder="Bütün kelimelerde ara"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPages(1)
          }}
        />
      </label>

      <div className="filters" role="group" aria-label="Filtre">
        {FILTERS.map((entry) => (
          <button
            key={entry.filter}
            type="button"
            aria-pressed={!isSearching && entry.filter === filter}
            onClick={() => chooseFilter(entry.filter)}
          >
            {entry.name} {seen.filter((word) => entry.matches(progress[word.id])).length}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={!isSearching && filter === 'all'}
          onClick={() => chooseFilter('all')}
        >
          Hepsi {vocabulary.words.length}
        </button>
      </div>

      {found.length === 0 && (
        <p className="route-hint">{describeEmpty(seen.length, isSearching)}</p>
      )}

      {isSearching ? (
        <>
          {found.length > 0 && (
            <p className="route-hint" role="status">
              {found.length} sonuç · uygulamadaki bütün kelimelerde
            </p>
          )}
          {[
            ['Gördüklerin', shown.filter((word) => progress[word.id])],
            ['Henüz görmediklerin', shown.filter((word) => !progress[word.id])],
          ].map(
            ([title, words]) =>
              words.length > 0 && (
                <section key={title as string}>
                  <h2 className="day-title">{title as string}</h2>
                  {renderRows(words as Word[])}
                </section>
              ),
          )}
        </>
      ) : filter === 'all' ? (
        renderRows(shown)
      ) : (
        groupByDay(shown, progress).map(([date, words]) => (
          <section key={date}>
            <h2 className="day-title">{describeDay(date, today)}</h2>
            {renderRows(words)}
          </section>
        ))
      )}

      {moreCount > 0 && (
        <button type="button" className="secondary-button" onClick={() => setPages(pages + 1)}>
          {isSearching
            ? `${moreCount} sonuç daha göster`
            : filter === 'all'
              ? `${moreCount} kelime daha göster`
              : `Daha eski ${moreCount} kelimeyi göster`}
        </button>
      )}
        </>
      )}
    </main>
  )
}

/** Keeps the order of the words. */
function groupByDay(words: Word[], progress: ProgressById): [LocalDate, Word[]][] {
  const days = new Map<LocalDate, Word[]>()
  for (const word of words) {
    const date = progress[word.id].lastSeen
    days.set(date, [...(days.get(date) ?? []), word])
  }
  return [...days]
}

function describeDay(date: LocalDate, today: LocalDate): string {
  if (date === today) return 'Bugün'
  if (date === addDays(today, -1)) return 'Dün'
  return new Date(`${date}T12:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
}

function describeProgress(entry: WordProgress | undefined): string {
  if (!entry) return 'görmedin'
  const { box, learned, wrongCount } = entry
  const state = learned ? STAGE_NAMES.learned : `Kutu ${box}`
  return wrongCount > 0 ? `${state} · ${wrongCount} yanlış` : state
}

function describeEmpty(seenCount: number, isSearching: boolean): string {
  if (isSearching) return 'Uygulamada yok.'
  return seenCount === 0 ? 'Henüz kelime yok. Bugün ekranından başla.' : 'Bu filtrede kelime yok.'
}
