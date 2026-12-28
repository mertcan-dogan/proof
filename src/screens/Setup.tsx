import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button, Confirm, Field } from '../components/ui'
import {
  createGoal, getSetupDraft, requestPersistentStorage, saveSetupDraft, updateGoal,
} from '../lib/db'
import { formatDay, goalEnd, isDayKey, journalDay, type DayKey } from '../lib/dates'
import { tidyPlan, trimEnd } from '../lib/tidy'
import type { Goal, GoalFields } from '../lib/types'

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
  if (!f.obstacle) e.obstacle = 'Sende buna en çok engel olan şeyi yaz.'
  if (!f.plan.ifText) e.ifText = 'Engelin ortaya çıktığı anı anlat.'
  if (!f.plan.thenText) e.thenText = 'O anda yapacağın küçük şeyi yaz.'
  if (!isDayKey(f.startDate)) e.startDate = 'Bir başlangıç tarihi seç.'
  else if (earliest && f.startDate < earliest) {
    e.startDate = `Hedefler üst üste binmesin diye en erken ${formatDay(earliest)} günü başlayabilir.`
  }
  return e
}

const same = (a: GoalFields, b: GoalFields) =>
  a.identity === b.identity && a.wish === b.wish && a.outcome === b.outcome &&
  a.obstacle === b.obstacle && a.startDate === b.startDate &&
  a.plan.ifText === b.plan.ifText && a.plan.thenText === b.plan.thenText

export function Setup({
  goal, previous, earliest, onDone, onCancel, onRestore,
}: {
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
  const form = useRef<HTMLFormElement>(null)
  const dateId = useId()

  useEffect(() => {
    if (goal) return
    const blank: GoalFields = {
      identity: previous?.identity ?? '', wish: '', outcome: '', obstacle: '',
      plan: { ifText: '', thenText: '' }, startDate: earliest && earliest > journalDay() ? earliest : journalDay(),
    }
    let live = true
    getSetupDraft().catch(() => null).then((draft) => {
      if (live) setFields(draft ?? blank)
    })
    return () => { live = false }
  }, [goal, previous, earliest])

  useEffect(() => {
    if (Object.keys(errors).length) {
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    }
  }, [errors])

  if (!fields) return null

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
      const clean = tidy(fields)
      await (goal ? updateGoal(goal.id, clean) : createGoal(clean, previous?.id))
      if (!goal) void requestPersistentStorage()
      onDone()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const clean = tidy(fields)
    const found = check(clean, earliest)
    setErrors(found)
    if (Object.keys(found).length) return
    if (previous) setAsking('replace')
    else if (!goal) void save()
    else if (same(clean, goal)) onCancel()
    else setAsking('save')
  }

  return (
    <form ref={form} onSubmit={submit} noValidate className="space-y-14">
      <header>
        <h1 className="font-serif text-4xl">{goal ? 'Hedefini düzenle' : previous ? 'Yeni hedef' : 'Proof'}</h1>
        {previous && (
          <p className="mt-3 text-soft">Önceki hedefin, planların ve kanıtların arşivde kalır.</p>
        )}
        {!goal && !previous && (
          <p className="mt-3 text-soft">
            Kim olmak istediğine karar ver, her gün küçük bir adım at ve kanıtını yaz. Yazdığın her
            şey bu cihazda kalır.
          </p>
        )}
        {!goal && !previous && (
          <Button kind="quiet" onClick={onRestore}>Yedeğim var, geri yükle</Button>
        )}
      </header>

      <Field
        label="Ben her gün ___ biriyim."
        hint="Boşluğa sahip olmak istediğin bir şeyi değil, yaptığın bir şeyi yaz."
        placeholder="yazan"
        singleLine
        midSentence
        value={fields.identity}
        error={errors.identity}
        onChange={(identity) => change({ identity })}
      />

      <section className="space-y-9">
        <h2 className="font-serif text-2xl">4 hafta için tek hedef</h2>
        <Field
          label="Dilek"
          hint="Ne yapmak istiyorsun? Zor ama mümkün olsun."
          placeholder="Kısa öykümün ilk taslağını bitirmek"
          value={fields.wish}
          error={errors.wish}
          onChange={(wish) => change({ wish })}
        />
        <Field
          label="Sonuç"
          hint="Bunun getireceği en güzel şey ne olur?"
          placeholder="Paylaşabileceğim bitmiş bir işim olur"
          value={fields.outcome}
          error={errors.outcome}
          onChange={(outcome) => change({ outcome })}
        />
        <Field
          label="Engel"
          hint="Sende buna ne engel oluyor? Bir alışkanlık, duygu ya da bahane."
          placeholder="Her cümle kusursuz olsun istiyorum, sonra bırakıyorum"
          value={fields.obstacle}
          error={errors.obstacle}
          onChange={(obstacle) => change({ obstacle })}
        />
      </section>

      <section className="space-y-9">
        <div>
          <h2 className="font-serif text-2xl">Engel için planın</h2>
          <p className="mt-1 text-soft">Ortaya çıktığında ne yapacağına şimdi karar ver.</p>
        </div>
        <Field
          label="Eğer"
          midSentence
          placeholder="aynı cümleyi baştan yazmaya başlarsam"
          singleLine
          value={fields.plan.ifText}
          error={errors.ifText}
          onChange={(ifText) => change({ plan: { ...fields.plan, ifText } })}
        />
        <Field
          label="O zaman"
          midSentence
          placeholder="onu bırakıp bir sonrakini yazacağım"
          singleLine
          value={fields.plan.thenText}
          error={errors.thenText}
          onChange={(thenText) => change({ plan: { ...fields.plan, thenText } })}
        />
      </section>

      <div>
        <label htmlFor={dateId} className="block font-medium">Başlangıç tarihi</label>
        <input
          id={dateId}
          type="date"
          value={fields.startDate}
          aria-invalid={errors.startDate ? true : undefined}
          onChange={(e) => change({ startDate: e.target.value })}
          className="mt-2 block min-h-12 w-full appearance-none rounded-lg border border-edge bg-transparent px-3 text-lg"
        />
        {errors.startDate && <p className="mt-1 text-alert">{errors.startDate}</p>}
        {isDayKey(fields.startDate) && (
          <p className="mt-2 text-soft">Bitiş: {formatDay(goalEnd(fields.startDate))}, 28 gün sonra.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <Button type="submit" disabled={busy}>{goal ? 'Değişiklikleri kaydet' : '28 günüme başla'}</Button>
        {previous && <Button kind="quiet" onClick={onCancel}>Şimdi değil</Button>}
        {goal && (
          <Button
            kind="quiet"
            onClick={() => (same(tidy(fields), goal) ? onCancel() : setAsking('discard'))}
          >
            Vazgeç
          </Button>
        )}
        {failed && (
          <p role="alert" className="w-full text-alert">
            Kaydedilemedi. Yazdıkların hâlâ ekranda, lütfen tekrar dene.
          </p>
        )}
      </div>

      {asking === 'replace' && previous && (
        <Confirm
          title="Yeni hedefe geçilsin mi?"
          confirmLabel="Yeni hedefe geç"
          cancelLabel="Düzenlemeye devam et"
          onConfirm={save}
          onCancel={() => setAsking(null)}
        >
          “{previous.wish}” önceki hedeflerine taşınır. Hiçbir şey silinmez, ama son değerlendirmesini artık değiştiremezsin.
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
