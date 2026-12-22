import type { LocalDate } from '../types'

/** The calendar day of a moment in the device's time zone. */
export function toLocalDate(moment: Date): LocalDate {
  return formatDate(moment.getFullYear(), moment.getMonth() + 1, moment.getDate())
}

/** Adds calendar days. Calculates in UTC, where every day has 24 hours. */
export function addDays(date: LocalDate, days: number): LocalDate {
  const [year, month, day] = date.split('-').map(Number)
  const result = new Date(Date.UTC(year, month - 1, day + days))
  return formatDate(result.getUTCFullYear(), result.getUTCMonth() + 1, result.getUTCDate())
}

function formatDate(year: number, month: number, day: number): LocalDate {
  return [
    String(year).padStart(4, '0'),
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-')
}

/** Until this hour, a session that started the day before still belongs to that day. */
export const SESSION_GRACE_HOUR = 4

/** The day a running session counts for, so that midnight does not add cards to it. */
export function getSessionDay(startDay: LocalDate, now: Date): LocalDate {
  const today = toLocalDate(now)
  const isLateNight = today === addDays(startDay, 1) && now.getHours() < SESSION_GRACE_HOUR
  return isLateNight ? startDay : today
}
