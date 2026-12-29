import type { useEntry } from '../lib/useEntry'
import type { Did, EntryFields } from '../lib/types'
import { SaveStatus } from './DayFields'
import { Card } from './Page'
import { Stamp } from './Stamp'
import { Button, Field } from './ui'

/** An evening that was missed can be closed the next morning, in two taps. Nothing happens if it isn't. */
export function Yesterday({ entry, change, status, retry, open, setOpen, number, onAnswer, onHide }: {
  /** Which seal it is, once it has one. */ number: number | undefined;
  /** False once it has been answered. */ open: boolean; setOpen: (open: boolean) => void
  onAnswer: (entry: EntryFields) => void; onHide: () => void
} & Pick<ReturnType<typeof useEntry>, 'entry' | 'change' | 'status' | 'retry'>) {
  if (!entry) return null
  if (!open && status !== 'failed') {
    return (
      <Card rows className="flex animate-rise items-center gap-4">
        {number !== undefined && <Stamp number={number} className="size-11 shrink-0 animate-press" />}
        <p className="min-w-0 flex-1 py-3">{number !== undefined ? 'Dünün mührü tamam.' : 'Dün kapandı, bugün yeni bir gün.'}</p>
        <Button kind="quiet" onClick={() => setOpen(true)}>Değiştir</Button>
      </Card>
    )
  }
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
      {entry.did === null || entry.did === 'no' ? (
        <>
          <div role="group" aria-label="Dünkü adımını attın mı?" className="mt-3 grid grid-cols-3 gap-2">
            {([['yes', 'Yaptım'], ['partly', 'Kısmen'], ['no', 'Olmadı']] as const).map(([did, label]) => (
              <button key={did} type="button" onClick={() => answer(did)} aria-pressed={entry.did === did} className={`min-h-12 rounded-xl border px-1 transition-transform active:scale-95 ${entry.did === did ? 'border-pen bg-wash' : 'border-edge bg-paper'}`}>{label}</button>
            ))}
          </div>
          {entry.did === null && <p className="mt-1 text-center"><button type="button" onClick={onHide} className="min-h-12 px-4 text-soft">Boş kalsın</button></p>}
        </>
      ) : (
        <div className="mt-4 animate-rise space-y-4">
          <Field label="Dün bunu şöyle kanıtladım" hint="Tek cümle yeter. Boş da kalabilir." value={entry.proof} onChange={(proof) => { change({ proof }); onAnswer({ ...entry, proof }) }} />
          <Button wide onClick={() => setOpen(false)}>Dünün mührünü bas</Button>
          <p className="text-center"><Button kind="quiet" onClick={() => answer('no')}>Aslında olmadı</Button></p>
        </div>
      )}
      {(entry.did !== null || status === 'failed') && <SaveStatus status={status} retry={retry} />}
    </Card>
  )
}
