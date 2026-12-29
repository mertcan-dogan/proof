import { useState } from 'react'
import { useCelebrate } from '../components/Celebrate'
import { Flask } from '../components/icons'
import { Card, Empty, Page, Row, Slider, Steps } from '../components/Page'
import { Button, Chips, Choice, Confirm, Field } from '../components/ui'
import { addDays, formatDay } from '../lib/dates'
import { useNav } from '../lib/nav'
import type { Fields } from '../lib/records'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

const verdicts = { better: 'Korktuğumdan iyi', same: 'Tahmin ettiğim gibi', worse: 'Korktuğumdan kötü' } as const

export function Experiments() {
  const store = useStore()
  const { open } = useNav()
  const all = store.of('experiment').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const done = all.filter((e) => e.done)
  const better = done.filter((e) => e.verdict === 'better').length
  return (
    <Page title="Düşünce deneyi" lead="“Kesin böyle olur” bir tahmindir. Tahmini yaz, küçük bir deney yap, sonucu kendin gör.">
      <Button wide onClick={() => open('experiment')}>Yeni deney</Button>
      {done.length >= 2 && better > 0 && (
        <Card tone="wash">
          <p className="font-serif text-xl">{done.length} deneyin {better} tanesi korktuğundan daha iyi geçti.</p>
        </Card>
      )}
      {all.length === 0 ? <Empty>Örnek: “Soru sorarsam herkes güler” diyorsan, bir soru sorup ne olduğuna bakarsın.</Empty> : (
        <Card rows>
          <ul className="divide-y divide-rule">
            {all.map((e) => (
              <li key={e.id}>
                <Row
                  words icon={<span className={e.done ? 'text-leaf-ink' : ''}><Flask /></span>} title={e.prediction.trim() || e.belief.trim() || 'Yarım kalan deney'}
                  note={e.done ? (e.verdict ? verdicts[e.verdict] : 'Tamam') : e.started ? `Sonuç bekliyor, ${formatDay(e.due)}` : 'Yarım kaldı, devam et'}
                  onClick={() => open('experiment', e.id)}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  )
}

export function ExperimentPage({ id: opened }: { id?: string }) {
  const store = useStore()
  const { back } = useNav()
  const today = useToday()
  const celebrate = useCelebrate()
  const [id, setId] = useState(opened)
  const [reporting, setReporting] = useState(false)
  const [asking, setAsking] = useState(false)
  const saved = store.of('experiment').find((r) => r.id === id)
  const e: Fields<'experiment'> = saved ?? {
    // Opened from a weighed thought: nothing is kept until something is written.
    belief: store.of('thought').find((t) => opened === `from:${t.id}`)?.thought.trim() ?? '', prediction: '', sure: null, test: '', due: addDays(today, 1), started: false, result: '', verdict: null, learned: '', done: false,
  }
  // A half-finished one goes on from the first question without an answer.
  const [start] = useState(() => (!saved || !e.belief.trim() ? 0 : !e.prediction.trim() || e.sure === null ? 1 : 2))
  // A day that passed while this lay unfinished moves on.
  const due = e.due < today ? addDays(today, 1) : e.due
  const lessonOf = (x: Fields<'experiment'>) => x.learned.trim() || x.result.trim()
  const lesson = lessonOf(e)
  const change = (changes: Partial<Fields<'experiment'> & { date: string }>) => {
    // Where the lesson was kept as proof of a story, a correction reaches it too.
    const next = lessonOf({ ...e, ...changes })
    if (e.done && lesson && next && next !== lesson) {
      for (const b of store.of('belief')) {
        if (b.evidence.some((x) => x.text === lesson)) store.patch(b, { evidence: b.evidence.map((x) => (x.text === lesson ? { ...x, text: next } : x)) })
      }
    }
    if (saved) store.patch(saved, changes)
    else setId(store.add('experiment', { ...e, ...changes }).id)
  }
  const stories = store.of('belief').filter((b) => !b.archived && !b.evidence.some((x) => x.text === lesson))
  const when = [['Bugün', 0], ['Yarın', 1], ['3 gün sonra', 3], ['Bir hafta sonra', 7]] as const

  const remove = <Button kind="danger" onClick={() => setAsking(true)}>Bu deneyi sil</Button>
  const confirm = asking && (
        <Confirm title="Bu deney silinsin mi?" confirmLabel="Deneyi sil" cancelLabel="Vazgeç" onCancel={() => setAsking(false)} onConfirm={() => { store.remove(id!); back() }}>
          Tahminin ve yazdığın sonuç silinir. Bu geri alınamaz.
        </Confirm>
      )

  if (!e.started) {
    return (
      <Steps
        name="Yeni deney" start={start} doneLabel="Deneyi başlat" foot={saved && <>{remove}{confirm}</>}
        onDone={() => { change({ started: true, due }); back() }}
        steps={[
          {
            title: 'Neye inanıyorsun?', ready: !!e.belief.trim(), note: 'Seni geri tutan bir cümle.',
            body: <Field label="İnancım" lines={2} placeholder="Yeterince hazır değilsem başaramam" value={e.belief} onChange={(belief) => change({ belief })} />,
          },
          {
            title: 'Ne olacağını tahmin ediyorsun?', note: 'Sonradan doğru mu diye bakabileceğin kadar somut yaz.', ready: !!e.prediction.trim() && e.sure !== null,
            body: (
              <>
                <Field label="Tahminim" lines={2} placeholder="Sunumda takılırsam kimse beni ciddiye almaz" value={e.prediction} onChange={(prediction) => change({ prediction })} />
                <Slider label="Ne kadar eminsin?" low="Hiç" high="Tamamen" unit="%" value={e.sure} onChange={(sure) => change({ sure })} />
              </>
            ),
          },
          {
            title: 'Bunu nasıl denersin?', note: 'Küçük, güvenli ve gerçekten yapabileceğin bir şey.', ready: !!e.test.trim(),
            body: (
              <>
                <Field label="Yapacağım deney" lines={2} placeholder="Yarınki toplantıda hazırlanmadan bir soru soracağım" value={e.test} onChange={(test) => change({ test })} />
                <div>
                  <p className="font-medium">Sonuca ne zaman bakalım? <span className="font-normal text-soft">{formatDay(due)}</span></p>
                  <Chips label="Ne zaman" options={when.map(([l]) => l)} onPick={(l) => change({ due: addDays(today, when.find((w) => w[0] === l)![1]) })} />
                </div>
              </>
            ),
          },
        ]}
      />
    )
  }

  if (reporting) {
    return (
      <Steps
        name="Deneyin sonucu" doneLabel="Deneyi bitir" onBack={() => setReporting(false)}
        onDone={() => {
          setReporting(false)
          if (e.done) return
          change({ done: true, date: today })
          celebrate({ art: <span className="text-pen"><Flask /></span>, title: 'Bir tahmini sınadın', text: 'Sonuç ne olursa olsun artık daha çok şey biliyorsun.' })
        }}
        steps={[
          {
            title: 'Gerçekte ne oldu?', ready: !!e.result.trim(),
            body: (
              <>
                <Card tone="wash"><p className="text-soft">Tahminin, %{e.sure} emindin</p><p className="font-serif text-xl break-words">{e.prediction}</p></Card>
                <Field label="Olan" lines={2} value={e.result} onChange={(result) => change({ result })} />
              </>
            ),
          },
          {
            title: 'Tahminine göre nasıldı?', ready: e.verdict !== null,
            body: (
              <Choice
                stacked label="Sonuç" value={e.verdict} onChange={(verdict) => change({ verdict })}
                options={(['better', 'same', 'worse'] as const).map((value) => ({ value, label: verdicts[value] }))}
              />
            ),
          },
          {
            title: 'Bundan ne öğrendin?',
            body: <Field label="Öğrendiğim" lines={2} placeholder="Takıldım ama kimse umursamadı" value={e.learned} onChange={(learned) => change({ learned })} />,
          },
        ]}
      />
    )
  }

  return (
    <Page title={e.done ? 'Biten deney' : 'Süren deney'} lead={e.done ? undefined : `Sonuca bakma günü: ${formatDay(e.due)}`}>
      <Card>
        <dl className="space-y-4">
          {([
            [e.done ? 'Yaptığım deney' : 'Yapacağım deney', e.test], ['İnancım', e.belief], [`Tahminim, %${e.sure} emindim`, e.prediction],
            ['Olan', e.result], ['Sonuç', e.verdict ? verdicts[e.verdict] : ''], ['Öğrendiğim', e.learned],
          ] as const).filter(([, t]) => t.trim()).map(([label, t]) => (
            <div key={label}><dt className="text-soft">{label}</dt><dd className="font-serif text-xl break-words whitespace-pre-wrap">{t}</dd></div>
          ))}
        </dl>
      </Card>
      {e.done && lesson && stories.length > 0 && (
        <Card tone="wash">
          <p aria-hidden>Bunu yeni hikâyene kanıt olarak ekle</p>
          <Chips
            label="Bunu yeni hikâyene kanıt olarak ekle" options={stories.map((b) => b.fresh)}
            onPick={(fresh) => {
              const story = stories.find((b) => b.fresh === fresh)!
              store.patch(story, { evidence: [...story.evidence, { date: today, text: lesson }] })
              celebrate({ art: <span className="text-pen"><Flask /></span>, title: `${story.evidence.length + 1}. kanıt`, text: story.fresh })
            }}
          />
        </Card>
      )}
      <Button wide={!e.done} kind={e.done ? 'quiet' : 'main'} onClick={() => setReporting(true)}>{e.done ? 'Sonucu düzenle' : 'Denedim, sonucu yaz'}</Button>
      <div>{remove}</div>
      {confirm}
    </Page>
  )
}
