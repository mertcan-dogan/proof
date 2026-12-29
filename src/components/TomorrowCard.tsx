import { useState } from 'react'
import { DAY_STARTS_AT, addDays, hourOf, type DayKey } from '../lib/dates'
import { whole } from '../lib/small'
import { usualSteps } from '../lib/stamps'
import type { Entry, EntryFields } from '../lib/types'
import { Card } from './Page'
import { Button, Chips, Field } from './ui'

/** The evening is a good time to decide, so the morning only has to begin. */
export function TomorrowCard({ day, today, entry, change, others, goalIds, same, quiet }: {
  day: DayKey; today: EntryFields; entry: EntryFields; change: (changes: Partial<EntryFields>) => void; others: Entry[]
  goalIds: string[]; /** Tomorrow still belongs to today's goal. */ same: boolean
  /** After a hard day it is one line, not a question. */
  quiet: boolean
}) {
  const chosen = entry.action.trim()
  const [open, setOpen] = useState(false)
  const again = same && today.did !== 'no' ? whole(today.action) : ''
  const ideas = [...new Set([again, ...usualSteps(others, goalIds, day)])].filter(Boolean).slice(0, 3)

  if (!open && chosen) {
    return (
      <Card>
        <h2 className="text-soft">Yarının adımı hazır</h2>
        <p className="font-serif text-2xl leading-snug break-words whitespace-pre-wrap">{chosen}</p>
        {entry.whenWhere.trim() && <p className="mt-1 break-words">{entry.whenWhere.trim()}</p>}
        <Button kind="quiet" onClick={() => setOpen(true)}>Değiştir</Button>
      </Card>
    )
  }
  if (!open && quiet) return <p className="text-center"><Button kind="quiet" onClick={() => setOpen(true)}>Yarın için küçük bir adım seç</Button></p>
  return (
    <Card>
      <h2 className="font-serif text-2xl">{hourOf() < DAY_STARTS_AT ? 'Uyandığında ilk adımın ne olsun?' : 'Yarının adımı ne olsun?'}</h2>
      <p className="mt-1 text-soft">Şimdi seçersen sabah yalnızca başlaman kalır.</p>
      {!open ? (
        <>
          <Chips
            label="Yarın için öneriler" options={ideas}
            onPick={(action) => change({ action, whenWhere: action === again ? today.whenWhere.trim() : others.filter((e) => e.date < addDays(day, 1) && whole(e.action) === action).at(-1)?.whenWhere.trim() ?? '' })}
          />
          <Button kind="quiet" onClick={() => setOpen(true)}>{ideas.length ? 'Başka bir adım yaz' : 'Bir adım yaz'}</Button>
        </>
      ) : (
        <div className="mt-4 animate-rise space-y-6">
          <Field label="Yarınki tek adımım" hint="10 dakikadan kısa sürecek bir şey." placeholder="Masayı hazırla" value={entry.action} onChange={(action) => change({ action })} />
          {chosen && <Field label="Ne zaman ve nerede yapacağım" placeholder="Kahvaltıdan sonra, masada" value={entry.whenWhere} onChange={(whenWhere) => change({ whenWhere })} />}
          <Button wide onClick={() => setOpen(false)}>{chosen ? 'Yarının adımı bu' : 'Sonra seçerim'}</Button>
        </div>
      )}
    </Card>
  )
}
