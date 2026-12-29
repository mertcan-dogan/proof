import { Stamp } from './Stamp'

/** A rosette holding one of the stamps, or its outline until it is earned. */
export function BadgeArt({ index, won, className = 'size-20' }: { index: number; won: boolean; className?: string }) {
  return (
    <span className={`relative grid place-items-center ${className} ${won ? '' : 'opacity-35 grayscale'}`}>
      <svg viewBox="0 0 64 74" aria-hidden className="absolute inset-0 size-full">
        <path d="M20 44l-6 26 10-5 6 7 4-26zM44 44l6 26-10-5-6 7-4-26z" fill="var(--color-partly)" />
        <circle cx="32" cy="29" r="27" fill="var(--color-sun)" opacity=".9" />
        <circle cx="32" cy="29" r="23" fill="var(--color-raised)" />
      </svg>
      <Stamp number={index * 3 + 1} className="absolute top-[11%] left-1/2 w-[54%] -translate-x-1/2" />
    </span>
  )
}
