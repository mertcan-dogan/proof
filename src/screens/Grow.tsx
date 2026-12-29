import { useState, type ReactNode } from 'react'
import { Bar } from '../components/charts'
import { CourseIcon } from '../components/CourseIcon'
import { Bubble, Compass, Envelope, Flask, Fork, Look, Path, Person, Star, Ring, Scales, Shield, Swap, Three, Timer, Wind } from '../components/icons'
import { TraitIcon } from '../components/TraitIcon'
import { Card, Row } from '../components/Page'
import { onInk } from '../components/Stamp'
import { Button } from '../components/ui'
import { courseOf } from '../content/courses'
import { CHAPTER, traitOf } from '../content/traits'
import { currentFocus, doneMissions, openMission } from '../lib/growth'
import { useNav, type PageName } from '../lib/nav'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

type Tool = [icon: ReactNode, title: string, note: string, page: PageName, id?: string]

/** Each corner of the toolbox has its own ink. */
function Group({ title, tools, ink }: { title: string; tools: Tool[]; ink: 1 | 2 | 3 | 4 }) {
  const { open } = useNav()
  return (
    <section>
      <h2 className="font-serif text-2xl">{title}</h2>
      <ul className="mt-2 grid grid-cols-2 gap-3">
        {tools.map(([icon, name, note, page, id]) => (
          <li key={name} className="flex">
            <button type="button" onClick={() => open(page, id)} className="flex w-full min-w-0 flex-col items-start rounded-2xl bg-raised p-4 text-left shadow-card transition-transform active:scale-[0.97]">
              <span className="grid size-11 place-items-center rounded-xl" style={{ color: `var(--color-stamp-${ink})`, background: `color-mix(in srgb, var(--color-stamp-${ink}) 13%, transparent)` }}>{icon}</span>
              <span className="mt-2 block leading-tight font-medium break-words hyphens-auto">{name}</span>
              <span className="mt-0.5 line-clamp-2 text-sm leading-snug break-words text-soft">{note}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Whether the whole toolbox is left open on this phone. */
const ALL = 'proof-all-tools'

export function Grow() {
  const store = useStore()
  const { open } = useNav()
  const today = useToday()
  const focus = currentFocus(store.of('focus'))
  const trait = focus && traitOf(focus.trait)
  const missions = store.of('mission')
  const count = focus ? doneMissions(missions, focus.id).length : 0
  const mission = focus && openMission(missions, focus.id)
  const letters = store.of('letter')
  const arrived = letters.some((l) => l.sealed && !l.opened && l.openOn <= today)
  const thoughts = store.of('thought').filter((t) => t.done).length
  const waiting = store.of('experiment').filter((e) => e.started && !e.done).length
  const evidence = store.of('belief').reduce((n, b) => n + b.evidence.length, 0)
  const dreams = store.of('dream').filter((d) => !d.done).length
  const plans = store.of('plan').length + 1
  const decisions = store.of('decision').length
  const run = store.of('course').find((c) => !c.endedAt)

  const [all, setAll] = useState(() => { try { return localStorage.getItem(ALL) === '1' } catch { return false } })
  const toggle = () => {
    setAll(!all)
    try { localStorage.setItem(ALL, all ? '0' : '1') } catch { /* Folded again next time. */ }
  }

  return (
    <div className="space-y-7">
      <h1 className="font-serif text-4xl">Gelişim</h1>
      {focus && trait ? (
        <section className="rounded-2xl p-5 shadow-card" style={onInk(3)}>
          <p className="text-soft">Üzerinde çalıştığın özellik</p>
          <h2 className="flex items-center justify-between font-serif text-3xl">{trait.name}<span className="text-pen"><TraitIcon id={trait.id} /></span></h2>
          <p className="mt-1 text-pen">Ben {trait.identity} biriyim.</p>
          <div className="mt-4"><Bar value={count} max={CHAPTER} /></div>
          <p className="mt-1 text-sm text-soft">{Math.min(count, CHAPTER)} / {CHAPTER} görev</p>
          {mission && <p className="mt-4 font-serif text-xl break-words">{mission.text}</p>}
          <div className="mt-4"><Button wide onClick={() => open('mission', focus.id)}>{mission ? 'Göreve bak' : count >= CHAPTER ? 'Bölümü tamamla' : 'Görev seç'}</Button></div>
          <p className="mt-2 text-center"><Button kind="quiet" onClick={() => open('traits')}>Bütün özellikler</Button></p>
        </section>
      ) : (
        <Card>
          <ul aria-hidden className="flex gap-4 text-pen">{['cesaret', 'sabir', 'odak', 'sefkat', 'merak'].map((t) => <li key={t}><TraitIcon id={t} /></li>)}</ul>
          <h2 className="mt-2 font-serif text-3xl leading-tight">Hangi yanını güçlendirmek istersin?</h2>
          <p className="mt-2 text-soft">Cesaret, sabır, odak, öz şefkat… Birini seç ve onu on küçük görevle gerçek hayatta çalıştır.</p>
          <div className="mt-4"><Button wide onClick={() => open('traits')}>Bir özellik seç</Button></div>
        </Card>
      )}
      <section>
        <h2 className="font-serif text-2xl">Bugün neye ihtiyacın var?</h2>
        <Card rows className="mt-2">
          <ul className="divide-y divide-rule">
            {arrived && <li><Row icon={<Envelope />} title="Bir mektubun geldi" note="Geçmişteki sen yazdı" onClick={() => open('letters')} /></li>}
            {run && <li><Row icon={<CourseIcon id={run.course} />} title={courseOf(run.course)?.name ?? 'Yolculuğun'} note={`${run.days.length} / 7 durak`} onClick={() => open('course', run.course)} /></li>}
            <li><Row icon={<Scales />} title="Aklıma bir düşünce takıldı" note="Onu kanıtla karşılaştır" onClick={() => open('thoughts')} /></li>
            <li><Row icon={<Fork />} title="Bir karar vermem gerek" note="Seç, yaz, sonra dönüp bak" onClick={() => open('decisions')} /></li>
            <li><Row icon={<Timer />} title="Odaklanmak istiyorum" note="Tek iş, belirli bir süre" onClick={() => open('focus')} /></li>
            <li><Row icon={<Person />} title="Yönümü düşünmek istiyorum" note="Olmak istediğin kişi ve üç değerin" onClick={() => open('profile')} /></li>
          </ul>
        </Card>
      </section>
      <button type="button" aria-expanded={all} onClick={toggle} className="flex min-h-12 w-full items-center justify-between font-medium text-pen">
        Bütün araçlar <span aria-hidden className={`font-serif text-2xl transition-transform ${all ? 'rotate-90' : ''}`}>›</span>
      </button>
      {all && <div className="animate-rise space-y-7">
      <Group title="Şu an için" ink={2} tools={[
        [<Ring />, 'Zor bir an', 'Vazgeçme isteği, kaygı', 'hard'],
        [<Shield />, 'Eğer, o zaman', plans ? `${plans} hazır plan` : 'Zor anlar için önceden karar ver', 'plans'],
        [<Timer />, 'Odak süresi', 'Tek iş, belirli bir süre', 'focus'],
        [<Wind />, 'Uzun nefes', 'Bir ila üç dakika', 'breath'],
      ]} />
      <Group title="Düşüncelerin" ink={1} tools={[
        [<Scales />, 'Düşünceyi tart', thoughts ? `${thoughts} düşünce tarttın` : 'Kanıtla karşılaştır', 'thoughts'],
        [<Flask />, 'Düşünce deneyi', waiting ? `${waiting} deney sonuç bekliyor` : 'Bir tahminini gerçekte sına', 'experiments'],
        [<Swap />, 'Eski hikâye, yeni hikâye', evidence ? `${evidence} kanıt topladın` : 'Kendini yeniden anlat', 'beliefs'],
        [<Fork />, 'Karar defteri', decisions ? `${decisions} karar` : 'Seç, yaz, sonra dönüp bak', 'decisions'],
      ]} />
      <Group title="Yönün" ink={3} tools={[
        [<Person />, 'Olmak istediğim kişi', store.of('profile')[0]?.values.join(', ') || 'Yönün ve üç değerin', 'profile'],
        [<Compass />, 'Pusula', 'Hayatının on parçası', 'compass'],
        [<Star />, 'Sıradaki hedefler', dreams ? `${dreams} hedef bekliyor` : 'Sonrası için bir kenara yaz', 'dreams'],
        [<Envelope />, 'Geleceğe mektup', arrived ? 'Bir mektubun geldi!' : letters.length ? `${letters.length} mektup` : 'İlerideki sana yaz', 'letters'],
      ]} />
      <Group title="Keşfet" ink={4} tools={[
        [<Path />, 'Yolculuklar', run ? `${courseOf(run.course)?.name}, ${run.days.length} / 7 durak` : 'Yedi duraklı kısa yollar', 'courses'],
        [<Bubble />, 'Günün sorusu', 'Her gün bir tane', 'questions'],
        [<Three />, 'Üç iyi şey', 'Bugün iyi gidenleri yakala', 'good'],
        [<Look />, 'Proof nasıl çalışır?', 'İki dakikalık rehber', 'guide'],
      ]} />
      </div>}
    </div>
  )
}
