/* Mutfak Kaosu: çizimler. Yiyecekler, içecekler, istasyonlar, duvarlar, robotlar ve arayüz parçaları */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX;
  const K = FG.K, D = K.D;
  const TAU = Math.PI * 2, INK = '#1b1e2e', TS = D.TS;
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
  function plateBase(g, x, y, s) {
    const lw = LW(s);
    E(g, x + s * 0.03, y + s * 0.05, s * 0.5, s * 0.34); fl(g, 'rgba(20,20,30,0.18)');
    E(g, x, y, s * 0.5, s * 0.34); fl(g, '#fbf8f2'); st(g, lw);
    E(g, x, y, s * 0.36, s * 0.23); fl(g, '#ece6d9');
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
  function cleanSet(g, x, y, s, dirt) {
    const u = s / 46;
    g.save(); g.translate(x, y); g.scale(u, u);
    FX.rr(g, -22, -10, 16, 28, 5); fl(g, '#8fd4ff'); st(g, 2.5);
    FX.rr(g, -20, -20, 12, 11, 3); fl(g, '#ff8a3d'); st(g, 2);
    g.beginPath(); g.moveTo(-9, -17); g.lineTo(-2, -19); st(g, 3);
    const d = U.clamp(dirt || 0, 0, 1);
    const col = d < 0.34 ? '#ffd84a' : d < 0.67 ? '#d9b443' : d < 1 ? '#a89a4a' : '#7d7a45';
    g.beginPath(); g.moveTo(-2, -6); g.quadraticCurveTo(10, -14, 22, -6); g.lineTo(24, 14); g.quadraticCurveTo(10, 20, -2, 14); g.closePath(); fl(g, col); st(g, 2.5);
    g.beginPath(); g.moveTo(4, -2); g.lineTo(18, 0); g.moveTo(4, 6); g.lineTo(18, 8); st(g, 1.5, 'rgba(120,90,20,0.45)');
    if (d >= 0.67) stinkLines(g, 10, -18, 0.8, performance.now() / 1000, d >= 1 ? 1 : 0.55);
    g.restore();
  }
  function stinkLines(g, x, y, s, t, a) {
    g.save();
    g.globalAlpha = a == null ? 1 : a;
    g.lineWidth = 3 * s; g.lineCap = 'round'; g.strokeStyle = '#8bc34a';
    for (let i = 0; i < 3; i++) {
      const ox = x + (i - 1) * 12 * s, ph = t * 3 + i * 1.7;
      const k = (t * 0.9 + i * 0.33) % 1;
      g.globalAlpha = (a == null ? 1 : a) * (1 - k);
      g.beginPath();
      for (let j = 0; j <= 8; j++) {
        const yy = y - k * 26 * s - j * 3 * s;
        const xx = ox + Math.sin(ph + j * 0.9) * 4 * s;
        if (j) g.lineTo(xx, yy); else g.moveTo(xx, yy);
      }
      g.stroke();
    }
    g.restore();
  }
  function cardBox(g, x, y, s) {
    const u = s / 50;
    g.save(); g.translate(x, y); g.scale(u, u);
    FX.rr(g, -24, -18, 48, 36, 4); fl(g, '#c9955e'); st(g, 2.5);
    g.beginPath(); g.moveTo(-24, -8); g.lineTo(24, -8); st(g, 2, 'rgba(90,55,25,0.5)');
    FX.rr(g, -5, -18, 10, 36, 1); fl(g, '#e8c98f');
    g.beginPath(); g.moveTo(-14, 6); g.lineTo(-6, 6); g.moveTo(-14, 11); g.lineTo(-9, 11); st(g, 2, 'rgba(90,55,25,0.6)');
    g.restore();
  }
  // Sevimli robotlar: garson (turuncu, papyon ve tepsi), temizlik (yeşil, sprey kolu), bulaşık (mavi)
  function drawRobot(g, kind, x, y, s, t, o) {
    o = o || {};
    const u = s / 64;
    const body = kind === 'waiter' ? '#ff8a3d' : kind === 'clean' ? '#2fbf71' : '#3d7bff';
    const bob = Math.sin(t * 6) * 1.5 * (o.moving ? 1.6 : 0.6);
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.fillStyle = 'rgba(20,10,5,0.28)'; E(g, 0, 2, 24, 7); g.fill();
    // tekerler
    FX.rr(g, -20, -12, 40, 12, 6); fl(g, '#2b2f3f'); st(g, 2.5);
    for (let i = 0; i < 3; i++) { E(g, -12 + i * 12, -6, 3.5, 3.5); fl(g, '#6e778c'); }
    g.translate(0, bob);
    // gövde
    FX.rr(g, -18, -46, 36, 36, 10); fl(g, body); st(g, 3);
    FX.rr(g, -12, -40, 24, 10, 4); fl(g, 'rgba(255,255,255,0.35)');
    if (kind === 'waiter') {
      g.beginPath(); g.moveTo(0, -30); g.lineTo(-8, -35); g.lineTo(-8, -25); g.closePath(); fl(g, INK);
      g.beginPath(); g.moveTo(0, -30); g.lineTo(8, -35); g.lineTo(8, -25); g.closePath(); fl(g, INK);
      E(g, 0, -30, 2.5, 2.5); fl(g, '#ff5b4a');
    }
    // kollar
    const arm = o.work ? Math.sin(t * 18) * 6 : 0;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(-18, -32); g.lineTo(-28, -24 + arm); st(g, 5, INK);
    g.beginPath(); g.moveTo(-18, -32); g.lineTo(-28, -24 + arm); st(g, 2.5, '#cdd3dc');
    g.beginPath(); g.moveTo(18, -32); g.lineTo(28, -24 - arm); st(g, 5, INK);
    g.beginPath(); g.moveTo(18, -32); g.lineTo(28, -24 - arm); st(g, 2.5, '#cdd3dc');
    if (kind === 'clean') { FX.rr(g, 24, -36 - arm, 9, 14, 3); fl(g, '#8fd4ff'); st(g, 2); }
    // baş
    FX.rr(g, -20, -76, 40, 30, 10); fl(g, '#e9edf3'); st(g, 3);
    FX.rr(g, -15, -71, 30, 20, 6); fl(g, INK);
    const blink = (t * 0.7) % 4 < 0.12;
    const eye = kind === 'waiter' ? '#ffc83d' : kind === 'clean' ? '#7dffb0' : '#8fd4ff';
    if (blink) { g.fillStyle = eye; g.fillRect(-9, -62, 7, 2); g.fillRect(3, -62, 7, 2); }
    else { E(g, -6, -61, 3.5, 4.5); fl(g, eye); E(g, 6, -61, 3.5, 4.5); fl(g, eye); }
    if (o.happy) { g.beginPath(); g.arc(0, -57, 4, 0.2, Math.PI - 0.2); st(g, 1.8, eye); }
    // anten
    g.beginPath(); g.moveTo(0, -76); g.lineTo(0, -86); st(g, 2.5);
    E(g, 0, -88, 4, 4); fl(g, Math.sin(t * 5) > 0 ? '#ff5b4a' : '#ffc83d'); st(g, 2);
    if (o.hold) { g.translate(0, -10); o.hold(g, 1); }
    g.restore();
  }

  const NUM = new Intl.NumberFormat('tr-TR');
  const MUTED = 'rgba(27,30,46,0.6)';
  function wrapLines(g, s, maxW, size, weight) {
    g.font = FX.font(size, weight || 600, true);
    const out = [];
    let line = '';
    for (const wd of s.split(' ')) {
      const t = line ? line + ' ' + wd : wd;
      if (line && g.measureText(t).width > maxW) { out.push(line); line = wd; } else line = t;
    }
    if (line) out.push(line);
    return out;
  }
  function fitText(g, s, maxW, size, weight, body) {
    g.font = FX.font(size, weight, body);
    if (g.measureText(s).width <= maxW) return s;
    while (s.length > 1 && g.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s.trimEnd() + '…';
  }
  // beginPath çağırmayan yuvarlak dikdörtgen: tur katmanında delik açmak için
  function rrPath(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function panel(g, x, y, w, h, fill) {
    FX.rr(g, x, y + 12, w, h, 28); g.fillStyle = 'rgba(8,9,16,0.85)'; g.fill();
    FX.rr(g, x, y, w, h, 28); g.fillStyle = fill || '#f4ecdc'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  }
  function button(g, x, y, w, h, text, on, size) {
    g.save();
    if (on) g.translate(0, -4);
    FX.rr(g, x, y + 6, w, h, 18); g.fillStyle = INK; g.fill();
    FX.rr(g, x, y, w, h, 18); g.fillStyle = on ? '#ffc83d' : '#fffaf0'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    FX.text(g, text, x + w / 2, y + h / 2 + 1, size || 30, INK, { body: true, weight: 800, shadow: false });
    g.restore();
  }
  function badge(g, x, y, text, bg, fg) {
    g.font = FX.font(16, 800, true);
    const w = Math.max(28, g.measureText(text).width + 14);
    FX.rr(g, x - w / 2, y - 14, w, 28, 14); g.fillStyle = bg || INK; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
    FX.text(g, text, x, y + 1, 16, fg || '#f4ecdc', { body: true, weight: 800, shadow: false });
  }
  function stars(g, x, y, s, rep, gap) {
    for (let i = 0; i < 5; i++) {
      const f = U.clamp(rep - i, 0, 1);
      const sx = x + i * (gap || s + 2);
      g.save(); g.globalAlpha *= 0.22; FG.Art.star(g, sx, y, s); g.restore();
      if (f > 0) { g.save(); g.beginPath(); g.rect(sx - s / 2, y - s, s * f, s * 2); g.clip(); FG.Art.star(g, sx, y, s); g.restore(); }
    }
  }
  function cloud(g, x, y, s) {
    g.fillStyle = 'rgba(255,255,255,0.92)';
    E(g, x, y, 70 * s, 26 * s); g.fill();
    E(g, x - 40 * s, y + 6 * s, 44 * s, 20 * s); g.fill();
    E(g, x + 26 * s, y - 16 * s, 42 * s, 28 * s); g.fill();
  }
  function scissors(g, x, y, s, open) {
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
    for (const sg of [-1, 1]) {
      g.save();
      g.rotate(sg * open * 0.5);
      g.beginPath(); g.moveTo(0, 8); g.lineTo(sg * 10, -8); g.lineTo(sg * 3, -74); g.lineTo(-sg * 2, -68); g.closePath();
      fl(g, '#e9edf3'); st(g, 3);
      g.beginPath(); g.moveTo(sg * 4, -12); g.lineTo(sg * 2, -60); st(g, 1.5, 'rgba(255,255,255,0.9)');
      g.beginPath(); g.moveTo(0, 2); g.lineTo(sg * 14, 18); st(g, 8, INK); st(g, 4.5, '#e0a82e');
      E(g, sg * 18, 34, 13, 16); st(g, 10, INK); st(g, 6, '#ffc83d');
      g.restore();
    }
    E(g, 0, 0, 6, 6); fl(g, '#ffc83d'); st(g, 2.5);
    g.restore();
  }
  function ribbonBand(g, x0, y0, x1, y1) {
    g.lineCap = 'butt';
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 14, x1, y1); st(g, 32, INK);
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 14, x1, y1); st(g, 25, '#e0302a');
    g.beginPath(); g.moveTo(x0, y0 - 6); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 8, x1, y1 - 6); st(g, 5, '#ff7a6e');
  }
  function bow(g, x, y, s, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s);
    for (const sg of [-1, 1]) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(sg * 30, 70); g.lineTo(sg * 14, 64); g.lineTo(sg * 6, 76); g.closePath(); fl(g, '#c9221c'); st(g, 3);
      E(g, sg * 34, -4, 34, 22, sg * 0.25); fl(g, '#e0302a'); st(g, 3.5);
      E(g, sg * 30, -6, 16, 9, sg * 0.25); fl(g, '#a5160f');
    }
    E(g, 0, 0, 15, 15); fl(g, '#ff5b4a'); st(g, 3.5);
    g.restore();
  }
  // =========================================================
  // Yeni malzemeler
  // =========================================================
  function onion(g, x, y, s, state) {
    const lw = LW(s);
    if (state === 'chopped') {
      for (const [dx, dy, r] of [[-0.18, 0.07, 0.17], [0.17, 0.09, 0.15], [0, -0.1, 0.16]]) {
        const cx = x + dx * s, cy = y + dy * s;
        E(g, cx, cy, r * s, r * s * 0.8); fl(g, '#f6eaf3'); st(g, lw * 0.9, '#7a4a7a');
        E(g, cx, cy, r * s * 0.62, r * s * 0.5); st(g, lw * 0.75, '#b07ab0');
        E(g, cx, cy, r * s * 0.28, r * s * 0.22); st(g, lw * 0.6, '#c99bc9');
      }
      return;
    }
    g.beginPath();
    g.moveTo(x, y - s * 0.36);
    g.bezierCurveTo(x + s * 0.44, y - s * 0.14, x + s * 0.36, y + s * 0.26, x, y + s * 0.27);
    g.bezierCurveTo(x - s * 0.36, y + s * 0.26, x - s * 0.44, y - s * 0.14, x, y - s * 0.36);
    g.closePath(); fl(g, '#c98a4b'); st(g, lw);
    g.beginPath();
    g.moveTo(x - s * 0.13, y - s * 0.22); g.quadraticCurveTo(x - s * 0.2, y + s * 0.05, x - s * 0.06, y + s * 0.25);
    g.moveTo(x + s * 0.13, y - s * 0.22); g.quadraticCurveTo(x + s * 0.2, y + s * 0.05, x + s * 0.06, y + s * 0.25);
    st(g, lw * 0.6, '#94602f');
    E(g, x - s * 0.14, y - s * 0.12, s * 0.06, s * 0.1, 0.3); fl(g, 'rgba(255,255,255,0.25)');
    g.beginPath(); g.moveTo(x, y - s * 0.36); g.lineTo(x + s * 0.05, y - s * 0.47); st(g, lw, '#7a5230');
  }
  function mushroomIng(g, x, y, s, state) {
    const lw = LW(s);
    if (state === 'cooked' || state === 'burnt') {
      const col = state === 'burnt' ? '#2e2620' : '#9a6a44', rim = state === 'burnt' ? '#1a1410' : '#6e4426';
      for (const [dx, dy, r] of [[-0.18, 0.04, -0.4], [0.16, 0.08, 0.3], [0, -0.1, 0.1]]) {
        g.save(); g.translate(x + dx * s, y + dy * s); g.rotate(r);
        g.beginPath(); g.arc(0, 0, s * 0.17, Math.PI, 0); g.lineTo(s * 0.06, s * 0.1); g.lineTo(-s * 0.06, s * 0.1); g.closePath();
        fl(g, col); st(g, lw * 0.8, rim);
        g.restore();
      }
      return;
    }
    for (const [dx, dy, k] of [[-0.12, 0.05, 1], [0.16, 0.1, 0.8]]) {
      const cx = x + dx * s, cy = y + dy * s, r = s * 0.22 * k;
      FX.rr(g, cx - r * 0.35, cy - r * 0.1, r * 0.7, r * 0.9, r * 0.2); fl(g, '#efe3cf'); st(g, lw * 0.8);
      g.beginPath(); g.arc(cx, cy - r * 0.05, r, Math.PI, 0); g.closePath(); fl(g, '#b98a5e'); st(g, lw);
      E(g, cx - r * 0.35, cy - r * 0.5, r * 0.2, r * 0.12); fl(g, 'rgba(255,255,255,0.3)');
    }
  }
  function lavash(g, x, y, s) {
    const lw = LW(s);
    g.beginPath();
    g.moveTo(x - s * 0.42, y + s * 0.18);
    g.quadraticCurveTo(x - s * 0.5, y - s * 0.24, x - s * 0.08, y - s * 0.3);
    g.quadraticCurveTo(x + s * 0.44, y - s * 0.34, x + s * 0.42, y + s * 0.04);
    g.quadraticCurveTo(x + s * 0.36, y + s * 0.28, x - s * 0.42, y + s * 0.18);
    g.closePath(); fl(g, '#f3dfb5'); st(g, lw);
    g.beginPath(); g.moveTo(x - s * 0.36, y + s * 0.04); g.quadraticCurveTo(x, y - s * 0.08, x + s * 0.36, y - s * 0.02); st(g, lw * 0.7, '#d3b27a');
    g.fillStyle = '#c99659';
    for (const [dx, dy] of [[-0.2, -0.14], [0.1, -0.18], [0.22, 0.1], [-0.08, 0.12], [0.3, -0.12]]) { E(g, x + dx * s, y + dy * s, s * 0.035, s * 0.025); g.fill(); }
  }
  function kiyma(g, x, y, s) {
    const lw = LW(s);
    g.beginPath();
    g.moveTo(x - s * 0.36, y + s * 0.16);
    g.bezierCurveTo(x - s * 0.4, y - s * 0.22, x + s * 0.4, y - s * 0.24, x + s * 0.36, y + s * 0.16);
    g.closePath(); fl(g, '#d95f5a'); st(g, lw);
    g.fillStyle = '#f2a39c';
    for (let i = 0; i < 9; i++) { E(g, x + Math.cos(i * 2.1) * s * 0.22, y - s * 0.02 + Math.sin(i * 1.3) * s * 0.1, s * 0.035, s * 0.028); g.fill(); }
    g.fillStyle = '#a63a36';
    for (let i = 0; i < 6; i++) { E(g, x + Math.cos(i * 1.7 + 1) * s * 0.2, y + Math.sin(i * 2.2) * s * 0.1, s * 0.03, s * 0.022); g.fill(); }
  }
  function sucuk(g, x, y, s) {
    const lw = LW(s);
    g.save(); g.translate(x, y); g.rotate(-0.25);
    FX.rr(g, -s * 0.42, -s * 0.1, s * 0.6, s * 0.2, s * 0.1); fl(g, '#a8282a'); st(g, lw);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-s * 0.3 + i * s * 0.14, -s * 0.09); g.lineTo(-s * 0.3 + i * s * 0.14, s * 0.09); st(g, lw * 0.6, '#7d1c1e'); }
    g.restore();
    for (const [dx, dy] of [[0.26, 0.05], [0.3, 0.18]]) {
      E(g, x + dx * s, y + dy * s, s * 0.11, s * 0.08); fl(g, '#c43b35'); st(g, lw * 0.8);
      g.fillStyle = '#f2c3b8';
      for (let i = 0; i < 3; i++) { E(g, x + dx * s + Math.cos(i * 2.1) * s * 0.05, y + dy * s + Math.sin(i * 2.1) * s * 0.03, s * 0.016, s * 0.012); g.fill(); }
    }
  }
  function adana(g, x, y, s, state) {
    const lw = LW(s);
    const col = state === 'burnt' ? '#2b2422' : state === 'cooked' ? '#9a4a2a' : '#e0706a';
    g.beginPath(); g.moveTo(x - s * 0.48, y + s * 0.06); g.lineTo(x + s * 0.48, y - s * 0.06); st(g, lw * 1.6, '#9aa3b8');
    g.beginPath(); g.moveTo(x - s * 0.48, y + s * 0.06); g.lineTo(x + s * 0.48, y - s * 0.06); st(g, lw * 0.6, '#e9edf3');
    g.save(); g.translate(x, y); g.rotate(-0.12);
    FX.rr(g, -s * 0.34, -s * 0.11, s * 0.68, s * 0.22, s * 0.1); fl(g, col); st(g, lw);
    if (state !== 'raw') {
      g.fillStyle = state === 'burnt' ? '#120e0d' : '#5d2815';
      for (let i = 0; i < 5; i++) g.fillRect(-s * 0.26 + i * s * 0.13, -s * 0.1, s * 0.035, s * 0.2);
    } else {
      g.fillStyle = '#f4b3ad';
      for (let i = 0; i < 6; i++) { E(g, -s * 0.24 + i * s * 0.1, (i % 2 ? 0.04 : -0.04) * s, s * 0.025, s * 0.02); g.fill(); }
    }
    g.restore();
    FX.rr(g, x - s * 0.52, y + s * 0.02, s * 0.1, s * 0.09, s * 0.03); fl(g, '#c49a5a'); st(g, lw * 0.7);
  }
  function chicken(g, x, y, s, state) {
    const lw = LW(s);
    const col = state === 'burnt' ? '#3a2c24' : state === 'cooked' ? '#e0a95a' : '#f4c2b6';
    g.beginPath();
    g.moveTo(x - s * 0.36, y + s * 0.04);
    g.bezierCurveTo(x - s * 0.34, y - s * 0.26, x + s * 0.3, y - s * 0.3, x + s * 0.38, y - s * 0.02);
    g.bezierCurveTo(x + s * 0.4, y + s * 0.2, x - s * 0.2, y + s * 0.26, x - s * 0.36, y + s * 0.04);
    g.closePath(); fl(g, col); st(g, lw);
    if (state === 'cooked' || state === 'burnt') {
      g.beginPath();
      for (let i = 0; i < 3; i++) { g.moveTo(x - s * 0.2 + i * s * 0.15, y - s * 0.16); g.lineTo(x - s * 0.26 + i * s * 0.15, y + s * 0.14); }
      st(g, lw * 1.1, state === 'burnt' ? '#120e0d' : '#8a5222');
    } else {
      g.beginPath(); g.moveTo(x - s * 0.2, y - s * 0.04); g.quadraticCurveTo(x, y - s * 0.12, x + s * 0.22, y - s * 0.04); st(g, lw * 0.7, '#e59a8c');
    }
    E(g, x - s * 0.1, y - s * 0.12, s * 0.1, s * 0.04, -0.2); fl(g, 'rgba(255,255,255,0.25)');
  }
  function lentil(g, x, y, s) {
    const lw = LW(s);
    g.beginPath();
    g.moveTo(x - s * 0.3, y + s * 0.26);
    g.quadraticCurveTo(x - s * 0.42, y - s * 0.1, x - s * 0.22, y - s * 0.26);
    g.lineTo(x + s * 0.22, y - s * 0.26);
    g.quadraticCurveTo(x + s * 0.42, y - s * 0.1, x + s * 0.3, y + s * 0.26);
    g.closePath(); fl(g, '#d9c094'); st(g, lw);
    E(g, x, y - s * 0.24, s * 0.22, s * 0.07); fl(g, '#e58a3a'); st(g, lw * 0.8);
    g.fillStyle = '#f2a65a';
    for (let i = 0; i < 6; i++) { E(g, x - s * 0.14 + (i % 3) * s * 0.14, y - s * 0.26 + Math.floor(i / 3) * s * 0.04, s * 0.03, s * 0.02); g.fill(); }
    g.beginPath(); g.moveTo(x - s * 0.24, y - s * 0.16); g.lineTo(x + s * 0.24, y - s * 0.16); st(g, lw * 0.7, '#8a6a3a');
  }
  // Fırın hamurları: üstündeki malzemeler hamurla birlikte çizilir, pişince kenarlar kızarır
  function toppingDots(g, x, y, w, h, top, s, baked) {
    const lw = LW(s);
    if (top.includes('kiyma')) {
      g.fillStyle = baked ? '#7a3a22' : '#d95f5a';
      for (let i = 0; i < 12; i++) { E(g, x + Math.cos(i * 2.4) * w * 0.7, y + Math.sin(i * 1.9) * h * 0.55, s * 0.035, s * 0.028); g.fill(); }
    }
    if (top.includes('sucuk')) {
      for (let i = 0; i < 4; i++) {
        const sx = x - w * 0.6 + i * w * 0.4, sy = y + (i % 2 ? h * 0.25 : -h * 0.25);
        E(g, sx, sy, s * 0.07, s * 0.055); fl(g, baked ? '#9a2420' : '#c43b35'); st(g, lw * 0.6);
      }
    }
    if (top.includes('cheese')) {
      g.fillStyle = baked ? 'rgba(255,214,90,0.92)' : 'rgba(255,226,120,0.95)';
      g.beginPath();
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * TAU;
        const r = 0.7 + Math.sin(i * 2.7) * 0.12;
        g.lineTo(x + Math.cos(a) * w * r * 0.8, y + Math.sin(a) * h * r * 0.7);
      }
      g.closePath(); g.fill();
      if (baked) { g.fillStyle = 'rgba(200,120,30,0.5)'; for (let i = 0; i < 4; i++) { E(g, x + Math.cos(i * 1.6) * w * 0.4, y + Math.sin(i * 2.1) * h * 0.3, s * 0.03, s * 0.02); g.fill(); } }
    }
  }
  function pideBase(g, x, y, s, it) {
    const lw = LW(s), st0 = it.state || 'raw', top = it.top || [];
    const baked = st0 === 'baked', burnt = st0 === 'burnt';
    const dough = burnt ? '#4a3626' : baked ? '#d99a4e' : '#f3dfb5';
    const w = s * 0.5, h = s * 0.2;
    g.beginPath();
    g.moveTo(x - w, y);
    g.quadraticCurveTo(x - w * 0.5, y - h * 1.4, x, y - h * 1.25);
    g.quadraticCurveTo(x + w * 0.5, y - h * 1.4, x + w, y);
    g.quadraticCurveTo(x + w * 0.5, y + h * 1.4, x, y + h * 1.25);
    g.quadraticCurveTo(x - w * 0.5, y + h * 1.4, x - w, y);
    g.closePath(); fl(g, dough); st(g, lw);
    // iç kısım
    E(g, x, y, w * 0.68, h * 0.78); fl(g, burnt ? '#2e2018' : baked ? '#e7b36a' : '#f8ead0');
    if (!burnt) toppingDots(g, x, y, w * 0.62, h * 0.7, top, s, baked);
    if (baked) { g.beginPath(); g.moveTo(x - w * 0.86, y - h * 0.2); g.quadraticCurveTo(x - w * 0.5, y - h * 1.0, x, y - h * 0.98); st(g, lw * 0.7, 'rgba(255,255,255,0.35)'); }
  }
  function lahmacunBase(g, x, y, s, it) {
    const lw = LW(s), st0 = it.state || 'raw', top = it.top || [];
    const baked = st0 === 'baked', burnt = st0 === 'burnt';
    E(g, x, y, s * 0.44, s * 0.3); fl(g, burnt ? '#4a3626' : baked ? '#d6914a' : '#f3dfb5'); st(g, lw);
    E(g, x, y, s * 0.37, s * 0.24); fl(g, burnt ? '#2a1a14' : baked ? '#b9452e' : '#d9564a');
    if (!burnt) {
      g.fillStyle = baked ? '#7a2618' : '#a8332a';
      for (let i = 0; i < 10; i++) { E(g, x + Math.cos(i * 2.3) * s * 0.26, y + Math.sin(i * 1.7) * s * 0.16, s * 0.03, s * 0.022); g.fill(); }
      g.fillStyle = '#4f9a3e';
      for (let i = 0; i < 4; i++) { E(g, x + Math.cos(i * 1.9 + 1) * s * 0.18, y + Math.sin(i * 2.6) * s * 0.12, s * 0.025, s * 0.016, i); g.fill(); }
      if (top.includes('cheese')) toppingDots(g, x, y, s * 0.3, s * 0.2, ['cheese'], s, baked);
    }
  }
  function soupBowl(g, x, y, s, kind) {
    const lw = LW(s);
    g.beginPath();
    g.moveTo(x - s * 0.42, y - s * 0.06);
    g.quadraticCurveTo(x - s * 0.4, y + s * 0.34, x, y + s * 0.34);
    g.quadraticCurveTo(x + s * 0.4, y + s * 0.34, x + s * 0.42, y - s * 0.06);
    g.closePath(); fl(g, '#f6f1e7'); st(g, lw);
    E(g, x, y - s * 0.06, s * 0.42, s * 0.13); fl(g, '#f6f1e7'); st(g, lw);
    const m = kind === 'soup_m';
    E(g, x, y - s * 0.05, s * 0.35, s * 0.09); fl(g, m ? '#eba23a' : '#e0552f');
    if (m) {
      // mercimek: üstünde nane ve limon
      g.fillStyle = '#c4382c';
      for (const [dx, dy] of [[-0.12, -0.06], [-0.04, -0.03], [0.04, -0.07]]) { E(g, x + dx * s, y + dy * s, s * 0.022, s * 0.014); g.fill(); }
      g.beginPath(); g.moveTo(x + s * 0.26, y - s * 0.16); g.arc(x + s * 0.26, y - s * 0.16, s * 0.12, 0.2, Math.PI * 0.9); g.closePath(); fl(g, '#ffe066'); st(g, lw * 0.8);
    } else {
      g.beginPath(); g.ellipse(x - s * 0.04, y - s * 0.06, s * 0.13, s * 0.035, 0.2, 0, TAU * 0.8); st(g, lw * 0.9, '#fff1dc');
    }
    g.fillStyle = '#3fa34d';
    for (const [dx, dy] of [[0.12, -0.05], [0.18, -0.03], [0.14, -0.09]]) { E(g, x + dx * s - (m ? s * 0.3 : 0), y + dy * s, s * 0.025, s * 0.016); g.fill(); }
  }
  // dürüm: çapraz sarılmış lavaş, uçtan iç malzeme görünür
  function durum(g, x, y, s, ks) {
    const lw = LW(s);
    g.save(); g.translate(x, y); g.rotate(-0.35);
    const meatCol = ks.includes('adana') ? '#9a4a2a' : '#e0a95a';
    FX.rr(g, -s * 0.46, -s * 0.15, s * 0.84, s * 0.3, s * 0.15); fl(g, '#f0d9a8'); st(g, lw);
    // uçtan görünen iç
    E(g, s * 0.36, 0, s * 0.08, s * 0.14); fl(g, meatCol); st(g, lw * 0.7);
    if (ks.includes('tomato')) { E(g, s * 0.38, -s * 0.06, s * 0.04, s * 0.04); fl(g, '#e8443a'); }
    if (ks.includes('onion')) { E(g, s * 0.39, s * 0.06, s * 0.04, s * 0.03); st(g, lw * 0.6, '#b07ab0'); }
    E(g, s * 0.32, s * 0.08, s * 0.04, s * 0.03); fl(g, '#62c35a');
    g.beginPath(); g.moveTo(-s * 0.3, -s * 0.14); g.quadraticCurveTo(-s * 0.1, s * 0.05, s * 0.1, s * 0.14); st(g, lw * 0.7, '#cfae72');
    g.fillStyle = '#c99659';
    for (const [dx, dy] of [[-0.3, 0.02], [-0.08, -0.06], [0.14, 0.04]]) { E(g, dx * s, dy * s, s * 0.03, s * 0.022); g.fill(); }
    // peçete
    g.beginPath(); g.moveTo(-s * 0.46, -s * 0.15); g.lineTo(-s * 0.24, -s * 0.15); g.lineTo(-s * 0.2, s * 0.15); g.lineTo(-s * 0.46, s * 0.15); g.closePath(); fl(g, '#ffffff'); st(g, lw * 0.8);
    g.restore();
  }
  function teaGlass(g, x, y, s, fill) {
    const lw = LW(s);
    const lvl = U.clamp(fill == null ? 1 : fill, 0, 1);
    // tabak
    E(g, x, y + s * 0.3, s * 0.3, s * 0.08); fl(g, '#fbf8f2'); st(g, lw * 0.9);
    // ince belli bardak
    const path = () => {
      g.beginPath();
      g.moveTo(x - s * 0.16, y - s * 0.32);
      g.quadraticCurveTo(x - s * 0.06, y - s * 0.02, x - s * 0.15, y + s * 0.27);
      g.lineTo(x + s * 0.15, y + s * 0.27);
      g.quadraticCurveTo(x + s * 0.06, y - s * 0.02, x + s * 0.16, y - s * 0.32);
      g.closePath();
    };
    if (lvl > 0) {
      g.save(); path(); g.clip();
      g.fillStyle = '#b83a1c';
      const top = y + s * 0.27 - s * 0.55 * lvl;
      g.fillRect(x - s * 0.2, top, s * 0.4, s);
      g.fillStyle = 'rgba(255,140,80,0.45)';
      g.fillRect(x - s * 0.2, top, s * 0.4, s * 0.05);
      g.restore();
    }
    path(); fl(g, 'rgba(180,220,250,0.25)'); st(g, lw);
    g.beginPath(); g.moveTo(x - s * 0.1, y - s * 0.26); g.quadraticCurveTo(x - s * 0.04, y - s * 0.02, x - s * 0.09, y + s * 0.2); st(g, lw * 0.8, 'rgba(255,255,255,0.8)');
  }
  const BOTTLE = {
    cola: { body: '#3a1c12', label: '#e0302a', cap: '#e0302a', shape: 'glass' },
    gazoz: { body: '#7fc8a0', label: '#2f6fa8', cap: '#e0a314', shape: 'glass' },
    water: { body: '#cfe9fb', label: '#2f7fbf', cap: '#2f7fbf', shape: 'pet' },
    salgam: { body: '#5a1d4a', label: '#f4ecdc', cap: '#2f6b4f', shape: 'pet' },
    salgamA: { body: '#5a1d4a', label: '#e0302a', cap: '#e0302a', shape: 'pet' },
    soda: { body: '#a8d8b0', label: '#2f6b4f', cap: '#2f6b4f', shape: 'small' },
  };
  function bottle(g, x, y, s, kind) {
    const b = BOTTLE[kind] || BOTTLE.water, lw = LW(s);
    const h = b.shape === 'small' ? s * 0.62 : s * 0.78, w = b.shape === 'pet' ? s * 0.22 : s * 0.19;
    const bot = y + s * 0.36, top = bot - h;
    g.beginPath();
    g.moveTo(x - w, bot);
    g.lineTo(x - w, top + h * 0.42);
    g.quadraticCurveTo(x - w, top + h * 0.22, x - w * 0.42, top + h * 0.14);
    g.lineTo(x - w * 0.42, top + h * 0.02);
    g.lineTo(x + w * 0.42, top + h * 0.02);
    g.lineTo(x + w * 0.42, top + h * 0.14);
    g.quadraticCurveTo(x + w, top + h * 0.22, x + w, top + h * 0.42);
    g.lineTo(x + w, bot);
    g.closePath(); fl(g, b.body); st(g, lw);
    FX.rr(g, x - w * 0.5, top - h * 0.06, w, h * 0.09, h * 0.02); fl(g, b.cap); st(g, lw * 0.7);
    FX.rr(g, x - w, top + h * 0.5, w * 2, h * 0.24, 2); fl(g, b.label); st(g, lw * 0.6);
    if (kind === 'salgamA') { g.beginPath(); g.moveTo(x - w * 0.4, top + h * 0.62); g.quadraticCurveTo(x, top + h * 0.5, x + w * 0.5, top + h * 0.64); st(g, lw * 1.4, '#ffe066'); }
    else if (kind === 'cola') { g.beginPath(); g.moveTo(x - w * 0.7, top + h * 0.64); g.quadraticCurveTo(x, top + h * 0.54, x + w * 0.7, top + h * 0.6); st(g, lw * 0.9, '#ffffff'); }
    g.beginPath(); g.moveTo(x - w * 0.55, top + h * 0.3); g.lineTo(x - w * 0.55, bot - h * 0.08); st(g, lw * 0.8, 'rgba(255,255,255,0.45)');
  }
  function drinkIcon(g, id, x, y, s, fill) {
    const d = D.DRINKS[id];
    if (!d) return;
    if (d.src === 'fridge') return bottle(g, x, y, s * 1.05, id);
    if (id === 'tea') return teaGlass(g, x, y, s * 1.05, fill == null ? 1 : fill);
    return glass(g, x, y, s * 1.1, id, fill == null ? 1 : fill);
  }
  // paket poşeti: platform rengi şerit, sipariş numarası, kapanınca bantlı ağız
  function bagItem(g, x, y, s, bag) {
    const lw = LW(s), u = s / 60;
    const col = bag.col || '#2b2f3f';
    g.save(); g.translate(x, y); g.scale(u, u);
    g.beginPath(); g.moveTo(-20, -14); g.lineTo(20, -14); g.lineTo(23, 24); g.lineTo(-23, 24); g.closePath(); fl(g, '#d9b27a'); st(g, 2.6);
    g.fillStyle = col; g.fillRect(-21, 2, 43, 9);
    g.lineWidth = 2.6; g.strokeStyle = INK; g.strokeRect(-21, 2, 43, 9);
    if (bag.sealed) {
      FX.rr(g, -20, -22, 40, 10, 3); fl(g, '#c99659'); st(g, 2.4);
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(-4, -22, 8, 10);
    } else {
      g.beginPath(); g.moveTo(-20, -14); g.lineTo(-14, -24); g.moveTo(20, -14); g.lineTo(14, -24); st(g, 2.4);
    }
    g.restore();
    if (bag.no != null) {
      g.font = FX.font(Math.max(10, s * 0.26), 800, true);
      const label = '#' + bag.no;
      const w = g.measureText(label).width + s * 0.14;
      FX.rr(g, x - w / 2, y + s * 0.02, w, s * 0.28, s * 0.08); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = Math.max(1, s * 0.035); g.strokeStyle = INK; g.stroke();
      FX.text(g, label, x, y + s * 0.165, Math.max(10, s * 0.26), INK, { body: true, weight: 800, shadow: false });
    }
  }

  // =========================================================
  // Tabaklar ve tarif görselleri
  // =========================================================
  function drawIng(g, it, x, y, s) {
    switch (it.kind) {
      case 'tomato': return tomato(g, x, y, s, it.state);
      case 'lettuce': return lettuce(g, x, y, s, it.state);
      case 'onion': return onion(g, x, y, s, it.state);
      case 'potato': return potato(g, x, y, s, it.state);
      case 'mushroom': return mushroomIng(g, x, y, s, it.state);
      case 'bun': return bun(g, x, y, s);
      case 'lavash': return lavash(g, x, y, s);
      case 'pide': return pideBase(g, x, y, s, it);
      case 'lahmacun': return lahmacunBase(g, x, y, s, it);
      case 'cheese': return cheese(g, x, y, s);
      case 'meat': return meat(g, x, y, s, it.state);
      case 'kiyma': return kiyma(g, x, y, s);
      case 'sucuk': return sucuk(g, x, y, s);
      case 'adana': return adana(g, x, y, s, it.state);
      case 'chicken': return chicken(g, x, y, s, it.state);
      case 'fish': return fish(g, x, y, s, it.state);
      case 'lentil': return lentil(g, x, y, s);
      case 'soup_t': case 'soup_m': return soupBowl(g, x, y + s * 0.05, s * 0.9, it.kind);
    }
  }
  function burgerStack(g, x, y, s, ks) {
    const lw = LW(s), w = s * 0.4;
    let yy = y + s * 0.12;
    FX.rr(g, x - w, yy - s * 0.1, w * 2, s * 0.12, s * 0.05); fl(g, '#dc9b52'); st(g, lw);
    yy -= s * 0.1;
    if (ks.includes('meat')) { FX.rr(g, x - w * 1.04, yy - s * 0.11, w * 2.08, s * 0.12, s * 0.05); fl(g, '#7c4026'); st(g, lw); yy -= s * 0.1; }
    if (ks.includes('chicken')) {
      g.beginPath(); g.moveTo(x - w * 1.08, yy); g.quadraticCurveTo(x, yy - s * 0.2, x + w * 1.08, yy); g.quadraticCurveTo(x, yy + s * 0.04, x - w * 1.08, yy); g.closePath();
      fl(g, '#e3a654'); st(g, lw);
      g.fillStyle = '#b8742c'; for (let i = 0; i < 5; i++) { E(g, x - w * 0.7 + i * w * 0.35, yy - s * 0.06, s * 0.025, s * 0.018); g.fill(); }
      yy -= s * 0.1;
    }
    if (ks.includes('cheese')) {
      g.beginPath();
      g.moveTo(x - w, yy); g.lineTo(x + w, yy); g.lineTo(x + w * 0.9, yy + s * 0.04); g.lineTo(x + w * 0.5, yy + s * 0.12); g.lineTo(x + w * 0.3, yy + s * 0.04);
      g.lineTo(x - w * 0.3, yy + s * 0.04); g.lineTo(x - w * 0.6, yy + s * 0.1); g.lineTo(x - w * 0.95, yy + s * 0.03); g.closePath();
      fl(g, '#ffcf3d'); st(g, lw * 0.8);
      yy -= s * 0.03;
    }
    if (ks.includes('mushroom')) {
      for (let i = 0; i < 4; i++) {
        const mx = x - w * 0.72 + i * w * 0.48;
        g.beginPath(); g.arc(mx, yy, s * 0.07, Math.PI, 0); g.closePath(); fl(g, '#9a6a44'); st(g, lw * 0.7);
      }
      yy -= s * 0.05;
    }
    if (ks.includes('onion')) {
      for (let i = 0; i < 3; i++) { E(g, x - w * 0.6 + i * w * 0.6, yy - s * 0.01, s * 0.1, s * 0.04); st(g, lw * 1.2, '#7a4a7a'); E(g, x - w * 0.6 + i * w * 0.6, yy - s * 0.01, s * 0.1, s * 0.04); st(g, lw * 0.6, '#f6eaf3'); }
      yy -= s * 0.04;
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
  function plateContents(g, ks, items, x, y, s) {
    if (items.length === 1 && D.ING[ks[0]] && D.ING[ks[0]].base) {
      const it = items[0];
      if (it.kind === 'pide') pideBase(g, x, y - s * 0.02, s * 0.95, it);
      else {
        lahmacunBase(g, x, y - s * 0.02, s * 0.88, it);
        if (it.state === 'baked') { g.beginPath(); g.moveTo(x + s * 0.3, y - s * 0.1); g.arc(x + s * 0.3, y - s * 0.1, s * 0.09, 0.3, Math.PI); g.closePath(); fl(g, '#ffe066'); st(g, LW(s) * 0.7); }
      }
      return;
    }
    if (ks.includes('lavash')) return durum(g, x, y - s * 0.02, s * 0.9, ks);
    if (ks.includes('bun')) return burgerStack(g, x, y - s * 0.02, s * 0.85, ks);
    if (ks.includes('soup_t') || ks.includes('soup_m')) return soupBowl(g, x, y - s * 0.02, s * 0.75, ks.includes('soup_m') ? 'soup_m' : 'soup_t');
    if (ks.length === 1 && ks[0] === 'potato' && items[0].state !== 'raw' && items[0].state !== 'chopped') return friesCone(g, x, y - s * 0.02, s * 0.8, items[0].state === 'burnt');
    if (ks.includes('fish')) {
      if (ks.includes('lettuce')) lettuce(g, x - s * 0.08, y + s * 0.02, s * 0.62, 'chopped');
      return fish(g, x + s * 0.04, y - s * 0.02, s * 0.62, items.find((i) => i.kind === 'fish').state);
    }
    if (ks.includes('lettuce') && ks.includes('tomato') && ks.length === 2) {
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
    if (D.match(pl, menu)) FG.Art.star(g, x + s * 0.42, y - s * 0.3, s * 0.26);
  }
  function drawItem(g, it, x, y, s, menu) {
    if (!it) return;
    if (it.type === 'plate') drawPlate(g, it, x, y, s, menu);
    else if (it.type === 'glass') { if (it.kind === 'tea') teaGlass(g, x, y, s, it.fill); else glass(g, x, y, s, it.kind, it.fill); }
    else if (it.type === 'bottle') bottle(g, x, y, s, it.kind);
    else if (it.type === 'dirty') dirtyStack(g, x, y, s, it.n);
    else if (it.type === 'clean') cleanSet(g, x, y, s, it.dirt);
    else if (it.type === 'bag') bagItem(g, x, y, s, it);
    else drawIng(g, it, x, y, s);
  }
  const PREP = {};
  const prepIt = (k) => PREP[k] || (PREP[k] = { kind: k, state: D.ING[k].base ? 'baked' : k === 'potato' || D.ING[k].cook || D.ING[k].soup ? 'cooked' : D.ING[k].chop ? 'chopped' : 'raw', top: [] });
  const ICON_ITEMS = {};
  function dishIcon(g, id, x, y, s) {
    if (D.DRINKS[id]) return drinkIcon(g, id, x, y, s);
    const r = D.RID[id];
    if (!r) return;
    let items = ICON_ITEMS[id];
    if (!items) {
      items = ICON_ITEMS[id] = r.base ? [{ kind: r.base, state: 'baked', top: r.top.slice() }] : r.parts.map((k) => Object.assign({}, prepIt(k)));
    }
    plateContents(g, items.map((i) => i.kind), items, x, y, s);
  }

  // =========================================================
  // Geliştirme ikonları
  // =========================================================
  function shopIcon(g, icon, x, y, s, t) {
    t = t || 0;
    if (icon === 'r_waiter' || icon === 'r_clean' || icon === 'r_dish') {
      return drawRobot(g, icon === 'r_waiter' ? 'waiter' : icon === 'r_clean' ? 'clean' : 'dish', x, y + 0.48 * s, 0.71 * s, t, { happy: true });
    }
    const u = s / 70;
    g.save(); g.translate(x, y); g.scale(u, u);
    g.lineJoin = 'round'; g.lineCap = 'round';
    switch (icon) {
      case 'r_chop': {
        FX.rr(g, -32, 2, 64, 24, 6); fl(g, '#c48a52'); st(g, 3);
        for (let i = 0; i < 3; i++) { E(g, -14 + i * 14, 12, 6, 4); fl(g, '#e0552f'); st(g, 1.5); }
        g.save(); g.translate(-22, -22); g.rotate(t * 2);
        g.beginPath();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); g.lineTo(Math.cos(a + 0.2) * 9, Math.sin(a + 0.2) * 9); }
        g.closePath(); fl(g, '#9aa3b8'); st(g, 2.5);
        E(g, 0, 0, 4, 4); fl(g, INK);
        g.restore();
        g.restore();
        FG.Art.draw(g, 'knife', x + 6 * u, y - 14 * u, s * 0.62);
        return;
      }
      case 'pc': {
        FX.rr(g, -30, -26, 60, 40, 6); fl(g, INK); st(g, 3);
        FX.rr(g, -25, -21, 50, 30, 3); fl(g, '#1f3b2e');
        g.lineWidth = 3; g.strokeStyle = '#7dffb0';
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-19, -14 + i * 8); g.lineTo(-19 + 16 + i * 8, -14 + i * 8); g.stroke(); }
        FX.rr(g, -8, 14, 16, 8, 2); fl(g, '#6e778c'); st(g, 2.5);
        FX.rr(g, -22, 22, 44, 7, 3); fl(g, '#9aa3b8'); st(g, 2.5);
        break;
      }
      case 'oven': {
        g.beginPath(); g.moveTo(-32, 26); g.lineTo(-32, -2); g.quadraticCurveTo(-30, -32, 0, -32); g.quadraticCurveTo(30, -32, 32, -2); g.lineTo(32, 26); g.closePath(); fl(g, '#b5573c'); st(g, 3);
        g.fillStyle = 'rgba(0,0,0,0.18)'; for (let i = 0; i < 4; i++) g.fillRect(-28 + (i % 2) * 14, -20 + i * 11, 22, 3);
        g.beginPath(); g.moveTo(-16, 26); g.lineTo(-16, 8); g.quadraticCurveTo(0, -8, 16, 8); g.lineTo(16, 26); g.closePath(); fl(g, '#2b1a12'); st(g, 3);
        g.beginPath(); g.moveTo(-10, 26); g.quadraticCurveTo(-6, 10, 0, 16); g.quadraticCurveTo(6, 6, 10, 26); g.closePath(); fl(g, '#ff8a3d');
        g.beginPath(); g.moveTo(-5, 26); g.quadraticCurveTo(0, 16, 5, 26); g.closePath(); fl(g, '#ffd23f');
        break;
      }
      case 'pot': {
        FX.rr(g, -28, -14, 56, 40, 10); fl(g, '#9aa3b8'); st(g, 3);
        E(g, 0, -14, 28, 9); fl(g, '#eba23a'); st(g, 3);
        FX.rr(g, -38, -6, 12, 7, 3); fl(g, '#6e778c'); st(g, 2.5);
        FX.rr(g, 26, -6, 12, 7, 3); fl(g, '#6e778c'); st(g, 2.5);
        g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
        for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.moveTo(-10 + i * 10, -24 - k * 16); g.quadraticCurveTo(-6 + i * 10, -30 - k * 16, -10 + i * 10, -36 - k * 16); g.stroke(); }
        g.globalAlpha = 1;
        break;
      }
      case 'dish': {
        FX.rr(g, -30, -30, 60, 60, 8); fl(g, '#cdd3dc'); st(g, 3);
        FX.rr(g, -24, -20, 48, 34, 5); fl(g, '#2b2f3f'); st(g, 2.5);
        E(g, 0, -3, 12, 12); fl(g, '#8cc4e0'); st(g, 2.5);
        g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { E(g, -8 + Math.cos(t * 3 + i) * 6, -3 + Math.sin(t * 3 + i * 2) * 5, 2.4, 2.4); g.fill(); }
        FX.rr(g, -24, 18, 20, 6, 2); fl(g, '#7dffb0');
        break;
      }
      case 'fridge': {
        FX.rr(g, -24, -34, 48, 66, 6); fl(g, '#e9edf3'); st(g, 3);
        FX.rr(g, -19, -29, 38, 56, 4); fl(g, 'rgba(150,200,240,0.4)'); st(g, 2);
        for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) bottle(g, -11 + i * 11, -12 + r * 24, 18, ['cola', 'gazoz', 'salgam'][(i + r) % 3]);
        FX.rr(g, 14, -6, 4, 14, 2); fl(g, '#9aa3b8'); st(g, 1.5);
        break;
      }
      case 'tea': {
        teaGlass(g, 12, 6, 44, 1);
        FX.rr(g, -36, -20, 30, 36, 6); fl(g, '#c9ced8'); st(g, 3);
        E(g, -21, -22, 12, 5); fl(g, '#9aa3b8'); st(g, 2.5);
        E(g, -21, -30, 7, 5); fl(g, '#e9edf3'); st(g, 2.5);
        FX.rr(g, -8, -4, 10, 5, 2); fl(g, '#9aa3b8'); st(g, 2);
        break;
      }
      case 'table': {
        g.fillStyle = 'rgba(30,15,5,0.25)'; E(g, 0, 26, 34, 8); g.fill();
        block(g, -30, 6, 60, 20, 10, '#f7f1e6', '#d9cfbe', 3);
        g.fillStyle = 'rgba(214,64,58,0.2)'; for (let i = 0; i < 4; i++) g.fillRect(-26 + i * 15, -4, 7, 18);
        FX.rr(g, -42, -10, 12, 32, 4); fl(g, '#9a5e34'); st(g, 2.5);
        FX.rr(g, 30, -10, 12, 32, 4); fl(g, '#9a5e34'); st(g, 2.5);
        plateBase(g, -6, 4, 20); plateBase(g, 12, 2, 18);
        break;
      }
      case 'chair': {
        FX.rr(g, -22, -34, 44, 14, 5); fl(g, '#7c4726'); st(g, 3);
        FX.rr(g, -18, -20, 8, 30, 3); fl(g, '#7c4726'); st(g, 2.5);
        FX.rr(g, 10, -20, 8, 30, 3); fl(g, '#7c4726'); st(g, 2.5);
        FX.rr(g, -24, 4, 48, 14, 5); fl(g, '#c8312b'); st(g, 3);
        FX.rr(g, -20, 18, 6, 16, 2); fl(g, '#55331c'); st(g, 2);
        FX.rr(g, 14, 18, 6, 16, 2); fl(g, '#55331c'); st(g, 2);
        break;
      }
      case 'sign': {
        g.beginPath(); g.moveTo(0, -36); g.lineTo(0, 30); st(g, 5);
        FX.rr(g, -34, -30, 68, 34, 7); fl(g, '#ffc83d'); st(g, 3);
        g.lineWidth = 3; g.strokeStyle = INK;
        g.beginPath(); g.moveTo(-22, -18); g.lineTo(18, -18); g.moveTo(-22, -8); g.lineTo(8, -8); g.stroke();
        for (let i = 0; i < 3; i++) { E(g, -38 + i * 38, -36, 4, 4); fl(g, Math.sin(t * 6 + i) > 0 ? '#ffffff' : '#ff8a3d'); st(g, 1.5); }
        break;
      }
      case 'tree': {
        FX.rr(g, -6, 0, 12, 30, 4); fl(g, '#7a5230'); st(g, 3);
        for (const [dx, dy, r] of [[-16, -8, 18], [16, -8, 18], [0, -24, 22]]) { E(g, dx, dy, r, r * 0.86); fl(g, '#4f9a4a'); st(g, 3); }
        g.fillStyle = '#ffd84a'; for (let i = 0; i < 6; i++) { E(g, -26 + i * 10, -4 + Math.sin(i * 2) * 6, 2.6, 2.6); g.fill(); }
        break;
      }
      case 'stairs': {
        for (let i = 0; i < 5; i++) { FX.rr(g, -30 + i * 10, 22 - i * 12, 60 - i * 10, 12, 2); fl(g, i % 2 ? '#b07a52' : '#c4874f'); st(g, 2.5); }
        g.beginPath(); g.moveTo(-30, 10); g.lineTo(20, -40); st(g, 4, '#6e4426');
        break;
      }
      case 'phone': {
        FX.rr(g, -30, -4, 60, 30, 8); fl(g, '#c8312b'); st(g, 3);
        g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(0, -36, 34, -6); g.lineTo(26, 2); g.quadraticCurveTo(0, -18, -26, 2); g.closePath(); fl(g, '#e0443a'); st(g, 3);
        for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { E(g, -12 + i * 12, 6 + r * 10, 3, 3); fl(g, '#f4ecdc'); }
        if (Math.sin(t * 12) > 0) { g.beginPath(); g.arc(0, -10, 42, -2.4, -0.7); st(g, 3, '#ffc83d'); }
        break;
      }
      case 'bag': {
        g.restore();
        bagItem(g, x, y + 4 * u, s * 0.95, { col: '#fa0050', sealed: true });
        return;
      }
      case 'fries': {
        g.restore();
        friesCone(g, x, y + 4 * u, s * 0.9, false);
        return;
      }
      case 'plat': {
        g.restore();
        return;
      }
      case 'r_courier': {
        // motokurye: iki teker, gövde, arkada sıcak kutu
        for (const wx of [-24, 22]) { E(g, wx, 20, 12, 12); fl(g, INK); E(g, wx, 20, 5, 5); fl(g, '#c9ced8'); }
        g.beginPath(); g.moveTo(-30, 12); g.lineTo(-6, 12); g.lineTo(6, -4); g.lineTo(20, -4); g.lineTo(30, 14); g.lineTo(12, 16); g.lineTo(-20, 16); g.closePath(); fl(g, '#e0552f'); st(g, 3);
        g.beginPath(); g.moveTo(16, -4); g.lineTo(20, -24); g.lineTo(30, -26); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
        FX.rr(g, -36, -26, 28, 26, 4); fl(g, '#ffc83d'); st(g, 3);
        g.beginPath(); g.moveTo(-36, -15); g.lineTo(-8, -15); st(g, 2);
        g.restore();
        return;
      }
      default: {
        g.restore();
        if (!FG.Art.draw(g, icon, x, y, s)) FG.Art.draw(g, 'star', x, y, s * 0.8);
        return;
      }
    }
    g.restore();
  }
  // platform rozeti: kendi renginde yuvarlak köşeli kare, kısaltması
  function platBadge(g, p, x, y, s) {
    FX.rr(g, x - s / 2, y - s / 2, s, s, s * 0.24); g.fillStyle = p.col; g.fill(); g.lineWidth = Math.max(2, s * 0.06); g.strokeStyle = INK; g.stroke();
    FX.text(g, p.short, x, y + s * 0.02, s * 0.42, p.ink, { weight: 800, shadow: false });
  }

  // =========================================================
  // Sprite önbelleği, istasyonlar, duvarlar
  // =========================================================
  const sprites = new Map();
  function sprite(key, w, h, fn) {
    let c = sprites.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = Math.ceil(w); c.height = Math.ceil(h);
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
  const BH = { counter: 20, bar: 20, crate: 20, board: 20, stove: 20, fryer: 20, pot: 20, sink: 20, rack: 20, trash: 18, pass: 20, return: 20, wardrobe: 56, glass: 20, ayran: 20, lemon: 20, pc: 20, cabinet: 20, backdoor: 56, wall: 40, table: 12, oven: 34, dishwasher: 20, pack: 20, shelf: 20, fridge: 48, tea: 20, phone: 20, stairs: 40, gdoor: 40, ydoor: 40, ashtray: 36, bench: 18, radio: 20 };

  function stationSprite(type, kind, on) {
    const bh = BH[type] || 20;
    return sprite('st_' + type + '_' + (kind || '') + (on === false ? '_off' : ''), TS + 6, TS + bh + 6, (g) => {
      const x = 3, y = bh + 3, w = TS, h = TS;
      const cx = x + w / 2, cy = y - bh + h / 2;
      if (type === 'crate') {
        block(g, x, y, w, h, bh, '#c48a52', '#9a6538');
        g.strokeStyle = 'rgba(60,35,15,0.5)'; g.lineWidth = 2;
        for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + 4, y - bh + (h * i) / 3); g.lineTo(x + w - 4, y - bh + (h * i) / 3); g.stroke(); }
        FX.rr(g, x + 8, y - bh + 8, w - 16, h - 16, 9); fl(g, '#e9d3a8'); st(g, 2.5);
        drawIng(g, { kind, state: 'raw', top: [] }, cx, cy + 2, 36);
        return;
      }
      if (type === 'wardrobe') {
        block(g, x, y, w, h, bh, '#55739a', '#6e8db5');
        g.strokeStyle = INK; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(cx, y - bh + h); g.lineTo(cx, y + h); g.stroke();
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.moveTo(x + 7, y - bh + h + 9 + i * 6); g.lineTo(cx - 5, y - bh + h + 9 + i * 6);
          g.moveTo(cx + 5, y - bh + h + 9 + i * 6); g.lineTo(x + w - 7, y - bh + h + 9 + i * 6);
          g.stroke();
        }
        E(g, cx - 5, y + h - 20, 2.5, 4); fl(g, '#ffc83d'); E(g, cx + 5, y + h - 20, 2.5, 4); fl(g, '#ffc83d');
        E(g, cx - 12, cy - 2, 10, 8); fl(g, '#ffffff'); st(g, 2);
        FX.rr(g, cx - 19, cy + 3, 14, 5, 2); fl(g, '#ffffff'); st(g, 2);
        g.beginPath(); g.moveTo(cx + 12, cy); g.lineTo(cx + 5, cy - 5); g.lineTo(cx + 5, cy + 5); g.closePath(); fl(g, '#e0443a'); st(g, 2);
        g.beginPath(); g.moveTo(cx + 12, cy); g.lineTo(cx + 19, cy - 5); g.lineTo(cx + 19, cy + 5); g.closePath(); fl(g, '#e0443a'); st(g, 2);
        return;
      }
      if (type === 'radio') {
        // dolabın üstünde eski usul bir radyo
        block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33');
        FX.rr(g, x + 8, y - bh + 10, w - 16, h - 26, 8); fl(g, '#d0703f'); st(g, 2.5);
        FX.rr(g, x + 13, y - bh + 15, 24, h - 36, 5); fl(g, '#4b3a35'); st(g, 2);
        g.fillStyle = 'rgba(255,255,255,0.25)';
        for (let i = 0; i < 4; i++) g.fillRect(x + 16, y - bh + 19 + i * 6, 18, 2.5);
        FX.rr(g, x + 40, y - bh + 16, 13, 8, 2); fl(g, '#ffe7a8'); st(g, 1.5);
        E(g, x + 46.5, y - bh + 34, 5, 5); fl(g, '#f4ecdc'); st(g, 2);
        g.beginPath(); g.moveTo(x + 14, y - bh + 10); g.lineTo(x + 6, y - bh - 6); st(g, 2.5);
        return;
      }
      if (type === 'bench') {
        // ahşap bank, duvara dayalı
        FX.rr(g, x + 2, y - bh + 14, w - 4, h - 20, 6); fl(g, '#8a5a32'); st(g, 2.5);
        for (let i = 0; i < 3; i++) { FX.rr(g, x + 4, y - bh + 18 + i * 11, w - 8, 8, 3); fl(g, i % 2 ? '#b77b4b' : '#c48a52'); st(g, 2); }
        FX.rr(g, x + 6, y + h - bh + 4, 6, bh - 4, 2); fl(g, '#4b3a35'); st(g, 2);
        FX.rr(g, x + w - 12, y + h - bh + 4, 6, bh - 4, 2); fl(g, '#4b3a35'); st(g, 2);
        return;
      }
      if (type === 'ashtray') {
        // ayaklı metal kül tablası
        E(g, cx, y + h - 4, 18, 6); fl(g, 'rgba(20,15,10,0.25)');
        FX.rr(g, cx - 5, y - bh + 30, 10, h + bh - 36, 3); fl(g, '#6e778c'); st(g, 2.5);
        E(g, cx, y + h - 6, 15, 5); fl(g, '#4b5263'); st(g, 2.5);
        E(g, cx, y - bh + 28, 20, 8); fl(g, '#959db0'); st(g, 2.5);
        E(g, cx, y - bh + 27, 14, 4.5); fl(g, '#3a3f4d');
        g.fillStyle = '#e9e2d0'; g.fillRect(cx - 8, y - bh + 25, 7, 2.5); g.fillRect(cx + 2, y - bh + 27, 6, 2.5);
        g.fillStyle = '#ff8a3d'; g.fillRect(cx - 8, y - bh + 25, 2, 2.5);
        return;
      }
      if (type === 'backdoor') {
        block(g, x, y, w, h, bh, '#6d5a48', '#8a6f55');
        FX.rr(g, x + 8, y + h - bh + 5, w - 16, bh - 7, 4); fl(g, '#a7855f'); st(g, 2.5);
        FX.rr(g, x + 14, y + h - bh + 10, w - 28, 14, 3); fl(g, '#bfe3f2'); st(g, 2);
        FX.rr(g, x + 11, y + h - 20, w - 22, 5, 3); fl(g, '#cdd3dc'); st(g, 2);
        FX.rr(g, cx - 20, y - bh + 12, 40, 20, 5); fl(g, '#ffc83d'); st(g, 2.5);
        g.beginPath(); g.moveTo(cx - 11, y - bh + 22); g.lineTo(cx + 7, y - bh + 22); g.moveTo(cx + 1, y - bh + 17); g.lineTo(cx + 8, y - bh + 22); g.lineTo(cx + 1, y - bh + 27); st(g, 3);
        return;
      }
      if (type === 'pc') {
        block(g, x, y, w, h, bh, '#cdd3dc', '#959db0');
        FX.rr(g, x + 10, y - bh + 4, w - 20, h - 28, 6); fl(g, '#2b2f3f'); st(g, 2.5);
        FX.rr(g, x + 15, y - bh + 9, w - 30, h - 38, 3); fl(g, '#1d5a4a');
        g.strokeStyle = '#6ff0b5'; g.lineWidth = 2;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 19, y - bh + 15 + i * 6); g.lineTo(x + 19 + [20, 12, 24][i], y - bh + 15 + i * 6); g.stroke(); }
        FX.rr(g, cx - 4, y - bh + h - 25, 8, 6, 2); fl(g, '#6e778c');
        FX.rr(g, x + 12, y - bh + h - 18, w - 24, 11, 3); fl(g, '#e9edf3'); st(g, 2);
        return;
      }
      if (type === 'cabinet') {
        block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33');
        g.beginPath(); g.moveTo(x + 9, y - bh + 24); g.lineTo(x + 32, y - bh + 24); g.lineTo(x + 28, y - bh + 48); g.lineTo(x + 13, y - bh + 48); g.closePath(); fl(g, '#3d7bff'); st(g, 2.5);
        E(g, x + 20, y - bh + 24, 11, 4); fl(g, '#8cc4e0'); st(g, 2);
        FX.rr(g, x + 37, y - bh + 22, 14, 26, 5); fl(g, '#8fd4ff'); st(g, 2.5);
        FX.rr(g, x + 39, y - bh + 13, 10, 10, 3); fl(g, '#ff8a3d'); st(g, 2);
        g.beginPath(); g.moveTo(x + 48, y - bh + 16); g.lineTo(x + 55, y - bh + 14); st(g, 3);
        FX.rr(g, x + 12, y - bh + 5, 27, 13, 4); fl(g, '#ffd84a'); st(g, 2.5);
        return;
      }
      if (type === 'trash') {
        block(g, x + 6, y, w - 12, h, bh, '#5d6e4c', '#4a593b');
        E(g, cx, cy, w * 0.3, h * 0.28); fl(g, '#2c3326'); st(g, 2.5);
        return;
      }
      if (type === 'bar') { block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33'); return; }
      if (type === 'oven') {
        // taş fırın: kubbe, ağzında ateş
        block(g, x, y, w, h, 20, '#cdd3dc', '#959db0');
        g.beginPath();
        g.moveTo(x + 4, y - 20 + h - 6); g.lineTo(x + 4, y - bh + 12);
        g.quadraticCurveTo(x + 4, y - bh - 6, cx, y - bh - 6);
        g.quadraticCurveTo(x + w - 4, y - bh - 6, x + w - 4, y - bh + 12);
        g.lineTo(x + w - 4, y - 20 + h - 6); g.closePath();
        fl(g, '#b5573c'); st(g, 3);
        g.fillStyle = 'rgba(0,0,0,0.16)';
        for (let i = 0; i < 5; i++) g.fillRect(x + 8 + (i % 2) * 14, y - bh + 4 + i * 9, 22, 3);
        g.beginPath(); g.moveTo(cx - 16, y - 20 + h - 6); g.lineTo(cx - 16, y - bh + 30); g.quadraticCurveTo(cx, y - bh + 16, cx + 16, y - bh + 30); g.lineTo(cx + 16, y - 20 + h - 6); g.closePath(); fl(g, '#2b1a12'); st(g, 2.5);
        return;
      }
      if (type === 'fridge') {
        block(g, x + 2, y, w - 4, h, bh, '#e9edf3', '#cdd3dc');
        FX.rr(g, x + 8, y + h - bh + 4, w - 16, bh - 8, 4); fl(g, 'rgba(150,205,240,0.55)'); st(g, 2.5);
        for (let i = 0; i < 4; i++) bottle(g, x + 16 + i * 11, y + h - bh + 22, 16, ['cola', 'gazoz', 'salgam', 'water'][i]);
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 10, y + h - bh + 6, 4, bh - 12);
        FX.rr(g, x + 10, y - bh + 10, w - 20, 16, 4); fl(g, '#e0302a'); st(g, 2);
        FX.text(g, 'SOĞUK', cx, y - bh + 18.5, 10, '#ffffff', { weight: 800, shadow: false });
        return;
      }
      if (type === 'shelf') {
        // paket rafı: iki gözlü, numaralı
        block(g, x, y, w, h, bh, '#8e5a33', '#6e4426');
        for (let i = 0; i < 2; i++) { FX.rr(g, x + 6 + i * 27, y - bh + 8, 25, h - 16, 4); fl(g, '#3d2a1c'); st(g, 2); }
        return;
      }
      if (type === 'phone') {
        block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33');
        // yazar kasa
        FX.rr(g, x + 6, y - bh + 14, 30, 30, 5); fl(g, '#2b2f3f'); st(g, 2.5);
        FX.rr(g, x + 10, y - bh + 18, 22, 9, 2); fl(g, '#6ff0b5');
        g.fillStyle = '#cdd3dc'; for (let i = 0; i < 6; i++) g.fillRect(x + 10 + (i % 3) * 8, y - bh + 31 + Math.floor(i / 3) * 6, 5, 4);
        // telefon
        FX.rr(g, x + 38, y - bh + 26, 20, 16, 4); fl(g, '#c8312b'); st(g, 2.5);
        g.beginPath(); g.moveTo(x + 36, y - bh + 24); g.quadraticCurveTo(x + 48, y - bh + 12, x + 60, y - bh + 24); st(g, 5); g.beginPath(); g.moveTo(x + 36, y - bh + 24); g.quadraticCurveTo(x + 48, y - bh + 12, x + 60, y - bh + 24); st(g, 2.5, '#e0443a');
        return;
      }
      const steel = ['counter', 'board', 'pass', 'return', 'sink', 'rack', 'pack', 'dishwasher'].includes(type);
      if (type === 'stove' || type === 'fryer' || type === 'pot') block(g, x, y, w, h, bh, '#3d4256', '#2b2f3f');
      else if (type === 'glass' || type === 'ayran' || type === 'lemon' || type === 'tea') block(g, x, y, w, h, bh, '#b77b4b', '#8e5a33');
      else block(g, x, y, w, h, bh, '#cdd3dc', '#959db0');
      if (steel) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y - bh + 4); g.lineTo(x + w - 4, y - bh + 4); g.stroke(); }
      if (type === 'board') {
        FX.rr(g, x + 9, y - bh + 11, w - 18, h - 22, 8); fl(g, '#d9a066'); st(g, 2.5);
        g.strokeStyle = 'rgba(120,70,30,0.35)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x + 16, y - bh + 20); g.lineTo(x + w - 16, y - bh + 20); g.moveTo(x + 16, y - bh + h - 20); g.lineTo(x + w - 16, y - bh + h - 20); g.stroke();
        FX.rr(g, x + w - 16, y - bh + 7, 7, 23, 3); fl(g, '#e9edf3'); st(g, 2);
        FX.rr(g, x + w - 16, y - bh + 27, 7, 11, 3); fl(g, '#3a2a1e'); st(g, 2);
      } else if (type === 'stove') {
        E(g, cx, cy, 23, 20); fl(g, '#23263a'); st(g, 2.5);
        E(g, cx, cy, 16, 13); st(g, 2, '#ff7b39');
        E(g, cx, cy - 2, 22, 18); fl(g, '#4b5064'); st(g, 3);
        E(g, cx, cy - 2, 17, 12); fl(g, '#353949');
        FX.rr(g, cx + 19, cy - 5, 16, 6, 3); fl(g, '#2a2d3a'); st(g, 2);
      } else if (type === 'fryer') {
        FX.rr(g, x + 8, y - bh + 8, w - 16, h - 16, 6); fl(g, '#9aa3b8'); st(g, 2.5);
        FX.rr(g, x + 12, y - bh + 12, w - 24, h - 24, 4); fl(g, '#e3b34a');
        g.strokeStyle = 'rgba(120,80,20,0.4)'; g.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 16, y - bh + 18 + i * 7); g.lineTo(x + w - 16, y - bh + 18 + i * 7); g.stroke(); }
      } else if (type === 'pot') {
        E(g, cx, cy, 23, 20); fl(g, '#23263a'); st(g, 2.5);
      } else if (type === 'sink') {
        FX.rr(g, x + 7, y - bh + 9, w - 14, h - 16, 10); fl(g, '#8a93a8'); st(g, 2.5);
        FX.rr(g, x + 11, y - bh + 13, w - 22, h - 24, 8); fl(g, '#8cc4e0');
        FX.rr(g, cx - 4, y - bh + 2, 8, 13, 3); fl(g, '#c9ced8'); st(g, 2);
      } else if (type === 'dishwasher') {
        FX.rr(g, x + 6, y - bh + 6, w - 12, h - 12, 6); fl(g, '#e9edf3'); st(g, 2.5);
        FX.rr(g, x + 10, y - bh + 10, w - 20, 12, 3); fl(g, '#2b2f3f'); st(g, 2);
        E(g, x + 16, y - bh + 16, 2.5, 2.5); fl(g, '#7dffb0');
        for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 14, y - bh + 30 + i * 6); g.lineTo(x + w - 14, y - bh + 30 + i * 6); st(g, 1.5, 'rgba(40,50,70,0.35)'); }
      } else if (type === 'rack') {
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x + 11 + i * 10.5, y - bh + 9); g.lineTo(x + 11 + i * 10.5, y - bh + h - 9); st(g, 2, '#8a93a8'); }
      } else if (type === 'pass') {
        g.fillStyle = 'rgba(255,170,60,0.22)';
        g.fillRect(x + 2, y - bh + 2, w - 4, h - 4);
        FX.rr(g, x + 5, y - bh - 5, w - 10, 7, 3); fl(g, '#ff9a3d'); st(g, 2);
      } else if (type === 'return') {
        FX.rr(g, x + 7, y - bh + 7, w - 14, h - 14, 6); fl(g, '#aab3c4'); st(g, 2);
        g.strokeStyle = 'rgba(40,50,70,0.35)'; g.lineWidth = 2;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 12, y - bh + 16 + i * 11); g.lineTo(x + w - 12, y - bh + 16 + i * 11); g.stroke(); }
      } else if (type === 'pack') {
        // paket tezgahı: kağıt rulosu ve bant
        g.fillStyle = 'rgba(217,178,122,0.5)'; g.fillRect(x + 6, y - bh + 6, w - 12, h - 12);
        E(g, x + 14, y - bh + 14, 7, 7); fl(g, '#c99659'); st(g, 2); E(g, x + 14, y - bh + 14, 2.5, 2.5); fl(g, '#8a5a32');
        FX.rr(g, x + w - 24, y - bh + 8, 16, 10, 3); fl(g, '#e9edf3'); st(g, 2);
      } else if (type === 'glass') {
        for (let i = 0; i < 3; i++) glass(g, x + 16 + i * 16, cy + 4, 30, null, 0);
      } else if (type === 'ayran' || type === 'lemon') {
        const col = type === 'ayran' ? '#eef3fb' : '#ffd84a';
        FX.rr(g, x + 11, y - bh + 0, w - 22, h - 20, 10); fl(g, col); st(g, 3);
        FX.rr(g, x + 16, y - bh + 5, w - 32, 16, 6); fl(g, type === 'ayran' ? '#3d7bff' : '#2fbf71'); st(g, 2);
        FX.rr(g, cx - 4, y - bh + h - 27, 8, 9, 2); fl(g, '#8a93a8'); st(g, 2);
      } else if (type === 'tea') {
        // çaydanlık takımı: altta büyük, üstte demlik
        FX.rr(g, x + 14, y - bh + 14, 30, 32, 8); fl(g, '#c9ced8'); st(g, 2.5);
        E(g, x + 29, y - bh + 14, 13, 5); fl(g, '#9aa3b8'); st(g, 2);
        FX.rr(g, x + 20, y - bh + 2, 18, 13, 5); fl(g, '#e9edf3'); st(g, 2.5);
        E(g, x + 29, y - bh + 2, 5, 2.5); fl(g, '#9aa3b8'); st(g, 1.5);
        g.beginPath(); g.moveTo(x + 44, y - bh + 26); g.quadraticCurveTo(x + 54, y - bh + 26, x + 54, y - bh + 18); st(g, 4); g.beginPath(); g.moveTo(x + 44, y - bh + 26); g.quadraticCurveTo(x + 54, y - bh + 26, x + 54, y - bh + 18); st(g, 2, '#c9ced8');
        for (let i = 0; i < 2; i++) teaGlass(g, x + 52 - i * 40 + (i ? 0 : 0), y - bh + 50, 18, 0);
      }
      if (on === false) { g.fillStyle = 'rgba(30,34,52,0.18)'; g.fillRect(x, y - bh, w, h + bh); }
    });
  }
  // duvar: cins + komşuluk maskesi + (salon için) duvar boyası
  function wallSprite(kind, mask, wall) {
    const bh = BH.wall;
    const ws = wall || D.WALLS[0];
    return sprite('wall_' + kind + mask + '_' + ws.id, TS + 4, TS + bh + 4, (g) => {
      const x = 2, y = bh + 2, w = TS, h = TS;
      const hall = kind !== '#';
      const top = hall ? '#4b3a35' : '#424a5e';
      const front = hall ? ws.a : '#e8e4da';
      g.fillStyle = top; g.fillRect(x, y - bh, w, h);
      if (!(mask & 8)) {
        g.fillStyle = front; g.fillRect(x, y + h - bh, w, bh);
        if (hall) {
          g.fillStyle = ws.b; g.fillRect(x, y + h - 12, w, 12);
          if (ws.brick) {
            g.fillStyle = 'rgba(255,255,255,0.14)';
            for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) g.fillRect(x + ((r % 2) * 8) + i * 16, y + h - bh + 3 + r * 8, 13, 5);
          } else if (ws.panel) {
            g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1.5;
            for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + i * 13, y + h - bh); g.lineTo(x + i * 13, y + h - 12); g.stroke(); }
          } else {
            g.fillStyle = 'rgba(255,255,255,0.16)';
            for (let i = 0; i < 4; i++) g.fillRect(x + 5 + i * 16, y + h - bh + 4, 5, bh - 18);
          }
          if (kind === 'w') {
            // pencere: gökyüzü rengi ayrıca gece katmanında değişir
            FX.rr(g, x + 9, y + h - bh + 3, w - 18, bh - 17, 3); g.fillStyle = '#9fd3f0'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
            g.beginPath(); g.moveTo(cxOf(x, w), y + h - bh + 3); g.lineTo(cxOf(x, w), y + h - 14); st(g, 2);
            g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 13, y + h - bh + 6, 4, bh - 24);
          }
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
  const cxOf = (x, w) => x + w / 2;
  // çit (bahçe) ve korkuluk (teras): alçak, arkası görünür
  function fenceSprite(kind, mask) {
    const bh = 26;
    return sprite('fence_' + kind + mask, TS + 4, TS + bh + 4, (g) => {
      const x = 2, y = bh + 2, w = TS, h = TS;
      if (kind === 'g') {
        // çalı çit
        for (let i = 0; i < 4; i++) { E(g, x + 8 + i * 16, y + h * 0.45, 13, 16); fl(g, i % 2 ? '#3f8a44' : '#4f9a4a'); st(g, 2.5); }
        g.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 4; i++) { E(g, x + 5 + i * 16, y + h * 0.36, 4, 3); g.fill(); }
        g.fillStyle = '#e86a8a'; for (let i = 0; i < 3; i++) { E(g, x + 12 + i * 20, y + h * 0.4 + (i % 2) * 8, 2.6, 2.6); g.fill(); }
      } else {
        // teras korkuluğu: ahşap üst bant, metal dikmeler, cam
        g.fillStyle = 'rgba(170,215,240,0.3)'; g.fillRect(x, y + h * 0.3, w, h * 0.42);
        g.strokeStyle = INK; g.lineWidth = 2.5;
        for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(x + i * 16, y + h * 0.28); g.lineTo(x + i * 16, y + h * 0.74); g.stroke(); }
        FX.rr(g, x - 1, y + h * 0.2, w + 2, 9, 3); fl(g, '#8a5a32'); st(g, 2.5);
      }
    });
  }
  function stairsSprite(dir) {
    const bh = BH.stairs;
    return sprite('stairs_' + dir, TS + 4, TS + bh + 4, (g) => {
      const x = 2, y = bh + 2, w = TS, h = TS;
      g.fillStyle = '#4b3a35'; g.fillRect(x, y - bh, w, h);
      // basamaklar yukarı doğru küçülür
      for (let i = 0; i < 6; i++) {
        const yy = y + h - 8 - i * 11;
        g.fillStyle = i % 2 ? '#b07a52' : '#c4874f';
        g.fillRect(x + 3, yy - 9, w - 6, 9);
        g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x + 3, yy - 9, w - 6, 9);
      }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 3, y - bh, w - 6, 16);
      g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, y - bh, w, h + bh - 4);
      g.beginPath(); g.moveTo(x + 6, y + h - 6); g.lineTo(x + 6, y - bh + 10); st(g, 4, '#6e4426');
    });
  }
  function gdoorSprite() {
    const bh = BH.gdoor;
    return sprite('gdoor', TS + 4, TS + bh + 4, (g) => {
      const x = 2, y = bh + 2, w = TS, h = TS;
      g.fillStyle = '#4b3a35'; g.fillRect(x, y - bh, w, h);
      FX.rr(g, x + 6, y - bh + 4, w - 12, h + bh - 12, 4); fl(g, '#6e4426'); st(g, 2.5);
      FX.rr(g, x + 11, y - bh + 9, w - 22, h + bh - 26, 3); fl(g, 'rgba(160,215,180,0.7)'); st(g, 2);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 14, y - bh + 12, 4, h + bh - 34);
      E(g, x + w - 15, y + h / 2 - 6, 2.5, 2.5); fl(g, '#ffc83d');
    });
  }
  // avlu kapısı: mutfaktan arka avluya çıkan yeşil metal kapı
  function ydoorSprite() {
    const bh = BH.ydoor;
    return sprite('ydoor', TS + 4, TS + bh + 4, (g) => {
      const x = 2, y = bh + 2, w = TS, h = TS;
      g.fillStyle = '#3a3f4d'; g.fillRect(x, y - bh, w, h);
      FX.rr(g, x + 6, y - bh + 4, w - 12, h + bh - 12, 4); fl(g, '#3f7a63'); st(g, 2.5);
      FX.rr(g, x + 12, y - bh + 10, w - 24, 18, 3); fl(g, 'rgba(190,230,245,0.75)'); st(g, 2);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + 12, y - bh + 40); g.lineTo(x + w - 12, y - bh + 40); g.moveTo(x + 12, y - bh + 52); g.lineTo(x + w - 12, y - bh + 52); g.stroke();
      FX.rr(g, x + w - 20, y + h / 2 - 12, 9, 4, 2); fl(g, '#cdd3dc'); st(g, 1.5);
    });
  }
  function plantSprite() {
    return sprite('plant', TS, TS + 56, (g) => {
      const cx = TS / 2, by = TS + 46;
      g.lineJoin = 'round';
      E(g, cx, by + 4, 22, 6); fl(g, 'rgba(30,15,5,0.25)');
      const leafs = [[-0.9, 27, '#3f9a4a'], [0.9, 27, '#3f9a4a'], [-0.45, 38, '#52b45a'], [0.45, 38, '#52b45a'], [0, 43, '#66c46a']];
      for (const [a, l, c] of leafs) {
        g.save(); g.translate(cx, by - 27); g.rotate(a);
        E(g, 0, -l * 0.5, 8, l * 0.55); fl(g, c); st(g, 2.5);
        g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -l * 0.9); st(g, 1.5, 'rgba(255,255,255,0.45)');
        g.restore();
      }
      g.beginPath(); g.moveTo(cx - 18, by - 29); g.lineTo(cx + 18, by - 29); g.lineTo(cx + 14, by); g.lineTo(cx - 14, by); g.closePath();
      fl(g, '#d0703f'); st(g, 3);
      FX.rr(g, cx - 21, by - 34, 42, 9, 4); fl(g, '#e0834f'); st(g, 3);
    });
  }
  // duvar panoları: küçük çerçeveli resimler
  function posterSprite(id) {
    return sprite('poster_' + id, 50, 36, (g) => {
      FX.rr(g, 2, 2, 46, 32, 3); fl(g, id === 'menu' ? '#2b2f3f' : '#8a5a32'); st(g, 2.5);
      g.save(); g.beginPath(); g.rect(6, 6, 38, 24); g.clip();
      const R = (c) => { g.fillStyle = c; g.fillRect(6, 6, 38, 24); };
      if (id === 'bogaz') {
        R('#f4b06a'); g.fillStyle = '#3e6ea8'; g.fillRect(6, 20, 38, 10);
        g.fillStyle = '#2b2f3f'; g.fillRect(8, 15, 30, 2); g.fillRect(12, 9, 2, 8); g.fillRect(32, 9, 2, 8);
        g.beginPath(); g.moveTo(13, 10); g.quadraticCurveTo(23, 18, 33, 10); st(g, 1, '#2b2f3f');
      } else if (id === 'kapadokya') {
        R('#9fd3f0'); g.fillStyle = '#d9a066'; g.beginPath(); g.moveTo(6, 30); g.lineTo(14, 18); g.lineTo(20, 24); g.lineTo(28, 16); g.lineTo(44, 30); g.fill();
        for (const [bx, by, c] of [[14, 11, '#e0302a'], [26, 9, '#ffc83d'], [36, 13, '#2f6fa8']]) { E(g, bx, by, 4, 4.5); fl(g, c); g.fillStyle = '#6e4426'; g.fillRect(bx - 1, by + 5, 2, 2); }
      } else if (id === 'menu') {
        R('#1f2a24');
        g.fillStyle = '#f4ecdc'; for (let i = 0; i < 4; i++) { g.fillRect(9, 9 + i * 5, 16 - (i % 2) * 4, 1.6); g.fillRect(33, 9 + i * 5, 7, 1.6); }
      } else if (id === 'tarihi') {
        R('#c9b08a'); g.fillStyle = '#7a5a3a'; g.fillRect(10, 14, 30, 16); g.fillStyle = '#5a4028'; g.fillRect(14, 18, 8, 12); g.fillRect(27, 18, 9, 6);
        g.fillStyle = 'rgba(60,40,20,0.3)'; g.fillRect(6, 6, 38, 4);
      } else if (id === 'domates') {
        R('#f4ecdc'); tomato(g, 19, 19, 16, 'raw'); E(g, 33, 20, 6, 6); fl(g, '#ffcf3d'); st(g, 1.2);
      } else if (id === 'futbol') {
        R('#3f9a4a'); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.strokeRect(8, 8, 34, 20); g.beginPath(); g.moveTo(25, 8); g.lineTo(25, 28); g.stroke();
        for (let i = 0; i < 5; i++) { E(g, 12 + i * 6.5, 18, 2, 2); fl(g, i % 2 ? '#e0302a' : '#ffc83d'); }
      } else if (id === 'galata') {
        R('#f2c27a'); g.fillStyle = '#7a4a3a'; g.fillRect(21, 12, 8, 18);
        g.beginPath(); g.moveTo(20, 12); g.lineTo(25, 4); g.lineTo(30, 12); g.closePath(); g.fillStyle = '#3e5585'; g.fill();
        g.fillStyle = '#5a3a2a'; g.fillRect(6, 24, 38, 6);
      } else if (id === 'cay') {
        R('#f4e2c0'); teaGlass(g, 25, 18, 22, 1);
      } else R('#ddd');
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(6, 6, 38, 24);
    });
  }
  // gece ışığı: yumuşak sarı halka (toplamalı karıştırmayla çizilir)
  function glowSprite(r, col) {
    return sprite('glow_' + r + col, r * 2, r * 2, (g) => {
      const gr = g.createRadialGradient(r, r, 0, r, r, r);
      gr.addColorStop(0, col);
      gr.addColorStop(0.45, col.replace(/[\d.]+\)$/, '0.22)'));
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    });
  }

  K.Art = {
    INK, E, fl, st, LW, NUM, MUTED,
    tomato, lettuce, bun, meat, cheese, potato, fish, onion, mushroomIng, lavash, kiyma, sucuk, adana, chicken, lentil, pideBase, lahmacunBase, soupBowl, durum,
    plateBase, friesCone, glass, teaGlass, bottle, drinkIcon, bagItem, dirtyStack, cleanSet, stinkLines, cardBox, drawRobot,
    drawIng, burgerStack, plateContents, drawPlate, drawItem, dishIcon, prepIt,
    wrapLines, fitText, rrPath, panel, button, badge, stars, cloud, scissors, ribbonBand, bow, shopIcon, platBadge,
    sprite, block, BH, stationSprite, wallSprite, fenceSprite, stairsSprite, gdoorSprite, ydoorSprite, plantSprite, posterSprite, glowSprite,
  };
})();
