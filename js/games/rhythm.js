/* Ritim Ustası: 4 şeritli ritim oyunu, herkes aynı şarkıyı aynı notalarla çalar */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const INK = '#1b1e2e';
  const W = 1920, H = 1080, HIT_Y = 930, TOP_Y = 262, SPEED = 600, INTRO = 2;
  const BARLEN = { short: 24, normal: 40, long: 64 };
  const DIRS = ['left', 'down', 'up', 'right'];
  const PAD_BTN = ['x', 'a', 'y', 'b'];
  const LANE_COL = ['#c77dff', '#4ea8de', '#52d273', '#ff5d73'];
  const ROT = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];
  const WIN = { perfect: 0.055, great: 0.105, good: 0.16 };
  const JUDGE = {
    perfect: { text: 'Mükemmel', color: '#ffc83d', pts: 300 },
    great: { text: 'Harika', color: '#8fe388', pts: 200 },
    good: { text: 'İyi', color: '#8ecae6', pts: 100 },
    miss: { text: 'Kaçtı', color: '#ff7b6b', pts: 0 },
  };
  const SONGS = [
    {
      name: 'Neon Gece', bpm: 120, wave: 'square',
      chords: [[33, [57, 60, 64, 69]], [29, [57, 60, 65, 69]], [36, [55, 60, 64, 67]], [31, [55, 59, 62, 67]]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: 'x..x..x...x..x..',
    },
    {
      name: 'Fred Funk', bpm: 108, wave: 'sawtooth',
      chords: [[28, [55, 59, 62, 64]], [33, [57, 60, 64, 67]], [26, [54, 57, 62, 66]], [31, [55, 59, 62, 67]]],
      kick: 'x..x..x...x.....', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.', bass: 'x.xx..x.x.x..xx.',
    },
    {
      name: 'Yaz Rüzgarı', bpm: 126, wave: 'triangle',
      chords: [[29, [57, 60, 65, 69]], [31, [59, 62, 67, 71]], [33, [60, 64, 69, 72]], [28, [59, 64, 67, 71]]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx', bass: 'x.x.x.x.x.x.x.x.',
    },
  ];

  function makeChart(song, seed, BARS) {
    const rnd = U.rng(seed);
    const spb = 60 / song.bpm / 4;
    const notes = [];
    let lane = Math.floor(rnd() * 4);
    const lastAt = [-9, -9, -9, -9];
    for (let b = INTRO; b < INTRO + BARS; b++) {
      const k = b - INTRO;
      const lvl = k < 8 ? 0 : k < 18 ? 1 : k < 28 ? 2 : 3;
      const rest = k % 8 === 7;
      for (let s = 0; s < 16; s++) {
        let p = 0;
        if (s % 4 === 0) p = lvl === 0 ? 0.85 : 0.95;
        else if (s % 2 === 0) p = [0, 0.45, 0.7, 0.85][lvl];
        else p = [0, 0, 0.12, 0.38][lvl];
        if (rest) p *= s < 8 ? 0.6 : 0.15;
        if (rnd() >= p) continue;
        const step = b * 16 + s;
        // yeni şerit: aynı şeride çok sık basma
        let tries = 0;
        do {
          const r = rnd();
          lane = r < 0.35 ? lane : r < 0.7 ? (lane + 1) % 4 : r < 0.9 ? (lane + 3) % 4 : (lane + 2) % 4;
        } while (step - lastAt[lane] < 2 && tries++ < 6);
        if (step - lastAt[lane] < 2) continue;
        lastAt[lane] = step;
        notes.push({ t: step * spb, lane, step });
        // akor (iki şerit birden)
        if (lvl >= 2 && s % 8 === 0 && rnd() < 0.3) {
          const l2 = (lane + 2) % 4;
          if (step - lastAt[l2] >= 2) {
            lastAt[l2] = step;
            notes.push({ t: step * spb, lane: l2, step, chord: true });
          }
        }
      }
    }
    return notes;
  }

  class Rhythm {
    constructor(ctx) {
      this.ctx = ctx;
      this.song = U.pick(SONGS);
      this.spb = 60 / this.song.bpm / 4;
      this.BARS = BARLEN[ctx.len] || 40;
      this.chart = makeChart(this.song, (Math.random() * 1e9) | 0, this.BARS);
      this.endT = (INTRO + this.BARS + 1) * 16 * this.spb + 1.5;
      this.songT = -0.3;
      this.started = false;
      this.done = false;
      this.gt = 0;
      const n = ctx.players.length;
      const hw = n <= 2 ? 520 : n === 3 ? 480 : 420;
      const gap = n <= 2 ? 90 : 46;
      const total = n * hw + (n - 1) * gap;
      this.ps = ctx.players.map((p, i) => ({
        p, x: (W - total) / 2 + i * (hw + gap), w: hw,
        notes: this.chart.map((nt) => ({ t: nt.t, lane: nt.lane, hit: false, missed: false })),
        next: 0, score: 0, combo: 0, maxCombo: 0, counts: { perfect: 0, great: 0, good: 0, miss: 0 },
        flash: [0, 0, 0, 0], press: [0, 0, 0, 0], judge: null, judgeT: 0, fx: [],
      }));
      this.events = this.buildEvents();
      this.evI = 0;
      this.beams = [];
      for (let i = 0; i < 8; i++) this.beams.push({ x: U.rand(0, W), a: U.rand(-0.4, 0.4), c: U.pick(LANE_COL), k: U.rand(0, 6.28) });
    }
    buildEvents() {
      const s = this.song, ev = [];
      const total = INTRO + this.BARS + 1;
      for (let b = 0; b < total; b++) {
        const ch = s.chords[b % s.chords.length];
        const last = b === total - 1;
        for (let st = 0; st < 16; st++) {
          const step = b * 16 + st, t = step * this.spb;
          if (last) {
            if (st === 0) ev.push({ t, k: 'end', ch });
            continue;
          }
          if (s.kick[st] === 'x') ev.push({ t, k: 'kick' });
          if (s.snare[st] === 'x' && b >= 1) ev.push({ t, k: b % 2 ? 'clap' : 'snare' });
          if (s.hat[st] === 'x' && b >= 1) ev.push({ t, k: 'hat', v: s.hat === 'xxxxxxxxxxxxxxxx' ? (st % 2 ? 0.035 : 0.06) : 0.07 });
          if (s.bass[st] === 'x' && b >= 1) ev.push({ t, k: 'bass', n: ch[0] });
          if (st === 0) ev.push({ t, k: 'pad', ch });
        }
      }
      for (const nt of this.chart) {
        const b = Math.floor(nt.step / 16);
        const ch = s.chords[b % s.chords.length][1];
        ev.push({ t: nt.t, k: 'lead', n: ch[nt.lane % ch.length] + 12 });
      }
      ev.sort((a, b) => a.t - b.t);
      return ev;
    }
    audioOn() { return A.ready && A.ctx && A.ctx.state === 'running' && !this.noAudio; }
    startAudio() {
      this.started = true;
      if (!this.audioOn()) return;
      const ctx = A.ctx;
      this.bus = ctx.createGain();
      this.bus.gain.value = 1;
      this.bus.connect(A.musicBus);
      this.base = ctx.currentTime + 0.3;
      this.lastNow = ctx.currentTime;
      this.lat = ctx.outputLatency || ctx.baseLatency || 0;
    }
    schedule() {
      if (!this.bus) return;
      const I2 = A.inst, bus = this.bus, w = this.song.wave;
      while (this.evI < this.events.length && this.events[this.evI].t < this.songT + this.lat + 0.3) {
        const e = this.events[this.evI++];
        const at = this.base + e.t;
        if (at < A.ctx.currentTime - 0.02) continue;
        try {
          if (e.k === 'kick') I2.kick(at, 0.7, bus);
          else if (e.k === 'snare') I2.snare(at, 0.26, bus);
          else if (e.k === 'clap') I2.clap(at, 0.26, bus);
          else if (e.k === 'hat') I2.hat(at, e.v, bus);
          else if (e.k === 'bass') I2.bass(at, e.n, this.spb * 1.8, 0.24, bus);
          else if (e.k === 'pad') I2.pad(at, e.ch[1].slice(0, 3), this.spb * 16, 0.016, bus);
          else if (e.k === 'lead') I2.pluck(at, e.n, this.spb * 2, w === 'sawtooth' ? 0.05 : 0.075, bus, w);
          else if (e.k === 'end') {
            I2.pad(at, e.ch[1], 2.5, 0.03, bus);
            I2.kick(at, 0.8, bus);
            A.inst.bell(at, e.ch[1][0] + 12, 2, 0.08, bus);
          }
        } catch (err) { /* ses düğümü hatası oyunu durdurmasın */ }
      }
    }
    destroy() {
      if (this.bus) {
        const b = this.bus;
        try {
          b.gain.cancelScheduledValues(A.ctx.currentTime);
          b.gain.setValueAtTime(0, A.ctx.currentTime);
        } catch (e) { /* yok */ }
        setTimeout(() => { try { b.disconnect(); } catch (e) { /* zaten ayrık */ } }, 400);
        this.bus = null;
      }
    }
    idle(dt) { this.gt += dt; }

    update(dt) {
      this.gt += dt;
      if (this.done) return;
      if (!this.started) this.startAudio();
      if (this.bus) {
        const now = A.ctx.currentTime;
        const gap = now - this.lastNow;
        if (gap > 0.25) this.base += gap - dt; // duraklatma ya da sekme değişimi sonrası
        this.lastNow = now;
        this.songT = now - this.base - this.lat;
        if (this.bus.gain.value < 0.99) this.bus.gain.setTargetAtTime(1, now, 0.05);
        this.schedule();
      } else this.songT += dt;
      const T = this.songT;
      for (const o of this.ps) this.updPlayer(o, T, dt);
      if (T > this.endT) this.finish();
    }
    updPlayer(o, T, dt) {
      const c = o.p.in;
      for (let l = 0; l < 4; l++) {
        o.flash[l] = Math.max(0, o.flash[l] - dt * 4);
        o.press[l] = Math.max(0, o.press[l] - dt * 8);
      }
      if (o.judgeT > 0) o.judgeT -= dt;
      // kaçan notalar
      while (o.next < o.notes.length && (o.notes[o.next].hit || o.notes[o.next].missed)) o.next++;
      for (let i = o.next; i < o.notes.length; i++) {
        const nt = o.notes[i];
        if (nt.t > T) break;
        if (!nt.hit && !nt.missed && T - nt.t > WIN.good) {
          nt.missed = true;
          this.judge(o, 'miss', nt.lane);
        }
      }
      for (let l = 0; l < 4; l++) {
        const pr = c.pressed(DIRS[l]) || (c.type === 'pad' && c.pressed(PAD_BTN[l]));
        if (!pr) continue;
        o.press[l] = 1;
        let best = null, bd = 1;
        for (let i = o.next; i < o.notes.length; i++) {
          const nt = o.notes[i];
          if (nt.t - T > WIN.good) break;
          if (nt.hit || nt.missed || nt.lane !== l) continue;
          const d = Math.abs(nt.t - T);
          if (d <= WIN.good && d < bd) { bd = d; best = nt; }
        }
        if (best) {
          best.hit = true;
          const j = bd <= WIN.perfect ? 'perfect' : bd <= WIN.great ? 'great' : 'good';
          this.judge(o, j, l);
        } else {
          // boşa basış seriyi bozar ve puan düşürür
          o.combo = 0;
          o.score = Math.max(0, o.score - 50);
          o.judge = 'boş';
          o.judgeT = 0.4;
        }
      }
    }
    mult(o) { return o.combo >= 60 ? 4 : o.combo >= 30 ? 3 : o.combo >= 10 ? 2 : 1; }
    judge(o, j, lane) {
      o.counts[j]++;
      o.judge = j;
      o.judgeT = 0.55;
      if (j === 'miss') {
        if (o.combo >= 10) A.play('miss', { p: 0.9, gap: 0.08 });
        o.combo = 0;
        return;
      }
      o.combo++;
      o.maxCombo = Math.max(o.maxCombo, o.combo);
      o.score += JUDGE[j].pts * this.mult(o);
      o.flash[lane] = 1;
      const lw = o.w / 4;
      const x = o.x + lw * (lane + 0.5);
      FX.burst(x, HIT_Y, { n: j === 'perfect' ? 14 : 8, color: [LANE_COL[lane], '#fff'], speed: [80, 260], size: 5, add: true, life: [0.2, 0.45] });
      if (j === 'perfect') FX.ring(x, HIT_Y, { color: LANE_COL[lane], r0: 20, r1: 70, life: 0.25, w: 5 });
      if (o.combo === 10 || o.combo === 30 || o.combo === 60) {
        A.play('powerup', { p: 1 + this.mult(o) * 0.1, gap: 0.2 });
        FX.float('Çarpan x' + this.mult(o), o.x + o.w / 2, HIT_Y - 260, { color: '#ffc83d', size: 38 });
        I.rumble(o.p.device, 0.4, 120);
      }
    }
    finish() {
      if (this.done) return;
      this.done = true;
      const scores = {}, display = {};
      for (const o of this.ps) {
        const tot = this.chart.length;
        const acc = tot ? Math.round(((o.counts.perfect + o.counts.great * 0.7 + o.counts.good * 0.4) / tot) * 100) : 0;
        scores[o.p.slot] = o.score;
        display[o.p.slot] = o.score + ' puan · %' + acc + ' · en uzun seri ' + o.maxCombo;
      }
      const res = { scores, display };
      if (this.ctx.mode === 'team') {
        res.teamScores = {};
        res.teamDisplay = {};
        for (const tm of this.ctx.teams) {
          const v = this.ps.filter((o) => o.p.team === tm.id).reduce((a, o) => a + o.score, 0);
          res.teamScores[tm.id] = v;
          res.teamDisplay[tm.id] = v + ' puan';
        }
      }
      this.ctx.end(res);
    }

    // ---------- çizim ----------
    arrow(g, x, y, s, rot, fill, stroke, lw) {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.beginPath();
      g.moveTo(0, -s);
      g.lineTo(s * 0.95, 0);
      g.lineTo(s * 0.38, 0);
      g.lineTo(s * 0.38, s * 0.9);
      g.lineTo(-s * 0.38, s * 0.9);
      g.lineTo(-s * 0.38, 0);
      g.lineTo(-s * 0.95, 0);
      g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.lineWidth = lw || 4; g.strokeStyle = stroke; g.lineJoin = 'round'; g.stroke(); }
      g.restore();
    }
    drawBg(g) {
      const T = this.songT;
      const beat = T > 0 ? (T / (this.spb * 4)) % 1 : 0;
      const pulse = Math.pow(1 - beat, 3);
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#0d0628');
      grd.addColorStop(1, '#2a0b3d');
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const b of this.beams) {
        const a = b.a + Math.sin(this.gt * 0.5 + b.k) * 0.3;
        g.save();
        g.translate(b.x, H + 50);
        g.rotate(a);
        const lg = g.createLinearGradient(0, 0, 0, -H * 1.3);
        lg.addColorStop(0, U.rgba(b.c, 0.12 + pulse * 0.1));
        lg.addColorStop(1, U.rgba(b.c, 0));
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(-20, 0); g.lineTo(-120, -H * 1.3); g.lineTo(120, -H * 1.3); g.lineTo(20, 0);
        g.closePath();
        g.fill();
        g.restore();
      }
      g.restore();
      // ekolayzer
      const bars = 48;
      for (let i = 0; i < bars; i++) {
        const v = (Math.sin(i * 0.7 + this.gt * 3) * 0.5 + 0.5) * (0.3 + pulse * 0.7) * (0.5 + 0.5 * Math.sin(i * 0.23 + this.gt));
        const h = 20 + v * 120;
        g.fillStyle = U.rgba(LANE_COL[i % 4], 0.18);
        g.fillRect(i * (W / bars) + 4, H - h, W / bars - 8, h);
      }
    }
    drawLane(g, o) {
      const T = this.songT;
      const lw = o.w / 4;
      const top = TOP_Y, bot = H - 20;
      g.save();
      FX.rr(g, o.x, top, o.w, bot - top, 22);
      g.fillStyle = 'rgba(8,6,20,0.72)';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = o.p.teamColor ? U.rgba(o.p.teamColor, 0.85) : U.rgba(o.p.color, 0.6);
      g.stroke();
      g.clip();
      for (let l = 0; l < 4; l++) {
        const x = o.x + lw * l;
        if (l > 0) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x - 1, top, 2, bot - top); }
        if (o.press[l] > 0 || o.flash[l] > 0) {
          const lg = g.createLinearGradient(0, HIT_Y, 0, top);
          lg.addColorStop(0, U.rgba(LANE_COL[l], 0.28 * Math.max(o.press[l], o.flash[l])));
          lg.addColorStop(1, U.rgba(LANE_COL[l], 0));
          g.fillStyle = lg;
          g.fillRect(x, top, lw, HIT_Y - top);
        }
      }
      // vuruş çizgisi ve alıcılar
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(o.x, HIT_Y - 3, o.w, 6);
      const as = Math.min(40, lw * 0.36);
      for (let l = 0; l < 4; l++) {
        const x = o.x + lw * (l + 0.5);
        const sc = 1 + o.flash[l] * 0.25 - o.press[l] * 0.1;
        this.arrow(g, x, HIT_Y, as * sc, ROT[l], o.flash[l] > 0 ? U.rgba(LANE_COL[l], 0.5 * o.flash[l]) : 'rgba(255,255,255,0.05)', o.press[l] > 0 ? '#fff' : U.rgba(LANE_COL[l], 0.7), 4);
      }
      // notalar
      for (let i = o.next; i < o.notes.length; i++) {
        const nt = o.notes[i];
        const y = HIT_Y - (nt.t - T) * SPEED;
        if (y < top - 60) break;
        if (nt.hit) continue;
        if (y > bot + 60) continue;
        const x = o.x + lw * (nt.lane + 0.5);
        const a = nt.missed ? 0.3 : 1;
        g.globalAlpha = a;
        this.arrow(g, x, y + 3, as, ROT[nt.lane], 'rgba(0,0,0,0.35)');
        this.arrow(g, x, y, as, ROT[nt.lane], LANE_COL[nt.lane], '#fff', 3);
        g.globalAlpha = 1;
      }
      g.restore();
      // değerlendirme yazısı ve seri
      if (o.judgeT > 0 && o.judge) {
        const jj = JUDGE[o.judge] || { text: 'Boşa', color: '#aab' };
        const k = U.clamp(o.judgeT / 0.55, 0, 1);
        const sc = 1 + Math.max(0, k - 0.75) * 1.5;
        g.save();
        g.globalAlpha = Math.min(1, k * 2.5);
        g.translate(o.x + o.w / 2, HIT_Y - 180);
        g.scale(sc, sc);
        FX.text(g, jj.text, 0, 0, 40, jj.color, { stroke: INK, sw: 7, shadow: false });
        g.restore();
      }
      if (o.combo >= 5) {
        FX.text(g, o.combo + ' seri', o.x + o.w / 2, HIT_Y - 120, 30, '#f4ecdc', { stroke: INK, sw: 6, shadow: false });
      }
      const m = this.mult(o);
      if (m > 1) FX.text(g, 'x' + m, o.x + o.w - 34, TOP_Y + 36, 34, ['#fff', '#fff', '#8ecae6', '#8fe388', '#ffc83d'][m], { stroke: INK, sw: 6, shadow: false });
    }
    // şeridin üstünde ritme göre dans eden karakter
    drawDancer(g, o) {
      const T = Math.max(0, this.songT);
      const beat = T / (this.spb * 4);
      const ph = beat - Math.floor(beat);
      const hop = this.started ? Math.pow(1 - ph, 3) : 0;
      const side = Math.floor(beat) % 2 ? 1 : -1;
      const good = o.judgeT > 0 && (o.judge === 'perfect' || o.judge === 'great');
      const bad = o.judgeT > 0 && (o.judge === 'miss' || !JUDGE[o.judge]);
      const expr = bad ? 'sad' : o.combo >= 20 ? 'win' : good ? 'happy' : o.combo >= 5 ? 'happy' : 'idle';
      const cx = o.x + o.w / 2;
      g.beginPath(); g.ellipse(cx, TOP_Y - 4, 60, 12, 0, 0, 6.28);
      g.fillStyle = U.rgba(o.p.color, 0.35); g.fill();
      C.draw(g, cx, TOP_Y - 6 - hop * 14, 118, o.p.look, {
        t: this.gt, seed: o.p.slot * 1.7, expr, lean: this.started ? side * 0.12 * (1 - ph) : 0,
        squash: 1 - hop * 0.08, wave: o.combo >= 10, walk: beat * Math.PI, moving: this.started ? 0.5 : 0,
      });
    }

    draw(g) {
      this.drawBg(g);
      if (this.bus && FG.Runner.paused) {
        try { this.bus.gain.setTargetAtTime(0, A.ctx.currentTime, 0.03); } catch (e) { /* yok */ }
      }
      for (const o of this.ps) this.drawLane(g, o);
      FX.draw(g);
      for (const o of this.ps) {
        FX.card(g, { p: o.p, value: o.score, sub: o.combo + ' seri · en iyi ' + o.maxCombo }, o.x, 16, o.w, 88);
        this.drawDancer(g, o);
      }
      const T = this.songT;
      if (T < INTRO * 16 * this.spb) {
        const left = INTRO * 16 * this.spb - Math.max(0, T);
        FX.text(g, this.song.name + ' · ' + this.song.bpm + ' BPM', W / 2, 520, 54, '#f4ecdc', { stroke: INK, sw: 8, shadow: false });
        FX.text(g, 'Ok çizgiye değdiği an aynı yöne bas', W / 2, 590, 32, '#ffc83d', { stroke: INK, sw: 6, shadow: false });
        FX.text(g, String(Math.ceil(left)), W / 2, 670, 50, '#f4ecdc', { stroke: INK, sw: 7, shadow: false });
      }
      // ilerleme çubuğu
      const f = U.clamp(T / this.endT, 0, 1);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(0, H - 6, W, 6);
      g.fillStyle = '#ffc83d';
      g.fillRect(0, H - 6, W * f, 6);
    }
  }

  FG.Games.add({
    id: 'rhythm',
    name: 'Ritim Ustası',
    icon: '',
    color: '#c77dff',
    color2: '#3c096c',
    tag: 'Müzik',
    desc: 'Herkes aynı şarkıda aynı notaları çalar. Ok çizgiye değdiği an aynı yöne bas. Seri büyüdükçe çarpan artar, boşa basmak seriyi bozar.',
    rules: [
      'Tam zamanında basarsan Mükemmel, biraz erken ya da geç basarsan Harika ya da İyi alırsın.',
      '10, 30 ve 60 seride çarpan bir artar, en fazla 4 olur.',
      'Kaçırdığın ok ya da boşa bastığın tuş seriyi sıfırlar.',
      'Kolda yön tuşlarının yanında X, A, Y ve B de çalışır.',
    ],
    lengths: { short: 'Kısa şarkı', normal: 'Normal şarkı', long: 'Uzun şarkı' },
    controls: [['move', 'Okun Yönüne Bas']],
    modes: { ffa: 'En yüksek puan kazanır', team: 'Takım üyelerinin puanları toplanır' },
    minPlayers: 1,
    music: 'none',
    create: (ctx) => new Rhythm(ctx),
  });
})();
