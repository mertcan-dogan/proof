import { useCallback, useEffect, useState } from 'react'
import { Button } from '../components/ui'
import { PlanLine, Unreadable } from '../components/DayFields'
import { Bell, Chart, Look, Medal, Moon, Tiles, Timer } from '../components/icons'
import { Card, Row } from '../components/Page'
import { ProofList } from '../components/ProofList'
import { StampCard, onInk } from '../components/Stamp'
import { SummaryList } from '../components/SummaryList'
import { badgesFor, earned } from '../lib/badges'
import { getAllEntries } from '../lib/db'
import { GOAL_DAYS, dayParts, formatDay, formatFullDay, goalDayNumber, journalDay } from '../lib/dates'
import { pastGoals, lastDayOf } from '../lib/goals'
import { useNav } from '../lib/nav'
import { allProofs } from '../lib/proofs'
import { isStamped, stampNumbers, stampsFor } from '../lib/stamps'
import { useStore } from '../lib/store'
import { storyOf } from '../lib/story'
import type { Entry, Goal } from '../lib/types'
import { summarise } from '../lib/weekly'
import { finalQuestions, reachedNames } from './Final'

export function Progress({
  goal, goals, onBackup,
}: { goal: Goal; goals: Goal[]; onBackup: () => void }) {
  const store = useStore()
  const { open } = useNav()
  const [today] = useState(() => journalDay())
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    getAllEntries().then(setEntries, () => setFailed(true))
  }, [])
  useEffect(load, [load])

  if (failed) return <Unreadable retry={load} />
  if (!entries) return null

  const number = goalDayNumber(goal.startDate, today)
  const proofs = allProofs(entries, store.all)
  const past = pastGoals(goals)
  const numbers = stampNumbers(entries)
  const won = earned(badgesFor(goals, entries, store.all), store.of('seen')[0]?.badges)

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h1 className="font-serif text-4xl">İlerleme</h1>
        <Button kind="quiet" onClick={onBackup}>Yedekleme</Button>
      </div>

      <Votes entries={entries} row={Math.max(0, stampsFor(entries, goal.id).length - 1)} />
      <Card className="mt-5">
        <p className="font-serif text-xl break-words">{goal.wish}</p>
        <p className="mt-3 text-soft">
          {number < 1
            ? `28 günün başlangıcı ${dayParts(goal.startDate).date}`
            : number > GOAL_DAYS
              ? '28 günün tamamlandı'
              : `${GOAL_DAYS} günün ${number}. günü`}
        </p>
        <div aria-hidden className="mt-2 h-2 rounded-full bg-rule">
          <div
            className="h-2 rounded-full bg-pen"
            style={{ width: `${(Math.min(Math.max(number, 0), GOAL_DAYS) / GOAL_DAYS) * 100}%` }}
          />
        </div>
        {number >= GOAL_DAYS && <div className="mt-4"><Button wide onClick={() => open('final')}>Son değerlendirme</Button></div>}
      </Card>
      <div className="mt-5"><StampCard stamps={stampsFor(entries, goal.id)} /></div>
      <Card rows className="mt-5">
        <ul className="divide-y divide-rule">
          {stampsFor(entries, goal.id).length >= 3 && <li><Row icon={<Look />} title="Hikâyen" note={number > GOAL_DAYS ? '28 günün baştan sona' : 'Bu hedefte şimdiye kadar'} onClick={() => open('story', goal.id)} /></li>}
          <li><Row icon={<Medal />} title="Rozetler" note={`${won.length} rozet kazandın`} onClick={() => open('badges')} /></li>
          <li><Row icon={<Chart />} title="İpuçları" note="Kayıtlarında birlikte görülenler" onClick={() => open('insights')} /></li>
        </ul>
      </Card>
      <Card rows className="mt-5">
        <h2 className="sr-only">Telefonunda</h2>
        <ul className="divide-y divide-rule">
          <li><Row icon={<Bell />} title="Hatırlatıcı" note="Sabah ve akşam kısa bir uyarı" onClick={() => open('reminder')} /></li>
          <li><Row icon={<Moon />} title="Kilit ekranın" note="Yolundan beş ayrı duvar kâğıdı" onClick={() => open('wallpaper')} /></li>
          <li><Row icon={<Tiles />} title="Widget" note="Ana ekranın için dokuz tasarım" onClick={() => open('widget')} /></li>
          <li><Row icon={<Timer />} title="Saatin" note="Adım, uyku ve nabız" onClick={() => open('watch')} /></li>
        </ul>
      </Card>

      <section className="mt-14">
        <h2 className="font-serif text-2xl">Kanıtlarım</h2>
        {proofs.length === 0 ? (
          <p className="mt-2 text-soft">
            Akşam yazdığın kanıtlar ve tamamladığın görevler burada birikir.
          </p>
        ) : (
          <>
            <p className="mt-1 text-soft">Toplam {proofs.length} kanıt topladın.</p>
            <ProofList proofs={proofs} stamps={numbers} />
          </>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-14">
          <h2 className="font-serif text-2xl">Önceki hedeflerim</h2>
          <ul className="mt-4 divide-y divide-rule border-y border-rule">
            {past.map((g) => (
              <li key={g.id}>
                <PastGoal goal={g} entries={entries.filter((e) => e.goalId === g.id)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** Every act and every proof counts once towards the person being grown into. */
function Votes({ entries, row }: { entries: Entry[]; /** The latest seal, whose ink the card takes. */ row: number }) {
  const store = useStore()
  const parts = ([
    ['günlük adım', entries.filter(isStamped).length],
    ['alışkanlık işareti', store.of('check').length],
    ['karakter görevi', store.of('mission').filter((m) => m.done).length],
    ['tartılmış düşünce', store.of('thought').filter((t) => t.done).length],
    ['biten deney', store.of('experiment').filter((e) => e.done).length],
    ['yolculuk durağı', store.of('course').reduce((n, c) => n + c.days.length, 0)],
    ['yeni hikâye kanıtı', store.of('belief').reduce((n, b) => n + b.evidence.length, 0)],
  ] as const).filter(([, n]) => n > 0)
  const total = parts.reduce((n, [, x]) => n + x, 0)
  return (
    <section className="mt-5 rounded-2xl p-6 text-center shadow-card" style={onInk(Math.floor(row / 7))}>
      <p className="font-serif text-7xl text-pen tabular-nums">{total}</p>
      <p className="mt-1 font-serif text-xl">{total ? 'küçük adım ve kanıt biriktirdin' : 'İlk küçük davranışın burada sayılmaya başlar'}</p>
      {parts.length > 0 && <p className="mt-2 text-sm text-soft">{parts.map(([name, n]) => `${n} ${name}`).join(', ')}</p>}
    </section>
  )
}

function PastGoal({ goal, entries }: { goal: Goal; entries: Entry[] }) {
  const { open } = useNav()
  const first = entries.reduce((d, e) => (e.date < d ? e.date : d), goal.startDate)
  const lastDay = lastDayOf(goal)
  // Counted as in its story, which opens from here.
  const proofs = storyOf(goal, entries, useStore().all, journalDay()).proofCount
  const facts = [
    ['Kimliğim', `Ben her gün ${goal.identity} biriyim.`],
    ['Sonuç', goal.outcome],
    ['Engel', goal.obstacle],
    ['Dileğim ne oldu', goal.finalReview?.reached ? reachedNames[goal.finalReview.reached] : ''],
    ...finalQuestions.map(([key, label]) => [label, goal.finalReview?.[key].trim() ?? '']),
  ].filter(([, text]) => text)
  return (
    <details>
      <summary className="cursor-pointer py-5">
        <span className="font-serif text-xl">{goal.wish}</span>
        <span className="mt-1 block text-soft">
          {formatDay(first)} – {formatFullDay(lastDay)}, {proofs} kanıt
        </span>
      </summary>
      <dl className="space-y-5 pb-4">
        <div>
          <dt className="text-soft">Planım</dt>
          <dd className="font-serif text-lg"><PlanLine plan={goal.plan} /></dd>
        </div>
        {facts.map(([label, text]) => (
          <div key={label}>
            <dt className="text-soft">{label}</dt>
            <dd className="font-serif text-lg break-words whitespace-pre-wrap">{text}</dd>
          </div>
        ))}
      </dl>
      <Button kind="quiet" onClick={() => open('story', goal.id)}>Bu hedefin hikâyesi</Button>
      <div className="pb-8"><SummaryList summary={summarise(entries)} /></div>
    </details>
  )
}
