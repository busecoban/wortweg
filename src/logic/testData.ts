import type { Vocabulary, Word, WordProgress } from '../types'

export function makeWord(id: string, changes: Partial<Word> = {}): Word {
  return {
    id,
    de: `de-${id}`,
    article: null,
    plural: null,
    pos: 'verb',
    tr: `tr-${id}`,
    sentence: 'Wir ___.',
    sentenceTr: '',
    setId: 'a',
    ...changes,
  }
}

/** Sets are named by their letters; words are named "a1", "a2" and so on. */
export function makeVocabulary(setSizes: Record<string, number>): Vocabulary {
  const setIds = Object.keys(setSizes)
  return {
    sets: setIds.map((id, index) => ({
      id,
      title: id,
      titleTr: id,
      order: index + 1,
      level: 'A1–A2' as const,
    })),
    words: setIds.flatMap((setId) =>
      Array.from({ length: setSizes[setId] }, (_, index) =>
        makeWord(`${setId}${index + 1}`, { setId }),
      ),
    ),
  }
}

export function makeProgress(changes: Partial<WordProgress> = {}): WordProgress {
  return {
    box: 1,
    dueDate: '2026-05-10',
    lapsed: false,
    learned: false,
    wrongCount: 0,
    wrongByType: { meaning: 0, article: 0, sentence: 0 },
    lastSeen: '2026-05-01',
    ...changes,
  }
}

/** Always returns the same sequence for the same seed. */
export function makeRandom(seed = 1) {
  // Spreads small seeds, which would otherwise all start with a number close to 0.
  let state = (seed * 1000003) % 2147483647
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

/** An A1–A2 set "a" and a B1 set "b" with three words each; "b" lists "a2" as known from before. */
export function makeLevels(): Vocabulary {
  const { sets, words } = makeVocabulary({ a: 3, b: 3 })
  return { sets: [sets[0], { ...sets[1], level: 'B1', earlier: ['a2'] }], words }
}
