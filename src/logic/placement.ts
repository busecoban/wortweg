import type { StoredData } from '../storage'
import type { LocalDate, Level, Vocabulary, Word } from '../types'
import { shuffle, type Random } from './distractors'
import { LEVELS } from './levels'
import { skip } from './scheduler'
import { getRoute } from './session'

/** Test words per level, 30 in all. */
export const TEST_SIZES: Record<Level, number> = { 'A1–A2': 18, B1: 12 }
/** With this share of right answers for A1–A2, new words start at B1. */
export const PASS_SHARE = 0.8

export interface Answer {
  word: Word
  correct: boolean
}

export interface Placement {
  level: Level
  /** The set to start at, if the start is inside A1–A2. */
  startSet?: string
}

/** One word per set, from sets spread evenly over each level, in route order: easy to hard. */
export function pickTestWords(vocabulary: Vocabulary, random: Random): Word[] {
  return LEVELS.flatMap((level) => {
    const sets = getRoute(vocabulary).filter((set) => set.level === level)
    const size = Math.min(TEST_SIZES[level], sets.length)
    return Array.from({ length: size }, (_, index) => {
      const set = sets[Math.floor((index * sets.length) / size)]
      return shuffle(
        vocabulary.words.filter((word) => word.setId === set.id),
        random,
      )[0]
    })
  })
}

/**
 * New words start at B1 if most A1–A2 answers are right, else at the first A1–A2 set of the test
 * with a mistake.
 */
export function getPlacement(vocabulary: Vocabulary, answers: Answer[]): Placement {
  const [first] = LEVELS
  const levelOf = (word: Word) => vocabulary.sets.find((set) => set.id === word.setId)?.level
  const easy = answers.filter(({ word }) => levelOf(word) === first)
  const right = easy.filter(({ correct }) => correct).length

  if (right >= easy.length * PASS_SHARE) return { level: 'B1' }
  return { level: first, startSet: easy.find(({ correct }) => !correct)!.word.setId }
}

/**
 * Words answered correctly are treated like skipped ones: box 4, checked after a week. Words
 * that already have progress and words not answered correctly stay as they are.
 */
export function applyPlacement(
  data: StoredData,
  answers: Answer[],
  { level, startSet }: Placement,
  today: LocalDate,
): StoredData {
  const progress = { ...data.progress }
  for (const { word, correct } of answers) {
    if (!correct || progress[word.id]) continue
    progress[word.id] = skip(
      {
        box: 1,
        dueDate: today,
        lapsed: false,
        learned: false,
        wrongCount: 0,
        wrongByType: { meaning: 0, article: 0, sentence: 0 },
        lastSeen: today,
      },
      today,
    )
  }
  return {
    ...data,
    progress,
    settings: { ...data.settings, newWordsLevel: level, newWordsStartSet: startSet },
  }
}
