import type { Word } from '../types'

/**
 * Finds words by their German form, its plural or their meaning. Umlauts and other marks can be
 * left out, so "hauser" finds "Häuser". Exact matches come first, then words that start with the
 * query.
 */
export function searchWords(words: Word[], query: string): Word[] {
  const wanted = fold(query.trim())
  if (wanted === '') return []
  const exact: Word[] = []
  const starting: Word[] = []
  const containing: Word[] = []

  for (const word of words) {
    const { article, de, plural, tr } = word
    const forms = [
      de,
      article ? `${article} ${de}` : '',
      plural ?? '',
      plural ? `die ${plural}` : '',
      tr,
    ].map(fold)
    if (forms.includes(wanted)) exact.push(word)
    else if (forms.some((form) => form.startsWith(wanted))) starting.push(word)
    else if (forms.some((form) => form.includes(wanted))) containing.push(word)
  }
  return [...exact, ...starting, ...containing]
}

/** Lower case without marks. German and Turkish differ only in "I", so it is folded away. */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/ı/g, 'i')
    .replace(/ß/g, 'ss')
}
