import { useEffect, useRef, useState } from 'react'
import { Card } from '../components/Page'
import { Button } from '../components/ui'
import { SaveStatus, Unreadable } from '../components/DayFields'
import { EveningFlow, type EveningStep } from '../components/EveningFlow'
import { FinishCard } from '../components/FinishCard'
import { Moon, Sun } from '../components/icons'
import { MorningPlan } from '../components/MorningPlan'
import { HabitsCard, TodayExtras, type Reminders } from '../components/TodayExtras'
import { WatchCard } from '../components/WatchCard'
import { Scene } from '../components/Scene'
import { StampCard } from '../components/Stamp'
import { RunningNote } from '../components/RunningNote'
import { TomorrowCard } from '../components/TomorrowCard'
import { Yesterday } from '../components/Yesterday'
import { WidgetLink } from '../components/WidgetLink'
import { useWidgetHabits, useWidgetHealth, useWidgetWatch } from '../lib/useWatch'
import { pastFor, widgetNews } from '../lib/widget'
import { WelcomeBack, hasBeenAway } from '../components/WelcomeBack'
import { backupDue } from '../lib/backup'
import { getAllEntries, getLastBackup, getReview, updateGoal } from '../lib/db'
import { activeGoal, goalFor } from '../lib/goals'
import { useNav } from '../lib/nav'
import { isStamped, stampNumbers, stampsFor } from '../lib/stamps'
import { useSeen } from '../lib/seen'
import { useStore } from '../lib/store'
import { useEntries } from '../lib/useEntries'
import { useEntry } from '../lib/useEntry'
import {
  dayParts,
  GOAL_DAYS, addDays, formatDay, goalDayNumber, isSunday, journalDay, phaseFor, weekOf, type DayKey, type Phase,
} from '../lib/dates'
import { isBlankReview, type Entry, type Goal } from '../lib/types'

const IDLE_BEFORE_MOVING_ON = 30 * 60_000

export function Today({
  goals, onEditGoal, onGoalChange, onReview, onFinalReview, onBackup,
}: {
  goals: Goal[]
  onEditGoal: () => void
  onGoalChange: () => void
  onReview: () => void
  onFinalReview: () => void
  onBackup: () => void
}) {
  // The open day stays put while you write, even past the 3am changeover.
  const [day, setDay] = useState<DayKey>(() => journalDay())
  const [phase, setPhase] = useState<Phase>(() => phaseFor())
  const [current, setCurrent] = useState<DayKey>(day)
  const [clock, setClock] = useState<Phase>(phase)
  const lastTouched = useRef(Date.now())

  const openCurrentDay = () => {
    const now = journalDay()
    setDay(now)
    setCurrent(now)
    setPhase(phaseFor())
    setClock(phaseFor())
    lastTouched.current = Date.now()
  }

  useEffect(() => {
    const look = () => {
      setCurrent(journalDay())
      setClock(phaseFor())
    }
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
  const backup = useBackupDue(goals, current)
  const sunday = useSundayReview(day)
  const { entries } = useEntries()
  const goal = goalFor(goals, day)
  if (!goal) return null

  const number = goalDayNumber(goal.startDate, day)
  const coming = activeGoal(goals)
  const sealed = stampsFor(entries ?? [], goal.id).length
  const progress =
    number < 1
      ? `28 günün başlangıcı ${dayParts(goal.startDate).date}`
      : number > GOAL_DAYS
        ? '28 günün tamamlandı'
        : `${GOAL_DAYS} günün ${number}. günü`

  return (
    <div onInput={() => (lastTouched.current = Date.now())} onClick={() => (lastTouched.current = Date.now())}>
      <div className="relative isolate -mx-5 -mt-[max(2rem,env(safe-area-inset-top))] px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-26">
      <Scene stars={sealed} />
      <header>
        <div className="flex items-center justify-between gap-4">
        <h1 aria-label={formatDay(day)} className="font-serif text-4xl leading-tight">{dayParts(day).date}</h1>
        <button type="button" onClick={() => open('hard')} className="min-h-11 shrink-0 rounded-full bg-wash px-4 text-pen transition-transform active:scale-95">
          Zorlanıyorum
        </button>
        </div>
        <p className="text-soft">{dayParts(day).weekday}, <span>{progress}</span></p>
      </header>
      </div>

      {current !== day && (
        <div className="mt-6 rounded-2xl bg-wash p-4">
          <p>Artık {formatDay(current)}. Hâlâ {formatDay(day)} sayfasına yazıyorsun.</p>
          <Button kind="quiet" onClick={openCurrentDay}>Bugünü aç</Button>
        </div>
      )}

      {coming && coming.id !== goal.id && coming.startDate > day && (
        <p className="my-4 rounded-2xl bg-wash p-4 break-words">Yeni hedefin {formatDay(coming.startDate)} günü başlıyor: <span className="font-serif">{coming.wish}</span></p>
      )}

      <div role="group" aria-label="Günün bölümü" className="flex rounded-xl bg-wash p-1">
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
        day={day} goal={goal} nextGoal={goalOn(goals, addDays(day, 1))} number={number} late={clock === 'evening' || current !== day} phase={phase} onPhase={setPhase} onEditGoal={onEditGoal} onGoalChange={onGoalChange} onFinalReview={onFinalReview}
        kin={(g) => goals.filter((x) => x.id === g.id || x.wish.trim() === g.wish.trim()).map((x) => x.id)}
        reminders={{ backup, sunday, onBackup, onReview }}
      />
    </div>
  )
}

/** The goal a day is planned for: its own, or the one about to begin. None once the 28 days are over. */
function goalOn(goals: Goal[], day: DayKey): Goal | null {
  const goal = goalFor(goals, day)
  const number = goal ? goalDayNumber(goal.startDate, day) : 0
  return number <= GOAL_DAYS ? goal : null
}

/** What to say about backing up, or null when nothing is due. */
function useBackupDue(goals: Goal[], day: DayKey): string | null | undefined {
  const [last, setLast] = useState<{ at: string | null } | null>(null)
  useEffect(() => {
    let live = true
    getLastBackup().then((at) => { if (live) setLast({ at }) }, () => { if (live) setLast({ at: new Date().toISOString() }) })
    return () => { live = false }
  }, [day])
  if (!last) return undefined
  if (!backupDue(last.at, goals)) return null
  return last.at ? 'Son yedeğinin üzerinden 7 günden fazla geçti.' : 'Günlüğünün henüz bir yedeği yok.'
}

/** Offers the weekly review on Sundays until it has been started. */
function useSundayReview(day: DayKey): boolean | undefined {
  const [show, setShow] = useState<boolean>()
  useEffect(() => {
    let live = true
    setShow(isSunday(day) ? undefined : false)
    if (isSunday(day)) getReview(weekOf(day)).then((r) => { if (live) setShow(!r || isBlankReview(r)) }, () => { if (live) setShow(false) })
    return () => { live = false }
  }, [day])
  return show
}

function DayPages({
  day, goal, nextGoal, kin, number, late, phase, onPhase, onEditGoal, onGoalChange, onFinalReview, reminders,
}: {
  day: DayKey; goal: Goal; nextGoal: Goal | null; /** This goal and earlier ones with the same wish. */ kin: (goal: Goal) => string[]; number: number; late: boolean; phase: Phase; onPhase: (p: Phase) => void
  onEditGoal: () => void; onGoalChange: () => void; onFinalReview: () => void; reminders: Reminders
}) {
  const store = useStore()
  const onWidget = useWidgetWatch(day)
  const habitsThere = useWidgetHabits(day)
  const healthThere = useWidgetHealth(day)
  const { entry, change, status, retry } = useEntry(day, goal.id)
  const tomorrow = addDays(day, 1)
  const next = useEntry(tomorrow, nextGoal?.id ?? goal.id)
  const [others, setOthers] = useState<Entry[]>([])
  // "Yaptım" answers the first evening question.
  const [justDid, setJustDid] = useState<'quick' | 'full' | null>(null)
  const [failed, setFailed] = useState(false)
  const [asking, setAsking] = useState<EveningStep>('closed')
  // Yesterday had a step but no evening. Kept while the page is open, so answering doesn't take the card away.
  const [missed, setMissed] = useState<DayKey | null>(null)
  const [yesterdayOpen, setYesterdayOpen] = useState(true)
  const { hide } = useSeen()
  const yesterday = useEntry(addDays(day, -1), others.find((e) => e.date === addDays(day, -1))?.goalId ?? goal.id)

  useEffect(() => {
    let live = true
    // Only for stamps and suggestions, so the page still works without them.
    getAllEntries().then((all) => {
      if (!live) return
      setOthers(all.filter((e) => e.date !== day))
      const before = all.find((e) => e.date === addDays(day, -1))
      const put = store.of('seen').some((s) => s.hidden.some((h) => h.text === `evening-${before?.date}`))
      setMissed(before && before.did === null && before.action.trim() && !put ? before.date : null)
    }, () => {})
    return () => { live = false }
  }, [day])

  if (status === 'unreadable') return <Unreadable retry={retry} />
  if (!entry) return null

  const stamps = stampsFor([...others, { ...entry, date: day, goalId: goal.id, updatedAt: '' }], goal.id)

  const small = store.all.filter((r) => r.date === day && (r.type === 'check' || (r.type === 'mission' && r.done))).length
  const back = goal.status === 'active' && number >= 1 && (number > 1 || stamps.length > 0) && number < GOAL_DAYS && entry.did === null && hasBeenAway(others, store.all, day)
  const evening = phase === 'evening'
  const closed = evening && asking === 'closed' && entry.did !== null
  // The end of the 28 days waits until today's questions are over, and never stands before today's step.
  const finish = number >= GOAL_DAYS && goal.status === 'active' && !(evening && asking === 'open')
    && <div className="my-4"><FinishCard goal={goal} stamps={stamps} lastDay={number === GOAL_DAYS} written={entry.did !== null} onFinalReview={onFinalReview} /></div>
  const before = !evening && number > GOAL_DAYS

  return (
    <div className="mt-5">
      <RunningNote />
      {before && finish}
      {missed && !back && !evening && (
        <div className="mb-4">
          <Yesterday
            {...yesterday} open={yesterdayOpen} setOpen={setYesterdayOpen} number={stampNumbers(others).get(missed)} onHide={() => { hide(`evening-${missed}`, day); setMissed(null) }}
            onAnswer={(e) => setOthers((all) => all.map((o) => (o.date === missed ? { ...o, ...e } : o)))}
          />
        </div>
      )}
      {back && asking !== 'open' && (
        <div className="mb-4">
          <WelcomeBack
            stamps={stamps.length} day={day} garden={store.of('check').length > 0} number={number}
            onRestart={() => void updateGoal(goal.id, { startDate: day, firstDate: goal.firstDate ?? goal.startDate }).then(onGoalChange, () => setFailed(true))}
          />
          {failed && <p role="alert" className="mt-2 text-alert">Kaydedilemedi. Lütfen tekrar dene.</p>}
        </div>
      )}
      {phase === 'morning' ? (
        <MorningPlan
          day={day} goal={goal} kin={kin(goal)} entry={entry} change={change} others={others} onWish={onFinalReview}
          ideas={[...store.of('compass'), ...store.of('thought')].filter((t) => t.done && t.step.trim() && t.date >= addDays(day, -3) && t.date <= day && !others.some((e) => e.date >= t.date && e.action.trim() === t.step.trim())).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt)).map((t) => t.step.trim()).slice(-1)}
          onEditGoal={onEditGoal}
          onDid={() => {
            if (entry.did === null) {
              change({ did: 'yes' })
              // In the evening the other questions are worth asking straight away.
              setJustDid(late ? 'full' : 'quick')
            }
            onPhase('evening')
          }}
        />
      ) : (
        <EveningFlow
          goal={goal} entry={entry} change={change} just={justDid} late={late}
          stampNumber={stamps.findIndex((e) => e.date === day)}
          small={small} onStep={setAsking}
          onClosed={() => setJustDid(null)}
        />
      )}
      <SaveStatus status={status} retry={retry} />
      {(entry.action.trim() || entry.did !== null || onWidget || habitsThere?.length) && !(evening && asking === 'open') && next.status !== 'unreadable' && next.entry && (
        <WidgetLink news={widgetNews(goal, day, entry, stamps.length, nextGoal && next.entry, undefined, nextGoal, onWidget, { past: pastFor(others, day), habits: habitsThere, health: healthThere })} />
      )}
      {!before && finish}
      {goal.status === 'active' && goal.finalReview?.reached === 'yes' && number < GOAL_DAYS && !(evening && asking === 'open') && (
        <div className="my-4">
          <Card tone="wash">
            <h2 className="font-serif text-xl">Dileğin gerçekleşti</h2>
            <p className="mt-1">Hazır olduğunda yeni bir hedef seçebilirsin. Acelesi yok, adımların o zamana kadar burada sürer.</p>
            <Button kind="quiet" onClick={onFinalReview}>Yeni hedefimi seç</Button>
          </Card>
        </div>
      )}
      {evening && asking === 'open' ? null : back || (evening && asking === 'first') ? (
        <div className="mt-4 space-y-4"><WatchCard day={day} place="top" /><HabitsCard day={day} evening={evening} /><WatchCard day={day} place="bottom" /></div>
      ) : (
        <>
          <TodayExtras
            tomorrow={closed && late && nextGoal && next.entry && next.entry.did === null && (
              <div>
                <TomorrowCard day={day} today={entry} entry={next.entry} change={next.change} others={others} goalIds={kin(nextGoal)} same={nextGoal.id === goal.id} quiet={entry.did === 'no'} />
                {next.status === 'failed' && <SaveStatus status={next.status} retry={next.retry} />}
              </div>
            )}
            calm={!evening && others.some((e) => e.date === missed && e.did === null)} closed={closed} day={day} goal={goal} entries={others.filter((e) => e.date < day)} evening={evening} light={evening && entry.did === 'no'} reminders={reminders} />
          {/* The page itself waits under İlerleme, and comes here when a row has just been filled. */}
          {(stamps.length === 0 || (closed && entry.did !== 'no' && stamps.length % 7 === 0)) && <div className="mt-4"><StampCard stamps={stamps} earlier={others.filter((e) => e.goalId !== goal.id && isStamped(e)).length} /></div>}
        </>
      )}
    </div>
  )
}
