import { expect, test } from 'vitest'
import type { StoredData } from '../storage'
import { applyAnswer, applySkip } from './answer'
import { makeProgress, makeWord } from './testData'

const today = '2026-05-10'
const word = makeWord('a1')

function makeData(changes: Partial<StoredData> = {}): StoredData {
  return {
    version: 1,
    progress: {},
    settings: { newPerDay: 10 },
    daily: { date: today, newIntroducedToday: 3 },
    ...changes,
  }
}

test('schedules a new word and counts it', () => {
  const data = applyAnswer(makeData(), { word, correct: true, today })

  expect(data.progress.a1).toMatchObject({ box: 2, dueDate: '2026-05-11' })
  expect(data.daily).toEqual({ date: today, newIntroducedToday: 4 })
})

test('schedules a review without counting it, and keeps the other words', () => {
  const other = makeProgress({ box: 4 })
  const progress = { a1: makeProgress({ box: 2 }), a2: other }
  const data = applyAnswer(makeData({ progress }), { word, correct: false, today })

  expect(data.progress.a1).toMatchObject({ box: 2, lapsed: true, wrongCount: 1 })
  expect(data.progress.a2).toBe(other)
  expect(data.daily.newIntroducedToday).toBe(3)
})

test('starts the counter again after midnight', () => {
  const data = applyAnswer(makeData(), { word, correct: true, today: '2026-05-11' })

  expect(data.daily).toEqual({ date: '2026-05-11', newIntroducedToday: 1 })
})

test('does not count a word learned from a set towards the daily goal', () => {
  const data = applyAnswer(makeData(), { word, correct: true, today, extra: true })

  expect(data.daily.newIntroducedToday).toBe(3)
  expect(data.progress.a1.firstDay?.extra).toBe(true)
})

test('skips a word that was just answered', () => {
  const answered = applyAnswer(makeData(), { word, correct: true, today })

  const data = applySkip(answered, word, today)

  expect(data.progress.a1).toMatchObject({ box: 4, skipCheck: true })
  expect(data.daily).toBe(answered.daily)
})

test('cannot skip a word that was never asked', () => {
  const data = makeData()

  expect(applySkip(data, word, today)).toBe(data)
})
