import type { DayKey, MonthKey } from './dates'
import { ofKind, type AnyRecord } from './records'
import { isStamped } from './stamps'
import type { Entry } from './types'

/** Everything done on each day of a year, with totals. The earliest year with anything in it comes along. */
export function yearOf(entries: Entry[], records: AnyRecord[], year: string) {
  const done: [string, DayKey[]][] = [
    ['Mühürlü gün', entries.filter(isStamped).map((e) => e.date)],
    ['Alışkanlık', ofKind(records, 'check').map((c) => c.date)],
    ['Karakter görevi', ofKind(records, 'mission').filter((m) => m.done).map((m) => m.date)],
    ['Tartılan düşünce', ofKind(records, 'thought').filter((t) => t.done).map((t) => t.date)],
    ['Biten deney', ofKind(records, 'experiment').filter((e) => e.done).map((e) => e.date)],
    ['Odak seansı', ofKind(records, 'session').map((s) => s.date)],
    ['İyi giden şeyler', ofKind(records, 'good').filter((g) => g.items.some((t) => t.trim())).map((g) => g.date)],
    ['Karar', ofKind(records, 'decision').filter((d) => d.made).map((d) => d.date)],
    ['Dönüp bakılan karar', ofKind(records, 'decision').flatMap((d) => (d.lookedOn ? [d.lookedOn] : []))],
    ['Yolculuk durağı', ofKind(records, 'course').flatMap((c) => c.days.map((d) => d.date))],
    ['Yeni hikâye kanıtı', ofKind(records, 'belief').flatMap((b) => b.evidence.map((e) => e.date))],
    ['Uygulanan plan', ofKind(records, 'plan').flatMap((p) => p.used)],
  ]
  const days = new Map<DayKey, number>()
  const months = new Map<MonthKey, number>()
  let first = '9999'
  for (const [, list] of done) {
    for (const day of list) {
      if (day.slice(0, 4) < first) first = day.slice(0, 4)
      if (!day.startsWith(year)) continue
      days.set(day, (days.get(day) ?? 0) + 1)
      months.set(day.slice(0, 7), (months.get(day.slice(0, 7)) ?? 0) + 1)
    }
  }
  const best = months.size > 1 ? [...months].sort((a, b) => b[1] - a[1])[0]![0] : null
  return { days, first, best, totals: done.map(([label, list]) => [label, list.filter((d) => d.startsWith(year)).length] as const) }
}
