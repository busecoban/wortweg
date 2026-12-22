import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { App } from './App'
import { makeProgress, makeVocabulary } from './logic/testData'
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
const getCount = (label: string) => screen.getByText(label).nextSibling?.textContent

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

  test('shows the progress of the last open set', () => {
    const advanced = makeProgress({ box: 3 })
    store({ progress: { a1: advanced, a2: advanced, a3: advanced, a4: makeProgress() } })
    renderApp()

    expect(screen.getByText('4 / 5 görüldü')).toBeInTheDocument()
    expect(
      screen.getByText('İyi bildiğin kelime: 3. 4 olunca sıradaki set açılır.'),
    ).toBeInTheDocument()
  })

  test('shows the work of the new day when the app stays open at midnight', () => {
    vi.useFakeTimers({ now: new Date(2026, 4, 10, 23, 59, 30) })
    store({ daily: { date: today, newIntroducedToday: 10 } })
    renderApp()
    expect(screen.getByRole('heading', { name: 'Bugün tamam ✓' })).toBeInTheDocument()

    act(() => void vi.advanceTimersByTime(60_000))

    expect(getCount('yeni kelime')).toBe('5')
  })

  test('says that the day is done, without counts, and how many come back tomorrow', () => {
    const tomorrow = makeProgress({ dueDate: '2026-05-11' })
    store({ progress: { a1: tomorrow, a2: tomorrow }, daily: { date: today, newIntroducedToday: 10 } })
    renderApp()

    expect(screen.getByRole('heading', { name: 'Bugün tamam ✓' })).toBeInTheDocument()
    expect(screen.getByText('Yarın 2 tekrar seni bekliyor.')).toBeInTheDocument()
    expect(screen.queryByText('tekrar')).not.toBeInTheDocument()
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

  test('still offers new words on request after a backlog, with a warning', () => {
    const many = makeVocabulary({ a: 40 })
    store({
      progress: { a1: makeProgress({ dueDate: '2026-05-11' }) },
      daily: { date: today, newIntroducedToday: 0, newPaused: true },
    })
    render(<App vocabulary={many} />)

    click('Pratik')

    const button = screen.getByRole('button', { name: /^Yeni kelime al/ })
    expect(button).toBeEnabled()
    expect(button).toHaveTextContent('yükü artırır')
  })

  test('has no start button when all words of the open sets were asked', () => {
    const seen = makeProgress({ dueDate: '2026-05-11' })
    store({ progress: { a1: seen, a2: seen, a3: seen, a4: seen, a5: seen } })
    renderApp()

    expect(screen.queryByRole('button', { name: 'Başla' })).not.toBeInTheDocument()
    expect(screen.getByText('Yarın 5 tekrar seni bekliyor.')).toBeInTheDocument()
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

test('navigates between the four screens', () => {
  renderApp()

  click('Pratik')
  expect(screen.getByRole('heading', { name: 'Pratik' })).toBeInTheDocument()

  click('Rota')
  expect(screen.getByRole('heading', { name: 'Rota' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Rota' })).toHaveAttribute('aria-current', 'page')

  click('Ayarlar')
  expect(screen.getByRole('heading', { name: 'Ayarlar' })).toBeInTheDocument()

  click('Bugün')
  expect(screen.getByRole('heading', { name: 'Wortweg' })).toBeInTheDocument()
})

describe('settings', () => {
  test('a changed daily goal is saved and used on the home screen', () => {
    renderApp()
    expect(getCount('yeni kelime')).toBe('5')
    click('Ayarlar')
    expect(screen.getByRole('radio', { name: '10' })).toBeChecked()

    fireEvent.click(screen.getByRole('radio', { name: '5' }))

    expect(screen.getByRole('radio', { name: '5' })).toBeChecked()
    expect(loadData(today).settings.newPerDay).toBe(5)

    store({ ...loadData(today), daily: { date: today, newIntroducedToday: 3 } })
    fireEvent(window, new StorageEvent('storage'))
    click('Bugün')
    expect(getCount('yeni kelime')).toBe('2')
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
      expect(screen.getByRole('alert')).toHaveFocus()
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
    expect(screen.getByRole('heading', { name: 'Bugün tamam ✓' })).toBeInTheDocument()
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

    expect(getCount('yeni kelime')).toBe('4')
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

    expect(screen.getByRole('heading', { name: 'Bugün bitti' })).toBeInTheDocument()
    expect(loadData(today).progress.a2.lastSeen).toBe(today)
  })

  test('keeps the day when another tab saves after midnight', () => {
    store({ daily: { date: today, newIntroducedToday: 9 } })
    renderApp()
    click('Başla')

    passMidnight(0)
    fireEvent(window, new StorageEvent('storage'))
    answer(true)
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

describe('new words on the practice screen', () => {
  const tomorrow = makeProgress({ dueDate: '2026-05-11' })
  const takeButton = () => screen.getByRole('button', { name: /^Yeni kelime al/ })

  test('are locked until the work of today is done', () => {
    renderApp()
    click('Pratik')

    expect(takeButton()).toBeDisabled()
    expect(takeButton()).toHaveTextContent('Önce Bugün ekranındaki işi bitir.')
  })

  test('run as their own session and come back tomorrow', () => {
    store({ progress: { a1: tomorrow, a2: tomorrow }, daily: { date: today, newIntroducedToday: 10 } })
    renderApp()
    click('Pratik')
    expect(takeButton()).toHaveTextContent('3 kelime')
    expect(takeButton()).toHaveTextContent('yarın tekrar olarak gelir')

    fireEvent.click(takeButton())
    for (const id of ['a3', 'a4', 'a5']) {
      expect(answer(true)).toBe(id)
      click('Devam')
    }

    expect(screen.getByRole('heading', { name: 'Yeni kelimeler bitti' })).toBeInTheDocument()
    expect(loadData(today).progress.a3).toMatchObject({ dueDate: '2026-05-11' })
    click('Tamam')
    expect(screen.getByRole('heading', { name: 'Pratik' })).toHaveFocus()
    expect(takeButton()).toBeDisabled()
    expect(takeButton()).toHaveTextContent('Açık setlerde yeni kelime kalmadı.')
  })

  test('do not reopen the day when they are left unfinished', () => {
    store({ progress: { a1: tomorrow }, daily: { date: today, newIntroducedToday: 10 } })
    renderApp()
    click('Pratik')
    fireEvent.click(takeButton())
    answer(true)
    click('Oturumu kapat')

    click('Bugün')

    expect(screen.getByRole('heading', { name: 'Bugün tamam ✓' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Başla' })).not.toBeInTheDocument()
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

    expect(screen.getByRole('button', { name: /^Anlam 2 kelime/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /^der \/ die \/ das 1 kelime/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /^Cümle 2 kelime/ })).toBeEnabled()
    expect(screen.getByText('das')).toHaveClass('article-das')
  })

  test('is not available before the first words were asked', () => {
    renderApp()
    click('Pratik')

    for (const name of [/^Anlam/, /^der/, /^Cümle/]) {
      expect(screen.getByRole('button', { name })).toBeDisabled()
    }
    expect(screen.getAllByText(/Önce Bugün ekranında birkaç/)).toHaveLength(3)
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

  test('runs a round to the summary without changing the stored data', () => {
    openPractice()
    const stored = localStorage.getItem('wortweg:v1')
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
    expect(localStorage.getItem('wortweg:v1')).toBe(stored)

    click('Tamam')
    expect(screen.getByRole('heading', { name: 'Pratik' })).toHaveFocus()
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
  click('Bugün')
  expect(canUpdate()).toBe(true)

  click('Başla')
  expect(canUpdate()).toBe(false)
  answer(true)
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

  test('leads through three pages to the home screen and is not shown again', () => {
    renderApp()
    expect(title('Her gün 10 yeni kelime gelir')).toHaveFocus()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()

    click('İleri')
    expect(title('Doğru bildikçe aralıklar uzar')).toHaveFocus()
    click('İleri')
    expect(title('Yeni setler açılır')).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Atla' })).not.toBeInTheDocument()
    click('Başlayalım')

    expect(title('Wortweg')).toHaveFocus()
    expect(loadData(today).settings.onboardingSeen).toBe(true)

    cleanup()
    renderApp()
    expect(title('Wortweg')).toBeInTheDocument()
  })

  test('can be skipped and is not shown again', () => {
    renderApp()

    click('Atla')

    expect(title('Wortweg')).toBeInTheDocument()
    cleanup()
    renderApp()
    expect(title('Wortweg')).toBeInTheDocument()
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

    expect(title('Wortweg')).toBeInTheDocument()
  })

  test('closes and warns when it cannot be saved', () => {
    renderApp()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })

    click('Atla')

    expect(title('Wortweg')).toBeInTheDocument()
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
