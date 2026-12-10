/* Yapboz tabloları: koddan çizilen, fırça darbeli manzara resimleri.
   Her tablo parça parça üretilir (job.step), böylece oyun sırasında takılma olmaz. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U;
  const S = 840; // tablo çözünürlüğü
  const SM = 280; // fırça renkleri için örnekleme çözünürlüğü
  const TAU = Math.PI * 2;
  const rgba = U.rgba;

  // ---------- yardımcılar ----------
  const lin = (g, x0, y0, x1, y1, st) => { const gr = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  const glow = (g, x, y, r, c, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(c, a)); gr.addColorStop(0.45, rgba(c, a * 0.45)); gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  const ell = (g, x, y, rx, ry, a) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU); };
  // tepe silueti: sinüs toplamı; flat: tepeler düzleşir (plato)
  function ridge(g, r, base, amp, col, o) {
    o = o || {};
    const f0 = r() * 6, f1 = r() * 6, f2 = r() * 6, k = o.k || 1;
    g.beginPath(); g.moveTo(0, S);
    for (let x = 0; x <= S + 6; x += 5) {
      const u = x / S;
      let y = base - amp * (0.55 * Math.sin(u * 5.1 * k + f0) + 0.3 * Math.sin(u * 11.3 * k + f1) + 0.15 * Math.sin(u * 23 * k + f2));
      if (o.flat) y = Math.max(y, base - amp * 0.42);
      if (o.peaks) y = base - amp * Math.abs(Math.sin(u * 3.2 * k + f0)) - amp * 0.35 * Math.abs(Math.sin(u * 9 * k + f1));
      g.lineTo(x, y);
    }
    g.lineTo(S, S); g.closePath(); g.fillStyle = col; g.fill();
  }
  function birds(g, r, n, x0, y0, w, h, col) {
    g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * w, y = y0 + r() * h, s = 6 + r() * 9;
      g.lineWidth = Math.max(1.5, s * 0.22);
      g.beginPath(); g.moveTo(x - s, y - s * 0.2); g.quadraticCurveTo(x - s * 0.4, y - s * 0.75, x, y); g.quadraticCurveTo(x + s * 0.4, y - s * 0.75, x + s, y - s * 0.2); g.stroke();
    }
  }
  let GRAIN = null;
  function grain() {
    if (GRAIN) return GRAIN;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = 100 + Math.random() * 56; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
    // tuval dokusu: ince çapraz çizgiler
    g.globalAlpha = 0.08; g.strokeStyle = '#000'; g.lineWidth = 1;
    for (let i = -128; i < 256; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); }
    GRAIN = c;
    return c;
  }

  // ---------- 1. Kapadokya'da Sabah ----------
  function balloon(g, x, y, R, cols, a) {
    g.save();
    g.globalAlpha = a;
    g.strokeStyle = '#4a3324'; g.lineWidth = Math.max(1, R * 0.035);
    g.beginPath(); g.moveTo(x - R * 0.3, y + R * 1.04); g.lineTo(x - R * 0.13, y + R * 1.42); g.moveTo(x + R * 0.3, y + R * 1.04); g.lineTo(x + R * 0.13, y + R * 1.42); g.stroke();
    g.fillStyle = '#7a4e2c'; g.fillRect(x - R * 0.15, y + R * 1.4, R * 0.3, R * 0.22);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - R * 0.15, y + R * 1.53, R * 0.3, R * 0.09);
    const env = () => {
      g.beginPath(); g.moveTo(x, y - R);
      g.bezierCurveTo(x + R * 1.28, y - R, x + R * 1.05, y + R * 0.55, x + R * 0.32, y + R * 1.05);
      g.lineTo(x - R * 0.32, y + R * 1.05);
      g.bezierCurveTo(x - R * 1.05, y + R * 0.55, x - R * 1.28, y - R, x, y - R);
      g.closePath();
    };
    env(); g.fillStyle = cols[0]; g.fill();
    g.save(); env(); g.clip();
    // dilimler: tepeden ağza inen kavisli şeritler
    const cx = (i) => [x + i * R * 0.56, y - R * 0.15, x + i * R * 0.105, y + R * 1.06];
    for (let i = -4; i < 4; i++) {
      if ((i + 4) % 2) continue;
      const a1 = cx(i), a2 = cx(i + 1);
      g.beginPath(); g.moveTo(x, y - R);
      g.quadraticCurveTo(a1[0], a1[1], a1[2], a1[3]);
      g.lineTo(a2[2], a2[3]);
      g.quadraticCurveTo(a2[0], a2[1], x, y - R);
      g.fillStyle = cols[1 + (((i + 4) / 2) % (cols.length - 1))];
      g.fill();
    }
    const hl = g.createRadialGradient(x - R * 0.42, y - R * 0.45, R * 0.05, x, y, R * 1.45);
    hl.addColorStop(0, 'rgba(255,255,255,0.5)'); hl.addColorStop(0.45, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(40,10,0,0.45)');
    g.fillStyle = hl; g.fillRect(x - R * 1.4, y - R * 1.1, R * 2.8, R * 2.3);
    g.restore();
    g.fillStyle = U.shade(cols[0], -0.4); g.fillRect(x - R * 0.33, y + R * 0.99, R * 0.66, R * 0.08);
    g.restore();
  }
  const KAPADOKYA = {
    name: 'Kapadokya\'da Sabah',
    bg(g, r) {
      g.fillStyle = lin(g, 0, 0, 0, S * 0.66, [[0, '#4a80c2'], [0.4, '#9db4d8'], [0.72, '#f0c19b'], [1, '#ffd59c']]);
      g.fillRect(0, 0, S, S);
      glow(g, S * 0.8, S * 0.6, S * 0.45, '#fff0c4', 0.85);
      for (let i = 0; i < 8; i++) { g.fillStyle = rgba('#fff3e4', 0.22 + r() * 0.2); ell(g, r() * S, S * (0.1 + r() * 0.32), S * (0.07 + r() * 0.12), S * (0.01 + r() * 0.012)); g.fill(); }
      ridge(g, r, S * 0.6, S * 0.08, '#d9b096', { flat: true });
      ridge(g, r, S * 0.645, S * 0.05, '#c99573', { flat: true, k: 1.4 });
      g.fillStyle = lin(g, 0, S * 0.66, 0, S, [[0, '#d6a173'], [1, '#9a6744']]);
      g.fillRect(0, S * 0.68, S, S * 0.32);
      const chim = (x, base, w, h, hz, win) => {
        const mx = (c) => (hz ? U.mix(c, '#ecd0b6', hz) : c);
        const nw = w * 0.13, ny = base - h * 0.86;
        const body = () => {
          g.beginPath();
          g.moveTo(x - w / 2, base);
          g.bezierCurveTo(x - w * 0.34, base - h * 0.3, x - nw * 1.5, base - h * 0.62, x - nw, ny);
          g.lineTo(x + nw, ny);
          g.bezierCurveTo(x + nw * 1.5, base - h * 0.62, x + w * 0.34, base - h * 0.3, x + w / 2, base);
          g.closePath();
        };
        body();
        g.fillStyle = mx('#f2d6b3');
        g.fill();
        g.save();
        body();
        g.clip();
        g.fillStyle = lin(g, x - w * 0.05, 0, x + w * 0.5, 0, [[0, rgba(mx('#c2926b'), 0)], [1, rgba(mx('#b3825c'), 0.9)]]);
        g.fillRect(x - w * 0.05, ny - 4, w * 0.6, h);
        g.strokeStyle = rgba(mx('#a77754'), 0.45);
        g.lineWidth = Math.max(1, w * 0.012);
        for (let k = 0; k < 7; k++) {
          const sx = x + (r() - 0.5) * w * 0.7;
          g.beginPath(); g.moveTo(sx, base); g.quadraticCurveTo(sx + (x - sx) * 0.4, base - h * 0.5, x + (sx - x) * 0.2, ny + h * 0.08); g.stroke();
        }
        g.restore();
        // bazalt şapka
        g.fillStyle = mx('#6e4632');
        ell(g, x, ny + nw * 0.1, nw * 1.75, nw * 0.62); g.fill();
        g.beginPath(); g.moveTo(x - nw * 1.6, ny); g.quadraticCurveTo(x - nw * 0.4, ny - nw * 1.9, x + nw * 1.3, ny - nw * 0.3); g.closePath(); g.fill();
        g.fillStyle = mx('#8c5d43');
        ell(g, x - nw * 0.5, ny - nw * 0.55, nw * 0.7, nw * 0.35, -0.4); g.fill();
        if (win) for (let k = 0; k < 2; k++) if (r() < 0.8) {
          const wy = base - h * (0.2 + k * 0.24), wx = x + (r() - 0.5) * w * 0.28 * (1 - k * 0.3), ww = w * 0.035;
          g.fillStyle = '#4e3224';
          g.beginPath(); g.moveTo(wx - ww, wy); g.lineTo(wx - ww, wy - ww * 1.3); g.arc(wx, wy - ww * 1.3, ww, Math.PI, 0); g.lineTo(wx + ww, wy); g.closePath(); g.fill();
        }
      };
      for (let i = 0; i < 12; i++) chim(S * (0.02 + i * 0.085 + r() * 0.03), S * (0.7 + r() * 0.015), S * (0.05 + r() * 0.03), S * (0.08 + r() * 0.05), 0.45, false);
      ridge(g, r, S * 0.76, S * 0.03, '#c99067', { k: 1.6 });
      for (let i = 0; i < 80; i++) {
        const y = S * (0.74 + r() * 0.26), q = y / S;
        g.fillStyle = rgba(r() < 0.5 ? '#7d8a45' : '#5f6d34', 0.9);
        ell(g, r() * S, y, S * 0.012 * q, S * 0.007 * q); g.fill();
      }
      for (let i = 0; i < 6; i++) chim(S * (0.06 + i * 0.17 + r() * 0.05), S * (0.82 + r() * 0.02), S * (0.11 + r() * 0.04), S * (0.15 + r() * 0.06), 0.15, true);
      ridge(g, r, S * 0.9, S * 0.025, '#b67f58', { k: 1.2 });
      chim(S * 0.1, S * 1.0, S * 0.24, S * 0.34, 0, true);
      chim(S * 0.88, S * 1.01, S * 0.22, S * 0.3, 0, true);
      chim(S * 0.68, S * 1.02, S * 0.15, S * 0.2, 0, true);
    },
    flow(x, y, r) { return y < 0.62 ? Math.sin(y * 20) * 0.12 + (r() - 0.5) * 0.25 : -1.2 + (r() - 0.5) * 0.9; },
    fg(g, r) {
      const B = [
        [0.62, 0.48, 0.018, ['#06d6a0', '#ef476f'], 0.7], [0.3, 0.5, 0.016, ['#f72585', '#4cc9f0'], 0.7], [0.88, 0.15, 0.026, ['#3a86ff', '#ff006e'], 0.78],
        [0.08, 0.13, 0.026, ['#ff7b00', '#ffd60a'], 0.8], [0.46, 0.38, 0.026, ['#d62828', '#fcbf49'], 0.82], [0.38, 0.11, 0.036, ['#8338ec', '#ffbe0b'], 0.88],
        [0.56, 0.2, 0.05, ['#2a9d8f', '#f4f1de', '#e76f51'], 0.95], [0.77, 0.36, 0.062, ['#ffb703', '#fb8500', '#023047'], 1], [0.2, 0.34, 0.086, ['#e63946', '#ffd166', '#1d3557'], 1],
      ];
      for (const b of B) balloon(g, S * b[0], S * b[1], S * b[2], b[3], b[4]);
      birds(g, r, 3, S * 0.6, S * 0.06, S * 0.25, S * 0.08, 'rgba(60,40,50,0.7)');
    },
  };

  // ---------- 2. Boğaz'da Akşam ----------
  const BOGAZ = {
    name: 'Boğaz\'da Akşam',
    bg(g, r) {
      g.fillStyle = lin(g, 0, 0, 0, S * 0.6, [[0, '#231a46'], [0.32, '#653870'], [0.6, '#cf6479'], [0.82, '#f5a15d'], [1, '#ffd087']]);
      g.fillRect(0, 0, S, S * 0.61);
      glow(g, S * 0.62, S * 0.54, S * 0.4, '#ffd99a', 0.7);
      for (let i = 0; i < 9; i++) { g.fillStyle = rgba(i % 2 ? '#ff9c8a' : '#ffc4a0', 0.18 + r() * 0.18); ell(g, r() * S, S * (0.22 + r() * 0.26), S * (0.1 + r() * 0.16), S * (0.008 + r() * 0.01)); g.fill(); }
      g.fillStyle = '#ffe6ad'; circ(g, S * 0.62, S * 0.535, S * 0.065); g.fill();
      g.fillStyle = lin(g, 0, S * 0.6, 0, S, [[0, '#f0a26b'], [0.22, '#b85f78'], [0.55, '#4a3466'], [1, '#191632']]);
      g.fillRect(0, S * 0.6, S, S * 0.4);
      // karşı kıyı
      ridge(g, r, S * 0.597, S * 0.012, '#7a4a6c', { k: 2 });
      g.fillStyle = lin(g, 0, S * 0.6, 0, S, [[0, '#f0a26b'], [0.22, '#b85f78'], [0.55, '#4a3466'], [1, '#191632']]);
      g.fillRect(0, S * 0.603, S, S * 0.4);
      // güneş yolu
      for (let i = 0; i < 70; i++) {
        const t = i / 70, y = S * (0.61 + t * 0.39), w = S * (0.02 + t * 0.09) * (0.4 + r() * 0.8);
        g.fillStyle = rgba('#ffd89a', 0.55 * (1 - t) + 0.1);
        g.fillRect(S * 0.62 - w / 2 + (r() - 0.5) * S * 0.04 * (1 + t * 2), y, w, 2 + r() * 2);
      }
    },
    flow(x, y, r) { return (r() - 0.5) * 0.18 + (y > 0.6 ? Math.sin(x * 30) * 0.05 : 0); },
    fg(g, r) {
      const base = S * 0.6;
      const sk = document.createElement('canvas');
      sk.width = sk.height = S;
      const k = sk.getContext('2d');
      const col = '#2b1d3c';
      k.fillStyle = col;
      // evler
      let x = 0;
      const wins = [];
      while (x < S) {
        const w = S * (0.022 + r() * 0.03), h = S * (0.018 + r() * 0.04);
        k.fillRect(x, base - h, w + 1, h + 2);
        k.beginPath(); k.moveTo(x - 1, base - h); k.lineTo(x + w / 2, base - h - w * 0.35); k.lineTo(x + w + 1, base - h); k.fill();
        for (let j = 0; j < 3; j++) if (r() < 0.5) wins.push([x + w * (0.2 + r() * 0.6), base - h * (0.2 + r() * 0.6)]);
        x += w;
      }
      const mosque = (cx, R, four) => {
        k.fillRect(cx - R * 1.65, base - R * 0.9, R * 3.3, R * 0.95);
        for (const d of [-1, 1]) { k.beginPath(); k.arc(cx + d * R * 0.95, base - R * 0.9, R * 0.56, Math.PI, 0); k.fill(); }
        for (const d of [-1, 1]) { k.beginPath(); k.arc(cx + d * R * 1.45, base - R * 0.9, R * 0.3, Math.PI, 0); k.fill(); }
        k.fillRect(cx - R * 0.84, base - R * 1.28, R * 1.68, R * 0.42);
        k.beginPath(); k.arc(cx, base - R * 1.27, R * 0.84, Math.PI, 0); k.fill();
        k.fillRect(cx - R * 0.03, base - R * 2.35, R * 0.06, R * 0.28);
        for (const m of four ? [-2.35, -1.9, 1.9, 2.35] : [-1.95, 1.95]) {
          const mx = cx + m * R, mh = R * (3.3 - Math.abs(m) * 0.18), w = R * 0.1;
          k.fillRect(mx - w / 2, base - mh, w, mh);
          for (const q of [0.62, 0.8]) k.fillRect(mx - w, base - mh * q, w * 2, R * 0.06);
          k.beginPath(); k.moveTo(mx - w * 0.62, base - mh); k.lineTo(mx, base - mh - R * 0.5); k.lineTo(mx + w * 0.62, base - mh); k.fill();
        }
      };
      mosque(S * 0.27, S * 0.072, true);
      mosque(S * 0.72, S * 0.048, false);
      // Galata
      const gx = S * 0.91, gw = S * 0.036, gh = S * 0.17;
      k.fillRect(gx - gw / 2, base - gh, gw, gh);
      k.fillRect(gx - gw * 0.7, base - gh, gw * 1.4, S * 0.008);
      k.beginPath(); k.moveTo(gx - gw * 0.62, base - gh); k.lineTo(gx, base - gh - gw * 1.7); k.lineTo(gx + gw * 0.62, base - gh); k.fill();
      k.fillStyle = '#ffcf7a';
      for (const [wx, wy] of wins) k.fillRect(wx, wy, 2.5, 3);
      for (let j = 0; j < 4; j++) k.fillRect(gx - gw * 0.3 + j * gw * 0.18, base - gh * 0.8, 2.5, 4);
      g.drawImage(sk, 0, 0);
      // yansıma: dalgalı şeritler halinde
      const depth = S - base;
      for (let y = 0; y < depth * 0.6; y += 2) {
        const t = y / depth;
        g.globalAlpha = 0.34 * (1 - t / 0.6);
        const off = Math.sin(y * 0.21) * S * 0.004 * (1 + t * 6);
        g.drawImage(sk, 0, base - y - 2, S, 2, off, base + y, S, 2);
      }
      g.globalAlpha = 1;
      // vapur
      const fx = S * 0.24, fy = S * 0.79, fs = S * 0.085;
      g.fillStyle = 'rgba(20,15,40,0.35)'; ell(g, fx, fy + fs * 0.3, fs * 1.1, fs * 0.08); g.fill();
      g.fillStyle = '#efe4d8';
      g.beginPath(); g.moveTo(fx - fs, fy); g.lineTo(fx + fs * 1.05, fy); g.lineTo(fx + fs * 0.9, fy + fs * 0.24); g.lineTo(fx - fs * 0.92, fy + fs * 0.24); g.closePath(); g.fill();
      g.fillStyle = '#1d1a2e'; g.fillRect(fx - fs * 0.94, fy + fs * 0.16, fs * 1.87, fs * 0.08);
      g.fillStyle = '#e6d8ca'; g.fillRect(fx - fs * 0.7, fy - fs * 0.26, fs * 1.32, fs * 0.27);
      g.fillStyle = '#ddcdbf'; g.fillRect(fx - fs * 0.45, fy - fs * 0.44, fs * 0.8, fs * 0.19);
      g.fillStyle = '#ffcf7a';
      for (let i = 0; i < 9; i++) g.fillRect(fx - fs * 0.64 + i * fs * 0.14, fy - fs * 0.18, fs * 0.07, fs * 0.08);
      for (let i = 0; i < 5; i++) g.fillRect(fx - fs * 0.4 + i * fs * 0.14, fy - fs * 0.38, fs * 0.07, fs * 0.07);
      g.fillStyle = '#1d1a2e'; g.fillRect(fx - fs * 0.02, fy - fs * 0.72, fs * 0.13, fs * 0.3);
      g.fillStyle = '#efe4d8'; g.fillRect(fx - fs * 0.02, fy - fs * 0.64, fs * 0.13, fs * 0.05);
      g.fillStyle = 'rgba(255,170,120,0.35)'; g.fillRect(fx - fs, fy, fs * 0.5, fs * 0.16);
      g.strokeStyle = 'rgba(255,235,210,0.5)'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(fx + fs * (1 + i * 0.18), fy + fs * (0.2 + i * 0.04)); g.lineTo(fx + fs * (1.3 + i * 0.25), fy + fs * (0.2 + i * 0.04)); g.stroke(); }
      birds(g, r, 6, S * 0.08, S * 0.12, S * 0.5, S * 0.22, 'rgba(40,20,50,0.8)');
    },
  };

  // ---------- 3. Lavanta Tarlası ----------
  const LAVANTA = {
    name: 'Lavanta Tarlası',
    bg(g, r) {
      g.fillStyle = lin(g, 0, 0, 0, S * 0.52, [[0, '#7a78c0'], [0.42, '#c6a2c8'], [0.78, '#f2c09a'], [1, '#ffdaa8']]);
      g.fillRect(0, 0, S, S);
      glow(g, S * 0.52, S * 0.49, S * 0.36, '#fff0c8', 0.9);
      for (let i = 0; i < 6; i++) {
        const cx = r() * S, cy = S * (0.1 + r() * 0.25);
        for (let j = 0; j < 6; j++) { g.fillStyle = rgba(j % 2 ? '#f7c8c8' : '#fbe0d0', 0.35); ell(g, cx + (r() - 0.5) * S * 0.12, cy + (r() - 0.5) * S * 0.02, S * (0.03 + r() * 0.04), S * (0.012 + r() * 0.012)); g.fill(); }
      }
      ridge(g, r, S * 0.47, S * 0.045, '#a093c6', { k: 0.8 });
      ridge(g, r, S * 0.5, S * 0.025, '#8b7eb6', { k: 1.3 });
      // tarla
      const vx = S * 0.52, vy = S * 0.505;
      g.fillStyle = '#5a743a'; g.fillRect(0, vy, S, S - vy);
      for (let i = -16; i <= 16; i++) {
        const bx = vx + i * S * 0.12, w = S * 0.085;
        g.fillStyle = i % 2 ? '#8f64c4' : '#7b54b2';
        g.beginPath(); g.moveTo(vx + i * S * 0.0015, vy); g.lineTo(bx - w / 2, S + 20); g.lineTo(bx + w / 2, S + 20); g.closePath(); g.fill();
      }
      g.fillStyle = lin(g, 0, vy, 0, vy + S * 0.06, [[0, 'rgba(200,170,220,0.85)'], [1, 'rgba(200,170,220,0)']]);
      g.fillRect(0, vy, S, S * 0.06);
    },
    flow(x, y, r) {
      if (y < 0.5) return (r() - 0.5) * 0.25;
      return Math.atan2(y - 0.505, x - 0.52) + (r() - 0.5) * 0.25;
    },
    lenK: (x, y) => (y > 0.5 ? 0.6 + (y - 0.5) * 2.4 : 1),
    fg(g, r) {
      const vx = S * 0.52, vy = S * 0.505;
      // lavanta başakları: aşağıda iri, ufka doğru küçük
      g.lineCap = 'round';
      for (let i = 0; i < 1800; i++) {
        const q = Math.pow(r(), 0.7), y = vy + q * (S - vy) + 6, row = Math.round((r() - 0.5) * 32);
        const t = (y - vy) / (S - vy);
        const x = vx + row * S * 0.12 * t + (r() - 0.5) * S * 0.07 * t;
        const h = 3 + t * 22, w = 1 + t * 4.5;
        g.strokeStyle = r() < 0.5 ? '#a47ad8' : '#b993e6';
        g.lineWidth = w;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y - h); g.stroke();
      }
      // tek ağaç
      const tx = S * 0.18, ty = S * 0.5;
      g.fillStyle = '#3d2a20'; g.fillRect(tx - 3, ty - S * 0.05, 6, S * 0.05);
      for (let j = 0; j < 14; j++) { g.fillStyle = j % 3 ? '#3e5a30' : '#58783f'; circ(g, tx + (r() - 0.5) * S * 0.07, ty - S * 0.07 + (r() - 0.5) * S * 0.04, S * (0.015 + r() * 0.015)); g.fill(); }
      // taş ev
      const hx = S * 0.8, hy = S * 0.506, hw = S * 0.06, hh = S * 0.035;
      g.fillStyle = '#e8d3b4'; g.fillRect(hx - hw / 2, hy - hh, hw, hh);
      g.fillStyle = '#c9b291'; g.fillRect(hx + hw * 0.2, hy - hh, hw * 0.3, hh);
      g.fillStyle = '#b55a36'; g.beginPath(); g.moveTo(hx - hw * 0.58, hy - hh); g.lineTo(hx, hy - hh - S * 0.022); g.lineTo(hx + hw * 0.58, hy - hh); g.fill();
      g.fillStyle = '#4a3328'; g.fillRect(hx - hw * 0.08, hy - hh * 0.6, hw * 0.14, hh * 0.6); g.fillRect(hx - hw * 0.36, hy - hh * 0.7, hw * 0.12, hh * 0.25);
      birds(g, r, 4, S * 0.3, S * 0.12, S * 0.4, S * 0.15, 'rgba(70,50,90,0.75)');
    },
  };

  // ---------- 4. Kuzey Işıkları ----------
  const AURORA = {
    name: 'Kuzey Işıkları',
    bg(g, r) {
      g.fillStyle = lin(g, 0, 0, 0, S * 0.7, [[0, '#030915'], [0.5, '#0b2338'], [0.78, '#1d4a5c'], [1, '#2f6a72']]);
      g.fillRect(0, 0, S, S);
      // aurora: dikey ışık perdeleri
      const strip = document.createElement('canvas');
      strip.width = 2; strip.height = 256;
      const sg = strip.getContext('2d');
      sg.fillStyle = lin(sg, 0, 256, 0, 0, [[0, 'rgba(120,255,190,0)'], [0.06, 'rgba(120,255,190,0.95)'], [0.4, 'rgba(70,240,170,0.45)'], [0.72, 'rgba(190,110,255,0.28)'], [1, 'rgba(255,110,210,0)']]);
      sg.fillRect(0, 0, 2, 256);
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let rb = 0; rb < 3; rb++) {
        const base = S * (0.3 + rb * 0.08), amp = S * (0.06 + r() * 0.05), f = 3 + r() * 3, ph = r() * 6;
        for (let x = 0; x < S; x += 2) {
          const u = x / S;
          const y = base + Math.sin(u * f + ph) * amp + Math.sin(u * 13 + ph * 2) * amp * 0.25;
          const h = S * (0.14 + 0.1 * Math.sin(u * 7 + ph) ** 2);
          g.globalAlpha = (0.16 + 0.2 * Math.sin(u * 19 + ph) ** 2) * (rb === 1 ? 1 : 0.7);
          g.drawImage(strip, x, y - h, 2.6, h);
        }
      }
      g.restore();
      // dağlar: zirvelerine kar oturan sıra dağlar
      const range = (n, base, hMin, hMax, col, snow, shade) => {
        for (let i = 0; i < n; i++) {
          const px = S * ((i + 0.5) / n + (r() - 0.5) * 0.08), h = S * (hMin + r() * (hMax - hMin)), w = h * (1.1 + r() * 0.5);
          const lx = px - w, rx = px + w * (0.9 + r() * 0.3), py = base - h;
          const pts = [[lx, base], [px - w * 0.55, base - h * 0.45 - r() * h * 0.08], [px - w * 0.2, py + h * 0.12], [px, py], [px + w * 0.25, py + h * 0.16], [px + w * 0.6, base - h * 0.4], [rx, base]];
          g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
          g.fillStyle = col; g.fill();
          // gölgeli yamaç
          g.beginPath(); g.moveTo(px, py); g.lineTo(px + w * 0.25, py + h * 0.16); g.lineTo(px + w * 0.6, base - h * 0.4); g.lineTo(rx, base); g.lineTo(px + w * 0.1, base); g.closePath();
          g.fillStyle = shade; g.fill();
          // kar: dağın silüetine kırpılmış, alt kenarı tırtıklı
          g.save();
          g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
          g.clip();
          const sh = h * (0.2 + r() * 0.12);
          g.beginPath(); g.moveTo(lx, py - 10); g.lineTo(rx, py - 10);
          const steps = 9;
          for (let k = steps; k >= 0; k--) {
            const x = lx + ((rx - lx) * k) / steps;
            const d = Math.abs(x - px) / w;
            g.lineTo(x, py + sh * (0.75 + (k % 2 ? 0.3 : 0) + r() * 0.15) + d * h * 0.06);
          }
          g.closePath();
          g.fillStyle = snow; g.fill();
          g.restore();
        }
      };
      range(5, S * 0.64, 0.14, 0.23, '#13213a', 'rgba(222,236,250,0.95)', 'rgba(4,10,22,0.4)');
      range(7, S * 0.705, 0.07, 0.13, '#0b1628', 'rgba(196,216,238,0.9)', 'rgba(2,6,16,0.4)');
      // göl
      g.fillStyle = lin(g, 0, S * 0.7, 0, S, [[0, '#0d2236'], [1, '#050c17']]);
      g.fillRect(0, S * 0.7, S, S * 0.3);
    },
    flow(x, y, r) { return y > 0.18 && y < 0.5 ? Math.PI / 2 + (r() - 0.5) * 0.4 : (r() - 0.5) * 0.3; },
    jit: 9,
    fg(g, r) {
      // yıldızlar
      for (let i = 0; i < 170; i++) {
        const x = r() * S, y = r() * S * 0.5, s = r() < 0.08 ? 2.4 : 1.2 + r();
        g.fillStyle = rgba('#ffffff', 0.4 + r() * 0.6);
        g.fillRect(x, y, s, s);
      }
      // çam ağaçları ve kulübe (yansımaya girsinler diye önce çizilir)
      for (let i = 0; i < 46; i++) {
        const x = r() * S, h = S * (0.03 + r() * 0.05), y = S * 0.705;
        if (x > S * 0.2 && x < S * 0.34) continue;
        g.fillStyle = '#050d16';
        g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - h * 0.28, y); g.lineTo(x + h * 0.28, y); g.closePath(); g.fill();
      }
      const cx = S * 0.27, cy = S * 0.705, cw = S * 0.08, ch = S * 0.045;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(g, cx, cy - ch * 0.5, S * 0.12, '#ffb35c', 0.35); g.restore();
      g.fillStyle = '#2d1f1a'; g.fillRect(cx - cw / 2, cy - ch, cw, ch);
      g.fillStyle = '#dfe9f4'; g.beginPath(); g.moveTo(cx - cw * 0.62, cy - ch); g.lineTo(cx, cy - ch - S * 0.04); g.lineTo(cx + cw * 0.62, cy - ch); g.closePath(); g.fill();
      g.fillStyle = '#ffc56b'; g.fillRect(cx - cw * 0.3, cy - ch * 0.7, cw * 0.18, ch * 0.32); g.fillRect(cx + cw * 0.12, cy - ch * 0.7, cw * 0.18, ch * 0.32);
      // göl yansıması
      const tmp = document.createElement('canvas');
      tmp.width = S; tmp.height = Math.round(S * 0.36);
      tmp.getContext('2d').drawImage(g.canvas, 0, S * 0.345, S, S * 0.36, 0, 0, S, S * 0.36);
      for (let y = 0; y < S * 0.3; y += 2) {
        const t = y / (S * 0.3);
        g.globalAlpha = 0.45 * (1 - t);
        g.drawImage(tmp, 0, tmp.height - y - 2, S, 2, Math.sin(y * 0.18) * S * 0.003 * (1 + t * 5), S * 0.705 + y, S, 2);
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,190,110,0.22)';
      for (let k = 0; k < 9; k++) g.fillRect(cx - cw * 0.3 + (r() - 0.5) * 6, S * 0.72 + k * 7, cw * 0.5, 2);
      // ön planda karlı kıyı
      g.fillStyle = '#c3d3e6';
      g.beginPath(); g.moveTo(0, S); g.lineTo(0, S * 0.94);
      for (let x = 0; x <= S; x += 20) g.lineTo(x, S * 0.945 + Math.sin(x * 0.012) * S * 0.012 + Math.sin(x * 0.05) * S * 0.003);
      g.lineTo(S, S); g.closePath(); g.fill();
      g.fillStyle = 'rgba(80,110,160,0.4)';
      g.fillRect(0, S * 0.975, S, S * 0.03);
    },
  };

  // ---------- 5. Sonbahar Yolu ----------
  const LEAF = ['#e8742a', '#d9481f', '#f2b33d', '#c2361e', '#f6d26a', '#b9541f'];
  const pick = (r) => LEAF[(r() * LEAF.length) | 0];
  const SONBAHAR = {
    name: 'Sonbahar Yolu',
    bg(g, r) {
      g.fillStyle = lin(g, 0, 0, 0, S, [[0, '#f8e6b8'], [0.45, '#efc585'], [1, '#b8783f']]);
      g.fillRect(0, 0, S, S);
      glow(g, S * 0.56, S * 0.42, S * 0.3, '#fff6dc', 0.9);
      for (let i = 0; i < 70; i++) { g.fillStyle = rgba(['#d99a4e', '#c9a24c', '#b98a46', '#e3b061'][(r() * 4) | 0], 0.5); circ(g, r() * S, S * (0.28 + r() * 0.28), S * (0.02 + r() * 0.05)); g.fill(); }
      g.fillStyle = '#93552c'; g.fillRect(0, S * 0.56, S, S * 0.44);
      g.fillStyle = lin(g, 0, S * 0.56, 0, S, [[0, '#a96a3a'], [1, '#6e3d1f']]);
      g.fillRect(0, S * 0.56, S, S * 0.44);
      // patika
      g.fillStyle = '#d8b585';
      g.beginPath(); g.moveTo(S * 0.53, S * 0.55);
      g.bezierCurveTo(S * 0.47, S * 0.66, S * 0.66, S * 0.74, S * 0.78, S);
      g.lineTo(S * 0.22, S);
      g.bezierCurveTo(S * 0.42, S * 0.78, S * 0.38, S * 0.64, S * 0.5, S * 0.55);
      g.closePath(); g.fill();
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        g.fillStyle = 'rgba(255,240,200,0.07)';
        const x = S * (0.35 + i * 0.12);
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + S * 0.05, 0); g.lineTo(x - S * 0.2, S); g.lineTo(x - S * 0.3, S); g.closePath(); g.fill();
      }
      g.restore();
    },
    flow(x, y, r) { return y > 0.56 ? (r() - 0.5) * 0.5 : 2 + (r() - 0.5) * 0.6; },
    fg: [(g, r) => {
      // uzak gövdeler
      const trunk = (x, top, w) => {
        g.fillStyle = '#3d2a20'; g.fillRect(x - w / 2, top, w, S * 0.62 - top + w);
        g.fillStyle = 'rgba(160,110,70,0.5)'; g.fillRect(x + w * 0.15, top, w * 0.3, S * 0.62 - top + w);
      };
      for (let i = 0; i < 8; i++) trunk(S * (0.3 + i * 0.06 + (r() - 0.5) * 0.02), S * 0.3, S * 0.008);
      for (let i = 0; i < 900; i++) { g.fillStyle = rgba(pick(r), 0.75); circ(g, S * (0.22 + r() * 0.62), S * (0.18 + r() * 0.24), S * (0.006 + r() * 0.01)); g.fill(); }
    }, (g, r) => {
      // yakın gövdeler
      const near = [[0.05, 0.05], [0.16, 0.036], [0.26, 0.024], [0.74, 0.026], [0.85, 0.04], [0.96, 0.055]];
      for (const [px, pw] of near) {
        const x = S * px, w = S * pw;
        g.fillStyle = '#2f1f17'; g.fillRect(x - w / 2, 0, w, S * (0.62 + pw * 4));
        g.fillStyle = 'rgba(190,130,80,0.55)'; g.fillRect(x + w * 0.12, 0, w * 0.28, S * (0.62 + pw * 4));
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - w / 2, 0, w * 0.2, S * (0.62 + pw * 4));
      }
      // taç yaprakları: üstte yoğun
      for (let i = 0; i < 2600; i++) {
        const side = r() < 0.5, x = side ? r() * S * 0.38 : S - r() * S * 0.38, y = Math.pow(r(), 1.6) * S * 0.5;
        g.fillStyle = rgba(pick(r), 0.85);
        circ(g, x, y, S * (0.008 + r() * 0.018)); g.fill();
      }
    }, (g, r) => {
      for (let i = 0; i < 500; i++) { g.fillStyle = rgba(pick(r), 0.85); circ(g, r() * S, Math.pow(r(), 2) * S * 0.18, S * (0.01 + r() * 0.016)); g.fill(); }
      // bank
      const bx = S * 0.7, by = S * 0.66, bw = S * 0.11;
      g.fillStyle = '#5a3420';
      g.fillRect(bx - bw / 2, by - bw * 0.25, bw, bw * 0.08); g.fillRect(bx - bw / 2, by - bw * 0.12, bw, bw * 0.08);
      g.fillStyle = '#3a2214'; g.fillRect(bx - bw * 0.44, by - bw * 0.04, bw * 0.06, bw * 0.2); g.fillRect(bx + bw * 0.38, by - bw * 0.04, bw * 0.06, bw * 0.2);
      g.fillStyle = '#7a4a2a'; g.fillRect(bx - bw / 2, by - bw * 0.04, bw, bw * 0.06);
      // yerdeki yapraklar
      for (let i = 0; i < 420; i++) {
        const y = S * (0.56 + Math.pow(r(), 0.8) * 0.44), q = (y / S - 0.5) * 2;
        g.fillStyle = rgba(pick(r), 0.9);
        ell(g, r() * S, y, S * 0.006 * (0.5 + q), S * 0.003 * (0.5 + q), r() * 3); g.fill();
      }
    }],
  };

  // ---------- 6. Ege Kıyısı ----------
  const EGE = {
    name: 'Ege Kıyısı',
    bg(g, r) {
      g.fillStyle = lin(g, 0, 0, 0, S * 0.46, [[0, '#3d97dc'], [1, '#c4e6f8']]);
      g.fillRect(0, 0, S, S);
      for (let c = 0; c < 3; c++) {
        const cx = S * (0.55 + r() * 0.4), cy = S * (0.08 + r() * 0.2);
        for (let j = 0; j < 7; j++) { g.fillStyle = 'rgba(255,255,255,0.75)'; circ(g, cx + (r() - 0.5) * S * 0.12, cy + (r() - 0.5) * S * 0.025, S * (0.025 + r() * 0.025)); g.fill(); }
      }
      g.fillStyle = lin(g, 0, S * 0.45, 0, S, [[0, '#4aa6d8'], [0.25, '#1f7fc4'], [1, '#0a4a84']]);
      g.fillRect(0, S * 0.45, S, S * 0.55);
      g.fillStyle = '#86a9c6'; ell(g, S * 0.86, S * 0.452, S * 0.14, S * 0.018); g.fill();
      // tepe
      g.fillStyle = '#d6c29a';
      g.beginPath(); g.moveTo(0, S * 0.3); g.bezierCurveTo(S * 0.25, S * 0.28, S * 0.5, S * 0.42, S * 0.66, S * 0.62); g.bezierCurveTo(S * 0.6, S * 0.8, S * 0.5, S * 0.9, S * 0.46, S); g.lineTo(0, S); g.closePath(); g.fill();
      g.fillStyle = 'rgba(140,110,70,0.35)';
      g.beginPath(); g.moveTo(S * 0.66, S * 0.62); g.bezierCurveTo(S * 0.6, S * 0.8, S * 0.5, S * 0.9, S * 0.46, S); g.lineTo(S * 0.36, S); g.bezierCurveTo(S * 0.45, S * 0.86, S * 0.55, S * 0.72, S * 0.66, S * 0.62); g.fill();
      for (let i = 0; i < 160; i++) { g.fillStyle = rgba(r() < 0.5 ? '#ffffff' : '#bfe6ff', 0.5); g.fillRect(S * (0.45 + r() * 0.55), S * (0.47 + r() * 0.5), 6 + r() * 14, 2); }
    },
    flow(x, y, r) { return y > 0.45 && x > 0.45 ? (r() - 0.5) * 0.15 : y < 0.45 ? (r() - 0.5) * 0.2 : 0.7 + (r() - 0.5) * 0.6; },
    fg(g, r) {
      const house = (x, y, w, h, dome) => {
        g.fillStyle = '#fbfaf4'; g.fillRect(x, y - h, w, h);
        g.fillStyle = '#d5dbe6'; g.fillRect(x + w, y - h + w * 0.06, w * 0.22, h - w * 0.06);
        g.fillStyle = '#ecebe4'; g.fillRect(x - w * 0.04, y - h - w * 0.06, w * 1.08, w * 0.08);
        g.fillStyle = '#1f5fbf';
        g.fillRect(x + w * 0.12, y - h * 0.55, w * 0.22, h * 0.55);
        g.fillRect(x + w * 0.55, y - h * 0.75, w * 0.24, h * 0.24);
        g.fillStyle = '#2a7de1'; g.fillRect(x + w * 0.58, y - h * 0.72, w * 0.08, h * 0.18);
        if (dome) {
          g.fillStyle = '#1d5fc4'; g.beginPath(); g.arc(x + w / 2, y - h - w * 0.02, w * 0.36, Math.PI, 0); g.fill();
          g.fillStyle = '#fbfaf4'; g.fillRect(x + w / 2 - 1.5, y - h - w * 0.5, 3, w * 0.14); g.fillRect(x + w / 2 - w * 0.07, y - h - w * 0.45, w * 0.14, 3);
        }
        if (r() < 0.45) {
          const bx = r() < 0.5 ? x : x + w * 0.7;
          for (let j = 0; j < 9; j++) { g.fillStyle = r() < 0.5 ? '#d6338a' : '#f05aa6'; circ(g, bx + (r() - 0.3) * w * 0.4, y - h * (0.3 + r() * 0.6), w * (0.04 + r() * 0.05)); g.fill(); }
          g.fillStyle = '#4f7a3a'; for (let j = 0; j < 4; j++) { circ(g, bx + (r() - 0.3) * w * 0.4, y - h * (0.2 + r() * 0.6), w * 0.03); g.fill(); }
        }
      };
      // arkadan öne evler (tepe boyunca)
      const rows = [[0.33, 0.04, 0.06, 0.0, 0.5], [0.42, 0.05, 0.075, 0.0, 0.56], [0.53, 0.062, 0.09, 0.0, 0.6], [0.65, 0.075, 0.11, 0.0, 0.58], [0.79, 0.09, 0.13, -0.02, 0.52], [0.95, 0.11, 0.15, -0.04, 0.46]];
      let church = false;
      for (const [ry, w0, h0, x0, xe] of rows) {
        let x = S * (x0 + r() * 0.03);
        while (x < S * xe) {
          const w = S * w0 * (0.8 + r() * 0.5), h = S * h0 * (0.4 + r() * 0.35);
          const dome = !church && ry > 0.5 && x > S * 0.2 && r() < 0.3;
          if (dome) church = true;
          house(x, S * ry + (r() - 0.5) * S * 0.01, w, h, dome);
          x += w * (1.05 + r() * 0.25);
        }
      }
      // yel değirmeni
      const mx = S * 0.12, my = S * 0.29, mw = S * 0.05, mh = S * 0.09;
      g.fillStyle = '#fbfaf4'; g.beginPath(); g.moveTo(mx - mw / 2, my); g.lineTo(mx - mw * 0.4, my - mh); g.lineTo(mx + mw * 0.4, my - mh); g.lineTo(mx + mw / 2, my); g.fill();
      g.fillStyle = '#8a6a45'; g.beginPath(); g.moveTo(mx - mw * 0.48, my - mh); g.lineTo(mx, my - mh - mw * 0.55); g.lineTo(mx + mw * 0.48, my - mh); g.fill();
      g.strokeStyle = '#5a4630'; g.lineWidth = 2.5;
      const hx = mx, hy = my - mh * 0.95;
      for (let k = 0; k < 4; k++) {
        const a = 0.4 + k * Math.PI / 2, L = S * 0.075;
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a) * L, hy + Math.sin(a) * L); g.stroke();
        g.fillStyle = 'rgba(250,248,240,0.92)';
        g.beginPath(); g.moveTo(hx + Math.cos(a) * L * 0.25, hy + Math.sin(a) * L * 0.25); g.lineTo(hx + Math.cos(a) * L, hy + Math.sin(a) * L); g.lineTo(hx + Math.cos(a + 0.28) * L * 0.95, hy + Math.sin(a + 0.28) * L * 0.95); g.closePath(); g.fill();
      }
      // kayıklar
      const boat = (x, y, s, c) => {
        g.fillStyle = 'rgba(0,30,70,0.3)'; ell(g, x, y + s * 0.3, s * 0.9, s * 0.08); g.fill();
        g.fillStyle = c; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.lineTo(x + s * 0.7, y + s * 0.3); g.lineTo(x - s * 0.7, y + s * 0.3); g.closePath(); g.fill();
        g.fillStyle = '#fbfaf4'; g.fillRect(x - s * 0.9, y + s * 0.05, s * 1.8, s * 0.06);
        g.fillStyle = '#7a5a3a'; g.fillRect(x - 1.5, y - s * 0.9, 3, s * 0.9);
        g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(x + 2, y - s * 0.85); g.lineTo(x + s * 0.6, y - s * 0.1); g.lineTo(x + 2, y - s * 0.1); g.fill();
      };
      boat(S * 0.74, S * 0.74, S * 0.05, '#d62828');
      boat(S * 0.88, S * 0.6, S * 0.032, '#f4b400');
      boat(S * 0.62, S * 0.9, S * 0.065, '#1e63c9');
      birds(g, r, 3, S * 0.5, S * 0.08, S * 0.3, S * 0.12, 'rgba(40,60,90,0.7)');
    },
  };

  const LIST = [KAPADOKYA, BOGAZ, LAVANTA, AURORA, SONBAHAR, EGE];

  // Parça parça üretim: step(sonTarih) sınırlı süre çalışır, bitince true döner
  function job(index, seed) {
    const P = LIST[index % LIST.length];
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const r = U.rng(seed);
    const TOTAL = 15000;
    let phase = 0, data = null, done = 0, fgI = 0;
    const j = {
      canvas: c, name: P.name, done: false,
      step(deadline) {
        while (!j.done && performance.now() < deadline) {
          if (phase === 0) { P.bg(g, r); phase = 1; }
          else if (phase === 1) {
            // renkleri küçük bir yazılım tuvalinden oku: büyük tuvali ekran kartından geri okumak takılma yapar
            const sm = document.createElement('canvas');
            sm.width = sm.height = SM;
            const sg = sm.getContext('2d', { willReadFrequently: true });
            sg.scale(SM / S, SM / S);
            P.bg(sg, U.rng(seed));
            data = sg.getImageData(0, 0, SM, SM).data;
            phase = 2;
          }
          else if (phase === 2) {
            // fırça darbeleri: alttaki rengi alıp akış yönünde kısa vuruşlar
            g.lineCap = 'round';
            const end = Math.min(TOTAL, done + 700);
            for (; done < end; done++) {
              const x = r() * S, y = r() * S;
              const k = (((y * SM / S) | 0) * SM + ((x * SM / S) | 0)) * 4;
              const jt = (r() - 0.5) * (P.jit || 22);
              const cr = U.clamp(data[k] + jt, 0, 255) | 0, cg = U.clamp(data[k + 1] + jt, 0, 255) | 0, cb = U.clamp(data[k + 2] + jt * 0.8, 0, 255) | 0;
              const a = P.flow(x / S, y / S, r);
              const len = 13 * (0.55 + r() * 0.9) * (P.lenK ? P.lenK(x / S, y / S) : 1);
              const dx = Math.cos(a) * len * 0.5, dy = Math.sin(a) * len * 0.5;
              g.strokeStyle = 'rgb(' + cr + ',' + cg + ',' + cb + ')';
              g.globalAlpha = 0.55 + r() * 0.35;
              g.lineWidth = 3 + r() * 4;
              g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke();
            }
            g.globalAlpha = 1;
            if (done >= TOTAL) { data = null; phase = 3; }
          } else if (phase === 3) {
            const parts = Array.isArray(P.fg) ? P.fg : [P.fg];
            parts[fgI++](g, r);
            if (fgI >= parts.length) phase = 4;
          }
          else if (phase === 4) {
            g.globalCompositeOperation = 'soft-light';
            g.fillStyle = 'rgba(255,232,190,0.22)'; g.fillRect(0, 0, S, S);
            g.globalCompositeOperation = 'overlay';
            g.globalAlpha = 0.24;
            g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, S, S);
            g.globalAlpha = 1;
            g.globalCompositeOperation = 'source-over';
            const vg = g.createRadialGradient(S / 2, S / 2, S * 0.38, S / 2, S / 2, S * 0.78);
            vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(25,12,0,0.3)');
            g.fillStyle = vg; g.fillRect(0, 0, S, S);
            j.done = true;
          }
        }
        return j.done;
      },
    };
    return j;
  }
  function make(index, seed) { const j = job(index, seed); j.step(Infinity); return j.canvas; }

  FG.PuzzleArt = { S, count: LIST.length, names: LIST.map((p) => p.name), job, make };
})();
