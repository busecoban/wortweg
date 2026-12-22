import type { Box, LocalDate, PartOfSpeech, QuestionType, WordProgress } from '../types'
import { addDays } from './dates'

const LAST_BOX = 5
/** Days until the next review after a correct answer in each box. */
export const INTERVALS: Record<Box, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 }

export interface Answer {
  pos: PartOfSpeech
  correct: boolean
  today: LocalDate
}

/** Selects the question type; only nouns have article questions. */
export function questionType(box: Box, pos: PartOfSpeech): QuestionType {
  if (box <= 2) return 'meaning'
  if (box === 3 && pos === 'noun') return 'article'
  return 'sentence'
}

/** Returns the progress after an answer. `null` means the word is asked for the first time. */
export function schedule(
  progress: WordProgress | null,
  { pos, correct, today }: Answer,
): WordProgress {
  const current = progress ?? createProgress(today)
  const { box, lapsed } = current

  if (!correct) {
    const type = questionType(box, pos)
    return {
      ...current,
      dueDate: addDays(today, 1),
      lapsed: true,
      wrongCount: current.wrongCount + 1,
      wrongByType: { ...current.wrongByType, [type]: current.wrongByType[type] + 1 },
      lastSeen: today,
    }
  }

  const isLearned = box === LAST_BOX && !lapsed
  return {
    ...current,
    box: lapsed || isLearned ? box : ((box + 1) as Box),
    // The interval belongs to the box in which the word was asked, not to the new box.
    dueDate: addDays(today, INTERVALS[box]),
    lapsed: false,
    learned: isLearned,
    lastSeen: today,
  }
}

function createProgress(today: LocalDate): WordProgress {
  return {
    box: 1,
    dueDate: today,
    lapsed: false,
    learned: false,
    wrongCount: 0,
    wrongByType: { meaning: 0, article: 0, sentence: 0 },
    lastSeen: today,
  }
}
