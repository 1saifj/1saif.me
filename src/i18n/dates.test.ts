import { describe, expect, it } from 'vitest'
import { formatDay, formatDayOfYear, formatMonth, yearOf } from './dates'

describe('dates', () => {
  // Midnight in Iraq, which is still the day and the month before in UTC.
  const date = new Date('2024-09-01T00:00:00+03:00')

  it('names the day in Iraq, in the site’s own words', () => {
    expect(formatDay(date, 'en')).toBe('1 September 2024')
    expect(formatDayOfYear(date, 'en')).toBe('1 Sep')
    expect(formatMonth(date, 'en')).toBe('Sep 2024')
    expect(formatDay(date, 'ar')).toBe('1 أيلول 2024')
    expect(yearOf(new Date('2025-01-01T00:00:00+03:00'))).toBe(2025)
    expect(formatMonth(date, 'ar')).toBe('أيلول 2024')
  })

  it('uses the same Arabic month names as the platform', () => {
    const platform = new Intl.DateTimeFormat('ar-IQ-u-nu-latn', { month: 'long', timeZone: 'Asia/Baghdad' })

    for (let month = 0; month < 12; month++) {
      const day = new Date(Date.UTC(2026, month, 15))
      expect(formatMonth(day, 'ar')).toBe(`${platform.format(day)} 2026`)
    }
  })
})
