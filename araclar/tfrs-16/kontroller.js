/* ==========================================================================
   Raporla.TFRS16.kontroller: TFRS 16'ya özel kontroller (alanlar arası kurallar)
   --------------------------------------------------------------------------
   Her kontrol tek yerde: kod, yer, açıklama (ekranda görünen), seviye, mesaj, kural.
   Numara, kontrolün bu dosyadaki sırasıdır; ekranda "(12/56)" olarak görünür.
   Merkez kontroller (dosya, sayfa, sürüm, tür, liste, sınır, zorunlu, basit şart) assets/merkez-kontrol.js'tedir.

   Kurallar okuyucunun JSON'una bakar, JSON'u değiştirmez. Bir alanı hücre kontrollerinden
   hata almışsa (c.gecerli false) o kayıt atlanır; aynı hata iki kez gösterilmez.
   Türetmeler (kiralama süresi, bitiş, muafiyet, ödeme planı) turetme.js'ten gelir; hesaplayıcı
   da aynılarını kullanır.
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};
  R.TFRS16 = R.TFRS16 || {};
  var T = function () { return R.Tarih; }, TR = function () { return R.TFRS16.Turetme; };

  var D = {
    ENDEKS: "Endeks veya Orana Bağlı Değişken Kira Güncellemesi", SURE_YD: "Kira Süresinin Yeniden Değerlendirilmesi",
    SATINALMA: "Satın Alma Opsiyonunun Yeniden Değerlendirilmesi", KDG: "Kalıntı Değer Garantisi (KDG) Tutar Değişimi",
    BEDEL: "Yalnızca Bedel Değişikliği", UZATMA: "Süre Uzatma", KISALTMA: "Süre Kısaltma", AZALIS: "Kapsam Azalışı / Kısmi Fesih",
    ARTIS: "Kapsam Artışı (Ayrı sözleşme şartları sağlanmıyor)", FESIH: "Sözleşmenin Tamamen Feshedilmesi"
  };
  var YENI_PLAN_GEREKIR = [D.BEDEL, D.ENDEKS, D.ARTIS, D.AZALIS, D.UZATMA];
  var ARSA = "Arsa ve Araziler";
  var SURE_ALANLARI = ["kiralama_baslangici", "kiralama_sure_tipi", "sozlesme_suresi", "sozlesme_erkenfesih", "sozlesme_feshedilebiliray",
    "sozlesme_kullanim_karari", "sozlesme_uzatma_opsiyonu", "sozlesme_uzatma_karari", "satinalma_bedeli", "satinalma_opsiyonu_var", "dusukdeger_kapsaminda"];
  var KUR_ESKIME_GUN = 5;

  function sayi(v) { return typeof v === "number" ? v : 0; }
  function dolu(v) { return v != null; }
  function evet(v) { return v === "Evet"; }

  /* ---------- Ortak hazırlık (bir kez hesaplanır) ---------- */
  function hazirla(c) {
    if (c._tfrs) return c._tfrs;
    var A = c.veri.baslarken || { _satir: 6 };
    var h = { A: A, Agecerli: c.gecerli("baslarken", A, ["donem_basi", "donem_sonu", "fonksiyonel_pb", "muafiyet_kisavade", "muafiyet_dusukdeger"]) && dolu(A.donem_basi) && dolu(A.donem_sonu) && dolu(A.fonksiyonel_pb) };
    if (h.Agecerli) { h.db = T().gun(A.donem_basi); h.ds = T().gun(A.donem_sonu); }
    h.sozler = {}; h.sira = [];
    (c.veri.kiralamalar || []).forEach(function (k) {
      if (!dolu(k.sozlesme_no) || R.MerkezKontrol.hamMi(k.sozlesme_no) || h.sozler[k.sozlesme_no]) return;
      var s = { k: k, no: k.sozlesme_no, degs: [], odemeler: [] };
      s.gecerli = c.gecerli("kiralamalar", k, SURE_ALANLARI) && dolu(k.kiralama_baslangici) && dolu(k.kiralama_sure_tipi);
      if (s.gecerli) {
        s.c0 = T().gun(k.kiralama_baslangici);
        s.sure = TR().sureBilgisi(k);
        s.Q = TR().kiralamaSuresi(s.sure);
        s.E = s.Q >= 1 ? TR().bitis(s.c0, s.Q) : null;
        s.muaf = h.Agecerli ? TR().muafiyetTuru(k, A) : null;
      }
      h.sozler[k.sozlesme_no] = s; h.sira.push(s);
    });
    (c.veri.degisiklikler || []).forEach(function (d) {
      var s = h.sozler[d.degisiklik_sozlesme_no];
      if (s) s.degs.push(d);
    });
    (c.veri.odemeler || []).forEach(function (o) {
      var s = h.sozler[o.odeme_sozlesme_no];
      if (s) s.odemeler.push(o);
    });
    h.sira.forEach(function (s) {
      // Değişiklikler ölçüm tarihine göre; versiyon = sıra (tarihi geçersiz olanlar sona)
      s.degs.sort(function (a, b) {
        var x = typeof a.olcum_tarihi === "string" ? a.olcum_tarihi : "9999", y = typeof b.olcum_tarihi === "string" ? b.olcum_tarihi : "9999";
        return x < y ? -1 : x > y ? 1 : a._satir - b._satir;
      });
      s.odemeGecerli = s.odemeler.every(function (o) { return c.gecerli("odemeler", o, ["odeme_versiyon", "ilk_odeme_tarihi", "odeme_adedi", "odeme_sikligi", "odeme_tutari"]) && dolu(o.ilk_odeme_tarihi) && dolu(o.odeme_versiyon) && dolu(o.odeme_adedi) && dolu(o.odeme_sikligi) && dolu(o.odeme_tutari); });
      s.plan = s.odemeGecerli ? TR().planlariKur(s.odemeler) : null;
      s.degGecerli = s.degs.every(function (d) { return c.gecerli("degisiklikler", d, DEG_ALANLARI) && typeof d.olcum_tarihi === "string"; });
    });
    c._tfrs = h;
    return h;
  }
  var DEG_ALANLARI = ["degisiklik_turu", "degisiklik_detayi", "olcum_tarihi", "yeni_iskonto_orani", "yeni_sozlesme_suresi", "yeni_erkenfesih",
    "yeni_feshedilebiliray", "yeni_kullanim_karari", "yeni_uzatma_opsiyonu", "yeni_uzatma_karari", "kapsam_azalis_orani", "fesih_bedeli",
    "satinalma_kullanilacak", "yeni_satinalma_bedeli", "yeni_satinalma_tarihi", "yeni_faydali_omur", "yeni_kdg_tutari"];

  // Değişiklikleri sırayla uygulayarak her değişiklik öncesi/sonrası süre durumunu verir
  function sureGecmisi(s) {
    var simdi = Object.assign({}, s.sure), gecmis = [];
    s.degs.forEach(function (d) {
      var once = Object.assign({}, simdi), sonra = Object.assign({}, simdi);
      if (dolu(d.yeni_sozlesme_suresi)) sonra.soz = d.yeni_sozlesme_suresi;
      if (dolu(d.yeni_erkenfesih)) sonra.fesih = d.yeni_erkenfesih;
      if (dolu(d.yeni_feshedilebiliray)) sonra.fesihAy = d.yeni_feshedilebiliray;
      if (dolu(d.yeni_kullanim_karari)) sonra.kullanim = d.yeni_kullanim_karari;
      if (dolu(d.yeni_uzatma_opsiyonu)) sonra.uzOps = d.yeni_uzatma_opsiyonu;
      if (dolu(d.yeni_uzatma_karari)) sonra.uzKarar = d.yeni_uzatma_karari;
      gecmis.push({ d: d, once: once, sonra: sonra });
      simdi = sonra;
    });
    return gecmis;
  }
  function erkenFesihKesin(s) { return TR().erkenFesihKesin(s); }

  function yerB(s, alan) { return { anahtar: "kiralamalar", satir: s.k._satir, alan: alan }; }
  function yerC(d, alan) { return { anahtar: "degisiklikler", satir: d._satir, alan: alan }; }
  function yerD(o, alan) { return { anahtar: "odemeler", satir: o._satir, alan: alan }; }
  function pB(s) { return { sozlesme_no: s.no }; }
  function pC(d) { return { sozlesme_no: d.degisiklik_sozlesme_no, olcum_tarihi: d.olcum_tarihi }; }
  function herSoz(c, fn, kosul) { hazirla(c).sira.forEach(function (s) { if (!kosul || kosul(s)) fn(s, s.k); }); }
  function gecerliSoz(s) { return s.gecerli; }
  function bilancoda(c) { var h = hazirla(c); return function (s) { return s.gecerli && s.E != null && !s.muaf && (!h.Agecerli || s.c0 <= h.ds); }; }

  var K = [];
  // Kontroller bu dosyadaki sırayla numaralanır (1, 2, 3 …); kod, kontrolün değişmeyen adıdır (testler ve kapsam tablosu için)
  function kontrol(kod, yer, seviye, aciklama, mesaj, kural) { K.push({ kod: kod, yer: yer, seviye: seviye, aciklama: aciklama, mesaj: mesaj, kural: kural }); }

  /* ======================= A sayfası ======================= */
  kontrol("donem_suresi", "A Sayfası", "Hata", "Dönem sonu dönem başından sonra ve dönem en fazla 12 ay mı?",
    "Raporlama dönemi sonu, dönem başından sonra olmalı ve dönem 12 aydan uzun olamaz.",
    function (c) {
      var h = hazirla(c);
      if (h.Agecerli && (h.ds <= h.db || h.ds > T().ayEkle(h.db, 12) - 1)) c.bulgu({}, { anahtar: "baslarken", satir: 6, alan: "donem_sonu" });
    });
  kontrol("donem_ay_basi_sonu", "A Sayfası", "Uyarı", "Dönem ay başında başlayıp ay sonunda bitiyor mu?",
    "Raporlama dönemi ay başında başlayıp ay sonunda bitmiyor. Doğruluğunu kontrol edin.",
    function (c) {
      var h = hazirla(c);
      if (h.Agecerli && (T().aySonu(h.db, -1) + 1 !== h.db || !T().aySonuMu(h.ds))) c.bulgu({}, { anahtar: "baslarken", satir: 6, alan: "donem_basi" });
    });

  /* ======================= B sayfası ======================= */
  kontrol("sozlesme_no_benzersiz", "B Sayfası", "Hata", "Sözleşme numaraları benzersiz mi?",
    "B sayfasındaki her bir satır bir kiralamayı temsil eder. Sözleşme no'lar benzersiz olmalıdır ({sozlesme_no} birden fazla satırda).",
    function (c) {
      var gor = {};
      (c.veri.kiralamalar || []).forEach(function (k) {
        if (!dolu(k.sozlesme_no) || R.MerkezKontrol.hamMi(k.sozlesme_no)) return;
        if (gor[k.sozlesme_no]) c.bulgu({ sozlesme_no: k.sozlesme_no }, { anahtar: "kiralamalar", satir: k._satir, alan: "sozlesme_no" });
        gor[k.sozlesme_no] = true;
      });
    });
  kontrol("dusuk_deger_muafiyet_yok", "B Sayfası", "Hata", "Düşük değer muafiyeti uygulanmıyorsa sözleşme düşük değerli işaretlenmemiş mi?",
    "Sözleşme {sozlesme_no}: Başlarken sayfasında düşük değer muafiyeti uygulanmadığı için sözleşme düşük değerli olarak işaretlenemez.",
    function (c) {
      var h = hazirla(c);
      herSoz(c, function (s, k) { if (h.Agecerli && evet(k.dusukdeger_kapsaminda) && !evet(h.A.muafiyet_dusukdeger)) c.bulgu(pB(s), yerB(s, "dusukdeger_kapsaminda")); });
    });
  kontrol("donem_sonrasi_baslangic", "B Sayfası", "Bilgi", "Dönem sonundan sonra başlayan kiralama var mı?",
    "Sözleşme {sozlesme_no}: Kiralama dönem sonundan sonra başlıyor; bu dönemde bilançoya alınmaz.",
    function (c) {
      var h = hazirla(c);
      herSoz(c, function (s) { if (h.Agecerli && s.c0 > h.ds) c.bulgu(pB(s), yerB(s, "kiralama_baslangici")); }, gecerliSoz);
    });
  kontrol("suresiz_sozlesme_suresi", "B Sayfası", "Hata", "Süresiz sözleşmede sözleşme süresi boş mu?",
    "Sözleşme {sozlesme_no}: Süresiz sözleşmede sözleşme süresi boş bırakılmalıdır.",
    function (c) { herSoz(c, function (s, k) { if (k.kiralama_sure_tipi === "Süresiz" && dolu(k.sozlesme_suresi)) c.bulgu(pB(s), yerB(s, "sozlesme_suresi")); }, gecerliSoz); });
  kontrol("fesih_ayi_sure", "B Sayfası", "Hata", "En erken fesih ayı sözleşme süresinden küçük mü?",
    "Sözleşme {sozlesme_no}: En erken fesih ayı sözleşme süresinden küçük olmalıdır.",
    function (c) {
      herSoz(c, function (s, k) {
        if (k.kiralama_sure_tipi === "Süreli" && evet(k.sozlesme_erkenfesih) && dolu(k.sozlesme_feshedilebiliray) && dolu(k.sozlesme_suresi) &&
          k.sozlesme_feshedilebiliray >= k.sozlesme_suresi) c.bulgu(pB(s), yerB(s, "sozlesme_feshedilebiliray"));
      }, gecerliSoz);
    });
  kontrol("fesih_hakki_yok", "B Sayfası", "Uyarı", "Fesih hakkı yokken fesih ayı veya kullanım süresi girilmiş mi?",
    "Sözleşme {sozlesme_no}: Kiracının fesih hakkı yokken girilen fesih ayı / kullanım süresi dikkate alınmadı; sözleşme süresi kullanıldı.",
    function (c) {
      herSoz(c, function (s, k) {
        if (k.kiralama_sure_tipi === "Süreli" && k.sozlesme_erkenfesih === "Hayır" && (dolu(k.sozlesme_feshedilebiliray) || dolu(k.sozlesme_kullanim_karari)))
          c.bulgu(pB(s), yerB(s, dolu(k.sozlesme_feshedilebiliray) ? "sozlesme_feshedilebiliray" : "sozlesme_kullanim_karari"));
      }, gecerliSoz);
    });
  kontrol("kullanim_araligi", "B Sayfası", "Hata", "Kullanım süresi fesih ayı ile sözleşme süresi arasında mı?",
    "Sözleşme {sozlesme_no}: Makul ölçüde kesin kullanım süresi en erken fesih ayı ile sözleşme süresi arasında olmalıdır.",
    function (c) {
      herSoz(c, function (s, k) {
        var ilgili = k.kiralama_sure_tipi === "Süresiz" || evet(k.sozlesme_erkenfesih);
        if (!ilgili || !dolu(k.sozlesme_kullanim_karari)) return;
        var alt = dolu(k.sozlesme_feshedilebiliray) && k.sozlesme_kullanim_karari < k.sozlesme_feshedilebiliray;
        var ust = k.kiralama_sure_tipi === "Süreli" && dolu(k.sozlesme_suresi) && k.sozlesme_kullanim_karari > k.sozlesme_suresi;
        if (alt || ust) c.bulgu(pB(s), yerB(s, "sozlesme_kullanim_karari"));
      }, gecerliSoz);
    });
  kontrol("suresiz_uzatma", "B Sayfası", "Hata", "Süresiz sözleşmede uzatma opsiyonu boş mu?",
    "Sözleşme {sozlesme_no}: Süresiz sözleşmede uzatma opsiyonu girilemez.",
    function (c) { herSoz(c, function (s, k) { if (k.kiralama_sure_tipi === "Süresiz" && sayi(k.sozlesme_uzatma_opsiyonu) > 0) c.bulgu(pB(s), yerB(s, "sozlesme_uzatma_opsiyonu")); }, gecerliSoz); });
  kontrol("uzatma_opsiyonu_asimi", "B Sayfası", "Hata", "Kesin uzatma, uzatma opsiyonunu aşmıyor mu?",
    "Sözleşme {sozlesme_no}: Makul ölçüde kesin uzatma, sözleşmedeki uzatma opsiyonundan büyük olamaz.",
    function (c) { herSoz(c, function (s, k) { if (sayi(k.sozlesme_uzatma_karari) > sayi(k.sozlesme_uzatma_opsiyonu)) c.bulgu(pB(s), yerB(s, "sozlesme_uzatma_karari")); }, gecerliSoz); });
  kontrol("fesih_ve_uzatma", "B Sayfası", "Hata", "Erken fesih ve uzatma birlikte kesin girilmemiş mi?",
    "Sözleşme {sozlesme_no}: Erken fesih makul ölçüde kesinken uzatma da makul ölçüde kesin girilmiş. İkisinden biri düzeltilmelidir.",
    function (c) { herSoz(c, function (s, k) { if (erkenFesihKesin(s.sure) && sayi(k.sozlesme_uzatma_karari) > 0) c.bulgu(pB(s), yerB(s, "sozlesme_uzatma_karari")); }, gecerliSoz); });
  kontrol("kiralama_suresi_min", "B Sayfası", "Hata", "Hesaplanan kiralama süresi en az 1 ay mı?",
    "Sözleşme {sozlesme_no}: Kiralama süresi hesaplanamadı veya 1 aydan kısa. Süre alanlarını kontrol edin.",
    function (c) { herSoz(c, function (s) { if (s.Q < 1) c.bulgu(pB(s), yerB(s, "kiralama_sure_tipi")); }, gecerliSoz); });
  kontrol("iskonto_zorunlu", "B Sayfası", "Hata", "Muaf olmayan sözleşmede iskonto oranı türü ve oranı girilmiş mi?",
    "Sözleşme {sozlesme_no}: Sözleşme kısa vadeli veya düşük değerli muafiyet kapsamında değil; iskonto oranı türü ve oranı zorunludur.",
    function (c) {
      herSoz(c, function (s, k) {
        if (!c.gecerli("kiralamalar", k, ["sozlesme_iskonto_tipi", "sozlesme_iskonto_orani"])) return;
        if (!dolu(k.sozlesme_iskonto_tipi)) c.bulgu(pB(s), yerB(s, "sozlesme_iskonto_tipi"));
        if (!dolu(k.sozlesme_iskonto_orani)) c.bulgu(pB(s), yerB(s, "sozlesme_iskonto_orani"));
      }, function (s) { return s.gecerli && hazirla(c).Agecerli && !s.muaf; });
    });
  kontrol("iskonto_yuksek", "B Sayfası", "Uyarı", "İskonto oranı %50'yi aşıyor mu?",
    "Sözleşme {sozlesme_no}: İskonto oranı %50'nin üzerinde. Doğruluğunu kontrol edin.",
    function (c) { herSoz(c, function (s, k) { if (typeof k.sozlesme_iskonto_orani === "number" && k.sozlesme_iskonto_orani > 0.5) c.bulgu(pB(s), yerB(s, "sozlesme_iskonto_orani")); }); });
  kontrol("kisa_vadeli_bilgi", "B Sayfası", "Bilgi", "Kısa vadeli muafiyet uygulanan sözleşmeler",
    "Sözleşme {sozlesme_no}: Kiralama süresi 12 ay veya kısa ve satın alma opsiyonu yok; kısa vadeli muafiyet uygulandı.",
    function (c) { herSoz(c, function (s) { if (s.muaf === "Kısa vadeli") c.bulgu(pB(s)); }, gecerliSoz); });
  kontrol("satinalma_kisa_vade", "B Sayfası", "Bilgi", "Satın alma opsiyonu nedeniyle kısa vadeli sayılmayan sözleşmeler",
    "Sözleşme {sozlesme_no}: Kiralama süresi 12 ay veya kısa ancak satın alma opsiyonu var (kullanılması kesin olmasa da); kısa vadeli muafiyet uygulanmadı, sözleşme bilançoya alındı.",
    function (c) {
      var h = hazirla(c);
      herSoz(c, function (s, k) { if (h.Agecerli && evet(h.A.muafiyet_kisavade) && s.Q >= 1 && s.Q <= 12 && evet(k.satinalma_opsiyonu_var) && !s.muaf) c.bulgu(pB(s)); }, gecerliSoz);
    });
  kontrol("restorasyon_tarihi_once", "B Sayfası", "Hata", "Restorasyon tarihi kiralama başlangıcından sonra mı?",
    "Sözleşme {sozlesme_no}: Restorasyon tarihi kiralama başlangıcından önce olamaz.",
    function (c) {
      herSoz(c, function (s, k) {
        if (c.gecerli("kiralamalar", k, ["baslangic_restorasyon_tarihi"]) && dolu(k.baslangic_restorasyon_tarihi) && T().gun(k.baslangic_restorasyon_tarihi) < s.c0)
          c.bulgu(pB(s), yerB(s, "baslangic_restorasyon_tarihi"));
      }, gecerliSoz);
    });
  kontrol("restorasyon_tarihi_uzak", "B Sayfası", "Uyarı", "Restorasyon tarihi kiralama bitişine yakın mı (±3 ay)?",
    "Sözleşme {sozlesme_no}: Restorasyon tarihi kiralama bitişinden 3 aydan fazla farklı. Doğruluğunu kontrol edin.",
    function (c) {
      herSoz(c, function (s, k) {
        if (s.E == null || !c.gecerli("kiralamalar", k, ["baslangic_restorasyon_tarihi"]) || !dolu(k.baslangic_restorasyon_tarihi)) return;
        var g = T().gun(k.baslangic_restorasyon_tarihi);
        if (g < T().ayEkle(s.E, -3) || g > T().ayEkle(s.E, 3)) c.bulgu(pB(s), yerB(s, "baslangic_restorasyon_tarihi"));
      }, gecerliSoz);
    });
  kontrol("satinalma_tarihi", "B Sayfası", "Hata", "Satın alma opsiyonu tarihi kiralama süresi içinde mi?",
    "Sözleşme {sozlesme_no}: Satın alma opsiyonu tarihi kiralama başlangıcı ile kiralama bitişi arasında olmalıdır.",
    function (c) {
      herSoz(c, function (s, k) {
        if (s.E == null || !c.gecerli("kiralamalar", k, ["satinalma_tarihi"]) || !dolu(k.satinalma_tarihi)) return;
        var g = T().gun(k.satinalma_tarihi);
        if (g < s.c0 || g > s.E + 1) c.bulgu(pB(s), yerB(s, "satinalma_tarihi"));
      }, gecerliSoz);
    });
  kontrol("satinalma_uzatma", "B Sayfası", "Uyarı", "Satın alma opsiyonu ile kesin uzatma birlikte girilmiş mi?",
    "Sözleşme {sozlesme_no}: Hem satın alma opsiyonu hem uzatma makul ölçüde kesin girilmiş. Doğruluğunu kontrol edin.",
    function (c) { herSoz(c, function (s, k) { if (sayi(k.satinalma_bedeli) > 0 && sayi(k.sozlesme_uzatma_karari) > 0) c.bulgu(pB(s), yerB(s, "satinalma_bedeli")); }, gecerliSoz); });
  kontrol("kdg_mulkiyet", "B Sayfası", "Uyarı", "KDG, mülkiyet devri veya satın alma ile birlikte girilmiş mi?",
    "Sözleşme {sozlesme_no}: Varlık kiracıya geçiyorken kalıntı değer garantisi girilmiş. Doğruluğunu kontrol edin.",
    function (c) {
      herSoz(c, function (s, k) {
        if (!c.gecerli("kiralamalar", k, ["kalintideger_odenecek", "suresonu_mulkiyet_devri"])) return;
        if (sayi(k.kalintideger_odenecek) > 0 && (evet(k.suresonu_mulkiyet_devri) || sayi(k.satinalma_bedeli) > 0)) c.bulgu(pB(s), yerB(s, "kalintideger_odenecek"));
      }, gecerliSoz);
    });
  kontrol("fesih_cezasi", "B Sayfası", "Hata", "Fesih cezası yalnızca erken fesih kesinse mi girilmiş?",
    "Sözleşme {sozlesme_no}: Kiralama süresi erken feshi yansıtmadığı için fesih cezası girilemez.",
    function (c) {
      herSoz(c, function (s, k) {
        if (c.gecerli("kiralamalar", k, ["fesihceza_odenecek"]) && sayi(k.fesihceza_odenecek) > 0 && !erkenFesihKesin(s.sure)) c.bulgu(pB(s), yerB(s, "fesihceza_odenecek"));
      }, gecerliSoz);
    });
  kontrol("faydali_omur_kisa", "B Sayfası", "Bilgi", "Faydalı ömrü kiralama süresinden kısa olan sözleşmeler",
    "Sözleşme {sozlesme_no}: Faydalı ömür kiralama süresinden kısa; amortisman faydalı ömür üzerinden yapıldı.",
    function (c) {
      herSoz(c, function (s, k) {
        if (!c.gecerli("kiralamalar", k, ["varlik_faydaliomur", "suresonu_mulkiyet_devri"]) || !dolu(k.varlik_faydaliomur)) return;
        if (!evet(k.suresonu_mulkiyet_devri) && !(sayi(k.satinalma_bedeli) > 0) && k.varlik_faydaliomur < s.Q) c.bulgu(pB(s));
      }, bilancoda(c));
    });
  kontrol("faydali_omur_zorunlu", "B Sayfası", "Hata", "Mülkiyet devri veya satın alma opsiyonu varsa faydalı ömür girilmiş mi? (arsa hariç)",
    "Sözleşme {sozlesme_no}: Mülkiyet devri veya satın alma opsiyonu olduğu için faydalı ömür zorunludur (Arsa ve Araziler hariç).",
    function (c) {
      herSoz(c, function (s, k) {
        if (!c.gecerli("kiralamalar", k, ["varlik_faydaliomur", "suresonu_mulkiyet_devri", "varlik_sinifi"])) return;
        if ((evet(k.suresonu_mulkiyet_devri) || sayi(k.satinalma_bedeli) > 0) && k.varlik_sinifi !== ARSA && !dolu(k.varlik_faydaliomur))
          c.bulgu(pB(s), yerB(s, "varlik_faydaliomur"));
      }, function (s) { return s.gecerli && !s.muaf; });
    });

  /* ======================= C sayfası ======================= */
  function herDeg(c, fn, sadeceGecerli) {
    hazirla(c).sira.forEach(function (s) {
      if (!s.gecerli) return;
      s.degs.forEach(function (d) { if (!sadeceGecerli || c.gecerli("degisiklikler", d, DEG_ALANLARI)) fn(d, s); });
    });
  }
  kontrol("degisiklik_sozlesme_var", "C Sayfası", "Hata", "Değişikliklerdeki sözleşmeler Kiralamalar sayfasında var mı?",
    "C sayfasındaki her bir sözleşme, B sayfasında olmalıdır ({sozlesme_no} bulunamadı).",
    function (c) {
      var h = hazirla(c);
      (c.veri.degisiklikler || []).forEach(function (d) {
        if (dolu(d.degisiklik_sozlesme_no) && !R.MerkezKontrol.hamMi(d.degisiklik_sozlesme_no) && !h.sozler[d.degisiklik_sozlesme_no])
          c.bulgu({ sozlesme_no: d.degisiklik_sozlesme_no }, yerC(d, "degisiklik_sozlesme_no"));
      });
    });
  kontrol("muaf_degisiklik", "C Sayfası", "Hata", "Muaf sözleşmeye değişiklik girilmemiş mi?",
    "Sözleşme {sozlesme_no}: Kısa vadeli veya düşük değerli muaf sözleşmeye değişiklik girilmiş. Değişiklik yeni kiralama olarak Kiralamalar sayfasına girilmelidir.",
    function (c) { herDeg(c, function (d, s) { if (s.muaf) c.bulgu(pC(d), yerC(d, "degisiklik_sozlesme_no")); }); });
  kontrol("detay_tur", "C Sayfası", "Hata", "Değişiklik detayı değişiklik türüne ait mi?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Seçilen detay, seçilen değişiklik türüne ait değil.",
    function (c) {
      var reg = c.reg, alan = c.sayfa.degisiklikler.alanlar.filter(function (a) { return a.kod === "degisiklik_detayi"; })[0];
      (c.veri.degisiklikler || []).forEach(function (d) {
        if (!dolu(d.degisiklik_detayi) || !c.gecerli("degisiklikler", d, ["degisiklik_turu", "degisiklik_detayi"]) || !dolu(d.degisiklik_turu)) return;
        var bl = alan.bagimliListe, liste = reg.listeler[bl.eslesme[d.degisiklik_turu] || bl.diger];
        if (liste.indexOf(d.degisiklik_detayi) === -1) c.bulgu(pC(d), yerC(d, "degisiklik_detayi"));
      });
    });
  kontrol("olcum_baslangic", "C Sayfası", "Hata", "Ölçüm tarihi kiralama başlangıcından sonra mı?",
    "Değişiklik (Sözleşme {sozlesme_no}): Ölçüm tarihi kiralama başlangıcından sonra olmalıdır; başlangıç günü veya öncesi olamaz. Başlangıçtaki koşullar B sayfasına girilir.",
    function (c) { herDeg(c, function (d, s) { if (typeof d.olcum_tarihi === "string" && T().gun(d.olcum_tarihi) <= s.c0) c.bulgu(pC(d), yerC(d, "olcum_tarihi")); }); });
  kontrol("ayni_gun_degisiklik", "C Sayfası", "Hata", "Aynı sözleşmede aynı tarihli birden fazla değişiklik var mı?",
    "Sözleşme {sozlesme_no}: {olcum_tarihi} tarihinde birden fazla değişiklik var. Aynı gündeki değişiklikleri tek satırda birleştirin.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        var gor = {};
        s.degs.forEach(function (d) {
          if (typeof d.olcum_tarihi !== "string") return;
          if (gor[d.olcum_tarihi]) c.bulgu(pC(d), yerC(d, "olcum_tarihi"));
          gor[d.olcum_tarihi] = true;
        });
      });
    });
  kontrol("degisiklik_matrisi", "C Sayfası", "Hata", "Değişiklik detayına göre zorunlu alanlar dolu, girilmemesi gerekenler boş mu? (Değişiklik Matrisi)",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): '{alan}' bu değişiklik detayında {durum}.",
    function (c) {
      var m = c.reg.degisiklikMatrisi, alanlar = c.sayfa.degisiklikler.alanlar;
      (c.veri.degisiklikler || []).forEach(function (d) {
        var satir = m[d.degisiklik_detayi];
        if (!satir) return;
        Object.keys(satir).forEach(function (kod) {
          var v = d[kod], baslik = alanlar.filter(function (a) { return a.kod === kod; })[0].baslik;
          if (R.MerkezKontrol.hamMi(v)) return; // tür hatası merkez kontrolde gösterildi
          if (satir[kod] === "Z" && v == null) c.bulgu({ sozlesme_no: d.degisiklik_sozlesme_no, olcum_tarihi: d.olcum_tarihi, alan: baslik, durum: "zorunludur" }, yerC(d, kod));
          if (satir[kod] === "-" && v != null) c.bulgu({ sozlesme_no: d.degisiklik_sozlesme_no, olcum_tarihi: d.olcum_tarihi, alan: baslik, durum: "girilmez; boş bırakın" }, yerC(d, kod));
        });
      });
    });
  kontrol("sartli_guncel", "C Sayfası", "Hata", "Şartlı değişiklik alanları güncel sözleşme koşullarına göre dolu mu?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Güncel sözleşme koşullarına göre '{alan}' zorunludur.",
    function (c) {
      var m = c.reg.degisiklikMatrisi, basliklar = {};
      c.sayfa.degisiklikler.alanlar.forEach(function (a) { basliklar[a.kod] = a.baslik; });
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli) return;
        sureGecmisi(s).forEach(function (g) {
          var d = g.d, satir = m[d.degisiklik_detayi];
          if (!satir || d.degisiklik_detayi === D.SURE_YD) return; // süre yeniden değerlendirmesi sure_yd_karar kontrolünde
          var fesihVar = g.sonra.tip === "Süresiz" || evet(g.sonra.fesih), uzVar = sayi(g.sonra.uzOps) > 0;
          [["yeni_feshedilebiliray", fesihVar], ["yeni_kullanim_karari", fesihVar], ["yeni_uzatma_karari", uzVar]].forEach(function (x) {
            if (satir[x[0]] === "Ş" && x[1] && d[x[0]] == null) c.bulgu({ sozlesme_no: s.no, olcum_tarihi: d.olcum_tarihi, alan: basliklar[x[0]] }, yerC(d, x[0]));
          });
        });
      });
    });
  kontrol("sure_yd_karar", "C Sayfası", "Hata", "Süre yeniden değerlendirmesinde yeni kullanım süresi veya uzatma kararı girilmiş mi?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Kira süresinin yeniden değerlendirilmesinde yeni kullanım süresi veya yeni uzatma kararı girilmelidir.",
    function (c) {
      (c.veri.degisiklikler || []).forEach(function (d) {
        if (d.degisiklik_detayi === D.SURE_YD && d.yeni_kullanim_karari == null && d.yeni_uzatma_karari == null) c.bulgu(pC(d), yerC(d, "yeni_kullanim_karari"));
      });
    });
  kontrol("yeni_fesih_tutarli", "C Sayfası", "Hata", "Yeni fesih ayı ve kullanım süresi yeni sözleşme süresiyle tutarlı mı?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Yeni fesih ayı ve kullanım süresi, yeni sözleşme süresini aşamaz; kullanım süresi fesih ayından kısa olamaz.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli) return;
        sureGecmisi(s).forEach(function (g) {
          var y = g.sonra, d = g.d;
          if (!(y.tip === "Süresiz" || evet(y.fesih))) return;
          var hata = (y.tip === "Süreli" && dolu(y.fesihAy) && dolu(y.soz) && y.fesihAy >= y.soz) ||
            (dolu(y.kullanim) && dolu(y.fesihAy) && y.kullanim < y.fesihAy) ||
            (y.tip === "Süreli" && dolu(y.kullanim) && dolu(y.soz) && y.kullanim > y.soz);
          if (hata && (dolu(d.yeni_feshedilebiliray) || dolu(d.yeni_kullanim_karari) || dolu(d.yeni_sozlesme_suresi)))
            c.bulgu(pC(d), yerC(d, dolu(d.yeni_kullanim_karari) ? "yeni_kullanim_karari" : dolu(d.yeni_feshedilebiliray) ? "yeni_feshedilebiliray" : "yeni_sozlesme_suresi"));
        });
      });
    });
  kontrol("yeni_uzatma", "C Sayfası", "Hata", "Yeni uzatma kararı opsiyonu aşmıyor ve erken fesihle çelişmiyor mu?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Yeni uzatma kararı opsiyonu aşıyor veya erken fesihle çelişiyor.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli) return;
        sureGecmisi(s).forEach(function (g) {
          var y = g.sonra, d = g.d;
          if (!dolu(d.yeni_uzatma_karari)) return;
          if (sayi(y.uzKarar) > sayi(y.uzOps) || (erkenFesihKesin(y) && sayi(y.uzKarar) > 0)) c.bulgu(pC(d), yerC(d, "yeni_uzatma_karari"));
        });
      });
    });
  kontrol("satinalma_degerlendirme", "C Sayfası", "Hata", "Satın alma opsiyonu değerlendirmesinin bilgileri tam ve tutarlı mı?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Satın alma opsiyonu bilgileri eksik veya tutarsız ({ayrinti}).",
    function (c) {
      herDeg(c, function (d, s) {
        if (d.degisiklik_detayi !== D.SATINALMA || !dolu(d.satinalma_kullanilacak)) return;
        var p = function (a) { return { sozlesme_no: s.no, olcum_tarihi: d.olcum_tarihi, ayrinti: a }; };
        if (evet(d.satinalma_kullanilacak)) {
          if (!dolu(d.yeni_satinalma_bedeli)) c.bulgu(p("bedel girilmeli"), yerC(d, "yeni_satinalma_bedeli"));
          if (!dolu(d.yeni_satinalma_tarihi)) c.bulgu(p("tarih girilmeli"), yerC(d, "yeni_satinalma_tarihi"));
          else if (d.yeni_satinalma_tarihi < d.olcum_tarihi) c.bulgu(p("tarih ölçüm tarihinden önce olamaz"), yerC(d, "yeni_satinalma_tarihi"));
          if (!dolu(d.yeni_faydali_omur) && s.k.varlik_sinifi !== ARSA) c.bulgu(p("faydalı ömür girilmeli; arsa hariç"), yerC(d, "yeni_faydali_omur"));
        } else {
          if (dolu(d.yeni_satinalma_bedeli)) c.bulgu(p("opsiyon kullanılmayacaksa bedel boş olmalı"), yerC(d, "yeni_satinalma_bedeli"));
          if (dolu(d.yeni_satinalma_tarihi)) c.bulgu(p("opsiyon kullanılmayacaksa tarih boş olmalı"), yerC(d, "yeni_satinalma_tarihi"));
        }
      }, true);
    });
  kontrol("sure_yonu", "C Sayfası", "Hata", "Süre uzatmada yeni süre daha uzun, kısaltmada daha kısa mı?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Yeni sözleşme süresi, seçilen değişiklik detayıyla uyumlu değil.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli) return;
        sureGecmisi(s).forEach(function (g) {
          var d = g.d;
          if (!dolu(d.yeni_sozlesme_suresi) || !dolu(g.once.soz)) return;
          if ((d.degisiklik_detayi === D.UZATMA && d.yeni_sozlesme_suresi <= g.once.soz) || (d.degisiklik_detayi === D.KISALTMA && d.yeni_sozlesme_suresi >= g.once.soz))
            c.bulgu(pC(d), yerC(d, "yeni_sozlesme_suresi"));
        });
      });
    });
  kontrol("yeni_bitis_olcum", "C Sayfası", "Hata", "Değişiklik sonrası kiralama bitişi ölçüm tarihinden sonra mı?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Yeni bitiş tarihi ölçüm tarihinden önce. Fesih bugün gerçekleşiyorsa 'Sözleşmenin Tamamen Feshedilmesi' seçin.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli) return;
        sureGecmisi(s).forEach(function (g) {
          var d = g.d, q = TR().kiralamaSuresi(g.sonra);
          if (d.degisiklik_detayi === D.FESIH || q < 1) return;
          if (TR().bitis(s.c0, q) < T().gun(d.olcum_tarihi)) c.bulgu(pC(d), yerC(d, "yeni_sozlesme_suresi"));
        });
      });
    });
  kontrol("fesih_sonrasi", "C Sayfası", "Hata", "Tamamen feshedilen sözleşmeye sonradan değişiklik girilmemiş mi?",
    "Sözleşme {sozlesme_no}: Tamamen feshedilen sözleşme için sonraki tarihte değişiklik girilmiş.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        var fesih = false;
        s.degs.forEach(function (d) { if (fesih) c.bulgu(pC(d), yerC(d, "olcum_tarihi")); if (d.degisiklik_detayi === D.FESIH) fesih = true; });
      });
    });
  kontrol("yeni_plan_versiyon", "C Sayfası", "Hata", "Yeni ödeme planı gerektiren değişikliklerin D sayfasında versiyonu var mı?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Bu değişiklik yeni ödeme planı gerektiriyor; D sayfasında versiyon {versiyon} bulunamadı.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.plan) return;
        s.degs.forEach(function (d) {
          var v = s.degs.indexOf(d) + 1; // versiyon = ölçüm tarihine göre sıra
          if (YENI_PLAN_GEREKIR.indexOf(d.degisiklik_detayi) !== -1 && !s.plan[v])
            c.bulgu({ sozlesme_no: s.no, olcum_tarihi: d.olcum_tarihi, versiyon: v }, yerC(d, "degisiklik_detayi"));
        });
      });
    });
  kontrol("kisalan_sure_plan", "C Sayfası", "Hata", "Süre kısaldığında eski ödeme planı yeni bitişten sonraya uzanıyorsa yeni ödeme planı girilmiş mi?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Kiralama bitişi {bitis} tarihine çekildi, ancak geçerli ödeme planında bu tarihten sonra ödeme var. Yeni bitişe kadar yapılacak ödemeleri D sayfasına versiyon {versiyon} olarak girin (bitişten sonraki gün ödenecek vade sonu kirası varsa onu da).",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli || !s.plan) return;
        sureGecmisi(s).forEach(function (g, i) {
          var d = g.d, v = i + 1;
          if (d.degisiklik_detayi === D.FESIH || s.plan[v]) return; // kendi planı varsa kullanıcı ödemeleri açıkça girmiştir
          var qOnce = TR().kiralamaSuresi(g.once), qSonra = TR().kiralamaSuresi(g.sonra);
          if (!(qSonra >= 1) || !(qSonra < qOnce)) return;
          var yeniE = TR().bitis(s.c0, qSonra);
          if (TR().planBul(s.plan, v).some(function (p) { return p.g > yeniE; }))
            c.bulgu({ sozlesme_no: s.no, olcum_tarihi: d.olcum_tarihi, bitis: T().iso(yeniE), versiyon: v }, yerC(d, "degisiklik_detayi"));
        });
      });
    });
  kontrol("donem_sonrasi_degisiklik", "C Sayfası", "Bilgi", "Dönem sonundan sonraki değişiklikler (bu dönemin hesabına alınmaz)",
    "Sözleşme {sozlesme_no}: {olcum_tarihi} tarihli değişiklik dönem sonundan sonra; bu dönemin hesaplamasına alınmadı.",
    function (c) {
      var h = hazirla(c);
      if (!h.Agecerli) return;
      herDeg(c, function (d) { if (typeof d.olcum_tarihi === "string" && T().gun(d.olcum_tarihi) > h.ds) c.bulgu(pC(d), yerC(d, "olcum_tarihi")); });
    });

  /* ======================= D sayfası ======================= */
  kontrol("odeme_sozlesme_var", "D Sayfası", "Hata", "Ödemelerdeki sözleşmeler Kiralamalar sayfasında var mı?",
    "D sayfasındaki her bir sözleşme, B sayfasında olmalıdır ({sozlesme_no} bulunamadı).",
    function (c) {
      var h = hazirla(c);
      (c.veri.odemeler || []).forEach(function (o) {
        if (dolu(o.odeme_sozlesme_no) && !R.MerkezKontrol.hamMi(o.odeme_sozlesme_no) && !h.sozler[o.odeme_sozlesme_no]) c.bulgu({ sozlesme_no: o.odeme_sozlesme_no }, yerD(o, "odeme_sozlesme_no"));
      });
    });
  kontrol("versiyon_karsilik", "D Sayfası", "Hata", "Her ödeme versiyonunun C sayfasında karşılığı olan bir değişiklik var mı?",
    "Sözleşme {sozlesme_no}: D sayfasında versiyon {versiyon} var, ancak C sayfasında bu sözleşmenin {versiyon}. değişikliği yok. Değişikliği girin ya da versiyon numarasını düzeltin.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        s.odemeler.forEach(function (o) {
          if (typeof o.odeme_versiyon === "number" && o.odeme_versiyon > s.degs.length) c.bulgu({ sozlesme_no: s.no, versiyon: o.odeme_versiyon }, yerD(o, "odeme_versiyon"));
        });
      });
    });
  kontrol("versiyon0", "D Sayfası", "Hata", "Bilançoya alınan her sözleşmenin ilk ödeme planı (versiyon 0) var mı?",
    "Sözleşme {sozlesme_no}: Ödeme planı (versiyon 0) bulunamadı.",
    function (c) { herSoz(c, function (s) { if (!s.odemeler.some(function (o) { return o.odeme_versiyon === 0; })) c.bulgu(pB(s), yerB(s, "sozlesme_no")); }, bilancoda(c)); });
  kontrol("odeme_baslangic", "D Sayfası", "Hata", "İlk ödeme tarihleri kiralama başlangıcından sonra mı?",
    "Sözleşme {sozlesme_no}: Kiralama başlangıcından önceki ödemeler B sayfasındaki 'Başlangıçtan Önce Ödenmiş Kira' sütununa girilmelidir.",
    function (c) {
      herSoz(c, function (s) {
        s.odemeler.forEach(function (o) { if (typeof o.ilk_odeme_tarihi === "string" && T().gun(o.ilk_odeme_tarihi) < s.c0) c.bulgu(pB(s), yerD(o, "ilk_odeme_tarihi")); });
      }, gecerliSoz);
    });
  kontrol("tek_seferlik", "D Sayfası", "Hata", "Tek seferlik ödemelerde ödeme adedi 1 mi?",
    "Sözleşme {sozlesme_no}: Tek seferlik ödemede ödeme adedi 1 olmalıdır.",
    function (c) {
      (c.veri.odemeler || []).forEach(function (o) {
        if (o.odeme_sikligi === "Tek Seferlik" && typeof o.odeme_adedi === "number" && o.odeme_adedi !== 1) c.bulgu({ sozlesme_no: o.odeme_sozlesme_no }, yerD(o, "odeme_adedi"));
      });
    });
  kontrol("versiyon_olcum", "D Sayfası", "Hata", "Değişiklik sonrası planlar ölçüm tarihinden önceye tarihli ödeme içermiyor mu?",
    "Sözleşme {sozlesme_no}: Versiyon {versiyon} ölçüm tarihinden önceye tarihli ödeme içeriyor.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        s.odemeler.forEach(function (o) {
          var d = s.degs[o.odeme_versiyon - 1];
          if (o.odeme_versiyon > 0 && d && typeof d.olcum_tarihi === "string" && typeof o.ilk_odeme_tarihi === "string" && o.ilk_odeme_tarihi < d.olcum_tarihi)
            c.bulgu({ sozlesme_no: s.no, versiyon: o.odeme_versiyon }, yerD(o, "ilk_odeme_tarihi"));
        });
      });
    });

  // Bir versiyondaki satırların tarih aralıkları (dönemli satırlar)
  function satirAraliklari(s, versiyon) {
    return s.odemeler.filter(function (o) { return o.odeme_versiyon === versiyon && o.odeme_sikligi !== "Tek Seferlik"; }).map(function (o) {
      var ilk = T().gun(o.ilk_odeme_tarihi), ay = TR().SIKLIK_AY[o.odeme_sikligi];
      return { o: o, ilk: ilk, son: T().odemeTarihi(ilk, (o.odeme_adedi - 1) * ay), ay: ay };
    }).sort(function (a, b) { return a.ilk - b.ilk; });
  }
  function trT(iso) { var p = String(iso).split("-"); return p[2] + "." + p[1] + "." + p[0]; }
  function versiyonlar(s) { return Object.keys(s.plan || {}).map(Number).sort(function (a, b) { return a - b; }); }
  // Her versiyonda (0: B sayfası, i: i. değişiklik sonrası) kullanılacak satın alma opsiyonunun tarihi (gün) veya null
  function satinTarihleri(s, k) {
    var satin = sayi(k.satinalma_bedeli) > 0 && typeof k.satinalma_tarihi === "string" ? T().gun(k.satinalma_tarihi) : null;
    var durum = [satin];
    s.degs.forEach(function (d) {
      if (d.degisiklik_detayi === D.SATINALMA) satin = evet(d.satinalma_kullanilacak) && typeof d.yeni_satinalma_tarihi === "string" ? T().gun(d.yeni_satinalma_tarihi) : null;
      durum.push(satin);
    });
    return durum;
  }

  kontrol("plan_bosluk", "D Sayfası", "Uyarı", "Ödeme planında boşluk var mı?",
    "Sözleşme {sozlesme_no}: {baslangic} – {bitis} arasında ödeme yok. Kirasız dönemse 0 tutarla girin.",
    function (c) {
      herSoz(c, function (s) {
        if (!s.plan) return;
        versiyonlar(s).forEach(function (v) {
          var a = satirAraliklari(s, v);
          for (var i = 1; i < a.length; i++) {
            var beklenen = T().odemeTarihi(a[i - 1].son, a[i - 1].ay);
            if (a[i].ilk > beklenen) c.bulgu({ sozlesme_no: s.no, baslangic: T().iso(beklenen), bitis: T().iso(a[i].ilk - 1) }, yerD(a[i].o, "ilk_odeme_tarihi"));
          }
        });
      }, gecerliSoz);
    });
  kontrol("plan_cakisma", "D Sayfası", "Hata", "Ödeme planında aynı sıklıkta, aynı dönemi kapsayan iki satır var mı?",
    "Sözleşme {sozlesme_no}: {baslangic} – {bitis} dönemi aynı sıklıkta iki satırda girilmiş (çift sayım). Aynı sıklıktaki ödeme bileşenlerini (ör. kira ve sabit hizmet bedeli) tek satırda toplam tutarla girin.",
    function (c) {
      herSoz(c, function (s) {
        if (!s.plan) return;
        versiyonlar(s).forEach(function (v) {
          var a = satirAraliklari(s, v);
          for (var i = 0; i < a.length; i++) for (var j = i + 1; j < a.length; j++) {
            var bas = Math.max(a[i].ilk, a[j].ilk), son = Math.min(a[i].son, a[j].son);
            if (bas <= son && a[i].ay === a[j].ay) c.bulgu({ sozlesme_no: s.no, baslangic: T().iso(bas), bitis: T().iso(son) }, yerD(a[j].o, "ilk_odeme_tarihi"));
          }
        });
      }, gecerliSoz);
    });
  kontrol("plan_kapsam", "D Sayfası", "Uyarı", "Ödeme planı kiralama süresinin sonuna kadar gidiyor mu?",
    "Sözleşme {sozlesme_no}: {beklenen_tarih} tarihinde beklenen düzenli ödeme ve sonrası yok.{ek} Endekse bağlı kirada tüm süreyi bugünkü tutarla girin; artışları C sayfasından güncelleyin.",
    function (c) {
      herSoz(c, function (s) {
        if (!s.plan || !s.degGecerli) return;
        var g = sureGecmisi(s), son = g.length ? g[g.length - 1].sonra : s.sure;
        if (g.length && g[g.length - 1].d.degisiklik_detayi === D.FESIH) return;
        var q = TR().kiralamaSuresi(son);
        if (q < 1) return;
        var E = TR().bitis(s.c0, q), v = versiyonlar(s).filter(function (x) { return x <= s.degs.length; }).pop();
        // Kullanılacak satın alma opsiyonu varsa kira, satın alma tarihinden önceki son güne kadar ödenir
        var satin = satinTarihleri(s, s.k)[s.degs.length];
        if (satin != null) E = Math.min(E, satin - 1);
        var a = satirAraliklari(s, v);
        if (!a.length) return;
        var sonA = a[a.length - 1], beklenen = T().odemeTarihi(sonA.son, sonA.ay);
        if (beklenen > E) return;
        // Tek seferlik ödemeler kapsam hesabına girmez (hangi dönemi kapsadığı bilinmez); varsa kullanıcıya gösterilir
        var tek = s.odemeler.filter(function (o) {
          var g = typeof o.ilk_odeme_tarihi === "string" ? T().gun(o.ilk_odeme_tarihi) : null;
          return o.odeme_versiyon === v && o.odeme_sikligi === "Tek Seferlik" && g != null && g >= beklenen && g <= E + 1;
        }).map(function (o) { return trT(o.ilk_odeme_tarihi); });
        var ek = tek.length ? " " + tek.join(", ") + " tarihinde tek seferlik ödeme var; kalan dönemi kapsıyorsa bu uyarıyı dikkate almayın." : "";
        c.bulgu({ sozlesme_no: s.no, beklenen_tarih: T().iso(beklenen), ek: ek }, yerD(sonA.o, "odeme_adedi"));
      }, bilancoda(c));
    });
  kontrol("bitis_sonrasi_odeme", "D Sayfası", "Uyarı", "Kiralama bitişinden sonraki ilk günden sonra tarihli ödeme var mı?",
    "Sözleşme {sozlesme_no}: Kiralama bitişinden sonraki ilk günden sonra tarihli ödemeler dikkate alınmadı. Makul ölçüde kesin olmayan uzatma döneminin ödemeleri girilmemelidir; opsiyon kesinleşince C sayfasından yeni versiyonla eklenir.",
    function (c) {
      herSoz(c, function (s) {
        if (!s.plan || !s.degGecerli) return;
        var g = sureGecmisi(s), durumlar = [s.sure].concat(g.map(function (x) { return x.sonra; }));
        var bulundu = null;
        versiyonlar(s).forEach(function (v) {
          var d = durumlar[v];
          if (!d || bulundu) return;
          var q = TR().kiralamaSuresi(d);
          if (q < 1) return;
          var E = TR().bitis(s.c0, q);
          (s.plan[v] || []).forEach(function (p) { if (!bulundu && p.g > E + 1) bulundu = p; });
        });
        if (bulundu) c.bulgu(pB(s), { anahtar: "odemeler", satir: bulundu.satirlar[0], alan: "ilk_odeme_tarihi" });
      }, bilancoda(c));
    });
  kontrol("sifir_tutar", "D Sayfası", "Bilgi", "0 tutarlı ödeme satırı olan sözleşmeler (kirasız dönem)",
    "Sözleşme {sozlesme_no}: {adet} ödeme satırının tutarı 0; bu dönemler kirasız dönem olarak hesaplandı.",
    function (c) {
      var gruplar = {}, sira = [];
      (c.veri.odemeler || []).forEach(function (o) {
        if (o.odeme_tutari !== 0) return;
        var no = o.odeme_sozlesme_no;
        if (!gruplar[no]) { gruplar[no] = []; sira.push(no); }
        gruplar[no].push(o);
      });
      sira.forEach(function (no) { c.bulgu({ sozlesme_no: no, adet: gruplar[no].length }, yerD(gruplar[no][0], "odeme_tutari")); });
    });
  kontrol("ilk_kira_cift", "D Sayfası", "Uyarı", "İlk dönem kirası iki yerde girilmiş olabilir mi?",
    "Sözleşme {sozlesme_no}: İlk dönemin kirası iki yerde girilmiş olabilir; çift sayımı kontrol edin.",
    function (c) {
      herSoz(c, function (s, k) {
        if (!s.plan || !c.gecerli("kiralamalar", k, ["baslangic_nakit"]) || !(sayi(k.baslangic_nakit) > 0)) return;
        if ((s.plan[0] || []).some(function (p) { return p.g === s.c0 && p.tutar > 0; })) c.bulgu(pB(s), yerB(s, "baslangic_nakit"));
      }, gecerliSoz);
    });

  /* ======================= E sayfası ======================= */
  function kurSerileri(c) {
    var seri = {};
    (c.veri.kurlar || []).forEach(function (r) {
      if (typeof r.kur_tarihi !== "string") return;
      var g = T().gun(r.kur_tarihi);
      Object.keys(r).forEach(function (k) {
        if (k.indexOf("kur_") !== 0 || k === "kur_tarihi" || typeof r[k] !== "number" || !(r[k] > 0)) return;
        (seri[k.slice(4)] = seri[k.slice(4)] || []).push(g);
      });
    });
    Object.keys(seri).forEach(function (pb) { seri[pb].sort(function (a, b) { return a - b; }); });
    return seri;
  }
  function oncekiKur(dizi, g) { // g veya öncesindeki son kur günü; yoksa null
    var lo = 0, hi = dizi.length - 1, s = null;
    while (lo <= hi) { var m = (lo + hi) >> 1; if (dizi[m] <= g) { s = dizi[m]; lo = m + 1; } else hi = m - 1; }
    return s;
  }
  // Kur gereken para birimleri ve ilk gün: sözleşme PB'si fonksiyonel PB'den farklıysa
  function kurIhtiyaclari(c) {
    var h = hazirla(c), fpb = h.A.fonksiyonel_pb, out = [];
    if (!h.Agecerli) return out;
    herSoz(c, function (s, k) {
      if (!c.gecerli("kiralamalar", k, ["sozlesme_pb"]) || !dolu(k.sozlesme_pb) || k.sozlesme_pb === fpb || s.c0 > h.ds) return;
      var ilk = s.muaf ? Math.max(s.c0, h.db) : s.c0;
      [k.sozlesme_pb, fpb].forEach(function (pb) { if (pb !== "TRY") out.push({ s: s, pb: pb, ilk: ilk }); });
    }, gecerliSoz);
    return out;
  }
  kontrol("kur_tarih_benzersiz", "E Sayfası", "Hata", "Kur tarihleri benzersiz mi?",
    "E sayfasında aynı tarih birden fazla kez girilmiş ({tarih}).",
    function (c) {
      var gor = {};
      (c.veri.kurlar || []).forEach(function (r) {
        if (typeof r.kur_tarihi !== "string") return;
        if (gor[r.kur_tarihi]) c.bulgu({ tarih: r.kur_tarihi }, { anahtar: "kurlar", satir: r._satir, alan: "kur_tarihi" });
        gor[r.kur_tarihi] = true;
      });
    });
  kontrol("kur_var", "E Sayfası", "Hata", "Dövizli sözleşmeler için başlangıç tarihinde veya öncesinde kur var mı?",
    "Sözleşme {sozlesme_no}: {para_birimi} için {tarih} tarihinde veya öncesinde kur bulunamadı.",
    function (c) {
      var seri = kurSerileri(c);
      kurIhtiyaclari(c).forEach(function (x) {
        if (oncekiKur(seri[x.pb] || [], x.ilk) == null) c.bulgu({ sozlesme_no: x.s.no, para_birimi: x.pb, tarih: T().iso(x.ilk) }, yerB(x.s, "sozlesme_pb"));
      });
    });
  kontrol("kur_guncel", "E Sayfası", "Uyarı", "Kullanılan kurlar güncel mi? (her ay sonu için en yakın kur 5 günden eski olmamalı)",
    "{para_birimi}: {sayi} ay sonunda kullanılacak kur {gun} günden eski (ilk: {tarih}). Eksik kurları E sayfasına girin.",
    function (c) {
      var h = hazirla(c), seri = kurSerileri(c), pbIlk = {};
      kurIhtiyaclari(c).forEach(function (x) { pbIlk[x.pb] = Math.min(pbIlk[x.pb] == null ? Infinity : pbIlk[x.pb], x.ilk); });
      Object.keys(pbIlk).forEach(function (pb) {
        var dizi = seri[pb] || [], eski = [];
        if (!dizi.length) return; // kur_var zaten hata veriyor
        for (var m = T().aySonu(pbIlk[pb], 0); m <= h.ds; m = T().aySonu(m + 1, 0)) {
          var k = oncekiKur(dizi, m);
          if (k != null && m - k > KUR_ESKIME_GUN) eski.push(m);
        }
        if (eski.length) c.bulgu({ para_birimi: pb, sayi: eski.length, gun: KUR_ESKIME_GUN, tarih: T().iso(eski[0]) });
      });
    });

  /* ======================= Sonradan eklenen kontroller =======================
     Numaralar dosyadaki sıradan geldiği için yeni kontroller sona eklenir; mevcut numaralar değişmez. */
  kontrol("fesih_bedeli_kesin", "C Sayfası", "Hata", "Fesih bedeli yalnızca yeni kararlara göre erken fesih kesinse mi girilmiş?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Yeni kararlara göre erken fesih kesin değil; fesih cezası ödenmeyeceği için fesih bedeli girilemez. Fesihten vazgeçildiyse önceki ceza otomatik olarak kaldırılır.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli) return;
        sureGecmisi(s).forEach(function (g) {
          var d = g.d;
          if (d.degisiklik_detayi === D.SURE_YD && sayi(d.fesih_bedeli) > 0 && !erkenFesihKesin(g.sonra)) c.bulgu(pC(d), yerC(d, "fesih_bedeli"));
        });
      });
    });
  kontrol("plan_versiyon_bosluk", "D Sayfası", "Hata", "Değişiklik sonrası ödeme planı, değişiklikten sonraki ilk ödemeden başlıyor mu?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Versiyon {versiyon} ilk ödemesi {ilk_tarih}, ancak önceki plana göre {beklenen_tarih} tarihinde ödeme vardı. Yeni versiyon, değişiklikten sonraki bütün ödemeleri içermelidir; kirasız dönemse 0 tutarla girin.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli || !s.plan) return;
        var gecmis = sureGecmisi(s);
        s.degs.forEach(function (d, i) {
          var v = i + 1, yeni = s.plan[v];
          if (!yeni || !yeni.length || d.degisiklik_detayi === D.FESIH) return;
          var t = T().gun(d.olcum_tarihi), q = TR().kiralamaSuresi(gecmis[i].sonra);
          var yeniE = q >= 1 ? TR().bitis(s.c0, q) : null;
          var sonraki = null;
          TR().planBul(s.plan, v - 1).forEach(function (p) { if (p.g > t && (sonraki == null || p.g < sonraki)) sonraki = p.g; });
          if (sonraki == null || (yeniE != null && sonraki > yeniE + 1)) return;
          var ilk = yeni.reduce(function (m, p) { return Math.min(m, p.g); }, Infinity);
          if (ilk > sonraki) c.bulgu({ sozlesme_no: s.no, olcum_tarihi: d.olcum_tarihi, versiyon: v, ilk_tarih: T().iso(ilk), beklenen_tarih: T().iso(sonraki) },
            { anahtar: "odemeler", satir: yeni[0].satirlar[0], alan: "ilk_odeme_tarihi" });
        });
      });
    });
  kontrol("satinalma_sonrasi_odeme", "D Sayfası", "Hata", "Kullanılacak satın alma opsiyonunun tarihinden sonra kira ödemesi var mı?",
    "Sözleşme {sozlesme_no}: Satın alma opsiyonu {tarih} tarihinde kullanılacak, ancak ödeme planında bu tarihten sonra ödeme var ({odeme_tarihi}). Satın almadan sonra kira ödenmez; bu tutar satın almanın parçasıysa satın alma bedeline ekleyin.",
    function (c) {
      herSoz(c, function (s, k) {
        if (!s.plan || !s.degGecerli) return;
        var durum = satinTarihleri(s, k);
        var bulundu = null;
        durum.forEach(function (g, v) {
          if (g == null || bulundu || !s.plan[v]) return;
          s.plan[v].forEach(function (p) { if (!bulundu && p.g > g) bulundu = { p: p, g: g }; });
        });
        if (bulundu) c.bulgu({ sozlesme_no: s.no, tarih: T().iso(bulundu.g), odeme_tarihi: T().iso(bulundu.p.g) },
          { anahtar: "odemeler", satir: bulundu.p.satirlar[0], alan: "ilk_odeme_tarihi" });
      }, gecerliSoz);
    });
  kontrol("kur_bir", "E Sayfası", "Hata", "Gereken para birimlerinde tam 1 girilmiş kur var mı?",
    "{para_birimi} sütununda {sayi} gün için kur tam 1 (ilk: {tarih}). TL karşısında kuru 1 olan döviz yoktur; gerçek kurları girin veya hücreyi boş bırakın.",
    function (c) {
      var gerek = {};
      kurIhtiyaclari(c).forEach(function (x) { gerek[x.pb] = true; });
      Object.keys(gerek).forEach(function (pb) {
        var say = 0, ilk = null;
        (c.veri.kurlar || []).forEach(function (r) {
          if (r["kur_" + pb] === 1 && typeof r.kur_tarihi === "string") { say++; if (!ilk || r.kur_tarihi < ilk.kur_tarihi) ilk = r; }
        });
        if (say) c.bulgu({ para_birimi: pb, sayi: say, tarih: ilk.kur_tarihi }, { anahtar: "kurlar", satir: ilk._satir, alan: "kur_" + pb });
      });
    });
  kontrol("kur_kritik_gun", "E Sayfası", "Hata", "Başlangıç ve değişiklik günleri için güncel kur var mı? (en yakın kur 5 günden eski olmamalı)",
    "Sözleşme {sozlesme_no}: {para_birimi} için {tarih} ({olay}) tarihinde kullanılacak kur {kur_tarihi} tarihli; {gun} günden eski. Bu kur KHV'de kalıcıdır; E sayfasına o tarihin kurunu girin.",
    function (c) {
      var h = hazirla(c), seri = kurSerileri(c);
      kurIhtiyaclari(c).forEach(function (x) {
        if (x.s.muaf) return;
        var dizi = seri[x.pb] || [];
        if (!dizi.length) return; // kur_var zaten hata veriyor
        var gunler = [{ g: x.s.c0, olay: "kiralama başlangıcı" }];
        x.s.degs.forEach(function (d) {
          if (typeof d.olcum_tarihi === "string" && T().gun(d.olcum_tarihi) <= h.ds) gunler.push({ g: T().gun(d.olcum_tarihi), olay: "değişiklik" });
        });
        gunler.forEach(function (y) {
          var k = oncekiKur(dizi, y.g);
          if (k != null && y.g - k > KUR_ESKIME_GUN)
            c.bulgu({ sozlesme_no: x.s.no, para_birimi: x.pb, tarih: T().iso(y.g), olay: y.olay, kur_tarihi: T().iso(k), gun: KUR_ESKIME_GUN }, yerB(x.s, "sozlesme_pb"));
        });
      });
    });
  kontrol("kur_odeme_guncel", "E Sayfası", "Uyarı", "Dönem içindeki ödeme günleri için güncel kur var mı? (en yakın kur 5 günden eski olmamalı)",
    "Sözleşme {sozlesme_no}: {para_birimi} için {sayi} ödeme gününde kullanılacak kur {gun} günden eski (ilk: {tarih}). Eksik kurları E sayfasına girin.",
    function (c) {
      var h = hazirla(c), seri = kurSerileri(c);
      kurIhtiyaclari(c).forEach(function (x) {
        if (x.s.muaf || !x.s.plan) return;
        var dizi = seri[x.pb] || [];
        if (!dizi.length) return;
        var gor = {}, eski = [];
        Object.keys(x.s.plan).forEach(function (v) {
          x.s.plan[v].forEach(function (p) {
            if (p.g < Math.max(x.s.c0, h.db) || p.g > h.ds || gor[p.g]) return;
            gor[p.g] = true;
            var k = oncekiKur(dizi, p.g);
            if (k != null && p.g - k > KUR_ESKIME_GUN) eski.push(p.g);
          });
        });
        eski.sort(function (a, b) { return a - b; });
        if (eski.length) c.bulgu({ sozlesme_no: x.s.no, para_birimi: x.pb, sayi: eski.length, gun: KUR_ESKIME_GUN, tarih: T().iso(eski[0]) }, yerB(x.s, "sozlesme_pb"));
      });
    });
  kontrol("satinalma_opsiyon_tutarli", "B Sayfası", "Hata", "Satın alma bedeli girilen sözleşmede satın alma opsiyonu Evet mi?",
    "Sözleşme {sozlesme_no}: Kullanılacak satın alma opsiyonu bedeli girilmiş, ancak 'Satınalma Opsiyonu Var mı?' Evet değil.",
    function (c) {
      herSoz(c, function (s, k) {
        if (c.gecerli("kiralamalar", k, ["satinalma_bedeli", "satinalma_opsiyonu_var"]) && sayi(k.satinalma_bedeli) > 0 && !evet(k.satinalma_opsiyonu_var))
          c.bulgu(pB(s), yerB(s, "satinalma_opsiyonu_var"));
      });
    });
  kontrol("birlesik_sure_kisalma", "C Sayfası", "Hata", "Kiralama süresini kısaltan sözleşme değişikliği yalnızca Süre Kısaltma olarak mı girilmiş?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Bu değişiklik kiralama süresini {once} aydan {sonra} aya kısaltıyor, ancak detayı '{detay}'. Süre kısalmasıyla birlikte başka bir değişiklik (birleşik değişiklik) bu sürümde desteklenmez. Yalnızca süre kısalıyorsa 'Süre Kısaltma' seçin; birleşik değişiklikte sözleşme araç dışında hesaplanır.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli) return;
        sureGecmisi(s).forEach(function (g) {
          var d = g.d;
          if (d.degisiklik_turu !== "Sözleşme Değişikliği" || d.degisiklik_detayi === D.KISALTMA || d.degisiklik_detayi === D.FESIH) return;
          var qOnce = TR().kiralamaSuresi(g.once), qSonra = TR().kiralamaSuresi(g.sonra);
          if (qSonra >= 1 && qSonra < qOnce)
            c.bulgu({ sozlesme_no: s.no, olcum_tarihi: d.olcum_tarihi, once: qOnce, sonra: qSonra, detay: d.degisiklik_detayi }, yerC(d, "degisiklik_detayi"));
        });
      });
    });
  kontrol("plan_cakisma_siklik", "D Sayfası", "Uyarı", "Ödeme planında farklı sıklıkta, aynı dönemi kapsayan iki satır var mı?",
    "Sözleşme {sozlesme_no}: {baslangic} – {bitis} döneminde farklı sıklıkta iki ödeme satırı var ({siklik1} ve {siklik2}). Ayrı ödeme bileşenleriyse (ör. aylık kira ve yıllık bedel) doğrudur ve ikisi de ölçüme girer; aynı ödeme iki kez girildiyse birini silin.",
    function (c) {
      herSoz(c, function (s) {
        if (!s.plan) return;
        versiyonlar(s).forEach(function (v) {
          var a = satirAraliklari(s, v);
          for (var i = 0; i < a.length; i++) for (var j = i + 1; j < a.length; j++) {
            var bas = Math.max(a[i].ilk, a[j].ilk), son = Math.min(a[i].son, a[j].son);
            if (bas <= son && a[i].ay !== a[j].ay) c.bulgu({ sozlesme_no: s.no, baslangic: T().iso(bas), bitis: T().iso(son), siklik1: a[i].o.odeme_sikligi, siklik2: a[j].o.odeme_sikligi }, yerD(a[j].o, "ilk_odeme_tarihi"));
          }
        });
      }, gecerliSoz);
    });
  kontrol("dusuk_deger_bilgi", "B Sayfası", "Bilgi", "Düşük değerli muafiyet uygulanan sözleşmeler",
    "Sözleşme {sozlesme_no}: Dayanak varlık düşük değerli; düşük değerli muafiyeti uygulandı, sözleşme bilançoya alınmadı.",
    function (c) { herSoz(c, function (s) { if (s.muaf === "Düşük değerli") c.bulgu(pB(s)); }, gecerliSoz); });
  kontrol("devir_sonrasi_degisiklik", "C Sayfası", "Hata", "Varlığın mülkiyeti devralındıktan sonra değişiklik girilmemiş mi?",
    "Değişiklik (Sözleşme {sozlesme_no}, {olcum_tarihi}): Varlığın mülkiyeti {devir_tarihi} tarihinde devralınıyor (satın alma opsiyonu veya süre sonunda devir); varlık bu tarihte maddi duran varlıklara aktarılır ve sonrasında kiralama değişikliği girilemez.",
    function (c) {
      hazirla(c).sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli) return;
        var durum = satinTarihleri(s, s.k), mulk = evet(s.k.suresonu_mulkiyet_devri);
        sureGecmisi(s).forEach(function (g, j) {
          var q = TR().kiralamaSuresi(g.once);
          if (!(q >= 1)) return;
          var E = TR().bitis(s.c0, q), satin = durum[j];
          // Satın almada devir opsiyonun kullanıldığı gün; süre sonunda devirde kiralamanın son gününün sonunda
          var devir = satin != null && satin <= E + 1 ? satin : mulk ? E : null;
          if (devir != null && T().gun(g.d.olcum_tarihi) > devir)
            c.bulgu({ sozlesme_no: s.no, olcum_tarihi: g.d.olcum_tarihi, devir_tarihi: T().iso(devir) }, yerC(g.d, "olcum_tarihi"));
        });
      });
    });
  kontrol("mdv_transfer_bilgi", "B Sayfası", "Bilgi", "Dönem içinde mülkiyeti devralınarak maddi duran varlıklara aktarılan sözleşmeler",
    "Sözleşme {sozlesme_no}: Varlık {devir_tarihi} tarihinde mülkiyet devriyle maddi duran varlıklara aktarılıyor. Bu tarihten sonra varlık ve ertelenmiş vergisi bu raporda yer almaz; MDV tarafında izlenmelidir.",
    function (c) {
      var h = hazirla(c);
      if (!h.Agecerli) return;
      var db = h.db, ds = h.ds;
      h.sira.forEach(function (s) {
        if (!s.gecerli || !s.degGecerli || s.muaf) return;
        var g = sureGecmisi(s), son = g.length ? g[g.length - 1].sonra : s.sure;
        if (g.some(function (x) { return x.d.degisiklik_detayi === D.FESIH; })) return;
        var q = TR().kiralamaSuresi(son);
        if (!(q >= 1)) return;
        var E = TR().bitis(s.c0, q), satin = satinTarihleri(s, s.k)[s.degs.length];
        var devir = satin != null && satin <= E + 1 ? satin : evet(s.k.suresonu_mulkiyet_devri) ? E : null;
        if (devir != null && devir >= db && devir <= ds) c.bulgu({ sozlesme_no: s.no, devir_tarihi: T().iso(devir) }, yerB(s, "sozlesme_no"));
      });
    });

  R.TFRS16.kontroller = {
    kontroller: K,
    // Bu alanların şartlı zorunluluğu merkez kontrolde değil, burada (özel kuralla) denetlenir
    ozelSartlar: ["yeni_satinalma_bedeli", "yeni_satinalma_tarihi", "yeni_faydali_omur"],
    // Bu liste alanı merkez liste kontrolünde değil, detay_tur kontrolünde denetlenir
    ozelListeler: ["degisiklik_detayi"],
    // Basit olmayan (registry'den otomatik okunamayan) şartlı zorunlulukların hangi kontrolde denetlendiği.
    // Test: registry'deki her şartlı alan ya basit şartla ya da buradaki bir kontrolle kapsanmalı.
    sartKapsami: {
      sozlesme_iskonto_tipi: "iskonto_zorunlu", sozlesme_iskonto_orani: "iskonto_zorunlu", varlik_faydaliomur: "faydali_omur_zorunlu",
      yeni_iskonto_orani: "degisiklik_matrisi", yeni_sozlesme_suresi: "degisiklik_matrisi", kapsam_azalis_orani: "degisiklik_matrisi",
      kapsam_dayanagi: "degisiklik_matrisi", fesih_bedeli: "degisiklik_matrisi", satinalma_kullanilacak: "degisiklik_matrisi",
      yeni_kdg_tutari: "degisiklik_matrisi", yeni_feshedilebiliray: "sartli_guncel", yeni_kullanim_karari: "sartli_guncel",
      yeni_uzatma_karari: "sartli_guncel", yeni_satinalma_bedeli: "satinalma_degerlendirme", yeni_satinalma_tarihi: "satinalma_degerlendirme",
      yeni_faydali_omur: "satinalma_degerlendirme", "kur_*": "kur_var"
    },
    DETAY: D
  };
})(typeof window !== "undefined" ? window : globalThis);
