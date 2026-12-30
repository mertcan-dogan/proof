import { useState, type CSSProperties, type ReactNode } from 'react'
import { sealWords } from '../content/seals'
import { formatDay } from '../lib/dates'
import type { Entry } from '../lib/types'

const inks = ['text-stamp-1', 'text-stamp-2', 'text-stamp-3', 'text-stamp-4']

const ring = (count: number, radius: number) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return [32 + Math.cos(a) * radius, 32 + Math.sin(a) * radius] as const
  })

/** One outline for each row of seven. */
const outlines: ReactNode[] = [
  <>{ring(14, 25).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.6" />)}<circle cx="32" cy="32" r="26" /></>,
  <circle cx="32" cy="32" r="30" />,
  <path d="M22 3h20l19 19v20L42 61H22L3 42V22z" strokeWidth="2" stroke="currentColor" strokeLinejoin="round" />,
  <rect x="4" y="4" width="56" height="56" rx="16" />,
]

/** Seven pictures: sun, leaf, wave, tulip, mountain, moon, star. */
const pictures: ReactNode[] = [
  <><circle cx="32" cy="32" r="6.5" fill="currentColor" />{ring(8, 13).map(([x, y], i) => (
    <line key={i} x1={32 + (x - 32) * 0.8} y1={32 + (y - 32) * 0.8} x2={x} y2={y} />
  ))}</>,
  <><path d="M21 43C19 27 29 19 45 20c1 16-8 25-24 23z" fill="currentColor" /><path d="M18 46l17-17" stroke="var(--stamp-ink)" /><path d="M18 46l4-4" /></>,
  <><path d="M17 27c5-6 10-6 15 0s10 6 15 0" /><path d="M17 37c5-6 10-6 15 0s10 6 15 0" /></>,
  <><path d="M23 19c3 1 6 4 9 0 3 4 6 1 9 0 2 9-1 17-9 17s-11-8-9-17z" fill="currentColor" /><path d="M32 36v11M32 46c-5 0-8-3-9-7M32 46c5 0 8-3 9-7" /></>,
  <><path d="M15 43l12-20 7 11 4-6 11 15z" fill="currentColor" /><circle cx="42" cy="21" r="3" fill="currentColor" stroke="none" /></>,
  <path d="M38 18a15 15 0 1 0 8 21 12 12 0 0 1-8-21z" fill="currentColor" />,
  <path d="M32 17l4.6 9.6 10.4 1.4-7.6 7.3 1.9 10.5L32 40.7l-9.3 5.1 1.9-10.5L17 28l10.4-1.4z" fill="currentColor" />,
]

/** The ground each ink makes behind a white seal, light and dark. The widget uses the same ones. */
export const grounds = [
  'linear-gradient(135deg, light-dark(#3d66ae, #2f528f), light-dark(#2c4c86, #1f3663))',
  'linear-gradient(135deg, light-dark(#c04a38, #8f3527), light-dark(#a03224, #692519))',
  'linear-gradient(135deg, light-dark(#35805f, #28614a), light-dark(#246049, #194334))',
  'linear-gradient(135deg, light-dark(#8c4a92, #69376d), light-dark(#6b3471, #47234b))',
]
/** On such a ground everything is written in white, and what was light takes the ink. */
export const onInk = (row: number) => {
  const ink = ['#2c4c86', '#a03224', '#246049', '#6b3471'][row % 4]!
  const white = Object.fromEntries(['ink', 'pen', 'leaf-ink', 'stamp-1', 'stamp-2', 'stamp-3', 'stamp-4'].map((c) => [`--color-${c}`, '#fff']))
  return { background: grounds[row % 4], color: '#fff', ...white, '--color-soft': '#fffffff7', '--color-rule': '#ffffff4d', '--color-edge': '#ffffffb3', '--color-raised': ink, '--color-on-pen': ink } as CSSProperties
}

/** A seal to stand in a larger drawing, on a square of 64. */
export function StampParts({ number }: { number: number }) {
  const row = Math.floor(number / 7) % 4
  return (
    <g className={inks[row]} transform={`rotate(${((number * 37) % 17) - 8} 32 32)`} style={{ ['--stamp-ink' as string]: `var(--color-stamp-${row + 1})` }}>
      <g fill="currentColor">{outlines[row]}</g>
      <circle cx="32" cy="32" r="22.5" fill="none" stroke="var(--color-raised)" strokeWidth="1.2" opacity=".75" />
      <g fill="none" className="text-raised" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">{pictures[number % 7]}</g>
    </g>
  )
}

export function Stamp({ number, className = '' }: { number: number; className?: string }) {
  const row = Math.floor(number / 7) % 4
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={`${inks[row]} ${className}`}
      style={{ rotate: `${((number * 37) % 17) - 8}deg`, ['--stamp-ink' as string]: 'currentColor' }}
    >
      <g fill="currentColor">{outlines[row]}</g>
      <circle cx="32" cy="32" r="22.5" fill="none" stroke="var(--color-raised)" strokeWidth="1.2" opacity=".75" />
      <g
        className="text-raised" fill="none" stroke="currentColor"
        strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"
      >
        {pictures[number % 7]}
      </g>
    </svg>
  )
}

/** The goal's page of stamps. Touch one to read that day's proof. */
export function StampCard({ stamps, earlier = 0 }: { stamps: Entry[]; /** Stamps from goals before this one. */ earlier?: number }) {
  const [openDate, setOpenDate] = useState<string | null>(null)
  const open = stamps.find((e) => e.date === openDate)
  const places = Math.max(28, Math.ceil(stamps.length / 7) * 7)
  return (
    <section className="rounded-2xl bg-raised p-5 shadow-card">
      <h2 className="font-serif text-2xl">
        {stamps.length ? `${stamps.length} mühür topladın` : 'Mühür sayfan'}
      </h2>
      <p className="text-soft">
        {stamps.length ? 'Kanıtını okumak için bir mühre dokun.' : earlier ? `Yeni sayfa, aynı sen. Önceki ${earlier} mührün de seninle.` : 'Adım attığın her gün buraya bir mühür basarsın.'}
      </p>
      <ul className="-mx-2 mt-4 grid grid-cols-7 gap-0.5">
        {Array.from({ length: places }, (_, i) => {
          const e = stamps[i]
          if (!e) return <li key={i} aria-hidden className="grid aspect-square place-items-center"><span className={`size-3/5 rounded-full border border-dashed ${i === stamps.length ? 'border-pen bg-wash' : 'border-edge'}`} /></li>
          return (
            <li key={i}>
              <button
                type="button"
                aria-expanded={openDate === e.date}
                aria-label={`${i + 1}. mühür, ${formatDay(e.date)}`}
                onClick={() => setOpenDate(openDate === e.date ? null : e.date)}
                className={`grid aspect-square w-full place-items-center rounded-lg ${openDate === e.date ? 'bg-wash' : ''}`}
              >
                <Stamp number={i} className="size-[88%]" />
              </button>
            </li>
          )
        })}
      </ul>
      <div aria-live="polite">
        {open && (
          <div className="mt-4 animate-rise rounded-xl bg-wash p-4">
            <p className="text-soft">{formatDay(open.date)}, {sealWords(stamps.indexOf(open)).name}</p>
            <p className="font-serif text-xl break-words whitespace-pre-wrap">
              {open.proof.trim() || open.action.trim() || 'O gün bir adım attın.'}
            </p>
            <p className="mt-2 text-soft italic">{sealWords(stamps.indexOf(open)).line}</p>
          </div>
        )}
      </div>
    </section>
  )
}
