/* Mutfak Kaosu: aşçılar mutfakta pişirir, garsonlar salonda servis yapar, lokanta birlikte ayakta kalır */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, C = FG.Char;
  const W = 1920, H = 1080, TAU = Math.PI * 2, INK = '#1b1e2e';
  const TS = 72, OX = 24, OY = 132, MW = 26, MH = 13;
  const DIV = 12; // mutfak ile salon arasındaki duvar sütunu

  // # mutfak duvarı, h salon duvarı, . mutfak zemini, , salon zemini, C tezgah, c bar tezgahı
  // T domates, L marul, B ekmek, Y peynir, M köfte, P patates, F balık (kasalar)
  // K kesme tahtası, O ocak, R fritöz, U tencere, S lavabo, D tabaklık, Q çöp
  // X servis tezgahı, V bulaşık penceresi, + kapı, Z kıyafet dolabı, E giriş
  // G bardaklar, A ayran makinesi, N limonata makinesi
  const MAP = [
    '#TLBYMPF#OOR#hGANchhhhhhhh',
    '#...........X,,,,,,,,,,,,h',
    'U...........X,,,,,,,,,,,,h',
    'U...........X,,,,,,,,,,,,h',
    '#..CKCKC....#,,,,,,,,,,,,h',
    'S..CCCCC....#,,,,,,,,,,,,h',
    'S...........V,,,,,,,,,,,,h',
    'D...........#,,,,,,,,,,,,h',
    '#..CKCCC....#,,,,,,,,,,,,h',
    '#...........+,,,,,,,,,,,,h',
    '#...........+,,,,,,,,,,,,h',
    '#...........#,,,,,,,,,,,,h',
    '#CCCQCC###ZZ#hhhhhhhhhEEhh',
  ];
  const TABLES = [
    { x: 15, y: 3, seats: 2 }, { x: 19, y: 3, seats: 2 }, { x: 23, y: 3, seats: 2 },
    { x: 15, y: 7, seats: 2 }, { x: 19, y: 7, seats: 2 }, { x: 22, y: 7, seats: 4 },
  ];
  const QUEUE = [[23, 11], [21, 11], [19, 11], [17, 11]];
  const DECOR = [[24, 1], [13, 4]];
  const PAINT = { 19: 0, 22: 1 };
  const SPAWNS = [[4, 2], [8, 2], [4, 10], [8, 10]];
  const CRATE = { T: 'tomato', L: 'lettuce', B: 'bun', Y: 'cheese', M: 'meat', P: 'potato', F: 'fish' };
  const ST_TYPE = { C: 'counter', c: 'bar', K: 'board', O: 'stove', R: 'fryer', U: 'pot', S: 'sink', D: 'rack', Q: 'trash', X: 'pass', V: 'return', Z: 'wardrobe', G: 'glass', A: 'ayran', N: 'lemon' };
  const CHEF_ONLY = new Set(['crate', 'board', 'stove', 'fryer', 'pot', 'sink', 'rack']);
  const WAITER_ONLY = new Set(['glass', 'ayran', 'lemon', 'bar']);

  // ---------- malzemeler ve tarifler ----------
  const ING = {
    tomato: { n: 'Domates', chop: true },
    lettuce: { n: 'Marul', chop: true },
    bun: { n: 'Ekmek' },
    cheese: { n: 'Peynir' },
    meat: { n: 'Köfte', cook: true },
    potato: { n: 'Patates', chop: true, fry: true },
    fish: { n: 'Balık', cook: true },
    soup: { n: 'Çorba' },
  };
  const RECIPES = [
    { id: 'salad', n: 'Salata', parts: ['lettuce', 'tomato'], price: 45, day: 1 },
    { id: 'burger', n: 'Hamburger', parts: ['bun', 'meat'], price: 60, day: 1 },
    { id: 'fries', n: 'Patates Kızartması', parts: ['potato'], price: 35, day: 2 },
    { id: 'cburger', n: 'Peynirli Burger', parts: ['bun', 'meat', 'cheese'], price: 75, day: 3 },
    { id: 'soup', n: 'Domates Çorbası', parts: ['soup'], price: 40, day: 3 },
    { id: 'fish', n: 'Izgara Balık', parts: ['fish', 'lettuce'], price: 95, day: 4 },
    { id: 'full', n: 'Tam Burger', parts: ['bun', 'meat', 'lettuce', 'tomato'], price: 90, day: 5 },
  ];
  const DRINKS = { ayran: { n: 'Ayran', price: 15, day: 1 }, lemon: { n: 'Limonata', price: 20, day: 2 } };
  const RID = {};
  RECIPES.forEach((r) => (RID[r.id] = r));
  const CHOP_T = 1.6, COOK_T = 6, BURN_T = 14, FRY_T = 5, FRY_BURN = 12.5, SOUP_T = 9, WASH_T = 1.25, POUR_T = 1.3;

  const UPGRADES = [
    { id: 'knife', n: 'Keskin Bıçak', d: 'Doğrama %40 hızlanır.', icon: 'knife' },
    { id: 'shoes', n: 'Rahat Ayakkabı', d: 'Herkes %15 daha hızlı yürür.', icon: 'boot' },
    { id: 'plates', n: 'Yeni Tabak Takımı', d: 'Rafa 3 temiz tabak eklenir.', icon: 'plate' },
    { id: 'stove', n: 'Güçlü Ocak', d: 'Pişirme ve kızartma %30 hızlanır.', icon: 'flame' },
    { id: 'music', n: 'Fon Müziği', d: 'Müşteriler %20 daha sabırlı bekler.', icon: 'note' },
    { id: 'tips', n: 'Bahşiş Kavanozu', d: 'Bahşişler %35 artar.', icon: 'coin' },
    { id: 'soap', n: 'Bulaşık Deterjanı', d: 'Yıkama iki kat hızlanır.', icon: 'drop' },
    { id: 'decor', n: 'Saksı Çiçekleri', d: 'Yarım yıldız kazanılır, sabır %10 artar.', icon: 'flower' },
    { id: 'menu', n: 'Resimli Menü', d: 'Müşteriler daha çabuk sipariş verir.', icon: 'book' },
  ];

  const isReady = (it) => {
    if (!it || it.type !== 'ing') return false;
    const d = ING[it.kind];
    if (d.fry) return it.state === 'cooked';
    if (d.chop) return it.state === 'chopped';
    if (d.cook) return it.state === 'cooked';
    return it.state !== 'burnt';
  };
  const newIng = (kind, by) => ({ type: 'ing', kind, state: kind === 'soup' ? 'cooked' : 'raw', prog: 0, cook: 0, by: new Set(by != null ? [by] : []) });
  const newPlate = () => ({ type: 'plate', items: [], by: new Set() });
  function matchRecipe(pl, menu) {
    if (!pl || pl.type !== 'plate' || !pl.items.length) return null;
    const ks = pl.items.map((i) => i.kind);
    return (menu || RECIPES).find((r) => r.parts.length === ks.length && r.parts.every((k) => ks.includes(k))) || null;
  }
  function canAdd(pl, it, menu) {
    if (!isReady(it)) return false;
    const ks = pl.items.map((i) => i.kind);
    if (ks.includes(it.kind)) return false;
    const nk = ks.concat([it.kind]);
    return (menu || RECIPES).some((r) => nk.every((k) => r.parts.includes(k)));
  }
  const tc = (t) => OX + (t + 0.5) * TS;
  const tr = (t) => OY + (t + 0.5) * TS;
  const tileOf = (v, o) => Math.floor((v - o) / TS);

  // =========================================================
  // Yiyecek çizimleri
  // =========================================================
  function E(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function fl(g, c) { g.fillStyle = c; g.fill(); }
  function st(g, lw, c) { g.lineWidth = lw; g.strokeStyle = c || INK; g.stroke(); }
  const LW = (s) => Math.max(1, s * 0.055);

  function tomato(g, x, y, s, state) {
    const lw = LW(s);
    if (state === 'chopped') {
      const r = s * 0.21;
      for (const [dx, dy] of [[-0.24, 0.1], [0.24, 0.12], [0, -0.14]]) {
        const cx = x + dx * s, cy = y + dy * s;
        E(g, cx, cy, r, r * 0.9); fl(g, '#d8352c'); st(g, lw);
        E(g, cx, cy, r * 0.74, r * 0.66); fl(g, '#ff7a64');
        for (let k = 0; k < 3; k++) {
          const a = (k * TAU) / 3 + 0.5;
          E(g, cx + Math.cos(a) * r * 0.38, cy + Math.sin(a) * r * 0.34, r * 0.19, r * 0.12, a); fl(g, '#ffdca8');
        }
      }
      return;
    }
    const r = s * 0.4;
    E(g, x, y + r * 0.08, r, r * 0.88); fl(g, '#e8443a'); st(g, lw);
    E(g, x + r * 0.2, y + r * 0.42, r * 0.62, r * 0.32); fl(g, 'rgba(140,20,20,0.22)');
    E(g, x - r * 0.42, y - r * 0.25, r * 0.22, r * 0.13, -0.6); fl(g, 'rgba(255,255,255,0.7)');
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.15 : r * 0.46;
      g.lineTo(x + Math.cos(a) * rr, y - r * 0.68 + Math.sin(a) * rr * 0.55);
    }
    g.closePath(); fl(g, '#3fa34d'); st(g, lw * 0.8);
    g.beginPath(); g.moveTo(x, y - r * 0.76); g.lineTo(x + r * 0.12, y - r * 1.05); st(g, lw * 1.4, '#2d7a38');
  }
  function leaf(g, cx, cy, r, rot, c, lw) {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * TAU, rr = r * (0.8 + 0.2 * Math.sin(i * 2.6));
      g.lineTo(Math.cos(a) * rr * 1.25, Math.sin(a) * rr * 0.78);
    }
    g.closePath(); fl(g, c); st(g, lw);
    g.beginPath(); g.moveTo(-r * 0.95, 0); g.lineTo(r * 0.95, 0); st(g, lw * 0.8, '#eaf8d4');
    g.restore();
  }
  function lettuce(g, x, y, s, state) {
    const lw = LW(s);
    if (state === 'chopped') {
      const r = s * 0.17;
      leaf(g, x - s * 0.18, y + s * 0.08, r, 0.4, '#4fae4a', lw);
      leaf(g, x + s * 0.17, y + s * 0.1, r, -0.5, '#6cc35a', lw);
      leaf(g, x - s * 0.02, y - s * 0.12, r, 0.1, '#8fd66a', lw);
      leaf(g, x + s * 0.12, y - s * 0.03, r * 0.85, 1.2, '#4fae4a', lw);
      return;
    }
    const r = s * 0.42;
    for (const [dx, dy, k] of [[-0.48, 0.12, 0.55], [0.48, 0.12, 0.55], [0, 0.3, 0.58], [-0.3, -0.26, 0.5], [0.3, -0.26, 0.5]]) {
      E(g, x + dx * r, y + dy * r, k * r, k * r * 0.86); fl(g, '#4aa64a'); st(g, lw);
    }
    E(g, x, y, r * 0.58, r * 0.5); fl(g, '#9bd86a'); st(g, lw * 0.8);
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -0.3 + (i * TAU) / 5;
      g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.7);
    }
    st(g, lw * 0.7, '#dff3c4');
  }
  function bun(g, x, y, s) {
    const lw = LW(s), w = s * 0.44;
    FX.rr(g, x - w, y + s * 0.02, w * 2, s * 0.2, s * 0.08); fl(g, '#dc9b52'); st(g, lw);
    g.beginPath();
    g.moveTo(x - w, y + s * 0.04);
    g.bezierCurveTo(x - w, y - s * 0.42, x + w, y - s * 0.42, x + w, y + s * 0.04);
    g.closePath(); fl(g, '#eeab5c'); st(g, lw);
    E(g, x - w * 0.4, y - s * 0.2, w * 0.28, s * 0.06, -0.3); fl(g, 'rgba(255,255,255,0.35)');
    g.fillStyle = '#fff3d6';
    for (const [dx, dy] of [[-0.45, -0.05], [-0.1, -0.2], [0.25, -0.1], [0.5, -0.02], [0.05, 0.0]]) {
      E(g, x + dx * w, y + dy * s, s * 0.035, s * 0.02, dx); g.fill();
    }
  }
  function meat(g, x, y, s, state) {
    const lw = LW(s);
    const col = state === 'burnt' ? '#2b2422' : state === 'cooked' ? '#8c4a2a' : '#ef8a84';
    E(g, x, y, s * 0.38, s * 0.27); fl(g, col); st(g, lw);
    if (state === 'raw') {
      g.fillStyle = '#ffd3cd';
      for (let i = 0; i < 7; i++) { E(g, x + Math.cos(i * 2.3) * s * 0.22, y + Math.sin(i * 1.7) * s * 0.14, s * 0.03, s * 0.022); g.fill(); }
    } else if (state === 'cooked') {
      g.beginPath();
      for (let i = -1; i <= 1; i++) { g.moveTo(x - s * 0.22, y + i * s * 0.09 - s * 0.04); g.lineTo(x + s * 0.22, y + i * s * 0.09 + s * 0.04); }
      st(g, lw * 1.1, '#552815');
      E(g, x - s * 0.12, y - s * 0.12, s * 0.12, s * 0.05, -0.2); fl(g, 'rgba(255,255,255,0.2)');
    } else {
      g.beginPath(); g.moveTo(x - s * 0.15, y - s * 0.05); g.lineTo(x, y + s * 0.04); g.lineTo(x + s * 0.18, y - s * 0.06); st(g, lw, '#5d5550');
    }
  }
  function cheese(g, x, y, s) {
    const lw = LW(s);
    g.beginPath();
    g.moveTo(x - s * 0.36, y + s * 0.2); g.lineTo(x + s * 0.36, y + s * 0.2); g.lineTo(x + s * 0.36, y - s * 0.04); g.lineTo(x - s * 0.3, y - s * 0.24);
    g.closePath(); fl(g, '#ffcf3d'); st(g, lw);
    g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.24); g.lineTo(x + s * 0.36, y - s * 0.04); g.lineTo(x + s * 0.26, y - s * 0.12); g.lineTo(x - s * 0.32, y - s * 0.3); g.closePath(); fl(g, '#ffe27a'); st(g, lw * 0.8);
    g.fillStyle = '#e6a91f';
    for (const [dx, dy, r] of [[-0.12, 0.06, 0.06], [0.16, 0.08, 0.05], [0.02, -0.06, 0.04]]) { E(g, x + dx * s, y + dy * s, r * s, r * s * 0.8); g.fill(); }
  }
  function potato(g, x, y, s, state) {
    const lw = LW(s);
    if (state === 'raw') {
      E(g, x, y, s * 0.38, s * 0.27, -0.2); fl(g, '#c8975a'); st(g, lw);
      g.fillStyle = '#8c6235';
      for (const [dx, dy] of [[-0.15, -0.05], [0.12, 0.08], [0.2, -0.1], [-0.05, 0.12]]) { E(g, x + dx * s, y + dy * s, s * 0.03, s * 0.02); g.fill(); }
      E(g, x - s * 0.15, y - s * 0.12, s * 0.1, s * 0.04, -0.4); fl(g, 'rgba(255,255,255,0.25)');
      return;
    }
    const col = state === 'burnt' ? '#4a3626' : state === 'cooked' ? '#f2b33d' : '#f6e3a6';
    const dark = state === 'burnt' ? '#2a1d14' : state === 'cooked' ? '#c9821f' : '#d9c07c';
    for (const [dx, dy, rot] of [[-0.22, 0.06, 0.4], [-0.08, -0.06, -0.3], [0.08, 0.08, 0.2], [0.2, -0.04, -0.5], [0, 0.14, 0.9], [-0.15, -0.14, 1.3]]) {
      g.save(); g.translate(x + dx * s, y + dy * s); g.rotate(rot);
      FX.rr(g, -s * 0.2, -s * 0.045, s * 0.4, s * 0.09, s * 0.03); fl(g, col); st(g, lw * 0.8);
      g.fillStyle = dark; g.fillRect(-s * 0.2 + lw, s * 0.012, s * 0.4 - lw * 2, s * 0.02);
      g.restore();
    }
  }
  function fish(g, x, y, s, state) {
    const lw = LW(s);
    const col = state === 'burnt' ? '#3a302a' : state === 'cooked' ? '#d58b3e' : '#7fa6c9';
    const belly = state === 'cooked' ? '#f0c27a' : state === 'burnt' ? '#4f4238' : '#cfe0ee';
    g.beginPath(); g.moveTo(x + s * 0.24, y); g.lineTo(x + s * 0.46, y - s * 0.17); g.lineTo(x + s * 0.44, y + s * 0.17); g.closePath(); fl(g, col); st(g, lw);
    E(g, x - s * 0.04, y, s * 0.32, s * 0.19); fl(g, col); st(g, lw);
    E(g, x - s * 0.06, y + s * 0.07, s * 0.22, s * 0.07); fl(g, belly);
    E(g, x - s * 0.22, y - s * 0.04, s * 0.04, s * 0.04); fl(g, INK);
    if (state === 'cooked') {
      g.beginPath();
      for (let i = 0; i < 3; i++) { g.moveTo(x - s * 0.1 + i * s * 0.1, y - s * 0.15); g.lineTo(x - s * 0.16 + i * s * 0.1, y + s * 0.12); }
      st(g, lw, '#8a4d1c');
    } else if (state === 'raw') {
      g.beginPath(); g.moveTo(x + s * 0.06, y - s * 0.16); g.quadraticCurveTo(x, y - s * 0.02, x + s * 0.06, y + s * 0.14); st(g, lw * 0.8, '#5d84a8');
    }
  }
  function bowl(g, x, y, s, full) {
    const lw = LW(s);
    g.beginPath();
    g.moveTo(x - s * 0.42, y - s * 0.06);
    g.quadraticCurveTo(x - s * 0.4, y + s * 0.34, x, y + s * 0.34);
    g.quadraticCurveTo(x + s * 0.4, y + s * 0.34, x + s * 0.42, y - s * 0.06);
    g.closePath(); fl(g, '#f6f1e7'); st(g, lw);
    E(g, x, y - s * 0.06, s * 0.42, s * 0.13); fl(g, '#f6f1e7'); st(g, lw);
    if (full) {
      E(g, x, y - s * 0.05, s * 0.35, s * 0.09); fl(g, '#e0552f');
      g.beginPath(); g.ellipse(x - s * 0.04, y - s * 0.06, s * 0.13, s * 0.035, 0.2, 0, TAU * 0.8); st(g, lw * 0.9, '#fff1dc');
      g.fillStyle = '#3fa34d';
      for (const [dx, dy] of [[0.12, -0.05], [0.18, -0.03], [0.14, -0.09]]) { E(g, x + dx * s, y + dy * s, s * 0.025, s * 0.016); g.fill(); }
    }
  }
  function drawIng(g, it, x, y, s) {
    switch (it.kind) {
      case 'tomato': return tomato(g, x, y, s, it.state);
      case 'lettuce': return lettuce(g, x, y, s, it.state);
      case 'bun': return bun(g, x, y, s);
      case 'cheese': return cheese(g, x, y, s);
      case 'meat': return meat(g, x, y, s, it.state);
      case 'potato': return potato(g, x, y, s, it.state);
      case 'fish': return fish(g, x, y, s, it.state);
      case 'soup': return bowl(g, x, y + s * 0.05, s * 0.9, true);
    }
  }
  function plateBase(g, x, y, s) {
    const lw = LW(s);
    E(g, x + s * 0.03, y + s * 0.05, s * 0.5, s * 0.34); fl(g, 'rgba(20,20,30,0.18)');
    E(g, x, y, s * 0.5, s * 0.34); fl(g, '#fbf8f2'); st(g, lw);
    E(g, x, y, s * 0.36, s * 0.23); fl(g, '#ece6d9');
  }
  function burgerStack(g, x, y, s, ks) {
    const lw = LW(s), w = s * 0.4;
    let yy = y + s * 0.12;
    FX.rr(g, x - w, yy - s * 0.1, w * 2, s * 0.12, s * 0.05); fl(g, '#dc9b52'); st(g, lw);
    yy -= s * 0.1;
    if (ks.includes('meat')) { FX.rr(g, x - w * 1.04, yy - s * 0.11, w * 2.08, s * 0.12, s * 0.05); fl(g, '#7c4026'); st(g, lw); yy -= s * 0.1; }
    if (ks.includes('cheese')) {
      g.beginPath();
      g.moveTo(x - w, yy); g.lineTo(x + w, yy); g.lineTo(x + w * 0.9, yy + s * 0.04); g.lineTo(x + w * 0.5, yy + s * 0.12); g.lineTo(x + w * 0.3, yy + s * 0.04);
      g.lineTo(x - w * 0.3, yy + s * 0.04); g.lineTo(x - w * 0.6, yy + s * 0.1); g.lineTo(x - w * 0.95, yy + s * 0.03); g.closePath();
      fl(g, '#ffcf3d'); st(g, lw * 0.8);
      yy -= s * 0.03;
    }
    if (ks.includes('lettuce')) {
      g.beginPath();
      g.moveTo(x - w * 1.08, yy);
      for (let i = 0; i <= 8; i++) g.lineTo(x - w * 1.08 + (i / 8) * w * 2.16, yy + (i % 2 ? s * 0.05 : -s * 0.02));
      g.lineTo(x + w, yy - s * 0.05); g.lineTo(x - w, yy - s * 0.05); g.closePath();
      fl(g, '#62c35a'); st(g, lw * 0.8);
      yy -= s * 0.05;
    }
    if (ks.includes('tomato')) { FX.rr(g, x - w * 0.92, yy - s * 0.06, w * 1.84, s * 0.07, s * 0.03); fl(g, '#e8443a'); st(g, lw * 0.8); yy -= s * 0.05; }
    g.beginPath();
    g.moveTo(x - w, yy);
    g.bezierCurveTo(x - w, yy - s * 0.34, x + w, yy - s * 0.34, x + w, yy);
    g.closePath(); fl(g, '#eeab5c'); st(g, lw);
    g.fillStyle = '#fff3d6';
    for (const [dx, dy] of [[-0.5, -0.1], [-0.15, -0.19], [0.2, -0.16], [0.5, -0.08]]) { E(g, x + dx * w, yy + dy * s, s * 0.03, s * 0.018, dx); g.fill(); }
  }
  function friesCone(g, x, y, s, burnt) {
    const lw = LW(s);
    const col = burnt ? '#4a3626' : '#f2b33d';
    for (let i = -3; i <= 3; i++) {
      g.save(); g.translate(x + i * s * 0.05, y - s * 0.12); g.rotate(i * 0.12);
      FX.rr(g, -s * 0.035, -s * 0.2 - Math.abs(i % 2) * s * 0.04, s * 0.07, s * 0.3, s * 0.02); fl(g, col); st(g, lw * 0.7);
      g.restore();
    }
    const cone = () => { g.beginPath(); g.moveTo(x - s * 0.24, y - s * 0.1); g.lineTo(x + s * 0.24, y - s * 0.1); g.lineTo(x + s * 0.15, y + s * 0.24); g.lineTo(x - s * 0.15, y + s * 0.24); g.closePath(); };
    cone(); fl(g, '#e8443a');
    g.save(); cone(); g.clip();
    g.fillStyle = '#fbf8f2';
    for (let i = -2; i <= 2; i += 2) g.fillRect(x + i * s * 0.06 - s * 0.025, y - s * 0.12, s * 0.05, s * 0.4);
    g.restore();
    cone(); st(g, lw);
  }
  function plateContents(g, ks, items, x, y, s) {
    if (ks.includes('bun')) return burgerStack(g, x, y - s * 0.02, s * 0.85, ks);
    if (ks.includes('soup')) return bowl(g, x, y - s * 0.02, s * 0.75, true);
    if (ks.length === 1 && ks[0] === 'potato' && items[0].state !== 'raw' && items[0].state !== 'chopped') return friesCone(g, x, y - s * 0.02, s * 0.8, items[0].state === 'burnt');
    if (ks.includes('fish')) {
      if (ks.includes('lettuce')) lettuce(g, x - s * 0.08, y + s * 0.02, s * 0.62, 'chopped');
      return fish(g, x + s * 0.04, y - s * 0.02, s * 0.62, items.find((i) => i.kind === 'fish').state);
    }
    if (ks.includes('lettuce') && ks.includes('tomato')) {
      lettuce(g, x, y + s * 0.02, s * 0.74, 'chopped');
      tomato(g, x + s * 0.04, y - s * 0.04, s * 0.48, 'chopped');
      return;
    }
    const n = items.length;
    items.forEach((it, i) => {
      const a = n === 1 ? 0 : (i / n) * TAU - Math.PI / 2;
      const r = n === 1 ? 0 : s * 0.14;
      drawIng(g, it, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, s * 0.58);
    });
  }
  function drawPlate(g, pl, x, y, s, menu) {
    plateBase(g, x, y, s);
    if (pl.items.length) plateContents(g, pl.items.map((i) => i.kind), pl.items, x, y, s);
    if (matchRecipe(pl, menu)) FG.Art.star(g, x + s * 0.42, y - s * 0.3, s * 0.26);
  }
  function glass(g, x, y, s, kind, fill) {
    const lw = LW(s);
    const tw = s * 0.2, bw = s * 0.15, h = s * 0.6, top = y - h * 0.55, bot = y + h * 0.45;
    const lvl = U.clamp(fill == null ? (kind ? 1 : 0) : fill, 0, 1);
    if (lvl > 0) {
      const ly = bot - (bot - top - s * 0.06) * lvl;
      const lwid = bw + (tw - bw) * ((bot - ly) / (bot - top));
      g.beginPath(); g.moveTo(x - lwid, ly); g.lineTo(x + lwid, ly); g.lineTo(x + bw, bot); g.lineTo(x - bw, bot); g.closePath();
      fl(g, kind === 'lemon' ? '#ffe066' : '#fbfaf2');
      if (kind === 'ayran') { g.beginPath(); g.moveTo(x - lwid, ly); g.lineTo(x + lwid, ly); st(g, lw * 0.7, 'rgba(120,140,170,0.6)'); }
      if (kind === 'lemon' && lvl > 0.5) {
        g.fillStyle = 'rgba(255,255,255,0.75)';
        FX.rr(g, x - s * 0.08, ly + s * 0.08, s * 0.08, s * 0.07, s * 0.015); g.fill();
        FX.rr(g, x + s * 0.01, ly + s * 0.16, s * 0.07, s * 0.06, s * 0.015); g.fill();
      }
    }
    g.beginPath(); g.moveTo(x - tw, top); g.lineTo(x + tw, top); g.lineTo(x + bw, bot); g.lineTo(x - bw, bot); g.closePath();
    fl(g, 'rgba(150,200,240,0.32)'); st(g, lw);
    g.beginPath(); g.moveTo(x - tw * 0.6, top + s * 0.06); g.lineTo(x - bw * 0.65, bot - s * 0.06); st(g, lw * 0.8, 'rgba(255,255,255,0.8)');
    if (kind === 'ayran' && lvl >= 1) {
      for (const [dx, r] of [[-0.12, 0.085], [0.02, 0.1], [0.14, 0.08]]) { E(g, x + dx * s, top - s * 0.02, r * s, r * s * 0.85); fl(g, '#ffffff'); st(g, lw * 0.8); }
      E(g, x, top + s * 0.01, tw * 0.95, s * 0.05); fl(g, '#ffffff');
    }
    if (kind === 'lemon' && lvl >= 1) {
      E(g, x + tw * 0.9, top + s * 0.02, s * 0.11, s * 0.11); fl(g, '#ffd23f'); st(g, lw * 0.8);
      E(g, x + tw * 0.9, top + s * 0.02, s * 0.07, s * 0.07); fl(g, '#fff1a8');
    }
  }
  function dirtyStack(g, x, y, s, n) {
    const lw = LW(s), k = Math.min(n, 6);
    for (let i = 0; i < k; i++) {
      const yy = y + s * 0.1 - i * s * 0.08;
      E(g, x, yy, s * 0.44, s * 0.28); fl(g, '#efe9dd'); st(g, lw);
      if (i === k - 1) {
        g.fillStyle = 'rgba(120,80,40,0.45)';
        E(g, x - s * 0.1, yy, s * 0.12, s * 0.06, 0.3); g.fill();
        E(g, x + s * 0.13, yy + s * 0.04, s * 0.07, s * 0.04, -0.2); g.fill();
      }
    }
  }
  function drawItem(g, it, x, y, s, menu) {
    if (!it) return;
    if (it.type === 'plate') drawPlate(g, it, x, y, s, menu);
    else if (it.type === 'glass') glass(g, x, y, s, it.kind, it.fill);
    else if (it.type === 'dirty') dirtyStack(g, x, y, s, it.n);
    else drawIng(g, it, x, y, s);
  }
  const ICON_ITEMS = {};
  function dishIcon(g, id, x, y, s) {
    if (DRINKS[id]) return glass(g, x, y, s * 1.1, id, 1);
    const r = RID[id];
    if (!r) return;
    const items = ICON_ITEMS[id] || (ICON_ITEMS[id] = r.parts.map((k) => ({ kind: k, state: k === 'potato' || ING[k].cook || k === 'soup' ? 'cooked' : ING[k].chop ? 'chopped' : 'raw' })));
    plateContents(g, r.parts, items, x, y, s);
  }

  // =========================================================
  // Sprite önbelleği, zemin
  // =========================================================
  const sprites = new Map();
  function sprite(key, w, h, fn) {
    let c = sprites.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'));
    sprites.set(key, c);
    return c;
  }
  function block(g, x, y, w, h, bh, top, front, lw) {
    g.lineJoin = 'round';
    g.fillStyle = front; g.fillRect(x, y + h - bh, w, bh);
    g.fillStyle = top; g.fillRect(x, y - bh, w, h);
    g.strokeStyle = INK; g.lineWidth = lw || 3;
    g.strokeRect(x, y - bh, w, h + bh);
    g.beginPath(); g.moveTo(x, y + h - bh); g.lineTo(x + w, y + h - bh); g.stroke();
  }
  const BH = { counter: 22, bar: 22, crate: 22, board: 22, stove: 22, fryer: 22, pot: 22, sink: 22, rack: 22, trash: 20, pass: 22, return: 22, wardrobe: 64, glass: 22, ayran: 22, lemon: 22, wall: 44, table: 14 };

  function stationSprite(type, kind) {
    const bh = BH[type] || 22;
    return sprite('st_' + type + '_' + (kind || ''), TS + 6, TS + bh + 6, (g) => {
      const x = 3, y = bh + 3, w = TS, h = TS;
      const cx = x + w / 2, cy = y - bh + h / 2;
      if (type === 'crate') {
        block(g, x, y, w, h, bh, '#c48a52', '#9a6538');
        g.strokeStyle = 'rgba(60,35,15,0.5)'; g.lineWidth = 2;
        for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + 4, y - bh + (h * i) / 3); g.lineTo(x + w - 4, y - bh + (h * i) / 3); g.stroke(); }
        FX.rr(g, x + 9, y - bh + 9, w - 18, h - 18, 10); fl(g, '#e9d3a8'); st(g, 2.5);
        drawIng(g, { kind, state: 'raw' }, cx, cy + 2, 40);
        return;
      }
      if (type === 'wardrobe') {
        block(g, x, y, w, h, bh, '#55739a', '#6e8db5');
        g.strokeStyle = INK; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(cx, y - bh + h); g.lineTo(cx, y + h); g.stroke();
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.moveTo(x + 8, y - bh + h + 10 + i * 6); g.lineTo(cx - 6, y - bh + h + 10 + i * 6);
          g.moveTo(cx + 6, y - bh + h + 10 + i * 6); g.lineTo(x + w - 8, y - bh + h + 10 + i * 6);
          g.stroke();
        }
        E(g, cx - 5, y + h - 22, 2.5, 4); fl(g, '#ffc83d'); E(g, cx + 5, y + h - 22, 2.5, 4); fl(g, '#ffc83d');
        E(g, cx - 14, cy - 2, 11, 9); fl(g, '#ffffff'); st(g, 2);
        FX.rr(g, cx - 22, cy + 3, 16, 6, 2); fl(g, '#ffffff'); st(g, 2);
        g.beginPath(); g.moveTo(cx + 14, cy); g.lineTo(cx + 6, cy - 6); g.lineTo(cx + 6, cy + 6); g.closePath(); fl(g, '#e0443a'); st(g, 2);
        g.beginPath(); g.moveTo(cx + 14, cy); g.lineTo(cx + 22, cy - 6); g.lineTo(cx + 22, cy + 6); g.closePath(); fl(g, '#e0443a'); st(g, 2);
        return;
      }
      if (type === 'trash') {
        block(g, x + 6, y, w - 12, h, bh, '#5d6e4c', '#4a593b');
        E(g, cx, cy, w * 0.32, h * 0.3); fl(g, '#2c3326'); st(g, 2.5);
        return;
      }
      if (type === 'bar') { block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33'); return; }
      const steel = ['counter', 'board', 'pass', 'return', 'sink', 'rack'].includes(type);
      if (type === 'stove' || type === 'fryer' || type === 'pot') block(g, x, y, w, h, bh, '#3d4256', '#2b2f3f');
      else if (type === 'glass' || type === 'ayran' || type === 'lemon') block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33');
      else block(g, x, y, w, h, bh, '#cdd3dc', '#959db0');
      if (steel) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y - bh + 4); g.lineTo(x + w - 4, y - bh + 4); g.stroke(); }
      if (type === 'board') {
        FX.rr(g, x + 10, y - bh + 12, w - 20, h - 24, 8); fl(g, '#d9a066'); st(g, 2.5);
        g.strokeStyle = 'rgba(120,70,30,0.35)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x + 18, y - bh + 22); g.lineTo(x + w - 18, y - bh + 22); g.moveTo(x + 18, y - bh + h - 22); g.lineTo(x + w - 18, y - bh + h - 22); g.stroke();
        FX.rr(g, x + w - 18, y - bh + 8, 8, 26, 3); fl(g, '#e9edf3'); st(g, 2);
        FX.rr(g, x + w - 18, y - bh + 30, 8, 12, 3); fl(g, '#3a2a1e'); st(g, 2);
      } else if (type === 'stove') {
        E(g, cx, cy, 26, 22); fl(g, '#23263a'); st(g, 2.5);
        E(g, cx, cy, 18, 15); st(g, 2, '#ff7b39');
        E(g, cx, cy - 2, 25, 20); fl(g, '#4b5064'); st(g, 3);
        E(g, cx, cy - 2, 19, 14); fl(g, '#353949');
        FX.rr(g, cx + 22, cy - 6, 18, 7, 3); fl(g, '#2a2d3a'); st(g, 2);
      } else if (type === 'fryer') {
        FX.rr(g, x + 9, y - bh + 9, w - 18, h - 18, 6); fl(g, '#9aa3b8'); st(g, 2.5);
        FX.rr(g, x + 14, y - bh + 14, w - 28, h - 28, 4); fl(g, '#e3b34a');
        g.strokeStyle = 'rgba(120,80,20,0.4)'; g.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 18, y - bh + 20 + i * 8); g.lineTo(x + w - 18, y - bh + 20 + i * 8); g.stroke(); }
      } else if (type === 'pot') {
        E(g, cx, cy, 26, 22); fl(g, '#23263a'); st(g, 2.5);
      } else if (type === 'sink') {
        FX.rr(g, x + 8, y - bh + 10, w - 16, h - 18, 10); fl(g, '#8a93a8'); st(g, 2.5);
        FX.rr(g, x + 12, y - bh + 14, w - 24, h - 26, 8); fl(g, '#8cc4e0');
        FX.rr(g, cx - 4, y - bh + 2, 8, 14, 3); fl(g, '#c9ced8'); st(g, 2);
      } else if (type === 'rack') {
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x + 12 + i * 12, y - bh + 10); g.lineTo(x + 12 + i * 12, y - bh + h - 10); st(g, 2, '#8a93a8'); }
      } else if (type === 'pass') {
        g.fillStyle = 'rgba(255,170,60,0.22)';
        g.fillRect(x + 2, y - bh + 2, w - 4, h - 4);
        FX.rr(g, x + 6, y - bh - 6, w - 12, 8, 3); fl(g, '#ff9a3d'); st(g, 2);
      } else if (type === 'return') {
        FX.rr(g, x + 8, y - bh + 8, w - 16, h - 16, 6); fl(g, '#aab3c4'); st(g, 2);
        g.strokeStyle = 'rgba(40,50,70,0.35)'; g.lineWidth = 2;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 14, y - bh + 18 + i * 12); g.lineTo(x + w - 14, y - bh + 18 + i * 12); g.stroke(); }
      } else if (type === 'glass') {
        for (let i = 0; i < 3; i++) glass(g, x + 18 + i * 18, cy + 4, 34, null, 0);
      } else if (type === 'ayran' || type === 'lemon') {
        const col = type === 'ayran' ? '#eef3fb' : '#ffd84a';
        FX.rr(g, x + 12, y - bh - 16 + 16, w - 24, h - 22, 10); fl(g, col); st(g, 3);
        FX.rr(g, x + 18, y - bh + 6, w - 36, 18, 6); fl(g, type === 'ayran' ? '#3d7bff' : '#2fbf71'); st(g, 2);
        FX.rr(g, cx - 4, y - bh + h - 30, 8, 10, 2); fl(g, '#8a93a8'); st(g, 2);
      }
    });
  }
  function wallSprite(kind, mask) {
    const bh = BH.wall;
    return sprite('wall_' + kind + mask, TS + 4, TS + bh + 4, (g) => {
      const x = 2, y = bh + 2, w = TS, h = TS;
      const top = kind === 'h' ? '#4b3a35' : '#424a5e';
      const front = kind === 'h' ? '#cf9f72' : '#e8e4da';
      g.fillStyle = top; g.fillRect(x, y - bh, w, h);
      if (!(mask & 8)) {
        g.fillStyle = front; g.fillRect(x, y + h - bh, w, bh);
        if (kind === 'h') {
          g.fillStyle = '#b07a52'; g.fillRect(x, y + h - 14, w, 14);
          g.fillStyle = 'rgba(255,255,255,0.18)';
          for (let i = 0; i < 4; i++) g.fillRect(x + 6 + i * 18, y + h - bh + 4, 6, bh - 20);
        } else {
          g.strokeStyle = 'rgba(120,130,150,0.35)'; g.lineWidth = 1.5;
          for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x, y + h - bh + (bh * i) / 3); g.lineTo(x + w, y + h - bh + (bh * i) / 3); g.stroke(); }
          for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + (w * i) / 4, y + h - bh); g.lineTo(x + (w * i) / 4, y + h); g.stroke(); }
        }
      }
      g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = 'square';
      g.beginPath();
      if (!(mask & 4)) { g.moveTo(x, y - bh); g.lineTo(x + w, y - bh); }
      if (!(mask & 1)) { g.moveTo(x, y - bh); g.lineTo(x, y + h - (mask & 8 ? bh : 0)); }
      if (!(mask & 2)) { g.moveTo(x + w, y - bh); g.lineTo(x + w, y + h - (mask & 8 ? bh : 0)); }
      if (!(mask & 8)) { g.moveTo(x, y + h - bh); g.lineTo(x + w, y + h - bh); g.moveTo(x, y + h); g.lineTo(x + w, y + h); }
      g.stroke();
    });
  }
  function plantSprite() {
    return sprite('plant', TS, TS + 60, (g) => {
      const cx = TS / 2, by = TS + 50;
      g.lineJoin = 'round';
      E(g, cx, by + 4, 24, 7); fl(g, 'rgba(30,15,5,0.25)');
      const leafs = [[-0.9, 30, '#3f9a4a'], [0.9, 30, '#3f9a4a'], [-0.45, 42, '#52b45a'], [0.45, 42, '#52b45a'], [0, 48, '#66c46a']];
      for (const [a, l, c] of leafs) {
        g.save(); g.translate(cx, by - 30); g.rotate(a);
        E(g, 0, -l * 0.5, 9, l * 0.55); fl(g, c); st(g, 2.5);
        g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -l * 0.9); st(g, 1.5, 'rgba(255,255,255,0.45)');
        g.restore();
      }
      g.beginPath(); g.moveTo(cx - 20, by - 32); g.lineTo(cx + 20, by - 32); g.lineTo(cx + 15, by); g.lineTo(cx - 15, by); g.closePath();
      fl(g, '#d0703f'); st(g, 3);
      FX.rr(g, cx - 23, by - 38, 46, 10, 4); fl(g, '#e0834f'); st(g, 3);
    });
  }
  function paintSprite(k) {
    return sprite('paint' + k, 52, 36, (g) => {
      FX.rr(g, 2, 2, 48, 32, 3); fl(g, '#8a5a32'); st(g, 2.5);
      g.save(); g.beginPath(); g.rect(7, 7, 38, 22); g.clip();
      if (k === 0) {
        g.fillStyle = '#9fd3f0'; g.fillRect(7, 7, 38, 22);
        g.beginPath(); g.moveTo(7, 29); g.lineTo(20, 14); g.lineTo(30, 24); g.lineTo(36, 18); g.lineTo(45, 29); g.closePath(); fl(g, '#4f8a5a');
        E(g, 37, 12, 4, 4); fl(g, '#ffc83d');
      } else {
        g.fillStyle = '#f4ecdc'; g.fillRect(7, 7, 38, 22);
        tomato(g, 20, 19, 18, 'raw');
        E(g, 34, 20, 7, 7); fl(g, '#ffcf3d'); st(g, 1.5);
      }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(7, 7, 38, 22);
    });
  }
  // Sabit duvar ve istasyon gövdelerini satır satır tek katmana pişirir: her karede yüzlerce küçük çizim yerine 13 çizim
  const STRIP_TOP = 68, STRIP_H = TS + 74;
  function buildStrips(game) {
    const out = [];
    for (let y = 0; y < MH; y++) {
      const c = document.createElement('canvas');
      c.width = MW * TS + 12; c.height = STRIP_H;
      const g = c.getContext('2d');
      const top = OY + y * TS - STRIP_TOP, left = OX - 6;
      for (let x = 0; x < MW; x++) {
        const s = game.st[y][x];
        if (!s) continue;
        const x0 = OX + x * TS - left, y0 = OY + y * TS - top;
        if (s.type === 'wall') {
          g.drawImage(wallSprite(s.kind, s.mask), x0 - 2, y0 - BH.wall - 2);
          if (s.kind === 'h' && y === 0 && PAINT[x] != null) g.drawImage(paintSprite(PAINT[x]), x0 + TS / 2 - 26, y0 + TS - BH.wall + 2);
        } else {
          const bh = BH[s.type] || 22;
          g.drawImage(stationSprite(s.type, s.kind), x0 - 3, y0 - bh - 3);
        }
      }
      out.push({ c, x: left, y: top });
    }
    return out;
  }
  function buildFloor() {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#20243a'); bg.addColorStop(1, '#161a2b');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        const px = OX + x * TS, py = OY + y * TS;
        if (x < DIV) {
          g.fillStyle = (x + y) % 2 ? '#e9e1cf' : '#d7dfcb';
          g.fillRect(px, py, TS, TS);
        } else {
          g.fillStyle = '#c4874f';
          g.fillRect(px, py, TS, TS);
          g.fillStyle = '#b57a46';
          for (let k = 0; k < 3; k++) g.fillRect(px, py + k * 24 + 22, TS, 2);
          g.fillStyle = 'rgba(90,50,25,0.25)';
          g.fillRect(px + ((x * 37 + y * 13) % 3) * 24 + 10, py + ((x + y) % 3) * 24 + 2, 2, 20);
        }
      }
    }
    for (const t of TABLES) {
      const big = t.seats > 2;
      const x0 = OX + (t.x - 1) * TS + 10, y0 = OY + (t.y - (big ? 1 : 0)) * TS + 6;
      const w = big ? TS * 2 + TS * 2 - 20 : TS * 3 - 20, h = (big ? 3 : 1) * TS - 12;
      FX.rr(g, x0 + (big ? TS : 0) - (big ? 10 : 0), y0, big ? TS * 2 + 0 : w, h, 14); g.fillStyle = 'rgba(150,40,40,0.28)'; g.fill();
    }
    FX.rr(g, OX + 22 * TS + 6, OY + 11 * TS + 20, TS * 2 - 12, TS - 26, 10); g.fillStyle = '#7a3b2e'; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 6; i++) g.fillRect(OX + 22 * TS + 16 + i * 20, OY + 11 * TS + 28, 8, TS - 42);
    g.fillStyle = '#9fa7b8';
    g.fillRect(OX + DIV * TS, OY + 9 * TS, TS, TS * 2);
    g.strokeStyle = INK; g.lineWidth = 3;
    g.strokeRect(OX + DIV * TS + 6, OY + 9 * TS + 4, TS - 12, TS * 2 - 8);
    const sh = g.createLinearGradient(OX + (DIV + 1) * TS, 0, OX + (DIV + 1) * TS + 40, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0.18)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh; g.fillRect(OX + (DIV + 1) * TS, OY, 40, MH * TS);
    return c;
  }

  // =========================================================
  // Oyun
  // =========================================================
  class Kitchen {
    constructor(ctx) {
      this.ctx = ctx;
      const L = { short: [2, 150], normal: [4, 180], long: [7, 210] }[ctx.len] || [4, 180];
      this.days = L[0];
      this.dayLen = L[1];
      this.day = 0;
      this.money = 0;
      this.rep = 5;
      this.gt = 0;
      this.mods = { chop: 1, speed: 1, cook: 1, patience: 1, tips: 1, wash: 1, menu: 1, plates: 6 };
      this.taken = new Set();
      this.pts = {};
      this.stats = {};
      ctx.players.forEach((p) => { this.pts[p.slot] = 0; this.stats[p.slot] = { served: 0, cooked: 0, washed: 0 }; });
      this.parseMap();
      this.floor = buildFloor();
      this.strips = buildStrips(this);
      this.rowSt = [];
      for (let y = 0; y < MH; y++) this.rowSt.push(this.stations.filter((s) => s.y === y));
      this.players = ctx.players.map((p, i) => {
        const sp = SPAWNS[i % 4];
        return { p, x: tc(sp[0]), y: tr(sp[1]), vx: 0, vy: 0, fx: 0, fy: 1, role: 'chef', hold: null, anim: { dir: 'down' }, say: null, sayT: 0, sayCD: 0, work: 0, changeT: 0, lead: null, target: null, pushT: 0, working: false };
      });
      // iki ve daha fazla oyuncuda yarısı garson olarak salonda başlar
      const nW = Math.floor(this.players.length / 2);
      for (let i = 0; i < nW; i++) {
        const o = this.players[this.players.length - 1 - i];
        o.role = 'waiter';
        o.x = tc(16 + i * 3); o.y = tr(9);
      }
      this.groups = [];
      this.tickets = [];
      this.custId = 0;
      this.ticketId = 0;
      this.drawList = [];
      this.startDay();
    }

    parseMap() {
      this.st = [];
      this.stations = [];
      for (let y = 0; y < MH; y++) {
        const row = [];
        for (let x = 0; x < MW; x++) {
          const ch = MAP[y][x];
          let s = null;
          if (CRATE[ch]) s = { type: 'crate', kind: CRATE[ch] };
          else if (ST_TYPE[ch]) s = { type: ST_TYPE[ch] };
          else if (ch === '#' || ch === 'h') s = { type: 'wall', kind: ch };
          if (s) {
            s.x = x; s.y = y; s.item = null;
            if (s.type === 'pot') { s.n = 0; s.cook = 0; s.ready = false; s.by = null; }
            if (s.type === 'sink') { s.dirty = 0; s.prog = 0; }
            if (s.type === 'return') s.dirty = 0;
            if (s.type === 'rack') s.clean = 0;
            if (s.type !== 'wall') this.stations.push(s);
          }
          row.push(s);
        }
        this.st.push(row);
      }
      for (let y = 0; y < MH; y++) {
        for (let x = 0; x < MW; x++) {
          const s = this.st[y][x];
          if (!s || s.type !== 'wall') continue;
          const isW = (xx, yy) => xx >= 0 && yy >= 0 && xx < MW && yy < MH && this.st[yy][xx] && this.st[yy][xx].type === 'wall' && this.st[yy][xx].kind === s.kind;
          s.mask = (isW(x - 1, y) ? 1 : 0) | (isW(x + 1, y) ? 2 : 0) | (isW(x, y - 1) ? 4 : 0) | (isW(x, y + 1) ? 8 : 0);
        }
      }
      this.racks = this.stations.filter((s) => s.type === 'rack');
      this.tables = TABLES.map((t, i) => {
        const tb = { id: i, n: i + 1, x: t.x, y: t.y, seats: t.seats, group: null, coins: 0, dirty: 0, served: [], tiles: [], chairs: [] };
        if (t.seats === 2) {
          tb.tiles.push([t.x, t.y]);
          tb.chairs.push({ x: t.x - 1, y: t.y, face: 'right' }, { x: t.x + 1, y: t.y, face: 'left' });
          tb.cx = tc(t.x);
        } else {
          tb.tiles.push([t.x, t.y], [t.x + 1, t.y]);
          tb.chairs.push({ x: t.x, y: t.y - 1, face: 'down' }, { x: t.x + 1, y: t.y - 1, face: 'down' }, { x: t.x, y: t.y + 1, face: 'up' }, { x: t.x + 1, y: t.y + 1, face: 'up' });
          tb.cx = OX + (t.x + 1) * TS;
        }
        tb.cy = tr(t.y);
        return tb;
      });
      this.deco = new Set(DECOR.map(([x, y]) => y * MW + x));
      this.obj = [];
      for (let y = 0; y < MH; y++) this.obj.push(new Array(MW).fill(null));
      for (const tb of this.tables) {
        for (const [x, y] of tb.tiles) this.obj[y][x] = { kind: 'table', t: tb };
        tb.chairs.forEach((c, i) => (this.obj[c.y][c.x] = { kind: 'chair', t: tb, seat: i }));
      }
    }
    solidFor(o, x, y) {
      if (x < 0 || y < 0 || x >= MW || y >= MH) return true;
      if (this.obj[y][x] || this.deco.has(y * MW + x)) return true;
      const ch = MAP[y][x];
      if (ch === '+') return o.role === 'chef';
      return !(ch === '.' || ch === ',');
    }
    custWalk(x, y) {
      if (x < 0 || y < 0 || x >= MW || y > MH) return false;
      if (y === MH) return x === 22 || x === 23;
      if (y === MH - 1) return MAP[y][x] === 'E';
      if (x <= DIV || x >= MW - 1 || y < 1) return false;
      if (this.obj[y][x] || this.deco.has(y * MW + x)) return false;
      return MAP[y][x] === ',';
    }
    path(sx, sy, tx, ty) {
      if (sx === tx && sy === ty) return [];
      const RW = MW, RH = MH + 1, N = RW * RH;
      const prev = new Int16Array(N).fill(-1);
      const s0 = sy * RW + sx, t0 = ty * RW + tx;
      if (s0 < 0 || s0 >= N || t0 < 0 || t0 >= N) return null;
      const q = [s0];
      prev[s0] = s0;
      for (let qi = 0; qi < q.length; qi++) {
        const c = q[qi];
        if (c === t0) break;
        const cx = c % RW, cy = (c / RW) | 0;
        for (let d = 0; d < 4; d++) {
          const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
          if (nx < 0 || ny < 0 || nx >= RW || ny >= RH) continue;
          const ni = ny * RW + nx;
          if (prev[ni] !== -1) continue;
          if (ni !== t0 && !this.custWalk(nx, ny)) continue;
          prev[ni] = c;
          q.push(ni);
        }
      }
      if (prev[t0] === -1) return null;
      const out = [];
      for (let c = t0; c !== s0; c = prev[c]) out.push([c % RW, (c / RW) | 0]);
      return out.reverse();
    }
    get menu() { return RECIPES.filter((r) => r.day <= this.day); }
    get drinks() { return Object.keys(DRINKS).filter((k) => DRINKS[k].day <= this.day); }

    // ---------- günler ----------
    startDay() {
      this.day++;
      this.dayT = this.dayLen;
      this.spawnT = 3.5;
      this.dayStats = { served: 0, angry: 0, tips: 0, income: 0 };
      for (const s of this.stations) {
        s.item = null;
        if (s.type === 'pot') { s.n = 0; s.cook = 0; s.ready = false; s.by = null; }
        if (s.type === 'sink') { s.dirty = 0; s.prog = 0; }
        if (s.type === 'return') s.dirty = 0;
      }
      const per = Math.floor(this.mods.plates / this.racks.length);
      this.racks.forEach((r, i) => (r.clean = per + (i < this.mods.plates % this.racks.length ? 1 : 0)));
      for (const t of this.tables) { t.group = null; t.coins = 0; t.dirty = 0; t.served = []; }
      this.groups = [];
      this.tickets = [];
      for (const o of this.players) { o.hold = null; o.lead = null; o.work = 0; }
      this.phase = 'intro';
      this.phaseT = 0;
      const fresh = RECIPES.filter((r) => r.day === this.day).map((r) => r.n).concat(Object.keys(DRINKS).filter((k) => DRINKS[k].day === this.day).map((k) => DRINKS[k].n));
      this.introSub = this.day === 1 ? 'Menüde Salata, Hamburger ve Ayran var' : fresh.length ? 'Menüye eklendi: ' + fresh.join(', ') : 'Bugün kapı hiç durmayacak';
      A.play('chime');
    }
    endDay() {
      for (const t of this.tables) if (t.coins) { this.money += t.coins; this.dayStats.income += t.coins; t.coins = 0; }
      for (const gr of this.groups) if (gr.state !== 'leave' && gr.state !== 'angry') this.custLeaveAll(gr, false);
      for (const o of this.players) { o.lead = null; o.working = false; }
      this.phase = 'summary';
      this.phaseT = 0;
      this.pick = 0;
      this.offer = U.shuffle(UPGRADES.filter((u) => !this.taken.has(u.id))).slice(0, 3);
      if (this.day >= this.days) { A.play('win'); this.finishGame(false); }
      else A.play('solved');
    }
    applyUpgrade(u) {
      this.taken.add(u.id);
      const m = this.mods;
      if (u.id === 'knife') m.chop = 1.4;
      else if (u.id === 'shoes') m.speed = 1.15;
      else if (u.id === 'plates') m.plates += 3;
      else if (u.id === 'stove') m.cook = 1.3;
      else if (u.id === 'music') m.patience *= 1.2;
      else if (u.id === 'tips') m.tips = 1.35;
      else if (u.id === 'soap') m.wash = 2;
      else if (u.id === 'decor') { m.patience *= 1.1; this.rep = Math.min(5, this.rep + 0.5); }
      else if (u.id === 'menu') m.menu = 0.5;
      A.play('powerup');
    }
    finishGame(closed) {
      if (this.over) return;
      this.over = true;
      this.closed = closed;
      const scores = {}, display = {};
      this.ctx.players.forEach((p) => {
        scores[p.slot] = Math.round(this.pts[p.slot]);
        const s = this.stats[p.slot];
        display[p.slot] = Math.round(this.pts[p.slot]) + ' puan · ' + s.served + ' servis · ' + s.cooked + ' tabak';
      });
      const res = { scores, display, headline: closed ? 'Lokanta ' + this.day + '. gün kapandı. Kasa: ' + this.fmt(this.money) : this.days + ' günde kasaya ' + this.fmt(this.money) + ' girdi' };
      if (this.ctx.mode === 'team') {
        res.teamScores = {};
        this.ctx.teams.forEach((t) => (res.teamScores[t.id] = t.members.reduce((a, m) => a + Math.round(this.pts[m.slot] || 0), 0)));
      }
      this.endT = closed ? 2.8 : 3.4;
      this.endMax = this.endT;
      this.result = res;
    }
    fmt(v) { return Math.round(v).toLocaleString('tr-TR') + ' ₺'; }
    give(slot, v) { if (slot != null && this.pts[slot] != null) this.pts[slot] += v; }
    giveSet(set, v) { set.forEach((s) => this.give(s, v)); }

    // ---------- müşteriler ----------
    spawnGroup() {
      const qn = this.groups.filter((g) => g.state === 'queue' || g.state === 'arrive').length;
      if (qn >= QUEUE.length) return false;
      const r = Math.random();
      const n = r < 0.42 ? 1 : r < 0.86 ? 2 : this.day >= 3 ? (r < 0.94 ? 3 : 4) : 2;
      const sps = ['cat', 'bear', 'bunny', 'fox', 'frog', 'mouse', 'dog', 'chick', 'penguin', 'panda'];
      const cols = ['#c47f5a', '#8f9bb3', '#a3b86c', '#d9a441', '#9a7bb5', '#6aa6a0', '#c96f7a', '#7d8fa8', '#b5a27a', '#d08c60'];
      const hats = ['none', 'none', 'none', 'beanie', 'cap', 'glasses', 'tophat', 'flower', 'bow', 'phones'];
      const menu = this.menu, drinks = this.drinks;
      const gr = { id: ++this.custId, state: 'arrive', members: [], pat: 1, table: null, leader: null, t: 0, warned: false };
      for (let i = 0; i < n; i++) {
        gr.members.push({
          look: { sp: U.pick(sps), hat: U.pick(hats), color: U.pick(cols) },
          x: tc(22 + (i % 2)) + U.rand(-8, 8), y: tr(MH) - 20 + i * 12, anim: { dir: 'up' }, path: null, pathT: 0,
          state: 'walk', seat: -1, food: U.pick(menu).id, drink: drinks.length && Math.random() < 0.5 ? U.pick(drinks) : null,
          gotFood: false, gotDrink: false, eatT: 0, done: false, seed: Math.random() * 9,
        });
      }
      this.groups.push(gr);
      A.play('chime');
      return true;
    }
    queueIndex(gr) {
      let i = 0;
      for (const g of this.groups) {
        if (g === gr) return i;
        if (g.state === 'queue' || g.state === 'arrive') i++;
      }
      return i;
    }
    patRate(gr) {
      const k = this.mods.patience * (1 - 0.035 * (this.day - 1));
      if (gr.state === 'queue' || gr.state === 'arrive') return 1 / (55 * k);
      if (gr.state === 'order') return 1 / (42 * k);
      if (gr.state === 'wait') {
        const left = gr.members.some((m) => !m.gotFood || (m.drink && !m.gotDrink));
        return left ? 1 / ((72 + 14 * gr.members.length) * k) : 0;
      }
      if (gr.state === 'follow' || gr.state === 'seating') return 1 / (110 * k);
      return 0;
    }
    moveCust(m, dt, speed) {
      if (!m.path || !m.path.length) { C.step(m.anim, 0, 0, dt, 150); return true; }
      const [tx, ty] = m.path[0];
      const gx = tc(tx), gy = tr(ty);
      const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy);
      const sp = speed || 150;
      let vx = 0, vy = 0;
      if (d < sp * dt + 2) { m.x = gx; m.y = gy; m.path.shift(); }
      else { vx = (dx / d) * sp; vy = (dy / d) * sp; m.x += vx * dt; m.y += vy * dt; }
      C.step(m.anim, vx, vy, dt, 150);
      return !m.path.length;
    }
    custTile(m) { return [U.clamp(tileOf(m.x, OX), 0, MW - 1), U.clamp(tileOf(m.y, OY), 0, MH)]; }
    nearestWalk(tx, ty) {
      if (this.custWalk(tx, ty)) return [tx, ty];
      let best = null, bd = 1e9;
      for (let yy = ty - 3; yy <= ty + 3; yy++) for (let xx = tx - 3; xx <= tx + 3; xx++) {
        if (!this.custWalk(xx, yy) || yy >= MH - 1) continue;
        const dd = Math.abs(xx - tx) + Math.abs(yy - ty);
        if (dd < bd) { bd = dd; best = [xx, yy]; }
      }
      return best;
    }
    updateGroups(dt) {
      for (const gr of this.groups) {
        gr.t += dt;
        const rate = this.patRate(gr);
        if (rate && this.phase === 'service') {
          gr.pat -= rate * dt;
          if (gr.pat < 0.3 && !gr.warned) { gr.warned = true; A.play('grumble', { p: 1.1 }); }
          if (gr.pat <= 0) { this.angryLeave(gr); continue; }
        }
        if (gr.state === 'arrive' || gr.state === 'queue') {
          const qs = QUEUE[Math.min(this.queueIndex(gr), QUEUE.length - 1)];
          let settled = true;
          gr.members.forEach((m, i) => {
            const gx = tc(qs[0]) + (i % 2 ? 20 : -16), gy = tr(qs[1] - (i > 1 ? 1 : 0)) + (i % 2 ? 8 : -4);
            const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy);
            if (d > 3) {
              settled = false;
              const sp = Math.min(150, d * 5);
              const vx = (dx / d) * sp, vy = (dy / d) * sp;
              m.x += vx * dt; m.y += vy * dt;
              C.step(m.anim, vx, vy, dt, 150);
            } else {
              C.step(m.anim, 0, 0, dt, 150);
              m.anim.dir = 'up';
            }
          });
          if (gr.state === 'arrive' && (settled || gr.t > 3)) gr.state = 'queue';
        } else if (gr.state === 'follow') {
          const w = gr.leader;
          if (!w || w.lead !== gr || w.role !== 'waiter') { gr.state = 'queue'; gr.leader = null; continue; }
          gr.members.forEach((m, i) => {
            const tgt = i === 0 ? w : gr.members[i - 1];
            m.pathT -= dt;
            const dist = Math.hypot(tgt.x - m.x, tgt.y - m.y);
            if (dist > TS * 0.95) {
              if (m.pathT <= 0 || !m.path || !m.path.length) {
                m.pathT = 0.35;
                const [sx, sy] = this.custTile(m);
                const near = this.nearestWalk(U.clamp(tileOf(tgt.x, OX), DIV + 1, MW - 2), U.clamp(tileOf(tgt.y, OY), 1, MH - 2));
                m.path = near ? this.path(sx, sy, near[0], near[1]) || [] : [];
              }
              this.moveCust(m, dt, 180);
            } else {
              m.path = null;
              C.step(m.anim, 0, 0, dt, 150);
            }
          });
        } else if (gr.state === 'seating') {
          let all = true;
          gr.members.forEach((m) => {
            if (m.state === 'seated') return;
            const ch = gr.table.chairs[m.seat];
            if (!m.path) {
              const [sx, sy] = this.custTile(m);
              m.path = this.path(sx, sy, ch.x, ch.y) || [[ch.x, ch.y]];
            }
            if (this.moveCust(m, dt, 165)) { m.state = 'seated'; m.anim.dir = ch.face; m.anim.moving = 0; A.play('place', { p: 1.4 }); }
            else all = false;
          });
          if (all) { gr.state = 'menu'; gr.menuT = U.rand(3, 5.5) * this.mods.menu; gr.pat = Math.min(1, gr.pat + 0.25); }
        } else if (gr.state === 'menu') {
          gr.menuT -= dt;
          if (gr.menuT <= 0) { gr.state = 'order'; A.play('pop', { p: 1.3 }); }
        } else if (gr.state === 'wait') {
          let allDone = true;
          gr.members.forEach((m) => {
            if (m.gotFood && !m.done) {
              m.eatT += dt;
              if (Math.random() < dt * 2) FX.burst(m.x + U.rand(-10, 10), m.y - 46, { n: 1, color: ['#f2d49b', '#e8b26a'], speed: [20, 60], size: 3, life: [0.3, 0.5], g: 200 });
              if (m.eatT > 6.5) { m.done = true; A.play('yum', { p: U.rand(0.9, 1.15) }); }
            }
            if (!m.done || (m.drink && !m.gotDrink)) allDone = false;
          });
          if (allDone) this.payGroup(gr);
        } else if (gr.state === 'leave' || gr.state === 'angry') {
          let gone = true;
          gr.members.forEach((m) => {
            if (m.state === 'gone') return;
            if (!m.path) {
              const [sx, sy] = this.custTile(m);
              const ex = Math.random() < 0.5 ? 22 : 23;
              m.path = this.path(sx, sy, ex, MH) || [[ex, MH]];
            }
            if (this.moveCust(m, dt, gr.state === 'angry' ? 230 : 150)) m.state = 'gone';
            else gone = false;
          });
          if (gone) gr.dead = true;
        }
      }
      if (this.groups.some((g) => g.dead)) this.groups = this.groups.filter((g) => !g.dead);
    }
    custLeaveAll(gr, angry) {
      gr.state = angry ? 'angry' : 'leave';
      gr.members.forEach((m) => { m.path = null; m.state = 'walk'; });
      if (gr.leader && gr.leader.lead === gr) gr.leader.lead = null;
      gr.leader = null;
      this.tickets = this.tickets.filter((t) => t.group !== gr);
      if (gr.table) {
        if (gr.table.group === gr) gr.table.group = null;
        // yarım kalan yemeklerin tabakları masada kirli kalır
        const eaten = gr.table.served.filter((s) => s.food).length;
        if (angry) gr.table.dirty += eaten;
        gr.table.served = [];
      }
    }
    angryLeave(gr) {
      const m = gr.members[0];
      this.custLeaveAll(gr, true);
      this.rep = Math.max(0, this.rep - 0.6);
      this.dayStats.angry++;
      FX.float('Kızgın müşteri', m.x, m.y - 110, { color: '#ff5b4a', size: 30 });
      A.play('grumble', { p: 0.9 });
      if (this.rep <= 0.5) this.finishGame(true);
    }
    payGroup(gr) {
      const tb = gr.table;
      let base = 0;
      gr.members.forEach((m) => { base += RID[m.food].price; if (m.drink) base += DRINKS[m.drink].price; });
      const tip = Math.round(base * (0.08 + 0.4 * U.clamp(gr.pat, 0, 1)) * this.mods.tips);
      tb.coins += base + tip;
      tb.dirty += gr.members.length;
      this.dayStats.served += gr.members.length;
      this.dayStats.tips += tip;
      if (gr.pat > 0.5) this.rep = Math.min(5, this.rep + 0.12);
      A.play('coin', { p: 1.2 });
      FX.float('Hesap masada', tb.cx, tb.cy - 70, { color: '#ffc83d', size: 26 });
      tb.served = [];
      this.custLeaveAll(gr, false);
    }

    // ---------- oyuncu ----------
    sayTo(o, text) {
      if (o.sayCD > 0 && o.say === text) return;
      o.say = text; o.sayT = 1.8; o.sayCD = 1.2;
      A.play('error', { gap: 0.25 });
    }
    move(o, dt) {
      const c = o.p.in;
      let ix = c.x, iy = c.y;
      const m = Math.hypot(ix, iy);
      if (m > 1) { ix /= m; iy /= m; }
      const run = c.down('x') && m > 0.3;
      const spd = (run ? 470 : 320) * this.mods.speed * (o.changeT > 0 ? 0 : 1);
      o.vx = U.damp(o.vx, ix * spd, 16, dt);
      o.vy = U.damp(o.vy, iy * spd, 16, dt);
      if (m > 0.3) { const k = Math.hypot(ix, iy); o.fx = ix / k; o.fy = iy / k; }
      this.collideMove(o, o.vx * dt, o.vy * dt, dt);
      C.step(o.anim, o.vx, o.vy, dt, 320);
      if (o.anim.stepped) A.play('step', { surface: o.x > OX + DIV * TS ? 'wood' : 'stone', v: run ? 0.9 : 0.6, key: 's' + o.p.slot, gap: 0.08 });
      if (run && Math.random() < dt * 14) FX.burst(o.x, o.y - 2, { n: 1, color: ['rgba(255,255,255,0.6)'], speed: [10, 40], size: 5, life: [0.25, 0.4], angle: Math.atan2(-o.vy, -o.vx), spread: 0.8 });
    }
    collideMove(o, dx, dy, dt) {
      const r = 22;
      const blocked = (nx, ny) => {
        const x0 = tileOf(nx - r, OX), x1 = tileOf(nx + r, OX), y0 = tileOf(ny - r * 0.7, OY), y1 = tileOf(ny + r * 0.5, OY);
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
          if (!this.solidFor(o, tx, ty)) continue;
          const bx = OX + tx * TS, by = OY + ty * TS;
          const cx = U.clamp(nx, bx, bx + TS), cy = U.clamp(ny, by, by + TS);
          if ((nx - cx) ** 2 + ((ny - cy) * 1.4) ** 2 < r * r) return MAP[ty] && MAP[ty][tx] === '+' ? 'door' : 'wall';
        }
        return null;
      };
      let b = dx ? blocked(o.x + dx, o.y) : null;
      if (!b) o.x += dx;
      let b2 = dy ? blocked(o.x, o.y + dy) : null;
      if (!b2) o.y += dy;
      if ((b === 'door' || b2 === 'door') && o.role === 'chef') {
        o.pushT += dt;
        if (o.pushT > 0.3) { o.pushT = 0; this.sayTo(o, 'Önlükle salona çıkılmaz'); }
      }
      for (const q of this.players) {
        if (q === o) continue;
        const ddx = o.x - q.x, ddy = o.y - q.y, d = Math.hypot(ddx, ddy);
        if (d > 0.01 && d < 40) {
          const k = (40 - d) * 0.25;
          const nx = o.x + (ddx / d) * k, ny = o.y + (ddy / d) * k;
          if (!blocked(nx, ny)) { o.x = nx; o.y = ny; }
        }
      }
    }
    findTarget(o) {
      const probe = (k) => {
        const px = o.x + o.fx * TS * k, py = o.y - 14 + o.fy * TS * k;
        const tx = tileOf(px, OX), ty = tileOf(py, OY);
        if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return null;
        if (this.obj[ty][tx]) return { kind: 'table', t: this.obj[ty][tx].t, x: tx, y: ty };
        const s = this.st[ty][tx];
        if (s && s.type !== 'wall') return { kind: 'st', s, x: tx, y: ty };
        return null;
      };
      const t = probe(0.62) || probe(0.95);
      if (t) return t;
      let best = null, bd = 1e9;
      const ox = tileOf(o.x, OX), oy = tileOf(o.y, OY);
      for (let ty = oy - 1; ty <= oy + 1; ty++) for (let tx = ox - 1; tx <= ox + 1; tx++) {
        if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) continue;
        const ob = this.obj[ty][tx], s = this.st[ty][tx];
        if (!ob && (!s || s.type === 'wall')) continue;
        const dx = tc(tx) - o.x, dy = tr(ty) - o.y, d = Math.hypot(dx, dy);
        if (d > TS * 1.05) continue;
        const dot = (dx * o.fx + dy * o.fy) / Math.max(1, d);
        const sc = d - dot * 30;
        if (dot > -0.2 && sc < bd) { bd = sc; best = ob ? { kind: 'table', t: ob.t, x: tx, y: ty } : { kind: 'st', s, x: tx, y: ty }; }
      }
      return best;
    }
    roleBlock(o, s) {
      if (o.role === 'waiter' && CHEF_ONLY.has(s.type)) { this.sayTo(o, 'Bunun için önlük lazım'); return true; }
      if (o.role === 'chef' && WAITER_ONLY.has(s.type)) { this.sayTo(o, 'Bu iş garsonun'); return true; }
      return false;
    }
    pan(o) { return (o.x - W / 2) / (W / 2); }
    interact(o) {
      const tg = this.findTarget(o);
      if (!tg) return;
      if (tg.kind === 'table') return this.tableAct(o, tg.t);
      const s = tg.s;
      if (s.type === 'wardrobe') return this.changeRole(o);
      if (this.roleBlock(o, s)) return;
      const h = o.hold;
      const menu = this.menu;
      const slot = o.p.slot;
      const put = (it) => { s.item = it; o.hold = null; A.play('place', { pan: this.pan(o) }); };
      const take = () => { o.hold = s.item; s.item = null; A.play('pickup', { pan: this.pan(o) }); };
      switch (s.type) {
        case 'crate': {
          if (!h) { o.hold = newIng(s.kind, slot); A.play('pickup', { pan: this.pan(o) }); }
          else if (h.type === 'plate') {
            const it = newIng(s.kind, slot);
            if (canAdd(h, it, menu)) { h.items.push(it); h.by.add(slot); A.play('place', { p: 1.2 }); this.afterPlate(o, h); }
            else this.sayTo(o, isReady(it) ? 'Tabağa uymuyor' : this.notReadyMsg(it));
          } else this.sayTo(o, 'Ellerin dolu');
          return;
        }
        case 'rack': {
          if (!h) {
            if (s.clean > 0) { s.clean--; o.hold = newPlate(); A.play('clink'); }
            else this.sayTo(o, 'Temiz tabak kalmadı');
          } else if (h.type === 'plate' && !h.items.length) { s.clean++; o.hold = null; A.play('clink'); }
          else this.sayTo(o, 'Ellerin dolu');
          return;
        }
        case 'trash': {
          if (!h) return;
          if (h.type === 'plate') { if (h.items.length) { h.items = []; h.by = new Set(); h.passed = false; A.play('drop'); } }
          else if (h.type === 'dirty') this.sayTo(o, 'Kirli tabaklar lavaboya');
          else { o.hold = null; A.play('drop'); FX.burst(tc(s.x), OY + s.y * TS, { n: 8, color: ['#8a6a4a', '#5d6e4c'], speed: [40, 140], size: 4 }); }
          return;
        }
        case 'sink': {
          if (h && h.type === 'dirty') { s.dirty += h.n; o.hold = null; A.play('wash'); }
          else if (h) this.sayTo(o, 'Lavaboya sadece kirli tabak');
          else if (!s.dirty) this.sayTo(o, 'Yıkanacak tabak yok');
          else this.sayTo(o, 'Yıkamak için basılı tut');
          return;
        }
        case 'return': {
          const hallSide = o.x > OX + (DIV + 0.5) * TS;
          if (h && h.type === 'dirty') { s.dirty += h.n; o.hold = null; A.play('clink'); }
          else if (h) this.sayTo(o, 'Buraya kirli tabak bırakılır');
          else if (!hallSide && s.dirty > 0) { o.hold = { type: 'dirty', n: s.dirty }; s.dirty = 0; A.play('clink'); }
          else if (hallSide) this.sayTo(o, 'Masadaki kirli tabakları buraya getir');
          return;
        }
        case 'glass': {
          if (!h) { o.hold = { type: 'glass', kind: null, fill: 0 }; A.play('clink', { p: 1.3 }); }
          else this.sayTo(o, 'Ellerin dolu');
          return;
        }
        case 'ayran': case 'lemon': {
          if (!h && s.item && s.item.fill >= 1) take();
          else if (!h && s.item) this.sayTo(o, 'Doluyor, bekle');
          else if (!h) this.sayTo(o, 'Önce raftan bardak al');
          else if (h.type === 'glass' && !h.kind && !s.item) { h.kind = s.type; h.fill = 0; h.by = slot; put(h); A.play('pour'); }
          else if (h.type === 'glass' && h.kind) this.sayTo(o, 'Bardak zaten dolu');
          else this.sayTo(o, 'Önce bardak al');
          return;
        }
        case 'pot': {
          if (h && h.type === 'ing' && h.kind === 'tomato' && h.state === 'chopped' && s.n < 2 && !s.ready) {
            s.n++; s.by = s.by || new Set(); h.by.forEach((b) => s.by.add(b)); o.hold = null; A.play('splash', { p: 1.6 });
            return;
          }
          if (h && h.type === 'plate' && !h.items.length && s.ready) {
            const it = newIng('soup', slot);
            if (s.by) s.by.forEach((b) => it.by.add(b));
            h.items.push(it); h.by.add(slot); s.n = 0; s.cook = 0; s.ready = false; s.by = null; A.play('pour', { p: 0.8 }); this.afterPlate(o, h);
            return;
          }
          if (h && h.type === 'ing' && h.kind === 'tomato' && h.state !== 'chopped') return this.sayTo(o, 'Domatesi önce doğra');
          if (h && h.type === 'plate' && !s.ready) return this.sayTo(o, s.n < 2 ? 'Tencereye 2 doğranmış domates' : 'Çorba daha pişiyor');
          if (h && h.type === 'plate') return this.sayTo(o, 'Çorba için boş tabak lazım');
          if (!h) return this.sayTo(o, s.ready ? 'Çorbayı tabakla al' : 'Tencereye 2 doğranmış domates');
          return this.sayTo(o, 'Tencereye domates girer');
        }
      }
      const it = s.item;
      if (!h) {
        if (it) take();
        return;
      }
      if (h.type === 'plate' && it && it.type === 'ing') {
        if (canAdd(h, it, menu)) { h.items.push(it); it.by.forEach((b) => h.by.add(b)); h.by.add(slot); s.item = null; A.play('place', { p: 1.2 }); this.afterPlate(o, h); }
        else this.sayTo(o, isReady(it) ? 'Tabağa uymuyor' : this.notReadyMsg(it));
        return;
      }
      if (h.type === 'ing' && it && it.type === 'plate') {
        if (canAdd(it, h, menu)) { it.items.push(h); h.by.forEach((b) => it.by.add(b)); it.by.add(slot); o.hold = null; A.play('place', { p: 1.2 }); this.afterPlate(o, it); }
        else this.sayTo(o, isReady(h) ? 'Tabağa uymuyor' : this.notReadyMsg(h));
        return;
      }
      if (it) return this.sayTo(o, 'Burası dolu');
      if (s.type === 'board') {
        if (h.type === 'ing' && ING[h.kind].chop && h.state === 'raw') return put(h);
        return this.sayTo(o, h.type === 'ing' && ING[h.kind].chop ? 'Bu zaten doğrandı' : 'Tahtaya doğranacak malzeme konur');
      }
      if (s.type === 'stove') {
        if (h.type === 'ing' && ING[h.kind].cook) { put(h); A.play('sizzleIn'); return; }
        return this.sayTo(o, 'Ocağa köfte ya da balık konur');
      }
      if (s.type === 'fryer') {
        if (h.type === 'ing' && h.kind === 'potato' && h.state !== 'raw') { put(h); A.play('sizzleIn'); return; }
        return this.sayTo(o, h.type === 'ing' && h.kind === 'potato' ? 'Patatesi önce doğra' : 'Fritöze doğranmış patates girer');
      }
      if (h.type === 'dirty') return this.sayTo(o, 'Kirli tabak tezgaha konmaz');
      put(h);
      if (s.type === 'pass' && h.type === 'plate') {
        const r = matchRecipe(h, menu);
        if (r) {
          A.play('ding');
          FX.float(r.n + ' hazır', tc(s.x), OY + s.y * TS - 20, { color: '#ffc83d', size: 24 });
          if (!h.passed) { h.passed = true; this.giveSet(h.by, 6); }
        }
      }
    }
    notReadyMsg(it) {
      const d = ING[it.kind];
      if (it.state === 'burnt') return 'Yanmış, çöpe at';
      if (d.fry && it.state === 'raw') return 'Önce doğra, sonra kızart';
      if (d.fry) return 'Fritözde kızart';
      if (d.chop) return 'Önce doğra';
      if (d.cook) return 'Önce pişir';
      return 'Hazır değil';
    }
    afterPlate(o, pl) {
      if (matchRecipe(pl, this.menu)) { A.play('sparkle'); this.stats[o.p.slot].cooked++; }
    }
    changeRole(o) {
      if (o.hold) return this.sayTo(o, 'Önce elindekini bırak');
      if (o.lead) return this.sayTo(o, 'Önce müşterileri oturt');
      o.changeT = 0.5;
      o.role = o.role === 'chef' ? 'waiter' : 'chef';
      A.play('poof');
      FX.burst(o.x, o.y - 40, { n: 18, color: ['#ffffff', '#e8e4da', o.p.color], speed: [60, 200], size: 9, life: [0.3, 0.6] });
      FX.float(o.role === 'chef' ? 'Aşçı' : 'Garson', o.x, o.y - 130, { color: '#f4ecdc', size: 26 });
    }
    tableAct(o, tb) {
      if (o.role !== 'waiter') return this.sayTo(o, 'Salon işi garsonun');
      const gr = tb.group;
      const h = o.hold;
      if (o.lead) {
        const lg = o.lead;
        if (gr) return this.sayTo(o, 'Bu masa dolu');
        if (tb.dirty || tb.coins) return this.sayTo(o, 'Önce masayı topla');
        if (tb.seats < lg.members.length) return this.sayTo(o, 'Bu masa küçük kalır');
        lg.state = 'seating'; lg.table = tb; tb.group = lg; o.lead = null; lg.leader = null;
        const order = U.shuffle(tb.chairs.map((c, i) => i)).slice(0, lg.members.length);
        lg.members.forEach((m, i) => { m.seat = order[i]; m.path = null; m.state = 'toSeat'; });
        this.give(o.p.slot, 4);
        A.play('select');
        return;
      }
      if (tb.coins) {
        const v = tb.coins;
        this.money += v; this.dayStats.income += v;
        this.give(o.p.slot, Math.round(v / 12));
        FX.float('+' + this.fmt(v), tb.cx, tb.cy - 60, { color: '#ffc83d', size: 34 });
        FX.burst(tb.cx, tb.cy - 20, { n: 14, color: ['#ffd04a', '#e6a414'], speed: [80, 260], size: 7, shape: 'star' });
        tb.coins = 0;
        A.play('cash');
        return;
      }
      if (gr && gr.state === 'order') {
        gr.state = 'wait';
        gr.pat = Math.min(1, gr.pat + 0.3);
        this.tickets.push({ id: ++this.ticketId, group: gr, table: tb, t: 0 });
        this.give(o.p.slot, 3);
        A.play('page');
        FX.float('Sipariş alındı', tb.cx, tb.cy - 70, { color: '#f4ecdc', size: 24 });
        return;
      }
      if (gr && gr.state === 'wait' && h) {
        if (h.type === 'plate') {
          const r = matchRecipe(h, this.menu);
          const m = r && gr.members.find((mm) => mm.food === r.id && !mm.gotFood);
          if (!m) return this.sayTo(o, r ? 'Bu masa bunu istemedi' : 'Tabak eksik');
          m.gotFood = true; m.eatT = 0;
          tb.served.push({ seat: m.seat, food: r.id, member: m });
          o.hold = null;
          this.giveSet(h.by, 8);
          this.give(o.p.slot, 6);
          this.stats[o.p.slot].served++;
          gr.pat = Math.min(1, gr.pat + 0.15);
          A.play('yum', { p: 1.1 });
          FX.burst(tb.cx, tb.cy - 30, { n: 10, color: ['#ffffff', '#ffc83d'], speed: [50, 160], size: 6, shape: 'star' });
          return;
        }
        if (h.type === 'glass') {
          if (!h.kind || h.fill < 1) return this.sayTo(o, 'Bardak boş');
          const m = gr.members.find((mm) => mm.drink === h.kind && !mm.gotDrink);
          if (!m) return this.sayTo(o, 'Bu içeceği isteyen yok');
          m.gotDrink = true;
          tb.served.push({ seat: m.seat, drink: h.kind, member: m });
          o.hold = null;
          this.give(o.p.slot, 5);
          if (h.by != null && h.by !== o.p.slot) this.give(h.by, 2);
          A.play('clink');
          return;
        }
        if (h.type === 'dirty') return this.sayTo(o, 'Elinde kirli tabak var');
      }
      if (!gr && tb.dirty) {
        if (!h) { o.hold = { type: 'dirty', n: tb.dirty }; this.give(o.p.slot, tb.dirty * 2); tb.dirty = 0; A.play('clink'); return; }
        if (h.type === 'dirty' && h.n < 8) { const k = Math.min(tb.dirty, 8 - h.n); h.n += k; tb.dirty -= k; this.give(o.p.slot, k * 2); A.play('clink'); return; }
        return this.sayTo(o, 'Ellerin dolu');
      }
      if (gr && gr.state === 'menu') return this.sayTo(o, 'Menüye bakıyorlar');
      if (gr && gr.state === 'seating') return this.sayTo(o, 'Yerleşiyorlar');
      if (gr && gr.state === 'wait' && !h) return this.sayTo(o, 'Yemeklerini bekliyorlar');
      if (!gr && !h) return this.sayTo(o, 'Kapıda bekleyen yoksa masa boş kalır');
    }
    tryLead(o) {
      if (o.role !== 'waiter' || o.lead || o.hold) return false;
      for (const gr of this.groups) {
        if (gr.state !== 'queue' && gr.state !== 'arrive') continue;
        const m = gr.members[0];
        if (Math.hypot(m.x - o.x, m.y - o.y) < TS * 1.6) {
          gr.state = 'follow'; gr.leader = o; o.lead = gr;
          gr.members.forEach((mm) => (mm.path = null));
          A.play('confirm');
          FX.float('Buyurun', m.x, m.y - 110, { color: '#f4ecdc', size: 24 });
          return true;
        }
      }
      return false;
    }
    work(o, dt) {
      const tg = this.findTarget(o);
      o.working = false;
      if (!tg || tg.kind !== 'st') { o.work = 0; return; }
      const s = tg.s;
      if (s.type === 'board' && s.item && s.item.type === 'ing' && s.item.state === 'raw' && ING[s.item.kind].chop) {
        if (o.role !== 'chef') return this.sayTo(o, 'Bunun için önlük lazım');
        if (o.hold) return this.sayTo(o, 'Doğramak için ellerin boş olmalı');
        o.working = true;
        s.item.prog += (dt * this.mods.chop) / CHOP_T;
        s.item.by.add(o.p.slot);
        o.work += dt;
        if (o.work > 0.16) {
          o.work = 0;
          A.play('chop', { pan: this.pan(o), p: U.rand(0.92, 1.1) });
          const k = s.item.kind;
          FX.burst(tc(s.x), OY + s.y * TS - 6, { n: 2, color: k === 'tomato' ? ['#e8443a', '#ff7a64'] : k === 'potato' ? ['#f6e3a6'] : ['#62c35a', '#9bd86a'], speed: [40, 120], size: 4, life: [0.2, 0.4], g: 300 });
        }
        if (s.item.prog >= 1) { s.item.state = 'chopped'; s.item.prog = 0; this.give(o.p.slot, 3); A.play('pop', { p: 1.3 }); }
      } else if (s.type === 'sink' && s.dirty > 0) {
        if (o.role !== 'chef') return this.sayTo(o, 'Bunun için önlük lazım');
        if (o.hold) return this.sayTo(o, 'Yıkamak için ellerin boş olmalı');
        o.working = true;
        s.prog += (dt * this.mods.wash) / WASH_T;
        o.work += dt;
        if (o.work > 0.3) { o.work = 0; A.play('wash'); FX.burst(tc(s.x) + 6, OY + s.y * TS + 10, { n: 3, color: ['#ffffff', '#cfefff'], speed: [20, 80], size: 6, life: [0.3, 0.6], g: -40 }); }
        if (s.prog >= 1) {
          s.prog = 0; s.dirty--;
          let r = this.racks[0];
          for (const q of this.racks) if (q.clean < r.clean) r = q;
          r.clean++;
          this.give(o.p.slot, 3);
          this.stats[o.p.slot].washed++;
          A.play('clink', { p: 1.2 });
        }
      }
    }
    updateStations(dt) {
      let fry = 0;
      for (const s of this.stations) {
        const it = s.item;
        if (s.type === 'stove' && it && it.type === 'ing' && ING[it.kind].cook) {
          fry++;
          it.cook += dt * this.mods.cook;
          if (it.state === 'raw' && it.cook >= COOK_T) { it.state = 'cooked'; A.play('ding', { p: 0.8 }); }
          if (it.state === 'cooked' && it.cook >= BURN_T) { it.state = 'burnt'; A.play('wrong'); }
          if (it.cook > BURN_T * 0.8 && Math.random() < dt * 6) FX.burst(tc(s.x), OY + s.y * TS - 20, { n: 1, color: ['rgba(70,70,80,0.6)', 'rgba(120,120,130,0.5)'], speed: [10, 30], size: 14, size2: 26, life: [0.8, 1.4], g: -60 });
        } else if (s.type === 'fryer' && it && it.type === 'ing' && it.kind === 'potato' && it.state !== 'raw') {
          fry++;
          it.cook += dt * this.mods.cook;
          if (it.state === 'chopped' && it.cook >= FRY_T) { it.state = 'cooked'; A.play('ding', { p: 0.9 }); }
          if (it.state === 'cooked' && it.cook >= FRY_BURN) { it.state = 'burnt'; A.play('wrong'); }
          if (Math.random() < dt * 5) FX.burst(tc(s.x) + U.rand(-18, 18), OY + s.y * TS - 14, { n: 1, color: ['rgba(255,240,200,0.7)'], speed: [5, 20], size: 3, life: [0.3, 0.6], g: -30 });
        } else if (s.type === 'pot' && s.n >= 2 && !s.ready) {
          s.cook += dt * this.mods.cook;
          if (s.cook >= SOUP_T) { s.ready = true; A.play('ding', { p: 1.1 }); }
          if (Math.random() < dt * 3) A.play('bubble', { gap: 0.2 });
          if (Math.random() < dt * 4) FX.burst(tc(s.x) + U.rand(-14, 14), OY + s.y * TS - 30, { n: 1, color: ['rgba(255,255,255,0.7)'], speed: [10, 30], size: 6, life: [0.4, 0.8], g: -50 });
        } else if ((s.type === 'ayran' || s.type === 'lemon') && it && it.fill < 1) {
          it.fill = Math.min(1, it.fill + dt / POUR_T);
          if (it.fill >= 1) A.play('pop', { p: 1.4 });
        }
      }
      A.ambient('fry', fry ? Math.min(0.3, 0.1 + fry * 0.07) : 0, 0.3);
      let seated = 0;
      for (const g of this.groups) if (g.table && g.state !== 'leave' && g.state !== 'angry') seated += g.members.length;
      A.ambient('chatter', Math.min(0.26, 0.03 + seated * 0.03), 1);
    }

    // Yalnızca geliştirici ekran görüntüleri için: dolu bir servis anı kurar
    devStage() {
      this.day = Math.min(this.days, 3);
      this.phase = 'service';
      this.dayT = 96;
      this.spawnT = 999;
      this.money = 640;
      this.rep = 3.5;
      const menu = this.menu;
      const seat = (ti, n, state, foods) => {
        this.spawnGroup();
        const gr = this.groups[this.groups.length - 1];
        gr.members.length = Math.min(n, gr.members.length) || 1;
        while (gr.members.length < n) gr.members.push(Object.assign({}, gr.members[0], { look: { sp: U.pick(['cat', 'dog', 'bear', 'mouse']), hat: 'none', color: '#c47f5a' }, anim: { dir: 'down' }, seed: Math.random() * 9 }));
        const tb = this.tables[ti];
        gr.table = tb; tb.group = gr; gr.state = state; gr.pat = U.rand(0.35, 0.95);
        gr.members.forEach((m, i) => {
          m.seat = i; m.state = 'seated'; m.food = (foods && foods[i]) || U.pick(menu).id;
          const ch = tb.chairs[i]; m.x = tc(ch.x); m.y = tr(ch.y); m.anim = { dir: ch.face };
        });
        return gr;
      };
      const g1 = seat(0, 2, 'wait', ['burger', 'salad']);
      g1.members[0].gotFood = true; g1.members[0].eatT = 2; g1.members[1].drink = 'ayran';
      g1.table.served.push({ seat: 0, food: 'burger', member: g1.members[0] });
      this.tickets.push({ id: ++this.ticketId, group: g1, table: g1.table, t: 0 });
      seat(1, 2, 'order');
      const g3 = seat(2, 1, 'menu'); g3.menuT = 99;
      const g6 = seat(5, 4, 'wait', ['cburger', 'soup', 'fries', 'salad']);
      g6.members[1].gotFood = true; g6.members[1].eatT = 1; g6.members[2].drink = 'lemon'; g6.members[2].gotDrink = true; g6.pat = 0.22;
      g6.table.served.push({ seat: 1, food: 'soup', member: g6.members[1] }, { seat: 2, drink: 'lemon', member: g6.members[2] });
      this.tickets.push({ id: ++this.ticketId, group: g6, table: g6.table, t: 0 });
      this.tables[3].dirty = 2; this.tables[3].coins = 135;
      for (let i = 0; i < 2; i++) {
        this.spawnGroup();
        const gr = this.groups[this.groups.length - 1];
        const qs = QUEUE[i];
        gr.state = 'queue';
        gr.members.forEach((m, k) => { m.x = tc(qs[0]) + (k % 2 ? 20 : -16); m.y = tr(qs[1] - (k > 1 ? 1 : 0)); m.anim.dir = 'up'; });
      }
      const at = (x, y) => this.st[y][x];
      at(4, 4).item = Object.assign(newIng('tomato', 0), { prog: 0.55 });
      at(6, 4).item = Object.assign(newIng('lettuce', 1), { state: 'chopped' });
      at(9, 0).item = Object.assign(newIng('meat', 0), { state: 'cooked', cook: 12 });
      at(10, 0).item = Object.assign(newIng('fish', 0), { cook: 3 });
      at(11, 0).item = Object.assign(newIng('potato', 1), { state: 'cooked', cook: 6 });
      const pot = at(0, 2); pot.n = 2; pot.cook = 4;
      const pot2 = at(0, 3); pot2.n = 2; pot2.ready = true;
      const sal = newPlate(); sal.items.push(Object.assign(newIng('lettuce'), { state: 'chopped' }), Object.assign(newIng('tomato'), { state: 'chopped' }));
      at(12, 2).item = sal;
      const bur = newPlate(); bur.items.push(newIng('bun'), Object.assign(newIng('meat'), { state: 'cooked' }), newIng('cheese'));
      at(3, 5).item = bur;
      const fr = newPlate(); fr.items.push(Object.assign(newIng('potato'), { state: 'cooked' }));
      at(5, 8).item = fr;
      at(4, 8).item = newIng('fish');
      at(15, 0).item = { type: 'glass', kind: 'ayran', fill: 0.6 };
      at(0, 5).dirty = 3; at(0, 6).dirty = 0;
      at(12, 6).dirty = 2;
      const P = this.players;
      const place = (o, x, y, dir, role) => { o.x = x; o.y = y; o.anim.dir = dir; o.fx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0; o.fy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0; if (role) o.role = role; };
      if (P[0]) { place(P[0], tc(4), tr(3) + 8, 'down', 'chef'); P[0].working = true; }
      if (P[1]) { place(P[1], tc(10), tr(2), 'up', 'chef'); const pl = newPlate(); pl.items.push(newIng('bun'), Object.assign(newIng('meat'), { state: 'cooked' })); P[1].hold = pl; }
      if (P[2]) { place(P[2], tc(17), tr(5), 'right', 'waiter'); P[2].hold = { type: 'glass', kind: 'lemon', fill: 1 }; }
      if (P[3]) {
        place(P[3], tc(20), tr(9) + 10, 'left', 'waiter');
        const gr = this.groups[this.groups.length - 1];
        gr.state = 'follow'; gr.leader = P[3]; P[3].lead = gr;
        gr.members.forEach((m, k) => { m.x = tc(21 + k); m.y = tr(10); m.anim.dir = 'left'; });
      }
      for (const o of this.players) o.target = this.findTarget(o);
      this.devFrozen = true;
    }

    idle(dt) { this.gt += dt; }
    update(dt) {
      this.gt += dt;
      if (this.over) {
        this.endT -= dt;
        this.updateGroups(dt);
        for (const o of this.players) C.step(o.anim, 0, 0, dt, 320);
        if (this.endT <= 0 && !this.sent) { this.sent = true; this.ctx.end(this.result); }
        return;
      }
      this.phaseT += dt;
      if (this.phase === 'intro') {
        if (this.phaseT > 2.6) this.phase = 'service';
      } else if (this.phase === 'service') {
        this.dayT -= dt;
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.dayT > 30) {
          const np = this.players.length;
          const iv = (34 / (0.55 + 0.3 * np)) * (1 - 0.06 * (this.day - 1));
          this.spawnT = this.spawnGroup() ? iv * U.rand(0.8, 1.2) : 3;
        }
        if (this.dayT <= 0) { this.dayT = 0; this.endDay(); return; }
      } else if (this.phase === 'summary') {
        this.updateGroups(dt);
        for (const o of this.players) C.step(o.anim, 0, 0, dt, 320);
        if (this.phaseT > 1.4) {
          for (const o of this.players) {
            const c = o.p.in;
            if (c.nav === 'left') { this.pick = (this.pick + this.offer.length - 1) % Math.max(1, this.offer.length); A.play('nav'); }
            if (c.nav === 'right') { this.pick = (this.pick + 1) % Math.max(1, this.offer.length); A.play('nav'); }
            if (c.pressed('a')) {
              if (this.offer.length) this.applyUpgrade(this.offer[this.pick]);
              this.startDay();
              return;
            }
          }
        }
        return;
      }
      for (const o of this.players) {
        o.sayT -= dt; o.sayCD -= dt;
        if (o.changeT > 0) o.changeT -= dt;
        this.move(o, dt);
        const c = o.p.in;
        if (c.pressed('a') && o.changeT <= 0 && !this.tryLead(o)) this.interact(o);
        if (c.down('b')) this.work(o, dt);
        else { o.work = 0; o.working = false; }
        o.target = this.findTarget(o);
      }
      this.updateStations(dt);
      this.updateGroups(dt);
      for (const t of this.tickets) t.t += dt;
      if (this.tickets.length) this.tickets = this.tickets.filter((t) => t.group.state === 'wait' && t.group.members.some((m) => !m.gotFood));
    }

    // ---------- çizim ----------
    // istasyonun üstündeki değişken içerik (gövde satır katmanında hazır)
    drawStation(g, s) {
      const x0 = OX + s.x * TS, y0 = OY + s.y * TS;
      const bh = BH[s.type] || 22;
      const cx = x0 + TS / 2, cy = y0 + TS / 2 - bh;
      if (s.type === 'rack') {
        for (let i = 0; i < Math.min(s.clean, 6); i++) { E(g, cx, cy + 14 - i * 6, 26, 17); fl(g, '#fbf8f2'); st(g, 2.2); }
        if (s.clean > 6) FX.text(g, '×' + s.clean, cx + 24, cy - 22, 18, '#f4ecdc', { stroke: INK, sw: 4, shadow: false });
      } else if (s.type === 'sink') {
        if (s.dirty) { dirtyStack(g, cx, cy + 4, 40, s.dirty); FX.text(g, String(s.dirty), cx + 26, cy - 20, 18, '#f4ecdc', { stroke: INK, sw: 4, shadow: false }); }
      } else if (s.type === 'return') {
        if (s.dirty) { dirtyStack(g, cx, cy + 4, 42, s.dirty); FX.text(g, String(s.dirty), cx + 26, cy - 20, 18, '#f4ecdc', { stroke: INK, sw: 4, shadow: false }); }
      } else if (s.type === 'pot') {
        const bub = s.n >= 2 && !s.ready ? Math.sin(this.gt * 10) * 1.5 : 0;
        FX.rr(g, cx - 24, cy - 18, 48, 34, 10); fl(g, '#9aa3b8'); st(g, 3);
        E(g, cx, cy - 18, 24, 9); fl(g, s.n ? (s.ready ? '#e0552f' : '#ee8a5c') : '#5b6274'); st(g, 2.5);
        if (s.n && !s.ready) for (let i = 0; i < s.n; i++) { E(g, cx - 8 + i * 14, cy - 18 + bub, 5, 3); fl(g, '#ff9a85'); }
        FX.rr(g, cx - 32, cy - 10, 10, 6, 3); fl(g, '#6e778c'); st(g, 2);
        FX.rr(g, cx + 22, cy - 10, 10, 6, 3); fl(g, '#6e778c'); st(g, 2);
      } else if (s.item) {
        const yy = s.type === 'ayran' || s.type === 'lemon' ? cy + 6 : cy;
        drawItem(g, s.item, cx, yy, s.type === 'stove' ? 40 : 46, this.menu);
      }
    }
    progressBars(g) {
      for (const s of this.stations) {
        const x0 = OX + s.x * TS, y0 = OY + s.y * TS, bh = BH[s.type] || 22;
        const cx = x0 + TS / 2, top = s.y === 0 ? y0 + TS - 2 : y0 - bh - 14;
        const it = s.item;
        if (s.type === 'board' && it && it.prog > 0 && it.state === 'raw') this.bar(g, cx, top, it.prog, '#2fbf71');
        else if (s.type === 'stove' && it && it.type === 'ing' && ING[it.kind].cook) {
          if (it.state === 'raw') this.bar(g, cx, top, it.cook / COOK_T, '#ffc83d');
          else if (it.state === 'cooked' && it.cook > BURN_T * 0.62) this.warn(g, cx, top - 6, (it.cook - BURN_T * 0.62) / (BURN_T * 0.38));
        } else if (s.type === 'fryer' && it && it.kind === 'potato' && it.state !== 'raw') {
          if (it.state === 'chopped') this.bar(g, cx, top, it.cook / FRY_T, '#ffc83d');
          else if (it.state === 'cooked' && it.cook > FRY_BURN * 0.66) this.warn(g, cx, top - 6, (it.cook - FRY_BURN * 0.66) / (FRY_BURN * 0.34));
        } else if (s.type === 'pot' && s.n > 0) {
          if (s.n < 2) this.pill(g, cx, top - 14, s.n + '/2');
          else if (!s.ready) this.bar(g, cx, top - 20, s.cook / SOUP_T, '#ffc83d');
          else this.pill(g, cx, top - 14, 'Hazır', '#2fbf71');
        } else if (s.type === 'sink' && s.prog > 0) this.bar(g, cx, top, s.prog, '#3d7bff');
        else if ((s.type === 'ayran' || s.type === 'lemon') && it && it.fill < 1) this.bar(g, cx, top - 6, it.fill, '#3d7bff');
      }
    }
    bar(g, x, y, f, col) {
      FX.rr(g, x - 30, y, 60, 12, 6); g.fillStyle = INK; g.fill();
      FX.rr(g, x - 27, y + 3, Math.max(0.5, 54 * U.clamp(f, 0, 1)), 6, 3); g.fillStyle = col; g.fill();
    }
    warn(g, x, y, k) {
      g.save();
      g.globalAlpha = Math.sin(this.gt * (10 + k * 14)) > 0 ? 1 : 0.55;
      FG.Art.warning(g, x, y, 30);
      g.restore();
    }
    pill(g, x, y, text, col) {
      g.font = FX.font(18, 700, true);
      const w = g.measureText(text).width + 18;
      FX.rr(g, x - w / 2, y - 13, w, 26, 13); g.fillStyle = col || INK; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
      FX.text(g, text, x, y, 18, col ? INK : '#f4ecdc', { body: true, weight: 700, shadow: false });
    }
    drawTable(g, tb) {
      const x0 = OX + tb.tiles[0][0] * TS, y0 = OY + tb.y * TS, w = tb.tiles.length * TS;
      const bh = BH.table;
      g.fillStyle = 'rgba(30,15,5,0.25)';
      E(g, x0 + w / 2, y0 + TS - 6, w * 0.42, 10); g.fill();
      block(g, x0 + 6, y0 + 4, w - 12, TS - 10, bh, '#f7f1e6', '#d9cfbe', 3);
      g.save();
      g.beginPath(); g.rect(x0 + 7.5, y0 + 5.5 - bh, w - 15, TS - 13); g.clip();
      g.fillStyle = 'rgba(214,64,58,0.16)';
      for (let i = 0; i < w; i += 16) g.fillRect(x0 + 6 + i, y0 - bh, 8, TS);
      for (let j = 0; j < TS; j += 16) g.fillRect(x0, y0 + 4 - bh + j, w, 8);
      g.restore();
      const ty = y0 + TS / 2 - bh;
      for (const sv of tb.served) {
        const ch = tb.chairs[sv.seat];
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
          glass(g, gx, py - 8, 26, sv.drink, sv.member.done ? 0.3 : 1);
        }
      }
      if (tb.dirty && !tb.group) dirtyStack(g, x0 + w / 2 - 12, ty + 6, 32, tb.dirty);
      if (tb.coins) for (let i = 0; i < Math.min(5, 2 + Math.floor(tb.coins / 70)); i++) FG.Art.coin(g, x0 + w / 2 + 14 + (i % 3) * 8, ty + 8 - Math.floor(i / 3) * 8, 20);
      FX.rr(g, x0 + w / 2 - 15, y0 + TS - 18, 30, 20, 7); g.fillStyle = INK; g.fill();
      FX.text(g, String(tb.n), x0 + w / 2, y0 + TS - 8, 16, '#ffc83d', { shadow: false });
    }
    drawChair(g, c) {
      const cx = tc(c.x), cy = tr(c.y);
      g.fillStyle = 'rgba(30,15,5,0.2)';
      E(g, cx, cy + 20, 20, 7); g.fill();
      FX.rr(g, cx - 18, cy - 6, 36, 26, 6); fl(g, '#9a5e34'); st(g, 2.5);
      if (c.face === 'right') { FX.rr(g, cx - 24, cy - 30, 10, 46, 4); fl(g, '#7c4726'); st(g, 2.5); }
      else if (c.face === 'left') { FX.rr(g, cx + 14, cy - 30, 10, 46, 4); fl(g, '#7c4726'); st(g, 2.5); }
      else if (c.face === 'down') { FX.rr(g, cx - 18, cy - 30, 36, 12, 4); fl(g, '#7c4726'); st(g, 2.5); }
    }
    custPos(gr, m) {
      if (m.state === 'seated' && gr.table) {
        const ch = gr.table.chairs[m.seat];
        return [tc(ch.x) + (ch.face === 'right' ? 4 : ch.face === 'left' ? -4 : 0), tr(ch.y) + (ch.face === 'up' ? 14 : ch.face === 'down' ? 4 : 8), ch];
      }
      return [m.x, m.y, null];
    }
    drawCust(g, gr, m) {
      const [x, y, ch] = this.custPos(gr, m);
      const angry = gr.state === 'angry' || (gr.pat < 0.3 && gr.state !== 'leave');
      const eating = m.gotFood && !m.done && gr.state === 'wait';
      const expr = angry ? 'angry' : eating || gr.state === 'leave' ? 'happy' : gr.pat < 0.55 ? 'focus' : 'idle';
      const o = C.opts(m.anim, { expr, seed: m.seed });
      if (ch) { o.dir = ch.face; o.moving = 0; o.squash = 0.94; o.turn = 0; }
      if (gr.state === 'order' && ch) o.wave = true;
      if (eating) o.squash = 0.93 + Math.abs(Math.sin(this.gt * 8 + m.seed)) * 0.04;
      C.draw(g, x, y, 64, m.look, o);
      if (angry && Math.random() < 0.06) FX.burst(x + U.rand(-12, 12), y - 72, { n: 1, color: ['rgba(255,255,255,0.8)'], speed: [20, 50], size: 6, size2: 12, life: [0.4, 0.7], g: -80 });
    }
    drawPlayer(g, o) {
      const it = o.hold;
      const menu = this.menu;
      const opts = C.opts(o.anim, {
        outfit: o.role === 'chef' ? 'chef' : 'waiter',
        carry: !!it,
        expr: o.working ? 'focus' : o.changeT > 0 ? 'happy' : undefined,
        hold: it ? (gg, u) => drawItem(gg, it, 0, 8 * u, 46 * u, menu) : null,
        seed: o.p.slot * 1.7,
      });
      if (o.working) opts.squash = 1 + Math.sin(this.gt * 26) * 0.03;
      if (o.changeT > 0) opts.turn = 1 - o.changeT / 0.5;
      C.draw(g, o.x, o.y, 74, o.p.look, opts);
    }
    drawTargets(g) {
      for (const o of this.players) {
        const tg = o.target;
        if (!tg) continue;
        let x0, y0, w = TS, h = TS, bh;
        if (tg.kind === 'table') {
          if (o.role !== 'waiter') continue;
          const tb = tg.t;
          x0 = OX + tb.tiles[0][0] * TS + 6; y0 = OY + tb.y * TS + 4; w = tb.tiles.length * TS - 12; h = TS - 10; bh = BH.table;
        } else {
          x0 = OX + tg.x * TS; y0 = OY + tg.y * TS; bh = BH[tg.s.type] || 22;
        }
        g.save();
        g.strokeStyle = o.p.color;
        g.lineWidth = 4;
        g.globalAlpha = 0.7 + 0.3 * Math.sin(this.gt * 6);
        FX.rr(g, x0 + 3, y0 - bh + 3, w - 6, h - 6, 8);
        g.stroke();
        g.restore();
      }
    }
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
    }
    moodColor(p) { return p > 0.55 ? '#2fbf71' : p > 0.28 ? '#ffc83d' : '#ff5b4a'; }
    drawGroupUI(g, gr) {
      const m0 = gr.members[0];
      let x = m0.x, y = m0.y - 100;
      const atTable = gr.table && (gr.state === 'menu' || gr.state === 'order' || gr.state === 'wait');
      if (atTable) { x = gr.table.cx; y = gr.table.cy - 70; }
      if (gr.state === 'follow') y = m0.y - 84;
      else if (gr.state === 'queue' || gr.state === 'arrive') {
        this.bubble(g, x, y, 70, 44);
        C.drawPortrait(g, m0.look, x - 14, y - 22, 14, { bg: false });
        FX.text(g, '×' + gr.members.length, x + 16, y - 21, 22, INK, { shadow: false });
      } else if (gr.state === 'menu') {
        this.bubble(g, x, y, 56, 44);
        FG.Art.book(g, x, y - 22, 30);
      } else if (gr.state === 'order') {
        const k = 1 + Math.sin(this.gt * 8) * 0.06;
        g.save(); g.translate(x, y); g.scale(k, k);
        this.bubble(g, 0, 0, 100, 44, '#ffc83d');
        FX.text(g, 'Sipariş', 0, -22, 22, INK, { body: true, weight: 800, shadow: false });
        g.restore();
      } else if (gr.state === 'wait') {
        const need = [];
        gr.members.forEach((m) => { if (!m.gotFood) need.push(m.food); if (m.drink && !m.gotDrink) need.push(m.drink); });
        if (!need.length) return;
        const w = need.length * 42 + 14;
        this.bubble(g, x, y, w, 52);
        need.forEach((id, i) => dishIcon(g, id, x - w / 2 + 28 + i * 42, y - 26, 36));
      }
      if (gr.state !== 'menu') {
        const bw = 66, by = y + 18;
        FX.rr(g, x - bw / 2, by, bw, 10, 5); g.fillStyle = INK; g.fill();
        FX.rr(g, x - bw / 2 + 2, by + 2, Math.max(0.5, (bw - 4) * U.clamp(gr.pat, 0, 1)), 6, 3); g.fillStyle = this.moodColor(gr.pat); g.fill();
      }
    }
    drawHUD(g) {
      g.fillStyle = 'rgba(16,18,30,0.95)';
      g.fillRect(0, 0, W, 96);
      g.fillStyle = 'rgba(244,236,220,0.08)';
      g.fillRect(0, 95, W, 2);
      if (!this.tickets.length) FX.text(g, 'Sipariş fişleri burada belirir', 30, 48, 22, 'rgba(244,236,220,0.35)', { align: 'left', body: true, weight: 600, shadow: false });
      const tk = this.tickets.slice(-8);
      tk.forEach((t, i) => {
        const x = 24 + i * 146, y = 10, w = 136, h = 78;
        const gr = t.group;
        g.save();
        g.translate(x, y);
        FX.rr(g, 0, 0, w, h, 8); g.fillStyle = '#fbf8f2'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        FX.rr(g, 0, 0, w, 22, 8); g.fillStyle = this.moodColor(gr.pat); g.fill(); g.stroke();
        FX.text(g, 'Masa ' + t.table.n, w / 2, 12, 16, INK, { body: true, weight: 800, shadow: false });
        const n = gr.members.length, step = n > 3 ? 30 : 36;
        gr.members.forEach((m, k) => {
          const ix = w / 2 - ((n - 1) * step) / 2 + k * step, iy = 51;
          g.save();
          if (m.gotFood) g.globalAlpha = 0.3;
          dishIcon(g, m.food, ix, iy, n > 3 ? 28 : 32);
          g.restore();
          if (m.gotFood) FG.Icons.draw(g, 'check', ix, iy, 22, '#2fbf71', 3.5);
        });
        g.restore();
      });
      const rx = 1250;
      FX.text(g, 'Gün ' + this.day + '/' + this.days, rx, 28, 24, 'rgba(244,236,220,0.7)', { align: 'left', body: true, weight: 700, shadow: false });
      const low = this.phase === 'service' && this.dayT < 30;
      FX.text(g, U.fmtTime(this.dayT), rx, 64, 40, low && Math.sin(this.gt * 8) > 0 ? '#ff5b4a' : '#f4ecdc', { align: 'left', shadow: false });
      FG.Art.coin(g, rx + 200, 48, 40);
      FX.text(g, this.fmt(this.money), rx + 230, 50, 40, '#ffc83d', { align: 'left', shadow: false });
      for (let i = 0; i < 5; i++) {
        const f = U.clamp(this.rep - i, 0, 1);
        const sx = rx + 480 + i * 34;
        g.save(); g.globalAlpha = 0.22; FG.Art.star(g, sx, 48, 32); g.restore();
        if (f > 0) { g.save(); g.beginPath(); g.rect(sx - 17, 30, 34 * f, 40); g.clip(); FG.Art.star(g, sx, 48, 32); g.restore(); }
      }
    }
    drawSummary(g) {
      const k = U.ease.outBack(U.clamp(this.phaseT * 2.2, 0, 1));
      g.save();
      g.fillStyle = 'rgba(12,14,26,' + 0.7 * Math.min(1, this.phaseT * 3) + ')';
      g.fillRect(0, 0, W, H);
      g.translate(W / 2, H / 2);
      g.scale(k, k);
      const pw = 1160, ph = 700;
      FX.rr(g, -pw / 2, -ph / 2 + 12, pw, ph, 28); g.fillStyle = INK; g.fill();
      FX.rr(g, -pw / 2, -ph / 2, pw, ph, 28); g.fillStyle = '#f4ecdc'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
      FX.text(g, 'Gün ' + this.day + ' Bitti', 0, -ph / 2 + 70, 64, INK, { shadow: false });
      const ds = this.dayStats;
      [['Doyan müşteri', String(ds.served)], ['Kızgın giden', String(ds.angry)], ['Bahşiş', this.fmt(ds.tips)], ['Günün kasası', this.fmt(ds.income)]].forEach(([a, b], i) => {
        const x = -pw / 2 + 90 + i * 260;
        FX.text(g, a, x, -ph / 2 + 150, 22, 'rgba(27,30,46,0.6)', { align: 'left', body: true, weight: 700, shadow: false });
        FX.text(g, b, x, -ph / 2 + 194, 40, INK, { align: 'left', shadow: false });
      });
      if (this.offer.length) {
        FX.text(g, 'Yarın için bir geliştirme seç', 0, -ph / 2 + 270, 30, INK, { body: true, weight: 700, shadow: false });
        this.offer.forEach((u, i) => {
          const cw = 320, chh = 250, x = -cw * 1.5 - 30 + i * (cw + 30), y = -ph / 2 + 310;
          const on = i === this.pick;
          g.save();
          if (on) g.translate(0, -8 + Math.sin(this.gt * 5) * 2);
          FX.rr(g, x, y + 8, cw, chh, 20); g.fillStyle = INK; g.fill();
          FX.rr(g, x, y, cw, chh, 20); g.fillStyle = on ? '#ffc83d' : '#fffaf0'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
          FG.Art.draw(g, u.icon, x + cw / 2, y + 70, 76);
          FX.text(g, u.n, x + cw / 2, y + 148, 30, INK, { shadow: false });
          g.font = FX.font(20, 600, true);
          let line = '', ly = y + 190;
          for (const wd of u.d.split(' ')) {
            const t2 = line ? line + ' ' + wd : wd;
            if (g.measureText(t2).width > cw - 40) { FX.text(g, line, x + cw / 2, ly, 20, 'rgba(27,30,46,0.75)', { body: true, weight: 600, shadow: false }); line = wd; ly += 26; }
            else line = t2;
          }
          if (line) FX.text(g, line, x + cw / 2, ly, 20, 'rgba(27,30,46,0.75)', { body: true, weight: 600, shadow: false });
          g.restore();
        });
      } else FX.text(g, 'Tüm geliştirmeler alındı', 0, 40, 32, INK, { body: true, weight: 700, shadow: false });
      if (this.phaseT > 1.4) FX.text(g, (this.offer.length ? '◀ ▶ seç · ' : '') + 'Aksiyon ile ' + (this.day + 1) + '. güne başla', 0, ph / 2 - 40, 24, 'rgba(27,30,46,0.7)', { body: true, weight: 700, shadow: false });
      g.restore();
    }
    draw(g) {
      g.drawImage(this.floor, 0, 0);
      const L = this.drawList;
      L.length = 0;
      for (let y = 0; y < MH; y++) L.push({ y: OY + (y + 1) * TS - 1, k: 0, row: y });
      for (const tb of this.tables) {
        L.push({ y: OY + (tb.y + 1) * TS - 2, k: 1, tb });
        for (const c of tb.chairs) L.push({ y: OY + (c.y + 1) * TS - (c.face === 'up' ? 44 : 8), k: 2, c });
      }
      for (const gr of this.groups) for (const m of gr.members) {
        if (m.state === 'gone') continue;
        const [, yy, ch] = this.custPos(gr, m);
        L.push({ y: ch ? (ch.face === 'up' ? yy + 30 : ch.face === 'down' ? yy - 30 : yy) : yy, k: 3, gr, m });
      }
      for (const o of this.players) L.push({ y: o.y, k: 4, o });
      for (const [dx, dy] of DECOR) L.push({ y: OY + (dy + 1) * TS - 6, k: 5, dx, dy });
      L.sort((a, b) => a.y - b.y || a.k - b.k);
      for (const e of L) {
        if (e.k === 0) {
          const sp = this.strips[e.row];
          g.drawImage(sp.c, sp.x, sp.y);
          for (const s of this.rowSt[e.row]) this.drawStation(g, s);
        }
        else if (e.k === 1) this.drawTable(g, e.tb);
        else if (e.k === 2) this.drawChair(g, e.c);
        else if (e.k === 3) this.drawCust(g, e.gr, e.m);
        else if (e.k === 4) this.drawPlayer(g, e.o);
        else g.drawImage(plantSprite(), OX + e.dx * TS, OY + e.dy * TS - 64);
      }
      this.drawTargets(g);
      this.progressBars(g);
      FX.draw(g);
      for (const gr of this.groups) if (gr.state !== 'leave' && gr.state !== 'angry' && gr.state !== 'seating') this.drawGroupUI(g, gr);
      for (const o of this.players) {
        const top = o.y - (o.hold ? 120 : 94);
        g.font = FX.font(17, 700, true);
        const nw = g.measureText(o.p.name).width + 18;
        FX.rr(g, o.x - nw / 2, top - 12, nw, 24, 12); g.fillStyle = o.p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        FX.text(g, o.p.name, o.x, top, 17, '#ffffff', { body: true, weight: 800, stroke: INK, sw: 3, shadow: false });
        if (o.sayT > 0 && o.say) {
          g.font = FX.font(20, 700, true);
          const w = g.measureText(o.say).width + 30;
          const bx = U.clamp(o.x, w / 2 + 12, W - w / 2 - 12);
          g.save();
          g.globalAlpha = Math.min(1, o.sayT * 4);
          this.bubble(g, bx, top - 18, w, 42, null, o.x);
          FX.text(g, o.say, bx, top - 39, 20, INK, { body: true, weight: 700, shadow: false });
          g.restore();
        }
        if (o.lead) FX.text(g, 'Boş masaya götür', o.x, o.y + 22, 18, '#ffc83d', { body: true, weight: 800, stroke: INK, sw: 4, shadow: false });
      }
      this.drawHUD(g);
      if (this.phase === 'intro' && !this.over) FX.banner(g, 'Gün ' + this.day, this.introSub, '#ffc83d', this.phaseT * 1.6);
      if (this.phase === 'summary' && !this.over) this.drawSummary(g);
      if (this.over) FX.banner(g, this.closed ? 'Lokanta Kapandı' : 'Son Servis Bitti', this.result.headline, this.closed ? '#ff5b4a' : '#2fbf71', (this.endMax - this.endT) * 1.5);
    }
    destroy() { A.stopAmbient(); }
  }

  FG.Games.add({
    id: 'kitchen',
    name: 'Mutfak Kaosu',
    icon: '',
    color: '#ff8a3d',
    color2: '#7a2e12',
    tag: 'Ortak',
    desc: 'Mutfakta doğrayın, pişirin, tabaklayın. Salonda müşteriyi karşılayın, siparişi alın, yemeği sıcak götürün. Lokanta hep birlikte ayakta kalır.',
    rules: [
      'Aşçılar mutfakta çalışır: malzemeyi kasadan al, tahtada doğra, ocakta pişir, tabağa diz ve servis tezgahına koy.',
      'Garsonlar salonda çalışır: kapıda bekleyenleri masaya götür, siparişi al, yemeği ve içeceği taşı, hesabı topla.',
      'Kıyafet dolabında aşçı ile garson arasında geçiş yapılır. Önlükle salona çıkılmaz.',
      'Kirli tabaklar bulaşık penceresinden lavaboya gider. Temiz tabak biterse mutfak durur.',
      'Bekleyen müşterinin sabrı azalır. Kızgın giden müşteri lokantanın yıldızını düşürür.',
    ],
    lengths: { short: '2 gün · 5 dk', normal: '4 gün · 13 dk', long: '7 gün · 26 dk' },
    controls: [['move', 'Yürü'], ['a', 'Al / Bırak / Servis'], ['b', 'Basılı Tut: Doğra, Yıka'], ['x', 'Basılı Tut: Koş']],
    modes: { ffa: 'Lokanta ortak, sıralama kişisel katkıya göre', team: 'Lokanta ortak, takımlar katkı puanıyla yarışır' },
    minPlayers: 1,
    music: 'kitchen',
    create: (ctx) => new Kitchen(ctx),
  });
})();
