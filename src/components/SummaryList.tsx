import type { Summary } from '../lib/weekly'

const oneDecimal = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })

/** Counts what happened. Nothing is said about what didn't. */
export function SummaryList({ summary: s, other }: { summary: Summary; /** Something else was done in these days. */ other?: boolean }) {
  const rows = [
    s.yes + s.partly > 0 && {
      label: 'Adım attığım günler',
      value: `${s.yes + s.partly} gün`,
      note: s.partly ? `${s.yes} evet, ${s.partly} kısmen` : undefined,
    },
    s.mood !== null && {
      label: 'Ortalama ruh hâlim',
      value: `${oneDecimal.format(s.mood)} / 5`,
      note: `${s.moodDays} günün ortalaması`,
    },
    s.obstacleDays > 0 && { label: 'Engelin ortaya çıktığı günler', value: `${s.obstacleDays} gün` },
    s.planDays > 0 && { label: 'Planımı uyguladığım günler', value: `${s.planDays} gün` },
  ].filter((r) => !!r)
  if (!rows.length && other) return null
  if (!rows.length) return <p className="mt-6 text-soft">Bu günlerde yazılmış bir şey yok. Kaldığın yerden devam edebilirsin.</p>
  return (
    <dl className="mt-6 grid grid-cols-2 gap-3">
      {rows.map((r) => (
        <div key={r.label} className="flex flex-col-reverse justify-end last:odd:col-span-2 rounded-2xl bg-raised p-4 shadow-card">
          <dt className="mt-1 leading-snug">
            {r.label}
            {r.note && <span className="mt-1 block text-sm text-soft">{r.note}</span>}
          </dt>
          <dd className="font-serif text-3xl">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}
