import type { Word } from '../types'
import { shuffle, type Random } from './distractors'

const UMLAUTS: Record<string, string> = { a: 'ä', o: 'ö', u: 'ü', au: 'äu' }

/**
 * Forms that the rules below can make but that are correct German as well, by singular: another
 * accepted plural, a regional one or that of a second meaning. They are never a wrong option.
 */
const ALSO_VALID: Record<string, string[]> = {
  Balkon: ['Balkons'],
  Bau: ['Baue'],
  Bogen: ['Bogen'],
  Buffet: ['Buffete'],
  CD: ['CD'],
  Cent: ['Cent'],
  Creme: ['Cremen'],
  Denkmal: ['Denkmale'],
  Ding: ['Dinger'],
  Euro: ['Euro'],
  Fleck: ['Flecke'],
  ICE: ['ICE'],
  Karneval: ['Karnevals'],
  Licht: ['Lichte'],
  Lift: ['Lifts'],
  Lkw: ['Lkw'],
  Magen: ['Magen'],
  Mutter: ['Muttern'],
  Park: ['Pärke'],
  Parfüm: ['Parfüme'],
  Rat: ['Räte'],
  Saison: ['Saisonen'],
  Stau: ['Staue'],
  Test: ['Teste'],
  Tuch: ['Tuche'],
  Wort: ['Worte'],
}

/** Only a noun whose plural differs from the singular can be asked for it. */
export function hasPluralQuestion({ pos, plural, de }: Word): boolean {
  return pos === 'noun' && plural !== null && plural !== de
}

/**
 * The correct plural and two forms that a learner could mistake for it, in random order. The
 * forms in `excluded` are not offered as mistakes.
 */
export function createPluralForms(
  { de, plural }: Word,
  random: Random,
  excluded: (string | null)[] = [],
): string[] {
  const correct = [plural, ...excluded, ...(ALSO_VALID[de] ?? [])]
  const mistakes = [...new Set(commonMistakes(de))].filter((form) => !correct.includes(form))
  return shuffle([plural!, ...shuffle(mistakes, random).slice(0, 2)], random)
}

/** The plural endings of German, with and without an umlaut, applied to the singular. */
function commonMistakes(singular: string): string[] {
  // Words such as "Auto" or "Kino" would get absurd forms from the endings below.
  if (/[aioy]$/.test(singular)) {
    return [singular, `${singular}s`, `${singular}en`, `${singular}n`]
  }
  const umlaut = addUmlaut(singular)
  if (singular.endsWith('e')) {
    return [singular, `${singular}n`, `${singular}s`, `${singular}r`, `${umlaut}n`, umlaut]
  }
  const forms = [singular, `${singular}e`, `${singular}er`, `${singular}en`, `${umlaut}e`, umlaut]
  if (!/[sßxz]$/.test(singular)) forms.push(`${singular}s`)
  if (/(el|er)$/.test(singular)) forms.push(`${singular}n`)
  return forms
}

/** Turns the last vowel that can have an umlaut into one, such as in "Häus". */
function addUmlaut(word: string): string {
  return word.replace(/(au|(?<![aeo])[aou])(?=[^aouäöü]*(?:e|el|er|en)?$)/i, (vowel) => {
    const changed = UMLAUTS[vowel.toLowerCase()]
    return vowel === vowel.toLowerCase() ? changed : changed[0].toUpperCase() + changed.slice(1)
  })
}
