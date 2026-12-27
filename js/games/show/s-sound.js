/* Altın Koltuk - yarışmanın sesleri: stüdyo örnekleri, gerilim müziği, vuruşlar, seyirci tepkileri.
   Bütün ezgi ve sesler bu oyun için yazıldı, kodla üretilir. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, A = FG.Audio;
  const S = (FG.Show = FG.Show || {});
  const { biquad, norm, noise, fadeEdges, loopR } = A.dsp;
  const TAU = Math.PI * 2;

  // =========================================================
  // ÖRNEKLER (açılış ekranında bir kez üretilir)
  // =========================================================
  // timpani: derin zar, vuruşta perde hafif düşer
  A.define('timp', [1.7, 22050, (d, r) => {
    const f = 110, P = [[1, 1, 0.75], [1.5, 0.5, 0.5], [1.98, 0.34, 0.36], [2.44, 0.2, 0.24], [2.9, 0.1, 0.16]];
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      ph += (TAU * f * (1 + 0.09 * Math.exp(-t / 0.035))) / r;
      let s = 0;
      for (const [k, a, dec] of P) s += a * Math.sin(ph * k) * Math.exp(-t / dec);
      d[i] = s;
    }
    const n = biquad(noise(Math.floor(0.05 * r)), 'lp', 900, 0.7, r);
    for (let i = 0; i < n.length; i++) d[i] += n[i] * 1.4 * Math.exp(-i / r / 0.012);
    fadeEdges(d, r, 0.001, 0.2);
    norm(d, 0.95);
  }], { root: 45 });
  // bakır nefesliler: parlaklık atakta açılır
  A.define('brass', [1.9, 22050, (d, r) => {
    const f = 261.63, det = [-0.07, 0.06];
    for (const dc of det) {
      const ff = f * Math.pow(2, dc / 12);
      for (let k = 1; k <= 11; k++) {
        const w = (TAU * ff * k) / r, a = 1 / Math.pow(k, 0.85);
        for (let i = 0; i < d.length; i++) {
          const t = i / r;
          const br = Math.min(1, t / 0.07) * (0.62 + 0.38 * Math.exp(-t / 0.5));
          d[i] += Math.sin(w * i + k * dc * 9) * a * Math.pow(br, k * 0.55);
        }
      }
    }
    for (let i = 0; i < d.length; i++) { const t = i / r; d[i] = Math.tanh(d[i] * 0.55) * Math.min(1, t / 0.02) * (t > 1.3 ? Math.max(0, 1 - (t - 1.3) / 0.6) : 1); }
    norm(d, 0.85);
  }], { root: 60 });
  // yaylılar: titrek yay (gerilim)
  A.define('strem', [3.6, 22050, (d, r) => {
    for (const dc of [-0.13, -0.04, 0.06, 0.14]) {
      const inc = (261.63 * Math.pow(2, dc / 12)) / r;
      let p = Math.random();
      for (let i = 0; i < d.length; i++) { p += inc; if (p >= 1) p -= 1; d[i] += p * 2 - 1; }
    }
    biquad(d, 'lp', 2300, 0.6, r);
    biquad(d, 'hp', 180, 0.6, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] *= (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(TAU * 11.5 * t), 1.4)) * Math.min(1, t / 0.35) * (t > 2.9 ? Math.max(0, 1 - (t - 2.9) / 0.7) : 1);
    }
    norm(d, 0.75);
  }], { root: 60 });
  // insan sesi katmanları: testere dişi kaynak + iki formant
  function voices(d, r, o) {
    const buf = new Float32Array(d.length), v2 = new Float32Array(d.length);
    for (let v = 0; v < o.n; v++) {
      // st tam sayı olmalı: kesirli başlangıçta x eksiye düşer ve üs alma NaN üretir
      const f0 = v % 2 ? U.rand(o.hi[0], o.hi[1]) : U.rand(o.lo[0], o.lo[1]);
      const st = Math.floor(U.rand(0, o.stag) * r), vr = U.rand(4.2, 6), vp = Math.random() * 6, g = U.rand(0.5, 1);
      let p = Math.random();
      for (let i = st; i < d.length; i++) {
        const t = (i - st) / r, x = t / (d.length / r);
        p += (f0 * o.pitch(x) * (1 + 0.012 * Math.sin(TAU * vr * t + vp))) / r;
        if (p >= 1) p -= 1;
        buf[i] += (p * 2 - 1) * g * o.env(x);
      }
    }
    const br = noise(d.length);
    for (let i = 0; i < d.length; i++) { buf[i] += br[i] * o.air * o.env(i / d.length); v2[i] = buf[i]; }
    biquad(buf, 'bp', o.f1[0], 4, r, o.f1[1]);
    biquad(v2, 'bp', o.f2[0], 6, r, o.f2[1]);
    for (let i = 0; i < d.length; i++) d[i] = buf[i] + v2[i] * 0.6;
    biquad(d, 'lp', 3400, 0.7, r);
  }
  A.define('choir', [3.2, 22050, (d, r) => {
    voices(d, r, { n: 10, lo: [260.6, 262.6], hi: [260.2, 263], stag: 0.05, air: 0.25, pitch: () => 1, env: (x) => Math.min(1, x / 0.12) * (x > 0.75 ? Math.max(0, (1 - x) / 0.25) : 1), f1: [720, 700], f2: [1180, 1120] });
    norm(d, 0.75);
  }], { root: 60 });
  // seyirci: hayal kırıklığı, şaşkınlık
  A.define('aww', [2.1, 22050, (d, r) => {
    voices(d, r, { n: 26, lo: [110, 165], hi: [190, 265], stag: 0.28, air: 0.9, pitch: (x) => 1.08 - 0.34 * Math.pow(x, 0.8), env: (x) => Math.min(1, x / 0.08) * Math.pow(Math.max(0, 1 - x), 1.1), f1: [760, 480], f2: [1180, 820] });
    norm(d, 0.8);
  }]);
  A.define('ooh', [1.8, 22050, (d, r) => {
    voices(d, r, { n: 24, lo: [115, 170], hi: [200, 280], stag: 0.22, air: 0.7, pitch: (x) => 0.92 + 0.26 * Math.sin(Math.min(1, x * 1.25) * Math.PI), env: (x) => Math.pow(Math.sin(Math.min(1, x * 1.02) * Math.PI), 0.8), f1: [330, 460], f2: [760, 900] });
    norm(d, 0.8);
  }]);
  // alkış: her kişi kendi hızında çırpar
  function claps(d, r, people, secs, env) {
    const proto = [];
    for (let k = 0; k < 9; k++) {
      const n = biquad(noise(Math.floor(0.035 * r)), 'bp', U.rand(850, 2500), U.rand(1.1, 2.6), r), dec = U.rand(0.005, 0.011);
      for (let i = 0; i < n.length; i++) n[i] *= Math.exp(-i / r / dec);
      proto.push(norm(n, 1));
    }
    for (let p = 0; p < people; p++) {
      const hz = U.rand(3.4, 5.4), g = U.rand(0.25, 1), pr = proto[p % proto.length];
      for (let t = Math.random() / hz; t < secs; t += (1 / hz) * U.rand(0.86, 1.14)) {
        const a = g * env(t), i0 = Math.floor(t * r);
        if (a < 0.02) continue;
        for (let i = 0; i < pr.length && i0 + i < d.length; i++) d[i0 + i] += pr[i] * a;
      }
    }
  }
  A.define('applause', [4.6, 32000, (d, r) => {
    claps(d, r, 60, 4.5, (t) => Math.min(1, t / 0.35) * (t > 2.4 ? Math.max(0, 1 - (t - 2.4) / 2.1) : 1));
    norm(d, 0.85);
  }]);
  A.define('clapone', [0.12, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 1500, 1.3, r);
    for (let i = 0; i < d.length; i++) d[i] = n[i] * Math.exp(-i / r / 0.011);
    norm(d, 0.8);
  }]);
  // stüdyo uğultusu
  A.define('murmur', loopR((d, r) => {
    for (let v = 0; v < 12; v++) {
      const n = biquad(noise(d.length), 'bp', 240 + Math.random() * 620, 4 + Math.random() * 3, r);
      const sr = 2.6 + Math.random() * 2.6, ph = Math.random() * 9;
      for (let i = 0; i < d.length; i++) { const t = i / r; d[i] += n[i] * Math.max(0, Math.sin(TAU * sr * t + ph + 1.6 * Math.sin(TAU * 0.5 * t + v))) * 0.5; }
    }
    biquad(d, 'lp', 1500, 0.6, r);
    norm(d, 0.5);
  }), { loop: true });
  // yükselen gerilim
  A.define('riser', [3, 22050, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 260, 1.4, r, 5200);
    let p = 0, q = 0;
    for (let i = 0; i < d.length; i++) {
      const x = i / d.length;
      p += (90 * Math.pow(4, x)) / r; q += (90.9 * Math.pow(4, x)) / r;
      d[i] = (n[i] * 1.5 + ((p % 1) + (q % 1) - 1) * 0.28) * Math.pow(x, 1.7);
    }
    fadeEdges(d, r, 0.01, 0.03);
    norm(d, 0.8);
  }]);
  // gong: uyumsuz kısmi sesler, uzun sönüm
  A.define('gong', [4.2, 22050, (d, r) => {
    const P = [[1, 1, 2.4], [1.51, 0.75, 1.9], [1.93, 0.5, 1.5], [2.47, 0.55, 1.2], [3.11, 0.35, 0.9], [3.97, 0.3, 0.7], [5.3, 0.2, 0.4]];
    for (const [k, a, dec] of P) {
      const f = 92 * k, b = U.rand(0.7, 2.2), ph = Math.random() * 6;
      for (let i = 0; i < d.length; i++) { const t = i / r; d[i] += Math.sin(TAU * f * t + ph) * a * Math.exp(-t / dec) * (0.8 + 0.2 * Math.sin(TAU * b * t)) * Math.min(1, t / (0.004 + 0.02 * k)); }
    }
    fadeEdges(d, r, 0.001, 0.4);
    norm(d, 0.9);
  }]);
  // derin darbe: ışıklar kapanırken ve cevap kilitlenince
  A.define('braam', [2.6, 22050, (d, r) => {
    for (const f of [55, 55.5, 82.6, 110.7]) {
      let p = Math.random();
      for (let i = 0; i < d.length; i++) { p += f / r; if (p >= 1) p -= 1; d[i] += (p * 2 - 1) * (f > 100 ? 0.4 : 0.8); }
    }
    biquad(d, 'lp', 1500, 0.8, r, 130);
    for (let i = 0; i < d.length; i++) { const t = i / r; d[i] = Math.tanh(d[i] * 1.3) * Math.min(1, t / 0.012) * Math.exp(-t / 0.95) + Math.sin(TAU * 41 * t) * 0.5 * Math.exp(-t / 0.7); }
    fadeEdges(d, r, 0.002, 0.3);
    norm(d, 0.95);
  }]);
  A.define('heart', [0.55, 22050, (d, r) => {
    for (const [t0, a, f] of [[0, 1, 62], [0.19, 0.72, 54]]) {
      for (let i = Math.floor(t0 * r); i < d.length; i++) { const t = i / r - t0; d[i] += Math.sin(TAU * f * t * (1 + 0.5 * Math.exp(-t / 0.02))) * a * Math.exp(-t / 0.075) * Math.min(1, t / 0.004); }
    }
    fadeEdges(d, r, 0.001, 0.05);
    norm(d, 0.95);
  }]);
  A.define('clock', [0.16, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 2600, 3, r);
    for (let i = 0; i < d.length; i++) { const t = i / r; d[i] = n[i] * Math.exp(-t / 0.006) * 1.2 + Math.sin(TAU * 1240 * t) * Math.exp(-t / 0.018) * 0.6 + Math.sin(TAU * 420 * t) * Math.exp(-t / 0.03) * 0.35; }
    norm(d, 0.8);
  }]);

  // =========================================================
  // VURUŞLAR
  // =========================================================
  const H = (n, x) => A.hit(n, x);
  const T = (x) => A.tone(x);
  const N = (x) => A.noise(x);
  const arp = (inst, notes, gap, vol, x) => notes.forEach((n, i) => H(inst, Object.assign({ note: n, t: i * gap, vol, rev: 1 }, x, x && x.t ? { t: x.t + i * gap } : null)));
  const chord = (inst, notes, vol, x) => notes.forEach((n) => H(inst, Object.assign({ note: n, vol, rev: 1 }, x)));
  const applause = (v, t, rate) => { H('applause', { vol: 0.62 * v, t: t || 0, rate: rate || U.rand(0.96, 1.05), pan: -0.25 }); H('applause', { vol: 0.5 * v, t: (t || 0) + 0.11, rate: U.rand(0.9, 1.1), pan: 0.3 }); };
  // timpani tremolosu
  const roll = (note, t, secs, v0, v1) => { const n = Math.floor(secs * 17); for (let i = 0; i < n; i++) H('timp', { note, t: t + i / 17, vol: U.lerp(v0, v1, i / n), dur: 0.12, rel: 0.12, rate: U.rand(0.99, 1.01) }); };

  const FXS = {
    // açılış: perde, ışıklar, tema
    open() {
      roll(38, 0, 1.5, 0.06, 0.4);
      H('riser', { vol: 0.3, rate: 2 });
      const t = 1.55;
      H('braam', { vol: 0.55, t }); H('ohat', { vol: 0.4, t, rate: 0.6, rev: 1 }); H('timp', { note: 38, vol: 0.8, t });
      // ana ezgi (re minörden fa majöre)
      [[62, 0, 0.36], [69, 0.4, 0.17], [67, 0.6, 0.17], [69, 0.8, 0.36], [72, 1.2, 0.36], [74, 1.6, 1.3]].forEach(([n, d, l]) => { H('brass', { note: n, vol: 0.34, t: t + d, dur: l, rel: 0.12, rev: 1 }); H('brass', { note: n - 12, vol: 0.2, t: t + d, dur: l, rel: 0.12, rev: 1 }); });
      chord('choir', [50, 57, 62, 65], 0.16, { t, dur: 1.5, rel: 0.3 });
      chord('choir', [53, 60, 65, 69], 0.2, { t: t + 1.6, dur: 2, rel: 0.7 });
      [0, 0.4, 0.8, 1.2, 1.4, 1.6].forEach((d) => H('timp', { note: d === 1.6 ? 41 : 38, vol: 0.45, t: t + d }));
      arp('bell', [77, 81, 84, 89, 93], 0.07, 0.13, { t: t + 1.65 });
      applause(1.05, t + 1.9);
    },
    // isim tanıtımı
    intro(i) { H('timp', { note: 41, vol: 0.55 }); chord('brass', [[65, 69, 72], [67, 71, 74], [69, 72, 77], [70, 74, 77]][(i || 0) % 4], 0.2, { dur: 0.35, rel: 0.2 }); applause(0.5, 0.1); },
    // ışıklar iner, soru gelir
    lights(k) {
      N({ ft: 'bandpass', f: 5200, f2: 180, dur: 1.5, vol: 0.2, q: 1.1, a: 0.04, rev: 1 });
      T({ type: 'sawtooth', f: 620 + k * 20, f2: 58, dur: 1.4, vol: 0.05, lp: 1500, rev: 1 });
      H('braam', { vol: 0.5 + k * 0.02, t: 1.15, rate: Math.pow(2, (k % 6) / 12) });
      H('timp', { note: 38 + (k % 6), vol: 0.6, t: 1.15 });
    },
    question() { H('whoosh', { vol: 0.22, rate: 0.8 }); H('bell', { note: 74, vol: 0.14, rev: 1 }); H('strem', { note: 50, vol: 0.12, dur: 1.4, rel: 0.6, rev: 1 }); },
    opt(i) { const n = [62, 65, 69, 74][i & 3]; H('kick', { vol: 0.5 }); H('marimba', { note: n + 12, vol: 0.34, rev: 1 }); H('pluck', { note: n, vol: 0.22, rev: 1 }); H('swish', { vol: 0.2, rate: 1.2 }); },
    // süre başlar
    start() { H('gong', { vol: 0.16, rate: 2.4, dur: 0.8, rel: 0.4 }); H('timp', { note: 45, vol: 0.55 }); H('bell', { note: 86, vol: 0.2, rev: 1 }); },
    // saniye tikleri: son 10 saniyede sertleşir, son 5'te yükselir
    tick(n, odd) {
      if (n > 10) { H('clock', { vol: 0.17, rate: odd ? 0.82 : 1 }); return; }
      const k = 1 - n / 10;
      H('clock', { vol: 0.34 + k * 0.4, rate: 1 + k * 0.35 });
      H('clock', { vol: 0.2 + k * 0.32, rate: 0.8 + k * 0.3, t: 0.5 });
      H('heart', { vol: 0.35 + k * 0.45 });
      if (n <= 5) {
        const f = 740 * Math.pow(2, (5 - n) / 12);
        T({ type: 'triangle', f, dur: 0.16, vol: 0.13 });
        T({ type: 'triangle', f: f * 1.5, dur: 0.12, vol: 0.05 });
        H('timp', { note: 40 + (5 - n), vol: 0.4 });
        if (n <= 3) { H('clock', { vol: 0.4, rate: 1.3, t: 0.25 }); H('clock', { vol: 0.4, rate: 1.3, t: 0.75 }); }
      }
    },
    timeout() {
      for (const t of [0, 0.24, 0.48]) { T({ type: 'sawtooth', f: 146, dur: 0.2, vol: 0.13, lp: 1100, t }); T({ type: 'square', f: 155, dur: 0.2, vol: 0.08, lp: 900, t }); }
      H('gong', { vol: 0.7, t: 0.72 }); H('braam', { vol: 0.5, t: 0.72, rate: 0.8 }); H('aww', { vol: 0.6, t: 0.85 });
    },
    move() { H('click', { vol: 0.24, rate: 1.05 }); H('pluck', { note: 74, vol: 0.05 }); },
    // şık seçildi, "son kararın mı?"
    mark() { H('wood', { vol: 0.4, rate: 0.8 }); arp('pluck', [57, 62, 68], 0.07, 0.24); H('strem', { note: 44, vol: 0.1, dur: 1.1, rel: 0.6 }); },
    unmark() { arp('pluck', [68, 62], 0.07, 0.18); },
    ask() { H('timp', { note: 44, vol: 0.5 }); H('timp', { note: 44, vol: 0.7, t: 0.2 }); chord('strem', [56, 57, 63], 0.14, { dur: 1.3, rel: 0.7, t: 0.2, rev: 1 }); H('ooh', { vol: 0.3, t: 0.35 }); },
    // son karar: her şey kilitlenir
    lock(k) { H('braam', { vol: 0.85, rev: 1 }); H('timp', { note: 38, vol: 0.9 }); H('thud', { vol: 0.7, rate: 0.6 }); N({ ft: 'lowpass', f: 3000, f2: 120, dur: 0.9, vol: 0.18, rev: 1 }); H('strem', { note: 49 + (k % 6), vol: 0.13, t: 0.2, rev: 1 }); },
    heart(v) { H('heart', { vol: v }); },
    drum() { roll(41, 0, 1.2, 0.08, 0.5); H('timp', { note: 36, vol: 0.85, t: 1.24 }); H('ohat', { vol: 0.35, t: 1.24, rate: 0.55, rev: 1 }); },
    // doğru cevap: basamak yükseldikçe büyür (0..2)
    right(big) {
      const k = [0, 2, 5][big] || 0;
      H('timp', { note: 41 + k, vol: 0.8 }); H('kick', { vol: 0.7 }); H('ohat', { vol: 0.35, rate: 0.75, rev: 1 });
      [[65, 0, 0.13], [69, 0.14, 0.13], [72, 0.28, 0.13], [77, 0.42, big ? 1.2 : 0.7]].forEach(([n, t, l]) => { H('brass', { note: n + k, vol: 0.32, t, dur: l, rel: 0.16, rev: 1 }); if (big) H('brass', { note: n + k - 12, vol: 0.18, t, dur: l, rel: 0.16 }); });
      chord('choir', [53, 60, 65, 69].map((n) => n + k), big ? 0.18 : 0.1, { t: 0.42, dur: 1 + big * 0.7, rel: 0.5 });
      arp('bell', [89, 93, 96, 101].map((n) => n + k), 0.06, 0.14, { t: 0.46 });
      H('timp', { note: 41 + k, vol: 0.6, t: 0.42 });
      applause(0.65 + big * 0.25, 0.4);
      if (big) H('cheer', { vol: 0.35 + big * 0.15, t: 0.45 });
    },
    // baraj geçildi
    safe() {
      roll(41, 0, 0.8, 0.1, 0.4);
      [[70, 0.8], [72, 1], [74, 1.2], [77, 1.4], [82, 1.8]].forEach(([n, t], i) => { H('brass', { note: n, vol: 0.32, t, dur: i === 4 ? 1.4 : 0.18, rel: 0.2, rev: 1 }); H('brass', { note: n - 12, vol: 0.18, t, dur: i === 4 ? 1.4 : 0.18, rel: 0.2 }); });
      chord('choir', [58, 65, 70, 74], 0.18, { t: 1.8, dur: 1.8, rel: 0.7 });
      H('timp', { note: 46, vol: 0.8, t: 1.8 }); H('ohat', { vol: 0.4, rate: 0.6, t: 1.8, rev: 1 });
      arp('bell', [94, 98, 101, 106], 0.08, 0.14, { t: 1.85 });
      applause(1, 1.85);
    },
    // yanlış cevap
    wrong() {
      H('gong', { vol: 0.75 }); H('braam', { vol: 0.7, rate: 0.75 }); H('thud', { vol: 0.8, rate: 0.5 });
      [[62, 0.15], [61, 0.55], [60, 0.95], [57, 1.4]].forEach(([n, t], i) => { H('brass', { note: n - 5, vol: 0.2, t, dur: i === 3 ? 1.4 : 0.34, rel: 0.25, rev: 1 }); H('strem', { note: n - 12, vol: 0.12, t, dur: i === 3 ? 1.6 : 0.36, rel: 0.4 }); });
      H('aww', { vol: 0.75, t: 0.25 });
    },
    // çift cevap: ilk deneme yanlış, yarışma sürüyor
    miss() { H('thud', { vol: 0.8, rate: 0.7 }); T({ type: 'sawtooth', f: 130, f2: 92, dur: 0.5, vol: 0.12, lp: 900 }); H('ooh', { vol: 0.5, t: 0.1 }); H('timp', { note: 39, vol: 0.6 }); },
    // para basamağı tırmanışı
    step(i) { H('marimba', { note: 65 + i * 2, vol: 0.3, rev: 1 }); H('bell', { note: 77 + i * 2, vol: 0.09, rev: 1 }); H('tick', { vol: 0.2 }); },
    cash() { H('coin', { vol: 0.4 }); H('coin', { vol: 0.34, t: 0.08, rate: 1.2 }); H('coin', { vol: 0.3, t: 0.16, rate: 1.4 }); },
    // jokerler
    joker() { H('whoosh', { vol: 0.3, rate: 1.1 }); arp('bell', [74, 81, 86], 0.06, 0.18); H('kick', { vol: 0.4 }); },
    unlock() { H('riser', { vol: 0.22, rate: 3.2 }); arp('marimba', [65, 69, 72, 77, 81, 84], 0.07, 0.3, { t: 0.85 }); chord('choir', [65, 69, 72], 0.13, { t: 1.2, dur: 1, rel: 0.5 }); H('bell', { note: 96, vol: 0.2, t: 1.3, rev: 1 }); },
    zap(i) { H('zap', { vol: 0.32, rate: 0.7 + i * 0.12 }); H('thud', { vol: 0.5, rate: 1.1 }); T({ type: 'square', f: 420, f2: 70, dur: 0.24, vol: 0.05, lp: 1800 }); },
    bar(p) { H('marimba', { note: 62 + Math.round(p * 24), vol: 0.12 }); },
    votes() { chord('brass', [60, 65, 69], 0.2, { dur: 0.5, rel: 0.3 }); H('timp', { note: 41, vol: 0.5 }); H('bell', { note: 89, vol: 0.18, t: 0.05, rev: 1 }); },
    dtmf(k) { const L = [697, 770, 852, 941], R2 = [1209, 1336, 1477]; T({ type: 'sine', f: L[k % 4], dur: 0.1, vol: 0.07 }); T({ type: 'sine', f: R2[k % 3], dur: 0.1, vol: 0.07 }); },
    ring() { T({ type: 'sine', f: 450, dur: 0.95, vol: 0.09, a: 0.02 }); T({ type: 'sine', f: 452, dur: 0.95, vol: 0.05, a: 0.02 }); },
    pickup() { H('click', { vol: 0.5, rate: 0.8 }); H('click', { vol: 0.3, rate: 1.1, t: 0.07 }); },
    talk(p) { H('pop', { vol: 0.1, rate: p * U.rand(0.85, 1.2) }); },
    // çekilme: huzurlu kapanış
    leave() { chord('brass', [58, 62, 65], 0.18, { dur: 0.7, rel: 0.3 }); chord('brass', [60, 64, 67], 0.18, { t: 0.8, dur: 0.7, rel: 0.3 }); chord('brass', [53, 60, 65, 69], 0.2, { t: 1.6, dur: 1.5, rel: 0.6 }); chord('choir', [53, 60, 65, 69], 0.12, { t: 1.6, dur: 1.6, rel: 0.8 }); applause(0.95, 1.5); },
    // en büyük ödül
    million() {
      roll(38, 0, 1.4, 0.1, 0.55); H('riser', { vol: 0.35, rate: 2.1 });
      const t0 = 1.45;
      [[65, 0, 0.3], [72, 0.34, 0.14], [70, 0.51, 0.14], [72, 0.68, 0.3], [77, 1.02, 0.3], [79, 1.36, 0.14], [81, 1.53, 0.14], [84, 1.7, 2]].forEach(([n, t, l]) => { H('brass', { note: n, vol: 0.34, t: t0 + t, dur: Math.min(1.25, l), rel: 0.2, rev: 1 }); H('brass', { note: n - 12, vol: 0.24, t: t0 + t, dur: Math.min(1.25, l), rel: 0.2 }); });
      chord('choir', [53, 60, 65, 69, 72], 0.2, { t: t0, dur: 1.6, rel: 0.3 });
      chord('choir', [58, 65, 70, 74], 0.2, { t: t0 + 1.02, dur: 0.7, rel: 0.2 });
      chord('choir', [53, 60, 65, 69, 77], 0.24, { t: t0 + 1.7, dur: 2.3, rel: 0.7 });
      for (const t of [0, 0.68, 1.02, 1.36, 1.7]) { H('timp', { note: 41, vol: 0.62, t: t0 + t }); H('kick', { vol: 0.44, t: t0 + t }); }
      H('ohat', { vol: 0.5, t: t0, rate: 0.55, rev: 1 }); H('ohat', { vol: 0.5, t: t0 + 1.7, rate: 0.55, rev: 1 });
      for (let k = 0; k < 3; k++) arp('bell', [89, 93, 96, 101, 105], 0.06, 0.13, { t: t0 + 1.75 + k * 0.5 });
      applause(1.05, t0 + 0.2); applause(1.1, t0 + 3); H('cheer', { vol: 0.62, t: t0 + 0.2 }); H('cheer', { vol: 0.7, t: t0 + 2.2 });
    },
    // kıvılcım fıskiyesi: sahne kenarından fışkıran çıtırtılı hışırtı
    jets(s) {
      H('whoosh', { vol: 0.24, rate: 1.5 });
      N({ ft: 'highpass', f: 3800, f2: 6200, dur: Math.min(3, 0.5 + s), vol: 0.075, a: 0.05 });
      for (let i = 0, n = Math.min(26, 6 + s * 9); i < n; i++) H('tick', { vol: U.rand(0.04, 0.13), rate: U.rand(1.6, 2.8), t: Math.random() * (s + 0.3), pan: U.rand(-0.7, 0.7) });
    },
    applause(v) { applause(v || 0.8); },
    clap(p) { H('clapone', { vol: 0.5, rate: U.rand(0.9, 1.15), pan: p || 0 }); H('clapone', { vol: 0.25, rate: U.rand(0.8, 1), t: 0.02, pan: p || 0 }); },
    ooh() { H('ooh', { vol: 0.65, rate: U.rand(0.95, 1.06) }); },
  };
  S.sfx = function (name, a, b) {
    if (!A.ready || !A.built) return;
    try { FXS[name](a, b); } catch (e) { console.warn('ses hatası', name, e); }
  };
  S.SFX = FXS;

  // =========================================================
  // GERİLİM MÜZİĞİ
  // =========================================================
  // Sahneye göre değişen dört kat: read (soru okunur), think (düşünme), final (cevap bekleniyor), vote (oylama).
  // tier 0..2 ilerledikçe ağırlaşır, key her soruda yarım ses yükselir, heat son saniyelerde artar.
  const PAT = {
    think: [
      { bpm: 96, kick: 'x.......x.......', bass: 'x...x...x...x...', ost: 'x.x.x.x.x.x.x.x.', hat: '....x.......x...', heart: '' },
      { bpm: 100, kick: 'x.....x.x.....x.', bass: 'x..x..x.x..x..x.', ost: 'x.xxx.x.x.xxx.x.', hat: '..x...x...x...x.', heart: 'x.......x.......' },
      { bpm: 84, kick: 'x...............', bass: 'x.......x.......', ost: 'x...x...x...x...', hat: '........x.......', heart: 'x.......x.......' },
    ],
    read: [{ bpm: 80, kick: '', bass: 'x...............', ost: 'x.......x.......', hat: '', heart: '' }],
    final: [{ bpm: 100, kick: '', bass: '', ost: '', hat: '', heart: 'x.....x.....x...' }],
    vote: [{ bpm: 124, kick: 'x...x...x...x...', bass: 'x.xx..x.x.xx..x.', ost: 'x..x..x.x..x..x.', hat: 'x.x.x.x.x.x.x.x.', heart: '' }],
  };
  // dört ölçülük bas yürüyüşü (kök notaya göre) ve üstündeki ezgi parçaları
  const WALK = [0, 0, -4, -1], ARP = [[0, 3, 7, 12, 7, 3, 8, 7], [0, 3, 7, 12, 7, 3, 10, 7], [-4, 0, 3, 8, 3, 0, 7, 3], [-1, 2, 5, 11, 5, 2, 8, 5]];
  const Bed = (S.Bed = { name: '', tier: 0, key: 0, heat: 0, g: null, timer: null, step: 0, next: 0, from: 0 });
  Bed.play = function (name, tier, key) {
    if (!A.ready) return;
    tier = tier || 0; key = key || 0;
    if (Bed.name === name && Bed.tier === tier && Bed.key === key) return;
    Bed.stop(0.5);
    A.Music.stop(0.6);
    const ctx = A.ctx, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(1, ctx.currentTime + (name === 'final' ? 0.2 : 0.7));
    g.connect(A.musicBus);
    Object.assign(Bed, { name, tier, key, heat: 0, g, step: 0, next: ctx.currentTime + 0.06, from: ctx.currentTime });
    Bed.timer = setInterval(Bed.tick, 40);
  };
  Bed.tick = function () {
    if (!Bed.g || !A.built) return;
    const ctx = A.ctx, P = PAT[Bed.name], p = P[Math.min(Bed.tier, P.length - 1)];
    if (Bed.next < ctx.currentTime - 0.15) Bed.next = ctx.currentTime + 0.05;
    while (Bed.next < ctx.currentTime + 0.24) {
      const spb = 60 / (p.bpm * (1 + Bed.heat * 0.22)) / 4;
      Bed.note(p, Bed.step, Bed.next, spb);
      Bed.next += spb;
      Bed.step++;
    }
  };
  Bed.note = function (p, step, t, spb) {
    const bus = Bed.g, s = step % 16, bar = Math.floor(step / 16), ch = bar % 4, h = Bed.heat;
    const root = 38 + (Bed.key % 7) + WALK[ch], X = (n, o) => A.hit(n, Object.assign({ at: t, bus }, o));
    if (Bed.name === 'final') {
      // uyumsuz yaylı kümesi yavaşça yükselir, kalp atışı sıklaşır
      if (s === 0) { const up = Math.min(7, bar); for (const n of [0, 1, 7]) X('strem', { note: 50 + (Bed.key % 7) + up + n, vol: 0.2, rev: 1 }); X('bass', { note: 26 + (Bed.key % 7) + up, vol: 0.5 }); }
      const gap = Math.max(4, 8 - Math.floor(bar / 1.5));
      if (step % gap === 0) X('heart', { vol: 0.95 });
      if (step % 2 === 0) X('timp', { note: 38, vol: 0.05 + Math.min(0.12, bar * 0.02), dur: 0.1, rel: 0.1 });
      return;
    }
    if (p.kick[s] === 'x') X('kick', { vol: 0.62 });
    if (p.bass[s] === 'x') X('bass', { note: root, vol: 0.52, dur: spb * 1.8, rel: 0.08 });
    if (p.heart[s] === 'x') X('heart', { vol: 0.7 });
    if (p.hat[s] === 'x') X('hat', { vol: 0.13 });
    if (h > 0.05 && s % 2 === 0) X('hat', { vol: 0.08 + h * 0.14, rate: 1 + h * 0.3 });
    if (h > 0.55 && s % 4 === 2) X('snare', { vol: 0.08 * h });
    if (p.ost[s] === 'x') {
      const n = 38 + (Bed.key % 7) + 12 + ARP[ch][(s >> 1) % 8], v = (s % 4 === 0 ? 0.34 : 0.22) * (Bed.name === 'read' ? 0.7 : 1);
      X(Bed.name === 'vote' ? 'marimba' : 'pluck', { note: n, vol: v, dur: spb * 2.4, rel: 0.2, rev: 1 });
      if (h > 0.4) X('pluck', { note: n + 12, vol: v * 0.6 * h, dur: spb * 1.6, rel: 0.15, rev: 1 });
    }
    if (s === 0) {
      const soft = Bed.name === 'read' ? 0.8 : 1;
      if (Bed.name !== 'vote') for (const n of [12, 19, 24 + (ch === 2 ? 3 : 0)]) X('strem', { note: root + n, vol: (0.1 + Bed.tier * 0.03) * soft, dur: Math.min(2.6, spb * 14), rel: 0.6, rev: 1 });
      if (Bed.tier === 2 && bar % 2 === 0) X('choir', { note: root + 12, vol: 0.14, dur: 2.2, rel: 0.7, rev: 1 });
    }
    if (Bed.tier >= 1 && bar % 4 === 3 && s >= 12 && Bed.name === 'think') X('timp', { note: 38 + (Bed.key % 7), vol: 0.16 + (s - 12) * 0.07 });
  };
  Bed.stop = function (fade) {
    if (Bed.timer) { clearInterval(Bed.timer); Bed.timer = null; }
    if (Bed.g && A.ready) {
      const g = Bed.g, now = A.ctx.currentTime, f = fade || 0.4;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0002, g.gain.value), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + f);
      setTimeout(() => { try { g.disconnect(); } catch (e) { /* zaten ayrık */ } }, f * 1000 + 400);
    }
    Bed.g = null;
    Bed.name = '';
  };

  // Tanıtım, rol seçimi ve ara ekranların müziği
  A.styles.show = {
    bpm: 104, swing: 0.06, lead: 'keys', comp: 'pluck', pad: 0.8, vol: 0.85, seed: 131,
    chords: [[38, [57, 62, 65]], [34, [58, 62, 65]], [29, [57, 60, 65]], [33, [57, 61, 64]]],
    kick: 'x..x....x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', shaker: '', bass: 'x..x..x.x..x..x.', comp: '..x..x....x..x..',
    rhythm: ['x..x..x.....x...', 'x.x...x...x.....'],
  };

  // =========================================================
  // AÇILIŞ KARŞILAMASI
  // =========================================================
  // Soruları sunucu olan oyuncu okur, oyun hiçbir soruyu seslendirmez. Yalnızca yarışma açılırken
  // iki kısa cümle duyulur: sunucu erkekse erkek (e), kadınsa kadın (k) sesiyle.
  // Kayıtlar s-voice.js içinde (dev/voice/show.py üretir), yarışma açılınca yüklenir.
  S.HELLO = [
    { lines: ['Hoş geldiniz sevgili seyirciler!', 'Altın Koltuk ile yine milyonlar dağıtıyoruz!'], dur: 5 },
    { lines: ['Bugünkü yarışmacımız ile başlayalım!'], dur: 2 },
  ];
  const Hello = (S.Hello = {
    buf: null, loading: false, src: null,
    load() {
      if (this.buf || this.loading || !A.ctx) return;
      this.loading = true;
      const go = () => {
        const V = FG.ShowVoiceData, buf = {};
        this.loading = false;
        if (!V) return;
        for (const k in V) {
          const bin = atob(V[k]), u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          A.ctx.decodeAudioData(u8.buffer).then((b) => { buf[k] = b; }, () => {});
        }
        this.buf = buf;
      };
      if (FG.ShowVoiceData) { go(); return; }
      const sc = document.createElement('script');
      sc.src = 'js/games/show/s-voice.js?v=20';
      sc.onload = go;
      sc.onerror = () => { this.loading = false; };
      document.head.appendChild(sc);
    },
    // i. cümleyi çalar; kaç saniye sürdüğünü döndürür, çalınamadıysa 0
    play(sex, i) {
      const st = FG.State && FG.State.settings, b = this.buf && this.buf[(sex === 'k' ? 'k' : 'e') + (i + 1)];
      if (!b || !A.ctx || A.locked() || (st && st.voice === 'off')) return 0;
      this.stop();
      const src = A.ctx.createBufferSource();
      src.buffer = b;
      src.connect(A.voiceBus || A.sfxBus);
      src.start();
      src.onended = () => { if (this.src === src) this.src = null; };
      this.src = src;
      A.duckFor(b.duration);
      return b.duration;
    },
    stop() { if (this.src) { try { this.src.stop(); } catch (e) { /* zaten bitti */ } this.src = null; } },
  });
})();
