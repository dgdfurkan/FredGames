/* Fred Party - Say, Gör, Bas oyunlarının kapakları. 1920x1080 düzleminde çizilir, oyunların kendi çizimlerini kullanır */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, C = FG.Char, Art = FG.Art, Q = FG.Quick;
  const { INK, CREAM, SUN, TAU } = Q;
  const F = Q.Farm, W = 1920, H = 1080;
  const farm = (id, hat) => ({ k: 'farm', id, hat }), spc = (id, hat) => ({ k: 'sp', id, hat }), art = (id) => ({ k: 'art', id });
  const add = (id, fn) => FG.Covers.add(id, (g, t, L) => { g.save(); g.scale(1 / 6, 1 / 6); fn(g, t, L); g.restore(); });
  const fill = (g, a, b) => { g.fillStyle = Q.grad(g, 0, H, a, b || a); g.fillRect(0, 0, W, H); };
  const hills = (g, y, col) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 96) g.lineTo(x, y + Math.sin(x * 0.004) * 50); g.lineTo(W, H); g.closePath(); g.fillStyle = col; g.fill(); };

  add('farm', (g, t) => {
    fill(g, '#8fd4f7', '#dff3f8');
    hills(g, 520, '#9ccf80');
    g.fillStyle = '#6fbd58'; g.fillRect(0, 620, W, H);
    g.fillStyle = 'rgba(200,150,90,0.5)'; g.fillRect(0, 850, W, 70);
    const p = (t * 0.45) % 1, x = U.lerp(560, 1360, p), hop = Math.sin(p * Math.PI) * 250;
    F.draw(g, 'cow', 1590, 800, 300, { t, dir: -1, walk: 0, mv: 0 });
    F.draw(g, 'hen', 330, 830, 280, { t, dir: 1, walk: 0, mv: 0, hat: true });
    for (const d of [-1, 1]) Q.box(g, 960 + d * 90 - 22, 640, 44, 270, 14, '#c67a4a', 12);
    for (const y of [690, 790]) Q.box(g, 800, y, 320, 46, 14, '#e0a26a', 12);
    F.draw(g, 'sheep', x, 960 - hop, 430, { t, dir: 1, walk: t * 9, mv: 1 });
  });
  add('pond', (g, t) => {
    fill(g, '#4fb6d9', '#2f86b8');
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 12; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const x = (i * 421 + t * 30) % 2000 - 60, y = 150 + ((i * 257) % 860); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 60, y - 18, x + 120, y); g.stroke(); }
    const up = [1, 1, 1, 1, Math.max(0, Math.sin(t * 1.6))];
    [[470, 420, 1], [1020, 330, -1], [1510, 560, -1], [700, 850, 1], [1240, 880, -1]].forEach(([x, y, d], i) => {
      const b = Math.sin(t * 2.4 + i) * 12, k = up[i];
      if (k < 0.05) return;
      g.save(); g.beginPath(); g.rect(x - 300, y - 420, 600, 430); g.clip();
      F.draw(g, 'duck', x, y + 80 + b + (1 - k) * 260, 330, { t, dir: d, walk: 0, mv: 0, shadow: false });
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 11; g.beginPath(); g.ellipse(x, y + 12, 165, 36, 0, 0, TAU); g.stroke();
    });
  });
  add('cubes', (g, t) => {
    fill(g, '#454d80', '#262b4b');
    Q.ell(g, 960, 905, 760, 190, 0, INK); Q.ell(g, 960, 885, 745, 178, 0, '#e0b07c');
    const u = 200, ca = Math.cos(0.6 + Math.sin(t * 0.5) * 0.5), sa = Math.sin(0.6 + Math.sin(t * 0.5) * 0.5);
    const HG = [[3, 2, 1], [2, 1, 1], [1, 0, 1]], col = ['#ff5b4a', '#ffc83d', '#3d7bff', '#2fbf71'], list = [];
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < HG[x][y]; z++) list.push([x - 1, y - 1, z, col[(x * 2 + y + z * 3) % 4]]);
    list.sort((a, b) => a[2] - b[2] || a[0] * sa + a[1] * ca - (b[0] * sa + b[1] * ca));
    const pr = (x, y, z) => [960 + (x * ca - y * sa) * u, 860 + (x * sa + y * ca) * u * 0.52 - z * u * 0.86];
    g.lineJoin = 'round';
    for (const [x, y, z, c] of list) {
      const face = (pts, sh) => { g.beginPath(); for (const p of pts) { const q = pr(x + p[0], y + p[1], z + p[2]); g.lineTo(q[0], q[1]); } g.closePath(); g.fillStyle = U.shade(c, sh); g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(); };
      face(sa > 0 ? [[0.5, -0.5, 0], [0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, -0.5, 1]] : [[-0.5, -0.5, 0], [-0.5, 0.5, 0], [-0.5, 0.5, 1], [-0.5, -0.5, 1]], -0.26);
      face([[-0.5, 0.5, 0], [0.5, 0.5, 0], [0.5, 0.5, 1], [-0.5, 0.5, 1]], -0.1);
      face([[-0.5, -0.5, 1], [0.5, -0.5, 1], [0.5, 0.5, 1], [-0.5, 0.5, 1]], 0.18);
    }
  });
  add('spot', (g, t, L) => {
    fill(g, '#b0394a', '#6b2039');
    for (let x = 0; x < W; x += 160) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 0, 60, H); }
    g.fillStyle = '#c98f5a'; g.fillRect(0, 880, W, 200); g.fillStyle = INK; g.fillRect(0, 870, W, 14);
    const set = [farm('hen'), farm('duck'), spc('chick'), farm('hen'), spc('penguin')], k = Math.floor(t * 1.1) % set.length, f = Math.min(1, ((t * 1.1) % 1) / 0.12);
    const hit = set[k].id === 'hen';
    g.save(); g.translate(960, 440); g.scale(Math.max(0.03, f), 1); Q.box(g, -330, -350, 660, 720, 60, hit ? '#c9f2d8' : CREAM, 18); Q.item(g, set[k], 0, 10, 480); g.restore();
    C.draw(g, 330, 1010, 560, L[0], { t, dir: 'right', expr: hit ? 'win' : 'focus', wave: hit });
    C.draw(g, 1590, 1010, 560, L[1], { t, dir: 'left', expr: hit ? 'surprise' : 'focus' });
  });
  add('odd', (g, t) => {
    fill(g, '#f0c987');
    for (let i = 0; i < 9; i += 2) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(i * 260, 0); g.lineTo(i * 260 + 260, 0); g.lineTo(i * 260 - 80, H); g.lineTo(i * 260 - 340, H); g.fill(); }
    const at = 6, cur = [0, 1, 5, 6, 6, 6][Math.floor(t * 1.4) % 6];
    for (let i = 0; i < 8; i++) {
      const x = 300 + (i % 4) * 440, y = 300 + Math.floor(i / 4) * 490, j = i === at && cur === at ? Math.abs(Math.sin(t * 7)) * 34 : 0;
      Q.item(g, i === at ? spc('panda', 'crown') : spc('panda', 'beanie'), x, y - j, 400);
      if (i !== cur) continue;
      g.beginPath(); const a = 200, b = 215, l = 90;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.moveTo(x + sx * (a - l), y + sy * b); g.lineTo(x + sx * a, y + sy * b); g.lineTo(x + sx * a, y + sy * (b - l)); }
      g.lineJoin = g.lineCap = 'round'; g.lineWidth = 48; g.strokeStyle = INK; g.stroke(); g.lineWidth = 24; g.strokeStyle = '#ff5b4a'; g.stroke();
    }
  });
  const cup = Q.G.Cups.prototype.cup;
  add('cups', (g, t) => {
    fill(g, '#1f6f6b', '#2f938a');
    Q.poly(g, [120, 560, W - 120, 560, W + 260, H + 20, -260, H + 20], '#a84a38', 16);
    const s = 2.1, p = (t * 0.5) % 1, lift = p < 0.4 ? Math.sin((p / 0.4) * Math.PI) : 0, sw = p > 0.45 ? U.ease.inOutSine((p - 0.45) / 0.55) : 0;
    const X = [420, 960, 1500], z = Math.sin(sw * Math.PI);
    const list = [[X[0], 0, 0], [U.lerp(X[1], X[2], sw), z, 1], [U.lerp(X[2], X[1], sw), -z, 0]].sort((a, b) => a[1] - b[1]);
    for (const [x, dz, ball] of list) {
      const y = 900 + dz * 100, k = s * (1 + dz * 0.12);
      Q.ell(g, x, y + 8, 125 * k, 32 * k, 0, 'rgba(40,10,8,0.35)');
      if (ball && lift > 0.03) { Q.ell(g, x, y - 90, 100, 100, 0, SUN, 16); Q.ell(g, x - 32, y - 126, 26, 19, -0.5, 'rgba(255,255,255,0.75)'); }
      cup.call(null, g, x, y - (ball ? lift * 330 : 0), k, ball ? lift : 0);
    }
  });
  add('gone', (g, t) => {
    fill(g, '#33426f', '#4c609a');
    g.fillStyle = '#b9804e'; g.fillRect(0, 860, W, 220); g.fillStyle = INK; g.fillRect(0, 852, W, 14);
    const p = (t * 0.32) % 1, shut = p < 0.42 ? 0 : p < 0.5 ? (p - 0.42) / 0.08 : p < 0.58 ? 1 : p < 0.66 ? 1 - (p - 0.58) / 0.08 : 0, gone = p > 0.54;
    [spc('fox', 'cap'), art('crown'), farm('sheep'), spc('frog', 'pirate')].forEach((it, i) => {
      const x = 420 + i * 360, y = 660;
      Q.box(g, x - 140, y + 170, 280, 34, 14, '#8a5a3a', 12);
      if (i === 2 && gone) FG.FX.text(g, '?', x, y + 10, 330, SUN, { stroke: INK, sw: 34, shadow: false }); else Q.item(g, it, x, y, 330);
    });
    const w = 170 + shut * 800;
    for (const side of [0, 1]) {
      g.save(); if (side) { g.translate(W, 0); g.scale(-1, 1); }
      g.fillStyle = '#b3303c'; g.fillRect(0, 0, w, H);
      for (let x = w - 60; x > -60; x -= 130) { g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, 0, 44, H); }
      g.fillStyle = INK; g.fillRect(w - 6, 0, 14, H); g.restore();
    }
  });
  add('shadow', (g, t) => {
    fill(g, '#5b4a7d', '#33294f');
    Q.box(g, 380, 130, 1160, 800, 60, INK); Q.box(g, 410, 156, 1100, 748, 46, '#fff3d6', 14);
    const set = [farm('horse'), art('key'), spc('bunny', 'viking'), farm('hen')], n = Math.floor(t * 0.5) % set.length, p = (t * 0.5) % 1, it = set[n];
    const show = p > 0.68;
    g.save(); g.translate(960, 530);
    if (show) { const k = 0.9 + Q.pop((p - 0.68) * 2, 0.3) * 0.1; g.scale(k, k); Q.item(g, it, 0, 0, 620); }
    else { g.rotate(Math.sin(p * 5) * 0.5); g.scale(620 / 300, 620 / 300); g.drawImage(Q.G.Shadow.prototype.sil(it).c, -210, -210, 420, 420); }
    g.restore();
    [[190, 530, 3], [1730, 530, 1]].forEach(([x, y, d]) => { Q.ell(g, x, y, 105, 105, 0, INK); Q.arrow(g, x, y, 130, d, SUN, 0); });
  });
  const duel = Q.G.Duel.prototype;
  add('duel', (g, t, L) => {
    fill(g, '#efc27a', '#e0a95c');
    for (let x = 0; x < W; x += 240) { g.fillStyle = 'rgba(190,110,50,0.18)'; g.fillRect(x, 0, 120, H); }
    g.fillStyle = '#b97c4b'; g.fillRect(0, 880, W, 200); g.fillStyle = INK; g.fillRect(0, 870, W, 14);
    const p = (t * 0.55) % 1, hit = p > 0.42, fly = p < 0.22 ? -1 : (p - 0.22) / 0.2;
    g.save(); g.translate(960, 470); g.scale(1.5, 1.5); g.translate(-960, -262);
    duel.clock.call({ time: t, door: p > 0.12 && p < 0.85 ? 1 : 0, out: { go: true }, cuckoo: duel.cuckoo }, g); g.restore();
    const f = { time: t, n: 2, phase: hit ? 'result' : 'play', pie: duel.pie };
    const guy = (look, x, dir, cream, won) => C.draw(g, x, 1010, 660, look, { t, dir, expr: cream ? 'dizzy' : won ? 'win' : 'focus', wave: won, punch: !cream && fly > 0 && fly < 1 ? 1 : 0 });
    guy(L[0], 370, 'right', false, hit); guy(L[1], 1550, 'left', hit, false);
    if (hit) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; Q.ell(g, 1500 + Math.cos(a) * 100, 640 + Math.sin(a) * 88, 56, 56, 0, '#fffaf0', 14); } Q.ell(g, 1500, 640, 130, 110, 0, '#fffaf0'); for (const d of [-1, 1]) Q.ell(g, 1500 + d * 46, 630, 16, 21, 0, INK); Q.ell(g, 1500, 532, 34, 34, 0, '#ff4a5e', 12); }
    else f.pie(g, fly < 0 ? 580 : U.lerp(560, 1500, fly), fly < 0 ? 790 : 760 - Math.sin(fly * Math.PI) * 330, 170, fly < 0 ? 0 : fly * 7);
  });
  const train = Q.G.Train.prototype;
  add('train', (g, t) => {
    fill(g, '#9fdcf2', '#eaf6e6');
    hills(g, 620, '#a9d58c'); g.fillStyle = '#7fbe62'; g.fillRect(0, 800, W, 300);
    g.fillStyle = '#b9a68a'; g.fillRect(0, 906, W, 70); g.fillStyle = INK; g.fillRect(0, 896, W, 24);
    const x = -100 + ((t * 0.3) % 1) * 3100;
    g.save(); g.beginPath(); g.rect(0, 0, 1090, H); g.clip(); g.translate(0, 900); g.scale(1.75, 1.75); g.translate(0, -742);
    train.train.call({ time: t, riders: ['cat', 'bunny', 'frog'] }, g, x / 1.75); g.restore();
    g.beginPath(); g.moveTo(1080, 920); g.lineTo(1080, 560); g.bezierCurveTo(1150, 380, 1300, 330, 1420, 210); g.bezierCurveTo(1560, 130, 1760, 200, 1940, 150); g.lineTo(1940, 920); g.closePath(); g.fillStyle = '#7d8a5e'; g.fill(); g.lineWidth = 16; g.strokeStyle = INK; g.stroke();
    for (const [a, b, z] of [[1330, 560, 1.4], [1500, 420, 1.1], [1780, 520, 1.5], [1440, 760, 1.2], [1820, 780, 1.1]]) Q.poly(g, [a - 50 * z, b, a, b - 120 * z, a + 50 * z, b], '#5c7d45', 12);
    Q.box(g, 1040, 470, 110, 440, 40, '#9aa0b2', 16);
    g.setLineDash([36, 30]); g.lineWidth = 14; g.strokeStyle = CREAM; g.beginPath(); g.moveTo(1620, 330); g.lineTo(1620, 900); g.stroke(); g.setLineDash([]);
    g.strokeStyle = INK; g.lineWidth = 28; g.lineCap = 'round'; g.beginPath(); g.moveTo(1620, 380); g.lineTo(1620, 80); g.stroke();
    const w = Math.sin(t * 5) * 20; g.beginPath(); g.moveTo(1620, 80); g.quadraticCurveTo(1740, 40 + w, 1860, 90); g.lineTo(1860, 230); g.quadraticCurveTo(1740, 180 + w, 1620, 220); g.closePath(); g.fillStyle = '#ff5b4a'; g.fill(); g.lineWidth = 16; g.stroke();
  });
  const bomb = Q.G.Hot.prototype.bomb;
  add('hot', (g, t, L) => {
    fill(g, '#3a4270', '#5b4a78');
    for (let y = 0; y < 7; y++) for (let x = -1; x < 7; x++) Q.box(g, x * 320 + (y % 2) * 160, y * 125 + 10, 300, 105, 14, 'rgba(255,255,255,0.05)');
    g.fillStyle = '#6d5a4e'; g.fillRect(0, 880, W, 200); g.fillStyle = INK; g.fillRect(0, 870, W, 14);
    const p = (t * 0.35) % 2, a = p < 1 ? 0 : 1, q = p % 1, X = [560, 1360], fly = q > 0.78 ? (q - 0.78) / 0.22 : -1;
    [0, 1].forEach((i) => { const has = i === a && fly < 0; C.draw(g, X[i] + (has ? Math.sin(t * 40) * 6 : 0), 1010, 620, L[i], { t: t * (has ? 2 : 1), dir: has ? 'down' : i ? 'left' : 'right', expr: has ? 'surprise' : 'focus', carry: has }); });
    const x = fly < 0 ? X[a] : U.lerp(X[a], X[1 - a], fly), y = 330 - (fly < 0 ? 0 : Math.sin(fly * Math.PI) * 130);
    bomb.call({ time: t }, g, x, y, 330, 0.55, fly < 0 ? 0 : fly * 6);
  });
  add('tug', (g, t, L) => {
    fill(g, '#8fd0ee', '#e4f4ee');
    g.fillStyle = '#7cc45f'; g.fillRect(0, 520, W, H); g.fillStyle = INK; g.fillRect(0, 510, W, 14);
    Q.ell(g, 960, 880, 430, 140, 0, INK); Q.ell(g, 960, 872, 414, 128, 0, '#6e4a31');
    const s = Math.sin(t * 1.7) * 110, k = Math.max(0, Math.sin(t * 3.4)), y = 740;
    g.lineCap = 'round'; g.beginPath(); g.moveTo(420 + s, y); g.lineTo(1500 + s, y); g.lineWidth = 58; g.strokeStyle = INK; g.stroke(); g.lineWidth = 34; g.strokeStyle = '#d9b27a'; g.stroke();
    Q.ell(g, 960 + s, y, 52, 52, 0, '#ff5b4a', 16); Q.poly(g, [930 + s, y + 40, 990 + s, y + 40, 1004 + s, y + 170, 960 + s, y + 130, 916 + s, y + 170], '#ff5b4a', 14);
    C.draw(g, 380 + s, 1000, 640, L[0], { t, dir: 'right', expr: 'focus', lean: -0.14 - k * 0.12, punch: 0.6 });
    C.draw(g, 1540 + s, 1000, 640, L[1], { t, dir: 'left', expr: 'angry', lean: 0.26 - k * 0.12, punch: 0.6 });
  });
})();
