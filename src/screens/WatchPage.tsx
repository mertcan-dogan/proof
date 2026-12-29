import { useEffect, useRef, useState } from 'react'
import { Card, Page } from '../components/Page'
import { Button, Field } from '../components/ui'
import { readWatch, runShortcut, SHORTCUT, template } from '../lib/watch'

const count = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })
const En = ({ children }: { children: string }) => <strong lang="en">{children}</strong>

/** A trial: shows what reaches the phone from the watch. Nothing here is kept. */
export function WatchPage() {
  const [text, setText] = useState('')
  const [byHand, setByHand] = useState(false)
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const copy = () => {
    try { navigator.clipboard.writeText(template).then(() => setCopied('yes'), () => setCopied('no')) } catch { setCopied('no') }
  }
  const paste = () => {
    try { navigator.clipboard.readText().then((t) => { setText(t); if (!t) setByHand(true) }, () => setByHand(true)) } catch { setByHand(true) }
  }
  const result = useRef<HTMLDivElement>(null)
  // Pasted by a button the answer is below the fold; typed by hand the keyboard keeps its place.
  useEffect(() => { if (text && !byHand) result.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }) }, [text, byHand])
  const news = text.trim() ? readWatch(text) : null
  const days = (list: { day: string; value: number | null; raw: string }[]) => (
    <ul className="mt-1 divide-y divide-rule">
      {list.map((d, i) => <li key={i} className="flex justify-between gap-4 py-2"><span className="min-w-0 break-words text-soft">{d.day || 'Günü gelmedi'}</span><span>{d.value === null ? d.raw : count.format(d.value)}</span></li>)}
    </ul>
  )
  return (
    <Page title="Saatin" lead="Bu bir deneme. Garmin saatinden Proof’a hangi bilgilerin ulaştığını gösterir. Hiçbir şey kaydedilmez, telefonundan dışarı çıkmaz.">
      <Card>
        <h2 className="font-serif text-xl">1. Garmin’i Sağlık’a bağla</h2>
        <ol className="mt-2 list-inside list-decimal space-y-1">
          <li>Garmin Connect’i aç.</li>
          <li><En>More</En>, <En>Settings</En>, <En>Connected Apps</En>, <En>Apple Health</En> yolunu izle.</li>
          <li>Bütün izinleri aç, sonra uygulamayı bir dakika açık tut.</li>
        </ol>
      </Card>
      <Card>
        <h2 className="font-serif text-xl">2. Kısayolu kur</h2>
        <p className="mt-1 text-soft">Bunu yalnızca bir kez yapacaksın.</p>
        <div className="mt-3"><Button wide kind="quiet" onClick={copy}>Kısayol metnini kopyala</Button></div>
        {copied && <p role="status" className="mt-2">{copied === 'yes' ? 'Kopyalandı.' : 'Kopyalanamadı. Aşağıdaki metni basılı tutup kopyala.'}</p>}
        {copied === 'no' && <textarea readOnly value={template} aria-label="Kısayol metni" rows={6} className="mt-3 w-full rounded-xl border border-edge bg-paper p-3 text-base" />}
        <ol className="mt-3 list-inside list-decimal space-y-2">
          <li>Kısayollar uygulamasında + işaretine dokun, adını tam olarak <strong>{SHORTCUT}</strong> yap.</li>
          <li><En>Find Health Samples</En> ekle. Tür <En>Steps</En>, <En>Start Date is in the last 7 days</En>, <En>Group By Day</En>. Filtre ekle: <En>Source</En> Garmin’in adı olsun.</li>
          <li>Bir tane daha ekle. Tür <En>Resting Heart Rate</En>, yine son 7 gün.</li>
          <li>Bir tane daha ekle. Tür <En>Sleep</En>, son 1 gün, <En>Source</En> yine Garmin.</li>
          <li><En>Text</En> ekle ve kopyaladığın metni yapıştır.</li>
          <li>Her başlığın altındaki boş satıra o aramanın sonucunu koy. Sonuca dokunup neyi göstereceğini seç: ADIM, NABIZ ve UYKU için <En>Value</En>, GÜNÜ için <En>Start Date</En>, SÜRESİ için <En>Duration</En>.</li>
          <li><En>Copy to Clipboard</En> ekle ve kapat.</li>
        </ol>
      </Card>
      <Card>
        <h2 className="font-serif text-xl">3. Dene</h2>
        <p className="mt-1 text-soft">Kısayol sağlık bilgilerini okumak için izin isterse ver. Bitince Proof’a dön ve yapıştır.</p>
        <a href={runShortcut} className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-pen px-5 font-medium text-on-pen">Kısayolu çalıştır</a>
        <div className="mt-3 text-center"><Button kind="quiet" onClick={paste}>Geleni yapıştır</Button></div>
        {byHand && <div className="mt-3"><Field label="Buraya basılı tut ve yapıştır" lines={4} value={text} onChange={setText} /></div>}
      </Card>
      {text.trim() && (
        <div ref={result} className="scroll-mt-16"><Card>
          <div role="status">
            <h2 className="font-serif text-xl">{news ? 'Gelenler' : 'Bu, kısayolun metni değil'}</h2>
            {!news && <p className="mt-1">Kısayolu çalıştır, sonra yeniden yapıştır.</p>}
          </div>
          {news && (
            <div className="mt-4 space-y-6">
              <section><h3 className="font-medium">Adım</h3>{news.steps.length ? days(news.steps) : <p className="text-soft">Gelmedi.</p>}</section>
              <section><h3 className="font-medium">Dinlenme nabzı</h3>{news.pulse.length ? days(news.pulse) : <p className="text-soft">Gelmedi.</p>}</section>
              <section>
                <h3 className="font-medium">Uyku</h3>
                {!news.sleep.length ? <p className="text-soft">Gelmedi.</p>
                  : news.asleep !== null ? <p>Toplam {Math.floor(news.asleep / 60)} saat {news.asleep % 60} dakika, {news.sleep.length} parça hâlinde.</p>
                  : <p>{news.sleep.length} parça geldi ama süresi okunamadı.</p>}
              </section>
            </div>
          )}
          <details className="mt-5">
            <summary className="min-h-12 cursor-pointer py-3 font-medium text-pen">Geldiği gibi göster</summary>
            <pre className="text-sm break-words whitespace-pre-wrap">{text}</pre>
          </details>
        </Card></div>
      )}
    </Page>
  )
}
