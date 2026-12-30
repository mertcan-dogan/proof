import { useId, type ReactNode } from 'react'

/** A choice made by looking: each answer is a small picture with its name. */
export function Pick<T extends string>({ label, value, onChange, options, across = 5 }: { /** How many side by side. */ across?: 2 | 5; label: string; value: T; onChange: (v: T) => void; options: { value: T; name: string; picture: ReactNode }[] }) {
  const id = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-medium">{label}</legend>
      <div className={`grid ${across === 2 ? 'grid-cols-2 gap-4' : 'grid-cols-5 gap-2'}`}>
        {options.map((o) => (
          <label key={o.value} className="group relative min-w-0 cursor-pointer text-center text-sm">
            <input type="radio" name={id} checked={value === o.value} onChange={() => onChange(o.value)} className="absolute inset-0 cursor-pointer opacity-0" />
            <span className="block overflow-hidden rounded-xl border border-edge group-has-checked:border-pen group-has-checked:ring-2 group-has-checked:ring-pen group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-4 group-has-focus-visible:outline-pen">{o.picture}</span>
            <span className="mt-1.5 block group-has-checked:font-medium group-has-checked:text-pen">{o.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
