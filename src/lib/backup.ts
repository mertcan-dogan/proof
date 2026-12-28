import { isDayKey } from './dates'
import {
  emptyEntry, emptyFinalReview, emptyReview, type Did, type Entry, type Goal, type IfThenPlan,
  type Review,
} from './types'

export interface JournalData {
  goals: Goal[]
  entries: Entry[]
  reviews: Review[]
}

export interface Backup extends JournalData {
  app: 'proof'
  format: 1
  exportedAt: string
}

export type BackupProblem = 'not-proof' | 'newer' | 'damaged'

export class BackupError extends Error {
  constructor(readonly problem: BackupProblem) {
    super(`Backup file problem: ${problem}`)
  }
}

export function toBackup(data: JournalData, now = new Date()): Backup {
  return { app: 'proof', format: 1, exportedAt: now.toISOString(), ...data }
}

const damaged = (): never => {
  throw new BackupError('damaged')
}

type Loose = Record<string, unknown>
const object = (v: unknown): Loose =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Loose) : damaged()
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : damaged())
const text = (v: unknown): string => (typeof v === 'string' ? v : damaged())
const filled = (v: unknown): string => text(v) || damaged()
const day = (v: unknown): string => (isDayKey(v) ? v : damaged())
const time = (v: unknown): string => (Number.isNaN(Date.parse(text(v))) ? damaged() : text(v))
const yesNoOrBlank = (v: unknown): boolean | null =>
  v === null || typeof v === 'boolean' ? v : damaged()

/** Every key of the template, each one a string. */
function texts<T extends object>(template: T, v: Loose): T {
  return Object.fromEntries(Object.keys(template).map((k) => [k, text(v[k])])) as T
}

function readPlan(v: unknown): IfThenPlan {
  return texts({ ifText: '', thenText: '' }, object(v))
}

function readGoal(value: unknown): Goal {
  const v = object(value)
  return {
    id: filled(v.id),
    status: v.status === 'active' || v.status === 'archived' ? v.status : damaged(),
    ...texts({ identity: '', wish: '', outcome: '', obstacle: '' }, v),
    plan: readPlan(v.plan),
    startDate: day(v.startDate),
    oldPlans: list(v.oldPlans).map((p) => ({ ...readPlan(p), replacedAt: time(object(p).replacedAt) })),
    ...(v.finalReview === undefined ? {} : { finalReview: texts(emptyFinalReview, object(v.finalReview)) }),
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
    pictured: typeof v.pictured === 'boolean' ? v.pictured : damaged(),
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
    throw new BackupError('not-proof')
  }
  if (typeof raw !== 'object' || raw === null || (raw as Loose).app !== 'proof') {
    throw new BackupError('not-proof')
  }
  const v = raw as Loose
  if (typeof v.format === 'number' && v.format > 1) throw new BackupError('newer')
  if (v.format !== 1) damaged()

  const goals = list(v.goals).map(readGoal)
  const entries = list(v.entries).map(readEntry)
  const reviews = list(v.reviews).map(readReview)
  noRepeats(goals.map((g) => g.id))
  noRepeats(entries.map((e) => e.date))
  noRepeats(reviews.map((r) => r.week))
  if (goals.filter((g) => g.status === 'active').length > 1) damaged()
  if (entries.length && !goals.length) damaged()
  return { app: 'proof', format: 1, exportedAt: time(v.exportedAt), goals, entries, reviews }
}

const WEEK_MS = 7 * 86_400_000

/** Due once 7 days have passed since the last backup, or since the first goal. */
export function backupDue(lastBackup: string | null, goals: Goal[], now = new Date()): boolean {
  const since = lastBackup ?? goals.map((g) => g.createdAt).sort()[0]
  return since !== undefined && now.getTime() - Date.parse(since) > WEEK_MS
}
