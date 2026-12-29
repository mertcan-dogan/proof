import { expect, it } from 'vitest'
import { activeDays } from './badges'
import { readableJournal } from './readable'
import type { AnyRecord } from './records'
import { yearOf } from './year'

let n = 0
const at = '2030-05-01T09:00:00Z'
const made = (type: string, date: string, fields: object) => ({ id: `r${n++}`, type, date, createdAt: at, updatedAt: at, ...fields }) as unknown as AnyRecord
const records = [
  made('focus', '2030-05-01', { trait: 'cesaret', why: 'nedenim', before: 3, after: 5, learned: 'öğrendiğim', endedAt: at }),
  made('session', '2030-05-02', { label: 'taslak', minutes: 25 }),
  made('thought', '2030-05-03', { situation: 'olay', thought: 'ilk', feelings: ['Kaygı'], before: 80, traps: [], supports: 'destek', against: 'karşıt', balanced: 'denge', after: 30, step: '', done: true }),
  made('good', '2030-05-04', { items: ['kahve', '', ''] }),
  made('decision', '2030-05-05', { question: 'soru', options: '', choice: 'seçim', why: '', cost: '', expect: '', sure: 50, due: '2030-06-05', made: true, result: '', outcome: null, again: null, learned: '', done: false, lookedOn: null }),
  made('plan', '2030-05-01', { ifText: 'a', thenText: 'b', used: ['2030-05-06'] }),
  made('watch', '2030-05-07', { values: { steps: 5000 } }),
]

it('counts the same days on every page, and a day the watch alone knows on none', () => {
  const days = [...yearOf([], records, '2030').days.keys()].sort()
  expect(days).toEqual(['2030-05-02', '2030-05-03', '2030-05-04', '2030-05-05', '2030-05-06'])
  expect([...activeDays([], records)].sort()).toEqual(days)
})

it('leaves none of the words out of the readable copy', () => {
  const text = readableJournal({ goals: [], entries: [], reviews: [], records })
  for (const word of ['nedenim', 'öğrendiğim', '25 dakika, taslak', 'Kaygı', 'destek', 'karşıt', 'denge', 'kahve', 'seçim', 'Adım 5.000']) expect(text).toContain(word)
})
