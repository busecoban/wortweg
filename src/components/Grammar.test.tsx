import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { grammar } from '../data/grammar'
import { getTopics } from '../logic/grammarRound'
import { Grammar } from './Grammar'

const [topic, next] = getTopics(grammar)
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

/** Answers the question on the screen. */
function answer(correct: boolean) {
  const sentence = screen.getByRole('heading', { level: 2 }).textContent
  const question = topic.questions.find(
    (entry) => entry.question.split('___').join('') === sentence,
  )!
  const options = screen.getAllByRole('button').filter((button) => button.matches('.option'))
  const right = question.options[question.answer]
  fireEvent.click(options.find((button) => (button.textContent.trim() === right) === correct)!)
  click('Devam')
}

test('asks a wrong question again and reports the first-try score', () => {
  const onScore = vi.fn()
  render(<Grammar topicId={topic.id} scores={{}} onScore={onScore} onClose={() => {}} />)
  click(/^Sorulara geç/)

  answer(false)
  for (let index = 0; index < topic.questions.length; index++) answer(true)

  expect(onScore).toHaveBeenCalledExactlyOnceWith(topic.id, topic.questions.length - 1)
  click(`Sıradaki konu: ${next.titleTr}`)
  expect(screen.getByRole('heading', { name: next.titleTr })).toHaveFocus()
})

test('lists the topics with their best scores', () => {
  render(<Grammar scores={{ [topic.id]: 9 }} onScore={() => {}} onClose={() => {}} />)

  expect(screen.getByRole('button', { name: new RegExp(topic.titleTr) })).toHaveTextContent('9 / 10')
})
