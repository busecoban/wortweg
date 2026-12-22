import type { Box, DailyState, LocalDate, Vocabulary, Word, WordProgress, WordSet } from '../types'

export const UNLOCK_BOX: Box = 3
export const UNLOCK_PERCENT = 80
/** A day that starts with more overdue reviews than this brings no new words. */
export const BACKLOG_LIMIT = 30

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

/**
 * Whether today brings no new words because reviews of earlier days piled up. Reviews that are
 * due today do not count: they are the normal work of a day.
 */
export function isNewWordsPaused(
  progress: ProgressById,
  daily: DailyState,
  today: LocalDate,
): boolean {
  const overdue = Object.values(progress).filter(
    (entry) => !entry.learned && entry.dueDate < today,
  )
  // The stored flag keeps the day without new words after the backlog was worked off.
  return getDaily(daily, today).newPaused === true || overdue.length > BACKLOG_LIMIT
}

/** The number of reviews that will be due on a day, if nothing else is answered until then. */
export function countDueReviews(progress: ProgressById, day: LocalDate): number {
  return Object.values(progress).filter((entry) => !entry.learned && entry.dueDate <= day).length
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

/** The words of the open sets that were never asked, in route order. */
export function getUnseenWords(vocabulary: Vocabulary, progress: ProgressById): Word[] {
  return getRoute(vocabulary)
    .filter((set) => isSetUnlocked(set.id, vocabulary, progress))
    .flatMap((set) => vocabulary.words.filter((word) => word.setId === set.id))
    .filter((word) => progress[word.id] === undefined)
}

/**
 * Selects the due reviews, oldest first, and the new words that are left of the daily goal.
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

  const limit = isNewWordsPaused(progress, daily, today)
    ? 0
    : Math.max(0, newPerDay - getDaily(daily, today).newIntroducedToday)

  return { reviews, newWords: getUnseenWords(vocabulary, progress).slice(0, limit) }
}
