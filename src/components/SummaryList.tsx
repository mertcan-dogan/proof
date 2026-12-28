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
    <dl className="mt-6 divide-y divide-rule border-y border-rule">
      {rows.map((r) => (
        <div key={r.label} className="flex items-baseline justify-between gap-4 py-4">
          <dt>
            {r.label}
            {r.note && <span className="block text-soft">{r.note}</span>}
          </dt>
          <dd className="shrink-0 font-serif text-xl">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}
