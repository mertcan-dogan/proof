import { expect, it } from 'vitest'
import type { RecordOf } from './records'
import { averageOf, metricsOf, moodWith, nameTaken, readLength, readMoment, readNumber, readWatch, show, template } from './watch'

const metrics = metricsOf(), today = '2030-05-29'
const read = (text: string, m = metrics) => readWatch(text, m, today)

it('reads numbers however the phone writes them', () => {
  expect(['8234', '8.234', '8,234 count', '8234.0', '12.345 adım', '52,5 bpm', '1,234.5', '-'].map(readNumber)).toEqual([8234, 8234, 8234, 8234, 12345, 52.5, 1234.5, null])
})

it('reads lengths, and does not guess at a bare number', () => {
  expect(['1:05:00', '45:00', '1 hr 5 min', '1h 5m', '30 sec', '2 sa 10 dk', '3900'].map(readLength)).toEqual([65, 45, 65, 65, 0.5, 130, null])
})

it('reads moments however the phone writes them', () => {
  const same = ['29 May 2030 at 14:45', '29 May 2030, 14:45', 'May 29, 2030 at 2:45\u202fPM', '29 May 2030 14:45', '29/05/2030, 14:45', '2030-05-29T14:45:00Z'].map((t) => readMoment(t)?.at)
  expect(new Set(same).size).toBe(1)
  expect(readMoment('29 May 2030 at 14:45')!.day).toBe('2030-05-29')
  expect(['kedi', '31 Feb 2030 at 10:00', '12 Foo 2030'].map(readMoment)).toEqual([null, null, null])
})

it('files steps and pulse under their days', () => {
  expect(read('PROOF SAAT\nADIM\n4000\n5000\nADIM GÜNÜ\n28 May 2030 at 00:30\n29 May 2030 at 01:30\nNABIZ\n50\nNABIZ GÜNÜ\n29 May 2030 at 00:00\n')).toEqual({
    days: { '2030-05-28': { steps: 4000 }, '2030-05-29': { steps: 5000, pulse: 50 } }, sleepUnclear: false, skipped: [],
  })
})

const sleep = (parts: [string, string, string][]) => `UYKU\n${parts.map((p) => p[0]).join('\n')}\nUYKU SÜRESİ\n${parts.map((p) => p[1]).join('\n')}\nUYKU GÜNÜ\n${parts.map((p) => p[2]).join('\n')}`

it('keeps two nights apart, and leaves waking out', () => {
  expect(read(sleep([
    ['In Bed', '8:20:00', '27 May 2030 at 23:30'], ['Core', '4:00:00', '27 May 2030 at 23:30'], ['Awake', '20:00', '28 May 2030 at 03:30'], ['REM', '4:00:00', '28 May 2030 at 03:50'],
    ['In Bed', '7:01:00', '28 May 2030 at 22:00'], ['Core', '59:59', '28 May 2030 at 22:00'], ['Deep', '6:00:00', '28 May 2030 at 23:00'],
  ]))!.days).toEqual({ '2030-05-28': { sleep: 480 }, '2030-05-29': { sleep: 420 } })
})

it('counts a night told by two sources once, under the day of waking', () => {
  expect(read(sleep([
    ['Core', '8:00:00', '28 May 2030 at 23:00'], ['Asleep', '7:30:00', '28 May 2030 at 23:20'],
  ]))!.days).toEqual({ '2030-05-29': { sleep: 480 } })
})

it('leaves out a night that arrived without its start', () => {
  expect(read(sleep([['Core', '6:00:00', '28 May 2030 at 00:05'], ['Core', '7:00:00', '28 May 2030 at 23:30']]))!.days).toEqual({ '2030-05-29': { sleep: 420 } })
})

it('says so when sleep came without its days', () => {
  expect(read('UYKU\nCore\nREM\nUYKU SÜRESİ\n3:00:00\n1:00:00')).toEqual({ days: {}, sleepUnclear: true, skipped: [] })
})

it('reads numbers of one’s own, and knows other text', () => {
  const own = [...metrics, { ...metrics[0]!, id: 'x1', name: 'Kilo' }]
  expect(read('KİLO\n71,4\nKİLO GÜNÜ\n29 May 2030 at 08:00', own)!.days).toEqual({ '2030-05-29': { x1: 71.4 } })
  expect(read('kedi')).toBeNull()
  expect(read(template)).toEqual({ days: {}, sleepUnclear: false, skipped: [] })
  expect(['adım', 'Uyku süresi', 'rem', 'Kilo'].map((n) => nameTaken(n, metrics))).toEqual([true, true, true, false])
})

it('shows sleep in hours', () => {
  const m = metrics.find((m) => m.id === 'sleep')!
  expect([425, 480, 40, 0].map((n) => show(m, n))).toEqual(['7 sa 5 dk', '8 sa', '40 dk', '0 dk'])
})

it('says nothing about mood before there are ten days', () => {
  const day = (i: number) => `2030-05-${String(i + 1).padStart(2, '0')}`
  const days = Array.from({ length: 12 }, (_, i) => ({ date: day(i), updatedAt: '2030-06-30T12:00:00Z', values: { steps: i * 1000 } }) as unknown as RecordOf<'watch'>)
  const moods = new Map(days.map((d, i) => [d.date, i < 6 ? 2 : 4]))
  expect(moodWith('steps', days, moods)).toEqual({ less: 2, more: 4, days: 12 })
  expect(moodWith('steps', days.slice(0, 9), moods)).toBeNull()
})

it('is not put out by a line it does not know', () => {
  const night = sleep([['Core', '7:00:00', '29 May 2030 at 01:30']]), kilo = 'KİLO\n71,4\nKİLO GÜNÜ\n29 May 2030 at 13:00'
  expect(read(`${night}\n${kilo}`)).toEqual({ days: { '2030-05-29': { sleep: 420 } }, sleepUnclear: false, skipped: [] })
  expect(read(`ADIM\n5000\nADIM GÜNÜ\n29 May 2030 at 00:30\n${kilo}\n${night}`)!.days).toEqual({ '2030-05-29': { steps: 5000, sleep: 420 } })
})

it('names a number whose lines do not match, and keeps the rest', () => {
  expect(read('ADIM\n4000\n5000\nADIM GÜNÜ\n29 May 2030 at 00:30\nNABIZ\n50\nNABIZ GÜNÜ\n29 May 2030 at 00:30'))
    .toEqual({ days: { '2030-05-29': { pulse: 50 } }, sleepUnclear: false, skipped: ['Adım'] })
})

it('takes the latest of several on one day, in any order', () => {
  expect(read('NABIZ\n49\n58\nNABIZ GÜNÜ\n29 May 2030 at 12:00\n29 May 2030 at 00:05')!.days).toEqual({ '2030-05-29': { pulse: 49 } })
})

it('does not let a nap stand for a night that came without its start', () => {
  expect(read(sleep([['Core', '6:00:00', '28 May 2030 at 00:10'], ['Core', '1:00:00', '28 May 2030 at 16:00'], ['Core', '8:00:00', '29 May 2030 at 02:00']]))!.days)
    .toEqual({ '2030-05-29': { sleep: 480 } })
})

const kept = (date: string, values: Record<string, number>, updatedAt = '2030-06-30T12:00:00Z') => ({ type: 'watch' as const, id: `watch:${date}`, date, createdAt: updatedAt, updatedAt, values })

it('leaves unfinished steps out of the average', () => {
  const days = [kept('2030-05-27', { steps: 8000 }), kept('2030-05-28', { steps: 6000 }), kept('2030-05-29', { steps: 600, sleep: 420 }, '2030-05-29T12:00:00Z')]
  expect(averageOf('steps', days)).toEqual({ value: 7000, count: 2, low: 6000, high: 8000 })
  expect(averageOf('sleep', days)?.value).toBe(420)
})

it('compares no moods when the number hardly moves', () => {
  const days = Array.from({ length: 12 }, (_, i) => kept(`2030-05-${String(i + 1).padStart(2, '0')}`, { pulse: 52 }))
  expect(moodWith('pulse', days, new Map(days.map((d, i) => [d.date, i < 6 ? 2 : 4])))).toBeNull()
})
