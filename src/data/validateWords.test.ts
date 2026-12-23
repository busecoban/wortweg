import { describe, expect, test } from 'vitest'
import type { PartOfSpeech, Vocabulary, Word } from '../types'
import { validateWords } from './validateWords'

function makeWord(id: string, pos: PartOfSpeech = 'noun'): Word {
  return {
    id,
    de: id,
    article: pos === 'noun' ? 'das' : null,
    plural: null,
    pos,
    tr: `meaning of ${id}`,
    sentence: 'Hier ist ein ___.',
    sentenceTr: 'Turkish translation',
    setId: 'home',
  }
}

function makeWords(pos: PartOfSpeech, count: number): Word[] {
  return Array.from({ length: count }, (_, index) => makeWord(`${pos}-${index + 1}`, pos))
}

/** One set with 15 words: 9 nouns, 3 verbs and 3 adjectives. */
function makeVocabulary(): Vocabulary {
  return {
    sets: [{ id: 'home', title: 'Wohnen', titleTr: 'Ev', order: 1, level: 'A1–A2' }],
    words: [...makeWords('noun', 9), ...makeWords('verb', 3), ...makeWords('adj', 3)],
  }
}

/** The valid vocabulary with some fields of its first word (a noun) replaced. */
function withFirstWord(changes: Partial<Word>): Vocabulary {
  const { sets, words } = makeVocabulary()
  return { sets, words: [{ ...words[0], ...changes }, ...words.slice(1)] }
}

test('accepts a valid vocabulary', () => {
  expect(validateWords(makeVocabulary())).toEqual([])
})

describe('ids', () => {
  test('reports a duplicate word id once', () => {
    const vocabulary = makeVocabulary()
    vocabulary.words[1].id = 'noun-1'
    vocabulary.words[2].id = 'noun-1'

    expect(validateWords(vocabulary)).toEqual(['Word id "noun-1" is used more than once'])
  })

  test('reports a duplicate set id', () => {
    const vocabulary = makeVocabulary()
    vocabulary.sets.push({ ...vocabulary.sets[0], order: 2 })

    expect(validateWords(vocabulary)).toEqual(['Set id "home" is used more than once'])
  })
})

describe('articles', () => {
  test('reports a noun without an article', () => {
    expect(validateWords(withFirstWord({ article: null }))).toEqual([
      'Word "noun-1" is a noun and needs the article der, die or das',
    ])
  })

  test('reports a noun with an invalid article', () => {
    // JSON data is not checked by the compiler, so a wrong value can reach the validator.
    expect(validateWords(withFirstWord({ article: 'dem' as Word['article'] }))).toEqual([
      'Word "noun-1" is a noun and needs the article der, die or das',
    ])
  })

  test('reports an article on a word that is not a noun', () => {
    const vocabulary = makeVocabulary()
    vocabulary.words.find((word) => word.id === 'verb-1')!.article = 'die'

    expect(validateWords(vocabulary)).toEqual([
      'Word "verb-1" is not a noun, so its article must be null',
    ])
  })
})

describe('sentence gap', () => {
  test.each([
    ['no gap', 'Hier ist ein Haus.'],
    ['two gaps', 'Hier ist ein ___ und ein ___.'],
    ['a gap that is too short', 'Hier ist ein __.'],
    ['a gap that is too long', 'Hier ist ein ____.'],
  ])('reports %s', (_, sentence) => {
    expect(validateWords(withFirstWord({ sentence }))).toEqual([
      'Word "noun-1" needs a sentence with exactly one ___ gap',
    ])
  })
})

describe('sentence start', () => {
  const withVerb = (sentence: string): Vocabulary => {
    const { sets, words } = makeVocabulary()
    return {
      sets,
      words: words.map((word) => (word.id === 'verb-1' ? { ...word, sentence } : word)),
    }
  }

  test.each([
    ['the first sentence', '___ wir heute?'],
    ['a second sentence', 'Es ist spät. ___ wir jetzt?'],
    ['an answer after a dash', 'Was machst du? – ___ gern.'],
  ])('reports a lower-case word at the start of %s', (_, sentence) => {
    expect(validateWords(withVerb(sentence))).toEqual([
      'Word "verb-1" is written in lower case and must not start a sentence',
    ])
  })

  test('accepts a noun at the start of a sentence', () => {
    expect(validateWords(withFirstWord({ sentence: '___ ist schön.' }))).toEqual([])
  })
})

describe('gap', () => {
  test.each(['Er ist ein ___r.', 'Ich habe ein Haus___.'])('reports letters in "%s"', (sentence) => {
    expect(validateWords(withFirstWord({ sentence }))).toEqual([
      'Word "noun-1" must not have letters attached to the gap',
    ])
  })
})

describe('sets', () => {
  test('reports a word in an unknown set', () => {
    const vocabulary = makeVocabulary()
    vocabulary.words.push({ ...makeWord('extra'), setId: 'missing' })

    expect(validateWords(vocabulary)).toEqual([
      'Word "extra" belongs to the unknown set "missing"',
    ])
  })

  test.each([15, 25])('accepts a set with %i words', (count) => {
    expect(validateWords({ ...makeVocabulary(), words: makeWords('noun', count) })).toEqual([])
  })

  test.each([0, 14, 26])('reports a set with %i words', (count) => {
    expect(validateWords({ ...makeVocabulary(), words: makeWords('noun', count) })).toEqual([
      `Set "home" has ${count} words, but needs 15 to 25`,
    ])
  })

  test('counts the words of each set separately', () => {
    const { sets, words } = makeVocabulary()
    const travelWords = makeWords('noun', 14).map((word) => ({
      ...word,
      id: `travel-${word.id}`,
      setId: 'travel',
    }))

    expect(
      validateWords({
        sets: [...sets, { id: 'travel', title: 'Reisen', titleTr: 'Seyahat', order: 2, level: 'A1–A2' }],
        words: [...words, ...travelWords],
      }),
    ).toEqual(['Set "travel" has 14 words, but needs 15 to 25'])
  })

  test('reports a part of speech with fewer than three words', () => {
    const words = [...makeWords('noun', 13), ...makeWords('verb', 2)]

    expect(validateWords({ ...makeVocabulary(), words })).toEqual([
      'Set "home" has too few words of type "verb": 2, but needs at least 3',
    ])
  })
})

test('reports every problem, not only the first one', () => {
  const vocabulary = withFirstWord({ article: null, sentence: 'Kein Platz.' })

  expect(validateWords(vocabulary)).toHaveLength(2)
})

describe('levels', () => {
  const withSet = (changes: object) => {
    const { sets, words } = makeVocabulary()
    return { sets: [{ ...sets[0], ...changes }], words } as Vocabulary
  }

  test('reports a set without a level', () => {
    expect(validateWords(withSet({ level: undefined }))).toEqual(['Set "home" needs a level'])
  })

  test('reports an A1–A2 set after a B1 set', () => {
    const { sets, words } = makeVocabulary()
    const b1 = { ...sets[0], id: 'later', order: 0, level: 'B1' as const }

    expect(validateWords({ sets: [...sets, b1], words })).toContain(
      'Set "home" is A1–A2 and must come before the B1 sets',
    )
  })

  test('reports a reference to a word that is not from an earlier level', () => {
    expect(validateWords(withSet({ level: 'B1', earlier: ['noun-1'] }))).toEqual([
      'Set "home" refers to "noun-1", which is not an earlier word',
    ])
  })
})
