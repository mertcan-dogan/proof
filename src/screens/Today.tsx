import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui'
import {
  ActionFields, EveningFields, PlanLine, SaveStatus, Unreadable,
} from '../components/DayFields'
import { PictureTimer } from '../components/PictureTimer'
import { backupDue } from '../lib/backup'
import { getLastBackup, getReview } from '../lib/db'
import { goalFor } from '../lib/goals'
import { useEntry } from '../lib/useEntry'
import {
  GOAL_DAYS, formatDay, goalDayNumber, isSunday, journalDay, phaseFor, weekOf, type DayKey, type Phase,
} from '../lib/dates'
import { isBlankReview, type Goal } from '../lib/types'

const IDLE_BEFORE_MOVING_ON = 30 * 60_000

export function Today({
  goals, onEditGoal, onReview, onFinalReview, onBackup,
}: {
  goals: Goal[]
  onEditGoal: () => void
  onReview: () => void
  onFinalReview: () => void
  onBackup: () => void
}) {
  // The open day stays put while you write, even past the 3am changeover.
  const [day, setDay] = useState<DayKey>(() => journalDay())
  const [phase, setPhase] = useState<Phase>(() => phaseFor())
  const [current, setCurrent] = useState<DayKey>(day)
  const lastTouched = useRef(Date.now())

  const openCurrentDay = () => {
    const now = journalDay()
    setDay(now)
    setCurrent(now)
    setPhase(phaseFor())
    lastTouched.current = Date.now()
  }

  useEffect(() => {
    const look = () => setCurrent(journalDay())
    const onReturn = () => {
      if (document.visibilityState !== 'visible') return
      // Coming back after a real break: show what fits the time now.
      if (Date.now() - lastTouched.current > IDLE_BEFORE_MOVING_ON) openCurrentDay()
      else look()
    }
    const tick = setInterval(look, 30_000)
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      clearInterval(tick)
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [])

  const goal = goalFor(goals, day)
  if (!goal) return null

  const number = goalDayNumber(goal.startDate, day)
  const progress =
    number < 1
      ? `28 günün ${formatDay(goal.startDate)} günü başlıyor`
      : number > GOAL_DAYS
        ? '28 günün tamamlandı'
        : `${GOAL_DAYS} günün ${number}. günü`

  return (
    <div onInput={() => (lastTouched.current = Date.now())} onClick={() => (lastTouched.current = Date.now())}>
      <header>
        <h1 className="font-serif text-4xl">{formatDay(day)}</h1>
        <p className="mt-1 text-soft">{progress}</p>
      </header>

      {current !== day && (
        <div className="mt-6 rounded-lg bg-wash p-4">
          <p>Artık {formatDay(current)}. Hâlâ {formatDay(day)} sayfasına yazıyorsun.</p>
          <Button kind="quiet" onClick={openCurrentDay}>Bugünü aç</Button>
        </div>
      )}

      {number >= GOAL_DAYS && goal.status === 'active' && (
        <div className="mt-6 rounded-lg bg-wash p-4">
          <p>
            {number === GOAL_DAYS ? 'Bugün 28 gününün son günü.' : 'Yeni bir hedefe hazır olduğunda başlayabilirsin.'}
          </p>
          <Button kind="quiet" onClick={onFinalReview}>Son değerlendirmeyi aç</Button>
        </div>
      )}

      {isSunday(day) && <SundayNote key={day} day={day} onReview={onReview} />}

      <BackupNote key={current} goals={goals} onBackup={onBackup} />

      <div role="group" aria-label="Günün bölümü" className="mt-8 flex border-b border-rule">
        {(['morning', 'evening'] as const).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={phase === p}
            onClick={() => setPhase(p)}
            className={`-mb-px min-h-12 flex-1 border-b-2 ${
              phase === p ? 'border-pen font-medium text-pen' : 'border-transparent text-soft'
            }`}
          >
            {p === 'morning' ? 'Sabah' : 'Akşam'}
          </button>
        ))}
      </div>

      <DayPages key={`${day} ${goal.id}`} day={day} goal={goal} phase={phase} onEditGoal={onEditGoal} />
    </div>
  )
}

function BackupNote({ goals, onBackup }: { goals: Goal[]; onBackup: () => void }) {
  const [last, setLast] = useState<{ at: string | null } | null>(null)
  useEffect(() => {
    let live = true
    getLastBackup().then((at) => { if (live) setLast({ at }) }, () => {})
    return () => { live = false }
  }, [])
  if (!last || !backupDue(last.at, goals)) return null
  return (
    <div className="mt-6 rounded-lg bg-wash p-4">
      <p>{last.at ? 'Son yedeğinin üzerinden 7 günden fazla geçti.' : 'Günlüğünün henüz bir yedeği yok.'}</p>
      <Button kind="quiet" onClick={onBackup}>Yedek al</Button>
    </div>
  )
}

/** Offers the weekly review on Sundays until it has been started. */
function SundayNote({ day, onReview }: { day: DayKey; onReview: () => void }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    let live = true
    getReview(weekOf(day)).then(
      (r) => { if (live) setShow(!r || isBlankReview(r)) },
      () => {},
    )
    return () => { live = false }
  }, [day])
  if (!show) return null
  return (
    <div className="mt-6 rounded-lg bg-wash p-4">
      <p>Bugün pazar. Haftana kısaca bakmak için iyi bir gün.</p>
      <Button kind="quiet" onClick={onReview}>Haftama bak</Button>
    </div>
  )
}

function DayPages({
  day, goal, phase, onEditGoal,
}: { day: DayKey; goal: Goal; phase: Phase; onEditGoal: () => void }) {
  const { entry, change, status, retry } = useEntry(day, goal.id)

  if (status === 'unreadable') return <Unreadable retry={retry} />
  if (!entry) return null

  return (
    <div className="mt-10">
      {phase === 'morning' ? (
        <div className="space-y-12">
          <section className="border-l-2 border-pen pl-5">
            <p className="font-serif text-3xl leading-snug">Ben her gün {goal.identity} biriyim.</p>
            <dl className="mt-6 space-y-4">
              <div>
                <dt className="text-soft">Dileğim</dt>
                <dd className="font-serif text-xl">{goal.wish}</dd>
              </div>
              <div>
                <dt className="text-soft">Planım</dt>
                <dd className="font-serif text-xl"><PlanLine plan={goal.plan} /></dd>
              </div>
            </dl>
            {goal.status === 'active' && (
              <Button kind="quiet" onClick={onEditGoal}>Hedefi düzenle</Button>
            )}
          </section>
          <ActionFields entry={entry} change={change} />
          <PictureTimer
            action={entry.action}
            plan={goal.plan}
            done={entry.pictured}
            onDone={() => change({ pictured: true })}
          />
        </div>
      ) : (
        <div className="space-y-12">
          <section>
            <p className="text-soft">Bugünkü tek adımım</p>
            <p className="font-serif text-2xl leading-snug whitespace-pre-wrap">
              {entry.action.trim() || 'Bugün bir adım yazmadın, sorun değil. Ne yaptıysan onu yaz.'}
            </p>
          </section>
          <EveningFields entry={entry} change={change} obstacle={goal.obstacle} plan={goal.plan} />
        </div>
      )}
      <SaveStatus status={status} retry={retry} />
    </div>
  )
}
