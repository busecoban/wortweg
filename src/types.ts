export type Article = 'der' | 'die' | 'das'
export type PartOfSpeech = 'noun' | 'verb' | 'adj' | 'other'
/** `reverse` shows the meaning and asks for the German word. */
export type QuestionType = 'meaning' | 'article' | 'sentence' | 'reverse' | 'plural' | 'conjugation'
export type Box = 1 | 2 | 3 | 4 | 5

/** A local calendar day in `YYYY-MM-DD` format. */
export type LocalDate = string

export interface Word {
  id: string
  /** Dictionary form without the article, such as `Haus`. */
  de: string
  /** `null` for everything except nouns. */
  article: Article | null
  /** `null` for singular-only nouns and for other parts of speech. */
  plural: string | null
  pos: PartOfSpeech
  /** Turkish meaning. */
  tr: string
  /** Example sentence with one `___` gap for the word. */
  sentence: string
  sentenceTr: string
  setId: string
}

export type Level = 'A1–A2' | 'B1'

export interface WordSet {
  id: string
  /** German topic, such as `Essen und Trinken`. */
  title: string
  titleTr: string
  /** Position on the route. */
  order: number
  level: Level
  /** Ids of words of an earlier level that belong to this topic; they are not taught again. */
  earlier?: string[]
}

/** The content of `words.json`. */
export interface Vocabulary {
  sets: WordSet[]
  words: Word[]
}

export interface WordProgress {
  box: Box
  dueDate: LocalDate
  /** The last answer was wrong; the next correct answer keeps the box. */
  lapsed: boolean
  learned: boolean
  wrongCount: number
  /** Data from earlier versions has no count for reverse, plural and conjugation questions. */
  wrongByType: Record<Exclude<QuestionType, 'reverse' | 'plural' | 'conjugation'>, number> & {
    reverse?: number
    plural?: number
    conjugation?: number
  }
  lastSeen: LocalDate
  /** Set by a wrong answer from box 3 on: the next review asks this type again. */
  retryType?: QuestionType
  /** Set on the first day of a new word, until it was asked with all its question types. */
  firstDay?: FirstDay
  /** The word was skipped as already known; a wrong answer at the check moves it to box 1. */
  skipCheck?: boolean
}

export interface FirstDay {
  /** The question types that are still to be asked, in this order. */
  types: QuestionType[]
  /** The word was learned from its set, so it is not part of the daily task. */
  extra?: boolean
}

/** Reverse questions have no mode of their own; mixed and hard rounds include them. */
export type PracticeMode = Exclude<QuestionType, 'reverse'> | 'mixed' | 'hard'

/** The result of the last finished practice round. */
export interface PracticeResult {
  mode: PracticeMode
  /** Set for a round with the words of one set. */
  setId?: string
  date: LocalDate
  correct: number
  total: number
}

export interface Settings {
  newPerDay: number
  /** Missing until the introduction of the first launch was finished or skipped. */
  onboardingSeen?: boolean
  /** The screen for the finished A1–A2 level was closed. */
  levelDoneShown?: boolean
  /** German if missing. */
  cardFront?: CardFront
  /** The level new words come from; A1–A2 before B1 if missing. */
  newWordsLevel?: Level
  /** The set of that level the placement test chose to start at. */
  newWordsStartSet?: string
}

export interface DailyState {
  date: LocalDate
  newIntroducedToday: number
  /** Set when the day started with a backlog of reviews: the day then brings no new words. */
  newPaused?: boolean
}

/** The language on the front of a study card. */
export type CardFront = 'de' | 'tr'
