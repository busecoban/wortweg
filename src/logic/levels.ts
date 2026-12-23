import type { Level, Vocabulary, Word, WordSet } from '../types'
import { getNewWordRoute, type ProgressById } from './session'

export const LEVELS: Level[] = ['A1–A2', 'B1']

/** The levels that have sets, in route order. */
export function getLevels({ sets }: Vocabulary): Level[] {
  return LEVELS.filter((level) => sets.some((set) => set.level === level))
}

/** The set the next new word comes from; `null` when every word was asked. */
export function getCurrentSet(
  vocabulary: Vocabulary,
  progress: ProgressById,
  level?: Level,
  startSet?: string,
): WordSet | null {
  return (
    getNewWordRoute(vocabulary, level, startSet).find((set) =>
      vocabulary.words.some((word) => word.setId === set.id && progress[word.id] === undefined),
    ) ?? null
  )
}

export function getWordLevel(word: Word, { sets }: Vocabulary): Level | undefined {
  return sets.find((set) => set.id === word.setId)?.level
}

/** How many words of a level were asked at least once. */
export function getLevelProgress(level: Level, vocabulary: Vocabulary, progress: ProgressById) {
  const words = vocabulary.words.filter((word) => getWordLevel(word, vocabulary) === level)
  return {
    seen: words.filter((word) => progress[word.id] !== undefined).length,
    total: words.length,
  }
}

/** The words of an earlier level that belong to the topic of this set as well. */
export function getEarlierWords({ earlier }: WordSet, { words }: Vocabulary): Word[] {
  return words.filter((word) => earlier?.includes(word.id))
}
