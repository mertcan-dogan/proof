import { traitOf } from '../content/traits'
import { addDays, type DayKey } from './dates'
import { stageOf, type Habit } from './habits'
import { allProofs, somePastProofs, type Proof } from './proofs'
import { ofKind, type AnyRecord } from './records'
import { stampsFor } from './stamps'
import type { Entry, Goal } from './types'
import { summarise } from './weekly'

export interface Story {
  goal: Goal
  /** The first day that belongs to it, also when the count was started again. */
  first: DayKey
  over: boolean
  stamps: Entry[]
  /** Habits done in these days, most done first. */
  habits: { habit: Habit; times: number; before: number; now: number }[]
  missions: { trait: string; texts: string[] }[]
  returns: number
  mood: number | null
  plans: number
  proofs: Proof[]
  proofCount: number
  thoughts: number
  minutes: number
}

/** What one goal's 28 days held. Only what was done; nothing about what wasn't. */
export function storyOf(goal: Goal, entries: Entry[], records: AnyRecord[], today: DayKey): Story {
  const last = addDays(goal.startDate, 27)
  // A goal whose count was started again keeps the days written for it before.
  const first = entries.filter((e) => e.goalId === goal.id).reduce((d, e) => (e.date < d ? e.date : d), goal.startDate)
  const within = (r: { date: DayKey }) => r.date >= first && r.date <= last
  const mine = entries.filter((e) => e.goalId === goal.id && within(e))
  const inside = records.filter(within)
  const stamps = stampsFor(mine, goal.id)
  const checks = ofKind(records, 'check')
  const missions = new Map<string, string[]>()
  for (const m of ofKind(inside, 'mission').filter((m) => m.done)) {
    const name = traitOf(m.trait)?.name ?? ''
    missions.set(name, [...(missions.get(name) ?? []), m.text])
  }
  const summary = summarise(mine)
  const proofs = allProofs(entries, records).filter(within)
  return {
    goal, first, stamps, over: today > last,
    habits: ofKind(records, 'habit')
      .map((habit) => {
        const all = checks.filter((c) => c.habitId === habit.id && c.date <= last)
        const times = all.filter(within).length
        return { habit, times, before: stageOf(all.length - times), now: stageOf(all.length) }
      })
      .filter((h) => h.times > 0)
      .sort((a, b) => b.times - a.times),
    missions: [...missions].map(([trait, texts]) => ({ trait, texts })).sort((a, b) => b.texts.length - a.texts.length),
    returns: stamps.filter((e, i) => i > 0 && e.date > addDays(stamps[i - 1]!.date, 2)).length,
    mood: summary.moodDays >= 3 ? summary.mood : null,
    plans: summary.planDays + ofKind(records, 'plan').reduce((n, p) => n + p.used.filter((d) => d >= first && d <= last).length, 0),
    proofs: somePastProofs(proofs, 0),
    proofCount: proofs.length,
    thoughts: ofKind(inside, 'thought').filter((t) => t.done).length + ofKind(inside, 'experiment').filter((e) => e.done).length,
    minutes: ofKind(inside, 'session').reduce((n, s) => n + s.minutes, 0),
  }
}

/** Distances worth looking back over, longest first. */
const BACK = [365, 180, 90, 28, 7]

/** One proof from this day some time ago, if there was one. */
export function proofFromBefore(proofs: Proof[], day: DayKey): { proof: Proof; ago: string } | null {
  const names: Record<number, string> = { 365: 'Bir yıl önce bugün', 180: 'Altı ay önce', 90: 'Üç ay önce', 28: 'Dört hafta önce bugün', 7: 'Geçen hafta bugün' }
  for (const n of BACK) {
    const proof = proofs.find((p) => p.date === addDays(day, -n))
    if (proof) return { proof, ago: names[n]! }
  }
  return null
}
