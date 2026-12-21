import type { Article, Word } from '../types'

/** An article in its colour. Every article in the app is shown with this component. */
export function ArticleLabel({ article }: { article: Article }) {
  return <span className={`article article-${article}`}>{article}</span>
}

/** A word with its article and, if requested, its plural in a neutral colour. */
export function WordLabel({ word, showPlural = false }: { word: Word; showPlural?: boolean }) {
  const { de, article, plural } = word
  // Plural-only nouns, such as "die Eltern", already show their plural.
  const isPluralOnly = article === 'die' && plural === de

  return (
    <span lang="de">
      {article && (
        <>
          <ArticleLabel article={article} />{' '}
        </>
      )}
      {de}
      {showPlural && plural && !isPluralOnly && <span className="plural"> · die {plural}</span>}
    </span>
  )
}
