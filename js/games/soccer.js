/* Dört Kale: takım futbolu ya da herkesin kendi kalesini koruduğu 4 kaleli arena */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const INK = '#1b1e2e';
  const W = 1920, H = 1080, PR = 40, BR = 22, PM = 3, BM = 1;

  // Dikdörtgen arena: kenar pahları ve kale cepleri ile duvar parçaları üretir
  function buildArena(L, T, R, B, c, goals) {
    const segs = [];
    const add = (x1, y1, x2, y2) => segs.push([x1, y1, x2, y2]);
    const side = (name, x1, y1, x2, y2) => {
      const gl = goals[name];
      if (!gl) { add(x1, y1, x2, y2); return; }
      const d = gl.d;
      if (name === 'top') { add(x1, y1, gl.a, T); add(gl.a, T, gl.a, T - d); add(gl.a, T - d, gl.b, T - d); add(gl.b, T - d, gl.b, T); add(gl.b, T, x2, y2); }
      if (name === 'bottom') { add(x1, y1, gl.b, B); add(gl.b, B, gl.b, B + d); add(gl.b, B + d, gl.a, B + d); add(gl.a, B + d, gl.a, B); add(gl.a, B, x2, y2); }
      if (name === 'right') { add(x1, y1, R, gl.a); add(R, gl.a, R + d, gl.a); add(R + d, gl.a, R + d, gl.b); add(R + d, gl.b, R, gl.b); add(R, gl.b, x2, y2); }
      if (name === 'left') { add(x1, y1, L, gl.b); add(L, gl.b, L - d, gl.b); add(L - d, gl.b, L - d, gl.a); add(L - d, gl.a, L, gl.a); add(L, gl.a, x2, y2); }
    };
    side('top', L + c, T, R - c, T);
    add(R - c, T, R, T + c);
    side('right', R, T + c, R, B - c);
    add(R, B - c, R - c, B);
    side('bottom', R - c, B, L + c, B);
    add(L + c, B, L, B - c);
    side('left', L, B - c, L, T + c);
    add(L, T + c, L + c, T);
    return segs;
  }

  class Soccer {
    constructor(ctx) {
      this.ctx = ctx;
      this.team = ctx.mode === 'team';
      this.four = !this.team && ctx.players.length >= 3;
      this.t = 0;
      this.gt = 0;
      this.limit = (this.four ? { short: 150, normal: 210, long: 330 } : { short: 120, normal: 180, long: 300 })[ctx.len] || (this.four ? 210 : 180);
      this.need = { short: 3, normal: 5, long: 8 }[ctx.len] || 5;
      this.golden = false;
      this.state = 'play';
      this.stateT = 0;
      this.goalsBy = {};
      ctx.players.forEach((p) => (this.goalsBy[p.slot] = 0));
      if (this.four) this.setupFour();
      else this.setupTwo();
      this.ball = { x: this.cx, y: this.cy, vx: 0, vy: 0, spin: 0, last: null, lastT: -9 };
      this.ps = ctx.players.map((p) => ({ p, x: 0, y: 0, vx: 0, vy: 0, kickCD: 0, dashCD: 0, face: 0, kickAnim: 0, out: false, anim: { dir: 'down' }, dashT: 0 }));
      this.kickoff();
      this.bgc = document.createElement('canvas');
      this.bgc.width = W;
      this.bgc.height = H;
      this.renderField(this.bgc.getContext('2d'));
    }
    setupTwo() {
      const L = 160, T = 170, R = 1760, B = 1030;
      this.box = { L, T, R, B };
      this.cx = (L + R) / 2;
      this.cy = (T + B) / 2;
      const ga = this.cy - 140, gb = this.cy + 140;
      this.goalSpec = { left: { a: ga, b: gb, d: 70 }, right: { a: ga, b: gb, d: 70 } };
      this.segs = buildArena(L, T, R, B, 50, this.goalSpec);
      if (this.team) {
        this.score = { A: 0, B: 0 };
        this.goals = [{ side: 'left', owner: 'A' }, { side: 'right', owner: 'B' }];
      } else {
        this.score = {};
        this.ctx.players.forEach((p) => (this.score[p.slot] = 0));
        this.goals = [{ side: 'left', owner: this.ctx.players[0].slot }, { side: 'right', owner: this.ctx.players[1] ? this.ctx.players[1].slot : -1 }];
      }
    }
    setupFour() {
      const S = 860, L = 960 - S / 2, T = 180, R = 960 + S / 2, B = T + S;
      this.box = { L, T, R, B };
      this.cx = 960;
      this.cy = T + S / 2;
      const sides = ['left', 'right', 'top', 'bottom'];
      this.goalSpec = {};
      this.goals = [];
      this.lives = {};
      this.elimOrder = [];
      this.ctx.players.forEach((p, i) => {
        const s = sides[i];
        const mid = s === 'left' || s === 'right' ? this.cy : this.cx;
        this.goalSpec[s] = { a: mid - 120, b: mid + 120, d: 60 };
        this.goals.push({ side: s, owner: p.slot });
        this.lives[p.slot] = this.need;
      });
      this.rebuildSegs();
    }
    rebuildSegs() {
      const { L, T, R, B } = this.box;
      this.segs = buildArena(L, T, R, B, 60, this.goalSpec);
      for (const gl of this.goals) {
        if (!gl.closed) continue;
        const s = this.goalSpec[gl.side];
        if (gl.side === 'left') this.segs.push([L, s.a, L, s.b]);
        if (gl.side === 'right') this.segs.push([R, s.a, R, s.b]);
        if (gl.side === 'top') this.segs.push([s.a, T, s.b, T]);
        if (gl.side === 'bottom') this.segs.push([s.a, B, s.b, B]);
      }
    }
    spawnFor(o, i) {
      const { L, T, R, B } = this.box;
      if (this.four) {
        const s = this.goals.find((gl) => gl.owner === o.p.slot).side;
        if (s === 'left') return [L + 150, this.cy];
        if (s === 'right') return [R - 150, this.cy];
        if (s === 'top') return [this.cx, T + 150];
        return [this.cx, B - 150];
      }
      if (this.team) {
        const tm = this.ctx.teams.find((t) => t.id === o.p.team);
        const idx = tm.members.findIndex((m) => m.slot === o.p.slot);
        const n = tm.members.length;
        const x = o.p.team === 'A' ? L + 300 + idx * 120 : R - 300 - idx * 120;
        const y = n === 1 ? this.cy : this.cy + (idx === 0 ? -170 : 170);
        return [x, y];
      }
      return i === 0 ? [L + 320, this.cy] : [R - 320, this.cy];
    }
    kickoff() {
      this.ball.x = this.cx;
      this.ball.y = this.cy;
      this.ball.vx = this.ball.vy = 0;
      this.ball.last = null;
      this.ball.kicker = null;
      this.ps.forEach((o, i) => {
        const [x, y] = this.spawnFor(o, i);
        o.x = x; o.y = y; o.vx = o.vy = 0;
        o.face = Math.atan2(this.cy - y, this.cx - x);
      });
    }
    idle(dt) { this.gt += dt; }

    collideSegs(o, r, e) {
      for (const s of this.segs) {
        const [qx, qy] = U.closestOnSeg(o.x, o.y, s[0], s[1], s[2], s[3]);
        let dx = o.x - qx, dy = o.y - qy;
        const d = Math.hypot(dx, dy);
        if (d < r) {
          if (d < 0.0001) { dx = 0; dy = -1; } else { dx /= d; dy /= d; }
          o.x = qx + dx * r;
          o.y = qy + dy * r;
          const vn = o.vx * dx + o.vy * dy;
          if (vn < 0) {
            o.vx -= (1 + e) * vn * dx;
            o.vy -= (1 + e) * vn * dy;
            if (o === this.ball && vn < -250) A.play('bump', { p: 1.6, pan: (o.x - 960) / 900 });
          }
        }
      }
    }
    circle(a, b, ra, rb, ma, mb, e) {
      let dx = b.x - a.x, dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      const min = ra + rb;
      if (d >= min) return 0;
      if (d < 0.001) { dx = 1; dy = 0; d = 1; }
      const nx = dx / d, ny = dy / d, ov = min - d;
      a.x -= nx * ov * (mb / (ma + mb)); a.y -= ny * ov * (mb / (ma + mb));
      b.x += nx * ov * (ma / (ma + mb)); b.y += ny * ov * (ma / (ma + mb));
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const j = (-(1 + e) * rel) / (1 / ma + 1 / mb);
        a.vx -= (j / ma) * nx; a.vy -= (j / ma) * ny;
        b.vx += (j / mb) * nx; b.vy += (j / mb) * ny;
      }
      return -rel;
    }

    update(dt) {
      this.gt += dt;
      if (this.state === 'goal') {
        this.stateT -= dt;
        this.sim(dt, false);
        if (this.stateT <= 0) {
          if (this.pendingEnd) { this.finish(); return; }
          this.state = 'play';
          this.kickoff();
          A.play('whistle');
        }
        return;
      }
      if (this.state === 'over') return;
      this.t += dt;
      if (!this.golden && this.t >= this.limit) {
        if (this.four) { this.finish(); return; }
        const sc = Object.values(this.score);
        if (sc[0] === sc[1]) {
          this.golden = true;
          this.goldenT = 60;
          A.play('whistle');
          FX.float('Altın Gol: sıradaki golü atan kazanır', W / 2, H / 2, { size: 50, color: '#ffc83d', life: 2.5, vy: -20 });
        } else { this.finish(); return; }
      }
      if (this.golden) {
        this.goldenT -= dt;
        if (this.goldenT <= 0) { this.finish(); return; }
      }
      this.sim(dt, true);
    }

    sim(dt, control) {
      const n = 3, h = dt / n;
      const active = this.ps.filter((o) => !o.out);
      for (const o of active) {
        if (o.kickCD > 0) o.kickCD -= dt;
        if (o.dashCD > 0) o.dashCD -= dt;
        if (o.kickAnim > 0) o.kickAnim -= dt;
        const c = o.p.in;
        const ix = control ? c.x : 0, iy = control ? c.y : 0;
        const k = Math.min(1, 9 * dt);
        o.vx += (ix * 470 - o.vx) * k;
        o.vy += (iy * 470 - o.vy) * k;
        if (Math.hypot(ix, iy) > 0.2) o.face = Math.atan2(iy, ix);
        if (o.dashT > 0) o.dashT -= dt;
        C.step(o.anim, o.vx, o.vy, dt, 470, o.face);
        if (o.anim.stepped && control) A.play('step', { surface: 'grass', v: 0.35, key: 'f' + o.p.slot, gap: 0.1 });
        if (!control) continue;
        if (c.pressed('b') && o.dashCD <= 0) {
          o.vx += Math.cos(o.face) * 760;
          o.vy += Math.sin(o.face) * 760;
          o.dashCD = 1.3;
          o.dashT = 0.3;
          A.play('dash', { pan: (o.x - 960) / 900, p: 1.1 });
          FX.burst(o.x, o.y, { n: 8, color: ['#fff', o.p.color], speed: [60, 200], angle: o.face + Math.PI, spread: 1, size: 5 });
        }
        if (c.pressed('a') && o.kickCD <= 0) {
          o.kickCD = 0.25;
          o.kickAnim = 0.18;
          const b = this.ball;
          const d = Math.hypot(b.x - o.x, b.y - o.y);
          if (d - PR - BR < 34) {
            const nx = (b.x - o.x) / (d || 1), ny = (b.y - o.y) / (d || 1);
            b.vx = nx * 1180 + o.vx * 0.4;
            b.vy = ny * 1180 + o.vy * 0.4;
            b.last = o.p.slot;
            b.lastT = this.t;
            b.kicker = o.p.slot;
            b.kickT = this.t;
            A.play('kick', { pan: (b.x - 960) / 900 });
            FX.ring(b.x, b.y, { color: '#fff', r1: 70, w: 6, life: 0.3 });
            FX.burst(b.x, b.y, { n: 10, color: ['#fff', '#c7f9cc'], speed: [100, 300], angle: Math.atan2(ny, nx) + Math.PI, spread: 1.4, size: 4 });
            I.rumble(o.p.device, 0.4, 70);
          } else A.play('whoosh', { pan: (o.x - 960) / 900 });
        }
      }
      for (let s = 0; s < n; s++) {
        for (const o of active) {
          o.x += o.vx * h;
          o.y += o.vy * h;
        }
        const b = this.ball;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.spin += (Math.hypot(b.vx, b.vy) * h) / BR;
        for (let i = 0; i < active.length; i++) for (let j = i + 1; j < active.length; j++) this.circle(active[i], active[j], PR, PR, PM, PM, 0.4);
        for (const o of active) {
          const rel = this.circle(o, b, PR, BR, PM, BM, 0.55);
          if (rel > 0) {
            b.last = o.p.slot;
            b.lastT = this.t;
            if (rel > 300) A.play('kick', { p: 1.3, pan: (b.x - 960) / 900 });
          }
          this.collideSegs(o, PR, 0.2);
        }
        this.collideSegs(b, BR, 0.82);
      }
      const b = this.ball;
      const k = Math.exp(-(control ? 0.55 : 3) * dt);
      b.vx *= k;
      b.vy *= k;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 1700) { b.vx *= 1700 / sp; b.vy *= 1700 / sp; }
      if (sp > 700 && Math.random() < 0.4) FX.burst(b.x, b.y, { n: 1, color: 'rgba(255,255,255,0.6)', speed: [0, 20], size: 6, life: [0.2, 0.3] });
      if (control) this.checkGoal();
      // güvenlik: top arenadan kaçarsa ortaya
      const { L, T, R, B } = this.box;
      if (b.x < L - 120 || b.x > R + 120 || b.y < T - 120 || b.y > B + 120 || !isFinite(b.x) || !isFinite(b.y)) {
        b.x = this.cx; b.y = this.cy; b.vx = b.vy = 0;
      }
      for (const o of active) {
        if (o.x < L - 80 || o.x > R + 80 || o.y < T - 80 || o.y > B + 80 || !isFinite(o.x)) {
          const [x, y] = this.spawnFor(o, this.ps.indexOf(o));
          o.x = x; o.y = y; o.vx = o.vy = 0;
        }
      }
    }

    checkGoal() {
      const b = this.ball, { L, T, R, B } = this.box;
      for (const gl of this.goals) {
        if (gl.closed) continue;
        const s = this.goalSpec[gl.side];
        let inside = false;
        if (gl.side === 'left') inside = b.x < L - BR * 0.8 && b.y > s.a && b.y < s.b;
        if (gl.side === 'right') inside = b.x > R + BR * 0.8 && b.y > s.a && b.y < s.b;
        if (gl.side === 'top') inside = b.y < T - BR * 0.8 && b.x > s.a && b.x < s.b;
        if (gl.side === 'bottom') inside = b.y > B + BR * 0.8 && b.x > s.a && b.x < s.b;
        if (inside) { this.goal(gl); return; }
      }
    }

    goal(gl) {
      const b = this.ball;
      let scorer = b.last != null ? this.ctx.players.find((p) => p.slot === b.last) : null;
      // rakibin şutu kendi oyuncusundan sekerek girdiyse gol şutu çekenin
      const ownSide = (p) => (this.team ? p.team === gl.owner : p.slot === gl.owner);
      const kicker = b.kicker != null && this.t - b.kickT < 1.5 ? this.ctx.players.find((p) => p.slot === b.kicker) : null;
      if (scorer && ownSide(scorer) && kicker && !ownSide(kicker)) scorer = kicker;
      let title = 'Gol', color = '#ffc83d', sub = '';
      if (this.team) {
        const other = gl.owner === 'A' ? 'B' : 'A';
        this.score[other]++;
        const tm = this.ctx.teams.find((t) => t.id === other);
        color = tm.color;
        const own = scorer && scorer.team === gl.owner;
        if (scorer && !own) this.goalsBy[scorer.slot]++;
        sub = (scorer ? (own ? scorer.name + ' kendi kalesine attı · ' : 'Atan: ' + scorer.name + ' · ') : '') + tm.name + ' ' + this.score.A + '-' + this.score.B;
        if (this.score[other] >= this.need || this.golden) this.pendingEnd = true;
      } else if (!this.four) {
        const other = this.ctx.players.find((p) => p.slot !== gl.owner);
        if (other) {
          this.score[other.slot]++;
          color = other.color;
          if (scorer && scorer.slot === other.slot) this.goalsBy[other.slot]++;
          sub = 'Atan: ' + other.name;
          if (this.score[other.slot] >= this.need || this.golden) this.pendingEnd = true;
        }
      } else {
        this.lives[gl.owner]--;
        const victim = this.ctx.players.find((p) => p.slot === gl.owner);
        if (scorer && scorer.slot !== gl.owner) {
          this.goalsBy[scorer.slot]++;
          color = scorer.color;
          sub = 'Atan: ' + scorer.name + ' · Yiyen: ' + victim.name;
        } else sub = victim.name + ' kendi kalesine attı';
        if (this.lives[gl.owner] <= 0) {
          gl.closed = true;
          this.elimOrder.push(gl.owner);
          const o = this.ps.find((x) => x.p.slot === gl.owner);
          o.out = true;
          FX.burst(o.x, o.y, { n: 30, color: [o.p.color, '#fff'], speed: [100, 400], size: 6 });
          sub += ' · ' + victim.name + ' elendi';
          this.rebuildSegs();
          if (this.ps.filter((x) => !x.out).length <= 1) this.pendingEnd = true;
        }
      }
      this.state = 'goal';
      this.stateT = 2.3;
      this.goalTitle = title;
      this.goalSub = sub;
      this.goalColor = color;
      A.play('goal');
      FX.shake(14);
      for (let i = 0; i < 4; i++) FX.burst(b.x, b.y, { n: 30, color: [color, '#fff', '#ffd166'], speed: [200, 700], size: 8, shape: 's', g: 400, life: [1, 1.8] });
      FX.ring(b.x, b.y, { color, r1: 300, w: 14, life: 0.7 });
      this.ctx.players.forEach((p) => I.rumble(p.device, 0.6, 300));
    }

    finish() {
      if (this.state === 'over') return;
      this.state = 'over';
      const scores = {}, display = {};
      if (this.four) {
        this.ctx.players.forEach((p) => {
          const el = this.elimOrder.indexOf(p.slot);
          scores[p.slot] = (el < 0 ? 1000 + this.lives[p.slot] * 100 : el * 100) + this.goalsBy[p.slot];
          display[p.slot] = (el < 0 ? this.lives[p.slot] + ' can kaldı' : 'Elendi') + ' · ' + this.goalsBy[p.slot] + ' gol';
        });
        this.ctx.end({ scores, display });
      } else if (this.team) {
        this.ctx.players.forEach((p) => {
          scores[p.slot] = this.score[p.team] * 100 + this.goalsBy[p.slot];
          display[p.slot] = this.goalsBy[p.slot] + ' gol';
        });
        const td = {};
        for (const k in this.score) td[k] = this.score.A + ' - ' + this.score.B;
        this.ctx.end({ scores, display, teamScores: Object.assign({}, this.score), teamDisplay: { A: String(this.score.A), B: String(this.score.B) } });
      } else {
        this.ctx.players.forEach((p) => {
          scores[p.slot] = this.score[p.slot];
          display[p.slot] = this.score[p.slot] + ' gol';
        });
        this.ctx.end({ scores, display });
      }
    }

    drawBall(g, b) {
      g.beginPath();
      g.ellipse(b.x + 5, b.y + 8, BR, BR * 0.7, 0, 0, 6.28);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fill();
      g.save();
      g.translate(b.x, b.y);
      g.beginPath();
      g.arc(0, 0, BR, 0, 6.28);
      g.fillStyle = '#fff';
      g.fill();
      g.clip();
      g.rotate(b.spin * 0.6);
      g.fillStyle = '#222';
      const off = (b.spin * 8) % (BR * 2);
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        const px = i * BR * 1.1 + off - BR;
        g.moveTo(px, -6); g.lineTo(px + 7, -1); g.lineTo(px + 4, 7); g.lineTo(px - 4, 7); g.lineTo(px - 7, -1);
        g.closePath();
        g.fill();
      }
      g.restore();
      g.beginPath();
      g.arc(b.x, b.y, BR, 0, 6.28);
      g.lineWidth = 3;
      g.strokeStyle = INK;
      g.stroke();
      g.beginPath();
      g.arc(b.x - 7, b.y - 8, 6, 0, 6.28);
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.fill();
    }

    renderField(g) {
      const { L, T, R, B } = this.box;
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0e1a2b');
      bg.addColorStop(1, '#152238');
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      // seyirciler
      const cols = ['#ff4d6d', '#3a86ff', '#ffd166', '#06d6a0', '#ffffff', '#9b5de5', '#ff8c42'];
      for (let i = 0; i < 1400; i++) {
        const x = Math.random() * W, y = Math.random() * H;
        if (x > L - 110 && x < R + 110 && y > T - 110 && y < B + 110) continue;
        g.fillStyle = U.rgba(U.pick(cols), 0.35);
        g.beginPath();
        g.arc(x, y, U.rand(3, 6), 0, 6.28);
        g.fill();
      }
      // çim
      g.save();
      g.beginPath();
      this.segs.forEach((s, i) => (i === 0 ? g.moveTo(s[0], s[1]) : g.lineTo(s[0], s[1])));
      g.closePath();
      g.fillStyle = '#2d8a3e';
      g.fill();
      g.clip();
      const stripes = 12;
      if (this.four) {
        for (let i = 0; i < stripes; i++) {
          g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
          g.fillRect(L - 80 + i * ((R - L + 160) / stripes), T - 80, (R - L + 160) / stripes, B - T + 160);
        }
      } else {
        for (let i = 0; i < stripes; i++) {
          g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
          g.fillRect(L + i * ((R - L) / stripes), T - 80, (R - L) / stripes, B - T + 160);
        }
      }
      g.restore();
      // ağlar
      for (const gl of this.goals) {
        const s = this.goalSpec[gl.side];
        let x, y, w, h;
        if (gl.side === 'left') { x = L - s.d; y = s.a; w = s.d; h = s.b - s.a; }
        if (gl.side === 'right') { x = R; y = s.a; w = s.d; h = s.b - s.a; }
        if (gl.side === 'top') { x = s.a; y = T - s.d; w = s.b - s.a; h = s.d; }
        if (gl.side === 'bottom') { x = s.a; y = B; w = s.b - s.a; h = s.d; }
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x, y, w, h);
        g.strokeStyle = 'rgba(255,255,255,0.35)';
        g.lineWidth = 1.5;
        g.beginPath();
        for (let i = 0; i <= w; i += 14) { g.moveTo(x + i, y); g.lineTo(x + i, y + h); }
        for (let i = 0; i <= h; i += 14) { g.moveTo(x, y + i); g.lineTo(x + w, y + i); }
        g.stroke();
        const owner = this.team ? this.ctx.teams.find((t) => t.id === gl.owner) : this.ctx.players.find((p) => p.slot === gl.owner);
        if (owner) {
          g.fillStyle = U.rgba(owner.color, 0.35);
          g.fillRect(x, y, w, h);
        }
      }
      // çizgiler
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = 5;
      g.beginPath();
      this.segs.forEach((s) => { g.moveTo(s[0], s[1]); g.lineTo(s[2], s[3]); });
      g.stroke();
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      g.beginPath();
      g.arc(this.cx, this.cy, 120, 0, 6.28);
      g.stroke();
      g.beginPath();
      g.arc(this.cx, this.cy, 8, 0, 6.28);
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.fill();
      if (!this.four) {
        g.beginPath();
        g.moveTo(this.cx, T); g.lineTo(this.cx, B);
        g.strokeRect(L, this.cy - 230, 200, 460);
        g.strokeRect(R - 200, this.cy - 230, 200, 460);
        g.stroke();
      } else {
        g.beginPath();
        g.moveTo(L + 60, T + 60); g.lineTo(R - 60, B - 60);
        g.moveTo(R - 60, T + 60); g.lineTo(L + 60, B - 60);
        g.globalAlpha = 0.3;
        g.stroke();
        g.globalAlpha = 1;
      }
      // direkler
      for (const gl of this.goals) {
        const s = this.goalSpec[gl.side];
        const pts = gl.side === 'left' ? [[L, s.a], [L, s.b]] : gl.side === 'right' ? [[R, s.a], [R, s.b]] : gl.side === 'top' ? [[s.a, T], [s.b, T]] : [[s.a, B], [s.b, B]];
        pts.forEach(([x, y]) => {
          g.beginPath();
          g.arc(x, y, 9, 0, 6.28);
          g.fillStyle = '#fff';
          g.fill();
        });
      }
    }

    draw(g) {
      g.drawImage(this.bgc, 0, 0);
      const { L, T, R, B } = this.box;
      // kapanan kaleler
      if (this.four) {
        for (const gl of this.goals) {
          if (!gl.closed) continue;
          const s = this.goalSpec[gl.side];
          g.strokeStyle = '#8d99ae';
          g.lineWidth = 16;
          g.beginPath();
          if (gl.side === 'left') { g.moveTo(L, s.a); g.lineTo(L, s.b); }
          if (gl.side === 'right') { g.moveTo(R, s.a); g.lineTo(R, s.b); }
          if (gl.side === 'top') { g.moveTo(s.a, T); g.lineTo(s.b, T); }
          if (gl.side === 'bottom') { g.moveTo(s.a, B); g.lineTo(s.b, B); }
          g.stroke();
        }
      }
      const b = this.ball;
      // oyuncular ve top derinliğe göre sıralanır
      const ents = this.ps.filter((o) => !o.out).map((o) => ({ y: o.y + PR * 0.5, o }));
      ents.push({ y: b.y + BR, ball: true });
      ents.sort((a, c) => a.y - c.y);
      for (const e of ents) {
        if (e.ball) { this.drawBall(g, b); continue; }
        const o = e.o;
        const opts = C.opts(o.anim, { seed: o.p.slot * 1.7 });
        if (o.dashT > 0) { opts.run = 1; opts.expr = 'focus'; }
        if (o.kickAnim > 0) { opts.lean = (o.anim.dir === 'left' ? -1 : 1) * 0.25; opts.squash = 0.9; opts.expr = 'angry'; }
        C.draw(g, o.x, o.y + PR * 0.55, 100, o.p.look, opts);
        const ty = o.y - 62;
        const col = o.p.teamColor || o.p.color;
        g.font = FX.font(18, 800, true);
        const nw = g.measureText(o.p.name).width + 18;
        FX.rr(g, o.x - nw / 2, ty - 12, nw, 24, 12); g.fillStyle = col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        FX.text(g, o.p.name, o.x, ty, 18, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
      }
      FX.draw(g);
      // HUD
      const rem = this.golden ? this.goldenT : this.limit - this.t;
      if (this.team) {
        const [ta, tb] = this.ctx.teams;
        FX.panel(g, W / 2 - 430, 20, 860, 110, 28, 'rgba(10,8,30,0.75)');
        FX.text(g, FX.fit(g, ta.name, 30, 300), W / 2 - 170, 58, 30, ta.color, { align: 'right' });
        FX.text(g, FX.fit(g, tb.name, 30, 300), W / 2 + 170, 58, 30, tb.color, { align: 'left' });
        FX.text(g, this.score.A + ' : ' + this.score.B, W / 2, 62, 62, '#fff');
        FX.text(g, (this.golden ? 'Altın Gol · ' : '') + U.fmtTime(rem), W / 2, 108, 26, this.golden ? '#ffc83d' : 'rgba(244,236,220,0.8)', { body: true, weight: 700, shadow: false });
      } else if (!this.four) {
        const [p0, p1] = this.ctx.players;
        FX.panel(g, W / 2 - 430, 20, 860, 110, 28, 'rgba(10,8,30,0.75)');
        FX.text(g, p0.name, W / 2 - 170, 58, 30, p0.color, { align: 'right' });
        if (p1) FX.text(g, p1.name, W / 2 + 170, 58, 30, p1.color, { align: 'left' });
        FX.text(g, this.score[p0.slot] + ' : ' + (p1 ? this.score[p1.slot] : 0), W / 2, 62, 62, '#fff');
        FX.text(g, (this.golden ? 'Altın Gol · ' : '') + U.fmtTime(rem), W / 2, 108, 26, this.golden ? '#ffc83d' : 'rgba(244,236,220,0.8)', { body: true, weight: 700, shadow: false });
      } else {
        const pos = [[20, 480], [W - 300, 480], [20, 40], [W - 300, 40]];
        this.ps.forEach((o, i) => {
          const [x, y] = pos[i];
          FX.card(g, { p: o.p, value: this.goalsBy[o.p.slot], sub: o.out ? 'Elendi' : Math.max(0, this.lives[o.p.slot]) + ' can · ' + this.goalsBy[o.p.slot] + ' gol', dead: o.out }, x, y, 280, 96);
        });
        FX.text(g, U.fmtTime(rem), W / 2, 60, 40, '#f4ecdc', { stroke: INK, sw: 6, shadow: false });
        const sides = { left: 'Sol', right: 'Sağ', top: 'Üst', bottom: 'Alt' };
        this.goals.forEach((gl, i) => {
          const p = this.ctx.players.find((q) => q.slot === gl.owner);
          const [x, y] = pos[i];
          FX.text(g, 'Kalesi: ' + sides[gl.side], x + 140, y + 118, 20, 'rgba(255,255,255,0.7)', { weight: 700 });
        });
      }
      if (this.state === 'goal') FX.banner(g, this.goalTitle, this.goalSub, this.goalColor, (2.3 - this.stateT) * 3);
    }
  }

  FG.Games.add({
    id: 'soccer',
    name: 'Dört Kale',
    icon: '',
    color: '#2a9d8f',
    color2: '#14532d',
    tag: 'Spor',
    desc: 'Takım modunda ikiye iki futbol. Herkes kendine modunda her oyuncunun bir kalesi var: kaleni koru, başkasının kalesine at. Canı biten elenir.',
    rules: [
      'Topa yakınken Aksiyon ile şut çek. Koşarken vurursan top daha hızlı gider.',
      'Geri tuşu kısa bir atılma yapar. Topu kapmak ya da rakibin önünü kesmek için kullan.',
      'Süre bittiğinde berabereyse altın gol oynanır, ilk golü atan kazanır.',
      'Dört kaleli arenada her yediğin gol bir can götürür. Canı biten oyuncunun kalesi kapanır.',
    ],
    lengths: { short: '3 gol · 2 dk', normal: '5 gol · 3 dk', long: '8 gol · 5 dk' },
    controls: [['move', 'Koş'], ['a', 'Şut Çek'], ['b', 'Atıl']],
    modes: { ffa: 'Üç ve dört kişide herkesin kendi kalesi ve canı var', team: 'Hedef gole ilk ulaşan takım kazanır, berabere biterse altın gol' },
    minPlayers: 2,
    music: 'upbeat',
    create: (ctx) => new Soccer(ctx),
  });
})();
