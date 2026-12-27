/* Fred Party - dikkat ve hafıza oyunları: Görünce Bas, Farklı Olan Kim, Bardak Altı, Kim Kayboldu, Gölge Avı */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char, Q = FG.Quick;
  const { W, INK, CREAM, SUN, TAU, FLOOR } = Q;
  const MODES = { ffa: 'En çok puan toplayan kazanır', team: 'Takımın puanları toplanır' };
  const sec = (t) => t.toFixed(2).replace('.', ',') + ' sn';
  const COL = [['Kırmızı', '#ff4a3d'], ['Mavi', '#3d7bff'], ['Yeşil', '#2fbf71'], ['Sarı', '#ffc83d'], ['Mor', '#a45cff'], ['Turuncu', '#ff8c2a'], ['Pembe', '#ff7ab0']];
  // spot ışıklı stüdyo sahnesi (Görünce Bas ve Gölge Avı)
  const studio = (key, a, b, floor) => Q.sprite(key, W, FLOOR, (g) => {
    g.fillStyle = Q.grad(g, 0, FLOOR, a, b); g.fillRect(0, 0, W, FLOOR);
    // perde kıvrımları
    for (let x = 0; x < W; x += 64) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x, 0, 20, FLOOR); g.fillStyle = 'rgba(255,255,255,0.045)'; g.fillRect(x + 28, 0, 14, FLOOR); }
    g.fillStyle = floor; g.beginPath(); g.moveTo(0, 716); g.lineTo(W, 716); g.lineTo(W, FLOOR); g.lineTo(0, FLOOR); g.fill();
    g.fillStyle = INK; g.fillRect(0, 712, W, 7);
    for (let i = -14; i <= 14; i++) { g.strokeStyle = 'rgba(27,30,46,0.22)'; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2 + i * 90, 720); g.lineTo(W / 2 + i * 158, FLOOR); g.stroke(); }
    // ışık konileri
    for (const [x0, x1] of [[430, 730], [1490, 1190]]) {
      const gr = g.createLinearGradient(x0, 0, x1, 720); gr.addColorStop(0, 'rgba(255,244,206,0.34)'); gr.addColorStop(1, 'rgba(255,244,206,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - 26, 96); g.lineTo(x0 + 26, 96); g.lineTo(x1 + 300, 780); g.lineTo(x1 - 300, 780); g.closePath(); g.fill();
      g.save(); g.translate(x0, 92); g.rotate(x0 < W / 2 ? -0.35 : 0.35); Q.box(g, -30, -44, 60, 62, 12, '#3a4166', 6); Q.box(g, -36, 12, 72, 16, 6, '#565e88', 6); g.restore();
    }
  });

  // =========================================================
  // GÖRÜNCE BAS
  // =========================================================
  const art = (id) => ({ k: 'art', id }), farm = (id) => ({ k: 'farm', id }), spc = (id) => ({ k: 'sp', id });
  const LOOKALIKE = [
    [farm('hen'), farm('duck'), spc('chick'), spc('penguin')], [farm('sheep'), farm('goat'), farm('black'), farm('rabbit')], [farm('horse'), farm('donkey'), farm('cow')],
    [art('apple'), art('tomato'), art('cherry'), art('heart')], [art('banana'), art('moon'), art('cheese'), art('carrot')], [spc('fox'), spc('cat'), spc('dog'), spc('bear')],
    [art('star'), art('sun'), art('flower'), art('gem')], [art('key'), art('sword'), art('torch'), art('pickaxe')], [spc('panda'), spc('mouse'), spc('bunny'), spc('bear')],
  ];
  class Spot extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 8, normal: 14, long: 24 } });
      this.answer = 'press';
      this.bag = [];
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      if (!this.bag.length) this.bag = U.shuffle(['item', 'color', 'pair', 'dice', 'word', 'prev']);
      let kind = r === 1 ? 'item' : this.bag.pop();
      if (r === 1) this.bag = this.bag.filter((k) => k !== 'item');
      this.kind = kind;
      this.gap = U.lerp(1.25, 0.72, lv) * (kind === 'dice' || kind === 'word' ? 1.25 : 1);
      this.card = null;
      this.cardT = 0;
      this.shown = 0;
      this.missed = 0;
      this.hitAt = U.randi(3, 6);
      let t = '', sub = '';
      if (kind === 'item') { this.set = U.pick(LOOKALIKE.filter((s) => s !== this.lastSet)); this.lastSet = this.set; this.want = U.pick(this.set); t = Q.itemName(this.want) + ' Görünce Bas'; sub = 'Benzerlerine aldanma'; }
      if (kind === 'color') { this.want = U.pick(COL); t = this.want[0] + ' Görünce Bas'; sub = 'Şeklin önemi yok, renge bak'; }
      if (kind === 'pair') { this.set = U.pick(LOOKALIKE).concat(U.pick(LOOKALIKE)); t = 'İkisi Aynıysa Bas'; sub = 'Yan yana iki şey çıkar'; }
      if (kind === 'prev') { this.set = U.pick(LOOKALIKE); t = 'Öncekiyle Aynıysa Bas'; sub = 'Az önce ne çıktığını unutma'; }
      if (kind === 'dice') { this.want = U.randi(5, 9); t = 'Zarlar ' + this.want + ' Ederse Bas'; sub = 'İki zarı topla'; }
      if (kind === 'word') { t = 'Yazı Kendi Rengindeyse Bas'; sub = 'Yazan renkle boyası aynı olmalı'; }
      return { title: t, sub };
    }
    go() { this.deal(); }
    deal() {
      this.shown++;
      const hit = this.shown >= this.hitAt;
      const k = this.kind, prev = this.card;
      const other = (list, not) => { const l = list.filter((x) => !not.includes(x)); return U.pick(l.length ? l : list); };
      const c = { hit, rot: U.rand(-0.1, 0.1), n: this.shown };
      if (k === 'item') c.it = hit ? this.want : other(this.set, [this.want, this.shown % 3 ? prev && prev.it : null]);
      else if (k === 'color') { c.col = hit ? this.want : other(COL, [this.want, prev && prev.col]); c.shape = U.randi(0, 2); }
      else if (k === 'pair') { c.a = U.pick(this.set); c.b = hit ? c.a : other(this.set, [c.a]); if (!hit && c.a.id === c.b.id) c.b = other(this.set.filter((x) => x.id !== c.a.id), []); }
      else if (k === 'prev') c.it = hit && prev ? prev.it : other(this.set, [prev && prev.it]);
      else if (k === 'dice') { do { c.a = U.randi(1, 6); c.b = U.randi(1, 6); } while (hit !== (c.a + c.b === this.want)); c.ra = U.rand(-0.3, 0.3); c.rb = U.rand(-0.3, 0.3); }
      else if (k === 'word') { c.w = U.pick(COL); c.col = hit ? c.w : other(COL, [c.w]); }
      this.card = c;
      this.cardT = 0;
      if (hit) this.hitAt = this.shown + U.randi(2, 5);
      A.play('card', { p: 0.9 + (this.shown % 4) * 0.08 });
      this.qs.forEach((q) => I.rumble(q.p.device, 0.08, 24));
    }
    play(dt) {
      this.cardT += dt;
      const ps = this.pressers('a');
      if (ps.length && this.card) {
        // kart yeni değiştiyse el öncekine basmıştır: insan 0,12 saniyeden hızlı tepki veremez
        const late = this.cardT < 0.12, prev = late && this.prevHit;
        if ((this.card.hit && !late) || prev) {
          const t = prev ? this.gap + this.cardT : this.cardT;
          A.play('ding');
          this.settle(this.qs.map((q) => (ps.includes(q) ? { q, pts: 3, msg: sec(t) } : { q, pts: 0, msg: 'Geç Kaldı', buzz: 'Geç Kaldın' })), 'İlk Gören: ' + ps.map((q) => q.p.name).join(' ve '), { t: 2.2 });
          return;
        }
        for (const q of ps) this.foul(q, 'Yanlış Bastın', 1.1);
      }
      if (this.cardT >= this.gap) {
        this.prevHit = this.card.hit;
        if (this.card.hit && ++this.missed >= 3) {
          this.settle(this.qs.map((q) => ({ q, pts: 0, msg: 'Kaçırdı', buzz: 'Kaçırdın' })), 'Üç Kez Geçti, Kimse Görmedi', { t: 2.2 });
          return;
        }
        this.deal();
      }
    }
    paint(g) {
      Q.blit(g, studio('spotbg', '#a8323f', '#5e1b33', '#c98f5a'), 0, 0);
      const c = this.card, cx = W / 2, cy = 452;
      // kart desteği
      for (let i = 4; i > 0; i--) { g.save(); g.translate(cx, cy + 6 + i * 4); g.rotate(i * 0.012 * (i % 2 ? 1 : -1)); Q.box(g, -330, -235, 660, 470, 34, '#d9cfbb', 7); g.restore(); }
      const play = this.phase !== 'card';
      const f = play && c ? U.clamp(this.cardT / 0.11, 0, 1) : 1;
      g.save();
      g.translate(cx, cy);
      g.scale(Math.max(0.02, U.ease.outQuad(f)), 1);
      const win = this.phase === 'result' && c && c.hit;
      Q.box(g, -330, -235, 660, 470, 34, play ? (win ? '#c9f2d8' : CREAM) : '#3a4166', 8);
      if (!play || !c) this.back(g);
      else { g.rotate(c.rot * 0.25); this.face(g, c); }
      g.restore();
    }
    back(g) {
      Q.box(g, -300, -205, 600, 410, 22, null, 6, 'rgba(244,236,220,0.35)');
      for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) { g.save(); g.translate(x * 82, y * 76); g.rotate(Math.PI / 4); Q.box(g, -14, -14, 28, 28, 5, (x + y) % 2 ? 'rgba(255,200,61,0.55)' : 'rgba(244,236,220,0.25)'); g.restore(); }
    }
    face(g, c) {
      const k = this.kind;
      if (k === 'item' || k === 'prev') Q.item(g, c.it, 0, 0, 330);
      else if (k === 'pair') { Q.item(g, c.a, -152, 0, 236); Q.item(g, c.b, 152, 0, 236); }
      else if (k === 'dice') { this.die(g, -140, 0, 196, c.a, c.ra); this.die(g, 140, 0, 196, c.b, c.rb); }
      else if (k === 'word') FX.text(g, c.w[0], 0, 6, 150, c.col[1], { stroke: INK, sw: 14, shadow: false });
      else if (k === 'color') {
        const col = c.col[1];
        if (c.shape === 0) {
          g.beginPath(); g.moveTo(0, 96); g.quadraticCurveTo(26, 150, -6, 196); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
          Q.poly(g, [-18, 104, 18, 104, 0, 78], col, 7); Q.ell(g, 0, -42, 118, 134, 0, col, 8); Q.ell(g, -44, -92, 20, 34, 0.5, 'rgba(255,255,255,0.55)');
        } else if (c.shape === 1) {
          Q.box(g, -130, -70, 260, 200, 18, col, 8); Q.box(g, -146, -108, 292, 62, 14, U.shade(col, 0.14), 8); Q.box(g, -24, -108, 48, 238, 0, CREAM, 6);
          Q.ell(g, -44, -138, 44, 24, 0.5, CREAM, 7); Q.ell(g, 44, -138, 44, 24, -0.5, CREAM, 7);
        } else {
          g.beginPath(); g.arc(0, 10, 160, Math.PI, 0); for (let i = 2; i >= -1; i--) g.arc(i * 80 - 40, 10, 40, 0, Math.PI, true); g.closePath();
          g.fillStyle = col; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
          g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 140); g.arc(28, 140, 28, Math.PI, 0, true); g.lineWidth = 11; g.stroke();
        }
      }
    }
    die(g, x, y, s, n, rot) {
      g.save(); g.translate(x, y); g.rotate(rot);
      Q.box(g, -s / 2, -s / 2 + 14, s, s, s * 0.2, '#b9ae98', 8); Q.box(g, -s / 2, -s / 2, s, s, s * 0.2, '#ffffff', 8);
      const d = s * 0.27, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n];
      for (const q of P) Q.ell(g, q[0] * d, q[1] * d, s * 0.095, s * 0.095, 0, n === 1 ? '#ff4a3d' : INK);
      g.restore();
    }
  }
  FG.Games.add({
    id: 'spot', name: 'Görünce Bas', color: '#c23b4a', color2: '#ffc83d', icon: '', tag: 'Refleks', cat: 'quick',
    desc: 'Kartlar hızla açılıyor. Kural her tur değişir: tavuk görünce, zarlar yedi edince, ikisi aynıysa. İlk basan alır.',
    rules: ['Önce kuralı oku: örneğin Tavuk Görünce Bas.', 'Kart kurala uyduğu an A\'ya ilk basan 3 puan alır.', 'Yanlış karta basarsan 1 puan gider ve kısa süre basamazsın.', 'Kartlar gittikçe hızlanır. Geç kalanın kolu titrer.'],
    lengths: { short: '8 Tur', normal: '14 Tur', long: '24 Tur' },
    controls: [['a', 'Bas']], modes: MODES, minPlayers: 1, music: 'upbeat',
    create: (ctx) => new Spot(ctx),
  });

  // =========================================================
  // FARKLI OLAN KİM
  // =========================================================
  const SPS = ['cat', 'bear', 'bunny', 'fox', 'frog', 'panda', 'penguin', 'mouse', 'dog', 'chick', 'dragon'];
  const HT = ['beanie', 'cap', 'crown', 'bow', 'phones', 'tophat', 'flower', 'sprout', 'pirate', 'viking'];
  const DIFF = { sp: 'Türü Farklı', hat: 'Şapkası Farklı', nohat: 'Şapkası Yok', col: 'Rengi Farklı', dir: 'Başka Yöne Bakıyor', expr: 'Yüzü Farklı' };
  class Odd extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 7, normal: 12, long: 20 } });
      this.answer = 'press';
      this.moves = 'Bu Farklı';
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.limit = Math.round(U.lerp(14, 20, lv));
      this.cols = Math.min(11, Math.round(U.lerp(5, 11, lv)));
      this.rows = lv < 0.2 ? 2 : lv < 0.6 ? 3 : 4;
      const sp = U.pick(SPS), col = U.pick(COL)[1], hat = U.pick(HT);
      const base = { k: 'sp', id: sp, col, hat: 'none' }, odd = Object.assign({}, base);
      const kinds = r === 1 ? ['sp'] : lv < 0.3 ? ['sp', 'hat', 'col'] : lv < 0.65 ? ['hat', 'nohat', 'dir', 'expr', 'col'] : ['dir', 'expr', 'nohat', 'hat', 'col'];
      const d = U.pick(kinds.filter((k) => k !== this.lastD).length ? kinds.filter((k) => k !== this.lastD) : kinds);
      this.lastD = this.diff = d;
      if (d === 'sp') odd.id = U.pick(SPS.filter((s) => s !== sp));
      if (d === 'hat') { base.hat = hat; odd.hat = U.pick(HT.filter((h) => h !== hat)); }
      if (d === 'nohat') { base.hat = hat; odd.hat = 'none'; }
      if (d === 'col') { base.hat = odd.hat = hat; odd.col = U.mix(col, U.rgb(col)[2] > 150 ? '#ffffff' : '#1b1e2e', U.lerp(0.42, 0.3, lv)); }
      if (d === 'dir') { base.dir = U.pick(['left', 'right']); odd.dir = base.dir === 'left' ? 'right' : 'left'; base.hat = odd.hat = hat; }
      if (d === 'expr') { base.expr = 'happy'; odd.expr = U.pick(['angry', 'sad', 'surprise']); }
      this.base = base;
      this.oddIt = odd;
      const n = this.cols * this.rows, mid = Math.floor(this.rows / 2) * this.cols + Math.floor(this.cols / 2);
      // herkes ortadan başlar, aranan hep biraz uzakta olur
      do this.at = U.randi(0, n - 1); while (Math.abs((this.at % this.cols) - (mid % this.cols)) + Math.abs(Math.floor(this.at / this.cols) - Math.floor(mid / this.cols)) < 2);
      for (const q of this.qs) q.cur = mid;
      this.found = false;
      return { title: 'Farklı Olanı Bul', sub: 'Üstüne git, ilk basan alır', rule: 'Aralarında Biri Farklı, Üstüne Git ve Bas' };
    }
    play() {
      const hit = [];
      for (const q of this.qs) {
        const c = q.p.in;
        if (q.out <= 0 && c.nav) {
          let x = q.cur % this.cols, y = Math.floor(q.cur / this.cols);
          if (c.nav === 'left') x--; else if (c.nav === 'right') x++; else if (c.nav === 'up') y--; else y++;
          if (x >= 0 && y >= 0 && x < this.cols && y < this.rows) { q.cur = y * this.cols + x; A.play('nav', { key: q.i }); }
        }
        if (q.out <= 0 && c.pressed('a')) { if (q.cur === this.at) hit.push(q); else this.foul(q, 'O Değil', 1.3); }
      }
      if (hit.length) this.end(hit);
      else if (this.pt > this.limit) this.end([]);
    }
    end(hit) {
      this.found = true;
      this.settle(this.qs.map((q) => (hit.includes(q) ? { q, pts: 3, msg: 'İlk Bulan' } : { q, pts: 0, msg: 'Bulamadı', buzz: 'Geç Kaldın' })), DIFF[this.diff], { t: 2.6 });
    }
    cell(i) {
      const cw = Math.min(250, 1760 / this.cols), ch = Math.min(270, 690 / this.rows), x = i % this.cols, y = Math.floor(i / this.cols);
      return { x: W / 2 + (x - (this.cols - 1) / 2) * cw, y: 480 + (y - (this.rows - 1) / 2) * ch, cw, ch };
    }
    paint(g) {
      Q.blit(g, Q.sprite('oddbg', W, FLOOR, (c) => {
        c.fillStyle = '#f0c987'; c.fillRect(0, 0, W, FLOOR);
        for (let i = -10; i < 30; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(214,140,60,0.12)'; c.beginPath(); c.moveTo(i * 120, 0); c.lineTo(i * 120 + 120, 0); c.lineTo(i * 120 - 300, FLOOR); c.lineTo(i * 120 - 420, FLOOR); c.fill(); }
      }), 0, 0);
      const n = this.cols * this.rows, res = this.found && (this.phase === 'result' || this.done);
      const c0 = this.cell(0), s = Math.min(c0.cw * 1.02, c0.ch * 0.88);
      const inn = this.phase === 'card' ? U.clamp((this.pt - 1.2) / 0.4, 0, 1) : 1;
      if (this.phase === 'card' && !this.pt) { this.crowd(g); return; }
      for (let y = 0; y < this.rows; y++) {
        const a = this.cell(y * this.cols);
        Q.box(g, a.x - a.cw / 2 - 10, a.y + a.ch * 0.34, a.cw * this.cols + 20, a.ch * 0.13, 12, '#c98f5a', 6);
      }
      for (let i = 0; i < n; i++) {
        const c = this.cell(i), odd = i === this.at;
        const k = U.clamp(inn * 2 - (i / n), 0, 1);
        if (k <= 0) continue;
        g.save();
        if (res && !odd) g.globalAlpha = 0.35;
        const jump = res && odd ? Math.abs(Math.sin(this.pt * 7)) * 26 : 0;
        Q.item(g, odd ? this.oddIt : this.base, c.x, c.y - jump + (1 - U.ease.outBack(k)) * 60, s);
        g.restore();
      }
      // imleçler: köşe işaretleri, üst üste gelince iç içe durur
      if (this.phase === 'play' || res) {
        const here = {};
        for (const q of this.qs) {
          const c = this.cell(q.cur), j = here[q.cur] = (here[q.cur] || 0) + 1, m = 4 + (j - 1) * 11;
          const x = c.x - c.cw / 2 + m, y = c.y - c.ch / 2 + m, w = c.cw - m * 2, h = c.ch * 0.94 - m * 2, L = Math.min(38, w * 0.26);
          g.save();
          if (q.out > 0) g.globalAlpha = 0.35 + Math.abs(Math.sin(this.time * 14)) * 0.4;
          g.beginPath();
          for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.moveTo(cx + dx * L, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + dy * L); }
          g.lineCap = 'round'; g.lineJoin = 'round';
          g.lineWidth = 17; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = q.p.color; g.stroke();
          g.restore();
        }
      }
    }
    // tanıtım ekranında örnek kalabalık
    crowd(g) {
      for (let i = 0; i < 12; i++) Q.item(g, i === 7 ? { k: 'sp', id: 'fox', hat: 'cap', col: '#ff7a3d' } : { k: 'sp', id: 'panda', hat: 'none', col: '#3d7bff' }, 360 + (i % 6) * 240, 330 + Math.floor(i / 6) * 290 + Math.sin(this.time * 2 + i) * 5, 220);
    }
  }
  FG.Games.add({
    id: 'odd', name: 'Farklı Olan Kim', color: '#e0953a', color2: '#3d7bff', icon: '', tag: 'Dikkat', cat: 'quick',
    desc: 'Kalabalığın içinde biri diğerlerine benzemiyor. Şapkası, rengi, bakışı ya da yüzü farklı. Herkesten önce bul.',
    rules: ['İşaretini yönlerle taşı, farklı olanın üstüne gelince A\'ya bas.', 'İlk bulan 3 puan alır, tur biter.', 'Yanlış kişiye basarsan 1 puan gider ve kısa süre beklersin.', 'Kalabalık büyür, farklar küçülür.'],
    lengths: { short: '7 Tur', normal: '12 Tur', long: '20 Tur' },
    controls: [['move', 'İşareti taşı'], ['a', 'Bu farklı']], modes: MODES, minPlayers: 1, music: 'quiz',
    create: (ctx) => new Odd(ctx),
  });

  // =========================================================
  // BARDAK ALTI
  // =========================================================
  class Cups extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 6, normal: 10, long: 16 } });
      this.answer = 'press';
      this.moves = 'Kilitle';
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.limit = 0;
      this.k = lv < 0.3 ? 3 : lv < 0.7 ? 4 : 5;
      this.cups = Array.from({ length: this.k }, (_, i) => ({ id: i, at: i, x: 0, z: 0, up: 0 }));
      this.ball = U.randi(0, this.k - 1);
      this.stage = 'show';
      this.st = 0;
      this.left = Math.round(U.lerp(5, 15, lv));
      this.dur = U.lerp(0.46, 0.2, lv);
      this.sw = null;
      this.lastPair = '';
      for (const q of this.qs) q.cur = Math.floor(this.k / 2);
      this.right = -1;
      return { title: 'Topu Takip Et', sub: this.k + ' bardak, ' + this.left + ' hamle', rule: 'Top Hangi Bardağın Altında?' };
    }
    play(dt) {
      this.st += dt;
      if (this.stage === 'show') {
        const c = this.cups[this.ball];
        c.up = this.st < 0.3 ? U.ease.outBack(this.st / 0.3) : this.st < 1.25 ? 1 : Math.max(0, 1 - (this.st - 1.25) / 0.22);
        if (this.st > 0.05 && !this.s1) { this.s1 = true; A.play('pop'); }
        if (this.st >= 1.5) { this.s1 = false; c.up = 0; A.play('place'); this.stage = 'mix'; this.st = 0; }
      } else if (this.stage === 'mix') {
        if (!this.sw) {
          if (this.left <= 0) {
            this.stage = 'ask'; this.st = 0; this.limitAt = this.pt; this.limit = 8; A.play('ding');
            return;
          }
          this.left--;
          let a, b, key;
          do { a = U.randi(0, this.k - 1); b = U.randi(0, this.k - 1); key = Math.min(a, b) + '-' + Math.max(a, b); } while (a === b || (key === this.lastPair && this.k > 2 && Math.random() < 0.8));
          this.lastPair = key;
          const ca = this.cups.find((c) => c.at === a), cb = this.cups.find((c) => c.at === b);
          // bazen kapışır gibi yapıp geri döner
          const fake = this.level > 0.35 && Math.random() < 0.16;
          this.sw = { a: ca, b: cb, t: 0, d: this.dur * (1 + Math.abs(a - b) * 0.16), fake, up: Math.random() < 0.5 ? 1 : -1 };
          A.play('slide', { p: 1.1 + Math.random() * 0.4 });
        }
        const s = this.sw;
        s.t += dt / s.d;
        const t = Math.min(1, s.t), e = U.ease.inOutSine(t), f = s.fake ? Math.sin(t * Math.PI) * 0.42 : e;
        s.a.x = (s.b.at - s.a.at) * f; s.b.x = (s.a.at - s.b.at) * f;
        s.a.z = Math.sin((s.fake ? t : e) * Math.PI) * s.up; s.b.z = -s.a.z;
        if (s.t >= 1) {
          if (!s.fake) { const o = s.a.at; s.a.at = s.b.at; s.b.at = o; }
          s.a.x = s.b.x = s.a.z = s.b.z = 0;
          this.sw = null;
        }
      } else {
        let all = true;
        for (const q of this.qs) {
          if (q.locked) continue;
          const c = q.p.in;
          if (c.nav === 'left' && q.cur > 0) { q.cur--; A.play('nav', { key: q.i }); }
          if (c.nav === 'right' && q.cur < this.k - 1) { q.cur++; A.play('nav', { key: q.i }); }
          if (c.pressed('a')) { q.locked = true; q.lockT = this.pt; q.pick = q.cur; A.play('lock', { key: q.i }); I.rumble(q.p.device, 0.3, 60); } else all = false;
        }
        if (all || this.pt - this.limitAt > this.limit) {
          this.right = this.cups[this.ball].at;
          A.play('drum');
          this.settle(this.scoreChoices(this.right, 'Boş Bardak'), '', { t: 2.9, silent: true });
          this.said = false;
        }
      }
    }
    after() {
      // önce yanlış bardaklar, sonra top görünür
      for (const c of this.cups) {
        const t0 = c.id === this.ball ? 0.55 : this.qs.some((q) => q.pick === c.at) ? 0.1 : 9;
        c.up = U.clamp((this.pt - t0) / 0.22, 0, 1);
      }
      if (!this.said && this.pt > 0.6) { this.said = true; A.play(this.qs.some((q) => q.won) ? 'correct' : 'wrong'); this.resText = 'Top Buradaydı'; }
    }
    slot(i) { return W / 2 + (i - (this.k - 1) / 2) * (this.k === 3 ? 400 : this.k === 4 ? 340 : 296); }
    paint(g) {
      Q.blit(g, Q.sprite('cupbg', W, FLOOR, (c) => {
        c.fillStyle = Q.grad(c, 0, 500, '#1f6f6b', '#2f938a'); c.fillRect(0, 0, W, FLOOR);
        for (let y = 0; y < 5; y++) for (let x = 0; x < 17; x++) { c.save(); c.translate(x * 124 + (y % 2) * 62, 40 + y * 100); c.rotate(Math.PI / 4); Q.box(c, -17, -17, 34, 34, 5, 'rgba(255,255,255,0.05)'); c.restore(); }
        // masa örtüsü
        Q.poly(c, [150, 470, W - 150, 470, W + 90, FLOOR + 10, -90, FLOOR + 10], '#8a3b2e', 8);
        c.save(); c.beginPath(); c.moveTo(150, 470); c.lineTo(W - 150, 470); c.lineTo(W + 90, FLOOR); c.lineTo(-90, FLOOR); c.closePath(); c.clip();
        c.fillStyle = '#a84a38'; c.fillRect(0, 470, W, 400);
        for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,220,170,0.09)'; c.beginPath(); const x0 = 150 + i * 190, x1 = -90 + i * 245; c.moveTo(x0, 470); c.lineTo(x0 + 95, 470); c.lineTo(x1 + 122, FLOOR); c.lineTo(x1, FLOOR); c.fill(); }
        c.strokeStyle = '#ffc83d'; c.lineWidth = 7; c.beginPath(); c.moveTo(134, 500); c.lineTo(W - 134, 500); c.stroke();
        c.restore();
      }), 0, 0);
      const n = this.k, order = this.cups.slice().sort((a, b) => a.z - b.z);
      const sc = n === 5 ? 0.88 : 1;
      for (const c of order) {
        const x = this.slot(c.at) + (this.slot(1) - this.slot(0)) * c.x;
        const dep = 1 + c.z * 0.16, y = 720 + c.z * 78, s = sc * dep;
        Q.ell(g, x, y + 4, 122 * s, 30 * s, 0, 'rgba(40,10,8,0.35)');
        if (c.id === this.ball && c.up > 0.02) { Q.ell(g, x, y - 42 * s, 46 * s, 46 * s, 0, '#ffc83d', 7); Q.ell(g, x - 15 * s, y - 58 * s, 12 * s, 9 * s, -0.5, 'rgba(255,255,255,0.75)'); }
        this.cup(g, x, y - c.up * 210, s, c.up);
      }
      if (this.stage === 'ask') {
        const pile = {};
        for (const q of this.qs) {
          const k = pile[q.cur] = (pile[q.cur] || 0) + 1;
          const lift = this.phase === 'play' ? 0 : this.cups.find((c) => c.at === q.cur).up * 210 * sc;
          Q.flag(g, q.p, this.slot(q.cur), 432 - (k - 1) * 60 - lift * 0.6 + (q.locked ? 0 : Math.sin(this.time * 6 + q.i) * 7), { alpha: q.locked || this.phase !== 'play' ? 1 : 0.85, size: 30 });
        }
      }
    }
    cup(g, x, y, s, up) {
      g.save(); g.translate(x, y); g.scale(s, s); g.rotate(up * 0.08);
      g.beginPath(); g.moveTo(-74, -226); g.lineTo(74, -226); g.lineTo(108, 0); g.quadraticCurveTo(0, 36, -108, 0); g.closePath();
      const gr = g.createLinearGradient(-108, 0, 108, 0); gr.addColorStop(0, '#d9e3f2'); gr.addColorStop(0.35, '#ffffff'); gr.addColorStop(1, '#aebbd2');
      g.fillStyle = gr; g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
      g.save(); g.clip(); g.fillStyle = '#3d7bff'; g.beginPath(); g.moveTo(-130, -132); g.quadraticCurveTo(0, -112, 130, -132); g.lineTo(130, -76); g.quadraticCurveTo(0, -52, -130, -76); g.fill(); g.fillStyle = 'rgba(0,0,30,0.14)'; g.fillRect(52, -240, 80, 290); g.restore();
      g.beginPath(); g.moveTo(-74, -226); g.lineTo(74, -226); g.lineTo(108, 0); g.quadraticCurveTo(0, 36, -108, 0); g.closePath(); g.stroke();
      Q.ell(g, 0, -226, 74, 15, 0, '#eef3fb', 8);
      g.restore();
    }
  }
  FG.Games.add({
    id: 'cups', name: 'Bardak Altı', color: '#1f7f79', color2: '#ffc83d', icon: '', tag: 'Takip', cat: 'quick',
    desc: 'Top bir bardağın altına girer, bardaklar karışır. Gözünü ayırma ve doğru bardağı ilk sen göster.',
    rules: ['Topun hangi bardağa girdiğine bak, sonra o bardağı gözünle izle.', 'Karışma bitince bayrağını sağa sola taşı, A ile kilitle.', 'Doğru bardağı ilk kilitleyen 3, sonraki 2 puan alır.', 'Bardak sayısı ve hız artar. Bazen yer değişecek gibi yapıp dönerler.'],
    lengths: { short: '6 Tur', normal: '10 Tur', long: '16 Tur' },
    controls: [['move', 'Bardak seç'], ['a', 'Kilitle']], modes: MODES, minPlayers: 1, music: 'tension',
    create: (ctx) => new Cups(ctx),
  });

  // =========================================================
  // KİM KAYBOLDU
  // =========================================================
  const allItems = () => SPS.map((id, i) => ({ k: 'sp', id, hat: HT[i % HT.length] })).concat(['sheep', 'cow', 'hen', 'duck', 'horse', 'goat', 'rabbit'].map(farm), ['key', 'crown', 'anchor', 'bell', 'bomb', 'trophy', 'potion', 'chest', 'flower', 'apple', 'carrot', 'mushroom', 'book', 'compass', 'ball', 'fish'].map(art));
  const ROW4 = [[960 - 135, 752], [960 + 405, 752], [960 + 135, 752], [960 - 405, 752]];
  class Gone extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 6, normal: 10, long: 16 } });
      this.answer = 'dir';
      this.cur = 1;
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.limit = 0;
      this.asking = false;
      this.stage = 'look';
      this.st = 0;
      this.cur = 1;
      const n = Math.round(U.lerp(5, 14, lv));
      const pool = U.shuffle(allItems());
      this.items = pool.slice(0, n);
      this.lookT = U.lerp(4.2, 5.2, lv);
      this.miss = U.pick(this.items);
      // yanlış şıklar da sahneden seçilir: biri hâlâ orada duruyor, bakıp elemek serbest
      const wrong = U.shuffle(this.items.filter((x) => x !== this.miss)).slice(0, 3);
      this.opts = U.shuffle([this.miss].concat(wrong));
      this.right = this.opts.indexOf(this.miss);
      this.shuffleAfter = lv > 0.45;
      this.order = this.items.slice();
      return { title: 'Sahneyi Ezberle', sub: n + ' kişi var, biri gidecek', rule: 'Sahnedekileri Ezberle' };
    }
    play(dt) {
      this.st += dt;
      if (this.stage === 'look') {
        this.cur = Math.max(0, 1 - this.st / 0.5);
        if (this.st < dt * 1.5) A.play('slide');
        if (this.st > this.lookT) { this.stage = 'shut'; this.st = 0; A.play('slide', { p: 0.8 }); }
      } else if (this.stage === 'shut') {
        this.cur = Math.min(1, this.st / 0.4);
        if (this.st > 0.5 && !this.took) {
          this.took = true;
          this.order = this.items.filter((x) => x !== this.miss);
          if (this.shuffleAfter) U.shuffle(this.order); else this.order.splice(this.items.indexOf(this.miss), 0, null);
          A.play('poof');
        }
        if (this.st > 1.15) { this.took = false; this.stage = 'ask'; this.st = 0; this.asking = true; this.rule = 'Kim Kayboldu?'; this.limitAt = this.pt; this.limit = 10; A.play('ding'); }
      } else {
        this.cur = Math.max(0, 1 - this.st / 0.4);
        if (this.choices(4) || this.st > this.limit) { this.asking = false; this.settle(this.scoreChoices(this.right), Q.itemName(this.miss) + ' Kayboldu', { t: 2.8 }); }
      }
    }
    paint(g) {
      const ask = this.stage === 'ask';
      Q.blit(g, Q.sprite('gonebg', W, FLOOR, (c) => {
        c.fillStyle = Q.grad(c, 0, FLOOR, '#2c3a63', '#46598c'); c.fillRect(0, 0, W, FLOOR);
        const r = U.rng(11);
        for (let i = 0; i < 60; i++) Q.ell(c, r() * W, 90 + r() * 420, 2 + r() * 3, 2 + r() * 3, 0, 'rgba(255,255,255,0.55)');
        c.fillStyle = '#b9804e'; c.fillRect(0, 600, W, FLOOR - 600); c.fillStyle = INK; c.fillRect(0, 596, W, 7);
        for (let i = -14; i <= 14; i++) { c.strokeStyle = 'rgba(27,30,46,0.22)'; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2 + i * 90, 602); c.lineTo(W / 2 + i * 170, FLOOR); c.stroke(); }
      }), 0, 0);
      // raflar: soru sorulunca sahne yukarı toplanır, şıklar alta gelir
      const list = this.order, n = this.items.length, rows = n > 10 ? 3 : n > 5 ? 2 : 1, per = Math.ceil(n / rows);
      const a = this.askK = U.damp(this.askK == null ? 0 : this.askK, ask ? 1 : 0, 9, 1 / 60);
      const top = 120, bot = U.lerp(830, 620, a), rh = (bot - top) / rows;
      const s = Math.min(rh * 0.82, 1500 / per * 0.86, 300);
      list.forEach((it, i) => {
        const row = Math.floor(i / per), inRow = Math.min(per, list.length - row * per);
        const x = W / 2 + ((i % per) - (inRow - 1) / 2) * Math.min(1500 / per, s * 1.35), y = top + rh * (row + 0.5);
        Q.box(g, x - s * 0.44, y + s * 0.46, s * 0.88, Math.max(10, s * 0.07), 6, '#8a5a3a', 5);
        if (it) Q.item(g, it, x, y, s);
        else if (this.phase === 'result' || this.done) FX.text(g, '?', x, y + s * 0.06, s * 0.6, 'rgba(255,200,61,0.9)', { shadow: false });
      });
      this.curtain(g, this.cur);
      if (ask) Q.drawChoices(g, this, 4, this.right, (c, i) => Q.item(c, this.opts[i], 8, 4, 158), { pos: ROW4, w: 246, h: 186 });
    }
    curtain(g, k) {
      const col = Q.sprite('curtain', 980, FLOOR, (c) => {
        c.fillStyle = '#b3303c'; c.fillRect(0, 0, 980, FLOOR);
        for (let x = 0; x < 980; x += 70) { c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(x, 0, 24, FLOOR); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x + 34, 0, 16, FLOOR); }
        c.fillStyle = SUN; c.fillRect(0, FLOOR - 40, 980, 26); c.fillStyle = INK; c.fillRect(972, 0, 8, FLOOR);
      });
      const open = 1 - U.ease.inOutSine(U.clamp(k, 0, 1)), sh = open * 850;
      // açıkken de kenarda toplanmış durur
      g.drawImage(col.c, -sh, 0, 980, FLOOR);
      g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(col.c, -sh, 0, 980, FLOOR); g.restore();
    }
  }
  FG.Games.add({
    id: 'gone', name: 'Kim Kayboldu', color: '#3f5492', color2: '#ff5b4a', icon: '', tag: 'Hafıza', cat: 'quick',
    desc: 'Perde açılır, sahnedekileri ezberle. Perde kapanıp yeniden açıldığında biri yoktur. Kim olduğunu ilk sen bil.',
    rules: ['Perde açıkken herkese iyi bak, birkaç saniyen var.', 'Perde yeniden açılınca biri eksiktir. Doğru resmin yönüne bas.', 'Seçimin gizlidir, ilk doğru basan 3, sonraki 2 puan alır.', 'Sahne kalabalıklaşır, ileride yerler de karışır.'],
    lengths: { short: '6 Tur', normal: '10 Tur', long: '16 Tur' },
    controls: [['move', 'Şıkkın yönüne bas']], modes: MODES, minPlayers: 1, music: 'quiz',
    create: (ctx) => new Gone(ctx),
  });

  // =========================================================
  // GÖLGE AVI
  // =========================================================
  const GROUPS = [
    ['horse', 'donkey', 'goat', 'cow'].map(farm), ['hen', 'duck', 'rabbit', 'sheep'].map(farm), ['key', 'sword', 'pickaxe', 'torch', 'carrot'].map(art),
    ['apple', 'tomato', 'cherry', 'bomb', 'ball', 'potion'].map(art), ['crown', 'trophy', 'bell', 'flower', 'star', 'sun'].map(art), ['fish', 'boot', 'chest', 'book', 'letter', 'cheese'].map(art),
    ['cat', 'fox', 'bear', 'mouse', 'dog'].map(spc), ['bunny', 'frog', 'penguin', 'chick', 'dragon', 'panda'].map(spc),
    HT.slice(0, 6).map((h) => ({ k: 'sp', id: 'bear', hat: h })), HT.slice(4).map((h) => ({ k: 'sp', id: 'frog', hat: h })),
  ];
  Q.G = Q.G || {};
  Q.G.Cups = Cups;
  class Shadow extends Q.Game {
    constructor(ctx) {
      super(ctx, { rounds: { short: 8, normal: 14, long: 22 } });
      this.answer = 'dir';
      this.begin();
    }
    setup(r) {
      const lv = this.level;
      this.limit = 9;
      this.limitAt = 0;
      this.asking = true;
      const grp = U.pick(GROUPS.filter((x) => x !== this.lastG));
      this.lastG = grp;
      this.opts = U.shuffle(grp.slice()).slice(0, 4);
      this.right = U.randi(0, 3);
      const fx = r === 1 ? 'plain' : U.pick(lv < 0.3 ? ['plain', 'spin'] : lv < 0.65 ? ['spin', 'flash', 'tiny', 'window'] : ['spin', 'flash', 'window', 'spinflash']);
      this.fx = fx;
      this.rot0 = fx === 'plain' ? 0 : U.pick([-1, 1]) * U.rand(0.6, 2.6);
      this.rs = (Math.random() < 0.5 ? -1 : 1) * U.lerp(1, 2.2, lv);
      this.flash = U.lerp(0.75, 0.28, lv);
      return { title: 'Bu Kimin Gölgesi?', sub: { plain: 'Gölgeye bak, doğru resmi seç', spin: 'Gölge dönüyor', flash: 'Gölge bir an görünür', tiny: 'Gölge ufaktan büyüyor', window: 'Yalnızca bir parçası görünür', spinflash: 'Dönerken bir an görünür' }[fx], rule: 'Bu Kimin Gölgesi?' };
    }
    go() { A.play('pop'); }
    play() {
      if (this.choices(4) || this.pt > this.limit) { this.asking = false; this.settle(this.scoreChoices(this.right), Q.itemName(this.opts[this.right]) + (this.opts[this.right].hat ? ' · ' + C.hatName(this.opts[this.right].hat) : ''), { t: 2.4 }); }
    }
    sil(it) {
      return Q.sprite('sil|' + it.k + it.id + (it.hat || ''), 420, 420, (c) => {
        Q.item(c, it, 210, 210, 300);
        c.globalCompositeOperation = 'source-in'; c.fillStyle = '#141726'; c.fillRect(0, 0, 420, 420);
      });
    }
    paint(g) {
      Q.blit(g, Q.sprite('shadowbg', W, FLOOR, (c) => {
        c.fillStyle = Q.grad(c, 0, FLOOR, '#4a3a63', '#2b2342'); c.fillRect(0, 0, W, FLOOR);
        for (let x = 0; x < W; x += 80) { c.fillStyle = 'rgba(255,255,255,0.03)'; c.fillRect(x, 0, 40, FLOOR); }
        // projeksiyon perdesi
        const gr = c.createRadialGradient(W / 2, 486, 40, W / 2, 486, 640); gr.addColorStop(0, 'rgba(255,236,190,0.45)'); gr.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, FLOOR);
        Q.box(c, W / 2 - 322, 312, 644, 348, 26, INK); Q.box(c, W / 2 - 312, 320, 624, 332, 22, '#fff3d6', 7);
      }), 0, 0);
      if (this.phase === 'card' && !this.pt) { // tanıtım
        g.save(); g.translate(W / 2, 486); g.rotate(Math.sin(this.time) * 0.3); g.drawImage(this.sil(farm('hen')).c, -190, -190, 380, 380); g.restore();
        return;
      }
      const live = this.phase !== 'card', res = this.phase === 'result' || this.done, t = this.pt, f = this.fx;
      if (live) {
        g.save();
        Q.box(g, W / 2 - 308, 324, 616, 324, 18); g.clip();
        g.translate(W / 2, 486);
        const it = this.opts[this.right];
        let k = 0.94, a = 1, rot = 0;
        if (!res) {
          rot = f === 'spin' || f === 'spinflash' ? this.rot0 + this.rs * t : f === 'plain' ? 0 : this.rot0 * 0.35;
          if (f === 'tiny') k = U.clamp(0.09 + t * 0.12, 0.09, 0.94);
          // yanıp sönen gölge her 1,8 saniyede bir görünür
          if (f === 'flash' || f === 'spinflash') { const c = t % 1.8; a = c < this.flash ? 1 : Math.max(0, 1 - (c - this.flash) / 0.09); }
          if (f === 'window') { g.beginPath(); const wx = Math.sin(t * 1.5) * 105, wy = Math.cos(t * 1.13) * 85; g.arc(wx, wy, 74, 0, TAU); g.clip(); }
          g.globalAlpha = a; g.rotate(rot); g.scale(k, k);
          g.drawImage(this.sil(it).c, -210, -210 - (it.k === 'sp' ? 14 : 0), 420, 420);
        } else { const q = Q.pop(t, 0.3); g.scale(0.9 + q * 0.06, 0.9 + q * 0.06); Q.item(g, it, 0, it.k === 'sp' ? -14 : 0, 300); }
        g.restore();
      }
      const inn = live ? 1 : 0;
      if (inn) Q.drawChoices(g, this, 4, this.right, (c, i) => Q.item(c, this.opts[i], 10, 4, 156), { y: 486, dx: 520, dy: 274, w: 300, h: 180 });
    }
  }
  Q.G.Shadow = Shadow;
  FG.Games.add({
    id: 'shadow', name: 'Gölge Avı', color: '#6a4f95', color2: '#ffe1a0', icon: '', tag: 'Tahmin', cat: 'quick',
    desc: 'Perdeye bir gölge düşer: döner, küçülür, bir an görünüp kaybolur. Kimin gölgesi olduğunu ilk sen bul.',
    rules: ['Ortadaki gölgeye bak, dört resimden hangisine ait olduğunu bul.', 'Resmin yönüne bas. Seçimin gizlidir ve değiştirilemez.', 'İlk doğru basan 3, sonraki 2 puan alır.', 'Gölgeler gittikçe daha zor görünür.'],
    lengths: { short: '8 Tur', normal: '14 Tur', long: '22 Tur' },
    controls: [['move', 'Resmin yönüne bas']], modes: MODES, minPlayers: 1, music: 'night',
    create: (ctx) => new Shadow(ctx),
  });
})();
