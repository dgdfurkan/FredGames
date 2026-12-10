/* Işık Motoru: neon iz bırakan motorlar, son kalan kazanır */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const INK = '#1b1e2e';
  const W = 1920, H = 1080, CELL = 12, COLS = 150, ROWS = 78, OX = 60, OY = 122;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const DNAMES = ['up', 'right', 'down', 'left'];
  const STARTS = [[0.2, 0.22, 1], [0.8, 0.78, 3], [0.2, 0.78, 0], [0.8, 0.22, 2]];

  function glowSprite(color) {
    const c = document.createElement('canvas');
    const s = CELL * 5;
    c.width = c.height = s;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    rg.addColorStop(0, U.rgba(color, 0.55));
    rg.addColorStop(1, U.rgba(color, 0));
    g.fillStyle = rg;
    g.fillRect(0, 0, s, s);
    return c;
  }

  // motorun altındaki zemin ışığı: oval, karakterin etrafını sarmaz
  function floorGlow(color) {
    const c = document.createElement('canvas');
    c.width = 120; c.height = 60;
    const g = c.getContext('2d');
    g.translate(60, 30); g.scale(1, 0.5);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, 58);
    rg.addColorStop(0, U.rgba(color, 0.7));
    rg.addColorStop(1, U.rgba(color, 0));
    g.fillStyle = rg;
    g.fillRect(-60, -60, 120, 120);
    return c;
  }

  function drawBike(g, x, y, dir, color, t, boost) {
    const dark = U.shade(color, -0.45), light = U.shade(color, 0.55);
    g.lineJoin = 'round';
    if (dir === 1 || dir === 3) {
      const sg = dir === 1 ? 1 : -1;
      for (const wx of [-15, 15]) {
        g.beginPath(); g.arc(x + wx, y + 7, 8, 0, 6.28);
        g.fillStyle = INK; g.fill();
        g.beginPath(); g.arc(x + wx, y + 7, 5, 0, 6.28);
        g.strokeStyle = light; g.lineWidth = 2.5; g.stroke();
      }
      g.beginPath();
      g.moveTo(x - 22 * sg, y + 2); g.lineTo(x - 10 * sg, y - 8); g.lineTo(x + 12 * sg, y - 8); g.lineTo(x + 24 * sg, y + 1); g.lineTo(x + 16 * sg, y + 7); g.lineTo(x - 18 * sg, y + 7);
      g.closePath();
      g.fillStyle = dark; g.fill();
      g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.moveTo(x - 12 * sg, y - 2); g.lineTo(x + 18 * sg, y - 2);
      g.strokeStyle = light; g.lineWidth = 2.5; g.stroke();
      if (boost) {
        g.globalAlpha = 0.6 + Math.sin(t * 50) * 0.3;
        g.fillStyle = '#fff3b0';
        g.beginPath(); g.moveTo(x - 22 * sg, y - 2); g.lineTo(x - (36 + Math.random() * 8) * sg, y + 1); g.lineTo(x - 22 * sg, y + 4); g.fill();
        g.globalAlpha = 1;
      }
    } else {
      const back = dir === 0;
      g.beginPath(); g.ellipse(x, y + 8, 5, 9, 0, 0, 6.28);
      g.fillStyle = INK; g.fill();
      FX.rr(g, x - 10, y - 8, 20, 16, 6);
      g.fillStyle = dark; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.arc(x, y - 1, 3.5, 0, 6.28);
      g.fillStyle = back ? '#ff5b4a' : '#fff3b0'; g.fill();
    }
  }

  class Tron {
    constructor(ctx) {
      this.ctx = ctx;
      this.kills = {};
      ctx.players.forEach((p) => (this.kills[p.slot] = 0));
      this.trail = document.createElement('canvas');
      this.trail.width = COLS * CELL;
      this.trail.height = ROWS * CELL;
      this.tg = this.trail.getContext('2d');
      this.glow = document.createElement('canvas');
      this.glow.width = COLS * CELL;
      this.glow.height = ROWS * CELL;
      this.gg = this.glow.getContext('2d');
      this.sprites = {};
      ctx.players.forEach((p) => (this.sprites[p.slot] = glowSprite(p.color)));
      this.floor = {};
      ctx.players.forEach((p) => (this.floor[p.slot] = floorGlow(p.color)));
      this.bgc = document.createElement('canvas');
      this.bgc.width = W;
      this.bgc.height = H;
      this.drawBg(this.bgc.getContext('2d'));
      this.gt = 0;
      this.rounds = new FG.Rounds(ctx, { short: 2, normal: 3, long: 5 }[ctx.len] || 3, () => this.reset());
      this.reset();
    }
    drawBg(g) {
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#070818');
      grd.addColorStop(1, '#0d0624');
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(90,120,255,0.08)';
      g.lineWidth = 1;
      g.beginPath();
      for (let x = 0; x <= COLS; x++) { g.moveTo(OX + x * CELL + 0.5, OY); g.lineTo(OX + x * CELL + 0.5, OY + ROWS * CELL); }
      for (let y = 0; y <= ROWS; y++) { g.moveTo(OX, OY + y * CELL + 0.5); g.lineTo(OX + COLS * CELL, OY + y * CELL + 0.5); }
      g.stroke();
      g.strokeStyle = 'rgba(120,150,255,0.18)';
      g.beginPath();
      for (let x = 0; x <= COLS; x += 10) { g.moveTo(OX + x * CELL + 0.5, OY); g.lineTo(OX + x * CELL + 0.5, OY + ROWS * CELL); }
      for (let y = 0; y <= ROWS; y += 10) { g.moveTo(OX, OY + y * CELL + 0.5); g.lineTo(OX + COLS * CELL, OY + y * CELL + 0.5); }
      g.stroke();
      g.strokeStyle = '#7b8cff';
      g.lineWidth = 6;
      g.shadowColor = '#7b8cff';
      g.shadowBlur = 20;
      g.strokeRect(OX - 3, OY - 3, COLS * CELL + 6, ROWS * CELL + 6);
      g.shadowBlur = 0;
    }
    reset() {
      this.grid = new Uint8Array(COLS * ROWS);
      this.tg.clearRect(0, 0, this.trail.width, this.trail.height);
      this.gg.clearRect(0, 0, this.glow.width, this.glow.height);
      this.t = 0;
      this.endWait = -1;
      this.ps = this.ctx.players.map((p, i) => {
        const s = STARTS[i % 4];
        const o = { p, cx: Math.floor(COLS * s[0]), cy: Math.floor(ROWS * s[1]), dir: s[2], q: [], alive: true, prog: 0, boostT: 0, boostCD: 0, jumpT: 0, jumpCD: 0, deadT: 0, segs: [], dissolve: -1, gone: false };
        this.grid[o.cy * COLS + o.cx] = p.slot + 1;
        o.segs.push([o.cx, o.cy, o.cx, o.cy]);
        this.drawSeg(o, o.cx, o.cy, o.cx, o.cy);
        return o;
      });
    }
    idle(dt) { this.gt += dt; }

    drawSeg(o, x1, y1, x2, y2) {
      const g = this.tg, c = o.p.color;
      const ax = x1 * CELL + CELL / 2, ay = y1 * CELL + CELL / 2, bx = x2 * CELL + CELL / 2, by = y2 * CELL + CELL / 2;
      // koyu gövde: geriye taşmayan düz uç + hedef hücre karesi, böylece açık şerit kesilmez
      const hw = (CELL - 2) / 2;
      g.fillStyle = U.shade(c, -0.15);
      g.fillRect(Math.min(ax, bx) - (ax === bx ? hw : 0), Math.min(ay, by) - (ay === by ? hw : 0), Math.abs(bx - ax) + (ax === bx ? hw * 2 : 0), Math.abs(by - ay) + (ay === by ? hw * 2 : 0));
      g.fillRect(bx - hw, by - hw, hw * 2, hw * 2);
      g.lineCap = 'round';
      g.strokeStyle = U.shade(c, 0.6);
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      const sp = this.sprites[o.p.slot];
      this.gg.drawImage(sp, bx - sp.width / 2, by - sp.height / 2);
    }
    rebuild() {
      this.tg.clearRect(0, 0, this.trail.width, this.trail.height);
      this.gg.clearRect(0, 0, this.glow.width, this.glow.height);
      for (const o of this.ps) if (!o.gone) for (const s of o.segs) this.drawSeg(o, s[0], s[1], s[2], s[3]);
    }

    kill(o, killer) {
      if (!o.alive) return;
      o.alive = false;
      o.deadT = 0;
      o.dissolve = 1.1;
      o.koDir = Math.random() < 0.5 ? -1 : 1;
      if (killer != null && killer !== o.p.slot) this.kills[killer]++;
      const x = OX + o.cx * CELL + CELL / 2, y = OY + o.cy * CELL + CELL / 2;
      A.play('explode', { pan: (x - W / 2) / 900, p: 0.9 + Math.random() * 0.2 });
      FX.burst(x, y, { n: 40, color: [o.p.color, '#fff', U.shade(o.p.color, 0.5)], speed: [150, 650], size: 4, shape: 'l', add: true, life: [0.4, 0.9] });
      FX.ring(x, y, { color: o.p.color, r1: 170, w: 10 });
      FX.shake(12);
      I.rumble(o.p.device, 1, 400);
    }

    update(dt) {
      this.gt += dt;
      const live = this.rounds.update(dt);
      if (this.rounds.frozen) return;
      this.t += dt;
      for (const o of this.ps) {
        if (!o.alive) {
          o.deadT += dt;
          if (o.dissolve > 0) {
            o.dissolve -= dt;
            if (o.dissolve <= 0 && !o.gone) {
              o.gone = true;
              const id = o.p.slot + 1;
              for (let i = 0; i < this.grid.length; i++) if (this.grid[i] === id) this.grid[i] = 0;
              o.segs.forEach((s, k) => {
                if (k % 5 === 0) FX.burst(OX + s[2] * CELL + 6, OY + s[3] * CELL + 6, { n: 2, color: o.p.color, speed: [20, 90], size: 3, add: true, life: [0.4, 0.8] });
              });
              this.rebuild();
            }
          }
          continue;
        }
        const c = o.p.in;
        for (let d = 0; d < 4; d++) {
          if (c.pressed(DNAMES[d])) {
            const last = o.q.length ? o.q[o.q.length - 1] : o.dir;
            if (d !== last && (d + 2) % 4 !== last && o.q.length < 3) o.q.push(d);
          }
        }
        if (c.pressed('a') && o.boostCD <= 0) {
          o.boostT = 0.9;
          o.boostCD = 3.5;
          A.play('boost', { pan: (o.cx / COLS) * 2 - 1 });
          I.rumble(o.p.device, 0.3, 200);
        }
        if (c.pressed('b') && o.jumpCD <= 0) {
          o.jumpT = 0.42;
          o.jumpCD = 4.5;
          A.play('jump', { pan: (o.cx / COLS) * 2 - 1 });
        }
      }
      const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (let s = 0; s < n; s++) this.step(h);
      if (live) {
        const res = this.rounds.check(this.ps.filter((o) => o.alive).map((o) => o.p));
        if (res.done) {
          if (this.endWait < 0) this.endWait = 0.45;
          this.endWait -= dt;
          if (this.endWait <= 0) {
            const r2 = this.rounds.check(this.ps.filter((o) => o.alive).map((o) => o.p));
            const extra = {};
            this.ctx.players.forEach((p) => (extra[p.slot] = { score: this.kills[p.slot], text: this.kills[p.slot] + ' rakip düşürdü' }));
            this.rounds.finish(r2.winner, extra);
          }
        }
      }
    }

    step(h) {
      const base = 15 + Math.min(5, this.t * 0.08);
      const movers = [];
      for (const o of this.ps) {
        if (!o.alive) continue;
        if (o.boostCD > 0) o.boostCD -= h;
        if (o.jumpCD > 0) o.jumpCD -= h;
        if (o.boostT > 0) o.boostT -= h;
        if (o.jumpT > 0) o.jumpT -= h;
        o.prog += (o.boostT > 0 ? base * 1.75 : base) * h;
        if (o.prog >= 1) {
          o.prog -= 1;
          movers.push(o);
        }
        if (o.boostT > 0 && Math.random() < 0.3) {
          const d = DIRS[o.dir];
          FX.burst(OX + o.cx * CELL + 6 - d[0] * 6, OY + o.cy * CELL + 6 - d[1] * 6, { n: 1, color: ['#fff', o.p.color], speed: [40, 140], angle: Math.atan2(-d[1], -d[0]), spread: 1, size: 3, add: true, life: [0.2, 0.4] });
        }
      }
      if (!movers.length) return;
      const targets = new Map();
      for (const o of movers) {
        while (o.q.length) {
          const nd = o.q.shift();
          if (nd !== o.dir && (nd + 2) % 4 !== o.dir) { o.dir = nd; break; }
        }
        o.tx = o.cx + DIRS[o.dir][0];
        o.ty = o.cy + DIRS[o.dir][1];
        o.die = false;
        o.killer = null;
        if (o.tx < 0 || o.ty < 0 || o.tx >= COLS || o.ty >= ROWS) o.die = true;
        else if (o.jumpT <= 0) {
          const v = this.grid[o.ty * COLS + o.tx];
          if (v) { o.die = true; o.killer = v - 1; }
        }
        const key = o.tx + ',' + o.ty;
        if (!targets.has(key)) targets.set(key, []);
        targets.get(key).push(o);
      }
      for (const list of targets.values()) if (list.length > 1) list.forEach((o) => (o.die = true));
      for (const o of movers) {
        if (o.die) { this.kill(o, o.killer); continue; }
        const px = o.cx, py = o.cy;
        o.cx = o.tx;
        o.cy = o.ty;
        if (o.jumpT <= 0) {
          this.grid[o.cy * COLS + o.cx] = o.p.slot + 1;
          o.segs.push([px, py, o.cx, o.cy]);
          this.drawSeg(o, px, py, o.cx, o.cy);
        }
      }
    }

    draw(g) {
      g.drawImage(this.bgc, 0, 0);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.9;
      g.drawImage(this.glow, OX, OY);
      g.restore();
      g.drawImage(this.trail, OX, OY);
      const order = this.ps.slice().sort((a, b) => a.cy - b.cy);
      for (const o of order) {
        if (!o.alive) {
          if (o.deadT > 1.3) continue;
          const x = OX + o.cx * CELL + CELL / 2, y = OY + o.cy * CELL + CELL / 2;
          g.save();
          g.globalAlpha = Math.max(0, 1 - Math.max(0, o.deadT - 0.8) / 0.5);
          C.draw(g, x + o.koDir * o.deadT * 30, y + 10 - Math.sin(Math.min(1, o.deadT * 2) * Math.PI) * 30, 58, o.p.look, { ko: Math.min(1, o.deadT * 2), koDir: o.koDir, t: this.gt, seed: o.p.slot });
          g.restore();
          continue;
        }
        const d = DIRS[o.dir];
        const hx = OX + (o.cx + d[0] * o.prog) * CELL + CELL / 2;
        const hy = OY + (o.cy + d[1] * o.prog) * CELL + CELL / 2;
        const jump = o.jumpT > 0;
        if (!jump) {
          const sx = OX + o.cx * CELL + CELL / 2, sy = OY + o.cy * CELL + CELL / 2;
          g.strokeStyle = U.shade(o.p.color, -0.15);
          g.lineWidth = CELL - 2;
          g.lineCap = 'butt';
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(hx, hy); g.stroke();
          g.strokeStyle = U.shade(o.p.color, 0.6);
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(sx, sy); g.lineTo(hx, hy); g.stroke();
        }
        const lift = jump ? Math.sin((1 - o.jumpT / 0.42) * Math.PI) * 26 : 0;
        const fl = this.floor[o.p.slot];
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.drawImage(fl, hx - 60, hy + 10 - 30);
        g.restore();
        if (jump) {
          g.beginPath();
          g.ellipse(hx, hy + 14, 18, 6, 0, 0, 6.28);
          g.fillStyle = 'rgba(0,0,0,0.5)';
          g.fill();
        }
        const by = hy - lift;
        const name = DNAMES[o.dir];
        const sg = o.dir === 1 ? 1 : o.dir === 3 ? -1 : 0;
        const opts = { dir: name, t: this.gt, seed: o.p.slot * 1.7, noShadow: true, lean: sg * (o.boostT > 0 ? 0.3 : 0.16), expr: o.boostT > 0 ? 'focus' : jump ? 'happy' : 'idle' };
        if (o.dir === 0) {
          // arkadan görünüm: önce sürücü, motor önde
          C.draw(g, hx, by + 2, 54, o.p.look, opts);
          drawBike(g, hx, by + 4, o.dir, o.p.color, this.gt, o.boostT > 0);
        } else {
          drawBike(g, hx, by + 4, o.dir, o.p.color, this.gt, o.boostT > 0);
          C.draw(g, hx - sg * 3, by + 2, 54, o.p.look, opts);
        }
      }
      FX.draw(g);
      FX.cards(g, this.ps.map((o) => ({
        p: o.p,
        value: this.rounds.wins[this.rounds.keyOf(o.p)],
        icon: 'trophy',
        sub: (o.alive ? (o.boostCD <= 0 ? 'Turbo hazır' : 'Turbo ' + Math.ceil(o.boostCD) + ' sn') : 'Çarptı') + ' · ' + this.kills[o.p.slot] + ' düşürme',
        dead: !o.alive,
      })), { y: 16, h: 84, w: 340 });
      this.rounds.draw(g);
    }
  }

  FG.Games.add({
    id: 'tron',
    name: 'Işık Motoru',
    icon: '',
    color: '#7209b7',
    color2: '#03045e',
    tag: 'Strateji',
    desc: 'Motorlar arkalarında ışıktan bir duvar bırakır. Duvara çarpmadan rakibin önünü kes, onu köşeye sıkıştır.',
    rules: [
      'Motor hiç durmaz. Yön tuşlarıyla dön, geri dönemezsin.',
      'Kenara, kendi izine ya da başkasının izine çarpan turu kaybeder.',
      'Turbo kısa süre hızlandırır. Zıplayınca bir izin üstünden atlayabilirsin.',
      'Çarpan oyuncunun izi birkaç saniye sonra silinir, yol açılır.',
    ],
    lengths: { short: '2 tur alan kazanır', normal: '3 tur alan kazanır', long: '5 tur alan kazanır' },
    controls: [['move', 'Yön Değiştir'], ['a', 'Turbo'], ['b', 'Zıpla']],
    modes: { ffa: 'Turun son kalanı kazanır', team: 'Takımdan biri ayakta kalırsa tur takımın' },
    minPlayers: 2,
    music: 'tension',
    create: (ctx) => new Tron(ctx),
  });
})();
