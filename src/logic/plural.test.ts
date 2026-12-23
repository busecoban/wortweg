import { describe, expect, test } from 'vitest'
import words from '../data/words.json'
import type { Word } from '../types'
import { createPluralForms, hasPluralQuestion } from './plural'
import { makeRandom, makeWord } from './testData'

const noun = (de: string, plural: string | null) =>
  makeWord('n', { pos: 'noun', article: 'das', de, plural })

describe('hasPluralQuestion', () => {
  test('asks for a plural that differs from the singular', () => {
    expect(hasPluralQuestion(noun('Haus', 'Häuser'))).toBe(true)
  })

  test.each([
    ['a noun without plural', noun('Obst', null)],
    ['a plural equal to the singular', noun('Fenster', 'Fenster')],
    ['a plural-only noun', noun('Eltern', 'Eltern')],
    ['a verb', makeWord('v')],
  ])('not for %s', (_, word) => {
    expect(hasPluralQuestion(word)).toBe(false)
  })
})

describe('createPluralForms', () => {
  test('gives the correct plural and two different wrong ones', () => {
    const forms = createPluralForms(noun('Haus', 'Häuser'), makeRandom())

    expect(forms).toHaveLength(3)
    expect(new Set(forms).size).toBe(3)
    expect(forms).toContain('Häuser')
  })

  test.each([
    ['Wort', 'Wörter', 'Worte'],
    ['Balkon', 'Balkone', 'Balkons'],
    ['Freund', 'Freunde', 'Freünd'],
    ['Boot', 'Boote', 'Boöt'],
    ['Auto', 'Autos', 'Autoer'],
  ])('never offers for %s (%s) the form %s', (de, plural, form) => {
    const forms = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((seed) =>
      createPluralForms(noun(de, plural), makeRandom(seed)),
    )

    expect(forms).not.toContain(form)
  })

  test('works for every noun of the app', () => {
    const random = makeRandom()
    const nouns = (words.words as Word[]).filter(hasPluralQuestion)
    const broken = nouns.filter((word) => {
      const forms = createPluralForms(word, random)
      return new Set(forms).size !== 3 || forms.filter((form) => form === word.plural).length !== 1
    })

    expect(nouns.length).toBeGreaterThan(500)
    expect(broken).toEqual([])
  })
})
