import type { ReactNode } from 'react'

/** A quiet line. Days without a value are simply skipped. */
export function LineChart({ values, min, max, label, start, end, goal }: {
  /** A line to compare with. */ goal?: number | null
  values: (number | null)[]; min: number; max: number; label: string; start: string; end: string
}) {
  const W = 320, H = 110, pad = 8
  const points = values.flatMap((v, i) => v === null ? [] : [[
    pad + (values.length === 1 ? 0.5 : i / (values.length - 1)) * (W - pad * 2),
    H - pad - ((v - min) / (max - min)) * (H - pad * 2),
  ] as const])
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="w-full">
        {[0, 0.5, 1].map((t) => <path key={t} d={`M0 ${pad + t * (H - pad * 2)}H${W}`} stroke="var(--color-rule)" strokeDasharray={t === 1 ? undefined : '3 5'} />)}
        {goal != null && goal >= min && goal <= max && <path d={`M0 ${H - pad - ((goal - min) / (max - min)) * (H - pad * 2)}H${W}`} stroke="var(--color-leaf)" strokeWidth="2" />}
        <polyline points={points.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--color-pen)" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />
        {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={values.length > 40 ? 2 : 3.5} fill="var(--color-pen)" stroke="var(--color-raised)" strokeWidth="1.500" />)}
      </svg>
      <figcaption aria-hidden className="flex justify-between text-sm text-soft"><span>{start}</span><span>{end}</span></figcaption>
    </figure>
  )
}

/** How much of something there is, against the most there could be. */
export function Bar({ value, max, colour = 'bg-pen' }: { value: number; max: number; colour?: string }) {
  return (
    <span aria-hidden className="block h-2.5 rounded-full bg-rule">
      <span className={`block h-2.5 rounded-full transition-[width] duration-700 ${colour}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </span>
  )
}

export function BarRow({ label, value, max, text }: { label: ReactNode; value: number; max: number; text: string }) {
  return (
    <div>
      <p className="flex justify-between gap-4"><span className="min-w-0 break-words">{label}</span><span className="shrink-0 text-soft">{text}</span></p>
      <div className="mt-1.5"><Bar value={value} max={max} /></div>
    </div>
  )
}

/** Parts of life as a shape. The dashed one is the time before. */
export function Wheel({ names, now, before }: { names: string[]; now: number[]; before?: number[] }) {
  const at = (i: number, r: number) => {
    const a = (i / names.length) * Math.PI * 2 - Math.PI / 2
    return [160 + Math.cos(a) * r, 150 + Math.sin(a) * r] as const
  }
  const outline = (v: number[]) => v.map((n, i) => at(i, n * 9.5).map((x) => x.toFixed(1)).join(',')).join(' ')
  return (
    <svg viewBox="-32 0 384 300" role="img" aria-label={names.map((n, i) => `${n} ${now[i]}`).join(', ')} className="w-full">
      {[2.5, 5, 7.5, 10].map((n) => <polygon key={n} points={outline(names.map(() => n))} fill="none" stroke="var(--color-rule)" />)}
      {names.map((n, i) => {
        const [x, y] = at(i, 95)
        const [tx, ty] = at(i, 112)
        return (
          <g key={n}>
            <path d={`M160 150L${x} ${y}`} stroke="var(--color-rule)" />
            <text x={tx} y={ty + 4} fontSize="17" fill="var(--color-soft)" textAnchor={Math.abs(tx - 160) < 14 ? 'middle' : tx > 160 ? 'start' : 'end'}>{n}</text>
          </g>
        )
      })}
      {before && <polygon points={outline(before)} fill="none" stroke="var(--color-soft)" strokeWidth="1.500" strokeDasharray="4 4" />}
      <polygon points={outline(now)} fill="var(--color-pen)" fillOpacity=".18" stroke="var(--color-pen)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
