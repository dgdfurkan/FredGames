/* Mutfak Kaosu: dünya çizimi, üst bilgi çubuğu, sipariş fişleri, tarif paneli, tur, açılış sinematiği */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, C = FG.Char;
  const K = FG.K, D = K.D, G = K.G, Art = K.Art;
  const { INK, E, fl, st, MUTED, BH } = Art;
  const { drawItem, dishIcon, drawIng, prepIt, glass, plateBase, dirtyStack, stinkLines, cardBox, drawRobot, cleanSet, bagItem, drinkIcon } = Art;
  const { wrapLines, fitText, rrPath, panel, button, badge, stars, cloud, scissors, ribbonBand, bow, platBadge } = Art;
  const TS = D.TS, W = 1920, H = 1080, HUD = D.HUD_H;
  const { tc, tileOf, areaAt, GW } = G;
  const tr = tc;
  const { COOK_T, BURN_T, FRY_T, FRY_BURN, SOUP_T, BAKE_T, BAKE_BURN } = K.CONST;
  const CREAM = '#f4ecdc';
  const A = FG.Audio;
  const ST_NAME = {
    counter: 'Tezgah', board: 'Kesme Tahtası', stove: 'Ocak', fryer: 'Fritöz', oven: 'Taş Fırın', pot: 'Çorba Kazanı', sink: 'Lavabo', dishwasher: 'Bulaşık Makinesi',
    rack: 'Tabaklık', trash: 'Çöp', pass: 'Servis Tezgahı', return: 'Bulaşık Penceresi', glass: 'Bardaklar', ayran: 'Ayran Makinesi', lemon: 'Limonata Makinesi', tea: 'Çay Ocağı',
    fridge: 'İçecek Dolabı', pack: 'Paket Tezgahı', shelf: 'Paket Rafı', phone: 'Telefon', bar: 'Bar', backdoor: 'Teslimat Kapısı', bench: 'Bank', ashtray: 'Kül Tablası', radio: 'Radyo',
  };
  K.ST_NAME = ST_NAME;
  const CHEF_HATS = { chef: 1, chefShort: 1, bandana: 1 };

  // süs ağaçları ve saksılar
  const treeSprite = () => Art.sprite('tree', 150, 190, (g) => {
    const cx = 75, by = 176;
    E(g, cx, by, 46, 12); fl(g, 'rgba(20,40,10,0.3)');
    FX.rr(g, cx - 9, by - 70, 18, 70, 6); fl(g, '#7a4a2c'); st(g, 3);
    for (const [dx, dy, r, c] of [[-34, -96, 40, '#3f8a44'], [32, -98, 42, '#3f8a44'], [0, -128, 48, '#4f9a4a'], [-16, -84, 36, '#52a450'], [20, -82, 34, '#52a450']]) { E(g, cx + dx, by + dy, r, r * 0.9); fl(g, c); st(g, 3); }
    g.fillStyle = 'rgba(255,255,255,0.16)';
    for (const [dx, dy] of [[-18, -140], [22, -112], [-40, -104]]) { E(g, cx + dx, by + dy, 10, 7); g.fill(); }
  });
  const flowerSprite = () => Art.sprite('flowers', 70, 70, (g) => {
    for (let i = 0; i < 7; i++) {
      const x = 12 + (i * 37) % 48, y = 24 + (i * 23) % 34;
      g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, y + 18); st(g, 2, '#3f8a44');
      for (let k = 0; k < 5; k++) { E(g, x + Math.cos(k * 1.26) * 4.5, y + Math.sin(k * 1.26) * 4.5, 3.4, 3.4); fl(g, ['#ff8ac4', '#ffd84a', '#ffffff', '#e86a5a'][i % 4]); }
      E(g, x, y, 2.4, 2.4); fl(g, '#e0a314');
    }
  });
  const planterSprite = () => Art.sprite('planter', 80, 110, (g) => {
    FX.rr(g, 10, 60, 60, 42, 6); fl(g, '#8a5a32'); st(g, 3);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(14, 66, 52, 6);
    for (const [dx, dy, r] of [[-14, 50, 18], [14, 48, 20], [0, 34, 22]]) { E(g, 40 + dx, dy, r, r); fl(g, '#4f9a4a'); st(g, 2.5); }
    for (let i = 0; i < 4; i++) { E(g, 26 + i * 10, 40 + (i % 2) * 10, 3, 3); fl(g, '#ff8ac4'); }
  });

  const UI = {
    // ---------- yardımcılar ----------
    bar(g, x, y, f, col) {
      FX.rr(g, x - 30, y, 60, 12, 6); g.fillStyle = INK; g.fill();
      FX.rr(g, x - 27, y + 3, Math.max(0.5, 54 * U.clamp(f, 0, 1)), 6, 3); g.fillStyle = col; g.fill();
    },
    warn(g, x, y, k) {
      g.save();
      g.globalAlpha = Math.sin(this.gt * (10 + k * 14)) > 0 ? 1 : 0.55;
      FG.Art.warning(g, x, y, 30);
      g.restore();
    },
    pill(g, x, y, text, col, fg, size) {
      size = size || 18;
      g.font = FX.font(size, 800, true);
      const w = g.measureText(text).width + size;
      FX.rr(g, x - w / 2, y - size * 0.72, w, size * 1.44, size * 0.72); g.fillStyle = col || INK; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      FX.text(g, text, x, y + 1, size, fg || (col ? INK : CREAM), { body: true, weight: 800, shadow: false });
      return w;
    },
    bubble(g, x, y, w, h, fill, tail) {
      const r = 12;
      const tx = U.clamp(tail == null ? x : tail, x - w / 2 + 20, x + w / 2 - 20);
      g.beginPath();
      g.moveTo(x - w / 2 + r, y - h);
      g.arcTo(x + w / 2, y - h, x + w / 2, y, r);
      g.arcTo(x + w / 2, y, x - w / 2, y, r);
      g.lineTo(tx + 8, y); g.lineTo(tx, y + 12); g.lineTo(tx - 8, y);
      g.arcTo(x - w / 2, y, x - w / 2, y - h, r);
      g.arcTo(x - w / 2, y - h, x + w / 2, y - h, r);
      g.closePath();
      g.fillStyle = fill || '#fbf8f2'; g.fill();
      g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    },
    moodColor(p) { return p > 0.55 ? '#2fbf71' : p > 0.28 ? '#ffc83d' : '#ff5b4a'; },
    // görünüm kenarında taşmasın: w genişliğindeki balonun x'e göre yerel kayması
    edgeShift(v, x, w) {
      if (!v) return 0;
      const s = v.uiS, half = (w / 2 + 10) * s;
      const L = v.cx - v.w / 2 / v.z + half, R = v.cx + (v.attached ? v.w / 2 + 700 : v.w / 2) / v.z - half;
      if (L > R) return 0;
      return (U.clamp(x, L, R) - x) / s;
    },
    // bu görünüm bu dünya konumunu çiziyor mu: mutfak ve salon ayrı bölmedeyken ikisi aynı katı paylaşır
    vIn(v, x) {
      const a = G.AREAS[v.area];
      const x0 = v.ox0 != null ? v.ox0 : a.gx * TS - TS, x1 = v.ox1 != null ? v.ox1 : (a.gx + a.w) * TS + TS;
      return x >= x0 && x < x1;
    },
    // dünya üstündeki yazılar uzak görünümde büyür
    wui(g, v, x, y, fn) {
      const s = v ? v.uiS : 1;
      g.save(); g.translate(x, y); if (s !== 1) g.scale(s, s); fn(g); g.restore();
    },
    clockText(h) {
      const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 5) * 5;
      return String(hh % 24).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    },
    shortName(id) { return D.RID[id] ? D.RID[id].s : D.DRINKS[id] ? D.DRINKS[id].n : ''; },
    areaRows(aid) {
      if (!this._rows || this._rowsOf !== this.statics) { this._rows = {}; this._rowsOf = this.statics; }
      let R = this._rows[aid];
      if (R) return R;
      const a = G.AREAS[aid];
      R = this._rows[aid] = [];
      for (let y = 0; y < a.h; y++) R.push([]);
      for (const s of this.statics) if (s.area === aid && s.y < a.h) R[s.y].push(s);
      return R;
    },
    posterMap() {
      const key = (this.cos.posters || []).join(',') + '|' + [1, 2, 3].map((i) => (this.areaOpen(i) ? 1 : 0)).join('');
      if (this._pmKey === key) return this._pm;
      const m = new Map();
      let i = 0;
      const P = this.cos.posters || [];
      for (const ar of G.AREAS) {
        if (!this.areaOpen(ar.id)) continue;
        for (const [x, y] of ar.posters || []) { if (i < P.length) m.set(y * GW + ar.gx + x, P[i]); i++; }
      }
      this._pmKey = key; this._pm = m;
      return m;
    },
    tableStyle() { return D.TABLES.find((t) => t.id === this.cos.table) || D.TABLES[0]; },
    wallStyle() { return D.WALLS.find((t) => t.id === this.cos.wall) || D.WALLS[0]; },

    // ---------- istasyonlar ----------
    drawStatic(g, s) {
      const x0 = s.x * TS, y0 = s.y * TS;
      if (s.type === 'wall') {
        if (s.kind === 'g' || s.kind === 'r') { g.drawImage(Art.fenceSprite(s.kind, s.mask), x0 - 2, y0 - 28); return; }
        g.drawImage(Art.wallSprite(s.kind, s.mask, s.kind === '#' ? null : this.wallStyle()), x0 - 2, y0 - BH.wall - 2);
        const pid = this.posterMap().get(s.y * GW + s.x);
        if (pid) {
          const spr = Art.posterSprite(pid);
          if (s.mask & 8) g.drawImage(spr, x0 + 7, y0 - BH.wall + 12, 50, 36);
          else g.drawImage(spr, x0 + 7, y0 + TS - BH.wall + 1, 50, 30);
        }
        return;
      }
      if (s.type === 'stairs') {
        g.drawImage(Art.stairsSprite('up'), x0 - 2, y0 - BH.stairs - 2);
        if (!this.portalAt.has((s.y + 1) * GW + s.x) && !this.portalAt.has(s.y * GW + s.x + 1)) this.lockMark(g, x0 + TS / 2, y0 - 10);
        return;
      }
      if (s.type === 'ydoor') {
        // mutfağın sol duvarındaki avlu kapısı
        g.drawImage(Art.ydoorSprite(), x0 - 2, y0 - BH.ydoor - 2);
        return;
      }
      if (s.type === 'gdoor') {
        g.drawImage(Art.gdoorSprite(), x0 - 2, y0 - BH.gdoor - 2);
        const open = this.portals.some((p) => (p.ta[0] === s.x && p.ta[1] === s.y) || (p.tb[0] === s.x && p.tb[1] === s.y));
        if (!open) this.lockMark(g, x0 + TS / 2, y0 + 4);
        return;
      }
      const bh = BH[s.type] || 20;
      g.drawImage(Art.stationSprite(s.type, s.type === 'crate' ? s.kind : null, s.type === 'crate' ? !s.closed : undefined), x0 - 3, y0 - bh - 3);
      this.drawStation(g, s, x0, y0, bh);
    },
    lockMark(g, x, y) {
      FX.rr(g, x - 16, y - 16, 32, 32, 9); g.fillStyle = 'rgba(27,30,46,0.85)'; g.fill();
      FG.Icons.draw(g, 'lock', x, y, 20, '#ffc83d', 2.4);
    },
    drawStation(g, s, x0, y0, bh) {
      const cx = x0 + TS / 2, cy = y0 + TS / 2 - bh;
      const menu = this.menu;
      const t = s.type;
      if (t === 'rack') {
        for (let i = 0; i < Math.min(s.clean, 6); i++) { E(g, cx, cy + 14 - i * 6, 26, 17); fl(g, '#fbf8f2'); st(g, 2.2); }
        if (s.clean > 6) badge(g, cx + 22, cy - 24, '×' + s.clean, INK, CREAM);
        else if (!s.clean) badge(g, cx, cy, '0', '#ff5b4a', INK);
      } else if (t === 'sink' || t === 'return') {
        if (s.dirty) { dirtyStack(g, cx, cy + 4, 40, s.dirty); badge(g, cx + 24, cy - 22, String(s.dirty), s.dirty > 6 ? '#ff8a3d' : INK, s.dirty > 6 ? INK : CREAM); }
        if (t === 'sink' && this.botWash === s) drawRobot(g, 'dish', x0 + 8, y0 + 30, 34, this.gt, { work: true });
      } else if (t === 'dishwasher') {
        if (s.run > 0) {
          g.save(); g.globalAlpha = 0.5 + 0.3 * Math.sin(this.gt * 8);
          E(g, cx, cy + 4, 16, 16); fl(g, '#7fd0ff'); g.restore();
        }
        if (s.load) badge(g, cx + 22, cy - 22, s.load + '/' + D.dwCap(this.lv('dishwasher')), s.run > 0 ? '#3d7bff' : '#ffc83d', INK);
      } else if (t === 'pot') {
        const bub = s.n >= 2 && !s.ready ? Math.sin(this.gt * 10) * 1.5 : 0;
        FX.rr(g, cx - 24, cy - 18, 48, 34, 10); fl(g, '#9aa3b8'); st(g, 3);
        const soupCol = s.kind === 'soup_m' ? '#e0a33a' : '#e0552f';
        E(g, cx, cy - 18, 24, 9); fl(g, s.n ? (s.ready ? soupCol : U.mix(soupCol, '#ffffff', 0.25)) : '#5b6274'); st(g, 2.5);
        if (s.n && !s.ready) for (let i = 0; i < s.n; i++) { E(g, cx - 8 + i * 14, cy - 18 + bub, 5, 3); fl(g, '#ffd2c4'); }
        FX.rr(g, cx - 32, cy - 10, 10, 6, 3); fl(g, '#6e778c'); st(g, 2);
        FX.rr(g, cx + 22, cy - 10, 10, 6, 3); fl(g, '#6e778c'); st(g, 2);
      } else if (t === 'crate') {
        if (!s.closed) {
          const n = this.inv[s.kind] | 0, pend = this.pendingOf(s.kind);
          badge(g, x0 + TS - 20, y0 + TS - 16, String(n), n === 0 ? '#ff5b4a' : n <= 2 ? '#ffc83d' : INK, n <= 2 ? INK : CREAM);
          if (pend) badge(g, x0 + 22, y0 + TS - 16, '+' + pend, '#2fbf71', INK);
        }
      } else if (t === 'cabinet') {
        badge(g, x0 + TS - 18, y0 + TS - 16, String(s.sets.length), s.sets.length ? INK : '#ff5b4a');
      } else if (t === 'shelf') {
        s.bags.forEach((b, i) => bagItem(g, cx - 14 + (i % 3) * 14, cy + 2 - Math.floor(i / 3) * 16, 34, { col: b.col, no: b.no, sealed: true }));
      } else if (t === 'pack') {
        if (s.bag) {
          bagItem(g, cx, cy, 44, { col: s.bag.ord.col, no: s.bag.ord.no, sealed: s.bag.sealed });
          badge(g, cx, cy - 34, '#' + s.bag.ord.no, s.bag.ord.col, s.bag.ord.ink);
        } else if (s.item) drawItem(g, s.item, cx, cy, 46, menu);
      } else if (t === 'tea') {
        if (s.cup) Art.teaGlass(g, cx + 12, cy - 2, 30, s.cup.fill);
      } else if (t === 'phone') {
        if (this.ring) {
          const k = Math.sin(this.gt * 40) * 2;
          g.save(); g.translate(cx + k, cy - 10);
          for (let i = 1; i <= 2; i++) { g.beginPath(); g.arc(0, 0, 18 + i * 10 + ((this.gt * 30) % 10), -2.2, -0.9); st(g, 3, 'rgba(255,200,61,' + (0.9 - i * 0.3) + ')'); }
          g.restore();
          badge(g, cx, cy - 46, Math.ceil(this.ring.t) + ' sn', '#ff5b4a', INK);
        }
      } else if (t === 'pc') {
        if (Object.keys(this.deliveries).length || this.walkers.length) { g.save(); g.globalAlpha = 0.6 + 0.4 * Math.sin(this.gt * 5); E(g, x0 + 16, y0 - bh + 14, 5, 5); fl(g, '#2fbf71'); g.restore(); }
      } else if (t === 'oven') {
        if (s.item) {
          const it = s.item;
          g.save();
          if (it.state === 'raw') { g.globalAlpha = 0.85; }
          drawItem(g, it, cx, cy - 2, 44, menu);
          g.restore();
          if (it.state !== 'burnt') { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25 + 0.15 * Math.sin(this.gt * 7); E(g, cx, cy + 10, 22, 8); fl(g, '#ff8a3d'); g.restore(); }
        }
      } else if (s.item) {
        const yy = t === 'ayran' || t === 'lemon' ? cy + 6 : cy;
        drawItem(g, s.item, cx, yy, t === 'stove' ? 40 : 46, menu);
        if (t === 'board' && this.lv('chopbot') && s.item.type === 'ing' && s.item.state === 'raw' && D.ING[s.item.kind].chop) drawRobot(g, 'dish', x0 + 12, y0 + 28, 28, this.gt * 2, { work: true });
      }
    },
    progressBars(g, v) {
      const a = G.AREAS[v.area], x0a = a.gx, x1a = a.gx + a.w;
      for (const s of this.stations) {
        if (s.x < x0a || s.x >= x1a || !this.vIn(v, s.x * TS + TS / 2)) continue;
        const bh = BH[s.type] || 20;
        const cx = s.x * TS + TS / 2, top = s.y === 0 ? s.y * TS + TS - 2 : s.y * TS - bh - 14;
        const it = s.item;
        this.wui(g, v, cx, top, (g2) => {
          if (s.type === 'board' && it && it.prog > 0 && it.state === 'raw') this.bar(g2, 0, 0, it.prog, '#2fbf71');
          else if (s.type === 'stove' && it && it.type === 'ing' && D.ING[it.kind].cook) {
            if (it.state === 'raw') this.bar(g2, 0, 0, it.cook / COOK_T, '#ffc83d');
            else if (it.state === 'cooked' && it.cook > BURN_T * 0.62) this.warn(g2, 0, -6, (it.cook - BURN_T * 0.62) / (BURN_T * 0.38));
          } else if (s.type === 'fryer' && it && it.kind === 'potato' && it.state !== 'raw') {
            if (it.state === 'chopped') this.bar(g2, 0, 0, it.cook / FRY_T, '#ffc83d');
            else if (it.state === 'cooked' && it.cook > FRY_BURN * 0.66) this.warn(g2, 0, -6, (it.cook - FRY_BURN * 0.66) / (FRY_BURN * 0.34));
          } else if (s.type === 'oven' && it && it.type === 'ing' && D.ING[it.kind].base) {
            if (it.state === 'raw') this.bar(g2, 0, -14, it.cook / BAKE_T, '#ffc83d');
            else if (it.state === 'baked' && it.cook > BAKE_BURN * 0.62) this.warn(g2, 0, -20, (it.cook - BAKE_BURN * 0.62) / (BAKE_BURN * 0.38));
          } else if (s.type === 'pot' && s.n > 0) {
            if (s.portions > 0) this.pill(g2, 0, -14, s.portions + ' kase', '#2fbf71');
            else if (s.n < 2) this.pill(g2, 0, -14, s.n + '/2');
            else this.bar(g2, 0, -20, s.cook / SOUP_T, '#ffc83d');
          } else if (s.type === 'sink' && s.prog > 0) this.bar(g2, 0, 0, s.prog, '#3d7bff');
          else if ((s.type === 'ayran' || s.type === 'lemon') && it && it.fill < 1) this.bar(g2, 0, -6, it.fill, '#3d7bff');
          else if (s.type === 'tea' && s.cup && s.cup.fill < 1) this.bar(g2, 0, -6, s.cup.fill, '#c8312b');
          else if (s.type === 'dishwasher' && s.run > 0) this.bar(g2, 0, 0, 1 - s.run / D.dwTime(this.lv('dishwasher')), '#3d7bff');
          else if (s.type === 'pack' && s.bag && !s.bag.sealed) this.pill(g2, 0, -40, s.bag.ord.packed.length + '/' + s.bag.ord.foods.length, '#ffc83d');
        });
      }
    },

    // ---------- masa ve sandalye ----------
    drawTable(g, tb) {
      const S = this.tableStyle();
      const x0 = tb.tiles[0][0] * TS, y0 = tb.y * TS, w = tb.tiles.length * TS;
      const bh = BH.table;
      g.fillStyle = 'rgba(30,15,5,0.25)';
      E(g, x0 + w / 2, y0 + TS - 6, w * 0.42, 10); g.fill();
      Art.block(g, x0 + 6, y0 + 4, w - 12, TS - 10, bh, S.top, S.side, 3);
      g.save();
      g.beginPath(); g.rect(x0 + 7.5, y0 + 5.5 - bh, w - 15, TS - 13); g.clip();
      if (S.cloth) {
        g.fillStyle = S.cloth;
        for (let i = 0; i < w; i += 16) g.fillRect(x0 + 6 + i, y0 - bh, 8, TS);
        for (let j = 0; j < TS; j += 16) g.fillRect(x0, y0 + 4 - bh + j, w, 8);
      } else if (S.grain) {
        g.strokeStyle = 'rgba(80,45,20,0.3)'; g.lineWidth = 1.5;
        for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(x0 + 8, y0 - bh + 6 + j * 12); g.bezierCurveTo(x0 + w * 0.3, y0 - bh + 2 + j * 12, x0 + w * 0.6, y0 - bh + 10 + j * 12, x0 + w - 8, y0 - bh + 6 + j * 12); g.stroke(); }
      } else if (S.vein) {
        g.strokeStyle = 'rgba(120,115,105,0.35)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x0 + 10, y0 - bh + 10); g.quadraticCurveTo(x0 + w * 0.5, y0 - bh + 40, x0 + w - 6, y0 - bh + 22); g.stroke();
      } else if (S.rim) {
        g.strokeStyle = S.rim; g.lineWidth = 4; g.strokeRect(x0 + 10, y0 - bh + 8, w - 20, TS - 21);
      }
      if (tb.stain || (tb.qual === 'dry' && !tb.group)) {
        const rnd = (i) => { const q = Math.sin(tb.id * 12.9898 + i * 78.233) * 43758.5453; return q - Math.floor(q); };
        const ty0 = y0 - bh + 12, th = TS - 34;
        if (tb.stain) {
          for (let i = 0; i < 4; i++) { E(g, x0 + 18 + rnd(i) * (w - 36), ty0 + rnd(i + 9) * th, 9 + rnd(i + 3) * 9, 6 + rnd(i + 5) * 5, rnd(i + 7) * 3); fl(g, 'rgba(140,85,40,0.5)'); }
          for (let i = 0; i < 7; i++) { E(g, x0 + 14 + rnd(i + 20) * (w - 28), ty0 + rnd(i + 30) * th, 2.5, 2); fl(g, '#b07a45'); }
          if (tb.sprayed) for (let i = 0; i < 9; i++) {
            const dx = x0 + 14 + rnd(i + 40) * (w - 28), dy = ty0 + rnd(i + 50) * th;
            E(g, dx, dy, 3.5, 3); fl(g, 'rgba(170,220,255,0.9)'); E(g, dx - 1, dy - 1, 1.2, 1); fl(g, '#ffffff');
          }
        } else {
          g.lineWidth = 3; g.strokeStyle = 'rgba(150,110,60,0.3)';
          for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x0 + 26 + rnd(i + 60) * (w - 52), ty0 + 16 + rnd(i + 70) * (th - 16), 14, 3.6, 5.8); g.stroke(); }
        }
      }
      g.restore();
      const ty = y0 + TS / 2 - bh;
      for (const sv of tb.served) {
        const ch = tb.chairs[sv.seat];
        if (!ch) continue;
        const px = tb.seats === 2 ? (ch.x < tb.x ? x0 + 24 : x0 + w - 24) : tc(ch.x);
        const py = tb.seats === 2 ? ty + 6 : ch.face === 'down' ? ty - 6 : ty + 14;
        if (sv.food) {
          plateBase(g, px, py, 34);
          const m = sv.member;
          if (!m.done) {
            const k = 1 - U.clamp(m.eatT / 6.5, 0, 1);
            g.save(); g.globalAlpha = 0.45 + 0.55 * k;
            dishIcon(g, sv.food, px, py - 3, 30 * (0.6 + 0.4 * k));
            g.restore();
          }
        } else if (sv.drink) {
          const gx = tb.seats === 2 ? px + (ch.x < tb.x ? 18 : -18) : px + 18;
          drinkIcon(g, sv.drink, gx, py - 8, 26, sv.member.done ? 0.3 : 1);
        }
      }
      if (tb.dirty && !tb.group) dirtyStack(g, x0 + w / 2 - 12, ty + 6, 32, tb.dirty);
      if (tb.coins) for (let i = 0; i < Math.min(5, 2 + Math.floor(tb.coins / 400)); i++) FG.Art.coin(g, x0 + w / 2 + 14 + (i % 3) * 8, ty + 8 - Math.floor(i / 3) * 8, 20);
      FX.rr(g, x0 + w / 2 - 15, y0 + TS - 18, 30, 20, 7); g.fillStyle = INK; g.fill();
      FX.text(g, String(tb.n), x0 + w / 2, y0 + TS - 8, 16, '#ffc83d', { shadow: false });
      if (!tb.group && tb.qual === 'smelly') stinkLines(g, x0 + w / 2, ty - 18, 1.3, this.gt, 0.9);
      else if (tb.group && tb.group.stink > 0) stinkLines(g, x0 + w / 2, ty - 18, 1.3, this.gt, Math.min(1, tb.group.stink));
    },
    drawChair(g, c) {
      const S = this.tableStyle();
      const cx = tc(c.x), cy = tr(c.y);
      g.fillStyle = 'rgba(30,15,5,0.2)';
      E(g, cx, cy + 20, 20, 7); g.fill();
      FX.rr(g, cx - 18, cy - 6, 36, 26, 6); fl(g, S.chair); st(g, 2.5);
      if (c.face === 'right') { FX.rr(g, cx - 24, cy - 30, 10, 46, 4); fl(g, S.back); st(g, 2.5); }
      else if (c.face === 'left') { FX.rr(g, cx + 14, cy - 30, 10, 46, 4); fl(g, S.back); st(g, 2.5); }
      else if (c.face === 'down') { FX.rr(g, cx - 18, cy - 30, 36, 12, 4); fl(g, S.back); st(g, 2.5); }
    },

    // ---------- karakterler ----------
    custPos(gr, m) {
      if (m.state === 'seated' && gr.table) {
        const ch = gr.table.chairs[m.seat];
        return [tc(ch.x) + (ch.face === 'right' ? 4 : ch.face === 'left' ? -4 : 0), tr(ch.y) + (ch.face === 'up' ? 14 : ch.face === 'down' ? 4 : 8), ch];
      }
      return [m.x, m.y, null];
    },
    drawCust(g, gr, m) {
      const [x, y, ch] = this.custPos(gr, m);
      const angry = gr.state === 'angry' || (gr.pat < 0.3 && gr.state !== 'leave');
      const eating = m.gotFood && !m.done && gr.state === 'wait';
      const expr = angry ? 'angry' : eating || gr.state === 'leave' ? 'happy' : gr.pat < 0.55 ? 'focus' : 'idle';
      const o = C.opts(m.anim, { expr, seed: m.seed });
      if (ch) { o.dir = ch.face; o.moving = 0; o.squash = 0.94; o.turn = 0; }
      if (gr.state === 'order' && ch) o.wave = true;
      if (eating) o.squash = 0.93 + Math.abs(Math.sin(this.gt * 8 + m.seed)) * 0.04;
      if (m.tp > 0) o.alpha = 1 - m.tp / 0.35;
      C.draw(g, x, y, 64, m.look, o);
      if (gr.critic && m === gr.members[0]) { FG.Art.star(g, x + 22, y - 74, 18); }
    },
    outfitOf(o, chef) {
      const of = this.outfits[o.p.slot] || D.defaultOutfit(0);
      const waiter = !chef && o.role !== 'chef';
      let hat = of.hat;
      if (waiter && CHEF_HATS[hat]) hat = 'none';
      return { hat, hatCol: of.hatCol, fitCol: { apron: of.apron, pattern: of.pattern, vest: of.vest, tie: of.tie } };
    },
    drawPlayer(g, o) {
      const it = o.hold;
      const menu = this.menu;
      const of = this.outfitOf(o);
      const opts = C.opts(o.anim, {
        outfit: o.role === 'chef' ? 'chef' : 'waiter',
        hat: of.hat, hatCol: of.hatCol, fitCol: of.fitCol,
        carry: !!it,
        expr: o.working ? 'focus' : o.changeT > 0 || o.smoke ? 'happy' : o.energy < 0.3 ? 'idle' : undefined,
        hold: it ? (gg, u) => drawItem(gg, it, 0, 8 * u, 46 * u, menu) : null,
        seed: o.p.slot * 1.7,
      });
      if (o.smoke) opts.cig = this.cigLift(o.smoke.t);
      if (o.working) opts.squash = 1 + Math.sin(this.gt * 26) * 0.03;
      if (o.changeT > 0) opts.turn = 1 - o.changeT / 0.5;
      if (o.tp > 0) opts.alpha = 1 - o.tp / 0.35;
      C.draw(g, o.x, o.y, 74, o.p.look, opts);
    },
    drawWorker(g, w) {
      const h = w.hold, menu = this.menu;
      const chef = w.job === 'bulasikci';
      const moving = !!(w.path && w.path.length);
      const o = C.opts(w.anim, {
        outfit: chef ? 'chef' : 'waiter', hat: chef ? 'bandana' : 'none', hatCol: '#3d7bff',
        fitCol: { apron: chef ? '#dfe7ef' : '#fbf8f1', vest: w.job === 'komi' ? '#5b6274' : '#2b2f3f', tie: '#c8312b' },
        carry: !!h, hold: h ? (gg, u) => drawItem(gg, h, 0, 8 * u, 44 * u, menu) : null,
        phone: w.slack > 0, seed: w.rec.id * 1.3, expr: w.slack > 0 || w.brk ? 'happy' : moving ? undefined : 'idle',
      });
      if (w.brk && w.brk.smoking) o.cig = this.cigLift(w.brk.t);
      if (w.wiping) o.squash = 1 + Math.sin(this.gt * 22) * 0.03;
      if (w.tp > 0) o.alpha = 1 - w.tp / 0.35;
      if (w.fade) o.alpha = 1 - w.fade;
      C.draw(g, w.x, w.y, 70, w.rec.look, o);
      if (w.wiping) cleanSet(g, w.x + 22, w.y - 30, 30, (w.cloth || 0) / 4);
    },
    drawBot(g, b) {
      const h = b.hold, menu = this.menu;
      const moving = !!(b.path && b.path.length);
      drawRobot(g, b.job === 'waiter' ? 'waiter' : 'clean', b.x, b.y + 8, 70, this.gt + b.t, { moving, work: !!b.wiping, happy: !moving, hold: h ? (gg) => drawItem(gg, h, 0, -96, 42, menu) : null });
    },
    drawCourier(g, c) {
      const p = c.ord.plat ? D.PLAT[c.ord.plat] : c.own ? D.COURIER_LOOK : null;
      const carry = c.state === 'out';
      const o = C.opts(c.anim, {
        outfit: p ? 'courier' : undefined, hat: p ? 'helmet' : undefined, hatCol: p ? p.col : undefined,
        fitCol: p ? { jacket: p.col, ink: p.ink } : undefined,
        carry, hold: carry ? (gg, u) => bagItem(gg, 0, 6 * u, 40 * u, { col: c.ord.col, no: c.ord.no, sealed: true }) : null,
        seed: c.seed, expr: c.state === 'wait' && c.t > c.pat * 0.6 ? 'angry' : 'idle',
      });
      C.draw(g, c.x, c.y, 70, c.look, o);
    },
    drawWalker(g, w) {
      const carry = w.state === 'in' || (w.state === 'unload' && w.queue && w.queue.length > 0);
      const o = C.opts(w.anim, { carry, hold: carry ? (gg, u) => cardBox(gg, 0, 8 * u, 50 * u) : null, seed: w.seed, expr: 'happy', outfit: 'courier', hat: 'cap', hatCol: w.sup.col, fitCol: { jacket: w.sup.col, ink: '#ffffff' } });
      C.draw(g, w.x, w.y, 74, Object.assign({ hat: 'none' }, w.sup.look), o);
    },

    // girişin yanındaki levha: açık, son sipariş ya da kapalı
    drawOpenSign(g, a, h) {
      const svc = this.phase === 'service' || this.phase === 'intro' || this.phase === 'film';
      const txt = svc && h < this.lastSeat ? 'AÇIK' : svc ? 'SON SİPARİŞ' : 'KAPALI';
      const col = txt === 'AÇIK' ? '#2fbf71' : txt === 'KAPALI' ? '#ff5b4a' : '#ffc83d';
      const x = (a.gx + 22.5) * TS, y = (a.h - 1) * TS - 30;
      g.save();
      FX.rr(g, x - 58, y, 116, 46, 10); g.fillStyle = '#1b1e2e'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#3a3f4d'; g.stroke();
      FX.text(g, txt, x, y + 17, txt.length > 6 ? 15 : 20, col, { weight: 900, shadow: false });
      FX.text(g, this.clockText(this.openH) + ' – ' + this.clockText(this.closeH), x, y + 36, 12, '#c9ced8', { body: true, weight: 800, shadow: false });
      g.restore();
    },
    // sigara eli: dört saniyede bir ağza gider, bir saniye kalır
    cigLift(t) {
      const c = (t + 0.6) % 2.4;
      return c < 0.4 ? c / 0.4 : c < 1.2 ? 1 : c < 1.6 ? 1 - (c - 1.2) / 0.4 : 0;
    },
    // ---------- bir alanı çiz ----------
    drawView(g, v, live) {
      const a = G.AREAS[v.area];
      const h = this.hourNow();
      g.save();
      g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
      g.fillStyle = a.outdoor ? U.mix(this.skyColor(h), '#1b1e2e', 0.45) : '#20242f';
      g.fillRect(v.x, v.y, v.w, v.h);
      this.viewTransform(g, v);
      const X0 = a.gx * TS, X1 = (a.gx + a.w) * TS;
      if (a.id === 0) {
        // kaldırım ve yol
        g.fillStyle = '#b9b3a7'; g.fillRect(X0 - 400, a.h * TS, a.w * TS + 800, 70);
        g.strokeStyle = 'rgba(27,30,46,0.18)'; g.lineWidth = 2;
        for (let x = X0 - 400; x < X1 + 400; x += 64) { g.beginPath(); g.moveTo(x, a.h * TS); g.lineTo(x, a.h * TS + 70); g.stroke(); }
        g.fillStyle = '#4a4f5c'; g.fillRect(X0 - 400, a.h * TS + 70, a.w * TS + 800, 400);
      } else if (a.yard) {
        // avlunun çevresi: arkada binanın tuğla duvarı, yanlarda çim
        g.fillStyle = '#577f45'; g.fillRect(X0 - 800, -500, a.w * TS + 1600, a.h * TS + 1000);
        g.fillStyle = '#6a4a3e'; g.fillRect(X0 - 800, -500, a.w * TS + 1600, 500 + TS * 0.5);
        g.strokeStyle = 'rgba(30,20,15,0.22)'; g.lineWidth = 2;
        for (let yy = -500, r = 0; yy < 0; yy += 22, r++) {
          g.beginPath(); g.moveTo(X0 - 800, yy); g.lineTo(X1 + 800, yy); g.stroke();
          for (let xx = X0 - 800 + (r % 2) * 24; xx < X1 + 800; xx += 48) { g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 22); g.stroke(); }
        }
      } else if (a.terrace) {
        // terastan şehir
        g.fillStyle = U.mix(this.skyColor(h), '#1b1e2e', 0.2); g.fillRect(X0 - 400, -400, a.w * TS + 800, 400);
      }
      g.drawImage(this.floorCanvas(a.id), X0, 0);
      const L = this._L || (this._L = []);
      L.length = 0;
      for (let y = 0; y < a.h; y++) L.push({ y: (y + 1) * TS - 1, k: 0, row: y });
      for (const tb of this.tables) {
        if (tb.area !== a.id) continue;
        L.push({ y: (tb.y + 1) * TS - 2, k: 1, tb });
        for (const c of tb.chairs) L.push({ y: (c.y + 1) * TS - (c.face === 'up' ? 44 : 8), k: 2, c });
      }
      for (const [key, kind] of this.deco) {
        const x = key % GW, y = (key / GW) | 0;
        if (x >= a.gx && x < a.gx + a.w) L.push({ y: (y + 1) * TS - 6, k: 5, x, y, kind });
      }
      const inA = (x) => this.vIn(v, x);
      if (live) {
        for (const gr of this.groups) for (const m of gr.members) {
          if (m.state === 'gone') continue;
          const [xx, yy, ch] = this.custPos(gr, m);
          if (!inA(xx)) continue;
          L.push({ y: ch ? (ch.face === 'up' ? yy + 30 : ch.face === 'down' ? yy - 30 : yy) : yy, k: 3, gr, m });
        }
        for (const o of this.players) if (inA(o.x)) L.push({ y: o.y, k: 4, o });
        for (const b of this.bots) if (inA(b.x)) L.push({ y: b.y, k: 6, b });
        for (const w of this.workers) if (inA(w.x)) L.push({ y: w.y, k: 7, w });
        for (const c of this.couriers) if (inA(c.x)) L.push({ y: c.y, k: 8, c });
        for (const w of this.walkers) if (inA(w.x)) L.push({ y: w.y, k: 9, w });
      }
      L.sort((p, q) => p.y - q.y || p.k - q.k);
      const rows = this.areaRows(a.id);
      for (const e of L) {
        if (e.k === 0) { for (const s of rows[e.row]) this.drawStatic(g, s); }
        else if (e.k === 1) this.drawTable(g, e.tb);
        else if (e.k === 2) this.drawChair(g, e.c);
        else if (e.k === 3) this.drawCust(g, e.gr, e.m);
        else if (e.k === 4) this.drawPlayer(g, e.o);
        else if (e.k === 5) {
          const px = e.x * TS, py = e.y * TS;
          if (e.kind === 'plant') g.drawImage(Art.plantSprite(), px, py - 64);
          else if (e.kind === 'tree') g.drawImage(treeSprite(), px + TS / 2 - 75, py + TS - 186);
          else if (e.kind === 'flowers') g.drawImage(flowerSprite(), px - 3, py - 6);
          else g.drawImage(planterSprite(), px - 8, py - 46);
        }
        else if (e.k === 6) this.drawBot(g, e.b);
        else if (e.k === 7) this.drawWorker(g, e.w);
        else if (e.k === 8) this.drawCourier(g, e.c);
        else this.drawWalker(g, e.w);
      }
      if (a.id === 0) this.drawOpenSign(g, a, h);
      if (a.yard) {
        // başların üstünden geçen ampul zincirleri: çitten mutfak duvarına
        const B = this.yardBulbs(a);
        g.strokeStyle = INK; g.lineWidth = 2;
        for (let r = 0; r < B.length; r += 4) {
          g.beginPath(); g.moveTo(X0 + 4, B[r][1] - 14);
          for (let i = 0; i < 4; i++) g.lineTo(B[r + i][0], B[r + i][1] - 6);
          g.lineTo(X1, B[r][1] - 14); g.stroke();
        }
        for (const [xx, yy] of B) { g.beginPath(); g.ellipse(xx, yy, 5, 6.5, 0, 0, 6.283); g.fillStyle = '#ffe7a8'; g.fill(); g.lineWidth = 1.5; g.stroke(); }
      }
      this.drawLight(g, v);
      if (live) {
        FX.draw(g);
        // avlu şeridi dar: onun yazıları tüm görünümler çizildikten sonra kırpılmadan basılır
        if (!v.attached) this.worldUI(g, v);
      }
      g.restore();
      // salon geri açılırken yeni görünen kısım karartmadan aydınlanır
      const rv = live && v.key === 'G' && this.gReveal;
      if (rv) {
        const age = this.gt - rv.t;
        if (age >= 0 && age < 0.45) { g.save(); g.globalAlpha = 1 - age / 0.45; g.fillStyle = '#0d0f17'; g.fillRect(rv.x, v.y, v.x + v.w - rv.x, v.h); g.restore(); }
      }
      // alan etiketi ve çerçeve (mutfak bölmesinin çerçevesi avlu şeridini de içine alır)
      if (v.frame) {
        const [fx, fy, fw, fh] = v.fr || [v.x, v.y, v.w, v.h];
        const lb = v.label || a.n;
        g.save();
        g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(fx + 2, fy + 2, fw - 4, fh - 4);
        g.restore();
        this.pill(g, fx + 20 + FX.textWidth(g, lb, 20, 800, true) / 2 + 10, fy + 28, lb, '#ffc83d', INK, 20);
      }
      // kapıdan yeni geçilen alan kısa bir karartmadan açılır ve adı ortada yazar
      if (live && v.born != null) {
        const age = this.gt - v.born;
        if (age >= 0 && age < 0.45) {
          g.save(); g.globalAlpha = 1 - age / 0.45; g.fillStyle = '#0d0f17'; g.fillRect(v.x, v.y, v.w, v.h); g.restore();
        }
      }
      const bn = this.areaBanner && this.areaBanner[a.id];
      if (live && bn && bn.t > 0 && !v.attached && !(v.key === 'G' && this.paneN > 1)) {
        const al = Math.min(1, bn.t / 0.4, (1.9 - bn.t) / 0.25);
        const s = Math.min(1, v.w / 900);
        g.save();
        g.globalAlpha = U.clamp(al, 0, 1);
        g.translate(v.x + v.w / 2, v.y + v.h * 0.2);
        g.scale(s, s);
        const tw = Math.max(FX.textWidth(g, bn.n, 44, 900, false), bn.sub ? FX.textWidth(g, bn.sub, 20, 800, true) : 0) + 80;
        FX.rr(g, -tw / 2, -46, tw, bn.sub ? 100 : 76, 18); g.fillStyle = 'rgba(27,30,46,0.82)'; g.fill();
        FX.text(g, bn.n, 0, -8, 44, '#fbf8f1', { weight: 900, shadow: false });
        if (bn.sub) FX.text(g, bn.sub, 0, 34, 20, '#ffc83d', { body: true, weight: 800, shadow: false });
        g.restore();
      }
    },
    // dünya üstü arayüz: masa balonları, isimler, hedef çerçeveleri
    worldUI(g, v) {
      if (this.phase === 'film') return;
      const inA = (x) => this.vIn(v, x);
      this.drawTargets(g, v);
      this.progressBars(g, v);
      for (const gr of this.groups) {
        if (gr.state === 'leave' || gr.state === 'angry' || gr.state === 'seating') continue;
        const px = gr.table && (gr.state === 'menu' || gr.state === 'order' || gr.state === 'wait') ? gr.table.cx : gr.members[0].x;
        if (inA(px)) this.drawGroupUI(g, gr, v);
      }
      this.drawSays(g, v, inA);
      for (const w of this.workers) {
        if (!inA(w.x)) continue;
        this.wui(g, v, w.x, w.y - 98, (g2) => {
          const tag = w.rec.name.split(' ')[0];
          this.pill(g2, 0, 0, tag, w.slack > 0 ? '#ff8a3d' : '#9aa3b8', INK, 15);
          if (w.sayT > 0 && w.say) {
            g2.font = FX.font(18, 800, true);
            const bw = g2.measureText(w.say).width + 26;
            g2.save(); g2.globalAlpha = Math.min(1, w.sayT * 3);
            this.bubble(g2, 0, -18, bw, 38, w.slack > 0 ? '#fff1d6' : null);
            FX.text(g2, w.say, 0, -37, 18, INK, { body: true, weight: 800, shadow: false });
            g2.restore();
          } else if (w.slack > 0) {
            this.bubble(g2, 0, -18, 64, 40, '#fff1d6');
            FG.Icons.draw(g2, 'phone', -12, -38, 22, INK, 2.4);
            FG.Icons.draw(g2, 'heart', 12, -38, 18, '#e0302a', 2);
          }
        });
      }
      for (const c of this.couriers) {
        if (!inA(c.x)) continue;
        const p = c.ord.plat ? D.PLAT[c.ord.plat] : null;
        this.wui(g, v, c.x, c.y - 100, (g2) => {
          this.pill(g2, 0, 0, (p ? p.n : c.own ? 'Kuryemiz' : 'Gel-Al') + ' #' + c.ord.no, p ? p.col : c.own ? D.COURIER_LOOK.col : CREAM, p ? p.ink : c.own ? '#ffffff' : INK, 15);
          if (c.state === 'wait') {
            const f = 1 - c.t / c.pat;
            FX.rr(g2, -34, 16, 68, 9, 4.5); g2.fillStyle = INK; g2.fill();
            FX.rr(g2, -32, 18, Math.max(0.5, 64 * U.clamp(f, 0, 1)), 5, 2.5); g2.fillStyle = this.moodColor(f); g2.fill();
          }
        });
      }
      for (const w of this.walkers) {
        if (!inA(w.x)) continue;
        this.wui(g, v, w.x, w.y - (w.state === 'in' ? 124 : 100), (g2) => this.pill(g2, 0, 0, w.sup.n, w.sup.col, '#ffffff', 15));
      }
      const vTop = v.cy - v.h / 2 / v.z + 22 * v.uiS;
      for (const o of this.players) {
        if (!inA(o.x)) continue;
        const top = Math.max(vTop + (o.sayT > 0 && o.say ? 62 * v.uiS : 0), o.y - (o.hold ? 120 : 98));
        const showE = o.smoke || o.energy < 0.6;
        const bub = (o.sayT > 0 && o.say) || (o.role === 'chef' && o.hold && (o.hold.type === 'plate' || (o.hold.type === 'ing' && D.ING[o.hold.kind].base)));
        o._uiV = v; o._uiTop = top - (bub ? 66 : 14) * v.uiS; o._uiBot = top + (showE ? 24 : 14) * v.uiS;
        this.wui(g, v, o.x, top, (g2) => {
          g2.font = FX.font(17, 800, true);
          const nw = g2.measureText(o.p.name).width + 18;
          o._uiW = Math.max(nw, showE ? 64 : 0);
          // görünümün kenarındaki oyuncunun adı kesilmesin: etiket içeri kayar
          const nx = this.edgeShift(v, o.x, o._uiW);
          FX.rr(g2, nx - nw / 2, -12, nw, 24, 12); g2.fillStyle = o.p.color; g2.fill(); g2.lineWidth = 2.5; g2.strokeStyle = INK; g2.stroke();
          FX.text(g2, o.p.name, nx, 0, 17, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
          if (showE) {
            // enerji: azalınca yavaşlarsın, avluda mola verince dolar
            const e = U.clamp(o.energy, 0, 1), low = e < 0.3;
            FX.rr(g2, nx - 30, 14, 60, 9, 4.5); g2.fillStyle = INK; g2.fill();
            FX.rr(g2, nx - 28, 16, Math.max(0.5, 56 * e), 5, 2.5); g2.fillStyle = low ? (Math.sin(this.gt * 8) > 0 ? '#ff5b4a' : '#ff8a3d') : e < 0.6 ? '#ffc83d' : '#2fbf71'; g2.fill();
          }
          if (o.sayT > 0 && o.say) {
            g2.font = FX.font(20, 800, true);
            const bw = g2.measureText(o.say).width + 30;
            const sx = this.edgeShift(v, o.x, bw);
            g2.save(); g2.globalAlpha = Math.min(1, o.sayT * 4);
            this.bubble(g2, sx, -18, bw, 42, null, 0);
            FX.text(g2, o.say, sx, -39, 20, INK, { body: true, weight: 800, shadow: false });
            g2.restore();
          } else if (o.role === 'chef' && o.hold && (o.hold.type === 'plate' || (o.hold.type === 'ing' && D.ING[o.hold.kind].base))) {
            const miss = this.plateMissing(o.hold);
            if (miss && miss.length) {
              const bw = 40 + miss.length * 40;
              this.bubble(g2, 0, -18, bw, 46);
              FX.text(g2, '+', -bw / 2 + 20, -42, 26, INK, { shadow: false });
              miss.forEach((k2, i) => drawIng(g2, prepIt(k2), -bw / 2 + 50 + i * 40, -40, 32));
            }
          }
        });
        if (o.lead) this.wui(g, v, o.x, o.y + 26, (g2) => {
          const t = 'Boş masaya götür · Y: Sıraya gönder';
          const sx = this.edgeShift(v, o.x, FX.textWidth(g2, t, 18, 800, true));
          FX.text(g2, t, sx, 0, 18, '#ffc83d', { body: true, weight: 800, stroke: INK, sw: 4, shadow: false });
        });
      }
      this.drawTargetLabels(g, v);
      for (const o of this.players) o._uiTop = null;
    },
    // tabakta ya da hamurda eksik olan malzemeler
    plateMissing(pl) {
      const menu = this.menu;
      if (pl.type === 'ing') {
        let best = null;
        for (const r of menu) {
          if (r.base !== pl.kind || !pl.top.every((k) => r.top.includes(k))) continue;
          const miss = r.top.filter((k) => !pl.top.includes(k));
          if (!best || miss.length < best.length) best = miss;
        }
        return best;
      }
      if (!pl.items.length) return null;
      if (pl.items.length === 1 && D.ING[pl.items[0].kind].base) return null;
      const have = {};
      for (const it of pl.items) have[it.kind] = (have[it.kind] || 0) + 1;
      let best = null;
      for (const r of menu) {
        if (!r.parts) continue;
        const need = {};
        for (const k of r.parts) need[k] = (need[k] || 0) + 1;
        let ok = true;
        for (const k in have) if ((need[k] || 0) < have[k]) { ok = false; break; }
        if (!ok) continue;
        const miss = [];
        for (const k in need) for (let i = have[k] || 0; i < need[k]; i++) miss.push(k);
        if (!miss.length) return null;
        if (!best || miss.length < best.length) best = miss;
      }
      return best;
    },
    drawTargets(g, v) {
      for (const o of this.players) {
        const tg = o.target;
        if (!tg || areaAt(tileOf(o.x)) !== v.area || !this.vIn(v, o.x)) continue;
        let x0, y0, w = TS, h = TS, bh;
        if (tg.kind === 'staff') {
          this.wui(g, v, tg.w.x, tg.w.y - 150, (g2) => this.pill(g2, 0, 0, 'A: Telefonu bıraktır', '#ffc83d', INK, 17));
          continue;
        }
        if (tg.kind === 'table') {
          if (o.role !== 'waiter') continue;
          const tb = tg.t;
          x0 = tb.tiles[0][0] * TS + 6; y0 = tb.y * TS + 4; w = tb.tiles.length * TS - 12; h = TS - 10; bh = BH.table;
        } else {
          x0 = tg.x * TS; y0 = tg.y * TS; bh = BH[tg.s.type] || 20;
        }
        g.save();
        g.strokeStyle = o.p.color;
        g.lineWidth = 4;
        g.globalAlpha = 0.7 + 0.3 * Math.sin(this.gt * 6);
        FX.rr(g, x0 + 3, y0 - bh + 3, w - 6, h - 6, 8);
        g.stroke();
        g.restore();
        if (o.pc) continue;
        const label = this.targetLabel(o, tg);
        if (!label) continue;
        // yazı isimlerin üstüne binmesin diye isimler çizildikten sonra çizilir
        const ly = tg.kind === 'st' && tg.y === 0 ? y0 + TS + 16 : y0 - bh - 18;
        (this._lbl || (this._lbl = [])).push({ o, x: x0 + w / 2, y: ly, label });
      }
    },
    drawTargetLabels(g, v) {
      const L = this._lbl;
      if (!L || !L.length) return;
      const s = v.uiS;
      for (const it of L) {
        const { o, label } = it;
        g.font = FX.font(17, 800, true);
        const lw = g.measureText(label).width + 24;
        let ly = it.y;
        // bir oyuncunun isim ya da konuşma balonuyla çakışıyorsa onun üstüne çıkar
        for (let pass = 0; pass < 2; pass++) {
          for (const p of this.players) {
            if (p._uiTop == null || p._uiV !== v) continue;
            const nw = (p._uiW || 80) * s;
            if (Math.abs(it.x - p.x) > (lw * s + nw) / 2 + 4) continue;
            if (ly + 14 * s > p._uiTop && ly - 14 * s < p._uiBot) ly = p._uiTop - 18 * s;
          }
        }
        const x0 = it.x;
        this.wui(g, v, x0, ly, (g2) => {
          const sx = this.edgeShift(v, x0, lw);
          FX.rr(g2, sx - lw / 2, -14, lw, 28, 14); g2.fillStyle = 'rgba(27,30,46,0.92)'; g2.fill();
          g2.lineWidth = 2.5; g2.strokeStyle = o.p.color; g2.stroke();
          FX.text(g2, label, sx, 1, 17, CREAM, { body: true, weight: 800, shadow: false });
        });
      }
      L.length = 0;
    },
    targetLabel(o, tg) {
      const h = o.hold;
      if (tg.kind === 'table') {
        const tb = tg.t, gr = tb.group, a = 'Masa ' + tb.n + ' · ' + tb.seats + ' kişilik';
        if (o.lead) return 'Masa ' + tb.n + (gr || tb.dirty || tb.coins ? ' · Dolu' : tb.seats < o.lead.members.length ? ' · Küçük' : ' · A: Oturt');
        if (h && h.type === 'clean') return 'Masa ' + tb.n + (gr ? '' : tb.dirty || tb.coins ? ' · Önce topla' : !tb.stain ? ' · Temiz' : tb.sprayed ? ' · B basılı: Sil' : ' · A: Sprey sık');
        if (tb.coins) return 'Masa ' + tb.n + ' · A: Hesabı al';
        if (!gr && tb.dirty) return 'Masa ' + tb.n + ' · A: Tabakları topla';
        if (!gr && tb.stain) return 'Masa ' + tb.n + ' · Temizlik seti lazım';
        if (gr && gr.state === 'order') return 'Masa ' + tb.n + ' · A: Siparişi al';
        return a;
      }
      const s = tg.s;
      if (s.type === 'crate') return s.closed ? this.nameOf(s.kind) + ' · Menüde yok' : this.nameOf(s.kind) + ' · ' + (this.inv[s.kind] | 0) + ' kaldı';
      if (s.type === 'pc') return 'Sipariş Bilgisayarı · A: Aç';
      if (s.type === 'radio') return K.Radio.label() + ' · A: İstasyon değiştir';
      if (s.type === 'bench' || s.type === 'ashtray') return o.smoke ? 'Mola · Yön tuşu: Kalk' : h ? ST_NAME[s.type] + ' · Önce elini boşalt' : o.energy > 0.92 ? ST_NAME[s.type] + ' · Daha yorgun değilsin' : ST_NAME[s.type] + ' · A: Mola ver';
      if (s.type === 'cabinet') return h && h.type === 'clean' ? (h.dirt > 0 ? 'B basılı: Bezi durula · A: Bırak' : 'A: Seti bırak') : 'Temizlik Dolabı · A: Set al';
      if (s.type === 'sink' && s.dirty > 0) return 'Lavabo · B basılı: Yıka';
      if (s.type === 'dishwasher') return 'Bulaşık Makinesi · ' + (s.run > 0 ? 'Çalışıyor' : s.load ? s.load + ' tabak, A: Çalıştır' : 'Kirli tabak yükle');
      if (s.type === 'board' && s.item && s.item.type === 'ing' && s.item.state === 'raw' && D.ING[s.item.kind].chop) return 'Kesme Tahtası · B basılı: Doğra';
      if (s.type === 'wardrobe') return 'Kıyafet Dolabı · A: ' + (o.role === 'chef' ? 'Garson ol' : 'Aşçı ol');
      if (s.type === 'fridge') { const k = this.neededBottle(o.x); return 'İçecek Dolabı' + (k ? ' · A: ' + D.DRINKS[k].n : ''); }
      if (s.type === 'phone') return this.ring ? 'Telefon · A: Aç' : 'Telefon';
      if (s.type === 'shelf') return 'Paket Rafı · ' + s.bags.length + '/' + this.shelfCap();
      if (s.type === 'pack') return s.bag ? 'Paket #' + s.bag.ord.no + (s.bag.sealed ? ' · A: Al, rafa koy' : ' · ' + s.bag.ord.packed.length + '/' + s.bag.ord.foods.length) : 'Paket Tezgahı';
      if (s.type === 'oven' && s.item) return s.item.state === 'raw' ? 'Taş Fırın · Pişiyor' : s.item.state === 'baked' ? 'Taş Fırın · A: Al' : 'Taş Fırın · Yandı';
      if (s.type === 'pot') return 'Çorba Kazanı' + (s.portions > 0 ? ' · ' + s.portions + ' kase hazır' : s.n ? ' · ' + s.n + '/2' : '');
      return ST_NAME[s.type] || '';
    },
    drawGroupUI(g, gr, v) {
      const m0 = gr.members[0];
      let x = m0.x, y = m0.y - 100;
      const atTable = gr.table && (gr.state === 'menu' || gr.state === 'order' || gr.state === 'wait');
      if (atTable) { x = gr.table.cx; y = gr.table.cy - 70; }
      if (gr.state === 'follow') y = m0.y - 84;
      this.wui(g, v, x, y, (g2) => {
        if (gr.state === 'queue' || gr.state === 'arrive' || gr.state === 'back') {
          this.bubble(g2, 0, 0, 74, 44);
          C.drawPortrait(g2, m0.look, -16, -22, 14, { bg: false });
          FX.text(g2, '×' + gr.members.length, 16, -21, 22, INK, { shadow: false });
        } else if (gr.state === 'menu') {
          this.bubble(g2, 0, 0, 56, 44);
          FG.Art.book(g2, 0, -22, 30);
        } else if (gr.state === 'order') {
          const k = 1 + Math.sin(this.gt * 8) * 0.06;
          g2.save(); g2.scale(k, k);
          this.bubble(g2, 0, 0, 124, 50, '#ffc83d');
          FX.text(g2, 'Sipariş', 0, -25, 26, INK, { body: true, weight: 800, shadow: false });
          g2.restore();
        } else if (gr.state === 'wait') {
          const need = [];
          gr.members.forEach((m) => { if (!m.gotFood) need.push(m.food); if (m.drink && !m.gotDrink) need.push(m.drink); });
          if (!need.length) return;
          const w = need.length * 52 + 16;
          this.bubble(g2, 0, 0, w, 62);
          need.forEach((id, i) => dishIcon(g2, id, -w / 2 + 34 + i * 52, -31, 46));
        }
        if (gr.state !== 'menu') {
          const bw = 66, by = 18;
          FX.rr(g2, -bw / 2, by, bw, 10, 5); g2.fillStyle = INK; g2.fill();
          FX.rr(g2, -bw / 2 + 2, by + 2, Math.max(0.5, (bw - 4) * U.clamp(gr.pat, 0, 1)), 6, 3); g2.fillStyle = this.moodColor(gr.pat); g2.fill();
        }
      });
    },
    drawSays(g, v, inA) {
      for (const gr of this.groups) {
        if (!gr.say) continue;
        const m0 = gr.members[0];
        const onT = gr.table && gr.state !== 'follow' && gr.state !== 'leave' && gr.state !== 'angry';
        const x = onT ? gr.table.cx : m0.x, y = onT ? gr.table.cy - 138 : m0.y - 140;
        if (!inA(x)) continue;
        this.wui(g, v, x, y, (g2) => {
          g2.font = FX.font(21, 800, true);
          const w = g2.measureText(gr.say.text).width + 32;
          g2.save();
          g2.globalAlpha = Math.min(1, gr.say.t * 3);
          this.bubble(g2, 0, 0, w, 44, gr.say.bad ? '#ffe3de' : null);
          FX.text(g2, gr.say.text, 0, -22, 21, gr.say.bad ? '#a3241b' : INK, { body: true, weight: 800, shadow: false });
          g2.restore();
        });
      }
    },

    // ---------- ana çizim ----------
    draw(g) {
      if (this.phase === 'film' && this.film) { this.drawFilm(g); return; }
      if (this.phase === 'opening' && !this.over) { this.drawOpening(g); return; }
      if (this.phase === 'roles' && this.rolePick && !this.over) {
        this.drawView(g, this.fullView(0), true);
        g.fillStyle = 'rgba(12,14,26,0.72)';
        g.fillRect(0, 0, W, H);
        this.drawRoles(g);
        return;
      }
      const pre = this.phase === 'title' || this.phase === 'naming';
      if (this.phase === 'summary' && this.ui && this.ui.app === 'design' && !this.over) { this.drawDesign(g); return; }
      if (pre || this.phase === 'summary') {
        const v = this.fullView(0);
        this.drawView(g, v, this.phase === 'summary');
        g.fillStyle = 'rgba(12,14,26,0.74)';
        g.fillRect(0, 0, W, H);
        if (this.phase === 'title') this.drawTitle(g);
        else if (this.phase === 'naming') this.drawNaming(g);
        else if (!this.over) this.drawPhone(g);
        if (this.over) this.drawOver(g);
        return;
      }
      if (!this.views) this.computeViews();
      g.fillStyle = '#0c0e18'; g.fillRect(0, 0, W, H);
      for (const v of this.views) this.drawView(g, v, true);
      for (const v of this.views) if (v.attached) { g.save(); this.viewTransform(g, v); this.worldUI(g, v); g.restore(); }
      this.drawHUD(g);
      if (this.newTicket && (this.phase === 'service' || this.phase === 'closing')) this.drawNewOrder(g);
      this._panX = {};
      for (const o of this.players) if (o.pc) this.drawPC(g, o);
      for (const o of this.players) if (o.book > 0.01 && !o.pc) this.drawBook(g, o);
      if (this.flash) this.drawFlash(g);
      if (this.phase === 'tour') this.drawTour(g);
      if (this.phase === 'intro' && !this.over) this.drawIntro(g);
      if (this.over) this.drawOver(g);
    },
    fullView(aid) {
      const a = G.AREAS[aid];
      const top = HUD + 4, hh = H - top;
      const z = Math.min(W / (a.w * TS), hh / (a.h * TS + 44));
      return { x: 0, y: top, w: W, h: hh, area: aid, cx: (a.gx + a.w / 2) * TS, cy: (a.h * TS - 44) / 2 + 22 - 22, z, uiS: 1 };
    },
    viewOf(o) {
      const aid = areaAt(tileOf(o.x)), vs = this.views || [];
      return vs.find((v) => v.area === aid && this.vIn(v, o.x)) || vs.find((v) => v.key === 'G') || this.fullView(0);
    },
    drawOver(g) {
      const title = this.story && !this.closed ? 'Dükkan Kaydedildi' : this.closed ? 'Lokanta Kapandı' : 'Son Servis Bitti';
      FX.banner(g, title, this.result.headline, this.closed ? '#ff5b4a' : '#2fbf71', (this.endMax - this.endT) * 1.5);
    },
    drawIntro(g) {
      const t = this.phaseT;
      const a = t < 0.3 ? t / 0.3 : t > 2.7 ? Math.max(0, (3.2 - t) / 0.5) : 1;
      const k = U.ease.outCubic(Math.min(1, t * 2.5));
      g.save();
      g.globalAlpha = a;
      const y0 = 380, hh = 300;
      g.fillStyle = 'rgba(16,18,30,0.94)';
      g.fillRect(0, y0, W * k, hh);
      g.fillStyle = '#ffc83d'; g.fillRect(0, y0 - 8, W * k, 8); g.fillRect(W * (1 - k), y0 + hh, W * k, 8);
      const day = this.story ? this.day + '. Gün · ' + this.weekday(this.day) : this.day + '. Gün / ' + this.days;
      FX.text(g, day, W / 2, y0 + 84, 80, CREAM, { shadowColor: '#000' });
      const sub = this.introSub || '';
      const lines = wrapLines(g, sub, 1400, 30, 700);
      lines.slice(0, 2).forEach((l, i) => FX.text(g, l, W / 2, y0 + 160 + i * 40, 30, 'rgba(244,236,220,0.8)', { body: true, weight: 700, shadow: false }));
      if (this.goal) FX.text(g, 'Günün hedefi: ' + this.goal.n + ' müşteri doyur · Ödül ' + this.fmt(this.goal.bonus), W / 2, y0 + 256, 24, '#ffc83d', { body: true, weight: 800, shadow: false });
      if (this.story && this.chapter().from === this.day) FX.text(g, 'Yeni Bölüm: ' + this.chapter().n, W / 2, y0 - 40, 30, '#ffc83d', { body: true, weight: 800, stroke: INK, sw: 5, shadow: false });
      g.restore();
    },
    drawFlash(g) {
      const f = this.flash;
      g.save();
      g.globalAlpha = Math.min(1, f.t * 3);
      g.font = FX.font(30, 800, true);
      const w = Math.max(g.measureText(f.text).width, f.sub ? FX.textWidth(g, f.sub, 20, 700, true) : 0) + 70;
      const y = H - 120;
      FX.rr(g, W / 2 - w / 2, y - 40, w, f.sub ? 86 : 64, 22); g.fillStyle = 'rgba(16,18,30,0.94)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffc83d'; g.stroke();
      FX.text(g, f.text, W / 2, y - 8, 30, '#ffc83d', { body: true, weight: 800, shadow: false });
      if (f.sub) FX.text(g, f.sub, W / 2, y + 26, 20, 'rgba(244,236,220,0.75)', { body: true, weight: 700, shadow: false });
      g.restore();
    },

    // ---------- üst bilgi çubuğu ----------
    ticketItems(t) {
      const L = [];
      const add = (id, got) => {
        let e = L.find((q) => q.id === id);
        if (!e) { e = { id, n: 0, got: 0 }; L.push(e); }
        e.n++; if (got) e.got++;
      };
      if (t.kind === 'online') {
        const left = t.ord.packed.slice();
        for (const id of t.ord.foods) { const i = left.indexOf(id); add(id, i >= 0); if (i >= 0) left.splice(i, 1); }
        for (const id of t.ord.drinks) add(id, t.ord.state !== 'cook');
      } else {
        for (const m of t.group.members) { add(m.food, m.gotFood); if (m.drink) add(m.drink, m.gotDrink); }
      }
      return L;
    },
    drawHUD(g) {
      const HB = HUD;
      g.fillStyle = 'rgba(16,18,30,0.97)';
      g.fillRect(0, 0, W, HB);
      g.fillStyle = 'rgba(244,236,220,0.08)';
      g.fillRect(0, HB - 2, W, 2);
      const rx = 1380;
      const limit = rx - 26;
      if (!this.tickets.length) {
        FX.text(g, 'Sipariş fişleri burada belirir', 30, 42, 26, 'rgba(244,236,220,0.45)', { align: 'left', body: true, weight: 700, shadow: false });
        FX.text(g, 'Tarifler için Y tuşunu basılı tut ya da L1/R1', 30, 78, 20, 'rgba(244,236,220,0.3)', { align: 'left', body: true, weight: 700, shadow: false });
      }
      let x = 12;
      // fişlerin rafta nerede durduğu: yeni sipariş etiketi altına asılır
      this._tkPos = new Map();
      this._tkMore = null;
      for (let i = 0; i < this.tickets.length; i++) {
        const t = this.tickets[i], L = this.ticketItems(t);
        const w = Math.max(180, L.length * 92 + 22);
        const more = i < this.tickets.length - 1;
        if (x + w > limit - (more ? 74 : 0)) {
          FX.rr(g, x, 26, 64, 60, 14); g.fillStyle = CREAM; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
          FX.text(g, '+' + (this.tickets.length - i), x + 32, 57, 26, INK, { shadow: false });
          this._tkMore = [x, 64];
          break;
        }
        this.drawTicket(g, t, L, x, 6, w, 100);
        this._tkPos.set(t, [x, w]);
        x += w + 10;
      }
      g.fillStyle = 'rgba(244,236,220,0.1)';
      g.fillRect(rx - 14, 12, 2, HB - 24);
      const top = this.story ? fitText(g, this.name, 300, 20, 800, true) : 'Gün ' + this.day + ' / ' + this.days;
      FX.text(g, top, rx, 26, 20, 'rgba(244,236,220,0.75)', { align: 'left', body: true, weight: 800, shadow: false });
      FX.text(g, (this.story ? this.day + '. Gün · ' : '') + this.weekday(this.day), rx, 52, 18, 'rgba(244,236,220,0.5)', { align: 'left', body: true, weight: 700, shadow: false });
      // saat
      const h = this.hourNow();
      const night = h >= 19.5;
      if (night) FG.Art.moon(g, rx + 22, 86, 30); else FG.Art.sun(g, rx + 22, 86, 30);
      const late = this.phase === 'closing' || h >= this.lastSeat;
      FX.text(g, this.clockText(h), rx + 48, 87, 36, late && Math.sin(this.gt * 6) > 0 ? '#ff8a3d' : CREAM, { align: 'left', shadow: false });
      // gün çizelgesi
      const bx = rx + 170, bw = 150, f = U.clamp((h - this.openH) / (this.closeH - this.openH), 0, 1);
      FX.rr(g, bx, 80, bw, 12, 6); g.fillStyle = 'rgba(244,236,220,0.15)'; g.fill();
      FX.rr(g, bx, 80, Math.max(6, bw * f), 12, 6); g.fillStyle = night ? '#7d8fd8' : '#ffc83d'; g.fill();
      for (const pk of [13.1, 19.6]) { const px = bx + bw * ((pk - this.openH) / (this.closeH - this.openH)); g.fillStyle = 'rgba(255,138,61,0.9)'; g.fillRect(px - 1, 76, 2, 20); }
      FX.text(g, this.phase === 'closing' ? 'Kapanış' : h >= this.lastSeat ? 'Son siparişler' : this.clockText(this.openH) + ' – ' + this.clockText(this.closeH), bx, 62, 15, 'rgba(244,236,220,0.5)', { align: 'left', body: true, weight: 700, shadow: false });
      // kasa ve yıldız
      FG.Art.coin(g, rx + 352, 30, 30);
      FX.text(g, this.fmt(this.money), rx + 374, 31, 28, '#ffc83d', { align: 'left', shadow: false });
      stars(g, rx + 358, 66, 20, this.rep, 23);
      const ds = this.dayStats;
      if (ds) {
        const gl = this.goal;
        const txt = gl ? 'Hedef ' + Math.min(ds.served, gl.n) + ' / ' + gl.n : 'Bugün ' + ds.served + ' müşteri';
        FX.text(g, txt, rx + 346, 96, 17, gl && ds.served >= gl.n ? '#7dffb0' : 'rgba(244,236,220,0.6)', { align: 'left', body: true, weight: 800, shadow: false });
      }
    },
    drawTicket(g, t, L, x, y, w, h) {
      const online = t.kind === 'online';
      const ord = online ? t.ord : null;
      const gr = online ? null : t.group;
      let pat = gr ? gr.pat : 1;
      if (ord && ord.courier && ord.courier.state === 'wait') pat = 1 - ord.courier.t / ord.courier.pat;
      const fresh = this.newTicket && this.newTicket.tk === t ? Math.max(0, 1 - this.newTicket.t * 2) : 0;
      g.save();
      g.translate(x, y);
      if (fresh) { g.translate(w / 2, h / 2); g.scale(1 + fresh * 0.08, 1 + fresh * 0.08); g.translate(-w / 2, -h / 2); }
      FX.rr(g, 0, 0, w, h, 10); g.fillStyle = '#fbf8f2'; g.fill();
      g.save();
      FX.rr(g, 0, 0, w, h, 10); g.clip();
      const hc = online ? ord.col : this.moodColor(pat);
      g.fillStyle = hc; g.fillRect(0, 0, w, 28);
      if (!online || (ord.courier && ord.courier.state === 'wait')) { g.fillStyle = 'rgba(27,30,46,0.25)'; g.fillRect(w * U.clamp(pat, 0, 1), 0, w, 28); }
      g.restore();
      g.beginPath(); g.moveTo(0, 28); g.lineTo(w, 28); st(g, 2.5);
      FX.rr(g, 0, 0, w, h, 10); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      let head = online ? (ord.plat ? D.PLAT[ord.plat].n : ord.home ? 'Eve Teslim' : 'Gel-Al') + ' #' + ord.no : 'Masa ' + t.table.n;
      const ink = online ? ord.ink : INK;
      let right = online ? (ord.state === 'packed' ? 'Paketli' : ord.state === 'shelf' ? 'Rafta' : ord.courier ? 'Kurye' : '') : gr.members.length + ' kişi';
      let rw = right ? FX.textWidth(g, right, 15, 800, true) + 16 : 0;
      const fits = () => FX.textWidth(g, head, 18, 800, true) <= w - 20 - rw;
      if (online && !fits()) head = (ord.plat ? D.PLAT[ord.plat].short : ord.home ? 'Eve' : 'Gel-Al') + ' #' + ord.no;
      // dar fişte numara görünsün diye sağdaki durum yazısı düşer (renk ve kurye zaten durumu gösterir)
      if (online && !fits()) { right = ''; rw = 0; }
      FX.text(g, fitText(g, head, w - 20 - rw, 18, 800, true), 10, 15, 18, ink, { align: 'left', body: true, weight: 800, shadow: false });
      if (right) FX.text(g, right, w - 10, 15, 15, online ? ink : 'rgba(27,30,46,0.75)', { align: 'right', body: true, weight: 800, shadow: false });
      L.forEach((e, i) => {
        const ix = 11 + 46 + i * 92, iy = 58;
        const done = e.got >= e.n;
        g.save();
        if (done) g.globalAlpha = 0.28;
        dishIcon(g, e.id, ix, iy, 48);
        const nm = this.shortName(e.id);
        const fs = FX.textWidth(g, nm, 15, 800, true) <= 88 ? 15 : FX.textWidth(g, nm, 13, 800, true) <= 88 ? 13 : 12;
        FX.text(g, fitText(g, nm, 88, fs, 800, true), ix, 90, fs, INK, { body: true, weight: 800, shadow: false });
        g.restore();
        if (done) FG.Icons.draw(g, 'check', ix, iy, 28, '#2fbf71', 4);
        else if (e.n > 1) badge(g, ix + 26, iy - 14, e.got ? e.got + '/' + e.n : '×' + e.n, '#ffc83d', INK);
      });
      g.restore();
    },
    // yeni sipariş: ekranın ortasını kapatmadan, raftaki fişin altına küçük bir etiket asılır
    drawNewOrder(g) {
      const nt = this.newTicket, t = nt.t, tk = nt.tk;
      if (t > 2.6) return;
      const pos = (this._tkPos && this._tkPos.get(tk)) || this._tkMore;
      if (!pos) return;
      const [tx, tw] = pos;
      const a = t < 0.15 ? t / 0.15 : t > 2.1 ? Math.max(0, (2.6 - t) / 0.5) : 1;
      const online = tk.kind === 'online';
      const col = online ? tk.ord.col : '#ffc83d', ink = online ? tk.ord.ink : INK;
      const text = online ? (tk.ord.plat ? D.PLAT[tk.ord.plat].short + ' #' + tk.ord.no : (tk.ord.home ? 'Eve Teslim #' : 'Gel-Al #') + tk.ord.no) : 'Yeni · Masa ' + tk.table.n;
      g.save();
      g.globalAlpha = a;
      // fişin çevresinde nabız gibi atan çerçeve
      const pulse = 0.5 + 0.5 * Math.sin(t * 11);
      FX.rr(g, tx - 5, 1, tw + 10, 110, 14); g.lineWidth = 4 + pulse * 2; g.strokeStyle = col; g.stroke();
      // etiket: fişin hemen altında, oyun alanının üst kenarında
      const drop = (1 - U.ease.outBack(Math.min(1, t / 0.3))) * -16;
      const fw = Math.max(tw, FX.textWidth(g, text, 18, 800, true) + 34);
      const fx = U.clamp(tx + tw / 2 - fw / 2, 8, W - fw - 8), fy = HUD + 4 + drop;
      g.beginPath(); g.moveTo(tx + tw / 2 - 10, fy + 1); g.lineTo(tx + tw / 2, fy - 9); g.lineTo(tx + tw / 2 + 10, fy + 1); g.closePath();
      g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      FX.rr(g, fx, fy, fw, 34, 12); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      FX.text(g, text, fx + fw / 2, fy + 18, 18, ink, { body: true, weight: 800, shadow: false });
      g.restore();
    },

    // ---------- tarif paneli: sol alt köşe, oyuncunun kendi ekranında ----------
    bookRecipes() {
      const out = [], seen = new Set();
      const menu = this.menu;
      for (const t of this.tickets) for (const e of this.ticketItems(t)) {
        const r = D.RID[e.id];
        if (r && e.got < e.n && !seen.has(r.id)) { seen.add(r.id); out.push(r); }
      }
      const n = out.length;
      for (const r of menu) if (!seen.has(r.id)) out.push(r);
      return { list: out, active: n };
    },
    // defter açılınca ilk sekme ilk bekleyen siparişin tarifidir
    bookOpen(o) {
      const L = this.bookRecipes().list;
      o.bookId = L.length ? L[0].id : null;
      A.play('page', { v: 0.7 });
    },
    bookStep(o, d) {
      const L = this.bookRecipes().list;
      if (!L.length) return;
      const i = Math.max(0, L.findIndex((r) => r.id === o.bookId));
      o.bookId = L[(i + d + L.length) % L.length].id;
      A.play('page', { v: 0.55, p: d > 0 ? 1.08 : 0.94 });
    },
    // paneller oyun alanının sol alt köşesine, avlu şeridinin üstüne açılır.
    // bahçe ya da üst kattaki bir oyuncunun paneli kendi bölmesinin köşesinde durur.
    panelSpot(o, pw, ph) {
      const v = this.viewOf(o);
      const main = v.key === 'G' || v.attached || !this.views || this.views.length === 1;
      const k = main ? 'main' : v.key;
      const box = main ? { x: 0, y: HUD + 4, w: W, h: H - HUD - 4 } : v;
      const sc = Math.min(1, (box.h - 24) / ph, main ? 1 : (box.w * 0.48) / pw);
      const off = this._panX[k] || 0;
      this._panX[k] = off + pw * sc + 12;
      return { x: box.x + 10 + off, y: box.y + box.h - 12 - ph * sc, sc };
    },
    drawBook(g, o) {
      const a = o.book;
      const { list, active } = this.bookRecipes();
      const n = list.length;
      if (!n) return;
      let page = list.findIndex((r) => r.id === o.bookId);
      if (page < 0) page = 0;
      const r = list[page];
      // yükseklik menüdeki en uzun tarife göre: sayfa değişince panel zıplamaz, kısa tarifte boşluk kalmaz
      let rows = 3;
      for (const q of list) rows = Math.max(rows, D.steps(q).length + 1);
      const pw = 360, ph = 312 + 54 * Math.min(rows, 8);
      const sp = this.panelSpot(o, pw, ph);
      g.save();
      g.globalAlpha = a;
      g.translate(sp.x, sp.y + (1 - a) * 40);
      g.scale(sp.sc, sp.sc);
      // dik tutulmuş tablet
      FX.rr(g, 0, 10, pw, ph, 30); g.fillStyle = 'rgba(0,0,0,0.42)'; g.fill();
      FX.rr(g, 0, 0, pw, ph, 30); g.fillStyle = '#20242f'; g.fill(); g.lineWidth = 4; g.strokeStyle = o.p.color; g.stroke();
      E(g, pw / 2, ph - 9, 16, 3); g.fillStyle = '#3a3f4d'; g.fill();
      const sx = 14, sy = 14, sw = pw - 28, sh = ph - 40;
      g.save();
      FX.rr(g, sx, sy, sw, sh, 18); g.clip();
      g.fillStyle = '#f7f1e4'; g.fillRect(sx, sy, sw, sh);
      // başlık
      g.fillStyle = '#e9dfcb'; g.fillRect(sx, sy, sw, 42);
      FX.text(g, 'Tarifler', sx + 16, sy + 22, 19, INK, { align: 'left', body: true, weight: 900, shadow: false });
      if (active) {
        const t2 = active + ' bekleyen sipariş';
        const tw2 = FX.textWidth(g, t2, 14, 800, true) + 20;
        FX.rr(g, sx + sw - 12 - tw2, sy + 10, tw2, 24, 12); g.fillStyle = '#e0443a'; g.fill();
        FX.text(g, t2, sx + sw - 12 - tw2 / 2, sy + 23, 14, '#ffffff', { body: true, weight: 800, shadow: false });
      } else FX.text(g, 'Bekleyen sipariş yok', sx + sw - 14, sy + 22, 14, 'rgba(27,30,46,0.55)', { align: 'right', body: true, weight: 800, shadow: false });
      // sekmeler: bekleyenler önde, kırmızı noktalı
      const tabY = sy + 52, tabH = 62, arrowW = 30, per = Math.min(n, 4);
      const iw = (sw - arrowW * 2 - 8) / per;
      const first = Math.max(0, Math.min(page - 1, n - per));
      for (let i = 0; i < per; i++) {
        const q = list[first + i], on = first + i === page, x = sx + arrowW + 4 + i * iw;
        FX.rr(g, x + 3, tabY, iw - 6, tabH, 12);
        g.fillStyle = on ? '#ffffff' : first + i < active ? '#fff0c4' : 'rgba(27,30,46,0.05)'; g.fill();
        if (on) { g.lineWidth = 3; g.strokeStyle = o.p.color; g.stroke(); }
        dishIcon(g, q.id, x + iw / 2, tabY + tabH / 2, on ? 50 : 42);
        if (first + i < active) { E(g, x + iw - 12, tabY + 9, 6, 6); g.fillStyle = '#e0443a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke(); }
      }
      // sekme okları: L1 / R1 (Y basılıyken sağ-sol da olur)
      const lbl = (k) => FG.Input.label(o.p.device, k);
      for (const [k, dx, ch] of [['l', sx + arrowW / 2 + 1, '‹'], ['r', sx + sw - arrowW / 2 - 1, '›']]) {
        FX.rr(g, dx - 13, tabY + 6, 26, tabH - 12, 9); g.fillStyle = INK; g.fill();
        FX.text(g, ch, dx, tabY + tabH / 2 - 6, 26, '#ffffff', { weight: 900, shadow: false });
        const kl = lbl(k);
        if (kl) FX.text(g, fitText(g, kl, 24, 11, 800, true), dx, tabY + tabH - 15, 11, 'rgba(255,255,255,0.8)', { body: true, weight: 800, shadow: false });
      }
      // sayfa noktaları
      const dots = Math.min(n, 14), dw = 12;
      for (let i = 0; i < dots; i++) {
        const di = n <= 14 ? i : Math.round((i * (n - 1)) / (dots - 1));
        E(g, sx + sw / 2 - ((dots - 1) * dw) / 2 + i * dw, tabY + tabH + 12, 3.5, 3.5);
        g.fillStyle = di === page || (n > 14 && Math.abs(di - page) < n / 28) ? o.p.color : di < active ? '#e0443a' : 'rgba(27,30,46,0.2)'; g.fill();
      }
      // yemeğin kartı
      const hot = page < active;
      const cy = tabY + tabH + 26;
      FX.rr(g, sx + 10, cy, sw - 20, 112, 14); g.fillStyle = hot ? '#fff3cf' : '#fffaf0'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(27,30,46,0.12)'; g.stroke();
      dishIcon(g, r.id, sx + 66, cy + 56, 84);
      const nl = wrapLines(g, r.n, sw - 150, 22, 900).slice(0, 2);
      const ny = cy + 46 - (nl.length - 1) * 13;
      nl.forEach((l, j) => FX.text(g, l, sx + 122, ny + j * 26, 22, INK, { align: 'left', body: true, weight: 900, shadow: false }));
      FX.text(g, this.fmt(r.price), sx + 122, ny + nl.length * 26 + 2, 17, '#9a6a12', { align: 'left', body: true, weight: 800, shadow: false });
      if (hot) {
        FX.rr(g, sx + sw - 104, cy + 8, 86, 22, 11); g.fillStyle = '#e0443a'; g.fill();
        FX.text(g, 'Bekliyor', sx + sw - 61, cy + 20, 13, '#ffffff', { body: true, weight: 800, shadow: false });
      }
      // adımlar
      const steps = D.steps(r).concat([{ k: 'plate', t: 'Tabağa diz, servise bırak' }]);
      const top = cy + 124, room = sy + sh - 8 - top;
      const rh = Math.min(54, room / steps.length);
      steps.forEach((s2, j) => {
        const y = top + j * rh, x = sx + 12, mid = y + rh / 2;
        if (j % 2 === 0) { FX.rr(g, x - 2, y + 2, sw - 20, rh - 4, 10); g.fillStyle = 'rgba(27,30,46,0.04)'; g.fill(); }
        E(g, x + 14, mid, 12, 12); g.fillStyle = INK; g.fill();
        FX.text(g, String(j + 1), x + 14, mid + 1, 14, '#ffffff', { weight: 900, shadow: false });
        if (s2.k === 'oven') FG.Art.flame(g, x + 50, mid, 26);
        else if (s2.k === 'plate') { E(g, x + 50, mid, 16, 10); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
        else drawIng(g, prepIt(s2.k), x + 50, mid, 32);
        const nm = s2.k === 'oven' || s2.k === 'plate' ? null : (D.ING[s2.k] || D.STOCK[s2.k] || {}).n;
        const tw = sw - 104;
        if (nm && rh >= 40) {
          FX.text(g, fitText(g, nm, tw, 17, 900, true), x + 76, mid - 9, 17, INK, { align: 'left', body: true, weight: 900, shadow: false });
          FX.text(g, fitText(g, s2.t, tw, 14, 800, true), x + 76, mid + 11, 14, '#6b5a45', { align: 'left', body: true, weight: 800, shadow: false });
        } else FX.text(g, fitText(g, nm ? nm + ' · ' + s2.t : s2.t, tw, 15, 800, true), x + 76, mid + 1, 15, INK, { align: 'left', body: true, weight: 800, shadow: false });
      });
      g.restore();
      // alt bilgi
      const hint = o.pin ? 'Y: Kapat' : 'Sağ / Sol: Tarif · Bırak: Kapat';
      FX.text(g, (page + 1) + ' / ' + n + ' · ' + hint, pw / 2, sy + sh + 13, 13, 'rgba(244,236,220,0.7)', { body: true, weight: 800, shadow: false });
      g.restore();
    },

    // ---------- sipariş bilgisayarı ----------
    drawPC(g, o) {
      const pc = o.pc, pw = 420, ph = 640;
      const sp = this.panelSpot(o, pw, ph);
      const tabs = this.pcTabs();
      const sup = D.SUPPLIERS[pc.tab] || D.SUPPLIERS[0];
      const items = this.pcItems(pc.tab);
      const need = new Set(this.neededKinds());
      g.save();
      g.translate(sp.x, sp.y);
      g.scale(sp.sc, sp.sc);
      FX.rr(g, 0, 10, pw, ph, 22); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fill();
      FX.rr(g, 0, 0, pw, ph, 22); g.fillStyle = '#1f2436'; g.fill(); g.lineWidth = 4; g.strokeStyle = o.p.color; g.stroke();
      FX.text(g, 'Tedarik', 22, 34, 26, CREAM, { align: 'left', shadow: false });
      FG.Art.coin(g, pw - 150, 34, 24);
      FX.text(g, this.fmt(this.money), pw - 132, 35, 22, '#ffc83d', { align: 'left', shadow: false });
      // tedarikçi: oklarla değişir, altta her tedarikçi için bir nokta
      const ti = tabs.indexOf(pc.tab);
      FX.rr(g, 16, 58, pw - 32, 70, 14); g.fillStyle = sup.col; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      for (const [dx, ch] of [[38, '‹'], [pw - 38, '›']]) { E(g, dx, 93, 15, 15); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fill(); FX.text(g, ch, dx, 90, 26, '#ffffff', { weight: 900, shadow: false }); }
      FX.text(g, fitText(g, sup.n, pw - 130, 22, 900, true), pw / 2, 82, 22, '#ffffff', { body: true, weight: 900, shadow: false });
      FX.text(g, fitText(g, sup.d, pw - 130, 14, 700, true), pw / 2, 108, 14, 'rgba(255,255,255,0.85)', { body: true, weight: 700, shadow: false });
      tabs.forEach((t2, i) => { E(g, pw / 2 - ((tabs.length - 1) * 16) / 2 + i * 16, 142, i === ti ? 5 : 3.5, i === ti ? 5 : 3.5); g.fillStyle = i === ti ? '#ffc83d' : 'rgba(244,236,220,0.3)'; g.fill(); });
      const dl = this.deliveries[sup.id];
      FX.text(g, dl ? 'Yolda · ' + Math.ceil(Math.max(0, dl.eta)) + ' sn' : 'Teslimat ~' + sup.eta * (this.event && this.event.id === 'late' ? 2 : 1) + ' sn', pw / 2, 164, 15, dl ? '#7dffb0' : 'rgba(244,236,220,0.55)', { body: true, weight: 800, shadow: false });
      // ürünler
      const rh = 58, vis = 6, top = 182;
      const off = Math.max(0, Math.min(pc.sel - 2, items.length - vis));
      if (!items.length) FX.text(g, 'Bu tedarikçide ürün yok', pw / 2, top + 120, 18, 'rgba(244,236,220,0.5)', { body: true, weight: 700, shadow: false });
      items.slice(off, off + vis).forEach((k, j) => {
        const i = j + off, ry = top + j * rh, sel = i === pc.sel, on = need.has(k);
        const n = this.inv[k] | 0, pend = this.pendingOf(k), cap = this.capOf(k);
        const room = cap - n - pend, units = Math.min(this.packOf(k), Math.max(0, room)), price = units * this.unitOf(k);
        if (sel) { FX.rr(g, 12, ry, pw - 24, rh - 6, 12); g.fillStyle = on ? '#ffc83d' : 'rgba(244,236,220,0.2)'; g.fill(); }
        g.save();
        if (!on) g.globalAlpha = 0.55;
        const tcol = sel && on ? INK : CREAM;
        if (D.ING[k]) drawIng(g, { kind: k, state: 'raw', top: [] }, 44, ry + 26, 38);
        else drinkIcon(g, this.stockDrink(k), 44, ry + 26, 34, 1);
        FX.text(g, fitText(g, this.nameOf(k), 170, 18, 800, true), 74, ry + 17, 18, tcol, { align: 'left', body: true, weight: 800, shadow: false });
        // stok çubuğu
        const bx = 74, bw = 120;
        FX.rr(g, bx, ry + 32, bw, 9, 4.5); g.fillStyle = sel && on ? 'rgba(27,30,46,0.25)' : 'rgba(244,236,220,0.15)'; g.fill();
        if (n > 0) { FX.rr(g, bx, ry + 32, Math.max(9, (bw * n) / cap), 9, 4.5); g.fillStyle = n <= 2 ? '#ff8a3d' : '#2fbf71'; g.fill(); }
        FX.text(g, n + '/' + cap + (pend ? '  +' + pend : ''), bx + bw + 10, ry + 37, 14, tcol, { align: 'left', body: true, weight: 800, shadow: false });
        const right = !on ? 'Menüde yok' : room <= 0 ? 'Dolu' : '+' + units + ' · ' + this.fmt(price);
        FX.text(g, right, pw - 24, ry + 17, 16, !on || room <= 0 ? (sel && on ? MUTED : 'rgba(244,236,220,0.55)') : tcol, { align: 'right', body: true, weight: 800, shadow: false });
        g.restore();
      });
      if (items.length > vis) {
        const f = off / Math.max(1, items.length - vis);
        FX.rr(g, pw - 9, top + 4 + f * (vis * rh - 60), 4, 52, 2); g.fillStyle = 'rgba(244,236,220,0.35)'; g.fill();
      }
      let msg, mc = 'rgba(244,236,220,0.7)';
      if (pc.msgT > 0 && pc.msg) { msg = pc.msg; mc = pc.ok ? '#7dffb0' : '#ff8a7a'; }
      else msg = this.lv('auto') ? 'Otomatik sipariş açık · stok ' + D.autoAt(this.lv('auto')) + ' porsiyonda' : 'Azalan malzemeyi önceden sipariş et';
      FX.text(g, fitText(g, msg, pw - 36, 17, 800, true), pw / 2, ph - 62, 17, mc, { body: true, weight: 800, shadow: false });
      FX.text(g, 'Sağ / Sol: Tedarikçi · Yukarı / Aşağı: Ürün', pw / 2, ph - 36, 14, 'rgba(244,236,220,0.5)', { body: true, weight: 700, shadow: false });
      FX.text(g, 'A: Bir Koli · B: Kapat', pw / 2, ph - 16, 14, 'rgba(244,236,220,0.5)', { body: true, weight: 700, shadow: false });
      g.restore();
    },
    stockDrink(k) { for (const id in D.DRINKS) if (D.DRINKS[id].stock === k) return id; return 'water'; },

    // ---------- mutfak turu ----------
    drawTour(g) {
      const s = K.TOUR[this.tourI];
      if (!s) return;
      const v = (this.views || []).find((q) => q.area === 0) || this.fullView(0);
      const a = Math.min(1, this.tourT * 4);
      let src = s.r || [];
      if (s.tables) {
        src = [];
        for (const tb of this.tables) if (tb.area === 0) {
          const xs = tb.chairs.map((c) => c.x).concat(tb.tiles.map((q) => q[0]));
          const ys = tb.chairs.map((c) => c.y).concat([tb.y]);
          src.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
        }
      }
      const rs = src.map(([x0, y0, x1, y1]) => {
        const [sx, sy] = this.toScreen(v, x0 * TS - 8, y0 * TS - (y0 === 0 ? 28 : 36));
        const [ex, ey] = this.toScreen(v, (x1 + 1) * TS + 8, (y1 + 1) * TS + 8);
        return [sx, sy, ex - sx, ey - sy];
      });
      g.save();
      g.beginPath();
      g.rect(0, 0, W, H);
      for (const r of rs) rrPath(g, r[0], r[1], r[2], r[3], 14);
      g.fillStyle = 'rgba(10,12,22,0.74)';
      g.fill('evenodd');
      g.lineWidth = 5;
      g.strokeStyle = '#ffc83d';
      g.globalAlpha = 0.6 + 0.4 * Math.sin(this.gt * 5);
      for (const r of rs) { g.beginPath(); rrPath(g, r[0], r[1], r[2], r[3], 14); g.stroke(); }
      g.globalAlpha = a;
      let avg = H / 2;
      if (rs.length) avg = rs.reduce((q, r) => q + r[1] + r[3] / 2, 0) / rs.length;
      const cw = 1040, ch = 250, cx = W / 2 - cw / 2;
      const cy = (!rs.length ? H / 2 - ch / 2 : avg < 620 ? H - ch - 30 : HUD + 20) + (1 - a) * 16;
      panel(g, cx, cy, cw, ch);
      FX.text(g, 'Mutfak Turu · ' + (this.tourI + 1) + ' / ' + K.TOUR.length, cx + 40, cy + 38, 19, MUTED, { align: 'left', body: true, weight: 800, shadow: false });
      FX.text(g, s.t, cx + 40, cy + 84, 42, INK, { align: 'left', shadow: false });
      const lines = wrapLines(g, s.d, cw - 80, 25, 700);
      lines.slice(0, 3).forEach((l, i) => FX.text(g, l, cx + 40, cy + 132 + i * 33, 25, INK, { align: 'left', body: true, weight: 700, shadow: false }));
      FX.text(g, 'A: İleri · B: Geri · Y: Turu Geç', cx + cw - 36, cy + ch - 26, 19, MUTED, { align: 'right', body: true, weight: 800, shadow: false });
      for (let i = 0; i < K.TOUR.length; i++) { E(g, cx + 46 + i * 18, cy + ch - 26, 5, 5); fl(g, i === this.tourI ? '#ff8a3d' : i < this.tourI ? INK : 'rgba(27,30,46,0.2)'); }
      g.restore();
    },

    // ---------- hikaye: kayıt ekranı, isim, açılış ----------
    drawTitle(g) {
      const d = this.save;
      if (!d) return;
      const k = U.ease.outBack(U.clamp(this.phaseT * 2.5, 0, 1));
      g.save();
      g.translate(W / 2, H / 2); g.scale(k, k);
      const pw = 1100, ph = 660;
      panel(g, -pw / 2, -ph / 2, pw, ph);
      FX.text(g, 'Hikaye Modu', 0, -ph / 2 + 58, 22, MUTED, { body: true, weight: 800, shadow: false });
      FX.text(g, fitText(g, d.name, pw - 120, 64, 800), 0, -ph / 2 + 126, 64, INK, { shadow: false });
      const cells = [[d.day + '. Gün', 'Sıradaki'], [NUMF(d.money || 0) + ' ₺', 'Kasa'], [null, 'Yıldız'], [NUMF(d.served || 0), 'Doyan Müşteri']];
      cells.forEach(([v, l], i) => {
        const x = -390 + i * 260, y = -ph / 2 + 232;
        if (v) FX.text(g, v, x, y, 34, INK, { shadow: false });
        else stars(g, x - 58, y, 26, d.rep == null ? 4 : d.rep, 29);
        FX.text(g, l, x, y + 42, 19, MUTED, { body: true, weight: 800, shadow: false });
      });
      let ch = D.CHAPTERS[0];
      for (const c of D.CHAPTERS) if (d.day >= c.from) ch = c;
      FX.text(g, 'Bölüm: ' + ch.n + ' · ' + ch.goal, 0, -ph / 2 + 330, 22, INK, { body: true, weight: 800, shadow: false });
      if (d.migrated) FX.text(g, 'Eski kayıt yeni sürüme taşındı', 0, -ph / 2 + 366, 18, MUTED, { body: true, weight: 700, shadow: false });
      else if (d.last) {
        let when = '';
        try { when = new Date(d.last).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); } catch (e) { when = ''; }
        if (when) FX.text(g, 'Son açılış: ' + when, 0, -ph / 2 + 366, 18, MUTED, { body: true, weight: 700, shadow: false });
      }
      if (this.confirmNew) FX.text(g, 'Yeni dükkan açarsan bu kayıt silinir.', 0, 60, 26, '#b3261e', { body: true, weight: 800, shadow: false });
      const bl = this.confirmNew ? ['Evet, Yeni Dükkan', 'Vazgeç'] : ['Devam Et', 'Yeni Dükkan Aç', 'Fragman'];
      if (bl.length === 2) bl.forEach((t2, i) => button(g, -400 + i * 420, ph / 2 - 190, 380, 84, t2, this.sel === i));
      else bl.forEach((t2, i) => button(g, -490 + i * 335, ph / 2 - 190, 310, 84, t2, this.sel === i));
      FX.text(g, 'Sol / Sağ: Seç · A: Onayla', 0, ph / 2 - 48, 20, MUTED, { body: true, weight: 700, shadow: false });
      g.restore();
    },
    oskRect(r, c) {
      if (r === 0) return [435 + c * 360, 372, 330, 62];
      if (r === 5) return [502 + c * 234, 862, 214, 70];
      return [502 + c * 116, 452 + (r - 1) * 98, 104, 82];
    },
    // rol seçimi: her oyuncunun kartı, sağ-sol ile aşçı ya da garson
    drawRoles(g) {
      const rp = this.rolePick, ps = this.players, n = ps.length;
      const t = this.phaseT, k = U.ease.outBack(U.clamp(t * 2.6, 0, 1));
      g.save();
      FX.text(g, 'Görev Dağılımı', W / 2, 150, 58, CREAM, { shadowColor: '#000' });
      FX.text(g, 'Herkes kendi rolünü seçsin. Gün boyu bu rolle başlarsınız, dolaptan istediğiniz an değişebilirsiniz.', W / 2, 206, 22, 'rgba(244,236,220,0.75)', { body: true, weight: 700, shadow: false });
      const cw = n > 3 ? 380 : 400, ch = 560, gap = 34, x0 = W / 2 - (n * cw + (n - 1) * gap) / 2, y0 = 262;
      ps.forEach((o, i) => {
        const x = x0 + i * (cw + gap), ready = rp.ready[i], chef = o.role === 'chef';
        g.save();
        g.translate(x + cw / 2, y0 + ch / 2);
        g.scale(k, k);
        g.translate(-cw / 2, -ch / 2);
        FX.rr(g, 0, 10, cw, ch, 26); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fill();
        FX.rr(g, 0, 0, cw, ch, 26); g.fillStyle = '#fbf8f2'; g.fill();
        g.save(); FX.rr(g, 0, 0, cw, ch, 26); g.clip();
        g.fillStyle = o.p.color; g.fillRect(0, 0, cw, 64);
        // rolün zemini: mutfak karosu ya da salon parkesi
        g.fillStyle = chef ? '#eef0f3' : '#f3e6d2'; g.fillRect(0, 64, cw, 300);
        g.globalAlpha = 0.5;
        if (chef) { for (let yy = 64; yy < 364; yy += 40) for (let xx = 0; xx < cw; xx += 40) if (((xx + yy) / 40) % 2 === 0) { g.fillStyle = '#e1e5eb'; g.fillRect(xx, yy, 40, 40); } }
        else { for (let yy = 64; yy < 364; yy += 26) { g.fillStyle = 'rgba(160,110,60,0.18)'; g.fillRect(0, yy, cw, 2); } }
        g.restore();
        g.globalAlpha = 1;
        FX.rr(g, 0, 0, cw, ch, 26); g.lineWidth = 4; g.strokeStyle = ready ? '#2fbf71' : INK; g.stroke();
        FX.text(g, fitText(g, o.p.name, cw - 40, 28, 900, true), cw / 2, 33, 28, '#ffffff', { body: true, weight: 900, stroke: 'rgba(0,0,0,0.25)', sw: 5, shadow: false });
        // karakter: seçilen rolün kıyafetiyle
        const of = this.outfitOf(o, chef);
        const fl = rp.flip[i] > 0 ? 1 - Math.sin((rp.flip[i] / 0.25) * Math.PI) * 0.18 : 1;
        g.save();
        g.translate(cw / 2, 300);
        g.scale(fl, 1);
        C.draw(g, 0, 0, 210, o.p.look, { outfit: chef ? 'chef' : 'waiter', hat: of.hat, hatCol: of.hatCol, fitCol: of.fitCol, expr: ready ? 'happy' : undefined, seed: o.p.slot * 1.7 });
        g.restore();
        // rol adı ve okları
        const ry = 410;
        if (!ready) for (const [dx, chv] of [[42, '‹'], [cw - 42, '›']]) { E(g, dx, ry, 22, 22); g.fillStyle = INK; g.fill(); FX.text(g, chv, dx, ry - 4, 34, '#ffffff', { weight: 900, shadow: false }); }
        FX.text(g, chef ? 'Aşçı' : 'Garson', cw / 2, ry, 44, INK, { shadow: false });
        const desc = chef ? 'Malzemeyi doğrar, pişirir, tabağı hazırlar. Tarifler Y tuşunda.' : 'Müşteriyi oturtur, siparişi alır, servis yapar, masayı toplar.';
        wrapLines(g, desc, cw - 60, 19, 700).slice(0, 2).forEach((l, j) => FX.text(g, l, cw / 2, 458 + j * 25, 19, MUTED, { body: true, weight: 700, shadow: false }));
        // hazır düğmesi
        FX.rr(g, 28, ch - 62, cw - 56, 44, 22); g.fillStyle = ready ? '#2fbf71' : '#ffc83d'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        const lab = (b) => FG.Input.label(o.p.device, b) || b.toUpperCase();
        FX.text(g, ready ? 'Hazır · ' + lab('b') + ': Vazgeç' : lab('a') + ': Hazırım', cw / 2, ch - 39, 21, ready ? '#ffffff' : INK, { body: true, weight: 900, shadow: false });
        g.restore();
      });
      const nc = ps.filter((o) => o.role === 'chef').length, nw = n - nc;
      const warn = n === 1 ? 'Tek başınasın: dolaptan rol değiştirip iki işi de yaparsın' : nc === 0 ? 'Mutfak boş kaldı, yemekleri kim pişirecek?' : nw === 0 ? 'Salon boş kaldı, müşteriyi kim karşılayacak?' : '';
      FX.text(g, nc + ' aşçı · ' + nw + ' garson' + (warn ? ' · ' + warn : ''), W / 2, y0 + ch + 56, 24, warn && n > 1 ? '#ff9d90' : 'rgba(244,236,220,0.85)', { body: true, weight: 800, shadow: false });
      FX.text(g, 'Sağ / Sol: Rol Değiştir · A: Hazır · B: Vazgeç', W / 2, y0 + ch + 96, 20, 'rgba(244,236,220,0.5)', { body: true, weight: 700, shadow: false });
      g.restore();
    },
    drawNaming(g) {
      const k = U.ease.outBack(U.clamp(this.phaseT * 2.5, 0, 1));
      g.save();
      g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-W / 2, -H / 2);
      panel(g, 370, 70, 1180, 940);
      FX.text(g, 'Dükkanına Bir İsim Ver', W / 2, 140, 50, INK, { shadow: false });
      FX.text(g, 'Bu isim tabelada ve kayıtta yazacak', W / 2, 190, 22, MUTED, { body: true, weight: 700, shadow: false });
      FX.rr(g, 502, 230, 916, 96, 18); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      const txt = this.nameBuf;
      if (txt) {
        FX.text(g, txt, W / 2, 280, 48, INK, { shadow: false });
        if (Math.sin(this.gt * 6) > 0) { g.font = FX.font(48); const tw = g.measureText(txt).width; g.fillStyle = INK; g.fillRect(W / 2 + tw / 2 + 6, 256, 4, 48); }
      } else FX.text(g, 'Bir isim yaz ya da öneri seç', W / 2, 280, 30, 'rgba(27,30,46,0.35)', { body: true, weight: 700, shadow: false });
      FX.text(g, txt.length + ' / 20', 1414, 346, 17, MUTED, { align: 'right', body: true, weight: 800, shadow: false });
      const rows = [3, 8, 8, 8, 8, 4];
      for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r]; c++) {
        const [x, y, w, h] = this.oskRect(r, c);
        const label = r === 0 ? this.ideas[c] : r === 5 ? D.OSK_ACT[c] : D.OSK_L[(r - 1) * 8 + c];
        const on = this.osk.r === r && this.osk.c === c;
        g.save();
        if (on) g.translate(0, -3);
        FX.rr(g, x, y + 5, w, h, 14); g.fillStyle = INK; g.fill();
        FX.rr(g, x, y, w, h, 14); g.fillStyle = on ? '#ffc83d' : r === 5 && c === 3 ? '#7dd9a2' : '#fffaf0'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        FX.text(g, label, x + w / 2, y + h / 2 + 1, label.length === 1 ? 36 : r === 0 ? 23 : 26, INK, { body: label.length > 1, weight: 800, shadow: false });
        g.restore();
      }
      FX.text(g, 'Yön tuşları: Gez · A: Yaz · B: Sil', W / 2, 970, 20, MUTED, { body: true, weight: 700, shadow: false });
      g.restore();
    },
    drawOpening(g) {
      const t = this.phaseT, ct = t - 3.45, cut = ct >= 0;
      g.save();
      const zk = U.clamp((t - 1.6) / 1.8, 0, 1);
      const z = cut ? 1 + 0.06 * Math.max(0, 1 - ct * 1.4) : 1 + 0.06 * zk * zk * (3 - 2 * zk);
      g.translate(960, 640); g.scale(z, z); g.translate(-960, -640);
      const sky = g.createLinearGradient(0, 0, 0, 900);
      sky.addColorStop(0, '#8fc9f5'); sky.addColorStop(1, '#ffe4bd');
      g.fillStyle = sky; g.fillRect(-120, -120, W + 240, H + 240);
      for (let i = 0; i < 4; i++) cloud(g, ((i * 640 + t * 22) % 2500) - 260, 80 + (i % 2) * 50, 1 + (i % 2) * 0.35);
      g.fillStyle = '#d9c4a3'; g.fillRect(-120, 250, 380, 640); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(-120, 250, 380, 640);
      g.fillStyle = '#c3cfd9'; g.fillRect(1660, 290, 380, 600); g.strokeRect(1660, 290, 380, 600);
      for (const [wx, wy] of [[40, 320], [150, 320], [40, 470], [150, 470], [1720, 360], [1840, 360], [1720, 510], [1840, 510]]) { FX.rr(g, wx, wy, 70, 90, 6); fl(g, '#7aa7c9'); st(g, 3.5); }
      g.fillStyle = '#d6cfc2'; g.fillRect(-120, 880, W + 240, 400);
      g.lineWidth = 3; g.strokeStyle = 'rgba(27,30,46,0.18)';
      for (let x = -120; x < W + 120; x += 160) { g.beginPath(); g.moveTo(x, 880); g.lineTo(x - 60, 1080); g.stroke(); }
      g.beginPath(); g.moveTo(-120, 960); g.lineTo(W + 120, 960); g.stroke();
      g.fillStyle = '#f1dfbf'; g.fillRect(260, 150, 1400, 730); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(260, 150, 1400, 730);
      g.fillStyle = '#c98f5c'; g.fillRect(236, 132, 1448, 32); g.strokeRect(236, 132, 1448, 32);
      g.fillStyle = '#7d6a5a'; g.fillRect(260, 842, 1400, 38); g.strokeRect(260, 842, 1400, 38);
      const lit = cut ? Math.min(1, ct * 2) : 0;
      FX.rr(g, 560, 186, 800, 146, 18); fl(g, '#2b2f3f'); st(g, 5);
      g.save(); g.globalAlpha = 0.45 + 0.55 * lit; FX.rr(g, 572, 198, 776, 122, 12); st(g, 4, '#ffc83d'); g.restore();
      for (let i = 0; i < 16; i++) {
        const bx = 590 + i * 49.3;
        const on = lit > 0 && (Math.floor(t * 6) + i) % 2 === 0;
        for (const by of [192, 326]) { E(g, bx, by, 6, 6); fl(g, lit ? (on ? '#fff3b0' : '#ffc83d') : '#6e778c'); st(g, 2); }
      }
      g.save();
      if (lit) { g.shadowColor = '#ffc83d'; g.shadowBlur = 26 * lit; }
      FX.text(g, fitText(g, this.name, 720, 64, 800), 960, 262, 64, lit ? '#ffe6a8' : '#b9b2a3', { shadow: false });
      g.restore();
      for (let i = 0; i < 17; i++) {
        const x = 300 + i * 78;
        g.fillStyle = i % 2 ? '#fbf8f2' : '#e0453a';
        g.fillRect(x, 362, 78, 64);
        g.beginPath(); g.arc(x + 39, 426, 39, 0, Math.PI); g.fill();
        g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      }
      g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(300, 362, 1326, 64);
      for (const wx of [340, 1160]) {
        FX.rr(g, wx - 14, 486, 448, 330, 12); fl(g, '#8a5a35'); st(g, 4);
        g.fillStyle = '#ffd9a0'; g.fillRect(wx, 500, 420, 300);
        g.fillStyle = 'rgba(160,95,45,0.35)';
        for (const tx of [wx + 70, wx + 270]) { g.fillRect(tx, 700, 90, 14); g.fillRect(tx + 8, 714, 8, 60); g.fillRect(tx + 74, 714, 8, 60); }
        for (const lx of [wx + 115, wx + 315]) { g.fillRect(lx - 1, 500, 2, 60); g.beginPath(); g.arc(lx, 576, 20, Math.PI, 0); g.fillStyle = '#ffc83d'; g.fill(); g.fillStyle = 'rgba(160,95,45,0.35)'; }
        g.strokeStyle = '#8a5a35'; g.lineWidth = 10;
        g.beginPath(); g.moveTo(wx + 210, 500); g.lineTo(wx + 210, 800); g.moveTo(wx, 650); g.lineTo(wx + 420, 650); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(wx + 30, 620); g.lineTo(wx + 110, 520); g.moveTo(wx + 250, 790); g.lineTo(wx + 370, 660); g.stroke();
        g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(wx, 500, 420, 300);
        FX.rr(g, wx - 24, 812, 468, 22, 6); fl(g, '#a86e44'); st(g, 4);
      }
      g.fillStyle = '#5a3a22'; g.fillRect(806, 456, 308, 424); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(806, 456, 308, 424);
      for (const dx of [820, 962]) {
        FX.rr(g, dx, 470, 138, 410, 6); fl(g, '#9a5e34'); st(g, 4);
        FX.rr(g, dx + 20, 494, 98, 196, 8); fl(g, '#ffe9c4'); st(g, 3.5);
      }
      E(g, 944, 720, 7, 7); fl(g, '#ffc83d'); st(g, 2.5);
      E(g, 976, 720, 7, 7); fl(g, '#ffc83d'); st(g, 2.5);
      const flip = cut ? Math.cos(Math.min(1, ct * 2.4) * Math.PI) : 1;
      g.save(); g.translate(889, 600); g.scale(Math.abs(flip), 1);
      FX.rr(g, -50, -18, 100, 36, 8); fl(g, flip > 0 ? '#c0392b' : '#2fbf71'); st(g, 3);
      FX.text(g, flip > 0 ? 'Kapalı' : 'Açık', 0, 1, 20, '#ffffff', { body: true, weight: 800, shadow: false });
      g.restore();
      for (const px of [770, 1150]) {
        g.beginPath(); g.moveTo(px - 32, 820); g.lineTo(px + 32, 820); g.lineTo(px + 24, 880); g.lineTo(px - 24, 880); g.closePath(); fl(g, '#c46b3c'); st(g, 3.5);
        for (const [bx, by, r] of [[-18, 796, 24], [16, 792, 26], [0, 770, 26]]) { E(g, px + bx, by, r, r); fl(g, '#4f9a5a'); st(g, 3); }
      }
      for (const sx of [300, 1620]) {
        g.fillStyle = '#e0a82e'; g.fillRect(sx - 7, 650, 14, 240); g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(sx - 7, 650, 14, 240);
        E(g, sx, 892, 30, 9); fl(g, '#e0a82e'); st(g, 3);
        E(g, sx, 646, 13, 13); fl(g, '#ffc83d'); st(g, 3);
      }
      if (!cut) {
        ribbonBand(g, 300, 660, 1620, 660);
        bow(g, 960, 668, 1, 0);
      } else {
        const q = Math.min(1, ct * 2.2), ang = q * q * (3 - 2 * q) * 1.3;
        g.save(); g.translate(300, 660); g.rotate(ang); ribbonBand(g, 0, 0, 600, 0); g.restore();
        g.save(); g.translate(1620, 660); g.rotate(-ang); ribbonBand(g, 0, 0, -600, 0); g.restore();
        const by = Math.min(920, 668 + 700 * ct * ct);
        bow(g, 960 + Math.min(ct, 0.8) * 60, by, 1, Math.min(ct, 0.8) * 2.4);
      }
      if (t > 1 && ct < 0.9) {
        const k2 = U.clamp((t - 1) / 1.5, 0, 1);
        const sy = cut ? 730 - ct * 420 : 1040 - 310 * U.ease.outCubic(k2);
        const open = cut ? 0.05 : t > 2.7 ? 0.35 + Math.abs(Math.sin(t * 9)) * 0.35 : 0.6;
        g.save(); g.globalAlpha = cut ? Math.max(0, 1 - ct * 1.4) : 1;
        scissors(g, 900, sy, 150, open);
        g.restore();
      }
      const ppl = [];
      if (this.crowd) for (const c of this.crowd) ppl.push({ y: c.y, c });
      const n = this.players.length;
      this.players.forEach((o, i) => ppl.push({ y: 985, o, i, x: 960 + (i - (n - 1) / 2) * 240 }));
      ppl.sort((a2, b2) => a2.y - b2.y);
      for (const e of ppl) {
        if (e.c) {
          const op = C.opts(e.c.anim, { expr: cut ? 'happy' : 'idle', seed: e.c.seed, wave: cut && ct < 4 });
          const jump = cut ? Math.abs(Math.sin(ct * 7 + e.c.seed)) * 16 * Math.max(0, 1 - ct / 3) : 0;
          C.draw(g, e.c.x, e.c.y - jump, 124, e.c.look, op);
        } else {
          const o = e.o;
          const of = this.outfitOf(o, true);
          const op = C.opts(o.anim, { expr: cut ? 'happy' : 'idle', seed: o.p.slot * 1.7, wave: cut && ct < 3 && e.i % 2 === 0, outfit: 'chef', hat: of.hat, hatCol: of.hatCol, fitCol: of.fitCol });
          const jump = cut ? Math.abs(Math.sin(ct * 8 + e.i)) * 22 * Math.max(0, 1 - ct / 2.6) : 0;
          C.draw(g, e.x, e.y - jump, 168, o.p.look, op);
        }
      }
      g.restore();
      FX.draw(g);
      const lb = 58 * Math.min(1, t * 2);
      g.fillStyle = '#000000';
      g.fillRect(0, 0, W, lb);
      g.fillRect(0, H - lb, W, lb);
      if (cut && ct < 3.2) {
        const s2 = U.ease.outBack(Math.min(1, ct * 3));
        g.save();
        g.globalAlpha = Math.min(1, (3.2 - ct) * 2);
        g.translate(W / 2, 560); g.scale(s2, s2);
        FX.text(g, 'Hayırlı Olsun!', 0, 0, 104, '#ffc83d', { stroke: INK, sw: 12, shadow: false });
        g.restore();
      }
      const film = this.phase === 'film';
      if (lb > 20 && !film) {
        const bt = !cut ? 'Açılış Töreni' : ct > 2 ? this.name + ' kapılarını açtı' : '';
        if (bt) FX.text(g, bt, 60, H - lb / 2, 24, CREAM, { align: 'left', body: true, weight: 800, shadow: false });
        if (t > 1) FX.text(g, 'A: Geç', W - 60, H - lb / 2, 22, 'rgba(244,236,220,0.6)', { align: 'right', body: true, weight: 800, shadow: false });
      }
      if (t < 0.9 && !film) { g.fillStyle = 'rgba(0,0,0,' + (1 - t / 0.9) + ')'; g.fillRect(0, 0, W, H); }
      if (t > 7.8 && !film) { g.fillStyle = 'rgba(0,0,0,' + Math.min(1, (t - 7.8) / 0.6) + ')'; g.fillRect(0, 0, W, H); }
    },
    destroy() { FG.Audio.stopAmbient(); K.Radio.stop(); },
  };
  const NUMF = (v) => K.CONST.NUM.format(Math.round(v));
  Object.assign(K.Kitchen.prototype, UI);
})();
