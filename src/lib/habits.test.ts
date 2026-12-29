import { describe, expect, it } from 'vitest'
import { weekday, addDays } from './dates'
import { checkId, habitStats, isDue, stageOf, untilNext, type Check, type Habit } from './habits'

const at = '2027-01-01T08:00:00Z'
const habit = (changes: Partial<Habit> = {}): Habit => ({
  type: 'habit', id: 'h', date: '2027-01-04', createdAt: at, updatedAt: at, name: 'Oku', kind: 'build', tiny: 'bir sayfa',
  anchor: '', days: [0, 1, 2, 3, 4, 5, 6], when: 'any', plant: 0, order: 0, archived: false, ...changes,
})
const check = (date: string, size: Check['size'] = 'full'): Check => ({
  type: 'check', id: checkId('h', date), habitId: 'h', date, createdAt: at, updatedAt: at, size,
})
const run = (from: string, n: number, size?: Check['size']) => Array.from({ length: n }, (_, i) => check(addDays(from, i), size))

describe('habits', () => {
  it('knows which days a habit is planned for', () => {
    expect(weekday('2027-01-04')).toBe(0)
    expect(weekday('2027-01-10')).toBe(6)
    const h = habit({ days: [0, 2] })
    expect(isDue(h, '2027-01-04')).toBe(true)
    expect(isDue(h, '2027-01-05')).toBe(false)
    expect(isDue(h, '2026-12-28')).toBe(false) // Before it was started.
  })

  it('grows with every time it is done and never shrinks', () => {
    expect([0, 1, 6, 7, 21, 45, 65, 66, 500].map(stageOf)).toEqual([0, 1, 1, 2, 3, 4, 4, 5, 5])
    expect(untilNext(habit(), 5)).toBe('Sıradaki: Tomurcuk, 2 kez sonra')
    expect(untilNext(habit(), 70)).toBeNull()
    // The same three times count the same with or without a gap.
    const gap = [check('2027-01-04'), check('2027-01-05'), check('2027-02-20')]
    expect(habitStats(habit(), gap, '2027-02-20').count).toBe(3)
  })

  it('counts coming back after two planned days off, not after one', () => {
    const one = [check('2027-01-04'), check('2027-01-06')]
    const two = [check('2027-01-04'), check('2027-01-07'), check('2027-01-12')]
    expect(habitStats(habit(), one, '2027-01-12').returns).toBe(0)
    expect(habitStats(habit(), two, '2027-01-12').returns).toBe(2)
    // Days it was never planned for are not a gap.
    expect(habitStats(habit({ days: [0] }), [check('2027-01-04'), check('2027-01-11')], '2027-01-12').returns).toBe(0)
  })

  it('suggests a smaller version when it rarely happens, but not in the first week', () => {
    expect(habitStats(habit(), [], '2027-01-08').hint).toBeNull()
    expect(habitStats(habit(), [check('2027-01-05')], '2027-01-12').hint).toBe('shrink')
    expect(habitStats(habit(), run('2027-01-05', 4), '2027-01-12').hint).toBeNull()
  })

  it('suggests growing when the small version has become easy', () => {
    expect(habitStats(habit(), run('2027-01-04', 14, 'tiny'), '2027-01-18').hint).toBe('grow')
    expect(habitStats(habit(), run('2027-01-04', 14, 'full'), '2027-01-18').hint).toBeNull()
  })
})
