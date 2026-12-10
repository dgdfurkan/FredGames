/* Bomba Labirenti: sandıkları patlat, güçlen, rakiplerini sıkıştır */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const INK = '#1b1e2e';
  const W = 1920, H = 1080, COLS = 15, ROWS = 11, T = 88, OX = 300, OY = 56, HB = 0.38;
  const SPAWNS = [[1, 1], [13, 9], [13, 1], [1, 9]];
  const ITEMS = { bomb: 'bomb', fire: 'flame', speed: 'boot', shield: 'shield' };

  class Bomber {
    constructor(ctx) {
      this.ctx = ctx;
      this.team = ctx.mode === 'team';
      this.kills = {};
      ctx.players.forEach((p) => (this.kills[p.slot] = 0));
      this.staticCv = document.createElement('canvas');
      this.staticCv.width = COLS * T;
      this.staticCv.height = ROWS * T;
      this.gt = 0;
      this.rounds = new FG.Rounds(ctx, { short: 2, normal: 3, long: 5 }[ctx.len] || 3, () => this.reset());
      this.reset();
    }
    reset() {
      this.grid = new Uint8Array(COLS * ROWS);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1 || (x % 2 === 0 && y % 2 === 0)) this.grid[y * COLS + x] = 1;
      }
      const safe = new Set();
      SPAWNS.forEach(([sx, sy]) => {
        [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].forEach(([dx, dy]) => safe.add(sx + dx + ',' + (sy + dy)));
      });
      for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
        if (this.grid[y * COLS + x] === 0 && !safe.has(x + ',' + y) && Math.random() < 0.72) this.grid[y * COLS + x] = 2;
      }
      // spawn köşelerinin hemen yanı her zaman boş, bir hücre ötesi sandık olabilir
      SPAWNS.forEach(([sx, sy]) => {
        [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(([dx, dy]) => {
          const x = sx + dx, y = sy + dy;
          if (x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1 && this.grid[y * COLS + x] === 0 && Math.random() < 0.6) this.grid[y * COLS + x] = 2;
        });
      });
      this.bombs = [];
      this.flames = new Map();
      this.items = new Map();
      this.t = 0;
      this.endWait = -1;
      this.sdT = 0;
      this.sdIdx = 0;
      this.spiral = this.makeSpiral();
      this.ps = this.ctx.players.map((p, i) => {
        const s = SPAWNS[i % 4];
        return { p, x: s[0], y: s[1], alive: true, maxB: 1, active: 0, range: 2, spd: 0, shield: 0, inv: 0, moving: false, walkT: 0, deadT: 0, face: 1, anim: { dir: 'down' }, koDir: 1 };
      });
      this.renderStatic();
    }
    makeSpiral() {
      const out = [];
      for (let k = 1; k <= 3; k++) {
        const x0 = k, y0 = k, x1 = COLS - 1 - k, y1 = ROWS - 1 - k;
        for (let x = x0; x <= x1; x++) out.push([x, y0]);
        for (let y = y0 + 1; y <= y1; y++) out.push([x1, y]);
        for (let x = x1 - 1; x >= x0; x--) out.push([x, y1]);
        for (let y = y1 - 1; y > y0; y--) out.push([x0, y]);
      }
      return out.filter(([x, y]) => this.grid[y * COLS + x] !== 1);
    }
    renderStatic() {
      const g = this.staticCv.getContext('2d');
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        g.fillStyle = (x + y) % 2 ? '#3f8f4a' : '#48a052';
        g.fillRect(x * T, y * T, T, T);
      }
      g.fillStyle = 'rgba(0,0,0,0.06)';
      for (let i = 0; i < 300; i++) g.fillRect(Math.random() * COLS * T, Math.random() * ROWS * T, 4, 4);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (this.grid[y * COLS + x] === 1) this.drawWall(g, x * T, y * T);
    }
    drawWall(g, x, y) {
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x + 6, y + 10, T, T);
      g.fillStyle = '#5c677d';
      g.fillRect(x, y, T, T);
      g.fillStyle = '#7d8597';
      g.fillRect(x, y, T, T - 16);
      g.fillStyle = '#979dac';
      g.fillRect(x + 4, y + 4, T - 8, 8);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.strokeRect(x + 1.5, y + 1.5, T - 3, T - 3);
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y + (T - 16) / 2); g.lineTo(x + T, y + (T - 16) / 2);
      g.moveTo(x + T / 2, y); g.lineTo(x + T / 2, y + (T - 16) / 2);
      g.stroke();
    }
    drawCrate(g, x, y) {
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(x + 8, y + 12, T - 10, T - 10);
      g.fillStyle = '#b5651d';
      g.fillRect(x + 4, y + 4, T - 8, T - 8);
      g.fillStyle = '#d68c45';
      g.fillRect(x + 4, y + 4, T - 8, T - 22);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.strokeRect(x + 4, y + 4, T - 8, T - 8);
      g.strokeStyle = '#7a3e12';
      g.lineWidth = 5;
      g.strokeRect(x + 9, y + 9, T - 18, T - 18);
      g.beginPath();
      g.moveTo(x + 8, y + 8); g.lineTo(x + T - 8, y + T - 8);
      g.moveTo(x + T - 8, y + 8); g.lineTo(x + 8, y + T - 8);
      g.stroke();
    }

    cell(x, y) { return x < 0 || y < 0 || x >= COLS || y >= ROWS ? 1 : this.grid[y * COLS + x]; }
    bombAt(x, y) { return this.bombs.find((b) => b.x === x && b.y === y); }
    overlapsCell(o, cx, cy) { return Math.abs(o.x - cx) < 0.5 + HB - 1e-4 && Math.abs(o.y - cy) < 0.5 + HB - 1e-4; }
    solidFor(o, cx, cy) {
      const c = this.cell(cx, cy);
      if (c) return true;
      if (this.bombAt(cx, cy) && !this.overlapsCell(o, cx, cy)) return true;
      return false;
    }
    collides(o, nx, ny) {
      const x0 = Math.floor(nx - HB - 0.5) + 1, x1 = Math.ceil(nx + HB + 0.5) - 1;
      const y0 = Math.floor(ny - HB - 0.5) + 1, y1 = Math.ceil(ny + HB + 0.5) - 1;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.solidFor(o, x, y)) return true;
      return false;
    }
    axisMove(o, dx, dy, d) {
      const nx = o.x + dx * d, ny = o.y + dy * d;
      if (!this.collides(o, nx, ny)) {
        o.x = nx;
        o.y = ny;
        if (dx) o.y = U.approach(o.y, Math.round(o.y), d * 0.6);
        else o.x = U.approach(o.x, Math.round(o.x), d * 0.6);
        return true;
      }
      // köşe yardımı
      if (dx) {
        const ahead = dx > 0 ? Math.floor(o.x + 0.5) + 1 : Math.ceil(o.x - 0.5) - 1;
        const row = Math.round(o.y), off = o.y - row;
        if (Math.abs(off) > 0.01 && !this.solidFor(o, ahead, row)) {
          const ty = U.approach(o.y, row, d);
          if (!this.collides(o, o.x, ty)) o.y = ty;
        } else if (Math.abs(off) > 0.12) {
          const row2 = off > 0 ? row + 1 : row - 1;
          if (!this.solidFor(o, ahead, row2)) {
            const ty = U.approach(o.y, row2, d);
            if (!this.collides(o, o.x, ty)) o.y = ty;
          }
        } else {
          const tx = U.approach(o.x, Math.round(o.x), d);
          if (!this.collides(o, tx, o.y)) o.x = tx;
        }
      } else {
        const ahead = dy > 0 ? Math.floor(o.y + 0.5) + 1 : Math.ceil(o.y - 0.5) - 1;
        const col = Math.round(o.x), off = o.x - col;
        if (Math.abs(off) > 0.01 && !this.solidFor(o, col, ahead)) {
          const tx = U.approach(o.x, col, d);
          if (!this.collides(o, tx, o.y)) o.x = tx;
        } else if (Math.abs(off) > 0.12) {
          const col2 = off > 0 ? col + 1 : col - 1;
          if (!this.solidFor(o, col2, ahead)) {
            const tx = U.approach(o.x, col2, d);
            if (!this.collides(o, tx, o.y)) o.x = tx;
          }
        } else {
          const ty = U.approach(o.y, Math.round(o.y), d);
          if (!this.collides(o, o.x, ty)) o.y = ty;
        }
      }
      return false;
    }

    placeBomb(o) {
      const cx = Math.round(o.x), cy = Math.round(o.y);
      if (o.active >= o.maxB || this.bombAt(cx, cy) || this.cell(cx, cy)) return;
      o.active++;
      this.bombs.push({ x: cx, y: cy, t: 2.4, range: o.range, owner: o, born: this.gt });
      A.play('place', { pan: (cx / COLS) * 2 - 1 });
    }
    explode(b) {
      const idx = this.bombs.indexOf(b);
      if (idx < 0) return;
      this.bombs.splice(idx, 1);
      b.owner.active = Math.max(0, b.owner.active - 1);
      const addFlame = (x, y, kind) => {
        const key = x + ',' + y;
        this.flames.set(key, { x, y, t: 0.6, owner: b.owner, kind });
        const it = this.items.get(key);
        if (it && it.grace <= 0) {
          this.items.delete(key);
          FX.burst(OX + x * T + T / 2, OY + y * T + T / 2, { n: 8, color: '#ccc', speed: [40, 140], size: 5 });
        }
      };
      addFlame(b.x, b.y, 'c');
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (let r = 1; r <= b.range; r++) {
          const x = b.x + dx * r, y = b.y + dy * r;
          const c = this.cell(x, y);
          if (c === 1) break;
          addFlame(x, y, dx ? 'h' : 'v');
          if (c === 2) {
            this.grid[y * COLS + x] = 0;
            FX.burst(OX + x * T + T / 2, OY + y * T + T / 2, { n: 14, color: ['#d68c45', '#7a3e12', '#b5651d'], speed: [100, 320], size: 7, shape: 's', g: 600, life: [0.4, 0.8] });
            if (Math.random() < 0.36) {
              const types = ['bomb', 'bomb', 'fire', 'fire', 'speed', 'shield'];
              this.items.set(x + ',' + y, { x, y, type: U.pick(types), grace: 0.65 });
            }
            break;
          }
          const ob = this.bombAt(x, y);
          if (ob) ob.t = Math.min(ob.t, 0.08);
        }
      }
      A.play('explode', { pan: (b.x / COLS) * 2 - 1, p: 0.9 + Math.random() * 0.2 });
      const cx = OX + b.x * T + T / 2, cy = OY + b.y * T + T / 2;
      FX.burst(cx, cy, { n: 10, color: ['rgba(80,80,90,0.55)', 'rgba(130,130,140,0.45)'], speed: [30, 110], size: 18, size2: 40, life: [0.6, 1.1], g: -40 });
      FX.burst(cx, cy, { n: 12, color: ['#fff3b0', '#ffc83d', '#ff8a3d'], speed: [200, 520], size: 4, life: [0.2, 0.45] });
      this.boomFlash = 0.12;
      FX.shake(7);
    }

    killPlayer(o, by) {
      o.alive = false;
      o.deadT = 0;
      if (by && by !== o) this.kills[by.p.slot]++;
      const x = OX + o.x * T + T / 2, y = OY + o.y * T + T / 2;
      A.play('die', { pan: (o.x / COLS) * 2 - 1 });
      FX.burst(x, y, { n: 30, color: [o.p.color, '#fff', '#ffd166'], speed: [120, 420], size: 6, shape: 'star', life: [0.5, 1] });
      FX.ring(x, y, { color: o.p.color, r1: 130 });
      FX.float(o.p.name + ' yandı', x, y - 90, { color: o.p.color, size: 32 });
      o.koDir = Math.random() < 0.5 ? -1 : 1;
      FX.shake(10);
      I.rumble(o.p.device, 1, 400);
    }

    idle(dt) { this.gt += dt; }

    update(dt) {
      this.gt += dt;
      if (this.boomFlash > 0) this.boomFlash -= dt;
      const live = this.rounds.update(dt);
      if (this.rounds.frozen) return;
      this.t += dt;
      // bombalar
      for (const b of this.bombs.slice()) {
        b.t -= dt;
        if (Math.random() < 0.25) FX.burst(OX + b.x * T + T / 2 + 18, OY + b.y * T + T / 2 - 30, { n: 1, color: ['#ffd166', '#ff8c42', '#fff'], speed: [30, 90], size: 3, add: true, life: [0.2, 0.4], angle: -1.4, spread: 1.4 });
      }
      let guard = 0;
      while (guard++ < 50) {
        const b = this.bombs.find((x) => x.t <= 0);
        if (!b) break;
        this.explode(b);
      }
      for (const [k, f] of this.flames) {
        f.t -= dt;
        if (f.t <= 0) this.flames.delete(k);
      }
      for (const it of this.items.values()) if (it.grace > 0) it.grace -= dt;
      // ani ölüm: duvarlar kapanıyor
      if (live && this.t > 75 && this.sdIdx < this.spiral.length) {
        this.sdT -= dt;
        if (this.sdT <= 0) {
          this.sdT = 0.45;
          const [x, y] = this.spiral[this.sdIdx++];
          this.grid[y * COLS + x] = 1;
          this.items.delete(x + ',' + y);
          const b = this.bombAt(x, y);
          if (b) { this.bombs.splice(this.bombs.indexOf(b), 1); b.owner.active = Math.max(0, b.owner.active - 1); }
          this.renderStatic();
          A.play('place', { p: 0.6 });
          FX.burst(OX + x * T + T / 2, OY + y * T + T / 2, { n: 10, color: '#979dac', speed: [60, 200], size: 6, shape: 's' });
          for (const o of this.ps) {
            if (!o.alive || !this.overlapsCell(o, x, y)) continue;
            if (Math.abs(o.x - x) < 0.6 && Math.abs(o.y - y) < 0.6) this.killPlayer(o, null);
            else {
              // duvarın kenarına sıkışanı komşu hücreye it
              if (Math.abs(o.x - x) >= 0.6) o.x = x + Math.sign(o.x - x);
              if (Math.abs(o.y - y) >= 0.6) o.y = y + Math.sign(o.y - y);
            }
          }
        }
      }
      // oyuncular
      for (const o of this.ps) {
        if (!o.alive) { o.deadT += dt; continue; }
        if (o.inv > 0) o.inv -= dt;
        const c = o.p.in;
        const ax = c.x, ay = c.y;
        o.moving = Math.abs(ax) > 0.3 || Math.abs(ay) > 0.3;
        const px = o.x, py = o.y;
        if (o.moving) {
          const sp = 3.5 + o.spd * 0.55;
          const d = Math.min(0.3, sp * dt);
          if (Math.abs(ax) >= Math.abs(ay)) { this.axisMove(o, Math.sign(ax), 0, d); o.face = Math.sign(ax); }
          else this.axisMove(o, 0, Math.sign(ay), d);
          o.walkT += dt;
        }
        // yürüyüş animasyonu: niyet edilen yöne bakar
        const vx = (o.x - px) / Math.max(dt, 1e-4) * T, vy = (o.y - py) / Math.max(dt, 1e-4) * T;
        const aimB = o.moving ? (Math.abs(ax) >= Math.abs(ay) ? (ax > 0 ? 0 : Math.PI) : ay > 0 ? Math.PI / 2 : -Math.PI / 2) : null;
        C.step(o.anim, vx, vy, dt, 330, aimB);
        if (o.anim.stepped) A.play('step', { surface: 'grass', v: 0.4, key: 'b' + o.p.slot, gap: 0.1 });
        if (c.pressed('a') || c.pressed('b')) this.placeBomb(o);
        // eşya
        const key = Math.round(o.x) + ',' + Math.round(o.y);
        const it = this.items.get(key);
        if (it) {
          this.items.delete(key);
          if (it.type === 'bomb') o.maxB = Math.min(6, o.maxB + 1);
          else if (it.type === 'fire') o.range = Math.min(8, o.range + 1);
          else if (it.type === 'speed') o.spd = Math.min(5, o.spd + 1);
          else o.shield = 1;
          A.play('powerup', { pan: (o.x / COLS) * 2 - 1 });
          const lab = { bomb: '+1 Bomba', fire: '+1 Menzil', speed: 'Daha Hızlı', shield: 'Kalkan' }[it.type];
          FX.float(lab, OX + o.x * T + T / 2, OY + o.y * T, { color: '#ffd166', size: 30 });
          FX.burst(OX + o.x * T + T / 2, OY + o.y * T + T / 2, { n: 16, color: ['#fff', '#ffd166'], speed: [80, 260], shape: 'star', size: 7, add: true });
          I.rumble(o.p.device, 0.3, 80);
        }
        // alev
        if (o.inv <= 0) {
          const x0 = Math.round(o.x - 0.28), x1 = Math.round(o.x + 0.28), y0 = Math.round(o.y - 0.28), y1 = Math.round(o.y + 0.28);
          let hitF = null;
          for (let yy = y0; yy <= y1 && !hitF; yy++) for (let xx = x0; xx <= x1 && !hitF; xx++) {
            const f = this.flames.get(xx + ',' + yy);
            if (f) {
              const friendly = this.team && f.owner !== o && f.owner.p.team === o.p.team;
              if (!friendly) hitF = f;
            }
          }
          if (hitF) {
            if (o.shield) {
              o.shield = 0;
              o.inv = 1.2;
              A.play('shield');
              FX.ring(OX + o.x * T + T / 2, OY + o.y * T + T / 2, { color: '#7fdbff', r1: 100 });
            } else this.killPlayer(o, hitF.owner);
          }
        }
      }
      if (live) {
        const res = this.rounds.check(this.ps.filter((o) => o.alive).map((o) => o.p));
        if (res.done) {
          if (this.endWait < 0) this.endWait = 0.7;
          this.endWait -= dt;
          if (this.endWait <= 0) {
            const r2 = this.rounds.check(this.ps.filter((o) => o.alive).map((o) => o.p));
            const extra = {};
            this.ctx.players.forEach((p) => (extra[p.slot] = { score: this.kills[p.slot], text: this.kills[p.slot] + ' rakip yaktı' }));
            this.rounds.finish(r2.winner, extra);
          }
        }
      }
    }

    drawPlayer(g, o) {
      const x = OX + o.x * T + T / 2, y = OY + o.y * T + T / 2 + 30;
      g.save();
      if (o.alive && o.inv > 0 && Math.floor(o.inv * 12) % 2) g.globalAlpha = 0.5;
      if (!o.alive) g.globalAlpha = Math.max(0, 1 - Math.max(0, o.deadT - 0.9) / 0.5);
      const opts = C.opts(o.anim, { seed: o.p.slot * 1.7 });
      if (!o.alive) { opts.ko = Math.min(1, o.deadT / 0.5); opts.koDir = o.koDir; opts.moving = 0; }
      else if (this.bombs.some((b) => b.t < 0.9 && Math.abs(b.x - o.x) + Math.abs(b.y - o.y) <= b.range && (b.x === Math.round(o.x) || b.y === Math.round(o.y)))) opts.expr = 'surprise';
      C.draw(g, x, y, 96, o.p.look, opts);
      g.restore();
      if (!o.alive) return;
      const ty = y - 104;
      if (o.shield) FG.Art.draw(g, 'shield', x + 34, y - 78, 30);
      g.font = FX.font(17, 800, true);
      const nw = g.measureText(o.p.name).width + 18;
      FX.rr(g, x - nw / 2, ty - 12, nw, 24, 12); g.fillStyle = o.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = o.p.teamColor || INK; g.stroke();
      FX.text(g, o.p.name, x, ty, 17, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
    }

    draw(g) {
      g.fillStyle = '#161a2b';
      g.fillRect(0, 0, W, H);
      g.drawImage(this.staticCv, OX, OY);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (this.grid[y * COLS + x] === 2) this.drawCrate(g, OX + x * T, OY + y * T);
      for (const it of this.items.values()) {
        const x = OX + it.x * T + T / 2, y = OY + it.y * T + T / 2;
        const bob = Math.sin(this.gt * 4 + it.x) * 3;
        FX.rr(g, x - 30, y - 26 + bob, 60, 60, 14); g.fillStyle = INK; g.fill();
        FX.rr(g, x - 30, y - 32 + bob, 60, 60, 14); g.fillStyle = '#f4ecdc'; g.fill();
        g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        FG.Art.draw(g, ITEMS[it.type], x, y - 2 + bob, 42);
      }
      for (const b of this.bombs) {
        const x = OX + b.x * T + T / 2, y = OY + b.y * T + T / 2;
        const hurry = b.t < 0.8;
        const pulse = 1 + Math.sin(this.gt * (hurry ? 30 : 12)) * (hurry ? 0.1 : 0.05);
        g.beginPath();
        g.ellipse(x, y + 28, 26, 9, 0, 0, 6.28);
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.fill();
        g.save();
        g.translate(x, y + 6);
        g.scale(pulse, 2 - pulse);
        FG.Art.draw(g, 'bomb', 0, 0, 66);
        if (hurry && Math.floor(this.gt * 14) % 2) {
          g.globalAlpha = 0.45;
          g.fillStyle = '#ff5b4a';
          g.beginPath(); g.arc(0, 4, 26, 0, 6.28); g.fill();
        }
        g.restore();
      }
      // alevler
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const f of this.flames.values()) {
        const x = OX + f.x * T + T / 2, y = OY + f.y * T + T / 2;
        const k = Math.min(1, f.t / 0.6);
        const s = (f.kind === 'c' ? 46 : 40) * (0.6 + 0.4 * k) + Math.sin(this.gt * 40 + f.x * 3) * 3;
        const rg = g.createRadialGradient(x, y, 2, x, y, s * 1.2);
        rg.addColorStop(0, 'rgba(255,255,220,' + k + ')');
        rg.addColorStop(0.4, 'rgba(255,200,60,' + k * 0.9 + ')');
        rg.addColorStop(1, 'rgba(255,60,0,0)');
        g.fillStyle = rg;
        if (f.kind === 'h') g.fillRect(x - T / 2 - 4, y - s, T + 8, s * 2);
        else if (f.kind === 'v') g.fillRect(x - s, y - T / 2 - 4, s * 2, T + 8);
        else g.fillRect(x - s * 1.2, y - s * 1.2, s * 2.4, s * 2.4);
      }
      g.restore();
      const al = this.ps.filter((o) => o.alive || o.deadT < 1.4).sort((a, b) => a.y - b.y);
      for (const o of al) this.drawPlayer(g, o);
      FX.draw(g);
      if (this.boomFlash > 0) { g.fillStyle = 'rgba(255,240,200,' + this.boomFlash * 1.2 + ')'; g.fillRect(0, 0, W, H); }
      // yan paneller
      const pos = [[16, 70], [W - 280, 70], [16, 590], [W - 280, 590]];
      this.ps.forEach((o, i) => {
        const [x, y] = pos[i % 4];
        FX.card(g, { p: o.p, value: this.rounds.wins[this.rounds.keyOf(o.p)], icon: 'trophy', sub: (o.alive ? 'Ayakta' : 'Yandı') + ' · ' + this.kills[o.p.slot] + ' yakma', dead: !o.alive }, x, y, 264, 96);
        if (o.alive) {
          FX.rr(g, x, y + 104, 264, 60, 16); g.fillStyle = 'rgba(20,23,38,0.88)'; g.fill();
          const stats = [['bomb', o.maxB], ['flame', o.range], ['boot', o.spd + 1]];
          if (o.shield) stats.push(['shield', '']);
          stats.forEach(([ic, v], k) => {
            const sx = x + 34 + k * 64;
            FG.Art.draw(g, ic, sx, y + 134, 32);
            if (v !== '') FX.text(g, String(v), sx + 26, y + 136, 24, '#f4ecdc', { weight: 800, shadow: false });
          });
        }
      });
      const warnTxt = this.t > 70 && this.t < 75 ? 'Duvarlar ' + Math.ceil(75 - this.t) + ' saniye sonra kapanıyor' : this.t >= 75 ? 'Duvarlar kapanıyor' : null;
      if (warnTxt && this.rounds.phase === 'play') {
        const tw = FX.textWidth(g, warnTxt, 30);
        FG.Art.draw(g, 'warning', W / 2 - tw / 2 - 26, 28, 34);
        FX.text(g, warnTxt, W / 2 + 10, 30, 30, this.t >= 75 ? '#ff7b6b' : '#ffc83d', { stroke: INK, sw: 6, shadow: false });
      }
      this.rounds.draw(g);
    }
  }

  FG.Games.add({
    id: 'bomber',
    name: 'Bomba Labirenti',
    icon: '',
    color: '#f77f00',
    color2: '#6a040f',
    tag: 'Kapışma',
    desc: 'Labirente bomba bırak, sandıkları patlat, güçlendirmeleri topla. Alevin önüne çıkan rakip yanar. 75 saniye sonra duvarlar içeri doğru kapanır.',
    rules: [
      'Bomba birkaç saniye sonra dört yöne alev saçar. Alev sandıkları kırar, duvarda durur.',
      'Sandıklardan bomba, alev menzili, hız ve kalkan çıkar. Kalkan bir yanmayı affeder.',
      'Bombalar birbirini tetikler. Zincirleme patlamayla rakibin kaçış yolunu kapat.',
      'Turun son kalanı kazanır. Gerekli tur sayısına ilk ulaşan oyunu alır.',
    ],
    lengths: { short: '2 tur alan kazanır', normal: '3 tur alan kazanır', long: '5 tur alan kazanır' },
    controls: [['move', 'Yürü'], ['a', 'Bomba Bırak'], ['b', 'Bomba Bırak']],
    modes: { ffa: 'Turun son kalanı kazanır', team: 'Takım arkadaşının alevi sana zarar vermez' },
    minPlayers: 2,
    music: 'tension',
    create: (ctx) => new Bomber(ctx),
  });
})();
