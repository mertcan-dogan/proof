import { useEffect, useMemo, useRef, useState } from 'react'
import { Card, Page } from '../components/Page'
import { PlantParts } from '../components/Plant'
import { useHour, skyAt } from '../components/Scene'
import { Button, Choice, Field } from '../components/ui'
import { getAllEntries } from '../lib/db'
import { inOrder, stageOf } from '../lib/habits'
import { fitWords, paint } from '../lib/paint'
import { handOver } from '../lib/share'
import { isStamped } from '../lib/stamps'
import { useStore } from '../lib/store'
import type { Goal } from '../lib/types'

const skies = {
  dawn: { name: 'Şafak', sky: ['#66769f', '#dba39c', '#fbdcae'], hills: ['#cfb3ae', '#b4bfa8', '#97b19a'], ink: '#1f1c33', scheme: 'light' },
  day: { name: 'Gündüz', sky: ['#8ab4de', '#cfe2f2', '#f8edd3'], hills: ['#c4ddcc', '#a6ccb4', '#8abb9d'], ink: '#1f2d47', scheme: 'light' },
  dusk: { name: 'Akşam', sky: ['#2f3566', '#8c4f7c', '#eda176'], hills: ['#6c5f86', '#465a78', '#2c4159'], ink: '#ffffff', scheme: 'dark' },
  night: { name: 'Gece', sky: ['#0c132b', '#1d2a52', '#3f538c'], hills: ['#263459', '#1c2744', '#121a2e'], ink: '#ffffff', scheme: 'dark' },
} as const
type SkyName = keyof typeof skies

/** Under the clock and the moon, above the sun and the hills. */
const MIDDLE = 440, ROOM = 156, WIDE = 316

const KEPT = 'proof-wallpaper'
type Kept = { kind: 'who' | 'own' | 'none'; own: string }
const readKept = (): Partial<Kept> => {
  try { return (JSON.parse(localStorage.getItem(KEPT) ?? '{}') ?? {}) as Partial<Kept> } catch { return {} }
}

/** The evening's landscape at the size of a phone, with a star for every seal so far. */
function Picture({ sky, words, stars, plants, drawing }: {
  sky: SkyName; words: string; stars: number; plants: { id: string; kind: number; stage: number }[]; drawing: React.RefObject<SVGSVGElement | null>
}) {
  const s = skies[sky]
  const { size, lines } = useMemo(() => fitWords(words, WIDE, ROOM), [words])
  const line = size * 1.37
  const late = s.scheme === 'dark'
  return (
    <svg ref={drawing} viewBox="0 0 390 844" role="img" aria-label="Duvar kâğıdının önizlemesi" className="mx-auto block w-full max-w-64 rounded-[2rem] shadow-card" style={{ colorScheme: s.scheme, background: `linear-gradient(${s.sky.join(',')})` }}>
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
      {lines.map((text, i) => (
        <text key={i} x="195" y={MIDDLE + size * 0.32 + (i - (lines.length - 1) / 2) * line} textAnchor="middle" fill={s.ink} className="font-serif" style={{ fontSize: size }}>{text}</text>
      ))}
    </svg>
  )
}

export function WallpaperPage({ goal }: { goal: Goal }) {
  const store = useStore()
  const now = skyAt(useHour())
  const [sky, setSky] = useState<SkyName>(now)
  const rule = store.of('profile')[0]?.rules[0] ?? ''
  const who = `Ben her gün ${goal.identity} biriyim.`
  const [kind, setKind] = useState<Kept['kind']>(() => (['own', 'none'] as const).find((k) => k === readKept().kind) ?? 'who')
  const [own, setOwn] = useState(() => { const kept = readKept().own; return typeof kept === 'string' ? kept : rule })
  const [stars, setStars] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const drawing = useRef<SVGSVGElement>(null)
  /** Ready before it is asked for, so the phone still counts the tap when the menu opens. */
  const [ready, setReady] = useState<File | null>(null)

  useEffect(() => {
    let live = true
    getAllEntries().then((all) => { if (live) setStars(all.filter(isStamped).length) }, () => { if (live) setStars(0) })
    return () => { live = false }
  }, [])
  useEffect(() => { try { localStorage.setItem(KEPT, JSON.stringify({ kind, own })) } catch { /* Chosen again next time. */ } }, [kind, own])
  const words = kind === 'who' ? who : kind === 'own' ? own : ''
  const checks = store.of('check')
  const all = inOrder(store.of('habit').filter((h) => !h.archived))
  const living = all.length
  const plants = all.slice(0, 5)
    .map((h) => ({ id: h.id, kind: h.plant, stage: stageOf(checks.filter((c) => c.habitId === h.id).length) }))

  useEffect(() => {
    if (stars === null) return
    let live = true
    setReady(null)
    // Waits until the typing stops.
    const t = setTimeout(() => {
      const phone = Math.min(3, window.devicePixelRatio || 1)
      const wide = Math.max(1170, Math.round(Math.min(screen.width, screen.height) * phone))
      const high = Math.round(wide * Math.min(2.3, Math.max(1.7, Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height) || 2.16)))
      paint(drawing.current!, [...skies[sky].sky], wide, high).then(
        (b) => { if (live) setReady(new File([b], 'proof-duvar-kagidi.png', { type: 'image/png' })) },
        () => { if (live) setNote('Resim hazırlanamadı. Lütfen tekrar dene.') },
      )
    }, 300)
    return () => { live = false; clearTimeout(t) }
  }, [stars, sky, words, checks.length])

  const save = () => {
    setNote('')
    handOver(ready!).then(
      (done) => setNote(done ? 'Resim hazır. Şimdi aşağıdaki adımlarla kilit ekranına koy.' : 'Vazgeçtin, resim kaydedilmedi.'),
      () => setNote('Resim kaydedilemedi. Lütfen tekrar dene.'),
    )
  }
  if (stars === null) return null
  return (
    <Page title="Kilit ekranın" lead="Bahçen ve mühürlerin telefonunun duvar kâğıdı olsun. Akşam ve gece göğünde her mührün bir yıldız.">
      <Picture sky={sky} words={words} stars={stars} plants={plants} drawing={drawing} />
      <Choice label="Gökyüzü" value={sky} onChange={setSky} options={(Object.keys(skies) as SkyName[]).map((value) => ({ value, label: skies[value].name }))} />
      <Choice label="Üstünde ne yazsın?" value={kind} onChange={setKind} options={[{ value: 'who', label: 'Kimliğim' }, { value: 'own', label: 'Cümlem' }, { value: 'none', label: 'Yazısız' }]} />
      {kind === 'own' && <Field label="Cümlen" hint="Kısa olursa daha iyi görünür." placeholder="Küçük de olsa başla" value={own} onChange={setOwn} lines={2} />}
      {fitWords(words, WIDE, ROOM).cut && <p role="status" className="text-soft">Bu cümle resme sığmıyor, sonu kesildi. Biraz kısaltırsan tamamı görünür.</p>}
      {plants.length < living && <p className="text-soft">Resimde ilk beş alışkanlığın var. Sıralarını Alışkanlık sayfasında değiştirebilirsin.</p>}
      <Button wide disabled={!ready} onClick={save}>{ready ? 'Resmi kaydet' : 'Hazırlanıyor'}</Button>
      {note && <p role="status">{note}</p>}
      <Card>
        <h2 className="font-serif text-xl">Nasıl konur?</h2>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>“Resmi kaydet”e, açılan menüden “Save Image”a (Görüntüyü Kaydet) dokun.</li>
          <li>Photos’ta (Fotoğraflar) resmi aç, paylaş simgesine dokun.</li>
          <li>“Use as Wallpaper”ı (Duvar Kâğıdı Olarak Kullan) seç.</li>
        </ol>
        <p className="mt-3 text-soft">Yıldızların arttıkça istediğin zaman yenisini kaydedebilirsin. Yazdığın cümleyi telefonuna bakan herkes görür.</p>
      </Card>
    </Page>
  )
}
