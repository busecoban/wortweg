import { useState, type ReactNode } from 'react'
import { grammar } from '../data/grammar'
import { addDays } from '../logic/dates'
import { getNextTopic, getTopics } from '../logic/grammarRound'
import { getPracticeWords, PRACTICE_ROUND_SIZE } from '../logic/practice'
import type { StoredData } from '../storage'
import type {
  CardFront,
  LocalDate,
  PracticeMode,
  PracticeResult,
  Vocabulary,
  Word,
  WordSet,
} from '../types'
import { CardPicker } from './CardPicker'
import { ScreenHeader } from './ScreenHeader'
import { ArticleLabel } from './WordLabel'

const MODE_NAMES: Record<PracticeMode, string> = {
  mixed: 'Karışık',
  meaning: 'Anlam',
  article: 'Artikel',
  sentence: 'Cümle',
  plural: 'Çoğul',
  conjugation: 'Fiil çekimi',
  hard: 'Zorlandıklarım',
}

const TILES: { mode: PracticeMode; title: ReactNode; unit: string }[] = [
  { mode: 'meaning', title: 'Anlam', unit: 'kelime' },
  {
    mode: 'article',
    title: (
      <span lang="de">
        <ArticleLabel article="der" />/<ArticleLabel article="die" />/
        <ArticleLabel article="das" />
      </span>
    ),
    unit: 'isim',
  },
  { mode: 'sentence', title: 'Cümle', unit: 'kelime' },
  { mode: 'plural', title: 'Çoğul', unit: 'isim' },
  { mode: 'conjugation', title: 'Fiil çekimi', unit: 'fiil' },
  { mode: 'hard', title: 'Zorlandıklarım', unit: 'kelime' },
]

interface PracticeScreenProps {
  vocabulary: Vocabulary
  data: StoredData
  today: LocalDate
  focusHeading: boolean
  onStart: (mode: PracticeMode) => void
  onSettings: () => void
  onCards: (words: Word[]) => void
  onCardFront: (front: CardFront) => void
  /** Opens a grammar topic, or the list of topics without one. */
  onGrammar: (topicId?: string) => void
}

/** Every practice round starts with one tap. */
export function PracticeScreen({
  vocabulary,
  data,
  today,
  focusHeading,
  onStart,
  onSettings,
  onCards,
  onCardFront,
  onGrammar,
}: PracticeScreenProps) {
  const nextTopic = getNextTopic(grammar, data.grammarScores ?? {})
  const [isPickingCards, setPickingCards] = useState(false)

  const count = (mode: PracticeMode) => getPracticeWords(mode, vocabulary, data.progress).length
  const seenCount = count('mixed')
  const last = data.lastPractice

  if (isPickingCards) {
    return (
      <CardPicker
        vocabulary={vocabulary}
        data={data}
        today={today}
        onStart={onCards}
        onFront={onCardFront}
        onClose={() => setPickingCards(false)}
      />
    )
  }

  return (
    <main>
      <ScreenHeader title="Pratik" focus={focusHeading} onSettings={onSettings} />

      <button
        type="button"
        className="practice-mixed"
        disabled={seenCount === 0}
        onClick={() => onStart('mixed')}
      >
        <span className="practice-mixed-title">Karışık pratik</span>{' '}
        <span>
          {seenCount === 0
            ? 'Önce Bugün ekranında birkaç kelime öğren.'
            : `${Math.min(PRACTICE_ROUND_SIZE, seenCount)} soru · bütün soru türleri karışık`}
        </span>
      </button>

      <h2 className="practice-heading">Tek konuya odaklan</h2>
      <div className="practice-tiles">
        {TILES.map(({ mode, title, unit }) => (
          <button
            key={mode}
            type="button"
            className="practice-tile"
            disabled={count(mode) === 0}
            onClick={() => onStart(mode)}
          >
            <span className="practice-tile-title">{title}</span>{' '}
            <span className="practice-tile-count">
              {count(mode)} {unit}
            </span>
          </button>
        ))}
      </div>

      <h2 className="practice-heading">Kartlar</h2>
      <button type="button" className="deck" onClick={() => setPickingCards(true)}>
        <span className="deck-title">Kartlara bak</span>{' '}
        <span className="deck-note">{seenCount} kelime</span>
        <span className="deck-note">Soru yok: kelimeyi gör, çevir, sonrakine geç.</span>
      </button>

      <h2 className="practice-heading">Gramer</h2>
      <div className="deck-list deck-inline">
        {nextTopic && (
          <button type="button" className="deck" onClick={() => onGrammar(nextTopic.id)}>
            <span className="deck-title">{nextTopic.titleTr}</span>{' '}
            <span className="deck-note">Sıradaki konu</span>
          </button>
        )}
        <button type="button" className="secondary-button" onClick={() => onGrammar()}>
          Bütün konular ({getTopics(grammar).length})
        </button>
      </div>

      {last && (
        <p className="practice-last">
          <span>
            Son tur: {describeRound(last, vocabulary.sets)}, {describeDay(last.date, today)}
          </span>{' '}
          <strong>
            {last.correct} / {last.total}
          </strong>
        </p>
      )}
      <p className="home-hint">Pratik cevapları günlük tekrarlarını ve kutuları değiştirmez.</p>
    </main>
  )
}

function describeRound({ mode, setId }: PracticeResult, sets: WordSet[]): string {
  return sets.find((set) => set.id === setId)?.titleTr ?? MODE_NAMES[mode]
}

function describeDay(date: LocalDate, today: LocalDate): string {
  if (date === today) return 'bugün'
  if (date === addDays(today, -1)) return 'dün'
  return new Date(`${date}T12:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
}
