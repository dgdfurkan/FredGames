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
      map: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], a: ['Enter'], b: ['ShiftRight'], x: ['ControlRight'], y: ['Slash'], l: [], r: [] },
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
  const GAME_CODES = new Set(['Escape', 'Tab']);
  KB.forEach((s) => Object.values(s.map).forEach((arr) => arr.forEach((c) => GAME_CODES.add(c))));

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

  I.typing = () => {
    const ae = document.activeElement;
    return !!(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable));
  };

  window.addEventListener('keydown', (e) => {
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

  function readPad(c, gp) {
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
      if (!gp || !gp.connected) continue;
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
      if (c.type === 'pad' && c.connected && !seen.has(id)) {
        c.connected = false;
        c.st = {}; c.x = c.y = c.rx = c.ry = 0;
        emit('disconnect', c);
      }
    }
  }
  window.addEventListener('gamepadconnected', () => pollPads());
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
    latch.clear();
    I.esc = escLatch && !blocked;
    escLatch = false;
    pollPads();
    for (const c of I.devs.values()) {
      if (c.type === 'virtual') {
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
    return 'Sol Çubuk';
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
      if (c.id === 'kb1') return '<span class="cap">↑</span><span class="cap">←</span><span class="cap">↓</span><span class="cap">→</span>';
      return [m.up, m.left, m.down, m.right].map((a) => '<span class="cap">' + U.escape(codeName(a[0]).replace('Num ', '')) + '</span>').join('');
    }
    return '<span class="stick">Sol Çubuk</span>';
  };
  I.deviceName = (id) => {
    const c = I.get(id);
    if (c.type === 'kb') return c.scheme.short + ' klavye';
    if (c.type === 'pad') return c.name + ' ' + (c.index + 1);
    if (c.type === 'virtual') return 'Sanal oyuncu';
    return '-';
  };
  I.deviceIcon = (id) => {
    const c = I.get(id);
    return c.type === 'kb' ? 'keyboard' : c.type === 'pad' ? 'pad' : 'user';
  };

  I.rumble = (id, strong, ms) => {
    if (!FG.State || !FG.State.settings.rumble) return;
    const c = I.devs.get(id);
    if (!c || c.type !== 'pad' || !c.connected) return;
    try {
      const gp = navigator.getGamepads()[c.index];
      const va = gp && gp.vibrationActuator;
      if (va && va.playEffect) {
        va.playEffect('dual-rumble', {
          startDelay: 0, duration: ms || 120,
          strongMagnitude: U.clamp(strong == null ? 0.5 : strong, 0, 1),
          weakMagnitude: U.clamp((strong == null ? 0.5 : strong) * 0.8, 0, 1),
        }).catch(() => {});
      }
    } catch (e) { /* titreşim desteklenmiyor */ }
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
