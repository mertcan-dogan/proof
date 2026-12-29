import { useState } from 'react'
import { useCelebrate } from '../components/Celebrate'
import { PlanLine } from '../components/DayFields'
import { Seal } from '../components/icons'
import { Card, Empty, Page } from '../components/Page'
import { Button, Chips, Confirm, Field, Undo } from '../components/ui'
import type { RecordOf } from '../lib/records'
import { useStore } from '../lib/store'
import { tidyPlan } from '../lib/tidy'
import type { Goal } from '../lib/types'
import { readDraft, useDraft } from '../lib/useDraft'
import { useToday } from '../lib/useToday'

type Plan = RecordOf<'plan'>

const ideas: Record<string, string[]> = {
  'telefonu amaçsızca elime alırsam': ['onu yüzüstü bırakıp üç nefes alacağım'],
  'bir işi ertelediğimi fark edersem': ['yalnızca iki dakika çalışacağım'],
  'sinirlenirsem': ['cevap vermeden önce bir bardak su içeceğim'],
  'kendimi başkalarıyla kıyaslarsam': ['bugün attığım bir adımı hatırlayacağım'],
  'akşam yorgun olursam': ['alışkanlığımın en küçük hâlini yapacağım'],
  'geceleri aklım susmazsa': ['aklımdakileri kâğıda yazıp ışığı kapatacağım'],
}

/** The most used first. Marking one doesn't move it while the page is open, so the next tap finds what was seen. */
export function usePlans(): Plan[] {
  const all = useStore().of('plan').sort((a, b) => b.used.length - a.used.length || a.createdAt.localeCompare(b.createdAt))
  const [order] = useState(() => all.map((p) => p.id))
  const place = (p: Plan) => (order.includes(p.id) ? order.indexOf(p.id) : order.length)
  return all.sort((a, b) => place(a) - place(b))
}

/** The plans to lean on in the moment, each marked with one tap when used. */
export function PlanList({ plans, onChange }: { plans: Plan[]; onChange?: (p: Plan) => void }) {
  const store = useStore()
  const today = useToday()
  const celebrate = useCelebrate()
  return (
    <ul className="divide-y divide-rule">
      {plans.map((p) => {
        const usedToday = p.used.includes(today)
        return (
          <li key={p.id} className="py-4">
            <p className="font-serif text-xl leading-snug break-words"><PlanLine plan={p} /></p>
            <div className="mt-1 flex flex-wrap items-center gap-x-6">
              <button
                type="button" aria-pressed={usedToday}
                onClick={() => {
                  store.patch(p, { used: usedToday ? p.used.filter((d) => d !== today) : [...p.used, today] })
                  if (!usedToday) celebrate({ art: <span className="scale-150 text-leaf"><Seal /></span>, title: 'Planını uyguladın', text: 'Kararı önceden vermiştin, o an yalnızca yaptın.' })
                }}
                className={`my-1 min-h-11 rounded-full px-4 font-medium transition-transform active:scale-95 ${usedToday ? 'bg-leaf-ink text-raised' : 'bg-wash text-pen'}`}
              >
                {usedToday ? 'Bugün uyguladın ✓' : 'Bugün uyguladım'}
              </button>
              {onChange && <button type="button" onClick={() => onChange(p)} className="min-h-11 text-soft underline underline-offset-4">Düzenle</button>}
              {p.used.length > 0 && <span className="text-sm text-soft">{p.used.length} gün uyguladın</span>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

const blank = { ifText: '', thenText: '' }

/** What is typed stays as a draft until it is saved, also when changing an old plan. */
function PlanForm({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const store = useStore()
  const saved = plan ? { ifText: plan.ifText, thenText: plan.thenText } : blank
  const [draft, setDraft] = useDraft(plan ? `plan:${plan.id}` : 'plan', saved)
  const [removing, setRemoving] = useState(false)
  const change = (changes: Partial<typeof blank>) => setDraft({ ...draft, ...changes })
  const clean = tidyPlan(draft)
  return (
    <Page title={plan ? 'Planı düzenle' : 'Yeni plan'} lead="Zor anda karar vermek zordur. Şimdiden karar ver, o an yalnızca uygula." onBack={onClose}>
      <Card>
        <div className="space-y-6">
          <div>
            <Field label="Eğer" midSentence singleLine placeholder="telefonu amaçsızca elime alırsam" value={draft.ifText} onChange={(ifText) => change({ ifText })} />
            {!draft.ifText.trim() && <Chips label="Örnekler" options={Object.keys(ideas)} onPick={(ifText) => change({ ifText })} />}
          </div>
          <div>
            <Field label="O zaman" midSentence singleLine placeholder="onu yüzüstü bırakıp üç nefes alacağım" value={draft.thenText} onChange={(thenText) => change({ thenText })} />
            {!draft.thenText.trim() && <Chips label="Örnek" options={ideas[draft.ifText.trim()] ?? []} onPick={(thenText) => change({ thenText })} />}
          </div>
        </div>
      </Card>
      <Button
        wide disabled={!clean.ifText || !clean.thenText}
        onClick={() => {
          if (plan) store.patch(plan, clean)
          else store.add('plan', { ...clean, used: [] })
          setDraft(saved)
          onClose()
        }}
      >
        Planı kaydet
      </Button>
      {plan && (draft.ifText !== saved.ifText || draft.thenText !== saved.thenText) && <Undo onClick={() => setDraft(saved)} />}
      {plan && <Button kind="danger" onClick={() => setRemoving(true)}>Sil</Button>}
      {removing && plan && (
        <Confirm title="Bu plan silinsin mi?" confirmLabel="Planı sil" cancelLabel="Vazgeç" onCancel={() => setRemoving(false)} onConfirm={() => { setDraft(saved); store.remove(plan.id); onClose() }}>
          Plan ve uyguladığın günlerin kaydı silinir. Bu geri alınamaz.
        </Confirm>
      )}
    </Page>
  )
}

export function Plans({ goal, id }: { goal: Goal; id?: string }) {
  const all = usePlans()
  const [form, setForm] = useState<Plan | 'new' | null>(id === 'new' ? 'new' : null)
  const half = form === null && !!readDraft('plan', blank).ifText.trim()

  if (form) {
    return <PlanForm key={form === 'new' ? 'new' : form.id} plan={form === 'new' ? null : form} onClose={() => { setForm(null); void window.scrollTo(0, 0) }} />
  }
  return (
    <Page title="Eğer, o zaman" lead="Zorlandığın anlar için önceden verilmiş küçük kararlar.">
      <Button wide onClick={() => setForm('new')}>{half ? 'Yarım kalan plana devam et' : 'Yeni plan'}</Button>
      <Card tone="wash">
        <p className="text-soft">Hedefinin planı</p>
        <p className="mt-1 font-serif text-xl break-words"><PlanLine plan={goal.plan} /></p>
      </Card>
      {all.length === 0
        ? <Empty>Örnek: Eğer telefonu amaçsızca elime alırsam, o zaman onu yüzüstü bırakıp üç nefes alacağım.</Empty>
        : <Card rows><PlanList plans={all} onChange={setForm} /></Card>}
    </Page>
  )
}
