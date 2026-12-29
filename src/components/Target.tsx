import { useState } from 'react'
import { addDays, isSunday, weekOf, type DayKey } from '../lib/dates'
import type { RecordOf } from '../lib/records'
import { useStore } from '../lib/store'
import type { Goal } from '../lib/types'
import { useDraft } from '../lib/useDraft'
import { useReviewChange } from '../lib/useReviewChange'
import { useCelebrate } from './Celebrate'
import { Rise } from './icons'
import { Card } from './Page'
import { Button, Chips, Field } from './ui'

export const targetId = (goalId: string, week: DayKey) => `target:${goalId}:${week}`

export const targetFor = (all: RecordOf<'target'>[], goalId: string, week: DayKey) =>
  all.find((t) => t.id === targetId(goalId, week)) ?? null

/** One result to aim at this week: the bridge between the 28 days and today's step. */
export function TargetCard({ goal, day }: { goal: Goal; day: DayKey }) {
  const store = useStore()
  const celebrate = useCelebrate()
  const thisWeek = weekOf(day)
  const saved = targetFor(store.of('target'), goal.id, thisWeek)
  const [text, setText] = useDraft(targetId(goal.id, thisWeek), '')
  const [writing, setWriting] = useState(!!text && text !== saved?.text)

  const wanted = useReviewChange(thisWeek)
  const before = targetFor(store.of('target'), goal.id, addDays(thisWeek, -7))
  const open = before && !before.done && before.text !== wanted ? before.text : ''

  const close = () => {
    setText('')
    setWriting(false)
  }

  // Sunday belongs to looking back; the next week's aim is set there.
  if (!saved && !writing && isSunday(day)) return null

  const save = () => {
    const clean = text.trim()
    if (!clean) return
    if (saved) store.patch(saved, { text: clean })
    else store.add('target', { goalId: goal.id, text: clean, done: false }, { id: targetId(goal.id, thisWeek), date: thisWeek })
    close()
  }

  if (writing) {
    return (
      <Card>
        <Field label="Bu haftanın tek hedefi" hint="Hafta bitince olup olmadığını görebileceğin bir sonuç." placeholder="İlk iki sahneyi bitirmek" value={text} onChange={setText} />
        {wanted && !saved && !text.trim() && (
          <div className="mt-3">
            <p aria-hidden className="text-soft">Geçen hafta değiştirmek istediğin</p>
            <Chips label="Geçen hafta değiştirmek istediğin" options={[wanted]} onPick={setText} />
          </div>
        )}
        {open && !saved && !text.trim() && (
          <div className="mt-3">
            <p aria-hidden className="text-soft">Geçen haftadan açık kalan</p>
            <Chips label="Geçen haftadan açık kalan" options={[open]} onPick={setText} />
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <Button disabled={!text.trim()} onClick={save}>Hedefim bu</Button>
          <Button kind="quiet" onClick={close}>Vazgeç</Button>
        </div>
      </Card>
    )
  }
  if (!saved) {
    return (
      <Card rows>
        <button type="button" onClick={() => { setText(''); setWriting(true) }} className="flex min-h-14 w-full items-center gap-4 text-left">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-wash text-pen"><Rise /></span>
          <span className="min-w-0 flex-1 py-3">
            <span className="block font-medium">Bu haftaya tek bir hedef koy</span>
            {!wanted && open && <span className="mt-0.5 block text-sm break-words text-soft">Geçen haftadan açık kalan: {open}</span>}
            {wanted && <span className="mt-0.5 block text-sm break-words text-soft">Geçen hafta değiştirmek istediğin: {wanted}</span>}
          </span>
          <span aria-hidden className="font-serif text-2xl text-soft">+</span>
        </button>
      </Card>
    )
  }
  return (
    <Card rows>
      <div className="flex min-h-16 items-center gap-4 py-3">
        <button type="button" onClick={() => { setText(saved.text); setWriting(true) }} className="min-w-0 flex-1 text-left">
          <span className="block text-sm text-soft">Bu haftanın hedefi</span>
          <span className={`block font-serif text-xl leading-snug break-words ${saved.done ? 'text-soft' : ''}`}>{saved.text}</span>
        </button>
        <button
          type="button" aria-pressed={saved.done} aria-label="Bu haftanın hedefi tamam"
          onClick={() => {
            store.patch(saved, { done: !saved.done })
            if (!saved.done) celebrate({ art: <span className="scale-150 text-leaf"><Rise /></span>, title: 'Haftanın hedefi tamam', text: saved.text })
          }}
          className={`grid size-12 shrink-0 place-items-center rounded-full border-2 transition-transform active:scale-90 ${saved.done ? 'border-leaf bg-leaf text-raised' : 'border-edge'}`}
        >
          {saved.done && <svg viewBox="0 0 24 24" aria-hidden className="size-7 animate-grow" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5.500 12.500l4.500 4.500 8.500-9.500" /></svg>}
        </button>
      </div>
    </Card>
  )
}

/** The goal's four weeks, or five when it starts midweek, with what was aimed at in each. */
export function targetWeeks(goal: Goal): DayKey[] {
  const first = weekOf(goal.startDate)
  const last = weekOf(addDays(goal.startDate, 27))
  const weeks: DayKey[] = []
  for (let w = first; w <= last; w = addDays(w, 7)) weeks.push(w)
  return weeks
}
