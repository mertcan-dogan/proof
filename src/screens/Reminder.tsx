import { useState } from 'react'
import { Card, Page } from '../components/Page'
import { Button } from '../components/ui'
import { calendarFile } from '../lib/reminder'
import { handOver } from '../lib/share'
import { useToday } from '../lib/useToday'

export function ReminderPage() {
  const today = useToday()
  const [morning, setMorning] = useState('08:00')
  const [evening, setEvening] = useState('21:00')
  const [note, setNote] = useState('')
  const make = async () => {
    const times = [
      { id: 'sabah', time: morning, title: 'Proof: bugünkü adımını seç' },
      { id: 'aksam', time: evening, title: 'Proof: gününü mühürle' },
    ].filter((t) => /^\d{2}:\d{2}$/.test(t.time))
    try {
      const done = await handOver(new File([calendarFile(times, today)], 'proof-hatirlatici.ics', { type: 'text/calendar' }))
      setNote(done ? 'Dosya hazır. Takvim’de açıp “Tümünü Ekle”ye dokun.' : 'Vazgeçtin, bir şey eklenmedi.')
    } catch {
      setNote('Dosya hazırlanamadı. Aşağıdaki elle kurma yolunu dene.')
    }
  }
  const input = 'mt-2 block min-h-12 w-full appearance-none rounded-xl border border-edge bg-paper px-4 text-lg'
  return (
    <Page title="Hatırlatıcı" lead="Proof kendisi bildirim gönderemez, ama telefonunun takvimi gönderebilir.">
      <Card>
        <div className="grid grid-cols-2 gap-4">
          <label className="font-medium">Sabah<input type="time" value={morning} onChange={(e) => setMorning(e.target.value)} className={input} /></label>
          <label className="font-medium">Akşam<input type="time" value={evening} onChange={(e) => setEvening(e.target.value)} className={input} /></label>
        </div>
        <p className="mt-3 text-soft">Birini istemiyorsan saatini boş bırak.</p>
        <div className="mt-5"><Button wide disabled={!morning && !evening} onClick={() => void make()}>Takvim dosyası oluştur</Button></div>
        {note && <p role="status" className="mt-4">{note}</p>}
      </Card>
      <Card tone="wash">
        <h2 className="font-serif text-xl">Elle kurmak istersen</h2>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>iPhone’da Anımsatıcılar uygulamasını aç.</li>
          <li>“Proof” adında yeni bir anımsatıcı ekle.</li>
          <li>Saatini seç ve tekrarı “Her gün” yap.</li>
        </ol>
      </Card>
      <p className="text-soft">Hatırlatıcıyı kaldırmak için takvimdeki etkinliği sil.</p>
    </Page>
  )
}
