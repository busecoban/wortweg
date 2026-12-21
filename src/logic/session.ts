import type { Box, DailyState, LocalDate, Vocabulary, Word, WordProgress } from '../types'

const UNLOCK_BOX: Box = 3
const UNLOCK_SHARE = 0.8

/** Progress by word id. Words that were never asked have no entry. */
export type ProgressById = Record<string, WordProgress>

export interface SessionInput {
  vocabulary: Vocabulary
  progress: ProgressById
  daily: DailyState
  newPerDay: number
  today: LocalDate
}

export interface Session {
  reviews: Word[]
  newWords: Word[]
}

/** The counter of today; it starts again when the local date changes. */
export function getDaily(daily: DailyState, today: LocalDate): DailyState {
  return daily.date === today ? daily : { date: today, newIntroducedToday: 0 }
}

/** The first set is always open; the others open when most of the previous set has reached box 3. */
export function isSetUnlocked(
  setId: string,
  { sets, words }: Vocabulary,
  progress: ProgressById,
): boolean {
  const route = [...sets].sort((a, b) => a.order - b.order)
  const position = route.findIndex((set) => set.id === setId)
  if (position <= 0) return position === 0

  const previousWords = words.filter((word) => word.setId === route[position - 1].id)
  const advancedWords = previousWords.filter((word) => progress[word.id]?.box >= UNLOCK_BOX)
  return advancedWords.length / previousWords.length >= UNLOCK_SHARE
}

/**
 * Selects the due reviews, oldest first, and the new words up to the daily limit.
 *
 * Reviews can unlock a set, so call this again after the reviews and use the new
 * words of that second result.
 */
export function pickSession({
  vocabulary,
  progress,
  daily,
  newPerDay,
  today,
}: SessionInput): Session {
  const { sets, words } = vocabulary

  const reviews = words
    .filter((word) => {
      const entry = progress[word.id]
      return entry !== undefined && !entry.learned && entry.dueDate <= today
    })
    .sort((a, b) => progress[a.id].dueDate.localeCompare(progress[b.id].dueDate))

  const { newIntroducedToday } = getDaily(daily, today)
  const newWords = [...sets]
    .sort((a, b) => a.order - b.order)
    .filter((set) => isSetUnlocked(set.id, vocabulary, progress))
    .flatMap((set) => words.filter((word) => word.setId === set.id))
    .filter((word) => progress[word.id] === undefined)
    .slice(0, Math.max(0, newPerDay - newIntroducedToday))

  return { reviews, newWords }
}
