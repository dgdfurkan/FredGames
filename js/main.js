/* Fred Party - başlatma, ekran ölçekleme ve ana döngü */
(function () {
  'use strict';
  const FG = window.FG;
  const cv = document.getElementById('cv');
  const g = cv.getContext('2d');
  const stage = document.getElementById('stage');
  FG.g = g;
  FG.cv = cv;
  const view = (FG.view = { scale: 1, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0 });

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w * dpr > 2560) dpr = 2560 / w;
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    const s = Math.min(w / FG.W, h / FG.H);
    view.scale = s;
    view.ox = (w - FG.W * s) / 2;
    view.oy = (h - FG.H * s) / 2;
    view.dpr = dpr;
    view.cw = w;
    view.ch = h;
    stage.style.transform = 'translate(' + view.ox + 'px,' + view.oy + 'px) scale(' + s + ')';
    const gl = document.getElementById('gl');
    gl.width = cv.width;
    gl.height = cv.height;
    if (FG.onResize) FG.onResize();
  }
  window.addEventListener('resize', resize);
  resize();

  // save/restore derinliğini izle: yarıda kalan bir kare (hata vb.) sonraki karelere kırpma bırakmasın
  let depth = 0;
  const save0 = g.save.bind(g), restore0 = g.restore.bind(g);
  g.save = () => { depth++; save0(); };
  g.restore = () => { if (depth > 0) { depth--; restore0(); } };
  FG.beginDraw = (transparent) => {
    while (depth > 0) g.restore();
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (transparent) g.clearRect(0, 0, cv.width, cv.height);
    else {
      g.fillStyle = '#000';
      g.fillRect(0, 0, cv.width, cv.height);
    }
    const k = view.scale * view.dpr;
    g.setTransform(k, 0, 0, k, view.ox * view.dpr, view.oy * view.dpr);
    g.save();
    g.beginPath();
    g.rect(0, 0, FG.W, FG.H);
    g.clip();
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  };
  FG.endDraw = () => {
    g.restore();
  };
  // Mantıksal dikdörtgeni WebGL piksel dikdörtgenine çevirir (alt-sol orijin)
  FG.toPixels = (r) => {
    const k = view.scale * view.dpr;
    const x = Math.round(view.ox * view.dpr + r.x * k);
    const yTop = Math.round(view.oy * view.dpr + r.y * k);
    const w = Math.round(r.w * k), h = Math.round(r.h * k);
    return { x, y: cv.height - yTop - h, w, h };
  };

  // fare imlecini boştayken gizle
  let curT = null;
  window.addEventListener('mousemove', () => {
    document.body.classList.remove('nocursor');
    clearTimeout(curT);
    curT = setTimeout(() => document.body.classList.add('nocursor'), 2500);
  });

  FG.State.load();
  FG.MenuBG.init();
  if (FG.Phone) FG.Phone.boot();

  FG.tick = function (dt) {
    try {
      FG.Input.update(dt);
      if (FG.Runner.active) FG.Runner.frame(dt);
      else {
        FG.UI.update(dt);
        FG.FX.update(dt);
        if (!FG.Runner.active) {
          FG.beginDraw(false);
          if (FG.UI.canvasMode === 'intro') FG.Intro.draw(g);
          else if (FG.UI.canvasMode === 'black') {
            g.fillStyle = '#000';
            g.fillRect(0, 0, FG.W, FG.H);
          } else {
            FG.MenuBG.draw(g, dt);
            FG.FX.draw(g);
          }
          FG.endDraw();
        }
      }
    } catch (e) {
      console.error(e);
      FG.lastError = e;
    }
  };
  // Test için: oyunu zaman uyumlu olarak ilerletir, fn(t, i) her karede çağrılır
  FG.simulate = function (seconds, fn, dt) {
    dt = dt || 1 / 60;
    const n = Math.round(seconds / dt);
    for (let i = 0; i < n; i++) {
      if (fn) fn(i * dt, i);
      FG.tick(dt);
    }
    return n;
  };
  let last = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
    last = ts;
    FG.tick(dt);
    requestAnimationFrame(frame);
  }

  // Geliştirici kısayolları: ?dev=1 açılışı atlar, ?game=id&p=4 sanal oyuncularla oyunu açar
  const qs = new URLSearchParams(location.search);
  FG.devStart = function (gameId, n, mode) {
    const S = FG.State;
    S.players = [null, null, null, null];
    for (let i = 0; i < (n || 4); i++) {
      const v = FG.Input.virtual('v' + i);
      const p = S.join(v.id);
      p.gender = i % 2 ? 'k' : 'e';
    }
    S.mode = mode || 'ffa';
    FG.UI.canvasMode = 'menu';
    const def = FG.Games.get(gameId);
    if (def) FG.Runner.start(def, true);
  };
  if (qs.get('shot') || qs.get('test')) {
    // geliştirici aracı: dev/devtools.js yüklenip senaryo çalıştırılır
    FG.UI.canvasMode = 'menu';
    const sc = document.createElement('script');
    sc.src = 'dev/devtools.js?v=' + Date.now();
    sc.onload = () => {
      try {
        if (qs.get('shot')) FG.Dev.shot(qs.get('shot'));
        else {
          const ids = qs.get('ids') ? qs.get('ids').split(',') : null;
          const res = FG.Dev.runAll(+qs.get('test') || 20, ids);
          FG.Dev.report(res);
        }
      } catch (e) {
        console.error(e);
        FG.Dev && FG.Dev.report({ fatal: String(e && e.stack) });
      }
    };
    document.head.appendChild(sc);
  } else if (qs.get('game')) {
    FG.UI.canvasMode = 'menu';
    FG.devStart(qs.get('game'), +qs.get('p') || 4, qs.get('mode') || 'ffa');
  } else if (qs.get('dev')) {
    FG.UI.canvasMode = 'menu';
    FG.UI.show('title');
  } else FG.UI.show('boot');
  requestAnimationFrame(frame);
})();
