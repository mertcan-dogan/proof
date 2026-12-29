import { whole } from './small'
import type { DayKey } from './dates'
import type { Entry, EntryFields } from './types'

/** What was written as proof of a step. On a day answered "Hayır" the same line is only a note. */
export const proofOf = (e: EntryFields) => (e.did === 'no' ? '' : e.proof.trim())

/** A day earns a stamp for any step taken, whole or partial, or any proof written. */
export const isStamped = (e: EntryFields) => e.did === 'yes' || e.did === 'partly' || proofOf(e) !== ''

/**
 * A goal's stamped days in order. Stamps are numbered by how many there are,
 * not by date, so a missed day never leaves a hole.
 */
export function stampsFor(entries: Entry[], goalId: string): Entry[] {
  return entries
    .filter((e) => e.goalId === goalId && isStamped(e))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Which stamp each day holds, across all goals. */
export function stampNumbers(entries: Entry[]): Map<DayKey, number> {
  const found = new Map<DayKey, number>()
  for (const id of new Set(entries.map((e) => e.goalId))) {
    stampsFor(entries, id).forEach((e, i) => found.set(e.date, i))
  }
  return found
}

/** Steps to choose from again: not the ones that didn't happen, and the usual ones before the one-offs. */
export function usualSteps(entries: Entry[], goalIds: string[], before: DayKey, count = 3): string[] {
  const done = new Map<string, number>()
  for (const e of entries.filter((e) => goalIds.includes(e.goalId) && e.date < before && e.did !== 'no').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 28)) {
    const step = whole(e.action)
    if (step) done.set(step, (done.get(step) ?? 0) + 1)
  }
  return [...done].sort((a, b) => Math.min(b[1], 5) - Math.min(a[1], 5)).map(([step]) => step).slice(0, count)
}

/** The latest different answers to one question, to reuse with a tap. */
export function recentAnswers(entries: Entry[], field: 'action' | 'whenWhere', before: DayKey, count = 3): string[] {
  const answers = entries
    .filter((e) => e.date < before)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((e) => whole(e[field]))
    .filter(Boolean)
  return [...new Set(answers)].slice(0, count)
}
