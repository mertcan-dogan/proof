import { useCallback, useEffect, useState } from 'react'
import { Button, Field } from '../components/ui'
import { PlanLine, SaveStatus, Unreadable } from '../components/DayFields'
import { Bell, Chart, Look, Medal } from '../components/icons'
import { Card, Row } from '../components/Page'
import { ProofList } from '../components/ProofList'
import { StampCard } from '../components/Stamp'
import { SummaryList } from '../components/SummaryList'
import { badgesFor, earned } from '../lib/badges'
import { getAllEntries, getFinalReview, saveFinalReview } from '../lib/db'
import { GOAL_DAYS, addDays, formatDay, formatFullDay, goalDayNumber, goalEnd, journalDay } from '../lib/dates'
import { pastGoals } from '../lib/goals'
import { useNav } from '../lib/nav'
import { allProofs } from '../lib/proofs'
import { isStamped, stampNumbers, stampsFor } from '../lib/stamps'
import { useStore } from '../lib/store'
import { emptyFinalReview, type Entry, type FinalReviewFields, type Goal } from '../lib/types'
import { useAutosave } from '../lib/useAutosave'
import { summarise } from '../lib/weekly'

const finalQuestions = [
  ['changed', 'Bu 28 günde ne değişti?'],
  ['proudest', 'En çok hangi kanıtımla gurur duyuyorum?'],
  ['carry', 'Bir sonraki hedefime ne taşıyacağım?'],
] as const

export function Progress({
  goal, goals, onNewGoal, onBackup,
}: { goal: Goal; goals: Goal[]; onNewGoal: () => void; onBackup: () => void }) {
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
  const won = earned(badgesFor(goals, entries, store.all, today), store.of('seen')[0]?.badges)

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h1 className="font-serif text-4xl">İlerleme</h1>
        <Button kind="quiet" onClick={onBackup}>Yedekleme</Button>
      </div>

      <Votes entries={entries} />
      <Card rows className="mt-5">
        <ul className="divide-y divide-rule">
          {stampsFor(entries, goal.id).length >= 3 && <li><Row icon={<Look />} title="Hikâyen" note={number > GOAL_DAYS ? '28 günün baştan sona' : 'Bu hedefte şimdiye kadar'} onClick={() => open('story', goal.id)} /></li>}
          <li><Row icon={<Medal />} title="Rozetler" note={`${won.length} rozet kazandın`} onClick={() => open('badges')} /></li>
          <li><Row icon={<Chart />} title="İpuçları" note="Kayıtlarında birlikte görülenler" onClick={() => open('insights')} /></li>
          <li><Row icon={<Bell />} title="Hatırlatıcı" note="Sabah ve akşam için takvim uyarısı" onClick={() => open('reminder')} /></li>
        </ul>
      </Card>

      <section className="mt-8">
        <p className="text-xl">
          {number < 1
            ? `28 günün ${formatDay(goal.startDate)} günü başlıyor`
            : number > GOAL_DAYS
              ? '28 günün tamamlandı'
              : `${GOAL_DAYS} günün ${number}. günü`}
        </p>
        <div aria-hidden className="mt-3 h-2 rounded-full bg-rule">
          <div
            className="h-2 rounded-full bg-pen"
            style={{ width: `${(Math.min(Math.max(number, 0), GOAL_DAYS) / GOAL_DAYS) * 100}%` }}
          />
        </div>
        <p className="mt-4 font-serif text-xl">{goal.wish}</p>
      </section>

      <div className="mt-8"><StampCard stamps={stampsFor(entries, goal.id)} /></div>

      {number >= GOAL_DAYS && (
        <FinalReview
          goal={goal}
          entries={entries.filter((e) => e.goalId === goal.id)}
          onNewGoal={onNewGoal}
        />
      )}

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

/** Every act counts as one small vote for the person being grown into. */
function Votes({ entries }: { entries: Entry[] }) {
  const store = useStore()
  const parts = ([
    ['günlük adım', entries.filter(isStamped).length],
    ['alışkanlık işareti', store.of('check').length],
    ['karakter görevi', store.of('mission').filter((m) => m.done).length],
    ['tartılmış düşünce ve deney', store.of('thought').filter((t) => t.done).length + store.of('experiment').filter((e) => e.done).length],
    ['yeni hikâye kanıtı', store.of('belief').reduce((n, b) => n + b.evidence.length, 0)],
  ] as const).filter(([, n]) => n > 0)
  const total = parts.reduce((n, [, x]) => n + x, 0)
  return (
    <Card className="mt-6 text-center">
      <p className="font-serif text-7xl text-pen tabular-nums">{total}</p>
      <p className="mt-1 font-serif text-xl">{total ? 'kez, olmak istediğin kişi gibi davrandın' : 'İlk küçük davranışın burada sayılmaya başlar'}</p>
      {parts.length > 0 && <p className="mt-2 text-sm text-soft">{parts.map(([name, n]) => `${n} ${name}`).join(', ')}</p>}
    </Card>
  )
}

function FinalReview({
  goal, entries, onNewGoal,
}: { goal: Goal; entries: Entry[]; onNewGoal: () => void }) {
  const { open } = useNav()
  const { value, change, status, retry } = useAutosave<FinalReviewFields>(
    emptyFinalReview,
    useCallback(() => getFinalReview(goal.id), [goal.id]),
    useCallback((changes: Partial<FinalReviewFields>) => saveFinalReview(goal.id, changes), [goal.id]),
  )
  return (
    <section className="mt-12">
      <h2 className="font-serif text-3xl">Son değerlendirme</h2>
      <p className="mt-2 text-soft">28 güne dönüp bak. Yazdıkların bu hedefle birlikte saklanır.</p>
      <div className="mt-5"><Button wide onClick={() => open('story', goal.id)}>28 günün hikâyesini izle</Button></div>
      <SummaryList summary={summarise(entries)} />
      {status === 'unreadable' && <Unreadable retry={retry} />}
      {value && (
        <div className="mt-12 space-y-9">
          {finalQuestions.map(([key, label]) => (
            <Field key={key} label={label} lines={2} value={value[key]} onChange={(text) => change({ [key]: text })} />
          ))}
          <SaveStatus status={status} retry={retry} />
        </div>
      )}
      <div className="mt-4 rounded-xl bg-wash p-6">
        <h3 className="font-serif text-2xl">Sırada ne var?</h3>
        <p className="mt-2 mb-4">Hazır olduğunda yeni bir 28 güne başla. Bu hedefin ve kanıtların arşivde kalır.</p>
        <Button onClick={onNewGoal}>Yeni hedef belirle</Button>
      </div>
    </section>
  )
}

function PastGoal({ goal, entries }: { goal: Goal; entries: Entry[] }) {
  const { open } = useNav()
  const lastDay = addDays(goalEnd(goal.startDate), -1)
  const proofs = entries.filter((e) => e.proof.trim()).length
  const facts = [
    ['Kimliğim', `Ben her gün ${goal.identity} biriyim.`],
    ['Sonuç', goal.outcome],
    ['Engel', goal.obstacle],
    ...finalQuestions.map(([key, label]) => [label, goal.finalReview?.[key].trim() ?? '']),
  ].filter(([, text]) => text)
  return (
    <details>
      <summary className="cursor-pointer py-5">
        <span className="font-serif text-xl">{goal.wish}</span>
        <span className="mt-1 block text-soft">
          {formatDay(goal.startDate)} – {formatFullDay(lastDay)}, {proofs} kanıt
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
      <Button kind="quiet" onClick={() => open('story', goal.id)}>Bu 28 günün hikâyesi</Button>
      <div className="pb-8"><SummaryList summary={summarise(entries)} /></div>
    </details>
  )
}
