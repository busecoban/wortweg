import { useState } from 'react'
import { addDays } from '../logic/dates'
import { getLevels, getWordLevel } from '../logic/levels'
import type { ProgressById } from '../logic/session'
import { getStage, isHard, STAGE_NAMES } from '../logic/stages'
import { searchWords } from '../logic/search'
import type { LocalDate, Vocabulary, Word, WordProgress } from '../types'
import { SearchIcon } from './icons'
import { ScreenHeader } from './ScreenHeader'
import { WordLabel } from './WordLabel'

/** The number of words that are shown before the button for older ones. */
export const PAGE_SIZE = 30

type Filter = 'learning' | 'hard' | 'known' | 'learned'

const FILTERS: { filter: Filter; name: string; matches: (entry: WordProgress) => boolean }[] = [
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
}

/** The words that were asked before, the last seen first. */
export function WordsScreen({
  vocabulary,
  progress,
  today,
  focusHeading,
  onSettings,
}: WordsScreenProps) {
  const [filter, setFilter] = useState<Filter>('learning')
  const [query, setQuery] = useState('')
  const [pages, setPages] = useState(1)

  const seen = vocabulary.words
    .filter((word) => progress[word.id] !== undefined)
    .sort((a, b) => progress[b.id].lastSeen.localeCompare(progress[a.id].lastSeen))
  const { matches } = FILTERS.find((entry) => entry.filter === filter)!
  const isSearching = query.trim() !== ''
  const showLevel = getLevels(vocabulary).length > 1
  // The search looks at all seen words, whatever filter is chosen.
  const found = isSearching
    ? searchWords(seen, query)
    : seen.filter((word) => matches(progress[word.id]))
  const shown = found.slice(0, pages * PAGE_SIZE)
  const olderCount = Math.min(PAGE_SIZE, found.length - shown.length)

  return (
    <main>
      <ScreenHeader
        title="Kelimelerim"
        aside={`${seen.length} kelime`}
        focus={focusHeading}
        onSettings={onSettings}
      />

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
            onClick={() => {
              setFilter(entry.filter)
              setQuery('')
              setPages(1)
            }}
          >
            {entry.name} {seen.filter((word) => entry.matches(progress[word.id])).length}
          </button>
        ))}
      </div>

      {found.length === 0 && (
        <p className="route-hint">{describeEmpty(seen.length, isSearching)}</p>
      )}

      {groupByDay(shown, progress).map(([date, words]) => (
        <section key={date}>
          <h2 className="day-title">{describeDay(date, today)}</h2>
          <ul className="my-words">
            {words.map((word) => (
              <li key={word.id}>
                <div>
                  <span>
                    <WordLabel word={word} />
                    {showLevel && (
                      <small className="level-tag">{getWordLevel(word, vocabulary)}</small>
                    )}
                  </span>
                  <span>{word.tr}</span>
                </div>
                <span>{describeProgress(progress[word.id])}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {olderCount > 0 && (
        <button type="button" className="secondary-button" onClick={() => setPages(pages + 1)}>
          Daha eski {olderCount} kelimeyi göster
        </button>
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

function describeProgress({ box, learned, wrongCount }: WordProgress): string {
  const state = learned ? STAGE_NAMES.learned : `Kutu ${box}`
  return wrongCount > 0 ? `${state} · ${wrongCount} yanlış` : state
}

function describeEmpty(seenCount: number, isSearching: boolean): string {
  if (seenCount === 0) return 'Henüz kelime yok. Bugün ekranından başla.'
  return isSearching ? 'Aramaya uyan kelime yok.' : 'Bu filtrede kelime yok.'
}
