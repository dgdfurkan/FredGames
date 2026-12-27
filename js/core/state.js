/* Fred Party - oyuncular, takımlar, turnuva puanları, kalıcı ayarlar */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U;
  const LS_KEY = 'fredparty.v2';

  const S = (FG.State = {
    COLORS: [
      { n: 'Domates', c: '#ff5b4a' },
      { n: 'Kobalt', c: '#3d7bff' },
      { n: 'Yeşim', c: '#22b573' },
      { n: 'Ayçiçeği', c: '#ffc12e' },
      { n: 'Orkide', c: '#b45ce0' },
      { n: 'Mandalina', c: '#ff8a2a' },
      { n: 'Gül', c: '#ff6fa8' },
      { n: 'Gökyüzü', c: '#2ec4e6' },
    ],
    DEFAULT_NAMES: ['Oyuncu 1', 'Oyuncu 2', 'Oyuncu 3', 'Oyuncu 4'],
    players: [null, null, null, null],
    profiles: [null, null, null, null],
    // cihaza bağlı profil: telefon, kol ya da klavye yarısı kime aitse onun adı ve karakteri gelir
    devProfiles: {},
    // kayıtlı oyuncular: cihazdan bağımsız, lobide isim satırında sağ-sol ile seçilir
    roster: [],
    mode: 'ffa', // ffa | couples | gender
    pairing: 0,
    standings: [0, 0, 0, 0],
    teamWins: { A: 0, B: 0 },
    history: [],
    settings: { music: 0.6, sfx: 0.85, amb: 0.8, voiceVol: 0.9, rumble: true, shake: true, quality: 'high', len: {}, opt: {}, voice: 'full' },
  });

  S.load = function () {
    try {
      const d = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      if (Array.isArray(d.profiles)) S.profiles = d.profiles.slice(0, 4).concat([null, null, null, null]).slice(0, 4);
      if (d.devProfiles && typeof d.devProfiles === 'object' && !Array.isArray(d.devProfiles)) S.devProfiles = d.devProfiles;
      // eski kayıtlarda liste yoksa cihaz profillerinden kurulur, kimse adını yeniden yazmaz
      const src = Array.isArray(d.roster) ? d.roster : Object.values(S.devProfiles).reverse().concat(S.profiles.filter(Boolean));
      S.roster = [];
      for (const r of src) {
        if (!r || typeof r.name !== 'string') continue;
        const name = r.name.trim().slice(0, 14);
        if (!name || S.isDefaultName(name) || S.roster.some((x) => U.trLower(x.name) === U.trLower(name))) continue;
        S.roster.push({ name, look: r.look && typeof r.look === 'object' ? { sp: r.look.sp, hat: r.look.hat } : null, color: r.color, gender: r.gender });
        if (S.roster.length >= 12) break;
      }
      if (d.settings) Object.assign(S.settings, d.settings);
      if (!S.settings.len || typeof S.settings.len !== 'object') S.settings.len = {};
      if (!S.settings.opt || typeof S.settings.opt !== 'object') S.settings.opt = {};
      if (Array.isArray(d.standings)) S.standings = d.standings.slice(0, 4).map((v) => +v || 0).concat([0, 0, 0, 0]).slice(0, 4);
      if (d.teamWins) S.teamWins = { A: +d.teamWins.A || 0, B: +d.teamWins.B || 0 };
      if (Array.isArray(d.history)) S.history = d.history.slice(-30);
    } catch (e) { /* bozuk kayıt: varsayılanlar kalır */ }
    for (const k of ['music', 'sfx', 'amb', 'voiceVol']) {
      const v = +S.settings[k];
      S.settings[k] = Number.isFinite(v) ? U.clamp(v, 0, 1) : { music: 0.6, sfx: 0.85, amb: 0.8, voiceVol: 0.9 }[k];
    }
    FG.Audio.vol.music = S.settings.music;
    FG.Audio.vol.sfx = S.settings.sfx;
    FG.Audio.vol.amb = S.settings.amb;
    FG.Audio.vol.voice = S.settings.voiceVol;
    FG.Input.loadKeys(S.settings.keys);
  };
  S.saveKeys = function () {
    S.settings.keys = FG.Input.keysData();
    S.save();
  };
  S.save = function () {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        profiles: S.profiles, devProfiles: S.devProfiles, roster: S.roster, settings: S.settings, standings: S.standings, teamWins: S.teamWins, history: S.history.slice(-30),
      }));
    } catch (e) { /* depolama kapalı olabilir */ }
  };

  S.active = () => S.players.filter(Boolean);
  S.count = () => S.active().length;
  S.colorTaken = (c, exceptSlot) => S.players.some((p) => p && p.slot !== exceptSlot && p.color === c);
  S.byDevice = (id) => S.players.find((p) => p && p.device === id) || null;

  function validLook(l, slot) {
    const C = FG.Char;
    const def = C.defaultLook(slot);
    if (!l || typeof l !== 'object') return def;
    return {
      sp: C.SPECIES.some((s) => s.id === l.sp) ? l.sp : def.sp,
      hat: C.HATS.some((s) => s.id === l.hat) ? l.hat : def.hat,
    };
  }

  // Cihazın kalıcı anahtarı: telefonun kendi kimliği, kolun modeli ve sırası, klavyenin yarısı
  S.devKey = function (id) {
    const I = FG.Input;
    const c = I && I.devs ? I.devs.get(id) : null;
    if (!c) return String(id);
    if (c.phone) return c.id;
    if (c.type === 'pad') return 'gp:' + String(c.gpId || '').slice(0, 60) + '#' + (c.index | 0);
    return c.id;
  };
  S.join = function (deviceId, wantSlot) {
    let slot = wantSlot != null && !S.players[wantSlot] ? wantSlot : S.players.findIndex((p) => !p);
    if (slot < 0) return null;
    // önce bu cihazı en son kullanan kişinin profili; yoksa sıranın profili, ama başka bir
    // cihaza aitse değil: yeni bağlanan telefon başkasının adıyla başlamasın
    const key = S.devKey(deviceId);
    const sp = S.profiles[slot];
    const prof = S.devProfiles[key] || (sp && (!sp.dev || sp.dev === key) ? sp : null) || {};
    const p = {
      slot,
      device: deviceId,
      name: prof.name || S.DEFAULT_NAMES[slot],
      look: validLook(prof.look, slot),
      color: S.COLORS.some((c) => c.c === prof.color) ? prof.color : S.COLORS[slot].c,
      gender: prof.gender === 'k' || prof.gender === 'e' ? prof.gender : slot % 2 === 0 ? 'e' : 'k',
      ready: false,
      row: 0,
      osk: null,
      lostT: 0,
    };
    if (S.colorTaken(p.color, slot)) {
      const free = S.COLORS.find((c) => !S.colorTaken(c.c, slot));
      if (free) p.color = free.c;
    }
    S.players[slot] = p;
    S.remember(p);
    return p;
  };
  S.isDefaultName = (n) => /^oyuncu\s*\d$/i.test(String(n || '').trim());
  // Bitmiş bir ismi listeye ekler (en yeni başta, en çok 12 kişi). Yazılırken her harfte çağrılmaz.
  S.rosterAdd = function (p) {
    const name = String(p.name || '').trim();
    if (!name || S.isDefaultName(name)) return;
    const k = U.trLower(name);
    S.roster = S.roster.filter((x) => U.trLower(x.name) !== k);
    S.roster.unshift({ name, look: { sp: p.look.sp, hat: p.look.hat }, color: p.color, gender: p.gender });
    if (S.roster.length > 12) S.roster.length = 12;
    S.save();
  };
  // Bu oyuncunun seçebileceği kayıtlılar: başka bir oyuncunun kullandığı isimler çıkar
  S.rosterFor = function (p) {
    const used = new Set(S.active().filter((q) => q !== p).map((q) => U.trLower(q.name)));
    return S.roster.filter((x) => !used.has(U.trLower(x.name)));
  };
  S.applyProfile = function (p, r) {
    p.name = r.name;
    p.look = validLook(r.look, p.slot);
    if (r.color && S.COLORS.some((c) => c.c === r.color) && !S.colorTaken(r.color, p.slot)) p.color = r.color;
    if (r.gender === 'k' || r.gender === 'e') p.gender = r.gender;
    S.remember(p);
  };
  S.leave = function (slot) {
    S.players[slot] = null;
  };
  S.remember = function (p) {
    const key = S.devKey(p.device);
    const prof = { name: p.name, look: { sp: p.look.sp, hat: p.look.hat }, color: p.color, gender: p.gender };
    S.profiles[p.slot] = Object.assign({ dev: key }, prof);
    // en çok 16 cihaz hatırlanır, en eskisi düşer
    delete S.devProfiles[key];
    S.devProfiles[key] = prof;
    const keys = Object.keys(S.devProfiles);
    for (let i = 0; i < keys.length - 16; i++) delete S.devProfiles[keys[i]];
    S.save();
  };
  // Oyuncuyu bir sonraki/önceki sıraya taşır; doluysa yer değiştirir
  S.moveSlot = function (p, d) {
    const to = (p.slot + d + 4) % 4;
    const other = S.players[to];
    S.players[p.slot] = other || null;
    if (other) {
      other.slot = p.slot;
      S.remember(other);
    }
    p.slot = to;
    S.players[to] = p;
    S.remember(p);
    return to;
  };

  S.isTeamMode = () => S.mode !== 'ffa';

  // Çift eşleşmeleri: aktif oyunculara göre
  S.pairings = function () {
    const a = S.active();
    if (a.length === 4) return [[[a[0], a[1]], [a[2], a[3]]], [[a[0], a[2]], [a[1], a[3]]], [[a[0], a[3]], [a[1], a[2]]]];
    if (a.length === 3) return [[[a[0], a[1]], [a[2]]], [[a[0], a[2]], [a[1]]], [[a[1], a[2]], [a[0]]]];
    if (a.length === 2) return [[[a[0]], [a[1]]]];
    return [];
  };
  S.TEAM_COLORS = { A: '#ff5b4a', B: '#3d7bff' };
  S.teams = function () {
    if (S.mode === 'ffa') return null;
    if (S.mode === 'gender') {
      const k = S.active().filter((p) => p.gender === 'k');
      const e = S.active().filter((p) => p.gender !== 'k');
      return [
        { id: 'A', name: 'Kızlar', color: '#ff6fa8', members: k },
        { id: 'B', name: 'Erkekler', color: '#3d7bff', members: e },
      ];
    }
    const ps = S.pairings();
    const pr = ps[Math.min(S.pairing, ps.length - 1)];
    if (!pr) return null;
    return pr.map((m, i) => ({
      id: i ? 'B' : 'A',
      name: m.map((p) => p.name).join(' & '),
      color: i ? S.TEAM_COLORS.B : S.TEAM_COLORS.A,
      members: m,
    }));
  };
  S.teamModeValid = function (mode) {
    const a = S.active();
    if (a.length < 2) return false;
    if (mode === 'gender') {
      const k = a.filter((p) => p.gender === 'k').length;
      return k > 0 && k < a.length;
    }
    return true;
  };
  S.modeLabel = function () {
    return S.mode === 'ffa' ? 'Herkes Kendine' : S.mode === 'couples' ? 'Çiftler' : 'Kızlar - Erkekler';
  };

  // Oyun süresi tercihi (oyun başına hatırlanır)
  S.lenOf = (def) => {
    const v = S.settings.len[def.id];
    if (def.lengths && Object.prototype.hasOwnProperty.call(def.lengths, v)) return v;
    return def.lenDefault || 'normal';
  };
  S.setLen = (def, v) => {
    S.settings.len[def.id] = v;
    S.save();
  };
  // Oyunun ikinci seçimi (ör. ekran düzeni), oyun başına hatırlanır
  S.optOf = (def) => {
    const o = def.option;
    if (!o) return null;
    const v = S.settings.opt[def.id];
    return Object.prototype.hasOwnProperty.call(o.values, v) ? v : o.def;
  };
  S.setOpt = (def, v) => {
    S.settings.opt[def.id] = v;
    S.save();
  };

  // Oyun sonucu → turnuva puanları
  S.award = function (res, players, def) {
    const out = { rows: [], teamRows: null, headline: '', winnerColor: '#ffc83d', draw: false, winners: [] };
    const scores = res.scores || {};
    const sorted = players.slice().sort((a, b) => (scores[b.slot] || 0) - (scores[a.slot] || 0));
    let place = 0;
    sorted.forEach((p, i) => {
      if (i > 0 && (scores[p.slot] || 0) < (scores[sorted[i - 1].slot] || 0)) place = i;
      out.rows.push({ p, place, score: scores[p.slot] || 0, text: (res.display && res.display[p.slot]) || '', pts: 0 });
    });
    const teams = S.teams();
    if (res.coop) {
      // birlikte oynanan yarışma: kaybeden yok, puanları oyun kendisi verir
      out.draw = true;
      out.headline = res.coop.headline;
      out.winnerColor = res.coop.color || out.winnerColor;
      out.winners = res.coop.winners || [];
      out.rows.forEach((r) => (r.pts = (res.coop.pts && res.coop.pts[r.p.slot]) || 0));
    } else if (teams && S.mode !== 'ffa') {
      const ts = {};
      teams.forEach((t) => {
        ts[t.id] = res.teamScores && res.teamScores[t.id] != null
          ? res.teamScores[t.id]
          : t.members.reduce((s, p) => s + (scores[p.slot] || 0), 0);
      });
      const tSorted = teams.slice().sort((a, b) => ts[b.id] - ts[a.id]);
      const draw = tSorted.length > 1 && ts[tSorted[0].id] === ts[tSorted[1].id];
      out.teamRows = tSorted.map((t, i) => ({ t, score: ts[t.id], text: (res.teamDisplay && res.teamDisplay[t.id]) || String(ts[t.id]), place: draw ? 0 : i }));
      if (draw) {
        out.headline = 'Berabere';
        out.draw = true;
        out.rows.forEach((r) => (r.pts = 1));
      } else {
        const w = tSorted[0];
        out.headline = w.name + ' Kazandı';
        out.winnerColor = w.color;
        out.winners = w.members.map((m) => m.slot);
        S.teamWins[w.id] = (S.teamWins[w.id] || 0) + 1;
        out.rows.forEach((r) => (r.pts = w.members.some((m) => m.slot === r.p.slot) ? 2 : 0));
      }
    } else {
      const n = players.length;
      out.rows.forEach((r) => (r.pts = n > 1 ? n - 1 - r.place : 0));
      const top = out.rows.filter((r) => r.place === 0);
      out.winners = top.map((r) => r.p.slot);
      if (n === 1) out.headline = 'Skorun: ' + (out.rows[0].text || out.rows[0].score);
      else if (top.length > 1) {
        const nm = top.map((r) => r.p.name);
        out.headline = nm.slice(0, -1).join(', ') + ' ve ' + nm[nm.length - 1] + ' Berabere';
        out.draw = true;
      } else {
        out.headline = top[0].p.name + ' Kazandı';
        out.winnerColor = top[0].p.color;
      }
    }
    if (res.headline) out.sub = res.headline;
    out.rows.forEach((r) => (S.standings[r.p.slot] = (S.standings[r.p.slot] || 0) + r.pts));
    S.history.push({ game: def.name, id: def.id, mode: S.mode, headline: out.headline, t: Date.now() });
    S.save();
    return out;
  };
  S.resetTournament = function () {
    S.standings = [0, 0, 0, 0];
    S.teamWins = { A: 0, B: 0 };
    S.history = [];
    S.save();
  };
})();
