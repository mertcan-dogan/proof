import { useState } from 'react'
import { useMark } from '../components/HabitList'
import { Card, Page } from '../components/Page'
import { Plant } from '../components/Plant'
import { Button, Confirm } from '../components/ui'
import { formatDay } from '../lib/dates'
import { habitStats, stageOf, stages, timesDone, untilNext } from '../lib/habits'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

export function HabitPage({ id }: { id?: string }) {
  const store = useStore()
  const { open, back } = useNav()
  const today = useToday()
  const mark = useMark()
  const [asking, setAsking] = useState(false)
  const habit = store.of('habit').find((h) => h.id === id)
  if (!habit) return <Page title="Bu alışkanlık bulunamadı" />

  const checks = store.of('check')
  const { count, days, returns, hint } = habitStats(habit, checks, today)
  const stage = stageOf(count)
  const quit = habit.kind === 'quit'

  return (
    <Page title={habit.name} action={<Button kind="quiet" onClick={() => open('habitForm', habit.id)}>Düzenle</Button>}>
      <Card className="text-center">
        <Plant key={stage} kind={habit.plant} stage={stage} className="mx-auto h-48 animate-grow" />
        <p className="mt-3 font-serif text-3xl">{stages[stage]!.name}</p>
        <p className="text-soft">{timesDone(habit, count)}</p>
        {untilNext(habit, count) && <p className="mt-1 text-soft">{untilNext(habit, count)}</p>}
      </Card>

      {hint && (
        <Card tone="wash">
          <h2 className="font-serif text-xl">{hint === 'shrink' ? 'Biraz küçültelim mi?' : 'Büyümeye hazır görünüyor'}</h2>
          <p className="mt-1">
            {hint === 'shrink'
              ? 'Bu alışkanlık son günlerde pek yer bulamadı. Bu, tembellik değil bir ipucu: hâli büyük ya da yeri yanlış olabilir.'
              : 'Küçük hâlini neredeyse her gün yapıyorsun. İstersen çıtayı biraz yükselt.'}
          </p>
          <Button kind="quiet" onClick={() => open('habitForm', habit.id)}>Alışkanlığı ayarla</Button>
        </Card>
      )}

      <Card>
        <h2 className="font-serif text-2xl">Son 28 gün</h2>
        <p className="text-soft">Unuttuğun bir günü işaretlemek için dokun.</p>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {days.map(({ day, due, done }) => (
            <button
              key={day} type="button" aria-pressed={!!done} disabled={day < habit.date && !done}
              aria-label={`${formatDay(day)}: ${done ? (done === 'tiny' ? 'küçük hâli yapıldı' : quit ? 'uzak duruldu' : 'yapıldı') : 'işaret yok'}`}
              onClick={() => mark(habit, day, done ? null : 'full')}
              className={`grid aspect-square place-items-center rounded-lg text-sm ${
                done === 'full' ? 'bg-leaf text-raised' : done === 'tiny' ? 'bg-wash text-ink ring-2 ring-leaf ring-inset'
                  : due ? 'border border-edge text-soft' : 'text-soft opacity-60'
              } ${day === today ? 'outline-2 outline-offset-1 outline-pen' : ''}`}
            >
              {Number(day.slice(8))}
            </button>
          ))}
        </div>
      </Card>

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
        <Button kind="quiet" onClick={() => setAsking(true)}>Sil</Button>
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
