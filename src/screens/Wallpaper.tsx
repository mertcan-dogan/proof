import { useEffect, useMemo, useRef, useState } from 'react'
import { Card, Page } from '../components/Page'
import { Pick } from '../components/Pick'
import { PlantParts } from '../components/Plant'
import { StampParts } from '../components/Stamp'
import { useHour, skyAt } from '../components/Scene'
import { Button, Choice, Field } from '../components/ui'
import { addDays, type DayKey } from '../lib/dates'
import { getAllEntries } from '../lib/db'
import { inOrder, stageOf } from '../lib/habits'
import { fitWords, paint } from '../lib/paint'
import { handOver } from '../lib/share'
import { isStamped, stampsFor } from '../lib/stamps'
import { useStore } from '../lib/store'
import type { Entry, Goal } from '../lib/types'
import { useToday } from '../lib/useToday'

const skies = {
  dawn: { name: 'Şafak', sky: ['#66769f', '#dba39c', '#fbdcae'], hills: ['#cfb3ae', '#b4bfa8', '#97b19a'], ink: '#1f1c33', scheme: 'light' },
  day: { name: 'Gündüz', sky: ['#8ab4de', '#cfe2f2', '#f8edd3'], hills: ['#c4ddcc', '#a6ccb4', '#8abb9d'], ink: '#1f2d47', scheme: 'light' },
  dusk: { name: 'Akşam', sky: ['#2f3566', '#8c4f7c', '#eda176'], hills: ['#6c5f86', '#465a78', '#2c4159'], ink: '#ffffff', scheme: 'dark' },
  night: { name: 'Gece', sky: ['#0c132b', '#1d2a52', '#3f538c'], hills: ['#263459', '#1c2744', '#121a2e'], ink: '#ffffff', scheme: 'dark' },
} as const
type SkyName = keyof typeof skies

/** Grounds for the drawings that are not a landscape. The first is the widget's own dark one. */
const grounds = {
  charcoal: { name: 'Kömür', sky: ['#3c3c3c', '#242424'], ink: '#ffffff', mark: '#64a7f8', other: '#e39272', scheme: 'dark' },
  paper: { name: 'Kâğıt', sky: ['#fbf8f0', '#eee8d9'], ink: '#23293a', mark: '#2c4c86', other: '#b23c2b', scheme: 'light' },
  night: { name: 'Gece', sky: ['#26345f', '#0c132b'], ink: '#ffffff', mark: '#f0c66a', other: '#f0a08f', scheme: 'dark' },
  forest: { name: 'Orman', sky: ['#2f6b55', '#153628'], ink: '#ffffff', mark: '#d3e9b0', other: '#f0c66a', scheme: 'dark' },
  clay: { name: 'Kil', sky: ['#a84a36', '#5c2017'], ink: '#ffffff', mark: '#ffd3ae', other: '#ffffff', scheme: 'dark' },
} as const
type GroundName = keyof typeof grounds

const looks = { land: 'Manzara', seals: 'Mühür', climb: 'Dağ', year: 'Yılım', plain: 'Sade' } as const
type Look = keyof typeof looks

/** Where the words stand: under the clock, above what is drawn. */
const places: Record<Look, { middle: number; room: number; sizes?: number[] }> = {
  land: { middle: 440, room: 156 },
  seals: { middle: 440, room: 124 },
  climb: { middle: 430, room: 112 },
  year: { middle: 430, room: 112 },
  plain: { middle: 500, room: 240, sizes: [36, 32, 27, 24, 21, 18, 16, 14] },
}
const WIDE = 316

const KEPT = 'proof-wallpaper'
type Kept = { kind: 'who' | 'own' | 'none'; own: string; look: Look; ground: GroundName }
const readKept = (): Partial<Kept> => {
  try { return (JSON.parse(localStorage.getItem(KEPT) ?? '{}') ?? {}) as Partial<Kept> } catch { return {} }
}

interface Facts {
  /** Every seal so far. */ stars: number
  /** The seals of this goal. */ seals: number
  /** Every sealed day. */ sealed: Set<DayKey>
  today: DayKey
  plants: { id: string; kind: number; stage: number }[]
}

function Land({ sky, facts: { stars, plants } }: { sky: SkyName; facts: Facts }) {
  const s = skies[sky]
  const late = s.scheme === 'dark'
  return (
    <>
      {late && Array.from({ length: Math.min(stars, 84) }, (_, i) => {
        const x = 16 + ((i * 137) % 359), y = 300 + ((i * 89) % 83) - ((i * 53) % 280)
        // None behind the moon.
        const aside = Math.hypot(x - 316, y - 322) < 30 ? 60 : 0
        return <path key={i} d="M0-4 1-1 4 0 1 1 0 4-1 1-4 0-1-1z" fill="var(--color-sun)" transform={`translate(${x - aside} ${y}) scale(${0.8 + (i % 3) * 0.35})`} />
      })}
      {late
        ? <path d="M6-17a17 17 0 1 0 9 23A14 14 0 0 1 6-17z" transform="translate(318 322)" fill="var(--color-sun)" />
        : <><circle cx="312" cy="572" r="44" fill="var(--color-sun)" opacity=".25" /><circle cx="312" cy="572" r="27" fill="var(--color-sun)" /></>}
      <path d="M0 640C60 596 120 606 180 630s110-40 210-18V844H0z" fill={s.hills[0]} />
      <path d="M0 684c70-26 140-22 210 2s120-18 180-6V844H0z" fill={s.hills[1]} />
      <path d="M0 742c90-22 180-12 250-8s90-12 140-6V844H0z" fill={s.hills[2]} />
      {plants.map((p, i) => {
        const at = 195 + (i - (plants.length - 1) / 2) * Math.min(110, 350 / plants.length)
        // Leaves are edged in the colour of the hill behind them.
        return <g key={p.id} style={{ '--color-raised': s.hills[1] } as React.CSSProperties} transform={`translate(${at - 40 * 1.45} ${764 - 91 * 1.45 + (i % 2) * 8}) scale(1.45)`}><PlantParts kind={p.kind} stage={p.stage} /></g>
      })}
    </>
  )
}

/** The page of 28. A full one stays until the next seal begins a new one. */
const onPage = (seals: number) => (seals ? ((seals - 1) % 28) + 1 : 0)

function Seals({ ink, seals }: { ink: string; seals: number }) {
  const filled = onPage(seals)
  return Array.from({ length: 28 }, (_, i) => {
    const x = 34 + (i % 7) * 46.3, y = 520 + Math.floor(i / 7) * 48
    return i < filled
      ? <g key={i} transform={`translate(${x} ${y}) scale(.69)`}><StampParts number={i} /></g>
      : <circle key={i} cx={x + 22} cy={y + 22} r="15" fill={ink} opacity=".1" />
  })
}

/** 28 even steps on a path that winds up to the top. */
const steps = (() => {
  const line = Array.from({ length: 801 }, (_, i) => {
    const t = i / 800
    return [150 + 100 * t + 100 * (1 - t) ** 0.85 * Math.sin(t * Math.PI * 4.6 + 0.4), 738 - 196 * t] as const
  })
  const far = line.map(() => 0)
  for (let i = 1; i < line.length; i++) far[i] = far[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1])
  return Array.from({ length: 28 }, (_, i) => line[far.findIndex((d) => d >= (far.at(-1)! * i) / 27 - 1e-6)]!)
})()

function Climb({ ground, seals }: { ground: (typeof grounds)[GroundName]; seals: number }) {
  const filled = onPage(seals)
  return (
    <>
      <path d="M-40 844 70 640l60 70 50-48 210 182z" fill={ground.ink} opacity=".05" />
      <path d="M-70 844 250 526l210 318z" fill={ground.ink} opacity=".09" />
      <path d="M250 526l34 52-22-8-16 14-18-12-20 10z" fill={ground.ink} opacity=".2" />
      <path d="M250 528v-34" stroke={ground.ink} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M251 494l24 8-24 9z" fill={ground.other} />
      {steps.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i < filled ? 5.5 : 3.5} fill={i < filled ? ground.mark : ground.ink} opacity={i < filled ? 1 : 0.35} />
      ))}
      {filled > 0 && <circle cx={steps[filled - 1]![0]} cy={steps[filled - 1]![1]} r="10.5" fill="none" stroke={ground.mark} strokeWidth="2" />}
    </>
  )
}

function YearDots({ ground, sealed, today }: { ground: (typeof grounds)[GroundName]; sealed: Set<DayKey>; today: DayKey }) {
  const first = `${today.slice(0, 4)}-01-01`
  const days: DayKey[] = []
  for (let d = first; d.slice(0, 4) === first.slice(0, 4); d = addDays(d, 1)) days.push(d)
  const spot = (i: number) => [38.6 + (i % 23) * 14.2, 530 + Math.floor(i / 23) * 14.2] as const
  const dots = (some: boolean, r: number) => days.map((d, i) => {
    const [x, y] = spot(i)
    return sealed.has(d) === some ? `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z` : ''
  }).join('')
  const [x, y] = spot(days.indexOf(today))
  const count = days.filter((d) => sealed.has(d)).length
  return (
    <>
      <text x="195" y="511" textAnchor="middle" fill={ground.ink} opacity=".75" className="font-sans" style={{ fontSize: 14 }}>{count ? `${first.slice(0, 4)}, ${count} mühürlü gün` : first.slice(0, 4)}</text>
      <path d={dots(false, 3.5)} fill={ground.ink} opacity=".2" />
      <path d={dots(true, 4.8)} fill={ground.mark} />
      <circle cx={x} cy={y} r="7" fill="none" stroke={ground.other} strokeWidth="2" />
    </>
  )
}

/** The seals' inks belong to the picture's ground, not to whether the app is light or dark. */
const inksOf = (...inks: string[]) => Object.fromEntries(inks.map((c, i) => [`--color-stamp-${i + 1}`, c]))
const inksOn = { light: inksOf('#2c4c86', '#b23c2b', '#2b6e54', '#7a3f7c'), dark: inksOf('#a5bbe8', '#f0a08f', '#8dceb0', '#d9a8db') }

const coloursOf = (look: Look, sky: SkyName, ground: GroundName) => (look === 'land' ? skies[sky] : grounds[ground])

/** One of the drawings, at the size of a phone. */
function Picture({ look, sky, ground, words, facts, drawing, className = '' }: {
  look: Look; sky: SkyName; ground: GroundName; words: string; facts: Facts
  /** The one that will be saved. The others are only there to choose from. */ drawing?: React.RefObject<SVGSVGElement | null>
  className?: string
}) {
  const colours = coloursOf(look, sky, ground), g = grounds[ground]
  const { middle, room, sizes } = places[look]
  const { size, lines } = useMemo(() => fitWords(words, WIDE, room, undefined, sizes), [words, room, sizes])
  return (
    <svg
      ref={drawing} viewBox="0 0 390 844" role={drawing ? 'img' : undefined} aria-label={drawing ? `Duvar kâğıdının önizlemesi: ${looks[look]}` : undefined} aria-hidden={drawing ? undefined : true}
      className={`block w-full ${className}`} style={{ colorScheme: colours.scheme, background: `linear-gradient(${colours.sky.join(',')})`, ...(look === 'land' ? {} : { '--color-raised': g.sky[1], ...inksOn[g.scheme] }) } as React.CSSProperties}
    >
      {look === 'land' && <Land sky={sky} facts={facts} />}
      {look === 'seals' && <Seals ink={g.ink} seals={facts.seals} />}
      {look === 'climb' && <Climb ground={g} seals={facts.seals} />}
      {look === 'year' && <YearDots ground={g} sealed={facts.sealed} today={facts.today} />}
      {look === 'plain' && (facts.seals > 0
        ? <g transform={`translate(163 ${words.trim() ? 660 : 500})`}><StampParts number={facts.seals - 1} /></g>
        : <circle cx="195" cy={words.trim() ? 692 : 532} r="24" fill={g.ink} opacity=".12" />)}
      {lines.map((text, i) => (
        <text key={i} x="195" y={middle + size * 0.32 + (i - (lines.length - 1) / 2) * size * 1.37} textAnchor="middle" fill={colours.ink} className="font-serif" style={{ fontSize: size }}>{text}</text>
      ))}
    </svg>
  )
}

const about: Record<Look, string> = {
  land: 'Bahçen ve günün göğü. Akşam ve gece göğünde her mührün bir yıldız.',
  seals: 'Bu hedefin mühür sayfası. Boş yerler sıradaki mühürlerini bekler.',
  climb: 'Her mührün zirveye bir adım. 28 mühürde bayrağa varırsın.',
  year: 'Her nokta bu yılın bir günü. Parlaklar mühürlediğin günler, halkalı olan bugün.',
  plain: 'Yalnız cümlen ve son mührün.',
}

export function WallpaperPage({ goal }: { goal: Goal }) {
  const store = useStore()
  const today = useToday()
  const now = skyAt(useHour())
  const [sky, setSky] = useState<SkyName>(now)
  const [look, setLook] = useState<Look>(() => (Object.keys(looks) as Look[]).find((l) => l === readKept().look) ?? 'land')
  const [ground, setGround] = useState<GroundName>(() => (Object.keys(grounds) as GroundName[]).find((g) => g === readKept().ground) ?? 'charcoal')
  const rule = store.of('profile')[0]?.rules[0] ?? ''
  const who = `Ben her gün ${goal.identity} biriyim.`
  const [kind, setKind] = useState<Kept['kind']>(() => (['own', 'none'] as const).find((k) => k === readKept().kind) ?? 'who')
  const [own, setOwn] = useState(() => { const kept = readKept().own; return typeof kept === 'string' ? kept : rule })
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [note, setNote] = useState('')
  const drawing = useRef<SVGSVGElement>(null)
  /** Ready before it is asked for, so the phone still counts the tap when the menu opens. */
  const [ready, setReady] = useState<File | null>(null)

  useEffect(() => {
    let live = true
    getAllEntries().then((all) => { if (live) setEntries(all) }, () => { if (live) setEntries([]) })
    return () => { live = false }
  }, [])
  useEffect(() => { try { localStorage.setItem(KEPT, JSON.stringify({ kind, own, look, ground })) } catch { /* Chosen again next time. */ } }, [kind, own, look, ground])
  const words = kind === 'who' ? who : kind === 'own' ? own : ''
  const checks = store.of('check')
  const all = inOrder(store.of('habit').filter((h) => !h.archived))
  const living = all.length
  const plants = all.slice(0, 5)
    .map((h) => ({ id: h.id, kind: h.plant, stage: stageOf(checks.filter((c) => c.habitId === h.id).length) }))
  const stamped = useMemo(() => {
    const some = (entries ?? []).filter(isStamped)
    return { stars: some.length, seals: stampsFor(some, goal.id).length, sealed: new Set(some.map((e) => e.date)) }
  }, [entries, goal.id])
  const facts: Facts = { ...stamped, today, plants }

  useEffect(() => {
    if (!entries) return
    let live = true
    setReady(null)
    // Waits until the typing stops.
    const t = setTimeout(() => {
      const phone = Math.min(3, window.devicePixelRatio || 1)
      const wide = Math.max(1170, Math.round(Math.min(screen.width, screen.height) * phone))
      const high = Math.round(wide * Math.min(2.3, Math.max(1.7, Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height) || 2.16)))
      paint(drawing.current!, [...coloursOf(look, sky, ground).sky], wide, high).then(
        (b) => { if (live) setReady(new File([b], 'proof-duvar-kagidi.png', { type: 'image/png' })) },
        () => { if (live) setNote('Resim hazırlanamadı. Lütfen tekrar dene.') },
      )
    }, 300)
    return () => { live = false; clearTimeout(t) }
  }, [entries, look, sky, ground, words, today, checks.length])

  const save = () => {
    setNote('')
    handOver(ready!).then(
      (done) => setNote(done ? 'Resim hazır. Şimdi aşağıdaki adımlarla kilit ekranına koy.' : 'Vazgeçtin, resim kaydedilmedi.'),
      () => setNote('Resim kaydedilemedi. Lütfen tekrar dene.'),
    )
  }
  if (!entries) return null
  const { room, sizes } = places[look]
  return (
    <Page title="Kilit ekranın" lead="Yolun telefonunun duvar kâğıdı olsun. Bir tasarım ve bir renk seç.">
      <Picture look={look} sky={sky} ground={ground} words={words} facts={facts} drawing={drawing} className="mx-auto max-w-64 rounded-[2rem] shadow-card" />
      <Pick
        label="Tasarım" value={look} onChange={setLook}
        options={(Object.keys(looks) as Look[]).map((value) => ({ value, name: looks[value], picture: <Picture look={value} sky={sky} ground={ground} words="" facts={facts} /> }))}
      />
      <p className="text-soft">{about[look]}</p>
      {look === 'land'
        ? <Choice label="Gökyüzü" value={sky} onChange={setSky} options={(Object.keys(skies) as SkyName[]).map((value) => ({ value, label: skies[value].name }))} />
        : (
          <Pick
            label="Renk" value={ground} onChange={setGround}
            options={(Object.keys(grounds) as GroundName[]).map((value) => ({ value, name: grounds[value].name, picture: <span className="grid h-12 place-items-center" style={{ background: `linear-gradient(${grounds[value].sky.join(',')})` }}><span className="size-3.5 rounded-full" style={{ background: grounds[value].mark }} /></span> }))}
          />
        )}
      <Choice label="Üstünde ne yazsın?" value={kind} onChange={setKind} options={[{ value: 'who', label: 'Kimliğim' }, { value: 'own', label: 'Cümlem' }, { value: 'none', label: 'Yazısız' }]} />
      {kind === 'own' && <Field label="Cümlen" hint="Kısa olursa daha iyi görünür." placeholder="Küçük de olsa başla" value={own} onChange={setOwn} lines={2} />}
      {fitWords(words, WIDE, room, undefined, sizes).cut && <p role="status" className="text-soft">Bu cümle resme sığmıyor, sonu kesildi. Biraz kısaltırsan tamamı görünür.</p>}
      {look === 'land' && plants.length < living && <p className="text-soft">Resimde ilk beş alışkanlığın var. Sıralarını Alışkanlık sayfasında değiştirebilirsin.</p>}
      <Button wide disabled={!ready} onClick={save}>{ready ? 'Resmi kaydet' : 'Hazırlanıyor'}</Button>
      {note && <p role="status">{note}</p>}
      <Card>
        <h2 className="font-serif text-xl">Nasıl konur?</h2>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>“Resmi kaydet”e, açılan menüden “Save Image”a (Görüntüyü Kaydet) dokun.</li>
          <li>Photos’ta (Fotoğraflar) resmi aç, paylaş simgesine dokun.</li>
          <li>“Use as Wallpaper”ı (Duvar Kâğıdı Olarak Kullan) seç.</li>
        </ol>
        <p className="mt-3 text-soft">Resim kendiliğinden değişmez. Mühürlerin arttıkça istediğin zaman yenisini kaydedebilirsin. Yazdığın cümleyi telefonuna bakan herkes görür.</p>
      </Card>
    </Page>
  )
}
