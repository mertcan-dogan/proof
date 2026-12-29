import { describe, expect, it } from 'vitest'
import { isStamped, proofOf, recentAnswers, stampNumbers, stampsFor } from './stamps'
import { emptyEntry, type Entry } from './types'

const day = (date: string, fields: Partial<Entry>): Entry =>
  ({ ...emptyEntry, goalId: 'a', updatedAt: '', date, ...fields })

describe('stamps', () => {
  const entries = [
    day('2027-01-08', { did: 'partly' }),
    day('2027-01-04', { did: 'yes' }),
    day('2027-01-05', { did: 'no', proof: ' ' }),
    day('2027-01-06', { proof: 'Yazdım' }),
    day('2027-01-09', { action: 'Yalnızca plan' }),
    day('2027-02-01', { did: 'yes', goalId: 'b' }),
  ]

  it('counts whole steps, partial steps and proofs, in date order', () => {
    expect(stampsFor(entries, 'a').map((e) => e.date)).toEqual(['2027-01-04', '2027-01-06', '2027-01-08'])
  })

  it('numbers without gaps and starts again for each goal', () => {
    expect([...stampNumbers(entries)]).toEqual([
      ['2027-01-04', 0], ['2027-01-06', 1], ['2027-01-08', 2], ['2027-02-01', 0],
    ])
  })
})

it('offers recent different answers, newest first', () => {
  const entries = ['Oku', 'Yaz', ' Yaz ', '', 'Yürü'].map((action, i) => day(`2027-01-0${i + 1}`, { action }))
  expect(recentAnswers(entries, 'action', '2027-01-09')).toEqual(['Yürü', 'Yaz', 'Oku'])
  expect(recentAnswers(entries, 'action', '2027-01-05')).toEqual(['Yaz', 'Oku'])
})

describe('a line written on a day without a step', () => {
  it('is a note, not a proof', () => {
    const no = { ...emptyEntry, did: 'no' as const, proof: 'Erken yattım' }
    expect(proofOf(no)).toBe('')
    expect(isStamped(no)).toBe(false)
    expect(isStamped({ ...no, did: null })).toBe(true)
  })
})
