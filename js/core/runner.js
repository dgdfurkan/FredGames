/* Fred Party - oyun kaydı ve oyun yürütücü (nasıl oynanır, geri sayım, duraklatma, sonuç) */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, FX = FG.FX, A = FG.Audio, I = FG.Input, S = FG.State;

  FG.Games = {
    list: [],
    add(def) { this.list.push(def); },
    get(id) { return this.list.find((d) => d.id === id); },
  };

  // Oyun içi oyuncu: cihaz kimliği lobi kaydından canlı okunur, kol yeniden bağlanınca kendiliğinden düzelir
  function makeGamePlayer(p, teams) {
    const team = teams ? teams.find((t) => t.members.some((m) => m.slot === p.slot)) : null;
    const src = p;
    const look = { sp: p.look.sp, hat: p.look.hat, color: p.color };
    return {
      slot: p.slot, name: p.name, color: p.color, gender: p.gender,
      look, avatar: look,
      get device() { return src.device; },
      team: team ? team.id : null,
      teamColor: team ? team.color : null,
      teamName: team ? team.name : null,
      get in() { return I.get(src.device); },
    };
  }

  const R = (FG.Runner = { active: false, game: null, def: null, state: 'none', paused: false, ready: {}, t: 0 });

  R.start = function (def, skipHowto) {
    R.cleanup();
    FX.clear();
    const teams = S.teams();
    const players = S.active().map((p) => makeGamePlayer(p, teams));
    R.def = def;
    R.ctx = {
      def, players, teams, W: FG.W, H: FG.H,
      mode: S.mode === 'ffa' ? 'ffa' : 'team',
      len: def.lengths ? S.lenOf(def) : 'normal',
      opt: S.optOf(def),
      end: (res) => R.finish(res),
    };
    try {
      R.game = def.create(R.ctx);
    } catch (e) {
      console.error(e); FG.lastError = e;
      FG.UI.toast('Oyun başlatılamadı: ' + e.message, 'err');
      R.active = false;
      FG.UI.show('games');
      return;
    }
    R.active = true;
    R.paused = false;
    R.result = null;
    R.t = 0;
    FG.UI.hideScreens();
    if (def.music === 'none') A.Music.stop(0.6);
    else A.Music.play(def.music || 'upbeat');
    if (skipHowto) R.beginCountdown();
    else {
      R.state = 'howto';
      R.ready = {};
      R.howRow = 0;
      FG.UI.openHowto(def, players, () => R.beginCountdown());
    }
  };

  // Süre değişince oyunu aynı oyuncularla yeniden kur (yalnızca tanıtım ekranında)
  R.recreate = function () {
    if (!R.active || R.state !== 'howto') return;
    if (R.game && R.game.destroy) {
      try { R.game.destroy(); } catch (e) { console.warn(e); }
    }
    FX.clear();
    R.ctx.len = S.lenOf(R.def);
    R.ctx.opt = S.optOf(R.def);
    try {
      R.game = R.def.create(R.ctx);
    } catch (e) {
      console.error(e); FG.lastError = e;
    }
    R.ready = {};
    FG.UI.howtoReady(R.ready);
  };

  R.beginCountdown = function () {
    FG.UI.closeOverlay();
    // kendi açılış ekranı olan oyunlar (isim girme, tur) geri sayımı atlar
    if (R.game && R.game.noCount) { R.state = 'play'; R.goT = 0; return; }
    R.state = 'count';
    R.cd = 3;
    R.lastN = 4;
  };

  R.cleanup = function () {
    A.stopAmbient();
    A.setMuffle(0);
    A.setReverb(0);
    if (R.game && R.game.destroy) {
      try { R.game.destroy(); } catch (e) { console.warn(e); }
    }
    R.game = null;
    const gl = document.getElementById('gl');
    if (gl) gl.style.display = 'none';
  };

  R.frame = function (dt) {
    const g = FG.g;
    if (!R.game) return;
    let justPaused = false;
    if (!R.paused && (R.state === 'play' || R.state === 'count') && I.pausePressed()) {
      R.pause();
      justPaused = true;
    }
    if (R.paused) {
      if (!justPaused) FG.UI.update(dt);
    } else if (R.state === 'howto') {
      const ov = FG.UI.overlay;
      if (ov && ov._tick) ov._tick(dt);
      R.howtoInput();
      if (R.game.idle) R.game.idle(dt);
      FX.update(dt);
    } else if (R.state === 'count') {
      R.cd -= dt;
      const n = Math.ceil(R.cd);
      if (n < R.lastN && n > 0) {
        R.lastN = n;
        A.play('count');
      }
      if (R.cd <= 0) {
        R.state = 'play';
        R.goT = 0.9;
        A.play('go');
      }
      if (R.game.idle) R.game.idle(dt);
      FX.update(dt);
    } else if (R.state === 'play') {
      R.t += dt;
      try {
        R.game.update(dt);
      } catch (e) {
        console.error(e); FG.lastError = e;
      }
      FX.update(dt);
      if (R.goT > 0) R.goT -= dt;
    } else if (R.state === 'ending') {
      R.endT -= dt;
      try { R.game.update(dt * 0.35); } catch (e) { console.error(e); FG.lastError = e; }
      FX.update(dt * 0.35);
      if (R.endT <= 0) R.showResults();
    }
    if (!R.game) return;
    // çizim
    FG.beginDraw(R.game.transparent);
    g.save();
    if (FX.shakeMag) g.translate(FX.sx, FX.sy);
    try { R.game.draw(g); } catch (e) { console.error(e); FG.lastError = e; }
    g.restore();
    if (R.state === 'count') R.drawCount(g);
    else if (R.state === 'play' && R.goT > 0) R.drawGo(g);
    else if (R.state === 'ending') R.drawEnding(g);
    FG.endDraw();
  };

  R.drawCount = function (g) {
    const n = Math.max(1, Math.ceil(R.cd));
    const f = 1 - (R.cd - Math.floor(R.cd));
    FX.countBadge(g, n, f, R.def.name);
  };
  R.drawGo = function (g) {
    const t = 1 - R.goT / 0.9;
    g.save();
    g.globalAlpha = t > 0.6 ? (1 - t) / 0.4 : 1;
    g.translate(FG.W / 2, FG.H / 2);
    const sc = 0.7 + U.ease.outBack(Math.min(1, t * 3.5)) * 0.4 + t * 0.15;
    g.scale(sc, sc);
    g.rotate(-0.04);
    FX.rr(g, -330, -110 + 14, 660, 220, 40);
    g.fillStyle = FX.INK;
    g.fill();
    FX.rr(g, -330, -110, 660, 220, 40);
    g.fillStyle = '#2fbf71';
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = FX.INK;
    g.stroke();
    FX.text(g, 'Başla', 0, 8, 150, '#ffffff', { shadowColor: FX.INK, shadowA: 1 });
    g.restore();
  };
  R.drawEnding = function (g) {
    const t = 1 - R.endT / 1.9;
    g.save();
    g.fillStyle = 'rgba(12,14,26,' + Math.min(0.5, t * 0.7) + ')';
    g.fillRect(0, 0, FG.W, FG.H);
    g.translate(FG.W / 2, FG.H / 2);
    const sc = U.ease.outBack(Math.min(1, t * 3));
    g.scale(sc, sc);
    g.rotate(0.03);
    FX.rr(g, -320, -100 + 14, 640, 200, 40);
    g.fillStyle = FX.INK;
    g.fill();
    FX.rr(g, -320, -100, 640, 200, 40);
    g.fillStyle = '#ffc83d';
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = FX.INK;
    g.stroke();
    const word = (R.game && R.game.endText) || 'Süre Doldu';
    FX.text(g, word, 0, 6, Math.min(110, (110 * 580) / FX.textWidth(g, word, 110)), FX.INK, { shadow: false });
    g.restore();
  };

  // Tanıtım ekranındaki seçim satırları: süre ve varsa oyunun ikinci seçimi
  R.howRows = function () {
    const rows = [];
    if (R.def.lengths) rows.push('len');
    const o = R.def.option;
    if (o && R.ctx.players.length >= (o.minPlayers || 1)) rows.push('opt');
    return rows;
  };

  R.howtoInput = function () {
    const rows = R.howRows();
    if (rows.length) {
      R.howRow = U.clamp(R.howRow || 0, 0, rows.length - 1);
      for (const p of R.ctx.players) {
        const nv = p.in.nav;
        if ((nv === 'up' || nv === 'down') && rows.length > 1) {
          const j = U.clamp(R.howRow + (nv === 'up' ? -1 : 1), 0, rows.length - 1);
          if (j !== R.howRow) { R.howRow = j; A.play('tap'); FG.UI.howtoRenderLen(); }
          return;
        }
        if (nv === 'left' || nv === 'right') {
          const opt = rows[R.howRow] === 'opt';
          const L = Object.keys(opt ? R.def.option.values : R.def.lengths);
          const i = L.indexOf(opt ? S.optOf(R.def) : S.lenOf(R.def));
          const j = U.clamp(i + (nv === 'left' ? -1 : 1), 0, L.length - 1);
          if (j === i) A.play('error');
          else if (opt) FG.UI.howtoSetOpt(R.def, L[j]);
          else FG.UI.howtoSetLen(R.def, L[j]);
          return;
        }
      }
    }
    for (const p of R.ctx.players) {
      const c = p.in;
      if (c.type === 'pad' && c.pressed('back')) {
        A.play('back');
        R.quit();
        return;
      }
      if (c.pressed('a') || (c.type === 'pad' && c.pressed('start'))) {
        if (!R.ready[p.slot]) {
          R.ready[p.slot] = true;
          A.play('ready', { p: 1 + p.slot * 0.08 });
          I.rumble(p.device, 0.3, 80);
          FG.UI.howtoReady(R.ready);
        }
      } else if (c.pressed('b') && R.ready[p.slot]) {
        R.ready[p.slot] = false;
        A.play('back');
        FG.UI.howtoReady(R.ready);
      }
    }
    if (I.esc) {
      A.play('back');
      R.quit();
      return;
    }
    if (R.ctx.players.length && R.ctx.players.every((p) => R.ready[p.slot])) R.beginCountdown();
  };

  R.finish = function (res) {
    if (R.state !== 'play' && R.state !== 'count') return;
    R.result = res || { scores: {} };
    R.state = 'ending';
    R.endT = 1.9;
    A.play('whistle');
    A.stopAmbient();
    A.setMuffle(0);
  };

  R.showResults = function () {
    const def = R.def, players = R.ctx.players;
    const out = S.award(R.result, players, def);
    // sonuç ele de gelsin: kaybedenlerin kolu ya da telefonu güçlü, kazananınki hafif titrer
    if (players.length > 1 && !out.draw) {
      for (const p of players) {
        const won = out.winners.includes(p.slot);
        I.feel(p.device, won ? 'win' : 'lose', won ? 'Kazandın' : 'Kaybettin');
      }
    }
    R.cleanup();
    R.active = false;
    R.state = 'none';
    FX.clear();
    A.Music.play('menu');
    FG.UI.show('results', { def, out, raw: R.result });
  };

  R.pause = function () {
    if (R.paused) return;
    R.paused = true;
    A.Music.duck(true);
    A.play('select');
    FG.UI.openPause({
      resume: () => R.resume(),
      restart: () => { FG.UI.closeOverlay(); R.start(R.def, true); },
      quit: () => R.quit(),
    });
  };
  R.resume = function () {
    const lost = R.ctx && R.ctx.players.find((p) => !p.in.connected);
    if (lost) {
      A.play('error');
      FG.UI.toast(lost.name + ' için ' + (lost.in.phone ? 'telefon' : 'kol') + ' bağlantısı bekleniyor', 'err', lost.in.phone ? 'phone' : 'pad');
      return;
    }
    R.paused = false;
    FG.UI.closeOverlay();
    A.Music.duck(false);
  };
  R.quit = function () {
    R.paused = false;
    FG.UI.closeOverlay();
    A.Music.duck(false);
    R.cleanup();
    R.active = false;
    R.state = 'none';
    FX.clear();
    A.Music.play('menu');
    FG.UI.show('games');
  };

  // Oyun sırasında kol koparsa duraklat
  I.on((type, c) => {
    if (type === 'disconnect' && R.active && R.ctx && R.ctx.players.some((p) => p.device === c.id)) {
      const p = R.ctx.players.find((x) => x.device === c.id);
      FG.UI.toast((p ? p.name + ': ' : '') + (c.phone ? 'telefon' : 'kol') + ' bağlantısı koptu, oyun duraklatıldı', 'err', c.phone ? 'phone' : 'pad');
      if (R.state === 'play' || R.state === 'count') R.pause();
    }
  });
})();
