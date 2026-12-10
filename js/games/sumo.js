/* Sumo Arenası: daralan halkada itişme. Halkanın dışına basan elenir, elenenler kenardan tuz atar. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const W = 1920, H = 1080, CX = 960, CY = 624, YS = 0.71;
  const R0 = 430, RMIN = 190, PLAT = 540, INK = '#1b1e2e';
  const BODY = 44;
  const sy = (wy) => CY + (wy - CY) * YS;

  // ---------- arka plan: salon, kalabalık, toprak platform ----------
  let bgCache = null, crowdCache = null;
  function buildBg() {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const fl = g.createLinearGradient(0, 0, 0, H);
    fl.addColorStop(0, '#2b2033'); fl.addColorStop(1, '#1a1422');
    g.fillStyle = fl; g.fillRect(0, 0, W, H);
    // tahta zemin
    g.fillStyle = 'rgba(255,220,180,0.04)';
    for (let y = 250; y < H; y += 46) g.fillRect(0, y, W, 2);
    // ışık havuzu
    const lp = g.createRadialGradient(CX, CY, 120, CX, CY, 900);
    lp.addColorStop(0, 'rgba(255,214,150,0.22)'); lp.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = lp; g.fillRect(0, 0, W, H);
    // platform: kare toprak blok, yan yüzler
    const top = sy(CY - PLAT), bot = sy(CY + PLAT), L = CX - PLAT, Rr = CX + PLAT;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(CX, bot + 46, PLAT + 60, 40, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#8a5a36';
    g.beginPath(); g.moveTo(L, bot); g.lineTo(Rr, bot); g.lineTo(Rr + 40, bot + 70); g.lineTo(L - 40, bot + 70); g.closePath(); g.fill();
    g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.14)';
    for (let i = 0; i < 6; i++) g.fillRect(L - 30 + i * ((PLAT * 2 + 60) / 6), bot + 30, 90, 4);
    const tg = g.createLinearGradient(0, top, 0, bot);
    tg.addColorStop(0, '#d9b47c'); tg.addColorStop(1, '#c79a5e');
    g.fillStyle = tg;
    g.fillRect(L, top, PLAT * 2, bot - top);
    g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(L, top, PLAT * 2, bot - top);
    // toprak dokusu
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(120,80,40,0.10)' : 'rgba(255,240,210,0.10)';
      g.fillRect(L + rnd() * PLAT * 2, top + rnd() * (bot - top), 2 + rnd() * 4, 2);
    }
    // asıl halkanın izi ve başlama çizgileri
    g.strokeStyle = 'rgba(120,80,40,0.35)'; g.lineWidth = 5;
    g.beginPath(); g.ellipse(CX, CY, R0 + 26, (R0 + 26) * YS, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX - 60, CY - 24); g.lineTo(CX - 60, CY + 24); g.moveTo(CX + 60, CY - 24); g.lineTo(CX + 60, CY + 24); g.stroke();
    // köşe püsküller
    const tassel = (x, y, col) => {
      g.strokeStyle = INK; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, y - 90); g.lineTo(x, y - 30); g.stroke();
      g.beginPath(); g.moveTo(x - 14, y - 30); g.lineTo(x + 14, y - 30); g.lineTo(x + 20, y + 30); g.lineTo(x - 20, y + 30); g.closePath();
      g.fillStyle = col; g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x - 10, y - 26, 5, 50);
    };
    tassel(L + 26, top + 30, '#2f8f5b'); tassel(Rr - 26, top + 30, '#d9443a');
    tassel(L + 26, bot - 10, '#f2efe6'); tassel(Rr - 26, bot - 10, '#2c3350');
    return c;
  }
  function buildCrowd() {
    // iki katman: sırayla zıplayan kalabalık
    const out = [];
    const sps = C.SPECIES.map((s) => s.id);
    const cols = ['#c47f5a', '#8f9bb3', '#a3b86c', '#d9a441', '#9a7bb5', '#6aa6a0', '#c96f7a', '#7d8fa8', '#b5a27a', '#d08c60', '#e2c46a', '#7fb0d9'];
    for (let layer = 0; layer < 2; layer++) {
      const c = document.createElement('canvas');
      c.width = W; c.height = 300;
      const g = c.getContext('2d');
      let seed = 11 + layer * 97;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let row = 0; row < 3; row++) {
        const y = 92 + row * 62;
        for (let i = 0; i < 26; i++) {
          if ((i + row) % 2 !== layer) continue;
          const x = 40 + i * 72 + (row % 2) * 36 + rnd() * 10;
          C.draw(g, x, y + 40, 62 - row * 2, { sp: sps[Math.floor(rnd() * sps.length)], hat: rnd() < 0.2 ? 'cap' : 'none', color: cols[Math.floor(rnd() * cols.length)] }, { t: rnd() * 9, noBlink: true, expr: rnd() < 0.5 ? 'happy' : 'idle', noShadow: true });
        }
      }
      out.push(c);
    }
    return out;
  }

  class Sumo {
    constructor(ctx) {
      this.ctx = ctx;
      this.kos = {};
      this.hits = {};
      ctx.players.forEach((p) => { this.kos[p.slot] = 0; this.hits[p.slot] = 0; });
      const need = { short: 2, normal: 3, long: 5 }[ctx.len] || 3;
      this.rounds = new FG.Rounds(ctx, need, () => this.reset());
      if (!bgCache) bgCache = buildBg();
      if (!crowdCache) crowdCache = buildCrowd();
      this.gt = 0;
      this.cheer = 0;
      this.hitStop = 0;
      this.salt = [];
      this.reset();
    }
    reset() {
      this.t = 0;
      this.radius = R0;
      this.items = [];
      this.itemT = U.rand(6, 9);
      this.endWait = -1;
      this.salt = [];
      const n = this.ctx.players.length;
      this.ps = this.ctx.players.map((p, i) => {
        const a = Math.PI + (i * Math.PI * 2) / Math.max(n, 2) + (n === 2 ? 0 : Math.PI / 4);
        const o = {
          p, x: CX + Math.cos(a) * 240, y: CY + Math.sin(a) * 240, vx: 0, vy: 0, r: BODY, alive: true,
          dashCD: 0, dashT: 0, big: 0, fast: 0, lastHit: null, lastHitT: -9, face: a + Math.PI, brace: false, trail: [],
          anim: { dir: 'down' }, hurtT: 0, squash: 1, out: null, saltCD: 0, edge: 0, dust: 0,
        };
        o.anim.dir = this.dirOf(o.face);
        return o;
      });
    }
    dirOf(a) {
      const c = Math.cos(a), s = Math.sin(a);
      if (Math.abs(c) > Math.abs(s) * 0.9) return c > 0 ? 'right' : 'left';
      return s > 0 ? 'down' : 'up';
    }
    idle(dt) { this.gt += dt; }
    mass(o) { return (o.big > 0 ? 2.3 : 1) * (o.brace ? 3 : 1); }
    pan(o) { return (o.x - CX) / 700; }

    update(dt) {
      this.gt += dt;
      this.cheer = Math.max(0, this.cheer - dt);
      if (this.impact) { this.impact.t += dt; if (this.impact.t > 0.22) this.impact = null; }
      // darbe anı: fizik kısa süre durur, his güçlenir
      if (this.hitStop > 0) { this.hitStop -= dt; return; }
      const live = this.rounds.update(dt);
      for (const o of this.ps) if (!o.alive) this.updateOut(o, dt, live);
      this.updateSalt(dt);
      if (this.rounds.frozen) return;
      this.t += dt;
      if (live) this.radius = Math.max(RMIN, R0 - Math.max(0, this.t - 6) * 6.2);
      this.itemT -= dt;
      if (live && this.itemT <= 0 && this.items.length < 2) {
        this.itemT = U.rand(7, 11);
        const a = U.rand(0, 6.28), d = U.rand(0, this.radius * 0.55);
        const it = { x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d, t: 0, kind: Math.random() < 0.55 ? 'mushroom' : 'bolt' };
        this.items.push(it);
        A.play('poof', { pan: (it.x - CX) / 700 });
        FX.burst(it.x, sy(it.y), { n: 12, color: ['#ffffff', '#f4ecdc'], speed: [40, 160], size: 8, life: [0.3, 0.6] });
      }
      for (const it of this.items) it.t += dt;
      for (const o of this.ps) {
        if (!o.alive) continue;
        const c = o.p.in;
        o.brace = c.down('b');
        o.hurtT = Math.max(0, o.hurtT - dt);
        o.squash = U.damp(o.squash, o.brace ? 0.86 : 1, 14, dt);
        const acc = (o.brace ? 900 : 2400) * (o.fast > 0 ? 1.25 : 1);
        o.vx += c.x * acc * dt;
        o.vy += c.y * acc * dt;
        if (Math.hypot(c.x, c.y) > 0.25) o.face = Math.atan2(c.y, c.x);
        if (o.dashCD > 0) o.dashCD -= dt;
        if (o.big > 0) o.big -= dt;
        if (o.fast > 0) o.fast -= dt;
        o.r = U.damp(o.r, o.big > 0 ? 62 : BODY, 10, dt);
        if (o.dashT > 0) {
          o.dashT -= dt;
          o.trail.push({ x: o.x, y: o.y, t: 0 });
          if (o.trail.length > 5) o.trail.shift();
        } else if (o.trail.length) o.trail.shift();
        if (c.pressed('a') && o.dashCD <= 0 && !o.brace) {
          const m = Math.hypot(c.x, c.y);
          const dx = m > 0.2 ? c.x / m : Math.cos(o.face), dy = m > 0.2 ? c.y / m : Math.sin(o.face);
          o.vx += dx * 980;
          o.vy += dy * 980;
          o.face = Math.atan2(dy, dx);
          o.dashCD = o.fast > 0 ? 0.55 : 1.05;
          o.dashT = 0.26;
          o.squash = 1.12;
          A.play('dash', { pan: this.pan(o), p: 0.9 + o.p.slot * 0.06 });
          FX.burst(o.x - dx * 30, sy(o.y) - dy * 20, { n: 10, color: ['#e6c89a', '#c9a06a'], speed: [60, 200], angle: Math.atan2(-dy * YS, -dx), spread: 1.1, size: 7, life: [0.25, 0.5] });
          I.rumble(o.p.device, 0.25, 80);
        }
        const k = Math.exp(-2.3 * dt);
        o.vx *= k;
        o.vy *= k;
        const sp = Math.hypot(o.vx, o.vy);
        if (sp > 1350) { o.vx *= 1350 / sp; o.vy *= 1350 / sp; }
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        C.step(o.anim, o.vx, o.vy, dt, 420, o.face);
        o.dust -= dt;
        if (sp > 520 && o.dust <= 0) {
          o.dust = 0.05;
          FX.burst(o.x, sy(o.y) + 4, { n: 1, color: ['rgba(230,200,150,0.8)'], speed: [10, 40], size: 8, size2: 16, life: [0.3, 0.5], g: -20 });
        }
        if (o.anim.stepped && sp > 120) A.play('step', { surface: 'sand', v: 0.5, key: 's' + o.p.slot, gap: 0.1 });
        // kenarda sallanma
        const dc = U.dist(o.x, o.y, CX, CY);
        o.edge = U.clamp((dc - (this.radius - 70)) / 70, 0, 1);
        for (const it of this.items) {
          if (!it.taken && U.dist(o.x, o.y, it.x, it.y) < o.r + 34) {
            it.taken = true;
            if (it.kind === 'mushroom') { o.big = 7; FX.float('Dev Mod', o.x, sy(o.y) - 150, { color: '#ffc83d', size: 34 }); }
            else { o.fast = 7; FX.float('Hızlı Hamle', o.x, sy(o.y) - 150, { color: '#7fd1ff', size: 34 }); }
            A.play('powerup', { pan: this.pan(o) });
            FX.burst(it.x, sy(it.y), { n: 22, color: ['#ffc83d', '#ffffff', o.p.color], speed: [100, 320], shape: 'star', size: 8 });
          }
        }
      }
      if (this.items.some((it) => it.taken)) this.items = this.items.filter((it) => !it.taken);
      this.collide(live);
      // halkanın dışı
      for (const o of this.ps) {
        if (!o.alive) continue;
        const d = U.dist(o.x, o.y, CX, CY);
        if (d <= this.radius + 4) continue;
        if (live) this.eliminate(o, live);
        else {
          // tur bittikten sonra kimse elenmez, halat içinde tutulur
          const k = (this.radius + 2) / d;
          o.x = CX + (o.x - CX) * k; o.y = CY + (o.y - CY) * k;
          o.vx *= -0.3; o.vy *= -0.3;
        }
      }
      if (live) {
        const res = this.rounds.check(this.ps.filter((o) => o.alive).map((o) => o.p));
        if (res.done) {
          if (this.endWait < 0) this.endWait = 0.6;
          this.endWait -= dt;
          if (this.endWait <= 0) {
            const r2 = this.rounds.check(this.ps.filter((o) => o.alive).map((o) => o.p));
            const extra = {};
            this.ctx.players.forEach((p) => (extra[p.slot] = { score: this.kos[p.slot] * 10 + this.hits[p.slot], text: this.kos[p.slot] + ' rakip dışarıda' }));
            if (r2.winner != null) { this.cheer = 2.5; A.play('cheer', { v: 1.2 }); }
            this.rounds.finish(r2.winner, extra);
          }
        }
      }
    }
    collide(live) {
      const al = this.ps.filter((o) => o.alive);
      for (let i = 0; i < al.length; i++) {
        for (let j = i + 1; j < al.length; j++) {
          const a = al[i], b = al[j];
          let dx = b.x - a.x, dy = b.y - a.y;
          let d = Math.hypot(dx, dy);
          const min = a.r + b.r;
          if (d >= min) continue;
          if (d < 0.001) { dx = 1; dy = 0; d = 1; }
          const nx = dx / d, ny = dy / d;
          const ma = this.mass(a), mb = this.mass(b);
          const ov = min - d;
          a.x -= nx * ov * (mb / (ma + mb)); a.y -= ny * ov * (mb / (ma + mb));
          b.x += nx * ov * (ma / (ma + mb)); b.y += ny * ov * (ma / (ma + mb));
          const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (rel >= 0) continue;
          const dashing = a.dashT > 0 || b.dashT > 0;
          const boost = dashing ? 1.6 : 1.15;
          const jm = ((-(1 + 0.9) * rel) / (1 / ma + 1 / mb)) * boost;
          a.vx -= (jm / ma) * nx; a.vy -= (jm / ma) * ny;
          b.vx += (jm / mb) * nx; b.vy += (jm / mb) * ny;
          a.lastHit = b.p.slot; a.lastHitT = this.t;
          b.lastHit = a.p.slot; b.lastHitT = this.t;
          const str = U.clamp(-rel / 900, 0.08, 1);
          const mx = (a.x + b.x) / 2, my = sy((a.y + b.y) / 2) - 50;
          const pan = (mx - CX) / 700;
          if (str > 0.28) {
            // güçlü çarpışma: kısa duraklama, şaklama, yıldız
            this.hitStop = 0.04 + str * 0.07;
            A.play('slap', { p: 1.15 - str * 0.35, v: 0.6 + str * 0.5, pan });
            if (str > 0.6) A.play('thump', { pan });
            a.hurtT = b.hurtT = 0.35 + str * 0.3;
            a.squash = b.squash = 0.82;
            if (a.dashT > 0) this.hits[a.p.slot]++;
            if (b.dashT > 0) this.hits[b.p.slot]++;
            this.impact = { x: mx, y: my, t: 0, s: 0.7 + str * 0.8, rot: Math.random() * 6 };
            FX.burst(mx, my, { n: Math.round(8 + str * 18), color: ['#ffffff', '#ffe08a', a.p.color, b.p.color], speed: [140, 380 + 300 * str], size: 7, shape: 'star', life: [0.25, 0.55] });
            FX.ring(mx, my, { color: '#fff4d6', r1: 70 + 110 * str, w: 7 });
            FX.shake(5 + str * 10);
            if (str > 0.55) this.cheer = Math.max(this.cheer, 0.8);
          } else {
            A.play('bump', { p: 1.2 - str * 0.4, pan, gap: 0.08 });
            FX.burst(mx, my + 30, { n: 4, color: ['#f4ecdc'], speed: [40, 120], size: 5, life: [0.2, 0.35] });
          }
          I.rumble(a.p.device, 0.2 + str * 0.7, 90 + str * 80);
          I.rumble(b.p.device, 0.2 + str * 0.7, 90 + str * 80);
        }
      }
    }
    eliminate(o, live) {
      o.alive = false;
      o.dashT = 0;
      o.trail.length = 0;
      const a = Math.atan2(o.y - CY, o.x - CX);
      const land = Math.min(this.radius + 150, PLAT + 40);
      o.out = { t: 0, sx: o.x, sy: o.y, tx: CX + Math.cos(a) * land, ty: CY + Math.sin(a) * land, dir: Math.cos(a) >= 0 ? 1 : -1, sat: false };
      o.ty = o.out.ty;
      if (o.lastHit != null && this.t - o.lastHitT < 3 && live) {
        this.kos[o.lastHit]++;
        const who = this.ctx.players.find((p) => p.slot === o.lastHit);
        FX.float(who.name + ' dışarı itti', o.x, sy(o.y) - 160, { color: who.color, size: 32 });
      }
      A.play('fall', { pan: this.pan(o) });
      A.play('cheer', { v: 0.8 });
      this.cheer = 1.6;
      FX.shake(9);
      I.rumble(o.p.device, 1, 350);
    }
    updateOut(o, dt, live) {
      const s = o.out;
      if (!s) return;
      s.t += dt;
      const k = U.clamp(s.t / 0.7, 0, 1);
      o.x = U.lerp(s.sx, s.tx, U.ease.outQuad(k));
      o.y = U.lerp(s.sy, s.ty, U.ease.outQuad(k));
      if (k >= 1 && !s.sat) {
        s.sat = true;
        A.play('thump', { pan: this.pan(o), p: 1.2 });
        FX.burst(o.x, sy(o.y), { n: 14, color: ['#e6c89a', '#c9a06a'], speed: [60, 220], size: 8, life: [0.3, 0.6] });
      }
      o.saltCD = Math.max(0, o.saltCD - dt);
      // elenen oyuncu kenardan tuz atar: küçük bir itiş
      if (s.sat && live && o.saltCD <= 0 && o.p.in.pressed('a')) {
        o.saltCD = 3.5;
        const a = Math.atan2(CY - o.y, CX - o.x);
        const d = U.clamp(U.dist(o.x, o.y, CX, CY) - 140, 120, 420);
        this.salt.push({ x0: o.x, y0: o.y, x1: o.x + Math.cos(a) * d, y1: o.y + Math.sin(a) * d, t: 0, by: o.p });
        A.play('swish', { pan: this.pan(o) });
      }
    }
    updateSalt(dt) {
      for (const sl of this.salt) {
        sl.t += dt;
        if (sl.t >= 0.45 && !sl.done) {
          sl.done = true;
          A.play('pop', { p: 1.4, pan: (sl.x1 - CX) / 700 });
          FX.burst(sl.x1, sy(sl.y1) - 10, { n: 22, color: ['#ffffff', '#eef2f7'], speed: [60, 240], size: 5, life: [0.3, 0.7], g: 300 });
          for (const o of this.ps) {
            if (!o.alive) continue;
            const d = U.dist(o.x, o.y, sl.x1, sl.y1);
            if (d < 150 && d > 1) { const f = 300 * (1 - d / 150); o.vx += ((o.x - sl.x1) / d) * f; o.vy += ((o.y - sl.y1) / d) * f; o.hurtT = Math.max(o.hurtT, 0.2); }
          }
        }
      }
      if (this.salt.length && this.salt.every((s) => s.done && s.t > 0.6)) this.salt = [];
    }

    // ---------- çizim ----------
    drawPlayer(g, o) {
      const x = o.x, y = sy(o.y);
      const sc = o.r / BODY;
      const size = 138 * sc;
      if (o.alive) {
        for (let i = 0; i < o.trail.length; i++) {
          const tp = o.trail[i];
          C.draw(g, tp.x, sy(tp.y), size, o.p.look, { dir: C.opts(o.anim).dir, outfit: 'sumo', alpha: 0.12 + (i / o.trail.length) * 0.18, noShadow: true, t: this.gt, noBlink: true });
        }
        if (o.brace) {
          g.save();
          g.globalAlpha = 0.5 + 0.2 * Math.sin(this.gt * 12);
          g.lineWidth = 4; g.strokeStyle = '#f4ecdc';
          g.beginPath(); g.ellipse(x, y + 2, o.r * 1.15, o.r * 1.15 * YS, 0, 0, Math.PI * 2); g.stroke();
          g.restore();
        }
        if (o.dashCD > 0) {
          const f = 1 - o.dashCD / (o.fast > 0 ? 0.55 : 1.05);
          g.save();
          g.lineWidth = 5; g.strokeStyle = 'rgba(244,236,220,0.5)';
          g.beginPath(); g.ellipse(x, y + 2, o.r * 0.95, o.r * 0.95 * YS, 0, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); g.stroke();
          g.restore();
        }
      }
      const wob = o.alive ? Math.sin(this.gt * 22) * o.edge * 0.14 : 0;
      let expr;
      if (!o.alive) expr = o.out && o.out.sat ? 'sad' : 'dizzy';
      else if (o.hurtT > 0) expr = 'hurt';
      else if (o.edge > 0.5) expr = 'surprise';
      else if (o.brace) expr = 'focus';
      else if (o.dashT > 0) expr = 'angry';
      const opts = C.opts(o.anim, { outfit: 'sumo', expr, seed: o.p.slot * 1.7, squash: o.squash, lean: wob });
      if (o.dashT > 0) opts.run = 1;
      if (!o.alive && o.out) {
        const k = U.clamp(o.out.t / 0.7, 0, 1);
        const hop = Math.sin(k * Math.PI) * 120;
        opts.ko = o.out.sat ? 1 : k * 0.9;
        opts.koDir = o.out.dir;
        opts.moving = 0;
        if (o.out.sat) { opts.ko = 0; opts.squash = 0.86; opts.dir = 'down'; opts.wave = o.saltCD > 3.1; }
        C.draw(g, x, y - hop, size, o.p.look, opts);
        if (o.out.sat && o.saltCD <= 0 && this.rounds.phase === 'play') FX.text(g, 'Tuz At', x, y + 26, 18, 'rgba(244,236,220,0.75)', { body: true, weight: 700, shadow: false });
      } else {
        C.draw(g, x, y, size, o.p.look, opts);
      }
      if (o.alive) {
        const ty = y - size * 0.98;
        g.font = FX.font(19, 800, true);
        const nw = g.measureText(o.p.name).width + 20;
        FX.rr(g, x - nw / 2, ty - 13, nw, 26, 13); g.fillStyle = o.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = o.p.teamColor || INK; g.stroke();
        FX.text(g, o.p.name, x, ty, 19, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
      }
    }
    drawRing(g) {
      const r = this.radius, t = this.gt;
      const danger = r < R0 && this.t > 6 && r > RMIN;
      // halkanın dışında kalan toprak kararır
      if (r < R0 - 2) {
        g.save();
        g.beginPath();
        g.ellipse(CX, CY, R0 + 26, (R0 + 26) * YS, 0, 0, Math.PI * 2);
        g.ellipse(CX, CY, r, r * YS, 0, 0, Math.PI * 2, true);
        g.fillStyle = 'rgba(90,50,25,0.28)';
        g.fill('evenodd');
        g.restore();
      }
      // saman halat: kalın gövde + örgü çizgileri
      g.save();
      g.lineCap = 'round';
      g.lineWidth = 26; g.strokeStyle = INK;
      g.beginPath(); g.ellipse(CX, CY + 4, r + 13, (r + 13) * YS, 0, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 20; g.strokeStyle = danger ? U.mix('#e3c27a', '#ff8a5c', 0.5 + 0.5 * Math.sin(t * 7)) : '#e3c27a';
      g.beginPath(); g.ellipse(CX, CY, r + 13, (r + 13) * YS, 0, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 3; g.strokeStyle = 'rgba(140,100,40,0.55)';
      g.setLineDash([6, 14]);
      g.lineDashOffset = -t * (danger ? 30 : 0);
      g.beginPath(); g.ellipse(CX, CY, r + 13, (r + 13) * YS, 0, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.restore();
    }
    draw(g) {
      const t = this.gt;
      g.drawImage(bgCache, 0, 0);
      // kalabalık: iki katman sırayla zıplar
      const ch = this.cheer > 0 ? Math.min(1, this.cheer) : 0;
      for (let i = 0; i < 2; i++) {
        const b = ch > 0 ? -Math.abs(Math.sin(t * 9 + i * 1.6)) * 14 * ch : Math.sin(t * 1.3 + i) * 1.5;
        g.drawImage(crowdCache[i], 0, b - 66);
      }
      const shade = g.createLinearGradient(0, 0, 0, 130);
      shade.addColorStop(0, 'rgba(20,14,26,0.82)'); shade.addColorStop(1, 'rgba(20,14,26,0)');
      g.fillStyle = shade; g.fillRect(0, 0, W, 130);
      g.fillStyle = '#3a2a22'; g.fillRect(0, 190, W, 16);
      g.fillStyle = INK; g.fillRect(0, 204, W, 4);
      this.drawRing(g);
      for (const it of this.items) {
        const b = Math.sin(it.t * 4) * 6;
        const x = it.x, y = sy(it.y);
        g.fillStyle = 'rgba(40,20,10,0.25)';
        g.beginPath(); g.ellipse(x, y + 6, 24, 9, 0, 0, Math.PI * 2); g.fill();
        FG.Art.draw(g, it.kind, x, y - 28 + b, 58);
      }
      // tuz taneleri
      for (const sl of this.salt) {
        if (sl.done) continue;
        const k = sl.t / 0.45;
        const x = U.lerp(sl.x0, sl.x1, k), y = sy(U.lerp(sl.y0, sl.y1, k)) - Math.sin(k * Math.PI) * 140 - 40;
        g.fillStyle = '#ffffff';
        for (let i = 0; i < 7; i++) g.fillRect(x + Math.sin(i * 2.3) * 10, y + Math.cos(i * 1.7) * 8, 4, 4);
      }
      const list = this.ps.slice().sort((a, b) => a.y - b.y);
      for (const o of list) this.drawPlayer(g, o);
      if (this.impact) {
        const im = this.impact;
        g.save();
        g.globalAlpha = 1 - im.t / 0.22;
        FG.Art.draw(g, 'burst', im.x, im.y, 90 * im.s * (0.7 + im.t * 2), { rot: im.rot });
        g.restore();
      }
      FX.draw(g);
      FX.cards(g, this.ps.map((o) => ({
        p: o.p,
        value: this.rounds.wins[this.rounds.keyOf(o.p)],
        icon: 'trophy',
        sub: (o.alive ? (o.big > 0 ? 'Dev Mod' : o.fast > 0 ? 'Hızlı Hamle' : 'Halkada') : 'Elendi, tuz atabilir') + ' · ' + this.kos[o.p.slot] + ' itiş',
        dead: !o.alive,
      })), { w: 350 });
      if (this.ctx.mode === 'team') {
        FX.text(g, this.ctx.teams.map((tm) => tm.name + ' ' + this.rounds.wins[tm.id]).join('   ·   '), W / 2, H - 36, 32, '#f4ecdc', { stroke: INK, sw: 6, shadow: false });
      }
      this.rounds.draw(g);
    }
  }

  FG.Games.add({
    id: 'sumo',
    name: 'Sumo Arenası',
    icon: '',
    color: '#d98a3d',
    color2: '#5a2c14',
    tag: 'Kapışma',
    desc: 'Halatın dışına basan elenir. Halka her saniye biraz daralır. Elenen oyuncu kenara oturur ve tuz atarak oyuna karışmaya devam eder.',
    rules: [
      'Aksiyon ile ileri atıl. Atılırken çarptığın rakip çok daha uzağa savrulur.',
      'Geri tuşunu basılı tutunca çömelir ve ağırlaşırsın. İtilmen zorlaşır ama yavaşlarsın.',
      'Mantar seni büyütür ve ağırlaştırır. Şimşek atılma bekleme süresini kısaltır.',
      'Elenen oyuncu kenardan Aksiyon ile tuz atar. Tuzun düştüğü yerdeki herkes hafifçe itilir.',
    ],
    lengths: { short: '2 tur alan kazanır', normal: '3 tur alan kazanır', long: '5 tur alan kazanır' },
    controls: [['move', 'Yürü'], ['a', 'Atıl · Elenince: Tuz At'], ['b', 'Basılı Tut: Çömel, Ağırlaş']],
    modes: { ffa: 'Halkada son kalan turu alır', team: 'Takımdan biri halkada kalırsa tur takımın' },
    minPlayers: 2,
    music: 'action',
    create: (ctx) => new Sumo(ctx),
  });
})();
