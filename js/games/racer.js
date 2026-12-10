/* Mini Ralli: tepeden görünen kart yarışı */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const INK = '#1b1e2e';
  const dirOf = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) * 0.8 ? (c > 0 ? 'right' : 'left') : (s > 0 ? 'down' : 'up'); };
  const W = 1920, H = 1080, TW = 210, HALF = TW / 2, N = 720, CR = 26, FIN_WAIT = 20;
  const LEN = { short: { laps: 2, races: 2 }, normal: { laps: 3, races: 3 }, long: { laps: 4, races: 5 } };
  const TRACKS = [
    { name: 'Çılgın Oval', pts: [[300, 290], [960, 210], [1620, 290], [1770, 560], [1610, 860], [1200, 900], [960, 720], [720, 900], [310, 860], [150, 570]] },
    { name: 'Dalgalı Yol', pts: [[260, 270], [700, 210], [930, 450], [1140, 220], [1660, 270], [1770, 620], [1500, 900], [1000, 790], [520, 930], [170, 690]] },
    { name: 'Dağ Virajı', pts: [[230, 560], [400, 240], [800, 280], [1010, 480], [1250, 250], [1690, 300], [1740, 760], [1320, 920], [900, 850], [480, 920]] },
    { name: 'Kıyı Yolu', pts: [[300, 260], [800, 230], [1100, 330], [1500, 225], [1760, 420], [1700, 720], [1450, 900], [1050, 800], [700, 925], [300, 870], [160, 560]] },
    { name: 'Çam Ormanı', pts: [[250, 300], [620, 220], [900, 400], [1180, 235], [1640, 265], [1765, 520], [1500, 650], [1720, 870], [1250, 925], [860, 790], [480, 930], [170, 700]] },
  ];

  function buildTrack(pts) {
    const raw = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      for (let k = 0; k < 80; k++) {
        const t = k / 80, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        raw.push([x, y]);
      }
    }
    const cum = [0];
    for (let i = 1; i <= raw.length; i++) {
      const a = raw[i - 1], b = raw[i % raw.length];
      cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = cum[cum.length - 1];
    const tr = { x: new Float32Array(N), y: new Float32Array(N), tx: new Float32Array(N), ty: new Float32Array(N), len: total };
    let j = 0;
    for (let i = 0; i < N; i++) {
      const d = (i / N) * total;
      while (j < raw.length - 1 && cum[j + 1] < d) j++;
      const a = raw[j], b = raw[(j + 1) % raw.length];
      const seg = cum[j + 1] - cum[j] || 1;
      const t = (d - cum[j]) / seg;
      tr.x[i] = a[0] + (b[0] - a[0]) * t;
      tr.y[i] = a[1] + (b[1] - a[1]) * t;
    }
    for (let i = 0; i < N; i++) {
      const a = (i - 1 + N) % N, b = (i + 1) % N;
      const dx = tr.x[b] - tr.x[a], dy = tr.y[b] - tr.y[a];
      const l = Math.hypot(dx, dy) || 1;
      tr.tx[i] = dx / l;
      tr.ty[i] = dy / l;
    }
    return tr;
  }

  class Racer {
    constructor(ctx) {
      this.ctx = ctx;
      const cfg = LEN[ctx.len] || LEN.normal;
      this.laps = cfg.laps;
      this.races = cfg.races;
      this.order = U.shuffle(TRACKS.map((_, i) => i)).slice(0, this.races);
      this.pads = [Math.floor(N * 0.28), Math.floor(N * 0.62), Math.floor(N * 0.86)];
      this.pts = {};
      this.tot = {};
      ctx.players.forEach((p) => { this.pts[p.slot] = 0; this.tot[p.slot] = 0; });
      this.gt = 0;
      this.done = false;
      this.bg = document.createElement('canvas');
      this.bg.width = W;
      this.bg.height = H;
      this.skid = document.createElement('canvas');
      this.skid.width = W;
      this.skid.height = H;
      this.sg = this.skid.getContext('2d');
      this.startRace(0);
      this.phase = 'race';
    }
    startRace(i) {
      this.raceI = i;
      this.trackDef = TRACKS[this.order[i]];
      this.tr = buildTrack(this.trackDef.pts);
      this.renderTrack(this.bg.getContext('2d'));
      this.sg.clearRect(0, 0, W, H);
      this.t = 0;
      this.finishOrder = [];
      this.firstFinishT = -1;
      this.phase = 'count';
      this.cd = 3;
      this.beep = 4;
      this.cars = this.ctx.players.map((p, k) => {
        const row = Math.floor(k / 2), col = k % 2;
        const idx = (N - 14 - row * 18) % N;
        const lat = col ? 44 : -44;
        const nx = -this.tr.ty[idx], ny = this.tr.tx[idx];
        return {
          p, x: this.tr.x[idx] + nx * lat, y: this.tr.y[idx] + ny * lat, a: Math.atan2(this.tr.ty[idx], this.tr.tx[idx]),
          vx: 0, vy: 0, idx, prog: idx - N, lap: 1, finished: false, finishT: 0, padCD: 0, off: false, wrongT: 0, back: 0,
          rl: null, rr: null, steer: 0, place: k + 1, bumpCD: 0, gain: 0,
        };
      });
    }
    nearest(x, y) {
      const tr = this.tr;
      let best = 0, bd = Infinity;
      for (let i = 0; i < N; i += 6) {
        const d = (tr.x[i] - x) ** 2 + (tr.y[i] - y) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      for (let k = -6; k <= 6; k++) {
        const i = (best + k + N) % N;
        const d = (tr.x[i] - x) ** 2 + (tr.y[i] - y) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      return [best, Math.sqrt(bd)];
    }
    renderTrack(g) {
      const tr = this.tr;
      g.fillStyle = '#3d9a4b';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 4000; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
        g.fillRect(Math.random() * W, Math.random() * H, 3, 3);
      }
      const path = () => {
        g.beginPath();
        g.moveTo(tr.x[0], tr.y[0]);
        for (let i = 1; i < N; i++) g.lineTo(tr.x[i], tr.y[i]);
        g.closePath();
      };
      g.lineJoin = 'round';
      g.lineCap = 'round';
      path();
      g.strokeStyle = '#d9c28f';
      g.lineWidth = TW + 80;
      g.stroke();
      g.strokeStyle = '#fff';
      g.lineWidth = TW + 26;
      g.stroke();
      g.setLineDash([26, 26]);
      g.strokeStyle = '#e63946';
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = '#474b55';
      g.lineWidth = TW;
      g.stroke();
      g.strokeStyle = '#4f535e';
      g.lineWidth = TW - 30;
      g.stroke();
      g.setLineDash([34, 30]);
      g.strokeStyle = 'rgba(255,255,255,0.45)';
      g.lineWidth = 4;
      g.stroke();
      g.setLineDash([]);
      // ağaçlar
      const rnd = U.rng(42);
      for (let k = 0; k < 220; k++) {
        const x = rnd() * W, y = rnd() * H;
        const [, d] = this.nearest(x, y);
        if (d < HALF + 90) continue;
        const r = 16 + rnd() * 18;
        g.fillStyle = 'rgba(0,0,0,0.2)';
        g.beginPath(); g.arc(x + 8, y + 10, r, 0, 6.28); g.fill();
        g.fillStyle = rnd() < 0.5 ? '#2b7a3a' : '#23663a';
        g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, 6.28); g.fill();
      }
      // başlangıç çizgisi
      const i0 = 0, nx = -tr.ty[i0], ny = tr.tx[i0];
      const sq = 15;
      for (let row = 0; row < 2; row++) {
        for (let k = -7; k < 7; k++) {
          g.fillStyle = (k + row) % 2 ? '#111' : '#fff';
          const cx = tr.x[i0] + nx * (k * sq + sq / 2) + tr.tx[i0] * (row * sq), cy = tr.y[i0] + ny * (k * sq + sq / 2) + tr.ty[i0] * (row * sq);
          g.save();
          g.translate(cx, cy);
          g.rotate(Math.atan2(tr.ty[i0], tr.tx[i0]));
          g.fillRect(-sq / 2, -sq / 2, sq, sq);
          g.restore();
        }
      }
      // hız rampaları
      for (const pi of this.pads) {
        for (let k = -2; k <= 2; k++) {
          const i = (pi + k * 4 + N) % N;
          g.save();
          g.translate(tr.x[i], tr.y[i]);
          g.rotate(Math.atan2(tr.ty[i], tr.tx[i]));
          g.fillStyle = 'rgba(255,209,102,0.9)';
          g.beginPath();
          g.moveTo(10, 0); g.lineTo(-8, -40); g.lineTo(-18, -40); g.lineTo(0, 0); g.lineTo(-18, 40); g.lineTo(-8, 40);
          g.closePath();
          g.fill();
          g.restore();
        }
      }
      FX.text(g, this.trackDef.name, W - 30, H - 30, 26, 'rgba(255,255,255,0.8)', { align: 'right', stroke: INK, sw: 5, shadow: false });
    }
    idle(dt) { this.gt += dt; }

    update(dt) {
      this.gt += dt;
      if (this.done) return;
      if (this.phase === 'inter') {
        this.interT -= dt;
        for (const c of this.cars) {
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          const k = Math.exp(-2.5 * dt);
          c.vx *= k;
          c.vy *= k;
        }
        if (this.interT <= 0) {
          if (this.raceI >= this.races - 1) this.finish();
          else this.startRace(this.raceI + 1);
        }
        return;
      }
      if (this.phase === 'count') {
        this.cd -= dt;
        const n = Math.ceil(this.cd);
        if (n < this.beep && n > 0) { this.beep = n; A.play('count'); }
        if (this.cd <= 0) { this.phase = 'race'; A.play('go'); }
        return;
      }
      this.t += dt;
      const tr = this.tr;
      for (const c of this.cars) {
        const inp = c.p.in;
        const fx = Math.cos(c.a), fy = Math.sin(c.a);
        const rx = -fy, ry = fx;
        let vF = c.vx * fx + c.vy * fy;
        let vR = c.vx * rx + c.vy * ry;
        const [ni, dist] = this.nearest(c.x, c.y);
        c.off = dist > HALF + 6;
        const gas = !c.finished && (inp.down('a') || inp.down('up') || inp.down('rt'));
        const brk = !c.finished && (inp.down('b') || inp.down('down') || inp.down('lt'));
        const steerIn = c.finished ? 0 : U.clamp(inp.x, -1, 1);
        const maxF = c.off ? 340 : 700;
        if (gas) vF += (vF < maxF ? 1000 : 0) * dt;
        if (brk) vF -= (vF > 30 ? 1900 : 650) * dt;
        if (vF < -280) vF = -280;
        vF *= Math.exp(-(c.off ? 2.2 : 0.55) * dt);
        if (vF > maxF + 20 && c.padCD <= 0.4) vF = U.damp(vF, maxF, 2.5, dt);
        if (c.finished) vF *= Math.exp(-1.5 * dt);
        const grip = c.off ? 3.2 : 7.5;
        vR *= Math.exp(-grip * dt);
        c.steer = U.damp(c.steer, steerIn, 14, dt);
        const sf = U.clamp(Math.abs(vF) / 230, 0, 1) * Math.sign(vF || 1);
        c.a += c.steer * 2.9 * sf * dt;
        const nfx = Math.cos(c.a), nfy = Math.sin(c.a);
        c.vx = nfx * vF + -nfy * vR;
        c.vy = nfy * vF + nfx * vR;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        // ekran sınırı
        if (c.x < 30) { c.x = 30; c.vx = Math.abs(c.vx) * 0.4; }
        if (c.x > W - 30) { c.x = W - 30; c.vx = -Math.abs(c.vx) * 0.4; }
        if (c.y < 30) { c.y = 30; c.vy = Math.abs(c.vy) * 0.4; }
        if (c.y > H - 30) { c.y = H - 30; c.vy = -Math.abs(c.vy) * 0.4; }
        // hız rampası
        if (c.padCD > 0) c.padCD -= dt;
        for (const pi of this.pads) {
          let d = Math.abs(ni - pi);
          d = Math.min(d, N - d);
          if (d < 10 && dist < 80 && c.padCD <= 0) {
            c.padCD = 1.0;
            const sp = Math.min(1100, Math.max(vF, 300) + 460);
            c.vx = nfx * sp - nfy * vR;
            c.vy = nfy * sp + nfx * vR;
            A.play('boost', { pan: (c.x / W) * 2 - 1 });
            FX.burst(c.x - nfx * 30, c.y - nfy * 30, { n: 18, color: ['#ffd166', '#ff8c42', '#fff'], speed: [100, 300], angle: c.a + Math.PI, spread: 0.8, add: true, size: 6 });
            I.rumble(c.p.device, 0.5, 200);
          }
        }
        // ilerleme
        let delta = ni - c.idx;
        if (delta > N / 2) delta -= N;
        if (delta < -N / 2) delta += N;
        if (Math.abs(delta) <= N * 0.2) {
          c.prog += delta;
          c.idx = ni;
          c.back = c.back * Math.exp(-2 * dt) + delta;
        }
        c.wrongT = c.back < -12 ? c.wrongT + dt : 0;
        const LAPS = this.laps;
        const lap = U.clamp(Math.floor(c.prog / N) + 1, 1, LAPS);
        if (lap > c.lap && !c.finished) {
          c.lap = lap;
          A.play('point', { p: 1.3 });
          FX.float(lap === LAPS ? 'Son Tur' : 'Tur ' + lap, c.x, c.y - 60, { color: lap === LAPS ? '#ff7b6b' : '#ffc83d', size: 34 });
        }
        if (!c.finished && c.prog >= LAPS * N) {
          c.finished = true;
          c.finishT = this.t;
          this.finishOrder.push(c);
          if (this.firstFinishT < 0) this.firstFinishT = this.t;
          A.play(this.finishOrder.length === 1 ? 'win' : 'ready');
          FX.burst(c.x, c.y, { n: 50, color: ['#fff', '#111', c.p.color, '#ffd166'], speed: [150, 500], shape: 's', size: 8, g: 300, life: [0.8, 1.5] });
          FX.float(this.finishOrder.length + '. ' + c.p.name, c.x, c.y - 70, { color: c.p.color, size: 40, life: 2 });
          I.rumble(c.p.device, 0.7, 300);
        }
        // patinaj izleri
        const spd = Math.hypot(c.vx, c.vy);
        const rlx = c.x - nfx * 20 - nfy * 13, rly = c.y - nfy * 20 + nfx * 13;
        const rrx = c.x - nfx * 20 + nfy * 13, rry = c.y - nfy * 20 - nfx * 13;
        if ((Math.abs(vR) > 150 && spd > 220) || (brk && vF > 300)) {
          if (c.rl) {
            this.sg.strokeStyle = 'rgba(20,20,20,0.35)';
            this.sg.lineWidth = 5;
            this.sg.beginPath();
            this.sg.moveTo(c.rl[0], c.rl[1]); this.sg.lineTo(rlx, rly);
            this.sg.moveTo(c.rr[0], c.rr[1]); this.sg.lineTo(rrx, rry);
            this.sg.stroke();
          }
          if (Math.random() < 0.35) FX.burst(rlx, rly, { n: 1, color: 'rgba(230,230,230,0.6)', speed: [10, 50], size: 10, size2: 22, life: [0.4, 0.8], drag: 2 });
          c.rl = [rlx, rly];
          c.rr = [rrx, rry];
        } else c.rl = c.rr = null;
        if (c.off && spd > 150 && Math.random() < 0.3) FX.burst(rlx, rly, { n: 1, color: 'rgba(160,120,60,0.6)', speed: [20, 80], size: 7, life: [0.3, 0.6] });
        if (c.bumpCD > 0) c.bumpCD -= dt;
      }
      // araba çarpışmaları
      for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
        const a = this.cars[i], b = this.cars[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= CR * 2) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        const nx = dx / d, ny = dy / d, ov = CR * 2 - d;
        a.x -= nx * ov / 2; a.y -= ny * ov / 2;
        b.x += nx * ov / 2; b.y += ny * ov / 2;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const jm = (-(1 + 0.5) * rel) / 2;
          a.vx -= jm * nx; a.vy -= jm * ny;
          b.vx += jm * nx; b.vy += jm * ny;
          if (a.bumpCD <= 0 && -rel > 120) {
            a.bumpCD = 0.25;
            A.play('bump', { pan: (a.x / W) * 2 - 1, p: 0.8 });
            FX.burst((a.x + b.x) / 2, (a.y + b.y) / 2, { n: 8, color: ['#fff', '#ffd166'], speed: [80, 220], size: 4 });
            I.rumble(a.p.device, 0.4, 100);
            I.rumble(b.p.device, 0.4, 100);
          }
        }
      }
      // sıralama
      const order = this.cars.slice().sort((a, b) => {
        if (a.finished && b.finished) return a.finishT - b.finishT;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.prog - a.prog;
      });
      order.forEach((c, i) => (c.place = i + 1));
      const allDone = this.cars.every((c) => c.finished);
      const timeout = this.firstFinishT >= 0 && this.t - this.firstFinishT > FIN_WAIT;
      if (allDone || timeout || this.t > 150) this.raceEnd(order);
    }
    raceEnd(order) {
      const n = order.length;
      order.forEach((c, i) => {
        c.gain = n - i;
        this.pts[c.p.slot] += c.gain;
        this.tot[c.p.slot] += c.finished ? c.finishT : this.t + 15;
      });
      this.lastOrder = order;
      this.phase = 'inter';
      this.interT = 4.5;
      A.play('ready');
    }
    finish() {
      if (this.done) return;
      this.done = true;
      const scores = {}, display = {};
      for (const p of this.ctx.players) {
        scores[p.slot] = this.pts[p.slot] * 1000 + Math.max(0, 999 - Math.round(this.tot[p.slot]));
        display[p.slot] = this.pts[p.slot] + ' puan · ' + this.tot[p.slot].toFixed(1) + ' sn';
      }
      const res = { scores, display };
      if (this.ctx.mode === 'team') {
        res.teamScores = {};
        res.teamDisplay = {};
        for (const tm of this.ctx.teams) {
          const v = this.ctx.players.filter((p) => p.team === tm.id).reduce((a, p) => a + this.pts[p.slot], 0);
          res.teamScores[tm.id] = v;
          res.teamDisplay[tm.id] = v + ' puan';
        }
      }
      this.ctx.end(res);
    }

    drawCar(g, c) {
      g.save();
      g.translate(c.x + 5, c.y + 7);
      g.rotate(c.a);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      FX.rr(g, -36, -22, 74, 44, 14);
      g.fill();
      g.restore();
      g.save();
      g.translate(c.x, c.y);
      g.rotate(c.a);
      g.lineJoin = 'round';
      // tekerlekler
      for (const [wx, wy] of [[-22, -21], [-22, 21], [20, -20], [20, 20]]) {
        g.save();
        g.translate(wx, wy);
        if (wx > 0) g.rotate(c.steer * 0.5);
        FX.rr(g, -10, -6, 20, 12, 4);
        g.fillStyle = INK; g.fill();
        g.fillStyle = '#4a4f66'; g.fillRect(-6, -2, 12, 4);
        g.restore();
      }
      // arka kanat
      FX.rr(g, -41, -22, 9, 44, 3);
      g.fillStyle = U.shade(c.p.color, -0.45); g.fill();
      g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
      // gövde: burnu sivri kart şasisi
      g.beginPath();
      g.moveTo(-34, -15); g.lineTo(16, -15); g.quadraticCurveTo(42, -10, 44, 0); g.quadraticCurveTo(42, 10, 16, 15); g.lineTo(-34, 15);
      g.quadraticCurveTo(-38, 0, -34, -15);
      g.closePath();
      g.fillStyle = c.p.color; g.fill();
      g.lineWidth = 3; g.strokeStyle = c.p.teamColor || INK; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.28)';
      FX.rr(g, 2, -3, 34, 6, 3); g.fill();
      g.fillStyle = '#fff3b0';
      g.fillRect(36, -9, 4, 5); g.fillRect(36, 4, 4, 5);
      // koltuk
      g.beginPath(); g.ellipse(-8, 0, 15, 12, 0, 0, 6.28);
      g.fillStyle = INK; g.fill();
      g.restore();
      // sürücü: kokpitten belden yukarısı görünür
      const exprs = c.finished ? (c.place === 1 ? 'win' : 'happy') : c.wrongT > 1 ? 'sad' : c.off ? 'surprise' : c.padCD > 0.6 ? 'happy' : 'focus';
      g.save();
      g.beginPath();
      g.rect(c.x - 50, c.y - 100, 100, 100);
      g.clip();
      C.draw(g, c.x - Math.cos(c.a) * 8, c.y + 18 - Math.sin(c.a) * 6, 56, c.p.look, { dir: dirOf(c.a), noShadow: true, t: this.gt, seed: c.p.slot * 1.7, expr: exprs, lean: Math.cos(c.a) * c.steer * 0.12 });
      g.restore();
      const lab = c.place + '.';
      const by = c.y - 74;
      FX.rr(g, c.x - 18, by - 14, 36, 28, 10); g.fillStyle = c.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      FX.text(g, lab, c.x, by + 1, 20, '#fff', { stroke: INK, sw: 3, shadow: false });
      if (c.wrongT > 1) {
        FG.Art.draw(g, 'warning', c.x - 58, c.y + 52, 26);
        FX.text(g, 'Ters Yön', c.x + 12, c.y + 54, 24, '#ff7b6b', { stroke: INK, sw: 5, shadow: false });
      }
    }

    drawCount(g) {
      const n = Math.max(1, Math.ceil(this.cd));
      const f = this.cd - Math.floor(this.cd);
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(0, 0, W, H);
      FX.text(g, 'Yarış ' + (this.raceI + 1) + ' · ' + this.trackDef.name, W / 2, H / 2 - 150, 60, '#f4ecdc', { stroke: INK, sw: 8, shadow: false });
      g.translate(W / 2, H / 2 + 20);
      const sc = 1 + (1 - f) * 0.5;
      g.scale(sc, sc);
      FX.text(g, String(n), 0, 0, 160, '#ffc83d', { stroke: INK, sw: 14, shadow: false });
      g.restore();
    }
    drawInter(g) {
      const a = U.clamp((4.5 - this.interT) * 3, 0, 1);
      g.save();
      g.globalAlpha = a;
      g.fillStyle = 'rgba(8,6,24,0.6)';
      g.fillRect(0, 0, W, H);
      const last = this.raceI >= this.races - 1;
      FX.text(g, last ? 'Grand Prix Bitti' : 'Yarış ' + (this.raceI + 1) + ' Bitti', W / 2, 250, 72, '#ffc83d', { stroke: INK, sw: 10, shadow: false });
      const list = this.ctx.players.slice().sort((x, y) => this.pts[y.slot] - this.pts[x.slot] || this.tot[x.slot] - this.tot[y.slot]);
      list.forEach((p, i) => {
        const y = 380 + i * 110;
        const car = this.cars.find((c) => c.p === p);
        FX.panel(g, W / 2 - 420, y - 45, 840, 90, 22, 'rgba(20,23,38,0.92)', i === 0 ? '#ffc83d' : U.rgba(p.color, 0.8));
        FX.text(g, (i + 1) + '.', W / 2 - 370, y, 40, '#fff');
        FX.avatar(g, p, W / 2 - 290, y, 34);
        FX.text(g, FX.fit(g, p.name, 38, 330), W / 2 - 235, y, 38, '#fff', { align: 'left' });
        FX.text(g, '+' + (car ? car.gain : 0), W / 2 + 200, y, 34, '#8fe388');
        FX.text(g, this.pts[p.slot] + ' puan', W / 2 + 390, y, 38, '#ffc83d', { align: 'right' });
      });
      if (!last) FX.text(g, 'Sıradaki pist: ' + TRACKS[this.order[this.raceI + 1]].name, W / 2, 380 + list.length * 110 + 30, 30, 'rgba(255,255,255,0.8)', { weight: 700 });
      g.restore();
    }

    draw(g) {
      g.drawImage(this.bg, 0, 0);
      g.drawImage(this.skid, 0, 0);
      FX.draw(g);
      const cars = this.cars.slice().sort((a, b) => a.y - b.y);
      for (const c of cars) this.drawCar(g, c);
      const ord = ['', '1.', '2.', '3.', '4.'];
      FX.cards(g, this.cars.map((c) => ({
        p: c.p,
        value: ord[c.place],
        sub: (c.finished ? 'Bitti · ' + c.finishT.toFixed(1) + ' sn' : 'Tur ' + c.lap + '/' + this.laps + (c.off ? ' · Çimde' : '')) + ' · ' + this.pts[c.p.slot] + ' puan',
        highlight: c.place === 1,
      })), { w: 310, h: 78, y: 12 });
      FX.text(g, 'Yarış ' + (this.raceI + 1) + '/' + this.races + ' · ' + this.laps + ' tur', 30, H - 30, 26, 'rgba(255,255,255,0.85)', { align: 'left', stroke: INK, sw: 5, shadow: false });
      if (this.phase === 'count') this.drawCount(g);
      if (this.phase === 'inter') this.drawInter(g);
      if (this.phase === 'race' && this.firstFinishT >= 0 && !this.done) {
        const rem = FIN_WAIT - (this.t - this.firstFinishT);
        FX.text(g, 'Son ' + Math.max(0, Math.ceil(rem)) + ' saniye', W / 2, 130, 40, '#ffc83d', { stroke: INK, sw: 7, shadow: false });
      }
    }
  }

  FG.Games.add({
    id: 'racer',
    name: 'Mini Ralli',
    icon: '',
    color: '#e63946',
    color2: '#1d3557',
    tag: 'Yarış',
    desc: 'Farklı pistlerde kart yarışı. Viraja kayarak gir, sarı oklarla hızlan, rakibini çimlere it. Her yarışın sıralaması puan getirir.',
    rules: [
      'Gaz için Aksiyon ya da yukarı, fren ve geri için Geri ya da aşağı.',
      'Sarı oklar kısa bir hız verir. Çimde araba yavaşlar.',
      'İlk bitiren gelince diğerlerine 20 saniye kalır.',
      'Birinciye en çok puan verilir. Eşitlikte toplam süre kısa olan öne geçer.',
    ],
    lengths: { short: '2 pist · 2 tur', normal: '3 pist · 3 tur', long: '5 pist · 4 tur' },
    controls: [['move', 'Direksiyon'], ['a', 'Gaz'], ['b', 'Fren · Geri']],
    modes: { ffa: 'Tüm yarışların toplam puanı', team: 'Takım üyelerinin puanları toplanır' },
    minPlayers: 1,
    music: 'upbeat',
    create: (ctx) => new Racer(ctx),
  });
})();
