/* Mutfak Kaosu: oyun çekirdeği. Gün saati, müşteriler, oyuncular, istasyonlar, tedarik, kayıt */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, C = FG.Char;
  const K = FG.K, D = K.D, G = K.G;
  const TS = D.TS, W = 1920;
  const { GW, tc, tileOf, areaAt, QUEUE, ENTRY } = G;
  const tr = tc;
  // 0. seviyede (dükkanın ilk aletleriyle) süreler, saniye. Geliştirmeler bunları kısaltır (D.EFF).
  const CHOP_T = 2.6, COOK_T = 10, BURN_T = 21, FRY_T = 8, FRY_BURN = 16.5, SOUP_T = 14, WASH_T = 2, POUR_T = 1.3, WIPE_T = 1.3, RINSE_T = 1.4, BAKE_T = 11, BAKE_BURN = 24;
  const CHEF_ONLY = new Set(['board', 'stove', 'fryer', 'oven', 'pot', 'sink', 'dishwasher', 'rack', 'pc', 'crate', 'trash', 'pack']);
  const WAITER_ONLY = new Set(['glass', 'ayran', 'lemon', 'tea', 'fridge', 'cabinet', 'phone']);
  const NUM = new Intl.NumberFormat('tr-TR');
  const SPS = ['cat', 'bear', 'bunny', 'fox', 'frog', 'mouse', 'dog', 'chick', 'penguin', 'panda'];
  const COLS = ['#c47f5a', '#8f9bb3', '#a3b86c', '#d9a441', '#9a7bb5', '#6aa6a0', '#c96f7a', '#7d8fa8', '#b5a27a', '#d08c60'];
  const HATS = ['none', 'none', 'none', 'beanie', 'cap', 'glasses', 'tophat', 'flower', 'bow', 'phones', 'kasket'];
  // hızlı modlarda gün → hikayedeki karşılığı (menü ve açılan şeyler)
  const QUICK = { short: [6, 14], normal: [3, 8, 14, 22], long: [2, 5, 10, 15, 20, 26, 34] };

  // =========================================================
  // Sesli anonslar: öncelikli kuyruk. Önemsiz anons sırada en fazla birkaç saniye bekler, sonra düşer.
  // =========================================================
  const Voice = {
    buf: null, loading: false, endAt: 0, cd: {}, q: [], gain: null,
    level() { const S = FG.State; return (S && S.settings && S.settings.voice) || 'full'; },
    has(id) { return !!(this.buf && this.buf[id]); },
    init() {
      if (this.buf || this.loading) return;
      this.loading = true;
      const go = () => {
        const VD = FG.KitchenVoiceData;
        if (!VD || !A.ctx) { this.loading = false; return; }
        const buf = {};
        for (const k in VD) {
          const bin = atob(VD[k]);
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          A.ctx.decodeAudioData(u8.buffer).then((b) => { buf[k] = b; }, () => {});
        }
        this.buf = buf;
        this.loading = false;
      };
      if (FG.KitchenVoiceData) { go(); return; }
      if (!A.ctx) { this.loading = false; return; }
      const sc = document.createElement('script');
      sc.src = 'js/games/kitchen-voice.js?v=10';
      sc.onload = go;
      sc.onerror = () => { this.loading = false; this.failed = true; };
      document.head.appendChild(sc);
    },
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
      if (o.key) this.cd[o.key] = now + (o.cd || 4);
      const item = { list, prio: !!o.prio, exp: now + (o.prio ? 9 : 3.5), gap: o.gap || 0 };
      if (item.prio) {
        let i = 0;
        while (i < this.q.length && this.q[i].prio) i++;
        this.q.splice(i, 0, item);
      } else {
        if (this.q.length >= 4) this.q.splice(this.q.findIndex((x) => !x.prio), 1);
        this.q.push(item);
      }
      this.pump();
      return true;
    },
    pump() {
      if (!this.q.length || !A.ctx) return;
      const now = A.ctx.currentTime;
      if (this.endAt - now > 0.12) return;
      while (this.q.length && this.q[0].exp < now) this.q.shift();
      const it = this.q.shift();
      if (!it) return;
      if (!this.gain) { this.gain = A.ctx.createGain(); this.gain.gain.value = 1; this.gain.connect(A.voiceBus || A.sfxBus); }
      let t = Math.max(now + 0.03, this.endAt + 0.08);
      const t0 = t;
      for (const b of it.list) {
        const src = A.ctx.createBufferSource();
        src.buffer = b;
        src.connect(this.gain);
        src.start(t);
        t += b.duration - 0.1 + it.gap;
      }
      this.endAt = t;
      if (A.duckFor) A.duckFor(t - t0 + 0.15);
    },
  };
  K.Voice = Voice;
  FG.VoiceTest = () => {
    Voice.init();
    const go = () => Voice.say(['yeni_siparis', 'masa_3', 'n2', 'd_burger', 'n1', 'd_ayran'], { prio: true, gap: -0.03 });
    if (Voice.buf && Object.keys(Voice.buf).length > 10) go();
    else setTimeout(go, 900);
  };

  // =========================================================
  // Oyun
  // =========================================================
  class Kitchen {
    constructor(ctx) {
      this.ctx = ctx;
      this.story = ctx.len === 'story';
      const L = { short: [2, 210], normal: [4, 230], long: [7, 250], story: [9999, 300] }[ctx.len] || [4, 230];
      this.days = L[0];
      this.dayLen = L[1];
      this.day = 0;
      this.money = this.story ? 75000 : 40000;
      this.earned = 0;
      this.rep = 4;
      this.gt = 0;
      this.frame = 0;
      this.name = 'Fred Lokantası';
      this.created = Date.now();
      this.totalServed = 0;
      this.up = {};
      this.inv = {};
      this.cos = { floor: 'parke', wall: 'krem', table: 'kareli', owned: ['parke', 'krem', 'kareli'], posters: [] };
      this.outfits = {};
      this.staff = [];
      this.applicants = [];
      this.layout = {};
      this.kit = [];
      this.radio = 'fred';
      this.plat = {};
      this.reviews = [];
      this.history = [];
      this.pts = {};
      this.stats = {};
      ctx.players.forEach((p, i) => { this.pts[p.slot] = 0; this.stats[p.slot] = { served: 0, cooked: 0, washed: 0 }; this.outfits[p.slot] = D.defaultOutfit(i); });
      this.fillStock(true);
      this.players = ctx.players.map((p) => ({ p, x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 1, role: 'chef', hold: null, anim: { dir: 'down' }, say: null, sayT: 0, sayCD: 0, work: 0, changeT: 0, lead: null, target: null, pushT: 0, portT: 0, tp: 0, working: false, pc: null, yT: 0, energy: 1, smoke: null }));
      const nW = Math.floor(this.players.length / 2);
      for (let i = 0; i < nW; i++) this.players[this.players.length - 1 - i].role = 'waiter';
      this.groups = [];
      this.tickets = [];
      this.bots = [];
      this.workers = [];
      this.walkers = [];
      this.couriers = [];
      this.trips = [];
      this.online = [];
      this.deliveries = {};
      this.custId = 0;
      this.ticketId = 0;
      this.orderNo = 100;
      this.newTicket = null;
      this.book = 0;
      this.flash = null;
      this.said = {};
      this.sel = 0;
      this.openH = D.OPEN_H;
      this.closeH = D.CLOSE_H;
      this.lastSeat = D.lastSeat(this.closeH);
      this.clock = this.openH;
      this.save = this.story ? K.loadSave() : null;
      Voice.init();
      if (this.story) {
        this.phase = this.save ? 'title' : 'naming';
        this.phaseT = 0;
        this.confirmNew = false;
        this.initNaming();
        this.buildWorld();
        this.placePlayers();
        // ilk kez hikaye modunu açanlar önce fragmanı izler
        if (!this.save && !this.filmSeen()) this.startFilm('naming');
      } else {
        this.quickUnlocks(1);
        this.pickRoles();
      }
      this.noCount = true;
    }
    fmt(v) { return NUM.format(Math.round(v)) + ' ₺'; }
    give(slot, v) { if (slot != null && this.pts[slot] != null) this.pts[slot] += v; }
    giveSet(set, v) { if (set) set.forEach((s) => this.give(s, v)); }
    pan(o) { return U.clamp(((o.x % (30 * TS)) - W / 2) / (W / 2), -1, 1); }
    get menuDay() { return this.story ? this.day : (QUICK[this.ctx.len] || QUICK.normal)[Math.max(0, this.day - 1)] || 40; }
    // menüye giriş günü: hikayede kısa takvim (D.STORY_DAY), hızlı modlarda kendi günü
    rday(x, id) { return this.story ? D.STORY_DAY[id] || x.day : x.day; }
    // hikayede aleti isteyen yemek gün beklemez, alet alınınca girer
    onMenu(x, id, md) {
      if (this.story && x.need) return this.lv(x.need) >= 1;
      return this.rday(x, id) <= md && (!x.need || this.lv(x.need) >= 1);
    }
    menuAll() {
      const md = Math.max(1, this.menuDay);
      return D.RECIPES.filter((r) => this.onMenu(r, r.id, md));
    }
    get menu() { return this.menuAll(); }
    get drinks() {
      const md = Math.max(1, this.menuDay);
      return D.DRINK_ORDER.filter((k) => this.onMenu(D.DRINKS[k], k, md));
    }
    // hızlı modlarda o günün menüsünün gerektirdiği donanım hazır gelir
    quickUnlocks(day) {
      const md = (QUICK[this.ctx.len] || QUICK.normal)[day - 1] || 40;
      const need = (id, lv) => { if ((this.up[id] | 0) < lv) this.up[id] = lv; };
      need('plates', Math.min(6, 1 + day));
      need('stove', md >= 8 ? 2 : 1);
      if (md >= 5) need('fridge', 1);
      if (md >= 8) { need('oven', 1); need('tea', 1); }
      if (md >= 14) { need('tables0', 2); need('dishwasher', 1); }
      if (md >= 20) { need('p_ys', 1); need('shelf', 1); need('phone', 1); }
      if (md >= 26) { need('tables0', 4); need('p_getir', 1); }
    }

    // ---------- stok ----------
    capOf(kind) {
      if (D.ING[kind]) return D.crateCap(this.lv('depot'));
      const st = D.STOCK[kind];
      if (!st) return 0;
      if (['cola', 'gazoz', 'water', 'salgam', 'salgamA', 'soda'].includes(kind)) return D.fridgeCap(this.lv('fridge'));
      return D.crateCap(this.lv('depot'));
    }
    fillStock(full) {
      for (const k of D.CRATE_ORDER) if (this.inv[k] == null || full) this.inv[k] = Math.min(this.capOf(k), 10);
      for (const k in D.STOCK) if (this.inv[k] == null || full) this.inv[k] = Math.min(this.capOf(k), 8);
    }
    stockOf(kind) { return (this.inv[kind] | 0) + this.pendingOf(kind); }
    pendingOf(kind) {
      let n = 0;
      for (const id in this.deliveries) n += this.deliveries[id].items[kind] || 0;
      for (const w of this.walkers) if (w.items) n += w.items[kind] || 0;
      return n;
    }
    supOf(kind) { return (D.ING[kind] || D.STOCK[kind]).sup; }
    unitOf(kind) { return (D.ING[kind] || D.STOCK[kind]).unit; }
    packOf(kind) { return (D.ING[kind] || D.STOCK[kind]).pack; }
    nameOf(kind) { return (D.ING[kind] || D.STOCK[kind]).n; }
    // menünün o an ihtiyaç duyduğu stok kalemleri
    neededKinds() {
      const set = this.usedKinds();
      for (const id of this.drinks) set.add(D.DRINKS[id].stock);
      return [...set];
    }
    order(kind, o, auto, n) {
      const room = this.capOf(kind) - this.stockOf(kind);
      if (room <= 0) { if (o) { this.pcMsg(o, 'Depo dolu, yer yok'); A.play('error'); } return false; }
      const units = Math.min(n || this.packOf(kind), room);
      const price = units * this.unitOf(kind);
      if (this.money < price) {
        if (o) { this.pcMsg(o, 'Kasada yeterli para yok'); A.play('error'); Voice.say(['para_yok'], { key: 'para', cd: 5 }); }
        return false;
      }
      this.money -= price;
      if (this.dayStats) this.dayStats.spent += price;
      const sup = this.supOf(kind);
      if (this.phase === 'service' || this.phase === 'closing' || this.phase === 'intro') {
        let d = this.deliveries[sup];
        if (!d) {
          const late = this.event && this.event.id === 'late' ? 2 : 1;
          d = this.deliveries[sup] = { sup, eta: D.SUP[sup].eta * late, items: {} };
          Voice.say(['tedarik_yolda'], { key: 'deliv', cd: 8 });
        }
        d.items[kind] = (d.items[kind] || 0) + units;
      } else this.inv[kind] = (this.inv[kind] | 0) + units; // gün arasında verilen sipariş sabah kapıda
      const c = this.crateOf[kind];
      if (c) c.warned = 0;
      A.play('register', { p: 1.1 });
      if (auto && c) FX.float('Otomatik sipariş: ' + this.nameOf(kind), tc(c.x), tc(c.y) - 46, { color: '#7dffb0', size: 20 });
      if (o) this.pcMsg(o, units + ' ' + this.nameOf(kind) + ' · ' + this.fmt(price), true);
      return true;
    }

    // ---------- günler ----------
    placePlayers() {
      const ks = G.AREAS[0];
      const chefSp = [[3, 2], [10, 2], [3, 9], [10, 9]], wSp = ks.waiterSpawns;
      let wi = 0, ci = 0;
      for (const o of this.players) {
        const sp = o.role === 'waiter' ? wSp[wi++ % wSp.length] : chefSp[ci++ % chefSp.length];
        o.x = tc(ks.gx + sp[0]); o.y = tr(sp[1]); o.vx = 0; o.vy = 0;
        o.anim.dir = 'down'; o.fx = 0; o.fy = 1;
      }
    }
    startDay() {
      this.day++;
      if (!this.story) this.quickUnlocks(this.day);
      this.clock = this.openH;
      this.spawnAcc = 0.9; // ilk masa kapı açılınca birkaç saniyede gelir
      this.dayStats = { served: 0, angry: 0, tips: 0, sales: 0, income: 0, spent: 0, stain: 0, online: 0, onlineGross: 0, onlineFee: 0, phone: 0, missed: 0, cancel: 0, wait: 0, smell: 0, slack: 0, critic: 0 };
      this.dayFailed = false;
      this.event = this.pickEvent();
      this.buildWorld();
      for (const s of this.stations) { s.item = null; this.initStation(s); }
      const plates = D.plateCount(this.lv('plates'));
      const per = Math.floor(plates / this.racks.length);
      this.racks.forEach((r, i) => (r.clean = per + (i < plates % this.racks.length ? 1 : 0)));
      this.groups = [];
      this.tickets = [];
      this.online = [];
      this.couriers = [];
      this.trips = [];
      this.walkers = [];
      this.deliveries = {};
      this.newTicket = null;
      this.ring = null;
      for (const o of this.players) { o.hold = null; o.lead = null; o.work = 0; o.pc = null; o.working = false; o.energy = 1; o.smoke = null; o.pin = false; o.bookOn = false; o.book = 0; if (o.baseRole) o.role = o.baseRole; }
      this.placePlayers();
      this.makeBots();
      this.makeWorkers();
      this.computeViews();
      this.goal = this.story ? { n: Math.min(90, 14 + this.day * 2), bonus: 2500 + Math.min(this.day, 60) * 350, done: false } : null;
      this.introSub = this.dayLine();
      let tour = false;
      if (this.day === 1) {
        if (this.story) tour = !!this.newShop;
        else { try { tour = !localStorage.getItem(D.TOUR_KEY); } catch (e) { tour = false; } }
      }
      this.tourI = 0;
      this.tourT = 0;
      this.phase = tour ? 'tour' : 'intro';
      this.phaseT = 0;
      this.said = {};
      this.sel = 0;
    }
    pickEvent() {
      if (!this.story || this.day < 6 || Math.random() > 0.38) return null;
      const list = D.EVENTS.filter((e) => !(e.id === 'rain' && !this.areaOpen(1) && !this.platformsOn().length));
      let x = Math.random() * list.reduce((a, e) => a + e.w, 0);
      for (const e of list) { x -= e.w; if (x <= 0) return e; }
      return null;
    }
    chapter() {
      let ch = D.CHAPTERS[0];
      for (const c of D.CHAPTERS) if (this.day >= c.from) ch = c;
      return ch;
    }
    dayLine() {
      const fresh = D.RECIPES.filter((r) => !(this.story && r.need) && this.rday(r, r.id) === this.menuDay && (!r.need || this.lv(r.need) >= 1)).map((r) => r.n)
        .concat(D.DRINK_ORDER.filter((k) => !(this.story && D.DRINKS[k].need) && this.rday(D.DRINKS[k], k) === this.menuDay && (!D.DRINKS[k].need || this.lv(D.DRINKS[k].need) >= 1)).map((k) => D.DRINKS[k].n));
      if (this.event) return this.event.n + ': ' + this.event.d;
      if (this.story) {
        const ch = this.chapter();
        const i = this.day - ch.from;
        if (i < ch.lines.length) return ch.lines[i];
        return fresh.length ? 'Menüye eklendi: ' + fresh.join(', ') : D.DAY_LINES[this.day % D.DAY_LINES.length];
      }
      if (this.day === 1) return 'Menüde ' + this.menu.slice(0, 4).map((r) => r.n).join(', ') + ' var';
      return fresh.length ? 'Menüye eklendi: ' + fresh.join(', ') : 'Bugün kapı hiç durmayacak';
    }
    // günü kapat: masadaki paralar toplanır, giderler düşülür, yorumlar yazılır
    endDay(early) {
      for (const t of this.tables) if (t.coins) { this.money += t.coins; this.earned += t.coins; this.dayStats.income += t.coins; t.coins = 0; }
      for (const gr of this.groups) if (gr.state !== 'leave' && gr.state !== 'angry') this.custLeaveAll(gr, false);
      for (const o of this.players) { o.lead = null; o.working = false; o.pc = null; }
      for (const id in this.deliveries) { const d = this.deliveries[id]; for (const k in d.items) this.inv[k] = Math.min(this.capOf(k), (this.inv[k] | 0) + d.items[k]); }
      this.deliveries = {};
      for (const w of this.walkers) if (w.items) for (const k in w.items) this.inv[k] = Math.min(this.capOf(k), (this.inv[k] | 0) + w.items[k]);
      this.walkers = [];
      this.newTicket = null;
      this.ring = null;
      this.dayFailed = !!early;
      const ds = this.dayStats;
      // giderler
      const rent = D.RENT[0] + [1, 2, 3].reduce((a, i) => a + (this.lv(D.AREA_UP[i]) ? D.RENT[i] : 0), 0);
      // uzun açık kalan dükkanın faturası ve mesaisi de uzun olur
      const hrs = this.closeH - this.openH, over = Math.max(1, hrs / 12);
      const bills = this.billsFor(hrs);
      const wages = this.staff.reduce((a, s) => a + Math.round((s.wage / 30) * over), 0) + this.lv('courier') * D.COURIER_WAGE;
      const nBot = (id) => (this.lv(id) ? (id === 'chopbot' ? 1 : D.botCount(id, this.lv(id), this.lv(id + '_n'))) : 0);
      const robots = ['waiterbot', 'cleanbot', 'dishbot', 'chopbot'].reduce((a, id) => a + nBot(id) * (180 + this.lv(id) * 25), 0);
      ds.rent = rent; ds.bills = bills; ds.wages = wages; ds.robots = robots;
      this.money -= rent + bills + wages + robots;
      if (this.goal && !early && ds.served >= this.goal.n) {
        this.goal.done = true;
        this.money += this.goal.bonus;
        this.earned += this.goal.bonus;
      }
      ds.net = ds.income + ds.onlineGross - ds.onlineFee - ds.spent - rent - bills - wages - robots + (this.goal && this.goal.done ? this.goal.bonus : 0);
      if (this.story && early) this.rep = Math.max(this.rep, 1.5);
      this.dayReviews();
      this.history.push({ d: this.day, net: Math.round(ds.net), served: ds.served, rep: Math.round(this.rep * 10) / 10 });
      if (this.history.length > 30) this.history.shift();
      this.staffDayEnd();
      ds.event = this.event;
      this.hype = this.event && this.event.id === 'influencer' && !ds.angry && ds.served >= 10 ? 1.3 : 1;
      this.event = null;
      this.keepSt = {};
      for (const s of this.stations) if (s.type === 'cabinet') this.keepSt[s.y * GW + s.x] = s;
      this.phase = 'summary';
      this.phaseT = 0;
      this.sel = 0;
      const last = !this.story && this.day >= this.days;
      this.writeStory();
      Voice.say(['gun_bitti'], { prio: true });
      if (this.goal && this.goal.done) Voice.say(['hedef_tamam'], { prio: true });
      if (last) { A.play('win'); this.finishGame(false); }
      else A.play('solved');
    }
    dayReviews() {
      const ds = this.dayStats, R = D.REVIEWS;
      const add = (list, stars) => this.reviews.unshift({ d: this.day, text: U.pick(list), stars, who: U.pick(D.FIRST) + ' ' + U.pick(D.LAST)[0] + '.' });
      if (ds.served >= 6) add(R.great, ds.angry ? 4 : 5);
      if (ds.wait > ds.served * 0.3) add(R.slow, 3);
      if (ds.stain + ds.smell > 2) add(R.dirty, 2);
      if (ds.angry > 1) add(R.angry, 1);
      if (ds.online) add(R.online.slice(ds.cancel ? 1 : 0, ds.cancel ? 2 : 1), ds.cancel ? 2 : 5);
      if (this.reviews.length > 24) this.reviews.length = 24;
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
        : closed ? 'Lokanta ' + this.day + '. gün kapandı. Toplam ciro: ' + this.fmt(this.earned) : this.days + ' günde kasaya ' + this.fmt(this.earned) + ' girdi';
      const res = { scores, display, headline };
      if (this.ctx.mode === 'team') {
        res.teamScores = {};
        this.ctx.teams.forEach((t) => (res.teamScores[t.id] = t.members.reduce((a, m) => a + Math.round(this.pts[m.slot] || 0), 0)));
      }
      this.endT = closed ? 2.8 : 3.4;
      this.endMax = this.endT;
      this.result = res;
    }

    // ---------- kayıt ----------
    loadStory(d) {
      this.name = d.name;
      this.day = Math.max(0, (d.day | 0) - 1);
      this.money = +d.money || 0;
      this.earned = Math.max(0, +d.earned || 0);
      this.rep = U.clamp(d.rep == null ? 4 : +d.rep, 1, 5);
      this.totalServed = d.served | 0;
      this.created = d.created || Date.now();
      this.up = {};
      for (const id in d.up || {}) if (D.UPG[id]) this.up[id] = U.clamp(d.up[id] | 0, 0, D.UPG[id].max);
      this.inv = {};
      this.fillStock(true);
      for (const k in d.inv || {}) if (this.inv[k] != null) this.inv[k] = U.clamp(d.inv[k] | 0, 0, this.capOf(k));
      if (d.cos) this.cos = Object.assign(this.cos, d.cos);
      if (d.outfits) for (const k in d.outfits) if (this.outfits[k]) this.outfits[k] = Object.assign(this.outfits[k], d.outfits[k]);
      this.staff = (d.staff || []).filter((s) => D.ROLES[s.role]);
      // masa düzeni: bozuk satırlar ayıklanır, sığmayan masa en yakın boş yere taşınır (düzenin tamamı silinmez)
      this.layout = {};
      for (const a in d.layout || {}) {
        const list = Array.isArray(d.layout[a]) ? d.layout[a].filter((q) => Array.isArray(q) && q.length === 3 && Number.isInteger(q[0]) && Number.isInteger(q[1]) && (q[2] === 2 || q[2] === 4)) : [];
        if (G.AREAS[+a] && list.length) this.layout[a] = list.map((q) => q.slice());
      }
      this.fixLayouts();
      this.plat = d.plat || {};
      this.reviews = d.reviews || [];
      this.history = d.history || [];
      this.staffId = d.staffId || this.staff.length;
      if (Array.isArray(d.hours)) this.setHours(d.hours[0], d.hours[1]);
      this.kit = Array.isArray(d.kit) ? d.kit.filter((q) => Array.isArray(q) && q.length === 4) : [];
      this.radio = D.RID_RADIO[d.radio] ? d.radio : 'fred';
    }
    billsFor(hrs) {
      const nSt = this.stations.filter((s) => ['stove', 'fryer', 'oven', 'pot', 'dishwasher', 'fridge', 'tea', 'ayran', 'lemon'].includes(s.type)).length;
      return Math.round(((D.BILLS + nSt * D.BILL_PER_STATION) * hrs) / 12);
    }
    setHours(open, close) {
      this.openH = D.OPEN_OPTS.includes(+open) ? +open : D.OPEN_H;
      this.closeH = D.CLOSE_OPTS.includes(+close) ? +close : D.CLOSE_H;
      this.lastSeat = D.lastSeat(this.closeH);
    }
    writeStory() {
      if (!this.story) return;
      K.writeSave({
        v: 2, name: this.name, day: this.day + 1, money: Math.round(this.money), earned: Math.round(this.earned), rep: Math.round(this.rep * 100) / 100,
        up: this.up, inv: this.inv, cos: this.cos, outfits: this.outfits, staff: this.staff, staffId: this.staffId | 0, layout: this.layout, plat: this.plat,
        reviews: this.reviews.slice(0, 24), history: this.history.slice(-30), served: this.totalServed, created: this.created, last: Date.now(),
        hours: [this.openH, this.closeH], kit: this.kit || [], radio: this.radio || 'fred',
      });
    }

    // ---------- müşteriler ----------
    groupSize() {
      const fam = this.event && this.event.id === 'family';
      const r = Math.random();
      const md = this.menuDay;
      let n = fam ? (r < 0.15 ? 2 : r < 0.45 ? 3 : 4) : r < 0.4 ? 1 : r < 0.82 ? 2 : md >= 3 ? (r < 0.93 ? 3 : 4) : 2;
      const maxSeats = this.tables.reduce((a, t) => Math.max(a, t.seats), 1);
      return Math.min(n, maxSeats);
    }
    spawnGroup() {
      const qn = this.groups.filter((g) => g.state === 'queue' || g.state === 'arrive' || g.state === 'back').length;
      if (qn >= QUEUE.length) return false;
      const n = this.groupSize();
      const menu = this.menu, drinks = this.drinks;
      const gr = { id: ++this.custId, state: 'arrive', members: [], pat: 1, table: null, leader: null, t: 0, warned: false, say: null, stink: 0 };
      if (this.event && this.event.id === 'critic' && !this.said.critic && Math.random() < 0.3) { gr.critic = true; this.said.critic = true; }
      for (let i = 0; i < n; i++) {
        gr.members.push({
          look: { sp: U.pick(SPS), hat: gr.critic && !i ? 'tophat' : U.pick(HATS), color: U.pick(COLS) },
          x: tc(ENTRY[i % 2][0]) + U.rand(-8, 8), y: tr(ENTRY[0][1]) + 20 + i * 12, anim: { dir: 'up' }, path: null, pathT: 0,
          state: 'walk', seat: -1, food: this.pickFood(menu), drink: this.pickDrink(drinks),
          gotFood: false, gotDrink: false, eatT: 0, done: false, seed: Math.random() * 9, voice: Math.random() < 0.5 ? 'm' : 'f',
        });
      }
      this.groups.push(gr);
      A.play('doorbell');
      Voice.say([Math.random() < 0.6 ? 'musteri_geldi' : 'musteri_geldi2'], { key: 'arrive', cd: 7 });
      if (qn + 1 >= 3) Voice.say(['sira_var'], { key: 'queue', cd: 25 });
      return true;
    }
    canMake(r) {
      if (r.base) return this.stockOf(r.base) > 0 && r.top.every((k) => this.stockOf(k) > 0);
      return r.parts.every((k) => (k === 'soup_t' ? this.stockOf('tomato') >= 2 || this.potReady('soup_t') : k === 'soup_m' ? this.stockOf('lentil') >= 2 || this.potReady('soup_m') : this.stockOf(k) > 0));
    }
    potReady(kind) { return this.stations.some((s) => s.type === 'pot' && s.kind === kind && (s.portions > 0 || s.n >= 2)); }
    // stokta olmayan yemek daha az istenir: malzeme bitince lokanta kilitlenmesin
    pickFood(menu) {
      const w = menu.map((r) => (this.canMake(r) ? 1 : 0.1) * (this.rday(r, r.id) >= this.menuDay - 2 ? 1.25 : 1));
      let x = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < menu.length; i++) { x -= w[i]; if (x <= 0) return menu[i].id; }
      return menu[menu.length - 1].id;
    }
    pickDrink(drinks) {
      if (!drinks.length || Math.random() > 0.58) return null;
      const ok = drinks.filter((k) => (this.inv[D.DRINKS[k].stock] | 0) > 0);
      return ok.length ? U.pick(ok) : null;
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
      const ins = this.event && this.event.id === 'inspect' ? 3 : 1;
      if (tb.stain) { txt = 'Iyy, masa pis!'; pen = 0.3; rp = 0.12 * ins; key = 'iyy'; }
      else if (tb.qual === 'smelly') { txt = 'Öğğ, bu ne koku?'; pen = 0.25; rp = 0.1 * ins; key = 'ogg'; gr.stink = 4; this.dayStats.smell++; }
      else if (tb.qual === 'dry') { txt = 'Masa yapış yapış...'; pen = 0.1; rp = 0.03 * ins; key = 'yapis'; }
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
    // uygun boş masa yoksa grubu almaya izin verme: garsonun elinde kalmasın
    seatProblem(gr, o) {
      const n = gr.members.length;
      const free = this.tables.filter((t) => !t.group && !t.dirty && !t.coins && !t.claim).map((t) => t.seats).sort((a, b) => a - b);
      // personel ve robotlar götürdükleri masayı ayırır; oyuncuların götürdüğü gruplara da yer kalmalı
      const lead = this.players.filter((p) => p !== o && p.lead).map((p) => p.lead.members.length);
      const need = lead.concat([n]).sort((a, b) => b - a);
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
    patMod() {
      const d = Math.min(this.menuDay, 60);
      return (1 + this.lv('quality') * D.EFF.qualityPat + this.lv('decor') * D.EFF.decorPat + this.lv('music') * D.EFF.music) * (1.18 - d * 0.004) * (this.day === 1 ? 1.2 : 1);
    }
    patRate(gr) {
      const k = this.patMod() * (gr.critic ? 0.8 : 1);
      if (gr.state === 'queue' || gr.state === 'arrive' || gr.state === 'back') return 1 / (58 * k);
      if (gr.state === 'order') return 1 / (44 * k);
      if (gr.state === 'wait') {
        const left = gr.members.some((m) => !m.gotFood || (m.drink && !m.gotDrink));
        return left ? 1 / ((95 + 18 * gr.members.length) * k) : 0;
      }
      if (gr.state === 'follow' || gr.state === 'seating') return 1 / (120 * k);
      return 0;
    }
    // yol üstünde yürür; ardışık iki kare komşu değilse geçitten ışınlanır
    moveCust(m, dt, speed) {
      if (!m.path || !m.path.length) { C.step(m.anim, 0, 0, dt, 150); return true; }
      const [tx, ty] = m.path[0];
      const gx = tc(tx), gy = tr(ty);
      const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy);
      if (d > TS * 2.2) { m.x = gx; m.y = gy; m.path.shift(); m.tp = 0.35; return !m.path.length; }
      const sp = speed || 150;
      let vx = 0, vy = 0;
      if (d < sp * dt + 2) { m.x = gx; m.y = gy; m.path.shift(); }
      else { vx = (dx / d) * sp; vy = (dy / d) * sp; m.x += vx * dt; m.y += vy * dt; }
      C.step(m.anim, vx, vy, dt, 150);
      if (m.tp > 0) m.tp -= dt;
      return !m.path.length;
    }
    custTile(m) { return [U.clamp(tileOf(m.x), 0, GW - 1), U.clamp(tileOf(m.y), 0, G.GH - 1)]; }
    updateGroups(dt) {
      for (const gr of this.groups) {
        gr.t += dt;
        if (gr.say) { gr.say.t -= dt; if (gr.say.t <= 0) gr.say = null; }
        if (gr.stink > 0) gr.stink -= dt;
        const rate = this.patRate(gr);
        if (rate && (this.phase === 'service' || this.phase === 'closing')) {
          gr.pat -= rate * dt;
          if (gr.pat < 0.3 && !gr.warned) {
            gr.warned = true;
            this.dayStats.wait++;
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
          if (!w || w.lead !== gr || (w.role && w.role !== 'waiter')) { gr.state = 'queue'; gr.leader = null; continue; }
          gr.members.forEach((m, i) => {
            const tgt = i === 0 ? w : gr.members[i - 1];
            m.pathT -= dt;
            const dist = Math.hypot(tgt.x - m.x, tgt.y - m.y);
            if (dist > TS * 0.95) {
              if (m.pathT <= 0 || !m.path || !m.path.length) {
                m.pathT = 0.35;
                const [sx, sy] = this.custTile(m);
                const tx = tileOf(tgt.x), ty = U.clamp(tileOf(tgt.y), 1, G.GH - 2);
                const near = this.nearestWalk(tx, ty, areaAt(tx));
                m.path = near ? this.path(sx, sy, near[0], near[1]) || [] : [];
              }
              this.moveCust(m, dt, 185);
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
            if (this.moveCust(m, dt, 170)) { m.state = 'seated'; m.anim.dir = ch.face; m.anim.moving = 0; A.play('place', { p: 1.4 }); }
            else all = false;
          });
          if (all) { gr.state = 'menu'; gr.menuT = U.rand(3, 5.5) * (1 - this.lv('menu') * D.EFF.menu); gr.pat = Math.min(1, gr.pat + 0.25); this.tableReaction(gr); }
        } else if (gr.state === 'back') {
          gr.backT += dt;
          const qs = QUEUE[Math.min(this.queueIndex(gr), QUEUE.length - 1)];
          let all = true;
          gr.members.forEach((m) => {
            if (!m.path) { const [sx, sy] = this.custTile(m); m.path = this.path(sx, sy, qs[0], qs[1]) || []; }
            if (!this.moveCust(m, dt, 180)) all = false;
          });
          if (all || gr.backT > 12) { gr.state = 'queue'; gr.members.forEach((m) => (m.path = null)); }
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
              const ex = U.pick(ENTRY);
              m.path = this.path(sx, sy, ex[0], ex[1]) || [[ex[0], ex[1]]];
            }
            if (this.moveCust(m, dt, gr.state === 'angry' ? 230 : 155)) m.state = 'gone';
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
      this.rep = Math.max(0, this.rep - (gr.critic ? 1.2 : 0.5));
      this.dayStats.angry++;
      FX.float(gr.critic ? 'Eleştirmen kızgın gitti' : 'Kızgın müşteri', m.x, m.y - 110, { color: '#ff5b4a', size: 30 });
      A.play('grumble', { p: 0.9 });
      Voice.say(['kizgin'], { key: 'angry', cd: 15 });
      this.buzzRole('waiter', 0.8, 260);
      this.checkRep();
    }
    checkRep() {
      if (this.rep > 0.5 || this.over || (this.phase !== 'service' && this.phase !== 'closing')) return;
      if (this.story) this.endDay(true);
      else this.finishGame(true);
    }
    payGroup(gr) {
      const tb = gr.table;
      let base = 0;
      gr.members.forEach((m) => { base += D.RID[m.food].price; if (m.drink && m.gotDrink) base += D.DRINKS[m.drink].price; });
      const guler = this.workers.some((w) => w.rec && w.rec.trait === 'guler' && w.area === tb.area) ? 1.15 : 1;
      const tip = Math.round(base * (0.03 + 0.1 * U.clamp(gr.pat, 0, 1)) * (1 + this.lv('tips') * D.EFF.tips + this.lv('quality') * D.EFF.qualityTip) * guler / 5) * 5;
      tb.coins += base + tip;
      tb.dirty += gr.members.length;
      this.dayStats.served += gr.members.length;
      this.dayStats.tips += tip;
      this.dayStats.sales += base;
      const rg = 0.1 * (1 + this.lv('decor') * D.EFF.decorRep);
      if (gr.pat > 0.5) this.rep = Math.min(5, this.rep + rg * (gr.critic ? 6 : 1));
      if (gr.critic && gr.pat > 0.5) FX.float('Eleştirmen çok memnun', tb.cx, tb.cy - 110, { color: '#ffc83d', size: 30 });
      if (gr.pat > 0.6) this.custVoice(gr, 'lezzet', 0.45);
      this.totalServed += gr.members.length;
      A.play('coin', { p: 1.2 });
      Voice.say(['hesap'], { key: 'bill', cd: 16 });
      FX.float('Hesap masada', tb.cx, tb.cy - 70, { color: '#ffc83d', size: 26 });
      tb.served = [];
      this.custLeaveAll(gr, false);
    }
    collectCoins(tb, who) {
      const v = tb.coins;
      if (!v) return;
      this.money += v; this.earned += v; this.dayStats.income += v;
      if (who && who.p) { this.give(who.p.slot, Math.round(v / 60)); this.buzz(who, 0.55, 160); }
      FX.float('+' + this.fmt(v), tb.cx, tb.cy - 60, { color: '#ffc83d', size: 32 });
      FX.burst(tb.cx, tb.cy - 20, { n: 12, color: ['#ffd04a', '#e6a414'], speed: [80, 240], size: 7, shape: 'star' });
      tb.coins = 0;
      A.play('register');
    }
    serveFood(tb, h, who) {
      const gr = tb.group;
      const r = D.match(h, this.menu);
      const m = r && gr && gr.state === 'wait' && gr.members.find((mm) => mm.food === r.id && !mm.gotFood);
      if (!m) return r ? 'Bu masa bunu istemedi' : 'Tabak eksik';
      m.gotFood = true; m.eatT = 0;
      tb.served.push({ seat: m.seat, food: r.id, member: m });
      this.giveSet(h.by, 8);
      if (who && who.p) { this.give(who.p.slot, 6); this.stats[who.p.slot].served++; this.buzz(who, 0.4, 110); }
      gr.pat = Math.min(1, gr.pat + 0.15);
      A.play('yum', { p: 1.1 });
      FX.burst(tb.cx, tb.cy - 30, { n: 10, color: ['#ffffff', '#ffc83d'], speed: [50, 160], size: 6, shape: 'star' });
      return null;
    }
    serveDrink(tb, h, who) {
      const gr = tb.group;
      if (h.type === 'glass' && (!h.kind || h.fill < 1)) return 'Bardak boş';
      const m = gr && gr.members.find((mm) => mm.drink === h.kind && !mm.gotDrink);
      if (!m) return 'Bu içeceği isteyen yok';
      m.gotDrink = true;
      tb.served.push({ seat: m.seat, drink: h.kind, member: m });
      if (who && who.p) { this.give(who.p.slot, 5); if (h.by != null && h.by !== who.p.slot) this.give(h.by, 2); }
      A.play('clink');
      return null;
    }
    takeOrder(tb, who) {
      const gr = tb.group;
      gr.state = 'wait';
      gr.pat = Math.min(1, gr.pat + 0.3);
      const tk = { id: ++this.ticketId, kind: 'table', group: gr, table: tb, t: 0 };
      this.tickets.push(tk);
      this.newTicket = { tk, t: 0 };
      if (who && who.p) this.give(who.p.slot, 3);
      A.play('page');
      this.announceOrder(gr, tb);
      FX.float('Sipariş alındı', tb.cx, tb.cy - 70, { color: '#f4ecdc', size: 24 });
    }
    announceOrder(gr, tb) {
      A.play('orderbell');
      this.buzzRole('chef', 0.3, 80);
      const seq = ['yeni_siparis'];
      if (tb.n <= 8) seq.push('masa_' + tb.n);
      if (Voice.level() === 'full') {
        const cnt = {}, ids = [];
        for (const m of gr.members) for (const id of [m.food, m.drink]) {
          if (!id) continue;
          if (!cnt[id]) ids.push(id);
          cnt[id] = (cnt[id] || 0) + 1;
        }
        for (const id of ids) {
          const clip = 'd_' + (id === 'tsoup' ? 'soup' : id);
          if (Voice.buf && Voice.buf[clip]) seq.push('n' + Math.min(4, cnt[id]), clip);
        }
      }
      Voice.say(seq, { prio: true, gap: -0.03 });
    }

    // ---------- oyuncu ----------
    sayTo(o, text) {
      if (o.sayCD > 0 && o.say === text) return;
      o.say = text; o.sayT = 1.8; o.sayCD = 1.2;
      A.play('error', { gap: 0.25 });
    }
    move(o, dt) {
      const c = o.p.in;
      let ix = o.still ? 0 : c.x, iy = o.still ? 0 : c.y;
      const m = Math.hypot(ix, iy);
      if (m > 1) { ix /= m; iy /= m; }
      const run = c.down('x') && m > 0.3;
      const spd = (run ? 470 : 320) * (1 + this.lv('shoes') * D.EFF.shoes) * (o.changeT > 0 ? 0 : 1) * this.tiredMul(o);
      if (m > 0.3) this.drain(o, dt * (run ? 1.4 : 1));
      o.vx = U.damp(o.vx, ix * spd, 16, dt);
      o.vy = U.damp(o.vy, iy * spd, 16, dt);
      if (m > 0.3) { const k = Math.hypot(ix, iy); o.fx = ix / k; o.fy = iy / k; }
      this.collideMove(o, o.vx * dt, o.vy * dt, dt);
      this.tryPortal(o, ix, iy, dt);
      C.step(o.anim, o.vx, o.vy, dt, 320);
      if (o.tp > 0) o.tp -= dt;
      if (o.anim.stepped) {
        const ch = G.CH(tileOf(o.x), tileOf(o.y));
        A.play('step', { surface: ch === '.' ? 'stone' : ch === ';' ? 'grass' : 'wood', v: run ? 0.9 : 0.6, key: 's' + o.p.slot, gap: 0.08 });
      }
      if (run && Math.random() < dt * 14) FX.burst(o.x, o.y - 2, { n: 1, color: ['rgba(255,255,255,0.6)'], speed: [10, 40], size: 5, life: [0.25, 0.4], angle: Math.atan2(-o.vy, -o.vx), spread: 0.8 });
    }
    // merdivene, bahçe kapısına ya da avlu kapısına doğru itince öbür tarafa geçilir.
    // Avlu kapısı mutfağın sol duvarında; avlu tarafında kapı karesi yok, en sağ sütundan sağa itilir.
    tryPortal(o, ix, iy, dt) {
      const tx = tileOf(o.x), ty = tileOf(o.y);
      let door = null;
      if (Math.abs(iy) > 0.5 && iy < 0 && G.CH(tx, ty - 1) === 'Y') door = 'Y';
      if (!door && Math.abs(ix) > 0.5) {
        const c2 = G.CH(tx + Math.sign(ix), ty);
        if (c2 === 'B' || (c2 === '!' && ix < 0)) door = c2;
        else if (ix > 0 && areaAt(tx) === G.YARD && this.portalAt.has(ty * GW + tx)) door = '!';
      }
      if (!door) { o.portT = 0; return; }
      // avlu kapısı herkese açık; salona ve üst katlara önlükle çıkılmaz
      if (door !== '!' && o.role === 'chef') { o.portT += dt; if (o.portT > 0.3) { o.portT = 0; this.sayTo(o, 'Önlükle salona çıkılmaz'); } return; }
      if (door === '!' && o.lead) { o.portT += dt; if (o.portT > 0.3) { o.portT = 0; this.sayTo(o, 'Önce müşterileri oturt'); } return; }
      const dest = this.portalAt.get(ty * GW + tx);
      if (!dest) {
        o.portT += dt;
        if (o.portT > 0.35) { o.portT = 0; this.sayTo(o, door === 'B' ? 'Bahçe henüz açılmadı' : 'Bu kat henüz açılmadı'); }
        return;
      }
      o.portT += dt;
      if (o.portT < 0.12) return;
      o.portT = 0;
      const to = areaAt(dest[0]);
      o.x = tc(dest[0]); o.y = tr(dest[1]);
      o.vx = 0; o.vy = 0;
      o.tp = 0.35;
      // avlu dünyada uzakta ama ekranda mutfağın hemen solunda: yön ekrandaki harekete göre
      const dx = door === '!' ? (to === G.YARD ? -1 : 1) : dest[0] - tx;
      if (door === '!') { o.fx = dx; o.fy = 0; o.anim.dir = dx > 0 ? 'right' : 'left'; }
      else if (G.DOOR_CH[G.CH(dest[0], dest[1] - 1)]) { o.fx = 0; o.fy = 1; o.anim.dir = 'down'; }
      else if (G.DOOR_CH[G.CH(dest[0], dest[1] + 1)]) { o.fx = 0; o.fy = -1; o.anim.dir = 'up'; }
      else { o.fx = dx > 0 ? 1 : -1; o.fy = 0; o.anim.dir = dx > 0 ? 'right' : 'left'; }
      A.play('door', { p: door === '!' ? 0.9 : 1.2, v: 0.7 });
      this.buzz(o, 0.2, 50);
      // girilen alanın adı kısa bir an yazsın; avlu mutfağın yanında göründüğü için orada yalnızca ipucu çıkar
      this.areaBanner = this.areaBanner || {};
      const ar = G.AREAS[to];
      if (door === '!') { if (to === G.YARD) this.sayTo(o, o.energy > 0.92 ? 'Avlu · Yorulunca banka gel' : 'Avlu · Bankta A: Mola ver'); }
      else this.areaBanner[to] = { t: 1.9, n: ar.n, sub: ar.outdoor ? 'Açık hava' : '' };
      if (o.lead) for (const m of o.lead.members) m.pathT = 0;
    }
    collideMove(o, dx, dy, dt) {
      const r = 22;
      const blocked = (nx, ny) => {
        const x0 = tileOf(nx - r), x1 = tileOf(nx + r), y0 = tileOf(ny - r * 0.7), y1 = tileOf(ny + r * 0.5);
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
          if (!this.solidFor(o, tx, ty)) continue;
          const bx = tx * TS, by = ty * TS;
          const cx = U.clamp(nx, bx, bx + TS), cy = U.clamp(ny, by, by + TS);
          if ((nx - cx) ** 2 + ((ny - cy) * 1.4) ** 2 < r * r) return G.CH(tx, ty) === '+' ? 'door' : 'wall';
        }
        return null;
      };
      const b = dx ? blocked(o.x + dx, o.y) : null;
      if (!b) o.x += dx;
      const b2 = dy ? blocked(o.x, o.y + dy) : null;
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
      // önündeki telefonla oyalanan personel
      for (const w of this.workers) {
        if (!w.slack) continue;
        const dx = w.x - o.x, dy = w.y - o.y, d = Math.hypot(dx, dy);
        if (d < TS * 1.3 && (dx * o.fx + dy * o.fy) > -10) return { kind: 'staff', w };
      }
      const probe = (k) => {
        const px = o.x + o.fx * TS * k, py = o.y - 14 + o.fy * TS * k;
        const tx = tileOf(px), ty = tileOf(py);
        if (tx < 0 || ty < 0 || tx >= GW || ty >= G.GH) return null;
        const ob = this.obj[ty * GW + tx];
        if (ob) return { kind: 'table', t: ob.t, x: tx, y: ty };
        const s = this.st[ty * GW + tx];
        if (s && s.type !== 'wall' && s.type !== 'stairs' && s.type !== 'gdoor' && s.type !== 'ydoor') return { kind: 'st', s, x: tx, y: ty };
        return null;
      };
      const t = probe(0.62) || probe(0.95);
      if (t) return t;
      let best = null, bd = 1e9;
      const ox = tileOf(o.x), oy = tileOf(o.y);
      for (let ty = oy - 1; ty <= oy + 1; ty++) for (let tx = ox - 1; tx <= ox + 1; tx++) {
        if (tx < 0 || ty < 0 || tx >= GW || ty >= G.GH) continue;
        const ob = this.obj[ty * GW + tx], s = this.st[ty * GW + tx];
        if (!ob && (!s || s.type === 'wall' || s.type === 'stairs' || s.type === 'gdoor' || s.type === 'ydoor')) continue;
        const dx = tc(tx) - o.x, dy = tr(ty) - o.y, d = Math.hypot(dx, dy);
        if (d > TS * 1.05) continue;
        const dot = (dx * o.fx + dy * o.fy) / Math.max(1, d);
        const sc = d - dot * 30;
        if (dot > -0.2 && sc < bd) { bd = sc; best = ob ? { kind: 'table', t: ob.t, x: tx, y: ty } : { kind: 'st', s, x: tx, y: ty }; }
      }
      return best;
    }
    roleBlock(o, s) {
      if (s.type === 'shelf' || s.type === 'pass' || s.type === 'return') return false;
      if (o.role === 'waiter' && CHEF_ONLY.has(s.type)) { this.sayTo(o, 'Bunun için önlük lazım'); return true; }
      if (o.role === 'chef' && WAITER_ONLY.has(s.type)) { this.sayTo(o, 'Bu iş garsonun'); return true; }
      return false;
    }
    interact(o) {
      const tg = this.findTarget(o);
      if (o.lead) {
        if (tg && tg.kind === 'table') return this.tableAct(o, tg.t);
        if (areaAt(tileOf(o.x)) === 0 && o.y > tr(11) && o.x > tc(16)) { this.sendBack(o); return; }
        return this.sayTo(o, 'Boş masaya götür ya da Y ile sıraya gönder');
      }
      if (!tg) return;
      if (tg.kind === 'staff') return this.scold(o, tg.w);
      if (tg.kind === 'table') return this.tableAct(o, tg.t);
      const s = tg.s;
      if (s.type === 'wardrobe') return this.changeRole(o);
      if (this.roleBlock(o, s)) return;
      const h = o.hold;
      const menu = this.menu;
      const slot = o.p.slot;
      const put = (it) => { s.item = it; o.hold = null; A.play('place', { pan: this.pan(o) }); this.buzz(o, 0.15, 35); };
      const take = () => { o.hold = s.item; s.item = null; A.play('pickup', { pan: this.pan(o) }); this.buzz(o, 0.15, 35); };
      switch (s.type) {
        case 'crate': {
          if (s.closed) return this.sayTo(o, this.nameOf(s.kind) + ' menüde yok');
          if ((this.inv[s.kind] | 0) <= 0 && (!h || h.type === 'plate' || h.type === 'ing')) {
            if (Voice.has('i_' + s.kind)) Voice.say(['i_' + s.kind, 'w_bitti'], { key: 'stock', cd: 4 });
            return this.sayTo(o, this.nameOf(s.kind) + ' bitti, bilgisayardan sipariş ver');
          }
          if (!h) { o.hold = D.newIng(s.kind, slot); this.takeStock(s); A.play('pickup', { pan: this.pan(o) }); }
          else if (h.type === 'plate') {
            const it = D.newIng(s.kind, slot);
            if (D.canAdd(h, it, menu)) { h.items.push(it); h.by.add(slot); this.takeStock(s); A.play('place', { p: 1.2 }); this.afterPlate(o, h); }
            else this.sayTo(o, D.isReady(it) ? 'Tabağa uymuyor' : this.notReadyMsg(it));
          } else if (h.type === 'ing' && D.ING[h.kind].base) {
            const it = D.newIng(s.kind, slot);
            if (D.canTop(h, it, menu)) { h.top.push(s.kind); h.by.add(slot); this.takeStock(s); A.play('place', { p: 1.3 }); }
            else this.sayTo(o, h.state !== 'raw' ? 'Hamur pişti, üstüne eklenmez' : 'Bu hamura uymuyor');
          } else this.sayTo(o, 'Ellerin dolu');
          return;
        }
        case 'rack': {
          if (!h) {
            if (s.clean > 0) { s.clean--; o.hold = D.newPlate(); A.play('clink'); }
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
          else if (h.type === 'bag') this.sayTo(o, 'Paketi rafa koy');
          else { o.hold = null; A.play('drop'); FX.burst(tc(s.x), tr(s.y), { n: 8, color: ['#8a6a4a', '#5d6e4c'], speed: [40, 140], size: 4 }); }
          return;
        }
        case 'sink': {
          if (h && h.type === 'dirty') { s.dirty += h.n; o.hold = null; A.play('wash'); }
          else if (h) this.sayTo(o, 'Lavaboya sadece kirli tabak');
          else if (!s.dirty) this.sayTo(o, 'Yıkanacak tabak yok');
          else this.sayTo(o, 'Yıkamak için B basılı tut');
          return;
        }
        case 'dishwasher': {
          const cap = D.dwCap(this.lv('dishwasher'));
          if (s.run > 0) return this.sayTo(o, 'Makine çalışıyor');
          if (h && h.type === 'dirty') {
            const k = Math.min(h.n, cap - s.load);
            if (k <= 0) return this.sayTo(o, 'Makine dolu');
            s.load += k; h.n -= k; s.wait = 2.5;
            if (h.n <= 0) o.hold = null;
            A.play('clink', { p: 0.9 });
            return;
          }
          if (h) return this.sayTo(o, 'Makineye kirli tabak konur');
          if (s.load) { s.wait = 0; return; }
          return this.sayTo(o, 'Kirli tabakları buraya yükle');
        }
        case 'return': {
          const hallSide = o.x > tc(G.AREAS[0].div);
          if (h && h.type === 'dirty') { s.dirty += h.n; o.hold = null; A.play('clink'); }
          else if (h) this.sayTo(o, 'Buraya kirli tabak bırakılır');
          else if (!hallSide && s.dirty > 0) { o.hold = { type: 'dirty', n: s.dirty }; s.dirty = 0; A.play('clink'); }
          else if (hallSide) this.sayTo(o, 'Masadaki kirli tabakları buraya getir');
          return;
        }
        case 'pc': {
          if (h) return this.sayTo(o, 'Önce elindekini bırak');
          o.pc = { tab: o.pcTab || 0, sel: 0, t: 0, msg: null, msgT: 0 };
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
          else if (h.type === 'glass' && !h.kind) { o.hold = null; A.play('clink', { p: 1.2 }); }
          else this.sayTo(o, 'Ellerin dolu');
          return;
        }
        case 'ayran': case 'lemon': {
          const stock = s.type === 'ayran' ? 'yogurt' : 'lemonj';
          if (!h && s.item && s.item.fill >= 1) take();
          else if (!h && s.item) this.sayTo(o, 'Doluyor, bekle');
          else if (!h) this.sayTo(o, 'Önce raftan bardak al');
          else if (h.type === 'glass' && !h.kind && !s.item) {
            if ((this.inv[stock] | 0) <= 0) return this.sayTo(o, this.nameOf(stock) + ' bitti, sipariş ver');
            this.inv[stock]--;
            h.kind = s.type; h.fill = 0; h.by = slot; put(h); A.play('pour');
          } else if (h.type === 'glass' && h.kind) this.sayTo(o, 'Bardak zaten dolu');
          else this.sayTo(o, 'Önce bardak al');
          return;
        }
        case 'tea': {
          if (!h && s.cup && s.cup.fill >= 1) { o.hold = s.cup; s.cup = null; A.play('pickup'); return; }
          if (!h && s.cup) return this.sayTo(o, 'Çay demleniyor');
          if (h) return this.sayTo(o, 'Çay için ellerin boş olmalı');
          if ((this.inv.teaLeaf | 0) <= 0) return this.sayTo(o, 'Çay bitti, sipariş ver');
          this.inv.teaLeaf--;
          s.cup = { type: 'glass', kind: 'tea', fill: 0, by: slot };
          A.play('pour', { p: 1.2 });
          return;
        }
        case 'fridge': {
          if (h && h.type === 'bottle') { this.inv[h.kind] = (this.inv[h.kind] | 0) + 1; o.hold = null; A.play('clink', { p: 1.4 }); return; }
          if (h) return this.sayTo(o, 'Ellerin dolu');
          const kind = this.neededBottle(o.x);
          if (!kind) return this.sayTo(o, 'Şişe içecek isteyen yok');
          if ((this.inv[kind] | 0) <= 0) return this.sayTo(o, D.DRINKS[kind].n + ' bitti, sipariş ver');
          this.inv[kind]--;
          o.hold = { type: 'bottle', kind, by: slot };
          A.play('clink', { p: 1.5 });
          return;
        }
        case 'phone': return this.answerPhone(o);
        case 'ashtray':
        case 'bench': return this.startBreak(o, s);
        case 'radio': return this.nextStation(o);
        case 'shelf': {
          if (h && h.type === 'bag') {
            if (s.bags.length >= this.shelfCap()) return this.sayTo(o, 'Raf dolu');
            s.bags.push(h); o.hold = null; h.ord.state = 'shelf'; A.play('place');
            return;
          }
          if (!h && s.bags.length && o.role === 'chef') { o.hold = s.bags.pop(); o.hold.ord.state = 'packed'; A.play('pickup'); return; }
          if (h) return this.sayTo(o, 'Rafa sadece kapalı paket konur');
          return this.sayTo(o, 'Hazır paketler burada kuryeyi bekler');
        }
        case 'pack': return this.packAct(o, s);
        case 'oven': {
          if (!h && s.item) { take(); return; }
          if (h && h.type === 'plate' && s.item && D.canAdd(h, s.item, menu)) {
            h.items.push(s.item); s.item.by.forEach((b) => h.by.add(b)); h.by.add(slot); s.item = null; A.play('place', { p: 1.2 }); this.afterPlate(o, h);
            return;
          }
          if (s.item) return this.sayTo(o, 'Fırın dolu');
          if (h && h.type === 'ing' && D.ING[h.kind].base && h.state === 'raw') { put(h); A.play('sizzleIn', { p: 0.8 }); return; }
          return this.sayTo(o, 'Fırına pide ya da lahmacun hamuru girer');
        }
        case 'pot': return this.potAct(o, s);
      }
      const it = s.item;
      if (!h) { if (it) take(); return; }
      if (h.type === 'plate' && it && it.type === 'ing') {
        if (D.canAdd(h, it, menu)) { h.items.push(it); it.by.forEach((b) => h.by.add(b)); h.by.add(slot); s.item = null; A.play('place', { p: 1.2 }); this.afterPlate(o, h); }
        else this.sayTo(o, D.isReady(it) ? 'Tabağa uymuyor' : this.notReadyMsg(it));
        return;
      }
      if (h.type === 'ing' && it && it.type === 'plate') {
        if (D.canAdd(it, h, menu)) { it.items.push(h); h.by.forEach((b) => it.by.add(b)); it.by.add(slot); o.hold = null; A.play('place', { p: 1.2 }); this.afterPlate(o, it); }
        else this.sayTo(o, D.isReady(h) ? 'Tabağa uymuyor' : this.notReadyMsg(h));
        return;
      }
      // tezgahtaki hamura malzeme ekle
      if (h.type === 'ing' && it && it.type === 'ing' && D.ING[it.kind].base) {
        if (D.canTop(it, h, menu)) { it.top.push(h.kind); h.by.forEach((b) => it.by.add(b)); o.hold = null; A.play('place', { p: 1.3 }); return; }
        return this.sayTo(o, it.state !== 'raw' ? 'Hamur pişti, üstüne eklenmez' : 'Bu hamura uymuyor');
      }
      if (it) return this.sayTo(o, 'Burası dolu');
      if (s.type === 'board') {
        if (h.type === 'ing' && D.ING[h.kind].chop && h.state === 'raw') return put(h);
        return this.sayTo(o, h.type === 'ing' && D.ING[h.kind].chop ? 'Bu zaten doğrandı' : 'Tahtaya doğranacak malzeme konur');
      }
      if (s.type === 'stove') {
        if (h.type === 'ing' && D.ING[h.kind].cook) { put(h); A.play('sizzleIn', { cat: 'amb' }); return; }
        return this.sayTo(o, 'Ocağa köfte, tavuk, kebap, mantar ya da balık konur');
      }
      if (s.type === 'fryer') {
        if (h.type === 'ing' && h.kind === 'potato' && h.state !== 'raw') { put(h); A.play('sizzleIn', { cat: 'amb' }); return; }
        return this.sayTo(o, h.type === 'ing' && h.kind === 'potato' ? 'Patatesi önce doğra' : 'Fritöze doğranmış patates girer');
      }
      if (h.type === 'dirty') return this.sayTo(o, 'Kirli tabak tezgaha konmaz');
      if (h.type === 'bag') return this.sayTo(o, 'Paketi rafa koy');
      if (s.type === 'backdoor' || s.type === 'bar' && o.role === 'chef') return;
      put(h);
      if (s.type === 'pass' && h.type === 'plate') {
        const r = D.match(h, menu);
        if (r) {
          A.play('ding');
          FX.float(r.n + ' hazır', tc(s.x), tr(s.y) - 52, { color: '#ffc83d', size: 24 });
          const clip = 'd_' + (r.id === 'tsoup' ? 'soup' : r.id);
          if (Voice.buf && Voice.buf[clip]) Voice.say([clip, 'w_hazir'], { key: 'ready', cd: 3, order: true });
          else Voice.say(['siparis_hazir'], { key: 'ready', cd: 3 });
          if (!h.passed) { h.passed = true; this.giveSet(h.by, 6); }
        }
      }
    }
    potAct(o, s) {
      const h = o.hold, slot = o.p.slot;
      const cap = 2;
      const kindOf = (it) => (it && it.type === 'ing' ? (it.kind === 'tomato' && it.state === 'chopped' ? 'soup_t' : it.kind === 'lentil' ? 'soup_m' : null) : null);
      const want = kindOf(h);
      if (want && !s.ready && s.portions <= 0 && s.n < cap && (!s.kind || s.kind === want)) {
        s.kind = want; s.n++; s.by = s.by || new Set(); h.by.forEach((b) => s.by.add(b)); o.hold = null; A.play('splash', { p: 1.6 });
        return;
      }
      if (h && h.type === 'plate' && !h.items.length && s.portions > 0) {
        const it = D.newIng(s.kind, slot);
        if (s.by) s.by.forEach((b) => it.by.add(b));
        h.items.push(it); h.by.add(slot); s.portions--;
        if (s.portions <= 0) { s.kind = null; s.n = 0; s.cook = 0; s.ready = false; s.by = null; }
        A.play('pour', { p: 0.8 }); this.afterPlate(o, h);
        return;
      }
      if (h && h.type === 'ing' && h.kind === 'tomato' && h.state !== 'chopped') return this.sayTo(o, 'Domatesi önce doğra');
      if (want && s.kind && s.kind !== want) return this.sayTo(o, 'Kazanda başka çorba var');
      if (h && h.type === 'plate' && s.portions <= 0) return this.sayTo(o, s.n < cap ? 'Kazana 2 malzeme lazım' : 'Çorba daha pişiyor');
      if (h && h.type === 'plate') return this.sayTo(o, 'Çorba için boş tabak lazım');
      if (!h) return this.sayTo(o, s.portions > 0 ? 'Çorbayı boş tabakla al' : 'Kazana 2 doğranmış domates ya da 2 mercimek');
      return this.sayTo(o, 'Kazana domates ya da mercimek girer');
    }
    takeStock(s) {
      this.inv[s.kind] = Math.max(0, (this.inv[s.kind] | 0) - 1);
      const n = this.inv[s.kind];
      const pend = this.pendingOf(s.kind);
      if (n <= 2 && n > 0 && !pend && !(s.warned & 1)) {
        s.warned |= 1;
        if (Voice.has('i_' + s.kind)) Voice.say(['i_' + s.kind, 'w_azaliyor'], { key: 'stock', cd: 5 });
        FX.float(this.nameOf(s.kind) + ' azalıyor', tc(s.x), tr(s.y) - 46, { color: '#ffc83d', size: 22 });
      }
      if (n === 0 && !pend && !(s.warned & 2)) {
        s.warned |= 2;
        if (Voice.has('i_' + s.kind)) Voice.say(['i_' + s.kind, 'w_bitti'], { key: 'stock', cd: 3 });
        FX.float(this.nameOf(s.kind) + ' bitti', tc(s.x), tr(s.y) - 46, { color: '#ff5b4a', size: 24 });
      }
    }
    notReadyMsg(it) {
      const d = D.ING[it.kind];
      if (it.state === 'burnt') return 'Yanmış, çöpe at';
      if (d.base) return it.state === 'raw' ? 'Önce fırında pişir' : 'Hazır değil';
      if (d.fry && it.state === 'raw') return 'Önce doğra, sonra kızart';
      if (d.fry) return 'Fritözde kızart';
      if (d.chop) return 'Önce doğra';
      if (d.cook) return 'Önce pişir';
      return 'Hazır değil';
    }
    afterPlate(o, pl) {
      if (D.match(pl, this.menu)) { A.play('sparkle'); this.stats[o.p.slot].cooked++; }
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
        this.seatAt(lg, tb);
        o.lead = null;
        this.give(o.p.slot, 4);
        A.play('select');
        return;
      }
      if (tb.coins) { this.collectCoins(tb, o); return; }
      if (gr && gr.state === 'order') { this.takeOrder(tb, o); return; }
      if (gr && gr.state === 'wait' && h) {
        if (h.type === 'plate') {
          const err = this.serveFood(tb, h, o);
          if (err) { if (err !== 'Tabak eksik') this.custVoice(gr, 'yanlis', 0.6); return this.sayTo(o, err); }
          o.hold = null;
          return;
        }
        if (h.type === 'glass' || h.type === 'bottle') {
          const err = this.serveDrink(tb, h, o);
          if (err) return this.sayTo(o, err);
          o.hold = null;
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
    seatAt(lg, tb) {
      lg.state = 'seating'; lg.table = tb; tb.group = lg; lg.leader = null;
      const order = U.shuffle(tb.chairs.map((c, i) => i)).slice(0, lg.members.length);
      lg.members.forEach((m, i) => { m.seat = order[i]; m.path = null; m.state = 'toSeat'; });
    }
    sprayFx(tb) {
      FX.burst(tb.cx, tb.cy - 26, { n: 16, color: ['rgba(205,235,255,0.85)', 'rgba(255,255,255,0.85)'], speed: [20, 110], size: 5, size2: 13, life: [0.4, 0.9], g: -24 });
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
    // ---------- titreşim: oyun kolu ve telefon kolu ----------
    buzz(o, s, ms) { if (o && o.p) FG.Input.rumble(o.p.device, s, ms); }
    buzzRole(role, s, ms) { for (const o of this.players) if (o.role === role) this.buzz(o, s, ms); }
    // ---------- radyo ----------
    nextStation(o) {
      const L = D.RADIO, i = Math.max(0, L.findIndex((r) => r.id === this.radio));
      this.setRadio(L[(i + 1) % L.length].id);
      A.play('tick', { v: 0.6 });
      if (o) this.sayTo(o, D.RID_RADIO[this.radio].n);
    }
    setRadio(id) {
      this.radio = D.RID_RADIO[id] ? id : 'fred';
      K.Radio.onFail = (st) => this.toast(st.n + ' yayınına ulaşılamadı, Fred FM çalıyor');
      K.Radio.tune(this.radio);
    }
    // ---------- mola ----------
    // enerji iş yaptıkça azalır; azalınca yürüme ve iş hızı düşer. Avluda mola verince dolar.
    drain(o, dt) {
      if (this.phase !== 'service' && this.phase !== 'closing') return;
      const before = o.energy;
      o.energy = Math.max(0, o.energy - dt / (this.dayLen * (this.story ? 0.7 : 1)));
      if (before >= 0.3 && o.energy < 0.3) { this.sayTo(o, U.pick(D.TIRED_LINES)); Voice.say(['mola'], { key: 'mola', cd: 30 }); }
    }
    tiredMul(o) { return o.energy >= 0.3 ? 1 : 0.84 + o.energy * 0.53; }
    startBreak(o, s) {
      if (o.hold) return this.sayTo(o, 'Elindekini bırak, sonra mola');
      if (o.energy > 0.92) return this.sayTo(o, 'Daha yorulmadım');
      o.smoke = { t: 0, dur: D.BREAK_T, start: o.energy, puff: 0, cancel: 0 };
      o.vx = 0; o.vy = 0;
      // banka ya da kül tablasına sırtını verir, yüzü avluya döner
      o.anim.dir = 'down'; o.fx = 0; o.fy = 1;
      A.play('flick', { v: 0.6, pan: this.pan(o) });
    }
    // mola sürerken oyuncu yerinde durur; yön tuşuna basılı tutunca erken biter
    smokeTick(o, dt) {
      const sm = o.smoke;
      sm.t += dt;
      sm.puff -= dt;
      o.energy = Math.min(1, sm.start + (1 - sm.start) * U.clamp(sm.t / sm.dur, 0, 1));
      C.step(o.anim, 0, 0, dt, 320);
      const c = o.p.in, m = Math.hypot(c.x, c.y);
      sm.cancel = m > 0.6 ? sm.cancel + dt : 0;
      if (sm.puff <= 0) {
        sm.puff = U.rand(1.6, 2.4);
        const sx = o.x + (o.anim.dir === 'left' ? -18 : 18), sy = o.y - 52;
        FX.burst(sx, sy, { n: 5, color: ['rgba(235,235,240,0.55)', 'rgba(210,210,220,0.45)'], speed: [10, 28], size: 6, size2: 20, life: [1.3, 2.1], angle: -Math.PI / 2, spread: 0.7, g: -10, drag: 0.6 });
        A.play('exhale', { v: 0.35, pan: this.pan(o) });
      }
      if (sm.t >= sm.dur || sm.cancel > 0.25 || c.pressed('b')) {
        const full = sm.t >= sm.dur;
        o.smoke = null;
        if (full) { this.sayTo(o, U.pick(D.BREAK_LINES)); A.play('chime', { p: 1.4, v: 0.4 }); this.buzz(o, 0.3, 90); }
        return false;
      }
      return true;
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
        if (o.work > 0.3) { o.work = 0; A.play('wash', { p: 1.15 }); FX.burst(tc(s.x) - 12, tr(s.y) - 38, { n: 3, color: ['#ffffff', '#cfefff'], speed: [20, 80], size: 6, life: [0.3, 0.6], g: -40 }); }
        if (h.dirt <= 0) { h.warned = false; A.play('sparkle'); FX.float('Bez tertemiz', o.x, o.y - 130, { color: '#7dffb0', size: 24 }); }
        return;
      }
      if (s.type === 'board' && s.item && s.item.type === 'ing' && s.item.state === 'raw' && D.ING[s.item.kind].chop) {
        if (o.role !== 'chef') return this.sayTo(o, 'Bunun için önlük lazım');
        if (o.hold) return this.sayTo(o, 'Doğramak için ellerin boş olmalı');
        s.wf = this.frame;
        o.working = true;
        s.item.prog += (dt * (1 + this.lv('knife') * D.EFF.knife)) / CHOP_T;
        s.item.by.add(o.p.slot);
        o.work += dt;
        if (o.work > 0.16) {
          o.work = 0;
          A.play('chop', { pan: this.pan(o), p: U.rand(0.92, 1.1) });
          const k = s.item.kind;
          FX.burst(tc(s.x), tr(s.y) - 38, { n: 2, color: k === 'tomato' ? ['#e8443a', '#ff7a64'] : k === 'potato' ? ['#f6e3a6'] : k === 'onion' ? ['#f6eaf3', '#c99bc9'] : ['#62c35a', '#9bd86a'], speed: [40, 120], size: 4, life: [0.2, 0.4], g: 300 });
        }
        if (s.item.prog >= 1) { s.item.state = 'chopped'; s.item.prog = 0; this.give(o.p.slot, 3); A.play('pop', { p: 1.3 }); this.buzz(o, 0.3, 70); }
      } else if (s.type === 'sink' && s.dirty > 0) {
        if (o.role !== 'chef') return this.sayTo(o, 'Bunun için önlük lazım');
        if (o.hold) return this.sayTo(o, 'Yıkamak için ellerin boş olmalı');
        s.wf = this.frame;
        o.working = true;
        s.prog += (dt * (1 + this.lv('sink') * D.EFF.sink)) / WASH_T;
        o.work += dt;
        if (o.work > 0.3) { o.work = 0; A.play('wash'); FX.burst(tc(s.x) + 6, tr(s.y) - 22, { n: 3, color: ['#ffffff', '#cfefff'], speed: [20, 80], size: 6, life: [0.3, 0.6], g: -40 }); }
        if (s.prog >= 1) {
          s.prog = 0; s.dirty--;
          this.toRack(1);
          this.give(o.p.slot, 3);
          this.stats[o.p.slot].washed++;
          A.play('clink', { p: 1.2 });
        }
      }
    }
    toRack(n) {
      for (let i = 0; i < n; i++) {
        let r = this.racks[0];
        for (const q of this.racks) if (q.clean < r.clean) r = q;
        r.clean++;
      }
    }
    neededBottle(x) {
      const area = areaAt(tileOf(x));
      const want = {};
      for (const g of this.groups) if (g.state === 'wait') for (const m of g.members) if (m.drink && !m.gotDrink && D.DRINKS[m.drink].src === 'fridge') want[m.drink] = (want[m.drink] || 0) + (g.table && g.table.area === area ? 2 : 1);
      for (const o of this.players) if (o.hold && o.hold.type === 'bottle' && want[o.hold.kind]) want[o.hold.kind] -= 2;
      let best = null, bv = 0;
      for (const k in want) if (want[k] > bv && (this.inv[k] | 0) > 0) { bv = want[k]; best = k; }
      return best;
    }
    updateStations(dt) {
      let fry = 0, boil = 0;
      const chopLv = this.lv('chopbot');
      const cookM = 1 + this.lv('stove') * D.EFF.stove, fryM = 1 + this.lv('fryer') * D.EFF.fryer, ovenM = 1 + Math.max(0, this.lv('oven') - 1) * D.EFF.oven;
      for (const s of this.stations) {
        const it = s.item;
        if (chopLv && s.type === 'board' && it && it.type === 'ing' && it.state === 'raw' && D.ING[it.kind].chop && s.wf !== this.frame) {
          it.prog += (dt * (0.4 + chopLv * 0.04) * (1 + this.lv('knife') * D.EFF.knife)) / CHOP_T;
          s.bot = this.gt;
          if (Math.random() < dt * 5) A.play('chop', { p: 1.3, v: 0.5 });
          if (it.prog >= 1) { it.state = 'chopped'; it.prog = 0; A.play('pop', { p: 1.3 }); }
        }
        if (s.type === 'stove' && it && it.type === 'ing' && D.ING[it.kind].cook) {
          fry++;
          it.cook += dt * cookM;
          if (it.state === 'raw' && it.cook >= COOK_T) { it.state = 'cooked'; A.play('ding', { p: 0.8 }); }
          if (it.state === 'cooked' && it.cook >= BURN_T * 0.8 && !it.warned) { it.warned = true; Voice.say(['yaniyor'], { key: 'burnw', cd: 10 }); }
          if (it.state === 'cooked' && it.cook >= BURN_T) { it.state = 'burnt'; A.play('wrong'); Voice.say(['yandi'], { key: 'burn', cd: 8 }); this.buzzRole('chef', 0.9, 300); }
          if (it.cook > BURN_T * 0.8 && Math.random() < dt * 6) FX.burst(tc(s.x), tr(s.y) - 52, { n: 1, color: ['rgba(70,70,80,0.6)', 'rgba(120,120,130,0.5)'], speed: [10, 30], size: 14, size2: 26, life: [0.8, 1.4], g: -60 });
        } else if (s.type === 'fryer' && it && it.type === 'ing' && it.kind === 'potato' && it.state !== 'raw') {
          fry++;
          it.cook += dt * fryM;
          if (it.state === 'chopped' && it.cook >= FRY_T) { it.state = 'cooked'; A.play('ding', { p: 0.9 }); }
          if (it.state === 'cooked' && it.cook >= FRY_BURN * 0.82 && !it.warned) { it.warned = true; Voice.say(['yaniyor'], { key: 'burnw', cd: 10 }); }
          if (it.state === 'cooked' && it.cook >= FRY_BURN) { it.state = 'burnt'; A.play('wrong'); Voice.say(['yandi'], { key: 'burn', cd: 8 }); this.buzzRole('chef', 0.9, 300); }
          if (Math.random() < dt * 5) FX.burst(tc(s.x) + U.rand(-18, 18), tr(s.y) - 46, { n: 1, color: ['rgba(255,240,200,0.7)'], speed: [5, 20], size: 3, life: [0.3, 0.6], g: -30 });
        } else if (s.type === 'oven' && it && it.type === 'ing' && D.ING[it.kind].base && it.state !== 'burnt') {
          fry += 0.5;
          it.cook += dt * ovenM;
          if (it.state === 'raw' && it.cook >= BAKE_T) { it.state = 'baked'; A.play('ding', { p: 0.75 }); FX.float('Fırından çıktı', tc(s.x), tr(s.y) - 60, { color: '#ffc83d', size: 20 }); }
          if (it.state === 'baked' && it.cook >= BAKE_BURN * 0.82 && !it.warned) { it.warned = true; Voice.say(['yaniyor'], { key: 'burnw', cd: 10 }); }
          if (it.state === 'baked' && it.cook >= BAKE_BURN) { it.state = 'burnt'; A.play('wrong'); Voice.say(['yandi'], { key: 'burn', cd: 8 }); }
          if (Math.random() < dt * 3) FX.burst(tc(s.x) + U.rand(-10, 10), tr(s.y) - 70, { n: 1, color: ['rgba(255,170,80,0.7)', 'rgba(255,220,140,0.7)'], speed: [5, 25], size: 3, life: [0.3, 0.6], g: -40, add: true });
        } else if (s.type === 'pot' && s.n >= 2 && !s.ready) {
          boil++;
          s.cook += dt * (1 + this.lv('pot') * D.EFF.pot);
          if (s.cook >= SOUP_T) { s.ready = true; s.portions = D.potPortions(this.lv('pot')); A.play('ding', { p: 1.1 }); }
          if (Math.random() < dt * 3) A.play('bubble', { gap: 0.2, cat: 'amb' });
          if (Math.random() < dt * 4) FX.burst(tc(s.x) + U.rand(-14, 14), tr(s.y) - 62, { n: 1, color: ['rgba(255,255,255,0.7)'], speed: [10, 30], size: 6, life: [0.4, 0.8], g: -50 });
        } else if ((s.type === 'ayran' || s.type === 'lemon') && it && it.fill < 1) {
          it.fill = Math.min(1, it.fill + dt / POUR_T);
          if (it.fill >= 1) A.play('pop', { p: 1.4 });
        } else if (s.type === 'tea' && s.cup && s.cup.fill < 1) {
          s.cup.fill = Math.min(1, s.cup.fill + dt / D.teaTime(this.lv('tea')));
          if (s.cup.fill >= 1) A.play('pop', { p: 1.5 });
        } else if (s.type === 'dishwasher') {
          if (s.run > 0) {
            s.run -= dt;
            if (Math.random() < dt * 2) A.play('wash', { v: 0.35, p: 0.8, cat: 'amb' });
            if (s.run <= 0) { s.run = 0; this.toRack(s.load); FX.float('+' + s.load + ' temiz tabak', tc(s.x), tr(s.y) - 50, { color: '#7dffb0', size: 20 }); s.load = 0; A.play('ding', { p: 1.25 }); }
          } else if (s.load > 0) {
            s.wait -= dt;
            if (s.wait <= 0 || s.load >= D.dwCap(this.lv('dishwasher'))) { s.run = D.dwTime(this.lv('dishwasher')); A.play('tap'); }
          }
        }
      }
      // otomatik sipariş
      if (this.lv('auto') && this.phase === 'service') {
        this.autoT = (this.autoT || 0) + dt;
        if (this.autoT > 1.2) {
          this.autoT = 0;
          const at = D.autoAt(this.lv('auto'));
          for (const k of this.neededKinds()) if (this.stockOf(k) <= at) this.order(k, null, true);
        }
      }
      A.ambient('fry', fry ? Math.min(0.32, 0.1 + fry * 0.06) : 0, 0.3);
      let seated = 0;
      for (const g of this.groups) if (g.table && g.state !== 'leave' && g.state !== 'angry') seated += g.members.length;
      A.ambient('chatter', Math.min(0.3, 0.03 + seated * 0.022), 1);
    }

    // ---------- tedarik bilgisayarı ----------
    // her tedarikçi her zaman listede: menüde olmayan ürünleri soluk görünür, sipariş edilemez
    pcItems(tab) {
      const sup = D.SUPPLIERS[tab];
      const need = new Set(this.neededKinds());
      const all = Object.keys(D.ING).filter((k) => D.ING[k].sup === sup.id && D.ING[k].unit).concat(Object.keys(D.STOCK).filter((k) => D.STOCK[k].sup === sup.id));
      return all.filter((k) => need.has(k)).concat(all.filter((k) => !need.has(k)));
    }
    pcTabs() { return D.SUPPLIERS.map((s, i) => i); }
    inMenu(k) { return this.neededKinds().includes(k); }
    pcMsg(o, text, ok) {
      if (!o.pc) return;
      o.pc.msg = text; o.pc.msgT = 1.8; o.pc.ok = !!ok;
    }
    updPC(o, dt) {
      const c = o.p.in, pc = o.pc;
      pc.t += dt;
      if (pc.msgT > 0) pc.msgT -= dt;
      const tabs = this.pcTabs();
      if (!tabs.includes(pc.tab)) pc.tab = tabs[0];
      const items = this.pcItems(pc.tab);
      if (c.nav === 'up') { pc.sel = (pc.sel + items.length - 1) % Math.max(1, items.length); A.play('nav'); }
      if (c.nav === 'down') { pc.sel = (pc.sel + 1) % Math.max(1, items.length); A.play('nav'); }
      const side = c.nav === 'left' || c.pressed('l') ? -1 : c.nav === 'right' || c.pressed('r') ? 1 : 0;
      if (side) {
        const i = tabs.indexOf(pc.tab);
        pc.tab = tabs[(i + (side < 0 ? tabs.length - 1 : 1)) % tabs.length];
        pc.sel = 0;
        A.play('nav');
      }
      o.pcTab = pc.tab;
      if (pc.sel >= items.length) pc.sel = 0;
      if (c.pressed('a') && pc.t > 0.1 && items[pc.sel]) {
        if (!this.inMenu(items[pc.sel])) { this.pcMsg(o, this.nameOf(items[pc.sel]) + ' menüye girince sipariş edilir'); A.play('error'); }
        else this.order(items[pc.sel], o, false);
      }
      if (c.pressed('b') || c.pressed('y')) { o.pc = null; A.play('back'); }
    }
  }
  Object.assign(Kitchen.prototype, K.World);
  K.Kitchen = Kitchen;

  // ---------- kayıt dosyası ----------
  K.loadSave = () => {
    try {
      const raw = localStorage.getItem(D.SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.v === 2 && d.name && d.day >= 1) return d;
      }
      // eski kayıt: isim, gün ve itibar korunur, kasa 2026 fiyatlarına taşınır
      const old = localStorage.getItem(D.OLD_SAVE_KEY);
      if (old) {
        const d = JSON.parse(old);
        if (d && d.name && d.day >= 1) {
          const map = { knife: ['knife', 2], stove: ['stove', 2], soap: ['sink', 2], plates: ['plates', 2], shoes: ['shoes', 1], music: ['music', 1], decor: ['decor', 2], menu: ['menu', 2], tips: ['tips', 2], depot: ['depot', 2], auto: ['auto', 1], chopper: ['chopbot', 1], waiterbot: ['waiterbot', 1], cleanbot: ['cleanbot', 1], dishbot: ['dishbot', 1] };
          const up = {};
          for (const id of d.owned || []) if (map[id]) up[map[id][0]] = map[id][1];
          return { v: 2, name: d.name, day: d.day, money: Math.max(75000, Math.round((+d.money || 0) * 150)), earned: Math.round((+d.earned || 0) * 150), rep: d.rep, up, served: d.served | 0, created: d.created || Date.now(), migrated: true };
        }
      }
    } catch (e) { /* bozuk kayıt: yeni dükkan */ }
    return null;
  };
  K.writeSave = (d) => { try { localStorage.setItem(D.SAVE_KEY, JSON.stringify(d)); } catch (e) { /* depolama kapalı */ } };
  K.CONST = { CHOP_T, COOK_T, BURN_T, FRY_T, FRY_BURN, SOUP_T, WASH_T, POUR_T, WIPE_T, RINSE_T, BAKE_T, BAKE_BURN, NUM, SPS, COLS, HATS, QUICK };
})();
