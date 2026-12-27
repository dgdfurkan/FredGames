/* Fred Party - oyun seçimi, oyun öncesi kontrol kartları, duraklatma, sonuç, turnuva, ayarlar, kontroller */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, A = FG.Audio, I = FG.Input, S = FG.State, UI = FG.UI;
  const h = UI.h, ico = UI.ico, esc = U.escape;
  const LEN_NAMES = { short: 'Kısa', normal: 'Normal', long: 'Uzun' };
  const lenKeys = (def) => Object.keys(def.lengths);
  const lenName = (def, k) => (def.lenNames && def.lenNames[k]) || LEN_NAMES[k] || k;

  function standingsHTML(limit) {
    const act = S.active();
    const rows = act.map((p) => ({ p, pts: S.standings[p.slot] || 0 })).sort((a, b) => b.pts - a.pts);
    return rows.slice(0, limit || 4).map((r, i) => '<div class="stand' + (i === 0 && r.pts > 0 ? ' first' : '') + '"><span class="rk">' + (i + 1) + '</span>' + UI.portraitImg(r.p, 46) + '<span class="sn">' + esc(r.p.name) + '</span><span class="sp">' + r.pts + '</span></div>').join('');
  }

  // =========================================================
  // OYUN SEÇİMİ
  // =========================================================
  const games = UI.screen('games', 'games');
  games.el.innerHTML = UI.head('Adım 3', 'Oyunu Seç', null, 3) +
    '<div class="gtabs"></div><div class="games-grid"></div>' +
    '<div class="ginfo"><canvas width="560" height="324"></canvas><div class="gtext"><div class="gin"></div><div class="gid"></div><div class="gmeta"></div></div></div>' +
    '<div class="side"><h3>' + ico('trophy') + 'Turnuva</h3><div class="mode-pill"></div><div class="side-st"></div><div class="tw"></div></div>' +
    '<div class="side-btns"></div>' +
    UI.hintsHTML([['a', 'Oyna'], ['b', 'Geri'], ['y', 'Rastgele'], ['lr', 'Sekme Değiştir']]);
  // Oyunlar iki sekmede durur: hepsi kaydırmadan tek ekrana sığar
  const TABS = [['quick', 'Say, Gör, Bas'], ['big', 'Büyük Oyunlar']];
  const tabOf = (def) => (def.cat === 'quick' ? 'quick' : 'big');
  games.tab = 'quick';
  const tabs = games.el.querySelector('.gtabs');
  tabs.innerHTML = '<span class="btnglyph st">LB</span>';
  const tabEls = TABS.map(([id, name]) => {
    const b = UI.btn('<b>' + name + '</b><i>' + FG.Games.list.filter((d) => tabOf(d) === id).length + '</i>', () => games.setTab(id), { cls: 'gtab' });
    b._tab = id;
    tabs.appendChild(b);
    return b;
  });
  tabs.appendChild(h('span', 'btnglyph st', 'RB'));
  games.setTab = (id, keep) => {
    if (games.tab === id && !keep) return;
    games.tab = id;
    tabEls.forEach((b) => b.classList.toggle('on', b._tab === id));
    if (keep) return;
    A.play('page');
    const onTab = UI.focus && UI.focus._tab;
    games.build();
    UI.setFocus(onTab ? tabEls.find((b) => b._tab === id) : games.defaultFocus(), true);
  };
  const grid = games.el.querySelector('.games-grid');
  const infoCv = games.el.querySelector('.ginfo canvas');
  const infoG = infoCv.getContext('2d');
  const sideBtns = games.el.querySelector('.side-btns');
  sideBtns.appendChild(UI.btn('Rastgele Oyun', () => games.random(), { cls: 'btn small', icon: 'dice' }));
  sideBtns.appendChild(UI.btn('Oyuncular', () => UI.show('lobby'), { cls: 'btn small ghost', icon: 'users' }));
  sideBtns.appendChild(UI.btn('Modu Değiştir', () => UI.show('mode'), { cls: 'btn small ghost', icon: 'team' }));
  games.cur = null;
  games.t = 0;
  function playable(def) {
    const n = S.count();
    if (n < (def.minPlayers || 1)) return 'En az ' + def.minPlayers + ' oyuncu';
    return '';
  }
  games.build = () => {
    grid.innerHTML = '';
    FG.Games.list.filter((d) => tabOf(d) === games.tab).forEach((def) => {
      const why = playable(def);
      const card = UI.btn('<canvas width="400" height="236"></canvas><span class="gtag">' + esc(def.tag) + '</span><span class="gn">' + esc(def.name) + '</span>' + (why ? '<span class="glock">' + ico('lock') + esc(why) + '</span>' : ''), () => {
        if (why) {
          A.play('error');
          UI.toast(def.name + ': ' + why.toLowerCase() + ' gerekli', 'err');
          return;
        }
        S.lastGame = def.id;
        FG.Runner.start(def);
      }, { cls: 'gcard' });
      if (why) card.classList.add('locked');
      card._def = def;
      card._onFocus = () => games.info(def);
      const cv = card.querySelector('canvas');
      cv.getContext('2d').drawImage(FG.Covers.cache(def), 0, 0, 400, 236);
      card._cv = cv;
      grid.appendChild(card);
    });
  };
  games.info = (def) => {
    games.cur = def;
    games.el.querySelector('.gin').textContent = def.name;
    games.el.querySelector('.gid').textContent = def.desc;
    const team = S.mode !== 'ffa';
    const meta = [];
    meta.push(['users', (def.minPlayers || 1) === 4 ? '4 Oyuncu' : (def.minPlayers || 1) + '-4 Oyuncu']);
    meta.push(['clock', def.lengths ? def.lengths[S.lenOf(def)] : 'Tek Bölüm']);
    if (def.split) meta.push(['split', 'Bölünmüş Ekran']);
    meta.push([team ? 'team' : 'user', team ? def.modes.team : def.modes.ffa]);
    games.el.querySelector('.gmeta').innerHTML = meta.map(([i, t]) => '<span class="gm">' + ico(i) + esc(t) + '</span>').join('');
  };
  games.random = () => {
    const ok = FG.Games.list.filter((d) => !playable(d) && d.id !== S.lastGame);
    if (!ok.length) return;
    const def = U.pick(ok);
    if (tabOf(def) !== games.tab) games.setTab(tabOf(def));
    const card = [...grid.children].find((c) => c._def === def);
    if (card) UI.setFocus(card);
    A.play('whoosh');
    setTimeout(() => {
      if (UI.curName === 'games' && games.cur === def) {
        S.lastGame = def.id;
        FG.Runner.start(def);
      }
    }, 700);
  };
  games.enter = () => {
    const last = S.lastGame && FG.Games.get(S.lastGame);
    games.setTab(last ? tabOf(last) : games.tab, true);
    games.build();
    games.el.querySelector('.mode-pill').textContent = S.modeLabel();
    games.el.querySelector('.side-st').innerHTML = standingsHTML(4);
    const tw = games.el.querySelector('.tw');
    const teams = S.teams();
    let txt = '';
    if (teams && S.mode !== 'ffa') txt += teams.map((t) => '<div><i style="background:' + t.color + '"></i>' + esc(t.name) + ': <b>' + (S.teamWins[t.id] || 0) + '</b> galibiyet</div>').join('');
    txt += '<div>' + S.history.length + ' oyun oynandı</div>';
    tw.innerHTML = txt;
  };
  games.defaultFocus = () => {
    const cards = [...grid.children];
    return cards.find((c) => c._def.id === S.lastGame) || cards[0];
  };
  games.tick = (dt) => {
    games.t += dt;
    const def = games.cur;
    if (def) {
      infoG.setTransform(1, 0, 0, 1, 0, 0);
      FG.Covers.draw(infoG, def, 560, 324, games.t);
      const f = UI.focus;
      if (f && f._cv && f._def === def) {
        const g = f._cv.getContext('2d');
        FG.Covers.draw(g, def, 400, 236, games.t);
      }
    }
  };
  games.update = () => {
    for (const c of I.list()) {
      if (c.pressed('y')) { games.random(); return true; }
      if (c.pressed('l') || c.pressed('r')) { games.setTab(games.tab === 'quick' ? 'big' : 'quick'); return true; }
    }
    return false;
  };
  games.back = () => UI.show('mode');
  // odak değişince eski kartın kapağını durağan haline döndür
  const setFocus0 = UI.setFocus;
  UI.setFocus = (el, silent) => {
    const prev = UI.focus;
    setFocus0(el, silent);
    if (prev && prev !== el && prev._cv && prev._def) {
      const g = prev._cv.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(FG.Covers.cache(prev._def), 0, 0, 400, 236);
    }
  };

  // =========================================================
  // BİNDİRMELER
  // =========================================================
  UI.openOverlay = (inner, o) => {
    UI.closeOverlay(true);
    const ov = h('div', 'overlay');
    ov.appendChild(inner);
    document.getElementById('stage').appendChild(ov);
    UI.overlay = ov;
    Object.assign(ov, o || {});
    if (UI.focus) UI.focus.classList.remove('focused');
    UI.focus = null;
    const first = (o && o.first) || UI.focusables()[0];
    if (first) UI.setFocus(first, true);
    return ov;
  };
  UI.closeOverlay = () => {
    if (UI.overlay) {
      if (UI.overlay._close) UI.overlay._close();
      UI.overlay.remove();
    }
    UI.overlay = null;
    UI.focus = null;
  };

  // Bir kontrol satırının cihaza göre tuş görseli
  function keyHTML(dev, b) {
    const c = I.get(dev);
    const pad = c.type === 'pad' || c.type === 'virtual';
    if (b === 'move') return I.moveGlyph(dev);
    if (b === 'look') return pad ? '<span class="stick">Sağ Çubuk</span>' : I.glyph(dev, 'x') + I.glyph(dev, 'y');
    if (b === 'updown') return pad ? '<span class="stick">Yukarı / Aşağı</span>' : I.glyph(dev, 'up') + I.glyph(dev, 'down');
    if (b === 'leftright') return pad ? '<span class="stick">Sağ / Sol</span>' : I.glyph(dev, 'left') + I.glyph(dev, 'right');
    if (b === 'up' || b === 'down' || b === 'left' || b === 'right') {
      if (pad) return '<span class="stick">' + { up: 'Yukarı', down: 'Aşağı', left: 'Sol', right: 'Sağ' }[b] + '</span>';
      return I.glyph(dev, b);
    }
    if (b === 'pause') return pad ? I.glyph(dev, 'start') : '<span class="cap">Esc</span>';
    if (!I.has(dev, b)) return '<span class="none">Yok</span>';
    return I.glyph(dev, b);
  }
  UI.keyHTML = keyHTML;
  function controlRows(def, dev) {
    const c = I.get(dev);
    const kb = c.type === 'kb';
    const rows = (def.controls || []).map((r) => {
      const label = kb && r[2] ? r[2] : r[1];
      return '<div class="hk"><span class="kk">' + keyHTML(dev, r[0]) + '</span><span class="kd">' + esc(label) + '</span></div>';
    });
    rows.push('<div class="hk dim"><span class="kk">' + keyHTML(dev, 'pause') + '</span><span class="kd">Duraklat</span></div>');
    return rows.join('');
  }
  UI.controlRows = controlRows;

  // ---------- Nasıl oynanır + oyuncu başına kontroller ----------
  UI.openHowto = (def, players, onGo) => {
    const box = h('div', 'howto');
    const team = S.mode !== 'ffa';
    const teams = FG.Runner.ctx.teams;
    const n = players.length;
    box.innerHTML = '<div class="ht-left"><canvas width="1144" height="640"></canvas><div class="ht-name">' + esc(def.name) + '</div><div class="ht-info"><div class="ht-scroll"><div class="ht-desc">' + esc(def.desc) + '</div>' +
      '<div class="ht-rules">' + (def.rules || []).map((r) => '<div>' + esc(r) + '</div>').join('') + '</div></div></div>' +
      (def.lengths ? '<div class="ht-len" data-row="len"><span class="ll">' + esc(def.lenLabel || 'Süre') + '</span><span class="lv"></span></div>' : '') +
      (def.option && n >= (def.option.minPlayers || 1) ? '<div class="ht-len" data-row="opt"><span class="ll">' + esc(def.option.label) + '</span><span class="lv"></span></div>' : '') + '</div>' +
      '<div class="ht-right"><div class="ht-modeline">' + ico(team ? 'team' : 'user') + '<span>' + esc(S.modeLabel()) + '</span><b>' + esc(team ? def.modes.team : def.modes.ffa) + '</b></div>' +
      '<div class="ht-cols' + (n === 1 ? ' n1' : '') + '" style="grid-template-columns:repeat(' + n + ',minmax(0,1fr))"></div>' +
      '<div class="ht-foot"><span class="fl">Herkes kendi <b>Aksiyon</b> tuşuna basınca oyun başlar</span><span class="fl">' +
      (def.option && n >= (def.option.minPlayers || 1) ? '<span class="cap">▲ ▼</span> satır · ' : '') +
      (def.lengths ? '<span class="cap">◀ ▶</span> ' + (def.lenLabel || def.option ? 'seçimi' : 'süreyi') + ' değiştir · ' : '') + '<span class="cap">Esc</span> geri</span></div></div>';
    const cols = box.querySelector('.ht-cols');
    players.forEach((p) => {
      const t = teams ? teams.find((x) => x.members.some((m) => m.slot === p.slot)) : null;
      const col = h('div', 'hcol');
      col.dataset.slot = p.slot;
      col.style.setProperty('--pc', p.color);
      col.innerHTML = '<div class="hh" style="background:' + U.mix(p.color, '#ffffff', 0.72) + '">' + UI.portraitImg(p, 64) + '<div style="min-width:0"><div class="hn">' + esc(p.name) + '</div><div class="hd">' + ico(I.deviceIcon(p.device)) + esc(I.deviceName(p.device)) +
        (t ? '<span class="tchip" style="background:' + t.color + '">' + esc(S.mode === 'gender' ? t.name : 'Takım ' + t.id) + '</span>' : '') + '</div></div></div>' +
        '<div class="hl">' + controlRows(def, p.device) + '</div><div class="hfig"><img class="f0" src="' + FG.Char.dataURL(FG.Char.lookOf(p), 260, 300, {}) + '" alt=""><img class="f1" src="' + FG.Char.dataURL(FG.Char.lookOf(p), 260, 300, { expr: 'happy', wave: true }) + '" alt=""></div>' +
        '<div class="hr">' + I.glyph(p.device, 'a') + '<span class="ht">Hazırsan Bas</span></div>';
      cols.appendChild(col);
    });
    const cv = box.querySelector('.ht-left canvas');
    const g = cv.getContext('2d');
    let t = 0;
    // Uzun açıklama: kutuya sığmazsa yavaşça aşağı kayar, sonda bekleyip başa döner. Fare tekerleği elle kaydırır.
    const info = box.querySelector('.ht-info'), scr = box.querySelector('.ht-scroll');
    const sc = { y: 0, dir: 1, wait: 3, hand: 0 };
    info.addEventListener('wheel', (ev) => { sc.hand = 6; sc.y += ev.deltaY; ev.preventDefault(); }, { passive: false });
    const tickScroll = (dt) => {
      const over = Math.max(0, scr.scrollHeight - info.clientHeight);
      info.classList.toggle('ov', over > 2);
      info.classList.toggle('end', over > 2 && sc.y >= over - 2);
      if (over <= 2) { if (sc.y) { sc.y = 0; scr.style.transform = ''; } return; }
      if (sc.hand > 0) sc.hand -= dt;
      else if (sc.wait > 0) sc.wait -= dt;
      else {
        sc.y += sc.dir * (sc.dir > 0 ? 30 : 160) * dt;
        if (sc.y >= over) { sc.dir = -1; sc.wait = 3.2; }
        else if (sc.y <= 0) { sc.dir = 1; sc.wait = 4; }
      }
      sc.y = U.clamp(sc.y, 0, over);
      scr.style.transform = 'translateY(' + (-sc.y).toFixed(1) + 'px)';
    };
    const renderLen = () => {
      const rows = box.querySelectorAll('.ht-len');
      rows.forEach((row, i) => row.classList.toggle('f', rows.length > 1 && i === (FG.Runner.howRow || 0)));
      const lv = box.querySelector('[data-row="len"] .lv');
      if (lv) {
        const cur = S.lenOf(def);
        lv.innerHTML = lenKeys(def).map((k) => '<span class="' + (k === cur ? 'on' : '') + '" data-len="' + k + '">' + esc(lenName(def, k)) + '<small>' + esc(def.lengths[k]) + '</small></span>').join('');
      }
      const ov = box.querySelector('[data-row="opt"] .lv');
      if (ov) {
        const o = def.option, cur = S.optOf(def);
        ov.innerHTML = Object.keys(o.values).map((k) => '<span class="' + (k === cur ? 'on' : '') + '" data-opt="' + k + '">' + esc(o.names[k]) + '<small>' + esc(o.values[k]) + '</small></span>').join('');
      }
    };
    renderLen();
    box.addEventListener('click', (ev) => {
      const l = ev.target.closest('[data-len]');
      if (l) UI.howtoSetLen(def, l.dataset.len);
      const o = ev.target.closest('[data-opt]');
      if (o) UI.howtoSetOpt(def, o.dataset.opt);
    });
    UI.howtoRenderLen = renderLen;
    UI.openOverlay(box, {
      _tick: (dt) => {
        t += dt;
        tickScroll(dt);
        g.setTransform(1, 0, 0, 1, 0, 0);
        FG.Covers.draw(g, def, 1144, 640, t);
      },
      _update: () => true, // girişi Runner.howtoInput yönetir
    });
    void onGo;
  };
  UI.howtoSetLen = (def, v) => {
    if (S.lenOf(def) === v) return;
    S.setLen(def, v);
    A.play('card');
    if (UI.howtoRenderLen) UI.howtoRenderLen();
    FG.Runner.recreate();
  };
  UI.howtoSetOpt = (def, v) => {
    if (S.optOf(def) === v) return;
    S.setOpt(def, v);
    A.play('card');
    if (UI.howtoRenderLen) UI.howtoRenderLen();
    FG.Runner.recreate();
  };
  UI.howtoReady = (ready) => {
    if (!UI.overlay) return;
    UI.overlay.querySelectorAll('.hcol').forEach((col) => {
      const on = !!ready[col.dataset.slot];
      const was = col.classList.contains('on');
      col.classList.toggle('on', on);
      if (on !== was) col.querySelector('.hr .ht').textContent = on ? 'Hazır' : 'Hazırsan Bas';
    });
  };

  // ---------- Duraklatma ----------
  UI.openPause = (acts) => {
    const box = h('div', 'ocard wide pause');
    const R = FG.Runner;
    const def = R.def;
    box.innerHTML = '<div class="pz-l"><div class="kicker">Duraklatıldı</div><h2>' + esc(def.name) + '</h2><div class="os">' + esc(S.modeLabel()) + (def.lengths ? ' · ' + esc(lenName(def, S.lenOf(def))) + ' (' + esc(def.lengths[S.lenOf(def)]) + ')' : '') + (def.option && R.ctx.opt && R.ctx.players.length >= (def.option.minPlayers || 1) ? ' · ' + esc(def.option.names[R.ctx.opt]) + (def.option.label === 'Yarışma' ? '' : ' Ekran') : '') + ' · ' + U.fmtTime(R.t) + ' oynandı</div><div class="pz-btns"></div></div>' +
      '<div class="pz-r"><div class="pz-cols"></div></div>';
    const bb = box.querySelector('.pz-btns');
    bb.appendChild(UI.btn('Devam Et', acts.resume, { cls: 'btn primary', icon: 'play' }));
    bb.appendChild(UI.btn('Baştan Başla', acts.restart, { icon: 'restart' }));
    bb.appendChild(UI.btn('Oyundan Çık', acts.quit, { cls: 'btn ghost', icon: 'exit' }));
    // ses seviyeleri oyundan çıkmadan sağ ve sol yön tuşlarıyla değişir
    const vol = h('div', 'pz-vol');
    vol.innerHTML = '<div class="pz-vh">Ses Seviyeleri <small>Sol ve sağ ile değiştir</small></div>';
    for (const r of volRows(true)) vol.appendChild(r);
    bb.parentNode.appendChild(vol);
    const cols = box.querySelector('.pz-cols');
    cols.style.gridTemplateColumns = 'repeat(' + Math.min(2, R.ctx.players.length) + ',1fr)';
    R.ctx.players.forEach((p) => {
      const col = h('div', 'hcol mini');
      col.innerHTML = '<div class="hh" style="background:' + U.mix(p.color, '#ffffff', 0.72) + '">' + UI.portraitImg(p, 52) + '<div style="min-width:0"><div class="hn">' + esc(p.name) + '</div><div class="hd">' + ico(I.deviceIcon(p.device)) + esc(I.deviceName(p.device)) + '</div></div></div><div class="hl">' + controlRows(def, p.device) + '</div>';
      cols.appendChild(col);
    });
    UI.openOverlay(box, {
      _back: () => { A.play('back'); acts.resume(); },
      _update: () => {
        for (const c of I.list()) if (c.type !== 'kb' && c.pressed('start')) { acts.resume(); return true; }
        return false;
      },
    });
  };

  // =========================================================
  // SONUÇLAR
  // =========================================================
  const results = UI.screen('results', 'results');
  results.el.innerHTML = '<div class="res-head"><div class="res-game"></div><div class="res-title"></div><div class="res-sub"></div></div><div class="res-body"></div><div class="res-btns"></div>' + UI.hintsHTML([['a', 'Seç'], ['b', 'Oyun Listesi']]);
  const resBtns = results.el.querySelector('.res-btns');
  results.enter = ({ def, out }) => {
    results.def = def;
    results.el.querySelector('.res-game').textContent = def.name;
    const title = results.el.querySelector('.res-title');
    title.textContent = out.headline;
    title.style.color = out.draw ? '' : out.winnerColor;
    const act = S.active();
    const lead = act.slice().sort((a, b) => (S.standings[b.slot] || 0) - (S.standings[a.slot] || 0))[0];
    results.el.querySelector('.res-sub').textContent = out.sub || (lead && act.length > 1 ? 'Turnuvada önde: ' + lead.name + ', ' + (S.standings[lead.slot] || 0) + ' puan' : '');
    const body = results.el.querySelector('.res-body');
    if (out.teamRows) {
      body.innerHTML = '<div class="res-teams">' + out.teamRows.map((tr) => {
        const win = tr.place === 0 && !out.draw;
        return '<div class="tbox' + (win ? ' win' : '') + '">' + (win ? '<div class="badge">KAZANAN</div>' : '<div class="badge ghost">' + (out.draw ? 'BERABERE' : 'İKİNCİ') + '</div>') +
          '<div class="tn"><i style="background:' + tr.t.color + '"></i>' + esc(tr.t.name) + '</div><div class="ts">' + esc(String(tr.text)) + '</div>' +
          '<div class="tm">' + tr.t.members.map((m) => {
            const row = out.rows.find((r) => r.p.slot === m.slot);
            return '<div class="tp">' + UI.charImg(m, 130, 150, { expr: win || out.draw ? 'win' : 'sad', wave: win }) + '<span>' + esc(m.name) + '</span><small>' + esc(row ? row.text || String(row.score) : '') + '</small><b>+' + (row ? row.pts : 0) + ' puan</b></div>';
          }).join('') + '</div></div>';
      }).join('') + '</div>';
    } else {
      const order = out.rows.length >= 3 ? [1, 0, 2, 3] : out.rows.length === 2 ? [0, 1] : [0];
      const heights = [220, 160, 110, 70];
      body.innerHTML = '<div class="podium">' + order.filter((i) => out.rows[i]).map((i, k) => {
        const r = out.rows[i];
        const pl = r.place;
        const last = pl === out.rows.length - 1 && out.rows.length > 1;
        return '<div class="pod p' + pl + '">' + UI.charImg(r.p, 200, 200, { expr: pl === 0 ? 'win' : last ? 'sad' : 'happy', wave: pl === 0 }) +
          '<div class="pl"><div class="pn">' + esc(r.p.name) + '</div><div class="ps">' + esc(r.text || String(r.score)) + '</div>' + (out.rows.length > 1 ? '<div class="pts">+' + r.pts + ' puan</div>' : '') + '</div>' +
          '<div class="pb" style="height:' + heights[Math.min(pl, 3)] + 'px;animation-delay:' + (0.1 + k * 0.1) + 's;background:' + (pl === 0 ? '#ffc83d' : U.mix(r.p.color, '#f4ecdc', 0.7)) + '"><div class="pr">' + (pl + 1) + '</div></div></div>';
      }).join('') + '</div>';
    }
    resBtns.innerHTML = '';
    const again = UI.btn('Tekrar Oyna', () => FG.Runner.start(def), { cls: 'btn primary', icon: 'restart' });
    resBtns.appendChild(again);
    resBtns.appendChild(UI.btn('Başka Oyun', () => UI.show('games'), { icon: 'grid' }));
    resBtns.appendChild(UI.btn('Turnuva Tablosu', () => UI.show('standings', { from: 'results' }), { cls: 'btn ghost', icon: 'trophy' }));
    results.first = again;
    if (!out.draw) {
      A.play('win');
      FG.FX.confetti && FG.FX.confetti(FG.W / 2, 200, 120, [out.winnerColor, '#ffc83d', '#f4ecdc']);
    } else A.play('point');
  };
  results.defaultFocus = () => results.first;
  results.back = () => UI.show('games');

  // =========================================================
  // TURNUVA TABLOSU
  // =========================================================
  const stand = UI.screen('standings', 'standings');
  stand.el.innerHTML = UI.head('Turnuva', 'Puan Tablosu', 'Her oyunun sonunda sıraya göre puan dağıtılır. Takım modlarında kazanan takımın her oyuncusu 2 puan alır.') +
    '<div class="panel st-panel"></div><div class="panel st-hist"><h4>Son Oyunlar</h4><div class="hist"></div></div><div class="st-btns"></div>' + UI.hintsHTML([['a', 'Seç'], ['b', 'Geri']]);
  const stBtns = stand.el.querySelector('.st-btns');
  stand.enter = (prm) => {
    stand.from = prm.from;
    const act = S.active();
    const list = (act.length ? act : S.profiles.map((pr, i) => (pr ? { slot: i, name: pr.name, look: pr.look, color: pr.color } : null)).filter(Boolean))
      .map((p) => ({ p, pts: S.standings[p.slot] || 0 })).sort((a, b) => b.pts - a.pts);
    const max = Math.max(1, ...list.map((r) => r.pts));
    stand.el.querySelector('.st-panel').innerHTML = list.length ? list.map((r, i) => '<div class="srow' + (i === 0 && r.pts > 0 ? ' lead' : '') + '"><span class="rk">' + (i + 1) + '</span>' + UI.portraitImg(r.p, 84) + '<span class="sn">' + esc(r.p.name) + '</span><span class="sbar"><i style="width:' + Math.round((r.pts / max) * 100) + '%;background:' + r.p.color + '"></i></span><span class="sp">' + r.pts + '</span></div>').join('') : '<p class="empty">Henüz oyun oynanmadı.</p>';
    const hist = S.history.slice(-9).reverse();
    stand.el.querySelector('.hist').innerHTML = hist.length ? hist.map((x) => '<div><b>' + esc(x.game) + '</b> · ' + esc(x.headline) + '</div>').join('') : 'Henüz oyun oynanmadı.';
    stBtns.innerHTML = '';
    stBtns.appendChild(UI.btn('Geri', () => stand.back(), { cls: 'btn small ghost', icon: 'back' }));
    const rs = UI.btn('Tabloyu Sıfırla', () => {
      if (!rs._armed) {
        rs._armed = true;
        rs.querySelector('.bt').textContent = 'Emin misin? Tekrar bas';
        A.play('error');
        setTimeout(() => { rs._armed = false; if (rs.isConnected) rs.querySelector('.bt').textContent = 'Tabloyu Sıfırla'; }, 2500);
        return;
      }
      S.resetTournament();
      UI.toast('Turnuva tablosu sıfırlandı');
      stand.enter(prm);
      UI.setFocus(stBtns.firstChild, true);
    }, { cls: 'btn small', icon: 'broom' });
    stBtns.appendChild(rs);
  };
  stand.back = () => UI.show(stand.from === 'results' ? 'games' : 'title');

  // =========================================================
  // AYARLAR
  // =========================================================
  const set = UI.screen('settings', 'settings');
  set.el.innerHTML = UI.head('Ayarlar', 'Ayarlar', 'Değerleri sağ ve sol yön tuşlarıyla değiştir.') + '<div class="set-list"></div>' +
    '<div class="set-side panel"><h4>Oyun Kolları</h4><p>Xbox ve PlayStation kolları Chrome ya da Edge\'de kurulum gerektirmeden çalışır. Kol bağlıyken bir tuşa bas, ekranın sağ üstünde bildirim çıkar.</p>' +
    '<h4 style="margin-top:22px">Kol Yetmiyorsa</h4><p><b>Telefonu Kol Yap</b> ile telefonlar QR kodla bağlanır, uygulama gerekmez. <b>Klavye Tuşları</b> ekranında tek klavyeyi iki kişiye bölebilirsin.</p>' +
    '<h4 style="margin-top:22px">Görüntü</h4><p>Hızlı mod, eski bilgisayarlarda çözünürlüğü düşürüp kare hızını korur.</p></div>' +
    UI.hintsHTML([['move', 'Değiştir'], ['a', 'Seç'], ['b', 'Geri']]);
  const setList = set.el.querySelector('.set-list');
  function row(icon, label, render, adj, act) {
    const r = UI.btn('', act || (() => adj(1)), { cls: 'set-row' });
    r.innerHTML = '<span class="bi">' + ico(icon) + '</span><span class="sl">' + label + '</span><span class="sv"></span>';
    const sv = r.querySelector('.sv');
    r._adj = (d) => { adj(d); sv.innerHTML = render(); };
    r._render = () => (sv.innerHTML = render());
    r._render();
    return r;
  }
  const bars = (v) => '<span class="bar">' + Array.from({ length: 10 }, (_, i) => '<i class="' + (i < Math.round(v * 10) ? 'on' : '') + '"></i>').join('') + '</span>';
  const tog = (v) => '<span class="tg' + (v ? ' on' : '') + '">' + (v ? 'Açık' : 'Kapalı') + '</span>';
  // dört ses satırı: ayarlarda ve duraklatma menüsünde aynısı kullanılır
  function volRows(short) {
    const step = (k, bus, d) => {
      S.settings[k] = U.clamp(Math.round((S.settings[k] + d * 0.1) * 10) / 10, 0, 1);
      A.vol[bus] = S.settings[k];
      A.applyVolumes();
      S.save();
    };
    return [
      row('music', short ? 'Müzik ve Radyo' : 'Müzik ve Radyo', () => bars(S.settings.music), (d) => step('music', 'music', d)),
      row('volume', 'Efektler', () => bars(S.settings.sfx), (d) => { step('sfx', 'sfx', d); A.play('coin'); }),
      row('amb', short ? 'Ortam ve Pişirme' : 'Ortam ve Pişirme Sesleri', () => bars(S.settings.amb), (d) => { step('amb', 'amb', d); A.play('sizzleIn', { cat: 'amb' }); }),
      row('mic', 'Anons Sesi', () => bars(S.settings.voiceVol), (d) => { step('voiceVol', 'voice', d); if (FG.VoiceTest) FG.VoiceTest(); }),
    ];
  }
  set.enter = () => {
    setList.innerHTML = '';
    for (const r of volRows(false)) setList.appendChild(r);
    const keysRow = row('keyboard', 'Klavye Tuşları', () => '<span class="opt"><span class="on">' + esc(keysPresetName()) + '</span></span><span class="go">' + ico('next') + '</span>', () => {}, () => UI.show('keys', { from: 'settings' }));
    setList.appendChild(keysRow);
    const phRow = row('phone', 'Telefonu Kol Yap', () => {
      const P = FG.Phone;
      const n = P.on ? P.list().length : 0;
      return '<span class="tg' + (P.on ? ' on' : '') + '">' + (!P.supported ? 'Desteklenmiyor' : P.on ? (n ? n + ' telefon bağlı' : 'Açık') : 'Kapalı') + '</span><span class="go">' + ico('next') + '</span>';
    }, () => {}, () => UI.show('phones', { from: 'settings' }));
    setList.appendChild(phRow);
    setList.appendChild(row('pad', 'Kol Testi', () => {
      const n = I.pads().filter((c) => !c.phone).length;
      return '<span class="tg' + (n ? ' on' : '') + '">' + (n ? n + ' kol bağlı' : 'Kol yok') + '</span><span class="go">' + ico('next') + '</span>';
    }, () => {}, () => UI.show('padtest', { from: 'settings' })));
    const VOICE = [['off', 'Kapalı'], ['events', 'Olaylar'], ['full', 'Siparişlerle']];
    setList.appendChild(row('info', 'Anons İçeriği', () => '<span class="opt">' + VOICE.map(([k, n]) => '<span class="' + ((S.settings.voice || 'full') === k ? 'on' : '') + '">' + n + '</span>').join('') + '</span>', (d) => {
      const i = VOICE.findIndex(([k]) => k === (S.settings.voice || 'full'));
      S.settings.voice = VOICE[(i + (d || 1) + VOICE.length) % VOICE.length][0];
      S.save();
      A.play('select');
    }));
    setList.appendChild(row('vibrate', 'Kol Titreşimi', () => tog(S.settings.rumble), () => {
      S.settings.rumble = !S.settings.rumble;
      S.save();
      I.pads().forEach((c) => I.feel(c.id, 'lose', 'Titreşim Denemesi'));
    }));
    setList.appendChild(row('shake', 'Ekran Sarsıntısı', () => tog(S.settings.shake), () => {
      S.settings.shake = !S.settings.shake;
      S.save();
    }));
    setList.appendChild(row('bolt', 'Görüntü Kalitesi', () => '<span class="opt"><span class="' + (S.settings.quality !== 'fast' ? 'on' : '') + '">Yüksek</span><span class="' + (S.settings.quality === 'fast' ? 'on' : '') + '">Hızlı</span></span>', () => {
      S.settings.quality = S.settings.quality === 'fast' ? 'high' : 'fast';
      S.save();
      if (FG.onQuality) FG.onQuality();
    }));
    setList.appendChild(row('expand', 'Tam Ekran', () => tog(!!document.fullscreenElement), () => {
      UI.fullscreen();
      setTimeout(() => [...setList.children].forEach((r) => r._render && r._render()), 300);
    }));
    setList.appendChild(UI.btn('Geri', () => UI.show('title'), { cls: 'btn small ghost', icon: 'back' }));
  };
  set.back = () => UI.show('title');

  // =========================================================
  // KONTROLLER
  // =========================================================
  const ctl = UI.screen('controls', 'controls');
  const PAD_SVG = '<svg class="padsvg" viewBox="0 0 520 300"><path d="M130 60 H390 C450 60 490 110 505 190 C520 270 470 300 430 270 L370 220 H150 L90 270 C50 300 0 270 15 190 C30 110 70 60 130 60 Z" fill="#fff" stroke="#1b1e2e" stroke-width="8"/>' +
    '<circle cx="165" cy="190" r="34" fill="#e8dcc4" stroke="#1b1e2e" stroke-width="6"/><circle cx="165" cy="190" r="16" fill="#1b1e2e"/>' +
    '<rect x="110" y="104" width="22" height="62" rx="5" fill="#1b1e2e"/><rect x="90" y="124" width="62" height="22" rx="5" fill="#1b1e2e"/>' +
    '<circle cx="400" cy="100" r="17" fill="#ffc83d" stroke="#1b1e2e" stroke-width="5"/><circle cx="436" cy="135" r="17" fill="#ff5b4a" stroke="#1b1e2e" stroke-width="5"/><circle cx="364" cy="135" r="17" fill="#3d7bff" stroke="#1b1e2e" stroke-width="5"/><circle cx="400" cy="170" r="17" fill="#2fbf71" stroke="#1b1e2e" stroke-width="5"/>' +
    '<text x="400" y="176" font-size="18" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial">A</text><text x="436" y="141" font-size="18" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial">B</text><text x="364" y="141" font-size="18" font-weight="800" text-anchor="middle" fill="#fff" font-family="Arial">X</text><text x="400" y="106" font-size="18" font-weight="800" text-anchor="middle" fill="#1b1e2e" font-family="Arial">Y</text>' +
    '<circle cx="330" cy="210" r="26" fill="#e8dcc4" stroke="#1b1e2e" stroke-width="6"/><circle cx="330" cy="210" r="12" fill="#1b1e2e"/>' +
    '<rect x="232" y="104" width="22" height="14" rx="7" fill="#1b1e2e"/><rect x="268" y="104" width="22" height="14" rx="7" fill="#1b1e2e"/></svg>';
  ctl.el.innerHTML = UI.head('Kontroller', 'Kontroller', 'Bir klavyede iki ya da üç kişi rahatça oynayabilir. Kollar ve telefonlarla karışık da olur.') + '<div class="ctl-btns"></div><div class="ctrl-grid"></div>' + UI.hintsHTML([['a', 'Seç'], ['b', 'Geri']]);
  const ctlBtns = ctl.el.querySelector('.ctl-btns');
  ctlBtns.appendChild(UI.btn('Tuşları Değiştir', () => UI.show('keys', { from: 'controls' }), { cls: 'btn small', icon: 'keyboard' }));
  ctlBtns.appendChild(UI.btn('Telefonu Kol Yap', () => UI.show('phones', { from: 'controls' }), { cls: 'btn small', icon: 'phone' }));
  ctlBtns.appendChild(UI.btn('Kol Testi', () => UI.show('padtest', { from: 'controls' }), { cls: 'btn small', icon: 'pad' }));
  ctl.enter = () => {
    const gridEl = ctl.el.querySelector('.ctrl-grid');
    const pads = I.pads();
    let html = '<div class="cbox pad"><h4>' + ico('pad') + 'Oyun Kolu ve Telefon</h4>' + PAD_SVG +
      '<div class="cl"><span>Hareket</span><b>Sol çubuk ya da yön tuşları</b></div><div class="cl"><span>Aksiyon</span><span class="btnglyph a">A</span></div><div class="cl"><span>İkinci Tuş</span><span class="btnglyph b">B</span></div><div class="cl"><span>Duraklat</span><b>Menü tuşu</b></div>' +
      '<div class="cl"><span>Bağlı</span><b>' + (pads.length ? pads.map((c) => esc(I.deviceName(c.id))).join(', ') : 'Yok. Koldaki bir tuşa bas.') + '</b></div></div>';
    I.KB.filter((s) => I.schemeOn(s)).forEach((s) => {
      const id = s.id;
      html += '<div class="cbox"><h4>' + ico('keyboard') + esc(s.short) + ' <small>' + esc(s.side) + '</small></h4>' +
        '<div class="cl"><span>Hareket</span><span class="kk">' + I.moveGlyph(id) + '</span></div>' +
        '<div class="cl"><span>Aksiyon (A)</span>' + I.glyph(id, 'a') + '</div><div class="cl"><span>İkinci Tuş (B)</span>' + I.glyph(id, 'b') + '</div>' +
        '<div class="cl"><span>X / Y</span><span class="kk">' + (I.has(id, 'x') ? I.glyph(id, 'x') : '') + (I.has(id, 'y') ? I.glyph(id, 'y') : '') + '</span></div></div>';
    });
    gridEl.innerHTML = html;
  };
  ctl.back = () => UI.show('title');
  ctl.defaultFocus = () => ctlBtns.firstChild;

  // =========================================================
  // KLAVYE TUŞLARI
  // =========================================================
  const ACT_NAMES = { up: 'Yukarı', down: 'Aşağı', left: 'Sol', right: 'Sağ', a: 'Aksiyon (A)', b: 'İkinci (B)', x: 'X Tuşu', y: 'Y Tuşu', l: 'L Tuşu', r: 'R Tuşu' };
  function keysPresetKey() {
    const cur = I.keysData();
    for (const k in I.PRESETS) {
      const m = I.presetMaps(k);
      if (I.KB.every((sc) => I.ACTS.every((a) => (cur[sc.id][a] || []).join() === (m[sc.id][a] || []).join()))) return k;
    }
    return '';
  }
  function keysPresetName() {
    const k = keysPresetKey();
    return k ? I.PRESETS[k].name : 'Özel';
  }
  const schemeLabel = (sid) => {
    const sc = I.KB.find((x) => x.id === sid);
    return sc ? sc.side : sid;
  };
  const keysScr = UI.screen('keys', 'settings');
  keysScr.el.innerHTML = UI.head('Ayarlar', 'Klavye Tuşları', 'Değiştirmek istediğin tuşun üstüne gelip Aksiyon\'a bas, sonra yeni tuşa bas. Tuş başka bir yerde kullanılıyorsa ikisi yer değiştirir.') +
    '<div class="kb-top"><div class="kb-back"></div><div class="kb-presets"></div></div><div class="kb-grid"></div><div class="kb-note"></div>' +
    UI.hintsHTML([['a', 'Tuşu Değiştir'], ['b', 'Geri']]);
  const kbGrid = keysScr.el.querySelector('.kb-grid');
  const kbPresets = keysScr.el.querySelector('.kb-presets');
  const kbNote = keysScr.el.querySelector('.kb-note');
  keysScr.el.querySelector('.kb-back').appendChild(UI.btn('Geri', () => keysScr.back(), { cls: 'btn small ghost', icon: 'back' }));
  const NOTE = 'Basılan tuşlar burada yanar. İki kişi aynı klavyede oynarken bazı tuş birleşimleri birlikte algılanmayabilir; birlikte basıp denemek iyi olur. Menülerde Enter seçer, Esc geri döner.';
  let kcap = null;
  let kcells = [];
  function kbNoteSet(html, on) {
    kbNote.innerHTML = html;
    kbNote.classList.toggle('on', !!on);
  }
  function keysRender(focusSid, focusAct) {
    const pk = keysPresetKey();
    kbPresets.innerHTML = '';
    Object.keys(I.PRESETS).forEach((k) => {
      const pr = I.PRESETS[k];
      const b = UI.btn(pr.name, () => {
        I.resetKeys(k);
        S.saveKeys();
        UI.toast('Tuş düzeni: ' + pr.name, null, 'keyboard');
        keysRender();
        const again = [...kbPresets.children].find((e) => e._k === k);
        if (again) UI.setFocus(again, true);
      }, { cls: 'btn small preset' + (pk === k ? ' cur' : ''), icon: pk === k ? 'check' : 'keyboard' });
      b._k = k;
      b.title = pr.desc;
      kbPresets.appendChild(b);
    });
    kbGrid.innerHTML = '';
    kcells = [];
    let focusEl = null;
    I.KB.forEach((sc) => {
      const on = I.schemeOn(sc);
      const user = S.byDevice(sc.id);
      const col = h('div', 'kcol' + (on ? '' : ' off'));
      col.innerHTML = '<div class="kh"><div><b>' + esc(on ? sc.short : 'Kapalı') + '</b><small>' + esc(sc.side) + '</small></div>' + (user ? '<span class="ku" style="--c:' + user.color + '">' + esc(user.name) + '</span>' : '') + '</div>';
      const rows = h('div', 'krows');
      I.ACTS.forEach((act) => {
        const codes = sc.map[act];
        const need = I.NEED.indexOf(act) >= 0;
        const empty = !codes.length;
        const r = h('div', 'krow');
        r.innerHTML = '<span class="kl">' + ACT_NAMES[act] + '</span>';
        const cell = UI.btn('<span class="cap">' + (empty ? (need && on ? 'Boş' : '—') : esc(I.codeName(codes[0]))) + '</span>' + (codes.length > 1 ? '<em>+' + (codes.length - 1) + '</em>' : ''), () => keysCapture(sc.id, act, cell), { cls: 'kkey' + (empty ? ' empty' : '') + (empty && need && on ? ' bad' : '') });
        cell._codes = codes.slice();
        r.appendChild(cell);
        rows.appendChild(r);
        kcells.push(cell);
        if (sc.id === focusSid && act === focusAct) focusEl = cell;
      });
      col.appendChild(rows);
      const ft = h('div', 'kft');
      ft.appendChild(UI.btn(on ? 'Bu Düzeni Kapat' : 'Bu Düzeni Aç', () => {
        if (on) I.disableScheme(sc.id);
        else I.enableScheme(sc.id);
        S.saveKeys();
        keysRender();
        const btn = [...kbGrid.querySelectorAll('.kft .btn')][I.KB.indexOf(sc)];
        if (btn) UI.setFocus(btn, true);
      }, { cls: 'btn small ghost', icon: on ? 'close' : 'plus' }));
      col.appendChild(ft);
      kbGrid.appendChild(col);
    });
    if (focusEl) UI.setFocus(focusEl, true);
  }
  function keysCapture(sid, act, el) {
    keysEndCap();
    kcap = { sid, act, el, t: 0 };
    el.classList.add('cap-on');
    el.querySelector('.cap').textContent = 'Tuşa bas';
    const opt = I.NEED.indexOf(act) < 0;
    kbNoteSet('<b>' + esc(schemeLabel(sid)) + ' · ' + ACT_NAMES[act] + '</b> için yeni tuşa bas.<span>Esc: vazgeç' + (opt ? ' · Backspace: boşalt' : '') + '</span>', true);
    I.capture = (code) => keysOnCap(code);
  }
  function keysEndCap() {
    I.capture = null;
    if (!kcap) return;
    kcap = null;
    kbNoteSet(NOTE);
  }
  function keysOnCap(code) {
    if (!kcap) return;
    const { sid, act } = kcap;
    if (code === 'Escape') {
      A.play('back');
      keysEndCap();
      keysRender(sid, act);
      return;
    }
    if (code === 'Backspace') {
      if (I.clearKey(sid, act)) {
        S.saveKeys();
        A.play('back');
        keysEndCap();
        keysRender(sid, act);
      } else {
        A.play('error');
        UI.toast(ACT_NAMES[act] + ' boş bırakılamaz', 'err', 'keyboard');
      }
      return;
    }
    if (!I.validCode(code)) {
      A.play('error');
      UI.toast((I.codeName(code) || 'Bu') + ' tuşu atanamaz, başka bir tuş dene', 'err', 'keyboard');
      return;
    }
    const res = I.setKey(sid, act, code);
    S.saveKeys();
    A.play('select');
    const sw = res && res.swapped;
    if (sw) UI.toast(I.codeName(code) + ' buraya alındı. ' + schemeLabel(sw.sid) + ' · ' + ACT_NAMES[sw.act] + (sw.code ? ' artık ' + I.codeName(sw.code) : ' boş kaldı'), sw.code ? null : 'err', 'swap');
    keysEndCap();
    keysRender(sid, act);
  }
  keysScr.enter = (prm) => {
    keysScr.from = (prm && prm.from) || 'settings';
    kbNoteSet(NOTE);
    keysRender();
  };
  keysScr.defaultFocus = () => kcells[0] || null;
  keysScr.exit = () => keysEndCap();
  keysScr.tick = (dt) => {
    for (const c of kcells) {
      let on = false;
      for (const code of c._codes) if (I.isKeyDown(code)) { on = true; break; }
      if (on !== !!c._live) {
        c._live = on;
        c.classList.toggle('live', on);
      }
    }
    if (kcap) {
      kcap.t += dt;
      if (kcap.t > 12) {
        const { sid, act } = kcap;
        keysEndCap();
        keysRender(sid, act);
      }
    }
  };
  keysScr.update = () => {
    if (!kcap) return false;
    // tuş beklenirken kol ile vazgeçilebilir
    for (const c of I.list()) {
      if (c.type !== 'kb' && (c.pressed('b') || c.pressed('start'))) {
        const { sid, act } = kcap;
        A.play('back');
        keysEndCap();
        keysRender(sid, act);
        break;
      }
    }
    return true;
  };
  keysScr.back = () => {
    keysEndCap();
    UI.show(keysScr.from === 'controls' ? 'controls' : 'settings');
  };

  // =========================================================
  // TELEFONU KOL YAP
  // =========================================================
  const ph = UI.screen('phones', 'settings');
  ph.el.innerHTML = UI.head('Kontroller', 'Telefonu Kol Yap', 'Telefonun kamerasıyla kodu okut. Açılan sayfa telefonunu oyun koluna çevirir, uygulama kurmana gerek yok.') +
    '<div class="ph-qr"><div class="qrbox"><img alt=""><div class="qrwait"><i></i></div></div><div class="ph-code"><small>Kod</small><b></b></div><div class="ph-url"></div></div>' +
    '<div class="ph-side panel"><div class="ph-stat"></div><h4>Bağlı Telefonlar</h4><div class="ph-list"></div>' +
    '<ol class="ph-steps"><li><b>1</b><span>Telefonun kamerasını QR koda tut, çıkan bağlantıya dokun.</span></li><li><b>2</b><span>Sayfa açılınca telefon kendiliğinden bağlanır. İstersen kodu elle de yazabilirsin.</span></li><li><b>3</b><span>Oyuncular ekranında telefondaki <i class="btnglyph a">A</i> düğmesine basıp katıl.</span></li></ol>' +
    '<p class="ph-tip">Telefon ile bilgisayar aynı Wi-Fi ağında olmalı. Ekranı kilitlenen telefon kopar ve oyun duraklar. Ekran açılınca telefon aynı oyuncuya kendiliğinden döner.</p>' +
    '<p class="ph-tip">Telefonu bilgisayara Xbox kolu olarak tanıtan uygulamalar da çalışır. Windows onu kol olarak görüyorsa oyun da görür; bu ekrana gerek kalmaz.</p><div class="ph-btns"></div></div>' +
    UI.hintsHTML([['a', 'Seç'], ['b', 'Geri']]);
  const phImg = ph.el.querySelector('.qrbox img');
  const phBtns = ph.el.querySelector('.ph-btns');
  let phKey = '', phT = 0;
  function phRenderQR() {
    const P = FG.Phone;
    const key = P.on ? P.url() : '';
    if (key === phKey) return;
    phKey = key;
    ph.el.querySelector('.ph-code b').textContent = P.on ? P.prettyCode() : '---';
    ph.el.querySelector('.ph-url').textContent = P.on ? P.shortUrl() : '';
    if (!key) {
      phImg.removeAttribute('src');
      return;
    }
    try {
      phImg.src = FG.QR.toCanvas(key, 560, { fg: '#1b1e2e', bg: '#ffffff', quiet: 2 }).toDataURL('image/png');
    } catch (e) {
      console.warn(e);
      phImg.removeAttribute('src');
    }
  }
  function phRender() {
    const P = FG.Phone;
    phRenderQR();
    const stt = P.status();
    const list = P.on ? P.list() : [];
    const T = {
      unsupported: ['bad', 'Bu tarayıcı telefon kolunu desteklemiyor. Chrome ya da Edge ile aç.'],
      off: ['bad', 'Telefon kolları kapalı.'],
      connecting: ['mid', 'Sunucuya bağlanıyor'],
      offline: ['bad', 'İnternete ulaşılamıyor. Telefon kolu için bilgisayar internete bağlı olmalı.'],
      ready: ['ok', list.length ? 'Hazır · ' + list.length + ' telefon bağlı' : 'Hazır, telefon bekleniyor'],
    }[stt];
    ph.el.querySelector('.ph-stat').innerHTML = '<i class="' + T[0] + '"></i><span>' + esc(T[1]) + '</span>';
    ph.el.querySelector('.qrbox').classList.toggle('dim', stt !== 'ready');
    const box = ph.el.querySelector('.ph-list');
    if (!list.length) box.innerHTML = '<div class="ph-empty">Henüz bağlanan telefon yok.</div>';
    else {
      box.innerHTML = list.map((pe) => {
        const p = S.byDevice(pe.dev.id);
        const ms = Math.round(pe.rtt);
        return '<div class="ph-row"><span class="pi">' + ico('phone') + '</span><b>' + esc(I.deviceName(pe.dev.id)) + '</b>' +
          (p ? '<span class="pp">' + UI.portraitImg(p, 34) + esc(p.name) + '</span>' : '<span class="pp none">Oyuncu seçmedi</span>') +
          '<span class="ms' + (ms >= 140 ? ' bad' : ms >= 60 ? ' mid' : '') + '">' + (ms ? ms + ' ms' : '') + '</span></div>';
      }).join('');
    }
  }
  ph.enter = (prm) => {
    if (prm && prm.from) ph.from = prm.from;
    if (!ph.from) ph.from = 'settings';
    FG.Phone.start();
    phKey = '';
    phBtns.innerHTML = '';
    const back = UI.btn(ph.from === 'lobby' ? 'Oyunculara Dön' : 'Geri', () => ph.back(), { cls: 'btn small', icon: 'back' });
    phBtns.appendChild(back);
    phBtns.appendChild(UI.btn('Yeni Kod', () => {
      FG.Phone.renew();
      UI.toast('Yeni kod: ' + FG.Phone.prettyCode(), null, 'phone');
      phRender();
    }, { cls: 'btn small ghost', icon: 'restart' }));
    phBtns.appendChild(UI.btn('Kapat', () => {
      FG.Phone.stop();
      UI.toast('Telefon kolları kapatıldı', null, 'phone');
      ph.back();
    }, { cls: 'btn small ghost', icon: 'close' }));
    ph.first = back;
    phRender();
  };
  ph.defaultFocus = () => ph.first;
  ph.tick = (dt) => {
    phT += dt;
    if (phT > 0.4) {
      phT = 0;
      phRender();
    }
  };
  ph.back = () => {
    const to = ph.from === 'lobby' ? 'lobby' : ph.from === 'controls' ? 'controls' : 'settings';
    ph.from = null;
    UI.show(to);
  };

  // =========================================================
  // KOL TESTİ: tarayıcının gördüğü kolları ve tuşlarını canlı gösterir
  // =========================================================
  const pt = UI.screen('padtest', 'settings');
  pt.el.innerHTML = UI.head('Kontroller', 'Kol Testi', 'Tuşlara bas: karşılığı ve numarası yanmalı. A\'ya basınca kol titrer.') +
    '<div class="pt-grid"></div>' +
    '<div class="pt-side panel"><h4>Kol Görünmüyorsa</h4><ol class="ph-steps">' +
    '<li><b>1</b><span>Koldaki bir tuşa bas. Tarayıcı kolu ilk tuşla tanır.</span></li>' +
    '<li><b>2</b><span>Oyunu Chrome ya da Edge ile aç. Tarayıcı en çok 4 kol gösterir.</span></li></ol>' +
    '<h4 style="margin-top:20px">Tuşlar Yanmıyorsa</h4><ol class="ph-steps">' +
    '<li><b>3</b><span>Kartta <b>Tuşları Tanıt</b>\'a bas ve kolun tuşlarını sırayla göster. Oyun bu kolu artık böyle okur.</span></li>' +
    '<li><b>4</b><span>Alttaki numaraların hiçbiri yanmıyorsa veri Windows\'tan gelmiyor. <b>Win + R</b>, <b>joy.cpl</b> yaz, kolun Özellikler\'inde tuşlara bas. Orada da yanmıyorsa SCP Toolkit kolun sürücüsünü değiştirmiş: Aygıt Yöneticisi\'nde kolu kaldır, "sürücüyü sil" kutusunu işaretle, kolu yeniden tak.</span></li></ol>' +
    '<p class="ph-tip">PS3 kolu SCP ile Xbox kolu olarak görünür, bu normal.</p><div class="pt-phones"></div><div class="ph-btns pt-btns"></div></div>' +
    UI.hintsHTML([['b', 'Basılı Tut: Geri']]);
  const ptGrid = pt.el.querySelector('.pt-grid');
  const PT_BTN = [['a', 0], ['b', 1], ['x', 2], ['y', 3]];
  const PT_PILL = [['LB', 4, 'l'], ['RB', 5, 'r'], ['LT', 6], ['RT', 7], ['Geri', 8], ['Menü', 9, 'start'], ['L3', 10], ['R3', 11]];
  const PT_DIR = [['u', 12, 'up'], ['d', 13, 'down'], ['l', 14, 'left'], ['r', 15, 'right']];
  // Tanıtma adımları: [eylem, ad, isteğe bağlı]
  const PT_STEPS = [
    ['a', 'A', false], ['b', 'B', false], ['x', 'X', true], ['y', 'Y', true],
    ['up', 'Yukarı', false], ['down', 'Aşağı', false], ['left', 'Sol', false], ['right', 'Sağ', false],
    ['l', 'LB / L1', true], ['r', 'RB / R1', true], ['start', 'Menü', true],
  ];
  const PT_ARROW = { up: '↑', down: '↓', left: '←', right: '→' };
  const ptKeys = ['', '', '', ''];
  const ptSeen = [null, null, null, null];
  let ptLearn = null;
  const ptName = (id) => {
    const t = String(id || '').replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
    if (/xinput|xbox|045e/i.test(id)) return /360/.test(id) ? 'Xbox 360 kolu' : 'Xbox kolu';
    if (/054c|playstation|dualsense|dualshock|wireless controller/i.test(id)) return 'PlayStation kolu';
    return t.slice(0, 24) || 'Oyun kolu';
  };
  const ptPads = () => {
    let pads = [];
    try { pads = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) { pads = []; }
    return pads;
  };
  const ptPressed = (x) => !!x && (x.pressed || x.value > 0.5);
  const ptStepName = (k) => (PT_STEPS.find((s) => s[0] === k) || [k, k])[1];
  const ptSame = (p, q) => !!p && !!q && p.b === q.b && p.a === q.a && p.s === q.s &&
    (p.v == null ? q.v == null : q.v != null && Math.abs(p.v - q.v) < 0.09);
  // Silinen bir düğmede odak kaldıysa odağı Geri'ye taşı
  const ptFixFocus = () => { if (!UI.focus || !document.body.contains(UI.focus)) UI.setFocus(pt.first, true); };

  function ptBuild(i, gp) {
    const box = ptGrid.children[i];
    ptSeen[i] = null;
    if (!gp) {
      box.className = 'pt-card empty';
      box.innerHTML = '<div class="pt-slot">Yuva ' + (i + 1) + '</div><div class="pt-none">Boş<small>Kolu bağla ve bir tuşuna bas</small></div>';
      ptFixFocus();
      return;
    }
    const learned = !!I.padMapFor(gp.id);
    const nb = Math.min(gp.buttons.length, 20), na = Math.min(gp.axes.length, 10);
    let rb = '', ra = '';
    for (let j = 0; j < nb; j++) rb += '<i>' + j + '</i>';
    for (let j = 0; j < na; j++) ra += '<span class="pt-ax"><em></em><b>E' + j + '</b></span>';
    box.className = 'pt-card';
    box.innerHTML = '<div class="pt-top"><span class="pt-slot">Yuva ' + (i + 1) + '</span><b>' + esc(ptName(gp.id)) + '</b></div>' +
      '<div class="pt-id">' + esc(String(gp.id).slice(0, 70)) + '</div>' +
      '<div class="pt-pad"><div class="pt-stick"><i></i></div><div class="pt-dpad">' + PT_DIR.map(([k]) => '<i class="' + k + '"></i>').join('') + '</div>' +
      '<div class="pt-face">' + PT_BTN.map(([k]) => '<span class="btnglyph ' + k + '">' + k.toUpperCase() + '</span>').join('') + '</div><div class="pt-stick r"><i></i></div></div>' +
      '<div class="pt-pills">' + PT_PILL.map(([n]) => '<span>' + n + '</span>').join('') + '</div>' +
      '<div class="pt-raw"><div class="pt-rb">' + rb + '</div><div class="pt-ra">' + ra + '</div></div>' +
      '<div class="pt-foot"><span class="pt-map"></span><span class="pt-flow"></span></div>';
    const top = box.querySelector('.pt-top');
    top.appendChild(UI.btn(learned ? 'Yeniden Tanıt' : 'Tuşları Tanıt', () => ptLearnStart(i), { cls: 'btn small', icon: 'pad' }));
    if (learned) {
      const del = UI.btn('Sil', () => {
        I.clearPadMap(gp.id);
        ptKeys[i] = '#';
        A.play('back');
        UI.toast('Kolun eşlemesi silindi', null, 'pad');
      }, { cls: 'btn small ghost pt-del', icon: 'close' });
      del.title = 'Eşlemeyi sil';
      top.appendChild(del);
    }
    ptFixFocus();
  }

  // ---------- Tuşları tanıtma ----------
  function ptSnap(gp) {
    return { b: Array.from(gp.buttons, ptPressed), a: Array.from(gp.axes) };
  }
  function ptLearnStart(i) {
    const gp = ptPads()[i];
    if (!gp) return;
    const s = ptSnap(gp);
    // tuşlar bırakılmış kabul edilir; eksenlerin duruş değeri (tetik -1, yön ekseni 1,28 gibi) şimdiden alınır
    ptLearn = { slot: i, gpId: gp.id, step: 0, map: {}, rest: { b: s.b.map(() => false), a: s.a }, wait: true, cand: null, msg: '' };
    A.play('select');
    ptLearnView();
  }
  function ptLearnView() {
    const L = ptLearn, box = ptGrid.children[L.slot];
    const [k, name, opt] = PT_STEPS[L.step];
    const face = k.length === 1 && 'abxy'.indexOf(k) >= 0;
    const glyph = face ? '<span class="btnglyph ' + k + '">' + name + '</span>' : '<span class="pt-key' + (PT_ARROW[k] ? '' : ' long') + '">' + (PT_ARROW[k] || name) + '</span>';
    const ask = face ? name + ' olacak tuşa bas' : PT_ARROW[k] ? name + ' yönüne bas' : name + ' olacak tuşa bas';
    const sub = PT_ARROW[k] ? 'Yön tuşu ya da sol çubuk, hangisiyle oynayacaksan.' : opt ? 'Kolda bu tuş yoksa B ile atla.' : 'Kolda karşılığı olan tuşa bas.';
    box.className = 'pt-card learn';
    box.innerHTML = '<div class="pt-top"><span class="pt-slot">Yuva ' + (L.slot + 1) + '</span><b>Tuşları Tanıt</b><span class="pt-step">' + (L.step + 1) + ' / ' + PT_STEPS.length + '</span></div>' +
      '<div class="pt-ask">' + glyph + '<div><b>' + ask + '</b><small>' + sub + '</small></div></div>' +
      '<div class="pt-msg">' + esc(L.msg) + '</div><div class="pt-lacts"></div>';
    const acts = box.querySelector('.pt-lacts');
    if (opt) acts.appendChild(UI.btn('Atla', () => ptLearnNext(null), { cls: 'btn small ghost' }));
    acts.appendChild(UI.btn('Vazgeç', () => ptLearnCancel(), { cls: 'btn small ghost', icon: 'close' }));
    ptFixFocus();
  }
  function ptLearnNext(got) {
    const L = ptLearn;
    if (!L) return;
    if (got) L.map[PT_STEPS[L.step][0]] = got;
    L.msg = '';
    L.step++;
    if (L.step >= PT_STEPS.length) {
      const ok = I.setPadMap(L.gpId, L.map);
      ptLearn = null;
      ptKeys[L.slot] = '#';
      A.play(ok ? 'ready' : 'error');
      UI.toast(ok ? 'Kol tanıtıldı, oyun bu kolu artık böyle okur' : 'Eşleme kaydedilemedi', ok ? null : 'err', 'pad');
      return;
    }
    A.play(got ? 'tick' : 'nav', { p: 1.2 });
    ptLearnView();
  }
  function ptLearnCancel() {
    if (!ptLearn) return;
    ptKeys[ptLearn.slot] = '#';
    ptLearn = null;
    A.play('back');
  }
  function ptLearnTick(gp) {
    const L = ptLearn;
    const now = ptSnap(gp);
    const off = (j) => Math.abs(now.a[j] - (L.rest.a[j] || 0));
    if (L.wait) {
      // önceki basış bırakılmadan yeni adım başlamaz
      if (now.b.every((v) => !v) && now.a.every((v, j) => off(j) < 0.3)) L.wait = false;
      return;
    }
    let got = null;
    for (let j = 0; j < now.b.length && !got; j++) if (now.b[j]) got = { b: j };
    if (!got) {
      // eksen: en çok oynayanı al, çubuk sonuna varsın diye kısa süre tepe değeri izle
      if (!L.cand) {
        let best = -1, bd = 0.45;
        for (let j = 0; j < now.a.length; j++) if (off(j) > bd) { bd = off(j); best = j; }
        if (best < 0) return;
        L.cand = { a: best, peak: now.a[best], t: performance.now() };
        return;
      }
      const c = L.cand, v = now.a[c.a];
      if (Math.abs(v - (L.rest.a[c.a] || 0)) > Math.abs(c.peak - (L.rest.a[c.a] || 0))) c.peak = v;
      if (performance.now() - c.t < 140) return;
      L.cand = null;
      const r = L.rest.a[c.a] || 0;
      // boştayken 1'in dışında duran eksen yön eksenidir (her yön ayrı bir değer): değeriyle saklanır.
      // Çubuk ve tetik yönüyle saklanır, yarım itilse de doğru yön alınır.
      got = Math.abs(r) > 1.05 ? { a: c.a, v: Math.round(c.peak * 1000) / 1000 } : { a: c.a, s: c.peak > r ? 1 : -1 };
    }
    L.wait = true;
    if (PT_STEPS[L.step][2] && L.map.b && ptSame(got, L.map.b)) {
      ptLearnNext(null);
      return;
    }
    for (const k in L.map) {
      if (ptSame(got, L.map[k])) {
        L.msg = 'Bu tuş zaten ' + ptStepName(k) + ' oldu. Başka bir tuşa bas.';
        A.play('error');
        ptLearnView();
        return;
      }
    }
    ptLearnNext(got);
  }

  function ptRender() {
    const pads = ptPads();
    const now = performance.now();
    for (let i = 0; i < 4; i++) {
      const gp = pads[i] && pads[i].connected !== false ? pads[i] : null;
      if (ptLearn && ptLearn.slot === i) {
        if (gp && gp.id === ptLearn.gpId) {
          ptLearnTick(gp);
          continue;
        }
        ptLearnCancel();
      }
      const map = gp ? I.padMapFor(gp.id) : null;
      const key = gp ? gp.id + '|' + gp.mapping + '|' + !!map + '|' + gp.buttons.length + '|' + gp.axes.length : '';
      if (key !== ptKeys[i]) { ptKeys[i] = key; ptBuild(i, gp); }
      if (!gp) continue;
      const box = ptGrid.children[i];
      const raw = (n) => ptPressed(gp.buttons[n]);
      const on = (n, k) => (map ? !!k && I.bindVal(gp, map[k]) > 0 : raw(n));
      box.querySelectorAll('.pt-face .btnglyph').forEach((el, k) => el.classList.toggle('dim', !on(PT_BTN[k][1], PT_BTN[k][0])));
      box.querySelectorAll('.pt-pills span').forEach((el, k) => el.classList.toggle('on', on(PT_PILL[k][1], PT_PILL[k][2])));
      box.querySelectorAll('.pt-dpad i').forEach((el, k) => el.classList.toggle('on', on(PT_DIR[k][1], PT_DIR[k][2])));
      const sticks = box.querySelectorAll('.pt-stick i');
      const ax = (n) => U.clamp(gp.axes[n] || 0, -1, 1);
      sticks[0].style.transform = 'translate(' + (ax(0) * 26).toFixed(1) + 'px,' + (ax(1) * 26).toFixed(1) + 'px)';
      sticks[1].style.transform = 'translate(' + (ax(2) * 26).toFixed(1) + 'px,' + (ax(3) * 26).toFixed(1) + 'px)';
      // ham veri: tuş numaraları ve eksenler
      let sig = '';
      box.querySelectorAll('.pt-rb i').forEach((el, j) => {
        const p = raw(j);
        el.classList.toggle('on', p);
        if (p) sig += j + ',';
      });
      box.querySelectorAll('.pt-ax em').forEach((el, j) => {
        const v = U.clamp(gp.axes[j] || 0, -1, 1);
        el.style.left = (50 + Math.min(0, v) * 50).toFixed(1) + '%';
        el.style.width = (Math.abs(v) * 50).toFixed(1) + '%';
        sig += '|' + Math.round((gp.axes[j] || 0) * 4);
      });
      // veri akışı: kolun durumu en son ne zaman değişti
      let seen = ptSeen[i];
      if (!seen) seen = ptSeen[i] = { sig, at: now, any: false, txt: '' };
      else if (sig !== seen.sig) { seen.sig = sig; seen.at = now; seen.any = true; }
      // A'ya her basışta kol titrer: titreşimin de çalıştığı buradan görülür
      const aNow = on(0, 'a');
      if (aNow && !seen.a) { const dv = I.get('gp' + gp.index); if (dv && dv.type === 'pad') { dv.feelUntil = 0; I.feel(dv.id, 'lose'); } }
      seen.a = aNow;
      const age = (now - seen.at) / 1000;
      const flow = !seen.any ? '<span class="wait">Tuşa bas: veri bekleniyor</span>'
        : age < 1.5 ? '<span class="ok">Veri geliyor</span>'
        : 'Son veri ' + Math.min(99, Math.floor(age)) + ' sn önce';
      const dev = I.get('gp' + gp.index);
      const p = dev && S.byDevice(dev.id);
      const mapTxt = (map ? '<span class="ok">Elle tanıtıldı</span>'
        : gp.mapping === 'standard' ? '<span class="ok">Standart eşleme</span>'
        : '<span class="bad">Standart dışı: Tuşları Tanıt</span>') + (p ? ' · <b>' + esc(p.name) + '</b>' : '');
      const txt = mapTxt + '#' + flow;
      if (txt !== seen.txt) {
        seen.txt = txt;
        box.querySelector('.pt-map').innerHTML = mapTxt;
        box.querySelector('.pt-flow').innerHTML = flow;
      }
    }
    const n = FG.Phone && FG.Phone.on ? FG.Phone.list().length : 0;
    const ph = n ? n + ' telefon bağlı. Telefonlar kollarla birlikte çalışır.' : 'Telefonlar kollarla birlikte de çalışır: Ayarlar › Telefonu Kol Yap.';
    if (pt.phTxt !== ph) {
      pt.phTxt = ph;
      pt.el.querySelector('.pt-phones').innerHTML = '<span class="ph-tip">' + ph + '</span>';
    }
  }
  pt.enter = (prm) => {
    pt.from = (prm && prm.from) || pt.from || 'settings';
    ptLearn = null;
    pt.holdT = 0;
    if (ptGrid.children.length !== 4) ptGrid.innerHTML = '<div></div><div></div><div></div><div></div>';
    ptKeys.fill('#');
    pt.phTxt = '';
    const btns = pt.el.querySelector('.pt-btns');
    btns.innerHTML = '';
    pt.first = UI.btn('Geri', () => pt.back(), { cls: 'btn small', icon: 'back' });
    btns.appendChild(pt.first);
    ptRender();
  };
  pt.exit = () => { ptLearn = null; };
  pt.defaultFocus = () => pt.first;
  pt.tick = () => ptRender();
  // Kollar bu ekranda test edilir, tuşları menüde gezinmez (A'ya basan ekrandan atılmasın).
  // Klavye ve fare gezinir; kolda B basılı tutulursa geri dönülür.
  // Tanıtma sürerken Enter isteğe bağlı adımı atlar, Esc vazgeçer.
  pt.update = (dt) => {
    if (!ptLearn) {
      UI.genericNav(I.list().filter((c) => c.type === 'kb').concat([I.menuDev]));
      if (UI.curName !== 'padtest') return true;
      let held = false;
      for (const c of I.list()) if (c.type === 'pad' && c.down('b')) held = true;
      pt.holdT = held ? (pt.holdT || 0) + dt : 0;
      if (pt.holdT > 0.8) {
        pt.holdT = 0;
        A.play('back');
        pt.back();
      }
      return true;
    }
    pt.holdT = 0;
    let skip = I.menuDev.pressed('a'), cancel = I.esc || I.menuDev.pressed('b');
    for (const c of I.list()) {
      if (c.type !== 'kb') continue;
      if (c.pressed('a')) skip = true;
      if (c.pressed('b')) cancel = true;
    }
    if (cancel) ptLearnCancel();
    else if (skip && PT_STEPS[ptLearn.step][2]) ptLearnNext(null);
    return true;
  };
  pt.back = () => {
    const to = pt.from === 'controls' ? 'controls' : pt.from === 'lobby' ? 'lobby' : 'settings';
    pt.from = null;
    UI.show(to);
  };
})();
