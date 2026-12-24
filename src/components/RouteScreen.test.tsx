import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import type { ProgressById } from '../logic/session'
import { makeLevels, makeProgress, makeVocabulary } from '../logic/testData'
import { RouteScreen } from './RouteScreen'
import { vocabulary as allWords } from '../data/vocabulary'
import { grammar } from '../data/grammar'
import { getTopics } from '../logic/grammarRound'

const noGrammar = {
  tab: 'words' as const,
  scores: {},
  onTab: () => {},
  onOpenTopic: () => {},
}
const chooseLevel = (level: string) =>
  fireEvent.change(screen.getByRole('combobox', { name: 'Seviye' }), { target: { value: level } })

function renderRoute(progress: ProgressById, closedSetId: string | null = null) {
  const onOpenSet = vi.fn()
  render(
    <RouteScreen
      vocabulary={makeVocabulary({ a: 5, b: 5, c: 5 })}
      progress={progress}
      focusHeading={false}
      closedSetId={closedSetId}
      {...noGrammar}
      onOpenSet={onOpenSet}
      onSettings={() => {}}
    />,
  )
  return onOpenSet
}

test('shows finished, started and new sets, all of which can be opened', () => {
  const known = ['a1', 'a2', 'a3', 'a4', 'a5', 'b1']
  const progress = Object.fromEntries(known.map((id) => [id, makeProgress({ box: 3 })]))
  const onOpenSet = renderRoute({ ...progress, b2: makeProgress() })

  expect(screen.getByText('1 / 3 set bitti')).toBeInTheDocument()

  const [finished, started, untouched] = screen.getAllByRole('listitem')
  expect(within(finished).getByText('Bitti')).toBeInTheDocument()
  expect(within(started).getByText('2 / 5 görüldü')).toBeInTheDocument()
  expect(
    within(started).getByRole('img', {
      name: '5 kelimeden 2 tanesi görüldü, 1 tanesi iyi biliniyor',
    }),
  ).toBeInTheDocument()
  expect(within(untouched).queryByText(/\/ 5/)).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'c kelimeleri' }))
  expect(onOpenSet).toHaveBeenCalledWith('c')
})

test('focuses the set that was closed', () => {
  renderRoute({}, 'b')

  expect(screen.getByRole('button', { name: 'b kelimeleri' })).toHaveFocus()
})

test('opens on the level of the new words and switches between the levels', () => {
  const known = ['a1', 'a2', 'a3']
  render(
    <RouteScreen
      vocabulary={makeLevels()}
      progress={Object.fromEntries(known.map((id) => [id, makeProgress()]))}
      focusHeading={false}
      closedSetId={null}
      {...noGrammar}
      onOpenSet={() => {}}
      onSettings={() => {}}
    />,
  )

  expect(screen.getByRole('combobox', { name: 'Seviye' })).toHaveValue('B1')
  expect(screen.getByText('b · 1 kelime A1–A2’den')).toBeInTheDocument()
  chooseLevel('A1–A2')

  expect(screen.getByRole('button', { name: 'a kelimeleri' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'b kelimeleri' })).not.toBeInTheDocument()
})

test('does not move the focus into the list again after a change of level', () => {
  render(
    <RouteScreen
      vocabulary={makeLevels()}
      progress={{}}
      focusHeading
      closedSetId="a"
      {...noGrammar}
      onOpenSet={() => {}}
      onSettings={() => {}}
    />,
  )
  chooseLevel('B1')
  chooseLevel('A1–A2')

  expect(screen.getByRole('button', { name: 'a kelimeleri' })).not.toHaveFocus()
})

test('shows the topics with their scores and marks the next one', () => {
  const [first, second] = getTopics(grammar)
  const onOpenTopic = vi.fn()
  render(
    <RouteScreen
      vocabulary={makeVocabulary({ a: 5 })}
      progress={{}}
      focusHeading={false}
      closedSetId={null}
      {...noGrammar}
      tab="grammar"
      scores={{ [first.id]: 9 }}
      onOpenTopic={onOpenTopic}
      onOpenSet={() => {}}
      onSettings={() => {}}
    />,
  )

  expect(screen.getByText(`1 / ${getTopics(grammar).length} konu bitti`)).toBeInTheDocument()
  const [done, next] = screen.getAllByRole('listitem')
  expect(done).toHaveTextContent('9 / 10')
  expect(next).toHaveTextContent('Sıradaki')
  fireEvent.click(screen.getByRole('button', { name: `${second.titleTr} konusu` }))
  expect(onOpenTopic).toHaveBeenCalledWith(second.id)
})

test('names the number of verbs of a set that has some', () => {
  const vocabulary = makeVocabulary({ a: 3, b: 3 })
  render(
    <RouteScreen
      vocabulary={{
        ...vocabulary,
        // A verb of the app, so that its forms are known.
        words: vocabulary.words.map((word) =>
          word.id === 'a1' ? { ...allWords.words.find((entry) => entry.de === 'gehen')!, setId: 'a' } : word,
        ),
      }}
      progress={{}}
      focusHeading={false}
      closedSetId={null}
      {...noGrammar}
      onOpenSet={() => {}}
      onSettings={() => {}}
    />,
  )

  const [withVerb, without] = screen.getAllByRole('listitem')
  expect(withVerb).toHaveTextContent('1 fiil · çekim pratiği')
  expect(without).not.toHaveTextContent('fiil')
})
