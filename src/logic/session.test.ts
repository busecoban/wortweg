import { describe, expect, test } from 'vitest'
import type { Box, Word, WordProgress } from '../types'
import {
  countDueReviews,
  countOpenCards,
  countQuestions,
  getFollowUps,
  getSetState,
  isNewWordsPaused,
  pickSession,
  type ProgressById,
  type SessionInput,
} from './session'
import { makeProgress, makeVocabulary, makeWord, makeLevels } from './testData'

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
  test('come in route order', () => {
    const vocabulary = makeVocabulary({ a: 5, b: 5, c: 5 })
    vocabulary.sets.reverse()

    expect(pick({ vocabulary, progress: advance('a', 4) }).newWords).toEqual(['a5', 'b1', 'b2'])
  })

  test('continue with the next set when one runs out, whatever its boxes', () => {
    const progress = advance('a', 4, 1)

    expect(pick({ progress }).newWords).toEqual(['a5', 'b1', 'b2'])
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
})

test('the session is empty when nothing is due and the limit is reached', () => {
  const daily = { date: TODAY, newIntroducedToday: 3 }

  expect(pick({ progress: advance('a', 3), daily })).toEqual({ reviews: [], newWords: [] })
})

test.each([
  [1, 1, ['started', 'new']],
  [4, 3, ['started', 'new']],
  [5, 3, ['finished', 'new']],
] as const)('getSetState with %i of 5 words of the first set in box %i', (count, box, expected) => {
  const vocabulary = makeVocabulary({ a: 5, b: 5 })
  const progress = advance('a', count, box)

  expect(vocabulary.sets.map((set) => getSetState(set.id, vocabulary, progress))).toEqual(expected)
})

describe('follow-ups of the first day', () => {
  const firstDay = (changes: Partial<WordProgress> = {}) =>
    makeProgress({ box: 2, dueDate: '2026-05-11', lastSeen: TODAY, ...changes })
  const vocabulary = makeVocabulary({ a: 3 })

  test('come with the most open question types first', () => {
    const progress = {
      a1: firstDay({ firstDay: { types: ['sentence'] } }),
      a2: firstDay({ firstDay: { types: ['article', 'sentence'] } }),
      a3: firstDay({ firstDay: { types: [] } }),
    }

    expect(ids(getFollowUps(vocabulary.words, progress, TODAY))).toEqual(['a2', 'a1'])
  })

  test('end with the day', () => {
    const progress = { a1: firstDay({ lastSeen: YESTERDAY, firstDay: { types: ['sentence'] } }) }

    expect(getFollowUps(vocabulary.words, progress, TODAY)).toEqual([])
  })

  test('of words learned from a set are not part of the daily task', () => {
    const progress = { a1: firstDay({ firstDay: { types: ['sentence'], extra: true } }) }
    const daily = { date: TODAY, newIntroducedToday: 3 }
    const session = pickSession({ vocabulary, progress, daily, newPerDay: 3, today: TODAY })

    expect(session.followUps).toEqual([])
  })

  test('count as one question for each open type, a new word as one per type it has', () => {
    const noun = makeWord('n', { pos: 'noun', article: 'das' })
    const verb = makeWord('v')
    const seen = makeWord('s')
    const open = makeWord('o')
    const progress = {
      s: makeProgress(),
      o: firstDay({ firstDay: { types: ['article', 'sentence'] } }),
    }

    expect(countQuestions([noun, verb, seen, open], progress, TODAY)).toBe(3 + 2 + 1 + 2)
    // An unfinished first day of yesterday is an ordinary review.
    expect(countQuestions([open], progress, '2026-05-11')).toBe(1)
  })
})

describe('open cards', () => {
  const input = {
    vocabulary: makeVocabulary({ a: 5 }),
    daily: { date: TODAY, newIntroducedToday: 1 },
    newPerDay: 1,
    today: TODAY,
  }

  test('counts the due reviews', () => {
    const progress = { a1: makeProgress({ dueDate: TODAY }) }

    expect(countOpenCards({ ...input, progress })).toBe(1)
  })

  test('is zero when nothing is left for today', () => {
    expect(countOpenCards({ ...input, progress: advance('a', 1) })).toBe(0)
  })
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

test('new words come from the chosen level first, and reviews stay', () => {
  const vocabulary = makeLevels()
  const session = pickSession({
    vocabulary,
    progress: { a1: makeProgress({ dueDate: '2026-05-10' }) },
    daily: { date: '2026-05-10', newIntroducedToday: 0 },
    newPerDay: 5,
    today: '2026-05-10',
    newWordsLevel: 'B1',
  })

  expect(session.reviews.map((word) => word.id)).toEqual(['a1'])
  expect(session.newWords.map((word) => word.id)).toEqual(['b1', 'b2', 'b3', 'a2', 'a3'])
})
