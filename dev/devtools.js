/* Fred Party - geliştirici araçları: botlar, ekran senaryoları, toplu oyun testi.
   Yalnızca adreste ?shot=... ya da ?test=... varsa yüklenir; oyuncular görmez. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, I = FG.Input, S = FG.State;
  const D = (FG.Dev = {});

  // ---------- Botlar: sanal kollara rastgele ama "makul" giriş ----------
  const brains = {};
  D.botStep = function (dt) {
    for (const c of I.devs.values()) {
      if (c.type !== 'virtual') continue;
      const b = brains[c.id] || (brains[c.id] = { t: 0, x: 0, y: 0, a: 0, b: 0, hold: 0 });
      b.t -= dt;
      if (b.t <= 0) {
        b.t = U.rand(0.25, 0.9);
        const ang = Math.random() * Math.PI * 2;
        const go = Math.random() < 0.85;
        b.x = go ? Math.cos(ang) : 0;
        b.y = go ? Math.sin(ang) : 0;
        b.hold = Math.random() < 0.25 ? U.rand(0.3, 1.2) : 0;
      }
      b.hold -= dt;
      const v = c.vin;
      v.x = b.x;
      v.y = b.y;
      v.rx = Math.sin(performance.now() / 700 + c.id.length) * 0.6;
      v.ry = 0;
      v.a = Math.random() < 0.18;
      v.b = b.hold > 0 || Math.random() < 0.06;
      v.bx = Math.random() < 0.04;
      v.by = Math.random() < 0.04;
      v.r = Math.random() < 0.05;
      v.l = Math.random() < 0.03;
    }
  };

  function setupPlayers(n, mode) {
    S.players = [null, null, null, null];
    const sp = ['fox', 'panda', 'frog', 'bunny'], hats = ['cap', 'bow', 'phones', 'crown'];
    const names = ['Deniz', 'Ece', 'Mert', 'Zeynep'];
    for (let i = 0; i < n; i++) {
      const v = I.virtual('v' + i);
      const p = S.join(v.id);
      p.gender = i % 2 ? 'k' : 'e';
      p.name = names[i];
      p.look = { sp: sp[i], hat: hats[i] };
    }
    S.mode = mode || 'ffa';
  }
  D.setupPlayers = setupPlayers;

  // Kare süresi ölçümü ile oyun çalıştırma (zaman uyumlu)
  D.runGame = function (id, n, mode, secs, len) {
    setupPlayers(n, mode);
    const def = FG.Games.get(id);
    if (len) S.setLen(def, len);
    FG.lastError = null;
    FG.UI.canvasMode = 'menu';
    FG.Runner.start(def, true);
    const dt = 1 / 60;
    const frames = Math.round(secs / dt);
    let worst = 0, sum = 0, slow = 0;
    const errs = [];
    for (let i = 0; i < frames; i++) {
      D.botStep(dt);
      const t0 = performance.now();
      FG.tick(dt);
      const ms = performance.now() - t0;
      sum += ms;
      if (ms > worst) worst = ms;
      if (ms > 12) slow++;
      if (FG.lastError) {
        errs.push(String(FG.lastError && FG.lastError.stack || FG.lastError).split('\n').slice(0, 3).join(' | '));
        FG.lastError = null;
        if (errs.length > 3) break;
      }
      if (!FG.Runner.active) break;
    }
    const state = FG.Runner.state;
    const ended = !FG.Runner.active || state === 'ending';
    if (FG.Runner.active) FG.Runner.quit();
    return { id, n, mode, len: len || '', avg: +(sum / frames).toFixed(2), worst: +worst.toFixed(1), slow, ended, errs };
  };

  D.runAll = function (secs, ids) {
    const out = [];
    const list = ids || FG.Games.list.map((d) => d.id);
    for (const id of list) {
      const def = FG.Games.get(id);
      for (const n of [1, 2, 3, 4]) {
        if (n < (def.minPlayers || 1)) continue;
        const modes = n >= 2 ? ['ffa', 'couples', 'gender'] : ['ffa'];
        for (const m of modes) out.push(D.runGame(id, n, m, secs));
      }
    }
    return out;
  };

  // ---------- Ekran senaryoları (headless ekran görüntüsü için) ----------
  D.shot = function (name) {
    const [scr, arg, arg2] = name.split(':');
    const css = document.createElement('style');
    css.textContent = '*{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}';
    document.head.appendChild(css);
    FG.UI.canvasMode = 'menu';
    const n = +(new URLSearchParams(location.search).get('p') || 4);
    const mode = new URLSearchParams(location.search).get('mode') || 'ffa';
    if (scr === 'intro') {
      FG.UI.show('intro');
      FG.simulate(+arg || 2.5);
      return;
    }
    if (scr === 'puzart') {
      FG.UI.show('title');
      FG.simulate(0.2);
      const cv = document.createElement('canvas');
      cv.width = 1920; cv.height = 1080;
      cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;background:#111';
      document.body.appendChild(cv);
      const g = cv.getContext('2d');
      for (let k = 0; k < FG.PuzzleArt.count; k++) g.drawImage(FG.PuzzleArt.make(k, 11 + k), 20 + k * 315, 300, 300, 300);
      return;
    }
    if (scr === 'kflow') {
      try { D.report(D.kitchenFlow()); } catch (e) { D.report({ fatal: String(e && e.stack) }); }
      return;
    }
    if (scr === 'title') {
      setupPlayers(0);
      FG.UI.show('title');
      FG.simulate(0.5);
      return;
    }
    if (scr === 'lobby') {
      S.players = [null, null, null, null];
      const k0 = S.join('kb0');
      k0.name = 'Deniz';
      const k1 = S.join('kb1');
      k1.look = { sp: 'panda', hat: 'bow' };
      k1.name = 'Ece';
      k1.ready = false;
      if (n > 2) {
        const v = I.virtual('v2');
        const p = S.join(v.id);
        p.look = { sp: 'frog', hat: 'phones' };
        p.name = 'Mert';
      }
      FG.UI.show('lobby');
      if (n > 2) S.players[2].ready = true;
      if (arg === 'osk') S.players[1].osk = { r: 1, c: 3, buf: 'EC' };
      FG.UI.screens.lobby.renderAll();
      FG.simulate(0.6);
      return;
    }
    setupPlayers(n, mode);
    if (scr === 'mode' || scr === 'games' || scr === 'standings' || scr === 'settings' || scr === 'controls' || scr === 'pairs' || scr === 'keys' || scr === 'phones') {
      S.standings = [7, 4, 9, 2];
      FG.UI.show(scr);
      FG.simulate(0.4);
      return;
    }
    const def = FG.Games.get(arg);
    if (scr === 'howto') {
      FG.Runner.start(def);
      FG.Runner.ready = { 1: true };
      FG.UI.howtoReady(FG.Runner.ready);
      FG.simulate(0.8);
      return;
    }
    if (scr === 'game' || scr === 'pause') {
      FG.Runner.start(def, true);
      const secs = +arg2 || 8;
      const stage = new URLSearchParams(location.search).get('stage');
      if (stage && FG.Runner.game && FG.Runner.game.devStage) {
        for (let i = 0; i < 60 && FG.Runner.state !== 'play'; i++) FG.simulate(0.1);
        FG.simulate(0.6);
        FG.Runner.game.devStage(stage);
        FG.simulate(secs);
      } else FG.simulate(secs, (t) => D.botStep(1 / 60));
      if (scr === 'pause') FG.Runner.pause();
      FG.simulate(0.1);
      return;
    }
    if (scr === 'results') {
      FG.Runner.start(def, true);
      FG.simulate(4, () => D.botStep(1 / 60));
      FG.Runner.finish({ scores: { 0: 12, 1: 30, 2: 7, 3: 19 }, display: { 0: '12 puan', 1: '30 puan', 2: '7 puan', 3: '19 puan' } });
      FG.simulate(2.2);
      return;
    }
  };

  // ---------- Mutfak Kaosu: uçtan uca akış testi ----------
  D.kitchenFlow = function () {
    setupPlayers(2, 'ffa');
    const def = FG.Games.get('kitchen');
    FG.lastError = null;
    FG.Runner.start(def, true);
    FG.simulate(3.6);
    const g = FG.Runner.game;
    const log = [];
    const ok = (name, cond, extra) => log.push({ name, ok: !!cond, extra: extra == null ? undefined : extra });
    const TS = 72, OX = 24, OY = 132;
    const tc = (t) => OX + (t + 0.5) * TS, tr = (t) => OY + (t + 0.5) * TS;
    // hedef karoya bakacak şekilde komşu karoya ışınla
    const face = (o, tx, ty, dir) => {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
      o.x = tc(tx - d[0]); o.y = tr(ty - d[1]); o.fx = d[0]; o.fy = d[1]; o.anim.dir = dir; o.changeT = 0;
    };
    const work = (o, secs) => { for (let i = 0; i < secs * 60; i++) g.work(o, 1 / 60); };
    g.phase = 'service'; g.spawnT = 999; g.dayT = 170;
    const chef = g.players[0], wt = g.players[1];
    ok('roles', chef.role === 'chef' && wt.role === 'waiter', chef.role + '/' + wt.role);
    g.spawnGroup();
    const gr = g.groups[0];
    gr.members.length = 1;
    gr.members[0].food = 'salad';
    gr.members[0].drink = 'ayran';
    FG.simulate(3.2);
    ok('queue', gr.state === 'queue', gr.state);
    wt.x = gr.members[0].x - 50; wt.y = gr.members[0].y;
    ok('lead', g.tryLead(wt) && gr.state === 'follow', gr.state);
    face(wt, 15, 3, 'up');
    g.interact(wt);
    ok('seating', gr.state === 'seating', gr.state);
    let waited = 0;
    while (gr.state !== 'order' && waited < 25) { FG.simulate(0.5); waited += 0.5; }
    ok('order', gr.state === 'order', gr.state + ' after ' + waited + 's pat=' + gr.pat.toFixed(2));
    face(wt, 15, 3, 'up');
    g.interact(wt);
    ok('ticket', gr.state === 'wait' && g.tickets.length === 1, gr.state + ' t=' + g.tickets.length);
    // aşçı: marul
    face(chef, 2, 0, 'up'); g.interact(chef);
    ok('crate', chef.hold && chef.hold.kind === 'lettuce');
    face(chef, 4, 4, 'down'); g.interact(chef);
    ok('board', !chef.hold && g.st[4][4].item && g.st[4][4].item.kind === 'lettuce');
    work(chef, 2.2);
    ok('chop', g.st[4][4].item.state === 'chopped');
    g.interact(chef);
    face(chef, 3, 4, 'down'); g.interact(chef);
    ok('counter', g.st[4][3].item && g.st[4][3].item.kind === 'lettuce');
    face(chef, 1, 0, 'up'); g.interact(chef);
    face(chef, 4, 4, 'down'); g.interact(chef); work(chef, 2.2); g.interact(chef);
    ok('tomato', chef.hold && chef.hold.kind === 'tomato' && chef.hold.state === 'chopped');
    face(chef, 5, 4, 'down'); g.interact(chef);
    face(chef, 0, 7, 'left'); g.interact(chef);
    ok('plate', chef.hold && chef.hold.type === 'plate');
    face(chef, 3, 4, 'down'); g.interact(chef);
    face(chef, 5, 4, 'down'); g.interact(chef);
    ok('salad', chef.hold && chef.hold.items.length === 2, chef.hold && chef.hold.items.map((i) => i.kind).join(','));
    face(chef, 12, 1, 'right'); g.interact(chef);
    ok('pass', !chef.hold && g.st[1][12].item && g.st[1][12].item.passed);
    // garson: içecek
    face(wt, 14, 0, 'up'); g.interact(wt);
    ok('glass', wt.hold && wt.hold.type === 'glass');
    face(wt, 15, 0, 'up'); g.interact(wt);
    FG.simulate(1.6);
    face(wt, 15, 0, 'up'); g.interact(wt);
    ok('ayran', wt.hold && wt.hold.kind === 'ayran' && wt.hold.fill >= 1);
    face(wt, 15, 3, 'up'); g.interact(wt);
    ok('drink served', gr.members[0].gotDrink);
    face(wt, 12, 1, 'left'); g.interact(wt);
    ok('pickup pass', wt.hold && wt.hold.type === 'plate');
    face(wt, 15, 3, 'up'); g.interact(wt);
    ok('served', gr.members[0].gotFood);
    waited = 0;
    while (gr.state === 'wait' && waited < 15) { FG.simulate(0.5); waited += 0.5; }
    const tb = g.tables[0];
    ok('paid', tb.coins > 0 && tb.dirty === 1, 'coins=' + tb.coins + ' dirty=' + tb.dirty + ' st=' + gr.state);
    const m0 = g.money;
    face(wt, 15, 3, 'up'); g.interact(wt);
    ok('cash', g.money > m0, g.money);
    g.interact(wt);
    ok('bus', wt.hold && wt.hold.type === 'dirty' && wt.hold.n === 1);
    face(wt, 12, 6, 'left'); g.interact(wt);
    ok('return', g.st[6][12].dirty === 1);
    face(chef, 12, 6, 'right'); g.interact(chef);
    ok('take dirty', chef.hold && chef.hold.type === 'dirty');
    face(chef, 0, 5, 'left'); g.interact(chef);
    const clean0 = g.racks.reduce((a, r) => a + r.clean, 0);
    work(chef, 1.6);
    ok('wash', g.racks.reduce((a, r) => a + r.clean, 0) === clean0 + 1, clean0);
    // kapı: aşçı salona geçemez
    chef.x = tc(11); chef.y = tr(9); chef.vx = 0; chef.vy = 0;
    for (let i = 0; i < 60; i++) g.collideMove(chef, 6, 0, 1 / 60);
    ok('door blocks chef', chef.x < OX + 12 * TS, chef.x);
    face(chef, 10, 12, 'down'); g.interact(chef);
    ok('wardrobe', chef.role === 'waiter');
    chef.x = tc(11); chef.y = tr(9);
    for (let i = 0; i < 60; i++) g.collideMove(chef, 6, 0, 1 / 60);
    ok('door lets waiter', chef.x > OX + 12 * TS, chef.x);
    // kızgın müşteri
    g.spawnGroup();
    const g2 = g.groups[g.groups.length - 1];
    g2.pat = 0.001;
    const rep0 = g.rep;
    FG.simulate(0.3);
    ok('angry', g2.state === 'angry' && g.rep < rep0, g2.state + ' rep=' + g.rep);
    // çorba
    const pot = g.st[2][0];
    chef.role = 'chef';
    chef.hold = { type: 'ing', kind: 'tomato', state: 'chopped', prog: 0, cook: 0, by: new Set([0]) };
    face(chef, 0, 2, 'left'); g.interact(chef);
    chef.hold = { type: 'ing', kind: 'tomato', state: 'chopped', prog: 0, cook: 0, by: new Set([0]) };
    g.interact(chef);
    ok('pot filled', pot.n === 2);
    FG.simulate(9.5);
    ok('soup ready', pot.ready);
    chef.hold = { type: 'plate', items: [], by: new Set() };
    face(chef, 0, 2, 'left'); g.interact(chef);
    ok('soup plated', chef.hold.items.length === 1 && chef.hold.items[0].kind === 'soup');
    // gün sonu
    g.dayT = 0.01;
    FG.simulate(0.2);
    ok('summary', g.phase === 'summary', g.phase);
    FG.simulate(1.6);
    const v = FG.Input.devs.get('v0') || [...FG.Input.devs.values()].find((d) => d.type === 'virtual');
    v.vin.a = true; FG.simulate(1 / 30); v.vin.a = false;
    ok('day 2', g.day === 2 && g.phase === 'intro' && g.taken.size === 1, 'day=' + g.day + ' ' + g.phase);
    // bitiş
    g.finishGame(false);
    FG.simulate(4);
    ok('ended', !FG.Runner.active || FG.Runner.state !== 'play', FG.Runner.state);
    return { log, err: FG.lastError ? String(FG.lastError.stack || FG.lastError).slice(0, 400) : null, fails: log.filter((l) => !l.ok).length };
  };

  // ---------- Sonucu sayfaya yaz (headless --dump-dom ile okunur) ----------
  D.report = function (obj) {
    const pre = document.createElement('pre');
    pre.id = 'devreport';
    pre.textContent = JSON.stringify(obj);
    document.body.appendChild(pre);
  };
})();
