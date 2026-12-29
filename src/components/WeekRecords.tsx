import { addDays, goalEnd, isSunday, journalDay, weekOf, type DayKey } from '../lib/dates'
import { tally } from '../lib/habits'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { averageOf, show } from '../lib/watch'
import { useWatch } from '../lib/useWatch'
import type { Goal } from '../lib/types'
import { targetFor, targetId } from './Target'
import { Card } from './Page'
import { Button } from './ui'

/** What else happened in the week. Only counts things that were done. */
export function WeekRecords({ week, goal }: { week: DayKey; goal: Goal }) {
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
    ['dönüp bakılan karar', store.of('decision').filter((d) => d.lookedOn && weekOf(d.lookedOn) === week).length],
    ['yolculuk durağı', store.of('course').flatMap((c) => c.days).filter(within).length],
    ['günün sorusu cevabı', store.of('answer').filter((a) => a.text.trim() && within(a)).length],
  ] as const
  const target = targetFor(store.of('target'), goal.id, week) ?? store.of('target').find((t) => t.date === week)
  const thisWeek = weekOf(journalDay())
  const now = targetFor(store.of('target'), goal.id, thisWeek)
  const past = week < thisWeek
  // On Sunday it can already move to the week that begins tomorrow.
  const to = addDays(week, 7)
  const aimed = targetFor(store.of('target'), goal.id, to)
  const movable = (to === thisWeek || (week === thisWeek && isSunday(journalDay()))) && !aimed && target?.goalId === goal.id && to < goalEnd(goal.startDate)
  const others = counts.filter(([, n]) => n > 0)
  const { settings, days } = useWatch()
  const numbers = settings.metrics.flatMap((m) => {
    const mean = averageOf(m.id, days.filter(within))
    return mean ? [{ m, ...mean }] : []
  })
  if (!habits.length && !missions.length && !others.length && !target && !numbers.length) return null
  return (
    <Card className="mt-4">
      {target && (
        <div className="mb-5">
          <h3 className="text-soft">Haftanın hedefi</h3>
          <p className="font-serif text-xl break-words">{target.text}</p>
          <p className={target.done ? 'text-leaf-ink' : 'text-soft'}>{target.done ? 'Tamam' : !past ? (aimed?.text === target.text ? 'Gelecek hafta sürecek' : 'Hâlâ açık') : now?.text === target.text ? 'Bu hafta sürüyor' : 'Açık kaldı, sorun değil.'}</p>
          {!target.done && (
            <div className="flex flex-wrap gap-x-6">
              <Button kind="quiet" onClick={() => store.patch(target, { done: true })}>{past ? 'Aslında oldu' : 'Oldu'}</Button>
              {movable && <Button kind="quiet" onClick={() => store.add('target', { goalId: goal.id, text: target.text, done: false }, { id: targetId(goal.id, to), date: to })}>{past ? 'Bu haftaya taşı' : 'Gelecek haftaya taşı'}</Button>}
            </div>
          )}
        </div>
      )}
      {habits.length > 0 && (
        <ul className="space-y-1">
          {habits.map((h) => (
            <li key={h.id} className="flex justify-between gap-4"><span className="min-w-0 break-words">{h.name}</span><span className="shrink-0 text-soft">{tally(h.habit, h.times)}</span></li>
          ))}
        </ul>
      )}
      {missions.length > 0 && (
        <div className="mt-5 first:mt-0">
          <h3 className="text-soft">Karakter görevlerin</h3>
          <ul className="space-y-1 font-serif text-lg">{missions.map((m) => <li key={m.id} className="break-words">{m.note.trim() || m.text}{m.note.trim() && <span className="block font-sans text-sm text-soft">{m.text}</span>}</li>)}</ul>
        </div>
      )}
      {others.length > 0 && <p className="mt-5 text-soft first:mt-0">{others.map(([name, n]) => `${n} ${name}`).join(', ')}</p>}
      {numbers.length > 0 && (
        <div className="mt-5 first:mt-0">
          <h3 className="text-soft">Saatinden, günlük ortalama</h3>
          <ul className="space-y-1">
            {numbers.map(({ m, value, count }) => (
              <li key={m.id} className="flex justify-between gap-4"><span className="min-w-0 break-words">{m.name}</span><span className="shrink-0 text-soft">{show(m, value)}{count < 7 && ` (${count} gün)`}</span></li>
            ))}
          </ul>
        </div>
      )}
      {missions.length + others.length > 0 && <Button kind="quiet" onClick={() => open('badges')}>Rozetlerime bak</Button>}
    </Card>
  )
}
