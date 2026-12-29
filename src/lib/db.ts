import { deleteDB, openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { JournalData } from './backup'
import { journalDay, type DayKey } from './dates'
import { activeGoal, goalFor } from './goals'
import type { AnyRecord } from './records'
import {
  emptyEntry, emptyFinalReview, emptyReview, type Entry, type EntryFields, type FinalReviewFields, type Goal, type GoalFields,
  type IfThenPlan, type Review, type ReviewFields,
} from './types'

interface ProofDb extends DBSchema {
  goals: { key: string; value: Goal }
  entries: { key: DayKey; value: Entry }
  reviews: { key: DayKey; value: Review }
  /** Habits, missions, thoughts and the rest. See records.ts. */
  records: { key: string; value: AnyRecord }
  /** Small one-off values, such as the unfinished setup form. */
  kv: { key: string; value: unknown }
}

const DB_NAME = 'proof'
let connection: Promise<IDBPDatabase<ProofDb>> | null = null

function db(): Promise<IDBPDatabase<ProofDb>> {
  if (!connection) {
    connection = openDB<ProofDb>(DB_NAME, 3, {
      // Each step only adds, so existing entries are never touched.
      upgrade(d, from) {
        if (from < 1) {
          d.createObjectStore('goals', { keyPath: 'id' })
          d.createObjectStore('entries', { keyPath: 'date' })
          d.createObjectStore('kv')
        }
        if (from < 2) d.createObjectStore('reviews', { keyPath: 'week' })
        if (from < 3) d.createObjectStore('records', { keyPath: 'id' })
      },
      // Let a newer version of the app in another tab upgrade the database.
      blocking(_current, _blocked, event) {
        ;(event.target as IDBDatabase).close()
        connection = null
      },
      // iOS can drop the connection while the app is in the background.
      terminated() {
        connection = null
      },
    })
    connection.catch(() => {
      connection = null
    })
  }
  return connection
}

export async function resetDbForTests(): Promise<void> {
  if (connection) (await connection).close()
  connection = null
  await deleteDB(DB_NAME)
}

// Goals

export async function getGoals(): Promise<Goal[]> {
  return (await db()).getAll('goals')
}

export async function getActiveGoal(): Promise<Goal | null> {
  return activeGoal(await getGoals())
}

/**
 * Starts a goal and clears the setup draft. Given the goal it follows, that one
 * is archived in the same transaction, so both happen or neither does.
 */
export async function createGoal(fields: GoalFields, previousId?: string): Promise<Goal> {
  const now = new Date().toISOString()
  const goal: Goal = {
    ...fields,
    id: crypto.randomUUID(),
    status: 'active',
    oldPlans: [],
    createdAt: now,
    updatedAt: now,
  }
  const tx = (await db()).transaction(['goals', 'entries', 'kv'], 'readwrite')
  const goals = tx.objectStore('goals')
  const active = (await goals.getAll()).find((g) => g.status === 'active')
  if (active?.id !== previousId) {
    await tx.done
    throw new Error('A different goal is already active.')
  }
  // Days already written on or after the new start belong to the new goal, and so does a step
  // that is only planned: it will be taken after the old goal has ended.
  const entries = tx.objectStore('entries')
  const moved = active
    ? (await entries.getAll()).filter((e) => e.date >= fields.startDate || (e.date > journalDay() && e.did === null && !e.proof.trim()))
    : []
  await Promise.all([
    active && goals.put({ ...active, status: 'archived', updatedAt: now }),
    goals.put(goal),
    ...moved.map((e) => entries.put({ ...e, goalId: goal.id })),
    tx.objectStore('kv').delete(SETUP_DRAFT),
    tx.done,
  ])
  return goal
}

/** Updates a goal. A changed if-then plan moves the old one into oldPlans. */
export async function updateGoal(id: string, changes: Partial<GoalFields> & Pick<Goal, 'firstDate'>): Promise<Goal> {
  const tx = (await db()).transaction('goals', 'readwrite')
  const before = await tx.store.get(id)
  if (!before) throw new Error('That goal could not be found.')
  const now = new Date().toISOString()
  const planChanged =
    changes.plan !== undefined &&
    (before.plan.ifText !== changes.plan.ifText || before.plan.thenText !== changes.plan.thenText)
  const goal: Goal = {
    ...before,
    ...changes,
    oldPlans: planChanged
      ? [...before.oldPlans, { ...before.plan, replacedAt: now }]
      : before.oldPlans,
    updatedAt: now,
  }
  await Promise.all([tx.store.put(goal), tx.done])
  return goal
}

export async function getFinalReview(id: string): Promise<FinalReviewFields | null> {
  return (await (await db()).get('goals', id))?.finalReview ?? null
}

export async function saveFinalReview(id: string, changes: Partial<FinalReviewFields>): Promise<void> {
  const tx = (await db()).transaction('goals', 'readwrite')
  const goal = await tx.store.get(id)
  if (!goal) throw new Error('That goal could not be found.')
  const finalReview = { ...(goal.finalReview ?? emptyFinalReview), ...changes }
  await Promise.all([tx.store.put({ ...goal, finalReview }), tx.done])
}

// Entries

export async function getEntry(date: DayKey): Promise<Entry | null> {
  return (await (await db()).get('entries', date)) ?? null
}

export async function getAllEntries(): Promise<Entry[]> {
  return (await db()).getAll('entries')
}

export async function deleteEntry(date: DayKey): Promise<void> {
  await (await db()).delete('entries', date)
}

/** The goal a day was written for, or else the one that day belongs to. */
export async function getGoalForDay(date: DayKey): Promise<Goal | null> {
  const [goals, entry] = await Promise.all([getGoals(), getEntry(date)])
  return goals.find((g) => g.id === entry?.goalId) ?? goalFor(goals, date)
}

/** Told whenever a day has been saved, so badges can be worked out again. */
export const ENTRY_SAVED = 'proof-entry-saved'

/**
 * Saves only the fields that changed, reading and writing in one transaction,
 * so a second open window can't wipe out fields it never touched.
 */
export async function saveEntry(
  date: DayKey,
  goalId: string,
  changes: Partial<EntryFields>,
): Promise<Entry> {
  const tx = (await db()).transaction('entries', 'readwrite')
  const before = await tx.store.get(date)
  const entry: Entry = {
    ...(before ?? { ...emptyEntry, date, goalId }),
    ...changes,
    updatedAt: new Date().toISOString(),
  }
  await Promise.all([tx.store.put(entry), tx.done])
  window.dispatchEvent(new Event(ENTRY_SAVED))
  return entry
}

// Weekly reviews

export async function getReview(week: DayKey): Promise<Review | null> {
  return (await (await db()).get('reviews', week)) ?? null
}

export async function saveReview(
  week: DayKey,
  goalId: string,
  changes: Partial<ReviewFields>,
): Promise<void> {
  const tx = (await db()).transaction('reviews', 'readwrite')
  const before = await tx.store.get(week)
  const review: Review = {
    ...(before ?? { ...emptyReview, week, goalId }),
    ...changes,
    updatedAt: new Date().toISOString(),
  }
  await Promise.all([tx.store.put(review), tx.done])
}

// Records

export async function getRecords(): Promise<AnyRecord[]> {
  return (await db()).getAll('records')
}

/** Saves only what changed on top of what is stored, or the whole record if it is new. */
export async function saveRecord(record: AnyRecord, changes: object): Promise<void> {
  const tx = (await db()).transaction('records', 'readwrite')
  const before = await tx.store.get(record.id)
  await Promise.all([tx.store.put(before ? { ...before, ...changes } : record), tx.done])
}

export async function deleteRecords(ids: string[]): Promise<void> {
  const tx = (await db()).transaction('records', 'readwrite')
  await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done])
}

// An unfinished change to the if-then plan

const PLAN_DRAFT = 'planDraft'

export async function getPlanDraft(goalId: string): Promise<IfThenPlan | null> {
  const draft = (await (await db()).get('kv', PLAN_DRAFT)) as
    | { goalId: string; plan: IfThenPlan }
    | undefined
  return draft?.goalId === goalId ? draft.plan : null
}

export async function savePlanDraft(goalId: string, plan: IfThenPlan | null): Promise<void> {
  const d = await db()
  if (plan) await d.put('kv', { goalId, plan }, PLAN_DRAFT)
  else await d.delete('kv', PLAN_DRAFT)
}

// Setup draft

const SETUP_DRAFT = 'setupDraft'

export async function getSetupDraft(): Promise<GoalFields | null> {
  return ((await (await db()).get('kv', SETUP_DRAFT)) as GoalFields | undefined) ?? null
}

export async function saveSetupDraft(draft: GoalFields): Promise<void> {
  await (await db()).put('kv', draft, SETUP_DRAFT)
}

// Backup

const LAST_BACKUP = 'lastBackup'
const BEFORE_IMPORT = 'beforeImport'

type Drafts = { setup?: GoalFields; plan?: { goalId: string; plan: IfThenPlan } }
type Undo = { data: JournalData; lastBackup: string | null; /** Half-written answers. Missing in copies kept by an earlier version. */ drafts?: Drafts }

export async function getAllData(): Promise<JournalData> {
  const tx = (await db()).transaction(['goals', 'entries', 'reviews', 'records'])
  const [goals, entries, reviews, records] = await Promise.all([
    tx.objectStore('goals').getAll(),
    tx.objectStore('entries').getAll(),
    tx.objectStore('reviews').getAll(),
    tx.objectStore('records').getAll(),
  ])
  return { goals, entries, reviews, records }
}

export async function getLastBackup(): Promise<string | null> {
  return ((await (await db()).get('kv', LAST_BACKUP)) as string | undefined) ?? null
}

export async function setLastBackup(at: string): Promise<void> {
  await (await db()).put('kv', at, LAST_BACKUP)
}

export async function getUndoData(): Promise<JournalData | null> {
  const data = ((await (await db()).get('kv', BEFORE_IMPORT)) as Undo | undefined)?.data
  // Kept by an older version, before there were records.
  return data ? { ...data, records: data.records ?? [] } : null
}

/**
 * Swaps the whole journal in one transaction: it either all happens or nothing
 * changes. What was here before is kept so the swap can be undone.
 */
async function swapData(next: JournalData, lastBackup: string | null, keepUndo: boolean, drafts: Drafts = {}) {
  const tx = (await db()).transaction(['goals', 'entries', 'reviews', 'records', 'kv'], 'readwrite')
  const goals = tx.objectStore('goals')
  const entries = tx.objectStore('entries')
  const reviews = tx.objectStore('reviews')
  const records = tx.objectStore('records')
  const kv = tx.objectStore('kv')
  const before: Undo = {
    data: {
      goals: await goals.getAll(), entries: await entries.getAll(), reviews: await reviews.getAll(),
      records: await records.getAll(),
    },
    lastBackup: ((await kv.get(LAST_BACKUP)) as string | undefined) ?? null,
    drafts: { setup: (await kv.get(SETUP_DRAFT)) as Drafts['setup'], plan: (await kv.get(PLAN_DRAFT)) as Drafts['plan'] },
  }
  const hadData = before.data.goals.length + before.data.entries.length + before.data.records.length + before.data.reviews.length > 0 || !!before.drafts?.setup
  const work: Promise<unknown>[] = []
  const add = (p: Promise<unknown>) => {
    p.catch(() => {}) // Reported once, through Promise.all below.
    work.push(p)
  }
  add(tx.done)
  try {
    add(goals.clear())
    add(entries.clear())
    add(reviews.clear())
    add(records.clear())
    for (const g of next.goals) add(goals.put(g))
    for (const e of next.entries) add(entries.put(e))
    for (const r of next.reviews) add(reviews.put(r))
    for (const r of next.records ?? []) add(records.put(r))
    add(drafts.setup ? kv.put(drafts.setup, SETUP_DRAFT) : kv.delete(SETUP_DRAFT))
    add(drafts.plan ? kv.put(drafts.plan, PLAN_DRAFT) : kv.delete(PLAN_DRAFT))
    add(lastBackup ? kv.put(lastBackup, LAST_BACKUP) : kv.delete(LAST_BACKUP))
    add(keepUndo && hadData ? kv.put(before, BEFORE_IMPORT) : kv.delete(BEFORE_IMPORT))
  } catch (e) {
    // Without this, the clearing above would still go through.
    tx.abort()
    throw e
  }
  await Promise.all(work)
}

export async function replaceAllData(next: JournalData, backedUpAt: string): Promise<void> {
  await swapData(next, backedUpAt, true)
}

export async function undoImport(): Promise<void> {
  const undo = (await (await db()).get('kv', BEFORE_IMPORT)) as Undo | undefined
  if (!undo) throw new Error('There is no import to undo.')
  await swapData(undo.data, undo.lastBackup, false, undo.drafts)
}

export async function isStorageProtected(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) ?? false
  } catch {
    return false
  }
}

/** Asks the browser not to clear our data when space runs low. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    return (await navigator.storage.persisted()) || (await navigator.storage.persist())
  } catch {
    return false
  }
}
