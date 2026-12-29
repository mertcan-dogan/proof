import { useState } from 'react'
import { Envelope } from '../components/icons'
import { Card, Empty, Page, Row } from '../components/Page'
import { Stamp } from '../components/Stamp'
import { Button, Chips, Confirm, Field } from '../components/ui'
import { addDays, addMonths, formatFullDay, isDayKey, type DayKey } from '../lib/dates'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { useToday } from '../lib/useToday'

export function Letters() {
  const store = useStore()
  const { open } = useNav()
  const today = useToday()
  const all = store.of('letter').sort((a, b) => a.openOn.localeCompare(b.openOn))
  return (
    <Page title="Geleceğe mektup" lead="Bugünkü sen, ilerideki sana yazsın. Mektup seçtiğin güne kadar kapalı kalır.">
      <Button wide onClick={() => open('letter')}>Mektup yaz</Button>
      {all.length === 0 ? <Empty>28 günün sonuna bir mektup bırakmak güzel bir başlangıçtır.</Empty> : (
        <Card rows>
          <ul className="divide-y divide-rule">
            {all.map((l) => (
              <li key={l.id}>
                <Row
                  icon={l.sealed && l.openOn > today ? <Stamp number={7} className="size-8" /> : <span className={l.sealed && !l.opened ? 'text-stamp-2' : ''}><Envelope /></span>}
                  title={!l.sealed ? 'Taslak' : l.openOn <= today ? (l.opened ? 'Açtığın mektup' : 'Mektubun geldi!') : 'Mühürlü'}
                  note={l.sealed ? `${formatFullDay(l.openOn)}${l.openOn > today ? ' günü açılır' : ''}` : 'Henüz mühürlemedin'}
                  onClick={() => open('letter', l.id)}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  )
}

/** The same day some months on, or the last day of a shorter month. */
export function monthsOn(day: DayKey, months: number): DayKey {
  const month = addMonths(day.slice(0, 7), months)
  const last = addDays(`${addMonths(month, 1)}-01`, -1)
  const same = `${month}-${day.slice(8)}`
  return same > last ? last : same
}

export function LetterPage({ id: opened }: { id?: string }) {
  const store = useStore()
  const { back } = useNav()
  const today = useToday()
  const [id, setId] = useState(opened)
  const [asking, setAsking] = useState<'seal' | 'delete' | null>(null)
  const saved = store.of('letter').find((l) => l.id === id)
  const letter = saved ?? { text: '', openOn: monthsOn(today, 1), sealed: false, opened: false }
  const change = (changes: Partial<typeof letter>) => {
    if (saved) store.patch(saved, changes)
    else setId(store.add('letter', { ...letter, ...changes }).id)
  }
  const times = [['28 gün', addDays(today, 28)], ['3 ay', monthsOn(today, 3)], ['6 ay', monthsOn(today, 6)], ['1 yıl', monthsOn(today, 12)]] as const
  const remove = saved && (
    <>
      <Button kind="danger" onClick={() => setAsking('delete')}>Mektubu sil</Button>
      {asking === 'delete' && (
        <Confirm title="Bu mektup silinsin mi?" confirmLabel="Mektubu sil" cancelLabel="Vazgeç" onCancel={() => setAsking(null)} onConfirm={() => { store.remove(saved.id); back() }}>
          Mektup kalıcı olarak silinir. Bu geri alınamaz.
        </Confirm>
      )}
    </>
  )

  if (letter.sealed && letter.openOn > today) {
    return (
      <Page title="Mühürlü mektup" lead={`${formatFullDay(letter.openOn)} günü açılacak.`}>
        <Card className="text-center"><SealedEnvelope /><p className="mt-4 text-soft">Merak etmek de güzeldir.</p></Card>
        {remove}
      </Page>
    )
  }

  if (letter.sealed && !letter.opened) {
    return (
      <Page title="Mektubun geldi" lead={saved && `${formatFullDay(saved.date)} günü kendine yazmıştın.`}>
        <Card className="text-center"><SealedEnvelope /></Card>
        <Button wide onClick={() => change({ opened: true })}>Mührü aç</Button>
      </Page>
    )
  }

  if (letter.sealed) {
    return (
      <Page title="Sevgili ben," lead={saved && formatFullDay(saved.date)}>
        <Card className="animate-rise"><p className="font-serif text-xl leading-relaxed break-words whitespace-pre-wrap">{letter.text}</p></Card>
        {remove}
      </Page>
    )
  }

  return (
    <Page title="Sevgili ben,">
      <Field label="Mektubun" hint="Bugün neyle uğraşıyorsun? Neyi hatırlamasını istersin? Ona ne dilersin?" lines={7} value={letter.text} onChange={(text) => change({ text })} />
      <div>
        <label className="block font-medium">
          Ne zaman açılsın?
          <input
            type="date" min={addDays(today, 1)} value={letter.openOn} onChange={(e) => isDayKey(e.target.value) && change({ openOn: e.target.value })}
            className="mt-2 block min-h-12 w-full appearance-none rounded-xl border border-edge bg-paper px-4 text-lg font-normal"
          />
        </label>
        {letter.openOn <= today && <p role="status" className="mt-2 text-alert">Bu tarih geçti. Yeni bir gün seç.</p>}
        <Chips label="Süreler" options={times.map(([l]) => l)} onPick={(l) => change({ openOn: times.find((t) => t[0] === l)![1] })} />
      </div>
      <Button wide disabled={!letter.text.trim() || letter.openOn <= today} onClick={() => setAsking('seal')}>Mühürle</Button>
      {remove}
      {asking === 'seal' && (
        <Confirm title="Mektup mühürlensin mi?" confirmLabel="Mühürle" cancelLabel="Yazmaya devam et" onCancel={() => setAsking(null)} onConfirm={() => { change({ sealed: true }); setAsking(null) }}>
          {formatFullDay(letter.openOn)} gününe kadar okuyamaz ve değiştiremezsin.
        </Confirm>
      )}
    </Page>
  )
}

const SealedEnvelope = () => (
  <svg viewBox="0 0 160 110" aria-hidden className="mx-auto w-52 animate-grow">
    <rect x="6" y="8" width="148" height="96" rx="8" fill="var(--color-paper)" stroke="var(--color-edge)" strokeWidth="1.500" />
    <path d="M8 98l54-42M152 98L98 56M8 14l64 50q8 6 16 0l64-50" fill="none" stroke="var(--color-edge)" strokeWidth="1.500" strokeLinejoin="round" />
    <circle cx="80" cy="64" r="17" fill="var(--color-stamp-2)" />
    <circle cx="80" cy="64" r="12.500" fill="none" stroke="var(--color-raised)" strokeWidth="1.200" opacity=".7" />
    <path d="M80 56l2.300 5 5.500.7-4 3.800 1 5.400-4.800-2.700-4.800 2.700 1-5.400-4-3.800 5.500-.7z" fill="var(--color-raised)" />
  </svg>
)
