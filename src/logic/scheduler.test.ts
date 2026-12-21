import { describe, expect, test } from 'vitest'
import type { Box, PartOfSpeech, QuestionType, WordProgress } from '../types'
import { questionType, schedule } from './scheduler'

const TODAY = '2026-05-10'
const TOMORROW = '2026-05-11'

function makeProgress(changes: Partial<WordProgress> = {}): WordProgress {
  return {
    box: 1,
    dueDate: TODAY,
    lapsed: false,
    learned: false,
    wrongCount: 0,
    wrongByType: { meaning: 0, article: 0, sentence: 0 },
    lastSeen: '2026-05-01',
    ...changes,
  }
}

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
    expect(answer(null, true)).toEqual(
      makeProgress({ box: 2, dueDate: TOMORROW, lastSeen: TODAY }),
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

test('does not change the given progress', () => {
  const progress = makeProgress({ box: 3 })
  const copy = structuredClone(progress)

  answer(progress, false)

  expect(progress).toEqual(copy)
})
