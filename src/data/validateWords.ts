import { LEVELS } from '../logic/levels'
import type { Vocabulary, Word } from '../types'

const ARTICLES = ['der', 'die', 'das']
const MIN_WORDS_PER_SET = 15
const MAX_WORDS_PER_SET = 25
/** Also finds a gap at the start of a second sentence or of an answer after a dash. */
const STARTS_WITH_GAP = /(^|[.!?–]\s+)___/
/** An ending next to the gap would give away which option fits. */
const ATTACHED_TO_GAP = /\p{L}___|___\p{L}/u
/** The answer and two distractors. */
const MIN_WORDS_PER_PART_OF_SPEECH = 3

/** Checks the vocabulary and returns one readable message per problem. */
export function validateWords({ sets, words }: Vocabulary): string[] {
  const setIds = sets.map((set) => set.id)

  return [
    ...findDuplicates(setIds).map((id) => `Set id "${id}" is used more than once`),
    ...findDuplicates(words.map((word) => word.id)).map(
      (id) => `Word id "${id}" is used more than once`,
    ),
    ...words.flatMap((word) => validateWord(word, setIds)),
    ...validateLevels({ sets, words }),
    ...[...new Set(setIds)].flatMap((setId) =>
      validateSetWords(
        setId,
        words.filter((word) => word.setId === setId),
      ),
    ),
  ]
}

/** A1–A2 comes first on the route; a B1 set may only refer back to A1–A2 words. */
function validateLevels({ sets, words }: Vocabulary): string[] {
  const route = [...sets].sort((a, b) => a.order - b.order)
  const firstB1 = route.findIndex((set) => set.level === 'B1')
  const early = new Set(route.filter((set) => set.level === 'A1–A2').map((set) => set.id))
  const earlyWords = new Set(words.filter((word) => early.has(word.setId)).map((word) => word.id))

  return route.flatMap((set, index) => {
    const errors: string[] = []
    if (!LEVELS.includes(set.level)) errors.push(`Set "${set.id}" needs a level`)
    if (set.level === 'A1–A2' && firstB1 !== -1 && index > firstB1) {
      errors.push(`Set "${set.id}" is A1–A2 and must come before the B1 sets`)
    }
    for (const id of set.earlier ?? []) {
      if (set.level !== 'B1' || !earlyWords.has(id)) {
        errors.push(`Set "${set.id}" refers to "${id}", which is not an earlier word`)
      }
    }
    return errors
  })
}

function validateWord(word: Word, setIds: string[]): string[] {
  const errors: string[] = []

  if (word.pos === 'noun' && !ARTICLES.includes(word.article ?? '')) {
    errors.push(`Word "${word.id}" is a noun and needs the article der, die or das`)
  }
  if (word.pos !== 'noun' && word.article !== null) {
    errors.push(`Word "${word.id}" is not a noun, so its article must be null`)
  }

  const gaps = word.sentence.match(/_+/g) ?? []
  if (gaps.length !== 1 || gaps[0] !== '___') {
    errors.push(`Word "${word.id}" needs a sentence with exactly one ___ gap`)
  }

  if (ATTACHED_TO_GAP.test(word.sentence)) {
    errors.push(`Word "${word.id}" must not have letters attached to the gap`)
  }

  if (word.pos !== 'noun' && STARTS_WITH_GAP.test(word.sentence)) {
    errors.push(`Word "${word.id}" is written in lower case and must not start a sentence`)
  }

  if (!setIds.includes(word.setId)) {
    errors.push(`Word "${word.id}" belongs to the unknown set "${word.setId}"`)
  }

  return errors
}

function validateSetWords(setId: string, words: Word[]): string[] {
  const errors: string[] = []

  if (words.length < MIN_WORDS_PER_SET || words.length > MAX_WORDS_PER_SET) {
    errors.push(
      `Set "${setId}" has ${words.length} words, but needs ${MIN_WORDS_PER_SET} to ${MAX_WORDS_PER_SET}`,
    )
  }

  for (const pos of new Set(words.map((word) => word.pos))) {
    const count = words.filter((word) => word.pos === pos).length
    if (count < MIN_WORDS_PER_PART_OF_SPEECH) {
      errors.push(
        `Set "${setId}" has too few words of type "${pos}": ${count}, but needs at least ${MIN_WORDS_PER_PART_OF_SPEECH}`,
      )
    }
  }

  return errors
}

function findDuplicates(ids: string[]): string[] {
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))]
}
