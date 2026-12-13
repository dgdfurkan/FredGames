/* Mutfak Kaosu: hikaye modu fragmanı (yaklaşık 26 saniye)
   Sahneler oyunun kendi dünya çizimiyle kurulur. Oyuncular, müşteriler ve tezgahtaki yemekler yalnızca
   çizim sırasında geçici olarak yerine konur, çizimden hemen sonra gerçek oyun durumu geri gelir. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, C = FG.Char;
  const K = FG.K, D = K.D, G = K.G, Art = K.Art, Voice = K.Voice;
  const { INK } = Art;
  const W = 1920, H = 1080, TS = D.TS;
  const CREAM = '#f4ecdc', GOLD = '#ffc83d';
  const LEN = 26.4;
  const BAR = 96; // sinema şeridi
  const SHOTS = [
    { id: 'open', t0: 0, t1: 5.9, kick: '1. Gün', cap: 'Mahallenin yeni lokantası', c0: 0.3, c1: 2.5, stamp: true },
    { id: 'kitchen', t0: 5.9, t1: 10.4, kick: '11:30', cap: 'Ocaklar ısınır, siparişler yağar' },
    { id: 'salon', t0: 10.4, t1: 14.6, kick: '13:00', cap: 'Öğle vakti salon dolar taşar' },
    { id: 'night', t0: 14.6, t1: 18.4, kick: '22:00', cap: 'Akşam ışıklar yanar, son müşteriler gelir' },
    { id: 'yard', t0: 18.4, t1: 21.4, kick: 'Mola', cap: 'Arka avluda bir nefes' },
    { id: 'grow', t0: 21.4, t1: 23.9, kick: '100 Gün', cap: 'Gün gün büyüt' },
    { id: 'end', t0: 23.9, t1: LEN },
  ];
  const CARDS = [
    { icon: 'tree', n: 'Bahçe', s: '12 masa, ışık zinciri' },
    { icon: 'r_waiter', n: 'Robot Garson', s: '20 seviye, filo kur' },
    { icon: 'r_courier', n: 'Kendi Kuryelerin', s: 'Komisyon yok' },
    { icon: 'stairs', n: '1. Kat', s: '14 masalık salon' },
  ];
  const ease = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const SEEN_KEY = 'fg_kitchen_trailer';

  const Film = {
    filmSeen() { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return true; } },
    makeCrowd() {
      const S = K.CONST;
      this.crowd = [[150, 992], [320, 950], [470, 1000], [1450, 1000], [1600, 950], [1770, 992]].map(([x, y]) => ({
        x, y, look: { sp: U.pick(S.SPS), hat: U.pick(['none', 'none', 'cap', 'beanie', 'flower', 'bow', 'glasses', 'kasket']), color: U.pick(S.COLS) }, anim: { dir: 'down' }, seed: Math.random() * 9,
      }));
    },
    // next: fragman bitince dönülecek aşama ('title' ya da 'naming')
    startFilm(next) {
      if (!this.crowd) this.makeCrowd();
      this.film = { t: 0, next, shot: -1, cues: {}, audio: false, sets: this.filmSets(), roll: -1, shop: this.save ? this.save.name : this.name };
      this.phase = 'film';
      this.phaseT = 0;
    },
    endFilm() {
      const f = this.film;
      if (!f) return;
      try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* kayıt yoksa fragman ilk açılışta yine oynar */ }
      this.film = null;
      FX.clear();
      A.Music.stop(0.4);
      this.setRadio(this.radio);
      this.phase = f.next;
      this.phaseT = 0;
      if (f.next === 'naming') this.initNaming();
      A.play('whoosh');
    },

    // ---------- sahne kurulumu ----------
    filmSets() {
      const S = K.CONST, menu = D.RECIPES;
      // elde taşınan tabaklar ilk günün menüsünden: tabak çizimi menüye bakar
      const looks = this.players.map((o) => o.p.look);
      while (looks.length < 5) looks.push({ sp: U.pick(S.SPS), hat: 'none', color: U.pick(S.COLS) });
      const actor = (i, role, tx, ty, dir, extra) => Object.assign({ x: tc(tx), y: tc(ty), anim: { dir }, role, hold: null, working: false, energy: 1, p: { slot: i, look: looks[i] } }, extra || {});
      const ingState = (k) => (D.ING[k].cook ? 'cooked' : D.ING[k].chop ? 'chopped' : 'raw');
      const plate = (id) => { let r = D.RECIPES.find((q) => q.id === id); if (!r || !r.parts) r = D.RECIPES.find((q) => q.id === 'burger'); return { type: 'plate', items: r.parts.map((k) => ({ type: 'ing', kind: k, state: ingState(k) })), by: new Set() }; };
      const foods = ['burger', 'cburger', 'lahmacun', 'kpide', 'tdurum', 'salad', 'fries', 'adurum', 'msoup'].filter((id) => menu.some((r) => r.id === id));
      const drinks = ['ayran', 'cola', 'tea', 'lemon', 'salgam'].filter((id) => D.DRINKS[id]);
      const custLook = () => ({ sp: U.pick(S.SPS), hat: U.pick(S.HATS), color: U.pick(S.COLS) });
      // salonun bütün masaları, hepsi dolu ya da bir kısmı dolu
      const salonTables = (fill, doneP) => {
        const tables = G.AREAS[0].tables.map((q, i) => this.makeTable(i + 1, 0, q[0], q[1], q[2]));
        const groups = [];
        tables.forEach((tb, i) => {
          if (!fill(i)) return;
          const gr = { state: 'wait', members: [], pat: U.rand(0.7, 1), table: tb };
          const n = tb.seats === 2 ? 2 : U.pick([3, 4]);
          for (let s = 0; s < n; s++) {
            const m = { state: 'seated', seat: s, look: custLook(), anim: { dir: 'down' }, gotFood: true, gotDrink: true, eatT: U.rand(0, 3), done: Math.random() < doneP, seed: Math.random() * 9 };
            gr.members.push(m);
            tb.served.push({ seat: s, food: U.pick(foods), member: m });
            if (Math.random() < 0.7) tb.served.push({ seat: s, drink: U.pick(drinks), member: m });
          }
          tb.group = gr;
          groups.push(gr);
        });
        return { tables, groups };
      };
      const meat = (st) => ({ type: 'ing', kind: 'meat', state: st, cook: 1 });
      // açık olan ocak ve tezgahlar: sahne dükkanın o anki seviyesine uyar
      const inKit = (t) => this.stations.filter((q) => q.type === t && q.x <= G.AREAS[0].div).sort((p, q) => p.y - q.y || p.x - q.x);
      const stoves = inKit('stove').slice(0, 4), boards = inKit('board').slice(0, 2), pass = inKit('pass');
      const cast = stoves.slice(0, 2).map((q, i) => actor(i, 'chef', q.x, q.y - 1, 'down'));
      if (boards[0]) cast.push(actor(2, 'chef', boards[0].x, boards[0].y - 1, 'down', { working: true }));
      cast.push(actor(3, 'chef', 7.6, 3, 'right', { hold: plate('burger'), walk: [7.6, 12.1, 3, 0.4, 3.6] }));
      const kitchen = {
        clock: 11.5,
        players: cast,
        items: stoves.map((q, i) => [q, meat(i % 2 ? 'cooked' : 'raw')])
          .concat(boards.map((q, i) => [q, i ? { type: 'ing', kind: 'lettuce', state: 'chopped' } : { type: 'ing', kind: 'tomato', state: 'raw', prog: 0.5 }]))
          .concat(pass.slice(0, 2).map((q, i) => [q, plate(i ? 'salad' : 'burger')])),
        steam: stoves.map((q) => [q.x, q.y]),
        tables: null, groups: [],
      };
      const lunch = salonTables(() => true, 0.1);
      const salon = {
        clock: 13, ...lunch,
        players: [
          actor(1, 'waiter', 14.5, 5, 'right', { hold: plate('cburger'), walk: [14.5, 27, 5, 0, 4.2] }),
          actor(0, 'waiter', 27.5, 12, 'left', { hold: plate('salad'), walk: [27.5, 18, 12, 0.6, 4.2] }),
        ],
        items: [],
      };
      const eve = salonTables((i) => i % 3 !== 1, 0.35);
      const night = {
        clock: 21.95, ...eve,
        players: [actor(2, 'waiter', 26, 12, 'left', { hold: plate('burger'), walk: [26, 16.5, 12, 0, 3.8] })],
        items: [],
      };
      const Y = G.AREAS[D.YARD];
      const yard = {
        clock: 20.4, area: D.YARD, tables: [], groups: [],
        players: [
          actor(0, 'chef', Y.gx + 1, 1, 'down', { smoke: { t: 0 } }),
          actor(1, 'waiter', Y.gx + 1.75, 4.1, 'left', { smoke: { t: 1.6 } }),
        ],
        items: [],
      };
      return { kitchen, salon, night, yard };
    },
    // geçici durum: yalnızca çizim süresince
    // önce eski durum kaydedilir, sonra sahne konur; çizim hata verse de finally ile geri gelir
    filmSave(set) {
      return { players: this.players, groups: this.groups, bots: this.bots, workers: this.workers, couriers: this.couriers, walkers: this.walkers, clock: this.clock, tables: this.tables, views: this.views, items: set.items.map(([s]) => [s, s.item]) };
    },
    filmApply(set) {
      this.players = set.players; this.groups = set.groups; this.bots = []; this.workers = []; this.couriers = []; this.walkers = [];
      this.clock = set.clock; this.views = null;
      if (set.tables) this.tables = set.tables;
      for (const [s, it] of set.items) s.item = it;
    },
    filmRestore(sv) {
      for (const [s, it] of sv.items) s.item = it;
      this.players = sv.players; this.groups = sv.groups; this.bots = sv.bots; this.workers = sv.workers; this.couriers = sv.couriers; this.walkers = sv.walkers;
      this.clock = sv.clock; this.tables = sv.tables; this.views = sv.views;
    },

    // ---------- akış ----------
    updFilm(dt) {
      const f = this.film;
      if (f.hold) return; // ekran görüntüsü için dondurulmuş kare
      if (!f.audio) { f.audio = true; K.Radio.stop(); A.Music.stop(0.3); }
      f.t += dt;
      const t = f.t;
      const si = SHOTS.findIndex((s) => t < s.t1);
      if (si !== f.shot) { f.shot = si; if (si > 0) FX.clear(); }
      const cue = (k, at, fn) => { if (t >= at && !f.cues[k]) { f.cues[k] = true; fn(); } };
      // açılış töreni: davul, makas, fanfar
      const ot = this.filmOpenT(t);
      if (t < SHOTS[0].t1) {
        if (ot > 1.7 && ot < 3.4) { const r = Math.floor(ot * 15); if (r !== f.roll) { f.roll = r; A.play('drum', { p: 1 + (ot - 1.7) * 0.4 }); } }
        if (ot > 3.45) cue('cut', 0, () => {
          A.play('snip'); A.play('fanfare'); A.play('cheer', { v: 1.1 });
          for (let i = 0; i < 6; i++) FX.burst(W / 2 + U.rand(-420, 420), 380 + U.rand(-120, 60), { n: 22, color: ['#ff5b4a', '#ffc83d', '#2fbf71', '#3d7bff', '#ffffff', '#ff8ac4'], speed: [120, 420], size: 7, life: [1.2, 2.2], g: 260, shape: 'rect' });
          Voice.say(['cm_hayirli'], { prio: true });
          A.Music.play('upbeat');
        });
        if (this.crowd) for (const c of this.crowd) C.step(c.anim, 0, 0, dt, 150);
      }
      cue('k0', 6.0, () => { A.play('whoosh'); A.play('sizzleIn'); A.play('orderbell', { v: 0.7 }); });
      for (const at of [6.7, 7.3, 7.9, 8.5]) cue('ch' + at, at, () => A.play('chop', { p: U.rand(0.95, 1.1) }));
      cue('k1', 9.5, () => A.play('ding'));
      cue('s0', 10.5, () => { A.play('whoosh', { p: 1.1 }); A.play('doorbell', { v: 0.8 }); });
      cue('s1', 11.8, () => A.play('yum', { p: 1.05 }));
      cue('s2', 13.4, () => A.play('register'));
      cue('n0', 14.7, () => { A.play('whoosh', { p: 0.9 }); A.play('chime', { p: 0.8, v: 0.4 }); });
      cue('y0', 18.5, () => A.play('whoosh', { p: 0.85 }));
      cue('y1', 18.9, () => A.play('flick'));
      cue('y2', 19.9, () => A.play('exhale'));
      CARDS.forEach((c, i) => cue('g' + i, 21.55 + i * 0.42, () => A.play('card', { p: 1 + i * 0.06 })));
      cue('g9', 23.4, () => A.play('powerup', { v: 0.6 }));
      cue('e0', 24.0, () => { A.play('whoosh', { p: 0.8 }); A.play('chime', { p: 1.2, v: 0.5 }); });
      cue('e1', LEN - 1.2, () => A.Music.stop(1.1));
      // sahne hareketleri
      const sh = SHOTS[Math.max(0, si)];
      const lt = t - sh.t0;
      const set = f.sets[sh.id];
      if (set) {
        for (const o of set.players) {
          if (o.walk) {
            const [x0, x1, ty, s0, s1] = o.walk;
            const k = U.clamp((lt - s0) / (s1 - s0), 0, 1);
            const nx = tc(lerp(x0, x1, k)), vx = (nx - o.x) / Math.max(dt, 1e-3);
            o.x = nx; o.y = tc(ty);
            C.step(o.anim, k > 0 && k < 1 ? vx : 0, 0, dt, 220);
            if (k >= 1) o.anim.dir = x1 > x0 ? 'right' : 'left';
          } else C.step(o.anim, 0, 0, dt, 220);
          if (o.smoke) o.smoke.t += dt;
        }
        for (const gr of set.groups) for (const m of gr.members) { m.eatT = Math.min(6, m.eatT + dt * 0.5); C.step(m.anim, 0, 0, dt, 150); }
        // ocaklardan buhar, avluda duman
        if (sh.id === 'kitchen' && set.steam.length && Math.random() < dt * 7) {
          const [x, y] = U.pick(set.steam);
          FX.burst(tc(x), y * TS - 6, { n: 1, color: ['rgba(255,255,255,0.55)'], speed: [18, 46], angle: -Math.PI / 2, spread: 0.7, size: 9, size2: 26, life: [0.8, 1.4], g: -24 });
        }
        if (sh.id === 'yard') {
          for (const o of set.players) {
            const ph = o.smoke.t % 2.6;
            if (ph > 1.5 && ph - dt <= 1.5) FX.burst(o.x + 16, o.y - 62, { n: 5, color: ['rgba(235,235,240,0.6)', 'rgba(210,210,220,0.5)'], speed: [14, 40], angle: -Math.PI / 2, spread: 0.9, size: 8, size2: 26, life: [1, 1.7], g: -18 });
          }
        }
      }
      let skip = false;
      if (t > 0.6) for (const o of this.players) if (o.p.in.pressed('a') || o.p.in.pressed('b')) skip = true;
      if (t >= LEN || skip) this.endFilm();
    },
    filmOpenT(t) { return 0.95 + t * 0.95; },

    // ---------- çizim ----------
    drawFilm(g) {
      const f = this.film, t = f.t;
      const si = SHOTS.findIndex((s) => t < s.t1);
      const sh = SHOTS[si < 0 ? SHOTS.length - 1 : si];
      const lt = t - sh.t0, dur = sh.t1 - sh.t0, k = U.clamp(lt / dur, 0, 1);
      g.fillStyle = '#000000'; g.fillRect(0, 0, W, H);
      if (sh.id === 'open') {
        const pt = this.phaseT, pn = this.name;
        this.phaseT = this.filmOpenT(t); this.name = f.shop;
        try { this.drawOpening(g); } finally { this.phaseT = pt; this.name = pn; }
      } else if (sh.id === 'grow') this.drawFilmCards(g, lt);
      else if (sh.id === 'end') this.drawFilmEnd(g, lt);
      else {
        const set = f.sets[sh.id], e = ease(k);
        const Y = G.AREAS[D.YARD];
        const cam = {
          kitchen: [0, lerp(9.9, 9.3, e), lerp(6.2, 5.6, e), lerp(1.55, 1.85, e)],
          salon: [0, lerp(15.5, 22.5, e), lerp(7.6, 7.2, e), lerp(1.3, 1.36, e)],
          night: [0, lerp(20.5, 21, e), lerp(9.6, 9.0, e), lerp(1.62, 1.3, e)],
          // avlu çekimi mutfağın sol duvarına bakar: solda dar avlu, sağda mutfak kapısı ve ocaklar
          yard: [0, lerp(4.6, 4.2, e), lerp(4.5, 4.3, e), lerp(1.5, 1.65, e)],
        }[sh.id];
        const v = { x: 0, y: 0, w: W, h: H, area: cam[0], cx: cam[1] * TS, cy: cam[2] * TS, z: cam[3], uiS: 1 };
        const yv = sh.id === 'yard' ? this.attachYard(v) : null;
        const sv = this.filmSave(set);
        try {
          this.filmApply(set);
          if (yv) this.drawView(g, yv, true);
          this.drawView(g, v, true);
          if (sh.id === 'yard' && lt > 1.5) {
            const o = set.players[1];
            const [sx, sy] = this.toScreen(yv || v, o.x, o.y - 118);
            this.filmBubble(g, sx, sy, 'Oh be, rahatladım', Math.min(1, (lt - 1.5) * 4));
          }
        } finally { this.filmRestore(sv); }
      }
      this.drawFilmFrame(g, t, sh, lt, dur);
    },
    filmBubble(g, x, y, text, a) {
      g.save();
      g.globalAlpha = a;
      g.font = FX.font(30, 800, true);
      const w = g.measureText(text).width + 48, h = 60;
      const s = 0.85 + 0.15 * ease(a);
      g.translate(x, y); g.scale(s, s);
      FX.rr(g, -w / 2, -h, w, h, 22); g.fillStyle = '#fffdf8'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      g.beginPath(); g.moveTo(-12, -2); g.lineTo(0, 18); g.lineTo(12, -2); g.closePath(); g.fillStyle = '#fffdf8'; g.fill();
      g.beginPath(); g.moveTo(-12, 0); g.lineTo(0, 18); g.lineTo(12, 0); g.stroke();
      FX.text(g, text, 0, -h / 2 + 1, 30, INK, { body: true, weight: 800, shadow: false });
      g.restore();
    },
    // büyüme: dört geliştirme kartı sırayla açılır
    drawFilmCards(g, lt) {
      const bg = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100);
      bg.addColorStop(0, '#2a2f45'); bg.addColorStop(1, '#0d0f18');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.save();
      g.globalAlpha = 0.07; g.strokeStyle = '#ffffff'; g.lineWidth = 2;
      for (let x = -200 + ((lt * 40) % 120); x < W + 200; x += 120) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x - 300, H); g.stroke(); }
      g.restore();
      const cw = 360, chh = 440, gap = 40, x0 = W / 2 - (CARDS.length * cw + (CARDS.length - 1) * gap) / 2;
      CARDS.forEach((c, i) => {
        const a = U.clamp((lt - 0.15 - i * 0.42) / 0.38, 0, 1);
        if (a <= 0) return;
        const e = U.ease.outBack(a);
        const cx = x0 + i * (cw + gap) + cw / 2, cy = 470 + (1 - e) * 120;
        g.save();
        g.globalAlpha = Math.min(1, a * 1.6);
        g.translate(cx, cy); g.rotate((1 - e) * (i % 2 ? 0.08 : -0.08));
        FX.rr(g, -cw / 2 + 6, -chh / 2 + 10, cw, chh, 26); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill();
        FX.rr(g, -cw / 2, -chh / 2, cw, chh, 26); g.fillStyle = '#fffdf8'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
        FX.rr(g, -cw / 2 + 24, -chh / 2 + 24, cw - 48, 230, 18); g.fillStyle = '#f1e6cf'; g.fill();
        Art.shopIcon(g, c.icon, 0, -chh / 2 + 139, 150, lt);
        FX.text(g, c.n, 0, 72, 38, INK, { shadow: false });
        FX.text(g, c.s, 0, 122, 22, 'rgba(27,30,46,0.6)', { body: true, weight: 800, shadow: false });
        g.restore();
      });
    },
    // kapanış: gece salonu yavaşça uzaklaşır, üstünde oyunun adı
    drawFilmEnd(g, lt) {
      const set = this.film.sets.night;
      const z = 1.12 - 0.08 * ease(U.clamp(lt / 2.5, 0, 1));
      const v = { x: 0, y: 0, w: W, h: H, area: 0, cx: 15 * TS, cy: 7.6 * TS, z, uiS: 1 };
      const sv = this.filmSave(set);
      try { this.filmApply(set); this.drawView(g, v, true); } finally { this.filmRestore(sv); }
      const sh = g.createLinearGradient(0, 0, 0, H);
      sh.addColorStop(0, 'rgba(10,12,20,0.72)'); sh.addColorStop(0.5, 'rgba(10,12,20,0.86)'); sh.addColorStop(1, 'rgba(10,12,20,0.72)');
      g.fillStyle = sh; g.fillRect(0, 0, W, H);
      const a1 = U.clamp((lt - 0.15) / 0.4, 0, 1), a2 = U.clamp((lt - 0.45) / 0.45, 0, 1), a3 = U.clamp((lt - 0.95) / 0.4, 0, 1);
      g.save(); g.globalAlpha = a1;
      FX.text(g, 'Hikaye Modu', W / 2, 380 - (1 - a1) * 14, 30, GOLD, { body: true, weight: 800, shadow: false });
      g.restore();
      g.save(); g.globalAlpha = a2;
      const s = 0.92 + 0.08 * U.ease.outBack(a2);
      g.translate(W / 2, 500); g.scale(s, s);
      FX.text(g, 'Mutfak Kaosu', 0, 0, 150, GOLD, { stroke: INK, sw: 14, shadow: false });
      g.restore();
      g.save(); g.globalAlpha = a3;
      g.fillStyle = GOLD; g.fillRect(W / 2 - 60, 600, 120, 5);
      FX.text(g, '100 gün, bir dükkan, dört kişi', W / 2, 660, 36, CREAM, { body: true, weight: 800, shadow: false });
      FX.text(g, '1 - 4 oyuncu · Aynı ekran', W / 2, 712, 24, 'rgba(244,236,220,0.6)', { body: true, weight: 800, shadow: false });
      g.restore();
    },
    // sinema şeridi, alt yazı, geçişler
    drawFilmFrame(g, t, sh, lt, dur) {
      const bar = BAR * Math.min(1, t * 2);
      g.fillStyle = '#000000';
      g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
      if (sh.cap) {
        const c0 = sh.c0 != null ? sh.c0 : 0.25, c1 = sh.c1 != null ? sh.c1 : dur - 0.2;
        const a = U.clamp(Math.min((lt - c0) / 0.35, (c1 - lt) / 0.3), 0, 1);
        if (a > 0 && sh.stamp) {
          // açılışta alt yazı yerine sol üstte yer damgası: sahnenin altında karakterler var
          g.save();
          g.globalAlpha = a;
          const x = 64 - (1 - ease(a)) * 16, y = bar + 64;
          g.fillStyle = GOLD; g.fillRect(x, y - 30, 6, 76);
          FX.text(g, sh.kick, x + 26, y - 12, 24, GOLD, { align: 'left', body: true, weight: 800, stroke: 'rgba(10,12,20,0.7)', sw: 5 });
          FX.text(g, sh.cap, x + 26, y + 28, 40, CREAM, { align: 'left', stroke: 'rgba(10,12,20,0.85)', sw: 8 });
          g.restore();
        } else if (a > 0) {
          const y = H - bar - 86 + (1 - ease(a)) * 18;
          g.save();
          g.globalAlpha = a;
          g.font = FX.font(50, 900, false);
          const w = Math.max(g.measureText(sh.cap).width, 200);
          const sg = g.createLinearGradient(0, y - 90, 0, y + 50);
          sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.5)');
          g.fillStyle = sg; g.fillRect(W / 2 - w / 2 - 160, y - 90, w + 320, 140);
          FX.text(g, sh.kick, W / 2, y - 52, 24, GOLD, { body: true, weight: 800 });
          FX.text(g, sh.cap, W / 2, y, 50, CREAM, { stroke: 'rgba(10,12,20,0.85)', sw: 8 });
          g.restore();
        }
      }
      if (bar > 40 && t > 0.6 && t < LEN - 0.8) FX.text(g, 'A: Geç', W - 60, H - bar / 2, 22, 'rgba(244,236,220,0.55)', { align: 'right', body: true, weight: 800, shadow: false });
      // kesmelerde kısa karartma
      let dip = 0;
      for (let i = 1; i < SHOTS.length; i++) dip = Math.max(dip, 1 - Math.abs(t - SHOTS[i].t0) / 0.16);
      if (t < 0.5) dip = Math.max(dip, 1 - t / 0.5);
      if (t > LEN - 0.6) dip = Math.max(dip, (t - (LEN - 0.6)) / 0.6);
      if (dip > 0) { g.fillStyle = 'rgba(0,0,0,' + U.clamp(dip, 0, 1) + ')'; g.fillRect(0, 0, W, H); }
    },
  };
  function tc(x) { return x * TS + TS / 2; }
  Object.assign(K.Kitchen.prototype, Film);
})();
