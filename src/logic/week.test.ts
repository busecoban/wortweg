import { describe, expect, test } from 'vitest'
import { createData } from '../storage'
import { addStudiedDay, getWeek } from './week'

const dates = (today: string) => getWeek([], today).map((day) => day.date)

describe('getWeek', () => {
  test('runs from Monday to Sunday', () => {
    // 10 May 2026 is a Sunday, 11 May a Monday.
    expect(dates('2026-05-10')[0]).toBe('2026-05-04')
    expect(dates('2026-05-10')[6]).toBe('2026-05-10')
    expect(dates('2026-05-11')[0]).toBe('2026-05-11')
  })

  test('crosses the end of a month and of a year', () => {
    expect(dates('2026-05-01')).toContain('2026-04-27')
    expect(dates('2027-01-01')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ])
  })

  test('marks only the studied days of this week', () => {
    const week = getWeek(['2026-05-03', '2026-05-05'], '2026-05-07')

    expect(week.filter((day) => day.studied).map((day) => day.date)).toEqual(['2026-05-05'])
  })
})

describe('addStudiedDay', () => {
  test('records each day once', () => {
    const data = addStudiedDay(createData('2026-05-10'), '2026-05-10')

    expect(data.studiedDays).toEqual(['2026-05-10'])
    expect(addStudiedDay(data, '2026-05-10')).toBe(data)
  })
})
