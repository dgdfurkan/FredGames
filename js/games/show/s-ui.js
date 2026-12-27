/* Altın Koltuk - ekrandaki yazılar: soru, şıklar, jokerler, para basamakları, rol kartları, sonuç kartları.
   Oyunun kendisi s-game.js içinde, burada yalnızca çizim var. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, I = FG.Input, C = FG.Char, Q = FG.Quick;
  const S = FG.Show, money = S.money, G = S.Game.prototype;
  const { INK, CREAM, TAU } = Q;
  const GOLD = '#ffc83d', GREEN = '#2fbf71', RED = '#e0452f', PLUM = '#2a1838', PLUM_L = '#43285a', MUTE = 'rgba(244,236,220,0.62)';
  const L4 = 'ABCD';
  const T0 = { shadow: false };

  // yazıyı sığana kadar küçültür
  const fitT = (g, s, x, y, size, maxW, color, o) => {
    let z = size;
    const w = FX.textWidth(g, s, size, o && o.weight, o && o.body);
    if (w > maxW) z = Math.max(size * 0.5, Math.floor((size * maxW) / w));
    FX.text(g, s, x, y, z, color, o || T0);
    return z;
  };
  const wrap = (g, s, size, maxW, weight, body) => {
    const out = [];
    let line = '';
    g.font = FX.font(size, weight, body);
    for (const w of String(s).split(' ')) {
      const n = line ? line + ' ' + w : w;
      if (line && g.measureText(n).width > maxW) { out.push(line); line = w; }
      else line = n;
    }
    if (line) out.push(line);
    return out;
  };
  // koyu mor levha: altın ince çizgi, alt gölge
  const plate = (g, x, y, w, h, r, fill, edge) => {
    Q.box(g, x, y + 7, w, h, r, 'rgba(8,4,16,0.75)');
    Q.box(g, x, y, w, h, r, fill || PLUM, 5);
    if (edge) Q.box(g, x + 6, y + 6, w - 12, h - 12, Math.max(4, r - 5), null, 2.5, edge);
  };
  // dört yön tuşu
  const pad = (g, x, y, s) => {
    Q.box(g, x - s / 2, y - s / 2, s, s, s * 0.24, CREAM, s * 0.08);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; Q.arrow(g, x + Math.sin(a) * s * 0.26, y - Math.cos(a) * s * 0.26, s * 0.3, i, INK, 0); }
  };
  // ipucu satırı: [[tuş, yazı], ...] sığdığı kadar çizilir, toplam genişliği döner
  const hints = (g, p, list, x, y, s, maxW, color) => {
    let cx = x;
    for (const [b, text] of list) {
      const tw = FX.textWidth(g, text, s * 0.7, 800, true);
      const lab = b === 'nav' ? '' : I.label(p.device, b) || b.toUpperCase();
      const kw = b === 'nav' ? s : p.in.type === 'kb' ? Math.max(s, FX.textWidth(g, lab, lab.length > 2 ? s * 0.4 : s * 0.56) + s * 0.5) : s;
      if (cx + kw + 8 + tw > x + maxW + 2) break;
      if (b === 'nav') pad(g, cx + s / 2, y, s);
      else Q.key(g, p, b, cx + kw / 2, y, s);
      cx += kw + 8;
      FX.text(g, text, cx, y + 1, s * 0.7, color || CREAM, { align: 'left', body: true, weight: 800, shadow: false });
      cx += tw + 18;
    }
    return cx - x - 18;
  };
  const hintsW = (g, p, list, s) => {
    let w = 0;
    for (const [b, text] of list) {
      const lab = b === 'nav' ? '' : I.label(p.device, b) || b.toUpperCase();
      const kw = b === 'nav' ? s : p.in.type === 'kb' ? Math.max(s, FX.textWidth(g, lab, lab.length > 2 ? s * 0.4 : s * 0.56) + s * 0.5) : s;
      w += kw + 8 + FX.textWidth(g, text, s * 0.7, 800, true) + 18;
    }
    return w - 18;
  };
  const midHints = (g, p, list, cx, y, s, color) => { const w = hintsW(g, p, list, s); hints(g, p, list, cx - w / 2, y, s, w + 10, color); };

  // joker simgeleri
  const ICON = {
    half(g, s, c) { FX.text(g, '50', -s * 0.24, -s * 0.1, s * 0.46, c, T0); FX.text(g, '50', s * 0.26, s * 0.2, s * 0.46, c, T0); g.lineWidth = s * 0.07; g.strokeStyle = c; g.beginPath(); g.moveTo(-s * 0.22, s * 0.4); g.lineTo(s * 0.24, -s * 0.38); g.stroke(); },
    crowd(g, s, c) { for (const [x, y, k] of [[-0.3, 0.02, 0.8], [0.3, 0.02, 0.8], [0, 0.06, 1]]) { Q.ell(g, x * s, (y - 0.2) * s, 0.15 * s * k, 0.15 * s * k, 0, c); g.beginPath(); g.ellipse(x * s, (y + 0.28) * s, 0.24 * s * k, 0.26 * s * k, 0, Math.PI, 0); g.fillStyle = c; g.fill(); } },
    phone(g, s, c) { g.save(); g.rotate(-0.7); g.lineWidth = s * 0.17; g.lineCap = 'round'; g.strokeStyle = c; g.beginPath(); g.arc(0, s * 0.16, s * 0.36, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); Q.box(g, -s * 0.46, -s * 0.03, s * 0.25, s * 0.26, s * 0.07, c); Q.box(g, s * 0.21, -s * 0.03, s * 0.25, s * 0.26, s * 0.07, c); g.restore(); },
    double(g, s, c) { FX.text(g, 'x2', 0, s * 0.03, s * 0.74, c, T0); },
    swap(g, s, c) { g.lineWidth = s * 0.11; g.strokeStyle = c; g.lineCap = 'round'; for (const d of [0, Math.PI]) { g.save(); g.rotate(d); g.beginPath(); g.arc(0, 0, s * 0.31, Math.PI * 1.08, Math.PI * 1.82); g.stroke(); const a = Math.PI * 1.88; g.translate(Math.cos(a) * s * 0.31, Math.sin(a) * s * 0.31); g.rotate(a + Math.PI / 2); Q.poly(g, [s * 0.2, 0, -s * 0.05, -s * 0.17, -s * 0.05, s * 0.17], c); g.restore(); } },
    leave(g, s, c) { Q.box(g, -s * 0.34, -s * 0.4, s * 0.42, s * 0.8, s * 0.06, null, s * 0.09, c); Q.arrow(g, s * 0.2, 0, s * 0.6, 1, c, 0); },
    time(g, s, c) { Q.ell(g, 0, s * 0.05, s * 0.36, s * 0.36, 0, null, s * 0.1, c); g.beginPath(); g.moveTo(0, -s * 0.14); g.lineTo(0, s * 0.06); g.lineTo(s * 0.14, s * 0.14); g.lineWidth = s * 0.08; g.lineCap = 'round'; g.stroke(); Q.box(g, -s * 0.09, -s * 0.48, s * 0.18, s * 0.12, 2, c); },
    lock(g, s, c) { Q.box(g, -s * 0.28, -s * 0.06, s * 0.56, s * 0.42, s * 0.08, c); g.beginPath(); g.arc(0, -s * 0.08, s * 0.18, Math.PI, 0); g.lineWidth = s * 0.1; g.strokeStyle = c; g.stroke(); },
  };
  const icon = (g, id, x, y, s, c) => { g.save(); g.translate(x, y); ICON[id](g, s, c); g.restore(); };

  // ---------- yerleşim ----------
  const QX = 60, QW = 1800, QY = 634, QH = 128;
  const optR = (i) => ({ x: i % 2 ? 968 : 60, y: 784 + (i >> 1) * 102, w: 892, h: 88 });
  const JY = 542, JH = 62, JW = 236;
  const jokR = (i) => ({ x: 60 + i * (JW + 12), y: JY, w: JW, h: JH });
  G.burstOpt = function (i, colors) {
    const r = optR(i);
    for (let k = 0; k < 5; k++) FX.burst(r.x + (r.w * (k + 0.5)) / 5, r.y + r.h / 2, { n: 9, color: colors, shape: 's', speed: [120, 460], life: [0.4, 0.9], size: 9, g: 700 });
  };

  // =========================================================
  G.drawUI = function (g) {
    const P = this.phase, u = this.ui || (this.ui = { lad: 0, joy: 0, sum: 0 });
    if (P === 'wait') return;
    if (P === 'roles') return this.drawRoles(g);
    const inQ = this.q && (P !== 'ask' || this.qOn) && P !== 'open' && P !== 'over' && P !== 'done' && P !== 'ladder' && P !== 'unlock';
    u.lad += ((P === 'open' || P === 'over' || P === 'done' ? 0 : 1) - u.lad) * 0.12;
    if (u.lad > 0.01) this.drawLadder(g, 1564 + (1 - U.ease.outCubic(u.lad)) * 380);
    if (P === 'open') this.drawOpen(g);
    else if (P === 'ladder') this.drawNext(g);
    else if (P === 'ask' && !this.qOn) this.drawBlank(g);
    if (inQ) {
      this.drawQuestion(g);
      this.drawOptions(g);
      if (this.shown && this.result !== 'miss') this.drawNote(g);
      else if (P !== 'ask' || this.opened >= 4) this.drawJokers(g);
    }
    if (P === 'think') this.drawPend(g);
    else if (P === 'vote') this.drawVote(g);
    else if (P === 'phone') this.drawPhone(g);
    else if (P === 'dbl') this.drawStamp(g, 'Çift Cevap Hazır', 'İlk cevabın yanlışsa bir hakkın daha olacak', GOLD);
    else if (P === 'final') this.drawFinal(g);
    else if (P === 'reveal') this.drawReveal(g);
    else if (P === 'unlock') this.drawUnlock(g);
    else if (P === 'timeout') this.drawStamp(g, 'Süre Doldu', this.safeMoney ? 'Barajdaki ' + money(this.safeMoney) + ' cebinde kalıyor' : 'Henüz baraj geçilmemişti', RED);
    else if (P === 'left') this.drawStamp(g, 'Yarışmadan Çekildi', 'Eve ' + money(this.nowMoney) + ' ile dönüyor', GOLD);
    else if (P === 'over') this.drawOver(g);
    if (this.sure > 0 && P !== 'think') this.bubble(g, 'host', ['Emin misin?'], null, 46);
    if (P !== 'done') this.drawStrip(g);
  };

  // ---------- para basamakları ----------
  G.drawLadder = function (g, x) {
    const N = this.N, P = this.phase, rh = Math.min(43, 556 / N), h = N * rh + 28, y0 = 26, w = 300;
    plate(g, x, y0, w, h, 18, 'rgba(34,18,48,0.94)', 'rgba(255,200,61,0.55)');
    const yOf = (i) => y0 + 14 + (N - 1 - i) * rh;
    const done = P === 'reveal' && this.shown && this.result === 'right';
    // yürüyen altın imleç
    const cy = yOf(Math.max(0, Math.min(N - 1, this.lad)));
    Q.box(g, x + 10, cy + 1, w - 20, rh - 2, 9, done ? GREEN : GOLD);
    for (let i = 0; i < N; i++) {
      const y = yOf(i) + rh / 2, cur = Math.abs(this.lad - i) < 0.5, gate = this.safe.includes(i), past = i < this.won;
      const col = cur ? INK : gate ? '#fff2c0' : past ? '#8fe0ae' : 'rgba(244,236,220,0.6)';
      const fs = Math.min(27, rh * 0.66);
      FX.text(g, String(i + 1), x + 46, y + 1, fs * 0.86, cur ? INK : 'rgba(244,236,220,0.45)', { align: 'right', shadow: false });
      if (past && !cur) { g.beginPath(); g.moveTo(x + 58, y); g.lineTo(x + 64, y + 6); g.lineTo(x + 75, y - 7); g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#6fd69a'; g.stroke(); }
      else if (gate) this.gem(g, x + 66, y, rh * 0.24, cur ? INK : GOLD);
      FX.text(g, money(this.sums[i]), x + w - 22, y + 1, fs, col, { align: 'right', shadow: false });
    }
  };
  G.gem = function (g, x, y, r, c) { Q.poly(g, [x, y - r * 1.25, x + r, y, x, y + r * 1.25, x - r, y], c); };

  // ---------- soru ve şıklar ----------
  G.drawQuestion = function (g) {
    const q = this.q, P = this.phase, k = P === 'ask' ? U.ease.outBack(U.clamp((this.pt - 2) / 0.4, 0, 1)) : 1;
    if (!this.qA || this.qA.id !== q.id) this.qA = { id: q.id };
    g.save();
    g.translate(960, QY + QH / 2);
    g.scale(0.7 + 0.3 * k, k);
    g.translate(-960, -(QY + QH / 2));
    Q.box(g, QX, QY + 9, QW, QH, 26, 'rgba(8,4,16,0.75)');
    Q.box(g, QX, QY, QW, QH, 26, CREAM, 7);
    Q.box(g, QX + 9, QY + 9, QW - 18, QH - 18, 19, null, 3, '#c98a1c');
    // konu etiketi
    const cat = S.CATS[q.cat], tw = FX.textWidth(g, cat, 23, 900, true) + 36;
    Q.box(g, QX + 36, QY - 20, tw, 38, 12, '#8a2446', 5);
    FX.text(g, cat, QX + 36 + tw / 2, QY, 23, '#fff', { body: true, weight: 900, shadow: false });
    const one = FX.textWidth(g, q.q, 52) <= QW - 90;
    if (one) FX.text(g, q.q, 960, QY + QH / 2 + 5, 52, INK, T0);
    else {
      const L = wrap(g, q.q, 44, QW - 120);
      L.slice(0, 2).forEach((s, i) => FX.text(g, s, 960, QY + QH / 2 + 5 + (i - (Math.min(2, L.length) - 1) / 2) * 48, 44, INK, T0));
    }
    // süre çizgisi: levhanın altından içeri doğru kısalır
    if (this.limit && (P === 'think' || P === 'half' || P === 'dbl')) {
      const f = U.clamp(this.left / this.limit, 0, 1), hot = this.left < 10, bw = (QW - 60) * f;
      Q.box(g, QX + 30, QY + QH - 7, QW - 60, 14, 7, INK);
      if (bw > 4) Q.box(g, 960 - bw / 2, QY + QH - 5, bw, 10, 5, hot ? (Math.sin(this.t * 16) > 0 ? '#ff8a78' : RED) : f > 0.5 ? GREEN : GOLD);
    }
    g.restore();
  };
  G.drawOptions = function (g) {
    const P = this.phase, seat = this.seat, cur = P === 'think' ? (this.pend ? (this.pend.k === 'opt' ? this.pend.i : -1) : this.cur.r ? (this.cur.r - 1) * 2 + this.cur.c : -1) : -1;
    const final = P === 'final' || (P === 'reveal' && !this.shown);
    for (let i = 0; i < 4; i++) {
      if (i >= this.opened) continue;
      const r = optR(i), out = this.out[i], sel = this.sel === i, ok = this.shown && this.result !== 'miss' && i === this.q.ok, no = this.shown && sel && !ok;
      const pend = this.pend && this.pend.k === 'opt' && this.pend.i === i, on = cur === i;
      const k = P === 'ask' && i === this.opened - 1 ? U.ease.outBack(U.clamp((this.pt - this.optT) / 0.3, 0, 1)) : 1;
      let fill = PLUM, ink = CREAM, tab = GOLD, tabInk = INK;
      if (ok) { fill = Math.sin(this.pt * 18) > 0 || this.pt > 1.1 ? GREEN : '#1f7d4c'; ink = '#fff'; tab = '#fff'; }
      else if (no) { fill = RED; ink = '#fff'; tab = '#fff'; }
      else if (sel || pend) { fill = GOLD; ink = INK; tab = INK; tabInk = GOLD; }
      g.save();
      g.translate(r.x + r.w / 2 + (no && this.pt < 1 ? Math.sin(this.pt * 60) * 7 * (1 - this.pt) : 0), r.y + r.h / 2);
      const z = k * (pend ? 1.02 + Math.sin(this.t * 7) * 0.008 : sel && final ? 1.015 + Math.sin(this.t * 5) * 0.012 : 1);
      g.scale(z, z);
      g.translate(-r.w / 2, -r.h / 2);
      if (out) g.globalAlpha = 0.28;
      else if ((final || (this.shown && !ok && !no)) && !sel) g.globalAlpha = 0.62;
      if (on && !out && !pend) { Q.box(g, -9, -9, r.w + 18, r.h + 18, 27, seat.p.color, 5); }
      Q.box(g, 0, 8, r.w, r.h, 20, 'rgba(8,4,16,0.75)');
      Q.box(g, 0, 0, r.w, r.h, 20, fill, 6);
      Q.box(g, 7, 7, r.w - 14, r.h - 14, 14, null, 2.5, ok || no || sel || pend ? 'rgba(255,255,255,0.45)' : 'rgba(255,200,61,0.4)');
      Q.box(g, 16, 15, 60, r.h - 30, 12, tab);
      FX.text(g, L4[i], 46, r.h / 2 + 3, 42, tabInk, T0);
      const pollW = this.poll && !out ? 150 : 0;
      if (!out) fitT(g, this.q.opts[i], 98, r.h / 2 + 3, 44, r.w - 130 - pollW - (this.tip && this.tip.i === i ? 60 : 0), ink, { align: 'left', shadow: false });
      if (pollW) {
        const v = this.poll[i], bx = r.w - 152;
        Q.box(g, bx, r.h - 27, 84, 10, 5, 'rgba(0,0,0,0.35)');
        if (v > 3) Q.box(g, bx, r.h - 27, 84 * (v / 100), 10, 5, sel || pend ? INK : '#7fe6e0');
        FX.text(g, '%' + v, r.w - 110, r.h / 2 - 8, 32, sel || pend ? INK : '#b8f4f0', T0);
      }
      if (this.tip && this.tip.i === i && !out) icon(g, 'phone', r.w - (pollW ? 190 : 46), r.h / 2, 40, sel || pend ? INK : '#ffd9a0');
      g.restore();
    }
  };
  G.drawBlank = function (g) {
    // ışıklar inerken boş levha süzülür
    const k = U.clamp(this.pt / 1.2, 0, 1);
    g.save();
    g.globalAlpha = k * 0.85;
    Q.box(g, QX, QY, QW, QH, 26, 'rgba(26,14,38,0.9)', 5);
    fitT(g, (this.idx + 1) + '. Soru', 960, QY + QH / 2 + 4, 56, 900, 'rgba(255,200,61,' + (0.35 + 0.65 * k).toFixed(2) + ')');
    g.restore();
  };

  // ---------- jokerler ----------
  G.drawJokers = function (g) {
    const P = this.phase, act = P === 'think', seat = this.seat;
    if (this.jokShake) { this.jokShake.t -= 1 / 60; if (this.jokShake.t <= 0) this.jokShake = null; }
    S.JOK.forEach((id, i) => {
      const r = jokR(i), st = this.jokerState(id), leave = id === 'leave';
      const on = act && this.cur.r === 0 && this.cur.c === i, pend = this.pend && this.pend.k === 'jok' && this.pend.id === id;
      const sh = this.jokShake && this.jokShake.id === id ? Math.sin(this.jokShake.t * 60) * 6 : 0;
      g.save();
      g.translate(r.x + sh, r.y);
      if (!act && P !== 'half' && P !== 'dbl') g.globalAlpha = 0.5;
      if (on) Q.box(g, -7, -7, r.w + 14, r.h + 14, 21, seat.p.color, 5);
      Q.box(g, 0, 6, r.w, r.h, 16, 'rgba(8,4,16,0.75)');
      const live = st === 'on';
      Q.box(g, 0, 0, r.w, r.h, 16, pend ? GOLD : !live ? '#1e1229' : leave ? '#5a2030' : PLUM_L, 5);
      const ink = pend ? INK : live ? CREAM : 'rgba(244,236,220,0.34)';
      const label = leave ? 'Çekil' : S.JOKERS[id].n;
      icon(g, st === 'lock' && !leave ? 'lock' : id, 36, r.h / 2, 38, pend ? INK : live ? GOLD : ink);
      const sub = leave ? (this.won ? money(this.nowMoney) : '1 soru bil') : st === 'used' ? 'Kullanıldı' : st === 'lock' ? S.JOKERS[id].open + '. barajda açılır' : '';
      if (sub) {
        fitT(g, label, 66, r.h / 2 - 9, 25, r.w - 78, ink, { align: 'left', shadow: false });
        fitT(g, sub, 66, r.h / 2 + 16, 17, r.w - 78, pend ? INK : live ? '#ffd9a0' : ink, { align: 'left', body: true, weight: 700, shadow: false });
      } else fitT(g, label, 66, r.h / 2 + 2, 28, r.w - 78, ink, { align: 'left', shadow: false });
      if (st === 'used') { g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = 'rgba(224,69,47,0.75)'; g.beginPath(); g.moveTo(16, r.h - 14); g.lineTo(58, 14); g.stroke(); }
      if (id === 'double' && this.dbl) Q.box(g, 0, 0, r.w, r.h, 16, null, 5, GOLD);
      g.restore();
    });
  };
  G.drawNote = function (g) {
    const n = this.q.note, k = U.clamp((this.pt - (this.phase === 'reveal' ? 1.1 : 0.3)) / 0.3, 0, 1);
    if (!n || k <= 0) return;
    g.save();
    g.globalAlpha = k;
    const w = Math.min(1480, FX.textWidth(g, n, 32, 700, true) + 200);
    plate(g, 60, JY - 2 + (1 - k) * 20, w, JH, 16, 'rgba(42,24,56,0.96)', 'rgba(255,200,61,0.45)');
    FX.text(g, 'Bilgi', 90, JY + 30 + (1 - k) * 20, 28, GOLD, { align: 'left', shadow: false });
    fitT(g, n, 172, JY + 30 + (1 - k) * 20, 30, w - 200, CREAM, { align: 'left', body: true, weight: 700, shadow: false });
    g.restore();
  };

  // ---------- konuşma balonu ----------
  G.bubble = function (g, who, lines, keys, size) {
    const h = this.stage.headOf(who), s = size || 44, p = keys && keys.p;
    let w = 0;
    for (const l of lines) w = Math.max(w, FX.textWidth(g, l, s));
    if (keys) w = Math.max(w, hintsW(g, p, keys.list, 44));
    w = Math.min(w + 70, this.phase === 'open' ? 1040 : 720);
    const bh = lines.length * s * 1.16 + (keys ? 62 : 0) + 34;
    const x = this.phase === 'open' ? h.x - w / 2 : Math.max(24, Math.min(h.x - w * 0.62, (this.stage.drop > 0.3 ? 668 : 900) - w)), y = Math.max(20, h.y - bh - 34);
    g.save();
    const k = 0.96 + 0.04 * Math.sin(this.t * 4);
    g.translate(h.x, y + bh); g.scale(k, k); g.translate(-h.x, -(y + bh));
    Q.poly(g, [h.x - 26, y + bh - 6, h.x + 24, y + bh - 6, h.x + 8, y + bh + 34], CREAM, 7);
    Q.box(g, x, y, w, bh, 26, CREAM, 7);
    g.fillStyle = CREAM; g.fillRect(h.x - 21, y + bh - 14, 40, 12);
    lines.forEach((l, i) => fitT(g, l, x + w / 2, y + 24 + s * 0.52 + i * s * 1.16, s, w - 50, INK));
    if (keys) midHints(g, p, keys.list, x + w / 2, y + bh - 42, 44, INK);
    g.restore();
  };
  G.drawPend = function (g) {
    const p = this.pend, sp = this.seat.p;
    if (!p) return;
    if (p.k === 'opt') this.bubble(g, 'host', [L4[p.i] + ' Şıkkı. Son kararın mı?'], { p: sp, list: [['a', 'Son Kararım'], ['b', 'Vazgeç']] }, 46);
    else {
      const id = p.id, t = id === 'leave' ? [money(this.nowMoney) + ' senin.', 'Çekiliyor musun?'] : [S.JOKERS[id].n + ' Jokeri', S.JOKERS[id].d];
      this.bubble(g, 'host', t, { p: sp, list: [['a', id === 'leave' ? 'Çekiliyorum' : 'Kullan'], ['b', 'Vazgeç']] }, 38);
    }
  };
  G.drawStamp = function (g, title, sub, color) {
    const k = U.ease.outBack(U.clamp(this.pt / 0.35, 0, 1)), dark = color === RED;
    g.save();
    // koltuğun soluna oturur: yarışmacının yüzü açıkta kalır
    const w = Math.min(780, Math.max(FX.textWidth(g, title, 80), FX.textWidth(g, sub, 28, 800, true)) + 84);
    g.translate(826 - w / 2, 122);
    g.scale(k, k);
    Q.box(g, -w / 2, -84 + 12, w, 164, 32, 'rgba(8,4,16,0.8)');
    Q.box(g, -w / 2, -84, w, 164, 32, color, 9);
    fitT(g, title, 0, -26, 80, w - 60, dark ? '#fff' : INK);
    fitT(g, sub, 0, 42, 28, w - 50, dark ? '#ffe3dc' : INK, { body: true, weight: 800, shadow: false });
    g.restore();
  };
  G.drawFinal = function (g) {
    if (this.sure > 0) return;
    const k = U.clamp(this.pt / 0.3, 0, 1);
    g.save();
    g.globalAlpha = k * (0.78 + 0.22 * Math.sin(this.t * 5));
    Q.tag(g, 'Son Karar', 640, 72, 54, { fill: GOLD });
    g.restore();
  };
  G.drawReveal = function (g) {
    if (!this.shown) return this.drawFinal(g);
    if (this.result === 'miss') return this.drawStamp(g, 'Bir Hak Daha', 'Çift Cevap jokeri seni kurtardı', GOLD);
    if (this.result === 'right') {
      const gate = this.safe.includes(this.idx);
      return this.drawStamp(g, money(this.sums[this.idx]), gate ? 'Baraj geçildi, bu para artık senin' : this.won === this.N ? 'Büyük ödül!' : 'Doğru cevap', gate ? GOLD : GREEN);
    }
    this.drawStamp(g, 'Yanlış Cevap', this.safeMoney ? 'Barajdaki ' + money(this.safeMoney) + ' cebinde kalıyor' : 'Henüz baraj geçilmemişti', RED);
  };

  // ---------- oylama ----------
  G.drawVote = function (g) {
    const v = this.vote, k = U.ease.outBack(U.clamp(v.on ? this.pt / 0.35 : 1, 0, 1)), x = 420, y = 34, w = 720, h = 500;
    if (!v) return;
    g.save();
    g.translate(x + w / 2, y + h / 2); g.scale(k, k); g.translate(-(x + w / 2), -(y + h / 2));
    plate(g, x, y, w, h, 28, 'rgba(18,40,54,0.96)', 'rgba(127,230,224,0.6)');
    FX.text(g, v.on ? 'Salon Oy Veriyor' : 'Salonun Kararı', x + w / 2, y + 50, 46, CREAM, T0);
    const best = v.on ? -1 : this.poll.indexOf(Math.max(...this.poll));
    for (let i = 0; i < 4; i++) {
      const bx = x + 66 + i * 152, bh = 296, by = y + 100, f = U.clamp(v.v[i], 0, 1) * bh;
      Q.box(g, bx, by, 118, bh, 14, 'rgba(0,0,0,0.35)');
      if (!this.out[i]) {
        if (f > 6) Q.box(g, bx, by + bh - f, 118, f, 14, i === best ? GOLD : '#4fc4bd', 4);
        if (!v.on) FX.text(g, '%' + Math.round(v.v[i] * 100), bx + 59, Math.min(by + bh - 26, Math.max(by + 28, by + bh - f - 26)), 40, CREAM, { stroke: INK, sw: 8, shadow: false });
      }
      Q.box(g, bx + 27, by + bh + 14, 64, 56, 12, this.out[i] ? '#2a2f3a' : GOLD, 5);
      FX.text(g, L4[i], bx + 59, by + bh + 44, 40, INK, T0);
    }
    // gerçek seyircilerin oy durumu
    const cr = this.crowd;
    cr.forEach((q, i) => {
      const cx = x + w / 2 + (i - (cr.length - 1) / 2) * 232;
      Q.tag(g, FX.fit(g, q.p.name, 22, 110) + (q.ballot >= 0 ? (v.on ? ' Oy Verdi' : ': ' + L4[q.ballot]) : v.on ? ' Seçiyor' : ' Oy Vermedi'), cx, y + h - 6, 22, { fill: q.ballot >= 0 ? '#7fe6a8' : CREAM });
    });
    g.restore();
  };

  // ---------- telefon jokeri ----------
  G.drawPhone = function (g) {
    const c = this.call;
    if (!c) return;
    if (c.step === 'pick') {
      const k = U.ease.outBack(U.clamp(this.pt / 0.3, 0, 1));
      g.save();
      g.translate(780, 280); g.scale(k, k); g.translate(-780, -280);
      plate(g, 70, 30, 1420, 500, 28, 'rgba(34,18,48,0.97)', 'rgba(255,200,61,0.5)');
      FX.text(g, 'Kimi Arıyorsun?', 780, 78, 48, CREAM, T0);
      S.FRIENDS.forEach((f, i) => {
        const x = 100 + i * 462, on = c.c === i;
        if (on) Q.box(g, x - 8, 112, 452, 354, 28, this.seat.p.color, 5);
        Q.box(g, x, 120, 436, 338, 22, on ? CREAM : '#cfc4b4', 6);
        g.save(); FX.rr(g, x + 3, 123, 430, 332, 19); g.clip();
        g.fillStyle = f.look.color; g.globalAlpha = 0.32; g.fillRect(x, 120, 436, 214); g.globalAlpha = 1;
        C.draw(g, x + 218, 350, 220, f.look, { t: this.t, expr: on ? 'happy' : 'idle', seed: i, noShadow: true });
        g.fillStyle = on ? CREAM : '#cfc4b4'; g.fillRect(x, 334, 436, 130);
        g.restore();
        FX.text(g, f.n, x + 218, 372, 42, INK, T0);
        fitT(g, f.job, x + 218, 416, 24, 400, '#6b5a70', { body: true, weight: 800, shadow: false });
      });
      midHints(g, this.seat.p, [['nav', 'Seç'], ['a', 'Ara'], ['b', 'Vazgeç']], 780, 496, 42);
      g.restore();
      return;
    }
    const f = c.f, x = 300, y = 36, w = 960, h = 494;
    plate(g, x, y, w, h, 28, 'rgba(34,18,48,0.97)', 'rgba(255,200,61,0.5)');
    g.save();
    FX.rr(g, x + 24, y + 24, 300, h - 48, 20); g.clip();
    g.fillStyle = f.look.color; g.globalAlpha = 0.4; g.fillRect(x + 24, y + 24, 300, h - 48); g.globalAlpha = 1;
    const ring = c.step === 'dial', talk = c.step === 'talk' && c.ch < c.lines[c.line].length;
    C.draw(g, x + 174 + (ring && c.n >= 8 ? Math.sin(this.t * 44) * 3 : 0), y + h - 60 - (talk ? Math.abs(Math.sin(this.t * 9)) * 6 : 0), 300, f.look, { t: this.t, expr: ring ? 'idle' : talk ? 'happy' : 'idle', noShadow: true, dir: 'downright' });
    g.restore();
    Q.box(g, x + 24, y + 24, 300, h - 48, 20, null, 5);
    FX.text(g, f.n, x + 360, y + 62, 48, GOLD, { align: 'left', shadow: false });
    FX.text(g, f.job, x + 360, y + 106, 24, MUTE, { align: 'left', body: true, weight: 700, shadow: false });
    if (ring) {
      FX.text(g, (c.n >= 8 ? 'Çalıyor' : 'Aranıyor') + '.'.repeat(1 + (Math.floor(this.t * 3) % 3)), x + 360, y + 250, 56, CREAM, { align: 'left', shadow: false });
      for (let i = 0; i < 3; i++) { const k = (this.t * 1.1 + i / 3) % 1; g.globalAlpha = 1 - k; g.lineWidth = 7; g.strokeStyle = GOLD; g.beginPath(); g.arc(x + 820, y + 250, 26 + k * 74, -0.8, 0.8); g.stroke(); }
      g.globalAlpha = 1;
      icon(g, 'phone', x + 800, y + 250, 74, GOLD);
      return;
    }
    let ly = y + 164;
    for (let i = 0; i <= c.line; i++) {
      const s = i < c.line ? c.lines[i] : c.lines[i].slice(0, Math.floor(c.ch)), last = i === c.lines.length - 1;
      const sz = last ? 40 : 30, L = wrap(g, c.lines[i], sz, 560, 700, !last);
      let left = s.length;
      for (const l of L) { FX.text(g, l.slice(0, Math.max(0, left)), x + 360, ly, sz, last ? '#ffe9a8' : CREAM, { align: 'left', body: !last, weight: 700, shadow: false }); left -= l.length + 1; ly += sz * 1.22; }
      ly += 16;
    }
    if (this.tip) midHints(g, this.seat.p, [['a', 'Telefonu Kapat']], x + 620, y + h - 44, 42);
  };

  // ---------- basamak, joker haberleri ----------
  G.drawNext = function (g) {
    const k = U.ease.outBack(U.clamp(this.pt / 0.4, 0, 1)), gate = this.safe.includes(this.idx), last = this.idx === this.N - 1;
    const y = 640;
    g.save();
    g.translate(780, y + 160); g.scale(k, k); g.translate(-780, -(y + 160));
    plate(g, 320, y, 920, 320, 34, 'rgba(42,24,56,0.97)', GOLD);
    FX.text(g, last ? 'Büyük Ödül Sorusu' : (this.idx + 1) + '. Soru', 780, y + 58, 50, CREAM, T0);
    FX.text(g, money(this.sums[this.idx]), 780, y + 150, 116, GOLD, { shadowColor: '#120a1e', shadowA: 1 });
    const t = this.limit ? 'Süre ' + this.limit + ' Saniye' : 'Süre Sınırı Yok';
    FX.text(g, t + (gate ? '   ·   Baraj Sorusu' : ''), 780, y + 236, 34, gate ? '#ffe9a8' : CREAM, { body: true, weight: 800, shadow: false });
    FX.text(g, this.won ? 'Şu an ' + money(this.nowMoney) + '   ·   Garanti ' + (this.safeMoney ? money(this.safeMoney) : 'yok') : 'Hedef ' + money(this.sums[this.N - 1]), 780, y + 284, 25, MUTE, { body: true, weight: 700, shadow: false });
    g.restore();
  };
  G.drawUnlock = function (g) {
    const L = this.news, w = 560, gap = 40, x0 = 780 - (L.length * w + (L.length - 1) * gap) / 2;
    this.drawStamp(g, (this.data.gate + 1) + '. Baraj Geçildi', money(this.data.money) + ' artık garanti', GOLD);
    L.forEach((it, i) => {
      const k = U.ease.outBack(U.clamp((this.pt - 0.7 - i * 0.3) / 0.4, 0, 1)), x = x0 + i * (w + gap), y = 610, time = it.id === 'time';
      if (k <= 0) return;
      g.save();
      g.translate(x + w / 2, y + 170); g.scale(k, k); g.translate(-(x + w / 2), -(y + 170));
      plate(g, x, y, w, 340, 32, 'rgba(42,24,56,0.97)', GOLD);
      icon(g, it.id, x + w / 2, y + 96, 116, GOLD);
      FX.text(g, time ? 'Süre Sınırı Kalktı' : 'Yeni Joker: ' + S.JOKERS[it.id].n, x + w / 2, y + 206, 42, CREAM, T0);
      wrap(g, time ? 'Bundan sonra istediğin kadar düşün. Ama sorular zorlaşıyor.' : S.JOKERS[it.id].d + '.', 26, w - 80, 700, true).forEach((l, j) => FX.text(g, l, x + w / 2, y + 258 + j * 34, 26, MUTE, { body: true, weight: 700, shadow: false }));
      g.restore();
    });
  };

  // ---------- açılış ----------
  G.drawOpen = function (g) {
    const t = this.pt;
    if (this.first && t > 1.6 && t < 5.3) {
      const k = U.ease.outBack(U.clamp((t - 1.6) / 0.45, 0, 1)), a = U.clamp((5.3 - t) / 0.4, 0, 1);
      g.save();
      g.globalAlpha = a;
      g.translate(960, 190); g.scale(k * (1 + (t - 1.6) * 0.012), k * (1 + (t - 1.6) * 0.012));
      FX.text(g, 'Altın Koltuk', 0, 0, 200, GOLD, { stroke: '#3a0f28', sw: 34 });
      FX.text(g, 'Altın Koltuk', 0, 0, 200, GOLD, { stroke: INK, sw: 14, shadow: false });
      FX.text(g, 'Bir Koltuk, ' + this.N + ' Soru, Bir Milyon', 0, 122, 46, CREAM, { stroke: INK, sw: 12 });
      g.restore();
    }
    const hi = this.hi;
    if (hi && hi.lines && t >= hi.from && t < hi.to + 0.25) this.bubble(g, 'host', hi.lines, null, 54);
    let c = null;
    for (const x of this.cast) if (x.on) c = x;
    if (!c) return;
    const k = U.ease.outCubic(U.clamp((t - c.t) / 0.35, 0, 1)), names = c.qs ? c.qs.map((q) => q.p.name).join(', ') : c.q ? c.q.p.name : c.name;
    const col = c.qs ? '#8a2446' : c.q ? c.q.p.color : c.color, w = Math.min(1200, Math.max(520, FX.textWidth(g, names, 92) + 130));
    g.save();
    // yarışmacının adı koltuğun sağında durur, soldaki sunucuyu kapatmaz
    if (c.r === 'Yarışmacı') g.translate(1740 - w + (1 - k) * 1100, 0);
    else g.translate((1 - k) * -900, 0);
    Q.box(g, 90, 824, w, 176, 28, 'rgba(8,4,16,0.75)');
    Q.box(g, 90, 812, w, 176, 28, CREAM, 8);
    Q.box(g, 90, 812, 26, 176, 12, col, 8);
    Q.tag(g, c.r, 150 + FX.textWidth(g, c.r, 34) / 2 + 20, 814, 34, { fill: GOLD });
    fitT(g, names, 150, 914, 92, w - 90, INK, { align: 'left', shadow: false });
    g.restore();
  };

  // ---------- rol seçimi ----------
  G.drawRoles = function (g) {
    const qs = this.qs, n = qs.length, k = U.ease.outBack(U.clamp(this.pt * 2.6, 0, 1));
    g.save();
    g.fillStyle = 'rgba(14,7,24,0.62)'; g.fillRect(-40, -40, 2000, 1160);
    const more = this.run > 0;
    FX.text(g, more && this.seat ? 'Sıradaki Yarışmacı: ' + this.seat.p.name : 'Kim Ne Olacak?', 960, 92, 74, GOLD, { shadowColor: '#120a1e', shadowA: 1 });
    FX.text(g, this.all ? 'Herkes sırayla koltuğa oturur, en çok para kazanan yarışmayı alır.' : 'Bu oyunda tek kişi yarışır, diğerleri sunar ve izler.', 960, 154, 28, 'rgba(244,236,220,0.8)', { body: true, weight: 700, shadow: false });
    const cw = 410, ch = 650, gap = 36, x0 = 960 - (n * cw + (n - 1) * gap) / 2, y0 = 214;
    qs.forEach((q, i) => {
      const x = x0 + i * (cw + gap), R = S.ROLES[q.role], P = q.p;
      const top = { host: '#3d5bb0', seat: '#e0a52c', crowd: '#8a2446' }[q.role];
      g.save();
      g.translate(x + cw / 2, y0 + ch / 2); g.scale(k, k); g.translate(-cw / 2, -ch / 2);
      Q.box(g, 0, 12, cw, ch, 30, 'rgba(0,0,0,0.5)');
      Q.box(g, 0, 0, cw, ch, 30, CREAM);
      g.save(); FX.rr(g, 0, 0, cw, ch, 30); g.clip();
      g.fillStyle = Q.grad(g, 0, 370, top, '#2a1838'); g.fillRect(0, 0, cw, 370);
      const bs = S.stageParts.beam('#ffdca0');
      g.globalCompositeOperation = 'lighter';
      g.save(); g.beginPath(); g.rect(0, 0, cw, 370); g.clip();
      g.drawImage(bs.c, cw / 2 - 190, -40, 380, 620);
      g.restore();
      g.globalCompositeOperation = 'source-over';
      const fl = q.flip > 0 ? 1 - Math.sin((q.flip / 0.25) * Math.PI) * 0.2 : 1;
      g.translate(cw / 2, 336); g.scale(fl, 1);
      if (q.role === 'seat') {
        const cb = S.stageParts.chairBack(), ca = S.stageParts.chairArms(), z = 0.74;
        g.drawImage(cb.c, -200 * z, -400 * z + 6, 400 * z, 430 * z);
        C.draw(g, 0, -50, 176, q.look, { t: this.t, expr: q.ready ? 'win' : 'happy', noShadow: true, seed: i });
        g.drawImage(ca.c, -200 * z, -200 * z + 6, 400 * z, 220 * z);
      } else C.draw(g, 0, 0, q.role === 'host' ? 236 : 222, q.look, { t: this.t, expr: q.ready ? 'win' : 'happy', seed: i, outfit: q.role === 'host' ? 'waiter' : undefined, fitCol: '#2a2140', hold: q.role === 'host' ? S.stageParts.micCard : undefined, carry: q.role === 'crowd' && q.ready && Math.sin(this.t * 14) > 0 });
      g.restore();
      Q.box(g, 0, 0, cw, ch, 30, null, 7, q.ready ? GREEN : INK);
      Q.box(g, 34, 344, cw - 68, 54, 16, P.color, 6);
      fitT(g, P.name, cw / 2, 373, 34, cw - 100, '#fff', { stroke: 'rgba(20,10,30,0.45)', sw: 6, shadow: false });
      FX.text(g, R.n, cw / 2, 446, 58, INK, T0);
      if (!q.ready) { const b = Math.sin(this.t * 5) * 4; Q.arrow(g, 40 - b, 446, 40, 3, GOLD); Q.arrow(g, cw - 40 + b, 446, 40, 1, GOLD); }
      wrap(g, R.d, 23, cw - 52, 700, true).slice(0, 3).forEach((l, j) => FX.text(g, l, cw / 2, 498 + j * 28, 23, '#6b5a70', { body: true, weight: 700, shadow: false }));
      if (q.sat) Q.tag(g, 'Yarıştı: ' + money(q.money), cw / 2, 38, 27, { fill: GOLD });
      Q.box(g, 26, ch - 72, cw - 52, 52, 18, q.ready ? GREEN : GOLD, 5);
      midHints(g, P, q.ready ? [['b', 'Hazır, Vazgeç']] : [['a', 'Hazırım']], cw / 2, ch - 46, 38, q.ready ? '#fff' : INK);
      g.restore();
    });
    const noHost = !this.host;
    const msg = this.warnT > 0 ? 'Koltuk boş kaldı, birinin yarışmacı olması lazım.' : noHost ? 'Sunucu yoksa yarışmayı Penguen Bey sunar.' : 'Sağ / Sol ile rol değiştir. Dolu bir role gelirsen yer değiştirirsiniz.';
    FX.text(g, msg, 960, y0 + ch + 62, 28, this.warnT > 0 ? '#ff9d90' : 'rgba(244,236,220,0.78)', { body: true, weight: 700, shadow: false });
    g.restore();
  };

  // ---------- kapanış kartı ----------
  G.drawOver = function (g) {
    const o = this.over, s = this.seat, k = U.ease.outBack(U.clamp((this.pt - 0.2) / 0.45, 0, 1));
    if (k <= 0) return;
    const T = { win: 'Bir Milyonun Sahibi', lose: o.money ? 'Barajdaki Parayla Ayrılıyor' : 'Bu Sefer Olmadı', time: o.money ? 'Barajdaki Parayla Ayrılıyor' : 'Bu Sefer Olmadı', left: 'Zamanında Çekildi' }[o.kind];
    const n = Math.round(o.money * U.ease.outCubic(U.clamp((this.pt - 0.5) / 1.1, 0, 1)));
    const win = o.kind === 'win';
    g.save();
    g.translate(960, 234); g.scale(k, k);
    Q.box(g, -560, -190 + 14, 1120, 380, 44, 'rgba(8,4,16,0.75)');
    Q.box(g, -560, -190, 1120, 380, 44, win ? GOLD : CREAM, 10);
    Q.box(g, -546, -176, 1092, 352, 34, null, 4, win ? '#fff3c4' : '#c98a1c');
    fitT(g, s.p.name, 0, -112, 64, 1000, INK);
    FX.text(g, money(n), 0, 18, 170, win ? '#8e1f2a' : '#a8701a', { shadow: false });
    FX.text(g, T + ' · ' + s.rights + ' Doğru Cevap', 0, 134, 36, '#5b4660', { body: true, weight: 800, shadow: false });
    g.restore();
    // sırayla oynanırken şimdiye kadarki paralar
    if (this.all) {
      const L = this.qs.slice().sort((a, b) => (b.money == null ? -1 : b.money) - (a.money == null ? -1 : a.money)), w = 330, h = 74 * L.length + 66;
      plate(g, 1566, 520, w, h, 22, 'rgba(34,18,48,0.95)', 'rgba(255,200,61,0.5)');
      FX.text(g, 'Sıralama', 1566 + w / 2, 556, 32, GOLD, T0);
      L.forEach((q, i) => {
        const y = 616 + i * 74;
        Q.box(g, 1584, y - 30, w - 36, 62, 14, q === s ? 'rgba(255,200,61,0.24)' : 'rgba(255,255,255,0.06)');
        C.draw(g, 1618, y + 26, 54, q.look, { t: this.t, noShadow: true, seed: i });
        FX.text(g, FX.fit(g, q.p.name, 25, 210), 1652, y - 11, 25, CREAM, { align: 'left', shadow: false });
        FX.text(g, q.money == null ? 'Sırada' : money(q.money), 1652, y + 16, 21, q.money == null ? MUTE : '#ffe9a8', { align: 'left', body: true, weight: 800, shadow: false });
      });
    }
  };

  // ---------- alt şerit: kim, hangi tuş, ne yapar ----------
  G.hintList = function (q) {
    const P = this.phase, role = q.role, nx = this.nextLabel(), leads = role === 'host' || (!this.host && role === 'seat') || P === 'over';
    const L = [];
    if (P === 'over') { if (this.pt > (this.over.kind === 'win' ? 4 : 1.6)) L.push(['a', this.all && this.qs.some((x) => !x.sat) ? 'Sıradaki Yarışmacı' : 'Sonuçlar']); return L; }
    if (role === 'host') {
      if (nx) L.push(['a', nx]);
      if (P === 'final' || (P === 'think' && this.pend && this.pend.k === 'opt')) L.push(['b', 'Emin misin?']);
      L.push(['x', 'Alkış'], ['y', 'Davul']);
    } else if (role === 'seat') {
      if (P === 'think') { if (this.pend) L.push(['a', 'Onayla'], ['b', 'Vazgeç']); else L.push(['nav', 'Gez'], ['a', 'Seç']); }
      else if (P === 'phone' && this.call && this.call.step === 'pick') L.push(['nav', 'Seç'], ['a', 'Ara']);
      else if (leads && nx) L.push(['a', nx]);
      else if (P === 'vote' && !this.vote.on) L.push(['a', 'Devam']);
      else if (P === 'phone' && this.tip) L.push(['a', 'Telefonu Kapat']);
    } else {
      if (P === 'think' || (P === 'vote' && this.vote.on)) L.push(['nav', P === 'vote' ? 'Oy Ver' : q.guess >= 0 ? 'Tahmini Değiştir' : 'Gizli Tahmin']);
      L.push(['a', 'Alkış'], ['y', 'Oooo']);
    }
    return L;
  };
  G.drawStrip = function (g) {
    const qs = this.qs, n = qs.length, gap = 14, w = Math.min(860, (1800 - (n - 1) * gap) / n), x0 = 960 - (n * w + (n - 1) * gap) / 2, y = 998, h = 66;
    const NAME = { host: 'Sunucu', seat: 'Yarışmacı', crowd: 'Seyirci' };
    qs.forEach((q, i) => {
      const x = x0 + i * (w + gap), s = n > 2 ? 32 : 36, nw = n > 2 ? 118 : 178;
      Q.box(g, x, y, w, h, 16, 'rgba(24,13,36,0.94)', 4);
      Q.box(g, x, y, 12, h, 6, q.p.color);
      FX.text(g, FX.fit(g, q.p.name, 25, nw), x + 26, y + 24, 25, CREAM, { align: 'left', shadow: false });
      FX.text(g, NAME[q.role], x + 26, y + 48, 18, GOLD, { align: 'left', body: true, weight: 800, shadow: false });
      let maxW = w - nw - 50;
      if (this.phase === 'think' && q.role === 'crowd' && q.guess >= 0) { Q.tag(g, 'Tahmin Etti', x + w - 72, y + h / 2, 19, { fill: '#7fe6a8' }); maxW -= 140; }
      const list = this.hintList(q), wait = !list.length && { ladder: 'Hazırlan', ask: this.qOn ? 'Soruyu Dinle' : 'Hazırlan', final: 'Cevap Kilitlendi', vote: 'Salon Oy Veriyor' }[this.phase];
      if (wait) FX.text(g, wait, x + nw + 42, y + h / 2 + 1, s * 0.7, MUTE, { align: 'left', body: true, weight: 800, shadow: false });
      hints(g, q.p, list, x + nw + 42, y + h / 2, s, maxW);
    });
  };
})();
