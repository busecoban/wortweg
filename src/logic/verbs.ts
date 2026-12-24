import { verbs } from '../data/verbs'
import type { Box, Word } from '../types'
import {
  conjugate,
  PERSONS,
  practiceFrame,
  principalParts,
  reflexivePronoun,
  TENSES,
  type Person,
  type Tense,
  type Verb,
  type VerbForm,
} from './conjugate'
import { shuffle, type Random } from './distractors'

export const TENSE_NAMES: Record<Tense, string> = {
  praesens: 'Präsens',
  praeteritum: 'Präteritum',
  perfekt: 'Perfekt',
  plusquamperfekt: 'Plusquamperfekt',
  futur1: 'Futur I',
  futur2: 'Futur II',
  konjunktiv2: 'Konjunktiv II',
  imperativ: 'Imperativ',
}

export const PERSON_NAMES: Record<Person, string> = {
  ich: 'ich',
  du: 'du',
  er: 'er / sie / es',
  wir: 'wir',
  ihr: 'ihr',
  sie: 'sie / Sie',
}

/** The imperative has no subject to put before a gap, so it is only listed in the table. */
export const QUESTION_TENSES: Tense[] = TENSES.filter((tense) => tense !== 'imperativ')

/** "er" and "sie" get names, so that the sentence says which one is meant. */
const SUBJECTS: Record<Person, string> = {
  ich: 'Ich',
  du: 'Du',
  er: 'Paul',
  wir: 'Wir',
  ihr: 'Ihr',
  sie: 'Anna und Paul',
}

/** Verbs that also have correct regular forms, or take either auxiliary in some regions. */
const HAS_REGULAR_FORMS = /(senden|wenden|backen|hängen|saugen|schaffen|bewegen|erschrecken)$/
const TAKES_BOTH_AUXILIARIES = /(liegen|sitzen|stehen|hängen|schwimmen|fahren|fliegen|laufen|tauchen|surfen|joggen|reiten)$/

export function getVerb(word: Word): Verb | undefined {
  return word.pos === 'verb' ? verbs[word.id] : undefined
}

/** Separable verbs; prefixes written as words of their own, as in "Rad fahren", do not count. */
export function isSeparable({ prefix }: Verb): boolean {
  return prefix !== undefined && !prefix.endsWith(' ')
}

/** The tenses a review asks: more of them in the higher boxes. */
export function getTensesForBox(box: Box): Tense[] {
  if (box <= 3) return ['praesens']
  if (box === 4) return ['praesens', 'perfekt', 'praeteritum']
  return ['praesens', 'perfekt', 'praeteritum', 'plusquamperfekt', 'futur1', 'futur2']
}

/** A form with the reflexive pronoun after the finite verb, as in "habe mich gefreut". */
export function formatForm(verb: Verb, person: Person, [finite, rest]: VerbForm): string {
  return [finite, reflexivePronoun(verb, person), rest].filter(Boolean).join(' ')
}

/** The same verb as if nothing about it were irregular. */
function regularised({ prefix, reflexive, aux, frame }: Verb): Verb {
  return { prefix, reflexive, aux, frame }
}

/** Whether a form differs from what the rules give for the infinitive. */
export function isIrregularForm(
  verb: Verb,
  infinitive: string,
  tense: Tense,
  person: Person,
): boolean {
  const form = conjugate(verb, infinitive, tense)[person]
  const rule = conjugate(regularised(verb), infinitive, tense)[person]
  // The rules alone cannot make the forms of the Konjunktiv II or the imperative of "sein".
  return form !== undefined && form.join(' ') !== rule?.join(' ')
}

const VOWELS = /äu|au|ei|ie|eu|[aeiouäöü]/g

/** What happens to the stem in the present tense, such as "a → ä". */
export function getVowelChange(verb: Verb, infinitive: string): string | null {
  const forms = conjugate(verb, infinitive, 'praesens')
  const rules = conjugate(regularised(verb), infinitive, 'praesens')
  const changed = forms.er?.[0]
  const rule = rules.er?.[0]
  if (!changed || !rule || changed === rule) return null
  const before = rule.match(VOWELS) ?? []
  const after = changed.match(VOWELS) ?? []
  const index = before.findIndex((vowel, position) => vowel !== after[position])
  return index >= 0 && after[index] ? `${before[index]} → ${after[index]}` : null
}

export interface Conjugation {
  tense: Tense
  person: Person
  subject: string
  /** The rest of the sentence, between the two parts of the form. */
  frame: string
  answer: VerbForm
  /** Three options in random order, one of them the answer. */
  choices: VerbForm[]
}

const label = (form: VerbForm) => form.join(' … ')

/** The wrong forms a learner could take for the right one, the likeliest first. */
function getMistakes(
  verb: Verb,
  infinitive: string,
  tense: Tense,
  person: Person,
  random: Random,
): VerbForm[] {
  const likely: VerbForm[] = []
  // "würde sein" is as correct as "wäre", so the Konjunktiv II has no regular mistake.
  if (tense !== 'konjunktiv2' && !HAS_REGULAR_FORMS.test(infinitive)) {
    const rule = conjugate(regularised(verb), infinitive, tense)[person]
    if (rule) likely.push(rule)
  }
  const isCompound = tense === 'perfekt' || tense === 'plusquamperfekt'
  if (isCompound && !TAKES_BOTH_AUXILIARIES.test(infinitive)) {
    const swapped = { ...verb, aux: verb.aux ? undefined : ('sein' as const) }
    const form = conjugate(swapped, infinitive, tense)[person]
    if (form) likely.push(form)
  }
  // The forms of the other persons; verbs of the third person only still need them.
  const all = conjugate({ ...verb, persons: undefined }, infinitive, tense)
  const others = PERSONS.filter((other) => other !== person).map((other) => all[other]!)
  return [...shuffle(likely, random), ...shuffle(others, random)]
}

/** A gap sentence with one of the tenses; `null` if the verb has none of them. */
export function createConjugation(
  verb: Verb,
  infinitive: string,
  tenses: Tense[],
  random: Random,
): Conjugation | null {
  const usable = tenses.filter((tense) => !verb.tenses || verb.tenses.includes(tense))
  if (usable.length === 0) return null
  const tense = usable[Math.floor(random() * usable.length)]
  const forms = conjugate(verb, infinitive, tense)
  const persons = verb.persons ? (['er'] as Person[]) : PERSONS.filter((person) => forms[person])
  const person = persons[Math.floor(random() * persons.length)]
  const answer = forms[person]!

  const choices = new Map([[label(answer), answer]])
  for (const mistake of getMistakes(verb, infinitive, tense, person, random)) {
    if (choices.size === 3) break
    choices.set(label(mistake), choices.get(label(mistake)) ?? mistake)
  }

  return {
    tense,
    person,
    subject: verb.subject ?? SUBJECTS[person],
    frame: practiceFrame(verb, person),
    answer,
    choices: shuffle([...choices.values()], random),
  }
}

export { label as formatChoice }

/** The full sentence of a question. */
export function getSentence({ subject, frame, answer: [finite, rest] }: Conjugation): string {
  return `${[subject, finite, frame, rest].filter(Boolean).join(' ')}.`
}

/** Such as "fahren · er fährt · fuhr · ist gefahren". */
export function describeVerb(verb: Verb, infinitive: string): string {
  return [infinitive, ...principalParts(verb, infinitive)].join(' · ')
}
