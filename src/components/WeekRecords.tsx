import { weekOf, type DayKey } from '../lib/dates'
import { times } from '../lib/habits'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { targetFor } from './Target'
import { Card } from './Page'
import { Button } from './ui'

/** What else happened in the week. Only counts things that were done. */
export function WeekRecords({ week, goalId }: { week: DayKey; goalId: string }) {
  const store = useStore()
  const { open } = useNav()
  const within = (r: { date: DayKey }) => weekOf(r.date) === week
  const habits = store.of('habit')
    .map((h) => ({ id: h.id, habit: h, name: h.name, times: store.of('check').filter((c) => c.habitId === h.id && within(c)).length }))
    .filter((h) => h.times > 0)
    .sort((a, b) => b.times - a.times)
  const missions = store.of('mission').filter((m) => m.done && within(m))
  const counts = [
    ['tartılan düşünce', store.of('thought').filter((t) => t.done && within(t)).length],
    ['biten deney', store.of('experiment').filter((e) => e.done && within(e)).length],
    ['cevaplanan soru', store.of('answer').filter((a) => a.text.trim() && within(a)).length],
  ] as const
  const target = targetFor(store.of('target'), goalId, week) ?? store.of('target').find((t) => t.date === week)
  const others = counts.filter(([, n]) => n > 0)
  if (!habits.length && !missions.length && !others.length && !target) return null
  return (
    <Card className="mt-4">
      {target && (
        <div className="mb-5">
          <h3 className="text-soft">Haftanın hedefi</h3>
          <p className="font-serif text-xl break-words">{target.text}</p>
          <p className={target.done ? 'text-leaf-ink' : 'text-soft'}>{target.done ? 'Tamam' : 'Açık. Küçültüp gelecek haftaya taşıyabilirsin.'}</p>
        </div>
      )}
      {habits.length > 0 && (
        <ul className="space-y-1">
          {habits.map((h) => (
            <li key={h.id} className="flex justify-between gap-4"><span className="min-w-0 break-words">{h.name}</span><span className="shrink-0 text-soft">{times(h.habit, h.times)}</span></li>
          ))}
        </ul>
      )}
      {missions.length > 0 && (
        <div className="mt-5 first:mt-0">
          <h3 className="text-soft">Karakter görevlerin</h3>
          <ul className="space-y-1 font-serif text-lg">{missions.map((m) => <li key={m.id} className="break-words">{m.text}</li>)}</ul>
        </div>
      )}
      {others.length > 0 && <p className="mt-5 text-soft first:mt-0">{others.map(([name, n]) => `${n} ${name}`).join(', ')}</p>}
      {missions.length + others.length > 0 && <Button kind="quiet" onClick={() => open('badges')}>Rozetlerime bak</Button>}
    </Card>
  )
}
