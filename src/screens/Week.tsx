import { useCallback, useEffect, useState } from 'react'
import { Button, Field, Fold, StepButton } from '../components/ui'
import { PlanLine, SaveStatus, Unreadable } from '../components/DayFields'
import { Stamp } from '../components/Stamp'
import { SummaryList } from '../components/SummaryList'
import {
  getAllEntries, getPlanDraft, getReview, savePlanDraft, saveReview, updateGoal,
} from '../lib/db'
import { goalFor } from '../lib/goals'
import { BackupCard } from '../components/BackupCard'
import { WeekRecords } from '../components/WeekRecords'
import { addDays, formatDay, formatWeek, goalEnd, isSunday, journalDay, weekOf, type DayKey } from '../lib/dates'
import { targetFor, targetId } from '../components/Target'
import { useStore } from '../lib/store'
import { activeDays } from '../lib/badges'
import { proofOf, stampNumbers } from '../lib/stamps'
import { tidyPlan } from '../lib/tidy'
import { isBlank, emptyReview, onlyPlanned, planTried, type Entry, type Goal, type IfThenPlan, type ReviewFields } from '../lib/types'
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
  from, goal, goals, firstStart, onGoalChange,
}: { from?: DayKey; goal: Goal; goals: Goal[]; firstStart: DayKey; onGoalChange: (goal: Goal) => void }) {
  const records = useStore().all
  const [today] = useState(() => journalDay())
  const [week, setWeek] = useState(() => from ?? weekToReview(today, firstStart))
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    getAllEntries().then(setEntries, () => setFailed(true))
  }, [])
  useEffect(load, [load])

  if (failed) return <Unreadable retry={load} />
  if (!entries) return null

  const active = activeDays([], records)
  const thisWeek = weekOf(today)
  const weekGoal = week === thisWeek ? goal : goalFor(goals, addDays(week, 6)) ?? goal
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

      <Days week={week} entries={entries.filter((e) => e.date <= today)} active={active} />
      <Proofs proofs={entries.filter((e) => weekOf(e.date) === week && proofOf(e))} />
      <Questions key={week} week={week} goalId={goal.id} canAim={weekGoal.id === goal.id && addDays(week, 7) < goalEnd(goal.startDate)} ending={week === thisWeek && addDays(week, 7) >= goalEnd(goal.startDate)} />
      <WeekRecords week={week} goal={goal} />
      <SummaryList summary={summariseWeek(entries, week)} other={[...active].some((d) => weekOf(d) === week)} />
      <PlanSection key={weekGoal.id} goal={weekGoal} tried={planTried(weekGoal, entries)} onGoalChange={onGoalChange} />
      <BackupCard />
    </div>
  )
}

/** The week at a glance: a stamp for each step, and nothing said about the rest. */
function Days({ week, entries, active }: { week: DayKey; entries: Entry[]; active: Set<DayKey> }) {
  const numbers = stampNumbers(entries)
  return (
    <ul className="mt-4 grid grid-cols-7 gap-1 rounded-2xl bg-raised p-4 shadow-card">
      {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((name, i) => {
        const day = addDays(week, i)
        const number = numbers.get(day)
        const noted = active.has(day) || entries.some((e) => e.date === day && !isBlank(e) && !onlyPlanned(e))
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

/** The week in the words it was written in. */
function Proofs({ proofs }: { proofs: Entry[] }) {
  if (!proofs.length) return null
  return (
    <section className="mt-6">
      <h2 className="sr-only">Bu haftanın kanıtları</h2>
      <ul className="space-y-4 border-l-2 border-edge pl-4">
        {proofs.sort((a, b) => a.date.localeCompare(b.date)).map((e) => (
          <li key={e.date}><p className="text-sm text-soft">{formatDay(e.date)}</p><p className="font-serif text-lg leading-snug break-words whitespace-pre-wrap">{e.proof.trim()}</p></li>
        ))}
      </ul>
    </section>
  )
}

function Questions({ week, goalId, canAim, ending }: { week: DayKey; goalId: string; canAim: boolean; /** No week of this goal is left. */ ending: boolean }) {
  const { value, change, status, retry } = useAutosave<ReviewFields>(
    emptyReview,
    useCallback(() => getReview(week), [week]),
    useCallback((changes: Partial<ReviewFields>) => saveReview(week, goalId, changes), [week, goalId]),
  )
  const { open } = useNav()
  const store = useStore()
  const thisWeek = weekOf(journalDay())
  const next = addDays(week, 7)
  // Looking back a few days late, the week to aim at is the one already running.
  const running = next === thisWeek
  const aim = targetFor(store.of('target'), goalId, next)
  const written = useReviewChange(week)
  // Made into the week's target, it is already on the page.
  const wanted = written && store.of('target').some((t) => t.date === week && t.text.trim() === written.trim()) ? '' : written
  if (status === 'unreadable') return <Unreadable retry={retry} />
  if (!value) return null
  return (
    <section className="mt-10 space-y-7">
      <h2 className="font-serif text-2xl">Haftana dönüp bak</h2>
      {wanted && (
        <div className="border-l-2 border-edge pl-4">
          <p className="text-soft">Bir hafta önce değiştirmek istediğin</p>
          <p className="font-serif text-lg break-words whitespace-pre-wrap">{wanted}</p>
        </div>
      )}
      <div>
        <Field label={ending ? 'Sonraki hedefinde neyi farklı yapacaksın?' : running ? 'Bu hafta neyi farklı yapacaksın?' : 'Gelecek hafta neyi farklı yapacaksın?'} hint="Tek bir şey yeter." lines={2} value={value.change} onChange={(next) => change({ change: next })} />
        {value.change.trim() && (
          <div className="mt-1 flex flex-wrap gap-x-6">
            {(week === thisWeek || running) && canAim && (aim
              ? aim.text === value.change.trim()
                ? <p className="py-3 text-leaf-ink">{running ? 'Bu haftanın hedefi hazır.' : 'Gelecek haftanın hedefi hazır.'}</p>
                : !running && <Button kind="quiet" onClick={() => store.patch(aim, { text: value.change.trim() })}>Gelecek haftanın hedefini bununla değiştir</Button>
              : <Button kind="quiet" onClick={() => store.add('target', { goalId, text: value.change.trim(), done: false }, { id: targetId(goalId, next), date: next })}>{running ? 'Bu haftanın hedefi yap' : 'Gelecek haftanın hedefi yap'}</Button>)}
            <Button kind="quiet" onClick={() => open('plans')}>Bunun için bir plan yaz</Button>
          </div>
        )}
        <SaveStatus status={status} retry={retry} />
      </div>
      <Fold label="Biraz daha yaz" open={!!(value.moved.trim() || value.blocked.trim())}>
          <Field label="Ne ilerledi?" lines={2} value={value.moved} onChange={(moved) => change({ moved })} />
          <Field label="Ne engel oldu?" lines={2} value={value.blocked} onChange={(blocked) => change({ blocked })} />
      </Fold>
    </section>
  )
}

function PlanSection({ goal, tried, onGoalChange }: { goal: Goal; tried: { seen: number; used: number }; onGoalChange: (goal: Goal) => void }) {
  const [draft, setDraft] = useState<IfThenPlan | null>(null)
  const [problem, setProblem] = useState<'empty' | 'failed' | null>(null)

  // Pick up a change that was started but not saved.
  useEffect(() => {
    if (goal.status !== 'active') return
    let live = true
    getPlanDraft(goal.id).then((d) => { if (live && d) setDraft(d) }, () => {})
    return () => { live = false }
  }, [goal.id, goal.status])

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
      {tried.seen > 0 && (
        <p className="mt-2 text-soft">
          {tried.used
            ? `Bu planı yazdığından beri engel ${tried.seen} gün karşına çıktı, ${tried.used < tried.seen ? `${tried.used} kez` : tried.seen === 1 ? 'o gün' : 'hepsinde'} planını uyguladın.`
            : `Bu planı yazdığından beri engel ${tried.seen} gün karşına çıktı. Planın o ana uymuyorsa daha küçük bir “o zaman” dene.`}
        </p>
      )}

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
      ) : goal.status === 'active' && (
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
