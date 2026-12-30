import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { LineChart } from '../components/charts'
import { DayPeek } from '../components/DayPeek'
import { Card, Page } from '../components/Page'
import { Button, Choice, Confirm, Field, Fold } from '../components/ui'
import { WatchFetch } from '../components/WatchFetch'
import { addDays, dayParts, daysBetween, type DayKey } from '../lib/dates'
import { useStore } from '../lib/store'
import { useEntries } from '../lib/useEntries'
import { useToday } from '../lib/useToday'
import { useWatch } from '../lib/useWatch'
import type { Entry } from '../lib/types'
import { averageOf, headingOf, isOwn, moodWith, nameTaken, readNumber, show, SHORTCUT, template, type Metric } from '../lib/watch'

const En = ({ children }: { children: string }) => <strong lang="en">{children}</strong>
const one = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const RANGE = 'proof-watch-range'

export function WatchPage() {
  const watch = useWatch()
  const today = useToday()
  const { entries } = useEntries()
  const [editing, setEditing] = useState(false)
  const [unclear, setUnclear] = useState(false)
  const [range, setRange] = useState<number>(() => { try { return Number(localStorage.getItem(RANGE)) || 7 } catch { return 7 } })
  const moods = useMemo(() => new Map((entries ?? []).flatMap((e) => (e.mood === null ? [] : [[e.date, e.mood] as const]))), [entries])
  if (editing) return <Arrange onBack={() => setEditing(false)} />
  const { days, settings } = watch
  const none = days.length === 0
  const slept = days.some((d) => d.values.sleep !== undefined)
  return (
    <Page
      title="Saatin" action={<Button kind="quiet" onClick={() => setEditing(true)}>Düzenle</Button>}
      lead={none ? 'Adımların, uykun ve nabzın her gün Proof’a gelebilir. Önce aşağıdaki kurulumu bir kez yap.' : undefined}
    >
      <Card><WatchFetch onUnclear={setUnclear} /></Card>
      {(unclear || (!none && !slept)) && <SleepLine />}
      {(!none || settings.metrics.some(isOwn)) && (
        <>
          <Choice
            label="Ne kadarını göreyim?" value={range} options={[{ value: 7, label: '7 gün' }, { value: 28, label: '28 gün' }, { value: 90, label: '90 gün' }]}
            onChange={(n) => { setRange(n); try { localStorage.setItem(RANGE, String(n)) } catch { /* A week again next time. */ } }}
          />
          {settings.metrics.map((m) => <MetricCard key={m.id} metric={m} range={range} today={today} moods={moods} entries={entries ?? []} />)}
        </>
      )}
      {none ? <Setup /> : <Fold label="Kurulum" open={false}><Setup /></Fold>}
      <p className="text-soft">Bu sayılar yalnızca telefonunda durur ve yedeğine girer. Proof onları hiçbir yere göndermez.</p>
    </Page>
  )
}

function MetricCard({ metric: m, range, today, moods, entries }: { metric: Metric; range: number; today: DayKey; entries: Entry[]; moods: Map<DayKey, number> }) {
  const { days, put } = useWatch()
  const [day, setDay] = useState<DayKey | null>(null)
  // With only a few days so far the line starts at the first of them, and fills the width.
  const first = days.find((d) => d.values[m.id] !== undefined)?.date
  const edge = addDays(today, 1 - range), from = first && first > edge && first < today ? first : edge
  const by = new Map(days.map((d) => [d.date, d.values[m.id]]))
  const values = Array.from({ length: range }, (_, i) => i).filter((i) => addDays(from, i) <= today).map((i) => by.get(addDays(from, i)) ?? null)
  // A shorter range may leave the chosen day outside.
  const chosen = day && day >= from && day <= today ? day : null
  const known = values.filter((v) => v !== null)
  const last = days.findLast((d) => d.values[m.id] !== undefined && d.date <= today)
  const own = isOwn(m)
  if (!last && !own) return null
  const average = averageOf(m.id, days.filter((d) => d.date >= from && d.date <= today))
  const low = Math.min(...known, ...(m.target !== null ? [m.target] : [])), high = Math.max(...known, ...(m.target !== null ? [m.target] : []))
  const room = Math.max((high - low) * 0.15, high * 0.02, 1)
  const mood = moodWith(m.id, days, moods)
  return (
    <Card>
      <h2 className="font-serif text-2xl break-words">{m.name}</h2>
      {last && (
        <p className="mt-1"><span className="font-serif text-4xl">{show(m, last.values[m.id]!)}</span> <span className="text-soft">{last.date === today ? (m.id === 'steps' ? 'bugün, son getirdiğinde' : 'bugün') : dayParts(last.date).date}</span></p>
      )}
      {average && <p className="text-soft">{average.count} {m.id === 'steps' ? 'tam günün' : 'günün'} ortalaması {show(m, average.value)}</p>}
      {m.target !== null && <p className="text-soft">Hedefin {m.aim === 'least' ? 'en az' : 'en çok'} {show(m, m.target)}</p>}
      {last && !known.length && <p className="text-soft">Son {range} günde yeni sayı gelmedi.</p>}
      {known.length > 1 && (
        <div className="mt-4">
          <LineChart values={values} min={Math.max(0, low - room)} max={high + room} goal={m.target} label={`${m.name}, son ${range} gün: en az ${show(m, Math.min(...known))}, en çok ${show(m, Math.max(...known))}`} start={dayParts(from).date} end="Bugün"
            picked={chosen ? daysBetween(from, chosen) : null} onPick={(i) => setDay(addDays(from, i))} />
          {chosen
            ? <DayPeek day={chosen} first={from} last={today} today={today} entries={entries} lead={m.id} onDay={setDay} onClose={() => setDay(null)} />
            : <p className="mt-1 text-sm text-soft">Bir güne dokun, o günü gör.</p>}
          {average && average.high > average.low && <p className="mt-2 text-sm text-soft">En düşük {show(m, average.low)}, en yüksek {show(m, average.high)}</p>}
        </div>
      )}
      {own && <div className="mt-4"><NumberBox key={today} label={`Bugünkü ${m.name.toLocaleLowerCase('tr')}`} unit={m.unit} value={by.get(today) ?? null} onChange={(v) => put(today, m.id, v)} /></div>}
      {mood && (
        <div className="mt-4 border-t border-rule pt-3">
          <h3 className="font-medium">Ruh hâlinle yan yana</h3>
          <p className="mt-1">{Math.abs(mood.more - mood.less) < 0.3
            ? 'Daha yüksek ve daha düşük olduğu günlerde ruh hâlin birbirine yakın.'
            : `Daha yüksek olduğu günlerde ruh hâlin ortalama ${one.format(mood.more)}, daha düşük olduğu günlerde ${one.format(mood.less)}.`}</p>
          <p className="mt-1 text-sm text-soft">{mood.days} güne bakıldı. Bu bir örüntü, neden değil.</p>
        </div>
      )}
    </Card>
  )
}

/** A number typed by hand. Kept as soon as it can be read; emptied, it is taken away. */
function NumberBox({ label, unit, value, onChange }: { label: string; unit?: string; value: number | null; onChange: (value: number | null) => void }) {
  const [text, setText] = useState(value === null ? '' : String(value).replace('.', ','))
  // The shortcut may bring the same number while the box is open.
  useEffect(() => { setText((t) => ((t.trim() ? readNumber(t) : null) === value ? t : value === null ? '' : String(value).replace('.', ','))) }, [value])
  const bad = text.trim() !== '' && (readNumber(text) === null || readNumber(text)! > 1e7)
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      <span className="mt-2 flex items-center gap-3">
        <input
          inputMode="decimal" value={text} aria-invalid={bad || undefined}
          onChange={(e) => {
            setText(e.target.value)
            const n = readNumber(e.target.value)
            if (!e.target.value.trim()) onChange(null)
            else if (n !== null && n <= 1e7) onChange(n)
          }}
          className={`min-h-12 w-32 rounded-xl border bg-paper px-4 font-serif text-xl outline-none focus:border-pen ${bad ? 'border-alert' : 'border-edge'}`}
        />
        {unit && <span className="text-soft">{unit}</span>}
      </span>
    </label>
  )
}

function Tick({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4">
      <span>{children}</span>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="size-6 shrink-0 accent-pen" />
    </label>
  )
}

/** Everything about how the numbers are shown. Each change is kept straight away. */
function Arrange({ onBack }: { onBack: () => void }) {
  const store = useStore()
  const { settings, days, set, metric } = useWatch()
  const [asking, setAsking] = useState<'all' | Metric | null>(null)
  const [name, setName] = useState('')
  const [unit, setUnit] = useState('')
  const list = settings.metrics
  const habits = store.of('habit').filter((h) => !h.archived)
  const move = (i: number, by: number) => {
    const next = [...list]
    next.splice(i + by, 0, ...next.splice(i, 1))
    set({ metrics: next })
  }
  const taken = nameTaken(name, list)
  const drop = (m: Metric) => {
    for (const d of days) if (m.id in d.values) { const { [m.id]: _, ...values } = d.values; store.patch(d, { values }) }
    set({ metrics: list.filter((x) => x.id !== m.id) })
  }
  return (
    <Page title="Saatini düzenle" lead="Neyi, nerede ve hangi sırayla göreceğini sen seç." onBack={onBack}>
      <Card>
        <Tick on={settings.card} onChange={(card) => set({ card })}>Bugün sayfasında göster</Tick>
        {settings.card && <div className="mt-3"><Choice label="Yeri" value={settings.place} options={[{ value: 'top', label: 'Alışkanlıklardan önce' }, { value: 'bottom', label: 'Alışkanlıklardan sonra' }]} onChange={(place) => set({ place })} /></div>}
      </Card>
      {list.map((m, i) => (
        <Card key={m.id}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="min-w-0 font-serif text-2xl break-words">{m.name}</h2>
            <div className="flex shrink-0">
              <button type="button" aria-label={`${m.name}, yukarı taşı`} disabled={i === 0} onClick={() => move(i, -1)} className="size-12 text-xl text-pen disabled:opacity-30">↑</button>
              <button type="button" aria-label={`${m.name}, aşağı taşı`} disabled={i === list.length - 1} onClick={() => move(i, 1)} className="size-12 text-xl text-pen disabled:opacity-30">↓</button>
            </div>
          </div>
          <Tick on={m.today} onChange={(today) => metric(m.id, { today })}>Bugün’de göster</Tick>
          {m.today && <Tick on={m.big} onChange={(big) => metric(m.id, { big })}>Büyük göster</Tick>}
          <div className="mt-2 space-y-4">
            <NumberBox label="Hedefim (isteğe bağlı)" unit={m.id === 'sleep' ? `saat${m.target === null ? '' : ` (${show(m, m.target)})`}` : m.unit} value={m.target === null ? null : m.id === 'sleep' ? Math.round((m.target / 60) * 100) / 100 : m.target} onChange={(v) => metric(m.id, { target: v === null ? null : m.id === 'sleep' ? Math.min(v * 60, 1440) : v })} />
            {m.target !== null && (
              <>
                <Choice label="Bu hedef" value={m.aim} options={[{ value: 'least', label: 'En az' }, { value: 'most', label: 'En çok' }]} onChange={(aim) => metric(m.id, { aim })} />
                {habits.length > 0 && settings.card && m.today && (
                  <label className="block">
                    <span className="font-medium">Hedefe ulaşınca işaretlemeyi öner</span>
                    <select value={habits.some((h) => h.id === m.habitId) ? m.habitId : ''} onChange={(e) => metric(m.id, { habitId: e.target.value })} className="mt-2 min-h-12 w-full rounded-xl border border-edge bg-paper px-3 text-base">
                      <option value="">Hiçbiri</option>
                      {habits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                    </select>
                  </label>
                )}
              </>
            )}
          </div>
          {isOwn(m) && (
            <div className="mt-3 border-t border-rule pt-3">
              <p className="text-sm text-soft">Kısayoldan gelmesi için metnine <strong>{headingOf(m)}</strong> ve <strong>{headingOf(m)} GÜNÜ</strong> satırlarını ekle.</p>
              <Button kind="danger" onClick={() => setAsking(m)}>Bu sayıyı sil</Button>
            </div>
          )}
        </Card>
      ))}
      <Card>
        <h2 className="font-serif text-2xl">Kendi sayını ekle</h2>
        <p className="mt-1 text-soft">Body Battery, kilo ya da izlemek istediğin başka bir şey. Her gün elle yazabilir ya da kısayoldan getirebilirsin.</p>
        <div className="mt-4 space-y-4">
          <Field label="Adı" singleLine placeholder="Body Battery" value={name} onChange={setName} error={name.trim() && taken ? 'Bu ad zaten kullanılıyor.' : undefined} />
          <Field label="Birimi (isteğe bağlı)" singleLine midSentence placeholder="kg" value={unit} onChange={setUnit} />
          <Button
            wide disabled={!name.trim() || taken}
            onClick={() => {
              set({ metrics: [...list, { id: crypto.randomUUID(), name: name.trim(), unit: unit.trim(), today: true, big: false, target: null, aim: 'least', habitId: '' }] })
              setName(''); setUnit('')
            }}
          >
            Ekle
          </Button>
        </div>
      </Card>
      {days.length > 0 && <p className="text-center"><Button kind="danger" onClick={() => setAsking('all')}>Saatten gelen her şeyi sil</Button></p>}
      {asking && (
        <Confirm
          title={asking === 'all' ? 'Saat bilgileri silinsin mi?' : `“${asking.name}” silinsin mi?`} confirmLabel="Sil" cancelLabel="Vazgeç" onCancel={() => setAsking(null)}
          onConfirm={() => { if (asking === 'all') store.remove(...days.map((d) => d.id)); else drop(asking); setAsking(null) }}
        >
          {asking === 'all' ? `${days.length} günün sayıları silinir. Günlüğüne ve düzenine dokunulmaz.` : 'Yazdığın bütün günleri de silinir.'}
        </Confirm>
      )}
    </Page>
  )
}

/** For a shortcut made before nights were told apart. */
function SleepLine() {
  return (
    <Card tone="wash">
      <h2 className="font-serif text-xl">Uyku için bir satır daha</h2>
      <p className="mt-1">Uykunun hangi geceye ait olduğunu bilmek için kısayoluna bir satır eklemen gerekiyor.</p>
      <ol className="mt-3 list-inside list-decimal space-y-2">
        <li>Kısayollar’da {SHORTCUT} üstündeki üç noktaya dokun.</li>
        <li><En>Text</En> kutusunun en altına, yeni bir satıra <strong>UYKU GÜNÜ</strong> yaz.</li>
        <li>Altındaki satıra <En>Sleep</En> aramasının sonucunu koy, ona dokun ve <En>Start Date</En> seç.</li>
        <li>Buraya dönüp yeniden getir.</li>
      </ol>
    </Card>
  )
}

function Setup() {
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const copy = () => {
    try { navigator.clipboard.writeText(template).then(() => setCopied('yes'), () => setCopied('no')) } catch { setCopied('no') }
  }
  return (
    <>
      <Card>
        <h2 className="font-serif text-xl">1. Garmin’i Sağlık’a bağla</h2>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>Garmin Connect’i aç.</li>
          <li><En>More</En>, <En>Settings</En>, <En>Connected Apps</En>, <En>Apple Health</En> yolunu izle.</li>
          <li>Bütün izinleri aç, sonra uygulamayı bir dakika açık tut.</li>
        </ol>
      </Card>
      <Card>
        <h2 className="font-serif text-xl">2. Kısayolu kur</h2>
        <p className="mt-1 text-soft">Bunu yalnızca bir kez yapacaksın.</p>
        <div className="mt-3"><Button wide kind="quiet" onClick={copy}>Kısayol metnini kopyala</Button></div>
        {copied && <p role="status" className="mt-2">{copied === 'yes' ? 'Kopyalandı.' : 'Kopyalanamadı. Aşağıdaki metni basılı tutup kopyala.'}</p>}
        {copied === 'no' && <textarea readOnly value={template} aria-label="Kısayol metni" rows={6} className="mt-3 w-full rounded-xl border border-edge bg-paper p-3 text-base" />}
        <ol className="mt-3 list-inside list-decimal space-y-2">
          <li>Kısayollar uygulamasında + işaretine dokun, adını tam olarak <strong>{SHORTCUT}</strong> yap.</li>
          <li><En>Find Health Samples</En> ekle. Tür <En>Steps</En>, <En>Start Date is in the last 7 days</En>, <En>Group By Day</En>, <En>Fill Missing</En> kapalı. Filtre ekle: <En>Source is Connect</En>.</li>
          <li>Bir tane daha ekle. Tür <En>Resting Heart Rate</En>, yine son 7 gün.</li>
          <li>Bir tane daha ekle. Tür <En>Sleep</En>, son 1 gün. Buna kaynak filtresi koyma.</li>
          <li>Üç kutu da <En>Find</En> ile başlamalı. <En>Filter</En> yazıyorsa yanındaki mavi <En>Health Samples</En> yazısına dokunup <En>Clear</En> seç.</li>
          <li><En>Text</En> ekle ve kopyaladığın metni yapıştır.</li>
          <li>Her başlığın altındaki boş satıra dokun, klavyenin üstünden <En>Select Variable</En> seç ve o aramanın sonucuna dokun.</li>
          <li>Koyduğun sonuca dokunup neyi göstereceğini seç: ADIM, NABIZ ve UYKU için <En>Value</En>, GÜNÜ satırları için <En>Start Date</En>, UYKU SÜRESİ için <En>Duration</En>.</li>
          <li><En>Copy to Clipboard</En> ekle ve kapat.</li>
        </ol>
      </Card>
    </>
  )
}
