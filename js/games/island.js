/* Hazine Adası: bölünmüş ekranda ortak macera. Ada, maden katları, Ballıca Mağarası, batık gemi */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, C = FG.Char;
  const Wd = FG.IslandWorld, TS = Wd.TS, T = Wd.T;

  const DAY = 360;
  const LEN = {
    short: { days: 2, depth: 5, pieces: ['forest', 'mine'] },
    normal: { days: 4, depth: 8, pieces: ['forest', 'mine', 'cave', 'sea'] },
    long: { days: 6, depth: 12, pieces: ['forest', 'mine', 'cave', 'sea'] },
  };
  const LOOT = {
    stone: { n: 'Taş', v: 1, art: 'rock' },
    copper: { n: 'Bakır', v: 6, art: 'ore', c: '#e08a3c' },
    iron: { n: 'Demir', v: 12, art: 'ore', c: '#c9d6e8' },
    gold: { n: 'Altın Cevheri', v: 25, art: 'ore', c: '#ffd23d' },
    amethyst: { n: 'Ametist', v: 30, art: 'gem', c: '#b56cff' },
    emerald: { n: 'Zümrüt', v: 55, art: 'gem', c: '#3ddc84' },
    ruby: { n: 'Yakut', v: 70, art: 'gem', c: '#ff4d6d' },
    diamond: { n: 'Elmas', v: 120, art: 'gem', c: '#bff6ff' },
    crystal: { n: 'Kristal', v: 35, art: 'crystal', c: '#5ee6ff' },
    mushroom: { n: 'Mantar', v: 8, art: 'mushroom' },
    berry: { n: 'Böğürtlen', v: 4, art: 'cherry' },
    apple: { n: 'Elma', v: 6, art: 'apple' },
    shell: { n: 'Deniz Kabuğu', v: 6, art: 'shell' },
    pearl: { n: 'İnci', v: 60, art: 'pearl' },
    fish: { n: 'Hamsi', v: 10, art: 'fish', c: '#9fb7c9' },
    fish2: { n: 'Levrek', v: 22, art: 'fish', c: '#7f9fb8' },
    fish3: { n: 'Çipura', v: 30, art: 'fish', c: '#e0c06a' },
    fish4: { n: 'Kalkan', v: 60, art: 'fish', c: '#a8865a' },
    carrot: { n: 'Havuç', v: 30, art: 'carrot' },
    oldcoin: { n: 'Eski Sikke', v: 40, art: 'coin' },
  };
  const USE = {
    trail: { n: 'İz İksiri', art: 'potion', c: '#ff7ad9', price: 25, d: 'Bir dakika boyunca arkanda parlayan ayak izi kalır' },
    light: { n: 'Işık İksiri', art: 'potion', c: '#ffd23d', price: 30, d: 'Bir dakika boyunca etrafın aydınlanır' },
    heal: { n: 'Can İksiri', art: 'potion', c: '#ff4d6d', price: 30, d: 'Canın tamamen dolar' },
    torch: { n: 'Meşale', art: 'torch', price: 8, d: 'Yere dikilir, orayı herkes için aydınlatır' },
    flare: { n: 'İşaret Fişeği', art: 'star', price: 20, d: 'Herkes 45 saniye boyunca nerede olduğunu görür' },
    home: { n: 'Dönüş Tüyü', art: 'leaf', price: 40, d: 'Seni anında köy meydanına götürür' },
    seed: { n: 'Havuç Tohumu', art: 'carrot', price: 6, d: 'Bostana ekilir, iki dakikada büyür' },
  };
  const TOOL = {
    pick: [null, 'Eski Kazma', 'Demir Kazma', 'Elmas Uçlu Kazma'],
    tank: [null, 'Küçük Tüp', 'Büyük Oksijen Tüpü', 'Dalgıç Takımı'],
    lamp: [null, 'Cep Feneri', 'Gaz Lambası', 'Madenci Feneri'],
    boots: ['Eski Ayakkabı', 'Hafif Çizme'],
    sword: [null, 'Tahta Kılıç', 'Çelik Kılıç'],
  };
  const SHOP = [
    { k: 'pick', lv: 2, price: 120, d: 'Demir ve altın damarlarını kırar' },
    { k: 'pick', lv: 3, price: 280, d: 'Her kaya iki kat hızlı kırılır' },
    { k: 'tank', lv: 2, price: 100, d: 'Dalış süren 70 saniyeye çıkar' },
    { k: 'tank', lv: 3, price: 240, d: 'Dalış süren 120 saniyeye çıkar' },
    { k: 'lamp', lv: 2, price: 80, d: 'Karanlıkta daha geniş görürsün' },
    { k: 'lamp', lv: 3, price: 200, d: 'Karanlıkta çok daha geniş görürsün' },
    { k: 'boots', lv: 1, price: 110, d: 'Yüzde 18 daha hızlı yürürsün' },
    { k: 'sword', lv: 2, price: 140, d: 'Vuruşların iki kat güçlü olur' },
    { k: 'item', id: 'trail', qty: 1 }, { k: 'item', id: 'light', qty: 1 }, { k: 'item', id: 'heal', qty: 1 },
    { k: 'item', id: 'torch', qty: 3 }, { k: 'item', id: 'flare', qty: 1 }, { k: 'item', id: 'home', qty: 1 }, { k: 'item', id: 'seed', qty: 4 },
  ];
  const PIECE = {
    forest: { n: 'Orman Parçası', art: 'leaf', where: 'Yaşlı Çınar' },
    mine: { n: 'Maden Parçası', art: 'pickaxe', where: 'Madenin dibi' },
    cave: { n: 'Mağara Parçası', art: 'crystal', where: 'Ballıca Mağarası' },
    sea: { n: 'Deniz Parçası', art: 'anchor', where: 'Batık gemi' },
  };
  const NEED = { stone: 1, copper: 1, iron: 2, gold: 2, gem: 1 };
  const ORE_DROP = { stone: 'stone', copper: 'copper', iron: 'iron', gold: 'gold' };

  const LETTERS = {
    day2: { from: 'Nuri Usta', title: 'Dükkândan Haber', body: 'Dükkâna Gaz Lambası geldi. Mağaraya ışıksız girmeyin, içerisi zifiri karanlık. Meşale de alın: yere diktiğiniz yerde yanmaya devam ediyor, arkanızdan gelen yolu görüyor.' },
    day3: { from: 'Balıkçı Hasan', title: 'İskeleden', body: 'Batık geminin ambarı derinde, bir nefeste gidilmez. Biriniz iskeledeki pompanın başına geçsin. O A\'yı basılı tuttukça aşağıdakilerin havası dolar.' },
    day4: { from: 'Melek', title: 'Fenerden', body: 'Mağarada yolunu kaybeden çok oldu. İz İksiri içen kişi arkasında parlayan ayak izleri bırakır, öbürleri o izi takip eder. Bayılan olursa yanına gidip A\'yı basılı tutun, kendine gelir.' },
    day5: { from: 'Nuri Usta', title: 'Madenciler İçin', body: 'Madenin derinlerinde demir var. Demir Kazma\'yı almadan aşağı inmeyin, eliniz boş dönersiniz. Asansör beşinci katta da duruyor.' },
    day6: { from: 'Melek', title: 'Son Gün', body: 'Bugün son gün. Sandığı bulduysanız tek başınıza taşımaya uğraşmayın, iki kişi tutunca çok daha hızlı gidiyor.' },
    cave1: { from: 'Kâşif Ayla, 1987', title: 'Mağara Defterinden', body: 'Kapalı odanın önündeki demir parmaklık iki taş plakaya bağlı. Biri yarasaların salonunda, öbürü kristallerin parladığı yerde. İkisine aynı anda basılınca parmaklık iniyor. Yalnızdım, kristal salonundaki iri taşı plakanın üstüne ittim, işe yaradı.' },
    mine5: { from: 'Kaptan Rıza', title: 'Madencilere Not', body: 'Yaşlı Çınar\'ın kuzeyinde üç taş dikili durur. Ortalarındaki toprağı kazan aradığını bulur. Öbür kazı izleri boşuna, onları ben yanıltmak için açtım.' },
    ship: { from: 'Kaptan Rıza', title: 'Seyir Defteri, Son Sayfa', body: 'Parçaları birleştiren, haritadaki çarpı işaretini görür. Sandık ağırdır, iki kişi taşısın. Yolda bayılan olursa bırakmayın, sandık kaçmaz.' },
    secret: { from: 'Kaptan Rıza', title: 'Duvara Kazınmış', body: 'Buraya kadar geldiysen yarı yoldasın. Acele eden hazineyi bulur ama taşıyamaz.' },
  };

  const NPCS = [
    { id: 'nuri', name: 'Nuri Usta', look: { sp: 'bear', hat: 'cap', color: '#b07a45' }, role: 'shop',
      intro: ['Hoş geldiniz! Ben Nuri. Bu dükkân babamdan kaldı, kırk yıldır buradayım.', 'Kaya, mantar, balık, ne bulursanız getirin, alırım. Karşılığında kazma, fener, oksijen tüpü, ne lazımsa bende.'],
      idle: ['Kazman körelmişse bir bakayım.', 'Mantar getirene iyi fiyat veririm.', 'Gece ormana yalnız girmeyin.', 'Fenerdeki Melek\'le konuştunuz mu?', 'Yeni gelen kılıçlara bir bakın.'] },
    { id: 'melek', name: 'Melek', look: { sp: 'cat', hat: 'glasses', color: '#c86b9a' }, role: 'hint',
      intro: ['Demek mektubumu aldınız. Ben Melek, fenerin bekçisiyim. Kaptan Rıza benim dedemdi.'],
      idle: ['Fener her gece yanar. Kaybolursanız ona bakın.', 'Dedem bu adayı avucunun içi gibi bilirdi.', 'Takıldığınız yerde bana uğrayın.'] },
    { id: 'hasan', name: 'Balıkçı Hasan', look: { sp: 'penguin', hat: 'beanie', color: '#3a6ea5' }, role: 'fish',
      intro: ['Hasan derler bana. Kırk yıldır bu iskeledeyim.', 'Batık gemi şu iskelenin önünde. Aşağı dalarsan havana dikkat et.', 'Biriniz pompanın başında dursun. A\'yı basılı tuttukça dalgıçların havası dolar.'],
      idle: ['Balık bugün iskelenin ucunda.', 'Dalarken nefesini iyi ayarla.', 'Pompasız batığa inmek delilik.', 'Akşamüstü balık daha çok vurur.', 'Tuttuğun balığı bana getir, Nuri\'den iyi veririm.'] },
  ];
  // İlan tahtasındaki günlük siparişler: [eşya, en az, en çok]
  const ORDER_POOL = {
    nuri: [['mushroom', 4, 6], ['copper', 3, 5], ['iron', 2, 3], ['apple', 3, 5], ['stone', 8, 12], ['gold', 1, 2]],
    hasan: [['fish', 2, 4], ['fish2', 1, 2], ['fish3', 1, 2], ['shell', 4, 6], ['pearl', 1, 1]],
    melek: [['crystal', 2, 3], ['amethyst', 1, 2], ['berry', 5, 8], ['carrot', 2, 3], ['oldcoin', 1, 1], ['emerald', 1, 1]],
  };
  const ORDER_GIFT = { melek: ['trail', 'light', 'heal'], hasan: ['flare'], nuri: ['torch'] };
  // Melek'in kısa hatırlatmaları (aynı ipucunu ikinci kez dinletmemek için)
  const HINT_SHORT = {
    forest: 'Yaşlı Çınar\'ın yerini madendeki eski not söylüyor.',
    mine: 'Madende her katta bir kayanın altında merdiven var.',
    cave: 'Mağaradaki iki plakaya aynı anda basın.',
    sea: 'Batıkta ambar en arkada. Havanıza dikkat edin.',
    done: 'Harita tamam. Y\'yi basılı tutup çarpıya bakın.',
    chest: 'Sandığı köy meydanındaki ateşe götürün.',
  };

  // 8 yönlü bakış (çizim için)
  const dirOf = (x, y) => C.OCT[((Math.round(Math.atan2(y, x) / (Math.PI / 4)) % 8) + 8) % 8];
  const tc = (x) => (x + 0.5) * TS;

  class Island {
    constructor(ctx) {
      this.ctx = ctx;
      this.team = ctx.mode === 'team';
      this.L = LEN[ctx.len] || LEN.normal;
      this.need = this.L.pieces;
      this.seed = (Math.random() * 1e9) | 0;
      this.rnd = U.rng(this.seed);
      this.t = 0;
      this.gt = 0;
      this.dayT = 0;
      this.day = 1;
      this.total = this.L.days * DAY;
      this.done = false;
      this.ending = 0;
      this.nightK = 0;
      this.maps = { island: Wd.genIsland(this.seed), cave: Wd.genCave(this.seed), sea: Wd.genSea(this.seed) };
      this.mines = {};
      this.deepest = 1;
      this.depth = this.L.depth;
      this.keys = this.team ? ctx.teams.map((t) => t.id) : ['all'];
      this.prog = {};
      for (const k of this.keys) this.prog[k] = { forest: false, mine: false, cave: false, sea: false, found: 0, chest: null, dug: false };
      this.mail = ['intro'];
      this.mailRead = { intro: new Set() };
      this.journal = [];
      this.setupIsland();
      this.setupCave();
      this.setupSea();
      this.npcs = this.makeNpcs();
      this.orders = [];
      this.fillOrders();
      const isl = this.maps.island;
      const n = ctx.players.length;
      this.ps = ctx.players.map((p, i) => {
        const a = (i / Math.max(1, n)) * Math.PI * 2 + 0.8;
        const o = {
          p, i, map: isl, x: tc(isl.spots.camp[0]) + Math.cos(a) * 92, y: tc(isl.spots.camp[1]) + Math.sin(a) * 60 + 10, vx: 0, vy: 0, fx: 0, fy: 1,
          anim: { dir: 'down' }, hp: 5, maxHp: 5, gold: 30, score: 0, inv: {}, bag: [{ id: 'torch', n: 2 }, { id: 'trail', n: 1 }, { id: 'heal', n: 1 }], sel: 0,
          tools: { pick: 1, tank: 1, lamp: 1, boots: 0, sword: 1 }, o2: 40, trailT: 0, lightT: 0, flareT: 0, inv_t: 0, down: 0, ko: 0, act: null, hold: null, fishing: null,
          ui: { kind: 'letter', id: 'intro' }, toasts: [], banner: null, fade: null, zone: 'Köy Meydanı', zoneT: 0, navT: 0, navHeld: 0, yT: 0, bigMap: false, lastPrint: null, carry: null,
          kills: 0, finds: 0, pushT: 0, regenT: 0, swimT: 0, shake: 0, tgt: null, hurtT: 0, pumping: false, drownT: 0, step: 1, met: {},
        };
        o.camX = o.x;
        o.camY = o.y;
        return o;
      });
      this.views = FX.views(n === 3 ? 4 : n);
      this.ps.forEach((o, i) => { o.view = this.views[i]; });
      this.spareView = n === 3 ? this.views[3] : null;
      this.zoom = n === 1 ? 1.45 : n === 2 ? 1.08 : 1;
      this.ps.forEach((o) => this.camera(o, 0, true));
      this.bakeQ = [isl, this.maps.cave, this.maps.sea];
      this.baked = false;
      this.lastWarn = 1e9;
      if (FG.IslandDraw) FG.IslandDraw.init(this);
    }

    // ---------- kurulum ----------
    reach(m, sx, sy) {
      const r = new Uint8Array(m.w * m.h), q = [sy * m.w + sx];
      r[q[0]] = 1;
      while (q.length) {
        const i = q.pop(), x = i % m.w, y = (i / m.w) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= m.w || yy >= m.h) continue;
          const j = yy * m.w + xx;
          if (r[j] || m.block[j]) continue;
          r[j] = 1;
          q.push(j);
        }
      }
      return r;
    }
    cell(m, pred, tries) {
      const rnd = this.rnd;
      for (let k = 0; k < (tries || 800); k++) {
        const x = 1 + Math.floor(rnd() * (m.w - 2)), y = 1 + Math.floor(rnd() * (m.h - 2)), i = y * m.w + x;
        if (m.block[i] || (m.reach && !m.reach[i])) continue;
        if (pred && !pred(x, y, m.t[i])) continue;
        return [x, y];
      }
      return null;
    }
    nearFree(m, tx, ty) {
      for (let r = 0; r < 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = tx + dx, y = ty + dy;
        if (x < 1 || y < 1 || x >= m.w - 1 || y >= m.h - 1) continue;
        const i = y * m.w + x;
        if (!m.block[i] && (!m.reach || m.reach[i]) && m.t[i] !== T.WATER) return [x, y];
      }
      return [tx, ty];
    }
    item(m, k, x, y, n, o) {
      const it = Object.assign({ k, x, y, n: n || 1, z: 0, vz: 0, vx: 0, vy: 0, t: 0, ph: Math.random() * 6, lock: 0 }, o || {});
      m.items.push(it);
      return it;
    }
    pop(m, k, x, y, n) {
      const a = Math.random() * Math.PI * 2, s = U.rand(60, 140);
      return this.item(m, k, x, y, n, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: U.rand(220, 320), z: 4, lock: 0.45 });
    }
    setupIsland() {
      const m = this.maps.island;
      // kapı karoları yürünebilir
      for (const s of [m.spots.mine, m.spots.cave]) { m.t[s[1] * m.w + s[0]] = T.DOOR; m.block[s[1] * m.w + s[0]] = 0; }
      m.reach = this.reach(m, m.spots.camp[0], m.spots.camp[1] + 1);
      m.crops = new Map();
      m.torches = [];
      const isF = (x, y, t) => t === T.FOREST || (t === T.GRASS && x < 28 && y > 18 && y < 50);
      m.digs = [{ tx: m.spots.dig[0], ty: m.spots.dig[1], real: 'forest', dug: new Set() }];
      for (let k = 0; k < 6; k++) {
        const c = this.cell(m, (x, y, t) => isF(x, y, t) && m.digs.every((d) => Math.hypot(d.tx - x, d.ty - y) > 5));
        if (c) m.digs.push({ tx: c[0], ty: c[1], real: null, dug: new Set() });
      }
      for (let k = 0; k < 16; k++) { const c = this.cell(m, (x, y, t) => t === T.FOREST); if (c) this.item(m, 'mushroom', tc(c[0]), tc(c[1]), 1); }
      for (let k = 0; k < 12; k++) { const c = this.cell(m, (x, y, t) => t === T.SAND && m.hgt[y * m.w + x] === 2); if (c) this.item(m, 'shell', tc(c[0]), tc(c[1]), 1); }
      for (let k = 0; k < 5; k++) this.spawnMob(m, 'crab');
      const cands = [[30, 8], [59, 48], [15, 46], [22, 41], [52, 21]];
      const pick = cands[Math.floor(this.rnd() * cands.length)];
      m.xSpot = this.nearFree(m, pick[0], pick[1]);
      m.rope = { x: tc(m.spots.pier[0]), y: tc(m.spots.pier[1]) };
      m.pump = m.props.find((p) => p.k === 'pump');
      m.mailbox = m.props.find((p) => p.k === 'mailbox');
      m.board = m.props.find((p) => p.k === 'board');
    }
    // ---------- günlük siparişler ----------
    fillOrders() {
      this.orders = this.orders.filter((q) => !q.done);
      const used = new Set(this.orders.map((q) => q.item));
      const who = ['nuri', 'hasan', 'melek'];
      let guard = 0;
      while (this.orders.length < 3 && guard++ < 40) {
        const w = who[(this.orders.length + this.day) % 3];
        const [item, a, b] = U.pick(ORDER_POOL[w]);
        if (used.has(item)) continue;
        used.add(item);
        const n = U.randi(a, b);
        const reward = Math.round((LOOT[item].v * n * 1.7 + 25) / 5) * 5;
        const gift = Math.random() < 0.5 ? U.pick(ORDER_GIFT[w]) : null;
        this.orders.push({ who: w, name: NPCS.find((x) => x.id === w).name, item, n, reward, gift, done: false });
      }
    }
    canDeliver(o) { return this.orders.some((q) => !q.done && (o.inv[q.item] || 0) >= q.n); }
    deliverOrders(o) {
      let any = false;
      for (const q of this.orders) {
        if (q.done || (o.inv[q.item] || 0) < q.n) continue;
        o.inv[q.item] -= q.n;
        if (o.inv[q.item] <= 0) delete o.inv[q.item];
        q.done = true; q.by = o.p.name;
        o.gold += q.reward; o.score += q.reward;
        if (q.gift) this.give(o, q.gift, 1);
        this.toast(o, q.name + ' memnun · +' + q.reward + ' altın' + (q.gift ? ' · ' + USE[q.gift].n : ''), '#ffc83d', 'coin');
        for (const p2 of this.ps) if (p2 !== o) this.toast(p2, o.p.name + ' bir siparişi teslim etti', o.p.color, 'letter');
        any = true;
      }
      if (any) this.snd(o, 'cash');
      return any;
    }
    // ---------- hedef: oyuncunun sıradaki işi ve yönü ----------
    goalOf(o) {
      const k = this.key(o), pr = this.prog[k], m = o.map, isl = this.maps.island, sp = isl.spots;
      const at = (map, x, y, t) => ({ map, x, y, t });
      let gl = null;
      if (pr.chest && !pr.chest.done) gl = at(isl, tc(sp.camp[0]), tc(sp.camp[1]), 'Sandığı köy meydanına taşıyın');
      else if (this.complete(k) && !pr.dug) gl = at(isl, tc(isl.xSpot[0]), tc(isl.xSpot[1]), 'Haritadaki çarpıyı kazın');
      else if (!o.met.melek) { const n = this.npcs[1]; gl = at(isl, n.x, n.y, 'Fenerdeki Melek\'le konuşun'); }
      else {
        const miss = this.need.filter((pc) => !pr[pc]);
        if (!miss.length) return null;
        const pc = miss.includes(m.kind) ? m.kind : miss[0];
        if (pc === 'mine') {
          if (m.kind === 'mine') {
            const boss = m.mobs.find((e) => e.k === 'boss');
            if (m.floor >= this.depth) gl = boss ? at(m, boss.x, boss.y, 'Kral Balçık\'ı yenin') : at(m, m.chest.x, m.chest.y, 'Sandığı açın');
            else gl = m.down ? at(m, m.down.x, m.down.y, 'Aşağı inin · Kat ' + m.floor + '/' + this.depth) : at(m, null, null, 'Kayaları kırın, merdiveni bulun · Kat ' + m.floor + '/' + this.depth);
          } else gl = at(isl, tc(sp.mine[0]), tc(sp.mine[1]), 'Madene inin · dağın eteği');
        } else if (pc === 'cave') {
          const cv = this.maps.cave;
          if (m === cv) {
            if (cv.gate && cv.gate.open > 0) { const c = cv.spots.chestSecret; gl = at(cv, tc(c[0]), tc(c[1]), 'Gizli odadaki sandığı açın'); }
            else { const pl = [cv.plateA, cv.plateB].filter((q) => !q.on).sort((a, b) => Math.hypot(tc(a.tx) - o.x, tc(a.ty) - o.y) - Math.hypot(tc(b.tx) - o.x, tc(b.ty) - o.y))[0] || cv.plateA; gl = at(cv, tc(pl.tx), tc(pl.ty), 'İki plakaya aynı anda basın'); }
          } else gl = at(isl, tc(sp.cave[0]), tc(sp.cave[1]), 'Ballıca Mağarası · doğu tepesi');
        } else if (pc === 'sea') {
          const se = this.maps.sea;
          if (m === se) { const ch = se.props.find((q) => q.k === 'chest' && q.piece === 'sea'); gl = at(se, ch.x, ch.y, 'Batık geminin ambarını bulun'); }
          else gl = at(isl, isl.rope.x, isl.rope.y, 'İskelenin ucundan dalın');
        } else if (pc === 'forest') {
          if (this.journal.includes('mine5')) gl = at(isl, tc(sp.dig[0]), tc(sp.dig[1]), 'Üç dikili taşın ortasını kazın');
          else gl = at(isl, tc(sp.oldtree[0]), tc(sp.oldtree[1]), 'Yaşlı Çınar · doğru kazı yerini arayın');
        }
      }
      if (!gl) return null;
      // hedef başka bölgedeyse önce bu bölgenin çıkışı gösterilir
      if (gl.map !== m) {
        if (m.kind === 'mine') return { x: tc(m.spots.up[0]), y: tc(m.spots.up[1]), t: gl.t, sub: 'Yukarı çıkın' };
        if (m.kind === 'cave') return { x: m.exit.x, y: m.exit.y, t: gl.t, sub: 'Mağaradan çıkın' };
        if (m.kind === 'sea') return { x: m.rope.x, y: m.rope.y, t: gl.t, sub: 'Yüzeye çıkın' };
      }
      return { x: gl.x, y: gl.y, t: gl.t };
    }
    setupCave() {
      const m = this.maps.cave;
      m.reach = this.reach(m, m.spots.ent[0], m.spots.ent[1]);
      m.torches = [];
      m.exit = { x: tc(m.spots.ent[0]), y: tc(m.spots.ent[1]) + TS * 1.4 };
      const sc = m.spots.chestSecret;
      Wd.addProp(m, 'chest', sc[0], sc[1], { piece: 'cave', opened: new Set(), letter: 'secret' });
      const lk = m.spots.lake;
      const c = this.cell(m, (x, y) => { const d = Math.hypot(x - lk[0], y - lk[1]); return d < 9 && d > 5; });
      if (c) Wd.addProp(m, 'chest', c[0], c[1], { loot: [['amethyst', 1], ['coin', 25], ['crystal', 1]], opened: new Set() });
      const lc = this.cell(m, (x, y) => Math.hypot(x - m.spots.hall[0], y - m.spots.hall[1]) < 5);
      if (lc) this.item(m, 'letter', tc(lc[0]), tc(lc[1]), 1, { id: 'cave1' });
      for (let k = 0; k < 7; k++) this.spawnMob(m, 'bat');
      for (let k = 0; k < 3; k++) this.spawnMob(m, 'slime');
      for (let k = 0; k < 6; k++) { const q = this.cell(m); if (q) this.item(m, 'coin', tc(q[0]), tc(q[1]), U.randi(3, 8)); }
    }
    setupSea() {
      const m = this.maps.sea;
      m.reach = this.reach(m, m.spots.rope[0], m.spots.rope[1] + 1);
      m.torches = [];
      m.rope = { x: tc(m.spots.rope[0]), y: tc(m.spots.rope[1]) };
      const ch = m.spots.chest;
      const at = m.block[ch[1] * m.w + ch[0]] ? this.nearFree(m, ch[0], ch[1]) : ch;
      Wd.addProp(m, 'chest', at[0], at[1], { piece: 'sea', opened: new Set() });
      const lc = this.cell(m, (x, y, t) => t === T.HULL && x < 42);
      if (lc) this.item(m, 'letter', tc(lc[0]), tc(lc[1]), 1, { id: 'ship' });
      for (let k = 0; k < 8; k++) this.spawnMob(m, 'jelly');
      m.schools = [];
      for (let k = 0; k < 6; k++) {
        const q = this.cell(m);
        if (q) m.schools.push({ x: tc(q[0]), y: tc(q[1]), a: Math.random() * 6, n: U.randi(5, 9), c: U.pick(['#ffb347', '#7fd6ff', '#ff7aa2', '#c8f56a']) });
      }
      for (let k = 0; k < 8; k++) { const q = this.cell(m); if (q) this.item(m, 'shell', tc(q[0]), tc(q[1]), 1); }
    }
    getMine(f) {
      if (this.mines[f]) return this.mines[f];
      const m = Wd.genMine(this.seed, f, this.depth);
      m.reach = this.reach(m, m.spots.up[0], m.spots.up[1]);
      m.torches = [];
      if (f === this.depth) {
        const ch = this.nearFree(m, m.spots.chest[0], m.spots.chest[1]);
        m.chest = Wd.addProp(m, 'chest', ch[0], ch[1], { piece: 'mine', opened: new Set(), locked: true });
        const hp = 18 + this.ps.length * 8 + this.depth;
        m.mobs.push({ k: 'boss', x: tc(m.w / 2), y: tc(m.h / 2) + 30, vx: 0, vy: 0, hp, max: hp, t: 0, hop: 2, z: 0, vz: 0, r: 46, hurt: 0, spawnT: 6, dir: 1 });
        m.name = 'Maden · Kat ' + f;
      } else {
        const nS = 2 + Math.floor(f / 2), nB = f >= 3 ? 1 + Math.floor(f / 3) : 0;
        for (let k = 0; k < nS; k++) this.spawnMob(m, 'slime');
        for (let k = 0; k < nB; k++) this.spawnMob(m, 'bat');
        if (f === 5 || (f === this.depth - 1 && f !== 5)) {
          const c = m.spots.far, at = this.nearFree(m, c[0], c[1]);
          Wd.addProp(m, 'chest', at[0], at[1], { loot: [['coin', 30 + f * 4], ['emerald', 1]], opened: new Set(), letter: f === 5 ? 'mine5' : null });
        }
      }
      this.mines[f] = m;
      this.bakeQ.push(m);
      return m;
    }
    makeNpcs() {
      const isl = this.maps.island, sp = isl.spots;
      const stall = isl.props.find((p) => p.k === 'stall');
      const nx = stall ? stall.x - 104 : tc(sp.shop[0]), ny = stall ? stall.y + 18 : tc(sp.shop[1]);
      return [
        Object.assign({}, NPCS[0], { map: isl, x: nx, y: ny, dir: 'down', t: 0 }),
        Object.assign({}, NPCS[1], { map: isl, x: tc(sp.light[0]) + 72, y: tc(sp.light[1]) + 14, dir: 'down', t: 1.3 }),
        Object.assign({}, NPCS[2], { map: isl, x: tc(sp.pierRoot[0] - 1), y: tc(sp.pierRoot[1] + 2), dir: 'right', t: 2.1 }),
      ];
    }
    spawnMob(m, k, near) {
      let c = null;
      if (near) {
        for (let tries = 0; tries < 40 && !c; tries++) {
          const a = Math.random() * Math.PI * 2, d = U.rand(380, 620);
          const tx = Math.floor((near.x + Math.cos(a) * d) / TS), ty = Math.floor((near.y + Math.sin(a) * d) / TS);
          if (tx < 1 || ty < 1 || tx >= m.w - 1 || ty >= m.h - 1) continue;
          const i = ty * m.w + tx;
          if (m.block[i] || (m.reach && !m.reach[i])) continue;
          if (m.t[i] !== T.GRASS && m.t[i] !== T.FOREST) continue;
          c = [tx, ty];
        }
      } else if (k === 'crab') c = this.cell(m, (x, y, t) => t === T.SAND);
      else {
        const s = m.spots.up || m.spots.ent || m.spots.rope || [0, 0];
        c = this.cell(m, (x, y) => Math.hypot(x - s[0], y - s[1]) > 7);
      }
      if (!c) return null;
      const deep = m.floor || 1;
      const hp = { slime: 3 + Math.floor(deep / 4), bat: 2, crab: 3, jelly: 2 }[k] || 3;
      const e = { k, x: tc(c[0]), y: tc(c[1]), vx: 0, vy: 0, hp, max: hp, t: Math.random() * 3, hop: Math.random() * 1.5, z: 0, vz: 0, r: k === 'bat' ? 16 : 20, hurt: 0, dir: Math.random() < 0.5 ? -1 : 1, night: !!near, retreat: 0 };
      if (k === 'slime') e.col = m.kind === 'island' ? '#6cd46a' : deep >= 9 ? '#c06bff' : deep >= 5 ? '#4fb6ff' : m.kind === 'cave' ? '#ff9f43' : '#6cd46a';
      m.mobs.push(e);
      return e;
    }

    // ---------- yardımcılar ----------
    key(o) { return this.team ? o.p.team : 'all'; }
    teamOf(k) { return this.ctx.teams.find((t) => t.id === k); }
    toast(o, text, color, art) {
      o.toasts.unshift({ text, color: color || '#f4ecdc', art, t: 3.2 });
      if (o.toasts.length > 4) o.toasts.length = 4;
    }
    announce(text, sub, color) {
      for (const o of this.ps) o.banner = { text, sub, color: color || '#ffc83d', t: 3.8 };
    }
    snd(o, name, opt) {
      const v = o && o.view;
      const pan = v && this.ps.length > 1 ? ((v.x + v.w / 2) / FG.W - 0.5) * 1.1 : 0;
      A.play(name, Object.assign({ pan }, opt || {}));
    }
    hours() { return 6 + (this.dayT / DAY) * 20; }
    night() {
      const h = this.hours();
      if (h < 7) return U.clamp((7 - h) * 0.5, 0, 0.35);
      return U.clamp((h - 18) / 2.6, 0, 1);
    }
    lightR(o) { return [0, 200, 280, 370][o.tools.lamp] + (o.lightT > 0 ? 220 : 0); }
    blockedAt(m, x, y, hw, hh) {
      const x0 = Math.floor((x - hw) / TS), x1 = Math.floor((x + hw) / TS), y0 = Math.floor((y - hh) / TS), y1 = Math.floor((y + 4) / TS);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (Wd.blocked(m, tx, ty)) return [tx, ty];
      return null;
    }
    tileUnder(o) { return Wd.get(o.map, Math.floor(o.x / TS), Math.floor((o.y - 4) / TS)); }
    addLoot(o, k, n) {
      if (k === 'coin') { o.gold += n; o.score += n; this.snd(o, 'coin', { p: 1 + Math.random() * 0.2 }); this.toast(o, '+' + n + ' altın', '#ffc83d', 'coin'); return; }
      if (USE[k]) { this.give(o, k, n); this.snd(o, 'pickup'); this.toast(o, '+' + n + ' ' + USE[k].n, '#f4ecdc', k); return; }
      const L = LOOT[k];
      if (!L) return;
      o.inv[k] = (o.inv[k] || 0) + n;
      this.snd(o, k === 'pearl' || L.art === 'gem' || L.art === 'crystal' ? 'gem' : 'pickup', { p: 0.9 + Math.random() * 0.3 });
      this.toast(o, '+' + n + ' ' + L.n, '#f4ecdc', k);
    }
    give(o, id, n) {
      const s = o.bag.find((b) => b.id === id);
      if (s) s.n += n;
      else o.bag.push({ id, n });
    }
    invValue(o, onlyFish) {
      let s = 0;
      for (const k in o.inv) {
        if (onlyFish && !k.startsWith('fish')) continue;
        s += (LOOT[k] ? LOOT[k].v : 0) * o.inv[k];
      }
      return s;
    }
    invCount(o) { let n = 0; for (const k in o.inv) n += o.inv[k]; return n; }
    bagHas(o, id) { const s = o.bag.find((b) => b.id === id); return !!(s && s.n > 0); }
    complete(k) { const pr = this.prog[k]; return this.need.every((n) => pr[n]); }
    maxO2(o) { return [0, 40, 70, 120][o.tools.tank]; }

    // ---------- seyahat ----------
    travel(o, map, tx, ty, label, from) {
      if (o.fade) return;
      if (o.carry) this.release(o);
      o.fade = { t: 0, map, x: tc(tx), y: tc(ty), label, from: from || o.map.kind, done: false };
      o.hold = null;
      o.fishing = null;
      o.act = null;
    }
    arrive(o) {
      const f = o.fade;
      o.map = f.map;
      o.x = f.x;
      o.y = f.y;
      o.vx = o.vy = 0;
      o.lastPrint = null;
      this.camera(o, 0, true);
      const m = o.map;
      if (m.kind === 'sea') { o.o2 = this.maxO2(o); this.snd(o, 'dive'); }
      else if (f.from === 'sea') this.snd(o, 'surface');
      else this.snd(o, 'door');
      if (m.kind === 'mine' && m.floor > this.deepest) this.deepest = m.floor;
      const sub = m.kind === 'mine' ? (m.floor === this.depth ? 'Madenin en dibi · Kral Balçık burada' : 'Merdiven bir kayanın altında') : m.kind === 'cave' ? 'Sarkıtlara dikkat' : m.kind === 'sea' ? 'Havan bitmeden yüzeye dön' : '';
      o.banner = { text: m.kind === 'island' ? f.label || 'Hazine Adası' : m.name, sub, color: '#f4ecdc', t: 2.6, area: true };
      if (m.kind === 'island') o.zone = f.label || o.zone;
      // kimsenin olmadığı uzak katları boşalt
      for (const k in this.mines) {
        const mm = this.mines[k];
        if (this.ps.some((p) => p.map === mm || (p.fade && p.fade.map === mm))) continue;
        const near = this.ps.some((p) => p.map.kind === 'mine' && Math.abs(p.map.floor - mm.floor) <= 1);
        if (!near && mm.chunks.some((c) => c)) Wd.freeChunks(mm);
      }
    }

    // ---------- güncelleme ----------
    // kurallar ekranı ve geri sayım sırasında ağır hazırlıklar: zemin, küçük haritalar, karakter önbellekleri, ilk maden katı
    idle() {
      if (!this.warm) {
        this.warm = 1;
        const cv = document.createElement('canvas');
        cv.width = 200; cv.height = 200;
        const g = cv.getContext('2d');
        for (const o of this.ps) {
          for (const dir of ['down', 'up', 'left', 'right']) C.draw(g, 100, 180, 84, o.p.look, { dir, t: 0, walk: 0.3, moving: true });
          C.draw(g, 100, 180, 84, o.p.look, { dir: 'down', t: 0, outfit: 'diver' });
          C.drawPortrait(g, o.p.look, 50, 50, 25, { bg: false });
          C.drawPortrait(g, o.p.look, 50, 50, 16, { bg: false });
        }
        for (const n of this.npcs) { C.draw(g, 100, 180, 80, n.look, { dir: 'down', t: 0 }); C.drawPortrait(g, n.look, 50, 50, 48, { bg: false, expr: 'happy' }); }
        return;
      }
      if (this.warm === 1) {
        this.warm = 2;
        if (FG.IslandDraw) for (const m of [this.maps.island, this.maps.cave, this.maps.sea]) FG.IslandDraw.mini(m);
        return;
      }
      if (this.warm === 2) { this.warm = 3; this.getMine(1); return; }
      if (!this.baked) this.baked = Wd.prebake(this.bakeQ, 6);
    }
    update(dt) {
      if (this.done) return;
      this.t += dt;
      this.gt += dt;
      if (!this.devFreeze) this.dayT += dt;
      if (this.dayT >= DAY) { this.dayT -= DAY; this.day++; this.newDay(); }
      this.nightK = this.night();
      for (const o of this.ps) this.updPlayer(o, dt);
      const act = new Set([this.maps.island]);
      for (const o of this.ps) act.add(o.map);
      for (const m of act) this.updMap(m, dt);
      for (const n of this.npcs) {
        n.t += dt;
        if (n.say && (n.say.t -= dt) <= 0) n.say = null;
        // yakında oyuncu varsa arada bir kendi kendine konuşur
        n.idleT = (n.idleT == null ? U.rand(6, 14) : n.idleT) - dt;
        if (n.idleT <= 0) {
          n.idleT = U.rand(20, 34);
          if (!n.say && this.ps.some((p) => p.map === n.map && !p.ui && Math.hypot(p.x - n.x, p.y - n.y) < 300)) this.say(n, U.pick(n.idle), 3.6);
        }
      }
      this.updPump(dt);
      this.updCaveGate();
      this.updChests();
      this.updAudio();
      if (this.bakeQ.length && Wd.prebake(this.bakeQ, 2.5)) this.bakeQ = this.bakeQ.filter((m) => m.chunks.some((c) => c === null));
      // bir alt maden katını önceden hazırla, merdivenden inerken takılma olmasın
      if (!this.bakeQ.length) {
        for (const o of this.ps) {
          const f = o.map.kind === 'mine' ? o.map.floor + 1 : 0;
          if (f && f <= this.depth && !this.mines[f]) { this.getMine(f); break; }
        }
      }
      if (this.ending > 0) {
        this.ending -= dt;
        if (this.ending <= 0) this.finish();
        return;
      }
      const left = this.total - this.t;
      if (left <= 60 && this.lastWarn > 60) { this.announce('Son Bir Dakika', 'Sandık kampa ulaşmazsa sıralamayı altın belirler', '#ff8a5c'); A.play('ding'); }
      if (left <= 10 && left > 0 && Math.ceil(left) !== Math.ceil(this.lastWarn)) A.play('tick', { p: 1.3 });
      this.lastWarn = left;
      if (left <= 0) this.finish();
    }
    newDay() {
      const id = 'day' + this.day;
      if (LETTERS[id]) { this.mail.push(id); this.mailRead[id] = new Set(); }
      this.fillOrders();
      this.announce('Gün ' + this.day, (LETTERS[id] ? 'Posta kutusunda yeni mektup var · ' : '') + 'İlan tahtasında yeni siparişler', '#ffd77a');
      A.play('chime');
      const m = this.maps.island;
      for (const p of m.props) {
        if (p.k === 'berry') p.ripe = true;
        if (p.k === 'oak' && p.v === 2) p.picked = false;
      }
      const mush = m.items.filter((it) => it.k === 'mushroom').length;
      for (let k = mush; k < 14; k++) { const c = this.cell(m, (x, y, t) => t === T.FOREST); if (c) this.item(m, 'mushroom', tc(c[0]), tc(c[1]), 1); }
      const sh = m.items.filter((it) => it.k === 'shell').length;
      for (let k = sh; k < 10; k++) { const c = this.cell(m, (x, y, t) => t === T.SAND && m.hgt[y * m.w + x] === 2); if (c) this.item(m, 'shell', tc(c[0]), tc(c[1]), 1); }
    }

    updPlayer(o, dt) {
      const m = o.map;
      const c = o.p.in;
      o.inv_t = Math.max(0, o.inv_t - dt);
      o.hurtT = Math.max(0, o.hurtT - dt);
      o.trailT = Math.max(0, o.trailT - dt);
      o.goalT = (o.goalT || 0) - dt;
      if (o.goalT <= 0) { o.goalT = 0.3; o.goal = this.goalOf(o); }
      o.lightT = Math.max(0, o.lightT - dt);
      o.flareT = Math.max(0, o.flareT - dt);
      o.shake = Math.max(0, o.shake - dt * 3);
      o.navT = Math.max(0, o.navT - dt);
      for (const ts of o.toasts) ts.t -= dt;
      if (o.toasts.length && o.toasts[o.toasts.length - 1].t <= 0) o.toasts = o.toasts.filter((ts) => ts.t > 0);
      if (o.banner) { o.banner.t -= dt; if (o.banner.t <= 0) o.banner = null; }
      o.pumping = false;
      o.tgt = null;
      if (o.fade) {
        o.fade.t += dt;
        if (o.fade.t >= 0.32 && !o.fade.done) { o.fade.done = true; this.arrive(o); }
        if (o.fade && o.fade.t >= 0.7) o.fade = null;
        C.step(o.anim, 0, 0, dt, 220);
        return;
      }
      if (o.down > 0) {
        o.down -= dt;
        o.ko = Math.min(1, o.ko + dt * 2.5);
        o.vx = o.vy = 0;
        C.step(o.anim, 0, 0, dt, 220);
        if (o.down <= 0) this.rescue(o);
        this.camera(o, dt);
        return;
      }
      o.ko = Math.max(0, o.ko - dt * 3);
      if (o.ui) {
        this.updUI(o, c, dt);
        o.vx = o.vy = 0;
        C.step(o.anim, 0, 0, dt, 220);
        this.camera(o, dt);
        return;
      }
      // Y: kısa bas eşya değiştir, basılı tut harita
      if (c.down('y')) { o.yT += dt; o.bigMap = o.yT > 0.32; }
      else {
        if (o.yT > 0 && o.yT <= 0.32 && o.bag.length > 1) { o.sel = (o.sel + 1) % o.bag.length; this.snd(o, 'card'); }
        o.yT = 0;
        o.bigMap = false;
      }
      let ix = c.x, iy = c.y;
      const il = Math.hypot(ix, iy);
      if (il < 0.2) { ix = 0; iy = 0; } else if (il > 1) { ix /= il; iy /= il; }
      if (o.fishing && il > 0.5) o.fishing = null;
      if (o.hold || o.fishing) { ix = 0; iy = 0; }
      const sea = m.kind === 'sea';
      const under = this.tileUnder(o);
      let sp = 228 * (o.tools.boots ? 1.18 : 1);
      const run = c.down('b') && !sea && !o.carry;
      if (run) sp *= 1.42;
      if (under === T.WATER) sp *= 0.58;
      if (o.act) sp *= 0.35;
      if (sea) {
        o.vx += ix * 620 * dt;
        o.vy += iy * 620 * dt;
        const d = Math.exp(-2.2 * dt);
        o.vx *= d;
        o.vy *= d;
        const v = Math.hypot(o.vx, o.vy), mx = 190 * (o.tools.boots ? 1.1 : 1);
        if (v > mx) { o.vx *= mx / v; o.vy *= mx / v; }
      } else {
        o.vx = U.damp(o.vx, ix * sp, 16, dt);
        o.vy = U.damp(o.vy, iy * sp, 16, dt);
      }
      if (il > 0.3 && !o.act) { o.fx = ix; o.fy = iy; }
      if (o.carry) this.moveCarry(o, ix, iy, dt);
      else this.movePlayer(o, o.vx * dt, o.vy * dt, ix, iy, dt);
      const spd = Math.hypot(o.vx, o.vy);
      // bakış: girişin yönü (8 yön), iş yaparken ve dururken korunur
      const aim = o.carry ? (o.fx > 0 ? 0 : Math.PI) : !o.act && il > 0.3 ? Math.atan2(iy, ix) : null;
      C.step(o.anim, o.carry ? ix * 120 : o.vx, o.carry ? iy * 120 : o.vy, dt, 220, aim);
      if (o.anim.stepped && !sea) {
        const t2 = this.tileUnder(o);
        if (t2 === T.WATER) this.snd(o, 'splash', { p: 1.6, gap: 0.2, key: o.i });
        else {
          const surf = t2 === T.SAND ? 'sand' : t2 === T.PLANK ? 'wood' : t2 === T.COBBLE || t2 === T.STAIRS || m.kind === 'cave' || m.kind === 'mine' ? 'stone' : 'grass';
          this.snd(o, 'step', { surface: surf, v: run ? 1.2 : 0.9, key: o.i });
        }
      }
      if (sea) {
        o.swimT -= dt;
        if (o.swimT <= 0) { o.swimT = U.rand(0.5, 1.1); this.fx(m, 'bubble', o.x + o.fx * 10, o.y - 56, 3); if (Math.random() < 0.4) this.snd(o, 'bubble'); }
        if (!this.devSafe) o.o2 -= dt;
        if (Math.hypot(o.x - m.rope.x, o.y - m.rope.y) < 90) o.o2 = Math.min(this.maxO2(o), o.o2 + dt * 18);
        if (o.o2 <= 0) {
          o.o2 = 0;
          o.drownT += dt;
          if (o.drownT > 1.6) { o.drownT = 0; o.inv_t = 0; this.hurt(o, 1, o.x, o.y + 10, true); }
        } else if (o.o2 < 10 && Math.floor(o.o2) !== Math.floor(o.o2 + dt)) this.snd(o, 'tick', { p: 0.7 });
      }
      if (o.trailT > 0 && spd > 30) {
        const lp = o.lastPrint;
        if (!lp || Math.hypot(o.x - lp.x, o.y - lp.y) > 34) {
          o.lastPrint = { x: o.x, y: o.y };
          o.step = -o.step;
          const a = Math.atan2(o.vy, o.vx);
          m.trails.push({ x: o.x + Math.cos(a + Math.PI / 2) * 7 * o.step, y: o.y - 2 + Math.sin(a + Math.PI / 2) * 5 * o.step, a, c: o.p.color, life: 150, n: (m.trailN = (m.trailN || 0) + 1) });
          if (m.trails.length > 700) m.trails.shift();
        }
      }
      if (m.kind === 'island' && o.hp < o.maxHp && Math.hypot(o.x - tc(m.spots.camp[0]), o.y - tc(m.spots.camp[1])) < 170) {
        o.regenT += dt;
        if (o.regenT > 3) { o.regenT = 0; o.hp++; this.snd(o, 'point', { p: 1.2 }); }
      }
      this.updAction(o, c, dt);
      if (c.pressed('x') && !o.act && !o.hold && !o.fishing && !o.fade) this.useItem(o);
      if (!o.fade) this.checkPortals(o);
      if (m.kind === 'island' && !o.fade) {
        o.zoneT -= dt;
        if (o.zoneT <= 0) {
          o.zoneT = 0.5;
          const z = this.zoneOf(o);
          if (z && z !== o.zone) { o.banner = o.banner && !o.banner.area ? o.banner : { text: z, sub: '', color: '#f4ecdc', t: 2, area: true, small: true }; o.zone = z; }
        }
      }
      this.camera(o, dt);
    }
    zoneOf(o) {
      const m = o.map, tx = Math.floor(o.x / TS), ty = Math.floor(o.y / TS);
      const s = m.spots;
      if (Math.hypot(tx - s.camp[0], ty - s.camp[1]) < 9) return 'Köy Meydanı';
      if (Math.hypot(tx - s.light[0], ty - s.light[1]) < 7) return 'Fener Burnu';
      if (Math.hypot(tx - s.oldtree[0], ty - s.oldtree[1]) < 6) return 'Yaşlı Çınar';
      if (tx >= s.pier[0] - 2 && tx <= s.pier[0] + 2 && ty >= s.pierRoot[1]) return 'İskele';
      const i = ty * m.w + tx;
      if (m.hgt[i] === 4) return 'Kartal Tepesi';
      const t = m.t[i];
      if (t === T.FOREST || (tx < 27 && ty > 16 && ty < 50)) return 'Çınar Ormanı';
      if (t === T.SAND && ty > 40) return 'Güney Kumsalı';
      if (tx > 58) return 'Doğu Çayırı';
      if (ty < 27) return 'Dağ Eteği';
      return o.zone;
    }
    camera(o, dt, snap) {
      const v = o.view, z = this.zoom;
      const vw = v.w / z, vh = v.h / z;
      const m = o.map;
      let tx = o.x - vw / 2, ty = o.y - 40 - vh / 2;
      const mw = m.w * TS, mh = m.h * TS;
      tx = mw <= vw ? (mw - vw) / 2 : U.clamp(tx, 0, mw - vw);
      ty = mh <= vh ? (mh - vh) / 2 : U.clamp(ty, 0, mh - vh);
      if (snap) { o.camX = tx; o.camY = ty; }
      else { o.camX = U.damp(o.camX, tx, 9, dt); o.camY = U.damp(o.camY, ty, 9, dt); }
    }
    movePlayer(o, dx, dy, ix, iy, dt) {
      const m = o.map, hw = 13, hh = 9;
      let hit = null;
      if (dx) { const b = this.blockedAt(m, o.x + dx, o.y, hw, hh); if (b) { hit = b; o.vx = 0; } else o.x += dx; }
      if (dy) { const b = this.blockedAt(m, o.x, o.y + dy, hw, hh); if (b) { hit = hit || b; o.vy = 0; } else o.y += dy; }
      if (hit && m.kind === 'cave' && (Math.abs(ix) > 0.6 || Math.abs(iy) > 0.6)) {
        const pr = m.props.find((p) => p.k === 'pushrock' && p.tx === hit[0] && p.ty === hit[1]);
        if (pr) {
          o.pushT += dt;
          if (o.pushT > 0.25) {
            o.pushT = 0;
            const sx = Math.abs(ix) > Math.abs(iy) ? Math.sign(ix) : 0, sy = sx ? 0 : Math.sign(iy);
            const nx = pr.tx + sx, ny = pr.ty + sy;
            const ok = nx > 0 && ny > 0 && nx < m.w - 1 && ny < m.h - 1 && !m.block[ny * m.w + nx] && m.t[ny * m.w + nx] === T.CFLOOR &&
              !this.ps.some((p2) => p2.map === m && Math.floor(p2.x / TS) === nx && Math.floor((p2.y - 6) / TS) === ny);
            if (ok) { Wd.moveProp(m, pr, nx, ny); this.snd(o, 'slide'); this.fx(m, 'dust', pr.x, pr.y, 6); }
            else this.snd(o, 'bump', { gap: 0.4 });
          }
        } else o.pushT = 0;
      } else o.pushT = 0;
      o.x = U.clamp(o.x, 16, m.w * TS - 16);
      o.y = U.clamp(o.y, 16, m.h * TS - 8);
    }

    // ---------- hedef seçimi ----------
    front(o) { return [o.x + o.fx * 36, o.y + o.fy * 30 - 8]; }
    target(o) {
      const m = o.map;
      const [fx, fy] = this.front(o);
      for (const p2 of this.ps) if (p2 !== o && p2.map === m && p2.down > 0 && !p2.fade && Math.hypot(p2.x - o.x, p2.y - o.y) < 80) return { kind: 'revive', obj: p2, label: 'Kaldır', hold: 1.4 };
      if (m.kind === 'island') {
        for (const n of this.npcs) if (n.map === m && Math.hypot(n.x - o.x, n.y - o.y) < (n.role === 'shop' ? 110 : 80)) return { kind: 'npc', obj: n, label: n.role === 'shop' ? 'Dükkân' : this.npcNews(o, n) ? 'Konuş' : 'Selam Ver' };
      }
      for (const k of this.keys) {
        const ch = this.prog[k].chest;
        if (ch && ch.map === m && !ch.done && Math.hypot(ch.x - o.x, ch.y - o.y) < 74 && (k === 'all' || k === this.key(o))) {
          if (ch.car.includes(o)) return { kind: 'carry', obj: ch, label: 'Bırak' };
          if (ch.car.filter(Boolean).length < 2) return { kind: 'carry', obj: ch, label: 'Tut' };
        }
      }
      if (m.kind === 'mine' && m.down && Math.hypot(m.down.x - o.x, m.down.y - o.y) < 56) return { kind: 'down', label: 'Aşağı İn' };
      let best = null, bd = 1e9;
      const cand = Wd.visibleProps(m, o.x - 140, o.y - 140, o.x + 140, o.y + 140, []);
      for (const p of cand) {
        if (p.k === 'house' || p.k === 'lighthouse' || p.gone) continue;
        const d = Math.hypot(p.x - fx, p.y - 10 - fy);
        const r = p.k === 'stall' || p.k === 'well' || p.k === 'boulder' || p.k === 'srock' ? 70 : 50;
        if (d > r || d >= bd) continue;
        const t = this.propTarget(o, p);
        if (t) { best = t; bd = d; }
      }
      if (best) return best;
      if (m.kind === 'island') {
        const k = this.key(o);
        for (const d of m.digs) {
          if (Math.hypot(tc(d.tx) - fx, tc(d.ty) - fy - 8) < 40 || Math.hypot(tc(d.tx) - o.x, tc(d.ty) - o.y) < 34) {
            if (!d.dug.has(d.real ? k : 'all')) return { kind: 'dig', obj: d, label: 'Kaz', hold: 1.6 };
          }
        }
        const pr = this.prog[k];
        if (this.complete(k) && !pr.dug && Math.hypot(tc(m.xSpot[0]) - o.x, tc(m.xSpot[1]) - o.y) < 60) return { kind: 'xdig', obj: m.xSpot, label: 'Hazineyi Kaz', hold: 2.6 };
        if (Math.hypot(o.x - m.rope.x, o.y - m.rope.y) < 64) return { kind: 'dive', label: 'Dal' };
        const ftx = Math.floor(fx / TS), fty = Math.floor((fy + 8) / TS);
        if (Wd.get(m, ftx, fty) === T.FARM) {
          const ci = fty * m.w + ftx, cr = m.crops.get(ci);
          if (!cr) return this.bagHas(o, 'seed') ? { kind: 'plant', obj: ci, label: 'Tohum Ek' } : { kind: 'info', label: 'Tohum gerekli', text: 'Nuri Usta\'dan tohum alabilirsin' };
          if (cr.t >= cr.need) return { kind: 'harvest', obj: ci, label: 'Topla' };
          return { kind: 'info', label: 'Büyüyor · %' + Math.floor((cr.t / cr.need) * 100) };
        }
        const wt = Wd.get(m, Math.floor((o.x + o.fx * 70) / TS), Math.floor((o.y + o.fy * 60 - 6) / TS));
        if (wt === T.DEEP || wt === T.RIVER || (wt === T.WATER && this.tileUnder(o) !== T.WATER)) return { kind: 'fish', label: 'Olta At' };
      } else if (m.kind === 'sea') {
        if (Math.hypot(o.x - m.rope.x, o.y - m.rope.y) < 80) return { kind: 'surface', label: 'Yüzeye Çık' };
      }
      return null;
    }
    propTarget(o, p) {
      const k = this.key(o);
      switch (p.k) {
        case 'mailbox': return { kind: 'mail', obj: p, label: 'Posta Kutusu' };
        case 'board': return { kind: 'board', obj: p, label: 'İlan Tahtası' };
        case 'chest': {
          if (p.opened.has(p.piece ? k : 'all')) return null;
          if (p.locked) return { kind: 'info', label: 'Kilitli', text: 'Kral Balçık yenilmeden sandık açılmaz' };
          return { kind: 'chest', obj: p, label: 'Aç' };
        }
        case 'clam': return p.open ? null : { kind: 'clam', obj: p, label: 'Aç' };
        case 'urn': return { kind: 'rock', obj: p, label: 'Kır' };
        case 'pump': return { kind: 'pump', obj: p, label: 'Pompala', hold: 1e9 };
        case 'ladderUp': return { kind: 'up', obj: p, label: 'Yukarı Çık' };
        case 'elevator': return { kind: 'lift', obj: p, label: 'Asansör' };
        case 'berry': return p.ripe ? { kind: 'berry', obj: p, label: 'Topla' } : null;
        case 'oak': return p.v === 2 && !p.picked ? { kind: 'shake', obj: p, label: 'Silkele' } : null;
        case 'stone': return { kind: 'read', obj: p, label: 'İncele' };
        case 'sign': return { kind: 'sign', obj: p, label: p.label || 'Tabela' };
        case 'gate': return p.open > 0 ? null : { kind: 'info', label: 'Kapalı', text: 'Parmaklık bir yerlere bağlı gibi duruyor' };
        case 'rock': case 'crock': case 'mrock': {
          const need = p.k === 'mrock' && p.ore === 'gem' ? 2 : NEED[p.ore] || 1;
          if (o.tools.pick < need) return { kind: 'weak', obj: p, label: TOOL.pick[need] + ' gerekli' };
          return { kind: 'rock', obj: p, label: 'Kır' };
        }
        default: return null;
      }
    }

    // ---------- eylemler ----------
    updAction(o, c, dt) {
      const m = o.map;
      if (o.act) {
        o.act.t += dt;
        if (!o.act.hit && o.act.t >= 0.15) { o.act.hit = true; this.impact(o); }
        if (o.act.t >= o.act.dur) o.act = null;
      }
      if (o.fishing) {
        const f = o.fishing;
        f.t += dt;
        if (!f.bite && f.t >= f.wait) { f.bite = 0.8; this.snd(o, 'splash', { p: 1.4 }); this.fx(m, 'splash', f.bx, f.by, 6); }
        if (f.bite) {
          f.bite -= dt;
          if (c.pressed('a')) {
            const r = Math.random();
            this.addLoot(o, r < 0.45 ? 'fish' : r < 0.75 ? 'fish2' : r < 0.93 ? 'fish3' : 'fish4', 1);
            this.snd(o, 'yum');
            this.fx(m, 'splash', f.bx, f.by, 10);
            o.fishing = null;
          } else if (f.bite <= 0) { this.toast(o, 'Balık kaçtı', '#9fb7c9'); o.fishing = null; }
        } else if (c.pressed('a') && f.t > 0.3) o.fishing = null;
        return;
      }
      if (o.hold) {
        const h = o.hold;
        const tg = this.target(o);
        o.tgt = tg;
        if (!c.down('a') || !tg || tg.kind !== h.kind || tg.obj !== h.obj) { o.hold = null; return; }
        h.t += dt;
        if (h.kind === 'pump') {
          o.pumping = true;
          if (Math.floor(h.t * 2.4) !== Math.floor((h.t - dt) * 2.4)) this.snd(o, 'thump', { v: 0.5, p: 1.4 });
          return;
        }
        if ((h.kind === 'dig' || h.kind === 'xdig') && Math.floor(h.t * 3) !== Math.floor((h.t - dt) * 3)) {
          this.snd(o, 'dig', { p: 0.9 + Math.random() * 0.2 });
          this.fx(m, 'dirt', o.x + o.fx * 30, o.y + o.fy * 20, 5);
        }
        if (h.t >= h.need) { o.hold = null; this.finishHold(o, h); }
        return;
      }
      o.tgt = this.target(o);
      if (!c.pressed('a') || o.act) return;
      const tg = o.tgt;
      if (!tg) { this.swing(o, 'sword', null); return; }
      if (tg.hold) { o.hold = { kind: tg.kind, obj: tg.obj, t: 0, need: tg.hold }; return; }
      this.doAct(o, tg);
    }
    doAct(o, tg) {
      const m = o.map;
      switch (tg.kind) {
        case 'npc': return this.talk(o, tg.obj);
        case 'mail': {
          const un = this.mail.filter((id) => !this.mailRead[id].has(o.i));
          const id = un.length ? un[0] : this.mail[this.mail.length - 1];
          this.mailRead[id].add(o.i);
          o.ui = { kind: 'letter', id };
          this.snd(o, 'letter');
          return;
        }
        case 'board': this.deliverOrders(o); o.ui = { kind: 'board' }; this.snd(o, 'page'); return;
        case 'chest': return this.openChest(o, tg.obj);
        case 'clam': {
          const p = tg.obj;
          p.open = true;
          this.snd(o, 'pop', { p: 0.7 });
          if (p.pearl) { this.pop(m, 'pearl', p.x, p.y - 14, 1); this.snd(o, 'sparkle'); } else this.toast(o, 'İstiridye boş çıktı', '#9fb7c9');
          return;
        }
        case 'rock': case 'weak': return this.swing(o, 'pick', tg.obj);
        case 'up': {
          const f = m.floor;
          if (f === 1) { const s = this.maps.island.spots.mine; this.travel(o, this.maps.island, s[0], s[1] + 1, 'Dağ Eteği'); }
          else {
            const up = this.getMine(f - 1);
            const at = up.down ? [Math.floor(up.down.x / TS), Math.floor(up.down.y / TS) + 1] : [up.spots.up[0], up.spots.up[1] + 1];
            const fr = this.nearFree(up, at[0], Math.min(up.h - 2, at[1]));
            this.travel(o, up, fr[0], fr[1]);
          }
          return;
        }
        case 'down': { const nm = this.getMine(m.floor + 1); this.travel(o, nm, nm.spots.up[0], nm.spots.up[1] + 1); return; }
        case 'lift': {
          const opts = [1];
          for (let f = 5; f <= this.deepest && f < this.depth; f += 5) opts.push(f);
          if (this.deepest >= this.depth) opts.push(this.depth);
          o.ui = { kind: 'lift', opts: [...new Set(opts)], sel: 0 };
          this.snd(o, 'select');
          return;
        }
        case 'dive': { const sm = this.maps.sea; this.travel(o, sm, sm.spots.rope[0], sm.spots.rope[1] + 1, null, 'island'); return; }
        case 'surface': { const isl = this.maps.island; this.travel(o, isl, isl.spots.pier[0], isl.spots.pier[1] - 1, 'İskele', 'sea'); return; }
        case 'berry': tg.obj.ripe = false; tg.obj.shake = 1; this.pop(m, 'berry', tg.obj.x, tg.obj.y - 20, U.randi(2, 3)); this.snd(o, 'swish'); return;
        case 'shake': {
          tg.obj.picked = true;
          tg.obj.shake = 1;
          for (let k = 0; k < 3; k++) this.pop(m, 'apple', tg.obj.x + U.rand(-40, 40), tg.obj.y - 40, 1);
          this.fx(m, 'leaf', tg.obj.x, tg.obj.y - 100, 8);
          this.snd(o, 'swish');
          return;
        }
        case 'read': o.ui = { kind: 'note', title: 'Dikili Taş', body: 'Taşın üstüne eski bir işaret kazınmış. Üç taş bir üçgen çiziyor, ortadaki toprak çevresinden daha yumuşak duruyor.' }; this.snd(o, 'page'); return;
        case 'sign': this.toast(o, tg.obj.label, '#f4ecdc'); this.snd(o, 'click'); return;
        case 'info': if (tg.text) this.toast(o, tg.text, '#f4ecdc'); this.snd(o, 'error', { gap: 0.3 }); return;
        case 'plant': {
          const s = o.bag.find((b) => b.id === 'seed');
          s.n--;
          if (s.n <= 0) { o.bag.splice(o.bag.indexOf(s), 1); o.sel = Math.min(o.sel, Math.max(0, o.bag.length - 1)); }
          m.crops.set(tg.obj, { t: 0, need: 120 });
          this.snd(o, 'dig');
          this.toast(o, 'Havuç ekildi', '#a8e07a', 'carrot');
          return;
        }
        case 'harvest': m.crops.delete(tg.obj); this.pop(m, 'carrot', tc(tg.obj % m.w), tc((tg.obj / m.w) | 0), U.randi(1, 2)); this.snd(o, 'pop'); return;
        case 'fish': o.fishing = { t: 0, wait: U.rand(1.6, 5.2), bite: 0, bx: o.x + o.fx * 96, by: o.y + o.fy * 80 - 10 }; this.snd(o, 'whoosh', { p: 1.2 }); return;
        case 'carry': {
          const ch = tg.obj;
          if (ch.car.includes(o)) this.release(o);
          else { ch.car[ch.car[0] ? 1 : 0] = o; o.carry = ch; this.snd(o, 'place'); }
          return;
        }
        default:
      }
    }
    finishHold(o, h) {
      const m = o.map;
      if (h.kind === 'revive') {
        const p2 = h.obj;
        p2.down = 0;
        p2.hp = 2;
        p2.inv_t = 2;
        this.snd(o, 'powerup');
        this.toast(o, p2.p.name + ' kendine geldi', '#a8e07a');
        this.toast(p2, o.p.name + ' seni kaldırdı', '#a8e07a');
        o.score += 10;
      } else if (h.kind === 'dig') {
        const d = h.obj, k = this.key(o);
        if (d.real) { d.dug.add(k); this.snd(o, 'chest'); this.foundPiece(o, d.real); return; }
        d.dug.add('all');
        const r = Math.random();
        if (r < 0.4) this.pop(m, 'oldcoin', tc(d.tx), tc(d.ty), 1);
        else if (r < 0.75) this.pop(m, 'coin', tc(d.tx), tc(d.ty), U.randi(4, 10));
        else this.toast(o, 'Toprak boş çıktı', '#c9b48a');
        this.snd(o, 'dig');
      } else if (h.kind === 'xdig') {
        const k = this.key(o), pr = this.prog[k];
        pr.dug = true;
        const [tx, ty] = h.obj;
        pr.chest = { map: m, x: tc(tx), y: tc(ty) + 6, car: [null, null], key: k, done: false, t: 0, mv: 0 };
        o.score += 60;
        this.snd(o, 'chest');
        A.play('bigexplode');
        this.fx(m, 'dirt', tc(tx), tc(ty), 22);
        this.announce('Hazine Sandığı Çıktı', o.p.name + ' çarpıyı kazdı · Sandığı köy meydanına taşıyın', '#ffc83d');
      }
    }
    swing(o, tool, target) {
      o.act = { tool, t: 0, dur: tool === 'pick' ? 0.34 : 0.3, hit: false, target };
      this.snd(o, 'swish', { p: tool === 'pick' ? 0.8 : 1.1 });
    }
    impact(o) {
      const m = o.map, a = o.act;
      if (a.tool === 'pick' && a.target && !a.target.gone) {
        const p = a.target;
        if (p.k === 'urn') { this.breakProp(o, p); return; }
        const need = p.k === 'mrock' && p.ore === 'gem' ? 2 : NEED[p.ore] || 1;
        if (o.tools.pick < need) {
          this.snd(o, 'clink', { p: 0.7 });
          this.fx(m, 'spark', p.x, p.y - 20, 5);
          this.toast(o, TOOL.pick[need] + ' gerekli · Nuri Usta\'da var', '#ff9c7a', 'pickaxe');
          return;
        }
        p.hp -= o.tools.pick >= 3 ? 2 : 1;
        p.shake = 1;
        this.snd(o, 'break', { p: 1.2 + Math.random() * 0.2 });
        this.fx(m, 'chip', p.x, p.y - 22, 6, p.ore);
        if (p.hp <= 0) this.breakProp(o, p);
        return;
      }
      const [fx, fy] = this.front(o);
      let any = false;
      for (const e of m.mobs) {
        if (e.dead) continue;
        if (Math.hypot(e.x - fx, e.y - 10 - fy) < 58 + (e.k === 'boss' ? 44 : 0)) { any = true; this.hitMob(o, e, o.tools.sword); }
      }
      if (!any) {
        const cand = Wd.visibleProps(m, fx - 40, fy - 40, fx + 40, fy + 40, []);
        for (const p of cand) if ((p.k === 'bush' || p.k === 'berry') && Math.hypot(p.x - fx, p.y - 20 - fy) < 46) { p.shake = 1; this.fx(m, 'leaf', p.x, p.y - 30, 5); this.snd(o, 'swish', { p: 0.7 }); }
      }
    }
    breakProp(o, p) {
      const m = o.map;
      Wd.removeProp(m, p);
      this.fx(m, 'chip', p.x, p.y - 18, 12, p.ore);
      this.fx(m, 'dust', p.x, p.y - 10, 6);
      if (p.k === 'urn') {
        this.snd(o, 'break', { p: 1.5 });
        if (Math.random() < 0.3) this.pop(m, 'oldcoin', p.x, p.y - 10, 1);
        else this.pop(m, 'coin', p.x, p.y - 10, U.randi(4, 9));
        return;
      }
      this.snd(o, 'break', { p: 0.8 });
      const ore = p.ore;
      if (ore === 'gem') {
        const deep = m.floor || 3, r = Math.random();
        const g = m.kind === 'cave' ? (r < 0.6 ? 'crystal' : 'amethyst') : deep >= 9 ? (r < 0.3 ? 'diamond' : r < 0.7 ? 'ruby' : 'emerald') : deep >= 5 ? (r < 0.5 ? 'emerald' : r < 0.8 ? 'ruby' : 'amethyst') : r < 0.75 ? 'amethyst' : 'emerald';
        this.pop(m, g, p.x, p.y - 10, 1);
      } else if (ore === 'stone') {
        if (Math.random() < 0.5) this.pop(m, 'stone', p.x, p.y - 10, 1);
        if (Math.random() < 0.08) this.pop(m, 'coin', p.x, p.y - 10, U.randi(2, 5));
      } else this.pop(m, ORE_DROP[ore], p.x, p.y - 10, U.randi(1, 2));
      if (m.kind === 'mine' && !m.down && m.floor < this.depth && (p.ladder || Math.random() < 0.035)) {
        m.down = { x: p.x, y: p.y - 6 };
        this.snd(o, 'unlock');
        this.toast(o, 'Aşağı inen merdiven bulundu', '#ffd77a');
      }
    }
    hitMob(o, e, dmg) {
      if (e.hurt > 0.15) return;
      e.hp -= dmg;
      e.hurt = 0.35;
      const a = Math.atan2(e.y - o.y, e.x - o.x), kb = e.k === 'boss' ? 60 : 300;
      e.vx += Math.cos(a) * kb;
      e.vy += Math.sin(a) * kb;
      this.snd(o, 'hit', { p: e.k === 'boss' ? 0.7 : 1.2 });
      this.fx(o.map, 'hit', e.x, e.y - 18, 8);
      o.shake = Math.max(o.shake, 0.35);
      if (e.hp > 0) return;
      e.dead = true;
      o.kills++;
      const m = o.map;
      this.fx(m, 'goo', e.x, e.y - 10, 14, e.col || (e.k === 'bat' ? '#6b5a7a' : e.k === 'crab' ? '#ff7a4a' : '#bfa6ff'));
      this.snd(o, 'pop', { p: 0.6 });
      if (e.k === 'boss') {
        if (m.chest) m.chest.locked = false;
        this.announce('Kral Balçık Yenildi', o.p.name + ' son darbeyi vurdu · Sandığın kilidi açıldı', '#c06bff');
        A.play('win');
        o.score += 40;
        for (let k = 0; k < 6; k++) this.pop(m, 'coin', e.x, e.y, U.randi(5, 12));
        this.pop(m, 'diamond', e.x, e.y, 1);
        return;
      }
      const r = Math.random();
      if (e.k === 'crab' && r < 0.5) this.pop(m, 'shell', e.x, e.y, 1);
      else if (e.k === 'slime' && r < 0.35) this.pop(m, m.kind === 'mine' && (m.floor || 1) >= 4 ? 'iron' : 'copper', e.x, e.y, 1);
      else if (r < 0.55) this.pop(m, 'coin', e.x, e.y, U.randi(2, 6));
      if (m.kind === 'mine' && !m.down && m.floor < this.depth && Math.random() < 0.08) { m.down = { x: e.x, y: e.y }; this.toast(o, 'Aşağı inen merdiven bulundu', '#ffd77a'); this.snd(o, 'unlock'); }
    }
    hurt(o, dmg, fx, fy, quiet) {
      if (this.devSafe || o.inv_t > 0 || o.down > 0 || o.fade || this.ending > 0) return;
      o.hp -= dmg;
      o.inv_t = 1.1;
      o.hurtT = 0.3;
      o.shake = 0.6;
      const a = Math.atan2(o.y - fy, o.x - fx);
      o.vx += Math.cos(a) * 260;
      o.vy += Math.sin(a) * 260;
      this.snd(o, 'hit', { p: 0.9 });
      if (!quiet) this.fx(o.map, 'hit', o.x, o.y - 30, 6);
      if (o.hp > 0) return;
      o.hp = 0;
      o.down = this.ps.length > 1 ? 25 : 5;
      o.koDir = Math.random() < 0.5 ? -1 : 1;
      o.act = null; o.hold = null; o.fishing = null; o.ui = null;
      if (o.carry) this.release(o);
      this.snd(o, 'die');
      if (this.ps.length > 1) for (const p2 of this.ps) if (p2 !== o) this.toast(p2, o.p.name + ' bayıldı · ' + (p2.map === o.map ? 'yanına gidip kaldır' : o.map.name), '#ff8a7a');
    }
    rescue(o) {
      let lost = 0;
      for (const k in o.inv) { const l = Math.floor(o.inv[k] * 0.3); o.inv[k] -= l; lost += l; if (!o.inv[k]) delete o.inv[k]; }
      o.hp = o.maxHp;
      o.inv_t = 2;
      o.ko = 0;
      o.down = 0;
      const isl = this.maps.island, fromSea = o.map.kind === 'sea';
      const base = fromSea ? [isl.spots.pier[0], isl.spots.pier[1] - 2 - o.i] : [isl.spots.camp[0] - 1 + o.i, isl.spots.camp[1] + 2];
      const at = this.nearFree(isl, base[0], base[1]);
      this.travel(o, isl, at[0], at[1], fromSea ? 'İskele' : 'Köy Meydanı');
      this.toast(o, (fromSea ? 'Balıkçı Hasan seni sudan çıkardı' : 'Nuri Usta seni köye taşıdı') + (lost ? ' · ' + lost + ' eşya düştü' : ''), '#ffb59a');
    }
    release(o) {
      const ch = o.carry;
      if (!ch) return;
      const i = ch.car.indexOf(o);
      if (i >= 0) ch.car[i] = null;
      o.carry = null;
      this.snd(o, 'drop');
    }
    moveCarry(o, ix, iy, dt) {
      const ch = o.carry;
      const cars = ch.car.filter(Boolean);
      if (cars[0] === o) {
        let ax = 0, ay = 0;
        for (const p of cars) { const c = p.p.in; const l = Math.hypot(c.x, c.y); if (l > 0.2) { ax += c.x / Math.max(1, l); ay += c.y / Math.max(1, l); } }
        ax /= cars.length; ay /= cars.length;
        const l = Math.hypot(ax, ay);
        if (l > 1) { ax /= l; ay /= l; }
        const s = cars.length >= 2 ? 150 : 62, m = ch.map;
        const dx = ax * s * dt, dy = ay * s * dt;
        if (dx && !this.blockedAt(m, ch.x + dx, ch.y, 18, 8)) ch.x += dx;
        if (dy && !this.blockedAt(m, ch.x, ch.y + dy, 18, 8)) ch.y += dy;
        ch.mv = Math.min(1, l);
        const before = ch.t;
        ch.t += dt * ch.mv;
        if (ch.mv > 0.2 && Math.floor(ch.t * 3) !== Math.floor(before * 3)) this.snd(o, 'slide', { p: 0.6, gap: 0.2 });
      }
      const slot = ch.car.indexOf(o);
      const tx = ch.x + (slot === 0 ? -48 : 48), ty = ch.y + 4;
      o.x = U.damp(o.x, tx, 18, dt);
      o.y = U.damp(o.y, ty, 18, dt);
      o.vx = ix * 30;
      o.vy = iy * 30;
      o.fx = slot === 0 ? 1 : -1;
      o.fy = 0;
    }
    updChests() {
      const isl = this.maps.island;
      const cx = tc(isl.spots.camp[0]), cy = tc(isl.spots.camp[1]);
      for (const k of this.keys) {
        const ch = this.prog[k].chest;
        if (!ch || ch.done || this.ending > 0) continue;
        if (ch.map === isl && Math.hypot(ch.x - cx, ch.y - cy) < 150) {
          ch.done = true;
          for (const p of ch.car.filter(Boolean)) { p.score += 150; p.carry = null; }
          ch.car = [null, null];
          for (const o of this.ps) if (k === 'all' || this.key(o) === k) o.score += 100;
          this.winner = k;
          const tn = k === 'all' ? null : this.teamOf(k);
          this.announce('Hazine Kampta', tn ? tn.name + ' sandığı köy meydanına getirdi' : 'Kaptan Rıza\'nın sandığı köy meydanında', '#ffc83d');
          A.play('win');
          A.play('cheer', { v: 1.2 });
          FX.confetti(FG.W / 2, 0, 160);
          this.ending = 5;
        }
      }
    }
    openChest(o, p) {
      const m = o.map, k = this.key(o);
      p.opened.add(p.piece ? k : 'all');
      p.open = true;
      this.snd(o, 'chest');
      this.fx(m, 'sparkle', p.x, p.y - 30, 14);
      if (p.loot) for (const [lk, n] of p.loot) this.pop(m, lk, p.x, p.y - 20, n);
      if (p.letter) { o.ui = { kind: 'letter', id: p.letter }; if (!this.journal.includes(p.letter)) this.journal.push(p.letter); }
      if (p.piece) this.foundPiece(o, p.piece);
    }
    foundPiece(o, piece) {
      const k = this.key(o), pr = this.prog[k];
      if (pr[piece]) return;
      if (!this.need.includes(piece)) { this.addLoot(o, 'coin', 40); return; }
      pr[piece] = true;
      pr.found++;
      o.score += 80;
      o.finds++;
      A.play('solved');
      const tn = this.team ? this.teamOf(k) : null;
      const sub = (tn ? tn.name + ' · ' : '') + o.p.name + ' buldu · ' + pr.found + '/' + this.need.length;
      if (this.complete(k)) { this.announce('Harita Tamamlandı', sub + ' · Haritada çarpı işareti belirdi', '#ffc83d'); A.play('win'); }
      else this.announce(PIECE[piece].n + ' Bulundu', sub, '#ffd77a');
    }
    useItem(o) {
      const s = o.bag[o.sel];
      if (!s || s.n <= 0) { this.snd(o, 'error', { gap: 0.3 }); return; }
      const m = o.map;
      let used = true;
      switch (s.id) {
        case 'trail': {
          // parlayan ayak izi: arkadaşlar seni karanlıkta ve haritada takip eder
          o.trailT = 60; o.lastPrint = null; this.snd(o, 'potion');
          this.toast(o, 'Ayak izin parlıyor · arkadaşların seni takip edebilir', o.p.color, 'trail');
          const where = { island: 'adada', cave: 'mağarada', mine: 'madende', sea: 'denizde' }[m.kind];
          for (const p2 of this.ps) if (p2 !== o) this.toast(p2, o.p.name + ' ' + where + ' iz bırakıyor · izini takip et', o.p.color, 'trail');
          break;
        }
        case 'light': o.lightT = 60; this.snd(o, 'potion'); this.toast(o, 'Etrafın aydınlandı · 60 sn', '#ffd77a', 'light'); break;
        case 'heal':
          if (o.hp >= o.maxHp) { used = false; this.toast(o, 'Canın zaten dolu', '#f4ecdc'); }
          else { o.hp = o.maxHp; this.snd(o, 'powerup'); }
          break;
        case 'torch': m.torches.push({ x: o.x + o.fx * 26, y: o.y + o.fy * 16 + 2 }); this.snd(o, 'place'); this.toast(o, 'Meşale dikildi', '#ffb36b', 'torch'); break;
        case 'flare':
          o.flareT = 45;
          this.snd(o, 'boost');
          this.fx(m, 'flare', o.x, o.y - 60, 24, o.p.color);
          for (const p2 of this.ps) if (p2 !== o) this.toast(p2, o.p.name + ' işaret fişeği attı', o.p.color, 'flare');
          break;
        case 'home': { const isl = this.maps.island, at = this.nearFree(isl, isl.spots.camp[0] - 1 + o.i, isl.spots.camp[1] + 2); this.travel(o, isl, at[0], at[1], 'Köy Meydanı'); this.snd(o, 'whoosh'); break; }
        case 'seed': {
          used = false;
          const tg = this.target(o);
          if (tg && tg.kind === 'plant') this.doAct(o, tg);
          else this.toast(o, 'Bostanda boş bir karıza bakıp A\'ya bas', '#f4ecdc');
          break;
        }
        default: used = false;
      }
      if (used) s.n--;
      if (s.n <= 0) { const i = o.bag.indexOf(s); if (i >= 0) o.bag.splice(i, 1); o.sel = Math.min(o.sel, Math.max(0, o.bag.length - 1)); }
    }
    checkPortals(o) {
      const m = o.map;
      const tx = Math.floor(o.x / TS), ty = Math.floor((o.y - 6) / TS);
      if (m.kind === 'island') {
        const mi = m.spots.mine, ca = m.spots.cave;
        if (tx === mi[0] && ty === mi[1]) { const mm = this.getMine(1); this.travel(o, mm, mm.spots.up[0], mm.spots.up[1] + 1); }
        else if (tx === ca[0] && ty === ca[1]) { const cv = this.maps.cave; this.travel(o, cv, cv.spots.ent[0], cv.spots.ent[1]); }
      } else if (m.kind === 'cave' && o.y > m.exit.y && Math.abs(o.x - m.exit.x) < 100) {
        const isl = this.maps.island;
        this.travel(o, isl, isl.spots.cave[0], isl.spots.cave[1] + 1, 'Doğu Tepesi');
      }
    }
    // Konuşma: ilk karşılaşmada tam konuşma, sonra yalnızca yeni bilgi varsa.
    // Yeni bir şey yoksa ekranı kesmeyen kısa bir balon çıkar.
    talk(o, n) {
      n.dir = dirOf(o.x - n.x, o.y - n.y);
      const met = o.met;
      const open = (lines, then) => { o.ui = { kind: 'talk', npc: n, lines, i: 0, then }; this.snd(o, 'select'); };
      if (n.role === 'shop') {
        if (!met.nuri) { met.nuri = 1; open(n.intro, 'shop'); return; }
        o.ui = { kind: 'shop', sel: 0, npc: n };
        this.snd(o, 'select');
        return;
      }
      if (n.role === 'hint') {
        const lines = this.hintLines(o), key = this.hintKey(o);
        if (!met.melek) { met.melek = key; open(n.intro.concat(lines)); return; }
        if (met.melek !== key) { met.melek = key; open(lines); return; }
        this.say(n, HINT_SHORT[key.split(',')[0]] || U.pick(n.idle));
        this.snd(o, 'pop', { p: 1.2 });
        return;
      }
      // balıkçı: balıkları alır
      const fv = this.invValue(o, true);
      let pay = 0;
      if (fv > 0) {
        pay = Math.round(fv * 1.3);
        for (const k in o.inv) if (k.startsWith('fish')) delete o.inv[k];
        o.gold += pay;
        o.score += pay;
        this.snd(o, 'cash');
        this.toast(o, '+' + pay + ' altın · balıklar satıldı', '#ffc83d', 'coin');
      }
      if (!met.hasan) { met.hasan = 1; open(pay ? n.intro.concat(['Bunlar taze. Balıklarını aldım, Nuri\'den iyi verdim: ' + pay + ' altın.']) : n.intro); return; }
      this.say(n, pay ? 'Taze bunlar! ' + pay + ' altın, hayırlı olsun.' : U.pick(n.idle));
      if (!pay) this.snd(o, 'pop', { p: 1.2 });
    }
    say(n, text, dur) { n.say = { text, t: dur || 3.4 }; }
    // bu oyuncuya söyleyecek yeni bir şeyi var mı (başında ünlem çıkar)
    npcNews(o, n) {
      if (n.role === 'shop') return !o.met.nuri;
      if (n.role === 'hint') return o.met.melek !== this.hintKey(o);
      return !o.met.hasan || this.invValue(o, true) > 0;
    }
    hintKey(o) {
      const pr = this.prog[this.key(o)];
      const miss = this.need.filter((p) => !pr[p]);
      if (!miss.length) return pr.chest && !pr.chest.done ? 'chest' : 'done';
      return miss.join(',');
    }
    hintLines(o) {
      const pr = this.prog[this.key(o)];
      const miss = this.need.filter((p) => !pr[p]);
      if (!miss.length) {
        if (pr.chest && !pr.chest.done) return ['Sandığı buldunuz demek. Köy meydanındaki ateşin yanına götürün, iki kişi taşıyınca daha çabuk olur.'];
        return ['Harita tamam. Çarpı işaretinin olduğu yeri kazın.', 'Haritayı açmak için Y tuşunu basılı tut.'];
      }
      const H = {
        forest: 'Dedem Yaşlı Çınar\'ı çok severdi. Ormanda kazılmış yerler var ama hepsi doğru değil. Madendeki eski bir notta yerini yazmış olabilir.',
        mine: 'Maden dağın eteğinde. Her katta bir kayanın altında aşağı inen merdiven saklı. En dipte Kral Balçık bekliyor, yalnız inmeyin.',
        cave: 'Ballıca Mağarası doğudaki tepenin altında. İçerisi karanlık, meşale ve İz İksiri götürün. Kapalı oda iki plakayla açılıyormuş.',
        sea: 'Batık gemi iskelenin önünde. Ambar en arkada. Havanız yetmezse biri pompada dursun ya da Nuri\'den büyük tüp alın.',
      };
      const out = [H[miss[0]]];
      if (miss.length > 1) out.push('Kalan yerler: ' + miss.map((p) => PIECE[p].where).join(', ') + '.');
      return out;
    }
    shopList(o) {
      const out = [{ k: 'sell' }];
      for (const s of SHOP) if (s.k === 'item' || s.lv === o.tools[s.k] + 1) out.push(s);
      return out;
    }
    updUI(o, c, dt) {
      const u = o.ui;
      u.t = (u.t || 0) + dt;
      const nav = () => {
        if (Math.abs(c.y) < 0.5) { o.navHeld = 0; return 0; }
        if (o.navT > 0) return 0;
        o.navT = o.navHeld ? 0.13 : 0.3;
        o.navHeld = 1;
        return c.y > 0 ? 1 : -1;
      };
      if (u.kind === 'letter' || u.kind === 'note' || u.kind === 'board') {
        if (u.t > 0.25 && (c.pressed('a') || c.pressed('b'))) { o.ui = null; this.snd(o, 'page'); }
        return;
      }
      if (u.kind === 'talk') {
        if (c.pressed('b')) { o.ui = null; this.snd(o, 'back'); return; }
        if (u.t > 0.2 && c.pressed('a')) {
          u.i++; u.t = 0; this.snd(o, 'click');
          if (u.i >= u.lines.length) o.ui = u.then === 'shop' ? { kind: 'shop', sel: 0, npc: u.npc } : null;
        }
        return;
      }
      if (u.kind === 'lift') {
        const d = nav();
        if (d) { u.sel = (u.sel + d + u.opts.length) % u.opts.length; this.snd(o, 'nav'); }
        if (c.pressed('b')) { o.ui = null; this.snd(o, 'back'); return; }
        if (c.pressed('a') && u.t > 0.15) {
          const f = u.opts[u.sel];
          o.ui = null;
          const mm = this.getMine(f);
          this.travel(o, mm, mm.spots.up[0], mm.spots.up[1] + 1);
        }
        return;
      }
      if (u.kind === 'shop') {
        const list = this.shopList(o);
        u.list = list;
        u.sel = Math.min(u.sel, list.length - 1);
        const d = nav();
        if (d) { u.sel = (u.sel + d + list.length) % list.length; this.snd(o, 'nav'); }
        if (c.pressed('b')) { o.ui = null; this.snd(o, 'back'); return; }
        if (!c.pressed('a') || u.t < 0.15) return;
        const it = list[u.sel];
        if (it.k === 'sell') {
          const v = this.invValue(o);
          if (!v) { this.snd(o, 'error'); this.toast(o, 'Satacak bir şeyin yok', '#f4ecdc'); return; }
          o.gold += v;
          o.score += v;
          o.inv = {};
          this.snd(o, 'cash');
          this.toast(o, '+' + v + ' altın', '#ffc83d', 'coin');
          return;
        }
        const price = this.priceOf(it);
        if (o.gold < price) { this.snd(o, 'error'); this.toast(o, 'Altının yetmiyor', '#ff9c7a'); return; }
        o.gold -= price;
        if (it.k === 'item') this.give(o, it.id, it.qty);
        else { o.tools[it.k] = it.lv; if (it.k === 'tank') o.o2 = this.maxO2(o); }
        this.toast(o, it.k === 'item' ? USE[it.id].n + (it.qty > 1 ? ' ×' + it.qty : '') : TOOL[it.k][it.lv], '#ffd77a', it.k === 'item' ? it.id : null);
        this.snd(o, 'cash');
      }
    }
    priceOf(it) { return it.k === 'item' ? USE[it.id].price * it.qty : it.price; }

    // ---------- harita güncellemesi ----------
    fx(m, kind, x, y, n, col) {
      const P = m.fx;
      for (let i = 0; i < n; i++) {
        if (P.length > 500) P.shift();
        const a = Math.random() * Math.PI * 2;
        const p = { x, y, vx: 0, vy: 0, life: 0.6, max: 0.6, s: 5, c: '#fff', g: 0, k: 'c', drag: 2, grow: 0 };
        if (kind === 'chip') { const s = U.rand(80, 220); p.vx = Math.cos(a) * s; p.vy = -U.rand(120, 260); p.g = 700; p.c = col === 'gem' ? '#c56cff' : col === 'copper' ? '#e08a3c' : col === 'gold' ? '#ffd23d' : col === 'iron' ? '#c9d6e8' : '#9c968a'; p.s = U.rand(4, 8); p.k = 's'; p.life = p.max = U.rand(0.5, 0.8); }
        else if (kind === 'dust') { p.vx = Math.cos(a) * U.rand(20, 60); p.vy = Math.sin(a) * U.rand(10, 30) - 20; p.c = 'rgba(200,190,170,0.6)'; p.s = U.rand(8, 14); p.life = p.max = U.rand(0.5, 0.9); p.grow = 1; }
        else if (kind === 'dirt') { const s = U.rand(60, 160); p.vx = Math.cos(a) * s; p.vy = -U.rand(100, 220); p.g = 600; p.c = U.pick(['#8a5a3b', '#6e4a30', '#a87a52']); p.s = U.rand(4, 7); p.k = 's'; }
        else if (kind === 'hit') { const s = U.rand(120, 280); p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s; p.c = U.pick(['#ffffff', '#ffd77a']); p.s = U.rand(3, 6); p.life = p.max = 0.3; p.k = 'l'; }
        else if (kind === 'goo') { const s = U.rand(60, 200); p.vx = Math.cos(a) * s; p.vy = -U.rand(60, 200); p.g = 500; p.c = col; p.s = U.rand(5, 10); p.life = p.max = U.rand(0.5, 0.9); }
        else if (kind === 'spark') { const s = U.rand(100, 240); p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - 60; p.g = 400; p.c = '#ffe08a'; p.s = 3; p.life = p.max = 0.35; p.k = 'l'; }
        else if (kind === 'leaf') { p.vx = U.rand(-60, 60); p.vy = U.rand(-90, -30); p.g = 120; p.c = U.pick(['#58a955', '#3f8d42', '#7cc35e']); p.s = U.rand(5, 8); p.k = 's'; p.life = p.max = U.rand(0.8, 1.3); p.drag = 1; }
        else if (kind === 'splash') { const s = U.rand(60, 160); p.vx = Math.cos(a) * s * 0.6; p.vy = -U.rand(120, 240); p.g = 700; p.c = U.pick(['#ffffff', '#bfe6ff']); p.s = U.rand(3, 6); }
        else if (kind === 'bubble') { p.vx = U.rand(-12, 12); p.vy = U.rand(-90, -50); p.c = 'rgba(220,245,255,0.8)'; p.s = U.rand(3, 7); p.k = 'o'; p.life = p.max = U.rand(1.2, 2); p.drag = 0.3; }
        else if (kind === 'sparkle') { const s = U.rand(60, 200); p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - 80; p.c = U.pick(['#ffd23d', '#ffffff', '#ffb347']); p.s = U.rand(3, 6); p.k = 'st'; p.life = p.max = U.rand(0.6, 1.1); p.g = 120; }
        else if (kind === 'flare') { const s = U.rand(80, 300); p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - 120; p.c = U.pick([col, '#ffffff', '#ffd23d']); p.s = U.rand(4, 7); p.k = 'st'; p.life = p.max = U.rand(0.8, 1.5); p.g = 160; }
        else if (kind === 'drip') { p.vy = 30; p.g = 900; p.c = 'rgba(190,230,255,0.85)'; p.s = 3; p.k = 'o'; p.life = p.max = 0.6; }
        P.push(p);
      }
    }
    updMap(m, dt) {
      const P = m.fx;
      let w = 0;
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        p.life -= dt;
        if (p.life <= 0) continue;
        p.vy += p.g * dt;
        const d = Math.exp(-p.drag * dt);
        p.vx *= d;
        if (!p.g) p.vy *= d;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.grow) p.s += dt * 10;
        P[w++] = p;
      }
      P.length = w;
      if (m.trails.length) {
        let k = 0;
        for (const tr of m.trails) { tr.life -= dt; if (tr.life > 0) m.trails[k++] = tr; }
        m.trails.length = k;
      }
      for (const p of m.props) if (p.shake) p.shake = Math.max(0, p.shake - dt * 4);
      if (m.gate && m.gate.open > 0 && m.gate.open < 1) m.gate.open = Math.min(1, m.gate.open + dt * 0.6);
      if (m.crops) for (const cr of m.crops.values()) cr.t = Math.min(cr.need, cr.t + dt);
      this.updItems(m, dt);
      this.updMobs(m, dt);
      if (m.kind === 'island') {
        const night = this.nightK > 0.45;
        if (night && m.mobs.filter((e) => e.night).length < Math.min(7, 2 + this.ps.length)) {
          const here = this.ps.filter((o) => o.map === m && !o.fade);
          if (here.length && Math.random() < dt * 0.5) {
            const o = U.pick(here);
            if (Math.hypot(o.x - tc(m.spots.camp[0]), o.y - tc(m.spots.camp[1])) > 520) this.spawnMob(m, 'slime', o);
          }
        }
        if (this.nightK < 0.1) for (const e of m.mobs) if (e.night && !e.dead) { e.melt = (e.melt || 0) + dt; if (e.melt > 1) e.dead = true; }
      }
      if ((m.kind === 'cave' || m.kind === 'mine') && Math.random() < dt * 1.4) {
        const here = this.ps.filter((o) => o.map === m);
        if (here.length) {
          const o = U.pick(here);
          this.fx(m, 'drip', o.x + U.rand(-400, 400), o.y + U.rand(-300, 160), 1);
          if (Math.random() < 0.5) A.play('drip', { v: 0.5, pan: this.ps.length > 1 ? (o.view.x + o.view.w / 2) / FG.W - 0.5 : 0 });
        }
      }
      if (m.schools) for (const s of m.schools) {
        s.a += dt * 0.4 * (Math.sin(this.gt * 0.3 + s.n) > 0 ? 1 : -1);
        const nx = s.x + Math.cos(s.a) * 50 * dt, ny = s.y + Math.sin(s.a) * 30 * dt;
        if (!this.blockedAt(m, nx, ny, 30, 20)) { s.x = nx; s.y = ny; } else s.a += Math.PI * 0.6;
      }
    }
    updItems(m, dt) {
      const here = this.ps.filter((o) => o.map === m && !o.fade && o.down <= 0 && !o.ui);
      let w = 0;
      for (let i = 0; i < m.items.length; i++) {
        const it = m.items[i];
        it.t += dt;
        if (it.lock) it.lock = Math.max(0, it.lock - dt);
        if (it.z > 0 || it.vz) {
          it.vz -= 900 * dt;
          it.z += it.vz * dt;
          if (it.z <= 0) { it.z = 0; it.vz = Math.abs(it.vz) > 120 ? -it.vz * 0.35 : 0; }
          const nx = it.x + it.vx * dt, ny = it.y + it.vy * dt;
          if (!this.blockedAt(m, nx, ny, 6, 4)) { it.x = nx; it.y = ny; }
          it.vx *= Math.exp(-3 * dt);
          it.vy *= Math.exp(-3 * dt);
        }
        let taken = false;
        if (!it.lock) for (const o of here) {
          const d = Math.hypot(o.x - it.x, o.y - 10 - it.y);
          if (d < (it.k === 'letter' ? 40 : 86)) {
            const k = Math.min(1, dt * Math.max(2, 10 - d / 12));
            it.x += (o.x - it.x) * k;
            it.y += (o.y - 10 - it.y) * k;
          }
          if (d < 24) {
            taken = true;
            if (it.k === 'letter') {
              o.ui = { kind: 'letter', id: it.id };
              if (!this.journal.includes(it.id)) this.journal.push(it.id);
              this.snd(o, 'letter');
            } else this.addLoot(o, it.k, it.n);
            break;
          }
        }
        if (!taken) m.items[w++] = it;
      }
      m.items.length = w;
    }
    mobMove(m, e, dx, dy) {
      const r = e.k === 'boss' ? 30 : 12;
      if (dx) { if (!this.blockedAt(m, e.x + dx, e.y, r, 8)) e.x += dx; else { e.vx = -e.vx * 0.5; e.dir = -e.dir; } }
      if (dy) { if (!this.blockedAt(m, e.x, e.y + dy, r, 8)) e.y += dy; else e.vy = -e.vy * 0.5; }
    }
    updMobs(m, dt) {
      if (!m.mobs.length) return;
      const here = this.ps.filter((o) => o.map === m && !o.fade && o.down <= 0);
      const kd = Math.exp(-6 * dt);
      for (const e of m.mobs) {
        if (e.dead) continue;
        e.t += dt;
        e.hurt = Math.max(0, e.hurt - dt);
        let tgt = null, td = e.k === 'boss' ? 900 : e.k === 'bat' ? 380 : 320;
        for (const o of here) { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < td) { td = d; tgt = o; } }
        if (e.k === 'slime' || e.k === 'boss') {
          e.hop -= dt;
          if (e.z > 0 || e.vz) {
            e.vz -= 1400 * dt;
            e.z += e.vz * dt;
            if (e.z <= 0) {
              e.z = 0; e.vz = 0; e.vx *= 0.2; e.vy *= 0.2;
              e.land = 0.3;
              if (e.k === 'boss') {
                for (const o of here) { if (Math.hypot(o.x - e.x, o.y - e.y) < 130) this.hurt(o, 1, e.x, e.y); o.shake = Math.max(o.shake, 0.5); }
                this.fx(m, 'dust', e.x, e.y, 10);
                A.play('thump', { v: 1, p: 0.6 });
              }
            }
          } else if (e.hop <= 0) {
            const sp = e.k === 'boss' ? 260 : 150;
            const a = tgt ? Math.atan2(tgt.y - e.y, tgt.x - e.x) + U.rand(-0.3, 0.3) : Math.random() * Math.PI * 2;
            e.vx = Math.cos(a) * sp;
            e.vy = Math.sin(a) * sp;
            e.vz = e.k === 'boss' ? 520 : 330;
            e.z = 1;
            e.hop = e.k === 'boss' ? U.rand(1.1, 1.8) : tgt ? U.rand(0.6, 1.1) : U.rand(1.2, 2.4);
          } else { e.vx *= kd; e.vy *= kd; }
          e.land = Math.max(0, (e.land || 0) - dt);
          if (e.k === 'boss') {
            e.spawnT -= dt;
            if (e.spawnT <= 0 && m.mobs.filter((x) => x.k === 'slime' && !x.dead).length < 5) {
              e.spawnT = 7;
              for (let k = 0; k < 2; k++) m.mobs.push({ k: 'slime', x: e.x + U.rand(-40, 40), y: e.y + U.rand(-20, 20), vx: U.rand(-200, 200), vy: U.rand(-200, 200), hp: 3, max: 3, t: 0, hop: 0.8, z: 1, vz: 300, r: 20, hurt: 0, dir: 1, col: '#c06bff', retreat: 0 });
            }
          }
        } else if (e.k === 'bat') {
          let ax = Math.cos(e.t * 2.3 + e.max) * 160, ay = Math.sin(e.t * 3.1) * 120;
          if (tgt && e.retreat <= 0) { const a = Math.atan2(tgt.y - 30 - e.y, tgt.x - e.x); ax += Math.cos(a) * 420; ay += Math.sin(a) * 420; }
          if (e.retreat > 0) { e.retreat -= dt; ax -= e.vx * 2; ay -= e.vy * 2; }
          e.vx += ax * dt;
          e.vy += ay * dt;
          const v = Math.hypot(e.vx, e.vy);
          if (v > 170) { e.vx *= 170 / v; e.vy *= 170 / v; }
          e.z = 30 + Math.sin(e.t * 9) * 6;
        } else if (e.k === 'crab') {
          if (tgt && td < 200) { const a = Math.atan2(tgt.y - e.y, tgt.x - e.x); e.vx = U.damp(e.vx, Math.cos(a) * 90, 4, dt); e.vy = U.damp(e.vy, Math.sin(a) * 60, 4, dt); }
          else { e.vx = U.damp(e.vx, e.dir * 50, 2, dt); e.vy = U.damp(e.vy, 0, 2, dt); if (Math.random() < dt * 0.4) e.dir = -e.dir; }
        } else if (e.k === 'jelly') {
          e.vy = Math.sin(e.t * 0.9 + e.max) * 40;
          e.vx = Math.cos(e.t * 0.5) * 22;
          if (tgt && td < 160) { const a = Math.atan2(tgt.y - e.y, tgt.x - e.x); e.vx += Math.cos(a) * 30; e.vy += Math.sin(a) * 30; }
        }
        this.mobMove(m, e, e.vx * dt, e.vy * dt);
        if (e.k === 'boss' && e.z > 10) continue;
        for (const o of here) {
          const rr = (e.k === 'boss' ? 56 : e.r) + 12;
          if (Math.hypot(o.x - e.x, o.y - e.y) < rr && e.z < 40) {
            if (e.k === 'bat') e.retreat = 0.9;
            if (o.inv_t <= 0 && e.k === 'jelly') o.o2 = Math.max(0, o.o2 - 4);
            this.hurt(o, 1, e.x, e.y);
          }
        }
      }
      if (m.mobs.some((e) => e.dead)) m.mobs = m.mobs.filter((e) => !e.dead);
    }
    updPump(dt) {
      const pump = this.maps.island.pump;
      const pumping = this.ps.some((o) => o.pumping);
      if (pump) pump.pumping = pumping;
      if (!pumping) return;
      for (const o of this.ps) if (o.map.kind === 'sea' && !o.fade) o.o2 = Math.min(this.maxO2(o), o.o2 + dt * 2.6);
    }
    updCaveGate() {
      const m = this.maps.cave;
      if (!m.gate || m.gate.open > 0) return;
      const onPlate = (pl) => m.props.some((p) => p.k === 'pushrock' && p.tx === pl.tx && p.ty === pl.ty) ||
        this.ps.some((o) => o.map === m && !o.fade && o.down <= 0 && Math.floor(o.x / TS) === pl.tx && Math.floor((o.y - 6) / TS) === pl.ty);
      const a = onPlate(m.plateA), b = onPlate(m.plateB);
      if ((a && !m.plateA.on) || (b && !m.plateB.on)) A.play('lock');
      m.plateA.on = a;
      m.plateB.on = b;
      if (a && b) {
        m.gate.open = 0.01;
        for (const i of [0, 1, 2]) m.block[m.gate.ty * m.w + m.gate.tx + i] = 0;
        m.gate.foot = null;
        A.play('door');
        A.play('unlock');
        for (const o of this.ps) this.toast(o, o.map === m ? 'Uzaklarda bir parmaklık indi' : 'Mağarada bir kapı açıldı', '#ffd77a');
      }
    }
    updAudio() {
      const n = this.ps.length;
      let isl = 0, cave = 0, sea = 0, beach = 0;
      for (const o of this.ps) {
        const k = o.map.kind;
        if (k === 'island') {
          isl++;
          const m = o.map, ty = Math.floor(o.y / TS), tx = Math.floor(o.x / TS);
          let near = false;
          for (let dy = -4; dy <= 4 && !near; dy += 2) for (let dx = -4; dx <= 4; dx += 2) {
            if (m.hgt[U.clamp(ty + dy, 0, m.h - 1) * m.w + U.clamp(tx + dx, 0, m.w - 1)] <= 1) { near = true; break; }
          }
          if (near) beach++;
        } else if (k === 'sea') sea++;
        else cave++;
      }
      const night = this.nightK;
      A.ambient('birds', (isl / n) * 0.22 * (1 - night));
      A.ambient('waves', 0.04 + (beach / n) * 0.3);
      A.ambient('wind', (isl / n) * 0.05 + night * 0.05);
      A.ambient('cave', (cave / n) * 0.32);
      A.ambient('deep', (sea / n) * 0.4);
      const sf = sea / n;
      A.setMuffle(sf >= 0.5 ? sf * 0.9 : 0);
      A.setReverb((cave / n) * 0.9);
    }

    finish() {
      if (this.done) return;
      this.done = true;
      A.stopAmbient();
      A.setMuffle(0);
      A.setReverb(0);
      const res = { scores: this.ps.map((o) => o.score), display: this.ps.map((o) => o.score + ' puan') };
      if (this.team) {
        const ts = {};
        for (const o of this.ps) ts[o.p.team] = (ts[o.p.team] || 0) + o.score;
        if (this.winner && this.winner !== 'all') ts[this.winner] = (ts[this.winner] || 0) + 500;
        res.teamScores = this.ctx.teams.map((t) => ts[t.id] || 0);
        res.teamDisplay = res.teamScores.map((v) => v + ' puan');
      }
      res.headline = this.winner ? 'Hazine köy meydanına ulaştı' : 'Süre doldu, hazine yerinde kaldı';
      this.ctx.end(res);
    }
    destroy() {
      A.stopAmbient();
      A.setMuffle(0);
      A.setReverb(0);
      for (const m of [this.maps.island, this.maps.cave, this.maps.sea].concat(Object.values(this.mines))) Wd.freeChunks(m);
    }
    devStage(name) {
      this.devSafe = true;
      for (const p of this.ps) p.ui = null;
      const go = (map, tx, ty) => {
        for (const p of this.ps) {
          const at = this.nearFree(map, tx + p.i, ty);
          p.map = map; p.x = tc(at[0]); p.y = tc(at[1]); p.fade = null;
          this.camera(p, 0, true);
        }
      };
      const isl = this.maps.island;
      if (name === 'cave') go(this.maps.cave, this.maps.cave.spots.hall[0], this.maps.cave.spots.hall[1]);
      else if (name === 'crystal') go(this.maps.cave, this.maps.cave.spots.crystal[0], this.maps.cave.spots.crystal[1]);
      else if (name === 'sea') go(this.maps.sea, 30, 14);
      else if (name === 'ship') go(this.maps.sea, 37, 28);
      else if (name === 'mine') { const m = this.getMine(3); go(m, m.spots.up[0], m.spots.up[1] + 1); }
      else if (name === 'boss') { const m = this.getMine(this.depth); go(m, m.spots.up[0] + 3, m.spots.up[1] + 3); }
      else if (name === 'night') { this.dayT = DAY * 0.86; this.devFreeze = true; }
      else if (name === 'dusk') { this.dayT = DAY * 0.66; this.devFreeze = true; go(isl, isl.spots.light[0] + 2, isl.spots.light[1] - 1); }
      else if (name === 'forest') go(isl, isl.spots.oldtree[0] + 1, isl.spots.oldtree[1] + 2);
      else if (name === 'pier') go(isl, isl.spots.pier[0], isl.spots.pier[1] - 3);
      else if (name === 'mtn') go(isl, isl.spots.mine[0], isl.spots.mine[1] + 2);
      else if (name === 'shop') { go(isl, 44, 36); this.ps[0].ui = { kind: 'shop', sel: 2, npc: this.npcs[0] }; }
      else if (name === 'board') { go(isl, 37, 30); this.prog[this.keys[0]].forest = true; this.ps[0].ui = { kind: 'board' }; }
      else if (name === 'letter') { for (const p of this.ps) p.ui = { kind: 'letter', id: 'intro' }; }
      else if (name === 'talk') { go(isl, 44, 36); this.ps[0].ui = { kind: 'talk', npc: this.npcs[1], lines: this.hintLines(this.ps[0]), i: 0 }; }
      else if (name === 'trail' || name === 'trailn') {
        // ayak izi ve konuşma balonu: oyuncu 1 köyde iz bırakarak yürümüş, Nuri konuşuyor
        if (name === 'trailn') { this.dayT = DAY * 0.86; this.devFreeze = true; }
        const st = this.npcs[0];
        go(isl, Math.round(st.x / TS) - 2, Math.round(st.y / TS) + 3);
        const o = this.ps[0];
        o.trailT = 60;
        let x = o.x - 260, y = o.y + 120, step = 1;
        for (let i = 0; i < 18; i++) {
          const a = -0.5 + Math.sin(i * 0.4) * 0.3;
          x += Math.cos(a) * 34; y += Math.sin(a) * 34; step = -step;
          isl.trails.push({ x: x + Math.cos(a + Math.PI / 2) * 7 * step, y: y + Math.sin(a + Math.PI / 2) * 5 * step, a, c: o.p.color, life: 150, n: i });
        }
        o.x = x + 10; o.y = y; o.anim.dir = 'right'; o.anim.face = null;
        C.step(o.anim, 100, -60, 0.5, 220, -0.55);
        this.camera(o, 0, true);
        this.say(st, 'Mantar getirene iyi fiyat veririm.', 99);
        if (this.ps[1]) { const p1 = this.ps[1]; p1.x = st.x - 150; p1.y = st.y + 120; p1.anim.face = null; C.step(p1.anim, -60, 80, 0.5, 220, Math.atan2(80, -60)); this.camera(p1, 0, true); }
      }
    }
  }

  Object.assign(Island, { LOOT, USE, TOOL, PIECE, LETTERS, DAY, dirOf });
  FG.IslandGame = Island;

  FG.Games.add({
    id: 'island',
    name: 'Hazine Adası',
    icon: '',
    color: '#2fa36b',
    color2: '#0b3d2e',
    tag: 'Macera',
    split: true,
    desc: 'Ekran bölünür, herkes adayı kendi gezer. Kaptan Rıza\'nın haritası dört parçaya ayrılmış: madenin dibinde, Ballıca Mağarası\'nda, batık gemide ve Yaşlı Çınar\'ın yanında. Parçaları bulun, hazineyi kazıp köy meydanına taşıyın.',
    rules: [
      'Kaya kır, balık tut, mantar topla. Nuri Usta\'ya sat, daha iyi alet al.',
      'Biri iskeledeki pompada durursa dalgıçların havası dolar.',
      'Bayılan arkadaşının yanında A\'yı basılı tut, onu kaldır.',
      'İz İksiri ve Meşale karanlıkta yol gösterir.',
    ],
    lengths: { short: '12 dk · 2 parça', normal: '24 dk · 4 parça', long: '36 dk · derin maden' },
    controls: [['move', 'Yürü'], ['a', 'Konuş, Kaz, Vur'], ['b', 'Basılı Tut: Koş'], ['x', 'Eşyayı Kullan'], ['y', 'Eşya Değiştir · Basılı Tut: Harita']],
    modes: { ffa: 'Herkes aynı hazinenin peşinde, sıralamayı kazandığın altın belirler', team: 'Her takım kendi haritasını tamamlar, sandığı önce getiren kazanır' },
    minPlayers: 1,
    music: 'adventure',
    create: (ctx) => new Island(ctx),
  });
})();
