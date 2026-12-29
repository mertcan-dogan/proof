import { useState } from 'react'
import { useCelebrate } from '../components/Celebrate'
import { Fork } from '../components/icons'
import { Card, Empty, Page, Row, Slider, Steps } from '../components/Page'
import { Button, Chips, Choice, Confirm, Field } from '../components/ui'
import { addDays, formatFullDay } from '../lib/dates'
import { useNav } from '../lib/nav'
import type { Fields } from '../lib/records'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

const outcomes = { better: 'Beklediğimden iyi', same: 'Beklediğim gibi', worse: 'Beklediğimden kötü' } as const
const when = [['Bir hafta', 7], ['Bir ay', 30], ['Üç ay', 91], ['Altı ay', 182]] as const

export function Decisions() {
  const store = useStore()
  const { open } = useNav()
  const all = store.of('decision').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const done = all.filter((d) => d.done)
  const again = done.filter((d) => d.again).length
  return (
    <Page title="Karar defteri" lead="İyi bir karar kötü sonuç verebilir, kötü bir karar da şansla iyi bitebilir. Yazarsan ikisini ayırt etmeyi öğrenirsin.">
      <Button wide onClick={() => open('decision')}>Yeni karar</Button>
      {done.length >= 2 && again > 0 && (
        <Card tone="wash"><p className="font-serif text-xl">Dönüp baktığın {done.length} karardan {again} tanesini, o gün bildiklerinle yine aynı şekilde verirdin.</p></Card>
      )}
      {all.length === 0 ? <Empty>Örnek: “İş teklifini kabul etmeli miyim?” Neden seçtiğini yaz, üç ay sonra dönüp bak.</Empty> : (
        <Card rows>
          <ul className="divide-y divide-rule">
            {all.map((d) => (
              <li key={d.id}>
                <Row
                  words icon={<span className={d.done ? 'text-leaf-ink' : ''}><Fork /></span>} title={d.question.trim() || 'Yarım kalan karar'}
                  note={d.done ? (d.outcome ? outcomes[d.outcome] : 'Tamam') : d.made ? `Dönüp bakma günü: ${formatFullDay(d.due)}` : 'Yarım kaldı, devam et'}
                  onClick={() => open('decision', d.id)}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  )
}

export function DecisionPage({ id: opened }: { id?: string }) {
  const store = useStore()
  const { back } = useNav()
  const today = useToday()
  const celebrate = useCelebrate()
  const [id, setId] = useState(opened)
  const [reporting, setReporting] = useState(false)
  const [asking, setAsking] = useState(false)
  const saved = store.of('decision').find((r) => r.id === id)
  const d: Fields<'decision'> = saved ?? {
    question: '', options: '', choice: '', why: '', cost: '', expect: '', sure: null, due: addDays(today, 30), made: false,
    result: '', outcome: null, again: null, learned: '', done: false, lookedOn: null,
  }
  // A half-finished one goes on from the first question without an answer.
  const [start] = useState(() => (!d.question.trim() ? 0 : !d.choice.trim() ? 1 : 2))
  const change = (changes: Partial<Fields<'decision'> & { date: string }>) => {
    if (saved) store.patch(saved, changes)
    else setId(store.add('decision', { ...d, ...changes }).id)
  }

  const learned = store.of('decision').filter((x) => x.done && x.id !== id && x.learned.trim()).sort((a, b) => (b.lookedOn ?? b.date).localeCompare(a.lookedOn ?? a.date))[0]?.learned.trim()

  const remove = <Button kind="danger" onClick={() => setAsking(true)}>Bu kararı sil</Button>
  const confirm = asking && (
        <Confirm title="Bu karar silinsin mi?" confirmLabel="Kararı sil" cancelLabel="Vazgeç" onCancel={() => setAsking(false)} onConfirm={() => { store.remove(id!); back() }}>
          Yazdıkların ve değerlendirmen silinir. Bu geri alınamaz.
        </Confirm>
      )

  if (!d.made) {
    return (
      <Steps
        name="Yeni karar" start={start} doneLabel="Kararı kaydet" foot={saved && <>{remove}{confirm}</>}
        onDone={() => { change({ made: true, date: today, ...(d.due <= today && { due: addDays(today, 30) }) }); back() }}
        steps={[
          {
            title: 'Neye karar veriyorsun?', ready: !!d.question.trim(),
            body: (
              <>
                {learned && <Card tone="wash"><p className="text-soft">Geçen kararından</p><p className="mt-1 font-serif text-xl break-words">{learned}</p></Card>}
                <Field label="Karar" lines={2} placeholder="Yeni işe geçmeli miyim?" value={d.question} onChange={(question) => change({ question })} />
                <Field label="Hangi seçeneklerin var?" hint="En az üç tane bulmaya çalış. “Hiçbir şey yapmamak” da bir seçenek." lines={3} value={d.options} onChange={(options) => change({ options })} />
              </>
            ),
          },
          {
            title: 'Neyi seçiyorsun?', ready: !!d.choice.trim(), note: 'Bir arkadaşın sana bunu danışsa ona ne derdin? Bir de öyle bak.',
            body: (
              <>
                <Field label="Seçimim" value={d.choice} onChange={(choice) => change({ choice })} />
                <Field label="En güçlü nedenim" lines={2} value={d.why} onChange={(why) => change({ why })} />
                <Field label="Bunun bedeli ne?" hint="Her seçim bir şeyden vazgeçmektir." lines={2} value={d.cost} onChange={(cost) => change({ cost })} />
              </>
            ),
          },
          {
            title: 'Ne olmasını bekliyorsun?', ready: !!d.expect.trim() && d.sure !== null,
            body: (
              <>
                <Field label="Beklediğim" lines={2} value={d.expect} onChange={(expect) => change({ expect })} />
                <Slider label="Ne kadar eminsin?" low="Hiç" high="Tamamen" unit="%" value={d.sure} onChange={(sure) => change({ sure })} />
                <div>
                  <p className="font-medium">Ne zaman dönüp bakalım? <span className="font-normal text-soft">{formatFullDay(d.due)}</span></p>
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
        name="Karara dönüp bak" doneLabel="Değerlendirmeyi bitir" onBack={() => setReporting(false)}
        onDone={() => {
          if (!d.done) celebrate({ art: <span className="scale-150 text-pen"><Fork /></span>, title: 'Bir kararından bir şey öğrendin', text: d.learned.trim() ? 'Yazdığın not bir sonraki kararında karşına çıkacak.' : 'Dönüp bakmak da kararın bir parçası.' })
          change(d.done ? {} : { done: true, lookedOn: today })
          setReporting(false)
        }}
        steps={[
          {
            title: 'Ne oldu?', ready: !!d.result.trim() && d.outcome !== null,
            body: (
              <>
                <Card tone="wash"><p className="text-soft">Beklediğin, %{d.sure} emindin</p><p className="font-serif text-xl break-words">{d.expect}</p></Card>
                <Field label="Olan" lines={2} value={d.result} onChange={(result) => change({ result })} />
                <Choice
                  stacked label="Sonuç" value={d.outcome} onChange={(outcome) => change({ outcome })}
                  options={(['better', 'same', 'worse'] as const).map((value) => ({ value, label: outcomes[value] }))}
                />
              </>
            ),
          },
          {
            title: 'O gün bildiklerinle yine aynısını seçer miydin?', ready: d.again !== null, note: 'Sonucu değil, kararı değerlendir.',
            body: (
              <>
                <Choice label="Kararım" value={d.again} onChange={(again) => change({ again })} options={[{ value: true, label: 'Evet' }, { value: false, label: 'Hayır' }]} />
                <Field label="Bir dahaki sefere neyi hatırlamak istersin?" lines={2} value={d.learned} onChange={(learned) => change({ learned })} />
              </>
            ),
          },
        ]}
      />
    )
  }

  return (
    <Page title={d.question} lead={d.done ? undefined : `Dönüp bakma günü: ${formatFullDay(d.due)}`}>
      <Card>
        <dl className="space-y-4">
          {([
            ['Seçeneklerim', d.options], ['Seçimim', d.choice], ['En güçlü nedenim', d.why], ['Bedeli', d.cost], [`Beklediğim, %${d.sure} emindim`, d.expect],
            ['Olan', d.result], ['Sonuç', d.outcome ? outcomes[d.outcome] : ''], ['Yine aynısını seçer miydim', d.again === null ? '' : d.again ? 'Evet' : 'Hayır'], ['Öğrendiğim', d.learned],
          ] as const).filter(([, t]) => t.trim()).map(([label, t]) => (
            <div key={label}><dt className="text-soft">{label}</dt><dd className="font-serif text-xl break-words whitespace-pre-wrap">{t}</dd></div>
          ))}
        </dl>
      </Card>
      <Button wide={!d.done} kind={d.done ? 'quiet' : 'main'} onClick={() => setReporting(true)}>{d.done ? 'Değerlendirmeyi düzenle' : 'Bu karara dönüp bak'}</Button>
      <div>{remove}</div>
      {confirm}
    </Page>
  )
}
