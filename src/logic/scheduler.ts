import type { Box, LocalDate, PartOfSpeech, QuestionType, WordProgress } from '../types'
import { addDays } from './dates'

const LAST_BOX = 5
/** Days until the next review after a correct answer in each box. */
export const INTERVALS: Record<Box, number> = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 }

export interface Answer {
  pos: PartOfSpeech
  correct: boolean
  today: LocalDate
  /** The answer belongs to words learned from a set, not to the daily task. */
  extra?: boolean
  /** The type that was asked; needed if the day changed while the question was open. */
  type?: QuestionType
}

/** A skipped word is checked once in this box. */
const SKIP_BOX: Box = 4
const SKIP_CHECK_DAYS = 7

/** The question types a new word is asked with on its first day, after its meaning. */
export function firstDayTypes(pos: PartOfSpeech): QuestionType[] {
  return pos === 'noun' ? ['article', 'sentence'] : ['sentence']
}

/** The question types of a first day that are still open. They end with the day. */
export function getOpenTypes(entry: WordProgress, today: LocalDate): QuestionType[] {
  return entry.lastSeen === today ? (entry.firstDay?.types ?? []) : []
}

/** Selects the question type; only nouns have article questions. */
export function questionType(box: Box, pos: PartOfSpeech): QuestionType {
  if (box <= 2) return 'meaning'
  if (box === 3 && pos === 'noun') return 'article'
  return 'sentence'
}

/**
 * The type of a review. From box 3 on, it has a chance of one half to ask for the German word. A
 * word with an extra question, the plural of a noun or a verb form, gets one third each for the
 * German word and the extra one. After a wrong answer it asks the type of that answer again.
 */
export function reviewType(
  box: Box,
  pos: PartOfSpeech,
  random: () => number,
  retryType?: QuestionType,
  extra?: 'plural' | 'conjugation',
): QuestionType {
  if (box <= 2) return questionType(box, pos)
  // A word can lose its extra question when its data is corrected.
  const isGone = (retryType === 'plural' || retryType === 'conjugation') && retryType !== extra
  if (retryType && !isGone) return retryType
  const roll = random()
  if (extra && roll < 1 / 3) return extra
  return roll < (extra ? 2 / 3 : 0.5) ? 'reverse' : questionType(box, pos)
}

/** Returns the progress after an answer. `null` means the word is asked for the first time. */
export function schedule(progress: WordProgress | null, answer: Answer): WordProgress {
  const { pos, correct, today, extra } = answer
  const previous = progress ?? createProgress(today)
  const openTypes = progress ? getOpenTypes(progress, today) : []
  const { firstDay, skipCheck, retryType, ...current } = previous
  const { box, lapsed } = current

  if (!correct) {
    const type = answer.type ?? retryType ?? openTypes[0] ?? questionType(box, pos)
    // Only the check of a skipped word moves a word down.
    const newBox = skipCheck ? 1 : box
    return {
      ...current,
      box: newBox,
      ...(newBox >= 3 && { retryType: type }),
      dueDate: addDays(today, 1),
      lapsed: !skipCheck,
      wrongCount: current.wrongCount + 1,
      wrongByType: { ...current.wrongByType, [type]: (current.wrongByType[type] ?? 0) + 1 },
      lastSeen: today,
    }
  }

  // A later question of the first day. The last one moves the word to the next box.
  if (openTypes.length > 0) {
    const types = openTypes.slice(1)
    if (types.length > 0) return { ...current, firstDay: { ...firstDay, types } }
    return { ...current, box: (box + 1) as Box, dueDate: addDays(today, INTERVALS[box]) }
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
    ...(!progress && { firstDay: { types: firstDayTypes(pos), ...(extra && { extra }) } }),
  }
}

/** The progress of a new word that the user already knows. It is checked after a week. */
export function skip(progress: WordProgress, today: LocalDate): WordProgress {
  return {
    box: SKIP_BOX,
    dueDate: addDays(today, SKIP_CHECK_DAYS),
    lapsed: false,
    learned: false,
    wrongCount: progress.wrongCount,
    wrongByType: progress.wrongByType,
    lastSeen: today,
    skipCheck: true,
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
