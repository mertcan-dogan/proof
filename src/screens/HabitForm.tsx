import { Card, Page, Steps } from '../components/Page'
import { Plant, plantNames } from '../components/Plant'
import { Button, Chips, Choice, Field, Undo } from '../components/ui'
import { useNav } from '../lib/nav'
import type { Fields } from '../lib/records'
import { useStore } from '../lib/store'
import { useDraft } from '../lib/useDraft'
import { trimEnd } from '../lib/tidy'

type Draft = Fields<'habit'>

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

const ideas = {
  build: ['Kitap okumak', 'Yürüyüş', 'Su içmek', 'Esneme hareketleri', 'Dil çalışmak', 'Erken yatmak'],
  quit: ['Yatakta telefon', 'Şekerli atıştırma', 'Sigara', 'Amaçsız kaydırma'],
}
const tinyIdeas: Record<string, string[]> = {
  'Kitap okumak': ['Bir sayfa okumak'], 'Yürüyüş': ['Ayakkabılarımı giyip kapıya çıkmak'], 'Su içmek': ['Bir bardak su'],
  'Esneme hareketleri': ['Tek bir hareket'], 'Dil çalışmak': ['Bir kelime öğrenmek'], 'Erken yatmak': ['Telefonu yataktan uzağa koymak'],
}
const anchors = {
  build: ['Kahvemi içerken', 'Dişimi fırçaladıktan sonra', 'Eve gelince', 'Yatağa girmeden önce'],
  quit: ['Sıkılınca', 'Stresliyken', 'Yatağa girince', 'Yemekten sonra'],
}

export function HabitForm({ id }: { id?: string }) {
  const store = useStore()
  const { back, swap } = useNav()
  const habit = store.of('habit').find((h) => h.id === id)
  const blank: Draft = {
    name: '', kind: 'build', tiny: '', anchor: '', days: EVERY_DAY, when: 'any',
    plant: store.of('habit').length % 8, order: store.of('habit').length, archived: false,
  }
  // For a living habit only what was changed is kept, until it is saved.
  const [edits, setEdits] = useDraft<Partial<Draft>>(habit ? `habit:${habit.id}` : 'habit', {})
  const draft: Draft = { ...(habit ?? blank), ...edits }
  const change = (changes: Partial<Draft>) => setEdits({ ...edits, ...changes })
  const quit = draft.kind === 'quit'

  const name = (
    <div>
      <Field
        label={quit ? 'Neyi bırakmak istiyorsun?' : 'Hangi alışkanlığı ekmek istiyorsun?'} singleLine
        placeholder={quit ? 'Yatakta telefon' : 'Kitap okumak'} value={draft.name} onChange={(name) => change({ name })}
      />
      {!draft.name.trim() && <Chips label="Örnekler" options={ideas[draft.kind]} onPick={(name) => change({ name })} />}
    </div>
  )
  const tiny = (
    <div>
      <Field
        label={quit ? 'Yerine ne yapacağım' : 'En küçük hâli'} singleLine
        hint={quit ? undefined : 'İki dakikadan kısa olsun.'}
        placeholder={quit ? 'Bir bardak su içip pencereyi açacağım' : 'Bir sayfa okumak'} value={draft.tiny} onChange={(tiny) => change({ tiny })}
      />
      {!draft.tiny.trim() && !quit && <Chips label="Örnekler" options={tinyIdeas[draft.name.trim()] ?? []} onPick={(tiny) => change({ tiny })} />}
    </div>
  )
  const anchor = (
    <div>
      <Field
        label={quit ? 'Genellikle ne zaman geliyor?' : 'Günün hangi anında?'} singleLine
        placeholder={anchors[draft.kind][1]} value={draft.anchor} onChange={(anchor) => change({ anchor })}
      />
      {!draft.anchor.trim() && <Chips label="Örnekler" options={anchors[draft.kind]} onPick={(anchor) => change({ anchor })} />}
    </div>
  )
  const days = (
    <fieldset>
      <legend className="font-medium">Hangi günler</legend>
      <div className="mt-2 grid grid-cols-7 gap-1">
        {DAYS.map((d, i) => {
          const on = draft.days.includes(i)
          return (
            <button
              key={d} type="button" aria-label={d} aria-pressed={on}
              // At least one day stays on.
              onClick={() => change({ days: on ? (draft.days.length > 1 ? draft.days.filter((x) => x !== i) : draft.days) : [...draft.days, i].sort() })}
              className={`min-h-12 rounded-xl text-sm ${on ? 'bg-pen text-on-pen' : 'bg-wash text-pen'}`}
            >
              {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'][i]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
  const when = (
    <Choice
      label="Günün hangi bölümünde?" value={draft.when} onChange={(when) => change({ when })}
      options={[{ value: 'morning', label: 'Sabah' }, { value: 'evening', label: 'Akşam' }, { value: 'any', label: 'Fark etmez' }]}
    />
  )
  const plant = (
    <fieldset>
      <legend className="font-medium">Tohumunu seç</legend>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {plantNames.map((_, k) => (
          <button
            key={k} type="button" aria-label={plantNames[k]} aria-pressed={draft.plant === k} onClick={() => change({ plant: k })}
            className={`rounded-xl border-2 p-1 ${draft.plant === k ? 'border-pen bg-wash' : 'border-transparent bg-raised'}`}
          >
            <Plant kind={k} stage={4} className="w-full" />
          </button>
        ))}
      </div>
    </fieldset>
  )

  const clean = (): Draft => ({
    name: draft.name.trim(), kind: draft.kind, tiny: trimEnd(draft.tiny), anchor: trimEnd(draft.anchor),
    days: draft.days, when: draft.when, plant: draft.plant, order: draft.order, archived: draft.archived,
  })

  if (habit) {
    return (
      <Page title="Alışkanlığı düzenle">
        <Card><div className="space-y-7">{name}{tiny}{anchor}{days}{when}{plant}</div></Card>
        <Button wide disabled={!draft.name.trim()} onClick={() => { store.patch(habit, clean()); setEdits({}); back() }}>Kaydet</Button>
        {Object.keys(edits).length > 0 && <Undo onClick={() => setEdits({})} />}
      </Page>
    )
  }

  return (
    <Steps
      name="Yeni alışkanlık"
      doneLabel="Tohumu ek"
      onDone={() => {
        const { id } = store.add('habit', { ...clean(), order: blank.order })
        setEdits({})
        swap('habit', id)
      }}
      steps={[
        {
          title: 'Ne değişsin?', ready: !!draft.name.trim(),
          body: (
            <>
              <Choice
                label="Türü" value={draft.kind} onChange={(kind) => change({ kind, tiny: '', anchor: '' })}
                options={[{ value: 'build', label: 'Kazanmak' }, { value: 'quit', label: 'Bırakmak' }]}
              />
              {name}
            </>
          ),
        },
        quit
          ? { title: 'İstek gelince yerine ne koyacaksın?', note: 'Boşluk bırakmak zordur. Yerine küçük bir şey koymak daha kolaydır.', ready: !!draft.tiny.trim(), body: tiny }
          : { title: 'En kötü gününde bile yapabileceğin hâli ne?', note: 'Zor bir günde bu hâli yeter ve tam sayılır.', ready: !!draft.tiny.trim(), body: tiny },
        quit
          ? { title: 'Bu istek ne zaman gelir?', note: 'Anı tanırsan hazırlıklı olursun.', body: anchor }
          : { title: 'Neye bağlayacaksın?', note: 'Zaten her gün yaptığın bir şeyin ardına koyarsan hatırlaman kolaylaşır.', body: anchor },
        {
          title: 'Tohumun hazır',
          body: (
            <>
              <Card tone="wash">
                <p className="font-serif text-2xl leading-snug break-words">
                  {quit
                    ? <>{draft.anchor.trim() && `${trimEnd(draft.anchor)} `}“{draft.name.trim()}” isteği gelirse: {trimEnd(draft.tiny)}.</>
                    : <>{draft.anchor.trim() ? `${trimEnd(draft.anchor)}: ` : ''}{draft.name.trim()}.</>}
                </p>
                {!quit && <p className="mt-2 text-soft">Zor günde: {trimEnd(draft.tiny)}</p>}
              </Card>
              {days}
              {when}
              {plant}
            </>
          ),
        },
      ]}
    />
  )
}
