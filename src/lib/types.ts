import { journalDay, type DayKey } from './dates'

export interface IfThenPlan {
  ifText: string
  thenText: string
}

export interface PlanVersion extends IfThenPlan {
  /** When this version stopped being the current plan (ISO time). */
  replacedAt: string
}

export interface GoalFields {
  identity: string
  wish: string
  outcome: string
  obstacle: string
  plan: IfThenPlan
  startDate: DayKey
}

/** Answers from the end of a goal's 28 days. */
export interface FinalReviewFields {
  changed: string
  proudest: string
  carry: string
  /** What became of the wish. Missing in reviews written before it was asked. */
  reached?: 'yes' | 'partly' | 'no' | null
}

export const emptyFinalReview: FinalReviewFields = { changed: '', proudest: '', carry: '', reached: null }

export interface Goal extends GoalFields {
  id: string
  status: 'active' | 'archived'
  oldPlans: PlanVersion[]
  finalReview?: FinalReviewFields
  /** Where the goal first began, when its 28 days were later counted anew. */
  firstDate?: DayKey
  createdAt: string
  updatedAt: string
}

export type Did = 'yes' | 'partly' | 'no'

export interface EntryFields {
  action: string
  whenWhere: string
  pictured: boolean
  did: Did | null
  proof: string
  obstacleShowed: boolean | null
  usedPlan: boolean | null
  mood: number | null
  notes: string
}

export interface Entry extends EntryFields {
  date: DayKey
  goalId: string
  updatedAt: string
}

export const emptyEntry: EntryFields = {
  action: '',
  whenWhere: '',
  pictured: false,
  did: null,
  proof: '',
  obstacleShowed: null,
  usedPlan: null,
  mood: null,
  notes: '',
}

export interface ReviewFields {
  moved: string
  blocked: string
  change: string
}

/** One weekly review, filed under the Monday of its week. */
export interface Review extends ReviewFields {
  week: DayKey
  goalId: string
  updatedAt: string
}

export const emptyReview: ReviewFields = { moved: '', blocked: '', change: '' }

export function isBlankReview(r: ReviewFields): boolean {
  return !r.moved.trim() && !r.blocked.trim() && !r.change.trim()
}

/** True when everything typed or chosen has been cleared again. */
export function isBlank(e: EntryFields): boolean {
  return (
    !e.action.trim() && !e.whenWhere.trim() && !e.proof.trim() && !e.notes.trim() &&
    !e.pictured && e.did === null && e.obstacleShowed === null && e.usedPlan === null && e.mood === null
  )
}

/** Chosen the evening before, and then the day itself was never opened. */
export const onlyPlanned = (e: Entry) =>
  journalDay(new Date(e.updatedAt)) < e.date && isBlank({ ...e, action: '', whenWhere: '' })

/** The days on which the present plan has been tried: how often it was needed, and how often used. */
export function planTried(goal: Goal, entries: Entry[]) {
  const changed = goal.oldPlans.at(-1)
  const since = changed && journalDay(new Date(changed.replacedAt))
  const met = entries.filter((e) => e.goalId === goal.id && e.obstacleShowed && (!since || e.date > since))
  return { /** Every day it showed up. */ seen: met.length, /** Those with a word about the plan. */ met: met.filter((e) => e.usedPlan !== null).length, used: met.filter((e) => e.usedPlan).length }
}

/** The if-then plan that was in force at the end of a given day. */
export function planOn(goal: Goal, day: DayKey): IfThenPlan {
  return goal.oldPlans.find((p) => journalDay(new Date(p.replacedAt)) > day) ?? goal.plan
}
