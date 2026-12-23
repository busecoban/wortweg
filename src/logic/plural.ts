import type { Word } from '../types'
import { shuffle, type Random } from './distractors'

const UMLAUTS: Record<string, string> = { a: 'ä', o: 'ö', u: 'ü', au: 'äu' }

/** Only a noun whose plural differs from the singular can be asked for it. */
export function hasPluralQuestion({ pos, plural, de }: Word): boolean {
  return pos === 'noun' && plural !== null && plural !== de
}

/** The correct plural and two forms that a learner could mistake for it, in random order. */
export function createPluralForms({ de, plural }: Word, random: Random): string[] {
  const mistakes = [...new Set(commonMistakes(de))].filter((form) => form !== plural)
  return shuffle([plural!, ...shuffle(mistakes, random).slice(0, 2)], random)
}

/** The plural endings of German, with and without an umlaut, applied to the singular. */
function commonMistakes(singular: string): string[] {
  const umlaut = addUmlaut(singular)
  if (singular.endsWith('e')) {
    return [singular, `${singular}n`, `${singular}s`, `${umlaut}n`, umlaut]
  }
  const forms = [singular, `${singular}e`, `${singular}er`, `${singular}en`, `${umlaut}e`, umlaut]
  if (!/[sßxz]$/.test(singular)) forms.push(`${singular}s`)
  if (/(el|er)$/.test(singular)) forms.push(`${singular}n`)
  return forms
}

/** Turns the last vowel that can have an umlaut into one, such as in "Häus". */
function addUmlaut(word: string): string {
  return word.replace(/(au|a|o|u)(?=[^aouäöü]*(?:e|el|er|en)?$)/i, (vowel) => {
    const changed = UMLAUTS[vowel.toLowerCase()]
    return vowel === vowel.toLowerCase() ? changed : changed[0].toUpperCase() + changed.slice(1)
  })
}
