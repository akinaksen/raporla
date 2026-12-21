/* ==========================================================================
   TFRS 16 sayfa bağlantısı: arac.js'in çağırdığı Raporla.hesapla
   --------------------------------------------------------------------------
   Akış:  Excel → Okuyucu → JSON → Kontrolcü → Hesaplayıcı → Yazıcı → Excel
     Okuyucu     assets/okuyucu.js        (ortak)   registry.js'e göre okur, kontrol yapmaz
     Kontrolcü   assets/merkez-kontrol.js (ortak)   + kontroller.js (TFRS 16 kuralları)
     Hesaplayıcı hesaplayici.js                     yalnızca hesap
     Yazıcı      yazici.js + assets/excel-yaz.js    çıktı düzeni + ortak Excel kütüphanesi
   Kontrol sonuçları sayfadaki kutuya (#kontrolKutusu) yazılır. Hata varsa hesaplama yapılmaz;
   uyarı ve bilgiler sonuç dosyasının Uyarılar sayfasına da gider.
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};

  // Excel sayfa sınırı: 1.048.576 satır; Hareketler'in başlık satırları düşülür.
  // Hareketler bölünmez (formüller tek sayfaya bağlı), sınır aşılırsa hesaplama durur.
  var HAREKETLER_BASLIK_SATIRI = 5;
  var EXCEL_SATIR_SINIRI = 1048576;

  function kutu() {
    if (typeof document === "undefined") return null;
    var k = document.getElementById("kontrolKutusu");
    if (!k) { // sayfada yoksa durum satırının altına eklenir
      var durum = document.getElementById("status");
      if (!durum) return null;
      k = document.createElement("div");
      k.id = "kontrolKutusu"; k.className = "kontrol-kutusu"; k.hidden = true;
      durum.parentNode.insertBefore(k, durum.nextSibling);
    }
    return k;
  }

  // Sayfa açılınca ve yeni dosya seçilince eski kontrol sonucu gizlenir
  R.kontrolKutusunuGizle = function () { var k = kutu(); if (k) { k.hidden = true; k.textContent = ""; } };

  R.ciktiAdi = "TFRS16_Sonuc.xlsx";
  R.hesapla = function (file) {
    R.kontrolKutusunuGizle();
    return file.arrayBuffer().then(function (buf) {
      // 1. Okuyucu
      var json = R.Okuyucu.oku(buf, R.TFRS16.registry, file.name);

      // 2. Kontrolcü
      var arac = { registry: R.TFRS16.registry, kontroller: R.TFRS16.kontroller.kontroller,
        ozelSartlar: R.TFRS16.kontroller.ozelSartlar, ozelListeler: R.TFRS16.kontroller.ozelListeler };
      var k = R.MerkezKontrol.calistir(json, arac);
      var kt = kutu();
      if (kt) R.MerkezKontrol.kutuyaYaz(k, kt);
      if (!k.gecti) throw new Error(k.hataSayisi + " hata bulundu; ayrıntılar aşağıdaki kontrol listesinde.");

      // 3. Hesaplayıcı
      var sonuc;
      try { sonuc = R.TFRS16.hesapla(json.veri); }
      catch (e) {
        throw new Error("Hesaplama sırasında beklenmeyen bir hata oluştu. Bu bir kullanıcı hatası değil, aracın kontrol eksiğidir; " +
          "dosyanızı bize iletirseniz düzeltebiliriz. (" + (e && e.message ? e.message : e) + ")");
      }
      var sinir = EXCEL_SATIR_SINIRI - HAREKETLER_BASLIK_SATIRI;
      if (sonuc.hareketler.length > sinir) {
        throw new Error("Hareketler sayfası " + sonuc.hareketler.length.toLocaleString("tr-TR") + " satır tutuyor; Excel'in sınırı " +
          sinir.toLocaleString("tr-TR") + " satır. Sözleşmeleri birden fazla dosyaya bölerek ayrı ayrı hesaplayın.");
      }
      sonuc.meta.sablonSurumu = json.yapi.surum;
      sonuc.meta.kaynakDosya = file.name;
      sonuc.bulgular = k.bulgular; // hata yok; uyarı ve bilgiler Uyarılar sayfasına

      // 4. Yazıcı
      return R.TFRS16.yaz(sonuc).then(function (c) {
        R.ciktiAdi = "TFRS16_Sonuc_" + sonuc.donem.son + ".xlsx";
        var durum = typeof document !== "undefined" && document.getElementById("status");
        if (durum && c.hataSayisi) durum.textContent = c.hataSayisi + " tutarlılık hatası var; ayrıntılar sonuç dosyasının Uyarılar sayfasında.";
        return c.blob;
      });
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
