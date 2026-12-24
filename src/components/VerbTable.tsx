import { useState } from 'react'
import { conjugate, PERSONS, TENSES, type Verb } from '../logic/conjugate'
import {
  formatForm,
  getVowelChange,
  isIrregularForm,
  PERSON_NAMES,
  TENSE_NAMES,
} from '../logic/verbs'

/** All forms of a verb, one tense at a time. */
export function VerbTable({ verb, infinitive }: { verb: Verb; infinitive: string }) {
  const tenses = TENSES.filter((tense) => !verb.tenses || verb.tenses.includes(tense)).filter(
    (tense) => Object.keys(conjugate(verb, infinitive, tense)).length > 0,
  )
  const [tense, setTense] = useState(tenses[0])
  const forms = conjugate(verb, infinitive, tense)
  const persons = PERSONS.filter((person) => forms[person])
  const change = tense === 'praesens' ? getVowelChange(verb, infinitive) : null
  const hasIrregular = persons.some((person) => isIrregularForm(verb, infinitive, tense, person))

  return (
    <>
      <div className="tense-chips" role="group" aria-label="Zaman">
        {tenses.map((entry) => (
          <button
            key={entry}
            type="button"
            lang="de"
            aria-pressed={entry === tense}
            onClick={() => setTense(entry)}
          >
            {TENSE_NAMES[entry]}
          </button>
        ))}
      </div>
      <ul className="verb-forms">
        {persons.map((person) => {
          const form = formatForm(verb, person, forms[person]!)
          return (
            <li key={person}>
              <span lang="de">
                {tense === 'imperativ' && person === 'sie' ? 'Sie' : PERSON_NAMES[person]}
              </span>
              <span lang="de">
                {isIrregularForm(verb, infinitive, tense, person) ? <b>{form}</b> : form}
              </span>
            </li>
          )
        })}
      </ul>
      {hasIrregular && (
        <p className="home-hint">
          Kalın: kurala uymayan biçimler{change && ` (${change})`}.
        </p>
      )}
    </>
  )
}
