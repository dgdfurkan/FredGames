/* Altın Koltuk - stüdyo: perdeler, ampullü kemer, tribün, altın koltuk, ışıklar, kamera.
   Sabit dekor bir kez çizilir; kemerin içi, sütunlar ve platform kenarı delik bırakılır,
   arkadan geçen renk o deliklerden görünür. Böylece ışık değişimi tek bir dolgu maliyetinde kalır. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, C = FG.Char, Q = FG.Quick;
  const S = FG.Show;
  const { INK, CREAM, TAU } = Q;
  const GOLD = '#ffc83d', GOLD_D = '#c98a1c', GOLD_L = '#ffe9a8';
  // dekorun dünya sınırları
  const WX = -260, WY = -90, WW = 2640, WH = 1520;
  const HOST = { x: 742, y: 800, s: 262 }, SEAT = { x: 1182, y: 800, s: 236 };
  const BOX = { x: 372, y: 804 };

  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const css = (c, a) => 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')';
  // a: duvarın ışığı, b: duvarın dibi, rim: ampul ve platform ışığı, beam: huzme rengi,
  // ba: huzme gücü, sw: huzme salınımı, aud: tribün karartısı, vig: kenar karartısı
  const MOODS = {
    off: { a: '#07050d', b: '#040308', rim: '#1c1430', beam: '#ffe2b0', ba: 0, sw: 0, aud: 0.94, vig: 0.95 },
    idle: { a: '#6a3558', b: '#2a1738', rim: '#ffb545', beam: '#ffdca0', ba: 0.3, sw: 0.3, aud: 0.34, vig: 0.4 },
    gold: { a: '#d08a2c', b: '#5e2440', rim: '#ffd968', beam: '#ffdf9a', ba: 0.62, sw: 1.1, aud: 0.08, vig: 0.22 },
    dark: { a: '#1a1030', b: '#0b0716', rim: '#5a3f94', beam: '#9d8cff', ba: 0.16, sw: 0.2, aud: 0.8, vig: 0.8 },
    think0: { a: '#3a3a9a', b: '#1a1240', rim: '#8f86ff', beam: '#b9b4ff', ba: 0.34, sw: 0.16, aud: 0.58, vig: 0.55 },
    think1: { a: '#5c2f96', b: '#210f3e', rim: '#c07bff', beam: '#d9aaff', ba: 0.34, sw: 0.14, aud: 0.64, vig: 0.62 },
    think2: { a: '#7d2468', b: '#260b28', rim: '#ff7bb0', beam: '#ffacc8', ba: 0.34, sw: 0.1, aud: 0.7, vig: 0.7 },
    final: { a: '#8a1836', b: '#240816', rim: '#ff5b4a', beam: '#ff9d8a', ba: 0.42, sw: 0.03, aud: 0.8, vig: 0.88 },
    right: { a: '#2fa968', b: '#124238', rim: '#fff0a0', beam: '#d6ffb8', ba: 0.7, sw: 2, aud: 0.06, vig: 0.2 },
    wrong: { a: '#4a0f18', b: '#12060b', rim: '#a02430', beam: '#ff7060', ba: 0.2, sw: 0.06, aud: 0.72, vig: 0.88 },
    vote: { a: '#1d7f8c', b: '#0f3044', rim: '#7fe6e0', beam: '#a8f4ee', ba: 0.45, sw: 0.7, aud: 0.18, vig: 0.4 },
    million: { a: '#ffc040', b: '#a03a2c', rim: '#fff2b8', beam: '#fff0b8', ba: 0.9, sw: 2.6, aud: 0, vig: 0.12 },
  };
  // kamera: dünyadaki (wx, wy) noktası ekrandaki (sx, sy) noktasına oturur, z yakınlık
  const SHOTS = {
    wide: { wx: 960, wy: 800, sx: 960, sy: 836, z: 1, k: 2.4 },
    roles: { wx: 960, wy: 800, sx: 960, sy: 690, z: 1.12, k: 3 },
    // tabela kadrajın üstünde kalır: ekrandaki büyük yazıyla üst üste binmez
    title: { wx: 960, wy: 800, sx: 960, sy: 828, z: 1.2, k: 2 },
    over: { wx: 960, wy: 800, sx: 960, sy: 828, z: 1.2, k: 2.4 },
    dark: { wx: 1182, wy: 700, sx: 960, sy: 640, z: 1.5, k: 9 },
    ladder: { wx: 962, wy: 800, sx: 780, sy: 520, z: 0.98, k: 3 },
    play: { wx: 962, wy: 800, sx: 780, sy: 512, z: 1, k: 3 },
    final: { wx: 1080, wy: 800, sx: 860, sy: 520, z: 1.17, k: 1.1 },
    joy: { wx: 1070, wy: 800, sx: 850, sy: 516, z: 1.12, k: 6 },
    sad: { wx: 1100, wy: 800, sx: 870, sy: 514, z: 1.06, k: 1.2 },
    host: { wx: 742, wy: 800, sx: 960, sy: 900, z: 1.7, k: 3.4 },
    seat: { wx: 1182, wy: 800, sx: 960, sy: 900, z: 1.7, k: 3.4 },
    crowd: { wx: 372, wy: 804, sx: 960, sy: 880, z: 1.75, k: 3.4 },
  };

  // büyük dekor: ekran çok yoğunsa bile belleği şişirmesin diye çözünürlüğü sınırlı
  const big = new Map();
  const bigSprite = (key, w, h, fn) => {
    const k = U.clamp(FG.view.scale * FG.view.dpr, 0.6, 1.3), id = key + k.toFixed(2);
    let s = big.get(id);
    if (s) return s;
    for (const o of [...big.keys()]) if (o.startsWith(key)) big.delete(o);
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    fn(g);
    s = { c, w, h };
    big.set(id, s);
    return s;
  };

  // ---------- dekor ----------
  const archPath = (g, d) => {
    g.beginPath();
    g.moveTo(400 - d, 720);
    g.lineTo(400 - d, 420);
    g.bezierCurveTo(400 - d, 170 - d, 640, 62 - d, 960, 62 - d);
    g.bezierCurveTo(1280, 62 - d, 1520 + d, 170 - d, 1520 + d, 420);
    g.lineTo(1520 + d, 720);
  };
  // kemerdeki ampul noktaları
  const BULBS = (() => {
    const out = [], P = (t, a, b, c, d) => { const k = 1 - t; return k * k * k * a + 3 * k * k * t * b + 3 * k * t * t * c + t * t * t * d; };
    const d = 24, seg = (n, fx, fy) => { for (let i = 0; i < n; i++) out.push([fx(i / n), fy(i / n)]); };
    seg(6, () => 400 - d, (t) => 700 - t * 280);
    seg(13, (t) => P(t, 400 - d, 400 - d, 640, 960), (t) => P(t, 420, 170 - d, 62 - d, 62 - d));
    seg(13, (t) => P(t, 960, 1280, 1520 + d, 1520 + d), (t) => P(t, 62 - d, 62 - d, 170 - d, 420));
    seg(7, () => 1520 + d, (t) => 420 + t * 280);
    return out.filter(([x, y]) => y > 130 || x < 650 || x > 1270); // tabelanın arkasında ampul yok
  })();
  const PLAT = { x: 962, y: 806, rx: 640, ry: 118, h: 40 };
  const COLS = [316, 1604];

  const setSprite = () => bigSprite('set', WW, WH, (g) => {
    g.translate(-WX, -WY);
    const X1 = WX + WW, Y1 = WY + WH;
    // kadife perde: geniş kıvrımlar
    g.fillStyle = '#3a1230';
    g.fillRect(WX, WY, WW, 820);
    for (let x = WX; x < X1; x += 74) {
      const gr = g.createLinearGradient(x, 0, x + 74, 0);
      gr.addColorStop(0, '#23091f'); gr.addColorStop(0.35, '#6b1f44'); gr.addColorStop(0.55, '#7d2850'); gr.addColorStop(0.8, '#48163a'); gr.addColorStop(1, '#23091f');
      g.fillStyle = gr;
      g.fillRect(x, WY, 75, 820);
    }
    let gr = Q.grad(g, WY, 730, 'rgba(12,6,22,0.62)', 'rgba(12,6,22,0.2)');
    g.fillStyle = gr;
    g.fillRect(WX, WY, WW, 820);
    // üst saçak
    for (let x = WX - 20; x < X1; x += 190) {
      g.beginPath();
      g.moveTo(x, WY); g.lineTo(x + 190, WY); g.quadraticCurveTo(x + 170, WY + 110, x + 95, WY + 118); g.quadraticCurveTo(x + 20, WY + 110, x, WY);
      g.fillStyle = '#8a2a4e'; g.fill();
      g.lineWidth = 5; g.strokeStyle = '#23091f'; g.stroke();
      g.beginPath(); g.moveTo(x + 4, WY + 16); g.quadraticCurveTo(x + 24, WY + 100, x + 95, WY + 106); g.quadraticCurveTo(x + 166, WY + 100, x + 186, WY + 16);
      g.lineWidth = 8; g.strokeStyle = GOLD_D; g.stroke();
    }
    // sütunlar
    for (const cx of COLS) {
      Q.box(g, cx - 46, 96, 92, 640, 10, '#241232', 6);
      Q.box(g, cx - 58, 70, 116, 40, 8, GOLD_D, 6);
      Q.box(g, cx - 58, 700, 116, 40, 8, GOLD_D, 6);
    }
    // kemer: altın çerçeve
    archPath(g, 48); g.closePath(); g.fillStyle = INK; g.fill();
    archPath(g, 42); g.closePath();
    gr = Q.grad(g, 0, 720, '#ffdf86', '#a8701a');
    g.fillStyle = gr; g.fill();
    archPath(g, 10); g.lineWidth = 5; g.strokeStyle = '#8a5a12'; g.stroke();
    archPath(g, 38); g.lineWidth = 4; g.strokeStyle = 'rgba(255,244,200,0.75)'; g.stroke();
    archPath(g, 5); g.closePath(); g.fillStyle = INK; g.fill();
    for (const [x, y] of BULBS) { Q.ell(g, x, y, 10, 10, 0, '#7a5216', 3, '#5c3a0c'); Q.ell(g, x - 2, y - 3, 4, 4, 0, 'rgba(255,240,200,0.5)'); }
    // delikler: kemerin içi, sütun ışıkları, platform kenarı
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    archPath(g, 0); g.closePath(); g.fill();
    for (const cx of COLS) for (let y = 128; y < 690; y += 44) { FX.rr(g, cx - 26, y, 52, 30, 6); g.fill(); }
    g.restore();
    // zemin
    gr = g.createLinearGradient(0, 700, 0, Y1);
    gr.addColorStop(0, '#3a1f46'); gr.addColorStop(0.25, '#28143a'); gr.addColorStop(1, '#120a1e');
    g.fillStyle = gr;
    g.fillRect(WX, 716, WW, Y1 - 716);
    // parke ışıltısı
    g.save();
    g.globalAlpha = 0.16; g.strokeStyle = '#b68cd0'; g.lineWidth = 2;
    for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(962 + i * 62, 716); g.lineTo(962 + i * 190, Y1); g.stroke(); }
    for (const y of [742, 780, 832, 902, 996, 1120, 1280]) { g.beginPath(); g.moveTo(WX, y); g.lineTo(X1, y); g.stroke(); }
    g.restore();
    // platform: iki basamaklı, altın kenarlı
    Q.ell(g, PLAT.x, PLAT.y + PLAT.h + 34, PLAT.rx + 96, PLAT.ry + 32, 0, 'rgba(6,3,12,0.55)');
    Q.ell(g, PLAT.x, PLAT.y + PLAT.h + 16, PLAT.rx + 60, PLAT.ry + 22, 0, '#1c0f2a', 5);
    Q.ell(g, PLAT.x, PLAT.y + PLAT.h, PLAT.rx + 60, PLAT.ry + 22, 0, '#4a2856', 5);
    Q.ell(g, PLAT.x, PLAT.y + PLAT.h - 2, PLAT.rx + 8, PLAT.ry + 6, 0, INK);
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    Q.ell(g, PLAT.x, PLAT.y + PLAT.h - 10, PLAT.rx, PLAT.ry, 0, '#000');
    g.restore();
    Q.ell(g, PLAT.x, PLAT.y + 8, PLAT.rx + 2, PLAT.ry, 0, INK);
    Q.ell(g, PLAT.x, PLAT.y, PLAT.rx, PLAT.ry, 0, GOLD_D, 5);
    gr = g.createRadialGradient(PLAT.x, PLAT.y - 20, 40, PLAT.x, PLAT.y, PLAT.rx);
    gr.addColorStop(0, '#7a4a78'); gr.addColorStop(0.6, '#4c2a5a'); gr.addColorStop(1, '#321a42');
    g.save();
    Q.ell(g, PLAT.x, PLAT.y, PLAT.rx - 16, PLAT.ry - 8, 0, INK);
    Q.ell(g, PLAT.x, PLAT.y, PLAT.rx - 20, PLAT.ry - 10, 0, null);
    g.clip();
    g.fillStyle = gr;
    g.fillRect(PLAT.x - PLAT.rx, PLAT.y - PLAT.ry, PLAT.rx * 2, PLAT.ry * 2);
    // yıldız kakma
    g.globalAlpha = 0.5;
    g.translate(PLAT.x, PLAT.y); g.scale(1, PLAT.ry / PLAT.rx);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, b = a + TAU / 32, c = a - TAU / 32, r1 = i % 2 ? 380 : 560;
      Q.poly(g, [0, 0, Math.cos(c) * 150, Math.sin(c) * 150, Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(b) * 150, Math.sin(b) * 150], i % 2 ? '#c98a1c' : '#a86a3c');
    }
    Q.ell(g, 0, 0, 130, 130, 0, '#8a5a12', 8, GOLD);
    g.restore();
    // tabela
    Q.box(g, 670, 2, 580, 108, 26, INK);
    Q.box(g, 676, -6, 568, 104, 24, '#5e1737', 6);
    Q.box(g, 690, 8, 540, 76, 16, null, 4, GOLD);
    FX.text(g, 'Altın Koltuk', 960, 50, 74, GOLD, { shadowColor: '#23091f', shadowA: 1 });
  });

  // tribün korkulukları: her sıra kendi korkuluğunun arkasında oturur
  const ROWS = [{ y: 556, s: 88, gap: 92, off: 30 }, { y: 636, s: 102, gap: 106, off: -14 }, { y: 724, s: 118, gap: 122, off: 40 }];
  const railSprite = (i) => bigSprite('rail' + i, WW, 74, (g) => {
    const gr = Q.grad(g, 0, 74, ['#3c2350', '#4a2a5c', '#5a3468'][i], ['#20122e', '#281638', '#301a42'][i]);
    g.fillStyle = INK; g.fillRect(0, 0, WW, 74);
    g.fillStyle = gr; g.fillRect(0, 6, WW, 68);
    g.fillStyle = GOLD_D; g.fillRect(0, 4, WW, 7);
    g.fillStyle = 'rgba(255,240,200,0.45)'; g.fillRect(0, 4, WW, 2);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    for (let x = 0; x < WW; x += 120) g.fillRect(x, 12, 4, 62);
  });
  const SPS = ['cat', 'bear', 'bunny', 'fox', 'frog', 'panda', 'penguin', 'mouse', 'dog', 'chick'];
  const COLSET = ['#c96a5a', '#5a7fc9', '#5aa97a', '#c9a24a', '#9a6ac0', '#4a9aa8', '#c0708e', '#8a8f9e'];
  const HATSET = ['none', 'none', 'none', 'beanie', 'glasses', 'none', 'bow', 'cap'];
  const fan = (v, up) => Q.sprite('show-fan' + v + (up ? 'u' : ''), 120, 150, (g) => {
    C.draw(g, 60, 142, 118, { sp: SPS[v % SPS.length], color: COLSET[(v * 3) % COLSET.length], hat: HATSET[(v * 5) % HATSET.length] }, { t: 0, noShadow: true, carry: up, expr: up ? 'win' : 'idle' });
  });

  // ---------- sahne efektleri ----------
  // kıvılcım fıskiyelerinin ağızları: platformun ön kenarında, oyuncuların ve sandalyenin dışında
  const JETS = [[-0.9, 0.44], [-0.62, 0.78], [0.62, 0.78], [0.9, 0.44]].map(([kx, ky]) => ({ x: PLAT.x + PLAT.rx * kx, y: PLAT.y + PLAT.ry * ky, a: -Math.PI / 2 + kx * 0.16 }));
  // yağan para: oyunun kendi banknotu, ortasında küçük bir taç
  const note = () => Q.sprite('show-note', 84, 48, (g) => {
    Q.box(g, 3, 3, 78, 42, 8, '#3fae74', 4);
    Q.box(g, 10, 10, 64, 28, 5, null, 2, '#d6ffe4');
    Q.ell(g, 42, 24, 12, 12, 0, '#d6ffe4');
    Q.poly(g, [34, 29, 33, 19, 38, 23, 42, 16, 46, 23, 51, 19, 50, 29], GOLD, 2);
  });
  // yerde sürünen sis
  const fog = () => Q.sprite('show-fog', 900, 220, (g) => {
    for (let i = 0; i < 9; i++) {
      const x = 130 + i * 80, y = 110 + Math.sin(i * 2.4) * 22, r = 88 + (i % 3) * 14;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(236,224,255,0.34)'); gr.addColorStop(1, 'rgba(236,224,255,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  // ekran kenarından içeri sızan kırmızı
  let edgeC = null;
  const edge = () => {
    if (edgeC) return edgeC;
    edgeC = document.createElement('canvas');
    edgeC.width = 320; edgeC.height = 180;
    const g = edgeC.getContext('2d'), gr = g.createRadialGradient(160, 90, 74, 160, 90, 190);
    gr.addColorStop(0, 'rgba(255,40,30,0)'); gr.addColorStop(0.55, 'rgba(255,40,30,0.3)'); gr.addColorStop(1, 'rgba(255,30,24,0.95)');
    g.fillStyle = gr; g.fillRect(0, 0, 320, 180);
    return edgeC;
  };

  // yumuşak kenarlı ışık huzmesi, uçtan aşağı söner
  const beam = (color) => Q.sprite('show-beam' + color, 320, 960, (g) => {
    const c = rgb(color);
    for (let i = 0; i < 9; i++) {
      const w0 = 5 + i * 1.6, w1 = 46 + i * 13;
      const gr = g.createLinearGradient(0, 0, 0, 960);
      gr.addColorStop(0, css(c, 0.085)); gr.addColorStop(0.55, css(c, 0.032)); gr.addColorStop(1, css(c, 0));
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(160 - w0, 0); g.lineTo(160 + w0, 0); g.lineTo(160 + w1, 960); g.lineTo(160 - w1, 960); g.closePath(); g.fill();
    }
  });
  const glow = (color, r) => Q.sprite('show-glow' + color + r, r * 2, r * 2, (g) => {
    const c = rgb(color), gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, css(c, 0.9)); gr.addColorStop(0.25, css(c, 0.38)); gr.addColorStop(1, css(c, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, r * 2, r * 2);
  });

  // ---------- altın koltuk ----------
  const chairBack = () => Q.sprite('show-chairB', 400, 430, (g) => {
    g.translate(200, 400);
    // ayaklar
    for (const d of [-1, 1]) { Q.box(g, d * 104 - 15, -46, 30, 44, 8, GOLD_D, 6); Q.ell(g, d * 104, -4, 21, 10, 0, '#a8701a', 5); }
    // sırtlık
    g.beginPath();
    g.moveTo(-118, -70); g.lineTo(-128, -236); g.bezierCurveTo(-134, -330, -84, -350, -50, -338); g.quadraticCurveTo(0, -392, 50, -338); g.bezierCurveTo(84, -350, 134, -330, 128, -236); g.lineTo(118, -70); g.closePath();
    let gr = g.createLinearGradient(-130, 0, 130, 0);
    gr.addColorStop(0, '#b87a18'); gr.addColorStop(0.3, '#ffdf80'); gr.addColorStop(0.7, '#f0b536'); gr.addColorStop(1, '#a86c14');
    g.fillStyle = gr; g.fill(); g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
    g.beginPath();
    g.moveTo(-94, -70); g.lineTo(-102, -232); g.bezierCurveTo(-106, -306, -70, -322, -44, -312); g.quadraticCurveTo(0, -352, 44, -312); g.bezierCurveTo(70, -322, 106, -306, 102, -232); g.lineTo(94, -70); g.closePath();
    gr = Q.grad(g, -340, -70, '#d8452f', '#8e1f2a');
    g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.stroke();
    // kapitone
    g.save(); g.clip();
    g.strokeStyle = 'rgba(70,8,18,0.5)'; g.lineWidth = 4;
    for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(i * 48 - 200, -380); g.lineTo(i * 48 + 140, -40); g.stroke(); g.beginPath(); g.moveTo(i * 48 + 200, -380); g.lineTo(i * 48 - 140, -40); g.stroke(); }
    for (let r = 0; r < 7; r++) for (let i = -3; i <= 3; i++) Q.ell(g, i * 48 + (r % 2 ? 24 : 0), -332 + r * 48 + 4, 5.5, 5.5, 0, GOLD, 2);
    g.restore();
    // tepe tacı
    Q.poly(g, [-34, -356, -42, -398, -18, -378, 0, -408, 18, -378, 42, -398, 34, -356], GOLD, 6);
    Q.ell(g, 0, -369, 8, 8, 0, '#d8452f', 4);
    // oturak
    Q.box(g, -122, -92, 244, 62, 22, '#b02c30', 8);
    Q.box(g, -108, -88, 216, 20, 10, 'rgba(255,190,160,0.28)');
    Q.box(g, -126, -46, 252, 22, 8, GOLD, 6);
  });
  const chairArms = () => Q.sprite('show-chairA', 400, 220, (g) => {
    g.translate(200, 200);
    for (const d of [-1, 1]) {
      g.save(); g.scale(d, 1);
      Q.box(g, 92, -142, 50, 112, 16, '#b02c30', 7);
      Q.box(g, 84, -158, 66, 40, 20, GOLD, 7);
      Q.ell(g, 117, -138, 11, 11, 0, '#fff0b8', 4);
      g.restore();
    }
  });
  // seyirci locası
  const boxSprite = (n) => Q.sprite('show-box' + n, 120 + n * 128, 110, (g, w) => {
    Q.box(g, 6, 18, w - 12, 84, 16, INK);
    Q.box(g, 6, 12, w - 12, 82, 16, '#8a2446', 6);
    for (let i = 0; i < n; i++) { const cx = 60 + 64 + i * 128; g.beginPath(); g.moveTo(cx - 58, 24); g.quadraticCurveTo(cx, 76, cx + 58, 24); g.lineWidth = 7; g.strokeStyle = GOLD; g.stroke(); }
    Q.box(g, 0, 4, w, 24, 10, GOLD, 6);
  });

  // sunucunun elindekiler: mikrofon ve kart
  const micCard = (g, u) => {
    g.save();
    g.translate(15 * u, -8 * u); g.rotate(-0.35);
    Q.box(g, -2.6 * u, -3 * u, 5.2 * u, 17 * u, 2 * u, '#2a2d3e', 2.4 * u);
    Q.ell(g, 0, -6 * u, 5.6 * u, 6 * u, 0, '#c9ced8', 2.4 * u);
    g.restore();
    g.save();
    g.translate(-19 * u, -4 * u); g.rotate(-0.16);
    Q.box(g, -9 * u, -13 * u, 18 * u, 24 * u, 2.4 * u, CREAM, 2.4 * u);
    g.fillStyle = GOLD; g.fillRect(-6.4 * u, -10 * u, 12.8 * u, 4 * u);
    g.fillStyle = 'rgba(27,30,46,0.45)';
    for (let i = 0; i < 3; i++) g.fillRect(-6.4 * u, (-3 + i * 4) * u, (i === 2 ? 8 : 12.8) * u, 1.6 * u);
    g.restore();
  };

  class Stage {
    constructor(game) {
      this.g = game;
      this.t = 0;
      this.cam = Object.assign({}, SHOTS.wide);
      this.to = SHOTS.wide;
      this.md = 'idle';
      const m = MOODS.idle;
      this.c = { a: rgb(m.a), b: rgb(m.b), rim: rgb(m.rim), ba: 0, sw: m.sw, aud: m.aud, vig: m.vig };
      this.beamCol = m.beam;
      this.cheerT = 0;
      this.hitV = 0;
      this.flashV = 0;
      this.sweepT = 0;
      this.drop = 0;
      this.ph = 0;
      this.pulseV = 0; // kalp atışında kameranın hafif yaklaşması
      this.jetT = 0; this.jetN = 0; this.sparks = [];
      this.rainT = 0; this.rainN = 0; this.notes = [];
      this.pops = [];
      this.fans = ROWS.map((r, ri) => {
        const out = [];
        for (let x = WX + r.off + 60, i = 0; x < WX + WW - 40; x += r.gap, i++) out.push({ x: x + Math.sin(i * 7.3 + ri) * 10, v: (i * 7 + ri * 5) % 40, p: (i * 1.7 + ri) % TAU, h: 0.8 + ((i * 37) % 10) / 30 });
        return out;
      });
    }
    shot(n) {
      this.to = SHOTS[n] || SHOTS.wide;
      // locada oyuncu varsa yakın çekim onları kadraj dışında bırakmaz
      if ((n === 'final' || n === 'joy' || n === 'sad') && this.g.crowd.length) this.to = Object.assign({}, this.to, { wx: 962, sx: 812, z: 1.04 });
      if (n === 'dark') { this.cam = Object.assign({}, this.to); this.mood('off', true); }
    }
    focus(who) { this.to = SHOTS[who] || SHOTS.wide; }
    mood(n, now) {
      if (n === 'think') { const G = this.g; n = 'think' + (G.idx <= G.safe[0] ? 0 : G.idx <= G.safe[1] ? 1 : 2); }
      const m = MOODS[n];
      this.md = n;
      if (this.beamCol !== m.beam) { this.beamCol = m.beam; this.c.ba = 0; }
      this.m = m;
      if (now) this.c = { a: rgb(m.a), b: rgb(m.b), rim: rgb(m.rim), ba: m.ba, sw: m.sw, aud: m.aud, vig: m.vig };
    }
    cheer(s) { this.cheerT = Math.max(this.cheerT, s); }
    hit(v) { this.hitV = Math.max(this.hitV, v); }
    flash(v) { this.flashV = Math.max(this.flashV, v); }
    sweep() { this.sweepT = 1.5; }
    pulse(v) { this.pulseV = Math.max(this.pulseV, v); }
    jets(s) { if (this.jetT <= 0) S.sfx('jets', s); this.jetT = Math.max(this.jetT, s); }
    rain(s) { this.rainT = Math.max(this.rainT, s); }
    // kıvılcım, para ve flaşlar: hepsi sahne düzleminde, sayıları sınırlı
    particles(dt) {
      const low = FG.State.settings.quality === 'fast' ? 0.45 : 1;
      if (this.jetT > 0) {
        this.jetT -= dt;
        this.jetN += dt * 400 * low * Math.min(1, this.jetT * 3 + 0.2);
        for (; this.jetN >= 1; this.jetN--) {
          if (this.sparks.length > 420) break;
          const j = JETS[(Math.random() * JETS.length) | 0], a = j.a + (Math.random() - 0.5) * 0.3, v = U.rand(600, 1020);
          this.sparks.push({ x: j.x, y: j.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: U.rand(0.5, 0.95), s: U.rand(12, 26) });
        }
      }
      this.jetN = Math.min(this.jetN, 1);
      let w = 0;
      for (const p of this.sparks) { p.l -= dt; if (p.l <= 0) continue; p.vy += 980 * dt; p.x += p.vx * dt; p.y += p.vy * dt; this.sparks[w++] = p; }
      this.sparks.length = w;
      if (this.rainT > 0) {
        this.rainT -= dt;
        this.rainN += dt * 26 * low;
        for (; this.rainN >= 1; this.rainN--) if (this.notes.length < 110) this.notes.push({ x: U.rand(150, 1770), y: U.rand(-160, -40), v: U.rand(150, 250), p: Math.random() * TAU, q: U.rand(2.2, 4.6), r: U.rand(-0.5, 0.5), s: U.rand(0.62, 0.95) });
      }
      w = 0;
      for (const n of this.notes) { n.y += n.v * dt; n.p += n.q * dt; n.x += Math.sin(n.p * 0.7) * 46 * dt; if (n.y < 1130) this.notes[w++] = n; }
      this.notes.length = w;
      // salon coşunca tribünde fotoğraf makineleri patlar
      if (this.cheerT > 0.3 && this.pops.length < 7 && Math.random() < dt * 11 * low) { const r = ROWS[(Math.random() * 3) | 0], f = U.pick(this.fans[ROWS.indexOf(r)]); this.pops.push({ x: f.x + 18, y: r.y - r.s * 0.62, l: 0.2 }); }
      w = 0;
      for (const p of this.pops) { p.l -= dt; if (p.l > 0) this.pops[w++] = p; }
      this.pops.length = w;
    }
    fogs(g) {
      const k = this.md === 'off' ? 0 : 0.5 + this.c.ba * 0.5, sp = fog();
      if (k <= 0) return;
      g.save();
      g.globalAlpha = Math.min(0.9, k);
      for (let i = 0; i < 3; i++) { const x = ((this.t * (16 + i * 7) + i * 760) % 2900) - 760; g.drawImage(sp.c, x, 806 + i * 46, 1100, 250); }
      g.restore();
    }
    sparkle(g) {
      if (!this.sparks.length && !this.pops.length) return;
      const a = glow('#ffd77a', 32), b = glow('#ffffff', 64);
      g.save();
      g.globalCompositeOperation = 'lighter';
      // kuyruklar iki parlaklıkta toplu çizilir, uçlarına küçük ışık konur
      g.lineCap = 'round';
      for (const [from, to, col, lw] of [[0.4, 9, '#fff2c2', 4], [0, 0.4, '#ff9d3a', 3]]) {
        g.strokeStyle = col; g.lineWidth = lw; g.globalAlpha = from ? 0.95 : 0.7;
        g.beginPath();
        for (const p of this.sparks) if (p.l > from && p.l <= to) { g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032); }
        g.stroke();
      }
      g.globalAlpha = 0.9;
      for (let i = 0; i < this.sparks.length; i += 2) { const p = this.sparks[i]; g.drawImage(a.c, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); }
      // ağızlardaki parlama
      if (this.jetT > 0) for (const j of JETS) { const k = 90 + Math.random() * 40; g.globalAlpha = Math.min(1, this.jetT * 2); g.drawImage(a.c, j.x - k / 2, j.y - k / 2, k, k); }
      for (const p of this.pops) { const k = Math.sin((p.l / 0.2) * Math.PI), s = 50 + k * 130; g.globalAlpha = k; g.drawImage(b.c, p.x - s / 2, p.y - s / 2, s, s); }
      g.restore();
    }
    money(g) {
      if (!this.notes.length) return;
      const sp = note();
      for (const n of this.notes) {
        const f = Math.cos(n.p), sx = (Math.abs(f) < 0.12 ? 0.12 : f) * n.s;
        g.save();
        g.translate(n.x, n.y); g.rotate(n.r + Math.sin(n.p * 0.5) * 0.4); g.scale(sx, n.s);
        g.drawImage(sp.c, -42, -24, 84, 48);
        g.restore();
      }
    }
    // dünya noktasının ekrandaki yeri
    at(x, y) { const c = this.cam; return { x: (x - c.wx) * c.z + c.sx, y: (y - c.wy) * c.z + c.sy }; }
    headOf(who) { const p = who === 'host' ? HOST : SEAT, up = who === 'host' ? 0.92 : 1.2; return this.at(p.x, p.y - p.s * up); }

    update(dt) {
      this.t += dt;
      const c = this.cam, to = this.to, m = this.m || MOODS.idle, C0 = this.c;
      for (const k of ['wx', 'wy', 'sx', 'sy', 'z']) c[k] = U.damp(c[k], to[k], to.k, dt);
      for (const k of ['a', 'b', 'rim']) { const q = rgb(m[k]); for (let i = 0; i < 3; i++) C0[k][i] = U.damp(C0[k][i], q[i], 5, dt); }
      for (const k of ['ba', 'sw', 'aud', 'vig']) C0[k] = U.damp(C0[k], m[k], 4, dt);
      this.ph += dt * (0.5 + C0.sw * 1.4);
      if (this.cheerT > 0) this.cheerT = Math.max(0, this.cheerT - dt);
      if (this.sweepT > 0) this.sweepT = Math.max(0, this.sweepT - dt);
      this.hitV *= Math.exp(-dt * 3.4);
      this.flashV *= Math.exp(-dt * 4);
      this.pulseV *= Math.exp(-dt * 5);
      this.particles(dt);
      const G = this.g, on = G.limit && (G.phase === 'think' || G.phase === 'half' || G.phase === 'dbl' || (G.phase === 'ask' && G.qOn) || (G.phase === 'reveal' && G.result === 'miss'));
      this.drop = U.damp(this.drop, on ? 1 : 0, on ? 6 : 4, dt);
    }

    draw(g) {
      const c = this.cam, C0 = this.c, t = this.t;
      const breathe = Math.sin(t * 0.35) * 5;
      g.save();
      g.translate(c.sx, c.sy + breathe * 0.4);
      const zz = c.z * (1 + this.pulseV * 0.022);
      g.scale(zz, zz);
      g.translate(-c.wx, -c.wy);
      this.wall(g);
      Q.blit(g, setSprite(), WX, WY);
      this.bulbs(g);
      this.tribune(g);
      this.beams(g, 0);
      this.crowd(g);
      this.people(g);
      this.beams(g, 1);
      this.fogs(g);
      this.sparkle(g);
      this.clock(g);
      g.restore();
      this.money(g);
      if (C0.vig > 0.03) FX.vignette(g, C0.vig);
      // son 10 saniye: her saniyede kenarlardan kızarır
      const G = this.g;
      if (G.phase === 'think' && G.limit && G.left <= 10 && G.left > 0) {
        g.save();
        g.globalAlpha = U.clamp((0.22 + (G.tickP || 0) * 0.6) * (0.45 + (1 - G.left / 10) * 0.55), 0, 1);
        g.drawImage(edge(), 0, 0, 1920, 1080);
        g.restore();
      }
      if (this.sweepT > 0) {
        // ışık süpürmesi: karanlık soldan sağa kapanır
        const k = 1 - this.sweepT / 1.5, x = U.lerp(-500, 2300, U.ease.inOutCubic ? U.ease.inOutCubic(k) : k);
        const gr = g.createLinearGradient(x - 420, 0, x + 180, 0);
        gr.addColorStop(0, 'rgba(8,4,18,0)'); gr.addColorStop(0.7, 'rgba(8,4,18,' + (0.6 * Math.sin(k * Math.PI)).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(180,160,255,0)');
        g.fillStyle = gr;
        g.fillRect(x - 420, 0, 600, 1080);
      }
      if (this.flashV > 0.02) { g.fillStyle = 'rgba(255,246,214,' + Math.min(0.75, this.flashV * 0.6).toFixed(3) + ')'; g.fillRect(0, 0, 1920, 1080); }
    }

    // kemerin içi: ışık duvarı, dönen ışınlar
    wall(g) {
      const { a, b, rim } = this.c, h = this.hitV;
      const gr = g.createLinearGradient(0, 40, 0, 640);
      gr.addColorStop(0, css(b)); gr.addColorStop(0.55, css(a)); gr.addColorStop(1, css(b));
      g.fillStyle = gr;
      g.fillRect(250, 40, 1420, 700);
      g.save();
      g.translate(960, 420);
      const n = 12, rot = this.ph * 0.12;
      g.fillStyle = css(rim, 0.1 + h * 0.18);
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const q = rot + (i / n) * TAU;
        g.moveTo(0, 0); g.lineTo(Math.cos(q) * 760, Math.sin(q) * 760); g.lineTo(Math.cos(q + 0.2) * 760, Math.sin(q + 0.2) * 760);
      }
      g.fill();
      g.globalCompositeOperation = 'lighter';
      const s = 1 + h * 0.3 + Math.sin(this.t * 1.7) * 0.03, sp = glow(this.beamCol, 256);
      g.globalAlpha = Math.min(1, 0.3 + this.c.ba * 0.6 + h * 0.4) * (this.md === 'off' ? 0 : 1);
      g.drawImage(sp.c, -420 * s, -420 * s, 840 * s, 840 * s);
      g.restore();
      // platform kenarındaki ışık
      g.fillStyle = css(rim, 0.95);
      g.fillRect(PLAT.x - PLAT.rx - 10, PLAT.y - 60, PLAT.rx * 2 + 20, 260);
      // sütun ışıkları: aşağıdan yukarı akan basamaklar, vuruşta tamamen yanar
      const run = (this.ph * 2.2) % 13;
      for (const cx of COLS) for (let i = 0; i < 13; i++) {
        const d = (i - run + 13) % 13, k = Math.max(0.16, 1 - d / 5, h);
        g.fillStyle = css(rim, Math.min(1, k));
        g.fillRect(cx - 28, 128 + (12 - i) * 44 - 2, 56, 34);
      }
    }
    bulbs(g) {
      if (this.md === 'off') return;
      const sp = glow('#ffdf8a', 32), step = Math.floor(this.ph * 5), all = this.md === 'million' || this.md === 'right' || this.md === 'gold';
      g.save();
      g.globalCompositeOperation = 'lighter';
      BULBS.forEach(([x, y], i) => {
        const lit = (i + step) % 3 === 0 || (all && (i + step) % 2 === 0);
        g.globalAlpha = lit ? 1 : 0.22 + this.hitV * 0.5;
        g.drawImage(sp.c, x - 30, y - 30, 60, 60);
      });
      g.restore();
    }
    tribune(g) {
      const ch = Math.min(1, this.cheerT * 1.6), t = this.t, z = this.cam.z, x0 = this.cam.wx - this.cam.sx / z - 80, x1 = x0 + 1920 / z + 160;
      ROWS.forEach((r, ri) => {
        const w = r.s, h = r.s * 1.25;
        for (const f of this.fans[ri]) {
          if (f.x < x0 || f.x > x1) continue;
          const up = ch > 0.05 && Math.sin(t * 13 * f.h + f.p) > 0.1 - ch * 0.4;
          const hop = ch * Math.abs(Math.sin(t * 7 * f.h + f.p)) * 14 + Math.sin(t * 1.3 + f.p) * 1.6;
          const s = fan(f.v, up);
          g.drawImage(s.c, f.x - w / 2, r.y - h * 0.96 - hop, w, h);
        }
        const rl = railSprite(ri);
        g.drawImage(rl.c, WX, r.y - r.s * 0.3, WW, 74);
      });
      const d = this.c.aud;
      if (d > 0.02) {
        // karartı yalnızca sahnenin gerisini örter
        const gr = g.createLinearGradient(0, 400, 0, 740);
        gr.addColorStop(0, 'rgba(10,5,22,0)'); gr.addColorStop(0.22, 'rgba(10,5,22,' + (d * 0.9).toFixed(3) + ')'); gr.addColorStop(0.86, 'rgba(10,5,22,' + (d * 0.9).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(10,5,22,0)');
        g.fillStyle = gr;
        g.fillRect(WX, 400, WW, 340);
      }
    }
    beams(g, front) {
      const k = this.c.ba * (1 + this.hitV * 0.5);
      if (k < 0.02) return;
      const sp = beam(this.beamCol), sw = this.c.sw;
      g.save();
      g.globalCompositeOperation = 'lighter';
      const L = front ? [[HOST.x - 60, 0.07, 1], [SEAT.x + 60, -0.07, 1.25]] : [[430, -0.34, 0.8], [700, 0.1, 0.7], [1220, -0.1, 0.7], [1490, 0.34, 0.8]];
      L.forEach(([x, a, w], i) => {
        g.save();
        g.translate(x, -70);
        g.rotate(a + Math.sin(this.ph * 0.9 + i * 1.9) * 0.16 * Math.min(1.6, sw) * (front ? 0.25 : 1));
        g.globalAlpha = Math.min(1, k * (front ? 0.95 : 1.2));
        g.drawImage(sp.c, -160 * w * 1.1, 0, 320 * w * 1.1, 1000);
        g.restore();
      });
      g.restore();
    }

    // gerçek oyuncu seyirciler: öndeki locada
    crowd(g) {
      const G = this.g, qs = G.phase === 'roles' || G.phase === 'wait' ? [] : G.crowd;
      if (!qs.length) return;
      const n = qs.length, w = 120 + n * 128, x0 = BOX.x - w / 2;
      qs.forEach((q, i) => {
        const x = x0 + 60 + 64 + i * 128, act = q.clap > 0;
        const good = G.shown && G.result !== 'miss' && q.guess >= 0;
        const expr = good ? (q.guess === G.q.ok ? 'win' : 'sad') : act ? 'happy' : G.phase === 'final' ? 'surprise' : G.phase === 'think' ? 'worry' : 'idle';
        C.draw(g, x, BOX.y - 40 - (act ? Math.abs(Math.sin(this.t * 22)) * 12 : 0), 190, q.look, { t: this.t, dir: G.phase === 'over' || G.phase === 'open' ? 'down' : 'downright', expr, seed: q.i * 2.1, noShadow: true, carry: act && Math.sin(this.t * 26) > 0 });
      });
      Q.blit(g, boxSprite(n), x0, BOX.y - 78);
      qs.forEach((q, i) => {
        const x = x0 + 60 + 64 + i * 128;
        FX.text(g, FX.fit(g, q.p.name, 25, 118), x, BOX.y - 10, 25, CREAM, { shadowColor: '#23091f', shadowA: 1 });
      });
    }

    people(g) {
      const G = this.g, P = G.phase, t = this.t, h = G.host, s = G.seat;
      if (P === 'wait' || P === 'roles') { this.chair(g, null); return; }
      const talk = (P === 'ask' && G.qOn && G.opened < 4) || P === 'ladder' || P === 'open' || (P === 'reveal' && G.shown);
      const L = h ? h.look : G.autoLook;
      const won = G.shown && G.result === 'right', lost = (P === 'reveal' && G.result === 'wrong') || P === 'timeout';
      // sunucu
      const look = P === 'think' || P === 'final' || P === 'half' || P === 'phone' || P === 'vote' || (P === 'reveal' && !G.shown);
      const hop = talk ? Math.abs(Math.sin(t * 7)) * 4 : 0;
      C.draw(g, HOST.x, HOST.y - hop, HOST.s, L, {
        t, dir: look ? 'downright' : 'down', outfit: 'waiter', fitCol: '#2a2140', seed: 3, hold: micCard,
        expr: won || (P === 'over' && G.over.money) ? 'win' : lost ? 'sad' : P === 'final' ? 'focus' : talk ? 'happy' : 'idle',
      });
      this.chair(g, s);
    }
    chair(g, s) {
      const G = this.g, P = G.phase, t = this.t, x = SEAT.x, y = SEAT.y;
      Q.ell(g, x, y + 2, 160, 26, 0, 'rgba(8,4,16,0.42)');
      Q.blit(g, chairBack(), x - 200, y - 400);
      if (s) {
        const won = (G.shown && G.result === 'right') || P === 'left' || (P === 'over' && G.over.money > 0);
        const lost = (P === 'reveal' && G.result === 'wrong') || P === 'timeout' || (P === 'over' && !G.over.money);
        const hot = P === 'think' && G.limit && G.left < 6, fin = P === 'final' || (P === 'reveal' && !G.shown);
        const big = P === 'over' && G.over.kind === 'win';
        const j = won ? Math.abs(Math.sin(t * 9)) * (big ? 46 : 24) : 0;
        const shiver = fin ? Math.sin(t * 46) * 1.4 : hot ? Math.sin(t * 38) * 1.8 : 0;
        C.draw(g, x + shiver, y - 74 - j, SEAT.s, s.look, {
          t, seed: s.i, noShadow: true, carry: won, squash: lost ? 0.93 : 1,
          dir: P === 'ask' || P === 'ladder' ? 'downleft' : 'down',
          expr: won ? 'win' : lost ? 'sad' : hot ? 'surprise' : fin || P === 'think' || P === 'half' ? 'worry' : 'happy',
        });
        // ter damlaları
        if (fin || hot) for (let i = 0; i < 3; i++) {
          const k = (t * 0.9 + i / 3) % 1, d = i % 2 ? 1 : -1;
          g.save();
          g.globalAlpha = 1 - k;
          g.translate(x + d * (64 + k * 26), y - 262 + k * 70 + i * 8);
          g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(9, 3, 0, 8); g.quadraticCurveTo(-9, 3, 0, -11);
          g.fillStyle = '#9adcf5'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
          g.restore();
        }
      }
      Q.blit(g, chairArms(), x - 200, y - 200);
    }

    // süre saati: sahnenin tavanından iner
    clock(g) {
      const G = this.g, k = this.drop;
      if (k < 0.01) return;
      const x = 962, y = U.lerp(130, 428, k), n = Math.max(0, Math.ceil(G.left)), hot = n <= 10 && G.phase === 'think';
      const pul = hot ? 1 + (G.tickP || 0) * 0.12 : 1 + (G.tickP || 0) * 0.02;
      g.save();
      g.translate(x, y);
      g.rotate(Math.sin(this.t * 1.4) * 0.012);
      g.lineWidth = 7; g.strokeStyle = INK;
      g.beginPath(); g.moveTo(-34, -70); g.lineTo(-34, -620); g.moveTo(34, -70); g.lineTo(34, -620); g.stroke();
      g.scale(pul, pul);
      Q.ell(g, 0, 8, 98, 98, 0, INK);
      Q.ell(g, 0, 0, 96, 96, 0, hot ? '#e0452f' : GOLD, 7);
      Q.ell(g, 0, 0, 78, 78, 0, '#170d26', 5);
      // kalan süre halkası
      const f = G.limit ? U.clamp(G.left / G.limit, 0, 1) : 1;
      g.lineWidth = 11; g.lineCap = 'butt';
      g.strokeStyle = 'rgba(244,236,220,0.13)';
      g.beginPath(); g.arc(0, 0, 65, 0, TAU); g.stroke();
      g.strokeStyle = hot ? '#ff5b4a' : f > 0.5 ? '#6fe0a0' : GOLD;
      g.beginPath(); g.arc(0, 0, 65, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.stroke();
      FX.text(g, String(n), 0, 5, 78, hot ? '#ff8a78' : CREAM, { shadow: false });
      g.restore();
    }
  }
  S.Stage = Stage;
  S.stageParts = { chairBack, chairArms, glow, beam, micCard, GOLD, GOLD_D, GOLD_L };
})();
