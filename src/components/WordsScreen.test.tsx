import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { ProgressById } from '../logic/session'
import { makeLevels, makeProgress, makeVocabulary } from '../logic/testData'
import { PAGE_SIZE, WordsScreen } from './WordsScreen'

const today = '2026-05-10'

function renderWords(progress: ProgressById, size = 6) {
  render(
    <WordsScreen
      vocabulary={makeVocabulary({ a: size })}
      progress={progress}
      today={today}
      focusHeading={false}
      onSettings={() => {}}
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

test('searches all seen words, whatever the filter', () => {
  renderWords(progress)

  search('de-a5')
  expect(getWords()).toEqual(['de-a5tr-a5Öğrenildi'])

  search('de-a6')
  expect(screen.getByText('Aramaya uyan kelime yok.')).toBeInTheDocument()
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

test('says where to start before the first word', () => {
  renderWords({})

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
    />,
  )

  expect(screen.getByRole('listitem')).toHaveTextContent('A1–A2')
})

test('has no level tag while there is one level', () => {
  renderWords({ a1: makeProgress() })

  expect(screen.getByRole('listitem')).not.toHaveTextContent('A1–A2')
})
