/* Beyin Fırtınası: hızlı düşünme ve bilgi yarışması */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const INK = '#1b1e2e';
  const W = 1920, H = 1080, ASK = 10, REVEAL = 3.2;
  const QLEN = { short: 8, normal: 12, long: 20 };
  const DIRS = ['up', 'right', 'down', 'left'];
  const PAD_BTN = ['y', 'b', 'a', 'x'];
  // şık rozetindeki ok: yukarı, sağ, aşağı, sol
  function arrow(g, x, y, s, i) {
    g.save(); g.translate(x, y); g.rotate(i * Math.PI / 2);
    g.beginPath(); g.moveTo(0, -s * 0.5); g.lineTo(s * 0.48, s * 0.32); g.lineTo(-s * 0.48, s * 0.32); g.closePath();
    g.fillStyle = '#fff'; g.fill();
    g.restore();
  }
  const OPT_POS = [[960, 560], [1330, 700], [960, 840], [590, 700]];
  const OW = 560, OH = 112;

  const TRIVIA = [
    ['Türkiye\'nin başkenti neresidir?', 'Ankara', 'İstanbul', 'İzmir', 'Bursa'],
    ['Bir yılda kaç hafta vardır?', '52', '48', '50', '56'],
    ['Dünyanın en büyük okyanusu hangisidir?', 'Büyük Okyanus', 'Atlas Okyanusu', 'Hint Okyanusu', 'Arktik Okyanusu'],
    ['Güneş Sistemi\'nin en büyük gezegeni hangisidir?', 'Jüpiter', 'Satürn', 'Neptün', 'Dünya'],
    ['"Kızıl Gezegen" diye bilinen gezegen hangisidir?', 'Mars', 'Venüs', 'Merkür', 'Jüpiter'],
    ['Bir futbol takımı sahada kaç oyuncuyla oynar?', '11', '9', '10', '12'],
    ['Mona Lisa tablosunu kim yaptı?', 'Leonardo da Vinci', 'Picasso', 'Van Gogh', 'Michelangelo'],
    ['Suyun kimyasal formülü nedir?', 'H₂O', 'CO₂', 'O₂', 'NaCl'],
    ['Hangisi bir memelidir?', 'Yunus', 'Köpek balığı', 'Ahtapot', 'Penguen'],
    ['Tamamı Türkiye sınırları içinde kalan en uzun nehir hangisidir?', 'Kızılırmak', 'Fırat', 'Sakarya', 'Yeşilırmak'],
    ['Türkiye\'nin en yüksek dağı hangisidir?', 'Ağrı Dağı', 'Erciyes', 'Uludağ', 'Kaçkar'],
    ['Türkiye\'nin en büyük gölü hangisidir?', 'Van Gölü', 'Tuz Gölü', 'Beyşehir Gölü', 'Eğirdir Gölü'],
    ['İstanbul hangi yıl fethedildi?', '1453', '1071', '1299', '1517'],
    ['Cumhuriyet hangi yıl ilan edildi?', '1923', '1919', '1920', '1938'],
    ['Bir saatte kaç saniye vardır?', '3600', '360', '6000', '1200'],
    ['Gökkuşağında kaç renk vardır?', '7', '5', '6', '8'],
    ['Hangisi bir asal sayıdır?', '17', '21', '27', '33'],
    ['Satranç tahtasında kaç kare vardır?', '64', '49', '81', '100'],
    ['Karada yaşayan en hızlı hayvan hangisidir?', 'Çita', 'Aslan', 'At', 'Ceylan'],
    ['Japonya\'nın başkenti neresidir?', 'Tokyo', 'Kyoto', 'Osaka', 'Seul'],
    ['Avustralya\'nın başkenti neresidir?', 'Kanberra', 'Sidney', 'Melbourne', 'Perth'],
    ['Halkalarıyla en çok bilinen gezegen hangisidir?', 'Satürn', 'Mars', 'Venüs', 'Merkür'],
    ['Örümceklerin kaç bacağı vardır?', '8', '6', '10', '12'],
    ['"Romeo ve Juliet" kimin eseridir?', 'Shakespeare', 'Dickens', 'Tolstoy', 'Cervantes'],
    ['Bayrağında akçaağaç yaprağı olan ülke hangisidir?', 'Kanada', 'İsviçre', 'Avusturya', 'Norveç'],
    ['Pizza hangi ülkenin mutfağından çıkmıştır?', 'İtalya', 'Fransa', 'İspanya', 'Yunanistan'],
    ['Dünyanın en yüksek dağı hangisidir?', 'Everest', 'K2', 'Kilimanjaro', 'Mont Blanc'],
    ['Bir üçgenin iç açıları toplamı kaç derecedir?', '180', '90', '270', '360'],
    ['Vücutta kanı pompalayan organ hangisidir?', 'Kalp', 'Akciğer', 'Karaciğer', 'Böbrek'],
    ['Hangisi en hızlı yayılır?', 'Işık', 'Ses', 'Rüzgar', 'Deniz dalgası'],
    ['Altının kimyasal sembolü nedir?', 'Au', 'Ag', 'Al', 'Fe'],
    ['Bal yapan böcek hangisidir?', 'Arı', 'Karınca', 'Kelebek', 'Uğur böceği'],
    ['Hangi şehir iki kıtaya yayılır?', 'İstanbul', 'Ankara', 'İzmir', 'Antalya'],
    ['Kapadokya hangi bölgededir?', 'İç Anadolu', 'Ege', 'Karadeniz', 'Akdeniz'],
    ['"Çöl gemisi" olarak bilinen hayvan hangisidir?', 'Deve', 'At', 'Fil', 'Eşek'],
    ['Bir düzine kaç tanedir?', '12', '10', '20', '6'],
    ['Hangisi telli bir çalgıdır?', 'Bağlama', 'Ney', 'Davul', 'Zurna'],
    ['Hangisi Mimar Sinan\'ın eseridir?', 'Süleymaniye Camii', 'Ayasofya', 'Dolmabahçe Sarayı', 'Galata Kulesi'],
    ['Hangisi bir Karadeniz ilidir?', 'Trabzon', 'Konya', 'Denizli', 'Mardin'],
    ['1 kilogram kaç gramdır?', '1000', '100', '10', '10000'],
    ['Ay\'a ilk ayak basan insan kimdir?', 'Neil Armstrong', 'Yuri Gagarin', 'Buzz Aldrin', 'Elon Musk'],
    ['Para birimi Yen olan ülke hangisidir?', 'Japonya', 'Çin', 'Güney Kore', 'Tayland'],
    ['Maraton koşusu yaklaşık kaç kilometredir?', '42', '21', '30', '50'],
    ['Eyfel Kulesi hangi şehirdedir?', 'Paris', 'Londra', 'Roma', 'Berlin'],
    ['Deniz seviyesinde su kaç °C\'de kaynar?', '100', '90', '80', '120'],
    ['Sarı ile mavi boya karışınca hangi renk olur?', 'Yeşil', 'Mor', 'Turuncu', 'Kahverengi'],
    ['Hangisi bir sebzedir?', 'Ispanak', 'Elma', 'Muz', 'Kiraz'],
    ['Türk bayrağındaki yıldızın kaç köşesi vardır?', '5', '6', '7', '8'],
  ];
  const COLORS = [['Kırmızı', '#ff3b3b'], ['Mavi', '#3b82ff'], ['Yeşil', '#2ecc40'], ['Sarı', '#ffd400'], ['Mor', '#b45cff'], ['Turuncu', '#ff8c1a']];
  // sayma, farklı olan ve hafıza soruları için çizilmiş nesneler
  const SPC = { cat: '#f08a4b', bear: '#a0673d', bunny: '#f4ecdc', fox: '#ff8a3d', frog: '#4caf50', panda: '#ffffff', penguin: '#3a86ff', mouse: '#b0b4c8', dog: '#c98a4b', chick: '#ffc83d' };
  const art = (id, n) => ({ k: 'art', id, n });
  const ani = (id, n) => ({ k: 'sp', id, n });
  const CATS = [
    [art('apple', 'elma'), art('banana', 'muz'), art('carrot', 'havuç'), art('cherry', 'kiraz'), art('tomato', 'domates'), art('lettuce', 'marul'), art('mushroom', 'mantar')],
    [ani('cat', 'kedi'), ani('bear', 'ayı'), ani('bunny', 'tavşan'), ani('fox', 'tilki'), ani('frog', 'kurbağa'), ani('panda', 'panda'), ani('penguin', 'penguen'), ani('mouse', 'fare'), ani('dog', 'köpek'), ani('chick', 'civciv')],
    [art('coin', 'altın'), art('gem', 'mücevher'), art('crystal', 'kristal'), art('key', 'anahtar'), art('crown', 'taç'), art('trophy', 'kupa'), art('pearl', 'inci'), art('chest', 'sandık')],
    [art('pickaxe', 'kazma'), art('sword', 'kılıç'), art('compass', 'pusula'), art('lamp', 'lamba'), art('torch', 'meşale'), art('anchor', 'çapa'), art('bell', 'zil'), art('pan', 'tava')],
    [art('sun', 'güneş'), art('moon', 'ay'), art('star', 'yıldız'), art('flower', 'çiçek'), art('leaf', 'yaprak'), art('flame', 'alev'), art('drop', 'damla'), art('bolt', 'şimşek')],
  ];
  function drawItem(g, it, x, y, s, rot) {
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);
    if (it.k === 'sp') C.drawPortrait(g, { sp: it.id, color: SPC[it.id] || '#ffc83d', hat: 'none' }, 0, 0, s * 0.5, { bg: false });
    else FG.Art.draw(g, it.id, 0, 0, s);
    g.restore();
  }

  function numOpts(ans, spread, rnd) {
    const set = new Set([ans]);
    let guard = 0;
    while (set.size < 4 && guard++ < 200) {
      let d = Math.round((rnd() * 2 - 1) * spread);
      if (d === 0) d = rnd() < 0.5 ? -1 : 1;
      const v = ans + d;
      if (v >= 0) set.add(v);
    }
    let k = 1;
    while (set.size < 4) set.add(ans + spread + k++);
    return [...set].map(String);
  }

  class Brain {
    constructor(ctx) {
      this.ctx = ctx;
      this.score = {};
      this.right = {};
      ctx.players.forEach((p) => { this.score[p.slot] = 0; this.right[p.slot] = 0; });
      this.gt = 0;
      this.qi = -1;
      this.trivia = U.shuffle(TRIVIA.slice());
      this.triviaI = 0;
      this.QN = QLEN[ctx.len] || 12;
      const base = ['math', 'stroop', 'count', 'bigger', 'seq', 'odd', 'memory', 'trivia', 'trivia', 'trivia', 'stroop', 'math', 'count', 'trivia'];
      const types = [];
      while (types.length < this.QN) types.push(...U.shuffle(base.slice()));
      this.types = types.slice(0, this.QN);
      // aynı tip art arda gelmesin
      for (let i = 1; i < this.types.length; i++) {
        if (this.types[i] === this.types[i - 1]) {
          for (let j = i + 1; j < this.types.length; j++) {
            if (this.types[j] !== this.types[i] && this.types[j] !== this.types[i - 1]) {
              const t = this.types[i]; this.types[i] = this.types[j]; this.types[j] = t;
              break;
            }
          }
        }
      }
      this.bgDots = [];
      for (let i = 0; i < 40; i++) this.bgDots.push({ x: U.rand(0, W), y: U.rand(0, H), r: U.rand(20, 90), k: U.rand(0, 6.28), s: U.pick(['?', '!', '+', '÷', '×', '∑', '?']) });
      this.done = false;
      this.next();
    }

    make(type) {
      const rnd = Math.random;
      const q = { type, prompt: '', opts: [], ans: 0, big: null, emojis: null, show: 0 };
      let opts, correct;
      if (type === 'math') {
        const k = U.randi(0, 3);
        let a, b, r, s;
        if (k === 0) { a = U.randi(12, 89); b = U.randi(11, 79); r = a + b; s = a + ' + ' + b; }
        else if (k === 1) { a = U.randi(40, 120); b = U.randi(11, a - 5); r = a - b; s = a + ' − ' + b; }
        else if (k === 2) { a = U.randi(3, 12); b = U.randi(4, 13); r = a * b; s = a + ' × ' + b; }
        else { b = U.randi(3, 12); r = U.randi(3, 12); a = b * r; s = a + ' ÷ ' + b; }
        q.prompt = 'İşlemin sonucu kaç?';
        q.big = s + ' = ?';
        correct = String(r);
        opts = numOpts(r, k === 2 ? 12 : 9, rnd);
      } else if (type === 'stroop') {
        const sh = U.shuffle(COLORS.slice());
        const word = sh[0], ink = sh[1];
        q.prompt = 'Yazı hangi renkte? Kelimeye değil renge bak.';
        q.big = word[0].toLocaleUpperCase('tr-TR');
        q.bigColor = ink[1];
        correct = ink[0];
        opts = [ink[0], word[0], sh[2][0], sh[3][0]];
      } else if (type === 'count') {
        const cat = U.pick(CATS);
        const pool = U.shuffle(cat.slice());
        const target = pool[0];
        const n = U.randi(5, 11);
        const items = [];
        for (let i = 0; i < n; i++) items.push(target);
        const extra = U.randi(5, 9);
        for (let i = 0; i < extra; i++) items.push(pool[1 + (i % 2)]);
        U.shuffle(items);
        // titreşimli ızgara: 13 sütun x 3 satır, çakışma yok
        const cells = [];
        for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) cells.push([(c - 5.5) * 80, (r - 1) * 62]);
        U.shuffle(cells);
        // alan bir kez çizilir, her karede tek görüntü olarak basılır
        const fc = document.createElement('canvas');
        fc.width = 1000; fc.height = 200;
        const fg = fc.getContext('2d');
        items.forEach((e, i) => drawItem(fg, e, 500 + cells[i][0] + U.rand(-8, 8), 100 + cells[i][1] + U.rand(-4, 4), 62, U.rand(-0.25, 0.25)));
        q.field = fc;
        q.target = target;
        q.prompt = 'Kaç tane ' + target.n + ' var?';
        correct = String(n);
        opts = numOpts(n, 3, rnd);
      } else if (type === 'bigger') {
        const exprs = [];
        const vals = new Set();
        let guard = 0;
        while (exprs.length < 4 && guard++ < 300) {
          const k = U.randi(0, 3);
          let s, v;
          if (k === 0) { const a = U.randi(3, 12), b = U.randi(3, 12); s = a + ' × ' + b; v = a * b; }
          else if (k === 1) { const a = U.randi(20, 90), b = U.randi(10, 60); s = a + ' + ' + b; v = a + b; }
          else if (k === 2) { const b = U.randi(2, 9), r = U.randi(6, 20); s = (b * r) + ' ÷ ' + b; v = r; }
          else { const a = U.randi(4, 11); s = a + '²'; v = a * a; }
          if (vals.has(v)) continue;
          vals.add(v);
          exprs.push([s, v]);
        }
        const mx = exprs.reduce((m, e) => (e[1] > m[1] ? e : m));
        q.prompt = 'Hangisinin sonucu en büyük?';
        correct = mx[0];
        opts = exprs.map((e) => e[0]);
      } else if (type === 'seq') {
        const k = U.randi(0, 3);
        let arr, nx;
        if (k === 0) { const a = U.randi(1, 9), d = U.randi(3, 9); arr = [0, 1, 2, 3].map((i) => a + d * i); nx = a + d * 4; }
        else if (k === 1) { const a = U.randi(1, 3), r = U.randi(2, 3); arr = [0, 1, 2, 3].map((i) => a * Math.pow(r, i)); nx = a * Math.pow(r, 4); }
        else if (k === 2) { const a = U.randi(1, 4); arr = [a, a + 1, a + 3, a + 6]; nx = a + 10; }
        else { const a = U.randi(1, 5), b = U.randi(1, 5); arr = [a, b, a + b, a + 2 * b]; nx = 2 * a + 3 * b; }
        q.prompt = 'Sıradaki sayı hangisi?';
        q.big = arr.join(',  ') + ',  ?';
        correct = String(nx);
        opts = numOpts(nx, Math.max(3, Math.round(nx * 0.25)), rnd);
      } else if (type === 'odd') {
        const cs = U.shuffle(CATS.slice());
        const main = U.shuffle(cs[0].slice()).slice(0, 3);
        const odd = U.pick(cs[1]);
        q.prompt = 'Hangisi diğerlerinden farklı?';
        q.itemOpts = true;
        correct = odd;
        opts = main.concat([odd]);
      } else if (type === 'memory') {
        const all = U.shuffle([].concat(...CATS));
        const shown = all.slice(0, 5);
        const notShown = all[5];
        q.prompt = 'Hangisi gösterilmedi?';
        q.memo = shown;
        q.show = 3.6;
        q.itemOpts = true;
        correct = notShown;
        opts = U.shuffle(shown.slice()).slice(0, 3).concat([notShown]);
      } else {
        const t = this.trivia[this.triviaI++ % this.trivia.length];
        q.prompt = t[0];
        correct = t[1];
        opts = t.slice(1, 5);
      }
      U.shuffle(opts);
      q.opts = opts;
      q.ans = opts.indexOf(correct);
      return q;
    }

    next() {
      this.qi++;
      if (this.qi >= this.QN) return this.finish();
      this.q = this.make(this.types[this.qi]);
      this.phase = this.q.show > 0 ? 'show' : 'ask';
      this.pt = this.q.show > 0 ? this.q.show : ASK;
      this.picks = {};
      this.firstRight = null;
      this.gain = {};
      this.lastTick = 99;
      if (this.phase === 'ask') A.play('ding', { p: 1.2 });
      else A.play('whoosh');
    }

    idle(dt) { this.gt += dt; }

    update(dt) {
      this.gt += dt;
      if (this.done) return;
      this.pt -= dt;
      if (this.phase === 'show') {
        if (this.pt <= 0) {
          this.phase = 'ask';
          this.pt = ASK;
          A.play('ding', { p: 1.2 });
        }
        return;
      }
      if (this.phase === 'ask') {
        for (const p of this.ctx.players) {
          if (this.picks[p.slot] != null) continue;
          const c = p.in;
          let pick = -1;
          for (let i = 0; i < 4; i++) {
            if (c.pressed(DIRS[i]) || (c.type === 'pad' && c.pressed(PAD_BTN[i]))) { pick = i; break; }
          }
          if (pick < 0) continue;
          const right = pick === this.q.ans;
          this.picks[p.slot] = { i: pick, t: ASK - this.pt, right };
          if (right && this.firstRight == null) this.firstRight = p.slot;
          A.play('lock', { p: 1 + Object.keys(this.picks).length * 0.08 });
          I.rumble(p.device, 0.2, 60);
          const [ox, oy] = OPT_POS[pick];
          FX.ring(ox, oy, { color: p.color, r0: 20, r1: 140, life: 0.35, w: 6 });
        }
        const n = Math.ceil(this.pt);
        if (n <= 3 && n >= 1 && n < this.lastTick) {
          this.lastTick = n;
          A.play('tick', { p: 1.4 });
        }
        const all = this.ctx.players.every((p) => this.picks[p.slot] != null);
        if (this.pt <= 0 || all) this.reveal();
      } else if (this.phase === 'reveal') {
        if (this.pt <= 0) this.next();
      }
    }

    reveal() {
      this.phase = 'reveal';
      this.pt = REVEAL;
      let anyRight = false;
      for (const p of this.ctx.players) {
        const pk = this.picks[p.slot];
        let g = 0;
        if (pk && pk.right) {
          anyRight = true;
          g = 100 + Math.round(Math.max(0, ASK - pk.t) * 10);
          if (this.firstRight === p.slot) g += 50;
          this.right[p.slot]++;
        }
        this.gain[p.slot] = g;
        this.score[p.slot] += g;
      }
      A.play(anyRight ? 'correct' : 'wrong');
      const [ox, oy] = OPT_POS[this.q.ans];
      FX.burst(ox, oy, { n: 30, color: ['#7CFC9A', '#fff', '#ffd166'], speed: [120, 380], size: 6, add: true });
      for (const p of this.ctx.players) {
        const pk = this.picks[p.slot];
        if (!pk) continue;
        I.rumble(p.device, pk.right ? 0.3 : 0.6, pk.right ? 90 : 200);
      }
    }

    finish() {
      if (this.done) return;
      this.done = true;
      const scores = {}, display = {};
      for (const p of this.ctx.players) {
        scores[p.slot] = this.score[p.slot];
        display[p.slot] = this.score[p.slot] + ' puan · ' + this.right[p.slot] + '/' + this.QN + ' doğru';
      }
      const res = { scores, display };
      if (this.ctx.mode === 'team') {
        res.teamScores = {};
        res.teamDisplay = {};
        for (const tm of this.ctx.teams) {
          const s = this.ctx.players.filter((p) => p.team === tm.id).reduce((a, p) => a + this.score[p.slot], 0);
          res.teamScores[tm.id] = s;
          res.teamDisplay[tm.id] = s + ' puan';
        }
      }
      this.ctx.end(res);
    }

    // ---------- çizim ----------
    drawBg(g) {
      const grd = g.createLinearGradient(0, 0, W, H);
      grd.addColorStop(0, '#1b1446');
      grd.addColorStop(1, '#3a1059');
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);
      g.save();
      for (const d of this.bgDots) {
        const y = (d.y - this.gt * 12 + H + 200) % (H + 200) - 100;
        g.globalAlpha = 0.06 + 0.04 * Math.sin(this.gt + d.k);
        FX.text(g, d.s, d.x, y, d.r, '#fff', { shadow: false });
      }
      g.restore();
    }

    drawQuestion(g) {
      const q = this.q;
      FX.rr(g, 360, 128, 1200, 330, 30); g.fillStyle = INK; g.fill();
      FX.rr(g, 360, 120, 1200, 330, 30); g.fillStyle = '#f4ecdc'; g.fill();
      g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      FX.text(g, 'Soru ' + (this.qi + 1) + ' / ' + this.QN, 400, 160, 26, '#c2571a', { align: 'left', shadow: false });
      const labels = { math: 'Hesap', stroop: 'Renk Tuzağı', count: 'Say Bakalım', bigger: 'Büyük Olan', seq: 'Sayı Dizisi', odd: 'Farklı Olan', memory: 'Hafıza', trivia: 'Genel Kültür' };
      FX.text(g, labels[q.type], 1520, 160, 26, 'rgba(27,30,46,0.6)', { align: 'right', shadow: false });
      const promptSize = FX.textWidth(g, q.prompt, 44) > 1100 ? 36 : 44;
      if (this.phase === 'show') {
        FX.text(g, 'İyi bak, aklında tut', 960, 215, 44, INK, { shadow: false });
        const n = q.memo.length;
        q.memo.forEach((e, i) => {
          const x = 960 + (i - (n - 1) / 2) * 190;
          const pop = U.ease.outBack(U.clamp((q.show - this.pt) * 3 - i * 0.25, 0, 1));
          if (pop > 0.02) drawItem(g, e, x, 340, 120 * pop);
        });
        const f = this.pt / q.show;
        FX.rr(g, 460, 425, 1000 * f, 10, 5);
        g.fillStyle = '#2a9d8f';
        g.fill();
        return;
      }
      FX.text(g, q.prompt, 960, q.big || q.field ? 215 : 280, promptSize, INK, { shadow: false });
      if (q.big) FX.text(g, q.big, 960, 340, 96, q.bigColor || INK, { stroke: q.bigColor ? INK : null, sw: 6, shadow: false });
      if (q.field) g.drawImage(q.field, 460, 240);
      // süre çubuğu
      const f = this.phase === 'ask' ? U.clamp(this.pt / ASK, 0, 1) : 0;
      FX.rr(g, 460, 425, 1000, 10, 5);
      g.fillStyle = 'rgba(27,30,46,0.14)';
      g.fill();
      if (f > 0) {
        FX.rr(g, 460, 425, 1000 * f, 10, 5);
        g.fillStyle = f > 0.3 ? '#2a9d8f' : '#e63946';
        g.fill();
      }
    }

    drawOptions(g) {
      if (this.phase === 'show') return;
      const q = this.q;
      for (let i = 0; i < 4; i++) {
        const [cx, cy] = OPT_POS[i];
        const x = cx - OW / 2, y = cy - OH / 2;
        const rv = this.phase === 'reveal';
        const isAns = i === q.ans;
        let fill = 'rgba(255,255,255,0.1)', stroke = 'rgba(255,255,255,0.35)';
        if (rv && isAns) { fill = 'rgba(46,204,113,0.55)'; stroke = '#7CFC9A'; }
        else if (rv) { fill = 'rgba(255,255,255,0.05)'; stroke = 'rgba(255,255,255,0.15)'; }
        const pulse = rv && isAns ? 1 + Math.sin(this.gt * 10) * 0.02 : 1;
        g.save();
        g.translate(cx, cy);
        g.scale(pulse, pulse);
        g.translate(-cx, -cy);
        FX.panel(g, x, y, OW, OH, 24, fill, stroke);
        g.beginPath();
        g.arc(x + 54, cy, 34, 0, 6.28);
        g.fillStyle = ['#e63946', '#4ea8de', '#2ecc71', '#f4a261'][i];
        g.fill();
        arrow(g, x + 54, cy, 26, i);
        const txt = q.opts[i];
        if (q.itemOpts) drawItem(g, txt, cx + 30, cy, 80);
        else {
          let size = 46;
          while (size > 24 && FX.textWidth(g, txt, size) > OW - 140) size -= 2;
          FX.text(g, txt, cx + 30, cy + 2, size, rv && !isAns ? 'rgba(255,255,255,0.5)' : '#fff');
        }
        g.restore();
        if (rv) {
          // bu şıkkı seçenler
          const who = this.ctx.players.filter((p) => this.picks[p.slot] && this.picks[p.slot].i === i);
          who.forEach((p, k) => {
            const ax = x + OW - 40 - k * 58, ay = y - 6;
            FX.avatar(g, p, ax, ay, 26);
            if (!isAns) {
              g.lineCap = 'round';
              for (const [lw, col] of [[8, INK], [4, '#ff5b4a']]) {
                g.lineWidth = lw; g.strokeStyle = col;
                g.beginPath(); g.moveTo(ax + 10, ay + 10); g.lineTo(ax + 26, ay + 26); g.moveTo(ax + 26, ay + 10); g.lineTo(ax + 10, ay + 26); g.stroke();
              }
            }
          });
        }
      }
    }

    drawPlayers(g) {
      const n = this.ctx.players.length;
      const w = 380, gap = 26, total = n * w + (n - 1) * gap;
      const x0 = (W - total) / 2, y = 950;
      this.ctx.players.forEach((p, i) => {
        const x = x0 + i * (w + gap);
        const pk = this.picks[p.slot];
        let sub;
        if (this.phase === 'show') sub = 'Ezberliyor';
        else if (this.phase === 'ask') sub = pk ? 'Cevabını verdi' : 'Düşünüyor';
        else sub = pk ? (pk.right ? 'Doğru · +' + this.gain[p.slot] + (this.firstRight === p.slot ? ' · ilk bilen' : '') : 'Yanlış') : 'Süre bitti';
        FX.card(g, { p, value: this.score[p.slot], sub, highlight: this.phase === 'reveal' && pk && pk.right }, x, y, w, 96);
      });
      if (this.ctx.mode === 'team') {
        const t = this.ctx.teams.map((tm) => tm.name + ' ' + this.ctx.players.filter((p) => p.team === tm.id).reduce((a, p) => a + this.score[p.slot], 0)).join('   ·   ');
        FX.text(g, t, 960, 70, 32, '#f4ecdc', { stroke: INK, sw: 6, shadow: false });
      } else {
        FX.text(g, 'Beyin Fırtınası', 960, 62, 40, '#ffc83d', { stroke: INK, sw: 8, shadow: false });
      }
    }

    draw(g) {
      this.drawBg(g);
      if (!this.q) return;
      this.drawQuestion(g);
      this.drawOptions(g);
      this.drawPlayers(g);
      if (this.phase === 'ask') {
        const n = Math.ceil(this.pt);
        FX.text(g, String(Math.max(0, n)), 1660, 285, 90, n <= 3 ? '#ff6b6b' : '#fff', { stroke: '#000', sw: 8 });
        FX.text(g, 'sn', 1660, 350, 26, 'rgba(255,255,255,0.7)');
      }
      FX.draw(g);
    }
  }

  FG.Games.add({
    id: 'brain',
    name: 'Beyin Fırtınası',
    icon: '',
    color: '#9b5de5',
    color2: '#3a0ca3',
    tag: 'Zeka',
    desc: 'Hesap, renk tuzağı, sayma, sayı dizisi, hafıza ve genel kültür sorularıyla hız yarışması. Yön tuşuyla cevabını kilitle.',
    rules: [
      'Her şık bir yöne bağlı. Yön tuşuna basınca cevabın kilitlenir, değiştiremezsin.',
      'Doğru cevap 100 puan. Ne kadar hızlı bilirsen o kadar ek puan alırsın.',
      'Doğruyu ilk bilen 50 puan daha alır.',
      'Renk tuzağında yazının ne dediğine değil, hangi renkte yazıldığına bak.',
    ],
    lengths: { short: '8 soru', normal: '12 soru', long: '20 soru' },
    controls: [['move', 'Cevabı Seç ve Kilitle']],
    modes: { ffa: 'En çok puanı toplayan kazanır', team: 'Takım üyelerinin puanları toplanır' },
    minPlayers: 1,
    music: 'quiz',
    create: (ctx) => new Brain(ctx),
  });
})();
