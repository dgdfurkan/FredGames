/* Fred Party - çiftlik ve göl hayvanları: yandan görünüm, yürüme döngüsü.
   Farm.draw(g, tür, x, y, s, {walk, t, dir, hat}) · x,y ayak noktası, s boy ölçeği (100 = koyun) */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, Q = FG.Quick, TAU = Math.PI * 2;
  const INK = Q.INK;
  const F = (Q.Farm = {});
  // ad: tekil, çokluk eki almayan hali ("Kaç Koyun Geçti?")
  F.KINDS = {
    sheep: { n: 'Koyun', legs: 4, w: 118 }, black: { n: 'Kara Koyun', legs: 4, w: 118 }, cow: { n: 'İnek', legs: 4, w: 150 },
    hen: { n: 'Tavuk', legs: 2, w: 78 }, duck: { n: 'Ördek', legs: 2, w: 82 }, horse: { n: 'At', legs: 4, w: 156 },
    goat: { n: 'Keçi', legs: 4, w: 116 }, rabbit: { n: 'Tavşan', legs: 4, w: 80 }, donkey: { n: 'Eşek', legs: 4, w: 146 },
  };

  let g, L; // çizim bağlamı ve çizgi kalınlığı
  const E = (x, y, rx, ry, rot, fill, lw) => Q.ell(g, x, y, rx, ry, rot, fill, lw == null ? L : lw);
  const P = (pts, fill, lw) => Q.poly(g, pts, fill, lw == null ? L : lw);
  function line(x0, y0, x1, y1, w, col) {
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
    g.lineWidth = w + L * 2; g.strokeStyle = INK; g.stroke();
    g.lineWidth = w; g.strokeStyle = col; g.stroke();
  }
  // kalça (x, y), ayak yere basar; ph yürüme fazı
  function leg(x, y, ph, w, col, hoof, mv) {
    const sw = Math.sin(ph) * 13 * mv, up = Math.max(0, Math.cos(ph)) * 7 * mv;
    line(x, y, x + sw, -w * 0.5 - up, w, col);
    if (hoof) {
      g.beginPath(); g.moveTo(x + sw - w * 0.45, -w * 0.35 - up); g.lineTo(x + sw + w * 0.55, -w * 0.35 - up);
      g.lineWidth = w * 0.8; g.strokeStyle = hoof; g.stroke();
    }
  }
  function four(xb, xf, y, wk, w, col, hoof, mv, back) {
    // arka plandaki bacak çifti koyu, öndeki çift açık
    if (back) {
      const d = U.shade(col, -0.22);
      leg(xb + 9, y, wk + Math.PI, w, d, hoof, mv);
      leg(xf + 9, y, wk, w, d, hoof, mv);
    } else {
      leg(xb, y, wk, w, col, hoof, mv);
      leg(xf, y, wk + Math.PI, w, col, hoof, mv);
    }
  }
  const eye = (x, y, r) => {
    E(x, y, r, r * 1.15, 0, INK, 0);
    E(x + r * 0.35, y - r * 0.4, r * 0.34, r * 0.34, 0, '#fff', 0);
  };
  function wool(col, pts) {
    g.beginPath();
    for (const p of pts) { g.moveTo(p[0] + p[2] + L, p[1]); g.arc(p[0], p[1], p[2] + L, 0, TAU); }
    g.fillStyle = INK; g.fill();
    g.beginPath();
    for (const p of pts) { g.moveTo(p[0] + p[2], p[1]); g.arc(p[0], p[1], p[2], 0, TAU); }
    g.fillStyle = col; g.fill();
  }
  const D = {};
  function sheepLike(wk, mv, t, body, face, legC) {
    four(-24, 22, -34, wk, 9, legC, null, mv, true);
    four(-24, 22, -34, wk, 9, legC, null, mv, false);
    wool(body, [[-38, -52, 17], [-26, -70, 18], [-4, -77, 19], [18, -72, 18], [32, -55, 17], [18, -40, 17], [-4, -36, 18], [-26, -40, 17], [-2, -56, 26]]);
    g.strokeStyle = U.shade(body, -0.16); g.lineWidth = 3; g.lineCap = 'round';
    for (const c of [[-24, -62], [2, -66], [-8, -46], [16, -52]]) { g.beginPath(); g.arc(c[0], c[1], 7, 0.3, 2.6); g.stroke(); }
    const nod = Math.sin(wk * 2) * 1.6 * mv;
    // kulaklar, yüz, perçem
    E(34, -70 + nod, 5, 11, 1.15, U.shade(face, -0.12));
    E(50, -62 + nod, 15, 19, -0.5, face);
    E(36, -64 + nod, 12, 5.5, -0.35, U.shade(face, 0.08));
    wool(body, [[40, -80 + nod, 8], [50, -82 + nod, 8]]);
    eye(52, -66 + nod, 3.4);
    E(61, -53 + nod, 2, 1.4, 0, INK, 0);
  }
  D.sheep = (wk, mv, t) => sheepLike(wk, mv, t, '#fdf8ee', '#4a4152', '#4a4152');
  D.black = (wk, mv, t) => sheepLike(wk, mv, t, '#4c465c', '#ead7bd', '#ead7bd');
  D.cow = (wk, mv, t) => {
    four(-46, 28, -36, wk, 13, '#fbf6ec', '#5b4a43', mv, true);
    // kuyruk
    const tw = Math.sin(t * 3) * 5;
    g.beginPath(); g.moveTo(-60, -78); g.quadraticCurveTo(-76 + tw, -60, -70 + tw, -36);
    g.lineWidth = 7; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
    E(-70 + tw, -32, 5, 8, 0, '#4b3a35');
    E(-22, -36, 14, 9, 0, '#ffb3b8');
    four(-46, 28, -36, wk, 13, '#fbf6ec', '#5b4a43', mv, false);
    Q.box(g, -64, -94, 112, 62, 26, '#fbf6ec', L);
    g.save();
    Q.box(g, -64, -94, 112, 62, 26); g.clip();
    E(-40, -84, 22, 18, 0.4, '#4b3a35', 0); E(6, -88, 20, 15, -0.3, '#4b3a35', 0); E(-8, -44, 20, 13, 0.2, '#4b3a35', 0); E(42, -56, 11, 16, 0, '#4b3a35', 0);
    g.restore();
    Q.box(g, -64, -94, 112, 62, 26, null, L);
    const nod = Math.sin(wk * 2) * 1.8 * mv;
    P([52, -112 + nod, 46, -124 + nod, 58, -118 + nod], '#efe0c4');
    P([72, -112 + nod, 80, -124 + nod, 66, -118 + nod], '#efe0c4');
    E(42, -102 + nod, 12, 6.5, 0.35, '#4b3a35');
    Q.box(g, 46, -116 + nod, 32, 44, 14, '#fbf6ec', L);
    E(54, -104 + nod, 8, 9, 0, '#4b3a35', 0);
    Q.box(g, 46, -88 + nod, 40, 23, 11, '#ffb3b8', L);
    E(76, -78 + nod, 2.6, 3.4, 0, INK, 0); E(64, -77 + nod, 2.6, 3.4, 0, INK, 0);
    eye(68, -101 + nod, 4);
    E(50, -62, 6, 7, 0, '#ffc83d');
  };
  function equine(wk, mv, t, body, mane, muzz, ears) {
    const d = U.shade(body, -0.1);
    four(-44, 24, -44, wk, 11, body, '#3d3230', mv, true);
    const tw = Math.sin(t * 2.6) * 5;
    g.beginPath(); g.moveTo(-56, -88); g.bezierCurveTo(-78, -86, -80 + tw, -60, -70 + tw, -34); g.bezierCurveTo(-64 + tw, -52, -62, -62, -52, -70); g.closePath();
    g.fillStyle = mane; g.fill(); g.lineWidth = L; g.strokeStyle = INK; g.stroke();
    four(-44, 24, -44, wk, 11, body, '#3d3230', mv, false);
    const nod = Math.sin(wk * 2) * 2.4 * mv;
    // gövde ve boyun tek parça
    g.beginPath();
    g.moveTo(-58, -76);
    g.bezierCurveTo(-58, -98, -34, -98, 0, -92);
    g.bezierCurveTo(20, -92, 28, -112, 40, -132 + nod);
    g.lineTo(64, -124 + nod);
    g.bezierCurveTo(60, -104, 52, -84, 44, -66);
    g.bezierCurveTo(38, -42, -52, -42, -58, -76);
    g.closePath();
    g.fillStyle = body; g.fill(); g.lineWidth = L; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
    E(-10, -52, 30, 5, 0, d, 0);
    // yele
    g.beginPath(); g.moveTo(46, -140 + nod); g.quadraticCurveTo(24, -128 + nod, 10, -94); g.quadraticCurveTo(28, -98, 48, -124 + nod); g.closePath();
    g.fillStyle = mane; g.fill(); g.stroke();
    if (ears > 20) { E(44, -148 + nod, 5.5, ears * 0.62, -0.28, body); E(56, -148 + nod, 5.5, ears * 0.62, 0.18, body); } else { P([44, -138 + nod, 44, -156 + nod, 54, -142 + nod], body); P([54, -140 + nod, 60, -156 + nod, 64, -138 + nod], body); }
    g.save(); g.translate(58, -124 + nod); g.rotate(0.62);
    Q.box(g, -16, -15, 56, 30, 14, body, L);
    Q.box(g, 20, -13, 20, 26, 10, muzz, 0);
    Q.box(g, -16, -15, 56, 30, 14, null, L);
    E(33, -2, 2.4, 3, 0, INK, 0);
    g.restore();
    eye(62, -126 + nod, 4);
  }
  D.horse = (wk, mv, t) => equine(wk, mv, t, '#b9733f', '#5a3322', '#dba77a', 12);
  D.donkey = (wk, mv, t) => { g.save(); g.scale(0.94, 0.9); equine(wk, mv, t, '#9aa0b0', '#5d6276', '#eceaf0', 34); g.restore(); };
  D.goat = (wk, mv, t) => {
    four(-28, 20, -36, wk, 8, '#e9dcc6', '#5b4a43', mv, true);
    E(-46, -84, 6, 12, -0.7, '#e9dcc6');
    four(-28, 20, -36, wk, 8, '#e9dcc6', '#5b4a43', mv, false);
    const nod = Math.sin(wk * 2) * 1.8 * mv;
    // gövde ve boyun tek parça
    g.beginPath();
    g.moveTo(-46, -62); g.bezierCurveTo(-46, -86, -30, -86, 0, -83); g.bezierCurveTo(18, -82, 26, -90, 34, -104 + nod);
    g.lineTo(58, -92 + nod); g.bezierCurveTo(52, -78, 44, -70, 40, -56); g.bezierCurveTo(34, -32, -46, -30, -46, -62); g.closePath();
    g.fillStyle = '#f3e9d7'; g.fill(); g.lineWidth = L; g.strokeStyle = INK; g.stroke();
    E(-6, -41, 26, 5, 0, '#d9c9ac', 0);
    // boynuzlar
    g.lineCap = 'round';
    for (const o of [[40, 0], [50, 3]]) {
      g.beginPath(); g.moveTo(o[0], -108 + nod); g.quadraticCurveTo(o[0] - 6, -128 + nod, o[0] - 22 + o[1], -126 + nod);
      g.lineWidth = 8 + L * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#8d7760'; g.stroke();
    }
    E(32, -98 + nod, 13, 5.5, 0.35, '#e9dcc6');
    Q.box(g, 34, -112 + nod, 40, 27, 12, '#f3e9d7', L);
    P([56, -86 + nod, 66, -86 + nod, 58, -68 + nod], '#d9c9ac');
    eye(52, -102 + nod, 3.6);
    E(69, -97 + nod, 2, 2.6, 0, INK, 0);
  };
  D.hen = (wk, mv, t) => {
    for (const s of [Math.PI, 0]) {
      const sw = Math.sin(wk + s) * 10 * mv, up = Math.max(0, Math.cos(wk + s)) * 6 * mv, bx = s ? 6 : -2;
      line(bx, -26, bx + sw, -4 - up, 3.4, '#ffa53a');
      g.beginPath(); g.moveTo(bx + sw - 6, -2 - up); g.lineTo(bx + sw + 9, -2 - up); g.lineWidth = 4.5; g.strokeStyle = '#e88a22'; g.stroke();
    }
    const pk = Math.sin(wk * 2) * 3 * mv;
    // kuyruk tüyleri
    E(-34, -58, 8, 20, -0.75, '#e7dccb'); E(-28, -64, 8, 21, -0.4, '#fffaf0');
    g.beginPath(); g.moveTo(-34, -46); g.bezierCurveTo(-32, -20, 24, -14, 30, -44); g.bezierCurveTo(32, -58, 34 + pk, -70, 32 + pk, -84); g.lineTo(12 + pk, -84); g.bezierCurveTo(8, -62, -20, -60, -34, -46); g.closePath();
    g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = L; g.strokeStyle = INK; g.stroke();
    E(-6, -42, 18, 11, 0.12 + Math.sin(wk * 2) * 0.08 * mv, '#eee2cf');
    // ibik, baş, gaga
    E(14 + pk, -101, 5, 6, 0, '#ff5b4a'); E(22 + pk, -104, 5.5, 7, 0, '#ff5b4a'); E(30 + pk, -100, 5, 6, 0, '#ff5b4a');
    E(22 + pk, -85, 15, 15, 0, '#fffaf0');
    P([34 + pk, -90, 49 + pk, -84, 34 + pk, -79], '#ffa53a');
    E(35 + pk, -73, 4.5, 7, 0, '#ff5b4a');
    eye(26 + pk, -88, 3.2);
  };
  D.duck = (wk, mv, t) => {
    for (const s of [Math.PI, 0]) {
      const sw = Math.sin(wk + s) * 8 * mv, up = Math.max(0, Math.cos(wk + s)) * 5 * mv, bx = s ? 4 : -4;
      line(bx, -20, bx + sw, -4 - up, 4, '#ff9a2e');
      E(bx + sw + 5, -3 - up, 9, 3.6, 0, '#ff9a2e', L * 0.7);
    }
    g.save(); g.rotate(Math.sin(wk) * 0.05 * mv);
    D.duckTop(t);
    g.restore();
  };
  // gölde yüzen ördek aynı üst gövdeyi kullanır
  D.duckTop = (t, body, head) => {
    body = body || '#ffd84a'; head = head || body;
    g.beginPath(); g.moveTo(-42, -52); g.quadraticCurveTo(-30, -44, -18, -46); g.lineTo(8, -46); g.bezierCurveTo(36, -46, 40, -14, 4, -13); g.bezierCurveTo(-26, -12, -40, -26, -42, -52); g.closePath();
    g.fillStyle = body; g.fill(); g.lineWidth = L; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
    // boyun gövdeyle başı birleştirir
    g.beginPath(); g.moveTo(3, -62); g.quadraticCurveTo(6, -50, -4, -46); g.lineTo(26, -34); g.quadraticCurveTo(34, -44, 33, -58); g.closePath(); g.fillStyle = body; g.fill();
    g.beginPath(); g.moveTo(3, -62); g.quadraticCurveTo(6, -50, -4, -46); g.moveTo(33, -58); g.quadraticCurveTo(33, -48, 28, -40); g.stroke();
    E(18, -66, 18, 18, 0, head);
    if (head === body) { g.beginPath(); g.moveTo(6, -53); g.lineTo(29, -53); g.lineTo(27, -44); g.lineTo(6, -46); g.closePath(); g.fillStyle = body; g.fill(); }
    E(-6, -32, 18, 10, 0.12, U.shade(body, -0.12));
    P([33, -70, 53, -64, 52, -57, 33, -58], '#ff9a2e');
    eye(24, -70, 3.4);
  };
  D.rabbit = (wk, mv, t) => {
    // zıplayarak gider
    const h = Math.abs(Math.sin(wk * 0.5)) * mv, st = h * 6;
    g.save(); g.translate(0, -h * 16); g.rotate(-Math.cos(wk * 0.5) * 0.12 * mv);
    E(-14, -5, 15, 6.5, 0, '#cbb8a6'); E(20 + st, -5, 8, 5.5, 0, '#cbb8a6');
    E(-36, -26, 8.5, 8.5, 0, '#fff8ee');
    E(-8, -25, 28, 20, -0.1, '#d9c7b5');
    E(16, -72, 6.5, 20, -0.35, '#d9c7b5'); E(16, -72, 2.6, 13, -0.35, '#ffb3b8', 0);
    E(26, -74, 6.5, 20, 0.05, '#d9c7b5'); E(26, -74, 2.6, 13, 0.05, '#ffb3b8', 0);
    E(24, -44, 17, 15, 0, '#d9c7b5');
    E(39, -42, 2.6, 2.2, 0, '#ff7a8a', 0);
    eye(29, -47, 3.4);
    g.restore();
  };
  // Şapka: sayılacak ayırt edici özellik. Tür başına baş üstü noktası
  const HEAD = { sheep: [48, -88], black: [48, -88], cow: [62, -116], hen: [22, -98], duck: [18, -83], horse: [54, -138], goat: [52, -112], rabbit: [20, -61], donkey: [51, -124] };
  function hatOn(k) {
    const h = HEAD[k];
    g.save(); g.translate(h[0], h[1]); g.rotate(0.08);
    E(0, 2, 25, 6, 0, '#d8463c'); Q.box(g, -14, -21, 28, 23, 9, '#ff5b4a', L); Q.box(g, -14, -7, 28, 7, 2, '#ffc83d', 0);
    g.restore();
  }

  F.draw = (ctx, kind, x, y, s, o) => {
    o = o || {};
    const k = s / 100;
    g = ctx;
    L = 3.4;
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    g.scale(k * (o.dir < 0 ? -1 : 1), k);
    g.lineJoin = 'round';
    if (o.shadow !== false && !o.top) Q.ell(g, 0, 0, F.KINDS[kind].w * 0.46, 8, 0, 'rgba(20,30,20,0.22)');
    if (o.top) D.duckTop(o.t || 0, o.body, o.head);
    else D[kind](o.walk || 0, o.mv == null ? 1 : o.mv, o.t || 0);
    if (o.hat) hatOn(kind);
    g.restore();
  };
  // Yürüme döngüsünün 12 karesi önbellekten basılır: 30 hayvan bir arada akıcı gider
  const N = 12;
  F.stamp = (ctx, kind, x, y, s, walk, dir, hat, mv) => {
    const moving = mv == null ? 1 : mv;
    // tavşanın bir zıplayışı iki adım sürer
    const per = kind === 'rabbit' ? TAU * 2 : TAU;
    const f = moving ? Math.floor((((walk % per) + per) % per) / per * N) : 0;
    const w = Math.ceil(s * 2.1), h = Math.ceil(s * 2.05);
    const sp = Q.sprite('farm|' + kind + '|' + Math.round(s) + '|' + f + '|' + (hat ? 1 : 0) + (moving ? 'm' : 's'), w, h, (c) =>
      F.draw(c, kind, w * 0.48, h * 0.9, s, { walk: (f / N) * per, mv: moving, t: f * 0.35, hat, shadow: false }));
    ctx.save();
    ctx.translate(x, y);
    if (dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(sp.c, -w * 0.48, -h * 0.9, w, h);
    ctx.restore();
  };
})();
