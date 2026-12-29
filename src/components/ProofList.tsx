import { useState } from 'react'
import { formatFullDay } from '../lib/dates'
import type { Proof } from '../lib/proofs'
import { Star } from './icons'
import { Stamp } from './Stamp'
import { TraitIcon } from './TraitIcon'
import { Button } from './ui'

const PAGE = 12

export function ProofList({ proofs, stamps }: { proofs: Proof[]; stamps: Map<string, number> }) {
  const [shown, setShown] = useState(PAGE)
  return (
    <>
      <ol className="divide-y divide-rule">
        {proofs.slice(0, shown).map((p) => {
          const stamp = p.from === null ? stamps.get(p.date) : undefined
          return (
            <li key={p.id} className="flex items-start gap-4 py-5">
              {stamp !== undefined
                ? <Stamp number={stamp} className="size-11 shrink-0" />
                : <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-wash text-pen">{p.trait ? <TraitIcon id={p.trait} /> : <Star />}</span>}
              <div className="min-w-0">
                <p className="text-sm break-words text-soft">{formatFullDay(p.date)}{p.from && `, ${p.from}`}</p>
                {p.own && p.own !== p.text && <p className="mt-0.5 break-words text-soft">{p.text.slice(0, -p.own.length).trim()}</p>}
                <p className="font-serif text-xl break-words whitespace-pre-wrap">{p.own || p.text}</p>
              </div>
            </li>
          )
        })}
      </ol>
      {proofs.length > shown && <Button kind="quiet" onClick={() => setShown((n) => n + PAGE * 2)}>Daha eskileri göster</Button>}
    </>
  )
}
