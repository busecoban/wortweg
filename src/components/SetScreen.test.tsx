import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import type { ProgressById } from '../logic/session'
import { makeLevels, makeProgress, makeVocabulary } from '../logic/testData'
import { grammar } from '../data/grammar'
import { vocabulary as allWords } from '../data/vocabulary'
import { getTopics } from '../logic/grammarRound'
import { createData } from '../storage'
import type { DailyState } from '../types'
import { SetScreen } from './SetScreen'

const today = '2026-05-10'
const vocabulary = makeVocabulary({ a: 4, b: 3 })

const noVerbs = { onPractiseVerb: () => {}, onPractiseVerbs: () => {}, onOpenTopic: () => {} }

function renderSet(progress: ProgressById, daily: Partial<DailyState> = {}) {
  const onLearn = vi.fn()
  const onPractise = vi.fn()
  render(
    <SetScreen
      set={vocabulary.sets[0]}
      vocabulary={vocabulary}
      data={{
        version: 1,
        progress,
        settings: { newPerDay: 10 },
        daily: { date: today, newIntroducedToday: 0, ...daily },
      }}
      today={today}
      onLearn={onLearn}
      onPractise={onPractise}
      {...noVerbs}
      onClose={() => {}}
      onCards={() => {}}
      onSettings={() => {}}
    />,
  )
  return { onLearn, onPractise }
}

const getGroups = () =>
  screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
const getWords = () => screen.getAllByRole('listitem').map((item) => item.textContent)

test('lists the words of the set by how well they are known', () => {
  renderSet({
    a1: makeProgress({ box: 5, learned: true }),
    a2: makeProgress({ box: 3 }),
    a3: makeProgress({ box: 2 }),
  })

  expect(screen.getByRole('heading', { name: 'a' })).toHaveFocus()
  expect(getGroups()).toEqual([
    'Öğreniliyor · 1 kelime',
    'İyi bilinen · 1 kelime',
    'Öğrenildi · 1 kelime',
    'Yeni · 1 kelime',
  ])
  expect(getWords()).toEqual(['de-a3tr-a3', 'de-a2tr-a2', 'de-a1tr-a1', 'de-a4tr-a4'])
})

test('offers to learn the new words and to practise the seen ones', () => {
  const { onLearn, onPractise } = renderSet({ a1: makeProgress() })

  fireEvent.click(screen.getByRole('button', { name: 'Yeni kelimelerini öğren (3)' }))
  fireEvent.click(screen.getByRole('button', { name: 'Bu seti pratik et (1)' }))

  expect(onLearn.mock.calls[0][0].map((word: { id: string }) => word.id)).toEqual([
    'a2',
    'a3',
    'a4',
  ])
  expect(onPractise).toHaveBeenCalledOnce()
})

test('has nothing to practise before the first word of the set', () => {
  renderSet({})

  expect(screen.queryByRole('button', { name: /pratik et/ })).not.toBeInTheDocument()
})

test('has nothing to learn when all words were asked', () => {
  const seen = makeProgress()
  renderSet({ a1: seen, a2: seen, a3: seen, a4: seen })

  expect(screen.queryByRole('button', { name: /öğren/ })).not.toBeInTheDocument()
})

test('warns after a backlog that more words add to the load', () => {
  renderSet({}, { newPaused: true })

  expect(screen.getByText(/yükü artırır/)).toBeInTheDocument()
})

test('offers to continue words of the set whose first day was interrupted', () => {
  const open = makeProgress({
    box: 2,
    lastSeen: today,
    firstDay: { types: ['sentence'], extra: true },
  })
  const { onLearn } = renderSet({ a1: open, a2: open, a3: makeProgress(), a4: makeProgress() })

  fireEvent.click(screen.getByRole('button', { name: 'Yeni kelimelerine devam et (2)' }))

  expect(onLearn.mock.calls[0][0].map((word: { id: string }) => word.id)).toEqual(['a1', 'a2'])
})

test('lists the words of an earlier level that were seen, apart from the others', () => {
  const levels = makeLevels()
  render(
    <SetScreen
      set={{ ...levels.sets[1], earlier: ['a2', 'a3'] }}
      vocabulary={levels}
      data={{ ...createData(today), progress: { a2: makeProgress() } }}
      today={today}
      onLearn={() => {}}
      onPractise={() => {}}
      {...noVerbs}
      onClose={() => {}}
      onCards={() => {}}
      onSettings={() => {}}
    />,
  )

  const panel = screen.getByRole('heading', { name: 'A1–A2’de gördüklerin · 1 kelime' })
  expect(panel.closest('section')).toHaveTextContent('de-a2')
  expect(panel.closest('section')).not.toHaveTextContent('de-a3')
})

test('lists the verbs of the set, opens their page and names the next topic', () => {
  const gehen = { ...allWords.words.find((entry) => entry.de === 'gehen')!, setId: 'a' }
  const onPractiseVerbs = vi.fn()
  const onOpenTopic = vi.fn()
  render(
    <SetScreen
      set={vocabulary.sets[0]}
      vocabulary={{ ...vocabulary, words: [...vocabulary.words, gehen] }}
      data={createData(today)}
      today={today}
      onLearn={() => {}}
      onPractise={() => {}}
      {...noVerbs}
      onPractiseVerbs={onPractiseVerbs}
      onOpenTopic={onOpenTopic}
      onClose={() => {}}
      onCards={() => {}}
      onSettings={() => {}}
    />,
  )
  const row = () => screen.getByRole('button', { name: /^gehen/ })

  expect(screen.getByRole('heading', { name: 'Bu setin fiilleri · 1 fiil' })).toBeInTheDocument()
  fireEvent.click(row())
  expect(screen.getByRole('heading', { name: 'gehen' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Geri' }))
  expect(row()).toHaveFocus()

  fireEvent.click(screen.getByRole('button', { name: 'Bu fiillerin çekimini pratik et' }))
  expect(onPractiseVerbs).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button', { name: /Sıradaki gramer/ }))
  expect(onOpenTopic).toHaveBeenCalledWith(getTopics(grammar)[0].id)
})
