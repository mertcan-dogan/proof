import { useEffect, useState } from 'react'
import { BadgeArt } from '../components/BadgeArt'
import { useCelebrate } from '../components/Celebrate'
import { Bar, LineChart } from '../components/charts'
import { DayPeek } from '../components/DayPeek'
import { Unreadable } from '../components/DayFields'
import { Card, Empty, Page } from '../components/Page'
import { activeDays, badgesFor, earned, isEarned } from '../lib/badges'
import { addDays, daysBetween, formatDay, type DayKey } from '../lib/dates'
import { insightsFor, moodDays } from '../lib/insights'
import { useSettledTimer } from '../lib/focusTimer'
import { useSeen } from '../lib/seen'
import { useStore } from '../lib/store'
import type { Goal } from '../lib/types'
import { useEntries } from '../lib/useEntries'
import { useToday } from '../lib/useToday'

export function BadgesPage({ goals }: { goals: Goal[] }) {
  const store = useStore()
  const { badges } = useSeen()
  const { entries, failed, load } = useEntries()
  if (failed) return <Unreadable retry={load} />
  if (!entries) return null
  const all = badgesFor(goals, entries, store.all)
  const won = earned(all, badges).length
  // What was won first, then what is nearest.
  const order = all.map((b, i) => ({ b, i, has: isEarned(b, badges) })).sort((x, y) => Number(y.has) - Number(x.has) || (x.has ? 0 : y.b.have / y.b.need - x.b.have / x.b.need))
  return (
    <Page title="Rozetler" lead="Hiçbiri için günleri art arda tamamlaman gerekmez. Ara vermek rozetlerini eksiltmez.">
      <p className="font-serif text-2xl">{won} / {all.length} rozet</p>
      <ul className="grid grid-cols-2 gap-3">
        {order.map(({ b, i, has }) => {
          return (
            <li key={b.id} className="flex flex-col items-center rounded-2xl bg-raised p-4 text-center shadow-card">
              <BadgeArt index={i} won={has} />
              <span className="mt-3 font-serif text-lg leading-tight">{b.name}</span>
              <span className="mt-1 text-sm text-soft">{has ? b.about : b.todo}</span>
              {!has && b.need > 1 && (
                <span className="mt-auto w-full pt-3">
                  <Bar value={b.have} max={b.need} />
                  <span className="mt-1 block text-sm text-soft">{b.have} / {b.need}</span>
                </span>
              )}
              {!has && b.need === 1 && <span className="sr-only">Henüz kazanılmadı</span>}
            </li>
          )
        })}
      </ul>
    </Page>
  )
}

/** On every page: announces newly earned badges once, and finishes a focus timer that ran out. */
export function Watcher({ goals }: { goals: Goal[] }) {
  const store = useStore()
  const { entries } = useEntries()
  const { badges, setBadges } = useSeen()
  const celebrate = useCelebrate()
  useSettledTimer()
  useEffect(() => {
    if (!entries) return
    // Waits a moment so the badge follows the thing that earned it, and so
    // nothing is counted while someone is still typing.
    const t = setTimeout(() => {
      const all = badgesFor(goals, entries, store.all)
      const fresh = earned(all).filter((b) => !badges?.includes(b.id))
      if (!fresh.length) return
      setBadges([...(badges ?? []), ...fresh.map((b) => b.id)])
      // The seal's own page has just said this.
      const news = fresh.filter((b) => !/^muhur-(1|7|28)$/.test(b.id) || fresh.length > 2)
      const first = news[0]
      if (!first) return
      celebrate({
        art: <BadgeArt index={all.indexOf(first)} won className="size-16" />,
        title: news.length === 1 ? `Rozet: ${first.name}` : `${news.length} rozet kazandın`,
        text: news.length === 1 ? first.about : `${news.slice(0, 3).map((b) => b.name).join(', ')}${news.length > 3 ? ` ve ${news.length - 3} tane daha` : ''}`,
      })
    }, 900)
    return () => clearTimeout(t)
  }, [entries, store.all, goals, badges, setBadges, celebrate])
  return null
}

export function InsightsPage() {
  const store = useStore()
  const today = useToday()
  const { entries, failed, load } = useEntries()
  const [picked, setPicked] = useState<DayKey | null>(null)
  if (failed) return <Unreadable retry={load} />
  if (!entries) return null
  const day = picked && picked >= addDays(today, -27) ? picked : null
  const found = insightsFor(entries, store.all)
  const moods = moodDays(entries, today, 28)
  const noted = moods.filter((m) => m !== null).length
  const days = activeDays(entries, store.all)
  // Days before the notebook was opened are not empty days.
  const begun = [...days].sort()[0] ?? today
  return (
    <Page title="İpuçları" lead="Kayıtlarında birlikte görülen şeyler. Biri diğerine neden oluyor anlamına gelmez, yalnızca denemeye değer ipuçlarıdır.">
      <Card>
        <h2 className="font-serif text-2xl">Son 28 gün</h2>
        <ul aria-hidden className="mt-3 grid grid-cols-14 gap-1.5">
          {Array.from({ length: 28 }, (_, i) => addDays(today, i - 27)).map((d) => (
            <li key={d} className={`aspect-square rounded-md ${days.has(d) ? 'bg-leaf' : d < begun ? 'border border-dashed border-edge' : 'bg-rule'}`} />
          ))}
        </ul>
        <p className="mt-3 text-soft">{moods.map((_, i) => addDays(today, i - 27)).filter((d) => days.has(d)).length} günde kendin için bir şey yaptın.</p>
      </Card>
      {noted >= 2 && (
        <Card>
          <h2 className="font-serif text-2xl">Ruh hâlin</h2>
          <div className="mt-3"><LineChart values={moods} min={1} max={5} label={`Son 28 günde ${noted} günün ruh hâli`} start={formatDay(addDays(today, -27))} end="Bugün"
            picked={day ? 27 - daysBetween(day, today) : null} onPick={(i) => setPicked(addDays(today, i - 27))} /></div>
          {day
            ? <DayPeek day={day} first={addDays(today, -27)} last={today} today={today} entries={entries} onDay={setPicked} onClose={() => setPicked(null)} />
            : <p className="mt-1 text-sm text-soft">Bir güne dokun, o günü gör.</p>}
        </Card>
      )}
      {found.map((i) => (
        <Card key={i.id}>
          <h2 className="font-serif text-2xl leading-tight break-words">{i.title}</h2>
          <p className="mt-2">{i.text}</p>
        </Card>
      ))}
      {found.length === 0 && <Empty>{noted ? `Son 28 günde ${noted} günün ruh hâlini yazdın. ` : ''}İpuçları günleri karşılaştırarak çıkar, genellikle iki üç haftalık kayıt ister. Akşamları ruh hâlini seçmen yeterli.</Empty>}
    </Page>
  )
}
