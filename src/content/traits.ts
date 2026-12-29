export interface Trait {
  id: string
  name: string
  /** Completes "Ben ... biriyim." */
  identity: string
  about: string
  /** Small real-life acts: easy, medium, bold. */
  missions: [easy: string[], medium: string[], bold: string[]]
}

/** Traits grow by acting them out, so each one is a set of things to do. */
export const traits: Trait[] = [
  {
    id: 'cesaret', name: 'Cesaret', identity: 'korksa da adım atan',
    about: 'Korkunun geçmesini beklemeden, onunla birlikte küçük bir adım atmak.',
    missions: [
      [
        'Bir konuşmada ilk sözü sen söyle.',
        'Bilmediğin bir şeyi “bunu bilmiyorum” diyerek sor.',
        'Ertelediğin bir mesajı bugün gönder.',
        'Beğendiğin bir işi yapan birine bunu söyle.',
        'Bir kafede ya da mağazada küçük bir ricada bulun.',
        'Sevdiğin ama söylemeye çekindiğin bir şeyi birine anlat.',
        'Fikrini “bilmem” demeden, tek cümleyle söyle.',
      ],
      [
        'Bir toplantıda ya da sohbette farklı düşündüğünü nazikçe söyle.',
        'Mesajla halledeceğin bir konuyu bugün telefonda konuş.',
        'Yeni tanıştığın biriyle iki dakika sohbet et.',
        'Henüz bitmemiş bir işini birine gösterip fikrini sor.',
        'Hayır demek istediğin bir şeye açıkça hayır de.',
        'Birine “sana bir şey söyleyebilir miyim?” diye sor, sonra düşünceni nazikçe ve açıkça paylaş.',
        'Tek başına yapmaya çekindiğin güvenli ve sıradan bir şeyi bugün kendi başına yap.',
      ],
      [
        'Uzun süredir kaçındığın konuşmayı başlat.',
        'Reddedilebileceğin bir istekte bulun.',
        'Hazır hissetmediğin bir şeye başvur ya da kaydol.',
        'Emek verdiğin bir şeyi başkalarının görebileceği bir yerde paylaş.',
        'Bir grubun önünde kısa bir konuşma yap ya da bir soru sor.',
        'Seni geren ama güvenli olan bir şeyi bugün üç kez dene.',
      ],
    ],
  },
  {
    id: 'disiplin', name: 'Öz disiplin', identity: 'canı istemese de başlayan',
    about: 'İstek gelmeden de başlayabilmek. Çoğu zaman istek, başladıktan sonra gelir.',
    missions: [
      [
        'Canın istemeyen bir işe yalnızca iki dakika ayır.',
        'Kalktığında yatağını hemen topla.',
        'Yarın lazım olacak bir şeyi bu akşam hazırla.',
        'Telefonuna bakmadan önce bir küçük iş bitir.',
        'Yemekten sonra bulaşığı bekletmeden hallet.',
        'Ertelediğin bir işe, beşten geriye sayıp hemen başla.',
        'Kullandığın bir eşyayı işin biter bitmez yerine koy.',
      ],
      [
        'Günün en zor işini ilk sıraya al ve 15 dakika çalış.',
        'Bir saat boyunca telefonunu başka odada bırak.',
        'Karar verdiğin saatte, pazarlık etmeden yat.',
        'Bir keyfi, işin bitene kadar ertele.',
        'Yarım kalan küçük bir işi bugün kapat.',
        'Bugünün en önemli işini seç ve ona 30 dakika vermeden başka işe geçme.',
        'Mola süreni baştan belirle ve süre dolunca işine dön.',
      ],
      [
        'Planladığın saatte tam zamanında başla, hazır hissetmesen de.',
        'Akşam boyunca seni en çok oyalayan uygulamayı hiç açma.',
        'Haftalardır ertelediğin işe kesintisiz 45 dakika ver.',
        'Sabah alarmı bir kez bile ertelemeden kalk.',
        'Zor bir iş için bu hafta üç ayrı saat belirle ve ilkini bugün uygula.',
        'Kendine koyduğun bir kurala, kimse görmese de bütün gün uy.',
      ],
    ],
  },
  {
    id: 'odak', name: 'Odak', identity: 'dikkatini kendi yöneten',
    about: 'Dikkatini nereye vereceğini seçmek ve dağıldığında geri getirmek.',
    missions: [
      [
        'Bir öğünü ekrana bakmadan ye.',
        'On dakika boyunca tek bir işle ilgilen.',
        'İşine başlamadan önce masandan üç şeyi kaldır.',
        'Bir uygulamanın bildirimlerini kapat.',
        'Bir şarkıyı başka hiçbir şey yapmadan dinle.',
        'Çalışmaya başlamadan önce ne bitireceğini tek cümleyle yaz.',
        'Bir yemeğin ya da çayın tadına bir dakika boyunca dikkat et.',
      ],
      [
        '25 dakikalık bir odak süresi tamamla.',
        'Aklın dağıldığında bunu bir kâğıda yaz ve işine dön.',
        'Bir sohbette telefonunu hiç çıkarma.',
        'Mesajlarına bugün yalnızca üç belirli zamanda bak.',
        'Bir yazıyı baştan sona, başka sekme açmadan oku.',
        'Bir işe başlamadan önce yalnızca o iş için gereken sekmeleri ve uygulamaları açık bırak.',
        'Telefonunun ekranını bugün siyah beyaz kullan.',
      ],
      [
        'Bir buçuk saatini tek bir önemli işe ayır.',
        'Ev içinde telefonsuz iki saat geçir.',
        'Yarım gün boyunca sosyal medyayı kapalı tut.',
        'Yarım saat kulaklıksız yürü, telefonun sessizde ve cebinde kalsın.',
        'Günün ilk bir saatini telefonsuz geçir.',
        'Bölünmeden iki odak süresi tamamla, aradaki molada ekrana bakma.',
      ],
    ],
  },
  {
    id: 'sabir', name: 'Sabır', identity: 'acele etmeden ilerleyen',
    about: 'Sonucun gecikmesine dayanabilmek ve zamanı düşman gibi görmemek.',
    missions: [
      [
        'Bir sırada beklerken telefonunu çıkarma.',
        'Cevap vermeden önce üç nefes al.',
        'Bir kişiyi sözünü hiç kesmeden dinle.',
        'Bir işi her zamankinden yavaş yap.',
        'En uzun kasa sırasına bilerek gir.',
        'Asansörü ya da çayın demlenmesini beklerken yalnızca bekle.',
        'Bugün bir yere giderken on dakika erken çık ve acele etme.',
      ],
      [
        'Seni sinirlendiren bir mesaja bir saat sonra cevap ver.',
        'Zor bulduğun bir konuya vazgeçmeden 20 dakika ver.',
        'Almak istediğin bir şeyi 24 saat beklet.',
        'Sonucuna hemen ulaşamadığın bir işin bugünkü küçük payını yap.',
        'Birine bir şeyi ikinci kez, ilkindeki kadar sakin anlat.',
        'Bir konuda hemen fikir bildirmek yerine “biraz düşüneyim” de.',
        'Öğrenmekte zorlandığın bir şeyi en baştan, yavaşça tekrar et.',
      ],
      [
        'Anlaşmakta zorlandığın ama yanında güvende hissettiğin biriyle on dakika, onu anlamaya çalışarak konuş.',
        'Bir işe, sonucunu hiç kontrol etmeden yarım saat ver.',
        'Yeni bir beceride acemi kalmaya yarım saat izin ver.',
        'Bir tartışmada son sözü bilerek karşındakine bırak.',
        'Acele karar vermek üzere olduğun önemli bir konuyu yarına bırak.',
        'Yavaşlığı seni sabırsızlandıran birini bugün acele ettirme.',
      ],
    ],
  },
  {
    id: 'sefkat', name: 'Öz şefkat', identity: 'kendine dostça davranan',
    about: 'Hata yaptığında kendine, sevdiğin bir arkadaşına davrandığın gibi davranmak.',
    missions: [
      [
        'Bugün iyi yaptığın bir şeyi yüksek sesle söyle.',
        'Kendine sert konuştuğunu fark ettiğin bir anı not et.',
        'Yorulduğunda beş dakika suçluluk duymadan dinlen.',
        'Yakın zamandaki bir hatan için kendine “bu herkesin başına gelebilir” de.',
        'Bedenine iyi gelecek küçük bir şey yap.',
        'Zorlandığın bir anda elini göğsüne koy ve bir nefes al.',
        'Bugün “elimden geleni yaptım” diyebileceğin bir şey bul.',
      ],
      [
        'Bir hatanı, bir arkadaşına anlatır gibi üç cümleyle yaz.',
        'Yapmak zorunda olmadığın bir işi listenden çıkar.',
        'Birinden küçük bir yardım iste.',
        'Bir işi “yeterince iyi” noktasında bitir ve bırak.',
        'Bir övgüyü küçültmeden, yalnızca “teşekkür ederim” diyerek kabul et.',
        'Kendine söylediğin sert bir cümleyi, bir dosta söyler gibi yeniden yaz.',
        'Yorgun olduğunu birine açıkça söyle ve biraz yavaşla.',
      ],
      [
        'Kendini uzun süredir suçladığın bir konuda kendine kısa bir bağışlama mektubu yaz.',
        'Seni yoran bir isteğe, açıklama yığmadan hayır de.',
        'Güvendiğin birine zorlandığın bir şeyi anlat.',
        'Yalnızca keyif için iki saat ayır ve onu koru.',
        'Bu hafta seni yoran bir işi ertele, devret ya da küçült.',
        'Kendini başkasıyla kıyasladığın bir hesabı ya da sayfayı bir hafta sessize al.',
      ],
    ],
  },
  {
    id: 'merak', name: 'Merak', identity: 'öğrenmekten vazgeçmeyen',
    about: 'Bildiğini sandığın şeye bile yeniden bakmak, yargılamadan önce sormak.',
    missions: [
      [
        'Bugün birine cevabını bilmediğin bir soru sor.',
        'Her gün gördüğün bir şeyin nasıl çalıştığını öğren.',
        'Eve ya da işe farklı bir yoldan git.',
        'Hiç bilmediğin bir konuda beş dakika oku.',
        'Daha önce denemediğin bir tat dene.',
        'Bildiğini sandığın bir kelimenin kökenine bak.',
        'Birine “bunu nasıl öğrendin?” diye sor.',
      ],
      [
        'Katılmadığın bir görüşün en güçlü hâlini birkaç cümleyle yaz.',
        'Bir sohbette üst üste üç soru sor ve yalnızca dinle.',
        'Bugün öğrendiğin bir şeyi birine anlat.',
        'Bir hatana “neyi gösterdi?” diye bakıp cevabını yaz.',
        'İlgini çeken ama “bana göre değil” dediğin bir şeye 20 dakika ver.',
        'Her gün önünden geçtiğin bir dükkâna, kafeye ya da kütüphaneye ilk kez gir.',
        'Sevmediğini düşündüğün bir müzik, film ya da kitap türüne yarım saat ver.',
      ],
      [
        'Kendi alanından çok farklı bir iş yapan biriyle konuş.',
        'Uzun süredir inandığın bir şeyin yanlış olabileceğine dair kanıt ara.',
        'Yeni bir beceri için bir derse ya da kursa başla.',
        'Gündüz vakti, merak ettiğin ve güvende hissedeceğin yeni bir yere tek başına git.',
        'Yaşı senden çok farklı biriyle yarım saat sohbet et.',
        'Karşı çıktığın bir görüşü, onu savunan birinin uzun bir yazısından oku.',
      ],
    ],
  },
  {
    id: 'durustluk', name: 'Dürüstlük', identity: 'sözü ile özü bir olan',
    about: 'Kendine ve başkalarına karşı açık olmak, küçük konularda bile.',
    missions: [
      [
        'Bugün “iyiyim” yerine gerçekten nasıl olduğunu söyle.',
        'Bugün bir isteğe söz vermeden önce “bir düşüneyim” de.',
        'Küçük bir hatanı kimse sormadan söyle.',
        'Bugün bir olayı hiç abartmadan, tam olduğu gibi anlat.',
        'Kendine bugün neyden kaçındığını sor ve yaz.',
        'Bilmediğin bir konu açılınca “bunu bilmiyorum” de.',
        'Katılmayacağın bir davete “bakarız” yerine “gelemeyeceğim” de.',
      ],
      [
        'Birine kırıcı olmadan gerçek fikrini söyle.',
        'Geciken bir işin için mazeret değil, yeni bir tarih ver.',
        'Zamanının bugün gerçekte nereye gittiğini saat saat yaz.',
        'Yanıldığın bir konuyu hatırla ve o kişiye “haklıymışsın” de.',
        'Bir planda asıl ne istediğini açıkça söyle.',
        'Bugün kendine söylediğin bir bahaneyi yaz ve altına gerçeği ekle.',
        'Biri hakkında başkalarına söylediğin güzel bir şeyi kendisine de söyle.',
      ],
      [
        'Özür dilemen gereken birinden, “ama” demeden özür dile.',
        'Uzun süredir içinde tuttuğun bir şeyi sakin bir dille söyle.',
        'Bir hedefini gerçekten isteyip istemediğine karar ver.',
        'Güvendiğin birinden geliştirmen gereken bir yönünü söylemesini iste.',
        'Bir anlaşmazlıkta kendi hatanı ilk sen söyle.',
        'Yanında güvende hissettiğin birine, seni rahatsız eden bir davranışını suçlamadan anlat.',
      ],
    ],
  },
  {
    id: 'sukran', name: 'Şükran', identity: 'iyiyi fark eden',
    about: 'Zorlukları inkâr etmeden, iyi olanı da görmeyi alışkanlık edinmek.',
    missions: [
      [
        'Bugün iyi giden üç küçük şeyi yaz.',
        'Birine yaptığı belirli bir şey için teşekkür et.',
        'Her gün kullandığın bir şeyin sana kattığını düşün.',
        'Bir öğünün ilk üç lokmasını yavaşça tadarak ye.',
        'Gökyüzünü bir dakika izle, güneşe doğrudan bakmadan.',
        'Bugün kullandığın bir eşyayı yapan insanları bir dakika düşün.',
        'Seni bugün gülümseten bir şeyi biriyle paylaş.',
      ],
      [
        'Sana emeği geçmiş birine kısa bir mesaj yaz.',
        'Zor bir günün sana öğrettiği bir şeyi yaz.',
        'İşini görünmeden yapan birine teşekkür et.',
        'Bugün sahip olduğun bir şeyi beş yıl önce ne kadar istediğini hatırla.',
        'Yakınmak üzere olduğun bir anda önce iyi olan bir şey söyle.',
        'İyi hatırladığın bir günün fotoğrafına bak ve o günden bir güzelliği yaz.',
        'Bugün işini kolaylaştıran bir şeyi ve bunu kime borçlu olduğunu yaz.',
      ],
      [
        'Hayatında iz bırakmış birine teşekkür mektubu yaz ve gönder.',
        'Birine neden değerli olduğunu yüz yüze anlat.',
        'Günün sonunda hem zor olanı hem iyi olanı birine anlat.',
        'Sana iyilik eden birine karşılık beklemeden bir iyilik yap.',
        'Bir yakınına, ondan ne öğrendiğini anlat.',
        'Kullanmadığın iyi bir eşyanı ona ihtiyacı olan birine ver.',
      ],
    ],
  },
  {
    id: 'azim', name: 'Azim', identity: 'düştüğünde geri dönen',
    about: 'Hiç düşmemek değil, her seferinde biraz daha kolay geri dönmek.',
    missions: [
      [
        'Yarım bıraktığın bir şeye beş dakika geri dön.',
        'Aksayan bir alışkanlığının en küçük hâlini yap.',
        '“Yapamıyorum” dediğin yere “henüz” ekle.',
        'Bugün zor gelen bir işe bir deneme daha ver.',
        'Geçmişte aştığın bir zorluğu iki cümleyle yaz.',
        'Zor bir işte bugün attığın küçük bir adımı not et.',
        'Uğraştığın zor bir şeyi neden sürdürdüğünü tek cümleyle yaz.',
      ],
      [
        'Başarısız olan bir denemeyi tek bir şeyi değiştirerek tekrarla.',
        'Bırakmak istediğin anda on dakika daha devam et.',
        'Seni durduran engel için bir “eğer, o zaman” planı yaz.',
        'Bir işi en sıkıcı yerinde bırakmadan bitir.',
        'İlerlemediğini düşündüğün bir konuda bir ay önceyle bugünü karşılaştır.',
        'Takıldığın bir konuda birinden tek bir ipucu iste.',
        'Zorlandığın bir işi başarmış birinin nasıl çalıştığını öğren ve bir yöntemini dene.',
      ],
      [
        'Vazgeçtiğin önemli bir hedefe bugün ilk adımı yeniden at.',
        'Olumsuz sonuçlanan bir denemeni düşün, bir dahaki sefere neyi farklı yapacağını yaz.',
        'Yavaş ilerleyen bir iş için gelecek dört haftanın küçük adımlarını yaz.',
        'Zor bulduğun şeyi bugün her zamankinden biraz daha uzun yap.',
        'Korktuğun için bir süredir dokunmadığın bir işe 30 dakika ver.',
        'Olumsuz yanıt aldığın bir başvuru ya da öneri için kısa bir geri bildirim iste.',
      ],
    ],
  },
  {
    id: 'nezaket', name: 'İçtenlik', identity: 'insanlara sıcak yaklaşan',
    about: 'İnsanlara gerçekten ilgi göstermek ve bağ kurmayı şansa bırakmamak.',
    missions: [
      [
        'Birine adıyla seslenerek selam ver.',
        'Uzun süredir konuşmadığın birine “aklıma geldin” yaz.',
        'Birine içten ve belirli bir iltifat et.',
        'Bir kapıyı tut, bir yer ver ya da bir yük taşı.',
        'Bir sohbette karşındakinin söylediği bir ayrıntıyı hatırlayıp sor.',
        'Bugün birine “senin fikrin ne?” diye sor.',
        'Bir mesaja kısa kesmeden, özenle cevap ver.',
      ],
      [
        'Birine “bunda sana nasıl yardım edebilirim?” de.',
        'Bir yakınını sadece hâlini sormak için ara.',
        'Yeni gelen ya da yalnız duran birini sohbete kat.',
        'Birinin başarısını içtenlikle kutla.',
        'Birine zamanını ver, telefonun cebinde kalsın.',
        'Birinin sevdiği küçük bir şeyi hatırla ve ona göre bir jest yap.',
        'Sözü kesilen birine “sen ne diyordun?” diye sor.',
      ],
      [
        'Küçük bir buluşma düzenle ve daveti sen yap.',
        'Aranızın soğuduğu, yeniden konuşmak istediğin birine ilk adımı at.',
        'Zor bir dönemden geçen birinin yükünü somut olarak hafiflet.',
        'Bir yakınına, onunla yaşadığın ve hâlâ aklında olan güzel bir anıyı anlat.',
        'Güvendiğin bir yakınına “aramızda konuşmak istediğin bir şey var mı?” diye sor ve yalnızca dinle.',
        'Tanışmak istediğin biriyle kısa bir kahve planı yap.',
      ],
    ],
  },
  {
    id: 'sakinlik', name: 'Sakinlik', identity: 'tepki vermeden önce duran',
    about: 'Duyguyu bastırmadan, onunla davranışın arasına küçük bir boşluk koymak.',
    missions: [
      [
        'Bugün bir dakika, nefes verişini uzatarak nefes al.',
        'Şu an ne hissettiğine tek kelimeyle ad ver.',
        'Haberlere bakmadan önce beş dakika bekle.',
        'Omuzlarını ve çeneni gevşet, bunu üç kez tekrarla.',
        'Bir işten diğerine geçerken bir dakika hiçbir şey yapma.',
        'Kapıdan çıkmadan önce bir an dur ve yavaşça nefes ver.',
        'Bir bildirime bakmadan önce bir nefes al.',
      ],
      [
        'Gerildiğin bir anda önce bir bardak su iç, sonra konuş.',
        'Seni sıkan şeyi “değiştirebildiklerim” ve “değiştiremediklerim” diye ayır.',
        'Öfkeliyken aklından geçen mesajı yaz ama gönderme.',
        'Bir endişene 15 dakika ayır, süre dolunca kapat.',
        'On dakika sessizce yürü.',
        'Bir tartışma kızıştığında “beş dakika ara verelim” de.',
        'Bugün aceleyle yaptığın bir şeyi yarı hızda yap.',
      ],
      [
        'Seni sürekli tetikleyen bir durum için önceden sakin bir cümle hazırla ve kullan.',
        'Bir işini güvendiğin birine göster, eleştirisini savunmaya geçmeden dinle ve teşekkür et.',
        'Akşamın son bir saatini ekransız geçir.',
        'Belirsiz bir konuda bugün cevap aramadan durmayı dene.',
        'Daha önce seni öfkelendiren bir konuyu, yanında güvende hissettiğin biriyle bugün sakince konuş.',
        'Yarım saat boyunca hiçbir ekran, ses ya da iş olmadan otur ya da yürü.',
      ],
    ],
  },
  {
    id: 'sorumluluk', name: 'Sorumluluk', identity: 'sözünü tutan',
    about: 'Payına düşeni sahiplenmek ve elindeki kısımdan başlamak.',
    missions: [
      [
        'Bugün verdiğin küçük bir sözü vaktinde tut.',
        'Kimsenin sahiplenmediği küçük bir işi yap.',
        'Bir randevuna beş dakika erken git.',
        'Cevap bekleyen birine net bir cevap ver.',
        'Kullandığın bir yeri bulduğundan daha düzenli bırak.',
        'Bugün yapacağın bir işin ne zaman biteceğini, bekleyen kişiye baştan söyle.',
        'Ödünç aldığın bir şeyi geri ver ya da ne zaman vereceğini söyle.',
      ],
      [
        'Yakındığın bir konuda senin elinde olan tek şeyi yap.',
        'Ertelediğin bir ödemeyi, belgeyi ya da randevuyu hallet.',
        'Bir aksaklıkta “benim payım neydi?” diye sor ve yaz.',
        'Yetişmeyecek bir işi önceden haber ver.',
        'Haftanın üç önemli işini belirle ve takvime koy.',
        'Bir işi bitirince, sorulmasını beklemeden haber ver.',
        'Ortak bir konuda “kim yapacak?” sorusunu sen netleştir.',
      ],
      [
        'Uzun süredir kaçtığın bir sorunun ilk adımını at.',
        'Bir hatanın sonucunu üstlen ve düzeltmek için harekete geç.',
        'Sağlığınla ilgili ertelediğin bir randevuyu al.',
        'Paranın bu ay nereye gittiğine baştan sona bak.',
        'Gerçekten payın olduğunu düşündüğün bir konuda bunu ilgili kişiye söyle.',
        'Artık tutamayacağın bir sözü ilgili kişiye dürüstçe söyle.',
      ],
    ],
  },
]

export const traitOf = (id: string) => traits.find((t) => t.id === id)

export const levels = { 1: 'Kolay', 2: 'Orta', 3: 'Cesur' } as const

/** A trait chapter is complete after this many missions, however long they take. */
export const CHAPTER = 10
