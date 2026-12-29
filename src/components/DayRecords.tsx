import type { ReactNode } from 'react'
import type { DayKey } from '../lib/dates'
import { traitOf } from '../content/traits'
import { useStore } from '../lib/store'
import { useWatch } from '../lib/useWatch'
import { show } from '../lib/watch'
import { HabitList, habitsFor } from './HabitList'
import { Card } from './Page'

/** Everything else kept for one day: habits to tick, the rest to read. */
export function DayRecords({ day }: { day: DayKey }) {
  const store = useStore()
  const checks = store.of('check').filter((c) => c.date === day)
  const due = habitsFor(store.of('habit'), day)
  const habits = [...due, ...store.of('habit').filter((h) => !due.includes(h) && checks.some((c) => c.habitId === h.id))]
  const notes: [string, ReactNode][] = [
    ...store.of('mission').filter((m) => m.done && m.date === day).map((m) => [`${traitOf(m.trait)?.name ?? 'Karakter'} görevi`, m.note ? `${m.text}\n${m.note}` : m.text] as [string, ReactNode]),
    ...store.of('answer').filter((a) => a.date === day && a.text.trim()).map((a) => [a.question, a.text] as [string, ReactNode]),
    ...store.of('good').filter((g) => g.date === day && g.items.some((t) => t.trim())).map((g) => ['İyi giden şeyler', g.items.filter((t) => t.trim()).join('\n')] as [string, ReactNode]),
    ...store.of('decision').filter((d) => d.lookedOn === day && d.learned.trim()).map((d) => ['Karardan öğrendiğim', d.learned] as [string, ReactNode]),
    ...store.of('decision').filter((d) => d.made && d.date === day).map((d) => ['Karar', `${d.question}\n${d.choice}`] as [string, ReactNode]),
    ...store.of('thought').filter((t) => t.done && t.date === day).map((t) => ['Tarttığım düşünce', t.balanced] as [string, ReactNode]),
    ...store.of('belief').flatMap((b) => b.evidence.filter((e) => e.date === day).map((e) => [`Kanıt: ${b.fresh}`, e.text] as [string, ReactNode])),
    ...store.of('course').flatMap((c) => c.days.filter((d) => d.date === day).map((d) => ['Yolculuk notum', d.text] as [string, ReactNode])),
    ...store.of('session').filter((s) => s.date === day).map((s) => ['Odak süresi', `${s.minutes} dakika${s.label ? `, ${s.label}` : ''}`] as [string, ReactNode]),
  ]
  const { settings, days } = useWatch()
  const values = days.find((d) => d.date === day)?.values ?? {}
  const numbers = settings.metrics.filter((m) => values[m.id] !== undefined)
  if (!habits.length && !notes.length && !numbers.length) return null
  return (
    <Card>
      <h2 className="font-serif text-2xl">O gün başka neler vardı?</h2>
      {habits.length > 0 && <HabitList day={day} habits={habits} />}
      {notes.length > 0 && (
        <dl className="mt-3 space-y-4">
          {notes.map(([label, text], i) => (
            <div key={i}><dt className="text-sm text-soft">{label}</dt><dd className="font-serif text-lg break-words whitespace-pre-wrap">{text}</dd></div>
          ))}
        </dl>
      )}
      {numbers.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4">
          {numbers.map((m) => <div key={m.id} className="min-w-0"><dt className="text-sm break-words text-soft">{m.name}</dt><dd className="font-serif text-xl">{show(m, values[m.id]!)}</dd></div>)}
        </dl>
      )}
    </Card>
  )
}
