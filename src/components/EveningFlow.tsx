import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useQuiet } from './Celebrate'
import { isStamped } from '../lib/stamps'
import { sealWords } from '../content/seals'
import type { EntryFields, Goal } from '../lib/types'
import { PlanLine } from './DayFields'
import { Face } from './icons'
import { Moods } from './Moods'
import { Plant } from './Plant'
import { Stamp, onInk } from './Stamp'
import { Button, Choice, Field } from './ui'

const LAST = 3
const CLOSED = 4
/** One gentle page in place of the other questions, for a day without a step. */
const SOFT = 5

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

export type EveningStep = 'first' | 'open' | 'closed'

/** The evening, one question at a time, ending with the day's stamp. */
export function EveningFlow({
  goal, entry, change, just, late, small, stampNumber, onStep, onClosed,
}: {
  goal: Goal
  entry: EntryFields
  change: (changes: Partial<EntryFields>) => void
  /** The step was just ticked: in the daytime only the proof is asked now, in the evening the rest follows. */
  just: 'quick' | 'full' | null
  /** By the clock, whichever half of the day is open. */
  late: boolean
  /** Habits and missions done today. */
  small: number
  /** Which stamp today holds, counted from 0, or -1. */
  stampNumber: number
  /** Told how far the questions are. */
  onStep: (at: EveningStep) => void
  onClosed: () => void
}) {
  const [step, setStep] = useState(just ? 1 : entry.did === null ? 0 : CLOSED)
  const [fixing, setFixing] = useState(false)
  const quick = just === 'quick'
  // Passing the faces by is an answer too, so the closed page doesn't ask again.
  const [offered, setOffered] = useState(false)
  const [pressed, setPressed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(!!just)

  // Before painting, so what belongs under a closed day never flashes up.
  useLayoutEffect(() => onStep(step === CLOSED ? 'closed' : step === 0 ? 'first' : 'open'), [step, onStep])
  useEffect(() => {
    if (!moved.current) return
    void window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [step])

  useQuiet(step !== CLOSED && step > 0)

  const goTo = (next: number) => {
    moved.current = true
    if (next === LAST || next === SOFT) setOffered(true)
    setStep(next)
  }
  const close = () => {
    setPressed(!fixing)
    setFixing(false)
    onClosed()
    goTo(CLOSED)
  }
  const next = () => (fixing || quick || step === LAST || step === SOFT ? close() : goTo(step + 1))
  const fix = (which: number) => {
    setFixing(true)
    goTo(which)
  }

  const title = (text: string) => (
    <h2 ref={heading} tabIndex={-1} className={`font-serif leading-tight outline-none ${step === 1 || step === 2 ? 'text-3xl' : 'text-2xl'}`}>{text}</h2>
  )

  if (step === CLOSED) {
    return (
      <Closed
        goal={goal} entry={entry} change={change} small={small} late={late && !offered} stampNumber={stampNumber} pressed={pressed} heading={heading} onFix={fix}
      />
    )
  }

  return (
    <section className="rounded-2xl bg-raised p-5 shadow-card">
      <div className={`flex items-center justify-between ${step > 0 ? 'min-h-11' : '-mb-1'}`}>
        {step > 0 && !fixing ? <Button kind="back" onClick={() => goTo(step === SOFT ? 0 : step - 1)}>‹ Geri</Button> : <span />}
        {!fixing && !quick && step !== SOFT && <p className="text-soft">{step + 1} / {LAST + 1}</p>}
      </div>

      <div key={step} className={`mt-2 animate-rise ${step === 1 || step === 2 ? 'space-y-6' : 'space-y-4'}`}>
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
                <Answer key={did} note={note} chosen={entry.did === did} onClick={() => { change({ did }); if (fixing) close(); else goTo(did === 'no' ? SOFT : 1) }}>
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
              label={entry.did === 'no' ? 'Bugünden iyi gelen küçük bir şey' : 'Bugün bunu şöyle kanıtladım'}
              hint={entry.did === 'no' ? 'Yoksa boş bırakabilirsin.' : 'Tek cümle yeter.'}
              placeholder={entry.did === 'no' ? 'Erken yattım' : 'Kısa da olsa yaptım'}
              value={entry.proof}
              onChange={(proof) => change({ proof })}
            />
            <Button wide onClick={next}>{fixing ? 'Tamam' : quick ? 'Mührümü bas' : 'Devam'}</Button>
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

        {step === SOFT && (
          <>
            {title('Bugün nasıl hissediyorsun?')}
            <Moods value={entry.mood} onPick={(mood) => change({ mood })} />
            <Field label="Bugünden iyi gelen küçük bir şey" hint="Yoksa boş bırakabilirsin." placeholder="Erken yattım" value={entry.proof} onChange={(proof) => change({ proof })} />
            <div>
              <Choice
                label="Engel ortaya çıktı mı?" value={entry.obstacleShowed} onChange={(obstacleShowed) => change({ obstacleShowed })}
                options={[{ value: true, label: 'Evet' }, { value: false, label: 'Hayır' }]}
              />
              <p className="mt-2 text-sm break-words text-soft">{goal.obstacle}</p>
            </div>
            <Button wide onClick={next}>Günü kapat</Button>
          </>
        )}

        {step === LAST && (
          <>
            {title('Bugün nasıl hissediyorsun?')}
            <Moods value={entry.mood} onPick={(mood) => change({ mood })} />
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
  goal, entry, change, small, late, stampNumber, pressed, heading, onFix,
}: {
  goal: Goal
  entry: EntryFields
  change: (changes: Partial<EntryFields>) => void
  small: number
  late: boolean
  stampNumber: number
  pressed: boolean
  heading: React.RefObject<HTMLHeadingElement | null>
  onFix: (step: number) => void
}) {
  const [all, setAll] = useState(false)
  // Kept while the page is open, so the faces don't vanish at the touch that answers them.
  const [askMood, setAskMood] = useState(false)
  if (late && entry.mood === null && !askMood) setAskMood(true)
  const count = stampNumber + 1
  const rows: [string, ReactNode, number][] = [
    ['Adımımı attım mı', entry.did && did[entry.did], 0],
    [entry.did === 'no' ? 'İyi gelen' : 'Kanıtım', entry.proof.trim(), 1],
    ['Engel', entry.obstacleShowed === null ? '' : !entry.obstacleShowed ? 'Çıkmadı'
      : entry.usedPlan ? 'Çıktı, planımı uyguladım' : 'Çıktı', 2],
    ['Ruh hâlim', entry.mood !== null && <><Face mood={entry.mood} /><span className="sr-only">5 üzerinden {entry.mood}</span></>, LAST],
    ['Notlar', entry.notes.trim(), LAST],
  ]
  return (
    <section className="overflow-hidden rounded-2xl bg-raised px-5 pb-5 text-center shadow-card">
      <div data-sky="night" className={`-mx-5 px-5 ${count > 0 ? 'pt-7 pb-6' : 'scene garden pt-6 pb-5'}`} style={count > 0 ? onInk(Math.floor(stampNumber / 7)) : undefined}>
      {count === 0 && <Plant kind={0} stage={1} low className="mx-auto h-20 w-28" />}
      {count > 0 && (
        <div className="relative mx-auto mt-2 size-36">
          {pressed && <span aria-hidden className="only-moving absolute inset-0 animate-ripple rounded-full border-4 border-pen" />}
          <Stamp number={stampNumber} className={`relative size-full ${pressed ? 'animate-press' : ''}`} />
        </div>
      )}
      <h2 ref={heading} tabIndex={-1} className="mt-4 font-serif text-3xl leading-tight break-words outline-none">
        {count > 0 ? `Bugün ${goal.identity} biriydin.` : 'Bugün de buradaydın.'}
      </h2>
      <p className="mt-2 text-soft">
        {count === 0
          ? `${small ? `Bugün ${small} küçük şey yaptın. ` : ''}Yarın küçük bir adım yeter.`
          : count === 7
            ? 'Bu 7. mührün ve ilk sıran doldu! Sıradaki mührün yeni bir renkte.'
          : count % 28 === 0
            ? `Bu ${count}. mührün ve sayfan doldu!`
          : count % 7 === 0
            ? `Bu ${count}. mührün ve bir sıra daha doldu! Sıradaki mührün yeni bir renkte.`
            : `Bu ${count}. mührün: ${sealWords(stampNumber).name}`}
      </p>
      {count > 0 && <p className="mt-3 font-serif text-xl leading-snug italic">{sealWords(stampNumber).line}</p>}
      {count > 0 && (
        <p className="mt-4 flex justify-center gap-2">
          {Array.from({ length: 7 }, (_, i) => <span key={i} aria-hidden className={`size-2.5 rounded-full ${i <= stampNumber % 7 ? 'bg-pen' : 'bg-rule'}`} />)}
          <span className="sr-only">Bu sırada 7 mühürden {stampNumber % 7 + 1} tanesi dolu.</span>
        </p>
      )}
      </div>

      {askMood && (
        <div className="mt-5">
          <h3 className="mb-3 font-medium">Bugün nasıl hissediyorsun?</h3>
          <Moods value={entry.mood} onPick={(mood) => change({ mood })} />
        </div>
      )}

      <ul className="mt-3 divide-y divide-rule text-left">
        {rows.filter(([, value, step]) => all || (step === 1 && (value || count > 0)) || (step === 2 && !value && count > 0 && late)).map(([label, value, step]) => (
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
      {!all
        ? <Button kind="quiet" onClick={() => setAll(true)}>Günün cevapları</Button>
        : <p className="pt-2 text-sm text-soft">Değiştirmek için bir satıra dokun.</p>}
    </section>
  )
}
