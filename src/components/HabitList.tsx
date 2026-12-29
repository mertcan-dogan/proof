import { addDays, type DayKey } from '../lib/dates'
import { checkId, inOrder, isDue, stageOf, stages, times, timesDone, type Check, type Habit } from '../lib/habits'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { useCelebrate } from './Celebrate'
import { Plant } from './Plant'

/** The day's habits, each done with one tap. */
export function HabitList({ day, habits, showPlants, evening, week }: { day: DayKey; habits: Habit[]; showPlants?: boolean; evening?: boolean; /** With what was done in the last seven days. */ week?: boolean }) {
  return (
    <ul className="divide-y divide-rule">
      {habits.map((h) => <HabitRow key={h.id} habit={h} day={day} showPlant={showPlants} evening={evening} week={week} />)}
    </ul>
  )
}

export function habitsFor(all: Habit[], day: DayKey) {
  return inOrder(all.filter((h) => !h.archived && isDue(h, day)))
}

export function useMark() {
  const store = useStore()
  const celebrate = useCelebrate()
  return (habit: Habit, day: DayKey, size: 'tiny' | 'full' | null) => {
    const id = checkId(habit.id, day)
    const checks = store.of('check')
    const count = checks.filter((c) => c.habitId === habit.id).length
    const before = checks.find((c) => c.id === id)
    if (size === null) return store.remove(id)
    if (before) return store.patch(before, { size })
    store.add('check', { habitId: habit.id, size }, { id, date: day })
    const stage = stageOf(count + 1)
    if (stage > stageOf(count)) {
      celebrate({
        art: <Plant kind={habit.plant} stage={stage} className="size-16 animate-grow" />,
        title: stages[stage]!.name,
        text: habit.kind === 'quit' ? `“${habit.name}”: uzak durdukça büyüyor. ${timesDone(habit, count + 1)}.` : `“${habit.name}” büyüdü. ${timesDone(habit, count + 1)}.`,
      })
    }
  }
}

function HabitRow({ habit, day, showPlant, evening, week }: { habit: Habit; day: DayKey; showPlant?: boolean; evening?: boolean; week?: boolean }) {
  const store = useStore()
  const mark = useMark()
  const { open } = useNav()
  const checks = store.of('check').filter((c) => c.habitId === habit.id)
  const done = checks.find((c) => c.date === day)
  const tiny = habit.kind === 'build' ? habit.tiny.trim() : ''
  // Late in the day the small version helps more than the cue that has passed.
  const quit = habit.kind === 'quit'
  const help = quit && evening ? '' : quit && habit.tiny.trim() ? `İstek gelirse: ${habit.tiny.trim()}` : evening && tiny ? `Küçük hâli de yeter: ${tiny}` : habit.anchor.trim()
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        {showPlant && <Plant kind={habit.plant} stage={stageOf(checks.length)} close className="size-12 shrink-0" />}
        <button type="button" onClick={() => open('habit', habit.id)} className="min-h-12 min-w-0 flex-1 text-left">
          <span className={`block break-words ${done ? 'text-soft' : 'font-medium'}`}>{habit.name}</span>
          {!done && help && <span className="block text-sm break-words text-soft">{help}</span>}
          {habit.kind === 'quit' && <span className={`block text-sm ${done ? 'text-leaf-ink' : 'text-soft'}`}>{done ? 'Uzak durdum' : 'Uzak durduysan işaretle'}</span>}
          {week && <LastDays habit={habit} day={day} checks={checks} />}
        </button>
        <button
          type="button"
          aria-pressed={!!done}
          aria-label={habit.kind === 'quit' ? `${habit.name}: bugün uzak durdum` : `${habit.name}: yaptım`}
          onClick={() => mark(habit, day, done ? null : 'full')}
          className={`grid size-12 shrink-0 place-items-center rounded-full border-2 transition-transform active:scale-90 ${
            done ? 'border-leaf bg-leaf text-raised' : 'border-edge'
          }`}
        >
          {done && (
            <svg key={done.createdAt} viewBox="0 0 24 24" aria-hidden className="size-7 animate-grow" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5.500 12.500l4.500 4.500 8.500-9.500" />
            </svg>
          )}
        </button>
      </div>
      {done && tiny && (
        <div role="group" aria-label="Ne kadarını yaptın?" className="mt-2 flex animate-rise gap-2 text-sm">
          {([['full', 'Tamamı'], ['tiny', `Küçük hâli: ${tiny}`]] as const).map(([size, label]) => (
            <button
              key={size} type="button" aria-pressed={done.size === size} onClick={() => mark(habit, day, size)}
              className={`min-h-11 rounded-2xl px-4 py-1.5 break-words ${size === 'full' ? 'shrink-0' : 'min-w-0'} ${done.size === size ? 'bg-wash font-medium text-pen' : 'text-soft'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </li>
  )
}

/** Seven dots, today last. A day without a mark is only a paler dot. */
function LastDays({ habit, day, checks }: { habit: Habit; day: DayKey; checks: Check[] }) {
  const days = Array.from({ length: 7 }, (_, i) => checks.find((c) => c.date === addDays(day, i - 6))?.size ?? null)
  return (
    <span className="mt-1.5 flex items-center gap-1.5">
      <span className="sr-only">Son yedi günde {times(habit, days.filter(Boolean).length)}</span>
      {days.map((size, i) => (
        <span key={i} aria-hidden className={`size-2.5 rounded-full transition-colors ${size === 'full' ? 'bg-leaf' : size === 'tiny' ? 'border-2 border-leaf' : 'bg-rule'}`} />
      ))}
    </span>
  )
}
