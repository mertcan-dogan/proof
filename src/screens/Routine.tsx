import { useEffect, useRef, useState } from 'react'
import { habitsFor, useMark } from '../components/HabitList'
import { Immersive } from '../components/Immersive'
import { Plant } from '../components/Plant'
import { skyAt, useHour } from '../components/Scene'
import { Page } from '../components/Page'
import { Button } from '../components/ui'
import { phaseFor, type DayKey } from '../lib/dates'
import { stageOf } from '../lib/habits'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

/** The habits of this part of the day, one large picture at a time. */
export function RoutinePage({ id }: { id?: string }) {
  const store = useStore()
  const { back } = useNav()
  // The day and part of it stay as they were when opened, also past 3am.
  const now = useToday()
  const [[day, phase]] = useState(() => (id?.split(' ') ?? [now, phaseFor()]) as [DayKey, string])
  const mark = useMark()
  const sky = skyAt(useHour())
  const heading = useRef<HTMLHeadingElement>(null)
  const checks = store.of('check')
  const doneOn = (id: string) => checks.some((c) => c.habitId === id && c.date === day)
  // The queue is settled once, so ticking one never reshuffles the rest.
  const [queue] = useState(() => {
    const order = phase === 'evening' ? ['evening', 'any', 'morning'] : ['morning', 'any']
    const due = habitsFor(store.of('habit'), day)
    return order.flatMap((when) => due.filter((h) => h.when === when && !doneOn(h.id))).map((h) => h.id)
  })
  const [at, setAt] = useState(0)
  const moved = useRef(0)
  useEffect(() => {
    void window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [at])

  const habit = store.of('habit').find((h) => h.id === queue[at])
  if (!habit) {
    const done = queue.filter(doneOn).length
    return (
      <Page title={done ? `${done} alışkanlık tamam` : 'Bugünlük bu kadar'}>
        <ul aria-hidden className="flex flex-wrap items-end justify-center gap-2">
          {store.of('habit').filter((h) => queue.includes(h.id) && doneOn(h.id)).map((h) => (
            <li key={h.id}><Plant kind={h.plant} stage={stageOf(checks.filter((c) => c.habitId === h.id).length)} className="h-36 w-24 animate-grow" /></li>
          ))}
        </ul>
        <p className="text-lg">{done ? 'Bahçen biraz daha büyüdü.' : 'Geçtiklerin seni bekler. Günün başka bir anında da yapabilirsin.'}</p>
        <Button wide onClick={back}>Bugüne dön</Button>
      </Page>
    )
  }

  const quit = habit.kind === 'quit'
  const stage = stageOf(checks.filter((c) => c.habitId === habit.id).length)
  const next = (size: 'full' | 'tiny' | null) => {
    // The buttons stay in place, so a double tap must not answer for the next habit too.
    if (Date.now() - moved.current < 350) return
    moved.current = Date.now()
    if (size) mark(habit, day, size)
    setAt(at + 1)
  }
  return (
    <Immersive ink={2}>
      <div role="progressbar" aria-label="Alışkanlıklar" aria-valuemin={1} aria-valuemax={queue.length} aria-valuenow={at + 1} className="flex gap-1.5">
        {queue.map((id, i) => <span key={id} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= at ? 'bg-pen' : 'bg-rule'}`} />)}
      </div>
      <div className="flex justify-end"><Button kind="quiet" onClick={back}>Kapat</Button></div>
      <div key={habit.id} className="flex flex-1 animate-rise flex-col items-center justify-center py-6 text-center">
        <div className="paper-colours overflow-hidden rounded-3xl shadow-card">
          <div className="scene garden px-8 pt-6 pb-5" data-sky={sky}><Plant kind={habit.plant} stage={stage} low={stage <= 2} className={stage <= 2 ? 'h-32 w-40' : 'h-44 w-40'} /></div>
        </div>
        {habit.anchor && <p className="mt-6 text-soft">{habit.anchor}</p>}
        <h1 ref={heading} tabIndex={-1} className="mt-1 font-serif text-4xl leading-tight break-words outline-none">{habit.name}</h1>
      </div>
      <Button wide onClick={() => next('full')}>{quit ? 'Bugün uzak durdum' : 'Yaptım'}</Button>
      {!quit && habit.tiny && (
        <button type="button" onClick={() => next('tiny')} className="mt-3 min-h-12 w-full rounded-xl border border-edge px-4 py-3 font-medium break-words text-pen">Küçük hâlini yaptım: {habit.tiny}</button>
      )}
      <p className="mt-2 text-center"><Button kind="quiet" onClick={() => next(null)}>Şimdilik geç</Button></p>
    </Immersive>
  )
}
