import { GOAL_DAYS, addDays, journalDay, type DayKey } from './dates'
import type { Goal } from './types'

export const activeGoal = (goals: Goal[]) => goals.find((g) => g.status === 'active') ?? null

export const pastGoals = (goals: Goal[]) =>
  goals.filter((g) => g.status === 'archived').sort((a, b) => b.startDate.localeCompare(a.startDate))

/** A goal's last day: its 28th, or the day it was closed when the wish came true before that. */
export function lastDayOf(goal: Goal): DayKey {
  const full = addDays(goal.startDate, GOAL_DAYS - 1)
  if (goal.status !== 'archived' || goal.finalReview?.reached !== 'yes') return full
  const closed = journalDay(new Date(goal.updatedAt))
  return closed < goal.startDate ? goal.startDate : closed < full ? closed : full
}

/**
 * The goal a day belongs to. After starting a new goal on day 28, the rest of
 * that evening still belongs to the goal that is finishing.
 */
export function goalFor(goals: Goal[], day: DayKey): Goal | null {
  const covers = (g: Goal) => day >= (g.firstDate ?? g.startDate) && day <= lastDayOf(g)
  const active = activeGoal(goals)
  if (active && covers(active)) return active
  return pastGoals(goals).find(covers) ?? active
}

/**
 * The earliest a new goal can start, if any came before: after the 28 days, or
 * tomorrow when the wish has already come true.
 */
export function earliestStart(finished: Goal[], today = journalDay()): DayKey | null {
  return finished.map((g) => {
    const next = addDays(lastDayOf(g), 1)
    return g.status === 'active' && g.finalReview?.reached === 'yes' && today < next ? addDays(today, 1) : next
  }).sort().at(-1) ?? null
}
