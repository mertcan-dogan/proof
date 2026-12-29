import { useState } from 'react'
import { Card, Empty, Page } from '../components/Page'
import { Button, Confirm, Field } from '../components/ui'
import { useDraft } from '../lib/useDraft'
import type { RecordOf } from '../lib/records'
import { useStore } from '../lib/store'

/** Goals for later. Writing one down lets the current one keep its 28 days. */
export function Dreams() {
  const store = useStore()
  const [text, setText] = useDraft('dream', '')
  const [why, setWhy] = useDraft('dream-why', '')
  const [removing, setRemoving] = useState<RecordOf<'dream'> | null>(null)
  const all = store.of('dream').sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt.localeCompare(b.createdAt))
  return (
    <Page title="Sıradaki hedefler" lead="Aklına yeni bir hedef gelince buraya bırak. Kaybolmaz ve şimdiki 28 gününü bölmez. Yeni hedef seçerken karşına çıkar.">
      <Card>
        <div className="space-y-5">
          <Field label="Bir gün bunu istiyorum" placeholder="İtalyanca sohbet edebilmek" value={text} onChange={setText} />
          {text.trim() && <div className="animate-rise"><Field label="Neden? (isteğe bağlı)" value={why} onChange={setWhy} /></div>}
          <Button wide disabled={!text.trim()} onClick={() => { store.add('dream', { text: text.trim(), why: why.trim(), done: false }); setText(''); setWhy('') }}>Listeye ekle</Button>
        </div>
      </Card>
      {all.length === 0 ? <Empty>Liste boş. Acelesi yok, geldikçe ekle.</Empty> : (
        <Card rows>
          <ul className="divide-y divide-rule">
            {all.map((d) => (
              <li key={d.id} className="py-4">
                <p className={`font-serif text-xl break-words ${d.done ? 'text-soft' : ''}`}>{d.text}</p>
                {d.done && <p className="text-sm text-leaf-ink">Listeden çıktı</p>}
                {d.why && <p className="break-words text-soft">{d.why}</p>}
                <div className="flex gap-6">
                  <Button kind="quiet" onClick={() => store.patch(d, { done: !d.done })}>{d.done ? 'Listeye geri al' : 'Oldu'}</Button>
                  <Button kind="danger" onClick={() => setRemoving(d)}>Sil</Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {removing && (
        <Confirm title="Bu hedef silinsin mi?" confirmLabel="Hedefi sil" cancelLabel="Vazgeç" onCancel={() => setRemoving(null)} onConfirm={() => { store.remove(removing.id); setRemoving(null) }}>
          “{removing.text}” listeden silinir. Bu geri alınamaz.
        </Confirm>
      )}
    </Page>
  )
}
