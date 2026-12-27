/* Fred Party - karakterler: 12 tür, 12 aksesuar, dört yönlü çizim ve portre önbelleği */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U;
  const INK = '#1b1e2e';
  // 8 yön: sağdan saat yönünde. [görünüm, 3/4 mü, aynala]
  const OCT = ['right', 'downright', 'down', 'downleft', 'left', 'upleft', 'up', 'upright'];
  const OCT_IX = { right: 0, downright: 1, down: 2, downleft: 3, left: 4, upleft: 5, up: 6, upright: 7 };
  const VIEW8 = [['s', 0, false], ['f', 1, false], ['f', 0, false], ['f', 1, true], ['s', 0, true], ['b', 1, true], ['b', 0, false], ['b', 1, false]];
  const DIR_OCT = { right: 0, down: 2, left: 4, up: 6 };
  const Q8 = Math.PI / 4;
  const mod8 = (n) => ((n % 8) + 8) % 8;
  const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  const compat = (oct, dir) => { const k = DIR_OCT[dir]; if (k == null || oct == null) return false; const df = mod8(oct - k); return df === 0 || df === 1 || df === 7; };
  const TAU = Math.PI * 2;

  const C = (FG.Char = {});
  C.INK = INK;
  C.SPECIES = [
    { id: 'cat', n: 'Kedi' }, { id: 'bear', n: 'Ayı' }, { id: 'bunny', n: 'Tavşan' }, { id: 'fox', n: 'Tilki' },
    { id: 'frog', n: 'Kurbağa' }, { id: 'panda', n: 'Panda' }, { id: 'robot', n: 'Robot' }, { id: 'penguin', n: 'Penguen' },
    { id: 'mouse', n: 'Fare' }, { id: 'dog', n: 'Köpek' }, { id: 'chick', n: 'Civciv' }, { id: 'dragon', n: 'Ejder' },
  ];
  C.HATS = [
    { id: 'none', n: 'Yok' }, { id: 'beanie', n: 'Bere' }, { id: 'cap', n: 'Kep' }, { id: 'crown', n: 'Taç' },
    { id: 'bow', n: 'Fiyonk' }, { id: 'phones', n: 'Kulaklık' }, { id: 'glasses', n: 'Gözlük' }, { id: 'tophat', n: 'Silindir' },
    { id: 'flower', n: 'Çiçek' }, { id: 'sprout', n: 'Filiz' }, { id: 'pirate', n: 'Korsan' }, { id: 'viking', n: 'Viking' },
  ];
  C.spName = (id) => (C.SPECIES.find((s) => s.id === id) || C.SPECIES[0]).n;
  C.hatName = (id) => (C.HATS.find((s) => s.id === id) || C.HATS[0]).n;
  C.defaultLook = (i) => ({ sp: C.SPECIES[(i * 5) % C.SPECIES.length].id, hat: C.HATS[[1, 4, 2, 8][i % 4]].id });

  // Oyuncu nesnesinden görünüm: {sp, hat, color}
  C.lookOf = (p) => ({ sp: (p.look && p.look.sp) || 'cat', hat: (p.look && p.look.hat) || 'none', color: p.color || '#ff5b4a' });

  // ---------- şekil yardımcıları ----------
  function ell(g, x, y, rx, ry, rot) {
    g.beginPath();
    g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
  }
  function circ(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, Math.max(0.1, r), 0, TAU);
  }
  function rrect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function poly(g, pts) {
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      if (i === 0) g.moveTo(pts[i], pts[i + 1]);
      else g.lineTo(pts[i], pts[i + 1]);
    }
    g.closePath();
  }
  function fs(g, fill, lw) {
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (lw) {
      g.lineWidth = lw;
      g.stroke();
    }
  }

  // Renk paleti önbelleği
  const palCache = new Map();
  function pal(color, sp) {
    const key = color + sp;
    let p = palCache.get(key);
    if (p) return p;
    p = {
      body: color,
      dark: U.shade(color, -0.28),
      deep: U.mix(color, INK, 0.62),
      light: U.shade(color, 0.32),
      belly: U.mix(color, '#fff4e2', 0.68),
      inner: U.mix(color, '#ffb3c2', 0.55),
      cream: '#fff4e2',
      head: color,
      limb: color,
    };
    if (sp === 'panda') {
      // panda: beyaz kafa, siyah kulak/göz/kol; gövde oyuncu renginde kalır
      p.head = '#f7f2e8';
      p.deep = '#2c3044';
      p.dark = '#2c3044';
      p.limb = '#2c3044';
    }
    if (sp === 'robot') {
      p.body = U.mix(color, '#c9d2e3', 0.35);
      p.dark = U.mix(color, '#56607a', 0.5);
      p.belly = U.mix(color, '#e9eef7', 0.7);
    }
    palCache.set(key, p);
    return p;
  }

  // ---------- kulaklar / boynuzlar (başın arkası) ----------
  function earsBack(g, sp, view, hx, hy, R, P, lw) {
    const side = view === 's';
    if (sp === 'cat' || sp === 'fox') {
      const big = sp === 'fox' ? 1.15 : 1;
      const pts = side ? [[-0.55, 0.15], [0.15, 0]] : [[-1, 0], [1, 0]];
      for (const [d, off] of pts) {
        const s = side ? 1 : d;
        const bx = hx + (side ? R * d : R * 0.62 * d), by = hy - R * 0.55;
        const tx = bx + s * R * 0.18 * big - (side ? R * 0.1 : 0), ty = hy - R * 1.28 * big;
        const ix = bx - s * R * 0.42 * big, iy = hy - R * 0.86;
        poly(g, [bx + s * R * 0.28, by, tx, ty, ix, iy]);
        g.lineJoin = 'round';
        fs(g, off ? P.dark : P.body, lw);
        poly(g, [bx + s * R * 0.12, by - R * 0.12, tx + s * R * -0.02, ty + R * 0.28, ix + s * R * 0.12, iy + R * 0.02]);
        fs(g, sp === 'fox' ? P.cream : P.inner, 0);
      }
    } else if (sp === 'bear' || sp === 'panda') {
      const col = sp === 'panda' ? P.deep : P.body;
      const xs = side ? [-0.15, 0.45] : [-0.72, 0.72];
      for (const d of xs) {
        circ(g, hx + R * d, hy - R * 0.74, R * 0.33);
        fs(g, col, lw);
        if (sp === 'bear') {
          circ(g, hx + R * d, hy - R * 0.74, R * 0.16);
          fs(g, P.inner, 0);
        }
      }
    } else if (sp === 'bunny') {
      const xs = side ? [[-0.35, -0.35], [0.05, -0.15]] : [[-0.4, -0.18], [0.4, 0.18]];
      for (const [d, rot] of xs) {
        ell(g, hx + R * d, hy - R * 1.28, R * 0.24, R * 0.62, rot);
        fs(g, P.body, lw);
        ell(g, hx + R * d, hy - R * 1.22, R * 0.11, R * 0.42, rot);
        fs(g, P.inner, 0);
      }
    } else if (sp === 'mouse') {
      const xs = side ? [-0.35, 0.25] : [-0.86, 0.86];
      for (const d of xs) {
        circ(g, hx + R * d, hy - R * 0.62, R * 0.44);
        fs(g, P.body, lw);
        circ(g, hx + R * d, hy - R * 0.62, R * 0.26);
        fs(g, P.inner, 0);
      }
    } else if (sp === 'frog') {
      const xs = side ? [0.2] : [-0.5, 0.5];
      for (const d of xs) {
        circ(g, hx + R * d, hy - R * 0.76, R * 0.38);
        fs(g, P.body, lw);
      }
    } else if (sp === 'robot') {
      g.beginPath();
      g.moveTo(hx, hy - R * 0.9);
      g.lineTo(hx, hy - R * 1.38);
      g.lineWidth = lw * 1.2;
      g.stroke();
    } else if (sp === 'dragon') {
      const xs = side ? [-0.2, 0.25] : [-0.52, 0.52];
      for (const d of xs) {
        const bx = hx + R * d, by = hy - R * 0.78;
        const s = side ? -1 : Math.sign(d);
        g.beginPath();
        g.moveTo(bx - R * 0.16, by + R * 0.06);
        g.quadraticCurveTo(bx + s * R * 0.05, by - R * 0.3, bx + s * R * 0.3, by - R * 0.52);
        g.quadraticCurveTo(bx + s * R * 0.12, by - R * 0.12, bx + R * 0.16, by + R * 0.04);
        g.closePath();
        g.lineJoin = 'round';
        fs(g, P.cream, lw);
      }
    } else if (sp === 'chick') {
      for (let i = -1; i <= 1; i++) {
        ell(g, hx + i * R * 0.18 + (side ? -R * 0.15 : 0), hy - R * 1.02, R * 0.09, R * 0.26, i * 0.5);
        fs(g, P.dark, lw * 0.8);
      }
    }
  }
  // Başın önündeki parçalar (köpek kulakları, robot anten topu)
  function earsFront(g, sp, view, hx, hy, R, P, lw, t) {
    if (sp === 'dog') {
      const xs = view === 's' ? [[-0.55, 0.5]] : [[-0.93, 0.32], [0.93, -0.32]];
      for (const [d, rot] of xs) {
        ell(g, hx + R * d, hy - R * 0.1, R * 0.27, R * 0.52, rot);
        fs(g, P.dark, lw);
      }
    } else if (sp === 'robot') {
      circ(g, hx, hy - R * 1.42, R * 0.15);
      const on = Math.sin(t * 5) > 0;
      fs(g, on ? '#ffd23f' : '#c99a12', lw * 0.8);
    }
  }

  // ---------- kuyruklar ----------
  function tail(g, sp, view, x, y, u, P, lw, t, wag) {
    const sw = Math.sin(t * 7) * (wag ? 0.35 : 0.08);
    g.save();
    g.translate(x, y);
    if (view === 's') g.rotate(sw);
    if (sp === 'cat' || sp === 'mouse') {
      g.beginPath();
      g.moveTo(0, 0);
      if (view === 's') g.bezierCurveTo(-14 * u, 2 * u, -20 * u, -10 * u, -16 * u, -22 * u);
      else g.bezierCurveTo(8 * u, 4 * u, 14 * u, -6 * u, 9 * u, -18 * u);
      g.lineCap = 'round';
      g.lineWidth = (sp === 'mouse' ? 3.2 : 6.5) * u + lw;
      g.strokeStyle = INK;
      g.stroke();
      g.lineWidth = (sp === 'mouse' ? 3.2 : 6.5) * u;
      g.strokeStyle = sp === 'mouse' ? P.inner : P.body;
      g.stroke();
      g.strokeStyle = INK;
    } else if (sp === 'fox') {
      const dx = view === 's' ? -1 : 0.4;
      ell(g, dx * 12 * u, -9 * u, 9 * u, 14 * u, dx * 0.9);
      fs(g, P.body, lw);
      ell(g, dx * 17 * u, -17 * u, 4.5 * u, 6 * u, dx * 0.9);
      fs(g, P.cream, 0);
    } else if (sp === 'bunny' || sp === 'bear' || sp === 'panda') {
      circ(g, view === 's' ? -3 * u : 0, -2 * u, (sp === 'bunny' ? 6 : 4.5) * u);
      fs(g, sp === 'bunny' ? P.cream : sp === 'panda' ? P.deep : P.dark, lw);
    } else if (sp === 'dog') {
      g.rotate(view === 's' ? 0 : sw * 2);
      ell(g, view === 's' ? -7 * u : 0, -8 * u, 3.5 * u, 8 * u, view === 's' ? -0.8 : 0);
      fs(g, P.dark, lw);
    } else if (sp === 'dragon') {
      g.beginPath();
      const k = view === 's' ? -1 : 0.6;
      g.moveTo(-3 * u, -4 * u);
      g.quadraticCurveTo(k * 16 * u, 2 * u, k * 22 * u, -10 * u);
      g.lineTo(k * 18 * u, -1 * u);
      g.quadraticCurveTo(k * 8 * u, 6 * u, 3 * u, 3 * u);
      g.closePath();
      g.lineJoin = 'round';
      fs(g, P.body, lw);
      poly(g, [k * 22 * u, -10 * u, k * 27 * u, -16 * u, k * 24 * u, -6 * u]);
      fs(g, P.cream, lw * 0.8);
    } else if (sp === 'chick' || sp === 'penguin') {
      poly(g, [-4 * u, -2 * u, view === 's' ? -12 * u : 0, view === 's' ? -6 * u : 6 * u, 4 * u, -1 * u]);
      fs(g, P.dark, lw * 0.8);
    }
    g.restore();
  }

  // ---------- yüz ----------
  function eyes(g, o, sp, view, hx, hy, R, P, lw, t) {
    const u = R / 27;
    const blink = !o.noBlink && ((t + (o.seed || 0)) % 3.9) < 0.11;
    const expr = o.expr || 'idle';
    const xs = view === 's' ? [0.48] : [-0.37, 0.37];
    let ey = hy - R * 0.02;
    if (sp === 'frog') ey = hy - R * 0.76;
    if (sp === 'robot') {
      // ekran yüz
      const w = view === 's' ? R * 0.9 : R * 1.36, x0 = view === 's' ? hx + R * 0.02 : hx - w / 2;
      rrect(g, x0, hy - R * 0.42, w, R * 0.78, R * 0.22);
      fs(g, '#20263a', lw * 0.6);
      g.fillStyle = expr === 'hurt' ? '#ff6b6b' : '#7af0ff';
      for (const d of xs) {
        const ex = hx + R * d * (view === 's' ? 1.05 : 1.05);
        const h = blink ? R * 0.05 : expr === 'happy' ? R * 0.1 : R * 0.26;
        rrect(g, ex - R * 0.11, hy - R * 0.08 - h / 2, R * 0.22, h, R * 0.06);
        g.fill();
      }
      g.fillRect(view === 's' ? hx + R * 0.45 : hx - R * 0.2, hy + R * 0.2, R * (view === 's' ? 0.25 : 0.4), R * 0.06);
      return;
    }
    if (sp === 'panda' && view !== 'b') {
      for (const d of xs) {
        ell(g, hx + R * d, ey + R * 0.05, R * 0.2, R * 0.27, d * 1.2 * (view === 's' ? 0 : 1) * -0.5);
        fs(g, P.deep, 0);
      }
    }
    const er = sp === 'frog' ? R * 0.2 : R * 0.135;
    for (const d of xs) {
      const ex = hx + R * d * (sp === 'frog' ? (view === 's' ? 0.5 : 1.35) : 1), eyy = ey;
      if (sp === 'frog') {
        circ(g, ex, eyy, R * 0.24);
        fs(g, '#ffffff', lw * 0.6);
      }
      if (expr === 'happy' || expr === 'win') {
        g.beginPath();
        g.arc(ex, eyy + er * 0.5, er * 1.05, Math.PI * 1.15, Math.PI * 1.85);
        g.lineCap = 'round';
        g.lineWidth = Math.max(1.2, u * 2.6);
        g.stroke();
      } else if (expr === 'hurt' || expr === 'dizzy') {
        const k = er * 0.9;
        g.beginPath();
        g.moveTo(ex - k, eyy - k);
        g.lineTo(ex + k, eyy + k);
        g.moveTo(ex + k, eyy - k);
        g.lineTo(ex - k, eyy + k);
        g.lineCap = 'round';
        g.lineWidth = Math.max(1.2, u * 2.4);
        g.stroke();
      } else {
        const sq = blink ? 0.12 : expr === 'focus' ? 0.6 : 1;
        ell(g, ex, eyy, er * 0.82, er * 1.12 * sq, 0);
        g.fillStyle = INK;
        g.fill();
        if (!blink) {
          circ(g, ex + er * 0.28, eyy - er * 0.42 * sq, er * 0.32);
          g.fillStyle = '#ffffff';
          g.fill();
        }
      }
      if (expr === 'sad' || expr === 'worry' || expr === 'focus' || expr === 'angry') {
        // dir kaşın buruna bakan ucunu gösterir: kızgında o uç aşağıda, üzgün ve endişelide yukarıda
        const dir = view === 's' ? 1 : -Math.sign(d);
        const tilt = expr === 'sad' || expr === 'worry' ? -1 : 1;
        g.beginPath();
        g.moveTo(ex - dir * er * 1.1, eyy - er * 1.6 - tilt * er * 0.35);
        g.lineTo(ex + dir * er * 1.0, eyy - er * 1.6 + tilt * er * 0.35);
        g.lineCap = 'round';
        g.lineWidth = Math.max(1.2, u * 2.2);
        g.stroke();
      }
    }
  }

  function mouth(g, o, sp, view, hx, hy, R, P, lw) {
    const u = R / 27;
    const expr = o.expr || 'idle';
    const side = view === 's';
    const mx = side ? hx + R * 0.72 : hx, my = hy + R * 0.33;
    // burun ve ağız çevresi
    if (sp === 'fox' || sp === 'bear' || sp === 'panda' || sp === 'dog') {
      if (side) ell(g, hx + R * 0.66, hy + R * 0.24, R * 0.36, R * 0.26, 0);
      else ell(g, hx, hy + R * 0.3, R * (sp === 'fox' ? 0.52 : 0.4), R * 0.28, 0);
      fs(g, P.cream, 0);
      ell(g, side ? hx + R * 0.94 : hx, hy + R * 0.16, R * (sp === 'dog' ? 0.14 : 0.1), R * 0.08, 0);
      fs(g, INK, 0);
    } else if (sp === 'penguin' || sp === 'chick') {
      const bx = side ? hx + R * 0.86 : hx, by = hy + R * 0.22;
      poly(g, side ? [bx, by - R * 0.12, bx + R * 0.32, by + R * 0.02, bx, by + R * 0.14] : [bx - R * 0.16, by - R * 0.04, bx + R * 0.16, by - R * 0.04, bx, by + R * 0.2]);
      g.lineJoin = 'round';
      fs(g, '#ffa53a', lw * 0.7);
      if (expr === 'happy' || expr === 'win') {
        poly(g, side ? [bx, by + R * 0.06, bx + R * 0.26, by + R * 0.1, bx, by + R * 0.2] : [bx - R * 0.12, by + R * 0.08, bx + R * 0.12, by + R * 0.08, bx, by + R * 0.26]);
        fs(g, '#e0702a', lw * 0.6);
      }
      return;
    } else if (sp === 'cat' || sp === 'mouse' || sp === 'bunny') {
      poly(g, side ? [hx + R * 0.86, hy + R * 0.12, hx + R * 0.98, hy + R * 0.18, hx + R * 0.88, hy + R * 0.24] : [hx - R * 0.08, hy + R * 0.14, hx + R * 0.08, hy + R * 0.14, hx, hy + R * 0.22]);
      g.lineJoin = 'round';
      fs(g, '#ff8fa3', lw * 0.5);
      if (sp !== 'bunny' && !side) {
        g.beginPath();
        for (const d of [-1, 1]) {
          g.moveTo(hx + d * R * 0.42, hy + R * 0.2);
          g.lineTo(hx + d * R * 0.82, hy + R * 0.12);
          g.moveTo(hx + d * R * 0.42, hy + R * 0.28);
          g.lineTo(hx + d * R * 0.8, hy + R * 0.32);
        }
        g.lineWidth = Math.max(0.8, u * 1.2);
        g.globalAlpha *= 0.55;
        g.stroke();
        g.globalAlpha /= 0.55;
      }
    } else if (sp === 'dragon') {
      if (!side) {
        circ(g, hx - R * 0.1, hy + R * 0.2, R * 0.04);
        circ(g, hx + R * 0.1, hy + R * 0.2, R * 0.04);
        g.fillStyle = INK;
        g.fill();
      }
    }
    // ağız
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(1, u * 2);
    const w = R * (sp === 'frog' ? 0.42 : 0.16);
    const yy = sp === 'bunny' ? my + R * 0.02 : my;
    if (expr === 'happy' || expr === 'win') {
      g.beginPath();
      if (side) {
        g.moveTo(mx - R * 0.16, yy - R * 0.02);
        g.quadraticCurveTo(mx, yy + R * 0.22, mx + R * 0.1, yy - R * 0.04);
      } else {
        g.moveTo(mx - w * 1.3, yy - R * 0.03);
        g.quadraticCurveTo(mx, yy + R * 0.34, mx + w * 1.3, yy - R * 0.03);
      }
      g.closePath();
      fs(g, '#8f2a3a', g.lineWidth);
      if (!side) {
        ell(g, mx, yy + R * 0.12, w * 0.6, R * 0.05, 0);
        fs(g, '#ff7d8f', 0);
      }
    } else if (expr === 'sad' || expr === 'hurt') {
      g.beginPath();
      g.arc(mx, yy + R * 0.12, side ? R * 0.1 : w, Math.PI * 1.2, Math.PI * 1.8);
      g.stroke();
    } else if (expr === 'surprise' || expr === 'dizzy') {
      ell(g, mx, yy + R * 0.04, R * 0.07, R * 0.1, 0);
      fs(g, '#8f2a3a', g.lineWidth * 0.8);
    } else if (sp === 'cat' || sp === 'mouse') {
      if (side) {
        g.beginPath();
        g.arc(mx + R * 0.06, yy - R * 0.02, R * 0.08, 0.2, Math.PI - 0.2);
        g.stroke();
      } else {
        g.beginPath();
        g.arc(mx - R * 0.08, yy - R * 0.02, R * 0.08, 0.1, Math.PI - 0.1);
        g.arc(mx + R * 0.08, yy - R * 0.02, R * 0.08, 0.1, Math.PI - 0.1);
        g.stroke();
      }
    } else {
      g.beginPath();
      if (side) g.arc(mx, yy - R * 0.04, R * 0.1, 0.3, Math.PI * 0.75);
      else g.arc(mx, yy - R * 0.08, w, 0.25 * Math.PI, 0.75 * Math.PI);
      g.stroke();
      if (sp === 'bunny' && !side) {
        g.fillStyle = '#ffffff';
        rrect(g, mx - R * 0.07, yy + R * 0.04, R * 0.14, R * 0.12, R * 0.03);
        g.fill();
        g.lineWidth = Math.max(0.8, u * 1.1);
        g.stroke();
      }
    }
  }

  // ---------- şapka / aksesuar ----------
  function hat(g, id, view, hx, hy, R, lw, P, col) {
    if (!id || id === 'none') return;
    const side = view === 's', back = view === 'b';
    const sx = side ? R * 0.08 : 0;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (id === 'beanie') {
      g.beginPath();
      g.arc(hx - sx, hy - R * 0.16, R * 1.0, Math.PI * 1.08, Math.PI * 1.92);
      g.closePath();
      fs(g, '#f1e7d2', lw);
      rrect(g, hx - sx - R * 0.98, hy - R * 0.5, R * 1.96, R * 0.34, R * 0.14);
      fs(g, '#e05a47', lw);
      circ(g, hx - sx, hy - R * 1.18, R * 0.2);
      fs(g, '#e05a47', lw);
    } else if (id === 'cap') {
      g.beginPath();
      g.arc(hx - sx, hy - R * 0.22, R * 0.98, Math.PI * 1.06, Math.PI * 1.94);
      g.closePath();
      fs(g, col || '#2f3a66', lw);
      if (!back) {
        if (side) ell(g, hx + R * 0.82, hy - R * 0.32, R * 0.46, R * 0.12, 0.1);
        else ell(g, hx, hy - R * 0.32, R * 0.86, R * 0.2, 0);
        fs(g, col ? shade(col, -0.18) : '#253058', lw);
      }
      circ(g, hx - sx, hy - R * 1.18, R * 0.09);
      fs(g, '#ffc83d', lw * 0.6);
    } else if (id === 'crown') {
      const b = hy - R * 0.78, x0 = hx - sx;
      poly(g, [x0 - R * 0.55, b, x0 - R * 0.62, b - R * 0.52, x0 - R * 0.3, b - R * 0.26, x0, b - R * 0.62, x0 + R * 0.3, b - R * 0.26, x0 + R * 0.62, b - R * 0.52, x0 + R * 0.55, b]);
      fs(g, '#ffc83d', lw);
      circ(g, x0, b - R * 0.16, R * 0.09);
      fs(g, '#e8505b', 0);
    } else if (id === 'bow') {
      const bx = hx + (side ? -R * 0.1 : R * 0.55), by = hy - R * 0.85;
      ell(g, bx - R * 0.24, by, R * 0.26, R * 0.17, -0.35);
      fs(g, '#ff6fa8', lw);
      ell(g, bx + R * 0.24, by, R * 0.26, R * 0.17, 0.35);
      fs(g, '#ff6fa8', lw);
      circ(g, bx, by, R * 0.11);
      fs(g, '#e44d8c', lw * 0.8);
    } else if (id === 'phones') {
      g.beginPath();
      g.arc(hx - sx, hy - R * 0.05, R * 1.05, Math.PI * 1.08, Math.PI * 1.92);
      g.lineWidth = R * 0.16 + lw;
      g.stroke();
      g.lineWidth = R * 0.16;
      g.strokeStyle = '#2f3a66';
      g.stroke();
      g.strokeStyle = INK;
      const cups = side ? [0] : back ? [-1, 1] : [-1, 1];
      for (const d of cups) {
        const cx = side ? hx - R * 0.15 : hx + d * R * 0.98;
        rrect(g, cx - R * 0.17, hy - R * 0.3, R * 0.34, R * 0.52, R * 0.14);
        fs(g, '#ffc83d', lw);
      }
    } else if (id === 'glasses') {
      if (back) return;
      const ey = hy - R * 0.02;
      const xs = side ? [0.48] : [-0.37, 0.37];
      g.lineWidth = Math.max(1.2, R * 0.075);
      for (const d of xs) {
        circ(g, hx + R * d, ey, R * 0.23);
        g.fillStyle = 'rgba(190,230,255,0.25)';
        g.fill();
        g.stroke();
      }
      if (!side) {
        g.beginPath();
        g.moveTo(hx - R * 0.14, ey);
        g.lineTo(hx + R * 0.14, ey);
        g.stroke();
      }
    } else if (id === 'tophat') {
      const x0 = hx - sx;
      ell(g, x0, hy - R * 0.8, R * 0.78, R * 0.18, 0);
      fs(g, '#23263a', lw);
      rrect(g, x0 - R * 0.48, hy - R * 1.62, R * 0.96, R * 0.86, R * 0.08);
      fs(g, '#23263a', lw);
      g.fillStyle = P.dark;
      g.fillRect(x0 - R * 0.47, hy - R * 1.0, R * 0.94, R * 0.18);
    } else if (id === 'flower') {
      const fx = hx + (side ? -R * 0.2 : R * 0.6), fy = hy - R * 0.8;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        circ(g, fx + Math.cos(a) * R * 0.17, fy + Math.sin(a) * R * 0.17, R * 0.14);
        fs(g, '#ffffff', lw * 0.7);
      }
      circ(g, fx, fy, R * 0.12);
      fs(g, '#ffc83d', lw * 0.7);
    } else if (id === 'sprout') {
      const x0 = hx - sx, y0 = hy - R * 0.98;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0, y0 - R * 0.28);
      g.lineWidth = lw * 1.1;
      g.stroke();
      ell(g, x0 - R * 0.2, y0 - R * 0.36, R * 0.22, R * 0.11, -0.5);
      fs(g, '#5ccf6a', lw * 0.8);
      ell(g, x0 + R * 0.2, y0 - R * 0.36, R * 0.22, R * 0.11, 0.5);
      fs(g, '#5ccf6a', lw * 0.8);
    } else if (id === 'pirate') {
      g.beginPath();
      g.arc(hx - sx, hy - R * 0.08, R * 1.0, Math.PI * 1.1, Math.PI * 1.9);
      g.closePath();
      fs(g, '#d8463c', lw);
      g.fillStyle = '#ffffff';
      for (const d of [-0.4, 0, 0.4]) {
        circ(g, hx - sx + R * d, hy - R * 0.62 - Math.abs(d) * R * 0.2 * -1, R * 0.06);
        g.fill();
      }
      if (!back) {
        const tx = side ? hx - R * 0.95 : hx + R * 0.95;
        poly(g, [tx, hy - R * 0.5, tx + (side ? -R * 0.3 : R * 0.28), hy - R * 0.3, tx + (side ? -R * 0.1 : R * 0.12), hy - R * 0.1]);
        fs(g, '#d8463c', lw * 0.8);
      }
    } else if (id === 'viking') {
      const x0 = hx - sx;
      for (const d of side ? [-1] : [-1, 1]) {
        g.beginPath();
        g.moveTo(x0 + d * R * 0.7, hy - R * 0.5);
        g.quadraticCurveTo(x0 + d * R * 1.25, hy - R * 0.7, x0 + d * R * 1.15, hy - R * 1.3);
        g.quadraticCurveTo(x0 + d * R * 1.0, hy - R * 0.85, x0 + d * R * 0.6, hy - R * 0.78);
        g.closePath();
        fs(g, '#fff4e2', lw);
      }
      g.beginPath();
      g.arc(x0, hy - R * 0.2, R * 0.98, Math.PI * 1.08, Math.PI * 1.92);
      g.closePath();
      fs(g, '#9aa3b8', lw);
      rrect(g, x0 - R * 0.95, hy - R * 0.5, R * 1.9, R * 0.22, R * 0.08);
      fs(g, '#7d869c', lw * 0.8);
    } else if (id === 'chefShort') {
      // kısa aşçı şapkası: alçak, yanları düz
      const x0 = hx - sx;
      rrect(g, x0 - R * 0.7, hy - R * 1.08, R * 1.4, R * 0.46, R * 0.14);
      fs(g, '#ffffff', lw);
      ell(g, x0, hy - R * 1.1, R * 0.68, R * 0.2, 0);
      fs(g, '#f1ede4', lw * 0.8);
      if (col) { rrect(g, x0 - R * 0.7, hy - R * 0.76, R * 1.4, R * 0.12, R * 0.04); fs(g, col, lw * 0.6); }
    } else if (id === 'bandana') {
      // başı saran renkli bandana, arkada düğüm
      const c = col || '#c8312b';
      g.beginPath();
      g.arc(hx - sx, hy - R * 0.12, R * 1.02, Math.PI * 1.04, Math.PI * 1.96);
      g.closePath();
      fs(g, c, lw);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 5; i++) { circ(g, hx - sx - R * 0.6 + i * R * 0.3, hy - R * 0.62 - (i % 2) * R * 0.18, R * 0.06); g.fill(); }
      if (back || side) {
        const kx = side ? hx - R * 0.95 : hx;
        poly(g, [kx, hy - R * 0.5, kx - R * 0.42, hy - R * 0.2, kx - R * 0.3, hy - R * 0.62]);
        fs(g, c, lw * 0.8);
        poly(g, [kx, hy - R * 0.5, kx + (side ? -0.1 : 0.42) * R, hy - R * 0.12, kx + (side ? -0.5 : 0.36) * R, hy - R * 0.06]);
        fs(g, c, lw * 0.8);
      }
    } else if (id === 'kasket') {
      const c = col || '#5b4a3a';
      ell(g, hx - sx, hy - R * 0.62, R * 1.02, R * 0.5, 0);
      fs(g, c, lw);
      if (!back) {
        if (side) ell(g, hx + R * 0.86, hy - R * 0.36, R * 0.42, R * 0.12, 0.2);
        else ell(g, hx, hy - R * 0.3, R * 0.8, R * 0.18, 0);
        fs(g, c, lw);
      }
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.lineWidth = lw * 0.5;
      g.beginPath(); g.moveTo(hx - sx - R * 0.6, hy - R * 0.8); g.lineTo(hx - sx + R * 0.6, hy - R * 0.8); g.stroke();
      g.strokeStyle = INK;
    } else if (id === 'beret') {
      const c = col || '#1b1e2e';
      ell(g, hx - sx - R * 0.12, hy - R * 0.82, R * 1.0, R * 0.42, -0.12);
      fs(g, c, lw);
      circ(g, hx - sx - R * 0.1, hy - R * 1.24, R * 0.1);
      fs(g, c, lw * 0.6);
    } else if (id === 'helmet') {
      // kurye kaskı: renkli kabuk, vizör
      const c = col || '#fa0050';
      g.beginPath();
      g.arc(hx - sx, hy - R * 0.05, R * 1.12, Math.PI * 0.98, Math.PI * 2.02);
      g.closePath();
      fs(g, c, lw);
      g.fillStyle = 'rgba(255,255,255,0.3)';
      ell(g, hx - sx - R * 0.4, hy - R * 0.72, R * 0.32, R * 0.14, -0.5);
      g.fill();
      if (!back) {
        if (side) rrect(g, hx + R * 0.1, hy - R * 0.42, R * 1.02, R * 0.42, R * 0.12);
        else rrect(g, hx - R * 0.86, hy - R * 0.42, R * 1.72, R * 0.4, R * 0.14);
        g.fillStyle = 'rgba(40,50,70,0.55)';
        g.fill();
        g.lineWidth = lw * 0.8;
        g.stroke();
      }
    } else if (id === 'chef') {
      const x0 = hx - sx;
      rrect(g, x0 - R * 0.62, hy - R * 1.12, R * 1.24, R * 0.5, R * 0.1);
      fs(g, '#ffffff', lw);
      for (const d of [-0.42, 0, 0.42]) {
        circ(g, x0 + R * d, hy - R * 1.28, R * 0.34);
        fs(g, '#ffffff', lw);
      }
      rrect(g, x0 - R * 0.62, hy - R * 1.12, R * 1.24, R * 0.4, R * 0.1);
      g.fillStyle = '#ffffff';
      g.fill();
      g.beginPath();
      g.moveTo(x0 - R * 0.62, hy - R * 0.72);
      g.lineTo(x0 + R * 0.62, hy - R * 0.72);
      g.lineWidth = lw;
      g.stroke();
    } else if (id === 'diver') {
      // dalış maskesi
      if (back) {
        g.beginPath();
        g.moveTo(hx - R * 0.95, hy - R * 0.1);
        g.lineTo(hx + R * 0.95, hy - R * 0.1);
        g.lineWidth = R * 0.14;
        g.strokeStyle = '#2f3a66';
        g.stroke();
        g.strokeStyle = INK;
        return;
      }
      const w = side ? R * 0.7 : R * 1.3, x0 = side ? hx + R * 0.15 : hx - w / 2;
      rrect(g, x0, hy - R * 0.32, w, R * 0.6, R * 0.22);
      g.fillStyle = 'rgba(160,225,255,0.45)';
      g.fill();
      g.lineWidth = R * 0.12;
      g.strokeStyle = '#ffc83d';
      g.stroke();
      g.strokeStyle = INK;
    }
  }

  // ---------- kıyafetler (gövde üstü) ----------
  // önlük deseni: önlük şeklinin içine kırpılarak çizilir
  const shade = (c, k) => U.shade(c, k);
  function pattern(g, kind, x, y, w, h, u) {
    if (!kind || kind === 'plain') return;
    g.save();
    g.clip();
    g.fillStyle = 'rgba(27,30,46,0.22)';
    if (kind === 'stripe') for (let i = 0; i < w; i += 7 * u) g.fillRect(x + i, y, 2.6 * u, h);
    else if (kind === 'check') {
      for (let i = 0; i < w; i += 8 * u) g.fillRect(x + i, y, 3 * u, h);
      for (let j = 0; j < h; j += 8 * u) g.fillRect(x, y + j, w, 3 * u);
    } else if (kind === 'dots') for (let j = 0; j < h; j += 7 * u) for (let i = (j / (7 * u)) % 2 ? 3.5 * u : 0; i < w; i += 7 * u) { circ(g, x + i + 2 * u, y + j + 2 * u, 1.5 * u); g.fill(); }
    g.restore();
  }
  function outfit(g, id, view, u, by, P, lw, fc) {
    const side = view === 's', back = view === 'b';
    fc = fc || {};
    if (id === 'courier') {
      // kurye ceketi ve sırtta termal çanta
      const jc = fc.jacket || '#fa0050';
      g.save();
      ell(g, 0, -25 * u + by, side ? 20 * u : 22.5 * u, 21 * u, 0);
      g.clip();
      g.fillStyle = jc;
      g.fillRect(-24 * u, -48 * u + by, 48 * u, 32 * u);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(-24 * u, -24 * u + by, 48 * u, 3 * u);
      g.restore();
      if (back || side) {
        const bx = side ? -26 * u : -15 * u;
        rrect(g, bx, -58 * u + by, side ? 18 * u : 30 * u, 30 * u, 4 * u);
        fs(g, jc, lw);
        rrect(g, bx + 3 * u, -52 * u + by, (side ? 12 : 24) * u, 7 * u, 2 * u);
        fs(g, fc.ink || '#ffffff', lw * 0.5);
      }
      return;
    }
    if (id === 'chef') {
      // beyaz önlük
      if (back) {
        g.beginPath();
        g.moveTo(-14 * u, -33 * u + by);
        g.lineTo(0, -24 * u + by);
        g.lineTo(14 * u, -33 * u + by);
        g.lineWidth = 2.4 * u;
        g.strokeStyle = '#f4f1ea';
        g.stroke();
        g.strokeStyle = INK;
        return;
      }
      const w = side ? 15 * u : 26 * u, x0 = side ? 2 * u : -13 * u;
      const ac = fc.apron || '#fbf8f1';
      rrect(g, x0, -36 * u + by, w, 31 * u, 6 * u);
      fs(g, ac, lw * 0.8);
      rrect(g, x0, -36 * u + by, w, 31 * u, 6 * u);
      pattern(g, fc.pattern, x0, -36 * u + by, w, 31 * u, u);
      if (!side) {
        rrect(g, -6 * u, -22 * u + by, 12 * u, 8 * u, 2 * u);
        fs(g, shade(ac, -0.08), lw * 0.5);
      }
    } else if (id === 'waiter') {
      // beyaz gömlek, koyu yelek, kırmızı papyon
      const vc = fc.vest || '#262a3d';
      if (back) {
        ell(g, 0, -25 * u + by, 20 * u, 19 * u, 0);
        fs(g, vc, 0);
        return;
      }
      if (side) {
        ell(g, 4 * u, -25 * u + by, 15 * u, 19 * u, 0);
        fs(g, vc, 0);
        ell(g, 11 * u, -27 * u + by, 6 * u, 13 * u, 0);
        fs(g, '#fbf8f1', 0);
      } else {
        ell(g, 0, -25 * u + by, 20.5 * u, 19.5 * u, 0);
        fs(g, vc, 0);
        poly(g, [-7 * u, -43 * u + by, 7 * u, -43 * u + by, 4 * u, -8 * u + by, -4 * u, -8 * u + by]);
        fs(g, '#fbf8f1', 0);
        for (let i = 0; i < 2; i++) {
          circ(g, 0, (-26 + i * 9) * u + by, 1.5 * u);
          g.fillStyle = INK;
          g.fill();
        }
      }
      const bx = side ? 12 * u : 0, byy = -43 * u + by, tc = fc.tie || '#e0443a';
      poly(g, [bx, byy, bx - 7 * u, byy - 4 * u, bx - 7 * u, byy + 4 * u]);
      fs(g, tc, lw * 0.6);
      poly(g, [bx, byy, bx + 7 * u, byy - 4 * u, bx + 7 * u, byy + 4 * u]);
      fs(g, tc, lw * 0.6);
      circ(g, bx, byy, 2.2 * u);
      fs(g, shade(tc, -0.2), 0);
    } else if (id === 'sumo') {
      // mavaşi kuşağı
      const w = side ? 20 * u : 22.5 * u;
      g.save();
      ell(g, 0, -25 * u + by, w, 21 * u, 0);
      g.clip();
      g.fillStyle = '#2c3350';
      g.fillRect(-w, -17 * u + by, w * 2, 8 * u);
      g.restore();
      if (!back) {
        const fx = side ? 10 * u : 0;
        rrect(g, fx - 5 * u, -12 * u + by, 10 * u, 10 * u, 2 * u);
        fs(g, '#2c3350', lw * 0.6);
      }
    } else if (id === 'diver') {
      // sırt tüpü ve askılar
      if (back || side) {
        const tx = side ? -16 * u : 0;
        rrect(g, tx - 8 * u, -44 * u + by, 16 * u, 30 * u, 7 * u);
        fs(g, '#ffc83d', lw * 0.8);
        rrect(g, tx - 4 * u, -48 * u + by, 8 * u, 6 * u, 2 * u);
        fs(g, '#8a93a8', lw * 0.6);
      }
      if (!back) {
        g.beginPath();
        if (side) {
          g.moveTo(-8 * u, -42 * u + by);
          g.lineTo(6 * u, -18 * u + by);
        } else {
          g.moveTo(-12 * u, -42 * u + by);
          g.lineTo(-9 * u, -14 * u + by);
          g.moveTo(12 * u, -42 * u + by);
          g.lineTo(9 * u, -14 * u + by);
        }
        g.lineWidth = 3.4 * u;
        g.strokeStyle = '#2c3350';
        g.stroke();
        g.strokeStyle = INK;
      }
    }
  }
  function koStars(g, hx, hy, R, t) {
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + (i * TAU) / 3;
      const x = hx + Math.cos(a) * R * 1.0, y = hy - R * 1.25 + Math.sin(a) * R * 0.3;
      g.save();
      g.translate(x, y);
      g.rotate(t * 3);
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 ? R * 0.11 : R * 0.26;
        const aa = -Math.PI / 2 + (k * Math.PI) / 5;
        g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
      }
      g.closePath();
      g.fillStyle = '#ffd23f';
      g.fill();
      g.lineWidth = Math.max(1, R * 0.06);
      g.stroke();
      g.restore();
    }
  }

  // ---------- ana çizim ----------
  // o: dir ('down'|'up'|'left'|'right'), t, walk (faz), moving (0..1), run (0..1), turn (0..1 dönüş anı),
  //    ko (0..1 yere yığılma), koDir, carry, expr, squash, alpha, noShadow, wings, flap,
  //    hold (fn(g,u) elde taşınan nesne), hat (aksesuarı geçersiz kılar), outfit ('chef'|'waiter'|'sumo'|'diver'),
  //    air (havada: bacaklar açık, kollar savrulur), punch (0..1 yandan yumruk)
  C.draw = function (g, x, y, s, look, o) {
    o = o || {};
    const sp = look.sp || 'cat';
    const P = pal(look.color || '#ff5b4a', sp);
    const u = s / 100;
    const t = o.t != null ? o.t : performance.now() / 1000;
    const oi = OCT_IX[o.dir] != null ? OCT_IX[o.dir] : 2;
    const view = VIEW8[oi][0], flip = VIEW8[oi][2];
    // 3/4 görünüm: yüz ve aksesuarlar baktığı yana kayar
    const yaw = VIEW8[oi][1] ? 0.55 : 0;
    const mv = U.clamp(o.moving || 0, 0, 1);
    const run = U.clamp(o.run || 0, 0, 1);
    const wk = o.walk || 0;
    const ko = U.clamp(o.ko || 0, 0, 1);
    const bounce = ko > 0 ? 0 : mv > 0.05 ? Math.abs(Math.sin(wk)) * (3.2 + run * 2.6) * u * mv : Math.sin(t * 2.4 + (o.seed || 0)) * 0.9 * u;
    const lw = Math.max(1, 3.2 * u);
    const fit = o.outfit;
    const hatId = o.hat || (fit === 'chef' ? 'chef' : fit === 'diver' ? 'diver' : fit === 'courier' ? 'helmet' : look.hat);
    if (ko > 0.25 && !o.expr) o = Object.assign({}, o, { expr: 'dizzy' });

    g.save();
    g.translate(x, y);
    if (o.alpha != null) g.globalAlpha *= o.alpha;
    if (!o.noShadow) {
      ell(g, 0, 0, 25 * u, 7.5 * u, 0);
      g.fillStyle = 'rgba(10,12,24,0.28)';
      g.fill();
    }
    if (ko > 0) {
      // yana devrilme: ayak noktası etrafında döner, hafif sekme
      const k = ko < 0.7 ? U.ease.inCubic(ko / 0.7) : 1 - Math.sin(((ko - 0.7) / 0.3) * Math.PI) * 0.08;
      g.rotate((o.koDir || 1) * k * Math.PI * 0.5);
    }
    if (o.squash && o.squash !== 1) g.scale(2 - o.squash, o.squash);
    if (o.lean) g.rotate(o.lean);
    if (run > 0 && view === 's') g.rotate((flip ? -1 : 1) * run * 0.16 * mv);
    else if (run > 0 && yaw) g.rotate((flip ? -1 : 1) * (view === 'b' ? -1 : 1) * run * 0.07 * mv);
    // turn yalnızca açıkça istenirse (kıyafet değiştirme dönüşü gibi)
    if (o.turn > 0) g.scale(1 - 0.6 * Math.sin(Math.PI * U.clamp(o.turn, 0, 1)), 1);
    if (flip) g.scale(-1, 1);
    g.strokeStyle = INK;
    g.lineJoin = 'round';
    g.lineCap = 'round';

    const by = -bounce;
    const hx = view === 's' ? 3 * u : yaw * 1.5 * u, hy = -59 * u + by, R = 27 * u;
    const fxH = hx + yaw * R * 0.37; // yüz merkezi
    const acc = hx + yaw * R * (view === 'b' ? 0.2 : 0.16); // kulak ve şapka merkezi
    const lift = (ph) => -Math.max(0, Math.sin(ph)) * 4.5 * u * mv;

    // kanatlar (arkada)
    if (o.wings) {
      const fl = o.flap != null ? o.flap : Math.sin(t * 18);
      for (const d of view === 's' ? [-1] : [-1, 1]) {
        g.save();
        g.translate((view === 's' ? -14 : d * 18) * u, -32 * u + by);
        g.rotate((view === 's' ? -0.6 : d * 0.5) + fl * 0.7 * (view === 's' ? 1 : d));
        ell(g, (view === 's' ? -10 : d * 10) * u, -6 * u, 15 * u, 8 * u, view === 's' ? 0.4 : d * -0.4);
        fs(g, '#fff4e2', lw);
        g.restore();
      }
    }
    // kuyruk (yandan ve önden arkada)
    if (view === 's') tail(g, sp, 's', -17 * u, -18 * u + by, u, P, lw, t, mv > 0.1);
    else if (view === 'f') tail(g, sp, 'f', (yaw ? -20 : 15) * u, -14 * u + by, u, P, lw, t, mv > 0.1);

    // ayaklar
    if (view === 's' && o.air) {
      ell(g, -6 * u, -2 * u, 10 * u, 6 * u, 0.35);
      fs(g, P.dark, lw);
      ell(g, 11 * u, -7 * u, 10 * u, 6 * u, -0.3);
      fs(g, P.dark, lw);
    } else if (view === 's') {
      const a = Math.sin(wk) * 8 * u * mv;
      ell(g, -a + 2 * u, -3 * u + lift(wk + Math.PI), 10 * u, 6 * u, 0);
      fs(g, P.dark, lw);
      ell(g, a + 4 * u, -3 * u + lift(wk), 10 * u, 6 * u, 0);
      fs(g, P.dark, lw);
    } else {
      const fo = yaw * 3 * u;
      ell(g, -11 * u + fo, -3 * u + lift(wk), 9 * u, 6.5 * u, yaw * 0.25);
      fs(g, P.dark, lw);
      ell(g, 11 * u + fo, -3 * u + lift(wk + Math.PI), 9 * u, 6.5 * u, yaw * 0.25);
      fs(g, P.dark, lw);
    }
    // arka kol (yandan)
    const swing = o.air && view === 's' ? -1.1 : Math.sin(wk) * (0.7 + run * 0.55) * mv;
    if (view === 's' && !o.carry) {
      ell(g, -6 * u, -27 * u + by, 6 * u, 9.5 * u, -swing);
      fs(g, P.dark, lw);
    }
    // gövde
    ell(g, 0, -25 * u + by, view === 's' ? 20 * u : (22.5 - yaw * 1.6) * u, 21 * u, 0);
    fs(g, P.body, lw);
    if (view !== 'b') {
      const bo = yaw * 7 * u;
      if (sp === 'penguin') ell(g, view === 's' ? 7 * u : bo, -22 * u + by, view === 's' ? 10 * u : (15 - yaw * 3) * u, 15 * u, 0);
      else ell(g, view === 's' ? 8 * u : bo, -21 * u + by, view === 's' ? 8.5 * u : (13 - yaw * 2.5) * u, 12 * u, 0);
      fs(g, P.belly, 0);
    } else if (yaw) {
      // arkadan 3/4: göbeğin kenarı baktığı yanda görünür
      g.save();
      ell(g, 0, -25 * u + by, (22.5 - yaw * 1.6) * u, 21 * u, 0);
      g.clip();
      ell(g, 21 * u, -21 * u + by, 8 * u, 12 * u, 0);
      g.fillStyle = P.belly;
      g.fill();
      g.restore();
      ell(g, 0, -25 * u + by, (22.5 - yaw * 1.6) * u, 21 * u, 0);
      g.lineWidth = lw;
      g.stroke();
    }
    if (fit) {
      if (yaw && view === 'f') { g.save(); g.translate(yaw * 4 * u, 0); outfit(g, fit, view, u, by, P, lw, o.fitCol); g.restore(); }
      else outfit(g, fit, view, u, by, P, lw, o.fitCol);
    }
    if (view === 'b') {
      if (sp === 'dragon') {
        for (let i = 0; i < 3; i++) {
          poly(g, [-4 * u, (-36 + i * 9) * u + by, 0, (-43 + i * 9) * u + by, 4 * u, (-36 + i * 9) * u + by]);
          fs(g, P.cream, lw * 0.7);
        }
      }
      tail(g, sp, 'b', -yaw * 10 * u, -12 * u + by, u, P, lw, t, mv > 0.1);
    }
    // kollar
    if (o.carry) {
      // kollar başın iki yanında yukarıda: baştan sonra çizilir
    } else if (view === 's' && o.punch > 0) {
      // yumruk: ön kol ileri uzanır
      const ext = (6 + 14 * U.clamp(o.punch, 0, 1)) * u;
      ell(g, 4 * u + ext / 2, -29 * u + by, ext / 2 + 6 * u, 5.5 * u, 0);
      fs(g, P.limb, lw);
      circ(g, 10 * u + ext, -29 * u + by, 7.5 * u);
      fs(g, P.limb, lw);
    } else if (view === 's') {
      ell(g, -1 * u, -27 * u + by, 6 * u, 9.5 * u, swing);
      fs(g, P.limb, lw);
    } else {
      const wave = o.wave ? Math.sin(t * 10) * 0.5 - 2.2 : 0;
      const ax = yaw * 2.5 * u;
      ell(g, -21 * u + ax, -27 * u + by, 6 * u, 9.5 * u, 0.35 + swing * 0.6);
      fs(g, P.limb, lw);
      if (o.wave) {
        ell(g, 20 * u + ax, -42 * u + by, 6 * u, 10 * u, -wave);
        fs(g, P.limb, lw);
      } else {
        ell(g, (21 - yaw * 3) * u + ax, -27 * u + by, 6 * u, 9.5 * u, -0.35 + swing * 0.6);
        fs(g, P.limb, lw);
      }
    }
    // baş
    earsBack(g, sp, view, acc, hy, R, P, lw);
    if (sp === 'robot') {
      rrect(g, hx - R * 1.02, hy - R * 0.92, R * 2.04, R * 1.78, R * 0.42);
      fs(g, P.body, lw);
    } else {
      circ(g, hx, hy, R);
      fs(g, P.head, lw);
    }
    if (view !== 'b') {
      // 3/4 görünümde yüz baktığı yana kayar, hafif daralır; başın dışına taşmasın diye kırpılır
      const turned = yaw && view === 'f';
      if (turned) {
        g.save();
        if (sp === 'robot') rrect(g, hx - R * 1.02, hy - R * 0.92, R * 2.04, R * 1.78, R * 0.42);
        else circ(g, hx, hy, R);
        g.clip();
        g.translate(fxH, hy);
        g.scale(1 - 0.26 * yaw, 1);
        g.translate(-fxH, -hy);
      }
      const hx0 = hx;
      { const hx = turned ? fxH : hx0;
      if (sp === 'penguin') {
        const fx = view === 's' ? hx + R * 0.38 : hx;
        circ(g, fx - (view === 's' ? 0 : R * 0.28), hy + R * 0.05, R * 0.5);
        g.fillStyle = P.cream;
        g.fill();
        if (view !== 's') {
          circ(g, fx + R * 0.28, hy + R * 0.05, R * 0.5);
          g.fill();
          ell(g, fx, hy + R * 0.35, R * 0.62, R * 0.4, 0);
          g.fill();
        }
      } else if (sp === 'fox' && view === 'f') {
        g.beginPath();
        g.moveTo(hx - R * 0.95, hy + R * 0.05);
        g.quadraticCurveTo(hx - R * 0.5, hy + R * 0.1, hx, hy + R * 0.55);
        g.quadraticCurveTo(hx + R * 0.5, hy + R * 0.1, hx + R * 0.95, hy + R * 0.05);
        g.quadraticCurveTo(hx + R * 0.9, hy + R * 0.7, hx, hy + R * 0.98);
        g.quadraticCurveTo(hx - R * 0.9, hy + R * 0.7, hx - R * 0.95, hy + R * 0.05);
        g.fillStyle = P.cream;
        g.fill();
      }
      if (sp !== 'robot' && sp !== 'frog') {
        // yanak
        const cx = view === 's' ? [0.62] : [-0.6, 0.6];
        g.fillStyle = 'rgba(255,110,130,0.38)';
        for (const d of cx) {
          ell(g, hx + R * d, hy + R * 0.28, R * 0.15, R * 0.09, 0);
          g.fill();
        }
      }
      eyes(g, o, sp, view, hx, hy, R, P, lw, t);
      if (sp !== 'robot') mouth(g, o, sp, view, hx, hy, R, P, lw);
      }
      if (turned) {
        g.restore();
        // kırpılan kenarın üstüne baş çizgisini yeniden çiz
        if (sp === 'robot') rrect(g, hx - R * 1.02, hy - R * 0.92, R * 2.04, R * 1.78, R * 0.42);
        else circ(g, hx, hy, R);
        g.lineWidth = lw;
        g.stroke();
      }
    }
    if (yaw && view === 'b' && sp !== 'robot') {
      // arkadan 3/4: yüzün kenarı (yanak, göz ucu) baktığı yanda görünür
      g.save();
      circ(g, hx, hy, R);
      g.clip();
      if (sp === 'penguin' || sp === 'fox') { circ(g, hx + R * 1.02, hy + R * 0.18, R * 0.42); g.fillStyle = P.cream; g.fill(); }
      ell(g, hx + R * 0.86, hy + R * 0.3, R * 0.14, R * 0.09, 0);
      g.fillStyle = 'rgba(255,110,130,0.42)';
      g.fill();
      ell(g, hx + R * 0.97, hy - R * 0.02, R * 0.07, R * 0.15, 0);
      g.fillStyle = INK;
      g.fill();
      g.restore();
      circ(g, hx, hy, R);
      g.lineWidth = lw;
      g.stroke();
    }
    earsFront(g, sp, view, acc, hy, R, P, lw, t);
    hat(g, hatId, view, acc, hy, R, lw, P, o.hatCol);
    if (ko > 0.5) koStars(g, hx, hy, R, t);
    // telefonla oyalanan personel: iki elle tutulan telefon, ekran ışığı yüze vurur
    if (o.phone && view !== 'b') {
      const px = view === 's' ? 15 * u : yaw * 6 * u, py = -50 * u + by;
      g.save();
      g.translate(px, py);
      g.rotate(view === 's' ? -0.35 : 0);
      rrect(g, -6 * u, -10 * u, 12 * u, 19 * u, 2.5 * u);
      fs(g, '#1b1e2e', lw * 0.7);
      const ph = (t * 1.6) % 1;
      g.save();
      rrect(g, -4.5 * u, -8.5 * u, 9 * u, 16 * u, 1.5 * u);
      g.clip();
      g.fillStyle = '#f4ecdc';
      g.fillRect(-5 * u, -9 * u, 10 * u, 17 * u);
      const cols = ['#e86a8a', '#ffc83d', '#7ab8f5', '#8fd88a', '#c79bf2'];
      for (let i = 0; i < 4; i++) {
        g.fillStyle = cols[(i + Math.floor(t * 1.6)) % cols.length];
        g.fillRect(-4 * u, (-8 + i * 7 - ph * 7) * u, 8 * u, 5.5 * u);
      }
      g.restore();
      g.restore();
      for (const d of view === 's' ? [1] : [-1, 1]) {
        circ(g, px + d * 7 * u, py + 4 * u, 5.5 * u);
        fs(g, P.limb, lw);
      }
    }
    // molada sigara: el ağza gidip gelir, ucu kor gibi yanar (o.cig: 0 aşağıda, 1 dudakta)
    if (o.cig != null && view !== 'b') {
      const k = Math.max(0, Math.min(1, o.cig));
      const mx = (view === 's' ? 22 : 13 + yaw * 6) * u, my = hy + R * 0.42;
      const lx = (view === 's' ? 18 : 22) * u, ly = -34 * u + by;
      const px = lx + (mx - lx) * k, py = ly + (my - ly) * k;
      g.save();
      g.translate(px, py);
      g.rotate(-0.5 + k * 0.35);
      g.fillStyle = '#f4f1ea'; g.fillRect(0, -1.6 * u, 10 * u, 3.2 * u);
      g.fillStyle = '#d99a4e'; g.fillRect(-1 * u, -1.6 * u, 3.5 * u, 3.2 * u);
      const glow = 0.55 + 0.45 * k + Math.sin(t * 9) * 0.1;
      g.fillStyle = 'rgba(255,' + Math.round(110 + 60 * glow) + ',60,1)'; g.fillRect(9.5 * u, -1.6 * u, 2.2 * u, 3.2 * u);
      g.restore();
      circ(g, px - 2 * u, py + 3 * u, 5.5 * u);
      fs(g, P.limb, lw);
    }
    if (o.carry) {
      for (const d of view === 's' ? [1] : [-1, 1]) {
        ell(g, (view === 's' ? 16 : d * 27 + yaw * 3) * u, -70 * u + by, 6 * u, 11 * u, view === 's' ? 0.5 : d * 0.32);
        fs(g, P.limb, lw);
      }
    }
    // elde taşınan
    if (o.hold) {
      g.save();
      g.translate(view === 's' ? 14 * u : yaw * 8 * u, (o.carry ? -100 : -20) * u + by);
      if (flip) g.scale(-1, 1);
      o.hold(g, u);
      g.restore();
    }
    g.restore();
  };

  // Hareket durumunu günceller: st = {walk, moving, dir}
  // dir: oyun mantığı için 4 yön. oct/face: çizim için 8 yön ve yumuşak dönüş açısı.
  // aim (isteğe bağlı): bakış açısı (radyan). Verilmezse hız yönüne bakılır, null ise bakış korunur.
  C.step = function (st, vx, vy, dt, speedRef, aim) {
    const sp = Math.hypot(vx, vy);
    const ref = speedRef || 220;
    st.moving = U.damp(st.moving || 0, U.clamp(sp / ref, 0, 1), 12, dt);
    st.run = U.damp(st.run || 0, U.clamp((sp - ref * 1.05) / (ref * 0.6), 0, 1), 8, dt);
    st.walk = (st.walk || 0) + dt * (6 + 9 * U.clamp(sp / ref, 0, 1.6)) * (sp > 8 ? 1 : 0);
    if (!st.dir) st.dir = 'down';
    if (st.face == null) { st.aim = DIR_OCT[st.dir] != null ? DIR_OCT[st.dir] : 2; st.face = st.aim * Q8; st._dir = st.dir; }
    // oyun dir'i elle değiştirdiyse ona dön
    if (st.dir !== st._dir && DIR_OCT[st.dir] != null && !compat(st.aim, st.dir)) st.aim = DIR_OCT[st.dir];
    let a = null;
    if (typeof aim === 'number') a = aim;
    else if (aim === undefined && sp > 12) a = Math.atan2(vy, vx);
    if (a != null) {
      let oct = mod8(Math.round(a / Q8));
      // histerezis: iki yön arasında titremesin
      if (oct !== st.aim && Math.abs(angDiff(a, st.aim * Q8)) < Q8 / 2 + 0.17) oct = st.aim;
      st.aim = oct;
      const cx = Math.cos(a), cy = Math.sin(a);
      if (Math.abs(cx) > Math.abs(cy) * 1.1) st.dir = cx > 0 ? 'right' : 'left';
      else if (Math.abs(cy) > Math.abs(cx) * 0.9) st.dir = cy > 0 ? 'down' : 'up';
    }
    st._dir = st.dir;
    // yüz açısı hedefe doğru döner, arada çapraz yönlerden geçer
    let d = angDiff(st.aim * Q8, st.face);
    if (Math.abs(Math.abs(d) - Math.PI) < 0.05 && Math.sin(st.face + d / 2) < 0) d = -d; // tam geri dönüşte önden dön
    const mx = 16 * dt;
    st.face += Math.abs(d) <= mx ? d : Math.sign(d) * mx;
    st.oct = mod8(Math.round(st.face / Q8));
    st.turn = 0;
    // adım sesi için: walk fazı her yarım turda bir adım
    const stepN = Math.floor(st.walk / Math.PI);
    st.stepped = sp > 30 && stepN !== st.lastStep;
    st.lastStep = stepN;
    return st;
  };
  // step durumundan çizim seçenekleri
  C.opts = (st, extra) => {
    let dir = st.dir || 'down';
    if (st.oct != null) {
      if (st.dir !== st._dir && DIR_OCT[st.dir] != null && !compat(st.aim, st.dir)) {
        // step'ten sonra elle verilen yön: hemen uygula
        st.aim = DIR_OCT[st.dir]; st.face = st.aim * Q8; st.oct = st.aim; st._dir = st.dir;
      }
      dir = OCT[st.oct];
    }
    const o = { dir, walk: st.walk || 0, moving: st.moving || 0, run: st.run || 0 };
    return extra ? Object.assign(o, extra) : o;
  };
  C.OCT = OCT;

  // Üstten görünüm (araçlar için): kafa + kulaklar
  C.top = function (g, x, y, r, look, angle) {
    const sp = look.sp || 'cat';
    const P = pal(look.color, sp);
    const lw = Math.max(1, r * 0.12);
    g.save();
    g.translate(x, y);
    g.rotate(angle || 0);
    g.strokeStyle = INK;
    g.lineJoin = 'round';
    const ear = (dx, dy, rr, col) => { circ(g, dx * r, dy * r, rr * r); fs(g, col, lw); };
    if (sp === 'cat' || sp === 'fox') { ear(-0.25, -0.78, 0.32, P.body); ear(-0.25, 0.78, 0.32, P.body); }
    else if (sp === 'bear' || sp === 'mouse') { ear(-0.3, -0.8, sp === 'mouse' ? 0.42 : 0.32, P.body); ear(-0.3, 0.8, sp === 'mouse' ? 0.42 : 0.32, P.body); }
    else if (sp === 'panda') { ear(-0.3, -0.8, 0.32, P.deep); ear(-0.3, 0.8, 0.32, P.deep); }
    else if (sp === 'bunny') { ell(g, -0.9 * r, -0.4 * r, 0.62 * r, 0.22 * r, 0.2); fs(g, P.body, lw); ell(g, -0.9 * r, 0.4 * r, 0.62 * r, 0.22 * r, -0.2); fs(g, P.body, lw); }
    else if (sp === 'dog') { ell(g, -0.1 * r, -0.95 * r, 0.25 * r, 0.42 * r, 0); fs(g, P.dark, lw); ell(g, -0.1 * r, 0.95 * r, 0.25 * r, 0.42 * r, 0); fs(g, P.dark, lw); }
    else if (sp === 'frog') { ear(0.3, -0.55, 0.36, P.body); ear(0.3, 0.55, 0.36, P.body); }
    circ(g, 0, 0, r);
    fs(g, P.head, lw);
    // yüz yönü göstergesi: burun / göz
    circ(g, r * 0.5, -r * 0.32, r * 0.13);
    circ(g, r * 0.5, r * 0.32, r * 0.13);
    g.fillStyle = INK;
    g.fill();
    const h = look.hat;
    if (h && h !== 'none' && h !== 'glasses') {
      const hc = { beanie: '#e05a47', cap: '#2f3a66', crown: '#ffc83d', bow: '#ff6fa8', phones: '#ffc83d', tophat: '#23263a', flower: '#ffffff', sprout: '#5ccf6a', pirate: '#d8463c', viking: '#9aa3b8', chef: '#ffffff' }[h] || '#ffffff';
      circ(g, -r * 0.18, 0, r * 0.42);
      fs(g, hc, lw * 0.8);
    }
    g.restore();
  };

  // ---------- portre önbelleği (HUD ve DOM için) ----------
  const portCache = new Map();
  C.portrait = function (look, px, o) {
    o = o || {};
    const expr = o.expr || 'idle';
    const key = look.sp + '|' + look.hat + '|' + look.color + '|' + px + '|' + expr + '|' + (o.ring || '') + '|' + (o.bg === false ? 0 : 1);
    let c = portCache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    const r = px / 2;
    g.save();
    if (o.bg !== false) {
      g.beginPath();
      g.arc(r, r, r - Math.max(1, px * 0.03), 0, TAU);
      g.fillStyle = U.mix(look.color, '#fff4e2', 0.72);
      g.fill();
      g.clip();
    }
    const s = px * 1.55;
    C.draw(g, r, px * 1.22, s, look, { t: 1.3, noShadow: true, noBlink: true, expr });
    g.restore();
    if (o.bg !== false) {
      g.beginPath();
      g.arc(r, r, r - Math.max(1, px * 0.03), 0, TAU);
      g.lineWidth = Math.max(1.5, px * 0.05);
      g.strokeStyle = o.ring || INK;
      g.stroke();
    }
    portCache.set(key, c);
    if (portCache.size > 400) portCache.delete(portCache.keys().next().value);
    return c;
  };
  C.drawPortrait = function (g, look, x, y, r, o) {
    const px = r > 48 ? 192 : r > 24 ? 112 : 64;
    g.drawImage(C.portrait(look, px, o), x - r, y - r, r * 2, r * 2);
  };
  // DOM için tam boy karakter görseli (data URL önbellekli)
  const urlCache = new Map();
  C.dataURL = function (look, w, h, o) {
    o = o || {};
    const key = look.sp + '|' + look.hat + '|' + look.color + '|' + w + 'x' + h + '|' + (o.expr || '') + '|' + (o.dir || '') + '|' + (o.wave ? 'w' : '');
    let u = urlCache.get(key);
    if (u) return u;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    C.draw(g, w / 2, h * 0.94, h * 0.86, look, { t: 1.3, noBlink: true, expr: o.expr, dir: o.dir, wave: o.wave });
    u = c.toDataURL('image/png');
    urlCache.set(key, u);
    if (urlCache.size > 200) urlCache.delete(urlCache.keys().next().value);
    return u;
  };
  C.portraitURL = function (look, px, o) {
    const key = 'p|' + look.sp + '|' + look.hat + '|' + look.color + '|' + px + '|' + ((o && o.expr) || '') + '|' + ((o && o.ring) || '');
    let u = urlCache.get(key);
    if (u) return u;
    u = C.portrait(look, px, o).toDataURL('image/png');
    urlCache.set(key, u);
    return u;
  };
})();
