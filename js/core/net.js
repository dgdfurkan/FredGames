/* Fred Party - telefon kolu eşleştirmesi.
   Oyun ile telefon ilk tanışmayı açık MQTT sunucuları üzerinden yapar (WebRTC teklif ve cevabı).
   Bağlantı kurulunca tuş verisi sunucudan geçmez, telefondan oyuna doğrudan akar.
   Bu dosyayı hem oyun hem de pad.html kullanır; FG'ye bağlı değildir. */
(function () {
  'use strict';
  // İki sunucuya aynı anda bağlanılır: biri düşse de eşleşme sürer
  const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  const ICE = [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ];
  const VERSION = 1;
  const ROOT = 'fredgames/v1/';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ABC = 'abcdefghijkmnpqrstuvwxyz23456789';

  function rid(n) {
    const a = new Uint8Array(n);
    crypto.getRandomValues(a);
    let s = '';
    for (let i = 0; i < n; i++) s += ABC[a[i] & 31];
    return s;
  }
  function vlen(n) {
    const o = [];
    do {
      let b = n % 128;
      n = Math.floor(n / 128);
      if (n > 0) b |= 128;
      o.push(b);
    } while (n > 0);
    return o;
  }
  function str(s) {
    const b = enc.encode(s);
    const o = [b.length >> 8, b.length & 255];
    for (let i = 0; i < b.length; i++) o.push(b[i]);
    return o;
  }
  function pkt(head, body) {
    const L = vlen(body.length);
    const out = new Uint8Array(1 + L.length + body.length);
    out[0] = head;
    out.set(L, 1);
    out.set(body, 1 + L.length);
    return out;
  }

  // ---------- Tek bir MQTT 3.1.1 bağlantısı (WebSocket üzerinden) ----------
  class Broker {
    constructor(url, sig) {
      this.url = url;
      this.sig = sig;
      this.ws = null;
      this.ok = false;
      this.wait = 800;
      this.closed = false;
      this.buf = new Uint8Array(0);
      this.pid = 0;
      this.pendingSub = 0;
      this.open();
    }
    open() {
      if (this.closed) return;
      let ws;
      try {
        ws = new WebSocket(this.url, ['mqtt']);
      } catch (e) {
        this.retry();
        return;
      }
      this.ws = ws;
      this.buf = new Uint8Array(0);
      ws.binaryType = 'arraybuffer';
      const guard = setTimeout(() => {
        if (!this.ok) try { ws.close(); } catch (e) { /* zaten kapalı */ }
      }, 9000);
      ws.onopen = () => {
        // CONNECT: MQTT, sürüm 4, temiz oturum, 45 sn canlılık
        this.raw(pkt(0x10, [...str('MQTT'), 4, 2, 0, 45, ...str('fg' + rid(16))]));
      };
      ws.onmessage = (e) => {
        if (typeof e.data === 'string') return;
        this.feed(new Uint8Array(e.data));
      };
      ws.onerror = () => { /* onclose ardından gelir */ };
      ws.onclose = () => {
        clearTimeout(guard);
        clearInterval(this.ping);
        const was = this.ok;
        this.ok = false;
        if (this.ws === ws) this.ws = null;
        if (was) this.sig._state();
        this.retry();
      };
    }
    retry() {
      if (this.closed) return;
      clearTimeout(this.rt);
      this.rt = setTimeout(() => this.open(), this.wait + Math.random() * 400);
      this.wait = Math.min(this.wait * 2, 15000);
    }
    feed(d) {
      if (this.buf.length) {
        const n = new Uint8Array(this.buf.length + d.length);
        n.set(this.buf);
        n.set(d, this.buf.length);
        d = n;
      }
      let i = 0;
      while (d.length - i >= 2) {
        let mul = 1, len = 0, j = i + 1, b, ok = false;
        for (let k = 0; k < 4 && j < d.length; k++) {
          b = d[j++];
          len += (b & 127) * mul;
          mul *= 128;
          if (!(b & 128)) { ok = true; break; }
        }
        if (!ok || d.length < j + len) break;
        this.handle(d[i], d.subarray(j, j + len));
        i = j + len;
      }
      this.buf = i < d.length ? d.slice(i) : new Uint8Array(0);
    }
    handle(head, body) {
      const type = head >> 4;
      if (type === 2) {
        // CONNACK
        if (body[1] !== 0) {
          try { this.ws.close(); } catch (e) { /* yok */ }
          return;
        }
        this.wait = 800;
        clearInterval(this.ping);
        this.ping = setInterval(() => this.raw(new Uint8Array([0xc0, 0])), 20000);
        const topics = [...this.sig.topics];
        if (!topics.length) this.ready();
        else {
          this.pendingSub = topics.length;
          topics.forEach((t) => this.sub(t));
        }
      } else if (type === 9) {
        // SUBACK
        if (this.pendingSub > 0 && --this.pendingSub === 0) this.ready();
      } else if (type === 3) {
        // PUBLISH
        const qos = (head >> 1) & 3;
        const tl = (body[0] << 8) | body[1];
        const topic = dec.decode(body.subarray(2, 2 + tl));
        let k = 2 + tl;
        if (qos) k += 2;
        this.sig._in(topic, dec.decode(body.subarray(k)));
      }
    }
    ready() {
      if (this.ok) return;
      this.ok = true;
      this.sig._state();
    }
    sub(topic) {
      if (!this.ws || this.ws.readyState !== 1) return;
      this.pid = (this.pid % 60000) + 1;
      this.raw(pkt(0x82, [this.pid >> 8, this.pid & 255, ...str(topic), 0]));
    }
    pub(topic, s) {
      if (!this.ok) return false;
      const t = str(topic), b = enc.encode(s);
      const body = new Uint8Array(t.length + b.length);
      body.set(t);
      body.set(b, t.length);
      return this.raw(pkt(0x30, body));
    }
    raw(u8) {
      try {
        if (this.ws && this.ws.readyState === 1) {
          this.ws.send(u8);
          return true;
        }
      } catch (e) { /* bağlantı kopuyor */ }
      return false;
    }
    close() {
      this.closed = true;
      clearTimeout(this.rt);
      clearInterval(this.ping);
      if (this.ws) {
        try {
          this.raw(new Uint8Array([0xe0, 0]));
          this.ws.close();
        } catch (e) { /* zaten kapalı */ }
      }
      this.ws = null;
      this.ok = false;
    }
  }

  // ---------- Birden çok sunucuyu tek kanal gibi kullanan eşleştirici ----------
  class Signal {
    constructor(onMsg, onState) {
      this.onMsg = onMsg;
      this.onState = onState;
      this.topics = new Set();
      this.seen = [];
      this.seenSet = new Set();
      this.brokers = BROKERS.map((u) => new Broker(u, this));
    }
    listen(topic) {
      if (this.topics.has(topic)) return;
      this.topics.add(topic);
      this.brokers.forEach((b) => b.ws && b.ws.readyState === 1 && b.sub(topic));
    }
    send(topic, obj) {
      obj.v = VERSION;
      if (!obj.mid) obj.mid = rid(10);
      const s = JSON.stringify(obj);
      let n = 0;
      for (const b of this.brokers) if (b.pub(topic, s)) n++;
      return n;
    }
    get ready() {
      let n = 0;
      for (const b of this.brokers) if (b.ok) n++;
      return n;
    }
    _state() {
      if (this.onState) this.onState(this.ready);
    }
    _in(topic, s) {
      let m;
      try { m = JSON.parse(s); } catch (e) { return; }
      if (!m || typeof m !== 'object' || typeof m.mid !== 'string') return;
      if (this.seenSet.has(m.mid)) return; // iki sunucudan gelen aynı mesaj
      this.seenSet.add(m.mid);
      this.seen.push(m.mid);
      if (this.seen.length > 400) this.seenSet.delete(this.seen.shift());
      if (this.onMsg) this.onMsg(m, topic);
    }
    close() {
      this.brokers.forEach((b) => b.close());
      this.onMsg = this.onState = null;
    }
  }

  // ICE adayları toplanana kadar (en çok ms) bekler; böylece tek mesaj çoğu zaman yeter
  function gathered(pc, ms) {
    return new Promise((res) => {
      if (pc.iceGatheringState === 'complete') return res();
      const t = setTimeout(done, ms);
      function done() {
        clearTimeout(t);
        pc.removeEventListener('icegatheringstatechange', chk);
        res();
      }
      function chk() { if (pc.iceGatheringState === 'complete') done(); }
      pc.addEventListener('icegatheringstatechange', chk);
    });
  }

  window.FGNet = {
    VERSION, BROKERS, ICE, Signal, rid, gathered,
    topic: (code, who) => ROOT + code + '/' + who,
    CODE_ABC: 'ACDEFHJKMNPRTUVWXY3479',
  };
})();
