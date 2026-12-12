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
    if (scr === 'kit') {
      // mutfak ekranları: ?shot=kit:scene|book|pc|tour|naming|title|open1|open2|open3|shop
      try { localStorage.setItem('fg.kitchen.tour', '1'); } catch (e) { /* yok */ }
      const def = FG.Games.get('kitchen');
      const story = arg === 'naming' || arg === 'title' || arg.startsWith('open');
      if (arg === 'title') localStorage.setItem('fg.kitchen.story.1', JSON.stringify({ v: 1, name: 'Köşe Mutfak', day: 6, money: 1240, earned: 2400, rep: 3.6, owned: ['knife', 'dishbot'], stock: {}, served: 152, created: Date.now() - 864e5 * 3, last: Date.now() - 864e5 }));
      else if (story) localStorage.removeItem('fg.kitchen.story.1');
      setupPlayers(n, mode);
      S.setLen(def, story ? 'story' : 'normal');
      FG.Runner.start(def, true);
      FG.simulate(4);
      const g = FG.Runner.game;
      const freeze = () => { g.update = function (dt) { this.gt += dt; }; };
      if (arg === 'naming') { g.nameBuf = 'Fred Lokan'; g.osk = { r: 2, c: 3 }; freeze(); return; }
      if (arg === 'title') { freeze(); return; }
      if (arg.startsWith('open')) {
        g.nameBuf = 'Köşe Mutfak'; g.finishNaming();
        FG.simulate({ open1: 2.6, open2: 4.1, open3: 6.6 }[arg] || 2.6);
        const t0 = g.phaseT;
        g.update = function (dt) { this.gt += dt; this.phaseT = t0; };
        return;
      }
      g.devStage();
      if (arg === 'scene') {
        ['waiterbot', 'cleanbot', 'dishbot'].forEach((id) => g.applyBuy({ id }, true));
        g.makeBots();
        g.bots[0].x = 24 + 13.5 * 72 + 30; g.bots[0].y = 132 + 5.5 * 72;
        g.bots[0].hold = { type: 'plate', items: [{ type: 'ing', kind: 'lettuce', state: 'chopped' }, { type: 'ing', kind: 'tomato', state: 'chopped' }], by: new Set() };
        g.bots[1].x = 24 + 18.5 * 72; g.bots[1].y = 132 + 9.6 * 72;
        const t4 = g.tables[4]; t4.stain = 1; t4.sprayed = true; t4.wipe = 0.45;
        g.crateOf.tomato.stock = 1; g.crateOf.fish.stock = 0;
        g.delivery = { eta: 6.4, items: { fish: 5 } };
        g.botWash = g.sinks[0];
        g.supplier = { x: 24 + 6.5 * 72, y: 132 + 1.5 * 72, anim: { dir: 'up' }, path: [], items: { tomato: 5 }, state: 'in', t: 0, queue: null };
        g.newTicket = { tk: g.tickets[1], t: 0.8 };
        const w = g.players[2]; if (w) { w.hold = { type: 'clean', dirt: 0.75 }; w.x = 24 + 19.5 * 72; w.y = 132 + 6.65 * 72; w.anim.dir = 'down'; w.fx = 0; w.fy = 1; w.p.name = 'Mert'; }
        const c2 = g.players[1]; if (c2) { c2.say = null; c2.sayT = 0; }
        g.groups[2].say = { text: 'Iyy, masa pis!', t: 99, bad: true };
        g.tables[2].qual = 'smelly';
        g.update = function (dt) { this.gt += dt; if (this.newTicket) this.newTicket.t = 0.8; for (const o of this.players) o.target = this.findTarget(o); };
        return;
      }
      if (arg === 'book') { g.day = 3; g.book = 1; g.update = function (dt) { this.gt += dt; this.book = 1; }; return; }
      if (arg === 'pc') {
        const c = g.players[0]; c.x = 24 + 8.5 * 72; c.y = 132 + 1.5 * 72; c.hold = null; c.anim.dir = 'up'; c.fx = 0; c.fy = -1;
        c.pc = { sel: 3, t: 1, msg: '5 Peynir yolda · 15 ₺', msgT: 99, ok: true };
        g.crateOf.cheese.stock = 2; g.crateOf.fish.stock = 0; g.delivery = { eta: 7, items: { cheese: 5 } };
        freeze(); return;
      }
      if (arg === 'tour') { g.phase = 'tour'; g.tourI = +arg2 || 4; g.tourT = 1; g.groups.length = 0; g.tickets.length = 0; freeze(); return; }
      if (arg === 'shop') {
        g.story = true; g.name = 'Köşe Mutfak'; g.goal = { n: 9, bonus: 90, done: true };
        g.dayStats = { served: 11, angry: 1, tips: 64, income: 742, spent: 85, stain: 2 };
        g.owned.add('knife'); g.money = 410;
        g.dayT = 0.01; FG.simulate(0.1); g.sel = 12; FG.simulate(1.5); freeze(); return;
      }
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
    const optQ = new URLSearchParams(location.search).get('opt');
    if (def && def.option && optQ) S.setOpt(def, optQ);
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
    S.setLen(def, 'normal');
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
    ok('day 2', g.day === 2 && g.phase === 'intro', 'day=' + g.day + ' ' + g.phase);
    // bitiş
    g.finishGame(false);
    FG.simulate(4);
    ok('ended', !FG.Runner.active || FG.Runner.state !== 'play', FG.Runner.state);
    return { log, err: FG.lastError ? String(FG.lastError.stack || FG.lastError).slice(0, 400) : null, fails: log.filter((l) => !l.ok).length };
  };

  // ---------- Mutfak: stok, tedarik, temizlik, masa kontrolü, robotlar, hikaye kaydı ----------
  D.kitchenNew = function () {
    const log = [];
    const ok = (name, cond, extra) => log.push({ name, ok: !!cond, extra: extra == null ? undefined : extra });
    try {
    const TS = 72, OX = 24, OY = 132;
    const tc = (t) => OX + (t + 0.5) * TS, tr = (t) => OY + (t + 0.5) * TS;
    const face = (o, tx, ty, dir) => {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
      o.x = tc(tx - d[0]); o.y = tr(ty - d[1]); o.fx = d[0]; o.fy = d[1]; o.anim.dir = dir; o.changeT = 0;
    };
    const def = FG.Games.get('kitchen');
    const vdev = () => [...FG.Input.devs.values()].find((d) => d.type === 'virtual');
    const press = (k, n) => { const v = vdev(); for (let i = 0; i < (n || 1); i++) { v.vin[k] = true; FG.simulate(1 / 30); v.vin[k] = false; FG.simulate(1 / 30); } };
    FG.lastError = null;
    // --- hızlı mod ---
    setupPlayers(2, 'ffa');
    S.setLen(def, 'normal');
    FG.Runner.start(def, true);
    FG.simulate(3.6);
    let g = FG.Runner.game;
    g.phase = 'service'; g.spawnT = 999; g.dayT = 170;
    const chef = g.players[0], wt = g.players[1];
    const work = (o, secs) => { for (let i = 0; i < secs * 60; i++) g.work(o, 1 / 60); };
    // stok
    const tom = g.crateOf.tomato;
    const s0 = tom.stock;
    face(chef, tom.x, 0, 'up'); g.interact(chef);
    ok('stock take', chef.hold && tom.stock === s0 - 1, tom.stock);
    chef.hold = null;
    tom.stock = 0;
    g.interact(chef);
    ok('stock empty blocks', !chef.hold && /bitti/.test(chef.say || ''), chef.say);
    // bilgisayar
    face(chef, 8, 0, 'up'); g.interact(chef);
    ok('pc open', !!chef.pc);
    chef.pc.sel = 0; chef.pc.t = 1;
    const m0 = g.money;
    ok('order', g.order('tomato', chef) && g.delivery && g.delivery.items.tomato === 5 && g.money === m0 - 15, g.money);
    g.order('tomato', chef); g.order('tomato', chef);
    ok('order cap', g.delivery.items.tomato === 10, g.delivery.items.tomato);
    chef.pc = null;
    FG.simulate(10.2);
    ok('supplier in', !!g.supplier, g.delivery ? 'eta ' + g.delivery.eta : 'none');
    let w2 = 0;
    while (g.supplier && w2 < 25) { FG.simulate(0.5); w2 += 0.5; }
    ok('restocked', tom.stock === 10 && !g.supplier, 'stock=' + tom.stock + ' t=' + w2);
    // masa kapasitesi: 4 kişilik grup, 4'lük masa doluyken
    g.spawnGroup();
    const big = g.groups[g.groups.length - 1];
    while (big.members.length < 4) big.members.push(Object.assign({}, big.members[0], { anim: { dir: 'up' }, seed: Math.random() }));
    big.members.length = 4;
    const t4 = g.tables[5];
    t4.group = { members: [], state: 'wait' };
    FG.simulate(3);
    wt.x = big.members[0].x - 40; wt.y = big.members[0].y;
    const led = g.tryLead(wt);
    ok('no 4-seat', led && !wt.lead && big.state === 'queue' && /4 kişilik/.test(wt.say || ''), big.state + ' / ' + wt.say);
    t4.group = null;
    t4.dirty = 2;
    wt.sayCD = 0; wt.sayT = 0;
    g.tryLead(wt);
    ok('messy table msg', !wt.lead && /topla/.test(wt.say || ''), wt.say);
    t4.dirty = 0;
    wt.sayCD = 0;
    ok('lead ok', g.tryLead(wt) && wt.lead === big && big.state === 'follow');
    g.sendBack(wt);
    ok('send back', !wt.lead && big.state === 'back', big.state);
    FG.simulate(6);
    ok('back to queue', big.state === 'queue', big.state);
    g.custLeaveAll(big, false);
    // temizlik
    const tb = g.tables[0];
    tb.stain = 1; tb.qual = null;
    face(wt, 18, 0, 'up'); g.interact(wt);
    ok('cabinet take', wt.hold && wt.hold.type === 'clean' && g.st[0][18].sets.length === 1);
    face(wt, 15, 3, 'up');
    g.interact(wt);
    ok('spray', tb.sprayed);
    work(wt, 1.5);
    ok('wipe clean', !tb.stain && tb.qual === 'clean' && wt.hold.dirt > 0.3, tb.qual + ' dirt=' + wt.hold.dirt);
    const t2 = g.tables[1];
    t2.stain = 1;
    face(wt, 19, 3, 'up');
    work(wt, 1.5);
    ok('wipe dry', !t2.stain && t2.qual === 'dry', t2.qual);
    const t3 = g.tables[2];
    t3.stain = 1; wt.hold.dirt = 1;
    face(wt, 23, 3, 'up'); g.interact(wt); work(wt, 1.5);
    ok('wipe smelly', t3.qual === 'smelly', t3.qual);
    face(wt, 18, 0, 'up'); work(wt, 2);
    ok('rinse', wt.hold.dirt === 0, wt.hold.dirt);
    g.interact(wt);
    ok('cabinet return', !wt.hold && g.st[0][18].sets.length === 2);
    // kokulu masaya oturan grup tepki verir
    g.spawnGroup();
    const sm = g.groups[g.groups.length - 1];
    sm.members.length = 1;
    sm.table = t3; t3.group = sm; sm.state = 'seating';
    sm.members[0].seat = 0; sm.members[0].state = 'seated';
    const p0 = sm.pat;
    FG.simulate(0.2);
    ok('smell reaction', sm.state === 'menu' && sm.pat < p0 && sm.say && /koku/.test(sm.say.text), sm.state + ' ' + (sm.say && sm.say.text));
    g.custLeaveAll(sm, false);
    ok('stain after leave', t3.stain === 1);
    // robotlar
    ['waiterbot', 'cleanbot', 'dishbot', 'chopper', 'auto'].forEach((id) => g.applyBuy({ id, repeat: false }, true));
    g.makeBots();
    ok('bots', g.bots.length === 2);
    g.spawnGroup();
    const rg = g.groups[g.groups.length - 1];
    rg.members.length = 1; rg.members[0].food = 'salad'; rg.members[0].drink = null;
    const t5 = g.tables[4];
    rg.table = t5; t5.group = rg; rg.state = 'wait';
    rg.members[0].seat = 0; rg.members[0].state = 'seated';
    const pl = { type: 'plate', items: [{ type: 'ing', kind: 'lettuce', state: 'chopped', prog: 0, cook: 0, by: new Set([0]) }, { type: 'ing', kind: 'tomato', state: 'chopped', prog: 0, cook: 0, by: new Set([0]) }], by: new Set([0]) };
    g.st[2][12].item = pl;
    let w3 = 0;
    while (!rg.members[0].gotFood && w3 < 20) { FG.simulate(0.5); w3 += 0.5; }
    ok('robot waiter serves', rg.members[0].gotFood, 't=' + w3);
    w3 = 0;
    while (t3.stain && w3 < 30) { FG.simulate(0.5); w3 += 0.5; }
    ok('robot cleaner wipes', !t3.stain && t3.qual === 'clean', 't=' + w3 + ' ' + t3.qual);
    g.retWin.dirty = 2;
    w3 = 0;
    const cl0 = g.racks.reduce((a, r) => a + r.clean, 0);
    while (g.racks.reduce((a, r) => a + r.clean, 0) < cl0 + 2 && w3 < 20) { FG.simulate(0.5); w3 += 0.5; }
    ok('dish robot', g.racks.reduce((a, r) => a + r.clean, 0) === cl0 + 2, 't=' + w3);
    g.crateOf.fish.stock = 2;
    FG.simulate(1.5);
    ok('auto order', g.pendingOf('fish') > 0, g.pendingOf('fish'));
    const b0 = g.st[4][4];
    b0.item = { type: 'ing', kind: 'tomato', state: 'raw', prog: 0, cook: 0, by: new Set() };
    FG.simulate(4);
    ok('chopper', b0.item.state === 'chopped', b0.item.state + ' ' + b0.item.prog);
    // gün sonu dükkanı
    g.dayT = 0.01;
    FG.simulate(0.2);
    ok('shop', g.phase === 'summary' && g.sel === 16, g.phase + ' sel=' + g.sel);
    g.money = 500;
    g.buy(g.constructor && { id: 'knife', n: 'Keskin Bıçak', price: 120, icon: 'knife' });
    ok('buy', g.owned.has('knife') && g.money === 380 && g.mods.chop === 1.4, g.money);
    g.buy({ id: 'knife', n: 'Keskin Bıçak', price: 120, icon: 'knife' });
    ok('no double buy', g.money === 380);
    FG.simulate(1.3);
    press('a');
    ok('next day', g.day === 2 && (g.phase === 'intro' || g.phase === 'service'), g.day + ' ' + g.phase);
    FG.Runner.quit();
    // --- hikaye modu ---
    try { localStorage.removeItem('fg.kitchen.story.1'); localStorage.removeItem('fg.kitchen.tour'); } catch (e) { /* yok */ }
    setupPlayers(1, 'ffa');
    S.setLen(def, 'story');
    FG.Runner.start(def, true);
    FG.simulate(3.8);
    g = FG.Runner.game;
    ok('naming', g.phase === 'naming', g.phase);
    g.osk = { r: 1, c: 6 }; press('a');
    g.osk = { r: 3, c: 1 }; press('a');
    g.osk = { r: 3, c: 2 }; press('a');
    ok('typed', g.nameBuf === 'Foö', g.nameBuf);
    press('b');
    g.osk = { r: 5, c: 1 }; press('a');
    g.osk = { r: 3, c: 3 }; press('a');
    ok('title case', g.nameBuf === 'Fo P', JSON.stringify(g.nameBuf));
    g.osk = { r: 5, c: 3 }; press('a');
    ok('opening', g.phase === 'opening' && g.name === 'Fo P', g.phase + ' ' + g.name);
    FG.simulate(3.8);
    ok('ribbon cut', g.opening && g.opening.cut, g.phase);
    FG.simulate(5);
    ok('tour', g.phase === 'tour', g.phase);
    for (let i = 0; i < 15; i++) press('a');
    ok('tour done', g.phase === 'intro' || g.phase === 'service', g.phase);
    FG.simulate(3.2);
    ok('service', g.phase === 'service' && g.day === 1 && g.goal && g.goal.n === 5, g.phase + ' goal=' + (g.goal && g.goal.n));
    g.dayStats.served = 6;
    g.dayT = 0.01;
    FG.simulate(0.2);
    ok('goal bonus', g.goal.done && g.phase === 'summary');
    let sv = JSON.parse(localStorage.getItem('fg.kitchen.story.1') || 'null');
    ok('saved', sv && sv.day === 2 && sv.name === 'Fo P', JSON.stringify(sv));
    g.money = 999;
    g.buy({ id: 'waiterbot', n: 'Robot Garson', price: 600, icon: 'r_waiter' });
    g.sel = 17;
    FG.simulate(1.3);
    press('a');
    sv = JSON.parse(localStorage.getItem('fg.kitchen.story.1') || 'null');
    ok('save exit', g.over && sv.owned.indexOf('waiterbot') >= 0 && sv.money === 399, JSON.stringify(sv));
    FG.simulate(5);
    if (FG.Runner.active) FG.Runner.quit();
    FG.Runner.start(def, true);
    FG.simulate(3.8);
    g = FG.Runner.game;
    ok('title', g.phase === 'title', g.phase);
    g.sel = 0;
    press('a');
    ok('continue', g.day === 2 && g.owned.has('waiterbot') && g.bots.length === 1 && g.money === 399 && g.name === 'Fo P', 'day=' + g.day + ' bots=' + g.bots.length + ' money=' + g.money);
    g.sel = 1; press('a');
    FG.Runner.quit();
    FG.Runner.start(def, true);
    FG.simulate(3.8);
    g = FG.Runner.game;
    g.sel = 1; press('a');
    ok('confirm new', g.confirmNew && g.phase === 'title');
    g.sel = 0; press('a');
    ok('new shop', g.phase === 'naming');
    FG.Runner.quit();
    try { localStorage.removeItem('fg.kitchen.story.1'); } catch (e) { /* yok */ }
    } catch (e) { log.push({ name: 'EXC', ok: false, extra: String(e.stack).slice(0, 400) }); }
    return { log, err: FG.lastError ? String(FG.lastError.stack || FG.lastError).slice(0, 500) : null, fails: log.filter((l) => !l.ok).map((l) => l.name + ': ' + l.extra) };
  };

  // ---------- Sonucu sayfaya yaz (headless --dump-dom ile okunur) ----------
  D.report = function (obj) {
    const pre = document.createElement('pre');
    pre.id = 'devreport';
    pre.textContent = JSON.stringify(obj);
    document.body.appendChild(pre);
  };
})();
