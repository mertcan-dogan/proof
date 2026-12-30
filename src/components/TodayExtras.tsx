import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CHAPTER, traitOf } from '../content/traits'
import { courseOf } from '../content/courses'
import { nudgeFor } from '../lib/coach'
import { GOAL_DAYS, addDays, goalDayNumber, weekOf, type DayKey } from '../lib/dates'
import { currentFocus, doneMissions, openMission } from '../lib/growth'
import { useNav } from '../lib/nav'
import { useSeen } from '../lib/seen'
import { useStore } from '../lib/store'
import { hasNewestCode, lastNews } from '../lib/widget'
import type { Entry, Goal } from '../lib/types'
import { GoodCard, QuestionCard } from '../screens/Self'
import { HabitList, habitsFor } from './HabitList'
import { CourseIcon } from './CourseIcon'
import { Card, Row } from './Page'
import { TargetCard, targetFor } from './Target'
import { TraitIcon } from './TraitIcon'
import { WatchCard } from './WatchCard'
import { Button } from './ui'

/** Today's habits for this half of the day, or nothing when there are none. */
export function HabitsCard({ day, evening }: { day: DayKey; evening: boolean }) {
  const store = useStore()
  const { open } = useNav()
  // Evening habits wait for the evening. In the evening everything can still be ticked.
  const all = habitsFor(store.of('habit'), day)
  const order = evening ? ['evening', 'any', 'morning'] : ['morning', 'any']
  const habits = order.flatMap((when) => all.filter((h) => h.when === when))
  const checks = store.of('check')
  const isDone = (id: string) => checks.some((c) => c.habitId === id && c.date === day)
  const waiting = all.filter((h) => !habits.includes(h) && !isDone(h.id)).length
  const left = habits.filter((h) => !isDone(h.id)).length
  if (!habits.length) return null
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-2xl">Alışkanlıkların</h2>
        {left === 0 && <p className="text-leaf-ink">Hepsi tamam</p>}
      </div>
      <HabitList day={day} habits={habits} showPlants evening={evening} />
      {left >= 2 && <Button kind="quiet" onClick={() => open('routine', `${day} ${evening ? 'evening' : 'morning'}`)}>Sırayla yap</Button>}
      {waiting > 0 && <p className="border-t border-rule pt-3 text-sm text-soft">Akşam için {waiting} alışkanlığın daha var.</p>}
    </Card>
  )
}

export interface Reminders { /** Undefined until it is known. */ backup: string | null | undefined; sunday: boolean | undefined; onBackup: () => void; onReview: () => void }

/** What sits under the day's one step. Nothing appears here until it has been started. */
export function TodayExtras({ day, goal, entries, evening, closed, light, calm, tomorrow, reminders }: {
  day: DayKey; goal: Goal; entries: Entry[]; evening: boolean; /** The evening's questions are behind them. */ closed: boolean; /** A hard day is over: nothing more is asked. */ light: boolean; /** Something else already asks for an answer. */ calm: boolean; tomorrow: ReactNode; reminders: Reminders
}) {
  const store = useStore()
  const { open } = useNav()
  // In the first days the goal itself has only just been written.
  const number = goalDayNumber(goal.startDate, day)
  const focus = currentFocus(store.of('focus'))
  const trait = focus && traitOf(focus.trait)
  const missions = store.of('mission')
  const mission = focus && openMission(missions, focus.id)
  const count = focus ? doneMissions(missions, focus.id).length : 0
  const doneToday = focus && missions.some((m) => m.focusId === focus.id && m.done && m.date === day)
  const run = store.of('course').filter((c) => !c.endedAt).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const course = run && courseOf(run.course)
  const lesson = run && run.days.at(-1)?.date !== day ? course?.lessons[run.days.length] : undefined
  // A walk that has been left alone for two weeks stops asking.
  const stop = !evening && run && course && lesson && (run.days.at(-1)?.date ?? run.date) >= addDays(day, -14)
    ? { id: course.id, title: `Sıradaki durak: ${lesson.title}`, note: `${course.name}, ${run.days.length} / ${course.lessons.length}` } : null
  // The evening is for closing the day: only what was already begun is shown.
  const character = focus && trait && (!evening || mission || doneToday)
  const target = !light && (number > 3 || targetFor(store.of('target'), goal.id, weekOf(day))) && number <= GOAL_DAYS && <TargetCard key={day} goal={goal} day={day} />
  // Once the day is closed, only what is still open stays in sight.
  const ticked = !habitsFor(store.of('habit'), day).some((h) => !store.of('check').some((c) => c.habitId === h.id && c.date === day))
  const rows = !light && (character || stop) && (
    <Card rows className="divide-y divide-rule">
      <h2 className="sr-only">Bugün için</h2>
      {character && <Row
        icon={<TraitIcon id={trait.id} />}
        title={mission ? mission.text : count >= CHAPTER ? `${trait.name} bölümünü tamamla` : doneToday ? `Bugün ${trait.identity} biriydin` : `Bir ${trait.name.toLocaleLowerCase('tr')} görevi seç`}
        note={mission?.when?.trim() || `${trait.name}, ${Math.min(count, CHAPTER)} / ${CHAPTER}`}
        onClick={() => open('mission', focus.id)}
      />}
      {stop && <Row icon={<CourseIcon id={stop.id} />} title={stop.title} note={stop.note} onClick={() => open('course', stop.id)} />}
    </Card>
  )
  return (
    <div className="space-y-4">
      {!closed && target}
      {!closed && <WatchCard day={day} place="top" />}

      {!(closed && ticked) && <HabitsCard day={day} evening={evening} />}
      {tomorrow}
      {!closed && rows}
      {/* The card was asked for, so it is never folded away. */}
      {closed ? <WatchCard day={day} /> : <WatchCard day={day} place="bottom" />}

      {!light && !calm && <Suggestion day={day} goal={goal} entries={entries} reminders={reminders} />}

      {evening && <More>{target}{closed && rows}{closed && ticked && <HabitsCard day={day} evening />}<EveningCard day={day} /></More>}
    </div>
  )
}

const OPEN = 'proof-evening-more'

/** The day is closed. What can still be written waits behind one line, open for those who like it open. */
function More({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(OPEN) === '1' } catch { return false } })
  const toggle = () => {
    setOpen(!open)
    try { localStorage.setItem(OPEN, open ? '0' : '1') } catch { /* Folded again next time. */ }
  }
  return (
    <section>
      <button type="button" aria-expanded={open} onClick={toggle} className="flex min-h-12 w-full items-center justify-between font-medium text-pen">
        Biraz daha yaz<span aria-hidden className={`font-serif text-2xl text-soft transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
      </button>
      {open && <div className="mt-1 animate-rise space-y-4">{children}</div>}
    </section>
  )
}

const SHOWN = 'proof-shown'
const shownOn = (): Record<string, DayKey[]> => { try { return JSON.parse(localStorage.getItem(SHOWN) ?? '{}') } catch { return {} } }

/** Seen on three days without an answer, a card rests for a week and lets another one speak. */
const resting = (id: string, day: DayKey) => {
  const days = (shownOn()[id] ?? []).filter((d) => d < day)
  return days.length >= 3 && days.at(-1)! > addDays(day, -7)
}
function Shown({ id, day }: { id: string; day: DayKey }) {
  useEffect(() => {
    try {
      const all = shownOn(), days = all[id] ?? []
      if (days.includes(day)) return
      localStorage.setItem(SHOWN, JSON.stringify({ ...all, [id]: days.length >= 3 || (days.length && days.at(-1)! < addDays(day, -7)) ? [day] : [...days, day] }))
    } catch { /* It simply keeps being shown. */ }
  }, [id, day])
  return null
}

/** An answer starts the counting anew. */
const answered = (id: string) => {
  try {
    const { [id]: _, ...rest } = shownOn()
    localStorage.setItem(SHOWN, JSON.stringify(rest))
  } catch { /* Nothing was counted. */ }
}

/** At most one card a day asks for something. What belongs to this very day comes first. */
function Suggestion({ day, goal, entries, reminders: r }: { day: DayKey; goal: Goal; entries: Entry[]; reminders: Reminders }) {
  const store = useStore()
  const { open } = useNav()
  const { hide } = useSeen()
  const hidden = store.of('seen').flatMap((s) => s.hidden)
  const away = (id: string, days: number) => hidden.some((h) => h.text === id && h.date > addDays(day, -days))
  // Worked out just after a tap has been shown, so ticking a habit stays instant.
  const records = useDeferredValue(store.all)
  const nudge = useMemo(() => nudgeFor(entries, records, day, goal, (id) => resting(id, day)), [entries, records, day, goal])

  const ask = (id: string, title: string, text: string, button: string, go: () => void) => (
    <Card tone="wash" key={id}>
      <Shown id={id} day={day} />
      <h2 className="font-serif text-xl leading-tight break-words">{title}</h2>
      <p className="mt-1 break-words">{text}</p>
      <div className="mt-1 flex flex-wrap justify-between gap-x-6">
        <Button kind="quiet" onClick={() => { answered(id); go() }}>{button}</Button>
        <button type="button" onClick={() => { answered(id); hide(id, day) }} className="min-h-12 text-soft">Şimdi değil</button>
      </div>
    </Card>
  )
  // A reminder is offered once and an insight shown once, whichever way it is answered.
  const offer = nudge && ask(nudge.id, nudge.title, nudge.text, nudge.button, () => { if (nudge.id === 'new-reminder' || nudge.id.startsWith('insight-')) hide(nudge.id, day); open(nudge.page, nudge.target) })
  // What was promised for today comes before what can wait. An older promise lets Sunday go first.
  if (r.sunday === undefined || r.backup === undefined) return null
  const looksBack = r.sunday && !away('sunday', 1)
  if (nudge?.due && (nudge.due === day || !looksBack)) return offer
  if (looksBack) return ask('sunday', 'Bugün pazar', 'Haftana kısaca bakmak için iyi bir gün.', 'Haftama bak', r.onReview)
  if (lastNews() !== null && !hasNewestCode() && !away('widget-code-9', 365)) return ask('widget-code-9', 'Tam sayfa widget’ın hazır', 'Kodu bir kez yapıştır: halkaların, kalan günlerin, sayıların ve sözün tek yerde.', 'Nasıl yapılır', () => open('widget'))
  if (r.backup && !away('backup', 7) && !resting('backup', day)) return ask('backup', 'Günlüğünün yedeğini al', r.backup, 'Yedek al', r.onBackup)
  return offer
}

const LIKES = 'proof-evening'

/** One optional thing to write in the evening. The phone remembers which kind is preferred. */
function EveningCard({ day }: { day: DayKey }) {
  const [kind, setKind] = useState<string>(() => {
    try { return localStorage.getItem(LIKES) ?? 'question' } catch { return 'question' }
  })
  const pick = (k: string) => {
    setKind(k)
    try { localStorage.setItem(LIKES, k) } catch { /* Asked again next time. */ }
  }
  return (
    <Card>
      <div role="group" aria-label="İsteğe bağlı" className="-mt-2 mb-3 flex gap-5">
        {([['question', 'Günün sorusu'], ['good', 'Üç iyi şey']] as const).map(([id, name]) => (
          <button key={id} type="button" aria-pressed={kind === id} onClick={() => pick(id)} className={`min-h-11 border-b-2 ${kind === id ? 'border-pen font-medium text-pen' : 'border-transparent text-soft'}`}>{name}</button>
        ))}
      </div>
      {kind === 'good' ? <GoodCard day={day} /> : <QuestionCard day={day} />}
    </Card>
  )
}
