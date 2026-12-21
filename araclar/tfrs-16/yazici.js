/* ==========================================================================
   Raporla.TFRS16.yaz: hesaplayıcı sonucunu izlenebilir Excel çıktısına yazar
   --------------------------------------------------------------------------
   İlke: sade ve takip edilebilir. Rutin hareketler topla-çıkar formülüdür; olay
   tutarları tek satırlık "Hesaplamalar"dan, ödemeler "Ödeme Planı"ndan link gelir.

   Akış tek yönlüdür (sayfa sırası akışın tersidir; sağdan sola okunur):
     7. Parametreler, 6. Kurlar, 5. Ödeme Planı      (veri katmanı: başka sayfaya bakmaz)
       → 4. Hesaplamalar  (yalnızca veri katmanını ve kendi önceki satırını okur)
       → 3. Hareketler    (ödeme ← Ödeme Planı; oran, amortisman bitişi, olay tutarları ← Hesaplamalar; kur ← Kurlar)
       → 2. TFRS Defter   (Hareketler hücrelerine bağlı kayıtlar)
       → 0. İşletme Özet, 1. Sözleşme Özet (SUMIFS)
     8. Muaf Sözleşmeler (veri), 9. Uyarılar (kontrolcü + yazıcı bulguları).

   Değişiklik öncesi bakiye iki bağımsız yoldan bulunur: Hesaplamalar'da eski planın kalan
   ödemelerinin BD'si (KHV için doğrusal kalan gün oranı), Hareketler'de aylık ileri yürütme.
   Hareketler'in "Kontrol" sütunu ikisini karşılaştırır.

   Formüllerin önbellek değerleri hesaplayıcının değerleridir (dosya açılır açılmaz rakamlar
   görünür). Yazıcı kendi kontrollerini de yapar; tutmayan kontrol "YAZICI" bulgusu olur.
   Girdi : hesaplayıcı sonucu (Raporla.TFRS16.hesapla) + bulgular
   Çıktı : Promise<{ blob, hataSayisi, bulgular }>
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};
  R.TFRS16 = R.TFRS16 || {};

  // Satır düzeni (1. satır her sayfada başlık):
  //   iki satır başlıklı tablolar (Hareketler, Hesaplamalar, Ödeme Planı): 2 grup bandı, 3 sütun başlıkları, veri 4'ten
  //   tek satır başlıklı tablolar (Kurlar, Parametreler, Muaf, Uyarılar): 2 sütun başlıkları, veri 3'ten
  //   TFRS Defter: 2 toplamlar ve kontrol, 3 sütun başlıkları, veri 4'ten
  var BAS = 4, BANT_SATIRI = 2, BASLIK_SATIRI = 3, DUZ_BASLIK = 2, DUZ = 3;
  var NUM = '#,##0.00;(#,##0.00);"-"', RAP = "#,##0", TARIH = "dd.mm.yyyy", ORAN = "0.00%", KUR = "#,##0.0000######", TAM = "0", FAKTOR = "0.000000";

  var LACIVERT = "FF1F3864", YESIL = "FF1B6967", BORDO = "FF760E0E", KOYU = "FF424242", GRI = "FF7F7F7F";
  // Başlık renkleri (alt satır) ve üst bant renkleri (iki satırlı tablolarda)
  var RENK = { G: LACIVERT, Y: YESIL, K: BORDO, O: KOYU, X: KOYU };
  var BANT = { G: "FF2F5597", Y: "FF228684", K: "FF9D0B0B", O: "FF595959", X: "FF595959" };
  var MAVI = "FF0000FF", OLAY_DOLGU = "FFFFFFCC", DONEM_ICI = "FFEEF4FB", LINK = "FF0563C1", CERCEVE = "FFD9D9D9", KIRMIZI = "FFFF0000";
  var ICERIK_BOYUT = 11, BASLIK_BOYUT = 12;
  var SEKME_OZET = "FFC6FF00", YAKINLIK = 80, GENISLIK = 25, BASLIK_YUKSEKLIK = 50;

  var AD = {
    KP: "0. Raporla.org", OZ: "1. İşletme Özet Raporu", SO: "2. Sözleşme Özet Raporu", DF: "3. TFRS Defter", HR: "4. Hareketler", HS: "5. Hesaplamalar",
    OP: "6. Ödeme Planı", KU: "7. Kurlar", PR: "8. Parametreler", MU: "9. Muaf Sözleşmeler", UY: "10. Uyarılar"
  };
  var D = { FESIH: "Sözleşmenin Tamamen Feshedilmesi", AZALIS: "Kapsam Azalışı / Kısmi Fesih", KISALTMA: "Süre Kısaltma" };
  var AZALAN = [D.FESIH, D.AZALIS, D.KISALTMA];
  var U = { ONC: "Değişiklik öncesi: kalan eski ödemeler", KIS: "Kısaltma: kısalan süredeki eski ödemeler", GUN0: "Başlangıç günü ödemesi", OLC: "Ölçüme giren" };
  var TUR_AD = { kira: "Kira", satinalma: "Satın Alma Bedeli", kdg: "KDG", ceza: "Fesih Cezası", fesih_bedeli: "Fesih Bedeli" };

  function q(ad) { return "'" + ad.replace(/'/g, "''") + "'"; }
  function bd(tutar, oran, gun) { return tutar * Math.pow(1 + oran, -gun / 365); }
  function topla(liste, fn) { return liste.reduce(function (t, x) { return t + (fn(x) || 0); }, 0); }
  function n(x) { return typeof x === "number" && isFinite(x) ? x : 0; }

  function yaz(s) {
    var X = R.ExcelYaz, K = new X.Kitap(), H = X.sutunHarfi, ts = X.tarihSeri;
    var _stil = K.stil.bind(K); // tablo içerikleri Calibri 11; boyut verilen stiller (başlıklar) kendi boyutunu korur
    K.stil = function (o) { // tüm kenarlıklar aynı gri (D9D9D9)
      o = Object.assign({}, o); if (o.boyut == null) o.boyut = ICERIK_BOYUT; if (o.kenar && !o.kenarRenk) o.kenarRenk = CERCEVE; return _stil(o);
    };
    var fpb = s.fonksiyonelPB, DB = ts(s.donem.bas), DS = ts(s.donem.son);
    var bulgular = s.bulgular.slice();
    var vergi = s.ertelenmisVergiOrani != null ? s.ertelenmisVergiOrani : 0;
    function yaziciHatasi(mesaj, no) { bulgular.push({ seviye: "Hata", kod: "YAZICI", sozlesme_no: no || null, kontrolNo: null, mesaj: mesaj }); }

    /* ---------------- stiller ---------------- */
    var onb = {};
    function hs(tur, girdi, ek) { // veri hücresi: tur (num, rap, tarih, oran, kur, tam, faktor, metin); girdi: mavi yazı
      var a = tur + "|" + (girdi ? 1 : 0) + "|" + JSON.stringify(ek || {});
      if (onb[a] != null) return onb[a];
      var o = Object.assign({ kenar: true, bicim: { num: NUM, rap: RAP, tarih: TARIH, oran: ORAN, kur: KUR, tam: TAM, faktor: FAKTOR, iki: "0.00" }[tur] }, ek || {});
      if (girdi) o.renk = MAVI;
      return (onb[a] = K.stil(o));
    }
    function th(g) { return K.stil({ kalin: true, boyut: BASLIK_BOYUT, renk: "FFFFFFFF", dolgu: RENK[g] || g, yatay: "center", dikey: "center", kaydir: true }); }
    function bantStil(g) { return K.stil({ kalin: true, boyut: BASLIK_BOYUT, renk: "FFFFFFFF", dolgu: BANT[g], dikey: "center" }); }
    // Tek satır başlıklı düz tablo hücresi (ilk/son parametreleri ileride kullanılmak üzere korunuyor)
    function ds(tur, girdi, ilk, son, ek) {
      return hs(tur, girdi, Object.assign({ kenar: true, dikey: "center" }, ek || {}));
    }
    var st = {
      baslik: K.stil({ kalin: true, boyut: 16, renk: "FF000000", dolgu: "FFF2F2F2", dikey: "center" }),
      not: K.stil({ italik: true, renk: GRI }),
      link: function (tur) { return hs(tur || "tam", false, { renk: KIRMIZI, alticizili: true, yatay: "center", kalin: true }); },
      // rapor sayfaları (kullanıcı tasarımı)
      rBas: K.stil({ kalin: true, boyut: BASLIK_BOYUT, renk: "FFFFFFFF", dolgu: KOYU, yatay: "center", dikey: "center" }),
      rTabloBas: K.stil({ kalin: true, boyut: BASLIK_BOYUT, renk: "FFFFFFFF", dolgu: KOYU, yatay: "center", dikey: "center" }),
      rEt: K.stil({ kalin: true, kenar: true, dikey: "center" }),
      rEtSol: K.stil({ kalin: true, kenar: true, yatay: "left", dikey: "center" }),
      rDeg: K.stil({ kenar: true, bicim: RAP, dikey: "center" }),
      rDegK: K.stil({ kalin: true, kenar: true, bicim: RAP, dikey: "center" }),
      rMetin: K.stil({ kenar: true, yatay: "right" }),
      rTarih: K.stil({ kenar: true, yatay: "right", bicim: TARIH }),
      rOran: K.stil({ kenar: true, yatay: "right", bicim: ORAN }),
      rOranB: K.stil({ kenar: true, yatay: "right", bicim: "0.0%" }),
      rIki: K.stil({ kenar: true, yatay: "right", bicim: "0.00" }),
      rTam: K.stil({ kenar: true, yatay: "right", bicim: TAM }),
      rSecim: K.stil({ kenar: true, yatay: "right", dolgu: "FFFFFFCC", renk: MAVI, kalin: true }),
      rDurum: K.stil({ kalin: true, kenar: true, yatay: "center" }),
      rKucuk: K.stil({ renk: GRI, boyut: 9 })
    };

    /* ---------------- yardımcılar ---------------- */
    function sayfaBasi(S, baslik, alt, sekme) { // başlık ve açıklama artık baslikSatiri ile; burada yalnızca görünüm
      S.izgaraGizle().yakinlik(YAKINLIK);
      if (sekme) S.sekmeRengi(sekme);
    }
    // İlk satır: sayfa adı (büyük harf), Calibri 16 kalın siyah, yükseklik 40, A1'den içeriğin son sütununa kadar F2F2F2
    function baslikSatiri(S, ad, sonSutun) {
      var metin = ad.toLocaleUpperCase ? ad.toLocaleUpperCase("tr-TR") : ad.toUpperCase();
      for (var c = 1; c <= sonSutun; c++) S.yaz(1, c, c === 1 ? metin : null, st.baslik);
      S.yukseklik(1, 40);
    }
    // Görünen metin uzunluğu (otomatik sütun genişliği için)
    function gorunen(v, tur) {
      if (v && typeof v === "object") v = v.v;
      if (v == null || v === "") return 0;
      if (typeof v === "number") {
        if (tur === "tarih") return 10;
        if (tur === "oran") return 7;
        var ond = tur === "num" ? 2 : tur === "kur" ? Math.max(4, Math.min(10, (String(v).split(".")[1] || "").length)) : 0, tam = String(Math.floor(Math.abs(v))).length;
        return tam + Math.floor((tam - 1) / 3) + (ond ? ond + 1 : 0) + (v < 0 ? 2 : 0);
      }
      return String(v).length;
    }
    // Tek satır başlıklı düz tablo: başlık 1F3864 / 50, satırlar 25 ve dikey ortalı, genişlik içeriğe göre, filtre açık.
    // kol: [{ b, tur, girdi, yatay }]; ozel(i, j, v) → { tur, girdi, ek } hücre bazında istisna
    function duzTablo(S, basR, kol, satirlar, ozel) {
      var uz = kol.map(function (k) { return Math.max.apply(null, String(k.b).split(" ").map(function (w) { return w.length; })) + 2; });
      kol.forEach(function (k, j) { S.yaz(basR, j + 1, k.b, th("G")); });
      S.yukseklik(basR, BASLIK_YUKSEKLIK);
      satirlar.forEach(function (sat, i) {
        var r = basR + 1 + i;
        sat.forEach(function (v, j) {
          var k = kol[j], o = (ozel && ozel(i, j, v)) || {}, tur = o.tur || k.tur, girdi = o.girdi != null ? o.girdi : k.girdi;
          S.yaz(r, j + 1, v, ds(tur, girdi, j === 0, j === kol.length - 1, Object.assign(k.yatay ? { yatay: k.yatay } : {}, o.ek || {})));
          uz[j] = Math.max(uz[j], gorunen(v, tur));
        });
      });
      uz.forEach(function (u, j) { S.genislik(j + 1, Math.min(255, Math.max(9, Math.round(u * 1.1 + 3)))); });
      S.filtre("A" + basR + ":" + H(kol.length) + (basR + Math.max(1, satirlar.length)));
    }
    // tanım: [[anahtar, başlık, grup]], bantlar: [[ilk anahtar, son anahtar, metin, grup]] → { c: harf, i: sütun no }
    function kolonlar(S, tanim, bantlar, yukseklik) {
      var c = {}, i = {};
      tanim.forEach(function (x, j) { c[x[0]] = H(j + 1); i[x[0]] = j + 1; S.yaz(BASLIK_SATIRI, j + 1, x[1], th(x[2])); S.genislik(j + 1, GENISLIK); });
      bantlar.forEach(function (b) {
        for (var j = i[b[0]]; j <= i[b[1]]; j++) if (tanim[j - 1][2] !== b[3]) throw new Error("Bant rengi başlıkla uyuşmuyor: " + b[2] + " / " + tanim[j - 1][1]);
      });
      bantlar.forEach(function (b) { for (var j = i[b[0]]; j <= i[b[1]]; j++) S.yaz(BANT_SATIRI, j, j === i[b[0]] ? b[2] : null, bantStil(b[3])); });
      if (bantlar.length) S.yukseklik(BANT_SATIRI, 25);
      S.yukseklik(BASLIK_SATIRI, BASLIK_YUKSEKLIK);
      baslikSatiri(S, S.ad, tanim.length);
      return { c: c, i: i, n: tanim.length };
    }
    // '{anahtar}' → sütun+satır, '{anahtar@p}' → bir önceki satır
    function sablon(c) {
      return function (t, r) { return t.replace(/\{(\w+)(@p)?\}/g, function (_, k, p) { if (!c[k]) throw new Error("Sütun yok: " + k); return c[k] + (p ? r - 1 : r); }); };
    }
    function aralik(sayfa, harf, r1, r2) { return q(sayfa) + "!$" + harf + "$" + r1 + ":$" + harf + "$" + Math.max(r1, r2); }
    function kurF(pb, tarih) { return "IF(" + pb + "=FPB,1,SUMIFS(Kur_Deger,Kur_PB," + pb + ",Kur_Tarih," + tarih + "))"; }
    var kurMap = {};
    s.kurlar.forEach(function (k) { kurMap[k.para_birimi + "|" + ts(k.tarih)] = k.kur; });
    function kurJs(pb, seri) { return pb === fpb ? 1 : n(kurMap[pb + "|" + seri]); }

    var S_KP = K.sayfa(AD.KP), S_OZ = K.sayfa(AD.OZ), S_SO = K.sayfa(AD.SO), S_DF = K.sayfa(AD.DF), S_HR = K.sayfa(AD.HR), S_HS = K.sayfa(AD.HS),
      S_OP = K.sayfa(AD.OP), S_KU = K.sayfa(AD.KU), S_PR = K.sayfa(AD.PR), S_MU = K.sayfa(AD.MU), S_UY = K.sayfa(AD.UY);

    /* ---------------- veri hazırlığı ---------------- */
    var hr = s.hareketler, olc = s.olcumler, sz = s.sozlesmeler;
    var szMap = {}; sz.forEach(function (x) { szMap[x.sozlesme_no] = x; });
    var girdi = {}; ((s.girdi && s.girdi.kiralamalar) || []).forEach(function (k) { girdi[k.sozlesme_no] = k; });
    var olcIdx = {}; olc.forEach(function (o, i) { olcIdx[o.sozlesme_no + "|" + o.olcum_no] = i; });
    var olaySatiri = {};
    hr.forEach(function (h, i) { var k = h.sozlesme_no + "|" + h.olcum_no; if (olaySatiri[k] == null) olaySatiri[k] = BAS + i; });
    var nH = BAS + hr.length - 1, nHS = BAS + olc.length - 1;

    // Ödeme Planı satırları
    var op = [], ptr = {};
    olc.forEach(function (o, i) {
      var onceki = o.olcum_no > 0 ? olc[i - 1] : null, gruplar = [];
      if (onceki) {
        // eski planda olay anında henüz ödenmemiş akışlar (aynı gün: yeni planda o gün ödeme varsa eskisi ödenmez)
        var b0 = olaySatiri[o.sozlesme_no + "|" + onceki.olcum_no], b1 = olaySatiri[o.sozlesme_no + "|" + o.olcum_no], odenen = {};
        for (var j = b0; j < b1; j++) { var pr = hr[j - BAS].plan_ref; if (pr && pr.olcum_no === onceki.olcum_no) odenen[pr.sira] = true; }
        gruplar.push([U.ONC, onceki.akislar.filter(function (a, k) { return !odenen[k] && a.tarih >= o.olcum_tarihi; }), onceki.oran, false]);
        gruplar.push([U.KIS, o.kisaltma || [], onceki.oran, false]);
      }
      gruplar.push([U.GUN0, o.gun0 || [], o.oran, false]);
      gruplar.push([U.OLC, o.akislar || [], o.oran, true]);
      gruplar.forEach(function (g) {
        g[1].forEach(function (a, k) {
          var r = BAS + op.length, gun = ts(a.tarih) - ts(o.olcum_tarihi);
          if (g[3]) ptr[o.sozlesme_no + "|" + o.olcum_no + "|" + k] = r;
          op.push({ no: i + 1, o: o, amac: g[0], a: a, oran: g[2], gun: gun, bd: bd(a.tutar, g[2], gun) });
        });
      });
    });
    var odendigi = {};
    hr.forEach(function (h, i) { if (h.plan_ref) odendigi[ptr[h.sozlesme_no + "|" + h.plan_ref.olcum_no + "|" + h.plan_ref.sira]] = BAS + i; });
    var nOP = BAS + op.length - 1;
    var opTop = {}; // no|amaç → {tutar, bd}
    op.forEach(function (x) { var k = x.no + "|" + x.amac, t = opTop[k] || (opTop[k] = { tutar: 0, bd: 0 }); t.tutar += x.a.tutar; t.bd += x.bd; });
    function opT(no, amac, alan) { var t = opTop[no + "|" + amac]; return t ? t[alan] : 0; }

    /* ===================== 7. Parametreler ===================== */
    sayfaBasi(S_PR);
    var PRM = [["Raporlayan İşletme", s.isletme || "", "metin", "Isletme"], ["Dönem Başı", DB, "tarih", "Donem_Basi"], ["Dönem Sonu", DS, "tarih", "Donem_Sonu"],
      ["Fonksiyonel Para Birimi", fpb, "metin", "FPB"], ["Ertelenmiş Vergi Oranı", vergi, "oran", "Ert_Vergi_Orani"]];
    duzTablo(S_PR, DUZ_BASLIK, [{ b: "Parametre", tur: "metin" }, { b: "Değer", tur: "metin", girdi: true, yatay: "right" }, { b: "Name Manager", tur: "metin" }],
      PRM.map(function (x) { return [x[0], x[1], x[3]]; }),
      function (i, j) { return j === 0 ? { ek: { kalin: true } } : j === 1 ? { tur: PRM[i][2] } : { ek: { renk: GRI } }; });
    PRM.forEach(function (x, k) { K.ad(x[3], q(AD.PR) + "!$B$" + (DUZ + k)); });
    baslikSatiri(S_PR, AD.PR, 3);
    var PARAM = { Isletme: s.isletme || "", Donem_Basi: DB, Donem_Sonu: DS, FPB: fpb, Ert_Vergi_Orani: vergi };

    /* ===================== 6. Kurlar ===================== */
    sayfaBasi(S_KU);
    // [H23] Kur (1 birim) = TCMB kuru / TCMB birimi (JPY ve IRR 100 birim için yayımlanır)
    duzTablo(S_KU, DUZ_BASLIK, [{ b: "Para Birimi", tur: "metin", girdi: true, yatay: "center" }, { b: "Tarih", tur: "tarih", girdi: true }, { b: "Kur (TL, 1 Birim)", tur: "kur", girdi: false },
      { b: "Kurun Alındığı Tarih", tur: "tarih", girdi: true }, { b: "TCMB Kuru (TL)", tur: "kur", girdi: true }, { b: "TCMB Birimi", tur: "tam", girdi: true }],
      s.kurlar.map(function (k, i) { var r = DUZ + i; return [k.para_birimi, ts(k.tarih), { f: "E" + r + "/F" + r, v: k.kur }, ts(k.kaynak_tarih), k.tcmb_kur, k.tcmb_birim]; }));
    baslikSatiri(S_KU, AD.KU, 6);
    var nK = DUZ + Math.max(0, s.kurlar.length - 1);
    K.ad("Kur_PB", aralik(AD.KU, "A", DUZ, nK)); K.ad("Kur_Tarih", aralik(AD.KU, "B", DUZ, nK)); K.ad("Kur_Deger", aralik(AD.KU, "C", DUZ, nK));

    /* ===================== 5. Ödeme Planı ===================== */
    sayfaBasi(S_OP, "ÖDEME PLANI – her ölçümde iskonto edilen ödemeler",
      "Veri katmanı: başka sayfaya bakmaz. Kaynak: şablonun D. Ödemeler sayfası (Kaynak Plan Versiyonu); satın alma, KDG ve fesih cezası ölçüm durumundan. " +
      "Değişikliklerde eski planın kalan ödemeleri eski oranla da listelenir (değişiklik öncesi yükümlülük = bunların BD'si).");
    var OK = kolonlar(S_OP, [["no", "Hesaplama No", "G"], ["sozno", "Sözleşme No.", "G"], ["kullanim", "Kullanım", "G"], ["tur", "Ödeme Türü", "G"],
      ["vers", "Kaynak Plan Versiyonu", "G"], ["tarih", "Ödeme Tarihi", "Y"], ["tutar", "Tutar (SPB)", "Y"], ["olc_tarih", "Ölçüm Tarihi", "Y"],
      ["oran", "İskonto Oranı", "Y"], ["gun", "Gün", "Y"], ["faktor", "İskonto Faktörü", "Y"], ["bd", "Bugünkü Değer (SPB)", "Y"],
      ["odendigi", "Ödendiği Hareketler Satırı", "X"]],
      [["no", "vers", "ÖLÇÜM VE KAYNAK", "G"], ["tarih", "bd", "ÖDEME VE BUGÜNKÜ DEĞER", "Y"], ["odendigi", "odendigi", "BAĞLANTI", "X"]]);
    S_OP.genislik(OK.i.kullanim, 40);
    var fo = sablon(OK.c);
    var opStil = [st.link(), hs("metin", true), hs("metin", true), hs("metin", true), hs("tam", true), hs("tarih", true), hs("num", true), hs("tarih", true),
      hs("oran", true), hs("tam", false), hs("faktor", false), hs("num", false), st.link()];
    op.forEach(function (x, k) {
      var r = BAS + k, od = odendigi[r];
      S_OP.satir(r, [x.no, x.o.sozlesme_no, x.amac, TUR_AD[x.a.tur] || x.a.tur, x.a.versiyon, ts(x.a.tarih), x.a.tutar, ts(x.o.olcum_tarihi), x.oran,
        { f: fo("{tarih}-{olc_tarih}", r), v: x.gun }, { f: fo("(1+{oran})^(-{gun}/365)", r), v: Math.pow(1 + x.oran, -x.gun / 365) },
        { f: fo("{tutar}*{faktor}", r), v: x.bd }, od || null], opStil);
      S_OP.kopru(r, OK.i.no, q(AD.HS) + "!A" + (BAS + x.no - 1));
      if (od) S_OP.kopru(r, OK.i.odendigi, q(AD.HR) + "!A" + od); else S_OP.stilVer(r, OK.i.odendigi, hs("tam", false));
    });
    if (op.length) {
      S_OP.filtre("A" + BASLIK_SATIRI + ":" + H(OK.n) + nOP);
      S_OP.kosullu("A" + BAS + ":" + H(OK.n) + nOP, "$" + OK.c.kullanim + BAS + "<>\"" + U.OLC + "\"", { dolgu: OLAY_DOLGU, kalin: true });
    }
    function oR(k) { return aralik(AD.OP, OK.c[k], BAS, nOP); }

    /* ===================== 4. Hesaplamalar ===================== */
    sayfaBasi(S_HS, "HESAPLAMALAR – başlangıç ölçümü ve her değişiklik / yeniden ölçüm",
      "Her satır bir ölçüm. Yalnızca Ödeme Planı, Kurlar, Parametreler ve kendi önceki satırını okur. Mavi: girdi ve kararlar · Siyah: formül. " +
      "Yalnızca o olay türünde anlamlı hücreler doludur.");
    var HK = kolonlar(S_HS, [
      ["no", "No", "G"], ["sozno", "Sözleşme No.", "G"], ["ad", "Sözleşme Adı", "G"], ["sinif", "Varlık Sınıfı", "G"], ["pb", "Para Birimi", "G"],
      ["ref", "Sözleşme Referansı (PDF)", "G"], ["olcum", "Ölçüm", "G"], ["tarih", "Ölçüm Tarihi", "G"], ["hr_satir", "Hareketler Satırı", "G"],
      ["bas", "Kiralama Başlangıcı", "O"], ["sure", "Kiralama Süresi (Ay)", "O"], ["bitis", "Kiralama Bitişi", "O"], ["oran", "İskonto Oranı", "O"],
      ["sure_karari", "Süre Kararı", "O"], ["am_bitis", "Amortisman Bitişi", "O"], ["am_esas", "Amortisman Esası", "O"], ["kur", "Ölçüm Tarihi Kuru", "O"],
      ["onc_yuk", "Öncesi: Kira Yükümlülüğü (SPB) = eski planın kalan ödemelerinin BD'si", "X"],
      ["onc_khv", "Öncesi: KHV = önceki ölçüm sonrası KHV × kalan gün / toplam gün", "X"], ["onc_bitis", "Öncesi: Kiralama Bitişi", "X"],
      ["gun0", "Başlangıç Günü Ödemesi (SPB)", "K"], ["pesin", "Önceden Ödenen Kira (SPB)", "K"],
      ["dogrudan", "Doğrudan Maliyet / İlave Doğrudan Maliyet (SPB)", "K"], ["tesvik", "Alınan Teşvik (SPB)", "K"],
      ["az_oran", "Kapsam Azalış Oranı", "X"], ["kis_bd", "Kısaltma: Kısalan Süredeki Eski Ödemelerin BD'si (eski oranla)", "X"],
      ["yuk_az", "Yükümlülük Azalışı (SPB)", "X"], ["khv_az_oran", "KHV Azalış Oranı", "X"], ["khv_az", "KHV Azalışı", "X"], ["fesih_bedeli", "Fesih Bedeli (SPB)", "X"],
      ["bd", "Ölçüme Giren Ödemelerin BD'si (SPB)", "Y"], ["yuk_olcum", "Yükümlülük: İlk Kayıt / Yeniden Ölçüm (SPB)", "Y"], ["asim", "16.39 Aşımı (kâra)", "K"],
      ["khv_olcum", "KHV: İlk Kayıt / Yeniden Ölçüm", "K"], ["kz", "Değişiklik Kâr (+) / Zarar (−)", "K"],
      ["son_yuk", "Sonrası: Kira Yükümlülüğü (SPB)", "Y"], ["son_khv", "Sonrası: KHV", "K"],
      ["r_tutar", "Restorasyon Tutarı (SPB)", "G"], ["r_tarih", "Restorasyon Tarihi", "G"], ["r_oran", "Restorasyon İskonto Oranı", "G"],
      ["r_bd", "Restorasyon BD – başlangıç (SPB)", "G"], ["kur_ds", "Dönem Sonu Kuru", "O"]],
      [["no", "hr_satir", "ÖLÇÜM", "G"], ["bas", "kur", "KARARLAR (girdiden)", "O"], ["onc_yuk", "onc_bitis", "DEĞİŞİKLİK ÖNCESİ", "X"],
        ["gun0", "tesvik", "KHV'YE GİREN DİĞER TUTARLAR", "K"], ["az_oran", "fesih_bedeli", "ADIM 1 – KAYIT DIŞI BIRAKMA (16.46a)", "X"],
        ["bd", "yuk_olcum", "ADIM 2 – YÜKÜMLÜLÜK ÖLÇÜMÜ", "Y"], ["asim", "kz", "ADIM 2 – KHV VE KÂR / ZARAR", "K"],
        ["son_yuk", "son_yuk", "SONRASI – YÜKÜMLÜLÜK", "Y"], ["son_khv", "son_khv", "SONRASI – KHV", "K"], ["r_tutar", "r_bd", "RESTORASYON KARŞILIĞI (ilk ölçüm; dönem hareketleri Hareketler'de)", "G"],
        ["kur_ds", "kur_ds", "KUR", "O"]]);
    var fh = sablon(HK.c);
    function hS(k) { return aralik(AD.HS, HK.c[k], BAS, nHS); }
    function sumOp(amac, kol) { return "SUMIFS(" + oR(kol || "bd") + "," + oR("no") + ",{no}," + oR("kullanim") + ",\"" + amac + "\")"; }
    function sureKarari(o) {
      var t;
      if (o.sure_tipi === "Süresiz") t = "Süresiz; makul kesin kullanım " + o.kullanim_karari + " ay";
      else if (o.erken_fesih === "Evet") t = "Sözleşme " + o.sozlesme_suresi + " ay; " + o.kullanim_karari + ". ayda fesih makul kesin";
      else t = "Sözleşme " + o.sozlesme_suresi + " ay";
      if (o.uzatma_karari) t += " + " + o.uzatma_karari + " ay kesin uzatma";
      return t + " → " + o.kiralama_suresi + " ay";
    }
    function amortEsasi(o) {
      if (o.olay === D.FESIH) return "Fesih – amortisman yok";
      if (!o.amortisman_bitisi) return "Amortisman yok (arsa)";
      if (o.mulkiyet_devri === "Evet") return "Mülkiyet devri – faydalı ömür " + o.faydali_omur + " ay";
      if (o.satinalma_bedeli) return "Satın alma opsiyonu – faydalı ömür " + o.faydali_omur + " ay";
      if (o.amortisman_bitisi < o.bitis) return "Faydalı ömür (" + o.faydali_omur + " ay) kiralama süresinden kısa";
      return "Kiralama süresi";
    }
    var hsDeg = []; // her ölçüm için JS değerleri (raporlar ve kontroller için)
    olc.forEach(function (o, i) {
      var r = BAS + i, no = o.sozlesme_no, g = girdi[no] || {}, ilk = o.olcum_no === 0, tip = o.olay;
      var fes = tip === D.FESIH, az = AZALAN.indexOf(tip) >= 0, p = ilk ? null : hsDeg[i - 1];
      var h = hr[olaySatiri[no + "|" + o.olcum_no] - BAS], v = { o: o };
      var tarih = ts(o.olcum_tarihi), bitis = ts(o.bitis), amBit = o.amortisman_bitisi ? ts(o.amortisman_bitisi) : null;
      v.kur = h.kur; v.bitis = bitis; v.tarih = tarih; v.amBit = amBit;
      for (var cc = 1; cc <= HK.n; cc++) S_HS.yaz(r, cc, null, hs("num", false)); // o olayda boş kalan hücreler de kenarlıklı
      function w(k, deger, stil) {
        if (deger && typeof deger === "object" && deger.f) deger = { f: fh(deger.f, r), v: deger.v };
        S_HS.yaz(r, HK.i[k], deger, stil || hs("num", false));
      }
      w("no", i + 1, hs("tam", false, { kalin: true, yatay: "center" }));
      w("sozno", no, hs("metin", true)); w("ad", ilk ? o.sozlesme_adi : null, hs("metin", true));
      w("sinif", o.varlik_sinifi, hs("metin", true)); w("pb", o.para_birimi, hs("metin", true));
      w("ref", ilk ? (o.sozlesme_ref || g.sozlesme_ref || null) : null, hs("metin", true));
      w("olcum", tip, hs("metin", true, { kalin: !ilk })); w("tarih", tarih, hs("tarih", true));
      var hrr = olaySatiri[no + "|" + o.olcum_no];
      w("hr_satir", hrr, st.link()); S_HS.kopru(r, HK.i.hr_satir, q(AD.HR) + "!A" + hrr);
      w("bas", ts(o.baslangic), hs("tarih", true)); w("sure", o.kiralama_suresi, hs("tam", true));
      w("bitis", { f: "EDATE({bas},{sure})-1", v: bitis }, hs("tarih", false)); w("oran", o.oran, hs("oran", true));
      w("sure_karari", fes ? "Sözleşme feshedildi" : sureKarari(o), hs("metin", true));
      w("am_bitis", amBit, hs("tarih", true)); w("am_esas", amortEsasi(o), hs("metin", true));
      w("kur", { f: kurF("{pb}", "{tarih}"), v: v.kur }, hs("kur", false));
      if (ilk) { v.onc_yuk = 0; v.onc_khv = 0; }
      else {
        v.onc_yuk = opT(i + 1, U.ONC, "bd");
        v.onc_khv = p.amBit == null ? p.son_khv : p.son_khv * Math.max(0, (p.amBit - tarih + 1) / (p.amBit - p.tarih + 1));
        w("onc_yuk", { f: sumOp(U.ONC), v: v.onc_yuk });
        w("onc_khv", { f: "IF(N({am_bitis@p})=0,{son_khv@p},{son_khv@p}*MAX(0,({am_bitis@p}-{tarih}+1)/({am_bitis@p}-{tarih@p}+1)))", v: v.onc_khv });
        w("onc_bitis", { f: "{bitis@p}", v: p.bitis }, hs("tarih", false));
      }
      v.gun0 = ilk ? opT(i + 1, U.GUN0, "tutar") : 0;
      v.pesin = ilk ? n(o.pesin) : 0; v.dogrudan = n(o.dogrudan); v.tesvik = ilk ? n(o.tesvik) : 0;
      if (ilk) w("gun0", { f: sumOp(U.GUN0, "tutar"), v: v.gun0 });
      w("pesin", ilk && o.pesin ? o.pesin : null, hs("num", true)); w("dogrudan", o.dogrudan || null, hs("num", true));
      w("tesvik", ilk && o.tesvik ? o.tesvik : null, hs("num", true));
      // Adım 1
      v.yuk_az = 0; v.khv_az = 0; v.kis_bd = 0;
      if (tip === D.AZALIS) w("az_oran", o.azalis_orani, hs("oran", true));
      if (tip === D.KISALTMA) { v.kis_bd = opT(i + 1, U.KIS, "bd"); w("kis_bd", { f: sumOp(U.KIS), v: v.kis_bd }); }
      if (az) {
        v.yuk_az = fes ? v.onc_yuk : tip === D.AZALIS ? v.onc_yuk * o.azalis_orani : v.onc_yuk - v.kis_bd;
        v.khv_az_oran = fes ? 1 : tip === D.AZALIS ? o.azalis_orani : Math.max(0, Math.min(1, (p.bitis - bitis) / (p.bitis + 1 - tarih)));
        v.khv_az = (v.onc_khv + v.dogrudan * v.kur) * v.khv_az_oran;
        w("yuk_az", { f: fes ? "{onc_yuk}" : tip === D.AZALIS ? "{onc_yuk}*{az_oran}" : "{onc_yuk}-{kis_bd}", v: v.yuk_az });
        w("khv_az_oran", fes ? 1 : { f: tip === D.AZALIS ? "{az_oran}" : "MAX(0,MIN(1,({onc_bitis}-{bitis})/({onc_bitis}+1-{tarih})))", v: v.khv_az_oran }, hs("oran", fes));
        w("khv_az", { f: "({onc_khv}+N({dogrudan})*{kur})*{khv_az_oran}", v: v.khv_az });
      }
      if (fes) w("fesih_bedeli", o.fesih_bedeli || null, hs("num", true));
      // Restorasyon (KHV ilk kaydına girer; yalnızca başlangıç satırında)
      // Restorasyon: burada yalnızca ilk ölçüm (KHV'ye giren BD). Faiz, kur farkı ve bakiye Hareketler'de ay ay,
      // o ayın kuruyla işlenir (TMS 21.21-22; motorla aynı yol).
      v.r_bd = 0;
      if (ilk && o.restorasyon_tutari) {
        var bas = ts(o.baslangic), Pg = ts(o.restorasyon_tarihi), Pr = o.restorasyon_iskonto;
        v.r_bd = o.restorasyon_tutari / Math.pow(1 + Pr, (Pg - bas) / 365);
        w("r_tutar", o.restorasyon_tutari, hs("num", true)); w("r_tarih", Pg, hs("tarih", true)); w("r_oran", Pr, hs("oran", true));
        w("r_bd", { f: "{r_tutar}/(1+{r_oran})^(({r_tarih}-{bas})/365)", v: v.r_bd });
      } else w("r_bd", 0);
      if (ilk) { v.kur_ds = kurJs(o.para_birimi, DS); w("kur_ds", { f: kurF("{pb}", "Donem_Sonu"), v: v.kur_ds }, hs("kur", false)); }
      // Adım 2
      v.bd = fes ? 0 : opT(i + 1, U.OLC, "bd");
      if (!fes) w("bd", { f: sumOp(U.OLC), v: v.bd });
      var kalin = hs("num", false, { kalin: true });
      if (ilk) {
        v.yuk_olcum = v.bd; v.khv_olcum = (v.bd + v.gun0 + v.pesin + v.dogrudan - v.tesvik + v.r_bd) * v.kur; v.kz = 0;
        v.son_yuk = v.yuk_olcum; v.son_khv = v.khv_olcum;
        w("yuk_olcum", { f: "{bd}", v: v.yuk_olcum }, kalin);
        w("khv_olcum", { f: "({bd}+{gun0}+N({pesin})+N({dogrudan})-N({tesvik})+{r_bd})*{kur}", v: v.khv_olcum }, kalin);
        w("son_yuk", { f: "{yuk_olcum}", v: v.son_yuk }); w("son_khv", { f: "{khv_olcum}", v: v.son_khv });
      } else if (fes) {
        v.yuk_olcum = 0; v.khv_olcum = 0;
        v.kz = v.yuk_az * v.kur - v.khv_az - n(o.fesih_bedeli) * v.kur;
        v.son_yuk = v.onc_yuk - v.yuk_az; v.son_khv = v.onc_khv - v.khv_az;
        w("kz", { f: "{yuk_az}*{kur}-{khv_az}-N({fesih_bedeli})*{kur}", v: v.kz }, kalin);
        w("son_yuk", { f: "{onc_yuk}-{yuk_az}", v: v.son_yuk }); w("son_khv", { f: "{onc_khv}-{khv_az}", v: v.son_khv });
      } else {
        v.yuk_olcum = v.bd - (v.onc_yuk - v.yuk_az);
        v.asim = Math.max(0, -(v.onc_khv + v.dogrudan * v.kur - v.khv_az + v.yuk_olcum * v.kur));
        v.khv_olcum = v.dogrudan * v.kur + v.yuk_olcum * v.kur + v.asim;
        v.kz = (az ? v.yuk_az * v.kur - v.khv_az : 0) + v.asim;
        v.son_yuk = v.onc_yuk - v.yuk_az + v.yuk_olcum; v.son_khv = v.onc_khv - v.khv_az + v.khv_olcum;
        w("yuk_olcum", { f: "{bd}-({onc_yuk}-N({yuk_az}))", v: v.yuk_olcum }, kalin);
        w("asim", { f: "MAX(0,-({onc_khv}+N({dogrudan})*{kur}-N({khv_az})+{yuk_olcum}*{kur}))", v: v.asim });
        w("khv_olcum", { f: "N({dogrudan})*{kur}+{yuk_olcum}*{kur}+{asim}", v: v.khv_olcum }, kalin);
        w("kz", { f: az ? "N({yuk_az})*{kur}-N({khv_az})+{asim}" : "{asim}", v: v.kz }, kalin);
        w("son_yuk", { f: "{onc_yuk}-N({yuk_az})+{yuk_olcum}", v: v.son_yuk }); w("son_khv", { f: "{onc_khv}-N({khv_az})+{khv_olcum}", v: v.son_khv });
      }
      // Yazıcı kontrolü: formül zinciri motorun olay satırını vermeli
      var bek = [["Yükümlülük öncesi", v.onc_yuk, ilk ? 0 : h.yuk_acilis + h.yuk_faiz], ["KHV öncesi", v.onc_khv, ilk ? 0 : h.khv_acilis - h.khv_amortisman],
        ["Yükümlülük ölçümü", v.yuk_olcum, ilk ? h.yuk_ilk : h.yuk_yeniden_olcum], ["Yükümlülük azalışı", v.yuk_az, h.yuk_azalis],
        ["KHV ölçümü", v.khv_olcum, ilk ? h.khv_ilk : h.khv_yeniden_olcum], ["KHV azalışı", v.khv_az, h.khv_azalis], ["Kâr/zarar", v.kz, h.kz],
        ["Sonrası yükümlülük", v.son_yuk, h.yuk_kapanis], ["Sonrası KHV", v.son_khv, h.khv_kapanis]];
      bek.forEach(function (b) {
        if (Math.abs(n(b[1]) - n(b[2])) > 0.01) yaziciHatasi("Hesaplamalar satır " + (i + 1) + " (" + tip + ", " + o.olcum_tarihi + "): " + b[0] + " " + n(b[1]).toFixed(2) + ", motor " + n(b[2]).toFixed(2), no);
      });
      hsDeg.push(v);
    });
    if (olc.length) {
      S_HS.filtre("A" + BASLIK_SATIRI + ":" + H(HK.n) + nHS);
      S_HS.kosullu("A" + BAS + ":" + H(HK.n) + nHS, "$" + HK.c.olcum + BAS + "<>\"Başlangıç\"", { dolgu: OLAY_DOLGU, kalin: true });
    }

    /* ===================== 3. Hareketler ===================== */
    sayfaBasi(S_HR, "HAREKETLER – her sözleşme başlangıçtan kiralama sonuna",
      "Rutin satırlar topla-çıkar: Gün tarihlerden, Faiz = Açılış × ((1+Oran)^(Gün/365) − 1), Amortisman = Açılış × Gün / Kalan Gün. " +
      "Ödeme → Ödeme Planı; oran, amortisman bitişi ve olay tutarları → Hesaplamalar (Hesaplama No); kur → Kurlar. Önceki/sonraki dönem satırları gruplu (+).", YESIL);
    var HC = kolonlar(S_HR, [
      ["sozno", "Sözleşme No.", "G"], ["sinif", "Varlık Sınıfı", "G"], ["pb", "Para Birimi", "G"], ["tarih", "Tarih", "G"], ["olay", "Olay", "G"],
      ["donem", "Dönem", "G"], ["bakiye", "Bakiye", "G"], ["hno", "Hesaplama No (geçerli ölçüm)", "G"], ["gun", "Gün", "G"],
      ["oran", "Faiz Oranı (önceki satırın ölçümü)", "G"], ["kur", "Kur", "G"], ["kalan", "Amortisman Bitişine Kalan Gün", "G"],
      ["y_ac", "Açılış", "Y"], ["y_ilk", "İlk Kayıt", "Y"], ["y_faiz", "Faiz", "Y"], ["y_ode", "Ödeme", "Y"], ["y_yo", "Yeniden Ölçüm", "Y"],
      ["y_az", "Azalış / Fesih", "Y"], ["y_kap", "Kapanış", "Y"], ["f_kap", "Kapanış (" + fpb + ")", "Y"], ["f_kf", "Kur Farkı (" + fpb + ")", "Y"],
      ["k_ac", "Açılış", "K"], ["k_ilk", "İlk Kayıt", "K"], ["k_am", "Amortisman", "K"], ["k_yo", "Yeniden Ölçüm", "K"], ["k_az", "Azalış / Fesih", "K"],
      ["k_tr", "MDV'ye Transfer (mülkiyet devri)", "K"], ["k_kap", "Kapanış", "K"], ["kz", "Değişiklik Kâr (+) / Zarar (−)", "K"],
      ["b_ac", "Açılış", "K"], ["b_kapanan", "Kapanan (azalış, fesih, kiralama sonu, transfer)", "K"], ["b_kap", "Kapanış", "K"],
      ["rs_ac", "Açılış (SPB)", "G"], ["rs_ilk", "İlk Kayıt (SPB)", "G"], ["rs_faiz", "Faiz (SPB)", "G"], ["rs_kap", "Kapanış (SPB)", "G"],
      ["rf_kap", "Kapanış (" + fpb + ")", "G"], ["rf_kf", "Kur Farkı (" + fpb + ")", "G"],
      ["kontrol", "Kontrol: Öncesi Bakiye − Hesaplamalar", "X"]],
      [["sozno", "kalan", "SATIR BİLGİLERİ", "G"], ["y_ac", "y_kap", "KİRA YÜKÜMLÜLÜĞÜ (sözleşme para birimi)", "Y"],
        ["f_kap", "f_kf", "KİRA YÜKÜMLÜLÜĞÜ (" + fpb + ")", "Y"], ["k_ac", "kz", "KULLANIM HAKKI VARLIĞI – NET (" + fpb + ")", "K"],
        ["b_ac", "b_kap", "KHV BİRİKMİŞ AMORTİSMANI (" + fpb + ")", "K"], ["rs_ac", "rf_kf", "RESTORASYON KARŞILIĞI", "G"], ["kontrol", "kontrol", "KONTROL", "X"]]);
    S_HR.genislik(HC.i.olay, 34);
    var fx = sablon(HC.c);
    function hR(k) { return aralik(AD.HR, HC.c[k], BAS, nH); }
    function hsHucre(k, r) { return q(AD.HS) + "!$" + HK.c[k] + "$" + r; }
    // Gün sonu olayları (ay sonu, süre sonunda mülkiyet devri) günün sonunda işlenir: an = tarih + 1
    var GSO = R.TFRS16.OLAY_DEVIR_GUN_SONU;
    function gunSonu(olay) { return olay === "Ay sonu" || olay === GSO; }
    var AN = '({tarih}+({olay}="Ay sonu")+({olay}="' + GSO + '"))', ANP = '({tarih@p}+({olay@p}="Ay sonu")+({olay@p}="' + GSO + '"))';
    var hrDeg = []; // raporların önbellek değerleri için satır özetleri
    var kontrolMax = 0;
    var sm = { num: hs("num", false), numK: hs("num", false, { kalin: true }), metinM: hs("metin", true), tarihM: hs("tarih", true), tamM: hs("tam", true),
      tam: hs("tam", false), oran: hs("oran", false), kur: hs("kur", false), metin: hs("metin", false), numM: hs("num", true), olayK: hs("metin", true, { kalin: true }),
      kontrol: hs("iki", false, { renk: GRI }), hnoLink: st.link("tam") };
    hr.forEach(function (h, i) {
      var r = BAS + i, no = h.sozlesme_no, yeni = i === 0 || hr[i - 1].sozlesme_no !== no;
      var hi = olcIdx[no + "|" + h.olcum_no], hno = hi + 1, hsR = BAS + hi;
      var olayMi = olaySatiri[no + "|" + h.olcum_no] === r, basMi = olayMi && h.olay === "Başlangıç", deg = olayMi && !basMi;
      var tarih = ts(h.tarih), donem = tarih < DB ? "Önceki" : tarih > DS ? "Sonraki" : "Cari";
      var an = tarih + (gunSonu(h.olay) ? 1 : 0), onc = yeni ? null : hr[i - 1];
      var anP = onc ? ts(onc.tarih) + (gunSonu(onc.olay) ? 1 : 0) : 0;
      var hnoP = onc ? olcIdx[no + "|" + onc.olcum_no] + 1 : hno;
      var amP = olc[hnoP - 1].amortisman_bitisi;
      var kalan = yeni || !amP ? 0 : ts(amP) + 1 - anP;
      var bakiye = h.isaret_ds ? "Dönem Sonu" : h.isaret_db ? "Dönem Başı" : null;
      var szs = szMap[no] || {};
      function F(t, v) { return { f: fx(t, r), v: v }; }
      var ptrR = h.plan_ref ? ptr[no + "|" + h.plan_ref.olcum_no + "|" + h.plan_ref.sira] : null;
      var azMi = deg && AZALAN.indexOf(h.olay) >= 0, yoMi = deg && h.olay !== D.FESIH;
      var trMi = h.kapanis_kaydi === "transfer", bitMi = h.kapanis_kaydi === "bitis";
      var hsR0 = BAS + olcIdx[no + "|0"], rVar = !!olc[olcIdx[no + "|0"]].restorasyon_tutari;
      var kontrolV = null;
      if (deg) {
        var hv = hsDeg[hi];
        kontrolV = Math.abs(h.yuk_acilis + h.yuk_faiz - hv.onc_yuk) + Math.abs(h.khv_acilis - h.khv_amortisman - hv.onc_khv);
        kontrolMax = Math.max(kontrolMax, kontrolV);
      }
      var degerler = [no, szs.varlik_sinifi || "", szs.para_birimi || "", tarih, h.olay,
        F('IF({tarih}<Donem_Basi,"Önceki",IF({tarih}>Donem_Sonu,"Sonraki","Cari"))', donem), bakiye, hno,
        yeni ? 0 : F(AN + "-" + ANP, an - anP),
        { f: "INDEX(" + hS("oran") + "," + (yeni ? fx("{hno}", r) : fx("{hno@p}", r)) + ")", v: olc[hnoP - 1].oran },
        F(kurF("{pb}", "{tarih}"), h.kur),
        yeni ? 0 : { f: fx("IF(N(INDEX(" + hS("am_bitis") + ",{hno@p}))=0,0,INDEX(" + hS("am_bitis") + ",{hno@p})+1-" + ANP + ")", r), v: kalan },
        yeni ? 0 : F("{y_kap@p}", h.yuk_acilis),
        basMi ? { f: hsHucre("yuk_olcum", hsR), v: h.yuk_ilk } : null,
        F("{y_ac}*((1+{oran})^({gun}/365)-1)", h.yuk_faiz),
        ptrR ? { f: q(AD.OP) + "!$" + OK.c.tutar + "$" + ptrR, v: h.yuk_odeme } : null,
        yoMi ? { f: hsHucre("yuk_olcum", hsR), v: h.yuk_yeniden_olcum } : null,
        azMi ? { f: hsHucre("yuk_az", hsR), v: h.yuk_azalis } : null,
        F("{y_ac}+{y_ilk}+{y_faiz}-{y_ode}+{y_yo}-{y_az}", h.yuk_kapanis),
        F("{y_kap}*{kur}", h.yukf_kapanis),
        F("{f_kap}-" + (yeni ? "" : "({f_kap@p}+") + "({y_ilk}+{y_faiz}-{y_ode}+{y_yo}-{y_az})*{kur}" + (yeni ? "" : ")"), h.yukf_kur_farki),
        yeni ? 0 : F("{k_kap@p}", h.khv_acilis),
        basMi ? { f: hsHucre("khv_olcum", hsR), v: h.khv_ilk } : null,
        F("IF({kalan}<=0,0,{k_ac}*MIN({gun},{kalan})/{kalan})", h.khv_amortisman),
        yoMi ? { f: hsHucre("khv_olcum", hsR), v: h.khv_yeniden_olcum } : null,
        azMi ? { f: hsHucre("khv_az", hsR), v: h.khv_azalis } : null,
        trMi ? F("{k_ac}-{k_am}", h.khv_transfer) : null,
        F("{k_ac}+{k_ilk}-{k_am}+{k_yo}-{k_az}-{k_tr}", h.khv_kapanis),
        deg ? { f: hsHucre("kz", hsR), v: h.kz } : null,
        // [H24] birikmiş amortisman: azalışta KHV ile aynı oranda, fesih / kiralama sonu / transferde tamamı kapanır
        yeni ? 0 : F("{b_kap@p}", h.ba_acilis),
        azMi ? F("({b_ac}+{k_am})*" + hsHucre("khv_az_oran", hsR), h.ba_azalis) : (trMi || bitMi) ? F("{b_ac}+{k_am}", h.ba_azalis) : null,
        F("{b_ac}+{k_am}-{b_kapanan}", h.ba_kapanis),
        // Restorasyon karşılığı [H15]: tarihine kadar faiz işler (yükümlülükle aynı zaman modeli), her satır kendi kuruyla
        !rVar ? null : yeni ? 0 : F("{rs_kap@p}", h.rest_s_acilis),
        rVar && basMi ? { f: hsHucre("r_bd", hsR), v: h.rest_s_ilk } : null,
        !rVar ? null : yeni ? 0 : F("IF(" + ANP + "<" + hsHucre("r_tarih", hsR0) + ",{rs_ac}*((1+" + hsHucre("r_oran", hsR0) + ")^((MIN(" + AN + "," + hsHucre("r_tarih", hsR0) + ")-" + ANP + ")/365)-1),0)", h.rest_s_faiz),
        !rVar ? null : F("{rs_ac}+{rs_ilk}+{rs_faiz}", h.rest_s_kapanis),
        !rVar ? null : F("{rs_kap}*{kur}", h.rest_kapanis),
        !rVar ? null : F("{rf_kap}-(" + (yeni ? "" : "{rf_kap@p}+") + "({rs_ilk}+{rs_faiz})*{kur})", h.rest_kur_farki),
        deg ? F("ABS({y_ac}+{y_faiz}-" + hsHucre("onc_yuk", hsR) + ")+ABS({k_ac}-{k_am}-" + hsHucre("onc_khv", hsR) + ")", kontrolV) : null];
      var stiller = [sm.metinM, sm.metinM, sm.metinM, sm.tarihM, deg ? sm.olayK : sm.metinM, sm.metin, sm.metinM, sm.hnoLink,
        yeni ? sm.tamM : sm.tam, sm.oran, sm.kur, yeni ? sm.tamM : sm.tam, yeni ? sm.numM : sm.num, sm.num, sm.num, sm.num, sm.num, sm.num, sm.numK, sm.num, sm.num,
        yeni ? sm.numM : sm.num, sm.num, sm.num, sm.num, sm.num, sm.num, sm.numK, sm.num,
        yeni ? sm.numM : sm.num, sm.num, sm.numK,
        yeni ? sm.numM : sm.num, sm.num, sm.num, sm.numK, sm.numK, sm.num, sm.kontrol];
      S_HR.satir(r, degerler, stiller);
      S_HR.kopru(r, HC.i.hno, q(AD.HS) + "!A" + hsR); // her satır geçerli ölçümün Hesaplamalar satırına gider
      hrDeg.push({ no: no, sinif: szs.varlik_sinifi, donem: donem, bakiye: bakiye, tarih: tarih, kur: h.kur, h: h });
    });
    if (hr.length) {
      S_HR.filtre("A" + BASLIK_SATIRI + ":" + H(HC.n) + nH);
      S_HR.kosullu("A" + BAS + ":" + H(HC.n) + nH, "AND(ISNUMBER($" + HC.c.kontrol + BAS + "),$" + HC.c.olay + BAS + "<>\"Başlangıç\")", { dolgu: OLAY_DOLGU, kalin: true });
      S_HR.kosullu(HC.c.kontrol + BAS + ":" + HC.c.kontrol + nH, "AND(ISNUMBER(" + HC.c.kontrol + BAS + ")," + HC.c.kontrol + BAS + ">=0.01)", { dolgu: "FFFFC7CE", renk: "FF9C0006" });
    }
    if (kontrolMax >= 0.01) yaziciHatasi("Değişiklik öncesi bakiye: Hareketler (ileri yürütme) ile Hesaplamalar (BD) arasında en fazla " + kontrolMax.toFixed(2) + " fark var.");

    /* ===================== 9. Muaf Sözleşmeler =====================
       Dönem gideri = (toplam ödeme + fesih cezası − alınan teşvik), kiralama süresine gün bazında doğrusal yayılır [H18]. */
    sayfaBasi(S_MU);
    var MK = [["sozlesme_no", "Sözleşme No.", "metin"], ["sozlesme_adi", "Sözleşme Adı", "metin"], ["varlik_sinifi", "Varlık Sınıfı", "metin"], ["para_birimi", "Para Birimi", "metin"],
      ["muafiyet_turu", "Muafiyet Türü", "metin"], ["baslangic", "Başlangıç", "tarih"], ["bitis", "Bitiş", "tarih"], ["toplam_odeme", "Toplam Ödeme (SPB)", "num"],
      ["fesih_cezasi", "Fesih Cezası (SPB)", "num"], ["tesvik", "Alınan Teşvik (SPB)", "num"], ["donem_gideri_spb", "Dönem Gideri (SPB)", "num"], ["donem_gideri", "Dönem Gideri (" + fpb + ")", "num"]];
    duzTablo(S_MU, DUZ_BASLIK, MK.map(function (x) { return { b: x[1], tur: x[2], girdi: true, yatay: x[0] === "para_birimi" ? "center" : undefined }; }),
      s.muaf.map(function (m) { return MK.map(function (x) { return x[2] === "tarih" ? ts(m[x[0]]) : m[x[0]]; }); }));
    for (var mj = 4; mj <= MK.length; mj++) S_MU.genislik(mj, GENISLIK);
    baslikSatiri(S_MU, AD.MU, MK.length);
    var nM = DUZ + Math.max(0, s.muaf.length - 1);
    K.ad("Muaf_Gider", aralik(AD.MU, H(MK.length), DUZ, nM)); // son sütun: Dönem Gideri (FPB)
    K.ad("Muaf_Tur", aralik(AD.MU, "E", DUZ, nM)); // Muafiyet Türü
    var muafGider = topla(s.muaf, function (m) { return m.donem_gideri; });
    var muafKisa = topla(s.muaf.filter(function (m) { return m.muafiyet_turu === "Kısa vadeli"; }), function (m) { return m.donem_gideri; });
    var muafDusuk = topla(s.muaf.filter(function (m) { return m.muafiyet_turu === "Düşük değerli"; }), function (m) { return m.donem_gideri; });

    /* ===================== 2. TFRS Defter ===================== */
    // Tutarlar Hareketler hücrelerine bağlı (sözleşme para birimindeki tutar × kur); dengeleyen kalem diğer kalemlerden hesaplanır.
    // Başlangıç ek kalemleri (gün 0 ödemesi, doğrudan maliyet, peşin ödeme, teşvik) ve fesih bedeli değer olarak (mavi) gelir.
    // Muaf sözleşmeler deftere girmez.
    sayfaBasi(S_DF);
    var DF_BAS = 3, DF_VERI = DF_BAS + 1; // 2. satır: toplamlar ve kontrol, 3. satır: başlıklar
    var GK = { c: { borc: "F", alacak: "G" }, i: { borc: 6, alacak: 7, kaynak: 9 } };
    var ALAN = { yukf_ilk: "y_ilk", yukf_faiz: "y_faiz", yukf_odeme: "y_ode", yukf_yeniden_olcum: "y_yo", yukf_azalis: "y_az",
      rest_ilk: "rs_ilk", rest_faiz: "rs_faiz" };
    var ALAN_FPB = { yukf_kur_farki: "f_kf", khv_ilk: "k_ilk", khv_amortisman: "k_am", khv_yeniden_olcum: "k_yo", khv_azalis: "k_az", kz: "kz",
      khv_transfer: "k_tr", ba_azalis: "b_kapanan", rest_kur_farki: "rf_kf" };
    function terim(t, hrr) {
      var a = q(AD.HR) + "!";
      if (ALAN[t[0]]) return a + HC.c[ALAN[t[0]]] + hrr + "*" + a + HC.c.kur + hrr;
      if (ALAN_FPB[t[0]]) return a + HC.c[ALAN_FPB[t[0]]] + hrr;
      return null;
    }
    var kayitlar = {};
    s.gl.forEach(function (g, i) { (kayitlar[g.kayit_no] = kayitlar[g.kayit_no] || []).push({ r: DF_VERI + i, g: g }); });
    var kayitKaynak = {};
    s.gl.forEach(function (g) { if (g.kaynak) kayitKaynak[g.kayit_no] = BAS + g.kaynak.satir; });
    var topB = 0, topA = 0, glDeger = [], glSatir = [];
    s.gl.forEach(function (g, i) {
      var b = g.borc, a = g.alacak, fB = b, fA = a, deger = true;
      if (g.kaynak) {
        var hrr = BAS + g.kaynak.satir, parcalar = g.kaynak.terimler.map(function (t) { var x = terim(t, hrr); return x == null ? null : (t[1] < 0 ? "-" : "+") + x; });
        if (parcalar.every(function (x) { return x != null; })) {
          var f = "ROUND(" + parcalar.join("").replace(/^\+/, "") + ",2)";
          if (b != null) fB = { f: f, v: b }; else fA = { f: f, v: a };
          deger = false;
        }
      } else if (g.denge) {
        var dig = kayitlar[g.kayit_no].filter(function (x) { return x.g !== g; });
        var bc = dig.filter(function (x) { return x.g.borc != null; }).map(function (x) { return "F" + x.r; });
        var ac = dig.filter(function (x) { return x.g.alacak != null; }).map(function (x) { return "G" + x.r; });
        var ifade = b != null ? (ac.join("+") || "0") + (bc.length ? "-" + bc.join("-") : "") : (bc.join("+") || "0") + (ac.length ? "-" + ac.join("-") : "");
        if (b != null) fB = { f: "ROUND(" + ifade + ",2)", v: b }; else fA = { f: "ROUND(" + ifade + ",2)", v: a };
        deger = false;
      }
      topB += b || 0; topA += a || 0;
      glDeger.push(deger);
      glSatir.push([g.kayit_no, ts(g.tarih), g.sozlesme_no, g.olay, g.hesap, fB, fA, g.aciklama, kayitKaynak[g.kayit_no] || null]);
    });
    var linkEk = { renk: KIRMIZI, alticizili: true, yatay: "center", kalin: true };
    duzTablo(S_DF, DF_BAS, [{ b: "Kayıt No", tur: "tam", girdi: true, yatay: "center" }, { b: "Tarih", tur: "tarih", girdi: true }, { b: "Sözleşme No.", tur: "metin", girdi: true },
      { b: "Olay", tur: "metin", girdi: true }, { b: "Hesap", tur: "metin", girdi: true }, { b: "Borç", tur: "num" }, { b: "Alacak", tur: "num" },
      { b: "Açıklama", tur: "metin", girdi: true }, { b: "Kaynak (Hareketler Satırı)", tur: "tam", yatay: "center" }], glSatir,
      function (i, j, v) {
        if ((j === 5 || j === 6) && glDeger[i]) return { girdi: true };
        if (j === 8 && v) return { ek: linkEk };
      });
    glSatir.forEach(function (x, i) { if (x[8]) S_DF.kopru(DF_VERI + i, 9, q(AD.HR) + "!A" + x[8]); });
    var nG = DF_VERI + Math.max(0, s.gl.length - 1), rGT = DF_BAS - 1;
    var GRI_ZEMIN = "FFF2F2F2", topStil = hs("num", false, { kalin: true, kenar: false, dikey: "center", dolgu: GRI_ZEMIN });
    for (var dc = 1; dc <= 9; dc++) S_DF.yaz(rGT, dc, null, hs("metin", false, { dolgu: GRI_ZEMIN, kenar: false }));
    S_DF.yaz(rGT, 5, "Toplam", hs("metin", false, { kalin: true, yatay: "right", dikey: "center", dolgu: GRI_ZEMIN, kenar: false }))
      .yaz(rGT, 6, { f: "SUM(F" + DF_VERI + ":F" + nG + ")", v: topB }, topStil)
      .yaz(rGT, 7, { f: "SUM(G" + DF_VERI + ":G" + nG + ")", v: topA }, topStil)
      .yaz(rGT, 8, { f: "IF(ABS(F" + rGT + "-G" + rGT + ")<0.01,\"Tamam\",\"Kontrol et (fark \"&FIXED(F" + rGT + "-G" + rGT + ",2)&\")\")",
        v: Math.abs(topB - topA) < 0.01 ? "Tamam" : "Kontrol et (fark " + (topB - topA).toFixed(2) + ")" }, hs("metin", false, { kalin: true, kenar: false, dikey: "center", dolgu: GRI_ZEMIN }));
    S_DF.kosullu("H" + rGT, "H" + rGT + "=\"Tamam\"", { dolgu: "FFC6EFCE", renk: "FF006100" });
    S_DF.kosullu("H" + rGT, "LEFT(H" + rGT + ",10)=\"Kontrol et\"", { dolgu: "FFFFC7CE", renk: "FF9C0006" });
    baslikSatiri(S_DF, AD.DF, 9);

    /* ---------------- rapor değerleri (önbellek) ---------------- */
    var dsKur = {}; olc.forEach(function (o, i) { if (o.olcum_no === 0) dsKur[o.sozlesme_no] = hsDeg[i].kur_ds; });
    function hrTop(fn, kosul) { return topla(hrDeg.filter(kosul), fn); }
    // Kısa vadeli kısım [H20]: dönem sonundan sonraki 12 ay içindeki ödemelerin dönem sonuna iskonto edilmiş değeri
    var Y12 = ts(aySonuIso(s.donem.son, 12));
    function kisaVade(x) { return x.tarih > DS && x.tarih <= Y12 && x.h.yuk_odeme; }
    function kisaBd(x) { return x.h.yuk_odeme * Math.pow(1 + x.h.oran, -(x.tarih - DS - 1) / 365); }
    var KISA_F = "(" + hR("tarih") + ">Donem_Sonu)*(" + hR("tarih") + "<=EOMONTH(Donem_Sonu,12))*" + hR("y_ode") + "*(1+" + hR("oran") + ")^(-(" + hR("tarih") + "-Donem_Sonu-1)/365)";
    function cari(x) { return x.donem === "Cari"; }
    function bk(b) { return function (x) { return x.bakiye === b; }; }
    function ve(a, b) { return function (x) { return a(x) && b(x); }; }
    var hsTop = function (k) { return topla(hsDeg, function (v) { return v[k]; }); };

    /* ---------- rapor sayfaları: içerik A sütunundan başlar ----------
       Rapor kodu tasarım düzenindeki sütun numaralarıyla (B'den başlayarak) yazılır; solaKaydir bunları ve
       formüllerdeki bu iki sayfaya ait başvuruları bir sütun sola taşır. Diğer sayfalara başvurular değişmez. */
    var RAPOR_SAYFALARI = [q(AD.OZ), q(AD.SO)];
    function harfKaydir(dolar, harf) {
      var n = 0; for (var i = 0; i < harf.length; i++) n = n * 26 + harf.charCodeAt(i) - 64;
      if (n < 2) throw new Error("Rapor sayfasında A sütununa başvuru kaydırılamaz");
      return dolar + H(n - 1);
    }
    function refKaydir(m, d1, h1, d2, r1) { return harfKaydir(d1, h1) + d2 + r1; }
    function kaydirFormul(f) {
      var korunan = [];
      // sayfa adıyla yazılmış başvurular: yalnızca iki rapor sayfasına ait olanlar kayar
      f = f.replace(/('(?:[^']|'')+'!)(\$?)([A-Z]{1,3})(\$?)(\d+)(?::(\$?)([A-Z]{1,3})(\$?)(\d+))?/g,
        function (m, sayfa, d1, h1, d2, r1, d3, h2, d4, r2) {
          var x = RAPOR_SAYFALARI.indexOf(sayfa.slice(0, -1)) >= 0
            ? sayfa + harfKaydir(d1, h1) + d2 + r1 + (h2 ? ":" + harfKaydir(d3, h2) + d4 + r2 : "") : m;
          korunan.push(x); return "\u0000" + (korunan.length - 1) + "\u0000";
        });
      // metin sabitleri korunur
      f = f.replace(/"(?:[^"]|"")*"/g, function (m) { korunan.push(m); return "\u0000" + (korunan.length - 1) + "\u0000"; });
      // sayfa adısız (yerel) başvurular
      f = f.replace(/(^|[^A-Za-z0-9_$.\u0000])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![0-9A-Za-z_(])/g,
        function (m, on, d1, h1, d2, r1) { return on + harfKaydir(d1, h1) + d2 + r1; });
      return f.replace(/\u0000(\d+)\u0000/g, function (m, i) { return korunan[+i]; });
    }
    function solaKaydir(S) {
      var p = {
        yaz: function (r, c, v, st_) { if (c < 2) throw new Error("Rapor sayfasında A sütununa yazılamaz"); if (v && typeof v === "object" && v.f != null) v = { f: kaydirFormul(v.f), v: v.v }; S.yaz(r, c - 1, v, st_); return p; },
        genislik: function (c, w) { S.genislik(c - 1, w); return p; },
        yukseklik: function (r, h) { S.yukseklik(r, h); return p; },
        kosullu: function (ref, f, o) { S.kosullu(kaydirFormul(ref), kaydirFormul(f), o); return p; },
        liste: function (ref, ad, b, m) { S.liste(kaydirFormul(ref), ad, b, m); return p; },
        filtre: function (ref) { S.filtre(kaydirFormul(ref)); return p; },
        sutunGizle: function (c) { S.sutunGizle(c - 1); return p; }
      };
      return p;
    }

    /* ===================== 1. İşletme Özet Raporu ===================== */
    var Z = solaKaydir(S_OZ);
    S_OZ.izgaraGizle().yakinlik(YAKINLIK).sekmeRengi(SEKME_OZET);
    var siniflar0 = (s.varlikSiniflari && s.varlikSiniflari.length ? s.varlikSiniflari : []).slice();
    sz.forEach(function (x) { if (siniflar0.indexOf(x.varlik_sinifi) < 0) siniflar0.push(x.varlik_sinifi); });
    baslikSatiri(S_OZ, AD.OZ, 5 + siniflar0.length);
    function blokBas(S, r, c, metin) { S.yaz(r, c, metin, st.rBas).yaz(r, c + 1, null, st.rBas).yukseklik(r, 25); }
    blokBas(Z, 2, 2, "İşletme Bilgileri"); blokBas(Z, 8, 2, "Bilanço (" + fpb + ")"); blokBas(Z, 16, 2, "Gelir Tablosu (Dönem)(" + fpb + ")");
    [["Raporlayan İşletme", "Isletme", st.rMetin], ["Dönem Başı", "Donem_Basi", st.rTarih], ["Dönem Sonu", "Donem_Sonu", st.rTarih],
      ["Fonksiyonel Para Birimi", "FPB", st.rMetin], ["Ertelenmiş Vergi Oranı", "Ert_Vergi_Orani", st.rOran]].forEach(function (x, k) {
      Z.yaz(3 + k, 2, x[0], st.rEt).yaz(3 + k, 3, { f: x[1], v: PARAM[x[1]] }, x[2]);
    });
    var DSK = "SUMIFS(" + hS("kur_ds") + "," + hS("sozno") + "," + hR("sozno") + "," + hS("olcum") + ",\"Başlangıç\")";
    var z = {};
    z.khv = hrTop(function (x) { return x.h.khv_kapanis; }, bk("Dönem Sonu"));
    z.yuk = hrTop(function (x) { return x.h.yukf_kapanis; }, bk("Dönem Sonu"));
    z.kisa = hrTop(function (x) { return kisaBd(x) * n(dsKur[x.no]); }, kisaVade);
    z.rest = hrTop(function (x) { return x.h.rest_kapanis; }, bk("Dönem Sonu"));
    var bil = [
      ["Kullanım Hakkı Varlıkları (Net)", "SUMIFS(" + hR("k_kap") + "," + hR("bakiye") + ",\"Dönem Sonu\")", z.khv],
      ["Kiralama Yükümlülükleri – Toplam", "SUMIFS(" + hR("f_kap") + "," + hR("bakiye") + ",\"Dönem Sonu\")", z.yuk, true],
      ["Kiralama Yükümlülükleri – Kısa Vadeli", "SUMPRODUCT(" + KISA_F + "*" + DSK + ")", z.kisa],
      ["Kiralama Yükümlülükleri – Uzun Vadeli", "C10-C11", z.yuk - z.kisa],
      ["Restorasyon Karşılığı", "SUMIFS(" + hR("rf_kap") + "," + hR("bakiye") + ",\"Dönem Sonu\")", z.rest],
      ["Ertelenmiş Vergi Varlığı / (Yükümlülüğü) – net", "(C10+C13-C9)*Ert_Vergi_Orani", (z.yuk + z.rest - z.khv) * vergi]];
    bil.forEach(function (x, k) { Z.yaz(9 + k, 2, x[0], st.rEt).yaz(9 + k, 3, { f: x[1], v: x[2] }, x[3] ? st.rDegK : st.rDeg); });
    function cariSpb(alan) { return hrTop(function (x) { return x.h[alan] * x.kur; }, cari); }
    var gt = [
      ["KHV Amortisman Gideri", "SUMIFS(" + hR("k_am") + "," + hR("donem") + ",\"Cari\")", hrTop(function (x) { return x.h.khv_amortisman; }, cari)],
      ["Kiralama Faiz Gideri", "SUMPRODUCT((" + hR("donem") + "=\"Cari\")*" + hR("y_faiz") + "*" + hR("kur") + ")", cariSpb("yuk_faiz")],
      ["Restorasyon Karşılığı Finansman Gideri", "SUMPRODUCT((" + hR("donem") + "=\"Cari\")*" + hR("rs_faiz") + "*" + hR("kur") + ")", cariSpb("rest_s_faiz")],
      ["Kur Farkı (gider +, gelir −)", "SUMIFS(" + hR("f_kf") + "," + hR("donem") + ",\"Cari\")+SUMIFS(" + hR("rf_kf") + "," + hR("donem") + ",\"Cari\")",
        hrTop(function (x) { return x.h.yukf_kur_farki + x.h.rest_kur_farki; }, cari)],
      ["Kiralama Değişikliği (kâr −, zarar +)", "-SUMIFS(" + hR("kz") + "," + hR("donem") + ",\"Cari\")", -hrTop(function (x) { return x.h.kz; }, cari)],
      ["Muaf Kiralamalar – Kira Gideri", "C23+C24", muafKisa + muafDusuk],
      ["   Kısa vadeli kiralamalar (16.53(c))", "SUMIFS(Muaf_Gider,Muaf_Tur,\"Kısa vadeli\")", muafKisa, true],
      ["   Düşük değerli varlık kiralamaları (16.53(d))", "SUMIFS(Muaf_Gider,Muaf_Tur,\"Düşük değerli\")", muafDusuk, true]];
    if (Math.abs(muafKisa + muafDusuk - muafGider) > 0.01) yaziciHatasi("Muaf gider türlere bölünemedi: " + (muafKisa + muafDusuk).toFixed(2) + " / " + muafGider.toFixed(2));
    gt.forEach(function (x, k) { Z.yaz(17 + k, 2, x[0], x[3] ? st.rEtSol : st.rEt).yaz(17 + k, 3, { f: x[1], v: x[2] }, st.rDeg); });
    // Vade analizi
    function vadeJs(alt, ust, filtre) {
      return hrTop(function (x) { return x.h.yuk_odeme * n(dsKur[x.no]); }, function (x) { return x.tarih > alt && (ust == null || x.tarih <= ust) && (!filtre || filtre(x)); });
    }
    var y1 = ts(aySonuIso(s.donem.son, 12)), y5 = ts(aySonuIso(s.donem.son, 60));
    function vadeF(alt, ust) { return "SUMPRODUCT((" + hR("tarih") + ">" + alt + ")" + (ust ? "*(" + hR("tarih") + "<=" + ust + ")" : "") + "*" + hR("y_ode") + "*" + DSK + ")"; }
    var vd = [vadeJs(DS, y1), vadeJs(y1, y5), vadeJs(y5, null)];
    Z.yaz(2, 5, "Vade Analizi", st.rBas).yaz(2, 6, null, st.rBas);
    Z.yaz(3, 5, "İskontosuz Ödemeler", st.rEt).yaz(3, 6, { f: "SUM(F4:F6)", v: vd[0] + vd[1] + vd[2] }, st.rDegK);
    [["1 yıla kadar", vadeF("Donem_Sonu", "EOMONTH(Donem_Sonu,12)")], ["1-5 yıl", vadeF("EOMONTH(Donem_Sonu,12)", "EOMONTH(Donem_Sonu,60)")],
      ["5 yıldan fazla", vadeF("EOMONTH(Donem_Sonu,60)", null)]].forEach(function (x, k) { Z.yaz(4 + k, 5, x[0], st.rEtSol).yaz(4 + k, 6, { f: x[1], v: vd[k] }, st.rDeg); });
    // Sınıf bazında hareket tabloları
    var siniflar = (s.varlikSiniflari && s.varlikSiniflari.length ? s.varlikSiniflari : []).slice();
    sz.forEach(function (x) { if (siniflar.indexOf(x.varlik_sinifi) < 0) siniflar.push(x.varlik_sinifi); });
    var cT = 6 + siniflar.length; // Toplam sütunu
    for (var cc = 2; cc <= cT; cc++) Z.genislik(cc, GENISLIK);
    Z.genislik(2, 40).genislik(3, 50).genislik(5, 40); // A ve D: etiketler 40, B: değerler (işletme adı) 50
    function sinifTablo(r0, baslik, satirlar) {
      Z.yaz(r0, 5, baslik, st.rTabloBas);
      siniflar.forEach(function (sn, j) { Z.yaz(r0, 6 + j, sn, st.rTabloBas); });
      Z.yaz(r0, cT, "Toplam", st.rTabloBas).yukseklik(r0, 25);
      satirlar.forEach(function (x, k) {
        var r = r0 + 1 + k, son = x.toplam;
        Z.yaz(r, 5, x.et, son ? st.rEt : st.rEt);
        var tv = 0;
        siniflar.forEach(function (sn, j) {
          var hc = H(6 + j) + "$" + r0, v = x.js(sn); tv += v;
          Z.yaz(r, 6 + j, { f: x.f(hc), v: v }, son ? st.rDegK : st.rDeg);
        });
        Z.yaz(r, cT, { f: "SUM(F" + r + ":" + H(cT - 1) + r + ")", v: tv }, st.rDegK);
      });
    }
    function sinifSumifs(kol, kk, kv, isaret) { return function (hc) { return (isaret < 0 ? "-" : "") + "SUMIFS(" + hR(kol) + "," + hR("sinif") + "," + hc + "," + hR(kk) + ",\"" + kv + "\")"; }; }
    function sinifSpb(kol, isaret) { return function (hc) { return (isaret < 0 ? "-" : "") + "SUMPRODUCT((" + hR("sinif") + "=" + hc + ")*(" + hR("donem") + "=\"Cari\")*" + hR(kol) + "*" + hR("kur") + ")"; }; }
    function sJs(fn, kosul, isaret) { return function (sn) { return (isaret || 1) * hrTop(fn, function (x) { return x.sinif === sn && kosul(x); }); }; }
    function alanF(a, carp) { return function (x) { return x.h[a] * (carp ? x.kur : 1); }; }
    sinifTablo(8, "KHV Hareket Tablosu", [
      { et: "Dönem başı", f: sinifSumifs("k_kap", "bakiye", "Dönem Başı"), js: sJs(alanF("khv_kapanis"), bk("Dönem Başı")) },
      { et: "Yeni kiralamalar", f: sinifSumifs("k_ilk", "donem", "Cari"), js: sJs(alanF("khv_ilk"), cari) },
      { et: "Amortisman", f: sinifSumifs("k_am", "donem", "Cari", -1), js: sJs(alanF("khv_amortisman"), cari, -1) },
      { et: "Yeniden ölçüm", f: sinifSumifs("k_yo", "donem", "Cari"), js: sJs(alanF("khv_yeniden_olcum"), cari) },
      { et: "Azalış / fesih", f: sinifSumifs("k_az", "donem", "Cari", -1), js: sJs(alanF("khv_azalis"), cari, -1) },
      { et: "MDV'ye transfer (mülkiyet devri)", f: sinifSumifs("k_tr", "donem", "Cari", -1), js: sJs(alanF("khv_transfer"), cari, -1) },
      { et: "Dönem sonu", f: sinifSumifs("k_kap", "bakiye", "Dönem Sonu"), js: sJs(alanF("khv_kapanis"), bk("Dönem Sonu")), toplam: true }]);
    sinifTablo(16, "KY. Hareket Tablosu", [
      { et: "Dönem başı", f: sinifSumifs("f_kap", "bakiye", "Dönem Başı"), js: sJs(alanF("yukf_kapanis"), bk("Dönem Başı")) },
      { et: "Yeni kiralamalar", f: sinifSpb("y_ilk"), js: sJs(alanF("yuk_ilk", true), cari) },
      { et: "Faiz", f: sinifSpb("y_faiz"), js: sJs(alanF("yuk_faiz", true), cari) },
      { et: "Ödemeler", f: sinifSpb("y_ode", -1), js: sJs(alanF("yuk_odeme", true), cari, -1) },
      { et: "Yeniden ölçüm", f: sinifSpb("y_yo"), js: sJs(alanF("yuk_yeniden_olcum", true), cari) },
      { et: "Azalış / fesih", f: sinifSpb("y_az", -1), js: sJs(alanF("yuk_azalis", true), cari, -1) },
      { et: "Kur farkı", f: sinifSumifs("f_kf", "donem", "Cari"), js: sJs(alanF("yukf_kur_farki"), cari) },
      { et: "Dönem sonu", f: sinifSumifs("f_kap", "bakiye", "Dönem Sonu"), js: sJs(alanF("yukf_kapanis"), bk("Dönem Sonu")), toplam: true }]);
    // Kontroller
    var Mc = H(cT);
    var kSon, szSonFark = 0;
    hr.forEach(function (h, i) { if (i === hr.length - 1 || hr[i + 1].sozlesme_no !== h.sozlesme_no) szSonFark += Math.abs(h.yuk_kapanis); });
    var odeHr = topla(hr, function (h) { return h.yuk_odeme; }), odeOp = topla(op.filter(function (x, k) { return odendigi[BAS + k]; }), function (x) { return x.a.tutar; });
    var hrOlay = Math.abs(topla(hr, function (h) { return h.yuk_ilk + h.yuk_yeniden_olcum; }) - hsTop("yuk_olcum")) + Math.abs(topla(hr, function (h) { return h.yuk_azalis; }) - hsTop("yuk_az")) +
      Math.abs(topla(hr, function (h) { return h.khv_ilk + h.khv_yeniden_olcum; }) - hsTop("khv_olcum")) + Math.abs(topla(hr, function (h) { return h.khv_azalis; }) - hsTop("khv_az")) +
      Math.abs(topla(hr, function (h) { return h.kz; }) - hsTop("kz"));
    var kontrolHr = 0; hr.forEach(function (h, i) { var hi = olcIdx[h.sozlesme_no + "|" + h.olcum_no]; if (olaySatiri[h.sozlesme_no + "|" + h.olcum_no] === BAS + i && h.olay !== "Başlangıç") { kontrolHr += Math.abs(h.yuk_acilis + h.yuk_faiz - hsDeg[hi].onc_yuk) + Math.abs(h.khv_acilis - h.khv_amortisman - hsDeg[hi].onc_khv); } });
    var kontroller = [
      ["KHV hareket tablosu: dönem başı + hareketler = dönem sonu", "SUM(" + Mc + "9:" + Mc + "14)-" + Mc + "15",
        hrTop(alanF("khv_kapanis"), bk("Dönem Başı")) + hrTop(function (x) { return x.h.khv_ilk - x.h.khv_amortisman + x.h.khv_yeniden_olcum - x.h.khv_azalis - x.h.khv_transfer; }, cari) - z.khv],
      ["Kira yükümlülüğü hareket tablosu: dönem başı + hareketler = dönem sonu", "SUM(" + Mc + "17:" + Mc + "23)-" + Mc + "24",
        hrTop(alanF("yukf_kapanis"), bk("Dönem Başı")) + hrTop(function (x) { return (x.h.yuk_ilk + x.h.yuk_faiz - x.h.yuk_odeme + x.h.yuk_yeniden_olcum - x.h.yuk_azalis) * x.kur + x.h.yukf_kur_farki; }, cari) - z.yuk],
      ["Bilanço = hareket tabloları (yükümlülük ve KHV)", "ABS(C10-" + Mc + "24)+ABS(C9-" + Mc + "15)", 0],
      ["Her sözleşmenin son satırında kira yükümlülüğü sıfır",
        "SUMPRODUCT((" + hR("sozno") + "<>" + aralik(AD.HR, HC.c.sozno, BAS + 1, nH + 1) + ")*ABS(" + hR("y_kap") + "))", szSonFark],
      ["Hareketler'deki ödemeler = Ödeme Planı'nda ödenen satırlar", "SUM(" + hR("y_ode") + ")-SUMIFS(" + oR("tutar") + "," + oR("odendigi") + ",\">0\")", odeHr - odeOp],
      ["Değişiklik öncesi bakiyeler: Hareketler (ileri yürütme) = Hesaplamalar (BD ve doğrusal amortisman)", "SUM(" + hR("kontrol") + ")", kontrolHr],
      ["Hareketler'deki olay tutarları = Hesaplamalar",
        "ABS(SUM(" + hR("y_ilk") + ")+SUM(" + hR("y_yo") + ")-SUM(" + hS("yuk_olcum") + "))+ABS(SUM(" + hR("y_az") + ")-SUM(" + hS("yuk_az") + "))" +
        "+ABS(SUM(" + hR("k_ilk") + ")+SUM(" + hR("k_yo") + ")-SUM(" + hS("khv_olcum") + "))+ABS(SUM(" + hR("k_az") + ")-SUM(" + hS("khv_az") + "))+ABS(SUM(" + hR("kz") + ")-SUM(" + hS("kz") + "))", hrOlay],
      ["TFRS Defter: toplam borç = toplam alacak", q(AD.DF) + "!" + GK.c.borc + rGT + "-" + q(AD.DF) + "!" + GK.c.alacak + rGT, topB - topA]];
    // Defter = rapor mutabakatı: defter hesaplarının dönem net hareketi ile özet tutarları. Defter satırları 2 haneye
    // yuvarlandığından tolerans satır başına 0,005'tir.
    var HSP = R.TFRS16.HESAPLAR, dfB = aralik(AD.DF, "F", DF_VERI, nG), dfA = aralik(AD.DF, "G", DF_VERI, nG), dfH = aralik(AD.DF, "E", DF_VERI, nG);
    function dN(h) { return "(SUMIFS(" + dfB + "," + dfH + ",\"" + h + "\")-SUMIFS(" + dfA + "," + dfH + ",\"" + h + "\"))"; }
    function dJ(h) { return topla(s.gl.filter(function (g) { return g.hesap === h; }), function (g) { return (g.borc || 0) - (g.alacak || 0); }); }
    var tolF = "0.005*MAX(1,COUNTA(" + dfH + "))", tolV = 0.005 * Math.max(1, s.gl.length); // defter boşsa da en az 1 satırlık tolerans (kayan nokta artığı)
    var restDb = hrTop(function (x) { return x.h.rest_kapanis; }, bk("Dönem Başı"));
    var gtV = gt.map(function (x) { return x[2]; });
    kontroller.push(
      ["TFRS Defter = Gelir tablosu (amortisman, faiz, restorasyon finansman gideri, kur farkı, değişiklik kâr/zararı)",
        "ABS(" + dN(HSP.AMORT) + "-C17)+ABS(" + dN(HSP.FAIZ) + "-C18)+ABS(" + dN(HSP.REST_F) + "-C19)+ABS(" + dN(HSP.KUR_Z) + "+" + dN(HSP.KUR_K) + "-C20)+ABS(" +
          dN(HSP.KZ_Z) + "+" + dN(HSP.KZ_K) + "-C21)",
        Math.abs(dJ(HSP.AMORT) - gtV[0]) + Math.abs(dJ(HSP.FAIZ) - gtV[1]) + Math.abs(dJ(HSP.REST_F) - gtV[2]) + Math.abs(dJ(HSP.KUR_Z) + dJ(HSP.KUR_K) - gtV[3]) +
          Math.abs(dJ(HSP.KZ_Z) + dJ(HSP.KZ_K) - gtV[4]), tolF, tolV],
      ["TFRS Defter = Bilanço hareketi (KHV, kira yükümlülüğü, restorasyon karşılığı)",
        "ABS(" + dN(HSP.KHV) + "+" + dN(HSP.BA) + "-(C9-" + Mc + "9))+ABS(-" + dN(HSP.YUK) + "-(C10-" + Mc + "17))+ABS(-" + dN(HSP.REST) + "-(C13-SUMIFS(" + hR("rf_kap") + "," + hR("bakiye") + ",\"Dönem Başı\")))",
        Math.abs(dJ(HSP.KHV) + dJ(HSP.BA) - (z.khv - hrTop(alanF("khv_kapanis"), bk("Dönem Başı")))) + Math.abs(-dJ(HSP.YUK) - (z.yuk - hrTop(alanF("yukf_kapanis"), bk("Dönem Başı")))) +
          Math.abs(-dJ(HSP.REST) - (z.rest - restDb)), tolF, tolV]);
    var r0 = 26;
    Z.yaz(r0, 2, "Kontroller", st.rTabloBas).yaz(r0, 3, "Sonuç", st.rTabloBas).yaz(r0, 4, "Fark", st.rTabloBas).yukseklik(r0, 25);
    kontroller.forEach(function (k, j) {
      var r = r0 + 1 + j, tol = k[3] ? k[4] : 0.01, tamam = k[3] ? Math.abs(k[2]) <= tol : Math.abs(k[2]) < 0.01;
      Z.yaz(r, 2, k[0], st.rEt)
        .yaz(r, 3, { f: k[3] ? "IF(ABS(D" + r + ")<=" + k[3] + ",\"Tamam\",\"Kontrol et\")" : "IF(ABS(D" + r + ")<0.01,\"Tamam\",\"Kontrol et\")", v: tamam ? "Tamam" : "Kontrol et" }, st.rDurum)
        .yaz(r, 4, { f: k[1], v: k[2] }, K.stil({ kenar: true, bicim: NUM, renk: GRI }));
      if (!tamam) yaziciHatasi("İşletme Özet kontrolü tutmadı: " + k[0] + " (fark " + k[2].toFixed(2) + ")");
    });
    kSon = r0 + kontroller.length;
    Z.kosullu("C" + (r0 + 1) + ":C" + kSon, "C" + (r0 + 1) + "=\"Tamam\"", { dolgu: "FFC6EFCE", renk: "FF006100" });
    Z.kosullu("C" + (r0 + 1) + ":C" + kSon, "C" + (r0 + 1) + "=\"Kontrol et\"", { dolgu: "FFFFC7CE", renk: "FF9C0006" });

    /* ===================== 2. Sözleşme Özet Raporu ===================== */
    var W = solaKaydir(S_SO);
    S_SO.izgaraGizle().yakinlik(YAKINLIK).sekmeRengi(SEKME_OZET);
    baslikSatiri(S_SO, AD.SO, 17);
    for (var cw = 2; cw <= 18; cw++) W.genislik(cw, GENISLIK);
    W.genislik(2, 40).genislik(3, 50).genislik(5, 40);
    var liste = sz.map(function (x) { return x.sozlesme_no; });
    liste.forEach(function (no, k) { W.yaz(3 + k, 26, no); });
    W.sutunGizle(26); // açılır liste kaynağı (gizli)
    K.ad("Sozlesme_Listesi", kaydirFormul(aralik(AD.SO, "Z", 3, 2 + Math.max(1, liste.length))));
    W.liste("C3", "Sozlesme_Listesi", "Sözleşme No.", "Listeden bir sözleşme seçin.");
    var sec = liste[0] || null, secS = sec ? szMap[sec] : null;
    var secHs = hsDeg.filter(function (v) { return v.o.sozlesme_no === sec; }), secHr = hrDeg.filter(function (x) { return x.no === sec; });
    var secIlk = secHs[0], secSon = secHs[secHs.length - 1];
    function sTop(fn, kosul) { return topla(secHr.filter(kosul), fn); }
    blokBas(W, 2, 2, "Sözleşme Bilgileri"); blokBas(W, 15, 2, "Kira Yükümlülüğü"); blokBas(W, 26, 2, "Kullanım Hakkı Varlığı");
    blokBas(W, 2, 5, "Sözleşme Payları"); blokBas(W, 15, 5, "Kontroller"); blokBas(W, 26, 5, "Vade Analizi");
    var ilkM = "MATCH($C$3," + hS("sozno") + ",0)";
    function sonF(k) { return "LOOKUP(2,1/(" + hS("sozno") + "=$C$3)," + hS(k) + ")"; }
    function ife(f) { return "IFERROR(" + f + ",\"\")"; }
    var bilgi = [
      ["Sözleşme No. (listeden seçin)", sec, st.rSecim],
      ["Sözleşme Adı", { f: ife("INDEX(" + hS("ad") + "," + ilkM + ")"), v: secIlk ? secIlk.o.sozlesme_adi : "" }, st.rMetin],
      ["Varlık Sınıfı", { f: ife("INDEX(" + hS("sinif") + "," + ilkM + ")"), v: secIlk ? secIlk.o.varlik_sinifi : "" }, st.rMetin],
      ["Sözleşme Para Birimi", { f: ife("INDEX(" + hS("pb") + "," + ilkM + ")"), v: secIlk ? secIlk.o.para_birimi : "" }, st.rMetin],
      ["Sözleşme PDF Referansı", { f: ife("INDEX(" + hS("ref") + "," + ilkM + ")&\"\""), v: secIlk ? (secIlk.o.sozlesme_ref || (girdi[sec] || {}).sozlesme_ref || "") : "" }, st.rMetin],
      ["Muafiyet Kapsamı", "Yok", st.rMetin],
      ["Kiralama Başlangıcı", { f: ife("INDEX(" + hS("bas") + "," + ilkM + ")"), v: secIlk ? ts(secIlk.o.baslangic) : "" }, st.rTarih],
      ["Hesaplanan Süre (Ay)", { f: ife(sonF("sure")), v: secSon ? secSon.o.kiralama_suresi : "" }, st.rTam],
      ["Kiralama Bitişi", { f: ife(sonF("bitis")), v: secSon ? secSon.bitis : "" }, st.rTarih],
      ["Güncel İskonto Oranı", { f: ife(sonF("oran")), v: secSon ? secSon.o.oran : "" }, st.rOran],
      ["Toplam Değişiklik Sayısı", { f: "MAX(0,COUNTIF(" + hS("sozno") + ",$C$3)-1)", v: Math.max(0, secHs.length - 1) }, st.rTam],
      ["Kalan Ödeme Sayısı", { f: "COUNTIFS(" + hR("sozno") + ",$C$3," + hR("y_ode") + ",\">0\"," + hR("tarih") + ",\">\"&Donem_Sonu)",
        v: secHr.filter(function (x) { return x.h.yuk_odeme > 0 && x.tarih > DS; }).length }, st.rTam]];
    bilgi.forEach(function (x, k) { W.yaz(3 + k, 2, x[0], st.rEt).yaz(3 + k, 3, x[1], x[2]); });
    var NO = hR("sozno") + ",$C$3";
    function spk(k) { return "SUMPRODUCT((" + hR("sozno") + "=$C$3)*(" + hR("donem") + "=\"Cari\")*" + hR(k) + "*" + hR("kur") + ")"; }
    function sAlan(a, carp) { return function (x) { return x.h[a] * (carp ? x.kur : 1); }; }
    var dsK = sec ? n(dsKur[sec]) : 0;
    var so = {
      db: sTop(sAlan("yukf_kapanis"), bk("Dönem Başı")), yeni: sTop(sAlan("yuk_ilk", true), cari), faiz: sTop(sAlan("yuk_faiz", true), cari),
      ode: sTop(sAlan("yuk_odeme", true), cari), yo: sTop(sAlan("yuk_yeniden_olcum", true), cari), az: sTop(sAlan("yuk_azalis", true), cari),
      kf: sTop(sAlan("yukf_kur_farki"), cari), ds: sTop(sAlan("yukf_kapanis"), bk("Dönem Sonu")),
      kdb: sTop(sAlan("khv_kapanis"), bk("Dönem Başı")), kyeni: sTop(sAlan("khv_ilk"), cari), kyo: sTop(sAlan("khv_yeniden_olcum"), cari),
      kaz: sTop(sAlan("khv_azalis"), cari), kam: sTop(sAlan("khv_amortisman"), cari), ktr: sTop(sAlan("khv_transfer"), cari), kds: sTop(sAlan("khv_kapanis"), bk("Dönem Sonu")),
      kz: sTop(sAlan("kz"), cari)
    };
    so.kisa = sTop(kisaBd, kisaVade) * dsK;
    var yukSat = [
      ["Kiralama Yükümlülükleri – Dönem Başı", "SUMIFS(" + hR("f_kap") + "," + NO + "," + hR("bakiye") + ",\"Dönem Başı\")", so.db, true],
      ["Yeni Kiralamalar", spk("y_ilk"), so.yeni], ["Faiz", spk("y_faiz"), so.faiz], ["Ödemeler", spk("y_ode"), so.ode], ["Yeniden Ölçüm", spk("y_yo"), so.yo],
      ["Azalış / Fesih", spk("y_az"), so.az], ["Kur Farkı", "SUMIFS(" + hR("f_kf") + "," + NO + "," + hR("donem") + ",\"Cari\")", so.kf],
      ["Kiralama Yükümlülükleri – Dönem Sonu", "SUMIFS(" + hR("f_kap") + "," + NO + "," + hR("bakiye") + ",\"Dönem Sonu\")", so.ds, true],
      ["Kiralama Yükümlülükleri – Kısa Vadeli", "SUMPRODUCT((" + hR("sozno") + "=$C$3)*" + KISA_F + ")*$F$20", so.kisa],
      ["Kiralama Yükümlülükleri – Uzun Vadeli", "C23-C24", so.ds - so.kisa]];
    yukSat.forEach(function (x, k) { W.yaz(16 + k, 2, x[0], x[3] ? st.rEt : st.rEtSol).yaz(16 + k, 3, { f: x[1], v: x[2] }, x[3] ? st.rDegK : st.rDeg); });
    function sCari(k) { return "SUMIFS(" + hR(k) + "," + NO + "," + hR("donem") + ",\"Cari\")"; }
    var khvSat = [
      ["KHV – Dönem Başı", "SUMIFS(" + hR("k_kap") + "," + NO + "," + hR("bakiye") + ",\"Dönem Başı\")", so.kdb, true],
      ["Yeni Kiralamalar", sCari("k_ilk"), so.kyeni], ["Yeniden Ölçüm", sCari("k_yo"), so.kyo], ["Azalış / Fesih", sCari("k_az"), so.kaz],
      ["Amortisman", sCari("k_am"), so.kam], ["MDV'ye Transfer (mülkiyet devri)", sCari("k_tr"), so.ktr],
      ["KHV – Dönem Sonu", "SUMIFS(" + hR("k_kap") + "," + NO + "," + hR("bakiye") + ",\"Dönem Sonu\")", so.kds, true]];
    khvSat.forEach(function (x, k) { W.yaz(27 + k, 2, x[0], x[3] ? st.rEt : st.rEtSol).yaz(27 + k, 3, { f: x[1], v: x[2] }, x[3] ? st.rDegK : st.rDeg); });
    // yardımcı hücreler: Kontroller bloğunun altında (formüller bunları kullanır)
    var secBas = secHr.length ? hr.findIndex(function (h) { return h.sozlesme_no === sec; }) + 1 : 0;
    [["Dönem sonu kuru", { f: ife("INDEX(" + hS("kur_ds") + "," + ilkM + ")"), v: dsK }], ["Hareketler başlangıç sırası", { f: ife("MATCH($C$3," + hR("sozno") + ",0)"), v: secBas }],
      ["Satır sayısı", { f: "COUNTIF(" + hR("sozno") + ",$C$3)", v: secHr.length }]].forEach(function (x, k) {
      W.yaz(20 + k, 5, x[0], st.rEt).yaz(20 + k, 6, x[1], [K.stil({ kenar: true, bicim: KUR }), st.rTam, st.rTam][k]);
    });
    // Paylar
    var oz = q(AD.OZ), cariOde = cariSpb("yuk_odeme");
    function bol(a, b) { return b ? a / b : 0; }
    var topGid = gt[0][2] + gt[1][2] + gt[3][2] + gt[4][2];
    var paylar = [
      ["Dönem Sonu Yükümlülük Payı", "IFERROR(C23/" + oz + "!$C$10,0)", bol(so.ds, z.yuk), st.rOranB],
      ["KHV Dönem Sonu Payı", "IFERROR(C33/" + oz + "!$C$9,0)", bol(so.kds, z.khv), st.rOranB],
      ["Dönem Ödemeleri Payı", "IFERROR(C19/SUMPRODUCT((" + hR("donem") + "=\"Cari\")*" + hR("y_ode") + "*" + hR("kur") + "),0)", bol(so.ode, cariOde), st.rOranB, "Nakit çıkışındaki payı"],
      ["Amortisman Payı ve Faiz Payı", "FIXED(IFERROR(C31/" + oz + "!$C$17,0)*100,1)&\"% / \"&FIXED(IFERROR(C18/" + oz + "!$C$18,0)*100,1)&\"%\"",
        (bol(so.kam, gt[0][2]) * 100).toFixed(1) + "% / " + (bol(so.faiz, gt[1][2]) * 100).toFixed(1) + "%", st.rMetin],
      ["Toplam Kiralama Gideri Payı", "IFERROR((C31+C18+C22-" + sCari("kz") + ")/(" + oz + "!$C$17+" + oz + "!$C$18+" + oz + "!$C$20+" + oz + "!$C$21),0)",
        bol(so.kam + so.faiz + so.kf - so.kz, topGid), st.rOranB, "Amortisman, faiz, kur farkı ve değişiklik kâr/zararı birlikte."],
      ["Kısa Vadeli Kısmın Payı", "IFERROR(C24/C23,0)", bol(so.kisa, so.ds), st.rOranB],
      ["KHV / Yükümlülük Oranı", "IFERROR(C33/C23,0)", bol(so.kds, so.ds), st.rIki, "1'den çok farklıysa bunun bir nedeni vardır: peşin ödeme, teşvik, sözleşmenin yaşı ya da faydalı ömür farkı. İnceleme sinyali."],
      ["Faiz / Ödeme Oranı", "IFERROR(C18/C19,0)", bol(so.faiz, so.ode), st.rOranB, "Ödemenin ne kadarının faiz olduğunu gösterir."],
      ["Değişikliklerin Etkisi", "IFERROR(C20/C16,0)", bol(so.yo, so.db), st.rOranB, "Yeniden ölçüm / dönem başı yükümlülük."]];
    paylar.forEach(function (x, k) {
      W.yaz(3 + k, 5, x[0], st.rEt).yaz(3 + k, 6, { f: x[1], v: x[2] }, x[3]);
    });
    // Sözleşme kontrolleri
    var sonY = secHr.length ? secHr[secHr.length - 1].h.yuk_kapanis : 0;
    [["Yükümlülük: dönem başı + hareketler = dönem sonu", "C16+C17+C18-C19+C20-C21+C22-C23", so.db + so.yeni + so.faiz - so.ode + so.yo - so.az + so.kf - so.ds],
      ["KHV: dönem başı + hareketler = dönem sonu", "C27+C28+C29-C30-C31-C32-C33", so.kdb + so.kyeni + so.kyo - so.kaz - so.kam - so.ktr - so.kds],
      ["Kiralama sonunda yükümlülük sıfır", "IFERROR(INDEX(" + hR("y_kap") + ",MATCH($C$3," + hR("sozno") + ",0)+COUNTIF(" + hR("sozno") + ",$C$3)-1),0)", sonY]].forEach(function (x, k) {
      var r = 16 + k;
      W.yaz(r, 5, x[0], st.rEt)
        .yaz(r, 6, { f: "IF(ABS(" + x[1] + ")<0.01,\"Tamam\",\"Kontrol et\")", v: Math.abs(x[2]) < 0.01 ? "Tamam" : "Kontrol et" }, st.rDurum);
    });
    W.kosullu("F16:F18", "F16=\"Tamam\"", { dolgu: "FFC6EFCE", renk: "FF006100" });
    W.kosullu("F16:F18", "F16=\"Kontrol et\"", { dolgu: "FFFFC7CE", renk: "FF9C0006" });
    // Vade analizi
    function sVade(alt, ust) { return sTop(function (x) { return x.h.yuk_odeme * dsK; }, function (x) { return x.tarih > alt && (ust == null || x.tarih <= ust); }); }
    function sVadeF(alt, ust) { return "SUMIFS(" + hR("y_ode") + "," + NO + "," + hR("tarih") + ",\">\"&" + alt + (ust ? "," + hR("tarih") + ",\"<=\"&" + ust : "") + ")*$F$20"; }
    var sv = [sVade(DS, y1), sVade(y1, y5), sVade(y5, null)];
    W.yaz(27, 5, "İskontosuz Ödemeler", st.rEt).yaz(27, 6, { f: "SUM(F28:F30)", v: sv[0] + sv[1] + sv[2] }, st.rDegK);
    [["1 yıla kadar", sVadeF("Donem_Sonu", "EOMONTH(Donem_Sonu,12)")], ["1-5 yıl", sVadeF("EOMONTH(Donem_Sonu,12)", "EOMONTH(Donem_Sonu,60)")],
      ["5 yıldan fazla", sVadeF("EOMONTH(Donem_Sonu,60)", null)]].forEach(function (x, k) { W.yaz(28 + k, 5, x[0], st.rEtSol).yaz(28 + k, 6, { f: x[1], v: sv[k] }, st.rDeg); });
    // Hareket tablosu (satır 37+)
    var bant1 = K.stil({ kalin: true, boyut: BASLIK_BOYUT, renk: "FFFFFFFF", dolgu: "FF2F5597", dikey: "center" }), bant2 = K.stil({ kalin: true, boyut: BASLIK_BOYUT, renk: "FFFFFFFF", dolgu: "FF228684", dikey: "center" }),
      bant3 = K.stil({ kalin: true, boyut: BASLIK_BOYUT, renk: "FFFFFFFF", dolgu: "FF9D0B0B", dikey: "center" });
    W.yaz(35, 2, "Hareket Bilgileri", bant1).yaz(35, 3, null, bant1).yukseklik(35, 25).yukseklik(36, 50);
    for (var b2 = 4; b2 <= 12; b2++) W.yaz(35, b2, b2 === 4 ? "Kira Yükümlülüğü Tablosu" : null, bant2);
    for (var b3 = 13; b3 <= 18; b3++) W.yaz(35, b3, b3 === 13 ? "Kullanım Hakkı Varlığı Hareket Tablosu" : null, bant3);
    var tablo = [["tarih", "Tarih", "G", "tarih"], ["olay", "Olay", "G", "metin"], ["y_ac", "Yük. Açılış (SPB)", "Y"], ["y_ilk", "İlk Kayıt (SPB)", "Y"], ["y_faiz", "Faiz (SPB)", "Y"],
      ["y_ode", "Ödeme (SPB)", "Y"], ["y_yo", "Yeniden Ölçüm (SPB)", "Y"], ["y_az", "Azalış (SPB)", "Y"], ["y_kap", "Yük. Kapanış (SPB)", "Y"], ["f_kf", "Kur Farkı (" + fpb + ")", "Y"],
      ["f_kap", "Yük. Kapanış (" + fpb + ")", "Y"], ["k_ilk", "KHV İlk Kayıt", "K"], ["k_am", "Amortisman", "K"], ["k_yo", "KHV Yeniden Ölçüm", "K"], ["k_az", "KHV Azalış", "K"],
      ["k_kap", "KHV Kapanış", "K"], ["kz", "Kâr (+) / Zarar (−)", "K"]];
    var JS_ALAN = { y_ac: "yuk_acilis", y_ilk: "yuk_ilk", y_faiz: "yuk_faiz", y_ode: "yuk_odeme", y_yo: "yuk_yeniden_olcum", y_az: "yuk_azalis", y_kap: "yuk_kapanis",
      f_kf: "yukf_kur_farki", f_kap: "yukf_kapanis", k_ilk: "khv_ilk", k_am: "khv_amortisman", k_yo: "khv_yeniden_olcum", k_az: "khv_azalis", k_kap: "khv_kapanis", kz: "kz" };
    tablo.forEach(function (t, j) { W.yaz(36, 2 + j, t[1], K.stil({ kalin: true, boyut: BASLIK_BOYUT, renk: "FFFFFFFF", dolgu: RENK[t[2]], yatay: "center", dikey: "center", kaydir: true })); });
    var mx = 0, say = {};
    hr.forEach(function (h) { say[h.sozlesme_no] = (say[h.sozlesme_no] || 0) + 1; mx = Math.max(mx, say[h.sozlesme_no]); });
    var tStil = { tarih: K.stil({ kalin: true, kenar: true, bicim: TARIH, yatay: "center" }), metin: K.stil({ kenar: true }), num: K.stil({ kenar: true, bicim: NUM }) };
    for (var k2 = 0; k2 < mx; k2++) {
      var rr = 37 + k2, xs = secHr[k2];
      tablo.forEach(function (t, j) {
        var v = !xs ? "" : t[0] === "tarih" ? xs.tarih : t[0] === "olay" ? xs.h.olay : n(xs.h[JS_ALAN[t[0]]]);
        W.yaz(rr, 2 + j, { f: "IF(" + (k2 + 1) + ">$F$22,\"\",INDEX(" + hR(t[0]) + ",$F$21+" + k2 + "))", v: v }, tStil[t[3] || "num"]);
      });
    }
    W.filtre("B36:R" + (36 + Math.max(1, mx)));
    if (mx) {
      W.kosullu("B37:R" + (36 + mx), "AND($C37<>\"\",$C37<>\"Ay sonu\",$C37<>\"Ödeme\")", { dolgu: OLAY_DOLGU, kalin: true });
      W.kosullu("B37:R" + (36 + mx), "AND(ISNUMBER($B37),$B37>=Donem_Basi,$B37<=Donem_Sonu)", { dolgu: DONEM_ICI });
    }

    /* ===================== 9. Uyarılar ===================== */
    sayfaBasi(S_UY, null, null, BORDO);
    var sira = { "Hata": 0, "Uyarı": 1, "Bilgi": 2 };
    var liste2 = bulgular.slice().sort(function (a, b) { return sira[a.seviye] - sira[b.seviye]; });
    var hataYok = !liste2.some(function (b) { return b.seviye === "Hata"; });
    liste2.push({ seviye: "Bilgi", mesaj: "Şablon sürümü " + ((s.meta && s.meta.sablonSurumu) || "?") + " · Hesaplayıcı " + (s.meta && s.meta.motorSurumu) + " · Gün sayımı Fiili/365." });
    if (hataYok) liste2.push({ seviye: "Bilgi", mesaj: "Hata yok." });
    var uRenk = { "Hata": KIRMIZI, "Uyarı": "FFC65911" };
    duzTablo(S_UY, DUZ_BASLIK, [{ b: "Seviye", tur: "metin" }, { b: "Kontrol No", tur: "metin", yatay: "center" }, { b: "Sözleşme No.", tur: "metin" }, { b: "Mesaj", tur: "metin" }],
      liste2.map(function (b) { return [b.seviye, b.kontrolNo ? "#" + b.kontrolNo : "—", b.sozlesme_no || "—", b.mesaj]; }),
      function (i, j) { var r = uRenk[liste2[i].seviye]; return j === 0 && r ? { ek: { kalin: true, renk: r } } : null; });
    baslikSatiri(S_UY, AD.UY, 4);

    /* ===================== 0. Raporla.org (kapak) ===================== */
    // Açık zemin; bütün yazılar lacivert. Bölüm başlıkları lacivert zemin üzerine beyaz, her bölüm lacivert çerçeve içinde.
    var VURGU = LACIVERT;
    var kpTaban = {
      et: { renk: VURGU, dikey: "center" },
      deger: { renk: VURGU, kalin: true, dikey: "center", yatay: "left" },
      link: { renk: VURGU, kalin: true, alticizili: true, dikey: "center", yatay: "left" },
      baslik: { renk: "FFFFFFFF", kalin: true, boyut: 10, dolgu: VURGU, dikey: "center" }
    };
    var kpOnbellek = {};
    function kpStil(tur, kenar) { // kenar: { l, r, t, b }
      var anahtar = tur + JSON.stringify(kenar || {});
      if (!kpOnbellek[anahtar]) {
        var o = {}; for (var a in kpTaban[tur]) o[a] = kpTaban[tur][a];
        if (kenar) { o.kenar = kenar; o.kenarRenk = VURGU; }
        kpOnbellek[anahtar] = K.stil(o);
      }
      return kpOnbellek[anahtar];
    }
    var kp = {
      zemin: K.stil({}),
      logo: K.stil({ renk: VURGU, kalin: true, boyut: 28, dikey: "center" }),
      slogan: K.stil({ renk: VURGU, boyut: 12, dikey: "center" }),
      cizgi: K.stil({ dolgu: VURGU }),
      arac: K.stil({ renk: VURGU, kalin: true, boyut: 16, dikey: "center" }),
      not: K.stil({ renk: VURGU, italik: true, dikey: "center" })
    };
    S_KP.izgaraGizle().yakinlik(YAKINLIK).sekmeRengi(VURGU);
    [3, 34, 70, 3].forEach(function (w, j) { S_KP.genislik(j + 1, w); });
    var kr = 1;
    function kpSatir(b, c, stB, stC, yuk) {
      S_KP.yaz(kr, 1, null, kp.zemin).yaz(kr, 2, b, stB || kp.zemin).yaz(kr, 3, c, stC || kp.zemin).yaz(kr, 4, null, kp.zemin);
      if (yuk) S_KP.yukseklik(kr, yuk);
      return kr++;
    }
    // Bölüm: lacivert başlık satırı + çerçeveli satırlar. satirlar: [{ b, c, bTur, cTur, kopruB, kopruC }]
    function kpBolum(baslik, satirlar) {
      kpSatir(baslik, null, kpStil("baslik", { l: 1, t: 1, b: 1 }), kpStil("baslik", { r: 1, t: 1, b: 1 }), 24);
      var rows = [];
      satirlar.forEach(function (x, k) {
        var son = k === satirlar.length - 1 ? 1 : 0;
        var r = kpSatir(x.b, x.c, kpStil(x.bTur || "et", { l: 1, b: son }), kpStil(x.cTur || "deger", { r: 1, b: son }), 22);
        if (x.kopruB) S_KP.kopru(r, 2, x.kopruB);
        if (x.kopruC) S_KP.kopru(r, 3, x.kopruC);
        rows.push(r);
      });
      kpSatir(null, null, null, null, 12);
      return rows;
    }
    var simdi = new Date(), iki = function (x) { return (x < 10 ? "0" : "") + x; };
    var olusturma = iki(simdi.getDate()) + "." + iki(simdi.getMonth() + 1) + "." + simdi.getFullYear() + " " + iki(simdi.getHours()) + ":" + iki(simdi.getMinutes());
    function trT(seri) { var d = new Date(Date.UTC(1899, 11, 30) + seri * 86400000); return iki(d.getUTCDate()) + "." + iki(d.getUTCMonth() + 1) + "." + d.getUTCFullYear(); }

    kpSatir(null, null, null, null, 18);
    kpSatir("Raporla.org", null, kp.logo, null, 46);
    kpSatir("Finansal Raporlama Araçları", null, kp.slogan, null, 20);
    kpSatir(null, null, kp.cizgi, kp.cizgi, 1);
    kpSatir(null, null, null, null, 12);
    kpSatir("TFRS 16 Kiralamalar", null, kp.arac, null, 30);
    kpSatir(null, null, null, null, 12);

    kpBolum("RAPOR BİLGİLERİ", [
      { b: "Raporlayan İşletme", c: { f: "Isletme", v: PARAM.Isletme } },
      { b: "Raporlama Dönemi", c: trT(DB) + " – " + trT(DS) },
      { b: "Fonksiyonel Para Birimi", c: { f: "FPB", v: fpb } },
      { b: "Hesaplanan / Muaf Sözleşme", c: sz.length + " / " + s.muaf.length },
      { b: "Kaynak Dosya", c: (s.meta && s.meta.kaynakDosya) || "—" },
      { b: "Oluşturulma", c: olusturma },
      { b: "Hesaplayıcı (Motor) Sürümü", c: (s.meta && s.meta.motorSurumu) || "—" },
      { b: "Şablon Sürümü", c: (s.meta && s.meta.sablonSurumu) || "—" }]);
    var kAralik = kaydirFormul(q(AD.OZ) + "!$C$" + (r0 + 1) + ":$C$" + kSon), nKon = kontroller.length;
    var tamamSay = kontroller.filter(function (k) { return k[3] ? Math.abs(k[2]) <= k[4] : Math.abs(k[2]) < 0.01; }).length;
    var say_ = function (sv) { return liste2.filter(function (b) { return b.seviye === sv; }).length; };
    kpBolum("DURUM", [
      { b: "Kontroller", c: { f: "COUNTIF(" + kAralik + ",\"Tamam\")&\" / " + nKon + " kontrol tamam\"", v: tamamSay + " / " + nKon + " kontrol tamam" },
        cTur: "link", kopruC: kaydirFormul(q(AD.OZ) + "!B" + r0) },
      { b: "Bulgular", c: "Hata " + say_("Hata") + " · Uyarı " + say_("Uyarı") + " · Bilgi " + say_("Bilgi"), cTur: "link", kopruC: q(AD.UY) + "!A1" }]);
    kpBolum("İÇİNDEKİLER", [[AD.OZ, "Bilanço, gelir tablosu, vade analizi, KHV ve yükümlülük hareket tabloları, kontroller"],
      [AD.SO, "Seçilen sözleşmenin bakiyeleri, payları, kontrolleri ve hareket tablosu"],
      [AD.DF, "Dönem içi muhasebe kayıtları (Hareketler'e bağlı)"],
      [AD.HR, "Her sözleşmenin başlangıçtan bitişe hareketleri"],
      [AD.HS, "Başlangıç ölçümü ve her değişiklik / yeniden ölçüm, adım adım"],
      [AD.OP, "Her ölçümde iskonto edilen ödemeler ve bugünkü değerleri"],
      [AD.KU, "Kullanılan TCMB döviz alış kurları (1 birim; JPY ve IRR TCMB'de 100 birim için)"],
      [AD.PR, "Dönem, fonksiyonel para birimi, ertelenmiş vergi oranı"],
      [AD.MU, "Kısa vadeli ve düşük değerli kiralamalar"],
      [AD.UY, "Kontrolcünün ve yazıcının bulguları"]].map(function (x) {
      return { b: x[0], c: x[1], bTur: "link", cTur: "et", kopruB: q(x[0]) + "!A1" };
    }));
    kpBolum("BAĞLANTILAR", [["Raporla.org", "https://raporla.org/"], ["TFRS 16 Hesaplama Aracı", "https://raporla.org/araclar/tfrs-16/"],
      ["Dokümantasyon", "https://raporla.org/araclar/tfrs-16/#amac"],
      ["Kullanım Şartları ve Yasal Uyarı", "https://raporla.org/yasal/"],
      ["Tasarım ve Geliştirme", "https://www.linkedin.com/in/akinaksen/", "Akın Aksen"]].map(function (x) {
      var gor = x[2] || x[1].replace(/^https:\/\//, "").replace(/\/$/, "");
      return { b: x[0], c: { f: "HYPERLINK(\"" + x[1] + "\",\"" + gor + "\")", v: gor }, cTur: "link" };
    }));
    kpSatir("Hesaplama tarayıcınızda yapıldı; dosyanız hiçbir sunucuya gönderilmedi.", null, kp.not, null, 22);
    kpSatir(null, null, null, null, 18);

    var hataSayisi = bulgular.filter(function (b) { return b.seviye === "Hata"; }).length;
    return K.blob().then(function (blob) { return { blob: blob, hataSayisi: hataSayisi, bulgular: bulgular }; });
  }

  function aySonuIso(iso, n) { return R.Tarih.iso(R.Tarih.aySonu(R.Tarih.gun(iso), n)); }

  R.TFRS16.yaz = yaz;
})(typeof window !== "undefined" ? window : globalThis);
