/* Fred Party - ses motoru. Tüm sesler açılışta bir kez sentezlenip tampona yazılır, oyunda tampondan çalınır.
   Dosya gerektirmez; düğüm sayısı düşük kaldığı için oyun sırasında takılma yaratmaz. */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U;
  const A = (FG.Audio = { ready: false, ctx: null, vol: { music: 0.6, sfx: 0.85, amb: 0.8, voice: 0.9 }, last: {}, bank: {}, built: false });
  const TAU = Math.PI * 2;
  const mf = (n) => 440 * Math.pow(2, (n - 69) / 12);
  A.midi = mf;

  // ---------- DSP yardımcıları (Float32Array üzerinde) ----------
  function biquad(d, type, f, q, rate, f2) {
    // RBJ biquad; f2 verilirse frekans doğrusal olmayan biçimde f→f2 kayar
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    let b0, b1, b2, a1, a2;
    const n = d.length;
    const set = (fc) => {
      const w = (TAU * Math.min(fc, rate * 0.45)) / rate, cs = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q);
      let B0, B1, B2;
      if (type === 'lp') { B0 = (1 - cs) / 2; B1 = 1 - cs; B2 = (1 - cs) / 2; }
      else if (type === 'hp') { B0 = (1 + cs) / 2; B1 = -(1 + cs); B2 = (1 + cs) / 2; }
      else { B0 = al; B1 = 0; B2 = -al; }
      const A0 = 1 + al;
      b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = (-2 * cs) / A0; a2 = (1 - al) / A0;
    };
    set(f);
    for (let i = 0; i < n; i++) {
      if (f2 && (i & 63) === 0) set(f * Math.pow(f2 / f, i / n));
      const x = d[i];
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      d[i] = y;
    }
    return d;
  }
  function norm(d, peak) {
    let m = 0;
    for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
    if (m > 0) {
      const k = (peak || 0.9) / m;
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }
    return d;
  }
  function noise(n) {
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return d;
  }
  function fadeEdges(d, rate, fin, fout) {
    const a = Math.floor((fin || 0.002) * rate), b = Math.floor((fout || 0.01) * rate);
    for (let i = 0; i < a && i < d.length; i++) d[i] *= i / a;
    for (let i = 0; i < b && i < d.length; i++) d[d.length - 1 - i] *= i / b;
    return d;
  }

  // ---------- sentez tarifleri: her biri [saniye, örnekleme hızı, (d, rate) => void] ----------
  const R = {};
  R.marimba = [1.3, 32000, (d, r) => {
    const f = 523.25, P = [[1, 1, 0.9], [3.93, 0.32, 0.22], [9.24, 0.1, 0.06], [2.0, 0.08, 0.35]];
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      let s = 0;
      for (const [k, a, dec] of P) s += a * Math.sin(TAU * f * k * t) * Math.exp(-t / dec);
      d[i] = s * (1 - Math.exp(-t / 0.0015));
    }
    const m = biquad(noise(d.length), 'bp', 2500, 1.2, r);
    for (let i = 0; i < 400 && i < d.length; i++) d[i] += m[i] * 0.25 * Math.exp(-i / r / 0.003);
    norm(d, 0.9);
  }];
  R.bell = [2.2, 32000, (d, r) => {
    const f = 1046.5, P = [[1, 1, 1.8], [2.76, 0.45, 0.9], [5.4, 0.22, 0.45], [8.93, 0.1, 0.25], [0.5, 0.15, 1.2]];
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      let s = 0;
      for (const [k, a, dec] of P) s += a * Math.sin(TAU * f * k * t) * Math.exp(-t / dec);
      d[i] = s * (1 - Math.exp(-t / 0.001));
    }
    norm(d, 0.85);
  }];
  R.keys = [1.8, 32000, (d, r) => {
    // FM elektrik piyano
    const f = 261.63;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      const I = 1.6 * Math.exp(-t / 0.35) + 0.25;
      const m = Math.sin(TAU * f * t);
      d[i] = (Math.sin(TAU * f * t + I * m) + 0.25 * Math.sin(TAU * f * 2 * t + I * 0.5 * m) * Math.exp(-t / 0.2)) * Math.exp(-t / 0.9) * (1 - Math.exp(-t / 0.002));
    }
    norm(d, 0.85);
  }];
  R.pluck = [1.6, 32000, (d, r) => {
    // Karplus-Strong telli
    const f = 261.63, N = Math.round(r / f);
    const init = biquad(noise(N), 'lp', 3200, 0.7, r);
    for (let i = 0; i < d.length; i++) {
      if (i < N) d[i] = init[i];
      else d[i] = 0.5 * (d[i - N] + d[i - N - 1 < 0 ? 0 : i - N - 1]) * 0.9965;
    }
    biquad(d, 'lp', 4200, 0.6, r);
    fadeEdges(d, r, 0.001, 0.05);
    norm(d, 0.85);
  }];
  R.bass = [1.1, 22050, (d, r) => {
    const f = 65.41;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      let s = 0;
      for (let k = 1; k <= 9; k++) s += Math.sin(TAU * f * k * t) / k * Math.exp(-t * k * 0.9);
      s = s * 0.55 + Math.sin(TAU * f * t) * 0.8;
      d[i] = s * Math.exp(-t / 0.45) * (1 - Math.exp(-t / 0.004));
    }
    norm(d, 0.9);
  }];
  R.pad = [3.2, 22050, (d, r) => {
    const f = 261.63, det = [-0.11, 0, 0.12];
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      let s = 0;
      for (const dc of det) {
        const ff = f * Math.pow(2, dc / 12);
        for (let k = 1; k <= 7; k++) s += Math.sin(TAU * ff * k * t + dc * k * 7) / (k * k * 0.7 + 0.3);
      }
      const env = Math.min(1, t / 0.6) * (t > 2.4 ? Math.max(0, 1 - (t - 2.4) / 0.8) : 1);
      d[i] = s * env * (0.85 + 0.15 * Math.sin(TAU * 0.6 * t));
    }
    norm(d, 0.8);
  }];
  R.kick = [0.42, 32000, (d, r) => {
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      const f = 44 + 120 * Math.exp(-t / 0.04);
      ph += (TAU * f) / r;
      d[i] = Math.sin(ph) * Math.exp(-t / 0.26) * (1 - Math.exp(-t / 0.0008));
    }
    const c = biquad(noise(200), 'hp', 2000, 0.7, r);
    for (let i = 0; i < 200; i++) d[i] += c[i] * 0.35 * Math.exp(-i / 40);
    norm(d, 0.95);
  }];
  R.snare = [0.32, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 2100, 0.6, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = Math.sin(TAU * 188 * t) * Math.exp(-t / 0.05) * 0.6 + n[i] * Math.exp(-t / 0.1) * 0.9;
    }
    norm(d, 0.85);
  }];
  R.clap = [0.34, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 1300, 1.1, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      let e = Math.exp(-t / 0.09) * 0.55;
      for (const o of [0, 0.011, 0.023]) if (t >= o) e += Math.exp(-(t - o) / 0.005);
      d[i] = n[i] * e;
    }
    norm(d, 0.8);
  }];
  R.hat = [0.08, 44100, (d, r) => {
    const n = biquad(noise(d.length), 'hp', 7500, 0.8, r);
    for (let i = 0; i < d.length; i++) d[i] = n[i] * Math.exp(-i / r / 0.016);
    norm(d, 0.7);
  }];
  R.ohat = [0.4, 44100, (d, r) => {
    const n = biquad(noise(d.length), 'hp', 7000, 0.8, r);
    for (let i = 0; i < d.length; i++) d[i] = n[i] * Math.exp(-i / r / 0.13);
    norm(d, 0.6);
  }];
  R.shaker = [0.1, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 6200, 1.3, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = n[i] * Math.min(1, t / 0.012) * Math.exp(-t / 0.035);
    }
    norm(d, 0.6);
  }];
  R.wood = [0.14, 32000, (d, r) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = (Math.sin(TAU * 920 * t) * Math.exp(-t / 0.032) + 0.45 * Math.sin(TAU * 1710 * t) * Math.exp(-t / 0.014)) * (1 - Math.exp(-t / 0.0005));
    }
    norm(d, 0.85);
  }];
  R.click = [0.045, 44100, (d, r) => {
    const n = biquad(noise(d.length), 'hp', 2500, 0.7, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = n[i] * Math.exp(-t / 0.0022) + Math.sin(TAU * 2200 * t) * Math.exp(-t / 0.008) * 0.45;
    }
    norm(d, 0.8);
  }];
  R.tick = [0.03, 44100, (d, r) => {
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = Math.sin(TAU * 3100 * t) * Math.exp(-t / 0.006);
    }
    norm(d, 0.7);
  }];
  R.whoosh = [0.5, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 380, 0.9, r, 2600);
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      d[i] = n[i] * Math.pow(Math.sin(Math.PI * t), 1.6);
    }
    norm(d, 0.8);
  }];
  R.swish = [0.2, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 3800, 1.2, r, 1100);
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      d[i] = n[i] * Math.pow(Math.sin(Math.PI * t), 0.8);
    }
    norm(d, 0.8);
  }];
  R.pop = [0.13, 32000, (d, r) => {
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      const f = 380 + 900 * (1 - Math.exp(-t / 0.025));
      ph += (TAU * f) / r;
      d[i] = Math.sin(ph) * Math.exp(-t / 0.045) * (1 - Math.exp(-t / 0.0008));
    }
    norm(d, 0.85);
  }];
  R.thud = [0.32, 22050, (d, r) => {
    let ph = 0;
    const n = biquad(noise(d.length), 'lp', 700, 0.7, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      ph += (TAU * (55 + 90 * Math.exp(-t / 0.03))) / r;
      d[i] = Math.sin(ph) * Math.exp(-t / 0.1) + n[i] * Math.exp(-t / 0.04) * 0.6;
    }
    norm(d, 0.9);
  }];
  R.splash = [0.95, 22050, (d, r) => {
    const n = biquad(noise(d.length), 'lp', 3200, 0.7, r, 500);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = n[i] * Math.min(1, t / 0.01) * Math.exp(-t / 0.22);
    }
    for (let k = 0; k < 6; k++) {
      const st = Math.floor((0.05 + Math.random() * 0.5) * r), f0 = 500 + Math.random() * 700;
      let ph = 0;
      for (let i = 0; i < r * 0.06 && st + i < d.length; i++) {
        const t = i / r;
        ph += (TAU * f0 * (1 + t * 12)) / r;
        d[st + i] += Math.sin(ph) * Math.exp(-t / 0.02) * 0.35;
      }
    }
    norm(d, 0.85);
  }];
  R.boom = [1.5, 22050, (d, r) => {
    let b = 0, ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      b = b * 0.985 + (Math.random() * 2 - 1) * 0.12;
      ph += (TAU * (30 + 60 * Math.exp(-t / 0.12))) / r;
      d[i] = (b * 2.2 + Math.sin(ph) * 0.9) * Math.exp(-t / 0.42) * Math.min(1, t / 0.004);
    }
    biquad(d, 'lp', 1800, 0.7, r, 300);
    norm(d, 0.95);
  }];
  R.zap = [0.38, 32000, (d, r) => {
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      ph += (TAU * (1300 * Math.exp(-t / 0.12) + 120)) / r;
      const saw = 2 * ((ph / TAU) % 1) - 1;
      d[i] = saw * Math.exp(-t / 0.14);
    }
    biquad(d, 'lp', 3000, 0.8, r);
    norm(d, 0.7);
  }];
  R.coin = [0.5, 32000, (d, r) => {
    const tone = (f, st, dec, a) => {
      const s0 = Math.floor(st * r);
      for (let i = s0; i < d.length; i++) {
        const t = (i - s0) / r;
        const x = TAU * f * t;
        d[i] += a * (Math.sin(x) + Math.sin(3 * x) / 3 + Math.sin(5 * x) / 6) * Math.exp(-t / dec) * (1 - Math.exp(-t / 0.001));
      }
    };
    tone(987.8, 0, 0.06, 0.8);
    tone(1318.5, 0.065, 0.22, 0.9);
    biquad(d, 'lp', 6000, 0.7, r);
    norm(d, 0.75);
  }];
  R.drip = [0.16, 32000, (d, r) => {
    let ph = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      ph += (TAU * (1300 + 1500 * Math.min(1, t / 0.03))) / r;
      d[i] = Math.sin(ph) * Math.exp(-t / 0.035);
    }
    norm(d, 0.7);
  }];
  R.paper = [0.22, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 3500, 0.8, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      const g = 0.5 + 0.5 * Math.sin(TAU * 38 * t + Math.sin(TAU * 11 * t) * 3);
      d[i] = n[i] * g * Math.sin(Math.PI * Math.min(1, t / 0.22));
    }
    norm(d, 0.6);
  }];
  R.cheer = [2.8, 22050, (d, r) => {
    // kalabalık sevinci: farklı formantlarda modüle edilmiş gürültü katmanları
    const voices = 7;
    for (let v = 0; v < voices; v++) {
      const n = biquad(noise(d.length), 'bp', 600 + Math.random() * 1400, 2.5 + Math.random() * 2, r);
      const rate = 3 + Math.random() * 5, phs = Math.random() * 6;
      for (let i = 0; i < d.length; i++) {
        const t = i / r;
        const env = Math.min(1, t / 0.25) * Math.exp(-Math.max(0, t - 0.6) / 1.1);
        d[i] += n[i] * env * (0.6 + 0.4 * Math.sin(TAU * rate * t + phs));
      }
    }
    norm(d, 0.7);
  }];
  const stepR = (f, q, dec, lp) => [0.11, 32000, (d, r) => {
    const n = biquad(noise(d.length), lp ? 'lp' : 'bp', f, q, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = n[i] * Math.min(1, t / 0.004) * Math.exp(-t / dec) * (0.7 + 0.3 * Math.random());
    }
    norm(d, 0.8);
  }];
  R.stepGrass = stepR(1900, 0.6, 0.03);
  R.stepSand = stepR(900, 0.5, 0.04, true);
  R.stepStone = stepR(2600, 1.4, 0.018);
  R.stepWood = [0.12, 32000, (d, r) => {
    const n = biquad(noise(d.length), 'bp', 900, 1, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = (Math.sin(TAU * 190 * t) * 0.8 + n[i] * 0.5) * Math.exp(-t / 0.03);
    }
    norm(d, 0.8);
  }];
  // döngüsel ortam sesleri (uçları birbirine karışır)
  const loopR = (fn) => [4.5, 22050, (d, r) => {
    fn(d, r);
    const L = Math.floor(0.5 * r), N = d.length - L;
    for (let i = 0; i < L; i++) {
      const k = i / L;
      d[i] = d[i] * k + d[N + i] * (1 - k);
    }
    // son 0.5 sn kesilecek: ilk 4 sn döngü olur
  }];
  R.waves = loopR((d, r) => {
    const n = biquad(noise(d.length), 'lp', 900, 0.5, r);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = n[i] * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin((TAU * t) / 4), 2));
    }
    norm(d, 0.7);
  });
  R.wind = loopR((d, r) => {
    const n = biquad(noise(d.length), 'bp', 500, 0.8, r, 900);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = n[i] * (0.5 + 0.5 * Math.sin((TAU * t) / 4 + 1));
    }
    norm(d, 0.6);
  });
  R.deep = loopR((d, r) => {
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      b = b * 0.995 + (Math.random() * 2 - 1) * 0.05;
      d[i] = b * (0.7 + 0.3 * Math.sin((TAU * t) / 2));
    }
    biquad(d, 'lp', 400, 0.7, r);
    norm(d, 0.7);
  });
  // tava / fritöz cızırtısı
  R.fry = loopR((d, r) => {
    const n = biquad(noise(d.length), 'hp', 3200, 0.7, r);
    let pop = 0;
    for (let i = 0; i < d.length; i++) {
      if (Math.random() < 0.0009) pop = 1;
      pop *= 0.992;
      d[i] = n[i] * (0.25 + 0.2 * Math.random()) + (Math.random() * 2 - 1) * pop * 0.9;
    }
    biquad(d, 'lp', 9000, 0.7, r);
    norm(d, 0.55);
  });
  // lokanta uğultusu: hece hızında açılıp kapanan formant katmanları
  R.chatter = loopR((d, r) => {
    for (let v = 0; v < 9; v++) {
      const f = 380 + Math.random() * 900;
      const n = biquad(noise(d.length), 'bp', f, 3 + Math.random() * 3, r);
      const sr = 3 + Math.random() * 3, ph = Math.random() * 9;
      let on = Math.random() < 0.5 ? 1 : 0, sw = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / r;
        if (--sw <= 0) { on = Math.random() < 0.6 ? 1 : 0; sw = Math.floor((0.4 + Math.random() * 1.2) * r); }
        const syl = Math.max(0, Math.sin(TAU * sr * t + ph + Math.sin(TAU * 0.7 * t + v)));
        d[i] += n[i] * syl * on * 0.5;
      }
    }
    biquad(d, 'lp', 2600, 0.6, r);
    norm(d, 0.5);
  });
  // orman: kuş cıvıltısı + yaprak hışırtısı
  R.birds = loopR((d, r) => {
    const n = biquad(noise(d.length), 'bp', 1400, 0.4, r);
    for (let i = 0; i < d.length; i++) d[i] = n[i] * 0.06 * (0.6 + 0.4 * Math.sin((TAU * i) / r / 3));
    for (let k = 0; k < 9; k++) {
      const t0 = Math.random() * 3.6, f0 = 2600 + Math.random() * 2400, len = 0.05 + Math.random() * 0.12, rep2 = 1 + Math.floor(Math.random() * 4);
      for (let q = 0; q < rep2; q++) {
        const s0 = Math.floor((t0 + q * (len + 0.04)) * r), L = Math.floor(len * r);
        let ph = 0;
        for (let i = 0; i < L && s0 + i < d.length; i++) {
          const x = i / L;
          const f = f0 * (1 + 0.35 * Math.sin(x * Math.PI)) + Math.sin(i / r * TAU * 40) * 300;
          ph += (TAU * f) / r;
          d[s0 + i] += Math.sin(ph) * Math.sin(Math.PI * x) * 0.35;
        }
      }
    }
    norm(d, 0.5);
  });
  // mağara: alçak uğultu + seyrek damla
  R.cave = loopR((d, r) => {
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      b = b * 0.998 + (Math.random() * 2 - 1) * 0.03;
      d[i] = b;
    }
    biquad(d, 'lp', 220, 0.8, r);
    for (let k = 0; k < 5; k++) {
      const s0 = Math.floor(Math.random() * 3.8 * r), f = 1200 + Math.random() * 1500;
      for (let i = 0; i < 0.25 * r && s0 + i < d.length; i++) {
        const t = i / r;
        d[s0 + i] += Math.sin(TAU * f * (1 + t * 3) * t) * Math.exp(-t / 0.05) * 0.25;
      }
    }
    norm(d, 0.6);
  });
  R.clink = [0.5, 32000, (d, r) => {
    const parts = [[2650, 1], [4180, 0.6], [5370, 0.45], [7020, 0.25]];
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      let v = 0;
      for (const [f, a] of parts) v += Math.sin(TAU * f * t) * a * Math.exp(-t / (0.09 + a * 0.06));
      d[i] = v * Math.min(1, t / 0.001);
    }
    norm(d, 0.6);
  }];
  R.pour = [1.1, 22050, (d, r) => {
    const n = noise(d.length);
    for (let i = 0; i < d.length; i++) {
      const t = i / r;
      d[i] = n[i] * Math.min(1, t / 0.05) * Math.min(1, (1.1 - t) / 0.15) * (0.7 + 0.3 * Math.sin(TAU * 13 * t));
    }
    biquad(d, 'bp', 700, 4, r, 1900);
    norm(d, 0.55);
  }];
  function makeImpulse(ctx, dur, decay) {
    const rate = ctx.sampleRate, len = Math.floor(rate * dur);
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  const ORDER = ['click', 'tick', 'wood', 'marimba', 'bell', 'pop', 'kick', 'snare', 'hat', 'clap', 'ohat', 'shaker', 'bass', 'keys', 'pluck',
    'whoosh', 'swish', 'thud', 'coin', 'zap', 'drip', 'paper', 'stepGrass', 'stepSand', 'stepStone', 'stepWood', 'splash', 'boom', 'pad', 'cheer', 'clink', 'pour', 'waves', 'wind', 'deep', 'fry', 'chatter', 'birds', 'cave'];
  const LOOPS = new Set(['waves', 'wind', 'deep', 'fry', 'chatter', 'birds', 'cave']);
  function render(name) {
    if (A.bank[name] || !A.ctx) return;
    const [sec, rate, fn] = R[name];
    const n = Math.ceil(sec * rate);
    const d = new Float32Array(n);
    fn(d, rate);
    const isLoop = LOOPS.has(name);
    const len = isLoop ? Math.floor(4 * rate) : n;
    const b = A.ctx.createBuffer(1, len, rate);
    b.getChannelData(0).set(isLoop ? d.subarray(0, len) : d);
    A.bank[name] = b;
    A.built = ORDER.every((k) => A.bank[k]);
  }
  // Oyunlar kendi seslerini buradan ekler: rec = [saniye, örnekleme hızı, (d, rate) => void]
  // o.root: tamponun MIDI kök notası (note ile çalınacaksa), o.loop: son 0,5 sn'si başına karışan döngü
  A.define = function (name, rec, o) {
    R[name] = rec;
    if (!ORDER.includes(name)) ORDER.push(name);
    if (o && o.root) ROOT[name] = o.root;
    if (o && o.loop) LOOPS.add(name);
  };
  A.dsp = { biquad, norm, noise, fadeEdges, loopR };
  // Açılış ekranı bu işleri parça parça çalıştırır (her biri birkaç ms)
  A.buildTasks = function () {
    if (!A.ctx || A.built) return [];
    return ORDER.filter((k) => !A.bank[k]).map((k) => () => render(k));
  };
  A.buildAll = function () {
    A.buildTasks().forEach((f) => f());
  };

  A.init = function () {
    if (A.ctx) {
      if (A.ctx.state === 'suspended') A.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let ctx;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch (e) {
      try { ctx = new AC(); } catch (e2) { return; }
    }
    A.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    A.muffle = ctx.createBiquadFilter();
    A.muffle.type = 'lowpass';
    A.muffle.frequency.value = 20000;
    A.muffle.Q.value = 0.5;
    A.master = ctx.createGain();
    A.master.gain.value = 0.92;
    A.master.connect(A.muffle);
    A.muffle.connect(comp);
    comp.connect(ctx.destination);
    // müzik → kısma (anons sırasında) → ana çıkış
    A.musicDuck = ctx.createGain();
    A.musicDuck.connect(A.master);
    A.musicBus = ctx.createGain();
    A.musicBus.connect(A.musicDuck);
    A.sfxBus = ctx.createGain();
    A.sfxBus.connect(A.master);
    // ortam ve pişirme sesleri ayrı ayarlanır, anons sırasında biraz kısılır
    A.ambDuck = ctx.createGain();
    A.ambDuck.connect(A.master);
    A.ambBus = ctx.createGain();
    A.ambBus.connect(A.ambDuck);
    A.voiceBus = ctx.createGain();
    A.voiceBus.connect(A.master);
    A.revMusic = ctx.createConvolver();
    A.revMusic.buffer = makeImpulse(ctx, 2.2, 3);
    const rmg = ctx.createGain();
    rmg.gain.value = 0.22;
    A.revMusic.connect(rmg);
    rmg.connect(A.musicBus);
    A.revSfx = ctx.createConvolver();
    A.revSfx.buffer = makeImpulse(ctx, 1.4, 3.2);
    A.revSfxGain = ctx.createGain();
    A.revSfxGain.gain.value = 0.18;
    A.revSfx.connect(A.revSfxGain);
    A.revSfxGain.connect(A.sfxBus);
    const len = ctx.sampleRate * 2;
    const nb = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noiseBuf = nb;
    A.ready = true;
    A.applyVolumes();
    if (ctx.state === 'suspended') ctx.resume();
    // temel arayüz sesleri hemen hazır olsun
    ['click', 'tick', 'wood', 'marimba'].forEach((k) => render(k));
    // açılış ekranı çalışmıyorsa (geliştirici kısayolu) kalan sesler arka planda üretilir
    const bg = () => {
      if (A.built) return;
      const k = ORDER.find((x) => !A.bank[x]);
      if (k) render(k);
      setTimeout(bg, 30);
    };
    setTimeout(bg, 400);
    if (A.Music.pending) {
      const p = A.Music.pending;
      A.Music.pending = null;
      A.Music.play(p);
    }
  };

  A.applyVolumes = function () {
    if (!A.ready) return;
    A.musicBus.gain.value = A.vol.music * 0.55;
    A.sfxBus.gain.value = A.vol.sfx;
    A.ambBus.gain.value = A.vol.amb;
    A.voiceBus.gain.value = A.vol.voice * 1.25;
  };
  // Anons çalarken müzik ve ortam sesi kısılır, bitince yavaşça geri gelir
  A.duckFor = function (secs) {
    if (!A.ready) return;
    const now = A.ctx.currentTime, end = now + Math.max(0.2, secs);
    for (const [n, k] of [[A.musicDuck, 0.38], [A.ambDuck, 0.6]]) {
      n.gain.cancelScheduledValues(now);
      n.gain.setTargetAtTime(k, now, 0.08);
      n.gain.setTargetAtTime(1, end, 0.35);
    }
  };
  A.now = () => (A.ctx ? A.ctx.currentTime : 0);
  A.locked = () => !A.ctx || A.ctx.state !== 'running';
  // Su altı / mağara efektleri
  A.setMuffle = (k) => {
    if (!A.ready) return;
    const f = k > 0 ? U.lerp(20000, 650, Math.min(1, k)) : 20000;
    A.muffle.frequency.setTargetAtTime(f, A.ctx.currentTime, 0.15);
  };
  A.setReverb = (k) => {
    if (!A.ready) return;
    A.revSfxGain.gain.setTargetAtTime(0.18 + 0.5 * U.clamp(k, 0, 1), A.ctx.currentTime, 0.3);
  };

  function dest(o) {
    const bus = o.bus || A.sfxBus;
    if (o.pan && A.ctx.createStereoPanner) {
      const p = A.ctx.createStereoPanner();
      p.pan.value = U.clamp(o.pan, -1, 1);
      p.connect(bus);
      return p;
    }
    return bus;
  }
  function revOf(o) {
    return o.bus && o.bus !== A.sfxBus && o.bus !== A.ambBus ? A.revMusic : A.revSfx;
  }

  // Tampondan çal. o: rate, vol, pan, at, t, dur, rel, rev, bus, note (MIDI; tamponun kök notasına göre)
  const ROOT = { marimba: 72, bell: 84, keys: 60, pluck: 60, bass: 36, pad: 60 };
  A.hit = function (name, o) {
    const b = A.bank[name];
    if (!b || !A.ready) return null;
    o = o || {};
    const ctx = A.ctx;
    const t0 = Math.max(ctx.currentTime, (o.at != null ? o.at : ctx.currentTime) + (o.t || 0));
    const src = ctx.createBufferSource();
    src.buffer = b;
    let rate = o.rate || 1;
    if (o.note != null && ROOT[name] != null) rate *= Math.pow(2, (o.note - ROOT[name]) / 12);
    if (rate !== 1) src.playbackRate.value = rate;
    const g = ctx.createGain();
    const v = Math.max(0.0001, o.vol != null ? o.vol : 0.5);
    if (o.a) {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(v, t0 + o.a);
    } else g.gain.value = v;
    src.connect(g);
    g.connect(dest(o));
    if (o.rev) g.connect(revOf(o));
    if (o.loop) {
      src.loop = true;
      src.start(t0, Math.random() * Math.max(0, b.duration - 0.1));
    } else {
      src.start(t0);
      if (o.dur) {
        const rel = o.rel || 0.08;
        g.gain.setValueAtTime(v, t0 + o.dur);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur + rel);
        src.stop(t0 + o.dur + rel + 0.02);
      }
    }
    return { src, g };
  };

  // Osilatör tabanlı ton (özel durumlar için)
  function env(g, t0, vol, a, d) {
    const v = Math.max(0.0002, vol);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  A.tone = function (o) {
    if (!A.ready) return;
    const ctx = A.ctx;
    const t0 = Math.max(ctx.currentTime, (o.at != null ? o.at : ctx.currentTime) + (o.t || 0));
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, o.f), t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + (o.slide || o.dur));
    let lfo = null;
    if (o.vib) {
      lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = o.vib;
      lg.gain.value = o.vibDepth || 12;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(t0 + o.dur + 0.1);
    }
    const g = ctx.createGain();
    const a = o.a != null ? o.a : 0.005;
    env(g, t0, o.vol != null ? o.vol : 0.25, a, Math.max(0.02, o.dur - a));
    let last = osc;
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(o.lp, t0);
      f.Q.value = o.q || 0.7;
      last.connect(f);
      last = f;
    }
    last.connect(g);
    g.connect(dest(o));
    if (o.rev) g.connect(revOf(o));
    osc.start(t0);
    osc.stop(t0 + o.dur + 0.06);
  };
  A.noise = function (o) {
    if (!A.ready) return;
    const ctx = A.ctx;
    const t0 = Math.max(ctx.currentTime, (o.at != null ? o.at : ctx.currentTime) + (o.t || 0));
    const src = ctx.createBufferSource();
    src.buffer = A.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.ft || 'lowpass';
    f.frequency.setValueAtTime(o.f || 2000, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + o.dur);
    f.Q.value = o.q || 0.8;
    const g = ctx.createGain();
    env(g, t0, o.vol != null ? o.vol : 0.25, o.a != null ? o.a : 0.003, Math.max(0.02, o.dur));
    src.connect(f);
    f.connect(g);
    g.connect(dest(o));
    if (o.rev) g.connect(revOf(o));
    src.start(t0, Math.random() * 1.5);
    src.stop(t0 + o.dur + 0.12);
  };

  // ---------- efekt kütüphanesi ----------
  const H = (o, name, x) => A.hit(name, Object.assign({ pan: o.pan, bus: o.bus }, x));
  const T = (o, x) => A.tone(Object.assign({ pan: o.pan, bus: o.bus }, x));
  const N = (o, x) => A.noise(Object.assign({ pan: o.pan, bus: o.bus }, x));
  const arp = (o, inst, notes, gap, vol, x) => notes.forEach((n, i) => H(o, inst, Object.assign({ note: n, t: i * gap, vol, rev: 1 }, x)));
  const st = (o) => Math.round(Math.log2(o.p || 1) * 12);
  const S = {
    hover: (o) => H(o, 'click', { vol: 0.12, rate: 1.4 }),
    nav: (o) => H(o, 'click', { vol: 0.32, rate: 0.95 + Math.random() * 0.1 }),
    select: (o) => { H(o, 'wood', { vol: 0.32 }); H(o, 'marimba', { note: 79, vol: 0.32, t: 0.02 }); },
    back: (o) => { H(o, 'wood', { vol: 0.28, rate: 0.78 }); H(o, 'marimba', { note: 67, vol: 0.26, t: 0.02 }); },
    confirm: (o) => arp(o, 'marimba', [72, 79, 84], 0.05, 0.3),
    join: (o) => { H(o, 'pop', { vol: 0.45, rate: o.p }); arp(o, 'marimba', [72, 76, 79, 84].map((n) => n + st(o)), 0.055, 0.32); },
    leave: (o) => arp(o, 'marimba', [79, 74, 67], 0.06, 0.28),
    ready: (o) => { H(o, 'bell', { note: 84 + st(o), vol: 0.3, rev: 1 }); H(o, 'bell', { note: 91 + st(o), vol: 0.22, t: 0.07, rev: 1 }); },
    error: (o) => { H(o, 'wood', { vol: 0.35, rate: 0.5 }); H(o, 'wood', { vol: 0.3, rate: 0.45, t: 0.09 }); },
    count: (o) => { H(o, 'wood', { vol: 0.5, rate: 0.9 }); H(o, 'bell', { note: 76, vol: 0.35, rev: 1 }); },
    go: (o) => { H(o, 'kick', { vol: 0.7 }); arp(o, 'bell', [84, 88, 91, 96], 0.03, 0.3); H(o, 'whoosh', { vol: 0.4, rate: 1.3 }); H(o, 'ohat', { vol: 0.3 }); },
    tick: (o) => H(o, 'tick', { vol: 0.28, rate: o.p }),
    flap: (o) => { H(o, 'swish', { vol: 0.42, rate: 0.75 * o.p + Math.random() * 0.08 }); H(o, 'pop', { vol: 0.1, rate: 0.6 * o.p }); },
    coin: (o) => H(o, 'coin', { vol: 0.42, rate: o.p, rev: 1 }),
    gem: (o) => { arp(o, 'bell', [88, 95, 100].map((n) => n + st(o)), 0.045, 0.22); H(o, 'pop', { vol: 0.2, rate: 1.5 }); },
    point: (o) => H(o, 'marimba', { note: 84 + st(o), vol: 0.35, rev: 1 }),
    hit: (o) => { H(o, 'thud', { vol: 0.75, rate: o.p }); H(o, 'snare', { vol: 0.25, rate: 1.4 }); },
    explode: (o) => { H(o, 'boom', { vol: 0.85, rate: o.p * (0.95 + Math.random() * 0.1) }); H(o, 'snare', { vol: 0.3, rate: 0.6 }); },
    bigexplode: (o) => { H(o, 'boom', { vol: 1, rate: 0.75, rev: 1 }); H(o, 'thud', { vol: 0.8, rate: 0.6 }); },
    dash: (o) => H(o, 'whoosh', { vol: 0.5, rate: 1.5 * o.p }),
    whoosh: (o) => H(o, 'whoosh', { vol: 0.42, rate: o.p }),
    swish: (o) => H(o, 'swish', { vol: 0.45, rate: o.p * (0.95 + Math.random() * 0.1) }),
    bump: (o) => { H(o, 'thud', { vol: 0.6, rate: 1.4 * o.p }); H(o, 'wood', { vol: 0.15, rate: 0.6 }); },
    kick: (o) => { H(o, 'thud', { vol: 0.65, rate: 1.7 * o.p }); H(o, 'click', { vol: 0.3, rate: 0.6 }); },
    goal: (o) => { H(o, 'cheer', { vol: 0.75 }); arp(o, 'bell', [72, 76, 79, 84, 88], 0.07, 0.25); H(o, 'kick', { vol: 0.6 }); },
    cheer: (o) => H(o, 'cheer', { vol: 0.55 * (o.v || 1) }),
    whistle: (o) => T(o, { type: 'sine', f: 2350, dur: 0.42, vol: 0.12, vib: 26, vibDepth: 90 }),
    powerup: (o) => { arp(o, 'marimba', [72, 76, 79, 84, 88, 91].map((n) => n + st(o)), 0.04, 0.28); H(o, 'bell', { note: 96, vol: 0.18, t: 0.24, rev: 1 }); },
    die: (o) => { H(o, 'zap', { vol: 0.45, rate: o.p }); H(o, 'thud', { vol: 0.55, rate: 0.8, t: 0.05 }); },
    win: (o) => { arp(o, 'marimba', [72, 76, 79, 84, 79, 84, 88], 0.11, 0.33); H(o, 'bell', { note: 84, vol: 0.3, t: 0.77, rev: 1 }); H(o, 'bell', { note: 91, vol: 0.25, t: 0.8, rev: 1 }); H(o, 'cheer', { vol: 0.5, t: 0.4 }); },
    lose: (o) => arp(o, 'marimba', [67, 66, 65, 64], 0.18, 0.3),
    jump: (o) => H(o, 'pop', { vol: 0.42, rate: 0.62 * o.p }),
    djump: (o) => { H(o, 'pop', { vol: 0.38, rate: 0.95 * o.p }); H(o, 'swish', { vol: 0.25, rate: 1.4 }); },
    land: (o) => H(o, 'stepStone', { vol: 0.45, rate: 0.8 }),
    spring: (o) => T(o, { type: 'sine', f: 200, f2: 900, dur: 0.3, vol: 0.16, vib: 18, vibDepth: 60 }),
    chop: (o) => { H(o, 'wood', { vol: 0.45, rate: 1.5 * o.p }); H(o, 'swish', { vol: 0.15, rate: 2 }); },
    sizzle: (o) => N(o, { ft: 'highpass', f: 5000, dur: 0.25, vol: 0.04, a: 0.05 }),
    ding: (o) => H(o, 'bell', { note: 88 + st(o), vol: 0.38, rev: 1 }),
    buzz: (o) => T(o, { type: 'sawtooth', f: 110, dur: 0.32, vol: 0.1, lp: 900 }),
    pickup: (o) => { H(o, 'pop', { vol: 0.36, rate: 1.15 * o.p }); H(o, 'marimba', { note: 84 + st(o), vol: 0.18 }); },
    drop: (o) => H(o, 'thud', { vol: 0.42, rate: 1.6 * o.p }),
    place: (o) => { H(o, 'thud', { vol: 0.55, rate: 1.05 * o.p }); H(o, 'wood', { vol: 0.18, rate: 0.55 }); },
    break: (o) => { H(o, 'snare', { vol: 0.35, rate: 0.65 * o.p }); H(o, 'stepStone', { vol: 0.5, rate: 0.7 }); },
    dig: (o) => H(o, 'stepSand', { vol: 0.45, rate: 0.8 * o.p }),
    pop: (o) => H(o, 'pop', { vol: 0.4, rate: o.p }),
    slide: (o) => H(o, 'swish', { vol: 0.3, rate: 0.7 * o.p }),
    solved: (o) => { arp(o, 'marimba', [72, 76, 79, 84, 88], 0.06, 0.3); H(o, 'bell', { note: 96, vol: 0.2, t: 0.3, rev: 1 }); },
    correct: (o) => { H(o, 'marimba', { note: 79, vol: 0.35 }); H(o, 'marimba', { note: 86, vol: 0.35, t: 0.09, rev: 1 }); },
    wrong: (o) => { H(o, 'wood', { vol: 0.35, rate: 0.55 }); T(o, { type: 'square', f: 196, dur: 0.22, vol: 0.05, lp: 900, t: 0.03 }); },
    lock: (o) => { H(o, 'click', { vol: 0.35 }); H(o, 'wood', { vol: 0.25, rate: 1.35 }); },
    fuse: (o) => H(o, 'hat', { vol: 0.08, rate: 1.4 }),
    boost: (o) => { H(o, 'whoosh', { vol: 0.5, rate: 0.85 }); H(o, 'zap', { vol: 0.12, rate: 0.5 }); },
    shield: (o) => arp(o, 'bell', [91, 96, 100], 0.05, 0.2),
    fall: (o) => T(o, { type: 'sine', f: 900, f2: 120, dur: 0.75, vol: 0.12 }),
    splash: (o) => H(o, 'splash', { vol: 0.6, rate: o.p }),
    step: (o) => H(o, o.surface === 'sand' ? 'stepSand' : o.surface === 'stone' ? 'stepStone' : o.surface === 'wood' ? 'stepWood' : 'stepGrass', { vol: 0.16 * (o.v || 1), rate: 0.9 + Math.random() * 0.2 }),
    crystal: (o) => arp(o, 'bell', [91, 96, 100].map((n) => n + st(o)), 0.05, 0.22),
    perfect: (o) => H(o, 'bell', { note: 96, vol: 0.12 }),
    miss: (o) => H(o, 'thud', { vol: 0.3, rate: 1.8 }),
    fail: (o) => arp(o, 'marimba', [64, 60], 0.15, 0.3),
    stun: (o) => T(o, { type: 'square', f: 900, f2: 300, dur: 0.25, vol: 0.05, vib: 30, vibDepth: 80, lp: 3000 }),
    door: (o) => { H(o, 'thud', { vol: 0.6, rate: 0.55 }); H(o, 'deep', { vol: 0.35, dur: 0.7, rel: 0.3 }); },
    unlock: (o) => { H(o, 'click', { vol: 0.4 }); H(o, 'click', { vol: 0.4, t: 0.08, rate: 1.3 }); H(o, 'bell', { note: 88, vol: 0.25, t: 0.12, rev: 1 }); },
    chest: (o) => { H(o, 'wood', { vol: 0.4, rate: 0.6 }); H(o, 'coin', { vol: 0.35, t: 0.12 }); arp(o, 'bell', [84, 88, 91, 96], 0.05, 0.18, { t: 0.15 }); },
    letter: (o) => { H(o, 'paper', { vol: 0.5 }); H(o, 'bell', { note: 91, vol: 0.12, t: 0.12, rev: 1 }); },
    potion: (o) => { for (let i = 0; i < 4; i++) H(o, 'pop', { vol: 0.25, rate: 0.8 + i * 0.25 + Math.random() * 0.1, t: i * 0.06 }); H(o, 'bell', { note: 93, vol: 0.15, t: 0.22, rev: 1 }); },
    bubble: (o) => H(o, 'pop', { vol: 0.22, rate: 0.7 + Math.random() * 0.8 }),
    drip: (o) => H(o, 'drip', { vol: 0.25 * (o.v || 1), rate: 0.85 + Math.random() * 0.3, rev: 1 }),
    dive: (o) => { H(o, 'splash', { vol: 0.55, rate: 0.85 }); H(o, 'whoosh', { vol: 0.25, rate: 0.5 }); },
    surface: (o) => { H(o, 'splash', { vol: 0.45, rate: 1.2 }); H(o, 'pop', { vol: 0.2, rate: 0.6 }); },
    page: (o) => H(o, 'paper', { vol: 0.35, rate: 1.2 }),
    card: (o) => H(o, 'swish', { vol: 0.22, rate: 1.6 }),
    logo: (o) => {
      // dört nokta tek tek yanar, rozet oturur, parıltı geçer (açılış animasyonuyla aynı zamanlama)
      [72, 76, 79, 84].forEach((n, i) => { H(o, 'marimba', { note: n, vol: 0.3, t: 0.52 + i * 0.13, rev: 1 }); H(o, 'pop', { vol: 0.12, rate: 1.2 + i * 0.1, t: 0.52 + i * 0.13 }); });
      const t0 = 1.16;
      H(o, 'kick', { vol: 0.55, t: t0 });
      H(o, 'whoosh', { vol: 0.16, rate: 0.7, t: t0 - 0.12 });
      [48, 55, 60, 64, 67].forEach((n) => H(o, 'pad', { note: n + 12, vol: 0.12, t: t0, dur: 2.6, rel: 1, rev: 1 }));
      arp(o, 'bell', [84, 88, 91, 96], 0.07, 0.16, { t: 2.0 });
    },
    sparkle: (o) => arp(o, 'bell', [96, 100, 103, 108].map((n) => n + st(o)), 0.04, 0.12),
    slap: (o) => { H(o, 'thud', { vol: 0.85 * (o.v || 1), rate: 0.9 * o.p }); H(o, 'clap', { vol: 0.45 * (o.v || 1), rate: 1.1 * o.p }); H(o, 'snare', { vol: 0.18, rate: 1.6 }); },
    clink: (o) => H(o, 'clink', { vol: 0.32 * (o.v || 1), rate: o.p * (0.95 + Math.random() * 0.1) }),
    pour: (o) => H(o, 'pour', { vol: 0.4, rate: o.p }),
    chime: (o) => { H(o, 'bell', { note: 88, vol: 0.28, rev: 1 }); H(o, 'bell', { note: 84, vol: 0.28, t: 0.22, rev: 1 }); },
    grumble: (o) => { T(o, { type: 'sawtooth', f: 170 * o.p, f2: 105 * o.p, dur: 0.38, vol: 0.07, lp: 700, vib: 9, vibDepth: 14 }); T(o, { type: 'sawtooth', f: 140 * o.p, f2: 95 * o.p, dur: 0.3, vol: 0.05, lp: 600, t: 0.18 }); },
    // mutfak
    tap: (o) => { H(o, 'click', { vol: 0.32, rate: 1.15 * (o.p || 1) }); H(o, 'wood', { vol: 0.12, rate: 1.6 }); },
    doorbell: (o) => { H(o, 'bell', { note: 91, vol: 0.3, rev: 1 }); H(o, 'bell', { note: 86, vol: 0.3, t: 0.26, rev: 1 }); },
    orderbell: (o) => { H(o, 'bell', { note: 100, vol: 0.34, rev: 1 }); H(o, 'bell', { note: 100, vol: 0.26, t: 0.13, rev: 1 }); },
    spray: (o) => { N(o, { ft: 'highpass', f: 3200, dur: 0.16, vol: 0.16, a: 0.01 }); N(o, { ft: 'highpass', f: 3600, dur: 0.14, vol: 0.13, a: 0.01, t: 0.2 }); H(o, 'click', { vol: 0.18, rate: 0.7 }); },
    wipe: (o) => { N(o, { ft: 'bandpass', f: 1400 * (o.p || 1), f2: 2300 * (o.p || 1), dur: 0.16, vol: 0.07, q: 1.6, a: 0.02 }); H(o, 'swish', { vol: 0.12, rate: 0.6 }); },
    squeak: (o) => T(o, { type: 'sine', f: 1700, f2: 2400, dur: 0.12, vol: 0.06, vib: 40, vibDepth: 120 }),
    truck: (o) => { T(o, { type: 'sawtooth', f: 62, f2: 48, dur: 0.9, vol: 0.06, lp: 320, a: 0.15 }); T(o, { type: 'square', f: 523, dur: 0.12, vol: 0.05, lp: 1800, t: 0.5 }); T(o, { type: 'square', f: 523, dur: 0.16, vol: 0.05, lp: 1800, t: 0.68 }); },
    robot: (o) => { T(o, { type: 'square', f: 880, dur: 0.06, vol: 0.05, lp: 2400 }); T(o, { type: 'square', f: 1320, dur: 0.06, vol: 0.05, lp: 2400, t: 0.08 }); T(o, { type: 'square', f: 1760, dur: 0.08, vol: 0.04, lp: 2600, t: 0.16 }); },
    register: (o) => { H(o, 'click', { vol: 0.3, rate: 0.9 }); H(o, 'coin', { vol: 0.32, rate: 1.1 * (o.p || 1), t: 0.05 }); H(o, 'bell', { note: 96, vol: 0.16, t: 0.08, rev: 1 }); },
    snip: (o) => { H(o, 'click', { vol: 0.5, rate: 1.3 }); H(o, 'swish', { vol: 0.35, rate: 1.8 }); H(o, 'click', { vol: 0.35, rate: 1.6, t: 0.05 }); },
    drum: (o) => H(o, 'snare', { vol: 0.16 + 0.08 * ((o.p || 1) - 1), rate: 1.1 }),
    fanfare: (o) => { arp(o, 'bell', [72, 76, 79, 84], 0.09, 0.28); H(o, 'bell', { note: 88, vol: 0.3, t: 0.4, rev: 1 }); H(o, 'bell', { note: 91, vol: 0.26, t: 0.4, rev: 1 }); H(o, 'kick', { vol: 0.5, t: 0.4 }); },
    stink: (o) => { T(o, { type: 'sawtooth', f: 150, f2: 90, dur: 0.5, vol: 0.06, lp: 600, vib: 7, vibDepth: 18 }); },
    yum: (o) => { H(o, 'marimba', { note: 76 + st(o), vol: 0.28 }); H(o, 'marimba', { note: 83 + st(o), vol: 0.28, t: 0.1, rev: 1 }); H(o, 'pop', { vol: 0.15, rate: 1.3, t: 0.1 }); },
    sizzleIn: (o) => { H(o, 'fry', { vol: 0.25, dur: 0.6, rel: 0.25 }); H(o, 'thud', { vol: 0.3, rate: 1.4 }); },
    wash: (o) => { H(o, 'splash', { vol: 0.22, rate: 1.7 }); H(o, 'drip', { vol: 0.2, t: 0.12, rate: 1.2 }); },
    cash: (o) => { H(o, 'coin', { vol: 0.4 }); H(o, 'coin', { vol: 0.35, t: 0.07, rate: 1.2 }); H(o, 'coin', { vol: 0.3, t: 0.14, rate: 1.4 }); H(o, 'bell', { note: 96, vol: 0.15, t: 0.18, rev: 1 }); },
    combo: (o) => { H(o, 'bell', { note: 84 + st(o), vol: 0.26, rev: 1 }); H(o, 'pop', { vol: 0.2, rate: 1 + (o.st || 0) * 0.05 }); },
    thump: (o) => { H(o, 'kick', { vol: 0.5 * (o.v || 1), rate: o.p }); H(o, 'thud', { vol: 0.35, rate: 1.3 * o.p }); },
    poof: (o) => { H(o, 'whoosh', { vol: 0.3, rate: 1.6 }); H(o, 'pop', { vol: 0.3, rate: 0.7 }); },
    // çakmak: çark sürtünmesi ve kısa alev
    flick: (o) => { H(o, 'click', { vol: 0.35, rate: 1.5 }); N(o, { ft: 'bandpass', f: 3000, dur: 0.07, vol: 0.09, q: 2, t: 0.02 }); N(o, { ft: 'lowpass', f: 900, dur: 0.35, vol: 0.05, a: 0.05, t: 0.08 }); },
    // yavaş nefes verme
    exhale: (o) => N(o, { ft: 'bandpass', f: 700, f2: 420, dur: 1.1, vol: 0.06, q: 0.8, a: 0.25 }),
  };
  A.sfx = S;

  A.play = function (name, opts) {
    if (!A.ready) return;
    const o = Object.assign({ p: 1 }, opts || {});
    // cat: 'amb' pişirme ve ortam seslerini kendi ses ayarına gönderir
    if (o.cat === 'amb') o.bus = A.ambBus;
    const now = A.ctx.currentTime;
    const gap = o.gap != null ? o.gap : 0.03;
    const key = name + (o.key || '');
    if (A.last[key] && now - A.last[key] < gap) return;
    A.last[key] = now;
    const fn = S[name];
    if (fn) {
      try { fn(o); } catch (e) { console.warn('ses hatası', name, e); }
    }
  };

  // Ortam döngüleri: ad → {src, g}
  const amb = {};
  A.ambient = function (name, vol, fade) {
    if (!A.ready || !A.bank[name]) return;
    let a = amb[name];
    const now = A.ctx.currentTime;
    if (!a && vol > 0.001) {
      a = amb[name] = A.hit(name, { loop: true, vol: 0.0001, bus: A.ambBus });
      if (!a) return;
    }
    if (!a) return;
    a.g.gain.cancelScheduledValues(now);
    a.g.gain.setTargetAtTime(Math.max(0.0001, vol), now, fade || 0.4);
  };
  A.stopAmbient = function () {
    for (const k in amb) {
      const a = amb[k];
      try {
        a.g.gain.setTargetAtTime(0.0001, A.ctx.currentTime, 0.2);
        a.src.stop(A.ctx.currentTime + 1);
      } catch (e) { /* zaten durdu */ }
      delete amb[k];
    }
  };

  // ---------- müzik enstrümanları ----------
  A.inst = {
    kick(t, v, bus) { A.hit('kick', { at: t, vol: v, bus }); },
    snare(t, v, bus) { A.hit('snare', { at: t, vol: v * 1.2, bus, rev: 1 }); },
    clap(t, v, bus) { A.hit('clap', { at: t, vol: v * 1.2, bus, rev: 1 }); },
    hat(t, v, bus, open) { A.hit(open ? 'ohat' : 'hat', { at: t, vol: v * 1.6, bus }); },
    shaker(t, v, bus) { A.hit('shaker', { at: t, vol: v, bus }); },
    bass(t, n, dur, v, bus) { A.hit('bass', { at: t, note: n, vol: v * 1.5, dur: Math.max(0.08, dur), rel: 0.06, bus }); },
    pluck(t, n, dur, v, bus) { A.hit('pluck', { at: t, note: n, vol: v * 3, dur: Math.max(0.1, dur * 1.4), rel: 0.15, bus, rev: 1 }); },
    keys(t, n, dur, v, bus) { A.hit('keys', { at: t, note: n, vol: v * 3, dur: Math.max(0.1, dur), rel: 0.2, bus, rev: 1 }); },
    marimba(t, n, dur, v, bus) { A.hit('marimba', { at: t, note: n, vol: v * 3, bus, rev: 1 }); },
    bell(t, n, dur, v, bus) { A.hit('bell', { at: t, note: n, vol: v * 2.6, dur: Math.max(0.2, dur), rel: 0.4, bus, rev: 1 }); },
    pad(t, notes, dur, v, bus) { notes.forEach((n) => A.hit('pad', { at: t, note: n, vol: v * 9, dur: Math.max(0.3, Math.min(2.6, dur)), rel: 0.5, bus, rev: 1 })); },
  };

  // ---------- müzik stilleri ----------
  // chords: [bas notası, [akor notaları]] ; desenler 16'lık adımlar
  const STY = {
    menu: {
      bpm: 92, swing: 0.1, lead: 'marimba', comp: 'keys', pad: 0.5, vol: 0.9, seed: 11,
      chords: [[36, [60, 64, 67, 71]], [33, [57, 60, 64, 67]], [29, [57, 60, 65, 69]], [31, [55, 59, 62, 67]]],
      kick: 'x.......x.....x.', snare: '....x.......x...', hat: '..x...x...x...x.', shaker: 'x.xxx.xxx.xxx.xx', bass: 'x.....x...x.....', comp: '..x...x...x..x..',
      rhythm: ['x..x..x.x.......', 'x.x...x.x..x....'],
    },
    upbeat: {
      bpm: 118, lead: 'pluck', comp: 'keys', pad: 0.3, vol: 0.85, seed: 23,
      chords: [[31, [55, 59, 62, 67]], [28, [55, 59, 64, 67]], [24, [55, 60, 64, 67]], [26, [54, 57, 62, 66]]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xo', shaker: '', bass: 'x..x..x.x..x..x.', comp: '..x...x...x...x.',
      rhythm: ['x.x..x..x.x.....', 'x..x.x..x...x...'],
    },
    action: {
      bpm: 132, lead: 'pluck', comp: 'keys', pad: 0.25, vol: 0.85, seed: 37,
      chords: [[33, [57, 60, 64]], [29, [53, 57, 60]], [36, [55, 60, 64]], [31, [55, 59, 62]]],
      kick: 'x..x..x...x..x..', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', shaker: '', bass: 'x.xx.xx.x.xx.xx.', comp: 'x..x..x...x..x..',
      rhythm: ['x.x.x..xx.x.....', 'x..x..x.x.x.x...'],
    },
    tension: {
      bpm: 126, lead: 'keys', comp: 'pluck', pad: 0.5, vol: 0.8, seed: 41,
      chords: [[36, [60, 63, 67]], [32, [56, 60, 63]], [39, [58, 63, 67]], [34, [58, 62, 65]]],
      kick: 'x...x...x...x...', snare: '....x.......x..x', hat: '.x.x.x.x.x.x.x.x', shaker: '', bass: 'xx.xx.xx.x.xx.x.', comp: 'x.x.x.x.x.x.x.x.',
      rhythm: ['x...x.x.x...x...', 'x.x.x...x..x....'],
    },
    quiz: {
      bpm: 108, lead: 'marimba', comp: 'keys', pad: 0.3, vol: 0.8, seed: 53,
      chords: [[29, [57, 60, 65]], [26, [57, 62, 65]], [34, [58, 62, 65]], [24, [55, 60, 64]]],
      kick: 'x.....x...x.....', snare: '....x.......x...', hat: '..x...x...x...x.', shaker: 'xxxxxxxxxxxxxxxx', bass: 'x...x.x.x...x.x.', comp: '..x...x...x...x.',
      rhythm: ['x..x..x...x.....', 'x.x.x.....x.x...'],
    },
    kitchen: {
      bpm: 116, swing: 0.18, lead: 'marimba', comp: 'keys', pad: 0.2, vol: 0.85, seed: 67,
      chords: [[26, [54, 57, 62]], [31, [55, 59, 62]], [33, [57, 61, 64]], [26, [54, 57, 62]]],
      kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', shaker: '', bass: 'x...x...x...x.x.', comp: '..x..x....x..x..',
      rhythm: ['x.xx..x.x.x.....', 'x..x.x.xx.......'],
    },
    chill: {
      bpm: 84, swing: 0.12, lead: 'bell', comp: 'keys', pad: 0.8, vol: 0.85, seed: 71,
      chords: [[28, [55, 59, 62, 64]], [24, [55, 59, 60, 64]], [31, [55, 59, 62, 67]], [26, [54, 57, 62, 66]]],
      kick: 'x.......x.......', snare: '........x.......', hat: '..x...x...x...x.', shaker: '', bass: 'x.......x...x...', comp: 'x.......x.......',
      rhythm: ['x...x.....x.....', 'x.....x...x.x...'],
    },
    adventure: {
      bpm: 100, swing: 0.08, lead: 'marimba', comp: 'pluck', pad: 0.6, vol: 0.85, seed: 83,
      chords: [[29, [57, 60, 65]], [36, [55, 60, 64]], [33, [57, 60, 64]], [34, [58, 62, 65]]],
      kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', shaker: '', bass: 'x..x....x..x....', comp: 'x.x.x.x.x.x.x.x.',
      rhythm: ['x.x.x...x..x....', 'x...x.x.x.x.....'],
    },
    night: {
      bpm: 76, swing: 0.1, lead: 'bell', comp: 'keys', pad: 1, vol: 0.75, seed: 97,
      chords: [[33, [57, 60, 64, 67]], [29, [57, 60, 65, 69]], [31, [55, 59, 62, 67]], [28, [55, 59, 64, 67]]],
      kick: '', snare: '', hat: '....x.......x...', shaker: '', bass: 'x...............', comp: 'x.......x.......',
      rhythm: ['x.......x.....x.', 'x...x...........'],
    },
  };
  A.styles = STY;

  // Motif tabanlı melodi üretici: 8 ölçülük bir cümle, ilk motif akorlara göre tekrar edilir
  function genMelody(st) {
    const rnd = U.rng(st.seed || 1);
    const bars = st.chords.length * 2;
    const out = [];
    const motif = (rh) => {
      const m = [];
      let idx = 2 + Math.floor(rnd() * 2);
      for (let s = 0; s < 16; s++) {
        if (rh[s] !== 'x') continue;
        const r = rnd();
        idx += r < 0.4 ? 1 : r < 0.75 ? -1 : r < 0.88 ? 2 : -2;
        idx = U.clamp(idx, 0, 6);
        let len = 1;
        while (s + len < 16 && rh[s + len] === '.' && len < 4) len++;
        m.push({ s, idx, len });
      }
      return m;
    };
    const mA = motif(st.rhythm[0]), mB = motif(st.rhythm[1] || st.rhythm[0]);
    for (let b = 0; b < bars; b++) {
      const ch = st.chords[b % st.chords.length][1];
      const tones = ch.slice().sort((x, y) => x - y);
      const pool = tones.map((n) => n + 12).concat(tones.map((n) => n + 24)).slice(0, 7);
      const m = b % 4 === 3 ? mB : mA;
      if (b === bars - 1) {
        out.push({ bar: b, s: 0, n: pool[0], len: 8 });
        continue;
      }
      for (const e of m) out.push({ bar: b, s: e.s, n: pool[U.clamp(e.idx, 0, pool.length - 1)], len: e.len });
    }
    return { bars, ev: out };
  }

  const M = (A.Music = { name: null, style: null, gain: null, step: 0, next: 0, timer: null, pending: null, mel: null });
  M.play = function (name) {
    if (!A.ready) {
      M.pending = name;
      return;
    }
    if (M.name === name) return;
    M.stop(0.8);
    const st = STY[name];
    if (!st) return;
    const ctx = A.ctx;
    M.name = name;
    M.style = st;
    M.mel = genMelody(st);
    M.step = 0;
    M.next = ctx.currentTime + 0.15;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.2);
    g.connect(A.musicBus);
    M.gain = g;
    M.timer = setInterval(M.tick, 30);
  };
  M.tick = function () {
    const st = M.style;
    if (!st || !A.ready || !A.built) return;
    const ctx = A.ctx;
    if (M.next < ctx.currentTime - 0.1) M.next = ctx.currentTime + 0.05;
    const spb = 60 / st.bpm / 4;
    while (M.next < ctx.currentTime + 0.22) {
      M.schedule(M.step, M.next, spb);
      let dur = spb;
      if (st.swing) dur = spb * (M.step % 2 === 0 ? 1 + st.swing : 1 - st.swing);
      M.next += dur;
      M.step++;
    }
  };
  M.schedule = function (step, t, spb) {
    const st = M.style, bus = M.gain;
    if (!bus) return;
    const s = step % 16, bar = Math.floor(step / 16);
    const ch = st.chords[bar % st.chords.length];
    const I = A.inst, v = st.vol || 1;
    const intro = bar < 2;
    const sec = Math.floor(bar / 8) % 2; // 0: A bölümü, 1: B bölümü
    if (st.kick[s] === 'x' && !intro) I.kick(t, 0.55 * v, bus);
    if (st.snare[s] === 'x' && !intro) (sec ? I.clap : I.snare)(t, 0.22 * v, bus);
    if (st.hat[s] === 'x') I.hat(t, 0.07 * v, bus);
    else if (st.hat[s] === 'o') I.hat(t, 0.06 * v, bus, true);
    if (st.shaker && st.shaker[s] === 'x' && !intro) I.shaker(t, 0.12 * v * (s % 4 === 2 ? 1.3 : 0.8), bus);
    if (st.bass[s] === 'x') {
      const alt = s >= 8 && st.bass.indexOf('x', 8) === s && sec ? 7 : 0;
      I.bass(t, ch[0] + alt, spb * 1.7, 0.2 * v, bus);
    }
    if (st.comp && st.comp[s] === 'x' && !intro) {
      const notes = ch[1].slice(0, 3);
      for (let i = 0; i < notes.length; i++) I[st.comp === 'pluck' || st.comp === 'keys' ? st.comp : 'keys'](t + i * 0.008, notes[i], spb * 1.5, 0.022 * v, bus);
    }
    if (s === 0 && st.pad) I.pad(t, ch[1].slice(0, 3), spb * 16, 0.012 * st.pad * v, bus);
    // melodi: A bölümünde tam, B bölümünde yarı yoğunlukta ve bir oktav yukarıda
    if (!intro && M.mel) {
      const mb = bar % M.mel.bars;
      for (const e of M.mel.ev) {
        if (e.bar === mb && e.s === s) {
          if (sec && e.len < 2 && (s % 4) !== 0) continue;
          const n = e.n + (sec ? 12 : 0);
          const fn = I[st.lead] || I.marimba;
          fn(t, n, spb * e.len, (st.lead === 'bell' ? 0.05 : 0.06) * v, bus);
        }
      }
    }
    if (bar % 8 === 7 && s >= 12 && !intro && st.snare) I.snare(t, 0.12 * v * (s - 11) * 0.5, bus);
  };
  M.stop = function (fade) {
    if (M.timer) {
      clearInterval(M.timer);
      M.timer = null;
    }
    if (M.gain && A.ready) {
      const g = M.gain, now = A.ctx.currentTime, f = fade || 0.5;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0002, g.gain.value), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + f);
      setTimeout(() => { try { g.disconnect(); } catch (e) { /* zaten ayrık */ } }, f * 1000 + 600);
    }
    M.gain = null;
    M.name = null;
    M.style = null;
  };
  M.duck = function (on) {
    if (!A.ready) return;
    const target = A.vol.music * 0.55 * (on ? 0.3 : 1);
    A.musicBus.gain.setTargetAtTime(target, A.ctx.currentTime, 0.12);
  };
})();
