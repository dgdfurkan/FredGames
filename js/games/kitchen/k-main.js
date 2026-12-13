/* Mutfak Kaosu: oyun listesine kayıt */
(function () {
  'use strict';
  const FG = window.FG, K = FG.K;
  FG.Games.add({
    id: 'kitchen',
    name: 'Mutfak Kaosu',
    icon: '',
    color: '#ff8a3d',
    color2: '#7a2e12',
    tag: 'Ortak',
    desc: 'Kendi lokantanızı açın. Mutfakta doğrayın, pişirin, tabaklayın. Salonda müşteriyi karşılayın, siparişi alın, masaları temiz tutun. Gün gün büyüyün: personel alın, paket servise açılın, bahçeyi ve katları açın.',
    rules: [
      'Aşçılar mutfakta çalışır: malzemeyi kasadan al, tahtada doğra, ocakta pişir, temiz tabağa diz, servis tezgahına bırak. Pide ve lahmacun taş fırında pişer.',
      'Y tuşunu basılı tutunca sol altta tarifler açılır. Bekleyen siparişlerin tarifi en üstte durur.',
      'Garsonlar salonda çalışır: müşteriyi boş masaya götür, siparişi al, yemeği ve içeceği taşı, hesabı topla. Masa yoksa Y ile müşteriyi sıraya geri gönder.',
      'Malzeme biter. Sipariş bilgisayarından iste: sebzeyi Bayrampaşa Hali, eti Namet, tavuğu Gedik Piliç, ekmeği Uno getirir. Her tedarikçi kendi aracıyla gelir.',
      'Boşalan masayı temizlik setiyle sil: önce A ile sprey sık, sonra B basılı tutup sil. Bezi dolapta durula, yoksa masa kokar.',
      'Açılış ve kapanış saatini gün sonunda telefondaki Dükkan uygulamasından seçersin. Uzun açık kalmak daha çok müşteri, daha yüksek fatura ve mesai demek.',
      'Çalıştıkça yorulursun, yorgunken yavaşlarsın. Mutfağın sol duvarındaki yeşil kapıdan avluya çık, bankta ya da kül tablasının yanında mola ver. Hareket edince mola biter.',
      'Salondaki radyoya A ile bas, istasyon değişir. Dükkan uygulamasından da seçebilirsin.',
      'Gün sonunda telefondan dükkanı geliştir, personel ve robot al, kendi kuryelerini çalıştır, maaşları ayarla, platformlarla anlaş, masaları ve mutfağı yerleştir, dükkanı ve kıyafetleri düzenle.',
      'Hikaye modunda her şey kaydedilir. Kaldığın günden devam edersin.',
    ],
    lengths: { story: 'Gün gün ilerler, kaydedilir', short: '2 gün · 10 dk', normal: '4 gün · 20 dk', long: '7 gün · 35 dk' },
    lenNames: { story: 'Hikaye' },
    lenDefault: 'story',
    lenLabel: 'Oyun',
    controls: [['move', 'Yürü'], ['a', 'Al / Bırak / Servis'], ['b', 'Basılı Tut: Doğra, Yıka, Sil'], ['x', 'Basılı Tut: Koş'], ['y', 'Basılı Tut: Tarifler · Sıraya Gönder']],
    modes: { ffa: 'Lokanta ortak, sıralama kişisel katkıya göre', team: 'Lokanta ortak, takımlar katkı puanıyla yarışır' },
    minPlayers: 1,
    music: 'kitchen',
    create: (ctx) => new K.Kitchen(ctx),
  });
})();
