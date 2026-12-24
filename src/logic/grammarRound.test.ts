import { expect, test } from 'vitest'
import { grammar } from '../data/grammar'
import { addScore, answerRound, createRound, getNextTopic, getScore, getTopics } from './grammarRound'

const [first, second] = getTopics(grammar)

test('a wrong answer comes back at the end and counts once', () => {
  const [a, b] = first.questions
  let round = createRound([a, b])

  round = answerRound(round, false)
  expect(round.queue).toEqual([b, a])
  round = answerRound(answerRound(round, true), false)
  expect(round.queue).toEqual([a])
  round = answerRound(round, true)

  expect(round.queue).toEqual([])
  expect(getScore(round)).toBe(1)
})

test('keeps the best score and finds the next topic', () => {
  const scores = addScore(addScore({}, first.id, 9), first.id, 5)

  expect(scores).toEqual({ [first.id]: 9 })
  expect(getNextTopic(grammar, scores)).toBe(second)
})
