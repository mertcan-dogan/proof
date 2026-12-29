import { useEffect, useState } from 'react'
import { addDays, formatDay, journalDay } from '../lib/dates'
import { getLastBackup } from '../lib/db'
import { backUpNow } from '../lib/share'
import { Card } from './Page'
import { Button } from './ui'

/** Closes a weekly review: the journal in one file, with one tap. Quiet when there is a recent one. */
export function BackupCard() {
  const [last, setLast] = useState<{ day: string | null } | null>(null)
  const [note, setNote] = useState<{ text: string; done?: boolean } | null>(null)
  useEffect(() => {
    let live = true
    getLastBackup().then((at) => { if (live) setLast({ day: at && journalDay(new Date(at)) }) }, () => {})
    return () => { live = false }
  }, [])
  if (!last || (!note && last.day && last.day > addDays(journalDay(), -5))) return null
  const save = () => {
    setNote(null)
    backUpNow().then(
      (done) => setNote(done ? { text: 'Yedek dosyan hazır. Bir hafta sonra yeniden hatırlatırım.', done } : { text: 'Vazgeçtin, yedek alınmadı.' }),
      () => setNote({ text: 'Yedek hazırlanamadı. Lütfen tekrar dene.' }),
    )
  }
  return (
    <Card className="mt-6">
      <h2 className="font-serif text-2xl">Haftanı yedekle</h2>
      {!note?.done && <p className="mt-1 text-soft">
        {last.day ? `Son yedeğin: ${formatDay(last.day)}.` : 'Günlüğünün henüz bir yedeği yok.'} Açılan menüden “Save to Files” (Dosyalar’a Kaydet) satırına dokun.
      </p>}
      {note && <p role="status" className="mt-3">{note.text}</p>}
      {!note?.done && <div className="mt-4"><Button wide onClick={save}>Yedeğimi al</Button></div>}
    </Card>
  )
}
