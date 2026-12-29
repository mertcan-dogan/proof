import { describe, expect, it } from 'vitest'
import { backupDue, BackupError, readBackup, toBackup, type JournalData } from './backup'
import {
  createGoal, getAllData, getLastBackup, getSetupDraft, getUndoData, replaceAllData, saveEntry, saveFinalReview,
  saveReview, saveSetupDraft, undoImport, updateGoal,
} from './db'
import type { Goal } from './types'

const fields = {
  identity: 'yazan', wish: 'Öykü “bitirmek”', outcome: 'ışık', obstacle: 'şüphe\nve korku',
  plan: { ifText: 'a', thenText: 'b' }, startDate: '2027-01-04',
}

async function fillJournal(): Promise<JournalData> {
  const old = await createGoal(fields)
  await updateGoal(old.id, { plan: { ifText: 'c', thenText: 'd' } })
  await saveEntry('2027-01-04', old.id, { did: 'partly', proof: 'Yazdım ✍️', mood: 3, obstacleShowed: true, usedPlan: false })
  await saveFinalReview(old.id, { changed: 'çok şey' })
  await saveReview('2027-01-04', old.id, { moved: 'ilerledi' })
  const next = await createGoal({ ...fields, startDate: '2027-02-01' }, old.id)
  await saveEntry('2027-02-01', next.id, { action: 'x' })
  return getAllData()
}

const problemWith = (contents: string) => {
  try {
    readBackup(contents)
    return 'accepted'
  } catch (e) {
    return e instanceof BackupError ? e.problem : 'crashed'
  }
}

describe('export and import', () => {
  it('brings back exactly what was exported', async () => {
    const original = await fillJournal()
    const file = JSON.stringify(toBackup(original))
    await saveEntry('2027-02-02', 'x', { notes: 'sonradan' })

    const backup = readBackup(file)
    await replaceAllData(backup, backup.exportedAt)
    expect(await getAllData()).toEqual(original)
    expect(await getLastBackup()).toBe(backup.exportedAt)
  })

  it('can undo an import', async () => {
    const original = await fillJournal()
    const half = { identity: 'çizen', wish: 'Yirmi eskiz', outcome: '', obstacle: '', plan: { ifText: '', thenText: '' }, startDate: '2027-02-01' }
    await saveSetupDraft(half)
    await replaceAllData({ goals: [], entries: [], reviews: [], records: [] }, '2027-01-01T00:00:00Z')
    expect((await getAllData()).entries).toEqual([])
    expect(await getSetupDraft()).toBeNull()
    await undoImport()
    expect(await getSetupDraft()).toEqual(half)
    expect(await getAllData()).toEqual(original)
    expect(await getUndoData()).toBeNull()
    expect(await getLastBackup()).toBeNull()
  })

  it('changes nothing if an import fails part-way', async () => {
    const original = await fillJournal()
    const broken = { ...original, reviews: [{ moved: 'no week' }] } as unknown as JournalData
    await expect(replaceAllData(broken, '2027-01-01T00:00:00Z')).rejects.toThrow()
    expect(await getAllData()).toEqual(original)
  })
})

describe('checking a backup file', () => {
  it('refuses files that are not Proof backups', () => {
    for (const c of ['merhaba', '[]', 'null', '{"app":"other"}']) expect(problemWith(c), c).toBe('not-proof')
  })

  it('refuses newer and damaged files', async () => {
    const good = toBackup(await fillJournal())
    const whole = JSON.stringify(good, null, 2)
    expect(problemWith(whole.slice(0, whole.length / 2))).toBe('damaged')
    expect(problemWith('')).toBe('damaged')
    const change = (edit: (b: any) => void) => {
      const copy = JSON.parse(JSON.stringify(good))
      edit(copy)
      return problemWith(JSON.stringify(copy))
    }
    expect(change(() => {})).toBe('accepted')
    expect(change((b) => (b.format = 6))).toBe('newer')
    // Files from before a goal's outcome and a mission's time were asked.
    expect(change((b) => { b.format = 3; for (const g of b.goals) if (g.finalReview) delete g.finalReview.reached; for (const r of b.records) delete r.when })).toBe('accepted')
    expect(change((b) => delete b.entries)).toBe('damaged')
    expect(change((b) => (b.entries[0].date = '2027-02-30'))).toBe('damaged')
    expect(change((b) => (b.entries[0].mood = 9))).toBe('damaged')
    expect(change((b) => (b.entries[0].did = 'maybe'))).toBe('damaged')
    expect(change((b) => delete b.entries[0].proof)).toBe('damaged')
    expect(change((b) => b.entries.push(b.entries[0]))).toBe('damaged')
    expect(change((b) => b.goals.forEach((g: Goal) => (g.status = 'active')))).toBe('damaged')
    expect(change((b) => (b.goals = []))).toBe('damaged')
  })
})

describe('backup reminder', () => {
  const goals = [{ createdAt: '2027-01-01T10:00:00Z' }] as Goal[]
  it('waits 7 days from the last backup, or from the first goal', () => {
    expect(backupDue(null, goals, new Date('2027-01-08T10:00:00Z'))).toBe(false)
    expect(backupDue(null, goals, new Date('2027-01-08T10:00:01Z'))).toBe(true)
    expect(backupDue('2027-01-08T09:00:00Z', goals, new Date('2027-01-12T10:00:00Z'))).toBe(false)
    expect(backupDue('2027-01-08T09:00:00Z', goals, new Date('2027-01-16T10:00:00Z'))).toBe(true)
    expect(backupDue(null, [], new Date())).toBe(false)
  })
})
