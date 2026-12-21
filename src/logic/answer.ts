import type { StoredData } from '../storage'
import type { LocalDate, Word } from '../types'
import { schedule } from './scheduler'
import { getDaily } from './session'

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
    daily: current ? daily : { ...daily, newIntroducedToday: daily.newIntroducedToday + 1 },
  }
}
