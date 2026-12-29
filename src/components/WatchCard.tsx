import type { DayKey } from '../lib/dates'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { reached, show, type Metric, type Settings } from '../lib/watch'
import { useWatch } from '../lib/useWatch'
import { habitsFor, useMark } from './HabitList'
import { Bar } from './charts'
import { Card } from './Page'
import { Button } from './ui'
import { WatchFetch } from './WatchFetch'

/** The day's numbers, the ones chosen and in the order chosen. Not there until the first have come. */
export function WatchCard({ day, place }: { day: DayKey; /** Without one it is shown wherever it was put. */ place?: Settings['place'] }) {
  const { settings, days } = useWatch()
  const { open } = useNav()
  const chosen = settings.metrics.filter((m) => m.today)
  if (!settings.card || !days.length || !chosen.length || (place && settings.place !== place)) return null
  const now = days.find((d) => d.date === day)?.values ?? {}
  const here = chosen.filter((m) => now[m.id] !== undefined)
  return (
    <Card>
      <button type="button" onClick={() => open('watch')} className="-mt-2 flex min-h-12 w-full items-center justify-between text-left">
        <h2 className="font-serif text-2xl">Saatinden</h2><span aria-hidden className="font-serif text-2xl text-soft">›</span>
      </button>
      {here.length > 0 ? (
        <dl className="mt-1 grid grid-cols-2 gap-x-5 gap-y-4">
          {here.map((m) => <Figure key={m.id} metric={m} value={now[m.id]!} />)}
        </dl>
      ) : <p className="text-soft">Bugünün sayıları henüz gelmedi.</p>}
      <HabitOffers day={day} metrics={here} values={now} />
      <div className="mt-2 -mb-2"><WatchFetch quiet /></div>
    </Card>
  )
}

function Figure({ metric: m, value }: { metric: Metric; value: number }) {
  return (
    <div className={m.big ? 'col-span-2' : 'min-w-0'}>
      <dt className="text-sm break-words text-soft">{m.name}</dt>
      <dd>
        <span className={`block font-serif leading-tight ${m.big ? 'text-5xl' : 'text-2xl'}`}>{show(m, value)}</span>
        {m.target !== null && (
          <>
            {m.aim === 'least' && m.target > 0 && <span className="mt-2 block"><Bar value={value} max={m.target} colour={reached(m, value) ? 'bg-leaf' : 'bg-pen'} /></span>}
            <span className={`mt-1 block text-sm ${reached(m, value) ? 'text-leaf-ink' : 'text-soft'}`}>{reached(m, value) ? 'Hedefinde' : `Hedefin ${m.aim === 'least' ? 'en az' : 'en çok'} ${show(m, m.target)}`}</span>
          </>
        )}
      </dd>
    </div>
  )
}

/** A habit that goes with a number can be ticked from here. It is never ticked by itself. */
function HabitOffers({ day, metrics, values }: { day: DayKey; metrics: Metric[]; values: Record<string, number> }) {
  const store = useStore()
  const mark = useMark()
  const due = habitsFor(store.of('habit'), day)
  const offers = metrics.flatMap((m) => {
    const habit = m.habitId && reached(m, values[m.id]) ? due.find((h) => h.id === m.habitId) : undefined
    return habit && !store.of('check').some((c) => c.habitId === habit.id && c.date === day) ? [{ m, habit }] : []
  })
  return offers.map(({ m, habit }) => (
    <div key={m.id} className="mt-3 rounded-xl bg-wash px-4 py-2">
      <Button kind="quiet" onClick={() => mark(habit, day, 'full')}>“{habit.name}” alışkanlığını işaretle</Button>
    </div>
  ))
}
