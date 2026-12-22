import type { StoredData } from '../storage'
import type { LocalDate } from '../types'
import { addDays } from './dates'

export const WEEKLY_GOAL = 5

export interface WeekDay {
  date: LocalDate
  studied: boolean
}

/** The seven days, Monday first, of the week that `today` belongs to. */
export function getWeek(studiedDays: LocalDate[], today: LocalDate): WeekDay[] {
  // `getUTCDay` counts from Sunday; a date without a time is read as UTC.
  const daysSinceMonday = (new Date(today).getUTCDay() + 6) % 7
  const monday = addDays(today, -daysSinceMonday)
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index)
    return { date, studied: studiedDays.includes(date) }
  })
}

/** Returns the data with `day` recorded as a studied day. */
export function addStudiedDay(data: StoredData, day: LocalDate): StoredData {
  const studiedDays = data.studiedDays ?? []
  if (studiedDays.includes(day)) return data
  return { ...data, studiedDays: [...studiedDays, day] }
}
