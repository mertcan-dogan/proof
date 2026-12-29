import { useState } from 'react'
import type { DayKey } from '../lib/dates'
import { useEntry } from '../lib/useEntry'
import type { Did, EntryFields } from '../lib/types'
import { SaveStatus } from './DayFields'
import { Card } from './Page'
import { Button, Field } from './ui'

/** An evening that was missed can be closed the next morning, in two taps. Nothing happens if it isn't. */
export function Yesterday({ day, goalId, onAnswer, onHide }: {
  day: DayKey; goalId: string; onAnswer: (entry: EntryFields) => void; onHide: () => void
}) {
  const { entry, change, status, retry } = useEntry(day, goalId)
  const [open, setOpen] = useState(true)
  if (!entry || !open) return null
  const answer = (did: Did) => {
    change({ did })
    onAnswer({ ...entry, did })
    // On a day without a step there is nothing more to ask.
    if (did === 'no') setOpen(false)
  }
  return (
    <Card>
      <p className="text-soft">Dünün akşamı boş kaldı</p>
      <h2 className="font-serif text-xl leading-snug break-words whitespace-pre-wrap">{entry.action.trim()}</h2>
      {entry.did === null ? (
        <>
          <div role="group" aria-label="Dünkü adımını attın mı?" className="mt-3 grid grid-cols-3 gap-2">
            {([['yes', 'Yaptım'], ['partly', 'Kısmen'], ['no', 'Olmadı']] as const).map(([did, label]) => (
              <button key={did} type="button" onClick={() => answer(did)} className="min-h-12 rounded-xl border border-edge bg-paper px-1 transition-transform active:scale-95">{label}</button>
            ))}
          </div>
          <p className="mt-1 text-center"><button type="button" onClick={onHide} className="min-h-12 px-4 text-soft">Boş kalsın</button></p>
        </>
      ) : (
        <div className="mt-4 animate-rise space-y-4">
          <Field label="Dün bunu şöyle kanıtladım" hint="Tek cümle yeter. Boş da kalabilir." value={entry.proof} onChange={(proof) => { change({ proof }); onAnswer({ ...entry, proof }) }} />
          <Button wide onClick={() => setOpen(false)}>Dünün mührünü bas</Button>
        </div>
      )}
      {(entry.did !== null || status === 'failed') && <SaveStatus status={status} retry={retry} />}
    </Card>
  )
}
