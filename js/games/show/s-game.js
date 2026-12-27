/* Altın Koltuk - yarışmanın akışı: roller, sorular, süre, jokerler, barajlar, ödül.
   Roller: host sunucu (en çok bir kişi), seat yarışmacı (bir kişi), crowd seyirci.
   Sunucu yoksa oyun kendi hızında sunar. Çizim s-stage.js ve s-ui.js içinde. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const S = FG.Show;
  const sfx = S.sfx, Bed = S.Bed;

  // Para basamakları. safe: baraj, yani geçilince kaybedilmeyen soru sırası (0'dan başlar)
  S.LADDERS = {
    short: { sums: [2000, 5000, 15000, 40000, 75000, 200000, 450000, 1000000], safe: [1, 4] },
    normal: { sums: [1000, 3000, 6000, 10000, 20000, 35000, 60000, 100000, 175000, 300000, 550000, 1000000], safe: [1, 6] },
    long: { sums: [500, 1000, 3000, 5000, 10000, 15000, 25000, 40000, 60000, 100000, 150000, 250000, 400000, 600000, 1000000], safe: [2, 8] },
  };
  const money = (S.money = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' TL');
  S.ROLES = {
    host: { n: 'Sunucu', d: 'Soruları okur, şıkları açar, cevabı açıklar. Alkış ve davul da senden.' },
    seat: { n: 'Yarışmacı', d: 'Altın koltuğa oturur. Jokerleri var, hedefi bir milyon.' },
    crowd: { n: 'Seyirci', d: 'Her soruda gizlice tahmin eder. Seyirci jokerinde oyu sayılır.' },
  };
  const RK = ['host', 'seat', 'crowd'];
  // jokerler. open: hangi barajdan sonra açılır (0: baştan)
  S.JOKERS = {
    half: { n: 'Yarı Yarıya', d: 'İki yanlış şık silinir', open: 0 },
    crowd: { n: 'Seyirci', d: 'Salon oy verir', open: 0 },
    phone: { n: 'Telefon', d: 'Bir tanıdığını ararsın', open: 0 },
    double: { n: 'Çift Cevap', d: 'Yanlış yaparsan bir hakkın daha olur', open: 1 },
    swap: { n: 'Soru Değiştir', d: 'Aynı basamaktan yeni soru gelir', open: 2 },
  };
  const JOK = (S.JOK = ['half', 'crowd', 'phone', 'double', 'swap', 'leave']);
  S.FRIENDS = [
    { n: 'Nermin Hoca', job: 'Tarih, Coğrafya, Türkçe', cats: 'tcd', look: { sp: 'bunny', hat: 'glasses', color: '#b06ad0' }, p: 1.25 },
    { n: 'Doktor Selim', job: 'Bilim, Yaşam, Genel Kültür', cats: 'byg', look: { sp: 'bear', hat: 'none', color: '#4aa3c9' }, p: 0.75 },
    { n: 'Muhabir Defne', job: 'Spor, Sanat, Müzik', cats: 'skm', look: { sp: 'cat', hat: 'phones', color: '#f0883e' }, p: 1.05 },
  ];
  const AUTO = { sp: 'penguin', hat: 'tophat', color: '#3f56a8' };
  const DIRV = { up: 0, right: 1, down: 2, left: 3 };
  const L4 = 'ABCD';
  const MEM = 'fg.show.roles';

  class Show {
    constructor(ctx) {
      this.ctx = ctx;
      this.noCount = true;
      this.endText = 'Yarışma Bitti';
      this.n = ctx.players.length;
      const lad = S.LADDERS[ctx.len] || S.LADDERS.normal;
      this.sums = lad.sums;
      this.safe = lad.safe;
      this.N = this.sums.length;
      this.all = this.n > 1 && ctx.opt !== 'one';
      this.qs = ctx.players.map((p, i) => ({
        p, i, look: C.lookOf(p), role: 'crowd', money: null, sat: false, rights: 0, guess: -1, ballot: -1, hits: 0, asked: 0,
        clap: 0, ready: false, flip: 0, in: {}, pkey: '', powner: null,
      }));
      for (const q of this.qs) if (q.p.in.picks) q.p.in.picks.length = 0;
      this.autoLook = AUTO;
      this.run = 0;
      this.t = 0;
      this.pt = 0;
      this.fxT = 0;
      this.pT = 0;
      this.prev = null;
      this.resetRun();
      this.assignRoles();
      this.stage = new S.Stage(this);
      S.Hello.load();
      this.phase = 'wait'; // tanıtım ekranı kapanınca ilk karede başlar
    }
    get host() { return this.qs.find((q) => q.role === 'host') || null; }
    get seat() { return this.qs.find((q) => q.role === 'seat') || null; }
    get crowd() { return this.qs.filter((q) => q.role === 'crowd'); }
    resetRun() {
      this.idx = 0;
      this.won = 0;
      this.used = {};
      this.q = null;
      this.lastCat = '';
      this.over = null;
      this.lad = 0;
      this.limit = 0;
      this.left = 0;
      this.clearQ();
    }
    clearQ() {
      this.opened = 0;
      this.out = [false, false, false, false];
      this.sel = -1;
      this.pend = null;
      this.cur = { r: 1, c: 0 };
      this.dbl = false;
      this.poll = null;
      this.tip = null;
      this.shown = false;
      this.result = '';
      this.vote = null;
      this.call = null;
      for (const q of this.qs) q.guess = -1;
    }
    // 0 ısınma .. 4 zirve
    tierOf(i) { return Math.min(4, Math.floor((i / this.N) * 5 + 0.001)); }
    // kaç baraj geçildi
    get gates() { return this.safe.filter((s) => this.won > s).length; }
    get safeMoney() { let m = 0; for (const s of this.safe) if (this.won > s) m = this.sums[s]; return m; }
    get nowMoney() { return this.won ? this.sums[this.won - 1] : 0; }
    limitOf(i) { return i <= this.safe[0] ? 20 : i <= this.safe[1] ? 45 : 0; }
    jokerState(id) {
      if (id === 'leave') return this.won ? 'on' : 'lock';
      if (this.used[id]) return 'used';
      return this.gates >= S.JOKERS[id].open ? 'on' : 'lock';
    }

    // ---------- akış ----------
    go(phase, data) {
      this.phase = phase;
      this.pt = 0;
      this.data = data || null;
      for (const q of this.qs) { if (q.p.in.picks) q.p.in.picks.length = 0; }
      const f = this['in_' + phase];
      if (f) f.call(this, data);
      this.pT = 0;
    }
    readInputs() {
      for (const q of this.qs) {
        const c = q.p.in, k = q.in;
        k.nav = c.nav;
        k.a = c.pressed('a'); k.b = c.pressed('b'); k.x = c.pressed('x'); k.y = c.pressed('y');
        k.pick = c.picks && c.picks.length ? c.picks.shift() : '';
      }
    }
    // Sahne ilerlesin mi? Sunucu varsa onun tuşu, yoksa yarışmacının tuşu ya da süre
    adv(min, auto) {
      if (this.pt < min) return false;
      const h = this.host;
      if (h) return h.in.a || h.in.pick === 'next';
      const s = this.seat;
      if (s && (s.in.a || s.in.pick === 'next')) return true;
      return this.pt >= auto;
    }

    update(dt) {
      if (this.phase === 'wait') { if (this.n === 1) this.startRun(); else this.go('roles'); }
      this.t += dt;
      this.pt += dt;
      if (this.fxT > 0) this.fxT -= dt;
      this.readInputs();
      this['up_' + this.phase](dt);
      if (this.phase !== 'roles' && this.phase !== 'done') this.extras(dt);
      this.lad = U.damp(this.lad, this.idx, 5, dt);
      this.stage.update(dt);
      this.panels(dt);
    }
    idle(dt) { this.t += dt; this.stage.update(dt); }
    draw(g) { this.stage.draw(g); this.drawUI(g); }
    destroy() {
      Bed.stop(0.3);
      S.Hello.stop();
      for (const q of this.qs) this.sendPanel(q, null);
      if (FG.Quick) FG.Quick.clear();
    }

    // Sunucunun ve seyircinin serbest tuşları: alkış, davul, şaşırma
    extras() {
      const h = this.host;
      if (h && this.fxT <= 0) {
        const k = h.in;
        if (k.x || k.pick === 'clap') { sfx('applause', 0.8); this.stage.cheer(1.6); this.fxT = 0.7; }
        else if (k.y || k.pick === 'drum') { sfx('drum'); this.stage.hit(0.6); this.fxT = 1.3; }
        else if ((k.b || k.pick === 'sure') && (this.phase === 'final' || (this.phase === 'think' && this.pend && this.pend.k === 'opt'))) {
          sfx('ask');
          this.sure = 1.6;
          this.stage.hit(0.8);
          if (this.seat) I.feel(this.seat.p.device, 'beat');
          this.fxT = 1.2;
        }
      }
      for (const q of this.crowd) {
        if (q.clap > 0) q.clap -= 1 / 60;
        const k = q.in;
        if ((k.a || k.x || k.pick === 'clap') && q.clap <= 0.35) { q.clap = 0.5; sfx('clap', -0.5); }
        else if ((k.y || k.pick === 'ooh') && this.fxT <= 0) { sfx('ooh'); this.fxT = 1.2; q.clap = 0.3; }
      }
      if (this.sure > 0) this.sure -= 1 / 60;
    }

    // ---------- rol seçimi ----------
    assignRoles() {
      const qs = this.qs;
      if (this.n === 1) { qs[0].role = 'seat'; return; }
      let mem = {};
      try { mem = JSON.parse(localStorage.getItem(MEM) || '{}') || {}; } catch (e) { mem = {}; }
      const m = (q) => (RK.includes(mem[q.p.name]) ? mem[q.p.name] : '');
      const seat = qs.find((q) => m(q) === 'seat') || qs.find((q) => !m(q) && q.i > 0) || qs[1];
      const known = qs.every((q) => q === seat || m(q));
      const host = qs.find((q) => q !== seat && m(q) === 'host') || (known ? null : qs.find((q) => q !== seat && !m(q)) || null);
      for (const q of qs) q.role = q === seat ? 'seat' : q === host ? 'host' : 'crowd';
    }
    nextRoles() {
      // sıradaki yarışmacı koltuğa geçer, önceki yarışmacı onun yerini alır
      const old = this.prev, qs = this.qs;
      for (let k = 1; k <= this.n; k++) {
        const q = qs[(old.i + k) % this.n];
        if (q.sat) continue;
        const r = q.role;
        q.role = 'seat';
        old.role = r;
        return;
      }
    }
    in_roles() {
      A.Music.play('show');
      this.stage.shot('roles');
      this.stage.mood('idle');
      A.ambient('murmur', 0.16, 0.8);
      for (const q of this.qs) { q.ready = false; q.flip = 0; }
      A.play('card');
    }
    canRole(q, r) {
      if (r === 'seat' && q.sat) return false;
      if (r === 'crowd') return true;
      const o = this.qs.find((x) => x !== q && x.role === r);
      return !o || (!o.ready && !(q.role === 'seat' && o.sat));
    }
    up_roles(dt) {
      if (this.pt < 0.35) return;
      for (const q of this.qs) {
        const k = q.in;
        if (q.flip > 0) q.flip = Math.max(0, q.flip - dt);
        if (!q.ready) {
          if (k.nav === 'left' || k.nav === 'right') {
            const d = k.nav === 'left' ? -1 : 1;
            let j = RK.indexOf(q.role);
            for (let s = 0; s < 3; s++) {
              j = (j + d + 3) % 3;
              if (RK[j] === q.role || !this.canRole(q, RK[j])) continue;
              const o = RK[j] !== 'crowd' && this.qs.find((x) => x !== q && x.role === RK[j]);
              if (o) { o.role = q.role; o.flip = 0.25; }
              q.role = RK[j];
              q.flip = 0.25;
              break;
            }
            A.play(q.flip === 0.25 ? 'poof' : 'error', { v: 0.6 });
          }
          if (k.a) { q.ready = true; A.play('select'); I.rumble(q.p.device, 0.3, 60); }
        } else if (k.b) { q.ready = false; A.play('back'); }
      }
      if (this.qs.every((q) => q.ready)) {
        if (this.seat && !this.seat.sat) this.confirmRoles();
        else { for (const q of this.qs) q.ready = false; A.play('error'); this.warnT = 2; }
      }
      if (this.warnT > 0) this.warnT -= dt;
    }
    confirmRoles() {
      if (!this.seat || this.seat.sat) { const s = this.qs.find((q) => !q.sat); const o = this.seat; if (o) o.role = s.role; s.role = 'seat'; }
      let mem = {};
      try { mem = JSON.parse(localStorage.getItem(MEM) || '{}') || {}; } catch (e) { mem = {}; }
      if (!this.run) for (const q of this.qs) mem[q.p.name] = q.role;
      try { localStorage.setItem(MEM, JSON.stringify(mem)); } catch (e) { /* kayıt yoksa seçim bu oyunla sınırlı */ }
      this.startRun();
    }
    startRun() {
      this.resetRun();
      this.run++;
      this.go('open');
    }

    // ---------- açılış ----------
    in_open() {
      A.Music.stop(0.5);
      Bed.stop(0.3);
      A.ambient('murmur', 0.05, 0.4);
      this.first = this.run === 1;
      // tanıtılacak kişiler: sunucu, yarışmacı, seyirciler
      const h = this.host, list = [];
      if (h) list.push({ q: h, r: 'Sunucu' });
      else list.push({ look: AUTO, name: 'Penguen Bey', r: 'Sunucu', color: AUTO.color });
      list.push({ q: this.seat, r: 'Yarışmacı' });
      const cr = this.crowd;
      if (cr.length) list.push({ qs: cr, r: cr.length > 1 ? 'Seyirciler' : 'Seyirci' });
      // ilk açılışta sunucu önce salonu karşılar, yarışmacı ve seyirciler karşılama bitince tanıtılır
      this.cast = list.map((c, i) => Object.assign(c, { t: this.first ? (i ? Infinity : 4.9) : 0.7 + i * 1.5, on: false }));
      this.openEnd = this.first ? Infinity : this.cast[this.cast.length - 1].t + 2.1;
      this.hi = this.first ? { i: 0, at: 5.6, from: 0, to: 0, clap: false } : null;
      if (this.first) { sfx('open'); this.stage.shot('dark'); }
      else { sfx('intro', 0); this.stage.shot('wide'); this.stage.mood('gold'); }
      this.lit = !this.first;
    }
    up_open() {
      if (!this.lit && this.pt >= 1.55) { this.lit = true; this.stage.shot('title'); this.stage.mood('gold'); this.stage.flash(1); this.stage.cheer(4); this.stage.jets(2.2); FX.shake(8); FX.confetti(960, 60, 50, ['#ffc83d', '#f4ecdc', '#e0902b']); }
      if (this.first && !this.signed && this.pt >= 4.7) { this.signed = true; this.stage.shot('wide'); }
      this.cast.forEach((c, i) => {
        if (!c.on && this.pt >= c.t) {
          c.on = true;
          sfx('intro', i);
          this.stage.cheer(1.2);
          this.stage.focus(i === 0 ? 'host' : i === 1 ? 'seat' : 'crowd');
          if (i === 1) this.stage.jets(1);
        }
      });
      if (this.hi) this.greet(this.hi);
      const skip = this.qs.some((q) => (q.role !== 'crowd') && (q.in.a || q.in.pick === 'next'));
      if ((skip && this.pt > 1.8) || this.pt > this.openEnd) this.go('ladder');
    }

    // Karşılama: sunucunun cinsiyetine göre erkek ya da kadın sesi, yazısı balonda. Ses kapalıysa balon aynı süre durur
    greet(h) {
      if (h.clap && this.pt > h.to - 0.15) { h.clap = false; sfx('applause', 0.85); this.stage.cheer(2.4); }
      if (this.pt < h.at) return;
      if (h.i < S.HELLO.length) {
        const L = S.HELLO[h.i], d = S.Hello.play(this.host ? this.host.p.gender : 'e', h.i) || L.dur;
        if (!h.i) A.Music.play('show');
        h.lines = L.lines;
        h.from = this.pt;
        h.to = this.pt + d + 0.1;
        h.clap = !h.i;
        h.i++;
        h.at = h.to + (h.i < S.HELLO.length ? 1.1 : 0.1);
        return;
      }
      this.hi = null;
      this.cast.slice(1).forEach((c, i) => { c.t = this.pt + i * 1.5; });
      this.openEnd = this.pt + (this.cast.length - 2) * 1.5 + 2.1;
    }

    // ---------- basamak ekranı ----------
    in_ladder() {
      S.Hello.stop();
      A.Music.stop(0.7);
      Bed.stop(0.6);
      A.ambient('murmur', 0.11, 0.6);
      this.clearQ();
      this.q = null;
      this.limit = this.limitOf(this.idx);
      this.stage.shot('ladder');
      this.stage.mood('idle');
      sfx('step', this.idx);
    }
    up_ladder() {
      if (this.adv(0.9, 2.8)) this.newQuestion();
    }
    newQuestion() {
      this.clearQ();
      this.q = S.draw(this.tierOf(this.idx), this.lastCat);
      this.lastCat = this.q.cat;
      this.go('ask');
    }

    // ---------- soru okunur, şıklar açılır ----------
    in_ask() {
      A.ambient('murmur', 0.0001, 0.3);
      sfx('lights', this.idx);
      this.stage.shot('play');
      this.stage.mood('dark');
      this.stage.sweep();
      this.qOn = false;
      this.optT = 0;
      this.left = this.limit; // saat inerken dolu süreyi gösterir
    }
    up_ask() {
      if (!this.qOn) {
        if (this.pt < 1.25) return;
        this.qOn = true;
        this.pt = 2;
        sfx('question');
        Bed.play('read', 0, this.idx);
        this.stage.mood('think');
        this.readT = 2 + U.clamp(1.2 + this.q.q.length * 0.055, 2.4, 6);
        return;
      }
      if (this.opened < 4) {
        const wait = this.opened ? this.optT + 0.85 : this.readT;
        if (this.adv(this.opened ? this.optT + 0.22 : 2.5, wait)) {
          sfx('opt', this.opened);
          this.opened++;
          this.optT = this.pt;
        }
        return;
      }
      if (this.adv(this.optT + 0.3, this.optT + 0.9)) this.startThink();
    }
    startThink() {
      this.left = this.limit;
      for (const q of this.qs) { q.asked += q.role === 'crowd' ? 1 : 0; }
      if (this.limit) sfx('start');
      this.go('think');
    }

    // ---------- düşünme ----------
    in_think() {
      this.stage.shot('play');
      this.stage.mood('think');
      Bed.play('think', this.idx <= this.safe[0] ? 0 : this.idx <= this.safe[1] ? 1 : 2, this.idx);
      this.beatT = 0;
    }
    tick(n) {
      sfx('tick', n, n % 2 === 1);
      this.tickP = 1;
      if (n <= 10) {
        this.stage.pulse(0.3 + (10 - n) * 0.07);
        I.feel(this.seat.p.device, 'beat');
        if (n <= 5) { FX.shake(2 + (5 - n) * 0.8); this.stage.hit(0.35); }
      }
    }
    up_think(dt) {
      const s = this.seat, k = s.in;
      if (this.tickP > 0) this.tickP = Math.max(0, this.tickP - dt * 3);
      if (this.limit) {
        const a = Math.ceil(this.left);
        this.left -= dt;
        const b = Math.ceil(this.left);
        if (b !== a && b > 0) this.tick(b);
        Bed.heat = U.clamp((11 - this.left) / 10, 0, 1);
        if (this.left <= 0) {
          this.left = 0;
          // seçili şık varsa son saniyede kilitlenir, yoksa süre dolar
          if (this.pend && this.pend.k === 'opt') this.lock(this.pend.i);
          else this.go('timeout');
          return;
        }
      } else Bed.heat = U.clamp((this.pt - 30) / 60, 0, 0.6);

      this.guesses();
      const pk = k.pick;
      if (this.pend) {
        this.pend.t += dt;
        const p = this.pend;
        // çift basış korunur; telefonda "Son Kararım" şıklardan ayrı düğme olduğu için beklemez
        if ((k.a && p.t > 0.25) || (pk === 'yes' && (p.k === 'opt' || p.t > 0.25))) {
          this.pend = null;
          if (p.k === 'opt') this.lock(p.i);
          else this.useJoker(p.id);
          return;
        }
        if (k.b || pk === 'no') { this.pend = null; sfx('unmark'); return; }
      }
      if (pk) {
        if (/^o[0-3]$/.test(pk)) this.mark(+pk[1]);
        else if (pk[0] === 'j' && JOK.includes(pk.slice(1))) this.askJoker(pk.slice(1));
        return;
      }
      if (k.nav) {
        const c = this.cur, was = c.r + '' + c.c;
        if (this.pend) { this.pend = null; sfx('unmark'); }
        if (k.nav === 'up') { if (c.r === 2) c.r = 1; else if (c.r === 1) { c.r = 0; c.c = c.c ? 4 : 1; } }
        else if (k.nav === 'down') { if (c.r === 0) { c.r = 1; c.c = c.c > 2 ? 1 : 0; } else if (c.r === 1) c.r = 2; }
        else c.c = U.clamp(c.c + (k.nav === 'left' ? -1 : 1), 0, c.r === 0 ? JOK.length - 1 : 1);
        if (was !== c.r + '' + c.c) sfx('move');
      }
      if (k.a) {
        const c = this.cur;
        if (c.r === 0) this.askJoker(JOK[c.c]);
        else this.mark((c.r - 1) * 2 + c.c);
      }
    }
    mark(i) {
      if (this.out[i]) { A.play('error'); return; }
      this.cur = { r: 1 + (i >> 1), c: i & 1 };
      this.pend = { k: 'opt', i, t: 0 };
      sfx('mark');
      I.rumble(this.seat.p.device, 0.4, 70);
    }
    askJoker(id) {
      const st = this.jokerState(id);
      this.cur = { r: 0, c: JOK.indexOf(id) };
      if (st !== 'on') { A.play('error'); this.jokShake = { id, t: 0.4 }; return; }
      this.pend = { k: 'jok', id, t: 0 };
      A.play('select');
    }
    useJoker(id) {
      if (id === 'leave') return this.go('left');
      if (id !== 'phone') this.used[id] = true;
      sfx('joker');
      if (id === 'half') this.go('half');
      else if (id === 'crowd') this.go('vote');
      else if (id === 'phone') this.go('phone');
      else if (id === 'double') { this.dbl = true; this.go('dbl'); }
      else if (id === 'swap') this.newQuestion();
    }
    // seyircilerin gizli tahmini: yön tuşu ya da telefondaki şık
    guesses() {
      for (const q of this.crowd) {
        const k = q.in;
        let i = k.nav ? DIRV[k.nav] : -1;
        if (/^v[0-3]$/.test(k.pick)) i = +k.pick[1];
        if (i < 0 || this.out[i] || q.guess === i) continue;
        if (q.guess < 0) A.play('lock', { p: 1.1 });
        q.guess = i;
      }
    }

    // ---------- jokerler ----------
    in_half() {
      const bad = U.shuffle([0, 1, 2, 3].filter((i) => i !== this.q.ok && !this.out[i]));
      this.cut = bad.slice(0, Math.min(2, Math.max(1, bad.length - 1)));
      this.cutN = 0;
      Bed.heat = 0;
    }
    up_half() {
      while (this.cutN < this.cut.length && this.pt > 0.7 + this.cutN * 0.55) {
        const i = this.cut[this.cutN];
        this.out[i] = true;
        sfx('zap', this.cutN);
        this.stage.hit(0.5);
        FX.shake(5);
        this.burstOpt(i, ['#ffc83d', '#ff8a3d', '#f4ecdc']);
        for (const q of this.crowd) if (q.guess === i) q.guess = -1;
        this.cutN++;
      }
      if (this.pt > 0.7 + this.cut.length * 0.55 + 0.5) this.go('think');
    }
    up_dbl() { if (this.pt > 1.9 || this.adv(0.9, 1.9)) this.go('think'); }

    // seyirci oylaması: salonun oyları, varsa gerçek seyircilerin oyu daha ağır
    in_vote() {
      Bed.play('vote', 0, this.idx);
      this.stage.mood('vote');
      for (const q of this.crowd) q.ballot = q.guess;
      this.vote = { on: true, w: [0, 0, 0, 0], v: [0, 0, 0, 0], tk: 0 };
    }
    pollResult() {
      const ok = this.q.ok, live = [0, 1, 2, 3].filter((i) => !this.out[i]), wr = U.shuffle(live.filter((i) => i !== ok));
      let p = [0.8, 0.68, 0.53, 0.4, 0.3][this.q.tier] + U.rand(-0.07, 0.09);
      if (live.length === 2) p += (1 - p) * 0.4;
      const w = [0, 0, 0, 0];
      w[ok] = p;
      let rest = 1 - p;
      wr.forEach((i, k) => {
        const s = k === wr.length - 1 ? rest : rest * (this.q.tier >= 3 && Math.random() < 0.45 ? U.rand(0.6, 0.85) : U.rand(0.3, 0.55));
        w[i] = s;
        rest -= s;
      });
      for (const q of this.crowd) if (q.ballot >= 0 && live.includes(q.ballot)) { for (let i = 0; i < 4; i++) w[i] *= 0.92; w[q.ballot] += 0.08; }
      const sum = w.reduce((a, b) => a + b, 0), out = w.map((x) => Math.floor((x / sum) * 100));
      let miss = 100 - out.reduce((a, b) => a + b, 0);
      for (const i of live) { if (miss <= 0) break; out[i]++; miss--; }
      return out;
    }
    up_vote(dt) {
      const v = this.vote, cr = this.crowd;
      if (v.on) {
        for (const q of cr) {
          const k = q.in;
          let i = k.nav ? DIRV[k.nav] : -1;
          if (/^v[0-3]$/.test(k.pick)) i = +k.pick[1];
          if (i >= 0 && !this.out[i] && q.ballot !== i) { q.ballot = i; q.guess = i; A.play('lock'); }
        }
        v.tk -= dt;
        if (v.tk <= 0) { v.tk = 0.11; const i = U.randi(0, 3); if (!this.out[i]) { v.w[i] = U.rand(0.15, 0.95); sfx('bar', v.w[i]); } }
        for (let i = 0; i < 4; i++) { v.w[i] *= Math.exp(-dt * 1.6); v.v[i] = U.damp(v.v[i], v.w[i], 10, dt); }
        const end = cr.length ? (cr.every((q) => q.ballot >= 0) ? 4.2 : 9.5) : 4.6;
        if (this.pt > end) {
          v.on = false;
          this.poll = this.pollResult();
          this.pt = 0;
          Bed.stop(0.15);
          sfx('votes');
          this.stage.flash(0.4);
        }
      } else {
        for (let i = 0; i < 4; i++) v.v[i] = U.damp(v.v[i], this.poll[i] / 100, 7, dt);
        const s = this.seat;
        if ((this.pt > 1 && (s.in.a || s.in.pick === 'next')) || this.adv(1, 6)) { this.vote = null; this.go('think'); }
      }
    }

    // telefon jokeri: önce kimi arayacağını seçer
    in_phone() { this.call = { step: 'pick', c: 0, line: 0, ch: 0 }; Bed.heat = 0; }
    up_phone(dt) {
      const c = this.call, s = this.seat, k = s.in;
      if (c.step === 'pick') {
        if (k.nav === 'left' || k.nav === 'right') { c.c = (c.c + (k.nav === 'left' ? 2 : 1)) % 3; sfx('move'); }
        if (k.b || k.pick === 'no') { this.call = null; this.go('think'); return; }
        const m = /^c([0-2])$/.exec(k.pick);
        if (m) c.c = +m[1];
        if (m || (k.a && this.pt > 0.3)) {
          this.used.phone = true;
          c.step = 'dial';
          c.f = S.FRIENDS[c.c];
          c.n = 0;
          this.pt = 0;
          Bed.stop(0.5);
          this.makeAnswer(c);
        }
        return;
      }
      if (c.step === 'dial') {
        while (c.n < 7 && this.pt > 0.15 + c.n * 0.14) { sfx('dtmf', U.randi(0, 11)); c.n++; }
        if (c.n === 7 && this.pt > 1.5) { sfx('ring'); c.n = 8; }
        if (c.n === 8 && this.pt > 3.1) { sfx('pickup'); c.n = 9; }
        if (this.pt > 3.4) { c.step = 'talk'; this.pt = 0; }
        return;
      }
      const L = c.lines[c.line];
      if (c.ch < L.length) {
        const was = Math.floor(c.ch / 2);
        c.ch = Math.min(L.length, c.ch + dt * 34);
        if (Math.floor(c.ch / 2) !== was) sfx('talk', c.f.p);
        if (k.a && this.pt > 0.3) c.ch = L.length;
        if (c.ch >= L.length) this.pt = 0;
      } else if (c.line < c.lines.length - 1) {
        if (this.pt > 0.8 || k.a) { c.line++; c.ch = 0; this.pt = 0; }
      } else {
        this.tip = { i: c.ans, n: c.f.n };
        if (this.pt > 0.4 && (k.a || k.pick === 'next' || this.adv(0.4, 4.5))) { sfx('pickup'); this.call = null; this.go('think'); }
      }
    }
    makeAnswer(c) {
      const q = this.q, live = [0, 1, 2, 3].filter((i) => !this.out[i]), wr = live.filter((i) => i !== q.ok);
      const mine = c.f.cats.includes(q.cat);
      let p = [0.97, 0.88, 0.72, 0.52, 0.36][q.tier] + (mine ? 0.2 : -0.06);
      if (live.length === 2) p += (1 - p) * 0.4;
      p = U.clamp(p, 0.2, 0.98);
      const right = Math.random() < p || !wr.length;
      c.ans = right ? q.ok : U.pick(wr);
      const conf = U.clamp(p + U.rand(-0.1, 0.1) + (right ? 0.04 : -0.16), 0.15, 0.98), t = L4[c.ans] + ', ' + q.opts[c.ans];
      const hello = { 'Nermin Hoca': 'Alo? Aa, sen misin! Bak heyecanlandım, söyle bakalım.', 'Doktor Selim': 'Alo, buyurun. Hastam bekliyor, çabuk sor.', 'Muhabir Defne': 'Alo! Yayındayım ama senin için bir dakikam var.' }[c.f.n];
      c.lines = [hello, conf > 0.8 ? 'Dur, bunu biliyorum!' : conf > 0.55 ? 'Hmm, bir düşüneyim.' : 'Eyvah, zor yerden sormuşlar.',
        conf > 0.8 ? 'Cevap ' + t + '. Kesin eminim!' : conf > 0.6 ? 'Bence ' + t + '. Yüzde ' + Math.round(conf * 20) * 5 + ' eminim.' : conf > 0.4 ? 'Galiba ' + t + '. Ama yemin edemem.' : 'Atıyorum: ' + t + '. Bana güvenme.'];
    }

    // ---------- son karar ----------
    lock(i) {
      this.sel = i;
      this.pend = null;
      this.go('final');
    }
    in_final() {
      sfx('lock', this.idx);
      Bed.play('final', 0, this.idx);
      this.stage.shot('final');
      this.stage.mood('final');
      this.stage.hit(1);
      FX.shake(7);
      I.rumble(this.seat.p.device, 0.8, 200);
      this.beat = 0;
    }
    up_final(dt) {
      this.beat += dt;
      if (this.beat > 1.15) { this.beat = 0; I.feel(this.seat.p.device, 'beat'); this.stage.pulse(1); this.stage.hit(0.3); }
      const t = this.q.tier;
      if (this.adv(1.1, 2.6 + t * 0.55 + (this.idx === this.N - 1 ? 1.4 : 0))) this.go('reveal');
    }
    in_reveal() { Bed.stop(0.06); this.shown = false; }
    up_reveal() {
      if (!this.shown) {
        if (this.pt < 0.5) return;
        this.shown = true;
        const ok = this.sel === this.q.ok, s = this.seat;
        if (!ok && this.dbl) {
          // çift cevap: ilk yanlış silinir, yarışma sürer
          this.result = 'miss';
          sfx('miss');
          this.stage.hit(0.8);
          I.feel(s.p.device, 'oops', 'Bir Hak Daha');
          return;
        }
        for (const q of this.crowd) if (q.guess === this.q.ok) q.hits++;
        if (ok) {
          this.result = 'right';
          s.rights++;
          this.won = this.idx + 1;
          const gate = this.safe.includes(this.idx);
          if (this.won < this.N) sfx(gate ? 'safe' : 'right', this.q.tier >= 3 ? 2 : this.q.tier >= 1 ? 1 : 0);
          this.stage.mood('right');
          this.stage.shot('joy');
          this.stage.flash(0.8);
          this.stage.cheer(gate ? 3.4 : 2.2);
          this.burstOpt(this.q.ok, ['#2fbf71', '#ffc83d', '#f4ecdc']);
          this.stage.jets(gate ? 2.4 : 0.7 + this.q.tier * 0.3);
          if (gate) this.stage.rain(3.2);
          if (gate || this.q.tier >= 3) FX.confetti(780, 40, gate ? 90 : 50);
          I.feel(s.p.device, 'win', 'Doğru');
        } else {
          this.result = 'wrong';
          sfx('wrong');
          this.stage.mood('wrong');
          this.stage.shot('sad');
          FX.shake(16);
          I.feel(s.p.device, 'lose', 'Yanlış Cevap');
        }
        return;
      }
      if (this.result === 'miss') {
        if (this.pt > 2.1) {
          this.out[this.sel] = true;
          for (const q of this.crowd) if (q.guess === this.sel) q.guess = -1;
          this.dbl = false;
          this.sel = -1;
          this.shown = false;
          this.result = '';
          if (this.limit) this.left = Math.max(this.left, 12);
          this.cur = { r: 1, c: 0 };
          this.go('think');
        }
        return;
      }
      if (!this.adv(2.1, 4.2 + this.q.note.length * 0.045)) return;
      if (this.result === 'wrong') return this.go('over', { kind: 'lose', money: this.safeMoney });
      if (this.won === this.N) return this.go('over', { kind: 'win', money: this.sums[this.N - 1] });
      const g = this.safe.indexOf(this.idx);
      this.idx++;
      if (g >= 0) this.go('unlock', { gate: g, money: this.nowMoney });
      else this.go('ladder');
    }
    in_unlock(d) {
      this.stage.shot('ladder');
      this.stage.mood('gold');
      this.news = d.gate === 0 ? [{ id: 'double' }] : [{ id: 'swap' }, { id: 'time' }];
      sfx('unlock');
      A.ambient('murmur', 0.1, 0.6);
    }
    up_unlock() { if (this.adv(1.4, 5)) this.go('ladder'); }

    in_timeout() {
      Bed.stop(0.05);
      this.shown = false;
      sfx('timeout');
      this.stage.mood('wrong');
      this.stage.shot('sad');
      FX.shake(18);
      I.feel(this.seat.p.device, 'lose', 'Süre Doldu');
    }
    up_timeout() {
      if (!this.shown && this.pt > 1.6) { this.shown = true; for (const q of this.crowd) if (q.guess === this.q.ok) q.hits++; A.play('lock'); }
      if (this.adv(2.8, 5.4)) this.go('over', { kind: 'time', money: this.safeMoney });
    }
    in_left() {
      Bed.stop(0.3);
      this.shown = false;
      sfx('leave');
      this.stage.mood('gold');
      this.stage.shot('joy');
      this.stage.cheer(3.5);
      this.stage.rain(2.6);
      I.feel(this.seat.p.device, 'win', 'Güzel Karar');
    }
    up_left() {
      if (!this.shown && this.pt > 2.2) { this.shown = true; for (const q of this.crowd) if (q.guess === this.q.ok) q.hits++; A.play('lock'); }
      if (this.adv(3, 6)) this.go('over', { kind: 'left', money: this.nowMoney });
    }

    // ---------- kapanış ----------
    in_over(d) {
      const s = this.seat;
      this.over = d;
      s.money = d.money;
      s.sat = true;
      this.prev = s;
      this.stage.shot('over');
      A.ambient('murmur', 0.12, 0.8);
      if (d.kind === 'win') {
        sfx('million');
        this.stage.mood('million');
        this.stage.cheer(9);
        FX.confetti(960, 40, 170);
        this.stage.jets(7);
        this.stage.rain(10);
        I.feel(s.p.device, 'win', 'Bir Milyon');
      } else {
        this.stage.mood(d.money ? 'gold' : 'idle');
        if (d.money) { sfx('cash'); sfx('applause', 0.8); this.stage.cheer(2.6); }
      }
    }
    up_over() {
      if (this.over.kind === 'win') {
        const k = Math.floor(this.pt / 1.5);
        if (k !== this.ck && this.pt < 9) { this.ck = k; FX.confetti(U.rand(400, 1500), 30, 60); this.stage.flash(0.3); }
      }
      if (this.pt > (this.over.kind === 'win' ? 4 : 1.6) && this.qs.some((q) => q.in.a || q.in.pick === 'next')) {
        if (this.all && this.qs.some((q) => !q.sat)) { this.nextRoles(); this.go('roles'); }
        else this.finish();
      }
    }
    in_done() { this.stage.shot('wide'); }
    up_done() { /* sonuç ekranı bekleniyor */ }
    finish() {
      this.go('done');
      const scores = {}, display = {}, res = { scores, display };
      for (const q of this.qs) {
        scores[q.p.slot] = q.money || 0;
        display[q.p.slot] = q.money != null ? money(q.money) : q.role === 'host' ? 'Sunucu' : q.hits + ' / ' + q.asked + ' Tahmin';
      }
      if (this.ctx.teams) {
        res.teamDisplay = {};
        for (const t of this.ctx.teams) res.teamDisplay[t.id] = money(t.members.reduce((a, m) => a + (scores[m.slot] || 0), 0));
      }
      if (this.n > 1 && !this.all) {
        // tek yarışma: kaybeden yok, herkes katkısına göre turnuva puanı alır
        const s = this.seat, pts = {};
        for (const q of this.qs) pts[q.p.slot] = q === s ? (this.won === this.N ? 3 : this.gates) : q.role === 'host' ? 1 : q.asked && q.hits / q.asked >= 0.5 ? 1 : 0;
        res.coop = { headline: s.p.name + ' ' + money(s.money) + ' Kazandı', color: s.p.color, pts, winners: [s.p.slot] };
      }
      this.ctx.end(res);
    }

    // ---------- telefon ekranı ----------
    // Telefonla oynayanın elinde rolüne göre kart olur: sunucuda soru ve düğmeler, yarışmacıda şıklar ve jokerler
    nextLabel() {
      const p = this.phase;
      if (p === 'open' || p === 'unlock' || p === 'reveal' || p === 'timeout' || p === 'left' || p === 'over') return 'Devam';
      if (p === 'ladder') return 'Soruyu Göster';
      if (p === 'ask') return !this.qOn ? '' : this.opened < 4 ? L4[this.opened] + ' Şıkkını Aç' : this.limit ? 'Süreyi Başlat' : 'Söz Yarışmacıda';
      if (p === 'final') return 'Cevabı Açıkla';
      if (p === 'vote') return this.vote && !this.vote.on ? 'Devam' : '';
      if (p === 'phone') return this.tip ? 'Devam' : '';
      return '';
    }
    optState(i, host) {
      if (this.shown && i === this.q.ok && this.result !== 'miss') return 'ok';
      if (this.shown && i === this.sel) return 'no';
      if (this.out[i]) return 'off';
      if (this.sel === i || (this.pend && this.pend.k === 'opt' && this.pend.i === i)) return 'mark';
      if (i >= this.opened) return host ? 'soon' : 'hide';
      return '';
    }
    panelFor(q) {
      const P = this.phase;
      if (P === 'roles' || P === 'done' || P === 'wait') return null;
      const role = q.role, host = role === 'host', o = { r: role, h: '', q: '', o: [], n: '', a: [], s: 0 };
      const nx = this.nextLabel(), leads = host || (!this.host && role === 'seat') || P === 'over';
      o.h = P === 'open' ? 'Altın Koltuk' : P === 'over' ? money(this.over.money) : (this.idx + 1) + '. Soru · ' + money(this.sums[this.idx]);
      if (this.q && (P !== 'ask' || this.qOn)) {
        o.q = this.q.q;
        o.o = this.q.opts.map((t, i) => { const s = this.optState(i, host); return { t: s === 'hide' || s === 'off' ? '' : t, s }; });
        if (host && P === 'final') o.o[this.q.ok].k = 1; // sunucu doğru cevabı kilitlenince görür
        if (this.shown && this.result !== 'miss') o.n = this.q.note;
      }
      if (P === 'think' && this.limit) o.s = Math.ceil(this.left);
      if (leads && nx) o.a.push(['next', nx, 1]);
      if (host) {
        if (P === 'final' || (P === 'think' && this.pend && this.pend.k === 'opt')) o.a.push(['sure', 'Emin misin?', 0]);
        o.a.push(['clap', 'Alkış', 0], ['drum', 'Davul', 0]);
        if (!o.n) o.n = P === 'ladder' ? 'Salonu ısıt, sonra soruyu göster.' : P === 'ask' ? 'Soruyu yüksek sesle oku, şıkları tek tek aç.' : P === 'final' ? 'Doğru cevap yeşil çerçeveli. Bekletmek serbest.' : P === 'think' ? 'Söz yarışmacıda.' : '';
      } else if (role === 'seat') {
        if (P === 'think') {
          if (this.pend) {
            const jk = this.pend.k === 'jok';
            o.n = !jk ? 'Son kararın mı?' : this.pend.id === 'leave' ? money(this.nowMoney) + ' ile çekiliyor musun?' : S.JOKERS[this.pend.id].n + ' jokerini kullanıyor musun?';
            o.a.push(['yes', jk ? 'Evet' : 'Son Kararım', 1], ['no', 'Vazgeç', 0]);
          } else for (const id of JOK) if (this.jokerState(id) === 'on') o.a.push(['j' + id, id === 'leave' ? 'Çekil' : S.JOKERS[id].n, 0]);
          o.tap = 'o';
        } else if (P === 'vote' && !this.vote.on && !o.a.length) o.a.push(['next', 'Devam', 1]);
        else if (P === 'phone') {
          if (this.call.step === 'pick') { o.n = 'Kimi arıyorsun?'; S.FRIENDS.forEach((f, i) => o.a.push(['c' + i, f.n + ' · ' + f.job, 0])); o.a.push(['no', 'Vazgeç', 0]); }
          else if (this.tip && !o.a.length) o.a.push(['next', 'Kapat', 1]);
        } else if (P === 'final') o.n = 'Kilitlendi. Derin nefes al.';
      } else {
        if (P === 'think' || (P === 'vote' && this.vote.on)) {
          o.tap = 'v';
          const g = P === 'vote' ? q.ballot : q.guess;
          if (g >= 0) o.o[g].s = 'mark';
          o.n = P === 'vote' ? 'Yarışmacı sana soruyor. Oyunu ver!' : g >= 0 ? 'Tahminin gizli. Değiştirebilirsin.' : 'Sence hangisi? Kimse görmez.';
        } else if (this.sel >= 0 || this.shown) { if (q.guess >= 0 && o.o[q.guess] && !o.o[q.guess].s) o.o[q.guess].s = 'mine'; }
        o.a.push(['clap', 'Alkışla', 0], ['ooh', 'Oooo!', 0]);
      }
      return o;
    }
    sendPanel(q, p, key) {
      const c = q.p.in;
      if (!c.phone || !c.send) return;
      const k = p ? key || JSON.stringify(p) : 'null';
      if (k === q.pkey && q.powner === c.sendOwner) return;
      q.pkey = k;
      q.powner = c.sendOwner;
      c.send({ t: 'panel', p });
    }
    panels(dt) {
      this.pT -= dt;
      if (this.pT > 0) return;
      this.pT = 0.08;
      for (const q of this.qs) if (q.p.in.phone) this.sendPanel(q, this.panelFor(q));
    }
  }
  S.Game = Show;
})();
