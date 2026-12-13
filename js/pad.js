/* Fred Party - telefon kolu: dokunmatik çubuk ve düğmeler, WebRTC ile oyuna bağlanır. */
(function () {
  'use strict';
  const N = window.FGNet;
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } },
  };
  const now = () => performance.now();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const UA = navigator.userAgent;
  const PLATFORM = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /Android/i.test(UA) ? 'android' : 'other';

  if (!N || !window.RTCPeerConnection || !window.WebSocket) {
    $('jtext').textContent = 'Bu tarayıcı desteklenmiyor';
    $('jstat').classList.add('err');
    $('jsub').textContent = 'Telefonda Safari ya da Chrome ile aç.';
    $('cform').classList.add('hidden');
    return;
  }

  let pid = store.get('fgpad.id');
  if (!pid || !/^[a-z0-9]{10}$/.test(pid)) {
    pid = N.rid(10);
    store.set('fgpad.id', pid);
  }

  function parseCode(s) {
    if (!s) return '';
    const c = String(s).replace(/^#/, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length !== 6) return '';
    for (const ch of c) if (N.CODE_ABC.indexOf(ch) < 0) return '';
    return c;
  }
  const pretty = (c) => (c ? c.slice(0, 3) + ' ' + c.slice(3) : '');

  // =========================================================
  // BAĞLANTI
  // =========================================================
  let code = parseCode(location.hash) || parseCode(store.get('fgpad.code'));
  let sig = null, pc = null, ctl = null, inp = null, sid = '';
  let phase = 'idle'; // idle | wait | offer | answer | open | stopped
  let tries = 0, noReach = 0, retryT = 0, timeoutT = 0, everOpen = false, sigSince = 0;

  const hostTopic = () => N.topic(code, 'h');

  function setStatus(text, sub, err, idle) {
    $('jtext').textContent = text;
    $('jsub').textContent = sub || '';
    $('jstat').classList.toggle('err', !!err);
    $('jstat').querySelector('.spin').style.display = idle ? 'none' : '';
  }

  function begin(c) {
    code = c;
    store.set('fgpad.code', c);
    if (location.hash.replace('#', '') !== c) history.replaceState(null, '', '#' + c);
    $('code').value = pretty(c);
    $('cerr').textContent = '';
    tries = 0;
    noReach = 0;
    stopPeer();
    if (sig) sig.close();
    sigSince = now();
    phase = 'wait';
    setStatus('Sunucuya bağlanıyor', 'Kod ' + pretty(c));
    sig = new N.Signal(onSig, (n) => {
      if (n > 0 && phase === 'wait') attempt();
      else if (n === 0 && phase === 'wait' && !everOpen) setStatus('Sunucuya bağlanıyor', 'Kod ' + pretty(code));
    });
    sig.listen(N.topic(c, 'p/' + pid));
  }

  function stopPeer() {
    clearTimeout(timeoutT);
    clearTimeout(retryT);
    if (pc) {
      const old = pc;
      pc = null;
      try { old.close(); } catch (e) { /* zaten kapalı */ }
    }
    ctl = inp = null;
  }

  async function attempt() {
    if (!sig || phase === 'stopped') return;
    if (!sig.ready) {
      phase = 'wait';
      return;
    }
    // oyun cevap verdi ama doğrudan bağlantı kurulamadı: cihazlar farklı ağlarda
    if (phase === 'answer') noReach++;
    stopPeer();
    tries++;
    sid = N.rid(8);
    phase = 'offer';
    if (noReach > 0 && !everOpen) setStatus('Bilgisayara ulaşılamıyor', 'Telefon ile bilgisayar aynı Wi-Fi ağında olmalı. Yeniden deneniyor.', true);
    else if (!everOpen) setStatus(tries > 2 ? 'Oyun aranıyor' : 'Oyuna bağlanıyor', tries > 2 ? 'Oyunda telefon kodu açık olmalı. Kod: ' + pretty(code) : 'Kod ' + pretty(code));
    const my = (pc = new RTCPeerConnection({ iceServers: N.ICE }));
    const mySid = sid;
    let offered = false;
    const q = [];
    my._q = q;
    const c = (ctl = my.createDataChannel('c', { negotiated: true, id: 0, ordered: true }));
    const d = (inp = my.createDataChannel('i', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }));
    d.binaryType = 'arraybuffer';
    my.onicecandidate = (e) => {
      if (my === pc && offered && e.candidate) sig.send(hostTopic(), { t: 'ice', from: pid, sid: mySid, c: e.candidate.toJSON() });
    };
    my.onconnectionstatechange = () => {
      if (my !== pc) return;
      const s = my.connectionState;
      if (s === 'failed' || s === 'closed') dropped();
    };
    c.onopen = () => {
      if (my !== pc) return;
      phase = 'open';
      everOpen = true;
      tries = 0;
      noReach = 0;
      clearTimeout(timeoutT);
      try { c.send(JSON.stringify({ t: 'hi', v: N.VERSION, ua: PLATFORM })); } catch (e) { /* kanal kapanıyor */ }
      showPad();
      $('lost').classList.add('hidden');
      push(true);
      wake();
    };
    c.onclose = () => { if (my === pc) dropped(); };
    c.onmessage = (e) => { if (my === pc) onCtl(e.data); };
    try {
      await my.setLocalDescription(await my.createOffer());
      await N.gathered(my, 1200);
    } catch (e) {
      if (my === pc) retry(2000);
      return;
    }
    if (my !== pc) return;
    offered = true;
    sig.send(hostTopic(), { t: 'offer', from: pid, sid: mySid, sdp: { type: 'offer', sdp: my.localDescription.sdp } });
    timeoutT = setTimeout(() => {
      if (my === pc && phase !== 'open') retry(0);
    }, tries <= 3 ? 4500 : 8000);
  }

  function retry(ms) {
    clearTimeout(retryT);
    stopPeer();
    if (phase === 'stopped') return;
    phase = 'wait';
    retryT = setTimeout(() => {
      if (document.visibilityState === 'visible') attempt();
    }, ms);
  }

  function dropped() {
    if (phase === 'stopped') return;
    release(true);
    if (everOpen && $('lost').classList.contains('hidden')) {
      $('lost').classList.remove('hidden');
      vibe([40, 60, 40]);
    }
    retry(700);
  }

  async function onSig(m) {
    if (m && m.t === 'wake') {
      // oyun yeniden açıldı: bekleme süresini atla
      if (phase !== 'open' && phase !== 'stopped' && phase !== 'answer') {
        clearTimeout(retryT);
        attempt();
      }
      return;
    }
    if (!m || m.sid !== sid || !pc) return;
    const my = pc;
    if (m.t === 'answer' && m.sdp && m.sdp.type === 'answer' && phase === 'offer') {
      phase = 'answer';
      if (!everOpen) setStatus('Bağlantı kuruluyor', 'Kod ' + pretty(code));
      try {
        await my.setRemoteDescription(m.sdp);
        const q = my._q.splice(0);
        for (const c of q) await my.addIceCandidate(c).catch(() => {});
      } catch (e) {
        if (my === pc) retry(1500);
      }
    } else if (m.t === 'ice' && m.c && typeof m.c.candidate === 'string') {
      if (my.remoteDescription) my.addIceCandidate(m.c).catch(() => {});
      else my._q.push(m.c);
    } else if (m.t === 'err') {
      if (m.why === 'ver') {
        phase = 'stopped';
        stopPeer();
        showJoin();
        setStatus('Sayfayı yenile', 'Oyun daha yeni bir sürümde. Bu sayfayı yenileyip tekrar dene.', true);
      } else if (m.why === 'full') {
        stopPeer();
        phase = 'wait';
        if (!everOpen) setStatus('Oyunda yer yok', 'Aynı anda en çok 8 telefon bağlanabilir. Biraz sonra tekrar denenecek.', true);
        retry(6000);
      }
    }
  }

  // Oyundan gelen mesajlar
  let you = { slot: -1 }, ctx = { s: '', g: '' }, lastRtt = 0;
  function onCtl(data) {
    if (typeof data !== 'string') return;
    let m;
    try { m = JSON.parse(data); } catch (e) { return; }
    if (!m) return;
    if (m.t === 'ping') {
      send({ t: 'pong', ts: m.ts });
      if (typeof m.rtt === 'number') {
        lastRtt = m.rtt;
        const net = $('net');
        $('rtt').textContent = m.rtt > 0 ? m.rtt + ' ms' : '';
        net.classList.toggle('mid', m.rtt >= 60 && m.rtt < 140);
        net.classList.toggle('bad', m.rtt >= 140);
      }
    } else if (m.t === 'you') {
      const had = you.slot;
      you = { slot: typeof m.slot === 'number' ? m.slot : -1, name: String(m.name || '').slice(0, 24), color: /^#[0-9a-f]{3,8}$/i.test(m.color || '') ? m.color : '' };
      if (typeof m.img === 'string' && m.img.indexOf('data:image/') === 0) $('avatar').src = m.img;
      avatarMark(you.slot < 0);
      document.documentElement.style.setProperty('--pc', you.color || '#ffc83d');
      if (had !== you.slot && you.slot >= 0) vibe([22, 50, 34]);
      header();
    } else if (m.t === 'ctx') {
      ctx = { s: String(m.s || ''), g: String(m.g || '').slice(0, 40) };
      header();
    } else if (m.t === 'buzz') {
      rumble(clamp(+m.ms || 80, 10, 600), clamp(m.s == null ? 0.5 : +m.s || 0, 0, 1));
    }
  }
  // oyuncu seçilmemişken avatar yerine logo
  function avatarMark(on) {
    const av = $('avatar');
    av.parentNode.classList.toggle('mark', on);
    if (on) av.src = 'assets/icon.svg';
  }
  avatarMark(true);
  function send(o) {
    if (ctl && ctl.readyState === 'open') {
      try { ctl.send(JSON.stringify(o)); } catch (e) { /* kanal kapanıyor */ }
    }
  }
  function header() {
    const joined = you.slot >= 0;
    $('pname').textContent = joined ? you.name || 'Oyuncu ' + (you.slot + 1) : 'Telefon Kolu';
    let hint;
    if (!joined) hint = ctx.s === 'lobby' ? 'Katılmak için A\'ya bas' : 'Oyuncular ekranında A\'ya basıp katıl';
    else if (ctx.s === 'lobby') hint = 'Oyuncu ' + (you.slot + 1) + ' · Karakterini seç, A ile onayla';
    else if (ctx.s === 'howto') hint = (ctx.g ? ctx.g + ' · ' : '') + 'Hazırsan A\'ya bas';
    else if (ctx.s === 'game') hint = ctx.g || 'Oyunda';
    else if (ctx.s === 'pause') hint = 'Oyun duraklatıldı';
    else hint = 'Oyuncu ' + (you.slot + 1);
    if (now() < noteUntil) return;
    $('phint').textContent = hint;
  }
  // üst çubukta kısa bir not: birkaç saniye sonra olağan yazıya döner
  let noteUntil = 0;
  function toast(msg) {
    noteUntil = now() + 4500;
    $('phint').textContent = msg;
    setTimeout(() => { noteUntil = 0; header(); }, 4600);
  }

  // =========================================================
  // GİRİŞ DURUMU VE PAKETLER
  // =========================================================
  // Paket düzeni js/core/input.js içindeki I.phoneInput ile aynıdır
  const st = { mask: 0, x: 0, y: 0, cnt: [0, 0, 0, 0, 0, 0], seq: 0 };
  let lastSent = 0, dirty = false;
  const pkt = new Uint8Array(8);
  const i8 = (v) => Math.round(clamp(v, -1, 1) * 127) & 255;
  function push(force) {
    if (!inp || inp.readyState !== 'open') return;
    if (!force && inp.bufferedAmount > 1024) return;
    st.seq = (st.seq + 1) & 255;
    pkt[0] = 0xf1;
    pkt[1] = st.seq;
    pkt[2] = st.mask;
    pkt[3] = i8(st.x);
    pkt[4] = i8(st.y);
    pkt[5] = (st.cnt[0] & 15) | ((st.cnt[1] & 15) << 4);
    pkt[6] = (st.cnt[2] & 15) | ((st.cnt[3] & 15) << 4);
    pkt[7] = (st.cnt[4] & 15) | ((st.cnt[5] & 15) << 4);
    try { inp.send(pkt); } catch (e) { return; }
    lastSent = now();
    dirty = false;
  }
  function setMask(m) {
    if (m === st.mask) return;
    const added = m & ~st.mask;
    for (let i = 0; i < 6; i++) if (added & (1 << i)) st.cnt[i] = (st.cnt[i] + 1) & 15;
    st.mask = m;
    if (added) pressFx(added);
    push(true);
  }
  function release(sendNow) {
    pointers.clear();
    for (const el of document.querySelectorAll('[data-ui].on')) el.classList.remove('on');
    st.x = st.y = 0;
    stickOff();
    paintButtons(0);
    st.mask = 0;
    if (sendNow) push(true);
  }

  // çubuk hareketi her karede, canlılık paketi 100 ms'de bir gider.
  // Sayfa görünmüyorsa paket gitmez; oyun bunu kopma sayıp duraklar.
  function loop() {
    if (phase === 'open' && dirty) push(false);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  setInterval(() => {
    if (phase === 'open' && document.visibilityState === 'visible' && now() - lastSent > 90) push(false);
  }, 100);

  // =========================================================
  // DOKUNMATİK
  // =========================================================
  const padEl = $('pad'), sz = $('sz'), bz = $('bz'), stick = $('stick'), knob = $('knob'), glow = $('glow'), plate = $('plate');
  const fbs = [...bz.querySelectorAll('.fb')];
  const sysBtns = [...padEl.querySelectorAll('[data-sys]')];
  const SYS_BIT = { start: 4, back: 5, l: 6, r: 7 };
  const pointers = new Map(); // id -> {kind:'stick'|'btn'|'sys', b, bx, by}
  let L = { S: 80, R: 60, btn: [], sz: null };

  // Kol döndürülmüş olabilir: ölçüler ve dokunuşlar kolun kendi düzleminde hesaplanır
  const lrect = (el) => ({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight });
  function layout() {
    applyOrient();
    const r = lrect(bz);
    const zr = lrect(sz);
    // düğme yuvası (yaklaşık 3,25 düğme çapı) alana sığmalı
    const S = Math.round(clamp(Math.min(r.height * 0.27, r.width * 0.25, (Math.min(r.height, r.width * 0.92) - 16) / 3.25), 50, 108));
    const D = S * 1.0;
    const cx = r.width * 0.54, cy = r.height * 0.52;
    const pos = { 3: [cx, cy - D], 2: [cx - D, cy], 1: [cx + D, cy], 0: [cx, cy + D] };
    bz.style.setProperty('--S', S + 'px');
    L.S = S;
    L.btn = fbs.map((el) => {
      const b = +el.dataset.b, p = pos[b];
      el.style.left = p[0] + 'px';
      el.style.top = p[1] + 'px';
      return { b, x: r.left + p[0], y: r.top + p[1], r: (b === 0 ? S * 1.12 : S) / 2, el, rip: el.querySelector('.rip') };
    });
    plate.style.left = cx + 'px';
    plate.style.top = cy + 'px';
    const P = Math.round(Math.min(S * 3.25, 2 * Math.min(cy, r.height - cy, cx, r.width - cx) - 8));
    plate.style.width = plate.style.height = P + 'px';
    plate.style.margin = -P / 2 + 'px 0 0 ' + -P / 2 + 'px';
    L.R = Math.round(clamp(Math.min(zr.width, zr.height) * 0.2, 46, 84));
    L.sz = zr;
    sz.style.setProperty('--R', L.R + 'px');
    // çubuk tutuluyorken yeniden yerleşim (tam ekran, döndürme) onu ortaya atmasın
    let held = null;
    for (const p of pointers.values()) if (p.kind === 'stick') held = p;
    if (held) {
      held.bx = clamp(held.bx, zr.left + L.R * 0.6, zr.right - L.R * 0.6);
      held.by = clamp(held.by, zr.top + L.R * 0.6, zr.bottom - L.R * 0.6);
      if (held.lx != null) moveStick(held, held.lx, held.ly);
    } else stickHome();
  }
  function stickHome() {
    const zr = L.sz;
    if (!zr) return;
    stick.style.transform = 'translate(' + zr.width * 0.42 + 'px,' + zr.height * 0.55 + 'px)';
    knob.style.transform = 'translate(0,0)';
  }
  function stickOff() {
    stick.classList.remove('on');
    glow.style.opacity = 0;
    stickHome();
  }
  function hitBtn(x, y) {
    let best = -1, bd = Infinity;
    for (const b of L.btn) {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d < b.r * 1.32 && d < bd) { bd = d; best = b.b; }
    }
    return best;
  }
  function paintButtons(m) {
    for (const b of L.btn) b.el.classList.toggle('on', !!(m & (1 << b.b)));
    for (const el of sysBtns) el.classList.toggle('on', !!(m & (1 << SYS_BIT[el.dataset.sys])));
  }
  function recompute() {
    let m = 0;
    for (const p of pointers.values()) {
      if (p.kind === 'btn' && p.b >= 0) m |= 1 << p.b;
      else if (p.kind === 'sys') m |= 1 << p.b;
    }
    paintButtons(m);
    setMask(m);
  }
  function moveStick(p, x, y) {
    const zr = L.sz, R = L.R;
    p.lx = x;
    p.ly = y;
    let dx = x - p.bx, dy = y - p.by;
    let len = Math.hypot(dx, dy);
    // parmak halkadan çok uzaklaşırsa halka peşinden gelir
    if (len > R * 1.25) {
      const k = (len - R * 1.25) / len;
      p.bx += dx * k;
      p.by += dy * k;
      p.bx = clamp(p.bx, zr.left + R * 0.6, zr.right - R * 0.6);
      p.by = clamp(p.by, zr.top + R * 0.6, zr.bottom - R * 0.6);
      dx = x - p.bx; dy = y - p.by;
      len = Math.hypot(dx, dy);
    }
    const k = len > R ? R / len : 1;
    const kx = dx * k, ky = dy * k;
    st.x = kx / R;
    st.y = ky / R;
    stick.style.transform = 'translate(' + (p.bx - zr.left) + 'px,' + (p.by - zr.top) + 'px)';
    knob.style.transform = 'translate(' + kx + 'px,' + ky + 'px)';
    const mag = Math.min(1, len / R);
    glow.style.opacity = mag < 0.25 ? 0 : (mag - 0.25) / 0.75;
    if (mag > 0.25) glow.style.transform = 'rotate(' + Math.atan2(ky, kx) + 'rad)';
    // gerçek koldaki gibi: kenara dayanınca ve yön değişince hafif tık
    const edge = mag > 0.92;
    const sec = mag > 0.6 ? Math.round(Math.atan2(ky, kx) / (Math.PI / 4)) & 7 : -1;
    if (edge && !p.edge) vibe(24);
    else if (sec >= 0 && p.sec >= 0 && sec !== p.sec && edge) vibe(VMIN);
    p.edge = edge;
    p.sec = sec;
    dirty = true;
  }

  function onDown(e) {
    if (!pointers.size) wake();
    const ui = e.target.closest && e.target.closest('[data-ui]');
    if (ui) {
      pointers.set(e.pointerId, { kind: 'ui', el: ui });
      ui.classList.add('on');
      vibe(VMIN);
      e.preventDefault();
      return;
    }
    const sys = e.target.closest && e.target.closest('[data-sys]');
    const [lx, ly] = toLocal(e);
    let p;
    if (sys) p = { kind: 'sys', b: SYS_BIT[sys.dataset.sys] };
    else if (L.sz && lx < L.sz.right && ly > L.sz.top && ![...pointers.values()].some((q) => q.kind === 'stick')) {
      const zr = L.sz, R = L.R;
      p = { kind: 'stick', bx: clamp(lx, zr.left + R * 0.6, zr.right - R * 0.6), by: clamp(ly, zr.top + R * 0.6, zr.bottom - R * 0.6) };
      stick.classList.add('on');
      $('zhint').classList.add('gone');
      pointers.set(e.pointerId, p);
      p.edge = false;
      p.sec = -1;
      vibe(VMIN);
      moveStick(p, lx, ly);
      push(true);
      e.preventDefault();
      return;
    } else p = { kind: 'btn', b: hitBtn(lx, ly) };
    pointers.set(e.pointerId, p);
    recompute();
    e.preventDefault();
  }
  function onMove(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const [lx, ly] = toLocal(e);
    if (p.kind === 'stick') moveStick(p, lx, ly);
    else if (p.kind === 'btn') {
      const b = hitBtn(lx, ly);
      if (b !== p.b) {
        p.b = b;
        recompute();
      }
    }
    e.preventDefault();
  }
  function onUp(e) {
    // tarayıcı tam ekranı yalnızca parmak kalkarken verir
    if (e.type === 'pointerup' && autoFull && !$('pad').classList.contains('hidden')) {
      autoFull = false;
      goFull();
    }
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    if (p.kind === 'ui') {
      p.el.classList.remove('on');
      const over = document.elementFromPoint(e.clientX, e.clientY);
      if (e.type === 'pointerup' && over && p.el.contains(over)) uiAct(p.el.dataset.ui);
      e.preventDefault();
      return;
    }
    if (p.kind === 'stick') {
      st.x = st.y = 0;
      stickOff();
      push(true);
    } else recompute();
    e.preventDefault();
  }
  padEl.addEventListener('pointerdown', onDown, { passive: false });
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp, { passive: false });
  window.addEventListener('pointercancel', onUp, { passive: false });
  // iOS: sayfa kaymasını, yakınlaştırmayı ve büyüteci kapat
  padEl.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  padEl.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());

  // ---------- Yatay / dikey düzen ----------
  // Seçilen düzen telefon dönse de değişmez. Android tam ekranda ekranı kilitler;
  // kilit yoksa (iPhone) kol, ekran dönünce tersine döndürülerek sabit tutulur.
  let orient = store.get('fgpad.orient') === 'v' ? 'v' : 'h';
  let ROT = 0, VW = 0, VH = 0, lastLand = 90, lastPort = 0;
  function viewAngle() {
    let a = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : typeof window.orientation === 'number' ? window.orientation : null;
    const land = VW > VH;
    if (a == null) a = land ? 90 : 0;
    a = ((Math.round(a / 90) * 90) % 360 + 360) % 360;
    // açı bazen boyuttan geç güncellenir: boyutla çelişiyorsa boyuta uy
    if (land && (a === 0 || a === 180)) a = lastLand;
    if (!land && (a === 90 || a === 270)) a = lastPort;
    return a;
  }
  const SAFE = (side) => 'env(safe-area-inset-' + side + ', 0px)';
  // kolun sol, üst, sağ, alt kenarına denk gelen ekran kenarı
  const SIDES = { 0: ['left', 'top', 'right', 'bottom'], 90: ['top', 'right', 'bottom', 'left'], 180: ['right', 'bottom', 'left', 'top'], 270: ['bottom', 'left', 'top', 'right'] };
  function applyOrient() {
    VW = document.documentElement.clientWidth || innerWidth;
    VH = document.documentElement.clientHeight || innerHeight;
    const A = viewAngle();
    const land = A === 90 || A === 270;
    if (land) lastLand = A;
    else lastPort = A;
    const T = orient === 'h' ? (land ? A : lastLand) : land ? lastPort : A;
    const R = (((T - A) % 360) + 360) % 360;
    const side = R === 90 || R === 270;
    const w = side ? VH : VW, h = side ? VW : VH;
    if (R !== ROT || padEl.offsetWidth !== w || padEl.offsetHeight !== h) {
      ROT = R;
      padEl.style.width = w + 'px';
      padEl.style.height = h + 'px';
      padEl.style.transform = R === 90 ? 'translate(' + VW + 'px,0) rotate(90deg)' : R === 180 ? 'translate(' + VW + 'px,' + VH + 'px) rotate(180deg)' : R === 270 ? 'translate(0,' + VH + 'px) rotate(270deg)' : '';
      const sd = SIDES[R];
      ['l', 't', 'r', 'b'].forEach((k, i) => padEl.style.setProperty('--safe-' + k, SAFE(sd[i])));
    }
    padEl.classList.toggle('vert', w < h);
    padEl.classList.toggle('short', h < 340);
    const ob = $('orb');
    ob.classList.toggle('v', orient === 'v');
    ob.querySelector('span').textContent = orient === 'h' ? 'Yatay' : 'Dikey';
    ob.setAttribute('aria-label', orient === 'h' ? 'Düzen: yatay. Dikeye geç' : 'Düzen: dikey. Yataya geç');
  }
  function toLocal(e) {
    const x = e.clientX, y = e.clientY;
    if (ROT === 90) return [y, VW - x];
    if (ROT === 180) return [VW - x, VH - y];
    if (ROT === 270) return [VH - y, x];
    return [x, y];
  }
  function setOrient(o) {
    orient = o;
    store.set('fgpad.orient', o);
    release(true);
    if (isFull()) lockOrient();
    layout();
  }
  const relayout = () => requestAnimationFrame(layout);
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', () => { relayout(); setTimeout(layout, 300); });
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', relayout);

  // =========================================================
  // EKRANLAR, TİTREŞİM, EKRANI AÇIK TUTMA
  // =========================================================
  function showPad() {
    if (scanOpen) closeScan();
    if (!$('pad').classList.contains('hidden')) return;
    $('join').classList.add('hidden');
    $('pad').classList.remove('hidden');
    $('code').blur();
    requestAnimationFrame(layout);
    header();
  }
  function showJoin() {
    $('pad').classList.add('hidden');
    $('join').classList.remove('hidden');
  }
  // ---------- Titreşim ----------
  // Android: navigator.vibrate. iPhone'da bu yok; iOS 18 ve sonrası, dokunuş
  // anında bir switch kutusuna tıklanınca hafif bir tık verir.
  const canVibe = typeof navigator.vibrate === 'function';
  const iosTap = !canVibe && PLATFORM === 'ios';
  let hapticsOn = store.get('fgpad.vib') !== '0';
  function iosTick() {
    try {
      const lab = document.createElement('label');
      lab.setAttribute('aria-hidden', 'true');
      lab.style.display = 'none';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.setAttribute('switch', '');
      lab.appendChild(box);
      document.head.appendChild(lab);
      lab.click();
      lab.remove();
    } catch (e) { /* desteklenmiyor */ }
  }
  // Telefon motorları 20 ms'den kısa titreşimde dönmeye fırsat bulmaz, hiç hissedilmez.
  // Bu yüzden her titreşim en az VMIN sürer; desende titreşen adımlar da öyle.
  const VMIN = 22;
  let vibeWarned = false;
  function vibe(pattern) {
    if (!hapticsOn) return;
    if (canVibe) {
      // tarayıcı, ilk dokunuştan önceki titreşimi engeller ve uyarı basar
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      const pat = Array.isArray(pattern) ? pattern.map((v, i) => (i % 2 ? Math.max(0, v | 0) : Math.max(VMIN, v | 0))) : Math.max(VMIN, pattern | 0);
      let ok = true;
      try { ok = navigator.vibrate(pat); } catch (e) { ok = false; }
      // tarayıcı izin vermediyse bir kez söyle: çoğunlukla telefonun dokunma titreşimi kapalıdır
      if (ok === false && !vibeWarned && navigator.userActivation && navigator.userActivation.hasBeenActive) {
        vibeWarned = true;
        toast('Titreşim çalışmadı: telefonun ayarlarında dokunma titreşimini aç');
      }
    } else if (iosTap && pointers.size) iosTick();
  }
  // oyundan gelen sarsıntı: telefon motorunun gücü ayarlanamaz, güç süreyle verilir
  let rumbleUntil = 0;
  function rumble(ms, s) {
    if (!canVibe || !hapticsOn) return;
    const t = now();
    if (t < rumbleUntil - 40 && s < 0.7) return; // güçlü sarsıntı zayıfı ezer, tersi değil
    const d = s >= 0.7 ? Math.max(45, ms) : Math.max(28, Math.round(ms * (0.35 + s * 0.5)));
    rumbleUntil = t + d;
    // güçlü sarsıntı iki vuruşla daha belirgin hissedilir
    vibe(s >= 0.85 && d > 160 ? [Math.round(d * 0.55), 40, Math.round(d * 0.4)] : d);
  }
  const FB_VIBE = [34, 28, 26, 26];
  function pressFx(added) {
    let face = -1;
    for (const b of L.btn) {
      if (!(added & (1 << b.b))) continue;
      face = face < 0 ? b.b : Math.min(face, b.b);
      if (b.rip && b.rip.animate) {
        b.rip.animate(
          [{ transform: 'scale(0.7)', opacity: 0.7 }, { transform: 'scale(1.7)', opacity: 0 }],
          { duration: 360, easing: 'cubic-bezier(.2,.7,.3,1)' },
        );
      }
    }
    vibe(face >= 0 ? FB_VIBE[face] : 24);
  }
  function setHaptics(on) {
    hapticsOn = on;
    store.set('fgpad.vib', on ? '1' : '0');
    $('vibb').classList.toggle('off', !on);
    if (on) vibe([40, 60, 40]);
  }

  // ---------- Tam ekran ve yatay kilit ----------
  const fsEnabled = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const standalone = navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  // telefon ve tablette ilk dokunuşta kendiliğinden tam ekrana geç
  let autoFull = PLATFORM !== 'other' && fsEnabled && !standalone;
  function lockOrient() {
    try {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock(orient === 'h' ? 'landscape' : 'portrait').catch(() => {});
    } catch (e) { /* kilit desteklenmiyor */ }
  }
  function goFull() {
    if (!fsEnabled || isFull()) return lockOrient();
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    try {
      const r = req.call(el, { navigationUI: 'hide' });
      if (r && r.then) r.then(lockOrient, () => {});
      else setTimeout(lockOrient, 300);
    } catch (e) { /* izin yok */ }
  }
  function exitFull() {
    const ex = document.exitFullscreen || document.webkitExitFullscreen;
    try {
      const r = ex && ex.call(document);
      if (r && r.catch) r.catch(() => {});
    } catch (e) { /* zaten değil */ }
  }
  function fsUI() {
    const fsb = $('fsb');
    fsb.classList.toggle('hidden', !fsEnabled);
    fsb.classList.toggle('act', isFull());
    fsb.setAttribute('aria-label', isFull() ? 'Tam ekrandan çık' : 'Tam ekran');
    requestAnimationFrame(layout);
  }
  document.addEventListener('fullscreenchange', fsUI);
  document.addEventListener('webkitfullscreenchange', fsUI);
  function uiAct(which) {
    if (which === 'orient') {
      setOrient(orient === 'h' ? 'v' : 'h');
      vibe(26);
    } else if (which === 'vib') setHaptics(!hapticsOn);
    else if (which === 'fs') {
      if (isFull()) exitFull();
      else goFull();
    }
  }
  $('vibb').classList.toggle('off', !hapticsOn);
  $('vibb').classList.toggle('hidden', !canVibe && !iosTap);
  if (PLATFORM === 'ios' && !standalone && !fsEnabled) $('iostip').classList.remove('hidden');
  fsUI();
  let lock = null;
  async function wake() {
    if (lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } catch (e) { lock = null; }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      wake();
      if (PLATFORM !== 'other' && fsEnabled && !standalone && !isFull()) autoFull = true;
      if (code && phase !== 'open' && phase !== 'stopped') {
        if (sig && sig.ready) attempt();
      } else if (phase === 'open') push(true);
    } else {
      // arka plana geçince tuşları bırak: oyuncu kendi kendine koşmasın
      release(true);
    }
  });
  window.addEventListener('pagehide', () => release(true));

  // Kod formu
  const codeIn = $('code');
  codeIn.addEventListener('input', () => {
    const raw = codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    codeIn.value = raw.length > 3 ? raw.slice(0, 3) + ' ' + raw.slice(3) : raw;
    $('cerr').textContent = '';
  });
  $('cform').addEventListener('submit', (e) => {
    e.preventDefault();
    const c = parseCode(codeIn.value);
    if (!c) {
      $('cerr').textContent = codeIn.value.replace(/\s/g, '').length < 6 ? 'Kod 6 karakterdir.' : 'Bu kod geçerli değil. Oyun ekranındaki kodu kontrol et.';
      return;
    }
    everOpen = false;
    if (autoFull) {
      autoFull = false;
      goFull();
    }
    begin(c);
  });
  window.addEventListener('hashchange', () => {
    const c = parseCode(location.hash);
    if (c && c !== code) {
      everOpen = false;
      showJoin();
      begin(c);
    }
  });

  // ---------- Kamerayla QR okutma ----------
  // Android'de tarayıcının kendi okuyucusu (BarcodeDetector), iPhone'da js/qrscan.js çalışır.
  const camOK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext !== false && !!window.FGScan;
  if (camOK) $('scanb').classList.remove('hidden');
  let scanStream = null, scanT = 0, scanOpen = false, scanN = 0, detector = null, scanCv = null, scanCx = null;
  function codeFromText(t) {
    const m = String(t || '').match(/#\s*([A-Za-z0-9]{3}\s?[A-Za-z0-9]{3})\s*$/);
    return (m && parseCode(m[1])) || parseCode(t);
  }
  function scanMsg(t, err) {
    $('scanm').textContent = t;
    $('scanm').classList.toggle('err', !!err);
  }
  function stopStream() {
    if (scanStream) scanStream.getTracks().forEach((t) => t.stop());
    scanStream = null;
    $('scanv').srcObject = null;
  }
  function closeScan() {
    scanOpen = false;
    clearTimeout(scanT);
    stopStream();
    $('scan').classList.add('hidden');
  }
  async function openScan() {
    if (scanOpen) return;
    scanOpen = true;
    scanN = 0;
    $('scan').classList.remove('hidden', 'got');
    scanMsg('Kamera açılıyor', false);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) {
      const n = e && e.name;
      if (!scanOpen) return;
      scanMsg(n === 'NotAllowedError' || n === 'SecurityError' ? 'Kamera izni verilmedi. Tarayıcı ayarlarından izin verebilir ya da kodu elle yazabilirsin.' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'Kamera bulunamadı. Kodu elle yaz.' : 'Kamera açılamadı. Kodu elle yaz.', true);
      return;
    }
    if (!scanOpen) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    scanStream = stream;
    const v = $('scanv');
    v.srcObject = stream;
    try { await v.play(); } catch (e) { /* autoplay zaten oynatır */ }
    scanMsg('Oyun ekranındaki QR kodu bu çerçeveye getir', false);
    if (!detector && 'BarcodeDetector' in window) {
      try {
        const f = await window.BarcodeDetector.getSupportedFormats();
        if (f.indexOf('qr_code') >= 0) detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      } catch (e) { detector = null; }
    }
    scanLoop();
  }
  function decodeFrame(v) {
    const vw = v.videoWidth, vh = v.videoHeight;
    // çoğunlukla çerçevenin gösterdiği orta kare, üç karede bir bütün görüntü
    const full = scanN % 3 === 2;
    const sq = Math.min(vw, vh);
    const sx = full ? 0 : (vw - sq) / 2, sy = full ? 0 : (vh - sq) / 2, sw = full ? vw : sq, sh = full ? vh : sq;
    const k = Math.min(1, (full ? 800 : 640) / Math.max(sw, sh));
    const w = Math.round(sw * k), h = Math.round(sh * k);
    if (!scanCv) {
      scanCv = document.createElement('canvas');
      scanCx = scanCv.getContext('2d', { willReadFrequently: true });
    }
    if (scanCv.width !== w) scanCv.width = w;
    if (scanCv.height !== h) scanCv.height = h;
    scanCx.drawImage(v, sx, sy, sw, sh, 0, 0, w, h);
    return window.FGScan.decodeImageData(scanCx.getImageData(0, 0, w, h));
  }
  async function scanLoop() {
    if (!scanOpen || !scanStream) return;
    const v = $('scanv');
    let txt = null;
    if (v.readyState >= 2 && v.videoWidth) {
      if (detector) {
        try {
          const r = await detector.detect(v);
          if (r && r.length) txt = r[0].rawValue;
        } catch (e) { detector = null; }
      }
      // kendi çözücü: okuyucu yoksa her karede, varsa yedek olarak arada bir
      if (!txt && (!detector || scanN % 4 === 3)) {
        try { txt = decodeFrame(v); } catch (e) { txt = null; }
      }
      scanN++;
    }
    if (!scanOpen) return;
    if (txt) {
      const c = codeFromText(txt);
      if (c) return gotCode(c);
      scanMsg('Bu QR kod Fred Party koduna ait değil', true);
    }
    scanT = setTimeout(scanLoop, 80);
  }
  function gotCode(c) {
    $('scan').classList.add('got');
    scanMsg('Kod bulundu: ' + pretty(c), false);
    vibe([20, 40, 20]);
    scanT = setTimeout(() => {
      closeScan();
      everOpen = false;
      begin(c);
    }, 420);
  }
  $('scanb').addEventListener('click', openScan);
  $('scanx').addEventListener('click', closeScan);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' && scanOpen) closeScan(); });

  // Sunucuya uzun süre ulaşılamazsa kullanıcıya söyle
  setInterval(() => {
    if (phase === 'wait' && sig && !sig.ready && !everOpen && now() - sigSince > 9000) {
      setStatus('İnternete ulaşılamıyor', navigator.onLine === false ? 'Telefon çevrim dışı görünüyor. Wi-Fi\'yi aç.' : 'Bağlantı denenmeye devam ediyor. Kod: ' + pretty(code), true);
    }
  }, 1000);

  if (code) begin(code);
  else {
    setStatus('Kodu yaz', 'Oyun ekranındaki 6 karakterli kodu gir ya da QR kodu okut.', false, true);
    setTimeout(() => codeIn.focus(), 300);
  }

  // test ve hata ayıklama için
  window.FGPad = { state: () => ({ phase, code, tries, mask: st.mask, x: st.x, y: st.y, you, ctx, rtt: lastRtt, rot: ROT, orient, scan: scanOpen }), codeFromText };
})();
