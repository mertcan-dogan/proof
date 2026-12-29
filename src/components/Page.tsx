import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useBackStep, useNav } from '../lib/nav'
import { Button } from './ui'

export function Page({ title, lead, children, action, onBack }: {
  title: string; lead?: ReactNode; children?: ReactNode; action?: ReactNode
  /** For a form that belongs to a page: closes it instead of leaving the page. */
  onBack?: () => void
}) {
  const { back } = useNav()
  useBackStep(!!onBack, () => onBack?.())
  const heading = useRef<HTMLHeadingElement>(null)
  // So a screen reader starts at the new page's name.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  return (
    <div>
      <div className="flex min-h-12 items-center justify-between">
        <Button kind="back" onClick={onBack ?? back}>‹ Geri</Button>
        {action}
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-2 font-serif text-4xl leading-tight break-words outline-none">{title}</h1>
      {lead && <p className="mt-2 text-soft">{lead}</p>}
      <div className="mt-6 space-y-5">{children}</div>
    </div>
  )
}

export function Card({ children, tone = 'raised', rows, className = '' }: {
  children: ReactNode; tone?: 'raised' | 'wash'
  /** Holds only rows, which bring their own space above and below. */
  rows?: boolean
  className?: string
}) {
  return <section className={`rounded-2xl ${rows ? 'px-5 py-1.5' : 'p-5'} ${tone === 'raised' ? 'bg-raised shadow-card' : 'bg-wash'} ${className}`}>{children}</section>
}

/** A row that leads somewhere. */
export function Row({ icon, title, note, onClick, end, words }: { /** The title is something the user wrote. */ words?: boolean; icon?: ReactNode; title: ReactNode; note?: ReactNode; onClick: () => void; end?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-16 w-full items-center gap-4 py-3 text-left">
      {icon && <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-wash text-pen">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className={`block break-words ${words ? 'font-serif text-lg leading-snug' : 'font-medium'}`}>{title}</span>
        {note && <span className="block text-sm break-words text-soft">{note}</span>}
      </span>
      {end ?? <span aria-hidden className="font-serif text-2xl text-soft">›</span>}
    </button>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-edge p-5 text-soft">{children}</p>
}

export interface Step {
  title: string
  note?: ReactNode
  body: ReactNode
  /** False while the answer needed to move on is missing. */
  ready?: boolean
  /** Replaces "Devam", for steps that can be left empty. */
  next?: string
}

/** One question at a time, with the way back always open. */
export function Steps({
  name, steps, doneLabel, onDone, start = 0, onBack, foot,
}: { name: string; steps: Step[]; doneLabel: string; onDone: () => void; start?: number; onBack?: () => void; foot?: ReactNode }) {
  const { back } = useNav()
  const [at, setAt] = useState(start)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const last = steps.length - 1
  const step = steps[at]!

  useEffect(() => {
    if (!moved.current) return
    void window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [at])

  const go = (to: number) => {
    moved.current = true
    setAt(to)
  }

  useBackStep(at > 0 || !!onBack, () => (at ? go(at - 1) : onBack?.()))

  return (
    <div>
      <div className="flex min-h-12 items-center justify-between">
        <Button kind="quiet" onClick={() => (at ? go(at - 1) : (onBack ?? back)())}>‹ Geri</Button>
        <p className="text-soft">{name}</p>
      </div>
      <div
        role="progressbar" aria-label="Sorular" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={at + 1}
        className="mt-2 flex gap-1.5"
      >
        {steps.map((s, i) => <span key={s.title} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= at ? 'bg-pen' : 'bg-rule'}`} />)}
      </div>
      <div key={at} className="mt-8 animate-rise">
        <h1 ref={heading} tabIndex={-1} className="font-serif text-3xl leading-tight outline-none">{step.title}</h1>
        {step.note && <p className="mt-2 text-soft">{step.note}</p>}
        <div className="mt-6 space-y-6">{step.body}</div>
      </div>
      <div className="mt-8">
        <Button wide disabled={step.ready === false} onClick={() => (at === last ? onDone() : go(at + 1))}>
          {at === last ? doneLabel : (step.next ?? 'Devam')}
        </Button>
      </div>
      {foot && <div className="mt-4">{foot}</div>}
    </div>
  )
}

/** 0 to 100, in tens, with a large thumb-friendly track. */
export function Slider({
  label, value, onChange, low, high, min = 0, max = 100, by = 10, unit = '',
}: {
  label: string; value: number | null; onChange: (v: number) => void; low: string; high: string
  min?: number; max?: number; by?: number; unit?: string
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-4">
        <span className="font-medium">{label}</span>
        <span className="font-serif text-3xl text-pen">{value === null ? '–' : `${unit}${value}`}</span>
      </span>
      <input
        type="range" min={min} max={max} step={by} value={value ?? (min + max) / 2}
        aria-valuetext={value === null ? 'Seçilmedi' : `${unit}${value}`}
        onChange={(e) => onChange(Number(e.target.value))}
        // Leaving the thumb in the middle is an answer too.
        onPointerUp={(e) => onChange(Number(e.currentTarget.value))}
        className={`mt-2 h-11 w-full accent-pen ${value === null ? 'opacity-60' : ''}`}
      />
      <span aria-hidden className="flex justify-between text-sm text-soft"><span>{low}</span><span>{high}</span></span>
      {value === null && <span className="mt-1 block text-sm text-soft">Seçmek için dokun ya da kaydır.</span>}
    </label>
  )
}

/** Tappable words where any number can be on. */
export function Picks({ label, options, on, onToggle }: { label: string; options: { id: string; name: string }[]; on: string[]; onToggle: (id: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id} type="button" aria-pressed={on.includes(o.id)} onClick={() => onToggle(o.id)}
          className={`min-h-11 rounded-full px-4 transition-transform active:scale-95 ${on.includes(o.id) ? 'bg-pen text-on-pen' : 'bg-wash text-pen'}`}
        >
          {o.name}
        </button>
      ))}
    </div>
  )
}

export const toggled = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

/** The rows of a long list, a part at a time. Goes inside a list. */
export function More<T>({ items, children, count = 20 }: { items: T[]; children: (item: T) => ReactNode; count?: number }) {
  const [shown, setShown] = useState(count)
  return (
    <>
      {items.slice(0, shown).map(children)}
      {items.length > shown && <li className="py-2"><Button kind="quiet" onClick={() => setShown(shown + count * 2)}>Daha eskileri göster</Button></li>}
    </>
  )
}
