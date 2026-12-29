import { BackupError, damaged, day, filled, flag, list, object, oneOf, orNull, text, time, type Loose } from './read'
import { readRecord, type AnyRecord } from './records'
import {
  emptyEntry, emptyFinalReview, emptyReview, type Did, type Entry, type FinalReviewFields, type Goal, type IfThenPlan,
  type Review,
} from './types'

export { BackupError } from './read'

export interface JournalData {
  goals: Goal[]
  entries: Entry[]
  reviews: Review[]
  records: AnyRecord[]
}

export interface Backup extends JournalData {
  app: 'proof'
  format: 5
  exportedAt: string
}

export function toBackup(data: JournalData, now = new Date()): Backup {
  return { app: 'proof', format: 5, exportedAt: now.toISOString(), ...data }
}

const yesNoOrBlank = orNull(flag)

/** Every key of the template, each one a string. */
function texts<T extends object>(template: T, v: Loose): T {
  return Object.fromEntries(Object.keys(template).map((k) => [k, text(v[k])])) as T
}

function readPlan(v: unknown): IfThenPlan {
  return texts({ ifText: '', thenText: '' }, object(v))
}

const readReached = orNull(oneOf('yes', 'partly', 'no'))
function readFinal(v: Loose): FinalReviewFields {
  const { changed, proudest, carry } = emptyFinalReview
  return { ...texts({ changed, proudest, carry }, v), reached: v.reached === undefined ? null : readReached(v.reached) }
}

function readGoal(value: unknown): Goal {
  const v = object(value)
  return {
    id: filled(v.id),
    status: v.status === 'active' || v.status === 'archived' ? v.status : damaged(),
    ...texts({ identity: '', wish: '', outcome: '', obstacle: '' }, v),
    plan: readPlan(v.plan),
    startDate: day(v.startDate),
    ...(v.firstDate === undefined ? {} : { firstDate: day(v.firstDate) }),
    oldPlans: list(v.oldPlans).map((p) => ({ ...readPlan(p), replacedAt: time(object(p).replacedAt) })),
    ...(v.finalReview === undefined ? {} : { finalReview: readFinal(object(v.finalReview)) }),
    createdAt: time(v.createdAt),
    updatedAt: time(v.updatedAt),
  }
}

function readEntry(value: unknown): Entry {
  const v = object(value)
  const { action, whenWhere, proof, notes } = emptyEntry
  return {
    date: day(v.date),
    goalId: text(v.goalId),
    ...texts({ action, whenWhere, proof, notes }, v),
    pictured: flag(v.pictured),
    did: v.did === null || ['yes', 'partly', 'no'].includes(v.did as string) ? (v.did as Did | null) : damaged(),
    obstacleShowed: yesNoOrBlank(v.obstacleShowed),
    usedPlan: yesNoOrBlank(v.usedPlan),
    mood: v.mood === null || [1, 2, 3, 4, 5].includes(v.mood as number) ? (v.mood as number | null) : damaged(),
    updatedAt: time(v.updatedAt),
  }
}

function readReview(value: unknown): Review {
  const v = object(value)
  return { week: day(v.week), goalId: text(v.goalId), ...texts(emptyReview, v), updatedAt: time(v.updatedAt) }
}

const noRepeats = (keys: string[]) => void (new Set(keys).size === keys.length || damaged())

/**
 * Reads a backup file, checking every value. A file with anything wrong is
 * refused whole, so a bad file can never replace good entries.
 */
export function readBackup(contents: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(contents.replace(/^\uFEFF/, ''))
  } catch {
    // A Proof backup that broke off half way, or an empty file.
    throw new BackupError(!contents.trim() || /"app":\s*"proof"/.test(contents.slice(0, 200)) ? 'damaged' : 'not-proof')
  }
  if (typeof raw !== 'object' || raw === null || (raw as Loose).app !== 'proof') {
    throw new BackupError('not-proof')
  }
  const v = raw as Loose
  if (typeof v.format === 'number' && v.format > 5) throw new BackupError('newer')
  if (![1, 2, 3, 4, 5].includes(v.format as number)) damaged()

  const goals = list(v.goals).map(readGoal)
  const entries = list(v.entries).map(readEntry)
  const reviews = list(v.reviews).map(readReview)
  // The first format had no records, the second had fewer kinds of them,
  // the third had no outcome for a goal and no time for a mission,
  // and the fourth had nothing from a watch.
  const records = v.format === 1 ? [] : list(v.records).map(readRecord)
  noRepeats(goals.map((g) => g.id))
  noRepeats(records.map((r) => r.id))
  noRepeats(entries.map((e) => e.date))
  noRepeats(reviews.map((r) => r.week))
  if (goals.filter((g) => g.status === 'active').length > 1) damaged()
  if (entries.length && !goals.length) damaged()
  return { app: 'proof', format: 5, exportedAt: time(v.exportedAt), goals, entries, reviews, records }
}

const WEEK_MS = 7 * 86_400_000

/** Due once 7 days have passed since the last backup, or since the first goal. */
export function backupDue(lastBackup: string | null, goals: Goal[], now = new Date()): boolean {
  const since = lastBackup ?? goals.map((g) => g.createdAt).sort()[0]
  return since !== undefined && now.getTime() - Date.parse(since) > WEEK_MS
}
