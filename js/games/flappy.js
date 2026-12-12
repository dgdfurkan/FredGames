/* Kanat Çırp: dört kanatlı yolcu aynı gökyüzünde. Her tur başka bir bölge, düşen birkaç saniyede geri gelir. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const W = 1920, H = 1080, GROUND = 985, R = 34, GRAV = 2350, FLAP = -790, PW = 140, SPACING = 470;
  const SIZE = 104, INK = '#1b1e2e';
  const BX = 500; // bütün kuşlar aynı hizada uçar

  // Bölgeler: her tur bir sonraki
  const BIOMES = [
    { id: 'meadow', n: 'Bahar Çayırı', hint: 'Sütunların arasından süzül, altınları topla', sky: ['#5db8f5', '#d4f1ff'], far: '#93b7e0', near: '#62b56c', grass: '#77c85a', dirt: '#c98e55', pil: ['#c9b49a', '#8f7a62', '#5f9e4f'], gap: 1 },
    { id: 'canyon', n: 'Gün Batımı Kanyonu', hint: 'Bazı sütunlar yukarı aşağı kayar', sky: ['#f47a55', '#ffd59a'], far: '#c25a4a', near: '#9a3f35', grass: '#d9a35a', dirt: '#a8643a', pil: ['#e39a5c', '#a85d33', '#7d3f22'], gap: 1, move: 0.5 },
    { id: 'storm', n: 'Fırtına Bulutları', hint: 'Rüzgar seni yukarı ya da aşağı iter, okları izle', sky: ['#46536f', '#9aa7bd'], far: '#5d6a85', near: '#3e4a60', grass: '#5f7d58', dirt: '#5a4b3d', pil: ['#7c8597', '#4c5466', '#3a4150'], gap: 1.05, wind: true },
    { id: 'night', n: 'Gece Şehri', hint: 'Fenerli sütunlar, karanlıkta parlayan altınlar', sky: ['#121735', '#3a2f6a'], far: '#252a52', near: '#1b1f3d', grass: '#2f4b46', dirt: '#2c2a3a', pil: ['#5a6386', '#363d5c', '#ffc83d'], gap: 1, night: true, move: 0.25 },
    { id: 'snow', n: 'Karlı Zirveler', hint: 'Buz sütunları daha sık ve aralar daha dar', sky: ['#a9cdea', '#eef6ff'], far: '#c6d9ec', near: '#e8f1fb', grass: '#f4f8fd', dirt: '#b9c7d8', pil: ['#bfe3f5', '#7fb3d4', '#ffffff'], gap: 0.9, snow: true },
  ];

  function profile(n, amp, seed) {
    const r = U.rng(seed), pts = [];
    for (let i = 0; i < n; i++) pts.push(r() * amp);
    return pts;
  }
  function canvas(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'));
    return c;
  }
  // Sütun gövdesi ve başlığı bölge başına bir kez çizilir
  const pilCache = {};
  function pillarArt(b) {
    if (pilCache[b.id]) return pilCache[b.id];
    const [main, dark, acc] = b.pil;
    const body = canvas(PW, 1200, (g) => {
      g.fillStyle = main; g.fillRect(8, 0, PW - 16, 1200);
      g.fillStyle = U.shade(main, 0.18); g.fillRect(16, 0, 18, 1200);
      g.fillStyle = dark; g.fillRect(PW - 40, 0, 32, 1200);
      if (b.id === 'snow') {
        g.fillStyle = 'rgba(255,255,255,0.5)';
        for (let y = 0; y < 1200; y += 90) g.fillRect(20, y + 20, 8, 50);
      } else if (b.id === 'night') {
        g.fillStyle = 'rgba(0,0,0,0.25)';
        for (let y = 0; y < 1200; y += 60) { g.fillRect(8, y, PW - 16, 5); g.fillRect(PW / 2 - 3, y, 6, 60); }
      } else {
        g.fillStyle = 'rgba(0,0,0,0.13)';
        for (let y = 0; y < 1200; y += 56) { g.fillRect(8, y, PW - 16, 4); g.fillRect(((y / 56) % 2 ? 40 : 80), y, 4, 56); }
      }
      g.strokeStyle = INK; g.lineWidth = 4;
      g.beginPath(); g.moveTo(8, 0); g.lineTo(8, 1200); g.moveTo(PW - 8, 0); g.lineTo(PW - 8, 1200); g.stroke();
    });
    const cap = canvas(PW + 24, 60, (g) => {
      FX.rr(g, 4, 6, PW + 16, 48, 12); g.fillStyle = U.shade(main, 0.08); g.fill();
      g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.38)'; g.fillRect(18, 14, 14, 32);
      g.fillStyle = dark; g.fillRect(PW - 22, 10, 22, 40);
      if (b.id === 'meadow') {
        g.fillStyle = acc;
        for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(14 + i * 24, 10, 14, 7, 0, 0, Math.PI * 2); g.fill(); }
        g.lineWidth = 2.5; g.strokeStyle = INK;
        for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(14 + i * 24, 10, 14, 7, 0, Math.PI, Math.PI * 2); g.stroke(); }
      } else if (b.id === 'snow') {
        g.fillStyle = '#ffffff';
        FX.rr(g, 2, 2, PW + 20, 16, 8); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      }
    });
    const cloud = canvas(260, 130, (g) => {
      g.fillStyle = b.id === 'storm' ? 'rgba(210,218,232,0.9)' : b.night ? 'rgba(140,140,200,0.35)' : 'rgba(255,255,255,0.92)';
      g.beginPath();
      g.arc(60, 78, 44, 0, 6.28); g.arc(115, 58, 54, 0, 6.28); g.arc(175, 78, 42, 0, 6.28); g.arc(118, 92, 46, 0, 6.28);
      g.fill();
    });
    const sky = canvas(64, GROUND, (g) => {
      const grd = g.createLinearGradient(0, 0, 0, GROUND);
      grd.addColorStop(0, b.sky[0]); grd.addColorStop(1, b.sky[1]);
      g.fillStyle = grd; g.fillRect(0, 0, 64, GROUND);
    });
    return (pilCache[b.id] = { body, cap, cloud, sky });
  }

  // ---------- kanat ----------
  // pivot omuzda, kanat geriye uzanır. ang: pozitif uç yukarı (kalkık), negatif uç aşağı (vuruş)
  function wing(g, u, ang, col, front) {
    g.save();
    g.rotate(ang);
    const L = 76 * u;
    const lw = Math.max(1.5, 3 * u);
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(-L * 0.45, -18 * u, -L, -6 * u);
    // tüy dilimleri
    const n = 4;
    for (let i = 0; i < n; i++) {
      const x0 = -L + (i / n) * L * 0.78, x1 = -L + ((i + 1) / n) * L * 0.78;
      const yb = (10 + i * 2) * u;
      g.quadraticCurveTo((x0 + x1) / 2 - 2 * u, yb + 10 * u, x1, yb * 0.55);
    }
    g.quadraticCurveTo(-8 * u, 10 * u, 0, 0);
    g.closePath();
    g.fillStyle = front ? '#fffaf0' : '#e6dccb';
    g.fill();
    g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
    // örtü tüyleri: oyuncu renginde bant
    g.beginPath();
    g.moveTo(-2 * u, -2 * u);
    g.quadraticCurveTo(-L * 0.42, -15 * u, -L * 0.72, -6 * u);
    g.quadraticCurveTo(-L * 0.45, 4 * u, -2 * u, 5 * u);
    g.closePath();
    g.fillStyle = front ? col : U.shade(col, -0.25);
    g.fill();
    g.lineWidth = lw * 0.8; g.stroke();
    g.restore();
  }
  function magnet(g, x, y, s) {
    g.save();
    g.translate(x, y);
    g.lineCap = 'butt';
    g.lineWidth = s * 0.26; g.strokeStyle = INK;
    g.beginPath(); g.arc(0, -s * 0.05, s * 0.3, Math.PI, 0, true); g.stroke();
    g.lineWidth = s * 0.18; g.strokeStyle = '#e8443a';
    g.beginPath(); g.arc(0, -s * 0.05, s * 0.3, Math.PI, 0, true); g.stroke();
    g.fillStyle = '#e9edf3'; g.strokeStyle = INK; g.lineWidth = 3;
    g.fillRect(-s * 0.39, -s * 0.12, s * 0.18, s * 0.16); g.strokeRect(-s * 0.39, -s * 0.12, s * 0.18, s * 0.16);
    g.fillRect(s * 0.21, -s * 0.12, s * 0.18, s * 0.16); g.strokeRect(s * 0.21, -s * 0.12, s * 0.18, s * 0.16);
    g.restore();
  }

  class Flappy {
    constructor(ctx) {
      this.ctx = ctx;
      this.team = ctx.mode === 'team';
      const np = ctx.players.length;
      // bölünmüş ekran: herkes kendi kuşunu net görür, diğerleri hayalet
      this.split = ctx.opt === 'split' && np >= 2;
      if (this.split) {
        const q = FX.views(4);
        this.views = np === 2 ? [{ x: 0, y: 271, w: q[0].w, h: q[0].h }, { x: q[1].x, y: 271, w: q[1].w, h: q[1].h }] : q.slice(0, np);
        this.info = np === 3 ? q[3] : null;
      }
      this.pops = [];
      this.fly = [];
      const L = { short: [3, 40], normal: [4, 60], long: [6, 75] }[ctx.len] || [4, 60];
      this.rounds = L[0];
      this.roundLen = L[1];
      this.round = 0;
      this.gt = 0;
      this.birds = ctx.players.map((p, i) => ({
        p, i, total: 0, pipes: 0, coins: 0, perfect: 0, best: 0,
        x: 0, y: 0, vy: 0, rot: 0, alive: true, inv: 0, shield: 0, mag: 0, streak: 0,
        flapT: 1, wingA: -0.4, squash: 1, respawn: 0, deadT: 0, landed: false, expr: null, exprT: 0, roundPts: 0, shk: 0,
      }));
      this.mount = profile(24, 170, 7);
      this.hill = profile(18, 90, 13);
      this.stars = [];
      for (let i = 0; i < 90; i++) this.stars.push({ x: U.rand(0, W), y: U.rand(0, 650), s: U.rand(1, 2.6), tw: U.rand(0, 6) });
      this.weather = [];
      for (let i = 0; i < 120; i++) this.weather.push({ x: U.rand(0, W), y: U.rand(0, H), k: U.rand(0.5, 1.2) });
      this.startRound();
    }
    get biome() { return BIOMES[(this.round - 1) % BIOMES.length]; }

    startRound() {
      this.round++;
      this.phase = 'intro';
      this.phaseT = 0;
      this.t = 0;
      this.timeLeft = this.roundLen;
      this.speed = 380;
      this.scroll = 0;
      this.pipes = [];
      this.items = [];
      this.loose = [];
      this.fly = [];
      this.pops = [];
      this.pipeId = 0;
      this.passCount = 0;
      this.nextPower = 6;
      this.lastGapY = 520;
      this.wind = 0; this.windT = 8; this.windWarn = 0; this.windDir = 1;
      this.art = pillarArt(this.biome);
      this.clouds = [];
      for (let i = 0; i < 8; i++) this.clouds.push({ x: U.rand(0, W), y: U.rand(60, 480), s: U.rand(0.6, 1.3), k: U.rand(0.12, 0.4) });
      const n = this.birds.length;
      this.birds.forEach((b, i) => {
        b.baseX = BX;
        b.baseY = n > 1 ? 330 + (i * 330) / (n - 1) : 480;
        b.x = b.baseX; b.y = b.baseY; b.vy = 0; b.rot = 0; b.alive = true; b.inv = 0; b.shield = 0; b.mag = 0; b.streak = 0;
        b.respawn = 0; b.deadT = 0; b.landed = false; b.roundPts = 0; b.shk = 0;
      });
      A.play('chime');
    }
    endRound() {
      this.phase = 'end';
      this.phaseT = 0;
      A.play('whistle');
      const best = this.birds.slice().sort((a, b) => b.roundPts - a.roundPts)[0];
      this.roundWinner = best && best.roundPts > 0 ? best : null;
      if (this.roundWinner) A.play('cheer', { v: 0.6 });
    }

    spawnPipe(x) {
      const bi = this.biome;
      const gap = U.lerp(335, 240, U.clamp(this.passCount / 40, 0, 1)) * bi.gap;
      const lo = 170 + gap / 2, hi = GROUND - 120 - gap / 2;
      let gy = U.rand(lo, hi);
      gy = U.clamp(gy, this.lastGapY - 320, this.lastGapY + 320);
      gy = U.clamp(gy, lo, hi);
      this.lastGapY = gy;
      // altın ve güçler herkese ayrı: biri alınca diğerleri için yerinde kalır
      const pipe = { id: this.pipeId++, x, gy, base: gy, gap, amp: 0, ph: 0, passed: new Set(), mid: {}, clear: {}, coin: Math.random() < 0.6, got: new Set(), fl: {} };
      if (bi.move && this.passCount > 3 && Math.random() < bi.move) { pipe.amp = U.rand(60, 105); pipe.ph = U.rand(0, 6.28); }
      this.pipes.push(pipe);
      // bazen iki sütun arasında üçlü altın kavisi
      if (Math.random() < 0.3) {
        const cy = U.clamp(gy + U.rand(-120, 120), 200, GROUND - 200);
        for (let k = 0; k < 3; k++) this.loose.push({ x: x + PW + 90 + k * 75, y: cy - Math.sin((k / 2) * Math.PI) * 60, t: Math.random() * 6, got: new Set() });
      }
      if (--this.nextPower <= 0) {
        this.nextPower = U.randi(6, 10);
        const r = Math.random();
        const type = r < 0.4 ? 'star' : r < 0.72 ? 'shield' : 'magnet';
        this.items.push({ type, x: x + SPACING / 2 + PW / 2, y: U.rand(260, GROUND - 260), bob: Math.random() * 6, got: new Set() });
      }
    }
    pipeGap(p) {
      if (!p.amp) return p.gy;
      const lo = 150 + p.gap / 2, hi = GROUND - 100 - p.gap / 2;
      return U.clamp(p.base + Math.sin(this.t * 1.6 + p.ph) * p.amp, lo, hi);
    }
    safeY(b) {
      const ahead = this.pipes.find((p) => p.x + PW > b.baseX - 40);
      return ahead ? this.pipeGap(ahead) : 480;
    }
    pan(b) { return this.split ? [-0.6, 0.6, -0.6, 0.6][b.i] : (b.x / W) * 2 - 1; }
    // bölünmüş ekranda yazılar yalnızca o oyuncunun ekranında çıkar
    float(b, text, x, y, o) {
      if (!this.split) { FX.float(text, x, y, o); return; }
      o = o || {};
      this.pops.push({ b, text, x, y, vy: -70, life: 1.1, max: 1.1, color: o.color || '#fff', size: (o.size || 40) * 1.9 });
    }
    shake(b, m) {
      if (!this.split) { FX.shake(m); return; }
      if (FG.State.settings.shake) b.shk = Math.max(b.shk, m);
    }
    say(b, e, t) { b.expr = e; b.exprT = t || 0.6; }

    // Yalnızca geliştirici ekran görüntüleri için
    devStage() {
      this.phase = 'play';
      this.birds.forEach((b, i) => { b.x = BX; b.y = 330 + i * 120; b.vy = -200 + i * 250; b.flapT = [0.05, 0.25, 0.5, 0.9][i % 4]; b.wingA = [-0.85, 0.2, 0.95, 0.35][i % 4]; b.streak = i * 2; });
      this.birds[0] && (this.birds[0].shield = 1);
      this.birds[1] && (this.birds[1].mag = 5);
    }

    idle(dt) {
      this.gt += dt;
      for (const b of this.birds) {
        b.y = b.baseY + Math.sin(this.gt * 3 + b.i) * 12;
        b.wingA = 0.2 + Math.sin(this.gt * 7 + b.i) * 0.55;
      }
      this.scroll += 120 * dt;
      for (const c of this.clouds) c.x -= 20 * c.k * dt;
    }

    crash(b) {
      if (!b.alive) return;
      b.alive = false;
      b.deadT = 0;
      b.landed = false;
      b.respawn = 2.4;
      b.vy = -460;
      b.streak = 0;
      A.play('hit', { pan: this.pan(b) });
      A.play('stun', { pan: this.pan(b) });
      FX.burst(b.x, b.y, { n: 18, color: ['#fffaf0', '#e6dccb', b.p.color], speed: [120, 420], size: 9, shape: 'e', g: 500, drag: 2, life: [0.6, 1.3] });
      FX.ring(b.x, b.y, { color: '#ffffff', r1: 120, w: 6 });
      this.shake(b, 10);
      I.rumble(b.p.device, 0.8, 280);
      // altınların bir kısmı saçılıp kaybolur, kimse kapamaz
      const drop = Math.min(5, Math.floor(b.coins * 0.25));
      if (drop > 0) {
        b.coins -= drop; b.total -= drop; b.roundPts -= drop;
        FX.burst(b.x, b.y, { n: drop * 3, color: ['#ffd166', '#ffc83d', '#fff3b0'], speed: [160, 420], size: 9, g: 1100, life: [0.6, 1] });
        this.float(b, '-' + drop + ' Altın', b.x, b.y - 70, { color: '#ffc83d', size: 28 });
      }
    }
    respawnBird(b) {
      b.alive = true;
      b.x = b.baseX;
      b.y = U.clamp(this.safeY(b), 180, GROUND - 200);
      b.vy = FLAP * 0.5;
      b.rot = 0;
      b.inv = 2;
      A.play('join', { pan: this.pan(b), p: 1 + b.i * 0.05 });
      FX.burst(b.x, b.y, { n: 16, color: ['#ffffff', b.p.color], speed: [80, 260], size: 7, shape: 'star' });
    }
    hitShield(b) {
      b.shield = 0;
      b.inv = 1.3;
      b.vy = FLAP * 0.9;
      A.play('shield');
      FX.ring(b.x, b.y, { color: '#7fdbff', r1: 110 });
      FX.burst(b.x, b.y, { n: 18, color: ['#7fdbff', '#fff'], speed: [120, 360] });
      I.rumble(b.p.device, 0.4, 120);
    }
    addPts(b, n) { b.total += n; b.roundPts += n; }

    update(dt) {
      this.gt += dt;
      this.phaseT += dt;
      if (this.pops.length) {
        for (const q of this.pops) { q.life -= dt; q.y += q.vy * dt; q.vy *= Math.exp(-2 * dt); }
        this.pops = this.pops.filter((q) => q.life > 0);
      }
      for (const b of this.birds) b.shk = b.shk > 0.3 ? b.shk * Math.exp(-9 * dt) : 0;
      if (this.phase === 'intro') {
        this.idle(dt);
        if (this.phaseT > 2.4) { this.phase = 'play'; A.play('go'); }
        return;
      }
      if (this.phase === 'end') {
        for (const b of this.birds) b.wingA = U.damp(b.wingA, 0.3, 6, dt);
        if (this.phaseT > 3.4) {
          if (this.round >= this.rounds) this.finish();
          else this.startRound();
        }
        return;
      }
      this.t += dt;
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.endRound(); return; }
      const bi = this.biome;
      this.speed = 380 + Math.min(240, this.t * 5);
      const dx = this.speed * dt;
      this.scroll += dx;
      for (const c of this.clouds) {
        c.x -= dx * c.k;
        if (c.x < -300) { c.x = W + 300; c.y = U.rand(60, 480); }
      }
      for (const p of this.pipes) { p.x -= dx; for (const k in p.fl) if (p.fl[k] > 0) p.fl[k] -= dt; }
      if (this.pipes.length && this.pipes[0].x < -PW - 40) this.pipes.shift();
      const lastX = this.pipes.length ? this.pipes[this.pipes.length - 1].x : -Infinity;
      if (lastX < W - SPACING) this.spawnPipe(Math.max(W + 60, lastX + SPACING));
      for (const it of this.items) { it.x -= dx; it.bob += dt * 3; }
      const nb = this.birds.length;
      if (this.items.length) this.items = this.items.filter((it) => it.x > -80 && it.got.size < nb);
      // rüzgar
      if (bi.wind) {
        this.windT -= dt;
        if (this.windT <= 1.4 && this.windWarn === 0 && this.wind === 0) { this.windWarn = 1.4; this.windDir = Math.random() < 0.5 ? -1 : 1; A.play('whoosh', { p: 0.6 }); }
        if (this.windWarn > 0) { this.windWarn -= dt; if (this.windWarn <= 0) { this.windWarn = 0; this.wind = 2.6; A.ambient('wind', 0.4, 0.3); } }
        if (this.wind > 0) { this.wind -= dt; if (this.wind <= 0) { this.wind = 0; this.windT = U.rand(6, 9); A.ambient('wind', 0, 0.6); } }
      }
      // altın kavisleri
      for (const c of this.loose) { c.t += dt; c.x -= dx; }
      for (const b of this.birds) {
        if (b.exprT > 0) b.exprT -= dt;
        b.squash = U.damp(b.squash, 1, 10, dt);
        if (b.flapT < 1) b.flapT += dt;
        // kanat: hızlı aşağı vuruş, yavaş toparlanma
        const target = b.flapT < 0.08 ? -0.85 : b.flapT < 0.4 ? U.lerp(-0.85, 0.95, (b.flapT - 0.08) / 0.32) : 0.35 + Math.sin(this.gt * 8 + b.i) * 0.12;
        b.wingA = b.flapT < 0.08 ? U.lerp(b.wingA, -0.85, Math.min(1, dt * 45)) : U.damp(b.wingA, target, 14, dt);
        if (b.inv > 0) b.inv -= dt;
        if (b.mag > 0) b.mag -= dt;
        if (!b.alive) {
          b.deadT += dt;
          if (!b.landed) {
            b.vy += GRAV * dt;
            b.y += b.vy * dt;
            b.x -= dx * 0.4;
            if (b.y > GROUND - 30) {
              b.y = GROUND - 30; b.landed = true;
              A.play('thump', { pan: this.pan(b) });
              FX.burst(b.x, GROUND, { n: 12, color: [bi.dirt, bi.grass], speed: [60, 220], size: 7, angle: -Math.PI / 2, spread: 1.4, g: 600 });
            }
          } else b.x -= dx;
          b.respawn -= dt;
          if (b.respawn <= 0) this.respawnBird(b);
          continue;
        }
        const c = b.p.in;
        if (c.pressed('a') || c.pressed('up') || c.pressed('b')) {
          b.vy = FLAP;
          b.flapT = 0;
          b.squash = 0.84;
          A.play('flap', { pan: this.pan(b), p: 0.92 + b.i * 0.06 + Math.random() * 0.06, key: b.p.slot });
          FX.burst(b.x - 34, b.y + 6, { n: 2, color: ['#fffaf0', '#e6dccb'], speed: [40, 120], angle: 2.3, spread: 1, size: 6, shape: 'e', g: 160, drag: 2.5, life: [0.5, 0.9] });
        }
        b.vy = Math.min(1300, b.vy + GRAV * dt + (this.wind > 0 ? this.windDir * 1250 * dt : 0));
        b.y += b.vy * dt;
        if (b.y < R) { b.y = R; if (b.vy < 0) b.vy = 0; }
        b.rot = U.damp(b.rot, U.clamp(b.vy / 950, -0.5, 1.15), 12, dt);
        if (b.y + R * 0.85 > GROUND) {
          if (b.shield) { b.y = GROUND - R; this.hitShield(b); }
          else if (b.inv <= 0) { this.crash(b); continue; }
          else { b.y = GROUND - R; b.vy = FLAP * 0.7; }
        }
        const rr = R * 0.76;
        let dead = false;
        for (const p of this.pipes) {
          if (b.x + rr < p.x || b.x - rr > p.x + PW) continue;
          const gy = this.pipeGap(p);
          const top = gy - p.gap / 2, bot = gy + p.gap / 2;
          const cx = U.clamp(b.x, p.x, p.x + PW);
          let hit = false;
          if (b.y - rr < top) { const cy = Math.min(b.y, top); if ((b.x - cx) ** 2 + (b.y - cy) ** 2 < rr * rr || b.y < top) hit = true; }
          if (b.y + rr > bot) { const cy = Math.max(b.y, bot); if ((b.x - cx) ** 2 + (b.y - cy) ** 2 < rr * rr || b.y > bot) hit = true; }
          if (hit && b.inv <= 0) {
            if (b.shield) this.hitShield(b);
            else { this.crash(b); dead = true; }
            break;
          }
          const clr = Math.min(b.y - rr - top, bot - (b.y + rr));
          const k = b.p.slot;
          p.clear[k] = p.clear[k] == null ? clr : Math.min(p.clear[k], clr);
          if (p.mid[k] == null && b.x >= p.x + PW / 2) p.mid[k] = Math.abs(b.y - gy);
          if (p.coin && !p.got.has(k) && Math.abs(b.x - (p.x + PW / 2)) < 52 && Math.abs(b.y - gy) < 62) {
            p.got.add(k);
            this.gainCoin(b, 1, p.x + PW / 2, gy);
          }
        }
        if (dead) continue;
        for (const p of this.pipes) {
          const k = b.p.slot;
          if (p.passed.has(k) || p.x + PW >= b.x - R) continue;
          p.passed.add(k);
          b.pipes++;
          b.streak++;
          b.best = Math.max(b.best, b.streak);
          this.addPts(b, 1);
          if (p.id + 1 > this.passCount) this.passCount = p.id + 1;
          p.fl[k] = 0.25;
          const pan = this.pan(b);
          A.play('point', { p: 1 + Math.min(14, b.streak) * 0.045, pan, gap: 0.01 });
          this.float(b, '+1', b.x + 30, b.y - 60, { color: b.p.color, size: 30 });
          if (p.mid[k] != null && p.mid[k] < 24) {
            b.perfect++;
            this.addPts(b, 1);
            A.play('chime', { pan });
            this.float(b, 'Tam Ortadan +1', b.x, b.y - 100, { color: '#ffc83d', size: 30 });
            FX.burst(p.x + PW, this.pipeGap(p), { n: 10, color: ['#ffc83d', '#ffffff'], speed: [80, 220], shape: 'star', size: 7 });
            this.say(b, 'happy', 0.8);
          } else if (p.clear[k] != null && p.clear[k] < 9) {
            A.play('whoosh', { p: 1.3, pan });
            this.float(b, 'Kıl Payı', b.x, b.y - 100, { color: '#f4ecdc', size: 26 });
            this.say(b, 'surprise', 0.7);
          }
          if (b.streak % 5 === 0) {
            this.addPts(b, 2);
            A.play('combo', { st: Math.min(12, b.streak / 5) * 2, pan });
            this.float(b, b.streak + ' Seri +2', b.x, b.y - 140, { color: '#7fe0a0', size: 34 });
            FX.ring(b.x, b.y, { color: '#7fe0a0', r1: 110, w: 6 });
          }
        }
        const k = b.p.slot;
        for (const cn of this.loose) {
          if (cn.got.has(k)) continue;
          const cy = cn.y + Math.sin(cn.t * 3) * 4;
          const d = U.dist(b.x, b.y, cn.x, cy);
          if (b.mag > 0 && d < 300) { cn.got.add(k); this.fly.push({ x: cn.x, y: cy, b, t: 0 }); }
          else if (d < R + 26) { cn.got.add(k); this.gainCoin(b, 1, cn.x, cy); }
        }
        // mıknatıs: çevredeki altınlar uçarak gelir (yalnızca kendi altınların)
        if (b.mag > 0) for (const p of this.pipes) {
          if (!p.coin || p.got.has(k)) continue;
          const gy = this.pipeGap(p);
          if (U.dist(b.x, b.y, p.x + PW / 2, gy) < 300) { p.got.add(k); this.fly.push({ x: p.x + PW / 2, y: gy, b, t: 0 }); }
        }
        for (const it of this.items) {
          if (it.got.has(k)) continue;
          const iy = it.y + Math.sin(it.bob) * 14;
          if (U.dist(b.x, b.y, it.x, iy) < R + 36) { it.got.add(k); this.pickup(b, it); }
        }
      }
      if (this.loose.length) this.loose = this.loose.filter((c) => c.x > -60 && c.got.size < nb);
      if (this.fly.length) {
        for (const f of this.fly) {
          f.t += dt;
          const q = 1 - Math.exp(-(8 + f.t * 40) * dt);
          f.x += (f.b.x - f.x) * q; f.y += (f.b.y - f.y) * q;
          if (f.t > 0.5 || U.dist(f.x, f.y, f.b.x, f.b.y) < 26) { f.done = true; this.gainCoin(f.b, 1, f.b.x, f.b.y); }
        }
        this.fly = this.fly.filter((f) => !f.done);
      }
      // kuşlar birbirine çarpmaz: herkes kendi uçuşundan sorumlu, kimse kimseyi düşürmez
    }
    gainCoin(b, n, x, y) {
      b.coins += n;
      this.addPts(b, n);
      A.play('coin', { pan: this.pan(b), p: 1 + Math.random() * 0.1 });
      FX.burst(x, y, { n: 10, color: ['#ffd166', '#fff3b0'], speed: [80, 240], size: 5 });
    }
    pickup(b, it) {
      const pan = this.pan(b);
      if (it.type === 'star') {
        b.coins += 3; this.addPts(b, 3);
        A.play('powerup', { pan });
        this.float(b, '+3 Altın', b.x, b.y - 70, { color: '#ffc83d' });
      } else if (it.type === 'magnet') {
        b.mag = 7;
        A.play('powerup', { pan, p: 1.2 });
        this.float(b, 'Mıknatıs', b.x, b.y - 70, { color: '#ff8a7a' });
      } else {
        b.shield = 1;
        A.play('shield', { pan });
        this.float(b, 'Kalkan', b.x, b.y - 70, { color: '#7fdbff' });
        // takım modunda takım arkadaşına da kalkan
        if (this.team) for (const o of this.birds) if (o !== b && o.p.team === b.p.team && o.alive) o.shield = 1;
      }
      FX.burst(it.x, it.y, { n: 20, color: ['#fff', '#ffd166', '#7fdbff'], speed: [100, 340], shape: 'star', size: 8 });
      I.rumble(b.p.device, 0.3, 80);
    }
    finish() {
      if (this.done) return;
      this.done = true;
      const scores = {}, display = {}, teamScores = {};
      for (const b of this.birds) {
        scores[b.p.slot] = b.total * 1000 + b.best * 10 + b.perfect;
        display[b.p.slot] = b.total + ' puan · ' + b.pipes + ' geçiş · en uzun seri ' + b.best;
        if (b.p.team) teamScores[b.p.team] = (teamScores[b.p.team] || 0) + b.total;
      }
      const res = { scores, display };
      if (this.team) {
        res.teamScores = teamScores;
        res.teamDisplay = {};
        for (const k in teamScores) res.teamDisplay[k] = teamScores[k] + ' puan';
      }
      const top = this.birds.slice().sort((a, b) => b.total - a.total)[0];
      res.headline = top.p.name + ' gökyüzünün hakimi: ' + top.total + ' puan';
      this.ctx.end(res);
    }

    // ---------- çizim ----------
    drawLayer(g, prof, par, baseY, color, step) {
      const off = (this.scroll * par) % (prof.length * step);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, GROUND);
      const n = prof.length;
      for (let x = -step; x <= W + step; x += step / 4) {
        const wx = x + off;
        const i = Math.floor(wx / step), f = wx / step - i;
        const a = prof[((i % n) + n) % n], b = prof[(((i + 1) % n) + n) % n];
        g.lineTo(x, baseY - U.lerp(a, b, U.ease.inOutSine(f)));
      }
      g.lineTo(W, GROUND);
      g.closePath();
      g.fill();
    }
    drawCity(g) {
      // gece şehri: pencereli silüetler
      const off = (this.scroll * 0.2) % 240;
      for (let k = -1; k < 10; k++) {
        const x = k * 240 - off, h = 180 + ((k * 7919 + Math.floor(this.scroll * 0.2 / 240) * 31) % 5) * 60;
        g.fillStyle = '#1a1e3c';
        g.fillRect(x + 20, GROUND - h, 160, h);
        g.fillStyle = 'rgba(255,200,90,0.75)';
        for (let wy = GROUND - h + 24; wy < GROUND - 30; wy += 38) for (let wx = x + 38; wx < x + 160; wx += 34) if (((wx * 13 + wy * 7) | 0) % 3) g.fillRect(wx, wy, 12, 16);
      }
    }
    drawPipe(g, p, me) {
      const gy = this.pipeGap(p);
      const top = gy - p.gap / 2, bot = gy + p.gap / 2;
      const art = this.art;
      const x = Math.round(p.x);
      const hTop = Math.max(0, top - 24);
      if (hTop > 0) g.drawImage(art.body, 0, 1200 - Math.min(1200, hTop), PW, Math.min(1200, hTop), x, hTop - Math.min(1200, hTop), PW, Math.min(1200, hTop));
      const hBot = GROUND - (bot + 24);
      if (hBot > 0) g.drawImage(art.body, 0, 0, PW, Math.min(1200, hBot), x, bot + 24, PW, Math.min(1200, hBot));
      g.drawImage(art.cap, x - 12, top - 54);
      g.drawImage(art.cap, x - 12, bot - 6);
      let fl = 0;
      if (me) fl = p.fl[me.p.slot] || 0;
      else for (const k in p.fl) fl = Math.max(fl, p.fl[k]);
      if (fl > 0) {
        g.save();
        g.globalAlpha = Math.min(1, fl * 2.4);
        g.fillStyle = '#ffffff';
        FX.rr(g, x - 6, top - 48, PW + 12, 48, 12); g.fill();
        FX.rr(g, x - 6, bot, PW + 12, 48, 12); g.fill();
        g.restore();
      }
      if (this.biome.night) {
        // fener
        g.fillStyle = 'rgba(255,200,90,0.18)';
        g.beginPath(); g.arc(x + PW / 2, top - 70, 46, 0, 6.28); g.fill();
        FG.Art.draw(g, 'lamp', x + PW / 2, top - 72, 34);
      }
      if (p.amp) {
        g.save(); g.globalAlpha = 0.7;
        FG.Icons.draw(g, 'swap', x + PW / 2, bot + 80, 34, '#f4ecdc', 3);
        g.restore();
      }
      if (p.coin && (me ? !p.got.has(me.p.slot) : p.got.size < this.birds.length)) FX.coin(g, x + PW / 2, gy, 24, this.gt * 4 + p.id);
    }
    drawBird(g, b, mode) {
      if (!b.alive && b.landed && b.deadT > 1.6) return;
      const u = SIZE / 100;
      const ghost = mode === 'ghost';
      g.save();
      if (b.alive && b.inv > 0 && Math.floor(b.inv * 12) % 2 === 0) g.globalAlpha = 0.45;
      if (!b.alive && b.landed) g.globalAlpha = Math.max(0, 1 - (b.deadT - 1.0) / 0.6);
      if (ghost) g.globalAlpha *= 0.3;
      g.translate(b.x, b.y);
      const look = b.p.look;
      const col = b.p.color;
      if (!b.alive) {
        g.rotate(b.landed ? 1.4 : b.deadT * 9);
        C.draw(g, 0, 40 * u, SIZE, look, { dir: 'right', expr: 'dizzy', noShadow: true, t: this.gt });
        g.restore();
        return;
      }
      g.rotate(b.rot * 0.85);
      g.scale(2 - b.squash, b.squash);
      // omuz noktası: yandan görünümde gövdenin üst arkası
      const sx = -8 * u, syy = -8 * u;
      g.save(); g.translate(sx + 2 * u, syy - 3 * u); wing(g, u * 0.9, b.wingA + 0.22, col, false); g.restore();
      let expr = b.exprT > 0 ? b.expr : null;
      if (!expr) expr = b.vy > 700 ? 'surprise' : b.streak >= 5 ? 'happy' : 'focus';
      C.draw(g, 0, 40 * u, SIZE, look, { dir: 'right', expr, noShadow: true, t: this.gt, seed: b.i * 1.3, moving: 0 });
      g.save(); g.translate(sx, syy); wing(g, u, b.wingA, col, true); g.restore();
      g.restore();
      if (ghost) {
        // hayalet: yalnızca soluk bir isim etiketi
        g.save();
        g.globalAlpha = 0.55;
        FX.text(g, b.p.name, b.x, b.y - 74, 30, '#ffffff', { body: true, weight: 800, stroke: b.p.color, sw: 6, shadow: false });
        g.restore();
        return;
      }
      if (b.shield) {
        g.save();
        g.globalAlpha = 0.45 + Math.sin(this.gt * 8) * 0.15;
        g.beginPath(); g.arc(b.x, b.y, R + 22, 0, 6.28);
        g.strokeStyle = '#7fdbff'; g.lineWidth = 5; g.stroke();
        g.restore();
      }
      if (b.mag > 0) magnet(g, b.x + 44, b.y - 52, 28);
      if (mode === 'self') return;
      const ty = b.y - 74;
      g.font = FX.font(18, 800, true);
      const nw = g.measureText(b.p.name).width + 18;
      FX.rr(g, b.x - nw / 2, ty - 12, nw, 24, 12); g.fillStyle = col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = b.p.teamColor || INK; g.stroke();
      FX.text(g, b.p.name, b.x, ty, 18, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
    }
    drawWeather(g) {
      const bi = this.biome;
      if (bi.snow) {
        g.fillStyle = 'rgba(255,255,255,0.9)';
        g.beginPath();
        for (const w of this.weather) {
          const x = ((w.x - this.scroll * 0.6 * w.k + Math.sin(this.gt + w.k * 9) * 20) % W + W) % W;
          const y = (w.y + this.gt * 70 * w.k) % H;
          const r = 2 + w.k * 2;
          g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.28);
        }
        g.fill();
      } else if (bi.wind) {
        g.strokeStyle = 'rgba(220,230,245,0.45)'; g.lineWidth = 2;
        g.beginPath();
        for (const w of this.weather) {
          const x = ((w.x - this.scroll * 1.4 * w.k) % W + W) % W;
          const y = (w.y + this.gt * 900 * w.k) % H;
          g.moveTo(x, y); g.lineTo(x - 10, y + 26);
        }
        g.stroke();
        if (this.wind > 0 || this.windWarn > 0) {
          const k = this.wind > 0 ? 1 : 0.5 + 0.5 * Math.sin(this.gt * 20);
          g.save();
          g.globalAlpha = 0.85 * k;
          for (let i = 0; i < 3; i++) {
            const x = 1700, y = 380 + i * 160 + (this.wind > 0 ? ((this.gt * 400 * this.windDir) % 160) : 0);
            g.save(); g.translate(x, y); g.rotate(this.windDir > 0 ? Math.PI / 2 : -Math.PI / 2);
            FG.Icons.draw(g, 'next', 0, 0, 70, '#f4ecdc', 5);
            g.restore();
          }
          g.restore();
          FX.text(g, this.windDir > 0 ? 'Rüzgar Aşağı' : 'Rüzgar Yukarı', this.split ? 1560 : 1700, 300, this.split ? 58 : 30, '#f4ecdc', { stroke: INK, sw: this.split ? 10 : 6, shadow: false });
        }
      }
    }
    // Dünya: me verilirse o oyuncunun gözünden (kendi altınları, diğerleri hayalet)
    drawWorld(g, me) {
      const bi = this.biome;
      const art = this.art;
      g.drawImage(art.sky, 0, 0, W, GROUND);
      if (bi.night) {
        g.fillStyle = '#fff';
        for (const s of this.stars) {
          g.globalAlpha = 0.4 + 0.5 * Math.sin(this.gt * 2 + s.tw);
          g.fillRect(s.x, s.y, s.s, s.s);
        }
        g.globalAlpha = 1;
        FG.Art.draw(g, 'moon', 1500, 170, 110);
      } else if (!bi.wind) {
        g.fillStyle = 'rgba(255,245,200,0.35)';
        g.beginPath(); g.arc(1500, 170, 95, 0, 6.28); g.fill();
        g.fillStyle = bi.id === 'canyon' ? '#ffe2a8' : '#fff6cf';
        g.beginPath(); g.arc(1500, 170, 58, 0, 6.28); g.fill();
      }
      this.drawLayer(g, this.mount, 0.08, GROUND - 220, bi.far, 220);
      for (const c of this.clouds) if (c.k < 0.25) g.drawImage(art.cloud, c.x, c.y, 260 * c.s, 130 * c.s);
      if (bi.night) this.drawCity(g);
      else this.drawLayer(g, this.hill, 0.25, GROUND - 70, bi.near, 260);
      for (const c of this.clouds) if (c.k >= 0.25) g.drawImage(art.cloud, c.x, c.y, 260 * c.s, 130 * c.s);
      for (const p of this.pipes) this.drawPipe(g, p, me);
      const k = me ? me.p.slot : -1;
      for (const c of this.loose) if (!c.got.has(k)) FX.coin(g, c.x, c.y + Math.sin(c.t * 3) * 4, 20, this.gt * 4 + c.t);
      for (const f of this.fly) if (!me || f.b === me) FX.coin(g, f.x, f.y, 20 * (1 - f.t * 0.8), this.gt * 9);
      for (const it of this.items) {
        if (it.got.has(k)) continue;
        const iy = it.y + Math.sin(it.bob) * 14;
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.beginPath(); g.arc(it.x, iy, 46, 0, 6.28); g.fill();
        if (it.type === 'magnet') magnet(g, it.x, iy + 6, 64);
        else FG.Art.draw(g, it.type === 'star' ? 'star' : 'shield', it.x, iy, 60, { rot: Math.sin(it.bob) * 0.2 });
      }
      if (me) {
        for (const b of this.birds) if (b !== me) this.drawBird(g, b, 'ghost');
        this.drawBird(g, me, 'self');
      } else {
        for (const b of this.birds) if (!b.alive) this.drawBird(g, b, 'solid');
        for (const b of this.birds) if (b.alive) this.drawBird(g, b, 'solid');
      }
      // zemin
      g.fillStyle = bi.grass; g.fillRect(0, GROUND, W, 24);
      g.fillStyle = bi.dirt; g.fillRect(0, GROUND + 24, W, H - GROUND);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      const off = this.scroll % 60;
      g.beginPath();
      for (let x = -60 - off; x < W + 60; x += 60) { g.moveTo(x, GROUND + 24); g.lineTo(x + 30, GROUND + 24); g.lineTo(x + 10, H); g.lineTo(x - 20, H); g.closePath(); }
      g.fill();
      g.fillStyle = INK; g.fillRect(0, GROUND - 2, W, 4);
      this.drawWeather(g);
      FX.draw(g);
      if (me && this.pops.length) {
        g.save();
        for (const q of this.pops) {
          if (q.b !== me) continue;
          const t = 1 - q.life / q.max;
          const sc = t < 0.15 ? U.ease.outBack(t / 0.15) : 1;
          g.globalAlpha = q.life < 0.3 ? q.life / 0.3 : 1;
          FX.text(g, q.text, q.x, q.y, q.size * sc, q.color, { stroke: INK, sw: Math.max(5, q.size * 0.18), shadow: false });
        }
        g.restore();
      }
      if (bi.night) FX.vignette(g, 0.6);
    }
    draw(g) {
      if (!this.split) { this.drawWorld(g, null); this.drawShared(g); return; }
      this.drawSplit(g);
    }
    drawShared(g) {
      const bi = this.biome;
      FX.cards(g, this.birds.map((b) => ({
        p: b.p,
        value: b.total,
        sub: b.alive ? (b.shield ? 'Kalkanlı' : b.mag > 0 ? 'Mıknatıslı' : 'Seri ' + b.streak) + ' · ' + b.coins + ' altın' : 'Geri geliyor ' + Math.max(0, b.respawn).toFixed(1),
        dead: !b.alive,
      })), { y: GROUND + 6, h: 80 });
      const low = this.timeLeft < 10 && this.phase === 'play';
      FX.text(g, U.fmtTime(Math.ceil(this.timeLeft)), W / 2, 48, 46, low && Math.sin(this.gt * 8) > 0 ? '#ff5b4a' : '#f4ecdc', { stroke: INK, sw: 7, shadow: false });
      FX.text(g, 'Tur ' + this.round + '/' + this.rounds + ' · ' + bi.n, W / 2, 90, 22, '#f4ecdc', { body: true, weight: 700, stroke: INK, sw: 5, shadow: false });
      if (this.phase === 'intro') FX.banner(g, bi.n, bi.hint, '#ffc83d', this.phaseT * 1.6);
      if (this.phase === 'end') {
        const w = this.roundWinner;
        FX.banner(g, 'Tur ' + this.round + ' Bitti', w ? 'Turun en iyisi ' + w.p.name + ' · ' + w.roundPts + ' puan' : 'Kimse puan alamadı', w ? w.p.color : '#f4ecdc', this.phaseT * 1.6);
      }
    }
    statusOf(b) {
      return b.alive ? (b.shield ? 'Kalkanlı' : b.mag > 0 ? 'Mıknatıslı' : 'Seri ' + b.streak) + ' · ' + b.coins + ' altın' : 'Geri geliyor ' + Math.max(0, b.respawn).toFixed(1);
    }
    // bölünmüş ekranda oyuncu şeridi: zeminin üstünde, uçuş alanını kapatmaz
    groundBar(g, b, v) {
      // sağ sütundaki ekranlarda şerit sağa yaslanır, ortadaki süre rozetiyle çakışmaz
      const h = 36, y = v.y + v.h - h - 8, w = Math.min(500, v.w - 28);
      const x = v.x > W / 2 ? v.x + v.w - w - 14 : v.x + 14;
      g.save();
      if (!b.alive) g.globalAlpha = 0.75;
      FX.rr(g, x, y, w, h, 18);
      g.fillStyle = 'rgba(16,19,31,0.86)'; g.fill();
      g.lineWidth = 3; g.strokeStyle = b.p.teamColor || b.p.color; g.stroke();
      FX.avatar(g, b.p, x + 20, y + h / 2, 14, { dead: !b.alive });
      FX.text(g, FX.fit(g, b.p.name, 21, 120, 800, true), x + 42, y + h / 2 + 1, 21, '#f4ecdc', { align: 'left', body: true, weight: 800, shadow: false });
      FX.text(g, this.statusOf(b), x + 172, y + h / 2 + 1, 18, 'rgba(244,236,220,0.65)', { align: 'left', body: true, weight: 700, shadow: false });
      FX.text(g, String(b.total), x + w - 16, y + h / 2 + 2, 30, '#ffc83d', { align: 'right', shadow: false });
      g.restore();
    }
    drawSplit(g) {
      const bi = this.biome;
      const n = this.birds.length;
      g.fillStyle = '#10131f';
      g.fillRect(0, 0, W, H);
      for (const b of this.birds) {
        const v = this.views[b.i];
        const sc = Math.min(v.w / W, v.h / H);
        const ox = (v.w - W * sc) / 2;
        const jx = b.shk ? (Math.random() * 2 - 1) * b.shk : 0, jy = b.shk ? (Math.random() * 2 - 1) * b.shk : 0;
        g.save();
        g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
        g.translate(v.x + ox + jx * sc, v.y + jy * sc);
        g.scale(sc, sc);
        this.drawWorld(g, b);
        g.restore();
        // kendi ekranının çerçevesi ve kartı
        g.save();
        g.lineWidth = 6;
        g.strokeStyle = b.p.color;
        g.strokeRect(v.x + 3, v.y + 3, v.w - 6, v.h - 6);
        if (b.p.teamColor) { g.lineWidth = 3; g.strokeStyle = b.p.teamColor; g.strokeRect(v.x + 9, v.y + 9, v.w - 18, v.h - 18); }
        g.restore();
        if (n !== 2) this.groundBar(g, b, v);
        if (!b.alive && this.phase === 'play') {
          // kuşun geri geleceği boşluğu kapatmasın diye alt tarafta
          const cx = v.x + v.w / 2, cy = v.y + v.h - 110;
          g.save();
          g.fillStyle = 'rgba(16,19,31,0.82)';
          FX.rr(g, cx - 150, cy - 28, 300, 56, 28); g.fill();
          g.restore();
          FX.text(g, 'Geri geliyor ' + Math.max(0, b.respawn).toFixed(1), cx, cy + 2, 28, '#f4ecdc', { body: true, weight: 800, shadow: false });
        }
      }
      const low = this.timeLeft < 10 && this.phase === 'play';
      const tc = low && Math.sin(this.gt * 8) > 0 ? '#ff5b4a' : '#f4ecdc';
      const time = U.fmtTime(Math.ceil(this.timeLeft));
      const round = 'Tur ' + this.round + '/' + this.rounds + ' · ' + bi.n;
      if (n === 2) {
        FX.text(g, time, W / 2, 112, 84, tc, { stroke: INK, sw: 8, shadow: false });
        FX.text(g, round, W / 2, 196, 30, 'rgba(244,236,220,0.75)', { body: true, weight: 700, shadow: false });
        this.birds.forEach((b) => {
          const v = this.views[b.i];
          FX.card(g, { p: b.p, value: b.total, sub: this.statusOf(b), dead: !b.alive }, v.x + v.w / 2 - 230, v.y + v.h + 52, 460, 92);
        });
      } else if (this.info) {
        const v = this.info;
        g.save();
        g.fillStyle = '#1a1e33';
        g.fillRect(v.x, v.y, v.w, v.h);
        g.restore();
        FX.text(g, round, v.x + v.w / 2, v.y + 60, 30, 'rgba(244,236,220,0.75)', { body: true, weight: 700, shadow: false });
        FX.text(g, time, v.x + v.w / 2, v.y + 150, 96, tc, { stroke: INK, sw: 8, shadow: false });
        const rank = this.birds.slice().sort((a, b) => b.total - a.total);
        rank.forEach((b, i) => {
          FX.card(g, { p: b.p, value: b.total, sub: (i + 1) + '. sırada', highlight: i === 0 && b.total > 0 }, v.x + v.w / 2 - 230, v.y + 240 + i * 92, 460, 80);
        });
      } else {
        // dört ekranın ortasında süre rozeti
        g.save();
        FX.rr(g, W / 2 - 120, H / 2 - 56, 240, 112, 26);
        g.fillStyle = '#1a1e33'; g.fill();
        g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
        g.restore();
        FX.text(g, time, W / 2, H / 2 - 10, 54, tc, { shadow: false });
        FX.text(g, 'Tur ' + this.round + '/' + this.rounds, W / 2, H / 2 + 34, 22, 'rgba(244,236,220,0.7)', { body: true, weight: 700, shadow: false });
      }
      if (this.phase === 'intro') FX.banner(g, bi.n, bi.hint, '#ffc83d', this.phaseT * 1.6);
      if (this.phase === 'end') {
        const w = this.roundWinner;
        FX.banner(g, 'Tur ' + this.round + ' Bitti', w ? 'Turun en iyisi ' + w.p.name + ' · ' + w.roundPts + ' puan' : 'Kimse puan alamadı', w ? w.p.color : '#f4ecdc', this.phaseT * 1.6);
      }
    }
    destroy() { A.ambient('wind', 0, 0.2); }
  }

  FG.Games.add({
    id: 'flappy',
    name: 'Kanat Çırp',
    icon: '',
    color: '#4cc9f0',
    color2: '#1d4e89',
    tag: 'Refleks',
    desc: 'Herkes aynı hizada uçar, kimse kimseyi düşürmez. Bölünmüş ekranda kendi kuşunu net görürsün, diğerleri hayalet gibi geçer.',
    rules: [
      'Her sütun 1 puan, tam ortadan geçmek 1 puan daha. 5 sütunluk seri 2 puan.',
      'Altınlar herkese ayrı: arkadaşın aldığında senin için yerinde kalır.',
      'Düşen oyuncu birkaç saniye sonra döner, seri sıfırlanır, birkaç altın kaybeder.',
      'Yıldız 3 altın, kalkan bir çarpmayı affeder, mıknatıs altınları çeker.',
    ],
    lengths: { short: '3 tur · 2 dk', normal: '4 tur · 4 dk', long: '6 tur · 8 dk' },
    option: { label: 'Ekran', def: 'split', minPlayers: 2, names: { split: 'Bölünmüş', shared: 'Ortak' }, values: { split: 'Herkese ayrı ekran', shared: 'Tek büyük ekran' } },
    controls: [['a', 'Kanat Çırp'], ['up', 'Kanat Çırp']],
    modes: { ffa: 'En çok puan toplayan kazanır', team: 'Takım puanları toplanır, kalkan takım arkadaşına da geçer' },
    minPlayers: 1,
    music: 'upbeat',
    create: (ctx) => new Flappy(ctx),
  });
})();
