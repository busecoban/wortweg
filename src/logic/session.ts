import type { Box, DailyState, LocalDate, Vocabulary, Word, WordProgress, WordSet } from '../types'

const UNLOCK_BOX: Box = 3
export const UNLOCK_PERCENT = 80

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

/** Allows as many new words as the daily goal once more today, whatever was asked so far. */
export function allowMoreNewWords(daily: DailyState, today: LocalDate): DailyState {
  const current = getDaily(daily, today)
  // The limit is `newPerDay + extraNewToday - newIntroducedToday`, so this opens one more daily goal.
  return { ...current, extraNewToday: current.newIntroducedToday }
}

/** The sets in the order in which they open. */
export function getRoute({ sets }: Vocabulary): WordSet[] {
  return [...sets].sort((a, b) => a.order - b.order)
}

export interface SetProgress {
  total: number
  /** Words that were asked at least once. */
  seen: number
  /** Words that have reached the box that counts towards opening the next set. */
  advanced: number
  /** Advanced words needed to open the next set. */
  needed: number
}

export function getSetProgress(
  setId: string,
  { words }: Vocabulary,
  progress: ProgressById,
): SetProgress {
  const setWords = words.filter((word) => word.setId === setId)
  return {
    total: setWords.length,
    seen: setWords.filter((word) => progress[word.id] !== undefined).length,
    advanced: setWords.filter((word) => progress[word.id]?.box >= UNLOCK_BOX).length,
    needed: Math.ceil((setWords.length * UNLOCK_PERCENT) / 100),
  }
}

/** The first set is always open; the others open when most of the previous set has reached box 3. */
export function isSetUnlocked(
  setId: string,
  vocabulary: Vocabulary,
  progress: ProgressById,
): boolean {
  const route = getRoute(vocabulary)
  const position = route.findIndex((set) => set.id === setId)
  if (position <= 0) return position === 0

  const previous = getSetProgress(route[position - 1].id, vocabulary, progress)
  return previous.advanced >= previous.needed
}

export type SetState = 'finished' | 'open' | 'locked'

/** A set is finished when all its words have reached box 3, not only those needed for the next set. */
export function getSetState(
  setId: string,
  vocabulary: Vocabulary,
  progress: ProgressById,
): SetState {
  if (!isSetUnlocked(setId, vocabulary, progress)) return 'locked'

  const { advanced, total } = getSetProgress(setId, vocabulary, progress)
  return advanced === total ? 'finished' : 'open'
}

/**
 * Selects the due reviews, oldest first, and the new words up to the daily limit,
 * which is the daily goal and the extra words the user asked for.
 *
 * Answers change the result: reviews can unlock a set with more new words. Call this
 * again after every answer instead of working through a fixed list.
 */
export function pickSession({
  vocabulary,
  progress,
  daily,
  newPerDay,
  today,
}: SessionInput): Session {
  const { words } = vocabulary

  const reviews = words
    .filter((word) => {
      const entry = progress[word.id]
      return entry !== undefined && !entry.learned && entry.dueDate <= today
    })
    .sort((a, b) => progress[a.id].dueDate.localeCompare(progress[b.id].dueDate))

  const { newIntroducedToday, extraNewToday = 0 } = getDaily(daily, today)
  const newWords = getRoute(vocabulary)
    .filter((set) => isSetUnlocked(set.id, vocabulary, progress))
    .flatMap((set) => words.filter((word) => word.setId === set.id))
    .filter((word) => progress[word.id] === undefined)
    .slice(0, Math.max(0, newPerDay + extraNewToday - newIntroducedToday))

  return { reviews, newWords }
}
