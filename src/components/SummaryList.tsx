import type { Summary } from '../lib/weekly'

const oneDecimal = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })

export function SummaryList({ summary: s }: { summary: Summary }) {
  const rows = [
    {
      label: 'Adım attığım günler',
      value: `${s.yes + s.partly} gün`,
      note: s.partly ? `${s.yes} evet, ${s.partly} kısmen` : undefined,
    },
    {
      label: 'Ortalama ruh halim',
      value: s.mood === null ? 'Kayıt yok' : `${oneDecimal.format(s.mood)} / 5`,
      note: s.mood === null ? undefined : `${s.moodDays} günün ortalaması`,
    },
    { label: 'Engelin ortaya çıktığı günler', value: `${s.obstacleDays} gün` },
    { label: 'Planımı uyguladığım günler', value: `${s.planDays} gün` },
  ]
  return (
    <dl className="mt-6 grid grid-cols-2 gap-3">
      {rows.map((r) => (
        <div key={r.label} className="flex flex-col-reverse justify-end rounded-2xl bg-raised p-4 shadow-card">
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
