import { Card, Empty } from '../components/Page'
import { HabitList, habitsFor } from '../components/HabitList'
import { Plant } from '../components/Plant'
import { Button } from '../components/ui'
import { inOrder, stageOf, stages, times, type Habit } from '../lib/habits'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

export function Habits() {
  const store = useStore()
  const { open } = useNav()
  const today = useToday()
  const habits = inOrder(store.of('habit'))
  const live = habits.filter((h) => !h.archived)
  const resting = habits.filter((h) => h.archived)
  const due = habitsFor(live, today)
  const later = live.filter((h) => !due.includes(h))
  const checks = store.of('check')
  const count = (h: Habit) => checks.filter((c) => c.habitId === h.id).length

  return (
    <div>
      <h1 className="font-serif text-4xl">Alışkanlıklar</h1>
      {live.length === 0 ? (
        <div className="mt-6 space-y-5">
          <Card className="text-center">
            <div className="flex items-end justify-center gap-1">
              {[1, 3, 5, 4, 2].map((stage, i) => <Plant key={i} kind={i % 4} stage={stage} className="h-28 w-1/5" />)}
            </div>
            <h2 className="mt-4 font-serif text-2xl">Bahçen boş, toprağı hazır</h2>
            <p className="mt-2 text-soft">
              Her alışkanlık bir tohumdur. Yaptıkça büyür. Ara verdiğinde solmaz, seni bekler.
            </p>
          </Card>
          <Button wide onClick={() => open('habitForm')}>İlk tohumu ek</Button>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <Card>
            <h2 className="sr-only">Bahçen</h2>
            <ul className={`grid items-end gap-x-2 gap-y-4 ${live.length < 3 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {live.map((h) => {
                const n = count(h)
                return (
                  <li key={h.id}>
                    <button type="button" onClick={() => open('habit', h.id)} className="w-full text-center">
                      <Plant key={stageOf(n)} kind={h.plant} stage={stageOf(n)} className="mx-auto h-28 animate-grow" />
                      <span className="mt-1 line-clamp-2 text-sm leading-tight break-words">{h.name}</span>
                      <span className="block text-sm text-soft">{stages[stageOf(n)]!.name}, {times(h, n)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card>
            <h2 className="font-serif text-2xl">Bugün</h2>
            {due.length ? <HabitList day={today} habits={due} /> : <p className="mt-2 text-soft">Bugün için planlı bir alışkanlık yok.</p>}
          </Card>

          {later.length > 0 && (
            <Card>
              <h2 className="font-serif text-2xl">Başka günler</h2>
              <p className="text-soft">Planında olmasa da bugün yaparsan sayılır.</p>
              <HabitList day={today} habits={later} />
            </Card>
          )}

          <Button wide onClick={() => open('habitForm')}>Yeni alışkanlık</Button>
          {live.length >= 5 && (
            <p className="text-soft">Şu an {live.length} alışkanlığın var. Az sayıda alışkanlık daha kolay kök salar.</p>
          )}
        </div>
      )}
      {resting.length > 0 && (
        <details className="mt-6 rounded-2xl bg-raised px-5 shadow-card">
          <summary className="min-h-12 cursor-pointer py-3 font-medium text-pen">Dinlenenler ({resting.length})</summary>
          <ul className="divide-y divide-rule pb-3">
            {resting.map((h) => (
              <li key={h.id}>
                <button type="button" onClick={() => open('habit', h.id)} className="flex min-h-14 w-full items-center gap-3 text-left">
                  <Plant kind={h.plant} stage={stageOf(count(h))} className="h-12 w-10" />
                  <span className="min-w-0 flex-1 break-words">{h.name}</span>
                  <span className="text-sm text-soft">{times(h, count(h))}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {live.length === 0 && habits.length === 0 && <div className="mt-6"><Empty>İyi bir başlangıç: iki dakikadan kısa süren tek bir alışkanlık.</Empty></div>}
    </div>
  )
}
