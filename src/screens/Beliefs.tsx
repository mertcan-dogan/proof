import { useState } from 'react'
import { LineChart } from '../components/charts'
import { useCelebrate } from '../components/Celebrate'
import { Card, Empty, Page, Row, Slider, Steps } from '../components/Page'
import { Stamp } from '../components/Stamp'
import { Button, Chips, Confirm, Field } from '../components/ui'
import { formatDay } from '../lib/dates'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { useDraft } from '../lib/useDraft'
import { useToday } from '../lib/useToday'

const examples: Record<string, string> = {
  'Ben hep yarım bırakırım': 'Ara versem de geri dönerim',
  'Ben yaratıcı biri değilim': 'Üretmeyi deneyerek öğreniyorum',
  'İnsanlar beni sıkıcı bulur': 'Beni tanıyanlar yanımda kalıyor',
  'Hata yaparsam değersizim': 'Hata yapabilirim ve düzeltebilirim',
}

export function Beliefs() {
  const store = useStore()
  const { open } = useNav()
  const all = store.of('belief').sort((a, b) => Number(a.archived) - Number(b.archived) || b.createdAt.localeCompare(a.createdAt))
  return (
    <Page title="Eski hikâye, yeni hikâye" lead="Kendinle ilgili bir cümle, tekrarla değil kanıtla değişir. Yeni cümleyi yaz ve ona kanıt topla.">
      {all.length > 0 && (
        <Card rows>
          <ul className="divide-y divide-rule">
            {all.map((b) => (
              <li key={b.id}>
                <Row words icon={<span className="font-serif text-xl">{b.evidence.length}</span>} title={b.fresh} note={`kanıt topladın${b.archived ? ', arşivde' : ''}`} onClick={() => open('belief', b.id)} />
              </li>
            ))}
          </ul>
        </Card>
      )}
      {all.length === 0 && <Empty>Örnek: “Ben hep yarım bırakırım” yerine “Ara versem de geri dönerim”.</Empty>}
      <Button wide onClick={() => open('belief')}>Yeni bir hikâye başlat</Button>
    </Page>
  )
}

function NewBelief() {
  const store = useStore()
  const { swap } = useNav()
  const today = useToday()
  const [old, setOld] = useDraft('belief-old', '')
  const [fresh, setFresh] = useDraft('belief-fresh', '')
  const [first, setFirst] = useDraft('belief-first', '')
  const [value, setValue] = useDraft<number | null>('belief-value', null)
  return (
    <Steps
      name="Yeni hikâye" doneLabel="Kanıt toplamaya başla"
      onDone={() => {
        const { id } = store.add('belief', {
          old: old.trim(), fresh: fresh.trim(), archived: false, ratings: [{ date: today, value: value! }],
          evidence: first.trim() ? [{ date: today, text: first.trim() }] : [],
        })
        setOld('')
        setFresh('')
        setFirst('')
        setValue(null)
        swap('belief', id)
      }}
      steps={[
        {
          title: 'Kendine hangi eski cümleyi söylüyorsun?', ready: !!old.trim(),
          body: (
            <div>
              <Field label="Eski hikâyem" value={old} onChange={setOld} />
              {!old.trim() && <Chips label="Örnekler" options={Object.keys(examples)} onPick={setOld} />}
            </div>
          ),
        },
        {
          title: 'Daha doğru ve daha çok işe yarayan bir cümle ne olurdu?', note: 'Abartma. Yarısına bile inanabildiğin bir cümle, inanmadığın parlak bir cümleden iyidir.', ready: !!fresh.trim() && value !== null,
          body: (
            <>
              <div>
                <Field label="Yeni hikâyem" value={fresh} onChange={setFresh} />
                {!fresh.trim() && examples[old] && <Chips label="Örnek" options={[examples[old]]} onPick={setFresh} />}
              </div>
              <Slider label="Buna bugün ne kadar inanıyorsun?" max={10} by={1} low="Hiç" high="Tamamen" value={value} onChange={setValue} />
            </>
          ),
        },
        {
          title: 'Aklına gelen ilk kanıt ne?', note: 'Geçmişten küçücük bir an bile olur.',
          body: <Field label="İlk kanıtım" lines={2} value={first} onChange={setFirst} />,
        },
      ]}
    />
  )
}

export function BeliefPage({ id }: { id?: string }) {
  const store = useStore()
  const { back } = useNav()
  const today = useToday()
  const celebrate = useCelebrate()
  const [text, setText] = useDraft(`evidence:${id}`, '')
  const [rating, setRating] = useDraft<number | null>(`rating:${id}`, null)
  const [asking, setAsking] = useState(false)
  if (!id) return <NewBelief />
  const b = store.of('belief').find((r) => r.id === id)
  if (!b) return <Page title="Bu hikâye bulunamadı" />
  const ratedToday = b.ratings.at(-1)?.date === today

  return (
    <Page title={b.fresh}>
      <p className="break-words text-soft line-through decoration-1">{b.old}</p>
      <Card>
        <Field label="Bugün bunu gösteren ne oldu?" lines={2} value={text} onChange={setText} />
        <div className="mt-4">
          <Button
            wide disabled={!text.trim()}
            onClick={() => {
              store.patch(b, { evidence: [...b.evidence, { date: today, text: text.trim() }] })
              setText('')
              celebrate({ art: <Stamp number={b.evidence.length} className="size-16 animate-press" />, title: `${b.evidence.length + 1}. kanıt`, text: 'Yeni hikâyen biraz daha sağlam.' })
            }}
          >
            Kanıtı ekle
          </Button>
        </div>
      </Card>

      <Card>
        <h2 className="font-serif text-2xl">Ne kadar inanıyorsun?</h2>
        {b.ratings.length > 1 && (
          <div className="mt-3">
            <LineChart values={b.ratings.map((r) => r.value)} min={0} max={10} label={`İnancın ${b.ratings[0]!.value} ile başladı, şimdi ${b.ratings.at(-1)!.value}`} start={formatDay(b.ratings[0]!.date)} end={formatDay(b.ratings.at(-1)!.date)} />
          </div>
        )}
        <div className="mt-4">
          <Slider label="Bugün" max={10} by={1} low="Hiç" high="Tamamen" value={rating ?? b.ratings.at(-1)?.value ?? null} onChange={setRating} />
          {rating !== null && (
            <Button kind="quiet" onClick={() => {
              const kept = ratedToday ? b.ratings.slice(0, -1) : b.ratings
              store.patch(b, { ratings: [...kept, { date: today, value: rating }] })
              setRating(null)
            }}>Bunu kaydet</Button>
          )}
        </div>
      </Card>

      {b.evidence.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">Kanıtların</h2>
          <ol className="mt-1 divide-y divide-rule">
            {b.evidence.map((e, i) => ({ ...e, i })).toReversed().map((e) => (
              <li key={e.i} className="flex items-start gap-3 py-3">
                <Stamp number={e.i} className="size-9 shrink-0" />
                <span className="min-w-0"><span className="block text-sm text-soft">{formatDay(e.date)}</span><span className="font-serif text-lg break-words whitespace-pre-wrap">{e.text}</span></span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="flex flex-wrap gap-x-6">
        <Button kind="quiet" onClick={() => store.patch(b, { archived: !b.archived })}>{b.archived ? 'Arşivden çıkar' : 'Arşive kaldır'}</Button>
        <Button kind="danger" onClick={() => setAsking(true)}>Sil</Button>
      </div>
      {asking && (
        <Confirm title="Bu hikâye silinsin mi?" confirmLabel="Hikâyeyi sil" cancelLabel="Vazgeç" onCancel={() => setAsking(false)} onConfirm={() => { store.remove(b.id); back() }}>
          “{b.fresh}”{b.evidence.length > 0 && ` ve ${b.evidence.length} kanıtı`} silinir. Bu geri alınamaz.
        </Confirm>
      )}
    </Page>
  )
}
