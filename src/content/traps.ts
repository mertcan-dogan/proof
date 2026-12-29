export interface Trap { id: string; name: string; about: string; ask: string }

/** Common ways a thought can bend the facts, each with a question that straightens it. */
export const traps: Trap[] = [
  { id: 'hep-hic', name: 'Ya hep ya hiç', about: 'Mükemmel değilse tamamen başarısız saymak.', ask: 'İkisinin arasında ne var? Yüzde kaçı oldu?' },
  { id: 'felaket', name: 'Felaketleştirme', about: 'En kötü ihtimali en olası ihtimal gibi görmek.', ask: 'En olası sonuç ne? En kötüsü olsa ilk ne yapardım?' },
  { id: 'zihin', name: 'Zihin okuma', about: 'Başkasının ne düşündüğünü bildiğini varsaymak.', ask: 'Bunu bana söyledi mi, yoksa ben mi tahmin ediyorum?' },
  { id: 'genelleme', name: 'Genelleme', about: 'Tek olaydan “hep” ya da “asla” sonucu çıkarmak.', ask: 'Böyle olmadığı bir zaman hatırlıyor muyum?' },
  { id: 'etiket', name: 'Etiketleme', about: 'Bir davranıştan yola çıkıp kendine isim takmak.', ask: 'Kim olduğumu değil, ne yaptığımı nasıl anlatırım?' },
  { id: 'suzgec', name: 'Süzgeç', about: 'İyi olanı eleyip yalnızca kötüyü görmek.', ask: 'Aynı günün iyi ya da sıradan yanları nelerdi?' },
  { id: 'kucumseme', name: 'Küçümseme', about: 'Başardığını “şans” ya da “herkes yapar” diye silmek.', ask: 'Bunu bir arkadaşım yapsa ona ne derdim?' },
  { id: 'duygu', name: 'Duyguyu kanıt sanmak', about: '“Öyle hissediyorum, demek ki öyle” demek.', ask: 'Bu bir his mi, bir gerçek mi? Gerçekler ne diyor?' },
  { id: 'meli', name: 'Zorunluluk dili', about: 'Kendini sürekli “yapmalıyım” diye sıkıştırmak.', ask: '“Yapmalıyım” yerine “istiyorum” ya da “seçiyorum” desem ne değişir?' },
  { id: 'ustune', name: 'Üstüne alınma', about: 'Seninle ilgisi olmayan şeyi kendi suçun saymak.', ask: 'Buna başka neler yol açmış olabilir?' },
  { id: 'kahin', name: 'Kâhinlik', about: 'Denemeden sonucu bildiğine inanmak.', ask: 'Bunu nasıl küçük bir denemeyle öğrenebilirim?' },
  { id: 'kiyas', name: 'Haksız kıyas', about: 'Kendi perde arkanı başkasının vitriniyle karşılaştırmak.', ask: 'Bir ay önceki kendimle karşılaştırsam ne görürüm?' },
]

export const trapOf = (id: string) => traps.find((t) => t.id === id)
