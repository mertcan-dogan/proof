import { Card, Page } from '../components/Page'
import { Button } from '../components/ui'
import { useNav } from '../lib/nav'

const parts = [
  ['Bugün', 'Sabah tek bir küçük adım seç. Yapınca “Yaptım!” de. Akşam dört kısa soruyla günü mühürle. Üstteki manzara saate göre değişir: alışkanlıkların tepede büyür, akşamları her mührün bir yıldız olur.'],
  ['Alışkanlık', 'Tekrar etmek istediğin küçük şeyler. Her yaptığında çiçeğin büyür, ara verince solmaz.'],
  ['Gelişim', 'Karakter görevleri, düşünce araçları ve yönünü bulmana yardım eden sayfalar. Hepsini kullanman gerekmez.'],
  ['Geçmiş', 'Eski günlerin, arama ve haftalık değerlendirme.'],
  ['İlerleme', 'Kanıtların, rozetlerin, ipuçların, yedeğin ve yıldızlarından yapılan duvar kâğıdın.'],
] as const

export function Guide() {
  const { open } = useNav()
  return (
    <Page title="Proof nasıl çalışır?" lead="Tek bir fikir üzerine kurulu: kim olduğunu düşünerek değil, yaparak değiştirirsin.">
      <Card>
        <ol className="space-y-4">
          {([
            ['Kimlik', 'Nasıl biri olmak istediğini seç.'], ['Adım', 'O kişinin bugün atacağı en küçük adımı at.'],
            ['Kanıt', 'Ne yaptığını tek cümleyle yaz.'], ['Değerlendirme', 'Haftada bir bak, neyi değiştireceğine karar ver.'],
          ] as const).map(([name, text], i) => (
            <li key={name} className="flex gap-4">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-pen font-serif text-xl text-on-pen">{i + 1}</span>
              <span><span className="block font-serif text-xl">{name}</span><span className="text-soft">{text}</span></span>
            </li>
          ))}
        </ol>
      </Card>
      <Card>
        <h2 className="font-serif text-2xl">Günde üç dakika</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5">
          <li>Sabah bir dakika: adımını seç.</li>
          <li>Gün içinde: yapınca işaretle. Zor bir günse adımını küçült.</li>
          <li>Akşam iki dakika: günü mühürle, istersen yarının adımını seç.</li>
        </ul>
        <p className="mt-3 text-soft">Geri kalan her şey isteğe bağlı. Haftada bir yeni şey eklemek yeterli.</p>
      </Card>
      <Card>
        <h2 className="font-serif text-2xl">Sayfalar</h2>
        <dl className="mt-2 space-y-4">
          {parts.map(([name, text]) => <div key={name}><dt className="font-medium">{name}</dt><dd className="text-soft">{text}</dd></div>)}
        </dl>
      </Card>
      <Card tone="wash">
        <h2 className="font-serif text-xl">Bir günü atlarsan</h2>
        <p className="mt-1">Hiçbir şey bozulmaz, hiçbir şey silinmez. Kaldığın yerden, küçük bir adımla devam et. Yalnızca akşamı unuttuysan, ertesi sabah iki dokunuşla kapatabilirsin.</p>
      </Card>
      <p className="text-soft">Geri dönmek için ekranın sol kenarından sağa kaydırabilirsin.</p>
      <p className="text-soft">Yazdıkların yalnızca bu cihazda durur. Proof bir terapi ya da tıbbi araç değildir.</p>
      <Button kind="quiet" onClick={() => open('reminder')}>Hatırlatıcı kur</Button>
    </Page>
  )
}
