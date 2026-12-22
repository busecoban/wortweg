import type { Word } from '../types'

const DISTRACTOR_COUNT = 2

/** Returns a number from 0 up to, but not including, 1, like `Math.random`. */
export type Random = () => number

/**
 * Picks two wrong options with the same part of speech, from the same set if possible.
 * No two options share a German form or a Turkish meaning, so only one can be correct.
 */
export function pickDistractors(
  answer: Word,
  words: Word[],
  random: Random,
  /** For options shown with their article: at least one has another one than the answer. */
  mixArticles = false,
): Word[] {
  const candidates = words.filter((word) => word.pos === answer.pos && word.id !== answer.id)
  const sameSet = candidates.filter((word) => word.setId === answer.setId)
  const otherSets = candidates.filter((word) => word.setId !== answer.setId)

  const ordered = [...shuffle(sameSet, random), ...shuffle(otherSets, random)]
  const otherArticle =
    mixArticles &&
    ordered.find((word) => word.article !== answer.article && !isConfusable(answer, word))

  const options = [answer]
  for (const candidate of otherArticle ? [otherArticle, ...ordered] : ordered) {
    if (options.length > DISTRACTOR_COUNT) break
    if (!options.some((option) => isConfusable(option, candidate))) options.push(candidate)
  }

  return options.slice(1)
}

export function shuffle<T>(items: T[], random: Random): T[] {
  const result = [...items]
  for (let last = result.length - 1; last > 0; last--) {
    const index = Math.floor(random() * (last + 1))
    ;[result[last], result[index]] = [result[index], result[last]]
  }
  return result
}

function isConfusable(a: Word, b: Word): boolean {
  const meanings = splitMeanings(a)
  return a.de === b.de || splitMeanings(b).some((meaning) => meanings.includes(meaning))
}

/**
 * `tr` can list several meanings, such as "erkek kardeş, ağabey". A note in brackets, as in
 * "hesap (banka)", does not make a different meaning.
 */
function splitMeanings({ tr }: Word): string[] {
  return tr
    .replace(/\([^)]*\)/g, '')
    .split(',')
    .map((meaning) => meaning.trim())
    .filter((meaning) => meaning !== '')
}
