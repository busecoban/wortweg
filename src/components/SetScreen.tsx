import { getSetDeck } from '../logic/cards'
import { getEarlierWords } from '../logic/levels'
import { getPracticeWords } from '../logic/practice'
import { getFollowUps, isNewWordsPaused } from '../logic/session'
import { getStage, STAGE_NAMES, type Stage } from '../logic/stages'
import type { StoredData } from '../storage'
import type { LocalDate, Vocabulary, Word, WordSet } from '../types'
import { ScreenHeader } from './ScreenHeader'
import { WordLabel } from './WordLabel'

const STAGES: Stage[] = ['learning', 'known', 'learned', 'new']

interface SetScreenProps {
  set: WordSet
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  onLearn: (words: Word[]) => void
  onPractise: () => void
  onCards: (words: Word[]) => void
  onClose: () => void
  onSettings: () => void
}

/** The words of one set, with the ways to learn and to practise them. */
export function SetScreen({
  set,
  vocabulary,
  data,
  today,
  onLearn,
  onPractise,
  onCards,
  onClose,
  onSettings,
}: SetScreenProps) {
  const words = vocabulary.words.filter((word) => word.setId === set.id)
  const unseen = words.filter((word) => data.progress[word.id] === undefined)
  // Words of this set whose first day was interrupted. The daily task does not ask them.
  const unfinished = getFollowUps(words, data.progress, today).filter(
    (word) => data.progress[word.id].firstDay?.extra,
  )
  const toLearn = [...unseen, ...unfinished]
  const earlier = getEarlierWords(set, vocabulary).filter((word) => data.progress[word.id])
  const seenCount = getPracticeWords('mixed', vocabulary, data.progress, set.id).length

  return (
    <main>
      {/* The heading takes the focus, and the scroll position, when the page opens. */}
      <ScreenHeader
        title={set.titleTr}
        aside={<span lang="de">{set.title}</span>}
        focus
        onSettings={onSettings}
      />

      <div className="set-actions">
        {toLearn.length > 0 && (
          <>
            <button type="button" className="primary-button" onClick={() => onLearn(toLearn)}>
              {unseen.length > 0
                ? `Yeni kelimelerini öğren (${unseen.length})`
                : `Yeni kelimelerine devam et (${unfinished.length})`}
            </button>
            <p className="home-hint">
              {isNewWordsPaused(data.progress, data.daily, today)
                ? 'Tekrarların birikmişti. Yeni kelime almak yükü artırır.'
                : 'Günlük yeni kelime sayısına eklenmez. Bugün ekranı bu kelimeleri atlar.'}
            </p>
          </>
        )}
        {seenCount > 0 && (
          <>
            <button type="button" className="secondary-button" onClick={onPractise}>
              Bu seti pratik et ({seenCount})
            </button>
            <p className="home-hint">
              Gördüğün {seenCount} kelimeden karışık sorular. İlerlemeni değiştirmez.
            </p>
          </>
        )}
        <button
          type="button"
          className="secondary-button"
          onClick={() => onCards(getSetDeck(set.id, vocabulary))}
        >
          Kartlara bak
        </button>
        <button type="button" className="secondary-button set-back" onClick={onClose}>
          Rotaya dön
        </button>
      </div>

      {earlier.length > 0 && (
        <section className="panel">
          <h2 className="word-list-title">A1–A2’de gördüklerin · {earlier.length} kelime</h2>
          <ul className="word-list">
            {earlier.map((word) => (
              <li key={word.id}>
                <WordLabel word={word} />
                <span>{word.tr}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {STAGES.map((stage) => {
        const stageWords = words.filter((word) => getStage(data.progress[word.id]) === stage)
        if (stageWords.length === 0) return null
        return (
          <section key={stage} className="panel">
            <h2 className="word-list-title">
              {STAGE_NAMES[stage]} · {stageWords.length} kelime
            </h2>
            <ul className="word-list">
              {stageWords.map((word) => (
                <li key={word.id}>
                  <WordLabel word={word} />
                  <span>{word.tr}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </main>
  )
}
