import { addDays, weekday, type DayKey } from './dates'
import type { RecordOf } from './records'

export type Habit = RecordOf<'habit'>
export type Check = RecordOf<'check'>

export const checkId = (habitId: string, day: DayKey) => `check:${day}:${habitId}`

export const isDue = (h: Habit, day: DayKey) => day >= h.date && h.days.includes(weekday(day))

export const inOrder = (habits: Habit[]) =>
  [...habits].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))

/**
 * How many times a habit has to be done to reach each size. It counts what was
 * done and nothing else, so a plant can only ever grow.
 */
export const stages = [
  { at: 0, name: 'Tohum' },
  { at: 1, name: 'Filiz' },
  { at: 7, name: 'Tomurcuk' },
  { at: 21, name: 'İlk çiçek' },
  { at: 45, name: 'Tam çiçek' },
  { at: 66, name: 'Çiçek demeti' },
] as const

export const stageOf = (count: number) => stages.findLastIndex((s) => count >= s.at)

/** "5 kez", or "5 gün" for a habit being left behind. */
export const times = (h: Habit, count: number) => `${count} ${h.kind === 'quit' ? 'gün' : 'kez'}`
/** The same on its own, where "4 gün" beside a habit being left could be read the wrong way round. */
export const tally = (h: Habit, count: number) => (h.kind === 'quit' && count ? timesDone(h, count) : times(h, count))
/** The same as a sentence. */
export const timesDone = (h: Habit, count: number) => `${times(h, count)} ${h.kind === 'quit' ? 'uzak durdun' : 'yaptın'}`

/** Text for what comes next, or null when fully grown. */
export function untilNext(h: Habit, count: number): string | null {
  const next = stages[stageOf(count) + 1]
  return next ? `Sıradaki: ${next.name}, ${times(h, next.at - count)} sonra` : null
}

export interface HabitStats {
  count: number
  /** Last 28 days, oldest first. */
  days: { day: DayKey; due: boolean; done: Check['size'] | null }[]
  /** Times it was picked up again after two or more planned days off. */
  returns: number
  /** One gentle change worth considering, if the last days suggest it. */
  hint: 'shrink' | 'grow' | null
}

export function habitStats(habit: Habit, checks: Check[], today: DayKey): HabitStats {
  const done = new Map(checks.filter((c) => c.habitId === habit.id).map((c) => [c.date, c.size]))
  const dates = [...done.keys()].sort()

  let returns = 0
  for (let i = 1; i < dates.length; i++) {
    let missed = 0
    for (let d = addDays(dates[i - 1]!, 1); d < dates[i]! && missed < 2; d = addDays(d, 1)) {
      if (isDue(habit, d)) missed++
    }
    if (missed >= 2) returns++
  }

  // Today isn't over, so advice only looks at finished days.
  const due = Array.from({ length: 14 }, (_, i) => addDays(today, -14 + i)).filter((d) => isDue(habit, d))
  const week = due.filter((d) => d >= addDays(today, -7))
  const kept = due.filter((d) => done.has(d))
  const hint =
    // Someone who has just picked it up again needs no advice.
    habit.kind === 'build' && habit.date <= addDays(today, -7) && !(dates.at(-1)! >= addDays(today, -2)) && week.length >= 3 && week.filter((d) => done.has(d)).length <= 1
      ? 'shrink'
      : habit.kind === 'build' && habit.tiny.trim() && due.length >= 8 && kept.length >= due.length * 0.85 &&
          kept.filter((d) => done.get(d) === 'tiny').length >= kept.length * 0.7
        ? 'grow'
        : null

  return {
    count: dates.length,
    days: Array.from({ length: 28 }, (_, i) => {
      const day = addDays(today, i - 27)
      return { day, due: isDue(habit, day), done: done.get(day) ?? null }
    }),
    returns,
    hint,
  }
}
