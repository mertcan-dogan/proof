import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Confirm } from '../components/ui'
import { Unreadable } from '../components/DayFields'
import {
  getAllData, getLastBackup, getUndoData, isStorageProtected, replaceAllData, undoImport,
} from '../lib/db'
import { BackupError, readBackup, type Backup, type JournalData } from '../lib/backup'
import { formatFullDay, journalDay } from '../lib/dates'
import { readableJournal } from '../lib/readable'
import { backUpNow, handOver } from '../lib/share'
import { isBlank, isBlankReview } from '../lib/types'

const problems = {
  'not-proof': 'Bu bir Proof yedeği değil. “proof-yedek” ile başlayan dosyayı seç.',
  newer: 'Bu yedek uygulamanın daha yeni bir sürümünden. Önce uygulamayı güncelle, sonra tekrar dene.',
  damaged: 'Bu yedek dosyası eksik ya da bozuk görünüyor. Hiçbir şey değiştirilmedi. Başka bir yedek dene.',
}

const dateOf = (iso: string) => formatFullDay(journalDay(new Date(iso)))

function contents(d: JournalData): string {
  const days = d.entries.filter((e) => !isBlank(e)).length
  const reviews = d.reviews.filter((r) => !isBlankReview(r)).length
  // Habits and the rest. What the app keeps for itself isn't counted.
  const records = d.records.filter((r) => r.type !== 'seen' && r.type !== 'watchset' && r.type !== 'watch').length
  const watch = d.records.filter((r) => r.type === 'watch' && Object.keys(r.values).length > 0).length
  const parts = [
    `${d.goals.length} hedef`, `${days} gün yazı`,
    reviews && `${reviews} haftalık değerlendirme`, watch && `${watch} günlük saat bilgisi`, records && `${records} başka kayıt`,
  ].filter(Boolean)
  return `${parts.slice(0, -1).join(', ')} ve ${parts.at(-1)}`
}

const holdsAnything = (d: JournalData) => d.goals.length + d.entries.length + d.reviews.length + d.records.length > 0

type Page = { data: JournalData; last: string | null; undo: JournalData | null; safe: boolean }

export function BackupPage({ onBack, onReplaced }: { onBack: () => void; onReplaced: (what: string) => void }) {
  const [page, setPage] = useState<Page | null>(null)
  const [failed, setFailed] = useState(false)
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null)
  const [incoming, setIncoming] = useState<Backup | null>(null)
  const [undoing, setUndoing] = useState(false)
  const picker = useRef<HTMLInputElement>(null)

  // Everything is read in advance: iPhones only open the share sheet if it is
  // asked for directly on the tap, without waiting for the database first.
  const load = useCallback(() => {
    setFailed(false)
    Promise.all([getAllData(), getLastBackup(), getUndoData(), isStorageProtected()]).then(
      ([data, last, undo, safe]) => setPage({ data, last, undo, safe }),
      () => setFailed(true),
    )
  }, [])
  useEffect(load, [load])

  if (failed) return <Unreadable retry={load} />
  if (!page) return null

  const exportNow = async () => {
    setNote(null)
    try {
      if (!(await backUpNow())) return setNote({ text: 'Yedekleme iptal edildi.' })
      setNote({ text: 'Yedeğin hazırlandı. Dosyayı bulabileceğin bir yere kaydettiğinden emin ol.' })
      load()
    } catch {
      setNote({ text: 'Yedek hazırlanamadı. Lütfen tekrar dene.', bad: true })
    }
  }

  const exportText = async () => {
    setNote(null)
    try {
      const file = new File([readableJournal(page.data)], `proof-gunlugum-${journalDay()}.txt`, { type: 'text/plain' })
      setNote({ text: (await handOver(file)) ? 'Okunabilir kopyan hazır.' : 'Vazgeçtin, bir şey kaydedilmedi.' })
    } catch {
      setNote({ text: 'Kopya hazırlanamadı. Lütfen tekrar dene.', bad: true })
    }
  }

  const choose = async (file: File | undefined) => {
    if (picker.current) picker.current.value = ''
    if (!file) return
    setNote(null)
    try {
      setIncoming(readBackup(await file.text()))
    } catch (e) {
      setNote({ text: e instanceof BackupError ? problems[e.problem] : 'Dosya okunamadı. Lütfen tekrar dene.', bad: true })
    }
  }

  const replace = (work: Promise<void>, data: JournalData) => {
    setNote({ text: 'Yükleniyor…' })
    setIncoming(null)
    setUndoing(false)
    work.then(() => onReplaced(contents(data)), () =>
      setNote({ text: 'Geri yüklenemedi. Günlüğün olduğu gibi duruyor.', bad: true }),
    )
  }

  return (
    <div>
      <div className="flex min-h-12 items-center"><Button kind="back" onClick={onBack}>‹ Geri</Button></div>
      <h1 className="mt-2 font-serif text-4xl">Yedekleme</h1>
      <p className="mt-3 text-soft">
        Günlüğün yalnızca bu cihazda durur. Telefonunu kaybedersen onu ancak bir yedekten geri getirebilirsin.
      </p>

      {note && (
        <p role={note.bad ? 'alert' : 'status'} className={`mt-6 rounded-lg bg-wash p-4 ${note.bad ? 'text-alert' : ''}`}>
          {note.text}
        </p>
      )}

      {holdsAnything(page.data) && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl">Yedek al</h2>
          <p className="mt-2">
            {page.last ? `Son yedek: ${dateOf(page.last)}.` : 'Henüz yedek almadın.'} Şu an {contents(page.data)} var.
          </p>
          <p className="mt-2 mb-5 text-soft">
            iPhone’da açılan menüden “Save to Files” (Dosyalar’a Kaydet) satırına dokun. iCloud Drive’a kaydedersen telefonun
            kaybolsa da yedeğin kalır. Dosyayı açan herkes yazdıklarını okuyabilir. Henüz kaydetmediğin yarım yazılar yedeğe girmez.
          </p>
          <Button onClick={() => void exportNow()}>Yedek dosyası oluştur</Button>
          <p className="mt-6 text-soft">Okumak ya da yazdırmak için düz metin hâlini de alabilirsin. Bu dosya yedeğin yerini tutmaz, geri yüklenemez.</p>
          <Button kind="quiet" onClick={() => void exportText()}>Okunabilir kopya al</Button>
        </section>
      )}

      <section className="mt-12">
        <h2 className="font-serif text-2xl">Yedekten geri yükle</h2>
        <p className="mt-2 mb-3 text-soft">Önce dosyanın içinde ne olduğunu görürsün, sonra onaylarsın.</p>
        <input
          ref={picker}
          type="file"
          accept=".json,application/json"
          aria-label="Yedek dosyası"
          className="hidden"
          onChange={(e) => void choose(e.target.files?.[0])}
        />
        <Button kind="quiet" onClick={() => picker.current?.click()}>Yedek dosyası seç</Button>
        {page.undo && (
          <div className="mt-6">
            <p className="text-soft">Son geri yüklemeden önceki günlüğün hâlâ saklı: {holdsAnything(page.undo) ? contents(page.undo) : 'yarım kalan hedefin'}.</p>
            <Button kind="quiet" onClick={() => setUndoing(true)}>Geri yüklemeyi geri al</Button>
          </div>
        )}
      </section>

      <p className="mt-12 text-soft">
        {page.safe
          ? 'Tarayıcı bu günlüğü kalıcı olarak saklıyor.'
          : 'Tarayıcı günlüğünü kalıcı olarak saklayacağını garanti etmiyor. Düzenli yedek almak bu yüzden önemli.'}
      </p>

      {incoming && (
        <Confirm
          title="Bu yedek yüklensin mi?"
          confirmLabel="Yedeği yükle"
          cancelLabel="Vazgeç"
          onConfirm={() => replace(replaceAllData(incoming, incoming.exportedAt), incoming)}
          onCancel={() => setIncoming(null)}
        >
          <p>Dosyada {contents(incoming)} var. Tarihi: {dateOf(incoming.exportedAt)}.</p>
          {holdsAnything(page.data) && (
            <p className="mt-3">Bu cihazdaki {contents(page.data)} yerine bu yedek geçer.</p>
          )}
        </Confirm>
      )}
      {undoing && page.undo && (
        <Confirm
          title="Geri yükleme geri alınsın mı?"
          confirmLabel="Önceki günlüğe dön"
          cancelLabel="Vazgeç"
          onConfirm={() => replace(undoImport(), page.undo!)}
          onCancel={() => setUndoing(false)}
        >
          Geri yüklemeden sonra yazdıkların silinir ve önceki günlüğün geri gelir.
        </Confirm>
      )}
    </div>
  )
}
