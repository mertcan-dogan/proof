import { useState } from 'react'
import { BarRow, LineChart } from '../components/charts'
import { Trail } from '../components/Trail'
import { useCelebrate } from '../components/Celebrate'
import { Card, More, Page, Row, Slider } from '../components/Page'
import { Stamp } from '../components/Stamp'
import { TraitIcon } from '../components/TraitIcon'
import { Button, Chips, Confirm, Field } from '../components/ui'
import { CHAPTER, levels, traitOf, traits } from '../content/traits'
import { addDays, formatDay } from '../lib/dates'
import { chapterFull, currentFocus, dealMissions, doneMissions, openMission, type Focus } from '../lib/growth'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import type { Goal } from '../lib/types'
import { moveDraft, useDraft } from '../lib/useDraft'
import { useToday } from '../lib/useToday'

export function Traits() {
  const store = useStore()
  const { open } = useNav()
  const all = store.of('focus')
  const missions = store.of('mission')
  const now = currentFocus(all)
  const strengths = traits.map((t) => {
    const finished = all.filter((f) => f.trait === t.id && f.after !== null).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return {
      id: t.id, name: t.name, count: missions.filter((m) => m.trait === t.id && m.done).length,
      change: finished.length ? finished.at(-1)!.after! - finished[0]!.before : 0,
    }
  }).filter((s) => s.count > 0).sort((a, b) => b.count - a.count)
  return (
    <Page title="Karakter" lead="Bir özellik istemekle değil, küçük davranışlarla gelişir. Birini seç, on görev tamamla.">
      {strengths.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">Güçlenen yanların</h2>
          <div className="mt-4 space-y-4">
            {strengths.slice(0, 5).map((s) => <BarRow key={s.id} label={s.name} value={s.count} max={Math.max(CHAPTER, strengths[0]!.count)} text={s.change > 0 ? `${s.count} görev, ${s.change} puan arttı` : `${s.count} görev`} />)}
          </div>
        </Card>
      )}
      <Card rows>
        <ul className="divide-y divide-rule">
          {traits.map((t) => {
            const chapters = all.filter((f) => f.trait === t.id)
            const count = missions.filter((m) => m.trait === t.id && m.done).length
            const finished = chapters.filter((f) => f.endedAt).length
            return (
              <li key={t.id}>
                <Row
                  icon={<TraitIcon id={t.id} />} title={t.name}
                  note={now?.trait === t.id ? `Şu an çalışıyorsun, ${count} görev tamam` : finished ? `${finished} bölüm tamam` : count ? `${count} görev tamam` : t.about}
                  onClick={() => open('trait', t.id)}
                />
              </li>
            )
          })}
        </ul>
      </Card>
    </Page>
  )
}

export function TraitPage({ id }: { id?: string }) {
  const store = useStore()
  const { open } = useNav()
  const [why, setWhy] = useDraft(`why:${id}`, '')
  const [before, setBefore] = useDraft<number | null>(`before:${id}`, null)
  const [again, setAgain] = useState(false)
  const trait = traitOf(id ?? '')
  if (!trait) return <Page title="Bu özellik bulunamadı" />

  const chapters = store.of('focus').filter((f) => f.trait === trait.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const now = chapters.find((f) => !f.endedAt)
  const finished = chapters.filter((f) => f.endedAt)
  const missions = store.of('mission').filter((m) => m.trait === trait.id && m.done).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))
  const count = now ? doneMissions(missions, now.id).length : 0

  return (
    <Page title={trait.name} lead={trait.about} onBack={again && !now ? () => setAgain(false) : undefined}>
      {now ? (
        <Card>
          <p className="font-serif text-xl text-pen">Ben {trait.identity} biriyim.</p>
          {now.why && <p className="mt-2 break-words">{now.why}</p>}
          <p className="mt-4 text-soft">{Math.min(count, CHAPTER)} / {CHAPTER} görev</p>
          <Trail done={Math.min(count, CHAPTER)} count={CHAPTER} />
          <div className="mt-5">
            <Button
              wide
              onClick={() => {
                store.patch(now, {}) // Brings this chapter to the front.
                open('mission', now.id)
              }}
            >
              {count >= CHAPTER ? 'Bölümü tamamla' : openMission(store.of('mission'), now.id) ? 'Göreve bak' : 'Görev seç'}
            </Button>
          </div>
        </Card>
      ) : finished.length && !again ? null : (
        <Card>
          <h2 className="font-serif text-2xl">{finished.length ? 'Yeni bir bölüm' : 'Bunun üzerinde çalışmak ister misin?'}</h2>
          <div className="mt-5 space-y-7">
            <Slider label="Bugün kendini nerede görüyorsun?" min={1} max={10} by={1} low="Henüz başında" high="Tam beni anlatıyor" value={before} onChange={setBefore} />
            <Field label="Bu senin için neden önemli? (isteğe bağlı)" lines={2} value={why} onChange={setWhy} />
            <Button
              wide disabled={before === null}
              onClick={() => {
                const f = store.add('focus', { trait: trait.id, why: why.trim(), before: before!, after: null, learned: '', endedAt: null })
                setWhy('')
                setBefore(null)
                open('mission', f.id)
              }}
            >
              İlk görevimi göster
            </Button>
          </div>
        </Card>
      )}

      {finished.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">Kendini nasıl gördün</h2>
          <div className="mt-3">
            <LineChart
              values={[...finished.flatMap((f) => [f.before, f.after]), ...(now ? [now.before] : [])]} min={1} max={10}
              label={finished.map((f) => `${f.before} ile başladın, ${f.after} ile bitirdin`).join('. ')} start={finished.length === 1 && !now ? `Başlarken ${finished[0]!.before}` : 'İlk bölüm'} end={finished.length === 1 && !now ? `Bitirirken ${finished[0]!.after}` : now ? 'Bu bölüm' : 'Son bölüm'}
            />
          </div>
          <ul className="mt-3 space-y-3">
            {finished.filter((f) => f.learned).map((f) => <li key={f.id} className="font-serif text-lg break-words">{f.learned}</li>)}
          </ul>
        </Card>
      )}

      {!now && finished.length > 0 && !again && (
        <div className="space-y-1">
          <Button wide onClick={() => setAgain(true)}>Bu özellikte yeni bölüm</Button>
          <p className="text-center"><Button kind="quiet" onClick={() => open('traits')}>Başka bir özellik seç</Button></p>
        </div>
      )}

      {missions.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">Bu özelliğin kanıtları</h2>
          <ol className="mt-2 divide-y divide-rule">
            <More items={missions}>{(m) => (
              <li key={m.id} className="py-3">
                <p className="text-sm text-soft">{formatDay(m.date)}, {levels[m.level].toLocaleLowerCase('tr')}</p>
                <p className="break-words">{m.text}</p>
                {m.note && <p className="mt-1 font-serif text-lg break-words whitespace-pre-wrap">{m.note}</p>}
              </li>
            )}</More>
          </ol>
        </Card>
      )}
    </Page>
  )
}

export function MissionPage({ id, goal }: { id?: string; goal: Goal }) {
  const store = useStore()
  const { swap, back } = useNav()
  const today = useToday()
  const celebrate = useCelebrate()
  const [turn, setTurn] = useState(0)
  useState(() => moveDraft('mission', `mission:${id}`))
  const [own, setOwn] = useDraft<string | null>(`mission:${id}`, null)
  const [dropping, setDropping] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const focus = store.of('focus').find((f) => f.id === id)
  const trait = traitOf(focus?.trait ?? '')
  if (!focus || !trait) return <Page title="Bu görev bulunamadı" />

  const missions = store.of('mission')
  const mission = openMission(missions, focus.id)
  const count = doneMissions(missions, focus.id).length

  if (!mission && chapterFull(missions, focus.id) && !focus.endedAt) return <Finish focus={focus} />

  if (mission) {
    // One written by hand goes back to where it was written.
    const drop = () => {
      if (!trait.missions.flat().includes(mission.text)) setOwn(mission.text)
      setDropping(false)
      store.remove(mission.id)
    }
    return (
      <Page title={finishing ? 'Nasıl geçti?' : 'Görevin'} onBack={finishing ? () => setFinishing(false) : undefined}>
        <Card>
          <p className="text-soft">{trait.name}, {levels[mission.level].toLocaleLowerCase('tr')}</p>
          <p className="mt-1 font-serif text-3xl leading-snug break-words">{mission.text}</p>
        </Card>
        {finishing ? (
          <>
            <Field label="Ne oldu? Ne fark ettin?" hint="Tek cümle yeter, boş da kalabilir." lines={2} value={mission.note} onChange={(note) => store.patch(mission, { note })} />
            <Button
              wide
              onClick={() => {
                store.patch(mission, { done: true, note: mission.note.trim(), date: today })
                celebrate({
                  art: <Stamp number={count} className="size-16 animate-press" />,
                  title: `${trait.name} için bir kanıt daha`,
                  text: count + 1 < CHAPTER ? `Bu bölümde ${count + 1} / ${CHAPTER} görev tamam.` : 'On görevin de tamam!',
                })
                if (count + 1 < CHAPTER) back()
                else setFinishing(false)
              }}
            >
              Görevi tamamla
            </Button>
          </>
        ) : (
          <>
            <div>
              <Field label="Bunu ne zaman, nerede yapacaksın?" placeholder="Öğle arasında, kafede" singleLine value={mission.when ?? ''} onChange={(when) => store.patch(mission, { when })} />
              {!mission.when?.trim() && <Chips label="Örnekler" options={['Öğle arasında', 'İş çıkışında', 'Akşam evde']} onPick={(when) => store.patch(mission, { when })} />}
            </div>
            <Button wide onClick={() => setFinishing(true)}>Yaptım!</Button>
            {mission.date <= addDays(today, -3) && <p className="text-center text-soft">Bu görev birkaç gündür burada. Sana uymuyorsa daha kolayını seçebilirsin.</p>}
            <p className="text-center">
              <Button kind="quiet" onClick={() => (mission.note.trim() || mission.when?.trim() ? setDropping(true) : drop())}>Başka bir görev seç</Button>
            </p>
            {dropping && (
              <Confirm title="Bu görev bırakılsın mı?" confirmLabel="Başka görev seç" cancelLabel="Vazgeç" onCancel={() => setDropping(false)} onConfirm={drop}>
                Göreve yazdığın zaman, yer ve notlar silinir.
              </Confirm>
            )}
          </>
        )}
      </Page>
    )
  }

  const take = (text: string, level: 1 | 2 | 3) => {
    store.add('mission', { focusId: focus.id, trait: trait.id, text, level, done: false, note: '', when: '' })
    setOwn(null)
    setFinishing(false)
  }

  return (
    <Page title="Bir görev seç" lead={`Bugün ${trait.identity} biri ne yapardı?`} action={<Button kind="quiet" onClick={() => swap('trait', trait.id)}>{trait.name}</Button>}>
      {dealMissions(trait.id, missions, turn).map((m) => (
        <button
          key={m.text} type="button" onClick={() => take(m.text, m.level)}
          className="block w-full animate-rise rounded-2xl bg-raised p-5 text-left shadow-card transition-transform active:scale-[0.98]"
        >
          <span className="block text-sm font-medium text-pen">{levels[m.level]}</span>
          <span className="mt-1 block font-serif text-xl leading-snug">{m.text}</span>
        </button>
      ))}
      <div className="flex flex-wrap justify-between gap-x-6">
        <Button kind="quiet" onClick={() => setTurn(turn + 1)}>Başka üç görev göster</Button>
        {own === null && <Button kind="quiet" onClick={() => setOwn('')}>Kendim yazayım</Button>}
      </div>
      {own !== null && (
        <Card>
          <p className="mb-4">Hedefindeki engel: <span className="font-serif break-words">{goal.obstacle.trim().replace(/[.!…]+$/, '')}</span>. {trait.identity[0]!.toLocaleUpperCase('tr')}{trait.identity.slice(1)} biri o anda ne yapardı?</p>
          <Field label="Kendi görevim" hint="Bugün yapabileceğin tek bir davranış." value={own} onChange={setOwn} />
          <div className="mt-4"><Button disabled={!own.trim()} onClick={() => { take(own.trim(), 2) }}>Görevim bu</Button></div>
        </Card>
      )}
    </Page>
  )
}

function Finish({ focus }: { focus: Focus }) {
  const store = useStore()
  const { swap } = useNav()
  const trait = traitOf(focus.trait)!
  const [after, setAfter] = useDraft<number | null>(`after:${focus.id}`, null)
  const missions = doneMissions(store.of('mission'), focus.id).sort((a, b) => a.date.localeCompare(b.date) || a.updatedAt.localeCompare(b.updatedAt))
  return (
    <Page title="Bölümü tamamladın" lead={`${CHAPTER} kez ${trait.identity} biri gibi davrandın. Bu artık bir dilek değil, bir kayıt.`}>
      <Card>
        <ol className="divide-y divide-rule">
          {missions.map((m) => <li key={m.id} className="py-3 break-words"><span className="block text-sm text-soft">{formatDay(m.date)}</span>{m.note || m.text}{m.note && <span className="block text-sm text-soft">{m.text}</span>}</li>)}
        </ol>
      </Card>
      <Card>
        <div className="space-y-7">
          <Slider label="Şimdi kendini nerede görüyorsun?" min={1} max={10} by={1} low="Henüz başında" high="Tam beni anlatıyor" value={after} onChange={setAfter} />
          <Field label="Kendinle ilgili ne öğrendin?" lines={2} value={focus.learned} onChange={(learned) => store.patch(focus, { learned })} />
        </div>
      </Card>
      <Button
        wide disabled={after === null}
        onClick={() => {
          store.patch(focus, { after, endedAt: new Date().toISOString() })
          setAfter(null)
          swap('trait', focus.trait)
        }}
      >
        Bölümü kapat
      </Button>
    </Page>
  )
}
