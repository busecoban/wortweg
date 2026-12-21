export type Article = 'der' | 'die' | 'das'
export type PartOfSpeech = 'noun' | 'verb' | 'adj' | 'other'
export type QuestionType = 'meaning' | 'article' | 'sentence'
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

export interface WordSet {
  id: string
  /** German topic, such as `Essen und Trinken`. */
  title: string
  titleTr: string
  /** Position on the route. */
  order: number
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
  wrongByType: Record<QuestionType, number>
  lastSeen: LocalDate
}

export interface Settings {
  newPerDay: number
  /** Missing until the introduction of the first launch was finished or skipped. */
  onboardingSeen?: boolean
}

export interface DailyState {
  date: LocalDate
  newIntroducedToday: number
  /** New words allowed today on top of the daily goal. Missing until the user asks for more. */
  extraNewToday?: number
}
