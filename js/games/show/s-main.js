/* Altın Koltuk - oyun kaydı ve kapak */
(function () {
  'use strict';
  const FG = window.FG, U = FG.U, C = FG.Char, Q = FG.Quick, S = FG.Show;
  const { INK, CREAM } = Q;
  FG.Games.add({
    id: 'show', name: 'Altın Koltuk', color: '#8a2446', color2: '#ffc83d', icon: '', tag: 'Bilgi Yarışması',
    desc: 'Biri sunar, biri altın koltuğa oturur, diğerleri salondan izler. Her doğru cevap parayı büyütür, son soru bir milyonluk.',
    rules: [
      'Önce roller seçilir: sunucu soruyu okur ve şıkları açar, yarışmacı cevaplar, seyirci gizlice tahmin eder.',
      'Cevabı seçince "Son kararın mı?" sorulur. Onaylarsan geri dönüş yok.',
      'İlk sorularda süre 20, sonra 45 saniye. İkinci barajdan sonra süre sınırı kalkar.',
      'Barajı geçtiysen yanlış yapsan da barajdaki para senindir. İstediğin an Çekil deyip elindekiyle gidebilirsin.',
      'Yarı Yarıya, Seyirci ve Telefon jokerleri baştan açık. Barajları geçtikçe Çift Cevap ve Soru Değiştir de gelir.',
    ],
    lengths: { short: '8 Soru', normal: '12 Soru', long: '15 Soru' }, lenLabel: 'Uzunluk',
    option: { label: 'Yarışma', def: 'all', minPlayers: 2, names: { all: 'Herkes Sırayla', one: 'Tek Yarışmacı' }, values: { all: 'Koltuğa herkes oturur', one: 'Bir kişi yarışır' } },
    controls: [['move', 'Şık ve joker seç, seyirciyken tahmin et'], ['a', 'Onayla, sunucuyken ilerlet'], ['b', 'Vazgeç, sunucuyken "Emin misin?"'], ['x', 'Alkış'], ['y', 'Davul, seyirciyken "Oooo"']],
    modes: { ffa: 'Herkes kendi parası için yarışır', team: 'Takımın kazandığı paralar toplanır' }, minPlayers: 1, music: 'show',
    create: (ctx) => new S.Game(ctx),
  });

  // kapak: ışıklar altında altın koltuk ve büyük ödül. 320x180 düzleminde 1/6 ölçekle çizilir
  FG.Covers.add('show', (g, t, L) => {
    const P = S.stageParts;
    g.save();
    g.scale(1 / 6, 1 / 6);
    for (let x = 0; x < 1920; x += 160) {
      const gr = g.createLinearGradient(x, 0, x + 160, 0);
      gr.addColorStop(0, '#2c0c26'); gr.addColorStop(0.45, '#8a2450'); gr.addColorStop(1, '#2c0c26');
      g.fillStyle = gr; g.fillRect(x, 0, 161, 1080);
    }
    g.fillStyle = Q.grad(g, 760, 1080, '#4c2a5a', '#1c0f2a'); g.fillRect(0, 800, 1920, 280);
    Q.ell(g, 960, 960, 820, 130, 0, P.GOLD_D, 14); Q.ell(g, 960, 944, 790, 112, 0, '#5a3468');
    g.globalCompositeOperation = 'lighter';
    [[300, -0.42], [1620, 0.42], [960, 0]].forEach(([x, a], i) => { g.save(); g.translate(x, -120); g.rotate(a + Math.sin(t * 0.9 + i * 2) * 0.12); const b = P.beam('#ffdf9a'); g.drawImage(b.c, -330, 0, 660, 1250); g.drawImage(b.c, -230, 0, 460, 1250); g.restore(); });
    g.globalCompositeOperation = 'source-over';
    const a = L[0] || { sp: 'cat', color: '#ff5b4a', hat: 'none' }, b = L[1] || { sp: 'penguin', color: '#3f56a8', hat: 'tophat' };
    const cb = P.chairBack(), ca = P.chairArms(), z = 2.15, x = 1180, y = 985;
    g.drawImage(cb.c, x - 200 * z, y - 400 * z, 400 * z, 430 * z);
    C.draw(g, x, y - 150 - Math.abs(Math.sin(t * 3)) * 16, 520, a, { t, expr: 'win', noShadow: true });
    g.drawImage(ca.c, x - 200 * z, y - 200 * z, 400 * z, 220 * z);
    C.draw(g, 480, 1010, 600, b, { t, expr: 'happy', outfit: 'waiter', fitCol: '#2a2140', hold: P.micCard, dir: 'downright' });
    g.restore();
  });
})();
