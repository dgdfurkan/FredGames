/* Yapboz Yarışı: fırça darbeli tablolar, girintili çıkıntılı gerçek yapboz parçaları.
   Parçayı al, yerine götür, bırak. Takım modunda çiftler aynı tabloyu iki imleçle birlikte çözer. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char, Art = FG.Art, PA = FG.PuzzleArt;
  const INK = '#1b1e2e', CREAM = '#f4ecdc', GOLD = '#ffc83d';
  const W = 1920, H = 1080, FINAL_WAIT = 25, SOLVE_T = 3.2, HEAD = 64;
  const M = 0.34; // parça görselinin hücre dışına taşan payı (çıkıntılar için)
  const TAB = 0.1; // çıkıntı boyu
  const LEN = {
    short: { dur: 300, sizes: [3, 4, 5] },
    normal: { dur: 540, sizes: [3, 4, 5, 6] },
    long: { dur: 900, sizes: [4, 5, 6, 7, 7] },
  };

  // ---------- kesim: her iç kenar için çıkıntı yönü ve hafif düzensizlik ----------
  function cutEdges(n, rnd) {
    const j = () => (rnd() - 0.5) * 0.07;
    const mk = () => ({ s: rnd() < 0.5 ? 1 : -1, a: j(), b: j(), c: j(), d: j(), e: j() });
    const h = [], v = [];
    for (let y = 0; y <= n; y++) { h[y] = []; for (let x = 0; x < n; x++) h[y][x] = y === 0 || y === n ? null : mk(); }
    for (let y = 0; y < n; y++) { v[y] = []; for (let x = 0; x <= n; x++) v[y][x] = x === 0 || x === n ? null : mk(); }
    return { h, v, n };
  }
  // tek kenarın 10 bezier noktası (u: kenar boyunca, v: çıkıntı yönünde)
  function knob(e) {
    const t = TAB, a = e.a, b = e.b, c = e.c, d = e.d;
    return [[0, 0], [0.2, a], [0.5 + b + d, -t + c], [0.5 - t + b, t + c], [0.5 - 2 * t + b - d, 3 * t + c],
      [0.5 + 2 * t + b - d, 3 * t + c], [0.5 + t + b, t + c], [0.5 + b + d, -t + c], [0.8, e.e], [1, 0]];
  }
  // (cx, cy) hücresindeki parçanın yolu; hücrenin sol üstü (o, o) noktasına gelir
  function piecePath(E, cx, cy, ts, o) {
    const p = new Path2D();
    const X = (gx) => o + (gx - cx) * ts, Y = (gy) => o + (gy - cy) * ts;
    p.moveTo(X(cx), Y(cy));
    const edge = (e, horiz, gx, gy, rev) => {
      if (!e) {
        const ex = rev ? gx : horiz ? gx + 1 : gx, ey = rev ? gy : horiz ? gy : gy + 1;
        p.lineTo(X(ex), Y(ey));
        return;
      }
      let q = knob(e).map(([u, w]) => (horiz ? [gx + u, gy + w * e.s] : [gx + w * e.s, gy + u]));
      if (rev) q = q.reverse();
      for (let k = 1; k < 10; k += 3) p.bezierCurveTo(X(q[k][0]), Y(q[k][1]), X(q[k + 1][0]), Y(q[k + 1][1]), X(q[k + 2][0]), Y(q[k + 2][1]));
    };
    edge(E.h[cy][cx], true, cx, cy, false);
    edge(E.v[cy][cx + 1], false, cx + 1, cy, false);
    edge(E.h[cy + 1][cx], true, cx, cy + 1, true);
    edge(E.v[cy][cx], false, cx, cy, true);
    p.closePath();
    return p;
  }

  // ---------- parça görselleri (bir kez üretilir, sonra yalnızca kopyalanır) ----------
  function bakePiece(img, E, cx, cy, ts) {
    const n = E.n, o = Math.ceil(M * ts), size = Math.ceil(ts + 2 * o);
    const path = piecePath(E, cx, cy, ts, o);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.save();
    g.clip(path);
    const sc = ts / (PA.S / n);
    const bx0 = cx * ts - o, by0 = cy * ts - o;
    const sx0 = Math.max(0, bx0 / sc), sy0 = Math.max(0, by0 / sc);
    const sx1 = Math.min(PA.S, (bx0 + size) / sc), sy1 = Math.min(PA.S, (by0 + size) / sc);
    g.drawImage(img, sx0, sy0, sx1 - sx0, sy1 - sy0, sx0 * sc - bx0, sy0 * sc - by0, (sx1 - sx0) * sc, (sy1 - sy0) * sc);
    // kabartma: sol üst kenarda ışık, sağ altta gölge
    const lw = U.clamp(ts * 0.012, 1.1, 3.2);
    g.lineWidth = lw * 2;
    g.translate(lw, lw);
    g.strokeStyle = 'rgba(255,246,226,0.42)';
    g.stroke(path);
    g.translate(-lw * 2, -lw * 2);
    g.strokeStyle = 'rgba(28,14,4,0.38)';
    g.stroke(path);
    g.restore();
    g.lineWidth = Math.max(1, ts * 0.012);
    g.strokeStyle = 'rgba(36,22,10,0.5)';
    g.stroke(path);
    // gölge silueti
    const s = document.createElement('canvas');
    s.width = s.height = size;
    const k = s.getContext('2d');
    k.shadowColor = '#000';
    k.shadowBlur = Math.max(3, ts * 0.07);
    k.fillStyle = '#000';
    k.fill(path);
    return { img: c, sil: s, o, path };
  }
  // keçe altlık + parça yuvalarının silik çizgileri
  function bakeMat(E, ts) {
    const n = E.n, bs = ts * n, pad = Math.round(U.clamp(bs * 0.045, 14, 40)), size = Math.ceil(bs + pad * 2);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(size / 2, size / 2, size * 0.1, size / 2, size / 2, size * 0.75);
    gr.addColorStop(0, '#2c4a40');
    gr.addColorStop(1, '#1a2f29');
    FX.rr(g, 0, 0, size, size, Math.min(28, pad));
    g.fillStyle = gr;
    g.fill();
    const r = U.rng(n * 977);
    for (let i = 0; i < size * size / 260; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
      g.fillRect(r() * size, r() * size, 2, 2);
    }
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(pad, pad, bs, bs);
    g.lineWidth = Math.max(1, ts * 0.014);
    g.strokeStyle = 'rgba(244,236,220,0.1)';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      g.save();
      g.translate(pad + x * ts - M * ts, pad + y * ts - M * ts);
      g.stroke(piecePath(E, x, y, ts, M * ts));
      g.restore();
    }
    g.strokeStyle = 'rgba(244,236,220,0.22)';
    g.lineWidth = 2;
    g.strokeRect(pad - 1, pad - 1, bs + 2, bs + 2);
    return { c, pad };
  }
  // ceviz masa
  function bakeTable(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    const g = c.getContext('2d');
    g.fillStyle = U.mix('#3a2a20', '#2a1d16', 0.4);
    g.fillRect(0, 0, w, h);
    const r = U.rng(31);
    for (let i = 0; i < h; i += 3) {
      g.fillStyle = 'rgba(' + (r() < 0.5 ? '255,220,180' : '0,0,0') + ',' + (0.02 + r() * 0.04) + ')';
      const wav = Math.sin(i * 0.05) * 6;
      g.fillRect(0, i + wav * 0.2, w, 1 + r() * 2);
    }
    const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
    return c;
  }
  // küçültülmüş tablo (adım adım küçültme: kenarlar tırtıklı olmasın)
  function thumb(img, size) {
    let src = img, s = img.width;
    while (s / 2 > size) {
      const t = document.createElement('canvas');
      t.width = t.height = Math.ceil(s / 2);
      t.getContext('2d').drawImage(src, 0, 0, t.width, t.height);
      src = t;
      s = t.width;
    }
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(size);
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function frame(g, x, y, w, h, fw) {
    // altın varaklı ahşap çerçeve: yalnızca kenar halkası çizilir, içi boş kalır
    const ring = (ox, oy) => {
      g.beginPath();
      g.rect(x - fw + ox, y - fw + oy, w + fw * 2, h + fw * 2);
      g.rect(x + ox, y + oy, w, h);
    };
    ring(5, 9);
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.fill('evenodd');
    const gr = g.createLinearGradient(x - fw, y - fw, x + w + fw, y + h + fw);
    gr.addColorStop(0, '#d9a84e');
    gr.addColorStop(0.5, '#8a5a24');
    gr.addColorStop(1, '#c48a3a');
    ring(0, 0);
    g.fillStyle = gr;
    g.fill('evenodd');
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(255,236,190,0.55)';
    g.strokeRect(x - fw + 2, y - fw + 2, w + fw * 2 - 4, h + fw * 2 - 4);
    g.strokeStyle = 'rgba(40,20,5,0.75)';
    g.strokeRect(x - 1, y - 1, w + 2, h + 2);
  }
  function brackets(g, x, y, s, col, lw, len) {
    const seg = (ax, ay, dx, dy) => { g.moveTo(ax + dx * len, ay); g.lineTo(ax, ay); g.lineTo(ax, ay + dy * len); };
    g.beginPath();
    seg(x, y, 1, 1); seg(x + s, y, -1, 1); seg(x, y + s, 1, -1); seg(x + s, y + s, -1, -1);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = lw + 5;
    g.strokeStyle = 'rgba(14,16,28,0.85)';
    g.stroke();
    g.lineWidth = lw;
    g.strokeStyle = col;
    g.stroke();
  }

  class Puzzle {
    constructor(ctx) {
      this.ctx = ctx;
      this.team = ctx.mode === 'team';
      this.t = 0;
      this.gt = 0;
      this.done = false;
      this.finalT = -1;
      this.lastTick = 99;
      const cfg = LEN[ctx.len] || LEN.normal;
      this.dur = cfg.dur;
      const kinds = U.shuffle([...Array(PA.count).keys()]).slice(0, cfg.sizes.length);
      const seed = (Math.random() * 1e9) | 0;
      this.levels = cfg.sizes.map((n, i) => {
        const r = U.rng(seed * 3 + i * 101);
        return { n, kind: kinds[i], name: PA.names[kinds[i]], job: PA.job(kinds[i], seed + i), img: null, E: cutEdges(n, r), seed: seed * 7 + i * 131, spr: null, sprN: 0, mat: null, ready: false, thumbs: {} };
      });
      const groups = this.team
        ? ctx.teams.map((tm) => ({ key: tm.id, name: tm.name, color: tm.color, members: ctx.players.filter((p) => p.team === tm.id) }))
        : ctx.players.map((p) => ({ key: p.slot, name: p.name, color: p.color, members: [p] }));
      this.boards = groups.filter((gr) => gr.members.length).map((gr) => {
        const b = { ...gr, level: 0, score: 0, bonus: 0, firsts: 0, finished: false, solvedT: 0, lastLock: null };
        b.cur = gr.members.map((p) => ({ p, cx: 0, cy: 0, vx: 0, vy: 0, carry: -1, carryT: 0, peek: false, peekBlock: false, shake: 0 }));
        return b;
      });
      this.firstSolved = {};
      const views = FX.views(this.boards.length === 3 ? 4 : this.boards.length);
      this.boards.forEach((b, i) => { b.view = views[i]; b.lay = this.layout(b.view); });
      this.spareView = this.boards.length === 3 ? views[3] : null;
      this.ts0 = this.boards[0].lay.bs; // tahta kenarı; parça boyu = ts0 / n
      this.table = bakeTable(views[0].w, views[0].h);
      for (const b of this.boards) this.setupLevel(b, 0);
      this.bake(14);
    }

    // ---------- tablo ve parça üretimi: kare başına sınırlı süre ----------
    bake(budget) {
      const end = performance.now() + budget;
      for (const L of this.levels) {
        if (L.ready) continue;
        if (!L.img) {
          if (!L.job.step(end)) return;
          L.img = L.job.canvas;
          L.job = null;
        }
        const ts = this.ts0 / L.n;
        if (!L.mat) { L.mat = bakeMat(L.E, ts); if (performance.now() >= end) return; }
        if (!L.spr) L.spr = [];
        while (L.sprN < L.n * L.n) {
          const k = L.sprN;
          L.spr[k] = bakePiece(L.img, L.E, k % L.n, Math.floor(k / L.n), ts);
          L.sprN++;
          if (performance.now() >= end) break;
        }
        if (L.sprN < L.n * L.n) return;
        L.ready = true;
        if (performance.now() >= end) return;
      }
    }
    lvReady(b) { return this.levels[b.level].ready; }

    setupLevel(b, li) {
      const L = this.levels[li];
      b.level = li;
      b.n = L.n;
      const rnd = U.rng(L.seed);
      const N = L.n * L.n;
      let perm;
      do {
        perm = U.shuffle([...Array(N).keys()], rnd);
      } while (perm.filter((v, i) => v === i).length > Math.floor(N / 6));
      b.perm = perm;
      b.off = perm.map(() => ({ x: 0, y: 0 }));
      b.pop = perm.map(() => 0);
      b.land = perm.map(() => 0);
      b.solvedT = 0;
      const k = b.cur.length;
      b.cur.forEach((c, i) => {
        c.cx = k > 1 ? Math.round((i * (L.n - 1)) / (k - 1)) : Math.floor(L.n / 2);
        c.cy = k > 2 && i % 2 ? L.n - 1 : Math.floor(L.n / 2);
        c.vx = c.cx;
        c.vy = c.cy;
        c.carry = -1;
        c.carryT = 0;
      });
    }
    correct(b) { let s = 0; for (let i = 0; i < b.perm.length; i++) if (b.perm[i] === i) s++; return s; }
    idle(dt) {
      this.gt += dt;
      this.bake(8);
    }

    update(dt) {
      this.gt += dt;
      if (this.done) return;
      const waiting = this.boards.some((b) => !b.finished && !this.lvReady(b));
      this.bake(waiting ? 12 : 3);
      this.t += dt;
      for (const b of this.boards) this.updBoard(b, dt);
      if (this.finalT >= 0) this.finalT -= dt;
      const left = this.timeLeft();
      const n = Math.ceil(left);
      if (n <= 10 && n >= 1 && n < this.lastTick) { this.lastTick = n; A.play('tick', { p: 1.2 }); }
      if (left <= 0 || this.boards.every((b) => b.finished)) this.finish();
    }
    snd(b, name, o) {
      const pan = U.clamp(((b.view.x + b.view.w / 2) / W) * 2 - 1, -1, 1) * 0.55;
      A.play(name, Object.assign({ pan }, o || {}));
    }
    reserved(b, idx, c) { return b.cur.some((o) => o !== c && o.carry === idx); }
    updBoard(b, dt) {
      for (const o of b.off) { o.x = U.damp(o.x, 0, 13, dt); o.y = U.damp(o.y, 0, 13, dt); }
      for (let i = 0; i < b.pop.length; i++) {
        if (b.pop[i] > 0) b.pop[i] = Math.max(0, b.pop[i] - dt * 1.6);
        if (b.land[i] > 0) b.land[i] = Math.max(0, b.land[i] - dt * 5);
      }
      if (b.finished) return;
      if (b.solvedT > 0) {
        if (!this.devFreeze) b.solvedT -= dt;
        if (b.solvedT <= 0) {
          if (b.level + 1 >= this.levels.length) {
            b.finished = true;
            A.play('win');
            if (this.finalT < 0 && this.boards.length > 1) {
              this.finalT = FINAL_WAIT;
              FX.float(b.name + ' bütün tabloları bitirdi · son ' + FINAL_WAIT + ' saniye', W / 2, H / 2, { color: b.color, size: 44, life: 2.8, vy: -18 });
            }
          } else {
            this.setupLevel(b, b.level + 1);
            A.play('whoosh');
          }
        }
        return;
      }
      if (!this.lvReady(b)) return;
      const n = b.n;
      for (const c of b.cur) {
        const inp = c.p.in;
        const nv = inp.nav;
        if (nv) {
          const ox = c.cx, oy = c.cy;
          if (nv === 'up') c.cy = (c.cy - 1 + n) % n;
          if (nv === 'down') c.cy = (c.cy + 1) % n;
          if (nv === 'left') c.cx = (c.cx - 1 + n) % n;
          if (nv === 'right') c.cx = (c.cx + 1) % n;
          if (ox !== c.cx || oy !== c.cy) {
            // kenardan dolanınca kaymasın, doğrudan geçsin
            if (Math.abs(ox - c.cx) > 1) c.vx = c.cx;
            if (Math.abs(oy - c.cy) > 1) c.vy = c.cy;
            this.snd(b, 'nav', { p: c.carry >= 0 ? 1.05 : 1.3, gap: 0.04, key: b.key });
          }
        }
        c.vx = U.damp(c.vx, c.cx, 22, dt);
        c.vy = U.damp(c.vy, c.cy, 22, dt);
        if (c.shake > 0) c.shake = Math.max(0, c.shake - dt);
        if (c.carry >= 0) c.carryT += dt;
        // Geri: taşınan parçayı bırak; basılı tutunca resme bak
        if (!inp.down('b')) c.peekBlock = false;
        if (inp.pressed('b') && c.carry >= 0) {
          this.cancel(b, c);
          c.peekBlock = true;
        }
        c.peek = c.carry < 0 && !c.peekBlock && inp.down('b');
        if (inp.pressed('a')) {
          const idx = c.cy * n + c.cx;
          if (c.carry < 0) {
            if (b.perm[idx] === idx) this.deny(b, c, 'locked');
            else if (this.reserved(b, idx, c)) this.deny(b, c, 'busy');
            else {
              c.carry = idx;
              c.carryT = 0;
              this.snd(b, 'pickup', { p: 1.05, key: b.key });
              I.rumble(c.p.device, 0.12, 40);
            }
          } else if (idx === c.carry) {
            this.cancel(b, c);
          } else if (b.perm[idx] === idx) this.deny(b, c, 'locked');
          else if (this.reserved(b, idx, c)) this.deny(b, c, 'busy');
          else {
            this.swap(b, c.carry, idx, c);
            c.carry = -1;
          }
        }
      }
    }
    cancel(b, c) {
      const i = c.carry;
      if (i < 0) return;
      // parça imleçten eski yerine süzülür
      const n = b.n;
      b.off[i] = { x: c.vx - (i % n), y: c.vy - Math.floor(i / n) };
      b.land[i] = 1;
      c.carry = -1;
      this.snd(b, 'drop', { p: 0.9, key: b.key });
    }
    deny(b, c, why) {
      c.shake = 0.3;
      this.snd(b, 'buzz', { gap: 0.12, p: why === 'busy' ? 0.9 : 1.2, key: b.key });
    }
    swap(b, i, j, who) {
      const n = b.n;
      const t = b.perm[i]; b.perm[i] = b.perm[j]; b.perm[j] = t;
      const ix = i % n, iy = Math.floor(i / n), jx = j % n, jy = Math.floor(j / n);
      // taşınan parça j'ye iner (imlecin bulunduğu yerden), j'deki parça i'ye kayar
      b.off[j] = { x: who.vx - jx, y: who.vy - jy };
      b.land[j] = 1;
      b.off[i] = { x: jx - ix, y: jy - iy };
      this.snd(b, 'place', { p: 1 + Math.random() * 0.1, key: b.key });
      let gained = 0;
      for (const k of [j, i]) {
        if (b.perm[k] === k) {
          gained++;
          b.pop[k] = 1;
        }
      }
      if (gained) {
        b.streak = (b.streak || 0) + gained;
        this.snd(b, 'lock', { key: b.key });
        this.snd(b, 'combo', { p: Math.pow(2, (Math.min(b.streak, 8) * 2) / 12), key: b.key, gap: 0.02 });
        I.rumble(who.p.device, 0.3, 70);
        const v = this.cellXY(b, j);
        if (b.perm[j] === j) FX.burst(v.x, v.y, { n: 12, color: [GOLD, CREAM, b.color], speed: [80, 260], size: 5, shape: 's', g: 200, life: [0.4, 0.8] });
        // uyum: takım arkadaşı az önce yerleştirdiyse
        if (b.members.length > 1) {
          const last = b.lastLock;
          if (last && last.who !== who && this.gt - last.t < 2.5) {
            b.bonus++;
            b.score++;
            FX.float('Uyum +1', v.x, v.y - 40, { color: GOLD, size: 30, life: 1.1, vy: -60 });
            this.snd(b, 'chime', { key: b.key });
            b.lastLock = null;
          } else b.lastLock = { who, t: this.gt };
        }
      } else b.streak = 0;
      if (this.correct(b) === n * n) this.solved(b);
    }
    solved(b) {
      const L = b.level;
      b.score += b.n * b.n;
      if (this.firstSolved[L] == null) {
        this.firstSolved[L] = b.key;
        b.score += 5;
        b.firsts++;
        if (this.boards.length > 1) FX.float(b.name + ' · ilk bitiren +5', b.view.x + b.view.w / 2, b.view.y + HEAD + 40, { color: GOLD, size: 30, life: 1.8, vy: -20 });
      }
      b.solvedT = SOLVE_T;
      for (const c of b.cur) c.carry = -1;
      b.streak = 0;
      this.snd(b, 'solved');
      setTimeout(() => this.snd(b, 'sparkle'), 380);
      const { bx, by, bs } = b.lay;
      for (let k = 0; k < 4; k++) FX.burst(bx + bs / 2, by + bs / 2, { n: 26, color: [b.color, GOLD, CREAM, '#8fe388'], speed: [160, 540], size: 7, shape: 's', g: 300, life: [0.8, 1.5] });
      for (const m of b.members) I.rumble(m.device, 0.6, 250);
    }
    cellXY(b, i) {
      const ts = b.lay.bs / b.n;
      return { x: b.lay.bx + ((i % b.n) + 0.5) * ts, y: b.lay.by + (Math.floor(i / b.n) + 0.5) * ts };
    }
    timeLeft() { return Math.max(0, this.finalT >= 0 ? Math.min(this.finalT, this.dur - this.t) : this.dur - this.t); }
    total(b) { return b.score + (b.finished || b.solvedT > 0 ? 0 : this.correct(b)); }
    finish() {
      if (this.done) return;
      this.done = true;
      const scores = {}, display = {};
      for (const b of this.boards) {
        const lvText = b.finished ? 'bütün tablolar' : 'tablo ' + (b.level + 1) + '/' + this.levels.length;
        for (const m of b.members) {
          scores[m.slot] = this.total(b) * 10 + b.firsts;
          display[m.slot] = this.total(b) + ' puan · ' + lvText;
        }
      }
      const res = { scores, display };
      if (this.team) {
        res.teamScores = {};
        res.teamDisplay = {};
        for (const b of this.boards) {
          res.teamScores[b.key] = this.total(b);
          res.teamDisplay[b.key] = this.total(b) + ' puan';
        }
      }
      this.ctx.end(res);
    }

    // ---------- çizim ----------
    layout(v) {
      if (v.w >= v.h * 1.25) {
        const bs = Math.floor(Math.min((v.h - HEAD - 28) / 1.09, v.w * 0.58));
        const bx = v.x + Math.max(40, Math.round(bs * 0.07)), by = v.y + HEAD + Math.round((v.h - HEAD - bs) / 2);
        const ix = bx + bs + Math.max(44, Math.round(bs * 0.08));
        return { bs, bx, by, ix, iy: v.y + HEAD + 26, iw: v.x + v.w - ix - 30, ih: v.h - HEAD - 52, horiz: true };
      }
      const bs = Math.floor(Math.min((v.w - 60) / 1.09, v.h - HEAD - 300));
      const bx = v.x + Math.round((v.w - bs) / 2), by = v.y + HEAD + 44;
      return { bs, bx, by, ix: v.x + 40, iy: by + bs + 44, iw: v.w - 80, ih: v.y + v.h - (by + bs + 44) - 20, horiz: false };
    }
    thumbOf(L, size) {
      const k = Math.round(size);
      if (!L.thumbs[k]) L.thumbs[k] = thumb(L.img, k);
      return L.thumbs[k];
    }
    drawPiece(g, sp, x, y, ts, o) {
      // o: {s ölçek, r dönüş, lift kaldırma (0..1), shadow}
      const half = sp.img.width / 2;
      const cx = x + ts / 2, cy = y + ts / 2 - (o.lift || 0) * ts * 0.14;
      if (o.shadow) {
        const sh = o.lift ? 0.1 + o.lift * 0.08 : 0.045;
        g.save();
        g.globalAlpha = o.lift ? 0.32 : 0.42;
        g.translate(x + ts / 2 + ts * sh * 0.6, y + ts / 2 + ts * sh);
        g.rotate(o.r || 0);
        g.scale(o.s, o.s);
        g.drawImage(sp.sil, -half, -half);
        g.restore();
      }
      g.save();
      g.translate(cx, cy);
      if (o.r) g.rotate(o.r);
      if (o.s !== 1) g.scale(o.s, o.s);
      g.drawImage(sp.img, -half, -half);
      if (o.glow > 0) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = o.glow * 0.55;
        g.drawImage(sp.img, -half, -half);
      }
      g.restore();
    }
    drawBoard(g, b) {
      const v = b.view, L = this.levels[b.level], lay = b.lay;
      const { bs, bx, by } = lay;
      const n = b.n, ts = bs / n;
      g.save();
      g.beginPath();
      g.rect(v.x, v.y, v.w, v.h);
      g.clip();
      g.drawImage(this.table, v.x, v.y, v.w, v.h);
      // başlık şeridi
      g.fillStyle = 'rgba(12,10,8,0.55)';
      g.fillRect(v.x, v.y, v.w, HEAD);
      g.fillStyle = b.color;
      g.fillRect(v.x, v.y + HEAD - 4, v.w, 4);
      let hx = v.x + 24;
      for (const m of b.members) { FX.avatar(g, m, hx + 20, v.y + 31, 21); hx += 48; }
      FX.text(g, FX.fit(g, b.name, 30, v.w * 0.4), hx + 4, v.y + 32, 30, CREAM, { align: 'left' });
      const left = this.timeLeft();
      FX.text(g, U.fmtTime(left), v.x + v.w - 22, v.y + 32, 32, left < 20 ? '#ff8a7a' : CREAM, { align: 'right' });
      if (!L.ready) {
        const p = L.sprN / (L.n * L.n);
        FX.text(g, 'Tablo hazırlanıyor', bx + bs / 2, by + bs / 2 - 20, 30, CREAM, { weight: 700 });
        g.fillStyle = 'rgba(255,255,255,0.15)';
        FX.rr(g, bx + bs / 2 - 120, by + bs / 2 + 16, 240, 10, 5); g.fill();
        g.fillStyle = GOLD;
        FX.rr(g, bx + bs / 2 - 120, by + bs / 2 + 16, Math.max(10, 240 * (L.img ? 0.5 + p / 2 : 0.25)), 10, 5); g.fill();
        g.restore();
        return;
      }
      const mat = L.mat;
      g.drawImage(mat.c, bx - mat.pad, by - mat.pad);
      const solving = b.solvedT > 0 || b.finished;
      const carried = new Set();
      if (!solving) for (const c of b.cur) if (c.carry >= 0) carried.add(c.carry);
      const N = n * n;
      // 1) yerine oturmuş parçalar
      for (let i = 0; i < N; i++) {
        if (b.perm[i] !== i || carried.has(i)) continue;
        const moving = Math.abs(b.off[i].x) + Math.abs(b.off[i].y) > 0.02;
        if (moving) continue;
        const pk = b.pop[i];
        const s = pk > 0 ? 1 + Math.sin(Math.min(1, (1 - pk) * 2.2) * Math.PI) * 0.07 : 1;
        this.drawPiece(g, L.spr[i], bx + (i % n) * ts, by + Math.floor(i / n) * ts, ts, { s, glow: pk, shadow: false });
      }
      // 2) gevşek parçalar; hareket edenler üstte
      const loose = [];
      for (let i = 0; i < N; i++) {
        if (carried.has(i)) continue;
        const moving = Math.abs(b.off[i].x) + Math.abs(b.off[i].y) > 0.02;
        if (b.perm[i] === i && !moving) continue;
        loose.push(i);
      }
      loose.sort((a, c) => (Math.abs(b.off[a].x) + Math.abs(b.off[a].y) + b.land[a]) - (Math.abs(b.off[c].x) + Math.abs(b.off[c].y) + b.land[c]));
      for (const i of loose) {
        const pc = b.perm[i];
        const set = pc === i;
        const rot = set ? 0 : (((pc * 7919) % 13) - 6) * 0.007;
        const x = bx + ((i % n) + b.off[i].x) * ts, y = by + (Math.floor(i / n) + b.off[i].y) * ts;
        const ld = b.land[i];
        this.drawPiece(g, L.spr[pc], x, y, ts, { s: set ? 1 : 0.9 + ld * 0.12, r: rot * (1 - ld), lift: ld * 0.8, shadow: true, glow: set ? b.pop[i] : 0 });
      }
      if (!solving) {
        // 3) uzun süre taşınan parçanın gerçek yeri belli belirsiz parlar
        for (const c of b.cur) {
          if (c.carry < 0 || c.carryT < 7) continue;
          const tgt = b.perm[c.carry];
          const a = 0.35 + 0.35 * Math.sin(this.gt * 5);
          g.save();
          g.globalAlpha = a;
          g.translate(bx + (tgt % n) * ts - L.spr[tgt].o, by + Math.floor(tgt / n) * ts - L.spr[tgt].o);
          g.lineWidth = Math.max(3, ts * 0.04);
          g.strokeStyle = c.p.color;
          g.setLineDash([ts * 0.12, ts * 0.08]);
          g.stroke(L.spr[tgt].path);
          g.restore();
        }
        // 4) imleçler
        const multi = b.cur.length > 1;
        const tags = [];
        b.cur.forEach((c, k) => {
          const same = b.cur.filter((o, kk) => kk < k && o.cx === c.cx && o.cy === c.cy).length;
          const sx = c.shake > 0 ? Math.sin(c.shake * 60) * c.shake * 18 : 0;
          const pad = -ts * 0.06 + same * ts * 0.09;
          const x = bx + c.vx * ts + pad + sx, y = by + c.vy * ts + pad, s = ts - pad * 2;
          const pulse = c.carry >= 0 ? 0 : Math.sin(this.gt * 6) * ts * 0.012;
          brackets(g, x - pulse, y - pulse, s + pulse * 2, c.p.color, Math.max(3.5, ts * 0.05), Math.max(12, ts * 0.26));
          if (multi) tags.push([c.p, x + 2, y + 2]);
        });
        // 5) taşınan parçalar en üstte, imleç rozetleri onların da üstünde
        for (const c of b.cur) {
          if (c.carry < 0) continue;
          const pc = b.perm[c.carry];
          const wob = Math.sin(this.gt * 3 + c.p.slot) * 0.02;
          this.drawPiece(g, L.spr[pc], bx + c.vx * ts, by + c.vy * ts, ts, { s: 1.05, r: wob, lift: 1, shadow: true });
        }
        const tr = Math.max(12, Math.min(19, ts * 0.17));
        for (const [p, x, y] of tags) FX.avatar(g, p, x, y, tr);
      }
      // tamamlanınca: dikişler kaybolur, tablo çerçevelenir
      if (solving) {
        const k = b.finished ? 1 : U.clamp((SOLVE_T - b.solvedT) / 0.9, 0, 1);
        const fw = Math.max(10, bs * 0.035) * U.ease.outBack(U.clamp((SOLVE_T - b.solvedT - 0.4) / 0.6, 0, 1) || (b.finished ? 1 : 0));
        if (fw > 0.5) frame(g, bx, by, bs, bs, fw);
        g.globalAlpha = k;
        g.drawImage(L.img, bx, by, bs, bs);
        g.globalAlpha = 1;
        const pk = U.clamp((SOLVE_T - b.solvedT - 0.7) / 0.5, 0, 1);
        if (pk > 0 || b.finished) {
          const q = b.finished ? 1 : U.ease.outBack(pk);
          const pw = Math.min(bs * 0.8, FX.textWidth(g, L.name, 30) + 70), ph = 52;
          g.save();
          g.translate(bx + bs / 2, by + bs - ph * 0.2);
          g.scale(q, q);
          g.fillStyle = 'rgba(0,0,0,0.35)';
          FX.rr(g, -pw / 2 + 3, -ph / 2 + 5, pw, ph, 8); g.fill();
          const pg = g.createLinearGradient(0, -ph / 2, 0, ph / 2);
          pg.addColorStop(0, '#e8c26a'); pg.addColorStop(1, '#a8762e');
          g.fillStyle = pg;
          FX.rr(g, -pw / 2, -ph / 2, pw, ph, 8); g.fill();
          g.strokeStyle = 'rgba(60,30,5,0.7)'; g.lineWidth = 2; g.stroke();
          FX.text(g, FX.fit(g, L.name, 30, pw - 30), 0, 1, 30, '#2a1806', { shadow: false });
          g.restore();
        }
        if (b.finished) {
          g.fillStyle = 'rgba(10,8,6,0.35)';
          g.fillRect(bx, by, bs, bs * 0.3);
          FX.text(g, 'Bütün Tablolar Tamam', bx + bs / 2, by + bs * 0.15, Math.min(54, bs / 9), GOLD, { stroke: INK, sw: 8, shadow: false });
        }
      }
      // resme bakış
      if (!solving && b.cur.some((c) => c.peek)) {
        g.globalAlpha = 0.92;
        g.drawImage(L.img, bx, by, bs, bs);
        g.globalAlpha = 1;
        FX.text(g, 'Resme bakılıyor', bx + bs / 2, by + bs - 30, Math.min(28, bs / 16), CREAM, { stroke: INK, sw: 6, shadow: false });
      }
      this.drawInfo(g, b, L);
      g.restore();
    }
    drawInfo(g, b, L) {
      const lay = b.lay, v = b.view;
      const { ix, iy, iw, ih, horiz } = lay;
      const fw = 9;
      const th = Math.floor(horiz ? Math.min(iw - fw * 2 - 4, ih * 0.5) : Math.min(ih - fw * 2 - 8, 190));
      const tx0 = ix + fw, ty0 = iy + fw;
      frame(g, tx0, ty0, th, th, fw);
      g.drawImage(this.thumbOf(L, th), tx0, ty0, th, th);
      let tx, ty, tw;
      if (horiz) { tx = ix; ty = ty0 + th + fw + 34; tw = iw; } else { tx = tx0 + th + fw + 30; ty = iy + 18; tw = v.x + v.w - tx - 30; }
      FX.text(g, FX.fit(g, L.name, 28, tw), tx, ty, 28, CREAM, { align: 'left' });
      FX.text(g, 'Tablo ' + (b.level + 1) + ' / ' + this.levels.length + ' · ' + b.n * b.n + ' parça', tx, ty + 34, 21, 'rgba(244,236,220,0.6)', { align: 'left', body: true, weight: 600 });
      const cor = b.solvedT > 0 || b.finished ? b.n * b.n : this.correct(b);
      const bw = Math.min(tw, 360), by2 = ty + 62;
      g.fillStyle = 'rgba(0,0,0,0.35)';
      FX.rr(g, tx, by2, bw, 14, 7); g.fill();
      g.fillStyle = b.color;
      FX.rr(g, tx, by2, Math.max(14, bw * (cor / (b.n * b.n))), 14, 7); g.fill();
      FX.text(g, cor + ' / ' + b.n * b.n, tx + bw + 12, by2 + 7, 20, CREAM, { align: 'left', body: true, weight: 700 });
      Art.draw(g, 'star', tx + 15, by2 + 52, 28);
      const sc = this.total(b) + ' puan';
      FX.text(g, sc, tx + 38, by2 + 52, 30, GOLD, { align: 'left' });
      const extras = [];
      if (b.firsts) extras.push(b.firsts + ' tabloyu ilk bitirdi');
      if (b.bonus) extras.push('uyum ' + b.bonus);
      if (extras.length) {
        const ex = tx + 38 + FX.textWidth(g, sc, 30) + 18;
        FX.text(g, FX.fit(g, extras.join(' · '), 19, tx + tw - ex, 700, true), ex, by2 + 53, 19, '#9be59a', { align: 'left', body: true, weight: 700 });
      }
      const ly = by2 + 88;
      const hint = b.cur.some((c) => c.carry >= 0) ? 'Aksiyon: bırak · Geri: vazgeç' : 'Aksiyon: parçayı al · Geri basılı: resme bak';
      FX.text(g, FX.fit(g, hint, 19, tw, 600, true), tx, Math.min(v.y + v.h - 24, ly + 14), 19, 'rgba(244,236,220,0.55)', { align: 'left', body: true, weight: 600 });
    }
    drawSpare(g) {
      const v = this.spareView, left = this.timeLeft();
      g.drawImage(this.table, v.x, v.y, v.w, v.h);
      FX.text(g, 'Galeri', v.x + v.w / 2, v.y + 58, 40, CREAM);
      FX.text(g, U.fmtTime(left), v.x + v.w / 2, v.y + 112, 44, left < 20 ? '#ff8a7a' : GOLD);
      const k = this.levels.length, gap = 22;
      const s = Math.min(150, (v.w - 80 - gap * (k - 1)) / k);
      const x0 = v.x + (v.w - (s * k + gap * (k - 1))) / 2, y0 = v.y + 190;
      this.levels.forEach((L, i) => {
        const x = x0 + i * (s + gap);
        frame(g, x, y0, s, s, 6);
        if (L.img) g.drawImage(this.thumbOf(L, s), x, y0, s, s);
        const who = this.firstSolved[i];
        if (who == null) {
          g.fillStyle = 'rgba(16,12,8,0.62)';
          g.fillRect(x, y0, s, s);
          FX.text(g, String(i + 1), x + s / 2, y0 + s / 2, 40, 'rgba(244,236,220,0.5)');
        } else {
          const bd = this.boards.find((bb) => bb.key === who);
          g.fillStyle = bd ? bd.color : GOLD;
          FX.rr(g, x + s / 2 - 34, y0 + s - 14, 68, 26, 13); g.fill();
          FX.text(g, 'İlk', x + s / 2, y0 + s - 1, 18, INK, { shadow: false, body: true, weight: 800 });
        }
      });
      FX.text(g, 'Her tabloyu ilk bitiren 5 puan daha alır', v.x + v.w / 2, y0 + s + 70, 24, 'rgba(244,236,220,0.7)', { body: true, weight: 600 });
    }
    draw(g) {
      g.fillStyle = '#120d0a';
      g.fillRect(0, 0, W, H);
      for (const b of this.boards) this.drawBoard(g, b);
      if (this.spareView) this.drawSpare(g);
      FX.draw(g);
    }
    devStage(name) {
      // geliştirici: tahtayı belirli bir anda göster
      this.bake(1e9);
      const b = this.boards[0];
      if (name === 'half') {
        for (const bb of this.boards) {
          const N = bb.n * bb.n;
          const mess = [...Array(N).keys()].filter((i) => (i * 7) % 5 < 2);
          bb.perm = [...Array(N).keys()];
          mess.forEach((pos, k) => { bb.perm[pos] = mess[(k + 1) % mess.length]; });
          if (bb.cur[0]) { const c = bb.cur[0]; c.carry = mess[0]; c.cx = mess[1] % bb.n; c.cy = Math.floor(mess[1] / bb.n); c.vx = c.cx; c.vy = c.cy; c.carryT = 8; }
          if (bb.cur[1]) { const c = bb.cur[1]; c.cx = mess[2] % bb.n; c.cy = Math.floor(mess[2] / bb.n); c.vx = c.cx; c.vy = c.cy; }
        }
      }
      if (name === 'solved') { const N = b.n * b.n; b.perm = [...Array(N).keys()]; this.solved(b); b.solvedT = SOLVE_T - 1.6; this.devFreeze = true; }
    }
  }

  FG.Games.add({
    id: 'puzzle',
    name: 'Yapboz Yarışı',
    icon: '',
    color: '#06d6a0',
    color2: '#073b4c',
    tag: 'Bulmaca',
    desc: 'Fırça darbeli tabloları gerçek yapboz parçalarıyla tamamla. Parçayı al, yerine götür, bırak. Doğru yere oturan parça kilitlenir.',
    rules: [
      'Bir parçayı al, götürüp yerine bırak. Oradaki parça senin aldığın yere geçer.',
      'Düz kenarlı parçalar çerçeveye, köşesi düz olanlar köşelere aittir.',
      'Geri tuşunu basılı tutarsan tablonun tamamını görürsün.',
      'Her tabloyu ilk bitiren 5 puan daha alır. Biri hepsini bitirince diğerlerine 25 saniye kalır.',
    ],
    lengths: { short: '3 tablo · 5 dk', normal: '4 tablo · 9 dk', long: '5 tablo · 15 dk' },
    controls: [['move', 'İmleci Gezdir'], ['a', 'Parçayı Al · Bırak'], ['b', 'Vazgeç · Basılı Tut: Resme Bak']],
    modes: { ffa: 'Herkes aynı tabloyu kendi masasında çözer', team: 'Çiftler aynı tabloyu iki imleçle birlikte çözer, art arda yerleştirmeye uyum puanı' },
    minPlayers: 1,
    music: 'chill',
    create: (ctx) => new Puzzle(ctx),
  });
})();
