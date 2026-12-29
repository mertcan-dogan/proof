import { openDB } from 'idb'
import { describe, expect, it } from 'vitest'
import {
  getFinalReview, getGoalForDay, getGoals, getReview, saveFinalReview, saveReview, createGoal, getActiveGoal, getEntry, getSetupDraft, saveEntry, saveSetupDraft, updateGoal,
} from './db'
import type { GoalFields } from './types'

const fields: GoalFields = {
  identity: 'writes',
  wish: 'Finish a short story',
  outcome: 'Something to share',
  obstacle: 'I want it to be perfect',
  plan: { ifText: 'I freeze', thenText: 'write one bad sentence' },
  startDate: '2027-01-04',
}

describe('goals', () => {
  it('starts empty, then remembers the goal', async () => {
    expect(await getActiveGoal()).toBeNull()
    const goal = await createGoal(fields)
    expect(await getActiveGoal()).toEqual(goal)
  })

  it('refuses to create a second active goal over the first', async () => {
    const goal = await createGoal(fields)
    await expect(createGoal({ ...fields, wish: 'Other' })).rejects.toThrow()
    expect(await getActiveGoal()).toEqual(goal)
  })

  it('keeps old if-then plans when the plan changes', async () => {
    const goal = await createGoal(fields)
    const plan = { ifText: 'I freeze', thenText: 'set a 5 minute timer' }
    const updated = await updateGoal(goal.id, { ...fields, plan })
    expect(updated.plan).toEqual(plan)
    expect(updated.oldPlans).toHaveLength(1)
    expect(updated.oldPlans[0]).toMatchObject(fields.plan)
  })

  it('does not add an old plan when only other fields change', async () => {
    const goal = await createGoal(fields)
    const updated = await updateGoal(goal.id, { ...fields, wish: 'Finish two' })
    expect(updated.oldPlans).toEqual([])
  })

  it('gives a step that is only planned to the next goal, but never a day already lived', async () => {
    const old = await createGoal({ ...fields, startDate: '2020-01-01' })
    const ahead = '2999-01-02'
    await saveEntry('2020-01-02', old.id, { did: 'yes' })
    await saveEntry(ahead, old.id, { action: 'Walk' })
    const next = await createGoal({ ...fields, startDate: '2999-01-10' }, old.id)
    expect((await getEntry(ahead))?.goalId).toBe(next.id)
    expect((await getEntry('2020-01-02'))?.goalId).toBe(old.id)
  })

  it('keeps an unfinished setup, and clears it once finished', async () => {
    await saveSetupDraft(fields)
    expect(await getSetupDraft()).toEqual(fields)
    await createGoal(fields)
    expect(await getSetupDraft()).toBeNull()
  })
})

describe('entries', () => {
  it('saves a change without touching other fields', async () => {
    await saveEntry('2027-01-04', 'g', { action: 'Write' })
    await saveEntry('2027-01-04', 'g', { mood: 4 })
    expect(await getEntry('2027-01-04')).toMatchObject({ action: 'Write', mood: 4, did: null })
  })

  it('loses nothing when many changes arrive at once, and the last one wins', async () => {
    const typed = 'I wrote one page'
    await Promise.all([
      ...[...typed].map((_, i) => saveEntry('2027-01-04', 'g', { proof: typed.slice(0, i + 1) })),
      saveEntry('2027-01-04', 'g', { did: 'yes' }),
    ])
    expect(await getEntry('2027-01-04')).toMatchObject({ proof: typed, did: 'yes' })
  })

  it('keeps days separate', async () => {
    await saveEntry('2027-01-04', 'g', { action: 'A' })
    await saveEntry('2027-01-05', 'g', { action: 'B' })
    expect((await getEntry('2027-01-04'))?.action).toBe('A')
    expect(await getEntry('2027-01-06')).toBeNull()
  })
})

describe('reviews', () => {
  it('saves answers one at a time without losing the others', async () => {
    await saveReview('2027-01-04', 'g', { moved: 'A' })
    await saveReview('2027-01-04', 'g', { change: 'B' })
    expect(await getReview('2027-01-04')).toMatchObject({ moved: 'A', blocked: '', change: 'B' })
    expect(await getReview('2027-01-11')).toBeNull()
  })
})

describe('updating the app', () => {
  it('keeps everything written with the first version', async () => {
    const old = await openDB('proof', 1, {
      upgrade(d) {
        d.createObjectStore('goals', { keyPath: 'id' })
        d.createObjectStore('entries', { keyPath: 'date' })
        d.createObjectStore('kv')
      },
    })
    await old.put('goals', { ...fields, id: 'g', status: 'active', oldPlans: [] })
    await old.put('entries', { date: '2027-01-04', goalId: 'g', action: 'Eski kayıt' })
    old.close()

    expect((await getActiveGoal())?.wish).toBe(fields.wish)
    expect((await getEntry('2027-01-04'))?.action).toBe('Eski kayıt')
    await saveReview('2027-01-04', 'g', { moved: 'A' })
    expect((await getReview('2027-01-04'))?.moved).toBe('A')
  })
})

describe('starting the next goal', () => {
  const next = { ...fields, wish: 'Yeni dilek', startDate: '2027-02-01' }

  it('archives the old goal with everything it holds', async () => {
    const old = await createGoal(fields)
    await saveEntry('2027-01-31', old.id, { proof: 'Son gün' })
    await saveFinalReview(old.id, { changed: 'Çok şey' })
    await saveFinalReview(old.id, { carry: 'Sabahlar' })
    const fresh = await createGoal(next, old.id)

    expect((await getActiveGoal())?.id).toBe(fresh.id)
    const archived = (await getGoals()).find((g) => g.id === old.id)
    expect(archived).toMatchObject({ ...fields, status: 'archived' })
    expect(await getFinalReview(old.id)).toEqual({ changed: 'Çok şey', proudest: '', carry: 'Sabahlar', reached: null })
    expect(await getEntry('2027-01-31')).toMatchObject({ proof: 'Son gün', goalId: old.id })
  })

  it('keeps a final review when the goal is edited', async () => {
    const goal = await createGoal(fields)
    await saveFinalReview(goal.id, { changed: 'A' })
    await updateGoal(goal.id, { ...fields, wish: 'B' })
    expect((await getFinalReview(goal.id))?.changed).toBe('A')
  })

  it('changes nothing if the goal to replace is not the active one', async () => {
    const old = await createGoal(fields)
    await expect(createGoal(next, 'başka')).rejects.toThrow()
    expect(await getGoals()).toEqual([old])
  })

  it('gives each day to the right goal, including days already written', async () => {
    const old = await createGoal(fields)
    await saveEntry('2027-02-03', old.id, { action: 'x' })
    const fresh = await createGoal(next, old.id)
    expect((await getEntry('2027-02-03'))?.goalId).toBe(fresh.id)
    expect((await getGoalForDay('2027-01-31'))?.id).toBe(old.id)
    expect((await getGoalForDay('2027-02-01'))?.id).toBe(fresh.id)
  })
})
