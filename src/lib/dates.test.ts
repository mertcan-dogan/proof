import { describe, expect, it } from 'vitest'
import {
  addDays, addMonths, daysBetween, formatDay, formatMonth, formatWeek, isSunday, monthGrid, weekOf, goalDayNumber, goalEnd, isDayKey, journalDay, phaseFor,
} from './dates'

const at = (iso: string) => new Date(iso)

describe('which day a moment belongs to', () => {
  it('keeps the evening before until 3am, in winter', () => {
    expect(journalDay(at('2027-01-04T23:59:59Z'))).toBe('2027-01-04')
    expect(journalDay(at('2027-01-05T00:30:00Z'))).toBe('2027-01-04')
    expect(journalDay(at('2027-01-05T02:59:59Z'))).toBe('2027-01-04')
    expect(journalDay(at('2027-01-05T03:00:00Z'))).toBe('2027-01-05')
  })

  it('uses UK summer time in summer', () => {
    // 01:59 UTC is 02:59 in London, 02:00 UTC is 03:00.
    expect(journalDay(at('2027-07-01T01:59:59Z'))).toBe('2027-06-30')
    expect(journalDay(at('2027-07-01T02:00:00Z'))).toBe('2027-07-01')
  })

  it('handles the night the clocks go forward (28 March 2027)', () => {
    expect(journalDay(at('2027-03-28T00:59:59Z'))).toBe('2027-03-27')
    expect(journalDay(at('2027-03-28T01:00:00Z'))).toBe('2027-03-27') // 02:00 BST
    expect(journalDay(at('2027-03-28T02:00:00Z'))).toBe('2027-03-28') // 03:00 BST
  })

  it('handles the night the clocks go back (31 October 2027)', () => {
    expect(journalDay(at('2027-10-31T00:30:00Z'))).toBe('2027-10-30') // first 01:30
    expect(journalDay(at('2027-10-31T01:30:00Z'))).toBe('2027-10-30') // second 01:30
    expect(journalDay(at('2027-10-31T03:00:00Z'))).toBe('2027-10-31')
  })

  it('rolls back across a new year', () => {
    expect(journalDay(at('2027-01-01T01:00:00Z'))).toBe('2026-12-31')
  })

  it('never skips or repeats a day across a whole year of hours', () => {
    let previous = journalDay(at('2027-01-01T12:00:00Z'))
    for (let h = 1; h <= 365 * 24; h++) {
      const day = journalDay(new Date(Date.UTC(2027, 0, 1, 12 + h)))
      if (day !== previous) expect(day).toBe(addDays(previous, 1))
      previous = day
    }
    expect(previous).toBe('2028-01-01')
  })
})

describe('morning or evening', () => {
  it('switches at 5pm and stays evening until 3am', () => {
    expect(phaseFor(at('2027-01-04T03:00:00Z'))).toBe('morning')
    expect(phaseFor(at('2027-01-04T16:59:00Z'))).toBe('morning')
    expect(phaseFor(at('2027-01-04T17:00:00Z'))).toBe('evening')
    expect(phaseFor(at('2027-01-05T01:00:00Z'))).toBe('evening')
    expect(phaseFor(at('2027-07-01T16:00:00Z'))).toBe('evening') // 5pm in summer
  })
})

describe('goal dates', () => {
  it('ends 28 days later, with day 28 the day before', () => {
    expect(goalEnd('2027-01-04')).toBe('2027-02-01')
    expect(goalDayNumber('2027-01-04', '2027-01-04')).toBe(1)
    expect(goalDayNumber('2027-01-04', '2027-01-31')).toBe(28)
    expect(goalDayNumber('2027-01-04', '2027-01-03')).toBe(0)
  })

  it('counts whole days across both clock changes', () => {
    expect(goalEnd('2027-03-15')).toBe('2027-04-12')
    expect(goalEnd('2027-10-18')).toBe('2027-11-15')
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
  })

  it('handles leap years', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
  })
})

describe('day labels', () => {
  it('rejects impossible dates', () => {
    expect(isDayKey('2027-02-29')).toBe(false)
    expect(isDayKey('2027-13-01')).toBe(false)
    expect(isDayKey('')).toBe(false)
    expect(isDayKey('2028-02-29')).toBe(true)
  })

  it('reads naturally', () => {
    expect(formatDay('2027-01-04')).toBe('4 Ocak Pazartesi')
  })
})

describe('months', () => {
  it('starts weeks on Monday', () => {
    const jan = monthGrid('2027-01') // 1 January 2027 is a Friday
    expect(jan.slice(0, 5)).toEqual([null, null, null, null, '2027-01-01'])
    expect(jan.at(-1)).toBe('2027-01-31')
    expect(monthGrid('2027-02')[0]).toBe('2027-02-01') // a Monday
    expect(monthGrid('2027-08').slice(0, 7)).toEqual([...Array(6).fill(null), '2027-08-01']) // a Sunday
    expect(monthGrid('2028-02').filter(Boolean)).toHaveLength(29)
  })

  it('has every day exactly once in the clock-change months', () => {
    expect(new Set(monthGrid('2027-03').filter(Boolean)).size).toBe(31)
    expect(new Set(monthGrid('2027-10').filter(Boolean)).size).toBe(31)
  })

  it('moves across years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(formatMonth('2027-01')).toBe('Ocak 2027')
  })
})

describe('weeks', () => {
  it('runs Monday to Sunday', () => {
    expect(weekOf('2027-01-04')).toBe('2027-01-04')
    expect(weekOf('2027-01-10')).toBe('2027-01-04')
    expect(weekOf('2027-01-11')).toBe('2027-01-11')
    expect(isSunday('2027-01-10')).toBe(true)
    expect(isSunday('2027-01-11')).toBe(false)
  })

  it('is right on the Sundays the clocks change', () => {
    expect(isSunday('2027-03-28')).toBe(true)
    expect(weekOf('2027-03-28')).toBe('2027-03-22')
    expect(weekOf('2027-10-31')).toBe('2027-10-25')
  })

  it('reads naturally, within and across months', () => {
    expect(formatWeek('2027-01-04')).toBe('4–10 Ocak')
    expect(formatWeek('2026-12-28')).toBe('28 Aralık – 3 Ocak')
  })
})
