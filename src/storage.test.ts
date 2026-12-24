import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { makeProgress } from './logic/testData'
import {
  loadData,
  parseData,
  requestPersistentStorage,
  saveData,
  serializeData,
  type StoredData,
} from './storage'

const TODAY = '2026-05-10'
const FRESH_DATA: StoredData = {
  version: 1,
  progress: {},
  settings: { newPerDay: 10 },
  daily: { date: TODAY, newIntroducedToday: 0 },
}

function makeData(changes: Partial<StoredData> = {}): StoredData {
  return {
    version: 1,
    progress: { haus: makeProgress({ box: 3, wrongCount: 1 }), kochen: makeProgress() },
    settings: { newPerDay: 15 },
    daily: { date: TODAY, newIntroducedToday: 4 },
    ...changes,
  }
}

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('loadData and saveData', () => {
  test('give a fresh start on the first launch', () => {
    expect(loadData(TODAY)).toEqual(FRESH_DATA)
  })

  test('keep all data under one key', () => {
    expect(saveData(makeData())).toBe(true)

    expect(loadData(TODAY)).toEqual(makeData())
    expect(Object.keys(localStorage)).toEqual(['wortweg:v1'])
  })

  test('reset only the daily counter on a new day', () => {
    saveData(makeData())

    expect(loadData('2026-05-11')).toEqual(
      makeData({ daily: { date: '2026-05-11', newIntroducedToday: 0 } }),
    )
  })

  test('start fresh with corrupted data, but keep a copy of it', () => {
    localStorage.setItem('wortweg:v1', '{"version":1,"progress":')

    expect(loadData(TODAY)).toEqual(FRESH_DATA)
    saveData(FRESH_DATA)
    expect(localStorage.getItem('wortweg:unreadable')).toBe('{"version":1,"progress":')
  })

  test('do not fail when storage is blocked', () => {
    const block = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(block)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(block)

    expect(loadData(TODAY)).toEqual(FRESH_DATA)
    expect(saveData(makeData())).toBe(false)
  })
})

describe('export and import', () => {
  test('exported data can be imported without loss', () => {
    expect(parseData(serializeData(makeData()), TODAY)).toEqual(makeData())
  })

  test('a day without new words is kept', () => {
    const data = makeData({ daily: { date: TODAY, newIntroducedToday: 0, newPaused: true } })

    expect(parseData(serializeData(data), TODAY)).toEqual(data)
  })

  test('data of an earlier version with extra new words is still read', () => {
    const old = makeData({ progress: { a1: makeProgress() } })
    const json = JSON.stringify({ ...old, daily: { ...old.daily, extraNewToday: 10 } })

    expect(parseData(json, TODAY)?.progress).toEqual(old.progress)
  })

  test('data exported on an earlier day starts with a new daily counter', () => {
    expect(parseData(serializeData(makeData()), '2026-05-12')?.daily).toEqual({
      date: '2026-05-12',
      newIntroducedToday: 0,
    })
  })

  test.each<[string, unknown]>([
    ['null', null],
    ['a list', []],
    ['another file', { name: 'something else' }],
    ['a newer version', { ...makeData(), version: 2 }],
    ['missing progress', { ...makeData(), progress: undefined }],
    ['progress as a list', { ...makeData(), progress: [] }],
    ['an unknown daily goal', { ...makeData(), settings: { newPerDay: 7 } }],
    ['missing settings', { ...makeData(), settings: undefined }],
    ['an invalid daily date', { ...makeData(), daily: { date: 'today', newIntroducedToday: 0 } }],
    [
      'an invalid backlog flag',
      { ...makeData(), daily: { date: TODAY, newIntroducedToday: 0, newPaused: 1 } },
    ],
    ['a negative counter', { ...makeData(), daily: { date: TODAY, newIntroducedToday: -1 } }],
  ])('rejects %s', (_, data) => {
    expect(parseData(JSON.stringify(data), TODAY)).toBeNull()
  })

  test.each<[string, object]>([
    ['box', { box: 6 }],
    ['due date', { dueDate: '2026-02-30' }],
    ['last seen date', { lastSeen: null }],
    ['lapsed value', { lapsed: 'yes' }],
    ['learned value', { learned: undefined }],
    ['mistake counter', { wrongCount: 1.5 }],
    ['mistake counter by type', { wrongByType: { meaning: 0, article: 0 } }],
  ])('rejects a word with an invalid %s', (_, changes) => {
    const progress = { kochen: makeProgress(), haus: { ...makeProgress(), ...changes } }

    expect(parseData(JSON.stringify({ ...makeData(), progress }), TODAY)).toBeNull()
  })

  test('rejects text that is not JSON', () => {
    expect(parseData('not JSON', TODAY)).toBeNull()
  })

  test('reading a file never changes the stored data', () => {
    saveData(makeData())

    parseData('not JSON', TODAY)
    parseData(serializeData(FRESH_DATA), TODAY)

    expect(loadData(TODAY)).toEqual(makeData())
  })
})

describe('requestPersistentStorage', () => {
  test.each([true, false])('returns the decision of the browser: %s', async (decision) => {
    vi.stubGlobal('navigator', { storage: { persist: async () => decision } })

    expect(await requestPersistentStorage()).toBe(decision)
  })

  test.each<[string, object]>([
    ['has no storage API', {}],
    ['cannot persist storage', { storage: {} }],
    ['refuses with an error', { storage: { persist: () => Promise.reject(new Error()) } }],
  ])('returns false when the browser %s', async (_, navigator) => {
    vi.stubGlobal('navigator', navigator)

    expect(await requestPersistentStorage()).toBe(false)
  })
})

describe('optional fields', () => {
  test('keeps the first day, the skip and the last practice round', () => {
    const data = makeData({
      progress: {
        a1: makeProgress({ firstDay: { types: ['article', 'sentence'], extra: true } }),
        a2: makeProgress({ box: 4, skipCheck: true }),
      },
      lastPractice: { mode: 'mixed', setId: 'a', date: TODAY, correct: 7, total: 10 },
      studiedDays: [TODAY],
    })

    expect(parseData(serializeData(data), TODAY)).toEqual(data)
  })

  test.each<[string, object]>([
    ['question type', { progress: { a1: { ...makeProgress(), firstDay: { types: ['x'] } } } }],
    ['retry type', { progress: { a1: { ...makeProgress(), retryType: 'x' } } }],
    ['skip flag', { progress: { a1: { ...makeProgress(), skipCheck: 'yes' } } }],
    ['practice mode', { lastPractice: { mode: 'x', date: TODAY, correct: 1, total: 1 } }],
    ['studied day', { studiedDays: ['2026-02-30'] }],
    [
      'count of reverse mistakes',
      { progress: { a1: makeProgress({ wrongByType: { meaning: 0, article: 0, sentence: 0, reverse: -1 } }) } },
    ],
    ['finished level flag', { settings: { newPerDay: 10, levelDoneShown: 'yes' } }],
    ['list of studied days', { studiedDays: '2026-05-10' }],
  ])('rejects an unknown %s', (_, changes) => {
    expect(parseData(JSON.stringify({ ...makeData(), ...changes }), TODAY)).toBeNull()
  })
})

describe('grammar scores', () => {
  test('survive export and import', () => {
    const data = makeData({ grammarScores: { 'a1-1-1': 9 } })

    expect(parseData(serializeData(data), TODAY)).toEqual(data)
  })
})

describe('plural answers', () => {
  test('are kept, with the retry and the practice round', () => {
    const wrongByType = { meaning: 0, article: 0, sentence: 0, plural: 1 }
    const data = makeData({
      progress: { a1: makeProgress({ box: 3, retryType: 'plural', wrongByType }) },
      lastPractice: { mode: 'plural', date: TODAY, correct: 2, total: 3 },
    })

    expect(parseData(serializeData(data), TODAY)).toEqual(data)
  })
})

describe('the removed read-aloud setting', () => {
  test('does not keep older data from loading', () => {
    const data = { ...makeData(), settings: { newPerDay: 10, readAloud: true } }

    expect(parseData(JSON.stringify(data), TODAY)).not.toBeNull()
  })
})

describe('the seen introduction', () => {
  test('is kept', () => {
    const data = makeData({ settings: { newPerDay: 10, onboardingSeen: true } })

    expect(parseData(serializeData(data), TODAY)).toEqual(data)
  })

  test('must be a boolean', () => {
    const data = { ...makeData(), settings: { newPerDay: 10, onboardingSeen: 'yes' } }

    expect(parseData(JSON.stringify(data), TODAY)).toBeNull()
  })
})
