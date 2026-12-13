/* Mutfak Kaosu: salon radyosu.
   Fred FM oyunun kendi müziğidir ve internetsiz çalar. Diğer istasyonlar radyoların herkese açık canlı yayınıdır;
   tarayıcının ses öğesiyle çalar, ses düzeyi Müzik ayarını izler. Yayına ulaşılamazsa Fred FM'e dönülür. */
(function () {
  'use strict';
  const FG = window.FG, A = FG.Audio, K = FG.K, D = K.D;

  const R = (K.Radio = {
    el: null, id: 'off', state: 'off', t: 0, onFail: null,
    station() { return D.RID_RADIO[R.id] || D.RID_RADIO.off; },
    // istasyonu değiştir: canlı yayın ile oyun müziği birbirini susturur
    tune(id) {
      const st = D.RID_RADIO[id] || D.RID_RADIO.fred;
      R.id = st.id;
      R.t = 0;
      if (!st.url) {
        R.stopStream();
        if (st.local) { A.Music.play('kitchen'); R.state = 'play'; } else { A.Music.stop(0.8); R.state = 'off'; }
        return;
      }
      A.Music.stop(0.8);
      R.state = 'load';
      let el = R.el;
      if (!el) {
        el = R.el = new Audio();
        el.preload = 'none';
        el.addEventListener('playing', () => { if (R.el === el && R.station().url) R.state = 'play'; });
        el.addEventListener('waiting', () => { if (R.state === 'play') { R.state = 'load'; R.t = 0; } });
        el.addEventListener('error', () => { if (R.station().url && el.src) R.fail(); });
      }
      el.src = st.url;
      R.setVol();
      const p = el.play();
      if (p && p.catch) p.catch((e) => { if (R.el === el && R.station().url === st.url && e && e.name !== 'AbortError') R.fail(); });
    },
    // yayına ulaşılamadı: sessiz kalmasın diye Fred FM çalar
    fail() {
      if (R.state === 'err') return;
      const st = R.station();
      R.stopStream();
      R.state = 'err';
      A.Music.play('kitchen');
      if (R.onFail) R.onFail(st);
    },
    stopStream() {
      const el = R.el;
      if (!el) return;
      try { el.pause(); el.removeAttribute('src'); el.load(); } catch (e) { /* yayın zaten kapalı */ }
    },
    setVol() {
      if (!R.el) return;
      const v = Math.max(0, Math.min(1, A.vol.music * 0.85));
      if (Math.abs(R.el.volume - v) > 0.005) R.el.volume = v;
    },
    // her karede çağrılır: ses ayarını izler, takılan bağlantıyı bırakır
    tick(dt) {
      if (!R.station().url) return;
      R.t += dt;
      R.setVol();
      if (R.state === 'load' && R.t > 10) R.fail();
    },
    stop() {
      R.stopStream();
      R.id = 'off';
      R.state = 'off';
      R.onFail = null;
    },
    label() {
      const st = R.station();
      if (st.id === 'off') return 'Radyo kapalı';
      if (R.state === 'err') return st.n + ' bağlanamadı · Fred FM çalıyor';
      if (R.state === 'load') return st.n + ' bağlanıyor';
      return st.n;
    },
  });
})();
