/* ==========================================================================
   Raporla.MerkezKontrol: kontrol merkezi (ortak, araçtan bağımsız)
   --------------------------------------------------------------------------
   Akıştaki 2. adım: okuyucunun JSON'unu denetler. JSON'u DEĞİŞTİRMEZ; geçerse aynı
   JSON hesaplayıcıya gider. Üç iş yapar:

   1. Merkez kontroller (bu dosyada, her araçta aynı, registry'ye göre çalışır):
      dosya, sayfalar, sayfa adları, sürüm, yapısal kodlar, tek satırlı sayfalar,
      hücre türü, liste, sınır, zorunlu alan, basit şartlı alan.
      Ekranda numarasız "(*)" ile gösterilir ve toplam sayıya katılmaz.
   2. Aracın kontrollerini (araclar/<arac>/kontroller.js) çalıştırır. Bunlar ekranda
      kendi numaralarıyla görünür: "(12/56)". Numara = kontrollerin dosyadaki sırası.
   3. Sonucu sayfadaki kutuya yazar (kutuyaYaz).

   Merkez kontrollerden yapısal olanlar (dosya, sayfa, sürüm, 5. satır) hata verirse
   sonraki kontroller çalışmaz ("atlandı"). Diğer hatalarda bütün kontroller çalışır,
   kullanıcı tüm hataları tek seferde görür.

   Kontrol tanımı:
     { kod, yer, aciklama, seviye: "Hata"|"Uyarı"|"Bilgi", mesaj, yapisal?, kural: function (c) { c.bulgu(...) } }
   mesaj içindeki {yer_tutucu}'lar c.bulgu'ya verilen parametrelerle doldurulur.
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};

  var hamMi = function (v) { return v != null && typeof v === "object" && "ham" in v; };

  function trTarih(iso) { var p = String(iso).split("-"); return p.length === 3 ? p[2] + "." + p[1] + "." + p[0] : iso; }
  function trSayi(n) { var p = String(n).split("."); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, "."); return p.join(","); }

  /* ---------- Bağlam: kurallara verilen yardımcılar ---------- */

  function Baglam(json, reg, hataliHucreler) {
    this.json = json; this.reg = reg; this.veri = json.veri || {};
    this.hatali = hataliHucreler; // "anahtar|satır|alan" → true (hücre kontrollerinde hata almış değerler)
    var self = this;
    this.sayfa = {}; reg.sayfalar.forEach(function (s) { self.sayfa[s.anahtar] = s; });
    this._bulgular = null;
  }
  // Kayıttaki alanların hepsi kullanılabilir mi? (boş olabilir, ama ham/hatalı olmamalı)
  Baglam.prototype.gecerli = function (anahtar, kayit, alanlar) {
    for (var i = 0; i < alanlar.length; i++) {
      var v = kayit[alanlar[i]];
      if (hamMi(v) || this.hatali[anahtar + "|" + kayit._satir + "|" + alanlar[i]]) return false;
    }
    return true;
  };
  Baglam.prototype.hucre = function (anahtar, alan, satir) {
    var s = this.sayfa[anahtar], y = this.json.yapi.sayfalar[s.harf];
    var sutun = y && y.kodlar[alan];
    return sutun ? sutun + satir : String(satir);
  };
  // Bir bulgu ekler. p: mesajdaki yer tutucular; yer: { anahtar, satir, alan } (hücre adresi için)
  Baglam.prototype.bulgu = function (p, yer, ozelMesaj) {
    this._bulgular.push({ p: p || {}, yer: yer || null, mesaj: ozelMesaj || null });
  };

  /* ---------- Merkez kontroller ---------- */

  function ortakKontroller(reg, ayar) {
    var ozelSart = ayar.ozelSartlar || [], ozelListe = ayar.ozelListeler || [];
    function herKayit(c, fn) {
      reg.sayfalar.forEach(function (s) {
        var v = c.veri[s.anahtar];
        var kayitlar = s.bicim === "tek" ? [v || { _satir: s.veriBaslangic }] : (v || []);
        kayitlar.forEach(function (k) { s.alanlar.forEach(function (a) { if (a.tur !== "formul") fn(s, k, a, k[a.kod]); }); });
      });
    }
    function yer(s, k, a) { return { anahtar: s.anahtar, satir: k._satir, alan: a.kod }; }

    return [
      { kod: "dosya", yer: "Genel", aciklama: "Dosya okunabiliyor mu?", seviye: "Hata", yapisal: true,
        mesaj: "Dosya okunamadı. Dosyanın bozuk olmadığından ve Excel'de .xlsx olarak kaydedildiğinden emin olun.",
        kural: function (c) { if (!c.json.dosya.okundu) c.bulgu(); } },
      { kod: "sayfalar", yer: "Genel", aciklama: "Şablonun bütün sayfaları var mı?", seviye: "Hata", yapisal: true,
        mesaj: "Şablonda eksik sayfa var: {sayfa}. Güncel şablonu indirip verilerinizi aktarın.",
        kural: function (c) {
          var eksik = reg.sayfalar.filter(function (s) { return !c.json.yapi.sayfalar[s.harf].bulundu; });
          if (eksik.length) c.bulgu({ sayfa: eksik.map(function (s) { return s.ad; }).join(", ") });
        } },
      { kod: "sayfa_adlari", yer: "Genel", aciklama: "Sayfa adları doğru okunuyor mu?", seviye: "Hata", yapisal: true,
        mesaj: "Sayfa adı beklenenden farklı okundu: \"{okunan}\" (beklenen \"{beklenen}\"). Sayfa adlarını değiştirmeyin. Değiştirmediyseniz Türkçe karakterler bozuk okunuyordur; sitedeki SheetJS dosyasının UTF-8 olarak kaydedildiğini kontrol edin.",
        kural: function (c) {
          reg.sayfalar.forEach(function (s) {
            var y = c.json.yapi.sayfalar[s.harf];
            if (y.okunanAd !== s.ad) c.bulgu({ okunan: y.okunanAd, beklenen: s.ad });
          });
        } },
      { kod: "surum", yer: "Genel", aciklama: "Şablon sürümü güncel mi?", seviye: "Hata", yapisal: true,
        mesaj: "Şablon sürümü uyumsuz (yüklenen: {yuklenen}, güncel: {guncel}). Güncel şablonu indirip verilerinizi aktarın.",
        kural: function (c) {
          if (c.json.yapi.surum !== reg.sablonSurumu) c.bulgu({ yuklenen: c.json.yapi.surum || "bilinmiyor", guncel: reg.sablonSurumu });
        } },
      { kod: "yapisal_kodlar", yer: "Genel", aciklama: "Yapısal kodlar (5. satır) tam ve değiştirilmemiş mi?", seviye: "Hata", yapisal: true,
        mesaj: "{sayfa} sayfasının 5. satırı değiştirilmiş ({ayrinti}). 5. satırı ve sütun düzenini değiştirmeyin.",
        kural: function (c) {
          reg.sayfalar.forEach(function (s) {
            var kodlar = c.json.yapi.sayfalar[s.harf].kodlar, bilinen = {};
            var eksik = s.alanlar.filter(function (a) { bilinen[a.kod] = 1; return !kodlar[a.kod]; }).map(function (a) { return a.kod; });
            var fazla = Object.keys(kodlar).filter(function (k) { return !bilinen[k]; });
            if (eksik.length || fazla.length) {
              c.bulgu({ sayfa: s.ad, ayrinti: (eksik.length ? "eksik: " + eksik.join(", ") : "") + (eksik.length && fazla.length ? "; " : "") + (fazla.length ? "tanınmayan: " + fazla.join(", ") : "") });
            }
          });
        } },
      { kod: "tek_satir", yer: "Genel", aciklama: "Tek satırlık sayfalarda yalnızca 6. satır mı dolu?", seviye: "Hata",
        mesaj: "{sayfa} sayfasında yalnızca 6. satır doldurulmalıdır (dolu diğer satırlar: {satirlar}).",
        kural: function (c) {
          reg.sayfalar.forEach(function (s) {
            var f = c.json.yapi.sayfalar[s.harf].fazlaSatirlar;
            if (s.bicim === "tek" && f.length) c.bulgu({ sayfa: s.ad, satirlar: f.join(", ") });
          });
        } },
      { kod: "tur", yer: "Genel", aciklama: "Hücre değerleri doğru türde mi? (tarih, sayı, metin)", seviye: "Hata", mesaj: "",
        kural: function (c) {
          herKayit(c, function (s, k, a, v) {
            var m = null;
            if (hamMi(v)) {
              if (v.tip === "hata") m = "Hücrede Excel hatası var (" + v.ham + "). Değeri düzeltin.";
              else if (v.tip === "mantiksal") m = "DOĞRU/YANLIŞ değeri girilemez.";
              else if (a.tur === "tarih" && v.tip === "sayi") m = "Tarihte saat bilgisi var. Yalnızca tarih girin.";
              else if (a.tur === "tarih") m = "Tarih metin olarak girilmiş (\"" + String(v.ham).slice(0, 30) + "\"). Hücreye tarih girin ya da Değerleri Yapıştır kullanın.";
              else if (a.tur === "ondalik" || a.tur === "tamsayi") m = "Sayı metin olarak girilmiş (\"" + String(v.ham).slice(0, 30) + "\"). Hücreye sayı girin ya da Değerleri Yapıştır kullanın.";
              else m = "Bu alana metin girilmelidir.";
            } else if (a.tur === "tamsayi" && typeof v === "number" && v !== Math.floor(v)) m = "Tam sayı girin (ör. 36).";
            if (m) c.bulgu({}, yer(s, k, a), m);
          });
        } },
      { kod: "liste", yer: "Genel", aciklama: "Liste alanlarında yalnızca listedeki değerler mi var?", seviye: "Hata", mesaj: "",
        kural: function (c) {
          herKayit(c, function (s, k, a, v) {
            if (a.tur !== "liste" || v == null || hamMi(v) || ozelListe.indexOf(a.kod) !== -1) return;
            var liste = a.satirIciListe || (a.liste && reg.listeler[a.liste]);
            if (liste && liste.map(String).indexOf(String(v)) === -1) c.bulgu({}, yer(s, k, a), "Açılır listeden bir değer seçin (girilen: \"" + v + "\").");
            else if (a.izinli && a.izinli.indexOf(v) === -1) c.bulgu({}, yer(s, k, a), "Bu sürümde yalnızca \"" + a.izinli.join("\", \"") + "\" seçilebilir.");
          });
        } },
      { kod: "sinir", yer: "Genel", aciklama: "Sayı ve tarihler izin verilen aralıkta mı?", seviye: "Hata", mesaj: "",
        kural: function (c) {
          herKayit(c, function (s, k, a, v) {
            if (v == null || hamMi(v) || (!a.min && !a.max)) return;
            var tarih = a.tur === "tarih";
            if (!tarih && typeof v !== "number") return;
            function kars(x, y) { return tarih ? (x < y ? -1 : x > y ? 1 : 0) : x - y; }
            var alt = a.min && (a.min.haric ? kars(v, a.min.deger) <= 0 : kars(v, a.min.deger) < 0);
            var ust = a.max && (a.max.haric ? kars(v, a.max.deger) >= 0 : kars(v, a.max.deger) > 0);
            if (alt || ust) c.bulgu({}, yer(s, k, a), aralikMesaji(a));
          });
        } },
      { kod: "zorunlu", yer: "Genel", aciklama: "Zorunlu alanlar dolu mu?", seviye: "Hata", mesaj: "",
        kural: function (c) {
          herKayit(c, function (s, k, a, v) { if (a.zorunluluk === "zorunlu" && v == null) c.bulgu({}, yer(s, k, a), "Bu alan zorunludur."); });
        } },
      { kod: "sartli", yer: "Genel", aciklama: "Şartlı zorunlu alanlar şartı sağlandığında dolu mu?", seviye: "Hata", mesaj: "",
        kural: function (c) {
          var basliklar = {};
          reg.sayfalar.forEach(function (s) { s.alanlar.forEach(function (a) { basliklar[a.kod] = a.baslik; }); });
          var tekler = reg.sayfalar.filter(function (s) { return s.bicim === "tek"; }).map(function (s) { return c.veri[s.anahtar] || {}; });
          herKayit(c, function (s, k, a, v) {
            if (a.zorunluluk !== "sartli" || !a.sartKosulu || v != null || ozelSart.indexOf(a.kod) !== -1) return;
            var saglandi = a.sartKosulu.veya.some(function (kosul) {
              var d = kosul.alan in k ? k[kosul.alan] : tekler.reduce(function (x, t) { return x !== undefined ? x : t[kosul.alan]; }, undefined);
              if (d == null || hamMi(d)) return false;
              return kosul.op === "=" ? String(d) === String(kosul.deger) : typeof d === "number" && d > kosul.deger;
            });
            if (saglandi) c.bulgu({}, yer(s, k, a), "Bu alan zorunludur (" + a.sartKosulu.veya.map(function (kosul) {
              return "\"" + (basliklar[kosul.alan] || kosul.alan) + "\" " + (kosul.op === "=" ? "= " + kosul.deger : "> " + kosul.deger);
            }).join(" veya ") + " olduğu için).");
          });
        } }
    ];
  }

  function aralikMesaji(a) {
    var oran = a.max && a.max.deger === 1 && a.tur === "ondalik";
    function goster(s) {
      if (a.tur === "tarih") return trTarih(s.deger);
      if (oran) return "%" + trSayi(Math.round(s.deger * 10000) / 100);
      return trSayi(s.deger);
    }
    var p = [];
    if (a.min) p.push(goster(a.min) + (a.min.haric ? "'dan büyük" : " veya daha büyük"));
    if (a.max) p.push(goster(a.max) + (a.max.haric ? "'dan küçük" : " veya daha küçük"));
    return "Değer " + p.join(" ve ") + " olmalıdır" + (oran ? " (ör. %25 için 25 yazın, hücre yüzde biçimindedir)" : "") + ".";
  }

  /* ---------- Çalıştırıcı ---------- */

  // arac: { registry, kontroller: [...], ozelSartlar?, ozelListeler? }
  // ilerle(sonuc): her kontrol bittiğinde çağrılır
  function calistir(json, arac, ilerle) {
    var reg = arac.registry;
    var merkez = ortakKontroller(reg, arac).map(function (k) { return Object.assign({ merkez: true, no: null }, k); });
    var aracin = arac.kontroller.map(function (k, i) { return Object.assign({}, k, { no: i + 1 }); }); // numara = sıra
    var liste = merkez.concat(aracin);
    var hatali = {};
    var c = new Baglam(json, reg, hatali);
    var sonuclar = [], bulgular = [], dur = false;

    liste.forEach(function (k, i) {
      var sonuc = { merkez: !!k.merkez, no: k.no, toplam: aracin.length, kod: k.kod, aciklama: k.aciklama, seviye: k.seviye, durum: "tamam", sayi: 0, bulgular: [] };
      if (dur) { sonuc.durum = "atlandi"; }
      else {
        c._bulgular = [];
        try { k.kural(c); }
        catch (e) {
          c._bulgular = [];
          sonuc.durum = "ic_hata";
          var ib = { seviye: "Hata", kod: "IC_HATA", kontrolNo: k.no, sozlesme_no: null, mesaj: "Kontrol \"" + k.aciklama + "\" çalıştırılamadı (iç hata: " + (e && e.message ? e.message : e) + ")." };
          sonuc.bulgular.push(ib); bulgular.push(ib);
        }
        c._bulgular.forEach(function (b) {
          var m = b.mesaj || k.mesaj;
          Object.keys(b.p).forEach(function (anahtar) {
            var d = b.p[anahtar];
            if (/tarih|baslangic|bitis/.test(anahtar) && /^\d{4}-\d{2}-\d{2}$/.test(String(d))) d = trTarih(d);
            m = m.split("{" + anahtar + "}").join(d);
          });
          var s = null, hucre = null;
          if (b.yer) {
            s = c.sayfa[b.yer.anahtar];
            hucre = b.yer.alan ? c.hucre(b.yer.anahtar, b.yer.alan, b.yer.satir) : String(b.yer.satir);
            if (k.seviye === "Hata" && b.yer.alan) hatali[b.yer.anahtar + "|" + b.yer.satir + "|" + b.yer.alan] = true;
          }
          var alan = s && b.yer.alan ? s.alanlar.filter(function (a) { return a.kod === b.yer.alan; })[0] : null;
          var bulgu = { seviye: k.seviye, kod: k.kod, kontrolNo: k.no, sozlesme_no: b.p.sozlesme_no || null,
            sayfa: s ? s.ad : null, hucre: hucre, baslik: alan ? alan.baslik : null, mesaj: m };
          sonuc.bulgular.push(bulgu); bulgular.push(bulgu);
        });
        sonuc.sayi = sonuc.bulgular.length;
        if (sonuc.durum !== "ic_hata" && sonuc.sayi) sonuc.durum = { "Hata": "hata", "Uyarı": "uyari", "Bilgi": "bilgi" }[k.seviye];
        if (k.yapisal && sonuc.sayi) dur = true;
      }
      sonuclar.push(sonuc);
      if (ilerle) ilerle(sonuc);
    });
    var hataSayisi = bulgular.filter(function (b) { return b.seviye === "Hata"; }).length;
    return { gecti: hataSayisi === 0, hataSayisi: hataSayisi, sonuclar: sonuclar, bulgular: bulgular };
  }

  // Bulgunun ekranda/Uyarılar sayfasında gösterilecek tek satırlık metni
  function bulguMetni(b) {
    var yer = b.sayfa ? b.sayfa + (b.hucre ? " " + b.hucre : "") + (b.baslik ? " (" + b.baslik + ")" : "") + ": " : "";
    return yer + b.mesaj;
  }

  /* ---------- Ekrandaki kontrol kutusu ----------
     Üstte özet ve (varsa) bütün hatalar; altında kaydırılabilir kontrol listesi.
     Kullanıcı verisi içeren metinler yalnızca textContent ile yazılır. */
  var IKON = { tamam: "✓", hata: "✗", uyari: "!", bilgi: "i", atlandi: "–", ic_hata: "✗" };
  var ETIKET = { hata: "hata", uyari: "uyarı", bilgi: "bilgi", ic_hata: "iç hata" };
  var GOSTERIM_SINIRI = 200;

  function el(etiket, sinif, metin) {
    var e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (metin != null) e.textContent = metin;
    return e;
  }
  function bulguListesi(bulgular, sinif) {
    var ul = el("ul", sinif);
    bulgular.slice(0, GOSTERIM_SINIRI).forEach(function (b) { ul.appendChild(el("li", null, bulguMetni(b))); });
    if (bulgular.length > GOSTERIM_SINIRI) ul.appendChild(el("li", "kk-fazla", "… ve " + (bulgular.length - GOSTERIM_SINIRI) + " tane daha"));
    return ul;
  }

  function kutuyaYaz(sonuc, kutu) {
    kutu.textContent = "";
    kutu.hidden = false;
    var say = function (sev) { return sonuc.bulgular.filter(function (b) { return b.seviye === sev; }).length; };
    var h = say("Hata"), u = say("Uyarı"), b = say("Bilgi");
    var aracin = sonuc.sonuclar.filter(function (s) { return !s.merkez; });
    var calisan = aracin.filter(function (s) { return s.durum !== "atlandi"; }).length;
    var ozet = el("div", "kk-ozet " + (h ? "kk-ozet-hata" : "kk-ozet-tamam"));
    ozet.appendChild(el("strong", null, h ? h + " hata bulundu; hesaplama yapılmadı." : "Kontroller tamamlandı; hata yok."));
    ozet.appendChild(el("span", null, " " + calisan + "/" + aracin.length + " kontrol çalıştı (merkez kontroller hariç) · " + u + " uyarı · " + b + " bilgi." +
      (h ? " Hataları düzeltip dosyayı yeniden yükleyin." : (u || b) ? " Uyarı ve bilgiler sonuç dosyasının Uyarılar sayfasına da yazılır." : "")));
    kutu.appendChild(ozet);
    if (h) kutu.appendChild(bulguListesi(sonuc.bulgular.filter(function (x) { return x.seviye === "Hata"; }), "kk-hatalar"));

    var liste = el("ol", "kk-liste");
    sonuc.sonuclar.forEach(function (s) {
      var li = el("li", "kk-" + s.durum);
      var ust = (s.merkez ? "(*)" : "(" + s.no + "/" + s.toplam + ")") + " " + IKON[s.durum] + " " + s.aciklama;
      if (s.durum === "atlandi") ust += " (atlandı)";
      else if (s.sayi) ust += " — " + s.sayi + " " + ETIKET[s.durum];
      li.appendChild(el("span", null, ust));
      if (s.sayi && s.durum !== "hata") li.appendChild(bulguListesi(s.bulgular, "kk-alt"));
      liste.appendChild(li);
    });
    kutu.appendChild(liste);
  }

  R.MerkezKontrol = { calistir: calistir, bulguMetni: bulguMetni, hamMi: hamMi, trTarih: trTarih, kutuyaYaz: kutuyaYaz };
})(typeof window !== "undefined" ? window : globalThis);
