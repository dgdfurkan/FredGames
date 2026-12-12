/* Fred Party - kameradan QR okuyucu (telefon kolu sayfası için).
   Tarayıcıda BarcodeDetector varsa onu kullanır; yoksa (iPhone) aşağıdaki çözücü çalışır.
   Çözücü: uyarlamalı eşikleme, bulucu desen arama, perspektif örnekleme, biçim bilgisi,
   Reed-Solomon hata düzeltme ve bayt / sayı / harf-rakam kiplerini okuma. Sürüm 1-10. */
(function () {
  'use strict';

  // ---------------------------------------------------------------
  // GF(256) ve Reed-Solomon
  // ---------------------------------------------------------------
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 256) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  const div = (a, b) => (a ? EXP[(LOG[a] + 255 - LOG[b]) % 255] : 0);
  const inv = (a) => EXP[255 - LOG[a]];
  // en yüksek dereceli katsayı başta (QR bayt sırası)
  function evalHi(msg, x) {
    let y = 0;
    for (let i = 0; i < msg.length; i++) y = mul(y, x) ^ msg[i];
    return y;
  }
  // en düşük dereceli katsayı başta
  function evalLo(p, x) {
    let y = 0;
    for (let i = p.length - 1; i >= 0; i--) y = mul(y, x) ^ p[i];
    return y;
  }
  // Yerinde düzeltir; düzeltilemezse false
  function rsCorrect(msg, nsym) {
    const S = new Array(nsym);
    let bad = false;
    for (let j = 0; j < nsym; j++) {
      S[j] = evalHi(msg, EXP[j]);
      if (S[j]) bad = true;
    }
    if (!bad) return true;
    // Berlekamp-Massey
    let C = [1], B = [1], L = 0, m = 1, b = 1;
    for (let n = 0; n < nsym; n++) {
      let d = S[n];
      for (let i = 1; i <= L; i++) d ^= mul(C[i] || 0, S[n - i]);
      if (!d) { m++; continue; }
      const coef = div(d, b);
      const T = C.slice();
      for (let i = 0; i < B.length; i++) {
        const k = i + m;
        while (C.length <= k) C.push(0);
        C[k] ^= mul(coef, B[i]);
      }
      if (2 * L <= n) {
        L = n + 1 - L;
        B = T;
        b = d;
        m = 1;
      } else m++;
    }
    if (2 * L > nsym) return false;
    // Chien: hata yerleri
    const n = msg.length, pos = [];
    for (let i = 0; i < n; i++) if (evalLo(C, EXP[(255 - i) % 255]) === 0) pos.push(i);
    if (pos.length !== L) return false;
    // Forney (ilk kök α^0)
    const om = new Array(nsym).fill(0);
    for (let i = 0; i < nsym; i++) for (let j = 0; j < C.length && i + j < nsym; j++) om[i + j] ^= mul(S[i], C[j]);
    const dC = [];
    for (let i = 1; i < C.length; i += 2) { dC[i - 1] = C[i]; dC[i] = 0; }
    for (const i of pos) {
      const X = EXP[i], Xi = inv(X);
      const den = evalLo(dC, Xi);
      if (!den) return false;
      msg[n - 1 - i] ^= mul(X, div(evalLo(om, Xi), den));
    }
    for (let j = 0; j < nsym; j++) if (evalHi(msg, EXP[j])) return false;
    return true;
  }

  // ---------------------------------------------------------------
  // QR yapısı (sürüm 1-10)
  // ---------------------------------------------------------------
  // [L, M, Q, H] sırasıyla blok başına ECC ve blok sayısı
  const ECC = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28],
  ];
  const NBLK = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8],
  ];
  const ECL_OF_BITS = [1, 0, 3, 2]; // biçim bitleri -> L M Q H indeksi
  function rawModules(ver) {
    let r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const na = Math.floor(ver / 7) + 2;
      r -= (25 * na - 10) * na - 55;
      if (ver >= 7) r -= 36;
    }
    return r;
  }
  function alignPos(ver, size) {
    if (ver === 1) return [];
    const na = Math.floor(ver / 7) + 2;
    const step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
    const r = [6];
    for (let p = size - 7; r.length < na; p -= step) r.splice(1, 0, p);
    return r;
  }
  const FORMATS = [];
  for (let d = 0; d < 32; d++) {
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    FORMATS.push(((d << 10) | r) ^ 0x5412);
  }
  const popcnt = (v) => { let c = 0; while (v) { v &= v - 1; c++; } return c; };
  const MASKS = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const fnCache = {};
  function fnMap(ver) {
    if (fnCache[ver]) return fnCache[ver];
    const size = ver * 4 + 17, fn = new Uint8Array(size * size);
    const set = (x, y) => { if (x >= 0 && y >= 0 && x < size && y < size) fn[y * size + x] = 1; };
    for (let i = 0; i < size; i++) { set(6, i); set(i, 6); }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) set(cx + dx, cy + dy);
    const ap = alignPos(ver, size), na = ap.length;
    for (let i = 0; i < na; i++) {
      for (let j = 0; j < na; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ap[i] + dx, ap[j] + dy);
      }
    }
    for (let i = 0; i <= 8; i++) { set(8, i); set(i, 8); }
    for (let i = 0; i < 8; i++) { set(size - 1 - i, 8); set(8, size - 1 - i); }
    if (ver >= 7) for (let i = 0; i < 18; i++) { set(size - 11 + (i % 3), Math.floor(i / 3)); set(Math.floor(i / 3), size - 11 + (i % 3)); }
    return (fnCache[ver] = fn);
  }

  // get(x, y) -> 1 koyu. Başarılıysa metin, değilse null.
  function decodeGrid(size, get) {
    const ver = (size - 17) / 4;
    if (ver < 1 || ver > 10 || ver !== Math.floor(ver)) return null;
    // biçim bilgisi: iki kopyadan en yakın geçerli değer
    let f1 = 0, f2 = 0;
    for (let i = 0; i <= 5; i++) f1 |= get(8, i) << i;
    f1 |= get(8, 7) << 6;
    f1 |= get(8, 8) << 7;
    f1 |= get(7, 8) << 8;
    for (let i = 9; i < 15; i++) f1 |= get(14 - i, 8) << i;
    for (let i = 0; i < 8; i++) f2 |= get(size - 1 - i, 8) << i;
    for (let i = 8; i < 15; i++) f2 |= get(8, size - 15 + i) << i;
    let best = -1, bd = 99;
    for (let d = 0; d < 32; d++) {
      const e = Math.min(popcnt(f1 ^ FORMATS[d]), popcnt(f2 ^ FORMATS[d]));
      if (e < bd) { bd = e; best = d; }
    }
    if (bd > 3) return null;
    const ecl = ECL_OF_BITS[best >> 3], mask = MASKS[best & 7];
    // veri bitleri
    const fn = fnMap(ver), total = Math.floor(rawModules(ver) / 8);
    const words = new Uint8Array(total);
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let v = 0; v < size; v++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
          if (fn[y * size + x] || bi >= total * 8) continue;
          let bit = get(x, y);
          if (mask(x, y)) bit ^= 1;
          if (bit) words[bi >>> 3] |= 0x80 >>> (bi & 7);
          bi++;
        }
      }
    }
    // blokları ayır ve düzelt
    const nb = NBLK[ecl][ver], el = ECC[ecl][ver];
    const nShort = nb - (total % nb), shortLen = Math.floor(total / nb);
    const blocks = [];
    for (let i = 0; i < nb; i++) blocks.push(new Uint8Array(shortLen + 1));
    let k = 0;
    for (let i = 0; i <= shortLen; i++) {
      for (let j = 0; j < nb; j++) {
        if (i === shortLen - el && j < nShort) continue;
        blocks[j][i] = words[k++];
      }
    }
    const data = [];
    for (let j = 0; j < nb; j++) {
      let blk = blocks[j];
      if (j < nShort) blk = Uint8Array.from([...blk.subarray(0, shortLen - el), ...blk.subarray(shortLen - el + 1)]);
      if (!rsCorrect(blk, el)) return null;
      for (let i = 0; i < blk.length - el; i++) data.push(blk[i]);
    }
    return parseData(data, ver);
  }

  const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  function parseData(data, ver) {
    let p = 0;
    const n = data.length * 8;
    const read = (c) => {
      let v = 0;
      for (let i = 0; i < c; i++, p++) v = (v << 1) | ((data[p >>> 3] >>> (7 - (p & 7))) & 1);
      return v;
    };
    const bytes = [];
    let text = '';
    const flush = () => {
      if (!bytes.length) return;
      try { text += new TextDecoder('utf-8', { fatal: false }).decode(Uint8Array.from(bytes)); } catch (e) { text += String.fromCharCode(...bytes); }
      bytes.length = 0;
    };
    while (p + 4 <= n) {
      const mode = read(4);
      if (mode === 0) break;
      if (mode === 4) {
        let c = read(ver < 10 ? 8 : 16);
        if (p + c * 8 > n) return null;
        while (c--) bytes.push(read(8));
      } else if (mode === 2) {
        flush();
        let c = read(ver < 10 ? 9 : 11);
        while (c >= 2) { const v = read(11); text += ALNUM[Math.floor(v / 45)] + ALNUM[v % 45]; c -= 2; }
        if (c) text += ALNUM[read(6)];
      } else if (mode === 1) {
        flush();
        let c = read(ver < 10 ? 10 : 12);
        while (c >= 3) { text += String(read(10)).padStart(3, '0'); c -= 3; }
        if (c === 2) text += String(read(7)).padStart(2, '0');
        else if (c === 1) text += String(read(4));
      } else if (mode === 7) {
        read(8); // ECI: UTF-8 varsayılır
      } else return null;
    }
    flush();
    return text || null;
  }

  // ---------------------------------------------------------------
  // Görüntü işleme
  // ---------------------------------------------------------------
  function binarize(gray, w, h) {
    const B = 8, bw = Math.ceil(w / B), bh = Math.ceil(h / B);
    const avg = new Float32Array(bw * bh);
    for (let by = 0; by < bh; by++) {
      for (let bx = 0; bx < bw; bx++) {
        let mn = 255, mx = 0, sum = 0, cnt = 0;
        const y1 = Math.min(h, by * B + B), x1 = Math.min(w, bx * B + B);
        for (let y = by * B; y < y1; y++) {
          for (let x = bx * B, o = y * w + x; x < x1; x++, o++) {
            const v = gray[o];
            sum += v; cnt++;
            if (v < mn) mn = v;
            if (v > mx) mx = v;
          }
        }
        let a = sum / cnt;
        if (mx - mn <= 24) {
          // düz alan: koyu sayılmasın diye eşiği düşük tut
          a = mn / 2;
          if (by > 0 && bx > 0) {
            const nb = (avg[(by - 1) * bw + bx] + 2 * avg[by * bw + bx - 1] + avg[(by - 1) * bw + bx - 1]) / 4;
            if (mn < nb) a = nb;
          }
        }
        avg[by * bw + bx] = a;
      }
    }
    const out = new Uint8Array(w * h);
    for (let by = 0; by < bh; by++) {
      for (let bx = 0; bx < bw; bx++) {
        let s = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const yy = Math.min(bh - 1, Math.max(0, by + dy));
          for (let dx = -2; dx <= 2; dx++) s += avg[yy * bw + Math.min(bw - 1, Math.max(0, bx + dx))];
        }
        const t = s / 25;
        const y1 = Math.min(h, by * B + B), x1 = Math.min(w, bx * B + B);
        for (let y = by * B; y < y1; y++) for (let x = bx * B, o = y * w + x; x < x1; x++, o++) out[o] = gray[o] <= t ? 1 : 0;
      }
    }
    return out;
  }

  function ratioOK(st) {
    const tot = st[0] + st[1] + st[2] + st[3] + st[4];
    if (tot < 7) return false;
    const m = tot / 7, v = m * 0.6;
    return Math.abs(m - st[0]) < v && Math.abs(m - st[1]) < v && Math.abs(3 * m - st[2]) < 3 * v && Math.abs(m - st[3]) < v && Math.abs(m - st[4]) < v;
  }

  function findFinders(bm, w, h) {
    const at = (x, y) => bm[y * w + x];
    // bir doğru boyunca merkezden iki yana 1:1:3:1:1 sayımı
    function cross(cx, cy, dx, dy, maxC, origTot) {
      const st = [0, 0, 0, 0, 0];
      let x = cx, y = cy;
      const ok = () => x >= 0 && y >= 0 && x < w && y < h;
      while (ok() && at(x, y)) { st[2]++; x -= dx; y -= dy; }
      if (!ok()) return null;
      while (ok() && !at(x, y) && st[1] <= maxC) { st[1]++; x -= dx; y -= dy; }
      if (!ok() || st[1] > maxC) return null;
      while (ok() && at(x, y) && st[0] <= maxC) { st[0]++; x -= dx; y -= dy; }
      if (st[0] > maxC) return null;
      x = cx + dx; y = cy + dy;
      while (ok() && at(x, y)) { st[2]++; x += dx; y += dy; }
      if (!ok()) return null;
      while (ok() && !at(x, y) && st[3] <= maxC) { st[3]++; x += dx; y += dy; }
      if (!ok() || st[3] > maxC) return null;
      while (ok() && at(x, y) && st[4] <= maxC) { st[4]++; x += dx; y += dy; }
      if (st[4] > maxC) return null;
      const tot = st[0] + st[1] + st[2] + st[3] + st[4];
      if (origTot && 5 * Math.abs(tot - origTot) >= 2 * origTot) return null;
      if (!ratioOK(st)) return null;
      // merkez: koyu orta şeridin ortası
      const end = dx ? x : y;
      const c = end - (st[4] + st[3]) * (dx || dy) - (st[2] / 2) * (dx || dy);
      return { c, tot };
    }
    const cands = [];
    function handle(st, y, xEnd) {
      const tot = st[0] + st[1] + st[2] + st[3] + st[4];
      let cx = xEnd - st[4] - st[3] - st[2] / 2;
      const v = cross(Math.floor(cx), y, 0, 1, st[2], tot);
      if (!v) return;
      const cy = v.c;
      const hz = cross(Math.floor(cx), Math.floor(cy), 1, 0, st[2], tot);
      if (!hz) return;
      cx = hz.c;
      const ms = (v.tot + hz.tot) / 14;
      for (const c of cands) {
        if (Math.abs(c.x - cx) <= ms * 1.5 && Math.abs(c.y - cy) <= ms * 1.5 && Math.abs(c.ms - ms) <= Math.max(1, c.ms * 0.5)) {
          const n = c.n + 1;
          c.x = (c.x * c.n + cx) / n;
          c.y = (c.y * c.n + cy) / n;
          c.ms = (c.ms * c.n + ms) / n;
          c.n = n;
          return;
        }
      }
      cands.push({ x: cx, y: cy, ms, n: 1 });
    }
    for (let y = 0; y < h; y++) {
      const st = [0, 0, 0, 0, 0];
      let cur = 0;
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if (bm[row + x]) {
          if (cur === 1 || cur === 3) cur++;
          st[cur]++;
        } else if (cur === 0) {
          if (st[0]) { cur = 1; st[1]++; }
        } else if (cur === 2) {
          cur = 3; st[3]++;
        } else if (cur === 4) {
          if (ratioOK(st)) handle(st, y, x);
          st[0] = st[2]; st[1] = st[3]; st[2] = st[4]; st[3] = 1; st[4] = 0; cur = 3;
        } else st[cur]++;
      }
      if (cur === 4 && ratioOK(st)) handle(st, y, w);
    }
    return cands;
  }

  // üç bulucudan dik üçgen oluşturan en iyi üçlüler
  function pickTriples(cands) {
    let list = cands.filter((c) => c.n >= 2);
    if (list.length < 3) list = cands.slice();
    list.sort((a, b) => b.n - a.n);
    list = list.slice(0, 12);
    const out = [];
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        for (let k = j + 1; k < list.length; k++) {
          const p = [list[i], list[j], list[k]];
          const ms = [p[0].ms, p[1].ms, p[2].ms];
          if (Math.max(...ms) / Math.min(...ms) > 1.6) continue;
          const e = [[d(p[1], p[2]), 0], [d(p[0], p[2]), 1], [d(p[0], p[1]), 2]].sort((a, b) => a[0] - b[0]);
          const [a, b, c] = e.map((q) => q[0]);
          const mAvg = (ms[0] + ms[1] + ms[2]) / 3;
          if (a / mAvg < 9 || b / mAvg > 75) continue;
          const score = Math.abs(b - a) / b + Math.abs(c - Math.hypot(a, b)) / c;
          if (score > 0.5) continue;
          // hipotenüsün karşısındaki köşe sol üst
          const tl = p[e[2][1]];
          let tr = p[(e[2][1] + 1) % 3], bl = p[(e[2][1] + 2) % 3];
          if ((tr.x - tl.x) * (bl.y - tl.y) - (tr.y - tl.y) * (bl.x - tl.x) < 0) [tr, bl] = [bl, tr];
          out.push({ tl, tr, bl, ms: mAvg, score });
        }
      }
    }
    out.sort((a, b) => a.score - b.score);
    return out.slice(0, 3);
  }

  // Hizalama deseni adayları, tahmine yakınlığa göre sıralı. Eğik açıda tahmin birkaç
  // modül kayabildiği için geniş aranır; yanlış aday çözümde hata düzeltmeden geçemez.
  function findAligns(bm, w, h, ex, ey, ms) {
    const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? bm[y * w + x] : 0);
    const r = Math.max(6, Math.round(ms * 12));
    const found = [];
    const near = (v) => v >= ms * 0.4 && v <= ms * 1.7;
    for (let y = Math.max(0, Math.round(ey - r)); y <= Math.min(h - 1, Math.round(ey + r)); y++) {
      let x = Math.max(0, Math.round(ex - r));
      const xEnd = Math.min(w - 1, Math.round(ex + r));
      while (x <= xEnd) {
        if (!at(x, y)) { x++; continue; }
        let x2 = x;
        while (x2 <= xEnd + r && at(x2, y)) x2++;
        const dark = x2 - x;
        if (near(dark)) {
          // solda ve sağda birer modül açık
          let l = 0; while (l <= ms * 2 && !at(x - 1 - l, y)) l++;
          let rr = 0; while (rr <= ms * 2 && !at(x2 + rr, y)) rr++;
          if (near(l) && near(rr)) {
            const cx = (x + x2 - 1) / 2;
            const ix = Math.round(cx);
            let u = 0; while (u <= ms * 2 && at(ix, y - u)) u++;
            let dn = 0; while (dn <= ms * 2 && at(ix, y + dn)) dn++;
            const vd = u + dn - 1;
            if (near(vd)) {
              let ul = 0; while (ul <= ms * 2 && !at(ix, y - u - ul)) ul++;
              let dl = 0; while (dl <= ms * 2 && !at(ix, y + dn + dl)) dl++;
              if (near(ul) && near(dl)) {
                const cy = y - u + 1 + (vd - 1) / 2;
                const dd = Math.hypot(cx - ex, cy - ey);
                const twin = found.find((f) => Math.abs(f.x - cx) < ms && Math.abs(f.y - cy) < ms);
                if (twin) { twin.n++; twin.x = (twin.x + cx) / 2; twin.y = (twin.y + cy) / 2; } else found.push({ x: cx, y: cy, d: dd, n: 1 });
              }
            }
          }
        }
        x = x2;
      }
    }
    found.sort((a, b) => a.d - b.d);
    return found.slice(0, 8);
  }

  // dört nokta eşlemesi (birim kareden dörtgene)
  function sqToQuad(x0, y0, x1, y1, x2, y2, x3, y3) {
    const dx3 = x0 - x1 + x2 - x3, dy3 = y0 - y1 + y2 - y3;
    if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) return [x1 - x0, x2 - x1, x0, y1 - y0, y2 - y1, y0, 0, 0, 1];
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
    const den = dx1 * dy2 - dx2 * dy1;
    const a13 = (dx3 * dy2 - dx2 * dy3) / den, a23 = (dx1 * dy3 - dx3 * dy1) / den;
    return [x1 - x0 + a13 * x1, x3 - x0 + a23 * x3, x0, y1 - y0 + a13 * y1, y3 - y0 + a23 * y3, y0, a13, a23, 1];
  }
  function adj(m) {
    const [a11, a21, a31, a12, a22, a32, a13, a23, a33] = m;
    return [
      a22 * a33 - a23 * a32, a23 * a31 - a21 * a33, a21 * a32 - a22 * a31,
      a13 * a32 - a12 * a33, a11 * a33 - a13 * a31, a12 * a31 - a11 * a32,
      a12 * a23 - a13 * a22, a13 * a21 - a11 * a23, a11 * a22 - a12 * a21,
    ];
  }
  function times(m, o) {
    const [a11, a21, a31, a12, a22, a32, a13, a23, a33] = m;
    const [b11, b21, b31, b12, b22, b32, b13, b23, b33] = o;
    return [
      a11 * b11 + a21 * b12 + a31 * b13, a11 * b21 + a21 * b22 + a31 * b23, a11 * b31 + a21 * b32 + a31 * b33,
      a12 * b11 + a22 * b12 + a32 * b13, a12 * b21 + a22 * b22 + a32 * b23, a12 * b31 + a22 * b32 + a32 * b33,
      a13 * b11 + a23 * b12 + a33 * b13, a13 * b21 + a23 * b22 + a33 * b23, a13 * b31 + a23 * b32 + a33 * b33,
    ];
  }

  function tryTriple(bm, w, h, t, dim) {
    const { tl, tr, bl, ms } = t;
    const ver = (dim - 17) / 4;
    if (ver < 1 || ver > 10) return null;
    const brx = tr.x - tl.x + bl.x, bry = tr.y - tl.y + bl.y;
    const tries = [];
    if (ver >= 2) {
      const k = 1 - 3 / (dim - 7);
      const ex = tl.x + k * (brx - tl.x), ey = tl.y + k * (bry - tl.y);
      const als = findAligns(bm, w, h, ex, ey, ms);
      if (als.length) tries.push([als[0].x, als[0].y, dim - 6.5]);
      tries.push([ex, ey, dim - 6.5]);
      for (let i = 1; i < als.length; i++) tries.push([als[i].x, als[i].y, dim - 6.5]);
    } else tries.push([brx, bry, dim - 3.5]);
    for (const [ax, ay, g] of tries) {
      const s = 3.5, e = dim - 3.5;
      const toImg = times(sqToQuad(tl.x, tl.y, tr.x, tr.y, ax, ay, bl.x, bl.y), adj(sqToQuad(s, s, e, s, g, g, s, e)));
      const get = (x, y) => {
        const gx = x + 0.5, gy = y + 0.5;
        const z = toImg[6] * gx + toImg[7] * gy + toImg[8];
        const px = Math.round((toImg[0] * gx + toImg[1] * gy + toImg[2]) / z);
        const py = Math.round((toImg[3] * gx + toImg[4] * gy + toImg[5]) / z);
        return px >= 0 && py >= 0 && px < w && py < h ? bm[py * w + px] : 0;
      };
      const txt = decodeGrid(dim, get);
      if (txt) return txt;
    }
    return null;
  }

  function decodeBinary(bm, w, h) {
    const triples = pickTriples(findFinders(bm, w, h));
    for (const t0 of triples) {
      const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      // modül boyutu yatay ve dikey koşulardan ölçüldü; QR döndürülmüşse koşular
      // 1/cos kadar uzun görünür (45 derecede 1,41 kat). Kenar yönüne göre düzelt.
      const fx = (a, b) => { const l = d(a, b) || 1; return Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) / l; };
      const t = Object.assign({}, t0, { ms: t0.ms * (fx(t0.tl, t0.tr) + fx(t0.tl, t0.bl)) / 2 });
      let dim = Math.round((d(t.tl, t.tr) + d(t.tl, t.bl)) / 2 / t.ms) + 7;
      if ((dim & 3) === 0) dim++;
      else if ((dim & 3) === 2) dim--;
      else if ((dim & 3) === 3) dim -= 2;
      for (const dd of [dim, dim + 4, dim - 4]) {
        const txt = tryTriple(bm, w, h, t, dd);
        if (txt) return txt;
      }
    }
    return null;
  }

  // RGBA ImageData -> metin ya da null
  function decodeImageData(img) {
    const { data, width: w, height: h } = img;
    const gray = new Uint8Array(w * h);
    for (let i = 0, j = 0; j < gray.length; i += 4, j++) gray[j] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
    // oyunun QR'ı her zaman açık zemin üstünde koyu: ters renk denemesine gerek yok
    return decodeBinary(binarize(gray, w, h), w, h);
  }

  window.FGScan = { decodeImageData, _rsCorrect: rsCorrect, _decodeGrid: decodeGrid };
})();
