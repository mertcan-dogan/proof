import { useEffect, useState } from 'react'
import { inOrder, stageOf } from '../lib/habits'
import { DAY_STARTS_AT, EVENING_STARTS_AT, hourOf } from '../lib/dates'
import { useStore } from '../lib/store'
import { PlantParts } from './Plant'

type Sky = 'dawn' | 'day' | 'dusk' | 'night'
export const skyAt = (hour: number): Sky => (hour < DAY_STARTS_AT || hour >= 20 ? 'night' : hour < 8 ? 'dawn' : hour < EVENING_STARTS_AT ? 'day' : 'dusk')

/** The hour in the journal's own time, looked at again now and then. */
export function useHour() {
  const [hour, setHour] = useState(() => hourOf())
  useEffect(() => {
    const look = () => setHour(hourOf())
    const tick = setInterval(look, 60_000)
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(tick); document.removeEventListener('visibilitychange', look) }
  }, [])
  return hour
}

/** Scattered, but always in the same place for the same seal, and never behind the date. */
const starAt = (i: number) => {
  const x = 12 + ((i * 137) % 366)
  return [x, x < 235 ? 97 + ((i * 53) % 13) : 70 + ((i * 53) % 34)] as const
}

/** The view from the notebook: the sky of the hour, the garden, and a star for every seal. */
export function Scene({ stars }: { stars: number }) {
  const hour = useHour()
  const sky = skyAt(hour)
  const store = useStore()
  const habits = inOrder(store.of('habit').filter((h) => !h.archived)).slice(0, 6)
  const checks = store.of('check')
  const late = sky === 'dusk' || sky === 'night'
  // The sun crosses from six to five, the moon from five to three.
  const along = late ? ((hour < DAY_STARTS_AT ? hour + 24 : hour) - EVENING_STARTS_AT) / 10 : Math.min(1, Math.max(0, (hour - 5) / 12))
  const x = 236 + along * 116
  const y = 100 - Math.sin((0.12 + along * 0.76) * Math.PI) * 16
  return (
    <svg
      viewBox="0 0 390 168" preserveAspectRatio="xMidYMax slice" aria-hidden data-sky={sky}
      className="scene pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-42 w-full"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-paper)" />
          <stop offset=".45" stopColor="var(--sky)" />
          <stop offset=".85" stopColor="var(--glow)" />
        </linearGradient>
      </defs>
      <rect width="390" height="150" fill="url(#sky)" />
      {late && Array.from({ length: Math.min(stars, 28) }, (_, i) => {
        const [at, sy] = starAt(i)
        // A star the moon is passing steps aside.
        const near = Math.abs(at - x + 2) < 19 && Math.abs(sy - y) < 19
        const sx = near ? at + (at > 340 ? -40 : 40) : at
        return <path key={i} d="M0-4 1-1 4 0 1 1 0 4-1 1-4 0-1-1z" transform={`translate(${sx} ${sy}) scale(${0.7 + (i % 3) * 0.22})`} fill="var(--color-sun)" />
      })}
      {late
        ? <path d="M4-11a11 11 0 1 0 6 15A9 9 0 0 1 4-11z" transform={`translate(${x} ${y})`} fill="var(--color-sun)" />
        : <><circle cx={x} cy={y} r="22" fill="var(--color-sun)" opacity=".2" /><circle cx={x} cy={y} r="13" fill="var(--color-sun)" /></>}
      <path d="M0 122C50 98 96 104 146 118s92-22 146-20 70 16 98 12V161H0z" fill="var(--hill-far)" />
      <path d="M0 136c60-16 120-14 190-6s130-8 200 2V161H0z" fill="var(--hill-near)" />
      {habits.map((h, i) => {
        const at = 195 + (i - (habits.length - 1) / 2) * Math.min(58, 300 / habits.length)
        const stage = stageOf(checks.filter((c) => c.habitId === h.id).length)
        // Its foot is a little above the front edge of the hill.
        return <g key={h.id} transform={`translate(${at - 40 * 0.56} ${142 - 91 * 0.56 + (i % 2) * 3}) scale(.56)`}><PlantParts kind={h.plant} stage={stage} /></g>
      })}
      {/* The page itself begins where the hill ends. */}
      <path d="M0 158c70-12 130-4 200-6s130-6 190 4V172H0z" fill="var(--color-paper)" />
    </svg>
  )
}
