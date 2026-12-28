import { describe, expect, it } from 'vitest'
import { emptyEntry, type Entry } from './types'
import { summarise, summariseWeek } from './weekly'
import { weekToReview } from '../screens/Week'

const entry = (date: string, fields: Partial<Entry>): Entry => ({
  ...emptyEntry, date, goalId: 'g', updatedAt: '', ...fields,
})

describe('weekly summary', () => {
  it('counts only Monday to Sunday', () => {
    const s = summariseWeek([
      entry('2027-01-03', { did: 'yes', mood: 1 }),
      entry('2027-01-04', { did: 'yes', mood: 4, obstacleShowed: true, usedPlan: true }),
      entry('2027-01-06', { did: 'partly', mood: 3, obstacleShowed: true, usedPlan: false }),
      entry('2027-01-07', { did: 'no', obstacleShowed: true }),
      // Answered "used my plan", then changed the obstacle answer to no.
      entry('2027-01-10', { did: 'yes', obstacleShowed: false, usedPlan: true }),
      entry('2027-01-11', { did: 'yes', mood: 5 }),
    ], '2027-01-04')
    expect(s).toEqual({ yes: 2, partly: 1, mood: 3.5, moodDays: 2, obstacleDays: 3, planDays: 1 })
  })

  it('has no mood average for an empty week', () => {
    expect(summarise([]).mood).toBeNull()
  })
})

describe('which week opens first', () => {
  it('is this week on Sunday, otherwise the last full week', () => {
    expect(weekToReview('2027-01-17', '2027-01-04')).toBe('2027-01-11')
    expect(weekToReview('2027-01-18', '2027-01-04')).toBe('2027-01-11')
    expect(weekToReview('2027-01-06', '2027-01-04')).toBe('2027-01-04')
  })
})
