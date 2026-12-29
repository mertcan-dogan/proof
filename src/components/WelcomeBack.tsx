import { useState } from 'react'
import { GOAL_DAYS, addDays, journalDay, type DayKey } from '../lib/dates'
import type { AnyRecord } from '../lib/records'
import { useSeen } from '../lib/seen'
import { useStore } from '../lib/store'
import { isBlank, type Entry } from '../lib/types'
import { Card } from './Page'
import { Button, Confirm } from './ui'

/** Fetched from the watch, which says nothing about writing here. */
const fromWatch = (r: AnyRecord) => r.type === 'watch' || r.type === 'watchset'

/** True when nothing was written or done in the last three days, but something was before that. */
export function hasBeenAway(entries: Entry[], records: AnyRecord[], day: DayKey): boolean {
  const last = [
    ...entries.filter((e) => !isBlank(e)).map((e) => e.date),
    // A target is filed under its Monday, and "seen" is the app's own note.
    ...records.filter((r) => r.type !== 'target' && r.type !== 'seen' && !fromWatch(r)).map((r) => r.date),
    // Anything added to since, such as proof for an older story.
    ...records.filter((r) => r.type !== 'seen' && !fromWatch(r) && Date.parse(r.updatedAt)).map((r) => journalDay(new Date(r.updatedAt))),
    ...records.flatMap((r) => (r.type === 'course' ? r.days.map((d) => d.date) : r.type === 'belief' ? r.evidence.map((e) => e.date) : r.type === 'plan' ? r.used : [])),
  ].filter((d) => d < day).sort().at(-1)
  return last !== undefined && last < addDays(day, -3)
}

/** The first page after a break: what is still there, and nothing about what is not. */
export function WelcomeBack({ stamps, garden, number, day, onRestart }: {
  day: DayKey; stamps: number; garden: boolean; number: number; onRestart: () => void
}) {
  const [asking, setAsking] = useState(false)
  const { hide } = useSeen()
  const kept28 = useStore().of('seen').some((s) => s.hidden.some((h) => h.text === 'restart' && h.date === day))
  const kept = [stamps > 0 && `${stamps} mührün`, garden && 'bahçen'].filter(Boolean).join(' ve ')
  return (
    <Card tone="wash" className="mt-5">
      <h2 className="font-serif text-2xl">Tekrar hoş geldin</h2>
      <p className="mt-1">{kept ? `${kept[0]!.toLocaleUpperCase('tr')}${kept.slice(1)}` : 'Yazdıkların'} yerinde duruyor. Bugün iki dakikalık bir adım yeter.</p>
      {!kept28 && number > 1 && number < GOAL_DAYS && <Button kind="quiet" onClick={() => setAsking(true)}>28 günümü bugünden başlat</Button>}
      {asking && (
        <Confirm title="28 günün bugünden başlasın mı?" confirmLabel="Bugünden başlat" cancelLabel="Olduğu gibi kalsın" onCancel={() => { setAsking(false); hide('restart', day) }} onConfirm={() => { setAsking(false); onRestart() }}>
          Hedefin, mühürlerin ve kanıtların aynen kalır. Yalnızca gün sayımı bugün 1. günden başlar.
        </Confirm>
      )}
    </Card>
  )
}
