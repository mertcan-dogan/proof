import { useState } from 'react'
import { CHAPTER, traitOf } from '../content/traits'
import { courseOf } from '../content/courses'
import { nudgeFor } from '../lib/coach'
import { GOAL_DAYS, addDays, goalDayNumber, type DayKey } from '../lib/dates'
import { currentFocus, doneMissions, openMission } from '../lib/growth'
import { useNav } from '../lib/nav'
import { useSeen } from '../lib/seen'
import { useStore } from '../lib/store'
import type { Entry, Goal } from '../lib/types'
import { GoodCard, QuestionCard } from '../screens/Self'
import { HabitList, habitsFor } from './HabitList'
import { Path } from './icons'
import { Card, Row } from './Page'
import { allProofs } from '../lib/proofs'
import { proofFromBefore } from '../lib/story'
import { TargetCard } from './Target'
import { TraitIcon } from './TraitIcon'
import { Button } from './ui'

/** What sits under the day's one step. Nothing appears here until it has been started. */
export function TodayExtras({ day, goal, entries, evening }: { day: DayKey; goal: Goal; entries: Entry[]; evening: boolean }) {
  const store = useStore()
  const { open } = useNav()
  const { hide } = useSeen()
  // Evening habits wait for the evening. In the evening everything can still be ticked.
  const all = habitsFor(store.of('habit'), day)
  const order = evening ? ['evening', 'any', 'morning'] : ['morning', 'any']
  const habits = order.flatMap((when) => all.filter((h) => h.when === when))
  const checks = store.of('check')
  const isDone = (id: string) => checks.some((c) => c.habitId === id && c.date === day)
  const waiting = all.filter((h) => !habits.includes(h) && !isDone(h.id)).length
  const left = habits.filter((h) => !isDone(h.id)).length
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
  const stop = run && course && lesson && (run.days.at(-1)?.date ?? run.date) >= addDays(day, -14)
    ? { id: course.id, title: `Sıradaki durak: ${lesson.title}`, note: `${course.name}, ${run.days.length} / ${course.lessons.length}` } : null
  const nudge = nudgeFor(entries, store.all, day)
  const memory = evening ? null : proofFromBefore(allProofs(entries, store.all).filter((p) => !p.id.startsWith('target:')), day)

  return (
    <div className="mt-4 space-y-4">
      {goalDayNumber(goal.startDate, day) >= 1 && goalDayNumber(goal.startDate, day) <= GOAL_DAYS && <TargetCard goal={goal} day={day} />}

      {habits.length > 0 && (
        <Card>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-2xl">Alışkanlıkların</h2>
            {left === 0 && <p className="text-leaf-ink">Hepsi tamam</p>}
          </div>
          <HabitList day={day} habits={habits} showPlants />
          {left >= 2 && <Button kind="quiet" onClick={() => open('routine', `${day} ${evening ? 'evening' : 'morning'}`)}>Sırayla yap</Button>}
          {waiting > 0 && <p className="border-t border-rule pt-3 text-sm text-soft">Akşam için {waiting} alışkanlığın daha var.</p>}
        </Card>
      )}

      {((focus && trait) || stop) && (
        <Card rows className="divide-y divide-rule">
          <h2 className="sr-only">Bugün için</h2>
          {focus && trait && <Row
            icon={<TraitIcon id={trait.id} />}
            title={mission ? mission.text : count >= CHAPTER ? `${trait.name} bölümünü tamamla` : doneToday ? `Bugün ${trait.identity} biriydin` : `Bir ${trait.name.toLocaleLowerCase('tr')} görevi seç`}
            note={`${trait.name}, ${Math.min(count, CHAPTER)} / ${CHAPTER}`}
            onClick={() => open('mission', focus.id)}
          />}
          {stop && <Row icon={<Path />} title={stop.title} note={stop.note} onClick={() => open('course', stop.id)} />}
        </Card>
      )}

      {evening && <EveningCard day={day} />}

      {nudge && (
        <Card tone="wash" key={nudge.id}>
          <h2 className="font-serif text-xl leading-tight break-words">{nudge.title}</h2>
          <p className="mt-1 break-words">{nudge.text}</p>
          <div className="mt-1 flex flex-wrap justify-between gap-x-6">
            <Button kind="quiet" onClick={() => open(nudge.page, nudge.target)}>{nudge.button}</Button>
            <button type="button" onClick={() => hide(nudge.id)} className="min-h-12 text-soft">Şimdi değil</button>
          </div>
        </Card>
      )}

      {!nudge && memory && (
        <Card tone="wash">
          <p className="text-soft">{memory.ago}{memory.proof.from && `, ${memory.proof.from}`}</p>
          <p className="mt-1 font-serif text-xl leading-snug break-words whitespace-pre-wrap">{memory.proof.text}</p>
        </Card>
      )}
    </div>
  )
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
