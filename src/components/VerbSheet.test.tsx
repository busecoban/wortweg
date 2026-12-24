import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { vocabulary } from '../data/vocabulary'
import { pickVerbRound } from '../logic/practice'
import { createQuestion } from '../logic/question'
import { makeRandom } from '../logic/testData'
import { QuestionCard } from './QuestionCard'

const fahren = vocabulary.words.find((word) => word.de === 'fahren')!

test('a conjugation question shows the sentence and then the line that opens the table', () => {
  const question = createQuestion(fahren, 'conjugation', vocabulary.words, () => 0, ['perfekt'])
  render(<QuestionCard question={question} onAnswer={() => {}} onNext={() => {}} />)

  expect(screen.getByText('Perfekt')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'bin … gefahren' }))
  expect(screen.getByText('Ich bin mit dem Bus zur Arbeit gefahren.')).toBeInTheDocument()

  const line = screen.getByRole('button', { name: /er fährt/ })
  fireEvent.click(line)
  expect(screen.getByRole('dialog', { name: 'fahren' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Kapat' }))

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(line).toHaveFocus()
})

test('a round of one verb asks each tense once', () => {
  const tenses = pickVerbRound(fahren, makeRandom()).map((card) => card.tense)

  expect(new Set(tenses).size).toBe(7)
})
