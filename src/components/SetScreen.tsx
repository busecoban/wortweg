import { useState } from 'react'
import { grammar } from '../data/grammar'
import { getSetDeck } from '../logic/cards'
import { getNextTopic } from '../logic/grammarRound'
import { getEarlierWords } from '../logic/levels'
import { getPracticeWords } from '../logic/practice'
import { getFollowUps, isNewWordsPaused } from '../logic/session'
import { getStage, STAGE_NAMES, type Stage } from '../logic/stages'
import { describeVerb, getVerb } from '../logic/verbs'
import type { StoredData } from '../storage'
import type { LocalDate, Vocabulary, Word, WordSet } from '../types'
import { ScreenHeader } from './ScreenHeader'
import { WordLabel } from './WordLabel'
import { WordPage } from './WordPage'

const STAGES: Stage[] = ['learning', 'known', 'learned', 'new']

interface SetScreenProps {
  set: WordSet
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  onLearn: (words: Word[]) => void
  onPractise: () => void
  onPractiseVerb: (wordId: string) => void
  /** Practises every verb of the set. */
  onPractiseVerbs: () => void
  onOpenTopic: (topicId: string) => void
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
  onPractiseVerb,
  onPractiseVerbs,
  onOpenTopic,
  onCards,
  onClose,
  onSettings,
}: SetScreenProps) {
  const words = vocabulary.words.filter((word) => word.setId === set.id)
  const verbs = words.filter((word) => getVerb(word))
  const nextTopic = getNextTopic(grammar, data.grammarScores ?? {})
  const [openVerb, setOpenVerb] = useState<Word | null>(null)
  /** The verb whose page was just closed; its row gets the focus back. */
  const [closedVerbId, setClosedVerbId] = useState<string>()
  const unseen = words.filter((word) => data.progress[word.id] === undefined)
  // Words of this set whose first day was interrupted. The daily task does not ask them.
  const unfinished = getFollowUps(words, data.progress, today).filter(
    (word) => data.progress[word.id].firstDay?.extra,
  )
  const toLearn = [...unseen, ...unfinished]
  const earlier = getEarlierWords(set, vocabulary).filter((word) => data.progress[word.id])
  const seenCount = getPracticeWords('mixed', vocabulary, data.progress, set.id).length

  if (openVerb) {
    return (
      <WordPage
        word={openVerb}
        set={set}
        entry={data.progress[openVerb.id]}
        onOpenSet={() => setOpenVerb(null)}
        onPractiseVerb={onPractiseVerb}
        onClose={() => setOpenVerb(null)}
      />
    )
  }

  return (
    <main>
      {/* The heading takes the focus, and the scroll position, when the page opens. */}
      <ScreenHeader
        title={set.titleTr}
        aside={<span lang="de">{set.title}</span>}
        focus={!closedVerbId}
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

      {verbs.length > 0 && (
        <section className="panel settings-panel">
          <h2 className="word-list-title">Bu setin fiilleri · {verbs.length} fiil</h2>
          <ul className="my-words">
            {verbs.map((word) => (
              <li key={word.id}>
                <button
                  type="button"
                  autoFocus={word.id === closedVerbId}
                  onClick={() => {
                    setClosedVerbId(word.id)
                    setOpenVerb(word)
                  }}
                >
                  <span className="word-text">
                    <span lang="de">{word.de}</span>
                    <span lang="de">
                      {describeVerb(getVerb(word)!, word.de).replace(/^[^·]*· /, '')}
                    </span>
                    <span>{word.tr}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="secondary-button" onClick={onPractiseVerbs}>
            Bu fiillerin çekimini pratik et
          </button>
        </section>
      )}

      {nextTopic && (
        <div className="deck-list">
          <button type="button" className="deck" onClick={() => onOpenTopic(nextTopic.id)}>
            <span className="deck-note">Sıradaki gramer</span>
            <span className="deck-title">{nextTopic.titleTr}</span>{' '}
            <span className="deck-note">{nextTopic.questions.length} soru</span>
          </button>
        </div>
      )}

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
