/* Fred Party - DOM arayüzü çatısı: gezinme, açılış, ana menü, lobi (karakter seçimi), mod ve çift seçimi */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, A = FG.Audio, I = FG.Input, S = FG.State, IC = FG.Icons;
  const CH = FG.Char;
  const UI = (FG.UI = { cur: null, screens: {}, focus: null, overlay: null });
  const stage = document.getElementById('stage');
  const esc = U.escape;
  const ico = (n, c) => IC.svg(n, c);
  UI.ico = ico;

  function h(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  UI.h = h;

  // ---------- Gezinme ----------
  UI.navRoot = () => (UI.overlay ? UI.overlay : UI.cur && UI.cur.el);
  UI.focusables = () => {
    const r = UI.navRoot();
    if (!r) return [];
    return [...r.querySelectorAll('.nav')].filter((e) => !e.classList.contains('disabled') && e.offsetParent !== null);
  };
  UI.setFocus = (el, silent) => {
    if (UI.focus === el) return;
    if (UI.focus) UI.focus.classList.remove('focused');
    UI.focus = el;
    if (el) {
      el.classList.add('focused');
      if (!silent) A.play('nav');
      if (el._onFocus) el._onFocus();
    }
  };
  UI.move = (dir) => {
    const list = UI.focusables();
    if (!list.length) return;
    if (!UI.focus || !list.includes(UI.focus)) {
      UI.setFocus(list[0]);
      return;
    }
    const r0 = UI.focus.getBoundingClientRect();
    const cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    let best = null, bs = Infinity;
    for (const e of list) {
      if (e === UI.focus) continue;
      const r = e.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      let main, side;
      if (dir === 'left') { if (dx >= -2) continue; main = -dx; side = Math.abs(dy); }
      else if (dir === 'right') { if (dx <= 2) continue; main = dx; side = Math.abs(dy); }
      else if (dir === 'up') { if (dy >= -2) continue; main = -dy; side = Math.abs(dx); }
      else { if (dy <= 2) continue; main = dy; side = Math.abs(dx); }
      const sc = main + side * 2.4;
      if (sc < bs) { bs = sc; best = e; }
    }
    if (best) UI.setFocus(best);
  };
  UI.activate = (el) => {
    if (!el || el.classList.contains('disabled')) {
      A.play('error');
      return;
    }
    el.classList.add('pressed');
    setTimeout(() => el.classList.remove('pressed'), 130);
    if (!el._silent) A.play('select');
    if (el._act) el._act();
  };
  // Buton: label, act, {icon, cls, kbd}
  UI.btn = (label, act, o) => {
    o = typeof o === 'string' ? { cls: o } : o || {};
    const cls = o.cls || 'btn';
    const inner = cls.indexOf('btn') === 0 || cls.indexOf('btn ') >= 0
      ? (o.icon ? '<span class="bi">' + ico(o.icon) + '</span>' : '') + '<span class="bt">' + label + '</span>' + (o.kbd ? '<span class="bk">' + o.kbd + '</span>' : '')
      : label;
    const e = h('div', cls + ' nav', inner);
    e._act = act;
    e.addEventListener('click', (ev) => {
      ev.stopPropagation();
      UI.setFocus(e, true);
      UI.activate(e);
    });
    e.addEventListener('mouseenter', () => { if (UI.navRoot() && UI.navRoot().contains(e)) UI.setFocus(e); });
    return e;
  };
  UI.genericNav = (devs) => {
    devs = devs || I.list().concat([I.menuDev]);
    for (const c of devs) {
      if (c.nav) {
        if (UI.focus && UI.focus._adj && (c.nav === 'left' || c.nav === 'right')) {
          UI.focus._adj(c.nav === 'left' ? -1 : 1);
          A.play('nav');
        } else UI.move(c.nav);
      }
      if (c.pressed('a')) UI.activate(UI.focus);
      else if (c.pressed('b')) UI.backAction();
    }
    if (I.esc) UI.backAction();
  };
  UI.backAction = () => {
    if (UI.overlay && UI.overlay._back) UI.overlay._back();
    else if (!UI.overlay && UI.cur && UI.cur.back) {
      A.play('back');
      UI.cur.back();
    }
  };

  // Biri metin kutusuna yazarken klavye tuşları zaten oyuna gitmez (Input bunları keser).
  // Ekranlar yine çalışır: kollar ve telefonlar o sırada katılabilir, gezinebilir.
  UI.update = (dt) => {
    if (UI.overlay) {
      if (UI.overlay._tick) UI.overlay._tick(dt);
      if (UI.overlay._update && UI.overlay._update(dt) === true) return;
      UI.genericNav();
      return;
    }
    const scr = UI.cur;
    if (scr && scr.tick) scr.tick(dt);
    if (scr && scr.update && scr.update(dt) === true) return;
    UI.genericNav();
  };

  UI.show = (name, params) => {
    const scr = UI.screens[name];
    if (!scr) return;
    if (UI.cur && UI.cur.exit) UI.cur.exit();
    for (const k in UI.screens) UI.screens[k].el.classList.remove('active');
    UI.cur = scr;
    UI.curName = name;
    if (UI.focus) UI.focus.classList.remove('focused');
    UI.focus = null;
    FG.MenuBG.scene = scr.bg || 'plain';
    if (scr.enter) scr.enter(params || {});
    void scr.el.offsetWidth;
    scr.el.classList.add('active');
    const first = scr.defaultFocus ? scr.defaultFocus() : UI.focusables()[0];
    if (first) UI.setFocus(first, true);
  };
  UI.hideScreens = () => {
    for (const k in UI.screens) UI.screens[k].el.classList.remove('active');
    if (UI.cur && UI.cur.exit) UI.cur.exit();
    UI.cur = null;
    UI.curName = null;
  };
  UI.screen = function (name, cls) {
    const el = h('div', 'screen ' + (cls || name));
    stage.appendChild(el);
    const scr = { el, name };
    UI.screens[name] = scr;
    return scr;
  };
  const screen = UI.screen;

  // Başlık bloğu ve adım göstergesi
  UI.head = (kicker, title, lede, step) => {
    let steps = '';
    if (step) {
      const names = ['Oyuncular', 'Mod', 'Oyun'];
      steps = '<div class="steps">' + names.map((n, i) => (i ? '<span class="sep"></span>' : '') + '<span class="st' + (i + 1 === step ? ' on' : i + 1 < step ? ' done' : '') + '"><i>' + (i + 1 < step ? '✓' : i + 1) + '</i>' + n + '</span>').join('') + '</div>';
    }
    return '<div class="head"><div><div class="kicker">' + kicker + '</div><div class="title-xl">' + title + '</div>' + (lede ? '<div class="lede">' + lede + '</div>' : '') + '</div>' + steps + '</div>';
  };
  // Genel ipucu çubuğu: kol düğmesi + klavye karşılığı
  const KB_EQ = { a: 'Enter', b: 'Esc', x: 'Q', y: 'R', start: 'Esc' };
  UI.hintsHTML = (items) => '<div class="hints">' + items.map(([b, t]) => {
    if (b === 'lr') return '<span class="h"><span class="btnglyph st">LB</span><span class="btnglyph st">RB</span><b>' + t + '</b></span>';
    if (b === 'move') return '<span class="h"><span class="btnglyph st">◀ ▶</span><b>' + t + '</b></span>';
    const g = b === 'start' ? '<span class="btnglyph st">Menü</span>' : '<span class="btnglyph ' + b + '">' + b.toUpperCase() + '</span>';
    return '<span class="h">' + g + '<span class="or">/</span><span class="cap dark">' + (KB_EQ[b] || b) + '</span><b>' + t + '</b></span>';
  }).join('') + '</div>';

  // ---------- Bildirim ----------
  UI.toast = (msg, kind, icon) => {
    const box = document.getElementById('toasts');
    if (!box) return;
    const t = h('div', 'toast' + (kind === 'err' ? ' err' : ''), '<span class="ti">' + ico(icon || (kind === 'err' ? 'info' : 'check')) + '</span><span>' + esc(msg) + '</span>');
    box.appendChild(t);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => t.classList.add('out'), 2800);
    setTimeout(() => t.remove(), 3150);
  };

  UI.fullscreen = (on) => {
    const d = document;
    const isOn = !!d.fullscreenElement;
    if (on === undefined) on = !isOn;
    try {
      if (on && !isOn) {
        const p = d.documentElement.requestFullscreen ? d.documentElement.requestFullscreen({ navigationUI: 'hide' }) : null;
        if (p && p.then) {
          p.then(() => {
            if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {});
          }).catch(() => {});
        }
      } else if (!on && isOn) d.exitFullscreen();
    } catch (e) { /* tam ekran engellendi */ }
  };

  // Karakter görselleri (DOM)
  UI.charImg = (p, w, hgt, o) => '<img src="' + CH.dataURL(CH.lookOf(p), w * 2, hgt * 2, o || {}) + '" style="width:' + w + 'px;height:' + hgt + 'px" alt="">';
  UI.portraitImg = (p, px, o) => '<img src="' + CH.portraitURL(CH.lookOf(p), px * 2, o || {}) + '" style="width:' + px + 'px;height:' + px + 'px" alt="">';

  // =========================================================
  // AÇILIŞ
  // =========================================================
  const boot = screen('boot', 'boot');
  boot.el.innerHTML = '<div class="bt2">Başlamak İçin Bir Tuşa Bas</div>';
  boot.started = false;
  boot.enter = () => { UI.canvasMode = 'black'; };
  boot.go = () => {
    if (boot.started) return;
    boot.started = true;
    A.init();
    UI.fullscreen(true);
    UI.show('intro');
  };
  boot.update = () => {
    if (I.list().some((c) => c.anyPressed()) || I.menuDev.anyPressed()) boot.go();
    return true;
  };
  boot.el.addEventListener('pointerdown', () => boot.go());
  window.addEventListener('keydown', () => { if (UI.curName === 'boot') boot.go(); });

  const intro = screen('intro', 'intro');
  intro.enter = () => {
    UI.canvasMode = 'intro';
    FG.Intro.start(() => {
      UI.canvasMode = 'menu';
      UI.show('title');
    });
  };
  intro.update = (dt) => {
    FG.Intro.update(dt);
    if (I.list().some((c) => c.pressed('a') || c.pressed('start')) || I.menuDev.pressed('a') || I.esc) FG.Intro.skip();
    return true;
  };
  intro.el.addEventListener('pointerdown', () => FG.Intro.skip());

  // =========================================================
  // ANA MENÜ
  // =========================================================
  const title = screen('title', 'title');
  title.bg = 'title';
  title.el.innerHTML =
    '<div class="brand-tr">' + FG.LOGO_SVG + '<span>FRED GAMES</span></div>' +
    '<div class="logo"><div class="logo-word">FRED<br><span class="o2">PARTY</span></div>' +
    '</div>' +
    '<div class="menu-col"></div><div class="devbar"></div>';
  const mc = title.el.querySelector('.menu-col');
  mc.appendChild(UI.btn('Oyna', () => UI.show('lobby'), { cls: 'btn big primary', icon: 'play' }));
  mc.appendChild(UI.btn('Turnuva Tablosu', () => UI.show('standings'), { icon: 'trophy' }));
  mc.appendChild(UI.btn('Kontroller', () => UI.show('controls'), { icon: 'pad' }));
  mc.appendChild(UI.btn('Ayarlar', () => UI.show('settings'), { icon: 'sliders' }));
  title.enter = () => {
    UI.refreshDevBar();
  };
  title.back = () => {};
  UI.refreshDevBar = (flashId) => {
    const bar = title.el.querySelector('.devbar');
    const pads = I.pads();
    let html = '<span class="chip on">' + ico('keyboard') + 'Klavye Hazır</span>';
    pads.forEach((c) => (html += '<span class="chip on' + (c.id === flashId ? ' flash' : '') + '">' + ico(I.deviceIcon(c.id)) + esc(I.deviceName(c.id)) + '</span>'));
    if (!pads.length) html += '<span class="chip">' + ico('pad') + 'Kol bağlamak için koldaki herhangi bir tuşa bas</span>';
    if (FG.Phone && FG.Phone.on && !pads.some((c) => c.phone)) html += '<span class="chip">' + ico('phone') + 'Telefon kodu: ' + esc(FG.Phone.prettyCode()) + '</span>';
    html += '<span class="chip" style="margin-left:auto">' + ico('expand') + 'F11 Tam Ekran</span>';
    bar.innerHTML = html;
  };

  // =========================================================
  // LOBİ / KARAKTER SEÇİMİ
  // =========================================================
  const lobby = screen('lobby', 'lobby');
  lobby.el.innerHTML = UI.head('Adım 1', 'Karakterini Seç', 'Katılmak için kendi <b>Aksiyon</b> tuşuna bas.', 1) +
    '<div class="lobby-cards"></div><div class="lobby-foot"><div class="lf-l"></div><div class="lobby-msg"></div><div class="lf-r"></div></div>' +
    UI.hintsHTML([['a', 'Katıl · Seç'], ['b', 'Geri · Basılı Tut: Ayrıl'], ['move', 'Değiştir']]);
  const cardsBox = lobby.el.querySelector('.lobby-cards');
  const lobbyMsg = lobby.el.querySelector('.lobby-msg');
  const backBtn = UI.btn('Geri', () => UI.show('title'), { cls: 'btn small ghost', icon: 'back' });
  const goBtn = UI.btn('Devam', () => lobby.proceed(), { cls: 'btn small primary', icon: 'next' });
  lobby.el.querySelector('.lf-l').appendChild(backBtn);
  const phoneBtn = UI.btn('Telefonla Katıl', () => UI.show('phones', { from: 'lobby' }), { cls: 'btn small ghost', icon: 'phone' });
  lobby.el.querySelector('.lf-l').appendChild(phoneBtn);
  const padBtn = UI.btn('Kol Testi', () => UI.show('padtest', { from: 'lobby' }), { cls: 'btn small ghost', icon: 'pad' });
  lobby.el.querySelector('.lf-l').appendChild(padBtn);
  lobby.el.querySelector('.lf-r').appendChild(goBtn);
  const ROWS = ['sp', 'hat', 'color', 'name', 'gender', 'slot', 'ready'];
  const OSK = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H', 'I', 'İ', 'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P', 'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z', 'Q', 'W', 'X'];
  const OSK_ACT = ['Sil', 'Boşluk', 'Temizle', 'Bitti'];
  const formatName = (raw) => raw.split(' ').map((w) => (w ? U.trUpper(w[0]) + U.trLower(w.slice(1)) : w)).join(' ');

  lobby.cards = [];
  for (let i = 0; i < 4; i++) {
    const card = h('div', 'pcard empty');
    cardsBox.appendChild(card);
    lobby.cards.push({ el: card, built: false, cv: null, anim: { t: 0, hop: 0, spin: 0, happy: 0 } });
  }
  const ghostURL = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 220;
    const g = c.getContext('2d');
    CH.draw(g, 110, 206, 190, { sp: 'cat', hat: 'none', color: '#f4ecdc' }, { t: 0, noShadow: true, noBlink: true });
    return c.toDataURL();
  })();
  function joinKeysHTML() {
    let html = '<div class="jk"><span class="btnglyph a">A</span><span>' + (FG.Phone && FG.Phone.on ? 'Kol · Telefon' : 'Oyun Kolu') + '</span>';
    I.KB.forEach((s) => {
      if (!I.schemeOn(s) || S.byDevice(s.id)) return;
      html += '<span class="cap">' + esc(I.label(s.id, 'a')) + '</span><span>' + esc(s.short === 'Oklar' ? 'Ok Tuşları' : s.short === 'Numpad' ? 'Sayı Tuşları' : s.short) + '</span>';
    });
    return html + '</div>';
  }
  lobby.renderEmpty = (slot) => {
    const c = lobby.cards[slot];
    c.built = false;
    c.cv = null;
    c.el.className = 'pcard empty';
    c.el.innerHTML = '<img class="ghost-ch" src="' + ghostURL + '" alt=""><div class="jt">Oyuncu ' + (slot + 1) + '</div><div class="js">Katılmak için Aksiyon\'a bas</div>' + joinKeysHTML();
  };
  lobby.build = (slot) => {
    const c = lobby.cards[slot];
    const p = S.players[slot];
    c.el.className = 'pcard joined';
    c.el.innerHTML = '<div class="pc-top"><div class="pc-num"></div><div class="pc-dev"></div></div>' +
      '<div class="pc-stage"><canvas width="520" height="400"></canvas><div class="pc-name"></div></div>' +
      '<div class="pc-body"></div><div class="pc-legend"></div>';
    c.cv = c.el.querySelector('canvas');
    c.g = c.cv.getContext('2d');
    c.built = true;
    c.anim = { t: Math.random() * 3, hop: 0.5, spin: 0, happy: 0.8 };
    void p;
  };
  function rowHTML(p, i, cur) {
    const cls = 'prow' + (cur === i ? ' cur' : '');
    const arr = (d) => '<span class="arr" data-act="' + ROWS[i] + (d < 0 ? '-' : '+') + '">' + (d < 0 ? '◀' : '▶') + '</span>';
    const lab = (t) => '<span class="lab">' + t + '</span>';
    switch (ROWS[i]) {
      case 'sp': return '<div class="' + cls + '">' + lab('Karakter') + '<span class="val">' + arr(-1) + '<span class="vt">' + CH.spName(p.look.sp) + '</span>' + arr(1) + '</span></div>';
      case 'hat': return '<div class="' + cls + '">' + lab('Aksesuar') + '<span class="val">' + arr(-1) + '<span class="vt">' + CH.hatName(p.look.hat) + '</span>' + arr(1) + '</span></div>';
      case 'color': return '<div class="' + cls + '">' + lab('Renk') + '<span class="sws">' + S.COLORS.map((c) => '<span class="sw' + (c.c === p.color ? ' sel' : '') + (S.colorTaken(c.c, p.slot) ? ' taken' : '') + '" data-col="' + c.c + '" style="background:' + c.c + '"></span>').join('') + '</span></div>';
      case 'name': {
        // kayıtlı oyuncu varsa sağ-sol ile seçilir, Aksiyon ile yeni isim yazılır
        const many = S.rosterFor(p).some((r) => U.trLower(r.name) !== U.trLower(p.name));
        return '<div class="' + cls + '" data-act="name">' + lab(many ? 'Oyuncu' : 'İsim') + '<span class="val">' + (many ? arr(-1) : '') + '<span class="vt">' + esc(p.name) + '</span>' + ico('edit') + (many ? arr(1) : '') + '</span></div>';
      }
      case 'gender': return '<div class="' + cls + '" data-act="gender">' + lab('Takım') + '<span class="seg"><span class="' + (p.gender === 'k' ? 'on' : '') + '">Kız</span><span class="' + (p.gender !== 'k' ? 'on' : '') + '">Erkek</span></span></div>';
      case 'slot': return '<div class="' + cls + '">' + lab('Sıra') + '<span class="val">' + arr(-1) + '<span class="vt">' + (p.slot + 1) + '. Oyuncu</span>' + arr(1) + '</span></div>';
      default: return '<div class="' + cls + ' readyrow" data-act="ready">' + (p.ready ? ico('check') + ' Hazır' : 'Hazır Ol') + '</div>';
    }
  }
  lobby.render = (slot) => {
    const p = S.players[slot];
    const c = lobby.cards[slot];
    if (!p) {
      lobby.renderEmpty(slot);
      return;
    }
    if (!c.built) lobby.build(slot);
    c.el.classList.toggle('ready', !!p.ready);
    c.el.querySelector('.pc-top').style.background = U.mix(p.color, '#f4ecdc', 0.55);
    c.el.querySelector('.pc-num').textContent = slot + 1;
    c.el.querySelector('.pc-dev').innerHTML = ico(I.deviceIcon(p.device)) + esc(I.deviceName(p.device));
    const nm = c.el.querySelector('.pc-name');
    if (!nm.querySelector('input')) nm.textContent = p.name;
    const body = c.el.querySelector('.pc-body');
    if (p.osk) {
      body.innerHTML = '<div class="osk">' + OSK.map((k, i) => '<div class="k' + (p.osk.r === Math.floor(i / 8) && p.osk.c === i % 8 ? ' cur' : '') + '" data-k="' + i + '">' + k + '</div>').join('') +
        OSK_ACT.map((k, i) => '<div class="k w' + (p.osk.r === 4 && Math.floor(p.osk.c / 2) === i ? ' cur' : '') + '" data-ka="' + i + '">' + k + '</div>').join('') + '</div>' +
        '<div class="osk-help">Aksiyon: harf ekle · Geri: sil · Bitti ile kaydet</div>';
    } else {
      body.innerHTML = '<div class="pc-rows">' + ROWS.map((_, i) => rowHTML(p, i, p.row)).join('') + '</div>';
    }
    const lost = !I.get(p.device).connected;
    let off = c.el.querySelector('.pc-off');
    if (lost) {
      if (!off) {
        off = h('div', 'pc-off');
        c.el.appendChild(off);
      }
      const isPh = !!I.get(p.device).phone;
      off.innerHTML = '<b>' + (isPh ? 'Telefon' : 'Kol') + ' Bağlantısı Koptu</b><span>' + (isPh ? 'Telefonda kol sayfasını açınca bu karta kendiliğinden geri döner.' : 'Kolu yeniden bağlayıp bir tuşa basınca bu karta geri döner.') + '</span><span>' + Math.ceil(p.lostT || 0) + ' sn içinde yer boşaltılacak</span>';
    } else if (off) off.remove();
    const leave = p.leaveT > 0 ? Math.min(1, p.leaveT / 0.7) : 0;
    c.el.querySelector('.pc-legend').innerHTML = '<span class="it">' + I.glyph(p.device, 'a', true) + 'Seç</span><span class="it">' + I.glyph(p.device, 'b', true) + (p.ready ? 'Vazgeç' : leave > 0 ? 'Ayrılıyor ' + Math.round(leave * 100) + '%' : 'Basılı Tut: Ayrıl') + '</span>';
  };
  lobby.renderAll = () => {
    for (let i = 0; i < 4; i++) lobby.render(i);
    const act = S.active();
    const readyN = act.filter((p) => p.ready).length;
    if (!act.length) lobbyMsg.innerHTML = 'Henüz kimse katılmadı';
    else lobbyMsg.innerHTML = '<span class="bar"><i style="width:' + Math.round((readyN / act.length) * 100) + '%"></i></span><span><b>' + readyN + '/' + act.length + '</b> hazır' + (readyN === act.length ? ', başlıyor' : '') + '</span>';
    goBtn.classList.toggle('disabled', !act.length);
  };
  // karakter sahnesi çizimi (her kare)
  lobby.drawCards = (dt) => {
    for (let i = 0; i < 4; i++) {
      const c = lobby.cards[i], p = S.players[i];
      if (!p || !c.built || !c.g) continue;
      const a = c.anim;
      a.t += dt;
      a.hop = Math.max(0, a.hop - dt * 2.4);
      a.happy = Math.max(0, a.happy - dt);
      a.spin = Math.max(0, a.spin - dt * 2.2);
      const g = c.g;
      g.clearRect(0, 0, 520, 400);
      g.save();
      g.beginPath();
      g.ellipse(260, 352, 150, 30, 0, 0, Math.PI * 2);
      g.fillStyle = U.mix(p.color, '#f4ecdc', 0.6);
      g.fill();
      g.lineWidth = 6;
      g.strokeStyle = '#1b1e2e';
      g.stroke();
      g.restore();
      const hy = Math.sin(Math.min(1, (0.5 - Math.min(0.5, a.hop)) * 2) * Math.PI) * (a.hop > 0 ? 40 : 0);
      const dirs = ['down', 'right', 'up', 'left'];
      const dir = a.spin > 0 ? dirs[Math.floor((1 - a.spin) * 4) % 4] : 'down';
      CH.draw(g, 260, 346 - hy, 280, CH.lookOf(p), {
        t: a.t, dir, expr: p.ready || a.happy > 0 ? 'happy' : 'idle', wave: p.ready, noShadow: true, seed: i,
        squash: a.hop > 0.42 ? 0.88 : 1,
      });
    }
  };
  // fare ile kart etkileşimi
  cardsBox.addEventListener('click', (ev) => {
    const card = ev.target.closest('.pcard');
    if (!card) return;
    const slot = lobby.cards.findIndex((c) => c.el === card);
    const p = S.players[slot];
    if (!p) return;
    const kEl = ev.target.closest('[data-k]'), kaEl = ev.target.closest('[data-ka]');
    if (p.osk && kEl) {
      const i = +kEl.dataset.k;
      p.osk.r = Math.floor(i / 8);
      p.osk.c = i % 8;
      lobby.oskPress(p);
      return;
    }
    if (p.osk && kaEl) {
      p.osk.r = 4;
      p.osk.c = +kaEl.dataset.ka * 2;
      lobby.oskPress(p);
      return;
    }
    const sw = ev.target.closest('[data-col]');
    if (sw && !p.ready) {
      if (!S.colorTaken(sw.dataset.col, p.slot)) {
        p.color = sw.dataset.col;
        lobby.changed(p);
      }
      return;
    }
    const actEl = ev.target.closest('[data-act]');
    if (!actEl) return;
    const act = actEl.dataset.act;
    const m = /^(sp|hat|slot|name)([+-])$/.exec(act);
    if (m) lobby.change(p, ROWS.indexOf(m[1]), m[2] === '+' ? 1 : -1);
    else if (act === 'gender') lobby.change(p, 4, 1);
    else if (act === 'ready') lobby.toggleReady(p);
    else if (act === 'name') lobby.editName(p);
  });
  lobby.changed = (p, big) => {
    const c = lobby.cards[p.slot];
    if (c && c.anim) {
      c.anim.hop = 0.5;
      c.anim.happy = 0.7;
      if (big) c.anim.spin = 1;
    }
    S.remember(p);
    FG.Covers && FG.Covers.invalidate();
    lobby.render(p.slot);
  };
  lobby.change = (p, row, d) => {
    if (p.ready) return;
    const key = ROWS[row];
    if (key === 'name') {
      const list = S.rosterFor(p);
      if (!list.length || (list.length === 1 && U.trLower(list[0].name) === U.trLower(p.name))) return;
      const i = list.findIndex((r) => U.trLower(r.name) === U.trLower(p.name));
      const next = list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length];
      S.applyProfile(p, next);
      A.play('pop', { p: 1.15 });
      lobby.changed(p, true);
      lobby.render(p.slot);
      return;
    }
    if (key === 'sp') {
      const i = CH.SPECIES.findIndex((s) => s.id === p.look.sp);
      p.look.sp = CH.SPECIES[(i + d + CH.SPECIES.length) % CH.SPECIES.length].id;
      A.play('pop', { p: 1 + ((i % 5) * 0.06) });
      lobby.changed(p, true);
    } else if (key === 'hat') {
      const i = CH.HATS.findIndex((s) => s.id === p.look.hat);
      p.look.hat = CH.HATS[(i + d + CH.HATS.length) % CH.HATS.length].id;
      A.play('pop', { p: 1.2 });
      lobby.changed(p);
    } else if (key === 'color') {
      let i = S.COLORS.findIndex((c) => c.c === p.color);
      for (let k = 0; k < S.COLORS.length; k++) {
        i = (i + d + S.COLORS.length) % S.COLORS.length;
        if (!S.colorTaken(S.COLORS[i].c, p.slot)) break;
      }
      p.color = S.COLORS[i].c;
      A.play('nav', { p: 1.1 });
      lobby.changed(p);
    } else if (key === 'gender') {
      p.gender = p.gender === 'k' ? 'e' : 'k';
      A.play('nav');
      lobby.changed(p);
    } else if (key === 'slot') {
      const from = p.slot;
      const other = S.players[(from + d + 4) % 4];
      S.moveSlot(p, d);
      // kart tuvallerini yeniden kur
      lobby.cards[from].built = false;
      lobby.cards[p.slot].built = false;
      A.play('card');
      lobby.renderAll();
      if (other) lobby.cards[other.slot].anim.hop = 0.5;
      lobby.cards[p.slot].anim.hop = 0.5;
    }
  };
  lobby.toggleReady = (p) => {
    p.ready = !p.ready;
    A.play(p.ready ? 'ready' : 'back', { p: 1 + p.slot * 0.06 });
    I.rumble(p.device, 0.35, 90);
    if (p.ready) lobby.cards[p.slot].anim.hop = 0.5;
    lobby.renderAll();
  };
  // Klavye oyuncusu: gerçek metin kutusu
  lobby.editName = (p) => {
    if (I.get(p.device).type !== 'kb' && I.get(p.device).type !== 'none') {
      p.osk = { r: 0, c: 0, buf: '' };
      A.play('select');
      lobby.render(p.slot);
      return;
    }
    const nm = lobby.cards[p.slot].el.querySelector('.pc-name');
    if (!nm || nm.querySelector('input')) return;
    nm.innerHTML = '';
    const inp = h('input');
    inp.maxLength = 14;
    inp.value = p.name;
    nm.appendChild(inp);
    setTimeout(() => { inp.focus(); inp.select(); }, 0);
    let done = false;
    const commit = (save) => {
      if (done) return;
      done = true;
      const v = inp.value.trim().replace(/\s+/g, ' ');
      if (save && v) p.name = v.slice(0, 14);
      S.remember(p);
      if (save && v) S.rosterAdd(p);
      inp.blur();
      nm.textContent = p.name;
      lobby.render(p.slot);
      A.play(save ? 'select' : 'back');
    };
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') commit(true);
      else if (e.key === 'Escape') commit(false);
    });
    inp.addEventListener('blur', () => commit(true));
  };
  lobby.oskPress = (p) => {
    const o = p.osk;
    if (o.r === 4) {
      const k = Math.floor(o.c / 2);
      if (k === 0) o.buf = o.buf.slice(0, -1);
      else if (k === 1) { if (o.buf.length < 12 && o.buf && !o.buf.endsWith(' ')) o.buf += ' '; }
      else if (k === 2) o.buf = '';
      else {
        lobby.closeOsk(p);
        return;
      }
    } else if (o.buf.length < 12) o.buf += OSK[o.r * 8 + o.c];
    if (o.buf.trim()) p.name = formatName(o.buf.trim());
    A.play('tick', { p: 1.3 });
    lobby.render(p.slot);
  };
  lobby.closeOsk = (p) => {
    if (p.osk.buf.trim()) p.name = formatName(p.osk.buf.trim()).slice(0, 14);
    p.osk = null;
    S.remember(p);
    S.rosterAdd(p);
    A.play('confirm');
    lobby.render(p.slot);
  };
  lobby.proceed = () => {
    const act = S.active();
    if (!act.length) {
      A.play('error');
      UI.toast('Önce en az bir oyuncu katılmalı', 'err');
      return;
    }
    if (act.some((p) => !I.get(p.device).connected)) {
      A.play('error');
      UI.toast('Bağlantısı kopan kol var', 'err');
      return;
    }
    act.forEach((p) => { p.ready = false; p.osk = null; p.leaveT = 0; });
    // oynayan ekip listenin başına geçer: bir dahaki sefere ilk onlar gelir
    act.slice().reverse().forEach((p) => S.rosterAdd(p));
    if (!S.teamModeValid(S.mode)) S.mode = 'ffa';
    FG.Covers && FG.Covers.invalidate();
    UI.show('mode');
  };
  lobby.enter = () => {
    lobby.autoT = 0;
    S.active().forEach((p) => { p.ready = false; p.osk = null; p.row = 0; p.leaveT = 0; });
    lobby.cards.forEach((c) => { c.built = false; });
    lobby.renderAll();
  };
  lobby.defaultFocus = () => null;
  lobby.tick = (dt) => {
    lobby.drawCards(dt);
    // kopan kolların geri sayımı
    let dirty = false;
    for (const p of S.active()) {
      if (!I.get(p.device).connected) {
        p.lostT = (p.lostT || 12) - dt;
        if (Math.ceil(p.lostT) !== Math.ceil(p.lostT + dt)) lobby.render(p.slot);
        if (p.lostT <= 0) {
          S.leave(p.slot);
          lobby.cards[p.slot].built = false;
          dirty = true;
        }
      } else p.lostT = 0;
    }
    if (dirty) lobby.renderAll();
  };
  lobby.update = (dt) => {
    let dirty = false;
    for (const c of I.list()) {
      const p = S.byDevice(c.id);
      if (!p) {
        if (c.pressed('a') || (c.type !== 'kb' && c.pressed('start'))) {
          const np = S.join(c.id);
          if (np) {
            A.play('join', { p: 1 + np.slot * 0.12 });
            I.rumble(c.id, 0.5, 150);
            lobby.cards[np.slot].built = false;
            dirty = true;
          } else {
            A.play('error');
            UI.toast('Dört oyuncu yeri dolu', 'err');
          }
        }
        continue;
      }
      if (p.osk) {
        const o = p.osk;
        if (c.nav) {
          if (c.nav === 'left' || c.nav === 'right') {
            const d = c.nav === 'left' ? -1 : 1;
            o.c = o.r === 4 ? (Math.floor(o.c / 2) * 2 + d * 2 + 8) % 8 : (o.c + d + 8) % 8;
          } else o.r = (o.r + (c.nav === 'up' ? -1 : 1) + 5) % 5;
          A.play('nav');
          lobby.render(p.slot);
        }
        if (c.pressed('a')) lobby.oskPress(p);
        else if (c.pressed('b')) {
          o.buf = o.buf.slice(0, -1);
          if (o.buf.trim()) p.name = formatName(o.buf.trim());
          A.play('back');
          lobby.render(p.slot);
        } else if (c.pressed('start') || c.pressed('y')) lobby.closeOsk(p);
        continue;
      }
      // ayrılma: B basılı tutulursa
      if (c.down('b') && !p.ready) {
        const before = p.leaveT || 0;
        p.leaveT = before + dt;
        if (Math.floor(before * 10) !== Math.floor(p.leaveT * 10)) lobby.render(p.slot);
        if (p.leaveT >= 0.7) {
          S.leave(p.slot);
          A.play('leave');
          I.rumble(c.id, 0.3, 120);
          lobby.cards[p.slot].built = false;
          dirty = true;
          continue;
        }
      } else if (p.leaveT) {
        p.leaveT = 0;
        lobby.render(p.slot);
      }
      if (c.nav === 'up' || c.nav === 'down') {
        p.row = (p.row + (c.nav === 'up' ? -1 : 1) + ROWS.length) % ROWS.length;
        A.play('nav');
        lobby.render(p.slot);
      } else if (c.nav === 'left' || c.nav === 'right') {
        const k = ROWS[p.row];
        if (k !== 'ready') lobby.change(p, p.row, c.nav === 'left' ? -1 : 1);
      }
      if (c.pressed('a')) {
        const k = ROWS[p.row];
        if (k === 'name' && !p.ready) lobby.editName(p);
        else if (k === 'ready' || p.ready) lobby.toggleReady(p);
        else if (k === 'gender') lobby.change(p, p.row, 1);
        else {
          p.row = Math.min(ROWS.length - 1, p.row + 1);
          A.play('nav');
          lobby.render(p.slot);
        }
      } else if (c.pressed('start') && c.type !== 'kb') {
        lobby.toggleReady(p);
      } else if (c.pressed('b') && p.ready) {
        lobby.toggleReady(p);
      }
    }
    if (I.esc) {
      A.play('back');
      UI.show('title');
      return true;
    }
    if (dirty) lobby.renderAll();
    const act = S.active();
    if (act.length && act.every((p) => p.ready && I.get(p.device).connected)) {
      lobby.autoT += dt;
      if (lobby.autoT > 0.9) lobby.proceed();
    } else lobby.autoT = 0;
    return true;
  };
  lobby.back = () => UI.show('title');

  // Kol bağlanınca: kopmuş bir oyuncuya otomatik ata
  I.on((type, c) => {
    if (type === 'connect' && c.type === 'pad') {
      // Telefon her zaman aynı kimlikle döner, kendi oyuncusunu zaten bulur. Bu yüzden telefonlar
      // başkasının yerine geçmez; yeniden takılan kol da yalnızca kopmuş bir kolun yerine geçer.
      const lost = c.phone ? [] : S.active().filter((p) => {
        const d = I.get(p.device);
        return d.type === 'pad' && !d.phone && !d.connected;
      });
      const mine = S.byDevice(c.id);
      if (!mine && lost.length) {
        const pick = lost.find((p) => I.get(p.device).gpId === c.gpId) || lost[0];
        pick.device = c.id;
        pick.lostT = 0;
        UI.toast(c.name + ' yeniden bağlandı: ' + pick.name, null, 'pad');
      } else UI.toast(c.phone ? I.deviceName(c.id) + ' bağlandı' + (mine ? ': ' + mine.name : '') : c.name + ' bağlandı (Kol ' + (c.index + 1) + ')', null, c.phone ? 'phone' : 'pad');
      A.play('pop', { p: 1.3 });
    } else if (type === 'disconnect') {
      const p = S.byDevice(c.id);
      if (!(FG.Runner && FG.Runner.active)) UI.toast((c.phone ? I.deviceName(c.id) : c.name) + ' ayrıldı' + (p ? ': ' + p.name : ''), 'err', c.phone ? 'phone' : 'pad');
      if (p) p.lostT = 12;
    }
    if (UI.curName === 'title') UI.refreshDevBar(type === 'connect' ? c.id : null);
    if (UI.curName === 'lobby') lobby.renderAll();
  });

  // =========================================================
  // MOD SEÇİMİ
  // =========================================================
  const mode = screen('mode', 'mode');
  const modeHead = UI.head('Adım 2', 'Nasıl Oynuyoruz?', null, 2);
  mode.el.innerHTML = modeHead + '<div class="mode-row"></div>' + UI.hintsHTML([['a', 'Seç'], ['b', 'Geri']]);
  const modeRow = mode.el.querySelector('.mode-row');
  const MODES = [
    { id: 'ffa', t: 'Herkes Kendine', d: 'Herkes tek başına oynar. Turnuva puanı bitiş sırasına göre dağıtılır.' },
    { id: 'couples', t: 'Çiftler', d: 'İkiye iki. Kimin kiminle eşleşeceğini sonraki ekranda seçersiniz.' },
    { id: 'gender', t: 'Kızlar - Erkekler', d: 'Takımlar lobideki Kız / Erkek seçimine göre kurulur.' },
  ];
  function grpHTML(ps, col, w) {
    return '<div class="grp" style="background:' + U.rgba(col, 0.22) + '">' + ps.map((p) => UI.charImg(p, w || 120, (w || 120) * 1.3, { expr: 'happy' })).join('') + '</div>';
  }
  mode.enter = () => {
    modeRow.innerHTML = '';
    const act = S.active();
    MODES.forEach((m) => {
      const valid = m.id === 'ffa' || S.teamModeValid(m.id);
      let art = '', teams = '';
      if (m.id === 'ffa') {
        art = act.map((p) => UI.charImg(p, act.length > 3 ? 108 : 130, (act.length > 3 ? 108 : 130) * 1.3, { expr: 'happy' })).join('');
        teams = act.map((p) => esc(p.name)).join(' · ');
      } else if (m.id === 'couples') {
        const pr = S.pairings()[Math.min(S.pairing, Math.max(0, S.pairings().length - 1))];
        if (pr) {
          art = grpHTML(pr[0], S.TEAM_COLORS.A, 92) + '<span class="vs">vs</span>' + grpHTML(pr[1], S.TEAM_COLORS.B, 92);
          teams = pr.map((t) => t.map((p) => esc(p.name)).join(' & ')).join('  ·  ');
        } else teams = '<span class="warn">En az 2 oyuncu lazım</span>';
      } else {
        const k = act.filter((p) => p.gender === 'k'), e = act.filter((p) => p.gender !== 'k');
        if (k.length) art += grpHTML(k, '#ff6fa8', 92);
        if (k.length && e.length) art += '<span class="vs">vs</span>';
        if (e.length) art += grpHTML(e, '#3d7bff', 92);
        teams = valid ? 'Kızlar: ' + (k.map((p) => esc(p.name)).join(', ') || '-') + '<br>Erkekler: ' + (e.map((p) => esc(p.name)).join(', ') || '-') : '<span class="warn">Lobide iki takımda da en az bir kişi olmalı</span>';
      }
      const card = UI.btn('<div class="mart">' + art + '</div><div class="mbody"><div class="mt">' + m.t + '</div><div class="md">' + m.d + '</div><div class="mteams">' + teams + '</div></div>', () => {
        if (m.id === 'couples') UI.show('pairs');
        else {
          S.mode = m.id;
          UI.show('games');
        }
      }, { cls: 'mcard' });
      if (!valid) card.classList.add('disabled');
      if (S.mode === m.id) card.dataset.cur = '1';
      modeRow.appendChild(card);
    });
  };
  mode.defaultFocus = () => modeRow.querySelector('[data-cur]:not(.disabled)') || modeRow.querySelector('.nav:not(.disabled)');
  mode.back = () => UI.show('lobby');

  const pairs = screen('pairs', 'pairs');
  pairs.el.innerHTML = UI.head('Adım 2', 'Çiftleri Seç', 'Kim kiminle takım olacak?', 2) + '<div class="pair-list"></div>' + UI.hintsHTML([['a', 'Seç'], ['b', 'Geri']]);
  const pairList = pairs.el.querySelector('.pair-list');
  pairs.enter = () => {
    pairList.innerHTML = '';
    S.pairings().forEach((pr, i) => {
      const team = (m, col) => '<div class="team" style="background:' + U.rgba(col, 0.18) + ';box-shadow:inset 0 0 0 4px ' + col + '">' + m.map((p) => UI.portraitImg(p, 92)).join('') + '<span>' + m.map((p) => esc(p.name)).join(' & ') + '</span></div>';
      const el = UI.btn(team(pr[0], S.TEAM_COLORS.A) + '<div class="vs">vs</div>' + team(pr[1], S.TEAM_COLORS.B), () => {
        S.pairing = i;
        S.mode = 'couples';
        UI.show('games');
      }, { cls: 'pair' });
      if (i === S.pairing) el.dataset.cur = '1';
      pairList.appendChild(el);
    });
  };
  pairs.defaultFocus = () => pairList.querySelector('[data-cur]') || pairList.querySelector('.nav');
  pairs.back = () => UI.show('mode');
})();
