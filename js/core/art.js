/* Fred Party - çizim seti: oyun içi eşyalar (FG.Art) ve arayüz ikonları (FG.Icons). Emoji kullanılmaz. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U;
  const INK = '#1b1e2e';
  const TAU = Math.PI * 2;

  // =========================================================
  // Arayüz ikonları: 24x24 ızgarada çizgi yolları. DOM'da SVG, canvas'ta Path2D olarak kullanılır.
  // =========================================================
  const ICON = {
    play: { d: 'M7.5 4.8v14.4L19 12z', fill: 1 },
    trophy: { d: 'M8 4h8v5.5a4 4 0 0 1-8 0z M8 6.5H5.2a3 3 0 0 0 3.1 3.6 M16 6.5h2.8a3 3 0 0 1-3.1 3.6 M12 13.5v3.5 M8.5 20h7 M10 17h4' },
    pad: { d: 'M7.2 8.5h9.6a4.2 4.2 0 0 1 4.1 3.6l.6 4.2a2.2 2.2 0 0 1-3.9 1.7l-2.1-2.5H8.5L6.4 18a2.2 2.2 0 0 1-3.9-1.7l.6-4.2a4.2 4.2 0 0 1 4.1-3.6z M7.5 11v3 M6 12.5h3 M15.6 11.6h.01 M17.6 13.4h.01' },
    phone: { d: 'M8.5 2.5h7a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z M10.5 18h3' },
    keyboard: { d: 'M3 6.5h18v11H3z M6.5 10h.01 M9.5 10h.01 M12.5 10h.01 M15.5 10h.01 M18 10h.01 M7.5 14h9' },
    sliders: { d: 'M4 7h9 M17 7h3 M15 4.8v4.4 M4 17h3 M11 17h9 M9 14.8v4.4' },
    expand: { d: 'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5' },
    back: { d: 'M19 12H5.5 M11 6l-6 6 6 6' },
    next: { d: 'M5 12h13.5 M13 6l6 6-6 6' },
    restart: { d: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3 M4.5 4.5v4.5H9' },
    grid: { d: 'M4.5 4.5h6v6h-6z M13.5 4.5h6v6h-6z M4.5 13.5h6v6h-6z M13.5 13.5h6v6h-6z' },
    users: { d: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20a6.5 6.5 0 0 1 13 0 M16 4.4a3.5 3.5 0 0 1 0 6.3 M18 14.4a6.5 6.5 0 0 1 3.5 5.6' },
    user: { d: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4.5 21a7.5 7.5 0 0 1 15 0' },
    dice: { d: 'M5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4z M8.5 8.5h.01 M15.5 8.5h.01 M12 12h.01 M8.5 15.5h.01 M15.5 15.5h.01' },
    check: { d: 'M5 12.5l4.5 4.5L19 7.5' },
    close: { d: 'M6.5 6.5l11 11 M17.5 6.5l-11 11' },
    plus: { d: 'M12 5v14 M5 12h14' },
    edit: { d: 'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4' },
    music: { d: 'M9 17.5V6l11-2v11.5 M9 17.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0z M20 15.5a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0z' },
    volume: { d: 'M4 9.5h3.5L13 5v14l-5.5-4.5H4z M16.5 9a4.2 4.2 0 0 1 0 6 M19 6.5a7.8 7.8 0 0 1 0 11' },
    amb: { d: 'M3 12h2.5l2-4.5 3 10 3.2-12 2.8 9 1.8-2.5H21' },
    mic: { d: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5V21 M8.5 21h7' },
    vibrate: { d: 'M8.5 4h7v16h-7z M5 8v8 M19 8v8 M11 17h2' },
    shake: { d: 'M7 6h10v12H7z M3.5 9v6 M20.5 9v6 M10 10l4 4 M14 10l-4 4' },
    info: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5.5 M12 7.8h.01' },
    star: { d: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z', fill: 1 },
    crown: { d: 'M4 18.5h16 M4.5 15.5L3.5 7l5 4 3.5-6 3.5 6 5-4-1 8.5z' },
    flag: { d: 'M5.5 21V3.5 M5.5 4.5h11.5l-2.2 4 2.2 4H5.5' },
    clock: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3.2 2' },
    heart: { d: 'M12 19.8s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6c0 5.4-7.5 10-7.5 10z', fill: 1 },
    lock: { d: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3' },
    swap: { d: 'M7 7.5h12 M15.5 4l3.5 3.5-3.5 3.5 M17 16.5H5 M8.5 13L5 16.5 8.5 20' },
    pause: { d: 'M8.5 5v14 M15.5 5v14' },
    exit: { d: 'M14 4.5h5v15h-5 M10 8l-4 4 4 4 M6 12h10' },
    team: { d: 'M7.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M16.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M2 19a5.5 5.5 0 0 1 11 0 M11 19a5.5 5.5 0 0 1 11 0' },
    target: { d: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M12 12h.01' },
    split: { d: 'M4 4h16v16H4z M12 4v16 M4 12h16' },
    broom: { d: 'M14.5 3.5l-4 8 M7 12h7l2 8.5H5z M8 16.5v4 M11 16.5v4' },
    history: { d: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3 M4.5 4.5v4.5H9 M12 8v4l3 2' },
    medal: { d: 'M8 3.5l2.5 6 M16 3.5l-2.5 6 M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z' },
    bolt: { d: 'M13 3L5.5 13.5H12L11 21l7.5-10.5H12z', fill: 1 },
    sun: { d: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2 M5.3 5.3l1.4 1.4 M17.3 17.3l1.4 1.4 M5.3 18.7l1.4-1.4 M17.3 6.7l1.4-1.4' },
  };
  const Icons = (FG.Icons = {
    list: ICON,
    svg(name, cls) {
      const ic = ICON[name];
      if (!ic) return '';
      return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ic.d + '"' +
        (ic.fill ? ' fill="currentColor" stroke="currentColor" stroke-width="1.5"' : ' fill="none" stroke="currentColor" stroke-width="2.2"') +
        ' stroke-linecap="round" stroke-linejoin="round"/></svg>';
    },
    _p: {},
    draw(g, name, x, y, size, color, lw) {
      const ic = ICON[name];
      if (!ic) return;
      let p = Icons._p[name];
      if (!p) p = Icons._p[name] = new Path2D(ic.d);
      g.save();
      g.translate(x - size / 2, y - size / 2);
      g.scale(size / 24, size / 24);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = color || '#fff';
      g.lineWidth = lw || 2.2;
      if (ic.fill) {
        g.fillStyle = color || '#fff';
        g.fill(p);
        g.lineWidth = 1.5;
      }
      g.stroke(p);
      g.restore();
    },
  });

  // =========================================================
  // Oyun içi eşyalar. Her fonksiyon (g, x, y, s, o) alır; s yaklaşık çaptır.
  // =========================================================
  function ell(g, x, y, rx, ry, rot) {
    g.beginPath();
    g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
  }
  function circ(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, Math.max(0.1, r), 0, TAU);
  }
  function rr(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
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
  function begin(g, x, y, s, o) {
    g.save();
    g.translate(x, y);
    if (o && o.rot) g.rotate(o.rot);
    if (o && o.alpha != null) g.globalAlpha *= o.alpha;
    g.strokeStyle = INK;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    return o && o.thin ? Math.min(9, s * 0.065) : Math.max(1, s * 0.065);
  }
  function starPath(g, r, r2, n) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const rad = i % 2 ? r2 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    g.closePath();
  }
  function shine(g, x, y, rx, ry, rot, a) {
    ell(g, x, y, rx, ry, rot || 0);
    g.fillStyle = 'rgba(255,255,255,' + (a || 0.55) + ')';
    g.fill();
  }

  const A = (FG.Art = {});
  A.INK = INK;

  A.coin = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const sx = o && o.spin != null ? Math.max(0.18, Math.abs(Math.cos(o.spin))) : 1;
    g.scale(sx, 1);
    circ(g, 0, 0, s * 0.5);
    fs(g, '#e6a414', lw);
    circ(g, 0, 0, s * 0.36);
    fs(g, '#ffd04a', 0);
    if (sx > 0.5) {
      rr(g, -s * 0.07, -s * 0.2, s * 0.14, s * 0.4, s * 0.05);
      fs(g, '#e6a414', 0);
    }
    shine(g, -s * 0.18, -s * 0.2, s * 0.1, s * 0.06, -0.6, 0.7);
    g.restore();
  };
  A.gem = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const c = (o && o.color) || '#3fd0e8';
    const hw = s * 0.48, top = -s * 0.36, mid = -s * 0.1, bot = s * 0.48;
    poly(g, [-hw * 0.55, top, hw * 0.55, top, hw, mid, 0, bot, -hw, mid]);
    fs(g, c, lw);
    poly(g, [-hw * 0.55, top, -hw * 0.2, mid, -hw, mid]);
    fs(g, U.shade(c, 0.35), 0);
    poly(g, [hw * 0.55, top, hw * 0.2, mid, hw, mid]);
    fs(g, U.shade(c, -0.2), 0);
    poly(g, [-hw * 0.2, mid, hw * 0.2, mid, 0, bot]);
    fs(g, U.shade(c, -0.1), 0);
    poly(g, [-hw * 0.55, top, hw * 0.55, top, hw, mid, 0, bot, -hw, mid]);
    g.lineWidth = lw;
    g.stroke();
    g.beginPath();
    g.moveTo(-hw, mid);
    g.lineTo(hw, mid);
    g.lineWidth = lw * 0.6;
    g.stroke();
    shine(g, -hw * 0.35, top + s * 0.1, s * 0.08, s * 0.04, -0.4, 0.8);
    g.restore();
  };
  A.crystal = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const c = (o && o.color) || '#b98cff';
    const pts = [[-0.22, 0.1, 0.5, -0.3], [0.2, 0.15, 0.42, 0.25], [0, 0, 0.62, 0]];
    for (const [dx, dy, h, rot] of pts) {
      g.save();
      g.translate(dx * s, dy * s + s * 0.3);
      g.rotate(rot);
      poly(g, [-s * 0.11, 0, -s * 0.11, -h * s * 0.75, 0, -h * s, s * 0.11, -h * s * 0.75, s * 0.11, 0]);
      fs(g, c, lw);
      poly(g, [-s * 0.11, 0, -s * 0.11, -h * s * 0.75, 0, -h * s, 0, 0]);
      fs(g, U.shade(c, 0.3), 0);
      g.restore();
    }
    g.restore();
  };
  A.heart = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const c = (o && o.color) || '#ff4d5e';
    g.beginPath();
    g.moveTo(0, s * 0.42);
    g.bezierCurveTo(-s * 0.6, 0, -s * 0.52, -s * 0.48, -s * 0.24, -s * 0.44);
    g.bezierCurveTo(-s * 0.08, -s * 0.42, 0, -s * 0.3, 0, -s * 0.2);
    g.bezierCurveTo(0, -s * 0.3, s * 0.08, -s * 0.42, s * 0.24, -s * 0.44);
    g.bezierCurveTo(s * 0.52, -s * 0.48, s * 0.6, 0, 0, s * 0.42);
    fs(g, c, lw);
    shine(g, -s * 0.24, -s * 0.22, s * 0.1, s * 0.07, -0.6, 0.6);
    g.restore();
  };
  A.shield = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(0, -s * 0.48);
    g.quadraticCurveTo(s * 0.3, -s * 0.36, s * 0.44, -s * 0.36);
    g.quadraticCurveTo(s * 0.46, s * 0.2, 0, s * 0.5);
    g.quadraticCurveTo(-s * 0.46, s * 0.2, -s * 0.44, -s * 0.36);
    g.quadraticCurveTo(-s * 0.3, -s * 0.36, 0, -s * 0.48);
    fs(g, (o && o.color) || '#4c8dff', lw);
    g.beginPath();
    g.moveTo(0, -s * 0.34);
    g.lineTo(0, s * 0.36);
    g.moveTo(-s * 0.3, -s * 0.1);
    g.lineTo(s * 0.3, -s * 0.1);
    g.lineWidth = lw * 1.4;
    g.strokeStyle = '#fff4e2';
    g.stroke();
    g.restore();
  };
  A.flame = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const t = (o && o.t) || 0;
    const wob = Math.sin(t * 14) * s * 0.04;
    const f = (k, col, line) => {
      g.beginPath();
      g.moveTo(0, s * 0.48 * k);
      g.bezierCurveTo(-s * 0.46 * k, s * 0.4 * k, -s * 0.42 * k, -s * 0.05 * k, -s * 0.1 * k + wob, -s * 0.5 * k);
      g.bezierCurveTo(-s * 0.02 * k, -s * 0.18 * k, s * 0.16 * k, -s * 0.22 * k, s * 0.18 * k - wob, -s * 0.36 * k);
      g.bezierCurveTo(s * 0.46 * k, -s * 0.06 * k, s * 0.44 * k, s * 0.4 * k, 0, s * 0.48 * k);
      fs(g, col, line);
    };
    f(1, '#ff6a2b', lw);
    g.translate(0, s * 0.1);
    f(0.62, '#ffb02e', 0);
    g.translate(0, s * 0.1);
    f(0.32, '#fff1a8', 0);
    g.restore();
  };
  A.boot = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(-s * 0.3, -s * 0.44);
    g.lineTo(s * 0.06, -s * 0.44);
    g.lineTo(s * 0.06, s * 0.05);
    g.quadraticCurveTo(s * 0.48, s * 0.08, s * 0.48, s * 0.3);
    g.lineTo(s * 0.48, s * 0.4);
    g.lineTo(-s * 0.32, s * 0.4);
    g.closePath();
    fs(g, (o && o.color) || '#ff7a3d', lw);
    g.fillStyle = '#fff4e2';
    g.fillRect(-s * 0.32, s * 0.3, s * 0.8, s * 0.1);
    g.beginPath();
    g.moveTo(-s * 0.32, s * 0.4);
    g.lineTo(s * 0.48, s * 0.4);
    g.lineWidth = lw;
    g.stroke();
    // hız çizgileri
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      g.moveTo(-s * 0.58, -s * 0.2 + i * s * 0.17);
      g.lineTo(-s * 0.42, -s * 0.2 + i * s * 0.17);
    }
    g.lineWidth = lw;
    g.stroke();
    g.restore();
  };
  A.skull = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.arc(0, -s * 0.06, s * 0.4, Math.PI * 0.85, Math.PI * 2.15);
    g.lineTo(s * 0.22, s * 0.44);
    g.lineTo(-s * 0.22, s * 0.44);
    g.closePath();
    fs(g, '#f3ece0', lw);
    ell(g, -s * 0.15, -s * 0.04, s * 0.1, s * 0.12, 0);
    ell(g, s * 0.15, -s * 0.04, s * 0.1, s * 0.12, 0);
    g.fillStyle = INK;
    g.fill();
    poly(g, [0, s * 0.12, -s * 0.05, s * 0.22, s * 0.05, s * 0.22]);
    g.fill();
    g.restore();
  };
  A.star = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    starPath(g, s * 0.52, s * 0.23, 5);
    fs(g, (o && o.color) || '#ffc83d', lw);
    shine(g, -s * 0.12, -s * 0.14, s * 0.07, s * 0.04, -0.6, 0.7);
    g.restore();
  };
  A.bolt = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [s * 0.08, -s * 0.5, -s * 0.32, s * 0.08, -s * 0.02, s * 0.08, -s * 0.1, s * 0.5, s * 0.32, -s * 0.1, s * 0.02, -s * 0.1]);
    fs(g, (o && o.color) || '#ffd23f', lw);
    g.restore();
  };
  A.mushroom = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.15, -s * 0.05, s * 0.3, s * 0.45, s * 0.1);
    fs(g, '#fff4e2', lw);
    g.beginPath();
    g.arc(0, 0, s * 0.46, Math.PI, 0);
    g.quadraticCurveTo(0, s * 0.1, -s * 0.46, 0);
    fs(g, (o && o.color) || '#e8504a', lw);
    g.fillStyle = '#fff4e2';
    circ(g, -s * 0.2, -s * 0.2, s * 0.08);
    g.fill();
    circ(g, s * 0.14, -s * 0.28, s * 0.07);
    g.fill();
    circ(g, s * 0.3, -s * 0.06, s * 0.05);
    g.fill();
    g.restore();
  };
  A.bomb = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const t = (o && o.t) || 0;
    const pulse = o && o.pulse ? 1 + Math.sin(t * 16) * 0.05 : 1;
    g.scale(pulse, pulse);
    g.beginPath();
    g.moveTo(s * 0.18, -s * 0.34);
    g.quadraticCurveTo(s * 0.3, -s * 0.56, s * 0.46, -s * 0.48);
    g.lineWidth = lw * 1.2;
    g.stroke();
    rr(g, s * 0.06, -s * 0.44, s * 0.2, s * 0.14, s * 0.03);
    fs(g, '#555a70', lw);
    circ(g, 0, s * 0.06, s * 0.4);
    fs(g, '#2c3044', lw);
    shine(g, -s * 0.14, -s * 0.08, s * 0.1, s * 0.07, -0.7, 0.35);
    if (o && o.fuse !== false) {
      const k = 0.6 + Math.sin(t * 30) * 0.4;
      starPath(g, s * 0.14 * k + s * 0.05, s * 0.05, 4);
      g.save();
      g.translate(s * 0.47, -s * 0.48);
      starPath(g, s * 0.14 * k + s * 0.05, s * 0.05, 4);
      g.fillStyle = '#ffc83d';
      g.fill();
      g.restore();
    }
    g.restore();
  };
  A.trophy = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const gold = '#ffc83d';
    g.beginPath();
    g.moveTo(-s * 0.3, -s * 0.24);
    g.bezierCurveTo(-s * 0.56, -s * 0.24, -s * 0.5, s * 0.06, -s * 0.2, s * 0.06);
    g.moveTo(s * 0.3, -s * 0.24);
    g.bezierCurveTo(s * 0.56, -s * 0.24, s * 0.5, s * 0.06, s * 0.2, s * 0.06);
    g.lineWidth = lw * 2.2;
    g.stroke();
    g.lineWidth = lw * 0.9;
    g.strokeStyle = gold;
    g.stroke();
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(-s * 0.32, -s * 0.42);
    g.lineTo(s * 0.32, -s * 0.42);
    g.quadraticCurveTo(s * 0.32, s * 0.12, 0, s * 0.16);
    g.quadraticCurveTo(-s * 0.32, s * 0.12, -s * 0.32, -s * 0.42);
    fs(g, gold, lw);
    rr(g, -s * 0.07, s * 0.14, s * 0.14, s * 0.16, 0);
    fs(g, '#e6a414', lw);
    rr(g, -s * 0.24, s * 0.28, s * 0.48, s * 0.16, s * 0.04);
    fs(g, '#8a5a2b', lw);
    shine(g, -s * 0.14, -s * 0.26, s * 0.05, s * 0.12, 0, 0.6);
    g.restore();
  };
  A.crown = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [-s * 0.44, s * 0.28, -s * 0.5, -s * 0.28, -s * 0.22, -s * 0.04, 0, -s * 0.4, s * 0.22, -s * 0.04, s * 0.5, -s * 0.28, s * 0.44, s * 0.28]);
    fs(g, '#ffc83d', lw);
    circ(g, 0, s * 0.1, s * 0.08);
    fs(g, '#e8505b', lw * 0.6);
    g.restore();
  };
  A.key = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const c = (o && o.color) || '#ffc83d';
    g.beginPath();
    g.moveTo(-s * 0.08, 0);
    g.lineTo(s * 0.46, 0);
    g.moveTo(s * 0.3, 0);
    g.lineTo(s * 0.3, s * 0.16);
    g.moveTo(s * 0.42, 0);
    g.lineTo(s * 0.42, s * 0.12);
    g.lineWidth = s * 0.12 + lw;
    g.stroke();
    g.lineWidth = s * 0.12;
    g.strokeStyle = c;
    g.stroke();
    g.strokeStyle = INK;
    circ(g, -s * 0.22, 0, s * 0.22);
    fs(g, c, lw);
    circ(g, -s * 0.22, 0, s * 0.08);
    fs(g, INK, 0);
    g.restore();
  };
  A.letter = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.46, -s * 0.3, s * 0.92, s * 0.6, s * 0.06);
    fs(g, '#f4ecdc', lw);
    g.beginPath();
    g.moveTo(-s * 0.44, -s * 0.28);
    g.lineTo(0, s * 0.06);
    g.lineTo(s * 0.44, -s * 0.28);
    g.lineWidth = lw;
    g.stroke();
    circ(g, 0, s * 0.06, s * 0.1);
    fs(g, (o && o.color) || '#d8463c', lw * 0.7);
    g.restore();
  };
  A.potion = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const c = (o && o.color) || '#b56cff';
    rr(g, -s * 0.1, -s * 0.5, s * 0.2, s * 0.12, s * 0.03);
    fs(g, '#a4703c', lw);
    g.beginPath();
    g.moveTo(-s * 0.08, -s * 0.38);
    g.lineTo(-s * 0.08, -s * 0.18);
    g.arc(0, s * 0.12, s * 0.32, -Math.PI / 2 - 0.25, Math.PI * 1.5 + 0.25, false);
    g.lineTo(s * 0.08, -s * 0.38);
    g.closePath();
    fs(g, 'rgba(220,240,255,0.55)', lw);
    g.save();
    g.beginPath();
    g.arc(0, s * 0.12, s * 0.28, 0, TAU);
    g.clip();
    g.fillStyle = c;
    g.fillRect(-s * 0.4, s * 0.02, s * 0.8, s * 0.5);
    g.fillStyle = U.shade(c, 0.35);
    g.fillRect(-s * 0.4, s * 0.02, s * 0.8, s * 0.05);
    g.restore();
    shine(g, -s * 0.13, s * 0.02, s * 0.05, s * 0.1, 0.3, 0.7);
    g.restore();
  };
  A.pickaxe = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.save();
    g.rotate(-0.6);
    rr(g, -s * 0.05, -s * 0.3, s * 0.1, s * 0.8, s * 0.04);
    fs(g, '#a4703c', lw);
    g.beginPath();
    g.moveTo(-s * 0.48, -s * 0.18);
    g.quadraticCurveTo(0, -s * 0.5, s * 0.48, -s * 0.18);
    g.quadraticCurveTo(0, -s * 0.34, -s * 0.48, -s * 0.18);
    fs(g, '#aeb7c9', lw);
    g.restore();
    g.restore();
  };
  A.sword = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.rotate(-0.78);
    poly(g, [-s * 0.06, -s * 0.12, -s * 0.06, -s * 0.5, 0, -s * 0.6, s * 0.06, -s * 0.5, s * 0.06, -s * 0.12]);
    fs(g, '#d9e1ef', lw);
    rr(g, -s * 0.2, -s * 0.14, s * 0.4, s * 0.08, s * 0.03);
    fs(g, '#ffc83d', lw);
    rr(g, -s * 0.045, -s * 0.06, s * 0.09, s * 0.26, s * 0.03);
    fs(g, '#7a4b2a', lw);
    g.restore();
  };
  A.fish = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const c = (o && o.color) || '#ff9a3d';
    poly(g, [s * 0.18, 0, s * 0.48, -s * 0.22, s * 0.44, s * 0.22]);
    fs(g, U.shade(c, -0.15), lw);
    ell(g, -s * 0.06, 0, s * 0.34, s * 0.22, 0);
    fs(g, c, lw);
    circ(g, -s * 0.24, -s * 0.04, s * 0.045);
    fs(g, INK, 0);
    g.restore();
  };
  A.shell = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(0, s * 0.4);
    g.lineTo(-s * 0.46, -s * 0.06);
    g.quadraticCurveTo(0, -s * 0.66, s * 0.46, -s * 0.06);
    g.closePath();
    fs(g, (o && o.color) || '#ffb6a0', lw);
    g.beginPath();
    for (let i = -2; i <= 2; i++) {
      g.moveTo(0, s * 0.36);
      g.lineTo(i * s * 0.17, -s * 0.24 + Math.abs(i) * s * 0.08);
    }
    g.lineWidth = lw * 0.7;
    g.stroke();
    g.restore();
  };
  A.pearl = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    circ(g, 0, 0, s * 0.4);
    fs(g, '#f6f1ff', lw);
    shine(g, -s * 0.12, -s * 0.12, s * 0.12, s * 0.08, -0.6, 0.9);
    g.restore();
  };
  A.chest = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const open = o && o.open;
    const w = s * 0.92, h = s * 0.56;
    rr(g, -w / 2, -h * 0.25, w, h * 0.8, s * 0.05);
    fs(g, '#a4683a', lw);
    if (open) {
      rr(g, -w / 2, -h * 0.95, w, h * 0.45, s * 0.08);
      fs(g, '#8a542c', lw);
      ell(g, 0, -h * 0.25, w * 0.4, h * 0.12, 0);
      fs(g, '#ffd04a', lw * 0.6);
    } else {
      g.beginPath();
      g.moveTo(-w / 2, -h * 0.25);
      g.quadraticCurveTo(-w / 2, -h * 0.75, 0, -h * 0.75);
      g.quadraticCurveTo(w / 2, -h * 0.75, w / 2, -h * 0.25);
      g.closePath();
      fs(g, '#b8783f', lw);
    }
    g.fillStyle = '#ffc83d';
    g.fillRect(-w * 0.4, -h * 0.28, w * 0.1, h * 0.85);
    g.fillRect(w * 0.3, -h * 0.28, w * 0.1, h * 0.85);
    rr(g, -s * 0.08, -h * 0.32, s * 0.16, s * 0.18, s * 0.03);
    fs(g, '#ffc83d', lw * 0.8);
    g.restore();
  };
  A.crate = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s / 2, -s / 2, s, s, s * 0.06);
    fs(g, (o && o.color) || '#c88a4a', lw);
    g.beginPath();
    g.moveTo(-s * 0.42, -s * 0.42);
    g.lineTo(s * 0.42, s * 0.42);
    g.moveTo(-s * 0.5, -s * 0.16);
    g.lineTo(s * 0.5, -s * 0.16);
    g.moveTo(-s * 0.5, s * 0.16);
    g.lineTo(s * 0.5, s * 0.16);
    g.lineWidth = lw * 0.8;
    g.globalAlpha *= 0.55;
    g.stroke();
    g.restore();
  };
  A.bag = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(-s * 0.14, -s * 0.28);
    g.bezierCurveTo(-s * 0.56, -s * 0.1, -s * 0.52, s * 0.44, 0, s * 0.44);
    g.bezierCurveTo(s * 0.52, s * 0.44, s * 0.56, -s * 0.1, s * 0.14, -s * 0.28);
    g.closePath();
    fs(g, '#c99a52', lw);
    poly(g, [-s * 0.2, -s * 0.46, s * 0.2, -s * 0.46, s * 0.12, -s * 0.28, -s * 0.12, -s * 0.28]);
    fs(g, '#b5833d', lw);
    A.coin(g, 0, s * 0.14, s * 0.32);
    g.restore();
  };
  A.moon = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.arc(0, 0, s * 0.44, -Math.PI * 0.62, Math.PI * 0.62, true);
    g.arc(s * 0.16, 0, s * 0.34, Math.PI * 0.55, -Math.PI * 0.55, false);
    g.closePath();
    fs(g, '#fff0b8', lw);
    g.restore();
  };
  A.sun = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    starPath(g, s * 0.5, s * 0.36, 10);
    fs(g, '#ffb02e', lw);
    circ(g, 0, 0, s * 0.3);
    fs(g, '#ffd04a', lw);
    g.restore();
  };
  A.campfire = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.save();
    g.rotate(0.35);
    rr(g, -s * 0.42, s * 0.18, s * 0.84, s * 0.14, s * 0.06);
    fs(g, '#8a5a2b', lw);
    g.restore();
    g.save();
    g.rotate(-0.35);
    rr(g, -s * 0.42, s * 0.18, s * 0.84, s * 0.14, s * 0.06);
    fs(g, '#a06a35', lw);
    g.restore();
    if (!o || o.lit !== false) A.flame(g, 0, -s * 0.06, s * 0.6, o);
    g.restore();
  };
  A.warning = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [0, -s * 0.46, s * 0.5, s * 0.4, -s * 0.5, s * 0.4]);
    fs(g, '#ffc83d', lw);
    rr(g, -s * 0.045, -s * 0.18, s * 0.09, s * 0.32, s * 0.04);
    fs(g, INK, 0);
    circ(g, 0, s * 0.26, s * 0.055);
    fs(g, INK, 0);
    g.restore();
  };
  A.burst = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    starPath(g, s * 0.52, s * 0.3, 8);
    fs(g, '#ff8a2a', lw);
    starPath(g, s * 0.32, s * 0.18, 8);
    fs(g, '#ffe066', 0);
    g.restore();
  };
  A.flag = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(-s * 0.36, s * 0.5);
    g.lineTo(-s * 0.36, -s * 0.46);
    g.lineWidth = lw * 1.6;
    g.stroke();
    const w = s * 0.76, h = s * 0.5, n = 4, m = 3;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        g.fillStyle = (i + j) % 2 ? INK : '#ffffff';
        g.fillRect(-s * 0.34 + (i * w) / n, -s * 0.46 + (j * h) / m, w / n + 0.5, h / m + 0.5);
      }
    }
    g.strokeRect(-s * 0.34, -s * 0.46, w, h);
    g.restore();
  };
  A.note = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(s * 0.08, s * 0.26);
    g.lineTo(s * 0.08, -s * 0.44);
    g.quadraticCurveTo(s * 0.3, -s * 0.3, s * 0.4, -s * 0.1);
    g.lineWidth = lw * 1.6;
    g.stroke();
    ell(g, -s * 0.06, s * 0.28, s * 0.17, s * 0.13, -0.4);
    fs(g, (o && o.color) || '#ffc83d', lw);
    g.restore();
  };
  A.ball = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    circ(g, 0, 0, s * 0.48);
    fs(g, '#ffffff', lw);
    g.save();
    if (o && o.spin) g.rotate(o.spin);
    poly(g, (() => {
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * TAU) / 5;
        pts.push(Math.cos(a) * s * 0.17, Math.sin(a) * s * 0.17);
      }
      return pts;
    })());
    fs(g, INK, 0);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 5;
      g.beginPath();
      g.moveTo(Math.cos(a) * s * 0.17, Math.sin(a) * s * 0.17);
      g.lineTo(Math.cos(a) * s * 0.36, Math.sin(a) * s * 0.36);
      g.lineWidth = lw * 0.8;
      g.stroke();
      circ(g, Math.cos(a) * s * 0.44, Math.sin(a) * s * 0.44, s * 0.08);
      g.fillStyle = INK;
      g.fill();
    }
    g.restore();
    circ(g, 0, 0, s * 0.48);
    g.lineWidth = lw;
    g.stroke();
    g.restore();
  };
  A.drop = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(0, -s * 0.48);
    g.bezierCurveTo(s * 0.12, -s * 0.2, s * 0.36, 0, s * 0.36, s * 0.16);
    g.arc(0, s * 0.16, s * 0.36, 0, Math.PI);
    g.bezierCurveTo(-s * 0.36, 0, -s * 0.12, -s * 0.2, 0, -s * 0.48);
    fs(g, (o && o.color) || '#5cc8ff', lw);
    shine(g, -s * 0.14, s * 0.1, s * 0.06, s * 0.1, 0.4, 0.7);
    g.restore();
  };
  A.brick = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.48, -s * 0.3, s * 0.96, s * 0.6, s * 0.06);
    fs(g, (o && o.color) || '#c8643c', lw);
    g.beginPath();
    g.moveTo(-s * 0.48, 0);
    g.lineTo(s * 0.48, 0);
    g.moveTo(0, -s * 0.3);
    g.lineTo(0, 0);
    g.moveTo(-s * 0.24, 0);
    g.lineTo(-s * 0.24, s * 0.3);
    g.moveTo(s * 0.24, 0);
    g.lineTo(s * 0.24, s * 0.3);
    g.lineWidth = lw * 0.7;
    g.stroke();
    g.restore();
  };
  A.torch = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.07, -s * 0.05, s * 0.14, s * 0.52, s * 0.04);
    fs(g, '#8a5a2b', lw);
    A.flame(g, 0, -s * 0.22, s * 0.42, o);
    g.restore();
  };
  A.compass = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    circ(g, 0, 0, s * 0.46);
    fs(g, '#ffc83d', lw);
    circ(g, 0, 0, s * 0.36);
    fs(g, '#f4ecdc', lw * 0.6);
    g.rotate((o && o.angle) || 0);
    poly(g, [s * 0.3, 0, 0, -s * 0.08, 0, s * 0.08]);
    fs(g, '#e8504a', 0);
    poly(g, [-s * 0.3, 0, 0, -s * 0.08, 0, s * 0.08]);
    fs(g, '#5a6178', 0);
    g.restore();
  };
  A.map = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [-s * 0.46, -s * 0.32, -s * 0.16, -s * 0.4, s * 0.16, -s * 0.32, s * 0.46, -s * 0.4, s * 0.46, s * 0.32, s * 0.16, s * 0.4, -s * 0.16, s * 0.32, -s * 0.46, s * 0.4]);
    fs(g, '#f1dfb5', lw);
    g.beginPath();
    g.moveTo(-s * 0.16, -s * 0.4);
    g.lineTo(-s * 0.16, s * 0.32);
    g.moveTo(s * 0.16, -s * 0.32);
    g.lineTo(s * 0.16, s * 0.4);
    g.lineWidth = lw * 0.6;
    g.stroke();
    g.beginPath();
    g.moveTo(s * 0.22, s * 0.04);
    g.lineTo(s * 0.34, s * 0.16);
    g.moveTo(s * 0.34, s * 0.04);
    g.lineTo(s * 0.22, s * 0.16);
    g.strokeStyle = '#d8463c';
    g.lineWidth = lw;
    g.stroke();
    g.restore();
  };
  A.rope = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    for (let i = 0; i < 3; i++) {
      ell(g, 0, s * (0.12 - i * 0.12), s * (0.42 - i * 0.06), s * 0.16, 0);
      fs(g, '#d6a35a', lw);
    }
    g.restore();
  };
  A.tank = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.2, -s * 0.36, s * 0.4, s * 0.82, s * 0.18);
    fs(g, '#ffc83d', lw);
    rr(g, -s * 0.08, -s * 0.5, s * 0.16, s * 0.16, s * 0.04);
    fs(g, '#9aa3b8', lw);
    g.fillStyle = INK;
    g.fillRect(-s * 0.2, -s * 0.06, s * 0.4, s * 0.06);
    g.restore();
  };
  A.anchor = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(0, -s * 0.3);
    g.lineTo(0, s * 0.44);
    g.moveTo(-s * 0.2, -s * 0.16);
    g.lineTo(s * 0.2, -s * 0.16);
    g.moveTo(-s * 0.4, s * 0.1);
    g.quadraticCurveTo(-s * 0.32, s * 0.44, 0, s * 0.44);
    g.quadraticCurveTo(s * 0.32, s * 0.44, s * 0.4, s * 0.1);
    g.lineWidth = s * 0.1 + lw;
    g.stroke();
    g.lineWidth = s * 0.1;
    g.strokeStyle = '#9aa3b8';
    g.stroke();
    g.strokeStyle = INK;
    circ(g, 0, -s * 0.38, s * 0.1);
    g.lineWidth = lw * 1.2;
    g.stroke();
    g.restore();
  };
  A.lamp = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.24, -s * 0.3, s * 0.48, s * 0.6, s * 0.1);
    fs(g, 'rgba(255,230,140,0.9)', lw);
    rr(g, -s * 0.3, s * 0.28, s * 0.6, s * 0.12, s * 0.03);
    fs(g, '#5a6178', lw);
    rr(g, -s * 0.3, -s * 0.4, s * 0.6, s * 0.12, s * 0.03);
    fs(g, '#5a6178', lw);
    g.restore();
  };
  A.ore = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [-s * 0.46, s * 0.3, -s * 0.38, -s * 0.18, -s * 0.06, -s * 0.42, s * 0.36, -s * 0.28, s * 0.48, s * 0.18, s * 0.16, s * 0.4]);
    fs(g, '#7c8398', lw);
    const c = (o && o.color) || '#ffc83d';
    for (const [dx, dy, r] of [[-0.16, -0.08, 0.1], [0.14, 0.08, 0.08], [0.18, -0.2, 0.06], [-0.2, 0.18, 0.06]]) {
      circ(g, dx * s, dy * s, r * s);
      fs(g, c, lw * 0.6);
    }
    g.restore();
  };
  A.rock = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [-s * 0.48, s * 0.3, -s * 0.36, -s * 0.16, -s * 0.04, -s * 0.36, s * 0.34, -s * 0.24, s * 0.48, s * 0.2, s * 0.14, s * 0.36]);
    fs(g, (o && o.color) || '#9aa0b2', lw);
    poly(g, [-s * 0.36, -s * 0.16, -s * 0.04, -s * 0.36, s * 0.02, -s * 0.08, -s * 0.26, s * 0.04]);
    fs(g, 'rgba(255,255,255,0.25)', 0);
    g.restore();
  };

  // ---------- mutfak ----------
  A.tomato = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    if (o && o.cut) {
      for (const dx of [-0.2, 0.2]) {
        circ(g, dx * s, s * 0.04, s * 0.26);
        fs(g, '#e8463c', lw);
        circ(g, dx * s, s * 0.04, s * 0.17);
        fs(g, '#ff8a76', 0);
      }
    } else {
      ell(g, 0, s * 0.04, s * 0.44, s * 0.38, 0);
      fs(g, '#e8463c', lw);
      starPath(g, s * 0.2, s * 0.08, 5);
      g.save();
      g.translate(0, -s * 0.3);
      starPath(g, s * 0.2, s * 0.08, 5);
      fs(g, '#3fa34d', lw * 0.7);
      g.restore();
      shine(g, -s * 0.18, -s * 0.06, s * 0.08, s * 0.05, -0.6, 0.6);
    }
    g.restore();
  };
  A.lettuce = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    if (o && o.cut) {
      for (const [dx, dy, r] of [[-0.18, 0, 0.2], [0.16, -0.08, 0.18], [0.06, 0.16, 0.18]]) {
        ell(g, dx * s, dy * s, r * s, r * s * 0.7, dx * 2);
        fs(g, '#7ed957', lw);
      }
    } else {
      circ(g, 0, 0, s * 0.42);
      fs(g, '#5fc24a', lw);
      ell(g, 0, s * 0.06, s * 0.26, s * 0.3, 0);
      fs(g, '#8fe36a', lw * 0.6);
      g.beginPath();
      g.moveTo(0, -s * 0.22);
      g.lineTo(0, s * 0.3);
      g.lineWidth = lw * 0.6;
      g.stroke();
    }
    g.restore();
  };
  A.bun = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(-s * 0.46, s * 0.14);
    g.quadraticCurveTo(-s * 0.46, -s * 0.38, 0, -s * 0.38);
    g.quadraticCurveTo(s * 0.46, -s * 0.38, s * 0.46, s * 0.14);
    g.closePath();
    fs(g, '#e8a64a', lw);
    rr(g, -s * 0.46, s * 0.14, s * 0.92, s * 0.18, s * 0.06);
    fs(g, '#f3c27a', lw);
    g.fillStyle = '#fff4e2';
    for (const [dx, dy] of [[-0.2, -0.16], [0.04, -0.24], [0.22, -0.12]]) {
      ell(g, dx * s, dy * s, s * 0.04, s * 0.025, 0.4);
      g.fill();
    }
    g.restore();
  };
  A.meat = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const st = (o && o.state) || 'raw'; // raw | cooked | burnt
    const col = st === 'raw' ? '#e86a6a' : st === 'cooked' ? '#8a4f2a' : '#2c2622';
    ell(g, 0, 0, s * 0.44, s * 0.3, 0);
    fs(g, col, lw);
    if (st === 'raw') {
      g.beginPath();
      g.moveTo(-s * 0.2, -s * 0.06);
      g.quadraticCurveTo(0, s * 0.08, s * 0.2, -s * 0.04);
      g.strokeStyle = '#ffd0c4';
      g.lineWidth = lw;
      g.stroke();
    } else if (st === 'cooked') {
      g.beginPath();
      for (const dx of [-0.2, 0, 0.2]) {
        g.moveTo(dx * s - s * 0.06, -s * 0.12);
        g.lineTo(dx * s + s * 0.06, s * 0.12);
      }
      g.strokeStyle = '#5a3018';
      g.lineWidth = lw;
      g.stroke();
    }
    g.restore();
  };
  A.cheese = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [-s * 0.46, s * 0.28, s * 0.46, s * 0.28, s * 0.46, -s * 0.06, -s * 0.46, -s * 0.3]);
    fs(g, '#ffcf3d', lw);
    g.fillStyle = '#e6a414';
    for (const [dx, dy, r] of [[-0.18, 0.08, 0.07], [0.16, 0.12, 0.06], [0.24, -0.02, 0.04]]) {
      circ(g, dx * s, dy * s, r * s);
      g.fill();
    }
    g.restore();
  };
  A.knife = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.rotate(-0.7);
    g.beginPath();
    g.moveTo(-s * 0.06, -s * 0.06);
    g.lineTo(-s * 0.06, -s * 0.5);
    g.quadraticCurveTo(s * 0.12, -s * 0.34, s * 0.08, -s * 0.06);
    g.closePath();
    fs(g, '#dfe6f2', lw);
    rr(g, -s * 0.06, -s * 0.06, s * 0.14, s * 0.4, s * 0.04);
    fs(g, '#2f3a66', lw);
    g.restore();
  };
  A.plate = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    ell(g, 0, 0, s * 0.5, s * 0.36, 0);
    fs(g, '#f6f1e8', lw);
    ell(g, 0, 0, s * 0.34, s * 0.23, 0);
    g.lineWidth = lw * 0.5;
    g.globalAlpha *= 0.4;
    g.stroke();
    g.restore();
  };
  A.pan = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, s * 0.3, -s * 0.06, s * 0.36, s * 0.12, s * 0.05);
    fs(g, '#2f3a66', lw);
    ell(g, -s * 0.04, 0, s * 0.38, s * 0.3, 0);
    fs(g, '#3c4258', lw);
    ell(g, -s * 0.04, 0, s * 0.3, s * 0.22, 0);
    fs(g, '#4c5370', 0);
    g.restore();
  };
  A.bell = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.48, s * 0.22, s * 0.96, s * 0.12, s * 0.04);
    fs(g, '#c9cfdc', lw);
    g.beginPath();
    g.moveTo(-s * 0.36, s * 0.22);
    g.quadraticCurveTo(-s * 0.36, -s * 0.3, 0, -s * 0.3);
    g.quadraticCurveTo(s * 0.36, -s * 0.3, s * 0.36, s * 0.22);
    g.closePath();
    fs(g, '#ffc83d', lw);
    circ(g, 0, -s * 0.36, s * 0.07);
    fs(g, '#ffc83d', lw * 0.7);
    shine(g, -s * 0.14, -s * 0.04, s * 0.05, s * 0.12, 0.3, 0.6);
    g.restore();
  };
  A.trash = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [-s * 0.32, -s * 0.24, s * 0.32, -s * 0.24, s * 0.26, s * 0.46, -s * 0.26, s * 0.46]);
    fs(g, '#7c8398', lw);
    rr(g, -s * 0.42, -s * 0.36, s * 0.84, s * 0.12, s * 0.04);
    fs(g, '#9aa3b8', lw);
    g.beginPath();
    for (const dx of [-0.12, 0, 0.12]) {
      g.moveTo(dx * s, -s * 0.12);
      g.lineTo(dx * s, s * 0.34);
    }
    g.lineWidth = lw * 0.7;
    g.stroke();
    g.restore();
  };
  A.book = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.4, -s * 0.44, s * 0.8, s * 0.88, s * 0.06);
    fs(g, (o && o.color) || '#3d7bff', lw);
    g.fillStyle = '#f4ecdc';
    g.fillRect(-s * 0.3, s * 0.28, s * 0.66, s * 0.1);
    g.restore();
  };
  // Tabaktaki yemek: parts = ['bun','meat',...]
  A.dish = (g, x, y, s, parts, o) => {
    const lw = begin(g, x, y, s, o);
    A.plate(g, 0, s * 0.18, s);
    const has = (k) => parts.indexOf(k) >= 0;
    if (has('bun')) {
      // burger / sandviç katmanları
      let yy = s * 0.12;
      const layer = (h, col, w) => {
        rr(g, -s * 0.34 * (w || 1), yy - h, s * 0.68 * (w || 1), h, h * 0.4);
        fs(g, col, lw * 0.8);
        yy -= h * 0.85;
      };
      layer(s * 0.1, '#f3c27a');
      if (has('meat')) layer(s * 0.1, '#8a4f2a', 1.04);
      if (has('cheese')) layer(s * 0.05, '#ffcf3d', 1.08);
      if (has('lettuce')) layer(s * 0.05, '#7ed957', 1.1);
      if (has('tomato')) layer(s * 0.05, '#e8463c', 1.0);
      g.beginPath();
      g.moveTo(-s * 0.34, yy);
      g.quadraticCurveTo(-s * 0.34, yy - s * 0.26, 0, yy - s * 0.26);
      g.quadraticCurveTo(s * 0.34, yy - s * 0.26, s * 0.34, yy);
      g.closePath();
      fs(g, '#e8a64a', lw * 0.8);
    } else {
      // salata kâsesi
      if (has('lettuce')) {
        for (const [dx, dy] of [[-0.16, 0.06], [0.14, 0.04], [0, -0.04]]) {
          ell(g, dx * s, dy * s, s * 0.16, s * 0.1, dx * 3);
          fs(g, '#7ed957', lw * 0.7);
        }
      }
      if (has('tomato')) {
        for (const [dx, dy] of [[-0.06, 0.02], [0.12, -0.04]]) {
          circ(g, dx * s, dy * s, s * 0.07);
          fs(g, '#e8463c', lw * 0.6);
        }
      }
      if (has('meat')) {
        ell(g, 0.02 * s, s * 0.08, s * 0.12, s * 0.07, 0);
        fs(g, '#8a4f2a', lw * 0.6);
      }
      if (has('cheese')) {
        rr(g, -0.2 * s, -0.02 * s, s * 0.1, s * 0.08, s * 0.02);
        fs(g, '#ffcf3d', lw * 0.6);
      }
    }
    g.restore();
  };

  // ---------- meyve ve sayma şekilleri (Beyin Fırtınası için) ----------
  A.apple = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(0, -s * 0.24);
    g.bezierCurveTo(-s * 0.2, -s * 0.38, -s * 0.5, -s * 0.3, -s * 0.44, s * 0.06);
    g.bezierCurveTo(-s * 0.4, s * 0.36, -s * 0.16, s * 0.48, 0, s * 0.4);
    g.bezierCurveTo(s * 0.16, s * 0.48, s * 0.4, s * 0.36, s * 0.44, s * 0.06);
    g.bezierCurveTo(s * 0.5, -s * 0.3, s * 0.2, -s * 0.38, 0, -s * 0.24);
    fs(g, (o && o.color) || '#e8463c', lw);
    g.beginPath();
    g.moveTo(0, -s * 0.24);
    g.lineTo(s * 0.04, -s * 0.44);
    g.lineWidth = lw * 1.2;
    g.stroke();
    ell(g, s * 0.16, -s * 0.38, s * 0.12, s * 0.06, -0.5);
    fs(g, '#3fa34d', lw * 0.7);
    shine(g, -s * 0.2, -s * 0.06, s * 0.06, s * 0.1, 0.3, 0.55);
    g.restore();
  };
  A.banana = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(-s * 0.4, -s * 0.3);
    g.quadraticCurveTo(-s * 0.3, s * 0.4, s * 0.44, s * 0.14);
    g.quadraticCurveTo(-s * 0.1, s * 0.16, -s * 0.26, -s * 0.36);
    g.closePath();
    fs(g, '#ffd84a', lw);
    g.restore();
  };
  A.carrot = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    poly(g, [-s * 0.16, -s * 0.24, s * 0.16, -s * 0.24, 0, s * 0.48]);
    fs(g, '#ff8a2a', lw);
    for (const r of [-0.4, 0, 0.4]) {
      ell(g, r * s * 0.3, -s * 0.36, s * 0.05, s * 0.14, r);
      fs(g, '#3fa34d', lw * 0.6);
    }
    g.restore();
  };
  A.cherry = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(-s * 0.18, s * 0.08);
    g.quadraticCurveTo(-s * 0.04, -s * 0.3, s * 0.06, -s * 0.44);
    g.moveTo(s * 0.2, s * 0.12);
    g.quadraticCurveTo(s * 0.1, -s * 0.2, s * 0.06, -s * 0.44);
    g.lineWidth = lw;
    g.stroke();
    circ(g, -s * 0.2, s * 0.22, s * 0.2);
    fs(g, '#d8304a', lw);
    circ(g, s * 0.2, s * 0.26, s * 0.2);
    fs(g, '#d8304a', lw);
    g.restore();
  };
  A.leaf = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(-s * 0.4, s * 0.36);
    g.quadraticCurveTo(-s * 0.4, -s * 0.4, s * 0.42, -s * 0.42);
    g.quadraticCurveTo(s * 0.36, s * 0.36, -s * 0.4, s * 0.36);
    fs(g, (o && o.color) || '#5ccf6a', lw);
    g.beginPath();
    g.moveTo(-s * 0.36, s * 0.32);
    g.lineTo(s * 0.2, -s * 0.2);
    g.lineWidth = lw * 0.7;
    g.stroke();
    g.restore();
  };
  A.flower = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    const c = (o && o.color) || '#ff6fa8';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      circ(g, Math.cos(a) * s * 0.24, Math.sin(a) * s * 0.24, s * 0.2);
      fs(g, c, lw);
    }
    circ(g, 0, 0, s * 0.16);
    fs(g, '#ffc83d', lw);
    g.restore();
  };
  A.wing = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    g.beginPath();
    g.moveTo(-s * 0.4, s * 0.2);
    g.quadraticCurveTo(-s * 0.3, -s * 0.44, s * 0.44, -s * 0.36);
    g.quadraticCurveTo(s * 0.2, -s * 0.1, s * 0.36, -s * 0.04);
    g.quadraticCurveTo(s * 0.1, s * 0.1, s * 0.24, s * 0.18);
    g.quadraticCurveTo(-s * 0.1, s * 0.3, -s * 0.4, s * 0.2);
    fs(g, '#fff4e2', lw);
    g.restore();
  };
  A.hand = (g, x, y, s, o) => {
    // iki el (iş birliği işareti)
    const lw = begin(g, x, y, s, o);
    for (const d of [-1, 1]) {
      g.save();
      g.scale(d, 1);
      rr(g, -s * 0.46, -s * 0.12, s * 0.42, s * 0.28, s * 0.12);
      fs(g, d < 0 ? '#ffc83d' : '#ff9a6a', lw);
      g.restore();
    }
    g.restore();
  };
  A.vault = (g, x, y, s, o) => {
    const lw = begin(g, x, y, s, o);
    rr(g, -s * 0.46, -s * 0.42, s * 0.92, s * 0.84, s * 0.08);
    fs(g, '#7c8398', lw);
    circ(g, 0, 0, s * 0.24);
    fs(g, o && o.open ? '#ffc83d' : '#5a6178', lw);
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + ((o && o.t) || 0);
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2);
    }
    g.lineWidth = lw;
    g.stroke();
    g.restore();
  };

  // Emoji yerine kullanılacak eşya eşlemesi (eski çağrılar için)
  const ALIAS = {
    '💣': 'bomb', '🛡️': 'shield', '🛡': 'shield', '🔥': 'flame', '👟': 'boot', '⚠️': 'warning', '⚠': 'warning', '💀': 'skull', '🏆': 'trophy',
    '❤️': 'heart', '❤': 'heart', '🪙': 'coin', '🌟': 'star', '⭐': 'star', '🪽': 'wing', '💎': 'gem', '🧰': 'chest', '🌙': 'moon', '☀️': 'sun', '☀': 'sun',
    '🗡️': 'sword', '🗡': 'sword', '💰': 'bag', '🏛️': 'vault', '🏛': 'vault', '🤝': 'hand', '🔪': 'knife', '🍔': 'burger', '🧀': 'cheese', '🥬': 'lettuce',
    '🥪': 'sandwich', '🥩': 'meat', '🥗': 'salad', '🛎️': 'bell', '🛎': 'bell', '🗑️': 'trash', '🗑': 'trash', '📖': 'book', '🍽️': 'plate', '🍽': 'plate',
    '🍳': 'pan', '🍞': 'bun', '🍅': 'tomato', '🍄': 'mushroom', '⚡': 'bolt', '💥': 'burst', '🏁': 'flag', '🎵': 'note', '⚽': 'ball', '💦': 'drop',
    '⛏️': 'pickaxe', '⛏': 'pickaxe', '🧱': 'brick', '🍎': 'apple', '🍌': 'banana', '🥕': 'carrot', '🍒': 'cherry', '👑': 'crown', '🗝️': 'key', '🔑': 'key',
    '✉️': 'letter', '🧪': 'potion', '🐟': 'fish', '🐚': 'shell', '📦': 'crate', '🪨': 'rock', '🕯️': 'torch', '🧭': 'compass', '🗺️': 'map',
  };
  A.ALIAS = ALIAS;
  A.has = (k) => !!(A[k] || A[ALIAS[k]]);
  A.burger = (g, x, y, s, o) => A.dish(g, x, y, s, ['bun', 'meat', 'lettuce', 'tomato'], o);
  A.sandwich = (g, x, y, s, o) => A.dish(g, x, y, s, ['bun', 'cheese', 'tomato'], o);
  A.salad = (g, x, y, s, o) => A.dish(g, x, y, s, ['lettuce', 'tomato'], o);
  // Genel çizim: ad ya da eski emoji
  A.draw = (g, name, x, y, s, o) => {
    const k = A[name] ? name : ALIAS[name];
    const fn = k && A[k];
    if (typeof fn === 'function' && k !== 'draw' && k !== 'dish' && k !== 'has') {
      fn(g, x, y, s, o);
      return true;
    }
    return false;
  };
})();
