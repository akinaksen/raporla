/* ==========================================================================
   Raporla.TFRS16.hesapla: TFRS 16 kiracı hesaplayıcısı (JSON → JSON)
   --------------------------------------------------------------------------
   Girdi : okuyucunun JSON'u (json.veri), KONTROLCÜDEN GEÇMİŞ olarak.
   Çıktı : { meta, donem, fonksiyonelPB, varlikSiniflari, sozlesmeler, hareketler, gl, muaf, kurlar }

   Hesaplayıcı kullanıcıya bulgu üretmez ve eksik veriyi tamir etmez. Kontrolcünün
   yakalaması gereken bir durumla karşılaşırsa "İç hata" fırlatır (IcHata): bu bir
   kullanıcı hatası değil, kontrolcüdeki bir eksiktir ve düzeltilmelidir.

   Hesaplama Kuralları (şablondaki Kullanım Yönergesi H01–H24) burada uygulanır.
   Kural numaraları kodda [H..] olarak geçer.

   ZAMAN MODELİ
   Her olay bir "an"da gerçekleşir; an = gün numarası ve o günün başı
   (= bir önceki günün sonu) demektir.
     - Başlangıç      : başlangıç gününün başı (c0)
     - Ödeme / değişiklik: o günün başı; o güne kadar faiz ve amortisman işlemiştir [H06, H07]
     - Ay sonu satırı : ayın son gününün sonu = ertesi günün başı
   Aynı andaki sıra [H06]: ay sonu (0) → eski plana ait ödeme (1) → değişiklik (2) → yeni plana ait ödeme (3).
   İki an arasındaki gün sayısı faiz ve amortisman günüdür [H01].

   TUTARLAR
   yuk_*  : kira yükümlülüğü, sözleşme para birimi (SPB)
   yukf_* : kira yükümlülüğü, fonksiyonel para birimi (FPB)
   khv_*  : kullanım hakkı varlığı (net), FPB (başlangıç/ölçüm kuruyla kalır) [H14]
   ba_*   : KHV birikmiş amortismanı, FPB. Azalış, fesih, kiralama sonu ve MDV'ye transferde maliyetle birlikte kapanır [H24]
   khv_transfer: mülkiyet devrinde (satın alma tarihi / süre sonu devir) MDV'ye aktarılan net KHV; araç varlığı bundan sonra izlemez [H24]
   rest_* : restorasyon karşılığı, FPB (parasal kalem, kur farkı alır) [H15]; rest_s_*: aynı karşılık SPB
   kz     : değişiklik/fesih kâr(+) / zarar(−), FPB
   Hesap tam hassasiyetle yapılır; yuvarlama çıktıda [H21]. GL satırları 2 haneye yuvarlanır.
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};
  R.TFRS16 = R.TFRS16 || {};

  var MOTOR_SURUMU = "0.1.1";
  var ARSA = "Arsa ve Araziler";
  var D = {
    ENDEKS: "Endeks veya Orana Bağlı Değişken Kira Güncellemesi",
    SURE_YD: "Kira Süresinin Yeniden Değerlendirilmesi",
    SATINALMA: "Satın Alma Opsiyonunun Yeniden Değerlendirilmesi",
    KDG: "Kalıntı Değer Garantisi (KDG) Tutar Değişimi",
    BEDEL: "Yalnızca Bedel Değişikliği",
    UZATMA: "Süre Uzatma",
    KISALTMA: "Süre Kısaltma",
    AZALIS: "Kapsam Azalışı / Kısmi Fesih",
    ARTIS: "Kapsam Artışı (Ayrı sözleşme şartları sağlanmıyor)",
    FESIH: "Sözleşmenin Tamamen Feshedilmesi"
  };
  var ORAN_DEGISMEZ = [D.ENDEKS, D.KDG, D.FESIH]; // [H09] 16.42; tamamen feshte yeniden ölçüm yok

  function sayi(v) { return v == null ? 0 : Number(v); }
  function varMi(v) { return v != null && v !== ""; }

  /* ---------------- İç hata ---------------- */

  function IcHata(sozNo, mesaj) {
    var e = new Error("İç hata" + (sozNo ? " (sözleşme " + sozNo + ")" : "") + ": " + mesaj);
    e.icHata = true; return e;
  }
  function gerekli(v, sozNo, ad) { if (v == null || typeof v === "object") throw IcHata(sozNo, ad + " boş veya geçersiz; kontrolcü bunu yakalamalıydı."); return v; }

  /* ---------------- Kurlar [H14] ---------------- */

  // satirlar: E sayfası kayıtları { kur_tarihi, kur_USD, kur_EUR, … }
  function KurTablosu(satirlar, fpb, T) {
    this.fpb = fpb; this.T = T; this.seri = {}; this.kullanilan = {};
    var seri = this.seri;
    (satirlar || []).forEach(function (r) {
      if (typeof r.kur_tarihi !== "string") return;
      var g = T.gun(r.kur_tarihi);
      Object.keys(r).forEach(function (k) {
        if (k.indexOf("kur_") === 0 && k !== "kur_tarihi" && typeof r[k] === "number" && r[k] > 0) (seri[k.slice(4)] = seri[k.slice(4)] || []).push([g, r[k]]);
      });
    });
    Object.keys(seri).forEach(function (pb) { seri[pb].sort(function (a, b) { return a[0] - b[0]; }); });
  }
  // [H23] 1 birim pb'nin TRY karşılığı; o gün yoksa önceki en yakın gün. E sayfasındaki değer TCMB'nin
  // yayımladığı birim içindir (JPY, IRR: 100 birim); birime bölünür.
  KurTablosu.prototype.tl = function (pb, g) {
    if (pb === "TRY") return 1;
    var s = this.seri[pb];
    if (!s || !s.length || s[0][0] > g) throw IcHata(null, pb + " için " + this.T.iso(g) + " tarihinde veya öncesinde kur yok; kontrolcü (kur_var) bunu yakalamalıydı.");
    var lo = 0, hi = s.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (s[mid][0] <= g) lo = mid; else hi = mid - 1; }
    var anahtar = pb + "|" + g;
    var birim = R.TFRS16.Turetme.kurBirimi(pb), kur = s[lo][1] / birim;
    if (!this.kullanilan[anahtar]) this.kullanilan[anahtar] = { tarih: this.T.iso(g), para_birimi: pb, kur: kur, kaynak_tarih: this.T.iso(s[lo][0]), tcmb_kur: s[lo][1], tcmb_birim: birim };
    return kur;
  };
  // 1 birim SPB'nin FPB karşılığı (çapraz kur TL üzerinden)
  KurTablosu.prototype.fx = function (spb, g) {
    if (spb === this.fpb) return 1;
    return this.tl(spb, g) / this.tl(this.fpb, g);
  };

  function kiralamaSuresi(s) { return R.TFRS16.Turetme.kiralamaSuresi(s); }

  /* ---------------- Ana giriş ---------------- */

  function hesapla(veri) {
    var T = R.Tarih, TR = R.TFRS16.Turetme;
    var A = veri.baslarken;
    var db = T.gun(gerekli(A.donem_basi, null, "Dönem başı")), ds = T.gun(gerekli(A.donem_sonu, null, "Dönem sonu"));
    var fpb = gerekli(A.fonksiyonel_pb, null, "Fonksiyonel para birimi");
    var kur = new KurTablosu(veri.kurlar, fpb, T);
    var ctx = { T: T, A: A, db: db, ds: ds, fpb: fpb, kur: kur };
    var gruplar = TR.grupla(veri);
    var sozlesmeler = [], hareketler = [], gl = [], muaf = [], siniflar = [], olcumler = [];

    veri.kiralamalar.forEach(function (k) {
      var no = k.sozlesme_no, g = gruplar[no];
      if (T.gun(k.kiralama_baslangici) > ds) return; // dönem sonrasında başlıyor (kontrolcü donem_sonrasi_baslangic bilgisi verir)
      if (siniflar.indexOf(k.varlik_sinifi) === -1) siniflar.push(k.varlik_sinifi);
      var plan = TR.planlariKur(g.odemeler);
      var tur = TR.muafiyetTuru(k, A);
      if (tur) {
        if (g.degisiklikler.length) throw IcHata(no, "muaf sözleşmede değişiklik var; kontrolcü (muaf_degisiklik) bunu yakalamalıydı.");
        var m = muafHesapla(k, tur, plan, ctx);
        muaf.push(m.ozet); // muaf sözleşmeler deftere girmez; yalnızca dönem gideri raporlanır
        return;
      }
      var s = sozlesmeHesapla(k, g.versiyonlar, plan, ctx);
      sozlesmeler.push(s.ozet);
      olcumler.push.apply(olcumler, s.olcumler);
      gl.push.apply(gl, glUret(s.satirlar, k, ctx, hareketler.length));
      hareketler.push.apply(hareketler, s.satirlar);
    });

    gl.sort(function (a, b) { return a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0; });
    var no = 0, onceki = null;
    gl.forEach(function (s) { if (s._kayit !== onceki) { no++; onceki = s._kayit; } s.kayit_no = no; delete s._kayit; });

    return {
      meta: { motorSurumu: MOTOR_SURUMU, olusturma: new Date().toISOString() },
      donem: { bas: A.donem_basi, son: A.donem_sonu },
      isletme: A.isletme_adi,
      fonksiyonelPB: fpb,
      ertelenmisVergiOrani: A.ertelenmis_vergi === "Evet" ? gerekli(A.ertelenmis_vergi_oran, null, "Ertelenmiş vergi oranı") : null,
      varlikSiniflari: siniflar,
      sozlesmeler: sozlesmeler,
      hareketler: hareketler,
      olcumler: olcumler, // her başlangıç/değişiklik ölçümünün durumu ve ölçüme giren akışlar (yazıcı formülleri için)
      gl: gl,
      muaf: muaf,
      kurlar: Object.keys(kur.kullanilan).map(function (k) { return kur.kullanilan[k]; })
        .sort(function (a, b) { return a.para_birimi < b.para_birimi ? -1 : a.para_birimi > b.para_birimi ? 1 : a.tarih < b.tarih ? -1 : 1; })
    };
  }

  function trTarih(iso) { var p = iso.split("-"); return p[2] + "." + p[1] + "." + p[0]; }


  /* ---------------- Muafiyet [H18] ---------------- */

  function muafHesapla(k, tur, plan, ctx) {
    var T = ctx.T, no = k.sozlesme_no, spb = k.sozlesme_pb;
    var c0 = T.gun(k.kiralama_baslangici);
    var s = { tip: k.kiralama_sure_tipi, soz: k.sozlesme_suresi, fesih: k.sozlesme_erkenfesih, kullanim: k.sozlesme_kullanim_karari, uzKarar: k.sozlesme_uzatma_karari };
    var E = T.ayEkle(c0, kiralamaSuresi(s)) - 1;
    var p0 = plan[0] || [];
    var odemeler = p0.filter(function (p) { return p.g >= c0 && p.g <= E + 1; });
    // [H18] Gider = kira ödemeleri (başlangıçtan önce ödenen dahil) + fesih cezası − kiraya verenden alınan teşvik (Ek A "kira ödemeleri").
    // Fesih cezası B sayfasında yalnızca erken fesih kesinse girilebilir (fesih_cezasi kontrolü).
    var ceza = sayi(k.fesihceza_odenecek), tesvik = sayi(k.baslangic_tesvik);
    var odemeToplam = odemeler.reduce(function (t, p) { return t + p.tutar; }, sayi(k.baslangic_nakit));
    var toplam = odemeToplam + ceza - tesvik;
    var gunluk = toplam / (E + 1 - c0);

    var gider = 0, giderSpb = 0;
    // Ay ay doğrusal gider, ay sonu (veya bitiş) kuruyla [H18, H14]
    for (var ayBas = Math.max(c0, ctx.db); ayBas <= Math.min(E, ctx.ds); ) {
      var aySon = Math.min(T.aySonu(ayBas, 0), E, ctx.ds);
      var g = gunluk * (aySon + 1 - ayBas), fx = ctx.kur.fx(spb, aySon);
      giderSpb += g; gider += g * fx;
      ayBas = aySon + 1;
    }
    return {
      ozet: { sozlesme_no: no, sozlesme_adi: k.sozlesme_adi, varlik_sinifi: k.varlik_sinifi, para_birimi: spb, muafiyet_turu: tur,
        baslangic: T.iso(c0), bitis: T.iso(E), toplam_odeme: odemeToplam, fesih_cezasi: ceza, tesvik: tesvik, toplam_gider: toplam,
        donem_gideri_spb: giderSpb, donem_gideri: gider }
    };
  }

  /* ---------------- Bilançoya alınan sözleşme ---------------- */

  // versiyonlar: [{ degisiklik, versiyon }] ölçüm tarihine göre sıralı (turetme.grupla)
  function sozlesmeHesapla(k, versiyonlar, plan, ctx) {
    var T = ctx.T, no = k.sozlesme_no, spb = k.sozlesme_pb, kur = ctx.kur;
    var c0 = T.gun(k.kiralama_baslangici);
    if (!plan[0]) throw IcHata(no, "ödeme planı (versiyon 0) yok; kontrolcü (versiyon0) bunu yakalamalıydı.");
    Object.keys(plan).forEach(function (v) { plan[v].forEach(function (p) { p.v = Number(v); }); }); // akışın geldiği plan versiyonu

    // Dönem sonrasındaki değişiklikler bu dönemin hesabına alınmaz (dönem sonunda bilinmiyor; kontrolcü donem_sonrasi_degisiklik bilgisi verir)
    var degs = versiyonlar.filter(function (x) { return T.gun(x.degisiklik.olcum_tarihi) <= ctx.ds; })
      .map(function (x) { return Object.assign({ _versiyon: x.versiyon }, x.degisiklik); });

    /* Sözleşme koşulları (değişikliklerle güncellenir) */
    var sure = { tip: k.kiralama_sure_tipi, soz: k.sozlesme_suresi, fesih: k.sozlesme_erkenfesih, fesihAy: k.sozlesme_feshedilebiliray,
      kullanim: k.sozlesme_kullanim_karari, uzOps: k.sozlesme_uzatma_opsiyonu, uzKarar: k.sozlesme_uzatma_karari };
    var ekler = {
      satinalma: sayi(k.satinalma_bedeli) > 0 && k.satinalma_tarihi ? { bedel: sayi(k.satinalma_bedeli), g: T.gun(k.satinalma_tarihi) } : null,
      kdg: sayi(k.kalintideger_odenecek),
      ceza: sayi(k.fesihceza_odenecek)
    };
    var faydaliOmur = k.varlik_faydaliomur, mulkiyet = k.suresonu_mulkiyet_devri === "Evet", sinif = k.varlik_sinifi;
    var r = gerekli(k.sozlesme_iskonto_orani, no, "İskonto oranı");

    function bitis(s) {
      var q = kiralamaSuresi(s);
      if (!(q >= 1)) throw IcHata(no, "kiralama süresi 1 aydan kısa; kontrolcü (kiralama_suresi_min) bunu yakalamalıydı.");
      return T.ayEkle(c0, q) - 1;
    }
    // [H08] amortisman bitişi; null = amortisman yok
    function amortismanBitisi(E) {
      var sahip = mulkiyet || !!ekler.satinalma;
      if (sahip) {
        if (sinif === ARSA) return null;
        if (!faydaliOmur) throw IcHata(no, "faydalı ömür yok; kontrolcü (faydali_omur_zorunlu / satinalma_degerlendirme) bunu yakalamalıydı.");
        return T.ayEkle(c0, faydaliOmur) - 1;
      }
      if (faydaliOmur) {
        var f = T.ayEkle(c0, faydaliOmur) - 1;
        if (f < E) return f;
      }
      return E;
    }
    // [H05, H04] ölçüme giren ödemeler: plan + satın alma + KDG + fesih cezası
    function olcumOdemeleri(liste, t, dahilT, ek, konumE, sinirE) {
      var o = liste.filter(function (p) { return (dahilT ? p.g >= t : p.g > t) && p.g <= sinirE + 1; });
      if (ek.satinalma && ek.satinalma.g >= t && ek.satinalma.g <= sinirE + 1) o.push({ g: ek.satinalma.g, tutar: ek.satinalma.bedel, tur: "satinalma" });
      if (ek.kdg > 0 && konumE + 1 <= sinirE + 1) o.push({ g: konumE + 1, tutar: ek.kdg, tur: "kdg" });
      if (ek.ceza > 0 && konumE + 1 <= sinirE + 1) o.push({ g: konumE + 1, tutar: ek.ceza, tur: "ceza" });
      return o.sort(function (a, b) { return a.g - b.g; });
    }
    function bugunkuDeger(o, oran, t) {
      return o.reduce(function (s, p) { return s + p.tutar / Math.pow(1 + oran, (p.g - t) / 365); }, 0);
    }
    // Değişiklik n (1'den başlar) sonrası geçerli plan: n veya öncesindeki en büyük mevcut versiyon
    function planBul(n) {
      for (var v = n; v >= 0; v--) if (plan[v]) return plan[v];
      return [];
    }

    /* ---- Başlangıç ölçümü [H05, H15] ---- */
    var E = bitis(sure), amEnd = amortismanBitisi(E);
    var aktifPlan = plan[0];
    var olc0 = olcumOdemeleri(aktifPlan, c0, false, ekler, E, E);
    var L = bugunkuDeger(olc0, r, c0);
    var gun0 = aktifPlan.filter(function (p) { return p.g === c0; }).reduce(function (s, p) { return s + p.tutar; }, 0);
    var fx0 = kur.fx(spb, c0);
    var Pn = sayi(k.baslangic_restorasyon_degeri), Pg = k.baslangic_restorasyon_tarihi ? T.gun(k.baslangic_restorasyon_tarihi) : null;
    var Pr = sayi(k.baslangic_restorasyon_iskonto);
    var P = Pn > 0 && Pg != null ? Pn / Math.pow(1 + Pr, (Pg - c0) / 365) : 0;
    var pesin = sayi(k.baslangic_nakit), dogrudan = sayi(k.baslangic_dogrudan), tesvik = sayi(k.baslangic_tesvik);
    var KHV = (L + gun0 + pesin + dogrudan - tesvik + P) * fx0;

    var satirlar = [], nakitler = [], olcumler = [];
    function akisKaydi(liste) {
      return liste.map(function (p) { return { tarih: T.iso(p.g), tutar: p.tutar, tur: p.tur, versiyon: p.v != null ? p.v : null }; });
    }
    // Ölçüm anındaki durum: Hesaplanan Sözleşmeler sayfasının bir satırı
    function olcumKaydi(seg, tarihG, olay, ek) {
      olcumler.push(Object.assign({
        sozlesme_no: no, sozlesme_adi: k.sozlesme_adi, sozlesme_ref: k.sozlesme_ref || null, varlik_sinifi: sinif, para_birimi: spb, baslangic: T.iso(c0),
        olcum_no: seg, olay: olay, olcum_tarihi: T.iso(tarihG),
        sure_tipi: sure.tip, sozlesme_suresi: sure.soz, erken_fesih: sure.fesih, kullanim_karari: sure.kullanim, uzatma_karari: sure.uzKarar,
        kiralama_suresi: kiralamaSuresi(sure), bitis: T.iso(E), oran: r,
        faydali_omur: faydaliOmur || null, mulkiyet_devri: mulkiyet ? "Evet" : "Hayır",
        satinalma_bedeli: ekler.satinalma ? ekler.satinalma.bedel : null, satinalma_tarihi: ekler.satinalma ? T.iso(ekler.satinalma.g) : null,
        amortisman_bitisi: amEnd == null ? null : T.iso(amEnd), kdg: ekler.kdg || null, fesih_cezasi: ekler.ceza || null,
        restorasyon_tutari: Pn || null, restorasyon_tarihi: Pg != null ? T.iso(Pg) : null, restorasyon_iskonto: Pn ? Pr : null,
        akislar: [], kisaltma: [], gun0: []
      }, ek));
    }
    var t = c0, LT = 0, PT = 0, BA = 0, degisiklikSayisi = 0, kiralamaKapandi = false;
    // [H24] Mülkiyet devri anı (an: o günün başı). Satın almada opsiyonun kullanıldığı günün başında (ödemeden sonra);
    // süre sonunda devirde kiralamanın son gününün sonunda, yani bitişten sonraki günün başında, o günkü ödemelerden önce.
    function transferTarihi(ek, bitisG) {
      if (ek.satinalma && ek.satinalma.g <= bitisG + 1) return { an: ek.satinalma.g, etiket: ek.satinalma.g, sira: 2 };
      return mulkiyet ? { an: bitisG + 1, etiket: bitisG, sira: 0.5 } : null;
    }
    if (gun0) nakitler.push({ g: c0, tutar: gun0, tur: "kira" });
    olcumKaydi(0, c0, "Başlangıç", { girilen_oran: r, dogrudan: dogrudan || null, pesin: pesin || null, tesvik: tesvik || null,
      gun0: akisKaydi(aktifPlan.filter(function (p) { return p.g === c0; })) });

    function yeniSatir(anG, etiketG, olay) {
      var gun = anG - t;
      var faiz = gun > 0 ? L * (Math.pow(1 + r, gun / 365) - 1) : 0;
      var amort = 0;
      if (amEnd != null && KHV !== 0 && gun > 0) {
        var kalan = amEnd + 1 - t, islenen = Math.min(anG, amEnd + 1) - t;
        if (kalan > 0 && islenen > 0) amort = islenen >= kalan ? KHV : KHV * islenen / kalan;
      }
      var pFaiz = 0;
      if (P > 0 && Pg != null && t < Pg) pFaiz = P * (Math.pow(1 + Pr, (Math.min(anG, Pg) - t) / 365) - 1);
      var fx = kur.fx(spb, etiketG);
      var s = {
        sozlesme_no: no, tarih: T.iso(etiketG), olay: olay, donem_ici: etiketG >= ctx.db && etiketG <= ctx.ds, oran: r, kur: fx,
        yuk_acilis: L, yuk_ilk: 0, yuk_faiz: faiz, yuk_odeme: 0, yuk_yeniden_olcum: 0, yuk_azalis: 0, yuk_kapanis: 0,
        yukf_acilis: LT, yukf_ilk: 0, yukf_faiz: faiz * fx, yukf_odeme: 0, yukf_yeniden_olcum: 0, yukf_azalis: 0, yukf_kur_farki: 0, yukf_kapanis: 0,
        khv_acilis: KHV, khv_ilk: 0, khv_amortisman: amort, khv_yeniden_olcum: 0, khv_azalis: 0, khv_transfer: 0, khv_kapanis: 0,
        ba_acilis: BA, ba_azalis: 0, ba_kapanis: 0, kapanis_kaydi: null,
        kz: 0,
        rest_acilis: PT, rest_ilk: 0, rest_faiz: pFaiz * fx, rest_kur_farki: 0, rest_kapanis: 0,
        rest_s_acilis: P, rest_s_ilk: 0, rest_s_faiz: pFaiz, rest_s_kapanis: 0,
        ek_gun0: 0, ek_dogrudan: 0, ek_pesin: 0, ek_tesvik: 0, ek_fesih_bedeli: 0, odeme_turu: null,
        olcum_no: degisiklikSayisi, plan_ref: null, son_odeme: false, // satır iskeleti (yazıcı formülleri için)
        isaret_db: false, isaret_ds: false
      };
      L += faiz; KHV -= amort; BA += amort; P += pFaiz; t = anG;
      return s;
    }
    function kapat(s) {
      var fx = s.kur;
      s.yuk_kapanis = L;
      s.yukf_kapanis = L * fx;
      s.yukf_kur_farki = s.yukf_kapanis - (s.yukf_acilis + s.yukf_ilk + s.yukf_faiz - s.yukf_odeme + s.yukf_yeniden_olcum - s.yukf_azalis);
      s.khv_kapanis = KHV; s.ba_kapanis = BA;
      s.rest_kapanis = P * fx; s.rest_s_kapanis = P;
      s.rest_kur_farki = s.rest_kapanis - (s.rest_acilis + s.rest_ilk + s.rest_faiz);
      LT = s.yukf_kapanis; PT = s.rest_kapanis;
      satirlar.push(s);
    }

    // Başlangıç satırı
    var s0 = yeniSatir(c0, c0, "Başlangıç");
    s0.yuk_ilk = L; s0.yukf_ilk = L * fx0;
    s0.khv_ilk = KHV; s0.khv_acilis = 0; s0.yuk_acilis = 0;
    s0.rest_ilk = P * fx0; s0.rest_s_acilis = 0; s0.rest_s_ilk = P;
    s0.ek_gun0 = gun0 * fx0; s0.ek_pesin = pesin * fx0; s0.ek_tesvik = tesvik * fx0; s0.ek_dogrudan = dogrudan * fx0;
    kapat(s0, c0);

    var bitti = false;
    // [H15] Restorasyon karşılığı araçta kapatılmaz (TMS 37.61 kapsam dışı): restorasyon tarihine kadar iskonto çözülür,
    // sonra nominal tutarda kalır. Satırlar dönem sonuna kadar sürer; böylece dönem başı/sonu bakiyeleri ve dövizli
    // karşılığın kur farkı her dönem oluşur. Karşılık yoksa 0.
    function restUfuk() { return P > 0 && Pg != null ? Math.max(Pg, ctx.ds) : 0; }

    /* ---- Dönemler arası: segment k = [t_k, t_{k+1}) ---- */
    for (var i = 0; i <= degs.length && !bitti; i++) {
      var segBas = t;
      var d = degs[i] || null;
      var tSonraki = d ? T.gun(d.olcum_tarihi) : null;
      var sonrakiPlan = d && d.degisiklik_detayi !== D.FESIH ? planBul(versiyonNo(d)) : null;
      var sonrakiTGunuOdemesi = !!(sonrakiPlan && sonrakiPlan.some(function (p) { return p.g === tSonraki; }));

      // Bu segmentte ödenecekler [H04, H06]
      var olcum = olcumOdemeleri(aktifPlan, segBas, i > 0, ekler, E, E);
      olcumler[i].akislar = akisKaydi(olcum); // bu segmentin ölçümüne giren (ve ödenen) akışlar
      var nakit = olcum.filter(function (p) { return d == null || p.g < tSonraki || (p.g === tSonraki && !sonrakiTGunuOdemesi); });
      // Bitişten sonraki ilk günden sonra tarihli ödemeler hesaba girmez [H04] (kontrolcü bitis_sonrasi_odeme uyarır)

      // Olay listesi: ay sonları (0) ve ödemeler (1)
      var sonNakit = nakit.length ? nakit[nakit.length - 1].g : 0;
      // [H24] Mülkiyet devrinde varlık MDV'ye aktarılır; satırlar faydalı ömür sonuna değil devir tarihine kadar sürer
      var trO = transferTarihi(ekler, E), tr = trO ? trO.an : null;
      if (d && tr != null && (trO.sira < 1 ? tr <= tSonraki : tr < tSonraki)) throw IcHata(no, "mülkiyet devrinden (" + T.iso(trO.etiket) + ") sonra değişiklik var; kontrolcü (devir_sonrasi_degisiklik) bunu yakalamalıydı.");
      var amUfuk = tr != null ? tr - 1 : amEnd == null ? 0 : amEnd;
      var ufuk = d ? tSonraki : T.aySonu(Math.max(E, sonNakit - 1, amUfuk, restUfuk()), 0) + 1;
      var olaylar = [];
      if (!d && tr != null) {
        if (tr < segBas) throw IcHata(no, "mülkiyet devri tarihi (" + T.iso(tr) + ") son ölçümden önce; kontrolcü bunu yakalamalıydı.");
        olaylar.push({ an: tr, etiket: trO.etiket, sira: trO.sira, transfer: true });
      }
      for (var m = T.aySonu(segBas, 0); m + 1 <= ufuk; m = T.aySonu(m + 1, 0)) olaylar.push({ an: m + 1, etiket: m, sira: 0 });
      nakit.forEach(function (p, j) { olaylar.push({ an: p.g, etiket: p.g, sira: 1, odeme: p, son: d == null && j === nakit.length - 1 }); });
      olaylar.sort(function (a, b) { return a.an - b.an || a.sira - b.sira; });

      // [H24] Kiralama bitince (KHV tamamen amortize) birikmiş amortisman maliyetle kapatılır; mülkiyet devrinde transfer yapılır
      function kiralamaSonu(s) {
        if (kiralamaKapandi || tr != null || s.olay === "Başlangıç") return;
        if (t >= E + 1 && Math.abs(KHV) < 1e-9 && BA > 1e-9) { s.ba_azalis = BA; BA = 0; s.kapanis_kaydi = "bitis"; kiralamaKapandi = true; }
      }
      olaylar.forEach(function (o) {
        if (o.transfer) {
          // Süre sonundaki devir gün sonu olayıdır (ay sonu gibi: tarih = bitiş, an = ertesi gün)
          var st = yeniSatir(o.an, o.etiket, o.sira < 1 ? OLAY_DEVIR_GUN_SONU : "Mülkiyet Devri (MDV'ye Transfer)");
          st.khv_transfer = KHV; st.ba_azalis = BA; st.kapanis_kaydi = "transfer";
          KHV = 0; BA = 0;
          kapat(st, o.etiket); return;
        }
        if (o.sira === 0) { var sa = yeniSatir(o.an, o.etiket, "Ay sonu"); kiralamaSonu(sa); kapat(sa, o.etiket); return; }
        var p = o.odeme;
        var s = yeniSatir(o.an, o.etiket, { kira: "Ödeme", satinalma: "Satın Alma Opsiyonu Ödemesi", kdg: "KDG Ödemesi", ceza: "Fesih Cezası Ödemesi" }[p.tur]);
        s.yuk_odeme = p.tutar; s.yukf_odeme = p.tutar * s.kur; s.odeme_turu = p.tur;
        s.plan_ref = { olcum_no: i, sira: olcum.indexOf(p) };
        L -= p.tutar;
        if (o.son) { s.yuk_faiz -= L; s.yukf_faiz -= L * s.kur; L = 0; s.son_odeme = true; } // [H21] son ödemede kuruş farkı faize
        nakitler.push(p);
        kiralamaSonu(s);
        kapat(s, o.etiket);
      });

      if (!d) break;

      /* ---- Değişiklik / yeniden ölçüm [H09–H13] ---- */
      degisiklikSayisi++;
      var detay = d.degisiklik_detayi, n = versiyonNo(d);
      var fx = kur.fx(spb, tSonraki);
      var sd = yeniSatir(tSonraki, tSonraki, detay);
      var yeniSure = Object.assign({}, sure);
      if (varMi(d.yeni_sozlesme_suresi)) yeniSure.soz = d.yeni_sozlesme_suresi;
      if (varMi(d.yeni_erkenfesih)) yeniSure.fesih = d.yeni_erkenfesih;
      if (varMi(d.yeni_feshedilebiliray)) yeniSure.fesihAy = d.yeni_feshedilebiliray;
      if (varMi(d.yeni_kullanim_karari)) yeniSure.kullanim = d.yeni_kullanim_karari;
      if (varMi(d.yeni_uzatma_opsiyonu)) yeniSure.uzOps = d.yeni_uzatma_opsiyonu;
      if (varMi(d.yeni_uzatma_karari)) yeniSure.uzKarar = d.yeni_uzatma_karari;
      var yeniOran = r;
      if (ORAN_DEGISMEZ.indexOf(detay) === -1) {
        yeniOran = gerekli(d.yeni_iskonto_orani, no, "Revize iskonto oranı (" + d.olcum_tarihi + ")");
      }
      var yeniEk = { satinalma: ekler.satinalma, kdg: ekler.kdg, ceza: ekler.ceza };
      if (detay === D.SATINALMA) {
        yeniEk.satinalma = d.satinalma_kullanilacak === "Evet" && varMi(d.yeni_satinalma_bedeli) && varMi(d.yeni_satinalma_tarihi)
          ? { bedel: Number(d.yeni_satinalma_bedeli), g: T.gun(d.yeni_satinalma_tarihi) } : null;
      }
      if (varMi(d.yeni_kdg_tutari)) yeniEk.kdg = Number(d.yeni_kdg_tutari);
      // [H05] Fesih cezası yalnızca erken fesih kesinse ödemeye girer: fesihten vazgeçilince sıfırlanır,
      // yeni bir tutar girildiyse o kullanılır, girilmediyse önceki ceza sürer.
      if (detay === D.SURE_YD && varMi(d.fesih_bedeli)) yeniEk.ceza = Number(d.fesih_bedeli);
      if (!R.TFRS16.Turetme.erkenFesihKesin(yeniSure)) yeniEk.ceza = 0;
      if (varMi(d.yeni_faydali_omur)) faydaliOmur = d.yeni_faydali_omur;

      var ilave = sayi(d.ilave_dogrudan_maliyet);
      if (ilave) { KHV += ilave * fx; sd.khv_yeniden_olcum += ilave * fx; sd.ek_dogrudan = ilave * fx; }

      if (detay === D.FESIH) {
        // [H13] tamamen fesih
        var bedel = sayi(d.fesih_bedeli);
        sd.yuk_azalis = L; sd.yukf_azalis = L * fx; sd.khv_azalis = KHV; sd.ba_azalis = BA; BA = 0;
        sd.kz = L * fx - KHV - bedel * fx;
        sd.ek_fesih_bedeli = bedel * fx;
        if (bedel) nakitler.push({ g: tSonraki, tutar: bedel, tur: "fesih_bedeli" });
        L = 0; KHV = 0; amEnd = null;
        olcumKaydi(n, tSonraki, detay, { girilen_oran: null, fesih_bedeli: bedel || 0 });
        kapat(sd, tSonraki);
        bitti = true;
        // Restorasyon karşılığı varsa izlenmeye devam eder [H15]
        if (restUfuk()) {
          for (var m2 = T.aySonu(t, 0); m2 + 1 <= T.aySonu(restUfuk(), 0) + 1; m2 = T.aySonu(m2 + 1, 0)) kapat(yeniSatir(m2 + 1, m2, "Ay sonu"), m2);
        }
        break;
      }

      var yeniE = bitis(yeniSure);
      var yeniPlan = sonrakiPlan;
      if (!plan[n] && yeniE < E && yeniPlan.some(function (p) { return p.g > yeniE; }))
        throw IcHata(no, "süre kısaldı ama eski ödeme planı yeni bitişten sonraya uzanıyor (" + d.olcum_tarihi + "); kontrolcü (kisalan_sure_plan) bunu yakalamalıydı.");
      var yeniOlcum = olcumOdemeleri(yeniPlan, tSonraki, true, yeniEk, yeniE, yeniE);

      if (detay === D.AZALIS) {
        // [H11] 1) oran kadar kısmi bilanço dışı bırakma
        var p = gerekli(d.kapsam_azalis_orani, no, "Kapsam azalış oranı (" + d.olcum_tarihi + ")");
        var Lr = L * p, Rr = KHV * p;
        sd.yuk_azalis = Lr; sd.yukf_azalis = Lr * fx; sd.khv_azalis = Rr; sd.kz += Lr * fx - Rr;
        sd.ba_azalis = BA * p; BA -= sd.ba_azalis; // [H24] birikmiş amortisman aynı oranda
        L -= Lr; KHV -= Rr;
      } else if (detay === D.KISALTMA) {
        // [H12] 1) KHV kalan gün oranında, yükümlülük eski ödemelerin eski oranla BD'sine
        var oran = (E - yeniE) / (E + 1 - tSonraki);
        var Rk = KHV * Math.max(0, Math.min(1, oran));
        sd.ba_azalis = BA * Math.max(0, Math.min(1, oran)); BA -= sd.ba_azalis; // [H24] birikmiş amortisman aynı oranda
        // Kalan süreye düşen eski ödemeler: yeni bitiş+1'e kadar; değişikliğin kendi planı varsa onun son ödeme tarihine kadar
        // (peşin planda bitiş+1 günündeki ödeme sonraki dönemin kirasıdır; sınırı kullanıcının girdiği yeni plan belirler)
        var kesimE = yeniE;
        if (plan[n] && plan[n].length) kesimE = Math.min(yeniE, plan[n][plan[n].length - 1].g - 1);
        var eski = olcumOdemeleri(aktifPlan, tSonraki, sonrakiTGunuOdemesi, ekler, E, kesimE);
        var L1 = bugunkuDeger(eski, r, tSonraki);
        sd.yuk_azalis = L - L1; sd.yukf_azalis = (L - L1) * fx; sd.khv_azalis = Rk; sd.kz += (L - L1) * fx - Rk;
        L = L1; KHV -= Rk;
      }
      // 2) yeni ödemeler revize (veya aynı) oranla [H09, H10]
      var kisaltmaAkislari = detay === D.KISALTMA ? akisKaydi(eski) : [];
      var Ln = bugunkuDeger(yeniOlcum, yeniOran, tSonraki);
      var fark = Ln - L;
      sd.yuk_yeniden_olcum = fark; sd.yukf_yeniden_olcum = fark * fx;
      KHV += fark * fx; sd.khv_yeniden_olcum += fark * fx;
      if (KHV < 0) { sd.kz += -KHV; sd.khv_yeniden_olcum += -KHV; KHV = 0; } // [H09] 16.39
      L = Ln;
      sd.oran = yeniOran;

      sure = yeniSure; r = yeniOran; ekler = yeniEk; E = yeniE; aktifPlan = yeniPlan;
      amEnd = amortismanBitisi(E);
      sure = yeniSure; // (yukarıda atandı) ölçüm kaydı güncel durumu yazar
      olcumKaydi(n, tSonraki, detay, { girilen_oran: varMi(d.yeni_iskonto_orani) ? Number(d.yeni_iskonto_orani) : null,
        dogrudan: ilave || null, azalis_orani: detay === D.AZALIS ? Number(d.kapsam_azalis_orani) : null, kisaltma: kisaltmaAkislari });
      kapat(sd, tSonraki);
    }

    if (Math.abs(L) > 0.005) throw IcHata(no, "kiralama sonunda yükümlülük sıfırlanmadı (" + L.toFixed(2) + ").");

    // Bakiye işaretleri: Sözleşmeler sayfasındaki SUMIFS formülleri bu satırları seçer
    function isaretle(alan, sinirG) {
      var sinir = T.iso(sinirG), sec = null;
      for (var i = 0; i < satirlar.length && satirlar[i].tarih <= sinir; i++) sec = satirlar[i];
      if (sec) sec[alan] = true;
    }
    isaretle("isaret_db", ctx.db - 1);
    isaretle("isaret_ds", ctx.ds);

    return { satirlar: satirlar, olcumler: olcumler, ozet: ozetUret(k, satirlar, nakitler, { E: E, r: r, degisiklikSayisi: degisiklikSayisi, c0: c0 }, ctx) };
  }

  // Değişikliğin versiyon numarası: sözleşmenin tüm değişiklikleri içinde ölçüm tarihine göre sırası
  function versiyonNo(d) { return d._versiyon; }

  /* ---------------- Sözleşme özeti (dönem) [H16, H17, H20] ---------------- */

  function ozetUret(k, satirlar, nakitler, durum, ctx) {
    var T = ctx.T, ds = ctx.ds, db = ctx.db;
    function sonSatir(sinirIso) {
      var s = null;
      for (var i = 0; i < satirlar.length; i++) { if (satirlar[i].tarih <= sinirIso) s = satirlar[i]; else break; }
      return s;
    }
    var dbOnce = sonSatir(T.iso(db - 1)), dsS = sonSatir(T.iso(ds));
    var top = function (alan) { return satirlar.reduce(function (t, s) { return t + (s.donem_ici ? s[alan] : 0); }, 0); };
    var fxDs = ctx.kur.fx(k.sozlesme_pb, ds);

    var yukDs = dsS ? dsS.yukf_kapanis : 0;
    var bir = T.aySonu(ds, 12), bes = T.aySonu(ds, 60);
    // [H20] Kısa vadeli kısım (TMS 1.69): dönem sonundan sonraki 12 ay içinde vadesi gelen ödemelerin dönem sonuna
    // iskonto edilmiş değeri. Dönem sonu bakiyesi günün sonundadır (an = ds + 1); ödeme günün başındadır (an = g).
    // Dönem sonrasında ölçüm olmadığından oran sabittir; sonuç 0 ile dönem sonu bakiyesi arasında kalır.
    var dsIso = T.iso(ds), birIso = T.iso(bir), kisaSpb = 0;
    satirlar.forEach(function (s) {
      if (s.tarih > dsIso && s.tarih <= birIso && s.yuk_odeme) kisaSpb += s.yuk_odeme * Math.pow(1 + s.oran, -(T.gun(s.tarih) - (ds + 1)) / 365);
    });
    var kisa = kisaSpb * fxDs;
    var vade = [0, 0, 0];
    nakitler.forEach(function (p) {
      if (p.g <= ds || p.tur === "fesih_bedeli") return;
      vade[p.g <= bir ? 0 : p.g <= bes ? 1 : 2] += p.tutar * fxDs;
    });
    var kiralar = nakitler.filter(function (p) { return p.tur === "kira"; });
    var khvDs = dsS ? dsS.khv_kapanis : 0, restDs = dsS ? dsS.rest_kapanis : 0;
    var evs = ctx.A.ertelenmis_vergi === "Evet";
    var gecici = yukDs + restDs - khvDs;

    return {
      sozlesme_no: k.sozlesme_no, sozlesme_adi: k.sozlesme_adi, varlik_sinifi: k.varlik_sinifi, para_birimi: k.sozlesme_pb,
      baslangic: T.iso(durum.c0), bitis: T.iso(durum.E), kiralama_suresi: monthsBetween(T, durum.c0, durum.E),
      guncel_oran: dsS ? dsS.oran : durum.r, degisiklik_sayisi: durum.degisiklikSayisi,
      toplam_odeme_sayisi: kiralar.length, kalan_odeme_sayisi: kiralar.filter(function (p) { return p.g > ds; }).length,
      yuk_donem_basi: dbOnce ? dbOnce.yukf_kapanis : 0, yuk_yeni: top("yukf_ilk"), yuk_faiz: top("yukf_faiz"), yuk_odeme: top("yukf_odeme"),
      yuk_yeniden_olcum: top("yukf_yeniden_olcum"), yuk_azalis: top("yukf_azalis"), yuk_kur_farki: top("yukf_kur_farki"),
      yuk_donem_sonu: yukDs, yuk_kisa: kisa, yuk_uzun: yukDs - kisa,
      khv_donem_basi: dbOnce ? dbOnce.khv_kapanis : 0, khv_ilk: top("khv_ilk"), khv_amortisman: top("khv_amortisman"),
      khv_yeniden_olcum: top("khv_yeniden_olcum"), khv_azalis: top("khv_azalis"), khv_transfer: top("khv_transfer"), khv_donem_sonu: khvDs,
      kz: top("kz"),
      rest_donem_basi: dbOnce ? dbOnce.rest_kapanis : 0, rest_ilk: top("rest_ilk"), rest_faiz: top("rest_faiz"), rest_kur_farki: top("rest_kur_farki"), rest_donem_sonu: restDs,
      vade_1_yil: vade[0], vade_1_5_yil: vade[1], vade_5_yil_ustu: vade[2],
      ertelenmis_vergi_gecici_fark: evs ? gecici : null, ertelenmis_vergi: evs ? gecici * Number(ctx.A.ertelenmis_vergi_oran) : null
    };
  }

  function monthsBetween(T, c0, E) {
    var n = 0; while (T.ayEkle(c0, n + 1) - 1 <= E) n++; return n;
  }

  /* ---------------- GL (tam TFRS kayıtları, FPB) ----------------
     Her kayıt satırı Hareketler'deki bir veya birkaç hücreye bağlıdır (kaynak):
       tutar = YUVARLA(Σ işaret × Hareketler[satır][alan]; 2)
     Her kaydın bir "denge" satırı vardır; tutarı kaydın diğer satırlarından bulunur,
     böylece 2 haneye yuvarlanmış kayıt her zaman dengelidir. Yazıcı bunları formül olarak yazar. */

  function yuvarla2(x) { return Math.round(x * 100) / 100; }

  // kalem: { hesap, taraf: "B"|"A", terimler: [[alan, işaret]], denge: bool } veya { hesap, taraf, tutar }
  function kayit(tarih, no, olay, aciklama, satir, satirNo, kalemler) {
    var k = kalemler.map(function (x) {
      var ham = x.tutar != null ? x.tutar : x.denge ? null : x.terimler.reduce(function (t, tr) { return t + tr[1] * satir[tr[0]]; }, 0);
      return { x: x, ham: ham, tutar: ham == null ? null : yuvarla2(ham) };
    }).filter(function (y) { return y.x.denge || Math.abs(y.ham) > 1e-9; });
    var digerleri = k.filter(function (y) { return !y.x.denge; });
    if (!digerleri.length || digerleri.every(function (y) { return y.tutar === 0; })) return [];
    var b = 0, a = 0;
    digerleri.forEach(function (y) { if (y.x.taraf === "B") b += y.tutar; else a += y.tutar; });
    k.forEach(function (y) { if (y.x.denge) y.tutar = yuvarla2(y.x.taraf === "B" ? a - b : b - a); });
    var id = {};
    return k.filter(function (y) { return y.tutar !== 0; }).map(function (y) {
      return {
        _kayit: id, kayit_no: null, tarih: tarih, sozlesme_no: no, olay: olay, hesap: y.x.hesap,
        borc: y.x.taraf === "B" ? y.tutar : null, alacak: y.x.taraf === "A" ? y.tutar : null, aciklama: aciklama,
        kaynak: y.x.terimler && !y.x.denge ? { satir: satirNo, terimler: y.x.terimler } : null, denge: !!y.x.denge
      };
    });
  }

  var OLAY_DEVIR_GUN_SONU = "Süre Sonunda Mülkiyet Devri (MDV'ye Transfer)";
  var H = {
    KHV: "Kullanım Hakkı Varlıkları", BA: "Birikmiş Amortisman – KHV", YUK: "Kiralama Yükümlülükleri",
    FAIZ: "Kiralama Faiz Giderleri", AMORT: "Amortisman Giderleri – KHV", BANKA: "Bankalar",
    KUR_Z: "Kambiyo Zararları", KUR_K: "Kambiyo Kârları", PESIN: "Peşin Ödenmiş Kiralar", TESVIK: "Alınan Kiralama Teşvikleri",
    REST: "Restorasyon Karşılığı", REST_F: "Finansman Giderleri – Restorasyon Karşılığı",
    KZ_K: "Kiralama Değişikliği Kârları", KZ_Z: "Kiralama Değişikliği Zararları",
    MDV: "Maddi Duran Varlıklar", BA_MDV: "Birikmiş Amortisman – MDV"
  };
  function kB(hesap, alan, isaret) { return { hesap: hesap, taraf: "B", terimler: [[alan, isaret || 1]] }; }
  function kA(hesap, alan, isaret) { return { hesap: hesap, taraf: "A", terimler: [[alan, isaret || 1]] }; }
  function dB(hesap) { return { hesap: hesap, taraf: "B", denge: true }; }
  function dA(hesap) { return { hesap: hesap, taraf: "A", denge: true }; }
  // İki satırlı kayıt: işaretine göre yön değiştirir
  function ikili(s, alan, pozitifB, pozitifA) {
    return s[alan] > 0 ? [kB(pozitifB, alan), dA(pozitifA)] : [kB(pozitifA, alan, -1), dA(pozitifB)];
  }
  // Kur farkı: zarar Kambiyo Zararları'na, kazanç Kambiyo Kârları'na
  function kurKaydi(s, alan, hesap) {
    return s[alan] > 0 ? [kB(H.KUR_Z, alan), dA(hesap)] : [kB(hesap, alan, -1), dA(H.KUR_K)];
  }

  function glUret(satirlar, k, ctx, ofset) {
    var out = [], no = k.sozlesme_no;
    satirlar.forEach(function (s, i) {
      if (!s.donem_ici) return;
      var sn = ofset + i;
      function ekle(aciklama, kalemler) { out.push.apply(out, kayit(s.tarih, no, s.olay, aciklama, s, sn, kalemler)); }
      if (s.olay === "Başlangıç") {
        ekle("Kiralamanın ilk kaydı", [dB(H.KHV), kB(H.TESVIK, "ek_tesvik"), kA(H.YUK, "yukf_ilk"), kA(H.BANKA, "ek_gun0"),
          kA(H.BANKA, "ek_dogrudan"), kA(H.PESIN, "ek_pesin"), kA(H.REST, "rest_ilk")]);
        return;
      }
      if (Math.abs(s.yukf_faiz) > 1e-9) ekle("Faiz tahakkuku", ikili(s, "yukf_faiz", H.FAIZ, H.YUK));
      if (s.khv_amortisman) ekle("KHV amortismanı", [kB(H.AMORT, "khv_amortisman"), dA(H.BA)]);
      if (s.rest_faiz) ekle("Restorasyon karşılığı iskonto çözülmesi", [kB(H.REST_F, "rest_faiz"), dA(H.REST)]);
      if (s.yukf_odeme) ekle("Kira ödemesi", [kB(H.YUK, "yukf_odeme"), dA(H.BANKA)]);
      if (s.ek_dogrudan) ekle("Değişiklik doğrudan maliyeti", [kB(H.KHV, "ek_dogrudan"), dA(H.BANKA)]);
      // Azalış (46(a)) / tamamen fesih: fark kâr/zarara
      if (s.yukf_azalis || s.khv_azalis || s.ek_fesih_bedeli) {
        var kzA = s.yukf_azalis - s.khv_azalis - s.ek_fesih_bedeli;
        // [H24] KHV maliyeti net tutar + kapanan birikmiş amortisman kadar azalır
        ekle(s.olay === "Sözleşmenin Tamamen Feshedilmesi" ? "Sözleşmenin feshi" : "Kısmi bilanço dışı bırakma",
          [kB(H.YUK, "yukf_azalis"), kB(H.BA, "ba_azalis"), { hesap: H.KHV, taraf: "A", terimler: [["khv_azalis", 1], ["ba_azalis", 1]] },
            kA(H.BANKA, "ek_fesih_bedeli"), kzA >= 0 ? dA(H.KZ_K) : dB(H.KZ_Z)]);
      }
      if (s.kapanis_kaydi === "bitis") ekle("Biten kiralamanın kapanışı", [kB(H.BA, "ba_azalis"), dA(H.KHV)]);
      if (s.kapanis_kaydi === "transfer") // [H24] brüt aktarım
        ekle("Mülkiyet devri: MDV'ye transfer", [{ hesap: H.MDV, taraf: "B", terimler: [["khv_transfer", 1], ["ba_azalis", 1]] },
          kB(H.BA, "ba_azalis"), kA(H.BA_MDV, "ba_azalis"), dA(H.KHV)]);
      // Yeniden ölçüm; KHV'ye yansıyan kısım = khv_yeniden_olcum − değişiklik doğrudan maliyeti (16.39 aşımı kâra)
      if (s.yukf_yeniden_olcum > 0) ekle("Yeniden ölçüm", [kB(H.KHV, "yukf_yeniden_olcum"), dA(H.YUK)]);
      else if (s.yukf_yeniden_olcum < 0) {
        var khvK = s.khv_yeniden_olcum - s.ek_dogrudan, kalemler = [kB(H.YUK, "yukf_yeniden_olcum", -1)];
        if (Math.abs(s.yukf_yeniden_olcum - khvK) > 1e-9) // 16.39: KHV sıfırda durdu, aşan kısım kâra
          kalemler.push({ hesap: H.KHV, taraf: "A", terimler: [["khv_yeniden_olcum", -1], ["ek_dogrudan", 1]] }, dA(H.KZ_K));
        else kalemler.push(dA(H.KHV));
        ekle("Yeniden ölçüm", kalemler);
      }
      if (Math.abs(s.yukf_kur_farki) > 1e-9) ekle("Kur farkı (kira yükümlülüğü)", kurKaydi(s, "yukf_kur_farki", H.YUK));
      if (Math.abs(s.rest_kur_farki) > 1e-9) ekle("Kur farkı (restorasyon karşılığı)", kurKaydi(s, "rest_kur_farki", H.REST));
    });
    return out;
  }

  R.TFRS16.HESAPLAR = H; // yazıcı defter mutabakatı için
  R.TFRS16.OLAY_DEVIR_GUN_SONU = OLAY_DEVIR_GUN_SONU; // yazıcı: gün sonu olayı (an = tarih + 1)
  R.TFRS16.hesapla = function (veri) { return hesapla(JSON.parse(JSON.stringify(veri))); };
  R.TFRS16.hesapla.SURUM = MOTOR_SURUMU;
})(typeof window !== "undefined" ? window : globalThis);
