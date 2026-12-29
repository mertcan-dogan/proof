import { describe, expect, it } from 'vitest'
import { badgesFor, earned, returnsOf } from './badges'
import { nudgeFor } from './coach'
import { addDays } from './dates'
import { checkId } from './habits'
import { insightsFor, moodDays } from './insights'
import type { AnyRecord, Fields, Kind } from './records'
import { calendarFile } from './reminder'
import { earliestStart, goalFor } from './goals'
import { allProofs, proofForToday } from './proofs'
import { storyOf } from './story'
import { usualSteps } from './stamps'
import { emptyEntry, onlyPlanned, planTried, type Entry, type Goal } from './types'

const at = '2027-01-01T08:00:00Z'
let n = 0
const rec = <K extends Kind>(type: K, date: string, fields: Partial<Fields<K>>, id = `r${n++}`) =>
  ({ type, id, date, createdAt: at, updatedAt: at, ...fields }) as unknown as AnyRecord
const entry = (date: string, changes: Partial<Entry>): Entry => ({ ...emptyEntry, date, goalId: 'g', updatedAt: at, ...changes })
const habit = rec('habit', '2027-01-04', { name: 'Oku', kind: 'build', tiny: 'bir sayfa', anchor: '', days: [0, 1, 2, 3, 4, 5, 6], plant: 0, order: 0, archived: false }, 'h')
const checks = (from: string, count: number) =>
  Array.from({ length: count }, (_, i) => rec('check', addDays(from, i), { habitId: 'h', size: 'full' }, checkId('h', addDays(from, i))))
const names = (entries: Entry[], records: AnyRecord[] = []) => earned(badgesFor([], entries, records)).map((b) => b.id)

describe('badges', () => {
  it('starts with none, and each has its own id', () => {
    expect(names([])).toEqual([])
    const all = badgesFor([], [], [])
    expect(new Set(all.map((b) => b.id)).size).toBe(all.length)
  })

  it('rewards coming back and never needs days in a row', () => {
    expect(returnsOf(new Set(['2027-01-01', '2027-01-03']))).toBe(0)
    expect(returnsOf(new Set(['2027-01-01', '2027-01-05', '2027-02-01']))).toBe(2)
    const spread = Array.from({ length: 7 }, (_, i) => entry(addDays('2027-01-01', i * 5), { did: 'yes' }))
    expect(names(spread)).toEqual(expect.arrayContaining(['muhur-1', 'muhur-7', 'donus-1', 'donus-5']))
  })

  it('counts a habit by times done', () => {
    expect(names([], [habit, ...checks('2027-01-04', 20)])).not.toContain('cicek')
    expect(names([], [habit, ...checks('2027-01-04', 21)])).toContain('cicek')
  })
})

describe('suggestions', () => {
  const today = '2027-01-20'
  it('says nothing to someone who has just started', () => {
    expect(nudgeFor([], [], today)).toBeNull()
  })

  it('offers one new thing at a time, and stays away for a week once put away', () => {
    const one = [entry('2027-01-19', { did: 'no' })]
    const stamped = [entry('2027-01-19', { did: 'yes' })]
    expect(nudgeFor(stamped, [], today)?.id).toBe('new-reminder')
    // A reminder is offered once, ever.
    expect(nudgeFor(stamped, [rec('seen', '2026-01-01', { badges: [], hidden: [{ date: '2026-01-01', text: 'new-reminder' }] })], today)?.id).toBe('new-habit')
    expect(nudgeFor(one, [], today)?.id).toBe('new-habit')
    const seen = rec('seen', today, { badges: [], hidden: [{ date: today, text: 'new-habit' }] })
    expect(nudgeFor(one, [seen], today)).toBeNull()
    expect(nudgeFor(one, [seen], addDays(today, 7))?.id).toBe('new-habit')
    // Not wanting habits does not hide the rest.
    const two = [...one, entry('2027-01-18', { did: 'no' })]
    expect(nudgeFor(two, [seen], today)).toBeNull()
    expect(nudgeFor(two, [seen], addDays(today, 1))?.id).toBe('new-trait')
  })

  it('puts a waiting letter first', () => {
    const letter = rec('letter', '2027-01-01', { text: 'x', openOn: today, sealed: true, opened: false }, 'l')
    expect(nudgeFor([entry('2027-01-19', {})], [letter], today)?.id).toBe('letter-l')
    expect(nudgeFor([], [letter], addDays(today, -1))).toBeNull()
  })

  it('suggests a smaller habit only when it rarely happens', () => {
    expect(nudgeFor([], [habit, ...checks('2027-01-04', 1)], today)?.id).toBe('shrink-h')
    expect(nudgeFor([], [habit, ...checks('2027-01-04', 16)], today)).toBeNull()
  })

  it('points to the plan when the obstacle keeps showing up', () => {
    const days = [17, 18, 19].map((d) => entry(`2027-01-${d}`, { obstacleShowed: true, usedPlan: false }))
    const goal = { id: days[0]!.goalId, oldPlans: [] } as unknown as Goal
    expect(nudgeFor(days, [], today, goal)).toMatchObject({ id: 'plan', page: 'week' })
    expect(planTried(goal, days)).toEqual({ seen: 3, met: 3, used: 0 })
    // A plan that has just been changed gets its own chance.
    const changed = { ...goal, oldPlans: [{ ifText: 'a', thenText: 'b', replacedAt: '2027-01-18T20:00:00.000Z' }] }
    expect(planTried(changed, days)).toEqual({ seen: 1, met: 1, used: 0 })
    expect(nudgeFor(days, [], today, changed)?.id).not.toBe('plan')
  })
})

describe('patterns', () => {
  const days = (count: number, did: Entry['did'], mood: number, from: string) =>
    Array.from({ length: count }, (_, i) => entry(addDays(from, i), { did, mood }))

  it('needs enough days on both sides', () => {
    expect(insightsFor([...days(5, 'yes', 5, '2027-01-01'), ...days(4, 'no', 2, '2027-02-01')], [])).toEqual([])
    const found = insightsFor([...days(5, 'yes', 5, '2027-01-01'), ...days(5, 'no', 2, '2027-02-01')], [])
    expect(found.map((f) => f.id)).toEqual(['step'])
    expect(found[0]!.title).toContain('daha iyi')
  })

  it('stays quiet about small differences and says so when lower', () => {
    expect(insightsFor([...days(6, 'yes', 4, '2027-01-01'), ...days(6, 'no', 4, '2027-02-01')], [])).toEqual([])
    expect(insightsFor([...days(6, 'yes', 2, '2027-01-01'), ...days(6, 'no', 4, '2027-02-01')], [])[0]!.title).toContain('daha düşük')
  })

  it('lines moods up with their days', () => {
    expect(moodDays([entry('2027-01-02', { mood: 4 })], '2027-01-03', 3)).toEqual([null, 4, null])
  })
})

describe('calendar reminder', () => {
  const file = calendarFile([{ id: 'a', time: '08:05', title: 'Proof: bugünkü adımını seç; şimdi, burada ve sakin sakin başla' }, { id: 'b', time: '23:55', title: 'x' }], '2027-01-04', new Date('2027-01-04T10:11:12.345Z'))
  it('rings daily by the local clock', () => {
    expect(file).toContain('DTSTART:20270104T080500\r\n')
    expect(file).toContain('DTEND:20270104T081500\r\n')
    expect(file).toContain('DTEND:20270104T235900\r\n') // Never past midnight.
    expect(file).toContain('DTSTAMP:20270104T101112Z\r\n')
    expect(file.match(/RRULE:FREQ=DAILY/g)).toHaveLength(2)
    expect(file.match(/TRIGGER:PT0M/g)).toHaveLength(2)
  })
  it('keeps every line short enough and escapes what must be', () => {
    for (const line of file.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    expect(file.replace(/\r\n /g, '')).toContain('seç\\; şimdi\\, burada')
  })
})

describe('proof before a step', () => {
  const mission = (date: string, note: string) => rec('mission', date, { focusId: 'f', trait: 'cesaret', text: 'Bir soru sor', level: 1, done: true, note, when: '' }, date)
  it('waits for three, never uses a "Hayır" day, and changes by day', () => {
    const days = ['2027-01-05', '2027-01-06', '2027-01-07'].map((d, i) => entry(d, { did: 'yes', proof: `Kanıt ${i}` }))
    const no = entry('2027-01-08', { did: 'no', proof: 'Olmadı' })
    expect(proofForToday([...days.slice(1), no], [], '2027-01-10')).toBeNull()
    const seen = Array.from({ length: 6 }, (_, i) => proofForToday([...days, no], [], addDays('2027-01-10', i))!.text)
    expect(new Set(seen)).toEqual(new Set(['Kanıt 0', 'Kanıt 1', 'Kanıt 2']))
  })
  it('prefers what took courage, with the person\'s own words', () => {
    const days = ['2027-01-05', '2027-01-06'].map((d) => entry(d, { did: 'yes', proof: 'Yazdım' }))
    const brave = Array.from({ length: 5 }, (_, i) => mission(addDays('2027-01-10', i), 'Sesim titredi ama sordum'))
    expect(proofForToday(days, brave, '2027-01-20')).toMatchObject({ text: 'Bir soru sor\nSesim titredi ama sordum', ago: null })
    expect(proofForToday(days, brave, '2027-02-02')).toMatchObject({ text: 'Yazdım', ago: 'Dört hafta önce bugün' })
  })
})

describe('insights', () => {
  it('introduce themselves once, even weeks later', () => {
    const weighed = Array.from({ length: 3 }, (_, i) => rec('thought', `2027-01-1${i}`, { situation: '', thought: '', feelings: [], before: 80, traps: [], supports: '', against: '', balanced: '', after: 40, step: '', done: true }))
    const seen = (text: string) => rec('seen', '2027-01-15', { badges: [], hidden: [{ date: '2027-01-15', text }] }, 'seen')
    expect(nudgeFor([], weighed, '2027-02-20')?.id).toBe('insight-eased')
    expect(nudgeFor([], [...weighed, seen('insight-eased')], '2027-02-20')?.id ?? '').not.toContain('insight')
  })
})

describe('after a chapter', () => {
  it('offers the next one, but only once nothing is running', () => {
    const over = rec('focus', '2027-01-04', { trait: 'cesaret', why: '', before: 3, after: 6, learned: '', endedAt: at }, 'f')
    const ids = (records: AnyRecord[]) => nudgeFor([entry('2027-01-05', {})], [{ ...habit, archived: true } as AnyRecord, ...records], '2027-02-10')?.id
    expect(ids([over])).toBe('new-chapter')
    expect(ids([over, { ...over, id: 'g', endedAt: null } as AnyRecord])).not.toBe('new-chapter')
  })
})

describe('a wish that came true early', () => {
  const g = (changes: object) => ({ id: 'a', startDate: '2027-01-04', status: 'active', ...changes }) as Goal
  it('lets the next goal begin tomorrow, and otherwise after the 28 days', () => {
    expect(earliestStart([g({})], '2027-01-14')).toBe('2027-02-01')
    expect(earliestStart([g({ finalReview: { reached: 'partly' } })], '2027-01-14')).toBe('2027-02-01')
    expect(earliestStart([g({ finalReview: { reached: 'yes' } })], '2027-01-14')).toBe('2027-01-15')
    expect(earliestStart([g({ finalReview: { reached: 'yes' } })], '2027-03-14')).toBe('2027-02-01')
  })
  it('keeps the two stories apart', () => {
    const old = g({ status: 'archived', finalReview: { reached: 'yes' }, updatedAt: '2027-01-14T18:00:00Z' })
    const entries = [entry('2027-01-05', { did: 'yes', goalId: 'a' }), entry('2027-01-16', { did: 'yes', goalId: 'b' })]
    const story = storyOf(old, entries, [habit, ...checks('2027-01-14', 4)], '2027-02-20')
    expect(story.stamps).toHaveLength(1)
    expect(story.habits[0]!.times).toBe(1)
    // The day it was closed is still its own; from the next one on the new goal counts, begun or not.
    const fresh = { ...g({}), id: 'b', startDate: '2027-01-20' } as Goal
    expect(['2027-01-10', '2027-01-14', '2027-01-15', '2027-01-21'].map((d) => goalFor([old, fresh], d)?.id)).toEqual(['a', 'a', 'b', 'b'])
    expect(earliestStart([old], '2027-01-25')).toBe('2027-01-15')
  })
})

describe('a lesson kept as proof of a new story', () => {
  it('is shown once, as a lesson', () => {
    const test = rec('experiment', '2027-01-06', { belief: '', prediction: '', sure: 50, test: '', due: '2027-01-06', started: true, result: 'Kimse gülmedi', verdict: 'better', learned: 'Sorabiliyorum', done: true })
    const story = rec('belief', '2027-01-05', { old: '', fresh: 'Deneyen biriyim', evidence: [{ date: '2027-01-06', text: 'Sorabiliyorum' }, { date: '2027-01-07', text: 'Başvurdum' }], ratings: [], archived: false })
    expect(allProofs([], [test, story]).map((p) => [p.text, !!p.lesson])).toEqual([['Başvurdum', false], ['Sorabiliyorum', true]])
  })
})

it('offers the usual steps before the one-offs, and only those of this goal', () => {
  const day = (date: string, action: string, goalId = 'g', did: Entry['did'] = 'yes'): Entry => ({ ...emptyEntry, date, goalId, action, did, updatedAt: `${date}T20:00:00.000Z` })
  const days = [day('2027-01-04', 'Yürü'), day('2027-01-05', 'Yürü'), day('2027-01-06', 'Sahilde yürü'), day('2027-01-07', 'Koş', 'g', 'no'), day('2027-01-08', 'Oku', 'other')]
  expect(usualSteps(days, ['g'], '2027-01-09')).toEqual(['Yürü', 'Sahilde yürü'])
})

it('tells a day that was only planned from one that was opened', () => {
  const e: Entry = { ...emptyEntry, date: '2027-01-05', goalId: 'g', action: 'Yürü', updatedAt: '2027-01-04T20:00:00.000Z' }
  expect(onlyPlanned(e)).toBe(true)
  expect(onlyPlanned({ ...e, updatedAt: '2027-01-05T09:00:00.000Z' })).toBe(false)
  expect(onlyPlanned({ ...e, did: 'yes' })).toBe(false)
})

it('keeps the days before a restart with their own goal', () => {
  const base = { identity: 'x', wish: 'w', outcome: '', obstacle: '', plan: { ifText: '', thenText: '' }, oldPlans: [], createdAt: '', updatedAt: '2027-02-05T10:00:00.000Z' }
  const old: Goal = { ...base, id: 'a', status: 'archived', startDate: '2027-02-03', firstDate: '2027-01-18', finalReview: { changed: '', proudest: '', carry: '', reached: 'yes' } }
  const fresh: Goal = { ...base, id: 'b', status: 'active', startDate: '2027-02-06' }
  expect(['2027-01-29', '2027-02-05', '2027-02-06'].map((d) => goalFor([old, fresh], d)?.id)).toEqual(['a', 'a', 'b'])
})
