import { addDays, type DayKey } from './dates'
import type { Entry } from './types'

export interface Summary {
  yes: number
  partly: number
  /** Null when no mood was recorded. */
  mood: number | null
  moodDays: number
  obstacleDays: number
  planDays: number
}

export function summarise(days: Entry[]): Summary {
  const moods = days.map((e) => e.mood).filter((m) => m !== null)
  const obstacle = days.filter((e) => e.obstacleShowed === true)
  return {
    yes: days.filter((e) => e.did === 'yes').length,
    partly: days.filter((e) => e.did === 'partly').length,
    mood: moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null,
    moodDays: moods.length,
    obstacleDays: obstacle.length,
    // The plan only counts on days the obstacle appeared.
    planDays: obstacle.filter((e) => e.usedPlan === true).length,
  }
}

export function summariseWeek(entries: Entry[], week: DayKey): Summary {
  const sunday = addDays(week, 6)
  return summarise(entries.filter((e) => e.date >= week && e.date <= sunday))
}
