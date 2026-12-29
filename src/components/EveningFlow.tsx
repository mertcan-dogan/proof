import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useQuiet } from './Celebrate'
import { isStamped } from '../lib/stamps'
import type { EntryFields, Goal } from '../lib/types'
import { PlanLine } from './DayFields'
import { Face } from './icons'
import { Stamp } from './Stamp'
import { Button, Field } from './ui'

const LAST = 3
const CLOSED = 4

/** A large answer that moves on when touched. */
function Answer({
  children, note, chosen, onClick,
}: { children: ReactNode; note?: string; chosen: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={onClick}
      className={`block min-h-14 w-full rounded-xl border px-4 py-3 text-left transition-transform active:scale-[0.98] ${
        chosen ? 'border-pen bg-wash' : 'border-edge bg-paper'
      }`}
    >
      <span className="block text-lg font-medium">{children}</span>
      {note && <span className="block text-soft">{note}</span>}
    </button>
  )
}

/** The evening, one question at a time, ending with the day's stamp. */
export function EveningFlow({
  goal, entry, change, skipFirst, stampNumber, onStep, onClosed,
}: {
  goal: Goal
  entry: EntryFields
  change: (changes: Partial<EntryFields>) => void
  skipFirst: boolean
  /** Which stamp today holds, counted from 0, or -1. */
  stampNumber: number
  /** Told whether questions are still open. */
  onStep: (open: boolean) => void
  onClosed: () => void
}) {
  const [step, setStep] = useState(skipFirst ? 1 : entry.did === null ? 0 : CLOSED)
  const [fixing, setFixing] = useState(false)
  const [pressed, setPressed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  // Before painting, so what belongs under a closed day never flashes up.
  useLayoutEffect(() => onStep(step !== CLOSED), [step, onStep])
  useEffect(() => {
    if (!moved.current) return
    void window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [step])

  useQuiet(step !== CLOSED && step > 0)

  const goTo = (next: number) => {
    moved.current = true
    setStep(next)
  }
  const close = () => {
    setPressed(!fixing)
    setFixing(false)
    onClosed()
    goTo(CLOSED)
  }
  const next = () => (fixing || step === LAST ? close() : goTo(step + 1))
  const fix = (which: number) => {
    setFixing(true)
    goTo(which)
  }

  const title = (text: string) => (
    <h2 ref={heading} tabIndex={-1} className="font-serif text-3xl leading-tight outline-none">{text}</h2>
  )

  if (step === CLOSED) {
    return (
      <Closed
        goal={goal} entry={entry} stampNumber={stampNumber} pressed={pressed} heading={heading} onFix={fix}
      />
    )
  }

  return (
    <section className="rounded-2xl bg-raised p-5 shadow-card">
      <div className="flex min-h-11 items-center justify-between">
        {step > 0 && !fixing ? <Button kind="quiet" onClick={() => goTo(step - 1)}>Geri</Button> : <span />}
        {!fixing && <p className="text-soft">{step + 1} / {LAST + 1}</p>}
      </div>

      <div key={step} className="mt-2 animate-rise space-y-6">
        {step === 0 && (
          <>
            {title('Bugün adımını attın mı?')}
            <p className="font-serif text-xl break-words whitespace-pre-wrap text-soft">
              {entry.action.trim() || 'Bugün bir adım yazmadın, sorun değil. Ne yaptıysan o sayılır.'}
            </p>
            <div className="space-y-3">
              {([
                ['yes', 'Evet', 'Adımımı attım'],
                ['partly', 'Kısmen', 'Bir kısmı da sayılır'],
                ['no', 'Hayır', 'Bugün olmadı, sorun değil'],
              ] as const).map(([did, label, note]) => (
                <Answer key={did} note={note} chosen={entry.did === did} onClick={() => { change({ did }); next() }}>
                  {label}
                </Answer>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            {title(entry.did === 'no' ? 'Yazmak istediğin küçük bir şey var mı?' : 'Kanıtın ne?')}
            <Field
              label={entry.did === 'no' ? 'Bugünden küçük bir şey' : 'Bugün bunu şöyle kanıtladım'}
              hint={entry.did === 'no' ? 'Yoksa boş bırakabilirsin.' : 'Tek cümle yeter.'}
              placeholder={entry.did === 'no' ? 'Erken yattım' : 'Dağınık da olsa bir paragraf yazdım'}
              value={entry.proof}
              onChange={(proof) => change({ proof })}
            />
            <Button wide onClick={next}>{fixing ? 'Tamam' : 'Devam'}</Button>
          </>
        )}

        {step === 2 && (
          <>
            {title('Engel ortaya çıktı mı?')}
            <p className="font-serif text-xl break-words text-soft">{goal.obstacle}</p>
            <div className="grid grid-cols-2 gap-3">
              <Answer chosen={entry.obstacleShowed === true} onClick={() => change({ obstacleShowed: true })}>Evet</Answer>
              <Answer chosen={entry.obstacleShowed === false} onClick={() => { change({ obstacleShowed: false }); next() }}>Hayır</Answer>
            </div>
            {entry.obstacleShowed && (
              <div className="animate-rise space-y-4">
                <h3 className="font-serif text-2xl">Planını uyguladın mı?</h3>
                <p className="font-serif text-xl break-words text-soft"><PlanLine plan={goal.plan} /></p>
                <div className="grid grid-cols-2 gap-3">
                  <Answer chosen={entry.usedPlan === true} onClick={() => { change({ usedPlan: true }); next() }}>Uyguladım</Answer>
                  <Answer chosen={entry.usedPlan === false} onClick={() => { change({ usedPlan: false }); next() }}>Bu sefer değil</Answer>
                </div>
              </div>
            )}
            <p className="text-center"><Button kind="quiet" onClick={next}>{fixing ? 'Tamam' : 'Geç'}</Button></p>
          </>
        )}

        {step === LAST && (
          <>
            {title('Bugün nasıl hissediyorsun?')}
            <div>
              <div role="group" aria-label="Ruh hâlim" className="flex gap-2">
                {[1, 2, 3, 4, 5].map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    aria-label={`5 üzerinden ${mood}`}
                    aria-pressed={entry.mood === mood}
                    onClick={() => change({ mood })}
                    className={`grid min-h-14 flex-1 place-items-center rounded-xl transition-transform active:scale-90 ${
                      entry.mood === mood ? 'scale-105 bg-pen text-on-pen' : 'bg-wash text-pen'
                    }`}
                  >
                    <Face mood={mood} />
                  </button>
                ))}
              </div>
              <p aria-hidden className="mt-2 flex justify-between text-soft"><span>Kötü</span><span>İyi</span></p>
            </div>
            <Field label="Notlar (isteğe bağlı)" value={entry.notes} onChange={(notes) => change({ notes })} />
            <Button wide onClick={next}>{fixing ? 'Tamam' : isStamped(entry) ? 'Mührümü bas' : 'Günü kapat'}</Button>
          </>
        )}
      </div>
    </section>
  )
}

const did = { yes: 'Evet', partly: 'Kısmen', no: 'Hayır' }

function Closed({
  goal, entry, stampNumber, pressed, heading, onFix,
}: {
  goal: Goal
  entry: EntryFields
  stampNumber: number
  pressed: boolean
  heading: React.RefObject<HTMLHeadingElement | null>
  onFix: (step: number) => void
}) {
  const count = stampNumber + 1
  const rows: [string, ReactNode, number][] = [
    ['Adımımı attım mı', entry.did && did[entry.did], 0],
    ['Kanıtım', entry.proof.trim(), 1],
    ['Engel', entry.obstacleShowed === null ? '' : !entry.obstacleShowed ? 'Çıkmadı'
      : entry.usedPlan ? 'Çıktı, planımı uyguladım' : 'Çıktı', 2],
    ['Ruh hâlim', entry.mood !== null && <><Face mood={entry.mood} /><span className="sr-only">5 üzerinden {entry.mood}</span></>, LAST],
    ['Notlar', entry.notes.trim(), LAST],
  ]
  return (
    <section className="rounded-2xl bg-raised p-5 text-center shadow-card">
      {count > 0 && (
        <div className="relative mx-auto mt-2 size-36">
          {pressed && <span aria-hidden className="only-moving absolute inset-0 animate-ripple rounded-full border-4 border-pen" />}
          <Stamp number={stampNumber} className={`relative size-full ${pressed ? 'animate-press' : ''}`} />
        </div>
      )}
      <h2 ref={heading} tabIndex={-1} className="mt-4 font-serif text-3xl leading-tight break-words outline-none">
        {count > 0 ? `Bugün ${goal.identity} biriydin.` : 'Günü olduğu gibi yazdın.'}
      </h2>
      <p className="mt-2 text-soft">
        {count === 0
          ? 'Yarın küçük bir adım yeter.'
          : count % 7 === 0
            ? `Bu ${count}. mührün ve bir sıra daha doldu!`
            : `Bu ${count}. mührün.${entry.proof.trim() ? ' Kanıtı aşağıda.' : ''}`}
      </p>

      <ul className="mt-5 divide-y divide-rule border-t border-rule text-left">
        {rows.map(([label, value, step]) => (
          <li key={label}>
            <button type="button" onClick={() => onFix(step)} className="flex min-h-13 w-full items-center justify-between gap-4 py-3 text-left">
              <span className="shrink-0 text-soft">{label}</span>
              {value
                ? <span className="min-w-0 text-right break-words">{value}</span>
                : <span className="text-pen underline underline-offset-4">Ekle</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-soft">Değiştirmek için bir satıra dokun.</p>
    </section>
  )
}
