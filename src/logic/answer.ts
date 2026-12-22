import type { StoredData } from '../storage'
import type { LocalDate, Word } from '../types'
import { schedule } from './scheduler'
import { getDaily, isNewWordsPaused } from './session'

export interface WordAnswer {
  word: Word
  correct: boolean
  today: LocalDate
}

/** Returns the data after an answer: the progress of the word and the counter of new words. */
export function applyAnswer(data: StoredData, { word, correct, today }: WordAnswer): StoredData {
  const current = data.progress[word.id] ?? null
  // The date can change during a session, so the counter may belong to the day before.
  const daily = getDaily(data.daily, today)

  return {
    ...data,
    progress: {
      ...data.progress,
      [word.id]: schedule(current, { pos: word.pos, correct, today }),
    },
    daily: {
      ...daily,
      newIntroducedToday: daily.newIntroducedToday + (current ? 0 : 1),
      // Decided before the answer is saved, while the backlog is still complete.
      ...(isNewWordsPaused(data.progress, daily, today) && { newPaused: true }),
    },
  }
}
