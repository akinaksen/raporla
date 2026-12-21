/* ==========================================================================
   Raporla.TFRS16.Turetme: kontrolcü ve hesaplayıcının ORTAK kullandığı türetmeler
   --------------------------------------------------------------------------
   Kiralama süresi, bitiş tarihi, muafiyet türü, ödeme planının tarihlere açılması,
   değişikliklerin versiyon numarası. İki taraf da bu fonksiyonları kullanır; böylece
   kontrolcünün "bitiş tarihi" dediği gün ile hesaplayıcının kullandığı gün aynıdır.
   Girdi: okuyucunun JSON'undaki kayıtlar (kontrolden geçmiş olmaları beklenir).
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};
  R.TFRS16 = R.TFRS16 || {};

  // Ödeme sıklığı → ay (şablondaki Ödeme_Sıklığı / Sıklık_Ay listeleriyle aynı)
  var SIKLIK_AY = { "Aylık": 1, "3 Aylık": 3, "6 Aylık": 6, "Yıllık": 12, "Tek Seferlik": 0 };

  function sayi(v) { return typeof v === "number" ? v : 0; }

  // [H23] TCMB'nin kur yayımladığı birim. E sayfasına kur TCMB'de yayımlandığı gibi girilir;
  // sözleşme tutarları 1 birim üzerinden olduğu için kur bu birime bölünerek kullanılır.
  var KUR_BIRIM = { JPY: 100, IRR: 100 };
  function kurBirimi(pb) { return KUR_BIRIM[pb] || 1; }

  // Kiralamanın süre bilgisi (değişikliklerle güncellenebilen kopya)
  function sureBilgisi(k) {
    return { tip: k.kiralama_sure_tipi, soz: k.sozlesme_suresi, fesih: k.sozlesme_erkenfesih, fesihAy: k.sozlesme_feshedilebiliray,
      kullanim: k.sozlesme_kullanim_karari, uzOps: k.sozlesme_uzatma_opsiyonu, uzKarar: k.sozlesme_uzatma_karari };
  }

  // [H02] Kiralama süresi (ay) = (Süresiz veya erken fesih kesinse kullanım kararı, değilse sözleşme süresi) + uzatma kararı
  function kiralamaSuresi(s) {
    var taban = (s.tip === "Süresiz" || s.fesih === "Evet") ? s.kullanim : s.soz;
    return sayi(taban) + sayi(s.uzKarar);
  }

  // [H05] Erken fesih kesin mi? Fesih cezası yalnızca bu durumda kira ödemesidir (16.27(e)).
  function erkenFesihKesin(s) {
    return s.tip === "Süreli" && s.fesih === "Evet" && s.kullanim != null && s.soz != null && s.kullanim < s.soz;
  }

  // [H02] Bitiş = başlangıç + n ay − 1 gün (gün numarası)
  function bitis(c0, ay) { return R.Tarih.ayEkle(c0, ay) - 1; }

  // [H18] Muafiyet türü: "Düşük değerli" | "Kısa vadeli" | null
  function muafiyetTuru(k, A) {
    if (A.muafiyet_dusukdeger === "Evet" && k.dusukdeger_kapsaminda === "Evet") return "Düşük değerli";
    // Ek A: kısa vadeli kiralama satın alma opsiyonu içermez (kullanılması kesin olmasa da)
    if (A.muafiyet_kisavade === "Evet" && kiralamaSuresi(sureBilgisi(k)) <= 12 && k.satinalma_opsiyonu_var === "Hayır" && !(sayi(k.satinalma_bedeli) > 0)) return "Kısa vadeli";
    return null;
  }

  // [H03] Ödeme satırlarını tarihlere açar: { versiyon: [ { g, tutar, tur: "kira", satirlar: [_satir…] } ] }
  // Aynı versiyonda aynı güne düşen ödemeler toplanır.
  function planlariKur(odemeSatirlari) {
    var T = R.Tarih, v = {};
    odemeSatirlari.forEach(function (s) {
      var ilk = T.gun(s.ilk_odeme_tarihi), ay = SIKLIK_AY[s.odeme_sikligi] || 0;
      var liste = v[s.odeme_versiyon] = v[s.odeme_versiyon] || {};
      for (var i = 0; i < s.odeme_adedi; i++) {
        var g = i === 0 ? ilk : T.odemeTarihi(ilk, i * ay);
        var o = liste[g] = liste[g] || { g: g, tutar: 0, tur: "kira", satirlar: [] };
        o.tutar += s.odeme_tutari; o.satirlar.push(s._satir);
      }
    });
    var sonuc = {};
    Object.keys(v).forEach(function (ver) {
      sonuc[ver] = Object.keys(v[ver]).map(function (g) { return v[ver][g]; }).sort(function (a, b) { return a.g - b.g; });
    });
    return sonuc;
  }

  // Değişiklik n (1'den başlar) sonrası geçerli plan: n veya öncesindeki en büyük mevcut versiyon
  function planBul(plan, n) {
    for (var v = n; v >= 0; v--) if (plan[v]) return plan[v];
    return [];
  }

  // Sözleşme bazında gruplar; değişiklikler ölçüm tarihine göre sıralanır ve versiyon numarası alır
  function grupla(veri) {
    var g = {};
    veri.kiralamalar.forEach(function (k) { g[k.sozlesme_no] = { kiralama: k, degisiklikler: [], odemeler: [] }; });
    veri.degisiklikler.forEach(function (d) { if (g[d.degisiklik_sozlesme_no]) g[d.degisiklik_sozlesme_no].degisiklikler.push(d); });
    veri.odemeler.forEach(function (o) { if (g[o.odeme_sozlesme_no]) g[o.odeme_sozlesme_no].odemeler.push(o); });
    Object.keys(g).forEach(function (no) {
      g[no].degisiklikler.sort(function (a, b) { return a.olcum_tarihi < b.olcum_tarihi ? -1 : a.olcum_tarihi > b.olcum_tarihi ? 1 : 0; });
      g[no].versiyonlar = g[no].degisiklikler.map(function (d, i) { return { degisiklik: d, versiyon: i + 1 }; });
    });
    return g;
  }

  R.TFRS16.Turetme = {
    SIKLIK_AY: SIKLIK_AY, KUR_BIRIM: KUR_BIRIM, kurBirimi: kurBirimi, sureBilgisi: sureBilgisi, kiralamaSuresi: kiralamaSuresi, erkenFesihKesin: erkenFesihKesin, bitis: bitis,
    muafiyetTuru: muafiyetTuru, planlariKur: planlariKur, planBul: planBul, grupla: grupla
  };
})(typeof window !== "undefined" ? window : globalThis);
