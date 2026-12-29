import { useEffect, useState } from 'react'
import { Button, Confirm } from '../components/ui'
import { DayRecords } from '../components/DayRecords'
import { ActionFields, EveningFields, SaveStatus, Unreadable } from '../components/DayFields'
import { deleteEntry, getGoalForDay } from '../lib/db'
import { formatDay, type DayKey } from '../lib/dates'
import { isBlank, planOn, type Goal } from '../lib/types'
import { useNav } from '../lib/nav'
import { useEntry } from '../lib/useEntry'

/** Told to the calendar when a day has been read or changed. */
export const DAY_CLOSED = 'proof-day-closed'

/** One earlier day, morning and evening together, for reading or editing. */
export function PastDay({ day }: { day: DayKey }) {
  const { back: onBack } = useNav()
  // The calendar underneath reads again, once the last change is on its way to storage.
  useEffect(() => () => { setTimeout(() => window.dispatchEvent(new Event(DAY_CLOSED))) }, [])
  const [goal, setGoal] = useState<Goal | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    setFailed(false)
    getGoalForDay(day).then(
      (g) => { if (live) { if (g) setGoal(g); else setFailed(true) } },
      () => { if (live) setFailed(true) },
    )
    return () => { live = false }
  }, [day, attempt])

  return (
    <div>
      <Button kind="quiet" onClick={onBack}>Geçmişe dön</Button>
      <h1 className="mt-4 font-serif text-4xl">{formatDay(day)}</h1>
      {failed && <Unreadable retry={() => setAttempt((n) => n + 1)} />}
      {goal && <Page day={day} goal={goal} onBack={onBack} />}
    </div>
  )
}

function Page({ day, goal, onBack }: { day: DayKey; goal: Goal; onBack: () => void }) {
  const { entry, change, status, retry } = useEntry(day, goal.id)
  const [asking, setAsking] = useState(false)
  const [notDeleted, setNotDeleted] = useState(false)

  if (status === 'unreadable') return <Unreadable retry={retry} />
  if (!entry) return null

  const remove = () => {
    setAsking(false)
    deleteEntry(day).then(onBack, () => setNotDeleted(true))
  }

  return (
    <div className="mt-10 space-y-12">
      <ActionFields entry={entry} change={change} />
      <EveningFields entry={entry} change={change} obstacle={goal.obstacle} plan={planOn(goal, day)} />
      <SaveStatus status={status} retry={retry} />
      <DayRecords day={day} />
      {!isBlank(entry) && <Button kind="quiet" onClick={() => setAsking(true)}>Bu günü sil</Button>}
      {notDeleted && <p role="alert" className="text-alert">Silinemedi. Lütfen tekrar dene.</p>}
      {asking && (
        <Confirm
          title="Bu gün silinsin mi?"
          confirmLabel="Günü sil"
          cancelLabel="Vazgeç"
          onConfirm={remove}
          onCancel={() => setAsking(false)}
        >
          {formatDay(day)} sayfasındaki adım, kanıt, ruh hâli ve notlar silinir. Alışkanlık işaretlerin kalır. Bu geri alınamaz.
        </Confirm>
      )}
    </div>
  )
}
