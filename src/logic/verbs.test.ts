import { describe, expect, test } from 'vitest'
import { verbs } from '../data/verbs'
import { vocabulary } from '../data/vocabulary'
import { conjugate } from './conjugate'
import {
  createConjugation,
  describeVerb,
  formatChoice,
  getSentence,
  getTensesForBox,
  getVerb,
  getVowelChange,
  isIrregularForm,
  QUESTION_TENSES,
} from './verbs'
import { makeRandom } from './testData'

const allVerbs = vocabulary.words.filter((word) => word.pos === 'verb')

describe('the verbs of the app', () => {
  test('all have their forms', () => {
    expect(allVerbs.filter((word) => !getVerb(word))).toEqual([])
    expect(Object.keys(verbs)).toHaveLength(allVerbs.length)
  })

  test('give three different options in every tense', () => {
    const random = makeRandom()
    const broken = allVerbs.flatMap((word) =>
      QUESTION_TENSES.flatMap((tense) => {
        const question = createConjugation(getVerb(word)!, word.de, [tense], random)
        if (!question) return []
        const labels = question.choices.map(formatChoice)
        const isRight = labels.filter((entry) => entry === formatChoice(question.answer))
        return new Set(labels).size === 3 && isRight.length === 1 ? [] : [`${word.de} ${tense}`]
      }),
    )

    expect(broken).toEqual([])
  })
})

const fahren = getVerb(allVerbs.find((word) => word.de === 'fahren')!)!

test('a question is a sentence with the form of its subject', () => {
  const question = createConjugation(fahren, 'fahren', ['perfekt'], () => 0)!

  expect(getSentence(question)).toBe('Ich bin mit dem Bus zur Arbeit gefahren.')
  expect(question.answer).toEqual(conjugate(fahren, 'fahren', 'perfekt').ich)
})

test('higher boxes ask more tenses', () => {
  expect(getTensesForBox(3)).toEqual(['praesens'])
  expect(getTensesForBox(4)).toContain('perfekt')
  expect(getTensesForBox(5)).toContain('futur1')
})

test('tells which forms break the rules', () => {
  expect(isIrregularForm(fahren, 'fahren', 'praesens', 'du')).toBe(true)
  expect(isIrregularForm(fahren, 'fahren', 'praesens', 'wir')).toBe(false)
  expect(getVowelChange(fahren, 'fahren')).toBe('a → ä')
  expect(describeVerb(fahren, 'fahren')).toBe('fahren · er fährt · fuhr · ist gefahren')
})

test('never offers the würde form as a mistake, since it is correct German', () => {
  const random = makeRandom()
  const offered = allVerbs.flatMap((word) => {
    const question = createConjugation(getVerb(word)!, word.de, ['konjunktiv2'], random)
    if (!question || question.answer[0].startsWith('würd')) return []
    return question.choices.filter(([finite]) => finite.startsWith('würd'))
  })

  expect(offered).toEqual([])
})

test.each(['tauchen', 'joggen'])('never offers the other auxiliary of %s', (infinitive) => {
  const word = allVerbs.find((entry) => entry.de === infinitive)!
  const forms = conjugate(getVerb(word)!, infinitive, 'perfekt')
  const question = createConjugation(getVerb(word)!, infinitive, ['perfekt'], () => 0)!
  const participles = question.choices.filter(([, rest]) => rest === forms.ich![1])

  expect(participles.every(([finite]) => Object.values(forms).some(([f]) => f === finite))).toBe(
    true,
  )
})
