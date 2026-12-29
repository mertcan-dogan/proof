import { useState } from 'react'
import { Wheel } from '../components/charts'
import { Card, More, Page, Picks, toggled } from '../components/Page'
import { Button, Confirm, Field } from '../components/ui'
import { areas, values } from '../content/compass'
import { questionFor } from '../content/questions'
import { addDays, daysBetween, formatDay, formatFullDay } from '../lib/dates'
import type { Fields } from '../lib/records'
import { useBackStep } from '../lib/nav'
import { useStore } from '../lib/store'
import { useDraft } from '../lib/useDraft'
import { useToday } from '../lib/useToday'

export const PROFILE = 'profile'

/** Who the user is growing into, in their own words. */
export function ProfilePage() {
  const store = useStore()
  const saved = store.of('profile')[0]
  const p: Fields<'profile'> = saved ?? { vision: '', values: [], rules: [], note: '' }
  const [own, setOwn] = useDraft('value', '')
  const [rule, setRule] = useDraft('rule', '')
  const [removing, setRemoving] = useState<string | null>(null)
  const change = (changes: Partial<Fields<'profile'>>) =>
    saved ? store.patch(saved, changes) : store.add('profile', { ...p, ...changes }, { id: PROFILE })
  const options = [...new Set([...values, ...p.values])].map((v) => ({ id: v, name: v }))
  const full = p.values.length >= 3
  return (
    <Page title="Olmak istediğim kişi" lead="Burası varacağın yer değil, yönün. İstediğin zaman değiştirebilirsin.">
      <Card>
        <Field
          label="Bir yıl sonraki sıradan bir günüm" lines={6}
          hint="Nasıl uyanıyorsun? Neye zaman ayırıyorsun? Zorlanınca ne yapıyorsun? İnsanlara nasıl davranıyorsun?"
          value={p.vision} onChange={(vision) => change({ vision })}
        />
      </Card>
      <Card>
        <h2 className="font-serif text-2xl">Üç değerim</h2>
        <p className="mb-4 text-soft">{full ? 'Üçünü seçtin. Değiştirmek için önce birine dokunup seçimini kaldır.' : 'Zor bir kararda sana yol gösterecek üç kelime seç.'}</p>
        <Picks label="Değerler" options={options} on={p.values} onToggle={(v) => { if (!full || p.values.includes(v)) change({ values: toggled(p.values, v) }) }} />
        {!full && (
          <div className="mt-5 space-y-3">
            <Field label="Listede yoksa kendin yaz" singleLine value={own} onChange={setOwn} />
            {own.trim() && <Button kind="quiet" onClick={() => { if (!p.values.includes(own.trim())) change({ values: [...p.values, own.trim()] }); setOwn('') }}>Ekle</Button>}
          </div>
        )}
      </Card>
      <Card>
        <h2 className="font-serif text-2xl">Kurallarım</h2>
        <p className="text-soft">Kısa, açık ve sana ait. “Yatakta telefon yok” gibi.</p>
        <ul className="mt-2 divide-y divide-rule">
          {p.rules.map((r, i) => (
            <li key={i} className="flex items-center justify-between gap-4 py-2">
              <span className="min-w-0 font-serif text-xl break-words">{r}</span>
              <button type="button" aria-label={`Kuralı kaldır: ${r}`} onClick={() => setRemoving(r)} className="min-h-11 min-w-11 shrink-0 text-soft underline underline-offset-4">Kaldır</button>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-3">
          <Field label="Yeni kural" singleLine value={rule} onChange={setRule} />
          {rule.trim() && <Button kind="quiet" onClick={() => { change({ rules: [...p.rules, rule.trim()] }); setRule('') }}>Kuralı ekle</Button>}
        </div>
      </Card>
      <Card>
        <Field label="Zor bir andaki bana not" hint="Sakinken yaz. “Zorlanıyorum”a dokunduğunda ilk bunu görürsün." lines={3} value={p.note} onChange={(note) => change({ note })} />
      </Card>
      <p className="text-center text-soft">Yazdıkça kaydedilir</p>
      {removing !== null && (
        <Confirm
          title="Bu kural silinsin mi?" confirmLabel="Kuralı sil" cancelLabel="Vazgeç" onCancel={() => setRemoving(null)}
          onConfirm={() => { const at = p.rules.indexOf(removing); change({ rules: p.rules.filter((_, i) => i !== at) }); setRemoving(null) }}
        >
          <p className="break-words">{removing}</p>
        </Confirm>
      )}
    </Page>
  )
}

export function CompassPage() {
  const store = useStore()
  const today = useToday()
  const all = store.of('compass').sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const done = all.filter((c) => c.done)
  const draft = all.find((c) => !c.done)
  const [filling, setFilling] = useState(false)
  const now = done.at(-1)
  const before = done.at(-2)
  // The question on screen: the first without a score, or an earlier one gone back to. Going back never takes a score away.
  const [backAt, setBackAt] = useState<number | null>(null)
  const missing = areas.findIndex(([id]) => !draft?.scores[id])
  const at = backAt ?? (missing < 0 ? areas.length : missing)
  const stale = !!draft && draft.date < addDays(today, -7)
  const asking = filling || !now
  // Swiping back goes one question back, then closes the questions.
  useBackStep(asking && ((at > 0 && !stale) || (filling && !!now)), () => (at > 0 && !stale ? setBackAt(at - 1) : setFilling(false)))

  if (asking) {
    const c: Fields<'compass'> = draft ?? { scores: {}, area: '', step: '', done: false }
    const change = (changes: Partial<Fields<'compass'> & { date: string }>) =>
      draft ? store.patch(draft, changes) : store.add('compass', { ...c, ...changes })
    if (draft && stale) {
      return (
        <Page title="Yarım kalan pusulan" lead={`${formatFullDay(draft.date)} günü başlamıştın. O günden beri puanların değişmiş olabilir.`}>
          <Button wide onClick={() => { setBackAt(null); change({ scores: {}, area: '', step: '', date: today }) }}>Baştan başla</Button>
          <p className="text-center"><Button kind="quiet" onClick={() => change({ date: today })}>Kaldığım yerden devam et</Button></p>
        </Page>
      )
    }
    const next = areas[at]
    if (next) {
      const [id, name] = next
      return (
        <Page
          title={name}
          lead="1 çok kötü, 10 çok iyi. İlk aklına gelen sayı yeter."
          action={at > 0 && (
            <Button kind="quiet" onClick={() => setBackAt(at - 1)}>Öncekine dön</Button>
          )}
        >
          <p className="text-soft">{at + 1} / {areas.length}</p>
          <div key={id} role="group" aria-label={name} className="grid animate-rise grid-cols-5 gap-2">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n} type="button"
                // A quick double tap must not answer the next question too.
                aria-pressed={c.scores[id] === n}
                onClick={(e) => {
                  if (e.detail > 1) return
                  change({ scores: { ...c.scores, [id]: n } })
                  if (backAt !== null) setBackAt(areas[at + 1] && c.scores[areas[at + 1]![0]] ? at + 1 : null)
                }}
                className={`grid aspect-square place-items-center rounded-xl font-serif text-2xl shadow-card transition-transform active:scale-90 ${c.scores[id] === n ? 'bg-pen text-on-pen' : 'bg-raised text-pen'}`}
              >
                {n}
              </button>
            ))}
          </div>
        </Page>
      )
    }
    return (
      <Page title="Hangisi biraz ilgi istiyor?" lead="En düşük olan olmak zorunda değil. Değiştirmek istediğin birini seç." action={<Button kind="quiet" onClick={() => setBackAt(at - 1)}>Öncekine dön</Button>}>
        <Picks label="Alanlar" options={areas.map(([id, name]) => ({ id, name: `${name} ${c.scores[id]}` }))} on={[c.area]} onToggle={(area) => change({ area })} />
        <Field label="Bunu bir puan artıracak küçük şey" lines={2} placeholder="Pazar günü bir arkadaşımla yürümek" value={c.step} onChange={(step) => change({ step })} />
        <Button wide disabled={!c.area} onClick={() => { change({ done: true, date: today }); setFilling(false) }}>Pusulamı göster</Button>
      </Page>
    )
  }

  const names = areas.map(([, n]) => n.split(' ')[0]!)
  const scores = (c: typeof now) => areas.map(([id]) => c.scores[id] ?? 1)
  const changes = before ? areas.map(([id, name]) => ({ name, by: (now.scores[id] ?? 0) - (before.scores[id] ?? 0) })).filter((c) => c.by !== 0).sort((a, b) => b.by - a.by) : []
  return (
    <Page title="Pusulan" lead={formatFullDay(now.date)}>
      <Card>
        <Wheel names={names} now={scores(now)} before={before && scores(before)} />
        {before && <p className="text-center text-sm text-soft">Kesikli çizgi: {formatFullDay(before.date)}</p>}
      </Card>
      {changes.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">Değişenler</h2>
          <ul className="mt-2 space-y-1">{changes.map((c) => <li key={c.name} className="flex justify-between"><span>{c.name}</span><span className="text-soft">{c.by > 0 ? `${c.by} puan arttı` : `${-c.by} puan azaldı`}</span></li>)}</ul>
        </Card>
      )}
      <Card tone="wash">
        <p className="text-soft">Seçtiğin alan: {areas.find(([id]) => id === now.area)?.[1]}</p>
        <Field label="Küçük adım" value={now.step} onChange={(step) => store.patch(now, { step })} />
      </Card>
      <Button wide onClick={() => setFilling(true)}>{draft ? 'Yarım kalan pusulaya devam et' : 'Yeniden bak'}</Button>
      {daysBetween(now.date, today) < 21 && <p className="text-soft">Değişimi görmek için ayda bir bakmak yeterli.</p>}
    </Page>
  )
}

export const answerId = (day: string) => `answer:${day}`

export function QuestionCard({ day }: { day: string }) {
  const store = useStore()
  const saved = store.of('answer').find((a) => a.id === answerId(day))
  const question = saved?.question ?? questionFor(day)
  return (
    <Field
      label={question} lines={2} value={saved?.text ?? ''}
      onChange={(text) => saved ? store.patch(saved, { text }) : store.add('answer', { question, text }, { id: answerId(day), date: day })}
    />
  )
}

export function QuestionsPage() {
  const store = useStore()
  const today = useToday()
  const past = store.of('answer').filter((a) => a.text.trim() && a.date !== today).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Page title="Günün sorusu" lead="Her gün bir soru. Cevabı olmayan soru da iyi sorudur.">
      <Card><QuestionCard day={today} /></Card>
      {past.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">Önceki cevapların</h2>
          <ol className="divide-y divide-rule">
            <More items={past}>{(a) => (
              <li key={a.id} className="py-4">
                <p className="text-sm text-soft">{formatDay(a.date)}</p>
                <p className="font-medium">{a.question}</p>
                <p className="mt-1 font-serif text-lg break-words whitespace-pre-wrap">{a.text}</p>
              </li>
            )}</More>
          </ol>
        </Card>
      )}
    </Page>
  )
}


export const goodId = (day: string) => `good:${day}`

/** Three things that went well, however small. */
export function GoodCard({ day }: { day: string }) {
  const store = useStore()
  const saved = store.of('good').find((g) => g.id === goodId(day))
  const items = [0, 1, 2].map((i) => saved?.items[i] ?? '')
  const set = (i: number, text: string) => {
    const next = items.map((t, j) => (j === i ? text : t))
    if (saved) store.patch(saved, { items: next })
    else store.add('good', { items: next }, { id: goodId(day), date: day })
  }
  const hints = ['Kahve güzeldi', 'Ablam aradı', 'Zor bir maili gönderdim']
  // The next line appears once the one before it has something in it.
  const shown = Math.min(3, items.findLastIndex((t) => t.trim()) + 2)
  return (
    <div className="space-y-3">
      <p className="font-medium">Bugün iyi giden üç şey</p>
      {items.slice(0, shown).map((t, i) => (
        <Field key={i} label={`${i + 1}. iyi şey`} singleLine placeholder={hints[i]} value={t} onChange={(text) => set(i, text)} />
      ))}
    </div>
  )
}

export function GoodPage() {
  const store = useStore()
  const today = useToday()
  const past = store.of('good').filter((g) => g.date !== today && g.items.some((t) => t.trim())).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Page title="Üç iyi şey" lead="Zihin sorunları kendiliğinden bulur, iyi olanı ise aramak gerekir. Küçük şeyler de olur.">
      <Card><GoodCard day={today} /></Card>
      {past.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">Önceki günler</h2>
          <ol className="divide-y divide-rule">
            <More items={past}>{(g) => (
              <li key={g.id} className="py-4">
                <p className="text-sm text-soft">{formatDay(g.date)}</p>
                <ul className="font-serif text-lg">{g.items.filter((t) => t.trim()).map((t, i) => <li key={i} className="break-words">{t}</li>)}</ul>
              </li>
            )}</More>
          </ol>
        </Card>
      )}
    </Page>
  )
}
