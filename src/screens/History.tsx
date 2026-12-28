import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button, StepButton } from '../components/ui'
import { getAllEntries } from '../lib/db'
import {
  addMonths, formatDay, formatFullDay, formatMonth, journalDay, monthGrid, monthOf, type DayKey,
} from '../lib/dates'
import { searchEntries } from '../lib/search'
import { isBlank, type Entry } from '../lib/types'
import { PastDay } from './PastDay'

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

type Mark = 'yes' | 'partly' | 'no' | 'open' | 'none'

const marks: Record<Mark, { label: string; look: string }> = {
  yes: { label: 'Evet', look: 'bg-pen text-on-pen' },
  partly: { label: 'Kısmen', look: 'bg-partly' },
  no: { label: 'Hayır', look: 'bg-no' },
  open: { label: 'Akşamı boş', look: 'border border-edge' },
  none: { label: 'Kayıt yok', look: '' },
}

const markFor = (entry?: Entry): Mark => (entry ? (entry.did ?? 'open') : 'none')

export function History({ startDate, onOpenToday }: { startDate: DayKey; onOpenToday: () => void }) {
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
      (all) => setEntries(all.filter((e) => !isBlank(e))),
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
  const results = useMemo(() => searchEntries(entries ?? [], query), [entries, query])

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
  const searching = query.trim() !== ''

  return (
    <div>
      <h1 className="font-serif text-4xl">Geçmiş</h1>

      <div className="mt-8">
        <label htmlFor={searchId} className="block font-medium">Günlüğünde ara</label>
        <input
          id={searchId}
          type="search"
          value={query}
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          className="mt-2 block min-h-12 w-full appearance-none rounded-lg border border-edge bg-transparent px-3 text-lg"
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
            {results.length ? `${results.length} gün bulundu` : 'Eşleşen bir kayıt yok. Başka bir kelime dene.'}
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
                      <span className="block font-serif text-lg break-words">
                        {m.pieces.map((p, i) =>
                          p.hit ? <mark key={i} className="bg-partly text-ink">{p.text}</mark> : p.text,
                        )}
                      </span>
                    </span>
                  ))}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {entries && !searching && (
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <StepButton label="Önceki ay" sign="‹" disabled={month <= monthOf(earliest)} onClick={() => setMonth(addMonths(month, -1))} />
            <h2 aria-live="polite" className="font-serif text-2xl">{formatMonth(month)}</h2>
            <StepButton label="Sonraki ay" sign="›" disabled={month >= monthOf(today)} onClick={() => setMonth(addMonths(month, 1))} />
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((d) => <span key={d} className="pb-1 text-sm text-soft">{d}</span>)}
            {monthGrid(month).map((day, i) => {
              if (!day) return <span key={`blank-${i}`} />
              const mark = marks[markFor(byDay.get(day))]
              return (
                <button
                  key={day}
                  type="button"
                  disabled={day > today}
                  aria-current={day === today ? 'date' : undefined}
                  aria-label={`${formatDay(day)}: ${day > today ? 'henüz gelmedi' : mark.label}`}
                  onClick={() => open(day)}
                  className={`h-12 rounded-lg disabled:text-soft disabled:opacity-60 ${mark.look} ${
                    day === today ? 'font-bold underline decoration-2 underline-offset-4' : ''
                  }`}
                >
                  {Number(day.slice(8))}
                </button>
              )
            })}
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-soft">
            {(['yes', 'partly', 'no', 'open'] as const).map((m) => (
              <li key={m} className="flex items-center gap-2">
                <span aria-hidden className={`size-5 rounded ${marks[m].look}`} />
                {marks[m].label}
              </li>
            ))}
            <li>Renksiz günlerde kayıt yok</li>
          </ul>
          <p className="mt-6 text-soft">Okumak ya da düzenlemek için bir güne dokun.</p>
        </section>
      )}
    </div>
  )
}
