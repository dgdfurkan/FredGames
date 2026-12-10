/* Hazine Adası çizimi: bölünmüş görünümler, ışık, gece, su altı, karakterler ve arayüz panelleri */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, C = FG.Char, I = FG.Input, Wd = FG.IslandWorld, TS = Wd.TS, T = Wd.T;
  const Isl = FG.IslandGame, P = Isl.prototype;
  const { LOOT, USE, TOOL, PIECE, LETTERS } = Isl;
  const INK = '#1b1e2e', CREAM = '#f4ecdc', GOLD = '#ffc83d', PAPER = '#f7ecd4', MUTED = '#6d6253';
  const Art = (g, n, x, y, s, o) => FG.Art.draw(g, n, x, y, s, o);
  const tc = (x) => (x + 0.5) * TS;

  // ---------- metin önbelleği (her karede yeniden çizilen yazılar için) ----------
  const TC = new Map();
  const mcv = document.createElement('canvas').getContext('2d');
  function measure(s, size, o) {
    mcv.font = FX.font(size, o && o.weight, o && o.body);
    return mcv.measureText(s).width;
  }
  function tx(g, s, x, y, size, color, o) {
    o = o || {};
    s = String(s);
    const key = s + '|' + size + '|' + color + '|' + (o.weight || '') + (o.body ? 'b' : '') + (o.stroke || '') + '|' + (o.sw || '');
    let e = TC.get(key);
    if (!e) {
      const pad = o.stroke ? Math.ceil(o.sw || size * 0.16) + 2 : 2;
      const w = Math.ceil(measure(s, size, o)) + pad * 2 + 2, h = Math.ceil(size * 1.45) + pad * 2;
      const c = document.createElement('canvas');
      c.width = Math.max(1, w);
      c.height = Math.max(1, h);
      const cg = c.getContext('2d');
      FX.text(cg, s, w / 2, h / 2, size, color, { body: o.body, weight: o.weight, stroke: o.stroke, sw: o.sw, shadow: false });
      e = { c, w, h, pad };
      TC.set(key, e);
      if (TC.size > 700) TC.delete(TC.keys().next().value);
    }
    const al = o.align || 'center';
    const dx = al === 'left' ? x - e.pad - 1 : al === 'right' ? x - e.w + e.pad + 1 : x - e.w / 2;
    g.drawImage(e.c, Math.round(dx), Math.round(y - e.h / 2));
    return e.w - e.pad * 2 - 2;
  }
  const WR = new Map();
  function wrap(s, size, maxW, body) {
    const key = s + '|' + size + '|' + Math.round(maxW) + '|' + body;
    let r = WR.get(key);
    if (r) return r;
    r = [];
    for (const para of s.split('\n')) {
      let line = '';
      for (const w of para.split(' ')) {
        const t = line ? line + ' ' + w : w;
        if (measure(t, size, { body, weight: body ? 500 : 700 }) > maxW && line) { r.push(line); line = w; } else line = t;
      }
      r.push(line);
    }
    WR.set(key, r);
    if (WR.size > 200) WR.delete(WR.keys().next().value);
    return r;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
  function card(g, x, y, w, h, r, fill, lw, sh) {
    if (sh !== false) { rr(g, x, y + 4, w, h, r); g.fillStyle = 'rgba(8,10,20,0.28)'; g.fill(); }
    rr(g, x, y, w, h, r);
    g.fillStyle = fill || CREAM;
    g.fill();
    g.lineWidth = lw || 3;
    g.strokeStyle = INK;
    g.stroke();
  }
  // tuş başlığı: klavyede tuş, kolda renkli düğme
  const PADC = { a: '#3fbf5f', b: '#e5484d', x: '#3d7bff', y: '#f5b82e' };
  function cap(g, dev, b, x, y, h) {
    const c = I.get(dev);
    const lab = I.label(dev, b) || b.toUpperCase();
    if (c && c.type !== 'kb') {
      g.beginPath(); g.arc(x + h / 2, y, h / 2, 0, 7);
      g.fillStyle = c.padType === 'ps' || c.padType === 'nin' ? '#3b3f4a' : PADC[b] || '#3b3f4a';
      g.fill();
      g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      tx(g, lab, x + h / 2, y + 1, h * 0.56, '#fff');
      return h;
    }
    const w = Math.max(h, measure(lab, h * 0.5, {}) + h * 0.55);
    rr(g, x, y - h / 2, w, h, h * 0.24);
    g.fillStyle = '#fffaf0'; g.fill();
    g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    g.fillStyle = 'rgba(27,30,46,0.18)'; g.fillRect(x + 3, y + h / 2 - 4, w - 6, 2);
    tx(g, lab, x + w / 2, y, h * 0.5, INK);
    return w;
  }
  const BG = { island: '#2b80c5', cave: '#1e1a22', mine: '#211a16', sea: '#163a50' };
  const TALL = { oak: [80, 190], pine: [60, 190], palm: [70, 200], bigtree: [140, 300], house: [86, 200], lighthouse: [60, 300] };

  const D = (FG.IslandDraw = {});
  D.init = function (game) {
    if (!D.dark) {
      D.dark = document.createElement('canvas');
      D.dark.width = FG.W;
      D.dark.height = FG.H;
      D.dg = D.dark.getContext('2d');
    }
    // şelale karoları
    const m = game.maps.island;
    if (m.spots.fall) {
      const [fx, fy] = m.spots.fall;
      const xs = [];
      for (let x = fx - 3; x <= fx + 3; x++) if (Wd.get(m, x, fy) === T.RIVER && m.hgt[(fy - 1) * m.w + x] >= 4) xs.push(x);
      for (let x = fx - 3; x <= fx + 3; x++) if (Wd.get(m, x, fy) === T.RIVER && m.hgt[(fy - 1) * m.w + x] === 1 && Wd.get(m, x, fy - 1) === T.RIVER) xs.push(x);
      m.fallXs = xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
    }
    for (const mm of [game.maps.island, game.maps.cave, game.maps.sea]) mm.mini = null;
  };

  // ---------- küçük harita ----------
  const MINI_C = {};
  MINI_C[T.DEEP] = '#2b80c5'; MINI_C[T.WATER] = '#58b4e3'; MINI_C[T.RIVER] = '#58b4e3'; MINI_C[T.SAND] = '#f1d69e'; MINI_C[T.GRASS] = '#7dc35d';
  MINI_C[T.FOREST] = '#559f47'; MINI_C[T.PATH] = '#ddb77f'; MINI_C[T.FARM] = '#7a5236'; MINI_C[T.COBBLE] = '#d5ccbb'; MINI_C[T.STONE] = '#9fbf7a';
  MINI_C[T.CLIFF] = '#7b6553'; MINI_C[T.PLANK] = '#b8874f'; MINI_C[T.STAIRS] = '#a99b88'; MINI_C[T.CFLOOR] = '#9a8270'; MINI_C[T.CWALL] = '#231e28';
  MINI_C[T.CWATER] = '#1f5f6e'; MINI_C[T.MFLOOR] = '#8e7862'; MINI_C[T.MWALL] = '#231c18'; MINI_C[T.SFLOOR] = '#86bdb2'; MINI_C[T.SROCK] = '#1d4a60';
  MINI_C[T.HULL] = '#7a5538'; MINI_C[T.HWALL] = '#3a2618'; MINI_C[T.DOOR] = '#3a2b22'; MINI_C[T.FENCE] = '#c99a62';
  function mini(m) {
    if (m.mini) return m.mini;
    const k = 4;
    const c = document.createElement('canvas');
    c.width = m.w * k;
    c.height = m.h * k;
    const g = c.getContext('2d');
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const t = m.t[y * m.w + x];
      g.fillStyle = m.kind === 'island' && m.hgt[y * m.w + x] === 4 && t === T.GRASS ? '#9fc77a' : MINI_C[t] || '#000';
      g.fillRect(x * k, y * k, k, k);
    }
    for (const p of m.props) {
      if (p.k === 'oak' || p.k === 'pine' || p.k === 'bigtree' || p.k === 'palm') { g.fillStyle = p.k === 'palm' ? '#4f9a46' : '#2f6e37'; g.beginPath(); g.arc(p.tx * k + k / 2, p.ty * k + k / 2, p.k === 'bigtree' ? k * 1.6 : k * 0.8, 0, 7); g.fill(); }
      else if (p.k === 'house') { g.fillStyle = ['#c8553d', '#3f6fb5', '#4f8a4b'][p.v % 3]; g.fillRect(p.tx * k, p.ty * k, 3 * k, 2 * k); }
      else if (p.k === 'stall') { g.fillStyle = '#d64545'; g.fillRect(p.tx * k, p.ty * k, 3 * k, k); }
      else if (p.k === 'lighthouse') { g.fillStyle = '#f4ecdc'; g.fillRect(p.tx * k, p.ty * k, 2 * k, 2 * k); }
    }
    m.mini = c;
    return c;
  }
  D.mini = mini;

  // ---------- ana çizim ----------
  P.draw = function (g) {
    g.fillStyle = '#0d0f1a';
    g.fillRect(0, 0, FG.W, FG.H);
    for (const o of this.ps) this.drawView(g, o);
    if (this.spareView) this.drawSpare(g, this.spareView);
    FX.draw(g);
  };
  P.darkness = function (o, m) {
    if (m.kind === 'island') return this.nightK * 0.86;
    if (m.kind === 'cave') return 0.94;
    if (m.kind === 'mine') return Math.min(0.95, 0.87 + (m.floor || 1) * 0.006);
    const dep = U.clamp(o.y / (m.h * TS), 0, 1);
    return 0.12 + dep * 0.58 + (this.tileUnder(o) === T.HULL ? 0.14 : 0);
  };
  P.drawView = function (g, o) {
    const v = o.view, z = this.zoom;
    const m = o.map;
    const vw = v.w / z, vh = v.h / z;
    let cx = o.camX, cy = o.camY;
    if (o.shake > 0) { cx += (Math.random() - 0.5) * o.shake * 14; cy += (Math.random() - 0.5) * o.shake * 14; }
    cx = Math.round(cx);
    cy = Math.round(cy);
    g.save();
    g.beginPath();
    g.rect(v.x, v.y, v.w, v.h);
    g.clip();
    g.fillStyle = BG[m.kind];
    g.fillRect(v.x, v.y, v.w, v.h);
    g.save();
    g.translate(v.x, v.y);
    g.scale(z, z);
    g.translate(-cx, -cy);
    Wd.drawGround(g, m, cx, cy, vw, vh, cx, cy);
    this.drawWater(g, m, cx, cy, vw, vh);
    this.drawFlats(g, o, m, cx, cy, vw, vh);
    this.drawTrails(g, m, cx, cy, vw, vh, this.darkness(o, m));
    this.drawSorted(g, o, m, cx, cy, vw, vh);
    this.drawParts(g, m, cx, cy, vw, vh);
    g.restore();
    const dark = this.darkness(o, m);
    this.drawLight(g, o, m, cx, cy, vw, vh, dark);
    g.save();
    g.translate(v.x, v.y);
    g.scale(z, z);
    g.translate(-cx, -cy);
    this.drawLabels(g, o, m, cx, cy, vw, vh, dark);
    g.restore();
    if (m.kind === 'sea') this.drawSeaFx(g, o, v);
    this.drawHud(g, o);
    if (o.bigMap && !o.ui) this.drawBigMap(g, o);
    if (o.ui) this.drawUI(g, o);
    if (o.down > 0) this.drawDown(g, o);
    if (o.fade) {
      const f = o.fade, a = f.t < 0.32 ? f.t / 0.32 : 1 - (f.t - 0.32) / 0.38;
      g.fillStyle = 'rgba(8,10,20,' + U.clamp(a, 0, 1).toFixed(3) + ')';
      g.fillRect(v.x, v.y, v.w, v.h);
    }
    if (o.hurtT > 0) {
      g.fillStyle = 'rgba(220,40,40,' + (o.hurtT * 0.5).toFixed(3) + ')';
      g.fillRect(v.x, v.y, v.w, v.h);
    }
    g.restore();
  };

  // ---------- su, şelale ----------
  P.drawWater = function (g, m, cx, cy, vw, vh) {
    if (m.kind !== 'island') return;
    const t = this.gt;
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 2.5;
    g.beginPath();
    const n = 46;
    for (let k = 0; k < n; k++) {
      const wx = cx + ((k * 211.7 + t * 14) % vw), wy = cy + ((k * 137.3 + Math.floor((t * 0.2 + k * 0.37)) * 53) % vh);
      const tt = Wd.get(m, Math.floor(wx / TS), Math.floor(wy / TS));
      if (tt !== T.DEEP && tt !== T.WATER && tt !== T.RIVER) continue;
      const ph = Math.sin(t * 1.6 + k * 1.7);
      if (ph < 0.2) continue;
      const L = 6 + ph * 8;
      g.moveTo(wx - L, wy);
      g.quadraticCurveTo(wx, wy - 3, wx + L, wy);
    }
    g.stroke();
    // şelale
    if (m.fallXs) {
      const [x0, x1] = m.fallXs, fy = m.spots.fall[1];
      const X = x0 * TS, W = (x1 - x0 + 1) * TS, Y = fy * TS - 10, H = TS + 14;
      if (X + W > cx && X < cx + vw && Y + H > cy && Y < cy + vh) {
        g.fillStyle = '#7fcdf0';
        g.fillRect(X, Y, W, H);
        g.save();
        g.beginPath(); g.rect(X, Y, W, H); g.clip();
        g.fillStyle = 'rgba(255,255,255,0.7)';
        for (let k = 0; k < 9; k++) {
          const sx = X + 6 + ((k * 37) % (W - 10)), sy = Y + ((t * 220 + k * 41) % (H + 30)) - 30;
          g.fillRect(sx, sy, 4, 22);
        }
        g.restore();
        g.fillStyle = 'rgba(255,255,255,0.85)';
        for (let k = 0; k < 6; k++) {
          const fx = X + (k / 5) * W, r = 10 + Math.sin(t * 6 + k) * 4;
          g.beginPath(); g.arc(fx, Y + H, r, 0, 7); g.fill();
        }
      }
    }
  };

  // ---------- zemine yakın çizimler ----------
  P.drawFlats = function (g, o, m, cx, cy, vw, vh) {
    const t = this.gt;
    const inV = (x, y, r) => x > cx - r && x < cx + vw + r && y > cy - r && y < cy + vh + r;
    const k = this.key(o);
    if (m.kind === 'island') {
      // maden ve mağara girişleri
      const mi = m.spots.mine, ca = m.spots.cave;
      if (inV(tc(mi[0]), tc(mi[1]), 200)) mineDoor(g, tc(mi[0]), (mi[1] + 1) * TS, t);
      if (inV(tc(ca[0]), tc(ca[1]), 200)) caveDoor(g, tc(ca[0]), (ca[1] + 1) * TS, t);
      for (const d of m.digs) {
        if (d.dug.has(d.real ? k : 'all') || !inV(tc(d.tx), tc(d.ty), 40)) continue;
        digMark(g, tc(d.tx), tc(d.ty) + 6);
      }
      if (this.complete(k) && !this.prog[k].dug && inV(tc(m.xSpot[0]), tc(m.xSpot[1]), 60)) {
        const X = tc(m.xSpot[0]), Y = tc(m.xSpot[1]) + 6, p = 1 + Math.sin(t * 4) * 0.08;
        g.save(); g.translate(X, Y); g.scale(p, p * 0.6);
        g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.moveTo(-22, -22); g.lineTo(22, 22); g.moveTo(22, -22); g.lineTo(-22, 22); g.stroke();
        g.strokeStyle = '#e5484d'; g.lineWidth = 8; g.stroke();
        g.restore();
      }
      if (m.crops) for (const [ci, cr] of m.crops) {
        const X = tc(ci % m.w), Y = tc((ci / m.w) | 0);
        if (inV(X, Y, 40)) crop(g, X, Y + 10, cr.t / cr.need, t);
      }
      // iskele ucu: halat ve şamandıra
      const rx = m.rope.x, ry = m.rope.y;
      if (inV(rx, ry, 80)) {
        g.strokeStyle = '#d9c08a'; g.lineWidth = 4; g.beginPath(); g.moveTo(rx - 10, ry - 6); g.quadraticCurveTo(rx, ry + 30, rx + 4, ry + 48); g.stroke();
        const b = Math.sin(t * 2.2) * 3;
        g.beginPath(); g.arc(rx + 4, ry + 50 + b, 11, 0, 7); g.fillStyle = '#e5484d'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        g.fillStyle = '#fff'; g.fillRect(rx - 6, ry + 47 + b, 20, 5);
      }
    } else if (m.kind === 'cave') {
      for (const pl of [m.plateA, m.plateB]) {
        const X = tc(pl.tx), Y = tc(pl.ty);
        if (!inV(X, Y, 40)) continue;
        g.save(); g.translate(X, Y + 6);
        rr(g, -22, -16 + (pl.on ? 3 : 0), 44, 32, 6); g.fillStyle = pl.on ? '#7d6c5e' : '#a3907e'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        g.strokeStyle = pl.on ? '#ffd23d' : '#5b6e8a'; g.lineWidth = 3; g.beginPath(); g.arc(0, pl.on ? 3 : 0, 8, 0, 7); g.stroke();
        g.restore();
      }
      const ex = m.exit;
      if (inV(ex.x, ex.y, 200)) {
        g.save(); g.globalCompositeOperation = 'lighter';
        const gr = g.createLinearGradient(0, ex.y - 120, 0, ex.y + 40);
        gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(1, 'rgba(255,240,200,0.35)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(ex.x - 60, ex.y - 120); g.lineTo(ex.x + 60, ex.y - 120); g.lineTo(ex.x + 110, ex.y + 40); g.lineTo(ex.x - 110, ex.y + 40); g.fill();
        g.restore();
      }
    } else if (m.kind === 'mine') {
      if (m.down && inV(m.down.x, m.down.y, 60)) Wd.blit(g, Wd.S.ladderDown(), m.down.x, m.down.y + 12);
    } else if (m.kind === 'sea') {
      const rx = m.rope.x, ry = m.rope.y;
      if (inV(rx, ry, 300)) {
        g.save(); g.globalCompositeOperation = 'lighter';
        const gr = g.createLinearGradient(0, cy, 0, ry + 40);
        gr.addColorStop(0, 'rgba(190,235,255,0.0)'); gr.addColorStop(1, 'rgba(190,235,255,0.22)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(rx - 50, cy); g.lineTo(rx + 50, cy); g.lineTo(rx + 90, ry + 40); g.lineTo(rx - 90, ry + 40); g.fill();
        g.restore();
        g.strokeStyle = '#d9c08a'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(rx + Math.sin(t) * 6, cy); g.quadraticCurveTo(rx + Math.sin(t * 1.3) * 14, (cy + ry) / 2, rx, ry + 10); g.stroke();
        g.beginPath(); g.arc(rx, ry + 14, 8, 0, 7); g.fillStyle = '#e5484d'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      }
    }
  };
  function mineDoor(g, x, y, t) {
    g.save(); g.translate(x, y);
    g.beginPath(); g.moveTo(-34, 0); g.lineTo(-34, -44); g.quadraticCurveTo(0, -78, 34, -44); g.lineTo(34, 0); g.closePath();
    g.fillStyle = '#120d0b'; g.fill();
    g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    for (const sx of [-40, 32]) { g.beginPath(); g.rect(sx, -60, 9, 60); g.fillStyle = '#8a5d36'; g.fill(); g.lineWidth = 3; g.stroke(); }
    g.beginPath(); g.rect(-46, -68, 92, 12); g.fillStyle = '#a8743f'; g.fill(); g.stroke();
    g.beginPath(); g.roundRect(-8, -56, 16, 18, 3); g.fillStyle = '#ffe7a3'; g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,220,130,' + (0.25 + Math.sin(t * 7) * 0.05) + ')'; g.beginPath(); g.arc(0, -47, 22, 0, 7); g.fill();
    g.strokeStyle = '#6b7684'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-14, 0); g.lineTo(-18, 30); g.moveTo(14, 0); g.lineTo(18, 30); g.stroke();
    g.restore();
  }
  function caveDoor(g, x, y) {
    g.save(); g.translate(x, y);
    g.beginPath(); g.moveTo(-42, 2); g.quadraticCurveTo(-46, -50, -6, -66); g.quadraticCurveTo(40, -62, 44, 2); g.closePath();
    g.fillStyle = '#7b6553'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke();
    g.beginPath(); g.moveTo(-30, 2); g.quadraticCurveTo(-32, -38, -4, -50); g.quadraticCurveTo(28, -46, 32, 2); g.closePath();
    const gr = g.createLinearGradient(0, -50, 0, 2);
    gr.addColorStop(0, '#05040a'); gr.addColorStop(1, '#2a2230');
    g.fillStyle = gr; g.fill(); g.stroke();
    g.fillStyle = '#e3c39a';
    for (const [sx, h] of [[-18, 12], [-6, 18], [8, 10], [20, 14]]) { g.beginPath(); g.moveTo(sx - 4, -46 + (sx > 0 ? 2 : 0)); g.lineTo(sx + 4, -46); g.lineTo(sx, -46 + h); g.closePath(); g.fill(); g.lineWidth = 2; g.stroke(); }
    g.strokeStyle = '#4f8a4b'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-40, -30); g.quadraticCurveTo(-48, -10, -42, 4); g.moveTo(40, -36); g.quadraticCurveTo(48, -16, 44, 0); g.stroke();
    g.restore();
  }
  function digMark(g, x, y) {
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(80,50,30,0.35)'; g.beginPath(); g.ellipse(0, 0, 20, 10, 0, 0, 7); g.fill();
    g.strokeStyle = '#5b3b25'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-12, -4); g.lineTo(10, 4); g.moveTo(-8, 5); g.lineTo(12, -5); g.moveTo(-2, -8); g.lineTo(2, 8); g.stroke();
    g.fillStyle = '#8a5a3b';
    for (const [px, py] of [[-16, 4], [14, 6], [6, -8], [-6, 8]]) { g.beginPath(); g.arc(px, py, 3, 0, 7); g.fill(); }
    g.restore();
  }
  function crop(g, x, y, k, t) {
    const st = k >= 1 ? 3 : k >= 0.6 ? 2 : k >= 0.25 ? 1 : 0;
    g.save(); g.translate(x, y);
    const sw = Math.sin(t * 2 + x) * 0.08;
    g.rotate(sw);
    g.strokeStyle = INK; g.lineWidth = 2.5;
    if (st === 0) { g.fillStyle = '#7cc35e'; g.beginPath(); g.ellipse(-4, -6, 5, 3, -0.6, 0, 7); g.ellipse(4, -6, 5, 3, 0.6, 0, 7); g.fill(); g.stroke(); }
    else {
      const h = st === 1 ? 14 : st === 2 ? 22 : 28;
      for (const a of [-0.5, 0, 0.5]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, -h / 2, 4 + st, h / 2, 0, 0, 7); g.fillStyle = st === 3 ? '#4fae4a' : '#6cbf55'; g.fill(); g.stroke(); g.restore(); }
      if (st === 3) { g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.lineTo(0, 14); g.closePath(); g.fillStyle = '#ff8a2a'; g.fill(); g.stroke(); }
    }
    g.restore();
  }

  // ---------- sıralı çizim ----------
  P.drawSorted = function (g, o, m, cx, cy, vw, vh) {
    const L = this._L || (this._L = []);
    L.length = 0;
    const pl = this._pl || (this._pl = []);
    pl.length = 0;
    Wd.visibleProps(m, cx, cy, cx + vw, cy + vh, pl);
    const unread = this.mail.some((id) => !this.mailRead[id].has(o.i));
    const k = this.key(o);
    for (const p of pl) { p.zt = 0; p.zy = p.y; L.push(p); }
    const inV = (x, y, r) => x > cx - r && x < cx + vw + r && y > cy - r && y < cy + vh + r;
    for (const it of m.items) if (inV(it.x, it.y, 40)) { it.zt = 1; it.zy = it.y; L.push(it); }
    for (const e of m.mobs) if (inV(e.x, e.y, 120)) { e.zt = 2; e.zy = e.y; L.push(e); }
    if (m.kind === 'island') for (const n of this.npcs) if (inV(n.x, n.y, 100)) { n.zt = 3; n.zy = n.y; L.push(n); }
    for (const p of this.ps) if (p.map === m && inV(p.x, p.y, 120) && !(p.fade && p.fade.done === false && p.fade.t > 0.2)) { p.zt = 4; p.zy = p.y; L.push(p); }
    for (const kk of this.keys) { const ch = this.prog[kk].chest; if (ch && ch.map === m && !ch.done && inV(ch.x, ch.y, 100)) { ch.zt = 5; ch.zy = ch.y; L.push(ch); } }
    if (m.torches) for (const tq of m.torches) if (inV(tq.x, tq.y, 60)) { tq.zt = 6; tq.zy = tq.y; L.push(tq); }
    L.sort((a, b) => a.zy - b.zy);
    const t = this.gt;
    for (const e of L) {
      switch (e.zt) {
        case 0: {
          if (e.k === 'mailbox') e.flag = unread;
          if (e.k === 'chest') { FG.Art.draw(g, 'chest', e.x, e.y - 20, 46, { open: e.opened.has(e.piece ? k : 'all') }); if (e.locked) Art(g, 'key', e.x + 22, e.y - 40, 18, { color: '#c06bff' }); break; }
          let a = null;
          const tl = TALL[e.k];
          if (tl) for (const p2 of this.ps) if (p2.map === m && p2.y < e.y - 16 && p2.y > e.y - tl[1] * 0.85 && Math.abs(p2.x - e.x) < tl[0] * 0.8) { a = 0.55; break; }
          if (e.shake && (e.k === 'oak' || e.k === 'bush' || e.k === 'berry')) { g.save(); g.translate(e.x, e.y); g.rotate(Math.sin(t * 40) * e.shake * 0.04); g.translate(-e.x, -e.y); Wd.drawProp(g, e, e.x, e.y, t, a); g.restore(); }
          else Wd.drawProp(g, e, e.x, e.y, t, a);
          if (m.kind === 'island' && this.nightK > 0.3 && e.k === 'house') houseGlow(g, e, this.nightK);
          break;
        }
        case 1: this.drawItem(g, e, t); break;
        case 2: this.drawMob(g, e, t); break;
        case 3: this.drawNpc(g, e, o, t); break;
        case 4: this.drawPlayer(g, e, e === o, t); break;
        case 5: this.drawBigChest(g, e, t); break;
        case 6: torch(g, e.x, e.y, t); break;
        default:
      }
    }
  };
  function houseGlow(g, p, k) {
    g.save();
    g.globalAlpha = k;
    g.fillStyle = '#ffd77a';
    for (const x of [30, 118]) g.fillRect(p.x - 88 + x + 2, p.y - 202 + 150 + 2, 24, 22);
    g.restore();
  }
  function torch(g, x, y, t) {
    g.fillStyle = 'rgba(10,10,10,0.25)'; g.beginPath(); g.ellipse(x, y, 10, 4, 0, 0, 7); g.fill();
    g.beginPath(); g.rect(x - 3, y - 36, 6, 36); g.fillStyle = '#8a5d36'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.rect(x - 6, y - 42, 12, 8); g.fillStyle = '#5a5f6b'; g.fill(); g.stroke();
    Wd.flame(g, x, y - 42, 0.42, t + x);
  }
  P.drawItem = function (g, it, t) {
    const b = Math.sin(t * 3 + it.ph) * 3;
    const y = it.y - it.z;
    g.fillStyle = 'rgba(10,15,10,0.22)';
    g.beginPath(); g.ellipse(it.x, it.y + 2, 11, 4, 0, 0, 7); g.fill();
    if (it.k === 'letter') {
      Art(g, 'letter', it.x, y - 16 + b, 30, { rot: Math.sin(t * 2 + it.ph) * 0.15 });
      return;
    }
    const L = LOOT[it.k];
    const art = it.k === 'coin' ? 'coin' : L ? L.art : USE[it.k] ? USE[it.k].art : 'star';
    const col = L ? L.c : USE[it.k] ? USE[it.k].c : null;
    Art(g, art, it.x, y - 14 + b, it.k === 'coin' ? 24 : 28, col ? { color: col } : undefined);
    if (it.n > 1 && it.k !== 'coin') tx(g, '×' + it.n, it.x + 16, y - 4 + b, 13, '#fff', { stroke: INK, sw: 4 });
  };
  P.drawBigChest = function (g, ch, t) {
    const bob = ch.mv > 0.1 ? Math.abs(Math.sin(ch.t * 10)) * 4 : 0;
    g.fillStyle = 'rgba(10,10,10,0.28)';
    g.beginPath(); g.ellipse(ch.x, ch.y + 2, 46, 12, 0, 0, 7); g.fill();
    g.save();
    g.globalCompositeOperation = 'lighter';
    const gs = Wd.glowSprite('#ffc83d');
    const r = 90 + Math.sin(t * 3) * 8;
    g.globalAlpha = 0.5;
    g.drawImage(gs, ch.x - r, ch.y - 40 - r, r * 2, r * 2);
    g.restore();
    Art(g, 'chest', ch.x, ch.y - 34 - bob, 84, { open: false });
    g.strokeStyle = '#c9a24a'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(ch.x - 42, ch.y - 30 - bob); g.lineTo(ch.x - 52, ch.y - 22); g.moveTo(ch.x + 42, ch.y - 30 - bob); g.lineTo(ch.x + 52, ch.y - 22); g.stroke();
  };
  P.drawNpc = function (g, n, o, t) {
    const near = Math.hypot(n.x - o.x, n.y - o.y) < 260;
    if (near && o.map === n.map) n.dir = Isl.dirOf(o.x - n.x, o.y - n.y);
    C.draw(g, n.x, n.y, 80, n.look, { dir: n.dir, t: n.t, seed: n.t, expr: near ? 'happy' : 'idle' });
  };
  P.drawPlayer = function (g, p, own, t) {
    const m = p.map;
    if (p.inv_t > 0 && p.down <= 0 && Math.floor(p.inv_t * 10) % 2 === 0) return;
    const sea = m.kind === 'sea';
    const dir = p.anim.dir;
    const act = p.act;
    let lean = 0;
    if (act) lean = (dir === 'left' ? -1 : dir === 'right' ? 1 : 0) * Math.sin(Math.min(1, act.t / act.dur) * Math.PI) * 0.15;
    if (p.pumping) lean = Math.sin(t * 15) * 0.08;
    const expr = p.down > 0 ? 'dizzy' : p.hurtT > 0 ? 'hurt' : act ? 'angry' : p.hold ? 'focus' : p.fishing && p.fishing.bite ? 'surprise' : sea && p.o2 < 10 ? 'sad' : 'idle';
    const bob = sea ? Math.sin(t * 2 + p.i) * 4 : 0;
    const toolBehind = act && dir === 'up';
    if (toolBehind) this.drawTool(g, p, t);
    if (p.trailT > 0) {
      g.save(); g.globalCompositeOperation = 'lighter';
      const gs = Wd.glowSprite(p.p.color);
      g.globalAlpha = 0.55;
      g.drawImage(gs, p.x - 34, p.y - 22, 68, 40);
      g.restore();
    }
    const po = C.opts(p.anim, {
      t, expr, lean, ko: p.down > 0 ? p.ko : 0, koDir: p.koDir || 1, outfit: sea ? 'diver' : undefined, seed: p.i * 1.7, noShadow: sea,
    });
    if (p.down > 0) po.dir = 'down';
    C.draw(g, p.x, p.y - bob, 84, p.p.look, po);
    if (act && !toolBehind) this.drawTool(g, p, t);
    if (p.hold && (p.hold.kind === 'dig' || p.hold.kind === 'xdig')) shovel(g, p, t);
    if (p.fishing) {
      const f = p.fishing, s = p.fx >= 0 ? 1 : -1;
      const hx = p.x + s * 16, hy = p.y - 40, tx2 = p.x + s * 54, ty2 = p.y - 92;
      g.strokeStyle = '#7a4b25'; g.lineWidth = 4; g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx2, ty2); g.stroke();
      const dip = f.bite ? 6 + Math.sin(t * 30) * 3 : Math.sin(t * 3) * 2;
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx2, ty2); g.quadraticCurveTo((tx2 + f.bx) / 2, Math.max(ty2, f.by) + 20, f.bx, f.by + dip); g.stroke();
      g.beginPath(); g.arc(f.bx, f.by + dip, 6, 0, 7); g.fillStyle = '#e5484d'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      g.fillStyle = '#fff'; g.fillRect(f.bx - 6, f.by + dip - 1, 12, 3);
    }
    if (sea && Math.sin(t * 3 + p.i) > 0.95) { g.beginPath(); g.arc(p.x + 6, p.y - 96, 4, 0, 7); g.strokeStyle = 'rgba(220,245,255,0.8)'; g.lineWidth = 1.5; g.stroke(); }
    void own;
  };
  P.drawTool = function (g, p, t) {
    const a = p.act;
    const k = U.clamp(a.t / a.dur, 0, 1);
    const e = 1 - Math.pow(1 - k, 3);
    const dir = p.anim.dir;
    const s = dir === 'left' ? -1 : 1;
    const hx = p.x + (dir === 'left' ? -18 : dir === 'right' ? 18 : dir === 'up' ? -16 : 18), hy = p.y - 40;
    const ang = (-2.1 + e * 3.1);
    g.save();
    g.translate(hx, hy);
    g.scale(s, 1);
    g.rotate(ang);
    if (a.tool === 'pick') Art(g, 'pickaxe', 0, -26, 40, { rot: 0.7 });
    else {
      Art(g, 'sword', 0, -24, 40, { rot: 0.78 });
      if (k > 0.25 && k < 0.8) {
        g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5;
        g.beginPath(); g.arc(0, 0, 44, -1.9, -0.6); g.stroke();
      }
    }
    g.restore();
    void t;
  };
  function shovel(g, p, t) {
    const s = p.fx >= 0 ? 1 : -1, k = Math.sin(t * 9);
    g.save();
    g.translate(p.x + s * 22, p.y - 30);
    g.scale(s, 1);
    g.rotate(0.6 + k * 0.35);
    g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, 22); g.stroke();
    g.strokeStyle = '#a8743f'; g.lineWidth = 4; g.stroke();
    g.beginPath(); g.moveTo(-9, 20); g.lineTo(9, 20); g.lineTo(7, 38); g.quadraticCurveTo(0, 44, -7, 38); g.closePath();
    g.fillStyle = '#9aa4b2'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    g.restore();
  }
  P.drawMob = function (g, e, t) {
    const hurt = e.hurt > 0.2;
    if (e.k === 'slime' || e.k === 'boss') {
      const R = e.k === 'boss' ? 54 : 20;
      const sq = e.z > 0 ? 1.12 : e.land > 0 ? 0.78 : 1 + Math.sin(t * 5 + e.max) * 0.04;
      const melt = e.melt ? 1 - e.melt : 1;
      g.fillStyle = 'rgba(10,15,10,0.25)';
      g.beginPath(); g.ellipse(e.x, e.y + 2, R * 1.05, R * 0.32, 0, 0, 7); g.fill();
      g.save();
      g.translate(e.x, e.y - e.z);
      g.scale(1 / sq, sq * melt);
      g.beginPath();
      g.moveTo(-R, 0); g.quadraticCurveTo(-R * 1.05, -R * 1.5, 0, -R * 1.55); g.quadraticCurveTo(R * 1.05, -R * 1.5, R, 0); g.closePath();
      g.fillStyle = hurt ? '#ffffff' : e.col || '#c06bff';
      g.globalAlpha = 0.95;
      g.fill();
      g.globalAlpha = 1;
      g.lineWidth = e.k === 'boss' ? 4 : 3; g.strokeStyle = INK; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath(); g.ellipse(-R * 0.4, -R * 1.05, R * 0.22, R * 0.14, -0.5, 0, 7); g.fill();
      g.fillStyle = INK;
      const ey = -R * 0.72;
      g.beginPath(); g.ellipse(-R * 0.32, ey, R * 0.11, R * 0.17, 0, 0, 7); g.ellipse(R * 0.32, ey, R * 0.11, R * 0.17, 0, 0, 7); g.fill();
      g.restore();
      if (e.k === 'boss') {
        Art(g, 'crown', e.x, e.y - e.z - R * 1.62 * (e.z > 0 ? 1.12 : e.land > 0 ? 0.78 : 1), 46);
        const w = 120, x0 = e.x - w / 2, y0 = e.y - e.z - R * 2 - 24;
        rr(g, x0, y0, w, 12, 6); g.fillStyle = 'rgba(10,10,20,0.6)'; g.fill();
        rr(g, x0, y0, w * U.clamp(e.hp / e.max, 0, 1), 12, 6); g.fillStyle = '#c06bff'; g.fill();
        rr(g, x0, y0, w, 12, 6); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      }
      return;
    }
    if (e.k === 'bat') {
      const y = e.y - e.z, f = Math.sin(t * 22 + e.max);
      g.fillStyle = 'rgba(10,10,10,0.2)'; g.beginPath(); g.ellipse(e.x, e.y + 2, 12, 4, 0, 0, 7); g.fill();
      g.save(); g.translate(e.x, y);
      g.fillStyle = hurt ? '#fff' : '#5b4a6e'; g.strokeStyle = INK; g.lineWidth = 2.5;
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(s * 6, -2); g.quadraticCurveTo(s * 20, -16 - f * 10, s * 30, -4 - f * 8); g.quadraticCurveTo(s * 22, 0, s * 18, 6); g.quadraticCurveTo(s * 12, 2, s * 6, 6); g.closePath(); g.fill(); g.stroke();
      }
      g.beginPath(); g.ellipse(0, 0, 10, 11, 0, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-7, -8); g.lineTo(-4, -16); g.lineTo(-1, -9); g.moveTo(7, -8); g.lineTo(4, -16); g.lineTo(1, -9); g.fill(); g.stroke();
      g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(-4, -2, 2.2, 0, 7); g.arc(4, -2, 2.2, 0, 7); g.fill();
      g.restore();
      return;
    }
    if (e.k === 'crab') {
      const w = Math.sin(t * 14) * (Math.abs(e.vx) + Math.abs(e.vy) > 20 ? 1 : 0);
      g.fillStyle = 'rgba(10,10,10,0.22)'; g.beginPath(); g.ellipse(e.x, e.y + 2, 20, 6, 0, 0, 7); g.fill();
      g.save(); g.translate(e.x, e.y - 8);
      g.strokeStyle = INK; g.lineWidth = 2.5;
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(s * 10, 2 + k * 3); g.lineTo(s * (20 + k * 2), 8 + k * 2 + (k % 2 ? w : -w) * 3); g.stroke(); }
      g.fillStyle = hurt ? '#fff' : '#ff7a4a';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 22, -8 + w * 2, 8, 6, s * 0.4, 0, 7); g.fill(); g.stroke(); }
      g.beginPath(); g.ellipse(0, 0, 16, 11, 0, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-5, -8); g.lineTo(-6, -16); g.moveTo(5, -8); g.lineTo(6, -16); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(-6, -17, 3.5, 0, 7); g.arc(6, -17, 3.5, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(-6, -17, 1.6, 0, 7); g.arc(6, -17, 1.6, 0, 7); g.fill();
      g.restore();
      return;
    }
    if (e.k === 'jelly') {
      const y = e.y - 30 + Math.sin(t * 2 + e.max) * 4;
      g.save(); g.translate(e.x, y);
      g.strokeStyle = 'rgba(255,170,240,0.7)'; g.lineWidth = 3;
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * 6, 0); g.quadraticCurveTo(k * 6 + Math.sin(t * 4 + k) * 6, 18, k * 5 + Math.sin(t * 3 + k) * 8, 34); g.stroke(); }
      g.beginPath(); g.moveTo(-20, 2); g.quadraticCurveTo(-20, -24, 0, -24); g.quadraticCurveTo(20, -24, 20, 2); g.quadraticCurveTo(0, -4, -20, 2); g.closePath();
      g.fillStyle = hurt ? 'rgba(255,255,255,0.9)' : 'rgba(255,140,230,0.55)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-7, -14, 5, 3, -0.4, 0, 7); g.fill();
      g.restore();
    }
  };
  P.drawParts = function (g, m, cx, cy, vw, vh) {
    const P2 = m.fx;
    if (!P2.length) return;
    for (const p of P2) {
      if (p.x < cx - 20 || p.x > cx + vw + 20 || p.y < cy - 20 || p.y > cy + vh + 20) continue;
      const a = U.clamp(p.life / p.max, 0, 1);
      g.globalAlpha = p.k === 'o' ? a * 0.9 : a;
      if (p.k === 's') { g.fillStyle = p.c; g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
      else if (p.k === 'l') { g.strokeStyle = p.c; g.lineWidth = p.s * 0.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); g.stroke(); }
      else if (p.k === 'o') { g.strokeStyle = p.c; g.lineWidth = 1.5; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 7); g.stroke(); }
      else if (p.k === 'st') { g.fillStyle = p.c; g.beginPath(); g.moveTo(p.x, p.y - p.s); g.lineTo(p.x + p.s * 0.3, p.y - p.s * 0.3); g.lineTo(p.x + p.s, p.y); g.lineTo(p.x + p.s * 0.3, p.y + p.s * 0.3); g.lineTo(p.x, p.y + p.s); g.lineTo(p.x - p.s * 0.3, p.y + p.s * 0.3); g.lineTo(p.x - p.s, p.y); g.lineTo(p.x - p.s * 0.3, p.y - p.s * 0.3); g.fill(); }
      else { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s / 2, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  };

  // ---------- ışık ----------
  P.lightsOf = function (o, m, cx, cy, vw, vh) {
    const out = this._lights || (this._lights = []);
    out.length = 0;
    const t = this.gt;
    const add = (x, y, r, c, ga, k) => { if (x + r > cx && x - r < cx + vw && y + r > cy && y - r < cy + vh) out.push(x, y, r, c, ga, k == null ? 1 : k); };
    const isl = m.kind === 'island';
    for (const p of this.ps) {
      if (p.map !== m) continue;
      const base = isl ? 150 + p.tools.lamp * 40 + (p.lightT > 0 ? 200 : 0) : m.kind === 'sea' ? 150 + p.tools.lamp * 55 + (p.lightT > 0 ? 200 : 0) : this.lightR(p);
      add(p.x, p.y - 40, base + Math.sin(t * 9 + p.i) * 4, isl ? null : '#ffe2a8', 0.18, isl ? 0.8 : 1);
      if (p.flareT > 0) add(p.x, p.y - 60, 280, p.p.color, 0.5);
    }
    if (m.torches) for (const q of m.torches) add(q.x, q.y - 40, 230 + Math.sin(t * 11 + q.x) * 8, '#ff9a3d', 0.55);
    for (const q of m.trails) add(q.x, q.y, 30, null, 0, 0.6 * Math.min(1, q.life / 30));
    for (const kk of this.keys) { const ch = this.prog[kk].chest; if (ch && ch.map === m && !ch.done) add(ch.x, ch.y - 30, 150, '#ffc83d', 0.4); }
    if (isl) {
      const s = m.spots;
      add(tc(s.camp[0]), tc(s.camp[1]) - 20, 290 + Math.sin(t * 8) * 10, '#ff8a3d', 0.6, 0.95);
      const pl = this._pl2 || (this._pl2 = []);
      pl.length = 0;
      Wd.visibleProps(m, cx - 200, cy - 200, cx + vw + 200, cy + vh + 200, pl);
      for (const p of pl) {
        if (p.k === 'lamp') add(p.x, p.y - 96, 170, '#ffd77a', 0.45, 0.8);
        else if (p.k === 'house') { add(p.x - 44, p.y - 40, 90, '#ffd77a', 0.35, 0.6); add(p.x + 44, p.y - 40, 90, '#ffd77a', 0.35, 0.6); }
        else if (p.k === 'lighthouse') add(p.x, p.y - 260, 260, '#fff1b3', 0.5, 0.85);
        else if (p.k === 'stall') add(p.x, p.y - 60, 120, '#ffd77a', 0.3, 0.6);
      }
    } else {
      const pl = this._pl2 || (this._pl2 = []);
      pl.length = 0;
      Wd.visibleProps(m, cx - 200, cy - 200, cx + vw + 200, cy + vh + 200, pl);
      for (const p of pl) {
        if (p.k === 'crystal') add(p.x, p.y - 30, 170, Wd.CRY[p.v % 3][0], 0.55);
        else if (p.k === 'gmush') add(p.x, p.y - 14, 100, '#3ee0c0', 0.45);
        else if (p.k === 'ladderUp') add(p.x, p.y - 40, 190, '#fff1d6', 0.3);
        else if (p.k === 'elevator') add(p.x, p.y - 60, 120, '#ffd23d', 0.3);
        else if (p.k === 'beam') add(p.x, p.y - 74, 130, '#ffd77a', 0.4);
        else if (p.k === 'chest' && !p.opened.size) add(p.x, p.y - 20, 80, '#ffc83d', 0.3);
      }
      if (m.kind === 'cave') add(m.exit.x, m.exit.y - 40, 300, '#fff1d6', 0.25);
      if (m.kind === 'sea') { add(m.rope.x, m.rope.y, 280, '#bfe9ff', 0.2); for (const e of m.mobs) if (e.k === 'jelly') add(e.x, e.y - 30, 90, '#ff9cf0', 0.45); }
      if (m.kind === 'mine' && m.down) add(m.down.x, m.down.y, 70, '#ffd23d', 0.2);
      for (const it of m.items) {
        const L = LOOT[it.k];
        if (it.k === 'letter' || (L && (L.art === 'gem' || L.art === 'crystal' || it.k === 'pearl'))) add(it.x, it.y - 14, 70, it.k === 'letter' ? '#fff1d6' : L.c || '#fff', 0.35);
      }
    }
    return out;
  };
  const TINT = { island: [10, 14, 44], cave: [5, 4, 10], mine: [6, 5, 5], sea: [2, 20, 42] };
  P.drawLight = function (g, o, m, cx, cy, vw, vh, d) {
    const v = o.view, z = this.zoom;
    if (m.kind === 'island') {
      const h = this.hours();
      const sun = h > 16.6 && h < 20.4 ? (1 - Math.abs(h - 18.5) / 1.9) * 0.22 : h < 7.2 ? (7.2 - h) * 0.12 : 0;
      if (sun > 0.01) { g.fillStyle = 'rgba(255,128,60,' + sun.toFixed(3) + ')'; g.fillRect(v.x, v.y, v.w, v.h); }
    }
    if (d < 0.02) return;
    const dc = D.dark, dg = D.dg;
    const tn = TINT[m.kind];
    dg.globalCompositeOperation = 'source-over';
    dg.clearRect(0, 0, v.w, v.h);
    dg.fillStyle = 'rgba(' + tn[0] + ',' + tn[1] + ',' + tn[2] + ',' + d.toFixed(3) + ')';
    dg.fillRect(0, 0, v.w, v.h);
    dg.globalCompositeOperation = 'destination-out';
    const ls = this.lightsOf(o, m, cx, cy, vw, vh);
    const spr = Wd.lightSprite();
    for (let i = 0; i < ls.length; i += 6) {
      const sx = (ls[i] - cx) * z, sy = (ls[i + 1] - cy) * z, r = ls[i + 2] * z;
      dg.globalAlpha = ls[i + 5];
      dg.drawImage(spr, sx - r, sy - r, r * 2, r * 2);
    }
    dg.globalAlpha = 1;
    dg.globalCompositeOperation = 'source-over';
    g.drawImage(dc, 0, 0, v.w, v.h, v.x, v.y, v.w, v.h);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < ls.length; i += 6) {
      const c = ls[i + 3];
      if (!c) continue;
      const sx = (ls[i] - cx) * z, sy = (ls[i + 1] - cy) * z, r = ls[i + 2] * z * 0.62;
      g.globalAlpha = ls[i + 4] * Math.min(1, d * 1.3);
      g.drawImage(Wd.glowSprite(c), v.x + sx - r, v.y + sy - r, r * 2, r * 2);
    }
    g.restore();
  };
  P.drawSeaFx = function (g, o, v) {
    const t = this.gt;
    g.save();
    g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
    g.fillStyle = 'rgba(30,120,170,0.10)';
    g.fillRect(v.x, v.y, v.w, v.h);
    g.globalCompositeOperation = 'lighter';
    const dep = U.clamp(o.y / (o.map.h * TS), 0, 1);
    g.fillStyle = 'rgba(190,235,255,' + (0.07 * (1 - dep * 0.8)).toFixed(3) + ')';
    for (let k = 0; k < 4; k++) {
      const x = v.x + ((k * 0.27 + t * 0.012 + Math.sin(t * 0.3 + k) * 0.02) % 1) * v.w * 1.2 - v.w * 0.1;
      g.beginPath(); g.moveTo(x, v.y); g.lineTo(x + 70, v.y); g.lineTo(x + 230, v.y + v.h); g.lineTo(x + 90, v.y + v.h); g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(230,250,255,0.35)';
    for (let k = 0; k < 26; k++) {
      const x = v.x + ((k * 97.3 + t * 8) % v.w), y = v.y + ((k * 61.7 + t * (10 + (k % 5) * 3)) % v.h);
      g.fillRect(x, y, 2, 2);
    }
    g.restore();
  };

  // konuşma balonu: ekranı kesmez, birkaç saniye sonra kaybolur
  P.drawBubble = function (g, x, y, text, life) {
    const fs = 17, lines = wrap(text, fs, 270, true);
    let w = 0;
    for (const ln of lines) w = Math.max(w, measure(ln, fs, { body: true, weight: 700 }));
    w += 28;
    const h = lines.length * fs * 1.38 + 18;
    const pop = Math.min(1, (3.4 - Math.min(3.4, life)) * 8 + 0.6);
    g.save();
    g.globalAlpha = Math.min(1, life * 3);
    g.translate(x, y);
    g.scale(pop, pop);
    rr(g, -w / 2, -h, w, h, 14);
    g.fillStyle = CREAM; g.fill();
    g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(-9, -1.5); g.lineTo(0, 12); g.lineTo(9, -1.5); g.closePath();
    g.fillStyle = CREAM; g.fill(); g.stroke();
    g.fillRect(-8, -4, 16, 3);
    lines.forEach((ln, i) => tx(g, ln, 0, -h + 9 + fs * 0.7 + i * fs * 1.38, fs, '#3a3326', { body: true, weight: 700 }));
    g.restore();
  };
  // ---------- zemindeki parlayan ayak izleri (karakterlerin altında) ----------
  P.drawTrails = function (g, m, cx, cy, vw, vh, dark) {
    const tr = m.trails;
    if (!tr.length) return;
    const glow = dark > 0.3;
    for (const p of tr) {
      if (p.x < cx - 20 || p.x > cx + vw + 20 || p.y < cy - 20 || p.y > cy + vh + 20) continue;
      const a = Math.min(1, p.life / 30);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a + Math.PI / 2);
      g.scale(1, 0.8);
      if (glow) { g.globalAlpha = a * 0.5; g.drawImage(Wd.glowSprite(p.c), -14, -16, 28, 32); }
      g.globalAlpha = a * (glow ? 0.95 : 0.75);
      g.fillStyle = 'rgba(20,16,30,0.35)';
      g.beginPath(); g.ellipse(0, 3.5, 5.5, 7.5, 0, 0, 7); g.fill();
      g.fillStyle = p.c;
      g.beginPath(); g.ellipse(0, 2, 5, 7, 0, 0, 7); g.fill();
      for (const [dx, dy] of [[-5, -7], [0, -9], [5, -7]]) { g.beginPath(); g.arc(dx, dy, 2.2, 0, 7); g.fill(); }
      g.restore();
    }
  };
  P.drawLabels = function (g, o, m, cx, cy, vw, vh) {
    const t = this.gt;

    // diğer oyuncular: isim, bayılma işareti, fişek
    for (const p of this.ps) {
      if (p.map !== m) continue;
      if (p !== o) {
        const y = p.y - 104;
        const w = tx(g, p.p.name, -9999, -9999, 16, '#fff') + 18;
        rr(g, p.x - w / 2, y - 12, w, 24, 12); g.fillStyle = p.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        tx(g, p.p.name, p.x, y, 16, '#fff', { stroke: INK, sw: 3 });
      }
      if (p.down > 0 && p !== o) {
        const y = p.y - 120 + Math.sin(t * 5) * 4;
        rr(g, p.x - 70, y - 16, 140, 32, 16); g.fillStyle = '#e5484d'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        tx(g, 'Kaldır · ' + Math.ceil(p.down), p.x, y, 17, '#fff');
      }
      if (p.flareT > 0) {
        g.save(); g.globalCompositeOperation = 'lighter';
        const gr = g.createLinearGradient(0, p.y - 700, 0, p.y - 60);
        gr.addColorStop(0, U.rgba(p.p.color, 0)); gr.addColorStop(1, U.rgba(p.p.color, 0.5));
        g.fillStyle = gr; g.fillRect(p.x - 10, p.y - 700, 20, 640);
        g.restore();
      }
      if (p.hold && p.hold.need < 100) {
        const k2 = U.clamp(p.hold.t / p.hold.need, 0, 1);
        g.beginPath(); g.arc(p.x, p.y - 112, 15, 0, 7); g.fillStyle = 'rgba(10,12,24,0.6)'; g.fill();
        g.beginPath(); g.arc(p.x, p.y - 112, 15, -Math.PI / 2, -Math.PI / 2 + k2 * Math.PI * 2); g.strokeStyle = GOLD; g.lineWidth = 5; g.stroke();
      }
      if (p.fishing && p.fishing.bite) {
        const s = 1 + Math.sin(t * 20) * 0.1;
        g.save(); g.translate(p.fishing.bx, p.fishing.by - 34); g.scale(s, s);
        g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fillStyle = GOLD; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        tx(g, '!', 0, 1, 20, INK);
        g.restore();
      }
    }
    // teslim edilebilecek sipariş varsa ilan tahtasının üstünde işaret
    if (m.kind === 'island' && m.board && this.canDeliver(o)) {
      const b = m.board, my = b.y - 150 + Math.sin(t * 4) * 4;
      g.beginPath(); g.arc(b.x, my, 15, 0, 7); g.fillStyle = GOLD; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      Art(g, 'coin', b.x, my, 18);
    }
    // NPC adları, konuşma balonları ve "yeni bilgi" işareti
    for (const n of this.npcs) {
      if (n.map !== m || n.x < cx - 200 || n.x > cx + vw + 200 || n.y < cy - 60 || n.y > cy + vh + 200) continue;
      const d = Math.hypot(n.x - o.x, n.y - o.y);
      const y = n.y - 100;
      let top = n.y - 90;
      if (d <= 300) {
        const lab = n.name;
        const w = tx(g, lab, -9999, -9999, 16, INK) + 20;
        rr(g, n.x - w / 2, y - 13, w, 26, 13); g.fillStyle = CREAM; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        tx(g, lab, n.x, y, 16, INK);
        top = y - 18;
      }
      if (n.say) this.drawBubble(g, n.x, top - 10, n.say.text, n.say.t);
      else if (d > 125 && this.npcNews(o, n)) {
        const my = top - 20 + Math.sin(t * 4 + n.t) * 4;
        g.beginPath(); g.arc(n.x, my, 15, 0, 7); g.fillStyle = GOLD; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        tx(g, '!', n.x, my + 1, 21, INK);
      }
    }
    // tabelalar
    if (m.kind === 'island') {
      const pl = this._pl || [];
      for (const p of pl) if (p.k === 'sign' && Math.hypot(p.x - o.x, p.y - o.y) < 240) {
        const w = tx(g, p.label, -9999, -9999, 15, INK) + 18;
        rr(g, p.x - w / 2, p.y - 92, w, 24, 6); g.fillStyle = '#e8d2a8'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        tx(g, p.label, p.x, p.y - 80, 15, INK);
      }
    }
    // kendi hedef ipucu
    const tg = o.tgt;
    if (tg && !o.ui && !o.fade && o.down <= 0 && !o.act && !(o.hold && o.hold.kind === 'pump' && false)) {
      const lab = tg.label;
      const dev = o.p.device;
      const capW = 30;
      const w = tx(g, lab, -9999, -9999, 17, INK) + capW + 26;
      const x0 = o.x - w / 2, y0 = o.y - 142;
      rr(g, x0, y0 - 17, w, 34, 17); g.fillStyle = 'rgba(244,236,220,0.95)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      const cw = cap(g, dev, 'a', x0 + 8, y0, 24);
      tx(g, lab, x0 + 14 + cw, y0, 17, INK, { align: 'left' });
    }
    void cx; void cy; void vw; void vh;
  };

  // ---------- arayüz ----------
  const hudK = (v) => U.clamp(Math.min(v.w / 957, v.h / 537), 1, 1.3);
  P.drawHud = function (g, o) {
    const v = o.view, k = hudK(v), p = o.p, m = o.map;
    // durum kartı
    const x0 = v.x + 12, y0 = v.y + 12, w = 300 * k, h = 74 * k;
    card(g, x0, y0, w, h, 16 * k, CREAM, 3);
    g.beginPath(); g.arc(x0 + 37 * k, y0 + h / 2, 27 * k, 0, 7); g.fillStyle = p.color; g.fill();
    C.drawPortrait(g, p.look, x0 + 37 * k, y0 + h / 2, 25 * k, { bg: false });
    g.beginPath(); g.arc(x0 + 37 * k, y0 + h / 2, 27 * k, 0, 7); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    tx(g, FX.fit ? p.name : p.name, x0 + 72 * k, y0 + 23 * k, 20 * k, INK, { align: 'left' });
    for (let i = 0; i < o.maxHp; i++) {
      const hx = x0 + 82 * k + i * 22 * k, hy = y0 + 51 * k;
      if (i < o.hp) Art(g, 'heart', hx, hy, 19 * k);
      else Art(g, 'heart', hx, hy, 19 * k, { alpha: 0.22 });
    }
    Art(g, 'coin', x0 + w - 86 * k, y0 + 24 * k, 22 * k);
    tx(g, String(o.gold), x0 + w - 14 * k, y0 + 24 * k, 22 * k, INK, { align: 'right' });
    tx(g, o.score + ' puan', x0 + w - 14 * k, y0 + 52 * k, 14 * k, MUTED, { align: 'right', body: true, weight: 700 });
    let yy = y0 + h + 10;
    // hava
    if (m.kind === 'sea') {
      const mx = this.maxO2(o), q = U.clamp(o.o2 / mx, 0, 1);
      card(g, x0, yy, w, 30 * k, 15 * k, 'rgba(12,30,48,0.85)', 2.5);
      Art(g, 'tank', x0 + 18 * k, yy + 15 * k, 20 * k);
      rr(g, x0 + 36 * k, yy + 9 * k, w - 50 * k, 12 * k, 6 * k); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fill();
      rr(g, x0 + 36 * k, yy + 9 * k, (w - 50 * k) * q, 12 * k, 6 * k); g.fillStyle = q < 0.25 ? (Math.sin(this.gt * 12) > 0 ? '#ff5b4a' : '#ff9c7a') : '#5ee6ff'; g.fill();
      tx(g, 'Hava ' + Math.ceil(o.o2) + ' sn', x0 + w / 2 + 18 * k, yy + 15 * k, 13 * k, '#fff', { body: true, weight: 800 });
      yy += 40 * k;
    }
    // etkiler
    const eff = [];
    if (o.trailT > 0) eff.push(['potion', USE.trail.c, o.trailT]);
    if (o.lightT > 0) eff.push(['potion', USE.light.c, o.lightT]);
    if (o.flareT > 0) eff.push(['star', p.color, o.flareT]);
    eff.forEach(([a, c, s], i) => {
      const ex = x0 + i * 74 * k;
      card(g, ex, yy, 66 * k, 28 * k, 14 * k, 'rgba(20,23,38,0.82)', 2);
      Art(g, a, ex + 15 * k, yy + 14 * k, 18 * k, { color: c });
      tx(g, Math.ceil(s) + ' sn', ex + 44 * k, yy + 14 * k, 13 * k, '#fff', { body: true, weight: 800 });
    });
    if (eff.length) yy += 38 * k;
    // hedef kartı ve pusula oku
    const gl = o.goal;
    if (gl && !o.ui && !o.bigMap) {
      const gh = gl.sub ? 62 * k : 48 * k;
      card(g, x0, yy, w, gh, 14 * k, 'rgba(20,23,38,0.84)', 2);
      Art(g, 'map', x0 + 22 * k, yy + gh / 2, 24 * k);
      tx(g, 'HEDEF', x0 + 44 * k, yy + 14 * k, 11 * k, GOLD, { align: 'left', body: true, weight: 800 });
      tx(g, gl.t, x0 + 44 * k, yy + 32 * k, 14.5 * k, '#fff', { align: 'left', body: true, weight: 700 });
      if (gl.sub) tx(g, '→ ' + gl.sub, x0 + 44 * k, yy + 50 * k, 13 * k, '#9fd3ff', { align: 'left', body: true, weight: 700 });
      if (gl.x != null) this.goalArrow(g, o, gl, k);
    }
    // saat ve parçalar
    const cw = 186 * k, ch = 68 * k, cx0 = v.x + v.w - cw - 12, cy0 = v.y + 12;
    card(g, cx0, cy0, cw, ch, 16 * k, CREAM, 3);
    const hr = this.hours();
    const night = hr >= 19 || hr < 6.5;
    Art(g, night ? 'moon' : 'sun', cx0 + 32 * k, cy0 + ch / 2, 34 * k);
    const hh = Math.floor(hr) % 24, mm = Math.floor((hr % 1) * 6) * 10;
    tx(g, 'Gün ' + this.day + ' / ' + this.L.days, cx0 + 60 * k, cy0 + 22 * k, 14 * k, MUTED, { align: 'left', body: true, weight: 800 });
    tx(g, (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm, cx0 + 60 * k, cy0 + 46 * k, 26 * k, INK, { align: 'left' });
    const left = Math.max(0, this.total - this.t);
    if (left < 120) tx(g, U.fmtTime(left), cx0 + cw - 12 * k, cy0 + 46 * k, 18 * k, left < 30 ? '#e5484d' : MUTED, { align: 'right' });
    // parça şeridi
    const pr = this.prog[this.key(o)];
    const n = this.need.length, sz = 38 * k, gap = 8 * k;
    const sw = n * sz + (n - 1) * gap + 20 * k;
    const sx0 = v.x + v.w - sw - 12, sy0 = cy0 + ch + 8;
    card(g, sx0, sy0, sw, sz + 16 * k, 14 * k, 'rgba(20,23,38,0.82)', 2.5);
    this.need.forEach((pc, i) => {
      const px = sx0 + 10 * k + i * (sz + gap) + sz / 2, py = sy0 + 8 * k + sz / 2;
      g.beginPath(); g.arc(px, py, sz / 2, 0, 7);
      g.fillStyle = pr[pc] ? '#f1d69e' : 'rgba(255,255,255,0.08)'; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = pr[pc] ? INK : 'rgba(255,255,255,0.3)'; g.stroke();
      Art(g, PIECE[pc].art, px, py, sz * 0.62, pr[pc] ? undefined : { alpha: 0.45 });
    });
    if (this.complete(this.key(o)) && !pr.dug) {
      const pul = 1 + Math.sin(this.gt * 5) * 0.06;
      tx(g, 'Haritada çarpı var · Y basılı tut', sx0 + sw - 8, sy0 + sz + 34 * k, 14 * k * pul, GOLD, { align: 'right', stroke: INK, sw: 4 });
    } else if (pr.chest && !pr.chest.done) tx(g, 'Sandığı meydana taşıyın', sx0 + sw - 8, sy0 + sz + 34 * k, 14 * k, GOLD, { align: 'right', stroke: INK, sw: 4 });
    // eşya çubuğu
    this.drawBar(g, o, k);
    // küçük harita
    this.drawMini(g, o, k);
    // bildirimler
    let ty2 = v.y + v.h - 22 - (o.bag.length ? 0 : 0);
    const tx0 = v.x + 14;
    for (const ts of o.toasts) {
      const a = Math.min(1, ts.t / 0.4) * Math.min(1, (3.2 - ts.t) / 0.15 + 0.2);
      g.globalAlpha = U.clamp(a, 0, 1);
      const tw2 = tx(g, ts.text, -9999, -9999, 16 * k, INK, { body: true, weight: 800 }) + (ts.art ? 40 : 18) * k;
      card(g, tx0, ty2 - 17 * k, tw2, 34 * k, 17 * k, CREAM, 2.5, false);
      let ix = tx0 + 12 * k;
      if (ts.art) { this.drawIcon(g, ts.art, tx0 + 20 * k, ty2, 22 * k); ix = tx0 + 34 * k; }
      tx(g, ts.text, ix, ty2, 16 * k, INK, { align: 'left', body: true, weight: 800 });
      g.globalAlpha = 1;
      ty2 -= 42 * k;
    }
    // başlık
    if (o.banner) this.drawBanner(g, o, k);
    // başka haritadaki fişekler ve bayılan arkadaşlar
    let ny = v.y + 12 + h + (m.kind === 'sea' ? 40 * k : 0) + (eff.length ? 38 * k : 0) + 10;
    for (const p2 of this.ps) {
      if (p2 === o) continue;
      if (p2.map === m) {
        if (p2.flareT > 0 || p2.down > 0) this.edgeArrow(g, o, p2, k);
        continue;
      }
      if (p2.flareT > 0 || p2.down > 0) {
        const lab = p2.p.name + (p2.down > 0 ? ' bayıldı · ' : ' · ') + p2.map.name;
        const w2 = tx(g, lab, -9999, -9999, 14 * k, '#fff', { body: true, weight: 800 }) + 44 * k;
        card(g, v.x + 12, ny, w2, 28 * k, 14 * k, p2.down > 0 ? '#c93b3b' : 'rgba(20,23,38,0.85)', 2);
        C.drawPortrait(g, p2.p.look, v.x + 12 + 16 * k, ny + 14 * k, 11 * k, { bg: false });
        tx(g, lab, v.x + 12 + 32 * k, ny + 14 * k, 14 * k, '#fff', { align: 'left', body: true, weight: 800 });
        ny += 34 * k;
      }
    }
  };
  P.drawIcon = function (g, id, x, y, s) {
    if (id === 'coin') return Art(g, 'coin', x, y, s);
    if (LOOT[id]) return Art(g, LOOT[id].art, x, y, s, LOOT[id].c ? { color: LOOT[id].c } : undefined);
    if (USE[id]) return Art(g, USE[id].art, x, y, s, USE[id].c ? { color: USE[id].c } : undefined);
    try { Art(g, id, x, y, s); } catch (e) { /* bilinmeyen simge */ }
  };
  // hedef ekranda değilse kenarda yön oku; ekrandaysa üstünde altın işaret
  P.goalArrow = function (g, o, gl, k) {
    const v = o.view, z = this.zoom;
    const sx = v.x + (gl.x - o.camX) * z, sy = v.y + (gl.y - 30 - o.camY) * z;
    const d = Math.hypot(gl.x - o.x, gl.y - o.y);
    if (sx > v.x + 40 && sx < v.x + v.w - 40 && sy > v.y + 90 && sy < v.y + v.h - 90) {
      if (d < 140) return;
      const by = sy - 50 * z + Math.sin(this.gt * 4) * 5;
      g.beginPath(); g.moveTo(sx, by + 14 * k); g.lineTo(sx - 12 * k, by - 4 * k); g.lineTo(sx + 12 * k, by - 4 * k); g.closePath();
      g.fillStyle = GOLD; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      return;
    }
    const ccx = v.x + v.w / 2, ccy = v.y + v.h / 2;
    const a = Math.atan2(sy - ccy, sx - ccx);
    const rx = v.w / 2 - 54, ry = v.h / 2 - 96;
    const s = Math.min(rx / Math.abs(Math.cos(a) || 1e-6), ry / Math.abs(Math.sin(a) || 1e-6));
    const ax = ccx + Math.cos(a) * s, ay = ccy + Math.sin(a) * s;
    const pulse = 1 + Math.sin(this.gt * 5) * 0.06;
    g.save(); g.translate(ax, ay); g.rotate(a); g.scale(pulse, pulse);
    g.beginPath(); g.moveTo(30 * k, 0); g.lineTo(8 * k, -16 * k); g.lineTo(8 * k, 16 * k); g.closePath();
    g.fillStyle = GOLD; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.restore();
    g.beginPath(); g.arc(ax, ay, 19 * k, 0, 7); g.fillStyle = CREAM; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    Art(g, 'map', ax, ay, 22 * k);
    const m = Math.round(d / TS);
    tx(g, m + ' m', ax, ay + 32 * k, 13 * k, '#fff', { body: true, weight: 800, stroke: INK, sw: 3 });
  };
  P.edgeArrow = function (g, o, p2, k) {
    const v = o.view, z = this.zoom;
    const sx = v.x + (p2.x - o.camX) * z, sy = v.y + (p2.y - 50 - o.camY) * z;
    if (sx > v.x + 30 && sx < v.x + v.w - 30 && sy > v.y + 30 && sy < v.y + v.h - 30) return;
    const ccx = v.x + v.w / 2, ccy = v.y + v.h / 2;
    const a = Math.atan2(sy - ccy, sx - ccx);
    const rx = v.w / 2 - 40, ry = v.h / 2 - 40;
    const s = Math.min(rx / Math.abs(Math.cos(a) || 1e-6), ry / Math.abs(Math.sin(a) || 1e-6));
    const ax = ccx + Math.cos(a) * s, ay = ccy + Math.sin(a) * s;
    g.save(); g.translate(ax, ay); g.rotate(a);
    g.beginPath(); g.moveTo(26 * k, 0); g.lineTo(6 * k, -14 * k); g.lineTo(6 * k, 14 * k); g.closePath();
    g.fillStyle = p2.down > 0 ? '#e5484d' : p2.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    g.restore();
    g.beginPath(); g.arc(ax, ay, 18 * k, 0, 7); g.fillStyle = p2.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    C.drawPortrait(g, p2.p.look, ax, ay, 16 * k, { bg: false });
  };
  P.drawBar = function (g, o, k) {
    const v = o.view, dev = o.p.device;
    const w = 300 * k, h = 58 * k, x0 = v.x + v.w / 2 - w / 2, y0 = v.y + v.h - h - 12;
    card(g, x0, y0, w, h, 18 * k, CREAM, 3);
    const s = o.bag[o.sel];
    if (!s) tx(g, 'Çanta boş · Nuri Usta\'dan eşya al', x0 + w / 2, y0 + h / 2, 15 * k, MUTED, { body: true, weight: 700 });
    else {
      g.beginPath(); g.arc(x0 + 32 * k, y0 + h / 2, 22 * k, 0, 7); g.fillStyle = '#efe0bf'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      this.drawIcon(g, s.id, x0 + 32 * k, y0 + h / 2, 30 * k);
      tx(g, USE[s.id].n, x0 + 62 * k, y0 + 21 * k, 17 * k, INK, { align: 'left' });
      tx(g, '×' + s.n + (o.bag.length > 1 ? '  ·  ' + (o.sel + 1) + '/' + o.bag.length : ''), x0 + 62 * k, y0 + 41 * k, 13 * k, MUTED, { align: 'left', body: true, weight: 800 });
    }
    let bx = x0 + w - 12 * k;
    const lab2 = 'Değiştir', lab1 = 'Kullan';
    const w2 = measure(lab2, 12 * k, { body: true, weight: 800 });
    bx -= w2;
    tx(g, lab2, bx, y0 + 41 * k, 12 * k, MUTED, { align: 'left', body: true, weight: 800 });
    const cy2 = y0 + 41 * k;
    const c2w = measure(I.label(dev, 'y') || 'Y', 10 * k, {}) + 12 * k;
    cap(g, dev, 'y', bx - Math.max(20 * k, c2w) - 4 * k, cy2, 20 * k);
    const w1 = measure(lab1, 12 * k, { body: true, weight: 800 });
    tx(g, lab1, x0 + w - 12 * k - w1, y0 + 19 * k, 12 * k, MUTED, { align: 'left', body: true, weight: 800 });
    const c1w = measure(I.label(dev, 'x') || 'X', 10 * k, {}) + 12 * k;
    cap(g, dev, 'x', x0 + w - 12 * k - w1 - Math.max(20 * k, c1w) - 4 * k, y0 + 19 * k, 20 * k);
  };
  P.drawMini = function (g, o, k) {
    const v = o.view, m = o.map;
    const mc = mini(m);
    const maxW = 190 * k, maxH = 130 * k;
    const sc = Math.min(maxW / (m.w * TS), maxH / (m.h * TS));
    const w = m.w * TS * sc, h = m.h * TS * sc;
    const x0 = v.x + v.w - w - 16, y0 = v.y + v.h - h - 16;
    card(g, x0 - 5, y0 - 5, w + 10, h + 10, 10, '#1b1e2e', 2.5);
    g.save();
    rr(g, x0, y0, w, h, 6);
    g.clip();
    g.imageSmoothingEnabled = false;
    g.drawImage(mc, x0, y0, w, h);
    g.imageSmoothingEnabled = true;
    if (m.kind !== 'island' && m.kind !== 'sea') {
      // karanlık yerlerde yalnızca etraf görünür
    }
    this.mapMarks(g, o, m, x0, y0, sc, false);
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 1.5;
    g.strokeRect(x0 + o.camX * sc, y0 + o.camY * sc, (v.w / this.zoom) * sc, (v.h / this.zoom) * sc);
    g.restore();
  };
  P.mapMarks = function (g, o, m, x0, y0, sc, big) {
    const k = this.key(o);
    const dot = (x, y, r, c) => { g.beginPath(); g.arc(x0 + x * sc, y0 + y * sc, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); };
    const r = big ? 9 : 4;
    if (m.kind === 'island') {
      const s = m.spots;
      dot(tc(s.camp[0]), tc(s.camp[1]), r, '#ff8a3d');
      dot(tc(s.mine[0]), tc(s.mine[1]), r * 0.8, '#3b3f4a');
      dot(tc(s.cave[0]), tc(s.cave[1]), r * 0.8, '#6b5a7a');
      dot(m.rope.x, m.rope.y, r * 0.8, '#5ee6ff');
      if (this.complete(k) && !this.prog[k].dug) {
        const X = x0 + tc(m.xSpot[0]) * sc, Y = y0 + tc(m.xSpot[1]) * sc, q = big ? 14 : 6;
        g.strokeStyle = INK; g.lineWidth = big ? 8 : 4; g.beginPath(); g.moveTo(X - q, Y - q); g.lineTo(X + q, Y + q); g.moveTo(X + q, Y - q); g.lineTo(X - q, Y + q); g.stroke();
        g.strokeStyle = '#e5484d'; g.lineWidth = big ? 4.5 : 2.2; g.stroke();
      }
      for (const n of this.npcs) dot(n.x, n.y, r * 0.6, CREAM);
    } else if (m.kind === 'mine') {
      dot(tc(m.spots.up[0]), tc(m.spots.up[1]), r * 0.8, '#fff1d6');
      if (m.down) dot(m.down.x, m.down.y, r, GOLD);
      if (m.chest) dot(m.chest.x, m.chest.y, r, '#c06bff');
    } else if (m.kind === 'cave') {
      dot(m.exit.x, m.exit.y, r * 0.8, '#fff1d6');
      for (const pl of [m.plateA, m.plateB]) dot(tc(pl.tx), tc(pl.ty), r * 0.7, pl.on ? GOLD : '#8a9bb5');
      if (m.gate) dot(m.gate.x, m.gate.y, r * 0.7, m.gate.open > 0 ? '#7cc35e' : '#e5484d');
    } else if (m.kind === 'sea') {
      dot(m.rope.x, m.rope.y, r, '#5ee6ff');
    }
    // İz İksiri izleri haritada da görünür
    if (m.trails.length) {
      const step = big ? 2 : 4;
      for (const q of m.trails) {
        if (q.n % step) continue;
        g.globalAlpha = Math.min(1, q.life / 30);
        g.beginPath(); g.arc(x0 + q.x * sc, y0 + q.y * sc, big ? 3.2 : 1.6, 0, 7); g.fillStyle = q.c; g.fill();
      }
      g.globalAlpha = 1;
    }
    for (const kk of this.keys) { const ch = this.prog[kk].chest; if (ch && ch.map === m && !ch.done) dot(ch.x, ch.y, r * 1.1, GOLD); }
    // hedef: altın halka
    if (m === o.map && o.goal && o.goal.x != null) {
      const X = x0 + o.goal.x * sc, Y = y0 + o.goal.y * sc, rr0 = (big ? 14 : 6) * (1 + Math.sin(this.gt * 5) * 0.12);
      g.beginPath(); g.arc(X, Y, rr0, 0, 7); g.lineWidth = big ? 6 : 3.5; g.strokeStyle = INK; g.stroke();
      g.lineWidth = big ? 3 : 1.8; g.strokeStyle = GOLD; g.stroke();
    }
    for (const p of this.ps) {
      if (p.map !== m) continue;
      if (big) {
        g.beginPath(); g.arc(x0 + p.x * sc, y0 + p.y * sc, 15, 0, 7); g.fillStyle = p.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        C.drawPortrait(g, p.p.look, x0 + p.x * sc, y0 + p.y * sc, 13, { bg: false });
      } else {
        g.beginPath(); g.arc(x0 + p.x * sc, y0 + p.y * sc, p === o ? 5 : 4, 0, 7); g.fillStyle = p.p.color; g.fill();
        g.lineWidth = p === o ? 2.5 : 1.5; g.strokeStyle = p === o ? '#fff' : INK; g.stroke();
      }
    }
  };
  P.drawBanner = function (g, o, k) {
    const v = o.view, b = o.banner;
    const life = b.small ? 2 : b.area ? 2.6 : 3.8;
    const a = U.clamp(Math.min(b.t / 0.4, (life - b.t) / 0.3 + 0.001), 0, 1);
    const yy = v.y + (b.area ? v.h * 0.2 : 118 * k);
    g.globalAlpha = a;
    if (b.area) {
      const s = b.small ? 24 * k : 38 * k;
      const w = tx(g, b.text, -9999, -9999, s, CREAM, { stroke: INK, sw: s * 0.2 });
      tx(g, b.text, v.x + v.w / 2, yy, s, CREAM, { stroke: INK, sw: s * 0.2 });
      g.strokeStyle = CREAM; g.lineWidth = 3;
      g.beginPath(); g.moveTo(v.x + v.w / 2 - w / 2 - 70 * k, yy); g.lineTo(v.x + v.w / 2 - w / 2 - 16 * k, yy); g.moveTo(v.x + v.w / 2 + w / 2 + 16 * k, yy); g.lineTo(v.x + v.w / 2 + w / 2 + 70 * k, yy); g.stroke();
      if (b.sub) tx(g, b.sub, v.x + v.w / 2, yy + s * 0.95, 16 * k, CREAM, { stroke: INK, sw: 4, body: true, weight: 800 });
    } else {
      const s = 30 * k;
      const w = Math.max(tx(g, b.text, -9999, -9999, s, INK), b.sub ? measure(b.sub, 15 * k, { body: true, weight: 800 }) : 0) + 60 * k;
      const hh = b.sub ? 76 * k : 52 * k;
      const ww = Math.min(w, v.w - 40);
      card(g, v.x + v.w / 2 - ww / 2, yy - 26 * k, ww, hh, 18 * k, CREAM, 3);
      g.fillStyle = b.color; g.fillRect(v.x + v.w / 2 - ww / 2 + 3, yy - 26 * k + 3, 8 * k, hh - 6);
      tx(g, b.text, v.x + v.w / 2, yy - 2 * k, s, INK);
      if (b.sub) tx(g, b.sub, v.x + v.w / 2, yy + 28 * k, 15 * k, MUTED, { body: true, weight: 800 });
    }
    g.globalAlpha = 1;
  };
  P.drawDown = function (g, o) {
    const v = o.view, k = hudK(v);
    g.fillStyle = 'rgba(20,8,12,0.45)';
    g.fillRect(v.x, v.y, v.w, v.h);
    const cy = v.y + v.h * 0.42;
    tx(g, 'Bayıldın', v.x + v.w / 2, cy, 46 * k, CREAM, { stroke: INK, sw: 9 });
    const msg = this.ps.length > 1 ? 'Bir arkadaşın yanına gelip A\'yı basılı tutarsa kalkarsın' : 'Biraz sonra köyde uyanacaksın';
    tx(g, msg, v.x + v.w / 2, cy + 44 * k, 17 * k, CREAM, { stroke: INK, sw: 5, body: true, weight: 800 });
    tx(g, String(Math.ceil(o.down)), v.x + v.w / 2, cy + 90 * k, 34 * k, GOLD, { stroke: INK, sw: 7 });
  };

  // ---------- paneller ----------
  P.drawUI = function (g, o) {
    const u = o.ui, v = o.view, k = hudK(v) * Math.min(1, v.h / 537 < 1 ? 1 : 1);
    if (u.kind === 'letter') {
      const L = u.id === 'intro' ? this.introLetter() : LETTERS[u.id];
      return this.paper(g, o, L.title, L.body, L.from);
    }
    if (u.kind === 'note') return this.paper(g, o, u.title, u.body, null);
    if (u.kind === 'board') return this.drawBoard(g, o);
    if (u.kind === 'talk') return this.drawTalk(g, o, k);
    if (u.kind === 'shop') return this.drawShop(g, o);
    if (u.kind === 'lift') return this.drawLift(g, o, k);
  };
  P.introLetter = function () {
    const need = this.need;
    const all = need.length === 4;
    const where = { forest: 'Yaşlı Çınar\'ın oralarda', mine: 'madenin en dibinde', cave: 'Ballıca Mağarası\'nın kapalı odasında', sea: 'batık gemide' };
    const list = need.map((p) => where[p]);
    const joined = list.length > 1 ? list.slice(0, -1).join(', ') + ', sonuncusu da ' + list[list.length - 1] : list[0];
    const body = 'Dedem Kaptan Rıza son yıllarını bu adada geçirdi. Bulduğu her şeyi bir sandığa koyup adanın bir yerine gömdü, yerini gösteren haritayı da parçalara bölüp sakladı. ' +
      (all ? 'Dört parça var: bir parça ' : 'Size lazım olan ' + need.length + ' parça var: bir parça ') + joined + '.\n\n' +
      'Parçaları birleştirince haritada bir çarpı belirecek. Orayı kazın, sandığı köy meydanındaki ateşin yanına getirin. Nuri Usta\'nın dükkânı meydanda, ben de deniz fenerindeyim. Takılırsanız uğrayın.';
    return { title: 'Adaya Hoş Geldiniz', body, from: 'Melek, fener bekçisi' };
  };
  P.paper = function (g, o, title, body, from) {
    const v = o.view;
    const k = U.clamp(v.h / 620, 0.78, 1.3);
    const w = Math.min(v.w - 40, 720 * k);
    const fs = 19 * k;
    const lines = wrap(body, fs, w - 80 * k, true);
    const h = Math.min(v.h - 30, 120 * k + lines.length * fs * 1.45 + (from ? 40 * k : 0) + 40 * k);
    const x0 = v.x + v.w / 2 - w / 2, y0 = v.y + v.h / 2 - h / 2;
    g.fillStyle = 'rgba(8,10,20,0.45)';
    g.fillRect(v.x, v.y, v.w, v.h);
    g.save();
    g.translate(x0 + w / 2, y0 + h / 2);
    g.rotate(-0.008);
    g.translate(-x0 - w / 2, -y0 - h / 2);
    card(g, x0, y0, w, h, 8 * k, PAPER, 3);
    g.strokeStyle = 'rgba(160,120,70,0.18)';
    g.lineWidth = 1;
    for (let yy = y0 + 92 * k; yy < y0 + h - 50 * k; yy += fs * 1.45) { g.beginPath(); g.moveTo(x0 + 30 * k, yy + fs * 0.75); g.lineTo(x0 + w - 30 * k, yy + fs * 0.75); g.stroke(); }
    tx(g, title, x0 + 40 * k, y0 + 46 * k, 30 * k, INK, { align: 'left' });
    g.fillStyle = '#c9553d'; g.fillRect(x0 + 40 * k, y0 + 68 * k, 60 * k, 4 * k);
    lines.forEach((ln, i) => tx(g, ln, x0 + 40 * k, y0 + 100 * k + i * fs * 1.45, fs, '#3a3326', { align: 'left', body: true, weight: 500 }));
    if (from) tx(g, from, x0 + w - 40 * k, y0 + h - 58 * k, 17 * k, '#7a5a3a', { align: 'right', body: true, weight: 700 });
    const dev = o.p.device;
    const lab = 'Kapat';
    const lw = measure(lab, 15 * k, { body: true, weight: 800 });
    tx(g, lab, x0 + w - 30 * k - lw, y0 + h - 24 * k, 15 * k, MUTED, { align: 'left', body: true, weight: 800 });
    cap(g, dev, 'a', x0 + w - 30 * k - lw - 34 * k, y0 + h - 24 * k, 24 * k);
    g.restore();
  };
  P.drawTalk = function (g, o) {
    const v = o.view, u = o.ui, n = u.npc;
    const k = U.clamp(v.h / 620, 0.82, 1.3);
    const w = Math.min(v.w - 30, 760 * k), h = 150 * k;
    const x0 = v.x + v.w / 2 - w / 2, y0 = v.y + v.h - h - 84 * k;
    card(g, x0, y0, w, h, 18 * k, CREAM, 3);
    g.beginPath(); g.arc(x0 + 70 * k, y0 + h / 2, 52 * k, 0, 7); g.fillStyle = '#efe0bf'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    C.drawPortrait(g, n.look, x0 + 70 * k, y0 + h / 2, 48 * k, { bg: false, expr: 'happy' });
    rr(g, x0 + 136 * k, y0 - 18 * k, measure(n.name, 18 * k, {}) + 30 * k, 34 * k, 17 * k); g.fillStyle = n.look.color; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    tx(g, n.name, x0 + 151 * k, y0 - 1 * k, 18 * k, '#fff', { align: 'left', stroke: INK, sw: 3 });
    const fs = 18 * k;
    const lines = wrap(u.lines[Math.min(u.i, u.lines.length - 1)], fs, w - 170 * k, true);
    lines.slice(0, 4).forEach((ln, i) => tx(g, ln, x0 + 138 * k, y0 + 38 * k + i * fs * 1.4, fs, '#3a3326', { align: 'left', body: true, weight: 600 }));
    const lab = u.i < u.lines.length - 1 ? 'Devam' : 'Kapat';
    const lw = measure(lab, 14 * k, { body: true, weight: 800 });
    tx(g, lab, x0 + w - 20 * k - lw, y0 + h - 20 * k, 14 * k, MUTED, { align: 'left', body: true, weight: 800 });
    cap(g, o.p.device, 'a', x0 + w - 20 * k - lw - 30 * k, y0 + h - 20 * k, 22 * k);
  };
  P.drawShop = function (g, o) {
    const v = o.view, u = o.ui;
    const k = U.clamp(v.h / 620, 0.8, 1.3);
    const list = u.list || this.shopList(o);
    const w = Math.min(v.w - 30, 640 * k);
    const rowH = 52 * k;
    const vis = Math.max(3, Math.min(list.length, Math.floor((v.h - 190 * k) / rowH)));
    const h = 116 * k + vis * rowH + 44 * k;
    const x0 = v.x + v.w / 2 - w / 2, y0 = v.y + v.h / 2 - h / 2;
    g.fillStyle = 'rgba(8,10,20,0.4)';
    g.fillRect(v.x, v.y, v.w, v.h);
    card(g, x0, y0, w, h, 18 * k, CREAM, 3);
    // başlık
    rr(g, x0, y0, w, 64 * k, 18 * k); g.save(); g.clip(); g.fillStyle = '#d64545'; g.fillRect(x0, y0, w, 64 * k);
    g.fillStyle = '#f4ecdc'; for (let x = x0; x < x0 + w; x += 48 * k) g.fillRect(x, y0, 24 * k, 64 * k); g.restore();
    rr(g, x0, y0, w, 64 * k, 18 * k); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    rr(g, x0 + 16 * k, y0 + 12 * k, w - 32 * k, 40 * k, 12 * k); g.fillStyle = CREAM; g.fill(); g.stroke();
    tx(g, 'Nuri Usta\'nın Dükkânı', x0 + 30 * k, y0 + 32 * k, 22 * k, INK, { align: 'left' });
    Art(g, 'coin', x0 + w - 100 * k, y0 + 32 * k, 22 * k);
    tx(g, String(o.gold), x0 + w - 30 * k, y0 + 32 * k, 22 * k, INK, { align: 'right' });
    // çanta özeti
    const inv = Object.keys(o.inv);
    let ix = x0 + 24 * k;
    const iy = y0 + 88 * k;
    if (!inv.length) tx(g, 'Çantanda satılacak bir şey yok', ix, iy, 14 * k, MUTED, { align: 'left', body: true, weight: 700 });
    for (const key of inv.slice(0, 12)) {
      this.drawIcon(g, key, ix + 10 * k, iy, 20 * k);
      const ww = tx(g, '×' + o.inv[key], ix + 22 * k, iy + 2, 13 * k, INK, { align: 'left', body: true, weight: 800 });
      ix += 32 * k + ww;
      if (ix > x0 + w - 60 * k) break;
    }
    // satırlar
    const top = Math.max(0, Math.min(u.sel - Math.floor(vis / 2), list.length - vis));
    for (let i = 0; i < vis; i++) {
      const it = list[top + i];
      if (!it) break;
      const ry = y0 + 108 * k + i * rowH;
      const sel = top + i === u.sel;
      if (sel) { rr(g, x0 + 10 * k, ry, w - 20 * k, rowH - 6 * k, 12 * k); g.fillStyle = '#ffe3a0'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
      let name, desc, price, icon, col;
      if (it.k === 'sell') { name = 'Çantadakileri Sat'; desc = Object.keys(o.inv).length ? this.invCount(o) + ' parça eşya' : 'Satılacak eşya yok'; price = '+' + this.invValue(o); icon = 'bag'; }
      else if (it.k === 'item') { const U2 = USE[it.id]; name = U2.n + (it.qty > 1 ? ' ×' + it.qty : ''); desc = U2.d; price = this.priceOf(it); icon = it.id; }
      else { name = TOOL[it.k][it.lv]; desc = it.d; price = it.price; icon = { pick: 'pickaxe', tank: 'tank', lamp: 'lamp', boots: 'boot', sword: 'sword' }[it.k]; }
      const cy = ry + (rowH - 6 * k) / 2;
      if (icon === 'bag' || icon === 'pickaxe' || icon === 'tank' || icon === 'lamp' || icon === 'boot' || icon === 'sword') Art(g, icon, x0 + 38 * k, cy, 28 * k);
      else this.drawIcon(g, icon, x0 + 38 * k, cy, 28 * k);
      tx(g, name, x0 + 64 * k, cy - 9 * k, 17 * k, INK, { align: 'left' });
      tx(g, desc, x0 + 64 * k, cy + 11 * k, 12.5 * k, MUTED, { align: 'left', body: true, weight: 600 });
      const afford = it.k === 'sell' || o.gold >= price;
      col = afford ? INK : '#b04a3a';
      tx(g, String(price), x0 + w - 28 * k, cy, 19 * k, col, { align: 'right' });
      Art(g, 'coin', x0 + w - 28 * k - measure(String(price), 19 * k, {}) - 16 * k, cy, 18 * k);
    }
    if (list.length > vis) {
      const sbH = vis * rowH, th = sbH * (vis / list.length), ty = y0 + 108 * k + sbH * (top / list.length);
      rr(g, x0 + w - 8 * k, ty, 4 * k, th, 2 * k); g.fillStyle = 'rgba(27,30,46,0.4)'; g.fill();
    }
    const fy = y0 + h - 22 * k;
    let fx = x0 + 22 * k;
    fx += cap(g, o.p.device, 'a', fx, fy, 22 * k) + 8 * k;
    fx += tx(g, list[u.sel] && list[u.sel].k === 'sell' ? 'Sat' : 'Satın Al', fx, fy, 14 * k, MUTED, { align: 'left', body: true, weight: 800 }) + 22 * k;
    fx += cap(g, o.p.device, 'b', fx, fy, 22 * k) + 8 * k;
    tx(g, 'Kapat', fx, fy, 14 * k, MUTED, { align: 'left', body: true, weight: 800 });
  };
  P.drawLift = function (g, o) {
    const v = o.view, u = o.ui;
    const k = U.clamp(v.h / 620, 0.8, 1.3);
    const w = 320 * k, rowH = 46 * k, h = 80 * k + u.opts.length * rowH + 40 * k;
    const x0 = v.x + v.w / 2 - w / 2, y0 = v.y + v.h / 2 - h / 2;
    card(g, x0, y0, w, h, 18 * k, CREAM, 3);
    tx(g, 'Asansör', x0 + w / 2, y0 + 36 * k, 24 * k, INK);
    u.opts.forEach((f, i) => {
      const ry = y0 + 66 * k + i * rowH;
      if (i === u.sel) { rr(g, x0 + 14 * k, ry, w - 28 * k, rowH - 6 * k, 10 * k); g.fillStyle = '#ffe3a0'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
      tx(g, 'Kat ' + f + (f === this.depth ? ' · En Dip' : ''), x0 + w / 2, ry + (rowH - 6 * k) / 2, 18 * k, INK);
    });
    const fy = y0 + h - 22 * k;
    let fx = x0 + 22 * k;
    fx += cap(g, o.p.device, 'a', fx, fy, 22 * k) + 8 * k;
    fx += tx(g, 'İn', fx, fy, 14 * k, MUTED, { align: 'left', body: true, weight: 800 }) + 22 * k;
    fx += cap(g, o.p.device, 'b', fx, fy, 22 * k) + 8 * k;
    tx(g, 'Kapat', fx, fy, 14 * k, MUTED, { align: 'left', body: true, weight: 800 });
  };
  P.drawBoard = function (g, o) {
    const v = o.view;
    const k = U.clamp(v.h / 620, 0.78, 1.3);
    const pr = this.prog[this.key(o)];
    const w = Math.min(v.w - 40, 700 * k);
    const rows = this.need.length;
    const notes = this.journal.filter((id) => LETTERS[id]);
    const ords = this.orders;
    const h = Math.min(v.h - 30, 120 * k + rows * 56 * k + 44 * k + ords.length * 50 * k + (notes.length ? 40 * k + notes.length * 26 * k : 0) + 70 * k);
    const x0 = v.x + v.w / 2 - w / 2, y0 = v.y + v.h / 2 - h / 2;
    g.fillStyle = 'rgba(8,10,20,0.45)';
    g.fillRect(v.x, v.y, v.w, v.h);
    card(g, x0, y0, w, h, 10 * k, '#a8784a', 3);
    rr(g, x0 + 14 * k, y0 + 14 * k, w - 28 * k, h - 28 * k, 6 * k); g.fillStyle = PAPER; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    tx(g, 'İlan Tahtası', x0 + w / 2, y0 + 50 * k, 28 * k, INK);
    const found = this.need.filter((pc) => pr[pc]).length;
    tx(g, 'Kaptan Rıza\'nın haritası · ' + found + '/' + this.need.length + ' parça', x0 + w / 2, y0 + 80 * k, 15 * k, MUTED, { body: true, weight: 700 });
    this.need.forEach((pc, i) => {
      const ry = y0 + 108 * k + i * 56 * k;
      g.beginPath(); g.arc(x0 + 56 * k, ry + 22 * k, 20 * k, 0, 7); g.fillStyle = pr[pc] ? '#f1d69e' : '#e6dcc6'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      Art(g, PIECE[pc].art, x0 + 56 * k, ry + 22 * k, 24 * k, pr[pc] ? undefined : { alpha: 0.35 });
      tx(g, PIECE[pc].n, x0 + 90 * k, ry + 12 * k, 18 * k, INK, { align: 'left' });
      tx(g, PIECE[pc].where, x0 + 90 * k, ry + 34 * k, 14 * k, MUTED, { align: 'left', body: true, weight: 600 });
      const st = pr[pc] ? 'Bulundu' : 'Aranıyor';
      const sw = measure(st, 14 * k, { body: true, weight: 800 }) + 24 * k;
      rr(g, x0 + w - 40 * k - sw, ry + 8 * k, sw, 28 * k, 14 * k); g.fillStyle = pr[pc] ? '#7cc35e' : '#e6dcc6'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      tx(g, st, x0 + w - 40 * k - sw / 2, ry + 22 * k, 14 * k, INK, { body: true, weight: 800 });
    });
    // siparişler
    const oy = y0 + 112 * k + rows * 56 * k;
    tx(g, 'Siparişler · getirene ödül', x0 + 40 * k, oy + 10 * k, 16 * k, INK, { align: 'left' });
    ords.forEach((q, i) => {
      const ry = oy + 30 * k + i * 50 * k;
      rr(g, x0 + 36 * k, ry, w - 72 * k, 42 * k, 10 * k); g.fillStyle = q.done ? '#dfe9cf' : '#efe4cc'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      this.drawIcon(g, q.item, x0 + 60 * k, ry + 21 * k, 26 * k);
      const have = Math.min(q.n, o.inv[q.item] || 0);
      tx(g, q.n + ' ' + LOOT[q.item].n, x0 + 82 * k, ry + 13 * k, 15 * k, INK, { align: 'left' });
      tx(g, q.done ? 'Teslim edildi · ' + q.by : q.name + ' istiyor · sende ' + have + '/' + q.n, x0 + 82 * k, ry + 31 * k, 12.5 * k, MUTED, { align: 'left', body: true, weight: 600 });
      const rw = q.reward + ' altın' + (q.gift ? ' + ' + USE[q.gift].n : '');
      const tw = measure(rw, 13 * k, { body: true, weight: 800 });
      Art(g, 'coin', x0 + w - 56 * k - tw - 14 * k, ry + 21 * k, 18 * k);
      tx(g, rw, x0 + w - 50 * k, ry + 21 * k, 13 * k, q.done ? MUTED : '#7a4f00', { align: 'right', body: true, weight: 800 });
    });
    if (notes.length) {
      const ny = y0 + 116 * k + rows * 56 * k + 44 * k + ords.length * 50 * k;
      tx(g, 'Bulunan Notlar', x0 + 40 * k, ny, 16 * k, INK, { align: 'left' });
      notes.forEach((id, i) => tx(g, LETTERS[id].title + ' · ' + LETTERS[id].from, x0 + 48 * k, ny + 26 * k + i * 26 * k, 14 * k, '#3a3326', { align: 'left', body: true, weight: 600 }));
    }
    const lw = measure('Kapat', 14 * k, { body: true, weight: 800 });
    tx(g, 'Kapat', x0 + w - 34 * k - lw, y0 + h - 34 * k, 14 * k, MUTED, { align: 'left', body: true, weight: 800 });
    cap(g, o.p.device, 'a', x0 + w - 34 * k - lw - 30 * k, y0 + h - 34 * k, 22 * k);
  };
  P.drawBigMap = function (g, o) {
    const v = o.view, m = o.map;
    const k = hudK(v);
    const mc = mini(m);
    const sc = Math.min((v.w - 80) / (m.w * TS), (v.h - 120 * k) / (m.h * TS));
    const w = m.w * TS * sc, h = m.h * TS * sc;
    const x0 = v.x + v.w / 2 - w / 2, y0 = v.y + v.h / 2 - h / 2 + 20 * k;
    g.fillStyle = 'rgba(8,10,20,0.6)';
    g.fillRect(v.x, v.y, v.w, v.h);
    tx(g, m.name, v.x + v.w / 2, y0 - 26 * k, 24 * k, CREAM, { stroke: INK, sw: 5 });
    card(g, x0 - 8, y0 - 8, w + 16, h + 16, 12, '#e8d2a8', 3);
    g.save();
    rr(g, x0, y0, w, h, 6); g.clip();
    g.imageSmoothingEnabled = false;
    g.drawImage(mc, x0, y0, w, h);
    g.imageSmoothingEnabled = true;
    this.mapMarks(g, o, m, x0, y0, sc, true);
    g.restore();
  };
  P.drawSpare = function (g, v) {
    const m = this.maps.island;
    g.save();
    g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip();
    g.fillStyle = '#1b2a3a';
    g.fillRect(v.x, v.y, v.w, v.h);
    const mc = mini(m);
    const sc = Math.min((v.w - 300) / (m.w * TS), (v.h - 60) / (m.h * TS));
    const w = m.w * TS * sc, h = m.h * TS * sc;
    const x0 = v.x + 24, y0 = v.y + v.h / 2 - h / 2;
    card(g, x0 - 6, y0 - 6, w + 12, h + 12, 10, '#e8d2a8', 3);
    g.save(); rr(g, x0, y0, w, h, 6); g.clip();
    g.drawImage(mc, x0, y0, w, h);
    const fake = { i: -1, p: null };
    void fake;
    for (const p of this.ps) if (p.map === m) { g.beginPath(); g.arc(x0 + p.x * sc, y0 + p.y * sc, 11, 0, 7); g.fillStyle = p.p.color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); C.drawPortrait(g, p.p.look, x0 + p.x * sc, y0 + p.y * sc, 9, { bg: false }); }
    g.restore();
    const lx = x0 + w + 30;
    tx(g, 'Kim Nerede', lx, v.y + 40, 22, CREAM, { align: 'left' });
    this.ps.forEach((p, i) => {
      const yy = v.y + 82 + i * 52;
      g.beginPath(); g.arc(lx + 18, yy, 18, 0, 7); g.fillStyle = p.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      C.drawPortrait(g, p.p.look, lx + 18, yy, 16, { bg: false });
      tx(g, p.p.name, lx + 46, yy - 9, 16, CREAM, { align: 'left' });
      tx(g, p.down > 0 ? 'Bayıldı' : p.map.kind === 'island' ? p.zone || 'Ada' : p.map.name, lx + 46, yy + 11, 13, '#b8c4d6', { align: 'left', body: true, weight: 700 });
    });
    const pr = this.prog[this.keys[0]];
    tx(g, 'Harita ' + this.need.filter((pc) => pr[pc]).length + '/' + this.need.length, lx, v.y + v.h - 40, 18, GOLD, { align: 'left' });
    g.restore();
  };
})();
