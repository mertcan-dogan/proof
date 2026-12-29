const stopAt = (i: number, count: number) => [20 + (i * 280) / (count - 1), 46 - Math.sin(i * 1.15 + 0.4) * 20] as const

/** The road of a journey: what has been walked is inked, what lies ahead is only sketched. */
export function Trail({ done, count }: { done: number; count: number }) {
  const stops = Array.from({ length: count }, (_, i) => stopAt(i, count))
  const road = (from: number, to: number) => stops.slice(from, to + 1).map(([x, y], i, all) => {
    if (!i) return `M${x} ${y}`
    const [px, py] = all[i - 1]!, half = (px + x) / 2
    return `C${half} ${py} ${half} ${y} ${x} ${y}`
  }).join('')
  const here = Math.min(done, count - 1)
  const r = Math.min(13, (280 / (count - 1)) * 0.37)
  return (
    <svg viewBox="0 0 320 92" aria-hidden className="block w-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={road(here, count - 1)} stroke="var(--color-edge)" strokeWidth="2" strokeDasharray="1 7" />
      {done > 0 && <path d={road(0, here)} stroke="var(--color-pen)" strokeWidth="3" />}
      {stops.map(([x, y], i) => {
        const walked = i < done
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {i === done && <circle r={r + 4} fill="var(--color-wash)" />}
            <circle r={r} fill={walked ? 'var(--color-pen)' : 'var(--color-raised)'} stroke={walked || i === done ? 'var(--color-pen)' : 'var(--color-edge)'} strokeWidth="2" />
            {walked
              ? <path d="M-5 .5l3.500 3.500 6.500-7.500" transform={`scale(${r / 13})`} stroke="var(--color-on-pen)" strokeWidth="2.500" />
              : <text y="5" textAnchor="middle" fontSize={r + 1} className="font-serif" fill={i === done ? 'var(--color-pen)' : 'var(--color-soft)'}>{i + 1}</text>}
          </g>
        )
      })}
    </svg>
  )
}
