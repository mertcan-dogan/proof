import { useDeferredValue, useMemo, useState } from 'react'
import { addDays, formatDay, type DayKey } from '../lib/dates'
import { readyChime } from '../lib/chime'
import { readRunning, startTimer } from '../lib/focusTimer'
import { useNav } from '../lib/nav'
import { proofForToday } from '../lib/proofs'
import { isShrunk, isSmall, smaller, whole } from '../lib/small'
import { useStore } from '../lib/store'
import { recentAnswers, usualSteps } from '../lib/stamps'
import type { Entry, EntryFields, Goal } from '../lib/types'
import { PlanLine } from './DayFields'
import { PictureTimer } from './PictureTimer'
import { Button, Chips, Field } from './ui'

/** Choose one small step; after that, the step itself with a button to say it's done. */
export function MorningPlan({
  day, goal, kin, entry, change, others, ideas, onEditGoal, onWish, onDid,
}: {
  day: DayKey
  goal: Goal
  /** This goal and earlier ones with the same wish. */
  kin: string[]
  entry: EntryFields
  change: (changes: Partial<EntryFields>) => void
  others: Entry[]
  /** Steps written lately in the thinking tools. */
  ideas: string[]
  onEditGoal: () => void
  onWish: () => void
  onDid: () => void
}) {
  const { open } = useNav()
  const store = useStore()
  const [declined, setDeclined] = useState('')
  const [writing, setWriting] = useState(!entry.action.trim())
  // Yesterday's step is offered again until something else is wanted.
  const [other, setOther] = useState(!!entry.action.trim())
  const last = others.filter((e) => e.date < day && kin.includes(e.goalId) && e.action.trim()).sort((a, b) => b.date.localeCompare(a.date))[0]
  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-raised p-5 shadow-card">
        <p className="font-serif text-lg text-pen">Ben her gün {goal.identity} biriyim.</p>

        {writing && !other && last ? (
          <div className="mt-5">
            <h2 className="text-soft">{last.did === null ? 'Son seçtiğin adım' : last.date === addDays(day, -1) ? 'Dünkü adımın' : 'Son adımın'}</h2>
            <p className="font-serif text-3xl leading-snug break-words whitespace-pre-wrap">{whole(last.action)}</p>
            {last.whenWhere.trim() && <p className="mt-2 break-words whitespace-pre-wrap">{last.whenWhere.trim()}</p>}
            <div className="mt-5 space-y-1">
              <Button wide onClick={() => { change({ action: whole(last.action), whenWhere: last.whenWhere.trim() }); setOther(true); setWriting(false) }}>Bugün de bu</Button>
              <p className="text-center"><Button kind="quiet" onClick={() => { setOther(true); setDeclined(whole(last.action)) }}>Başka bir adım</Button></p>
            </div>
          </div>
        ) : writing ? (
          <div className="mt-4 space-y-6">
            <div>
              <Field
                label="Bugünkü tek adımım"
                hint="10 dakikadan kısa sürecek bir şey."
                placeholder="Bugün küçük bir adım seç."
                value={entry.action}
                onChange={(action) => { setOther(true); change({ action }) }}
              />
              {!entry.action.trim() && (
                <Chips label="Son adımların" options={usualSteps(others, kin, day, 4).filter((a) => a !== declined).slice(0, 3)} onPick={(action) => change({ action })} />
              )}
            </div>
            {entry.action.trim() && (
              <div className="animate-rise">
                <Field
                  label="Ne zaman ve nerede yapacağım"
                  placeholder="Kahvaltıdan sonra, masada"
                  value={entry.whenWhere}
                  onChange={(whenWhere) => change({ whenWhere })}
                />
                {!entry.whenWhere.trim() && (
                  <Chips label="Son seçtiklerin" options={recentAnswers(others, 'whenWhere', day)} onPick={(whenWhere) => change({ whenWhere })} />
                )}
              </div>
            )}
            <Button wide disabled={!entry.action.trim()} onClick={() => setWriting(false)}>Adımım bu</Button>
          </div>
        ) : (
          <div className="mt-4 animate-rise">
            <h2 className="text-soft">Bugünkü adımın</h2>
            <p className="font-serif text-3xl leading-snug break-words whitespace-pre-wrap">{whole(entry.action)}</p>
            {isShrunk(entry.action) && <p className="mt-1 text-leaf-ink">Bugün iki dakikası yeter.</p>}
            {entry.whenWhere.trim() && <p className="mt-2 break-words whitespace-pre-wrap">{entry.whenWhere.trim()}</p>}
            <div className="mt-5 space-y-1">
              <Button wide onClick={onDid}>{entry.did === null ? 'Yaptım!' : 'Bugünün kaydını gör'}</Button>
              <div className="flex flex-wrap justify-center gap-x-6">
                {entry.did === null && (isSmall(entry.action)
                  ? <Button kind="quiet" onClick={() => { if (!readRunning()) { readyChime(); startTimer(store, 2, whole(entry.action)) } open('focus') }}>İki dakikayı başlat</Button>
                  : <Button kind="quiet" onClick={() => change({ action: smaller(entry.action) })}>Biraz küçült</Button>)}
                <Button kind="quiet" onClick={() => { if (isShrunk(entry.action)) change({ action: whole(entry.action) }); setWriting(true) }}>Değiştir</Button>
              </div>
            </div>
          </div>
        )}
        {writing && !entry.action.trim() && ideas.length > 0 && (
          <div className="mt-3">
            <p aria-hidden className="text-soft">Kendine yazdığın adım</p>
            <Chips label="Kendine yazdığın adım" options={ideas} onPick={(action) => { setOther(true); change({ action }) }} />
          </div>
        )}
      </section>

      {entry.did === null && <PastProof entries={others} day={day} />}

      {!writing && entry.did === null && (
        <PictureTimer
          short={others.length > 6}
          action={entry.action}
          plan={goal.plan}
          done={entry.pictured}
          onDone={() => change({ pictured: true })}
        />
      )}

      <details className="rounded-2xl bg-raised px-5 shadow-card">
        <summary className="min-h-12 cursor-pointer py-3 font-medium text-pen">Hedefim ve planım</summary>
        <dl className="space-y-3">
          <div>
            <dt className="text-soft">Dileğim</dt>
            <dd className="font-serif text-xl break-words">{goal.wish}</dd>
          </div>
          <div>
            <dt className="text-soft">Planım</dt>
            <dd className="font-serif text-xl break-words"><PlanLine plan={goal.plan} /></dd>
          </div>
        </dl>
        <div className="pb-2">
          {goal.status === 'active' && <Button kind="quiet" onClick={onEditGoal}>Hedefi düzenle</Button>}
          {goal.status === 'active' && others.some((e) => e.goalId === goal.id) && <p><Button kind="quiet" onClick={onWish}>Dileğim gerçekleşti</Button></p>}
        </div>
      </details>
    </div>
  )
}

/** Something already done, to read before starting. */
function PastProof({ entries, day }: { entries: Entry[]; day: DayKey }) {
  const records = useDeferredValue(useStore().all)
  const before = useMemo(() => proofForToday(entries, records, day), [entries, records, day])
  if (!before) return null
  return (
    <section className="border-l-4 border-leaf py-1 pl-4">
      <h2 className="text-soft">{before.ago ?? (before.lesson ? 'Öğrendiğin bir şey' : 'Eski bir kanıtın')}</h2>
      <p className="font-serif text-xl leading-snug break-words whitespace-pre-wrap">{before.own || before.text}</p>
      {before.own && before.own !== before.text && <p className="text-sm break-words text-soft">{before.text.slice(0, -before.own.length).trim()}</p>}
      {!before.ago && <p className="text-sm text-soft">{formatDay(before.date)}</p>}
    </section>
  )
}
