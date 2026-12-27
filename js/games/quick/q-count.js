/* Fred Party - sayma oyunları: Çiftlik Sayımı, Göl Nöbeti, Küp Kulesi */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, Q = FG.Quick, F = Q.Farm;
  const { W, INK, CREAM, SUN, TAU, FLOOR } = Q;

  // =========================================================
  // ÇİFTLİK SAYIMI
  // =========================================================
  const LANES = [560, 690, 826];
  class FarmCount extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 6, normal: 10, long: 16 } });
      this.answer = 'num';
      this.herd = [];
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.asking = false;
      this.limit = 0;
      this.stage = 'run';
      this.shown = [];
      const kinds = U.shuffle(['sheep', 'hen', 'cow', 'duck', 'horse', 'goat', 'rabbit', 'donkey']);
      // ilk tur koyunla başlar
      if (r === 1) { kinds.splice(kinds.indexOf('sheep'), 1); kinds.unshift('sheep'); }
      const use = kinds.slice(0, r === 1 ? 2 : r === 2 ? 3 : Math.round(U.lerp(3, 6, lv)));
      if (use.includes('sheep') && lv > 0.2) use.push('black');
      const n = Math.round(U.lerp(8, 26, lv)) + U.randi(0, 2);
      const sp = U.lerp(250, 470, lv);
      this.herd = [];
      for (let i = 0; i < n; i++) {
        const k = i < use.length ? use[i] : U.pick(use);
        const dir = lv > 0.12 && Math.random() < 0.45 ? -1 : 1;
        this.herd.push({ k, dir, hat: lv > 0.3 && Math.random() < 0.3, lane: U.randi(0, 2), sp: sp * U.rand(0.85, 1.2), x: 0, wk: Math.random() * 6, done: false, dy: U.rand(-12, 12) });
      }
      // çıkış anları: aynı şeritte üst üste binmesinler
      const dur = U.lerp(5.2, 7.4, lv), last = [-9, -9, -9, -9, -9, -9];
      U.shuffle(this.herd);
      this.herd.forEach((h, i) => {
        let t = (i / n) * dur + U.rand(0, 0.25);
        const key = h.lane + (h.dir < 0 ? 3 : 0);
        t = Math.max(t, last[key] + 200 / h.sp);
        last[key] = t;
        h.at = t;
        h.x = h.dir > 0 ? -170 : W + 170;
      });
      // soru
      const cnt = (f) => this.herd.filter(f).length;
      const q = [];
      for (const k of use) q.push({ t: 'Kaç ' + F.KINDS[k].n + ' Geçti?', f: (h) => h.k === k, w: 3 });
      if (r > 2) q.push({ t: 'Toplam Kaç Hayvan Geçti?', f: () => true, w: 2 });
      if (lv > 0.12 && r > 2) { q.push({ t: 'Kaç Hayvan Sağa Gitti?', f: (h) => h.dir > 0, w: 2 }); q.push({ t: 'Kaç Hayvan Sola Gitti?', f: (h) => h.dir < 0, w: 2 }); }
      if (lv > 0.3) q.push({ t: 'Kaç Hayvan Şapka Takıyordu?', f: (h) => h.hat, w: 3 });
      if (lv > 0.4 && (use.includes('hen') || use.includes('duck'))) q.push({ t: 'İki Ayaklı Kaç Hayvan Geçti?', f: (h) => F.KINDS[h.k].legs === 2, w: 2 });
      const ok = q.filter((o) => cnt(o.f) > 0 && o.t !== this.lastQ);
      const pick = r === 1 ? q[0] : ok[Math.floor(Math.random() * ok.length)] || q[0];
      this.q = pick;
      this.lastQ = pick.t;
      this.ans = cnt(pick.f);
      this.hit = pick.f;
      const known = r <= 2;
      return {
        title: known ? F.KINDS[r === 1 ? 'sheep' : use.find((k) => pick.t.includes(' ' + F.KINDS[k].n + ' ')) || 'sheep'].n + ' Say' : 'Hepsini Gözle',
        sub: known ? pick.t : 'Neyin sorulacağı sonra belli olur',
        rule: known ? pick.t : 'Gözünü Dört Aç, Soru Sonra Gelecek',
      };
    }
    go() { this.runT = 0; }
    ambient(dt) {
      this.cloud = (this.cloud || 0) + dt * 9;
      // bekleme ekranında çiftlik boş durmasın
      if (this.phase === 'card' && !this.pt && !this.done) {
        this.demo = this.demo || ['sheep', 'hen', 'cow', 'duck'].map((k, i) => ({ k, x: -200 - i * 260, lane: i % 3, wk: i }));
        for (const d of this.demo) { d.x += 170 * dt; d.wk += 9 * dt; if (d.x > W + 200) d.x = -260; }
      }
    }
    play(dt) {
      if (this.stage === 'run') {
        this.runT += dt;
        let left = 0;
        for (const h of this.herd) {
          if (h.done) continue;
          left++;
          if (this.runT < h.at) continue;
          if (!h.on) { h.on = true; if (Math.random() < 0.5) A.play('step', { key: h.lane, v: 1.6 }); }
          h.x += h.sp * h.dir * dt;
          h.wk += (6 + h.sp * 0.017) * dt;
          if (h.dir > 0 ? h.x > W + 170 : h.x < -170) h.done = true;
        }
        if (!left) {
          this.stage = 'ask';
          this.asking = true;
          this.limitAt = this.pt;
          this.limit = 11;
          this.rule = this.q.t;
          for (const q of this.qs) q.val = 0;
          A.play('ding');
        }
      } else if (this.numbers(0, 60) || this.pt - this.limitAt > this.limit) {
        this.asking = false;
        this.shown = this.herd.filter(this.hit);
        this.settle(this.scoreNumbers(this.ans), '', { t: 2.4 + Math.min(1.6, this.shown.length * 0.09), silent: true });
        this.cntI = 0;
      }
    }
    after() {
      // sayılan hayvanlar tek tek belirir
      const k = Math.min(this.shown.length, Math.floor(this.pt / this.stepT()));
      if (k > this.cntI) { this.cntI = k; A.play('point', { p: 0.8 + k * 0.03 }); if (k === this.shown.length) { this.resText = 'Doğru Cevap ' + this.ans; A.play('correct'); } }
    }
    stepT() { return Math.min(0.12, 1.3 / Math.max(1, this.shown.length)); }
    bg() {
      return Q.sprite('farmbg', W, FLOOR, (g) => {
        g.fillStyle = Q.grad(g, 0, 470, '#8fd3f4', '#dff3f7'); g.fillRect(0, 0, W, 480);
        Q.ell(g, 1600, 210, 74, 74, 0, '#ffe28a');
        // tepeler
        const hill = (y, amp, f, ph, col) => { g.beginPath(); g.moveTo(0, FLOOR); for (let x = 0; x <= W; x += 24) g.lineTo(x, y + Math.sin(x * f + ph) * amp); g.lineTo(W, FLOOR); g.closePath(); g.fillStyle = col; g.fill(); };
        hill(390, 46, 0.0042, 0.6, '#a9d68a'); hill(430, 34, 0.006, 2.4, '#8fc873');
        // ahır
        Q.box(g, 270, 300, 230, 170, 6, '#d8463c', 6);
        Q.poly(g, [250, 306, 385, 204, 520, 306], '#8a4a3a', 6);
        Q.box(g, 338, 372, 94, 98, 4, '#7c2f2a', 5);
        g.strokeStyle = '#f4ecdc'; g.lineWidth = 7; g.beginPath(); g.moveTo(342, 376); g.lineTo(428, 466); g.moveTo(428, 376); g.lineTo(342, 466); g.stroke();
        Q.box(g, 360, 256, 50, 34, 17, '#f4ecdc', 5);
        // silo ve ağaçlar
        Q.box(g, 536, 250, 82, 220, 10, '#c9cfdb', 6); Q.ell(g, 577, 252, 41, 34, 0, '#8d97ac', 6);
        for (const [x, y, s] of [[1180, 452, 1.1], [1296, 470, 0.85], [1760, 458, 1.2], [90, 466, 1]]) {
          Q.box(g, x - 9 * s, y - 60 * s, 18 * s, 66 * s, 5, '#8a5a3a', 5);
          Q.ell(g, x, y - 100 * s, 56 * s, 60 * s, 0, '#5fae5a', 6); Q.ell(g, x - 18 * s, y - 116 * s, 16 * s, 14 * s, 0, '#7cc672');
        }
        // çayır ve yollar
        g.fillStyle = Q.grad(g, 470, FLOOR, '#7cc45f', '#5ea94a'); g.fillRect(0, 472, W, FLOOR - 472);
        for (const y of LANES) { g.fillStyle = 'rgba(214,184,122,0.55)'; Q.box(g, -20, y - 20, W + 40, 38, 16, 'rgba(206,176,112,0.6)'); }
        const r = U.rng(5);
        for (let i = 0; i < 240; i++) { const x = r() * W, y = 484 + r() * (FLOOR - 490); g.strokeStyle = r() < 0.5 ? '#4f963f' : '#93d678'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 9); g.stroke(); }
        for (let i = 0; i < 46; i++) { const x = r() * W, y = 490 + r() * (FLOOR - 500); Q.ell(g, x, y, 4.5, 4.5, 0, ['#fff', '#ffc83d', '#ff8fb0'][i % 3]); }
      });
    }
    // atlanan çit: her şeritte bir parça
    fence(g, y) {
      const x = W / 2;
      for (const d of [-1, 1]) Q.box(g, x + d * 34 - 8, y - 66, 16, 74, 6, '#b8875a', 5);
      Q.box(g, x - 56, y - 54, 112, 14, 6, '#d6a878', 5);
      Q.box(g, x - 56, y - 28, 112, 14, 6, '#d6a878', 5);
    }
    paint(g) {
      Q.blit(g, this.bg(), 0, 0);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 4; i++) { const x = ((i * 560 + (this.cloud || 0) * (1 + i * 0.2)) % (W + 300)) - 150, y = 150 + (i % 2) * 70; g.beginPath(); g.arc(x, y, 30, 0, 7); g.arc(x + 36, y - 14, 38, 0, 7); g.arc(x + 78, y, 30, 0, 7); g.fill(); }
      const idle = this.phase === 'card' && !this.pt && this.demo;
      for (let l = 0; l < 3; l++) {
        const y = LANES[l];
        this.fence(g, y - 10);
        const list = idle ? this.demo.map((d) => ({ k: d.k, x: d.x, lane: d.lane, wk: d.wk, dir: 1, on: true, dy: 0 })) : this.herd;
        for (const h of list) {
          if (h.lane !== l || !h.on || h.done) continue;
          const d = Math.abs(h.x - W / 2), hop = d < 150 ? Math.cos((d / 150) * Math.PI / 2) * 96 : 0;
          const s = 118 + l * 12, yy = y + (h.dy || 0);
          Q.ell(g, h.x, yy, F.KINDS[h.k].w * s * 0.0042, 9, 0, 'rgba(20,40,20,' + (0.24 - hop * 0.0012) + ')');
          F.stamp(g, h.k, h.x, yy - hop, s, h.wk, h.dir, h.hat);
        }
      }
      if (this.stage === 'ask' && this.phase === 'play') {
        Q.tag(g, this.q.t, W / 2, 330, 74, { k: Q.pop(this.pt - this.limitAt), fill: SUN });
      }
      if (this.phase === 'result' || this.done) this.lineup(g);
    }
    lineup(g) {
      const n = this.shown.length, per = Math.min(12, Math.max(6, Math.ceil(n / 3)));
      const rows = Math.max(1, Math.ceil(n / per)), cw = Math.min(150, 1640 / per), ch = Math.min(170, 500 / rows);
      const bw = Math.max(520, Math.min(per, n) * cw + 80), bh = rows * ch + 70, y0 = 420 - bh / 2;
      Q.box(g, W / 2 - bw / 2, y0, bw, bh, 30, 'rgba(20,23,38,0.86)', 6);
      this.shown.forEach((h, i) => {
        if (i >= this.cntI) return;
        const row = Math.floor(i / per), inRow = Math.min(per, n - row * per);
        const x = W / 2 + ((i % per) - (inRow - 1) / 2) * cw, y = y0 + 35 + row * ch + ch * 0.8;
        F.stamp(g, h.k, x, y, Math.min(100, cw * 0.72, ch * 0.72), 0, h.dir, h.hat, 0);
        FX.text(g, String(i + 1), x + cw * 0.3, y - ch * 0.62, 28, SUN, { shadow: false });
      });
      if (!n) FX.text(g, 'Hiç Geçmedi', W / 2, 420, 60, CREAM, { shadow: false });
    }
  }
  FG.Games.add({
    id: 'farm', name: 'Çiftlik Sayımı', color: '#5ea94a', color2: '#ffc83d', icon: '', tag: 'Sayma', cat: 'quick',
    desc: 'Koyunlar, tavuklar, inekler çitten atlayıp geçiyor. Önce hepsini gözle, sonra soruyu yakala: kaç tane geçti?',
    rules: ['Hayvanlar iki yönden geçer. İlk iki turda ne sayacağın bellidir, sonra soru en sonda gelir.', 'Sayıyı sağ ve sol ile ayarla, A ile kilitle. L ve R beşer atlar.', 'Tam bilen 3 puan alır, en hızlı bilen 1 puan daha kazanır.', 'Son tur iki kat puan verir. Turu kaybedenin kolu titrer.'],
    lengths: { short: '6 Tur', normal: '10 Tur', long: '16 Tur' },
    controls: [['move', 'Sayıyı ayarla'], ['a', 'Kilitle']],
    modes: { ffa: 'En çok puan toplayan kazanır', team: 'Takımın puanları toplanır' }, minPlayers: 1, music: 'chill',
    create: (ctx) => new FarmCount(ctx),
  });

  // =========================================================
  // GÖL NÖBETİ
  // =========================================================
  const SPOTS = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    // kıyıya taşmasın: yalnızca gölün içinde kalan yerler
    const x = 330 + c * 208 + (r % 2) * 84, y = 372 + r * 122;
    if (Math.pow((x - W / 2) / 790, 2) + Math.pow((y - 606) / 266, 2) < 1) SPOTS.push([x, y]);
  }
  class Pond extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 7, normal: 12, long: 20 } });
      this.answer = 'press';
      this.ducks = [];
      this.rip = 0;
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.limit = 0;
      this.target = r === 1 ? 4 : U.randi(Math.round(U.lerp(4, 6, lv)), Math.round(U.lerp(6, 11, lv)));
      this.stay = U.lerp(1.75, 0.95, lv);
      const spots = U.shuffle(SPOTS.map((_, i) => i));
      this.ducks = spots.slice(0, 18).map((s, i) => ({ s, up: 0, on: false, dir: Math.random() < 0.5 ? -1 : 1, ph: Math.random() * 6 }));
      this.frogs = spots.slice(18, 18 + Math.round(U.lerp(0, 6, lv))).map((s) => ({ s, up: 0, on: false, t: U.rand(0, 2) }));
      this.count = 0;
      this.setCount(this.target <= 4 ? 2 : U.randi(1, 3));
      this.plan = U.randi(2, 5); // kaçıncı değişimde hedefe gelinecek
      this.ch = 0;
      this.waitT = this.stay;
      this.win = null;
      return { title: 'Tam ' + this.target + ' Ördek', sub: 'Gölde tam ' + this.target + ' ördek olunca ilk basan alır', rule: 'Gölde Tam ' + this.target + ' Ördek Olunca Bas' };
    }
    setCount(n) {
      const on = this.ducks.filter((d) => d.on), off = this.ducks.filter((d) => !d.on);
      U.shuffle(on); U.shuffle(off);
      while (this.count < n && off.length) { off.pop().on = true; this.count++; }
      while (this.count > n && on.length) { on.pop().on = false; this.count--; }
    }
    ambient(dt) {
      this.rip += dt;
      for (const d of this.ducks) d.up = U.damp(d.up, d.on ? 1 : 0, 14, dt);
      for (const f of this.frogs || []) {
        f.t -= dt;
        if (f.t < 0 && this.phase === 'play') { f.on = !f.on; f.t = U.rand(0.8, 2.2); if (f.on) A.play('bubble', { key: 'f' }); }
        f.up = U.damp(f.up, f.on ? 1 : 0, 12, dt);
      }
    }
    play(dt) {
      const ps = this.pressers('a');
      if (ps.length) {
        if (this.count === this.target) {
          this.win = ps;
          const rows = this.qs.map((q) => (ps.includes(q) ? { q, pts: 3, msg: 'İlk Gören' } : { q, pts: 0, msg: 'Geç Kaldı', buzz: 'Geç Kaldın' }));
          A.play('splash');
          for (const d of this.ducks) if (d.on) { const s = SPOTS[d.s]; FX.burst(s[0], s[1], { n: 6, color: '#d8f3ff', speed: [60, 200], life: [0.3, 0.6], size: 5, g: 500, angle: -Math.PI / 2, spread: 1.6 }); }
          this.settle(rows, 'Tam ' + this.target + ' Ördek', { t: 2.8 });
          return;
        }
        for (const q of ps) this.foul(q, this.count + ' Ördek Vardı', 1.4);
      }
      this.waitT -= dt;
      if (this.waitT <= 0) {
        this.ch++;
        const T = this.target, max = Math.min(18, T + 4);
        let n;
        if (this.ch >= this.plan) { n = T; this.plan = this.ch + U.randi(2, 4); } else {
          do n = U.clamp(this.count + U.pick([-3, -2, -1, 1, 2, 3]), 1, max); while (n === T || n === this.count);
        }
        const up = n > this.count;
        this.setCount(n);
        A.play(up ? 'surface' : 'dive');
        this.waitT = this.stay * U.rand(0.85, 1.2) + (n === T ? 0.25 : 0);
      }
    }
    bg() {
      return Q.sprite('pondbg', W, FLOOR, (g) => {
        g.fillStyle = Q.grad(g, 0, 300, '#ffd9a0', '#ffeccb'); g.fillRect(0, 0, W, 320);
        Q.ell(g, 420, 190, 70, 70, 0, '#fff3cf');
        const hill = (y, amp, f, ph, col) => { g.beginPath(); g.moveTo(0, FLOOR); for (let x = 0; x <= W; x += 24) g.lineTo(x, y + Math.sin(x * f + ph) * amp); g.lineTo(W, FLOOR); g.closePath(); g.fillStyle = col; g.fill(); };
        hill(230, 32, 0.005, 0, '#9cc79a'); hill(262, 20, 0.009, 2, '#78b17a');
        g.fillStyle = '#6aa85e'; g.fillRect(0, 286, W, FLOOR);
        // göl
        g.beginPath(); g.ellipse(W / 2, 590, 912, 300, 0, 0, TAU); g.fillStyle = INK; g.fill();
        g.beginPath(); g.ellipse(W / 2, 590, 904, 292, 0, 0, TAU); g.fillStyle = '#c9a56b'; g.fill();
        g.beginPath(); g.ellipse(W / 2, 600, 880, 276, 0, 0, TAU); g.fillStyle = Q.grad(g, 320, 880, '#4fb6d9', '#2f86b8'); g.fill();
        g.save(); g.clip();
        g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 4; g.lineCap = 'round';
        const r = U.rng(8);
        for (let i = 0; i < 70; i++) { const x = r() * W, y = 330 + r() * 540, w = 20 + r() * 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 7, x + w, y); g.stroke(); }
        g.restore();
        // sazlar
        for (let i = 0; i < 46; i++) {
          const a = r() * TAU, x = W / 2 + Math.cos(a) * 905, y = 590 + Math.sin(a) * 290; if (y > FLOOR - 40 || y < 300) continue;
          for (let k = -1; k <= 1; k++) { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(x + k * 10, y + 8); g.quadraticCurveTo(x + k * 12, y - 40, x + k * 22, y - 70 - r() * 20); g.stroke(); g.strokeStyle = '#4e9a4a'; g.lineWidth = 6; g.stroke(); }
          Q.ell(g, x, y - 92, 8, 20, 0, '#8a5a3a', 4);
        }
      });
    }
    paint(g) {
      Q.blit(g, this.bg(), 0, 0);
      const items = this.ducks.map((d) => ({ d, y: SPOTS[d.s][1], x: SPOTS[d.s][0], k: 0 })).concat((this.frogs || []).map((d) => ({ d, y: SPOTS[d.s][1], x: SPOTS[d.s][0], k: 1 }))).sort((a, b) => a.y - b.y);
      let no = 0;
      for (const it of items) {
        const d = it.d, s = 112 + (it.y - 372) * 0.09;
        if (d.up < 0.03) continue;
        const bob = Math.sin(this.time * 2.4 + it.x) * 4;
        const y = it.y + bob;
        // su halkası
        g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4;
        g.beginPath(); g.ellipse(it.x, it.y + 2, s * 0.52 * (0.7 + d.up * 0.3), s * 0.13, 0, 0, TAU); g.stroke();
        g.save();
        g.beginPath(); g.rect(it.x - s, it.y - s * 2, s * 2, s * 2 + 4); g.clip();
        if (it.k === 0) F.draw(g, 'duck', it.x, y + s * 0.2 + (1 - d.up) * s * 0.95, s, { top: true, dir: d.dir, t: this.time });
        else this.frog(g, it.x, y + (1 - d.up) * s * 0.7, s);
        g.restore();
        if (it.k === 0 && this.win && d.on) { no++; Q.tag(g, String(no), it.x, it.y - s * 0.95, 34, { k: Q.pop(this.pt - no * 0.05), fill: SUN }); }
      }
    }
    frog(g, x, y, s) {
      const k = s / 100;
      Q.ell(g, x, y + 2 * k, 46 * k, 12 * k, 0, '#4e9a4a', 4);
      Q.ell(g, x, y - 18 * k, 26 * k, 20 * k, 0, '#7bcf5a', 4);
      for (const d of [-1, 1]) { Q.ell(g, x + d * 13 * k, y - 38 * k, 9 * k, 9 * k, 0, '#7bcf5a', 4); Q.ell(g, x + d * 13 * k, y - 39 * k, 4 * k, 4.6 * k, 0, INK); }
      g.beginPath(); g.arc(x, y - 18 * k, 11 * k, 0.3, Math.PI - 0.3); g.lineWidth = 3.4; g.strokeStyle = INK; g.stroke();
    }
  }
  FG.Games.add({
    id: 'pond', name: 'Göl Nöbeti', color: '#2f86b8', color2: '#ffd84a', icon: '', tag: 'Say ve Bas', cat: 'quick',
    desc: 'Ördekler dalıp çıkıyor, sayı durmadan değişiyor. Gölde tam istenen sayıda ördek olduğu an ilk basan kazanır.',
    rules: ['Üstte yazan sayıyı aklında tut, gölün üstündeki ördekleri say.', 'Sayı tam tutunca A\'ya ilk basan 3 puan alır.', 'Erken basarsan 1 puan gider ve kısa süre basamazsın.', 'İleride kurbağalar da çıkar, onları sayma.'],
    lengths: { short: '7 Tur', normal: '12 Tur', long: '20 Tur' },
    controls: [['a', 'Bas']],
    modes: { ffa: 'En çok puan toplayan kazanır', team: 'Takımın puanları toplanır' }, minPlayers: 1, music: 'chill',
    create: (ctx) => new Pond(ctx),
  });

  // =========================================================
  // KÜP KULESİ: gerçek 3B küpler, dönerek gösterilir
  // =========================================================
  const PAL = [['Kırmızı', '#ff5b4a'], ['Mavi', '#3d7bff'], ['Yeşil', '#2fbf71'], ['Sarı', '#ffc83d']];
  class Cubes extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 6, normal: 10, long: 16 } });
      this.answer = 'num';
      this.ang = 0.7;
      this.cubes = [];
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.asking = true;
      this.limit = Math.round(U.lerp(13, 19, lv));
      this.limitAt = 0;
      const n = Math.round(U.lerp(4, 24, lv)) + U.randi(0, 2);
      this.size = n < 8 ? 3 : 4;
      const S = this.size, hgt = Array.from({ length: S }, () => new Array(S).fill(0)), maxH = n < 8 ? 2 : lv > 0.6 ? 4 : 3;
      // ortadan büyüyen yığın: havada duran küp olmaz, gizli küp üsttekinden anlaşılır
      hgt[1][1] = 1;
      let k = 1, guard = 0;
      while (k < n && guard++ < 4000) {
        const x = U.randi(0, S - 1), y = U.randi(0, S - 1);
        const nb = hgt[x][y] || (hgt[x - 1] && hgt[x - 1][y]) || (hgt[x + 1] && hgt[x + 1][y]) || hgt[x][y - 1] || hgt[x][y + 1];
        if (!nb || hgt[x][y] >= maxH) continue;
        hgt[x][y]++;
        k++;
      }
      // her sütunun tepesi en az bir yandan görünsün: kuyu gibi kapanan sütun yükseltilir
      this.hgt = hgt;
      this.S = S;
      for (let pass = 0; pass < 6; pass++) for (let x = 0; x < S; x++) for (let y = 0; y < S; y++) while (hgt[x][y] < maxH && !this.open(x, y, hgt[x][y] + 1)) hgt[x][y]++;
      const cols = lv < 0.25 ? 1 : lv < 0.6 ? 2 : 3;
      const pal = U.shuffle(PAL.slice()).slice(0, cols);
      this.cubes = [];
      for (let x = 0; x < S; x++) for (let y = 0; y < S; y++) for (let z = 0; z < hgt[x][y]; z++) this.cubes.push({ x: x - (S - 1) / 2, y: y - (S - 1) / 2, z, gx: x, gy: y, c: U.pick(pal) });
      U.shuffle(this.cubes);
      this.cubes.sort((a, b) => a.z - b.z);
      this.cubes.forEach((c, i) => { c.i = i; c.has = new Set(); });
      const at = new Set(this.cubes.map((c) => c.gx + ',' + c.gy + ',' + c.z));
      this.has = (x, y, z) => at.has(x + ',' + y + ',' + z);
      // renk sorusu, yalnızca birden çok renk varken; gizli küpün rengi bilinemeyeceği için kapalı küpler ayıklanır
      this.color = null;
      if (cols > 1 && Math.random() < 0.5) {
        const seen = this.cubes.filter((c) => !this.buried(c));
        const c = U.pick(pal);
        if (seen.some((q) => q.c === c)) {
          this.color = c;
          for (const q of this.cubes) if (this.buried(q) && q.c === c) q.c = pal.find((p) => p !== c);
        }
      }
      this.ans = this.cubes.filter((c) => !this.color || c.c === this.color).length;
      this.spin = (Math.random() < 0.5 ? -1 : 1) * U.lerp(0.32, 0.6, lv);
      this.build = 0;
      for (const q of this.qs) q.val = 0;
      this.cntI = 0;
      const t = this.color ? 'Kaç ' + this.color[0] + ' Küp Var?' : 'Kaç Küp Var?';
      return { title: t, sub: this.color ? 'Yalnızca ' + this.color[0].toLocaleLowerCase('tr-TR') + ' olanları say' : 'Arkada kalanları da unutma', rule: t };
    }
    // (x, y) sütunundan dört yönden birine bakınca yoldaki sütunların hepsi en çok lim yüksekliğinde mi
    open(x, y, lim) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let ok = true;
        for (let i = x + dx, j = y + dy; ok && i >= 0 && j >= 0 && i < this.S && j < this.S; i += dx, j += dy) if (this.hgt[i][j] > lim) ok = false;
        if (ok) return true;
      }
      return false;
    }
    // kule dönse de açıkça görünmeyen küp: yanı bir yönde boş değilse ve üstü kapalıysa
    buried(c) {
      const top = c.z === this.hgt[c.gx][c.gy] - 1;
      return !this.open(c.gx, c.gy, c.z) && !(top && this.open(c.gx, c.gy, c.z + 2));
    }
    ambient(dt) {
      this.ang += (this.spin || 0.4) * dt;
      if (this.phase !== 'card' || this.pt > 0) this.build += dt;
    }
    play() {
      if (this.numbers(0, 60) || this.pt > this.limit) {
        this.asking = false;
        const n = this.ans;
        this.settle(this.scoreNumbers(n), '', { t: 2.6 + Math.min(1.8, this.cubes.length * 0.08), silent: true });
      }
    }
    after() {
      const st = Math.min(0.13, 1.7 / Math.max(1, this.cubes.length));
      const k = Math.min(this.cubes.length, Math.floor(Math.max(0, this.pt - 0.45) / st));
      if (k > this.cntI) {
        this.cntI = k;
        A.play('point', { p: 0.8 + k * 0.03 });
        if (k === this.cubes.length) { this.resText = 'Doğru Cevap ' + this.ans; A.play('correct'); }
      }
    }
    paint(g) {
      Q.blit(g, Q.sprite('cubebg', W, FLOOR, (c) => {
        c.fillStyle = Q.grad(c, 0, FLOOR, '#39406b', '#232845'); c.fillRect(0, 0, W, FLOOR);
        const r = U.rng(3);
        for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * FLOOR, s = 26 + r() * 60; c.save(); c.translate(x, y); c.rotate(r() * 3); Q.box(c, -s / 2, -s / 2, s, s, 8, 'rgba(255,255,255,0.035)'); c.restore(); }
        Q.ell(c, W / 2, 744, 560, 128, 0, INK); Q.ell(c, W / 2, 730, 552, 122, 0, '#c98f5a'); Q.ell(c, W / 2, 722, 552, 118, 0, '#e2b07c', 6); Q.ell(c, W / 2, 722, 430, 88, 0, 'rgba(255,255,255,0.12)');
      }), 0, 0);
      const S = this.size, unit = S === 3 ? 122 : 100, tilt = 0.52;
      const ca = Math.cos(this.ang), sa = Math.sin(this.ang), cy = 716, cx = W / 2;
      // sonuçta katlar ayrılır: içeride kalan küpler de görünür
      const res = this.phase === 'result' || this.done, open = res ? U.ease.outCubic(Math.min(1, this.pt / 0.45)) : 0;
      const gap = open * 46;
      const pr = (x, y, z) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return [cx + X * unit, cy + Y * unit * tilt - z * unit * 0.86]; };
      const list = this.cubes.map((c) => ({ c, d: (c.x * sa + c.y * ca) + c.z * 0.001 }));
      list.sort((a, b) => a.c.z - b.c.z || a.d - b.d);
      const px = [1, 0, 0, 1, -1, 0, 0, -1];
      g.lineJoin = 'round';
      for (const { c } of list) {
        const t = U.clamp((this.build - c.i * 0.045) / 0.28, 0, 1);
        if (t <= 0) continue;
        const drop = (1 - U.ease.outCubic(t)) * 420, zz = c.z;
        const asked = !this.color || c.c === this.color;
        const counted = res && asked && this.order(c) < this.cntI;
        const col = res && !asked ? U.mix(c.c[1], '#8a90a6', 0.75) : c.c[1];
        const lift = zz * gap + drop;
        const face = (pts, sh) => {
          g.beginPath();
          for (const p of pts) { const q = pr(c.x + p[0], c.y + p[1], zz + p[2]); g.lineTo(q[0], q[1] - lift); }
          g.closePath();
          g.fillStyle = U.shade(col, sh); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
        };
        // yan yüzler: kameraya dönük olanlar, komşusu olmayanlar
        for (let k = 0; k < 8; k += 2) {
          const nx = px[k], ny = px[k + 1];
          if (nx * sa + ny * ca <= 0.001) continue;
          if (this.has(c.gx + nx, c.gy + ny, c.z)) continue;
          const ax = nx ? [[nx / 2, -0.5], [nx / 2, 0.5]] : [[-0.5, ny / 2], [0.5, ny / 2]];
          const light = nx * ca - ny * sa;
          face([[ax[0][0], ax[0][1], 0], [ax[1][0], ax[1][1], 0], [ax[1][0], ax[1][1], 1], [ax[0][0], ax[0][1], 1]], light > 0 ? -0.3 + light * 0.08 : -0.12 + light * 0.06);
        }
        if (open > 0 || !this.has(c.gx, c.gy, c.z + 1)) face([[-0.5, -0.5, 1], [0.5, -0.5, 1], [0.5, 0.5, 1], [-0.5, 0.5, 1]], counted ? 0.55 : 0.18);
        if (counted) { const m = pr(c.x, c.y, zz + 1); FX.text(g, String(this.order(c) + 1), m[0], m[1] - lift, 34, INK, { shadow: false }); }
      }
    }
    order(c) {
      if (!this.color) return c.i;
      let k = 0;
      for (const o of this.cubes) { if (o === c) return k; if (o.c === this.color) k++; }
      return k;
    }
  }
  FG.Games.add({
    id: 'cubes', name: 'Küp Kulesi', color: '#ff7a3d', color2: '#3d7bff', icon: '', tag: '3 Boyutlu', cat: 'quick',
    desc: 'Küplerden yığılmış bir kule masanın üstünde dönüyor. Arkada ve altta kalanlar dahil kaç küp olduğunu bul.',
    rules: ['Kule döndükçe her yanına bak. Havada duran küp yoktur, üstteki küpün altı mutlaka doludur.', 'Sayıyı sağ ve sol ile ayarla, A ile kilitle. L ve R beşer atlar.', 'İleride renk sorulur: yalnızca o renkteki küpleri say.', 'Tam bilen 3 puan alır, en hızlısı 1 puan daha kazanır.'],
    lengths: { short: '6 Tur', normal: '10 Tur', long: '16 Tur' },
    controls: [['move', 'Sayıyı ayarla'], ['a', 'Kilitle']],
    modes: { ffa: 'En çok puan toplayan kazanır', team: 'Takımın puanları toplanır' }, minPlayers: 1, music: 'quiz',
    create: (ctx) => new Cubes(ctx),
  });
})();
