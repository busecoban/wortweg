import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { App } from './App'
import { vocabulary as allWords } from './data/vocabulary'
import { makeLevels, makeProgress, makeVocabulary } from './logic/testData'
import { useAppUpdate } from './useAppUpdate'
import { loadData, saveData, serializeData, type StoredData } from './storage'

vi.mock('./useAppUpdate', () => ({ useAppUpdate: vi.fn() }))

const today = '2026-05-10'
const vocabulary = makeVocabulary({ a: 5, b: 3 })

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 4, 10, 12) })
  // The introduction of the first launch has its own tests.
  store({ settings: { newPerDay: 10, onboardingSeen: true } })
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
const getCount = (label: string) =>
  screen.getByText(new RegExp(`^\\d+ ${label}$`)).textContent.split(' ')[0]

/** Answers the sentence question on the screen, which does not show its word. */
function answerSentence(id: string, correct = true) {
  const options = within(screen.getByRole('region', { name: 'Soru' })).getAllByRole('button')
  const option = options.find((button) => (button.textContent.trim() === `de-${id}`) === correct)
  fireEvent.click(option!)
}

/** Answers the meaning question on the screen and returns the id of its word. */
function answer(correct: boolean): string {
  const id = screen.getByRole('heading').textContent.replace(/^.*de-/, '')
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

  test('shows the cards left on the Bugün tab until the day is done', () => {
    store({
      progress: { a1: makeProgress() },
      daily: { date: today, newIntroducedToday: 10 },
    })
    renderApp()
    const tab = () => screen.getByRole('button', { name: 'Bugün' })

    expect(tab()).toHaveTextContent(/^1Bugün$/)
    expect(tab()).toHaveAccessibleDescription('1 kart kaldı')

    click('Başla')
    answer(true)
    click('Devam')
    click('Tamam')

    expect(tab()).toHaveTextContent(/^Bugün$/)
    expect(tab()).not.toHaveAccessibleDescription()
  })

  test('shows the same count on the tab as on the screen', () => {
    store({})
    renderApp()

    const count = document.querySelector('.big-number')!.textContent!.replace(/\D/g, '')

    expect(Number(count)).toBeGreaterThan(1)
    expect(screen.getByRole('button', { name: 'Bugün' })).toHaveTextContent(`${count}Bugün`)
  })

  test('counts a day towards the weekly goal once a card is answered', () => {
    store({
      progress: { a1: makeProgress() },
      daily: { date: today, newIntroducedToday: 10 },
    })
    renderApp()
    const week = () => screen.getByRole('heading', { name: 'Bu hafta' }).closest('section')!

    expect(week()).toHaveTextContent('0 / 5 gün')
    click('Başla')
    answer(true)
    click('Devam')
    expect(week()).toHaveTextContent('1 / 5 gün')
    click('Tamam')

    expect(week()).toHaveTextContent('1 / 5 gün')
    expect(week()).toHaveTextContent('Pazar: çalışıldı')
    expect(loadData(today).studiedDays).toEqual([today])
  })

  test('counts the questions of the new words with all their types', () => {
    store({
      progress: { a1: makeProgress() },
      daily: { date: today, newIntroducedToday: 8 },
    })
    renderApp()

    // One review and two new verbs, each asked twice.
    expect(screen.getByText('kart').parentElement).toHaveTextContent('5 kart')
  })

  test('shows how many words are in each box', () => {
    store({
      progress: {
        a1: makeProgress(),
        a2: makeProgress(),
        a3: makeProgress({ box: 4 }),
        a4: makeProgress({ box: 5, learned: true }),
      },
    })
    renderApp()

    const boxes = screen.getByText('4 kelime').closest('section')!
    expect(within(boxes).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Kutu 1 her gün2',
      'Kutu 2 2 günde bir0',
      'Kutu 3 4 günde bir0',
      'Kutu 4 7 günde bir1',
      'Kutu 5 14 günde bir0',
      'Öğrenildi1',
    ])
  })

  test('shows the work of the new day when the app stays open at midnight', () => {
    vi.useFakeTimers({ now: new Date(2026, 4, 10, 23, 59, 30) })
    store({ daily: { date: today, newIntroducedToday: 10 } })
    renderApp()
    expect(screen.getByRole('heading', { name: 'Bugün tamam ✓' })).toBeInTheDocument()

    act(() => void vi.advanceTimersByTime(60_000))

    expect(getCount('yeni kelime')).toBe('8')
  })

  test('says that the day is done, without counts, and how many come back tomorrow', () => {
    const tomorrow = makeProgress({ dueDate: '2026-05-11' })
    store({ progress: { a1: tomorrow, a2: tomorrow }, daily: { date: today, newIntroducedToday: 10 } })
    renderApp()

    expect(screen.getByRole('heading', { name: 'Bugün tamam ✓' })).toBeInTheDocument()
    expect(screen.getByText('Yarın 2 tekrar seni bekliyor.')).toBeInTheDocument()
    expect(screen.queryByText(/^\d+ tekrar$/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Başla' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /yeni kelime/ })).not.toBeInTheDocument()
  })

  test('brings no new words for the whole day when reviews piled up', () => {
    const many = makeVocabulary({ a: 40 })
    const overdue = makeProgress({ dueDate: '2026-05-08' })
    store({
      progress: Object.fromEntries(many.words.slice(0, 31).map((word) => [word.id, overdue])),
    })
    render(<App vocabulary={many} />)

    expect(getCount('yeni kelime')).toBe('0')
    expect(screen.getByText(/Tekrarlar birikti/)).toBeInTheDocument()

    click('Başla')
    answer(true)
    click('Oturumu kapat')

    expect(loadData(today).daily.newPaused).toBe(true)
    expect(getCount('tekrar')).toBe('30')
    expect(getCount('yeni kelime')).toBe('0')
  })

  test('has no start button when all words were asked', () => {
    const seen = makeProgress({ dueDate: '2026-05-11' })
    const ids = ['a1', 'a2', 'a3', 'a4', 'a5', 'b1', 'b2', 'b3']
    store({ progress: Object.fromEntries(ids.map((id) => [id, seen])) })
    renderApp()

    expect(screen.queryByRole('button', { name: 'Başla' })).not.toBeInTheDocument()
    expect(screen.getByText('Yarın 8 tekrar seni bekliyor.')).toBeInTheDocument()
  })

  test('shows the work of the new day when the app is reopened', () => {
    store({ daily: { date: today, newIntroducedToday: 10 } })
    renderApp()

    vi.setSystemTime(new Date(2026, 4, 11, 8))
    act(() => void document.dispatchEvent(new Event('visibilitychange')))

    expect(getCount('yeni kelime')).toBe('8')
  })
})

test('opens with the vocabulary of the app', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'Bugün' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Başla' })).toBeInTheDocument()
})

test('navigates between the four tabs', () => {
  renderApp()

  for (const name of ['Pratik', 'Kelimelerim', 'Rota', 'Bugün']) {
    click(name)
    expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    expect(screen.getByRole('button', { name })).toHaveAttribute('aria-current', 'page')
  }
})

test('opens the settings from any tab and returns to it', () => {
  renderApp()
  click('Rota')
  click('b kelimeleri')

  click('Ayarlar')
  expect(screen.getByRole('heading', { name: 'Ayarlar' })).toHaveFocus()
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  click('Geri')

  expect(screen.getByRole('heading', { name: 'b' })).toBeInTheDocument()
  click('Rotaya dön')
  expect(screen.getByRole('button', { name: 'b kelimeleri' })).toHaveFocus()
})

describe('settings', () => {
  test('a changed daily goal is saved and used on the home screen', () => {
    renderApp()
    expect(getCount('yeni kelime')).toBe('8')
    click('Ayarlar')
    expect(screen.getByRole('radio', { name: '10' })).toBeChecked()

    fireEvent.click(screen.getByRole('radio', { name: '5' }))

    expect(screen.getByRole('radio', { name: '5' })).toBeChecked()
    expect(loadData(today).settings.newPerDay).toBe(5)

    store({ ...loadData(today), daily: { date: today, newIntroducedToday: 3 } })
    fireEvent(window, new StorageEvent('storage'))
    click('Geri')
    expect(getCount('yeni kelime')).toBe('2')
  })

  test('says once that A1–A2 is finished', () => {
    const progress = Object.fromEntries(
      ['a1', 'a2', 'a3'].map((id) => [id, makeProgress({ dueDate: '2026-05-11' })]),
    )
    store({ progress })
    render(<App vocabulary={makeLevels()} />)

    expect(screen.getByRole('heading', { name: 'A1–A2 bitti ✓' })).toHaveFocus()
    click('Devam')

    expect(screen.getByText(/B1 · Yeni kelimeler/)).toBeInTheDocument()
    expect(loadData(today).settings.levelDoneShown).toBe(true)
    const levels = screen.getByRole('heading', { name: 'Seviyeler' }).closest('section')!
    expect(levels).toHaveTextContent('3 / 3')
    expect(levels).toHaveTextContent('0 / 3')
  })

  describe('import', () => {
    const backup: StoredData = {
      ...loadData(today),
      progress: { a1: makeProgress(), a2: makeProgress() },
      settings: { newPerDay: 20 },
    }

    beforeEach(() => {
      store({ progress: { a3: makeProgress() } })
      renderApp()
      click('Ayarlar')
    })

    const selectFile = (content: string) =>
      fireEvent.change(screen.getByLabelText('İçe aktar'), {
        target: { files: [new File([content], 'wortweg.json')] },
      })

    test('replaces the progress after a confirmation', async () => {
      selectFile(serializeData(backup))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Dosyada 2 kelimenin ilerlemesi var. Bu cihazdaki 1 kelimenin ilerlemesi',
      )
      // The focus moves in an effect, which can run after the alert is found.
      await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus())
      expect(Object.keys(loadData(today).progress)).toEqual(['a3'])

      click('Değiştir')

      expect(loadData(today)).toEqual(backup)
      expect(screen.getByText('İlerleme içe aktarıldı.')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'İlerleme bu cihazda' })).toHaveFocus()
      expect(screen.getByRole('radio', { name: '20' })).toBeChecked()
    })

    test('does not report success when the data cannot be saved', async () => {
      selectFile(serializeData(backup))
      await screen.findByRole('alert')
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Full', 'QuotaExceededError')
      })

      click('Değiştir')

      expect(screen.getByRole('alert')).toHaveTextContent('İlerlemen kaydedilemedi')
      expect(screen.queryByText('İlerleme içe aktarıldı.')).not.toBeInTheDocument()
    })

    test('changes nothing when it is cancelled', async () => {
      selectFile(serializeData(backup))
      await screen.findByRole('alert')

      click('Vazgeç')

      expect(Object.keys(loadData(today).progress)).toEqual(['a3'])
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByLabelText('İçe aktar')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'İlerleme bu cihazda' })).toHaveFocus()
    })

    test('shows an error for an invalid file', async () => {
      selectFile('{"version": 99}')

      expect(await screen.findByText(/Bu dosya okunamadı/)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Değiştir' })).not.toBeInTheDocument()
      expect(Object.keys(loadData(today).progress)).toEqual(['a3'])
    })
  })

  describe('reset', () => {
    beforeEach(() => {
      store({
        progress: { a3: makeProgress() },
        settings: { newPerDay: 20, onboardingSeen: true },
      })
      renderApp()
      click('Ayarlar')
      click('İlerlemeyi sıfırla')
    })

    test('deletes the progress and settings after a confirmation', () => {
      expect(screen.getByRole('alert')).toHaveFocus()
      expect(Object.keys(loadData(today).progress)).toEqual(['a3'])

      click('Sil')

      expect(loadData(today).progress).toEqual({})
      expect(loadData(today).settings).toEqual({ newPerDay: 10 })
      expect(screen.getByText('1 / 4')).toBeInTheDocument()

      click('Atla')

      expect(screen.getByRole('heading', { name: 'Bugün' })).toHaveFocus()
    })

    test('keeps everything when it is cancelled', () => {
      click('Vazgeç')

      expect(Object.keys(loadData(today).progress)).toEqual(['a3'])
      expect(screen.getByRole('button', { name: 'İlerlemeyi sıfırla' })).toHaveFocus()
    })
  })

  test('shows an error when the export fails', async () => {
    URL.createObjectURL = () => {
      throw new Error('Failed')
    }
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    renderApp()
    click('Ayarlar')

    click('Dışa aktar')

    expect(await screen.findByText('Dosya dışa aktarılamadı.')).toBeInTheDocument()
  })

  test('exports the stored data', async () => {
    const createObjectURL = vi.fn<(file: File) => string>(() => 'blob:test')
    URL.createObjectURL = createObjectURL
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    store({ progress: { a3: makeProgress() } })
    renderApp()
    click('Ayarlar')

    click('Dışa aktar')

    const [file] = createObjectURL.mock.calls[0]
    expect(file.name).toBe('wortweg-2026-05-10.json')
    expect(JSON.parse(await file.text())).toEqual(loadData(today))
  })
})

describe('session', () => {
  test('runs from the start to the summary and saves the progress', () => {
    store({
      progress: { a5: makeProgress({ box: 2 }) },
      daily: { date: today, newIntroducedToday: 8 },
    })
    renderApp()
    click('Başla')

    expect(screen.queryByText('Yeni kelime')).not.toBeInTheDocument()
    expect(answer(true)).toBe('a5')
    click('Devam')
    expect(screen.getByRole('region', { name: 'Soru' })).toHaveFocus()
    expect(screen.getByText('Yeni kelime')).toBeInTheDocument()
    expect(answer(true)).toBe('a1')
    click('Devam')
    expect(answer(false)).toBe('a2')
    click('Devam')
    // The new word that was correct comes back with its second question type.
    expect(screen.getByText('Eksik kelimeyi seç')).toBeInTheDocument()
    expect(screen.queryByText('Yeni kelime')).not.toBeInTheDocument()
    answerSentence('a1')
    click('Devam')

    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toHaveFocus()
    expect(screen.getByText('/ 4 doğru').parentElement).toHaveTextContent('3 / 4 doğru')
    expect(screen.getByText('Yarın tekrar gelecek 1 kelime')).toBeInTheDocument()
    const words = screen.getByRole('heading', { name: /^Yarın tekrar gelecek/ }).closest('section')!
    expect(within(words).getByRole('listitem')).toHaveTextContent('de-a2tr-a2')

    const { progress, daily } = loadData(today)
    expect(progress).toMatchObject({
      a5: { box: 3, dueDate: '2026-05-12' },
      a1: { box: 3, dueDate: '2026-05-12' },
      a2: { box: 1, lapsed: true, dueDate: '2026-05-11' },
    })
    expect(daily).toEqual({ date: today, newIntroducedToday: 10 })

    click('Tamam')
    expect(screen.getByRole('heading', { name: 'Bugün' })).toHaveFocus()
    expect(screen.getByRole('heading', { name: 'Bugün tamam ✓' })).toBeInTheDocument()
  })

  test('skips a new word as known, and takes that back', () => {
    store({ daily: { date: today, newIntroducedToday: 9 } })
    renderApp()
    click('Başla')
    answer(true)

    click('Bunu zaten biliyorum')
    // No page in between: the last word leads straight to the summary.
    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
    expect(screen.getByText(/Kutu 4’e geçti/)).toBeInTheDocument()
    expect(loadData(today).progress.a1).toMatchObject({ box: 4, dueDate: '2026-05-17' })

    click('Geri al')
    expect(loadData(today).progress.a1).toMatchObject({ box: 2, dueDate: '2026-05-11' })
    // The word is asked again.
    expect(screen.getByRole('region', { name: 'Soru' })).toBeInTheDocument()
    expect(screen.getByText(/geri alındı/)).toBeInTheDocument()

    answerSentence('a1')
    click('Devam')
    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
    expect(screen.queryByText(/Yarın tekrar gelecek/)).not.toBeInTheDocument()
  })

  test('shows the next card at once after a skip', () => {
    store({ daily: { date: today, newIntroducedToday: 8 } })
    renderApp()
    click('Başla')
    const first = answer(true)

    click('Bunu zaten biliyorum')

    expect(screen.getByRole('heading').textContent).not.toContain(`de-${first}`)
    expect(screen.getByText(/Kutu 4’e geçti/)).toBeInTheDocument()

    answer(true)
    click('Devam')

    expect(screen.queryByText(/Kutu 4’e geçti/)).not.toBeInTheDocument()
  })

  test('takes a skip back while the next card is open and asks the word again', () => {
    store({ daily: { date: today, newIntroducedToday: 8 } })
    renderApp()
    click('Başla')
    const first = answer(true)
    click('Bunu zaten biliyorum')
    const next = screen.getByRole('heading').textContent

    click('Geri al')

    expect(screen.getByRole('heading').textContent).toBe(next)
    expect(loadData(today).progress[first]).toMatchObject({ box: 2, dueDate: '2026-05-11' })

    answer(true)
    click('Devam')
    // The other new word is done; its second question and the skipped word's are still open.
    answerSentence(first)
    expect(loadData(today).progress[first].box).toBe(3)
  })

  test('offers no skip after a wrong answer or for a review', () => {
    store({ progress: { a5: makeProgress() }, daily: { date: today, newIntroducedToday: 9 } })
    renderApp()
    click('Başla')
    answer(true)
    expect(screen.queryByRole('button', { name: 'Bunu zaten biliyorum' })).not.toBeInTheDocument()
    click('Devam')

    answer(false)

    expect(screen.queryByRole('button', { name: 'Bunu zaten biliyorum' })).not.toBeInTheDocument()
  })

  test('saves each answer at once and resumes after the app was closed', () => {
    renderApp()
    click('Başla')
    answer(true)
    cleanup()
    expect(Object.keys(loadData(today).progress)).toEqual(['a1'])

    renderApp()
    expect(getCount('yeni kelime')).toBe('7')
    click('Başla')

    // Seven new words with two questions each, and the second one of the first word.
    expect(screen.getByRole('img', { name: '15 karttan 0 tanesi cevaplandı' })).toBeInTheDocument()
    expect(answer(true)).toBe('a2')
  })

  test('asks the question type of the box and counts wrong answers by that type', () => {
    const [noun, verb, ...others] = vocabulary.words
    const words = [{ ...noun, pos: 'noun' as const, article: 'das' as const }, verb, ...others]
    const progress = { a1: makeProgress({ box: 3 }), a2: makeProgress({ box: 3 }) }
    store({ progress, daily: { date: today, newIntroducedToday: 10 } })
    // A high draw keeps the type of the box instead of a reverse question.
    vi.spyOn(Math, 'random').mockReturnValue(0.9)
    render(<App vocabulary={{ ...vocabulary, words }} />)
    click('Başla')

    expect(screen.getByText('Artikeli seç')).toBeInTheDocument()
    click('der')
    expect(loadData(today).progress.a1.wrongByType).toEqual({ meaning: 0, article: 1, sentence: 0 })

    click('Devam')
    expect(screen.getByText('Eksik kelimeyi seç')).toBeInTheDocument()
  })

  test('asks a word of box 3 for its German form and saves the wrong answer', () => {
    store({ progress: { a1: makeProgress({ box: 3 }) }, daily: { date: today, newIntroducedToday: 10 } })
    vi.spyOn(Math, 'random').mockReturnValue(0)
    renderApp()
    click('Başla')

    expect(screen.getByRole('heading', { name: 'tr-a1' })).toBeInTheDocument()
    const options = within(screen.getByRole('region', { name: 'Soru' })).getAllByRole('button')
    fireEvent.click(options.find((button) => button.textContent.trim() !== 'de-a1')!)

    expect(loadData(today).progress.a1).toMatchObject({
      box: 3,
      retryType: 'reverse',
      wrongByType: { reverse: 1 },
    })
    expect(screen.getByText('Yarın aynı soru tipiyle tekrar gelecek')).toBeInTheDocument()
  })

  test('asks the type of the last wrong answer again', () => {
    const progress = { a1: makeProgress({ box: 3, retryType: 'reverse' as const }) }
    store({ progress, daily: { date: today, newIntroducedToday: 10 } })
    // Without the stored type, a high draw would give the sentence question.
    vi.spyOn(Math, 'random').mockReturnValue(0.9)
    renderApp()
    click('Başla')

    expect(screen.getByText('Almancasını seç')).toBeInTheDocument()
  })

  test('does not promise the same type after a wrong check of a skipped word', () => {
    const progress = { a1: makeProgress({ box: 4, skipCheck: true }) }
    store({ progress, daily: { date: today, newIntroducedToday: 10 } })
    vi.spyOn(Math, 'random').mockReturnValue(0)
    renderApp()
    click('Başla')
    const options = within(screen.getByRole('region', { name: 'Soru' })).getAllByRole('button')
    fireEvent.click(options.find((button) => button.textContent.trim() !== 'de-a1')!)

    expect(screen.getByText('Yarın tekrar gelecek')).toBeInTheDocument()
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

  test('keeps the summary when other progress is imported in another tab', () => {
    store({ daily: { date: today, newIntroducedToday: 9 } })
    renderApp()
    click('Başla')
    answer(false)
    click('Devam')
    expect(screen.getByText('Yarın tekrar gelecek 1 kelime')).toBeInTheDocument()

    store({ progress: {} })
    fireEvent(window, new StorageEvent('storage'))

    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
    expect(screen.queryByText(/Yarın tekrar gelecek/)).not.toBeInTheDocument()
  })

  test('returns to the home screen when it is closed', () => {
    renderApp()
    click('Başla')
    answer(true)
    click('Oturumu kapat')

    expect(getCount('yeni kelime')).toBe('7')
  })

  const passMidnight = (hour: number) => {
    vi.setSystemTime(new Date(2026, 4, 11, hour, 5))
    act(() => void document.dispatchEvent(new Event('visibilitychange')))
  }

  test('keeps the cards it started with past midnight', () => {
    store({ progress: { a1: makeProgress() }, daily: { date: today, newIntroducedToday: 9 } })
    renderApp()
    click('Başla')
    answer(false)

    passMidnight(0)
    click('Devam')
    expect(answer(true)).toBe('a2')
    click('Devam')
    answerSentence('a2')
    click('Devam')

    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
    expect(loadData(today).progress.a2.lastSeen).toBe(today)
    // The answer after midnight still counts for the day the session started.
    expect(loadData(today).studiedDays).toEqual([today])
  })

  test('keeps the day when another tab saves after midnight', () => {
    store({ daily: { date: today, newIntroducedToday: 9 } })
    renderApp()
    click('Başla')

    passMidnight(0)
    fireEvent(window, new StorageEvent('storage'))
    answer(true)
    click('Devam')
    answerSentence('a1')
    click('Devam')

    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
  })

  test('moves to the new day when it is continued in the morning', () => {
    store({ progress: { a1: makeProgress() }, daily: { date: today, newIntroducedToday: 10 } })
    renderApp()
    click('Başla')
    answer(false)

    passMidnight(8)
    click('Devam')

    expect(answer(true)).toBe('a1')
    expect(loadData('2026-05-11').progress.a1).toMatchObject({ lapsed: false, wrongCount: 1 })
  })

  test('continues with the next set when the new words of one run out', () => {
    const later = makeProgress({ dueDate: '2026-05-20' })
    store({ progress: { a1: later, a2: later, a3: later, a4: later } })
    renderApp()
    expect(getCount('yeni kelime')).toBe('4')
    click('Başla')

    const asked = Array.from({ length: 4 }, () => {
      const id = answer(true)
      click('Devam')
      return id
    })

    expect(asked).toEqual(['a5', 'b1', 'b2', 'b3'])
    for (const id of asked) {
      answerSentence(id)
      click('Devam')
    }
    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
  })
})

describe('new words of a set', () => {
  const tomorrow = makeProgress({ dueDate: '2026-05-11' })

  function openSet(set: string) {
    renderApp()
    click('Rota')
    click(`${set} kelimeleri`)
  }

  test('run as their own session, on top of the daily goal', () => {
    openSet('b')
    click('Yeni kelimelerini öğren (3)')
    for (const id of ['b1', 'b2', 'b3']) {
      expect(answer(true)).toBe(id)
      click('Devam')
    }
    for (const id of ['b1', 'b2', 'b3']) {
      answerSentence(id)
      click('Devam')
    }

    expect(screen.getByRole('heading', { name: 'Yeni kelimeler bitti' })).toBeInTheDocument()
    const { progress, daily } = loadData(today)
    expect(progress.b1).toMatchObject({ box: 3, dueDate: '2026-05-12' })
    expect(daily.newIntroducedToday).toBe(0)

    click('Tamam')
    expect(screen.getByRole('heading', { name: 'b' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: /öğren/ })).not.toBeInTheDocument()
  })

  test('do not reopen the day when they are left unfinished', () => {
    store({ progress: { a1: tomorrow }, daily: { date: today, newIntroducedToday: 10 } })
    openSet('b')
    click('Yeni kelimelerini öğren (3)')
    answer(true)
    click('Oturumu kapat')

    click('Bugün')

    expect(screen.getByRole('heading', { name: 'Bugün tamam ✓' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Başla' })).not.toBeInTheDocument()
  })

  test('can be continued after they were interrupted', () => {
    openSet('b')
    click('Yeni kelimelerini öğren (3)')
    for (let asked = 0; asked < 3; asked++) {
      answer(true)
      click('Devam')
    }
    click('Oturumu kapat')

    click('Yeni kelimelerine devam et (3)')

    for (const id of ['b1', 'b2', 'b3']) {
      answerSentence(id)
      click('Devam')
    }
    expect(screen.getByRole('heading', { name: 'Yeni kelimeler bitti' })).toBeInTheDocument()
    expect(loadData(today).progress.b1.box).toBe(3)
  })

  test('can be practised once they were seen, and the round is remembered', () => {
    store({ progress: { b1: tomorrow } })
    openSet('b')

    click('Bu seti pratik et (1)')
    fireEvent.click(within(screen.getByRole('region', { name: 'Soru' })).getAllByRole('button')[0])
    click('Devam')
    click('Tamam')

    expect(screen.getByRole('heading', { name: 'b' })).toBeInTheDocument()
    expect(loadData(today).lastPractice).toMatchObject({ mode: 'mixed', setId: 'b', total: 1 })
    expect(loadData(today).studiedDays).toEqual([today])
  })
})

describe('practice', () => {
  // Three nouns, so that questions about a noun have two wrong options.
  const mixedVocabulary = {
    ...vocabulary,
    words: vocabulary.words.map((word) =>
      ['a1', 'a3', 'a4'].includes(word.id)
        ? { ...word, pos: 'noun' as const, article: 'das' as const }
        : word,
    ),
  }
  const startMode = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }))
  const getQuestion = () => within(screen.getByRole('region', { name: 'Soru' }))

  /** Opens the practice screen of a user who has seen the noun a1 and the verb a2. */
  function openPractice() {
    store({ progress: { a1: makeProgress(), a2: makeProgress({ box: 5, learned: true }) } })
    render(<App vocabulary={mixedVocabulary} />)
    click('Pratik')
  }

  test('shows how many words each mode has', () => {
    openPractice()

    expect(screen.getByRole('button', { name: /^Karışık pratik 2 soru/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /^Anlam 2 kelime/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /^der\/die\/das 1 isim/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /^Cümle 2 kelime/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /^Zorlandıklarım 0 kelime/ })).toBeDisabled()
    expect(screen.getByText('das')).toHaveClass('article-das')
  })

  test('is not available before the first words were asked', () => {
    renderApp()
    click('Pratik')

    for (const name of [/^Karışık/, /^Anlam/, /^der/, /^Cümle/, /^Zorlandıklarım/]) {
      expect(screen.getByRole('button', { name })).toBeDisabled()
    }
    expect(screen.getByText(/Önce Bugün ekranında birkaç/)).toBeInTheDocument()
  })

  test('starts a mixed round with one tap', () => {
    openPractice()

    startMode(/^Karışık/)

    expect(screen.getByRole('img', { name: '2 karttan 0 tanesi cevaplandı' })).toBeInTheDocument()
  })

  test.each([
    [/^Anlam/, 'Anlamını seç', 2],
    [/^der/, 'Artikeli seç', 1],
    [/^Cümle/, 'Eksik kelimeyi seç', 2],
  ])('mode %s asks only its own question type', (name, instruction, count) => {
    openPractice()
    startMode(name)

    for (let asked = 0; asked < count; asked++) {
      expect(screen.getByText(instruction)).toBeInTheDocument()
      fireEvent.click(getQuestion().getAllByRole('button')[0])
      click('Devam')
    }

    expect(screen.getByRole('heading', { name: 'Tur bitti' })).toHaveFocus()
  })

  test('runs a round to the summary without changing any progress', () => {
    openPractice()
    const { progress, daily } = loadData(today)
    startMode(/^Anlam/)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()

    const wrongId = answer(false)
    expect(screen.getByRole('status')).toHaveTextContent('Yanlış')
    expect(screen.queryByText(/Yarın/)).not.toBeInTheDocument()
    click('Devam')
    expect(answer(true)).not.toBe(wrongId)
    click('Devam')

    expect(screen.getByText('/ 2 doğru').parentElement).toHaveTextContent('1 / 2 doğru')
    expect(screen.getByRole('heading', { name: 'Yanlış bildiğin kelimeler' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByRole('listitem')).toHaveTextContent(`tr-${wrongId}`)
    expect(loadData(today)).toMatchObject({ progress, daily })

    click('Tamam')
    expect(screen.getByRole('heading', { name: 'Pratik' })).toHaveFocus()
    expect(screen.getByText(/^Son tur: Anlam, bugün/)).toBeInTheDocument()
    expect(screen.getByText('1 / 2')).toBeInTheDocument()
  })

  test('can start another round of the same mode', () => {
    openPractice()
    startMode(/^der/)
    click('das')
    click('Devam')
    expect(screen.queryByText('Yanlış bildiğin kelimeler')).not.toBeInTheDocument()

    click('Bir tur daha')

    expect(screen.getByRole('region', { name: 'Soru' })).toHaveFocus()
    expect(screen.getByText('Artikeli seç')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '1 karttan 0 tanesi cevaplandı' })).toBeInTheDocument()
  })

  test('returns to the practice screen when it is closed', () => {
    openPractice()
    startMode(/^Cümle/)

    click('Pratiği kapat')

    expect(screen.getByRole('heading', { name: 'Pratik' })).toHaveFocus()
    expect(vi.mocked(useAppUpdate)).toHaveBeenLastCalledWith(false)
  })
})

test('allows updates only on the home screen', () => {
  const canUpdate = () => vi.mocked(useAppUpdate).mock.lastCall?.[0]
  store({ daily: { date: today, newIntroducedToday: 9 } })
  renderApp()
  expect(canUpdate()).toBe(true)

  click('Rota')
  expect(canUpdate()).toBe(false)
  click('Ayarlar')
  expect(canUpdate()).toBe(false)
  click('Geri')
  click('Bugün')
  expect(canUpdate()).toBe(true)

  click('Başla')
  expect(canUpdate()).toBe(false)
  answer(true)
  click('Devam')
  answerSentence('a1')
  click('Devam')
  expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
  expect(canUpdate()).toBe(false)
  click('Tamam')
  expect(canUpdate()).toBe(true)
})

test('allows no updates while answers are not saved', () => {
  renderApp()
  click('Başla')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError')
  })
  answer(true)
  click('Oturumu kapat')

  expect(vi.mocked(useAppUpdate)).toHaveBeenLastCalledWith(false)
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

describe('onboarding', () => {
  const title = (name: string) => screen.getByRole('heading', { name })

  beforeEach(() => localStorage.clear())

  test('leads through three pages and the choice of the start, and is not shown again', () => {
    renderApp()
    expect(title('Her gün 10 yeni kelime gelir')).toHaveFocus()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()

    click('İleri')
    expect(title('Doğru bildikçe aralıklar uzar')).toHaveFocus()
    click('İleri')
    expect(title('Konular sırayla gelir')).toHaveFocus()
    click('İleri')
    expect(title('Nereden başlayalım?')).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Atla' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^En baştan/ }))

    expect(title('Bugün')).toHaveFocus()
    expect(loadData(today).settings.onboardingSeen).toBe(true)

    cleanup()
    renderApp()
    expect(title('Bugün')).toBeInTheDocument()
  })

  const openTest = () => {
    click('İleri')
    click('İleri')
    click('İleri')
    fireEvent.click(screen.getByRole('button', { name: /^Seviye testi/ }))
  }

  test('a closed test returns to the choice of the start and saves nothing', () => {
    renderApp()
    openTest()

    click('Testi kapat')

    expect(title('Nereden başlayalım?')).toBeInTheDocument()
    expect(loadData(today).settings.onboardingSeen).toBeUndefined()
  })

  test('the test puts the words answered correctly into box 4', () => {
    renderApp()
    openTest()

    // One question per set: the vocabulary has two sets.
    for (let index = 0; index < 2; index++) {
      const id = screen.getByRole('heading').textContent.replace(/^.*de-/, '')
      click(`tr-${id}`)
    }
    expect(title('B1’den başlıyorsun')).toHaveFocus()
    click('Başla')

    const { progress, settings } = loadData(today)
    expect(Object.values(progress).map((entry) => entry.box)).toEqual([4, 4])
    expect(settings).toMatchObject({ newWordsLevel: 'B1', onboardingSeen: true })
    expect(title('Bugün')).toHaveFocus()
  })

  test('the test starts at the first set with a mistake', () => {
    renderApp()
    openTest()

    click('Bilmiyorum')
    click('Bilmiyorum')
    click('Başla')

    expect(loadData(today).progress).toEqual({})
    expect(loadData(today).settings.newWordsStartSet).toBe('a')
  })

  test('can be skipped and is not shown again', () => {
    renderApp()

    click('Atla')

    expect(title('Bugün')).toBeInTheDocument()
    cleanup()
    renderApp()
    expect(title('Bugün')).toBeInTheDocument()
  })

  test('is shown again if the app was closed before it was finished', () => {
    renderApp()
    click('İleri')
    cleanup()

    renderApp()

    expect(title('Her gün 10 yeni kelime gelir')).toBeInTheDocument()
  })

  test('is not shown to someone who already has progress', () => {
    store({ progress: { a1: makeProgress() } })

    renderApp()

    expect(title('Bugün')).toBeInTheDocument()
  })

  test('closes and warns when it cannot be saved', () => {
    renderApp()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })

    click('Atla')

    expect(title('Bugün')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('İlerlemen kaydedilemedi')
  })
})

test('opens the help page from the settings and returns', () => {
  renderApp()
  click('Ayarlar')

  click('Nasıl çalışır?')
  expect(screen.getByRole('heading', { name: 'Nasıl çalışır?' })).toHaveFocus()
  expect(screen.queryByRole('radio')).not.toBeInTheDocument()

  click('Ayarlara dön')
  expect(screen.getByRole('button', { name: 'Nasıl çalışır?' })).toHaveFocus()
  expect(screen.getByRole('radio', { name: '10' })).toBeChecked()
})

test('a review from box 3 on can ask the plural of a noun', () => {
  const house = { ...vocabulary.words[0], pos: 'noun' as const, article: 'das' as const }
  const words = [{ ...house, de: 'Haus', plural: 'Häuser' }, ...vocabulary.words.slice(1)]
  store({
    progress: { a1: makeProgress({ box: 3 }) },
    daily: { date: today, newIntroducedToday: 10 },
  })
  vi.spyOn(Math, 'random').mockReturnValue(0.1)
  render(<App vocabulary={{ ...vocabulary, words }} />)

  click('Başla')

  expect(screen.getByText('Çoğulunu seç')).toBeInTheDocument()
})

test('the cards of the new words change nothing', () => {
  renderApp()
  const before = loadData(today)

  click('Önce yeni kelimelere kart olarak bak (8)')
  click('Çevir')
  click('Sonraki')
  click('Kartları kapat')

  expect(loadData(today)).toEqual(before)
  expect(screen.getByRole('heading', { name: 'Bugün' })).toHaveFocus()
})

test('the level setting chooses where new words come from', () => {
  store({ settings: { newPerDay: 5, onboardingSeen: true, newWordsLevel: 'B1' } })
  render(<App vocabulary={makeLevels()} />)

  click('Başla')

  expect(screen.getByRole('heading', { name: /de-b1/ })).toBeInTheDocument()
})

test('the settings store the level of the new words', () => {
  renderApp()

  fireEvent.click(screen.getByRole('button', { name: /ayarlar/i }))
  fireEvent.click(screen.getByRole('radio', { name: 'B1' }))

  expect(loadData(today).settings.newWordsLevel).toBe('B1')
})

test('the cards of Pratik open a deck and remember the front', () => {
  store({ progress: { a1: makeProgress({ wrongCount: 1 }), a2: makeProgress() } })
  renderApp()
  click('Pratik')
  fireEvent.click(screen.getByRole('button', { name: /^Kartlara bak/ }))

  fireEvent.click(screen.getByRole('radio', { name: 'Türkçe' }))
  expect(loadData(today).settings.cardFront).toBe('tr')
  fireEvent.click(screen.getByRole('button', { name: /^Zorlandıklarım 1 kelime/ }))

  expect(screen.getByText('tr-a1')).toBeInTheDocument()
  expect(screen.getByText('1 / 1')).toBeInTheDocument()
})

test('a set can be chosen for the cards, with its unseen words', () => {
  store({ progress: { a1: makeProgress() } })
  renderApp()
  click('Pratik')
  fireEvent.click(screen.getByRole('button', { name: /^Kartlara bak/ }))
  fireEvent.click(screen.getByRole('button', { name: /^Bir set seç/ }))
  fireEvent.click(screen.getByRole('button', { name: /^b/ }))

  expect(screen.getByText('1 / 3')).toBeInTheDocument()
})

test('looking a word up changes nothing', () => {
  renderApp()
  const before = loadData(today)
  click('Kelimelerim')
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'de-b2' } })
  fireEvent.click(screen.getByRole('button', { name: /de-b2/ }))

  click('Seti aç')

  expect(screen.getByRole('button', { name: 'Kartlara bak' })).toBeInTheDocument()
  expect(loadData(today)).toEqual(before)
})

test('the next grammar topic opens from Pratik and changes no word progress', () => {
  store({ progress: { a1: makeProgress() } })
  renderApp()
  click('Pratik')

  fireEvent.click(screen.getByRole('button', { name: /Sıradaki konu/ }))
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  click('Geri')
  expect(screen.getByRole('heading', { name: 'Gramer' })).toHaveFocus()
  click('Geri')

  expect(screen.getByRole('heading', { name: 'Pratik' })).toHaveFocus()
  expect(loadData(today).progress).toEqual({ a1: makeProgress() })
})

test('saves the score of a finished grammar topic', () => {
  store({ progress: { a1: makeProgress() } })
  renderApp()
  click('Pratik')
  fireEvent.click(screen.getByRole('button', { name: /Sıradaki konu/ }))
  fireEvent.click(screen.getByRole('button', { name: /^Sorulara geç/ }))

  // The first option each time: a wrong question comes back until it is answered right.
  for (let turns = 0; !screen.queryByRole('heading', { name: 'Konu bitti' }); turns++) {
    const options = screen.getAllByRole('button').filter((button) => button.matches('.option'))
    fireEvent.click(options[turns % options.length])
    click('Devam')
  }

  expect(Object.keys(loadData(today).grammarScores ?? {})).toHaveLength(1)
})

test('the sentences of the start choices stay under their titles', () => {
  store({ settings: { newPerDay: 10 } })
  renderApp()
  for (let page = 1; page < 4; page++) click('İleri')

  const choice = screen.getByRole('button', { name: /^Seviye testi/ })

  // jsdom has no layout: the class is what puts a note beside the title.
  expect(choice.closest('.deck-inline')).toBeNull()
})

test('a topic opened on the route leads back to it', () => {
  renderApp()
  click('Rota')
  click('Gramer')
  const row = () => screen.getAllByRole('button', { name: / konusu$/ })[0]

  fireEvent.click(row())
  click('Geri')

  expect(screen.getByRole('button', { name: 'Gramer' })).toHaveAttribute('aria-pressed', 'true')
  expect(row()).toHaveFocus()
})

test('the verb round of a set page asks verbs that were never seen', () => {
  const gehen = { ...allWords.words.find((entry) => entry.de === 'gehen')!, setId: 'a' }
  render(<App vocabulary={{ ...vocabulary, words: [...vocabulary.words, gehen] }} />)
  click('Rota')
  click('a kelimeleri')

  click('Bu fiillerin çekimini pratik et')

  expect(screen.getByText('Fiili çek')).toBeInTheDocument()
})
