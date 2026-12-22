import type { StoredData } from '../storage'
import type { LocalDate, QuestionType, Word, WordProgress } from '../types'
import { schedule, skip } from './scheduler'
import { getDaily, isNewWordsPaused } from './session'

export interface WordAnswer {
  word: Word
  correct: boolean
  today: LocalDate
  /** The word is learned from its set, not as part of the daily task. */
  extra?: boolean
  /** The type of the question that was answered. */
  type?: QuestionType
}

/** Returns the data after an answer: the progress of the word and the counter of new words. */
export function applyAnswer(data: StoredData, { word, correct, today, extra, type }: WordAnswer): StoredData {
  const current = data.progress[word.id] ?? null
  // The date can change during a session, so the counter may belong to the day before.
  const daily = getDaily(data.daily, today)

  return {
    ...data,
    progress: {
      ...data.progress,
      [word.id]: schedule(current, { pos: word.pos, correct, today, extra, type }),
    },
    daily: {
      ...daily,
      // Words learned from a set come on top of the daily goal.
      newIntroducedToday: daily.newIntroducedToday + (current || extra ? 0 : 1),
      // Decided before the answer is saved, while the backlog is still complete.
      ...(isNewWordsPaused(data.progress, daily, today) && { newPaused: true }),
    },
  }
}

/** Returns the data after a new word was skipped as already known. */
export function applySkip(data: StoredData, word: Word, today: LocalDate): StoredData {
  const current = data.progress[word.id]
  if (!current) return data
  return { ...data, progress: { ...data.progress, [word.id]: skip(current, today) } }
}

/** Returns the data with the progress a skipped word had before. */
export function undoSkip(data: StoredData, word: Word, previous: WordProgress): StoredData {
  return { ...data, progress: { ...data.progress, [word.id]: previous } }
}
