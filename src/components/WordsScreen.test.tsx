import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import type { ProgressById } from '../logic/session'
import { makeLevels, makeProgress, makeVocabulary } from '../logic/testData'
import { PAGE_SIZE, WordsScreen } from './WordsScreen'

const today = '2026-05-10'

const onOpenSet = vi.fn()

function renderWords(progress: ProgressById, size = 6) {
  render(
    <WordsScreen
      vocabulary={makeVocabulary({ a: size })}
      progress={progress}
      today={today}
      focusHeading={false}
      onSettings={() => {}}
      onOpenSet={onOpenSet}
      onPractiseVerb={() => {}}
    />,
  )
}

const getDays = () => screen.queryAllByRole('heading', { level: 2 }).map((h) => h.textContent)
const getWords = () => screen.queryAllByRole('listitem').map((item) => item.textContent)
const click = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const search = (query: string) =>
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: query } })

const progress = {
  a1: makeProgress({ lastSeen: '2026-05-01' }),
  a2: makeProgress({ lastSeen: today, wrongCount: 2 }),
  a3: makeProgress({ lastSeen: '2026-05-09' }),
  a4: makeProgress({ box: 3, lastSeen: today }),
  a5: makeProgress({ box: 5, learned: true, lastSeen: today }),
}

test('lists the words that are being learned, the last seen first', () => {
  renderWords(progress)

  expect(screen.getByText('5 kelime')).toBeInTheDocument()
  expect(getDays()).toEqual(['Bugün', 'Dün', '1 Mayıs'])
  expect(getWords()).toEqual([
    'de-a2tr-a2Kutu 1 · 2 yanlış',
    'de-a3tr-a3Kutu 1',
    'de-a1tr-a1Kutu 1',
  ])
})

test('filters by how well the words are known', () => {
  renderWords(progress)

  click(/^Zorlandıklarım 1/)
  expect(getWords()).toEqual(['de-a2tr-a2Kutu 1 · 2 yanlış'])
  click(/^İyi bilinen 1/)
  expect(getWords()).toEqual(['de-a4tr-a4Kutu 3'])
  click(/^Öğrenildi 1/)
  expect(getWords()).toEqual(['de-a5tr-a5Öğrenildi'])
})

test('searches every word, whatever the filter, the seen ones first', () => {
  renderWords(progress)

  search('de-a')
  expect(getDays()).toEqual(['Gördüklerin', 'Henüz görmediklerin'])
  expect(getWords().at(-1)).toBe('de-a6tr-a6görmedin')

  search('xyz')
  expect(screen.getByText('Uygulamada yok.')).toBeInTheDocument()
})

test('opens the set of a word', () => {
  renderWords({ a1: makeProgress() })

  click(/de-a1/)
  click(/^Seti aç/)

  expect(onOpenSet).toHaveBeenCalledWith('a')
})

test('shows older words on request', () => {
  const size = PAGE_SIZE + 2
  const many = makeVocabulary({ a: size }).words
  renderWords(Object.fromEntries(many.map((word) => [word.id, makeProgress()])), size)
  expect(getWords()).toHaveLength(PAGE_SIZE)

  click(/^Daha eski 2 kelimeyi göster/)

  expect(getWords()).toHaveLength(size)
  expect(screen.queryByRole('button', { name: /^Daha eski/ })).not.toBeInTheDocument()
})

test('lists every word from A to Z, seen or not', () => {
  renderWords({ a2: makeProgress() })

  click(/^Hepsi 6/)

  expect(getWords()).toHaveLength(6)
  expect(getWords().slice(0, 2)).toEqual(['de-a1tr-a1görmedin', 'de-a2tr-a2Kutu 1'])
  expect(getDays()).toEqual([])
})

test('shows the rest of all words on request', () => {
  const size = PAGE_SIZE + 2
  renderWords({}, size)
  expect(getWords()).toHaveLength(PAGE_SIZE)

  click(/^2 kelime daha göster/)

  expect(getWords()).toHaveLength(size)
})

test('starts with all words before the first one was seen', () => {
  renderWords({})

  expect(screen.getByRole('button', { name: /^Hepsi/ })).toHaveAttribute('aria-pressed', 'true')
  expect(getWords()).toHaveLength(6)
})

test('says where to start before the first word', () => {
  renderWords({})

  click(/^Öğreniliyor 0/)

  expect(screen.getByText(/Henüz kelime yok/)).toBeInTheDocument()
})

test('tags each word with its level once there are two levels', () => {
  render(
    <WordsScreen
      vocabulary={makeLevels()}
      progress={{ a1: makeProgress() }}
      today={today}
      focusHeading={false}
      onSettings={() => {}}
      onOpenSet={onOpenSet}
      onPractiseVerb={() => {}}
    />,
  )

  expect(screen.getByRole('listitem')).toHaveTextContent('A1–A2')
})

test('has no level tag while there is one level', () => {
  renderWords({ a1: makeProgress() })

  expect(screen.getByRole('listitem')).not.toHaveTextContent('A1–A2')
})

test('finds words not seen yet and opens their page without changing anything', () => {
  renderWords({})

  search('de-a2')
  expect(screen.getByRole('heading', { name: 'Henüz görmediklerin' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /de-a2/ }))

  expect(screen.getByRole('heading', { name: /de-a2/ })).toHaveFocus()
  expect(screen.getByText('Henüz görmedin')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Geri' }))
  expect(screen.getByRole('button', { name: /de-a2/ })).toHaveFocus()
  expect(screen.getByRole('searchbox')).toHaveValue('de-a2')
})
