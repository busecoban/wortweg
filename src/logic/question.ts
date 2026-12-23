import type { Article, QuestionType, Word } from '../types'
import { pickDistractors, shuffle, type Random } from './distractors'
import { createPluralForms } from './plural'

const ARTICLES: Article[] = ['der', 'die', 'das']

export interface QuestionOption {
  label: string
  correct: boolean
  /** Set for article options, which are shown in their colour. */
  article?: Article
  /** Set for German word options, which are shown with their article. */
  word?: Word
}

export interface Question {
  word: Word
  type: QuestionType
  /** Three options in random order. */
  options: QuestionOption[]
  /** The Turkish meaning, if an article or plural question would be ambiguous without it. */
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
    hint:
      (type === 'article' || type === 'plural') && getHomographs(word, words).length > 0
        ? word.tr
        : null,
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

  if (type === 'plural') {
    const otherPlurals = getHomographs(word, words).map((other) => other.plural)
    return createPluralForms(word, random, otherPlurals).map((form) => ({
      label: `die ${form}`,
      correct: form === word.plural,
    }))
  }

  return [word, ...pickDistractors(word, words, random, type === 'reverse')].map((option) => ({
    label: type === 'meaning' ? option.tr : option.de,
    correct: option === word,
    ...(type === 'reverse' && { word: option }),
  }))
}

/** The other nouns with the same form, such as "die See" for "der See". */
function getHomographs(word: Word, words: Word[]): Word[] {
  return words.filter(
    (other) => other.id !== word.id && other.pos === 'noun' && other.de === word.de,
  )
}
