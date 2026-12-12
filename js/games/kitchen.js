/* Mutfak Kaosu: aşçılar mutfakta pişirir, garsonlar salonda servis yapar, lokanta birlikte ayakta kalır */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, C = FG.Char;
  const W = 1920, H = 1080, TAU = Math.PI * 2, INK = '#1b1e2e';
  const TS = 72, OX = 24, OY = 132, MW = 26, MH = 13;
  const DIV = 12; // mutfak ile salon arasındaki duvar sütunu

  // # mutfak duvarı, h salon duvarı, . mutfak zemini, , salon zemini, C tezgah, c bar tezgahı
  // T domates, L marul, B ekmek, Y peynir, M köfte, P patates, F balık (kasalar)
  // K kesme tahtası, O ocak, R fritöz, U tencere, S lavabo, D tabaklık, Q çöp
  // X servis tezgahı, V bulaşık penceresi, + kapı, Z kıyafet dolabı, E giriş
  // G bardaklar, A ayran makinesi, N limonata makinesi
  // W sipariş bilgisayarı, J temizlik dolabı (sprey + sarı bez), k teslimat kapısı
  const MAP = [
    '#TLBYMPFWOOR#hGANcJhhhhhhh',
    '#...........X,,,,,,,,,,,,h',
    'U...........X,,,,,,,,,,,,h',
    'U...........X,,,,,,,,,,,,h',
    '#..CKCKC....#,,,,,,,,,,,,h',
    'S..CCCCC....#,,,,,,,,,,,,h',
    'S...........V,,,,,,,,,,,,h',
    'D...........#,,,,,,,,,,,,h',
    '#..CKCCC....#,,,,,,,,,,,,h',
    '#...........+,,,,,,,,,,,,h',
    '#...........+,,,,,,,,,,,,h',
    '#...........#,,,,,,,,,,,,h',
    '#CCCQCC#k#ZZ#hhhhhhhhhEEhh',
  ];
  const TABLES = [
    { x: 15, y: 3, seats: 2 }, { x: 19, y: 3, seats: 2 }, { x: 23, y: 3, seats: 2 },
    { x: 15, y: 7, seats: 2 }, { x: 19, y: 7, seats: 2 }, { x: 22, y: 7, seats: 4 },
  ];
  const QUEUE = [[23, 11], [21, 11], [19, 11], [17, 11]];
  const DECOR = [[24, 1], [13, 4]];
  const PAINT = { 19: 0, 22: 1 };
  const SPAWNS = [[4, 2], [8, 2], [4, 10], [8, 10]];
  const CRATE = { T: 'tomato', L: 'lettuce', B: 'bun', Y: 'cheese', M: 'meat', P: 'potato', F: 'fish' };
  const ST_TYPE = { C: 'counter', c: 'bar', K: 'board', O: 'stove', R: 'fryer', U: 'pot', S: 'sink', D: 'rack', Q: 'trash', X: 'pass', V: 'return', Z: 'wardrobe', G: 'glass', A: 'ayran', N: 'lemon', W: 'pc', J: 'cabinet', k: 'backdoor' };
  const CHEF_ONLY = new Set(['crate', 'board', 'stove', 'fryer', 'pot', 'sink', 'rack', 'pc']);
  const WAITER_ONLY = new Set(['glass', 'ayran', 'lemon', 'bar', 'cabinet']);
  const ST_NAME = {
    counter: 'Tezgah', bar: 'Bar Tezgahı', board: 'Kesme Tahtası', stove: 'Ocak', fryer: 'Fritöz', pot: 'Çorba Tenceresi', sink: 'Lavabo', rack: 'Tabaklık',
    trash: 'Çöp', pass: 'Servis Tezgahı', return: 'Bulaşık Penceresi', wardrobe: 'Kıyafet Dolabı', glass: 'Bardaklar', ayran: 'Ayran Makinesi', lemon: 'Limonata Makinesi',
    pc: 'Sipariş Bilgisayarı', cabinet: 'Temizlik Dolabı', backdoor: 'Teslimat Kapısı',
  };
  const PASS_ROWS = [1, 2, 3];
  const RETURN_SPOT = [13, 6];
  const DOOR_K = [8, 12];

  // ---------- malzemeler ve tarifler ----------
  const ING = {
    tomato: { n: 'Domates', chop: true },
    lettuce: { n: 'Marul', chop: true },
    bun: { n: 'Ekmek' },
    cheese: { n: 'Peynir' },
    meat: { n: 'Köfte', cook: true },
    potato: { n: 'Patates', chop: true, fry: true },
    fish: { n: 'Balık', cook: true },
    soup: { n: 'Çorba' },
  };
  const RECIPES = [
    { id: 'salad', n: 'Salata', parts: ['lettuce', 'tomato'], price: 45, day: 1 },
    { id: 'burger', n: 'Hamburger', parts: ['bun', 'meat'], price: 60, day: 1 },
    { id: 'fries', n: 'Patates Kızartması', parts: ['potato'], price: 35, day: 2 },
    { id: 'cburger', n: 'Peynirli Burger', parts: ['bun', 'meat', 'cheese'], price: 75, day: 3 },
    { id: 'soup', n: 'Domates Çorbası', parts: ['soup'], price: 40, day: 3 },
    { id: 'fish', n: 'Izgara Balık', parts: ['fish', 'lettuce'], price: 95, day: 4 },
    { id: 'full', n: 'Tam Burger', parts: ['bun', 'meat', 'lettuce', 'tomato'], price: 90, day: 5 },
  ];
  const DRINKS = { ayran: { n: 'Ayran', price: 15, day: 1 }, lemon: { n: 'Limonata', price: 20, day: 2 } };
  const RID = {};
  RECIPES.forEach((r) => (RID[r.id] = r));
  const CHOP_T = 1.6, COOK_T = 6, BURN_T = 14, FRY_T = 5, FRY_BURN = 12.5, SOUP_T = 9, WASH_T = 1.25, POUR_T = 1.3, WIPE_T = 1.3, RINSE_T = 1.4;

  // ---------- stok ve tedarik ----------
  const KINDS = ['tomato', 'lettuce', 'bun', 'cheese', 'meat', 'potato', 'fish'];
  const UNIT = { tomato: 3, lettuce: 2, bun: 2, cheese: 3, meat: 6, potato: 2, fish: 8 }; // tane fiyatı
  const PACK = 5;
  const DELIVERY_T = 10;

  // Gün sonu dükkanı: aynı para hem malzemeye hem geliştirmeye gider
  const SHOP = [
    { id: 'knife', n: 'Keskin Bıçak', d: 'Doğrama %40 hızlanır.', price: 120, icon: 'knife' },
    { id: 'stove', n: 'Güçlü Ocak', d: 'Pişirme ve kızartma %30 hızlanır.', price: 180, icon: 'flame' },
    { id: 'soap', n: 'Bulaşık Deterjanı', d: 'Yıkama iki kat hızlanır.', price: 90, icon: 'drop' },
    { id: 'plates', n: 'Tabak Takımı', d: 'Tabaklığa 4 temiz tabak eklenir.', price: 80, icon: 'plate' },
    { id: 'chopper', n: 'Doğrama Makinesi', d: 'Tahtaya bırakılan malzeme kendi kendine doğranır.', price: 240, icon: 'r_chop' },
    { id: 'shoes', n: 'Rahat Ayakkabı', d: 'Herkes %15 daha hızlı yürür.', price: 100, icon: 'boot' },
    { id: 'music', n: 'Fon Müziği', d: 'Müşteriler %20 daha sabırlı bekler.', price: 110, icon: 'note' },
    { id: 'decor', n: 'Saksı Çiçekleri', d: 'Yarım yıldız ve %10 daha fazla sabır.', price: 70, icon: 'flower' },
    { id: 'menu', n: 'Resimli Menü', d: 'Müşteriler iki kat hızlı sipariş verir.', price: 90, icon: 'book' },
    { id: 'tips', n: 'Bahşiş Kavanozu', d: 'Bahşişler %35 artar.', price: 120, icon: 'coin' },
    { id: 'depot', n: 'Büyük Depo', d: 'Kasalar 10 yerine 16 malzeme alır.', price: 150, icon: 'crate' },
    { id: 'auto', n: 'Otomatik Sipariş', d: 'Azalan malzeme kendiliğinden sipariş edilir.', price: 220, icon: 'r_pc' },
    { id: 'dishbot', n: 'Bulaşık Robotu', d: 'Kirli tabakları pencereden alır, kendisi yıkar.', price: 350, icon: 'r_dish' },
    { id: 'cleanbot', n: 'Temizlik Robotu', d: 'Boşalan masaları toplar, sprey sıkıp siler.', price: 320, icon: 'r_clean' },
    { id: 'waiterbot', n: 'Robot Garson', d: 'Hazır tabakları masaya taşır, hesabı toplar.', price: 600, icon: 'r_waiter' },
    { id: 'restock', n: 'Depoyu Doldur', d: 'Bütün kasalar ağzına kadar dolar.', price: 0, icon: 'crate', repeat: true },
  ];
  const SHOP_ID = {};
  SHOP.forEach((u) => (SHOP_ID[u.id] = u));

  // ---------- hikaye modu ----------
  const SAVE_KEY = 'fg.kitchen.story.1';
  const TOUR_KEY = 'fg.kitchen.tour';
  const loadSave = () => {
    try {
      const d = JSON.parse(localStorage.getItem(SAVE_KEY));
      return d && d.v === 1 && typeof d.name === 'string' && d.day >= 1 ? d : null;
    } catch (e) { return null; }
  };
  const writeSave = (d) => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); return true; } catch (e) { return false; } };
  const STORY = [
    'Dükkanın ilk günü. Mahalle merak ediyor, ilk müşterileri güler yüzle karşıla.',
    'Fritöz kuruldu. Menüde artık patates kızartması ve limonata var.',
    'Peynirli burger ve domates çorbası menüye girdi. Çorba için tencereye 2 doğranmış domates.',
    'Balıkçı Hasan sabah taze balık bıraktı. Izgara balık menüde.',
    'Adın mahallede duyuldu. Tam burger günü, kapı hiç durmayacak.',
    'Hafta sonu kalabalığı. Masaları temiz tut, yorumlar ona göre gelecek.',
    'Bir yemek yazarının uğrayacağı söyleniyor. Bugün her tabak özenle çıksın.',
  ];
  const STORY_MORE = [
    'Yeni bir gün. Kasalara göz at, eksik malzemeyi erkenden sipariş et.',
    'Bugün yağmur var. Gelen herkes sıcak bir tabak istiyor.',
    'Maç akşamı. Salon erken dolacak, garsonlar hazır olsun.',
    'Komşu esnaf öğle arasında uğrayacak. Hızlı servis bekliyorlar.',
    'Okulların tatil günü. Kalabalık aileler masa bekleyecek.',
    'Mahallede festival var. Yorgun ama aç bir kalabalık geliyor.',
  ];
  const NAME_IDEAS = ['Fred Lokantası', 'Köşe Mutfak', 'Lezzet Durağı', 'Sıcak Tabak', 'Mahalle Sofrası', 'Dostlar Lokantası', 'Tadında Mutfak', 'Güler Yüz Lokantası'];
  const OSK_L = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H', 'I', 'İ', 'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P', 'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z', "'", '&', '-'];
  const OSK_ACT = ['Sil', 'Boşluk', 'Temizle', 'Bitti'];

  // ---------- mutfak turu ----------
  const TOUR = [
    { r: [[1, 0, 7, 0]], t: 'Malzeme Kasaları', d: 'Malzemeyi buradan alırsın. Kasanın üstündeki sayı içeride kaç tane kaldığını gösterir.' },
    { r: [[8, 0, 8, 0]], t: 'Sipariş Bilgisayarı', d: 'Malzeme azalınca buradan sipariş ver. Tedarikçi arka kapıdan girip kasaları doldurur.' },
    { r: [[4, 4, 4, 4], [6, 4, 6, 4], [4, 8, 4, 8]], t: 'Kesme Tahtaları', d: 'Domates, marul ve patatesi tahtaya koy. B tuşunu basılı tutup doğra.' },
    { r: [[9, 0, 10, 0]], t: 'Ocak', d: 'Köfte ve balık burada pişer. Pişince hemen al, bekletirsen yanar.' },
    { r: [[11, 0, 11, 0]], t: 'Fritöz', d: 'Doğranmış patatesi buraya koy, kızarınca tabağa al.' },
    { r: [[0, 2, 0, 3]], t: 'Çorba Tencereleri', d: 'İki doğranmış domates at, çorba kendi pişer. Boş bir tabakla gelip al.' },
    { r: [[0, 7, 0, 7], [0, 5, 0, 6]], t: 'Tabaklık ve Lavabo', d: 'Temiz tabak tabaklıktan alınır. Kirli tabaklar lavaboda B basılı tutularak yıkanır.' },
    { r: [[12, 1, 12, 3]], t: 'Servis Tezgahı', d: 'Hazır tabağı buraya bırak. Garson salon tarafından alıp masaya götürür.' },
    { r: [[10, 12, 11, 12]], t: 'Kıyafet Dolabı', d: 'Aşçı ile garson arasında burada geçiş yapılır. Önlükle salona çıkılmaz.' },
    { r: [[17, 11, 24, 11]], t: 'Kapı', d: 'Gelen müşterinin yanına git, A ile boş bir masaya götür. Yer yoksa Y ile sıraya geri gönder.' },
    { r: [[14, 3, 16, 3], [18, 3, 20, 3], [22, 3, 24, 3], [14, 7, 16, 7], [18, 7, 20, 7], [22, 6, 23, 8]], t: 'Masalar', d: 'Siparişi masada al. Yemeği ve içeceği götür, müşteri kalkınca hesabı topla.' },
    { r: [[14, 0, 16, 0]], t: 'İçecekler', d: 'Bardak al, ayran ya da limonata makinesine koy. Dolunca masaya götür.' },
    { r: [[18, 0, 18, 0]], t: 'Temizlik Dolabı', d: 'Boşalan masanın tabaklarını topla. Sonra sprey sık, sarı bezle sil. Bez kokmadan dolapta durula.' },
    { r: [[12, 6, 12, 6]], t: 'Bulaşık Penceresi', d: 'Garson kirli tabakları buraya bırakır, aşçı içeriden alıp lavaboya taşır.' },
    { r: [], t: 'Tarif Defteri', d: 'Y tuşunu basılı tut: bütün tarifler ve yapılışları ekrana gelir. Hadi, kapıları açalım!' },
  ];

  const isReady = (it) => {
    if (!it || it.type !== 'ing') return false;
    const d = ING[it.kind];
    if (d.fry) return it.state === 'cooked';
    if (d.chop) return it.state === 'chopped';
    if (d.cook) return it.state === 'cooked';
    return it.state !== 'burnt';
  };
  const newIng = (kind, by) => ({ type: 'ing', kind, state: kind === 'soup' ? 'cooked' : 'raw', prog: 0, cook: 0, by: new Set(by != null ? [by] : []) });
  const newPlate = () => ({ type: 'plate', items: [], by: new Set() });
  function matchRecipe(pl, menu) {
    if (!pl || pl.type !== 'plate' || !pl.items.length) return null;
    const ks = pl.items.map((i) => i.kind);
    return (menu || RECIPES).find((r) => r.parts.length === ks.length && r.parts.every((k) => ks.includes(k))) || null;
  }
  function canAdd(pl, it, menu) {
    if (!isReady(it)) return false;
    const ks = pl.items.map((i) => i.kind);
    if (ks.includes(it.kind)) return false;
    const nk = ks.concat([it.kind]);
    return (menu || RECIPES).some((r) => nk.every((k) => r.parts.includes(k)));
  }
  const tc = (t) => OX + (t + 0.5) * TS;
  const tr = (t) => OY + (t + 0.5) * TS;
  const tileOf = (v, o) => Math.floor((v - o) / TS);

  // =========================================================
  // Yiyecek çizimleri
  // =========================================================
  function E(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function fl(g, c) { g.fillStyle = c; g.fill(); }
  function st(g, lw, c) { g.lineWidth = lw; g.strokeStyle = c || INK; g.stroke(); }
  const LW = (s) => Math.max(1, s * 0.055);

  function tomato(g, x, y, s, state) {
    const lw = LW(s);
    if (state === 'chopped') {
      const r = s * 0.21;
      for (const [dx, dy] of [[-0.24, 0.1], [0.24, 0.12], [0, -0.14]]) {
        const cx = x + dx * s, cy = y + dy * s;
        E(g, cx, cy, r, r * 0.9); fl(g, '#d8352c'); st(g, lw);
        E(g, cx, cy, r * 0.74, r * 0.66); fl(g, '#ff7a64');
        for (let k = 0; k < 3; k++) {
          const a = (k * TAU) / 3 + 0.5;
          E(g, cx + Math.cos(a) * r * 0.38, cy + Math.sin(a) * r * 0.34, r * 0.19, r * 0.12, a); fl(g, '#ffdca8');
        }
      }
      return;
    }
    const r = s * 0.4;
    E(g, x, y + r * 0.08, r, r * 0.88); fl(g, '#e8443a'); st(g, lw);
    E(g, x + r * 0.2, y + r * 0.42, r * 0.62, r * 0.32); fl(g, 'rgba(140,20,20,0.22)');
    E(g, x - r * 0.42, y - r * 0.25, r * 0.22, r * 0.13, -0.6); fl(g, 'rgba(255,255,255,0.7)');
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.15 : r * 0.46;
      g.lineTo(x + Math.cos(a) * rr, y - r * 0.68 + Math.sin(a) * rr * 0.55);
    }
    g.closePath(); fl(g, '#3fa34d'); st(g, lw * 0.8);
    g.beginPath(); g.moveTo(x, y - r * 0.76); g.lineTo(x + r * 0.12, y - r * 1.05); st(g, lw * 1.4, '#2d7a38');
  }
  function leaf(g, cx, cy, r, rot, c, lw) {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * TAU, rr = r * (0.8 + 0.2 * Math.sin(i * 2.6));
      g.lineTo(Math.cos(a) * rr * 1.25, Math.sin(a) * rr * 0.78);
    }
    g.closePath(); fl(g, c); st(g, lw);
    g.beginPath(); g.moveTo(-r * 0.95, 0); g.lineTo(r * 0.95, 0); st(g, lw * 0.8, '#eaf8d4');
    g.restore();
  }
  function lettuce(g, x, y, s, state) {
    const lw = LW(s);
    if (state === 'chopped') {
      const r = s * 0.17;
      leaf(g, x - s * 0.18, y + s * 0.08, r, 0.4, '#4fae4a', lw);
      leaf(g, x + s * 0.17, y + s * 0.1, r, -0.5, '#6cc35a', lw);
      leaf(g, x - s * 0.02, y - s * 0.12, r, 0.1, '#8fd66a', lw);
      leaf(g, x + s * 0.12, y - s * 0.03, r * 0.85, 1.2, '#4fae4a', lw);
      return;
    }
    const r = s * 0.42;
    for (const [dx, dy, k] of [[-0.48, 0.12, 0.55], [0.48, 0.12, 0.55], [0, 0.3, 0.58], [-0.3, -0.26, 0.5], [0.3, -0.26, 0.5]]) {
      E(g, x + dx * r, y + dy * r, k * r, k * r * 0.86); fl(g, '#4aa64a'); st(g, lw);
    }
    E(g, x, y, r * 0.58, r * 0.5); fl(g, '#9bd86a'); st(g, lw * 0.8);
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -0.3 + (i * TAU) / 5;
      g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.7);
    }
    st(g, lw * 0.7, '#dff3c4');
  }
  function bun(g, x, y, s) {
    const lw = LW(s), w = s * 0.44;
    FX.rr(g, x - w, y + s * 0.02, w * 2, s * 0.2, s * 0.08); fl(g, '#dc9b52'); st(g, lw);
    g.beginPath();
    g.moveTo(x - w, y + s * 0.04);
    g.bezierCurveTo(x - w, y - s * 0.42, x + w, y - s * 0.42, x + w, y + s * 0.04);
    g.closePath(); fl(g, '#eeab5c'); st(g, lw);
    E(g, x - w * 0.4, y - s * 0.2, w * 0.28, s * 0.06, -0.3); fl(g, 'rgba(255,255,255,0.35)');
    g.fillStyle = '#fff3d6';
    for (const [dx, dy] of [[-0.45, -0.05], [-0.1, -0.2], [0.25, -0.1], [0.5, -0.02], [0.05, 0.0]]) {
      E(g, x + dx * w, y + dy * s, s * 0.035, s * 0.02, dx); g.fill();
    }
  }
  function meat(g, x, y, s, state) {
    const lw = LW(s);
    const col = state === 'burnt' ? '#2b2422' : state === 'cooked' ? '#8c4a2a' : '#ef8a84';
    E(g, x, y, s * 0.38, s * 0.27); fl(g, col); st(g, lw);
    if (state === 'raw') {
      g.fillStyle = '#ffd3cd';
      for (let i = 0; i < 7; i++) { E(g, x + Math.cos(i * 2.3) * s * 0.22, y + Math.sin(i * 1.7) * s * 0.14, s * 0.03, s * 0.022); g.fill(); }
    } else if (state === 'cooked') {
      g.beginPath();
      for (let i = -1; i <= 1; i++) { g.moveTo(x - s * 0.22, y + i * s * 0.09 - s * 0.04); g.lineTo(x + s * 0.22, y + i * s * 0.09 + s * 0.04); }
      st(g, lw * 1.1, '#552815');
      E(g, x - s * 0.12, y - s * 0.12, s * 0.12, s * 0.05, -0.2); fl(g, 'rgba(255,255,255,0.2)');
    } else {
      g.beginPath(); g.moveTo(x - s * 0.15, y - s * 0.05); g.lineTo(x, y + s * 0.04); g.lineTo(x + s * 0.18, y - s * 0.06); st(g, lw, '#5d5550');
    }
  }
  function cheese(g, x, y, s) {
    const lw = LW(s);
    g.beginPath();
    g.moveTo(x - s * 0.36, y + s * 0.2); g.lineTo(x + s * 0.36, y + s * 0.2); g.lineTo(x + s * 0.36, y - s * 0.04); g.lineTo(x - s * 0.3, y - s * 0.24);
    g.closePath(); fl(g, '#ffcf3d'); st(g, lw);
    g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.24); g.lineTo(x + s * 0.36, y - s * 0.04); g.lineTo(x + s * 0.26, y - s * 0.12); g.lineTo(x - s * 0.32, y - s * 0.3); g.closePath(); fl(g, '#ffe27a'); st(g, lw * 0.8);
    g.fillStyle = '#e6a91f';
    for (const [dx, dy, r] of [[-0.12, 0.06, 0.06], [0.16, 0.08, 0.05], [0.02, -0.06, 0.04]]) { E(g, x + dx * s, y + dy * s, r * s, r * s * 0.8); g.fill(); }
  }
  function potato(g, x, y, s, state) {
    const lw = LW(s);
    if (state === 'raw') {
      E(g, x, y, s * 0.38, s * 0.27, -0.2); fl(g, '#c8975a'); st(g, lw);
      g.fillStyle = '#8c6235';
      for (const [dx, dy] of [[-0.15, -0.05], [0.12, 0.08], [0.2, -0.1], [-0.05, 0.12]]) { E(g, x + dx * s, y + dy * s, s * 0.03, s * 0.02); g.fill(); }
      E(g, x - s * 0.15, y - s * 0.12, s * 0.1, s * 0.04, -0.4); fl(g, 'rgba(255,255,255,0.25)');
      return;
    }
    const col = state === 'burnt' ? '#4a3626' : state === 'cooked' ? '#f2b33d' : '#f6e3a6';
    const dark = state === 'burnt' ? '#2a1d14' : state === 'cooked' ? '#c9821f' : '#d9c07c';
    for (const [dx, dy, rot] of [[-0.22, 0.06, 0.4], [-0.08, -0.06, -0.3], [0.08, 0.08, 0.2], [0.2, -0.04, -0.5], [0, 0.14, 0.9], [-0.15, -0.14, 1.3]]) {
      g.save(); g.translate(x + dx * s, y + dy * s); g.rotate(rot);
      FX.rr(g, -s * 0.2, -s * 0.045, s * 0.4, s * 0.09, s * 0.03); fl(g, col); st(g, lw * 0.8);
      g.fillStyle = dark; g.fillRect(-s * 0.2 + lw, s * 0.012, s * 0.4 - lw * 2, s * 0.02);
      g.restore();
    }
  }
  function fish(g, x, y, s, state) {
    const lw = LW(s);
    const col = state === 'burnt' ? '#3a302a' : state === 'cooked' ? '#d58b3e' : '#7fa6c9';
    const belly = state === 'cooked' ? '#f0c27a' : state === 'burnt' ? '#4f4238' : '#cfe0ee';
    g.beginPath(); g.moveTo(x + s * 0.24, y); g.lineTo(x + s * 0.46, y - s * 0.17); g.lineTo(x + s * 0.44, y + s * 0.17); g.closePath(); fl(g, col); st(g, lw);
    E(g, x - s * 0.04, y, s * 0.32, s * 0.19); fl(g, col); st(g, lw);
    E(g, x - s * 0.06, y + s * 0.07, s * 0.22, s * 0.07); fl(g, belly);
    E(g, x - s * 0.22, y - s * 0.04, s * 0.04, s * 0.04); fl(g, INK);
    if (state === 'cooked') {
      g.beginPath();
      for (let i = 0; i < 3; i++) { g.moveTo(x - s * 0.1 + i * s * 0.1, y - s * 0.15); g.lineTo(x - s * 0.16 + i * s * 0.1, y + s * 0.12); }
      st(g, lw, '#8a4d1c');
    } else if (state === 'raw') {
      g.beginPath(); g.moveTo(x + s * 0.06, y - s * 0.16); g.quadraticCurveTo(x, y - s * 0.02, x + s * 0.06, y + s * 0.14); st(g, lw * 0.8, '#5d84a8');
    }
  }
  function bowl(g, x, y, s, full) {
    const lw = LW(s);
    g.beginPath();
    g.moveTo(x - s * 0.42, y - s * 0.06);
    g.quadraticCurveTo(x - s * 0.4, y + s * 0.34, x, y + s * 0.34);
    g.quadraticCurveTo(x + s * 0.4, y + s * 0.34, x + s * 0.42, y - s * 0.06);
    g.closePath(); fl(g, '#f6f1e7'); st(g, lw);
    E(g, x, y - s * 0.06, s * 0.42, s * 0.13); fl(g, '#f6f1e7'); st(g, lw);
    if (full) {
      E(g, x, y - s * 0.05, s * 0.35, s * 0.09); fl(g, '#e0552f');
      g.beginPath(); g.ellipse(x - s * 0.04, y - s * 0.06, s * 0.13, s * 0.035, 0.2, 0, TAU * 0.8); st(g, lw * 0.9, '#fff1dc');
      g.fillStyle = '#3fa34d';
      for (const [dx, dy] of [[0.12, -0.05], [0.18, -0.03], [0.14, -0.09]]) { E(g, x + dx * s, y + dy * s, s * 0.025, s * 0.016); g.fill(); }
    }
  }
  function drawIng(g, it, x, y, s) {
    switch (it.kind) {
      case 'tomato': return tomato(g, x, y, s, it.state);
      case 'lettuce': return lettuce(g, x, y, s, it.state);
      case 'bun': return bun(g, x, y, s);
      case 'cheese': return cheese(g, x, y, s);
      case 'meat': return meat(g, x, y, s, it.state);
      case 'potato': return potato(g, x, y, s, it.state);
      case 'fish': return fish(g, x, y, s, it.state);
      case 'soup': return bowl(g, x, y + s * 0.05, s * 0.9, true);
    }
  }
  function plateBase(g, x, y, s) {
    const lw = LW(s);
    E(g, x + s * 0.03, y + s * 0.05, s * 0.5, s * 0.34); fl(g, 'rgba(20,20,30,0.18)');
    E(g, x, y, s * 0.5, s * 0.34); fl(g, '#fbf8f2'); st(g, lw);
    E(g, x, y, s * 0.36, s * 0.23); fl(g, '#ece6d9');
  }
  function burgerStack(g, x, y, s, ks) {
    const lw = LW(s), w = s * 0.4;
    let yy = y + s * 0.12;
    FX.rr(g, x - w, yy - s * 0.1, w * 2, s * 0.12, s * 0.05); fl(g, '#dc9b52'); st(g, lw);
    yy -= s * 0.1;
    if (ks.includes('meat')) { FX.rr(g, x - w * 1.04, yy - s * 0.11, w * 2.08, s * 0.12, s * 0.05); fl(g, '#7c4026'); st(g, lw); yy -= s * 0.1; }
    if (ks.includes('cheese')) {
      g.beginPath();
      g.moveTo(x - w, yy); g.lineTo(x + w, yy); g.lineTo(x + w * 0.9, yy + s * 0.04); g.lineTo(x + w * 0.5, yy + s * 0.12); g.lineTo(x + w * 0.3, yy + s * 0.04);
      g.lineTo(x - w * 0.3, yy + s * 0.04); g.lineTo(x - w * 0.6, yy + s * 0.1); g.lineTo(x - w * 0.95, yy + s * 0.03); g.closePath();
      fl(g, '#ffcf3d'); st(g, lw * 0.8);
      yy -= s * 0.03;
    }
    if (ks.includes('lettuce')) {
      g.beginPath();
      g.moveTo(x - w * 1.08, yy);
      for (let i = 0; i <= 8; i++) g.lineTo(x - w * 1.08 + (i / 8) * w * 2.16, yy + (i % 2 ? s * 0.05 : -s * 0.02));
      g.lineTo(x + w, yy - s * 0.05); g.lineTo(x - w, yy - s * 0.05); g.closePath();
      fl(g, '#62c35a'); st(g, lw * 0.8);
      yy -= s * 0.05;
    }
    if (ks.includes('tomato')) { FX.rr(g, x - w * 0.92, yy - s * 0.06, w * 1.84, s * 0.07, s * 0.03); fl(g, '#e8443a'); st(g, lw * 0.8); yy -= s * 0.05; }
    g.beginPath();
    g.moveTo(x - w, yy);
    g.bezierCurveTo(x - w, yy - s * 0.34, x + w, yy - s * 0.34, x + w, yy);
    g.closePath(); fl(g, '#eeab5c'); st(g, lw);
    g.fillStyle = '#fff3d6';
    for (const [dx, dy] of [[-0.5, -0.1], [-0.15, -0.19], [0.2, -0.16], [0.5, -0.08]]) { E(g, x + dx * w, yy + dy * s, s * 0.03, s * 0.018, dx); g.fill(); }
  }
  function friesCone(g, x, y, s, burnt) {
    const lw = LW(s);
    const col = burnt ? '#4a3626' : '#f2b33d';
    for (let i = -3; i <= 3; i++) {
      g.save(); g.translate(x + i * s * 0.05, y - s * 0.12); g.rotate(i * 0.12);
      FX.rr(g, -s * 0.035, -s * 0.2 - Math.abs(i % 2) * s * 0.04, s * 0.07, s * 0.3, s * 0.02); fl(g, col); st(g, lw * 0.7);
      g.restore();
    }
    const cone = () => { g.beginPath(); g.moveTo(x - s * 0.24, y - s * 0.1); g.lineTo(x + s * 0.24, y - s * 0.1); g.lineTo(x + s * 0.15, y + s * 0.24); g.lineTo(x - s * 0.15, y + s * 0.24); g.closePath(); };
    cone(); fl(g, '#e8443a');
    g.save(); cone(); g.clip();
    g.fillStyle = '#fbf8f2';
    for (let i = -2; i <= 2; i += 2) g.fillRect(x + i * s * 0.06 - s * 0.025, y - s * 0.12, s * 0.05, s * 0.4);
    g.restore();
    cone(); st(g, lw);
  }
  function plateContents(g, ks, items, x, y, s) {
    if (ks.includes('bun')) return burgerStack(g, x, y - s * 0.02, s * 0.85, ks);
    if (ks.includes('soup')) return bowl(g, x, y - s * 0.02, s * 0.75, true);
    if (ks.length === 1 && ks[0] === 'potato' && items[0].state !== 'raw' && items[0].state !== 'chopped') return friesCone(g, x, y - s * 0.02, s * 0.8, items[0].state === 'burnt');
    if (ks.includes('fish')) {
      if (ks.includes('lettuce')) lettuce(g, x - s * 0.08, y + s * 0.02, s * 0.62, 'chopped');
      return fish(g, x + s * 0.04, y - s * 0.02, s * 0.62, items.find((i) => i.kind === 'fish').state);
    }
    if (ks.includes('lettuce') && ks.includes('tomato')) {
      lettuce(g, x, y + s * 0.02, s * 0.74, 'chopped');
      tomato(g, x + s * 0.04, y - s * 0.04, s * 0.48, 'chopped');
      return;
    }
    const n = items.length;
    items.forEach((it, i) => {
      const a = n === 1 ? 0 : (i / n) * TAU - Math.PI / 2;
      const r = n === 1 ? 0 : s * 0.14;
      drawIng(g, it, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, s * 0.58);
    });
  }
  function drawPlate(g, pl, x, y, s, menu) {
    plateBase(g, x, y, s);
    if (pl.items.length) plateContents(g, pl.items.map((i) => i.kind), pl.items, x, y, s);
    if (matchRecipe(pl, menu)) FG.Art.star(g, x + s * 0.42, y - s * 0.3, s * 0.26);
  }
  function glass(g, x, y, s, kind, fill) {
    const lw = LW(s);
    const tw = s * 0.2, bw = s * 0.15, h = s * 0.6, top = y - h * 0.55, bot = y + h * 0.45;
    const lvl = U.clamp(fill == null ? (kind ? 1 : 0) : fill, 0, 1);
    if (lvl > 0) {
      const ly = bot - (bot - top - s * 0.06) * lvl;
      const lwid = bw + (tw - bw) * ((bot - ly) / (bot - top));
      g.beginPath(); g.moveTo(x - lwid, ly); g.lineTo(x + lwid, ly); g.lineTo(x + bw, bot); g.lineTo(x - bw, bot); g.closePath();
      fl(g, kind === 'lemon' ? '#ffe066' : '#fbfaf2');
      if (kind === 'ayran') { g.beginPath(); g.moveTo(x - lwid, ly); g.lineTo(x + lwid, ly); st(g, lw * 0.7, 'rgba(120,140,170,0.6)'); }
      if (kind === 'lemon' && lvl > 0.5) {
        g.fillStyle = 'rgba(255,255,255,0.75)';
        FX.rr(g, x - s * 0.08, ly + s * 0.08, s * 0.08, s * 0.07, s * 0.015); g.fill();
        FX.rr(g, x + s * 0.01, ly + s * 0.16, s * 0.07, s * 0.06, s * 0.015); g.fill();
      }
    }
    g.beginPath(); g.moveTo(x - tw, top); g.lineTo(x + tw, top); g.lineTo(x + bw, bot); g.lineTo(x - bw, bot); g.closePath();
    fl(g, 'rgba(150,200,240,0.32)'); st(g, lw);
    g.beginPath(); g.moveTo(x - tw * 0.6, top + s * 0.06); g.lineTo(x - bw * 0.65, bot - s * 0.06); st(g, lw * 0.8, 'rgba(255,255,255,0.8)');
    if (kind === 'ayran' && lvl >= 1) {
      for (const [dx, r] of [[-0.12, 0.085], [0.02, 0.1], [0.14, 0.08]]) { E(g, x + dx * s, top - s * 0.02, r * s, r * s * 0.85); fl(g, '#ffffff'); st(g, lw * 0.8); }
      E(g, x, top + s * 0.01, tw * 0.95, s * 0.05); fl(g, '#ffffff');
    }
    if (kind === 'lemon' && lvl >= 1) {
      E(g, x + tw * 0.9, top + s * 0.02, s * 0.11, s * 0.11); fl(g, '#ffd23f'); st(g, lw * 0.8);
      E(g, x + tw * 0.9, top + s * 0.02, s * 0.07, s * 0.07); fl(g, '#fff1a8');
    }
  }
  function dirtyStack(g, x, y, s, n) {
    const lw = LW(s), k = Math.min(n, 6);
    for (let i = 0; i < k; i++) {
      const yy = y + s * 0.1 - i * s * 0.08;
      E(g, x, yy, s * 0.44, s * 0.28); fl(g, '#efe9dd'); st(g, lw);
      if (i === k - 1) {
        g.fillStyle = 'rgba(120,80,40,0.45)';
        E(g, x - s * 0.1, yy, s * 0.12, s * 0.06, 0.3); g.fill();
        E(g, x + s * 0.13, yy + s * 0.04, s * 0.07, s * 0.04, -0.2); g.fill();
      }
    }
  }
  function drawItem(g, it, x, y, s, menu) {
    if (!it) return;
    if (it.type === 'plate') drawPlate(g, it, x, y, s, menu);
    else if (it.type === 'glass') glass(g, x, y, s, it.kind, it.fill);
    else if (it.type === 'dirty') dirtyStack(g, x, y, s, it.n);
    else if (it.type === 'clean') cleanSet(g, x, y, s, it.dirt);
    else drawIng(g, it, x, y, s);
  }
  // sprey şişesi + sarı bez; bez kirlendikçe kararır, kokunca yeşil koku çizgileri çıkar
  function cleanSet(g, x, y, s, dirt) {
    const u = s / 46;
    g.save(); g.translate(x, y); g.scale(u, u);
    FX.rr(g, -22, -10, 16, 28, 5); fl(g, '#8fd4ff'); st(g, 2.5);
    FX.rr(g, -20, -20, 12, 11, 3); fl(g, '#ff8a3d'); st(g, 2);
    g.beginPath(); g.moveTo(-9, -17); g.lineTo(-2, -19); st(g, 3);
    const d = U.clamp(dirt || 0, 0, 1);
    const col = d < 0.34 ? '#ffd84a' : d < 0.67 ? '#d9b443' : d < 1 ? '#a89a4a' : '#7d7a45';
    g.beginPath(); g.moveTo(-2, -6); g.quadraticCurveTo(10, -14, 22, -6); g.lineTo(24, 14); g.quadraticCurveTo(10, 20, -2, 14); g.closePath(); fl(g, col); st(g, 2.5);
    g.beginPath(); g.moveTo(4, -2); g.lineTo(18, 0); g.moveTo(4, 6); g.lineTo(18, 8); st(g, 1.5, 'rgba(120,90,20,0.45)');
    if (d >= 0.67) stinkLines(g, 10, -18, 0.8, performance.now() / 1000, d >= 1 ? 1 : 0.55);
    g.restore();
  }
  function stinkLines(g, x, y, s, t, a) {
    g.save();
    g.globalAlpha = a == null ? 1 : a;
    g.lineWidth = 3 * s; g.lineCap = 'round'; g.strokeStyle = '#8bc34a';
    for (let i = 0; i < 3; i++) {
      const ox = x + (i - 1) * 12 * s, ph = t * 3 + i * 1.7;
      const k = (t * 0.9 + i * 0.33) % 1;
      g.globalAlpha = (a == null ? 1 : a) * (1 - k);
      g.beginPath();
      for (let j = 0; j <= 8; j++) {
        const yy = y - k * 26 * s - j * 3 * s;
        const xx = ox + Math.sin(ph + j * 0.9) * 4 * s;
        if (j) g.lineTo(xx, yy); else g.moveTo(xx, yy);
      }
      g.stroke();
    }
    g.restore();
  }
  function cardBox(g, x, y, s) {
    const u = s / 50;
    g.save(); g.translate(x, y); g.scale(u, u);
    FX.rr(g, -24, -18, 48, 36, 4); fl(g, '#c9955e'); st(g, 2.5);
    g.beginPath(); g.moveTo(-24, -8); g.lineTo(24, -8); st(g, 2, 'rgba(90,55,25,0.5)');
    FX.rr(g, -5, -18, 10, 36, 1); fl(g, '#e8c98f');
    g.beginPath(); g.moveTo(-14, 6); g.lineTo(-6, 6); g.moveTo(-14, 11); g.lineTo(-9, 11); st(g, 2, 'rgba(90,55,25,0.6)');
    g.restore();
  }
  // Sevimli robotlar: garson (turuncu, papyon ve tepsi), temizlik (yeşil, sprey kolu), bulaşık (mavi)
  function drawRobot(g, kind, x, y, s, t, o) {
    o = o || {};
    const u = s / 64;
    const body = kind === 'waiter' ? '#ff8a3d' : kind === 'clean' ? '#2fbf71' : '#3d7bff';
    const bob = Math.sin(t * 6) * 1.5 * (o.moving ? 1.6 : 0.6);
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.fillStyle = 'rgba(20,10,5,0.28)'; E(g, 0, 2, 24, 7); g.fill();
    // tekerler
    FX.rr(g, -20, -12, 40, 12, 6); fl(g, '#2b2f3f'); st(g, 2.5);
    for (let i = 0; i < 3; i++) { E(g, -12 + i * 12, -6, 3.5, 3.5); fl(g, '#6e778c'); }
    g.translate(0, bob);
    // gövde
    FX.rr(g, -18, -46, 36, 36, 10); fl(g, body); st(g, 3);
    FX.rr(g, -12, -40, 24, 10, 4); fl(g, 'rgba(255,255,255,0.35)');
    if (kind === 'waiter') {
      g.beginPath(); g.moveTo(0, -30); g.lineTo(-8, -35); g.lineTo(-8, -25); g.closePath(); fl(g, INK);
      g.beginPath(); g.moveTo(0, -30); g.lineTo(8, -35); g.lineTo(8, -25); g.closePath(); fl(g, INK);
      E(g, 0, -30, 2.5, 2.5); fl(g, '#ff5b4a');
    }
    // kollar
    const arm = o.work ? Math.sin(t * 18) * 6 : 0;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(-18, -32); g.lineTo(-28, -24 + arm); st(g, 5, INK);
    g.beginPath(); g.moveTo(-18, -32); g.lineTo(-28, -24 + arm); st(g, 2.5, '#cdd3dc');
    g.beginPath(); g.moveTo(18, -32); g.lineTo(28, -24 - arm); st(g, 5, INK);
    g.beginPath(); g.moveTo(18, -32); g.lineTo(28, -24 - arm); st(g, 2.5, '#cdd3dc');
    if (kind === 'clean') { FX.rr(g, 24, -36 - arm, 9, 14, 3); fl(g, '#8fd4ff'); st(g, 2); }
    // baş
    FX.rr(g, -20, -76, 40, 30, 10); fl(g, '#e9edf3'); st(g, 3);
    FX.rr(g, -15, -71, 30, 20, 6); fl(g, INK);
    const blink = (t * 0.7) % 4 < 0.12;
    const eye = kind === 'waiter' ? '#ffc83d' : kind === 'clean' ? '#7dffb0' : '#8fd4ff';
    if (blink) { g.fillStyle = eye; g.fillRect(-9, -62, 7, 2); g.fillRect(3, -62, 7, 2); }
    else { E(g, -6, -61, 3.5, 4.5); fl(g, eye); E(g, 6, -61, 3.5, 4.5); fl(g, eye); }
    if (o.happy) { g.beginPath(); g.arc(0, -57, 4, 0.2, Math.PI - 0.2); st(g, 1.8, eye); }
    // anten
    g.beginPath(); g.moveTo(0, -76); g.lineTo(0, -86); st(g, 2.5);
    E(g, 0, -88, 4, 4); fl(g, Math.sin(t * 5) > 0 ? '#ff5b4a' : '#ffc83d'); st(g, 2);
    if (o.hold) { g.translate(0, -10); o.hold(g, 1); }
    g.restore();
  }

  const NUM = new Intl.NumberFormat('tr-TR');
  const SHORT = { salad: 'Salata', burger: 'Burger', fries: 'Patates', cburger: 'P. Burger', soup: 'Çorba', fish: 'Balık', full: 'Tam Burger', ayran: 'Ayran', lemon: 'Limonata' };
  const STEP = { tomato: 'Doğra', lettuce: 'Doğra', bun: 'Kasadan al', cheese: 'Kasadan al', meat: 'Ocakta pişir', fish: 'Ocakta pişir', potato: 'Doğra, kızart', soup: 'Tencereden al' };
  const SUPPLIER_LOOK = { sp: 'bear', hat: 'cap', color: '#6a8caf' };
  const MUTED = 'rgba(27,30,46,0.6)';
  const PREP = {};
  const prepIt = (k) => PREP[k] || (PREP[k] = { kind: k, state: k === 'potato' || ING[k].cook || k === 'soup' ? 'cooked' : ING[k].chop ? 'chopped' : 'raw' });
  function ticketLines(gr) {
    const out = [];
    for (const m of gr.members) {
      for (let j = 0; j < 2; j++) {
        const id = j ? m.drink : m.food;
        if (!id) continue;
        let e = null;
        for (const q of out) if (q.id === id) { e = q; break; }
        if (!e) { e = { id, n: 0, got: 0, drink: j === 1 }; out.push(e); }
        e.n++;
        if (j ? m.gotDrink : m.gotFood) e.got++;
      }
    }
    out.sort((a, b) => a.drink - b.drink);
    return out;
  }
  function wrapLines(g, s, maxW, size, weight) {
    g.font = FX.font(size, weight || 600, true);
    const out = [];
    let line = '';
    for (const wd of s.split(' ')) {
      const t = line ? line + ' ' + wd : wd;
      if (line && g.measureText(t).width > maxW) { out.push(line); line = wd; } else line = t;
    }
    if (line) out.push(line);
    return out;
  }
  function fitText(g, s, maxW, size, weight, body) {
    g.font = FX.font(size, weight, body);
    if (g.measureText(s).width <= maxW) return s;
    while (s.length > 1 && g.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s.trimEnd() + '…';
  }
  // beginPath çağırmayan yuvarlak dikdörtgen: tur katmanında delik açmak için
  function rrPath(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function panel(g, x, y, w, h, fill) {
    FX.rr(g, x, y + 12, w, h, 28); g.fillStyle = 'rgba(8,9,16,0.85)'; g.fill();
    FX.rr(g, x, y, w, h, 28); g.fillStyle = fill || '#f4ecdc'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  function button(g, x, y, w, h, text, on, size) {
    g.save();
    if (on) g.translate(0, -4);
    FX.rr(g, x, y + 6, w, h, 18); g.fillStyle = INK; g.fill();
    FX.rr(g, x, y, w, h, 18); g.fillStyle = on ? '#ffc83d' : '#fffaf0'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    FX.text(g, text, x + w / 2, y + h / 2 + 1, size || 30, INK, { body: true, weight: 800, shadow: false });
    g.restore();
  }
  function badge(g, x, y, text, bg, fg) {
    g.font = FX.font(16, 800, true);
    const w = Math.max(28, g.measureText(text).width + 14);
    FX.rr(g, x - w / 2, y - 14, w, 28, 14); g.fillStyle = bg || INK; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    FX.text(g, text, x, y + 1, 16, fg || '#f4ecdc', { body: true, weight: 800, shadow: false });
  }
  function stars(g, x, y, s, rep, gap) {
    for (let i = 0; i < 5; i++) {
      const f = U.clamp(rep - i, 0, 1);
      const sx = x + i * (gap || s + 2);
      g.save(); g.globalAlpha *= 0.22; FG.Art.star(g, sx, y, s); g.restore();
      if (f > 0) { g.save(); g.beginPath(); g.rect(sx - s / 2, y - s, s * f, s * 2); g.clip(); FG.Art.star(g, sx, y, s); g.restore(); }
    }
  }
  function cloud(g, x, y, s) {
    g.fillStyle = 'rgba(255,255,255,0.92)';
    E(g, x, y, 70 * s, 26 * s); g.fill();
    E(g, x - 40 * s, y + 6 * s, 44 * s, 20 * s); g.fill();
    E(g, x + 26 * s, y - 16 * s, 42 * s, 28 * s); g.fill();
  }
  function scissors(g, x, y, s, open) {
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
    for (const sg of [-1, 1]) {
      g.save();
      g.rotate(sg * open * 0.5);
      g.beginPath(); g.moveTo(0, 8); g.lineTo(sg * 10, -8); g.lineTo(sg * 3, -74); g.lineTo(-sg * 2, -68); g.closePath();
      fl(g, '#e9edf3'); st(g, 3);
      g.beginPath(); g.moveTo(sg * 4, -12); g.lineTo(sg * 2, -60); st(g, 1.5, 'rgba(255,255,255,0.9)');
      g.beginPath(); g.moveTo(0, 2); g.lineTo(sg * 14, 18); st(g, 8, INK); st(g, 4.5, '#e0a82e');
      E(g, sg * 18, 34, 13, 16); st(g, 10, INK); st(g, 6, '#ffc83d');
      g.restore();
    }
    E(g, 0, 0, 6, 6); fl(g, '#ffc83d'); st(g, 2.5);
    g.restore();
  }
  function ribbonBand(g, x0, y0, x1, y1) {
    g.lineCap = 'butt';
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 14, x1, y1); st(g, 32, INK);
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 14, x1, y1); st(g, 25, '#e0302a');
    g.beginPath(); g.moveTo(x0, y0 - 6); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 8, x1, y1 - 6); st(g, 5, '#ff7a6e');
  }
  function bow(g, x, y, s, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s);
    for (const sg of [-1, 1]) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(sg * 30, 70); g.lineTo(sg * 14, 64); g.lineTo(sg * 6, 76); g.closePath(); fl(g, '#c9221c'); st(g, 3);
      E(g, sg * 34, -4, 34, 22, sg * 0.25); fl(g, '#e0302a'); st(g, 3.5);
      E(g, sg * 30, -6, 16, 9, sg * 0.25); fl(g, '#a5160f');
    }
    E(g, 0, 0, 15, 15); fl(g, '#ff5b4a'); st(g, 3.5);
    g.restore();
  }
  function shopIcon(g, icon, x, y, s, t) {
    if (icon === 'r_waiter' || icon === 'r_clean' || icon === 'r_dish') {
      return drawRobot(g, icon === 'r_waiter' ? 'waiter' : icon === 'r_clean' ? 'clean' : 'dish', x, y + 0.48 * s, 0.71 * s, t, { happy: true });
    }
    if (icon === 'r_pc') {
      const u = s / 70;
      g.save(); g.translate(x, y); g.scale(u, u);
      FX.rr(g, -30, -26, 60, 40, 6); fl(g, INK); st(g, 3);
      FX.rr(g, -25, -21, 50, 30, 3); fl(g, '#1f3b2e');
      g.lineWidth = 3; g.strokeStyle = '#7dffb0';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-19, -14 + i * 8); g.lineTo(-19 + 16 + i * 8, -14 + i * 8); g.stroke(); }
      FX.rr(g, -8, 14, 16, 8, 2); fl(g, '#6e778c'); st(g, 2.5);
      FX.rr(g, -22, 22, 44, 7, 3); fl(g, '#9aa3b8'); st(g, 2.5);
      E(g, 24, -24, 11, 11); fl(g, '#2fbf71'); st(g, 2.5);
      g.beginPath(); g.moveTo(19, -24); g.lineTo(23, -20); g.lineTo(29, -28); st(g, 2.5, '#ffffff');
      g.restore();
      return;
    }
    if (icon === 'r_chop') {
      const u = s / 70;
      g.save(); g.translate(x, y); g.scale(u, u);
      FX.rr(g, -32, 2, 64, 24, 6); fl(g, '#c48a52'); st(g, 3);
      for (let i = 0; i < 3; i++) { E(g, -14 + i * 14, 12, 6, 4); fl(g, '#e0552f'); st(g, 1.5); }
      g.restore();
      FG.Art.draw(g, 'knife', x + 6 * u, y - 14 * u, s * 0.62);
      g.save(); g.translate(x - 22 * u, y - 22 * u); g.rotate(t * 2);
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.lineTo(Math.cos(a) * 13 * u, Math.sin(a) * 13 * u); g.lineTo(Math.cos(a + 0.2) * 9 * u, Math.sin(a + 0.2) * 9 * u); }
      g.closePath(); fl(g, '#9aa3b8'); st(g, 2.5 * u);
      E(g, 0, 0, 4 * u, 4 * u); fl(g, INK);
      g.restore();
      return;
    }
    FG.Art.draw(g, icon, x, y, s);
  }

  const ICON_ITEMS = {};
  function dishIcon(g, id, x, y, s) {
    if (DRINKS[id]) return glass(g, x, y, s * 1.1, id, 1);
    const r = RID[id];
    if (!r) return;
    const items = ICON_ITEMS[id] || (ICON_ITEMS[id] = r.parts.map((k) => ({ kind: k, state: k === 'potato' || ING[k].cook || k === 'soup' ? 'cooked' : ING[k].chop ? 'chopped' : 'raw' })));
    plateContents(g, r.parts, items, x, y, s);
  }

  // =========================================================
  // Sprite önbelleği, zemin
  // =========================================================
  const sprites = new Map();
  function sprite(key, w, h, fn) {
    let c = sprites.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'));
    sprites.set(key, c);
    return c;
  }
  function block(g, x, y, w, h, bh, top, front, lw) {
    g.lineJoin = 'round';
    g.fillStyle = front; g.fillRect(x, y + h - bh, w, bh);
    g.fillStyle = top; g.fillRect(x, y - bh, w, h);
    g.strokeStyle = INK; g.lineWidth = lw || 3;
    g.strokeRect(x, y - bh, w, h + bh);
    g.beginPath(); g.moveTo(x, y + h - bh); g.lineTo(x + w, y + h - bh); g.stroke();
  }
  const BH = { counter: 22, bar: 22, crate: 22, board: 22, stove: 22, fryer: 22, pot: 22, sink: 22, rack: 22, trash: 20, pass: 22, return: 22, wardrobe: 64, glass: 22, ayran: 22, lemon: 22, pc: 22, cabinet: 22, backdoor: 64, wall: 44, table: 14 };

  function stationSprite(type, kind) {
    const bh = BH[type] || 22;
    return sprite('st_' + type + '_' + (kind || ''), TS + 6, TS + bh + 6, (g) => {
      const x = 3, y = bh + 3, w = TS, h = TS;
      const cx = x + w / 2, cy = y - bh + h / 2;
      if (type === 'crate') {
        block(g, x, y, w, h, bh, '#c48a52', '#9a6538');
        g.strokeStyle = 'rgba(60,35,15,0.5)'; g.lineWidth = 2;
        for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + 4, y - bh + (h * i) / 3); g.lineTo(x + w - 4, y - bh + (h * i) / 3); g.stroke(); }
        FX.rr(g, x + 9, y - bh + 9, w - 18, h - 18, 10); fl(g, '#e9d3a8'); st(g, 2.5);
        drawIng(g, { kind, state: 'raw' }, cx, cy + 2, 40);
        return;
      }
      if (type === 'wardrobe') {
        block(g, x, y, w, h, bh, '#55739a', '#6e8db5');
        g.strokeStyle = INK; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(cx, y - bh + h); g.lineTo(cx, y + h); g.stroke();
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.moveTo(x + 8, y - bh + h + 10 + i * 6); g.lineTo(cx - 6, y - bh + h + 10 + i * 6);
          g.moveTo(cx + 6, y - bh + h + 10 + i * 6); g.lineTo(x + w - 8, y - bh + h + 10 + i * 6);
          g.stroke();
        }
        E(g, cx - 5, y + h - 22, 2.5, 4); fl(g, '#ffc83d'); E(g, cx + 5, y + h - 22, 2.5, 4); fl(g, '#ffc83d');
        E(g, cx - 14, cy - 2, 11, 9); fl(g, '#ffffff'); st(g, 2);
        FX.rr(g, cx - 22, cy + 3, 16, 6, 2); fl(g, '#ffffff'); st(g, 2);
        g.beginPath(); g.moveTo(cx + 14, cy); g.lineTo(cx + 6, cy - 6); g.lineTo(cx + 6, cy + 6); g.closePath(); fl(g, '#e0443a'); st(g, 2);
        g.beginPath(); g.moveTo(cx + 14, cy); g.lineTo(cx + 22, cy - 6); g.lineTo(cx + 22, cy + 6); g.closePath(); fl(g, '#e0443a'); st(g, 2);
        return;
      }
      if (type === 'backdoor') {
        block(g, x, y, w, h, bh, '#6d5a48', '#8a6f55');
        FX.rr(g, x + 9, y + h - bh + 6, w - 18, bh - 8, 4); fl(g, '#a7855f'); st(g, 2.5);
        FX.rr(g, x + 16, y + h - bh + 12, w - 32, 16, 3); fl(g, '#bfe3f2'); st(g, 2);
        FX.rr(g, x + 12, y + h - 22, w - 24, 6, 3); fl(g, '#cdd3dc'); st(g, 2);
        FX.rr(g, cx - 22, y - bh + 14, 44, 22, 5); fl(g, '#ffc83d'); st(g, 2.5);
        g.beginPath(); g.moveTo(cx - 12, y - bh + 25); g.lineTo(cx + 8, y - bh + 25); g.moveTo(cx + 2, y - bh + 19); g.lineTo(cx + 9, y - bh + 25); g.lineTo(cx + 2, y - bh + 31); st(g, 3);
        return;
      }
      if (type === 'pc') {
        block(g, x, y, w, h, bh, '#cdd3dc', '#959db0');
        FX.rr(g, x + 12, y - bh + 4, w - 24, h - 30, 6); fl(g, '#2b2f3f'); st(g, 2.5);
        FX.rr(g, x + 17, y - bh + 9, w - 34, h - 40, 3); fl(g, '#1d5a4a');
        g.strokeStyle = '#6ff0b5'; g.lineWidth = 2;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 22, y - bh + 16 + i * 7); g.lineTo(x + 22 + [22, 14, 26][i], y - bh + 16 + i * 7); g.stroke(); }
        FX.rr(g, cx - 4, y - bh + h - 27, 8, 6, 2); fl(g, '#6e778c');
        FX.rr(g, x + 14, y - bh + h - 20, w - 28, 12, 3); fl(g, '#e9edf3'); st(g, 2);
        g.strokeStyle = 'rgba(40,50,70,0.4)'; g.lineWidth = 1.5;
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x + 18 + i * 9, y - bh + h - 16); g.lineTo(x + 23 + i * 9, y - bh + h - 16); g.stroke(); }
        return;
      }
      if (type === 'cabinet') {
        block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33');
        // kova
        g.beginPath(); g.moveTo(x + 10, y - bh + 26); g.lineTo(x + 36, y - bh + 26); g.lineTo(x + 32, y - bh + 54); g.lineTo(x + 14, y - bh + 54); g.closePath(); fl(g, '#3d7bff'); st(g, 2.5);
        E(g, x + 23, y - bh + 26, 13, 4); fl(g, '#8cc4e0'); st(g, 2);
        // sprey şişesi
        FX.rr(g, x + 42, y - bh + 24, 16, 30, 5); fl(g, '#8fd4ff'); st(g, 2.5);
        FX.rr(g, x + 44, y - bh + 14, 12, 11, 3); fl(g, '#ff8a3d'); st(g, 2);
        g.beginPath(); g.moveTo(x + 55, y - bh + 17); g.lineTo(x + 63, y - bh + 15); st(g, 3);
        // katlanmış sarı bez
        FX.rr(g, x + 14, y - bh + 6, 30, 14, 4); fl(g, '#ffd84a'); st(g, 2.5);
        g.beginPath(); g.moveTo(x + 20, y - bh + 13); g.lineTo(x + 38, y - bh + 13); st(g, 1.5, 'rgba(160,120,20,0.6)');
        return;
      }
      if (type === 'trash') {
        block(g, x + 6, y, w - 12, h, bh, '#5d6e4c', '#4a593b');
        E(g, cx, cy, w * 0.32, h * 0.3); fl(g, '#2c3326'); st(g, 2.5);
        return;
      }
      if (type === 'bar') { block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33'); return; }
      const steel = ['counter', 'board', 'pass', 'return', 'sink', 'rack'].includes(type);
      if (type === 'stove' || type === 'fryer' || type === 'pot') block(g, x, y, w, h, bh, '#3d4256', '#2b2f3f');
      else if (type === 'glass' || type === 'ayran' || type === 'lemon') block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33');
      else block(g, x, y, w, h, bh, '#cdd3dc', '#959db0');
      if (steel) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y - bh + 4); g.lineTo(x + w - 4, y - bh + 4); g.stroke(); }
      if (type === 'board') {
        FX.rr(g, x + 10, y - bh + 12, w - 20, h - 24, 8); fl(g, '#d9a066'); st(g, 2.5);
        g.strokeStyle = 'rgba(120,70,30,0.35)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x + 18, y - bh + 22); g.lineTo(x + w - 18, y - bh + 22); g.moveTo(x + 18, y - bh + h - 22); g.lineTo(x + w - 18, y - bh + h - 22); g.stroke();
        FX.rr(g, x + w - 18, y - bh + 8, 8, 26, 3); fl(g, '#e9edf3'); st(g, 2);
        FX.rr(g, x + w - 18, y - bh + 30, 8, 12, 3); fl(g, '#3a2a1e'); st(g, 2);
      } else if (type === 'stove') {
        E(g, cx, cy, 26, 22); fl(g, '#23263a'); st(g, 2.5);
        E(g, cx, cy, 18, 15); st(g, 2, '#ff7b39');
        E(g, cx, cy - 2, 25, 20); fl(g, '#4b5064'); st(g, 3);
        E(g, cx, cy - 2, 19, 14); fl(g, '#353949');
        FX.rr(g, cx + 22, cy - 6, 18, 7, 3); fl(g, '#2a2d3a'); st(g, 2);
      } else if (type === 'fryer') {
        FX.rr(g, x + 9, y - bh + 9, w - 18, h - 18, 6); fl(g, '#9aa3b8'); st(g, 2.5);
        FX.rr(g, x + 14, y - bh + 14, w - 28, h - 28, 4); fl(g, '#e3b34a');
        g.strokeStyle = 'rgba(120,80,20,0.4)'; g.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 18, y - bh + 20 + i * 8); g.lineTo(x + w - 18, y - bh + 20 + i * 8); g.stroke(); }
      } else if (type === 'pot') {
        E(g, cx, cy, 26, 22); fl(g, '#23263a'); st(g, 2.5);
      } else if (type === 'sink') {
        FX.rr(g, x + 8, y - bh + 10, w - 16, h - 18, 10); fl(g, '#8a93a8'); st(g, 2.5);
        FX.rr(g, x + 12, y - bh + 14, w - 24, h - 26, 8); fl(g, '#8cc4e0');
        FX.rr(g, cx - 4, y - bh + 2, 8, 14, 3); fl(g, '#c9ced8'); st(g, 2);
      } else if (type === 'rack') {
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x + 12 + i * 12, y - bh + 10); g.lineTo(x + 12 + i * 12, y - bh + h - 10); st(g, 2, '#8a93a8'); }
      } else if (type === 'pass') {
        g.fillStyle = 'rgba(255,170,60,0.22)';
        g.fillRect(x + 2, y - bh + 2, w - 4, h - 4);
        FX.rr(g, x + 6, y - bh - 6, w - 12, 8, 3); fl(g, '#ff9a3d'); st(g, 2);
      } else if (type === 'return') {
        FX.rr(g, x + 8, y - bh + 8, w - 16, h - 16, 6); fl(g, '#aab3c4'); st(g, 2);
        g.strokeStyle = 'rgba(40,50,70,0.35)'; g.lineWidth = 2;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 14, y - bh + 18 + i * 12); g.lineTo(x + w - 14, y - bh + 18 + i * 12); g.stroke(); }
      } else if (type === 'glass') {
        for (let i = 0; i < 3; i++) glass(g, x + 18 + i * 18, cy + 4, 34, null, 0);
      } else if (type === 'ayran' || type === 'lemon') {
        const col = type === 'ayran' ? '#eef3fb' : '#ffd84a';
        FX.rr(g, x + 12, y - bh - 16 + 16, w - 24, h - 22, 10); fl(g, col); st(g, 3);
        FX.rr(g, x + 18, y - bh + 6, w - 36, 18, 6); fl(g, type === 'ayran' ? '#3d7bff' : '#2fbf71'); st(g, 2);
        FX.rr(g, cx - 4, y - bh + h - 30, 8, 10, 2); fl(g, '#8a93a8'); st(g, 2);
      }
    });
  }
  function wallSprite(kind, mask) {
    const bh = BH.wall;
    return sprite('wall_' + kind + mask, TS + 4, TS + bh + 4, (g) => {
      const x = 2, y = bh + 2, w = TS, h = TS;
      const top = kind === 'h' ? '#4b3a35' : '#424a5e';
      const front = kind === 'h' ? '#cf9f72' : '#e8e4da';
      g.fillStyle = top; g.fillRect(x, y - bh, w, h);
      if (!(mask & 8)) {
        g.fillStyle = front; g.fillRect(x, y + h - bh, w, bh);
        if (kind === 'h') {
          g.fillStyle = '#b07a52'; g.fillRect(x, y + h - 14, w, 14);
          g.fillStyle = 'rgba(255,255,255,0.18)';
          for (let i = 0; i < 4; i++) g.fillRect(x + 6 + i * 18, y + h - bh + 4, 6, bh - 20);
        } else {
          g.strokeStyle = 'rgba(120,130,150,0.35)'; g.lineWidth = 1.5;
          for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x, y + h - bh + (bh * i) / 3); g.lineTo(x + w, y + h - bh + (bh * i) / 3); g.stroke(); }
          for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + (w * i) / 4, y + h - bh); g.lineTo(x + (w * i) / 4, y + h); g.stroke(); }
        }
      }
      g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = 'square';
      g.beginPath();
      if (!(mask & 4)) { g.moveTo(x, y - bh); g.lineTo(x + w, y - bh); }
      if (!(mask & 1)) { g.moveTo(x, y - bh); g.lineTo(x, y + h - (mask & 8 ? bh : 0)); }
      if (!(mask & 2)) { g.moveTo(x + w, y - bh); g.lineTo(x + w, y + h - (mask & 8 ? bh : 0)); }
      if (!(mask & 8)) { g.moveTo(x, y + h - bh); g.lineTo(x + w, y + h - bh); g.moveTo(x, y + h); g.lineTo(x + w, y + h); }
      g.stroke();
    });
  }
  function plantSprite() {
    return sprite('plant', TS, TS + 60, (g) => {
      const cx = TS / 2, by = TS + 50;
      g.lineJoin = 'round';
      E(g, cx, by + 4, 24, 7); fl(g, 'rgba(30,15,5,0.25)');
      const leafs = [[-0.9, 30, '#3f9a4a'], [0.9, 30, '#3f9a4a'], [-0.45, 42, '#52b45a'], [0.45, 42, '#52b45a'], [0, 48, '#66c46a']];
      for (const [a, l, c] of leafs) {
        g.save(); g.translate(cx, by - 30); g.rotate(a);
        E(g, 0, -l * 0.5, 9, l * 0.55); fl(g, c); st(g, 2.5);
        g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -l * 0.9); st(g, 1.5, 'rgba(255,255,255,0.45)');
        g.restore();
      }
      g.beginPath(); g.moveTo(cx - 20, by - 32); g.lineTo(cx + 20, by - 32); g.lineTo(cx + 15, by); g.lineTo(cx - 15, by); g.closePath();
      fl(g, '#d0703f'); st(g, 3);
      FX.rr(g, cx - 23, by - 38, 46, 10, 4); fl(g, '#e0834f'); st(g, 3);
    });
  }
  function paintSprite(k) {
    return sprite('paint' + k, 52, 36, (g) => {
      FX.rr(g, 2, 2, 48, 32, 3); fl(g, '#8a5a32'); st(g, 2.5);
      g.save(); g.beginPath(); g.rect(7, 7, 38, 22); g.clip();
      if (k === 0) {
        g.fillStyle = '#9fd3f0'; g.fillRect(7, 7, 38, 22);
        g.beginPath(); g.moveTo(7, 29); g.lineTo(20, 14); g.lineTo(30, 24); g.lineTo(36, 18); g.lineTo(45, 29); g.closePath(); fl(g, '#4f8a5a');
        E(g, 37, 12, 4, 4); fl(g, '#ffc83d');
      } else {
        g.fillStyle = '#f4ecdc'; g.fillRect(7, 7, 38, 22);
        tomato(g, 20, 19, 18, 'raw');
        E(g, 34, 20, 7, 7); fl(g, '#ffcf3d'); st(g, 1.5);
      }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(7, 7, 38, 22);
    });
  }
  // Sabit duvar ve istasyon gövdelerini satır satır tek katmana pişirir: her karede yüzlerce küçük çizim yerine 13 çizim
  const STRIP_TOP = 68, STRIP_H = TS + 74;
  function buildStrips(game) {
    const out = [];
    for (let y = 0; y < MH; y++) {
      const c = document.createElement('canvas');
      c.width = MW * TS + 12; c.height = STRIP_H;
      const g = c.getContext('2d');
      const top = OY + y * TS - STRIP_TOP, left = OX - 6;
      for (let x = 0; x < MW; x++) {
        const s = game.st[y][x];
        if (!s) continue;
        const x0 = OX + x * TS - left, y0 = OY + y * TS - top;
        if (s.type === 'wall') {
          g.drawImage(wallSprite(s.kind, s.mask), x0 - 2, y0 - BH.wall - 2);
          if (s.kind === 'h' && y === 0 && PAINT[x] != null) g.drawImage(paintSprite(PAINT[x]), x0 + TS / 2 - 26, y0 + TS - BH.wall + 2);
        } else {
          const bh = BH[s.type] || 22;
          g.drawImage(stationSprite(s.type, s.kind), x0 - 3, y0 - bh - 3);
        }
      }
      out.push({ c, x: left, y: top });
    }
    return out;
  }
  function buildFloor() {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#20243a'); bg.addColorStop(1, '#161a2b');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        const px = OX + x * TS, py = OY + y * TS;
        if (x < DIV) {
          g.fillStyle = (x + y) % 2 ? '#e9e1cf' : '#d7dfcb';
          g.fillRect(px, py, TS, TS);
        } else {
          g.fillStyle = '#c4874f';
          g.fillRect(px, py, TS, TS);
          g.fillStyle = '#b57a46';
          for (let k = 0; k < 3; k++) g.fillRect(px, py + k * 24 + 22, TS, 2);
          g.fillStyle = 'rgba(90,50,25,0.25)';
          g.fillRect(px + ((x * 37 + y * 13) % 3) * 24 + 10, py + ((x + y) % 3) * 24 + 2, 2, 20);
        }
      }
    }
    for (const t of TABLES) {
      const big = t.seats > 2;
      const x0 = OX + (t.x - 1) * TS + 10, y0 = OY + (t.y - (big ? 1 : 0)) * TS + 6;
      const w = big ? TS * 2 + TS * 2 - 20 : TS * 3 - 20, h = (big ? 3 : 1) * TS - 12;
      FX.rr(g, x0 + (big ? TS : 0) - (big ? 10 : 0), y0, big ? TS * 2 + 0 : w, h, 14); g.fillStyle = 'rgba(150,40,40,0.28)'; g.fill();
    }
    FX.rr(g, OX + 22 * TS + 6, OY + 11 * TS + 20, TS * 2 - 12, TS - 26, 10); g.fillStyle = '#7a3b2e'; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 6; i++) g.fillRect(OX + 22 * TS + 16 + i * 20, OY + 11 * TS + 28, 8, TS - 42);
    g.fillStyle = '#9fa7b8';
    g.fillRect(OX + DIV * TS, OY + 9 * TS, TS, TS * 2);
    g.strokeStyle = INK; g.lineWidth = 3;
    g.strokeRect(OX + DIV * TS + 6, OY + 9 * TS + 4, TS - 12, TS * 2 - 8);
    const sh = g.createLinearGradient(OX + (DIV + 1) * TS, 0, OX + (DIV + 1) * TS + 40, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.18)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.fillRect(OX + (DIV + 1) * TS, OY, 40, MH * TS);
    return c;
  }

  // =========================================================
  // Sesli anonslar: Gemini TTS ile üretilmiş kısa klipler (js/games/kitchen-voice.js)
  // =========================================================
  const Voice = {
    buf: null, loading: false, endAt: 0, cd: {}, gain: null,
    level() { const S = FG.State; return (S && S.settings && S.settings.voice) || 'full'; },
    init() {
      if (this.buf || this.loading) return;
      this.loading = true;
      const go = () => {
        const D = FG.KitchenVoiceData;
        if (!D || !A.ctx) { this.loading = false; return; }
        const buf = {};
        for (const k in D) {
          const bin = atob(D[k]);
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          A.ctx.decodeAudioData(u8.buffer).then((b) => { buf[k] = b; }, () => {});
        }
        this.buf = buf;
        this.loading = false;
      };
      if (FG.KitchenVoiceData) { go(); return; }
      const sc = document.createElement('script');
      sc.src = 'js/games/kitchen-voice.js?v=10';
      sc.onload = go;
      sc.onerror = () => { this.loading = false; this.failed = true; };
      document.head.appendChild(sc);
    },
    // ids sırayla, arka arkaya çalar. key + cd aynı anonsun art arda tekrarını keser.
    say(ids, o) {
      o = o || {};
      const lv = this.level();
      if (lv === 'off' || (o.order && lv !== 'full')) return false;
      if (!this.buf || !A.ctx || A.locked()) return false;
      const now = A.ctx.currentTime;
      if (o.key && (this.cd[o.key] || 0) > now) return false;
      const list = [];
      for (const id of ids) if (this.buf[id]) list.push(this.buf[id]);
      if (!list.length) return false;
      if (this.endAt - now > (o.prio ? 4 : 1.4)) return false; // sıra uzadıysa önemsiz anonsu atla
      if (o.key) this.cd[o.key] = now + (o.cd || 4);
      if (!this.gain) { this.gain = A.ctx.createGain(); this.gain.gain.value = 1.2; this.gain.connect(A.sfxBus); }
      let t = Math.max(now + 0.03, this.endAt + 0.1);
      for (const b of list) {
        const src = A.ctx.createBufferSource();
        src.buffer = b;
        src.connect(this.gain);
        src.start(t);
        t += b.duration - 0.1 + (o.gap || 0);
      }
      this.endAt = t;
      return true;
    },
  };

  // =========================================================
  // Oyun
  // =========================================================
  class Kitchen {
    constructor(ctx) {
      this.ctx = ctx;
      this.story = ctx.len === 'story';
      const L = { short: [2, 165], normal: [4, 190], long: [7, 215], story: [9999, 205] }[ctx.len] || [4, 190];
      this.days = L[0];
      this.dayLen = L[1];
      this.day = 0;
      this.money = this.story ? 200 : 140;
      this.earned = 0;
      this.rep = 5;
      this.gt = 0;
      this.frame = 0;
      this.name = 'Fred Lokantası';
      this.created = Date.now();
      this.totalServed = 0;
      this.mods = { chop: 1, speed: 1, cook: 1, patience: 1, tips: 1, wash: 1, menu: 1, plates: 6, cap: 10 };
      this.owned = new Set();
      this.pts = {};
      this.stats = {};
      ctx.players.forEach((p) => { this.pts[p.slot] = 0; this.stats[p.slot] = { served: 0, cooked: 0, washed: 0 }; });
      this.parseMap();
      this.floor = buildFloor();
      this.strips = buildStrips(this);
      this.rowSt = [];
      for (let y = 0; y < MH; y++) this.rowSt.push(this.stations.filter((s) => s.y === y));
      this.players = ctx.players.map((p, i) => {
        const sp = SPAWNS[i % 4];
        return { p, x: tc(sp[0]), y: tr(sp[1]), vx: 0, vy: 0, fx: 0, fy: 1, role: 'chef', hold: null, anim: { dir: 'down' }, say: null, sayT: 0, sayCD: 0, work: 0, changeT: 0, lead: null, target: null, pushT: 0, working: false, pc: null };
      });
      // iki ve daha fazla oyuncuda yarısı garson olarak salonda başlar
      const nW = Math.floor(this.players.length / 2);
      for (let i = 0; i < nW; i++) this.players[this.players.length - 1 - i].role = 'waiter';
      this.groups = [];
      this.tickets = [];
      this.bots = [];
      this.custId = 0;
      this.ticketId = 0;
      this.drawList = [];
      this.delivery = null;
      this.supplier = null;
      this.newTicket = null;
      this.book = 0;
      this.flash = null;
      this.said = {};
      this.sel = 0;
      this.save = this.story ? loadSave() : null;
      Voice.init();
      if (this.story) {
        this.phase = this.save ? 'title' : 'naming';
        this.phaseT = 0;
        this.confirmNew = false;
        this.initNaming();
        this.placePlayers();
      } else this.startDay();
      this.noCount = this.story || this.phase === 'tour';
    }
    parseMap() {
      this.st = [];
      this.stations = [];
      for (let y = 0; y < MH; y++) {
        const row = [];
        for (let x = 0; x < MW; x++) {
          const ch = MAP[y][x];
          let s = null;
          if (CRATE[ch]) s = { type: 'crate', kind: CRATE[ch] };
          else if (ST_TYPE[ch]) s = { type: ST_TYPE[ch] };
          else if (ch === '#' || ch === 'h') s = { type: 'wall', kind: ch };
          if (s) {
            s.x = x; s.y = y; s.item = null;
            if (s.type === 'pot') { s.n = 0; s.cook = 0; s.ready = false; s.by = null; }
            if (s.type === 'sink') { s.dirty = 0; s.prog = 0; }
            if (s.type === 'return') s.dirty = 0;
            if (s.type === 'rack') s.clean = 0;
            if (s.type === 'crate') { s.stock = 10; s.warned = 0; }
            if (s.type === 'cabinet') s.sets = [{ type: 'clean', dirt: 0 }, { type: 'clean', dirt: 0 }];
            if (s.type !== 'wall') this.stations.push(s);
          }
          row.push(s);
        }
        this.st.push(row);
      }
      for (let y = 0; y < MH; y++) {
        for (let x = 0; x < MW; x++) {
          const s = this.st[y][x];
          if (!s || s.type !== 'wall') continue;
          const isW = (xx, yy) => xx >= 0 && yy >= 0 && xx < MW && yy < MH && this.st[yy][xx] && this.st[yy][xx].type === 'wall' && this.st[yy][xx].kind === s.kind;
          s.mask = (isW(x - 1, y) ? 1 : 0) | (isW(x + 1, y) ? 2 : 0) | (isW(x, y - 1) ? 4 : 0) | (isW(x, y + 1) ? 8 : 0);
        }
      }
      this.racks = this.stations.filter((s) => s.type === 'rack');
      this.sinks = this.stations.filter((s) => s.type === 'sink');
      this.passes = this.stations.filter((s) => s.type === 'pass');
      this.retWin = this.stations.find((s) => s.type === 'return');
      this.crates = this.stations.filter((s) => s.type === 'crate');
      this.crateOf = {};
      for (const c of this.crates) this.crateOf[c.kind] = c;
      this.tables = TABLES.map((t, i) => {
        const tb = { id: i, n: i + 1, x: t.x, y: t.y, seats: t.seats, group: null, coins: 0, dirty: 0, served: [], tiles: [], chairs: [], stain: 0, sprayed: false, wipe: 0, qual: 'clean' };
        if (t.seats === 2) {
          tb.tiles.push([t.x, t.y]);
          tb.chairs.push({ x: t.x - 1, y: t.y, face: 'right' }, { x: t.x + 1, y: t.y, face: 'left' });
          tb.cx = tc(t.x);
        } else {
          tb.tiles.push([t.x, t.y], [t.x + 1, t.y]);
          tb.chairs.push({ x: t.x, y: t.y - 1, face: 'down' }, { x: t.x + 1, y: t.y - 1, face: 'down' }, { x: t.x, y: t.y + 1, face: 'up' }, { x: t.x + 1, y: t.y + 1, face: 'up' });
          tb.cx = OX + (t.x + 1) * TS;
        }
        tb.cy = tr(t.y);
        return tb;
      });
      this.deco = new Set(DECOR.map(([x, y]) => y * MW + x));
      this.obj = [];
      for (let y = 0; y < MH; y++) this.obj.push(new Array(MW).fill(null));
      for (const tb of this.tables) {
        for (const [x, y] of tb.tiles) this.obj[y][x] = { kind: 'table', t: tb };
        tb.chairs.forEach((c, i) => (this.obj[c.y][c.x] = { kind: 'chair', t: tb, seat: i }));
      }
    }
    solidFor(o, x, y) {
      if (x < 0 || y < 0 || x >= MW || y >= MH) return true;
      if (this.obj[y][x] || this.deco.has(y * MW + x)) return true;
      const ch = MAP[y][x];
      if (ch === '+') return o.role === 'chef';
      return !(ch === '.' || ch === ',');
    }
    custWalk(x, y) {
      if (x < 0 || y < 0 || x >= MW || y > MH) return false;
      if (y === MH) return x === 22 || x === 23;
      if (y === MH - 1) return MAP[y][x] === 'E';
      if (x <= DIV || x >= MW - 1 || y < 1) return false;
      if (this.obj[y][x] || this.deco.has(y * MW + x)) return false;
      return MAP[y][x] === ',';
    }
    kWalk(x, y) {
      if (x === DOOR_K[0] && y === DOOR_K[1]) return true;
      return x >= 0 && y >= 0 && x < DIV && y < MH && MAP[y][x] === '.';
    }
    path(sx, sy, tx, ty, kitchen) {
      if (sx === tx && sy === ty) return [];
      const RW = MW, RH = MH + 1, N = RW * RH;
      const prev = new Int16Array(N).fill(-1);
      const s0 = sy * RW + sx, t0 = ty * RW + tx;
      if (s0 < 0 || s0 >= N || t0 < 0 || t0 >= N) return null;
      const q = [s0];
      prev[s0] = s0;
      for (let qi = 0; qi < q.length; qi++) {
        const c = q[qi];
        if (c === t0) break;
        const cx = c % RW, cy = (c / RW) | 0;
        for (let d = 0; d < 4; d++) {
          const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= RW || ny >= RH) continue;
          const ni = ny * RW + nx;
          if (prev[ni] !== -1) continue;
          if (ni !== t0 && !(kitchen ? this.kWalk(nx, ny) : this.custWalk(nx, ny))) continue;
          prev[ni] = c;
          q.push(ni);
        }
      }
      if (prev[t0] === -1) return null;
      const out = [];
      for (let c = t0; c !== s0; c = prev[c]) out.push([c % RW, (c / RW) | 0]);
      return out.reverse();
    }
    get menu() { return RECIPES.filter((r) => r.day <= this.day); }
    get drinks() { return Object.keys(DRINKS).filter((k) => DRINKS[k].day <= this.day); }

    // ---------- günler ----------
    placePlayers() {
      let wi = 0, ci = 0;
      for (const o of this.players) {
        const sp = o.role === 'waiter' ? [16 + 3 * (wi++ % 3), 9] : SPAWNS[ci++ % 4];
        o.x = tc(sp[0]); o.y = tr(sp[1]); o.vx = 0; o.vy = 0;
        o.anim.dir = 'down'; o.fx = 0; o.fy = 1;
      }
    }
    startDay() {
      this.day++;
      this.dayT = this.dayLen;
      this.spawnT = 6;
      this.dayStats = { served: 0, angry: 0, tips: 0, income: 0, spent: 0, stain: 0 };
      this.dayFailed = false;
      for (const s of this.stations) {
        s.item = null;
        if (s.type === 'pot') { s.n = 0; s.cook = 0; s.ready = false; s.by = null; }
        if (s.type === 'sink') { s.dirty = 0; s.prog = 0; }
        if (s.type === 'return') s.dirty = 0;
        if (s.type === 'crate') s.warned = 0;
        if (s.type === 'cabinet') s.sets = [{ type: 'clean', dirt: 0 }, { type: 'clean', dirt: 0 }];
      }
      const per = Math.floor(this.mods.plates / this.racks.length);
      this.racks.forEach((r, i) => (r.clean = per + (i < this.mods.plates % this.racks.length ? 1 : 0)));
      for (const t of this.tables) { t.group = null; t.coins = 0; t.dirty = 0; t.served = []; t.stain = 0; t.sprayed = false; t.wipe = 0; t.qual = 'clean'; }
      this.groups = [];
      this.tickets = [];
      this.newTicket = null;
      this.delivery = null;
      this.supplier = null;
      for (const o of this.players) { o.hold = null; o.lead = null; o.work = 0; o.pc = null; o.working = false; }
      this.placePlayers();
      this.makeBots();
      this.goal = this.story ? { n: Math.min(26, 3 + this.day * 2), bonus: 30 + Math.min(this.day, 15) * 10, done: false } : null;
      const fresh = RECIPES.filter((r) => r.day === this.day).map((r) => r.n).concat(Object.keys(DRINKS).filter((k) => DRINKS[k].day === this.day).map((k) => DRINKS[k].n));
      if (this.story) this.introSub = STORY[this.day - 1] || STORY_MORE[(this.day - STORY.length - 1) % STORY_MORE.length];
      else this.introSub = this.day === 1 ? 'Menüde Salata, Hamburger ve Ayran var' : fresh.length ? 'Menüye eklendi: ' + fresh.join(', ') : 'Bugün kapı hiç durmayacak';
      let tour = false;
      if (this.day === 1) {
        if (this.story) tour = !!this.newShop;
        else { try { tour = !localStorage.getItem(TOUR_KEY); } catch (e) { tour = false; } }
      }
      this.tourI = 0;
      this.tourT = 0;
      this.phase = tour ? 'tour' : 'intro';
      this.phaseT = 0;
      this.said = {};
      this.sel = 0;
    }
    makeBots() {
      this.bots = [];
      if (this.owned.has('waiterbot')) this.bots.push(this.newBot('waiter', 13, 2));
      if (this.owned.has('cleanbot')) this.bots.push(this.newBot('clean', 14, 10));
    }
    newBot(kind, tx, ty) {
      return { kind, x: tc(tx), y: tr(ty), home: [tx, ty], anim: { dir: 'down' }, path: null, task: null, hold: null, think: 0, wiping: null, t: Math.random() * 5 };
    }
    endDay(early) {
      for (const t of this.tables) if (t.coins) { this.money += t.coins; this.earned += t.coins; this.dayStats.income += t.coins; t.coins = 0; }
      for (const gr of this.groups) if (gr.state !== 'leave' && gr.state !== 'angry') this.custLeaveAll(gr, false);
      for (const o of this.players) { o.lead = null; o.working = false; o.pc = null; }
      if (this.delivery) { this.deliverNow(this.delivery.items); this.delivery = null; }
      if (this.supplier) { this.deliverNow(this.supplier.items); this.supplier = null; }
      this.newTicket = null;
      this.dayFailed = !!early;
      if (this.goal && !early && this.dayStats.served >= this.goal.n) {
        this.goal.done = true;
        this.money += this.goal.bonus;
        this.earned += this.goal.bonus;
      }
      if (this.story && early) this.rep = 1.5;
      this.phase = 'summary';
      this.phaseT = 0;
      this.sel = SHOP.length;
      const last = !this.story && this.day >= this.days;
      this.writeStory();
      Voice.say(['gun_bitti'], { prio: true });
      if (this.goal && this.goal.done) Voice.say(['hedef_tamam'], { prio: true });
      if (last) { A.play('win'); this.finishGame(false); }
      else A.play('solved');
    }
    deliverNow(items) {
      for (const k in items) { const c = this.crateOf[k]; if (c) c.stock = Math.min(this.mods.cap, c.stock + items[k]); }
    }
    applyBuy(u, silent) {
      const m = this.mods;
      if (!u.repeat) this.owned.add(u.id);
      if (u.id === 'knife') m.chop = 1.4;
      else if (u.id === 'stove') m.cook = 1.3;
      else if (u.id === 'soap') m.wash = 2;
      else if (u.id === 'plates') m.plates += 4;
      else if (u.id === 'shoes') m.speed = 1.15;
      else if (u.id === 'music') m.patience *= 1.2;
      else if (u.id === 'decor') { m.patience *= 1.1; if (!silent) this.rep = Math.min(5, this.rep + 0.5); }
      else if (u.id === 'menu') m.menu = 0.5;
      else if (u.id === 'tips') m.tips = 1.35;
      else if (u.id === 'depot') m.cap = 16;
      else if (u.id === 'restock') for (const c of this.crates) c.stock = m.cap;
    }
    restockPrice() {
      let v = 0;
      for (const c of this.crates) v += (this.mods.cap - c.stock) * UNIT[c.kind];
      return Math.round(v * 0.9);
    }
    itemPrice(u) { return u.id === 'restock' ? this.restockPrice() : u.price; }
    buy(u) {
      if (!u.repeat && this.owned.has(u.id)) { this.flash = { t: 1.4, text: 'Bu zaten alındı' }; A.play('error'); return; }
      const price = this.itemPrice(u);
      if (u.id === 'restock' && price <= 0) { this.flash = { t: 1.4, text: 'Kasalar zaten dolu' }; A.play('error'); return; }
      if (this.money < price) { this.flash = { t: 1.6, text: 'Kasada yeterli para yok' }; A.play('error'); Voice.say(['para_yok'], { key: 'para', cd: 4 }); return; }
      this.money -= price;
      this.applyBuy(u);
      if (u.icon.startsWith('r_') && u.id !== 'auto' && u.id !== 'chopper') this.newRobot = true;
      A.play(u.icon.startsWith('r_') ? 'robot' : 'powerup');
      A.play('register');
      this.flash = { t: 1.4, text: u.n + ' alındı', ok: true };
      this.writeStory();
    }
    loadStory(d) {
      this.name = d.name;
      this.day = Math.max(0, (d.day | 0) - 1);
      this.money = Math.max(0, +d.money || 0);
      this.earned = Math.max(0, +d.earned || 0);
      this.rep = U.clamp(d.rep == null ? 5 : +d.rep, 1, 5);
      this.totalServed = d.served | 0;
      this.created = d.created || Date.now();
      (d.owned || []).forEach((id) => { const u = SHOP_ID[id]; if (u && !u.repeat) this.applyBuy(u, true); });
      if (d.stock) for (const c of this.crates) if (d.stock[c.kind] != null) c.stock = U.clamp(d.stock[c.kind] | 0, 0, this.mods.cap);
    }
    writeStory() {
      if (!this.story) return;
      const stock = {};
      for (const c of this.crates) stock[c.kind] = c.stock;
      writeSave({ v: 1, name: this.name, day: this.day + 1, money: Math.round(this.money), earned: Math.round(this.earned), rep: Math.round(this.rep * 100) / 100, owned: [...this.owned], stock, served: this.totalServed, created: this.created, last: Date.now() });
    }
    finishGame(closed) {
      if (this.over) return;
      this.over = true;
      this.closed = closed;
      const scores = {}, display = {};
      this.ctx.players.forEach((p) => {
        scores[p.slot] = Math.round(this.pts[p.slot]);
        const s = this.stats[p.slot];
        display[p.slot] = Math.round(this.pts[p.slot]) + ' puan · ' + s.served + ' servis · ' + s.cooked + ' tabak';
      });
      const headline = this.story ? this.name + ' · ' + this.day + '. gün sonunda kaydedildi · Kasa ' + this.fmt(this.money)
        : closed ? 'Lokanta ' + this.day + '. gün kapandı. Toplam kazanç: ' + this.fmt(this.earned) : this.days + ' günde kasaya ' + this.fmt(this.earned) + ' girdi';
      const res = { scores, display, headline };
      if (this.ctx.mode === 'team') {
        res.teamScores = {};
        this.ctx.teams.forEach((t) => (res.teamScores[t.id] = t.members.reduce((a, m) => a + Math.round(this.pts[m.slot] || 0), 0)));
      }
      this.endT = closed ? 2.8 : 3.4;
      this.endMax = this.endT;
      this.result = res;
    }
    fmt(v) { return NUM.format(Math.round(v)) + ' ₺'; }
    give(slot, v) { if (slot != null && this.pts[slot] != null) this.pts[slot] += v; }
    giveSet(set, v) { set.forEach((s) => this.give(s, v)); }

    // ---------- müşteriler ----------
    spawnGroup() {
      const qn = this.groups.filter((g) => g.state === 'queue' || g.state === 'arrive' || g.state === 'back').length;
      if (qn >= QUEUE.length) return false;
      // tek 4 kişilik masa var: aynı anda ikinci kalabalık grup gelmez
      const bigActive = this.groups.some((g) => g.members.length > 2 && g.state !== 'leave' && g.state !== 'angry');
      const r = Math.random();
      let n = r < 0.42 ? 1 : r < 0.86 ? 2 : this.day >= 3 ? (r < 0.94 ? 3 : 4) : 2;
      if (n > 2 && bigActive) n = 2;
      const sps = ['cat', 'bear', 'bunny', 'fox', 'frog', 'mouse', 'dog', 'chick', 'penguin', 'panda'];
      const cols = ['#c47f5a', '#8f9bb3', '#a3b86c', '#d9a441', '#9a7bb5', '#6aa6a0', '#c96f7a', '#7d8fa8', '#b5a27a', '#d08c60'];
      const hats = ['none', 'none', 'none', 'beanie', 'cap', 'glasses', 'tophat', 'flower', 'bow', 'phones'];
      const menu = this.menu, drinks = this.drinks;
      const gr = { id: ++this.custId, state: 'arrive', members: [], pat: 1, table: null, leader: null, t: 0, warned: false, say: null, stink: 0 };
      for (let i = 0; i < n; i++) {
        gr.members.push({
          look: { sp: U.pick(sps), hat: U.pick(hats), color: U.pick(cols) },
          x: tc(22 + (i % 2)) + U.rand(-8, 8), y: tr(MH) - 20 + i * 12, anim: { dir: 'up' }, path: null, pathT: 0,
          state: 'walk', seat: -1, food: this.pickFood(menu), drink: drinks.length && Math.random() < 0.5 ? U.pick(drinks) : null,
          gotFood: false, gotDrink: false, eatT: 0, done: false, seed: Math.random() * 9, voice: Math.random() < 0.5 ? 'm' : 'f',
        });
      }
      this.groups.push(gr);
      A.play('doorbell');
      Voice.say([Math.random() < 0.6 ? 'musteri_geldi' : 'musteri_geldi2'], { key: 'arrive', cd: 9 });
      if (qn + 1 >= 3) Voice.say(['sira_var'], { key: 'queue', cd: 25 });
      return true;
    }
    // stokta olmayan yemek daha az istenir: malzeme bitince lokanta kilitlenmesin
    pickFood(menu) {
      const w = menu.map((r) => (r.parts.every((k) => (k === 'soup' ? this.stockOf('tomato') >= 2 : this.stockOf(k) > 0)) ? 1 : 0.12));
      let x = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < menu.length; i++) { x -= w[i]; if (x <= 0) return menu[i].id; }
      return menu[menu.length - 1].id;
    }
    stockOf(kind) {
      const c = this.crateOf[kind];
      return c ? c.stock + this.pendingOf(kind) : 99;
    }
    pendingOf(kind) {
      let n = 0;
      if (this.delivery) n += this.delivery.items[kind] || 0;
      if (this.supplier) n += this.supplier.items[kind] || 0;
      return n;
    }
    custVoice(gr, key, chance) {
      if (Math.random() > (chance == null ? 1 : chance)) return;
      const m = gr.members[0];
      let id = (m.voice === 'f' ? 'cf_' : 'cm_') + key;
      if (Voice.buf && !Voice.buf[id]) id = 'cm_' + key;
      Voice.say([id], { key: 'cust', cd: 2.2 });
    }
    tableReaction(gr) {
      const tb = gr.table;
      let txt = null, pen = 0, rp = 0, key = null;
      if (tb.stain) { txt = 'Iyy, masa pis!'; pen = 0.3; rp = 0.15; key = 'iyy'; }
      else if (tb.qual === 'smelly') { txt = 'Öğğ, bu ne koku?'; pen = 0.25; rp = 0.12; key = 'ogg'; gr.stink = 4; }
      else if (tb.qual === 'dry') { txt = 'Masa yapış yapış...'; pen = 0.1; rp = 0.03; key = 'yapis'; }
      tb.qual = 'used';
      if (!txt) return;
      gr.pat = Math.max(0.05, gr.pat - pen);
      this.rep = Math.max(0, this.rep - rp);
      this.dayStats.stain++;
      gr.say = { text: txt, t: 3.2, bad: true };
      this.custVoice(gr, key, 1);
      A.play(key === 'ogg' ? 'stink' : 'grumble', { p: 1.15 });
      this.checkRep();
    }
    // boş masa yoksa grubu almaya izin verme: garsonun elinde kalmasın
    seatProblem(gr, o) {
      const n = gr.members.length;
      const free = this.tables.filter((t) => !t.group && !t.dirty && !t.coins).map((t) => t.seats).sort((a, b) => a - b);
      const need = this.players.filter((p) => p !== o && p.lead).map((p) => p.lead.members.length).concat([n]).sort((a, b) => b - a);
      for (const k of need) {
        const i = free.findIndex((x) => x >= k);
        if (i < 0) {
          const messy = this.tables.some((t) => !t.group && t.seats >= n && (t.dirty || t.coins));
          return messy ? 'Önce bir masayı topla' : n > 2 ? n + ' kişilik boş masa yok' : 'Boş masa yok';
        }
        free.splice(i, 1);
      }
      return null;
    }
    sendBack(o) {
      const gr = o.lead;
      if (!gr) return false;
      o.lead = null;
      gr.leader = null;
      gr.state = 'back';
      gr.backT = 0;
      gr.members.forEach((m) => (m.path = null));
      this.groups.splice(this.groups.indexOf(gr), 1);
      this.groups.unshift(gr);
      A.play('back');
      FX.float('Sırada bekleyin', gr.members[0].x, gr.members[0].y - 110, { color: '#f4ecdc', size: 24 });
      return true;
    }
    queueIndex(gr) {
      let i = 0;
      for (const g of this.groups) {
        if (g === gr) return i;
        if (g.state === 'queue' || g.state === 'arrive' || g.state === 'back') i++;
      }
      return i;
    }
    patRate(gr) {
      const k = this.mods.patience * (1 - 0.035 * (Math.min(this.day, 10) - 1)) * (this.day === 1 ? 1.25 : 1);
      if (gr.state === 'queue' || gr.state === 'arrive' || gr.state === 'back') return 1 / (55 * k);
      if (gr.state === 'order') return 1 / (42 * k);
      if (gr.state === 'wait') {
        const left = gr.members.some((m) => !m.gotFood || (m.drink && !m.gotDrink));
        return left ? 1 / ((72 + 14 * gr.members.length) * k) : 0;
      }
      if (gr.state === 'follow' || gr.state === 'seating') return 1 / (110 * k);
      return 0;
    }
    moveCust(m, dt, speed) {
      if (!m.path || !m.path.length) { C.step(m.anim, 0, 0, dt, 150); return true; }
      const [tx, ty] = m.path[0];
      const gx = tc(tx), gy = tr(ty);
      const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy);
      const sp = speed || 150;
      let vx = 0, vy = 0;
      if (d < sp * dt + 2) { m.x = gx; m.y = gy; m.path.shift(); }
      else { vx = (dx / d) * sp; vy = (dy / d) * sp; m.x += vx * dt; m.y += vy * dt; }
      C.step(m.anim, vx, vy, dt, 150);
      return !m.path.length;
    }
    custTile(m) { return [U.clamp(tileOf(m.x, OX), 0, MW - 1), U.clamp(tileOf(m.y, OY), 0, MH)]; }
    nearestWalk(tx, ty) {
      if (this.custWalk(tx, ty)) return [tx, ty];
      let best = null, bd = 1e9;
      for (let yy = ty - 3; yy <= ty + 3; yy++) for (let xx = tx - 3; xx <= tx + 3; xx++) {
        if (!this.custWalk(xx, yy) || yy >= MH - 1) continue;
        const dd = Math.abs(xx - tx) + Math.abs(yy - ty);
        if (dd < bd) { bd = dd; best = [xx, yy]; }
      }
      return best;
    }
    updateGroups(dt) {
      for (const gr of this.groups) {
        gr.t += dt;
        if (gr.say) { gr.say.t -= dt; if (gr.say.t <= 0) gr.say = null; }
        if (gr.stink > 0) gr.stink -= dt;
        const rate = this.patRate(gr);
        if (rate && this.phase === 'service') {
          gr.pat -= rate * dt;
          if (gr.pat < 0.3 && !gr.warned) {
            gr.warned = true;
            A.play('grumble', { p: 1.1 });
            this.custVoice(gr, 'bekledik', 0.8);
            Voice.say(['sabirsiz'], { key: 'impat', cd: 20 });
          }
          if (gr.pat <= 0) { this.angryLeave(gr); continue; }
        }
        if (gr.state === 'arrive' || gr.state === 'queue') {
          const qs = QUEUE[Math.min(this.queueIndex(gr), QUEUE.length - 1)];
          let settled = true;
          gr.members.forEach((m, i) => {
            const gx = tc(qs[0]) + (i % 2 ? 20 : -16), gy = tr(qs[1] - (i > 1 ? 1 : 0)) + (i % 2 ? 8 : -4);
            const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy);
            if (d > 3) {
              settled = false;
              const sp = Math.min(150, d * 5);
              const vx = (dx / d) * sp, vy = (dy / d) * sp;
              m.x += vx * dt; m.y += vy * dt;
              C.step(m.anim, vx, vy, dt, 150);
            } else {
              C.step(m.anim, 0, 0, dt, 150);
              m.anim.dir = 'up';
            }
          });
          if (gr.state === 'arrive' && (settled || gr.t > 3)) gr.state = 'queue';
        } else if (gr.state === 'follow') {
          const w = gr.leader;
          if (!w || w.lead !== gr || w.role !== 'waiter') { gr.state = 'queue'; gr.leader = null; continue; }
          gr.members.forEach((m, i) => {
            const tgt = i === 0 ? w : gr.members[i - 1];
            m.pathT -= dt;
            const dist = Math.hypot(tgt.x - m.x, tgt.y - m.y);
            if (dist > TS * 0.95) {
              if (m.pathT <= 0 || !m.path || !m.path.length) {
                m.pathT = 0.35;
                const [sx, sy] = this.custTile(m);
                const near = this.nearestWalk(U.clamp(tileOf(tgt.x, OX), DIV + 1, MW - 2), U.clamp(tileOf(tgt.y, OY), 1, MH - 2));
                m.path = near ? this.path(sx, sy, near[0], near[1]) || [] : [];
              }
              this.moveCust(m, dt, 180);
            } else {
              m.path = null;
              C.step(m.anim, 0, 0, dt, 150);
            }
          });
        } else if (gr.state === 'seating') {
          let all = true;
          gr.members.forEach((m) => {
            if (m.state === 'seated') return;
            const ch = gr.table.chairs[m.seat];
            if (!m.path) {
              const [sx, sy] = this.custTile(m);
              m.path = this.path(sx, sy, ch.x, ch.y) || [[ch.x, ch.y]];
            }
            if (this.moveCust(m, dt, 165)) { m.state = 'seated'; m.anim.dir = ch.face; m.anim.moving = 0; A.play('place', { p: 1.4 }); }
            else all = false;
          });
          if (all) { gr.state = 'menu'; gr.menuT = U.rand(3, 5.5) * this.mods.menu; gr.pat = Math.min(1, gr.pat + 0.25); this.tableReaction(gr); }
        } else if (gr.state === 'back') {
          gr.backT += dt;
          const qs = QUEUE[Math.min(this.queueIndex(gr), QUEUE.length - 1)];
          let all = true;
          gr.members.forEach((m) => {
            if (!m.path) { const [sx, sy] = this.custTile(m); m.path = this.path(sx, sy, qs[0], qs[1]) || []; }
            if (!this.moveCust(m, dt, 175)) all = false;
          });
          if (all || gr.backT > 10) { gr.state = 'queue'; gr.members.forEach((m) => (m.path = null)); }
        } else if (gr.state === 'menu') {
          gr.menuT -= dt;
          if (gr.menuT <= 0) { gr.state = 'order'; A.play('pop', { p: 1.3 }); this.custVoice(gr, 'siparis', 0.45); }
        } else if (gr.state === 'wait') {
          let allDone = true;
          gr.members.forEach((m) => {
            if (m.gotFood && !m.done) {
              m.eatT += dt;
              if (Math.random() < dt * 2) FX.burst(m.x + U.rand(-10, 10), m.y - 46, { n: 1, color: ['#f2d49b', '#e8b26a'], speed: [20, 60], size: 3, life: [0.3, 0.5], g: 200 });
              if (m.eatT > 6.5) { m.done = true; A.play('yum', { p: U.rand(0.9, 1.15) }); }
            }
            if (!m.done || (m.drink && !m.gotDrink)) allDone = false;
          });
          if (allDone) this.payGroup(gr);
        } else if (gr.state === 'leave' || gr.state === 'angry') {
          let gone = true;
          gr.members.forEach((m) => {
            if (m.state === 'gone') return;
            if (!m.path) {
              const [sx, sy] = this.custTile(m);
              const ex = Math.random() < 0.5 ? 22 : 23;
              m.path = this.path(sx, sy, ex, MH) || [[ex, MH]];
            }
            if (this.moveCust(m, dt, gr.state === 'angry' ? 230 : 150)) m.state = 'gone';
            else gone = false;
          });
          if (gone) gr.dead = true;
        }
      }
      if (this.groups.some((g) => g.dead)) this.groups = this.groups.filter((g) => !g.dead);
    }
    custLeaveAll(gr, angry) {
      const sat = gr.members.some((m) => m.state === 'seated');
      gr.state = angry ? 'angry' : 'leave';
      gr.members.forEach((m) => { m.path = null; m.state = 'walk'; });
      if (gr.leader && gr.leader.lead === gr) gr.leader.lead = null;
      gr.leader = null;
      this.tickets = this.tickets.filter((t) => t.group !== gr);
      if (this.newTicket && this.newTicket.tk.group === gr) this.newTicket = null;
      if (gr.table) {
        const tb = gr.table;
        if (tb.group === gr) tb.group = null;
        // yarım kalan yemeklerin tabakları masada kirli kalır
        const eaten = tb.served.filter((s) => s.food).length;
        if (angry) tb.dirty += eaten;
        tb.served = [];
        if (sat) { tb.stain = 1; tb.sprayed = false; tb.wipe = 0; tb.qual = null; }
      }
    }
    angryLeave(gr) {
      const m = gr.members[0];
      this.custVoice(gr, 'gidiyoruz', 1);
      this.custLeaveAll(gr, true);
      this.rep = Math.max(0, this.rep - 0.6);
      this.dayStats.angry++;
      FX.float('Kızgın müşteri', m.x, m.y - 110, { color: '#ff5b4a', size: 30 });
      A.play('grumble', { p: 0.9 });
      Voice.say(['kizgin'], { key: 'angry', cd: 15 });
      this.checkRep();
    }
    checkRep() {
      if (this.rep > 0.5 || this.over || this.phase !== 'service') return;
      if (this.story) this.endDay(true);
      else this.finishGame(true);
    }
    payGroup(gr) {
      const tb = gr.table;
      let base = 0;
      gr.members.forEach((m) => { base += RID[m.food].price; if (m.drink) base += DRINKS[m.drink].price; });
      const tip = Math.round(base * (0.08 + 0.4 * U.clamp(gr.pat, 0, 1)) * this.mods.tips);
      tb.coins += base + tip;
      tb.dirty += gr.members.length;
      this.dayStats.served += gr.members.length;
      this.dayStats.tips += tip;
      if (gr.pat > 0.5) this.rep = Math.min(5, this.rep + 0.12);
      if (gr.pat > 0.6) this.custVoice(gr, 'lezzet', 0.45);
      this.totalServed += gr.members.length;
      A.play('coin', { p: 1.2 });
      Voice.say(['hesap'], { key: 'bill', cd: 16 });
      FX.float('Hesap masada', tb.cx, tb.cy - 70, { color: '#ffc83d', size: 26 });
      tb.served = [];
      this.custLeaveAll(gr, false);
    }

    // ---------- oyuncu ----------
    sayTo(o, text) {
      if (o.sayCD > 0 && o.say === text) return;
      o.say = text; o.sayT = 1.8; o.sayCD = 1.2;
      A.play('error', { gap: 0.25 });
    }
    move(o, dt) {
      const c = o.p.in;
      let ix = c.x, iy = c.y;
      const m = Math.hypot(ix, iy);
      if (m > 1) { ix /= m; iy /= m; }
      const run = c.down('x') && m > 0.3;
      const spd = (run ? 470 : 320) * this.mods.speed * (o.changeT > 0 ? 0 : 1);
      o.vx = U.damp(o.vx, ix * spd, 16, dt);
      o.vy = U.damp(o.vy, iy * spd, 16, dt);
      if (m > 0.3) { const k = Math.hypot(ix, iy); o.fx = ix / k; o.fy = iy / k; }
      this.collideMove(o, o.vx * dt, o.vy * dt, dt);
      C.step(o.anim, o.vx, o.vy, dt, 320);
      if (o.anim.stepped) A.play('step', { surface: o.x > OX + DIV * TS ? 'wood' : 'stone', v: run ? 0.9 : 0.6, key: 's' + o.p.slot, gap: 0.08 });
      if (run && Math.random() < dt * 14) FX.burst(o.x, o.y - 2, { n: 1, color: ['rgba(255,255,255,0.6)'], speed: [10, 40], size: 5, life: [0.25, 0.4], angle: Math.atan2(-o.vy, -o.vx), spread: 0.8 });
    }
    collideMove(o, dx, dy, dt) {
      const r = 22;
      const blocked = (nx, ny) => {
        const x0 = tileOf(nx - r, OX), x1 = tileOf(nx + r, OX), y0 = tileOf(ny - r * 0.7, OY), y1 = tileOf(ny + r * 0.5, OY);
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
          if (!this.solidFor(o, tx, ty)) continue;
          const bx = OX + tx * TS, by = OY + ty * TS;
          const cx = U.clamp(nx, bx, bx + TS), cy = U.clamp(ny, by, by + TS);
          if ((nx - cx) ** 2 + ((ny - cy) * 1.4) ** 2 < r * r) return MAP[ty] && MAP[ty][tx] === '+' ? 'door' : 'wall';
        }
        return null;
      };
      let b = dx ? blocked(o.x + dx, o.y) : null;
      if (!b) o.x += dx;
      let b2 = dy ? blocked(o.x, o.y + dy) : null;
      if (!b2) o.y += dy;
      if ((b === 'door' || b2 === 'door') && o.role === 'chef') {
        o.pushT += dt;
        if (o.pushT > 0.3) { o.pushT = 0; this.sayTo(o, 'Önlükle salona çıkılmaz'); }
      }
      for (const q of this.players) {
        if (q === o) continue;
        const ddx = o.x - q.x, ddy = o.y - q.y, d = Math.hypot(ddx, ddy);
        if (d > 0.01 && d < 40) {
          const k = (40 - d) * 0.25;
          const nx = o.x + (ddx / d) * k, ny = o.y + (ddy / d) * k;
          if (!blocked(nx, ny)) { o.x = nx; o.y = ny; }
        }
      }
    }
    findTarget(o) {
      const probe = (k) => {
        const px = o.x + o.fx * TS * k, py = o.y - 14 + o.fy * TS * k;
        const tx = tileOf(px, OX), ty = tileOf(py, OY);
        if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return null;
        if (this.obj[ty][tx]) return { kind: 'table', t: this.obj[ty][tx].t, x: tx, y: ty };
        const s = this.st[ty][tx];
        if (s && s.type !== 'wall') return { kind: 'st', s, x: tx, y: ty };
        return null;
      };
      const t = probe(0.62) || probe(0.95);
      if (t) return t;
      let best = null, bd = 1e9;
      const ox = tileOf(o.x, OX), oy = tileOf(o.y, OY);
      for (let ty = oy - 1; ty <= oy + 1; ty++) for (let tx = ox - 1; tx <= ox + 1; tx++) {
        if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) continue;
        const ob = this.obj[ty][tx], s = this.st[ty][tx];
        if (!ob && (!s || s.type === 'wall')) continue;
        const dx = tc(tx) - o.x, dy = tr(ty) - o.y, d = Math.hypot(dx, dy);
        if (d > TS * 1.05) continue;
        const dot = (dx * o.fx + dy * o.fy) / Math.max(1, d);
        const sc = d - dot * 30;
        if (dot > -0.2 && sc < bd) { bd = sc; best = ob ? { kind: 'table', t: ob.t, x: tx, y: ty } : { kind: 'st', s, x: tx, y: ty }; }
      }
      return best;
    }
    roleBlock(o, s) {
      if (o.role === 'waiter' && CHEF_ONLY.has(s.type)) { this.sayTo(o, 'Bunun için önlük lazım'); return true; }
      if (o.role === 'chef' && WAITER_ONLY.has(s.type)) { this.sayTo(o, 'Bu iş garsonun'); return true; }
      return false;
    }
    pan(o) { return (o.x - W / 2) / (W / 2); }
    interact(o) {
      const tg = this.findTarget(o);
      if (o.lead) {
        if (tg && tg.kind === 'table') return this.tableAct(o, tg.t);
        if (o.y > tr(9) && o.x > tc(16)) { this.sendBack(o); return; }
        return this.sayTo(o, 'Boş masaya götür ya da Y ile sıraya gönder');
      }
      if (!tg) return;
      if (tg.kind === 'table') return this.tableAct(o, tg.t);
      const s = tg.s;
      if (s.type === 'wardrobe') return this.changeRole(o);
      if (this.roleBlock(o, s)) return;
      const h = o.hold;
      const menu = this.menu;
      const slot = o.p.slot;
      const put = (it) => { s.item = it; o.hold = null; A.play('place', { pan: this.pan(o) }); };
      const take = () => { o.hold = s.item; s.item = null; A.play('pickup', { pan: this.pan(o) }); };
      switch (s.type) {
        case 'crate': {
          if (s.stock <= 0 && (!h || h.type === 'plate')) {
            Voice.say(['i_' + s.kind, 'w_bitti'], { key: 'stock', cd: 4 });
            return this.sayTo(o, ING[s.kind].n + ' bitti, bilgisayardan sipariş ver');
          }
          if (!h) { o.hold = newIng(s.kind, slot); this.takeStock(s); A.play('pickup', { pan: this.pan(o) }); }
          else if (h.type === 'plate') {
            const it = newIng(s.kind, slot);
            if (canAdd(h, it, menu)) { h.items.push(it); h.by.add(slot); this.takeStock(s); A.play('place', { p: 1.2 }); this.afterPlate(o, h); }
            else this.sayTo(o, isReady(it) ? 'Tabağa uymuyor' : this.notReadyMsg(it));
          } else this.sayTo(o, 'Ellerin dolu');
          return;
        }
        case 'rack': {
          if (!h) {
            if (s.clean > 0) { s.clean--; o.hold = newPlate(); A.play('clink'); }
            else { this.sayTo(o, 'Temiz tabak kalmadı'); Voice.say(['tabak_yok'], { key: 'plates', cd: 14 }); }
          } else if (h.type === 'plate' && !h.items.length) { s.clean++; o.hold = null; A.play('clink'); }
          else this.sayTo(o, 'Ellerin dolu');
          return;
        }
        case 'trash': {
          if (!h) return;
          if (h.type === 'plate') { if (h.items.length) { h.items = []; h.by = new Set(); h.passed = false; A.play('drop'); } }
          else if (h.type === 'dirty') this.sayTo(o, 'Kirli tabaklar lavaboya');
          else if (h.type === 'clean') this.sayTo(o, 'Temizlik setini dolaba koy');
          else { o.hold = null; A.play('drop'); FX.burst(tc(s.x), OY + s.y * TS, { n: 8, color: ['#8a6a4a', '#5d6e4c'], speed: [40, 140], size: 4 }); }
          return;
        }
        case 'sink': {
          if (h && h.type === 'dirty') { s.dirty += h.n; o.hold = null; A.play('wash'); }
          else if (h) this.sayTo(o, 'Lavaboya sadece kirli tabak');
          else if (!s.dirty) this.sayTo(o, 'Yıkanacak tabak yok');
          else this.sayTo(o, 'Yıkamak için basılı tut');
          return;
        }
        case 'return': {
          const hallSide = o.x > OX + (DIV + 0.5) * TS;
          if (h && h.type === 'dirty') { s.dirty += h.n; o.hold = null; A.play('clink'); }
          else if (h) this.sayTo(o, 'Buraya kirli tabak bırakılır');
          else if (!hallSide && s.dirty > 0) { o.hold = { type: 'dirty', n: s.dirty }; s.dirty = 0; A.play('clink'); }
          else if (hallSide) this.sayTo(o, 'Masadaki kirli tabakları buraya getir');
          return;
        }
        case 'pc': {
          if (h) return this.sayTo(o, 'Önce elindekini bırak');
          o.pc = { sel: o.pcSel || 0, t: 0, msg: null, msgT: 0 };
          A.play('select');
          return;
        }
        case 'cabinet': {
          if (!h) {
            if (s.sets.length) { o.hold = s.sets.pop(); A.play('pickup', { pan: this.pan(o) }); }
            else this.sayTo(o, 'Dolapta temizlik seti kalmadı');
          } else if (h.type === 'clean') { s.sets.push(h); o.hold = null; A.play('place', { pan: this.pan(o) }); }
          else this.sayTo(o, 'Dolaba temizlik seti konur');
          return;
        }
        case 'glass': {
          if (!h) { o.hold = { type: 'glass', kind: null, fill: 0 }; A.play('clink', { p: 1.3 }); }
          else this.sayTo(o, 'Ellerin dolu');
          return;
        }
        case 'ayran': case 'lemon': {
          if (!h && s.item && s.item.fill >= 1) take();
          else if (!h && s.item) this.sayTo(o, 'Doluyor, bekle');
          else if (!h) this.sayTo(o, 'Önce raftan bardak al');
          else if (h.type === 'glass' && !h.kind && !s.item) { h.kind = s.type; h.fill = 0; h.by = slot; put(h); A.play('pour'); }
          else if (h.type === 'glass' && h.kind) this.sayTo(o, 'Bardak zaten dolu');
          else this.sayTo(o, 'Önce bardak al');
          return;
        }
        case 'pot': {
          if (h && h.type === 'ing' && h.kind === 'tomato' && h.state === 'chopped' && s.n < 2 && !s.ready) {
            s.n++; s.by = s.by || new Set(); h.by.forEach((b) => s.by.add(b)); o.hold = null; A.play('splash', { p: 1.6 });
            return;
          }
          if (h && h.type === 'plate' && !h.items.length && s.ready) {
            const it = newIng('soup', slot);
            if (s.by) s.by.forEach((b) => it.by.add(b));
            h.items.push(it); h.by.add(slot); s.n = 0; s.cook = 0; s.ready = false; s.by = null; A.play('pour', { p: 0.8 }); this.afterPlate(o, h);
            return;
          }
          if (h && h.type === 'ing' && h.kind === 'tomato' && h.state !== 'chopped') return this.sayTo(o, 'Domatesi önce doğra');
          if (h && h.type === 'plate' && !s.ready) return this.sayTo(o, s.n < 2 ? 'Tencereye 2 doğranmış domates' : 'Çorba daha pişiyor');
          if (h && h.type === 'plate') return this.sayTo(o, 'Çorba için boş tabak lazım');
          if (!h) return this.sayTo(o, s.ready ? 'Çorbayı tabakla al' : 'Tencereye 2 doğranmış domates');
          return this.sayTo(o, 'Tencereye domates girer');
        }
      }
      const it = s.item;
      if (!h) {
        if (it) take();
        return;
      }
      if (h.type === 'plate' && it && it.type === 'ing') {
        if (canAdd(h, it, menu)) { h.items.push(it); it.by.forEach((b) => h.by.add(b)); h.by.add(slot); s.item = null; A.play('place', { p: 1.2 }); this.afterPlate(o, h); }
        else this.sayTo(o, isReady(it) ? 'Tabağa uymuyor' : this.notReadyMsg(it));
        return;
      }
      if (h.type === 'ing' && it && it.type === 'plate') {
        if (canAdd(it, h, menu)) { it.items.push(h); h.by.forEach((b) => it.by.add(b)); it.by.add(slot); o.hold = null; A.play('place', { p: 1.2 }); this.afterPlate(o, it); }
        else this.sayTo(o, isReady(h) ? 'Tabağa uymuyor' : this.notReadyMsg(h));
        return;
      }
      if (it) return this.sayTo(o, 'Burası dolu');
      if (s.type === 'board') {
        if (h.type === 'ing' && ING[h.kind].chop && h.state === 'raw') return put(h);
        return this.sayTo(o, h.type === 'ing' && ING[h.kind].chop ? 'Bu zaten doğrandı' : 'Tahtaya doğranacak malzeme konur');
      }
      if (s.type === 'stove') {
        if (h.type === 'ing' && ING[h.kind].cook) { put(h); A.play('sizzleIn'); return; }
        return this.sayTo(o, 'Ocağa köfte ya da balık konur');
      }
      if (s.type === 'fryer') {
        if (h.type === 'ing' && h.kind === 'potato' && h.state !== 'raw') { put(h); A.play('sizzleIn'); return; }
        return this.sayTo(o, h.type === 'ing' && h.kind === 'potato' ? 'Patatesi önce doğra' : 'Fritöze doğranmış patates girer');
      }
      if (h.type === 'dirty') return this.sayTo(o, 'Kirli tabak tezgaha konmaz');
      if (s.type === 'backdoor') return;
      put(h);
      if (s.type === 'pass' && h.type === 'plate') {
        const r = matchRecipe(h, menu);
        if (r) {
          A.play('ding');
          FX.float(r.n + ' hazır', tc(s.x), OY + s.y * TS - 20, { color: '#ffc83d', size: 24 });
          Voice.say(['d_' + r.id, 'w_hazir'], { key: 'ready', cd: 3, order: true });
          if (!h.passed) { h.passed = true; this.giveSet(h.by, 6); }
        }
      }
    }
    takeStock(s) {
      s.stock = Math.max(0, s.stock - 1);
      const pend = this.pendingOf(s.kind);
      if (s.stock <= 2 && s.stock > 0 && !pend && !(s.warned & 1)) {
        s.warned |= 1;
        Voice.say(['i_' + s.kind, 'w_azaliyor'], { key: 'stock', cd: 5 });
        FX.float(ING[s.kind].n + ' azalıyor', tc(s.x), OY + s.y * TS - 46, { color: '#ffc83d', size: 22 });
      }
      if (s.stock === 0 && !pend && !(s.warned & 2)) {
        s.warned |= 2;
        Voice.say(['i_' + s.kind, 'w_bitti'], { key: 'stock', cd: 3 });
        FX.float(ING[s.kind].n + ' bitti', tc(s.x), OY + s.y * TS - 46, { color: '#ff5b4a', size: 24 });
      }
    }
    notReadyMsg(it) {
      const d = ING[it.kind];
      if (it.state === 'burnt') return 'Yanmış, çöpe at';
      if (d.fry && it.state === 'raw') return 'Önce doğra, sonra kızart';
      if (d.fry) return 'Fritözde kızart';
      if (d.chop) return 'Önce doğra';
      if (d.cook) return 'Önce pişir';
      return 'Hazır değil';
    }
    afterPlate(o, pl) {
      if (matchRecipe(pl, this.menu)) { A.play('sparkle'); this.stats[o.p.slot].cooked++; }
    }
    changeRole(o) {
      if (o.hold) return this.sayTo(o, 'Önce elindekini bırak');
      if (o.lead) return this.sayTo(o, 'Önce müşterileri oturt');
      o.changeT = 0.5;
      o.role = o.role === 'chef' ? 'waiter' : 'chef';
      A.play('poof');
      FX.burst(o.x, o.y - 40, { n: 18, color: ['#ffffff', '#e8e4da', o.p.color], speed: [60, 200], size: 9, life: [0.3, 0.6] });
      FX.float(o.role === 'chef' ? 'Aşçı' : 'Garson', o.x, o.y - 130, { color: '#f4ecdc', size: 26 });
    }
    tableAct(o, tb) {
      if (o.role !== 'waiter') return this.sayTo(o, 'Salon işi garsonun');
      const gr = tb.group;
      const h = o.hold;
      if (h && h.type === 'clean') {
        if (gr) return this.sayTo(o, 'Masada müşteri var');
        if (tb.dirty || tb.coins) return this.sayTo(o, 'Önce tabakları ve hesabı topla');
        if (!tb.stain) return this.sayTo(o, 'Masa zaten temiz');
        if (!tb.sprayed) { tb.sprayed = true; A.play('spray', { pan: this.pan(o) }); this.sprayFx(tb); return; }
        return this.sayTo(o, 'Silmek için B basılı tut');
      }
      if (o.lead) {
        const lg = o.lead;
        if (gr) return this.sayTo(o, 'Bu masa dolu');
        if (tb.dirty || tb.coins) return this.sayTo(o, 'Önce masayı topla');
        if (tb.seats < lg.members.length) return this.sayTo(o, 'Bu masa küçük kalır');
        lg.state = 'seating'; lg.table = tb; tb.group = lg; o.lead = null; lg.leader = null;
        const order = U.shuffle(tb.chairs.map((c, i) => i)).slice(0, lg.members.length);
        lg.members.forEach((m, i) => { m.seat = order[i]; m.path = null; m.state = 'toSeat'; });
        this.give(o.p.slot, 4);
        A.play('select');
        return;
      }
      if (tb.coins) {
        const v = tb.coins;
        this.money += v; this.earned += v; this.dayStats.income += v;
        this.give(o.p.slot, Math.round(v / 12));
        FX.float('+' + this.fmt(v), tb.cx, tb.cy - 60, { color: '#ffc83d', size: 34 });
        FX.burst(tb.cx, tb.cy - 20, { n: 14, color: ['#ffd04a', '#e6a414'], speed: [80, 260], size: 7, shape: 'star' });
        tb.coins = 0;
        A.play('register');
        return;
      }
      if (gr && gr.state === 'order') {
        gr.state = 'wait';
        gr.pat = Math.min(1, gr.pat + 0.3);
        const tk = { id: ++this.ticketId, group: gr, table: tb, t: 0 };
        this.tickets.push(tk);
        this.newTicket = { tk, t: 0 };
        this.give(o.p.slot, 3);
        A.play('page');
        this.announceOrder(gr, tb);
        FX.float('Sipariş alındı', tb.cx, tb.cy - 70, { color: '#f4ecdc', size: 24 });
        return;
      }
      if (gr && gr.state === 'wait' && h) {
        if (h.type === 'plate') {
          const r = matchRecipe(h, this.menu);
          const m = r && gr.members.find((mm) => mm.food === r.id && !mm.gotFood);
          if (!m) { if (r) this.custVoice(gr, 'yanlis', 0.6); return this.sayTo(o, r ? 'Bu masa bunu istemedi' : 'Tabak eksik'); }
          m.gotFood = true; m.eatT = 0;
          tb.served.push({ seat: m.seat, food: r.id, member: m });
          o.hold = null;
          this.giveSet(h.by, 8);
          this.give(o.p.slot, 6);
          this.stats[o.p.slot].served++;
          gr.pat = Math.min(1, gr.pat + 0.15);
          A.play('yum', { p: 1.1 });
          FX.burst(tb.cx, tb.cy - 30, { n: 10, color: ['#ffffff', '#ffc83d'], speed: [50, 160], size: 6, shape: 'star' });
          return;
        }
        if (h.type === 'glass') {
          if (!h.kind || h.fill < 1) return this.sayTo(o, 'Bardak boş');
          const m = gr.members.find((mm) => mm.drink === h.kind && !mm.gotDrink);
          if (!m) return this.sayTo(o, 'Bu içeceği isteyen yok');
          m.gotDrink = true;
          tb.served.push({ seat: m.seat, drink: h.kind, member: m });
          o.hold = null;
          this.give(o.p.slot, 5);
          if (h.by != null && h.by !== o.p.slot) this.give(h.by, 2);
          A.play('clink');
          return;
        }
        if (h.type === 'dirty') return this.sayTo(o, 'Elinde kirli tabak var');
      }
      if (!gr && tb.dirty) {
        if (!h) { o.hold = { type: 'dirty', n: tb.dirty }; this.give(o.p.slot, tb.dirty * 2); tb.dirty = 0; A.play('clink'); return; }
        if (h.type === 'dirty' && h.n < 8) { const k = Math.min(tb.dirty, 8 - h.n); h.n += k; tb.dirty -= k; this.give(o.p.slot, k * 2); A.play('clink'); return; }
        return this.sayTo(o, 'Ellerin dolu');
      }
      if (gr && gr.state === 'menu') return this.sayTo(o, 'Menüye bakıyorlar');
      if (gr && gr.state === 'seating') return this.sayTo(o, 'Yerleşiyorlar');
      if (gr && gr.state === 'wait' && !h) return this.sayTo(o, 'Yemeklerini bekliyorlar');
      if (!gr && !h) return this.sayTo(o, 'Kapıda bekleyen yoksa masa boş kalır');
    }
    sprayFx(tb) {
      FX.burst(tb.cx, tb.cy - 26, { n: 16, color: ['rgba(205,235,255,0.85)', 'rgba(255,255,255,0.85)'], speed: [20, 110], size: 5, size2: 13, life: [0.4, 0.9], g: -24 });
    }
    announceOrder(gr, tb) {
      A.play('orderbell');
      const seq = ['yeni_siparis', 'masa_' + tb.n];
      if (Voice.level() === 'full') {
        const cnt = {}, ids = [];
        for (const m of gr.members) for (const id of [m.food, m.drink]) {
          if (!id) continue;
          if (!cnt[id]) ids.push(id);
          cnt[id] = (cnt[id] || 0) + 1;
        }
        for (const id of ids) seq.push('n' + Math.min(4, cnt[id]), 'd_' + id);
      }
      Voice.say(seq, { prio: true, gap: -0.03 });
    }
    finishWipe(tb, h, o) {
      tb.wipe = 0;
      tb.stain = 0;
      const smelly = h.dirt >= 1;
      tb.qual = smelly ? 'smelly' : tb.sprayed ? 'clean' : 'dry';
      tb.sprayed = false;
      h.dirt = Math.min(1.25, h.dirt + 0.34);
      if (o) this.give(o.p.slot, tb.qual === 'clean' ? 4 : 1);
      FX.float(tb.qual === 'clean' ? 'Pırıl pırıl' : tb.qual === 'dry' ? 'Spreysiz silindi' : 'Bez kokuyor', tb.cx, tb.cy - 64, { color: tb.qual === 'clean' ? '#7dffb0' : '#ffc83d', size: 24 });
      if (tb.qual === 'clean') { A.play('sparkle'); FX.burst(tb.cx, tb.cy - 24, { n: 10, color: ['#ffffff', '#bff7ff'], speed: [40, 140], size: 6, shape: 'star', life: [0.3, 0.6] }); }
      else A.play('squeak');
      if (h.dirt >= 1 && !h.warned) { h.warned = true; Voice.say(['bez_kokuyor'], { key: 'cloth', cd: 20 }); }
    }
    tryLead(o) {
      if (o.role !== 'waiter' || o.lead || o.hold) return false;
      for (const gr of this.groups) {
        if (gr.state !== 'queue' && gr.state !== 'arrive') continue;
        const m = gr.members[0];
        if (Math.hypot(m.x - o.x, m.y - o.y) < TS * 1.6) {
          const why = this.seatProblem(gr, o);
          if (why) { this.sayTo(o, why); return true; }
          gr.state = 'follow'; gr.leader = o; o.lead = gr;
          gr.members.forEach((mm) => (mm.path = null));
          A.play('confirm');
          FX.float('Buyurun', m.x, m.y - 110, { color: '#f4ecdc', size: 24 });
          this.custVoice(gr, 'merhaba', 0.35);
          return true;
        }
      }
      return false;
    }
    work(o, dt) {
      const tg = this.findTarget(o);
      o.working = false;
      const h = o.hold;
      if (tg && tg.kind === 'table') {
        const tb = tg.t;
        if (o.role !== 'waiter' || !h || h.type !== 'clean' || tb.group || tb.dirty || tb.coins || !tb.stain) { o.work = 0; return; }
        o.working = true;
        tb.wipe += dt / WIPE_T;
        o.work += dt;
        if (o.work > 0.2) {
          o.work = 0;
          A.play('wipe', { pan: this.pan(o), p: U.rand(0.9, 1.12) });
          FX.burst(tb.cx + U.rand(-26, 26), tb.cy - 24, { n: 2, color: tb.sprayed ? ['rgba(255,255,255,0.9)', '#bff7ff'] : ['rgba(140,110,70,0.6)'], speed: [20, 70], size: 4, life: [0.2, 0.4], g: 60 });
        }
        if (tb.wipe >= 1) this.finishWipe(tb, h, o);
        return;
      }
      if (!tg || tg.kind !== 'st') { o.work = 0; return; }
      const s = tg.s;
      if (s.type === 'cabinet' && h && h.type === 'clean' && h.dirt > 0) {
        if (o.role !== 'waiter') return;
        o.working = true;
        h.dirt = Math.max(0, h.dirt - dt / RINSE_T);
        o.work += dt;
        if (o.work > 0.3) { o.work = 0; A.play('wash', { p: 1.15 }); FX.burst(tc(s.x) - 12, OY + s.y * TS - 6, { n: 3, color: ['#ffffff', '#cfefff'], speed: [20, 80], size: 6, life: [0.3, 0.6], g: -40 }); }
        if (h.dirt <= 0) { h.warned = false; A.play('sparkle'); FX.float('Bez tertemiz', o.x, o.y - 130, { color: '#7dffb0', size: 24 }); }
        return;
      }
      if (s.type === 'board' && s.item && s.item.type === 'ing' && s.item.state === 'raw' && ING[s.item.kind].chop) {
        if (o.role !== 'chef') return this.sayTo(o, 'Bunun için önlük lazım');
        if (o.hold) return this.sayTo(o, 'Doğramak için ellerin boş olmalı');
        s.wf = this.frame;
        o.working = true;
        s.item.prog += (dt * this.mods.chop) / CHOP_T;
        s.item.by.add(o.p.slot);
        o.work += dt;
        if (o.work > 0.16) {
          o.work = 0;
          A.play('chop', { pan: this.pan(o), p: U.rand(0.92, 1.1) });
          const k = s.item.kind;
          FX.burst(tc(s.x), OY + s.y * TS - 6, { n: 2, color: k === 'tomato' ? ['#e8443a', '#ff7a64'] : k === 'potato' ? ['#f6e3a6'] : ['#62c35a', '#9bd86a'], speed: [40, 120], size: 4, life: [0.2, 0.4], g: 300 });
        }
        if (s.item.prog >= 1) { s.item.state = 'chopped'; s.item.prog = 0; this.give(o.p.slot, 3); A.play('pop', { p: 1.3 }); }
      } else if (s.type === 'sink' && s.dirty > 0) {
        if (o.role !== 'chef') return this.sayTo(o, 'Bunun için önlük lazım');
        if (o.hold) return this.sayTo(o, 'Yıkamak için ellerin boş olmalı');
        s.wf = this.frame;
        o.working = true;
        s.prog += (dt * this.mods.wash) / WASH_T;
        o.work += dt;
        if (o.work > 0.3) { o.work = 0; A.play('wash'); FX.burst(tc(s.x) + 6, OY + s.y * TS + 10, { n: 3, color: ['#ffffff', '#cfefff'], speed: [20, 80], size: 6, life: [0.3, 0.6], g: -40 }); }
        if (s.prog >= 1) {
          s.prog = 0; s.dirty--;
          this.toRack();
          this.give(o.p.slot, 3);
          this.stats[o.p.slot].washed++;
          A.play('clink', { p: 1.2 });
        }
      }
    }
    toRack() {
      let r = this.racks[0];
      for (const q of this.racks) if (q.clean < r.clean) r = q;
      r.clean++;
    }
    updateStations(dt) {
      let fry = 0;
      const chopper = this.owned.has('chopper');
      for (const s of this.stations) {
        const it = s.item;
        // doğrama makinesi: kimse doğramıyorsa tahta kendi doğrar (yarı hızda)
        if (chopper && s.type === 'board' && it && it.type === 'ing' && it.state === 'raw' && ING[it.kind].chop && s.wf !== this.frame) {
          it.prog += (dt * 0.5 * this.mods.chop) / CHOP_T;
          if (Math.random() < dt * 5) A.play('chop', { p: 1.3, v: 0.5 });
          if (it.prog >= 1) { it.state = 'chopped'; it.prog = 0; A.play('pop', { p: 1.3 }); }
        }
        if (s.type === 'stove' && it && it.type === 'ing' && ING[it.kind].cook) {
          fry++;
          it.cook += dt * this.mods.cook;
          if (it.state === 'raw' && it.cook >= COOK_T) { it.state = 'cooked'; A.play('ding', { p: 0.8 }); }
          if (it.state === 'cooked' && it.cook >= BURN_T * 0.8 && !it.warned) { it.warned = true; Voice.say(['yaniyor'], { key: 'burnw', cd: 10 }); }
          if (it.state === 'cooked' && it.cook >= BURN_T) { it.state = 'burnt'; A.play('wrong'); Voice.say(['yandi'], { key: 'burn', cd: 8 }); }
          if (it.cook > BURN_T * 0.8 && Math.random() < dt * 6) FX.burst(tc(s.x), OY + s.y * TS - 20, { n: 1, color: ['rgba(70,70,80,0.6)', 'rgba(120,120,130,0.5)'], speed: [10, 30], size: 14, size2: 26, life: [0.8, 1.4], g: -60 });
        } else if (s.type === 'fryer' && it && it.type === 'ing' && it.kind === 'potato' && it.state !== 'raw') {
          fry++;
          it.cook += dt * this.mods.cook;
          if (it.state === 'chopped' && it.cook >= FRY_T) { it.state = 'cooked'; A.play('ding', { p: 0.9 }); }
          if (it.state === 'cooked' && it.cook >= FRY_BURN * 0.82 && !it.warned) { it.warned = true; Voice.say(['yaniyor'], { key: 'burnw', cd: 10 }); }
          if (it.state === 'cooked' && it.cook >= FRY_BURN) { it.state = 'burnt'; A.play('wrong'); Voice.say(['yandi'], { key: 'burn', cd: 8 }); }
          if (Math.random() < dt * 5) FX.burst(tc(s.x) + U.rand(-18, 18), OY + s.y * TS - 14, { n: 1, color: ['rgba(255,240,200,0.7)'], speed: [5, 20], size: 3, life: [0.3, 0.6], g: -30 });
        } else if (s.type === 'pot' && s.n >= 2 && !s.ready) {
          s.cook += dt * this.mods.cook;
          if (s.cook >= SOUP_T) { s.ready = true; A.play('ding', { p: 1.1 }); }
          if (Math.random() < dt * 3) A.play('bubble', { gap: 0.2 });
          if (Math.random() < dt * 4) FX.burst(tc(s.x) + U.rand(-14, 14), OY + s.y * TS - 30, { n: 1, color: ['rgba(255,255,255,0.7)'], speed: [10, 30], size: 6, life: [0.4, 0.8], g: -50 });
        } else if ((s.type === 'ayran' || s.type === 'lemon') && it && it.fill < 1) {
          it.fill = Math.min(1, it.fill + dt / POUR_T);
          if (it.fill >= 1) A.play('pop', { p: 1.4 });
        }
      }
      // bulaşık robotu: penceredeki kirli tabakları lavaboya taşır, kimse yıkamıyorsa kendisi yıkar
      if (this.owned.has('dishbot')) {
        this.dishT = (this.dishT || 0) + dt;
        if (this.dishT > 2.2 && this.retWin.dirty > 0) {
          this.dishT = 0;
          this.retWin.dirty--;
          let sk = this.sinks[0];
          for (const q of this.sinks) if (q.dirty < sk.dirty) sk = q;
          sk.dirty++;
          A.play('clink', { p: 1.1, v: 0.6 });
        }
        this.botWash = null;
        for (const sk of this.sinks) {
          if (sk.dirty <= 0 || sk.wf === this.frame) continue;
          this.botWash = sk;
          sk.prog += (dt * this.mods.wash) / (WASH_T * 2.2);
          if (Math.random() < dt * 3) A.play('wash', { v: 0.5 });
          if (sk.prog >= 1) { sk.prog = 0; sk.dirty--; this.toRack(); A.play('clink', { p: 1.2 }); }
          break;
        }
      }
      // otomatik sipariş
      if (this.owned.has('auto') && this.phase === 'service') {
        this.autoT = (this.autoT || 0) + dt;
        if (this.autoT > 1) {
          this.autoT = 0;
          for (const c of this.crates) if (c.stock + this.pendingOf(c.kind) <= 3) this.order(c.kind, null, true);
        }
      }
      A.ambient('fry', fry ? Math.min(0.3, 0.1 + fry * 0.07) : 0, 0.3);
      let seated = 0;
      for (const g of this.groups) if (g.table && g.state !== 'leave' && g.state !== 'angry') seated += g.members.length;
      A.ambient('chatter', Math.min(0.26, 0.03 + seated * 0.03), 1);
    }

    // Yalnızca geliştirici ekran görüntüleri için: dolu bir servis anı kurar
    // ---------- tedarik ----------
    order(kind, o, auto) {
      const c = this.crateOf[kind];
      const room = this.mods.cap - c.stock - this.pendingOf(kind);
      if (room <= 0) { if (o) { this.pcMsg(o, 'Kasa dolu, yer yok'); A.play('error'); } return false; }
      const units = Math.min(PACK, room);
      const price = units * UNIT[kind];
      if (this.money < price) {
        if (o) { this.pcMsg(o, 'Kasada yeterli para yok'); A.play('error'); Voice.say(['para_yok'], { key: 'para', cd: 5 }); }
        return false;
      }
      this.money -= price;
      this.dayStats.spent += price;
      if (!this.delivery) { this.delivery = { eta: DELIVERY_T, items: {} }; Voice.say(['tedarik_yolda'], { key: 'deliv', cd: 8 }); }
      this.delivery.items[kind] = (this.delivery.items[kind] || 0) + units;
      c.warned = 0;
      A.play('register', { p: 1.1 });
      if (auto) FX.float('Otomatik sipariş: ' + ING[kind].n, tc(c.x), OY + c.y * TS - 46, { color: '#7dffb0', size: 20 });
      if (o) this.pcMsg(o, units + ' ' + ING[kind].n + ' yolda · ' + this.fmt(price), true);
      return true;
    }
    pcMsg(o, text, ok) {
      if (!o.pc) return;
      o.pc.msg = text; o.pc.msgT = 1.8; o.pc.ok = !!ok;
    }
    updPC(o, dt) {
      const c = o.p.in, pc = o.pc;
      pc.t += dt;
      if (pc.msgT > 0) pc.msgT -= dt;
      if (c.nav === 'up') { pc.sel = (pc.sel + KINDS.length - 1) % KINDS.length; A.play('nav'); }
      if (c.nav === 'down') { pc.sel = (pc.sel + 1) % KINDS.length; A.play('nav'); }
      o.pcSel = pc.sel;
      if (c.pressed('a') && pc.t > 0.1) this.order(KINDS[pc.sel], o, false);
      if (c.pressed('b') || c.pressed('y') || c.nav === 'left' || c.nav === 'right') { o.pc = null; A.play('back'); }
    }
    updateDelivery(dt) {
      const d = this.delivery;
      if (d) {
        d.eta -= dt;
        if (d.eta <= 0 && !this.supplier) {
          this.supplier = { x: tc(DOOR_K[0]), y: tr(DOOR_K[1]) - 8, anim: { dir: 'up' }, path: this.path(DOOR_K[0], DOOR_K[1], 4, 1, true) || [], items: d.items, state: 'in', t: 0, queue: null };
          this.delivery = null;
          A.play('truck');
          A.play('door');
        }
      }
      const sp = this.supplier;
      if (!sp) return;
      sp.t += dt;
      if (sp.state === 'in') {
        if (this.moveCust(sp, dt, 240)) { sp.state = 'unload'; sp.t = 0; sp.anim.dir = 'up'; sp.queue = Object.keys(sp.items); }
      } else if (sp.state === 'unload') {
        C.step(sp.anim, 0, 0, dt, 150);
        if (sp.t > 0.34) {
          sp.t = 0;
          const k = sp.queue.shift();
          if (k) {
            const n = sp.items[k], c = this.crateOf[k];
            delete sp.items[k];
            c.stock = Math.min(this.mods.cap, c.stock + n);
            c.warned = 0;
            A.play('pop', { p: 0.9 + Math.random() * 0.3 });
            FX.float('+' + n + ' ' + ING[k].n, tc(c.x), OY + c.y * TS - 40, { color: '#7dffb0', size: 22 });
            FX.burst(tc(c.x), OY + c.y * TS - 10, { n: 8, color: ['#c48a52', '#e9d3a8'], speed: [40, 140], size: 5, life: [0.3, 0.6] });
          } else {
            sp.state = 'out';
            sp.path = this.path(4, 1, DOOR_K[0], DOOR_K[1], true) || [];
            Voice.say(['tedarik_geldi'], { key: 'deliv2', cd: 6 });
          }
        }
      } else if (sp.state === 'out') {
        if (this.moveCust(sp, dt, 260)) { this.supplier = null; A.play('door'); }
      }
    }

    // ---------- robotlar ----------
    updateBots(dt) {
      for (const b of this.bots) {
        b.t += dt;
        if (b.path && b.path.length) { this.moveCust(b, dt, b.kind === 'waiter' ? 215 : 175); continue; }
        C.step(b.anim, 0, 0, dt, 150);
        if (b.kind === 'waiter') this.waiterBot(b, dt);
        else this.cleanBot(b, dt);
      }
    }
    botGo(b, tx, ty, task) {
      const [sx, sy] = this.custTile(b);
      const p = sx === tx && sy === ty ? [] : this.path(sx, sy, tx, ty);
      if (!p) return false;
      b.path = p;
      b.task = task;
      return true;
    }
    botHome(b) {
      const [sx, sy] = this.custTile(b);
      if (sx !== b.home[0] || sy !== b.home[1]) this.botGo(b, b.home[0], b.home[1], null);
    }
    tableSpot(b, tb) {
      const [sx, sy] = this.custTile(b);
      let best = null, bl = 1e9;
      for (const [x, y] of tb.tiles) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const nx = x + dx, ny = y + dy;
        if (!this.custWalk(nx, ny) || ny >= MH - 1) continue;
        const d = Math.abs(nx - sx) + Math.abs(ny - sy);
        if (d < bl) { bl = d; best = [nx, ny]; }
      }
      return best;
    }
    faceTo(b, x, y) {
      const dx = x - b.x, dy = y - b.y;
      b.anim.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    }
    waiterBot(b, dt) {
      if (b.task) { const t = b.task; b.task = null; this.botAct(b, t); return; }
      b.think -= dt;
      if (b.think > 0) return;
      b.think = 0.35;
      const menu = this.menu;
      if (b.hold) {
        const r = matchRecipe(b.hold, menu);
        const gr = r && this.groups.find((g) => g.state === 'wait' && g.table && g.members.some((m) => m.food === r.id && !m.gotFood));
        if (gr) { const sp = this.tableSpot(b, gr.table); if (sp && this.botGo(b, sp[0], sp[1], { k: 'serve', tb: gr.table })) return; }
        const ps = this.passes.find((s) => !s.item);
        if (ps && this.botGo(b, 13, ps.y, { k: 'drop', s: ps })) return;
        return this.botHome(b);
      }
      const want = {};
      for (const g of this.groups) if (g.state === 'wait') for (const m of g.members) if (!m.gotFood) want[m.food] = (want[m.food] || 0) + 1;
      for (const o of this.players) if (o.hold && o.hold.type === 'plate') { const r = matchRecipe(o.hold, menu); if (r && want[r.id]) want[r.id]--; }
      for (const s of this.passes) {
        const r = s.item && s.item.type === 'plate' ? matchRecipe(s.item, menu) : null;
        if (r && want[r.id] > 0 && this.botGo(b, 13, s.y, { k: 'take', s })) return;
      }
      const tb = this.tables.find((t) => t.coins > 0);
      if (tb) { const sp = this.tableSpot(b, tb); if (sp && this.botGo(b, sp[0], sp[1], { k: 'coins', tb })) return; }
      this.botHome(b);
    }
    cleanBot(b, dt) {
      if (b.wiping) {
        const w = b.wiping, tb = w.tb;
        if (tb.group || tb.dirty || tb.coins || !tb.stain) { b.wiping = null; return; }
        w.t += dt;
        this.faceTo(b, tb.cx, tb.cy);
        if (!w.sprayed && w.t > 0.2) { w.sprayed = true; A.play('spray', { v: 0.7 }); this.sprayFx(tb); }
        if (w.t > 0.8 && Math.random() < dt * 4) A.play('wipe', { p: 1.2, v: 0.6 });
        if (w.t > 2.6) {
          tb.stain = 0; tb.qual = 'clean'; tb.sprayed = false; tb.wipe = 0;
          b.wiping = null;
          A.play('sparkle');
          FX.float('Pırıl pırıl', tb.cx, tb.cy - 64, { color: '#7dffb0', size: 22 });
        }
        return;
      }
      if (b.task) { const t = b.task; b.task = null; this.botAct(b, t); return; }
      b.think -= dt;
      if (b.think > 0) return;
      b.think = 0.4;
      if (b.hold) { if (this.botGo(b, RETURN_SPOT[0], RETURN_SPOT[1], { k: 'deposit' })) return; return this.botHome(b); }
      let tb = this.tables.find((t) => !t.group && t.dirty > 0 && !t.coins);
      if (tb) { const sp = this.tableSpot(b, tb); if (sp && this.botGo(b, sp[0], sp[1], { k: 'collect', tb })) return; }
      tb = this.tables.find((t) => !t.group && !t.dirty && !t.coins && t.stain);
      if (tb) { const sp = this.tableSpot(b, tb); if (sp && this.botGo(b, sp[0], sp[1], { k: 'wipe', tb })) return; }
      this.botHome(b);
    }
    botAct(b, t) {
      const tb = t.tb;
      if (tb) this.faceTo(b, tb.cx, tb.cy);
      if (t.k === 'take') {
        const s = t.s;
        if (!b.hold && s.item && s.item.type === 'plate' && matchRecipe(s.item, this.menu)) { b.hold = s.item; s.item = null; A.play('pickup', { p: 1.3 }); A.play('robot', { v: 0.5 }); }
      } else if (t.k === 'drop') {
        if (b.hold && !t.s.item) { t.s.item = b.hold; b.hold = null; A.play('place'); }
      } else if (t.k === 'serve') {
        const gr = tb.group, h = b.hold;
        const r = h && matchRecipe(h, this.menu);
        const m = r && gr && gr.state === 'wait' && gr.members.find((mm) => mm.food === r.id && !mm.gotFood);
        if (m) {
          m.gotFood = true; m.eatT = 0;
          tb.served.push({ seat: m.seat, food: r.id, member: m });
          b.hold = null;
          this.giveSet(h.by, 8);
          gr.pat = Math.min(1, gr.pat + 0.15);
          A.play('yum', { p: 1.1 });
          FX.burst(tb.cx, tb.cy - 30, { n: 10, color: ['#ffffff', '#ffc83d'], speed: [50, 160], size: 6, shape: 'star' });
        }
      } else if (t.k === 'coins') {
        if (tb.coins) {
          const v = tb.coins;
          this.money += v; this.earned += v; this.dayStats.income += v;
          tb.coins = 0;
          FX.float('+' + this.fmt(v), tb.cx, tb.cy - 60, { color: '#ffc83d', size: 30 });
          A.play('register');
        }
      } else if (t.k === 'collect') {
        if (!tb.group && tb.dirty && !b.hold) { b.hold = { type: 'dirty', n: tb.dirty }; tb.dirty = 0; A.play('clink'); }
      } else if (t.k === 'deposit') {
        if (b.hold && b.hold.type === 'dirty') { this.retWin.dirty += b.hold.n; b.hold = null; A.play('clink'); }
      } else if (t.k === 'wipe') {
        if (!tb.group && !tb.dirty && !tb.coins && tb.stain) b.wiping = { tb, t: 0, sprayed: false };
      }
    }
    devStage() {
      if (!this.dayStats) { this.loadStory({ name: this.name, day: 1, money: 200, rep: 5, owned: [] }); this.startDay(); }
      this.day = Math.min(this.days, 3);
      this.phase = 'service';
      this.dayT = 96;
      this.spawnT = 999;
      this.money = 640;
      this.rep = 3.5;
      const menu = this.menu;
      const seat = (ti, n, state, foods) => {
        this.spawnGroup();
        const gr = this.groups[this.groups.length - 1];
        gr.members.length = Math.min(n, gr.members.length) || 1;
        while (gr.members.length < n) gr.members.push(Object.assign({}, gr.members[0], { look: { sp: U.pick(['cat', 'dog', 'bear', 'mouse']), hat: 'none', color: '#c47f5a' }, anim: { dir: 'down' }, seed: Math.random() * 9 }));
        const tb = this.tables[ti];
        gr.table = tb; tb.group = gr; gr.state = state; gr.pat = U.rand(0.35, 0.95);
        gr.members.forEach((m, i) => {
          m.seat = i; m.state = 'seated'; m.food = (foods && foods[i]) || U.pick(menu).id;
          const ch = tb.chairs[i]; m.x = tc(ch.x); m.y = tr(ch.y); m.anim = { dir: ch.face };
        });
        return gr;
      };
      const g1 = seat(0, 2, 'wait', ['burger', 'salad']);
      g1.members[0].gotFood = true; g1.members[0].eatT = 2; g1.members[1].drink = 'ayran';
      g1.table.served.push({ seat: 0, food: 'burger', member: g1.members[0] });
      this.tickets.push({ id: ++this.ticketId, group: g1, table: g1.table, t: 0 });
      seat(1, 2, 'order');
      const g3 = seat(2, 1, 'menu'); g3.menuT = 99;
      const g6 = seat(5, 4, 'wait', ['cburger', 'soup', 'fries', 'salad']);
      g6.members[1].gotFood = true; g6.members[1].eatT = 1; g6.members[2].drink = 'lemon'; g6.members[2].gotDrink = true; g6.pat = 0.22;
      g6.table.served.push({ seat: 1, food: 'soup', member: g6.members[1] }, { seat: 2, drink: 'lemon', member: g6.members[2] });
      this.tickets.push({ id: ++this.ticketId, group: g6, table: g6.table, t: 0 });
      this.tables[3].dirty = 2; this.tables[3].coins = 135;
      for (let i = 0; i < 2; i++) {
        this.spawnGroup();
        const gr = this.groups[this.groups.length - 1];
        const qs = QUEUE[i];
        gr.state = 'queue';
        gr.members.forEach((m, k) => { m.x = tc(qs[0]) + (k % 2 ? 20 : -16); m.y = tr(qs[1] - (k > 1 ? 1 : 0)); m.anim.dir = 'up'; });
      }
      const at = (x, y) => this.st[y][x];
      at(4, 4).item = Object.assign(newIng('tomato', 0), { prog: 0.55 });
      at(6, 4).item = Object.assign(newIng('lettuce', 1), { state: 'chopped' });
      at(9, 0).item = Object.assign(newIng('meat', 0), { state: 'cooked', cook: 12 });
      at(10, 0).item = Object.assign(newIng('fish', 0), { cook: 3 });
      at(11, 0).item = Object.assign(newIng('potato', 1), { state: 'cooked', cook: 6 });
      const pot = at(0, 2); pot.n = 2; pot.cook = 4;
      const pot2 = at(0, 3); pot2.n = 2; pot2.ready = true;
      const sal = newPlate(); sal.items.push(Object.assign(newIng('lettuce'), { state: 'chopped' }), Object.assign(newIng('tomato'), { state: 'chopped' }));
      at(12, 2).item = sal;
      const bur = newPlate(); bur.items.push(newIng('bun'), Object.assign(newIng('meat'), { state: 'cooked' }), newIng('cheese'));
      at(3, 5).item = bur;
      const fr = newPlate(); fr.items.push(Object.assign(newIng('potato'), { state: 'cooked' }));
      at(5, 8).item = fr;
      at(4, 8).item = newIng('fish');
      at(15, 0).item = { type: 'glass', kind: 'ayran', fill: 0.6 };
      at(0, 5).dirty = 3; at(0, 6).dirty = 0;
      at(12, 6).dirty = 2;
      const P = this.players;
      const place = (o, x, y, dir, role) => { o.x = x; o.y = y; o.anim.dir = dir; o.fx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0; o.fy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0; if (role) o.role = role; };
      if (P[0]) { place(P[0], tc(4), tr(3) + 8, 'down', 'chef'); P[0].working = true; }
      if (P[1]) { place(P[1], tc(10), tr(2), 'up', 'chef'); const pl = newPlate(); pl.items.push(newIng('bun'), Object.assign(newIng('meat'), { state: 'cooked' })); P[1].hold = pl; }
      if (P[2]) { place(P[2], tc(17), tr(5), 'right', 'waiter'); P[2].hold = { type: 'glass', kind: 'lemon', fill: 1 }; }
      if (P[3]) {
        place(P[3], tc(20), tr(9) + 10, 'left', 'waiter');
        const gr = this.groups[this.groups.length - 1];
        gr.state = 'follow'; gr.leader = P[3]; P[3].lead = gr;
        gr.members.forEach((m, k) => { m.x = tc(21 + k); m.y = tr(10); m.anim.dir = 'left'; });
      }
      for (const o of this.players) o.target = this.findTarget(o);
      this.devFrozen = true;
    }

    idle(dt) { this.gt += dt; }
    idleAnims(dt) {
      for (const o of this.players) C.step(o.anim, 0, 0, dt, 320);
      for (const b of this.bots) C.step(b.anim, 0, 0, dt, 150);
    }
    // ---------- hikaye: açılış ekranları ----------
    initNaming() {
      this.nameBuf = '';
      this.osk = { r: 1, c: 0 };
      this.ideas = U.shuffle(NAME_IDEAS.slice()).slice(0, 3);
    }
    updTitle() {
      if (this.phaseT < 0.5) return;
      for (const o of this.players) {
        const c = o.p.in;
        if (c.nav) { this.sel = 1 - this.sel; A.play('nav'); }
        if (c.pressed('b') && this.confirmNew) { this.confirmNew = false; this.sel = 1; A.play('back'); return; }
        if (!c.pressed('a')) continue;
        if (this.confirmNew) {
          if (this.sel === 0) { this.confirmNew = false; this.save = null; this.initNaming(); this.phase = 'naming'; this.phaseT = 0; A.play('confirm'); }
          else { this.confirmNew = false; this.sel = 1; A.play('back'); }
          return;
        }
        if (this.sel === 0) { this.loadStory(this.save); this.startDay(); A.play('go'); }
        else { this.confirmNew = true; this.sel = 1; A.play('select'); }
        return;
      }
    }
    updNaming() {
      if (this.phaseT < 0.4) return;
      const rows = [3, 8, 8, 8, 8, 4];
      for (const o of this.players) {
        const c = o.p.in, k = this.osk;
        if (c.nav) {
          if (c.nav === 'left') k.c = (k.c + rows[k.r] - 1) % rows[k.r];
          else if (c.nav === 'right') k.c = (k.c + 1) % rows[k.r];
          else {
            const nr = U.clamp(k.r + (c.nav === 'up' ? -1 : 1), 0, rows.length - 1);
            if (nr !== k.r) { k.c = Math.min(rows[nr] - 1, Math.round((k.c * (rows[nr] - 1)) / Math.max(1, rows[k.r] - 1))); k.r = nr; }
          }
          A.play('nav');
        }
        if (c.pressed('b')) { this.nameBuf = this.nameBuf.slice(0, -1); A.play('back'); }
        if (c.pressed('a')) { this.oskPress(); if (this.phase !== 'naming') return; }
      }
    }
    oskPress() {
      const k = this.osk;
      if (k.r === 0) { this.nameBuf = this.ideas[k.c]; A.play('select'); return; }
      if (k.r === 5) {
        const a = OSK_ACT[k.c];
        if (a === 'Bitti') return this.finishNaming();
        if (a === 'Sil') this.nameBuf = this.nameBuf.slice(0, -1);
        else if (a === 'Boşluk') { if (this.nameBuf && !this.nameBuf.endsWith(' ') && this.nameBuf.length < 20) this.nameBuf += ' '; }
        else this.nameBuf = '';
        A.play('select');
        return;
      }
      if (this.nameBuf.length >= 20) { A.play('error'); return; }
      const L = OSK_L[(k.r - 1) * 8 + k.c];
      const first = !this.nameBuf || this.nameBuf.endsWith(' ');
      this.nameBuf += first ? L : L.toLocaleLowerCase('tr-TR');
      A.play('tap');
    }
    finishNaming() {
      this.name = this.nameBuf.trim() || this.ideas[0];
      this.newShop = true;
      this.created = Date.now();
      this.day = 0;
      this.writeStory();
      this.phase = 'opening';
      this.phaseT = 0;
      this.opening = { cut: false, roll: -1, said: false };
      const sps = ['cat', 'bear', 'bunny', 'fox', 'frog', 'mouse', 'dog', 'chick', 'penguin', 'panda'];
      const cols = ['#c47f5a', '#8f9bb3', '#a3b86c', '#d9a441', '#9a7bb5', '#6aa6a0', '#c96f7a', '#7d8fa8'];
      this.crowd = [[150, 992], [320, 950], [470, 1000], [1450, 1000], [1600, 950], [1770, 992]].map(([x, y]) => ({
        x, y, look: { sp: U.pick(sps), hat: U.pick(['none', 'none', 'cap', 'beanie', 'flower', 'bow', 'glasses']), color: U.pick(cols) }, anim: { dir: 'down' }, seed: Math.random() * 9,
      }));
      A.play('confirm');
    }
    updOpening() {
      const t = this.phaseT, op = this.opening;
      if (t > 1.7 && t < 3.4) { const r = Math.floor(t * 15); if (r !== op.roll) { op.roll = r; A.play('drum', { p: 1 + (t - 1.7) * 0.4 }); } }
      if (t > 3.45 && !op.cut) {
        op.cut = true;
        A.play('snip');
        A.play('fanfare');
        A.play('cheer', { v: 1.1 });
        for (let i = 0; i < 6; i++) FX.burst(W / 2 + U.rand(-420, 420), 380 + U.rand(-120, 60), { n: 22, color: ['#ff5b4a', '#ffc83d', '#2fbf71', '#3d7bff', '#ffffff', '#ff8ac4'], speed: [120, 420], size: 7, life: [1.2, 2.2], g: 260, shape: 'rect' });
        Voice.say(['cm_hayirli'], { prio: true });
        Voice.say(['cf_hayirli'], { prio: true });
      }
      if (t > 5.5 && !op.said) { op.said = true; Voice.say(['acildi'], { prio: true }); }
      let skip = false;
      if (t > 1) for (const o of this.players) if (o.p.in.pressed('a')) skip = true;
      if (t > 8.4 || skip) { this.startDay(); A.play('whoosh'); }
    }
    updTour(dt) {
      this.tourT += dt;
      if (this.phaseT < 0.4) return;
      for (const o of this.players) {
        const c = o.p.in;
        if (c.pressed('a') || c.nav === 'right') {
          this.tourI++; this.tourT = 0; A.play('card');
          if (this.tourI >= TOUR.length) return this.endTour();
          return;
        }
        if ((c.pressed('b') || c.nav === 'left') && this.tourI > 0) { this.tourI--; this.tourT = 0; A.play('card'); return; }
        if (c.pressed('y')) return this.endTour();
      }
    }
    endTour() {
      try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) { /* kayıt yoksa her seferinde gösterilir */ }
      this.newShop = false;
      this.phase = 'intro';
      this.phaseT = 0;
      A.play('confirm');
    }
    updShop() {
      if (this.over || this.phaseT < 1.2) return;
      const n = SHOP.length, cols = 4, rowsN = Math.ceil(n / cols), nb = this.story ? 2 : 1;
      for (const o of this.players) {
        const c = o.p.in;
        let s = this.sel;
        if (c.nav) {
          if (s < n) {
            const r = Math.floor(s / cols), col = s % cols;
            if (c.nav === 'left') s = r * cols + ((col + cols - 1) % cols);
            else if (c.nav === 'right') s = r * cols + ((col + 1) % cols);
            else if (c.nav === 'up') s = r > 0 ? s - cols : s;
            else s = r < rowsN - 1 ? Math.min(n - 1, s + cols) : n;
          } else {
            const bi = s - n;
            if (c.nav === 'left') s = n + ((bi + nb - 1) % nb);
            else if (c.nav === 'right') s = n + ((bi + 1) % nb);
            else if (c.nav === 'up') s = Math.min(n - 1, (rowsN - 1) * cols + (nb === 1 ? 1 : bi === 0 ? 1 : 2));
          }
          if (s !== this.sel) { this.sel = s; A.play('nav'); }
        }
        if (c.pressed('a')) {
          if (this.sel < n) this.buy(SHOP[this.sel]);
          else if (this.sel === n) { this.startDay(); A.play('go'); return; }
          else { this.writeStory(); this.finishGame(false); A.play('confirm'); return; }
        }
      }
    }
    update(dt) {
      this.gt += dt;
      this.frame++;
      if (!Voice.buf && !Voice.loading) Voice.init();
      if (this.flash) { this.flash.t -= dt; if (this.flash.t <= 0) this.flash = null; }
      if (this.over) {
        this.endT -= dt;
        this.updateGroups(dt);
        this.idleAnims(dt);
        if (this.endT <= 0 && !this.sent) { this.sent = true; this.ctx.end(this.result); }
        return;
      }
      this.phaseT += dt;
      const P = this.phase;
      if (P === 'title') return this.updTitle();
      if (P === 'naming') return this.updNaming();
      if (P === 'opening') {
        this.idleAnims(dt);
        if (this.crowd) for (const c of this.crowd) C.step(c.anim, 0, 0, dt, 150);
        return this.updOpening();
      }
      if (P === 'tour') { this.idleAnims(dt); return this.updTour(dt); }
      if (P === 'summary') { this.updateGroups(dt); this.idleAnims(dt); return this.updShop(); }
      if (P === 'intro') {
        if (!this.said.intro) {
          this.said.intro = true;
          A.play('chime');
          Voice.say([this.story && this.day === 1 ? 'acildi' : 'gun_basladi'], { prio: true });
          if (this.newRobot && this.bots.length) { this.newRobot = false; Voice.say(['robot'], { prio: true }); A.play('robot'); }
        }
        if (this.phaseT > 2.8) this.phase = 'service';
      } else if (P === 'service') {
        this.dayT -= dt;
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.dayT > 25) {
          const np = this.players.length, dk = Math.min(this.day, 10);
          let iv = (36 / (0.55 + 0.3 * np)) * (1 - 0.05 * (dk - 1));
          if (this.day === 1) iv *= 1.45;
          if (this.dayLen - this.dayT < 45) iv *= 1.35; // günün ilk dakikası ısınma
          iv *= 1 + Math.max(0, 3 - this.rep) * 0.12;
          const active = this.groups.filter((g) => g.state !== 'leave' && g.state !== 'angry').length;
          const cap = U.clamp(2 + Math.floor(dk / 2) + Math.floor(np / 2), 2, 7);
          if (active >= cap) this.spawnT = 2.5;
          else this.spawnT = this.spawnGroup() ? iv * U.rand(0.8, 1.2) : 3;
        }
        if (this.dayT < 30 && !this.said.s30) { this.said.s30 = true; Voice.say(['son_30'], { prio: true }); }
        if (this.dayT <= 0) { this.dayT = 0; this.endDay(false); return; }
      }
      let book = false;
      for (const o of this.players) {
        o.sayT -= dt; o.sayCD -= dt;
        if (o.changeT > 0) o.changeT -= dt;
        if (o.pc) {
          if (o.role !== 'chef') o.pc = null;
          else { this.updPC(o, dt); o.vx = 0; o.vy = 0; C.step(o.anim, 0, 0, dt, 320); o.target = this.findTarget(o); continue; }
        }
        this.move(o, dt);
        const c = o.p.in;
        if (o.lead && c.pressed('y')) this.sendBack(o);
        else if (c.pressed('a') && o.changeT <= 0 && !this.tryLead(o)) this.interact(o);
        if (c.down('b')) this.work(o, dt);
        else { o.work = 0; o.working = false; }
        if (!o.lead && c.down('y')) book = true;
        o.target = this.findTarget(o);
      }
      this.book = book ? Math.min(1, this.book + dt * 7) : Math.max(0, this.book - dt * 7);
      this.updateStations(dt);
      this.updateGroups(dt);
      this.updateDelivery(dt);
      this.updateBots(dt);
      for (const t of this.tickets) t.t += dt;
      if (this.tickets.length) this.tickets = this.tickets.filter((t) => t.group.state === 'wait' && t.group.members.some((m) => !m.gotFood || (m.drink && !m.gotDrink)));
      if (this.newTicket) { this.newTicket.t += dt; if (this.newTicket.t > 2.4) this.newTicket = null; }
    }
    drawStation(g, s) {
      const x0 = OX + s.x * TS, y0 = OY + s.y * TS;
      const bh = BH[s.type] || 22;
      const cx = x0 + TS / 2, cy = y0 + TS / 2 - bh;
      if (s.type === 'rack') {
        for (let i = 0; i < Math.min(s.clean, 6); i++) { E(g, cx, cy + 14 - i * 6, 26, 17); fl(g, '#fbf8f2'); st(g, 2.2); }
        if (s.clean > 6) FX.text(g, '×' + s.clean, cx + 24, cy - 22, 18, '#f4ecdc', { stroke: INK, sw: 4, shadow: false });
      } else if (s.type === 'sink') {
        if (s.dirty) { dirtyStack(g, cx, cy + 4, 40, s.dirty); FX.text(g, String(s.dirty), cx + 26, cy - 20, 18, '#f4ecdc', { stroke: INK, sw: 4, shadow: false }); }
      } else if (s.type === 'return') {
        if (s.dirty) { dirtyStack(g, cx, cy + 4, 42, s.dirty); FX.text(g, String(s.dirty), cx + 26, cy - 20, 18, '#f4ecdc', { stroke: INK, sw: 4, shadow: false }); }
      } else if (s.type === 'pot') {
        const bub = s.n >= 2 && !s.ready ? Math.sin(this.gt * 10) * 1.5 : 0;
        FX.rr(g, cx - 24, cy - 18, 48, 34, 10); fl(g, '#9aa3b8'); st(g, 3);
        E(g, cx, cy - 18, 24, 9); fl(g, s.n ? (s.ready ? '#e0552f' : '#ee8a5c') : '#5b6274'); st(g, 2.5);
        if (s.n && !s.ready) for (let i = 0; i < s.n; i++) { E(g, cx - 8 + i * 14, cy - 18 + bub, 5, 3); fl(g, '#ff9a85'); }
        FX.rr(g, cx - 32, cy - 10, 10, 6, 3); fl(g, '#6e778c'); st(g, 2);
        FX.rr(g, cx + 22, cy - 10, 10, 6, 3); fl(g, '#6e778c'); st(g, 2);
      } else if (s.item) {
        const yy = s.type === 'ayran' || s.type === 'lemon' ? cy + 6 : cy;
        drawItem(g, s.item, cx, yy, s.type === 'stove' ? 40 : 46, this.menu);
      }
      if (s.type === 'crate') {
        const n = s.stock, pend = this.pendingOf(s.kind);
        badge(g, x0 + TS - 20, y0 + TS - 16, String(n), n === 0 ? '#ff5b4a' : n <= 2 ? '#ffc83d' : INK, n <= 2 ? INK : '#f4ecdc');
        if (pend) badge(g, x0 + 22, y0 + TS - 16, '+' + pend, '#2fbf71', INK);
      } else if (s.type === 'cabinet') badge(g, x0 + TS - 18, y0 + TS - 16, String(s.sets.length), s.sets.length ? INK : '#ff5b4a');
    }
    progressBars(g) {
      for (const s of this.stations) {
        const x0 = OX + s.x * TS, y0 = OY + s.y * TS, bh = BH[s.type] || 22;
        const cx = x0 + TS / 2, top = s.y === 0 ? y0 + TS - 2 : y0 - bh - 14;
        const it = s.item;
        if (s.type === 'board' && it && it.prog > 0 && it.state === 'raw') this.bar(g, cx, top, it.prog, '#2fbf71');
        else if (s.type === 'stove' && it && it.type === 'ing' && ING[it.kind].cook) {
          if (it.state === 'raw') this.bar(g, cx, top, it.cook / COOK_T, '#ffc83d');
          else if (it.state === 'cooked' && it.cook > BURN_T * 0.62) this.warn(g, cx, top - 6, (it.cook - BURN_T * 0.62) / (BURN_T * 0.38));
        } else if (s.type === 'fryer' && it && it.kind === 'potato' && it.state !== 'raw') {
          if (it.state === 'chopped') this.bar(g, cx, top, it.cook / FRY_T, '#ffc83d');
          else if (it.state === 'cooked' && it.cook > FRY_BURN * 0.66) this.warn(g, cx, top - 6, (it.cook - FRY_BURN * 0.66) / (FRY_BURN * 0.34));
        } else if (s.type === 'pot' && s.n > 0) {
          if (s.n < 2) this.pill(g, cx, top - 14, s.n + '/2');
          else if (!s.ready) this.bar(g, cx, top - 20, s.cook / SOUP_T, '#ffc83d');
          else this.pill(g, cx, top - 14, 'Hazır', '#2fbf71');
        } else if (s.type === 'sink' && s.prog > 0) this.bar(g, cx, top, s.prog, '#3d7bff');
        else if ((s.type === 'ayran' || s.type === 'lemon') && it && it.fill < 1) this.bar(g, cx, top - 6, it.fill, '#3d7bff');
      }
    }
    bar(g, x, y, f, col) {
      FX.rr(g, x - 30, y, 60, 12, 6); g.fillStyle = INK; g.fill();
      FX.rr(g, x - 27, y + 3, Math.max(0.5, 54 * U.clamp(f, 0, 1)), 6, 3); g.fillStyle = col; g.fill();
    }
    warn(g, x, y, k) {
      g.save();
      g.globalAlpha = Math.sin(this.gt * (10 + k * 14)) > 0 ? 1 : 0.55;
      FG.Art.warning(g, x, y, 30);
      g.restore();
    }
    pill(g, x, y, text, col) {
      g.font = FX.font(18, 700, true);
      const w = g.measureText(text).width + 18;
      FX.rr(g, x - w / 2, y - 13, w, 26, 13); g.fillStyle = col || INK; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      FX.text(g, text, x, y, 18, col ? INK : '#f4ecdc', { body: true, weight: 700, shadow: false });
    }
    drawTable(g, tb) {
      const x0 = OX + tb.tiles[0][0] * TS, y0 = OY + tb.y * TS, w = tb.tiles.length * TS;
      const bh = BH.table;
      g.fillStyle = 'rgba(30,15,5,0.25)';
      E(g, x0 + w / 2, y0 + TS - 6, w * 0.42, 10); g.fill();
      block(g, x0 + 6, y0 + 4, w - 12, TS - 10, bh, '#f7f1e6', '#d9cfbe', 3);
      g.save();
      g.beginPath(); g.rect(x0 + 7.5, y0 + 5.5 - bh, w - 15, TS - 13); g.clip();
      g.fillStyle = 'rgba(214,64,58,0.16)';
      for (let i = 0; i < w; i += 16) g.fillRect(x0 + 6 + i, y0 - bh, 8, TS);
      for (let j = 0; j < TS; j += 16) g.fillRect(x0, y0 + 4 - bh + j, w, 8);
      if (tb.stain || (tb.qual === 'dry' && !tb.group)) {
        const rnd = (i) => { const v = Math.sin(tb.id * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
        const ty0 = y0 - bh + 12, th = TS - 34;
        if (tb.stain) {
          for (let i = 0; i < 4; i++) { E(g, x0 + 18 + rnd(i) * (w - 36), ty0 + rnd(i + 9) * th, 9 + rnd(i + 3) * 9, 6 + rnd(i + 5) * 5, rnd(i + 7) * 3); fl(g, 'rgba(140,85,40,0.5)'); }
          for (let i = 0; i < 7; i++) { E(g, x0 + 14 + rnd(i + 20) * (w - 28), ty0 + rnd(i + 30) * th, 2.5, 2); fl(g, '#b07a45'); }
          if (tb.sprayed) for (let i = 0; i < 9; i++) {
            const dx = x0 + 14 + rnd(i + 40) * (w - 28), dy = ty0 + rnd(i + 50) * th;
            E(g, dx, dy, 3.5, 3); fl(g, 'rgba(170,220,255,0.9)'); E(g, dx - 1, dy - 1, 1.2, 1); fl(g, '#ffffff');
          }
        } else {
          g.lineWidth = 3; g.strokeStyle = 'rgba(150,110,60,0.3)';
          for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x0 + 26 + rnd(i + 60) * (w - 52), ty0 + 16 + rnd(i + 70) * (th - 16), 14, 3.6, 5.8); g.stroke(); }
        }
      }
      g.restore();
      const ty = y0 + TS / 2 - bh;
      for (const sv of tb.served) {
        const ch = tb.chairs[sv.seat];
        const px = tb.seats === 2 ? (ch.x < tb.x ? x0 + 24 : x0 + w - 24) : tc(ch.x);
        const py = tb.seats === 2 ? ty + 6 : ch.face === 'down' ? ty - 6 : ty + 14;
        if (sv.food) {
          plateBase(g, px, py, 34);
          const m = sv.member;
          if (!m.done) {
            const k = 1 - U.clamp(m.eatT / 6.5, 0, 1);
            g.save(); g.globalAlpha = 0.45 + 0.55 * k;
            dishIcon(g, sv.food, px, py - 3, 30 * (0.6 + 0.4 * k));
            g.restore();
          }
        } else if (sv.drink) {
          const gx = tb.seats === 2 ? px + (ch.x < tb.x ? 18 : -18) : px + 18;
          glass(g, gx, py - 8, 26, sv.drink, sv.member.done ? 0.3 : 1);
        }
      }
      if (tb.dirty && !tb.group) dirtyStack(g, x0 + w / 2 - 12, ty + 6, 32, tb.dirty);
      if (tb.coins) for (let i = 0; i < Math.min(5, 2 + Math.floor(tb.coins / 70)); i++) FG.Art.coin(g, x0 + w / 2 + 14 + (i % 3) * 8, ty + 8 - Math.floor(i / 3) * 8, 20);
      FX.rr(g, x0 + w / 2 - 15, y0 + TS - 18, 30, 20, 7); g.fillStyle = INK; g.fill();
      FX.text(g, String(tb.n), x0 + w / 2, y0 + TS - 8, 16, '#ffc83d', { shadow: false });
      if (tb.wipe > 0) this.bar(g, x0 + w / 2, y0 - bh - 26, tb.wipe, '#2fbf71');
      if (!tb.group && tb.qual === 'smelly') stinkLines(g, x0 + w / 2, ty - 18, 1.3, this.gt, 0.9);
      else if (tb.group && tb.group.stink > 0) stinkLines(g, x0 + w / 2, ty - 18, 1.3, this.gt, Math.min(1, tb.group.stink));
    }
    drawChair(g, c) {
      const cx = tc(c.x), cy = tr(c.y);
      g.fillStyle = 'rgba(30,15,5,0.2)';
      E(g, cx, cy + 20, 20, 7); g.fill();
      FX.rr(g, cx - 18, cy - 6, 36, 26, 6); fl(g, '#9a5e34'); st(g, 2.5);
      if (c.face === 'right') { FX.rr(g, cx - 24, cy - 30, 10, 46, 4); fl(g, '#7c4726'); st(g, 2.5); }
      else if (c.face === 'left') { FX.rr(g, cx + 14, cy - 30, 10, 46, 4); fl(g, '#7c4726'); st(g, 2.5); }
      else if (c.face === 'down') { FX.rr(g, cx - 18, cy - 30, 36, 12, 4); fl(g, '#7c4726'); st(g, 2.5); }
    }
    custPos(gr, m) {
      if (m.state === 'seated' && gr.table) {
        const ch = gr.table.chairs[m.seat];
        return [tc(ch.x) + (ch.face === 'right' ? 4 : ch.face === 'left' ? -4 : 0), tr(ch.y) + (ch.face === 'up' ? 14 : ch.face === 'down' ? 4 : 8), ch];
      }
      return [m.x, m.y, null];
    }
    drawCust(g, gr, m) {
      const [x, y, ch] = this.custPos(gr, m);
      const angry = gr.state === 'angry' || (gr.pat < 0.3 && gr.state !== 'leave');
      const eating = m.gotFood && !m.done && gr.state === 'wait';
      const expr = angry ? 'angry' : eating || gr.state === 'leave' ? 'happy' : gr.pat < 0.55 ? 'focus' : 'idle';
      const o = C.opts(m.anim, { expr, seed: m.seed });
      if (ch) { o.dir = ch.face; o.moving = 0; o.squash = 0.94; o.turn = 0; }
      if (gr.state === 'order' && ch) o.wave = true;
      if (eating) o.squash = 0.93 + Math.abs(Math.sin(this.gt * 8 + m.seed)) * 0.04;
      C.draw(g, x, y, 64, m.look, o);
      if (angry && Math.random() < 0.06) FX.burst(x + U.rand(-12, 12), y - 72, { n: 1, color: ['rgba(255,255,255,0.8)'], speed: [20, 50], size: 6, size2: 12, life: [0.4, 0.7], g: -80 });
    }
    drawPlayer(g, o) {
      const it = o.hold;
      const menu = this.menu;
      const opts = C.opts(o.anim, {
        outfit: o.role === 'chef' ? 'chef' : 'waiter',
        carry: !!it,
        expr: o.working ? 'focus' : o.changeT > 0 ? 'happy' : undefined,
        hold: it ? (gg, u) => drawItem(gg, it, 0, 8 * u, 46 * u, menu) : null,
        seed: o.p.slot * 1.7,
      });
      if (o.working) opts.squash = 1 + Math.sin(this.gt * 26) * 0.03;
      if (o.changeT > 0) opts.turn = 1 - o.changeT / 0.5;
      C.draw(g, o.x, o.y, 74, o.p.look, opts);
    }
    drawTargets(g) {
      for (const o of this.players) {
        const tg = o.target;
        if (!tg) continue;
        let x0, y0, w = TS, h = TS, bh;
        if (tg.kind === 'table') {
          if (o.role !== 'waiter') continue;
          const tb = tg.t;
          x0 = OX + tb.tiles[0][0] * TS + 6; y0 = OY + tb.y * TS + 4; w = tb.tiles.length * TS - 12; h = TS - 10; bh = BH.table;
        } else {
          x0 = OX + tg.x * TS; y0 = OY + tg.y * TS; bh = BH[tg.s.type] || 22;
        }
        g.save();
        g.strokeStyle = o.p.color;
        g.lineWidth = 4;
        g.globalAlpha = 0.7 + 0.3 * Math.sin(this.gt * 6);
        FX.rr(g, x0 + 3, y0 - bh + 3, w - 6, h - 6, 8);
        g.stroke();
        g.restore();
        if (o.pc) continue;
        const label = this.targetLabel(o, tg);
        if (!label) continue;
        const ly = tg.kind === 'st' && tg.y === 0 ? y0 + TS + 16 : y0 - bh - 18;
        g.font = FX.font(17, 800, true);
        const lw = g.measureText(label).width + 24;
        const lx = U.clamp(x0 + w / 2, lw / 2 + 6, W - lw / 2 - 6);
        FX.rr(g, lx - lw / 2, ly - 14, lw, 28, 14); g.fillStyle = 'rgba(27,30,46,0.9)'; g.fill();
        g.lineWidth = 2.5; g.strokeStyle = o.p.color; g.stroke();
        FX.text(g, label, lx, ly + 1, 17, '#f4ecdc', { body: true, weight: 800, shadow: false });
      }
    }
    targetLabel(o, tg) {
      const h = o.hold;
      if (tg.kind === 'table') {
        const tb = tg.t, gr = tb.group, a = 'Masa ' + tb.n;
        if (o.lead) return a + (gr || tb.dirty || tb.coins ? ' · Dolu' : tb.seats < o.lead.members.length ? ' · Küçük' : ' · A: Oturt');
        if (h && h.type === 'clean') return a + (gr ? '' : tb.dirty || tb.coins ? ' · Önce topla' : !tb.stain ? ' · Temiz' : tb.sprayed ? ' · B basılı: Sil' : ' · A: Sprey sık');
        if (tb.coins) return a + ' · A: Hesabı al';
        if (!gr && tb.dirty) return a + ' · A: Tabakları topla';
        if (!gr && tb.stain) return a + ' · Temizlik seti lazım';
        if (gr && gr.state === 'order') return a + ' · A: Siparişi al';
        return a;
      }
      const s = tg.s;
      if (s.type === 'crate') return ING[s.kind].n + ' · ' + s.stock + ' kaldı';
      if (s.type === 'pc') return 'Sipariş Bilgisayarı · A: Aç';
      if (s.type === 'cabinet') return h && h.type === 'clean' ? (h.dirt > 0 ? 'B basılı: Bezi durula · A: Bırak' : 'A: Seti bırak') : 'Temizlik Dolabı · A: Set al';
      if (s.type === 'sink' && s.dirty > 0) return 'Lavabo · B basılı: Yıka';
      if (s.type === 'board' && s.item && s.item.type === 'ing' && s.item.state === 'raw' && ING[s.item.kind].chop) return 'Kesme Tahtası · B basılı: Doğra';
      if (s.type === 'wardrobe') return 'Kıyafet Dolabı · A: ' + (o.role === 'chef' ? 'Garson ol' : 'Aşçı ol');
      return ST_NAME[s.type] || '';
    }
    plateMissing(pl) {
      if (!pl.items.length) return null;
      const have = {};
      for (const it of pl.items) have[it.kind] = (have[it.kind] || 0) + 1;
      let best = null;
      for (const r of this.menu) {
        const need = {};
        for (const k of r.parts) need[k] = (need[k] || 0) + 1;
        let ok = true;
        for (const k in have) if ((need[k] || 0) < have[k]) { ok = false; break; }
        if (!ok) continue;
        const miss = [];
        for (const k in need) for (let i = (have[k] || 0); i < need[k]; i++) miss.push(k);
        if (!miss.length) return null;
        if (!best || miss.length < best.length) best = miss;
      }
      return best;
    }
    bubble(g, x, y, w, h, fill, tail) {
      const r = 12;
      const tx = U.clamp(tail == null ? x : tail, x - w / 2 + 20, x + w / 2 - 20);
      g.beginPath();
      g.moveTo(x - w / 2 + r, y - h);
      g.arcTo(x + w / 2, y - h, x + w / 2, y, r);
      g.arcTo(x + w / 2, y, x - w / 2, y, r);
      g.lineTo(tx + 8, y); g.lineTo(tx, y + 12); g.lineTo(tx - 8, y);
      g.arcTo(x - w / 2, y, x - w / 2, y - h, r);
      g.arcTo(x - w / 2, y - h, x + w / 2, y - h, r);
      g.closePath();
      g.fillStyle = fill || '#fbf8f2'; g.fill();
      g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    }
    moodColor(p) { return p > 0.55 ? '#2fbf71' : p > 0.28 ? '#ffc83d' : '#ff5b4a'; }
    drawGroupUI(g, gr) {
      const m0 = gr.members[0];
      let x = m0.x, y = m0.y - 100;
      const atTable = gr.table && (gr.state === 'menu' || gr.state === 'order' || gr.state === 'wait');
      if (atTable) { x = gr.table.cx; y = gr.table.cy - 70; }
      if (gr.state === 'follow') y = m0.y - 84;
      else if (gr.state === 'queue' || gr.state === 'arrive' || gr.state === 'back') {
        this.bubble(g, x, y, 70, 44);
        C.drawPortrait(g, m0.look, x - 14, y - 22, 14, { bg: false });
        FX.text(g, '×' + gr.members.length, x + 16, y - 21, 22, INK, { shadow: false });
      } else if (gr.state === 'menu') {
        this.bubble(g, x, y, 56, 44);
        FG.Art.book(g, x, y - 22, 30);
      } else if (gr.state === 'order') {
        const k = 1 + Math.sin(this.gt * 8) * 0.06;
        g.save(); g.translate(x, y); g.scale(k, k);
        this.bubble(g, 0, 0, 124, 50, '#ffc83d');
        FX.text(g, 'Sipariş', 0, -25, 26, INK, { body: true, weight: 800, shadow: false });
        g.restore();
      } else if (gr.state === 'wait') {
        const need = [];
        gr.members.forEach((m) => { if (!m.gotFood) need.push(m.food); if (m.drink && !m.gotDrink) need.push(m.drink); });
        if (!need.length) return;
        const w = need.length * 52 + 16;
        this.bubble(g, x, y, w, 62);
        need.forEach((id, i) => dishIcon(g, id, x - w / 2 + 34 + i * 52, y - 31, 46));
      }
      if (gr.state !== 'menu') {
        const bw = 66, by = y + 18;
        FX.rr(g, x - bw / 2, by, bw, 10, 5); g.fillStyle = INK; g.fill();
        FX.rr(g, x - bw / 2 + 2, by + 2, Math.max(0.5, (bw - 4) * U.clamp(gr.pat, 0, 1)), 6, 3); g.fillStyle = this.moodColor(gr.pat); g.fill();
      }
    }
    drawHUD(g) {
      const HB = 108;
      g.fillStyle = 'rgba(16,18,30,0.96)';
      g.fillRect(0, 0, W, HB);
      g.fillStyle = 'rgba(244,236,220,0.08)';
      g.fillRect(0, HB - 2, W, 2);
      const limit = 1326;
      if (!this.tickets.length) {
        FX.text(g, 'Sipariş fişleri burada belirir', 30, 40, 24, 'rgba(244,236,220,0.45)', { align: 'left', body: true, weight: 700, shadow: false });
        FX.text(g, 'Tarif Defteri için Y tuşunu basılı tut', 30, 74, 20, 'rgba(244,236,220,0.3)', { align: 'left', body: true, weight: 700, shadow: false });
      }
      let x = 16;
      for (let i = 0; i < this.tickets.length; i++) {
        const t = this.tickets[i], L = ticketLines(t.group);
        const w = Math.max(156, L.length * 80 + 20);
        const more = i < this.tickets.length - 1;
        if (x + w > limit - (more ? 70 : 0)) {
          FX.rr(g, x, 30, 60, 50, 12); g.fillStyle = '#f4ecdc'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
          FX.text(g, '+' + (this.tickets.length - i), x + 30, 56, 24, INK, { shadow: false });
          break;
        }
        this.drawTicket(g, t, L, x, 8, w, 92);
        x += w + 10;
      }
      const rx = 1350;
      g.fillStyle = 'rgba(244,236,220,0.1)';
      g.fillRect(rx - 16, 14, 2, HB - 28);
      const top = this.story ? this.day + '. Gün · ' + this.name : 'Gün ' + this.day + ' / ' + this.days;
      FX.text(g, fitText(g, top, 196, 20, 700, true), rx, 28, 20, 'rgba(244,236,220,0.72)', { align: 'left', body: true, weight: 700, shadow: false });
      const low = this.phase === 'service' && this.dayT < 30;
      FX.text(g, U.fmtTime(this.dayT), rx, 70, 44, low && Math.sin(this.gt * 8) > 0 ? '#ff5b4a' : '#f4ecdc', { align: 'left', shadow: false });
      FG.Art.coin(g, rx + 226, 40, 34);
      FX.text(g, this.fmt(this.money), rx + 250, 42, 32, '#ffc83d', { align: 'left', shadow: false });
      const ds = this.dayStats;
      if (ds) {
        const gl = this.goal;
        const txt = gl ? 'Hedef ' + Math.min(ds.served, gl.n) + ' / ' + gl.n : 'Bugün ' + ds.served + ' müşteri';
        FX.text(g, txt, rx + 210, 82, 19, gl && ds.served >= gl.n ? '#7dffb0' : 'rgba(244,236,220,0.6)', { align: 'left', body: true, weight: 800, shadow: false });
      }
      stars(g, rx + 422, 40, 26, this.rep, 29);
      let dl = null, dc = '#7dffb0';
      if (this.delivery) dl = 'Tedarik ' + Math.ceil(Math.max(0, this.delivery.eta)) + ' sn';
      else if (this.supplier) dl = 'Tedarikçi içeride';
      else { const out = this.crates.filter((c) => c.stock === 0).length; if (out) { dl = out + ' kasa boş'; dc = '#ff8a7a'; } }
      if (dl) FX.text(g, dl, rx + 410, 82, 19, dc, { align: 'left', body: true, weight: 800, shadow: false });
    }
    drawTicket(g, t, L, x, y, w, h) {
      const gr = t.group;
      const fresh = this.newTicket && this.newTicket.tk === t ? Math.max(0, 1 - this.newTicket.t * 2) : 0;
      g.save();
      g.translate(x, y);
      if (fresh) { g.translate(w / 2, h / 2); g.scale(1 + fresh * 0.08, 1 + fresh * 0.08); g.translate(-w / 2, -h / 2); }
      FX.rr(g, 0, 0, w, h, 10); g.fillStyle = '#fbf8f2'; g.fill();
      g.save();
      FX.rr(g, 0, 0, w, h, 10); g.clip();
      g.fillStyle = this.moodColor(gr.pat); g.fillRect(0, 0, w, 26);
      g.fillStyle = 'rgba(27,30,46,0.22)'; g.fillRect(w * U.clamp(gr.pat, 0, 1), 0, w, 26);
      g.restore();
      g.beginPath(); g.moveTo(0, 26); g.lineTo(w, 26); st(g, 2.5);
      FX.rr(g, 0, 0, w, h, 10); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      FX.text(g, 'Masa ' + t.table.n, 12, 14, 18, INK, { align: 'left', body: true, weight: 800, shadow: false });
      FX.text(g, gr.members.length + ' kişi', w - 12, 14, 16, 'rgba(27,30,46,0.75)', { align: 'right', body: true, weight: 800, shadow: false });
      L.forEach((e, i) => {
        const ix = 10 + 40 + i * 80, iy = 52;
        const done = e.got >= e.n;
        g.save();
        if (done) g.globalAlpha = 0.28;
        dishIcon(g, e.id, ix, iy, 44);
        FX.text(g, SHORT[e.id], ix, 82, 15, INK, { body: true, weight: 800, shadow: false });
        g.restore();
        if (done) FG.Icons.draw(g, 'check', ix, iy, 26, '#2fbf71', 4);
        else if (e.n > 1) badge(g, ix + 26, iy - 12, e.got ? e.got + '/' + e.n : '×' + e.n, '#ffc83d', INK);
      });
      g.restore();
    }
    drawNewOrder(g) {
      const nt = this.newTicket, t = nt.t, tk = nt.tk;
      if (t > 2.4) return;
      const a = t < 0.2 ? t / 0.2 : t > 1.9 ? Math.max(0, (2.4 - t) / 0.5) : 1;
      const L = ticketLines(tk.group);
      const w = Math.max(400, L.length * 116 + 48), h = 172;
      const x = W / 2 - w / 2, y = 122 - (1 - U.ease.outBack(Math.min(1, t / 0.35))) * 40;
      g.save();
      g.globalAlpha = a;
      FX.rr(g, x, y + 8, w, h, 20); g.fillStyle = 'rgba(0,0,0,0.42)'; g.fill();
      FX.rr(g, x, y, w, h, 20); g.fillStyle = '#fbf8f2'; g.fill();
      g.save(); FX.rr(g, x, y, w, h, 20); g.clip(); g.fillStyle = '#ffc83d'; g.fillRect(x, y, w, 46); g.restore();
      g.beginPath(); g.moveTo(x, y + 46); g.lineTo(x + w, y + 46); st(g, 3);
      FX.rr(g, x, y, w, h, 20); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      FX.text(g, 'Yeni Sipariş · Masa ' + tk.table.n, W / 2, y + 24, 26, INK, { body: true, weight: 800, shadow: false });
      L.forEach((e, i) => {
        const ix = W / 2 - ((L.length - 1) * 116) / 2 + i * 116;
        dishIcon(g, e.id, ix, y + 98, 72);
        if (e.n > 1) badge(g, ix + 36, y + 72, '×' + e.n, '#ffc83d', INK);
        FX.text(g, SHORT[e.id], ix, y + 150, 20, INK, { body: true, weight: 800, shadow: false });
      });
      g.restore();
    }
    drawSummary(g) {
      const a = Math.min(1, this.phaseT * 3);
      g.save();
      g.fillStyle = 'rgba(12,14,26,' + 0.8 * a + ')';
      g.fillRect(0, 0, W, H);
      const k = U.ease.outBack(U.clamp(this.phaseT * 2.2, 0, 1));
      g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-W / 2, -H / 2);
      const px = 50, py = 26, pw = W - 100, ph = H - 52;
      panel(g, px, py, pw, ph);
      if (this.story) FX.text(g, fitText(g, this.name, 900, 24, 800, true), px + 56, py + 48, 24, MUTED, { align: 'left', body: true, weight: 800, shadow: false });
      FX.text(g, this.day + '. Gün ' + (this.dayFailed ? 'Erken Bitti' : 'Bitti'), px + 56, py + (this.story ? 98 : 76), 54, INK, { align: 'left', shadow: false });
      FG.Art.coin(g, px + pw - 330, py + 60, 44);
      FX.text(g, this.fmt(this.money), px + pw - 300, py + 62, 42, INK, { align: 'left', shadow: false });
      stars(g, px + pw - 330, py + 110, 28, this.rep, 32);
      const ds = this.dayStats;
      [['Doyan Müşteri', String(ds.served)], ['Kızgın Giden', String(ds.angry)], ['Bahşiş', this.fmt(ds.tips)], ['Günün Kasası', this.fmt(ds.income)], ['Malzeme Gideri', this.fmt(ds.spent)]].forEach(([l, v], i) => {
        const x = px + 56 + i * 300;
        FX.text(g, l, x, py + 156, 19, MUTED, { align: 'left', body: true, weight: 800, shadow: false });
        FX.text(g, v, x, py + 194, 34, INK, { align: 'left', shadow: false });
      });
      let line = null, col = INK;
      if (this.dayFailed) { line = 'Yıldızlar sıfıra indi, dükkan erken kapandı. Yarın 1,5 yıldızla açılıyor.'; col = '#b3261e'; }
      else if (this.goal) {
        line = this.goal.done ? 'Günün hedefi tamam: ' + this.goal.n + ' müşteri doydu, kasaya ' + this.fmt(this.goal.bonus) + ' ödül girdi.' : 'Günün hedefi kaçtı: ' + ds.served + ' / ' + this.goal.n + ' müşteri.';
        col = this.goal.done ? '#1d7a45' : '#b3261e';
      }
      if (line) FX.text(g, line, px + 56, py + 240, 22, col, { align: 'left', body: true, weight: 800, shadow: false });
      let nx = null;
      if (this.story) nx = STORY[this.day] || STORY_MORE[(this.day - STORY.length) % STORY_MORE.length];
      else {
        const fresh = RECIPES.filter((r) => r.day === this.day + 1).map((r) => r.n).concat(Object.keys(DRINKS).filter((q) => DRINKS[q].day === this.day + 1).map((q) => DRINKS[q].n));
        if (fresh.length) nx = 'Menüye giriyor: ' + fresh.join(', ');
      }
      if (nx) FX.text(g, fitText(g, 'Yarın: ' + nx, pw - 112, 20, 700, true), px + 56, py + (line ? 272 : 244), 20, MUTED, { align: 'left', body: true, weight: 700, shadow: false });
      const cols = 4, cw = 412, chh = 128, gap = 16;
      const gx = px + (pw - (cols * cw + (cols - 1) * gap)) / 2, gy = py + 300;
      SHOP.forEach((u, i) => this.drawShopCard(g, u, gx + (i % cols) * (cw + gap), gy + Math.floor(i / cols) * (chh + gap), cw, chh, i === this.sel));
      const bl = this.story ? ['Sonraki Gün', 'Kaydet ve Çık'] : ['Sonraki Gün'];
      const bw = 340, bx0 = W / 2 - (bl.length * bw + (bl.length - 1) * 24) / 2;
      bl.forEach((t2, i) => button(g, bx0 + i * (bw + 24), py + 878, bw, 70, t2, this.sel === SHOP.length + i));
      if (this.flash) this.drawFlash(g, py + ph - 36);
      else if (this.phaseT > 1.2) FX.text(g, 'Yön tuşları: Seç · A: Satın Al', W / 2, py + ph - 36, 20, MUTED, { body: true, weight: 700, shadow: false });
      g.restore();
    }
    drawShopCard(g, u, x, y, w, h, on) {
      const owned = !u.repeat && this.owned.has(u.id);
      const price = this.itemPrice(u);
      g.save();
      if (on) g.translate(0, -5);
      FX.rr(g, x, y + 6, w, h, 18); g.fillStyle = 'rgba(27,30,46,0.9)'; g.fill();
      FX.rr(g, x, y, w, h, 18); g.fillStyle = on ? '#ffc83d' : owned ? '#e3eddc' : '#fffaf0'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
      if (owned && !on) g.globalAlpha = 0.6;
      shopIcon(g, u.icon, x + 62, y + h / 2, 70, this.gt);
      FX.text(g, u.n, x + 118, y + 30, 25, INK, { align: 'left', shadow: false });
      const dc = this.descCache || (this.descCache = {});
      const lines = dc[u.id] || (dc[u.id] = wrapLines(g, u.d, 274, 17, 700));
      for (let j = 0; j < Math.min(2, lines.length); j++) FX.text(g, lines[j], x + 118, y + 60 + j * 22, 17, 'rgba(27,30,46,0.75)', { align: 'left', body: true, weight: 700, shadow: false });
      g.globalAlpha = 1;
      const ptxt = owned ? 'Alındı' : u.id === 'restock' && price <= 0 ? 'Kasalar dolu' : this.fmt(price);
      const bg = owned ? '#2fbf71' : u.id === 'restock' && price <= 0 ? '#9aa3b8' : this.money >= price ? INK : '#c0392b';
      g.font = FX.font(19, 800, true);
      const pw = g.measureText(ptxt).width + 26;
      FX.rr(g, x + w - pw - 12, y + h - 36, pw, 28, 14); g.fillStyle = bg; g.fill();
      FX.text(g, ptxt, x + w - pw / 2 - 12, y + h - 21, 19, owned ? INK : '#f4ecdc', { body: true, weight: 800, shadow: false });
      g.restore();
    }
    drawFlash(g, y) {
      const f = this.flash;
      g.save();
      g.globalAlpha = Math.min(1, f.t * 4);
      g.font = FX.font(22, 800, true);
      const w = g.measureText(f.text).width + 40;
      FX.rr(g, W / 2 - w / 2, y - 20, w, 40, 20); g.fillStyle = f.ok ? '#2fbf71' : '#c0392b'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      FX.text(g, f.text, W / 2, y + 1, 22, f.ok ? INK : '#ffffff', { body: true, weight: 800, shadow: false });
      g.restore();
    }
    drawWorld(g, live) {
      g.drawImage(this.floor, 0, 0);
      const L = this.drawList;
      L.length = 0;
      for (let y = 0; y < MH; y++) L.push({ y: OY + (y + 1) * TS - 1, k: 0, row: y });
      for (const tb of this.tables) {
        L.push({ y: OY + (tb.y + 1) * TS - 2, k: 1, tb });
        for (const c of tb.chairs) L.push({ y: OY + (c.y + 1) * TS - (c.face === 'up' ? 44 : 8), k: 2, c });
      }
      if (live) {
        for (const gr of this.groups) for (const m of gr.members) {
          if (m.state === 'gone') continue;
          const [, yy, ch] = this.custPos(gr, m);
          L.push({ y: ch ? (ch.face === 'up' ? yy + 30 : ch.face === 'down' ? yy - 30 : yy) : yy, k: 3, gr, m });
        }
        for (const o of this.players) L.push({ y: o.y, k: 4, o });
        for (const b of this.bots) L.push({ y: b.y, k: 4, b });
        if (this.supplier) L.push({ y: this.supplier.y, k: 4, sp: this.supplier });
      }
      for (const [dx, dy] of DECOR) L.push({ y: OY + (dy + 1) * TS - 6, k: 5, dx, dy });
      L.sort((a, b) => a.y - b.y || a.k - b.k);
      const dish = this.owned.has('dishbot');
      for (const e of L) {
        if (e.k === 0) {
          const sp = this.strips[e.row];
          g.drawImage(sp.c, sp.x, sp.y);
          for (const s of this.rowSt[e.row]) this.drawStation(g, s);
          if (dish && e.row === 4) drawRobot(g, 'dish', tc(0), OY + 4 * TS + 40, 50, this.gt, { work: !!this.botWash, happy: !this.botWash });
        }
        else if (e.k === 1) this.drawTable(g, e.tb);
        else if (e.k === 2) this.drawChair(g, e.c);
        else if (e.k === 3) this.drawCust(g, e.gr, e.m);
        else if (e.k === 4) { if (e.o) this.drawPlayer(g, e.o); else if (e.b) this.drawBot(g, e.b); else this.drawSupplier(g, e.sp); }
        else g.drawImage(plantSprite(), OX + e.dx * TS, OY + e.dy * TS - 64);
      }
    }
    drawBot(g, b) {
      const h = b.hold, menu = this.menu;
      const moving = !!(b.path && b.path.length);
      drawRobot(g, b.kind, b.x, b.y + 8, 70, this.gt + b.t, { moving, work: !!b.wiping, happy: !moving, hold: h ? (gg) => drawItem(gg, h, 0, -96, 42, menu) : null });
    }
    drawSupplier(g, sp) {
      const carry = sp.state === 'in' || (sp.state === 'unload' && sp.queue && sp.queue.length > 0);
      const o = C.opts(sp.anim, { carry, hold: carry ? (gg, u) => cardBox(gg, 0, 8 * u, 50 * u) : null, seed: 3.3, expr: 'happy' });
      C.draw(g, sp.x, sp.y, 74, SUPPLIER_LOOK, o);
      const top = sp.y - (carry ? 120 : 94);
      g.font = FX.font(16, 800, true);
      const nw = g.measureText('Tedarikçi').width + 18;
      FX.rr(g, sp.x - nw / 2, top - 12, nw, 24, 12); g.fillStyle = '#6a8caf'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      FX.text(g, 'Tedarikçi', sp.x, top, 16, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
    }
    drawSays(g) {
      for (const gr of this.groups) {
        if (!gr.say) continue;
        const m0 = gr.members[0];
        const onT = gr.table && gr.state !== 'follow' && gr.state !== 'leave' && gr.state !== 'angry';
        const x = onT ? gr.table.cx : m0.x, y = onT ? gr.table.cy - 138 : m0.y - 140;
        g.font = FX.font(21, 800, true);
        const w = g.measureText(gr.say.text).width + 32;
        const bx = U.clamp(x, w / 2 + 10, W - w / 2 - 10);
        g.save();
        g.globalAlpha = Math.min(1, gr.say.t * 3);
        this.bubble(g, bx, y, w, 44, gr.say.bad ? '#ffe3de' : null, x);
        FX.text(g, gr.say.text, bx, y - 22, 21, gr.say.bad ? '#a3241b' : INK, { body: true, weight: 800, shadow: false });
        g.restore();
      }
    }
    draw(g) {
      if (this.phase === 'opening' && !this.over) { this.drawOpening(g); return; }
      const pre = this.phase === 'title' || this.phase === 'naming';
      this.drawWorld(g, !pre);
      if (pre) {
        g.fillStyle = 'rgba(12,14,26,0.74)';
        g.fillRect(0, 0, W, H);
        if (this.phase === 'title') this.drawTitle(g);
        else this.drawNaming(g);
        return;
      }
      this.drawTargets(g);
      this.progressBars(g);
      FX.draw(g);
      for (const gr of this.groups) if (gr.state !== 'leave' && gr.state !== 'angry' && gr.state !== 'seating') this.drawGroupUI(g, gr);
      this.drawSays(g);
      for (const o of this.players) {
        const top = o.y - (o.hold ? 120 : 94);
        g.font = FX.font(17, 700, true);
        const nw = g.measureText(o.p.name).width + 18;
        FX.rr(g, o.x - nw / 2, top - 12, nw, 24, 12); g.fillStyle = o.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        FX.text(g, o.p.name, o.x, top, 17, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
        if (o.sayT > 0 && o.say) {
          g.font = FX.font(20, 700, true);
          const w = g.measureText(o.say).width + 30;
          const bx = U.clamp(o.x, w / 2 + 12, W - w / 2 - 12);
          g.save();
          g.globalAlpha = Math.min(1, o.sayT * 4);
          this.bubble(g, bx, top - 18, w, 42, null, o.x);
          FX.text(g, o.say, bx, top - 39, 20, INK, { body: true, weight: 700, shadow: false });
          g.restore();
        } else if (o.role === 'chef' && o.hold && o.hold.type === 'plate') {
          const miss = this.plateMissing(o.hold);
          if (miss) {
            const w = 40 + miss.length * 40, bx = U.clamp(o.x, w / 2 + 12, W - w / 2 - 12);
            this.bubble(g, bx, top - 18, w, 46, null, o.x);
            FX.text(g, '+', bx - w / 2 + 20, top - 42, 26, INK, { shadow: false });
            miss.forEach((k2, i) => drawIng(g, prepIt(k2), bx - w / 2 + 50 + i * 40, top - 40, 32));
          }
        }
        if (o.lead) FX.text(g, 'Boş masaya götür · Y: Sıraya gönder', o.x, o.y + 24, 18, '#ffc83d', { body: true, weight: 800, stroke: INK, sw: 4, shadow: false });
      }
      this.drawHUD(g);
      if (this.newTicket && this.phase === 'service') this.drawNewOrder(g);
      for (const o of this.players) if (o.pc) this.drawPC(g, o);
      if (this.book > 0.01) this.drawBook(g);
      if (this.flash && this.phase !== 'summary') this.drawFlash(g, H - 56);
      if (this.phase === 'tour') this.drawTour(g);
      if (this.phase === 'intro' && !this.over) FX.banner(g, this.day + '. Gün', this.introSub, '#ffc83d', this.phaseT * 1.6);
      if (this.phase === 'summary' && !this.over) this.drawSummary(g);
      if (this.over) {
        const title = this.story && !this.closed ? 'Dükkan Kaydedildi' : this.closed ? 'Lokanta Kapandı' : 'Son Servis Bitti';
        FX.banner(g, title, this.result.headline, this.closed ? '#ff5b4a' : '#2fbf71', (this.endMax - this.endT) * 1.5);
      }
    }
    // ---------- sipariş bilgisayarı ----------
    drawPC(g, o) {
      const pc = o.pc, pw = 560, ph = 612;
      const x = U.clamp(o.x - pw / 2, 16, W - pw - 16), y = 150;
      g.save();
      FX.rr(g, x, y + 10, pw, ph, 22); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fill();
      FX.rr(g, x, y, pw, ph, 22); g.fillStyle = '#1f2436'; g.fill(); g.lineWidth = 4; g.strokeStyle = o.p.color; g.stroke();
      FX.text(g, 'Tedarikçi Siparişi', x + 28, y + 40, 30, '#f4ecdc', { align: 'left', shadow: false });
      FG.Art.coin(g, x + pw - 170, y + 40, 28);
      FX.text(g, this.fmt(this.money), x + pw - 150, y + 41, 26, '#ffc83d', { align: 'left', shadow: false });
      FX.text(g, 'Her siparişte en fazla ' + PACK + ' tane · Teslimat ' + DELIVERY_T + ' sn · Yeşil sayı yolda', x + 28, y + 78, 17, 'rgba(244,236,220,0.55)', { align: 'left', body: true, weight: 700, shadow: false });
      KINDS.forEach((k, i) => {
        const ry = y + 100 + i * 58, sel = i === pc.sel;
        const c = this.crateOf[k], pend = this.pendingOf(k), room = this.mods.cap - c.stock - pend;
        const units = Math.min(PACK, Math.max(0, room)), price = units * UNIT[k];
        if (sel) { FX.rr(g, x + 14, ry, pw - 28, 52, 12); g.fillStyle = '#ffc83d'; g.fill(); }
        const tcol = sel ? INK : '#f4ecdc';
        drawIng(g, { kind: k, state: 'raw' }, x + 52, ry + 26, 40);
        FX.text(g, ING[k].n, x + 88, ry + 27, 22, tcol, { align: 'left', body: true, weight: 800, shadow: false });
        const bx = x + 196, bw = 92;
        FX.rr(g, bx, ry + 20, bw, 12, 6); g.fillStyle = sel ? 'rgba(27,30,46,0.25)' : 'rgba(244,236,220,0.15)'; g.fill();
        if (c.stock > 0) { FX.rr(g, bx, ry + 20, Math.max(12, (bw * c.stock) / this.mods.cap), 12, 6); g.fillStyle = c.stock <= 2 ? '#ff8a3d' : '#2fbf71'; g.fill(); }
        FX.text(g, c.stock + '/' + this.mods.cap, bx + bw + 10, ry + 27, 18, tcol, { align: 'left', body: true, weight: 800, shadow: false });
        if (pend) FX.text(g, '+' + pend, bx + bw + 62, ry + 27, 18, sel ? '#1d6b3f' : '#7dffb0', { align: 'left', body: true, weight: 800, shadow: false });
        FX.text(g, room <= 0 ? 'Dolu' : units + ' tane · ' + this.fmt(price), x + pw - 28, ry + 27, 18, room <= 0 ? (sel ? MUTED : 'rgba(244,236,220,0.4)') : tcol, { align: 'right', body: true, weight: 800, shadow: false });
      });
      let msg, mc = 'rgba(244,236,220,0.7)';
      if (pc.msgT > 0 && pc.msg) { msg = pc.msg; mc = pc.ok ? '#7dffb0' : '#ff8a7a'; }
      else if (this.delivery) msg = 'Tedarikçi ' + Math.ceil(Math.max(0, this.delivery.eta)) + ' saniye sonra gelir';
      else if (this.supplier) msg = 'Tedarikçi kasaları dolduruyor';
      else msg = this.owned.has('auto') ? 'Otomatik sipariş açık' : 'Azalan malzemeyi önceden sipariş et';
      FX.text(g, msg, x + pw / 2, y + ph - 70, 20, mc, { body: true, weight: 800, shadow: false });
      FX.text(g, 'Yukarı / Aşağı: Seç · A: Sipariş Ver · B: Kapat', x + pw / 2, y + ph - 32, 17, 'rgba(244,236,220,0.5)', { body: true, weight: 700, shadow: false });
      g.restore();
    }
    // ---------- tarif defteri ----------
    drawBook(g) {
      const a = this.book;
      g.save();
      g.globalAlpha = a;
      g.fillStyle = 'rgba(10,12,22,0.82)';
      g.fillRect(0, 0, W, H);
      const pw = 1760, ph = 950, px = (W - pw) / 2, py = (H - ph) / 2 + (1 - a) * 24;
      panel(g, px, py, pw, ph);
      FX.text(g, 'Tarif Defteri', px + 48, py + 56, 46, INK, { align: 'left', shadow: false });
      FX.text(g, 'Tabaklıktan temiz tabak al, malzemeleri hazırlayıp tabağa koy, hazır tabağı servis tezgahına bırak.', px + 48, py + 100, 21, MUTED, { align: 'left', body: true, weight: 700, shadow: false });
      FX.text(g, 'Y tuşunu bırakınca kapanır', px + pw - 44, py + 56, 19, MUTED, { align: 'right', body: true, weight: 700, shadow: false });
      RECIPES.forEach((r, i) => {
        const col = i < 4 ? 0 : 1, row = i % 4;
        const x = px + 40 + col * 850, y = py + 132 + row * 200;
        const open = r.day <= this.day;
        FX.rr(g, x, y, 820, 184, 18); g.fillStyle = open ? '#fffaf0' : 'rgba(27,30,46,0.06)'; g.fill(); g.lineWidth = 3; g.strokeStyle = open ? INK : 'rgba(27,30,46,0.3)'; g.stroke();
        g.save();
        if (!open) g.globalAlpha *= 0.42;
        dishIcon(g, r.id, x + 82, y + 96, 118);
        FX.text(g, r.n, x + 164, y + 38, 29, INK, { align: 'left', shadow: false });
        if (open) FX.text(g, this.fmt(r.price), x + 800, y + 38, 24, '#9a6a12', { align: 'right', shadow: false });
        const chips = r.id === 'soup' ? [[prepIt('tomato'), '2 domates doğra'], [prepIt('soup'), 'Tencerede pişir']] : r.parts.map((q) => [prepIt(q), STEP[q]]);
        chips.forEach(([it, label], j) => {
          const cx = x + 164 + j * 158;
          if (j) FX.text(g, '+', cx - 8, y + 116, 28, MUTED, { shadow: false });
          FX.rr(g, cx, y + 68, 144, 102, 14); g.fillStyle = '#f1e7d4'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(27,30,46,0.25)'; g.stroke();
          drawIng(g, it, cx + 72, y + 106, 50);
          FX.text(g, label, cx + 72, y + 152, 16, INK, { body: true, weight: 800, shadow: false });
        });
        g.restore();
        if (!open) FX.text(g, r.day + '. günde menüye girer', x + 800, y + 38, 20, INK, { align: 'right', body: true, weight: 800, shadow: false });
      });
      const x = px + 40 + 850, y = py + 132 + 3 * 200;
      FX.rr(g, x, y, 820, 184, 18); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      glass(g, x + 82, y + 96, 92, 'ayran', 1);
      FX.text(g, 'İçecekler', x + 164, y + 38, 29, INK, { align: 'left', shadow: false });
      FX.text(g, 'Garson hazırlar', x + 800, y + 38, 20, MUTED, { align: 'right', body: true, weight: 800, shadow: false });
      [[null, 'Bardak al', 1], ['ayran', 'Ayran makinesi', DRINKS.ayran.day], ['lemon', 'Limonata makinesi', DRINKS.lemon.day]].forEach(([kind, label, day], j) => {
        const cx = x + 164 + j * 200;
        g.save();
        if (day > this.day) g.globalAlpha *= 0.42;
        FX.rr(g, cx, y + 68, 184, 102, 14); g.fillStyle = '#f1e7d4'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(27,30,46,0.25)'; g.stroke();
        glass(g, cx + 92, y + 106, 54, kind, kind ? 1 : 0);
        FX.text(g, label, cx + 92, y + 152, 16, INK, { body: true, weight: 800, shadow: false });
        g.restore();
      });
      g.restore();
    }
    // ---------- mutfak turu ----------
    drawTour(g) {
      const s = TOUR[this.tourI];
      if (!s) return;
      const a = Math.min(1, this.tourT * 4);
      const rs = s.r.map(([x0, y0, x1, y1]) => [OX + x0 * TS - 8, OY + y0 * TS - (y0 === 0 ? 28 : 36), (x1 - x0 + 1) * TS + 16, (y1 - y0 + 1) * TS + (y0 === 0 ? 34 : 44)]);
      g.save();
      g.beginPath();
      g.rect(0, 0, W, H);
      for (const r of rs) rrPath(g, r[0], r[1], r[2], r[3], 14);
      g.fillStyle = 'rgba(10,12,22,0.74)';
      g.fill('evenodd');
      g.lineWidth = 5;
      g.strokeStyle = '#ffc83d';
      g.globalAlpha = 0.6 + 0.4 * Math.sin(this.gt * 5);
      for (const r of rs) { g.beginPath(); rrPath(g, r[0], r[1], r[2], r[3], 14); g.stroke(); }
      g.globalAlpha = a;
      let avg = H / 2;
      if (rs.length) avg = rs.reduce((q, r) => q + r[1] + r[3] / 2, 0) / rs.length;
      const cw = 1000, ch = 236, cx = W / 2 - cw / 2;
      const cy = (!rs.length ? H / 2 - ch / 2 : avg < 600 ? H - ch - 36 : 128) + (1 - a) * 16;
      panel(g, cx, cy, cw, ch);
      FX.text(g, 'Mutfak Turu · ' + (this.tourI + 1) + ' / ' + TOUR.length, cx + 40, cy + 38, 19, MUTED, { align: 'left', body: true, weight: 800, shadow: false });
      FX.text(g, s.t, cx + 40, cy + 82, 40, INK, { align: 'left', shadow: false });
      const lines = wrapLines(g, s.d, cw - 80, 24, 700);
      lines.slice(0, 3).forEach((l, i) => FX.text(g, l, cx + 40, cy + 128 + i * 32, 24, INK, { align: 'left', body: true, weight: 700, shadow: false }));
      FX.text(g, 'A: İleri · B: Geri · Y: Turu Geç', cx + cw - 36, cy + ch - 28, 19, MUTED, { align: 'right', body: true, weight: 800, shadow: false });
      for (let i = 0; i < TOUR.length; i++) { E(g, cx + 46 + i * 18, cy + ch - 28, 5, 5); fl(g, i === this.tourI ? '#ff8a3d' : i < this.tourI ? INK : 'rgba(27,30,46,0.2)'); }
      g.restore();
    }
    // ---------- hikaye: kayıt ekranı ve isim ----------
    drawTitle(g) {
      const d = this.save;
      if (!d) return;
      const k = U.ease.outBack(U.clamp(this.phaseT * 2.5, 0, 1));
      g.save();
      g.translate(W / 2, H / 2); g.scale(k, k);
      const pw = 1100, ph = 640;
      panel(g, -pw / 2, -ph / 2, pw, ph);
      FX.text(g, 'Hikaye Modu', 0, -ph / 2 + 58, 22, MUTED, { body: true, weight: 800, shadow: false });
      FX.text(g, fitText(g, d.name, pw - 120, 64, 800), 0, -ph / 2 + 126, 64, INK, { shadow: false });
      const cells = [[d.day + '. Gün', 'Sıradaki'], [this.fmt(d.money || 0), 'Kasa'], [null, 'Yıldız'], [String(d.served || 0), 'Doyan Müşteri']];
      cells.forEach(([v, l], i) => {
        const x = -390 + i * 260, y = -ph / 2 + 232;
        if (v) FX.text(g, v, x, y, 36, INK, { shadow: false });
        else stars(g, x - 58, y, 26, d.rep == null ? 5 : d.rep, 29);
        FX.text(g, l, x, y + 42, 19, MUTED, { body: true, weight: 800, shadow: false });
      });
      if (d.last) {
        let when = '';
        try { when = new Date(d.last).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); } catch (e) { when = ''; }
        if (when) FX.text(g, 'Son açılış: ' + when, 0, -ph / 2 + 336, 20, MUTED, { body: true, weight: 700, shadow: false });
      }
      if (this.confirmNew) FX.text(g, 'Yeni dükkan açarsan bu kayıt silinir.', 0, 40, 26, '#b3261e', { body: true, weight: 800, shadow: false });
      const bl = this.confirmNew ? ['Evet, Yeni Dükkan', 'Vazgeç'] : ['Devam Et', 'Yeni Dükkan Aç'];
      bl.forEach((t2, i) => button(g, -400 + i * 420, ph / 2 - 190, 380, 84, t2, this.sel === i));
      FX.text(g, 'Sol / Sağ: Seç · A: Onayla', 0, ph / 2 - 48, 20, MUTED, { body: true, weight: 700, shadow: false });
      g.restore();
    }
    oskRect(r, c) {
      if (r === 0) return [435 + c * 360, 372, 330, 62];
      if (r === 5) return [502 + c * 234, 862, 214, 70];
      return [502 + c * 116, 452 + (r - 1) * 98, 104, 82];
    }
    drawNaming(g) {
      const k = U.ease.outBack(U.clamp(this.phaseT * 2.5, 0, 1));
      g.save();
      g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-W / 2, -H / 2);
      panel(g, 370, 70, 1180, 940);
      FX.text(g, 'Dükkanına Bir İsim Ver', W / 2, 140, 50, INK, { shadow: false });
      FX.text(g, 'Bu isim tabelada ve kayıtta yazacak', W / 2, 190, 22, MUTED, { body: true, weight: 700, shadow: false });
      FX.rr(g, 502, 230, 916, 96, 18); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      const txt = this.nameBuf;
      if (txt) {
        FX.text(g, txt, W / 2, 280, 48, INK, { shadow: false });
        if (Math.sin(this.gt * 6) > 0) { g.font = FX.font(48); const tw = g.measureText(txt).width; g.fillStyle = INK; g.fillRect(W / 2 + tw / 2 + 6, 256, 4, 48); }
      } else FX.text(g, 'Bir isim yaz ya da öneri seç', W / 2, 280, 30, 'rgba(27,30,46,0.35)', { body: true, weight: 700, shadow: false });
      FX.text(g, txt.length + ' / 20', 1414, 346, 17, MUTED, { align: 'right', body: true, weight: 800, shadow: false });
      const rows = [3, 8, 8, 8, 8, 4];
      for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r]; c++) {
        const [x, y, w, h] = this.oskRect(r, c);
        const label = r === 0 ? this.ideas[c] : r === 5 ? OSK_ACT[c] : OSK_L[(r - 1) * 8 + c];
        const on = this.osk.r === r && this.osk.c === c;
        g.save();
        if (on) g.translate(0, -3);
        FX.rr(g, x, y + 5, w, h, 14); g.fillStyle = INK; g.fill();
        FX.rr(g, x, y, w, h, 14); g.fillStyle = on ? '#ffc83d' : r === 5 && c === 3 ? '#7dd9a2' : '#fffaf0'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        FX.text(g, label, x + w / 2, y + h / 2 + 1, label.length === 1 ? 36 : r === 0 ? 23 : 26, INK, { body: label.length > 1, weight: 800, shadow: false });
        g.restore();
      }
      FX.text(g, 'Yön tuşları: Gez · A: Yaz · B: Sil', W / 2, 970, 20, MUTED, { body: true, weight: 700, shadow: false });
      g.restore();
    }
    // ---------- açılış sinematiği ----------
    drawOpening(g) {
      const t = this.phaseT, ct = t - 3.45, cut = ct >= 0;
      g.save();
      const zk = U.clamp((t - 1.6) / 1.8, 0, 1);
      const z = cut ? 1 + 0.06 * Math.max(0, 1 - ct * 1.4) : 1 + 0.06 * zk * zk * (3 - 2 * zk);
      g.translate(960, 640); g.scale(z, z); g.translate(-960, -640);
      const sky = g.createLinearGradient(0, 0, 0, 900);
      sky.addColorStop(0, '#8fc9f5'); sky.addColorStop(1, '#ffe4bd');
      g.fillStyle = sky; g.fillRect(-120, -120, W + 240, H + 240);
      for (let i = 0; i < 4; i++) cloud(g, ((i * 640 + t * 22) % 2500) - 260, 80 + (i % 2) * 50, 1 + (i % 2) * 0.35);
      g.fillStyle = '#d9c4a3'; g.fillRect(-120, 250, 380, 640); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(-120, 250, 380, 640);
      g.fillStyle = '#c3cfd9'; g.fillRect(1660, 290, 380, 600); g.strokeRect(1660, 290, 380, 600);
      for (const [wx, wy] of [[40, 320], [150, 320], [40, 470], [150, 470], [1720, 360], [1840, 360], [1720, 510], [1840, 510]]) { FX.rr(g, wx, wy, 70, 90, 6); fl(g, '#7aa7c9'); st(g, 3.5); }
      g.fillStyle = '#d6cfc2'; g.fillRect(-120, 880, W + 240, 400);
      g.lineWidth = 3; g.strokeStyle = 'rgba(27,30,46,0.18)';
      for (let x = -120; x < W + 120; x += 160) { g.beginPath(); g.moveTo(x, 880); g.lineTo(x - 60, 1080); g.stroke(); }
      g.beginPath(); g.moveTo(-120, 960); g.lineTo(W + 120, 960); g.stroke();
      // bina
      g.fillStyle = '#f1dfbf'; g.fillRect(260, 150, 1400, 730); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(260, 150, 1400, 730);
      g.fillStyle = '#c98f5c'; g.fillRect(236, 132, 1448, 32); g.strokeRect(236, 132, 1448, 32);
      g.fillStyle = '#7d6a5a'; g.fillRect(260, 842, 1400, 38); g.strokeRect(260, 842, 1400, 38);
      // tabela
      const lit = cut ? Math.min(1, ct * 2) : 0;
      FX.rr(g, 560, 186, 800, 146, 18); fl(g, '#2b2f3f'); st(g, 5);
      g.save(); g.globalAlpha = 0.45 + 0.55 * lit; FX.rr(g, 572, 198, 776, 122, 12); st(g, 4, '#ffc83d'); g.restore();
      for (let i = 0; i < 16; i++) {
        const bx = 590 + i * 49.3;
        const on = lit > 0 && (Math.floor(t * 6) + i) % 2 === 0;
        for (const by of [192, 326]) { E(g, bx, by, 6, 6); fl(g, lit ? (on ? '#fff3b0' : '#ffc83d') : '#6e778c'); st(g, 2); }
      }
      g.save();
      if (lit) { g.shadowColor = '#ffc83d'; g.shadowBlur = 26 * lit; }
      FX.text(g, fitText(g, this.name, 720, 64, 800), 960, 262, 64, lit ? '#ffe6a8' : '#b9b2a3', { shadow: false });
      g.restore();
      // tente
      for (let i = 0; i < 17; i++) {
        const x = 300 + i * 78;
        g.fillStyle = i % 2 ? '#fbf8f2' : '#e0453a';
        g.fillRect(x, 362, 78, 64);
        g.beginPath(); g.arc(x + 39, 426, 39, 0, Math.PI); g.fill();
        g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      }
      g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(300, 362, 1326, 64);
      // vitrinler
      for (const wx of [340, 1160]) {
        FX.rr(g, wx - 14, 486, 448, 330, 12); fl(g, '#8a5a35'); st(g, 4);
        g.fillStyle = '#ffd9a0'; g.fillRect(wx, 500, 420, 300);
        g.fillStyle = 'rgba(160,95,45,0.35)';
        for (const tx of [wx + 70, wx + 270]) { g.fillRect(tx, 700, 90, 14); g.fillRect(tx + 8, 714, 8, 60); g.fillRect(tx + 74, 714, 8, 60); }
        for (const lx of [wx + 115, wx + 315]) { g.fillRect(lx - 1, 500, 2, 60); g.beginPath(); g.arc(lx, 576, 20, Math.PI, 0); g.fillStyle = '#ffc83d'; g.fill(); g.fillStyle = 'rgba(160,95,45,0.35)'; }
        g.strokeStyle = '#8a5a35'; g.lineWidth = 10;
        g.beginPath(); g.moveTo(wx + 210, 500); g.lineTo(wx + 210, 800); g.moveTo(wx, 650); g.lineTo(wx + 420, 650); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(wx + 30, 620); g.lineTo(wx + 110, 520); g.moveTo(wx + 250, 790); g.lineTo(wx + 370, 660); g.stroke();
        g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(wx, 500, 420, 300);
        FX.rr(g, wx - 24, 812, 468, 22, 6); fl(g, '#a86e44'); st(g, 4);
      }
      // kapı
      g.fillStyle = '#5a3a22'; g.fillRect(806, 456, 308, 424); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(806, 456, 308, 424);
      for (const dx of [820, 962]) {
        FX.rr(g, dx, 470, 138, 410, 6); fl(g, '#9a5e34'); st(g, 4);
        FX.rr(g, dx + 20, 494, 98, 196, 8); fl(g, '#ffe9c4'); st(g, 3.5);
      }
      E(g, 944, 720, 7, 7); fl(g, '#ffc83d'); st(g, 2.5);
      E(g, 976, 720, 7, 7); fl(g, '#ffc83d'); st(g, 2.5);
      const flip = cut ? Math.cos(Math.min(1, ct * 2.4) * Math.PI) : 1;
      g.save(); g.translate(889, 600); g.scale(Math.abs(flip), 1);
      FX.rr(g, -50, -18, 100, 36, 8); fl(g, flip > 0 ? '#c0392b' : '#2fbf71'); st(g, 3);
      FX.text(g, flip > 0 ? 'Kapalı' : 'Açık', 0, 1, 20, '#ffffff', { body: true, weight: 800, shadow: false });
      g.restore();
      // saksılar
      for (const px of [770, 1150]) {
        g.beginPath(); g.moveTo(px - 32, 820); g.lineTo(px + 32, 820); g.lineTo(px + 24, 880); g.lineTo(px - 24, 880); g.closePath(); fl(g, '#c46b3c'); st(g, 3.5);
        for (const [bx, by, r] of [[-18, 796, 24], [16, 792, 26], [0, 770, 26]]) { E(g, px + bx, by, r, r); fl(g, '#4f9a5a'); st(g, 3); }
      }
      // kurdele direkleri ve kurdele
      for (const sx of [300, 1620]) {
        g.fillStyle = '#e0a82e'; g.fillRect(sx - 7, 650, 14, 240); g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(sx - 7, 650, 14, 240);
        E(g, sx, 892, 30, 9); fl(g, '#e0a82e'); st(g, 3);
        E(g, sx, 646, 13, 13); fl(g, '#ffc83d'); st(g, 3);
      }
      if (!cut) {
        ribbonBand(g, 300, 660, 1620, 660);
        bow(g, 960, 668, 1, 0);
      } else {
        const q = Math.min(1, ct * 2.2), ang = q * q * (3 - 2 * q) * 1.3;
        g.save(); g.translate(300, 660); g.rotate(ang); ribbonBand(g, 0, 0, 600, 0); g.restore();
        g.save(); g.translate(1620, 660); g.rotate(-ang); ribbonBand(g, 0, 0, -600, 0); g.restore();
        const by = Math.min(920, 668 + 700 * ct * ct);
        bow(g, 960 + Math.min(ct, 0.8) * 60, by, 1, Math.min(ct, 0.8) * 2.4);
      }
      // makas
      if (t > 1 && ct < 0.9) {
        const k2 = U.clamp((t - 1) / 1.5, 0, 1);
        const sy = cut ? 730 - ct * 420 : 1040 - 310 * U.ease.outCubic(k2);
        const open = cut ? 0.05 : t > 2.7 ? 0.35 + Math.abs(Math.sin(t * 9)) * 0.35 : 0.6;
        g.save(); g.globalAlpha = cut ? Math.max(0, 1 - ct * 1.4) : 1;
        scissors(g, 900, sy, 150, open);
        g.restore();
      }
      // kalabalık ve oyuncular
      const ppl = [];
      if (this.crowd) for (const c of this.crowd) ppl.push({ y: c.y, c });
      const n = this.players.length;
      this.players.forEach((o, i) => ppl.push({ y: 985, o, i, x: 960 + (i - (n - 1) / 2) * 240 }));
      ppl.sort((a2, b2) => a2.y - b2.y);
      for (const e of ppl) {
        if (e.c) {
          const op = C.opts(e.c.anim, { expr: cut ? 'happy' : 'idle', seed: e.c.seed, wave: cut && ct < 4 });
          const jump = cut ? Math.abs(Math.sin(ct * 7 + e.c.seed)) * 16 * Math.max(0, 1 - ct / 3) : 0;
          C.draw(g, e.c.x, e.c.y - jump, 124, e.c.look, op);
        } else {
          const o = e.o;
          const op = C.opts(o.anim, { expr: cut ? 'happy' : 'idle', seed: o.p.slot * 1.7, wave: cut && ct < 3 && e.i % 2 === 0, outfit: 'chef' });
          const jump = cut ? Math.abs(Math.sin(ct * 8 + e.i)) * 22 * Math.max(0, 1 - ct / 2.6) : 0;
          C.draw(g, e.x, e.y - jump, 168, o.p.look, op);
        }
      }
      g.restore();
      FX.draw(g);
      // sinema bantları ve yazılar
      const lb = 58 * Math.min(1, t * 2);
      g.fillStyle = '#000000';
      g.fillRect(0, 0, W, lb);
      g.fillRect(0, H - lb, W, lb);
      if (cut && ct < 3.2) {
        const s2 = U.ease.outBack(Math.min(1, ct * 3));
        g.save();
        g.globalAlpha = Math.min(1, (3.2 - ct) * 2);
        g.translate(W / 2, 560); g.scale(s2, s2);
        FX.text(g, 'Hayırlı Olsun!', 0, 0, 104, '#ffc83d', { stroke: INK, sw: 12, shadow: false });
        g.restore();
      }
      if (lb > 20) {
        const bt = !cut ? 'Açılış Töreni' : ct > 2 ? this.name + ' kapılarını açtı' : '';
        if (bt) FX.text(g, bt, 60, H - lb / 2, 24, '#f4ecdc', { align: 'left', body: true, weight: 800, shadow: false });
        if (t > 1) FX.text(g, 'A: Geç', W - 60, H - lb / 2, 22, 'rgba(244,236,220,0.6)', { align: 'right', body: true, weight: 800, shadow: false });
      }
      if (t < 0.9) { g.fillStyle = 'rgba(0,0,0,' + (1 - t / 0.9) + ')'; g.fillRect(0, 0, W, H); }
      if (t > 7.8) { g.fillStyle = 'rgba(0,0,0,' + Math.min(1, (t - 7.8) / 0.6) + ')'; g.fillRect(0, 0, W, H); }
    }
    destroy() { A.stopAmbient(); }
  }

  FG.Games.add({
    id: 'kitchen',
    name: 'Mutfak Kaosu',
    icon: '',
    color: '#ff8a3d',
    color2: '#7a2e12',
    tag: 'Ortak',
    desc: 'Kendi lokantanızı açın. Mutfakta doğrayın, pişirin, tabaklayın. Salonda müşteriyi karşılayın, siparişi alın, masaları temiz tutun. Kazandıkça dükkanı büyütün, robot çalışanlar alın.',
    rules: [
      'Aşçılar mutfakta çalışır: malzemeyi kasadan al, tahtada doğra, ocakta pişir, temiz tabağa diz, servis tezgahına bırak. Y basılı tutulunca Tarif Defteri açılır.',
      'Kasalardaki malzeme biter. Sipariş Bilgisayarından malzeme iste, tedarikçi arka kapıdan girip kasaları doldurur.',
      'Garsonlar salonda çalışır: müşteriyi boş masaya götür, siparişi al, yemeği ve içeceği taşı, hesabı topla. Yer yoksa Y ile sıraya geri gönder.',
      'Boşalan masayı temizlik setiyle sil: önce A ile sprey sık, sonra B basılı tutup sil. Spreysiz silmek yapış yapış bırakır, kirli bez kokar. Bezi dolapta durula.',
      'Gün sonunda kazandığın parayla dükkanı geliştir: daha iyi aletler, büyük depo, bulaşık robotu, temizlik robotu, robot garson.',
      'Hikaye modunda dükkanın adı, kasası ve aldıkların kaydedilir. Kaldığın günden devam edersin.',
    ],
    lengths: { story: 'Gün gün ilerler, kaydedilir', short: '2 gün · 6 dk', normal: '4 gün · 13 dk', long: '7 gün · 26 dk' },
    lenNames: { story: 'Hikaye' },
    lenDefault: 'story',
    lenLabel: 'Oyun',
    controls: [['move', 'Yürü'], ['a', 'Al / Bırak / Servis'], ['b', 'Basılı Tut: Doğra, Yıka, Sil'], ['x', 'Basılı Tut: Koş'], ['y', 'Basılı Tut: Tarif Defteri']],
    modes: { ffa: 'Lokanta ortak, sıralama kişisel katkıya göre', team: 'Lokanta ortak, takımlar katkı puanıyla yarışır' },
    minPlayers: 1,
    music: 'kitchen',
    create: (ctx) => new Kitchen(ctx),
  });
})();
