import { describe, expect, it } from 'vitest'
import { markMatches, notesFrom, searchEntries, searchNotes } from './search'
import { emptyEntry, planOn, type Entry, type Goal } from './types'

const entry = (date: string, fields: Partial<Entry>): Entry => ({
  ...emptyEntry, date, goalId: 'g', updatedAt: '', ...fields,
})
const days = (entries: Entry[], q: string) => searchEntries(entries, q).map((r) => r.entry.date)

describe('search', () => {
  it('ignores case and Turkish letter differences', () => {
    const entries = [entry('2027-01-04', { notes: 'IŞIK açıktı, İstanbul’da yürüyüş' })]
    for (const q of ['ışık', 'isik', 'IŞIK', 'istanbul', 'İSTANBUL', 'YURUYUS', 'açık']) {
      expect(days(entries, q), q).toEqual(['2027-01-04'])
    }
    expect(days(entries, 'kitap')).toEqual([])
  })

  it('needs every word, across any field, newest first', () => {
    const entries = [
      entry('2027-01-04', { action: 'Kitap oku', notes: 'yorgundum' }),
      entry('2027-01-05', { proof: 'Kitap okudum' }),
    ]
    expect(days(entries, 'kitap')).toEqual(['2027-01-05', '2027-01-04'])
    expect(days(entries, ' kitap  yorgun ')).toEqual(['2027-01-04'])
    expect(days(entries, '   ')).toEqual([])
  })

  it('highlights the original letters', () => {
    expect(markMatches('Bir IŞIK yandı', ['isik'])).toEqual([
      { text: 'Bir ', hit: false }, { text: 'IŞIK', hit: true }, { text: ' yandı', hit: false },
    ])
  })

  it('shortens long notes around the match', () => {
    const [r] = searchEntries([entry('2027-01-04', { notes: `${'a '.repeat(300)}hedef${' b'.repeat(300)}` })], 'hedef')
    const text = r!.matches[0]!.pieces.map((p) => p.text).join('')
    expect(text).toContain('hedef')
    expect(text.length).toBeLessThan(180)
  })
})

describe('the plan on a past day', () => {
  it('shows the version in use at the time', () => {
    const p = (ifText: string) => ({ ifText, thenText: '' })
    const goal = {
      plan: p('üçüncü'),
      oldPlans: [
        { ...p('birinci'), replacedAt: '2027-01-10T12:00:00Z' },
        { ...p('ikinci'), replacedAt: '2027-01-17T12:00:00Z' },
      ],
    } as Goal
    expect(planOn(goal, '2027-01-09').ifText).toBe('birinci')
    expect(planOn(goal, '2027-01-10').ifText).toBe('ikinci')
    expect(planOn(goal, '2027-01-20').ifText).toBe('üçüncü')
  })
})

it('finds what was written on the way, each under its own day', () => {
  const at = '2027-01-27T10:00:00.000Z'
  const goal = { id: 'g', identity: 'x', wish: 'w', outcome: '', obstacle: '', plan: { ifText: '', thenText: '' }, oldPlans: [], createdAt: at, updatedAt: at, status: 'archived', startDate: '2027-01-01', finalReview: { changed: 'Yeni koltuk', proudest: '', carry: '' } } as const
  const notes = notesFrom([
    { id: 'c', type: 'course', date: '2027-01-01', course: 'ozguven', days: [{ date: '2027-01-27', text: 'durak bir' }, { date: '2027-01-28', text: 'durak iki' }], endedAt: null, createdAt: at, updatedAt: at },
    { id: 'p', type: 'compass', date: '2027-02-08', scores: {}, area: '', step: 'Ali’yi aramak', done: true, createdAt: at, updatedAt: at },
  ], [{ ...goal, oldPlans: [] }], [{ week: '2027-01-04', goalId: 'g', moved: 'Defter', blocked: '', change: '', updatedAt: at }])
  expect(searchNotes(notes, 'durak').map((n) => n.date)).toEqual(['2027-01-28', '2027-01-27'])
  for (const word of ['aramak', 'koltuk', 'defter']) expect(searchNotes(notes, word)).toHaveLength(1)
})
