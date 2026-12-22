import { describe, expect, test } from 'vitest'
import type { Box, Word } from '../types'
import { schedule } from './scheduler'
import {
  countDueReviews,
  getSetState,
  isNewWordsPaused,
  isSetUnlocked,
  pickSession,
  type ProgressById,
  type SessionInput,
} from './session'
import { makeProgress, makeVocabulary } from './testData'

const TODAY = '2026-05-10'
const YESTERDAY = '2026-05-09'

const ids = (words: Word[]) => words.map((word) => word.id)

/** Progress for the first words of a set. It is not due today. */
function advance(setId: string, count: number, box: Box = 3): ProgressById {
  return Object.fromEntries(
    Array.from({ length: count }, (_, index) => [
      `${setId}${index + 1}`,
      makeProgress({ box, dueDate: '2026-06-01' }),
    ]),
  )
}

function pick(changes: Partial<SessionInput> = {}) {
  const { reviews, newWords } = pickSession({
    vocabulary: makeVocabulary({ a: 5, b: 5, c: 5 }),
    progress: {},
    daily: { date: TODAY, newIntroducedToday: 0 },
    newPerDay: 3,
    today: TODAY,
    ...changes,
  })
  return { reviews: ids(reviews), newWords: ids(newWords) }
}

describe('isSetUnlocked', () => {
  const vocabulary = makeVocabulary({ a: 20, b: 5, c: 5 })

  test('opens only the first set at the start', () => {
    expect(vocabulary.sets.map((set) => isSetUnlocked(set.id, vocabulary, {}))).toEqual([
      true,
      false,
      false,
    ])
  })

  test.each([
    [15, false],
    [16, true],
    [17, true],
  ])('with %i of 20 words in box 3 the next set is open: %s', (count, expected) => {
    expect(isSetUnlocked('b', vocabulary, advance('a', count))).toBe(expected)
  })

  test('counts words above box 3 but not words in box 2', () => {
    expect(isSetUnlocked('b', vocabulary, advance('a', 20, 2))).toBe(false)
    expect(isSetUnlocked('b', vocabulary, advance('a', 16, 5))).toBe(true)
  })

  test('depends only on the previous set', () => {
    expect(isSetUnlocked('c', vocabulary, advance('a', 20))).toBe(false)
  })

  test('follows the order field, not the position in the list', () => {
    const reversed = { ...vocabulary, sets: [...vocabulary.sets].reverse() }

    expect(isSetUnlocked('a', reversed, {})).toBe(true)
    expect(isSetUnlocked('c', reversed, {})).toBe(false)
  })

  test('is false for an unknown set', () => {
    expect(isSetUnlocked('unknown', vocabulary, {})).toBe(false)
  })
})

describe('reviews', () => {
  test('are due today or earlier, oldest first', () => {
    const progress = {
      a1: makeProgress({ dueDate: TODAY }),
      a2: makeProgress({ dueDate: '2026-05-11' }),
      a3: makeProgress({ dueDate: '2026-04-30' }),
      b1: makeProgress({ dueDate: YESTERDAY }),
    }

    expect(pick({ progress }).reviews).toEqual(['a3', 'b1', 'a1'])
  })

  test('do not include learned words', () => {
    const progress = { a1: makeProgress({ box: 5, learned: true }) }

    expect(pick({ progress }).reviews).toEqual([])
  })

  test('are not reduced by the daily limit for new words', () => {
    const progress = { a1: makeProgress(), a2: makeProgress(), a3: makeProgress() }

    expect(pick({ progress, newPerDay: 1 }).reviews).toHaveLength(3)
  })
})

describe('new words', () => {
  test('come from open sets in route order', () => {
    const vocabulary = makeVocabulary({ a: 5, b: 5, c: 5 })
    vocabulary.sets.reverse()

    expect(pick({ vocabulary, progress: advance('a', 4) }).newWords).toEqual(['a5', 'b1', 'b2'])
  })

  test('never come from a locked set', () => {
    expect(pick({ newPerDay: 20 }).newWords).toEqual(['a1', 'a2', 'a3', 'a4', 'a5'])
  })

  test.each([
    ['nothing introduced yet', 0, 3, 3],
    ['some words introduced today', 2, 3, 1],
    ['the limit is reached', 3, 3, 0],
    ['the limit was raised during the day', 3, 5, 2],
    ['the limit was lowered during the day', 4, 2, 0],
  ])('respect the daily limit: %s', (_, newIntroducedToday, newPerDay, count) => {
    const daily = { date: TODAY, newIntroducedToday }

    expect(pick({ daily, newPerDay }).newWords).toHaveLength(count)
  })

  test('are counted from zero on a new day', () => {
    const daily = { date: YESTERDAY, newIntroducedToday: 3 }

    expect(pick({ daily }).newWords).toHaveLength(3)
  })

  test("include a set that was unlocked by the same day's reviews", () => {
    const progress: ProgressById = {
      ...advance('a', 5),
      a4: makeProgress({ box: 2 }),
      a5: makeProgress({ box: 2 }),
    }
    const before = pick({ progress })
    for (const id of before.reviews) {
      progress[id] = schedule(progress[id], { pos: 'verb', correct: true, today: TODAY })
    }

    expect(before).toEqual({ reviews: ['a4', 'a5'], newWords: [] })
    expect(pick({ progress })).toEqual({ reviews: [], newWords: ['b1', 'b2', 'b3'] })
  })
})

test('the session is empty when nothing is due and the limit is reached', () => {
  const daily = { date: TODAY, newIntroducedToday: 3 }

  expect(pick({ progress: advance('a', 3), daily })).toEqual({ reviews: [], newWords: [] })
})

test.each([
  [0, ['open', 'locked', 'locked']],
  [4, ['open', 'open', 'locked']],
  [5, ['finished', 'open', 'locked']],
])('getSetState with %i of 5 words in box 3 of the first set', (count, expected) => {
  const vocabulary = makeVocabulary({ a: 5, b: 5, c: 5 })
  const progress = advance('a', count)

  expect(vocabulary.sets.map((set) => getSetState(set.id, vocabulary, progress))).toEqual(expected)
})

describe('backlog', () => {
  const daily = { date: TODAY, newIntroducedToday: 0 }

  /** Progress of this many words that were all due on the same day. */
  const due = (count: number, dueDate: string): ProgressById =>
    Object.fromEntries(
      Array.from({ length: count }, (_, index) => [`x${index}`, makeProgress({ dueDate })]),
    )

  test.each([
    [30, false],
    [31, true],
  ])('with %i overdue reviews the new words are paused: %s', (count, expected) => {
    expect(isNewWordsPaused(due(count, YESTERDAY), daily, TODAY)).toBe(expected)
    expect(pick({ progress: due(count, YESTERDAY) }).newWords).toHaveLength(expected ? 0 : 3)
  })

  test('ignores reviews that are due today', () => {
    expect(isNewWordsPaused(due(50, TODAY), daily, TODAY)).toBe(false)
  })

  test('keeps the day without new words after the reviews were answered', () => {
    expect(isNewWordsPaused({}, { ...daily, newPaused: true }, TODAY)).toBe(true)
    expect(isNewWordsPaused({}, { date: YESTERDAY, newIntroducedToday: 0, newPaused: true }, TODAY))
      .toBe(false)
  })

  test('counts the reviews that are due by a day, without learned words', () => {
    const progress = {
      a1: makeProgress({ dueDate: YESTERDAY }),
      a2: makeProgress({ dueDate: '2026-05-11' }),
      a3: makeProgress({ dueDate: '2026-05-12' }),
      a4: makeProgress({ dueDate: YESTERDAY, learned: true }),
    }

    expect(countDueReviews(progress, '2026-05-11')).toBe(2)
  })
})
