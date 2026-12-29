import type { ReactNode } from 'react'
import { Bar } from '../components/charts'
import { Bubble, Compass, Envelope, Flask, Look, Path, Person, Rise, Ring, Scales, Swap, Timer, Wind } from '../components/icons'
import { TraitIcon } from '../components/TraitIcon'
import { Card, Row } from '../components/Page'
import { Button } from '../components/ui'
import { courseOf } from '../content/courses'
import { CHAPTER, traitOf } from '../content/traits'
import { currentFocus, doneMissions, openMission } from '../lib/growth'
import { useNav, type PageName } from '../lib/nav'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

type Tool = [icon: ReactNode, title: string, note: string, page: PageName, id?: string]

function Group({ title, tools }: { title: string; tools: Tool[] }) {
  const { open } = useNav()
  return (
    <Card className="pb-2">
      <h2 className="font-serif text-2xl">{title}</h2>
      <ul className="mt-1 divide-y divide-rule">
        {tools.map(([icon, name, note, page, id]) => <li key={name}><Row icon={icon} title={name} note={note} onClick={() => open(page, id)} /></li>)}
      </ul>
    </Card>
  )
}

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
  const run = store.of('course').find((c) => !c.endedAt)

  return (
    <div className="space-y-5">
      <h1 className="font-serif text-4xl">Gelişim</h1>
      {focus && trait ? (
        <Card>
          <p className="text-soft">Üzerinde çalıştığın özellik</p>
          <h2 className="flex items-center justify-between font-serif text-3xl">{trait.name}<span className="text-pen"><TraitIcon id={trait.id} /></span></h2>
          <p className="mt-1 text-pen">Ben {trait.identity} biriyim.</p>
          <div className="mt-4"><Bar value={count} max={CHAPTER} /></div>
          <p className="mt-1 text-sm text-soft">{Math.min(count, CHAPTER)} / {CHAPTER} görev</p>
          {mission && <p className="mt-4 font-serif text-xl break-words">{mission.text}</p>}
          <div className="mt-4"><Button wide onClick={() => open('mission', focus.id)}>{mission ? 'Göreve bak' : count >= CHAPTER ? 'Bölümü tamamla' : 'Görev seç'}</Button></div>
          <p className="mt-2 text-center"><Button kind="quiet" onClick={() => open('traits')}>Bütün özellikler</Button></p>
        </Card>
      ) : (
        <Card>
          <ul aria-hidden className="flex gap-4 text-pen">{['cesaret', 'sabir', 'odak', 'sefkat', 'merak'].map((t) => <li key={t}><TraitIcon id={t} /></li>)}</ul>
          <h2 className="mt-2 font-serif text-3xl leading-tight">Hangi yanını güçlendirmek istersin?</h2>
          <p className="mt-2 text-soft">Cesaret, sabır, odak, öz şefkat… Birini seç ve onu on küçük görevle gerçek hayatta çalıştır.</p>
          <div className="mt-4"><Button wide onClick={() => open('traits')}>Bir özellik seç</Button></div>
        </Card>
      )}
      <Group title="Şu an için" tools={[
        [<Ring />, 'Zor bir an', 'Vazgeçme isteği, kaygı, kendinden şüphe', 'hard'],
        [<Timer />, 'Odak süresi', 'Tek iş, belirli bir süre', 'focus'],
        [<Wind />, 'Uzun nefes', 'Bir ila üç dakika', 'breath'],
      ]} />
      <Group title="Düşüncelerin" tools={[
        [<Scales />, 'Düşünceyi tart', thoughts ? `${thoughts} düşünce tarttın` : 'Zorlayan bir düşünceyi kanıtla karşılaştır', 'thoughts'],
        [<Flask />, 'Düşünce deneyi', waiting ? `${waiting} deney sonuç bekliyor` : 'Bir tahminini gerçekte sına', 'experiments'],
        [<Swap />, 'Eski hikâye, yeni hikâye', evidence ? `${evidence} kanıt topladın` : 'Kendini anlatan cümleyi değiştir', 'beliefs'],
      ]} />
      <Group title="Yönün" tools={[
        [<Person />, 'Olmak istediğim kişi', store.of('profile')[0]?.values.join(', ') || 'Yönün ve üç değerin', 'profile'],
        [<Compass />, 'Pusula', 'Hayatının on parçasına ayda bir bak', 'compass'],
        [<Rise />, 'Sıradaki hedefler', dreams ? `${dreams} hedef bekliyor` : 'Sonrası için bir kenara yaz', 'dreams'],
        [<Envelope />, 'Geleceğe mektup', arrived ? 'Bir mektubun geldi!' : letters.length ? `${letters.length} mektup` : 'İlerideki sana yaz', 'letters'],
      ]} />
      <Group title="Keşfet" tools={[
        [<Path />, 'Yolculuklar', run ? `${courseOf(run.course)?.name}, ${run.days.length} / 7 durak` : 'Yedi duraklı kısa yollar', 'courses'],
        [<Bubble />, 'Günün sorusu', 'Her gün bir tane', 'questions'],
        [<Look />, 'Proof nasıl çalışır?', 'İki dakikalık rehber', 'guide'],
      ]} />
    </div>
  )
}
