/* Fred Party - refleks ve kapışma oyunları: Pasta Düellosu, Tüneldeki Tren, Bomba Kimde, Halat Çekme */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char, Art = FG.Art, Q = FG.Quick;
  const { W, INK, CREAM, SUN, TAU, FLOOR } = Q;
  const MODES = { ffa: 'En çok puan toplayan kazanır', team: 'Takımın puanları toplanır' };
  const sec = (t) => t.toFixed(2).replace('.', ',') + ' sn';
  // sahnede yan yana duruş: iki kişi karşılıklı, kalabalıkta sıra halinde
  const STAND = { 1: [960], 2: [470, 1450], 3: [380, 960, 1540], 4: [290, 737, 1183, 1630] };

  // =========================================================
  // PASTA DÜELLOSU
  // =========================================================
  const DECOY = [{ k: 'sp', id: 'cat' }, { k: 'art', id: 'boot' }, { k: 'farm', id: 'duck' }, { k: 'art', id: 'fish' }, { k: 'art', id: 'bomb' }, { k: 'farm', id: 'hen' }, { k: 'art', id: 'carrot' }];
  class Duel extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 7, normal: 13, long: 21 } });
      this.answer = 'press';
      this.pies = [];
      this.door = 0;
      this.out = null;
      this.qs.forEach((q, i) => { q.sx = STAND[this.n][i]; q.face2 = q.sx < W / 2 ? 'right' : q.sx > W / 2 ? 'left' : 'down'; });
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.limit = 0;
      this.goT = -1;
      this.pies.length = 0;
      this.out = null;
      this.ev = [];
      let t = U.rand(1.3, 2.4);
      const fakes = r === 1 ? 0 : U.randi(0, Math.round(U.lerp(1, 4, lv)));
      for (let i = 0; i < fakes; i++) { this.ev.push({ t, fake: U.pick(DECOY) }); t += U.rand(1, 2); }
      this.ev.push({ t: t + U.rand(0, 1.6), go: true });
      this.late = 0;
      for (const q of this.qs) { q.pie = true; q.cream = 0; q.early = false; q.throwT = 9; }
      return { title: 'Guguk Kuşunu Bekle', sub: 'Kuş çıkınca ilk basan pastayı atar', rule: 'Saatten Kuş Çıkınca Bas, Başkasına Aldanma' };
    }
    ambient(dt) {
      this.door = U.damp(this.door, this.out ? 1 : 0, this.out ? 34 : 14, dt);
      for (const q of this.qs) q.throwT += dt;
      for (const p of this.pies) {
        p.t += dt / p.d;
        if (p.t >= 1 && !p.hit) {
          p.hit = true;
          p.to.cream = 1;
          A.play('slap');
          FX.shake(9);
          FX.burst(p.to.sx, 560, { n: 26, color: ['#fffaf0', '#ffe3ea', '#ff8fb0'], speed: [120, 520], life: [0.4, 0.9], size: 11, g: 900 });
        }
      }
      this.pies = this.pies.filter((p) => !p.hit);
    }
    fling(from, list) {
      from.throwT = 0;
      from.pie = false;
      list.forEach((to, i) => this.pies.push({ from, to, t: -i * 0.12, d: 0.34 }));
      A.play('whoosh', { p: 1.2 });
    }
    foes(q) { return this.qs.filter((o) => o !== q && !(this.team && o.p.team === q.p.team)); }
    play(dt) {
      // saat olayları
      if (this.out) { this.out.left -= dt; if (this.out.left <= 0 && !this.out.go) this.out = null; }
      if (this.ev.length && this.pt >= this.ev[0].t) {
        const e = this.ev.shift();
        this.out = { it: e.fake, go: !!e.go, left: 0.62 };
        if (e.go) { this.goT = this.pt; A.play('doorbell'); FX.shake(5); } else A.play('spring');
      }
      const ps = this.pressers('a').filter((q) => !q.early);
      if (this.goT < 0) {
        for (const q of ps) {
          q.early = true;
          q.cream = 1;
          q.pie = false;
          q.face = 'hurt'; q.mood = 1.4; q.out = 99;
          q.msg = 'Erken Bastı'; q.gainT = 0; q.gain = 0;
          A.play('slap');
          FX.burst(q.sx, 560, { n: 20, color: ['#fffaf0', '#ff8fb0'], speed: [80, 380], life: [0.4, 0.8], size: 10, g: 900 });
          I.feel(q.p.device, 'oops', 'Erken Bastın');
        }
        if (ps.length) {
          const left = this.qs.filter((q) => !q.early);
          const sides = new Set(left.map((q) => (this.team ? q.p.team : q.i)));
          if (this.n === 1 || sides.size <= 1) {
            this.settle(this.qs.map((q) => (q.early ? { q, pts: 0, msg: 'Erken Bastı', buzz: 'Erken Bastın' } : { q, pts: 2, msg: 'Sabretti' })), left.length ? 'Erken Basan Pastayı Yedi' : 'Kimse Bekleyemedi', { t: 2.4 });
          }
        }
        return;
      }
      if (ps.length) {
        const t = this.pt - this.goT;
        for (const q of ps) this.fling(q, this.foes(q).filter((o) => !ps.includes(o)));
        this.settle(this.qs.map((q) => (ps.includes(q) ? { q, pts: 3, msg: sec(t) } : { q, pts: 0, msg: q.early ? 'Erken Bastı' : 'Pastayı Yedi', buzz: 'Geç Kaldın' })), ps.map((q) => q.p.name).join(' ve ') + ' · ' + sec(t), { t: 2.7 });
      } else if (this.pt - this.goT > 2.6) this.settle(this.qs.map((q) => ({ q, pts: 0, msg: 'Uyudu' })), 'Kuş Boşuna Öttü', { t: 2 });
    }
    paint(g) {
      Q.blit(g, Q.sprite('duelbg', W, FLOOR, (c) => {
        c.fillStyle = '#e9b96e'; c.fillRect(0, 0, W, 640);
        for (let x = 0; x < W; x += 96) { c.fillStyle = 'rgba(190,110,50,0.16)'; c.fillRect(x, 0, 48, 640); }
        for (let x = 24; x < W; x += 96) for (let y = 120; y < 620; y += 110) { Q.ell(c, x, y + ((x / 96) | 0) % 2 * 54, 7, 7, 0, 'rgba(160,70,40,0.22)'); }
        c.fillStyle = '#8a4a34'; c.fillRect(0, 560, W, 84); c.fillStyle = INK; c.fillRect(0, 556, W, 7); c.fillRect(0, 640, W, 7);
        for (let x = 0; x < W; x += 160) Q.box(c, x + 14, 576, 132, 50, 8, 'rgba(255,255,255,0.09)');
        c.fillStyle = '#c98f5a'; c.fillRect(0, 647, W, FLOOR - 647);
        for (let y = 0; y < 6; y++) { c.fillStyle = 'rgba(27,30,46,0.14)'; c.fillRect(0, 672 + y * 38, W, 4); for (let x = (y % 2) * 130; x < W; x += 260) c.fillRect(x, 672 + y * 38 - 38, 4, 38); }
        // tablolar
        for (const [x, k] of [[250, 'flower'], [600, 'apple'], [1320, 'moon'], [1670, 'fish']]) { Q.box(c, x - 74, 190, 148, 172, 10, '#7a4a30', 7); Q.box(c, x - 56, 208, 112, 136, 4, '#fff3d6', 5); Art.draw(c, k, x, 276, 84); }
        Q.ell(c, W / 2, 800, 560, 60, 0, 'rgba(179,48,60,0.55)');
      }), 0, 0);
      this.clock(g);
      for (const q of this.qs) this.fighter(g, q);
      for (const p of this.pies) {
        if (p.t < 0) continue;
        const t = p.t, x = U.lerp(p.from.sx, p.to.sx, t), y = U.lerp(600, 580, t) - Math.sin(t * Math.PI) * 190;
        this.pie(g, x, y, 66, t * 9);
      }
      if (this.phase === 'play' && this.goT >= 0) { const t = this.pt - this.goT; Q.tag(g, 'Şimdi', W / 2, 545, 96 + Math.sin(this.time * 26) * 4, { k: Q.pop(t, 0.12), fill: '#2fbf71', color: '#fff' }); }
    }
    pie(g, x, y, s, rot) {
      g.save(); g.translate(x, y); if (rot) g.rotate(rot);
      Q.poly(g, [-s * 0.72, -s * 0.05, s * 0.72, -s * 0.05, s * 0.52, s * 0.36, -s * 0.52, s * 0.36], '#d9984f', 5);
      g.beginPath(); for (let i = -2; i <= 2; i++) g.arc(i * s * 0.29, -s * 0.13, s * 0.22, Math.PI, 0); g.lineTo(s * 0.8, 0); g.lineTo(-s * 0.8, 0); g.closePath(); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
      Q.ell(g, 0, -s * 0.42, s * 0.15, s * 0.15, 0, '#ff4a5e', 4);
      g.restore();
    }
    fighter(g, q) {
      const s = this.n > 2 ? 300 : 350, y = 806, res = this.phase === 'result';
      const th = q.throwT < 0.35 ? Math.sin((q.throwT / 0.35) * Math.PI) : 0;
      const cream = q.cream > 0;
      C.draw(g, q.sx, y, s, q.look, {
        t: this.time, seed: q.i, dir: q.face2, expr: cream ? 'dizzy' : res && q.won ? 'win' : this.phase === 'play' ? 'focus' : 'idle', punch: th, lean: cream ? Math.sin(this.time * 20) * 0.04 * q.mood : 0,
        wave: res && q.won,
      });
      if (q.pie && !cream) this.pie(g, q.sx + (q.face2 === 'left' ? -1 : q.face2 === 'right' ? 1 : 0) * s * 0.34, y - s * 0.3 + Math.sin(this.time * 2.4 + q.i) * 3, s * 0.17);
      if (cream) {
        // yüzdeki krema ve akan damlalar
        const hx = q.sx + (q.face2 === 'left' ? -1 : q.face2 === 'right' ? 1 : 0) * s * 0.07, hy = y - s * 0.56, r = s * 0.17;
        g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; g.moveTo(hx + Math.cos(a) * r + r * 0.42, hy + Math.sin(a) * r * 0.8); g.arc(hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.8, r * 0.42, 0, TAU); }
        g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fffaf0'; g.fill(); Q.ell(g, hx, hy, r * 1.08, r * 0.9, 0, '#fffaf0');
        for (const [dx, l] of [[-0.6, 0.9], [0.1, 1.3], [0.7, 0.7]]) Q.box(g, hx + dx * r - r * 0.13, hy + r * 0.5, r * 0.26, r * l, r * 0.13, '#fffaf0');
        for (const d of [-1, 1]) Q.ell(g, hx + d * r * 0.42, hy - r * 0.1, r * 0.13, r * 0.17, 0, INK);
        Q.ell(g, hx + r * 0.2, hy - r * 0.95, r * 0.24, r * 0.24, 0, '#ff4a5e', 4);
      }
      Q.flag(g, q.p, q.sx, y - s * 1.02 - (q.look.hat !== 'none' ? 34 : 8), { size: 30 });
    }
    clock(g) {
      const x = W / 2, y = 262, sw = Math.sin(this.time * 4.4) * 0.32;
      // sarkaç
      g.save(); g.translate(x, y + 118); g.rotate(sw); g.fillStyle = INK; g.fillRect(-4, 0, 8, 128); Q.ell(g, 0, 138, 27, 27, 0, SUN, 7); g.restore();
      Q.poly(g, [x - 178, y - 48, x, y - 172, x + 178, y - 48, x + 150, y - 24, x - 150, y - 24], '#5e8a4a', 8);
      Q.box(g, x - 122, y - 44, 244, 172, 14, '#9a5a38', 8);
      Q.ell(g, x, y + 66, 50, 50, 0, CREAM, 7);
      g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y + 66); g.lineTo(x + Math.sin(this.time * 0.8) * 32, y + 66 - Math.cos(this.time * 0.8) * 32); g.moveTo(x, y + 66); g.lineTo(x + 18, y + 54); g.stroke();
      // kapak ve içinden çıkan
      Q.box(g, x - 58, y - 100, 116, 96, 14, '#2a1c1c', 7);
      const d = this.door;
      if (d > 0.02 && (this.out || this.lastOut)) {
        const o = this.out || this.lastOut;
        this.lastOut = o;
        const k = d * 1.12, py = y - 52 + d * 6;
        g.save(); g.translate(x, py); g.scale(k, k);
        if (o.go) this.cuckoo(g); else Q.item(g, o.it, 0, 0, 128);
        g.restore();
      }
      const dw = 56 * (1 - d);
      if (dw > 2) { Q.box(g, x - 58, y - 100, dw, 96, 8, '#c67a4a', 6); Q.box(g, x + 58 - dw, y - 100, dw, 96, 8, '#c67a4a', 6); }
    }
    cuckoo(g) {
      Q.ell(g, 0, 10, 62, 56, 0, '#3d7bff', 7); Q.ell(g, 0, 28, 36, 32, 0, '#cfe0ff');
      const w = Math.sin(this.time * 30) * 0.5;
      Q.ell(g, -62, 14, 15, 34, 0.6 + w, '#2f5fd0', 6); Q.ell(g, 62, 14, 15, 34, -0.6 - w, '#2f5fd0', 6);
      for (const d of [-1, 1]) { Q.ell(g, d * 23, -16, 17, 19, 0, '#fff', 5); Q.ell(g, d * 21, -14, 7, 8, 0, INK); }
      Q.poly(g, [-17, 4, 17, 4, 0, 24], '#ffa53a', 5); Q.poly(g, [-12, 18, 12, 18, 0, 36], '#e0702a', 5);
      for (const d of [-10, 0, 10]) Q.ell(g, d, -52, 6, 14, d * 0.04, '#ff5b4a', 5);
    }
  }
  FG.Games.add({
    id: 'duel', name: 'Pasta Düellosu', color: '#c9713a', color2: '#ff8fb0', icon: '', tag: 'Refleks', cat: 'quick',
    desc: 'Elinde kremalı pasta, gözün guguklu saatte. Kuş çıktığı an ilk basan pastayı rakibinin yüzüne atar.',
    rules: ['Saatten guguk kuşu çıkınca A\'ya bas. İlk basan 3 puan alır.', 'Kedi, bot ya da ördek çıkarsa basma, onlar yem.', 'Erken basan pastayı kendi yüzüne yer, turu kaybeder.', 'Kaybedenin kolu ya da telefonu güçlü titrer.'],
    lengths: { short: '7 Tur', normal: '13 Tur', long: '21 Tur' },
    controls: [['a', 'Pastayı at']], modes: MODES, minPlayers: 2, music: 'tension',
    create: (ctx) => new Duel(ctx),
  });

  // =========================================================
  // TÜNELDEKİ TREN
  // =========================================================
  const RAIL = 742;
  class Train extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 6, normal: 10, long: 16 } });
      this.answer = 'press';
      this.nose = -300;
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.limit = 0;
      this.flip = r > 2 && Math.random() < 0.5;
      this.xE = Math.round(U.lerp(820, 640, lv) + U.rand(-60, 60));
      this.xT = Math.round(this.xE + U.rand(U.lerp(260, 420, lv), U.lerp(560, 960, lv)));
      this.xT = Math.min(this.xT, 1770);
      this.v = U.rand(U.lerp(300, 260, lv), U.lerp(380, 640, lv));
      this.acc = lv > 0.4 && Math.random() < 0.5 ? U.pick([-1, 1]) * this.v * 0.09 : 0;
      this.nose = -60;
      this.stage = 'run';
      this.puffT = 0;
      this.chug = 0;
      this.riders = U.shuffle(['cat', 'dog', 'bunny', 'panda', 'frog', 'fox', 'mouse', 'chick']).slice(0, 3);
      this.see = 0;
      for (const q of this.qs) q.guess = null;
      return { title: 'Tren Bayrağın Altında mı?', sub: this.acc > 0 ? 'Tren hızlanıyor' : this.acc < 0 ? 'Tren yavaşlıyor' : 'Tren tünelde aynı hızla gider', rule: 'Trenin Burnu Bayrağın Altına Gelince Bas' };
    }
    go() { A.play('whistle'); }
    mx(x) { return this.flip ? W - x : x; }
    play(dt) {
      this.v = Math.max(120, this.v + this.acc * dt);
      this.nose += this.v * dt;
      this.smoke(dt, this.nose < this.xE + 60);
      for (const q of this.pressers('a')) {
        q.guess = this.nose;
        q.locked = true;
        A.play('lock', { key: q.i });
        I.rumble(q.p.device, 0.35, 70);
      }
      if (this.qs.every((q) => q.locked) || this.nose > this.xT + 620) {
        this.vEnd = this.v;
        const d = (q) => (q.guess == null ? 9999 : Math.abs(q.guess - this.xT));
        const s = this.qs.slice().sort((a, b) => d(a) - d(b)), best = d(s[0]);
        const rows = this.qs.map((q) => {
          const e = d(q);
          if (q.guess == null) return { q, pts: 0, msg: 'Basmadı', buzz: 'Kaçırdın' };
          const m = (e / 40).toFixed(1).replace('.', ',') + ' m ' + (q.guess < this.xT ? 'Erken' : 'Geç');
          let pts = 0;
          if (e - best < 1) pts = 3; else if (this.n > 2 && e - d(s[1]) < 1) pts = 1;
          if (e < 26) pts = Math.max(pts, 3) + 1;
          return { q, pts, msg: e < 26 ? 'Tam İsabet' : m, buzz: q.guess < this.xT ? 'Erken Bastın' : 'Geç Kaldın' };
        });
        this.rows = rows;
        // sonuç hemen söylenmez: önce dağ saydamlaşır, tren bayrağa kadar yürür
        this.stage = 'show';
        this.showT = 0;
        this.fromX = this.xE - 40;
        A.play('drum');
      }
      if (this.stage === 'show') this.reveal(dt);
    }
    reveal(dt) {
      this.showT += dt;
      this.see = Math.min(1, this.showT / 0.35);
      const t = U.clamp((this.showT - 0.3) / 1, 0, 1);
      this.nose = U.lerp(this.fromX, this.xT, U.ease.inOutSine(t));
      this.smoke(dt, true);
      if (t >= 1 && this.phase === 'play') { A.play('ding'); FX.burst(this.mx(this.xT), RAIL - 120, { n: 24, color: [SUN, '#fff'], shape: 'star', speed: [100, 420], life: [0.4, 0.9], size: 10 }); this.settle(this.rows, '', { t: 2.6 }); }
    }
    update(dt) {
      if (this.phase === 'play' && this.stage === 'show') { this.time += dt; this.pt += dt; this.moods(dt); this.reveal(dt); return; }
      super.update(dt);
    }
    ambient(dt) {
      if (this.phase === 'card' && !this.pt) { this.nose += 240 * dt; if (this.nose > this.xE + 900) this.nose = -80; this.smoke(dt, this.nose < this.xE); }
    }
    smoke(dt, on) {
      this.puffT -= dt; this.chug -= dt;
      if (this.chug <= 0) { this.chug = 0.24; if (this.phase === 'play') A.play('thump', { v: 0.35, p: 1.5 }); }
      if (on && this.puffT <= 0) {
        this.puffT = 0.09;
        const x = this.nose - 78;
        if (x < this.xE + 10 || this.see) FX.burst(this.mx(x), RAIL - 208, { n: 1, color: ['#ffffff', '#e8ebf2'], speed: [20, 60], angle: -Math.PI / 2, spread: 0.7, life: [0.7, 1.2], size: 17, size2: 34, drag: 0.4, alpha: 0.75 });
      }
    }
    paint(g) {
      g.save();
      if (this.flip) { g.translate(W, 0); g.scale(-1, 1); }
      Q.blit(g, Q.sprite('trainbg', W, FLOOR, (c) => {
        c.fillStyle = Q.grad(c, 0, 640, '#9fdcf2', '#eaf6e6'); c.fillRect(0, 0, W, FLOOR);
        const hill = (y, amp, f, ph, col) => { c.beginPath(); c.moveTo(0, FLOOR); for (let x = 0; x <= W; x += 24) c.lineTo(x, y + Math.sin(x * f + ph) * amp); c.lineTo(W, FLOOR); c.closePath(); c.fillStyle = col; c.fill(); };
        hill(500, 60, 0.004, 1, '#bfe0a4'); hill(580, 34, 0.007, 3, '#9ccf80');
        c.fillStyle = '#7fbe62'; c.fillRect(0, 640, W, FLOOR);
        for (const [x, y, s] of [[110, 648, 1], [330, 640, 0.8], [520, 652, 1.15]]) { Q.box(c, x - 9 * s, y - 56 * s, 18 * s, 62 * s, 5, '#8a5a3a', 5); Q.poly(c, [x - 58 * s, y - 40 * s, x, y - 190 * s, x + 58 * s, y - 40 * s], '#4e9a4a', 6); }
        // ray
        c.fillStyle = '#b9a68a'; c.fillRect(0, RAIL + 4, W, 40); c.fillStyle = INK; c.fillRect(0, RAIL + 42, W, 5);
        for (let x = 0; x < W; x += 46) Q.box(c, x, RAIL + 6, 24, 24, 4, '#7a4a30', 4);
        c.fillStyle = INK; c.fillRect(0, RAIL - 2, W, 16); c.fillStyle = '#c9cfdb'; c.fillRect(0, RAIL + 1, W, 8);
      }), 0, 0);
      const xE = this.xE;
      // dağın içi (sonuçta görünür)
      if (this.see > 0) { g.fillStyle = '#4a3b3a'; g.fillRect(xE, RAIL - 210, W - xE, 206); g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = xE + 30; x < W; x += 130) g.fillRect(x, RAIL - 210, 16, 206); }
      g.save();
      if (!this.see) { g.beginPath(); g.rect(-400, 0, xE + 408, FLOOR); g.clip(); }
      this.train(g, this.nose);
      g.restore();
      g.save();
      g.globalAlpha = 1 - this.see * 0.62;
      this.mountain(g, xE);
      g.restore();
      // tünel ağzı
      g.beginPath(); g.moveTo(xE - 34, RAIL + 6); g.lineTo(xE - 34, RAIL - 160); g.quadraticCurveTo(xE - 30, RAIL - 236, xE + 34, RAIL - 240); g.lineTo(xE + 34, RAIL + 6); g.closePath();
      g.globalAlpha = 1 - this.see * 0.5; g.fillStyle = '#9aa0b2'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(xE - 32, RAIL - 30 - i * 44); g.lineTo(xE + 32, RAIL - 30 - i * 44); g.lineWidth = 4; g.stroke(); }
      g.globalAlpha = 1;
      g.restore();
      // hedef bayrağı
      const tx = this.mx(this.xT), ty = 262;
      g.setLineDash([16, 14]); g.lineWidth = 6; g.strokeStyle = this.see ? SUN : 'rgba(244,236,220,0.75)'; g.beginPath(); g.moveTo(tx, ty + 70); g.lineTo(tx, RAIL); g.stroke(); g.setLineDash([]);
      g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, ty + 72); g.lineTo(tx, ty - 86); g.stroke();
      const wv = Math.sin(this.time * 5) * 9;
      g.beginPath(); g.moveTo(tx, ty - 88); g.quadraticCurveTo(tx + 60, ty - 104 + wv, tx + 118, ty - 80); g.lineTo(tx + 118, ty - 14); g.quadraticCurveTo(tx + 60, ty - 38 + wv, tx, ty - 18); g.closePath(); g.fillStyle = '#ff5b4a'; g.fill(); g.lineWidth = 7; g.stroke();
      // tahminler
      if (this.see) {
        const list = this.qs.filter((q) => q.guess != null).sort((a, b) => a.guess - b.guess);
        list.forEach((q, i) => {
          const x = this.mx(q.guess), k = Q.pop(this.showT != null ? this.showT - 0.1 * i : 1, 0.3);
          if (k <= 0) return;
          const y = 520 - (i % 2) * 70;
          g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(x, y); g.lineTo(x, RAIL); g.stroke(); g.strokeStyle = q.p.color; g.lineWidth = 5; g.stroke();
          Q.flag(g, q.p, U.clamp(x, 110, W - 110), y, { size: 28 });
        });
      }
    }
    mountain(g, xE) {
      const s = Q.sprite('mount', 1500, 640, (c) => {
        c.beginPath(); c.moveTo(0, 640); c.lineTo(8, 470); c.bezierCurveTo(60, 330, 190, 300, 270, 190); c.bezierCurveTo(340, 96, 470, 66, 590, 88); c.bezierCurveTo(760, 60, 900, 130, 1040, 96); c.bezierCurveTo(1200, 66, 1360, 120, 1500, 88); c.lineTo(1500, 640); c.closePath();
        c.fillStyle = '#7d8a5e'; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.save(); c.clip();
        const r = U.rng(21);
        for (let i = 0; i < 90; i++) { const x = r() * 1500, y = 110 + r() * 530; Q.ell(c, x, y, 26 + r() * 60, 12 + r() * 22, r() - 0.5, r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(27,30,46,0.08)'); }
        for (let i = 0; i < 40; i++) { const x = 60 + r() * 1440, y = 150 + r() * 420, z = 0.35 + r() * 0.4; Q.poly(c, [x - 40 * z, y, x, y - 96 * z, x + 40 * z, y], '#5c7d45', 4); }
        c.restore();
      });
      g.drawImage(s.c, xE - 6, RAIL + 6 - 640, 1500, 640);
    }
    train(g, x) {
      g.save(); g.translate(x, RAIL);
      const roll = x / 22, wheel = (wx, r) => { Q.ell(g, wx, -r, r, r, 0, '#3a4166', 6); g.save(); g.translate(wx, -r); g.rotate(roll * (24 / r)); g.strokeStyle = CREAM; g.lineWidth = 5; g.beginPath(); g.moveTo(-r * 0.6, 0); g.lineTo(r * 0.6, 0); g.moveTo(0, -r * 0.6); g.lineTo(0, r * 0.6); g.stroke(); g.restore(); Q.ell(g, wx, -r, 5, 5, 0, SUN); };
      const bob = Math.abs(Math.sin(roll * 0.7)) * 3;
      // vagonlar
      const cols = ['#3d7bff', '#ffc83d', '#2fbf71'];
      this.riders.forEach((sp, i) => {
        const wx = -292 - i * 214;
        g.fillStyle = INK; g.fillRect(wx + 88, -46, 34, 9);
        g.save(); g.beginPath(); g.rect(wx - 100, -260, 210, 174); g.clip(); C.draw(g, wx, -18 - bob, 176, { sp, hat: 'none', color: Q.SPC[sp] }, { t: this.time, seed: i, noShadow: true, dir: 'right', expr: 'happy' }); g.restore();
        Q.box(g, wx - 92, -92 - bob, 184, 64, 12, cols[i], 7); Q.box(g, wx - 92, -92 - bob, 184, 16, 6, U.shade(cols[i], 0.25), 5);
        wheel(wx - 50, 22); wheel(wx + 50, 22);
      });
      // lokomotif: burnu x=0
      Q.poly(g, [-14, -36, 0, -10, -46, -10, -46, -40], '#c9cfdb', 6);
      Q.box(g, -176, -122 - bob, 156, 86, 34, '#d8463c', 7); Q.box(g, -176, -78 - bob, 150, 12, 4, SUN);
      Q.box(g, -104, -182 - bob, 38, 66, 6, '#3a4166', 7); Q.box(g, -114, -194 - bob, 58, 20, 7, '#3a4166', 7);
      Q.ell(g, -30, -88 - bob, 15, 15, 0, '#ffe9a8', 6);
      Q.box(g, -196, -192 - bob, 78, 156, 10, '#a8323f', 7); Q.box(g, -208, -206 - bob, 104, 22, 8, '#3a4166', 7); Q.box(g, -182, -168 - bob, 50, 50, 8, '#bfe6f5', 6);
      wheel(-150, 32); wheel(-82, 24); wheel(-36, 20);
      g.restore();
    }
  }
  FG.Games.add({
    id: 'train', name: 'Tüneldeki Tren', color: '#5f8a4a', color2: '#d8463c', icon: '', tag: 'Tahmin', cat: 'quick',
    desc: 'Tren tünele girer ve gözden kaybolur. Hızını aklında tut, burnu bayrağın altına geldiği anda bas.',
    rules: ['Tren görünürken hızına bak, tünelde de aynı şekilde ilerler.', 'Burnu bayrağın altına geldi dediğin an A\'ya bas. Tek hakkın var.', 'Dağ saydamlaşınca herkesin tahmini görünür. En yakın 3, tam isabet 4 puan.', 'İleride tren hızlanır, yavaşlar ve ters yönden gelir.'],
    lengths: { short: '6 Tur', normal: '10 Tur', long: '16 Tur' },
    controls: [['a', 'Bas']], modes: MODES, minPlayers: 1, music: 'adventure',
    create: (ctx) => new Train(ctx),
  });

  // =========================================================
  // BOMBA KİMDE
  // =========================================================
  const DN = ['up', 'right', 'down', 'left'];
  class Hot extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 6, normal: 10, long: 18 } });
      this.qs.forEach((q, i) => { q.sx = STAND[this.n][i]; });
      this.holder = this.qs[U.randi(0, this.n - 1)];
      this.begin();
    }
    setup() {
      const lv = this.level;
      this.fuse = this.fuse0 = U.rand(U.lerp(11, 8, lv), U.lerp(18, 14, lv));
      this.len = 3 + Math.floor(lv * 3);
      this.fly = null;
      this.tick = 0;
      this.passes = 0;
      this.boom = 0;
      // turu kaybeden bombayla başlar
      if (this.loser) this.holder = this.loser;
      this.deal();
      for (const q of this.qs) q.ash = 0;
      return { title: 'Bomba ' + this.holder.p.name + ' Kişisinde', sub: 'Okları sırayla bas, bombayı başkasına at', rule: 'Bomba Sendeyse Okları Sırayla Bas' };
    }
    deal() {
      this.seq = [];
      for (let i = 0; i < this.len; i++) { let d; do d = U.randi(0, 3); while (i > 1 && d === this.seq[i - 1] && d === this.seq[i - 2]); this.seq.push(d); }
      this.at = 0;
      this.err = 0;
    }
    foes(q) { return this.qs.filter((o) => o !== q && !(this.team && o.p.team === q.p.team)); }
    ambient(dt) { if (this.err > 0) this.err -= dt; this.boom = Math.max(0, this.boom - dt); }
    play(dt) {
      this.fuse -= dt;
      // tik sesi hızlanır: sona yaklaşıldığı duyulur ama an belli olmaz
      this.tick -= dt;
      if (this.tick <= 0) {
        this.tick = U.lerp(0.17, 0.78, U.clamp(this.fuse / this.fuse0, 0, 1));
        A.play('tick', { p: 1.5 - (this.fuse / this.fuse0) * 0.6 });
        if (!this.fly) I.feel(this.holder.p.device, 'beat');
      }
      if (this.fly) {
        this.fly.t += dt / 0.3;
        if (this.fly.t >= 1) {
          this.holder = this.fly.to;
          this.fly = null;
          this.deal();
          A.play('drop');
          I.rumble(this.holder.p.device, 0.8, 160);
        }
      } else {
        const q = this.holder, c = q.p.in;
        const d = DN.findIndex((k) => c.pressed(k));
        if (d >= 0) {
          if (d === this.seq[this.at]) {
            this.at++;
            A.play('point', { p: 0.9 + this.at * 0.12 });
            if (this.at >= this.seq.length) {
              const f = this.foes(q);
              const pick = f.length > 1 ? f.filter((o) => o !== this.from) : f;
              const to = U.pick(pick.length ? pick : f);
              this.from = q;
              this.fly = { from: q, to, t: 0 };
              this.passes++;
              if (this.passes % 3 === 0 && this.len < 7) this.len++;
              A.play('whoosh', { p: 1.2 });
            }
          } else { this.at = 0; this.err = 0.3; A.play('error'); I.rumble(q.p.device, 0.5, 110); }
        }
      }
      // havadayken patlamaz, elinde patlar
      if (this.fuse <= 0 && !this.fly) {
        const q = this.holder;
        this.loser = q;
        this.boom = 0.6;
        q.ash = 1;
        A.play('bigexplode');
        FX.shake(26);
        FX.burst(q.sx, 420, { n: 60, color: ['#ff8c2a', '#ffc83d', '#ff4a3d', '#3a3a44'], speed: [160, 900], life: [0.4, 1.1], size: 18, drag: 2.2 });
        FX.ring(q.sx, 430, { r0: 40, r1: 420, w: 26, color: '#fff3cf', life: 0.5 });
        const bad = (o) => o === q || (this.team && o.p.team === q.p.team);
        this.settle(this.qs.map((o) => (bad(o) ? { q: o, pts: 0, msg: o === q ? 'Bomba Elinde Patladı' : 'Takımı Patladı', buzz: 'Patladın' } : { q: o, pts: 2, msg: 'Kurtuldu' })), q.p.name + ' Patladı', { t: 2.8, silent: true });
      }
    }
    paint(g) {
      Q.blit(g, Q.sprite('hotbg', W, FLOOR, (c) => {
        c.fillStyle = Q.grad(c, 0, 640, '#2d3558', '#54466f'); c.fillRect(0, 0, W, FLOOR);
        // depo duvarı: tuğla ve kasalar
        for (let y = 0; y < 13; y++) for (let x = -1; x < 16; x++) { Q.box(c, x * 128 + (y % 2) * 64, 100 + y * 44, 122, 38, 5, (x * 7 + y * 3) % 5 ? 'rgba(255,255,255,0.045)' : 'rgba(255,170,120,0.09)'); }
        for (const [x, y, s] of [[110, 610, 120], [220, 618, 104], [150, 508, 96], [1770, 610, 124], [1660, 620, 100], [1730, 504, 92]]) Art.crate(c, x, y, s);
        c.fillStyle = '#6d5a4e'; c.fillRect(0, 660, W, FLOOR); c.fillStyle = INK; c.fillRect(0, 655, W, 7);
        for (let i = 0; i < 30; i++) { c.fillStyle = i % 2 ? '#ffc83d' : '#2a2a38'; c.beginPath(); c.moveTo(i * 68, 672); c.lineTo(i * 68 + 68, 672); c.lineTo(i * 68 + 48, 694); c.lineTo(i * 68 - 20, 694); c.fill(); }
        c.fillStyle = INK; c.fillRect(0, 694, W, 5);
      }), 0, 0);
      const heat = this.phase === 'play' ? U.clamp(1 - this.fuse / this.fuse0, 0, 1) : 0;
      if (heat > 0.5) { g.fillStyle = 'rgba(255,60,30,' + (heat - 0.5) * 0.22 * (0.6 + 0.4 * Math.sin(this.time * 14)) + ')'; g.fillRect(0, 0, W, FLOOR); }
      const s = this.n > 2 ? 290 : 330, y = 812;
      for (const q of this.qs) {
        const has = q === this.holder && !this.fly && !q.ash && !this.done;
        const look = q.ash ? { sp: q.look.sp, hat: q.look.hat, color: '#4a4652' } : q.look;
        const tgt = this.fly ? this.fly.to : this.holder;
        const dir = has || q.ash || this.n === 1 ? 'down' : tgt.sx < q.sx - 10 ? 'left' : tgt.sx > q.sx + 10 ? 'right' : 'down';
        const jit = has ? Math.sin(this.time * 38) * 4 * heat : 0;
        C.draw(g, q.sx + jit, y, s, look, { t: this.time * (has ? 2.4 : 1), seed: q.i, dir, expr: q.ash ? 'dizzy' : has ? 'surprise' : this.phase === 'result' ? 'win' : 'focus', carry: has, ko: 0, wave: this.phase === 'result' && !q.ash });
        if (q.ash && Math.random() < 0.3) FX.burst(q.sx + U.rand(-60, 60), y - s * 0.8, { n: 1, color: '#4a4652', speed: [20, 60], angle: -Math.PI / 2, spread: 0.5, life: [0.6, 1], size: 12, size2: 26, alpha: 0.6 });
        Q.flag(g, q.p, q.sx, has ? y - s * 1.06 - 238 : y - s * 1.02 - (q.look.hat !== 'none' ? 34 : 8), { size: 30 });
        if (has) { this.bomb(g, q.sx + jit, y - s * 1.06, 150, heat); this.arrows(g, q.sx, y - s * 1.06 - 172); }
      }
      if (this.fly) {
        const f = this.fly, t = f.t;
        this.bomb(g, U.lerp(f.from.sx, f.to.sx, t), y - s * 1.06 - Math.sin(t * Math.PI) * 170, 150, heat, t * 8);
      }
      if (this.boom > 0) { g.fillStyle = 'rgba(255,240,200,' + Math.min(0.85, this.boom * 1.4) + ')'; g.fillRect(0, 0, W, FLOOR); }
    }
    bomb(g, x, y, s, heat, rot) {
      const p = 1 + Math.sin(this.time * (6 + heat * 26)) * (0.03 + heat * 0.06);
      g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(p, p);
      Q.ell(g, 0, 8, s * 0.42, s * 0.42, 0, U.mix('#2b2f45', '#d8301f', heat * 0.75), 8);
      Q.ell(g, -s * 0.15, -s * 0.08, s * 0.1, s * 0.07, -0.6, 'rgba(255,255,255,0.55)');
      Q.box(g, -s * 0.12, -s * 0.46, s * 0.24, s * 0.15, 5, '#6a718c', 6);
      g.beginPath(); g.moveTo(0, -s * 0.46); g.quadraticCurveTo(s * 0.06, -s * 0.66, s * 0.26, -s * 0.62); g.lineWidth = 11; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#e8d6b0'; g.stroke();
      // kızgın yüz
      for (const d of [-1, 1]) { Q.ell(g, d * s * 0.14, s * 0.03, s * 0.065, s * 0.085, 0, '#fff'); Q.ell(g, d * s * 0.13, s * 0.045, s * 0.032, s * 0.045, 0, INK); g.beginPath(); g.moveTo(d * s * 0.24, -s * 0.11); g.lineTo(d * s * 0.06, -s * 0.045); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); }
      g.beginPath(); g.arc(0, s * 0.27, s * 0.09, Math.PI + 0.3, -0.3); g.lineWidth = 6; g.stroke();
      const f = 0.8 + Math.sin(this.time * 40) * 0.25;
      Q.poly(g, [0, -1, 0.3, -0.3, 1, 0, 0.3, 0.3, 0, 1, -0.3, 0.3, -1, 0, -0.3, -0.3].map((v, i) => v * s * 0.13 * f + (i % 2 ? -s * 0.62 : s * 0.27)), '#ffc83d', 4);
      g.restore();
    }
    arrows(g, x, y) {
      const n = this.seq.length, s = 70, w = n * s + 28;
      const cx = U.clamp(x + (this.err > 0 ? Math.sin(this.time * 70) * 10 : 0), w / 2 + 20, W - w / 2 - 20);
      Q.box(g, cx - w / 2, y - 48, w, 96, 20, this.err > 0 ? '#c4261a' : 'rgba(20,23,38,0.94)', 6);
      this.seq.forEach((d, i) => {
        const ax = cx + (i - (n - 1) / 2) * s, now = i === this.at;
        g.globalAlpha = i < this.at ? 0.35 : 1;
        Q.arrow(g, ax, y, now ? 62 + Math.sin(this.time * 12) * 5 : 46, d, i < this.at ? '#2fbf71' : now ? SUN : CREAM, now ? 6 : 0);
        g.globalAlpha = 1;
      });
    }
  }
  FG.Games.add({
    id: 'hot', name: 'Bomba Kimde', color: '#4b4470', color2: '#ff5b4a', icon: '', tag: 'Gerilim', cat: 'quick',
    desc: 'Fitili yanan bomba elden ele dolaşıyor. Okları hızla bas, bombayı başından at. Kimin elinde patlarsa o kaybeder.',
    rules: ['Bomba sendeyse başının üstünde oklar çıkar, sırayla bas.', 'Oklar bitince bomba başkasına uçar. Yanlış basarsan baştan başlarsın.', 'Ne zaman patlayacağı belli değildir ama tik sesi hızlanır.', 'Bomba kimdeyse onun kolu kalp gibi atar, patlayınca güçlü titrer.'],
    lengths: { short: '6 Tur', normal: '10 Tur', long: '18 Tur' },
    controls: [['move', 'Okları sırayla bas']], modes: MODES, minPlayers: 2, music: 'tension',
    create: (ctx) => new Hot(ctx),
  });

  // =========================================================
  // HALAT ÇEKME
  // =========================================================
  class Tug extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 3, normal: 7, long: 11 } });
      this.answer = 'press';
      // yönler: iki taraf varsa sağ sol, herkes tek başınaysa ortadan dışarı
      const two = this.team || this.n <= 2;
      const ANG = { 3: [Math.PI * 0.87, Math.PI * 0.13, -Math.PI / 2], 4: [Math.PI * 1.17, -Math.PI * 0.17, Math.PI * 0.83, Math.PI * 0.17] };
      const seat = {};
      this.qs.forEach((q, i) => {
        if (two) {
          const side = this.team ? (q.p.team === 'A' ? -1 : 1) : i ? 1 : -1;
          q.dx = side; q.dy = 0; q.seat = seat[side] = (seat[side] || 0) + 1;
          q.key = side;
        } else { q.dx = Math.cos(ANG[this.n][i]); q.dy = Math.sin(ANG[this.n][i]); q.seat = 1; q.key = i; }
      });
      this.qs.forEach((q) => { q.share = 1 / this.qs.filter((o) => o.key === q.key).length; });
      this.two = two;
      this.rx = this.ry = this.vx = this.vy = 0;
      this.begin();
    }
    setup() {
      this.limit = 0;
      this.rx = this.ry = this.vx = this.vy = 0;
      this.beat = 0;
      this.zone = U.lerp(0.13, 0.08, this.level);
      this.sweep = 0;
      this.sunk = 0;
      this.winKey = null;
      for (const q of this.qs) { q.tug = 0; q.used = -1; q.note = ''; q.noteT = 9; }
      return { title: 'Halata Asıl', sub: 'İşaret yeşile girince bas', rule: 'İşaret Yeşile Girince Bas, Halatı Çek' };
    }
    period() { return Math.max(0.62, U.lerp(1.2, 0.95, this.level) - this.pt * 0.012); }
    mark() { const f = this.sweep % 1; return Math.floor(this.sweep) % 2 ? 1 - f : f; }
    ambient(dt) {
      for (const q of this.qs) { q.tug = U.damp(q.tug, 0, 7, dt); q.noteT += dt; }
      if (this.phase !== 'play') this.sweep += dt / 1.3;
    }
    play(dt) {
      this.sweep += dt / this.period();
      const m = this.mark(), id = Math.floor(this.sweep), z = this.zone;
      const grow = 1 + this.pt / 22;
      for (const q of this.pressers('a')) {
        if (q.used === id) continue;
        q.used = id;
        const d = Math.abs(m - 0.5);
        if (d <= z) {
          const acc = 1 - d / z, pw = (95 + acc * 130) * q.share * grow;
          this.vx += q.dx * pw; this.vy += q.dy * pw;
          q.tug = 0.6 + acc * 0.4;
          q.note = acc > 0.68 ? 'Tam' : 'İyi';
          q.noteT = 0;
          A.play(acc > 0.68 ? 'ding' : 'thump', { key: q.i });
          I.rumble(q.p.device, 0.35 + acc * 0.35, 90);
          FX.burst(W / 2 + this.rx + q.dx * 470, 640 + this.ry + q.dy * 200, { n: 7, color: '#c9a56b', speed: [60, 220], life: [0.3, 0.6], size: 7, g: 500, angle: -Math.PI / 2, spread: 1.6 });
        } else {
          q.out = 0.55;
          q.note = 'Kaydı';
          q.noteT = 0;
          q.face = 'hurt'; q.mood = 0.5;
          // halatı kaçıran bırakır: rakiplerin yönüne kayar
          this.vx -= q.dx * 45 * q.share; this.vy -= q.dy * 45 * q.share;
          A.play('squeak', { key: q.i });
          I.feel(q.p.device, 'oops');
        }
      }
      const k = Math.exp(-3.1 * dt);
      this.vx *= k; this.vy *= k;
      this.rx += this.vx * dt; this.ry += this.vy * dt;
      if (this.two) this.ry = 0;
      const lim = this.two ? 290 : 215;
      let best = null, bv = -1e9;
      for (const q of this.qs) { const v = this.rx * q.dx + this.ry * q.dy; if (v > bv) { bv = v; best = q.key; } }
      if (bv >= lim || this.pt > 40) {
        // süre dolduysa önde olan alır, halat ortadaysa berabere
        if (bv < 12) return this.settle(this.qs.map((q) => ({ q, pts: 0, msg: 'Berabere' })), 'Halat Ortada Kaldı', { t: 2.4 });
        this.winKey = best;
        A.play('splash');
        FX.shake(10);
        this.settle(this.qs.map((q) => (q.key === best ? { q, pts: 3, msg: 'Çekti Aldı' } : { q, pts: 0, msg: 'Çamura Düştü', buzz: 'Çamura Düştün' })), this.qs.filter((q) => q.key === best).map((q) => q.p.name).join(' ve ') + ' Çekti', { t: 2.8 });
      }
    }
    after(dt) { this.sunk = Math.min(1, this.sunk + dt * 2.6); this.splashed = this.splashed && this.sunk < 1; if (this.sunk > 0.55 && !this.splashed && this.winKey != null) { this.splashed = true; for (const q of this.qs) if (q.key !== this.winKey) FX.burst(W / 2 + q.dx * 120, 610 + q.dy * 40, { n: 14, color: ['#7a5236', '#5e3d28'], speed: [120, 460], life: [0.4, 0.9], size: 11, g: 900, angle: -Math.PI / 2, spread: 1.8 }); } }
    paint(g) {
      Q.blit(g, Q.sprite('tugbg', W, FLOOR, (c) => {
        c.fillStyle = Q.grad(c, 0, 380, '#8fd0ee', '#e4f4ee'); c.fillRect(0, 0, W, 420);
        // şenlik alanı: flamalar ve çadırlar
        for (const [x, col] of [[250, '#ff5b4a'], [1670, '#3d7bff']]) { Q.box(c, x - 120, 250, 240, 170, 4, CREAM, 6); for (let i = 0; i < 3; i++) { c.fillStyle = col; c.fillRect(x - 100 + i * 80, 253, 40, 164); } Q.poly(c, [x - 150, 262, x, 140, x + 150, 262], col, 6); }
        c.fillStyle = '#7cc45f'; c.fillRect(0, 396, W, FLOOR); c.fillStyle = INK; c.fillRect(0, 392, W, 6);
        const r = U.rng(9);
        for (let i = 0; i < 260; i++) { const x = r() * W, y = 410 + r() * 460; c.strokeStyle = r() < 0.5 ? '#63ad4a' : '#93d678'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y - 9); c.stroke(); }
        // çamur havuzu
        Q.ell(c, W / 2, 640, 268, 104, 0, INK); Q.ell(c, W / 2, 636, 260, 98, 0, '#8f6240'); Q.ell(c, W / 2, 644, 232, 78, 0, '#6e4a31');
        for (let i = 0; i < 14; i++) Q.ell(c, W / 2 + (r() - 0.5) * 360, 640 + (r() - 0.5) * 100, 12 + r() * 22, 5 + r() * 7, 0, 'rgba(255,255,255,0.08)');
      }), 0, 0);
      const cx = W / 2 + this.rx, cy = 632 + this.ry * 0.34;
      const pos = (q) => {
        const L = this.two ? 400 + (q.seat - 1) * 210 : 440;
        let x = cx + q.dx * L * (this.two ? 1 : 1.18), y = cy + q.dy * L * (this.n === 3 ? 0.3 : 0.42) + 78;
        // kaybeden çamura sürüklenir
        if (this.winKey != null && q.key !== this.winKey) { const t = U.ease.inQuad(this.sunk); x = U.lerp(x, W / 2 + q.dx * (70 + q.seat * 50), t); y = U.lerp(y, 690 + q.dy * 26, t); }
        return [x, y];
      };
      const s = this.n > 2 ? 230 : 290;
      const list = this.qs.map((q) => ({ q, p: pos(q) })).sort((a, b) => a.p[1] - b.p[1]);
      // halat
      g.lineCap = 'round';
      for (const { q, p } of list) {
        if (this.two && this.qs.some((o) => o.key === q.key && o.seat > q.seat)) continue;
        const hx = p[0] - q.dx * s * 0.06, hy = p[1] - s * 0.33;
        const sag = (1 - q.tug) * 10;
        g.beginPath(); g.moveTo(cx, cy - s * 0.1); g.quadraticCurveTo((cx + hx) / 2, (cy - s * 0.1 + hy) / 2 + sag, hx + q.dx * 60, hy + (this.two ? 0 : q.dy * 10));
        g.lineWidth = 22; g.strokeStyle = INK; g.stroke(); g.lineWidth = 13; g.strokeStyle = '#d9b27a'; g.stroke();
        g.setLineDash([5, 15]); g.lineWidth = 13; g.strokeStyle = '#b08850'; g.lineCap = 'butt'; g.stroke(); g.setLineDash([]); g.lineCap = 'round';
      }
      // ortadaki kurdele
      Q.ell(g, cx, cy - s * 0.1, 21, 21, 0, '#ff5b4a', 7);
      Q.poly(g, [cx - 13, cy - s * 0.1 + 15, cx + 13, cy - s * 0.1 + 15, cx + 17, cy + 34, cx, cy + 20, cx - 17, cy + 34], '#ff5b4a', 6);
      for (const { q, p } of list) {
        const sunk = this.winKey != null && q.key !== this.winKey ? this.sunk : 0;
        const dir = Math.abs(q.dx) > 0.4 ? (q.dx < 0 ? 'right' : 'left') : q.dy > 0 ? 'up' : 'down';
        const slip = q.out > 0 ? Math.sin(this.time * 40) * 5 : 0;
        const x = p[0] + q.dx * q.tug * 34 + slip, y = p[1];
        g.save();
        if (sunk > 0.4) { g.beginPath(); g.rect(x - s, y - s * 1.6, s * 2, s * 1.6 - (sunk - 0.4) * s * 0.42); g.clip(); }
        const mud = sunk > 0.6;
        C.draw(g, x, y, s, mud ? { sp: q.look.sp, hat: q.look.hat, color: U.mix(q.look.color, '#6e4a31', 0.6) } : q.look, {
          t: this.time, seed: q.i, dir, noShadow: sunk > 0.3, lean: Math.sign(q.dx) * (Math.abs(q.dx) > 0.4 ? 0.12 + q.tug * 0.26 : 0) * (sunk ? -1 : 1), expr: sunk > 0.3 ? 'dizzy' : this.phase === 'result' && q.won ? 'win' : q.out > 0 ? 'hurt' : 'focus', carry: false, punch: sunk ? 0 : 0.6, wave: this.phase === 'result' && q.won,
        });
        g.restore();
        if (sunk < 0.3) Q.flag(g, q.p, x, y - s * 1.02 - (q.look.hat !== 'none' ? 28 : 6), { size: 26 });
        if (q.noteT < 0.6) FX.text(g, q.note, x, y - s * 1.02 - (q.look.hat !== 'none' ? 28 : 6) - 84 - q.noteT * 40, 46, q.note === 'Kaydı' ? '#ff8a7a' : q.note === 'Tam' ? SUN : '#ffffff', { stroke: INK, sw: 10 });
      }
      this.bar(g);
    }
    bar(g) {
      const bw = 980, x0 = W / 2 - bw / 2, y = 152, z = this.zone, m = this.mark();
      Q.box(g, x0 - 16, y - 42, bw + 32, 84, 26, 'rgba(20,23,38,0.94)', 6);
      Q.box(g, x0, y - 24, bw, 48, 14, '#39406b');
      const zw = bw * z * 2;
      Q.box(g, W / 2 - zw / 2, y - 24, zw, 48, 8, '#2fbf71'); Q.box(g, W / 2 - zw * 0.16, y - 24, zw * 0.32, 48, 6, '#b8f5cf');
      const hot = this.phase === 'play' && Math.abs(m - 0.5) <= z;
      Q.box(g, x0 + m * bw - 11, y - 40, 22, 80, 9, hot ? SUN : CREAM, 6);
    }
  }
  FG.Games.add({
    id: 'tug', name: 'Halat Çekme', color: '#5a9a45', color2: '#ff5b4a', icon: '', tag: 'Kapışma', cat: 'quick',
    desc: 'Ortada çamur havuzu, elinde halat. İşaret yeşile girdiği an asıl, rakibini çamura çek.',
    rules: ['Üstteki işaret gidip gelir. Yeşile girince A\'ya bas, tam ortası en güçlü çekiştir.', 'Yeşilin dışında basarsan elin kayar ve halat rakibine gider.', 'Kurdeleyi kendi tarafına çeken turu alır, 3 puan.', '3 ve 4 kişi tek başına oynarsa halat ortadan herkese ayrı uzanır.'],
    lengths: { short: '3 Tur', normal: '7 Tur', long: '11 Tur' },
    controls: [['a', 'Halatı çek']], modes: { ffa: 'En çok puan toplayan kazanır', team: 'Takımlar karşılıklı çeker' }, minPlayers: 2, music: 'action',
    create: (ctx) => new Tug(ctx),
  });
  Object.assign((Q.G = Q.G || {}), { Duel, Train, Hot, Tug });
})();
