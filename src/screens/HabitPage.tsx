import { useState } from 'react'
import { useMark } from '../components/HabitList'
import { BarRow } from '../components/charts'
import { Card, Page } from '../components/Page'
import { Plant } from '../components/Plant'
import { skyAt, useHour } from '../components/Scene'
import { Button, Confirm } from '../components/ui'
import { formatDay, formatMonth, monthOf, weekday } from '../lib/dates'
import { habitStats, stageOf, stages, times, timesDone, untilNext } from '../lib/habits'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

export function HabitPage({ id }: { id?: string }) {
  const store = useStore()
  const { open, back } = useNav()
  const today = useToday()
  const mark = useMark()
  const sky = skyAt(useHour())
  const [asking, setAsking] = useState(false)
  const habit = store.of('habit').find((h) => h.id === id)
  if (!habit) return <Page title="Bu alışkanlık bulunamadı" />

  const checks = store.of('check')
  const { count, days, returns, hint } = habitStats(habit, checks, today)
  const stage = stageOf(count)
  const perMonth = new Map<string, number>()
  for (const c of checks) if (c.habitId === habit.id) perMonth.set(monthOf(c.date), (perMonth.get(monthOf(c.date)) ?? 0) + 1)
  const months = [...perMonth].sort((a, b) => b[0].localeCompare(a[0]))
  const quit = habit.kind === 'quit'

  return (
    <Page title={habit.name} action={<Button kind="quiet" onClick={() => open('habitForm', habit.id)}>Düzenle</Button>}>
      <section className="scene garden rounded-2xl p-5 text-center shadow-card" data-sky={sky}>
        <Plant key={stage} kind={habit.plant} stage={stage} low={stage <= 2} className={`mx-auto animate-grow ${stage <= 2 ? 'h-32 w-40' : 'h-48'}`} />
        <p className="mt-3 font-serif text-3xl">{stages[stage]!.name}</p>
        <p className="text-soft">{count ? timesDone(habit, count) : 'Tohumun hazır, ilk günü bekliyor'}</p>
        {untilNext(habit, count) && <p className="mt-1 text-soft">{untilNext(habit, count)}</p>}
      </section>

      {hint && (
        <Card tone="wash">
          <h2 className="font-serif text-xl">{hint === 'shrink' ? 'Biraz kolaylaştıralım mı?' : 'Büyümeye hazır görünüyor'}</h2>
          <p className="mt-1">
            {hint === 'shrink'
              ? 'Daha küçük bir hâl ya da günün başka bir anı sana daha iyi uyabilir.'
              : 'Küçük hâlini neredeyse her gün yapıyorsun. İstersen çıtayı biraz yükselt.'}
          </p>
          <Button kind="quiet" onClick={() => open('habitForm', habit.id)}>Alışkanlığı ayarla</Button>
        </Card>
      )}

      <Card>
        <h2 className="font-serif text-2xl">Son 28 gün</h2>
        <p className="text-soft">Unuttuğun bir günü işaretlemek için dokun.</p>
        <div className="-mx-2 mt-3 grid grid-cols-7 gap-1">
          {days.slice(0, 7).map(({ day }) => <span key={`n${day}`} aria-hidden className="text-center text-xs text-soft">{['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'][weekday(day)]}</span>)}
          {days.map(({ day, due, done }) => day < habit.date && !done ? <span key={day} aria-hidden className="m-auto size-1 rounded-full bg-edge" /> : (
            <button
              key={day} type="button" aria-pressed={!!done}
              aria-label={`${formatDay(day)}: ${done ? (done === 'tiny' ? 'küçük hâli yapıldı' : quit ? 'uzak duruldu' : 'yapıldı') : 'işaret yok'}`}
              onClick={() => mark(habit, day, done ? null : 'full')}
              className={`grid aspect-square place-items-center rounded-lg text-sm ${
                done === 'full' ? 'bg-leaf-ink text-raised' : done === 'tiny' ? 'bg-wash text-ink ring-2 ring-leaf ring-inset'
                  : due ? 'border border-edge text-soft' : 'text-soft'
              } ${day === today ? 'outline-2 outline-offset-1 outline-pen' : ''}`}
            >
              {Number(day.slice(8))}
            </button>
          ))}
        </div>
      </Card>

      {months.length > 1 && (
        <Card>
          <h2 className="font-serif text-2xl">Aylara göre</h2>
          <div className="mt-4 space-y-4">
            {months.slice(0, 6).map(([month, n]) => <BarRow key={month} label={formatMonth(month)} value={n} max={31} text={times(habit, n)} />)}
          </div>
        </Card>
      )}

      <Card>
        <dl className="space-y-4">
          {([
            [quit ? 'Yerine' : 'Küçük hâli', habit.tiny],
            [quit ? 'Ne zaman geliyor' : 'Ne zaman', habit.anchor],
          ] as const).filter(([, t]) => t).map(([label, t]) => (
            <div key={label}>
              <dt className="text-soft">{label}</dt>
              <dd className="font-serif text-xl break-words">{t}</dd>
            </div>
          ))}
          <div>
            <dt className="text-soft">Ara verip döndüğün</dt>
            <dd className="font-serif text-xl">{returns ? `${returns} kez. Dönmek de bir beceridir.` : 'Henüz gerekmedi'}</dd>
          </div>
        </dl>
      </Card>

      {quit && <Button wide onClick={() => open('hard', 'istek')}>Şu an istek var</Button>}

      <div className="flex flex-wrap gap-x-6">
        <Button kind="quiet" onClick={() => { store.patch(habit, { archived: !habit.archived }); if (!habit.archived) back() }}>
          {habit.archived ? 'Bahçeye geri al' : 'Dinlenmeye al'}
        </Button>
        <Button kind="danger" onClick={() => setAsking(true)}>Sil</Button>
      </div>

      {asking && (
        <Confirm
          title="Bu alışkanlık silinsin mi?" confirmLabel="Alışkanlığı sil" cancelLabel="Vazgeç"
          onConfirm={() => {
            store.remove(habit.id, ...checks.filter((c) => c.habitId === habit.id).map((c) => c.id))
            back()
          }}
          onCancel={() => setAsking(false)}
        >
          “{habit.name}” ve {count} işareti silinir. Bu geri alınamaz. Yalnızca ara vermek istersen “Dinlenmeye al” yeterli.
        </Confirm>
      )}
    </Page>
  )
}
