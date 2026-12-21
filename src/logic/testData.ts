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
    sets: setIds.map((id, index) => ({ id, title: id, titleTr: id, order: index + 1 })),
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
