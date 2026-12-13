/* Mutfak Kaosu: personel, robotlar, paket servis, telefon siparişi ve tedarikçi teslimatı */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, C = FG.Char;
  const K = FG.K, D = K.D, G = K.G, Voice = K.Voice;
  const TS = D.TS;
  const { GW, tc, tileOf, areaAt, ENTRY, BACKDOOR } = G;
  const tr = tc;
  const G0 = G.AREAS[0];
  const ROLE_LOOK = { garson: 'waiter', komi: 'waiter', bulasikci: 'chef' };
  const SLACK_LINES = ['Bir saniye, story atıyorum', 'Şu videoyu izleyeyim', 'Mesaj geldi abi', 'Bi beğeni bırakayım'];
  const SCOLD_LINES = ['Tamam abi, hemen!', 'Kusura bakma, işteyim', 'Kaldırdım bak, kaldırdım', 'Peki şef'];

  const Staff = {
    platformsOn() { return D.PLATFORMS.filter((p) => this.lv('p_' + p.id) >= 1); },
    shelfCap() { return Math.max(1, Math.ceil(D.shelfCap(this.lv('shelf')) / Math.max(1, this.shelves.length))); },

    // ---------- kurulum ----------
    makeBots() {
      this.bots = [];
      const lw = this.lv('waiterbot'), lc = this.lv('cleanbot');
      const homes = [[15, 2], [15, 4], [15, 11], [18, 11], [21, 2], [26, 11]];
      for (let i = 0; i < D.botCount('waiter', lw, this.lv('waiterbot_n')); i++) { const h = homes[i % homes.length]; this.bots.push(this.newAgent('bot', 'waiter', G0.gx + h[0], h[1], { lv: lw })); }
      const ch = [[14, 8], [14, 11], [19, 11], [22, 11]];
      for (let i = 0; i < D.botCount('clean', lc, this.lv('cleanbot_n')); i++) { const h = ch[i % ch.length]; this.bots.push(this.newAgent('bot', 'clean', G0.gx + h[0], h[1], { lv: lc })); }
      this.dishLv = this.lv('dishbot');
    },
    makeWorkers() {
      this.workers = [];
      for (const rec of this.staff) {
        const area = rec.area >= 0 && this.areaOpen(rec.area) ? rec.area : 0;
        let sp;
        if (rec.role === 'bulasikci') sp = [2, 11];
        else {
          const a = G.AREAS[area];
          const n = this.workers.filter((w) => w.area === area).length;
          sp = area === 0 ? [[18, 5], [23, 9], [26, 5], [19, 2]][n % 4] : [a.w >> 1, 9 + (n % 3)];
          sp = [a.gx + sp[0], sp[1]];
        }
        const w = this.newAgent('staff', rec.role, sp[0], sp[1], { rec, area });
        w.slackT = U.rand(25, 60);
        this.workers.push(w);
      }
    },
    newAgent(kind, job, tx, ty, o) {
      const near = job === 'bulasikci' ? [tx, ty] : this.nearestWalk(tx, ty) || [tx, ty];
      return Object.assign({ kind, job, x: tc(near[0]), y: tr(near[1]), home: near, anim: { dir: 'down' }, path: null, task: null, hold: null, think: Math.random() * 0.4, wiping: null, t: Math.random() * 5, lead: null, slack: 0, say: null, sayT: 0 }, o);
    },
    agentZone(b) {
      if (b.kind === 'bot') return D.botCan(b.lv).upstairs ? null : 0;
      const a = b.rec.area;
      return a == null || a < 0 ? null : this.areaOpen(a) ? a : 0;
    },
    inZone(b, area) { const z = this.agentZone(b); return z == null || z === area; },
    agentSpeed(b) {
      if (b.kind === 'bot') return (b.job === 'waiter' ? 210 : 175) * D.botSpeed(b.lv);
      return 235 * b.rec.speed * (0.85 + b.rec.morale * 0.25) * (1 + this.lv('shoes') * D.EFF.staffShoes);
    },
    agentGo(b, tx, ty, task, kitchen) {
      const [sx, sy] = this.custTile(b);
      const p = sx === tx && sy === ty ? [] : this.path(sx, sy, tx, ty, kitchen);
      if (!p) return false;
      b.path = p;
      b.task = task;
      return true;
    },
    agentHome(b) {
      const [sx, sy] = this.custTile(b);
      if (sx !== b.home[0] || sy !== b.home[1]) this.agentGo(b, b.home[0], b.home[1], null, b.job === 'bulasikci');
    },
    tableSpot(b, tb) {
      const [sx, sy] = this.custTile(b);
      let best = null, bl = 1e9;
      for (const [x, y] of tb.tiles) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const nx = x + dx, ny = y + dy;
        if (!this.walkC(nx, ny) || ny >= G.GH - 1) continue;
        const d = Math.abs(nx - sx) + Math.abs(ny - sy) + (areaAt(nx) !== areaAt(sx) ? 40 : 0);
        if (d < bl) { bl = d; best = [nx, ny]; }
      }
      return best;
    },
    stFront(s) { return [s.x + (s.x === G0.gx + G0.div ? 1 : 0), s.y + (s.y === 0 ? 1 : s.y === 14 ? -1 : 0)]; },
    faceTo(b, x, y) {
      const dx = x - b.x, dy = y - b.y;
      b.anim.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    },
    agentSay(b, text, t) { b.say = text; b.sayT = t || 2.2; },

    // ---------- güncelleme ----------
    updateAgents(dt) {
      const all = this.bots.concat(this.workers);
      for (const b of all) {
        b.t += dt;
        if (b.sayT > 0) b.sayT -= dt;
        // telefonla oyalanma: disiplin düşükse ve moral bozuksa daha sık
        if (b.kind === 'staff') {
          const r = b.rec;
          if (b.brk) { this.breakAgent(b, dt); continue; }
          // personelin de mola hakkı var: günde bir iki kez arka avluya çıkar
          if (b.brkT == null) b.brkT = U.rand(0.25, 0.5) * this.dayLen;
          if (this.phase === 'service') b.brkT -= dt;
          if (b.brkT <= 0 && !b.slack && !b.lead && !b.hold && !b.task && !b.wiping && !(b.path && b.path.length) && this.phase === 'service') {
            this.startAgentBreak(b);
            continue;
          }
          if (b.slack > 0) {
            b.slack -= dt;
            C.step(b.anim, 0, 0, dt, 150);
            this.dayStats.slack += dt;
            if (b.slack <= 0) { b.slack = 0; b.slackT = U.rand(30, 70); }
            continue;
          }
          if (b.scold > 0) b.scold -= dt;
          b.slackT -= dt * (r.trait === 'telefon' ? 2 : 1) * (b.scold > 0 ? 0.25 : 1);
          if (b.slackT <= 0 && !b.lead && !b.wiping && (this.phase === 'service' || this.phase === 'closing')) {
            const chance = (1 - r.disc) * (1.25 - r.morale);
            if (Math.random() < chance) {
              b.slack = U.rand(9, 18);
              b.path = null;
              if (b.hold && b.hold.type === 'plate') { /* elindeki tabak bekler */ }
              this.agentSay(b, U.pick(SLACK_LINES), 2.6);
              A.play('pop', { p: 1.6, v: 0.5 });
            }
            b.slackT = U.rand(30, 70);
          }
        }
        if (b.path && b.path.length) { this.moveCust(b, dt, this.agentSpeed(b)); continue; }
        C.step(b.anim, 0, 0, dt, 150);
        if (b.wait > 0) { b.wait -= dt; continue; }
        if (b.job === 'bulasikci') this.dishAgent(b, dt);
        else if (b.job === 'clean' || b.job === 'komi') this.cleanAgent(b, dt);
        else this.hallAgent(b, dt);
      }
      this.dishRobot(dt);
    },
    // mola: yerinde solar, avluda belirir, sigarasını içip işine döner
    startAgentBreak(b) {
      const Y = G.AREAS[D.YARD];
      const used = new Set(this.workers.filter((w) => w.brk && w.brk.spot).map((w) => w.brk.spot.join(',')));
      const sp = (Y.spots || [[5, 1]]).find((q) => !used.has(q.join(','))) || Y.spots[0];
      b.brk = { stage: 'out', t: 0, home: [b.x, b.y], spot: sp, puff: 1, dur: U.rand(7, 10), smoking: false };
      b.path = null;
      this.agentSay(b, U.pick(['Beş dakikaya dönerim', 'Bir nefes alıp geliyorum', 'Kısa bir mola']), 1.6);
    },
    breakAgent(b, dt) {
      const k = b.brk;
      k.t += dt;
      C.step(b.anim, 0, 0, dt, 150);
      if (b.tp > 0) b.tp -= dt;
      if (k.stage === 'out' || k.stage === 'back') {
        b.fade = Math.min(1, k.t / 0.35);
        if (k.t < 0.35) return;
        b.fade = 0; b.tp = 0.35; k.t = 0;
        if (k.stage === 'out') {
          const Y = G.AREAS[D.YARD];
          b.x = tc(Y.gx + k.spot[0]); b.y = tc(k.spot[1]) + 6;
          b.anim.dir = 'down';
          k.stage = 'smoke'; k.smoking = true;
        } else {
          b.x = k.home[0]; b.y = k.home[1];
          b.brk = null;
          b.brkT = U.rand(0.35, 0.6) * this.dayLen;
          this.agentSay(b, U.pick(D.BREAK_LINES), 2.2);
        }
        return;
      }
      // sigara
      k.puff -= dt;
      if (k.puff <= 0) {
        k.puff = U.rand(1.8, 2.6);
        FX.burst(b.x + 14, b.y - 56, { n: 4, color: ['rgba(235,235,240,0.5)', 'rgba(210,210,220,0.4)'], speed: [10, 26], size: 6, size2: 18, life: [1.3, 2], angle: -Math.PI / 2, spread: 0.7, g: -10, drag: 0.6 });
      }
      if (k.t >= k.dur || this.phase !== 'service') { k.stage = 'back'; k.t = 0; k.smoking = false; }
    },
    scold(o, w) {
      if (!w.slack) return;
      w.slack = 0;
      w.scold = 70;
      w.slackT = U.rand(45, 90);
      w.rec.morale = Math.max(0, w.rec.morale - 0.03);
      w.rec.scolds = (w.rec.scolds || 0) + 1;
      this.agentSay(w, U.pick(SCOLD_LINES), 2.2);
      FX.float('Telefonu bırak!', o.x, o.y - 130, { color: '#ffc83d', size: 26 });
      A.play('slap', { v: 0.4, p: 1.3 });
      A.play('whistle', { v: 0.5 });
      this.buzz(o, 0.45, 120);
      this.give(o.p.slot, 2);
    },

    // salon: garson personeli ve robot garson
    hallAgent(b, dt) {
      if (b.task) { const t = b.task; b.task = null; this.agentAct(b, t); return; }
      b.think -= dt;
      if (b.think > 0) return;
      b.think = 0.35;
      const can = b.kind === 'bot' ? D.botCan(b.lv) : { serve: true, bill: true, order: true, seat: true, drink: true, upstairs: true, phone: true };
      const menu = this.menu;
      // grubu masaya götürüyor
      if (b.lead) {
        const tb = b.lead.table0;
        const sp = tb && this.tableSpot(b, tb);
        if (sp && this.agentGo(b, sp[0], sp[1], { k: 'seat', tb })) return;
        b.lead.state = 'queue'; b.lead.leader = null; if (tb) tb.claim = null; b.lead = null;
        return;
      }
      if (b.hold) {
        const h = b.hold;
        if (h.type === 'plate') {
          const r = D.match(h, menu);
          const gr = r && this.groups.find((g) => g.state === 'wait' && g.table && this.inZone(b, g.table.area) && g.members.some((m) => m.food === r.id && !m.gotFood));
          if (gr) { const sp = this.tableSpot(b, gr.table); if (sp && this.agentGo(b, sp[0], sp[1], { k: 'serve', tb: gr.table })) return; }
          const ps = this.passes.find((s) => !s.item);
          if (ps && this.agentGo(b, ps.x + 1, ps.y, { k: 'drop', s: ps })) return;
        } else if (h.type === 'glass' || h.type === 'bottle') {
          if (h.type === 'glass' && !h.kind) {
            const m = b.want && D.DRINKS[b.want];
            const st = m && this.stations.find((s) => s.type === b.want);
            if (st && !st.item && this.agentGo(b, st.x, st.y + 1, { k: 'pour', s: st })) return;
            b.hold = null;
            return;
          }
          const gr = this.groups.find((g) => g.state === 'wait' && g.table && g.members.some((m) => m.drink === h.kind && !m.gotDrink));
          if (gr) { const sp = this.tableSpot(b, gr.table); if (sp && this.agentGo(b, sp[0], sp[1], { k: 'drink', tb: gr.table })) return; }
          if (h.type === 'bottle') this.inv[h.kind] = (this.inv[h.kind] | 0) + 1;
          b.hold = null;
          return;
        } else if (h.type === 'dirty') {
          if (this.agentGo(b, this.retWin.x + 1, this.retWin.y, { k: 'deposit' })) return;
        }
        return this.agentHome(b);
      }
      const free = (tb) => this.inZone(b, tb.area);
      // telefon
      if (can.phone && b.kind === 'staff' && this.ring && !this.ring.by && this.phoneSt) {
        this.ring.by = b;
        if (this.agentGo(b, this.phoneSt.x, this.phoneSt.y - 1, { k: 'phone' })) return;
        this.ring.by = null;
      }
      // sipariş al
      if (can.order) {
        const gr = this.groups.find((g) => g.state === 'order' && g.table && free(g.table) && !g.claim);
        if (gr) { const sp = this.tableSpot(b, gr.table); if (sp && this.agentGo(b, sp[0], sp[1], { k: 'order', tb: gr.table, gr })) { gr.claim = b; return; } }
      }
      // hazır tabağı götür
      const want = {};
      for (const g of this.groups) if (g.state === 'wait' && g.table && free(g.table)) for (const m of g.members) if (!m.gotFood) want[m.food] = (want[m.food] || 0) + 1;
      for (const o of this.players) if (o.hold && o.hold.type === 'plate') { const r = D.match(o.hold, menu); if (r && want[r.id]) want[r.id]--; }
      for (const q of this.bots.concat(this.workers)) if (q !== b && q.hold && q.hold.type === 'plate') { const r = D.match(q.hold, menu); if (r && want[r.id]) want[r.id]--; }
      for (const s of this.passes) {
        const r = s.item && s.item.type === 'plate' ? D.match(s.item, menu) : null;
        if (r && want[r.id] > 0 && this.agentGo(b, s.x + 1, s.y, { k: 'take', s })) return;
      }
      // hesap
      const tb = this.tables.find((t) => t.coins > 0 && free(t) && !t.coinClaim);
      if (tb) { const sp = this.tableSpot(b, tb); if (sp && this.agentGo(b, sp[0], sp[1], { k: 'coins', tb })) { tb.coinClaim = b; return; } }
      // içecek
      if (can.drink) {
        const job = this.drinkJob(b);
        if (job) return;
      }
      // kapıdaki grubu karşıla
      if (can.seat) {
        const gr = this.groups.find((g) => g.state === 'queue');
        if (gr) {
          const tbl = this.pickTable(gr, b);
          if (tbl) {
            const m = gr.members[0];
            const tx = tileOf(m.x), ty = tileOf(m.y);
            const near = this.nearestWalk(tx - 1, ty, 0) || [tx, ty];
            tbl.claim = b;
            gr.claimTb = tbl;
            if (this.agentGo(b, near[0], near[1], { k: 'greet', gr, tb: tbl })) return;
            tbl.claim = null;
          }
        }
      }
      this.agentHome(b);
    },
    pickTable(gr, b) {
      const n = gr.members.length;
      let best = null, bs = 1e9;
      for (const t of this.tables) {
        if (t.group || t.dirty || t.coins || t.claim || t.seats < n || !this.inZone(b, t.area)) continue;
        const sc = (t.seats - n) * 10 + (b.kind === 'staff' && t.area === b.area ? 0 : 5) + (t.stain ? 3 : 0);
        if (sc < bs) { bs = sc; best = t; }
      }
      return best;
    },
    drinkJob(b) {
      const busy = new Set();
      for (const q of this.bots.concat(this.workers)) if (q.want) busy.add(q.wantFor);
      for (const g of this.groups) {
        if (g.state !== 'wait' || !g.table || !this.inZone(b, g.table.area)) continue;
        for (const m of g.members) {
          if (!m.drink || m.gotDrink || busy.has(m)) continue;
          const d = D.DRINKS[m.drink];
          if ((this.inv[d.stock] | 0) <= 0) continue;
          if (this.players.some((o) => o.hold && o.hold.kind === m.drink)) continue;
          if (d.src === 'fridge') {
            if (!this.fridgeSt) continue;
            b.want = m.drink; b.wantFor = m;
            if (this.agentGo(b, this.fridgeSt.x, this.fridgeSt.y + 1, { k: 'fridge' })) return true;
          } else if (d.src === 'tea') {
            const ts = this.stations.find((s) => s.type === 'tea');
            if (!ts || ts.cup) continue;
            b.want = 'tea'; b.wantFor = m;
            if (this.agentGo(b, ts.x, ts.y + 1, { k: 'tea', s: ts })) return true;
          } else {
            const gs = this.stations.find((s) => s.type === 'glass');
            const ms = this.stations.find((s) => s.type === m.drink);
            if (!gs || !ms || ms.item) continue;
            b.want = m.drink; b.wantFor = m;
            if (this.agentGo(b, gs.x, gs.y + 1, { k: 'glass' })) return true;
          }
          b.want = null; b.wantFor = null;
        }
      }
      return false;
    },
    agentAct(b, t) {
      const tb = t.tb;
      if (tb) this.faceTo(b, tb.cx, tb.cy);
      const menu = this.menu;
      switch (t.k) {
        case 'take': {
          const s = t.s;
          this.faceTo(b, tc(s.x), tr(s.y));
          if (!b.hold && s.item && s.item.type === 'plate' && D.match(s.item, menu)) {
            b.hold = s.item; s.item = null; A.play('pickup', { p: 1.3 });
            if (b.kind === 'bot') A.play('robot', { v: 0.4 });
          }
          break;
        }
        case 'drop': if (b.hold && !t.s.item) { t.s.item = b.hold; b.hold = null; A.play('place'); } break;
        case 'serve': {
          if (b.hold && tb.group && !this.serveFood(tb, b.hold, null)) {
            if (b.kind === 'staff' && b.rec.care < 0.3 && Math.random() < 0.06) { FX.float('Tabak devrildi!', tb.cx, tb.cy - 80, { color: '#ff5b4a', size: 24 }); A.play('break'); }
            b.hold = null;
          }
          break;
        }
        case 'drink': if (b.hold && tb.group && !this.serveDrink(tb, b.hold, null)) { b.hold = null; b.want = null; b.wantFor = null; } break;
        case 'coins': tb.coinClaim = null; if (tb.coins) this.collectCoins(tb, null); break;
        case 'order': if (t.gr) t.gr.claim = null; if (tb.group && tb.group.state === 'order') this.takeOrder(tb, null); break;
        case 'phone': if (this.ring && this.ring.by === b) this.answerPhone(null); break;
        case 'fridge': {
          const k = b.want;
          if (k && (this.inv[k] | 0) > 0) { this.inv[k]--; b.hold = { type: 'bottle', kind: k }; A.play('clink', { p: 1.5, v: 0.6 }); }
          b.want = null; b.wantFor = null;
          break;
        }
        case 'glass': b.hold = { type: 'glass', kind: null, fill: 0 }; A.play('clink', { p: 1.3, v: 0.6 }); break;
        case 'pour': {
          const s = t.s, stock = s.type === 'ayran' ? 'yogurt' : 'lemonj';
          if (!s.item && b.hold && (this.inv[stock] | 0) > 0) {
            this.inv[stock]--;
            b.hold.kind = s.type; b.hold.fill = 0; s.item = b.hold; b.hold = null; A.play('pour', { v: 0.6 });
            b.task = { k: 'collect', s }; b.wait = 1.4;
          } else { b.hold = null; b.want = null; b.wantFor = null; }
          break;
        }
        case 'collect': {
          const s = t.s;
          if (s.item && s.item.fill >= 1 && !b.hold) { b.hold = s.item; s.item = null; A.play('pickup'); }
          else if (s.item && s.item.fill < 1) { b.task = t; b.wait = 0.3; return; }
          b.want = null; b.wantFor = null;
          break;
        }
        case 'tea': {
          const s = t.s;
          if (!s.cup && (this.inv.teaLeaf | 0) > 0) { this.inv.teaLeaf--; s.cup = { type: 'glass', kind: 'tea', fill: 0 }; A.play('pour', { p: 1.2, v: 0.6 }); }
          b.task = { k: 'teaTake', s }; b.wait = 1;
          break;
        }
        case 'teaTake': {
          const s = t.s;
          if (s.cup && s.cup.fill >= 1 && !b.hold) { b.hold = s.cup; s.cup = null; A.play('pickup'); b.want = null; b.wantFor = null; }
          else if (s.cup) { b.task = t; b.wait = 0.3; }
          else { b.want = null; b.wantFor = null; }
          break;
        }
        case 'greet': {
          const gr = t.gr, tbl = t.tb;
          if (gr.state !== 'queue' || tbl.group || tbl.dirty || tbl.coins) { tbl.claim = null; break; }
          gr.state = 'follow'; gr.leader = b; gr.table0 = tbl; b.lead = gr;
          gr.members.forEach((m) => (m.path = null));
          this.agentSay(b, 'Hoş geldiniz, buyurun', 1.6);
          A.play('confirm', { v: 0.6 });
          this.custVoice(gr, 'merhaba', 0.3);
          break;
        }
        case 'seat': {
          const gr = b.lead;
          b.lead = null;
          tb.claim = null;
          if (!gr || gr.state !== 'follow' || tb.group) { if (gr) { gr.state = 'queue'; gr.leader = null; } break; }
          this.seatAt(gr, tb);
          break;
        }
        case 'collectDirty': if (!tb.group && tb.dirty && !b.hold) { b.hold = { type: 'dirty', n: tb.dirty }; tb.dirty = 0; A.play('clink'); } tb.cleanClaim = null; break;
        case 'deposit': if (b.hold && b.hold.type === 'dirty') { this.retWin.dirty += b.hold.n; b.hold = null; A.play('clink'); } break;
        case 'wipe': tb.cleanClaim = null; if (!tb.group && !tb.dirty && !tb.coins && tb.stain) b.wiping = { tb, t: 0, sprayed: false }; break;
        case 'rinse': if (b.cloth) b.cloth = 0; break;
      }
    },
    // komi ve temizlik robotu: tabak topla, masayı sprey sıkıp sil
    cleanAgent(b, dt) {
      if (b.wiping) {
        const w = b.wiping, tb = w.tb;
        if (tb.group || tb.dirty || tb.coins || !tb.stain) { b.wiping = null; return; }
        w.t += dt;
        this.faceTo(b, tb.cx, tb.cy);
        const skip = b.kind === 'staff' && b.rec.care < 0.35 && w.lazy == null ? (w.lazy = Math.random() < 0.3) : w.lazy;
        if (!w.sprayed && !skip && w.t > 0.2) { w.sprayed = true; A.play('spray', { v: 0.7 }); this.sprayFx(tb); }
        if (w.t > 0.8 && Math.random() < dt * 4) A.play('wipe', { p: 1.2, v: 0.6 });
        const need = b.kind === 'bot' ? Math.max(1.2, 2.8 - b.lv * 0.07) : 2.4 / b.rec.speed;
        if (w.t > need) {
          tb.stain = 0; tb.sprayed = false; tb.wipe = 0;
          tb.qual = w.sprayed ? 'clean' : 'dry';
          b.wiping = null;
          b.cloth = (b.cloth || 0) + 1;
          if (tb.qual === 'clean') { A.play('sparkle'); FX.float('Pırıl pırıl', tb.cx, tb.cy - 64, { color: '#7dffb0', size: 22 }); }
          else A.play('squeak');
        }
        return;
      }
      if (b.task) { const t = b.task; b.task = null; this.agentAct(b, t); return; }
      b.think -= dt;
      if (b.think > 0) return;
      b.think = 0.4;
      if (b.hold) { if (this.agentGo(b, this.retWin.x + 1, this.retWin.y, { k: 'deposit' })) return; return this.agentHome(b); }
      // bez kirlendiyse dolapta durula (robot 5. seviyeden sonra kendisi temizler)
      if ((b.cloth || 0) >= 4 && !(b.kind === 'bot' && b.lv >= 5)) {
        const cab = this.cabinets.find((c) => this.inZone(b, c.area)) || this.cabinets[0];
        if (cab && this.agentGo(b, cab.x + (cab.x === G.AREAS[cab.area].gx ? 1 : 0), cab.y + (cab.y === 0 ? 1 : 0), { k: 'rinse' })) { b.wait = 0; return; }
      }
      if ((b.cloth || 0) >= 4 && b.kind === 'bot') b.cloth = 0;
      let tb = this.tables.find((t) => !t.group && t.dirty > 0 && !t.coins && !t.cleanClaim && this.inZone(b, t.area));
      if (tb) { const sp = this.tableSpot(b, tb); if (sp && this.agentGo(b, sp[0], sp[1], { k: 'collectDirty', tb })) { tb.cleanClaim = b; return; } }
      tb = this.tables.find((t) => !t.group && !t.dirty && !t.coins && t.stain && !t.cleanClaim && this.inZone(b, t.area));
      if (tb) { const sp = this.tableSpot(b, tb); if (sp && this.agentGo(b, sp[0], sp[1], { k: 'wipe', tb })) { tb.cleanClaim = b; return; } }
      this.agentHome(b);
    },
    // bulaşıkçı: penceredeki kirli tabakları taşır, lavaboda yıkar, makineyi doldurur
    dishAgent(b, dt) {
      b.think -= dt;
      if (b.think > 0) return;
      b.think = 0.3;
      const [sx, sy] = this.custTile(b);
      const winF = [this.retWin.x - 1, this.retWin.y];
      if (b.hold && b.hold.type === 'dirty') {
        const dw = this.dws.find((s) => !s.run && s.load < D.dwCap(this.lv('dishwasher')));
        const sink = this.sinks.reduce((a, s) => (!a || s.dirty < a.dirty ? s : a), null);
        const tgt = dw || sink;
        const f = [tgt.x + 1, tgt.y];
        if (sx === f[0] && sy === f[1]) {
          this.faceTo(b, tc(tgt.x), tr(tgt.y));
          if (tgt.type === 'dishwasher') { const k = Math.min(b.hold.n, D.dwCap(this.lv('dishwasher')) - tgt.load); tgt.load += k; tgt.wait = 2.5; b.hold.n -= k; if (b.hold.n <= 0) b.hold = null; }
          else { tgt.dirty += b.hold.n; b.hold = null; }
          A.play('clink', { v: 0.6 });
          return;
        }
        this.agentGo(b, f[0], f[1], null, true);
        return;
      }
      if (this.retWin.dirty > 0) {
        if (sx === winF[0] && sy === winF[1]) { b.hold = { type: 'dirty', n: this.retWin.dirty }; this.retWin.dirty = 0; A.play('clink', { v: 0.6 }); this.faceTo(b, tc(this.retWin.x), tr(this.retWin.y)); return; }
        this.agentGo(b, winF[0], winF[1], null, true);
        return;
      }
      const sink = this.sinks.find((s) => s.dirty > 0 && s.wf !== this.frame);
      if (sink) {
        const f = [sink.x + 1, sink.y];
        if (sx === f[0] && sy === f[1]) {
          this.faceTo(b, tc(sink.x), tr(sink.y));
          b.washing = sink;
          sink.prog += (0.3 * b.rec.speed * (1 + this.lv('sink') * D.EFF.sink)) / 1.6;
          if (Math.random() < 0.5) A.play('wash', { v: 0.45 });
          if (sink.prog >= 1) { sink.prog = 0; sink.dirty--; this.toRack(1); A.play('clink', { p: 1.2, v: 0.6 }); }
          b.think = 0.3;
          return;
        }
        this.agentGo(b, f[0], f[1], null, true);
        return;
      }
      b.washing = null;
      const [hx, hy] = b.home;
      if (sx !== hx || sy !== hy) this.agentGo(b, hx, hy, null, true);
    },
    // bulaşık robotu: mutfakta yer kaplamaz, pencere ile lavabo arasında taşır ve yıkar
    dishRobot(dt) {
      const lv = this.dishLv;
      this.botWash = null;
      if (!lv) return;
      const sp = D.botSpeed(lv);
      this.dishT = (this.dishT || 0) + dt;
      if (this.dishT > 2.4 / sp && this.retWin.dirty > 0) {
        this.dishT = 0;
        const dw = lv >= 8 && this.dws.find((s) => !s.run && s.load < D.dwCap(this.lv('dishwasher')));
        this.retWin.dirty--;
        if (dw) { dw.load++; dw.wait = 2.5; }
        else { let sk = this.sinks[0]; for (const q of this.sinks) if (q.dirty < sk.dirty) sk = q; sk.dirty++; }
        A.play('clink', { p: 1.1, v: 0.5 });
      }
      for (const sk of this.sinks) {
        if (sk.dirty <= 0 || sk.wf === this.frame || this.workers.some((w) => w.washing === sk)) continue;
        this.botWash = sk;
        sk.prog += (dt * (0.4 + lv * 0.04) * (1 + this.lv('sink') * D.EFF.sink)) / 1.25;
        if (Math.random() < dt * 3) A.play('wash', { v: 0.45 });
        if (sk.prog >= 1) { sk.prog = 0; sk.dirty--; this.toRack(1); A.play('clink', { p: 1.2 }); }
        break;
      }
    },

    // ---------- personel günü ----------
    staffDayEnd() {
      this.quits = [];
      for (const r of this.staff) {
        const ratio = r.wage / D.ROLES[r.role].wage;
        r.morale = U.clamp(r.morale + (ratio - 1) * 0.5 + 0.015 - (r.scolds || 0) * 0.025, 0, 1);
        r.scolds = 0;
        r.days = (r.days | 0) + 1;
        if (r.morale < 0.12) this.quits.push(r);
      }
      if (this.quits.length) this.staff = this.staff.filter((r) => !this.quits.includes(r));
    },
    makeApplicants(role) {
      const base = D.ROLES[role].wage;
      const n = 3 + (Math.random() < 0.5 ? 1 : 0);
      const out = [];
      for (let i = 0; i < n; i++) {
        const sp = U.rand(0.75, 1.25), care = Math.random(), disc = Math.random();
        const tr0 = U.pick(D.TRAITS);
        const skill = (sp - 0.75) * 1.2 + care * 0.4 + disc * 0.4;
        const ask = Math.round((base * (0.86 + skill * 0.22 + U.rand(-0.04, 0.06))) / 500) * 500;
        const name = U.pick(D.FIRST) + ' ' + U.pick(D.LAST);
        out.push({ name, role, ask, speed: Math.round(sp * 100) / 100, care: Math.round(care * 100) / 100, disc: Math.round(disc * 100) / 100, trait: tr0.id, look: { sp: U.pick(['cat', 'bear', 'bunny', 'fox', 'frog', 'mouse', 'dog', 'chick', 'penguin', 'panda']), color: U.pick(['#c47f5a', '#8f9bb3', '#a3b86c', '#d9a441', '#9a7bb5', '#6aa6a0', '#c96f7a']), hat: 'none' }, seen: false, exp: 1 + Math.floor(Math.random() * 8) });
      }
      return out;
    },
    interviewLines(a) {
      const L = [];
      const exp = a.exp;
      L.push(['Daha önce nerede çalıştın?', exp > 4 ? exp + ' yıl bir esnaf lokantasında ' + D.ROLES[a.role].n.toLocaleLowerCase('tr-TR') + ' olarak çalıştım.' : exp > 1 ? 'Birkaç yıl kafelerde çalıştım, işi bilirim.' : 'İlk işim olacak ama çok hevesliyim.']);
      L.push(['Yoğun saatlerde ne yaparsın?', a.speed > 1.08 ? 'Koşturmayı severim, yoğunluk beni gaza getirir.' : a.speed < 0.9 ? 'Acele etmem, işi sağlam yaparım.' : 'Sakin kalırım, sırayla giderim.']);
      L.push(['Mesai sırasında telefon?', a.disc > 0.65 ? 'Telefon dolapta durur, iş iştir.' : a.disc < 0.35 ? 'Arada bir bakarım ama işi aksatmam... herhalde.' : 'Molada bakarım sadece.']);
      if (a.trait === 'ozenli' || a.trait === 'guler') L.push(['Müşteri şikayet ederse?', 'Önce özür dilerim, sonra hemen çözerim. Güler yüz her şeyi halleder.']);
      if (a.trait === 'sakar') L.push(['Hiç tabak kırdın mı?', 'Eee... birkaç tane. Ama ucuz tabaklardı.']);
      return L;
    },
    hire(a, wage) {
      this.staffId = (this.staffId | 0) + 1;
      const rec = { id: this.staffId, name: a.name, role: a.role, wage, speed: a.speed, care: a.care, disc: a.disc, trait: a.trait, look: a.look, morale: U.clamp(0.6 + (wage / a.ask - 1) * 1.5, 0.2, 1), area: 0, days: 0 };
      if (a.trait === 'tecrubeli') { rec.speed = Math.min(1.3, rec.speed + 0.08); rec.care = Math.min(1, rec.care + 0.15); }
      if (a.trait === 'hizli') rec.speed = Math.min(1.35, rec.speed + 0.1);
      if (a.trait === 'telefon') rec.disc = Math.max(0, rec.disc - 0.25);
      this.staff.push(rec);
      return rec;
    },
    staffCap() { return 2 + (this.areaOpen(1) ? 2 : 0) + (this.areaOpen(2) ? 3 : 0) + (this.areaOpen(3) ? 3 : 0) + 2; },

    // ---------- paket servis ----------
    updateOnline(dt) {
      const h = this.clock;
      const on = this.platformsOn();
      const svc = this.phase === 'service';
      // yeni sipariş
      if (svc && h < this.lastSeat + 0.15) {
        const hps = 12 / this.dayLen;
        const ads = 1 + this.lv('online_ads') * D.EFF.onlineAds;
        const rain = this.event && this.event.id === 'rain' ? 1.6 : 1;
        for (const p of on) {
          const rating = this.plat[p.id] == null ? 4 : this.plat[p.id];
          const rate = p.rate * 1.6 * D.rush(h) * ads * rain * (0.5 + rating * 0.12) * (1 + Math.min(this.day, 80) * 0.01);
          if (Math.random() < rate * hps * dt) this.newOnline(p);
        }
        // telefon
        const pl = this.lv('phone');
        if (pl && !this.ring && Math.random() < D.phoneRate(pl) * (1 + this.lv('courier') * 0.12) * D.rush(h) * 0.5 * hps * dt) {
          this.ring = { t: 12, by: null, rt: 0 };
        }
      }
      if (this.ring) {
        this.ring.t -= dt;
        this.ring.rt -= dt;
        if (this.ring.rt <= 0) { this.ring.rt = 1.25; A.play('doorbell', { p: 1.35, v: 0.8 }); }
        if (this.ring.t <= 0) {
          this.ring = null;
          this.dayStats.missed++;
          this.rep = Math.max(0, this.rep - 0.04);
          if (this.phoneSt) FX.float('Telefon cevapsız kaldı', tc(this.phoneSt.x), tr(this.phoneSt.y) - 70, { color: '#ff5b4a', size: 22 });
        }
      }
      // kendi kuryelerimiz: yoldaki kurye dönene kadar başka paket alamaz
      if (this.trips && this.trips.length) { for (let i = 0; i < this.trips.length; i++) this.trips[i] -= dt; this.trips = this.trips.filter((t) => t > 0); }
      for (const ord of this.online) {
        ord.t += dt;
        if (ord.state === 'done' || ord.state === 'cancel' || ord.courier) continue;
        if (ord.home) { if ((ord.state === 'packed' || ord.t >= ord.eta) && this.freeCouriers() > 0) this.spawnCourier(ord); }
        else if (ord.t >= ord.eta) this.spawnCourier(ord);
      }
      this.updateCouriers(dt);
      if (this.online.length > 30) this.online = this.online.filter((o) => o.state !== 'done' && o.state !== 'cancel');
    },
    newOnline(p, phone) {
      const menu = this.menu.filter((r) => this.canMake(r));
      if (!menu.length) return null;
      const n = Math.random() < 0.55 ? 1 : Math.random() < 0.75 ? 2 : 3;
      const foods = [];
      for (let i = 0; i < n; i++) foods.push(U.pick(menu).id);
      const bottles = this.drinks.filter((k) => D.DRINKS[k].src === 'fridge' && (this.inv[k] | 0) > 0);
      const drinks = [];
      if (bottles.length && Math.random() < 0.6) { drinks.push(U.pick(bottles)); if (Math.random() < 0.3) drinks.push(U.pick(bottles)); }
      const price = foods.reduce((a, id) => a + D.RID[id].price, 0) + drinks.reduce((a, id) => a + D.DRINKS[id].price, 0);
      // kendi kuryemiz varsa telefon siparişi eve gider: getirme ücreti bizde kalır, komisyon yok
      const home = !!phone && this.lv('courier') > 0;
      const ord = { no: ++this.orderNo, plat: phone ? null : p.id, phone: !!phone, home, col: home ? D.COURIER_LOOK.col : phone ? '#2b2f3f' : p.col, ink: phone ? '#ffffff' : p.ink, foods, drinks, packed: [], state: 'cook', t: 0, eta: home ? U.rand(40, 60) : U.rand(32, 50), price: price + (home ? D.DELIVERY_FEE : 0), courier: null };
      this.online.push(ord);
      const tk = { id: ++this.ticketId, kind: 'online', ord, t: 0 };
      this.tickets.push(tk);
      this.newTicket = { tk, t: 0 };
      A.play('orderbell', { p: 1.15 });
      this.buzzRole('chef', 0.3, 80);
      FX.float((home ? 'Eve teslim #' : phone ? 'Telefon siparişi #' : p.n + ' #') + ord.no, 640, tr(12) - 40, { color: home ? '#ffc83d' : phone ? '#f4ecdc' : p.col, size: 26 });
      Voice.say(['yeni_siparis'], { key: 'online', cd: 4 });
      return ord;
    },
    answerPhone(o) {
      if (!this.ring) return o && this.sayTo(o, 'Telefon çalmıyor');
      if (o && o.hold) return this.sayTo(o, 'Önce elindekini bırak');
      this.ring = null;
      const ord = this.newOnline(null, true);
      if (o) this.give(o.p.slot, 4);
      A.play('confirm');
      if (this.phoneSt) FX.float(ord ? (ord.home ? 'Eve teslim siparişi #' : 'Gel-al siparişi #') + ord.no : 'Menüde hazırlanacak yemek yok', tc(this.phoneSt.x), tr(this.phoneSt.y) - 80, { color: '#f4ecdc', size: 22 });
      this.dayStats.phone++;
    },
    // paket tezgahı: tabağı paketle, paket tamamlanınca kapanır ve rafa götürülür
    packAct(o, s) {
      const h = o.hold;
      if (!h && s.bag && s.bag.sealed) {
        o.hold = { type: 'bag', ord: s.bag.ord, no: s.bag.ord.no, col: s.bag.ord.col, sealed: true };
        s.bag = null;
        A.play('pickup');
        return;
      }
      if (h && h.type === 'plate') {
        const r = D.match(h, this.menu);
        if (!r) return this.sayTo(o, 'Tabak eksik');
        const need = (ord) => { const left = ord.foods.slice(); for (const id of ord.packed) left.splice(left.indexOf(id), 1); return left.includes(r.id); };
        let ord = s.bag && !s.bag.sealed && need(s.bag.ord) ? s.bag.ord : null;
        if (!ord && !s.bag) ord = this.online.find((x) => x.state === 'cook' && !this.packs.some((p) => p.bag && p.bag.ord === x) && need(x));
        if (!ord) return this.sayTo(o, s.bag ? 'Bu pakete girmiyor' : 'Bunu isteyen paket siparişi yok');
        if (!s.bag) s.bag = { ord, sealed: false };
        ord.packed.push(r.id);
        this.giveSet(h.by, 7);
        h.items = []; h.by = new Set(); h.passed = false;
        this.toRack(0);
        o.hold = null;
        this.dirtyFromPack = (this.dirtyFromPack || 0) + 1;
        A.play('place', { p: 1.1 });
        A.play('swish', { v: 0.5 });
        if (ord.packed.length >= ord.foods.length) {
          s.bag.sealed = true;
          ord.state = 'packed';
          for (const k of ord.drinks) { if ((this.inv[k] | 0) > 0) this.inv[k]--; else ord.missing = true; }
          A.play('snip', { v: 0.6 });
          FX.float('Paket #' + ord.no + ' hazır', tc(s.x), tr(s.y) - 60, { color: '#ffc83d', size: 24 });
          Voice.say(['siparis_hazir'], { key: 'pack', cd: 3 });
        }
        return;
      }
      if (h && h.type === 'bag') return this.sayTo(o, 'Paketi rafa koy');
      // paket yoksa sıradan tezgah gibi
      if (!h && s.item) { o.hold = s.item; s.item = null; A.play('pickup'); return; }
      if (h && !s.item && !s.bag && h.type !== 'dirty') { s.item = h; o.hold = null; A.play('place'); return; }
      if (s.bag && !s.bag.sealed) return this.sayTo(o, 'Paket #' + s.bag.ord.no + ' tamamlanmadı');
      return this.sayTo(o, 'Hazır tabağı paketlemek için buraya getir');
    },
    freeCouriers() {
      const n = this.lv('courier');
      if (!n) return 0;
      const inShop = this.couriers.filter((c) => c.own && c.state !== 'out').length;
      return n - inShop - (this.trips ? this.trips.length : 0);
    },
    spawnCourier(ord) {
      const ex = ENTRY[0];
      const shelfF = this.shelves.length ? [this.shelves[0].x + 1, this.shelves[0].y] : [G0.gx + 14, 12];
      const c = {
        ord, x: tc(ex[0]), y: tr(ex[1]) + 20, anim: { dir: 'up' }, path: this.path(ex[0], ex[1], shelfF[0], shelfF[1]) || [], state: 'in', t: 0,
        pat: 60 * (1 + this.lv('packer') * D.EFF.packer), look: ord.phone ? { sp: U.pick(['cat', 'bear', 'dog', 'fox', 'panda']), color: U.pick(['#c47f5a', '#8f9bb3', '#a3b86c']), hat: 'none' } : { sp: U.pick(['dog', 'fox', 'bear', 'cat', 'bunny', 'mouse']), color: U.pick(['#c47f5a', '#8f9bb3', '#d9a441', '#6aa6a0']), hat: 'helmet' },
        seed: Math.random() * 9,
      };
      if (ord.home) {
        // bizim kurye: dükkanın renginde mont ve kask, sabırla bekler
        c.own = true;
        c.pat = 150;
        c.look = { sp: U.pick(['dog', 'fox', 'bear', 'cat', 'bunny']), color: U.pick(['#c47f5a', '#8f9bb3', '#d9a441']), hat: 'helmet' };
      }
      ord.courier = c;
      this.couriers.push(c);
      A.play('doorbell', { p: 1.15, v: 0.7 });
    },
    updateCouriers(dt) {
      for (const c of this.couriers) {
        c.t += dt;
        const ord = c.ord;
        if (c.state === 'in') {
          if (this.moveCust(c, dt, 200)) { c.state = 'wait'; c.t = 0; c.anim.dir = 'left'; }
        } else if (c.state === 'wait') {
          C.step(c.anim, 0, 0, dt, 150);
          c.anim.dir = 'left';
          const sh = this.shelves.find((s) => s.bags.some((b) => b.ord === ord));
          if (sh) {
            sh.bags = sh.bags.filter((b) => b.ord !== ord);
            ord.state = 'done';
            this.payOnline(ord, c);
            if (c.own) { (this.trips || (this.trips = [])).push(D.tripTime(this.lv('scooter'))); this.dayStats.home = (this.dayStats.home || 0) + 1; }
            c.state = 'out';
            const ex = U.pick(ENTRY);
            const [sx, sy] = this.custTile(c);
            c.path = this.path(sx, sy, ex[0], ex[1]) || [];
            continue;
          }
          if (c.t > c.pat || (this.phase === 'closing' && this.clock > 23.4)) {
            ord.state = 'cancel';
            this.dayStats.cancel++;
            if (ord.plat) this.plat[ord.plat] = U.clamp((this.plat[ord.plat] == null ? 4 : this.plat[ord.plat]) - 0.25, 1, 5);
            else this.rep = Math.max(0, this.rep - 0.1);
            FX.float('Sipariş #' + ord.no + ' iptal', c.x, c.y - 120, { color: '#ff5b4a', size: 24 });
            A.play('grumble', { p: 0.9 });
            c.state = 'out';
            const ex = U.pick(ENTRY);
            const [sx, sy] = this.custTile(c);
            c.path = this.path(sx, sy, ex[0], ex[1]) || [];
            this.tickets = this.tickets.filter((t) => t.ord !== ord);
            for (const p of this.packs) if (p.bag && p.bag.ord === ord) p.bag = null;
          }
        } else if (c.state === 'out') {
          if (this.moveCust(c, dt, 230)) c.dead = true;
        }
      }
      if (this.couriers.some((c) => c.dead)) this.couriers = this.couriers.filter((c) => !c.dead);
      if (this.tickets.length) this.tickets = this.tickets.filter((t) => t.kind !== 'online' || (t.ord.state !== 'done' && t.ord.state !== 'cancel'));
    },
    payOnline(ord, c) {
      const p = ord.plat && D.PLAT[ord.plat];
      const fee = p ? Math.round(ord.price * p.fee) : 0;
      const net = ord.price - fee;
      this.money += net;
      this.earned += ord.price;
      this.dayStats.online++;
      this.dayStats.onlineGross += ord.price;
      this.dayStats.onlineFee += fee;
      this.dayStats.sales += ord.price;
      if (p) this.plat[p.id] = U.clamp((this.plat[p.id] == null ? 4 : this.plat[p.id]) + (ord.missing ? -0.1 : 0.04 + this.lv('packer') * D.EFF.packerRep), 1, 5);
      FX.float('+' + this.fmt(net), c.x, c.y - 120, { color: '#ffc83d', size: 28 });
      A.play('register');
    },

    // ---------- tedarikçi teslimatı ----------
    updateDeliveries(dt) {
      for (const id in this.deliveries) {
        const d = this.deliveries[id];
        d.eta -= dt;
        if (d.eta <= 0) {
          delete this.deliveries[id];
          const sup = D.SUP[id];
          const unload = [G0.gx + 6, 1];
          const w = { sup, items: d.items, x: tc(BACKDOOR[0]), y: tr(BACKDOOR[1]) - 8, anim: { dir: 'up' }, path: this.path(BACKDOOR[0], BACKDOOR[1], unload[0], unload[1], true) || [], state: 'in', t: 0, queue: null, seed: Math.random() * 9 };
          this.walkers.push(w);
          A.play('truck');
          A.play('door');
        }
      }
      for (const w of this.walkers) {
        w.t += dt;
        if (w.state === 'in') {
          if (this.moveCust(w, dt, 240)) { w.state = 'unload'; w.t = 0; w.anim.dir = 'up'; w.queue = Object.keys(w.items); }
        } else if (w.state === 'unload') {
          C.step(w.anim, 0, 0, dt, 150);
          if (w.t > 0.34) {
            w.t = 0;
            const k = w.queue.shift();
            if (k) {
              const n = w.items[k];
              delete w.items[k];
              this.inv[k] = Math.min(this.capOf(k), (this.inv[k] | 0) + n);
              const c = this.crateOf[k];
              if (c) c.warned = 0;
              const fx = c ? tc(c.x) : w.x, fy = c ? tr(c.y) - 40 : w.y - 100;
              A.play('pop', { p: 0.9 + Math.random() * 0.3 });
              FX.float('+' + n + ' ' + this.nameOf(k), fx, fy, { color: '#7dffb0', size: 22 });
              if (c) FX.burst(fx, fy + 30, { n: 8, color: ['#c48a52', '#e9d3a8'], speed: [40, 140], size: 5, life: [0.3, 0.6] });
            } else {
              w.state = 'out';
              const [sx, sy] = this.custTile(w);
              w.path = this.path(sx, sy, BACKDOOR[0], BACKDOOR[1], true) || [];
              Voice.say(['tedarik_geldi'], { key: 'deliv2', cd: 6 });
            }
          }
        } else if (w.state === 'out') {
          if (this.moveCust(w, dt, 260)) { w.dead = true; A.play('door'); }
        }
      }
      if (this.walkers.some((w) => w.dead)) this.walkers = this.walkers.filter((w) => !w.dead);
    },
  };
  Object.assign(K.Kitchen.prototype, Staff);
})();
