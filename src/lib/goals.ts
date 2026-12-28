import { GOAL_DAYS, goalDayNumber, goalEnd, type DayKey } from './dates'
import type { Goal } from './types'

export const activeGoal = (goals: Goal[]) => goals.find((g) => g.status === 'active') ?? null

export const pastGoals = (goals: Goal[]) =>
  goals.filter((g) => g.status === 'archived').sort((a, b) => b.startDate.localeCompare(a.startDate))

/**
 * The goal a day belongs to. After starting a new goal on day 28, the rest of
 * that evening still belongs to the goal that is finishing.
 */
export function goalFor(goals: Goal[], day: DayKey): Goal | null {
  const covers = (g: Goal) => {
    const n = goalDayNumber(g.startDate, day)
    return n >= 1 && n <= GOAL_DAYS
  }
  const active = activeGoal(goals)
  if (active && covers(active)) return active
  return pastGoals(goals).find(covers) ?? active
}

/** Goals never overlap: the earliest a new one can start, if any came before. */
export function earliestStart(finished: Goal[]): DayKey | null {
  return finished.map((g) => goalEnd(g.startDate)).sort().at(-1) ?? null
}
