import { useEffect, useMemo, useState } from 'react'
import { Card, Page } from '../components/Page'
import { Button } from '../components/ui'
import { getAllEntries } from '../lib/db'
import type { Entry } from '../lib/types'
import { useWidgetHabits, useWidgetHealth, useWidgetWatch } from '../lib/useWatch'
import { goalFor } from '../lib/goals'
import { stampsFor } from '../lib/stamps'
import type { Goal } from '../lib/types'
import { SHORTCUT } from '../lib/watch'
import { useToday } from '../lib/useToday'
import { addDays } from '../lib/dates'
import { forgetNews, hasNewestCode, keepCode, keepNews, lastNews, pastFor, shareHabits, shareWatch, sharesHabits, sharesWatch, widgetLink, widgetNews } from '../lib/widget'
import { Pick } from '../components/Pick'
import pano from '../widget/pictures/pano.png'
import adim from '../widget/pictures/adim.png'
import manzara from '../widget/pictures/manzara.png'
import gun from '../widget/pictures/gun.png'
import takvim from '../widget/pictures/takvim.png'
import soz from '../widget/pictures/soz.png'
import halka from '../widget/pictures/halka.png'
import aliskanlik from '../widget/pictures/aliskanlik.png'
import saat from '../widget/pictures/saat.png'
import code from '../widget/scriptable.js?raw'

const En = ({ children }: { children: string }) => <strong lang="en">{children}</strong>

const designs = [
  { value: '', name: 'Adımın', picture: adim, note: 'Bugünkü adımın, mührün ve saatinin sayıları. Kutuya bir şey yazmadan gelen budur.' },
  { value: 'pano', name: 'Tam sayfa', picture: pano, note: 'Halkaların, kalan günlerin, sayıların, son yedi günün ve sözün bir arada. En büyük boy için, büyük boyda biraz daha kısa.' },
  { value: 'manzara', name: 'Manzara', picture: manzara, note: 'Saate göre değişen gökyüzü ve bugünkü adımın. Gece her mührün bir yıldız.' },
  { value: 'gün', name: 'Gün halkası', picture: gun, note: '28 günün kaçıncısındasın ve kaç gün kaldı. Kilit ekranında yuvarlak olanı da var.' },
  { value: 'takvim', name: 'Takvim', picture: takvim, note: 'Son haftalarda mühürlediğin günler. Orta boyda yirmi hafta görünür.' },
  { value: 'söz', name: 'Söz', picture: soz, note: 'Son mührün ve sözü. Kilit ekranında dikdörtgen olanı da var.' },
  { value: 'halka', name: 'Sağlık halkaları', picture: halka, note: 'Saatinin hedefi olan sayıları birer halka olur. Hedefi Saatin sayfasında koyarsın. Kilit ekranında da çalışır.' },
  { value: 'alışkanlık', name: 'Alışkanlıkların', picture: aliskanlik, note: 'Bugünün alışkanlıkları ve işaretlediklerin. Kilit ekranında dikdörtgen olanı da var.' },
  { value: 'saat', name: 'Saatinin sayıları', picture: saat, note: 'Yalnız sağlık sayıların. Küçük ve orta boyda, kilit ekranında da çalışır.' },
]
const colours = [
  { value: '', name: 'Kendi', ground: 'linear-gradient(135deg, #4a6fae 50%, #2e2e2e 50%)' },
  { value: 'kömür', name: 'Kömür', ground: 'linear-gradient(#3c3c3c, #242424)' },
  { value: 'gece', name: 'Gece', ground: 'linear-gradient(#26345f, #0f1732)' },
  { value: 'orman', name: 'Orman', ground: 'linear-gradient(#2f7257, #1b4534)' },
  { value: 'kil', name: 'Kil', ground: 'linear-gradient(#a84a36, #73291d)' },
]

/** Finds the word that makes a widget look the way it was picked. */
function Designs({ habitsOn }: { habitsOn: boolean }) {
  const [design, setDesign] = useState('pano')
  const [colour, setColour] = useState('')
  const [copied, setCopied] = useState('')
  // The landscape brings the colours of the sky.
  const word = [design, design === 'manzara' ? '' : colour].filter(Boolean).join(' ')
  const copy = () => {
    try { navigator.clipboard.writeText(word).then(() => setCopied(word), () => setCopied('')) } catch { /* It is short enough to type. */ }
  }
  return (
    <Card>
      <h2 className="font-serif text-xl">4. Tasarımını seç</h2>
      <p className="mt-1 mb-4 text-soft">Her widget’ın kendi tasarımı olabilir. Ana ekranına istediğin kadar ekle.</p>
      <Pick
        label="Tasarım" across={2} value={design} onChange={setDesign}
        options={designs.map((d) => ({ ...d, picture: <img src={d.picture} alt="" width="158" height="158" className={`block aspect-square w-full ${d.value === 'pano' ? 'bg-[#1c1c1c] object-contain py-1.5' : ''}`} /> }))}
      />
      <p className="mt-3 text-soft">{designs.find((d) => d.value === design)!.note}</p>
      {design === 'alışkanlık' && !habitsOn && <p className="mt-2">Bunun için yukarıdaki “Alışkanlıklarımı da göster”i de aç.</p>}
      {design !== 'manzara' && (
        <div className="mt-5">
          <Pick label="Renk" value={colour} onChange={setColour} options={colours.map((c) => ({ ...c, picture: <span className="block h-12" style={{ background: c.ground }} /> }))} />
          {colour === '' && <p className="mt-3 text-soft">{design === 'pano' || design === 'halka' ? 'Kendi rengi hep kömür grisi.' : 'Kendi rengi telefonunun açık ve koyu moduna uyar.'}</p>}
        </div>
      )}
      <div aria-live="polite" className="mt-5 rounded-xl bg-wash p-4">
        <p className="text-soft">Parameter kutusuna yazılacak</p>
        <p className="font-serif text-2xl">{word || 'Boş bırak'}</p>
      </div>
      {word && <div className="mt-3"><Button wide kind="quiet" onClick={copy}>{copied === word ? 'Kopyalandı' : 'Yazıyı kopyala'}</Button></div>}
      <ol className="mt-4 list-inside list-decimal space-y-1">
        <li>Ana ekrandaki Proof widget’ına basılı tut, Widget’ı Düzenle’ye dokun.</li>
        <li>Script için Proof seçili olsun.</li>
        <li>Parameter kutusuna {word ? <>yapıştır ya da <strong>{word}</strong> yaz</> : 'bir şey yazma'}.</li>
        <li>Boş bir yere dokun. Yenisini görmen birkaç dakika sürebilir.</li>
      </ol>
      <p className="mt-3 text-soft">Türkçe harfler şart değil: “gun” ya da “soz” da olur. Renk olarak “mor” da yazabilirsin.</p>
    </Card>
  )
}

/** The numbers of the watch can reach the widget without Proof. Its own pages cannot be filled that way. */
function ByItself() {
  return (
    <Card>
      <h2 className="font-serif text-xl">5. Sayılar kendiliğinden gelsin</h2>
      <p className="mt-1 text-soft">İstersen bir kez kur. Sağlık sayıların Proof’u açmadan widget’ına gelir. Önce “{SHORTCUT}” kısayolun çalışıyor ve yeni kod Scriptable’da olmalı.</p>
      <h3 className="mt-4 font-medium">Kısayolun bir kopyası</h3>
      <ol className="mt-1 list-inside list-decimal space-y-1">
        <li>Kısayollar’da {SHORTCUT}’e basılı tut, <En>Duplicate</En> seç. Kopyanın adını <strong>Proof Otomatik</strong> yap.</li>
        <li>Kopyayı aç, en alttaki <En>Copy to Clipboard</En> kutusunu sil.</li>
        <li>Yerine Scriptable’ın <En>Run Script</En> eylemini ekle. <En>saved script</En> seçili olsun, adı için Proof’u seç.</li>
        <li>Kutunun okuna dokun. <En>Input Type</En> için listeden <En>Text</En> seç.</li>
        <li>Altında çıkan satıra <En>Select Variable</En> ile büyük <En>Text</En> kutusunun sonucunu koy.</li>
        <li><En>Allow Long Running</En>, <En>Show When Run</En> ve <En>Open When Run</En> kapalı olsun.</li>
        <li>Bir kez çalıştır, izin sorarsa <En>Always Allow</En> seç.</li>
      </ol>
      <h3 className="mt-4 font-medium">Her gün kendi çalışsın</h3>
      <ol className="mt-1 list-inside list-decimal space-y-1">
        <li>Kısayollar’da <En>Automation</En> sayfasını aç, + işaretine dokun, <En>App</En> seç.</li>
        <li>Her gün açtığın bir uygulamayı seç. <En>Is Opened</En> ve <En>Run Immediately</En> işaretli olsun.</li>
        <li><En>Next</En>’e dokun ve Proof Otomatik’i seç.</li>
      </ol>
      <p className="mt-3 text-soft">iPhone kilitliyken Sağlık okunamaz. Bu yüzden saat yerine, bir uygulamayı açman başlatır. Widget’ın yenilenmesi bir saati bulabilir.</p>
      <p className="mt-3 text-soft">Bu yalnız widget içindir. Proof’taki grafiklerin için birkaç günde bir “Saatimden getir”e dokunmayı sürdür.</p>
    </Card>
  )
}

export function WidgetPage({ goals }: { goals: Goal[] }) {
  const today = useToday()
  const goal = goalFor(goals, today)
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [sharing, setSharing] = useState(sharesWatch)
  const [withHabits, setWithHabits] = useState(sharesHabits)
  const watch = useWidgetWatch(today)
  const habits = useWidgetHabits(today)
  const healthSaid = JSON.stringify(useWidgetHealth(today))
  // The same list each time, until something in it changes.
  const habitsSaid = JSON.stringify(habits)
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const [on, setOn] = useState(() => lastNews() !== null)
  useEffect(() => {
    let live = true
    getAllEntries().then((all) => { if (live) setEntries(all) }, () => {})
    return () => { live = false }
  }, [today])
  const news = useMemo(() => goal && entries && widgetNews(
    goal, today, entries.find((e) => e.date === today) ?? null, stampsFor(entries, goal.id).length, entries.find((e) => e.date === addDays(today, 1)), undefined, goalFor(goals, addDays(today, 1)), watch,
    { past: pastFor(entries, today), habits: JSON.parse(habitsSaid), health: JSON.parse(healthSaid) },
  ), [goal, goals, entries, today, watch, habitsSaid, healthSaid])
  const [old, setOld] = useState(() => on && !hasNewestCode())
  const done = () => { keepCode(); setOld(false); setCopied('yes') }
  const copy = () => {
    try {
      navigator.clipboard.writeText(code).then(done, () => setCopied('no'))
    } catch { setCopied('no') }
  }
  return (
    <Page title="Widget" lead="Bugünkü adımın, mühürlerin ve saatinin sayıları ana ekranında dursun. Bunun için ücretsiz Scriptable uygulaması gerekiyor.">
      {old && (
        <Card tone="wash">
          <h2 className="font-serif text-xl">Widget’ının yeni bir kodu var</h2>
          <p className="mt-1">Artık sağlık sayılarını kendi alabilir. Önce kodu yenile, sonra aşağıdaki 5. adımı yap.</p>
          <ol className="mt-3 list-inside list-decimal space-y-1">
            <li>Aşağıdan kodu kopyala.</li>
            <li>Scriptable’da Proof’un üstündeki üç noktaya dokun.</li>
            <li>Eski kodun tamamını seçip sil, yenisini yapıştır ve kapat.</li>
            <li>Buraya dönüp “Widget’ı güncelle”ye dokun.</li>
          </ol>
        </Card>
      )}
      <Card>
        <h2 className="font-serif text-xl">1. Kodu Scriptable’a koy</h2>
        <div className="mt-3"><Button wide kind={on && !old ? 'quiet' : 'main'} onClick={copy}>Kodu kopyala</Button></div>
        {copied && <p role="status" className="mt-3">{copied === 'yes' ? 'Kopyalandı.' : 'Kopyalanamadı. Aşağıdaki kutunun içine basılı tut, tümünü seç ve kopyala.'}</p>}
        {copied === 'no' && <textarea readOnly value={code} onCopy={() => { keepCode(); setOld(false) }} aria-label="Widget kodu" rows={5} className="mt-3 w-full rounded-xl border border-edge bg-paper p-3 text-base" />}
        <ol className="mt-3 list-inside list-decimal space-y-1">
          <li>Scriptable’ı aç, alttaki + işaretine dokun.</li>
          <li>Boş sayfaya basılı tut ve yapıştır.</li>
          <li>Üstteki ada dokun, adını tam olarak <strong>Proof</strong> yap.</li>
          <li>Kapat.</li>
        </ol>
        <p className="mt-4 text-soft">Widget’ı daha önce kurduysan yeni görünümü için: Scriptable’da Proof’un üstündeki üç noktaya dokun, eski kodun tamamını seçip sil ve yenisini yapıştır.</p>
      </Card>
      <Card>
        <h2 className="font-serif text-xl">2. Bugünü gönder</h2>
        <p className="mt-1 text-soft">Scriptable açılır ve widget’ın yeni hâlini gösterir. Sonra sol üstteki “Proof” yazısına dokunup geri dön.</p>
        {news && (
          <a
            href={widgetLink(news)} onClick={() => { keepNews(news); setOn(true) }}
            className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-pen px-5 font-medium text-on-pen"
          >
            Widget’ı güncelle
          </a>
        )}
        <label className="mt-4 flex min-h-12 cursor-pointer items-center justify-between gap-4">
          <span>Saatimin sayılarını da göster</span>
          <input type="checkbox" checked={sharing} onChange={(e) => { shareWatch(e.target.checked); setSharing(e.target.checked) }} className="size-6 shrink-0 accent-pen" />
        </label>
        <p className="text-sm text-soft">Telefonuna bakan herkes bu sayıları görebilir. İlk üçü gösterilir. Hangileri olduğunu ve sırasını Saatin sayfasında, Düzenle’den seçersin.</p>
        <label className="mt-4 flex min-h-12 cursor-pointer items-center justify-between gap-4">
          <span>Alışkanlıklarımı da göster</span>
          <input type="checkbox" checked={withHabits} onChange={(e) => { shareHabits(e.target.checked); setWithHabits(e.target.checked) }} className="size-6 shrink-0 accent-pen" />
        </label>
        <p className="text-sm text-soft">Yalnız “alışkanlık” tasarımı için. Açarsan her işaretlediğinde Bugün sayfasında “Widget’ı güncelle” çıkar.</p>
      </Card>
      <Card>
        <h2 className="font-serif text-xl">3. Ana ekrana ekle</h2>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>Ana ekranda boş bir yere basılı tut.</li>
          <li>Düzenle, sonra Widget Ekle’ye dokun ve Scriptable’ı ara.</li>
          <li>Boyutunu seçip ekle.</li>
          <li>Eklenen widget’a basılı tut, Widget’ı Düzenle’ye dokun, Script için Proof’u seç.</li>
        </ol>
      </Card>
      <Designs habitsOn={withHabits} />
      <ByItself />
      <Card tone="wash">
        <p>Widget, Proof’u kendiliğinden okuyamaz. Adımın ya da mührün değişince Bugün sayfasında “Widget’ı güncelle” çıkar. Ona dokunman yeter.</p>
        <p className="mt-3">Widget’a giden bilgiler yalnızca bu telefonda durur: kimlik cümlen, bugünkü ve yarınki adımın, mühür sayın, son yirmi haftada mühürlediğin günler, hatırlatma saatlerin ve açıksa saatinin son yedi günü ile alışkanlıkların.</p>
        {on && <div className="mt-2"><Button kind="quiet" onClick={() => { forgetNews(); setOn(false) }}>Bugün sayfasında artık sorma</Button></div>}
      </Card>
    </Page>
  )
}
