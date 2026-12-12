/* Blok Dünya 3D - 4'e bölünmüş ekranda blok dünyası: kaz, kendi renginde blok koy, kule yapıp kristallere ulaş */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, C = FG.Char;
  const W = 1920, H = 1080, SX = 64, SY = 32, SZ = 64, CS = 16;
  const DURS = { short: 150, normal: 240, long: 420 };
  const INK = '#1b1e2e';
  const AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, LOG = 5, LEAF = 6, ORE = 7, BEDROCK = 8, PLANK = 9, WOOL = 10;
  const HARD = { [GRASS]: 0.35, [DIRT]: 0.32, [STONE]: 0.85, [SAND]: 0.28, [LOG]: 0.6, [LEAF]: 0.18, [ORE]: 1.0, [PLANK]: 0.45 };
  const SKY = [0.53, 0.78, 0.95];
  const T_WHITE = 15;

  // ---------- küçük matris yardımcıları ----------
  const M4 = {
    persp(fov, asp, n, f) {
      const t = 1 / Math.tan(fov / 2), m = new Float32Array(16);
      m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f);
      return m;
    },
    view(eye, yaw, pitch) {
      const cp = Math.cos(pitch);
      const f = [Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
      const r = [Math.cos(yaw), 0, Math.sin(yaw)];
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const b = [-f[0], -f[1], -f[2]];
      const d = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
      return new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, -d(r), -d(u), -d(b), 1]);
    },
    model(x, y, z, ry, sx, sy, sz) {
      const c = Math.cos(ry), s = Math.sin(ry);
      return new Float32Array([c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, x, y, z, 1]);
    },
    xform(m, x, y, z) {
      return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[3] * x + m[7] * y + m[11] * z + m[15]];
    },
  };
  const IDENT = M4.model(0, 0, 0, 0, 1, 1, 1);

  // yüzler: normal, köşeler [x,y,z,u,v], ışık
  const FACES = [
    { n: [1, 0, 0], c: [[1, 1, 1, 0, 0], [1, 1, 0, 1, 0], [1, 0, 0, 1, 1], [1, 0, 1, 0, 1]], l: 0.8 },
    { n: [-1, 0, 0], c: [[0, 1, 0, 0, 0], [0, 1, 1, 1, 0], [0, 0, 1, 1, 1], [0, 0, 0, 0, 1]], l: 0.8 },
    { n: [0, 1, 0], c: [[0, 1, 0, 0, 0], [1, 1, 0, 1, 0], [1, 1, 1, 1, 1], [0, 1, 1, 0, 1]], l: 1.0 },
    { n: [0, -1, 0], c: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [1, 0, 0, 1, 1], [0, 0, 0, 0, 1]], l: 0.5 },
    { n: [0, 0, 1], c: [[0, 1, 1, 0, 0], [1, 1, 1, 1, 0], [1, 0, 1, 1, 1], [0, 0, 1, 0, 1]], l: 0.66 },
    { n: [0, 0, -1], c: [[1, 1, 0, 0, 0], [0, 1, 0, 1, 0], [0, 0, 0, 1, 1], [1, 0, 0, 0, 1]], l: 0.66 },
  ];

  const VS = 'attribute vec3 a_pos;attribute vec2 a_uv;attribute float a_shade;uniform mat4 u_proj;uniform mat4 u_view;uniform mat4 u_model;varying vec2 v_uv;varying float v_shade;varying float v_dist;void main(){vec4 vp=u_view*(u_model*vec4(a_pos,1.0));v_dist=length(vp.xyz);v_uv=a_uv;v_shade=a_shade;gl_Position=u_proj*vp;}';
  const FS = 'precision mediump float;uniform sampler2D u_tex;uniform vec4 u_tint;uniform float u_emis;uniform vec3 u_fog;uniform vec2 u_fogR;varying vec2 v_uv;varying float v_shade;varying float v_dist;void main(){vec4 c=texture2D(u_tex,v_uv)*u_tint;if(c.a<0.5)discard;vec3 col=c.rgb*mix(v_shade,1.0,u_emis);float f=clamp((v_dist-u_fogR.x)/(u_fogR.y-u_fogR.x),0.0,1.0);gl_FragColor=vec4(mix(col,u_fog,f),1.0);}';

  function getGL() {
    const cv = document.getElementById('gl');
    if (FG._vox && FG._vox.cv === cv && !FG._vox.gl.isContextLost()) return FG._vox;
    let gl = null;
    try { gl = cv.getContext('webgl', { antialias: true, alpha: false }) || cv.getContext('experimental-webgl'); } catch (e) { gl = null; }
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const loc = {};
    for (const n of ['a_pos', 'a_uv', 'a_shade']) loc[n] = gl.getAttribLocation(prog, n);
    for (const n of ['u_proj', 'u_view', 'u_model', 'u_tex', 'u_tint', 'u_emis', 'u_fog', 'u_fogR']) loc[n] = gl.getUniformLocation(prog, n);
    FG._vox = { cv, gl, prog, loc };
    return FG._vox;
  }

  // ---------- doku atlası ----------
  function makeAtlas(colors) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const rnd = U.rng(99);
    const px = (t, fn) => {
      const ox = (t % 8) * 16, oy = Math.floor(t / 8) * 16;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const col = fn(x, y);
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(ox + x, oy + y, 1, 1);
      }
    };
    const vary = (hex, k) => U.shade(hex, (rnd() - 0.5) * k);
    px(0, () => vary('#5fb340', 0.22)); // çim üstü
    px(1, (x, y) => (y < 3 + (x * 7 % 3 === 0 ? 1 : 0) ? vary('#5fb340', 0.2) : vary('#8b5a33', 0.22))); // çim yanı
    px(2, () => vary('#8b5a33', 0.24)); // toprak
    px(3, () => vary('#8d8f94', 0.2)); // taş
    px(4, () => vary('#e8d39a', 0.12)); // kum
    px(5, (x) => vary(x % 4 === 0 ? '#5a3d22' : '#7a5230', 0.15)); // kütük yan
    px(6, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return vary(Math.floor(d) % 3 === 0 ? '#9c7a4a' : '#c49a5e', 0.1); }); // kütük üst
    px(7, () => (rnd() < 0.18 ? null : vary('#3f8f34', 0.3))); // yaprak
    px(8, (x, y) => { const cx = [4, 11, 6], cy = [4, 6, 12]; for (let i = 0; i < 3; i++) if (Math.abs(x - cx[i]) + Math.abs(y - cy[i]) < 2.5) return vary('#5ee6ff', 0.2); return vary('#8d8f94', 0.2); }); // kristal cevheri
    px(9, () => vary('#3a3a40', 0.25)); // ana kaya
    px(10, (x, y) => vary(y % 4 === 0 ? '#9a6b3c' : '#c08a52', 0.1)); // tahta
    colors.forEach((col, i) => px(11 + i, (x, y) => vary((x + y) % 4 === 0 ? U.shade(col, -0.12) : col, 0.08))); // oyuncu yünleri
    px(T_WHITE, () => '#ffffff');
    return c;
  }
  function tileFor(id, f) {
    switch (id) {
      case GRASS: return f === 2 ? 0 : f === 3 ? 2 : 1;
      case DIRT: return 2;
      case STONE: return 3;
      case SAND: return 4;
      case LOG: return f === 2 || f === 3 ? 6 : 5;
      case LEAF: return 7;
      case ORE: return 8;
      case BEDROCK: return 9;
      case PLANK: return 10;
      default: return id >= WOOL ? 11 + (id - WOOL) : 3;
    }
  }

  class Voxel {
    constructor(ctx) {
      this.ctx = ctx;
      this.t = 0;
      this.gt = 0;
      this.done = false;
      this.lastTick = 99;
      this.team = ctx.mode === 'team';
      this.transparent = true;
      this.vox = null;
      try { this.vox = getGL(); } catch (e) { console.warn(e); this.vox = null; }
      this.blocks = new Uint8Array(SX * SY * SZ);
      this.seed = (Math.random() * 1e9) | 0;
      this.rnd = U.rng(this.seed);
      this.generate();
      this.DUR = DURS[ctx.len] || 240;
      this.ps = ctx.players.map((p, i) => {
        const a = (i / Math.max(1, ctx.players.length)) * 6.28;
        const x = SX / 2 + Math.cos(a) * 3 + 0.5, z = SZ / 2 + Math.sin(a) * 3 + 0.5;
        return {
          p, idx: i, x, y: this.top(Math.floor(x), Math.floor(z)) + 0.01, z, vx: 0, vy: 0, vz: 0, yaw: a + Math.PI / 2, pitch: -0.2,
          ground: false, score: 0, crystals: 0, ores: 0, placed: 0, mineT: 0, mineKey: '', hit: null, digSnd: 0, bHold: 0, bLooked: false, walk: 0, block: WOOL + i,
        };
      });
      this.ps.forEach((o) => (o.yaw = Math.atan2(SX / 2 - o.x, -(SZ / 2 - o.z)) + Math.PI));
      const views = FX.views(this.ps.length === 3 ? 4 : this.ps.length);
      this.ps.forEach((o, i) => (o.view = views[i]));
      this.spareView = this.ps.length === 3 ? views[3] : null;
      this.crystals = [];
      for (let i = 0; i < 16; i++) this.spawnCrystal();
      this.mini = this.renderMini();
      if (this.vox) this.initGL();
      else this.noGLT = 4;
    }

    // ---------- dünya ----------
    idx(x, y, z) { return (y * SZ + z) * SX + x; }
    get(x, y, z) {
      if (x < 0 || z < 0 || x >= SX || z >= SZ || y < 0) return BEDROCK;
      if (y >= SY) return AIR;
      return this.blocks[this.idx(x, y, z)];
    }
    solid(x, y, z) { return this.get(x, y, z) !== AIR; }
    top(x, z) {
      for (let y = SY - 1; y >= 0; y--) if (this.blocks[this.idx(x, y, z)] !== AIR && this.blocks[this.idx(x, y, z)] !== LEAF) return y + 1;
      return 1;
    }
    generate() {
      const n1 = U.noise2D(this.seed), n2 = U.noise2D(this.seed + 5), rnd = this.rnd;
      const hmap = [];
      for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) {
        const e = U.fbm(n1, x * 0.045, z * 0.045, 4);
        const m = U.fbm(n2, x * 0.09, z * 0.09, 2);
        let h = Math.floor(7 + e * 13 + Math.max(0, m - 0.55) * 18);
        const dc = Math.hypot(x - SX / 2, z - SZ / 2);
        if (dc < 6) h = Math.round(U.lerp(h, 11, 1 - dc / 6)); // ortada düzlük
        h = U.clamp(h, 4, SY - 8);
        hmap.push(h);
        for (let y = 0; y < h; y++) {
          let id = STONE;
          if (y === 0) id = BEDROCK;
          else if (y === h - 1) id = h <= 8 ? SAND : GRASS;
          else if (y >= h - 4) id = h <= 8 ? SAND : DIRT;
          else if (rnd() < 0.06 && y > h - 9) id = ORE;
          this.blocks[this.idx(x, y, z)] = id;
        }
      }
      // ağaçlar
      for (let k = 0; k < 60; k++) {
        const x = 3 + Math.floor(rnd() * (SX - 6)), z = 3 + Math.floor(rnd() * (SZ - 6));
        if (Math.hypot(x - SX / 2, z - SZ / 2) < 7) continue;
        const h = hmap[z * SX + x];
        if (this.get(x, h - 1, z) !== GRASS) continue;
        const th = 4 + Math.floor(rnd() * 2);
        if (h + th + 2 >= SY) continue;
        for (let y = h; y < h + th; y++) this.blocks[this.idx(x, y, z)] = LOG;
        for (let dy = -2; dy <= 1; dy++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
          const r = dy >= 0 ? 1.3 : 2.4;
          if (Math.hypot(dx, dz) > r || (Math.abs(dx) === 2 && Math.abs(dz) === 2)) continue;
          const yy = h + th + dy;
          if (this.get(x + dx, yy, z + dz) === AIR) this.blocks[this.idx(x + dx, yy, z + dz)] = LEAF;
        }
      }
      // görünür cevherler: yamaçlarda açıkta kalan taşlara serp
      for (let z = 1; z < SZ - 1; z++) for (let x = 1; x < SX - 1; x++) {
        const h = hmap[z * SX + x];
        for (let y = Math.max(1, h - 4); y < h; y++) {
          if (this.get(x, y, z) !== STONE && this.get(x, y, z) !== DIRT) continue;
          const exposed = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => this.get(x + dx, y, z + dz) === AIR);
          if (exposed && rnd() < 0.1) this.blocks[this.idx(x, y, z)] = ORE;
        }
      }
    }
    spawnCrystal() {
      for (let k = 0; k < 60; k++) {
        const x = 2 + Math.floor(this.rnd() * (SX - 4)), z = 2 + Math.floor(this.rnd() * (SZ - 4));
        const sky = this.rnd() < 0.4;
        const t = this.top(x, z);
        const y = sky ? Math.min(SY - 2, t + 4 + Math.floor(this.rnd() * 4)) : t;
        if (this.get(x, y, z) !== AIR || this.get(x, y + 1, z) !== AIR) continue;
        if (this.crystals.some((c) => Math.abs(c.x - x - 0.5) + Math.abs(c.z - z - 0.5) < 6)) continue;
        if (this.ps && this.ps.some((o) => Math.hypot(o.x - x, o.z - z) < 4)) continue;
        this.crystals.push({ x: x + 0.5, y: y + 0.6, z: z + 0.5, sky, ph: this.rnd() * 6.28 });
        return;
      }
    }
    renderMini() {
      const c = document.createElement('canvas');
      c.width = SX;
      c.height = SZ;
      this.mg = c.getContext('2d');
      for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) this.paintMini(x, z);
      return c;
    }
    paintMini(x, z) {
      let id = AIR, y = SY - 1;
      for (; y >= 0; y--) { id = this.blocks[this.idx(x, y, z)]; if (id) break; }
      const base = { [GRASS]: '#5fb340', [DIRT]: '#8b5a33', [STONE]: '#8d8f94', [SAND]: '#e8d39a', [LOG]: '#7a5230', [LEAF]: '#2f7d32', [ORE]: '#5ee6ff', [BEDROCK]: '#3a3a40', [PLANK]: '#c08a52' }[id];
      const col = id >= WOOL ? this.ctx.players[id - WOOL].color : base || '#000';
      this.mg.fillStyle = U.shade(col, (y - 12) * 0.025);
      this.mg.fillRect(x, z, 1, 1);
    }
    set(x, y, z, id) {
      if (x < 0 || z < 0 || x >= SX || z >= SZ || y < 1 || y >= SY) return false;
      this.blocks[this.idx(x, y, z)] = id;
      this.paintMini(x, z);
      if (this.vox) {
        const cx = Math.floor(x / CS), cz = Math.floor(z / CS);
        this.dirty.add(cx + ',' + cz);
        if (x % CS === 0 && cx > 0) this.dirty.add(cx - 1 + ',' + cz);
        if (x % CS === CS - 1 && cx < SX / CS - 1) this.dirty.add(cx + 1 + ',' + cz);
        if (z % CS === 0 && cz > 0) this.dirty.add(cx + ',' + (cz - 1));
        if (z % CS === CS - 1 && cz < SZ / CS - 1) this.dirty.add(cx + ',' + (cz + 1));
      }
      return true;
    }

    // ---------- WebGL ----------
    initGL() {
      const { gl } = this.vox;
      this.cv = this.vox.cv;
      this.cv.style.display = 'block';
      this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, makeAtlas(this.ctx.players.map((p) => p.color)));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.chunks = {};
      this.dirty = new Set();
      for (let cz = 0; cz < SZ / CS; cz++) for (let cx = 0; cx < SX / CS; cx++) this.buildChunk(cx, cz);
      this.cube = this.makeMesh(this.cubeVerts());
      this.octa = this.makeMesh(this.octaVerts());
      this.lines = this.makeMesh(this.lineVerts());
    }
    makeMesh(arr) {
      const { gl } = this.vox;
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      return { buf, n: arr.length / 6 };
    }
    uvOf(t, u, v) {
      const e = 0.5 / 16;
      return [((t % 8) + (u ? 1 - e : e)) / 8, (Math.floor(t / 8) + (v ? 1 - e : e)) / 8];
    }
    cubeVerts() {
      const out = [];
      FACES.forEach((f) => {
        const q = f.c.map((c) => [c[0] - 0.5, c[1] - 0.5, c[2] - 0.5, ...this.uvOf(T_WHITE, c[3], c[4]), f.l]);
        for (const k of [0, 1, 2, 0, 2, 3]) out.push(...q[k]);
      });
      return out;
    }
    octaVerts() {
      const out = [];
      const P = [[1, 0, 0], [-1, 0, 0], [0, 1.4, 0], [0, -1.4, 0], [0, 0, 1], [0, 0, -1]];
      const tris = [[2, 0, 4], [2, 4, 1], [2, 1, 5], [2, 5, 0], [3, 4, 0], [3, 1, 4], [3, 5, 1], [3, 0, 5]];
      const uv = this.uvOf(T_WHITE, 0, 0);
      tris.forEach((t, i) => {
        const sh = i < 4 ? [1, 0.8, 0.6, 0.85][i] : [0.55, 0.7, 0.5, 0.65][i - 4];
        for (const k of t) out.push(...P[k], ...uv, sh);
      });
      return out;
    }
    lineVerts() {
      const out = [], e = 0.003;
      const c = [[-e, -e, -e], [1 + e, -e, -e], [1 + e, -e, 1 + e], [-e, -e, 1 + e], [-e, 1 + e, -e], [1 + e, 1 + e, -e], [1 + e, 1 + e, 1 + e], [-e, 1 + e, 1 + e]];
      const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
      const uv = this.uvOf(T_WHITE, 0, 0);
      for (const [a, b] of edges) out.push(...c[a], ...uv, 1, ...c[b], ...uv, 1);
      return out;
    }
    buildChunk(cx, cz) {
      const { gl } = this.vox;
      const out = [];
      const x0 = cx * CS, z0 = cz * CS;
      const opaque = (x, y, z) => { const b = this.get(x, y, z); return b !== AIR && b !== LEAF; };
      for (let y = 0; y < SY; y++) for (let z = z0; z < z0 + CS; z++) for (let x = x0; x < x0 + CS; x++) {
        const id = this.blocks[this.idx(x, y, z)];
        if (!id) continue;
        for (let fi = 0; fi < 6; fi++) {
          const f = FACES[fi], n = f.n;
          const nb = this.get(x + n[0], y + n[1], z + n[2]);
          if (nb !== AIR && (nb !== LEAF || id === LEAF)) continue;
          if (y + n[1] < 0) continue;
          const tile = tileFor(id, fi);
          const tA = n[0] ? 1 : 0, tB = n[2] ? 1 : 2;
          const q = f.c.map((c) => {
            // ortam gölgesi (AO)
            const o = [x + n[0], y + n[1], z + n[2]];
            const s1 = [0, 0, 0], s2 = [0, 0, 0];
            s1[tA] = c[tA] ? 1 : -1;
            s2[tB] = c[tB] ? 1 : -1;
            const a1 = opaque(o[0] + s1[0], o[1] + s1[1], o[2] + s1[2]) ? 1 : 0;
            const a2 = opaque(o[0] + s2[0], o[1] + s2[1], o[2] + s2[2]) ? 1 : 0;
            const a3 = opaque(o[0] + s1[0] + s2[0], o[1] + s1[1] + s2[1], o[2] + s1[2] + s2[2]) ? 1 : 0;
            const ao = a1 && a2 ? 0 : 3 - (a1 + a2 + a3);
            return [x + c[0], y + c[1], z + c[2], ...this.uvOf(tile, c[3], c[4]), f.l * (0.45 + (ao / 3) * 0.55)];
          });
          for (const k of [0, 1, 2, 0, 2, 3]) out.push(...q[k]);
        }
      }
      const key = cx + ',' + cz;
      let ch = this.chunks[key];
      if (!ch) ch = this.chunks[key] = { buf: gl.createBuffer(), n: 0, cx, cz };
      gl.bindBuffer(gl.ARRAY_BUFFER, ch.buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW);
      ch.n = out.length / 6;
    }
    destroy() {
      if (!this.vox) return;
      const { gl } = this.vox;
      try {
        for (const k in this.chunks) gl.deleteBuffer(this.chunks[k].buf);
        for (const m of [this.cube, this.octa, this.lines]) if (m) gl.deleteBuffer(m.buf);
        if (this.tex) gl.deleteTexture(this.tex);
      } catch (e) { /* bağlam kaybı */ }
      this.chunks = {};
    }

    // ---------- fizik ----------
    boxHits(x0, y0, z0, x1, y1, z1) {
      for (let y = Math.floor(y0); y <= Math.floor(y1 - 1e-6); y++) for (let z = Math.floor(z0); z <= Math.floor(z1 - 1e-6); z++) for (let x = Math.floor(x0); x <= Math.floor(x1 - 1e-6); x++) {
        if (this.solid(x, y, z)) return true;
      }
      return false;
    }
    move(o, axis, d) {
      const R = 0.3, Hh = 1.75, E = 1e-4;
      if (!d) return false;
      if (axis === 0) o.x += d; else if (axis === 1) o.y += d; else o.z += d;
      if (!this.boxHits(o.x - R, o.y, o.z - R, o.x + R, o.y + Hh, o.z + R)) return false;
      if (axis === 0) o.x = d > 0 ? Math.floor(o.x + R) - R - E : Math.floor(o.x - R) + 1 + R + E;
      else if (axis === 2) o.z = d > 0 ? Math.floor(o.z + R) - R - E : Math.floor(o.z - R) + 1 + R + E;
      else o.y = d > 0 ? Math.floor(o.y + Hh) - Hh - E : Math.floor(o.y) + 1 + E;
      // güvenlik: hâlâ içindeyse geri al
      if (this.boxHits(o.x - R, o.y, o.z - R, o.x + R, o.y + Hh, o.z + R)) {
        if (axis === 0) o.x -= d; else if (axis === 1) o.y -= d; else o.z -= d;
      }
      return true;
    }
    ray(o) {
      const cp = Math.cos(o.pitch);
      const dx = Math.sin(o.yaw) * cp, dy = Math.sin(o.pitch), dz = -Math.cos(o.yaw) * cp;
      const ox = o.x, oy = o.y + 1.55, oz = o.z;
      let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
      const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz);
      const tdx = Math.abs(1 / dx), tdy = Math.abs(1 / dy), tdz = Math.abs(1 / dz);
      let tmx = dx > 0 ? (x + 1 - ox) * tdx : dx < 0 ? (ox - x) * tdx : Infinity;
      let tmy = dy > 0 ? (y + 1 - oy) * tdy : dy < 0 ? (oy - y) * tdy : Infinity;
      let tmz = dz > 0 ? (z + 1 - oz) * tdz : dz < 0 ? (oz - z) * tdz : Infinity;
      let nx = 0, ny = 0, nz = 0, t = 0;
      for (let i = 0; i < 40 && t <= 5; i++) {
        if (y >= 0 && y < SY && x >= 0 && z >= 0 && x < SX && z < SZ && this.blocks[this.idx(x, y, z)] !== AIR) return { x, y, z, nx, ny, nz };
        if (tmx < tmy && tmx < tmz) { x += sx; t = tmx; tmx += tdx; nx = -sx; ny = 0; nz = 0; }
        else if (tmy < tmz) { y += sy; t = tmy; tmy += tdy; nx = 0; ny = -sy; nz = 0; }
        else { z += sz; t = tmz; tmz += tdz; nx = 0; ny = 0; nz = -sz; }
      }
      return null;
    }

    idle(dt) { this.gt += dt; }

    update(dt) {
      this.gt += dt;
      if (this.done) return;
      if (!this.vox) {
        this.noGLT -= dt;
        if (this.noGLT <= 0) this.finish();
        return;
      }
      this.t += dt;
      const step = Math.min(dt, 0.05);
      for (const o of this.ps) this.updPlayer(o, step);
      // kristaller
      for (let i = this.crystals.length - 1; i >= 0; i--) {
        const c = this.crystals[i];
        for (const o of this.ps) {
          if (Math.hypot(o.x - c.x, o.y + 0.9 - c.y, o.z - c.z) < 1.15) {
            this.crystals.splice(i, 1);
            const v = c.sky ? 5 : 3;
            o.score += v;
            o.crystals++;
            o.flash = 0.5;
            o.msg = { text: '+' + v + (c.sky ? ' · Gök kristali' : ' · Kristal'), t: 1.4 };
            A.play('crystal', { p: c.sky ? 1.3 : 1.1 });
            A.play('coin', { p: 1.2 });
            I.rumble(o.p.device, 0.4, 120);
            break;
          }
        }
      }
      while (this.crystals.length < 16) this.spawnCrystal();
      // kirli parçaları yeniden ör (kare başına en fazla 3)
      let k = 0;
      for (const key of this.dirty) {
        const [cx, cz] = key.split(',').map(Number);
        this.buildChunk(cx, cz);
        this.dirty.delete(key);
        if (++k >= 3) break;
      }
      const left = this.DUR - this.t;
      const n = Math.ceil(left);
      if (n <= 10 && n >= 1 && n < this.lastTick) { this.lastTick = n; A.play('tick', { p: 1.2 }); }
      if (left <= 0) this.finish();
    }
    updPlayer(o, dt) {
      const c = o.p.in;
      const kb = c.type === 'kb';
      const tank = kb || !!c.phone; // sağ çubuk yok: sol çubukla dön, B basılıyken bak
      if (o.flash > 0) o.flash -= dt;
      if (o.msg) { o.msg.t -= dt; if (o.msg.t <= 0) o.msg = null; }
      // bakış: kolda sağ çubuk, klavyede B basılıyken ileri/geri (ya da X/Y)
      let pitchIn = kb ? (c.down('y') ? 1 : 0) - (c.down('x') ? 1 : 0) : tank ? 0 : -c.ry;
      let look = false;
      if (tank) {
        if (c.pressed('b')) { o.bHold = 0; o.bLooked = false; }
        if (c.down('b')) {
          o.bHold += dt;
          if (Math.abs(c.y) > 0.3) { look = true; o.bLooked = true; pitchIn += -c.y; }
        }
        o.yaw += c.x * 2.6 * dt;
      } else o.yaw += c.rx * 2.8 * dt;
      o.pitch = U.clamp(o.pitch + pitchIn * 1.9 * dt, -1.5, 1.45);
      // yürüme
      const fwd = look ? 0 : -c.y, str = tank ? 0 : c.x;
      const fx = Math.sin(o.yaw), fz = -Math.cos(o.yaw), rx = Math.cos(o.yaw), rz = Math.sin(o.yaw);
      let mx = fx * fwd + rx * str, mz = fz * fwd + rz * str;
      const m = Math.hypot(mx, mz);
      if (m > 1) { mx /= m; mz /= m; }
      const sp = 4.4;
      o.vx = U.damp(o.vx, mx * sp, o.ground ? 14 : 4, dt);
      o.vz = U.damp(o.vz, mz * sp, o.ground ? 14 : 4, dt);
      if ((c.pressed('r') || c.pressed('l') || (!kb && c.pressed('y'))) && o.ground) { o.vy = 7.8; o.ground = false; A.play('jump', { p: 1.1, gap: 0.05 }); }
      o.vy = Math.max(-30, o.vy - 24 * dt);
      const bx = this.move(o, 0, o.vx * dt);
      const bz = this.move(o, 2, o.vz * dt);
      const was = o.ground;
      o.ground = false;
      if (this.move(o, 1, o.vy * dt)) {
        if (o.vy < 0) {
          o.ground = true;
          if (!was && o.vy < -9) A.play('land', { p: 1.1, gap: 0.05 });
        }
        o.vy = 0;
      }
      // otomatik zıplama: tek bloklu basamak
      if ((bx || bz) && o.ground && m > 0.3) {
        const R = 0.3;
        const ax = o.x + mx * 0.4, az = o.z + mz * 0.4;
        if (!this.boxHits(ax - R, o.y + 1.02, az - R, ax + R, o.y + 2.77, az + R)) { o.vy = 7.6; o.ground = false; }
      }
      if (o.y < -5) { o.y = this.top(Math.floor(o.x), Math.floor(o.z)) + 1; o.vy = 0; }
      if (o.ground && m > 0.2) o.walk += dt * 9;
      o.mv = o.ground && m > 0.2 ? 1 : 0;
      // hedef blok
      o.hit = this.ray(o);
      const mining = c.down('a') || c.down('rt');
      if (o.hit && mining) {
        const key = o.hit.x + ',' + o.hit.y + ',' + o.hit.z;
        const id = this.get(o.hit.x, o.hit.y, o.hit.z);
        if (id === BEDROCK) { o.mineT = 0; }
        else {
          if (key !== o.mineKey) { o.mineKey = key; o.mineT = 0; }
          const hard = HARD[id] || (id >= WOOL ? 0.3 : 0.5);
          o.mineT += dt / hard;
          o.digSnd -= dt;
          if (o.digSnd <= 0) { o.digSnd = 0.17; A.play('dig', { p: 0.9 + Math.random() * 0.2, gap: 0.03 }); }
          if (o.mineT >= 1) {
            this.set(o.hit.x, o.hit.y, o.hit.z, AIR);
            o.mineT = 0;
            o.mineKey = '';
            A.play('break', { p: id === STONE || id === ORE ? 0.8 : 1.2 });
            if (id === ORE) {
              o.score += 2;
              o.ores++;
              o.flash = 0.4;
              o.msg = { text: '+2 · Cevher', t: 1.2 };
              A.play('crystal', { p: 0.9 });
              I.rumble(o.p.device, 0.3, 80);
            }
          }
        }
      } else { o.mineT = 0; o.mineKey = ''; }
      // klavyede B bırakılınca (bakmak için kullanılmadıysa) blok koyar; kolda B ya da LT basınca
      const placeNow = tank ? c.released('b') && !o.bLooked : c.pressed('b') || c.pressed('lt');
      if (placeNow) this.place(o);
    }
    place(o) {
      if (!o.hit) { A.play('buzz', { gap: 0.15, p: 1.3 }); return; }
      const R = 0.3;
      const x = o.hit.x + o.hit.nx, y = o.hit.y + o.hit.ny, z = o.hit.z + o.hit.nz;
      const inBox = (q) => x + 1 > q.x - R && x < q.x + R && y + 1 > q.y && y < q.y + 1.75 && z + 1 > q.z - R && z < q.z + R;
      const crys = this.crystals.some((cr) => Math.floor(cr.x) === x && Math.floor(cr.y) === y && Math.floor(cr.z) === z);
      if (crys || this.get(x, y, z) !== AIR || y < 1 || y >= SY) { A.play('buzz', { gap: 0.15, p: 1.3 }); return; }
      const others = this.ps.some((q) => q !== o && inBox(q));
      let lift = false;
      if (inBox(o)) {
        // kendi ayağının altına koyuyorsa: kendini bir blok yükselt (kule yapma)
        const ny = y + 1 + 1e-4;
        if (others || o.hit.ny !== 1 || o.y - y > 1.2 || this.boxHits(o.x - R, ny, o.z - R, o.x + R, ny + 1.75, o.z + R)) { A.play('buzz', { gap: 0.15, p: 1.3 }); return; }
        lift = ny;
      } else if (others) { A.play('buzz', { gap: 0.15, p: 1.3 }); return; }
      if (!this.set(x, y, z, o.block)) return;
      if (lift) { o.y = lift; o.vy = Math.max(0, o.vy); o.ground = true; }
      o.placed++;
      A.play('place', { p: 1 + Math.random() * 0.1 });
    }
    finish() {
      if (this.done) return;
      this.done = true;
      const scores = {}, display = {};
      for (const o of this.ps) {
        scores[o.p.slot] = o.score;
        display[o.p.slot] = o.score + ' puan · ' + o.crystals + ' kristal · ' + o.placed + ' blok';
      }
      const res = { scores, display };
      if (this.team) {
        res.teamScores = {};
        res.teamDisplay = {};
        for (const tm of this.ctx.teams) {
          const v = this.ps.filter((o) => o.p.team === tm.id).reduce((a, o) => a + o.score, 0);
          res.teamScores[tm.id] = v;
          res.teamDisplay[tm.id] = v + ' puan';
        }
      }
      if (!this.vox) res.headline = 'Bu tarayıcı WebGL desteklemiyor';
      this.ctx.end(res);
    }

    // ---------- çizim ----------
    bindMesh(m) {
      const { gl, loc } = this.vox;
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
      gl.vertexAttribPointer(loc.a_pos, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(loc.a_uv, 2, gl.FLOAT, false, 24, 12);
      gl.vertexAttribPointer(loc.a_shade, 1, gl.FLOAT, false, 24, 20);
    }
    drawEnt(m, model, tint, emis, mode) {
      const { gl, loc } = this.vox;
      this.bindMesh(m);
      gl.uniformMatrix4fv(loc.u_model, false, model);
      gl.uniform4fv(loc.u_tint, tint);
      gl.uniform1f(loc.u_emis, emis || 0);
      gl.drawArrays(mode == null ? gl.TRIANGLES : mode, 0, m.n);
    }
    rgb(hex, k) { const c = U.shade(hex, k || 0); return [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255, 1]; }
    renderGL() {
      const { gl, loc, prog, cv } = this.vox;
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0.02, 0.02, 0.05, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.enableVertexAttribArray(loc.a_pos);
      gl.enableVertexAttribArray(loc.a_uv);
      gl.enableVertexAttribArray(loc.a_shade);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.uniform1i(loc.u_tex, 0);
      gl.uniform3fv(loc.u_fog, SKY);
      gl.uniform2f(loc.u_fogR, 26, 58);
      gl.enable(gl.SCISSOR_TEST);
      for (const o of this.ps) {
        const r = FG.toPixels(o.view);
        if (r.w <= 0 || r.h <= 0) continue;
        gl.viewport(r.x, r.y, r.w, r.h);
        gl.scissor(r.x, r.y, r.w, r.h);
        gl.clearColor(SKY[0], SKY[1], SKY[2], 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const proj = M4.persp(1.2, o.view.w / o.view.h, 0.05, 80);
        const bob = o.ground ? Math.sin(o.walk) * 0.04 : 0;
        const view = M4.view([o.x, o.y + 1.55 + bob, o.z], o.yaw, o.pitch);
        o.proj = proj;
        o.viewM = view;
        gl.uniformMatrix4fv(loc.u_proj, false, proj);
        gl.uniformMatrix4fv(loc.u_view, false, view);
        gl.uniformMatrix4fv(loc.u_model, false, IDENT);
        gl.uniform4f(loc.u_tint, 1, 1, 1, 1);
        gl.uniform1f(loc.u_emis, 0);
        for (const k in this.chunks) {
          const ch = this.chunks[k];
          if (!ch.n) continue;
          const ccx = ch.cx * CS + CS / 2, ccz = ch.cz * CS + CS / 2;
          if (Math.hypot(ccx - o.x, ccz - o.z) > 72) continue;
          this.bindMesh(ch);
          gl.drawArrays(gl.TRIANGLES, 0, ch.n);
        }
        // kristaller
        for (const c of this.crystals) {
          const y = c.y + Math.sin(this.gt * 2 + c.ph) * 0.15;
          this.drawEnt(this.octa, M4.model(c.x, y, c.z, this.gt * 1.5 + c.ph, 0.28, 0.28, 0.28), c.sky ? [1, 0.82, 0.25, 1] : [0.35, 0.95, 1, 1], 0.55);
        }
        // seçili blok çerçevesi
        if (o.hit) {
          const k = U.clamp(o.mineT, 0, 1);
          gl.lineWidth(2);
          this.drawEnt(this.lines, M4.model(o.hit.x, o.hit.y, o.hit.z, 0, 1, 1, 1), [k * 0.9, 0.02, 0.02, 1], 1, gl.LINES);
          if (k > 0) {
            const s = 1.0 + 0.02;
            const m = M4.model(o.hit.x + 0.5, o.hit.y + 0.5, o.hit.z + 0.5, 0, s, s, s);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.depthMask(false);
            this.drawEnt(this.cube, m, [0.1 + k * 0.4, 0.05, 0.05, 1], 0.9);
            gl.depthMask(true);
            gl.disable(gl.BLEND);
          }
        }
      }
      gl.disable(gl.SCISSOR_TEST);
    }
    project(o, x, y, z) {
      if (!o.proj) return null;
      const v = M4.xform(o.viewM, x, y, z);
      const c = M4.xform(o.proj, v[0], v[1], v[2]);
      if (c[3] <= 0.05) return null;
      const nx = c[0] / c[3], ny = c[1] / c[3];
      if (nx < -1.2 || nx > 1.2 || ny < -1.2 || ny > 1.2) return null;
      return { x: o.view.x + (nx * 0.5 + 0.5) * o.view.w, y: o.view.y + (1 - (ny * 0.5 + 0.5)) * o.view.h, d: -v[2] };
    }
    // gözden hedefe bloklar arasından görüş var mı (kaba örnekleme yeterli)
    los(ax, ay, az, bx, by, bz) {
      const d = Math.hypot(bx - ax, by - ay, bz - az);
      const n = Math.ceil(d / 0.3);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        if (this.solid(Math.floor(ax + (bx - ax) * t), Math.floor(ay + (by - ay) * t), Math.floor(az + (bz - az) * t))) return false;
      }
      return true;
    }
    drawHud(g, o) {
      const v = o.view, p = o.p;
      g.save();
      g.beginPath();
      g.rect(v.x, v.y, v.w, v.h);
      g.clip();
      // diğer oyuncular: kendi karakterleri, uzaktan yakına
      const ex = o.x, ey = o.y + 1.55, ez = o.z;
      const seen = [];
      for (const q of this.ps) {
        if (q === o) continue;
        const sf = this.project(o, q.x, q.y, q.z);
        const sh = this.project(o, q.x, q.y + 1.85, q.z);
        if (!sf || !sh || sf.d > 52) continue;
        if (!this.los(ex, ey, ez, q.x, q.y + 1.5, q.z) && !this.los(ex, ey, ez, q.x, q.y + 0.4, q.z)) continue;
        seen.push({ q, sf, sh });
      }
      seen.sort((a, b) => b.sf.d - a.sf.d);
      for (const { q, sf, sh } of seen) {
        const h = sf.y - sh.y;
        if (h < 8) continue;
        // bakış yönüne göre karakterin hangi yüzü görünür
        const toV = Math.atan2(ex - q.x, -(ez - q.z));
        const rel = U.wrapAngle(toV - q.yaw);
        const dir = Math.abs(rel) < Math.PI / 4 ? 'down' : Math.abs(rel) > (3 * Math.PI) / 4 ? 'up' : rel > 0 ? 'left' : 'right';
        C.draw(g, sf.x, sf.y, h / 0.88, q.p.look, { dir, walk: q.walk, moving: q.mv || 0, t: this.gt, seed: q.p.slot * 1.7, expr: q.flash > 0 ? 'happy' : undefined });
        const k = U.clamp(1.4 - sf.d / 30, 0.55, 1.2);
        FX.text(g, q.p.name, sh.x, sh.y - 14 * k, 18 * k, '#fff', { stroke: INK, sw: 5, shadow: false, body: true, weight: 800 });
      }
      // ekran dışı kristal pusulası
      let best = null, bd = Infinity;
      for (const c of this.crystals) {
        const d = Math.hypot(c.x - o.x, c.z - o.z);
        if (d < bd) { bd = d; best = c; }
      }
      if (best) {
        const ang = U.wrapAngle(Math.atan2(best.x - o.x, -(best.z - o.z)) - o.yaw);
        const cx = v.x + v.w / 2, cy = v.y + 34;
        g.fillStyle = 'rgba(10,8,30,0.6)';
        FX.rr(g, cx - 120, cy - 22, 240, 44, 22);
        g.fill();
        const px = cx + U.clamp(ang / Math.PI, -1, 1) * 100;
        FG.Art.draw(g, 'crystal', px, cy, 28, { color: best.sky ? '#ffc83d' : '#5ee6ff' });
        FX.text(g, Math.round(bd) + ' m', cx + 100, cy + 26, 16, 'rgba(255,255,255,0.8)', { align: 'right', weight: 700 });
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.fillRect(cx - 1, cy - 20, 2, 8);
      }
      // nişangah
      const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx - 12, cy); g.lineTo(cx + 12, cy);
      g.moveTo(cx, cy - 12); g.lineTo(cx, cy + 12);
      g.stroke();
      if (o.mineT > 0) {
        g.strokeStyle = '#ffd166';
        g.lineWidth = 5;
        g.beginPath(); g.arc(cx, cy, 22, -1.57, -1.57 + o.mineT * 6.28); g.stroke();
      }
      if (o.flash > 0) {
        g.fillStyle = 'rgba(120,230,255,' + o.flash * 0.35 + ')';
        g.fillRect(v.x, v.y, v.w, v.h);
      }
      if (o.msg) FX.text(g, o.msg.text, cx, cy - 70 - (1.4 - o.msg.t) * 30, 34, '#ffc83d', { stroke: INK, sw: 6, shadow: false });
      // panel
      FX.panel(g, v.x + 12, v.y + 12, 300, 64, 18, 'rgba(10,8,30,0.7)', p.teamColor ? U.rgba(p.teamColor, 0.9) : 'rgba(255,255,255,0.2)');
      FX.avatar(g, p, v.x + 46, v.y + 44, 24);
      FX.text(g, FX.fit(g, p.name, 24, 140), v.x + 80, v.y + 32, 24, '#fff', { align: 'left' });
      [['crystal', o.crystals], ['ore', o.ores], ['brick', o.placed]].forEach(([ic, n], k) => {
        const sx = v.x + 90 + k * 56;
        FG.Art.draw(g, ic, sx, v.y + 59, 18, ic === 'crystal' ? { color: '#5ee6ff' } : undefined);
        FX.text(g, String(n), sx + 13, v.y + 60, 16, 'rgba(255,255,255,0.85)', { align: 'left', weight: 700, shadow: false });
      });
      FX.text(g, String(o.score), v.x + 298, v.y + 44, 34, '#ffc83d', { align: 'right' });
      const left = Math.max(0, this.DUR - this.t);
      FX.panel(g, v.x + v.w - 140, v.y + 12, 128, 50, 18, 'rgba(10,8,30,0.7)', 'rgba(255,255,255,0.2)');
      FX.text(g, U.fmtTime(left), v.x + v.w - 76, v.y + 38, 26, left < 20 ? '#ff7b6b' : '#f4ecdc');
      // seçili blok rengi ve mini harita
      const ms = Math.min(150, v.w * 0.16);
      const mx = v.x + v.w - ms - 14, my = v.y + v.h - ms - 14;
      g.globalAlpha = 0.85;
      g.fillStyle = 'rgba(0,0,0,0.5)';
      FX.rr(g, mx - 5, my - 5, ms + 10, ms + 10, 8);
      g.fill();
      g.imageSmoothingEnabled = false;
      g.drawImage(this.mini, mx, my, ms, ms);
      g.imageSmoothingEnabled = true;
      g.globalAlpha = 1;
      const sc = ms / SX;
      for (const c of this.crystals) { g.fillStyle = c.sky ? '#ffd166' : '#5ee6ff'; g.fillRect(mx + c.x * sc - 2, my + c.z * sc - 2, 4, 4); }
      for (const q of this.ps) {
        g.fillStyle = q.p.color;
        g.beginPath(); g.arc(mx + q.x * sc, my + q.z * sc, q === o ? 4.5 : 3.5, 0, 6.28); g.fill();
        if (q === o) {
          g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
          g.beginPath(); g.moveTo(mx + q.x * sc, my + q.z * sc); g.lineTo(mx + (q.x + Math.sin(q.yaw) * 6) * sc, my + (q.z - Math.cos(q.yaw) * 6) * sc); g.stroke();
        }
      }
      g.fillStyle = p.color;
      FX.rr(g, v.x + 16, v.y + v.h - 58, 42, 42, 8);
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.stroke();
      FX.text(g, p.in.type === 'kb' || p.in.phone ? I.label(p.device, 'a') + ' basılı: kaz · ' + I.label(p.device, 'b') + ': koy · ' + I.label(p.device, 'b') + ' basılı + ileri/geri: bak' + (p.in.phone ? ' · Y: zıpla' : '') : 'A basılı: kaz · B: blok koy · aşağı bakıp B: yüksel', v.x + 70, v.y + v.h - 37, 18, 'rgba(255,255,255,0.85)', { align: 'left', stroke: 'rgba(0,0,0,0.6)', sw: 4, weight: 700 });
      g.restore();
    }
    draw(g) {
      if (!this.vox) {
        g.fillStyle = '#120d2a';
        g.fillRect(0, 0, W, H);
        FX.text(g, 'Bu tarayıcıda 3D (WebGL) çalışmıyor', W / 2, H / 2 - 30, 50, '#ff6b6b');
        FX.text(g, 'Chrome ya da Edge ile açmayı dene', W / 2, H / 2 + 40, 32, '#fff');
        return;
      }
      if (this.vox.gl.isContextLost()) return;
      this.renderGL();
      for (const o of this.ps) this.drawHud(g, o);
      if (this.spareView) {
        const v = this.spareView;
        g.fillStyle = '#0d1b2a';
        g.fillRect(v.x, v.y, v.w, v.h);
        FX.text(g, 'Blok Dünya', v.x + v.w / 2, v.y + 60, 44, '#ffc83d', { stroke: INK, sw: 6, shadow: false });
        const ms = Math.min(v.w - 80, v.h - 150);
        const mx = v.x + (v.w - ms) / 2, my = v.y + 110;
        g.imageSmoothingEnabled = false;
        g.drawImage(this.mini, mx, my, ms, ms);
        g.imageSmoothingEnabled = true;
        const sc = ms / SX;
        for (const c of this.crystals) FG.Art.draw(g, 'crystal', mx + c.x * sc, my + c.z * sc, 18, { color: c.sky ? '#ffc83d' : '#5ee6ff' });
        for (const q of this.ps) FX.avatar(g, q.p, mx + q.x * sc, my + q.z * sc, 12);
      }
      FX.draw(g);
    }
  }

  FG.Games.add({
    id: 'voxel',
    name: 'Blok Dünya 3D',
    icon: '',
    color: '#4caf50',
    color2: '#1b5e20',
    tag: '3D Macera',
    desc: 'Ekran dörde bölünür, herkes blok dünyasında kendi başına gezer. Yerdeki kristaller 3, gökteki altın kristaller 5 puan. Gökyüzüne kendi renginde bloklarla kule yaparak çık.',
    rules: [
      'Aksiyon tuşunu basılı tutarak blok kaz. Mavi damarlı taş 2 puan verir.',
      'Geri tuşu önüne kendi renginde blok koyar. Aşağı bakıp koyarsan bir blok yükselirsin.',
      'Bir blokluk basamakları yürüyerek çıkarsın, zıplamana gerek yok.',
      'Üstteki pusula en yakın kristali gösterir. Sağ alttaki harita herkesin yerini gösterir.',
    ],
    lengths: { short: '2,5 dakika', normal: '4 dakika', long: '7 dakika' },
    controls: [['move', 'Yürü · Klavyede Sağ ve Sol Döner'], ['look', 'Etrafa Bak'], ['a', 'Basılı Tut: Kaz'], ['b', 'Blok Koy'], ['r', 'Zıpla']],
    modes: { ffa: 'En çok kristal puanı toplayan kazanır', team: 'Takım üyelerinin puanları toplanır, birlikte kule yapın' },
    minPlayers: 1,
    music: 'chill',
    create: (ctx) => new Voxel(ctx),
  });
})();
