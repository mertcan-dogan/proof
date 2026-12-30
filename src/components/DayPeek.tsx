import type { ReactNode } from 'react'
import { addDays, dayParts, type DayKey } from '../lib/dates'
import { useNav } from '../lib/nav'
import { isStamped } from '../lib/stamps'
import { useStore } from '../lib/store'
import type { Entry } from '../lib/types'
import { useWatch } from '../lib/useWatch'
import { reached, show } from '../lib/watch'
import { Face } from './icons'
import { Button, StepButton } from './ui'

/** One day chosen in a chart: what is known about it, in a few lines. */
export function DayPeek({ day, first, last, today, entries, lead, onDay, onClose }: {
  day: DayKey; first: DayKey; last: DayKey; today: DayKey; entries: Entry[]
  /** The number the chart is about. It is said even when it is missing. */ lead?: string
  onDay: (day: DayKey) => void; onClose: () => void
}) {
  const store = useStore()
  const { settings, days } = useWatch()
  const { open } = useNav()
  const values = days.find((d) => d.date === day)?.values ?? {}
  const entry = entries.find((e) => e.date === day)
  const main = settings.metrics.find((m) => m.id === lead)
  const habits = store.of('check').filter((c) => c.date === day).length
  const facts: [string, ReactNode][] = settings.metrics.filter((m) => m !== main && values[m.id] !== undefined).map((m) => [m.name, show(m, values[m.id]!)])
  if (entry && entry.mood !== null) facts.push(['Ruh hâlin', <span className="flex items-center gap-2"><span aria-hidden className="text-pen [&>svg]:size-7"><Face mood={entry.mood} /></span>{entry.mood}/5</span>])
  if (habits) facts.push(['Alışkanlık', `${habits} tamam`])
  if (entry && isStamped(entry)) facts.push(['Mühür', 'Basıldı'])
  const value = main && values[main.id]
  const { date, weekday } = dayParts(day)
  return (
    <section aria-label="Seçtiğin gün" className="mt-3 rounded-xl bg-wash px-4 pb-2">
      <div className="-mx-3 flex items-center justify-between py-1">
        <StepButton label="Önceki gün" sign="‹" disabled={day <= first} onClick={() => onDay(addDays(day, -1))} />
        <h3 aria-live="polite" className="text-center leading-tight"><span className="block font-medium">{day === today ? `Bugün, ${date}` : date}</span><span className="block text-sm text-soft">{weekday}</span></h3>
        <StepButton label="Sonraki gün" sign="›" disabled={day >= last} onClick={() => onDay(addDays(day, 1))} />
      </div>
      {main && (value === undefined
        ? <p className="text-soft">{main.name} için o gün sayı yok.</p>
        : (
          <p><span className="block text-sm break-words text-soft">{main.name}</span><span className="font-serif text-3xl">{show(main, value)}</span>
            {reached(main, value) && <span className="ml-2 text-sm text-leaf-ink">Hedefinde</span>}</p>
        ))}
      {facts.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-3">
          {facts.map(([name, text], i) => <div key={i} className="min-w-0"><dt className="text-sm break-words text-soft">{name}</dt><dd className="font-serif text-xl">{text}</dd></div>)}
        </dl>
      )}
      {entry?.action.trim() && <p className="mt-3"><span className="block text-sm text-soft">Adımın</span><span className="font-serif text-lg break-words">{entry.action}</span></p>}
      {!main && !facts.length && !entry?.action.trim() && <p className="text-soft">Bu gün için kısa bir bilgi yok.</p>}
      <div className="mt-1 flex justify-between gap-4">
        {entry && day < today ? <Button kind="quiet" onClick={() => open('day', day)}>Günün tamamını aç</Button> : <span />}
        <Button kind="quiet" onClick={onClose}>Kapat</Button>
      </div>
    </section>
  )
}
