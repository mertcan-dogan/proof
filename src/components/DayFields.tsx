import { Button, Choice, Field } from './ui'
import type { EntryFields, IfThenPlan } from '../lib/types'
import type { useEntry } from '../lib/useEntry'

type Change = (changes: Partial<EntryFields>) => void

export function PlanLine({ plan }: { plan: IfThenPlan }) {
  return <>Eğer {plan.ifText}, o zaman {plan.thenText}.</>
}

export function ActionFields({
  entry, change, past,
}: { entry: EntryFields; change: Change; past?: boolean }) {
  return (
    <section className="space-y-9">
      <Field
        label={past ? 'O günün tek adımı' : 'Bugünkü tek adımım'}
        hint={past ? undefined : '10 dakikadan kısa sürecek bir şey.'}
        placeholder={past ? undefined : 'Bugün küçük bir adım seç.'}
        value={entry.action}
        onChange={(action) => change({ action })}
      />
      <Field
        label={past ? 'Ne zaman ve nerede' : 'Ne zaman ve nerede yapacağım'}
        placeholder={past ? undefined : 'Kahvaltıdan sonra, mutfak masasında'}
        value={entry.whenWhere}
        onChange={(whenWhere) => change({ whenWhere })}
      />
    </section>
  )
}

const yesNo = [
  { value: true, label: 'Evet' },
  { value: false, label: 'Hayır' },
]

export function EveningFields({
  entry, change, obstacle, plan, past,
}: { entry: EntryFields; change: Change; obstacle: string; plan: IfThenPlan; past?: boolean }) {
  return (
    <div className="space-y-12">
      <Choice
        label="Yaptım mı?"
        value={entry.did}
        options={[
          { value: 'yes', label: 'Evet' },
          { value: 'partly', label: 'Kısmen' },
          { value: 'no', label: 'Hayır' },
        ]}
        onChange={(did) => change({ did })}
      />

      <Field
        label={past ? 'O gün bunu şöyle kanıtladım' : 'Bugün bunu şöyle kanıtladım'}
        hint={entry.did === 'no' ? 'Ekleyecek bir şey yoksa boş bırakabilirsin.' : undefined}
        placeholder={past ? undefined : 'Dağınık da olsa bir paragraf yazdım'}
        value={entry.proof}
        onChange={(proof) => change({ proof })}
      />

      <section className="space-y-9">
        <Choice
          label="Engel ortaya çıktı mı?"
          value={entry.obstacleShowed}
          options={yesNo}
          onChange={(obstacleShowed) => change({ obstacleShowed })}
          footer={<p className="mt-3 font-serif text-lg text-soft">{obstacle}</p>}
        />
        {entry.obstacleShowed && (
          <Choice
            label="Planımı uyguladım mı?"
            value={entry.usedPlan}
            options={yesNo}
            onChange={(usedPlan) => change({ usedPlan })}
            footer={<p className="mt-3 font-serif text-lg text-soft"><PlanLine plan={plan} /></p>}
          />
        )}
      </section>

      <Choice
        label="Ruh halim"
        value={entry.mood}
        options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n), name: `5 üzerinden ${n}` }))}
        onChange={(mood) => change({ mood })}
        footer={<p className="mt-2 flex justify-between text-soft"><span>Kötü</span><span>İyi</span></p>}
      />

      <Field
        label="Notlar (isteğe bağlı)"
        lines={4}
        value={entry.notes}
        onChange={(notes) => change({ notes })}
      />
    </div>
  )
}

export function SaveStatus({
  status, retry,
}: Pick<ReturnType<typeof useEntry>, 'status' | 'retry'>) {
  return (
    <div className="mt-10 min-h-12">
      {status === 'failed' ? (
        <div role="alert">
          <p className="text-alert">Son değişikliğin kaydedilmedi. Bu sayfayı açık tut.</p>
          <Button kind="quiet" onClick={retry}>Tekrar kaydet</Button>
        </div>
      ) : (
        <p role="status" className="text-soft">
          {status === 'saved' ? 'Kaydedildi' : status === 'saving' ? 'Kaydediliyor' : 'Yazdıkça kaydedilir'}
        </p>
      )}
    </div>
  )
}

export function Unreadable({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="mt-10 space-y-4">
      <p>Bu gün açılamadı. Hiçbir şey silinmedi.</p>
      <Button onClick={retry}>Tekrar dene</Button>
    </div>
  )
}
