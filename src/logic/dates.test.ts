import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { addDays, toLocalDate } from './dates'

// Berlin changes its clocks on 29 March and 25 October 2026.
beforeEach(() => vi.stubEnv('TZ', 'Europe/Berlin'))
afterEach(() => vi.unstubAllEnvs())

describe('toLocalDate', () => {
  test('uses the local day, not the UTC day', () => {
    const justAfterMidnight = new Date('2026-07-01T22:30:00Z')

    expect(toLocalDate(justAfterMidnight)).toBe('2026-07-02')
  })

  test('changes at local midnight', () => {
    expect(toLocalDate(new Date(2026, 0, 5, 23, 59, 59))).toBe('2026-01-05')
    expect(toLocalDate(new Date(2026, 0, 6, 0, 0, 0))).toBe('2026-01-06')
  })
})

describe('addDays', () => {
  test.each([
    ['a normal day', '2026-05-10', 4, '2026-05-14'],
    ['the end of a month', '2026-04-30', 1, '2026-05-01'],
    ['the end of a year', '2026-12-28', 7, '2027-01-04'],
    ['a leap day', '2028-02-28', 1, '2028-02-29'],
    ['February without a leap day', '2027-02-28', 1, '2027-03-01'],
    ['the start of summer time', '2026-03-28', 2, '2026-03-30'],
    ['the end of summer time', '2026-10-24', 2, '2026-10-26'],
  ])('handles %s', (_, date, days, expected) => {
    expect(addDays(date, days)).toBe(expected)
  })
})
