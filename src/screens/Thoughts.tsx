import { useState } from 'react'
import { Bar } from '../components/charts'
import { Scales } from '../components/icons'
import { Card, Empty, More, Page, Picks, Row, Slider, Steps, toggled } from '../components/Page'
import { Button, Chips, Confirm, Field } from '../components/ui'
import { trapOf, traps } from '../content/traps'
import { addDays, formatDay } from '../lib/dates'
import { useNav } from '../lib/nav'
import type { Fields, RecordOf } from '../lib/records'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

export function Thoughts() {
  const store = useStore()
  const { open } = useNav()
  const all = store.of('thought').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const counts = traps
    .map((t) => ({ trap: t, n: all.filter((r) => r.traps.includes(t.id)).length }))
    .filter((c) => c.n > 1).sort((a, b) => b.n - a.n).slice(0, 3)
  return (
    <Page title="Düşünceyi tart" lead="Her düşünce gerçek değildir. Zorlayan birini al, kanıtlarını yan yana koy.">
      <Button wide onClick={() => open('thought')}>Bir düşünceyi tart</Button>
      {counts.length > 0 && (
        <Card tone="wash">
          <h2 className="font-serif text-xl">Sık karşına çıkanlar</h2>
          <ul className="mt-2 space-y-4">
            {counts.map(({ trap, n }) => (
              <li key={trap.id}>
                <p><span className="font-medium">{trap.name}</span> <span className="text-soft">{n} kez</span></p>
                <p className="font-serif text-lg">{trap.ask}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {all.length === 0 ? (
        <Empty>Tarttığın düşünceler burada birikir. Zamanla hangi tuzağa sık düştüğünü görürsün.</Empty>
      ) : (
        <Card rows>
          <ul className="divide-y divide-rule">
            <More items={all}>{(r) => (
              <li key={r.id}>
                <Row
                  icon={<Scales />} title={r.balanced.trim() || r.thought.trim() || r.situation.trim() || 'Yarım kalan kayıt'}
                  note={r.done ? formatDay(r.date) : 'Yarım kaldı, devam et'} onClick={() => open('thought', r.id)}
                />
              </li>
            )}</More>
          </ul>
        </Card>
      )}
      <details className="rounded-2xl bg-raised px-5 shadow-card">
        <summary className="min-h-12 cursor-pointer py-3 font-medium text-pen">12 düşünce tuzağı</summary>
        <dl className="space-y-4 pb-5">
          {traps.map((t) => <div key={t.id}><dt className="font-medium">{t.name}</dt><dd className="text-soft">{t.about}</dd><dd className="font-serif text-lg">{t.ask}</dd></div>)}
        </dl>
      </details>
    </Page>
  )
}

const feelings = ['Kaygı', 'Üzüntü', 'Öfke', 'Utanç', 'Suçluluk', 'Hayal kırıklığı', 'Kıskançlık', 'Yalnızlık', 'Bıkkınlık']

const blank: Fields<'thought'> = {
  situation: '', thought: '', feelings: [], before: null, traps: [], supports: '', against: '', balanced: '', after: null, step: '', done: false,
}

export function ThoughtPage({ id: opened }: { id?: string }) {
  const store = useStore()
  const { back } = useNav()
  const today = useToday()
  const [id, setId] = useState(opened)
  const [editing, setEditing] = useState(false)
  const [asking, setAsking] = useState(false)
  const saved = store.of('thought').find((r) => r.id === id)
  const r = saved ?? blank
  const plain = (t: string) => t.trim().toLocaleLowerCase('tr').replace(/[.!…]+$/, '')
  const again = r.thought.trim() ? store.of('thought').filter((t) => t.id !== id && t.done && plain(t.thought) === plain(r.thought)).sort((a, b) => b.date.localeCompare(a.date))[0] : undefined
  // Where an unfinished record carries on from.
  const [start] = useState(() => !saved || saved.done ? 0 : !r.situation.trim() ? 0 : !r.thought.trim() || r.before === null ? 1 : !r.balanced.trim() ? 3 : 4)

  /** Saved from the first letter, so nothing is lost if the phone closes the app. */
  const change = (changes: Partial<Fields<'thought'> & { date: string }>) => {
    if (saved) store.patch(saved, changes)
    else setId(store.add('thought', { ...blank, ...changes }).id)
  }

  if (saved?.done && !editing) return <Weighed record={saved} onEdit={() => setEditing(true)} onDelete={() => setAsking(true)} asking={asking} onCancel={() => setAsking(false)} onConfirm={() => { store.remove(saved.id); back() }} />

  return (
    <Steps
      name="Düşünceyi tart" start={start} doneLabel="Tartmayı bitir" onBack={editing ? () => setEditing(false) : undefined}
      foot={saved && !saved.done && <><Button kind="quiet" onClick={() => setAsking(true)}>Bu kaydı sil</Button>{asking && <Confirm title="Bu kayıt silinsin mi?" confirmLabel="Kaydı sil" cancelLabel="Vazgeç" onConfirm={() => { store.remove(saved.id); back() }} onCancel={() => setAsking(false)}>Bu düşünce kaydı silinir. Bu geri alınamaz.</Confirm>}</>}
      onDone={() => { change(r.done ? {} : { done: true, date: today }); setEditing(false) }}
      steps={[
        {
          title: 'Ne oldu?', note: 'Yalnızca olanı yaz, kamera görse ne kaydederdi?', ready: !!r.situation.trim(),
          body: <Field label="Olay" lines={2} placeholder="Mesajıma iki gündür cevap gelmedi" value={r.situation} onChange={(situation) => change({ situation })} />,
        },
        {
          title: 'Aklından ne geçti?', note: 'Seni en çok sıkan cümleyi yaz.', ready: !!r.thought.trim() && r.before !== null,
          body: (
            <>
              <Field label="Düşünce" lines={2} placeholder="Bana kızgın, kesin bir şeyi mahvettim" value={r.thought} onChange={(thought) => change({ thought })} />
              {again && <Card tone="wash"><p className="text-soft">Bunu {formatDay(again.date)} günü de tarttın. O gün vardığın cümle</p><p className="mt-1 font-serif text-xl break-words">{again.balanced}</p></Card>}
              <div>
                <p className="mb-3 font-medium">Ne hissettirdi? <span className="font-normal text-soft">(isteğe bağlı)</span></p>
                <Picks label="Duygular" options={feelings.map((name) => ({ id: name, name }))} on={r.feelings} onToggle={(f) => change({ feelings: toggled(r.feelings, f) })} />
              </div>
              <Slider label="Buna ne kadar inanıyorsun?" low="Hiç" high="Tamamen" unit="%" value={r.before} onChange={(before) => change({ before })} />
            </>
          ),
        },
        {
          title: 'Tanıdık bir tuzak var mı?', note: 'Birden fazla seçebilir ya da boş geçebilirsin.',
          body: (
            <>
              <Picks label="Tuzaklar" options={traps} on={r.traps} onToggle={(t) => change({ traps: toggled(r.traps, t) })} />
              {r.traps.map((t) => trapOf(t)).filter((t) => !!t).map((t) => (
                <Card key={t.id} tone="wash"><p className="font-medium">{t.name}</p><p className="text-soft">{t.about}</p></Card>
              ))}
            </>
          ),
        },
        {
          title: 'Kanıtlar ne diyor?', note: r.traps.map((t) => trapOf(t)?.ask).filter(Boolean).join(' ') || 'Bir mahkemede olsan hangi kanıtlar kabul edilirdi?',
          body: (
            <>
              <Field label="Bu düşünceyi destekleyen" lines={2} value={r.supports} onChange={(supports) => change({ supports })} />
              <Field label="Desteklemeyen ya da başka açıklamalar" lines={2} value={r.against} onChange={(against) => change({ against })} />
            </>
          ),
        },
        {
          title: 'Daha dengeli bir cümle kur', note: 'Pembe bir cümle değil, iki tarafı da gören bir cümle.', ready: !!r.balanced.trim() && r.after !== null,
          body: (
            <>
              <Card tone="wash"><p className="text-soft">İlk düşüncen</p><p className="font-serif text-xl break-words">{r.thought}</p></Card>
              <div>
                <Field label="Dengeli düşünce" lines={2} placeholder="Cevap gelmemesi hoş değil, ama meşgul de olabilir" value={r.balanced} onChange={(balanced) => change({ balanced })} />
                {!r.balanced.trim() && (
                  <Chips label="Başlangıçlar" options={['Evet … ama …', 'Kesin bildiğim şu: ', 'Bir arkadaşıma şunu derdim: ']} onPick={(balanced) => change({ balanced })} />
                )}
              </div>
              <Slider label="İlk düşünceye şimdi ne kadar inanıyorsun?" low="Hiç" high="Tamamen" unit="%" value={r.after} onChange={(after) => change({ after })} />
            </>
          ),
        },
        {
          title: 'Şimdi küçük bir adım', note: 'Düşünce yolu açar, değişimi davranış getirir. Gerekmiyorsa boş bırak.',
          body: <Field label="Atacağım adım" placeholder="Yarın kısa bir mesajla hâlini soracağım" value={r.step} onChange={(step) => change({ step })} />,
        },
      ]}
    />
  )
}

function Weighed({ record: r, onEdit, onDelete, asking, onCancel, onConfirm }: {
  record: RecordOf<'thought'>; onEdit: () => void; onDelete: () => void; asking: boolean; onCancel: () => void; onConfirm: () => void
}) {
  const store = useStore()
  const { open } = useNav()
  const today = useToday()
  const test = () => open('experiment', store.add('experiment', {
    belief: r.thought.trim(), prediction: '', sure: null, test: '', due: addDays(today, 1), started: false, result: '', verdict: null, learned: '', done: false,
  }).id)
  const tested = store.of('experiment').find((e) => e.belief === r.thought.trim())
  const eased = (r.before ?? 0) - (r.after ?? 0)
  return (
    <Page title="Tartılmış düşünce" lead={formatDay(r.date)} action={<Button kind="quiet" onClick={onEdit}>Düzenle</Button>}>
      <Card>
        <p className="font-serif text-2xl leading-snug break-words whitespace-pre-wrap">{r.balanced}</p>
        <div className="mt-6 space-y-3">
          <p className="flex justify-between"><span>Önce</span><span>%{r.before}</span></p>
          <Bar value={r.before ?? 0} max={100} colour="bg-edge" />
          <p className="flex justify-between"><span>Sonra</span><span>%{r.after}</span></p>
          <Bar value={r.after ?? 0} max={100} />
        </div>
        <p className="mt-4 text-soft">
          {eased >= 10 ? 'İlk düşüncenin ağırlığı azaldı.' : 'Ağırlığı pek değişmedi, bu da olur. Bazen kanıt toplamak için küçük bir deney gerekir.'}
        </p>
      </Card>
      <Card>
        <dl className="space-y-4">
          {([
            ['Olay', r.situation], ['İlk düşünce', r.thought], ['Duygular', r.feelings.join(', ')], ['Tuzaklar', r.traps.map((t) => trapOf(t)?.name).filter(Boolean).join(', ')],
            ['Destekleyen', r.supports], ['Desteklemeyen', r.against], ['Adımım', r.step],
          ] as const).filter(([, t]) => t.trim()).map(([label, t]) => (
            <div key={label}><dt className="text-soft">{label}</dt><dd className="font-serif text-lg break-words whitespace-pre-wrap">{t}</dd></div>
          ))}
        </dl>
      </Card>
      <Button wide={eased < 10} kind={eased < 10 ? 'main' : 'quiet'} onClick={tested ? () => open('experiment', tested.id) : test}>
        {!tested ? 'Bunu bir deneyle sına' : tested.done ? 'Deneyinin sonucuna bak' : tested.started ? 'Deneyine bak' : 'Yarım kalan deneye devam et'}
      </Button>
      <div><Button kind="quiet" onClick={onDelete}>Bu kaydı sil</Button></div>
      {asking && <Confirm title="Bu kayıt silinsin mi?" confirmLabel="Kaydı sil" cancelLabel="Vazgeç" onConfirm={onConfirm} onCancel={onCancel}>Bu düşünce kaydı silinir. Bu geri alınamaz.</Confirm>}
    </Page>
  )
}
