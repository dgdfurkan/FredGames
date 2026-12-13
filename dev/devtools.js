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
      // mutfak ekranları: ?shot=kit:<sahne>[:ek]
      // sahneler: scene, night, book, pc, split, tour, naming, title, open1|open2|open3, phone:<uygulama>, design, rich
      const K = FG.K;
      try { localStorage.setItem(K.D.TOUR_KEY, '1'); } catch (e) { /* yok */ }
      const def = FG.Games.get('kitchen');
      const story = ['naming', 'title', 'tour'].includes(arg) || arg.startsWith('open') || arg2 === 'story';
      try { localStorage.removeItem(K.D.SAVE_KEY); localStorage.removeItem(K.D.OLD_SAVE_KEY); } catch (e) { /* yok */ }
      if (arg === 'title') localStorage.setItem(K.D.SAVE_KEY, JSON.stringify({ v: 2, name: 'Köşe Lokantası', day: 23, money: 486500, earned: 2350000, rep: 4.2, up: { stove: 4, knife: 3, plates: 6, garden: 1, tables1: 3, waiterbot: 2 }, inv: {}, served: 1240, created: Date.now() - 864e5 * 9, last: Date.now() - 864e5 }));
      setupPlayers(n, mode);
      S.setLen(def, story ? 'story' : 'normal');
      FG.Runner.start(def, true);
      const g = FG.Runner.game;
      const calm = () => { for (const c of I.devs.values()) if (c.type === 'virtual') Object.assign(c.vin, { x: 0, y: 0, a: false, b: false, bx: false, by: false, r: false, l: false }); };
      const sim = (t) => { for (let i = 0; i < t * 60; i++) { D.botStep(1 / 60); FG.tick(1 / 60); } calm(); };
      const rich = () => {
        // ilerlemiş bir dükkan: bahçe, platformlar, robotlar, personel
        Object.assign(g.up, { stove: 5, fryer: 3, oven: 2, knife: 4, pot: 2, sink: 2, dishwasher: 2, plates: 8, depot: 3, fridge: 2, tea: 1, auto: 1, tables0: 4, quality: 3, decor: 2, garden: 1, tables1: 4, floor1: 1, tables2: 3, shelf: 2, waiterbot: 7, cleanbot: 3, dishbot: 2, chopbot: 1, phone: 2, p_ys: 1, p_getir: 1 });
        g.money = 1250000;
        if (g.hire && g.makeApplicants) { for (const r of ['garson', 'komi', 'bulasikci']) { const ap = g.makeApplicants(r)[0]; g.hire(ap, ap.ask); } }
        g.cos.posters = ['bogaz', 'kapadokya', 'galata'];
        g.cos.table = 'ahsap';
        g.rebuild();
        g.makeBots(); g.makeWorkers(); g.computeViews();
      };
      if (arg === 'naming' || arg === 'title') { FG.simulate(1.2); return; }
      if (arg.startsWith('open')) {
        g.nameBuf = 'Köşe Lokantası';
        g.finishNaming();
        FG.simulate({ open1: 1.6, open2: 3.2, open3: 4.4 }[arg] || 2);
        return;
      }
      if (arg === 'tour') {
        g.nameBuf = 'Köşe Lokantası'; g.finishNaming(); FG.simulate(9.5);
        if (g.phase !== 'tour') { g.phase = 'tour'; g.tourI = 0; }
        g.tourI = +arg2 || 0; g.tourT = 1;
        FG.simulate(0.3);
        return;
      }
      sim(4);
      if (arg === 'rich' || arg2 === 'rich' || arg === 'split' || arg === 'design') rich();
      sim(arg === 'night' ? 6 : 22);
      if (arg === 'night') { g.clock = 21.3; sim(2); }
      if (arg === 'book') { const v = I.devs.get('v0'); if (v) v.vin.by = true; FG.simulate(0.8); return; }
      if (arg === 'pc') { const o = g.players[0]; o.pc = { tab: 0, sel: 1, t: 0, msg: null, msgT: 0 }; FG.simulate(0.2); return; }
      if (arg === 'split') {
        const G = K.G, TS = K.D.TS;
        const ga = G.AREAS[1], fa = G.AREAS[2];
        const put = (o, a, x, y) => { o.x = (a.gx + x + 0.5) * TS; o.y = (y + 0.5) * TS; };
        if (g.players[1]) put(g.players[1], ga, 8, 5);
        if (g.players[2]) put(g.players[2], fa, 8, 9);
        g.computeViews();
        sim(3);
        return;
      }
      if (arg === 'phone' || arg === 'design') {
        g.endDay(false);
        FG.simulate(1.3);
        if (arg === 'design') g.startDesign();
        else if (arg2 && arg2 !== 'report') { g.ui = { app: 'home', home: 0, t: 0 }; if (arg2 !== 'home') g.goApp(arg2); }
        if (arg2 === 'career' && g.ui.step === 'roles') { g.ui.sel = 0; g.app_career({ a: true }); }
        if (arg2 === 'interview') { g.ui = { app: 'home', home: 0, t: 0 }; g.goApp('career'); g.app_career({ a: true }); g.app_career({ a: true }); g.app_career({ a: true }); g.app_career({ a: true }); }
        if (arg2 === 'upgrade' || arg2 === 'shop' || arg2 === 'supply') { g.ui.focus = 'grid'; g.ui.sel = 1; }
        if (arg2 === 'outfit') g.ui.sel = 1;
        FG.simulate(0.4);
        return;
      }
      return;
    }
  };

  // ---------- Mutfak Kaosu: uçtan uca akış testi (yeni modüller) ----------
  // Oyuncuları istasyonların önüne ışınlar, gerçek interact/work çağrılarıyla bir günü baştan sona oynatır.
  D.kitchenFlow = function () {
    const K = FG.K, KD = K.D, G = K.G, GW = G.GW, tc = G.tc;
    const log = [];
    const ok = (name, cond, extra) => log.push({ name, ok: !!cond, extra: extra == null ? undefined : extra });
    try {
      try { localStorage.setItem(KD.TOUR_KEY, '1'); localStorage.removeItem(KD.SAVE_KEY); localStorage.removeItem(KD.OLD_SAVE_KEY); } catch (e) { /* yok */ }
      setupPlayers(2, 'ffa');
      const def = FG.Games.get('kitchen');
      S.setLen(def, 'normal');
      FG.lastError = null;
      FG.Runner.start(def, true);
      FG.simulate(3.6);
      const g = FG.Runner.game;
      ok('service', g.phase === 'service', g.phase);
      g.spawnAcc = -1e9; // kendiliğinden müşteri gelmesin
      const sim = (s) => FG.simulate(s, () => { g.spawnAcc = -1e9; });
      const chef = g.players[0], wt = g.players[1];
      ok('roles', chef.role === 'chef' && wt.role === 'waiter', chef.role + '/' + wt.role);
      const DIRS = [[0, 1, 'up', 0, -1], [0, -1, 'down', 0, 1], [1, 0, 'left', -1, 0], [-1, 0, 'right', 1, 0]];
      const free = (o, x, y) => x >= 0 && y >= 0 && x < GW && !g.solidFor(o, x, y) && !g.st[y * GW + x] && !g.obj[y * GW + x];
      // hedef karoya (x, y) bakan boş bir komşu karoya ışınla; hallSide verilirse o taraftan
      const faceTile = (o, x, y, want, side) => {
        for (const [dx, dy, dir, fx, fy] of DIRS) {
          const nx = x + dx, ny = y + dy;
          if (side === 'hall' && nx <= G.AREAS[0].div) continue;
          if (side === 'kitchen' && nx >= G.AREAS[0].div) continue;
          if (!free(o, nx, ny)) continue;
          o.x = tc(nx); o.y = tc(ny); o.fx = fx; o.fy = fy; o.anim.dir = dir; o.changeT = 0;
          const t = g.findTarget(o);
          if (t && want(t)) return true;
        }
        return false;
      };
      const faceSt = (o, s, side) => faceTile(o, s.x, s.y, (t) => t.kind === 'st' && t.s === s, side);
      const faceTable = (o, tb) => {
        for (let i = 0; i < g.obj.length; i++) {
          const ob = g.obj[i];
          if (!ob || ob.t !== tb) continue;
          if (faceTile(o, i % GW, Math.floor(i / GW), (t) => t.kind === 'table' && t.t === tb)) return true;
        }
        return false;
      };
      const st = (type, pred) => g.stations.find((s) => s.type === type && (!pred || pred(s)));
      const hold = (o, secs) => { for (let i = 0; i < Math.round(secs * 60); i++) g.work(o, 1 / 60); };
      const until = (fn, max) => { let t = 0; while (!fn() && t < max) { sim(0.25); t += 0.25; } return t; };

      // ---- müşteri, masa, sipariş ----
      g.spawnGroup();
      const gr = g.groups[g.groups.length - 1];
      gr.members.length = 1;
      gr.members[0].food = 'salad';
      gr.members[0].drink = 'ayran';
      until(() => gr.state === 'queue', 6);
      ok('queue', gr.state === 'queue', gr.state);
      wt.x = gr.members[0].x - 40; wt.y = gr.members[0].y;
      ok('lead', g.tryLead(wt) && gr.state === 'follow', gr.state);
      // aynı garson ikinci grubu alamaz (eski hata)
      g.spawnGroup();
      const gr2 = g.groups[g.groups.length - 1];
      until(() => gr2.state === 'queue', 6);
      wt.x = gr2.members[0].x - 40; wt.y = gr2.members[0].y;
      g.tryLead(wt);
      ok('one group per waiter', wt.lead === gr && gr2.state === 'queue', gr2.state);
      const tb = g.tables.find((t) => t.area === 0 && !t.group && t.seats >= 2);
      ok('table found', !!tb);
      ok('face table', faceTable(wt, tb));
      g.interact(wt);
      ok('seating', gr.state === 'seating' && !wt.lead, gr.state);
      until(() => gr.state === 'order', 25);
      ok('order', gr.state === 'order', gr.state);
      faceTable(wt, tb); g.interact(wt);
      ok('ticket', gr.state === 'wait' && g.tickets.some((t) => t.group === gr), gr.state);
      // ikinci grubu sıraya geri gönder
      wt.x = gr2.members[0].x - 40; wt.y = gr2.members[0].y;
      g.tryLead(wt);
      ok('lead 2', wt.lead === gr2);
      g.sendBack(wt);
      ok('send back', !wt.lead && gr2.state === 'back', gr2.state);

      // ---- aşçı: salata ----
      const inv0 = g.inv.lettuce;
      const crate = (k) => st('crate', (s) => s.kind === k);
      const board = st('board', (s) => !s.item);
      const counter = st('counter', (s) => !s.item && s.x < G.AREAS[0].div);
      ok('stations', crate('lettuce') && crate('tomato') && board && counter && st('rack') && st('pass'), [!!crate('lettuce'), !!board, !!counter].join());
      faceSt(chef, st('rack')); g.interact(chef);
      ok('plate', chef.hold && chef.hold.type === 'plate');
      faceSt(chef, counter); g.interact(chef);
      ok('plate on counter', counter.item && counter.item.type === 'plate');
      for (const k of ['lettuce', 'tomato']) {
        faceSt(chef, crate(k)); g.interact(chef);
        ok('take ' + k, chef.hold && chef.hold.kind === k);
        faceSt(chef, board); g.interact(chef);
        ok('board ' + k, !chef.hold && board.item && board.item.kind === k);
        hold(chef, 2.2);
        ok('chop ' + k, board.item && board.item.state === 'chopped', board.item && board.item.state);
        g.interact(chef);
        faceSt(chef, counter); g.interact(chef);
        ok('plate ' + k, counter.item.items.length === (k === 'lettuce' ? 1 : 2), counter.item.items.length);
      }
      ok('stock used', g.inv.lettuce === inv0 - 1, inv0 + '->' + g.inv.lettuce);
      g.interact(chef);
      const pass = st('pass');
      faceSt(chef, pass, 'kitchen'); g.interact(chef);
      ok('pass', pass.item && KD.match(pass.item, g.menu) && KD.match(pass.item, g.menu).id === 'salad');

      // ---- garson: servis ----
      ok('face pass hall', faceSt(wt, pass, 'hall'));
      g.interact(wt);
      ok('waiter plate', wt.hold && wt.hold.type === 'plate');
      faceTable(wt, tb); g.interact(wt);
      ok('served food', !wt.hold && gr.members[0].gotFood);
      faceSt(wt, st('glass')); g.interact(wt);
      ok('glass', wt.hold && wt.hold.type === 'glass');
      const ay = st('ayran');
      faceSt(wt, ay); g.interact(wt);
      ok('pour', ay.item && ay.item.kind === 'ayran');
      sim(2);
      faceSt(wt, ay); g.interact(wt);
      ok('ayran full', wt.hold && wt.hold.kind === 'ayran' && wt.hold.fill >= 1);
      faceTable(wt, tb); g.interact(wt);
      ok('served drink', !wt.hold && gr.members[0].gotDrink);
      const money0 = g.money;
      until(() => tb.coins > 0, 12);
      ok('paid', tb.coins >= 210 + 55, tb.coins);
      faceTable(wt, tb); g.interact(wt);
      ok('collect', g.money > money0 && !tb.coins, g.money - money0);

      // ---- temizlik ----
      until(() => !tb.group, 10);
      faceTable(wt, tb); g.interact(wt);
      ok('dirty plates', wt.hold && wt.hold.type === 'dirty', wt.hold && wt.hold.type);
      const ret = st('return');
      faceSt(wt, ret, 'hall'); g.interact(wt);
      ok('return', !wt.hold && ret.dirty > 0, ret.dirty);
      ok('stain', tb.stain === 1, tb.stain);
      const cab = st('cabinet');
      faceSt(wt, cab); g.interact(wt);
      ok('clean set', wt.hold && wt.hold.type === 'clean');
      faceTable(wt, tb); g.interact(wt);
      ok('spray', tb.sprayed);
      hold(wt, 1.6);
      ok('wiped clean', !tb.stain && tb.qual === 'clean', tb.qual);
      // aşçı kirli tabağı lavaboya
      faceSt(chef, ret, 'kitchen'); g.interact(chef);
      ok('chef dirty', chef.hold && chef.hold.type === 'dirty');
      const sink = st('sink');
      faceSt(chef, sink); g.interact(chef);
      const rack0 = g.racks.reduce((a, r) => a + r.clean, 0);
      hold(chef, 2);
      ok('washed', g.racks.reduce((a, r) => a + r.clean, 0) > rack0);

      // ---- masa kontrolü: büyük grup sığmazsa garson almaz ----
      g.spawnGroup();
      const big = g.groups[g.groups.length - 1];
      while (big.members.length < 4) big.members.push(Object.assign({}, big.members[0], { anim: { dir: 'up' } }));
      const bigT = g.tables.filter((t) => t.seats >= 4);
      const fake = {};
      bigT.forEach((t) => { fake[t.id || t.cx] = t.group; t.group = { fake: true, state: 'wait', members: [] }; });
      until(() => big.state === 'queue', 6);
      wt.hold = null;
      wt.x = big.members[0].x - 40; wt.y = big.members[0].y;
      g.tryLead(wt);
      ok('no table for 4', !wt.lead && big.state === 'queue', big.state);
      bigT.forEach((t) => (t.group = fake[t.id || t.cx] || null));

      // ---- stok ve tedarik ----
      g.inv.tomato = 0;
      faceSt(chef, crate('tomato')); g.interact(chef);
      ok('empty crate', !chef.hold);
      g.money = Math.max(g.money, 5000);
      g.order('tomato', chef);
      ok('pending', g.pendingOf('tomato') > 0, g.pendingOf('tomato'));
      until(() => g.inv.tomato > 0, 40);
      ok('delivered', g.inv.tomato > 0, g.inv.tomato);

      // ---- paket servis ----
      g.up.p_ys = 1;
      const ord = g.newOnline(KD.PLAT.ys || KD.PLATFORMS[0], false);
      ok('online order', ord && g.tickets.some((t) => t.ord === ord), ord && ord.foods.join());

      // ---- personel ----
      const apps = g.makeApplicants('garson');
      ok('applicants', apps.length >= 3, apps.length);
      g.hire(apps[0], apps[0].ask);
      g.makeWorkers();
      ok('hired', g.staff.length === 1 && g.workers.length === 1, g.workers.length);
      const wk = g.workers[0];
      wk.slack = 3;
      wt.x = wk.x - 50; wt.y = wk.y; wt.fx = 1; wt.fy = 0;
      const tg = g.findTarget(wt);
      if (tg && tg.kind === 'staff') g.interact(wt);
      ok('scold', !wk.slack, tg && tg.kind);

      // ---- gün sonu ----
      g.clock = KD.CLOSE_H + 0.8;
      until(() => g.phase === 'summary', 6);
      ok('summary', g.phase === 'summary', g.phase);
      const ds = g.dayStats;
      ok('day stats', ds.served >= 1 && isFinite(ds.net) && isFinite(g.money), JSON.stringify({ s: ds.served, net: ds.net, wages: ds.wages }));
      ok('wages paid', ds.wages > 0, ds.wages);
      ok('phone open', g.ui && g.ui.app != null, g.ui && g.ui.app);
      g.money = 1e6;
      g.buyUp(KD.UPG.fryer);
      ok('upgrade', g.lv('fryer') === 1);
      g.buyUp(KD.UPG.oven);
      ok('oven gate', g.lv('oven') === (g.nextMenuDay() >= 8 ? 1 : 0), g.nextMenuDay());
      g.startDay();
      ok('day 2', g.day === 2 && (g.phase === 'intro' || g.phase === 'tour'), g.day + ' ' + g.phase);
      FG.Runner.quit();

      // ---- hikaye modu: isim, açılış, kayıt ve devam ----
      try { localStorage.removeItem(KD.SAVE_KEY); } catch (e) { /* yok */ }
      S.setLen(def, 'story');
      FG.Runner.start(def, true);
      FG.simulate(0.5);
      let s = FG.Runner.game;
      ok('story naming', s.phase === 'naming', s.phase);
      s.nameBuf = 'Test Lokantası';
      s.finishNaming();
      ok('opening', s.phase === 'opening');
      FG.simulate(14, () => { const q = FG.Runner.game; if (q.phase === 'opening' && q.phaseT > 2) q.opening.cut = true; });
      s = FG.Runner.game;
      ok('after opening', ['tour', 'intro', 'service'].includes(s.phase), s.phase);
      if (s.phase === 'tour') s.endTour();
      FG.simulate(4);
      ok('story service', s.phase === 'service' && s.day === 1, s.phase + ' d' + s.day);
      FG.simulate(20);
      ok('customers come', s.groups.length > 0, s.groups.length);
      s.clock = KD.CLOSE_H + 0.8;
      FG.simulate(3);
      ok('story summary', s.phase === 'summary', s.phase);
      let sv = null;
      try { sv = JSON.parse(localStorage.getItem(KD.SAVE_KEY) || 'null'); } catch (e) { sv = null; }
      ok('saved', sv && sv.name === 'Test Lokantası' && sv.day >= 1, sv && sv.name + ' ' + sv.day);
      FG.Runner.quit();
      FG.Runner.start(def, true);
      FG.simulate(0.5);
      s = FG.Runner.game;
      ok('title with save', s.phase === 'title' && s.save && s.save.name === 'Test Lokantası', s.phase);
      FG.Runner.quit();
      try { localStorage.removeItem(KD.SAVE_KEY); } catch (e) { /* yok */ }
      S.setLen(def, 'story');
    } catch (e) { log.push({ name: 'EXC', ok: false, extra: String(e.stack).slice(0, 500) }); }
    return { n: log.length, err: FG.lastError ? String(FG.lastError.stack || FG.lastError).slice(0, 500) : null, fails: log.filter((l) => !l.ok).map((l) => l.name + ': ' + l.extra) };
  };

  // ---------- Sonucu sayfaya yaz (headless --dump-dom ile okunur) ----------
  D.report = function (obj) {
    const pre = document.createElement('pre');
    pre.id = 'devreport';
    pre.textContent = JSON.stringify(obj);
    document.body.appendChild(pre);
  };
})();
