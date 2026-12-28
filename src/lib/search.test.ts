import { describe, expect, it } from 'vitest'
import { markMatches, searchEntries } from './search'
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
