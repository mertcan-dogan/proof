import { useEffect, useMemo, useState } from 'react'
import { Card, Page } from '../components/Page'
import { Button } from '../components/ui'
import { getAllEntries } from '../lib/db'
import type { Entry } from '../lib/types'
import { useWidgetWatch } from '../lib/useWatch'
import { goalFor } from '../lib/goals'
import { stampsFor } from '../lib/stamps'
import type { Goal } from '../lib/types'
import { useToday } from '../lib/useToday'
import { addDays } from '../lib/dates'
import { forgetNews, hasNewestCode, keepCode, keepNews, lastNews, shareWatch, sharesWatch, widgetLink, widgetNews } from '../lib/widget'
import code from '../widget/scriptable.js?raw'

export function WidgetPage({ goals }: { goals: Goal[] }) {
  const today = useToday()
  const goal = goalFor(goals, today)
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [sharing, setSharing] = useState(sharesWatch)
  const watch = useWidgetWatch(today)
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const [on, setOn] = useState(() => lastNews() !== null)
  useEffect(() => {
    let live = true
    getAllEntries().then((all) => { if (live) setEntries(all) }, () => {})
    return () => { live = false }
  }, [today])
  const news = useMemo(() => goal && entries && widgetNews(
    goal, today, entries.find((e) => e.date === today) ?? null, stampsFor(entries, goal.id).length, entries.find((e) => e.date === addDays(today, 1)), undefined, goalFor(goals, addDays(today, 1)), watch,
  ), [goal, goals, entries, today, watch])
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
          <p className="mt-1">Adımının yanında adım sayın, uykun ve nabzın var. Telefonun koyu moddayken de renkleri kömür grisi, beyaz ve mavi.</p>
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
      <Card>
        <h2 className="font-serif text-xl">Yalnız sağlık widget’ı</h2>
        <p className="mt-1 text-soft">İstersen saatinin sayıları için ayrı bir widget kurabilirsin. Küçük ve orta boyda, kilit ekranında da çalışır.</p>
        <ol className="mt-3 list-inside list-decimal space-y-1">
          <li>Bir Scriptable widget’ı daha ekle ve Script için Proof’u seç.</li>
          <li>Aynı yerde Parameter kutusuna <strong>saat</strong> yaz.</li>
        </ol>
      </Card>
      <Card tone="wash">
        <p>Widget, Proof’u kendiliğinden okuyamaz. Adımın, mührün ya da saatinin sayıları değişince Bugün sayfasında “Widget’ı güncelle” çıkar. Ona dokunman yeter.</p>
        <p className="mt-3">Widget’a giden bilgiler yalnızca bu telefonda durur: kimlik cümlen, bugünkü ve yarınki adımın, mühür sayın, hatırlatma saatlerin ve açıksa saatinin son yedi günü.</p>
        {on && <div className="mt-2"><Button kind="quiet" onClick={() => { forgetNews(); setOn(false) }}>Bugün sayfasında artık sorma</Button></div>}
      </Card>
    </Page>
  )
}
