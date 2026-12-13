/* Mutfak Kaosu: gün akışı, hikaye açılışı, mutfak turu ve gün arası telefon uygulamaları */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, C = FG.Char;
  const K = FG.K, D = K.D, G = K.G, Voice = K.Voice;
  const W = 1920;
  const { QUICK } = K.CONST;

  const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  // ---------- mutfak turu (zemin kat koordinatları) ----------
  const TOUR = [
    { r: [[1, 0, 12, 0], [0, 1, 0, 2], [1, 14, 3, 14]], t: 'Malzeme Kasaları', d: 'Malzemeyi buradan alırsın. Kasanın üstünde kaç porsiyon kaldığı yazar. Menüde olmayan kasalar kapalı durur.' },
    { r: [[0, 3, 0, 3]], t: 'Sipariş Bilgisayarı', d: 'Malzeme azalınca buradan sipariş ver. Sebzeyi hal, eti kasap, ekmeği fırın getirir. Her tedarikçi arka kapıdan kendisi girer.' },
    { r: [[3, 7, 9, 8]], t: 'Kesme Tahtaları', d: 'Domates, marul, soğan ve patatesi tahtaya koy. B basılı tutup doğra.' },
    { r: [[3, 4, 6, 5]], t: 'Ocaklar', d: 'Köfte, tavuk, kebap ve mantar burada pişer. Pişince hemen al, bekletirsen yanar.' },
    { r: [[8, 4, 10, 4]], t: 'Fritöz', d: 'Doğranmış patatesi fritöze koy. Kızarınca tabağa al.' },
    { r: [[0, 5, 0, 7]], t: 'Çorba Kazanları', d: 'Kazana iki doğranmış domates ya da iki mercimek at. Çorba kendi pişer, boş tabakla gelip al.' },
    { r: [[3, 11, 4, 11]], t: 'Taş Fırın', d: 'Pide ve lahmacun hamurunu tezgaha koy, malzemesini ekle, fırına sür. Fırını gün arasında Geliştir uygulamasından alırsın.' },
    { r: [[0, 9, 0, 13]], t: 'Lavabo ve Tabaklık', d: 'Temiz tabak tabaklıktan alınır. Kirli tabaklar lavaboda B basılı tutularak yıkanır.' },
    { r: [[13, 1, 13, 3]], t: 'Servis Tezgahı', d: 'Hazır tabağı buraya bırak. Garson salon tarafından alıp masaya götürür.' },
    { r: [[13, 6, 13, 6]], t: 'Bulaşık Penceresi', d: 'Garson kirli tabakları buraya bırakır, aşçı içeriden alıp lavaboya taşır.' },
    { r: [[6, 11, 7, 11], [13, 12, 13, 13]], t: 'Paket Tezgahı ve Raf', d: 'Paket servis açılınca hazır tabağı paket tezgahına getir. Paket kapanınca rafa koy, kurye raftan alır.' },
    { r: [[10, 14, 11, 14]], t: 'Kıyafet Dolabı', d: 'Aşçı ile garson arasında burada geçiş yapılır. Önlükle salona çıkılmaz.' },
    { r: [[17, 12, 25, 13]], t: 'Giriş ve Sıra', d: 'Gelen müşterinin yanına git, A ile uygun boş masaya götür. Yer yoksa Y ile sıraya geri gönder.' },
    { tables: true, t: 'Masalar', d: 'Siparişi masada al. Yemeği ve içeceği götür, müşteri kalkınca hesabı topla.' },
    { r: [[16, 0, 20, 0]], t: 'İçecek Köşesi', d: 'Bardak al, ayran ya da limonata makinesine koy, dolunca masaya götür. Şişe içecekler dolaptan çıkar.' },
    { r: [[21, 0, 21, 0]], t: 'Temizlik Dolabı', d: 'Boşalan masanın tabaklarını topla. Sprey sık, sarı bezle sil. Bez kokmadan dolapta durula.' },
    { r: [[16, 14, 16, 14]], t: 'Kasa ve Telefon', d: 'Telefon hattı açılınca burada çalar. Açan garson gel-al siparişini alır.' },
    { r: [[27, 0, 28, 0], [29, 7, 29, 8]], t: 'Merdiven ve Bahçe Kapısı', d: 'Bahçe ve üst katlar açılınca buradan geçilir. Farklı alandaki oyuncular için ekran bölünür.' },
    { r: [], t: 'Tarifler', d: "Y tuşunu basılı tut: sol altta tarif defteri açılır, bekleyen siparişler en başta. Sağ-sol ya da L1/R1 ile sayfa çevir. Hadi, kapıları açalım!" },
  ];
  K.TOUR = TOUR;

  // ---------- telefon ----------
  const APPS = [
    { id: 'report', n: 'Gün Sonu', col: '#2f6fa8' },
    { id: 'upgrade', n: 'Geliştir', col: '#e07a2c' },
    { id: 'supply', n: 'Tedarik', col: '#2f8f5b' },
    { id: 'career', n: 'Kariyer', col: '#6a3fb5', story: true },
    { id: 'staff', n: 'Personel', col: '#c8312b', story: true },
    { id: 'delivery', n: 'Paket Servis', col: '#fa0050' },
    { id: 'design', n: 'Yerleşim', col: '#8a5a32', story: true },
    { id: 'shop', n: 'Dekor', col: '#d9758a', story: true },
    { id: 'outfit', n: 'Kıyafet', col: '#3b4256' },
    { id: 'reviews', n: 'Yorumlar', col: '#e0a314' },
    { id: 'hours', n: 'Dükkan', col: '#1f7a8c' },
  ];
  const HAT_PRICE = { chef: 0, chefShort: 0, bandana: 0, none: 0, cap: 1500, beanie: 1500, kasket: 2500, beret: 3000 };
  const PAT_PRICE = { plain: 0, stripe: 2000, check: 2000, dots: 2500 };
  const OUT_ROWS = [
    { k: 'hat', n: 'Şapka' }, { k: 'hatCol', n: 'Şapka Rengi' }, { k: 'apron', n: 'Önlük' }, { k: 'pattern', n: 'Önlük Deseni' }, { k: 'vest', n: 'Garson Yeleği' }, { k: 'tie', n: 'Papyon' },
  ];
  const SHOP_TABS = [{ id: 'floor', n: 'Zemin', list: D.FLOORS }, { id: 'wall', n: 'Duvar', list: D.WALLS }, { id: 'table', n: 'Masa', list: D.TABLES }, { id: 'poster', n: 'Pano', list: D.POSTERS }];
  const ROLE_LIST = ['garson', 'komi', 'bulasikci'];
  K.UI = { APPS, HAT_PRICE, PAT_PRICE, OUT_ROWS, SHOP_TABS, ROLE_LIST, DAYS };

  const Flow = {
    apps() { return APPS.filter((a) => this.story || !a.story); },
    weekday(d) { return DAYS[(Math.max(1, d) - 1) % 7]; },
    nextMenuDay() { return this.story ? this.day + 1 : (QUICK[this.ctx.len] || QUICK.normal)[this.day] || 40; },
    toast(text, ok) { this.toastMsg = { text, ok: !!ok, t: 2.2 }; if (!ok) A.play('error'); },
    idleAnims(dt) {
      for (const o of this.players) C.step(o.anim, 0, 0, dt, 320);
      for (const b of this.bots.concat(this.workers)) C.step(b.anim, 0, 0, dt, 150);
    },

    // ---------- güncelleme ----------
    update(dt) {
      this.gt += dt;
      this.frame++;
      if (!Voice.buf && !Voice.loading && !Voice.failed) Voice.init();
      Voice.pump();
      if (this.flash) { this.flash.t -= dt; if (this.flash.t <= 0) this.flash = null; }
      if (this.toastMsg) { this.toastMsg.t -= dt; if (this.toastMsg.t <= 0) this.toastMsg = null; }
      if (this.areaBanner) for (const k in this.areaBanner) this.areaBanner[k].t -= dt;
      if (!this.radioOn) { this.radioOn = true; this.setRadio(this.radio); }
      K.Radio.tick(dt);
      if (this.over) {
        this.endT -= dt;
        this.updateGroups(dt);
        this.idleAnims(dt);
        if (this.endT <= 0 && !this.sent) { this.sent = true; this.ctx.end(this.result); }
        return;
      }
      this.phaseT += dt;
      const P = this.phase;
      if (P === 'film') return this.updFilm(dt);
      if (P === 'title') return this.updTitle();
      if (P === 'naming') return this.updNaming();
      if (P === 'opening') {
        this.idleAnims(dt);
        if (this.crowd) for (const c of this.crowd) C.step(c.anim, 0, 0, dt, 150);
        return this.updOpening();
      }
      if (P === 'tour') { this.idleAnims(dt); this.computeViews(dt); return this.updTour(dt); }
      if (P === 'roles') { this.idleAnims(dt); return this.updRoles(); }
      if (P === 'summary') {
        this.updateGroups(dt);
        this.updateCouriers(dt);
        this.idleAnims(dt);
        return this.updPhone(dt);
      }
      if (P === 'intro') {
        if (!this.said.intro) {
          this.said.intro = true;
          A.play('chime');
          Voice.say([this.story && this.day === 1 ? 'acildi' : 'gun_basladi'], { prio: true });
          if (this.newRobot && this.bots.length) { this.newRobot = false; Voice.say(['robot'], { prio: true }); A.play('robot'); }
        }
        if (this.phaseT > 3.2) { this.phase = 'service'; this.phaseT = 0; }
      } else if (P === 'service' || P === 'closing') {
        this.clock += (dt * 12) / this.dayLen;
        if (P === 'service') {
          this.spawnTick(dt);
          const left = ((this.closeH - this.clock) * this.dayLen) / 12;
          if (left < 30 && !this.said.s30) { this.said.s30 = true; Voice.say(['son_30'], { prio: true }); }
          if (this.clock >= this.lastSeat && !this.said.last) { this.said.last = true; this.flash = { text: 'Son siparişler', sub: 'Yeni müşteri alınmıyor', t: 2.4 }; A.play('chime'); }
          if (this.clock >= this.closeH) this.startClosing();
        } else {
          const busy = this.groups.some((g) => g.state !== 'leave' && g.state !== 'angry') || this.couriers.some((c) => c.state !== 'out');
          if (!busy || this.clock >= this.closeH + 0.75) { this.endDay(false); return; }
        }
      }
      for (const o of this.players) {
        o.sayT -= dt; o.sayCD -= dt;
        if (o.changeT > 0) o.changeT -= dt;
        if (o.pc) {
          if (o.role !== 'chef') o.pc = null;
          else { this.updPC(o, dt); o.vx = 0; o.vy = 0; C.step(o.anim, 0, 0, dt, 320); o.target = this.findTarget(o); o.book = Math.max(0, (o.book || 0) - dt * 7); continue; }
        }
        if (o.smoke && this.smokeTick(o, dt)) { o.target = this.findTarget(o); o.book = Math.max(0, (o.book || 0) - dt * 7); continue; }
        const c = o.p.in;
        // tarif defteri: Y basılı tutulunca açılır, oyuncu durur, sağ-sol tarif değiştirir.
        // L1/R1 defteri açık tutar (yürürken de okunur), Y'ye bir kez basınca kapanır.
        const yHeld = !o.lead && c.down('y');
        if (o.pin && c.pressed('y')) { o.pin = false; o.yLock = true; A.play('page', { v: 0.6 }); }
        if (!yHeld) o.yLock = false;
        o.yT = yHeld && !o.yLock ? o.yT + dt : 0;
        const held = o.yT > 0.32;
        const lr = !o.lead && (c.pressed('l') ? -1 : c.pressed('r') ? 1 : 0);
        const wasOpen = o.bookOn;
        if (lr && !held && !o.pin) { o.pin = true; this.bookOpen(o); }
        else if (lr) this.bookStep(o, lr);
        o.bookOn = held || o.pin;
        if (o.bookOn && !wasOpen && !lr) this.bookOpen(o);
        if (held && (c.nav === 'left' || c.nav === 'right')) this.bookStep(o, c.nav === 'left' ? -1 : 1);
        o.still = held;
        this.move(o, dt);
        if (o.lead && c.pressed('y')) this.sendBack(o);
        else if (c.pressed('a') && o.changeT <= 0 && !this.tryLead(o)) this.interact(o);
        if (c.down('b')) { this.work(o, dt * this.tiredMul(o)); if (o.working) this.drain(o, dt); }
        else { o.work = 0; o.working = false; }
        o.book = o.bookOn ? Math.min(1, (o.book || 0) + dt * 7) : Math.max(0, (o.book || 0) - dt * 7);
        o.target = this.findTarget(o);
      }
      this.updateStations(dt);
      this.updateGroups(dt);
      this.updateDeliveries(dt);
      this.updateAgents(dt);
      this.updateOnline(dt);
      for (const t of this.tickets) t.t += dt;
      if (this.tickets.length) this.tickets = this.tickets.filter((t) => (t.kind === 'online' ? t.ord.state !== 'done' && t.ord.state !== 'cancel' : t.group.state === 'wait' && t.group.members.some((m) => !m.gotFood || (m.drink && !m.gotDrink))));
      if (this.newTicket) { this.newTicket.t += dt; if (this.newTicket.t > 2.6) this.newTicket = null; }
      this.computeViews(dt);
    },
    // müşteri akışı: saate göre yoğunluk, oyuncu ve çalışan sayısı, masa sayısı, reklam ve itibar
    spawnRate() {
      if (this.clock >= this.lastSeat - 0.25) return 0;
      const np = this.players.length;
      const help = this.workers.filter((w) => w.job !== 'bulasikci').length + this.bots.filter((b) => b.job === 'waiter').length * 0.7;
      // ilk günler sakin başlar; günler, masalar, personel ve geliştirmeler arttıkça dükkan kalabalıklaşır
      const cap = 0.018 + 0.016 * np + 0.014 * help;
      const tcap = this.tables.length / 64;
      const ramp = this.story ? 0.5 + Math.min(this.day - 1, 44) * 0.0125 : 0.58 + Math.min(this.menuDay - 1, 40) * 0.01;
      let ups = 0;
      for (const id in this.up) ups += this.up[id] | 0;
      let r = Math.min(cap, tcap) * D.rush(this.clock) * ramp * (1 + Math.min(0.35, ups * 0.006));
      r *= 1 + this.lv('ads') * D.EFF.ads;
      r *= 0.7 + U.clamp(this.rep, 0, 5) * 0.08;
      r *= this.hype || 1;
      const ev = this.event && this.event.id;
      if (ev === 'festival') r *= 1.4;
      if (ev === 'match' && this.clock > 18.6 && this.clock < 21.2) r *= 1.7;
      if (ev === 'rain') r *= 0.82;
      return r;
    },
    spawnTick(dt) {
      this.spawnAcc = (this.spawnAcc || 0) + this.spawnRate() * dt;
      if (this.spawnAcc < (this.spawnNext || 1)) return;
      if (this.spawnGroup()) { this.spawnAcc -= this.spawnNext || 1; this.spawnNext = U.rand(0.65, 1.35); }
      else this.spawnAcc = Math.min(this.spawnAcc, 1.6);
    },
    startClosing() {
      this.phase = 'closing';
      this.phaseT = 0;
      for (const gr of this.groups) {
        if (gr.state === 'queue' || gr.state === 'arrive' || gr.state === 'back') {
          gr.say = { text: 'Kapanmışsınız, yarın geliriz', t: 2.6 };
          this.custLeaveAll(gr, false);
        }
      }
      this.flash = { text: 'Kepenkler iniyor', sub: 'İçerideki müşterileri uğurlayın', t: 2.6 };
      A.play('chime');
      Voice.say(['gun_bitti'], { prio: true });
    },

    // ---------- hikaye açılışı ----------
    initNaming() {
      this.nameBuf = '';
      this.osk = { r: 1, c: 0 };
      this.ideas = U.shuffle(D.NAME_IDEAS.slice()).slice(0, 3);
    },
    updTitle() {
      if (this.phaseT < 0.5) return;
      for (const o of this.players) {
        const c = o.p.in;
        const n = this.confirmNew ? 2 : 3;
        if (c.nav === 'left' || c.nav === 'up') { this.sel = (this.sel + n - 1) % n; A.play('nav'); }
        if (c.nav === 'right' || c.nav === 'down') { this.sel = (this.sel + 1) % n; A.play('nav'); }
        if (c.pressed('b') && this.confirmNew) { this.confirmNew = false; this.sel = 1; A.play('back'); return; }
        if (!c.pressed('a')) continue;
        if (this.confirmNew) {
          if (this.sel === 0) { this.confirmNew = false; this.save = null; this.initNaming(); this.phase = 'naming'; this.phaseT = 0; A.play('confirm'); }
          else { this.confirmNew = false; this.sel = 1; A.play('back'); }
          return;
        }
        if (this.sel === 0) { this.loadStory(this.save); this.pickRoles(); A.play('go'); }
        else if (this.sel === 2) { this.startFilm('title'); A.play('select'); }
        else { this.confirmNew = true; this.sel = 1; A.play('select'); }
        return;
      }
    },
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
    },
    oskPress() {
      const k = this.osk;
      if (k.r === 0) { this.nameBuf = this.ideas[k.c]; A.play('select'); return; }
      if (k.r === 5) {
        const a = D.OSK_ACT[k.c];
        if (a === 'Bitti') return this.finishNaming();
        if (a === 'Sil') this.nameBuf = this.nameBuf.slice(0, -1);
        else if (a === 'Boşluk') { if (this.nameBuf && !this.nameBuf.endsWith(' ') && this.nameBuf.length < 20) this.nameBuf += ' '; }
        else this.nameBuf = '';
        A.play('select');
        return;
      }
      if (this.nameBuf.length >= 20) { A.play('error'); return; }
      const L = D.OSK_L[(k.r - 1) * 8 + k.c];
      const first = !this.nameBuf || this.nameBuf.endsWith(' ');
      this.nameBuf += first ? L : L.toLocaleLowerCase('tr-TR');
      A.play('tap');
    },
    finishNaming() {
      this.name = this.nameBuf.trim() || this.ideas[0];
      this.newShop = true;
      this.created = Date.now();
      this.day = 0;
      this.writeStory();
      this.phase = 'opening';
      this.phaseT = 0;
      this.opening = { cut: false, roll: -1, said: false };
      this.makeCrowd();
      A.play('confirm');
    },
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
      if (t > 8.4 || skip) { this.pickRoles(); A.play('whoosh'); }
    },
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
    },
    // ---------- rol seçimi: oyun başında herkes aşçı mı garson mu olacağını kendisi seçer ----------
    // seçim gün boyu sabittir; dolaptan değişen oyuncu ertesi sabah kendi rolüyle başlar
    pickRoles() {
      let mem = {};
      try { mem = JSON.parse(localStorage.getItem(D.ROLE_KEY) || '{}') || {}; } catch (e) { mem = {}; }
      for (const o of this.players) { const m = mem[o.p.name]; if (m === 'chef' || m === 'waiter') o.role = m; }
      this.rolePick = { ready: this.players.map(() => false), flip: this.players.map(() => 0) };
      this.buildWorld();
      this.placePlayers();
      this.computeViews();
      this.phase = 'roles';
      this.phaseT = 0;
      A.play('card');
    },
    updRoles() {
      const rp = this.rolePick;
      if (this.phaseT < 0.35) return;
      this.players.forEach((o, i) => {
        const c = o.p.in;
        if (rp.flip[i] > 0) rp.flip[i] = Math.max(0, rp.flip[i] - 1 / 60);
        if (!rp.ready[i]) {
          if (c.nav === 'left' || c.nav === 'right' || c.pressed('x')) {
            o.role = o.role === 'chef' ? 'waiter' : 'chef';
            rp.flip[i] = 0.25;
            A.play('poof', { v: 0.6 });
          }
          if (c.pressed('a')) { rp.ready[i] = true; A.play('select'); this.buzz(o, 0.3, 60); }
        } else if (c.pressed('b')) { rp.ready[i] = false; A.play('back'); }
      });
      if (rp.ready.every(Boolean)) this.confirmRoles();
    },
    confirmRoles() {
      let mem = {};
      try { mem = JSON.parse(localStorage.getItem(D.ROLE_KEY) || '{}') || {}; } catch (e) { mem = {}; }
      for (const o of this.players) { o.baseRole = o.role; mem[o.p.name] = o.role; }
      try { localStorage.setItem(D.ROLE_KEY, JSON.stringify(mem)); } catch (e) { /* kayıt yoksa seçim bu oyunla sınırlı */ }
      this.rolePick = null;
      this.startDay();
      A.play('go');
    },
    endTour() {
      try { localStorage.setItem(D.TOUR_KEY, '1'); } catch (e) { /* kayıt yoksa tur her seferinde gösterilir */ }
      this.newShop = false;
      this.phase = 'intro';
      this.phaseT = 0;
      A.play('confirm');
    },

    // ---------- gün arası telefon ----------
    openPhone() {
      this.ui = { app: 'report', home: 0, t: 0 };
      this.phoneT = 0;
    },
    updPhone(dt) {
      if (!this.ui) this.openPhone();
      const ui = this.ui;
      ui.t += dt;
      this.phoneT = (this.phoneT || 0) + dt;
      if (this.over || this.phaseT < 1.1) return;
      for (const o of this.players) {
        const c = o.p.in;
        const act = { nav: c.nav, a: c.pressed('a'), b: c.pressed('b'), x: c.pressed('x'), y: c.pressed('y'), o };
        if (!act.nav && !act.a && !act.b && !act.x && !act.y) continue;
        const fn = this['app_' + ui.app];
        if (fn) fn.call(this, act);
        return;
      }
    },
    goApp(id) {
      if (id === 'design') return this.startDesign();
      this.ui = { app: id, home: this.ui.home, t: 0, sel: 0, tab: 0, focus: 'list' };
      if (id === 'career') { this.ui.step = 'roles'; }
      if (id === 'outfit') { this.ui.who = 0; }
      A.play('select');
    },
    goHome() {
      this.revertOutfits();
      this.ui = { app: 'home', home: this.ui.home || 0, t: 0 };
      A.play('back');
    },
    app_report(a) { if (a.a || a.b) { this.ui = { app: 'home', home: 0, t: 0 }; A.play('select'); } },
    app_home(a) {
      const apps = this.apps(), n = apps.length, cols = 5, rows = Math.ceil(n / cols);
      const dock = this.story ? 2 : 1;
      let s = this.ui.home;
      if (a.nav) {
        if (s < n) {
          const r = Math.floor(s / cols), c = s % cols;
          if (a.nav === 'left') s = r * cols + ((c + cols - 1) % cols);
          else if (a.nav === 'right') s = Math.min(n - 1, r * cols + ((c + 1) % cols));
          else if (a.nav === 'up') s = r > 0 ? s - cols : s;
          else s = r < rows - 1 ? Math.min(n - 1, s + cols) : n;
          if (s >= n && s !== n) s = n;
        } else {
          const bi = s - n;
          if (a.nav === 'left') s = n + ((bi + dock - 1) % dock);
          else if (a.nav === 'right') s = n + ((bi + 1) % dock);
          else if (a.nav === 'up') s = Math.min(n - 1, (rows - 1) * cols + (bi === 0 ? 1 : 3));
        }
        if (s !== this.ui.home) { this.ui.home = s; A.play('nav'); }
      }
      if (!a.a) return;
      if (s < n) return this.goApp(apps[s].id);
      if (s === n) { this.ui = null; this.startDay(); A.play('go'); return; }
      this.writeStory();
      this.finishGame(false);
      A.play('confirm');
    },

    // --- Geliştir ---
    upList(cat) { return D.UPGRADES.filter((u) => u.cat === D.CATS[cat].id && (this.story || !u.area || u.area === 0) && (this.story || u.cat !== 'bina')); },
    upCats() { return D.CATS.map((c, i) => i).filter((i) => this.upList(i).length); },
    upOpen(u) {
      const r = u.req;
      if (!r) return true;
      if (r.day && this.nextMenuDay() < r.day) return false;
      if (r.up) for (const k in r.up) if (this.lv(k) < r.up[k]) return false;
      return true;
    },
    app_upgrade(a) {
      const ui = this.ui, cats = this.upCats();
      if (!cats.includes(ui.tab)) ui.tab = cats[0];
      const list = this.upList(ui.tab);
      if (a.b) { if (ui.focus === 'grid') { ui.focus = 'list'; A.play('back'); } else this.goHome(); return; }
      if (ui.focus !== 'grid') {
        if (a.nav === 'up' || a.nav === 'down') { const i = cats.indexOf(ui.tab); ui.tab = cats[(i + (a.nav === 'up' ? cats.length - 1 : 1)) % cats.length]; ui.sel = 0; A.play('nav'); }
        if (a.nav === 'right' || a.a) { ui.focus = 'grid'; ui.sel = 0; A.play('nav'); }
        return;
      }
      const cols = 3;
      let s = ui.sel;
      if (a.nav === 'left') { if (s % cols === 0) { ui.focus = 'list'; A.play('nav'); return; } s--; }
      if (a.nav === 'right' && s % cols < cols - 1 && s + 1 < list.length) s++;
      if (a.nav === 'up' && s - cols >= 0) s -= cols;
      if (a.nav === 'down' && s + cols < list.length) s += cols;
      if (s !== ui.sel) { ui.sel = s; A.play('nav'); }
      if (a.a && list[ui.sel]) this.buyUp(list[ui.sel]);
    },
    buyUp(u) {
      const lv = this.lv(u.id);
      if (lv >= u.max) return this.toast('En üst seviyede');
      if (!this.upOpen(u)) return this.toast(D.reqText(u));
      const cost = D.upCost(u, lv);
      if (this.money < cost) { Voice.say(['para_yok'], { key: 'para', cd: 4 }); return this.toast('Kasada yeterli para yok'); }
      this.money -= cost;
      this.up[u.id] = lv + 1;
      if (u.cat === 'robot') this.newRobot = true;
      if (u.area != null || ['garden', 'floor1', 'floor2'].includes(u.id)) this.fixLayouts();
      this.rebuild();
      A.play('cash');
      A.play('powerup', { v: 0.6 });
      this.toast(u.n + ' · ' + (lv + 1) + '. seviye', true);
      this.writeStory();
    },
    rebuild() {
      this.keepSt = {};
      for (const s of this.stations) if (s.type === 'cabinet') this.keepSt[s.y * G.GW + s.x] = s;
      this.buildWorld();
    },
    // satın alınan yeni masa, taşınmış masalarla çakışırsa boş bir yer bulunur
    fixLayouts() {
      for (const ar of G.AREAS) {
        const aid = ar.id;
        if (!this.areaOpen(aid) || !this.layout[aid]) continue;
        const list = this.layout[aid];
        const def = this.defaultLayout(aid);
        while (list.length < def.length) list.push(def[list.length].slice());
        const cnt = this.tableCount(aid);
        for (let i = 0; i < cnt; i++) {
          if (!this.validLayout(aid, list.slice(0, i + 1))) continue;
          // sığmayan masa, istenen yere en yakın boş yere geçer
          const want = list[i];
          let ok = false;
          const spots = [];
          for (let y = 1; y < ar.h - 1; y++) for (let x = 1; x < ar.w - 1; x++) spots.push([x, y]);
          spots.sort((p, q) => Math.hypot(p[0] - want[0], p[1] - want[1]) - Math.hypot(q[0] - want[0], q[1] - want[1]));
          for (const [x, y] of spots) {
            if (ok) break;
            list[i] = [x, y, want[2]];
            if (!this.validLayout(aid, list.slice(0, i + 1))) ok = true;
          }
          if (!ok) { delete this.layout[aid]; break; }
        }
      }
    },

    // --- Tedarik ---
    app_supply(a) {
      const ui = this.ui, tabs = this.pcTabs();
      if (!tabs.includes(ui.tab)) ui.tab = tabs[0];
      const items = this.pcItems(ui.tab);
      if (a.b) { if (ui.focus === 'grid') { ui.focus = 'list'; A.play('back'); } else this.goHome(); return; }
      if (ui.focus !== 'grid') {
        if (a.nav === 'up' || a.nav === 'down') { const i = tabs.indexOf(ui.tab); ui.tab = tabs[(i + (a.nav === 'up' ? tabs.length - 1 : 1)) % tabs.length]; ui.sel = 0; A.play('nav'); }
        if ((a.nav === 'right' || a.a) && items.length) { ui.focus = 'grid'; ui.sel = 0; A.play('nav'); }
        return;
      }
      if (a.nav === 'left') { ui.focus = 'list'; A.play('nav'); return; }
      if (a.nav === 'up' && ui.sel > 0) { ui.sel--; A.play('nav'); }
      if (a.nav === 'down' && ui.sel < items.length - 1) { ui.sel++; A.play('nav'); }
      const k = items[ui.sel];
      if (!k) return;
      if ((a.a || a.x) && !this.inMenu(k)) { this.toast(this.nameOf(k) + ' menüye girince sipariş edilir'); A.play('error'); return; }
      if (a.a) { if (this.order(k, null, false)) this.toast(this.packOf(k) + ' ' + this.nameOf(k) + ' depoya girdi', true); else if (this.stockOf(k) >= this.capOf(k)) this.toast('Depo dolu'); else this.toast('Kasada yeterli para yok'); }
      if (a.x) {
        const room = this.capOf(k) - this.stockOf(k);
        if (room <= 0) return this.toast('Depo dolu');
        if (this.order(k, null, false, room)) this.toast(this.nameOf(k) + ' depoyu doldurdu', true);
        else this.toast('Kasada yeterli para yok');
      }
      if (a.y) {
        // menüdeki her şeyi tamamla
        let spent = 0, miss = false;
        for (const kk of items) {
          if (!this.inMenu(kk)) continue;
          const room = this.capOf(kk) - this.stockOf(kk);
          if (room <= 0) continue;
          const m0 = this.money;
          if (this.order(kk, null, false, room)) spent += m0 - this.money; else miss = true;
        }
        this.toast(spent ? 'Bu tedarikçiden ' + this.fmt(spent) + ' alındı' + (miss ? ', para yetmedi' : '') : miss ? 'Kasada yeterli para yok' : 'Depo zaten dolu', spent > 0);
      }
    },

    // --- Kariyer ---
    app_career(a) {
      const ui = this.ui;
      if (ui.step === 'roles') {
        if (a.b) return this.goHome();
        if (a.nav === 'left' || a.nav === 'right') { ui.sel = (ui.sel + (a.nav === 'left' ? 2 : 1)) % 3; A.play('nav'); }
        if (!a.a) return;
        const role = ROLE_LIST[ui.sel];
        if (this.staff.length >= this.staffCap()) return this.toast('Kadro dolu, önce yeni bir alan aç');
        if (!this.applicants.some((x) => x.role === role)) {
          if (this.money < D.AD_COST) return this.toast('İlan için kasada para yok');
          this.money -= D.AD_COST;
          this.applicants = this.applicants.filter((x) => x.role !== role).concat(this.makeApplicants(role));
          A.play('page');
          this.toast('İlan yayında, ' + this.applicants.filter((x) => x.role === role).length + ' başvuru geldi', true);
        }
        ui.step = 'list'; ui.role = role; ui.ap = 0;
        A.play('select');
        return;
      }
      const list = this.applicants.filter((x) => x.role === ui.role);
      if (ui.step === 'list') {
        if (a.b) { ui.step = 'roles'; A.play('back'); return; }
        if (!list.length) { ui.step = 'roles'; return; }
        if (a.nav === 'up' && ui.ap > 0) { ui.ap--; A.play('nav'); }
        if (a.nav === 'down' && ui.ap < list.length - 1) { ui.ap++; A.play('nav'); }
        if (a.a) { const ap = list[ui.ap]; ui.step = 'interview'; ui.qi = 0; ui.lines = this.interviewLines(ap); ui.offer = ap.ask; ap.seen = true; A.play('select'); }
        return;
      }
      if (ui.step === 'interview') {
        const ap = list[ui.ap];
        if (!ap) { ui.step = 'list'; return; }
        if (a.b) { ui.step = 'list'; A.play('back'); return; }
        if (ui.qi < ui.lines.length) { if (a.a) { ui.qi++; A.play('page'); } return; }
        if (a.nav === 'left') { ui.offer = Math.max(Math.round(ap.ask * 0.7 / 500) * 500, ui.offer - 500); A.play('nav'); }
        if (a.nav === 'right') { ui.offer = Math.min(ap.ask * 2, ui.offer + 500); A.play('nav'); }
        if (a.a) {
          const r = ui.offer / ap.ask;
          const ok = r >= 1 || (r >= 0.92 && Math.random() < (r - 0.88) * 8) || (r >= 0.85 && Math.random() < 0.12);
          this.applicants = this.applicants.filter((x) => x !== ap);
          if (!ok) { A.play('wrong'); this.toast(ap.name.split(' ')[0] + ' teklifi kabul etmedi'); ui.step = 'list'; ui.ap = 0; return; }
          const rec = this.hire(ap, ui.offer);
          A.play('cash');
          A.play('cheer', { v: 0.5 });
          this.toast(rec.name + ' ekibe katıldı', true);
          this.writeStory();
          ui.step = 'list'; ui.ap = 0;
          if (!this.applicants.some((x) => x.role === ui.role)) ui.step = 'roles';
        }
      }
    },

    // --- Personel ---
    staffAreas(rec) {
      if (rec.role === 'bulasikci') return [0];
      const out = [-1];
      for (const ar of G.AREAS) if (this.areaOpen(ar.id) && !ar.yard) out.push(ar.id);
      return out;
    },
    app_staff(a) {
      const ui = this.ui, list = this.staff;
      if (a.b) { if (ui.fire) { ui.fire = false; A.play('back'); return; } return this.goHome(); }
      if (!list.length) { if (a.a) this.goApp('career'); return; }
      if (a.nav === 'up' && ui.sel > 0) { ui.sel--; ui.fire = false; A.play('nav'); }
      if (a.nav === 'down' && ui.sel < list.length - 1) { ui.sel++; ui.fire = false; A.play('nav'); }
      const r = list[ui.sel];
      if (!r) { ui.sel = 0; return; }
      if (a.nav === 'left' || a.nav === 'right') {
        const step = a.nav === 'right' ? 1000 : -1000;
        const nw = U.clamp(r.wage + step, Math.round(D.ROLES[r.role].wage * 0.8), D.ROLES[r.role].wage * 2);
        if (nw !== r.wage) {
          r.morale = U.clamp(r.morale + (step > 0 ? 0.04 : -0.06), 0, 1);
          r.wage = nw;
          A.play(step > 0 ? 'coin' : 'grumble', { p: 1.2 });
        }
      }
      if (a.a) {
        const ar = this.staffAreas(r);
        const i = ar.indexOf(r.area == null ? 0 : r.area);
        r.area = ar[(i + 1) % ar.length];
        A.play('select');
      }
      if (a.y) {
        if (!ui.fire) { ui.fire = true; A.play('error'); return; }
        const sev = Math.round(r.wage / 4 / 100) * 100;
        this.money -= sev;
        this.staff = this.staff.filter((x) => x !== r);
        ui.fire = false;
        ui.sel = Math.max(0, ui.sel - 1);
        A.play('drop');
        this.toast(r.name + ' ayrıldı · Tazminat ' + this.fmt(sev), true);
        this.writeStory();
      }
    },

    // --- Paket servis ---
    app_delivery(a) {
      const ui = this.ui;
      if (a.b) return this.goHome();
      const n = D.PLATFORMS.length + 1;
      if (a.nav === 'left' && ui.sel > 0) { ui.sel--; A.play('nav'); }
      if (a.nav === 'right' && ui.sel < n - 1) { ui.sel++; A.play('nav'); }
      if (!a.a) return;
      const u = ui.sel < D.PLATFORMS.length ? D.UPG['p_' + D.PLATFORMS[ui.sel].id] : D.UPG.phone;
      if (this.lv(u.id) >= u.max) return this.toast(u.id === 'phone' ? 'Telefon hattını Geliştir uygulamasından büyütebilirsin' : 'Anlaşma zaten aktif', u.id !== 'phone');
      this.buyUp(u);
    },

    // --- Yerleşim (masa düzeni) ---
    startDesign() {
      // ilk sekme mutfak düzeni, sonra açık olan salonlar
      const areas = ['kit'].concat(G.AREAS.filter((ar) => this.areaOpen(ar.id) && !ar.yard).map((ar) => ar.id));
      this.ui = { app: 'design', home: this.ui.home, t: 0, areas, area: areas[1], sel: 0, moving: false, msg: null };
      this.designList();
      A.play('select');
    },
    designList() {
      const ui = this.ui, aid = ui.area;
      if (aid === 'kit') { ui.cur = ui.cur || [6, 4]; ui.grab = null; return; }
      const def = this.defaultLayout(aid);
      const cur = this.layout[aid] ? this.layout[aid].map((t) => t.slice()) : def;
      while (cur.length < def.length) cur.push(def[cur.length].slice());
      ui.list = cur;
      ui.cnt = this.tableCount(aid);
      ui.sel = Math.min(ui.sel, ui.cnt - 1);
      ui.bad = null;
    },
    app_design(a) {
      if (this.ui.area === 'kit') return this.app_kitDesign(a);
      const ui = this.ui, ar = G.AREAS[ui.area];
      const t = ui.list[ui.sel];
      if (ui.moving) {
        if (a.nav) {
          const dx = a.nav === 'left' ? -1 : a.nav === 'right' ? 1 : 0, dy = a.nav === 'up' ? -1 : a.nav === 'down' ? 1 : 0;
          t[0] = U.clamp(t[0] + dx, 1, ar.w - 2);
          t[1] = U.clamp(t[1] + dy, 1, ar.h - 2);
          ui.bad = this.validLayout(ui.area, ui.list.slice(0, ui.cnt));
          A.play('tap');
        }
        if (a.x) { t[2] = t[2] === 2 ? 4 : 2; ui.bad = this.validLayout(ui.area, ui.list.slice(0, ui.cnt)); A.play('select'); }
        if (a.a) {
          ui.bad = this.validLayout(ui.area, ui.list.slice(0, ui.cnt));
          if (ui.bad) { this.toast(ui.bad); return; }
          ui.moving = false;
          this.layout[ui.area] = ui.list.map((q) => q.slice());
          this.rebuild();
          A.play('place');
          this.toast('Masa yerleşti', true);
          this.writeStory();
        }
        if (a.b) { ui.list[ui.sel] = ui.orig; ui.moving = false; ui.bad = null; A.play('back'); }
        return;
      }
      if (a.b) { this.ui = { app: 'home', home: ui.home, t: 0 }; A.play('back'); return; }
      if (a.y && ui.areas.length > 1) { ui.area = ui.areas[(ui.areas.indexOf(ui.area) + 1) % ui.areas.length]; ui.sel = 0; this.designList(); A.play('card'); return; }
      if (a.x) {
        // varsayılan düzene dön
        delete this.layout[ui.area];
        this.designList();
        this.rebuild();
        this.toast('Varsayılan yerleşim', true);
        return;
      }
      if (a.nav) {
        // yöndeki en yakın masa
        const dx = a.nav === 'left' ? -1 : a.nav === 'right' ? 1 : 0, dy = a.nav === 'up' ? -1 : a.nav === 'down' ? 1 : 0;
        let best = -1, bd = 1e9;
        for (let i = 0; i < ui.cnt; i++) {
          if (i === ui.sel) continue;
          const q = ui.list[i];
          const ex = q[0] - t[0], ey = q[1] - t[1];
          const along = ex * dx + ey * dy;
          if (along <= 0) continue;
          const d = along + Math.abs(ex * dy + ey * dx) * 2;
          if (d < bd) { bd = d; best = i; }
        }
        if (best >= 0) { ui.sel = best; A.play('nav'); }
      }
      if (a.a && ui.cnt > 0) { ui.moving = true; ui.orig = t.slice(); ui.bad = null; A.play('pickup'); }
    },

    // --- Mutfak düzeni: istasyonlar aynı türden bir yerle yer değiştirir ---
    // duvar dibindekiler duvar dibinde, adalardakiler adalarda kalır; servis penceresi, raf ve kapılar sabittir
    app_kitDesign(a) {
      const ui = this.ui;
      if (a.y && ui.areas.length > 1) { ui.area = ui.areas[(ui.areas.indexOf(ui.area) + 1) % ui.areas.length]; ui.sel = 0; this.designList(); A.play('card'); return; }
      if (a.b) {
        if (ui.grab) { ui.grab = null; A.play('back'); return; }
        this.ui = { app: 'home', home: ui.home, t: 0 }; A.play('back'); return;
      }
      if (a.x && !ui.grab) {
        if (!this.kit.length) return this.toast('Mutfak zaten ilk hâlinde');
        this.kit = [];
        this.rebuild();
        this.writeStory();
        this.toast('Mutfak ilk hâline döndü', true);
        return;
      }
      if (a.nav) {
        const dx = a.nav === 'left' ? -1 : a.nav === 'right' ? 1 : 0, dy = a.nav === 'up' ? -1 : a.nav === 'down' ? 1 : 0;
        const [cx, cy] = ui.cur;
        let best = null, bd = 1e9;
        const A0 = G.AREAS[0];
        for (let y = 0; y < A0.h; y++) for (let x = 0; x < A0.div; x++) {
          if (!G.kitMovable(x, y)) continue;
          const ex = x - cx, ey = y - cy, along = ex * dx + ey * dy;
          if (along <= 0) continue;
          const d = along + Math.abs(ex * dy + ey * dx) * 2.5;
          if (d < bd) { bd = d; best = [x, y]; }
        }
        if (best) { ui.cur = best; A.play('nav'); }
        return;
      }
      if (!a.a) return;
      const [x, y] = ui.cur;
      if (!G.kitMovable(x, y)) return;
      if (!ui.grab) { ui.grab = [x, y]; A.play('pickup'); return; }
      const [gx, gy] = ui.grab;
      if (gx === x && gy === y) { ui.grab = null; A.play('back'); return; }
      if (G.kitClass(gx, gy) !== G.kitClass(x, y)) return this.toast(G.kitClass(gx, gy) === 'wall' ? 'Bu parça duvar dibinde durur' : 'Bu parça ortadaki tezgahlarda durur');
      this.kit.push([gx, gy, x, y]);
      if (this.kit.length > 80) this.kit = this.kit.slice(-80);
      ui.grab = null;
      this.rebuild();
      this.writeStory();
      A.play('place');
      this.toast('Yer değiştirdi', true);
    },

    // --- Dekor ---
    owns(id) { return (this.cos.owned || []).includes(id); },
    app_shop(a) {
      const ui = this.ui, tabs = SHOP_TABS;
      const list = tabs[ui.tab].list;
      if (a.b) { if (ui.focus === 'grid') { ui.focus = 'list'; A.play('back'); } else this.goHome(); return; }
      if (ui.focus !== 'grid') {
        if (a.nav === 'up' || a.nav === 'down') { ui.tab = (ui.tab + (a.nav === 'up' ? tabs.length - 1 : 1)) % tabs.length; ui.sel = 0; A.play('nav'); }
        if (a.nav === 'right' || a.a) { ui.focus = 'grid'; ui.sel = 0; A.play('nav'); }
        return;
      }
      const cols = 3;
      let s = ui.sel;
      if (a.nav === 'left') { if (s % cols === 0) { ui.focus = 'list'; A.play('nav'); return; } s--; }
      if (a.nav === 'right' && s % cols < cols - 1 && s + 1 < list.length) s++;
      if (a.nav === 'up' && s - cols >= 0) s -= cols;
      if (a.nav === 'down' && s + cols < list.length) s += cols;
      if (s !== ui.sel) { ui.sel = s; A.play('nav'); }
      if (!a.a) return;
      const it = list[ui.sel], tab = tabs[ui.tab].id;
      const oid = tab + ':' + it.id;
      const free = it.price === 0;
      if (!free && !this.owns(oid) && !this.owns(it.id)) {
        if (this.money < it.price) return this.toast('Kasada yeterli para yok');
        this.money -= it.price;
        this.cos.owned.push(oid);
        A.play('cash');
      }
      if (tab === 'poster') {
        const P = this.cos.posters;
        const i = P.indexOf(it.id);
        const slots = this.posterSlots();
        if (i >= 0) { P.splice(i, 1); A.play('drop'); this.toast(it.n + ' indirildi', true); }
        else if (P.length >= slots) { this.toast('Duvarda boş yer yok, önce birini indir'); return; }
        else { P.push(it.id); A.play('place'); this.toast(it.n + ' duvara asıldı', true); }
      } else {
        this.cos[tab] = it.id;
        A.play('sparkle');
        this.toast(it.n + ' seçildi', true);
      }
      this.writeStory();
    },
    posterSlots() { let n = 0; for (const ar of G.AREAS) if (this.areaOpen(ar.id)) n += (ar.posters || []).length; return n; },

    // --- Kıyafet ---
    outVal(o, k) { return o[k]; },
    outOpts(k) {
      if (k === 'hat') return D.OUT_HATS.map((h) => h.id);
      if (k === 'pattern') return D.OUT_PATTERNS.map((p) => p.id);
      return D.OUT_COLORS;
    },
    outPrice(k, v) {
      if (k === 'hat') return this.owns('hat:' + v) ? 0 : HAT_PRICE[v] || 0;
      if (k === 'pattern') return this.owns('pat:' + v) ? 0 : PAT_PRICE[v] || 0;
      return 0;
    },
    app_outfit(a) {
      const ui = this.ui;
      const pl = this.ctx.players;
      if (a.b) return this.goHome();
      const rows = OUT_ROWS.length + 1;
      if (a.nav === 'up') { ui.sel = (ui.sel + rows - 1) % rows; A.play('nav'); }
      if (a.nav === 'down') { ui.sel = (ui.sel + 1) % rows; A.play('nav'); }
      if (a.nav === 'left' || a.nav === 'right') {
        const d = a.nav === 'left' ? -1 : 1;
        if (ui.sel === 0) { this.revertOutfits(); ui.who = (ui.who + d + pl.length) % pl.length; A.play('nav'); return; }
        const row = OUT_ROWS[ui.sel - 1];
        const of = this.outfits[pl[ui.who].slot];
        const opts = this.outOpts(row.k);
        const i = Math.max(0, opts.indexOf(of[row.k]));
        of[row.k] = opts[(i + d + opts.length) % opts.length];
        A.play('tap');
      }
      if (a.a && ui.sel > 0) {
        const row = OUT_ROWS[ui.sel - 1];
        const of = this.outfits[pl[ui.who].slot];
        const price = this.outPrice(row.k, of[row.k]);
        if (!price) return;
        if (this.money < price) return this.toast('Kasada yeterli para yok');
        this.money -= price;
        this.cos.owned.push((row.k === 'hat' ? 'hat:' : 'pat:') + of[row.k]);
        A.play('cash');
        this.toast('Satın alındı', true);
        this.writeStory();
      }
    },
    // satın alınmamış seçim kalıcı olmaz
    revertOutfits() {
      for (const k in this.outfits) {
        const of = this.outfits[k];
        if (this.outPrice('hat', of.hat)) of.hat = 'chef';
        if (this.outPrice('pattern', of.pattern)) of.pattern = 'plain';
      }
    },

    // --- Yorumlar ---
    app_reviews(a) { if (a.b || a.a) this.goHome(); },

    // --- Dükkan: çalışma saatleri ve salon müziği ---
    app_hours(a) {
      const ui = this.ui;
      if (a.b) return this.goHome();
      if (a.nav === 'up') { ui.sel = (ui.sel + 2) % 3; A.play('nav'); }
      if (a.nav === 'down') { ui.sel = (ui.sel + 1) % 3; A.play('nav'); }
      if (a.nav !== 'left' && a.nav !== 'right' && !a.a) return;
      const d = a.nav === 'left' ? -1 : 1;
      if (ui.sel === 0 || ui.sel === 1) {
        if (a.a) return;
        const opts = ui.sel === 0 ? D.OPEN_OPTS : D.CLOSE_OPTS;
        const cur = ui.sel === 0 ? this.openH : this.closeH;
        const i = Math.max(0, opts.indexOf(cur)), j = U.clamp(i + d, 0, opts.length - 1);
        if (j === i) return A.play('error');
        if (ui.sel === 0) this.setHours(opts[j], this.closeH); else this.setHours(this.openH, opts[j]);
        A.play('tap');
        if (this.story) this.writeStory();
        return;
      }
      const L = D.RADIO, i = Math.max(0, L.findIndex((r) => r.id === this.radio));
      this.setRadio(L[(i + (a.a ? 1 : d) + L.length) % L.length].id);
      A.play('tick');
      if (this.story) this.writeStory();
    },
  };
  Object.assign(K.Kitchen.prototype, Flow);

  // endDay sonunda telefon açılır
  const endDay0 = K.Kitchen.prototype.endDay;
  K.Kitchen.prototype.endDay = function (early) {
    endDay0.call(this, early);
    this.openPhone();
  };
})();
