/* Fred Party - Fred Games açılış animasyonu, logo ve menü arka planı (canvas) */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio;
  const W = FG.W, H = FG.H;
  const INK = '#1b1e2e', CREAM = '#f4ecdc', SUN = '#ffc83d';

  // ---------- Logo: koyu rozet, krem F, oyun kolu tuşları gibi dizilmiş dört renkli nokta ----------
  const TAU = Math.PI * 2;
  const DOTS = ['#ffc12e', '#ff5b4a', '#22b573', '#3d7bff']; // üst, sağ, alt, sol
  const DOT_C = [148, 138], DOT_D = 19, DOT_R = 9.5;
  const DOT_POS = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => [DOT_C[0] + x * DOT_D, DOT_C[1] + y * DOT_D]);
  FG.LOGO_SVG = '<svg viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="fgb" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#2b3152"/><stop offset="1" stop-color="#14172a"/></linearGradient></defs>' +
    '<rect x="10" y="10" width="180" height="180" rx="54" fill="url(#fgb)"/>' +
    '<rect x="11.5" y="11.5" width="177" height="177" rx="52.5" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="3"/>' +
    '<g fill="' + CREAM + '"><rect x="50" y="44" width="34" height="112" rx="9"/><rect x="50" y="44" width="94" height="32" rx="9"/><rect x="50" y="90" width="70" height="29" rx="9"/></g>' +
    DOT_POS.map(([x, y], i) => '<circle cx="' + x + '" cy="' + y + '" r="' + DOT_R + '" fill="' + DOTS[i] + '"/>').join('') + '</svg>';
  const squircle = (g) => FX.rr(g, 10, 10, 180, 180, 54);
  // st: badge, stem, top, mid (0..1 çizim ilerlemesi), noDots, shine (-0.3..1.3 parıltı konumu)
  FG.drawMark = function (g, x, y, size, st) {
    st = st || {};
    const v = (k) => (st[k] == null ? 1 : st[k]);
    const badge = v('badge'), stem = v('stem'), top = v('top'), mid = v('mid');
    g.save();
    g.translate(x, y);
    g.scale(size / 200, size / 200);
    g.translate(-100, -100);
    if (badge > 0) {
      g.save();
      g.translate(100, 100);
      g.scale(badge, badge);
      g.translate(-100, -100);
      g.fillStyle = 'rgba(0,0,0,0.4)';
      FX.rr(g, 12, 20, 180, 180, 54);
      g.fill();
      const gr = g.createLinearGradient(0, 10, 0, 190);
      gr.addColorStop(0, '#2b3152');
      gr.addColorStop(1, '#14172a');
      squircle(g);
      g.fillStyle = gr;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(255,255,255,0.12)';
      FX.rr(g, 11.5, 11.5, 177, 177, 52.5);
      g.stroke();
      g.restore();
    }
    g.fillStyle = CREAM;
    if (stem > 0) { const h = 112 * stem; FX.rr(g, 50, 156 - h, 34, h, Math.min(9, h / 2)); g.fill(); }
    if (top > 0) { FX.rr(g, 50, 44, 34 + 60 * top, 32, 9); g.fill(); }
    if (mid > 0) { FX.rr(g, 50, 90, 34 + 36 * mid, 29, 9); g.fill(); }
    if (!st.noDots) for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(DOT_POS[i][0], DOT_POS[i][1], DOT_R, 0, TAU);
      g.fillStyle = DOTS[i];
      g.fill();
    }
    if (st.shine != null && st.shine > -0.3 && st.shine < 1.3) {
      g.save();
      squircle(g);
      g.clip();
      g.translate(-40 + st.shine * 280, 100);
      g.rotate(0.42);
      const lg = g.createLinearGradient(-34, 0, 34, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(255,255,255,0.2)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg;
      g.fillRect(-34, -220, 68, 440);
      g.restore();
    }
    g.restore();
  };
  FG.drawLogo = (g, x, y, size) => FG.drawMark(g, x, y, size);
  // yazı: FRED krem, GAMES sarı; harf aralıklı
  const WORD = [['F', CREAM], ['R', CREAM], ['E', CREAM], ['D', CREAM], [' ', null], ['G', SUN], ['A', SUN], ['M', SUN], ['E', SUN], ['S', SUN]];
  function wordLayout(g, size) {
    g.font = FX.font(size);
    const track = size * 0.05;
    let w = 0;
    const xs = WORD.map(([ch]) => { const cw = ch === ' ' ? size * 0.28 : g.measureText(ch).width; const x = w; w += cw + track; return [x, cw]; });
    return { xs, w: w - track };
  }

  // ---------- Açılış: siyah ekrandan logo ----------
  const Intro = (FG.Intro = { t: 0, tasks: [], taskN: 1, done: false, finished: null, label: '' });
  const ease = U.ease, cl = (x) => U.clamp(x, 0, 1);
  const seg = (t, a, d) => cl((t - a) / d);
  Intro.start = function (onDone) {
    Intro.t = 0;
    Intro.done = false;
    Intro.finished = onDone;
    Intro.outT = 0;
    Intro.prog = 0;
    // gerçek yükleme işleri: sesler, karakter portreleri, oyun kapakları, yazı tipi
    const tasks = [];
    A.buildTasks().forEach((f) => tasks.push({ f, label: 'Sesler hazırlanıyor' }));
    const S = FG.State;
    for (let i = 0; i < 4; i++) {
      const prof = S.profiles[i];
      const look = prof && prof.look ? { sp: prof.look.sp, hat: prof.look.hat, color: prof.color || S.COLORS[i].c } : Object.assign(FG.Char.defaultLook(i), { color: S.COLORS[i].c });
      tasks.push({ f: () => { FG.Char.portrait(look, 112); FG.Char.portrait(look, 64); }, label: 'Karakterler hazırlanıyor' });
    }
    if (FG.Covers) FG.Games.list.forEach((d) => tasks.push({ f: () => FG.Covers.cache(d), label: 'Oyun kapakları çiziliyor' }));
    tasks.push({ f: () => { const c = document.createElement('canvas').getContext('2d'); c.font = FX.font(40); c.fillText('Fred', 0, 0); }, label: 'Yazı tipleri yükleniyor' });
    Intro.tasks = tasks;
    Intro.taskN = tasks.length || 1;
    Intro.label = tasks.length ? tasks[0].label : '';
    A.play('logo');
  };
  Intro.skip = function () {
    if (Intro.t > 0.8 && !Intro.outT) {
      while (Intro.tasks.length) Intro.tasks.shift().f();
      Intro.outT = 0.001;
    }
  };
  Intro.update = function (dt) {
    Intro.t += dt;
    if (Intro.t > 2.6) {
      // ağır işler logo oturduktan sonra, kare başına 7 ms
      const t0 = performance.now();
      while (Intro.tasks.length && performance.now() - t0 < 7) {
        const k = Intro.tasks.shift();
        Intro.label = k.label;
        k.f();
      }
    }
    const timeP = cl((Intro.t - 2.9) / 1.5);
    const taskP = 1 - Intro.tasks.length / Intro.taskN;
    Intro.prog = Math.min(timeP, taskP);
    if (Intro.prog >= 1 && !Intro.outT && Intro.t > 4.6) Intro.outT = 0.001;
    if (Intro.outT) {
      Intro.outT += dt;
      if (Intro.outT > 0.62 && !Intro.done) {
        Intro.done = true;
        FG.blackout(0.8);
        if (Intro.finished) Intro.finished();
      }
    }
  };
  Intro.draw = function (g) {
    const t = Intro.t;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2 - 40, MS = 190, k = MS / 200;
    // logonun arkasında yavaşça beliren koyu lacivert ışık
    const bgA = seg(t, 0.9, 1.6);
    if (bgA > 0) {
      const gr = g.createRadialGradient(cx, cy, 40, cx, cy, 980);
      gr.addColorStop(0, 'rgba(32,38,72,' + 0.9 * bgA + ')');
      gr.addColorStop(0.55, 'rgba(16,19,38,' + 0.6 * bgA + ')');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    }
    // yerleşim: rozet ortadan sola kayar, yazı sağında belirir
    const WS = 104, gap = 46;
    const lay = wordLayout(g, WS);
    const TW = MS + gap + lay.w;
    const finalX = cx - TW / 2 + MS / 2;
    const slide = ease.inOutCubic(seg(t, 1.95, 0.6));
    const mx = U.lerp(cx, finalX, slide);
    const out = Intro.outT ? cl(Intro.outT / 0.55) : 0;
    const zoom = 1 + ease.inCubic(out) * 0.04;
    g.save();
    g.translate(cx, cy);
    g.scale(zoom, zoom);
    g.translate(-cx, -cy);
    // 1) dört nokta karanlıkta tek tek yanar
    const move = ease.inOutCubic(seg(t, 1.12, 0.5));
    const badge = ease.outBack(seg(t, 1.12, 0.45));
    const st = { badge, stem: ease.outCubic(seg(t, 1.42, 0.26)), top: ease.outCubic(seg(t, 1.6, 0.22)), mid: ease.outCubic(seg(t, 1.7, 0.22)), noDots: true, shine: t > 2.0 ? (t - 2.0) / 0.6 : null };
    if (badge > 0) FG.drawMark(g, mx, cy, MS, st);
    for (let i = 0; i < 4; i++) {
      const on = seg(t, 0.5 + i * 0.13, 0.22);
      if (on <= 0) continue;
      const big = 2.7;
      const sx = cx + (DOT_POS[i][0] - DOT_C[0]) * k * big, sy = cy + (DOT_POS[i][1] - DOT_C[1]) * k * big;
      const fx = mx + (DOT_POS[i][0] - 100) * k, fy = cy + (DOT_POS[i][1] - 100) * k;
      const x = U.lerp(sx, fx, move), y = U.lerp(sy, fy, move);
      const r = DOT_R * k * U.lerp(1.9, 1, move) * ease.outBack(on);
      // parlama: yanınca güçlü, sonra söner
      const gl = (1 - seg(t, 0.62 + i * 0.13, 0.9)) * (1 - move * 0.6);
      if (gl > 0.01) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        const rg = g.createRadialGradient(x, y, 0, x, y, r * 6);
        rg.addColorStop(0, U.rgba(DOTS[i], 0.55 * gl));
        rg.addColorStop(1, U.rgba(DOTS[i], 0));
        g.fillStyle = rg;
        g.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
        g.restore();
      }
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fillStyle = DOTS[i];
      g.fill();
    }
    // 2) yazı: harfler bir çizginin altından yükselir
    if (t > 2.05) {
      const tx = cx - TW / 2 + MS + gap;
      g.save();
      g.beginPath();
      g.rect(tx - 20, cy - WS * 0.75, lay.w + 40, WS * 1.32);
      g.clip();
      g.font = FX.font(WS);
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      WORD.forEach(([ch, col], i) => {
        if (!col) return;
        const e = ease.outCubic(seg(t, 2.1 + i * 0.035, 0.45));
        if (e <= 0) return;
        g.globalAlpha = Math.min(1, e * 1.4);
        g.fillStyle = col;
        g.fillText(ch, tx + lay.xs[i][0], cy + 4 + (1 - e) * WS * 1.05);
      });
      g.restore();
      // altında ince çizgi ve "sunar"
      const sl = ease.outCubic(seg(t, 2.55, 0.5));
      if (sl > 0) {
        g.fillStyle = 'rgba(244,236,220,' + 0.18 * sl + ')';
        g.fillRect(tx, cy + WS * 0.62, lay.w * sl, 2);
        g.globalAlpha = sl;
        FX.text(g, 's u n a r', tx + lay.w, cy + WS * 0.62 + 30, 22, 'rgba(244,236,220,0.55)', { align: 'right', body: true, weight: 600, shadow: false });
        g.globalAlpha = 1;
      }
    }
    g.restore();
    // 3) yükleme: ince çizgi
    const bt = seg(t, 2.9, 0.35);
    if (bt > 0) {
      g.globalAlpha = bt * (1 - out);
      const bw = 420, bx = cx - bw / 2, by = H - 150;
      g.fillStyle = 'rgba(244,236,220,0.1)';
      g.fillRect(bx, by, bw, 3);
      g.fillStyle = SUN;
      g.fillRect(bx, by, bw * (Intro.prog || 0), 3);
      const msg = (Intro.prog || 0) >= 1 ? 'Hazır' : Intro.tasks.length ? Intro.label || 'Yükleniyor' : 'Neredeyse hazır';
      FX.text(g, msg, bx, by + 30, 19, 'rgba(244,236,220,0.5)', { align: 'left', body: true, weight: 600, shadow: false });
      FX.text(g, Math.round((Intro.prog || 0) * 100) + '%', bx + bw, by + 30, 19, 'rgba(244,236,220,0.7)', { align: 'right', body: true, weight: 700, shadow: false });
      g.globalAlpha = 1;
    }
    // çıkış: siyaha kararır
    if (out > 0) {
      g.fillStyle = 'rgba(0,0,0,' + ease.inCubic(out) + ')';
      g.fillRect(0, 0, W, H);
    }
  };
  // Ekranı siyahtan açar (menüye geçişte)
  FG.blackout = function (dur) {
    let el = document.getElementById('blackout');
    if (!el) {
      el = document.createElement('div');
      el.id = 'blackout';
      document.body.appendChild(el);
    }
    el.style.transition = 'none';
    el.style.opacity = '1';
    void el.offsetWidth;
    el.style.transition = 'opacity ' + (dur || 0.8) + 's ease';
    el.style.opacity = '0';
  };

  // ---------- Menü arka planı ----------
  const BG = (FG.MenuBG = { t: 0, items: [], scene: 'plain', chars: [] });
  let pat = null;
  BG.pattern = function (g, a, off) {
    if (!pat) {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      const cg = c.getContext('2d');
      cg.fillStyle = '#f4ecdc';
      cg.beginPath();
      cg.arc(24, 24, 1.8, 0, Math.PI * 2);
      cg.fill();
      pat = g.createPattern(c, 'repeat');
    }
    g.save();
    g.globalAlpha = a;
    g.translate(off % 48, (off * 0.6) % 48);
    g.fillStyle = pat;
    g.fillRect(-48, -48, W + 96, H + 96);
    g.restore();
  };
  const SHAPES = ['c', 't', 'r', 'p', 'w'];
  const COLS = ['#ff5b4a', '#3d7bff', '#22b573', '#ffc12e', '#b45ce0', '#ff8a2a', '#2ec4e6'];
  BG.init = function () {
    BG.items = [];
    for (let i = 0; i < 22; i++) {
      BG.items.push({ k: SHAPES[i % SHAPES.length], c: COLS[i % COLS.length], x: U.rand(0, W), y: U.rand(0, H), s: U.rand(22, 54), vy: U.rand(-16, -6), vx: U.rand(-5, 5), r: U.rand(0, 6), vr: U.rand(-0.3, 0.3), a: U.rand(0.1, 0.2) });
    }
  };
  function shape(g, it) {
    g.save();
    g.translate(it.x, it.y);
    g.rotate(it.r);
    g.globalAlpha = it.a;
    g.strokeStyle = it.c;
    g.fillStyle = it.c;
    g.lineWidth = it.s * 0.18;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const s = it.s;
    g.beginPath();
    if (it.k === 'c') {
      g.arc(0, 0, s * 0.45, 0, Math.PI * 2);
      g.stroke();
    } else if (it.k === 't') {
      g.moveTo(0, -s * 0.5);
      g.lineTo(s * 0.45, s * 0.35);
      g.lineTo(-s * 0.45, s * 0.35);
      g.closePath();
      g.stroke();
    } else if (it.k === 'r') {
      FX.rr(g, -s * 0.4, -s * 0.4, s * 0.8, s * 0.8, s * 0.14);
      g.stroke();
    } else if (it.k === 'p') {
      g.moveTo(-s * 0.4, 0);
      g.lineTo(s * 0.4, 0);
      g.moveTo(0, -s * 0.4);
      g.lineTo(0, s * 0.4);
      g.stroke();
    } else {
      g.moveTo(-s * 0.5, 0);
      g.quadraticCurveTo(-s * 0.25, -s * 0.35, 0, 0);
      g.quadraticCurveTo(s * 0.25, s * 0.35, s * 0.5, 0);
      g.stroke();
    }
    g.restore();
  }
  // Ana menüdeki karakter sahnesi
  function titleScene(g, t) {
    const S = FG.State;
    let looks = S.active().map((p) => FG.Char.lookOf(p));
    if (!looks.length) {
      looks = [0, 1, 2, 3].map((i) => {
        const pr = S.profiles[i];
        if (pr && pr.look) return { sp: pr.look.sp, hat: pr.look.hat, color: pr.color || S.COLORS[i].c };
        return Object.assign(FG.Char.defaultLook(i), { color: S.COLORS[i].c });
      });
    }
    const cx = 1350, gy = 820;
    // zemin adası
    g.save();
    g.beginPath();
    g.ellipse(cx, gy + 16, 470, 70, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fill();
    g.beginPath();
    g.ellipse(cx, gy, 460, 66, 0, 0, Math.PI * 2);
    g.fillStyle = '#2b3150';
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = INK;
    g.stroke();
    g.beginPath();
    g.ellipse(cx, gy - 6, 430, 52, 0, 0, Math.PI * 2);
    g.fillStyle = '#343b60';
    g.fill();
    g.restore();
    const n = looks.length;
    const gap = n > 3 ? 210 : 240;
    looks.forEach((lk, i) => {
      const x = cx + (i - (n - 1) / 2) * gap;
      const ph = t * 1.1 + i * 1.7;
      const hop = Math.max(0, Math.sin(ph * 2.2)) > 0.985 ? 0 : 0;
      const jumpCycle = (t + i * 2.3) % 7;
      const jy = jumpCycle < 0.5 ? Math.sin((jumpCycle / 0.5) * Math.PI) * 50 : 0;
      const waving = ((t + i * 3.1) % 9) < 1.4;
      const sq = jumpCycle < 0.08 ? 0.85 : jumpCycle > 0.45 && jumpCycle < 0.55 ? 0.9 : 1;
      FG.Char.draw(g, x, gy - 4 - jy - hop, 250, lk, { t: t + i, wave: waving, expr: waving || jy > 0 ? 'happy' : 'idle', squash: sq, seed: i * 1.3, noShadow: jy > 0 });
      if (jy > 0) {
        g.beginPath();
        g.ellipse(x, gy - 4, 60 * (1 - jy / 120), 16 * (1 - jy / 120), 0, 0, Math.PI * 2);
        g.fillStyle = 'rgba(10,12,24,0.25)';
        g.fill();
      }
    });
  }
  BG.draw = function (g, dt) {
    BG.t += dt;
    const t = BG.t;
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#191d33');
    grd.addColorStop(1, '#11142a');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    BG.pattern(g, 0.06, t * 8);
    for (const it of BG.items) {
      it.y += it.vy * dt;
      it.x += it.vx * dt;
      it.r += it.vr * dt;
      if (it.y < -80) { it.y = H + 80; it.x = U.rand(0, W); }
      if (it.x < -80) it.x = W + 80;
      if (it.x > W + 80) it.x = -80;
      shape(g, it);
    }
    if (BG.scene === 'title') titleScene(g, t);
    FX.vignette(g, 0.45);
  };
})();
