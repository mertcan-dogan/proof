import { useBackStep } from '../lib/nav'
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export function Button({
  children, onClick, kind = 'main', type = 'button', disabled, wide,
}: {
  children: ReactNode
  onClick?: () => void
  kind?: 'main' | 'quiet' | 'back' | 'danger'
  type?: 'button' | 'submit'
  disabled?: boolean
  wide?: boolean
}) {
  const look =
    kind === 'main'
      ? 'bg-pen text-on-pen px-6 transition-transform active:scale-[0.97]'
      : kind === 'back' ? 'text-pen px-2 -mx-2 text-lg'
      : kind === 'danger' ? 'text-alert px-2 -mx-2'
      : 'text-pen underline decoration-1 underline-offset-4 px-2 -mx-2'
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-12 min-w-11 rounded-xl py-3 font-medium disabled:opacity-50 ${wide ? 'w-full text-lg' : ''} ${look}`}
    >
      {children}
    </button>
  )
}

/** A line to write on. Grows as you type. */
export function Field({
  label, hint, value, onChange, placeholder, error, lines = 1, singleLine, midSentence,
}: {
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  error?: string
  lines?: number
  singleLine?: boolean
  /** The text continues a sentence, so the keyboard shouldn't capitalise it. */
  midSentence?: boolean
}) {
  const id = useId()
  const box = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => {
      // Under another page it has no size to measure.
      if (el.offsetWidth === 0 && window.ResizeObserver) return
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight + 1}px`
    }
    fit()
    if (!window.ResizeObserver) return
    let width = el.offsetWidth
    const watch = new ResizeObserver(() => {
      if (el.offsetWidth === width) return
      width = el.offsetWidth
      // Changing a size inside this callback makes Safari report an error.
      requestAnimationFrame(fit)
    })
    watch.observe(el)
    return () => watch.disconnect()
  }, [value])

  return (
    <div>
      <label htmlFor={id} className="block font-medium">{label}</label>
      {hint && <p id={`${id}-hint`} className="text-soft">{hint}</p>}
      <textarea
        ref={box}
        id={id}
        // Safari does not count a long example when it measures the box.
        rows={value ? lines : Math.max(lines, (placeholder?.length ?? 0) > (window.innerWidth < 360 ? 20 : 28) ? 2 : 1)}
        value={value}
        placeholder={placeholder}
        autoCapitalize={midSentence ? 'none' : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined}
        onChange={(e) =>
          onChange(singleLine ? e.target.value.replace(/\s*\n\s*/g, ' ') : e.target.value)
        }
        className={`mt-2 block w-full resize-none overflow-hidden rounded-xl border bg-paper px-4 py-3 outline-none focus:border-pen focus:shadow-[0_0_0_1px_var(--color-pen)] font-serif text-xl leading-relaxed placeholder:text-soft placeholder:italic ${
          error ? 'border-alert' : 'border-edge'
        }`}
      />
      {error && <p id={`${id}-error`} className="mt-1 text-alert">{error}</p>}
    </div>
  )
}

/** A row of large buttons where one can be chosen. */
export function Choice<T extends string | number | boolean>({
  label, options, value, onChange, footer, stacked,
}: {
  /** One under the other, for longer answers. */
  stacked?: boolean
  label: string
  options: { value: T; label: ReactNode; name?: string }[]
  value: T | null
  onChange: (value: T) => void
  footer?: ReactNode
}) {
  const id = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-medium">{label}</legend>
      <div className={`flex gap-2 ${stacked ? 'flex-col' : ''}`}>
        {options.map((o) => (
          <label
            key={String(o.value)}
            className="relative flex min-h-13 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-xl border border-edge bg-paper px-1.5 text-center leading-tight max-[359px]:text-[0.9375rem] has-checked:border-pen has-checked:bg-pen has-checked:text-on-pen has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-pen"
          >
            <input
              type="radio"
              name={id}
              aria-label={o.name}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {o.label}
          </label>
        ))}
      </div>
      {footer}
    </fieldset>
  )
}

/** Changes to something already saved wait here until they are saved too. */
export function Undo({ onClick }: { onClick: () => void }) {
  return (
    <p className="text-soft">
      Değişikliklerin henüz kaydedilmedi. <Button kind="quiet" onClick={onClick}>Eski hâline döndür</Button>
    </p>
  )
}

export function Confirm({
  title, children, confirmLabel, cancelLabel, onConfirm, onCancel,
}: {
  title: string
  children: ReactNode
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const id = useId()
  const box = useRef<HTMLDialogElement>(null)
  useBackStep(true, onCancel)
  useEffect(() => {
    const el = box.current
    if (el && !el.open) el.showModal()
  }, [])
  return (
    <dialog
      ref={box}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      className="m-auto w-[calc(100%-3rem)] max-w-sm rounded-xl bg-raised p-6 text-ink backdrop:bg-black/50"
    >
      <h2 id={id} className="font-serif text-2xl">{title}</h2>
      <div className="mt-3">{children}</div>
      <div className="mt-6 flex flex-wrap items-center gap-6">
        <Button onClick={onConfirm}>{confirmLabel}</Button>
        <Button kind="quiet" onClick={onCancel}>{cancelLabel}</Button>
      </div>
    </dialog>
  )
}

/** Short answers that fill the box above them with one tap. */
export function Chips({
  label, options, onPick,
}: { label: string; options: string[]; onPick: (text: string) => void }) {
  if (!options.length) return null
  return (
    <div role="group" aria-label={label} className="mt-3 flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onPick(o)}
          className="min-h-11 max-w-full rounded-2xl bg-wash px-4 py-2 text-left break-words text-pen transition-transform active:scale-95"
        >
          {o}
        </button>
      ))}
    </div>
  )
}

/** The arrows either side of a month or week. */
export function StepButton({
  label, sign, disabled, onClick,
}: { label: string; sign: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-12 rounded-lg font-serif text-3xl leading-none text-pen disabled:opacity-30"
    >
      {sign}
    </button>
  )
}

/** More to write for whoever wants to. How it starts is decided once, so it never shuts while typing. */
export function Fold({ label, open, children }: { label: string; open: boolean; children: ReactNode }) {
  const [start] = useState(open)
  return (
    <details open={start}>
      <summary className="min-h-12 cursor-pointer py-3 font-medium text-pen">{label}</summary>
      <div className="space-y-7 pt-2">{children}</div>
    </details>
  )
}
