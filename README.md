# Fred Party

Fred Games imzalı, aynı ekranda 1 ile 4 kişinin oynadığı 26 oyunluk bir parti koleksiyonu. Oyun kolu, klavye, telefon ya da hepsi karışık oynanır. Kurulum ve hesap gerekmez. İnternet yalnızca telefonu kol yapmak için gerekir. Bütün görseller, müzikler ve efektler kodla üretilir; yalnızca kısa anonslar kayıttır.

## Nasıl Açılır

**İnternetten:** [dgdfurkan.github.io/FredGames](https://dgdfurkan.github.io/FredGames/) adresini Chrome ya da Edge'de aç. Kurulum gerekmez.

**Windows:** `index.html` dosyasına çift tıkla. Chrome ya da Edge önerilir.

**Mac:** `Oyunu Başlat.command` dosyasına çift tıkla, oyun Chrome'da açılır. "Güvenlik nedeniyle açılamadı" uyarısı çıkarsa dosyaya sağ tıklayıp **Aç** de.

**Yerel sunucuyla (önerilen):** klasörde terminal açıp şunu çalıştır, sonra tarayıcıda `http://localhost:8642` adresine git.

```
python3 dev/serve.py
```

Bu sunucu dosyaları önbelleğe almadan verir, güncellemeden sonra her zaman son sürüm açılır. Windows'ta `python3` yerine `python` yazman gerekebilir.

Açılış ekranında bir tuşa basınca oyun başlar. Tam ekran için **F11** ya da Ayarlar'daki **Tam Ekran** satırı.

## Oyuncular

Oyuncular ekranında kolda **A**'ya, klavyede kendi düzeninin A tuşuna basan oyuna katılır. Herkes kendi kartında karakter, şapka, renk, isim ve grup (Kız / Erkek) seçer.

- **İsim:** kolla ekran klavyesinden, klavyeyle doğrudan yazılır.
- **Kayıtlı oyuncular:** yazılan her isim karakteri, rengi ve grubuyla birlikte kaydedilir, en çok 12 kişi. Yeni bağlanan bir kol ya da telefon "Oyuncu 2" diye başlasa bile kartın **Oyuncu** satırında sağa sola basınca kayıtlı oyuncular sırayla gelir. Başka bir kartta kullanılan isim atlanır. Son oynayan ekip listenin başındadır. Her cihaz kendi son oyuncusunu da hatırlar, aynı kolla katılan kişi adını yeniden yazmaz.
- **Yer değiştirme:** kartın **Sıra** satırında sağa sola basarak başka bir oyuncuyla yer değiştirirsin.
- **Vazgeçme:** Hazır olduktan sonra **B** ile geri dönersin. **B**'yi basılı tutarsan oyundan ayrılırsın.
- **Kol koparsa:** oyun duraklar. Kol yeniden bağlanınca aynı oyuncuya kendiliğinden döner, oyun kaldığı yerden devam eder.

Her oyundan önce o oyunun tanıtım ekranı çıkar. Her oyuncunun kendi sütununda kendi tuşları yazar: klavyedekine klavye tuşları, koldakine kol düğmeleri. Oyun süresi de burada sağ ve sol ile seçilir (**Kısa / Normal / Uzun**). Herkes A'ya basınca oyun başlar.

## Tuşlar

| Düzen | Hareket | A | B | X | Y | L / R |
|---|---|---|---|---|---|---|
| WASD | W A S D | Boşluk | E | Q | R | Z / X |
| Oklar | Ok tuşları | Enter | Sağ Shift | Sağ Ctrl | / | , / . |
| IJKL | I J K L | H | U | Y | O | N / M |
| Numpad | Num 8 4 5 6 | Num 0 | Num , | Num 7 | Num 9 | Num 1 / Num 3 |
| Oyun kolu | Sol çubuk, D-Pad | A | B | X | Y | LB / RB |

- Tek klavyede iki kişi rahat oynar: biri WASD, biri Oklar. Kol sayısı yetmiyorsa aşağıdaki iki yol var.
- Xbox, PlayStation ve Switch Pro kolları kendiliğinden tanınır. Ekranda o kolun kendi düğme adları görünür.
- Bluetooth kolu önce bilgisayarla eşleştir, sonra oyundayken herhangi bir tuşuna bas.
- **Esc** ya da kolda **Start / Menu** oyunu duraklatır. Duraklatma ekranında herkesin tuşları yazar.

## Modlar

- **Herkes Kendine:** herkes kendi puanı için oynar.
- **Çiftler:** ikiye iki. Çiftleri siz eşleştirirsiniz.
- **Kızlar ve Erkekler:** oyuncu kartındaki gruba göre takım kurulur.

Her oyunun sonunda kürsü ve turnuva tablosu çıkar. Puanlar tarayıcıda saklanır, **Turnuva Tablosu** ekranındaki **Tabloyu Sıfırla** ile sıfırlanır.

## Oyunlar

Oyun ekranında iki sekme var, **LB / RB** ile (klavyede L ve R tuşları) geçilir.

### Say, Gör, Bas

Kuralı on saniyede anlaşılan, iki kişinin karşılıklı oynaması için yapılmış 12 oyun. Hepsi 3 ve 4 kişiyle, çiftler ve gruplar halinde de oynanır. Tur tur ilerler, her tur biraz daha hızlı ve zordur, son turda puanlar iki katıdır. Turu kaybedenin kolu ya da telefonu titrer.

| Oyun | Tür | Kişi | Kısaca |
|---|---|---|---|
| Çiftlik Sayımı | Sayma | 1-4 | Hayvanlar çitin üstünden atlayıp geçer. Hangisinin sorulacağı ileride en sona kalır: kaç koyun, kaç tavuk, kaç şapkalı? |
| Göl Nöbeti | Say ve Bas | 1-4 | Ördekler çıkar, dalar. Gölde tam istenen sayı kadar ördek olduğu an ilk basan alır. Kurbağalar sayılmaz. |
| Küp Kulesi | 3 Boyutlu | 1-4 | Dönen küp kulesinde kaç küp var? İleride yalnızca bir renk sorulur. |
| Görünce Bas | Refleks | 1-4 | Kartlar hızla açılır, kural her tur değişir: tavuk görünce, zarlar yedi edince, ikisi aynıysa, yazı kendi rengindeyse bas. |
| Farklı Olan Kim | Dikkat | 1-4 | Kalabalığın içinde biri farklı: şapkası, rengi, bakışı ya da yüzü. Üstüne ilk giden alır. |
| Bardak Altı | Takip | 1-4 | Topun girdiği bardağı gözünle izle, karışma bitince göster. Bardak sayısı 3'ten 5'e çıkar. |
| Kim Kayboldu | Hafıza | 1-4 | Sahneyi ezberle. Perde kapanıp açılınca biri eksik, kim olduğunu bul. |
| Gölge Avı | Tahmin | 1-4 | Dönen, küçülen ya da bir an görünen gölge kime ait? |
| Pasta Düellosu | Refleks | 2-4 | Guguklu saatten kuş çıkınca ilk basan pastayı rakibin yüzüne atar. Yemlere aldanıp erken basan kendi pastasını yer. |
| Tüneldeki Tren | Tahmin | 1-4 | Tren tünelde görünmez. Burnu bayrağın altına geldi dediğin an bas, en yakın kazanır. |
| Bomba Kimde | Gerilim | 2-4 | Bomba sendeyse okları sırayla basıp başkasına at. Kimdeyse onun kolu kalp gibi atar. |
| Halat Çekme | Kapışma | 2-4 | İşaret yeşile girince asıl, rakibini çamura çek. Üç ve dört kişi tek başına da çeker. |

### Büyük Oyunlar

| Oyun | Tür | Kişi | Kısaca |
|---|---|---|---|
| Kanat Çırp | Refleks | 1-4 | Sütunların arasından geç, altın topla, seriyi bozma. Herkes aynı hizada uçar, kimse kimseyi düşürmez, altınlar herkese ayrı. Oyun ekranında Ekran: Bölünmüş (herkese ayrı ekran, diğerleri hayalet) ya da Ortak seçilir. |
| Sumo Arenası | Kapışma | 2-4 | Halatın dışına basan elenir, halka daralır. Elenen kenardan tuz atarak oyuna karışır. |
| Işık Motoru | Strateji | 2-4 | Arkanda ışık duvarı bırakırsın. Rakibin önünü kes, onu köşeye sıkıştır. Turbo ve zıplama var. |
| Bomba Labirenti | Kapışma | 2-4 | Bomba bırak, sandıkları patlat, güçlendirme topla. Bir süre sonra duvarlar içeri kapanır. |
| Dört Kale | Spor | 2-4 | Takım modunda ikiye iki futbol. Herkes kendine modunda herkesin kendi kalesi ve canı var. |
| Mini Ralli | Yarış | 1-4 | Farklı pistlerde kart yarışı. Kayarak viraja gir, hız oklarından geç, rakibini çimlere it. |
| Lav Kulesi | Platform | 1-4 | Yükselen lavdan kaçarak tırman. Rakibin kafasına bas, yumrukla aşağı it. |
| Beyin Fırtınası | Zeka | 1-4 | Hesap, renk tuzağı, sayma, sayı dizisi, hafıza ve genel kültür. Hızlı cevap daha çok puan. |
| Ritim Ustası | Müzik | 1-4 | Ok çizgiye değdiği an aynı yöne bas. Seri büyüdükçe çarpan artar. |
| Mutfak Kaosu | Ortak | 1-4 | Kendi lokantanızı açın: mutfakta pişirin, salonda servis yapın, masaları temiz tutun, kazandıkça dükkanı büyütün. Aşağıda ayrıntılı anlatılıyor. |
| Yapboz Yarışı | Bulmaca | 1-4 | Fırça darbeli tabloları gerçek yapboz parçalarıyla tamamla. Parçayı al, yerine götür, bırak. Her tabloda parça sayısı artar. Çiftler aynı tabloyu iki imleçle birlikte çözer. |
| Hazine Adası | Macera | 1-4 | Bölünmüş ekranda ortak macera: maden, mağara, batık gemi, köy. Aşağıda ayrıntılı anlatılıyor. |
| Blok Dünya 3D | 3D Macera | 1-4 | Blok dünyasında kaz, kendi renginde blok koy, kule yapıp gökteki altın kristallere ulaş. |
| Altın Koltuk | Bilgi Yarışması | 1-4 | Biri sunar, biri altın koltuğa oturur, diğerleri salondan izler. Her doğru cevap parayı büyütür, son soru bir milyonluk. Aşağıda ayrıntılı anlatılıyor. |

Menüdeki **Rastgele** kartı oyunu sizin yerinize seçer.

### Mutfak Kaosu

Oyun başlamadan önce **Oyun** satırından seçim yapılır:

- **Hikaye:** ilk açılışta 26 saniyelik bir fragman oynar (A ile geçilir). Sonra dükkana bir isim verirsiniz, kırmızı kurdele kesilir, dükkan açılır. Oyun gün gün ilerler ve her gün sonunda kaydedilir. Sekiz bölüm var, 100. güne kadar yaklaşık 10-12 saat sürer, sonrasında da devam eder. Başlık ekranında **Devam Et** kaldığınız günden sürer, **Yeni Dükkan Aç** kaydı siler ve önce onay ister, **Fragman** fragmanı yeniden oynatır.
- **Kısa, Normal, Uzun:** 2, 4 ya da 7 günlük tek oturum. Kayıt tutmaz.

Dükkan ilk gün 11.00'de açılır, 23.00'te kapanır. Açılış ve kapanış saati gün arasında telefondaki **Dükkan** uygulamasından değiştirilir: erken açmak ve geç kapamak daha çok müşteri getirir, fatura ve mesai de artar. Son müşteri kapanıştan 45 dakika önce alınır. Akşam olunca dışarısı kararır ama salon, mutfak ve bahçe lambalarıyla aydınlanır; kapının yanındaki tabela AÇIK ya da KAPALI yazar.

**Mola ve Radyo**

- Çalıştıkça enerji düşer, adının altında küçük bir çubuk görünür. Enerji azalınca yürüme ve iş yavaşlar.
- Mutfağın sol duvarındaki yeşil kapıdan **Arka Avlu**'ya çıkılır. Avlu mutfağın hemen solundaki dar, uzun bir şerittir ve zemin katla birlikte hep ekrandadır, ayrı bir bölme açmaz. Bankta oturunca ya da kül tablasının yanında durunca mola başlar: karakter sigarasını yakar, enerji dolar, "Oh be, rahatladım" gibi bir şey söyler. Hareket edince mola biter.
- İşe alınan aşçı ve garsonlar da sırayla molaya çıkar.
- Salondaki radyoya **A** ile basınca istasyon değişir; Dükkan uygulamasından da seçilir. İstasyonlar: Fred FM (oyunun kendi müziği, internet gerekmez), Power Türk, Power Türk Taptaze, Power Türk Akustik, Power Türk Slow, Süper FM, Joy Türk, Metro FM ve Virgin Radio. Bunlar radyoların gerçek canlı yayınıdır; hangi şarkının çalacağını radyo belirler, belirli bir şarkı seçilemez.
- İnternet yoksa ya da yayına ulaşılamazsa radyo kendiliğinden Fred FM'e geçer, oyun sessiz kalmaz.

**Görev Dağılımı**

Oyun başlarken, kayıtlı hikayeye devam ederken de, herkes kendi kartında rolünü seçer: sağ ve sol ile **Aşçı** ya da **Garson**, **A** ile hazır, **B** ile vazgeç. Herkes hazır olunca gün başlar. Roller her sabah aynı kalır, rastgele değişmez. Gün içinde dolaptan rol değiştirilebilir ama ertesi sabah herkes seçtiği role döner. Seçimler bir sonraki oyuna da hatırlanır.

**Müşteri Yoğunluğu**

İlk gün dükkan sakindir: iki kişi ve dört masayla bütün gün yaklaşık 7 grup gelir. Günler geçtikçe ve geliştirme aldıkça müşteri artar. Masa, oyuncu ve personel sayısı da hızı belirler: örneğin 20. günde 4 kişi, 8 masa ve iki çalışanla günde 30 civarı grup gelir.

**Mutfakta**

- İlk açılışta mutfak turu her istasyonu tek tek gösterir.
- **Tarif defteri:** **Y** basılı tutulunca sol alt köşede bir tablet açılır. Bekleyen siparişlerin tarifleri en başta gelir ve sarı sekmeyle işaretlenir. Tablet açıkken sağ ve sol ile tarifler arasında geçilir, sayfa kendiliğinden değişmez. **L1 / R1** ile de açılır ve sayfa çevrilir; bu şekilde açılan tablet **Y**'ye basılana kadar açık kalır. Fişler üst barda kalır, tablet onları kapatmaz.
- **Yeni sipariş:** ekranın ortasında büyük bir pencere çıkmaz. Üst bardaki yeni fiş birkaç saniye parlar, altında "Yeni · Masa 3" gibi küçük bir etiket belirir.
- **Sipariş Bilgisayarı** da sol altta dar bir ekran olarak açılır. Sağ ve sol ile tedarikçi, yukarı ve aşağı ile ürün seçilir. Menüdeki ürünler üstte gelir; menüde olmayan ürün soluk görünür ve sipariş edilemez.
- **Servis Tezgahı:** başta 3 tabak yeri vardır. Gün arası telefonundaki **Geliştir** uygulamasından dört kademede 7 yere çıkar.
- Üzerine gelinen istasyonun adı oyuncu adının üstünde görünür, adın altında kalmaz.
- Menüde 18 yemek ve 9 içecek var: burgerler, çorbalar, salata, patates, dürümler, lahmacun, kaşarlı lahmacun, pideler, balık; ayran, çay, limonata, kola, gazoz, su, maden suyu, acılı ve acısız şalgam. Yeni yemekler günler ilerledikçe açılır.
- Her malzemeyi kendi tedarikçisi getirir: sebze Bayrampaşa Hali'nden, et Namet'ten, tavuk Gedik Piliç'ten, ekmek ve lavaş Uno'dan, pide hamuru fırından, balık balıkçıdan, kaşar ve içecek Metro Toptan'dan. Sipariş, mutfaktaki Sipariş Bilgisayarından ya da gün arasında telefondaki Tedarik uygulamasından verilir.

**Salonda**

- Garson, gruba uyan boş ve temiz bir masa yoksa grubu almaz. Yanlışlıkla alınan grup **Y** ile sıraya geri gönderilir.
- Kalkan müşterinin masası lekeli kalır. Garson dolaptan temizlik setini alır, **A** ile sprey sıkar, **B** basılı tutup siler. Spreysiz silinen masa yapış yapış kalır, kirli bezle silinen masa kokar ve oturan müşteri tepki verir. Bez dolapta **B** basılı tutularak durulanır.

**Gün Arası Telefonu**

Gün bitince ekrana bir telefon gelir. Uygulamaları:

- **Rapor:** günün cirosu, kira, fatura, maaş ve robot giderleriyle fiş, son günlerin grafiği.
- **Geliştir:** her geliştirme 1 ile 20 kademe arasıdır. Hiçbiri gün beklemez, parası olan alır; yalnızca mantıklı sıra vardır (bahçe masası için bahçe, teras için 1. kat, kendi kuryelerin için telefon hattı). Ocak, fritöz, taş fırın, bulaşık makinesi, tabak takımı, içecek dolabı, masalar, bahçe, 1. kat ve teras burada.
- **Aletler yavaş başlar:** ilk ocakta köfte 10 saniyede pişer, fritözde patates 8 saniyede kızarır, doğrama 2,6 saniye sürer. Her ocak kademesi pişirmeyi %6 hızlandırır: 10. kademede köfte 6,3, 20. kademede 4,6 saniyede pişer.
- **Bahçe ve katlar:** bahçe 55.000 ₺, 1. kat 90.000 ₺, teras 160.000 ₺. Bahçe 10. gün civarında alınabilir.
- **Menü:** hikayede yemekler ilk dokuz günde menüye girer (1. gün hamburger, salata, patates; 9. gün levrek). Taş fırın, içecek dolabı ya da çay ocağı alındığı gün onların yemek ve içecekleri hemen menüye girer.
- **Robotlar:** robot garson, temizlik, bulaşık ve doğrama robotu pahalıdır ve seviye atlar. **Filo** geliştirmeleriyle aynı robottan birkaç tane daha alınır.
- **Kendi Kuryelerin:** telefon hattı açıldıktan sonra kendi motokuryeleriniz telefon siparişlerini eve götürür. Teslimat ücreti size kalır. Kurye sayısı ve Elektrikli Motor kademesi geliştirilir.
- **Dükkan:** açılış ve kapanış saati, radyo istasyonu.
- **Kariyer:** iş ilanı verilir, başvuranlarla görüşülür, maaş pazarlığı yapılır.
- **Personel:** maaş artırılır ya da kısılır, çalışacağı alan seçilir. Disiplini ya da morali düşük çalışan arada telefonda oyalanır, yanına gidip **A** ile uyarılır.
- **Paket Servis:** Yemeksepeti, Getir Yemek, Uber Eats ve Migros Yemek ile anlaşma, telefon hattı. Paketler numaralı fişle gelir, paket tezgahında hazırlanır, rafa konur, kuryeler raftan alır. Robotlar paketlere dokunmaz.
- **Dekor ve Kıyafet:** zemin, duvar, masa ve pano; herkesin önlüğü, yeleği, şapkası ve deseni.
- **Yerleşim:** salonda, bahçede ve katlarda masalar taşınır, iki ya da dört kişilik yapılır. **Mutfak** sekmesinde ocak, fritöz, tahta, evye ve kasaların yeri değiştirilir; parça yalnızca aynı türden bir yerle yer değiştirir, **X** mutfağı ilk hâline döndürür.

**Bahçe ve Katlar**

Bahçe ve katlar açıldıkça ayrı birer alan olur. Hepsi aynı anda küçük küçük gösterilmez. Herkes zemin kattaysa ekranda tek görüntü var: solda avlu, ortada mutfak, sağda salon. Bir garson bahçeye ya da üst kata geçince mutfak olduğu yerde kalır, ekranın sağ tarafı garsonun girdiği yeri gösterir; merdivenden inince ya da bahçeden dönünce salon geri gelir. İki garson farklı yerlerdeyse sağ taraf ikiye bölünür. Mutfakta kimse yoksa ekran eşit bölünür. Bahçeye salondaki cam kapıdan, üst katlara merdivenden geçilir; kapıdan geçince yeni alan kısa bir karartmadan açılır ve adı belirir.

Ses seviyeleri **Ayarlar** ekranında ve oyun sırasında duraklatma menüsünde ayrı ayrı ayarlanır: müzik ve radyo, efektler, ortam ve pişirme sesleri, anons sesi. **Anons İçeriği** satırı anonsları kapatır, yalnızca olaylara indirir ya da sipariş içeriğini de okutur.

### Altın Koltuk

Sahnesi, ışıkları ve seyircisiyle bir televizyon yarışması. 301 soruluk bankası var, sorulan soru uzun süre tekrar gelmez.

**Roller.** Oyun rol seçimiyle başlar, sağ ve solla rol değiştirilir:

- **Sunucu:** soruyu yüksek sesle okur, şıkları tek tek açar, cevabı istediği anda açıklar. "Emin misin?" diye sıkıştırabilir, alkış ve davul çaldırabilir. Oyun soruları seslendirmez, okumak sunucunun işidir.
- **Yarışmacı:** şıkkı seçer, "Son kararın mı?" sorusunu onaylar. İstediği an çekilip o anki parayı alabilir.
- **Seyirci:** locada oturur, her soruda gizlice tahmin eder, alkışlar. Seyirci jokerinde oyu sayılır.

Açılışta kısa bir karşılama duyulur. Sunucu erkekse erkek, kadınsa kadın sesiyle söylenir. **Anons Sesi** ve **Anons İçeriği** ayarları bunu da kısar ya da kapatır. Sunucu yoksa yarışmayı Penguen Bey yürütür, sorular yazıyla kendiliğinden açılır.

**Para, Süre ve Jokerler.** Kısa 8, Normal 12, Uzun 15 soru sürer. İlk baraja kadar her soruya 20, ikinci baraja kadar 45 saniye verilir, ondan sonra süre sınırı kalkar. Barajı geçen yanlış yapsa da barajdaki parayı alır. Yarı Yarıya, Seyirci ve Telefon jokerleri baştan açıktır; ilk barajdan sonra Çift Cevap, ikinciden sonra Soru Değiştir gelir. Süre biterken bir şık işaretliyse o şık son karar sayılır.

**Yarışma** satırı kimin oturacağını seçer: **Herkes Sırayla** (herkes koltuğa oturur, en çok parayı alan kazanır) ya da **Tek Yarışmacı** (bir kişi yarışır, diğerleri sunar ve izler).

Telefonla oynayanlarda çubuk ve düğmelerin yerine role göre bir soru kartı açılır. Sunucu soruyu ve şıkları kendi telefonundan okur, son karardan sonra doğru cevabı yeşil çerçeveyle yalnızca o görür. Yarışmacı cevaba ve jokerlere telefonundan dokunur.

### Hazine Adası

Kaptan Rıza hazinesini adaya gömmüş, yerini gösteren haritayı da dört parçaya bölüp saklamış. Parçaları toplayın, haritada beliren çarpıyı kazın, sandığı köy meydanındaki ateşin yanına taşıyın. Kısa oyunda iki parça aranır.

- **Köy Meydanı:** Nuri Usta'nın dükkânı, posta kutusu, ilan tahtası. Ateşin yanında canın yavaş yavaş dolar.
- **Maden:** dağın eteğinde. Her katta bir kayanın altında aşağı inen merdiven saklı. Asansör ilk katta ve her beş katta bir durur. En dipte Kral Balçık var, o yenilmeden sandık açılmaz.
- **Ballıca Mağarası:** doğudaki tepenin altında, zifiri karanlık. Kapalı odanın parmaklığı iki taş plakaya bağlı. İki kişi aynı anda basar ya da biri iri taşı plakanın üstüne iter.
- **Batık Gemi:** iskelenin ucundan dalınır. Hava sınırlı. Biri iskeledeki pompada A'yı basılı tutarsa aşağıdakilerin havası dolar.
- **Yaşlı Çınar:** ormanda birkaç kazı izi var, hepsi doğru değil. Doğru yeri madendeki bir not söylüyor.

Kaya kır, balık tut, mantar ve böğürtlen topla, bostana tohum ek. Topladıklarını Nuri Usta'ya sat, daha iyi kazma, oksijen tüpü, fener, çizme ve kılıç al. Balıkları Balıkçı Hasan daha iyi fiyata alır. Takıldığınızda deniz fenerindeki Melek'e uğrayın. Gün ilerledikçe posta kutusuna yeni mektuplar gelir, gece olunca ormandan balçıklar çıkar.

Ekranın sol üstündeki **Hedef** kartı sıradaki adımı yazar, hedef ekran dışındaysa kenardaki ok yönü ve mesafeyi gösterir. Köylülerle ilk karşılaşmada uzun konuşursunuz. Sonrasında yalnızca kısa bir cümle söylerler, yeni bir şey anlatacakları varsa başlarında sarı ünlem çıkar. İlan tahtasında her sabah üç sipariş asılır: istenen eşyayı getirene altın, bazen de hediye eşya verilir.

Yardımlaşma için eşyalar:

- **İz İksiri:** ayak izi yalnızca bu iksiri içen oyuncudan çıkar. Bir dakika boyunca arkanda yerde parlayan izler bırakırsın, arkadaşlarının ekranında haber çıkar ve izler haritada görünür. Karanlıkta da seçilir.
- **Meşale:** yere dikilir, orayı herkes için aydınlatır.
- **İşaret Fişeği:** herkes 45 saniye boyunca nerede olduğunu görür. Başka bölgedeysen ekranlarında yazar.
- **Can İksiri, Işık İksiri, Dönüş Tüyü:** canını doldurur, etrafı aydınlatır, seni köye götürür.

Canı biten oyuncu bayılır. Bir arkadaşı yanına gelip A'yı basılı tutarsa kalkar. Kimse gelmezse köyde uyanır, çantasındakilerin bir kısmını kaybeder. Hazine sandığı ağırdır: tek kişi zor sürükler, iki kişi tutunca hızlı gider.

| Tuş | Görevi |
|---|---|
| Hareket | Yürü |
| A | Konuş, kaz, kır, vur, aç, balık tut |
| B (basılı) | Koş |
| X | Seçili eşyayı kullan |
| Y | Kısa bas: eşya değiştir. Basılı tut: büyük harita |

### Tuşları Değiştirmek

**Ayarlar › Klavye Tuşları** ekranında dört klavye düzeninin her tuşu değiştirilebilir.

- Değiştirmek istediğin tuşun kutusuna gel, A'ya bas, sonra yeni tuşa bas.
- Yeni tuş başka bir yerde kullanılıyorsa iki tuş yer değiştirir. Hiçbir tuş iki işe birden bağlanmaz.
- **Esc** vazgeçer. **Backspace** isteğe bağlı tuşu (X, Y, L, R) boşaltır.
- Esc, Tab, F tuşları ve Windows tuşu atanamaz.
- Kullanmadığın düzeni **Bu Düzeni Kapat** ile kapatırsın. Kapalı düzenin tuşları oyunu etkilemez.
- Ayarlar kaydedilir, oyunu kapatıp açınca aynı kalır.

Hazır düzenler:

| Düzen | Ne İşe Yarar |
|---|---|
| Standart | WASD, Oklar, IJKL ve Numpad. |
| Tek Klavyede İki Kişi | Soldaki oyuncu WASD ve Boşluk, sağdaki oyuncu Oklar ve yanındaki tuşlar. İki kişinin elleri birbirine değmez. |
| Geniş Aralık | Üç kişi: WASD, Numpad ve Oklar, aralarında boşluk kalır. |

Menüde ok tuşları, Enter ve Backspace her zaman çalışır, bu tuşlar başka bir düzene verilmiş olsa bile.

### Telefonu Kol Yapmak

Kol yetmiyorsa telefon da kol olur. Uygulama kurmak gerekmez, iPhone ve Android'in tarayıcısı yeterli.

1. Oyunda **Ayarlar › Telefonu Kol Yap**'ı aç ya da Oyuncular ekranında **Telefonla Katıl**'a bas.
2. Telefonun kamerasıyla ekrandaki QR kodu okut. Ya da telefonda `dgdfurkan.github.io/FredGames/pad.html` adresini aç ve ekrandaki 6 harfli kodu yaz. Bu sayfadaki **Kamerayla QR Kodu Okut** düğmesi de QR'ı okur; telefon eski bir oyunu arıyorsa yeni kodu böyle hızlıca verirsin.
3. Solda başparmağınla sürüklediğin bir çubuk, sağda A B X Y düğmeleri var. Oyuncular ekranında A'ya basınca oyuna katılırsın.

- Telefon ekranında oyuncunun karakteri, adı ve o an ne yapması gerektiği yazar. Sağ üstte gecikme milisaniye olarak görünür.
- Telefon gerçek kol gibi titrer: düğmeye basınca, çubuk kenara dayanınca ve oyunda bir şey çarpınca. Turu ya da oyunu kaybeden kişinin telefonu uzun ve güçlü titrer, ekranı kırmızı yanar.
- Üstteki titreşim simgesi titreşimi açıp kapatır ve denetir. Telefon Oyuncular ekranında ilk kez bağlanınca bir kez deneme titreşimi yapıp hissedip hissetmediğini sorar.
- **Android'de titreşim yoksa:** telefonu sessizden çıkar. Chrome, telefon sessizdeyken sayfaların titreşimini hiç çalıştırmaz; Titreşim modu ya da sesli mod olur. Titreşim gücü telefonun ayarlarında kapalı olmamalı.
- **iPhone titremez:** Safari sayfalara titreşim izni vermiyor. Onun yerine kaybedince ekran kırmızı yanar, sallanır ve telefon hoparlörden vızıldar. Telefonun sesi açık olmalı.
- Üstteki **Yatay / Dikey** düğmesi kolun düzenini seçer. Seçilen düzen oynarken telefon dönse de değişmez. Varsayılan yataydır.
- Android'de kol ilk dokunuşta tam ekrana geçer ve seçilen düzende kilitlenir. Tam ekrandan çıkarsan üstteki simgeyle geri dönebilirsin.
- iPhone'da Safari sayfaları tam ekran açamaz. Tam ekran için Safari'de **Paylaş › Ana Ekrana Ekle**'ye dokun ve kolu ana ekrandaki **Fred Kol** simgesinden aç. İlk açılışta kodu bir kez yazman gerekir.
- Bilgisayar ve telefonlar internete bağlı olmalı. Eşleşme internet üzerinden yapılır, tuşlar ise telefondan bilgisayara doğrudan gider. Bu yüzden telefonlar ve bilgisayar aynı Wi-Fi'de olmalı.
- Telefon ekranı kapanırsa ya da başka uygulamaya geçersen oyun duraklar. Kol sayfasına dönünce aynı oyuncuya kendiliğinden bağlanır.
- Oyun sayfası yenilense de telefonlar birkaç saniyede kendiliğinden geri bağlanır. Kod oyunu kapatıp açınca değişmez. **Yeni Kod** ile değiştirebilirsin.
- Telefonu kendini Xbox kolu gibi tanıtan bir uygulamayla da bağlayabilirsin. Windows onu gerçek kol sanar, oyun da öyle görür.

### Blok Dünya 3D'de Klavye

Sağ ve sol tuşları döndürür, ileri ve geri yürütür. **B**'yi basılı tutup ileri ya da geri basınca yukarı ya da aşağı bakarsın, **B**'ye kısa basınca blok koyarsın. Tek bloklu basamaklara kendiliğinden çıkarsın. Aşağı bakıp blok koyunca bir blok yükselirsin, kule böyle yapılır. Kolda sağ çubukla bakılır. Telefonda klavyedeki gibi B basılı tutularak bakılır, Y ile zıplanır.

## Sorun Giderme

- **Ses gelmiyor:** tarayıcılar sesi ilk tuştan sonra açar. Bir tuşa bas. Müzik ve efekt sesi Ayarlar'dan ayrı ayrı ayarlanır.
- **Kol algılanmıyor:** kolda bir tuşa bas, tarayıcı kolu ancak ilk tuşla tanır. Sonra **Ayarlar › Kol Testi**'ni ya da Oyuncular ekranının altındaki **Kol Testi** düğmesini aç: tarayıcının gördüğü kollar dört yuvada, tuşları canlı yanarak görünür. Kol orada yoksa Windows onu görmüyor demektir: **Win + R**, `joy.cpl` ile açılan Oyun Denetleyicileri listesine bak. Tarayıcı aynı anda en çok 4 kol gösterir. Kollar, telefonlar ve klavye aynı anda kullanılabilir.
- **Kol görünüyor ama tuşları çalışmıyor:** Kol Testi'nde her kartın altında kolun ham tuş numaraları ve eksenleri var, sağ altta da "Veri geliyor" ya da "Tuşa bas: veri bekleniyor" yazar.
  - Numaralar yanıyor ama A, B ve yönler yanlış yerde yanıyorsa kartta **Tuşları Tanıt**'a bas: A, B, X, Y, dört yön, LB, RB ve Menü sırayla sorulur. Kolda olmayan isteğe bağlı tuş B ile atlanır. Oyun bu kolu artık bu eşlemeyle okur, eşleme kaydedilir. **Sil** ile standart okumaya dönülür.
  - Hiçbir numara yanmıyor ve "veri bekleniyor" yazıyorsa veri Windows'tan gelmiyor. **Win + R**, `joy.cpl` yaz, kolun **Özellikler**'inde tuşlara bas. Orada da yanmıyorsa sürücü bozuk: aşağıdaki SCP maddesine bak.
  - Kol Testi'nde kolun tuşları menüde gezinmez, A'ya basan ekrandan atılmaz. Koldan çıkmak için B'yi basılı tut.
- **PS3 kolu SCP Toolkit ile bağlıyken Xbox kolu bağlanmıyor:** SCP Toolkit, PS3 kolunu Bluetooth ile bağlarken bilgisayarın Bluetooth'unu kendine alır ve başka Bluetooth kolu kabul etmez. Xbox kolunu USB kablosuyla tak ya da SCP Toolkit yerine [DsHidMini](https://github.com/nefarius/DsHidMini) ve [BthPS3](https://github.com/nefarius/BthPS3) kur: bunlar Bluetooth'u diğer cihazlarla paylaşır. PS3 kolu oyunda Xbox kolu olarak görünür, bu normal. Kablolu Xbox kolu da artık görünmüyorsa SCP'nin sürücü kurulum ekranında Xbox kolu seçilmiş olabilir; o zaman Windows kolu kol olarak tanımaz. **Aygıt Yöneticisi**'nde kolu bul, **Cihazı kaldır** de, "sürücüyü sil" kutusunu işaretle, kolu çıkarıp yeniden tak. Windows kendi Xbox sürücüsünü yeniden kurar.
- **Telefon bağlanmıyor:** telefonun mobil veride değil, bilgisayarla aynı Wi-Fi'de olduğuna bak. Misafir ağları ve bazı şirket ağları cihazların birbirini görmesini engeller, öyle bir ağda telefon bağlanmaz. Telefon ekranında **Bağlantı koptu** yazıyorsa kendisi yeniden dener.
- **İki kişi aynı tuşa basıyor:** Ayarlar › Klavye Tuşları'ndan **Tek Klavyede İki Kişi** düzenini seç.
- **Güncellemeden sonra eski sürüm açılıyor:** `python3 dev/serve.py` ile aç ya da tarayıcıda Ctrl+F5 yap.
- **Blok Dünya 3D açılmıyor:** WebGL gerekir. Chrome ya da Edge'in güncel sürümünü kullan.
- **Ekranın kenarlarında boşluk var:** oyun 16:9 çizilir. Tam ekran aç.

## Geliştirici Notları

- Saf HTML, CSS ve JavaScript. Derleme adımı ve bağımlılık yok.
- `js/core`: giriş, ses, efekt, karakterler, çizimler, oyun yürütücü. `js/games`: her oyun ayrı dosya (Hazine Adası üç dosya: dünya, oyun, çizim). `js/games/quick`: Say, Gör, Bas oyunları; ortak tur, puan ve oyuncu bandı `q-base.js` içinde, yeni oyun `Q.Game` sınıfından türetilir. `js/games/show`: Altın Koltuk; sorular `s-bank.js`, sesler `s-sound.js`, sahne `s-stage.js` içinde. `js/ui`: menüler.
- `dev/`: önbelleksiz yerel sunucu, test araçları, anons üretici (`dev/voice`) ve çizim önizleme sayfaları. Oyun için gerekli değildir.
- Yapboz tabloları (`js/games/puzzle-art.js`) koddan çizilir. Oyun açılırken "Nasıl oynanır" ekranında kare başına birkaç milisaniye ayrılarak üretilir, oyun sırasında takılma olmaz.
- `index.html?dev=1` açılışı atlar. `index.html?game=island&p=4&mode=couples` bir oyunu sanal oyuncularla doğrudan açar.
- Dosya değiştirince `index.html` içindeki `?v=` sayısını artır, tarayıcı eski dosyayı göstermesin.

Fred Games
