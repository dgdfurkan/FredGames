/* Fred Party - telefonu kol olarak kullanma (oyun tarafı).
   Telefon pad.html sayfasını açar, oda koduyla bu oyuna WebRTC ile bağlanır.
   Her telefon Input'ta bir 'pad' cihazı olur; oyunlar onu kol gibi görür. */
(function () {
  'use strict';
  const FG = window.FG, I = FG.Input, S = FG.State, N = window.FGNet;
  const PUBLIC_PAD = 'https://dgdfurkan.github.io/FredGames/pad.html';
  const MAX_PEERS = 8;
  const STALE_MS = 4000; // bu kadar süre paket gelmezse telefon kopmuş sayılır

  const P = (FG.Phone = { on: false, code: '', state: 'off', brokers: 0, peers: new Map(), since: 0, supported: !!(N && window.RTCPeerConnection && window.WebSocket && window.crypto) });

  function newCode() {
    const a = new Uint8Array(6);
    crypto.getRandomValues(a);
    let s = '';
    for (let i = 0; i < 6; i++) s += N.CODE_ABC[a[i] % N.CODE_ABC.length];
    return s;
  }
  const codeOk = (c) => typeof c === 'string' && /^[A-Z0-9]{6}$/.test(c);
  P.prettyCode = () => (P.code ? P.code.slice(0, 3) + ' ' + P.code.slice(3) : '');

  // Telefonun açacağı adres: oyun internetten açıldıysa aynı yer, bilgisayardan açıldıysa yayındaki sayfa
  P.padBase = () => {
    const l = location;
    const local = l.protocol === 'file:' || /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|0\.0\.0\.0)$/.test(l.hostname) || /\.localhost$/.test(l.hostname);
    if (!local && (l.protocol === 'https:' || l.protocol === 'http:')) {
      const u = new URL('pad.html', l.href);
      u.hash = '';
      u.search = '';
      return u.href;
    }
    return PUBLIC_PAD;
  };
  P.url = () => P.padBase() + '#' + P.code;
  P.shortUrl = () => P.padBase().replace(/^https?:\/\//, '').replace(/\.html$/, '');

  P.start = () => {
    if (P.on) return true;
    if (!P.supported) {
      P.state = 'unsupported';
      return false;
    }
    P.on = true;
    if (!S.settings.phones) {
      S.settings.phones = true;
      S.save();
    }
    if (!codeOk(S.settings.phoneCode)) {
      S.settings.phoneCode = newCode();
      S.save();
    }
    P.code = S.settings.phoneCode;
    connect();
    clearInterval(P.timer);
    P.timer = setInterval(tick, 250);
    return true;
  };
  P.stop = () => {
    if (!P.on) return;
    P.on = false;
    S.settings.phones = false;
    S.save();
    clearInterval(P.timer);
    for (const pe of P.peers.values()) pe.close();
    P.peers.clear();
    if (P.sig) P.sig.close();
    P.sig = null;
    P.state = 'off';
    P.brokers = 0;
    // bağlı telefonlar kopar
    for (const c of I.devs.values()) if (c.phone && c.connected) I.phoneOnline(c, false);
  };
  // Yeni kod: eski koddaki telefonlar bağlı kalır ama yeni telefonlar yeni kodu kullanır
  P.renew = () => {
    S.settings.phoneCode = newCode();
    S.save();
    if (!P.on) return;
    if (P.sig) P.sig.close();
    P.code = S.settings.phoneCode;
    connect();
  };
  function connect() {
    P.state = 'connecting';
    P.brokers = 0;
    P.since = performance.now();
    let woke = false;
    const sig = new N.Signal(onSig, (n) => {
      if (P.sig !== sig) return;
      P.brokers = n;
      P.state = n ? 'ready' : 'connecting';
      // oyun yeniden açıldıysa, daha önce bağlanan telefonlara haber ver: beklemeden yeniden bağlansınlar
      if (n && !woke) {
        woke = true;
        const pids = Array.isArray(S.settings.phonePids) ? S.settings.phonePids : [];
        pids.forEach((pid) => {
          if (/^[a-z0-9]{4,12}$/.test(pid) && !P.peers.has(pid)) sig.send(N.topic(P.code, 'p/' + pid), { t: 'wake' });
        });
      }
    });
    P.sig = sig;
    sig.listen(N.topic(P.code, 'h'));
  }
  // Uzun süre hiçbir sunucuya ulaşılamadıysa internet yok sayılır
  P.status = () => {
    if (!P.supported) return 'unsupported';
    if (!P.on) return 'off';
    if (P.brokers > 0) return 'ready';
    return performance.now() - P.since > 10000 ? 'offline' : 'connecting';
  };
  P.list = () => [...P.peers.values()].filter((pe) => pe.dev.connected).sort((a, b) => a.dev.index - b.dev.index);

  function onSig(m) {
    if (!m || typeof m.from !== 'string' || !/^[a-z0-9]{4,12}$/.test(m.from)) return;
    if (m.t === 'offer') {
      if (m.v !== N.VERSION) {
        P.sig.send(N.topic(P.code, 'p/' + m.from), { t: 'err', sid: m.sid, why: 'ver' });
        return;
      }
      if (!m.sdp || m.sdp.type !== 'offer' || typeof m.sdp.sdp !== 'string') return;
      const old = P.peers.get(m.from);
      if (old && old.sid === m.sid) return; // aynı teklif ikinci kez geldi
      if (!old && P.peers.size >= MAX_PEERS) {
        P.sig.send(N.topic(P.code, 'p/' + m.from), { t: 'err', sid: m.sid, why: 'full' });
        return;
      }
      if (old) old.close();
      const pe = new Peer(m.from, m.sid);
      P.peers.set(m.from, pe);
      pe.accept(m.sdp).catch((e) => {
        console.warn('telefon teklifi kabul edilemedi', e);
        pe.close();
      });
    } else if (m.t === 'ice') {
      const pe = P.peers.get(m.from);
      if (pe && pe.sid === m.sid) pe.addIce(m.c);
    } else if (m.t === 'bye') {
      const pe = P.peers.get(m.from);
      if (pe && pe.sid === m.sid) pe.close();
    }
  }

  class Peer {
    constructor(pid, sid) {
      this.pid = pid;
      this.sid = sid;
      this.dev = I.phone(pid);
      this.dev.pid = pid;
      // yeni bağlantıda paket sırası ve sayaçlar baştan başlar
      this.dev.net.seq = -1;
      this.dev.net.cnt = null;
      this.dev.net.hits = 0;
      this.dev.net.mask = 0;
      this.born = performance.now();
      this.last = 0;
      this.q = [];
      this.remote = false;
      this.answered = false;
      this.open = false;
      this.hello = false;
      this.closed = false;
      this.rtt = 0;
      this.youKey = '';
      this.lookKey = '';
      this.ctxKey = '';
      this.pingAt = 0;
      this.info = { ua: '', name: '' };
      const pc = (this.pc = new RTCPeerConnection({ iceServers: N.ICE }));
      this.ctl = pc.createDataChannel('c', { negotiated: true, id: 0, ordered: true });
      this.inp = pc.createDataChannel('i', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
      this.inp.binaryType = 'arraybuffer';
      pc.onicecandidate = (e) => {
        if (this.answered && e.candidate) this.sig({ t: 'ice', c: e.candidate.toJSON() });
      };
      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        if (st === 'failed' || st === 'closed') this.close();
      };
      this.ctl.onopen = () => {
        this.open = true;
        this.last = performance.now();
      };
      this.ctl.onclose = () => this.close();
      this.ctl.onmessage = (e) => this.onCtl(e.data);
      this.inp.onmessage = (e) => {
        if (this.closed || !(e.data instanceof ArrayBuffer)) return;
        this.last = performance.now();
        I.phoneInput(this.dev, new Uint8Array(e.data));
      };
    }
    sig(o) {
      o.sid = this.sid;
      if (P.sig && !this.closed) P.sig.send(N.topic(P.code, 'p/' + this.pid), o);
    }
    async accept(sdp) {
      await this.pc.setRemoteDescription(sdp);
      this.remote = true;
      const q = this.q;
      this.q = [];
      for (const c of q) await this.pc.addIceCandidate(c).catch(() => {});
      await this.pc.setLocalDescription(await this.pc.createAnswer());
      await N.gathered(this.pc, 1200);
      if (this.closed) return;
      this.answered = true;
      const d = this.pc.localDescription;
      this.sig({ t: 'answer', sdp: { type: d.type, sdp: d.sdp } });
    }
    addIce(c) {
      if (!c || typeof c.candidate !== 'string' || this.closed) return;
      if (!this.remote) this.q.push(c);
      else this.pc.addIceCandidate(c).catch(() => {});
    }
    send(o) {
      if (!this.open || this.ctl.readyState !== 'open') return;
      try { this.ctl.send(JSON.stringify(o)); } catch (e) { /* kanal kapanıyor */ }
    }
    onCtl(data) {
      if (typeof data !== 'string' || data.length > 4000) return;
      let m;
      try { m = JSON.parse(data); } catch (e) { return; }
      if (!m) return;
      // canlılık yalnızca tuş paketleriyle ölçülür: arka plana geçen telefon paket göndermez
      if (m.t === 'hi') {
        this.hello = true;
        const pids = (Array.isArray(S.settings.phonePids) ? S.settings.phonePids : []).filter((x) => x !== this.pid);
        pids.unshift(this.pid);
        S.settings.phonePids = pids.slice(0, 8);
        S.save();
        this.info.ua = String(m.ua || '').slice(0, 12);
        this.bind();
        this.youKey = this.lookKey = this.ctxKey = '';
      } else if (m.t === 'pong' && typeof m.ts === 'number') {
        const r = performance.now() - m.ts;
        if (r >= 0 && r < 5000) this.rtt = this.rtt ? this.rtt * 0.7 + r * 0.3 : r;
      } else if (m.t === 'pick' && typeof m.id === 'string' && /^[a-z0-9]{1,8}$/.test(m.id)) {
        // telefondaki soru kartından dokunuş: oyun bir sonraki karede okur
        const k = this.dev.picks || (this.dev.picks = []);
        if (k.length < 8) k.push(m.id);
      }
    }
    // Telefona oyuncu bilgisi ve ekran durumu
    sync(now) {
      const p = S.byDevice(this.dev.id);
      const look = p ? FG.Char.lookOf(p) : null;
      const you = p ? { slot: p.slot, name: p.name, color: p.color } : { slot: -1 };
      const yk = JSON.stringify(you);
      const lk = look ? look.sp + '|' + look.hat + '|' + look.color : '';
      if (yk !== this.youKey || lk !== this.lookKey) {
        if (look && lk !== this.lookKey) you.img = FG.Char.dataURL(look, 200, 236, { expr: 'happy' });
        this.youKey = yk;
        this.lookKey = lk;
        this.send(Object.assign({ t: 'you' }, you));
      }
      const R = FG.Runner;
      const ctx = { s: R.active ? (R.paused ? 'pause' : R.state === 'howto' ? 'howto' : 'game') : FG.UI.curName || '', g: R.active && R.def ? R.def.name : '' };
      const ck = ctx.s + '|' + ctx.g;
      if (ck !== this.ctxKey) {
        this.ctxKey = ck;
        this.send(Object.assign({ t: 'ctx' }, ctx));
      }
      if (now - this.pingAt > 2000) {
        this.pingAt = now;
        this.send({ t: 'ping', ts: now, rtt: Math.round(this.rtt) });
      }
    }
    bind() {
      this.dev.send = (o) => this.send(o);
      this.dev.sendOwner = this;
    }
    close() {
      if (this.closed) return;
      this.closed = true;
      this.open = false;
      try { this.pc.close(); } catch (e) { /* zaten kapalı */ }
      if (P.peers.get(this.pid) === this) P.peers.delete(this.pid);
      if (this.dev.sendOwner === this) {
        this.dev.send = null;
        this.dev.sendOwner = null;
      }
    }
  }

  function tick() {
    const now = performance.now();
    for (const pe of [...P.peers.values()]) {
      if (!pe.open && now - pe.born > 25000) pe.close();
      else if (pe.open && pe.hello) {
        const live = now - pe.last < STALE_MS;
        if (live && !pe.dev.connected) {
          pe.bind();
          I.phoneOnline(pe.dev, true);
        }
        if (pe.dev.connected) pe.sync(now);
      }
    }
    // paketi kesilen ya da bağlantısı kapanan telefon kopmuş sayılır
    for (const c of I.devs.values()) {
      if (!c.phone || !c.connected) continue;
      const pe = P.peers.get(c.pid);
      if (!pe || pe.closed || !pe.open || now - pe.last > STALE_MS) I.phoneOnline(c, false);
    }
  }

  // Önceki oturumda telefonlar açıksa, oyun açılınca kendiliğinden hazır olur
  P.boot = () => {
    if (S.settings.phones && P.supported) setTimeout(() => P.start(), 1200);
  };
})();
