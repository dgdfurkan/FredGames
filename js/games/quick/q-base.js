/* Fred Party - hızlı oyunların ortak altyapısı: tur akışı, puan, oyuncu bandı, cevap girişleri.
   Her hızlı oyun Q.Game'den türer ve şunları yazar:
     setup(tur)   turu kurar, {title, sub} döndürür
     play(dt)     tur sürerken her karede çalışır; bitince this.settle(...) çağırır
     paint(g)     sahneyi çizer (Q.TOP ile Q.FLOOR arası)
   İsteğe bağlı: go() tur başlarken, after(dt) sonuç gösterilirken, widget(g, q, x, y, w, h) oyuncu bandı */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const INK = '#1b1e2e', CREAM = '#f4ecdc', SUN = '#ffc83d';
  const HUD = 214, TOP = 100;
  const Q = (FG.Quick = { W, H, HUD, TOP, FLOOR: H - HUD, INK, CREAM, SUN, TAU });
  const CARD_T = 1.7;

  // ---------- Önbellekli çizim ----------
  // Sabit sahneler ve tekrar eden figürler bir kez çizilip görüntü olarak basılır
  const cache = new Map();
  const pixel = () => U.clamp(FG.view.scale * FG.view.dpr, 0.75, 2);
  Q.sprite = (key, w, h, fn) => {
    const k = pixel();
    const id = key + '@' + k.toFixed(2);
    let s = cache.get(id);
    if (s) return s;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * k));
    c.height = Math.max(1, Math.ceil(h * k));
    const g = c.getContext('2d');
    g.scale(k, k);
    fn(g, w, h);
    s = { c, w, h };
    cache.set(id, s);
    // figür önbelleği sınırsız büyümesin
    if (cache.size > 600) cache.delete(cache.keys().next().value);
    return s;
  };
  Q.blit = (g, s, x, y, w, h) => g.drawImage(s.c, x, y, w || s.w, h || s.h);
  Q.clear = () => cache.clear();

  // ---------- Şekil yardımcıları ----------
  Q.ell = (g, x, y, rx, ry, rot, fill, lw, stroke) => {
    g.beginPath();
    g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot || 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (lw) { g.lineWidth = lw; g.strokeStyle = stroke || INK; g.stroke(); }
  };
  Q.box = (g, x, y, w, h, r, fill, lw, stroke) => {
    FX.rr(g, x, y, w, h, r);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (lw) { g.lineWidth = lw; g.strokeStyle = stroke || INK; g.stroke(); }
  };
  Q.poly = (g, pts, fill, lw, stroke) => {
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (lw) { g.lineWidth = lw; g.lineJoin = 'round'; g.strokeStyle = stroke || INK; g.stroke(); }
  };
  Q.grad = (g, y0, y1, a, b) => {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    return gr;
  };
  // Yön oku: 0 yukarı, 1 sağ, 2 aşağı, 3 sol
  Q.arrow = (g, x, y, s, dir, fill, lw) => {
    g.save();
    g.translate(x, y);
    g.rotate((dir * Math.PI) / 2);
    Q.poly(g, [0, -s * 0.5, s * 0.46, s * 0.04, s * 0.18, s * 0.04, s * 0.18, s * 0.46, -s * 0.18, s * 0.46, -s * 0.18, s * 0.04, -s * 0.46, s * 0.04], fill || CREAM, lw == null ? s * 0.09 : lw);
    g.restore();
  };
  // Tuş görseli: kolda yeşil A düğmesi, klavyede tuş başlığı
  Q.key = (g, p, b, x, y, s) => {
    const c = p.in, lab = I.label(p.device, b) || b.toUpperCase();
    g.save();
    if (c.type === 'kb') {
      const fs = lab.length > 2 ? s * 0.4 : s * 0.56;
      const w = Math.max(s, FX.textWidth(g, lab, fs) + s * 0.5);
      Q.box(g, x - w / 2, y - s / 2 + s * 0.08, w, s, s * 0.22, INK);
      Q.box(g, x - w / 2, y - s / 2, w, s * 0.96, s * 0.22, CREAM, s * 0.07);
      FX.text(g, lab, x, y + s * 0.01, fs, INK, { shadow: false });
    } else {
      const col = { a: '#2fbf71', b: '#ff5b4a', x: '#3d7bff', y: SUN }[b] || CREAM;
      Q.ell(g, x, y + s * 0.08, s / 2, s / 2, 0, INK);
      Q.ell(g, x, y, s / 2, s / 2, 0, col, s * 0.07);
      FX.text(g, lab, x, y + s * 0.02, lab.length > 1 ? s * 0.4 : s * 0.56, b === 'y' ? INK : '#fff', { shadow: false });
    }
    g.restore();
  };
  // Krem etiket: cevap ve tur yazıları
  Q.tag = (g, text, x, y, size, o) => {
    o = o || {};
    const w = FX.textWidth(g, text, size) + size * 1.2, h = size * 1.62;
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    if (o.k != null) g.scale(o.k, o.k);
    Q.box(g, -w / 2, -h / 2 + size * 0.14, w, h, size * 0.36, INK);
    Q.box(g, -w / 2, -h / 2, w, h, size * 0.36, o.fill || CREAM, Math.max(4, size * 0.09));
    FX.text(g, text, 0, size * 0.04, size, o.color || INK, { shadow: false });
    g.restore();
    return w;
  };
  Q.pop = (t, d) => U.ease.outBack(U.clamp(t / (d || 0.25), 0, 1));

  // ---------- Oyun sınıfı ----------
  class Game {
    // o: rounds {short, normal, long}
    constructor(ctx, o) {
      this.ctx = ctx;
      this.team = ctx.mode === 'team';
      this.total = o.rounds[ctx.len] || o.rounds.normal;
      this.accent = ctx.def.color;
      this.qs = ctx.players.map((p, i) => ({
        p, i, pts: 0, wins: 0, streak: 0, face: 'idle', mood: 0, gain: null, gainT: 9, msg: '',
        locked: false, lockT: 0, val: 0, pick: -1, out: 0, look: C.lookOf(p), dir: 'down',
      }));
      this.n = this.qs.length;
      this.round = 0;
      this.time = 0;
      this.phase = 'card';
      this.pt = 0;
      this.done = false;
      this.resText = '';
      this.places();
    }
    // Oyuncu bandındaki yerler
    places() {
      const n = this.n, w = Math.min(n <= 2 ? 760 : 620, (W - 40 - (n - 1) * 16) / n);
      const tot = n * w + (n - 1) * 16;
      this.qs.forEach((q, i) => {
        q.hw = w;
        q.hx = (W - tot) / 2 + i * (w + 16);
        q.cx = q.hx + 86;
        q.cy = H - 24;
      });
    }
    begin() { this.next(); }
    next() {
      if (this.round >= this.total) return this.finish();
      this.round++;
      // 0'dan 1'e: oyun ilerledikçe zorlaşır
      this.level = this.total > 1 ? (this.round - 1) / (this.total - 1) : 0;
      this.last = this.total > 1 && this.round === this.total;
      this.mult = this.last ? 2 : 1;
      this.resText = '';
      for (const q of this.qs) {
        q.locked = false; q.lockT = 0; q.pick = -1; q.out = 0; q.gain = null; q.msg = ''; q.face = 'idle'; q.mood = 0;
      }
      const c = this.setup(this.round) || {};
      this.title = c.title || this.ctx.def.name;
      this.sub = c.sub || '';
      this.rule = c.rule || this.title;
      this.phase = 'card';
      this.pt = 0;
      this.started = false;
    }
    idle(dt) {
      this.time += dt;
      this.moods(dt);
      if (this.ambient) this.ambient(dt);
    }
    update(dt) {
      this.time += dt;
      this.pt += dt;
      this.moods(dt);
      if (this.ambient) this.ambient(dt);
      if (this.done) { if (this.after) this.after(dt); return; }
      if (this.phase === 'card') {
        if (!this.started) { this.started = true; A.play(this.last ? 'fanfare' : 'whoosh'); }
        if (this.pt >= CARD_T) {
          this.phase = 'play';
          this.pt = 0;
          if (this.go) this.go();
        }
      } else if (this.phase === 'play') this.play(dt);
      else if (this.phase === 'result') {
        if (this.after) this.after(dt);
        if (this.pt >= this.resT) this.next();
      }
    }
    moods(dt) {
      for (const q of this.qs) {
        q.gainT += dt;
        if (q.mood > 0) q.mood = Math.max(0, q.mood - dt);
        if (q.out > 0) q.out = Math.max(0, q.out - dt);
      }
    }
    // Turu kapatır. rows: [{q, pts, msg}]. En çok puanı alan turu kazanır, diğerlerinin kolu titrer
    settle(rows, text, o) {
      if (this.phase !== 'play' || this.done) return;
      o = o || {};
      this.phase = 'result';
      this.pt = 0;
      this.resT = o.t || 2.7;
      this.resText = text || '';
      let best = 0;
      for (const r of rows) best = Math.max(best, r.pts);
      const teams = new Set(rows.filter((r) => best > 0 && r.pts === best).map((r) => r.q.p.team));
      for (const r of rows) {
        const q = r.q, won = best > 0 && r.pts === best;
        const add = r.pts > 0 ? r.pts * this.mult : r.pts;
        const was = q.pts;
        q.pts = Math.max(0, q.pts + add);
        q.gain = q.pts - was;
        q.gainT = 0;
        q.msg = r.msg || '';
        q.mood = 1.6;
        q.won = won;
        if (won) {
          q.wins++;
          q.streak++;
          q.face = 'happy';
          FX.burst(q.cx, q.cy - 150, { n: 22, color: [q.p.color, SUN, '#ffffff'], shape: 's', speed: [120, 420], life: [0.5, 1], size: 7, g: 700 });
          I.feel(q.p.device, 'win');
        } else {
          q.streak = 0;
          q.face = r.pts > 0 ? 'idle' : 'hurt';
          // takımda arkadaşı kazandıysa titremez
          if (!(this.team && teams.has(q.p.team))) I.feel(q.p.device, 'lose', r.buzz || r.msg || 'Turu Kaybettin');
        }
      }
      if (!o.silent) A.play(best > 0 ? 'correct' : 'wrong');
    }
    // Tur içinde yanlış ya da erken basma: puan kırılır, oyuncu kısa süre basamaz
    foul(q, msg, wait) {
      const was = q.pts;
      q.pts = Math.max(0, q.pts - 1);
      q.gain = q.pts - was;
      q.gainT = 0;
      q.msg = msg || '';
      q.face = 'hurt';
      q.mood = 0.9;
      q.out = wait || 1.2;
      A.play('wrong');
      I.feel(q.p.device, 'oops', msg);
    }
    finish() {
      if (this.done) return;
      this.done = true;
      const scores = {}, display = {}, res = { scores, display };
      for (const q of this.qs) {
        scores[q.p.slot] = q.pts;
        display[q.p.slot] = q.pts + ' puan · ' + q.wins + ' tur';
      }
      if (this.team) {
        res.teamScores = {};
        res.teamDisplay = {};
        const T = this.teamTotals();
        for (const t of T.list) {
          res.teamScores[t.id] = t.val;
          res.teamDisplay[t.id] = t.txt + (T.avg ? ' ortalama' : ' puan');
        }
      }
      this.ctx.end(res);
    }
    // Takımlar eşit değilse kişi başı ortalama alınır
    teamTotals() {
      const T = this.ctx.teams, sizes = T.map((t) => this.qs.filter((q) => q.p.team === t.id).length);
      const avg = sizes.some((s) => s !== sizes[0]);
      return {
        avg,
        list: T.map((t, i) => {
          const sum = this.qs.reduce((s, q) => s + (q.p.team === t.id ? q.pts : 0), 0);
          const val = avg ? Math.round((sum / Math.max(1, sizes[i])) * 10) / 10 : sum;
          return { id: t.id, name: t.name, color: t.color, val, txt: String(val).replace('.', ',') };
        }),
      };
    }

    // ---------- Cevap girişleri ----------
    // Aynı karede basanların hepsi: sıra oyuncu numarasına göre haksızlık yapmasın
    pressers(b) {
      return this.qs.filter((q) => !q.locked && q.out <= 0 && q.p.in.pressed(b || 'a'));
    }
    // Sayı seçme: yönler ±1, L/R ±5, A kilitler. Hepsi kilitlenince true
    numbers(min, max) {
      let all = true;
      for (const q of this.qs) {
        if (q.locked) continue;
        const c = q.p.in, v0 = q.val;
        if (c.nav === 'right' || c.nav === 'up') q.val++;
        else if (c.nav === 'left' || c.nav === 'down') q.val--;
        if (c.pressed('r')) q.val += 5;
        if (c.pressed('l')) q.val -= 5;
        q.val = U.clamp(q.val, min, max);
        if (q.val !== v0) A.play('tick', { p: 0.8 + Math.min(0.9, q.val * 0.03), key: q.i });
        if (c.pressed('a')) {
          q.locked = true;
          q.lockT = this.pt;
          A.play('lock');
          I.rumble(q.p.device, 0.3, 60);
        } else all = false;
      }
      return all;
    }
    // Sayı sorusunun puanı: tam bilen 3, en hızlı tam bilen +1; kimse bilemezse en yakın 1
    scoreNumbers(ans) {
      const exact = this.qs.filter((q) => q.val === ans);
      const fast = exact.length > 1 ? Math.min(...exact.map((q) => (q.locked ? q.lockT : 99))) : -1;
      const near = Math.min(...this.qs.map((q) => Math.abs(q.val - ans)));
      return this.qs.map((q) => {
        const d = Math.abs(q.val - ans);
        if (d === 0) return { q, pts: exact.length > 1 && q.locked && q.lockT === fast ? 4 : 3, msg: 'Tam Bildi' };
        const pts = !exact.length && d === near && d <= 3 ? 1 : 0;
        return { q, pts, msg: pts ? 'En Yakın' : q.val + ' Dedi', buzz: 'Bilemedin' };
      });
    }
    // Dört yönlü şık: yön tuşu (kolda ayrıca Y B A X) seçer ve kilitler. Hepsi seçince true
    choices(n) {
      let all = true;
      for (const q of this.qs) {
        if (q.locked) continue;
        const c = q.p.in;
        let k = -1;
        ['up', 'right', 'down', 'left'].forEach((d, i) => { if (c.pressed(d)) k = i; });
        if (k < 0 && c.type !== 'kb') ['y', 'b', 'a', 'x'].forEach((d, i) => { if (c.pressed(d)) k = i; });
        if (k < 0 || k >= (n || 4)) { all = false; continue; }
        q.pick = k;
        q.locked = true;
        q.lockT = this.pt;
        A.play('lock', { key: q.i });
        I.rumble(q.p.device, 0.3, 60);
      }
      return all;
    }
    // Doğru şıkkı bilenler hız sırasına göre 3, 2, 1, 1
    scoreChoices(right, misses) {
      const ok = this.qs.filter((q) => q.pick === right).sort((a, b) => a.lockT - b.lockT);
      return this.qs.map((q) => {
        const r = ok.indexOf(q);
        if (r < 0) return { q, pts: 0, msg: q.pick < 0 ? 'Boş Kaldı' : misses || 'Yanlış', buzz: q.pick < 0 ? 'Geç Kaldın' : 'Yanlış' };
        let rank = 0;
        for (const o of ok) if (o.lockT < q.lockT - 0.02) rank++;
        return { q, pts: Math.max(1, 3 - rank), msg: rank === 0 ? 'İlk Bilen' : 'Bildi', buzz: 'Geç Kaldın' };
      });
    }

    // ---------- Çizim ----------
    draw(g) {
      this.paint(g);
      this.drawTop(g);
      this.drawHud(g);
      FX.draw(g);
      if (this.phase === 'card' && !this.done) {
        const t = this.pt;
        const k = t > CARD_T - 0.25 ? (CARD_T - t) / 0.25 : t * 3.4;
        const st = FG.Runner.state;
        if (st === 'play' || st === 'none') FX.banner(g, this.title, (this.last ? 'Son Tur, Puanlar İki Kat' + (this.sub ? ' · ' : '') : '') + this.sub, this.last ? '#ff5b4a' : this.accent, U.clamp(k, 0, 1));
      }
    }
    drawTop(g) {
      // sol: tur
      const lab = (this.last ? 'Son Tur' : 'Tur ' + this.round) + ' / ' + this.total;
      const lw = 236;
      Q.box(g, 24, 20, lw, 64, 16, 'rgba(20,23,38,0.9)');
      FX.text(g, lab, 24 + lw / 2, 53, 32, this.last ? '#ff8a7a' : CREAM, { shadow: false });
      // orta: kural
      if (this.phase === 'result' && this.resText) Q.tag(g, FX.fit(g, this.resText, 46, 1000), W / 2, 56, 46, { k: Q.pop(this.pt) });
      else {
        const rw = Math.min(1040, FX.textWidth(g, this.rule, 40) + 90);
        Q.box(g, W / 2 - rw / 2, 16, rw, 72, 18, 'rgba(20,23,38,0.92)');
        FX.text(g, FX.fit(g, this.rule, 40, rw - 40), W / 2, 53, 40, SUN, { shadow: false });
      }
      // sağ: kalan süre
      if (this.phase === 'play' && this.limit) {
        const left = U.clamp(1 - (this.pt - (this.limitAt || 0)) / this.limit, 0, 1);
        const x = W - 24 - lw;
        Q.box(g, x, 20, lw, 64, 16, 'rgba(20,23,38,0.9)');
        FG.Icons.draw(g, 'clock', x + 34, 52, 34, left < 0.3 ? '#ff8a7a' : CREAM, 2.6);
        Q.box(g, x + 64, 42, lw - 86, 20, 10, 'rgba(244,236,220,0.16)');
        if (left > 0.01) Q.box(g, x + 64, 42, Math.max(20, (lw - 86) * left), 20, 10, left < 0.3 ? '#ff5b4a' : SUN);
      } else if (this.team) {
        const T = this.teamTotals().list;
        const x = W - 24 - 300;
        Q.box(g, x, 20, 300, 64, 16, 'rgba(20,23,38,0.9)');
        FX.text(g, T[0].txt, x + 92, 53, 36, U.mix(T[0].color, '#ffffff', 0.25), { shadow: false });
        FX.text(g, T[1].txt, x + 208, 53, 36, U.mix(T[1].color, '#ffffff', 0.25), { shadow: false });
        FX.text(g, ':', x + 150, 50, 36, CREAM, { shadow: false });
      }
    }
    drawHud(g) {
      const y0 = H - HUD;
      g.fillStyle = '#1d2136';
      g.fillRect(0, y0, W, HUD);
      g.fillStyle = INK;
      g.fillRect(0, y0, W, 8);
      g.fillStyle = 'rgba(244,236,220,0.1)';
      g.fillRect(0, y0 + 8, W, 4);
      const top = Math.max(...this.qs.map((q) => q.pts));
      for (const q of this.qs) {
        const x = q.hx, w = q.hw, y = y0 + 24, h = HUD - 40;
        const base = q.p.teamColor || q.p.color;
        Q.box(g, x, y, w, h, 20, U.mix('#262b45', base, 0.2));
        if (this.phase === 'result' && q.won && q.mood > 0) Q.box(g, x, y, w, h, 20, null, 6, SUN);
        // zemin ışığı ve karakter
        g.fillStyle = U.mix('#262b45', q.p.color, 0.55);
        Q.box(g, x + 12, y + h - 26, 148, 14, 7, g.fillStyle);
        this.drawBody(g, q);
        const tx = x + 172, tw = w - 172 - this.widgetW(q) - 14;
        FX.text(g, FX.fit(g, q.p.name, 30, tw, 700, true), tx, y + 34, 30, CREAM, { align: 'left', body: true, weight: 700, shadow: false });
        const bump = q.gainT < 0.3 && q.gain ? 1 + Math.sin((q.gainT / 0.3) * Math.PI) * 0.25 : 1;
        FX.text(g, String(q.pts), tx, y + 92, 68 * bump, SUN, { align: 'left', shadow: false });
        const pw = FX.textWidth(g, String(q.pts), 68);
        if (top > 0 && q.pts === top) FG.Art.crown(g, tx + pw + 34, y + 88, 42);
        const ms = q.msg ? Math.max(18, Math.min(24, Math.floor((24 * tw) / Math.max(1, FX.textWidth(g, q.msg, 24, 700, true))))) : 24;
        if (q.msg && q.gainT < 2.6) FX.text(g, FX.fit(g, q.msg, ms, tw, 700, true), tx, y + 146, ms, q.won && this.phase === 'result' ? '#8fe3b0' : q.gain < 0 || q.face === 'hurt' ? '#ff9d90' : 'rgba(244,236,220,0.8)', { align: 'left', body: true, weight: 700, shadow: false });
        else if (q.streak > 1) FX.text(g, FX.fit(g, q.streak + ' Tur Üst Üste', 24, tw, 600, true), tx, y + 146, 24, 'rgba(244,236,220,0.62)', { align: 'left', body: true, weight: 600, shadow: false });
        const ww = this.widgetW(q);
        if (ww) this.widget(g, q, x + w - ww - 14, y + 12, ww, h - 24);
        // puan uçar
        if (q.gain && q.gainT < 1.3) {
          const t = q.gainT;
          g.globalAlpha = t > 0.9 ? (1.3 - t) / 0.4 : 1;
          FX.text(g, (q.gain > 0 ? '+' : '−') + Math.abs(q.gain), q.cx + 78, y0 - 6 - U.ease.outCubic(Math.min(1, t)) * 46, 64 * Q.pop(t, 0.2), q.gain > 0 ? SUN : '#ff8a7a', { stroke: INK, sw: 12 });
          g.globalAlpha = 1;
        }
      }
    }
    drawBody(g, q) {
      let y = q.cy, sq = 1, x = q.cx, ex = q.face, lean = 0;
      if (q.mood > 0 && q.face === 'happy') {
        const ph = (1.6 - q.mood) * 9;
        y -= Math.abs(Math.sin(ph)) * 34;
        sq = 1 + Math.sin(ph * 2) * 0.05;
      } else if (q.mood > 0 && q.face === 'hurt') {
        x += Math.sin(this.time * 60) * 7 * Math.min(1, q.mood);
        lean = Math.sin(this.time * 24) * 0.05;
      } else if (q.mood <= 0 && this.phase === 'play') ex = 'idle';
      C.draw(g, x, y, 158, q.look, { t: this.time, seed: q.i * 1.7, dir: q.dir, expr: ex, squash: sq, lean, wave: q.face === 'happy' && q.mood > 0 });
    }
    // Bandın sağındaki cevap alanı: varsayılan sayı seçici ya da kilit
    widgetW() { return !this.answer || (this.answer === 'press' && (this.phase === 'result' || this.done)) ? 0 : this.n > 3 ? 118 : this.n > 2 ? 150 : 230; }
    widget(g, q, x, y, w, h) {
      const cx = x + w / 2, cy = y + h / 2, show = this.phase === 'result' || this.done;
      Q.box(g, x, y, w, h, 16, 'rgba(12,14,26,0.55)');
      if (this.answer === 'num') {
        if (q.locked && !show) {
          FG.Icons.draw(g, 'lock', cx, cy - 16, 58, SUN, 2.6);
          FX.text(g, 'Kilitli', cx, cy + 40, 26, CREAM, { shadow: false });
        } else if (this.asking || show) {
          FX.text(g, String(q.val), cx, cy - (show ? 0 : 14), 84, CREAM, { shadow: false });
          if (!show) {
            Q.arrow(g, x + 28, cy - 16, 34, 3, 'rgba(244,236,220,0.7)', 0);
            Q.arrow(g, x + w - 28, cy - 16, 34, 1, 'rgba(244,236,220,0.7)', 0);
            Q.key(g, q.p, 'a', cx, cy + 50, 38);
          }
        } else FG.Icons.draw(g, 'info', cx, cy, 52, 'rgba(244,236,220,0.28)', 2.4);
      } else if (this.answer === 'dir') {
        if (show && q.pick >= 0) Q.arrow(g, cx, cy, 92, q.pick, q.won || q.gain > 0 ? '#2fbf71' : '#ff5b4a');
        else if (q.locked) {
          FG.Icons.draw(g, 'lock', cx, cy - 16, 58, SUN, 2.6);
          FX.text(g, 'Kilitli', cx, cy + 40, 26, CREAM, { shadow: false });
        } else {
          for (let i = 0; i < 4; i++) Q.arrow(g, cx + [0, 1, 0, -1][i] * 40, cy + [-1, 0, 1, 0][i] * 40, 38, i, this.asking ? CREAM : 'rgba(244,236,220,0.25)', 0);
        }
      } else if (this.answer === 'press') {
        if (q.out > 0) {
          FG.Icons.draw(g, 'close', cx, cy - 4, 62, '#ff8a7a', 3);
        } else {
          const hot = this.phase === 'play';
          g.globalAlpha = hot ? 1 : 0.4;
          if (this.moves) for (const d of [3, 1]) Q.arrow(g, cx + (d === 1 ? 1 : -1) * Math.min(76, w / 2 - 14), cy - 14, Math.min(34, w * 0.2), d, CREAM, 0);
          Q.key(g, q.p, 'a', cx, cy - 14, this.moves ? Math.min(62, w * 0.46) : 74);
          FX.text(g, this.moves || 'Bas', cx, cy + 50, 28, CREAM, { shadow: false });
          g.globalAlpha = 1;
        }
      }
    }
    destroy() { Q.clear(); if (this.dispose) this.dispose(); }
  }
  Q.Game = Game;

  // Oyuncu bayrağı: aşağıdaki bir şeyi gösteren isim etiketi
  Q.flag = (g, p, x, y, o) => {
    o = o || {};
    const s = o.size || 28, nm = FX.fit(g, p.name, s, 190, 700, true), w = FX.textWidth(g, nm, s, 700, true) + 30, h = s * 1.55;
    const ink = U.rgb(p.color).reduce((a, v, i) => a + v * [0.3, 0.59, 0.11][i], 0) > 150 ? INK : '#ffffff';
    g.save();
    g.translate(x, y);
    if (o.alpha != null) g.globalAlpha *= o.alpha;
    Q.poly(g, [-13, -5, 13, -5, 0, 14], p.color, 5);
    Q.box(g, -w / 2, -h - 3, w, h, 11, p.color, 5);
    FX.text(g, nm, 0, -h / 2 - 1, s, ink, { body: true, weight: 700, shadow: false });
    g.restore();
    return h + 14;
  };

  // ---------- Eşyalar ve figürler ----------
  // it: {k:'farm'|'sp'|'art', id, hat, col}. x, y ortası; s yaklaşık boy
  Q.ART = {
    apple: 'Elma', tomato: 'Domates', cherry: 'Kiraz', banana: 'Muz', carrot: 'Havuç', mushroom: 'Mantar', cheese: 'Peynir', lettuce: 'Marul',
    key: 'Anahtar', crown: 'Taç', sword: 'Kılıç', anchor: 'Çapa', bell: 'Zil', bomb: 'Bomba', fish: 'Balık', flower: 'Çiçek', leaf: 'Yaprak',
    star: 'Yıldız', moon: 'Ay', sun: 'Güneş', heart: 'Kalp', trophy: 'Kupa', compass: 'Pusula', potion: 'İksir', boot: 'Bot', ball: 'Top',
    note: 'Nota', book: 'Kitap', pickaxe: 'Kazma', torch: 'Meşale', chest: 'Sandık', gem: 'Elmas', letter: 'Mektup', flag: 'Bayrak',
  };
  Q.itemName = (it) => (it.k === 'farm' ? Q.Farm.KINDS[it.id].n : it.k === 'sp' ? C.spName(it.id) : Q.ART[it.id] || '');
  Q.SPC = { cat: '#ff9a4a', bear: '#a9714b', bunny: '#ff8fb8', fox: '#ff7a3d', frog: '#4fbf5a', panda: '#5a6480', robot: '#5aa9d6', penguin: '#3f6fd8', mouse: '#9aa0b8', dog: '#d9a35b', chick: '#ffc83d', dragon: '#8a5be0' };
  // Hazır çizimlerin görsel ortası kayık olanlar
  const OFF = { moon: 0.17 };
  Q.item = (g, it, x, y, s) => {
    if (it.k === 'art') return FG.Art.draw(g, it.id, x + (OFF[it.id] || 0) * s, y, s * 0.94, { thin: s > 120 });
    const id = 'it|' + it.k + '|' + it.id + '|' + (it.hat || '') + '|' + (it.col || '') + '|' + (it.dir || '') + '|' + (it.expr || '') + '|' + Math.round(s);
    const sp = Q.sprite(id, Math.ceil(s * 1.35), Math.ceil(s * 1.35), (c, w, h) => {
      if (it.k === 'farm') {
        const wd = Q.Farm.KINDS[it.id].w, tall = { cow: 124, horse: 156, donkey: 158, goat: 130 }[it.id] || 108;
        const z = Math.min((s / wd) * 100, (s / tall) * 100);
        Q.Farm.draw(c, it.id, w * 0.47, h / 2 + (tall * z) / 200, z, { mv: 0, shadow: false, hat: it.hat });
      } else C.draw(c, w / 2, h * 0.9, s * 0.98, { sp: it.id, hat: it.hat || 'none', color: it.col || Q.SPC[it.id] }, { t: 1.3, noBlink: true, noShadow: true, dir: it.dir, expr: it.expr });
    });
    Q.blit(g, sp, x - sp.w / 2, y - sp.h / 2);
  };

  // Şık kartları: dört yön, ortada boşluk. draw(g, i, x, y, w, h) içeriği çizer
  Q.drawChoices = (g, game, n, right, draw, o) => {
    o = o || {};
    const cw = o.w || 330, ch = o.h || 236, cx = o.x || W / 2, cy = o.y || 500, dx = o.dx || 400, dy = o.dy || 254;
    const show = game.phase === 'result' || game.done;
    for (let i = 0; i < n; i++) {
      const x = o.pos ? o.pos[i][0] : cx + [0, 1, 0, -1][i] * dx, y = o.pos ? o.pos[i][1] : cy + [-1, 0, 1, 0][i] * dy;
      const ok = i === right;
      const pop = show && ok ? 1 + Math.sin(Math.min(1, game.pt / 0.4) * Math.PI) * 0.08 : 1;
      g.save();
      g.translate(x, y);
      g.scale(pop, pop);
      if (show && !ok) g.globalAlpha = 0.45;
      Q.box(g, -cw / 2, -ch / 2 + 9, cw, ch, 26, INK);
      Q.box(g, -cw / 2, -ch / 2, cw, ch, 26, show && ok ? '#8fe3b0' : CREAM, 7);
      draw(g, i, 0, 0, cw, ch);
      Q.ell(g, -cw / 2 + 36, -ch / 2 + 36, 26, 26, 0, INK);
      Q.arrow(g, -cw / 2 + 36, -ch / 2 + 36, 34, i, SUN, 0);
      g.restore();
      // kim hangisini seçti
      if (show) {
        const who = game.qs.filter((q) => q.pick === i);
        who.forEach((q, k) => FX.avatar(g, q.p, x + (k - (who.length - 1) / 2) * 62, y + ch / 2 - 16, 32));
      }
    }
  };
})();
