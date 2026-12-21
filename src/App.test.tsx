import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { App } from './App'
import { makeProgress, makeVocabulary } from './logic/testData'
import { loadData, saveData, type StoredData } from './storage'

const today = '2026-05-10'
const vocabulary = makeVocabulary({ a: 5, b: 3 })

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 4, 10, 12) })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function store(changes: Partial<StoredData>) {
  saveData({ ...loadData(today), ...changes })
}

const renderApp = () => render(<App vocabulary={vocabulary} />)
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const getCount = (label: string) => screen.getByText(label).nextSibling?.textContent

/** Answers the meaning question on the screen and returns the id of its word. */
function answer(correct: boolean): string {
  const id = screen.getByRole('heading').textContent.replace('de-', '')
  const options = within(screen.getByRole('region', { name: 'Soru' })).getAllByRole('button')
  const option = options.find((button) => (button.textContent.trim() === `tr-${id}`) === correct)
  fireEvent.click(option!)
  return id
}

describe('home screen', () => {
  test('shows the due reviews and the new words of today', () => {
    store({
      progress: { a1: makeProgress(), a2: makeProgress({ dueDate: '2026-05-11' }) },
      daily: { date: today, newIntroducedToday: 8 },
    })
    renderApp()

    expect(getCount('tekrar')).toBe('1')
    expect(getCount('yeni kelime')).toBe('2')
    expect(screen.getByText('10 Mayıs Pazar')).toBeInTheDocument()
  })

  test('shows the progress of the last open set', () => {
    const advanced = makeProgress({ box: 3 })
    store({ progress: { a1: advanced, a2: advanced, a3: advanced } })
    renderApp()

    expect(screen.getByText('3 / 5')).toBeInTheDocument()
    expect(screen.getByText('4 kelime 3. kutuya gelince sıradaki set açılır')).toBeInTheDocument()
  })

  test('shows the work of the new day when the app stays open at midnight', () => {
    vi.useFakeTimers({ now: new Date(2026, 4, 10, 23, 59, 30) })
    store({ daily: { date: today, newIntroducedToday: 10 } })
    renderApp()
    expect(getCount('yeni kelime')).toBe('0')

    act(() => void vi.advanceTimersByTime(60_000))

    expect(getCount('yeni kelime')).toBe('5')
  })

  test('has no start button when nothing is left for today', () => {
    store({ daily: { date: today, newIntroducedToday: 10 } })
    renderApp()

    expect(screen.queryByRole('button', { name: 'Başla' })).not.toBeInTheDocument()
    expect(screen.getByText(/Bugün için kart kalmadı/)).toBeInTheDocument()
  })

  test('shows the work of the new day when the app is reopened', () => {
    store({ daily: { date: today, newIntroducedToday: 10 } })
    renderApp()

    vi.setSystemTime(new Date(2026, 4, 11, 8))
    act(() => void document.dispatchEvent(new Event('visibilitychange')))

    expect(getCount('yeni kelime')).toBe('5')
  })
})

test('opens with the vocabulary of the app', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'Wortweg' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Başla' })).toBeInTheDocument()
})

test('navigates between the three screens', () => {
  renderApp()

  click('Rota')
  expect(screen.getByRole('heading', { name: 'Rota' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Rota' })).toHaveAttribute('aria-current', 'page')

  click('Ayarlar')
  expect(screen.getByRole('heading', { name: 'Ayarlar' })).toBeInTheDocument()

  click('Bugün')
  expect(screen.getByRole('heading', { name: 'Wortweg' })).toBeInTheDocument()
})

describe('session', () => {
  test('runs from the start to the summary and saves the progress', () => {
    store({
      progress: { a5: makeProgress({ box: 2 }) },
      daily: { date: today, newIntroducedToday: 8 },
    })
    renderApp()
    click('Başla')

    expect(answer(true)).toBe('a5')
    click('Devam')
    expect(screen.getByRole('region', { name: 'Soru' })).toHaveFocus()
    expect(answer(true)).toBe('a1')
    click('Devam')
    expect(answer(false)).toBe('a2')
    click('Devam')

    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toHaveFocus()
    expect(screen.getByText('/ 3 doğru').parentElement).toHaveTextContent('2 / 3 doğru')
    expect(screen.getByText('Yarın tekrar gelecek 2 kelime')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'de-a1tr-a1',
      'de-a2tr-a2',
    ])

    const { progress, daily } = loadData(today)
    expect(progress).toMatchObject({
      a5: { box: 3, dueDate: '2026-05-12' },
      a1: { box: 2, dueDate: '2026-05-11' },
      a2: { box: 1, lapsed: true, dueDate: '2026-05-11' },
    })
    expect(daily).toEqual({ date: today, newIntroducedToday: 10 })

    click('Tamam')
    expect(screen.getByRole('heading', { name: 'Wortweg' })).toHaveFocus()
    expect(getCount('yeni kelime')).toBe('0')
  })

  test('saves each answer at once and resumes after the app was closed', () => {
    renderApp()
    click('Başla')
    answer(true)
    cleanup()
    expect(Object.keys(loadData(today).progress)).toEqual(['a1'])

    renderApp()
    expect(getCount('yeni kelime')).toBe('4')
    click('Başla')

    expect(screen.getByRole('img', { name: '4 karttan 0 tanesi cevaplandı' })).toBeInTheDocument()
    expect(answer(true)).toBe('a2')
  })

  test('asks the question type of the box and counts wrong answers by that type', () => {
    const [noun, verb, ...others] = vocabulary.words
    const words = [{ ...noun, pos: 'noun' as const, article: 'das' as const }, verb, ...others]
    const progress = { a1: makeProgress({ box: 3 }), a2: makeProgress({ box: 3 }) }
    store({ progress, daily: { date: today, newIntroducedToday: 10 } })
    render(<App vocabulary={{ ...vocabulary, words }} />)
    click('Başla')

    expect(screen.getByText('Artikeli seç')).toBeInTheDocument()
    click('der')
    expect(loadData(today).progress.a1.wrongByType).toEqual({ meaning: 0, article: 1, sentence: 0 })

    click('Devam')
    expect(screen.getByText('Eksik kelimeyi seç')).toBeInTheDocument()
  })

  test('asks the browser to keep the data when it starts', () => {
    const persist = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('navigator', { ...navigator, storage: { persist } })
    renderApp()
    expect(persist).not.toHaveBeenCalled()

    click('Başla')

    expect(persist).toHaveBeenCalledOnce()
  })

  test('keeps the answers that were saved in another tab', () => {
    renderApp()
    click('Başla')
    store({ progress: { a4: makeProgress() } })
    fireEvent(window, new StorageEvent('storage'))

    answer(true)

    expect(Object.keys(loadData(today).progress).sort()).toEqual(['a1', 'a4'])
  })

  test('returns to the home screen when it is closed', () => {
    renderApp()
    click('Başla')
    answer(true)
    click('Oturumu kapat')

    expect(getCount('yeni kelime')).toBe('4')
  })

  test('asks a word again when it becomes due after midnight', () => {
    store({ progress: { a1: makeProgress() }, daily: { date: today, newIntroducedToday: 10 } })
    renderApp()
    click('Başla')
    answer(false)

    vi.setSystemTime(new Date(2026, 4, 11, 0, 5))
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
    click('Devam')

    expect(answer(true)).toBe('a1')
    expect(loadData('2026-05-11').progress.a1).toMatchObject({ lapsed: false, wrongCount: 1 })
  })

  test('continues with the new words of a set that the reviews unlock', () => {
    const later = makeProgress({ box: 3, dueDate: '2026-05-20' })
    store({
      progress: { a1: later, a2: later, a3: later, a4: makeProgress({ box: 2 }), a5: makeProgress() },
    })
    renderApp()
    expect(getCount('yeni kelime')).toBe('0')
    click('Başla')

    const asked = Array.from({ length: 5 }, () => {
      const id = answer(true)
      click('Devam')
      return id
    })

    expect(asked).toEqual(['a4', 'a5', 'b1', 'b2', 'b3'])
    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
  })
})

test('warns when the progress cannot be saved, until saving works again', () => {
  renderApp()
  click('Başla')
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })

  answer(true)
  expect(screen.getByRole('alert')).toHaveTextContent('İlerlemen kaydedilemedi')

  setItem.mockRestore()
  click('Devam')
  answer(true)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(Object.keys(loadData(today).progress)).toEqual(['a1', 'a2'])
})
