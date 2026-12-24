import type { PracticeMode, QuestionType, Vocabulary, Word } from '../types'
import { shuffle, type Random } from './distractors'
import { hasPluralQuestion } from './plural'
import { firstDayTypes } from './scheduler'
import type { Tense } from './conjugate'
import { getVerb, QUESTION_TENSES } from './verbs'
import type { ProgressById } from './session'
import { isHard } from './stages'

export const PRACTICE_ROUND_SIZE = 10

export interface PracticeCard {
  word: Word
  type: QuestionType
  /** Set to ask a certain tense. */
  tense?: Tense
}

/**
 * The words that can be practised: those asked before, only nouns for article and plural
 * questions, and only the words with mistakes for the hard ones. A set id limits them to that set.
 */
export function getPracticeWords(
  mode: PracticeMode,
  { words }: Vocabulary,
  progress: ProgressById,
  setId?: string,
): Word[] {
  return words.filter((word) => {
    const entry = progress[word.id]
    if (!entry || (setId !== undefined && word.setId !== setId)) return false
    if (mode === 'article') return word.pos === 'noun'
    if (mode === 'plural') return hasPluralQuestion(word)
    if (mode === 'conjugation') return getVerb(word) !== undefined
    return mode !== 'hard' || isHard(entry)
  })
}

/** One card for every tense of a verb, in random order. */
export function pickVerbRound(word: Word, random: Random): PracticeCard[] {
  const verb = getVerb(word)
  if (!verb) return []
  return shuffle(
    QUESTION_TENSES.filter((tense) => !verb.tenses || verb.tenses.includes(tense)),
    random,
  ).map((tense) => ({ word, type: 'conjugation', tense }))
}

/** One card for each verb of a set, in random order, at most one round of them. */
export function pickSetVerbRound(words: Word[], setId: string, random: Random): PracticeCard[] {
  const verbs = words.filter((word) => word.setId === setId && getVerb(word))
  return shuffle(verbs, random)
    .slice(0, PRACTICE_ROUND_SIZE)
    .map((word) => ({ word, type: 'conjugation' }))
}

/**
 * Picks the cards of one round in random order. No word is asked twice in a round. Mixed rounds
 * and rounds with hard words choose a question type for each word.
 */
export function pickPracticeRound(
  mode: PracticeMode,
  vocabulary: Vocabulary,
  progress: ProgressById,
  random: Random,
  setId?: string,
): PracticeCard[] {
  return shuffle(getPracticeWords(mode, vocabulary, progress, setId), random)
    .slice(0, PRACTICE_ROUND_SIZE)
    .map((word) => ({ word, type: pickType(mode, word, random) }))
}

function pickType(mode: PracticeMode, word: Word, random: Random): QuestionType {
  if (mode !== 'mixed' && mode !== 'hard') return mode
  const types: QuestionType[] = ['meaning', ...firstDayTypes(word.pos), 'reverse']
  if (hasPluralQuestion(word)) types.push('plural')
  if (getVerb(word)) types.push('conjugation')
  return types[Math.floor(random() * types.length)]
}
