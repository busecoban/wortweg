import type { Box, DailyState, Level, LocalDate, Vocabulary, Word, WordProgress, WordSet } from '../types'
import { firstDayTypes, getOpenTypes } from './scheduler'

/** From this box on, the app says that a word is known well. */
export const KNOWN_BOX: Box = 3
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
  /** The level new words come from first; the route's order if missing. */
  newWordsLevel?: Level
  newWordsStartSet?: string
}

export interface Session {
  reviews: Word[]
  newWords: Word[]
  /** New words of today that are still to be asked with other question types. */
  followUps: Word[]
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

/** The sets in route order. */
export function getRoute({ sets }: Vocabulary): WordSet[] {
  return [...sets].sort((a, b) => a.order - b.order)
}

export interface SetProgress {
  total: number
  /** Words that were asked at least once. */
  seen: number
  /** Words that are known well. */
  advanced: number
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
    advanced: setWords.filter((word) => progress[word.id]?.box >= KNOWN_BOX).length,
  }
}

export type SetState = 'finished' | 'started' | 'new'

/** A set is finished when all its words are known well. */
export function getSetState(
  setId: string,
  vocabulary: Vocabulary,
  progress: ProgressById,
): SetState {
  const { advanced, seen, total } = getSetProgress(setId, vocabulary, progress)
  if (advanced === total) return 'finished'
  return seen > 0 ? 'started' : 'new'
}

/**
 * The sets in the order new words come from them: those of the chosen level first, beginning
 * with the start set; the earlier sets of the level follow its last one.
 */
export function getNewWordRoute(
  vocabulary: Vocabulary,
  level?: Level,
  startSet?: string,
): WordSet[] {
  const route = getRoute(vocabulary)
  if (!level) return route
  const chosen = route.filter((set) => set.level === level)
  const start = Math.max(
    0,
    chosen.findIndex((set) => set.id === startSet),
  )
  return [
    ...chosen.slice(start),
    ...chosen.slice(0, start),
    ...route.filter((set) => set.level !== level),
  ]
}

/** The words that were never asked, in the order they are introduced. */
export function getUnseenWords(
  vocabulary: Vocabulary,
  progress: ProgressById,
  level?: Level,
  startSet?: string,
): Word[] {
  return getNewWordRoute(vocabulary, level, startSet)
    .flatMap((set) => vocabulary.words.filter((word) => word.setId === set.id))
    .filter((word) => progress[word.id] === undefined)
}

/**
 * The words whose first day is not finished, those with the most open question types first, so
 * that a word does not get two questions in a row.
 */
export function getFollowUps(words: Word[], progress: ProgressById, today: LocalDate): Word[] {
  const openCount = (word: Word) => {
    const entry = progress[word.id]
    return entry ? getOpenTypes(entry, today).length : 0
  }
  return words.filter((word) => openCount(word) > 0).sort((a, b) => openCount(b) - openCount(a))
}

/** The number of questions that are left if all of them are answered correctly. */
export function countQuestions(words: Word[], progress: ProgressById, today: LocalDate): number {
  return words.reduce((count, word) => {
    const entry = progress[word.id]
    if (!entry) return count + 1 + firstDayTypes(word.pos).length
    return count + (getOpenTypes(entry, today).length || 1)
  }, 0)
}

/**
 * Selects the due reviews, oldest first, and the new words that are left of the daily goal.
 *
 * Answers change the result. Call this again after every answer instead of working through
 * a fixed list.
 */
export function pickSession({
  vocabulary,
  progress,
  daily,
  newPerDay,
  today,
  newWordsLevel,
  newWordsStartSet,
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

  const followUps = getFollowUps(words, progress, today).filter(
    (word) => !progress[word.id].firstDay?.extra,
  )

  return { reviews, newWords: getUnseenWords(vocabulary, progress, newWordsLevel ?? 'A1–A2', newWordsStartSet).slice(
    0,
    limit,
  ), followUps }
}

/** The cards that are left for the daily task. */
export function countOpenCards(input: SessionInput): number {
  const { reviews, newWords, followUps } = pickSession(input)
  return countQuestions([...reviews, ...newWords, ...followUps], input.progress, input.today)
}
