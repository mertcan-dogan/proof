import { useEffect, useState, type ReactNode } from 'react'
import { PlanLine } from '../components/DayFields'
import { Fork, Shield, Timer, Wind } from '../components/icons'
import { Immersive } from '../components/Immersive'
import { Card, Page, Row } from '../components/Page'
import { TraitIcon } from '../components/TraitIcon'
import { Button, Chips, Choice, Field } from '../components/ui'
import { chime, readyChime } from '../lib/chime'
import { formatDay } from '../lib/dates'
import { getAllEntries } from '../lib/db'
import { endEarly, readRunning, startTimer, type Running } from '../lib/focusTimer'
import { useNav } from '../lib/nav'
import { allProofs, somePastProofs, type Proof } from '../lib/proofs'
import { whole } from '../lib/small'
import { useStore } from '../lib/store'
import type { Entry, Goal } from '../lib/types'
import { PlanList, usePlans } from './Plans'
import { clock, useCountdown } from '../lib/useCountdown'
import { useToday } from '../lib/useToday'

/** So a screen reader or keyboard starts at the clock that has just begun. */
const startHere = (el: HTMLElement | null) => el?.focus({ preventScroll: true })

function Dial({ left, total, children }: { left: number; total: number; children: ReactNode }) {
  return (
    <div className="relative mx-auto grid size-56 place-items-center">
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90" fill="none" strokeWidth="4">
        <circle cx="50" cy="50" r="46" className="stroke-rule" />
        <circle cx="50" cy="50" r="46" pathLength={total} strokeDasharray={`${left} ${total}`} strokeLinecap="round" className="stroke-pen transition-[stroke-dasharray] duration-1000 ease-linear" />
      </svg>
      <div className="text-center">{children}</div>
    </div>
  )
}

/** Asked once a tool has been used, so the ones that help can be remembered. */
function Helped({ tool }: { tool: string }) {
  const store = useStore()
  const { back } = useNav()
  const save = (helped: boolean) => {
    store.add('moment', { tool, helped, note: '' })
    back()
  }
  return (
    <Card className="animate-rise">
      <h2 className="font-serif text-2xl">Biraz iyi geldi mi?</h2>
      <p className="text-soft">Cevabın, bir dahaki sefere sana neyin iyi geldiğini gösterir.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button onClick={() => save(true)}>Evet</Button>
        <button type="button" onClick={() => save(false)} className="min-h-12 rounded-xl border border-edge font-medium text-pen">Pek değil</button>
      </div>
    </Card>
  )
}


const IN = 4, OUT = 6

export function BreathPage() {
  const [minutes, setMinutes] = useState(2)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const left = useCountdown(endsAt, () => { setEndsAt(null); setDone(true); chime() })
  const passed = minutes * 60 - left
  const beat = passed % (IN + OUT)
  const inhale = beat < IN

  if (endsAt === null) {
    return (
      <Page title="Uzun nefes" lead="Dört sayıda al, altı sayıda ver. Nefes verişinin uzun olması bedenin yavaşlamasına yardım eder.">
        {done ? <Helped tool="nefes" /> : (
          <>
            <div aria-hidden className="grid h-44 place-items-center"><span className="grid size-40 place-items-center rounded-full bg-wash"><span className="size-24 rounded-full bg-partly" /></span></div>
            <Choice label="Süre" value={minutes} onChange={setMinutes} options={[1, 2, 3].map((value) => ({ value, label: `${value} dk` }))} />
            <Button wide onClick={() => { readyChime(); setEndsAt(Date.now() + minutes * 60_000) }}>Başla</Button>
            <p className="text-soft">Başın dönerse dur ve normal nefesine dön.</p>
          </>
        )}
      </Page>
    )
  }
  return (
    <Immersive ink={2} center>
      <div className="relative grid aspect-square w-64 max-w-[78vw] place-items-center">
        <span
          aria-hidden className="absolute size-full animate-breathe rounded-full bg-rule"
        />
        <p aria-live="polite" className="relative font-serif text-4xl">{inhale ? 'Al' : 'Ver'}</p>
      </div>
      <p aria-hidden className="font-serif text-2xl text-soft tabular-nums">{inhale ? beat + 1 : beat - IN + 1}</p>
      <p role="timer" className="text-soft tabular-nums">{clock(left)}</p>
      <Button kind="quiet" onClick={() => { setEndsAt(null); setDone(passed >= 20) }}>Bitir</Button>
    </Immersive>
  )
}

export function FocusPage({ id: start }: { id?: string }) {
  const store = useStore()
  const { today: home } = useNav()
  const today = useToday()
  const [running, setRunning] = useState<Running | null>(readRunning)
  const [label, setLabel] = useState(start ?? '')
  const [minutes, setMinutes] = useState(10)
  const [action, setAction] = useState('')
  const [ended, setEnded] = useState<Running | null>(null)

  useEffect(() => {
    let live = true
    getAllEntries().then((all) => { if (live) setAction(whole(all.find((e) => e.date === today)?.action ?? '')) }, () => {})
    return () => { live = false }
  }, [today])

  // The watcher in App notes the minutes, whatever page is open.
  const left = useCountdown(running?.endsAt ?? null, () => { setRunning(null); setEnded(running) })

  if (running) {
    return (
      <Immersive ink={0} center>
        {running.label && <p className="font-serif text-2xl break-words">{running.label}</p>}
        <Dial left={left} total={running.minutes * 60}><p role="timer" tabIndex={-1} ref={startHere} className="font-serif text-6xl tabular-nums outline-none">{clock(left)}</p></Dial>
        <p className="text-soft">Aklın dağılırsa fark et ve geri dön. Dönmek de alıştırmanın bir parçası.</p>
        <Button kind="quiet" onClick={() => {
          endEarly(store)
          setRunning(null)
        }}>Bitir</Button>
        <Button kind="quiet" onClick={home}>Süre işlerken Proof’a dön</Button>
      </Immersive>
    )
  }

  if (ended) {
    return (
      <Page title="Süre doldu" lead="Başlamak çoğu zaman en zor kısmıdır. Burada bırakmak da, devam etmek de serbest.">
        {ended.label && <p className="font-serif text-2xl break-words">{ended.label}</p>}
        <Button wide onClick={home}>Bugüne dön</Button>
        <p className="text-center"><Button kind="quiet" onClick={() => { readyChime(); setEnded(null); setRunning(startTimer(store, 10, ended.label)) }}>On dakika daha</Button></p>
      </Page>
    )
  }

  const sessions = store.of('session')
  const total = sessions.reduce((n, s) => n + s.minutes, 0)
  const ideas = [...new Set([action, ...store.of('habit').filter((h) => !h.archived && h.kind === 'build').map((h) => h.name)])].filter(Boolean).slice(0, 4)
  return (
    <Page title="Odak süresi" lead="Tek bir iş, belirli bir süre. Başlamak için iki dakika bile yeter.">
      <div>
        <Field label="Neye odaklanıyorsun?" singleLine value={label} onChange={setLabel} />
        {!label.trim() && <Chips label="Bugünkü işlerin" options={ideas} onPick={setLabel} />}
      </div>
      <Choice label="Kaç dakika?" value={minutes} onChange={setMinutes} options={[2, 10, 25, 45].map((value) => ({ value, label: `${value}` }))} />
      <Button wide onClick={() => {
        readyChime()
        setRunning(startTimer(store, minutes, label.trim()))
      }}>Başlat</Button>
      <p className="text-soft">Süre dolunca uygulama açıksa kısa bir ses duyarsın. Telefon sessizdeyse ya da kilitliyse ses çalmaz, ama süre işlemeye devam eder.</p>
      {sessions.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">{total} dakika odaklandın</h2>
          <ul className="mt-2 divide-y divide-rule">
            {sessions.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8).map((s) => (
              <li key={s.id} className="flex justify-between gap-4 py-2"><span className="min-w-0 break-words">{s.label || formatDay(s.date)}</span><span className="shrink-0 text-soft">{s.minutes} dk</span></li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  )
}

const hards = [
  { id: 'baslayamamak', title: 'Başlayamıyorum', note: 'İki dakikayla başla' },
  { id: 'birakmak', title: 'Vazgeçesim var', note: 'Karar vermeden önce şunlara bak' },
  { id: 'istek', title: 'Güçlü bir istek geldi', note: 'Dalga gibi yükselir ve iner' },
  { id: 'kaygi', title: 'Kaygılıyım ya da gerginim', note: 'Önce bedeni, sonra düşünceyi yavaşlat' },
  { id: 'suphe', title: 'Kendime inanmıyorum', note: 'Kanıtlarına bak' },
  { id: 'kizgin', title: 'Kendime kızgınım', note: 'Kendine üç yumuşak cümle' },
  { id: 'aksadi', title: 'Ara verdim, dönmek zor', note: 'En kısa dönüş yolu' },
] as const

const hardIcons: Record<(typeof hards)[number]['id'], ReactNode> = {
  baslayamamak: <Timer />, birakmak: <Fork />, istek: <TraitIcon id="sakinlik" />, kaygi: <Wind />, suphe: <Shield />, kizgin: <TraitIcon id="sefkat" />, aksadi: <TraitIcon id="azim" />,
}

const proofLine = (p: Proof) => (
  <li key={p.id}>
    <span className="block text-sm text-soft">{formatDay(p.date)}</span>
    <span className="font-serif text-xl break-words whitespace-pre-wrap">{p.text}</span>
  </li>
)

const URGE = 180
const waves = [
  'İsteği bedeninde bul. Göğsünde mi, midende mi, ellerinde mi?',
  'Onunla savaşma, itme de. Yalnızca izle.',
  'Şu an yükseliyor olabilir. Dalgalar tepeye çıkar ve iner.',
  'Nefesini izle. İstek bir emir değil, bir histir.',
  'Biraz değişti mi? Şiddetine on üzerinden bir sayı ver.',
  'Sürenin sonuna geldin. Buraya kadar izledin, birkaç nefes daha.',
]

export function HardPage({ id, goal }: { id?: string; goal: Goal | null }) {
  const store = useStore()
  const { open, swap } = useNav()
  const today = useToday()
  const [entries, setEntries] = useState<Entry[]>([])
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const [turn, setTurn] = useState(0)
  const [lines, setLines] = useState(['', '', ''])
  const left = useCountdown(endsAt, () => { setEndsAt(null); setOver(true) })

  useEffect(() => {
    let live = true
    getAllEntries().then((all) => { if (live) setEntries(all) }, () => {})
    return () => { live = false }
  }, [])

  const moments = store.of('moment')
  const helpful = (tool: string) => moments.filter((m) => m.tool === tool && m.helped).length
  const proofs = allProofs(entries, store.all)
  const note = store.of('profile')[0]?.note.trim()
  const plans = usePlans().slice(0, 4)
  const hard = hards.find((h) => h.id === id)
  /** Starts at once: at a hard moment a form to fill in is one thing too many. */
  const begin = (minutes: number) => {
    readyChime()
    startTimer(store, minutes, whole(entries.find((e) => e.date === today)?.action ?? ''))
    swap('focus')
  }

  if (!hard) {
    return (
      <Page title="Zor bir an mı?" lead="Doğru yerdesin. Hangisi sana daha yakın?">
        {note && (
          <Card tone="wash">
            <p className="text-soft">Kendine yazdığın not</p>
            <p className="mt-1 font-serif text-xl break-words whitespace-pre-wrap">{note}</p>
          </Card>
        )}
        <Card rows>
          <ul className="divide-y divide-rule">
            {hards.map((h) => (
              <li key={h.id}><Row icon={hardIcons[h.id]} title={h.title} note={helpful(h.id) ? `Daha önce ${helpful(h.id)} kez iyi geldi` : h.note} onClick={() => open('hard', h.id)} /></li>
            ))}
          </ul>
        </Card>
        {plans.length > 0 && (
          <Card>
            <h2 className="font-serif text-xl">Hazır planların</h2>
            <PlanList plans={plans} />
          </Card>
        )}
        <Card tone="wash">
          <h2 className="font-serif text-xl">Bundan daha ağırsa</h2>
          <p className="mt-1">
            Proof bir terapi değildir. Kendine zarar verme düşüncen varsa bunu tek başına taşıma. Hayatın tehlikedeyse ya da kendini güvende tutamıyorsan hemen 999’u, Türkiye’deysen 112’yi ara.
          </p>
          <ul className="mt-3 space-y-2">
            {([['999', 'Birleşik Krallık acil'], ['111', 'NHS ruh sağlığı desteği. Durum acil ama hayati tehlike yoksa'], ['116123', 'Samaritans, dertleşmek için. Birleşik Krallık, gece gündüz ücretsiz, İngilizce'], ['112', 'Türkiye acil']] as const).map(([n, name]) => (
              <li key={n}><a href={`tel:${n}`} className="flex min-h-11 items-center justify-between gap-4 text-pen"><span>{name}</span><span className="shrink-0 font-medium underline underline-offset-4">{n === '116123' ? '116 123' : n}</span></a></li>
            ))}
          </ul>
        </Card>
      </Page>
    )
  }

  if (hard.id === 'baslayamamak') {
    return (
      <Page title={hard.title} lead="Tamamını yapman gerekmiyor. Sadece iki dakika, sonra bırakmak serbest.">
        <Card>
          <ol className="list-inside list-decimal space-y-3 font-serif text-xl">
            <li>İşin ilk hareketini seç: dosyayı aç, ayakkabını giy.</li>
            <li>İki dakika boyunca kötü yapmana izin ver.</li>
            <li>Süreyi başlat ve telefonu kenara bırak.</li>
          </ol>
        </Card>
        <Button wide onClick={() => begin(2)}>İki dakikayı başlat</Button>
      </Page>
    )
  }

  if (hard.id === 'birakmak') {
    return (
      <Page title={hard.title} lead="Vazgeçmek bir seçenek. Ama kararı en kötü anında verme.">
        {goal && (
          <Card>
            <p className="text-soft">Bunu şunun için seçmiştin</p>
            <p className="font-serif text-2xl leading-snug break-words">{goal.outcome}</p>
            <p className="mt-4 text-soft">Bu an için planın vardı</p>
            <p className="font-serif text-xl break-words"><PlanLine plan={goal.plan} /></p>
          </Card>
        )}
        {proofs.length > 0 && (
          <Card>
            <h2 className="font-serif text-xl">Şimdiden yaptıkların</h2>
            <ul className="mt-2 space-y-3">{proofs.slice(0, 3).map(proofLine)}</ul>
          </Card>
        )}
        <Card tone="wash"><p className="font-serif text-xl">On dakika daha ver ya da en küçük hâlini yap. Sonra hâlâ vazgeçmek istersen, bu sakin bir karar olur.</p></Card>
        <Button wide onClick={() => begin(10)}>On dakikayı başlat</Button>
        <Helped tool={hard.id} />
      </Page>
    )
  }

  if (hard.id === 'istek') {
    const quits = store.of('habit').filter((h) => h.kind === 'quit' && !h.archived && h.tiny.trim())
    return (
      <Page title={hard.title} lead="İsteğe uymak ya da onu bastırmak zorunda değilsin. Üç dakika yalnızca izle.">
        {over ? <Helped tool={hard.id} /> : endsAt === null ? (
          <Button wide onClick={() => setEndsAt(Date.now() + URGE * 1000)}>Üç dakikayı başlat</Button>
        ) : (
          <Immersive ink={3} center>
            <Dial left={left} total={URGE}><p role="timer" className="font-serif text-5xl tabular-nums">{clock(left)}</p></Dial>
            <p aria-live="polite" className="min-h-24 font-serif text-2xl leading-snug">{waves[Math.min(waves.length - 1, Math.floor((URGE - left) / (URGE / waves.length)))]}</p>
            <Button kind="quiet" onClick={() => { setEndsAt(null); setOver(true) }}>Bitir</Button>
          </Immersive>
        )}
        {quits.length > 0 && (
          <Card tone="wash">
            <h2 className="font-serif text-xl">Yerine seçtiklerin</h2>
            <ul className="mt-2 space-y-2">{quits.map((h) => <li key={h.id} className="break-words"><span className="text-soft">{h.name}:</span> {h.tiny}</li>)}</ul>
          </Card>
        )}
      </Page>
    )
  }

  if (hard.id === 'kaygi') {
    const unfinished = store.of('thought').filter((t) => !t.done && t.date === today).at(-1)
    return (
      <Page title={hard.title} lead="Bu his rahatsız edici ama geçici. Üç küçük basamak:">
        <Card>
          <ol className="space-y-5">
            <li>
              <h2 className="font-serif text-xl">1. Etrafına bak</h2>
              <p>Gördüğün 5, dokunabildiğin 4, duyduğun 3, kokladığın 2 ve tattığın 1 şeyi say.</p>
            </li>
            <li>
              <h2 className="font-serif text-xl">2. Nefesini uzat</h2>
              <Button kind="quiet" onClick={() => open('breath')}>Nefese başla</Button>
            </li>
            <li>
              <h2 className="font-serif text-xl">3. Düşünceyi kâğıda indir</h2>
              <Button kind="quiet" onClick={() => open('thought', unfinished?.id)}>{unfinished ? 'Yarım kalan düşünceyi tart' : 'Bu düşünceyi tart'}</Button>
            </li>
          </ol>
        </Card>
        <Helped tool={hard.id} />
      </Page>
    )
  }

  if (hard.id === 'suphe') {
    return (
      <Page title={hard.title} lead="Şüphe bir his, kanıt ise kayıt. Kendi yazdıklarına bak.">
        {proofs.length === 0 ? (
          <Card>
            <p className="font-serif text-xl">Henüz kanıt yazmadın. İlki iki dakika uzağında.</p>
            <p className="mt-2 text-soft">Şimdi küçücük bir şey yap, sonra akşam sayfasına yaz.</p>
          </Card>
        ) : (
          <Card key={turn} className="animate-rise">
            <ul className="space-y-5">{somePastProofs(proofs, turn).map(proofLine)}</ul>
            {proofs.length > 3 && <div className="mt-3"><Button kind="quiet" onClick={() => setTurn(turn + 1)}>Başka kanıtlar göster</Button></div>}
          </Card>
        )}
        <Card tone="wash"><p className="font-serif text-xl">{proofs.length > 0 ? `Şimdiye kadar ${proofs.length} kanıt topladın. ` : ''}Emin hissetmeyi beklemene gerek yok. Sıradaki küçük adımı at, his sonra gelebilir.</p></Card>
        <Button wide onClick={() => begin(2)}>İki dakikalık bir adım at</Button>
        <Helped tool={hard.id} />
      </Page>
    )
  }

  if (hard.id === 'kizgin') {
    const asks = [
      ['Şu an zorlanıyorum, çünkü', 'bugün hiçbir şey yapamadım'],
      ['Böyle hissetmem normal, çünkü', 'herkesin böyle günleri oluyor'],
      ['Bir arkadaşım böyle hissetse ona şunu derdim', 'Kötü bir gün kim olduğunu belirlemez'],
    ] as const
    return (
      <Page title={hard.title} lead="Kendine sert davranmak insanı daha disiplinli yapmaz, çoğu zaman dönüşü geciktirir. Üç cümleyi tamamla.">
        <Card>
          <div className="space-y-6">
            {asks.map(([label, placeholder], i) => (
              <Field key={label} label={label} placeholder={placeholder} midSentence lines={2} value={lines[i]!} onChange={(v) => setLines(lines.map((l, j) => (j === i ? v : l)))} />
            ))}
          </div>
          <p className="mt-4 text-sm text-soft">Bu cümleler kaydedilmez, yalnızca şu an içindir.</p>
        </Card>
        <Helped tool={hard.id} />
      </Page>
    )
  }

  return (
    <Page title={hard.title} lead="Ara vermek yolun bir parçası. Telafi etmen gereken bir şey yok, yalnızca bir sonraki küçük adım var.">
      <Card>
        <ol className="space-y-4 font-serif text-xl">
          <li>1. Kaçan günleri doldurmaya çalışma. Bugünden başla.</li>
          <li>2. Adımının yarısının yarısını seç.</li>
          <li>3. Yap ve bugüne bir mühür bas.</li>
        </ol>
      </Card>
      <Button wide onClick={() => begin(2)}>İki dakikayla dön</Button>
      <Helped tool={hard.id} />
    </Page>
  )
}
