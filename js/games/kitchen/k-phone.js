/* Mutfak Kaosu: gün arası telefon ekranları ve masa yerleşim ekranı */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, C = FG.Char;
  const K = FG.K, D = K.D, G = K.G, Art = K.Art;
  const { INK, E, fl, st, MUTED } = Art;
  const { wrapLines, fitText, stars, platBadge, shopIcon, drinkIcon, drawIng, glowSprite } = Art;
  const { APPS, HAT_PRICE, PAT_PRICE, OUT_ROWS, SHOP_TABS, ROLE_LIST } = K.UI;
  const W = 1920, H = 1080, TS = D.TS;
  const CREAM = '#f4ecdc', PAPER = '#f6f1e7', CARD = '#fffdf8', LINE = 'rgba(27,30,46,0.14)';
  // telefon ekranı ölçüleri
  const PX = 104, PY = 44, PW = 1712, PH = 992, BZ = 24;
  const SX = PX + BZ, SY = PY + BZ, SW = PW - BZ * 2, SH = PH - BZ * 2;
  const TOP = SY + 150, BOT = SY + SH - 58;
  const NUMF = (v) => K.CONST.NUM.format(Math.round(v));

  const T = (g, s, x, y, size, col, o) => FX.text(g, s, x, y, size, col || INK, Object.assign({ body: true, weight: 800, shadow: false }, o || {}));
  const TL = (g, s, x, y, size, col, o) => T(g, s, x, y, size, col, Object.assign({ align: 'left' }, o || {}));
  const TR = (g, s, x, y, size, col, o) => T(g, s, x, y, size, col, Object.assign({ align: 'right' }, o || {}));
  function card(g, x, y, w, h, sel, col, r) {
    r = r || 18;
    if (sel) { FX.rr(g, x - 5, y - 5, w + 10, h + 10, r + 5); g.fillStyle = col || '#ffc83d'; g.fill(); }
    FX.rr(g, x, y, w, h, r); g.fillStyle = CARD; g.fill();
    g.lineWidth = sel ? 3 : 2; g.strokeStyle = sel ? INK : LINE; g.stroke();
  }
  function meter(g, x, y, w, h, f, col, bg) {
    FX.rr(g, x, y, w, h, h / 2); g.fillStyle = bg || 'rgba(27,30,46,0.1)'; g.fill();
    if (f > 0) { FX.rr(g, x, y, Math.max(h, w * U.clamp(f, 0, 1)), h, h / 2); g.fillStyle = col; g.fill(); }
  }
  function pips(g, x, y, w, lv, max, col) {
    const gap = max > 12 ? 3 : 5, pw = (w - gap * (max - 1)) / max;
    for (let i = 0; i < max; i++) { FX.rr(g, x + i * (pw + gap), y, pw, 10, Math.min(4, pw / 2)); g.fillStyle = i < lv ? col : 'rgba(27,30,46,0.12)'; g.fill(); }
  }
  function arrows(g, cx, y, w, on) {
    g.fillStyle = on ? INK : 'rgba(27,30,46,0.25)';
    for (const s of [-1, 1]) {
      const x = cx + s * w / 2;
      g.beginPath(); g.moveTo(x + s * 8, y); g.lineTo(x - s * 6, y - 11); g.lineTo(x - s * 6, y + 11); g.closePath(); g.fill();
    }
  }
  // dikey liste kaydırma: seçili satır görünür kalır
  function scrollOf(sel, rows, vis) { return U.clamp(sel - Math.floor(vis / 2), 0, Math.max(0, rows - vis)); }
  function rail(g, items, sel, focus, col) {
    const x = SX + 28, w = 292;
    items.forEach((it, i) => {
      const y = TOP + i * 82, on = i === sel;
      FX.rr(g, x, y, w, 70, 16);
      g.fillStyle = on ? (focus ? col : 'rgba(27,30,46,0.12)') : 'transparent'; g.fill();
      if (it.icon) it.icon(g, x + 40, y + 35, on && focus);
      const nw = w - (it.icon ? 96 : 40) - (it.badge ? 56 : 0);
      const fs = FX.textWidth(g, it.n, 23, 800, true) <= nw ? 23 : 19;
      TL(g, fitText(g, it.n, nw, fs, 800, true), x + (it.icon ? 76 : 22), y + 36, fs, on && focus ? '#ffffff' : INK);
      if (it.badge) { const bw = Math.max(34, FX.textWidth(g, it.badge, 16, 800, true) + 16); FX.rr(g, x + w - bw - 12, y + 22, bw, 26, 13); g.fillStyle = on && focus ? 'rgba(255,255,255,0.3)' : 'rgba(27,30,46,0.1)'; g.fill(); T(g, it.badge, x + w - bw / 2 - 12, y + 36, 16, on && focus ? '#ffffff' : INK); }
    });
    g.fillStyle = LINE; g.fillRect(x + w + 26, TOP - 6, 2, BOT - TOP - 10);
    return x + w + 56;
  }
  // uygulama simgeleri
  function appIcon(g, id, x, y, s, t) {
    const k = s / 100;
    switch (id) {
      case 'report': {
        g.save(); g.translate(x, y); g.rotate(-0.06);
        g.beginPath(); g.moveTo(-28 * k, -38 * k); g.lineTo(28 * k, -38 * k); g.lineTo(28 * k, 34 * k);
        for (let i = 0; i < 7; i++) g.lineTo(28 * k - (i + 0.5) * 8 * k, (i % 2 ? 34 : 42) * k);
        g.lineTo(-28 * k, 34 * k); g.closePath(); fl(g, '#ffffff'); st(g, 3);
        g.fillStyle = 'rgba(27,30,46,0.5)';
        for (let i = 0; i < 4; i++) g.fillRect(-18 * k, (-24 + i * 12) * k, (i % 2 ? 22 : 36) * k, 4 * k);
        g.fillStyle = '#2fbf71'; g.fillRect(-18 * k, 22 * k, 36 * k, 5 * k);
        g.restore(); return;
      }
      case 'upgrade': {
        g.save(); g.translate(x, y);
        for (let i = 0; i < 3; i++) { FX.rr(g, (-32 + i * 22) * k, (14 - i * 18) * k, 18 * k, (26 + i * 18) * k, 4 * k); fl(g, ['#fff1d6', '#ffd98a', '#ffc83d'][i]); st(g, 3); }
        g.beginPath(); g.moveTo(-30 * k, -6 * k); g.lineTo(6 * k, -34 * k); st(g, 5, '#ffffff');
        g.beginPath(); g.moveTo(10 * k, -38 * k); g.lineTo(-4 * k, -38 * k); g.lineTo(8 * k, -26 * k); g.closePath(); fl(g, '#ffffff');
        g.restore(); return;
      }
      case 'supply': return shopIcon(g, 'crate', x, y, s * 0.82, t);
      case 'career': {
        g.save(); g.translate(x, y);
        FX.rr(g, -34 * k, -22 * k, 68 * k, 50 * k, 8 * k); fl(g, '#8a5a32'); st(g, 3);
        FX.rr(g, -14 * k, -34 * k, 28 * k, 14 * k, 5 * k); st(g, 4, INK);
        g.fillStyle = '#c99a5c'; g.fillRect(-34 * k, -2 * k, 68 * k, 6 * k);
        FX.rr(g, -6 * k, -6 * k, 12 * k, 14 * k, 3 * k); fl(g, '#ffc83d'); st(g, 2);
        g.restore(); return;
      }
      case 'staff': {
        const looks = [{ sp: 'bear', color: '#c47f5a' }, { sp: 'cat', color: '#8f9bb3' }];
        C.drawPortrait(g, looks[0], x - 14 * k, y + 4 * k, 22 * k, { bg: '#ffd98a' });
        C.drawPortrait(g, looks[1], x + 16 * k, y - 8 * k, 22 * k, { bg: '#bfe3c8' });
        return;
      }
      case 'delivery': return Art.bagItem(g, x, y + 4 * k, s * 0.8, { col: '#fa0050', sealed: true });
      case 'design': {
        g.save(); g.translate(x, y);
        FX.rr(g, -36 * k, -32 * k, 72 * k, 64 * k, 8 * k); fl(g, '#f1e4cc'); st(g, 3);
        g.strokeStyle = 'rgba(27,30,46,0.25)'; g.lineWidth = 1.5;
        for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo((-36 + i * 18) * k, -32 * k); g.lineTo((-36 + i * 18) * k, 32 * k); g.stroke(); g.beginPath(); g.moveTo(-36 * k, (-32 + i * 16) * k); g.lineTo(36 * k, (-32 + i * 16) * k); g.stroke(); }
        FX.rr(g, -24 * k, -20 * k, 28 * k, 18 * k, 3 * k); fl(g, '#b98552'); st(g, 2.5);
        FX.rr(g, 4 * k, 8 * k, 22 * k, 16 * k, 3 * k); fl(g, '#b98552'); st(g, 2.5);
        g.restore(); return;
      }
      case 'shop': return shopIcon(g, 'flower', x, y, s * 0.85, t);
      case 'outfit': {
        g.save(); g.translate(x, y);
        g.beginPath(); g.moveTo(-26 * k, -30 * k); g.lineTo(-10 * k, -36 * k); g.quadraticCurveTo(0, -26 * k, 10 * k, -36 * k); g.lineTo(26 * k, -30 * k); g.lineTo(38 * k, -8 * k); g.lineTo(26 * k, -2 * k); g.lineTo(24 * k, 36 * k); g.lineTo(-24 * k, 36 * k); g.lineTo(-26 * k, -2 * k); g.lineTo(-38 * k, -8 * k); g.closePath();
        fl(g, '#ffffff'); st(g, 3);
        FX.rr(g, -14 * k, -10 * k, 28 * k, 40 * k, 4 * k); fl(g, '#c8312b'); st(g, 2.5);
        g.restore(); return;
      }
      case 'reviews': { FG.Art.star(g, x, y, s * 0.72); return; }
      case 'hours': {
        // dükkan tabelası: açık yazan asılı levha
        g.save(); g.translate(x, y);
        g.beginPath(); g.moveTo(-18 * k, -26 * k); g.lineTo(0, -40 * k); g.lineTo(18 * k, -26 * k); st(g, 3);
        E(g, 0, -40 * k, 4 * k, 4 * k); fl(g, '#ffc83d'); st(g, 2);
        FX.rr(g, -38 * k, -26 * k, 76 * k, 46 * k, 8 * k); fl(g, '#fff1d6'); st(g, 3);
        FX.text(g, 'AÇIK', 0, -3 * k, 24 * k, '#1d6b3f', { weight: 900, shadow: false });
        E(g, 22 * k, 30 * k, 14 * k, 14 * k); fl(g, '#ffffff'); st(g, 3);
        g.beginPath(); g.moveTo(22 * k, 30 * k); g.lineTo(22 * k, 21 * k); g.moveTo(22 * k, 30 * k); g.lineTo(29 * k, 33 * k); st(g, 2.5);
        g.restore(); return;
      }
    }
  }

  const Phone = {
    // ---------- çerçeve ----------
    phoneFrame(g, app, sub) {
      const k = U.ease.outCubic(U.clamp((this.phoneT || 0) * 4, 0, 1));
      g.save();
      g.translate(W / 2, H / 2); g.scale(0.94 + 0.06 * k, 0.94 + 0.06 * k); g.translate(-W / 2, -H / 2);
      g.globalAlpha = k;
      FX.rr(g, PX, PY + 14, PW, PH, 64); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fill();
      FX.rr(g, PX, PY, PW, PH, 64); g.fillStyle = '#12141d'; g.fill();
      g.lineWidth = 4; g.strokeStyle = '#2c3142'; g.stroke();
      E(g, PX + PW - 12, PY + PH / 2, 4, 40); fl(g, '#2c3142');
      g.save();
      FX.rr(g, SX, SY, SW, SH, 42); g.clip();
      g.fillStyle = PAPER; g.fillRect(SX, SY, SW, SH);
      return () => { g.restore(); g.restore(); };
    },
    statusBar(g, dark) {
      const col = dark ? '#ffffff' : INK;
      TL(g, '23:40', SX + 44, SY + 26, 20, col);
      T(g, this.story ? this.name : 'Mutfak Kaosu', SX + SW / 2, SY + 26, 18, dark ? 'rgba(255,255,255,0.7)' : MUTED);
      // pil ve sinyal
      for (let i = 0; i < 4; i++) { g.fillStyle = col; g.fillRect(SX + SW - 150 + i * 9, SY + 30 - i * 4 - 6, 6, 6 + i * 4); }
      FX.rr(g, SX + SW - 92, SY + 15, 44, 22, 6); g.lineWidth = 2.5; g.strokeStyle = col; g.stroke();
      FX.rr(g, SX + SW - 88, SY + 19, 30, 14, 3); g.fillStyle = col; g.fill();
      g.fillStyle = col; g.fillRect(SX + SW - 46, SY + 22, 4, 8);
    },
    appHeader(g, app, sub) {
      const y = SY + 52;
      g.fillStyle = app.col; g.fillRect(SX, SY, SW, y + 82 - SY);
      this.statusBar(g, true);
      FX.rr(g, SX + 32, y + 8, 64, 64, 16); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
      appIcon(g, app.id, SX + 64, y + 40, 56, this.gt);
      TL(g, app.n, SX + 116, y + 34, 34, '#ffffff', { body: false });
      if (sub) TL(g, sub, SX + 118, y + 64, 18, 'rgba(255,255,255,0.78)');
      FG.Art.coin(g, SX + SW - 250, y + 40, 30);
      TL(g, this.fmt(this.money), SX + SW - 226, y + 41, 28, '#ffffff', { body: false });
    },
    phoneHint(g, s) {
      g.fillStyle = 'rgba(27,30,46,0.06)'; g.fillRect(SX, BOT + 4, SW, SY + SH - BOT - 4);
      T(g, s, SX + SW / 2, BOT + 28, 19, MUTED, { weight: 700 });
    },
    phoneToast(g) {
      const t = this.toastMsg;
      if (!t) return;
      g.save();
      g.globalAlpha = Math.min(1, t.t * 4);
      g.font = FX.font(24, 800, true);
      const w = g.measureText(t.text).width + 80, y = BOT - 70;
      FX.rr(g, W / 2 - w / 2, y, w, 56, 28); g.fillStyle = t.ok ? '#1d6b3f' : '#b3261e'; g.fill();
      FG.Icons.draw(g, t.ok ? 'check' : 'close', W / 2 - w / 2 + 34, y + 28, 22, '#ffffff', 3);
      T(g, t.text, W / 2 + 14, y + 29, 24, '#ffffff');
      g.restore();
    },
    drawPhone(g) {
      const ui = this.ui || { app: 'report' };
      const app = APPS.find((a) => a.id === ui.app);
      const end = this.phoneFrame(g);
      if (ui.app === 'home') this.drawHome(g);
      else {
        const fn = this['ph_' + ui.app];
        if (fn) fn.call(this, g, ui, app);
      }
      this.phoneToast(g);
      end();
    },

    // ---------- gün sonu fişi ----------
    ph_report(g, ui, app) {
      const ds = this.dayStats || {};
      this.appHeader(g, app, (this.story ? this.day + '. Gün · ' : 'Gün ' + this.day + ' / ' + this.days + ' · ') + this.weekday(this.day));
      // fiş
      const rx = SX + 60, ry = TOP - 10, rw = 560;
      const rows = [
        ['Salon satışları', ds.income || 0],
        ds.onlineGross ? ['Paket satışları', ds.onlineGross] : null,
        ds.onlineFee ? ['Platform komisyonu', -ds.onlineFee] : null,
        ['Malzeme alımı', -(ds.spent || 0)],
        ['Kira', -(ds.rent || 0)],
        ['Elektrik, su, doğalgaz', -(ds.bills || 0)],
        ds.wages ? ['Personel maaşları', -ds.wages] : null,
        ds.robots ? ['Robot bakımı', -ds.robots] : null,
        this.goal && this.goal.done ? ['Günün hedefi ödülü', this.goal.bonus] : null,
      ].filter(Boolean);
      const rh = 96 + rows.length * 44 + 110;
      g.save();
      g.translate(rx, ry);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(rw, 0); g.lineTo(rw, rh);
      for (let i = 0; i < 20; i++) g.lineTo(rw - (i + 0.5) * (rw / 20), rh + (i % 2 ? 0 : 12));
      g.lineTo(0, rh); g.closePath();
      g.fillStyle = 'rgba(0,0,0,0.08)'; g.save(); g.translate(0, 8); g.fill(); g.restore();
      g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke();
      T(g, this.story ? fitText(g, this.name, rw - 60, 28, 800, true) : 'Mutfak Kaosu', rw / 2, 42, 28);
      T(g, 'Gün Sonu Raporu · ' + this.clockText(this.closeH + 0.67), rw / 2, 74, 17, MUTED, { weight: 700 });
      g.setLineDash([6, 6]); g.beginPath(); g.moveTo(24, 96); g.lineTo(rw - 24, 96); st(g, 2, LINE); g.setLineDash([]);
      rows.forEach(([n, v], i) => {
        const y = 126 + i * 44;
        TL(g, n, 30, y, 21, INK, { weight: 700 });
        TR(g, (v < 0 ? '−' : v > 0 ? '+' : '') + this.fmt(Math.abs(v)), rw - 30, y, 21, v < 0 ? '#a3241b' : v > 0 ? '#1d6b3f' : MUTED);
      });
      const ny = 126 + rows.length * 44;
      g.setLineDash([6, 6]); g.beginPath(); g.moveTo(24, ny - 14); g.lineTo(rw - 24, ny - 14); st(g, 2, LINE); g.setLineDash([]);
      const net = ds.net || 0;
      TL(g, 'Günün Kârı', 30, ny + 30, 28, INK, { body: false });
      TR(g, (net < 0 ? '−' : '+') + this.fmt(Math.abs(net)), rw - 30, ny + 30, 32, net < 0 ? '#a3241b' : '#1d6b3f', { body: false });
      T(g, 'Kasada ' + this.fmt(this.money), rw / 2, ny + 74, 19, MUTED);
      g.restore();
      // sağ taraf: günün özeti
      const cx = rx + rw + 60, cw = SX + SW - 60 - cx;
      const cells = [
        ['Doyan Müşteri', String(ds.served || 0), '#1d6b3f'],
        ['Kızgın Giden', String(ds.angry || 0), ds.angry ? '#a3241b' : INK],
        ['Paket Sipariş', String(ds.online || 0), INK],
        ['İptal / Kaçan', (ds.cancel || 0) + ' / ' + (ds.missed || 0), (ds.cancel || ds.missed) ? '#a3241b' : INK],
      ];
      const cwid = (cw - 36) / 4;
      cells.forEach(([n, v, c], i) => {
        const x = cx + i * (cwid + 12);
        card(g, x, TOP - 10, cwid, 112);
        T(g, v, x + cwid / 2, TOP + 36, 40, c, { body: false });
        T(g, n, x + cwid / 2, TOP + 78, 17, MUTED);
      });
      // hedef ve yıldız
      const gy = TOP + 122;
      card(g, cx, gy, cw, 92);
      if (this.goal) {
        const f = (ds.served || 0) / this.goal.n;
        TL(g, this.goal.done ? 'Günün hedefi tamam' : 'Günün hedefi kaçtı', cx + 24, gy + 30, 22, this.goal.done ? '#1d6b3f' : '#a3241b');
        TL(g, (ds.served || 0) + ' / ' + this.goal.n + ' müşteri', cx + 24, gy + 62, 18, MUTED);
        meter(g, cx + 250, gy + 54, cw - 560, 14, f, this.goal.done ? '#2fbf71' : '#ff8a3d');
      } else {
        TL(g, ds.event ? ds.event.n : 'Sıradan bir gün', cx + 24, gy + 30, 22);
        TL(g, ds.event ? ds.event.d : 'Müşteri memnuniyeti puanını belirler', cx + 24, gy + 62, 18, MUTED);
      }
      stars(g, cx + cw - 220, gy + 40, 28, this.rep, 32);
      TR(g, this.rep.toFixed(1) + ' puan', cx + cw - 24, gy + 74, 17, MUTED);
      // son günlerin grafiği
      const hy = gy + 110, hh = 250;
      card(g, cx, hy, cw, hh);
      TL(g, 'Son Günler', cx + 24, hy + 32, 22);
      TR(g, 'Günlük kâr', cx + cw - 24, hy + 32, 17, MUTED);
      const hist = this.history.slice(-12);
      const mx = Math.max(1, ...hist.map((q) => Math.abs(q.net)));
      const bw = Math.min(64, (cw - 60) / Math.max(1, hist.length) - 10);
      const base = hy + 60 + (hh - 100) / 2;
      g.fillStyle = LINE; g.fillRect(cx + 24, base, cw - 48, 2);
      hist.forEach((q, i) => {
        const bx = cx + 30 + i * (bw + 10), bh = ((hh - 110) / 2) * (Math.abs(q.net) / mx);
        FX.rr(g, bx, q.net >= 0 ? base - bh : base + 2, bw, Math.max(3, bh), 6); g.fillStyle = q.net >= 0 ? (i === hist.length - 1 ? '#2fbf71' : '#9fdcb8') : (i === hist.length - 1 ? '#ff5b4a' : '#f3b3aa'); g.fill();
        T(g, String(q.d), bx + bw / 2, hy + hh - 22, 15, MUTED);
      });
      // günün yorumu ve yarın
      const ty = hy + hh + 18;
      const today = this.reviews.filter((r) => r.d === this.day).slice(0, 1);
      card(g, cx, ty, cw, BOT - 20 - ty);
      if (today.length) {
        const r = today[0];
        stars(g, cx + 38, ty + 34, 20, r.stars, 23);
        TL(g, r.who, cx + 170, ty + 35, 18, MUTED);
        wrapLines(g, '“' + r.text + '”', cw - 60, 21, 700).slice(0, 2).forEach((l, i) => TL(g, l, cx + 26, ty + 70 + i * 28, 21, INK, { weight: 700 }));
      } else {
        TL(g, this.dayFailed ? 'Kasa eksiye düştü, gün erken kapandı.' : 'Bugün yorum yazan olmadı.', cx + 26, ty + 40, 21, INK, { weight: 700 });
      }
      const nd = this.day + 1;
      TL(g, 'Yarın: ' + (this.story ? nd + '. Gün · ' : '') + this.weekday(nd), cx + 26, BOT - 50, 18, MUTED);
      this.phoneHint(g, 'A: Telefona Geç');
    },

    // ---------- ana ekran ----------
    drawHome(g) {
      const grd = g.createLinearGradient(SX, SY, SX + SW, SY + SH);
      grd.addColorStop(0, '#2b3350'); grd.addColorStop(1, '#5a3b4e');
      g.fillStyle = grd; g.fillRect(SX, SY, SW, SH);
      g.save(); g.globalAlpha = 0.12; g.drawImage(glowSprite(420, '#ffc83d'), SX + SW - 700, SY - 200, 840, 840); g.restore();
      this.statusBar(g, true);
      // saat ve günün özeti
      TL(g, '23:40', SX + 80, SY + 140, 120, '#ffffff', { body: false });
      const sub = (this.story ? this.day + '. Gün · ' : 'Gün ' + this.day + ' / ' + this.days + ' · ') + this.weekday(this.day) + ' gecesi';
      TL(g, sub, SX + 86, SY + 222, 26, 'rgba(255,255,255,0.75)');
      // sağ üst: kasa ve yarın
      const bx = SX + SW - 560, by = SY + 76;
      FX.rr(g, bx, by, 480, 160, 28); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill();
      FG.Art.coin(g, bx + 50, by + 52, 40);
      TL(g, this.fmt(this.money), bx + 84, by + 54, 40, '#ffffff', { body: false });
      stars(g, bx + 46, by + 110, 22, this.rep, 26);
      const ch = this.story ? this.chapter() : null;
      TL(g, ch ? fitText(g, 'Bölüm: ' + ch.n, 300, 18, 800, true) : 'Yarın ' + (this.day + 1) + '. gün', bx + 186, by + 112, 18, 'rgba(255,255,255,0.75)');
      // uygulamalar
      const apps = this.apps(), cols = 5, n = apps.length;
      const s = this.ui.home;
      const gw = 196, gh = 200, x0 = SX + SW / 2 - (cols * gw) / 2;
      apps.forEach((a, i) => {
        const cx = x0 + (i % cols) * gw + gw / 2, cy = SY + 380 + Math.floor(i / cols) * gh;
        const on = s === i;
        const bob = on ? -6 - Math.sin(this.gt * 6) * 2 : 0;
        g.save(); g.translate(0, bob);
        if (on) { FX.rr(g, cx - 72, cy - 72, 144, 144, 40); g.fillStyle = '#ffc83d'; g.fill(); }
        FX.rr(g, cx - 64, cy - 64, 128, 128, 34); g.fillStyle = a.col; g.fill();
        g.save(); FX.rr(g, cx - 64, cy - 64, 128, 128, 34); g.clip(); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(cx - 64, cy - 64, 128, 50); g.restore();
        appIcon(g, a.id, cx, cy, 92, this.gt);
        g.restore();
        T(g, a.n, cx, cy + 92, 22, '#ffffff', { stroke: 'rgba(0,0,0,0.35)', sw: 4 });
        const badge = this.appBadge(a.id);
        if (badge) { FX.rr(g, cx + 34, cy - 78 + bob, 44, 32, 16); g.fillStyle = '#ff3b30'; g.fill(); T(g, badge, cx + 56, cy - 62 + bob, 17, '#ffffff'); }
      });
      // dock
      const dock = this.story ? ['Yeni Güne Başla', 'Kaydet ve Çık'] : [this.day >= this.days ? 'Bitir' : 'Sonraki Güne Geç'];
      const dw = 420, dg = 30, dx0 = SX + SW / 2 - (dock.length * dw + (dock.length - 1) * dg) / 2, dy = SY + SH - 150;
      FX.rr(g, SX + 60, dy - 24, SW - 120, 126, 36); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fill();
      dock.forEach((t, i) => {
        const on = s === n + i, x = dx0 + i * (dw + dg);
        g.save(); if (on) g.translate(0, -4);
        FX.rr(g, x, dy + 6, dw, 72, 24); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill();
        FX.rr(g, x, dy, dw, 72, 24); g.fillStyle = on ? '#ffc83d' : i === 0 ? '#2fbf71' : 'rgba(255,255,255,0.9)'; g.fill();
        if (on) { g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.stroke(); }
        T(g, t, x + dw / 2, dy + 37, 27, INK);
        g.restore();
      });
    },
    appBadge(id) {
      if (id === 'career') { const n = this.applicants.filter((a) => !a.seen).length; return n ? String(n) : ''; }
      if (id === 'supply') { const n = this.neededKinds().filter((k) => (this.inv[k] | 0) <= 2).length; return n ? String(n) : ''; }
      if (id === 'reviews') { const n = this.reviews.filter((r) => r.d === this.day).length; return n ? String(n) : ''; }
      if (id === 'upgrade') { const n = D.UPGRADES.filter((u) => this.lv(u.id) < u.max && this.upOpen(u) && this.money >= D.upCost(u, this.lv(u.id)) && this.upList(D.CATS.findIndex((c) => c.id === u.cat)).includes(u)).length; return n ? String(n) : ''; }
      return '';
    },

    // ---------- geliştir ----------
    ph_upgrade(g, ui, app) {
      this.appHeader(g, app, 'Her geliştirme kalıcıdır, seviyeler kademe kademe güçlenir');
      const cats = this.upCats();
      if (!cats.includes(ui.tab)) ui.tab = cats[0];
      const focus = ui.focus === 'grid';
      const x0 = rail(g, cats.map((ci) => ({
        n: D.CATS[ci].n,
        icon: (gg, x, y) => shopIcon(gg, D.CATS[ci].icon === 'robot' ? 'r_waiter' : D.CATS[ci].icon, x, y, 42, this.gt),
        badge: (() => { const L = this.upList(ci); const own = L.reduce((a, u) => a + this.lv(u.id), 0), mx = L.reduce((a, u) => a + u.max, 0); return '%' + Math.round((own / mx) * 100); })(),
      })), cats.indexOf(ui.tab), !focus, app.col);
      const list = this.upList(ui.tab);
      const cols = 3, gw = (SX + SW - 40 - x0) / cols, ch = 240;
      const vis = Math.floor((BOT - TOP + 6) / ch);
      const rows = Math.ceil(list.length / cols);
      const off = scrollOf(Math.floor((focus ? ui.sel : 0) / cols), rows, vis);
      g.save();
      g.beginPath(); g.rect(x0 - 10, TOP - 14, SX + SW - x0, BOT - TOP + 10); g.clip();
      list.forEach((u, i) => {
        const r = Math.floor(i / cols) - off;
        if (r < 0 || r >= vis) return;
        const x = x0 + (i % cols) * gw, y = TOP + r * ch, w = gw - 20, h = ch - 20;
        const lv = this.lv(u.id), max = u.max, open = this.upOpen(u), cost = D.upCost(u, lv);
        const sel = focus && ui.sel === i;
        card(g, x, y, w, h, sel, app.col);
        FX.rr(g, x + 18, y + 18, 84, 84, 20); g.fillStyle = open ? '#f6ead3' : '#e7e3dc'; g.fill();
        g.save(); if (!open) g.globalAlpha = 0.45;
        if (u.plat && D.PLAT[u.plat]) {
          // platform kartı: markanın rengiyle kısa ad rozeti (logo çizilmez)
          const pl = D.PLAT[u.plat];
          FX.rr(g, x + 28, y + 28, 64, 64, 16); g.fillStyle = pl.col; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
          FX.text(g, pl.short, x + 60, y + 61, 26, pl.ink, { body: true, weight: 900, shadow: false });
        } else shopIcon(g, u.icon, x + 60, y + 60, 64, this.gt);
        g.restore();
        if (!open) FG.Icons.draw(g, 'lock', x + 92, y + 92, 24, INK, 2.6);
        TL(g, fitText(g, u.n, w - 140, 24, 800, true), x + 120, y + 40, 24);
        TL(g, max === 1 ? (lv ? 'Açık' : 'Kapalı') : 'Seviye ' + lv + ' / ' + max, x + 120, y + 72, 18, MUTED);
        if (max > 1) pips(g, x + 120, y + 90, w - 140, lv, max, app.col);
        TL(g, fitText(g, lv === 0 && u.info ? u.info : u.d(lv), w - 36, 18, 700, true), x + 18, y + 128, 18, INK, { weight: 700 });
        if (lv < max && max > 1) TL(g, fitText(g, (lv ? 'Sonraki: ' : '1. seviye: ') + u.d(lv + 1), w - 36, 16, 800, true), x + 18, y + 156, 16, '#1d6b3f');
        // fiyat
        const by = y + h - 36;
        if (lv >= max) T(g, max === 1 ? 'Satın alındı' : 'En üst seviye', x + w / 2, by + 14, 19, '#1d6b3f');
        else if (!open) T(g, fitText(g, D.reqText(u), w - 30, 18, 800, true), x + w / 2, by + 14, 18, MUTED);
        else {
          const ok = this.money >= cost;
          FX.rr(g, x + 18, by - 4, w - 36, 36, 18); g.fillStyle = sel ? (ok ? '#ffc83d' : '#f3b3aa') : ok ? '#f6ead3' : '#f2e3e1'; g.fill();
          T(g, (lv || u.has0 ? 'Geliştir · ' : 'Satın Al · ') + this.fmt(cost), x + w / 2, by + 14, 19, ok ? INK : '#a3241b');
        }
      });
      g.restore();
      if (rows > vis) {
        const sx = SX + SW - 26, sh = BOT - TOP - 20;
        FX.rr(g, sx, TOP, 6, sh, 3); g.fillStyle = LINE; g.fill();
        FX.rr(g, sx, TOP + (sh * off) / rows, 6, (sh * vis) / rows, 3); g.fillStyle = 'rgba(27,30,46,0.45)'; g.fill();
      }
      this.phoneHint(g, focus ? 'Yön tuşları: Seç · A: Satın Al ya da Geliştir · B: Kategoriler' : 'Yukarı / Aşağı: Kategori · Sağ ya da A: Kartlara Geç · B: Ana Ekran');
    },

    // ---------- tedarik ----------
    ph_supply(g, ui, app) {
      this.appHeader(g, app, 'Her tedarikçi kendi ürününü getirir · Gün arası alınan mal hemen depoya girer');
      const tabs = this.pcTabs();
      if (!tabs.includes(ui.tab)) ui.tab = tabs[0];
      const focus = ui.focus === 'grid';
      const x0 = rail(g, tabs.map((ti) => {
        const s = D.SUPPLIERS[ti];
        const low = this.pcItems(ti).filter((k) => this.inMenu(k) && this.stockOf(k) <= 2).length;
        return { n: s.n, icon: (gg, x, y) => { E(gg, x, y, 16, 16); fl(gg, s.col); st(gg, 2.5); }, badge: low ? String(low) : '' };
      }), tabs.indexOf(ui.tab), !focus, app.col);
      const sup = D.SUPPLIERS[ui.tab];
      const items = this.pcItems(ui.tab);
      const w = SX + SW - 40 - x0;
      TL(g, sup.n, x0, TOP + 12, 30, INK, { body: false });
      TL(g, sup.d, x0, TOP + 48, 19, MUTED, { weight: 700 });
      const rh = 92, vis = Math.floor((BOT - TOP - 90) / rh);
      const off = scrollOf(focus ? ui.sel : 0, items.length, vis);
      items.slice(off, off + vis).forEach((k, j) => {
        const i = j + off, y = TOP + 84 + j * rh, sel = focus && ui.sel === i;
        const n = this.stockOf(k), cap = this.capOf(k), unit = this.unitOf(k), pack = this.packOf(k);
        const on = this.inMenu(k);
        card(g, x0, y, w, rh - 14, sel, app.col, 16);
        g.save();
        if (!on) g.globalAlpha = 0.5;
        if (D.ING[k]) drawIng(g, { kind: k, state: 'raw', top: [] }, x0 + 48, y + 39, 52);
        else drinkIcon(g, this.stockDrink(k), x0 + 48, y + 39, 44, 1);
        TL(g, this.nameOf(k), x0 + 96, y + 28, 23);
        TL(g, 'Porsiyonu ' + NUMF(unit) + ' ₺ · Kolide ' + pack + ' porsiyon', x0 + 96, y + 56, 17, MUTED, { weight: 700 });
        const bx = x0 + 420, bw = Math.max(120, w - 920);
        meter(g, bx, y + 30, bw, 16, n / cap, n <= 2 ? '#ff8a3d' : '#2fbf71');
        TL(g, n + ' / ' + cap, bx + bw + 16, y + 39, 19);
        const room = cap - n;
        if (!on) TR(g, 'Menüde yok', x0 + w - 24, y + 39, 20, MUTED);
        else {
          TR(g, room <= 0 ? 'Depo dolu' : (room < pack ? room + ' porsiyon · ' : 'Bir koli · ') + this.fmt(Math.min(pack, room) * unit), x0 + w - 24, y + 28, 20, room <= 0 ? MUTED : INK);
          if (room > pack) TR(g, 'Depoyu doldur · ' + this.fmt(room * unit), x0 + w - 24, y + 56, 16, MUTED);
        }
        g.restore();
      });
      if (!items.length) T(g, 'Bu tedarikçide ürün yok', x0 + w / 2, TOP + 220, 22, MUTED);
      TR(g, 'Otomatik sipariş: ' + (this.lv('auto') ? 'Açık, stok ' + D.autoAt(this.lv('auto')) + ' porsiyonda' : 'Kapalı'), SX + SW - 40, TOP + 30, 17, MUTED);
      this.phoneHint(g, focus ? 'A: Bir Koli · X: Depoyu Doldur · Y: Hepsini Doldur · B: Tedarikçiler' : 'Yukarı / Aşağı: Tedarikçi · Sağ ya da A: Ürünler · B: Ana Ekran');
    },

    // ---------- kariyer ----------
    ph_career(g, ui, app) {
      const cap = this.staffCap();
      this.appHeader(g, app, 'İş ilanı ver, başvuranlarla görüş, maaşı pazarlık et · Kadro ' + this.staff.length + ' / ' + cap);
      if (ui.step === 'roles') {
        const cw = 460, gap = 40, x0 = SX + SW / 2 - (cw * 3 + gap * 2) / 2;
        ROLE_LIST.forEach((rid, i) => {
          const R = D.ROLES[rid], x = x0 + i * (cw + gap), y = TOP + 20, h = 560, sel = ui.sel === i;
          const nap = this.applicants.filter((a) => a.role === rid).length;
          card(g, x, y, cw, h, sel, app.col, 24);
          const look = [{ sp: 'fox', color: '#d9a441' }, { sp: 'bunny', color: '#e8e2d6' }, { sp: 'bear', color: '#8a6a4a' }][i];
          const opt = { outfit: rid === 'bulasikci' ? 'chef' : 'waiter', hat: rid === 'bulasikci' ? 'bandana' : 'none', hatCol: '#3d7bff', fitCol: { apron: '#dfe7ef', vest: rid === 'komi' ? '#5b6274' : '#2b2f3f', tie: '#c8312b' }, expr: 'happy' };
          if (rid === 'komi') opt.hold = (gg, u) => Art.cleanSet(gg, 0, 6 * u, 40 * u, 0);
          C.draw(g, x + cw / 2, y + 250, 190, look, opt);
          T(g, R.n, x + cw / 2, y + 300, 36, INK, { body: false });
          wrapLines(g, R.d, cw - 60, 19, 700).slice(0, 2).forEach((l, j) => T(g, l, x + cw / 2, y + 344 + j * 26, 19, MUTED, { weight: 700 }));
          T(g, 'Piyasa maaşı ' + this.fmt(R.wage) + ' / ay', x + cw / 2, y + 420, 20);
          const hired = this.staff.filter((s) => s.role === rid).length;
          T(g, hired ? 'Ekipte ' + hired + ' kişi' : 'Ekipte yok', x + cw / 2, y + 450, 18, MUTED);
          FX.rr(g, x + 30, y + h - 76, cw - 60, 52, 26); g.fillStyle = sel ? '#ffc83d' : '#f1ecf8'; g.fill();
          T(g, nap ? nap + ' başvuruyu gör' : 'İlan Ver · ' + this.fmt(D.AD_COST), x + cw / 2, y + h - 49, 21);
        });
        this.phoneHint(g, 'Sol / Sağ: Pozisyon · A: ' + 'İlan Ver ya da Başvurular · B: Ana Ekran');
        return;
      }
      const list = this.applicants.filter((a) => a.role === ui.role);
      const R = D.ROLES[ui.role];
      if (ui.step === 'list') {
        TL(g, R.n + ' İlanı · ' + list.length + ' başvuru', SX + 60, TOP + 10, 30, INK, { body: false });
        const rh = 132;
        list.forEach((a, i) => {
          const y = TOP + 50 + i * rh, sel = ui.ap === i, x = SX + 60, w = SW - 120;
          card(g, x, y, w, rh - 16, sel, app.col);
          C.drawPortrait(g, a.look, x + 64, y + 58, 44, { bg: '#efe7f7' });
          TL(g, a.name, x + 130, y + 38, 26);
          const tr = D.TRAITS.find((t) => t.id === a.trait);
          TL(g, (a.exp ? a.exp + ' yıl tecrübe' : 'Tecrübesiz') + (tr ? ' · ' + tr.n + ': ' + tr.d : ''), x + 130, y + 74, 18, MUTED, { weight: 700 });
          if (!a.seen) { FX.rr(g, x + 130 + FX.textWidth(g, a.name, 26, 800, true) + 14, y + 24, 60, 28, 14); g.fillStyle = '#6a3fb5'; g.fill(); T(g, 'Yeni', x + 160 + FX.textWidth(g, a.name, 26, 800, true) + 14, y + 38, 15, '#ffffff'); }
          TR(g, 'İstediği maaş', x + w - 30, y + 36, 17, MUTED);
          TR(g, this.fmt(a.ask) + ' / ay', x + w - 30, y + 70, 26, INK, { body: false });
        });
        this.phoneHint(g, 'Yukarı / Aşağı: Seç · A: Görüşmeye Çağır · B: Geri');
        return;
      }
      const a = list[ui.ap];
      if (!a) return;
      // görüşme
      const lx = SX + 60, lw = 460;
      card(g, lx, TOP, lw, BOT - TOP - 20, false);
      C.draw(g, lx + lw / 2, TOP + 400, 260, a.look, { expr: ui.qi >= ui.lines.length ? 'happy' : 'idle', seed: 3 });
      T(g, a.name, lx + lw / 2, TOP + 460, 30, INK, { body: false });
      const tr = D.TRAITS.find((t) => t.id === a.trait);
      T(g, R.n + ' adayı' + (tr ? ' · ' + tr.n : ''), lx + lw / 2, TOP + 500, 19, MUTED);
      T(g, (a.exp ? a.exp + ' yıl tecrübe' : 'Tecrübesiz'), lx + lw / 2, TOP + 532, 19, MUTED);
      // sohbet
      const cx = lx + lw + 40, cw = SX + SW - 60 - cx;
      let y = TOP + 10;
      for (let i = 0; i < Math.min(ui.qi + 1, ui.lines.length); i++) {
        const [q, ans] = ui.lines[i];
        g.font = FX.font(21, 700, true);
        const qw = Math.min(cw * 0.7, g.measureText(q).width + 40);
        FX.rr(g, cx + cw - qw, y, qw, 50, 22); g.fillStyle = '#6a3fb5'; g.fill();
        TR(g, q, cx + cw - 20, y + 26, 21, '#ffffff', { weight: 700 });
        y += 62;
        if (i < ui.qi) {
          const L = wrapLines(g, ans, cw * 0.72, 21, 700);
          const aw = Math.min(cw * 0.78, Math.max(...L.map((l) => FX.textWidth(g, l, 21, 700, true))) + 40);
          FX.rr(g, cx, y, aw, 20 + L.length * 28, 22); g.fillStyle = CARD; g.fill(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke();
          L.forEach((l, j) => TL(g, l, cx + 20, y + 24 + j * 28, 21, INK, { weight: 700 }));
          y += 34 + L.length * 28;
        } else {
          FX.rr(g, cx, y, 90, 44, 22); g.fillStyle = CARD; g.fill(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke();
          for (let d = 0; d < 3; d++) { E(g, cx + 28 + d * 17, y + 22 + Math.sin(this.gt * 8 + d) * 3, 5, 5); fl(g, 'rgba(27,30,46,0.4)'); }
          y += 58;
        }
      }
      if (ui.qi >= ui.lines.length) {
        const oy = BOT - 170;
        card(g, cx, oy, cw, 140, true, app.col, 22);
        TL(g, 'Maaş Teklifin', cx + 30, oy + 34, 20, MUTED);
        T(g, this.fmt(ui.offer) + ' / ay', cx + cw / 2, oy + 82, 44, INK, { body: false });
        arrows(g, cx + cw / 2, oy + 82, 460, true);
        TR(g, 'İstediği ' + this.fmt(a.ask), cx + cw - 30, oy + 34, 20, MUTED);
        const r = ui.offer / a.ask;
        T(g, r >= 1 ? 'Bu teklifi kabul eder' : r >= 0.92 ? 'Düşünür, belki kabul eder' : 'Pek sıcak bakmaz', cx + cw / 2, oy + 122, 18, r >= 1 ? '#1d6b3f' : r >= 0.92 ? '#9a6a12' : '#a3241b');
        this.phoneHint(g, 'Sol / Sağ: Teklifi Değiştir · A: Teklif Ver · B: Vazgeç');
      } else this.phoneHint(g, 'A: Sonraki Soru · B: Görüşmeyi Bitir');
    },

    // ---------- personel ----------
    ph_staff(g, ui, app) {
      const list = this.staff;
      this.appHeader(g, app, 'Kadro ' + list.length + ' / ' + this.staffCap() + ' · Aylık maaş toplamı ' + this.fmt(list.reduce((a, s) => a + s.wage, 0)));
      if (!list.length) {
        C.draw(g, W / 2, TOP + 330, 220, { sp: 'cat', color: '#8f9bb3' }, { expr: 'idle', phone: true, outfit: 'waiter', fitCol: { vest: '#2b2f3f', tie: '#c8312b' } });
        T(g, 'Henüz personelin yok', W / 2, TOP + 400, 32, INK, { body: false });
        T(g, 'Kariyer uygulamasından iş ilanı verip görüşme yapabilirsin', W / 2, TOP + 444, 21, MUTED, { weight: 700 });
        this.phoneHint(g, 'A: Kariyer · B: Ana Ekran');
        return;
      }
      const rh = 136, vis = Math.floor((BOT - TOP) / rh);
      const off = scrollOf(ui.sel, list.length, vis);
      list.slice(off, off + vis).forEach((r, j) => {
        const i = j + off, y = TOP - 6 + j * rh, sel = ui.sel === i, x = SX + 60, w = SW - 120;
        card(g, x, y, w, rh - 16, sel, app.col);
        C.drawPortrait(g, r.look, x + 62, y + 60, 44, { bg: '#f7e1df' });
        TL(g, r.name, x + 128, y + 36, 25);
        const tr = D.TRAITS.find((t) => t.id === r.trait);
        TL(g, D.ROLES[r.role].n + (tr ? ' · ' + tr.n : '') + ' · ' + (r.days || 0) + ' gündür burada', x + 128, y + 70, 17, MUTED, { weight: 700 });
        const area = r.role === 'bulasikci' ? 'Mutfak' : r.area == null || r.area < 0 ? 'Her yer' : G.AREAS[r.area].n;
        // görev alanı
        FX.rr(g, x + 520, y + 26, 200, 40, 20); g.fillStyle = sel ? '#ffe0dc' : 'rgba(27,30,46,0.06)'; g.fill();
        T(g, area, x + 620, y + 47, 19);
        T(g, 'Görev yeri', x + 620, y + 86, 15, MUTED);
        // moral
        T(g, 'Moral', x + 820, y + 34, 15, MUTED);
        meter(g, x + 760, y + 50, 120, 14, r.morale, r.morale > 0.6 ? '#2fbf71' : r.morale > 0.3 ? '#ffc83d' : '#ff5b4a');
        T(g, r.morale > 0.7 ? 'Keyifli' : r.morale > 0.45 ? 'İdare eder' : r.morale > 0.25 ? 'Huzursuz' : 'İstifa eşiğinde', x + 820, y + 86, 15, MUTED);
        // maaş
        T(g, this.fmt(r.wage) + ' / ay', x + w - 190, y + 50, 26, INK, { body: false });
        if (sel) arrows(g, x + w - 190, y + 50, 300, true);
        const base = D.ROLES[r.role].wage;
        T(g, r.wage > base * 1.05 ? 'Piyasanın üstünde' : r.wage < base * 0.97 ? 'Piyasanın altında' : 'Piyasa maaşı', x + w - 190, y + 88, 15, MUTED);
        if (sel && ui.fire) {
          FX.rr(g, x + 12, y + 8, w - 24, rh - 32, 14); g.fillStyle = 'rgba(179,38,30,0.92)'; g.fill();
          T(g, r.name.split(' ')[0] + ' işten çıkarılsın mı? Tazminat ' + this.fmt(Math.round(r.wage / 4 / 100) * 100), x + w / 2, y + 44, 24, '#ffffff');
          T(g, 'Y: Evet, çıkar · B: Vazgeç', x + w / 2, y + 80, 19, 'rgba(255,255,255,0.85)');
        }
      });
      this.phoneHint(g, 'Yukarı / Aşağı: Seç · Sol / Sağ: Maaş · A: Görev Yeri · Y: İşten Çıkar · B: Ana Ekran');
    },

    // ---------- paket servis ----------
    ph_delivery(g, ui, app) {
      this.appHeader(g, app, 'Yemek platformlarıyla anlaş, kuryeler paketini raftan alsın');
      const n = D.PLATFORMS.length + 1, cw = (SW - 120 - (n - 1) * 24) / n;
      for (let i = 0; i < n; i++) {
        const x = SX + 60 + i * (cw + 24), y = TOP, h = BOT - TOP - 30, sel = ui.sel === i;
        const p = D.PLATFORMS[i];
        const u = p ? D.UPG['p_' + p.id] : D.UPG.phone;
        const lv = this.lv(u.id), open = this.upOpen(u);
        card(g, x, y, cw, h, sel, p ? p.col : '#2b2f3f', 22);
        g.save(); FX.rr(g, x, y, cw, 150, 22); g.clip(); g.fillStyle = p ? p.col : '#2b2f3f'; g.fillRect(x, y, cw, 150); g.restore();
        if (p) {
          T(g, fitText(g, p.n, cw - 30, 32, 800, false), x + cw / 2, y + 62, 32, p.ink, { body: false });
          T(g, lv ? 'Anlaşma aktif' : 'Anlaşma yok', x + cw / 2, y + 108, 18, p.ink);
          const rows = [['Komisyon', '%' + Math.round(p.fee * 100)], ['Yoğunluk', p.rate >= 0.7 ? 'Yüksek' : p.rate >= 0.55 ? 'Orta' : 'Düşük'], ['Giriş ücreti', this.fmt(p.cost)]];
          rows.forEach(([a2, b2], j) => { TL(g, a2, x + 24, y + 200 + j * 46, 18, MUTED); TR(g, b2, x + cw - 24, y + 200 + j * 46, 20); });
          T(g, 'Platform puanın', x + cw / 2, y + 360, 17, MUTED);
          stars(g, x + cw / 2 - 58, y + 394, 22, this.plat[p.id] == null ? 4 : this.plat[p.id], 29);
          platBadge(g, p, x + cw / 2, y + 470, 90);
        } else {
          FG.Icons.draw(g, 'phone', x + cw / 2, y + 58, 52, '#ffffff', 2.6);
          T(g, 'Telefon Hattı', x + cw / 2, y + 108, 22, '#ffffff');
          TL(g, 'Seviye', x + 24, y + 200, 18, MUTED); TR(g, lv + ' / ' + u.max, x + cw - 24, y + 200, 20);
          wrapLines(g, u.d(lv), cw - 48, 18, 700).slice(0, 3).forEach((l, j) => TL(g, l, x + 24, y + 250 + j * 26, 18, INK, { weight: 700 }));
          if (lv < u.max) wrapLines(g, 'Sonraki: ' + u.d(lv + 1), cw - 48, 16, 800).slice(0, 2).forEach((l, j) => TL(g, l, x + 24, y + 350 + j * 24, 16, '#1d6b3f'));
        }
        const by = y + h - 76;
        const cost = D.upCost(u, lv);
        let txt, ok = true;
        if (lv >= u.max) txt = p ? 'Aktif' : 'Hat dolu';
        else if (!open) { txt = D.reqText(u); ok = false; }
        else { txt = (p ? 'Anlaş · ' : lv ? 'Hattı Büyüt · ' : 'Hat Aç · ') + this.fmt(cost); ok = this.money >= cost; }
        FX.rr(g, x + 20, by, cw - 40, 54, 27); g.fillStyle = lv >= u.max ? '#d7f2e2' : sel && ok ? '#ffc83d' : ok ? '#f6ead3' : '#ece6e4'; g.fill();
        T(g, fitText(g, txt, cw - 60, 19, 800, true), x + cw / 2, by + 28, 19, ok ? INK : MUTED);
      }
      this.phoneHint(g, 'Sol / Sağ: Seç · A: Anlaş ya da Geliştir · B: Ana Ekran');
    },

    // ---------- dekor ----------
    swatch(g, tab, it, x, y, w, h) {
      g.save();
      FX.rr(g, x, y, w, h, 14); g.clip();
      if (tab === 'floor') {
        const s = 26;
        for (let yy = 0; yy < h; yy += s) for (let xx = 0; xx < w; xx += s) {
          const odd = ((xx / s + yy / s) | 0) % 2;
          g.fillStyle = it.kind === 'wood' ? (((yy / s) | 0) % 2 ? it.a : it.b) : it.kind === 'marble' ? (odd ? it.a : it.b) : odd ? it.b : it.a;
          if (it.kind === 'wood') g.fillRect(x + xx - (((yy / s) | 0) % 2) * 13, y + yy, s * 3, s - 2);
          else g.fillRect(x + xx, y + yy, s, s);
        }
        if (it.kind === 'tile') { g.strokeStyle = it.b; g.lineWidth = 2; for (let yy = 0; yy < h; yy += s) for (let xx = 0; xx < w; xx += s) { g.beginPath(); g.arc(x + xx + s / 2, y + yy + s / 2, 7, 0, 6.3); g.stroke(); } }
      } else if (tab === 'wall') {
        g.fillStyle = it.a; g.fillRect(x, y, w, h);
        g.fillStyle = it.b; g.fillRect(x, y + h * 0.62, w, h * 0.38);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y + h * 0.6, w, 6);
      } else if (tab === 'table') {
        g.fillStyle = '#e9e1d2'; g.fillRect(x, y, w, h);
        const tx = x + w / 2 - 70, ty = y + h / 2 - 24;
        Art.block(g, tx, ty, 140, 50, 14, it.top, it.side, 3);
        if (it.cloth) { g.fillStyle = it.cloth; for (let i = 0; i < 140; i += 16) g.fillRect(tx + i, ty - 14, 8, 50); }
        if (it.rim) { g.strokeStyle = it.rim; g.lineWidth = 4; g.strokeRect(tx + 6, ty - 8, 128, 38); }
        for (const cx of [tx - 16, tx + 156]) { FX.rr(g, cx - 14, ty - 8, 28, 38, 6); fl(g, it.chair); st(g, 2.5); }
      } else {
        g.fillStyle = '#d6c3a6'; g.fillRect(x, y, w, h);
        g.drawImage(Art.posterSprite(it.id), x + w / 2 - 75, y + h / 2 - 54, 150, 108);
      }
      g.restore();
      FX.rr(g, x, y, w, h, 14); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke();
    },
    ph_shop(g, ui, app) {
      this.appHeader(g, app, 'Dükkanını kendi zevkine göre döşe · Yeni dekor müşterinin keyfini artırmaz, ama sizinkini artırır');
      const focus = ui.focus === 'grid';
      const x0 = rail(g, SHOP_TABS.map((t) => ({ n: t.n, badge: t.id === 'poster' ? this.cos.posters.length + '/' + this.posterSlots() : '' })), ui.tab, !focus, app.col);
      const tab = SHOP_TABS[ui.tab], list = tab.list;
      const cols = 3, gw = (SX + SW - 40 - x0) / cols, ch = 260;
      const vis = Math.floor((BOT - TOP) / ch), rows = Math.ceil(list.length / cols);
      const off = scrollOf(Math.floor((focus ? ui.sel : 0) / cols), rows, vis);
      list.forEach((it, i) => {
        const r = Math.floor(i / cols) - off;
        if (r < 0 || r >= vis) return;
        const x = x0 + (i % cols) * gw, y = TOP + r * ch, w = gw - 20, h = ch - 20, sel = focus && ui.sel === i;
        card(g, x, y, w, h, sel, app.col);
        this.swatch(g, tab.id, it, x + 14, y + 14, w - 28, 140);
        TL(g, fitText(g, it.n, w - 40, 22, 800, true), x + 20, y + 182, 22);
        const owned = it.price === 0 || this.owns(tab.id + ':' + it.id) || this.owns(it.id);
        const using = tab.id === 'poster' ? this.cos.posters.includes(it.id) : this.cos[tab.id] === it.id;
        const txt = using ? (tab.id === 'poster' ? 'Duvarda · A: İndir' : 'Kullanılıyor') : owned ? (tab.id === 'poster' ? 'A: Duvara As' : 'A: Kullan') : this.fmt(it.price);
        TL(g, txt, x + 20, y + 214, 19, using ? '#1d6b3f' : owned ? MUTED : this.money >= it.price ? INK : '#a3241b');
        if (using) FG.Icons.draw(g, 'check', x + w - 34, y + 34, 30, '#1d6b3f', 4);
      });
      this.phoneHint(g, focus ? 'Yön tuşları: Seç · A: Satın Al / Kullan · B: Kategoriler' : 'Yukarı / Aşağı: Kategori · Sağ ya da A: Ürünler · B: Ana Ekran');
    },

    // ---------- kıyafet ----------
    ph_outfit(g, ui, app) {
      this.appHeader(g, app, 'Herkes kendi kıyafetini seçer · Satın alınan şapka ve desen herkese açılır');
      const pl = this.ctx.players, p = pl[ui.who] || pl[0], of = this.outfits[p.slot];
      // önizleme
      const lx = SX + 60, lw = 700;
      card(g, lx, TOP - 10, lw, BOT - TOP - 10, ui.sel === 0, p.color, 24);
      g.save(); FX.rr(g, lx, TOP - 10, lw, 92, 24); g.clip(); g.fillStyle = p.color; g.fillRect(lx, TOP - 10, lw, 92); g.restore();
      T(g, p.name, lx + lw / 2, TOP + 36, 32, '#ffffff', { body: false, stroke: 'rgba(0,0,0,0.25)', sw: 5 });
      if (pl.length > 1) arrows(g, lx + lw / 2, TOP + 36, lw - 80, ui.sel === 0);
      const chefHat = ({ chef: 1, chefShort: 1, bandana: 1 })[of.hat];
      const fc = { apron: of.apron, pattern: of.pattern, vest: of.vest, tie: of.tie };
      const sway = Math.sin(this.gt * 2) * 0.5;
      C.draw(g, lx + lw * 0.29, BOT - 96, 370, p.look, { outfit: 'chef', hat: of.hat, hatCol: of.hatCol, fitCol: fc, expr: 'happy', turn: 0, walk: sway * 0.1, seed: 1 });
      C.draw(g, lx + lw * 0.72, BOT - 96, 370, p.look, { outfit: 'waiter', hat: chefHat ? 'none' : of.hat, hatCol: of.hatCol, fitCol: fc, expr: 'idle', seed: 2 });
      T(g, 'Mutfakta', lx + lw * 0.29, BOT - 46, 19, MUTED);
      T(g, 'Salonda', lx + lw * 0.72, BOT - 46, 19, MUTED);
      // satırlar
      const rx = lx + lw + 40, rw = SX + SW - 60 - rx, rh = 104;
      OUT_ROWS.forEach((row, i) => {
        const y = TOP - 10 + i * rh, sel = ui.sel === i + 1;
        card(g, rx, y, rw, rh - 14, sel, app.col, 16);
        TL(g, row.n, rx + 24, y + 30, 18, MUTED);
        const v = of[row.k];
        const price = this.outPrice(row.k, v);
        let label;
        if (row.k === 'hat') label = (D.OUT_HATS.find((h) => h.id === v) || {}).n || v;
        else if (row.k === 'pattern') label = (D.OUT_PATTERNS.find((q) => q.id === v) || {}).n || v;
        if (label) TL(g, label, rx + 24, y + 62, 24);
        else {
          const opts = D.OUT_COLORS, ci = opts.indexOf(v);
          opts.forEach((c, j) => { const cx = rx + 40 + j * 46, on = j === ci; E(g, cx, y + 60, on ? 18 : 14, on ? 18 : 14); fl(g, c); st(g, on ? 4 : 2, on ? INK : LINE); });
        }
        const ax = rx + rw - 150;
        if (sel) arrows(g, ax, y + 45, 230, true);
        if (label) {
          if (price) T(g, this.fmt(price), ax, y + 45, 20, this.money >= price ? '#9a6a12' : '#a3241b');
          else T(g, 'Sahipsin', ax, y + 45, 17, '#1d6b3f');
        }
      });
      const anyPrice = OUT_ROWS.some((r) => this.outPrice(r.k, of[r.k]));
      this.phoneHint(g, (ui.sel === 0 ? 'Sol / Sağ: Oyuncu' : 'Sol / Sağ: Değiştir' + (anyPrice ? ' · A: Satın Al' : '')) + ' · Yukarı / Aşağı: Satır · B: Ana Ekran');
    },

    // ---------- dükkan: saatler ve radyo ----------
    ph_hours(g, ui, app) {
      this.appHeader(g, app, 'Çalışma saatleri ve salonda çalan müzik');
      const lx = SX + 60, lw = 760;
      // sol: günün yoğunluk eğrisi ve açık kalınan saatler
      card(g, lx, TOP - 10, lw, BOT - TOP - 10, false);
      TL(g, 'Günün Yoğunluğu', lx + 30, TOP + 30, 24, INK, { body: false });
      TL(g, 'Müşteri öğlen ve akşam yemeğinde yoğunlaşır, gece yarısına doğru azalır', lx + 30, TOP + 64, 17, MUTED);
      const gx = lx + 40, gw = lw - 80, gy = TOP + 300, gh = 190, h0 = 7, h1 = 26;
      const X = (h) => gx + ((h - h0) / (h1 - h0)) * gw;
      g.fillStyle = 'rgba(47,111,168,0.12)'; g.fillRect(X(this.openH), gy - gh, X(this.closeH) - X(this.openH), gh);
      g.beginPath();
      for (let h = h0; h <= h1; h += 0.1) { const y = gy - Math.min(1.7, D.rush(h)) / 1.7 * gh; if (h === h0) g.moveTo(X(h), y); else g.lineTo(X(h), y); }
      g.lineWidth = 4; g.strokeStyle = '#e07a2c'; g.stroke();
      g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + gw, gy); st(g, 2, LINE);
      for (let h = 8; h <= 26; h += 3) T(g, String(h % 24).padStart(2, '0') + ':00', X(h), gy + 24, 15, MUTED);
      for (const h of [this.openH, this.closeH]) { g.beginPath(); g.moveTo(X(h), gy - gh - 6); g.lineTo(X(h), gy + 6); st(g, 3, '#2f6fa8'); }
      T(g, 'Açık', (X(this.openH) + X(this.closeH)) / 2, gy - gh - 18, 17, '#2f6fa8');
      const hrs = this.closeH - this.openH;
      const bills = this.billsFor(hrs);
      const facts = [
        ['Açık kalma', hrs + ' saat'],
        ['Günlük fatura', '≈ ' + this.fmt(bills)],
        ['Personel mesaisi', hrs > 12 ? '%' + Math.round((hrs / 12 - 1) * 100) + ' fazla mesai' : 'Normal'],
        ['Son müşteri', this.clockText(D.lastSeat(this.closeH))],
      ];
      facts.forEach(([n, v], i) => {
        const y = gy + 76 + i * 46;
        TL(g, n, lx + 40, y, 20, MUTED);
        TR(g, v, lx + lw - 40, y, 21, INK);
      });
      // sağ: ayarlar
      const rx = lx + lw + 40, rw = SX + SW - 60 - rx, rh = 150;
      const rows = [
        ['Açılış', this.clockText(this.openH), 'Erken açınca kahvaltıcılar da gelir'],
        ['Kapanış', this.clockText(this.closeH), 'Geç kapanınca gece müşterisi gelir, fatura artar'],
        ['Salon Radyosu', D.RID_RADIO[this.radio].n, K.Radio.label() === D.RID_RADIO[this.radio].n ? D.RID_RADIO[this.radio].d : K.Radio.label()],
      ];
      rows.forEach(([n, v, sub], i) => {
        const y = TOP - 10 + i * (rh + 14), sel = ui.sel === i;
        card(g, rx, y, rw, rh, sel, app.col, 18);
        TL(g, n, rx + 28, y + 34, 19, MUTED);
        T(g, v, rx + rw / 2, y + 80, 34, INK, { body: false });
        T(g, sub, rx + rw / 2, y + 122, 16, MUTED);
        if (sel) arrows(g, rx + rw / 2, y + 80, rw - 80, true);
      });
      const ny = TOP - 10 + 3 * (rh + 14) + 6;
      TL(g, 'Canlı radyolar internetten çalar. Bağlantı yoksa Fred FM çalar.', rx + 6, ny + 14, 16, MUTED);
      TL(g, 'Salondaki radyoya A ile basarak da istasyon değişir.', rx + 6, ny + 40, 16, MUTED);
      this.phoneHint(g, 'Yukarı / Aşağı: Satır · Sol / Sağ: Değiştir · B: Ana Ekran');
    },

    // ---------- yorumlar ----------
    ph_reviews(g, ui, app) {
      const R = this.reviews;
      const avg = R.length ? R.reduce((a, r) => a + r.stars, 0) / R.length : this.rep;
      this.appHeader(g, app, 'Müşterilerin dükkanın hakkında yazdıkları');
      const lx = SX + 60;
      card(g, lx, TOP - 10, 380, 300, false);
      T(g, avg.toFixed(1), lx + 190, TOP + 90, 96, INK, { body: false });
      stars(g, lx + 190 - 70, TOP + 170, 30, avg, 35);
      T(g, R.length + ' yorum', lx + 190, TOP + 226, 20, MUTED);
      T(g, 'Dükkan puanı ' + this.rep.toFixed(1), lx + 190, TOP + 258, 18, MUTED);
      const cx = lx + 420, cw = SX + SW - 60 - cx;
      if (!R.length) T(g, 'Henüz yorum yok. Müşteriler doydukça yazacaklar.', cx + cw / 2, TOP + 140, 22, MUTED);
      let y = TOP - 10;
      for (const r of R) {
        const L = wrapLines(g, r.text, cw - 60, 21, 700).slice(0, 2);
        const h = 70 + L.length * 28;
        if (y + h > BOT - 10) break;
        card(g, cx, y, cw, h, false);
        stars(g, cx + 36, y + 30, 18, r.stars, 21);
        TL(g, r.who, cx + 150, y + 31, 18);
        TR(g, r.d === this.day ? 'Bugün' : r.d + '. gün', cx + cw - 24, y + 31, 16, MUTED);
        L.forEach((l, j) => TL(g, l, cx + 24, y + 66 + j * 28, 21, INK, { weight: 700 }));
        y += h + 12;
      }
      this.phoneHint(g, 'A ya da B: Ana Ekran');
    },

    // ---------- masa yerleşimi: tam ekran plan ----------
    drawDesign(g) {
      if (this.ui.area === 'kit') return this.drawKitDesign(g);
      const ui = this.ui, aid = ui.area, ar = G.AREAS[aid];
      const v = this.fullView(aid);
      v.y = 120; v.h = H - 120 - 90;
      v.z = Math.min(W / (ar.w * TS + 40), v.h / (ar.h * TS + 80));
      g.fillStyle = '#12141d'; g.fillRect(0, 0, W, H);
      this.drawView(g, v, false);
      g.save();
      g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
      this.viewTransform(g, v);
      // ızgara
      g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 1.5;
      for (let x = 1; x < ar.w; x++) { g.beginPath(); g.moveTo((ar.gx + x) * TS, TS); g.lineTo((ar.gx + x) * TS, (ar.h - 1) * TS); g.stroke(); }
      for (let y = 1; y < ar.h; y++) { g.beginPath(); g.moveTo((ar.gx + 1) * TS, y * TS); g.lineTo((ar.gx + ar.w - 1) * TS, y * TS); g.stroke(); }
      // masa numaraları ve seçim
      for (let i = 0; i < ui.cnt; i++) {
        const q = ui.list[i];
        const tb = this.makeTable(i + 1, aid, ar.gx + q[0], q[1], q[2]);
        const sel = i === ui.sel;
        const xs = tb.tiles.map((t) => t[0]).concat(tb.chairs.map((c) => c.x)), ys = [tb.y].concat(tb.chairs.map((c) => c.y));
        const x0 = Math.min(...xs) * TS, y0 = Math.min(...ys) * TS, x1 = (Math.max(...xs) + 1) * TS, y1 = (Math.max(...ys) + 1) * TS;
        if (sel && ui.moving) {
          g.save(); g.globalAlpha = 0.85;
          for (const c of tb.chairs) this.drawChair(g, c);
          this.drawTable(g, tb);
          g.restore();
        }
        g.save();
        g.lineWidth = sel ? 6 : 3;
        g.strokeStyle = sel ? (ui.moving ? (ui.bad ? '#ff5b4a' : '#2fbf71') : '#ffc83d') : 'rgba(255,255,255,0.35)';
        if (sel) g.globalAlpha = 0.7 + 0.3 * Math.sin(this.gt * 6);
        FX.rr(g, x0 + 4, y0 - 16, x1 - x0 - 8, y1 - y0 + 8, 14); g.stroke();
        g.restore();
      }
      g.restore();
      // üst ve alt çubuk
      g.fillStyle = 'rgba(16,18,30,0.96)'; g.fillRect(0, 0, W, 112);
      TL(g, 'Masa Yerleşimi · ' + ar.n, 40, 44, 34, CREAM, { body: false });
      TL(g, ui.cnt + ' masa · Masaları taşı, iki ya da dört kişilik yap', 42, 84, 20, 'rgba(244,236,220,0.6)');
      this.designTabs(g);
      g.fillStyle = 'rgba(16,18,30,0.96)'; g.fillRect(0, H - 90, W, 90);
      const hint = ui.moving ? 'Yön tuşları: Taşı · X: 2 / 4 Kişilik · A: Yerleştir · B: Vazgeç' : 'Yön tuşları: Masa Seç · A: Taşı' + (ui.areas.length > 1 ? ' · Y: Sonraki Alan' : '') + ' · X: Varsayılana Dön · B: Telefona Dön';
      T(g, hint, W / 2, H - 45, 24, CREAM);
      if (ui.moving && ui.bad) T(g, ui.bad, W / 2, 150, 26, '#ffffff', { stroke: '#b3261e', sw: 8 });
      if (this.toastMsg) {
        const t = this.toastMsg;
        g.save(); g.globalAlpha = Math.min(1, t.t * 4);
        T(g, t.text, W / 2, H - 140, 28, '#ffffff', { stroke: t.ok ? '#1d6b3f' : '#b3261e', sw: 8 });
        g.restore();
      }
    },
    designTabs(g) {
      const ui = this.ui;
      let x = W - 40;
      for (let i = ui.areas.length - 1; i >= 0; i--) {
        const id = ui.areas[i], on = id === ui.area;
        const n = id === 'kit' ? 'Mutfak' : G.AREAS[id].short;
        g.font = FX.font(20, 800, true);
        const w = g.measureText(n).width + 36;
        x -= w;
        FX.rr(g, x, 36, w, 44, 22); g.fillStyle = on ? '#ffc83d' : 'rgba(244,236,220,0.1)'; g.fill();
        T(g, n, x + w / 2, 59, 20, on ? INK : CREAM);
        x -= 12;
      }
    },
    // mutfak düzeni: imleç bir istasyonda durur, A ile alınır, aynı türden bir yere A ile bırakılınca yer değiştirir
    drawKitDesign(g) {
      const ui = this.ui, A0 = G.AREAS[0];
      const kw = A0.div * TS, kh = A0.h * TS;
      const v = this.fullView(0);
      v.y = 120; v.h = H - 120 - 90;
      v.w = Math.round(W * 0.64);
      v.z = Math.min(v.w / (kw + 80), v.h / (kh + 80));
      v.cx = kw / 2; v.cy = kh / 2 - 20;
      g.fillStyle = '#12141d'; g.fillRect(0, 0, W, H);
      this.drawView(g, v, false);
      g.save();
      g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
      this.viewTransform(g, v);
      // salon tarafını karart: düzenlenen yalnızca mutfak
      g.fillStyle = 'rgba(18,20,29,0.82)'; g.fillRect(kw + 4, -200, A0.w * TS, kh + 400);
      const gc = ui.grab && G.kitClass(ui.grab[0], ui.grab[1]);
      for (let y = 0; y < A0.h; y++) for (let x = 0; x < A0.div; x++) {
        if (!G.kitMovable(x, y)) continue;
        const ok = ui.grab && G.kitClass(x, y) === gc;
        g.lineWidth = 2; g.strokeStyle = ok ? 'rgba(47,191,113,0.7)' : 'rgba(255,255,255,0.22)';
        FX.rr(g, x * TS + 5, y * TS - 15, TS - 10, TS - 10, 8); g.stroke();
      }
      const box = (x, y, col, w) => { g.save(); g.lineWidth = w; g.strokeStyle = col; g.globalAlpha = 0.75 + 0.25 * Math.sin(this.gt * 6); FX.rr(g, x * TS + 3, y * TS - 17, TS - 6, TS - 6, 10); g.stroke(); g.restore(); };
      if (ui.grab) box(ui.grab[0], ui.grab[1], '#2fbf71', 6);
      box(ui.cur[0], ui.cur[1], '#ffc83d', 6);
      g.restore();
      // seçilen parçanın adı
      const nm = (x, y) => { const s = this.st[y * G.GW + x]; if (!s) return ''; return s.type === 'crate' ? this.nameOf(s.kind) + ' Kasası' : (K.ST_NAME[s.type] || 'Tezgah'); };
      const px = W * 0.66, pw = W - px - 50;
      card(g, px, 150, pw, 360, false);
      TL(g, 'Seçili', px + 28, 194, 18, MUTED);
      TL(g, fitText(g, nm(ui.cur[0], ui.cur[1]), pw - 56, 34, 900, false), px + 28, 240, 34, INK, { body: false });
      TL(g, G.kitClass(ui.cur[0], ui.cur[1]) === 'wall' ? 'Duvar dibinde' : 'Ortadaki tezgahlarda', px + 28, 280, 18, MUTED);
      if (ui.grab) {
        TL(g, 'Taşınan', px + 28, 340, 18, '#1d6b3f');
        TL(g, fitText(g, nm(ui.grab[0], ui.grab[1]), pw - 56, 28, 900, false), px + 28, 380, 28, INK, { body: false });
        TL(g, 'Yeşil çerçeveli bir yere bırak', px + 28, 418, 18, MUTED);
      } else {
        const lines = wrapLines(g, 'Ocakları, fritözü ve kasaları en çok kullandığın yere taşı. Duvar dibindekiler duvar dibinde, adalardakiler adalarda kalır.', pw - 56, 18, 800);
        lines.slice(0, 4).forEach((l, i) => TL(g, l, px + 28, 340 + i * 26, 18, MUTED));
      }
      g.fillStyle = 'rgba(16,18,30,0.96)'; g.fillRect(0, 0, W, 112);
      TL(g, 'Mutfak Düzeni', 40, 44, 34, CREAM, { body: false });
      TL(g, (this.kit.length ? this.kit.length + ' değişiklik' : 'İlk hâli') + ' · İstasyonların yerini değiştir', 42, 84, 20, 'rgba(244,236,220,0.6)');
      this.designTabs(g);
      g.fillStyle = 'rgba(16,18,30,0.96)'; g.fillRect(0, H - 90, W, 90);
      const hint = ui.grab ? 'Yön tuşları: Yer seç · A: Buraya koy · B: Vazgeç' : 'Yön tuşları: Parça seç · A: Al · Y: Sonraki Alan · X: İlk Hâline Döndür · B: Telefona Dön';
      T(g, hint, W / 2, H - 45, 24, CREAM);
      if (this.toastMsg) {
        const t = this.toastMsg;
        g.save(); g.globalAlpha = Math.min(1, t.t * 4);
        T(g, t.text, W / 2, H - 140, 28, '#ffffff', { stroke: t.ok ? '#1d6b3f' : '#b3261e', sw: 8 });
        g.restore();
      }
    },
  };
  Object.assign(K.Kitchen.prototype, Phone);
})();
