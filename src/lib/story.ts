import { returnsOf } from './badges'
import { traitOf } from '../content/traits'
import type { DayKey } from './dates'
import { lastDayOf } from './goals'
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
  missions: { trait: string; texts: { text: string; note: string }[] }[]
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
  const last = lastDayOf(goal)
  // A goal whose count was started again keeps the days written for it before.
  const first = entries.filter((e) => e.goalId === goal.id).reduce((d, e) => (e.date < d ? e.date : d), goal.startDate)
  const within = (r: { date: DayKey }) => r.date >= first && r.date <= last
  const mine = entries.filter((e) => e.goalId === goal.id && within(e))
  const inside = records.filter(within)
  const stamps = stampsFor(mine, goal.id)
  const checks = ofKind(records, 'check')
  const missions = new Map<string, Story['missions'][number]['texts']>()
  for (const m of ofKind(inside, 'mission').filter((m) => m.done)) {
    const name = traitOf(m.trait)?.name ?? ''
    missions.set(name, [...(missions.get(name) ?? []), { text: m.text, note: m.note.trim() }])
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
    returns: returnsOf(new Set(stamps.map((e) => e.date))),
    mood: summary.moodDays >= 3 ? summary.mood : null,
    plans: summary.planDays + ofKind(records, 'plan').reduce((n, p) => n + p.used.filter((d) => d >= first && d <= last).length, 0),
    proofs: somePastProofs(proofs.filter((p) => p.own !== ''), 0).map((p) => ({ ...p, text: p.own ?? p.text })),
    proofCount: proofs.length,
    thoughts: ofKind(inside, 'thought').filter((t) => t.done).length + ofKind(inside, 'experiment').filter((e) => e.done).length,
    minutes: ofKind(inside, 'session').reduce((n, s) => n + s.minutes, 0),
  }
}
