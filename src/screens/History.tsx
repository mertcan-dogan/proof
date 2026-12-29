import { useCallback, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button, StepButton } from '../components/ui'
import { More } from '../components/Page'
import { Stamp } from '../components/Stamp'
import { getAllEntries } from '../lib/db'
import {
  addMonths, formatDay, formatFullDay, formatMonth, journalDay, monthGrid, monthOf, type DayKey,
} from '../lib/dates'
import { useNav } from '../lib/nav'
import { notesFrom, searchEntries, searchNotes, type Piece } from '../lib/search'
import { useStore } from '../lib/store'
import { stampNumbers } from '../lib/stamps'
import { isBlank, type Entry } from '../lib/types'
import { PastDay } from './PastDay'

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

type Mark = 'yes' | 'partly' | 'no' | 'open' | 'none'

const marks: Record<Mark, string> = {
  yes: 'Evet', partly: 'Kısmen', no: 'Hayır', open: 'Akşamı boş', none: 'Kayıt yok',
}

const markFor = (entry?: Entry): Mark => (entry ? (entry.did ?? 'open') : 'none')

export function History({ startDate, onOpenToday }: { startDate: DayKey; onOpenToday: () => void }) {
  const store = useStore()
  const { open: openPage } = useNav()
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [today, setToday] = useState(() => journalDay())
  const [month, setMonth] = useState(() => monthOf(journalDay()))
  const [query, setQuery] = useState('')
  const [openDay, setOpenDay] = useState<DayKey | null>(null)
  const scrolledTo = useRef(0)
  const searchId = useId()

  const load = useCallback(() => {
    setFailed(false)
    getAllEntries().then(
      (all) => setEntries(all.filter((e) => !isBlank(e) && e.date <= journalDay())),
      () => setFailed(true),
    )
  }, [])

  useEffect(() => {
    load()
    const onReturn = () => {
      if (document.visibilityState === 'visible') setToday(journalDay())
    }
    document.addEventListener('visibilitychange', onReturn)
    return () => document.removeEventListener('visibilitychange', onReturn)
  }, [load])

  // Coming back from a day returns you to the same place in the list.
  useLayoutEffect(() => {
    void window.scrollTo(0, openDay ? 0 : scrolledTo.current)
  }, [openDay])

  const byDay = useMemo(() => new Map(entries?.map((e) => [e.date, e])), [entries])
  const numbers = useMemo(() => stampNumbers(entries ?? []), [entries])
  // Typing stays quick: the results follow a moment behind.
  const wanted = useDeferredValue(query)
  const notes = useMemo(() => notesFrom(store.all), [store.all])
  const results = useMemo(() => searchEntries(entries ?? [], wanted), [entries, wanted])
  const others = useMemo(() => searchNotes(notes, wanted), [notes, wanted])

  if (openDay) {
    return (
      <PastDay
        day={openDay}
        onBack={() => {
          load()
          setOpenDay(null)
        }}
      />
    )
  }

  const open = (day: DayKey) => {
    if (day === today) return onOpenToday()
    scrolledTo.current = window.scrollY
    setOpenDay(day)
  }

  const earliest = [startDate, today, ...byDay.keys()].reduce((a, b) => (a < b ? a : b))
  const searching = wanted.trim() !== ''

  return (
    <div>

      <div>
        <label htmlFor={searchId} className="sr-only">Günlüğünde ara</label>
        <input
          id={searchId}
          type="search"
          value={query}
          placeholder="Günlüğünde ara"
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          className="block min-h-12 w-full appearance-none rounded-xl border border-edge bg-raised px-4 text-lg placeholder:text-soft"
        />
      </div>

      {failed && (
        <div role="alert" className="mt-10 space-y-4">
          <p>Kayıtların açılamadı. Hiçbir şey silinmedi.</p>
          <Button onClick={load}>Tekrar dene</Button>
        </div>
      )}

      {entries && searching && (
        <section aria-label="Arama sonuçları" className="mt-8">
          <p role="status" className="text-soft">
            {results.length + others.length ? [results.length && `${results.length} gün`, others.length && `${others.length} not`].filter(Boolean).join(' ve ') + ' bulundu' : 'Eşleşen bir kayıt yok. Başka bir kelime dene.'}
          </p>
          <ul className="mt-2 divide-y divide-rule">
            {results.map(({ entry, matches }) => (
              <li key={entry.date}>
                <button type="button" onClick={() => open(entry.date)} className="block w-full py-5 text-left">
                  <span className="block font-medium text-pen">
                    {formatFullDay(entry.date)}
                  </span>
                  {matches.map((m) => (
                    <span key={m.label} className="mt-2 block">
                      <span className="block text-soft">{m.label}</span>
                      <Found pieces={m.pieces} />
                    </span>
                  ))}
                </button>
              </li>
            ))}
            <More key={wanted} items={others}>{(n) => (
              <li key={n.id}>
                <button type="button" onClick={() => openPage(n.page, n.target)} className="block w-full py-5 text-left">
                  <span className="block font-medium text-pen">{n.label}</span>
                  <span className="block text-sm text-soft">{formatFullDay(n.date)}</span>
                  <Found pieces={n.pieces} />
                </button>
              </li>
            )}</More>
          </ul>
        </section>
      )}

      {entries && !searching && (
        <section className="mt-6 rounded-2xl bg-raised p-3 shadow-card">
          <div className="flex items-center justify-between">
            <StepButton label="Önceki ay" sign="‹" disabled={month <= monthOf(earliest)} onClick={() => setMonth(addMonths(month, -1))} />
            <h2 aria-live="polite" className="font-serif text-2xl">{formatMonth(month)}</h2>
            <StepButton label="Sonraki ay" sign="›" disabled={month >= monthOf(today)} onClick={() => setMonth(addMonths(month, 1))} />
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((d) => <span key={d} className="pb-1 text-sm text-soft">{d}</span>)}
            {monthGrid(month).map((day, i) => {
              if (!day) return <span key={`blank-${i}`} />
              const mark = markFor(byDay.get(day))
              const number = numbers.get(day)
              return (
                <button
                  key={day}
                  type="button"
                  disabled={day > today}
                  aria-current={day === today ? 'date' : undefined}
                  aria-label={`${formatDay(day)}: ${day > today ? 'henüz gelmedi' : marks[mark]}`}
                  onClick={() => open(day)}
                  className={`flex h-16 flex-col items-center gap-0.5 rounded-lg pt-1 text-sm disabled:text-soft disabled:opacity-60 ${
                    day === today ? 'bg-wash font-bold text-pen' : ''
                  }`}
                >
                  {Number(day.slice(8))}
                  {number !== undefined
                    ? <Stamp number={number} className="size-8" />
                    : mark !== 'none' && <span className="mt-2.5 size-2 rounded-full bg-edge" />}
                </button>
              )
            })}
          </div>

          <p className="mt-3 border-t border-rule px-2 pt-3 pb-1 text-soft">
            Mühür adım attığın, nokta kayıt tuttuğun gündür. Okumak için bir güne dokun.
          </p>
          <div className="px-2"><Button kind="quiet" onClick={() => openPage('year')}>Bir bakışta yılın</Button></div>
        </section>
      )}
    </div>
  )
}

const Found = ({ pieces }: { pieces: Piece[] }) => (
  <span className="block font-serif text-lg break-words whitespace-pre-line">
    {pieces.map((p, i) => (p.hit ? <mark key={i} className="bg-partly text-ink">{p.text}</mark> : p.text))}
  </span>
)
