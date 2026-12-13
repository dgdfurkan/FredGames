/* Mutfak Kaosu: veri tabloları. Malzeme, tarif, 2026 fiyatları, geliştirme ağacı, tedarikçi, platform, personel, hikaye ve kat haritaları */
(function () {
  'use strict';
  const FG = window.FG;
  const K = (FG.K = FG.K || {});
  const D = (K.D = {});

  D.TS = 64;
  D.HUD_H = 112;
  D.SAVE_KEY = 'fg.kitchen.story.2';
  D.OLD_SAVE_KEY = 'fg.kitchen.story.1';
  D.TOUR_KEY = 'fg.kitchen.tour.2';
  D.ROLE_KEY = 'fg.kitchen.roles';

  // ---------- malzemeler ----------
  // chop: tahtada doğranır, cook: ocakta pişer, fry: doğranıp fritöze girer, base: fırına giren hamur, top: hamurun üstüne konur
  // unit: porsiyon başına alış fiyatı (TL), sup: tedarikçi, pack: bir kolideki adet
  D.ING = {
    tomato: { n: 'Domates', chop: true, unit: 9, sup: 'hal', pack: 6 },
    lettuce: { n: 'Marul', chop: true, unit: 11, sup: 'hal', pack: 6 },
    onion: { n: 'Soğan', chop: true, unit: 5, sup: 'hal', pack: 6 },
    potato: { n: 'Patates', chop: true, fry: true, unit: 10, sup: 'hal', pack: 6 },
    mushroom: { n: 'Mantar', cook: true, unit: 19, sup: 'hal', pack: 5 },
    bun: { n: 'Burger Ekmeği', unit: 12, sup: 'uno', pack: 6 },
    lavash: { n: 'Lavaş', unit: 9, sup: 'uno', pack: 6 },
    pide: { n: 'Pide Hamuru', base: true, unit: 16, sup: 'firin', pack: 5 },
    lahmacun: { n: 'Lahmacun', base: true, unit: 36, sup: 'firin', pack: 6 },
    cheese: { n: 'Kaşar', top: true, unit: 24, sup: 'metro', pack: 6 },
    meat: { n: 'Burger Köftesi', cook: true, unit: 72, sup: 'namet', pack: 5 },
    kiyma: { n: 'Kıyma', top: true, unit: 44, sup: 'namet', pack: 5 },
    sucuk: { n: 'Sucuk', top: true, unit: 34, sup: 'namet', pack: 5 },
    adana: { n: 'Adana Kebap', cook: true, unit: 92, sup: 'namet', pack: 4 },
    chicken: { n: 'Tavuk Göğsü', cook: true, unit: 48, sup: 'gedik', pack: 5 },
    fish: { n: 'Levrek', cook: true, unit: 205, sup: 'balikci', pack: 3 },
    lentil: { n: 'Mercimek', unit: 14, sup: 'metro', pack: 6 },
    // tencereden çıkan çorbalar (kasası yok)
    soup_t: { n: 'Domates Çorbası', soup: true },
    soup_m: { n: 'Mercimek Çorbası', soup: true },
  };
  // kasa yuvalarının sırası: mutfak haritasındaki a..q harfleri bu sırayla dolar
  D.CRATE_ORDER = ['bun', 'meat', 'lettuce', 'tomato', 'potato', 'cheese', 'onion', 'lentil', 'lahmacun', 'pide', 'kiyma', 'lavash', 'chicken', 'sucuk', 'adana', 'mushroom', 'fish'];

  // ---------- tarifler ----------
  // parts: tabakta bulunması gerekenler; base+top: fırında pişen hamur ve üstündekiler
  // price: 2026 menü fiyatı (TL), day: hikayede menüye girdiği gün, need: gereken istasyon geliştirmesi
  D.RECIPES = [
    { id: 'burger', n: 'Hamburger', s: 'Hamburger', parts: ['bun', 'meat'], price: 350, day: 1 },
    { id: 'salad', n: 'Mevsim Salata', s: 'Salata', parts: ['lettuce', 'tomato'], price: 210, day: 1 },
    { id: 'fries', n: 'Patates Kızartması', s: 'Patates', parts: ['potato'], price: 160, day: 2 },
    { id: 'cburger', n: 'Cheeseburger', s: 'Cheeseburger', parts: ['bun', 'meat', 'cheese'], price: 395, day: 3 },
    { id: 'tsoup', n: 'Domates Çorbası', s: 'D. Çorbası', parts: ['soup_t'], price: 145, day: 4 },
    { id: 'full', n: 'Klasik Burger', s: 'Klasik', parts: ['bun', 'meat', 'lettuce', 'tomato'], price: 440, day: 5 },
    { id: 'msoup', n: 'Mercimek Çorbası', s: 'Mercimek', parts: ['soup_m'], price: 155, day: 7 },
    { id: 'lahmacun', n: 'Lahmacun', s: 'Lahmacun', base: 'lahmacun', top: [], price: 180, day: 10, need: 'oven' },
    { id: 'klahmacun', n: 'Kaşarlı Lahmacun', s: 'K. Lahmacun', base: 'lahmacun', top: ['cheese'], price: 230, day: 12, need: 'oven' },
    { id: 'kpide', n: 'Kıymalı Pide', s: 'Kıymalı Pide', base: 'pide', top: ['kiyma'], price: 340, day: 15, need: 'oven' },
    { id: 'cpide', n: 'Kaşarlı Pide', s: 'Kaşarlı Pide', base: 'pide', top: ['cheese'], price: 310, day: 16, need: 'oven' },
    { id: 'tdurum', n: 'Tavuk Dürüm', s: 'Tavuk Dürüm', parts: ['lavash', 'chicken', 'tomato'], price: 300, day: 19 },
    { id: 'spide', n: 'Sucuklu Kaşarlı Pide', s: 'Sucuklu Pide', base: 'pide', top: ['sucuk', 'cheese'], price: 390, day: 22, need: 'oven' },
    { id: 'adurum', n: 'Adana Dürüm', s: 'Adana Dürüm', parts: ['lavash', 'adana', 'onion'], price: 410, day: 25 },
    { id: 'tburger', n: 'Tavuk Burger', s: 'Tavuk Burger', parts: ['bun', 'chicken', 'lettuce'], price: 360, day: 28 },
    { id: 'mburger', n: 'Mantarlı Burger', s: 'Mantarlı', parts: ['bun', 'meat', 'mushroom', 'cheese'], price: 470, day: 32 },
    { id: 'oburger', n: 'Soğanlı Burger', s: 'Soğanlı', parts: ['bun', 'meat', 'onion', 'cheese'], price: 445, day: 36 },
    { id: 'fish', n: 'Izgara Levrek', s: 'Levrek', parts: ['fish', 'lettuce'], price: 650, day: 40 },
  ];
  D.RID = {};
  D.RECIPES.forEach((r, i) => { D.RID[r.id] = r; r.i = i; if (r.base) r.key = r.base + '|' + r.top.slice().sort().join(','); });

  // ---------- içecekler ----------
  // src: machine (bardağı makineye koy), tea (çaydanlık kendi bardağını verir), fridge (dolaptan şişe)
  // stock: tükettiği stok kalemi, cost: tanesinin maliyeti
  D.DRINKS = {
    ayran: { n: 'Ayran', price: 55, src: 'machine', stock: 'yogurt', day: 1 },
    lemon: { n: 'Limonata', price: 95, src: 'machine', stock: 'lemonj', day: 2 },
    tea: { n: 'Çay', price: 35, src: 'tea', stock: 'teaLeaf', day: 9, need: 'tea' },
    cola: { n: 'Kola', price: 90, src: 'fridge', stock: 'cola', day: 6, need: 'fridge' },
    gazoz: { n: 'Gazoz', price: 70, src: 'fridge', stock: 'gazoz', day: 6, need: 'fridge' },
    water: { n: 'Su', price: 30, src: 'fridge', stock: 'water', day: 6, need: 'fridge' },
    salgam: { n: 'Şalgam', price: 65, src: 'fridge', stock: 'salgam', day: 13, need: 'fridge' },
    salgamA: { n: 'Acılı Şalgam', price: 65, src: 'fridge', stock: 'salgamA', day: 13, need: 'fridge' },
    soda: { n: 'Maden Suyu', price: 50, src: 'fridge', stock: 'soda', day: 20, need: 'fridge' },
  };
  D.DRINK_ORDER = ['ayran', 'lemon', 'tea', 'cola', 'gazoz', 'water', 'salgam', 'salgamA', 'soda'];
  // içecek stok kalemleri (kasası olmayan, dolapta ya da makinede tutulan)
  D.STOCK = {
    yogurt: { n: 'Ayranlık Yoğurt', unit: 11, sup: 'metro', pack: 8 },
    lemonj: { n: 'Limon', unit: 14, sup: 'hal', pack: 8 },
    teaLeaf: { n: 'Rize Çayı', unit: 4, sup: 'metro', pack: 12 },
    cola: { n: 'Coca-Cola', unit: 33, sup: 'metro', pack: 6 },
    gazoz: { n: 'Uludağ Gazoz', unit: 24, sup: 'metro', pack: 6 },
    water: { n: 'Erikli Su', unit: 8, sup: 'metro', pack: 12 },
    salgam: { n: 'Doğanay Şalgam', unit: 21, sup: 'metro', pack: 6 },
    salgamA: { n: 'Doğanay Acılı Şalgam', unit: 21, sup: 'metro', pack: 6 },
    soda: { n: 'Beypazarı Maden Suyu', unit: 14, sup: 'metro', pack: 12 },
  };

  // ---------- tedarikçiler ----------
  // her firma kendi aracıyla, kendi süresinde gelir
  D.SUPPLIERS = [
    { id: 'hal', n: 'Bayrampaşa Hali', d: 'Sebze ve meyve', col: '#3f9a4a', eta: 9, look: { sp: 'bear', color: '#3f9a4a' } },
    { id: 'namet', n: 'Namet', d: 'Köfte, kıyma, sucuk, kebap', col: '#c8312b', eta: 11, look: { sp: 'dog', color: '#c8312b' } },
    { id: 'gedik', n: 'Gedik Piliç', d: 'Tavuk göğsü ve but', col: '#d8452b', eta: 10, look: { sp: 'chick', color: '#d8452b' } },
    { id: 'uno', n: 'Uno', d: 'Ekmek ve lavaş', col: '#e0a314', eta: 8, look: { sp: 'bunny', color: '#e0a314' } },
    { id: 'firin', n: 'Fırıncı Cemal', d: 'Pide hamuru ve lahmacun', col: '#a5682f', eta: 8, look: { sp: 'panda', color: '#a5682f' } },
    { id: 'balikci', n: 'Balıkçı Hasan', d: 'Günlük taze balık', col: '#2f7fbf', eta: 12, look: { sp: 'penguin', color: '#2f7fbf' } },
    { id: 'metro', n: 'Metro Toptan', d: 'Kaşar, bakliyat ve içecek', col: '#1f4fa0', eta: 12, look: { sp: 'fox', color: '#1f4fa0' } },
  ];
  D.SUP = {};
  D.SUPPLIERS.forEach((s) => (D.SUP[s.id] = s));

  // ---------- paket servis platformları ----------
  // fee: komisyon, rate: dakikadaki ortalama sipariş, cost: anlaşma bedeli
  D.PLATFORMS = [
    { id: 'ys', n: 'Yemeksepeti', short: 'YS', col: '#fa0050', ink: '#ffffff', fee: 0.3, rate: 0.75, cost: 25000, day: 18 },
    { id: 'getir', n: 'Getir Yemek', short: 'GY', col: '#5d3ebc', ink: '#ffd300', fee: 0.27, rate: 0.6, cost: 20000, day: 20 },
    { id: 'uber', n: 'Uber Eats', short: 'UE', col: '#06c167', ink: '#0b0b0b', fee: 0.3, rate: 0.55, cost: 30000, day: 24 },
    { id: 'migros', n: 'Migros Yemek', short: 'MY', col: '#ff7f00', ink: '#ffffff', fee: 0.18, rate: 0.45, cost: 15000, day: 26 },
  ];
  D.PLAT = {};
  D.PLATFORMS.forEach((p) => (D.PLAT[p.id] = p));

  // ---------- giderler ----------
  D.RENT = { 0: 2600, 1: 900, 2: 2200, 3: 2800 }; // günlük kira, alan açıldıkça eklenir
  D.BILLS = 450; // günlük sabit fatura
  D.BILL_PER_STATION = 35; // her ocak, fırın, makine için
  D.AD_COST = 1500; // iş ilanı bedeli

  // ---------- personel ----------
  D.ROLES = {
    garson: { n: 'Garson', d: 'Müşteriyi oturtur, sipariş alır, servis yapar, hesabı toplar.', wage: 34000 },
    komi: { n: 'Komi', d: 'Boşalan masaları toplar, sprey sıkıp siler.', wage: 30000 },
    bulasikci: { n: 'Bulaşıkçı', d: 'Kirli tabakları taşır ve yıkar.', wage: 29000 },
  };
  D.FIRST = ['Ahmet', 'Mehmet', 'Ayşe', 'Fatma', 'Emre', 'Zeynep', 'Burak', 'Elif', 'Can', 'Selin', 'Mert', 'Deniz', 'Oğuz', 'Ece', 'Kerem', 'Buse', 'Tolga', 'Merve', 'Hakan', 'Gizem', 'Serkan', 'Derya', 'Umut', 'Pınar', 'Volkan', 'Esra', 'Onur', 'Tuğba', 'Sinan', 'İrem', 'Barış', 'Ceren', 'Yusuf', 'Melis', 'Kaan', 'Dilan'];
  D.LAST = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özdemir', 'Polat', 'Erdoğan', 'Güneş', 'Aksoy', 'Bulut', 'Turan', 'Uçar'];
  D.TRAITS = [
    { id: 'hizli', n: 'Seri', d: 'Ayağına çabuk' },
    { id: 'ozenli', n: 'Özenli', d: 'Müşteriler onu seviyor' },
    { id: 'telefon', n: 'Telefon Bağımlısı', d: 'Fırsat buldukça Instagram' },
    { id: 'sakar', n: 'Sakar', d: 'Ara ara tabak düşürür' },
    { id: 'tecrubeli', n: 'Tecrübeli', d: 'Yoğunlukta panik yapmaz' },
    { id: 'guler', n: 'Güler Yüzlü', d: 'Bahşişler artar' },
  ];

  // ---------- geliştirme ağacı ----------
  // base: ilk seviyenin bedeli, g: seviye başına artış çarpanı, max: en yüksek seviye
  // req: {day, up: {id: seviye}, area} açılma şartı. lv0 başlangıç durumu.
  D.CATS = [
    { id: 'mutfak', n: 'Mutfak', icon: 'flame' },
    { id: 'salon', n: 'Salon', icon: 'table' },
    { id: 'bina', n: 'Bina', icon: 'stairs' },
    { id: 'robot', n: 'Robotlar', icon: 'robot' },
    { id: 'paket', n: 'Paket Servis', icon: 'bag' },
  ];
  // etki katsayıları: kod ve vitrin yazısı aynı sayıyı kullanır. Küçük adımlar, uzun yol.
  D.EFF = {
    stove: 0.025, fryer: 0.025, oven: 0.03, knife: 0.03, pot: 0.03, sink: 0.04, tea: 0.12,
    qualityPat: 0.015, qualityTip: 0.02, decorPat: 0.01, decorRep: 0.025, music: 0.015, menu: 0.025, tips: 0.03,
    ads: 0.02, shoes: 0.012, staffShoes: 0.01, onlineAds: 0.03, packer: 0.03, packerRep: 0.003, scooter: 0.04,
  };
  // yüzde yazısı: Türkçede ondalık virgülle
  D.pct = (v) => '%' + String(Math.round(v * 1000) / 10).replace('.', ',');
  const E = D.EFF, P = D.pct;
  const UP = [
    // mutfak
    { id: 'stove', cat: 'mutfak', n: 'Ocak', icon: 'flame', base: 14000, g: 1.2, max: 20, d: (l) => 'Göz: ' + D.stoveCount(l) + ' · Pişirme hızı ' + P(1 + l * E.stove) },
    { id: 'fryer', cat: 'mutfak', n: 'Fritöz', icon: 'fries', base: 12000, g: 1.2, max: 16, d: (l) => 'Fritöz: ' + D.fryerCount(l) + ' · Kızartma hızı ' + P(1 + l * E.fryer), req: { day: 2 } },
    { id: 'oven', cat: 'mutfak', n: 'Taş Fırın', icon: 'oven', base: 42000, g: 1.2, max: 15, d: (l) => l ? 'Fırın: ' + D.ovenCount(l) + ' · Pişirme hızı ' + P(1 + (l - 1) * E.oven) : 'Pide ve lahmacun için gerekli', req: { day: 8 } },
    { id: 'knife', cat: 'mutfak', n: 'Bıçak ve Tezgah', icon: 'knife', base: 9000, g: 1.18, max: 20, d: (l) => 'Tahta: ' + D.boardCount(l) + ' · Doğrama hızı ' + P(1 + l * E.knife) },
    { id: 'pot', cat: 'mutfak', n: 'Çorba Kazanı', icon: 'pot', base: 11000, g: 1.2, max: 12, d: (l) => 'Kazan: ' + D.potCount(l) + ' · ' + D.potPortions(l) + ' kase · Hız ' + P(1 + l * E.pot), req: { day: 4 } },
    { id: 'sink', cat: 'mutfak', n: 'Evye ve Deterjan', icon: 'drop', base: 8000, g: 1.2, max: 15, d: (l) => 'Evye: ' + D.sinkCount(l) + ' · Yıkama hızı ' + P(1 + l * E.sink) },
    { id: 'dishwasher', cat: 'mutfak', n: 'Bulaşık Makinesi', icon: 'dish', base: 38000, g: 1.17, max: 15, d: (l) => l ? 'Kapasite ' + D.dwCap(l) + ' tabak · Program ' + D.dwTime(l) + ' sn' : 'Kirli tabakları topluca yıkar', req: { day: 6 } },
    { id: 'pass', cat: 'mutfak', n: 'Servis Tezgahı', icon: 'plate', base: 16000, g: 1.45, max: 4, d: (l) => D.passCount(l) + ' tabak yeri · Garson tabağı mutfağa girmeden alır', req: { day: 3 } },
    { id: 'plates', cat: 'mutfak', n: 'Tabak Takımı', icon: 'plate', base: 4500, g: 1.16, max: 20, d: (l) => 'Toplam ' + D.plateCount(l) + ' tabak' },
    { id: 'depot', cat: 'mutfak', n: 'Depo ve Soğuk Oda', icon: 'crate', base: 10000, g: 1.17, max: 20, d: (l) => 'Kasa başına ' + D.crateCap(l) + ' porsiyon' },
    { id: 'fridge', cat: 'mutfak', n: 'İçecek Dolabı', icon: 'fridge', base: 26000, g: 1.18, max: 15, d: (l) => l ? 'Her içecekten ' + D.fridgeCap(l) + ' şişe' : 'Kola, gazoz, su ve şalgam satılır', req: { day: 5 } },
    { id: 'tea', cat: 'mutfak', n: 'Çay Ocağı', icon: 'tea', base: 18000, g: 1.25, max: 8, d: (l) => l ? 'Demleme ' + String(D.teaTime(l).toFixed(1)).replace('.', ',') + ' sn' : 'Menüye çay girer', req: { day: 8 } },
    { id: 'auto', cat: 'mutfak', n: 'Otomatik Sipariş', icon: 'pc', base: 30000, g: 1.3, max: 8, d: (l) => l ? 'Stok ' + D.autoAt(l) + ' porsiyona inince sipariş verilir' : 'Azalan malzemeyi kendisi ısmarlar', req: { day: 10 } },
    // salon
    { id: 'tables0', cat: 'salon', n: 'Zemin Kat Masaları', icon: 'table', base: 9000, g: 1.3, max: 6, d: (l) => (4 + l) + ' masa', area: 0 },
    { id: 'quality', cat: 'salon', n: 'Masa ve Sandalye', icon: 'chair', base: 12000, g: 1.17, max: 20, d: (l) => 'Sabır +' + P(l * E.qualityPat) + ' · Bahşiş +' + P(l * E.qualityTip) },
    { id: 'decor', cat: 'salon', n: 'Dekorasyon', icon: 'flower', base: 8000, g: 1.18, max: 20, d: (l) => 'Sabır +' + P(l * E.decorPat) + ' · Puan artışı +' + P(l * E.decorRep) },
    { id: 'music', cat: 'salon', n: 'Müzik Sistemi', icon: 'note', base: 9500, g: 1.22, max: 12, d: (l) => 'Bekleme sabrı +' + P(l * E.music) },
    { id: 'menu', cat: 'salon', n: 'Resimli Menü', icon: 'book', base: 6000, g: 1.22, max: 12, d: (l) => 'Sipariş verme süresi -' + P(l * E.menu) },
    { id: 'tips', cat: 'salon', n: 'Bahşiş Kutusu', icon: 'coin', base: 7000, g: 1.22, max: 12, d: (l) => 'Bahşiş +' + P(l * E.tips) },
    { id: 'ads', cat: 'salon', n: 'Tabela ve Reklam', icon: 'sign', base: 15000, g: 1.18, max: 20, d: (l) => 'Gelen müşteri +' + P(l * E.ads) },
    { id: 'shoes', cat: 'salon', n: 'Rahat Ayakkabı', icon: 'boot', base: 7500, g: 1.25, max: 10, d: (l) => 'Yürüme hızı +' + P(l * E.shoes) },
    // bina
    { id: 'garden', cat: 'bina', n: 'Bahçe', icon: 'tree', base: 420000, g: 1, max: 1, d: (l) => l ? 'Bahçe açık' : '12 masalık bahçe, ışık zincirleri, çınar gölgesi', req: { day: 30 } },
    { id: 'tables1', cat: 'bina', n: 'Bahçe Masaları', icon: 'table', base: 22000, g: 1.22, max: 8, d: (l) => (4 + l) + ' masa', req: { up: { garden: 1 } }, area: 1 },
    { id: 'floor1', cat: 'bina', n: '1. Kat', icon: 'stairs', base: 1100000, g: 1, max: 1, d: (l) => l ? '1. kat açık' : '14 masalık salon, merdivenle çıkılır', req: { day: 50, up: { garden: 1 } } },
    { id: 'tables2', cat: 'bina', n: '1. Kat Masaları', icon: 'table', base: 30000, g: 1.2, max: 10, d: (l) => (4 + l) + ' masa', req: { up: { floor1: 1 } }, area: 2 },
    { id: 'floor2', cat: 'bina', n: 'Teras Kat', icon: 'sun', base: 2400000, g: 1, max: 1, d: (l) => l ? 'Teras açık' : 'Şehir manzaralı, 16 masalık teras', req: { day: 75, up: { floor1: 1 } } },
    { id: 'tables3', cat: 'bina', n: 'Teras Masaları', icon: 'table', base: 40000, g: 1.19, max: 12, d: (l) => (4 + l) + ' masa', req: { up: { floor2: 1 } }, area: 3 },
    { id: 'shelf', cat: 'bina', n: 'Paket Rafı', icon: 'bag', base: 9000, g: 1.25, max: 8, d: (l) => D.shelfCap(l) + ' paket yeri', req: { day: 18 } },
    // robotlar: robotun kendisi pahalı, seviyesi hızını ve yeteneklerini, adedi kaç tane çalışacağını belirler
    { id: 'waiterbot', cat: 'robot', n: 'Robot Garson', icon: 'r_waiter', base: 260000, g: 1.15, max: 20, d: (l) => l ? D.botText('waiter', l) : 'Hazır tabağı masaya götürür, hesabı toplar', req: { day: 14 } },
    { id: 'waiterbot_n', cat: 'robot', n: 'Robot Garson Filosu', icon: 'r_waiter', base: 340000, g: 1.45, max: 5, d: (l) => (1 + l) + ' robot garson', req: { up: { waiterbot: 1 } } },
    { id: 'cleanbot', cat: 'robot', n: 'Temizlik Robotu', icon: 'r_clean', base: 180000, g: 1.15, max: 20, d: (l) => l ? D.botText('clean', l) : 'Boşalan masaları toplar ve siler', req: { day: 11 } },
    { id: 'cleanbot_n', cat: 'robot', n: 'Temizlik Robotu Filosu', icon: 'r_clean', base: 230000, g: 1.45, max: 3, d: (l) => (1 + l) + ' temizlik robotu', req: { up: { cleanbot: 1 } } },
    { id: 'dishbot', cat: 'robot', n: 'Bulaşık Robotu', icon: 'r_dish', base: 160000, g: 1.15, max: 20, d: (l) => l ? D.botText('dish', l) : 'Kirli tabakları taşır ve yıkar', req: { day: 9 } },
    { id: 'chopbot', cat: 'robot', n: 'Doğrama Robotu', icon: 'r_chop', base: 120000, g: 1.18, max: 15, d: (l) => l ? 'Tahtadaki malzemeyi kendisi doğrar · Hız ' + P(0.4 + l * 0.04) : 'Tahtaya bırakılanı kendisi doğrar', req: { day: 12 } },
    // paket servis
    { id: 'phone', cat: 'paket', n: 'Telefon Hattı', icon: 'phone', base: 12000, g: 1.25, max: 10, d: (l) => l ? 'Saatte ~' + D.phoneRate(l) + ' arama' : 'Müşteriler arayıp sipariş verir', req: { day: 16 } },
    { id: 'courier', cat: 'paket', n: 'Kendi Kuryelerin', icon: 'r_courier', base: 60000, g: 1.32, max: 8, d: (l) => l ? l + ' kurye · Telefon siparişi eve gider · Günlük ' + D.NUMF(l * D.COURIER_WAGE) + ' ₺' : 'Telefon siparişlerini kendi motokuryelerin götürür, komisyon yok', req: { day: 16, up: { phone: 1 } } },
    { id: 'scooter', cat: 'paket', n: 'Elektrikli Motor', icon: 'r_courier', base: 24000, g: 1.25, max: 10, d: (l) => 'Gidip dönme ' + D.tripTime(l) + ' sn', req: { up: { courier: 1 } } },
    { id: 'p_ys', cat: 'paket', n: 'Yemeksepeti Anlaşması', icon: 'plat', plat: 'ys', base: 25000, g: 1, max: 1, d: () => 'Komisyon %30 · En çok siparişi getirir', req: { day: 18 } },
    { id: 'p_getir', cat: 'paket', n: 'Getir Yemek Anlaşması', icon: 'plat', plat: 'getir', base: 20000, g: 1, max: 1, d: () => 'Komisyon %27 · Hızlı kurye', req: { day: 20 } },
    { id: 'p_uber', cat: 'paket', n: 'Uber Eats Anlaşması', icon: 'plat', plat: 'uber', base: 30000, g: 1, max: 1, d: () => 'Komisyon %30 · Akşamları yoğun', req: { day: 24 } },
    { id: 'p_migros', cat: 'paket', n: 'Migros Yemek Anlaşması', icon: 'plat', plat: 'migros', base: 15000, g: 1, max: 1, d: () => 'Komisyon %18 · En düşük kesinti', req: { day: 26 } },
    { id: 'online_ads', cat: 'paket', n: 'Uygulama Reklamı', icon: 'sign', base: 20000, g: 1.2, max: 20, d: (l) => 'Paket siparişi +' + P(l * E.onlineAds), req: { day: 18 } },
    { id: 'packer', cat: 'paket', n: 'Paket Malzemesi', icon: 'bag', base: 6000, g: 1.22, max: 12, d: (l) => 'Kuryenin sabrı +' + P(l * E.packer) + ' · Platform puanı daha hızlı artar', req: { day: 18 } },
  ];
  D.UPGRADES = UP;
  // 0. seviyesi dükkanda zaten olanlar: düğme "Geliştir" der
  const HAS0 = ['stove', 'fryer', 'knife', 'pot', 'sink', 'plates', 'depot', 'tables0', 'tables1', 'tables2', 'tables3', 'shelf'];
  // 0. seviyede ne işe yaradığını anlatan kısa yazı
  const INFO = {
    waiterbot_n: 'Her alım bir robot garson daha getirir',
    cleanbot_n: 'Her alım bir temizlik robotu daha getirir',
    scooter: 'Daha hızlı motor: kurye daha çabuk döner',
    quality: 'Daha iyi malzeme: müşteri daha sabırlı, bahşiş daha yüksek',
    decor: 'Salon güzelleşir: sabır ve yıldız artışı',
    music: 'Fonda müzik: sırada bekleyen daha geç sıkılır',
    menu: 'Okunaklı menü: masalar daha çabuk sipariş verir',
    tips: 'Güler yüz eğitimi: bahşişler artar',
    ads: 'Mahallede reklam: daha çok müşteri gelir',
    shoes: 'Rahat ayakkabı: herkes daha hızlı yürür',
    online_ads: 'Platformlarda öne çıkma: daha çok paket siparişi',
    packer: 'Sağlam paketleme: kurye daha sabırlı, puan daha hızlı artar',
  };
  UP.forEach((u) => { u.has0 = HAS0.includes(u.id); if (INFO[u.id]) u.info = INFO[u.id]; });
  D.UPG = {};
  UP.forEach((u) => (D.UPG[u.id] = u));
  const nice = (v) => (v < 10000 ? Math.round(v / 250) * 250 : v < 100000 ? Math.round(v / 500) * 500 : v < 1000000 ? Math.round(v / 1000) * 1000 : Math.round(v / 10000) * 10000);
  D.upCost = (u, lv) => nice(u.base * Math.pow(u.g, lv));

  // seviyeden etkiye
  D.stoveCount = (l) => Math.min(6, 2 + Math.floor((l + 1) / 3));
  D.fryerCount = (l) => Math.min(3, 1 + Math.floor(l / 5));
  D.ovenCount = (l) => (l <= 0 ? 0 : l < 6 ? 1 : 2);
  D.boardCount = (l) => Math.min(5, 2 + Math.floor((l + 1) / 4));
  D.potCount = (l) => Math.min(3, 1 + Math.floor(l / 4));
  D.potPortions = (l) => 3 + Math.floor(l / 3);
  D.sinkCount = (l) => (l >= 3 ? 2 : 1);
  D.dwCap = (l) => 6 + l;
  D.dwTime = (l) => Math.max(8, Math.round(26 - l * 1.2));
  D.plateCount = (l) => 8 + l * 2;
  D.passCount = (l) => 3 + Math.min(4, l | 0);
  D.crateCap = (l) => 10 + l * 2;
  D.fridgeCap = (l) => 8 + l * 2;
  D.teaTime = (l) => Math.max(0.9, 2.2 - l * 0.15);
  D.autoAt = (l) => 2 + l;
  D.shelfCap = (l) => 2 + Math.ceil(l * 0.75);
  D.phoneRate = (l) => Math.round(4 + l * 1.2);
  D.COURIER_WAGE = 1700; // kendi motokuryenin günlük ücreti ve yakıtı
  D.DELIVERY_FEE = 75; // eve teslimde müşteriden alınan getirme ücreti
  D.tripTime = (l) => Math.round(70 * (1 - Math.min(0.5, l * D.EFF.scooter))); // kuryenin gidip dönme süresi (sn)
  D.COURIER_LOOK = { col: '#e0552f', ink: '#ffffff' };
  D.NUMF = (v) => new Intl.NumberFormat('tr-TR').format(Math.round(v));
  // robot sayısı: robot alındıysa bir tane, filo geliştirmesi her seviyede bir tane daha
  D.botCount = (kind, l, n) => (l <= 0 ? 0 : 1 + (n | 0));
  D.botSpeed = (l) => 0.8 + l * 0.02;
  // robot garsonun yetenekleri seviyeyle açılır
  D.botCan = (l) => ({ serve: l >= 1, bill: l >= 1, order: l >= 4, seat: l >= 9, drink: l >= 12, upstairs: l >= 6 });
  D.botText = (kind, l) => {
    const sp = Math.round(D.botSpeed(l) * 100);
    if (kind === 'waiter') {
      const c = D.botCan(l), can = ['servis', 'hesap'];
      if (c.order) can.push('sipariş');
      if (c.upstairs) can.push('her kat');
      if (c.seat) can.push('karşılama');
      if (c.drink) can.push('şişe içecek');
      return 'Hız %' + sp + ' · ' + can.join(', ');
    }
    if (kind === 'clean') return 'Hız %' + sp + (l >= 5 ? ' · Bezi kendisi durular' : '');
    return 'Hız %' + sp + (l >= 8 ? ' · Makineyi de doldurur' : '');
  };
  // bir sonraki seviyede robot sayısı artıyor mu (vitrinde gösterilir)
  D.reqText = (u) => {
    const r = u.req;
    if (!r) return '';
    const out = [];
    if (r.day) out.push(r.day + '. günde açılır');
    if (r.up) out.push(Object.keys(r.up).map((k) => D.UPG[k].n + (r.up[k] > 1 ? ' ' + r.up[k] + '. seviye' : '')).join(', ') + ' gerekli');
    return out.join(' · ');
  };

  // ---------- kozmetik ----------
  D.FLOORS = [
    { id: 'parke', n: 'Meşe Parke', price: 0, a: '#c4874f', b: '#b57a46', kind: 'wood' },
    { id: 'koyu', n: 'Koyu Ceviz', price: 18000, a: '#7a4a2c', b: '#6a3f25', kind: 'wood' },
    { id: 'mermer', n: 'Beyaz Mermer', price: 32000, a: '#ece8e1', b: '#d9d3c8', kind: 'marble' },
    { id: 'dama', n: 'Siyah Beyaz Dama', price: 24000, a: '#f1ede4', b: '#2b2f3f', kind: 'check' },
    { id: 'karo', n: 'Çini Karo', price: 28000, a: '#e8dcc4', b: '#2f6fa8', kind: 'tile' },
    { id: 'terrakota', n: 'Terrakota', price: 20000, a: '#c8714a', b: '#b6623f', kind: 'tile2' },
  ];
  D.WALLS = [
    { id: 'krem', n: 'Krem Boya', price: 0, a: '#cf9f72', b: '#b07a52' },
    { id: 'zeytin', n: 'Zeytin Yeşili', price: 9000, a: '#8a9a5b', b: '#6f7d48' },
    { id: 'lacivert', n: 'Gece Mavisi', price: 12000, a: '#3e5585', b: '#2f416a' },
    { id: 'tugla', n: 'Tuğla Duvar', price: 16000, a: '#b5573c', b: '#8e4330', brick: true },
    { id: 'lambiri', n: 'Ahşap Lambiri', price: 14000, a: '#a9754a', b: '#8b5d38', panel: true },
  ];
  D.TABLES = [
    { id: 'kareli', n: 'Kareli Örtü', price: 0, top: '#f7f1e6', side: '#d9cfbe', cloth: 'rgba(214,64,58,0.16)', chair: '#9a5e34', back: '#7c4726' },
    { id: 'ahsap', n: 'Rustik Ahşap', price: 14000, top: '#b98552', side: '#8e6038', chair: '#6e4426', back: '#55331c', grain: true },
    { id: 'mermer', n: 'Mermer Masa', price: 26000, top: '#f2efe9', side: '#b8b2a7', chair: '#2b2f3f', back: '#1b1e2e', vein: true },
    { id: 'retro', n: 'Retro Kırmızı', price: 20000, top: '#e9e4da', side: '#c7c0b2', chair: '#d0392f', back: '#a42820', rim: '#c9ced8' },
    { id: 'yesil', n: 'Bistro Yeşili', price: 18000, top: '#f4efe4', side: '#d6cdb9', cloth: 'rgba(47,140,90,0.2)', chair: '#2f6b4f', back: '#22513b' },
  ];
  D.POSTERS = [
    { id: 'bogaz', n: 'Boğaz Manzarası', price: 3500 },
    { id: 'kapadokya', n: 'Kapadokya Balonları', price: 3500 },
    { id: 'menu', n: 'Tebeşir Menü Panosu', price: 2500 },
    { id: 'tarihi', n: 'Kuruluş Fotoğrafı', price: 2000 },
    { id: 'domates', n: 'Domates Tablosu', price: 2000 },
    { id: 'futbol', n: 'Mahalle Takımı', price: 3000 },
    { id: 'galata', n: 'Galata Kulesi', price: 4500 },
    { id: 'cay', n: 'İnce Belli Çay', price: 2500 },
  ];
  // kıyafet: şapka, önlük, garson yeleği
  D.OUT_HATS = [
    { id: 'chef', n: 'Aşçı Şapkası' }, { id: 'chefShort', n: 'Kısa Aşçı Şapkası' }, { id: 'bandana', n: 'Bandana' }, { id: 'cap', n: 'Kep' },
    { id: 'beanie', n: 'Bere' }, { id: 'kasket', n: 'Kasket' }, { id: 'beret', n: 'Ressam Beresi' }, { id: 'none', n: 'Şapkasız' },
  ];
  D.OUT_COLORS = ['#fbf8f1', '#1b1e2e', '#c8312b', '#2f6fa8', '#2f8f5b', '#e0a314', '#7b4fa8', '#d9758a', '#8a5a32', '#5b6274'];
  D.OUT_PATTERNS = [{ id: 'plain', n: 'Düz' }, { id: 'stripe', n: 'Çizgili' }, { id: 'check', n: 'Kareli' }, { id: 'dots', n: 'Puantiyeli' }];
  D.defaultOutfit = (i) => ({ hat: ['chef', 'chefShort', 'bandana', 'chef'][i % 4], apron: '#fbf8f1', pattern: 'plain', vest: '#1b1e2e', tie: '#c8312b', hatCol: '#c8312b' });

  // ---------- hikaye ----------
  D.CHAPTERS = [
    { from: 1, n: 'Kepenk Açılıyor', goal: 'İlk haftayı kârla bitir', lines: [
      'Dükkanın ilk günü. Mahalle merak ediyor, ilk müşterileri güler yüzle karşıla.',
      'Fritözü çalıştırdık. Menüde artık patates kızartması ve limonata var.',
      'Cheeseburger menüde. Kaşar kasası dolu, ocaklar sıcak.',
      'Domates çorbası günü. Kazana iki doğranmış domates, gerisini kazan halleder.',
      'Klasik burger geldi: ekmek, köfte, marul, domates. Tabak doldukça kasa da dolar.',
      'Pazar kalabalığı. Masaları temiz tut, yorumlar ona göre gelecek.',
      'Mercimek çorbası menüde. Esnaf öğle arasında sıcak bir kase arıyor.',
    ] },
    { from: 8, n: 'Mahallenin Lokantası', goal: 'Taş fırını kur, ilk personelini al', lines: [
      'Bir haftayı devirdik. Taş fırın kurulursa pide ve lahmacuna geçebiliriz.',
      'İçecek dolabı gelirse kola, gazoz ve su da satarız.',
      'Lahmacun menüde! Fırını boş bırakma, ince hamur çabuk pişer.',
      'Kaşarlı lahmacun soran çok. Hamurun üstüne kaşarı fırından önce koy.',
      'Şalgam geldi: acılısı da var, acısızı da. Adana dürümün yanına yakışacak.',
      'Kariyer uygulamasından ilan verip bir garson alabilirsin. Yoğunluk artıyor.',
    ] },
    { from: 14, n: 'Fırından Yeni Çıktı', goal: 'Pide menüsünü tamamla', lines: [
      'Kıymalı pide menüde. Hamuru tezgaha koy, kıymayı ekle, fırına sür.',
      'Kaşarlı pide de hazır. Fırın artık hiç boş kalmayacak.',
      'Robot garson vitrinde. Tabak taşımayı ona bırakmak cazip.',
      'Akşamları bahçeye taşan bir kalabalık var. Bir gün bahçemiz de olacak.',
    ] },
    { from: 18, n: 'Paket Servis Çağı', goal: 'İlk platform anlaşmasını yap', lines: [
      'Yemeksepeti ile anlaşma imzalanabilir. Paket tezgahını hazırla, kurye kapıda beklemesin.',
      'Telefon hattı kuruldu mu? Arayana gel-al siparişi hazırlanır, komisyon yok.',
      'Tavuk dürüm geldi. Lavaş, tavuk, domates: sar, tabağa koy.',
      'Getir kuryeleri hızlıdır, paketi de hızlı ister.',
      'Sucuklu kaşarlı pide menüde. Fırın iki malzemeyi birden kaldırır.',
      'Uber Eats akşam saatlerinde yoğun. Rafı boş tutma.',
      'Adana dürüm menüde. Soğanı doğra, kebabı közle, lavaşa sar.',
      'Migros Yemek komisyonu en düşük olanı. Anlaşmayı değerlendir.',
    ] },
    { from: 30, n: 'Bahçe Keyfi', goal: 'Bahçeyi aç ve doldur', lines: [
      'Bahçe için yeterli birikim olunca tadilat başlar. Işık zincirleri bile hazır.',
      'Tavuk burger menüde. Hafif bir şey isteyenlerin favorisi.',
      'Mantarlı burger geldi. Mantarı ocakta sotele, kaşarla buluştur.',
      'Yaz akşamı. Bahçe masaları bir an olsun boş kalmıyor.',
      'Soğanlı burger menüde. Doğranmış soğan, kaşar ve köfte.',
      'Izgara levrek menüde. Balıkçı Hasan her sabah taze getiriyor.',
    ] },
    { from: 50, n: 'Yukarı Kat', goal: '1. katı aç, personeli büyüt', lines: [
      'Üst kat boş duruyor. Açarsak salon iki katına çıkar.',
      'Kalabalık büyüdükçe her katın kendi garsonu olmalı.',
      'Robot garsonlar artık merdiven de çıkabiliyor.',
      'Hafta sonu düğün yemeği rezervasyonu var. Herkes yerinde olsun.',
    ] },
    { from: 75, n: 'Şehrin Gözdesi', goal: 'Terası aç, beş yıldızı koru', lines: [
      'Teras katı için mimar çizimleri hazır. Şehir manzarası paha biçilmez.',
      'Bir yemek eleştirmeni şehrin en iyi lokantalarını geziyor.',
      'Terasın ışıkları yandığında bütün mahalle yukarı bakıyor.',
    ] },
    { from: 100, n: 'Efsane Lokanta', goal: 'Efsaneyi sürdür', lines: [
      'Artık bir efsanesin. Her gün yeni bir hikaye.',
      'Eski müşteriler çocuklarını getiriyor. Mahallenin sofrası burası.',
      'Turist rehberleri seni listeye eklemiş.',
    ] },
  ];
  D.DAY_LINES = [
    'Yeni bir gün. Kasalara göz at, eksik malzemeyi erkenden sipariş et.',
    'Öğle arası yoğun olacak. Ocaklar erken ısınsın.',
    'Akşam yemeği saatinde kapı hiç durmayacak.',
    'Komşu esnaf öğle arasında uğrayacak. Hızlı servis bekliyorlar.',
    'Okulların tatil günü. Kalabalık aileler masa bekleyecek.',
    'Hava güzel, insanlar dışarıda. Kapı açık, ocak sıcak.',
  ];
  // günlük olaylar: hikayede 6. günden sonra rastgele seçilir
  D.EVENTS = [
    { id: 'rain', n: 'Yağmurlu Gün', d: 'Bahçe kapalı, paket siparişi artıyor.', w: 3 },
    { id: 'match', n: 'Maç Akşamı', d: 'Akşam 19:00 ile 21:00 arası salon dolup taşacak.', w: 3 },
    { id: 'critic', n: 'Yemek Eleştirmeni', d: 'Altın rozetli müşteriyi iyi ağırla, puanın uçsun.', w: 2 },
    { id: 'festival', n: 'Mahalle Festivali', d: 'Gün boyu %40 daha fazla müşteri.', w: 2 },
    { id: 'inspect', n: 'Belediye Denetimi', d: 'Kirli masa ve kokan bez bugün üç kat ceza.', w: 2 },
    { id: 'late', n: 'Trafik Kilit', d: 'Tedarikçiler iki kat geç gelecek, stoku erken tamamla.', w: 2 },
    { id: 'family', n: 'Bayram Günü', d: 'Kalabalık aileler: masalar dörder dörder dolacak.', w: 1 },
    { id: 'influencer', n: 'Fenomen Ziyareti', d: 'Telefonuyla çeken biri var. Memnun kalırsa yarın kalabalık.', w: 1 },
  ];
  D.NAME_IDEAS = ['Fred Lokantası', 'Köşe Mutfak', 'Lezzet Durağı', 'Sıcak Tabak', 'Mahalle Sofrası', 'Dostlar Lokantası', 'Tadında Mutfak', 'Güler Yüz Lokantası'];
  D.OSK_L = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H', 'I', 'İ', 'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P', 'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z', "'", '&', '-'];
  D.OSK_ACT = ['Sil', 'Boşluk', 'Temizle', 'Bitti'];

  // müşteri yorumları: gün sonu istatistiklerine göre seçilir
  D.REVIEWS = {
    great: ['Köfteler tam kıvamında, servis şimşek gibi.', 'Garsonlar güler yüzlü, yemekler sıcak geldi.', 'Mahallenin en iyisi, tartışmaya gerek yok.', 'Fiyat performans çok iyi, tekrar geleceğim.', 'Lahmacunu incecik, tam istediğim gibi.'],
    slow: ['Yemek güzel ama çok bekledik.', 'Siparişi almaları uzun sürdü.', 'Kalabalıkta biraz dağılıyorlar.'],
    dirty: ['Masa yapış yapıştı, keyfim kaçtı.', 'Bez kokuyordu, oturduğumuz masa da.', 'Temizliğe biraz daha özen lazım.'],
    angry: ['Yarım saat bekleyip kalktık.', 'Siparişimiz hiç gelmedi.'],
    online: ['Paket sıcacık geldi, kurye de çok kibardı.', 'Paket geç çıktı, kurye kapıda bekledi.'],
  };

  // ---------- haritalar ----------
  // # mutfak duvarı, h salon duvarı, w pencereli duvar, g çit, r korkuluk
  // . mutfak zemini, , salon zemini, ; bahçe, : üst kat, _ teras
  // a..q malzeme kasaları (CRATE_ORDER), O ocak, R fritöz, I taş fırın, U çorba kazanı, K kesme tahtası
  // S evye, M bulaşık makinesi, D tabaklık, Q çöp, W sipariş bilgisayarı, P paket tezgahı, C tezgah
  // X servis penceresi, V bulaşık penceresi, H paket rafı, + mutfak kapısı, Z kıyafet dolabı, k teslimat kapısı
  // G bardaklar, A ayran makinesi, N limonata makinesi, T çay ocağı, f içecek dolabı, J temizlik dolabı, L kasa ve telefon
  // Y merdiven, B bahçe kapısı, E giriş, ! arka avlu kapısı, @ radyo
  // ~ avlu taşı, = bank, * ayaklı kül tablası
  D.AREAS = [
    {
      id: 0, n: 'Zemin Kat', short: 'Zemin', floor: ',',
      map: [
        '#abcdefghijkl#hhGANTfJ@hwwhYYh',
        'm............X,,,,,,,,,,,,,,,h',
        'n............X,,,,,,,,,,,,,,,h',
        'W............X,,,,,,,,,,,,,,,w',
        '#..OOOOCRRR..X,,,,,,,,,,,,,,,w',
        'U..OOCCCCC...X,,,,,,,,,,,,,,,h',
        'U............V,,,,,,,,,,,,,,,h',
        'U..KCKCKCK...X,,,,,,,,,,,,,,,B',
        '!..CCCCCCK...X,,,,,,,,,,,,,,,B',
        'S............+,,,,,,,,,,,,,,,h',
        'S............+,,,,,,,,,,,,,,,w',
        'M..IICPPC....#,,,,,,,,,,,,,,,w',
        'D............H,,,,,,,,,,,,,,,h',
        'D............H,,,,,,,,,,,,,,,h',
        '#opqQCC#k#ZZ##hhLhhhhhhhEEhhhh',
      ],
      div: 13, // mutfak ile salon arasındaki duvar sütunu
      tables: [[16, 3, 2], [20, 3, 2], [16, 7, 4], [24, 3, 2], [21, 7, 4], [25, 7, 2], [16, 10, 2], [20, 10, 2], [24, 10, 2], [27, 4, 2]],
      queue: [[24, 13], [22, 13], [20, 13], [18, 13]],
      entry: [[24, 15], [25, 15]],
      reserve: [[14, 1, 14, 13], [15, 1, 21, 1], [26, 1, 28, 1], [28, 7, 28, 8], [17, 12, 27, 13], [15, 13, 17, 13]],
      spawns: [[2, 2], [11, 2], [2, 10], [11, 10]],
      waiterSpawns: [[15, 5], [18, 5], [23, 5], [26, 9]],
      posters: [[15, 0], [23, 0], [26, 0], [29, 5], [29, 9]],
    },
    {
      id: 1, n: 'Bahçe', short: 'Bahçe', floor: ';', outdoor: true,
      map: [
        'hggggggggggggggggggggggg',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'J;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'B;;;;;;;;;;;;;;;;;;;;;;g',
        'B;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'h;;;;;;;;;;;;;;;;;;;;;;g',
        'hggggggggggggggggggggggg',
      ],
      tables: [[5, 3, 4], [10, 3, 4], [5, 7, 4], [10, 7, 4], [15, 3, 4], [15, 7, 4], [20, 3, 4], [20, 7, 4], [5, 11, 4], [10, 11, 4], [15, 11, 4], [20, 11, 4]],
      reserve: [[1, 1, 3, 13]],
      posters: [],
    },
    {
      id: 2, n: '1. Kat', short: '1. Kat', floor: ':',
      map: [
        'hhYYhhhwwhhJhhwwhhhYYhhh',
        'h::::::::::::::::::::::h',
        'h::::::::::::::::::::::h',
        'h::::::::::::::::::::::w',
        'h::::::::::::::::::::::w',
        'h::::::::::::::::::::::h',
        'h::::::::::::::::::::::h',
        'w::::::::::::::::::::::h',
        'w::::::::::::::::::::::h',
        'h::::::::::::::::::::::w',
        'h::::::::::::::::::::::w',
        'h::::::::::::::::::::::h',
        'h::::::::::::::::::::::h',
        'h::::::::::::::::::::::h',
        'hhhhhhhhhhhhhhhhhhhhhhhh',
      ],
      tables: [[4, 4, 2], [8, 3, 2], [5, 7, 4], [10, 7, 4], [12, 4, 2], [16, 3, 2], [15, 7, 4], [20, 7, 4], [5, 11, 4], [10, 11, 4], [15, 11, 4], [20, 11, 4], [20, 4, 2], [8, 13, 2]],
      reserve: [[1, 1, 4, 1], [10, 1, 12, 1], [18, 1, 22, 1]],
      posters: [[5, 0], [13, 0], [17, 0], [0, 4], [23, 6]],
    },
    {
      id: 3, n: 'Teras', short: 'Teras', floor: '_', outdoor: true, terrace: true,
      map: [
        'hhYYhhhhhhhhrrrrrrrrrrrr',
        'h______________________r',
        'h______________________r',
        'h______________________r',
        'h______________________r',
        'J______________________r',
        'h______________________r',
        'h______________________r',
        'h______________________r',
        'h______________________r',
        'h______________________r',
        'h______________________r',
        'h______________________r',
        'h______________________r',
        'hrrrrrrrrrrrrrrrrrrrrrrr',
      ],
      tables: [[4, 3, 2], [8, 3, 2], [5, 7, 4], [10, 7, 4], [12, 3, 2], [16, 3, 2], [15, 7, 4], [20, 7, 4], [20, 3, 2], [5, 11, 4], [10, 11, 4], [15, 11, 4], [20, 11, 4], [8, 13, 2], [12, 13, 2], [16, 13, 2]],
      reserve: [[1, 1, 4, 1], [1, 4, 2, 6]],
      posters: [],
    },
    {
      // mutfağın sol duvarındaki kapıdan çıkılan dar avlu: mola, sigara ve nefes alma yeri.
      // Ekranda mutfağın hemen soluna yapışık çizilir, ayrı bir bölme açmaz.
      id: 4, n: 'Arka Avlu', short: 'Avlu', floor: '~', outdoor: true, yard: true,
      map: [
        'g==',
        'g~~',
        'g~~',
        'g~~',
        'g~~',
        'g~~',
        '*~~',
        'g~~',
        'g~~',
        'g~~',
        'g~~',
        'g~~',
        'g~~',
        'g~~',
        'ggg',
      ],
      tables: [],
      reserve: [],
      posters: [],
      // molacıların durduğu yerler: bank önü, kül tablası yanı ve duvar dibi
      spots: [[1, 1], [2, 1], [1, 6], [1, 3], [2, 4], [1, 10], [2, 11]],
    },
  ];
  // geçitler: [alan, x, y] geçidin kendisi (duvardaki merdiven/kapı) → karşı taraf
  D.PORTALS = [
    { a: [0, 27, 0], b: [2, 19, 0] }, { a: [0, 28, 0], b: [2, 20, 0] },
    { a: [0, 29, 7], b: [1, 0, 7] }, { a: [0, 29, 8], b: [1, 0, 8] },
    { a: [2, 2, 0], b: [3, 2, 0] }, { a: [2, 3, 0], b: [3, 3, 0] },
    // avlu kapısı mutfağın sol duvarında; avlunun kendi duvarı yok, karşı taraf avlunun en sağ sütunu
    { a: [0, 0, 8], b: [4, 3, 8], fb: [2, 8] },
  ];
  D.YARD = 4;
  D.AREA_UP = { 1: 'garden', 2: 'floor1', 3: 'floor2' };

  // ---------- zaman ----------
  D.OPEN_H = 11; D.CLOSE_H = 23; D.LAST_SEAT_H = 22.25;
  // hikayede çalışma saatleri telefondan seçilir; 25 gece 01.00 demek
  D.OPEN_OPTS = [8, 9, 10, 11, 12];
  D.CLOSE_OPTS = [21, 22, 23, 24, 25];
  D.lastSeat = (close) => close - 0.75;
  // saat başına müşteri yoğunluğu: öğle ve akşam yemeği tepeleri, gece sonuna doğru söner
  D.rush = (h) => {
    const gs = (m, s) => Math.exp(-((h - m) * (h - m)) / (2 * s * s));
    // sabah kahvaltısı küçük bir tepe, öğle ve akşam büyük tepeler, gece yarısına doğru söner
    let v = 0.32 + 0.38 * gs(9.4, 0.8) + 1.0 * gs(13.1, 1.05) + 0.28 * gs(16.2, 1.3) + 1.2 * gs(19.6, 1.35);
    v *= 0.75 + 0.25 * Math.min(1, Math.max(0, (h - 9.6) / 0.8));
    if (h > 21.2) v *= Math.max(0.16, 1 - (h - 21.2) * 0.55);
    // gece kuşları: geç kapanan dükkana gece yarısı birkaç masa gelir
    v += 0.2 * gs(23.8, 0.9);
    return v;
  };

  // ---------- tabak ve tarif kuralları ----------
  // hazır mı: doğranacak doğrandı, pişecek pişti, fırın hamuru fırından çıktı
  D.isReady = (it) => {
    if (!it || it.type !== 'ing') return false;
    const d = D.ING[it.kind];
    if (d.soup) return true;
    if (d.base) return it.state === 'baked';
    if (d.fry) return it.state === 'cooked';
    if (d.chop) return it.state === 'chopped';
    if (d.cook) return it.state === 'cooked';
    return it.state !== 'burnt';
  };
  D.newIng = (kind, by) => ({ type: 'ing', kind, state: D.ING[kind].soup ? 'cooked' : 'raw', prog: 0, cook: 0, top: [], by: new Set(by != null ? [by] : []) });
  D.newPlate = () => ({ type: 'plate', items: [], by: new Set() });
  const baseKey = (it) => it.kind + '|' + it.top.slice().sort().join(',');
  D.match = (pl, menu) => {
    if (!pl || pl.type !== 'plate' || !pl.items.length) return null;
    const list = menu || D.RECIPES;
    if (pl.items.length === 1 && D.ING[pl.items[0].kind].base) {
      const k = baseKey(pl.items[0]);
      return list.find((r) => r.key === k) || null;
    }
    const ks = pl.items.map((i) => i.kind);
    return list.find((r) => r.parts && r.parts.length === ks.length && r.parts.every((k) => ks.includes(k))) || null;
  };
  D.canAdd = (pl, it, menu) => {
    if (!D.isReady(it)) return false;
    const list = menu || D.RECIPES;
    if (D.ING[it.kind].base) return !pl.items.length && list.some((r) => r.key === baseKey(it));
    const ks = pl.items.map((i) => i.kind);
    if (ks.includes(it.kind) || (ks.length && D.ING[ks[0]].base)) return false;
    const nk = ks.concat([it.kind]);
    return list.some((r) => r.parts && nk.every((k) => r.parts.includes(k)));
  };
  // hamurun üstüne konabilecekler
  D.canTop = (base, it, menu) => {
    if (!base || !D.ING[base.kind].base || base.state !== 'raw') return false;
    if (!it || it.type !== 'ing' || !D.ING[it.kind].top || base.top.includes(it.kind)) return false;
    const nk = base.top.concat([it.kind]);
    return (menu || D.RECIPES).some((r) => r.base === base.kind && nk.every((k) => r.top.includes(k)));
  };
  // bir tarifin adım adım yapılışı (tarif paneli için)
  D.steps = (r) => {
    if (r.base) {
      const out = [{ k: r.base, t: 'Hamuru tezgaha koy' }];
      for (const k of r.top) out.push({ k, t: D.ING[k].n + ' ekle' });
      out.push({ k: 'oven', t: 'Taş fırında pişir' });
      return out;
    }
    return r.parts.map((k) => {
      const d = D.ING[k];
      const t = d.soup ? (k === 'soup_t' ? 'Kazana 2 doğranmış domates' : 'Kazana 2 mercimek') : d.fry ? 'Doğra, fritözde kızart' : d.chop ? 'Tahtada doğra' : d.cook ? 'Ocakta pişir' : 'Kasadan al';
      return { k, t };
    });
  };

  // ---------- radyo ----------
  // Fred FM oyunun kendi müziği, internetsiz çalar. Diğerleri radyoların herkese açık canlı yayını.
  D.RADIO = [
    { id: 'off', n: 'Radyo Kapalı', d: 'Salonda sadece sohbet' },
    { id: 'fred', n: 'Fred FM', d: 'Lokantanın kendi müziği, internetsiz', local: true },
    { id: 'powerturk', n: 'Power Türk', d: 'Türkçe pop', url: 'https://listen.powerapp.com.tr/powerturk/mpeg/icecast.audio' },
    { id: 'taptaze', n: 'Power Türk Taptaze', d: 'Yeni çıkan Türkçe şarkılar', url: 'https://listen.powerapp.com.tr/powerturktaptaze/mpeg/icecast.audio' },
    { id: 'akustik', n: 'Power Türk Akustik', d: 'Sakin, akustik Türkçe pop', url: 'https://listen.powerapp.com.tr/powerturkakustik/mpeg/icecast.audio' },
    { id: 'slow', n: 'Power Türk Slow', d: 'Yavaş Türkçe şarkılar', url: 'https://listen.powerapp.com.tr/powerturkslow/mpeg/icecast.audio' },
    { id: 'super', n: 'Süper FM', d: 'Türkçe pop ve sevilenler', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/SUPER_FM.mp3' },
    { id: 'joyturk', n: 'Joy Türk', d: 'Türkçe aşk şarkıları', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/JOY_TURK.mp3' },
    { id: 'metro', n: 'Metro FM', d: 'Yabancı pop', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/METRO_FM.mp3' },
    { id: 'virgin', n: 'Virgin Radio', d: 'Yabancı hitler', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/VIRGIN_RADIO.mp3' },
  ];
  D.RID_RADIO = {};
  D.RADIO.forEach((r) => (D.RID_RADIO[r.id] = r));

  // ---------- mola ----------
  D.BREAK_T = 7; // bir sigara ne kadar sürer (sn)
  D.BREAK_LINES = ['Oh be, rahatladım', 'Bu molaya ihtiyacım vardı', 'Nefes aldım ya', 'Hadi, işe dönüyoruz', 'Kafam yerine geldi', 'Şimdi tam oldu'];
  D.TIRED_LINES = ['Yoruldum, bir mola lazım', 'Ayaklarım koptu', 'Beş dakika nefes alsam'];

  K.ready = true;
})();
