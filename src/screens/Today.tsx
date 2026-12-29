import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui'
import { SaveStatus, Unreadable } from '../components/DayFields'
import { EveningFlow } from '../components/EveningFlow'
import { Moon, Sun } from '../components/icons'
import { MorningPlan } from '../components/MorningPlan'
import { TodayExtras } from '../components/TodayExtras'
import { StampCard } from '../components/Stamp'
import { backupDue } from '../lib/backup'
import { getAllEntries, getLastBackup, getReview } from '../lib/db'
import { goalFor } from '../lib/goals'
import { useNav } from '../lib/nav'
import { stampsFor } from '../lib/stamps'
import { useEntry } from '../lib/useEntry'
import {
  GOAL_DAYS, formatDay, goalDayNumber, isSunday, journalDay, phaseFor, weekOf, type DayKey, type Phase,
} from '../lib/dates'
import { isBlankReview, type Entry, type Goal } from '../lib/types'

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

  const { open } = useNav()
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
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl leading-tight">{formatDay(day)}</h1>
          <p className="text-soft">{progress}</p>
        </div>
        <button type="button" onClick={() => open('hard')} className="min-h-11 shrink-0 rounded-full bg-wash px-4 text-pen transition-transform active:scale-95">
          Zorlanıyorum
        </button>
      </header>

      {current !== day && (
        <div className="mt-6 rounded-2xl bg-wash p-4">
          <p>Artık {formatDay(current)}. Hâlâ {formatDay(day)} sayfasına yazıyorsun.</p>
          <Button kind="quiet" onClick={openCurrentDay}>Bugünü aç</Button>
        </div>
      )}

      {number >= GOAL_DAYS && goal.status === 'active' && (
        <div className="mt-6 rounded-2xl bg-wash p-4">
          <p>
            {number === GOAL_DAYS ? 'Bugün 28 gününün son günü.' : 'Yeni bir hedefe hazır olduğunda başlayabilirsin.'}
          </p>
          <Button kind="quiet" onClick={onFinalReview}>Son değerlendirmeyi aç</Button>
        </div>
      )}

      <div role="group" aria-label="Günün bölümü" className="mt-5 flex rounded-xl bg-wash p-1">
        {(['morning', 'evening'] as const).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={phase === p}
            onClick={() => setPhase(p)}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg ${
              phase === p ? 'bg-raised font-medium text-pen shadow-card' : 'text-soft'
            }`}
          >
            {p === 'morning' ? <><Sun />Sabah</> : <><Moon />Akşam</>}
          </button>
        ))}
      </div>

      <DayPages
        key={`${day} ${goal.id}`}
        day={day} goal={goal} phase={phase} onPhase={setPhase} onEditGoal={onEditGoal}
      />

      {isSunday(day) && <SundayNote key={`sunday ${day}`} day={day} onReview={onReview} />}
      <BackupNote key={`backup ${current}`} goals={goals} onBackup={onBackup} />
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
    <div className="mt-6 rounded-2xl bg-wash p-4">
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
    <div className="mt-6 rounded-2xl bg-wash p-4">
      <p>Bugün pazar. Haftana kısaca bakmak için iyi bir gün.</p>
      <Button kind="quiet" onClick={onReview}>Haftama bak</Button>
    </div>
  )
}

function DayPages({
  day, goal, phase, onPhase, onEditGoal,
}: { day: DayKey; goal: Goal; phase: Phase; onPhase: (p: Phase) => void; onEditGoal: () => void }) {
  const { entry, change, status, retry } = useEntry(day, goal.id)
  const [others, setOthers] = useState<Entry[]>([])
  // "Yaptım" in the daytime skips the first evening question.
  const [justDid, setJustDid] = useState(false)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    let live = true
    // Only for stamps and suggestions, so the page still works without them.
    getAllEntries().then((all) => { if (live) setOthers(all.filter((e) => e.date !== day)) }, () => {})
    return () => { live = false }
  }, [day])

  if (status === 'unreadable') return <Unreadable retry={retry} />
  if (!entry) return null

  const stamps = stampsFor([...others, { ...entry, date: day, goalId: goal.id, updatedAt: '' }], goal.id)

  return (
    <div className="mt-5">
      {phase === 'morning' ? (
        <MorningPlan
          day={day} goal={goal} entry={entry} change={change} others={others}
          onEditGoal={onEditGoal}
          onDid={() => {
            if (entry.did === null) {
              change({ did: 'yes' })
              setJustDid(true)
            }
            onPhase('evening')
          }}
        />
      ) : (
        <EveningFlow
          goal={goal} entry={entry} change={change} skipFirst={justDid}
          stampNumber={stamps.findIndex((e) => e.date === day)}
          onStep={setClosing}
          onClosed={() => setJustDid(false)}
        />
      )}
      <SaveStatus status={status} retry={retry} />
      {(phase === 'morning' || !closing) && (
        <>
          <TodayExtras day={day} goal={goal} entries={others} evening={phase === 'evening'} />
          <div className="mt-4"><StampCard stamps={stamps} /></div>
        </>
      )}
    </div>
  )
}
