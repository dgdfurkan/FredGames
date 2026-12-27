/* Fred Party - parçacıklar, sarsıntı, yazı ve çizim yardımcıları */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U;
  const FX = (FG.FX = { parts: [], floats: [], rings: [], shakeMag: 0, sx: 0, sy: 0 });
  FX.FONT = '"Segoe UI Variable Text", "Segoe UI", "Avenir Next", "Helvetica Neue", Arial, sans-serif';
  FX.DISPLAY = 'Bahnschrift, "Avenir Next Condensed", "DIN Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';
  FX.INK = '#1b1e2e';
  FX.CREAM = '#f4ecdc';

  FX.clear = () => {
    FX.parts.length = 0;
    FX.floats.length = 0;
    FX.rings.length = 0;
    FX.shakeMag = 0;
    FX.sx = FX.sy = 0;
  };

  // o: n, color(s), speed [min,max], life [min,max], size, size2, g, drag, shape, angle, spread, add, emoji
  FX.burst = (x, y, o) => {
    o = o || {};
    const n = o.n || 12;
    for (let i = 0; i < n; i++) {
      if (FX.parts.length > 2600) FX.parts.shift();
      const a = o.angle != null ? o.angle + (Math.random() - 0.5) * (o.spread != null ? o.spread : 0.6) : Math.random() * Math.PI * 2;
      const sp = o.speed ? U.rand(o.speed[0], o.speed[1]) : U.rand(80, 320);
      const life = o.life ? U.rand(o.life[0], o.life[1]) : U.rand(0.4, 0.9);
      const color = Array.isArray(o.color) ? U.pick(o.color) : o.color || '#ffffff';
      FX.parts.push({
        x: x + (o.jitter ? U.rand(-o.jitter, o.jitter) : 0),
        y: y + (o.jitter ? U.rand(-o.jitter, o.jitter) : 0),
        vx: Math.cos(a) * sp + (o.vx || 0),
        vy: Math.sin(a) * sp + (o.vy || 0),
        life, max: life,
        s: o.size != null ? o.size * U.rand(0.7, 1.3) : U.rand(4, 9),
        s2: o.size2 != null ? o.size2 : 0,
        color,
        g: o.g || 0,
        drag: o.drag != null ? o.drag : 1.5,
        shape: o.shape || 'c',
        rot: Math.random() * 6.28,
        vr: U.rand(-8, 8),
        add: !!o.add,
        emoji: o.emoji,
        a: o.alpha != null ? o.alpha : 1,
      });
    }
  };
  // Kutlama konfetisi: ekranın üstünden yayılır
  FX.confetti = (x, y, n, colors) => {
    for (let i = 0; i < (n || 100); i++) {
      FX.burst(x + U.rand(-700, 700), y + U.rand(-260, 0), {
        n: 1, color: colors || ['#ff5b4a', '#3d7bff', '#2fbf71', '#ffc83d', '#f4ecdc'], shape: 's',
        angle: Math.PI / 2, spread: 1.2, speed: [40, 260], life: [2.2, 3.6], size: 9, g: 420, drag: 1.2,
      });
    }
  };
  FX.ring = (x, y, o) => {
    o = o || {};
    FX.rings.push({ x, y, r0: o.r0 || 10, r1: o.r1 || 120, life: o.life || 0.45, max: o.life || 0.45, color: o.color || '#fff', w: o.w || 8 });
  };
  FX.float = (text, x, y, o) => {
    o = o || {};
    FX.floats.push({ text, x, y, vy: o.vy != null ? o.vy : -70, life: o.life || 1.1, max: o.life || 1.1, color: o.color || '#fff', size: o.size || 40 });
  };
  FX.shake = (m) => {
    if (FG.State && !FG.State.settings.shake) return;
    FX.shakeMag = Math.max(FX.shakeMag, m);
  };

  FX.update = (dt) => {
    const ps = FX.parts;
    let w = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy *= k;
      p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
      ps[w++] = p;
    }
    ps.length = w;
    FX.rings = FX.rings.filter((r) => (r.life -= dt) > 0);
    FX.floats = FX.floats.filter((f) => {
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= Math.exp(-2 * dt);
      return f.life > 0;
    });
    if (FX.shakeMag > 0.3) {
      FX.shakeMag *= Math.exp(-9 * dt);
      FX.sx = (Math.random() * 2 - 1) * FX.shakeMag;
      FX.sy = (Math.random() * 2 - 1) * FX.shakeMag;
    } else {
      FX.shakeMag = 0; FX.sx = 0; FX.sy = 0;
    }
  };

  function drawPart(g, p) {
    const t = p.life / p.max;
    const s = U.lerp(p.s2, p.s, t);
    if (s <= 0.2) return;
    g.globalAlpha = Math.min(1, t * 1.6) * p.a;
    if (p.shape === 'e') {
      FG.Art.draw(g, p.emoji, p.x, p.y, s * 2, { rot: p.rot * 0.2 });
      return;
    }
    g.fillStyle = p.color;
    if (p.shape === 'c') {
      g.beginPath();
      g.arc(p.x, p.y, s, 0, 6.2832);
      g.fill();
    } else if (p.shape === 's') {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillRect(-s, -s * 0.6, s * 2, s * 1.2);
      g.restore();
    } else if (p.shape === 'l') {
      g.strokeStyle = p.color;
      g.lineWidth = s;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
      g.stroke();
    } else if (p.shape === 'star') {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? s * 0.35 : s;
        const a = (i / 8) * 6.2832;
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      g.restore();
    }
  }

  FX.draw = (g) => {
    g.save();
    for (const p of FX.parts) if (!p.add) drawPart(g, p);
    g.globalCompositeOperation = 'lighter';
    for (const p of FX.parts) if (p.add) drawPart(g, p);
    g.globalCompositeOperation = 'source-over';
    for (const r of FX.rings) {
      const t = 1 - r.life / r.max;
      g.globalAlpha = 1 - t;
      g.strokeStyle = r.color;
      g.lineWidth = r.w * (1 - t) + 1;
      g.beginPath();
      g.arc(r.x, r.y, U.lerp(r.r0, r.r1, U.ease.outCubic(t)), 0, 6.2832);
      g.stroke();
    }
    for (const f of FX.floats) {
      const t = 1 - f.life / f.max;
      const sc = t < 0.15 ? U.ease.outBack(t / 0.15) : 1;
      g.globalAlpha = f.life < 0.3 ? f.life / 0.3 : 1;
      FX.text(g, f.text, f.x, f.y, f.size * sc, f.color, { stroke: FX.INK, sw: Math.max(4, f.size * 0.18), shadow: false });
    }
    g.restore();
  };

  // ---------- Yazı ve şekil ----------
  // Varsayılan oyun yazısı başlık fontuyla; o.body gövde fontunu seçer
  FX.font = (size, weight, body) => body
    ? (weight || 700) + ' ' + Math.round(size) + 'px ' + FX.FONT
    : '700 ' + Math.round(size) + 'px ' + FX.DISPLAY;
  FX.text = (g, s, x, y, size, color, o) => {
    o = o || {};
    size = size || 32;
    g.font = FX.font(size, o.weight, o.body);
    g.textAlign = o.align || 'center';
    g.textBaseline = o.base || 'middle';
    if (o.stroke) {
      g.lineWidth = o.sw || size * 0.16;
      g.strokeStyle = o.stroke;
      g.lineJoin = 'round';
      if (o.shadow !== false) {
        g.save();
        g.translate(0, size * 0.07);
        g.strokeText(s, x, y);
        g.restore();
      }
      g.strokeText(s, x, y);
    } else if (o.shadow !== false) {
      g.fillStyle = o.shadowColor || 'rgba(10,12,24,' + (o.shadowA != null ? o.shadowA : 0.5) + ')';
      g.fillText(s, x, y + Math.max(1.5, size * 0.06));
    }
    g.fillStyle = color || '#fff';
    g.fillText(s, x, y);
  };
  FX.textWidth = (g, s, size, weight, body) => {
    g.font = FX.font(size, weight, body);
    return g.measureText(s).width;
  };
  // Metni verilen genişliğe sığdırır, taşarsa "…" ekler
  FX.fit = (g, s, size, maxW, weight, body) => {
    s = String(s);
    if (maxW <= 0) return '';
    g.font = FX.font(size, weight, body);
    if (g.measureText(s).width <= maxW) return s;
    let lo = 0, hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (g.measureText(s.slice(0, mid) + '…').width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return s.slice(0, lo) + '…';
  };
  FX.rr = (g, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  FX.panel = (g, x, y, w, h, r, fill, stroke) => {
    FX.rr(g, x, y, w, h, r);
    g.fillStyle = fill || 'rgba(20,23,38,0.86)';
    g.fill();
    if (stroke !== false) {
      g.lineWidth = 3;
      g.strokeStyle = stroke || 'rgba(244,236,220,0.12)';
      g.stroke();
    }
  };

  // Eski emoji çağrıları çizim setine yönlenir; tanınmayan karakter çizilmez (emoji fontu hiç kullanılmaz)
  FX.emoji = (g, ch, x, y, size, rot, alpha) => {
    if (!ch) return;
    if (typeof ch === 'object') {
      // oyuncunun karakter yüzü
      g.save();
      if (alpha != null) g.globalAlpha *= alpha;
      FG.Char.drawPortrait(g, ch, x, y, size * 0.5, { bg: false });
      g.restore();
      return;
    }
    FG.Art.draw(g, ch, x, y, size * 0.92, { rot, alpha });
  };
  FX.coin = (g, x, y, r, spin) => FG.Art.coin(g, x, y, r * 2, { spin });

  // Oyuncu rozeti: karakter portresi
  FX.avatar = (g, p, x, y, r, o) => {
    o = o || {};
    g.save();
    if (o.dead) g.globalAlpha *= 0.5;
    FG.Char.drawPortrait(g, FG.Char.lookOf(p), x, y, r, { ring: o.ring, expr: o.dead ? 'hurt' : o.expr });
    if (o.dead) FG.Art.skull(g, x + r * 0.62, y - r * 0.62, r * 0.8);
    g.restore();
  };

  // ---------- Bölünmüş ekran yerleşimi ----------
  FX.views = (n) => {
    const W = FG.W, H = FG.H, gap = 6;
    const hw = (W - gap) / 2, hh = (H - gap) / 2;
    if (n <= 1) return [{ x: 0, y: 0, w: W, h: H }];
    if (n === 2) return [{ x: 0, y: 0, w: hw, h: H }, { x: hw + gap, y: 0, w: hw, h: H }];
    return [
      { x: 0, y: 0, w: hw, h: hh },
      { x: hw + gap, y: 0, w: hw, h: hh },
      { x: 0, y: hh + gap, w: hw, h: hh },
      { x: hw + gap, y: hh + gap, w: hw, h: hh },
    ].slice(0, n);
  };

  // ---------- Oyuncu kartları (HUD) ----------
  // items: [{p, value, sub, dead, highlight}]
  FX.cards = (g, items, o) => {
    o = o || {};
    const n = items.length;
    const w = o.w || 330, h = o.h || 84, gap = o.gap || 22;
    const total = n * w + (n - 1) * gap;
    let x = o.x != null ? o.x : (FG.W - total) / 2;
    const y = o.y != null ? o.y : 18;
    const vertical = !!o.vertical;
    items.forEach((it, i) => {
      const cx = vertical ? x : x + i * (w + gap);
      const cy = vertical ? y + i * (h + gap) : y;
      FX.card(g, it, cx, cy, w, h);
    });
  };
  FX.card = (g, it, x, y, w, h) => {
    const p = it.p;
    g.save();
    if (it.dead) g.globalAlpha = 0.55;
    FX.rr(g, x, y, w, h, 16);
    g.fillStyle = 'rgba(20,23,38,0.88)';
    g.fill();
    g.lineWidth = it.highlight ? 4 : 3;
    g.strokeStyle = it.highlight ? '#ffc83d' : 'rgba(244,236,220,0.1)';
    g.stroke();
    g.save();
    FX.rr(g, x, y, w, h, 16);
    g.clip();
    g.fillStyle = p.color;
    g.fillRect(x, y, 7, h);
    if (p.teamColor) {
      g.fillStyle = p.teamColor;
      g.fillRect(x + 7, y + h - 6, w, 6);
    }
    g.restore();
    const r = h * 0.36;
    FX.avatar(g, p, x + 16 + r, y + h / 2, r, { dead: it.dead });
    const tx = x + 28 + r * 2;
    const vs = Math.min(42, h * 0.5);
    const iw = it.icon ? vs * 0.8 + 8 : 0;
    const vw = it.value != null ? FX.textWidth(g, String(it.value), vs) + 26 + iw : 14;
    const ns = Math.min(25, h * 0.29), ss = Math.min(19, h * 0.23);
    const ny = it.sub ? y + h * 0.34 : y + h / 2;
    FX.text(g, FX.fit(g, p.name, ns, x + w - vw - tx, 700, true), tx, ny, ns, '#f4ecdc', { align: 'left', body: true, weight: 700, shadow: false });
    if (it.sub) FX.text(g, FX.fit(g, it.sub, ss, x + w - 14 - tx, 600, true), tx, y + h * 0.7, ss, 'rgba(244,236,220,0.62)', { align: 'left', weight: 600, body: true, shadow: false });
    if (it.value != null) {
      const vy = y + h * (it.sub ? 0.4 : 0.5);
      FX.text(g, String(it.value), x + w - 16, vy, vs, it.valueColor || '#ffc83d', { align: 'right', shadow: false });
      if (it.icon) FG.Icons.draw(g, it.icon, x + w - vw + 10 + vs * 0.4, vy, vs * 0.8, it.valueColor || '#ffc83d', 2.4);
    }
    g.restore();
  };

  // Ortak geri sayım rozeti (oyun başı ve tur arası aynı görünür)
  FX.countBadge = (g, n, f, label) => {
    g.save();
    g.fillStyle = 'rgba(12,14,26,0.32)';
    g.fillRect(0, 0, FG.W, FG.H);
    g.translate(FG.W / 2, FG.H / 2);
    const k = Math.min(1, f * 3);
    const sc = U.ease.outBack(k) * (f > 0.85 ? 1 - (f - 0.85) * 2 : 1);
    g.globalAlpha = f > 0.88 ? Math.max(0, (1 - f) / 0.12) : 1;
    g.scale(sc, sc);
    g.rotate((1 - k) * -0.25);
    const fill = ['#2fbf71', '#ffc83d', '#ff5b4a'][n - 1] || FX.CREAM;
    g.beginPath();
    g.arc(0, 12, 150, 0, Math.PI * 2);
    g.fillStyle = FX.INK;
    g.fill();
    g.beginPath();
    g.arc(0, 0, 150, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = FX.INK;
    g.stroke();
    FX.text(g, String(n), 0, 6, 200, FX.INK, { shadow: false });
    g.restore();
    if (label) FX.text(g, label, FG.W / 2, FG.H / 2 + 250, 56, FX.CREAM, { shadowColor: FX.INK, shadowA: 1 });
  };

  // Ekran ortası duyuru
  FX.banner = (g, title, sub, color, t) => {
    const a = t == null ? 1 : U.clamp(t, 0, 1);
    const k = t == null ? 1 : U.ease.outCubic(Math.min(1, a * 1.4));
    const H = sub ? 220 : 170, y0 = FG.H / 2 - H / 2;
    g.save();
    g.globalAlpha = Math.min(1, a * 2.5);
    g.fillStyle = 'rgba(20,23,38,0.92)';
    g.fillRect(0, y0, FG.W * k, H);
    g.fillStyle = color || '#ffc83d';
    g.fillRect(0, y0 - 8, FG.W * k, 8);
    g.fillRect(FG.W * (1 - k), y0 + H, FG.W * k, 8);
    g.globalAlpha *= U.clamp(a * 3 - 0.6, 0, 1);
    FX.text(g, title, FG.W / 2, y0 + (sub ? 82 : H / 2), 88, '#f4ecdc', { shadowColor: '#000' });
    if (sub) FX.text(g, sub, FG.W / 2, y0 + 162, 32, 'rgba(244,236,220,0.75)', { body: true, weight: 600, shadow: false });
    g.restore();
  };

  // Kenar karartması
  let vigCache = null;
  FX.vignette = (g, strength) => {
    if (!vigCache) {
      const c = document.createElement('canvas');
      c.width = 480; c.height = 270;
      const cg = c.getContext('2d');
      const grd = cg.createRadialGradient(240, 135, 60, 240, 135, 290);
      grd.addColorStop(0, 'rgba(0,0,0,0)');
      grd.addColorStop(1, 'rgba(0,0,0,0.75)');
      cg.fillStyle = grd;
      cg.fillRect(0, 0, 480, 270);
      vigCache = c;
    }
    g.save();
    g.globalAlpha = strength == null ? 0.6 : strength;
    g.drawImage(vigCache, 0, 0, FG.W, FG.H);
    g.restore();
  };

  // ---------- Turlu oyunlar için ortak yönetici ----------
  class Rounds {
    constructor(ctx, need, onReset) {
      this.ctx = ctx;
      this.need = need;
      this.onReset = onReset;
      this.team = ctx.mode === 'team';
      this.keys = this.team ? ctx.teams.map((t) => t.id) : ctx.players.map((p) => p.slot);
      this.wins = {};
      this.keys.forEach((k) => (this.wins[k] = 0));
      this.round = 1;
      this.phase = 'play';
      this.t = 0;
      this.last = undefined;
      this.over = false;
      this.beep = 0;
    }
    keyOf(p) { return this.team ? p.team : p.slot; }
    nameOf(k) {
      if (k == null) return '';
      if (this.team) return this.ctx.teams.find((t) => t.id === k).name;
      return this.ctx.players.find((p) => p.slot === k).name;
    }
    colorOf(k) {
      if (k == null) return '#aaaaaa';
      if (this.team) return this.ctx.teams.find((t) => t.id === k).color;
      return this.ctx.players.find((p) => p.slot === k).color;
    }
    // Hayattaki oyunculara göre tur bitti mi? Bittiyse kazanan anahtarını (veya null=berabere) döndürür.
    check(alivePlayers) {
      if (this.team) {
        const ts = new Set(alivePlayers.map((p) => p.team));
        if (ts.size <= 1) return { done: true, winner: ts.size === 1 ? [...ts][0] : null };
        return { done: false };
      }
      if (alivePlayers.length <= 1 && this.ctx.players.length > 1) return { done: true, winner: alivePlayers.length ? alivePlayers[0].slot : null };
      if (this.ctx.players.length === 1 && alivePlayers.length === 0) return { done: true, winner: null };
      return { done: false };
    }
    finish(winner, extra) {
      if (this.phase !== 'play') return;
      this.last = winner;
      if (winner != null) this.wins[winner]++;
      this.phase = 'inter';
      this.t = 2.8;
      if (winner != null && this.keys.length > 1) {
        for (const p of this.ctx.players) if (this.keyOf(p) !== winner) FG.Input.feel(p.device, 'lose', 'Turu Kaybettin');
      }
      FG.Audio.play(winner != null ? 'ready' : 'fail');
      if ((winner != null && this.wins[winner] >= this.need) || (this.ctx.players.length === 1)) {
        this.over = true;
        this.ctx.end(this.result(extra));
      }
    }
    result(extra) {
      const scores = {}, display = {};
      this.ctx.players.forEach((p) => {
        const w = this.wins[this.keyOf(p)] || 0;
        scores[p.slot] = w * 1000 + (extra && extra[p.slot] ? extra[p.slot].score || 0 : 0);
        display[p.slot] = (this.team ? 'Takım: ' : '') + w + ' tur' + (extra && extra[p.slot] && extra[p.slot].text ? ' • ' + extra[p.slot].text : '');
      });
      const r = { scores, display };
      if (this.team) {
        r.teamScores = {};
        this.keys.forEach((k) => (r.teamScores[k] = this.wins[k]));
      }
      return r;
    }
    // true dönerse oyun mantığı tam çalışır
    update(dt) {
      if (this.phase === 'play') return true;
      if (this.over) return false;
      this.t -= dt;
      if (this.phase === 'inter' && this.t <= 0) {
        this.round++;
        this.onReset();
        this.phase = 'count';
        this.t = 2.4;
        this.beep = 3;
      } else if (this.phase === 'count') {
        const n = Math.ceil(this.t / 0.8);
        if (n < this.beep && n > 0) {
          this.beep = n;
          FG.Audio.play('count');
        }
        if (this.t <= 0) {
          this.phase = 'play';
          FG.Audio.play('go');
        }
      }
      return false;
    }
    get frozen() { return this.phase === 'count'; }
    draw(g) {
      if (this.phase === 'inter') {
        const k = this.last;
        const t = 2.8 - this.t;
        const title = this.over ? (k != null ? this.nameOf(k) + ' Maçı Aldı' : 'Berabere') : k != null ? this.nameOf(k) + ' Turu Aldı' : 'Bu Tur Berabere';
        const sub = this.over ? 'Maç Bitti' : 'Tur ' + this.round + '   ' + this.keys.map((kk) => this.nameOf(kk) + ' ' + this.wins[kk]).join('   ');
        FX.banner(g, title, sub, this.colorOf(k), t * 2.5);
      } else if (this.phase === 'count') {
        const n = Math.max(1, Math.ceil(this.t / 0.8));
        const f = 1 - ((this.t / 0.8) % 1);
        FX.countBadge(g, n, f, this.label ? 'Tur ' + this.round + ' · ' + this.label : 'Tur ' + this.round);
      }
    }
    pips(g, k, x, y, size) {
      const s = size || 14;
      for (let i = 0; i < this.need; i++) {
        g.beginPath();
        g.arc(x + i * (s * 2.4), y, s, 0, 6.2832);
        g.fillStyle = i < this.wins[k] ? '#ffc83d' : 'rgba(244,236,220,0.16)';
        g.fill();
        g.lineWidth = 2.5;
        g.strokeStyle = FX.INK;
        g.stroke();
      }
    }
  }
  FG.Rounds = Rounds;
})();
