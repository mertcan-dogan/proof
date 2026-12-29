import { useBackStep } from '../lib/nav'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Plant } from '../components/Plant'
import { Button, Chips, Confirm, Field } from '../components/ui'
import {
  createGoal, getEntry, getFinalReview, getSetupDraft, requestPersistentStorage, saveEntry, saveSetupDraft, updateGoal,
} from '../lib/db'
import { addDays, formatDay, goalEnd, isDayKey, journalDay, type DayKey } from '../lib/dates'
import { useStore } from '../lib/store'
import { tidyPlan, trimEnd } from '../lib/tidy'
import type { Goal, GoalFields } from '../lib/types'
import { clearDraft, readDraft, useDraft } from '../lib/useDraft'

type Errors = Partial<Record<'identity' | 'wish' | 'outcome' | 'obstacle' | 'ifText' | 'thenText' | 'startDate', string>>

/** People often repeat the words already printed around the blank. */
function tidy(f: GoalFields): GoalFields {
  return {
    ...f,
    identity: trimEnd(f.identity).replace(/^(ben\s+)?her gün\s+/i, '').replace(/\s+biriyim$/i, ''),
    wish: f.wish.trim(),
    outcome: f.outcome.trim(),
    obstacle: f.obstacle.trim(),
    plan: tidyPlan(f.plan),
  }
}

function check(f: GoalFields, earliest: DayKey | null): Errors {
  const e: Errors = {}
  if (!f.identity) e.identity = 'Cümleyi tamamla, örneğin “yazan”.'
  if (!f.wish) e.wish = 'Bu 4 haftada istediğin tek şeyi yaz.'
  if (!f.outcome) e.outcome = 'Bunun getireceği en güzel şeyi yaz.'
  if (!f.obstacle) e.obstacle = 'Seni en çok engelleyen şeyi yaz.'
  if (!f.plan.ifText) e.ifText = 'Engelin ortaya çıktığı anı anlat.'
  if (!f.plan.thenText) e.thenText = 'O anda yapacağın küçük şeyi yaz.'
  if (!isDayKey(f.startDate)) e.startDate = 'Bir başlangıç tarihi seç.'
  else if (earliest && f.startDate < earliest) {
    e.startDate = `Hedefler üst üste binmesin diye en erken ${formatDay(earliest)} günü başlayabilir.`
  }
  return e
}

/** Starting a goal asks one thing at a time; editing shows everything at once. */
const steps: { title: string; asks: (keyof Errors)[] }[] = [
  { title: 'Nasıl biri olmak istiyorsun?', asks: ['identity'] },
  { title: '4 haftada ne başarmak istiyorsun?', asks: ['wish'] },
  { title: 'Başarırsan en güzel yanı ne olur?', asks: ['outcome'] },
  { title: 'Seni en çok hangi iç engel durduruyor?', asks: ['obstacle'] },
  { title: 'O an gelince ne yapacaksın?', asks: ['ifText', 'thenText'] },
  { title: 'Ne zaman başlıyorsun?', asks: ['startDate'] },
]
const LAST = steps.length - 1

/** The page a new goal was left on. */
export const SETUP_STEP = 'setup-step'
/** The first step, once typed by hand. */
export const FIRST_STEP = 'first-step'

const stepOf = (e: Errors) => steps.findIndex((s) => s.asks.some((a) => e[a]))

const same = (a: GoalFields, b: GoalFields) =>
  a.identity === b.identity && a.wish === b.wish && a.outcome === b.outcome &&
  a.obstacle === b.obstacle && a.startDate === b.startDate &&
  a.plan.ifText === b.plan.ifText && a.plan.thenText === b.plan.thenText

export function Setup({
  goal, previous, earliest, leaving = 0, onDone, onCancel, onRestore,
}: {
  /** Goes up when a swipe back asks to leave. */
  leaving?: number
  /** The goal being edited, or null when starting one. */
  goal: Goal | null
  /** The goal a new one will follow. It is archived only when the new one is saved. */
  previous: Goal | null
  earliest: DayKey | null
  onDone: () => void
  onCancel: () => void
  onRestore: () => void
}) {
  const [fields, setFields] = useState<GoalFields | null>(goal)
  const [errors, setErrors] = useState<Errors>({})
  const [asking, setAsking] = useState<'save' | 'discard' | 'replace' | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState(0)
  const [, keepStep] = useDraft(SETUP_STEP, LAST)
  const form = useRef<HTMLFormElement>(null)
  const moved = useRef(false)
  const dateId = useId()
  // Beginning today, the last question is the first step itself.
  const [typed, setTyped] = useDraft<string | null>(FIRST_STEP, null)
  const [otherDay, setOtherDay] = useState(false)
  const [carry, setCarry] = useState('')
  useEffect(() => {
    if (goal || !previous) return
    let live = true
    getFinalReview(previous.id).then((r) => { if (live) setCarry(r?.carry.trim() ?? '') }, () => {})
    return () => { live = false }
  }, [goal, previous])
  const store = useStore()
  const dreams = store.of('dream').filter((d) => !d.done).map((d) => d.text)

  useEffect(() => {
    if (goal) return
    const blank: GoalFields = {
      identity: previous?.identity ?? '', wish: '', outcome: '', obstacle: '',
      plan: { ifText: '', thenText: '' }, startDate: earliest && earliest > journalDay() ? earliest : journalDay(),
    }
    let live = true
    getSetupDraft().catch(() => null).then((draft) => {
      if (!live) return
      // The first possible day moves on while an unfinished draft waits.
      setFields(draft && earliest && draft.startDate < earliest ? { ...draft, startDate: earliest } : draft ?? blank)
      // Carry on from the first unanswered question.
      if (draft) {
        const next = stepOf(check(tidy(draft), earliest))
        setStep(Math.min(next < 0 ? LAST : next, readDraft(SETUP_STEP, LAST)))
      }
    })
    return () => { live = false }
  }, [goal, previous, earliest])

  useBackStep(!goal && !!previous && step > 0 && !asking, () => goTo(step - 1))

  // A first day that already has a step begins with that step, to be kept or changed.
  const firstDay = goal || !fields ? null : !otherDay && fields.startDate <= journalDay() ? journalDay() : isDayKey(fields.startDate) ? fields.startDate : null
  const [found, setFound] = useState({ day: '', action: '', open: false })
  useEffect(() => {
    if (!firstDay) return
    let live = true
    getEntry(firstDay).then((e) => {
      if (live) setFound({ day: firstDay, action: e?.action.trim() ?? '', open: e?.did === null })
    }, () => {})
    return () => { live = false }
  }, [firstDay])
  // Only what that very day holds, and only until something is typed.
  const planned = found.day === firstDay ? found : null
  const first = typed ?? planned?.action ?? ''

  const left = useRef(leaving)
  useEffect(() => {
    if (leaving === left.current || !goal || !fields) return
    left.current = leaving
    if (same(tidy(fields), goal)) onCancel()
    else setAsking('discard')
  }, [leaving])

  useEffect(() => {
    if (Object.keys(errors).length) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
  }, [errors])

  useEffect(() => {
    if (!moved.current) return
    void window.scrollTo(0, 0)
    form.current?.querySelector<HTMLElement>('textarea, input')?.focus({ preventScroll: true })
  }, [step])

  if (!fields) return null

  // Unless another day was picked, the goal begins on the day the button is pressed, however long this stayed open.
  const beginsToday = () => !goal && !otherDay && fields.startDate <= journalDay() && !(earliest && earliest > journalDay())
  const startsToday = beginsToday()
  const answers = () => tidy(beginsToday() ? { ...fields, startDate: journalDay() } : fields)

  const goTo = (next: number) => {
    moved.current = true
    setErrors({})
    setStep(next)
    keepStep(next)
  }

  const change = (changes: Partial<GoalFields>) => {
    const next = { ...fields, ...changes }
    setFields(next)
    if (!goal) saveSetupDraft(next).catch(() => setFailed(true))
  }

  const save = async () => {
    setAsking(null)
    setBusy(true)
    setFailed(false)
    try {
      const clean = answers()
      if (goal) await updateGoal(goal.id, clean)
      else {
        const made = await createGoal(clean, previous?.id)
        // A wish taken from the list for later has begun, so it no longer waits there.
        for (const d of store.of('dream')) if (!d.done && d.text.trim() === clean.wish) store.patch(d, { done: true })
        const action = first.trim()
        // The goal is safe by now, so a step that can't be saved doesn't undo it.
        const wanted = clean.startDate >= journalDay() && (action || (planned?.open && planned.action && clean.startDate > journalDay()))
        const kept = wanted ? await saveEntry(clean.startDate, made.id, { action }).then(() => true, () => false) : true
        if (kept) setTyped(null)
        clearDraft(SETUP_STEP)
      }
      if (!goal) void requestPersistentStorage()
      onDone()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = answers()
    const faults = check(clean, earliest)
    const wrong = stepOf(faults)
    if (!goal && step < LAST && (wrong < 0 || wrong > step)) return goTo(step + 1)
    if (!goal && wrong >= 0) setStep(wrong)
    setErrors(faults)
    if (wrong >= 0) return
    if (previous) setAsking('replace')
    else if (!goal) void save()
    else if (same(clean, goal)) onCancel()
    else setAsking('save')
  }

  const parts: ReactNode[] = [
    <div key="identity">
      <Field
        label="Ben her gün ___ biriyim."
        hint="Sahip olmak istediğin bir şeyi değil, yaptığın bir şeyi yaz."
        placeholder="yazan"
        singleLine
        midSentence
        value={fields.identity}
        error={errors.identity}
        onChange={(identity) => change({ identity })}
      />
      {!goal && !fields.identity.trim() && (
        <Chips
          label="Örnekler"
          options={['yazan', 'okuyan', 'hareket eden', 'öğrenen', 'üreten']}
          onPick={(identity) => change({ identity })}
        />
      )}
    </div>,
    <div key="wish">
    <Field
      label="Dilek"
      hint="Tek bir şey seç. Zor ama mümkün olsun."
      placeholder="Kısa öykümün ilk taslağını bitirmek"
      value={fields.wish}
      error={errors.wish}
      onChange={(wish) => change({ wish })}
    />
    {!goal && !fields.wish.trim() && dreams.length > 0 && (
      <Chips label="Sıradaki hedeflerin" options={dreams} onPick={(wish) => change({ wish })} />
    )}
    </div>,
    <Field
      key="outcome"
      label="Sonuç"
      hint="Seni en çok heyecanlandıran tek şey."
      placeholder="Paylaşabileceğim bitmiş bir işim olur"
      value={fields.outcome}
      error={errors.outcome}
      onChange={(outcome) => change({ outcome })}
    />,
    <div key="obstacle">
    <Field
      label="Engel"
      hint="Bir günün içinde karşına çıkan bir alışkanlık, duygu ya da bahane."
      placeholder="Yorgun olunca yarına bırakıyorum"
      value={fields.obstacle}
      error={errors.obstacle}
      onChange={(obstacle) => change({ obstacle })}
    />
    {!goal && !fields.obstacle.trim() && (
      <Chips label="Örnekler" options={['Yorgun oluyorum', 'Mükemmel olsun istiyorum', 'Telefona dalıyorum', 'Nereden başlayacağımı bilmiyorum']} onPick={(obstacle) => change({ obstacle })} />
    )}
    </div>,
    <div key="plan" className="space-y-7">
      {!goal && (
        <p className="rounded-xl bg-wash p-4">
          <span className="block text-soft">Engelin</span>
          <span className="font-serif text-xl break-words">{fields.obstacle}</span>
        </p>
      )}
      <Field
        label="Eğer"
        midSentence
        placeholder="yarına bırakmak istersem"
        singleLine
        value={fields.plan.ifText}
        error={errors.ifText}
        onChange={(ifText) => change({ plan: { ...fields.plan, ifText } })}
      />
      <Field
        label="O zaman"
        midSentence
        placeholder="yalnızca iki dakika yapacağım"
        singleLine
        value={fields.plan.thenText}
        error={errors.thenText}
        onChange={(thenText) => change({ plan: { ...fields.plan, thenText } })}
      />
      {!goal && fields.plan.ifText.trim() && !fields.plan.thenText.trim() && (
        <Chips label="Örnekler" options={['yalnızca iki dakika yapacağım', 'en küçük parçasını seçeceğim', 'telefonu başka odaya koyacağım']} onPick={(thenText) => change({ plan: { ...fields.plan, thenText } })} />
      )}
    </div>,
    startsToday ? (
      <div key="first">
        <Field label="Bugünkü ilk adımım" hint="10 dakikadan kısa sürsün. Boş bırakıp sonra da seçebilirsin." placeholder="Gerekenleri hazırlamak" value={first} onChange={setTyped} />
        <p className="mt-4 text-soft">Bugün başlıyorsun. Son günün: {formatDay(addDays(goalEnd(journalDay()), -1))}.</p>
        <Button kind="quiet" onClick={() => setOtherDay(true)}>Başka bir gün başla</Button>
      </div>
    ) : <div key="start">
      <label htmlFor={dateId} className="block font-medium">Başlangıç tarihi</label>
      <input
        id={dateId}
        type="date"
        value={fields.startDate}
        aria-invalid={errors.startDate ? true : undefined}
        onChange={(e) => change({ startDate: e.target.value })}
        className="mt-2 block min-h-12 w-full appearance-none rounded-xl border border-edge bg-paper px-4 text-lg"
      />
      {otherDay && fields.startDate === journalDay() && <Button kind="quiet" onClick={() => setOtherDay(false)}>Bugün başlıyorum</Button>}
      {errors.startDate && <p className="mt-1 text-alert">{errors.startDate}</p>}
      {isDayKey(fields.startDate) && (
        <p className="mt-2 text-soft">28 gün sürer. Son günün: {formatDay(addDays(goalEnd(fields.startDate), -1))}.</p>
      )}
      {!goal && isDayKey(fields.startDate) && fields.startDate > journalDay() && (
        <div className="mt-6"><Field label="O günkü ilk adımım" hint="10 dakikadan kısa sürsün. Boş bırakıp sonra da seçebilirsin." placeholder="Gerekenleri hazırlamak" value={first} onChange={setTyped} /></div>
      )}
    </div>,
  ]

  const failure = failed && (
    <p role="alert" className="mt-4 text-alert">
      Kaydedilemedi. Yazdıkların hâlâ ekranda, lütfen tekrar dene.
    </p>
  )

  return (
    <form ref={form} onSubmit={submit} noValidate>
      {goal ? (
        <>
          <h1 className="font-serif text-4xl">Hedefini düzenle</h1>
          <div className="mt-8 space-y-8">{parts}</div>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Button type="submit" disabled={busy}>Değişiklikleri kaydet</Button>
            <Button
              kind="quiet"
              onClick={() => (same(tidy(fields), goal) ? onCancel() : setAsking('discard'))}
            >
              Vazgeç
            </Button>
          </div>
          {failure}
        </>
      ) : (
        <>
          <div className="flex min-h-12 items-center justify-between">
            <p className="flex items-end gap-2 font-serif text-xl">
              {/* Grows a little with every answer. */}
              <Plant key={step} kind={0} stage={step} low className="h-14 w-11 animate-grow" />
              {previous ? 'Yeni hedef' : 'Proof'}
            </p>
            {previous && <Button kind="quiet" onClick={onCancel}>Şimdi değil</Button>}
          </div>
          <div
            role="progressbar" aria-label="Sorular" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}
            className="mt-2 flex gap-1.5"
          >
            {steps.map((s, i) => (
              <span key={s.title} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-pen' : 'bg-rule'}`} />
            ))}
          </div>

          <div key={step} className="mt-8 animate-rise">
            {step === 0 && (
              <p className="mb-3 text-soft">
                {previous
                  ? 'Önceki hedefin, planların ve kanıtların arşivde kalır.'
                  : '28 gün boyunca her gün küçük bir adım atıp kanıtını yazacaksın. Önce altı kısa soru. Yazdıkların bu cihazda kalır.'}
              </p>
            )}
            <h1 className="mb-6 font-serif text-4xl">{step === LAST && startsToday ? 'Bugün nereden başlıyorsun?' : steps[step]!.title}</h1>
            {step === 0 && carry && (
              <div className="mb-6 border-l-4 border-leaf py-1 pl-4">
                <p className="text-soft">Bu hedefe taşımak istediğin</p>
                <p className="font-serif text-xl leading-snug break-words whitespace-pre-wrap">{carry}</p>
              </div>
            )}
            {step === LAST && (
              <div className="mb-7 rounded-2xl bg-wash p-5">
                <p className="font-serif text-2xl leading-snug break-words">Ben her gün {tidy(fields).identity} biriyim.</p>
                <p className="mt-3 break-words text-soft">{fields.wish}</p>
              </div>
            )}
            {parts[step]}
          </div>

          <div className="mt-8 space-y-2">
            <Button wide type="submit" disabled={busy}>{step === LAST ? '28 günüme başla' : 'Devam'}</Button>
            {step > 0 && (
              <p className="text-center"><Button kind="quiet" onClick={() => goTo(step - 1)}>Geri</Button></p>
            )}
            {step === 0 && !previous && (
              <p className="text-center"><Button kind="quiet" onClick={onRestore}>Yedeğim var, geri yükle</Button></p>
            )}
          </div>
          {failure}
        </>
      )}

      {asking === 'replace' && previous && (
        <Confirm
          title="Yeni hedefe geçilsin mi?"
          confirmLabel="Yeni hedefe geç"
          cancelLabel="Düzenlemeye devam et"
          onConfirm={save}
          onCancel={() => setAsking(null)}
        >
          “{previous.wish}” önceki hedeflerine taşınır. Hiçbir şey silinmez, ama son değerlendirmeni artık değiştiremezsin.
        </Confirm>
      )}
      {asking === 'save' && (
        <Confirm
          title="Değişiklikler kaydedilsin mi?"
          confirmLabel="Değişiklikleri kaydet"
          cancelLabel="Düzenlemeye devam et"
          onConfirm={save}
          onCancel={() => setAsking(null)}
        >
          Yeni metin eskisinin yerine geçer. Eğer-o zaman planını değiştirdiysen önceki hâli saklanır.
        </Confirm>
      )}
      {asking === 'discard' && (
        <Confirm
          title="Kaydetmeden çıkılsın mı?"
          confirmLabel="Kaydetmeden çık"
          cancelLabel="Düzenlemeye devam et"
          onConfirm={onCancel}
          onCancel={() => setAsking(null)}
        >
          Hedefin önceki hâliyle kalır.
        </Confirm>
      )}
    </form>
  )
}
