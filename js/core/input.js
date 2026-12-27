/* Fred Party - birleşik giriş: 4 klavye düzeni + oyun kolları (Gamepad API) */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U;
  const BTNS = ['a', 'b', 'x', 'y', 'l', 'r', 'lt', 'rt', 'start', 'back', 'up', 'down', 'left', 'right'];

  const KB = [
    {
      id: 'kb0', short: 'WASD', side: 'Sol el',
      map: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], a: ['Space'], b: ['KeyE'], x: ['KeyQ'], y: ['KeyR'], l: ['KeyZ'], r: ['KeyX'] },
    },
    {
      id: 'kb1', short: 'Oklar', side: 'Sağ el',
      map: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], a: ['Enter'], b: ['ShiftRight'], x: ['ControlRight'], y: ['Slash'], l: ['Comma'], r: ['Period'] },
    },
    {
      id: 'kb2', short: 'IJKL', side: 'Orta',
      map: { up: ['KeyI'], down: ['KeyK'], left: ['KeyJ'], right: ['KeyL'], a: ['KeyH'], b: ['KeyU'], x: ['KeyY'], y: ['KeyO'], l: ['KeyN'], r: ['KeyM'] },
    },
    {
      id: 'kb3', short: 'Numpad', side: 'Sayı tuşları',
      map: { up: ['Numpad8'], down: ['Numpad5', 'Numpad2'], left: ['Numpad4'], right: ['Numpad6'], a: ['Numpad0', 'NumpadEnter'], b: ['NumpadDecimal'], x: ['Numpad7'], y: ['Numpad9'], l: ['Numpad1'], r: ['Numpad3'] },
    },
  ];
  // Ayarlardan değiştirilebilen eylemler (sıra: ekranda görünen sıra)
  const ACTS = ['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'l', 'r'];
  const NEED = ['up', 'down', 'left', 'right', 'a', 'b'];
  const cloneMap = (m) => {
    const o = {};
    ACTS.forEach((k) => (o[k] = (m && Array.isArray(m[k]) ? m[k] : []).slice()));
    return o;
  };
  const DEFAULT_MAPS = KB.map((s) => cloneMap(s.map));
  // Atanamayan tuşlar: menü, işletim sistemi ve kilit tuşları
  const RESERVED = /^(Escape|Tab|CapsLock|NumLock|ScrollLock|Pause|PrintScreen|MetaLeft|MetaRight|OSLeft|OSRight|ContextMenu|Fn|FnLock|F\d+|Unidentified|Backspace)$/;
  const validCode = (c) => typeof c === 'string' && /^[A-Za-z0-9]{2,24}$/.test(c) && !RESERVED.test(c);
  const GAME_CODES = new Set();
  const BOUND = new Set();
  function rebuildCodes() {
    GAME_CODES.clear();
    BOUND.clear();
    ['Escape', 'Tab', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].forEach((c) => GAME_CODES.add(c));
    KB.forEach((s) => Object.values(s.map).forEach((arr) => arr.forEach((c) => { GAME_CODES.add(c); BOUND.add(c); })));
  }
  rebuildCodes();

  // Tuş kodu → ekranda görünen ad. Klavye düzeni okunabiliyorsa harfler oradan gelir.
  const CODE_NAMES = {
    Space: 'Boşluk', Enter: 'Enter', ShiftRight: 'Sağ Shift', ShiftLeft: 'Shift', ControlRight: 'Sağ Ctrl', Slash: '/', Period: '.', Comma: ',',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', NumpadEnter: 'Num Enter', NumpadDecimal: 'Num ,', Escape: 'Esc',
  };
  for (let i = 0; i <= 9; i++) CODE_NAMES['Numpad' + i] = 'Num ' + i;
  let layout = null;
  function codeName(code) {
    if (!code) return '';
    if (layout && layout.has(code) && /^(Key|Digit|Slash|Period|Comma|Semicolon|Quote|Bracket)/.test(code)) {
      const v = layout.get(code);
      if (v && v.trim()) return v.toLocaleUpperCase('tr-TR');
    }
    if (CODE_NAMES[code]) return CODE_NAMES[code];
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    return code;
  }
  try {
    if (navigator.keyboard && navigator.keyboard.getLayoutMap) {
      navigator.keyboard.getLayoutMap().then((m) => { layout = m; }).catch(() => {});
    }
  } catch (e) { /* düzen okunamadı: varsayılan adlar */ }

  const PAD_LABELS = {
    xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', l: 'LB', r: 'RB', lt: 'LT', rt: 'RT', start: 'Menü', back: 'Görünüm' },
    ps: { a: '✕', b: '○', x: '□', y: '△', l: 'L1', r: 'R1', lt: 'L2', rt: 'R2', start: 'Options', back: 'Share' },
    nin: { a: 'B', b: 'A', x: 'Y', y: 'X', l: 'L', r: 'R', lt: 'ZL', rt: 'ZR', start: '+', back: '-' },
  };

  class Ctrl {
    constructor(id, type) {
      this.id = id;
      this.type = type; // 'kb' | 'pad' | 'virtual'
      this.x = 0; this.y = 0; this.rx = 0; this.ry = 0;
      this.st = {}; this.pv = {};
      this.nav = null; this.navHeld = null; this.navT = 0;
      this.connected = true;
      this.name = '';
      this.padType = 'xbox';
      this.index = -1;
      this.hatSeen = false;
      this.lastActive = 0;
      this.rest = null;
      this.num = 0;
    }
    down(b) { return !!this.st[b]; }
    pressed(b) { return !!this.st[b] && !this.pv[b]; }
    released(b) { return !this.st[b] && !!this.pv[b]; }
    anyPressed() {
      for (const b of BTNS) if (this.pressed(b)) return true;
      return false;
    }
  }
  const NULL = new Ctrl('none', 'none');
  NULL.connected = false;

  const I = (FG.Input = { KB, BTNS, devs: new Map(), esc: false, listeners: [], suspended: false });
  const keys = new Set(), latch = new Set();
  let escLatch = false;

  KB.forEach((s, i) => {
    const c = new Ctrl(s.id, 'kb');
    c.scheme = s;
    c.name = s.short + ' klavye';
    c.index = i;
    I.devs.set(s.id, c);
  });

  // ---------- Klavye düzenleri: kayıt, ad, atama ----------
  I.ACTS = ACTS;
  I.NEED = NEED;
  I.validCode = validCode;
  I.capture = null;
  I.isKeyDown = (code) => keys.has(code);
  I.schemeOn = (s) => !!(s.map.a && s.map.a.length);
  function nameScheme(s, i) {
    const m = s.map;
    const mv = [m.up[0], m.left[0], m.down[0], m.right[0]];
    if (!I.schemeOn(s) && mv.every((c) => !c)) s.short = 'Kapalı';
    else if (mv.every((c) => c && c.indexOf('Arrow') === 0)) s.short = 'Oklar';
    else if (mv.every((c) => c && c.indexOf('Numpad') === 0)) s.short = 'Numpad';
    else s.short = mv.map((c) => (c ? codeName(c).replace('Num ', '') : '·')).join('');
    if (s.short.length > 8) s.short = 'Klavye ' + (i + 1);
    s.side = 'Klavye ' + (i + 1);
    const c = I.devs.get(s.id);
    if (c) c.name = s.short + ' klavye';
  }
  I.renameSchemes = () => KB.forEach(nameScheme);
  I.keysData = () => {
    const o = {};
    KB.forEach((s) => (o[s.id] = cloneMap(s.map)));
    return o;
  };
  // Kayıtlı düzeni yükler; bozuk ya da çakışan girişleri atar
  I.loadKeys = (d) => {
    const seen = new Set();
    KB.forEach((s, i) => {
      const src = d && typeof d === 'object' && d[s.id] && typeof d[s.id] === 'object' ? d[s.id] : DEFAULT_MAPS[i];
      const m = {};
      ACTS.forEach((k) => {
        const arr = Array.isArray(src[k]) ? src[k] : [];
        m[k] = arr.filter((c) => validCode(c) && !seen.has(c)).slice(0, 3);
        m[k].forEach((c) => seen.add(c));
      });
      s.map = m;
    });
    rebuildCodes();
    I.renameSchemes();
  };
  I.resetKeys = (preset) => I.loadKeys(preset ? I.PRESETS[preset].maps : null);
  // Bir tuşu atar. Tuş başka bir yerde kullanılıyorsa iki atama yer değiştirir.
  // Dönen değer: { swapped: {sid, act} | null }
  I.setKey = (sid, act, code) => {
    const s = KB.find((x) => x.id === sid);
    if (!s || ACTS.indexOf(act) < 0 || !validCode(code)) return null;
    const old = s.map[act].slice();
    let swapped = null;
    for (const o of KB) {
      for (const k of ACTS) {
        if (o === s && k === act) continue;
        const j = o.map[k].indexOf(code);
        if (j < 0) continue;
        o.map[k].splice(j, 1);
        const give = old.find((c) => c !== code && o.map[k].indexOf(c) < 0);
        if (give) o.map[k].unshift(give);
        swapped = { sid: o.id, act: k, code: give || null };
      }
    }
    s.map[act] = [code];
    rebuildCodes();
    I.renameSchemes();
    return { swapped };
  };
  I.clearKey = (sid, act) => {
    const s = KB.find((x) => x.id === sid);
    if (!s || NEED.indexOf(act) >= 0) return false;
    s.map[act] = [];
    rebuildCodes();
    I.renameSchemes();
    return true;
  };
  I.defaultMaps = () => {
    const o = {};
    KB.forEach((s, i) => (o[s.id] = cloneMap(DEFAULT_MAPS[i])));
    return o;
  };
  I.presetMaps = (k) => {
    const pr = I.PRESETS[k];
    if (!pr || !pr.maps) return I.defaultMaps();
    const o = {};
    KB.forEach((s) => (o[s.id] = cloneMap(pr.maps[s.id])));
    return o;
  };
  // Kapalı bir düzeni standart tuşlarıyla açar; başka yerde kullanılan tuşlar atlanır
  I.enableScheme = (sid) => {
    const i = KB.findIndex((x) => x.id === sid);
    if (i < 0) return;
    const s = KB[i];
    ACTS.forEach((k) => {
      const mine = new Set(s.map[k]);
      s.map[k] = DEFAULT_MAPS[i][k].filter((c) => mine.has(c) || !BOUND.has(c));
      s.map[k].forEach((c) => BOUND.add(c));
    });
    rebuildCodes();
    I.renameSchemes();
  };
  I.disableScheme = (sid) => {
    const s = KB.find((x) => x.id === sid);
    if (!s) return;
    ACTS.forEach((k) => (s.map[k] = []));
    rebuildCodes();
    I.renameSchemes();
  };
  const M = (up, down, left, right, a, b, x, y, l, r) => ({ up, down, left, right, a, b, x, y, l, r });
  I.PRESETS = {
    std: { name: 'Standart', desc: 'WASD, oklar, IJKL ve sayı tuşları. Dört kişiye kadar.', maps: null },
    duo: {
      name: 'Tek Klavyede İki Kişi',
      desc: 'Soldaki oyuncu WASD ile, sağdaki oyuncu oklarla oynar. Sağdaki oyuncunun aksiyon tuşları sol elinin altındadır.',
      maps: {
        kb0: M(['KeyW'], ['KeyS'], ['KeyA'], ['KeyD'], ['Space'], ['KeyE'], ['KeyQ'], ['KeyR'], ['KeyZ'], ['KeyX']),
        kb1: M(['ArrowUp'], ['ArrowDown'], ['ArrowLeft'], ['ArrowRight'], ['Period'], ['Comma'], ['KeyM'], ['KeyL'], ['KeyK'], ['Semicolon']),
        kb2: M(['Numpad8'], ['Numpad5', 'Numpad2'], ['Numpad4'], ['Numpad6'], ['Numpad0', 'NumpadEnter'], ['NumpadDecimal'], ['Numpad7'], ['Numpad9'], ['Numpad1'], ['Numpad3']),
        kb3: M([], [], [], [], [], [], [], [], [], []),
      },
    },
    wide: {
      name: 'Geniş Aralık',
      desc: 'İki oyuncu klavyenin iki ucunda oturur: biri WASD ve sol Shift, diğeri sayı tuşları ve Num 0.',
      maps: {
        kb0: M(['KeyW'], ['KeyS'], ['KeyA'], ['KeyD'], ['ShiftLeft'], ['ControlLeft'], ['KeyQ'], ['KeyE'], ['KeyZ'], ['KeyX']),
        kb1: M(['Numpad8'], ['Numpad5', 'Numpad2'], ['Numpad4'], ['Numpad6'], ['Numpad0'], ['NumpadEnter'], ['Numpad7'], ['Numpad9'], ['Numpad1'], ['Numpad3']),
        kb2: M(['ArrowUp'], ['ArrowDown'], ['ArrowLeft'], ['ArrowRight'], ['Enter'], ['ShiftRight'], ['ControlRight'], ['Slash'], ['Comma'], ['Period']),
        kb3: M([], [], [], [], [], [], [], [], [], []),
      },
    },
  };
  I.renameSchemes();

  // Menü yedeği: oklar, Enter ve Backspace hiçbir düzene bağlı değilse menülerde yine çalışır
  const MENU_KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'Enter', b: 'Backspace' };
  const menuDev = new Ctrl('kbm', 'kbm');
  I.menuDev = menuDev;

  I.typing = () => {
    const ae = document.activeElement;
    return !!(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable));
  };

  window.addEventListener('keydown', (e) => {
    // tuş atama ekranı dinliyorsa tuş oyuna gitmez
    if (I.capture) {
      e.preventDefault();
      if (!e.repeat) {
        const fn = I.capture;
        try { fn(e.code); } catch (er) { console.warn(er); }
      }
      return;
    }
    if (I.typing()) return;
    if (GAME_CODES.has(e.code) || e.code === 'Backspace') e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') { escLatch = true; return; }
    keys.add(e.code);
    latch.add(e.code);
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });

  function detectType(id) {
    const s = id.toLowerCase();
    if (/054c|playstation|dualsense|dualshock|wireless controller|ps4|ps5/.test(s)) return 'ps';
    if (/057e|pro controller|joy-con|nintendo|switch/.test(s)) return 'nin';
    return 'xbox';
  }
  function padName(id, type) {
    if (type === 'ps') return 'PlayStation kolu';
    if (type === 'nin') return 'Nintendo kolu';
    if (/xbox|xinput|045e/i.test(id)) return 'Xbox kolu';
    return 'Oyun kolu';
  }
  function dz(x, y, d) {
    const m = Math.hypot(x, y);
    if (m < d) return [0, 0];
    const k = Math.min(1, (m - d) / (1 - d)) / m;
    return [x * k, y * k];
  }
  function emit(type, c) {
    for (const fn of I.listeners) {
      try { fn(type, c); } catch (e) { console.warn(e); }
    }
  }
  I.on = (fn) => I.listeners.push(fn);

  // Standart dışı kollarda dinlenme konumu ±1 olan eksenleri (tetik gibi) sıfıra çeker
  function axis(gp, c, i) {
    let v = gp.axes[i] || 0;
    if (gp.mapping !== 'standard' && c.rest && Math.abs(c.rest[i] || 0) > 0.6) {
      v = (v - c.rest[i]) * 0.5 * Math.sign(-c.rest[i]);
      if (Math.abs(v) < 0.3) v = 0;
    }
    return v;
  }

  // ---------- Elle tanıtılan kollar ----------
  // Standart eşleme vermeyen ya da tuşları karışık gelen kollar Kol Testi'nde tuş tuş tanıtılır.
  // Eşleme kolun kimliğiyle saklanır. Bağ: { b: tuş no } ya da { a: eksen no, s: ±1 } ya da
  // { a: eksen no, v: değer } (yön tuşunu tek eksende değerle bildiren kollar için).
  const PADMAP_KEY = 'fg_padmaps';
  I.PAD_ACTS = ['a', 'b', 'x', 'y', 'up', 'down', 'left', 'right', 'l', 'r', 'start'];
  I.padMaps = {};
  const validBind = (k) => k && typeof k === 'object' &&
    ((Number.isInteger(k.b) && k.b >= 0 && k.b < 64) ||
      (Number.isInteger(k.a) && k.a >= 0 && k.a < 32 && ((k.s === 1 || k.s === -1) || (typeof k.v === 'number' && isFinite(k.v)))));
  try {
    const d = JSON.parse(localStorage.getItem(PADMAP_KEY) || '{}');
    if (d && typeof d === 'object') {
      for (const id in d) {
        const m = d[id], o = {};
        if (!m || typeof m !== 'object') continue;
        for (const k of I.PAD_ACTS) if (validBind(m[k])) o[k] = m[k];
        if (o.a && o.up && o.down && o.left && o.right) I.padMaps[String(id).slice(0, 200)] = o;
      }
    }
  } catch (e) { /* bozuk kayıt: yok say */ }
  const savePadMaps = () => {
    try { localStorage.setItem(PADMAP_KEY, JSON.stringify(I.padMaps)); } catch (e) { /* dolu: yok say */ }
  };
  I.setPadMap = (gpId, m) => {
    const o = {};
    for (const k of I.PAD_ACTS) if (validBind(m && m[k])) o[k] = m[k];
    if (!(o.a && o.up && o.down && o.left && o.right)) return false;
    I.padMaps[String(gpId).slice(0, 200)] = o;
    savePadMaps();
    return true;
  };
  I.clearPadMap = (gpId) => {
    delete I.padMaps[String(gpId).slice(0, 200)];
    savePadMaps();
  };
  I.padMapFor = (gpId) => I.padMaps[String(gpId || '').slice(0, 200)] || null;
  // Bağın gücü: 0 basılı değil, 0-1 arası basılı (eksende ne kadar itildiği)
  I.bindVal = (gp, k) => {
    if (!k) return 0;
    if (k.b != null) {
      const x = gp.buttons[k.b];
      return x && (x.pressed || x.value > 0.5) ? 1 : 0;
    }
    const v = gp.axes[k.a];
    if (typeof v !== 'number') return 0;
    if (k.v != null) return Math.abs(v - k.v) < 0.09 ? 1 : 0;
    const t = v * k.s;
    return t > 0.5 ? Math.min(1, t) : 0;
  };
  function readMapped(c, gp, m) {
    const st = c.st;
    const on = (k) => I.bindVal(gp, m[k]) > 0;
    st.a = on('a'); st.b = on('b'); st.x = on('x'); st.y = on('y');
    st.l = on('l'); st.r = on('r'); st.start = on('start');
    st.lt = st.rt = st.back = false;
    st.up = on('up'); st.down = on('down'); st.left = on('left'); st.right = on('right');
    // aynı eksene bağlı karşılıklı yönler çubuktur: hareket analog okunur
    const stickAx = (neg, pos) => neg && pos && neg.a != null && pos.a != null && neg.a === pos.a && neg.s && pos.s && neg.s === -pos.s;
    let mx = (st.right ? 1 : 0) - (st.left ? 1 : 0);
    let my = (st.down ? 1 : 0) - (st.up ? 1 : 0);
    if (stickAx(m.left, m.right) || stickAx(m.up, m.down)) {
      const ax = stickAx(m.left, m.right) ? (gp.axes[m.right.a] || 0) * m.right.s : mx;
      const ay = stickAx(m.up, m.down) ? (gp.axes[m.down.a] || 0) * m.down.s : my;
      [mx, my] = dz(U.clamp(ax, -1, 1), U.clamp(ay, -1, 1), 0.24);
    } else if (mx && my) { mx *= Math.SQRT1_2; my *= Math.SQRT1_2; }
    c.x = mx; c.y = my; c.rx = 0; c.ry = 0;
  }

  function readPad(c, gp) {
    const pm = I.padMapFor(c.gpId);
    if (pm) { readMapped(c, gp, pm); return; }
    const st = c.st;
    const b = (i) => {
      const x = gp.buttons[i];
      return x ? x.pressed || x.value > 0.5 : false;
    };
    const val = (i) => (gp.buttons[i] ? gp.buttons[i].value : 0);
    let [ax, ay] = dz(axis(gp, c, 0), axis(gp, c, 1), 0.24);
    let [rx, ry] = dz(axis(gp, c, 2), axis(gp, c, 3), 0.22);
    st.a = b(0); st.b = b(1); st.x = b(2); st.y = b(3);
    st.l = b(4); st.r = b(5);
    st.lt = val(6) > 0.35 || b(6);
    st.rt = val(7) > 0.35 || b(7);
    st.back = b(8); st.start = b(9);
    let du = b(12), dd = b(13), dl = b(14), dr = b(15);
    if (gp.mapping !== 'standard' && gp.axes.length >= 10) {
      const h = gp.axes[9];
      if (h > 1.5) c.hatSeen = true;
      if (c.hatSeen && h >= -1.05 && h <= 1.05) {
        const k = Math.round((h + 1) / (2 / 7));
        const dirs = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
        const d = dirs[k];
        if (d) {
          if (d[1] < 0) du = true;
          if (d[1] > 0) dd = true;
          if (d[0] < 0) dl = true;
          if (d[0] > 0) dr = true;
        }
      }
    }
    let mx = ax, my = ay;
    if (du || dd || dl || dr) {
      mx = (dr ? 1 : 0) - (dl ? 1 : 0);
      my = (dd ? 1 : 0) - (du ? 1 : 0);
      if (mx && my) { mx *= Math.SQRT1_2; my *= Math.SQRT1_2; }
    }
    c.x = mx; c.y = my; c.rx = rx; c.ry = ry;
    st.up = du || ay < -0.5;
    st.down = dd || ay > 0.5;
    st.left = dl || ax < -0.5;
    st.right = dr || ax > 0.5;
  }

  let padCounter = 0;
  function pollPads() {
    let pads = [];
    try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
    const seen = new Set();
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i];
      // eski tarayıcılarda connected alanı olmayabilir: yalnızca açıkça false ise atla
      if (!gp || gp.connected === false) continue;
      const id = 'gp' + gp.index;
      seen.add(id);
      let c = I.devs.get(id);
      const fresh = !c || !c.connected;
      if (!c) {
        c = new Ctrl(id, 'pad');
        I.devs.set(id, c);
      }
      if (fresh || c.gpId !== gp.id) {
        c.gpId = gp.id;
        c.padType = detectType(gp.id);
        c.name = padName(gp.id, c.padType);
        c.index = gp.index;
        c.connected = true;
        c.rest = Array.from(gp.axes);
        c.st = {}; c.pv = {};
        c.num = ++padCounter;
        emit('connect', c);
      }
      readPad(c, gp);
    }
    for (const [id, c] of I.devs) {
      if (c.type === 'pad' && !c.phone && c.connected && !seen.has(id)) {
        c.connected = false;
        c.st = {}; c.x = c.y = c.rx = c.ry = 0;
        emit('disconnect', c);
      }
    }
  }
  // Bağlanma olayında okuma yapılmaz: kolu uyandıran ilk basış bir sonraki karede
  // "yeni basıldı" olarak görülsün diye kol yalnızca I.update içinde okunur.
  // Olay yine dinlenir; bazı tarayıcılar kolu ancak bu olaydan sonra listeler.
  window.addEventListener('gamepadconnected', () => { I.padEvent = performance.now(); });
  window.addEventListener('gamepaddisconnected', () => pollPads());

  function updateNav(c, dt) {
    const st = c.st;
    const dir = st.up ? 'up' : st.down ? 'down' : st.left ? 'left' : st.right ? 'right' : null;
    c.nav = null;
    if (dir && dir !== c.navHeld) {
      c.nav = dir; c.navHeld = dir; c.navT = 0.38;
    } else if (dir) {
      c.navT -= dt;
      if (c.navT <= 0) { c.nav = dir; c.navT = 0.11; }
    } else c.navHeld = null;
  }

  // ---------- Telefon kolları ----------
  // Paket (8 bayt): [0] sürüm 0xF1, [1] sıra, [2] basılı tuşlar, [3] x, [4] y (int8),
  // [5] A/B basış sayacı, [6] X/Y sayacı, [7] Menü/Geri sayacı (4'er bit).
  // Sayaçlar sayesinde iki paket arasında basılıp bırakılan tuş da kaçmaz.
  const PH_BTN = ['a', 'b', 'x', 'y', 'start', 'back', 'l', 'r'];
  I.PH_BTN = PH_BTN;
  I.phone = (pid) => {
    const id = 'ph' + String(pid).replace(/[^a-z0-9]/gi, '').slice(0, 12);
    let c = I.devs.get(id);
    if (!c) {
      c = new Ctrl(id, 'pad');
      c.phone = true;
      c.padType = 'xbox';
      c.name = 'Telefon';
      c.gpId = 'phone:' + id;
      c.connected = false;
      c.net = { mask: 0, x: 0, y: 0, cnt: null, hits: 0, seq: -1, at: 0 };
      I.devs.set(id, c);
    }
    return c;
  };
  I.phoneOnline = (c, on) => {
    if (!c || !c.phone || c.connected === on) return;
    if (on) {
      const used = new Set(I.list().filter((d) => d.phone && d !== c).map((d) => d.index));
      let n = 0;
      while (used.has(n)) n++;
      c.index = n;
      c.num = n + 1;
      c.connected = true;
      c.st = {}; c.pv = {};
      // net olduğu gibi kalır: telefonu uyandıran basış kaybolmasın
      emit('connect', c);
    } else {
      c.connected = false;
      c.st = {}; c.x = c.y = c.rx = c.ry = 0;
      c.net.mask = 0; c.net.hits = 0;
      emit('disconnect', c);
    }
  };
  I.phoneInput = (c, d) => {
    if (!c || !d || d.length < 8 || d[0] !== 0xf1) return;
    const n = c.net;
    if (n.seq >= 0) {
      const ds = (d[1] - n.seq) & 255;
      if (ds === 0 || ds > 128) return; // eski ya da tekrar gelen paket
    }
    n.seq = d[1];
    n.at = performance.now();
    const cnt = [d[5] & 15, d[5] >> 4, d[6] & 15, d[6] >> 4, d[7] & 15, d[7] >> 4];
    if (n.cnt) for (let i = 0; i < 6; i++) if (cnt[i] !== n.cnt[i]) n.hits |= 1 << i;
    n.cnt = cnt;
    n.mask = d[2];
    n.x = (d[3] << 24 >> 24) / 127;
    n.y = (d[4] << 24 >> 24) / 127;
  };
  function readPhone(c) {
    const n = c.net, st = c.st;
    if (!c.connected) return;
    for (let i = 0; i < PH_BTN.length; i++) st[PH_BTN[i]] = !!(n.mask & (1 << i)) || !!(n.hits & (1 << i));
    n.hits = 0;
    const [x, y] = dz(U.clamp(n.x, -1, 1), U.clamp(n.y, -1, 1), 0.18);
    c.x = x; c.y = y; c.rx = 0; c.ry = 0;
    st.up = y < -0.5; st.down = y > 0.5; st.left = x < -0.5; st.right = x > 0.5;
  }

  I.update = function (dt) {
    const now = performance.now();
    for (const c of I.devs.values()) {
      const t = c.pv; c.pv = c.st; c.st = t;
      for (const b of BTNS) c.st[b] = false;
    }
    const blocked = I.typing() || I.suspended;
    for (const s of KB) {
      const c = I.devs.get(s.id);
      if (!blocked) {
        for (const b in s.map) c.st[b] = s.map[b].some((k) => keys.has(k) || latch.has(k));
      }
      let x = (c.st.right ? 1 : 0) - (c.st.left ? 1 : 0);
      let y = (c.st.down ? 1 : 0) - (c.st.up ? 1 : 0);
      if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      c.x = x; c.y = y; c.rx = 0; c.ry = 0;
    }
    {
      const c = menuDev;
      const t = c.pv; c.pv = c.st; c.st = t;
      for (const b of BTNS) c.st[b] = false;
      if (!blocked) {
        for (const b in MENU_KEYS) {
          const k = MENU_KEYS[b];
          c.st[b] = !BOUND.has(k) && (keys.has(k) || latch.has(k));
        }
      }
      updateNav(c, dt);
    }
    latch.clear();
    I.esc = escLatch && !blocked;
    escLatch = false;
    pollPads();
    for (const c of I.devs.values()) {
      if (c.phone) readPhone(c);
      else if (c.type === 'virtual') {
        const v = c.vin || {};
        for (const b of BTNS) c.st[b] = b === 'x' ? !!v.bx : b === 'y' ? !!v.by : !!v[b];
        c.x = v.x != null ? v.x : (c.st.right ? 1 : 0) - (c.st.left ? 1 : 0);
        c.y = v.y != null ? v.y : (c.st.down ? 1 : 0) - (c.st.up ? 1 : 0);
        c.rx = v.rx || 0; c.ry = v.ry || 0;
        if (v.x != null) { c.st.left = c.st.left || v.x < -0.5; c.st.right = c.st.right || v.x > 0.5; }
        if (v.y != null) { c.st.up = c.st.up || v.y < -0.5; c.st.down = c.st.down || v.y > 0.5; }
      }
      updateNav(c, dt);
      if (c.anyPressed() || Math.abs(c.x) > 0.3 || Math.abs(c.y) > 0.3) c.lastActive = now;
    }
  };

  I.get = (id) => I.devs.get(id) || NULL;
  I.list = () => [...I.devs.values()].filter((c) => c.connected);
  I.pads = () => [...I.devs.values()].filter((c) => c.type === 'pad' && c.connected).sort((a, b) => a.index - b.index);
  I.anyPressed = (b) => {
    for (const c of I.devs.values()) if (c.connected && c.pressed(b)) return c;
    return null;
  };
  I.pausePressed = () => {
    if (I.esc) return true;
    for (const c of I.devs.values()) if (c.connected && c.type !== 'kb' && c.pressed('start')) return true;
    return false;
  };

  I.codeName = codeName;
  I.label = (id, b) => {
    const c = I.get(id);
    if (c.type === 'kb') {
      const arr = c.scheme.map[b];
      return arr && arr.length ? codeName(arr[0]) : '';
    }
    if (c.type === 'pad') return (PAD_LABELS[c.padType] || PAD_LABELS.xbox)[b] || b.toUpperCase();
    return PAD_LABELS.xbox[b] || b.toUpperCase();
  };
  I.has = (id, b) => {
    const c = I.get(id);
    if (c.type === 'kb') return !!(c.scheme.map[b] && c.scheme.map[b].length);
    return true;
  };
  I.moveLabel = (id) => {
    const c = I.get(id);
    if (c.type === 'kb') {
      const m = c.scheme.map;
      return [m.up, m.left, m.down, m.right].map((a) => codeName(a[0])).join(' ');
    }
    return c.phone ? 'Ekrandaki Çubuk' : 'Sol Çubuk';
  };
  // HTML tuş görselleri
  const GCLS = { a: 'a', b: 'b', x: 'x', y: 'y' };
  I.glyph = (id, b, sm) => {
    const c = I.get(id);
    const esc = U.escape;
    if (c.type === 'kb' || c.type === 'none') {
      const lab = c.type === 'kb' ? I.label(id, b) : b.toUpperCase();
      return lab ? '<span class="cap' + (sm ? ' sm' : '') + '">' + esc(lab) + '</span>' : '';
    }
    const lab = I.label(id, b);
    let cls = GCLS[b] ? 'btnglyph ' + GCLS[b] : 'btnglyph st';
    if (c.padType === 'nin' && GCLS[b]) cls = 'btnglyph st';
    return '<span class="' + cls + '">' + esc(lab) + '</span>';
  };
  I.moveGlyph = (id) => {
    const c = I.get(id);
    if (c.type === 'kb') {
      const m = c.scheme.map;
      return [m.up, m.left, m.down, m.right].map((a) => '<span class="cap">' + U.escape(codeName(a[0]).replace('Num ', '')) + '</span>').join('');
    }
    return '<span class="stick">' + (c.phone ? 'Ekrandaki Çubuk' : 'Sol Çubuk') + '</span>';
  };
  I.deviceName = (id) => {
    const c = I.get(id);
    if (c.type === 'kb') return c.scheme.short + ' klavye';
    if (c.phone) return 'Telefon ' + (c.index + 1);
    if (c.type === 'pad') return c.name + ' ' + (c.index + 1);
    if (c.type === 'virtual') return 'Sanal oyuncu';
    return '-';
  };
  I.deviceIcon = (id) => {
    const c = I.get(id);
    return c.type === 'kb' ? 'keyboard' : c.phone ? 'phone' : c.type === 'pad' ? 'pad' : 'user';
  };

  // ---------- Titreşim ----------
  // Her cihazın bir önceliği vardır: güçlü bir desen çalarken zayıf sarsıntı onu kesemez.
  // Desen: [titre, bekle, titre, ...] ms
  const FEEL = {
    lose: { s: 1, w: 1, lv: 4, pat: [240, 70, 240, 70, 460] },   // turu kaybetti
    oops: { s: 0.9, w: 1, lv: 3, pat: [180, 60, 180] },          // yanlış ya da erken bastı
    win: { s: 0.35, w: 0.7, lv: 2, pat: [60, 70, 110] },         // turu aldı
    beat: { s: 0.55, w: 0.2, lv: 1, pat: [60, 90, 80] },         // kalp atışı: gerilim
  };
  const canFeel = (c) => !!c && c.type === 'pad' && c.connected && FG.State && FG.State.settings.rumble;
  // Yeni titreşim çalan titreşimi ezebilir mi? Ezebiliyorsa süresini kaydeder
  function claim(c, lv, ms) {
    const now = performance.now();
    if (now < (c.feelUntil || 0) && lv < (c.feelLv || 0)) return false;
    c.feelLv = lv;
    c.feelUntil = now + ms;
    c.feelId = (c.feelId || 0) + 1;
    return true;
  }
  function padPulse(c, strong, weak, ms) {
    try {
      const gp = navigator.getGamepads()[c.index];
      if (!gp) return;
      const va = gp.vibrationActuator;
      if (va && va.playEffect) {
        const r = va.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: U.clamp(strong, 0, 1), weakMagnitude: U.clamp(weak, 0, 1) });
        if (r && r.catch) r.catch(() => {});
      } else if (gp.hapticActuators && gp.hapticActuators[0] && gp.hapticActuators[0].pulse) {
        gp.hapticActuators[0].pulse(U.clamp(strong, 0, 1), ms);
      }
    } catch (e) { /* titreşim desteklenmiyor */ }
  }
  I.rumble = (id, strong, ms) => {
    const c = I.devs.get(id);
    if (!canFeel(c)) return;
    const s = U.clamp(strong == null ? 0.5 : strong, 0, 1);
    const d = Math.round(U.clamp(ms || 120, 20, 600));
    const now = performance.now();
    // telefona art arda gelen küçük sarsıntılar seyreltilir; daha güçlüsü her zaman geçer
    if (c.phone && now - (c.buzzAt || 0) < 70 && s <= (c.buzzS || 0) + 0.1) return;
    if (!claim(c, s >= 0.7 ? 2 : 1, d)) return;
    if (c.phone) {
      if (!c.send) return;
      c.buzzAt = now;
      c.buzzS = s;
      c.send({ t: 'buzz', ms: d, s });
    } else padPulse(c, s, s * 0.8, d);
  };
  // Hazır desen: 'lose' | 'oops' | 'win' | 'beat'. msg telefonda büyük yazıyla görünür ("Geç Kaldın" gibi)
  I.feel = (id, kind, msg) => {
    const c = I.devs.get(id), f = FEEL[kind];
    if (!f || !c || !c.connected) return false;
    // yazı ve ekran parlaması titreşim ayarı kapalıyken de telefona gider
    if (c.phone && FG.State && !FG.State.settings.rumble) {
      if (msg && c.send) c.send({ t: 'feel', k: kind, m: String(msg).slice(0, 24), q: 1 });
      return false;
    }
    if (!canFeel(c)) return false;
    if (!claim(c, f.lv, f.pat.reduce((a, b) => a + b, 0))) return false;
    if (c.phone) {
      if (c.send) c.send({ t: 'feel', k: kind, m: msg ? String(msg).slice(0, 24) : '' });
      return true;
    }
    const my = c.feelId;
    let at = 0;
    f.pat.forEach((d, i) => {
      if (i % 2 === 0) {
        if (!at) padPulse(c, f.s, f.w, d);
        else setTimeout(() => { if (c.feelId === my) padPulse(c, f.s, f.w, d); }, at);
      }
      at += d;
    });
    return true;
  };

  // Test ve geliştirme için sanal kol
  I.virtual = (id) => {
    let c = I.devs.get(id);
    if (!c) {
      c = new Ctrl(id, 'virtual');
      c.name = 'Sanal';
      c.vin = {};
      I.devs.set(id, c);
    }
    return c;
  };
  I.Ctrl = Ctrl;
})();
