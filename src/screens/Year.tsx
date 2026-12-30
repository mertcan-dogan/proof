import { useMemo, useState, type MouseEvent } from 'react'
import { Unreadable } from '../components/DayFields'
import { DayPeek } from '../components/DayPeek'
import { Card, Page } from '../components/Page'
import { StepButton } from '../components/ui'
import { formatMonth, monthOf, type DayKey } from '../lib/dates'
import { useStore } from '../lib/store'
import { useEntries } from '../lib/useEntries'
import { useToday } from '../lib/useToday'
import { yearOf } from '../lib/year'

const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
const shades = [0.3, 0.55, 0.8, 1]
const number = new Intl.NumberFormat('tr-TR')

/** Every day of a year as one small square, darker the more was done. */
export function YearPage() {
  const store = useStore()
  const today = useToday()
  const { entries, failed, load } = useEntries()
  const [year, setYear] = useState(() => today.slice(0, 4))
  const [chosen, setChosen] = useState<DayKey | null>(null)
  const { days, first, totals, best } = useMemo(() => yearOf(entries ?? [], store.all, year), [entries, store.all, year])
  if (failed) return <Unreadable retry={load} />
  if (!entries) return null
  const step = (by: number) => { setChosen(null); setYear(String(Number(year) + by)) }
  const end = `${year}-12-31` < today ? `${year}-12-31` : today
  /** The square nearest to the finger. Days still to come are not chosen. */
  const pick = (e: MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    if (e.detail === 0) return setChosen(end)
    const month = Math.floor((((e.clientX - box.left) / box.width) * 330 - 16) / 26), row = Math.floor((((e.clientY - box.top) / box.height) * 388 - 16) / 12)
    if (month < 0 || month > 11 || row < 0) return
    const length = new Date(Date.UTC(Number(year), month + 1, 0)).getUTCDate()
    const day = `${year}-${String(month + 1).padStart(2, '0')}-${String(Math.min(row + 1, length)).padStart(2, '0')}`
    if (day <= end) setChosen(day)
  }
  const active = [...days.values()].filter((n) => n > 0).length

  return (
    <Page title="Bir bakışta yılın" lead="Her kare bir gün. O gün ne kadar çok şey yaptıysan rengi o kadar güçlü.">
      <Card>
        <div className="flex items-center justify-between">
          <StepButton label="Önceki yıl" sign="‹" disabled={year <= first} onClick={() => step(-1)} />
          <h2 aria-live="polite" className="font-serif text-2xl">{year}</h2>
          <StepButton label="Sonraki yıl" sign="›" disabled={year >= today.slice(0, 4)} onClick={() => step(1)} />
        </div>
        <button type="button" onClick={pick} aria-expanded={chosen !== null} aria-label={`${year} yılında ${active} gün bir şey yaptın. Gün seç`} className="mt-3 block w-full">
        <svg viewBox="0 0 330 388" aria-hidden className="block w-full">
          {[1, 10, 20, 30].map((d) => <text key={d} x="13" y={25 + (d - 1) * 12} textAnchor="end" fontSize="10" fill="var(--color-soft)">{d}</text>)}
          {MONTHS.map((m, i) => {
            const length = new Date(Date.UTC(Number(year), i + 1, 0)).getUTCDate()
            return (
              <g key={m} transform={`translate(${18 + i * 26} 0)`}>
                <text x="11.500" y="10" textAnchor="middle" fontSize="11" fill="var(--color-soft)">{m}</text>
                {Array.from({ length }, (_, d) => {
                  const day = `${year}-${String(i + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`
                  const n = days.get(day) ?? 0
                  return (
                    <rect
                      key={d} x="0.500" y={17 + d * 12} width="22.500" height="9.500" rx="2.500"
                      fill={n ? 'var(--color-leaf-ink)' : 'none'} fillOpacity={n ? shades[Math.min(3, n - 1)] : undefined}
                      stroke={day === chosen ? 'var(--color-ink)' : day === today ? 'var(--color-pen)' : n ? 'none' : 'var(--color-rule)'} strokeWidth={day === chosen ? 2.6 : day === today ? 1.8 : 0.7}
                    />
                  )
                })}
              </g>
            )
          })}
        </svg>
        </button>
        {chosen
          ? <DayPeek day={chosen} first={`${year}-01-01`} last={end} today={today} entries={entries} onDay={setChosen} onClose={() => setChosen(null)} />
          : <p className="mt-1 text-sm text-soft">Bir kareye dokun, o günü gör.</p>}
      </Card>
      {active > 0 && (
        <Card>
          <p className="font-serif text-2xl leading-snug">{year} yılında {active} gün kendin için bir şey yaptın.</p>
          <dl className="mt-4 divide-y divide-rule">
            {totals.filter(([, n]) => n > 0).map(([label, n]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-2"><dt>{label}</dt><dd className="font-serif text-2xl text-pen">{number.format(n)}</dd></div>
            ))}
          </dl>
          {best && <p className="mt-3 text-soft">En hareketli ayın: {formatMonth(monthOf(`${best}-01`))}</p>}
        </Card>
      )}
    </Page>
  )
}
