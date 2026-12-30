import { useRef, type PointerEvent, type ReactNode } from 'react'

/** A quiet line. Days without a value are simply skipped. */
export function LineChart({ values, min, max, label, start, end, goal, picked = null, onPick }: {
  /** A line to compare with. */ goal?: number | null
  values: (number | null)[]; min: number; max: number; label: string; start: string; end: string
  /** The chosen place in the row, and what to do when a finger chooses one. */ picked?: number | null; onPick?: (i: number) => void
}) {
  const W = 320, H = 110, pad = 8
  const xOf = (i: number) => pad + (values.length === 1 ? 0.5 : i / (values.length - 1)) * (W - pad * 2)
  const points = values.flatMap((v, i) => v === null ? [] : [[
    xOf(i),
    H - pad - ((v - min) / (max - min)) * (H - pad * 2),
    i,
  ] as const])
  const drag = useRef<{ x: number; y: number; on: boolean } | null>(null)
  const dragged = useRef(false)
  const pickAt = (box: DOMRect, clientX: number) => {
    const x = ((clientX - box.left) / box.width) * W
    onPick?.(Math.max(0, Math.min(values.length - 1, Math.round(((x - pad) / (W - pad * 2)) * (values.length - 1)))))
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    const dx = Math.abs(e.clientX - d.x)
    // Only a finger that goes sideways chooses. One that goes up or down is scrolling.
    if (!d.on && dx > 8 && dx > Math.abs(e.clientY - d.y)) { d.on = dragged.current = true; e.currentTarget.setPointerCapture(e.pointerId) }
    if (d.on) pickAt(e.currentTarget.getBoundingClientRect(), e.clientX)
  }
  const drawing = (
      <svg viewBox={`0 0 ${W} ${H}`} role={onPick ? undefined : 'img'} aria-label={onPick ? undefined : label} aria-hidden={onPick ? true : undefined} className="block w-full">
        {[0, 0.5, 1].map((t) => <path key={t} d={`M0 ${pad + t * (H - pad * 2)}H${W}`} stroke="var(--color-rule)" strokeDasharray={t === 1 ? undefined : '3 5'} />)}
        {goal != null && goal >= min && goal <= max && <path d={`M0 ${H - pad - ((goal - min) / (max - min)) * (H - pad * 2)}H${W}`} stroke="var(--color-leaf)" strokeWidth="2" />}
        <polyline points={points.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="var(--color-pen)" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" />
        {picked !== null && <path d={`M${xOf(picked)} 0V${H}`} stroke="var(--color-pen)" strokeWidth="1.500" />}
        {points.map(([x, y, i]) => <circle key={i} cx={x} cy={y} r={i === picked ? 6 : values.length > 40 ? 2 : 3.5} fill="var(--color-pen)" stroke="var(--color-raised)" strokeWidth="1.500" />)}
      </svg>
  )
  return (
    <figure>
      {onPick ? (
        <button
          type="button" aria-label={`${label}. Gün seç`} aria-expanded={picked !== null} className="block w-full touch-pan-y select-none"
          onPointerDown={(e) => { dragged.current = false; drag.current = { x: e.clientX, y: e.clientY, on: false } }}
          onPointerMove={move} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}
          onClick={(e) => {
            if (dragged.current) { dragged.current = false; return }
            // From a keyboard or VoiceOver there is no place: the newest day with a value, then the arrows.
            if (e.detail === 0) onPick(points.at(-1)?.[2] ?? values.length - 1)
            else pickAt(e.currentTarget.getBoundingClientRect(), e.clientX)
          }}
        >
          {drawing}
        </button>
      ) : drawing}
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
