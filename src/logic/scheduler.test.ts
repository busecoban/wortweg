import { describe, expect, test } from 'vitest'
import type { Box, PartOfSpeech, QuestionType, WordProgress } from '../types'
import { questionType, reviewType, schedule, skip } from './scheduler'
import { makeProgress } from './testData'

const TODAY = '2026-05-10'
const TOMORROW = '2026-05-11'

function answer(progress: WordProgress | null, correct: boolean, pos: PartOfSpeech = 'noun') {
  return schedule(progress, { pos, correct, today: TODAY })
}

describe('questionType', () => {
  test.each<[Box, QuestionType, QuestionType]>([
    [1, 'meaning', 'meaning'],
    [2, 'meaning', 'meaning'],
    [3, 'article', 'sentence'],
    [4, 'sentence', 'sentence'],
    [5, 'sentence', 'sentence'],
  ])('box %i asks nouns for %s and other words for %s', (box, noun, other) => {
    expect(questionType(box, 'noun')).toBe(noun)
    for (const pos of ['verb', 'adj', 'other'] as const) {
      expect(questionType(box, pos)).toBe(other)
    }
  })
})

describe('correct answer', () => {
  test('moves a new word to box 2', () => {
    expect(answer(null, true, 'verb')).toEqual(
      makeProgress({
        box: 2,
        dueDate: TOMORROW,
        lastSeen: TODAY,
        firstDay: { types: ['sentence'] },
      }),
    )
  })

  test.each<[Box, Box, string]>([
    [1, 2, '2026-05-11'],
    [2, 3, '2026-05-12'],
    [3, 4, '2026-05-14'],
    [4, 5, '2026-05-17'],
  ])('moves a word from box %i to box %i, due on %s', (box, nextBox, dueDate) => {
    expect(answer(makeProgress({ box }), true)).toEqual(
      makeProgress({ box: nextBox, dueDate, lastSeen: TODAY }),
    )
  })

  test('in box 5 marks the word as learned', () => {
    expect(answer(makeProgress({ box: 5 }), true)).toEqual(
      makeProgress({ box: 5, dueDate: '2026-05-24', learned: true, lastSeen: TODAY }),
    )
  })

  test('counts from the day of the answer, not from the due date', () => {
    const overdue = makeProgress({ box: 3, dueDate: '2026-04-01' })

    expect(answer(overdue, true).dueDate).toBe('2026-05-14')
  })
})

describe('wrong answer', () => {
  test('keeps a new word in box 1 until tomorrow', () => {
    expect(answer(null, false)).toEqual(
      makeProgress({
        dueDate: TOMORROW,
        lapsed: true,
        wrongCount: 1,
        wrongByType: { meaning: 1, article: 0, sentence: 0 },
        lastSeen: TODAY,
      }),
    )
  })

  test.each<Box>([1, 2, 3, 4, 5])('keeps the box and question type in box %i', (box) => {
    const result = answer(makeProgress({ box }), false)

    expect(result).toMatchObject({
      box,
      dueDate: TOMORROW,
      lapsed: true,
      learned: false,
      lastSeen: TODAY,
    })
    expect(questionType(result.box, 'noun')).toBe(questionType(box, 'noun'))
  })

  test.each<[PartOfSpeech, WordProgress['wrongByType']]>([
    ['noun', { meaning: 1, article: 2, sentence: 0 }],
    ['verb', { meaning: 1, article: 1, sentence: 1 }],
  ])('counts the mistake for the question type of a %s', (pos, wrongByType) => {
    const progress = makeProgress({
      box: 3,
      wrongCount: 2,
      wrongByType: { meaning: 1, article: 1, sentence: 0 },
    })

    expect(answer(progress, false, pos)).toMatchObject({ wrongCount: 3, wrongByType })
  })

  test('can be repeated without losing the box', () => {
    const result = answer(answer(makeProgress({ box: 4 }), false), false)

    expect(result).toMatchObject({ box: 4, dueDate: TOMORROW, lapsed: true, wrongCount: 2 })
  })
})

describe('correct answer after a lapse', () => {
  test.each<[Box, string]>([
    [1, '2026-05-11'],
    [2, '2026-05-12'],
    [3, '2026-05-14'],
    [4, '2026-05-17'],
    [5, '2026-05-24'],
  ])('keeps box %i, due on %s', (box, dueDate) => {
    const lapsed = makeProgress({ box, lapsed: true, wrongCount: 1 })

    expect(answer(lapsed, true)).toEqual({ ...lapsed, dueDate, lapsed: false, lastSeen: TODAY })
  })

  test('is followed by normal promotion', () => {
    const recovered = answer(makeProgress({ box: 3, lapsed: true }), true)

    expect(answer(recovered, true).box).toBe(4)
  })

  test('in box 5 delays learning until the next correct answer', () => {
    const recovered = answer(makeProgress({ box: 5, lapsed: true }), true)

    expect(recovered.learned).toBe(false)
    expect(answer(recovered, true).learned).toBe(true)
  })
})

test('a word without mistakes is learned 14 days after its first answer', () => {
  let progress: WordProgress | null = null
  const answerDates: string[] = []

  for (let today = TODAY; !progress?.learned; today = progress.dueDate) {
    answerDates.push(today)
    progress = schedule(progress, { pos: 'noun', correct: true, today })
  }

  expect(answerDates).toEqual([TODAY, '2026-05-11', '2026-05-13', '2026-05-17', '2026-05-24'])
})

describe('first day of a new word', () => {
  test.each<[PartOfSpeech, QuestionType[]]>([
    ['noun', ['article', 'sentence']],
    ['verb', ['sentence']],
  ])('asks a %s with its other question types', (pos, types) => {
    expect(answer(null, true, pos).firstDay).toEqual({ types })
  })

  test('moves the word to box 3 when all of them are correct', () => {
    const afterArticle = answer(answer(null, true), true)
    expect(afterArticle).toMatchObject({ box: 2, firstDay: { types: ['sentence'] } })

    const done = answer(afterArticle, true)

    expect(done).toEqual(makeProgress({ box: 3, dueDate: '2026-05-12', lastSeen: TODAY }))
  })

  test('ends with a wrong answer, which is counted for the type that was asked', () => {
    const result = answer(answer(null, true), false)

    expect(result).toEqual(
      makeProgress({
        box: 2,
        dueDate: TOMORROW,
        lapsed: true,
        wrongCount: 1,
        wrongByType: { meaning: 0, article: 1, sentence: 0 },
        lastSeen: TODAY,
      }),
    )
  })

  test('is over on the next day', () => {
    const result = schedule(answer(null, true), { pos: 'noun', correct: true, today: TOMORROW })

    expect(result).toEqual(makeProgress({ box: 3, dueDate: '2026-05-13', lastSeen: TOMORROW }))
  })

  test('counts a mistake for the type that was asked when the day changed meanwhile', () => {
    const first = answer(null, true)

    const result = schedule(first, {
      pos: 'noun',
      correct: false,
      today: TOMORROW,
      type: 'article',
    })

    expect(result.wrongByType).toEqual({ meaning: 0, article: 1, sentence: 0 })
  })

  test('does not start after a wrong first answer', () => {
    expect(answer(null, false).firstDay).toBeUndefined()
  })

  test('remembers that the word was learned from a set', () => {
    const result = schedule(null, { pos: 'verb', correct: true, today: TODAY, extra: true })

    expect(result.firstDay).toEqual({ types: ['sentence'], extra: true })
  })
})

describe('skipped word', () => {
  const skipped = () => skip(answer(null, true), TODAY)

  test('is in box 4 and checked after a week, without further questions today', () => {
    expect(skipped()).toEqual(
      makeProgress({ box: 4, dueDate: '2026-05-17', lastSeen: TODAY, skipCheck: true }),
    )
  })

  test('continues normally when the check is correct', () => {
    const result = schedule(skipped(), { pos: 'noun', correct: true, today: '2026-05-17' })

    expect(result).toEqual(
      makeProgress({ box: 5, dueDate: '2026-05-24', lastSeen: '2026-05-17' }),
    )
  })

  test('goes back to box 1 when the check is wrong', () => {
    const result = schedule(skipped(), { pos: 'noun', correct: false, today: '2026-05-17' })

    expect(result).toEqual(
      makeProgress({
        box: 1,
        dueDate: '2026-05-18',
        wrongCount: 1,
        wrongByType: { meaning: 0, article: 0, sentence: 1 },
        lastSeen: '2026-05-17',
      }),
    )
  })
})

test('does not change the given progress', () => {
  const progress = makeProgress({ box: 3 })
  const copy = structuredClone(progress)

  answer(progress, false)

  expect(progress).toEqual(copy)
})

describe('reviewType', () => {
  test.each<[Box, PartOfSpeech, QuestionType]>([
    [1, 'noun', 'meaning'],
    [2, 'verb', 'meaning'],
    [3, 'noun', 'reverse'],
    [5, 'verb', 'reverse'],
  ])('asks box %i (%s) with a %s question when the draw is low', (box, pos, type) => {
    expect(reviewType(box, pos, () => 0)).toBe(type)
  })

  test('keeps the type of the box when the draw is high', () => {
    expect(reviewType(3, 'noun', () => 0.9)).toBe('article')
    expect(reviewType(4, 'noun', () => 0.9)).toBe('sentence')
  })
})

describe('wrong reverse answers', () => {
  test('are counted for stored progress that has no count for them', () => {
    const before = makeProgress({ box: 3 })

    const after = schedule(before, { pos: 'noun', correct: false, today: '2026-05-10', type: 'reverse' })

    expect(after).toMatchObject({ box: 3, dueDate: '2026-05-11', wrongCount: 1 })
    expect(after.wrongByType).toEqual({ meaning: 0, article: 0, sentence: 0, reverse: 1 })
  })
})

describe('the review after a wrong answer', () => {
  const wrong = { pos: 'noun', correct: false, today: '2026-05-10' } as const

  test('asks the same type again from box 3 on, until it is answered correctly', () => {
    const missed = schedule(makeProgress({ box: 4 }), { ...wrong, type: 'reverse' })

    expect(missed.retryType).toBe('reverse')
    expect(reviewType(missed.box, 'noun', () => 0.9, missed.retryType)).toBe('reverse')
    const known = schedule(missed, { ...wrong, correct: true, today: '2026-05-11' })
    expect(known).not.toHaveProperty('retryType')
  })

  test('keeps the type of the box when that was asked, even when the draw is low', () => {
    const missed = schedule(makeProgress({ box: 3 }), { ...wrong, type: 'article' })

    expect(reviewType(missed.box, 'noun', () => 0, missed.retryType)).toBe('article')
  })

  test('counts an answer without a type under the stored one', () => {
    const after = schedule(makeProgress({ box: 3, retryType: 'reverse' }), wrong)

    expect(after.wrongByType.reverse).toBe(1)
  })

  test('asks the meaning in boxes 1 and 2', () => {
    const skipped = schedule(makeProgress({ box: 4, skipCheck: true }), { ...wrong, type: 'reverse' })

    expect(skipped).not.toHaveProperty('retryType')
    expect(reviewType(2, 'noun', () => 0, 'article')).toBe('meaning')
  })
})

describe('a review of a noun with a plural question', () => {
  test.each<[number, QuestionType]>([
    [0.2, 'plural'],
    [0.5, 'reverse'],
    [0.9, 'article'],
  ])('asks by chance %s the %s question', (roll, type) => {
    expect(reviewType(3, 'noun', () => roll, undefined, 'plural')).toBe(type)
  })

  test('asks the failed plural again, and drops it if the plural is gone', () => {
    expect(reviewType(3, 'noun', () => 0.9, 'plural', 'plural')).toBe('plural')
    expect(reviewType(3, 'noun', () => 0.9, 'plural')).toBe('article')
  })

  test('never asks the plural in the first boxes', () => {
    expect(reviewType(2, 'noun', () => 0, undefined, 'plural')).toBe('meaning')
  })
})

test('a verb can be asked for its forms from box 3 on', () => {
  expect(reviewType(3, 'verb', () => 0.2, undefined, 'conjugation')).toBe('conjugation')
  expect(reviewType(2, 'verb', () => 0.2, undefined, 'conjugation')).not.toBe('conjugation')
})
