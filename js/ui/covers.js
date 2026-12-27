/* Fred Party - oyun kapakları: her oyun için karakterli küçük illüstrasyon (320x180 düzleminde çizilir) */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX;
  const C = () => FG.Char, Art = () => FG.Art;
  const INK = '#1b1e2e';

  function looks() {
    const S = FG.State;
    const act = S.active();
    const out = [];
    for (let i = 0; i < 4; i++) {
      const p = act[i];
      if (p) out.push(FG.Char.lookOf(p));
      else {
        const pr = S.profiles[i];
        out.push(pr && pr.look ? { sp: pr.look.sp, hat: pr.look.hat, color: pr.color || S.COLORS[i].c } : Object.assign(FG.Char.defaultLook(i), { color: S.COLORS[i].c }));
      }
    }
    return out;
  }
  function sky(g, a, b) {
    const gr = g.createLinearGradient(0, 0, 0, 180);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    g.fillStyle = gr;
    g.fillRect(0, 0, 320, 180);
  }
  function rr(g, x, y, w, h, r, fill, lw) {
    FX.rr(g, x, y, w, h, r);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (lw) {
      g.lineWidth = lw;
      g.strokeStyle = INK;
      g.stroke();
    }
  }
  function cloud(g, x, y, s) {
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    g.arc(x, y, 10 * s, 0, 7);
    g.arc(x + 12 * s, y - 5 * s, 13 * s, 0, 7);
    g.arc(x + 26 * s, y, 10 * s, 0, 7);
    g.fill();
  }

  const D = {};
  D.flappy = (g, t, L) => {
    sky(g, '#7fd3ff', '#cdefff');
    cloud(g, 40 - ((t * 10) % 60), 40, 1);
    cloud(g, 210 - ((t * 6) % 80), 26, 0.8);
    const px = 210 - ((t * 40) % 140);
    for (const x of [px, px + 140]) {
      rr(g, x, -10, 40, 62, 6, '#3fbf5a', 3);
      rr(g, x - 5, 44, 50, 14, 4, '#56d672', 3);
      rr(g, x, 118, 40, 80, 6, '#3fbf5a', 3);
      rr(g, x - 5, 112, 50, 14, 4, '#56d672', 3);
    }
    g.fillStyle = '#e8c27a';
    g.fillRect(0, 168, 320, 12);
    L.forEach((lk, i) => {
      const y = 70 + i * 22 + Math.sin(t * 4 + i) * 6;
      C().draw(g, 60 + i * 34, y + 20, 34, lk, { dir: 'right', wings: true, flap: Math.sin(t * 16 + i), t, noShadow: true });
    });
    Art().coin(g, 180, 86, 16, { spin: t * 4 });
  };
  D.sumo = (g, t, L) => {
    sky(g, '#2a6fb0', '#1d4f86');
    g.save();
    g.translate(160, 98);
    g.scale(1, 0.55);
    g.beginPath();
    g.arc(0, 18, 130, 0, 7);
    g.fillStyle = INK;
    g.fill();
    g.beginPath();
    g.arc(0, 0, 130, 0, 7);
    g.fillStyle = '#d9f1ff';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = INK;
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 100, 0, 7);
    g.strokeStyle = 'rgba(80,140,200,0.5)';
    g.lineWidth = 4;
    g.stroke();
    g.restore();
    const pos = [[110, 100], [205, 92], [150, 126], [240, 124]];
    L.forEach((lk, i) => {
      const b = Math.sin(t * 3 + i * 2) * 4;
      C().draw(g, pos[i][0] + b, pos[i][1], 50, lk, { dir: i % 2 ? 'left' : 'right', t, expr: i === 1 ? 'hurt' : 'focus', moving: 1, walk: t * 8 + i });
    });
    g.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      g.globalAlpha = 0.6;
      g.beginPath();
      g.arc(178 + Math.cos(i) * 14, 80 + Math.sin(i * 2) * 8, 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  D.tron = (g, t, L) => {
    g.fillStyle = '#10142a';
    g.fillRect(0, 0, 320, 180);
    g.strokeStyle = 'rgba(120,150,255,0.14)';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x <= 320; x += 20) { g.moveTo(x, 0); g.lineTo(x, 180); }
    for (let y = 0; y <= 180; y += 20) { g.moveTo(0, y); g.lineTo(320, y); }
    g.stroke();
    const paths = [[[20, 40], [140, 40], [140, 100], [200, 100]], [[300, 30], [240, 30], [240, 150], [180, 150]], [[20, 150], [90, 150], [90, 70]], [[300, 120], [260, 120], [260, 70], [210, 70]]];
    L.forEach((lk, i) => {
      const P = paths[i];
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      P.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.lineWidth = 9;
      g.strokeStyle = U.rgba(lk.color, 0.35);
      g.stroke();
      g.lineWidth = 4;
      g.strokeStyle = lk.color;
      g.stroke();
      const e = P[P.length - 1], f = P[P.length - 2];
      const ang = Math.atan2(e[1] - f[1], e[0] - f[0]);
      g.save();
      g.translate(e[0], e[1]);
      g.rotate(ang);
      rr(g, -10, -6, 22, 12, 5, lk.color, 2.5);
      g.restore();
      C().top(g, e[0], e[1], 6, lk, ang);
    });
  };
  D.bomber = (g, t, L) => {
    g.fillStyle = '#5f9e4a';
    g.fillRect(0, 0, 320, 180);
    const T = 30;
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 11; x++) {
        const X = x * T - 5, Y = y * T - 15;
        if (x % 2 === 1 && y % 2 === 1) rr(g, X + 2, Y + 2, T - 4, T - 4, 4, '#7b8297', 2.5);
        else if ((x * 7 + y * 3) % 5 === 0) Art().crate(g, X + T / 2, Y + T / 2, T - 6);
        else {
          g.fillStyle = (x + y) % 2 ? '#68a852' : '#5f9e4a';
          g.fillRect(X, Y, T, T);
        }
      }
    }
    Art().bomb(g, 160, 92, 26, { t, pulse: true });
    const fl = 0.6 + Math.sin(t * 10) * 0.1;
    g.fillStyle = '#ffb02e';
    g.globalAlpha = 0.85;
    rr(g, 190, 80, 60 * fl, 22, 10, '#ffb02e');
    g.globalAlpha = 1;
    Art().burst(g, 250, 91, 30);
    const pos = [[70, 70], [120, 140], [230, 140], [280, 60]];
    L.forEach((lk, i) => C().draw(g, pos[i][0], pos[i][1], 40, lk, { t, dir: i < 2 ? 'right' : 'left', moving: 1, walk: t * 9 + i, expr: i === 3 ? 'surprise' : 'idle' }));
  };
  D.soccer = (g, t, L) => {
    g.fillStyle = '#3e9b4f';
    g.fillRect(0, 0, 320, 180);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#46a657' : '#3e9b4f';
      g.fillRect(i * 40, 0, 40, 180);
    }
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 3;
    g.strokeRect(10, 10, 300, 160);
    g.beginPath();
    g.moveTo(160, 10);
    g.lineTo(160, 170);
    g.stroke();
    g.beginPath();
    g.arc(160, 90, 28, 0, 7);
    g.stroke();
    rr(g, 2, 60, 12, 60, 3, '#ffffff', 2.5);
    rr(g, 306, 60, 12, 60, 3, '#ffffff', 2.5);
    const bx = 170 + Math.sin(t * 2) * 40, by = 96 + Math.cos(t * 3) * 10;
    const pos = [[100, 80], [130, 130], [220, 70], [240, 130]];
    L.forEach((lk, i) => C().draw(g, pos[i][0] + Math.sin(t * 2 + i) * 6, pos[i][1], 42, lk, { t, dir: pos[i][0] < bx ? 'right' : 'left', moving: 1, walk: t * 10 + i }));
    g.beginPath();
    g.ellipse(bx, by + 8, 7, 3, 0, 0, 7);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fill();
    Art().ball(g, bx, by, 15, { spin: t * 5 });
  };
  D.racer = (g, t, L) => {
    g.fillStyle = '#5aa04a';
    g.fillRect(0, 0, 320, 180);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const path = () => {
      g.beginPath();
      g.moveTo(-20, 150);
      g.bezierCurveTo(80, 160, 90, 40, 170, 50);
      g.bezierCurveTo(260, 60, 250, 150, 340, 130);
    };
    path();
    g.lineWidth = 64;
    g.strokeStyle = INK;
    g.stroke();
    path();
    g.lineWidth = 56;
    g.strokeStyle = '#ffffff';
    g.stroke();
    path();
    g.lineWidth = 50;
    g.strokeStyle = '#5a6178';
    g.stroke();
    g.setLineDash([10, 12]);
    path();
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.stroke();
    g.setLineDash([]);
    const car = (x, y, a, lk) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      rr(g, -16, -9, 32, 18, 6, lk.color, 2.5);
      rr(g, -6, -7, 12, 14, 4, 'rgba(180,220,255,0.9)', 1.5);
      g.restore();
      C().top(g, x, y, 5.5, lk, a);
    };
    const pts = [[60, 140, -0.4], [110, 82, -1.1], [180, 52, 0.1], [240, 96, 1.0]];
    L.forEach((lk, i) => car(pts[i][0] + Math.sin(t * 2 + i) * 3, pts[i][1], pts[i][2], lk));
    Art().flag(g, 290, 40, 40);
  };
  D.lava = (g, t, L) => {
    sky(g, '#3b1d3a', '#7a2a2a');
    const plats = [[30, 50, 70], [140, 80, 80], [230, 40, 70], [60, 120, 80], [200, 125, 90]];
    for (const [x, y, w] of plats) {
      rr(g, x, y, w, 14, 5, '#6b5d7a', 3);
      g.fillStyle = '#857596';
      g.fillRect(x + 3, y + 2, w - 6, 3);
    }
    const ly = 150 + Math.sin(t * 2) * 3;
    g.fillStyle = '#ff6a2b';
    g.beginPath();
    g.moveTo(0, ly);
    for (let x = 0; x <= 320; x += 16) g.lineTo(x, ly + Math.sin(x * 0.08 + t * 4) * 4);
    g.lineTo(320, 180);
    g.lineTo(0, 180);
    g.closePath();
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = INK;
    g.stroke();
    g.fillStyle = '#ffb02e';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc((i * 70 + t * 30) % 320, ly + 12, 4, 0, 7);
      g.fill();
    }
    const pos = [[65, 50], [180, 80], [262, 40], [100, 120]];
    L.forEach((lk, i) => {
      const jy = i === 1 ? Math.abs(Math.sin(t * 3)) * 22 : 0;
      C().draw(g, pos[i][0], pos[i][1] - jy, 38, lk, { t, dir: i % 2 ? 'left' : 'right', expr: i === 3 ? 'surprise' : 'focus', squash: jy > 18 ? 1.05 : 1 });
    });
  };
  D.brain = (g, t, L) => {
    sky(g, '#2c2a5a', '#1d1c40');
    rr(g, 70, 16, 180, 70, 12, '#f4ecdc', 4);
    FX.text(g, '?', 160, 52, 52, INK, { shadow: false });
    for (let i = 0; i < 4; i++) {
      const x = 46 + i * 76;
      rr(g, x - 26, 132, 52, 50, 6, ['#ff5b4a', '#3d7bff', '#22b573', '#ffc12e'][i], 3);
    }
    L.forEach((lk, i) => {
      const x = 46 + i * 76;
      const ok = Math.floor(t * 0.8 + i) % 3 === 0;
      C().draw(g, x, 136, 50, lk, { t, expr: ok ? 'happy' : 'focus', wave: ok, noShadow: true });
    });
    for (let i = 0; i < 3; i++) Art().star(g, 40 + i * 120 + Math.sin(t + i) * 5, 34 + i * 6, 12);
  };
  D.rhythm = (g, t, L) => {
    g.fillStyle = '#1f1838';
    g.fillRect(0, 0, 320, 180);
    const cols = ['#b45ce0', '#3d7bff', '#22b573', '#ff5b4a'];
    for (let i = 0; i < 4; i++) {
      const x = 150 + i * 40;
      g.fillStyle = 'rgba(255,255,255,0.05)';
      g.fillRect(x - 16, 0, 32, 180);
      for (let k = 0; k < 3; k++) {
        const y = ((t * 60 + k * 70 + i * 23) % 200) - 20;
        g.save();
        g.translate(x, y);
        g.rotate([-Math.PI / 2, Math.PI, 0, Math.PI / 2][i]);
        g.beginPath();
        g.moveTo(0, -12);
        g.lineTo(11, 2);
        g.lineTo(4, 2);
        g.lineTo(4, 12);
        g.lineTo(-4, 12);
        g.lineTo(-4, 2);
        g.lineTo(-11, 2);
        g.closePath();
        g.fillStyle = cols[i];
        g.fill();
        g.lineWidth = 2.5;
        g.strokeStyle = INK;
        g.stroke();
        g.restore();
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillRect(130, 150, 160, 4);
    L.forEach((lk, i) => {
      const b = Math.abs(Math.sin(t * 6 + i)) * 8;
      C().draw(g, 30 + (i % 2) * 54, 82 + Math.floor(i / 2) * 78 - b, 44, lk, { t, expr: 'happy', wave: i % 2 === 0, squash: b > 6 ? 1.06 : 0.96 });
    });
    Art().note(g, 120, 40 + Math.sin(t * 3) * 6, 22);
  };
  D.kitchen = (g, t, L) => {
    g.fillStyle = '#e8dcc4';
    g.fillRect(0, 0, 320, 180);
    for (let x = 0; x < 320; x += 32) {
      for (let y = 0; y < 180; y += 32) {
        g.fillStyle = ((x + y) / 32) % 2 ? '#ded0b4' : '#e8dcc4';
        g.fillRect(x, y, 32, 32);
      }
    }
    rr(g, 10, 10, 300, 36, 6, '#9a7a5a', 3);
    rr(g, 10, 134, 300, 36, 6, '#9a7a5a', 3);
    Art().pan(g, 60, 26, 30);
    Art().tomato(g, 130, 28, 20);
    Art().lettuce(g, 170, 28, 20);
    Art().burger(g, 250, 146, 36);
    Art().meat(g, 60, 150, 26, { state: 'cooked' });
    const pos = [[80, 100], [140, 92], [200, 104], [260, 92]];
    L.forEach((lk, i) => C().draw(g, pos[i][0], pos[i][1], 44, lk, { t, hat: 'chef', moving: 1, walk: t * 10 + i, dir: i % 2 ? 'left' : 'right', carry: i === 2, hold: i === 2 ? (gg, u) => Art().tomato(gg, 0, 0, 30 * u) : null }));
  };
  // Yapboz kapağı: bir tablo, üstünde yapboz kesimleri, biri havada duran parça
  let PZ = null;
  const pzCell = (g, x, y, w, h) => {
    // sağa ve aşağı çıkıntılı, solu girintili parça yolu
    const k = w * 0.13;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    g.lineTo(x + w, y + h * 0.36);
    g.bezierCurveTo(x + w + k * 1.8, y + h * 0.2, x + w + k * 1.8, y + h * 0.8, x + w, y + h * 0.64);
    g.lineTo(x + w, y + h);
    g.lineTo(x + w * 0.64, y + h);
    g.bezierCurveTo(x + w * 0.8, y + h + k * 1.8, x + w * 0.2, y + h + k * 1.8, x + w * 0.36, y + h);
    g.lineTo(x, y + h);
    g.lineTo(x, y + h * 0.64);
    g.bezierCurveTo(x + k * 1.8, y + h * 0.8, x + k * 1.8, y + h * 0.2, x, y + h * 0.36);
    g.closePath();
  };
  D.puzzle = (g, t, L) => {
    const PA = FG.PuzzleArt;
    if (!PZ && PA) PZ = { job: PA.job(0, 4242), img: null };
    if (PZ && !PZ.img && PZ.job.step(performance.now() + 3)) { PZ.img = PZ.job.canvas; PZ.job = null; }
    if (PZ && PZ.img) g.drawImage(PZ.img, 0, 190, 840, 472, 0, 0, 320, 180);
    else sky(g, '#9ad6ff', '#ffe3b0');
    // kesim çizgileri
    g.lineWidth = 1.5;
    g.strokeStyle = 'rgba(40,24,10,0.5)';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { pzCell(g, c * 80, r * 90, 80, 90); g.stroke(); }
    // kalkan parça: yeri karanlık, kendisi gölgesiyle havada
    const lift = 10 + Math.sin(t * 2.2) * 4;
    g.save();
    pzCell(g, 80, 0, 80, 90);
    g.fillStyle = 'rgba(20,30,26,0.82)';
    g.fill();
    g.restore();
    g.save();
    g.translate(8, -lift + 6);
    g.rotate(-0.06);
    g.save();
    g.translate(6, lift + 4);
    pzCell(g, 80, 0, 80, 90);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fill();
    g.restore();
    pzCell(g, 80, 0, 80, 90);
    g.save();
    g.clip();
    if (PZ && PZ.img) g.drawImage(PZ.img, 0, 190, 840, 472, 0, 0, 320, 180);
    else { g.fillStyle = '#ffe3b0'; g.fillRect(80, 0, 120, 120); }
    g.restore();
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(255,246,226,0.7)';
    g.stroke();
    g.restore();
    L.forEach((lk, i) => C().drawPortrait(g, lk, 40 + i * 80, 152, 14));
  };
  D.island = (g, t, L) => {
    g.fillStyle = '#2f9bd6';
    g.fillRect(0, 0, 320, 180);
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 20 + i * 30, x = (i * 53 + t * 12) % 360 - 20;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 8, y - 4, x + 16, y);
      g.stroke();
    }
    g.beginPath();
    g.ellipse(160, 104, 140, 64, 0, 0, 7);
    g.fillStyle = '#f1d38c';
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = INK;
    g.stroke();
    g.beginPath();
    g.ellipse(170, 100, 106, 44, 0, 0, 7);
    g.fillStyle = '#6cc070';
    g.fill();
    // palmiye
    g.strokeStyle = '#8a5a2b';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(100, 104);
    g.quadraticCurveTo(92, 70, 104, 46);
    g.stroke();
    for (let i = 0; i < 5; i++) Art().leaf(g, 104 + Math.cos(i * 1.3) * 16, 44 + Math.sin(i * 1.3) * 6, 22, { rot: i * 1.3 });
    Art().chest(g, 230, 92, 30, { open: Math.sin(t) > 0.6 });
    Art().gem(g, 200, 120, 14, { color: '#3fd0e8' });
    const pos = [[140, 98], [176, 122], [258, 112], [212, 74]];
    L.forEach((lk, i) => C().draw(g, pos[i][0], pos[i][1], 36, lk, { t, moving: 1, walk: t * 8 + i, dir: ['right', 'down', 'left', 'down'][i] }));
  };
  D.voxel = (g, t, L) => {
    sky(g, '#8fd0ff', '#d8f0ff');
    const iso = (x, y, z, top, side, front) => {
      const sx = 160 + (x - y) * 20, sy = 110 + (x + y) * 10 - z * 22;
      g.lineWidth = 2;
      g.strokeStyle = INK;
      g.beginPath();
      g.moveTo(sx, sy - 22);
      g.lineTo(sx + 20, sy - 12);
      g.lineTo(sx, sy - 2);
      g.lineTo(sx - 20, sy - 12);
      g.closePath();
      g.fillStyle = top;
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(sx - 20, sy - 12);
      g.lineTo(sx, sy - 2);
      g.lineTo(sx, sy + 20);
      g.lineTo(sx - 20, sy + 10);
      g.closePath();
      g.fillStyle = side;
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(sx + 20, sy - 12);
      g.lineTo(sx, sy - 2);
      g.lineTo(sx, sy + 20);
      g.lineTo(sx + 20, sy + 10);
      g.closePath();
      g.fillStyle = front;
      g.fill();
      g.stroke();
    };
    const blocks = [];
    for (let x = -3; x <= 3; x++) for (let y = -2; y <= 2; y++) blocks.push([x, y, 0, '#6cc070', '#8a5a2b', '#7a4e26']);
    blocks.push([0, 0, 1, '#9aa0b2', '#7c8398', '#6b7186'], [1, 0, 1, '#9aa0b2', '#7c8398', '#6b7186'], [1, 0, 2, '#d8b06a', '#b88a4a', '#a87a3a'], [-2, 1, 1, L[0].color, U.shade(L[0].color, -0.2), U.shade(L[0].color, -0.3)]);
    blocks.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[2] - b[2]);
    for (const b of blocks) iso(...b);
    Art().crystal(g, 240, 40 + Math.sin(t * 2) * 5, 26, { color: '#b98cff' });
    C().draw(g, 110, 128, 44, L[1], { t, dir: 'right', hold: (gg, u) => Art().pickaxe(gg, 10 * u, -10 * u, 34 * u, { rot: Math.sin(t * 8) * 0.5 }) });
    C().draw(g, 220, 132, 44, L[2], { t, dir: 'left', expr: 'happy' });
  };

  const Covers = (FG.Covers = {});
  Covers.add = (id, fn) => { D[id] = fn; };
  Covers.draw = function (g, def, w, h, t) {
    g.save();
    g.scale(w / 320, h / 180);
    g.beginPath();
    g.rect(0, 0, 320, 180);
    g.clip();
    const fn = D[def.id];
    try {
      if (fn) fn(g, t || 1.2, looks());
      else {
        g.fillStyle = def.color || '#3d7bff';
        g.fillRect(0, 0, 320, 180);
        FX.text(g, def.name, 160, 90, 30, '#fff');
      }
    } catch (e) {
      console.warn('kapak', def.id, e);
    }
    g.restore();
  };
  const cache = new Map();
  Covers.cache = function (def, force) {
    let c = cache.get(def.id);
    if (c && !force) return c;
    c = c || document.createElement('canvas');
    c.width = 640;
    c.height = 360;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 640, 360);
    Covers.draw(g, def, 640, 360, 1.2);
    cache.set(def.id, c);
    return c;
  };
  Covers.invalidate = () => cache.clear();
})();
