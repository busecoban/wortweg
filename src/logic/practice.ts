import type { QuestionType, Vocabulary, Word } from '../types'
import { shuffle, type Random } from './distractors'
import type { ProgressById } from './session'

export const PRACTICE_ROUND_SIZE = 10

/** The words that can be practised: those asked before, and only nouns for article questions. */
export function getPracticeWords(
  type: QuestionType,
  { words }: Vocabulary,
  progress: ProgressById,
): Word[] {
  return words.filter(
    (word) => progress[word.id] !== undefined && (type !== 'article' || word.pos === 'noun'),
  )
}

/** Picks the words of one round in random order. No word is asked twice in a round. */
export function pickPracticeRound(
  type: QuestionType,
  vocabulary: Vocabulary,
  progress: ProgressById,
  random: Random,
): Word[] {
  return shuffle(getPracticeWords(type, vocabulary, progress), random).slice(0, PRACTICE_ROUND_SIZE)
}
