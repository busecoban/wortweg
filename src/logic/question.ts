import type { Article, QuestionType, Word } from '../types'
import { pickDistractors, shuffle, type Random } from './distractors'

const ARTICLES: Article[] = ['der', 'die', 'das']

export interface QuestionOption {
  label: string
  correct: boolean
  /** Set for article options, which are shown in their colour. */
  article?: Article
}

export interface Question {
  word: Word
  type: QuestionType
  /** Three options in random order. */
  options: QuestionOption[]
  /** The Turkish meaning, if an article question would be ambiguous without it. */
  hint: string | null
}

export function createQuestion(
  word: Word,
  type: QuestionType,
  words: Word[],
  random: Random,
): Question {
  return {
    word,
    type,
    options: shuffle(createOptions(word, type, words, random), random),
    hint: type === 'article' && hasHomograph(word, words) ? word.tr : null,
  }
}

function createOptions(
  word: Word,
  type: QuestionType,
  words: Word[],
  random: Random,
): QuestionOption[] {
  if (type === 'article') {
    return ARTICLES.map((article) => ({
      label: article,
      correct: article === word.article,
      article,
    }))
  }

  return [word, ...pickDistractors(word, words, random)].map((option) => ({
    label: type === 'meaning' ? option.tr : option.de,
    correct: option === word,
  }))
}

/** Whether another noun has the same form, such as "der See" and "die See". */
function hasHomograph(word: Word, words: Word[]): boolean {
  return words.some(
    (other) => other.id !== word.id && other.pos === 'noun' && other.de === word.de,
  )
}
