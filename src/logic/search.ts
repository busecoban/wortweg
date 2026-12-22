import type { Word } from '../types'

/** Finds words by their German form, with or without the article, or by their meaning. */
export function searchWords(words: Word[], query: string): Word[] {
  const german = query.trim().toLocaleLowerCase('de')
  // Turkish has its own lower case for "I" and "İ".
  const turkish = query.trim().toLocaleLowerCase('tr')

  return words.filter((word) => {
    const form = word.article ? `${word.article} ${word.de}` : word.de
    return (
      form.toLocaleLowerCase('de').includes(german) ||
      word.tr.toLocaleLowerCase('tr').includes(turkish)
    )
  })
}
