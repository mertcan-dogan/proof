import { useCallback, useEffect, useState } from 'react'
import { Button, Field, StepButton } from '../components/ui'
import { PlanLine, SaveStatus, Unreadable } from '../components/DayFields'
import { Stamp } from '../components/Stamp'
import { SummaryList } from '../components/SummaryList'
import {
  getAllEntries, getPlanDraft, getReview, savePlanDraft, saveReview, updateGoal,
} from '../lib/db'
import { WeekRecords } from '../components/WeekRecords'
import { addDays, formatDay, formatWeek, isSunday, journalDay, weekOf, type DayKey } from '../lib/dates'
import { stampNumbers } from '../lib/stamps'
import { tidyPlan } from '../lib/tidy'
import { isBlank, emptyReview, type Entry, type Goal, type IfThenPlan, type ReviewFields } from '../lib/types'
import { useNav } from '../lib/nav'
import { useReviewChange } from '../lib/useReviewChange'
import { useAutosave } from '../lib/useAutosave'
import { summariseWeek } from '../lib/weekly'

/** This week on Sundays; before that, the last full week if there was one. */
export function weekToReview(today: DayKey, firstStart: DayKey): DayKey {
  const thisWeek = weekOf(today)
  const lastWeek = addDays(thisWeek, -7)
  return isSunday(today) || lastWeek < weekOf(firstStart) ? thisWeek : lastWeek
}

export function Week({
  goal, firstStart, onGoalChange,
}: { goal: Goal; firstStart: DayKey; onGoalChange: (goal: Goal) => void }) {
  const [today] = useState(() => journalDay())
  const [week, setWeek] = useState(() => weekToReview(today, firstStart))
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    getAllEntries().then(setEntries, () => setFailed(true))
  }, [])
  useEffect(load, [load])

  if (failed) return <Unreadable retry={load} />
  if (!entries) return null

  const thisWeek = weekOf(today)
  const firstWeek = weekOf([firstStart, today, ...entries.map((e) => e.date)].reduce((a, b) => (a < b ? a : b)))

  return (
    <div>
      <div className="flex items-center justify-between">
        <StepButton label="Önceki hafta" sign="‹" disabled={week <= firstWeek} onClick={() => setWeek(addDays(week, -7))} />
        <div aria-live="polite" className="text-center">
          <h2 className="font-serif text-2xl">{formatWeek(week)}</h2>
          {week === thisWeek && <p className="text-soft">Bu hafta</p>}
        </div>
        <StepButton label="Sonraki hafta" sign="›" disabled={week >= thisWeek} onClick={() => setWeek(addDays(week, 7))} />
      </div>

      <Days week={week} entries={entries} />
      <SummaryList summary={summariseWeek(entries, week)} />
      <WeekRecords week={week} goalId={goal.id} />
      <Questions key={week} week={week} goalId={goal.id} />
      <PlanSection goal={goal} onGoalChange={onGoalChange} />
    </div>
  )
}

/** The week at a glance: a stamp for each step, and nothing said about the rest. */
function Days({ week, entries }: { week: DayKey; entries: Entry[] }) {
  const numbers = stampNumbers(entries)
  return (
    <ul className="mt-4 grid grid-cols-7 gap-1 rounded-2xl bg-raised p-4 shadow-card">
      {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((name, i) => {
        const day = addDays(week, i)
        const number = numbers.get(day)
        const noted = entries.some((e) => e.date === day && !isBlank(e))
        return (
          <li key={day} className="text-center text-sm text-soft">
            <span aria-hidden>{name}</span>
            <span className="mt-1 grid aspect-square place-items-center">
              {number !== undefined
                ? <Stamp number={number} className="size-full" />
                : <span className={`size-2 rounded-full ${noted ? 'bg-edge' : 'bg-rule'}`} />}
            </span>
            <span className="sr-only">{formatDay(day)}: {number !== undefined ? 'mühür' : noted ? 'kayıt var' : 'kayıt yok'}</span>
          </li>
        )
      })}
    </ul>
  )
}

function Questions({ week, goalId }: { week: DayKey; goalId: string }) {
  const { value, change, status, retry } = useAutosave<ReviewFields>(
    emptyReview,
    useCallback(() => getReview(week), [week]),
    useCallback((changes: Partial<ReviewFields>) => saveReview(week, goalId, changes), [week, goalId]),
  )
  const { open } = useNav()
  const wanted = useReviewChange(week)
  if (status === 'unreadable') return <Unreadable retry={retry} />
  if (!value) return null
  return (
    <section className="mt-10 space-y-7">
      <h2 className="font-serif text-2xl">Üç kısa soru</h2>
      {wanted && (
        <div className="border-l-2 border-edge pl-4">
          <p className="text-soft">Bir hafta önce değiştirmek istediğin</p>
          <p className="font-serif text-lg break-words whitespace-pre-wrap">{wanted}</p>
        </div>
      )}
      <Field label="Ne ilerledi?" lines={2} value={value.moved} onChange={(moved) => change({ moved })} />
      <Field label="Ne engel oldu?" lines={2} value={value.blocked} onChange={(blocked) => change({ blocked })} />
      <Field label="Gelecek hafta neyi değiştireceğim?" lines={2} value={value.change} onChange={(next) => change({ change: next })} />
      <SaveStatus status={status} retry={retry} />
      {value.change.trim() && <Button kind="quiet" onClick={() => open('plans')}>Bunun için bir plan yaz</Button>}
    </section>
  )
}

function PlanSection({ goal, onGoalChange }: { goal: Goal; onGoalChange: (goal: Goal) => void }) {
  const [draft, setDraft] = useState<IfThenPlan | null>(null)
  const [problem, setProblem] = useState<'empty' | 'failed' | null>(null)

  // Pick up a change that was started but not saved.
  useEffect(() => {
    let live = true
    getPlanDraft(goal.id).then((d) => { if (live && d) setDraft(d) }, () => {})
    return () => { live = false }
  }, [goal.id])

  const edit = (changes: Partial<IfThenPlan>) => {
    const next = { ...(draft ?? goal.plan), ...changes }
    setDraft(next)
    setProblem(null)
    savePlanDraft(goal.id, next).catch(() => setProblem('failed'))
  }

  const close = () => {
    setDraft(null)
    setProblem(null)
    savePlanDraft(goal.id, null).catch(() => {})
  }

  const save = async () => {
    if (!draft) return
    const plan = tidyPlan(draft)
    if (!plan.ifText || !plan.thenText) return setProblem('empty')
    try {
      onGoalChange(await updateGoal(goal.id, { plan }))
      close()
    } catch {
      setProblem('failed')
    }
  }

  return (
    <section className="mt-6 rounded-2xl bg-wash p-5">
      <h2 className="font-serif text-2xl">Engel için planım</h2>
      <p className="mt-3 font-serif text-xl"><PlanLine plan={goal.plan} /></p>

      {draft ? (
        <div className="mt-8 space-y-8">
          <Field label="Eğer" singleLine midSentence value={draft.ifText} onChange={(ifText) => edit({ ifText })} />
          <Field label="O zaman" singleLine midSentence value={draft.thenText} onChange={(thenText) => edit({ thenText })} />
          {problem && (
            <p role="alert" className="text-alert">
              {problem === 'empty' ? 'İki boşluğu da doldur.' : 'Kaydedilemedi. Lütfen tekrar dene.'}
            </p>
          )}
          <p className="text-soft">Şimdiki planın silinmez, eski planlarına eklenir.</p>
          <div className="flex flex-wrap items-center gap-6">
            <Button onClick={() => void save()}>Yeni planı kaydet</Button>
            <Button kind="quiet" onClick={close}>Vazgeç</Button>
          </div>
        </div>
      ) : (
        <Button kind="quiet" onClick={() => setDraft(goal.plan)}>Planı değiştir</Button>
      )}

      {goal.oldPlans.length > 0 && (
        <details className="mt-4">
          <summary className="min-h-12 cursor-pointer py-3 font-medium text-pen">
            Eski planlarım ({goal.oldPlans.length})
          </summary>
          <ul className="space-y-5 pt-2">
            {goal.oldPlans.toReversed().map((p) => (
              <li key={p.replacedAt}>
                <p className="font-serif text-lg"><PlanLine plan={p} /></p>
                <p className="text-soft">Değiştirildi: {formatDay(journalDay(new Date(p.replacedAt)))}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
