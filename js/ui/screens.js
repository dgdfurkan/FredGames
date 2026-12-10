/* Fred Party - oyun seçimi, oyun öncesi kontrol kartları, duraklatma, sonuç, turnuva, ayarlar, kontroller */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, A = FG.Audio, I = FG.Input, S = FG.State, UI = FG.UI;
  const h = UI.h, ico = UI.ico, esc = U.escape;
  const LEN_NAMES = { short: 'Kısa', normal: 'Normal', long: 'Uzun' };
  const LENS = ['short', 'normal', 'long'];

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
    '<div class="games-grid"></div>' +
    '<div class="ginfo"><canvas width="560" height="324"></canvas><div class="gtext"><div class="gin"></div><div class="gid"></div><div class="gmeta"></div></div></div>' +
    '<div class="side"><h3>' + ico('trophy') + 'Turnuva</h3><div class="mode-pill"></div><div class="side-st"></div><div class="tw"></div></div>' +
    '<div class="side-btns"></div>' +
    UI.hintsHTML([['a', 'Oyna'], ['b', 'Geri'], ['y', 'Rastgele']]);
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
    FG.Games.list.forEach((def) => {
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
    for (const c of I.list()) if (c.pressed('y')) { games.random(); return true; }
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
    box.innerHTML = '<div class="ht-left"><canvas width="1144" height="640"></canvas><div class="ht-name">' + esc(def.name) + '</div><div class="ht-desc">' + esc(def.desc) + '</div>' +
      '<div class="ht-rules">' + (def.rules || []).map((r) => '<div>' + esc(r) + '</div>').join('') + '</div>' +
      (def.lengths ? '<div class="ht-len"><span class="ll">Süre</span><span class="lv"></span></div>' : '') + '</div>' +
      '<div class="ht-right"><div class="ht-modeline">' + ico(team ? 'team' : 'user') + '<span>' + esc(S.modeLabel()) + '</span><b>' + esc(team ? def.modes.team : def.modes.ffa) + '</b></div>' +
      '<div class="ht-cols' + (n === 1 ? ' n1' : '') + '" style="grid-template-columns:repeat(' + n + ',minmax(0,1fr))"></div>' +
      '<div class="ht-foot"><span class="fl">Herkes kendi <b>Aksiyon</b> tuşuna basınca oyun başlar</span><span class="fl">' +
      (def.lengths ? '<span class="cap">◀ ▶</span> süreyi değiştir · ' : '') + '<span class="cap">Esc</span> geri</span></div></div>';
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
    const renderLen = () => {
      const lv = box.querySelector('.ht-len .lv');
      if (!lv) return;
      const cur = S.lenOf(def);
      lv.innerHTML = LENS.map((k) => '<span class="' + (k === cur ? 'on' : '') + '" data-len="' + k + '">' + LEN_NAMES[k] + '<small>' + esc(def.lengths[k]) + '</small></span>').join('');
    };
    renderLen();
    box.addEventListener('click', (ev) => {
      const l = ev.target.closest('[data-len]');
      if (l) UI.howtoSetLen(def, l.dataset.len);
    });
    UI.howtoRenderLen = renderLen;
    UI.openOverlay(box, {
      _tick: (dt) => {
        t += dt;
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
    box.innerHTML = '<div class="pz-l"><div class="kicker">Duraklatıldı</div><h2>' + esc(def.name) + '</h2><div class="os">' + esc(S.modeLabel()) + (def.lengths ? ' · ' + LEN_NAMES[S.lenOf(def)] + ' (' + esc(def.lengths[S.lenOf(def)]) + ')' : '') + ' · ' + U.fmtTime(R.t) + ' oynandı</div><div class="pz-btns"></div></div>' +
      '<div class="pz-r"><div class="pz-cols"></div></div>';
    const bb = box.querySelector('.pz-btns');
    bb.appendChild(UI.btn('Devam Et', acts.resume, { cls: 'btn primary', icon: 'play' }));
    bb.appendChild(UI.btn('Baştan Başla', acts.restart, { icon: 'restart' }));
    const fx = UI.btn('Ses ve Titreşim', () => {}, { icon: 'volume' });
    fx._adj = (d) => {
      S.settings.sfx = U.clamp(Math.round((S.settings.sfx + d * 0.1) * 10) / 10, 0, 1);
      A.vol.sfx = S.settings.sfx;
      A.applyVolumes();
      S.save();
      fx.querySelector('.bt').textContent = 'Efekt Sesi: %' + Math.round(S.settings.sfx * 100);
    };
    fx._act = () => fx._adj(S.settings.sfx >= 1 ? -1 : 1);
    fx.querySelector('.bt').textContent = 'Efekt Sesi: %' + Math.round(S.settings.sfx * 100);
    bb.appendChild(fx);
    bb.appendChild(UI.btn('Oyundan Çık', acts.quit, { cls: 'btn ghost', icon: 'exit' }));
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
    '<div class="set-side panel"><h4>Oyun Kolları</h4><p>Xbox ve PlayStation kolları Chrome ya da Edge\'de kurulum gerektirmeden çalışır. Kol bağlıyken bir tuşa bas, ekranın sağ üstünde bildirim çıkar.</p><h4 style="margin-top:22px">Görüntü</h4><p>Hızlı mod, eski bilgisayarlarda çözünürlüğü düşürüp kare hızını korur.</p></div>' +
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
  set.enter = () => {
    setList.innerHTML = '';
    setList.appendChild(row('music', 'Müzik', () => bars(S.settings.music), (d) => {
      S.settings.music = U.clamp(Math.round((S.settings.music + d * 0.1) * 10) / 10, 0, 1);
      A.vol.music = S.settings.music;
      A.applyVolumes();
      S.save();
    }));
    setList.appendChild(row('volume', 'Efektler', () => bars(S.settings.sfx), (d) => {
      S.settings.sfx = U.clamp(Math.round((S.settings.sfx + d * 0.1) * 10) / 10, 0, 1);
      A.vol.sfx = S.settings.sfx;
      A.applyVolumes();
      S.save();
      A.play('coin');
    }));
    setList.appendChild(row('vibrate', 'Kol Titreşimi', () => tog(S.settings.rumble), () => {
      S.settings.rumble = !S.settings.rumble;
      S.save();
      I.pads().forEach((c) => I.rumble(c.id, 0.6, 200));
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
  ctl.el.innerHTML = UI.head('Kontroller', 'Kontroller', 'Bir klavyede iki ya da üç kişi rahatça oynayabilir. Kollarla karışık da olur.') + '<div class="ctrl-grid"></div>' + UI.hintsHTML([['b', 'Geri']]);
  ctl.enter = () => {
    const gridEl = ctl.el.querySelector('.ctrl-grid');
    const pads = I.pads();
    let html = '<div class="cbox pad"><h4>' + ico('pad') + 'Oyun Kolu</h4>' + PAD_SVG +
      '<div class="cl"><span>Hareket</span><b>Sol çubuk ya da yön tuşları</b></div><div class="cl"><span>Aksiyon</span><span class="btnglyph a">A</span></div><div class="cl"><span>İkinci Tuş</span><span class="btnglyph b">B</span></div><div class="cl"><span>Duraklat</span><b>Menü tuşu</b></div>' +
      '<div class="cl"><span>Bağlı Kollar</span><b>' + (pads.length ? pads.map((c) => esc(c.name) + ' ' + (c.index + 1)).join(', ') : 'Yok. Koldaki bir tuşa bas.') + '</b></div></div>';
    I.KB.forEach((s) => {
      const id = s.id;
      html += '<div class="cbox"><h4>' + ico('keyboard') + esc(s.short) + ' <small>' + esc(s.side) + '</small></h4>' +
        '<div class="cl"><span>Hareket</span><span class="kk">' + I.moveGlyph(id) + '</span></div>' +
        '<div class="cl"><span>Aksiyon (A)</span>' + I.glyph(id, 'a') + '</div><div class="cl"><span>İkinci Tuş (B)</span>' + I.glyph(id, 'b') + '</div>' +
        '<div class="cl"><span>X / Y</span><span class="kk">' + (I.has(id, 'x') ? I.glyph(id, 'x') : '') + (I.has(id, 'y') ? I.glyph(id, 'y') : '') + '</span></div></div>';
    });
    gridEl.innerHTML = html;
  };
  ctl.back = () => UI.show('title');
  ctl.defaultFocus = () => null;
})();
