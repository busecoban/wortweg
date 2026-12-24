import { addDays } from './logic/dates'
import type { GrammarScores } from './logic/grammarRound'
import { LEVELS } from './logic/levels'
import { getDaily, type ProgressById } from './logic/session'
import type {
  DailyState,
  Level,
  LocalDate,
  PracticeResult,
  Settings,
  WordProgress,
} from './types'

export const STORAGE_KEY = 'wortweg:v1'
/** Keeps data that could not be read, so that it is not lost with the next save. */
const UNREADABLE_KEY = 'wortweg:unreadable'
/** Increase this when the format changes, and convert older versions in `parseData`. */
const VERSION = 1

export const NEW_PER_DAY_OPTIONS = [5, 10, 15, 20]
const DEFAULT_NEW_PER_DAY = 10
/** The types that also have a practice mode of their own. */
const PRACTICE_TYPES = ['meaning', 'article', 'sentence', 'plural', 'conjugation']
const QUESTION_TYPES = [...PRACTICE_TYPES, 'reverse']

/** Everything the app stores on the device; exported files have the same format. */
export interface StoredData {
  version: typeof VERSION
  progress: ProgressById
  settings: Settings
  daily: DailyState
  lastPractice?: PracticeResult
  /** The days with an answer in a session or with a finished practice round. */
  studiedDays?: LocalDate[]
  /** Best score of each finished grammar topic. */
  grammarScores?: GrammarScores
}

/** Data of a fresh start: no progress, default settings. */
export function createData(today: LocalDate): StoredData {
  return {
    version: VERSION,
    progress: {},
    settings: { newPerDay: DEFAULT_NEW_PER_DAY },
    daily: { date: today, newIntroducedToday: 0 },
  }
}

/** Loads the stored data. Missing or unreadable data gives a fresh start. */
export function loadData(today: LocalDate): StoredData {
  const json = readItem()
  if (json === null) return createData(today)

  const data = parseData(json, today)
  if (data) return data

  writeItem(UNREADABLE_KEY, json)
  return createData(today)
}

/** Returns whether the data was saved; storage can be full or blocked. */
export function saveData(data: StoredData): boolean {
  return writeItem(STORAGE_KEY, serializeData(data))
}

export function serializeData(data: StoredData): string {
  return JSON.stringify(data)
}

/** Reads stored or exported data. Returns `null` if any part of it is invalid. */
export function parseData(json: string, today: LocalDate): StoredData | null {
  try {
    const data: unknown = JSON.parse(json)
    return isStoredData(data) ? { ...data, daily: getDaily(data.daily, today) } : null
  } catch {
    return null
  }
}

/** Asks the browser not to delete the data. Returns whether the storage is persistent. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

function readItem(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeItem(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function isStoredData(value: unknown): value is StoredData {
  return (
    isRecord(value) &&
    value.version === VERSION &&
    isRecord(value.progress) &&
    Object.values(value.progress).every(isWordProgress) &&
    isRecord(value.settings) &&
    NEW_PER_DAY_OPTIONS.includes(value.settings.newPerDay as number) &&
    (value.settings.onboardingSeen === undefined ||
      typeof value.settings.onboardingSeen === 'boolean') &&
    (value.settings.levelDoneShown === undefined ||
      typeof value.settings.levelDoneShown === 'boolean') &&
    (value.settings.newWordsLevel === undefined ||
      LEVELS.includes(value.settings.newWordsLevel as Level)) &&
    (value.settings.newWordsStartSet === undefined ||
      typeof value.settings.newWordsStartSet === 'string') &&
    (value.settings.cardFront === undefined ||
      value.settings.cardFront === 'de' ||
      value.settings.cardFront === 'tr') &&
    isRecord(value.daily) &&
    isLocalDate(value.daily.date) &&
    isCount(value.daily.newIntroducedToday) &&
    (value.daily.newPaused === undefined || typeof value.daily.newPaused === 'boolean') &&
    (value.lastPractice === undefined || isPracticeResult(value.lastPractice)) &&
    (value.grammarScores === undefined ||
      (isRecord(value.grammarScores) && Object.values(value.grammarScores).every(isCount))) &&
    (value.studiedDays === undefined ||
      (Array.isArray(value.studiedDays) && value.studiedDays.every(isLocalDate)))
  )
}

function isWordProgress(value: unknown): value is WordProgress {
  return (
    isRecord(value) &&
    [1, 2, 3, 4, 5].includes(value.box as number) &&
    isLocalDate(value.dueDate) &&
    isLocalDate(value.lastSeen) &&
    (value.retryType === undefined || QUESTION_TYPES.includes(value.retryType as string)) &&
    typeof value.lapsed === 'boolean' &&
    typeof value.learned === 'boolean' &&
    isCount(value.wrongCount) &&
    isRecord(value.wrongByType) &&
    isCount(value.wrongByType.meaning) &&
    isCount(value.wrongByType.article) &&
    isCount(value.wrongByType.sentence) &&
    (value.wrongByType.reverse === undefined || isCount(value.wrongByType.reverse)) &&
    (value.wrongByType.plural === undefined || isCount(value.wrongByType.plural)) &&
    (value.wrongByType.conjugation === undefined || isCount(value.wrongByType.conjugation)) &&
    (value.firstDay === undefined || isFirstDay(value.firstDay)) &&
    (value.skipCheck === undefined || typeof value.skipCheck === 'boolean')
  )
}

function isFirstDay(value: unknown): boolean {
  return (
    isRecord(value) &&
    Array.isArray(value.types) &&
    value.types.every((type) => QUESTION_TYPES.includes(type as string)) &&
    (value.extra === undefined || typeof value.extra === 'boolean')
  )
}

function isPracticeResult(value: unknown): boolean {
  return (
    isRecord(value) &&
    [...PRACTICE_TYPES, 'mixed', 'hard'].includes(value.mode as string) &&
    (value.setId === undefined || typeof value.setId === 'string') &&
    isLocalDate(value.date) &&
    isCount(value.correct) &&
    isCount(value.total)
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCount(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= 0
}

/** Also rejects days that do not exist, such as `2026-02-30`. */
function isLocalDate(value: unknown): boolean {
  return (
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value
  )
}
