/* Hazine Adası dünyası: harita üretimi, zemin kaplaması (parça parça önbellek) ve nesne çizimleri */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U;
  const INK = '#1b1e2e';
  const TS = 48, CH = 16, BK = 8;
  const T = {
    DEEP: 0, WATER: 1, RIVER: 2, SAND: 3, GRASS: 4, FOREST: 5, PATH: 6, FARM: 7, COBBLE: 8, STONE: 9, CLIFF: 10, PLANK: 11, STAIRS: 12,
    CFLOOR: 13, CWALL: 14, CWATER: 15, MFLOOR: 16, MWALL: 17, SFLOOR: 18, SROCK: 19, HULL: 20, HWALL: 21, DOOR: 22, FENCE: 23,
  };
  const SOLID = new Uint8Array(32);
  [T.DEEP, T.RIVER, T.CLIFF, T.CWALL, T.CWATER, T.MWALL, T.SROCK, T.HWALL, T.FENCE].forEach((k) => (SOLID[k] = 1));
  const W = (FG.IslandWorld = { TS, CH, T, SOLID, INK, SPR: {} });

  // deterministik küçük hash (0..1)
  const hash = (x, y, s) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s | 0) + 1, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  W.hash = hash;

  // ---------- harita yapısı ----------
  function makeMap(id, kind, w, h, fill) {
    return {
      id, kind, w, h,
      t: new Uint8Array(w * h).fill(fill),
      hgt: new Uint8Array(w * h),
      block: new Uint8Array(w * h),
      props: [], buckets: [], bw: Math.ceil(w / BK), bh: Math.ceil(h / BK),
      chunks: new Array(Math.ceil(w / CH) * Math.ceil(h / CH)).fill(null), ncx: Math.ceil(w / CH), ncy: Math.ceil(h / CH),
      items: [], mobs: [], trails: [], fx: [], portals: [], spots: {}, name: '',
    };
  }
  W.makeMap = makeMap;
  const get = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? -1 : m.t[y * m.w + x]);
  const set = (m, x, y, v) => { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.t[y * m.w + x] = v; };
  W.get = get;
  W.set = set;
  function disc(m, cx, cy, r, fn) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= r) fn(x, y, y * m.w + x, d);
    }
  }
  function polyline(m, pts, r, fn) {
    for (let k = 0; k < pts.length - 1; k++) {
      const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 3);
      for (let i = 0; i <= n; i++) disc(m, ax + ((bx - ax) * i) / n + 0.5, ay + ((by - ay) * i) / n + 0.5, r, fn);
    }
  }
  W.refreshBlock = function (m) {
    for (let i = 0; i < m.w * m.h; i++) m.block[i] = SOLID[m.t[i]];
    for (const p of m.props) if (p.foot) for (const [dx, dy] of p.foot) {
      const x = p.tx + dx, y = p.ty + dy;
      if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.block[y * m.w + x] = 1;
    }
  };
  W.blocked = (m, tx, ty) => (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h ? true : m.block[ty * m.w + tx] === 1);

  // nesneler: ayak izi (karo) ve kova
  const FOOT = {
    oak: [[0, 0]], pine: [[0, 0]], palm: [[0, 0]], bush: [[0, 0]], berry: [[0, 0]], rock: [[0, 0]], boulder: [[0, 0], [1, 0]], stump: [[0, 0]],
    house: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], stall: [[0, 0], [1, 0], [2, 0]], board: [[0, 0]], mailbox: [[0, 0]], well: [[0, 0], [1, 0]],
    lamp: [[0, 0]], lighthouse: [[0, 0], [1, 0], [0, 1], [1, 1]], barrel: [[0, 0]], crate: [[0, 0]], campfire: [[0, 0]], tent: [[0, 0], [1, 0]],
    bigtree: [[0, 0], [1, 0]], stone: [[0, 0]], pump: [[0, 0]], sign: [[0, 0]],
    stalag: [[0, 0]], column: [[0, 0]], crystal: [[0, 0]], crock: [[0, 0]], mrock: [[0, 0]], beam: [[0, 0]], cart: [[0, 0]], elevator: [[0, 0]],
    coral: [[0, 0]], srock: [[0, 0], [1, 0]], urn: [[0, 0]], clam: [[0, 0]], anchor: [[0, 0]], chest: [[0, 0]], pushrock: [[0, 0]], mast: [[0, 0]],
  };
  const WIDE = { boulder: 2, house: 3, stall: 3, well: 2, lighthouse: 2, tent: 2, bigtree: 2, srock: 2 };
  const TALL = { house: 2, lighthouse: 2 };
  W.addProp = function (m, k, tx, ty, extra) {
    const w = WIDE[k] || 1, h = TALL[k] || 1;
    const p = Object.assign({ k, tx, ty, x: (tx + w / 2) * TS, y: (ty + h) * TS - 4, v: 0, foot: FOOT[k] || null, id: m.props.length + 1 + '_' + k }, extra || {});
    if (extra && extra.foot === null) p.foot = null;
    m.props.push(p);
    const bi = Math.min(m.bh - 1, Math.max(0, (ty / BK) | 0)) * m.bw + Math.min(m.bw - 1, Math.max(0, (tx / BK) | 0));
    (m.buckets[bi] || (m.buckets[bi] = [])).push(p);
    p.bi = bi;
    if (p.foot) for (const [dx, dy] of p.foot) {
      const x = tx + dx, y = ty + dy;
      if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.block[y * m.w + x] = 1;
    }
    return p;
  };
  W.removeProp = function (m, p) {
    const i = m.props.indexOf(p);
    if (i >= 0) m.props.splice(i, 1);
    const b = m.buckets[p.bi];
    if (b) { const j = b.indexOf(p); if (j >= 0) b.splice(j, 1); }
    if (p.foot) for (const [dx, dy] of p.foot) {
      const x = p.tx + dx, y = p.ty + dy;
      if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.block[y * m.w + x] = SOLID[m.t[y * m.w + x]];
    }
    p.gone = true;
  };
  W.moveProp = function (m, p, tx, ty) {
    if (p.foot) for (const [dx, dy] of p.foot) { const i = (p.ty + dy) * m.w + p.tx + dx; m.block[i] = SOLID[m.t[i]]; }
    const b = m.buckets[p.bi];
    if (b) { const j = b.indexOf(p); if (j >= 0) b.splice(j, 1); }
    p.tx = tx; p.ty = ty;
    p.x = (tx + 0.5) * TS; p.y = (ty + 1) * TS - 4;
    p.bi = Math.min(m.bh - 1, (ty / BK) | 0) * m.bw + Math.min(m.bw - 1, (tx / BK) | 0);
    (m.buckets[p.bi] || (m.buckets[p.bi] = [])).push(p);
    if (p.foot) for (const [dx, dy] of p.foot) m.block[(ty + dy) * m.w + tx + dx] = 1;
  };
  // görünür nesneler
  W.visibleProps = function (m, x0, y0, x1, y1, out) {
    const bx0 = Math.max(0, Math.floor(x0 / TS / BK) - 1), bx1 = Math.min(m.bw - 1, Math.floor(x1 / TS / BK) + 1);
    const by0 = Math.max(0, Math.floor(y0 / TS / BK)), by1 = Math.min(m.bh - 1, Math.floor(y1 / TS / BK) + 1);
    for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
      const b = m.buckets[by * m.bw + bx];
      if (!b) continue;
      for (const p of b) if (p.x > x0 - 180 && p.x < x1 + 180 && p.y > y0 - 30 && p.y < y1 + 320) out.push(p);
    }
    return out;
  };

  // ---------- yuvarlak köşeli şekil (komşulara göre) ----------
  const CORN = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function shape(ax, ay, bx, by, inn, r) {
    const p = new Path2D();
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      const X = x * TS, Y = y * TS;
      if (inn(x, y)) {
        const n = inn(x, y - 1), s = inn(x, y + 1), w = inn(x - 1, y), e = inn(x + 1, y);
        if (n && s && w && e) p.rect(X - 0.5, Y - 0.5, TS + 1, TS + 1);
        else p.roundRect(X - 0.5, Y - 0.5, TS + 1, TS + 1, [!n && !w ? r : 0, !n && !e ? r : 0, !s && !e ? r : 0, !s && !w ? r : 0]);
      } else {
        for (const [sx, sy] of CORN) {
          if (!(inn(x + sx, y) && inn(x, y + sy))) continue;
          const cx = X + (sx > 0 ? TS : 0), cy = Y + (sy > 0 ? TS : 0);
          const rr = r * 0.8;
          const a0 = sy > 0 ? Math.PI / 2 : -Math.PI / 2, a1 = sx > 0 ? 0 : Math.PI;
          let d = a1 - a0;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d <= -Math.PI) d += Math.PI * 2;
          p.moveTo(cx, cy);
          p.lineTo(cx - sx * rr, cy);
          p.arc(cx - sx * rr, cy - sy * rr, rr, a0, a1, d < 0);
          p.closePath();
        }
      }
    }
    return p;
  }
  // şekli kenarlarından büyütüp (dış çizgi gibi) boya
  function dilate(g, p, color, rad) {
    g.fillStyle = color;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.save();
      g.translate(Math.cos(a) * rad, Math.sin(a) * rad);
      g.fill(p);
      g.restore();
    }
  }
  function lip(g, p, color, dy) {
    g.save();
    g.translate(0, dy);
    g.fillStyle = color;
    g.fill(p);
    g.restore();
  }

  // ---------- ayrıntı çizimleri (zemine pişer) ----------
  function tuft(g, x, y, c, s) {
    g.strokeStyle = c;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x - 5 * s, y); g.lineTo(x - 7 * s, y - 8 * s);
    g.moveTo(x, y); g.lineTo(x, y - 11 * s);
    g.moveTo(x + 5 * s, y); g.lineTo(x + 8 * s, y - 7 * s);
    g.stroke();
  }
  const FLOWER_C = ['#ffffff', '#ffd166', '#ff8fab', '#9bb7ff', '#ffb36b'];
  function flower(g, x, y, c) {
    g.fillStyle = c;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.beginPath(); g.arc(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 2.8, 0, 7); g.fill();
    }
    g.fillStyle = '#f7b500';
    g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill();
  }
  function pebble(g, x, y, r, c) {
    g.fillStyle = c;
    g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.25, r * 0.4, r * 0.25, 0, 0, 7); g.fill();
  }

  // ---------- boyacılar ----------
  const PAINT = {};
  PAINT.island = (g, m, ax, ay, bx, by) => {
    const lv = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.hgt[y * m.w + x]);
    const tt = (x, y) => get(m, x, y);
    g.fillStyle = '#2b80c5';
    g.fillRect(ax * TS, ay * TS, (bx - ax) * TS, (by - ay) * TS);
    // derin suda hafif dalga izleri
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    g.lineWidth = 3;
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (lv(x, y) !== 0 || hash(x, y, 3) > 0.22) continue;
      const X = x * TS + hash(x, y, 4) * 30, Y = y * TS + 10 + hash(x, y, 5) * 26;
      g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + 8, Y - 5, X + 16, Y); g.quadraticCurveTo(X + 24, Y + 5, X + 32, Y); g.stroke();
    }
    const s1 = shape(ax, ay, bx, by, (x, y) => lv(x, y) >= 1, 24);
    g.fillStyle = '#3f9fd8';
    g.fill(s1);
    g.save();
    g.translate(0, -4);
    g.fillStyle = '#58b4e3';
    g.fill(s1);
    g.restore();
    const s2 = shape(ax, ay, bx, by, (x, y) => lv(x, y) >= 2, 20);
    dilate(g, s2, 'rgba(255,255,255,0.75)', 6);
    dilate(g, s2, '#e2c486', 2.5);
    g.fillStyle = '#f1d69e';
    g.fill(s2);
    const s3 = shape(ax, ay, bx, by, (x, y) => lv(x, y) >= 3, 18);
    lip(g, s3, '#c9a467', 8);
    lip(g, s3, '#5f9c45', 4);
    g.fillStyle = '#7dc35d';
    g.fill(s3);
    const sF = shape(ax, ay, bx, by, (x, y) => tt(x, y) === T.FOREST || (tt(x, y) === T.PATH && m.forestPath && m.forestPath[y * m.w + x]), 22);
    g.fillStyle = '#5fa64b';
    g.fill(sF);
    // yayla: uçurum yüzü + üst
    const s4 = shape(ax, ay, bx, by, (x, y) => lv(x, y) >= 4, 14);
    g.save();
    g.translate(0, TS);
    g.fillStyle = '#7b6553';
    g.fill(s4);
    g.clip(s4);
    g.translate(0, -TS);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (lv(x, y) < 4 || lv(x, y + 1) >= 4) continue;
      const X = x * TS, Y = (y + 1) * TS;
      g.fillStyle = '#685444';
      g.fillRect(X, Y + 16, TS, 5);
      g.fillRect(X, Y + 32, TS, 4);
      g.fillStyle = '#937a64';
      g.fillRect(X + hash(x, y, 9) * 30, Y + 3, 14, 9);
      g.fillRect(X + hash(x, y, 8) * 34, Y + 22, 12, 7);
      g.fillStyle = '#4f3f33';
      g.fillRect(X, Y + TS - 6, TS, 6);
    }
    g.restore();
    dilate(g, s4, '#5f9c45', 3);
    g.fillStyle = '#93c46a';
    g.fill(s4);
    // kumda ıslak bant: su kıyısına yakın kum karoları biraz koyu
    // patika
    const sP = shape(ax, ay, bx, by, (x, y) => tt(x, y) === T.PATH || tt(x, y) === T.STAIRS, 16);
    dilate(g, sP, '#b68b58', 2.5);
    g.fillStyle = '#ddb77f';
    g.fill(sP);
    // meydan taşları
    const sC = shape(ax, ay, bx, by, (x, y) => tt(x, y) === T.COBBLE, 22);
    dilate(g, sC, '#8f8676', 3);
    g.fillStyle = '#cfc5b3';
    g.fill(sC);
    g.save();
    g.clip(sC);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (tt(x, y) !== T.COBBLE) continue;
      for (let k = 0; k < 4; k++) {
        const px = x * TS + 12 + (k % 2) * 24 + ((y % 2) * 12), py = y * TS + 12 + ((k / 2) | 0) * 24;
        g.fillStyle = hash(x * 4 + k, y, 11) > 0.5 ? '#bdb29e' : '#d9d0c0';
        g.beginPath(); g.roundRect(px - 10, py - 9, 20, 18, 6); g.fill();
        g.strokeStyle = 'rgba(80,70,60,0.35)';
        g.lineWidth = 1.5;
        g.stroke();
      }
    }
    g.restore();
    // tarla
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (tt(x, y) !== T.FARM) continue;
      const X = x * TS, Y = y * TS;
      g.fillStyle = '#6e4a30';
      g.beginPath(); g.roundRect(X + 3, Y + 3, TS - 6, TS - 6, 6); g.fill();
      g.fillStyle = '#5b3b25';
      for (let k = 0; k < 3; k++) g.fillRect(X + 8, Y + 11 + k * 12, TS - 16, 4);
    }
    // iskele ve köprü tahtaları
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (tt(x, y) !== T.PLANK) continue;
      const X = x * TS, Y = y * TS;
      const vert = tt(x, y - 1) === T.PLANK || tt(x, y + 1) === T.PLANK;
      g.fillStyle = 'rgba(10,30,60,0.25)';
      g.fillRect(X, Y + 8, TS, TS);
      g.fillStyle = '#b8874f';
      g.fillRect(X - 0.5, Y - 0.5, TS + 1, TS + 1);
      g.strokeStyle = '#7a5530';
      g.lineWidth = 2;
      g.beginPath();
      for (let k = 1; k < 4; k++) {
        if (vert) { g.moveTo(X, Y + k * 12); g.lineTo(X + TS, Y + k * 12); } else { g.moveTo(X + k * 12, Y); g.lineTo(X + k * 12, Y + TS); }
      }
      g.stroke();
      g.fillStyle = '#6b4626';
      const isEdgeL = tt(x - 1, y) !== T.PLANK, isEdgeR = tt(x + 1, y) !== T.PLANK;
      if (vert) {
        if (isEdgeL) g.fillRect(X, Y, 5, TS);
        if (isEdgeR) g.fillRect(X + TS - 5, Y, 5, TS);
      } else {
        g.fillRect(X, Y, TS, 5);
        g.fillRect(X, Y + TS - 5, TS, 5);
      }
    }
    // merdiven basamakları
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (tt(x, y) !== T.STAIRS) continue;
      const X = x * TS, Y = y * TS;
      g.fillStyle = '#a99b88';
      g.fillRect(X, Y - 6, TS, TS + 6);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = k % 2 ? '#bfb19c' : '#cbbfaa';
        g.fillRect(X, Y - 6 + k * 13, TS, 11);
        g.fillStyle = '#7d705f';
        g.fillRect(X, Y - 6 + k * 13 + 10, TS, 3);
      }
    }
    // çit
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (tt(x, y) !== T.FENCE) continue;
      const X = x * TS, Y = y * TS;
      const r = tt(x + 1, y) === T.FENCE, d = tt(x, y + 1) === T.FENCE;
      g.fillStyle = 'rgba(20,30,10,0.22)';
      g.fillRect(X + 18, Y + 34, 14, 8);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.fillStyle = '#c99a62';
      if (r) { g.beginPath(); g.rect(X + 24, Y + 14, TS, 7); g.rect(X + 24, Y + 28, TS, 7); g.fill(); g.stroke(); }
      if (d) { g.beginPath(); g.rect(X + 20, Y + 24, 8, TS); g.fill(); g.stroke(); }
      g.beginPath(); g.roundRect(X + 17, Y + 4, 14, 36, 3); g.fill(); g.stroke();
    }
    // ayrıntılar
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      const t = tt(x, y), h = hash(x, y, 1), X = x * TS, Y = y * TS;
      const ox = 8 + hash(x, y, 2) * 30, oy = 10 + hash(x, y, 6) * 28;
      if (t === T.GRASS && lv(x, y) === 3) {
        if (h < 0.16) tuft(g, X + ox, Y + oy, '#5ea446', 1);
        else if (h < 0.23) flower(g, X + ox, Y + oy, FLOWER_C[(hash(x, y, 7) * 5) | 0]);
        else if (h < 0.25) pebble(g, X + ox, Y + oy, 4, '#a8a397');
      } else if (t === T.GRASS && lv(x, y) === 4) {
        if (h < 0.12) pebble(g, X + ox, Y + oy, 5 + hash(x, y, 8) * 3, '#b3ab9b');
        else if (h < 0.22) tuft(g, X + ox, Y + oy, '#73a752', 0.9);
      } else if (t === T.FOREST) {
        if (h < 0.2) tuft(g, X + ox, Y + oy, '#4b8c3b', 1.1);
        else if (h < 0.26) { g.fillStyle = '#c98a3a'; g.beginPath(); g.ellipse(X + ox, Y + oy, 4, 2.5, h * 9, 0, 7); g.fill(); }
        else if (h < 0.29) flower(g, X + ox, Y + oy, '#ffffff');
      } else if (t === T.SAND) {
        if (h < 0.16) pebble(g, X + ox, Y + oy, 2.5, '#d6b77c');
        else if (h < 0.2) { g.strokeStyle = 'rgba(190,150,90,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(X + ox, Y + oy + 6, 8, 3.6, 5.8); g.stroke(); }
      }
    }
  };

  PAINT.cave = (g, m, ax, ay, bx, by) => {
    const tt = (x, y) => get(m, x, y);
    const floor = (x, y) => { const t = tt(x, y); return t >= 0 && t !== T.CWALL; };
    g.fillStyle = '#1e1a22';
    g.fillRect(ax * TS, ay * TS, (bx - ax) * TS, (by - ay) * TS);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (floor(x, y) || hash(x, y, 21) > 0.4) continue;
      g.fillStyle = hash(x, y, 22) > 0.5 ? '#29232e' : '#251f2a';
      g.beginPath(); g.ellipse(x * TS + 24, y * TS + 24, 20 + hash(x, y, 23) * 10, 16, hash(x, y, 24) * 3, 0, 7); g.fill();
    }
    const sf = shape(ax, ay, bx, by, floor, 18);
    // duvar yüzü (kuzey kenarlarda)
    lip(g, sf, '#3a2f2c', -26);
    g.save();
    g.translate(0, -26);
    g.clip(sf);
    g.translate(0, 26);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (!floor(x, y) || floor(x, y - 1)) continue;
      for (let k = 0; k < 4; k++) {
        g.fillStyle = k % 2 ? 'rgba(232,201,160,0.22)' : 'rgba(232,201,160,0.12)';
        const sx = x * TS + k * 12 + hash(x, y, k) * 6;
        g.fillRect(sx, y * TS - 26, 5, 22 + hash(x, y, k + 5) * 6);
      }
    }
    g.restore();
    g.fillStyle = '#8b7360';
    g.fill(sf);
    g.save();
    g.clip(sf);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (!floor(x, y)) continue;
      const h = hash(x, y, 31), X = x * TS, Y = y * TS;
      if (h < 0.28) { g.fillStyle = '#7c6553'; g.beginPath(); g.ellipse(X + 24, Y + 24, 26, 18, h * 7, 0, 7); g.fill(); }
      if (h > 0.86) { g.fillStyle = 'rgba(240,215,170,0.35)'; g.beginPath(); g.ellipse(X + 20, Y + 28, 18, 9, 0, 0, 7); g.fill(); }
      if (h > 0.4 && h < 0.5) pebble(g, X + 10 + hash(x, y, 32) * 28, Y + 14 + hash(x, y, 33) * 24, 4, '#a08a74');
      if (h > 0.6 && h < 0.64) { g.fillStyle = 'rgba(90,150,170,0.35)'; g.beginPath(); g.ellipse(X + 24, Y + 30, 14, 6, 0, 0, 7); g.fill(); }
    }
    g.restore();
    const sw = shape(ax, ay, bx, by, (x, y) => tt(x, y) === T.CWATER, 22);
    dilate(g, sw, '#6c5a4b', 4);
    g.fillStyle = '#1c4b57';
    g.fill(sw);
    g.save();
    g.translate(0, 6);
    g.clip(sw);
    g.translate(0, -6);
    g.fillStyle = '#163c47';
    g.fill(sw);
    g.restore();
  };

  PAINT.mine = (g, m, ax, ay, bx, by) => {
    const tt = (x, y) => get(m, x, y);
    const floor = (x, y) => { const t = tt(x, y); return t >= 0 && t !== T.MWALL; };
    const deep = m.floor || 1;
    const pal = deep >= 9 ? ['#231a24', '#3d2a3d', '#6b5468', '#5d4a5c'] : deep >= 5 ? ['#1d1d24', '#333440', '#69707a', '#5b6169'] : ['#211a16', '#3b2e25', '#86705a', '#76614d'];
    g.fillStyle = pal[0];
    g.fillRect(ax * TS, ay * TS, (bx - ax) * TS, (by - ay) * TS);
    const sf = shape(ax, ay, bx, by, floor, 14);
    lip(g, sf, pal[1], -24);
    g.save();
    g.translate(0, -24);
    g.clip(sf);
    g.translate(0, 24);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (!floor(x, y) || floor(x, y - 1)) continue;
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x * TS, y * TS - 8, TS, 8);
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(x * TS + hash(x, y, 2) * 30, y * TS - 22, 12, 6);
    }
    g.restore();
    g.fillStyle = pal[2];
    g.fill(sf);
    g.save();
    g.clip(sf);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (!floor(x, y)) continue;
      const h = hash(x, y, 41 + deep), X = x * TS, Y = y * TS;
      if (h < 0.3) { g.fillStyle = pal[3]; g.beginPath(); g.ellipse(X + 24, Y + 24, 24, 16, h * 9, 0, 7); g.fill(); }
      if (h > 0.8) pebble(g, X + 8 + hash(x, y, 42) * 30, Y + 10 + hash(x, y, 43) * 28, 3.5, 'rgba(255,255,255,0.18)');
    }
    g.restore();
  };

  PAINT.sea = (g, m, ax, ay, bx, by) => {
    const tt = (x, y) => get(m, x, y);
    const open = (x, y) => { const t = tt(x, y); return t === T.SFLOOR || t === T.HULL || t === T.HWALL || t === T.DOOR; };
    g.fillStyle = '#163a50';
    g.fillRect(ax * TS, ay * TS, (bx - ax) * TS, (by - ay) * TS);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (open(x, y) || hash(x, y, 51) > 0.5) continue;
      g.fillStyle = hash(x, y, 52) > 0.5 ? '#1d4a60' : '#1a4257';
      g.beginPath(); g.ellipse(x * TS + 24, y * TS + 24, 22, 17, hash(x, y, 53) * 3, 0, 7); g.fill();
    }
    const sf = shape(ax, ay, bx, by, open, 20);
    lip(g, sf, '#2b5d6c', -20);
    g.fillStyle = '#7fb3a8';
    g.fill(sf);
    g.save();
    g.clip(sf);
    for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) {
      if (!open(x, y)) continue;
      const h = hash(x, y, 61), X = x * TS, Y = y * TS;
      g.strokeStyle = 'rgba(255,255,255,0.13)';
      g.lineWidth = 2;
      if (h < 0.4) { g.beginPath(); g.moveTo(X + 4, Y + 20 + h * 20); g.quadraticCurveTo(X + 24, Y + 12 + h * 20, X + 44, Y + 20 + h * 20); g.stroke(); }
      if (h > 0.9) {
        g.fillStyle = '#ff9f6b';
        const cx = X + 24, cy = Y + 24;
        g.beginPath();
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - 1.57, r = k % 2 ? 4 : 10; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
        g.closePath(); g.fill();
      } else if (h > 0.82) tuft(g, X + 24, Y + 34, '#4f9a76', 1.3);
      else if (h > 0.78) pebble(g, X + 20, Y + 30, 4, '#cfe3dc');
    }
    g.restore();
    // gemi tahtaları
    const sh = shape(ax, ay, bx, by, (x, y) => tt(x, y) === T.HULL || tt(x, y) === T.DOOR, 6);
    g.fillStyle = '#6b4a33';
    g.fill(sh);
    g.save();
    g.clip(sh);
    g.strokeStyle = 'rgba(30,18,10,0.45)';
    g.lineWidth = 2;
    for (let y = ay; y < by; y++) {
      g.beginPath(); g.moveTo(ax * TS, y * TS + 16); g.lineTo(bx * TS, y * TS + 16); g.moveTo(ax * TS, y * TS + 32); g.lineTo(bx * TS, y * TS + 32); g.stroke();
    }
    g.restore();
    const sw = shape(ax, ay, bx, by, (x, y) => tt(x, y) === T.HWALL, 6);
    lip(g, sw, '#2a1b12', 10);
    g.fillStyle = '#4a3122';
    g.fill(sw);
    g.save();
    g.clip(sw);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = ay; y < by; y++) g.fillRect(ax * TS, y * TS + 6, (bx - ax) * TS, 4);
    g.restore();
  };

  // ---------- parça önbelleği ----------
  W.bakeChunk = function (m, ci) {
    const cx = ci % m.ncx, cy = (ci / m.ncx) | 0;
    const x0 = cx * CH, y0 = cy * CH, tw = Math.min(CH, m.w - x0), th = Math.min(CH, m.h - y0);
    if (m.kind === 'island') {
      let any = false;
      for (let y = Math.max(0, y0 - 1); y < Math.min(m.h, y0 + th + 1) && !any; y++) for (let x = Math.max(0, x0 - 1); x < Math.min(m.w, x0 + tw + 1); x++) if (m.hgt[y * m.w + x] > 0) { any = true; break; }
      if (!any) { m.chunks[ci] = 0; return; }
    }
    const c = document.createElement('canvas');
    c.width = tw * TS;
    c.height = th * TS;
    const g = c.getContext('2d');
    g.translate(-x0 * TS, -y0 * TS);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    PAINT[m.kind](g, m, x0 - 1, y0 - 1, x0 + tw + 1, y0 + th + 2);
    m.chunks[ci] = c;
  };
  W.bakeAll = function (m) {
    for (let i = 0; i < m.chunks.length; i++) if (m.chunks[i] === null) W.bakeChunk(m, i);
  };
  // bütçeli ön pişirme: true dönerse hepsi hazır
  W.prebake = function (maps, budgetMs) {
    const t0 = performance.now();
    for (const m of maps) {
      if (!m) continue;
      for (let i = 0; i < m.chunks.length; i++) {
        if (m.chunks[i] !== null) continue;
        W.bakeChunk(m, i);
        if (performance.now() - t0 > budgetMs) return false;
      }
    }
    return true;
  };
  W.freeChunks = function (m) {
    for (let i = 0; i < m.chunks.length; i++) {
      const c = m.chunks[i];
      if (c) { c.width = 0; c.height = 0; }
      m.chunks[i] = null;
    }
  };
  W.drawGround = function (g, m, camX, camY, vw, vh, ox, oy) {
    const cs = CH * TS;
    const cx0 = Math.max(0, Math.floor(camX / cs)), cx1 = Math.min(m.ncx - 1, Math.floor((camX + vw) / cs));
    const cy0 = Math.max(0, Math.floor(camY / cs)), cy1 = Math.min(m.ncy - 1, Math.floor((camY + vh) / cs));
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const ci = cy * m.ncx + cx;
      if (m.chunks[ci] === null) W.bakeChunk(m, ci);
      const c = m.chunks[ci];
      if (!c) continue;
      g.drawImage(c, Math.round(ox + cx * cs - camX), Math.round(oy + cy * cs - camY));
    }
  };

  // ---------- harita üreticileri ----------
  function finish(m) {
    W.refreshBlock(m);
    return m;
  }

  W.genIsland = function (seed) {
    const w = 84, h = 62;
    const m = makeMap('island', 'island', w, h, T.DEEP);
    m.name = 'Hazine Adası';
    const n1 = U.noise2D(1923), n2 = U.noise2D(4471), rnd = U.rng(seed);
    const H = m.hgt;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - w / 2) / (w * 0.47), ny = (y + 0.5 - h * 0.49) / (h * 0.45);
      const d = Math.hypot(nx, ny);
      const e = 1 - d + (U.fbm(n1, x * 0.075, y * 0.075, 4) - 0.5) * 0.4;
      let lv = e < 0.03 ? 0 : e < 0.1 ? 1 : e < 0.18 ? 2 : 3;
      if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) lv = 0;
      H[y * w + x] = lv;
    }
    const raise = (cx, cy, r) => disc(m, cx, cy, r + 3, (x, y, i, d) => {
      if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3) return;
      const want = d <= r ? 3 : d <= r + 1.6 ? 2 : 1;
      if (H[i] < want) H[i] = want;
    });
    [[40, 31, 9], [16, 32, 8], [24, 13, 6], [40, 11, 8], [56, 12, 5], [70, 29, 7], [14, 50, 4], [44, 49, 4], [58, 46, 5], [28, 44, 6]].forEach(([x, y, r]) => raise(x, y, r));
    // yayla (kuzey dağ) ve doğu tepesi
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (H[i] !== 3) continue;
      const edge = 15 + Math.sin(x * 0.23) * 2.2 + (n2(x * 0.3, 0) - 0.5) * 3;
      const inMtn = y < edge && x >= 13 && x <= 61;
      const hill = Math.hypot((x - 70) / 6.5, (y - 27) / 5.2) < 1;
      if (!inMtn && !hill) continue;
      let rim = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1]]) if ((H[(y + dy) * w + x + dx] || 0) < 3) rim = true;
      if (!rim) H[i] = 4;
    }
    // zemin türleri
    for (let i = 0; i < w * h; i++) m.t[i] = H[i] === 0 ? T.DEEP : H[i] === 1 ? T.WATER : H[i] === 2 ? T.SAND : T.GRASS;
    // uçurum yüzleri (yayla altı)
    for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) {
      if (H[y * w + x] === 4 && H[(y + 1) * w + x] < 4) m.t[(y + 1) * w + x] = T.CLIFF;
    }
    const cliffRow = (x, fromY) => { for (let y = fromY; y > 2; y--) if (m.t[y * w + x] === T.CLIFF) return y; return -1; };
    // ırmak: dağ gölünden güneydoğuya
    const lake = [50, 9];
    disc(m, lake[0] + 0.5, lake[1] + 0.5, 2.6, (x, y, i) => { m.t[i] = T.RIVER; H[i] = 1; });
    const river = [[50, 10], [52, 15], [53, 20], [52, 26], [55, 31], [58, 37], [61, 43], [64, 50], [67, 57], [69, 61]];
    polyline(m, river, 1.15, (x, y, i) => {
      if (H[i] < 2) return;
      if (m.t[i] === T.CLIFF && (!m.spots.fall || x < m.spots.fall[0])) m.spots.fall = [x, y];
      m.t[i] = T.RIVER;
      H[i] = 1;
    });
    // patikalar
    const pathOk = (i) => m.t[i] === T.GRASS || m.t[i] === T.SAND;
    const P = (pts, r) => polyline(m, pts, r || 1.05, (x, y, i) => { if (pathOk(i)) m.t[i] = T.PATH; });
    const mineX = 25, mineY = cliffRow(mineX, 24);
    const stairX = 40, stairY = cliffRow(stairX, 26);
    const caveX = 70, caveY = cliffRow(caveX, 40);
    m.spots.mine = [mineX, mineY];
    m.spots.cave = [caveX, caveY];
    P([[40, 31], [38, 27], [33, 24], [28, 22], [mineX, mineY + 1]]);
    P([[40, 31], [40, stairY + 1]]);
    P([[40, 31], [31, 33], [24, 33], [18, 31]]);
    P([[41, 32], [42, 39], [44, 45], [44, 51]]);
    P([[39, 33], [32, 39], [24, 45], [17, 49]]);
    P([[41, 31], [49, 32], [56, 34], [63, 35], [caveX, caveY + 1]]);
    P([[44, 45], [52, 46], [58, 47]]);
    // merdiven ve yayla patikası
    for (const x of [stairX, stairX + 1]) {
      const y = cliffRow(x, 26);
      if (y > 0) m.t[y * w + x] = T.STAIRS;
    }
    polyline(m, [[40, stairY - 1], [40, 11], [33, 8], [26, 7]], 0.9, (x, y, i) => { if (H[i] === 4 && m.t[i] === T.GRASS) m.t[i] = T.PATH; });
    polyline(m, [[40, 11], [47, 10]], 0.9, (x, y, i) => { if (H[i] === 4 && m.t[i] === T.GRASS) m.t[i] = T.PATH; });
    m.spots.stairs = [stairX, stairY];
    // köprüler
    polyline(m, [[41, 31], [49, 32], [56, 34], [63, 35]], 1.05, (x, y, i) => { if (m.t[i] === T.RIVER) m.t[i] = T.PLANK; });
    polyline(m, [[44, 45], [52, 46], [58, 47], [64, 47]], 1.05, (x, y, i) => { if (m.t[i] === T.RIVER) m.t[i] = T.PLANK; });
    polyline(m, [[47, 10], [56, 12]], 0.9, (x, y, i) => { if (m.t[i] === T.RIVER && H[i] === 1 && y > 11) m.t[i] = T.PLANK; });
    // köy meydanı
    disc(m, 40.5, 31.5, 4.3, (x, y, i) => { if (m.t[i] === T.GRASS || m.t[i] === T.PATH) m.t[i] = T.COBBLE; });
    // orman
    m.forestPath = new Uint8Array(w * h);
    for (let y = 16; y < 54; y++) for (let x = 3; x < 30; x++) {
      const i = y * w + x;
      const f = U.fbm(n2, x * 0.12, y * 0.12, 3) + (30 - x) * 0.012;
      if (f > 0.56 && H[i] === 3) {
        if (m.t[i] === T.GRASS) m.t[i] = T.FOREST;
        else if (m.t[i] === T.PATH) m.forestPath[i] = 1;
      }
    }
    // yaşlı çınar açıklığı
    const oak = [15, 30];
    disc(m, oak[0] + 1, oak[1] + 0.5, 3.4, (x, y, i) => { if (m.t[i] === T.FOREST) m.t[i] = T.GRASS; });
    m.spots.oldtree = oak;
    // bostan (tarla) ve çit
    const fx0 = 47, fy0 = 35;
    for (let y = fy0 - 1; y <= fy0 + 4; y++) for (let x = fx0 - 1; x <= fx0 + 4; x++) {
      const i = y * w + x;
      const edge = x === fx0 - 1 || x === fx0 + 4 || y === fy0 - 1 || y === fy0 + 4;
      if (edge) { if (!(x === fx0 - 1 && (y === fy0 + 1 || y === fy0 + 2))) m.t[i] = T.FENCE; else m.t[i] = T.PATH; } else m.t[i] = T.FARM;
    }
    m.spots.farm = [fx0, fy0];
    // iskele
    let pier = 50;
    for (let y = 44; y < h - 2; y++) if (H[y * w + 44] <= 1) { pier = y; break; }
    const pierEnd = Math.min(h - 3, pier + 5);
    for (let y = pier - 1; y <= pierEnd; y++) for (const x of [43, 44, 45]) { m.t[y * w + x] = T.PLANK; }
    m.spots.pier = [44, pierEnd];
    m.spots.pierRoot = [44, pier - 1];
    finish(m);

    // ---------- nesneler ----------
    const A = (k, x, y, e) => W.addProp(m, k, x, y, e);
    const free = (x, y, wd) => {
      for (let k = 0; k < (wd || 1); k++) {
        const i = y * w + x + k;
        if (x + k >= w || m.block[i] || m.t[i] === T.PATH || m.t[i] === T.STAIRS || m.t[i] === T.PLANK || m.t[i] === T.COBBLE || m.t[i] === T.FARM || m.t[i] === T.FENCE || m.t[i] === T.CLIFF) return false;
      }
      return true;
    };
    A('house', 31, 27, { v: 0 });
    A('house', 44, 25, { v: 1 });
    A('house', 30, 35, { v: 2 });
    A('stall', 43, 34);
    A('board', 37, 28);
    A('mailbox', 43, 28);
    A('well', 35, 29);
    A('campfire', 40, 31);
    A('lamp', 37, 34);
    A('lamp', 44, 30);
    A('lamp', 42, 27);
    A('barrel', 47, 33);
    A('crate', 46, 33);
    A('bigtree', oak[0], oak[1]);
    A('lighthouse', 11, 49);
    A('pump', 45, pierEnd - 1);
    A('sign', 23, mineY + 2, { label: 'Maden' });
    A('sign', 66, caveY + 2, { label: 'Ballıca Mağarası' });
    A('sign', 46, pier - 2, { label: 'İskele' });
    A('sign', 22, 34, { label: 'Yaşlı Çınar Ormanı' });
    m.spots.shop = [44, 33];
    m.spots.camp = [40, 32];
    m.spots.mail = [43, 29];
    m.spots.board = [37, 29];
    m.spots.light = [12, 51];
    // çınarın kuzeyindeki üç taş ve kazı izleri
    [[oak[0] - 1, oak[1] - 3], [oak[0] + 1, oak[1] - 3], [oak[0], oak[1] - 5]].forEach(([x, y], k) => A('stone', x, y, { v: k }));
    m.spots.dig = [oak[0], oak[1] - 4];
    // ağaçlar ve diğerleri
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const i = y * w + x, t = m.t[i], hh = hash(x, y, seed % 997);
      if (!free(x, y)) continue;
      const nearPath = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const q = m.t[(y + dy) * w + x + dx]; return q === T.PATH || q === T.PLANK || q === T.STAIRS || q === T.COBBLE || q === T.FARM || q === T.FENCE; });
      if (nearPath) continue;
      if (Math.hypot(x - 40, y - 31) < 7 || Math.hypot(x - oak[0], y - oak[1]) < 4.2) continue;
      if (Math.hypot(x - 12.5, y - 50.5) < 5.5 || Math.hypot(x - m.spots.dig[0], y - m.spots.dig[1]) < 3.2) continue;
      if (t === T.FOREST) {
        if (hh < 0.3) A(hash(x, y, 77) < 0.62 ? 'oak' : 'pine', x, y, { v: (hash(x, y, 78) * 3) | 0 });
        else if (hh < 0.42) A('bush', x, y);
        else if (hh < 0.45) A('berry', x, y, { ripe: true });
      } else if (t === T.GRASS && H[i] === 3) {
        if (hh < 0.035) A('oak', x, y, { v: hash(x, y, 79) < 0.25 ? 2 : (hash(x, y, 78) * 2) | 0 });
        else if (hh < 0.05) A('bush', x, y);
        else if (hh < 0.056) A('berry', x, y, { ripe: true });
        else if (hh < 0.062) A('rock', x, y, { hp: 2, ore: 'stone' });
      } else if (t === T.GRASS && H[i] === 4) {
        if (hh < 0.07) A('pine', x, y, { v: 0 });
        else if (hh < 0.15) A('rock', x, y, { hp: 2, ore: hash(x, y, 80) < 0.3 ? 'copper' : 'stone' });
        else if (hh < 0.17 && free(x + 1, y) && m.hgt[i + 1] === 4) A('boulder', x, y);
      } else if (t === T.SAND) {
        const coast = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 2]].some(([dx, dy]) => m.hgt[(y + dy) * w + x + dx] <= 1);
        if (hh < 0.06 && !coast) A('palm', x, y);
        else if (hh < 0.07) A('rock', x, y, { hp: 2, ore: 'stone' });
      }
    }
    return m;
  };

  W.genCave = function (seed) {
    const w = 56, h = 42;
    const m = makeMap('cave', 'cave', w, h, T.CWALL);
    m.name = 'Ballıca Mağarası';
    const n = U.noise2D(8812), rnd = U.rng(seed);
    const carve = (cx, cy, r) => disc(m, cx, cy, r * 1.25, (x, y, i, d) => {
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return;
      const rr = r * (0.82 + U.fbm(n, x * 0.25, y * 0.25, 2) * 0.4);
      if (d <= rr) m.t[i] = T.CFLOOR;
    });
    const tunnel = (pts, r) => {
      for (let k = 0; k < pts.length - 1; k++) {
        const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
        const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const wob = Math.sin(t * Math.PI) * (n(ax * 0.3 + t * 3, ay * 0.3) - 0.5) * 6;
          const px = ax + (bx - ax) * t + (by - ay) / Math.max(1, Math.hypot(bx - ax, by - ay)) * wob;
          const py = ay + (by - ay) * t - (bx - ax) / Math.max(1, Math.hypot(bx - ax, by - ay)) * wob;
          disc(m, px + 0.5, py + 0.5, r, (x, y, idx) => { if (x > 0 && y > 0 && x < w - 1 && y < h - 1) m.t[idx] = T.CFLOOR; });
        }
      }
    };
    const R = {
      gate: [29, 9], secret: [29, 4], hall: [17, 28], lake: [36, 30], bats: [11, 12], crystal: [45, 12], jun: [29, 18], ent: [6, 37],
    };
    carve(R.ent[0], R.ent[1], 3.2);
    carve(R.hall[0], R.hall[1], 6.6);
    carve(R.lake[0], R.lake[1], 7.6);
    carve(R.bats[0], R.bats[1], 5.2);
    carve(R.crystal[0], R.crystal[1], 6);
    carve(R.jun[0], R.jun[1], 3.4);
    carve(R.secret[0], R.secret[1] + 0.3, 2.6);
    tunnel([R.ent, [10, 33], R.hall], 1.5);
    tunnel([R.hall, [26, 31], R.lake], 1.4);
    tunnel([R.hall, [12, 22], R.bats], 1.2);
    tunnel([R.lake, [44, 24], R.crystal], 1.2);
    tunnel([R.bats, [20, 14], R.jun], 1.1);
    tunnel([R.crystal, [38, 15], R.jun], 1.1);
    tunnel([R.lake, [47, 34], [50, 28]], 1.1);
    // geçit: kapıya giden düz koridor (3 karo genişliğinde)
    for (let y = R.secret[1] + 1; y <= R.jun[1]; y++) for (let x = R.gate[0] - 1; x <= R.gate[0] + 1; x++) m.t[y * w + x] = T.CFLOOR;
    // çıkmaz dallar (kafa karıştırıcı)
    const branches = [[20, 22, 0.9], [24, 12, 2.4], [36, 20, 0.2], [40, 6, 3.3], [8, 24, 4], [22, 36, 1.2], [44, 38, 5.6], [33, 13, 4.4], [16, 6, 2.9]];
    for (const [bx, by, a0] of branches) {
      let x = bx, y = by, a = a0;
      for (let k = 0; k < 14; k++) {
        a += (rnd() - 0.5) * 1.2;
        x += Math.cos(a) * 1.1; y += Math.sin(a) * 1.1;
        if (x < 3 || y < 3 || x > w - 4 || y > h - 4) break;
        disc(m, x, y, 1.05, (xx, yy, i) => { m.t[i] = T.CFLOOR; });
      }
    }
    // gizli oda yalnızca kapıdan açılsın: çevresine kalın duvar halkası
    for (let y = 0; y <= R.gate[1]; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - R.secret[0], y - R.secret[1]);
      const corridor = Math.abs(x - R.gate[0]) <= 1 && y > R.secret[1];
      if (d > 3.3 && d <= 6.5 && !corridor) m.t[y * w + x] = T.CWALL;
    }
    // göl
    disc(m, R.lake[0] + 0.5, R.lake[1] + 0.5, 4.2, (x, y, i, d) => {
      const e = Math.hypot((x + 0.5 - R.lake[0] - 0.5) / 1.25, (y + 0.5 - R.lake[1] - 0.5) / 0.85);
      if (e < 3.4) m.t[i] = T.CWATER;
    });
    m.spots = R;
    finish(m);
    const A = (k, x, y, e) => W.addProp(m, k, x, y, e);
    const isF = (x, y) => get(m, x, y) === T.CFLOOR;
    const nearWall = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(m, x + dx, y + dy) === T.CWALL);
    const clear = (x, y) => isF(x, y) && !m.block[y * w + x];
    // kapı, plakalar, iten taş
    m.gate = A('gate', R.gate[0] - 1, R.gate[1], { foot: [[0, 0], [1, 0], [2, 0]], open: 0 });
    m.gate.x = (R.gate[0] + 0.5) * TS;
    m.plateA = { tx: 9, ty: 10, on: false };
    m.plateB = { tx: 47, ty: 9, on: false };
    for (const pl of [m.plateA, m.plateB]) {
      disc(m, pl.tx + 0.5, pl.ty + 0.5, 1.8, (x, y, i) => { if (m.t[i] === T.CWALL) m.t[i] = T.CFLOOR; });
    }
    W.refreshBlock(m);
    m.gate = m.props.find((p) => p.k === 'gate');
    A('pushrock', 44, 14, { push: 0 });
    disc(m, 44.5, 13, 3, (x, y, i) => { if (m.t[i] === T.CWALL && y > 7 && y < 17) m.t[i] = T.CFLOOR; });
    W.refreshBlock(m);
    m.spots.chestSecret = [R.secret[0], R.secret[1] - 1];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (!clear(x, y)) continue;
      const hh = hash(x, y, seed % 991);
      if (Math.hypot(x - R.ent[0], y - R.ent[1]) < 3 || Math.abs(x - R.gate[0]) <= 2 && y >= R.gate[1] - 1 && y <= R.jun[1] + 1) continue;
      if ([m.plateA, m.plateB].some((pl) => Math.hypot(x - pl.tx, y - pl.ty) < 2)) continue;
      if (Math.hypot(x - 44, y - 14) < 2.5) continue;
      const inCrystal = Math.hypot(x - R.crystal[0], y - R.crystal[1]) < 6.5;
      const inHall = Math.hypot(x - R.hall[0], y - R.hall[1]) < 6.5;
      if (nearWall(x, y) && hh < 0.09) A('stalag', x, y, { v: (hash(x, y, 5) * 3) | 0 });
      else if (inHall && hh < 0.025) A('column', x, y);
      else if (inCrystal && hh < 0.14) A('crystal', x, y, { v: (hash(x, y, 6) * 3) | 0, light: 1 });
      else if (hh < 0.022) A('crystal', x, y, { v: (hash(x, y, 6) * 3) | 0, light: 1 });
      else if (hh < 0.06) A('crock', x, y, { hp: 3, ore: hash(x, y, 7) < 0.25 ? 'gem' : hash(x, y, 7) < 0.6 ? 'copper' : 'stone' });
      else if (hh < 0.075) A('gmush', x, y, { foot: null, light: 1 });
    }
    return m;
  };

  W.genSea = function (seed) {
    const w = 52, h = 38;
    const m = makeMap('sea', 'sea', w, h, T.SFLOOR);
    m.name = 'Batık Gemi Koyu';
    const n = U.noise2D(3307), rnd = U.rng(seed);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const e = U.fbm(n, x * 0.11, y * 0.11, 3);
      let rock = e > 0.6 || x < 2 || x >= w - 2 || y >= h - 2 || y < 1;
      if (Math.hypot(x - 26, y - 3) < 6) rock = false;
      if (x >= 31 && x <= 49 && y >= 21 && y <= 35) rock = false;
      if (rock) m.t[i] = T.SROCK;
    }
    // ana yollar açık kalsın
    polyline(m, [[26, 3], [24, 12], [28, 20], [33, 27]], 1.6, (x, y, i) => { if (x > 1 && x < w - 2 && y < h - 2) m.t[i] = T.SFLOOR; });
    polyline(m, [[24, 12], [12, 16], [8, 28], [16, 33]], 1.4, (x, y, i) => { if (x > 1 && x < w - 2 && y < h - 2) m.t[i] = T.SFLOOR; });
    polyline(m, [[28, 20], [42, 14], [47, 8]], 1.3, (x, y, i) => { if (x > 1 && x < w - 2 && y < h - 2) m.t[i] = T.SFLOOR; });
    // batık gemi gövdesi (elips) — giriş batıda
    const sx = 40, sy = 28, rx = 8.2, ry = 4.6;
    for (let y = 21; y <= 35; y++) for (let x = 30; x <= 50; x++) {
      const e = Math.hypot((x + 0.5 - sx) / rx, (y + 0.5 - sy) / ry);
      if (e < 0.82) m.t[y * w + x] = T.HULL;
      else if (e < 1.08) m.t[y * w + x] = T.HWALL;
    }
    for (let y = 27; y <= 28; y++) for (let x = 31; x <= 34; x++) if (m.t[y * w + x] === T.HWALL) m.t[y * w + x] = T.DOOR;
    // iç bölme: ambar
    for (let y = 24; y <= 32; y++) { if (y !== 28 && m.t[y * w + 43] === T.HULL) m.t[y * w + 43] = T.HWALL; }
    m.spots = { rope: [26, 3], ship: [sx, sy], chest: [46, 28] };
    finish(m);
    const A = (k, x, y, e) => W.addProp(m, k, x, y, e);
    const clear = (x, y) => get(m, x, y) === T.SFLOOR && !m.block[y * w + x];
    A('mast', 38, 26, { foot: null });
    A('barrel', 36, 30);
    A('barrel', 41, 25);
    A('anchor', 22, 9, { foot: null });
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      if (!clear(x, y) || Math.hypot(x - 26, y - 3) < 3.5) continue;
      const hh = hash(x, y, seed % 983);
      const nearRock = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(m, x + dx, y + dy) === T.SROCK);
      if (nearRock && hh < 0.16) A('coral', x, y, { v: (hash(x, y, 3) * 4) | 0 });
      else if (hh < 0.07) A('kelp', x, y, { foot: null, v: (hash(x, y, 4) * 3) | 0 });
      else if (hh < 0.085) A('clam', x, y, { open: false, pearl: hash(x, y, 9) < 0.55 });
      else if (hh < 0.095) A('urn', x, y, { hp: 1 });
      else if (hh < 0.1 && clear(x + 1, y)) A('srock', x, y);
    }
    return m;
  };

  W.genMine = function (seed, floor, last) {
    const w = 32, h = 24;
    const m = makeMap('mine' + floor, 'mine', w, h, T.MWALL);
    m.floor = floor;
    m.name = 'Maden · Kat ' + floor;
    const rnd = U.rng(seed + floor * 7919);
    let a = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) a[i] = rnd() < 0.44 ? 1 : 0;
    const boss = floor === last;
    for (let it = 0; it < 5; it++) {
      const b = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let c = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 1 || yy < 1 || xx >= w - 1 || yy >= h - 1) c++;
          else c += a[yy * w + xx];
        }
        b[y * w + x] = c >= 5 ? 1 : 0;
      }
      a = b;
    }
    if (boss) for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) if (Math.hypot((x - w / 2) / 12, (y - h / 2) / 8) < 1) a[y * w + x] = 0;
    // giriş
    const ex = 4, ey = 4;
    disc({ w, h }, ex + 0.5, ey + 0.5, 2.2, (x, y, i) => { a[i] = 0; });
    polyline({ w, h }, [[ex, ey], [w / 2, h / 2]], 1.2, (x, y, i) => { a[i] = 0; });
    // erişilemeyen yerleri kapat
    const seen = new Uint8Array(w * h), q = [ey * w + ex];
    seen[q[0]] = 1;
    while (q.length) {
      const i = q.pop(), x = i % w, y = (i / w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 1 || yy < 1 || xx >= w - 1 || yy >= h - 1) continue;
        const j = yy * w + xx;
        if (seen[j] || a[j]) continue;
        seen[j] = 1;
        q.push(j);
      }
    }
    for (let i = 0; i < w * h; i++) m.t[i] = seen[i] ? T.MFLOOR : T.MWALL;
    finish(m);
    m.spots = { up: [ex, ey] };
    const A = (k, x, y, e) => W.addProp(m, k, x, y, e);
    const cells = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (m.t[y * w + x] === T.MFLOOR && Math.hypot(x - ex, y - ey) > 3) cells.push([x, y]);
    U.shuffle(cells, rnd);
    A('ladderUp', ex, ey - 1, { foot: null, flat: false });
    if (floor === 1 || floor % 5 === 0) A('elevator', ex + 2, ey - 1);
    // en uzak hücre: aşağı merdiven / sandık
    let far = cells[0], fd = 0;
    for (const c of cells) { const d = Math.hypot(c[0] - ex, c[1] - ey); if (d > fd) { fd = d; far = c; } }
    m.spots.far = far;
    if (boss) {
      m.spots.chest = [Math.round(w / 2), Math.round(h / 2) - 4];
      for (const [x, y] of cells.slice(0, 18)) {
        if (Math.hypot(x - w / 2, y - h / 2) < 6) continue;
        A('beam', x, y);
      }
      return m;
    }
    const ores = floor >= 7 ? ['stone', 'iron', 'gold', 'gold', 'gem', 'iron'] : floor >= 4 ? ['stone', 'stone', 'copper', 'iron', 'iron', 'gem'] : ['stone', 'stone', 'stone', 'copper', 'copper', 'gem'];
    const nRocks = Math.floor(cells.length * 0.3);
    let ladderSet = false;
    for (let k = 0; k < nRocks; k++) {
      const [x, y] = cells[k];
      const ore = rnd() < 0.55 ? 'stone' : ores[(rnd() * ores.length) | 0];
      const hp = { stone: 2, copper: 3, iron: 4, gold: 5, gem: 4 }[ore];
      const pr = A('mrock', x, y, { ore, hp, v: (rnd() * 3) | 0, dark: floor >= 9 ? 'mine9' : floor >= 5 ? 'mine5' : '' });
      if (!ladderSet && Math.hypot(x - ex, y - ey) > 12) { pr.ladder = true; ladderSet = true; }
    }
    if (!ladderSet) { const pr = m.props.find((p) => p.k === 'mrock'); if (pr) pr.ladder = true; }
    for (const [x, y] of cells.slice(nRocks, nRocks + 6)) {
      if ([[1, 0], [-1, 0]].some(([dx]) => get(m, x + dx, y) === T.MWALL)) A('beam', x, y);
    }
    return m;
  };

  // ---------- nesne çizimleri ----------
  const SPR = W.SPR;
  function spr(key, w, h, ax, ay, fn) {
    let s = SPR[key];
    if (s) return s;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.strokeStyle = INK;
    fn(g, w, h);
    s = SPR[key] = { c, ax, ay, w, h };
    return s;
  }
  W.spr = spr;
  W.blit = (g, s, x, y, alpha) => {
    if (alpha != null && alpha < 1) {
      const a = g.globalAlpha;
      g.globalAlpha = a * alpha;
      g.drawImage(s.c, Math.round(x - s.ax), Math.round(y - s.ay));
      g.globalAlpha = a;
    } else g.drawImage(s.c, Math.round(x - s.ax), Math.round(y - s.ay));
  };
  const shadow = (g, x, y, rx, ry, a) => { g.fillStyle = 'rgba(12,18,10,' + (a || 0.22) + ')'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  function blob(g, cs, fill, lw) {
    g.strokeStyle = INK;
    g.lineWidth = lw * 2;
    g.beginPath();
    for (const [x, y, r] of cs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
    g.stroke();
    g.fillStyle = fill;
    g.fill();
  }
  function fsr(g, fill, lw) { g.fillStyle = fill; g.fill(); g.lineWidth = lw || 3; g.strokeStyle = INK; g.stroke(); }
  function poly(g, pts) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); }

  const S = {};
  S.oak = (v) => spr('oak' + v, 170, 210, 85, 196, (g) => {
    shadow(g, 85, 196, 48, 13);
    g.beginPath();
    g.moveTo(72, 197); g.quadraticCurveTo(77, 168, 75, 128); g.lineTo(95, 128); g.quadraticCurveTo(93, 168, 99, 197); g.quadraticCurveTo(85, 202, 72, 197);
    fsr(g, '#8b5a34', 4);
    g.strokeStyle = '#6a4224';
    g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(82, 140); g.lineTo(83, 186); g.moveTo(90, 150); g.lineTo(89, 176); g.stroke();
    const pal = v === 1 ? ['#2f7a3f', '#3f9150', '#5aa95c'] : ['#3b8c46', '#52a756', '#78c565'];
    const C = [[85, 86, 56], [46, 106, 38], [124, 106, 38], [57, 60, 36], [112, 58, 36], [85, 124, 40]];
    blob(g, C, pal[0], 4);
    g.fillStyle = pal[1];
    for (const [x, y, r] of C) { g.beginPath(); g.arc(x - r * 0.18, y - r * 0.2, r * 0.68, 0, 7); g.fill(); }
    g.fillStyle = pal[2];
    for (const [x, y, r] of C) { g.beginPath(); g.arc(x - r * 0.3, y - r * 0.36, r * 0.3, 0, 7); g.fill(); }
    if (v === 2) {
      for (const [x, y] of [[60, 96], [104, 84], [84, 120], [122, 116], [48, 70], [96, 50]]) {
        g.beginPath(); g.arc(x, y, 7, 0, 7); fsr(g, '#e8463c', 2.5);
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x - 2, y - 2, 2, 0, 7); g.fill();
      }
    }
  });
  S.pine = (v) => spr('pine' + v, 120, 210, 60, 198, (g) => {
    shadow(g, 60, 198, 34, 10);
    g.beginPath(); g.rect(52, 160, 16, 38); fsr(g, '#7a4b2a', 3.5);
    const col = v === 1 ? '#2a6b46' : '#2f7d4f', hi = v === 1 ? '#3b8a5a' : '#45a066';
    const tiers = [[60, 20, 34, 70], [60, 56, 46, 116], [60, 96, 56, 170]];
    g.strokeStyle = INK;
    g.lineWidth = 8;
    g.beginPath();
    for (const [x, top, hw, bot] of tiers) { g.moveTo(x, top); g.lineTo(x + hw, bot); g.lineTo(x - hw, bot); g.closePath(); }
    g.stroke();
    g.fillStyle = col;
    g.fill();
    g.fillStyle = hi;
    for (const [x, top, hw, bot] of tiers) { g.beginPath(); g.moveTo(x, top + 6); g.lineTo(x - hw * 0.15, bot - 6); g.lineTo(x - hw * 0.8, bot - 4); g.closePath(); g.fill(); }
  });
  S.palm = () => spr('palm', 170, 220, 64, 208, (g) => {
    shadow(g, 70, 208, 36, 10);
    g.strokeStyle = INK;
    g.lineWidth = 17;
    g.beginPath(); g.moveTo(62, 206); g.quadraticCurveTo(52, 140, 96, 70); g.stroke();
    g.strokeStyle = '#a8743f';
    g.lineWidth = 11;
    g.stroke();
    g.strokeStyle = '#7f532b';
    g.lineWidth = 2.5;
    for (let k = 0; k < 8; k++) {
      const t = k / 8, x = (1 - t) * (1 - t) * 62 + 2 * (1 - t) * t * 52 + t * t * 96, y = (1 - t) * (1 - t) * 206 + 2 * (1 - t) * t * 140 + t * t * 70;
      g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y - 2); g.stroke();
    }
    const fr = [[-2.7, 64], [-2.1, 70], [-1.2, 58], [-0.4, 66], [0.4, 62], [-3.3, 50]];
    for (const [a, L] of fr) {
      const ex = 96 + Math.cos(a) * L, ey = 70 + Math.sin(a) * L * 0.75 + 18;
      g.beginPath();
      g.moveTo(96, 70);
      g.quadraticCurveTo(96 + Math.cos(a - 0.35) * L * 0.6, 70 + Math.sin(a - 0.35) * L * 0.5 - 14, ex, ey);
      g.quadraticCurveTo(96 + Math.cos(a + 0.3) * L * 0.5, 70 + Math.sin(a + 0.3) * L * 0.4 + 4, 96, 70);
      fsr(g, '#3e9b4c', 3.5);
    }
    for (const [x, y] of [[90, 78], [102, 80], [96, 86]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); fsr(g, '#7a4b25', 2.5); }
  });
  S.bush = (v) => spr('bush' + v, 90, 74, 45, 64, (g) => {
    shadow(g, 45, 64, 32, 8);
    const C = [[45, 40, 24], [24, 50, 17], [66, 50, 17], [45, 54, 20]];
    blob(g, C, '#3f8d42', 3.5);
    g.fillStyle = '#58a955';
    for (const [x, y, r] of C) { g.beginPath(); g.arc(x - 4, y - 5, r * 0.55, 0, 7); g.fill(); }
    if (v === 1) for (const [x, y] of [[30, 42], [52, 34], [60, 52], [38, 56], [46, 44]]) {
      g.beginPath(); g.arc(x, y, 5.5, 0, 7); fsr(g, '#b4326b', 2);
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 1.6, 0, 7); g.fill();
    }
  });
  const ORE_C = { stone: null, copper: '#e08a3c', iron: '#c9d6e8', gold: '#ffd23d', gem: '#c56cff' };
  S.rock = (ore, v, dark) => spr('rock' + ore + v + (dark || ''), 70, 62, 35, 54, (g) => {
    shadow(g, 35, 54, 26, 7);
    const base = dark === 'mine9' ? '#7d6a7c' : dark === 'mine5' ? '#868b94' : dark === 'cave' ? '#a08670' : '#a9a49a';
    const pts = v === 1 ? [10, 50, 6, 30, 18, 12, 40, 8, 60, 20, 64, 44, 50, 54, 22, 56] : v === 2 ? [8, 48, 12, 22, 30, 10, 52, 14, 62, 34, 58, 52, 36, 58, 16, 56] : [10, 52, 8, 32, 24, 14, 46, 12, 62, 28, 62, 48, 46, 56, 24, 57];
    poly(g, pts);
    fsr(g, base, 3.5);
    g.save();
    g.clip();
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.beginPath(); g.ellipse(44, 52, 30, 14, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.beginPath(); g.ellipse(26, 22, 14, 8, -0.4, 0, 7); g.fill();
    g.restore();
    const oc = ORE_C[ore];
    if (oc) {
      const spots = ore === 'gem' ? [[24, 34, 1], [42, 26, 1.2], [44, 44, 0.9]] : [[22, 32, 1], [40, 24, 1.2], [46, 42, 0.9], [30, 46, 0.8]];
      for (const [x, y, s] of spots) {
        if (ore === 'gem') { poly(g, [x, y - 9 * s, x + 6 * s, y, x, y + 7 * s, x - 6 * s, y]); fsr(g, oc, 2.5); }
        else { poly(g, [x - 5 * s, y, x - 1 * s, y - 6 * s, x + 6 * s, y - 3 * s, x + 4 * s, y + 5 * s]); fsr(g, oc, 2); }
      }
    } else {
      g.strokeStyle = 'rgba(40,30,25,0.55)';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(36, 18); g.lineTo(32, 30); g.lineTo(38, 38); g.stroke();
    }
  });
  S.boulder = () => spr('boulder', 120, 92, 60, 82, (g) => {
    shadow(g, 60, 82, 52, 11);
    poly(g, [8, 78, 6, 44, 24, 16, 60, 8, 98, 18, 114, 50, 108, 78, 70, 86, 30, 86]);
    fsr(g, '#9c978c', 4);
    g.save(); g.clip();
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(76, 84, 54, 26, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(42, 28, 26, 12, -0.3, 0, 7); g.fill();
    g.fillStyle = '#7aa85a'; g.beginPath(); g.ellipse(56, 14, 22, 7, 0, 0, 7); g.fill();
    g.restore();
  });
  S.house = (v) => spr('house' + v, 176, 214, 88, 202, (g) => {
    const roof = ['#c8553d', '#3f6fb5', '#4f8a4b'][v % 3], roofD = ['#9e3f2c', '#2f548c', '#3a6a38'][v % 3];
    shadow(g, 88, 202, 82, 12);
    g.beginPath(); g.rect(16, 104, 144, 98); fsr(g, '#f2e3c4', 4);
    g.fillStyle = '#d9c39c'; g.fillRect(18, 178, 140, 22);
    g.strokeStyle = '#8a5d36'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(18, 106); g.lineTo(18, 200); g.moveTo(158, 106); g.lineTo(158, 200); g.moveTo(18, 140); g.lineTo(158, 140); g.stroke();
    // kapı
    g.beginPath(); g.roundRect(72, 138, 32, 64, [14, 14, 0, 0]); fsr(g, '#8c5a33', 3.5);
    g.fillStyle = '#ffd166'; g.beginPath(); g.arc(97, 172, 3, 0, 7); g.fill();
    // pencereler
    for (const x of [30, 118]) {
      g.beginPath(); g.rect(x, 150, 28, 26); fsr(g, '#bfe3f2', 3);
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 14, 150); g.lineTo(x + 14, 176); g.moveTo(x, 163); g.lineTo(x + 28, 163); g.stroke();
      g.beginPath(); g.rect(x - 3, 176, 34, 6); fsr(g, '#7d5232', 2);
      g.fillStyle = '#ff8fab'; g.beginPath(); g.arc(x + 6, 174, 4, 0, 7); g.arc(x + 20, 174, 4, 0, 7); g.fill();
    }
    // baca
    g.beginPath(); g.rect(122, 30, 18, 46); fsr(g, '#b4826a', 3.5);
    // çatı
    poly(g, [4, 112, 40, 34, 136, 34, 172, 112]);
    fsr(g, roof, 4);
    g.save(); g.clip();
    g.strokeStyle = roofD; g.lineWidth = 3;
    for (let y = 48; y < 112; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(176, y); g.stroke(); }
    for (let y = 48, k = 0; y < 112; y += 14, k++) for (let x = (k % 2) * 12; x < 176; x += 24) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 14); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 34, 176, 10);
    g.restore();
    g.beginPath(); g.rect(2, 108, 172, 8); fsr(g, roofD, 3);
  });
  S.stall = () => spr('stall', 176, 172, 88, 160, (g) => {
    shadow(g, 88, 160, 82, 10);
    for (const x of [16, 154]) { g.beginPath(); g.rect(x, 52, 8, 104); fsr(g, '#8a5d36', 3); }
    g.beginPath(); g.rect(8, 104, 160, 54); fsr(g, '#b98a55', 4);
    g.strokeStyle = '#7a5530'; g.lineWidth = 2.5;
    for (let x = 8; x < 168; x += 20) { g.beginPath(); g.moveTo(x, 106); g.lineTo(x, 156); g.stroke(); }
    g.beginPath(); g.rect(4, 96, 168, 12); fsr(g, '#d8a868', 3);
    // tezgâh üstü mallar
    const Ar = FG.Art;
    if (Ar) {
      Ar.draw(g, 'apple', 30, 86, 22);
      Ar.draw(g, 'fish', 62, 88, 26, { color: '#7fb6d6' });
      Ar.draw(g, 'potion', 92, 82, 26, { color: '#57d2b0' });
      Ar.draw(g, 'pickaxe', 122, 84, 26);
      Ar.draw(g, 'lamp', 150, 84, 22);
    }
    // tente
    poly(g, [0, 28, 176, 28, 168, 60, 8, 60]);
    fsr(g, '#f4ecdc', 4);
    g.save(); g.clip();
    g.fillStyle = '#d64545';
    for (let x = 0; x < 176; x += 32) { poly(g, [x, 28, x + 16, 28, x + 14, 62, x - 2, 62]); g.fill(); }
    g.restore();
    g.beginPath();
    for (let x = 8; x < 168; x += 20) g.arc(x + 10, 60, 10, 0, Math.PI);
    g.fillStyle = '#d64545'; g.fill(); g.lineWidth = 3; g.stroke();
  });
  S.board = () => spr('board', 96, 110, 48, 102, (g) => {
    shadow(g, 48, 102, 34, 7);
    for (const x of [18, 70]) { g.beginPath(); g.rect(x, 40, 8, 62); fsr(g, '#7d5232', 3); }
    g.beginPath(); g.rect(8, 22, 80, 54); fsr(g, '#a8784a', 4);
    g.fillStyle = '#f4ecdc';
    for (const [x, y, w2, h2, r] of [[16, 30, 24, 20, -0.08], [46, 28, 30, 24, 0.06], [22, 54, 30, 16, 0.04], [58, 54, 20, 16, -0.1]]) {
      g.save(); g.translate(x + w2 / 2, y + h2 / 2); g.rotate(r); g.beginPath(); g.rect(-w2 / 2, -h2 / 2, w2, h2); fsr(g, '#f4ecdc', 2);
      g.fillStyle = '#c94040'; g.beginPath(); g.arc(0, -h2 / 2 + 3, 2.5, 0, 7); g.fill(); g.restore();
    }
    g.beginPath(); g.moveTo(2, 24); g.lineTo(48, 6); g.lineTo(94, 24); g.lineTo(88, 28); g.lineTo(48, 12); g.lineTo(8, 28); g.closePath(); fsr(g, '#7d5232', 3);
  });
  S.mailbox = (flag) => spr('mailbox' + (flag ? 1 : 0), 64, 96, 30, 88, (g) => {
    shadow(g, 30, 88, 16, 5);
    g.beginPath(); g.rect(26, 44, 8, 44); fsr(g, '#7d5232', 3);
    g.beginPath(); g.roundRect(8, 22, 44, 28, [14, 14, 2, 2]); fsr(g, '#d64545', 3.5);
    g.beginPath(); g.rect(10, 38, 6, 8); fsr(g, '#2b2b2b', 2);
    if (flag) { g.beginPath(); g.rect(50, 8, 4, 26); fsr(g, '#7d5232', 2); g.beginPath(); g.rect(52, 8, 12, 9); fsr(g, '#ffc83d', 2); }
    else { g.beginPath(); g.rect(48, 30, 14, 4); fsr(g, '#ffc83d', 2); }
  });
  S.well = () => spr('well', 110, 130, 55, 120, (g) => {
    shadow(g, 55, 120, 46, 9);
    for (const x of [16, 88]) { g.beginPath(); g.rect(x, 30, 7, 70); fsr(g, '#7d5232', 3); }
    g.beginPath(); g.ellipse(55, 92, 44, 16, 0, 0, 7); g.rect(11, 92, 88, 22); g.ellipse(55, 114, 44, 12, 0, 0, Math.PI);
    g.fillStyle = '#9a958c'; g.fill();
    g.beginPath(); g.rect(11, 92, 88, 22); g.fillStyle = '#9a958c'; g.fill();
    g.lineWidth = 3.5; g.strokeStyle = INK;
    g.beginPath(); g.moveTo(11, 92); g.lineTo(11, 114); g.moveTo(99, 92); g.lineTo(99, 114); g.stroke();
    g.beginPath(); g.ellipse(55, 114, 44, 10, 0, 0, Math.PI); g.stroke();
    g.strokeStyle = 'rgba(40,30,25,0.4)'; g.lineWidth = 2;
    for (const [x, y] of [[24, 100], [48, 104], [72, 100], [36, 110], [84, 108]]) { g.beginPath(); g.rect(x, y, 14, 7); g.stroke(); }
    g.beginPath(); g.ellipse(55, 92, 44, 16, 0, 0, 7); fsr(g, '#b5afa3', 3.5);
    g.beginPath(); g.ellipse(55, 92, 32, 10, 0, 0, 7); fsr(g, '#1f4a6b', 2.5);
    poly(g, [4, 34, 55, 4, 106, 34, 98, 40, 55, 14, 12, 40]); fsr(g, '#a8473a', 3.5);
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(55, 30); g.lineTo(55, 70); g.stroke();
    g.beginPath(); g.rect(48, 66, 14, 12); fsr(g, '#8a5d36', 2);
  });
  S.lamp = () => spr('lamp', 40, 124, 20, 116, (g) => {
    shadow(g, 20, 116, 12, 4);
    g.beginPath(); g.rect(17, 30, 6, 86); fsr(g, '#3b3f4a', 2.5);
    g.beginPath(); g.rect(10, 108, 20, 8); fsr(g, '#3b3f4a', 2.5);
    g.beginPath(); g.roundRect(8, 10, 24, 26, 4); fsr(g, '#ffe7a3', 3);
    g.beginPath(); g.moveTo(4, 12); g.lineTo(20, 2); g.lineTo(36, 12); g.closePath(); fsr(g, '#3b3f4a', 2.5);
  });
  S.lighthouse = () => spr('lighthouse', 130, 320, 65, 308, (g) => {
    shadow(g, 65, 308, 56, 12);
    poly(g, [30, 304, 42, 70, 88, 70, 100, 304]);
    fsr(g, '#f4ecdc', 4);
    g.save(); g.clip();
    g.fillStyle = '#d64545';
    for (let y = 100; y < 310; y += 70) g.fillRect(0, y, 130, 34);
    g.restore();
    poly(g, [30, 304, 42, 70, 88, 70, 100, 304]); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.roundRect(56, 262, 18, 42, [8, 8, 0, 0]); fsr(g, '#7d5232', 3);
    g.beginPath(); g.rect(30, 62, 70, 12); fsr(g, '#3b3f4a', 3);
    g.beginPath(); g.rect(42, 30, 46, 34); fsr(g, '#ffe7a3', 3.5);
    g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(57, 30); g.lineTo(57, 64); g.moveTo(73, 30); g.lineTo(73, 64); g.stroke();
    poly(g, [36, 32, 65, 6, 94, 32]); fsr(g, '#d64545', 3.5);
  });
  S.barrel = () => spr('barrel', 48, 60, 24, 54, (g) => {
    shadow(g, 24, 54, 18, 5);
    g.beginPath(); g.roundRect(6, 10, 36, 44, 10); fsr(g, '#a8743f', 3);
    g.fillStyle = '#5a5f6b'; g.fillRect(7, 18, 34, 5); g.fillRect(7, 40, 34, 5);
    g.beginPath(); g.ellipse(24, 12, 17, 6, 0, 0, 7); fsr(g, '#c08a52', 2.5);
  });
  S.crate = () => spr('crate', 52, 58, 26, 52, (g) => {
    shadow(g, 26, 52, 20, 5);
    g.beginPath(); g.rect(6, 12, 40, 40); fsr(g, '#c99a62', 3);
    g.strokeStyle = '#8a5d36'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(8, 14); g.lineTo(44, 50); g.moveTo(44, 14); g.lineTo(8, 50); g.stroke();
    g.beginPath(); g.rect(6, 12, 40, 40); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  });
  S.campfire = () => spr('campfire', 84, 56, 42, 40, (g) => {
    shadow(g, 42, 42, 34, 9, 0.28);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.beginPath(); g.ellipse(42 + Math.cos(a) * 26, 36 + Math.sin(a) * 11, 9, 7, 0, 0, 7); fsr(g, '#9a958c', 2.5);
    }
    g.save(); g.translate(42, 34);
    for (const r of [-0.5, 0.5, 0]) { g.save(); g.rotate(r); g.beginPath(); g.roundRect(-22, -5, 44, 10, 5); fsr(g, '#8b5a34', 2.5); g.restore(); }
    g.restore();
  });
  S.tent = () => spr('tent', 130, 110, 65, 100, (g) => {
    shadow(g, 65, 100, 60, 9);
    poly(g, [8, 98, 65, 14, 122, 98]); fsr(g, '#e8a33d', 4);
    poly(g, [65, 14, 50, 98, 80, 98]); fsr(g, '#7a4b25', 3);
    g.strokeStyle = '#b97a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(65, 14); g.lineTo(20, 98); g.moveTo(65, 14); g.lineTo(110, 98); g.stroke();
  });
  S.bigtree = () => spr('bigtree', 290, 330, 145, 312, (g) => {
    shadow(g, 145, 312, 100, 20);
    g.beginPath();
    g.moveTo(104, 314); g.quadraticCurveTo(122, 260, 118, 190); g.lineTo(172, 190); g.quadraticCurveTo(168, 260, 188, 314);
    g.quadraticCurveTo(170, 300, 160, 316); g.quadraticCurveTo(146, 304, 132, 316); g.quadraticCurveTo(120, 300, 104, 314);
    fsr(g, '#7a4b2a', 5);
    g.strokeStyle = '#5a361c'; g.lineWidth = 3;
    for (const x of [134, 148, 160]) { g.beginPath(); g.moveTo(x, 200); g.quadraticCurveTo(x - 4, 250, x + 2, 300); g.stroke(); }
    g.beginPath(); g.ellipse(146, 252, 9, 12, 0, 0, 7); fsr(g, '#3b2412', 2.5);
    const C = [[145, 120, 92], [72, 150, 62], [218, 150, 62], [96, 78, 58], [196, 74, 58], [145, 58, 56], [145, 186, 60]];
    blob(g, C, '#2f7a3f', 5);
    g.fillStyle = '#3f9150';
    for (const [x, y, r] of C) { g.beginPath(); g.arc(x - r * 0.15, y - r * 0.18, r * 0.7, 0, 7); g.fill(); }
    g.fillStyle = '#5aa95c';
    for (const [x, y, r] of C) { g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.32, 0, 7); g.fill(); }
  });
  S.stone = (v) => spr('stone' + v, 46, 70, 23, 62, (g) => {
    shadow(g, 23, 62, 16, 5);
    g.beginPath(); g.moveTo(8, 62); g.lineTo(10, 18); g.quadraticCurveTo(23, 2, 36, 18); g.lineTo(38, 62); g.closePath(); fsr(g, '#a39d92', 3.5);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(13, 20, 6, 36);
    g.strokeStyle = '#5b6e8a'; g.lineWidth = 3;
    g.beginPath();
    if (v === 0) { g.moveTo(17, 30); g.lineTo(29, 30); g.moveTo(23, 24); g.lineTo(23, 42); }
    else if (v === 1) { g.arc(23, 34, 7, 0, 7); }
    else { g.moveTo(16, 42); g.lineTo(23, 26); g.lineTo(30, 42); g.closePath(); }
    g.stroke();
  });
  S.pump = (pumping) => spr('pump' + (pumping ? 1 : 0), 64, 84, 32, 76, (g) => {
    shadow(g, 32, 76, 20, 5);
    g.beginPath(); g.roundRect(18, 30, 28, 46, 6); fsr(g, '#c9a24a', 3);
    g.fillStyle = '#e8c86a'; g.fillRect(22, 34, 6, 38);
    g.beginPath(); g.ellipse(32, 30, 15, 6, 0, 0, 7); fsr(g, '#a8843a', 2.5);
    const hy = pumping ? 18 : 6;
    g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 28); g.lineTo(32, hy); g.stroke();
    g.beginPath(); g.roundRect(14, hy - 4, 36, 8, 4); fsr(g, '#3b3f4a', 2.5);
    g.strokeStyle = '#2f3a48'; g.lineWidth = 5; g.beginPath(); g.moveTo(46, 60); g.quadraticCurveTo(62, 64, 58, 82); g.stroke();
  });
  S.sign = () => spr('sign', 60, 74, 30, 66, (g) => {
    shadow(g, 30, 66, 14, 4);
    g.beginPath(); g.rect(26, 26, 8, 40); fsr(g, '#7d5232', 3);
    poly(g, [6, 14, 46, 14, 56, 26, 46, 38, 6, 38]); fsr(g, '#c99a62', 3.5);
    g.strokeStyle = '#8a5d36'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(12, 22); g.lineTo(40, 22); g.moveTo(12, 30); g.lineTo(34, 30); g.stroke();
  });
  // mağara
  // sarkıt: yumuşak gölgeli kireç taşı konisi
  function cone(g, cx, base, w, h, lean) {
    const tipX = cx + lean;
    g.beginPath();
    g.moveTo(cx - w / 2, base);
    g.bezierCurveTo(cx - w * 0.42, base - h * 0.45, tipX - w * 0.14, base - h * 0.86, tipX, base - h);
    g.bezierCurveTo(tipX + w * 0.14, base - h * 0.86, cx + w * 0.42, base - h * 0.45, cx + w / 2, base);
    g.quadraticCurveTo(cx, base + w * 0.12, cx - w / 2, base);
    g.closePath();
    fsr(g, '#dcc09a', 3);
    g.save();
    g.clip();
    g.fillStyle = '#bf9b72';
    g.beginPath(); g.moveTo(cx + w * 0.12, base + 4); g.quadraticCurveTo(cx + w * 0.16, base - h * 0.5, tipX + 2, base - h); g.lineTo(cx + w, base - h); g.lineTo(cx + w, base + 4); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,248,232,0.55)';
    g.beginPath(); g.ellipse(cx - w * 0.18, base - h * 0.42, w * 0.07, h * 0.3, lean * 0.004, 0, 7); g.fill();
    g.strokeStyle = 'rgba(140,105,70,0.35)'; g.lineWidth = 2;
    for (const k of [0.16, 0.32]) { g.beginPath(); g.ellipse(cx, base - h * k, w * (0.5 - k * 0.6), 3, 0, 0.15, Math.PI - 0.15); g.stroke(); }
    g.restore();
    g.beginPath(); g.ellipse(cx, base, w * 0.62, w * 0.16, 0, 0, 7); g.fillStyle = 'rgba(191,155,114,0.45)'; g.fill();
  }
  S.stalag = (v) => spr('stalag' + v, 70, 100, 35, 90, (g) => {
    shadow(g, 35, 90, 24, 6, 0.3);
    const k = v % 3;
    if (k === 0) cone(g, 35, 90, 30, 66, 2);
    else if (k === 1) { cone(g, 44, 90, 22, 40, -2); cone(g, 28, 90, 26, 56, 3); }
    else { cone(g, 24, 90, 18, 30, 1); cone(g, 40, 90, 30, 74, -3); }
  });
  S.column = () => spr('column', 110, 140, 55, 128, (g) => {
    shadow(g, 55, 128, 44, 10, 0.32);
    cone(g, 80, 128, 26, 52, -3);
    cone(g, 34, 128, 28, 70, 4);
    cone(g, 58, 130, 40, 112, 0);
    g.beginPath(); g.ellipse(55, 128, 46, 9, 0, 0, 7); g.fillStyle = 'rgba(191,155,114,0.35)'; g.fill();
  });
  const CRY = [['#5ee6ff', '#bff6ff'], ['#ff7ad9', '#ffd0f1'], ['#ffd23d', '#fff1b3']];
  W.CRY = CRY;
  S.crystal = (v) => spr('crystal' + v, 70, 90, 35, 80, (g) => {
    const [c, l] = CRY[v % 3];
    shadow(g, 35, 80, 22, 6, 0.3);
    for (const [x, hh, a] of [[22, 44, -0.35], [48, 38, 0.4], [35, 62, 0]]) {
      g.save(); g.translate(x, 80); g.rotate(a);
      poly(g, [-8, 0, -9, -hh * 0.75, 0, -hh, 9, -hh * 0.75, 8, 0]); fsr(g, c, 3);
      g.fillStyle = l; poly(g, [-4, -4, -5, -hh * 0.72, 0, -hh * 0.92, 1, -6]); g.fill();
      g.restore();
    }
  });
  S.gmush = () => spr('gmush', 50, 48, 25, 42, (g) => {
    for (const [x, y, s] of [[18, 42, 1], [32, 40, 0.8], [26, 44, 0.6]]) {
      g.beginPath(); g.rect(x - 2 * s, y - 14 * s, 4 * s, 14 * s); fsr(g, '#d8f0ea', 2);
      g.beginPath(); g.ellipse(x, y - 14 * s, 10 * s, 6 * s, 0, Math.PI, 0); g.closePath(); fsr(g, '#3ee0c0', 2.5);
    }
  });
  S.gate = (open) => spr('gate' + (open ? 1 : 0), 160, 130, 80, 118, (g) => {
    for (const x of [6, 138]) { g.beginPath(); g.rect(x, 10, 16, 110); fsr(g, '#6b5d52', 4); }
    g.beginPath(); g.rect(0, 0, 160, 18); fsr(g, '#7d6c5e', 4);
    g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(80, 9, 5, 0, 7); g.fill();
    if (!open) {
      for (let x = 30; x < 136; x += 15) { g.beginPath(); g.rect(x, 16, 7, 100); fsr(g, '#4a4f5c', 2.5); }
      g.beginPath(); g.rect(22, 56, 116, 8); fsr(g, '#4a4f5c', 2.5);
    } else {
      for (let x = 30; x < 136; x += 15) { g.beginPath(); g.rect(x, 16, 7, 12); fsr(g, '#4a4f5c', 2.5); }
    }
  });
  S.pushrock = () => spr('pushrock', 60, 64, 30, 56, (g) => {
    shadow(g, 30, 56, 24, 6, 0.3);
    g.beginPath(); g.arc(30, 32, 24, 0, 7); fsr(g, '#8f7c6a', 3.5);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(22, 22, 9, 6, -0.5, 0, 7); g.fill();
    g.strokeStyle = 'rgba(40,30,20,0.5)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(30, 18); g.lineTo(36, 34); g.lineTo(28, 46); g.stroke();
  });
  // maden
  S.beam = () => spr('beam', 60, 120, 30, 110, (g) => {
    shadow(g, 30, 110, 20, 5, 0.3);
    for (const x of [8, 44]) { g.beginPath(); g.rect(x, 20, 9, 90); fsr(g, '#8a5d36', 3); }
    g.beginPath(); g.rect(2, 12, 56, 12); fsr(g, '#a8743f', 3);
    g.beginPath(); g.roundRect(24, 26, 12, 16, 3); fsr(g, '#ffe7a3', 2.5);
  });
  S.ladderUp = () => spr('ladderUp', 60, 110, 30, 100, (g) => {
    g.fillStyle = 'rgba(255,240,190,0.25)'; poly(g, [10, 100, 50, 100, 58, 0, 2, 0]); g.fill();
    for (const x of [14, 42]) { g.beginPath(); g.rect(x, 0, 6, 100); fsr(g, '#a8743f', 2.5); }
    g.strokeStyle = INK; g.lineWidth = 2.5; g.fillStyle = '#c08a52';
    for (let y = 12; y < 100; y += 16) { g.beginPath(); g.rect(18, y, 26, 5); g.fill(); g.stroke(); }
  });
  S.ladderDown = () => spr('ladderDown', 60, 50, 30, 40, (g) => {
    g.beginPath(); g.ellipse(30, 26, 26, 16, 0, 0, 7); fsr(g, '#120d0b', 3.5);
    for (const x of [18, 38]) { g.beginPath(); g.rect(x, 8, 5, 24); fsr(g, '#a8743f', 2); }
    g.fillStyle = '#c08a52'; for (const y of [14, 24]) g.fillRect(20, y, 20, 4);
  });
  S.elevator = () => spr('elevator', 70, 120, 35, 110, (g) => {
    shadow(g, 35, 110, 28, 6, 0.3);
    g.beginPath(); g.rect(6, 16, 58, 94); fsr(g, '#3b3f4a', 4);
    g.beginPath(); g.rect(14, 26, 42, 76); fsr(g, '#1d2028', 2.5);
    g.strokeStyle = '#c9a24a'; g.lineWidth = 3;
    for (let x = 18; x < 56; x += 9) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x, 100); g.stroke(); }
    g.beginPath(); g.rect(2, 4, 66, 16); fsr(g, '#c9a24a', 3);
    g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(35, 12, 4, 0, 7); g.fill();
  });
  // deniz
  S.coral = (v) => spr('coral' + v, 70, 76, 35, 68, (g) => {
    const c = ['#ff7aa2', '#ff9f43', '#a26bfa', '#ff6b6b'][v % 4];
    shadow(g, 35, 68, 22, 5, 0.25);
    g.strokeStyle = INK; g.lineWidth = 11;
    const br = [[35, 68, 35, 30], [35, 48, 16, 20], [35, 44, 56, 18], [35, 56, 22, 38], [35, 54, 50, 34]];
    g.beginPath(); for (const [x0, y0, x1, y1] of br) { g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (x1 - x0) * 0.2, (y0 + y1) / 2, x1, y1); } g.stroke();
    g.strokeStyle = c; g.lineWidth = 6; g.stroke();
    g.fillStyle = c;
    for (const [, , x1, y1] of br) { g.beginPath(); g.arc(x1, y1, 5, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
  });
  S.srock = () => spr('srock', 110, 84, 55, 76, (g) => {
    shadow(g, 55, 76, 46, 9, 0.25);
    poly(g, [8, 72, 10, 40, 30, 16, 62, 10, 92, 22, 104, 50, 98, 74, 50, 80]);
    fsr(g, '#3f6d7a', 4);
    g.save(); g.clip();
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(70, 78, 46, 20, 0, 0, 7); g.fill();
    g.fillStyle = '#5d9a74'; g.beginPath(); g.ellipse(50, 16, 30, 9, 0, 0, 7); g.fill();
    g.restore();
  });
  S.clam = (open) => spr('clam' + (open ? 1 : 0), 52, 44, 26, 36, (g) => {
    shadow(g, 26, 36, 18, 4, 0.25);
    g.beginPath(); g.ellipse(26, 30, 20, 9, 0, 0, Math.PI); g.closePath(); fsr(g, '#c9a3d6', 3);
    if (open) {
      g.beginPath(); g.ellipse(26, 28, 20, 12, 0, Math.PI, 0); g.closePath(); fsr(g, '#b88cc8', 3);
      g.save(); g.translate(26, 14); g.scale(1, 0.5); g.beginPath(); g.arc(0, 0, 18, Math.PI, 0); g.restore();
    } else {
      g.beginPath(); g.ellipse(26, 30, 20, 13, 0, Math.PI, 0); g.closePath(); fsr(g, '#b88cc8', 3);
      g.strokeStyle = 'rgba(80,40,90,0.45)'; g.lineWidth = 2;
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(26, 30); g.lineTo(26 + k * 8, 18 + Math.abs(k) * 2); g.stroke(); }
    }
  });
  S.urn = () => spr('urn', 44, 62, 22, 56, (g) => {
    shadow(g, 22, 56, 14, 4, 0.25);
    g.beginPath(); g.moveTo(14, 8); g.lineTo(30, 8); g.lineTo(28, 16); g.quadraticCurveTo(42, 28, 32, 50); g.lineTo(12, 50); g.quadraticCurveTo(2, 28, 16, 16); g.closePath();
    fsr(g, '#c77a45', 3);
    g.fillStyle = '#8f4f28'; g.fillRect(8, 30, 28, 4);
    g.beginPath(); g.rect(14, 50, 16, 6); fsr(g, '#a8643a', 2.5);
  });
  S.anchor = () => spr('anchor', 80, 90, 40, 82, (g) => {
    g.strokeStyle = INK; g.lineWidth = 10;
    g.beginPath(); g.moveTo(40, 12); g.lineTo(40, 76); g.moveTo(14, 54); g.quadraticCurveTo(18, 80, 40, 78); g.quadraticCurveTo(62, 80, 66, 54); g.moveTo(26, 24); g.lineTo(54, 24); g.stroke();
    g.strokeStyle = '#6b7684'; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.arc(40, 10, 7, 0, 7); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  });
  S.mast = () => spr('mast', 120, 220, 40, 210, (g) => {
    g.save(); g.translate(40, 210); g.rotate(0.22);
    g.beginPath(); g.rect(-8, -200, 16, 200); fsr(g, '#5a3d28', 4);
    g.beginPath(); g.rect(-50, -160, 100, 10); fsr(g, '#5a3d28', 3);
    g.beginPath(); g.moveTo(-44, -150); g.quadraticCurveTo(-20, -110, -40, -70); g.lineTo(30, -76); g.quadraticCurveTo(46, -110, 44, -150); g.closePath();
    g.fillStyle = 'rgba(220,210,180,0.55)'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.restore();
  });
  W.S = S;

  // nesne çizimi (y'ye göre sıralı geçişte)
  W.drawProp = function (g, p, x, y, t, a) {
    switch (p.k) {
      case 'oak': return W.blit(g, S.oak(p.v), x, y, a);
      case 'pine': return W.blit(g, S.pine(p.v % 2), x, y, a);
      case 'palm': {
        return W.blit(g, S.palm(), x, y, a);
      }
      case 'bush': return W.blit(g, S.bush(0), x, y);
      case 'berry': return W.blit(g, S.bush(p.ripe ? 1 : 0), x, y);
      case 'rock': return W.blit(g, S.rock(p.ore, p.v || 0, ''), x + (p.shake ? Math.sin(t * 60) * p.shake * 4 : 0), y);
      case 'crock': return W.blit(g, S.rock(p.ore, p.v || 0, 'cave'), x + (p.shake ? Math.sin(t * 60) * p.shake * 4 : 0), y);
      case 'mrock': return W.blit(g, S.rock(p.ore, p.v || 0, p.dark || ''), x + (p.shake ? Math.sin(t * 60) * p.shake * 4 : 0), y);
      case 'boulder': return W.blit(g, S.boulder(), x, y);
      case 'house': return W.blit(g, S.house(p.v), x, y);
      case 'stall': return W.blit(g, S.stall(), x, y);
      case 'board': return W.blit(g, S.board(), x, y);
      case 'mailbox': return W.blit(g, S.mailbox(p.flag), x, y);
      case 'well': return W.blit(g, S.well(), x, y);
      case 'lamp': return W.blit(g, S.lamp(), x, y);
      case 'lighthouse': return W.blit(g, S.lighthouse(), x, y);
      case 'barrel': return W.blit(g, S.barrel(), x, y);
      case 'crate': return W.blit(g, S.crate(), x, y);
      case 'tent': return W.blit(g, S.tent(), x, y);
      case 'bigtree': return W.blit(g, S.bigtree(), x, y, a);
      case 'stone': return W.blit(g, S.stone(p.v), x, y);
      case 'pump': return W.blit(g, S.pump(p.pumping && Math.sin(t * 14) > 0), x, y);
      case 'sign': return W.blit(g, S.sign(), x, y);
      case 'campfire': {
        W.blit(g, S.campfire(), x, y);
        flame(g, x, y - 14, 1, t);
        return;
      }
      case 'stalag': return W.blit(g, S.stalag(p.v), x, y);
      case 'column': return W.blit(g, S.column(), x, y);
      case 'crystal': return W.blit(g, S.crystal(p.v), x, y);
      case 'gmush': return W.blit(g, S.gmush(), x, y);
      case 'gate': {
        if (p.open >= 1) return W.blit(g, S.gate(true), x, y);
        if (p.open > 0) { g.save(); g.beginPath(); g.rect(x - 80, y - 118, 160, 118); g.clip(); W.blit(g, S.gate(false), x, y + p.open * 100); g.restore(); W.blit(g, S.gate(true), x, y); return; }
        return W.blit(g, S.gate(false), x, y);
      }
      case 'pushrock': return W.blit(g, S.pushrock(), x, y);
      case 'beam': return W.blit(g, S.beam(), x, y);
      case 'ladderUp': return W.blit(g, S.ladderUp(), x, y);
      case 'elevator': return W.blit(g, S.elevator(), x, y);
      case 'coral': return W.blit(g, S.coral(p.v), x, y);
      case 'srock': return W.blit(g, S.srock(), x, y);
      case 'clam': return W.blit(g, S.clam(p.open), x, y);
      case 'urn': return W.blit(g, S.urn(), x, y);
      case 'anchor': return W.blit(g, S.anchor(), x, y);
      case 'mast': return W.blit(g, S.mast(), x, y);
      case 'kelp': {
        const hh = [70, 96, 120][p.v];
        g.strokeStyle = INK;
        g.lineWidth = 9;
        for (let k = -1; k <= 1; k++) {
          const bx = x + k * 9, sw = Math.sin(t * 1.4 + p.tx * 0.7 + k) * 12;
          g.beginPath(); g.moveTo(bx, y); g.bezierCurveTo(bx + sw * 0.4, y - hh * 0.35, bx - sw * 0.5, y - hh * 0.7, bx + sw, y - hh + k * 10);
          g.stroke();
        }
        g.strokeStyle = '#3f9c68';
        g.lineWidth = 5;
        for (let k = -1; k <= 1; k++) {
          const bx = x + k * 9, sw = Math.sin(t * 1.4 + p.tx * 0.7 + k) * 12;
          g.beginPath(); g.moveTo(bx, y); g.bezierCurveTo(bx + sw * 0.4, y - hh * 0.35, bx - sw * 0.5, y - hh * 0.7, bx + sw, y - hh + k * 10);
          g.stroke();
        }
        return;
      }
      case 'chest': return FG.Art.draw(g, 'chest', x, y - 20, 44, { open: !!p.open });
      default:
    }
  };
  function flame(g, x, y, s, t) {
    const f = Math.sin(t * 13) * 2, f2 = Math.sin(t * 9 + 1) * 3;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.beginPath(); g.moveTo(-16, 8); g.quadraticCurveTo(-20, -14, -4 + f2 * 0.3, -34 - f); g.quadraticCurveTo(2, -18, 6, -24 + f); g.quadraticCurveTo(22, -8, 16, 8); g.closePath();
    g.fillStyle = '#ff7a2e'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(-8, 8); g.quadraticCurveTo(-10, -8, 0, -20 - f * 0.6); g.quadraticCurveTo(10, -6, 8, 8); g.closePath();
    g.fillStyle = '#ffd23d'; g.fill();
    g.restore();
  }
  W.flame = flame;
  // ışık lekesi (karanlık maskesinden silmek için)
  W.lightSprite = (function () {
    let c = null;
    return () => {
      if (c) return c;
      c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      const rg = g.createRadialGradient(128, 128, 10, 128, 128, 128);
      rg.addColorStop(0, 'rgba(0,0,0,1)');
      rg.addColorStop(0.45, 'rgba(0,0,0,0.85)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 256, 256);
      return c;
    };
  })();
  W.glowSprite = (function () {
    const cache = {};
    return (color) => {
      if (cache[color]) return cache[color];
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const rg = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      rg.addColorStop(0, U.rgba(color, 0.55));
      rg.addColorStop(1, U.rgba(color, 0));
      g.fillStyle = rg;
      g.fillRect(0, 0, 128, 128);
      cache[color] = c;
      return c;
    };
  })();
})();
