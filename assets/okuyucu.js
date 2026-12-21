/* ==========================================================================
   Raporla.Okuyucu: Excel → JSON (ortak, araçtan bağımsız)
   --------------------------------------------------------------------------
   Yüklenen .xlsx dosyasını aracın registry'sine göre JSON'a çevirir.
   HİÇBİR KONTROL YAPMAZ: bulduğunu yazar, çeviremediğini olduğu gibi bırakır.
   Kontrolleri kontrolcü (Raporla.Kontrol) yapar.

   Çeviri (registry'deki alan türüne göre):
     tarih            Excel tarihi (tam sayı)         → "YYYY-AA-GG"
     ondalik/tamsayi  sayı                            → sayı
     metin/liste      metin                           → metin (baş/son boşluk silinir)
     kimlik           metin veya sayı                 → metin (1 → "1")
     boş hücre                                        → null
     çevrilemeyen her şey (tarih sütununda metin, sayı sütununda metin, saatli tarih,
     Excel hatası, DOĞRU/YANLIŞ)                      → { ham: <hücre değeri>, tip: "metin"|"sayi"|"mantiksal"|"hata" }
     formül alanları okunmaz (hesaplayıcı kendisi hesaplar).

   Sütunlar harfle değil, 5. satırdaki yapısal kodla bulunur.

   Çıktı:
   {
     dosya:  { ad, okundu: true|false },
     yapi:   { surum, sayfalar: { A: { bulundu, okunanAd, kodlar: {kod: sütun}, fazlaSatirlar: [7, …] } } },
     veri:   { <anahtar>: {alanlar} (tek satırlı sayfa) | [ { _satir: 6, alanlar… } ] (liste sayfası) }
   }
   SheetJS (global XLSX) gerekir. file:// altında da çalışır.
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};
  var GUN_MS = 86400000;

  function isoTarih(ms) {
    var d = new Date(ms);
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
  }

  function bos(h) { return !h || h.t === "z" || h.v == null || (h.t === "s" && String(h.v).trim() === ""); }

  function ham(h) {
    var tip = { s: "metin", n: "sayi", b: "mantiksal", e: "hata", d: "sayi" }[h.t] || "metin";
    return { ham: h.t === "e" ? (h.w || "#HATA") : h.v, tip: tip };
  }

  function cevir(h, tur, tarih1904) {
    if (bos(h)) return null;
    if (h.t === "e" || h.t === "b") return ham(h);
    switch (tur) {
      case "tarih":
        if (h.t === "n" && h.v === Math.floor(h.v)) return isoTarih((tarih1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30)) + h.v * GUN_MS);
        return ham(h);
      case "ondalik":
      case "tamsayi":
        return h.t === "n" && isFinite(h.v) ? h.v : ham(h);
      case "kimlik":
        return h.t === "n" ? String(h.v) : String(h.v).trim();
      default: // metin, liste
        return h.t === "s" ? String(h.v).trim() : ham(h);
    }
  }

  function sayfaBul(wb, harf) {
    for (var i = 0; i < wb.SheetNames.length; i++) if (wb.SheetNames[i].indexOf(harf + ". ") === 0) return wb.SheetNames[i];
    return null;
  }

  function tanimliAd(wb, ad) {
    var adlar = (wb.Workbook && wb.Workbook.Names) || [];
    for (var i = 0; i < adlar.length; i++) {
      if (adlar[i].Name !== ad || adlar[i].Sheet != null) continue;
      var m = /^'?(.+?)'?!\$?([A-Z]+)\$?(\d+)$/.exec(adlar[i].Ref || "");
      var ws = m && wb.Sheets[m[1].replace(/''/g, "'")];
      var h = ws && ws[m[2] + m[3]];
      return h ? h.v : null;
    }
    return null;
  }

  function oku(arrayBuffer, registry, dosyaAdi) {
    var X = kok.XLSX;
    var sonuc = { dosya: { ad: dosyaAdi || null, okundu: false }, yapi: { surum: null, sayfalar: {} }, veri: {} };

    // .xlsx bir zip arşividir ("PK"); SheetJS metin dosyalarını da okuyabildiği için önce imzaya bakılır
    var bas = new Uint8Array(arrayBuffer, 0, Math.min(2, arrayBuffer.byteLength));
    if (bas[0] !== 0x50 || bas[1] !== 0x4b) return sonuc;
    var wb;
    try { wb = X.read(arrayBuffer, { type: "array", cellDates: false, cellNF: false, cellText: false, cellHTML: false }); }
    catch (e) { return sonuc; }
    sonuc.dosya.okundu = true;
    var t1904 = !!(wb.Workbook && wb.Workbook.WBProps && wb.Workbook.WBProps.date1904);
    sonuc.yapi.surum = tanimliAd(wb, registry.surumAdi);

    registry.sayfalar.forEach(function (sayfa) {
      var ad = sayfaBul(wb, sayfa.harf);
      var y = sonuc.yapi.sayfalar[sayfa.harf] = { bulundu: !!ad, okunanAd: ad, kodlar: {}, fazlaSatirlar: [] };
      sonuc.veri[sayfa.anahtar] = sayfa.bicim === "tek" ? null : [];
      if (!ad) return;
      var ws = wb.Sheets[ad];
      var aralik = ws["!ref"] ? X.utils.decode_range(ws["!ref"]) : null;
      if (!aralik) return;

      // Yapısal kodlar: 5. satırdaki her dolu hücre
      for (var c = aralik.s.c; c <= aralik.e.c; c++) {
        var h = ws[X.utils.encode_cell({ r: sayfa.yapisalKodSatiri - 1, c: c })];
        if (h && h.v != null && String(h.v).trim() !== "") y.kodlar[String(h.v).trim()] = X.utils.encode_col(c);
      }
      var alanlar = sayfa.alanlar.filter(function (a) { return a.tur !== "formul" && y.kodlar[a.kod]; });

      function satirOku(r) {
        var kayit = {}, dolu = false;
        alanlar.forEach(function (a) {
          var v = cevir(ws[y.kodlar[a.kod] + r], a.tur, t1904);
          kayit[a.kod] = v;
          if (v != null) dolu = true;
        });
        return dolu ? kayit : null;
      }

      var son = aralik.e.r + 1;
      if (sayfa.bicim === "tek") {
        var k = satirOku(sayfa.veriBaslangic);
        if (k) { k._satir = sayfa.veriBaslangic; sonuc.veri[sayfa.anahtar] = k; }
        for (var r2 = sayfa.veriBaslangic + 1; r2 <= son; r2++) if (satirOku(r2)) y.fazlaSatirlar.push(r2);
      } else {
        for (var r = sayfa.veriBaslangic; r <= son; r++) {
          var kayit = satirOku(r);
          if (kayit) { kayit._satir = r; sonuc.veri[sayfa.anahtar].push(kayit); }
        }
      }
    });
    return sonuc;
  }

  // Değer okuyucunun çeviremediği ham bir değer mi?
  function hamMi(v) { return v != null && typeof v === "object" && "ham" in v; }

  R.Okuyucu = { oku: oku, hamMi: hamMi };
})(typeof window !== "undefined" ? window : globalThis);
