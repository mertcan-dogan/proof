import type { ReactNode } from 'react'

/** Leaf green and one flower colour for each kind of plant. */
const flowers = [
  'var(--color-stamp-2)', 'var(--color-stamp-4)', 'var(--color-stamp-1)', 'var(--color-bloom)',
  'var(--color-sun)', 'light-dark(#c2527c, #f2a3bf)', 'light-dark(#6d63b5, #b3abf0)', 'light-dark(#fbf8ef, #f4f0e4)',
]
/** What each kind is called, for choosing one. */
export const plantNames = ['Kırmızı çiçek', 'Mor çiçek', 'Mavi çiçek', 'Turuncu çiçek', 'Ayçiçeği', 'Lale', 'Lavanta', 'Papatya']

const Leaf = ({ x, y, size = 1, left, kind }: { x: number; y: number; size?: number; left?: boolean; kind: number }) => (
  <path
    d={[
      'M0 0C3 -9 13 -11 19 -8 16 0 8 4 0 0z',
      'M0 0C4 -4 12 -14 20 -14 20 -5 9 2 0 0z',
      'M0 0C6 -6 15 -6 22 -2 15 3 6 4 0 0z',
      'M0 0C1 -8 8 -12 14 -11 16 -5 9 2 0 0z',
    ][kind % 4]}
    transform={`translate(${x} ${y}) scale(${left ? -size : size} ${size})`}
    fill="var(--color-leaf)"
    stroke="var(--color-raised)"
    strokeWidth="1"
  />
)

function Flower({ x, y, r, kind }: { x: number; y: number; r: number; kind: number }) {
  if (kind === 5) {
    return (
      <g transform={`translate(${x} ${y}) scale(${r})`} stroke="var(--color-raised)" strokeWidth={0.8 / r}>
        <path d="M-.55 -1.15C-1.15 -.5 -1.1 .85 0 .95 1.1 .85 1.15 -.5 .55 -1.15L0 -.6z" fill={flowers[5]} />
        <path d="M0 -1.35C-.75 -.6 -.6 .75 0 .95 .6 .75 .75 -.6 0 -1.35z" fill={flowers[5]} />
      </g>
    )
  }
  if (kind === 6) {
    return (
      <g transform={`translate(${x} ${y}) scale(${r})`} fill={flowers[6]} stroke="var(--color-raised)" strokeWidth={0.5 / r}>
        {[0.75, 0.3, -0.15, -0.6, -1.05].flatMap((dy, i) => [-1, 1].map((side) => (
          <ellipse key={`${i}${side}`} cx={side * (0.42 - i * 0.05)} cy={dy} rx={0.36 - i * 0.03} ry="0.26" transform={`rotate(${side * -28} ${side * 0.4} ${dy})`} />
        )))}
        <ellipse cy="-1.4" rx=".2" ry=".3" />
      </g>
    )
  }
  const petals = [5, 6, 8, 4, 13, 5, 5, 11][kind]!
  const thin = kind === 2 || kind === 4 || kind === 7
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: petals }, (_, i) => (
        <ellipse
          key={i} cx="0" cy={-r * 0.85} rx={r * (thin ? (kind === 2 ? 0.34 : 0.27) : 0.56)} ry={r * 0.82}
          transform={`rotate(${(360 / petals) * i})`} fill={flowers[kind]} stroke={kind === 7 ? 'light-dark(#a39a7c, #8d866f)' : 'var(--color-raised)'} strokeWidth={kind === 4 ? 0.5 : 0.8}
        />
      ))}
      <circle r={r * (kind === 4 ? 0.58 : 0.42)} fill={kind === 4 ? 'light-dark(#6b4527, #5a3a22)' : 'var(--color-sun)'} />
    </g>
  )
}

/** Where leaves and flowers sit at each size: [x, y, scale, faces left]. */
const leaves: [number, number, number, boolean?][][] = [
  [],
  [[40, 78, 0.8], [40, 78, 0.8, true]],
  [[40, 80, 0.85], [40, 74, 0.85, true], [40, 64, 0.75], [40, 60, 0.7, true]],
  [[40, 82, 1], [40, 76, 1, true], [40, 66, 0.95], [40, 59, 0.9, true], [40, 50, 0.8], [40, 45, 0.7, true]],
  [[40, 82, 1.1], [40, 76, 1.1, true], [40, 65, 1.05], [40, 58, 1, true], [40, 48, 0.95], [40, 42, 0.9, true], [40, 33, 0.75], [40, 30, 0.7, true]],
  [[40, 82, 1.2], [40, 77, 1.2, true], [40, 67, 1.2], [40, 61, 1.15, true], [40, 52, 1.1], [40, 46, 1.05, true], [40, 37, 0.95], [40, 32, 0.9, true]],
]
const blooms: [number, number, number][][] = [
  [], [], [[40, 53, 0]], [[40, 36, 6]], [[40, 22, 9.5]], [[40, 18, 10.5], [17, 38, 7], [63, 33, 7]],
]
const tops = [90, 77, 55, 38, 24, 18]

/** A habit as a plant. It only ever grows. */
export function Plant({ kind, stage, close, low, className = '' }: {
  kind: number; stage: number
  /** Framed tightly, for small sizes. */
  close?: boolean
  /** Fills its box from the ground up, cutting empty air above small plants. */
  low?: boolean
  className?: string
}) {
  const size = [38, 44, 60, 72, 88, 96][stage]!
  return (
    <svg viewBox={close ? `${40 - size / 2} ${95 - size} ${size} ${size}` : '0 0 80 100'} aria-hidden className={className} preserveAspectRatio={low ? 'xMidYMax slice' : undefined}>
      <PlantParts kind={kind} stage={stage} />
      <path d="M12 92.500h56" stroke="var(--color-edge)" strokeWidth="1.500" strokeLinecap="round" opacity=".6" />
    </svg>
  )
}

/** The plant in its own little heap of soil, to stand in a larger drawing. */
export function PlantParts({ kind, stage }: { kind: number; stage: number }) {
  const parts: ReactNode[] = []
  if (stage > 0) {
    parts.push(<path key="stem" d={`M40 91V${tops[stage]}`} stroke="var(--color-stem)" strokeWidth={1.8 + stage * 0.4} strokeLinecap="round" />)
    if (stage === 5) parts.push(<path key="arms" d="M40 56C30 54 20 50 17 38M40 50c12-2 21-6 23-17" fill="none" stroke="var(--color-stem)" strokeWidth="2.6" strokeLinecap="round" />)
    leaves[stage]!.forEach(([x, y, size, left], i) => parts.push(<Leaf key={`l${i}`} x={x} y={y} size={size} left={left} kind={kind} />))
    blooms[stage]!.forEach(([x, y, r], i) =>
      parts.push(r
        ? <Flower key={`f${i}`} x={x} y={y} r={r} kind={kind} />
        : <ellipse key={`f${i}`} cx={x} cy={y} rx="3.4" ry="5" fill={flowers[kind]} stroke={kind === 7 ? 'light-dark(#a39a7c, #8d866f)' : undefined} strokeWidth=".8" />),
    )
  }
  return (
    <>
      <path d="M20 92c4-7 11-9 20-9s16 2 20 9z" fill="var(--color-soil)" />
      {stage === 0 && <ellipse cx="40" cy="83" rx="4.500" ry="3.200" fill="var(--color-sun)" transform="rotate(-20 40 83)" />}
      <g className="origin-bottom">{parts}</g>
    </>
  )
}
