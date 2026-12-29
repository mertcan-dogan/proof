import { expect, it } from 'vitest'
import { readLength, readNumber, readWatch, template } from './watch'

it('reads numbers however the phone writes them', () => {
  expect(['8234', '8.234', '8,234 count', '8234.0', '12.345 adım', '52,5 bpm', '1,234.5', '-'].map(readNumber)).toEqual([8234, 8234, 8234, 8234, 12345, 52.5, 1234.5, null])
})

it('reads lengths, and does not guess at a bare number', () => {
  expect(['1:05:00', '45:00', '1 hr 5 min', '1h 5m', '30 sec', '2 sa 10 dk', '3900'].map(readLength)).toEqual([65, 45, 65, 65, 0.5, 130, null])
})

it('reads what the shortcut copied, and leaves waking out of sleep', () => {
  const news = readWatch('PROOF SAAT\nADIM\n8.234\n10.001\nADIM GÜNÜ\n28 Dec 2026\n29 Dec 2026\nNABIZ\n52\nNABIZ GÜNÜ\n29 Dec 2026\nUYKU\nCore\nAwake\nDeep\nUYKU SÜRESİ\n3:00:00\n0:20:00\n1:30:00\n')!
  expect(news.steps.map((s) => [s.day, s.value])).toEqual([['28 Dec 2026', 8234], ['29 Dec 2026', 10001]])
  expect(news.pulse[0]).toMatchObject({ day: '29 Dec 2026', value: 52 })
  expect(news.asleep).toBe(270)
})

it('knows an empty shortcut from some other text', () => {
  expect(readWatch('kedi')).toBeNull()
  expect(readWatch(template)).toEqual({ steps: [], pulse: [], sleep: [], asleep: null })
  expect(readWatch('UYKU\nCore\nUYKU SÜRESİ\n3900')!.asleep).toBeNull()
})
