import { useEffect, useState } from 'react'
import { Card, Page } from '../components/Page'
import { Button } from '../components/ui'
import { addDays } from '../lib/dates'
import { getAllEntries } from '../lib/db'
import { goalFor } from '../lib/goals'
import { useNav } from '../lib/nav'
import { calendarFile } from '../lib/reminder'
import { handOver } from '../lib/share'
import { stampsFor } from '../lib/stamps'
import type { Entry, Goal } from '../lib/types'
import { useToday } from '../lib/useToday'
import { useWidgetHabits, useWidgetHealth, useWidgetWatch } from '../lib/useWatch'
import { hasNewestCode, keepNews, keepTimes, lastNews, pastFor, reminderTimes, widgetLink, widgetNews } from '../lib/widget'

export function ReminderPage({ goals }: { goals: Goal[] }) {
  const today = useToday()
  const goal = goalFor(goals, today)
  const { open } = useNav()
  const onWidget = useWidgetWatch(today)
  const habitsThere = useWidgetHabits(today)
  const healthThere = useWidgetHealth(today)
  const [kept, setKept] = useState(reminderTimes)
  const [morning, setMorning] = useState(kept ? kept.morning : '08:00')
  const [evening, setEvening] = useState(kept ? kept.evening : '21:00')
  const [note, setNote] = useState('')
  const [entries, setEntries] = useState<Entry[] | null>(null)
  useEffect(() => {
    let live = true
    getAllEntries().then((all) => { if (live) setEntries(all) }, () => {})
    return () => { live = false }
  }, [])
  const ready = lastNews() !== null && hasNewestCode()
  const news = (on: boolean) => widgetNews(
    goal!, today, entries!.find((e) => e.date === today) ?? null, stampsFor(entries!, goal!.id).length,
    entries!.find((e) => e.date === addDays(today, 1)), on ? { morning, evening } : null, goalFor(goals, addDays(today, 1)), onWidget, { past: pastFor(entries!, today), habits: habitsThere, health: healthThere },
  )
  const send = (on: boolean) => {
    const times = on ? { morning, evening } : null
    keepTimes(times)
    setKept(times)
    // Turning it off must not bring back a widget they asked Today to stop mentioning.
    if (on || lastNews() !== null) keepNews(news(on))
    setNote(on ? 'Saatlerin gönderildi. Scriptable bildirim izni isterse “Allow”a (İzin Ver) dokun.' : 'Kapattığın Scriptable’a gönderildi.')
  }

  const make = async () => {
    const times = [
      { id: 'sabah', time: morning, title: 'Proof: bugünkü adımını seç' },
      { id: 'aksam', time: evening, title: 'Proof: gününü mühürle' },
    ].filter((t) => /^\d{2}:\d{2}$/.test(t.time))
    try {
      const done = await handOver(new File([calendarFile(times, today)], 'proof-hatirlatici.ics', { type: 'text/calendar' }))
      setNote(done ? 'Dosya hazır. Takvim’de açıp “Add All”a (Tümünü Ekle) dokun.' : 'Vazgeçtin, bir şey eklenmedi.')
    } catch {
      setNote('Dosya hazırlanamadı. Aşağıdaki elle kurma yolunu dene.')
    }
  }
  const input = 'mt-2 block min-h-12 w-full appearance-none rounded-xl border border-edge bg-paper px-4 text-lg'
  const none = !morning && !evening
  return (
    <Page title="Hatırlatıcı" lead="Sabah adımın, akşam mührün için kısa bir uyarı.">
      <Card>
        <p className="mb-4">{kept
          ? <>Hatırlatmaların <strong>açık</strong>{ready ? '' : ', kapatmak için aşağıya bak'}.</>
          : <>Hatırlatmaların şu an <strong>kapalı</strong>. Önce saatleri, sonra aşağıdan yolunu seç.</>}</p>
        <div className="grid grid-cols-2 gap-4">
          <label className="font-medium">Sabah<input type="time" value={morning} onChange={(e) => setMorning(e.target.value)} className={input} /></label>
          <label className="font-medium">Akşam<input type="time" value={evening} onChange={(e) => setEvening(e.target.value)} className={input} /></label>
        </div>
        <p className="mt-3 text-soft">Birini istemiyorsan saatini boş bırak.</p>
        {note && <p role="status" className="mt-4">{note}</p>}
      </Card>

      <Card>
        <h2 className="font-serif text-2xl">Kendi adımınla hatırlat</h2>
        <p className="mt-1 text-soft">Uyarı widget’ından gelir ve o günkü adımını söyler. Widget günü mühürlediğini biliyorsa akşam sessiz kalır.</p>
        {ready ? goal && entries && (
          <>
            {!none && <a
              href={widgetLink(news(true))} onClick={() => send(true)}
              className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-pen px-5 font-medium text-on-pen"
            >
              {kept ? 'Saatleri güncelle' : 'Hatırlatmaları aç'}
            </a>}
            <p className="mt-3 text-sm text-soft">Daha önce takvimine Proof uyarısı eklediysen onu sil, yoksa iki kez uyarılırsın. Uyarıya dokununca Scriptable açılır. Yazmak için Proof’u ana ekranından aç.</p>
          </>
        ) : (
          <>
            <p className="mt-3">{lastNews() === null ? 'Bunun için önce widget’ı kurman gerekiyor.' : 'Bunun için önce widget’ının yeni kodunu yapıştırman gerekiyor.'}</p>
            <div className="mt-4"><Button wide onClick={() => open('widget')}>Widget sayfasını aç</Button></div>
          </>
        )}
        {kept && goal && entries && <p className="mt-2 text-center"><a href={widgetLink(news(false))} onClick={() => send(false)} className="inline-flex min-h-11 items-center text-pen underline underline-offset-4">Hatırlatmaları kapat</a></p>}
      </Card>

      <details open={!ready} className="rounded-2xl bg-raised px-5 shadow-card">
        <summary className="min-h-12 cursor-pointer py-3 font-medium text-pen">Widget kullanmadan hatırlat</summary>
        <div className="space-y-5 pb-5">
          <div>
            <p className="mb-4 text-soft">Telefonunun takvimi her gün aynı iki cümleyle uyarabilir. Kaldırmak için takvimdeki etkinliği sil.</p>
            <Button wide disabled={none} onClick={() => void make()}>Takvim dosyası oluştur</Button>
          </div>
          <div>
            <h3 className="font-medium">Elle kurmak istersen</h3>
            <ol className="mt-1 list-inside list-decimal space-y-1">
              <li>iPhone’da Reminders (Anımsatıcılar) uygulamasını aç.</li>
              <li>“Proof” adında yeni bir anımsatıcı ekle.</li>
              <li>Saatini seç ve tekrarı “Daily” (Her gün) yap.</li>
            </ol>
          </div>
        </div>
      </details>
    </Page>
  )
}
