/* Lav Kulesi: yükselen lavdan kaçarak kuleye tırmanma */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const INK = '#1b1e2e';
  const W = 1920, H = 1080, L = 470, R = 1450, PW = 46, PH = 60;
  const GRAV = 2700, JUMP = 1080, DJUMP = 930, SPRING = 1750, RUN = 520;

  class Lava {
    constructor(ctx) {
      this.ctx = ctx;
      this.coins = {};
      this.best = {};
      ctx.players.forEach((p) => { this.coins[p.slot] = 0; this.best[p.slot] = 0; });
      this.rounds = new FG.Rounds(ctx, { short: 2, normal: 3, long: 5 }[ctx.len] || 3, () => this.reset());
      this.gt = 0;
      this.embers = [];
      for (let i = 0; i < 70; i++) this.embers.push({ x: U.rand(0, W), y: U.rand(0, H), s: U.rand(2, 5), v: U.rand(25, 80), k: U.rand(0, 6.28) });
      this.bg = this.makeBg();
      this.reset();
    }
    makeBg() {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#12081f');
      grd.addColorStop(0.6, '#2a0f24');
      grd.addColorStop(1, '#5a1a14');
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
      const rnd = U.rng(7);
      for (let i = 0; i < 120; i++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.2 + rnd() * 0.5) + ')';
        g.fillRect(rnd() * W, rnd() * H * 0.5, 2, 2);
      }
      // uzak volkan silüetleri
      for (const [cx, w, h, col] of [[200, 520, 360, '#1d0c1c'], [1720, 560, 420, '#1d0c1c'], [330, 360, 220, '#260f20'], [1600, 380, 260, '#260f20']]) {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(cx - w / 2, H);
        g.lineTo(cx - w * 0.08, H - h);
        g.lineTo(cx + w * 0.08, H - h);
        g.lineTo(cx + w / 2, H);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(255,110,40,0.35)';
        g.beginPath();
        g.ellipse(cx, H - h, w * 0.08, 10, 0, 0, 6.28);
        g.fill();
      }
      return c;
    }
    reset() {
      this.t = 0;
      this.camY = -(H - 150);
      this.lavaY = 320;
      this.plats = [];
      this.coinList = [];
      this.rnd = U.rng((Math.random() * 1e9) | 0);
      this.plats.push({ x: L, w: R - L, y: 0, type: 'floor', base: L, amp: 0, sp: 0, ph: 0, crumble: -1, gone: false, fall: 0, dx: 0, sprT: 0 });
      this.genY = 0;
      this.lastX = (L + R) / 2;
      this.endWait = -1;
      this.gen();
      const n = this.ctx.players.length;
      this.ps = this.ctx.players.map((p, i) => ({
        p, x: L + ((R - L) * (i + 1)) / (n + 1), y: 0, vx: 0, vy: 0, ground: this.plats[0], coyote: 0, buf: 0, jumps: 1,
        alive: true, face: i < n / 2 ? 1 : -1, punchCD: 0, punchT: 0, stun: 0, drop: 0, sq: 0, deadT: 0, top: 0, walk: 0, spring: false, stompCD: 0,
      }));
    }
    gen() {
      const rnd = this.rnd;
      while (this.genY > this.camY - 420) {
        const d = U.clamp(-this.genY / 9000, 0, 1);
        this.genY -= 122 + rnd() * 28 + d * 12;
        const y = this.genY;
        const w = U.lerp(270, 170, d) + rnd() * 50;
        const cx = U.clamp(this.lastX + (rnd() * 2 - 1) * 380, L + w / 2 + 10, R - w / 2 - 10);
        this.addPlat(cx, w, y, d);
        this.lastX = cx;
        if (rnd() < 0.6 - d * 0.25) {
          const w2 = U.lerp(230, 150, d) + rnd() * 40;
          let cx2 = L + w2 / 2 + 10 + rnd() * (R - L - w2 - 20);
          const minGap = (w + w2) / 2 + 60;
          if (Math.abs(cx2 - cx) < minGap) {
            cx2 = cx < (L + R) / 2 ? cx + minGap + 20 + rnd() * 120 : cx - minGap - 20 - rnd() * 120;
          }
          if (cx2 - w2 / 2 > L + 5 && cx2 + w2 / 2 < R - 5) this.addPlat(cx2, w2, y + (rnd() * 30 - 15), d);
        }
      }
    }
    addPlat(cx, w, y, d) {
      const rnd = this.rnd;
      const r = rnd();
      let type = 'n';
      if (-y > 650) {
        if (r < 0.13 + d * 0.15) type = 'm';
        else if (r < 0.23 + d * 0.3) type = 'c';
        else if (r < 0.3 + d * 0.32) type = 's';
      }
      const pl = { x: cx - w / 2, w, y, type, base: cx - w / 2, amp: 0, sp: 0, ph: rnd() * 6.28, crumble: -1, gone: false, fall: 0, dx: 0, sprT: 0 };
      if (type === 'm') {
        pl.amp = 140 + rnd() * 70;
        const c0 = U.clamp(cx, L + w / 2 + pl.amp + 6, R - w / 2 - pl.amp - 6);
        pl.base = c0 - w / 2;
        pl.sp = 0.8 + rnd() * 0.7;
        pl.x = pl.base + Math.sin(pl.ph) * pl.amp;
      }
      this.plats.push(pl);
      if (type !== 'c' && type !== 's' && rnd() < 0.32) {
        this.coinList.push({ pl, off: w / 2 + (rnd() - 0.5) * w * 0.5, y: y - 48, got: false, x: 0, spin: rnd() * 6 });
      }
    }
    idle(dt) {
      this.gt += dt;
      this.updEmbers(dt);
    }
    updEmbers(dt) {
      for (const e of this.embers) {
        e.y -= e.v * dt;
        e.x += Math.sin(this.gt * 1.3 + e.k) * 20 * dt;
        if (e.y < -10) { e.y = H + 10; e.x = U.rand(0, W); }
      }
    }
    alive() { return this.ps.filter((o) => o.alive); }

    update(dt) {
      this.gt += dt;
      this.updEmbers(dt);
      const live = this.rounds.update(dt);
      if (this.rounds.frozen) return;
      this.t += dt;
      const t = this.t;
      // kamera ve lav
      if (live) {
        const auto = t > 3 ? Math.min(140, 22 + (t - 3) * 1.5) : 0;
        this.camY -= auto * dt;
        let top = Infinity;
        for (const o of this.ps) if (o.alive) top = Math.min(top, o.y);
        if (top < this.camY + H * 0.34) this.camY = Math.max(U.damp(this.camY, top - H * 0.34, 3, dt), this.camY - 230 * dt);
        const ls = t > 2.5 ? Math.min(165, 30 + (t - 2.5) * 1.6) : 0;
        this.lavaY = Math.min(this.lavaY - ls * dt, this.camY + H - 60);
      }
      this.gen();
      // platformlar
      for (const pl of this.plats) {
        const ox = pl.x;
        if (pl.type === 'm') pl.x = pl.base + Math.sin(t * pl.sp + pl.ph) * pl.amp;
        pl.dx = pl.x - ox;
        if (pl.sprT > 0) pl.sprT -= dt;
        if (pl.crumble >= 0 && !pl.gone) {
          pl.crumble += dt;
          if (pl.crumble > 0.6) {
            pl.gone = true;
            A.play('break', { pan: ((pl.x + pl.w / 2) / W) * 2 - 1 });
            FX.burst(pl.x + pl.w / 2, pl.y - this.camY + 10, { n: 16, color: ['#c9a26b', '#8a6a3f', '#5a4428'], speed: [60, 220], g: 900, shape: 's', size: 9, life: [0.6, 1.1], jitter: pl.w / 3 });
          }
        }
        if (pl.gone) pl.fall += dt;
      }
      this.plats = this.plats.filter((pl) => pl.y < this.lavaY + 260 && !(pl.gone && pl.fall > 1.5));
      this.coinList = this.coinList.filter((c) => !c.got && c.y < this.lavaY + 100);
      for (const c of this.coinList) {
        if (!c.pl.gone) c.x = c.pl.x + c.off;
        c.spin += dt * 4;
      }
      // oyuncular
      for (const o of this.ps) {
        if (!o.alive) { o.deadT += dt; continue; }
        this.updPlayer(o, dt);
      }
      // oyuncu etkileşimleri
      const al = this.alive();
      for (const a of al) {
        if (a.stompCD > 0) a.stompCD -= dt;
        for (const b of al) {
          if (a === b) continue;
          // kafaya zıplama
          if (a.vy > 150 && a.stompCD <= 0 && Math.abs(a.x - b.x) < PW * 0.85 && a.y > b.y - PH - 6 && a.y < b.y - PH + 24) {
            a.vy = -820;
            a.jumps = 1;
            a.stompCD = 0.25;
            a.spring = false;
            const mate = this.ctx.mode === 'team' && a.p.team === b.p.team;
            A.play('bump', { p: 1.3, pan: (a.x / W) * 2 - 1 });
            FX.burst(b.x, b.y - PH - this.camY, { n: 10, color: ['#fff', a.p.color], speed: [80, 220], size: 5 });
            if (!mate) {
              b.stun = 0.55;
              b.sq = 0.6;
              if (b.ground && b.ground.type !== 'floor') {
                b.ground = null;
                b.drop = 0.25;
                b.vy = 380;
              }
              I.rumble(b.p.device, 0.5, 160);
            }
          }
        }
        // yan yana itişme
        for (const b of al) {
          if (a === b || a.p.slot > b.p.slot) continue;
          const dx = b.x - a.x;
          if (Math.abs(dx) < PW * 0.8 && Math.abs(a.y - b.y) < PH * 0.6) {
            const push = (PW * 0.8 - Math.abs(dx)) * 0.5 * (dx >= 0 ? 1 : -1);
            a.x = U.clamp(a.x - push, L + PW / 2, R - PW / 2);
            b.x = U.clamp(b.x + push, L + PW / 2, R - PW / 2);
          }
        }
      }
      // ölüm
      for (const o of al) {
        if (o.y - 8 > this.lavaY || o.y > this.camY + H + 200) {
          o.alive = false;
          o.deadT = 0;
          A.play('sizzle', { pan: (o.x / W) * 2 - 1 });
          A.play('die', { p: 0.9 });
          FX.burst(o.x, this.lavaY - this.camY, { n: 40, color: ['#ffd166', '#ff7b00', '#ff3d00', '#fff'], speed: [150, 520], angle: -Math.PI / 2, spread: 1.4, g: 900, size: 8, add: true, life: [0.6, 1.2] });
          FX.burst(o.x, this.lavaY - this.camY, { n: 10, color: 'rgba(80,80,80,0.6)', speed: [40, 120], angle: -Math.PI / 2, spread: 1, size: 18, size2: 40, life: [0.8, 1.4], drag: 1 });
          FX.float(o.p.name + ' yandı', o.x, this.lavaY - this.camY - 60, { color: o.p.color, size: 34 });
          FX.shake(10);
          I.rumble(o.p.device, 1, 400);
        }
      }
      // tur sonu
      if (live) {
        const res = this.rounds.check(this.alive().map((o) => o.p));
        if (res.done) {
          if (this.endWait < 0) this.endWait = 0.6;
          this.endWait -= dt;
          if (this.endWait <= 0) {
            const r2 = this.rounds.check(this.alive().map((o) => o.p));
            const extra = {};
            this.ctx.players.forEach((p) => (extra[p.slot] = { score: Math.round(this.best[p.slot]) + this.coins[p.slot] * 5, text: Math.round(this.best[p.slot]) + ' m · ' + this.coins[p.slot] + ' altın' }));
            this.rounds.finish(r2.winner, extra);
          }
        } else this.endWait = -1;
      }
    }

    updPlayer(o, dt) {
      const c = o.p.in;
      const kb = c.type === 'kb';
      let mx = U.clamp(c.x, -1, 1);
      if (o.stun > 0) { o.stun -= dt; mx *= 0.25; }
      if (o.punchCD > 0) o.punchCD -= dt;
      if (o.punchT > 0) o.punchT -= dt;
      if (o.drop > 0) o.drop -= dt;
      o.sq = U.damp(o.sq, 0, 12, dt);
      const onG = !!o.ground;
      if (Math.abs(mx) > 0.15) {
        o.vx = U.approach(o.vx, mx * RUN, (onG ? 4200 : 2500) * dt);
        o.face = mx > 0 ? 1 : -1;
      } else o.vx = U.approach(o.vx, 0, (onG ? 3800 : 900) * dt);
      if (onG && Math.abs(o.vx) > 40) o.walk += dt * Math.abs(o.vx) / 40;
      // zıplama
      const jp = c.pressed('a') || (kb && c.pressed('up'));
      const jd = c.down('a') || (kb && c.down('up'));
      if (jp) o.buf = 0.13; else o.buf -= dt;
      if (onG) { o.coyote = 0.1; o.jumps = 1; } else o.coyote -= dt;
      if (onG && o.ground.type !== 'floor' && c.pressed('down')) {
        o.ground = null;
        o.drop = 0.22;
        o.vy = 80;
        o.coyote = 0;
      } else if (o.buf > 0) {
        if (o.coyote > 0) {
          o.vy = -JUMP;
          o.ground = null;
          o.coyote = 0;
          o.buf = 0;
          o.sq = -0.3;
          A.play('jump', { pan: (o.x / W) * 2 - 1, p: 0.95 + o.p.slot * 0.05 });
          FX.burst(o.x, o.y - this.camY, { n: 6, color: 'rgba(220,200,180,0.7)', speed: [40, 120], angle: -Math.PI / 2, spread: 2.6, size: 6, life: [0.25, 0.45] });
        } else if (o.jumps > 0) {
          o.jumps--;
          o.vy = -DJUMP;
          o.buf = 0;
          o.sq = -0.25;
          o.spring = false;
          A.play('djump', { pan: (o.x / W) * 2 - 1 });
          FX.ring(o.x, o.y - this.camY, { color: U.rgba(o.p.color, 0.8), r0: 8, r1: 46, life: 0.3, w: 5 });
        }
      }
      // B: yumruk
      if (c.pressed('b') && o.punchCD <= 0 && o.stun <= 0) {
        o.punchCD = 0.55;
        o.punchT = 0.18;
        A.play('whoosh', { pan: (o.x / W) * 2 - 1 });
        for (const b of this.ps) {
          if (b === o || !b.alive) continue;
          if (this.ctx.mode === 'team' && b.p.team === o.p.team) continue;
          const dx = b.x - o.x;
          if (Math.abs(dx) < 100 && (Math.sign(dx) === o.face || Math.abs(dx) < 18) && Math.abs(b.y - o.y) < 64) {
            b.vx = o.face * 860;
            b.vy = Math.min(b.vy, -420);
            b.ground = null;
            b.stun = 0.4;
            b.spring = false;
            A.play('hit', { pan: (b.x / W) * 2 - 1 });
            FX.burst(b.x - o.face * 20, b.y - PH / 2 - this.camY, { n: 14, color: ['#fff', '#ffd166', b.p.color], speed: [100, 320], size: 6 });
            FX.shake(5);
            I.rumble(b.p.device, 0.7, 180);
            I.rumble(o.p.device, 0.3, 80);
          }
        }
      }
      // platformla birlikte taşın
      if (o.ground) {
        o.x += o.ground.dx;
        o.y = o.ground.y;
        o.vy = 0;
        if (o.ground.type === 'c' && o.ground.crumble < 0) {
          o.ground.crumble = 0;
          A.play('slide', { p: 1.4, pan: (o.x / W) * 2 - 1 });
        }
      }
      // yatay hareket
      o.x += o.vx * dt;
      if (o.x < L + PW / 2) { o.x = L + PW / 2; o.vx = Math.max(0, o.vx); }
      if (o.x > R - PW / 2) { o.x = R - PW / 2; o.vx = Math.min(0, o.vx); }
      if (o.ground) {
        const pl = o.ground;
        if (pl.gone || o.x + PW / 2 - 8 <= pl.x || o.x - PW / 2 + 8 >= pl.x + pl.w) {
          o.ground = null;
          o.vy = 0;
        }
      }
      // dikey hareket ve iniş
      if (!o.ground) {
        const prevY = o.y;
        if (o.spring && o.vy >= 0) o.spring = false;
        const cut = o.vy < -300 && !jd && !o.spring;
        o.vy = Math.min(o.vy + GRAV * dt * (cut ? 2.3 : 1), 1500);
        o.y += o.vy * dt;
        if (o.vy >= 0 && o.drop <= 0) {
          let best = null;
          for (const pl of this.plats) {
            if (pl.gone) continue;
            if (prevY <= pl.y + 1 && o.y >= pl.y && o.x + PW / 2 - 8 > pl.x && o.x - PW / 2 + 8 < pl.x + pl.w) {
              if (!best || pl.y < best.y) best = pl;
            }
          }
          if (best) this.land(o, best);
        }
      }
      o.top = Math.max(o.top, -o.y / 50);
      if (o.top > this.best[o.p.slot]) this.best[o.p.slot] = o.top;
      // altın
      for (const cn of this.coinList) {
        if (cn.got) continue;
        if (Math.abs(o.x - cn.x) < 40 && Math.abs(o.y - PH / 2 - cn.y) < 52) {
          cn.got = true;
          this.coins[o.p.slot]++;
          A.play('coin', { pan: (o.x / W) * 2 - 1 });
          FX.burst(cn.x, cn.y - this.camY, { n: 10, color: ['#ffd166', '#fff3b0'], speed: [60, 200], size: 5, add: true });
          FX.float('+1', cn.x, cn.y - this.camY - 20, { color: '#ffd166', size: 30 });
        }
      }
    }
    land(o, pl) {
      const impact = o.vy;
      o.y = pl.y;
      o.vy = 0;
      o.ground = pl;
      o.jumps = 1;
      o.spring = false;
      o.sq = Math.min(0.5, impact / 2600);
      if (pl.type === 's' && Math.abs(o.x - (pl.x + pl.w / 2)) < 38) {
        o.ground = null;
        o.vy = -SPRING;
        o.spring = true;
        pl.sprT = 0.3;
        o.sq = -0.4;
        A.play('spring', { pan: (o.x / W) * 2 - 1 });
        FX.burst(o.x, o.y - this.camY, { n: 12, color: ['#ff6b6b', '#fff'], speed: [80, 240], angle: -Math.PI / 2, spread: 1.6, size: 5 });
        I.rumble(o.p.device, 0.4, 120);
        return;
      }
      if (impact > 500) {
        A.play('land', { pan: (o.x / W) * 2 - 1, p: 1 });
        FX.burst(o.x, o.y - this.camY, { n: 6, color: 'rgba(220,200,180,0.6)', speed: [40, 140], angle: -Math.PI / 2, spread: 2.8, size: 5, life: [0.2, 0.4] });
      }
    }

    // ---------- çizim ----------
    drawWalls(g) {
      g.fillStyle = '#2a1830';
      g.fillRect(L, 0, R - L, H);
      const bh = 64, bw = 128, par = 0.6;
      const cy = this.camY * par;
      const k0 = Math.floor(cy / bh);
      g.strokeStyle = 'rgba(0,0,0,0.28)';
      g.lineWidth = 3;
      g.beginPath();
      for (let k = k0; k <= k0 + Math.ceil(H / bh) + 1; k++) {
        const y = k * bh - cy;
        g.moveTo(L, y); g.lineTo(R, y);
        const off = (((k % 2) + 2) % 2) * (bw / 2);
        for (let x = L - bw + off; x < R; x += bw) {
          if (x > L) { g.moveTo(x, y); g.lineTo(x, y + bh); }
        }
      }
      g.stroke();
      // lav ışığı
      const ly = this.lavaY - this.camY;
      const glow = g.createLinearGradient(0, ly - 380, 0, ly);
      glow.addColorStop(0, 'rgba(255,90,20,0)');
      glow.addColorStop(1, 'rgba(255,90,20,0.35)');
      g.fillStyle = glow;
      g.fillRect(L, ly - 380, R - L, 380);
      // yan duvarlar
      for (const x0 of [L - 34, R]) {
        const grd = g.createLinearGradient(x0, 0, x0 + 34, 0);
        grd.addColorStop(0, '#1a0f1c');
        grd.addColorStop(0.5, '#3a2638');
        grd.addColorStop(1, '#1a0f1c');
        g.fillStyle = grd;
        g.fillRect(x0, 0, 34, H);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        const k1 = Math.floor(this.camY / 90);
        for (let k = k1; k <= k1 + 13; k++) g.fillRect(x0, k * 90 - this.camY, 34, 4);
      }
    }
    drawPlat(g, pl) {
      let x = pl.x, y = pl.y;
      if (pl.crumble >= 0 && !pl.gone) x += Math.sin(this.gt * 70) * 3;
      if (pl.gone) {
        y += pl.fall * pl.fall * 600;
        g.globalAlpha = Math.max(0, 1 - pl.fall / 1.5);
      }
      if (pl.type === 'floor') {
        g.fillStyle = '#3d2b2b';
        g.fillRect(L, y, R - L, 400);
        g.fillStyle = '#5c4033';
        g.fillRect(L, y, R - L, 18);
        g.fillStyle = 'rgba(255,255,255,0.08)';
        g.fillRect(L, y, R - L, 4);
        return;
      }
      const h = 26;
      const cols = { n: ['#7a5c48', '#4f3a2e'], m: ['#5b7fb8', '#34507d'], c: ['#d4ad72', '#9c7a48'], s: ['#7a5c48', '#4f3a2e'] }[pl.type];
      g.fillStyle = 'rgba(0,0,0,0.3)';
      FX.rr(g, x + 6, y + 8, pl.w, h, 10);
      g.fill();
      const grd = g.createLinearGradient(0, y, 0, y + h);
      grd.addColorStop(0, cols[0]);
      grd.addColorStop(1, cols[1]);
      FX.rr(g, x, y, pl.w, h, 10);
      g.fillStyle = grd;
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(x + 8, y + 3, pl.w - 16, 4);
      if (pl.type === 'n' || pl.type === 's') {
        g.fillStyle = 'rgba(255,120,40,0.35)';
        g.fillRect(x + pl.w * 0.3, y + 14, pl.w * 0.15, 2);
        g.fillRect(x + pl.w * 0.62, y + 10, pl.w * 0.1, 2);
      }
      if (pl.type === 'm') {
        g.fillStyle = 'rgba(255,255,255,0.6)';
        FX.text(g, '◀ ▶', x + pl.w / 2, y + h / 2 + 1, 16, 'rgba(255,255,255,0.75)', { shadow: false });
      }
      if (pl.type === 'c') {
        g.strokeStyle = 'rgba(60,40,20,0.7)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + pl.w * 0.3, y); g.lineTo(x + pl.w * 0.36, y + 12); g.lineTo(x + pl.w * 0.32, y + h);
        g.moveTo(x + pl.w * 0.7, y); g.lineTo(x + pl.w * 0.64, y + 14); g.lineTo(x + pl.w * 0.7, y + h);
        g.stroke();
      }
      if (pl.type === 's') {
        const sx = x + pl.w / 2;
        const ext = pl.sprT > 0 ? 18 : 0;
        g.strokeStyle = '#ddd';
        g.lineWidth = 4;
        g.beginPath();
        for (let i = 0; i <= 4; i++) {
          const yy = y - 4 - (i * (10 + ext / 4));
          g.moveTo(sx - 14, yy); g.lineTo(sx + 14, yy - 4);
        }
        g.stroke();
        g.fillStyle = '#ff4d6d';
        FX.rr(g, sx - 26, y - 22 - ext, 52, 10, 4);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    drawLava(g) {
      const y0 = this.lavaY;
      const bottom = this.camY + H + 20;
      if (y0 > bottom) return;
      g.beginPath();
      g.moveTo(L - 34, bottom);
      for (let x = L - 34; x <= R + 34; x += 20) {
        const yy = y0 + Math.sin(x * 0.02 + this.gt * 3) * 8 + Math.sin(x * 0.047 - this.gt * 2.2) * 5;
        g.lineTo(x, yy);
      }
      g.lineTo(R + 34, bottom);
      g.closePath();
      const grd = g.createLinearGradient(0, y0 - 10, 0, y0 + 220);
      grd.addColorStop(0, '#ffd166');
      grd.addColorStop(0.08, '#ff7b00');
      grd.addColorStop(0.5, '#d62828');
      grd.addColorStop(1, '#6a040f');
      g.fillStyle = grd;
      g.fill();
      // kabarcıklar
      for (let i = 0; i < 9; i++) {
        const ph = (this.gt * 0.7 + i * 0.37) % 1;
        const bx = L + ((i * 0.618 * 997) % (R - L));
        const by = y0 + 30 + (1 - ph) * 60;
        g.fillStyle = 'rgba(255,220,120,' + (0.6 * (1 - ph)) + ')';
        g.beginPath();
        g.arc(bx, by, 6 + ph * 10, 0, 6.28);
        g.fill();
      }
    }
    drawPlayer(g, o) {
      let a = 1;
      if (!o.alive) {
        a = Math.max(0, 1 - o.deadT * 1.5);
        if (a <= 0) return;
      }
      const onG = !!o.ground;
      const mv = onG ? U.clamp(Math.abs(o.vx) / RUN, 0, 1) : 0;
      const expr = !o.alive ? 'hurt' : o.stun > 0 ? 'dizzy' : o.punchT > 0 ? 'angry' : !onG && o.vy > 500 ? 'surprise' : !onG ? 'happy' : 'idle';
      C.draw(g, o.x, o.y, 78, o.p.look, {
        dir: o.face > 0 ? 'right' : 'left', t: this.gt, seed: o.p.slot * 1.7,
        walk: o.walk * 1.2, moving: mv, run: mv > 0.8 ? 1 : 0,
        air: !onG, punch: o.punchT > 0 ? Math.sin((1 - o.punchT / 0.18) * Math.PI) + 0.4 : 0,
        squash: 1 - o.sq * 0.6, expr, alpha: a, noShadow: !onG,
      });
      if (o.stun > 0) {
        for (let i = 0; i < 3; i++) {
          const an = this.gt * 6 + (i * 6.28) / 3;
          FG.Art.draw(g, 'star', o.x + Math.cos(an) * 24, o.y - 76 + Math.sin(an) * 6, 16);
        }
      }
      if (o.alive) {
        const ty = o.y - 92;
        g.font = FX.font(17, 800, true);
        const nw = g.measureText(o.p.name).width + 18;
        FX.rr(g, o.x - nw / 2, ty - 12, nw, 24, 12); g.fillStyle = o.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = o.p.teamColor || INK; g.stroke();
        FX.text(g, o.p.name, o.x, ty, 17, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
      }
    }

    draw(g) {
      g.drawImage(this.bg, 0, 0);
      for (const e of this.embers) {
        g.fillStyle = 'rgba(255,' + (120 + Math.floor(e.s * 20)) + ',40,' + (0.35 + 0.3 * Math.sin(this.gt * 3 + e.k)) + ')';
        g.fillRect(e.x, e.y, e.s, e.s);
      }
      this.drawWalls(g);
      g.save();
      g.beginPath();
      g.rect(L - 34, 0, R - L + 68, H);
      g.clip();
      g.translate(0, -Math.round(this.camY));
      // yükseklik işaretleri
      const m0 = Math.floor(-this.camY / 500) * 500;
      for (let m = m0 + 500; m > -(this.camY + H) - 500; m -= 500) {
        const y = -m;
        if (y < this.camY - 20 || y > this.camY + H + 20 || m <= 0) continue;
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(L, y, 30, 3);
        FX.text(g, m / 50 + ' m', L + 38, y, 20, 'rgba(255,255,255,0.35)', { align: 'left', shadow: false });
      }
      for (const pl of this.plats) {
        if (pl.y < this.camY - 60 || pl.y > this.camY + H + 60) continue;
        this.drawPlat(g, pl);
      }
      for (const cn of this.coinList) {
        if (cn.y < this.camY - 40 || cn.y > this.camY + H + 40) continue;
        FX.coin(g, cn.x, cn.y + Math.sin(this.gt * 3 + cn.spin) * 4, 16, cn.spin);
      }
      for (const o of this.ps) this.drawPlayer(g, o);
      this.drawLava(g);
      g.restore();
      // ekranın üstüne çıkan oyuncular için işaretçi
      for (const o of this.ps) {
        if (!o.alive || o.y - PH > this.camY + 10) continue;
        const bounce = Math.sin(this.gt * 8) * 4;
        g.fillStyle = o.p.color;
        g.beginPath();
        g.moveTo(o.x, 8 + bounce);
        g.lineTo(o.x - 18, 34 + bounce);
        g.lineTo(o.x + 18, 34 + bounce);
        g.closePath();
        g.fill();
        g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        C.drawPortrait(g, o.p.look, o.x, 62 + bounce, 24, { bg: false });
      }
      FX.draw(g);
      // sol panel
      FX.text(g, 'Lav Kulesi', L / 2 - 10, 70, 46, '#ffc83d', { stroke: INK, sw: 8, shadow: false });
      FX.cards(g, this.ps.map((o) => ({
        p: o.p,
        value: this.rounds.wins[this.rounds.keyOf(o.p)],
        icon: 'trophy',
        sub: (o.alive ? Math.round(o.top) + ' m' : 'Yandı') + ' · ' + this.coins[o.p.slot] + ' altın',
        dead: !o.alive,
      })), { x: 24, y: 140, w: L - 60, h: 96, gap: 20, vertical: true });
      // sağ panel
      const rx = R + 34 + (W - R - 34) / 2;
      FX.text(g, 'Tur ' + this.rounds.round, rx, 70, 46, '#f4ecdc', { stroke: INK, sw: 8, shadow: false });
      FX.text(g, this.rounds.need + ' tur alan kazanır', rx, 118, 22, 'rgba(255,255,255,0.7)', { weight: 700 });
      let yy = 190;
      for (const k of this.rounds.keys) {
        FX.text(g, FX.fit(g, this.rounds.nameOf(k), 28, 360), rx, yy, 28, this.rounds.colorOf(k), { stroke: 'rgba(0,0,0,0.6)', sw: 5 });
        this.rounds.pips(g, k, rx - (this.rounds.need - 1) * 17, yy + 36, 14);
        yy += 100;
      }
      const lavaDist = Math.max(0, Math.round((this.lavaY - Math.min(...this.ps.filter((o) => o.alive).map((o) => o.y).concat([this.lavaY]))) / 50));
      FG.Art.draw(g, 'flame', rx - 112, H - 152, 30);
      FX.text(g, 'Lav hızlanıyor', rx + 14, H - 150, 26, '#ff9f1c', { weight: 800 });
      FX.text(g, 'Lider lavdan ' + lavaDist + ' m yukarıda', rx, H - 110, 22, 'rgba(255,255,255,0.75)', { weight: 700 });
      this.rounds.draw(g);
    }
  }

  FG.Games.add({
    id: 'lava',
    name: 'Lav Kulesi',
    icon: '',
    color: '#ff6b35',
    color2: '#6a040f',
    tag: 'Platform',
    desc: 'Lav aşağıdan yükseliyor. Platformdan platforma zıplayarak tırman, rakibin kafasına basıp onu aşağı düşür. Lava en son değen turu alır.',
    rules: [
      'Havadayken bir kez daha zıplayabilirsin. Yaylı platformlar seni yukarı fırlatır.',
      'Rakibin kafasına basarsan o aşağı düşer, sen yükselirsin.',
      'Yumruk rakibi yana iter ve kısa süre sersemletir.',
      'Lav zamanla hızlanır. Altınlar sonuç ekranında beraberliği bozar.',
    ],
    lengths: { short: '2 tur alan kazanır', normal: '3 tur alan kazanır', long: '5 tur alan kazanır' },
    controls: [['move', 'Koş · Aşağı: Platformdan İn'], ['a', 'Zıpla · Havada Tekrar'], ['b', 'Yumruk']],
    modes: { ffa: 'Turun son kalanı kazanır', team: 'Takımdan biri ayakta kalırsa tur takımın. Takım arkadaşının kafası trambolin olur' },
    minPlayers: 1,
    music: 'action',
    create: (ctx) => new Lava(ctx),
  });
})();
