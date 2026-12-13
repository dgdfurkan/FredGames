/* Mutfak Kaosu: dünya. Katlar tek bir ızgarada yan yana durur; merdiven ve kapılar geçit olarak bağlanır.
   Burada harita kurulumu, masalar, yol bulma, kamera ve görünümler, zemin ön çizimi ve gece ışığı var. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX;
  const K = FG.K, D = K.D, Art = K.Art;
  const TS = D.TS, INK = '#1b1e2e', GAP = 3, GH = 16, HUD = D.HUD_H, W = 1920, H = 1080;

  // ---------- ızgara ----------
  const AREAS = D.AREAS.map((a) => Object.assign({}, a, { w: a.map[0].length, h: a.map.length }));
  let gx = 0;
  for (const a of AREAS) { a.gx = gx; gx += a.w + GAP; }
  const GW = gx - GAP;
  const ROWS = [];
  for (let y = 0; y < GH; y++) {
    let r = '';
    for (const a of AREAS) r += (y < a.h ? a.map[y] : ' '.repeat(a.w)) + ' '.repeat(GAP);
    ROWS.push(r.slice(0, GW));
  }
  const BASE_ROWS = ROWS.slice();
  // her istasyonun ilk haritadaki sırası: hangi ocağın açık olduğu bu sıraya göre belirlenir.
  // yer değiştirince sıra da parçayla birlikte taşınır, böylece açık ocak taşındığı yerde açık kalır.
  const RANK = [];
  const CH = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? ' ' : ROWS[y][x]);
  const HALL = { ',': 1, ';': 1, ':': 1, '_': 1, '~': 1 };
  // mutfak düzeni: oyuncunun yer değiştirdiği istasyonlar haritaya işlenir (mutfak 0. sütundan başlar)
  const applyKitchen = (swaps) => {
    for (let y = 0; y < GH; y++) ROWS[y] = BASE_ROWS[y];
    if (!RANK.length) {
      const seen = {};
      for (let y = 0; y < GH; y++) { RANK.push([]); for (let x = 0; x < GW; x++) { const c = BASE_ROWS[y][x]; seen[c] = (seen[c] || 0) + 1; RANK[y].push(seen[c]); } }
    }
    const rank = RANK.map((r) => r.slice());
    for (const [x1, y1, x2, y2] of swaps || []) {
      if (!kitMovable(x1, y1) || !kitMovable(x2, y2) || kitClass(x1, y1) !== kitClass(x2, y2)) continue;
      const a = ROWS[y1][x1], b = ROWS[y2][x2];
      const put = (x, y, c) => { ROWS[y] = ROWS[y].slice(0, x) + c + ROWS[y].slice(x + 1); };
      put(x1, y1, b); put(x2, y2, a);
      const r = rank[y1][x1]; rank[y1][x1] = rank[y2][x2]; rank[y2][x2] = r;
    }
    return rank;
  };
  // taşınabilir mutfak parçası: duvar, kapı, servis penceresi ve raf hariç her istasyon ve kasa
  const KIT_FIXED = { '#': 1, '+': 1, X: 1, V: 1, H: 1, '!': 1, '.': 1, ' ': 1 };
  const kitMovable = (x, y) => {
    const a = AREAS[0];
    if (x < 0 || y < 0 || x >= a.div || y >= a.h) return false;
    const c = CH(x, y);
    return !KIT_FIXED[c] && !(c === 'k' && y === a.h - 1);
  };
  // duvara dayalı parçalar kendi aralarında, ortadaki adalar kendi aralarında yer değiştirir
  const kitClass = (x, y) => (x === 0 || y === 0 || y === AREAS[0].h - 1 ? 'wall' : 'island');
  const ST = { '@': 'radio', '*': 'ashtray', '=': 'bench', W: 'pc', O: 'stove', R: 'fryer', I: 'oven', U: 'pot', K: 'board', S: 'sink', M: 'dishwasher', D: 'rack', Q: 'trash', P: 'pack', C: 'counter', X: 'pass', V: 'return', H: 'shelf', Z: 'wardrobe', k: 'backdoor', G: 'glass', A: 'ayran', N: 'lemon', T: 'tea', f: 'fridge', J: 'cabinet', L: 'phone' };
  const WALLS = { '#': 1, h: 1, w: 1, g: 1, r: 1 };
  const DOOR_CH = { Y: 1, B: 1, '!': 1 };
  const CRATE_CH = 'abcdefghijklmnopq';
  const tc = (t) => (t + 0.5) * TS;
  const tileOf = (v) => Math.floor(v / TS);
  const areaAt = (x) => { for (const a of AREAS) if (x >= a.gx && x < a.gx + a.w) return a.id; return -1; };
  // girişin önündeki sokak: müşteri ve kuryeler buradan girer
  const G0 = AREAS[0];
  const ENTRY = G0.entry.map(([x, y]) => [G0.gx + x, y]);
  const QUEUE = G0.queue.map(([x, y]) => [G0.gx + x, y]);
  const BACKDOOR = (() => { for (let x = 0; x < G0.w; x++) if (G0.map[14][x] === 'k') return [x, 14]; return [8, 14]; })();
  // geçitler: kapı/merdiven karesi ve önündeki yürünür kare
  const front = (aid, x, y) => {
    const a = AREAS[aid];
    if (y === 0) return [a.gx + x, 1];
    if (x === 0) return [a.gx + 1, y];
    if (x === a.w - 1) return [a.gx + a.w - 2, y];
    return [a.gx + x, y - 1];
  };
  const PORTALS = D.PORTALS.map((p) => ({ a: p.a[0], b: p.b[0], ta: [AREAS[p.a[0]].gx + p.a[1], p.a[2]], tb: [AREAS[p.b[0]].gx + p.b[1], p.b[2]], fa: front(...p.a), fb: front(...p.b) }));
  // süs bitkileri ve ağaçlar (alan koordinatı)
  const DECO = { 0: [[28, 13, 'plant'], [15, 12, 'plant']], 1: [[22, 1, 'tree'], [22, 13, 'tree'], [12, 13, 'flowers'], [17, 13, 'flowers']], 2: [[1, 13, 'plant'], [22, 13, 'plant']], 3: [[22, 1, 'planter'], [22, 13, 'planter'], [1, 13, 'planter']], 4: [[1, 6, 'plant'], [9, 5, 'tree'], [4, 6, 'flowers'], [6, 6, 'flowers'], [9, 2, 'planter']] };
  const KLAMPS = [[6, 2], [6, 6], [6, 10], [2, 12], [10, 12]];

  K.G = { AREAS, GW, GH, ROWS, CH, tc, tileOf, areaAt, PORTALS, ENTRY, QUEUE, BACKDOOR, HUD, DOOR_CH, applyKitchen, kitMovable, kitClass, YARD: D.YARD };

  const World = {
    lv(id) { return (this.up && this.up[id]) | 0; },
    // yağmurlu günde bahçe kapalı
    areaOpen(a) { return a === 0 || a === D.YARD || (D.AREA_UP[a] && this.lv(D.AREA_UP[a]) >= 1 && !(a === 1 && this.event && this.event.id === 'rain')); },
    tableCount(a) { return a === 0 ? 4 + this.lv('tables0') : a === D.YARD ? 0 : this.areaOpen(a) ? 4 + this.lv('tables' + a) : 0; },
    defaultLayout(a) { return AREAS[a].tables.map((t) => t.slice()); },

    // ---------- kurulum ----------
    buildWorld() {
      const rank = applyKitchen(this.kit);
      this._rows = null;
      const N = GW * GH;
      this.st = new Array(N).fill(null);
      this.obj = new Array(N).fill(null);
      this.deco = new Map();
      this.stations = [];
      const count = {
        stove: D.stoveCount(this.lv('stove')), fryer: D.fryerCount(this.lv('fryer')), oven: D.ovenCount(this.lv('oven')),
        board: D.boardCount(this.lv('knife')), pot: D.potCount(this.lv('pot')), sink: D.sinkCount(this.lv('sink')),
        dishwasher: this.lv('dishwasher') ? 1 : 0, fridge: this.lv('fridge') ? 1 : 0, tea: this.lv('tea') ? 1 : 0,
      };
      const used = this.usedKinds();
      const keep = this.keepSt || {};
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const ch = ROWS[y][x];
        const aid = areaAt(x);
        let s = null;
        const ci = CRATE_CH.indexOf(ch);
        // kasa harfleri yalnızca mutfak bölümünde geçerli (salondaki h duvardır, alttaki k arka kapıdır)
        if (aid === 0 && ci >= 0 && x < G0.div && !(y === G0.h - 1 && ch === 'k')) s = { type: 'crate', kind: D.CRATE_ORDER[ci], closed: !used.has(D.CRATE_ORDER[ci]) };
        else if (ST[ch]) {
          let type = ST[ch];
          if (count[type] != null) {
            // aynı harfli istasyonların ilk haritadaki sırası (taşınsa da değişmez)
            const n = rank[y][x];
            if (n > count[type]) type = ch === 'f' || ch === 'T' ? 'bar' : 'counter';
          }
          s = { type };
        } else if (WALLS[ch]) s = { type: 'wall', kind: ch };
        else if (ch === 'Y') s = { type: 'stairs' };
        else if (ch === 'B') s = { type: 'gdoor' };
        else if (ch === '!') s = { type: 'ydoor' };
        else if (ch === 'E' || ch === '+') s = null;
        if (!s) continue;
        s.x = x; s.y = y; s.area = aid; s.item = null;
        const old = keep[y * GW + x];
        if (old && old.type === s.type && s.type !== 'wall') {
          // gün sonunda kasa stokları ve dolap durumu korunur
          if (s.type === 'crate') s.stock = old.stock;
          if (s.type === 'cabinet') s.sets = old.sets;
        }
        this.initStation(s);
        this.st[y * GW + x] = s;
        if (s.type !== 'wall' && s.type !== 'stairs' && s.type !== 'gdoor' && s.type !== 'ydoor') this.stations.push(s);
      }
      // duvar komşulukları
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const s = this.st[y * GW + x];
        if (!s || s.type !== 'wall') continue;
        const same = (xx, yy) => { const q = xx >= 0 && yy >= 0 && xx < GW && yy < GH && this.st[yy * GW + xx]; return !!q && (q.type === 'wall' || q.type === 'stairs' || q.type === 'gdoor' || q.type === 'ydoor') && (q.type !== 'wall' || (q.kind === '#') === (s.kind === '#')); };
        s.mask = (same(x - 1, y) ? 1 : 0) | (same(x + 1, y) ? 2 : 0) | (same(x, y - 1) ? 4 : 0) | (same(x, y + 1) ? 8 : 0);
      }
      const of = (t) => this.stations.filter((s) => s.type === t);
      this.racks = of('rack');
      this.sinks = of('sink');
      this.passes = of('pass');
      this.retWin = of('return')[0];
      this.crates = of('crate');
      this.shelves = of('shelf');
      this.packs = of('pack');
      this.dws = of('dishwasher');
      this.fridgeSt = of('fridge')[0] || null;
      this.phoneSt = of('phone')[0] || null;
      this.cabinets = of('cabinet');
      this.pcSt = of('pc')[0];
      this.ashtrays = of('ashtray').concat(of('bench'));
      this.crateOf = {};
      for (const c of this.crates) this.crateOf[c.kind] = c;
      // masalar
      this.tables = [];
      let n = 0;
      for (const a of AREAS) {
        if (!this.areaOpen(a.id)) continue;
        const lay = (this.layout && this.layout[a.id]) || this.defaultLayout(a.id);
        const cnt = Math.min(this.tableCount(a.id), lay.length);
        for (let i = 0; i < cnt; i++) {
          const [x, y, seats] = lay[i];
          this.tables.push(this.makeTable(++n, a.id, a.gx + x, y, seats));
        }
      }
      for (const tb of this.tables) {
        for (const [x, y] of tb.tiles) this.obj[y * GW + x] = { kind: 'table', t: tb };
        tb.chairs.forEach((c, i) => (this.obj[c.y * GW + c.x] = { kind: 'chair', t: tb, seat: i }));
      }
      for (const a of AREAS) {
        if (!this.areaOpen(a.id)) continue;
        for (const [x, y, kind] of DECO[a.id] || []) this.deco.set(y * GW + a.gx + x, kind);
      }
      this.portals = PORTALS.filter((p) => this.areaOpen(p.a) && this.areaOpen(p.b));
      this.portalAt = new Map();
      for (const p of this.portals) {
        this.portalAt.set(p.fa[1] * GW + p.fa[0], p.fb);
        this.portalAt.set(p.fb[1] * GW + p.fb[0], p.fa);
      }
      this.lamps = this.makeLamps();
      this.rowSt = [];
      for (let y = 0; y < GH; y++) this.rowSt.push(this.stations.filter((s) => s.y === y));
      this.statics = [];
      for (let i = 0; i < N; i++) { const s = this.st[i]; if (s) this.statics.push(s); }
    },
    initStation(s) {
      if (s.type === 'pot') { s.kind = null; s.n = 0; s.cook = 0; s.ready = false; s.portions = 0; s.by = null; }
      if (s.type === 'sink') { s.dirty = 0; s.prog = 0; }
      if (s.type === 'return') s.dirty = 0;
      if (s.type === 'rack') s.clean = 0;
      if (s.type === 'dishwasher') { s.load = 0; s.run = 0; s.wait = 0; s.done = 0; }
      if (s.type === 'crate' && s.stock == null) s.stock = 0;
      if (s.type === 'crate') s.warned = 0;
      if (s.type === 'cabinet' && !s.sets) s.sets = [{ type: 'clean', dirt: 0 }, { type: 'clean', dirt: 0 }];
      if (s.type === 'shelf') s.bags = [];
      if (s.type === 'pack') s.bag = null;
      if (s.type === 'tea') s.cup = null;
    },
    makeTable(n, area, x, y, seats) {
      const tb = { id: n, n, area, x, y, seats, group: null, coins: 0, dirty: 0, served: [], tiles: [], chairs: [], stain: 0, sprayed: false, wipe: 0, qual: 'clean' };
      if (seats === 2) {
        tb.tiles.push([x, y]);
        tb.chairs.push({ x: x - 1, y, face: 'right' }, { x: x + 1, y, face: 'left' });
        tb.cx = tc(x);
      } else {
        tb.tiles.push([x, y], [x + 1, y]);
        tb.chairs.push({ x, y: y - 1, face: 'down' }, { x: x + 1, y: y - 1, face: 'down' }, { x, y: y + 1, face: 'up' }, { x: x + 1, y: y + 1, face: 'up' });
        tb.cx = (x + 1) * TS;
      }
      tb.cy = tc(y);
      return tb;
    },
    makeLamps() {
      const out = [];
      for (const tb of this.tables) out.push({ x: tb.cx, y: tb.cy - 30, r: tb.seats > 2 ? 190 : 150, a: tb.area, warm: true });
      for (const [x, y] of KLAMPS) out.push({ x: tc(x), y: tc(y), r: 230, a: 0, white: true });
      for (const a of AREAS) if (a.id === 0) for (const q of [[17, 0], [20, 0], [25, 0]]) out.push({ x: tc(a.gx + q[0]), y: tc(1), r: 170, a: 0, warm: true });
      // salonun ortasında tavan lambaları: gece salon aydınlık kalır
      for (const q of [[17, 4], [22, 4], [27, 4], [17, 9], [22, 9], [27, 9]]) out.push({ x: tc(G0.gx + q[0]), y: tc(q[1]), r: 260, a: 0, warm: true, ceil: true });
      // dükkanın önündeki sokak lambaları
      for (const q of [18.5, 28.5]) out.push({ x: tc(G0.gx + q), y: 15.3 * TS, r: 230, a: 0, warm: true });
      const Y = AREAS[D.YARD];
      out.push({ x: tc(Y.gx + 3), y: tc(1), r: 240, a: Y.id, warm: true }, { x: tc(Y.gx + 8), y: tc(4), r: 260, a: Y.id, warm: true });
      return out;
    },
    // menüdeki tariflerin kullandığı malzemeler; kullanılmayan kasalar kapalı durur
    usedKinds() {
      const set = new Set();
      for (const r of this.menuAll()) {
        if (r.base) { set.add(r.base); r.top.forEach((k) => set.add(k)); }
        else for (const k of r.parts) {
          if (k === 'soup_t') set.add('tomato');
          else if (k === 'soup_m') set.add('lentil');
          else set.add(k);
        }
      }
      return set;
    },

    // ---------- yürünebilirlik ----------
    cell(x, y) { return x < 0 || y < 0 || x >= GW || y >= GH ? null : this.st[y * GW + x]; },
    blockedAt(x, y) { const i = y * GW + x; return !!this.obj[i] || this.deco.has(i); },
    walkC(x, y) {
      if (x < 0 || y < 0 || x >= GW || y >= GH) return false;
      if (y === GH - 1) return ENTRY.some((e) => e[0] === x);
      const ch = ROWS[y][x];
      if (ch === 'E') return true;
      if (!HALL[ch]) return false;
      if (!this.areaOpen(areaAt(x))) return false;
      return !this.blockedAt(x, y);
    },
    walkK(x, y) {
      if (x === BACKDOOR[0] && y === BACKDOOR[1]) return true;
      return x >= 0 && y >= 0 && x < GW && y < GH && ROWS[y][x] === '.';
    },
    // genişlik öncelikli arama; geçitler (merdiven, bahçe kapısı) iki uç arasında tek adım sayılır
    path(sx, sy, tx, ty, kitchen) {
      if (sx === tx && sy === ty) return [];
      const N = GW * GH;
      if (!this._prev || this._prev.length !== N) this._prev = new Int32Array(N);
      const prev = this._prev;
      prev.fill(-1);
      const s0 = sy * GW + sx, t0 = ty * GW + tx;
      if (s0 < 0 || s0 >= N || t0 < 0 || t0 >= N) return null;
      const q = this._q || (this._q = new Int32Array(N));
      let qh = 0, qt = 0;
      q[qt++] = s0;
      prev[s0] = s0;
      const ok = kitchen ? (x, y) => this.walkK(x, y) : (x, y) => this.walkC(x, y);
      while (qh < qt) {
        const c = q[qh++];
        if (c === t0) break;
        const cx = c % GW, cy = (c / GW) | 0;
        for (let d = 0; d < 5; d++) {
          let ni;
          if (d < 4) {
            const nx = cx + (d === 0 ? 1 : d === 1 ? -1 : 0), ny = cy + (d === 2 ? 1 : d === 3 ? -1 : 0);
            if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
            ni = ny * GW + nx;
            if (prev[ni] !== -1) continue;
            if (ni !== t0 && !ok(nx, ny)) continue;
          } else {
            if (kitchen) continue;
            const p = this.portalAt.get(c);
            if (!p) continue;
            ni = p[1] * GW + p[0];
            if (prev[ni] !== -1) continue;
          }
          prev[ni] = c;
          q[qt++] = ni;
        }
      }
      if (prev[t0] === -1) return null;
      const out = [];
      for (let c = t0; c !== s0; c = prev[c]) out.push([c % GW, (c / GW) | 0]);
      return out.reverse();
    },
    nearestWalk(tx, ty, area) {
      if (this.walkC(tx, ty)) return [tx, ty];
      let best = null, bd = 1e9;
      for (let yy = ty - 3; yy <= ty + 3; yy++) for (let xx = tx - 3; xx <= tx + 3; xx++) {
        if (!this.walkC(xx, yy) || yy >= GH - 1) continue;
        if (area != null && areaAt(xx) !== area) continue;
        const dd = Math.abs(xx - tx) + Math.abs(yy - ty);
        if (dd < bd) { bd = dd; best = [xx, yy]; }
      }
      return best;
    },
    // oyuncu çarpışması
    solidFor(o, x, y) {
      if (x < 0 || y < 0 || x >= GW || y >= GH - 1) return true;
      if (this.blockedAt(x, y)) return true;
      const ch = ROWS[y][x];
      if (ch === '+') return o.role === 'chef';
      if (ch === '.') return false;
      if (HALL[ch]) return !this.areaOpen(areaAt(x));
      return true;
    },
    // masa yerleşimi geçerli mi: masa ve sandalyeler zeminde, yollar açık, her sandalyeye ulaşılabiliyor
    validLayout(aid, list) {
      const a = AREAS[aid];
      const occ = new Set();
      const res = new Set();
      for (const [x0, y0, x1, y1] of a.reserve || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) res.add(y * GW + a.gx + x);
      for (const [x, y] of a.queue || []) res.add(y * GW + a.gx + x);
      const deco = new Set((DECO[aid] || []).map(([x, y]) => y * GW + a.gx + x));
      const floorOk = (x, y) => { const ch = CH(x, y); return HALL[ch] && !res.has(y * GW + x) && !deco.has(y * GW + x); };
      const tabs = list.map(([x, y, s], i) => this.makeTable(i + 1, aid, a.gx + x, y, s));
      for (const tb of tabs) {
        for (const [x, y] of tb.tiles) { const k = y * GW + x; if (!floorOk(x, y) || occ.has(k)) return 'Masa buraya sığmıyor'; occ.add(k); }
        for (const c of tb.chairs) { const k = c.y * GW + c.x; if (!floorOk(c.x, c.y) || occ.has(k)) return 'Sandalyeler sığmıyor'; occ.add(k); }
      }
      // ulaşılabilirlik: alanın girişinden (merdiven önü, kapı ya da sıra) bütün sandalyelere yol olmalı
      const start = aid === 0 ? [QUEUE[0][0], QUEUE[0][1]] : PORTALS.filter((p) => p.b === aid || p.a === aid).map((p) => (p.b === aid ? p.fb : p.fa))[0];
      if (!start) return null;
      const seen = new Set([start[1] * GW + start[0]]);
      const q = [start];
      while (q.length) {
        const [cx, cy] = q.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy, k = ny * GW + nx;
          if (seen.has(k) || areaAt(nx) !== aid) continue;
          const ch = CH(nx, ny);
          if (!HALL[ch] || deco.has(k)) continue;
          seen.add(k);
          if (occ.has(k)) continue; // sandalyeye girilir ama içinden geçilmez
          q.push([nx, ny]);
        }
      }
      for (const tb of tabs) for (const c of tb.chairs) if (!seen.has(c.y * GW + c.x)) return 'Bir sandalyeye yol kalmıyor';
      // geçitler ve istasyon önleri kapanmasın
      for (const p of PORTALS) for (const f of [p.fa, p.fb]) if (areaAt(f[0]) === aid && occ.has(f[1] * GW + f[0])) return 'Geçidin önü kapanıyor';
      return null;
    },

    // ---------- görünümler ve kamera ----------
    computeViews(dt) {
      const occ = [];
      for (const o of this.players) {
        const a = Math.max(0, areaAt(tileOf(o.x)));
        if (!occ.includes(a)) occ.push(a);
      }
      occ.sort((a, b) => a - b);
      const top = HUD + 4, hh = H - top;
      let rects;
      if (occ.length <= 1) rects = [[0, top, W, hh]];
      else if (occ.length === 2) rects = [[0, top, W / 2 - 3, hh], [W / 2 + 3, top, W / 2 - 3, hh]];
      else if (occ.length === 3) rects = [[0, top, W / 2 - 3, hh], [W / 2 + 3, top, W / 2 - 3, hh / 2 - 3], [W / 2 + 3, top + hh / 2 + 3, W / 2 - 3, hh / 2 - 3]];
      else rects = [[0, top, W / 2 - 3, hh / 2 - 3], [W / 2 + 3, top, W / 2 - 3, hh / 2 - 3], [0, top + hh / 2 + 3, W / 2 - 3, hh / 2 - 3], [W / 2 + 3, top + hh / 2 + 3, W / 2 - 3, hh / 2 - 3]];
      this.cams = this.cams || {};
      this.vrect = this.vrect || {};
      const prev = this.views || [];
      const ease = dt == null ? 1 : 1 - Math.exp(-11 * dt);
      this.views = occ.map((aid, i) => {
        const [tx, ty, tw, th] = rects[i];
        // yeni açılan görünüm kendi yerinde hafifçe büyüyerek belirir; düzen değişince görünümler kayarak yerleşir
        let r = this.vrect[aid];
        if (!r) {
          r = this.vrect[aid] = dt != null && prev.length
            ? { x: tx + tw * 0.04, y: ty + th * 0.04, w: tw * 0.92, h: th * 0.92, born: this.gt }
            : { x: tx, y: ty, w: tw, h: th, born: -9 };
        }
        r.x += (tx - r.x) * ease; r.y += (ty - r.y) * ease; r.w += (tw - r.w) * ease; r.h += (th - r.h) * ease;
        if (Math.abs(r.x - tx) + Math.abs(r.y - ty) + Math.abs(r.w - tw) + Math.abs(r.h - th) < 1) { r.x = tx; r.y = ty; r.w = tw; r.h = th; }
        const x = r.x, y = r.y, w = r.w, h = r.h;
        const a = AREAS[aid];
        const aw = a.w * TS, ah = a.h * TS + 44;
        const fit = Math.min(w / aw, h / ah);
        let z = occ.length === 1 ? Math.min(a.zmax || 1.05, fit) : Math.min(a.zmax || 9, Math.max(fit, w * h > 800000 ? 0.66 : 0.56));
        // dikey boşluk kalıyorsa biraz yaklaş: alan ekranı daha iyi doldurur
        if (occ.length > 1) z = Math.max(z, Math.min(h / ah, 0.8));
        // takip: bu alandaki oyuncuların ortası
        let mx = 0, my = 0, k = 0;
        for (const o of this.players) if (areaAt(tileOf(o.x)) === aid) { mx += o.x; my += o.y; k++; }
        if (!k) { mx = (a.gx + a.w / 2) * TS; my = (a.h / 2) * TS; } else { mx /= k; my /= k; }
        const vw = w / z, vh = h / z;
        const x0 = a.gx * TS, y0 = -44;
        const cx = vw >= aw ? x0 + aw / 2 : U.clamp(mx, x0 + vw / 2, x0 + aw - vw / 2);
        const cy = vh >= ah ? y0 + ah / 2 : U.clamp(my - 30, y0 + vh / 2, y0 + ah - vh / 2);
        let cam = this.cams[aid];
        if (!cam || dt == null || cam.gone) cam = this.cams[aid] = { x: cx, y: cy, z: r.born === this.gt ? z * 0.9 : z };
        else { cam.x = U.damp(cam.x, cx, 7, dt); cam.y = U.damp(cam.y, cy, 7, dt); cam.z = U.damp(cam.z, z, 7, dt); }
        return { x, y, w, h, area: aid, cx: cam.x, cy: cam.y, z: cam.z, uiS: U.clamp(0.95 / cam.z, 1, 1.7), born: r.born };
      });
      for (const key in this.vrect) if (!occ.includes(+key)) { delete this.vrect[key]; if (this.cams[key]) this.cams[key].gone = true; }
      return this.views;
    },
    viewTransform(g, v) {
      g.translate(v.x + v.w / 2, v.y + v.h / 2);
      g.scale(v.z, v.z);
      g.translate(-v.cx, -v.cy);
    },
    toScreen(v, wx, wy) { return [v.x + v.w / 2 + (wx - v.cx) * v.z, v.y + v.h / 2 + (wy - v.cy) * v.z]; },

    // ---------- zemin ön çizimi ----------
    floorCanvas(aid) {
      const cos = this.cos || {};
      const key = aid + '|' + (cos.floor || 'parke') + '|' + (cos.wall || 'krem');
      this.floors = this.floors || {};
      if (this.floors[aid] && this.floors[aid].key === key) return this.floors[aid].c;
      const a = AREAS[aid];
      const c = document.createElement('canvas');
      c.width = a.w * TS; c.height = a.h * TS;
      const g = c.getContext('2d');
      const fl = D.FLOORS.find((f) => f.id === cos.floor) || D.FLOORS[0];
      for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
        const ch = a.map[y][x];
        const px = x * TS, py = y * TS;
        if (aid === D.YARD) {
          // avlu: eski arnavut kaldırımı, aralarda yosun
          const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, r = n - Math.floor(n);
          g.fillStyle = '#7d7a72'; g.fillRect(px, py, TS, TS);
          for (let j = 0; j < 4; j++) {
            const sx = px + (j % 2) * 32 + ((y % 2) * 16), sy = py + Math.floor(j / 2) * 32;
            const k = (r * 7 + j * 0.37) % 1;
            g.fillStyle = k < 0.33 ? '#a9a398' : k < 0.66 ? '#b6b0a4' : '#9d978c';
            g.beginPath(); g.ellipse(sx + 16, sy + 16, 13.5, 12.5, k, 0, 6.283); g.fill();
            g.strokeStyle = 'rgba(40,36,30,0.35)'; g.lineWidth = 1.5; g.stroke();
          }
          if (r < 0.22) { g.fillStyle = 'rgba(70,120,50,0.55)'; g.fillRect(px + 30, py + 4, 4, 9); g.fillRect(px + 8, py + 34, 3, 7); }
        } else if (ch === '.' || (aid === 0 && (ch === '+' || x <= a.div))) {
          g.fillStyle = (x + y) % 2 ? '#e9e4da' : '#dcd6ca';
          g.fillRect(px, py, TS, TS);
          g.strokeStyle = 'rgba(120,110,95,0.18)'; g.lineWidth = 1.5;
          g.strokeRect(px + 0.75, py + 0.75, TS - 1.5, TS - 1.5);
        } else if (ch === ';' || (aid === 1)) {
          // bahçe: çim, taş yol
          const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const r = n - Math.floor(n);
          g.fillStyle = r < 0.5 ? '#7fb85a' : '#78b053';
          g.fillRect(px, py, TS, TS);
          g.fillStyle = 'rgba(40,90,30,0.25)';
          for (let i = 0; i < 4; i++) { const k = (r * 97 + i * 31) % 1; g.fillRect(px + 8 + ((k * 53) % 48), py + 10 + ((k * 71 + i * 13) % 44), 2, 6); }
          if (y >= 5 && y <= 9 && x <= 3) { g.fillStyle = "#c9b89a"; g.beginPath(); g.ellipse(px + TS / 2, py + TS / 2, 26, 20, r, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(80,60,40,0.4)'; g.lineWidth = 2; g.stroke(); }
        } else if (ch === '_' || aid === 3) {
          // teras: ahşap deck
          g.fillStyle = y % 2 ? '#b98552' : '#c4905c';
          g.fillRect(px, py, TS, TS);
          g.strokeStyle = 'rgba(70,40,20,0.35)'; g.lineWidth = 2;
          for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(px, py + (i * TS) / 4); g.lineTo(px + TS, py + (i * TS) / 4); g.stroke(); }
          g.beginPath(); g.moveTo(px + ((x * 23 + y * 11) % 3 + 1) * 16, py); g.lineTo(px + ((x * 23 + y * 11) % 3 + 1) * 16, py + TS / 4); g.stroke();
        } else {
          // salon zemini: kozmetik seçime göre
          const alt = (x + y) % 2;
          if (fl.kind === 'wood') {
            g.fillStyle = y % 2 ? fl.a : fl.b;
            g.fillRect(px, py, TS, TS);
            g.strokeStyle = 'rgba(60,30,10,0.22)'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(px, py + TS / 2); g.lineTo(px + TS, py + TS / 2); g.stroke();
            const off = ((x * 7 + y * 3) % 4) * 16;
            g.beginPath(); g.moveTo(px + off, py); g.lineTo(px + off, py + TS / 2); g.moveTo(px + ((off + 32) % 64), py + TS / 2); g.lineTo(px + ((off + 32) % 64), py + TS); g.stroke();
          } else if (fl.kind === 'marble') {
            g.fillStyle = alt ? fl.a : fl.b;
            g.fillRect(px, py, TS, TS);
            g.strokeStyle = 'rgba(120,115,105,0.28)'; g.lineWidth = 1.5;
            g.beginPath(); g.moveTo(px + ((x * 13) % 40), py); g.quadraticCurveTo(px + 30, py + 30, px + TS, py + ((y * 17) % 50)); g.stroke();
            g.strokeStyle = 'rgba(90,85,80,0.2)'; g.strokeRect(px + 0.5, py + 0.5, TS - 1, TS - 1);
          } else if (fl.kind === 'check') {
            g.fillStyle = alt ? fl.a : fl.b;
            g.fillRect(px, py, TS, TS);
          } else if (fl.kind === 'tile') {
            g.fillStyle = fl.a; g.fillRect(px, py, TS, TS);
            g.fillStyle = fl.b;
            g.beginPath(); g.moveTo(px + TS / 2, py + 8); g.lineTo(px + TS - 8, py + TS / 2); g.lineTo(px + TS / 2, py + TS - 8); g.lineTo(px + 8, py + TS / 2); g.closePath(); g.fill();
            g.fillStyle = fl.a; g.beginPath(); g.arc(px + TS / 2, py + TS / 2, 8, 0, 6.283); g.fill();
            g.strokeStyle = 'rgba(60,60,80,0.25)'; g.lineWidth = 1.5; g.strokeRect(px + 0.75, py + 0.75, TS - 1.5, TS - 1.5);
          } else {
            g.fillStyle = alt ? fl.a : fl.b; g.fillRect(px, py, TS, TS);
            g.strokeStyle = 'rgba(90,40,20,0.3)'; g.lineWidth = 2; g.strokeRect(px + 1, py + 1, TS - 2, TS - 2);
          }
        }
      }
      // giriş paspası ve kapı önü
      if (aid === 0) {
        for (const [x] of a.entry) { g.fillStyle = '#8a3b30'; g.fillRect(x * TS + 4, 13 * TS + 22, TS - 8, TS - 26); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x * TS + 4, 13 * TS + 22, TS - 8, TS - 26); }
      }
      this.floors[aid] = { key, c };
      return c;
    },

    // ---------- ışık ----------
    hourNow() { return this.clock == null ? this.openH || D.OPEN_H : this.clock; },
    // akşam ve gece: çarpma katmanı ve lamba parıltıları
    lightOf(h, outdoor) {
      const k = (a, b, t) => Math.round(a + (b - a) * U.clamp(t, 0, 1));
      // içerisi gece de aydınlık kalır, lambalar sıcak ışık havuzları yapar; dışarısı daha koyu
      const day = [255, 255, 255], warm = [255, 234, 204], dusk = outdoor ? [190, 168, 204] : [238, 226, 228], night = outdoor ? [124, 130, 186] : [212, 204, 232];
      let c, glow;
      if (h < 16.5) { c = day; glow = 0; }
      else if (h < 18.5) { const t = (h - 16.5) / 2; c = [k(255, warm[0], t), k(255, warm[1], t), k(255, warm[2], t)]; glow = 0; }
      else if (h < 20) { const t = (h - 18.5) / 1.5; c = [k(warm[0], dusk[0], t), k(warm[1], dusk[1], t), k(warm[2], dusk[2], t)]; glow = t * 0.6; }
      else { const t = (h - 20) / 1.2; c = [k(dusk[0], night[0], t), k(dusk[1], night[1], t), k(dusk[2], night[2], t)]; glow = 0.6 + U.clamp(t, 0, 1) * 0.4; }
      return { mul: c[0] > 250 && c[1] > 250 ? null : 'rgb(' + c.join(',') + ')', glow };
    },
    skyColor(h) {
      if (h < 16.5) return '#9fd3f0';
      if (h < 18.5) return U.mix('#9fd3f0', '#f6b57a', (h - 16.5) / 2);
      if (h < 20) return U.mix('#f6b57a', '#4a4f8a', (h - 18.5) / 1.5);
      return U.mix('#4a4f8a', '#1c2146', U.clamp((h - 20) / 1.5, 0, 1));
    },
    drawLight(g, v) {
      const a = AREAS[v.area];
      const L = this.lightOf(this.hourNow(), !!a.outdoor);
      if (!L.mul) return;
      const x0 = v.cx - v.w / 2 / v.z - 10, y0 = v.cy - v.h / 2 / v.z - 10, w = v.w / v.z + 20, h = v.h / v.z + 20;
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = L.mul;
      g.fillRect(x0, y0, w, h);
      g.globalCompositeOperation = 'lighter';
      if (L.glow > 0) {
        for (const l of this.lamps) {
          if (l.a !== v.area) continue;
          g.globalAlpha = L.glow * (l.ceil ? 0.5 : a.outdoor ? 0.95 : 0.75);
          const spr = Art.glowSprite(l.r, l.white ? 'rgba(255,245,220,0.5)' : 'rgba(255,190,110,0.55)');
          g.drawImage(spr, l.x - l.r, l.y - l.r);
        }
        if (a.yard) {
          // avluda tek sıra ampul
          const t = this.gt;
          for (let i = 0; i < 8; i++) {
            const xx = (a.gx + 0.9 + i * 1.32) * TS, yy = 0.62 * TS + Math.sin(((i % 4) / 4) * Math.PI) * 14;
            g.globalAlpha = L.glow * (0.85 + 0.15 * Math.sin(t * 2 + i));
            g.drawImage(Art.glowSprite(34, 'rgba(255,214,120,0.9)'), xx - 34, yy - 34);
          }
        } else if (a.outdoor) {
          const t = this.gt;
          for (let row = 0; row < 3; row++) {
            const yy = (2 + row * 4.5) * TS;
            for (let i = 0; i < 16; i++) {
              const xx = (a.gx + 1.2 + i * 1.4) * TS, sag = Math.sin((i % 4) / 4 * Math.PI) * 18;
              g.globalAlpha = L.glow * (0.75 + 0.25 * Math.sin(t * 2 + i));
              const spr = Art.glowSprite(26, 'rgba(255,214,120,0.8)');
              g.drawImage(spr, xx - 26, yy + sag - 26);
            }
          }
        }
      }
      g.restore();
    },
  };
  K.World = World;
})();
