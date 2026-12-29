export interface Lesson { title: string; idea: string; act: string; ask: string }
export interface Course { id: string; name: string; about: string; lessons: Lesson[] }

/** Seven short steps each: one idea, one thing to do, one line to write. */
export const courses: Course[] = [
  {
    id: 'erteleme', name: 'Ertelemeyi çözmek',
    about: 'Erteleme çoğu zaman tembellik değil, hoş olmayan bir duygudan kaçıştır.',
    lessons: [
      { title: 'Neyden kaçıyorsun?', idea: 'Ertelediğimiz şey genellikle işin kendisi değil, işin uyandırdığı duygudur: sıkıntı, belirsizlik, yetersiz görünme korkusu. Duyguya ad verince onunla çalışmak kolaylaşır.', act: 'Ertelediğin tek bir işi seç ve onu düşününce içinde beliren duyguya ad ver.', ask: 'Hangi iş, hangi duygu?' },
      { title: 'İlk iki dakika', idea: 'Başlamak, çoğu zaman sürdürmekten daha zordur. İlk hareketi gülünç derecede küçültürsen eşik alçalır.', act: 'İlk durakta seçtiğin işin ilk iki dakikalık parçasını yap ve istersen orada dur.', ask: 'İlk iki dakikada ne yaptın? Başladıktan sonra his değişti mi?' },
      { title: 'Belirsizliği azalt', idea: '“Projeyi yap” bir iş değil, bir yığındır. Zihin, sıradaki somut hareketi göremediğinde kaçar.', act: 'İşi, her biri bir fiille başlayan üç somut adıma böl.', ask: 'Üç adımın neler?' },
      { title: 'Yeri ve zamanı seç', idea: 'Ne zaman ve nerede yapacağını önceden belirlemek, o an karar verme yükünü kaldırır.', act: 'İlk adım için yarına bir saat ve yer belirle.', ask: 'Ne zaman, nerede başlayacaksın?' },
      { title: 'Kaçış yolunu uzat', idea: 'İrade zor bir anda zayıf bir araçtır. Dikkat dağıtan şeyi yirmi saniye uzağa koymak çoğu zaman daha çok işe yarar.', act: 'Çalışırken seni en çok çeken şeyi bugün başka bir odaya koy.', ask: 'Neyi uzaklaştırdın? Ne fark etti?' },
      { title: 'Kötü bir taslak', idea: 'Mükemmellik beklentisi, ertelemenin en şık kılığıdır. Kötü bir taslak düzeltilebilir, boş sayfa düzeltilemez.', act: 'Bir şeyin bilerek kötü bir ilk hâlini 15 dakikada yap.', ask: 'Ne çıktı ortaya?' },
      { title: 'Geri dönme planı', idea: 'Yine erteleyeceksin, herkes erteler. Fark yaratan, ne kadar çabuk döndüğündür. Kendini suçlamak dönüşü geciktirir.', act: 'Bir sonraki ertelemen için tek cümlelik bir dönüş planı yaz.', ask: 'Ertelediğimi fark edersem ne yapacağım?' },
    ],
  },
  {
    id: 'ozguven', name: 'Öz güveni kanıtla kurmak',
    about: 'Öz güven, önce hissedilen sonra yapılan bir şey değildir. Yaptıkça birikir.',
    lessons: [
      { title: 'Elindeki kanıtlar', idea: 'Zihin eksikleri kolay, başarıları zor hatırlar. Bu yüzden kanıtı yazılı tutmak gerekir.', act: 'Geçmişte zor olup da üstesinden geldiğin üç şey yaz.', ask: 'Üç kanıtın neler?' },
      { title: 'Küçük sözler', idea: 'Kendine güvenmek, kendine verdiğin sözleri tuttuğunu görmektir. Söz küçükse tutmak kolaydır.', act: 'Bugün için çok küçük bir söz ver ve tut.', ask: 'Hangi sözü tuttun?' },
      { title: 'İçindeki sert ses', idea: 'Kendine söylediğin bazı cümleleri bir arkadaşına asla söylemezsin. O ses gerçeğin sesi değil, bir alışkanlıktır.', act: 'Bugün o sesin bir cümlesini yakala ve bir dosta söyler gibi yeniden yaz.', ask: 'Eski cümle neydi, yenisi ne?' },
      { title: 'Tahminini sına', idea: '“Rezil olurum” bir tahmindir. Tahminler sınanmadıkça gerçek gibi hissettirir.', act: 'Seni biraz geren küçük bir şey yap ve öncesinde ne olacağını tahmin et.', ask: 'Tahminin neydi, gerçekte ne oldu?' },
      { title: 'Acemi olma izni', idea: 'İyi olduğun her şeyde bir zamanlar acemiydin. Acemilik bir kusur değil, bir aşamadır.', act: 'İyi olmadığın bir şeyi on dakika, eğlenerek yap.', ask: 'Acemi olmak nasıl hissettirdi?' },
      { title: 'Fikrini söyle', idea: 'Fikrini söylemek, haklı olduğunu iddia etmek değildir. Yalnızca düşünceni ortaya koymaktır.', act: 'Bugün bir konuda ne istediğini açıkça söyle.', ask: 'Ne söyledin, karşılığı ne oldu?' },
      { title: 'Yeni cümle', idea: 'Kendini anlatan cümleler davranışla değişir. Yeterince kanıt birikince yeni cümle doğal gelir.', act: 'Bu yedi adımın kanıtlarına bak ve kendini anlatan yeni bir cümle yaz.', ask: 'Ben … biriyim. Kanıtım ne?' },
    ],
  },
  {
    id: 'endise', name: 'Endişeyle iyi geçinmek',
    about: 'Amaç hiç endişelenmemek değil, endişenin direksiyona geçmemesi.',
    lessons: [
      { title: 'Alarm ve yangın', idea: 'Endişe bir alarmdır. Alarmlar bazen yangın olmadan da çalar. Çaldığını fark etmek, inanmakla aynı şey değildir.', act: 'Bugün bir endişeni “şu düşünceyi fark ediyorum:” diye başlayarak yaz.', ask: 'Hangi düşünceyi fark ettin?' },
      { title: 'Elimde olan', idea: 'Endişe, elimizde olanla olmayanı birbirine karıştırır. Ayırınca yapılacak iş küçülür.', act: 'Bir endişeni iki sütuna ayır: elimde olan ve olmayan.', ask: 'Elinde olan kısımda atabileceğin tek adım ne?' },
      { title: 'Uzun nefes', idea: 'Nefes verişi alıştan uzun tutmak bedenin yavaşlamasına yardım eder. Düşünceyi silmez, ona biraz alan açar.', act: 'Gelişim sayfasındaki “Uzun nefes”i iki dakika yap.', ask: 'Önce ve sonra arasında ne fark ettin?' },
      { title: 'Endişe saati', idea: 'Endişeye “asla” demek onu büyütür. “Şimdi değil, 18.00’de” demek ise sınır koyar.', act: 'Bugün 15 dakikalık bir endişe saati belirle. Önce gelenleri o saate not et.', ask: 'O saat geldiğinde hangileri hâlâ önemliydi?' },
      { title: 'Üç son', idea: 'Zihin en kötü sonu ayrıntılı, olası sonu bulanık çizer. Üçünü de çizmek dengeyi getirir.', act: 'Bir endişen için en kötü, en iyi ve en olası sonu birer cümleyle yaz.', ask: 'En olası son ne?' },
      { title: 'Küçük yaklaşma', idea: 'Kaçınmak o an rahatlatır ama korkuyu besler. Küçük ve isteyerek yaklaşmak, başa çıkabildiğini gösterir.', act: 'Kaçındığın bir şeye bugün çok küçük bir adım yaklaş.', ask: 'Ne kadar yaklaştın? Beklediğin gibi miydi?' },
      { title: 'Kendi rehberin', idea: 'Zor anda düşünmek zordur. Sakinken yazdığın bir not, o an elinden tutar.', act: 'Zor bir andaki kendine üç maddelik kısa bir not yaz.', ask: 'Notunda ne yazıyor? (Bunu “Olmak istediğim kişi” sayfasındaki nota da ekleyebilirsin.)' },
    ],
  },
  {
    id: 'odaklanma', name: 'Dikkatini geri almak',
    about: 'Dikkat, seçtiğin yere dönme becerisidir ve kullandıkça güçlenir.',
    lessons: [
      { title: 'Nereye gidiyor?', idea: 'Göremediğin şeyi değiştiremezsin. Önce yargılamadan yalnızca bak.', act: 'Telefonunun ekran süresine bak ve en çok zaman alan üç uygulamayı yaz.', ask: 'Seni en çok ne şaşırttı?' },
      { title: 'Tek iş', idea: 'İki işi aynı anda yaptığımızı sanırken aslında hızla aralarında gidip geliriz ve her geçişte biraz kaybederiz.', act: 'Bugün 15 dakika yalnızca tek bir işle ilgilen.', ask: 'Kaç kez başka bir şeye geçmek istedin?' },
      { title: 'Tetikleyiciler', idea: 'Telefona uzanmanın çoğu karar değil, reflekstir. Refleksin öncesinde çoğu zaman bir tetikleyici vardır.', act: 'Bugün telefona uzandığın üç anı ve hemen öncesini not et.', ask: 'En sık tetikleyicin ne?' },
      { title: 'Ortamı kur', idea: 'Dağıtıcıya direnmek yerine onu ortadan kaldırmak daha az enerji ister.', act: 'Üç uygulamanın bildirimini kapat ve birini ana ekrandan kaldır.', ask: 'Neleri değiştirdin?' },
      { title: 'Sıkılmaya izin ver', idea: 'Her boşluğu doldurunca zihin dinlenemez. Sıkıntı çoğu zaman birkaç dakikada geçer ve yerine bir fikir bırakır.', act: 'Bugün bir bekleme anını telefonsuz geçir.', ask: 'Aklına ne geldi?' },
      { title: 'Bölünmeyen zaman', idea: 'Önemli işler, bölünmemiş zaman ister. Kısa ama bölünmeyen bir süre, dağınık uzun saatlerden değerlidir.', act: 'Önemli bir işe bölünmeden 45 dakika ver.', ask: 'Bu sürede ne ilerledi?' },
      { title: 'Senin kuralın', idea: 'İyi bir kural kısa, açık ve sana aittir. “Daha az telefon” belirsizdir. “Yatakta telefon yok” açıktır.', act: 'Dikkatin için tek bir açık kural yaz ve onu bir alışkanlık olarak ekle.', ask: 'Kuralın ne?' },
    ],
  },
  {
    id: 'aliskanlik', name: 'Alışkanlık ustalığı',
    about: 'Bir davranışı iradeye değil, düzene yaslamak.',
    lessons: [
      { title: 'Zaten yaptığın şeyler', idea: 'Yeni bir alışkanlığın en sağlam yeri, her gün zaten yaptığın bir şeyin hemen sonrasıdır.', act: 'Sabahtan akşama her gün yaptığın beş şeyi yaz ve birini seç.', ask: 'Hangi anın arkasına ne ekleyebilirsin?' },
      { title: 'En kötü gün hâli', idea: 'Bir alışkanlığın gerçek ölçüsü, en kötü gününde yapabildiğin hâlidir. Bir şınav, bir satır, bir sayfa.', act: 'Bir alışkanlığının küçük hâlini gerçekten yarıya indir.', ask: 'Yeni küçük hâli ne?' },
      { title: 'Yolu düzle', idea: 'Kolay olan yapılır. Spor kıyafetin hazırsa, kitap yastığın üstündeyse karar çoktan verilmiştir.', act: 'Yarınki alışkanlığın için bu akşam bir hazırlık yap.', ask: 'Neyi hazırladın?' },
      { title: 'Hemen kutla', idea: 'Uzaktaki ödül o an pek işe yaramaz. Hemen ardından gelen küçük bir sevinç, tekrar etmeyi kolaylaştırır.', act: 'Alışkanlığını yapınca kendine küçük bir işaret ver: bir gülümseme, bir “işte bu”.', ask: 'Kutlaman nasıldı? Garip mi, güzel mi?' },
      { title: 'Kaçırdığın gün', idea: 'Bir günü kaçırmak alışkanlığı bozmaz. Tehlikeli olan, “nasılsa bozuldu” düşüncesidir.', act: 'Aksayan bir alışkanlığının en küçük hâlini bugün yap.', ask: 'Dönmek nasıl geldi?' },
      { title: 'Kötü olanı zorlaştır', idea: 'Bırakmak istediğin alışkanlık da bir düzene yaslanır. Araya bir adım koyunca refleks karara dönüşür.', act: 'İstemediğin bir alışkanlığın önüne bir engel koy.', ask: 'Araya ne koydun?' },
      { title: 'Kim oluyorsun?', idea: 'Her tekrar, nasıl biri olduğuna dair küçük bir oydur. Hiçbir oy tek başına belirleyici değildir ama hepsi sayılır.', act: 'Alışkanlıklarına bak ve onların toplamda nasıl birini anlattığını yaz.', ask: 'Bu alışkanlıklar kimi anlatıyor?' },
    ],
  },
  {
    id: 'anlam', name: 'Yönünü bulmak',
    about: 'Neyin önemli olduğunu bilince, neyi bırakacağını da bilirsin.',
    lessons: [
      { title: 'Canlı anlar', idea: 'Değerler listelerden değil, yaşanmış anlardan okunur.', act: 'Kendini çok canlı hissettiğin iki anı ayrıntılarıyla hatırla.', ask: 'Bu iki anda ortak olan ne?' },
      { title: 'Üç değer', idea: 'Her şey önemliyse hiçbir şey yön göstermez. Üç kelime, zor bir kararda pusula olur.', act: 'Senin için en önemli üç değeri seç.', ask: 'Üç değerin neler, neden bunlar?' },
      { title: 'Takvimin ne diyor?', idea: 'Zaman, değerlerin en dürüst aynasıdır.', act: 'Geçen haftana bak: hangi değerin yer buldu, hangisi bulamadı?', ask: 'Hangi değer yer bekliyor?' },
      { title: 'Seksen yaşından bakış', idea: 'Uzaktan bakınca bazı dertler küçülür, bazı ertelenmiş şeyler büyür.', act: 'Seksen yaşındaki hâlinden bugünkü sana dört cümle yaz.', ask: 'Sana ne dedi?' },
      { title: 'Küçük bir hayır', idea: 'Önemli olana yer açmak, başka bir şeye hayır demektir.', act: 'Değerlerinle uyuşmayan bir şeye bugün hayır de.', ask: 'Neye hayır dedin?' },
      { title: 'Bir değeri yaşa', idea: 'Bir değer, ancak davranışta görünür. On dakikalık hâli bile gerçektir.', act: 'Üç değerinden birini bugün on dakikalık bir davranışa çevir.', ask: 'Ne yaptın?' },
      { title: 'Yön cümlesi', idea: 'Yön, varılacak bir yer değil, kaybolunca dönüp baktığın bir pusuladır. İstediğin zaman değiştirebilirsin.', act: '“Benim için iyi bir hayat …” diye başlayan bir paragraf yaz.', ask: 'Yön cümlen ne?' },
    ],
  },
]

export const courseOf = (id: string) => courses.find((c) => c.id === id)
