/* OTOMATİK ÜRETİLDİ (v0.1.0), v0.1.1 değişiklikleri elle işlendi (gelistirme/sablon/sutun_ekle_v011.py ve kur_sutunlari_v011.py ile aynı değişiklikler). Kaynak: sablon.xlsx */
(function (kok) {
  var R = kok.Raporla = kok.Raporla || {};
  R.TFRS16 = R.TFRS16 || {};
  R.TFRS16.registry = {
 "sablonSurumu": "v0.1.1",
 "uretim": "2026-12-08",
 "surumAdi": "Sablon_Surumu",
 "listeler": {
  "Para_Birimleri": [
   "TRY",
   "USD",
   "EUR",
   "GBP",
   "CHF",
   "JPY",
   "CAD",
   "AUD",
   "SEK",
   "NOK",
   "DKK",
   "CNY",
   "RUB",
   "SAR",
   "AED",
   "QAR",
   "KWD",
   "PKR",
   "BGN",
   "IRR",
   "RON",
   "AZN",
   "KRW",
   "KZT",
   "XDR",
   "ECU",
   "DEM"
  ],
  "Hesaplama_Esas": [
   "Fiili/365 Sabit"
  ],
  "Evet_Hayır": [
   "Evet",
   "Hayır"
  ],
  "KHV_Modeli": [
   "Maliyet Modeli"
  ],
  "Amortisman_Yöntemi": [
   "Doğrusal Amortisman"
  ],
  "Varlık_Sınıfı": [
   "Arsa ve Araziler",
   "Binalar",
   "Taşıtlar",
   "Tesis, Makine ve Cihazlar",
   "Demirbaşlar",
   "Bilişim Teknolojisi Ekipmanları",
   "Hava ve Deniz Taşıtları",
   "Diğer"
  ],
  "İskonto_Türü": [
   "Kiralamadaki Zımni Faiz Oranı",
   "Alternatif Borçlanma Faiz Oranı"
  ],
  "Sözleşme_Değişiklik_Türü": [
   "Sözleşme Değişikliği",
   "Yeniden Ölçüm"
  ],
  "Sözleşme_Değişikliği_SD": [
   "Yalnızca Bedel Değişikliği",
   "Süre Uzatma",
   "Süre Kısaltma",
   "Kapsam Azalışı / Kısmi Fesih",
   "Kapsam Artışı (Ayrı sözleşme şartları sağlanmıyor)",
   "Sözleşmenin Tamamen Feshedilmesi"
  ],
  "Sözleşme_Değişikliği_YÖ": [
   "Endeks veya Orana Bağlı Değişken Kira Güncellemesi",
   "Kira Süresinin Yeniden Değerlendirilmesi",
   "Satın Alma Opsiyonunun Yeniden Değerlendirilmesi",
   "Kalıntı Değer Garantisi (KDG) Tutar Değişimi"
  ],
  "Ödeme_Sıklığı": [
   "Aylık",
   "3 Aylık",
   "6 Aylık",
   "Yıllık",
   "Tek Seferlik"
  ],
  "Sıklık_Ay": [
   1,
   3,
   6,
   12,
   0
  ],
  "Sözleşme_Süre_Tipi": [
   "Süreli",
   "Süresiz"
  ]
 },
 "degisiklikMatrisi": {
  "Yalnızca Bedel Değişikliği": {
   "yeni_iskonto_orani": "Z",
   "yeni_sozlesme_suresi": "-",
   "yeni_erkenfesih": "-",
   "yeni_feshedilebiliray": "-",
   "yeni_kullanim_karari": "-",
   "yeni_uzatma_opsiyonu": "-",
   "yeni_uzatma_karari": "-",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "-",
   "ilave_dogrudan_maliyet": "O",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "-",
   "yeni_kdg_tutari": "-"
  },
  "Süre Uzatma": {
   "yeni_iskonto_orani": "Z",
   "yeni_sozlesme_suresi": "Z",
   "yeni_erkenfesih": "O",
   "yeni_feshedilebiliray": "Ş",
   "yeni_kullanim_karari": "Ş",
   "yeni_uzatma_opsiyonu": "O",
   "yeni_uzatma_karari": "Ş",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "-",
   "ilave_dogrudan_maliyet": "O",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "O",
   "yeni_kdg_tutari": "-"
  },
  "Süre Kısaltma": {
   "yeni_iskonto_orani": "Z",
   "yeni_sozlesme_suresi": "Z",
   "yeni_erkenfesih": "O",
   "yeni_feshedilebiliray": "Ş",
   "yeni_kullanim_karari": "Ş",
   "yeni_uzatma_opsiyonu": "O",
   "yeni_uzatma_karari": "Ş",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "-",
   "ilave_dogrudan_maliyet": "-",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "-",
   "yeni_kdg_tutari": "-"
  },
  "Kapsam Azalışı / Kısmi Fesih": {
   "yeni_iskonto_orani": "Z",
   "yeni_sozlesme_suresi": "O",
   "yeni_erkenfesih": "O",
   "yeni_feshedilebiliray": "Ş",
   "yeni_kullanim_karari": "Ş",
   "yeni_uzatma_opsiyonu": "O",
   "yeni_uzatma_karari": "Ş",
   "kapsam_azalis_orani": "Z",
   "kapsam_dayanagi": "Z",
   "fesih_bedeli": "-",
   "ilave_dogrudan_maliyet": "-",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "-",
   "yeni_kdg_tutari": "-"
  },
  "Kapsam Artışı (Ayrı sözleşme şartları sağlanmıyor)": {
   "yeni_iskonto_orani": "Z",
   "yeni_sozlesme_suresi": "O",
   "yeni_erkenfesih": "O",
   "yeni_feshedilebiliray": "Ş",
   "yeni_kullanim_karari": "Ş",
   "yeni_uzatma_opsiyonu": "O",
   "yeni_uzatma_karari": "Ş",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "-",
   "ilave_dogrudan_maliyet": "O",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "O",
   "yeni_kdg_tutari": "-"
  },
  "Sözleşmenin Tamamen Feshedilmesi": {
   "yeni_iskonto_orani": "-",
   "yeni_sozlesme_suresi": "-",
   "yeni_erkenfesih": "-",
   "yeni_feshedilebiliray": "-",
   "yeni_kullanim_karari": "-",
   "yeni_uzatma_opsiyonu": "-",
   "yeni_uzatma_karari": "-",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "Z",
   "ilave_dogrudan_maliyet": "-",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "-",
   "yeni_kdg_tutari": "-"
  },
  "Endeks veya Orana Bağlı Değişken Kira Güncellemesi": {
   "yeni_iskonto_orani": "-",
   "yeni_sozlesme_suresi": "-",
   "yeni_erkenfesih": "-",
   "yeni_feshedilebiliray": "-",
   "yeni_kullanim_karari": "-",
   "yeni_uzatma_opsiyonu": "-",
   "yeni_uzatma_karari": "-",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "-",
   "ilave_dogrudan_maliyet": "-",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "-",
   "yeni_kdg_tutari": "-"
  },
  "Kira Süresinin Yeniden Değerlendirilmesi": {
   "yeni_iskonto_orani": "Z",
   "yeni_sozlesme_suresi": "O",
   "yeni_erkenfesih": "O",
   "yeni_feshedilebiliray": "Ş",
   "yeni_kullanim_karari": "Ş",
   "yeni_uzatma_opsiyonu": "O",
   "yeni_uzatma_karari": "Ş",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "O",
   "ilave_dogrudan_maliyet": "-",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "O",
   "yeni_kdg_tutari": "-"
  },
  "Satın Alma Opsiyonunun Yeniden Değerlendirilmesi": {
   "yeni_iskonto_orani": "Z",
   "yeni_sozlesme_suresi": "-",
   "yeni_erkenfesih": "-",
   "yeni_feshedilebiliray": "-",
   "yeni_kullanim_karari": "-",
   "yeni_uzatma_opsiyonu": "-",
   "yeni_uzatma_karari": "-",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "-",
   "ilave_dogrudan_maliyet": "-",
   "satinalma_kullanilacak": "Z",
   "yeni_satinalma_bedeli": "Ş",
   "yeni_satinalma_tarihi": "Ş",
   "yeni_faydali_omur": "Ş",
   "yeni_kdg_tutari": "-"
  },
  "Kalıntı Değer Garantisi (KDG) Tutar Değişimi": {
   "yeni_iskonto_orani": "-",
   "yeni_sozlesme_suresi": "-",
   "yeni_erkenfesih": "-",
   "yeni_feshedilebiliray": "-",
   "yeni_kullanim_karari": "-",
   "yeni_uzatma_opsiyonu": "-",
   "yeni_uzatma_karari": "-",
   "kapsam_azalis_orani": "-",
   "kapsam_dayanagi": "-",
   "fesih_bedeli": "-",
   "ilave_dogrudan_maliyet": "-",
   "satinalma_kullanilacak": "-",
   "yeni_satinalma_bedeli": "-",
   "yeni_satinalma_tarihi": "-",
   "yeni_faydali_omur": "-",
   "yeni_kdg_tutari": "Z"
  }
 },
 "sayfalar": [
  {
   "harf": "A",
   "ad": "A. BAŞLARKEN",
   "anahtar": "baslarken",
   "bicim": "tek",
   "yapisalKodSatiri": 5,
   "veriBaslangic": 6,
   "alanlar": [
    {
     "kod": "isletme_adi",
     "sutun": "A",
     "baslik": "Raporlayan İşletme",
     "tur": "metin",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "aciklama": "Finansal tablolar hazırlamakla yükümlü olan ya da finansal tablolar hazırlamayı seçen işletmedir."
    },
    {
     "kod": "donem_basi",
     "sutun": "B",
     "baslik": "Raporlama Dönemi Başı (Dönem Başı)",
     "tur": "tarih",
     "zorunluluk": "zorunlu",
     "min": {
      "deger": "2019-01-01",
      "haric": false
     },
     "max": {
      "deger": "2099-12-31",
      "haric": false
     },
     "aciklama": "Finansal tabloların hazırlandığı dönemin başlangıç tarihidir.\nÖrneğin 01.01.2026-31.12.2026 dönemi için 01.01.2026."
    },
    {
     "kod": "donem_sonu",
     "sutun": "C",
     "baslik": "Raporlama Dönemi Sonu (Dönem Sonu)",
     "tur": "tarih",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "kontroller": [
      5,
      6
     ],
     "aciklama": "Finansal tabloların hazırlandığı dönemin bitiş tarihidir. Dönem 12 aydan uzun olamaz.\nÖrneğin 01.01.2026-31.12.2026 dönemi için 31.12.2026."
    },
    {
     "kod": "fonksiyonel_pb",
     "sutun": "D",
     "baslik": "İşletmenin Fonksiyonel Para Birimi",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Para_Birimleri",
     "aciklama": "Raporlayan işletmenin fonksiyonel para birimi. Çevrimler, değerlemeler bu para birimine göre yapılır ve rapor sonuçları bu para biriminde gösterilir."
    },
    {
     "kod": "muafiyet_kisavade",
     "sutun": "E",
     "baslik": "Kısa Vadeli Kiralama Muafiyeti Uygulaması",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Evet_Hayır",
     "aciklama": "Kiralama süresi 12 ay veya daha kısa olan ve satın alma opsiyonu içermeyen sözleşmeler için isteğe bağlı muafiyettir. TFRS 16'da varlık sınıfı bazında seçilir; bu araçta seçim tüm varlık sınıflarına uygulanır."
    },
    {
     "kod": "muafiyet_dusukdeger",
     "sutun": "F",
     "baslik": "Düşük Değer Muafiyeti Uygulaması",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Evet_Hayır",
     "aciklama": "Dayanak varlığın yeni hâldeki değeri düşük olan kiralamalar için isteğe bağlı muafiyettir. Her sözleşme için ayrı seçilir (Kiralamalar sayfasında). Eşik bir sonraki sütunda belirlenir."
    },
    {
     "kod": "muafiyet_dusukdeger_tutar",
     "sutun": "G",
     "baslik": "Düşük Değer Eşiği (Fonksiyonel Para Birimi)",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "muafiyet_dusukdeger = Evet ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "muafiyet_dusukdeger",
        "op": "=",
        "deger": "Evet"
       }
      ]
     },
     "aciklama": "Varlığın YENİ hâldeki değeri bu eşiğin altındaysa düşük değerli sayılır. TFRS 16 kesin bir eşik koymaz; gerekçeler bölümünde (BC100) 5.000 ABD doları civarı örnek verilir. Eşik muhasebe politikasında belirlenir."
    },
    {
     "kod": "enflasyon_muhasebesi",
     "sutun": "H",
     "baslik": "TRY için TMS-29 Enflasyon Muh. Uygulaması",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "satirIciListe": [
      "Hayır"
     ],
     "izinli": [
      "Hayır"
     ],
     "aciklama": "TMS 29 (Yüksek Enflasyonlu Ekonomilerde Finansal Raporlama) bu sürümde desteklenmemektedir; Hayır seçilir. KHV gibi parasal olmayan kalemlerin enflasyon düzeltmesi sonraki sürümde eklenecektir."
    },
    {
     "kod": "ertelenmis_vergi",
     "sutun": "I",
     "baslik": "Ertelenmiş Vergi Hesaplaması",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Evet_Hayır",
     "aciklama": "Ertelenmiş vergi, varlık ve yükümlülüklerin defter değerleri ile vergiye esas değerleri arasındaki geçici farklar üzerinden hesaplanır."
    },
    {
     "kod": "ertelenmis_vergi_oran",
     "sutun": "J",
     "baslik": "Ertelenmiş Vergi Oranı",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": {
      "deger": 1,
      "haric": false
     },
     "sart": "ertelenmis_vergi = Evet ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "ertelenmis_vergi",
        "op": "=",
        "deger": "Evet"
       }
      ]
     },
     "aciklama": "Geçici farkların kapanacağı dönemlerde uygulanması beklenen, dönem sonu itibarıyla yasalaşmış veya fiilen yasalaşmış vergi oranıdır (Türkiye'de genellikle kurumlar vergisi oranı). Yüzde olarak girin (ör. %25 için 25 yazın)."
    },
    {
     "kod": "khv_modeli",
     "sutun": "K",
     "baslik": "Tüm Varlık Sınıfları için KHV Ölçüm Modeli",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "KHV_Modeli",
     "izinli": [
      "Maliyet Modeli"
     ],
     "aciklama": "TFRS-16 kapsamında kiralanan varlıkların gruplandırıldığı tüm dayanak varlık sınıfları (örneğin binalar, araçlar, makineler, IT ekipmanları) için Kullanım Hakkı Varlığı'nın (KHV) sonraki ölçümünde esas alınacak modeldir."
    },
    {
     "kod": "amortisman_yontemi",
     "sutun": "L",
     "baslik": "Tüm Varlık Sınıfları için Amortisman Yöntemi",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Amortisman_Yöntemi",
     "izinli": [
      "Doğrusal Amortisman"
     ],
     "aciklama": "KHV'nin giderleştirilme yöntemidir. Amortisman süresi kiralama süresi ile faydalı ömürden kısa olanıdır; mülkiyet devri veya kullanılacak satın alma opsiyonu varsa faydalı ömürdür. Bu sürümde yalnızca doğrusal yöntem desteklenir."
    },
    {
     "kod": "hesaplama_esasi",
     "sutun": "M",
     "baslik": "Hesaplama Yaklaşımı Esası",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Hesaplama_Esas",
     "izinli": [
      "Fiili/365 Sabit"
     ],
     "aciklama": "Faiz ve iskonto hesabında kullanılan gün sayım kuralıdır. Fiili/365 Sabit: iki tarih arasındaki gerçek gün sayısı 365'e bölünür (artık yıllarda da 365)."
    },
    {
     "kod": "baslarken_not1",
     "sutun": "N",
     "baslik": "İlave Notlar / Referanslar",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Serbest notlar. Hesaplamada kullanılmaz."
    }
   ]
  },
  {
   "harf": "B",
   "ad": "B. KİRALAMALAR",
   "anahtar": "kiralamalar",
   "bicim": "liste",
   "yapisalKodSatiri": 5,
   "veriBaslangic": 6,
   "alanlar": [
    {
     "kod": "sozlesme_no",
     "sutun": "A",
     "baslik": "Sözleşme No.",
     "tur": "kimlik",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "kontroller": [
      7
     ],
     "aciklama": "Sözleşmeyi tanımlayan, diğer sayfalara bağlayan benzersiz (unique) numara veya koddur. Bu sayfadaki her satır bir sözleşmeyi temsil eder."
    },
    {
     "kod": "sozlesme_adi",
     "sutun": "B",
     "baslik": "Sözleşme Adı",
     "tur": "metin",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "aciklama": "Sözleşmeyi tanımlayan isimdir. Rapor çıktısında sözleşmeyi tanımlamak için kullanılır. Bulunmaması durumunda veya kolaylaştırıcı olması amacıyla Sözleşme No. bu alanda da kullanılabilir."
    },
    {
     "kod": "sozlesme_tarafi",
     "sutun": "C",
     "baslik": "Kiraya Verenin Adı / Unvanı",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Sözleşmenin diğer tarafına (kiraya veren) ait kısa bilgidir."
    },
    {
     "kod": "varlik_sinifi",
     "sutun": "D",
     "baslik": "Varlık Sınıfı",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Varlık_Sınıfı",
     "aciklama": "Varlık sınıfı, benzer niteliğe ve işletme faaliyetlerindeki kullanıma sahip dayanak varlıkların gruplandırılmasıyla oluşturulan kategoridir. Bu alandaki seçime göre kiralama, sonuç raporunda ilgili grup bakiyesine dahil edilir."
    },
    {
     "kod": "varlik_aciklamasi",
     "sutun": "E",
     "baslik": "Varlık Açıklaması / Detayı",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Raporlayan işletmenin varlığa ilişkin açıklaması/detayıdır. Kiralamaya konu varlığın kullanım amacı, adresi, plakası vb. olabilir."
    },
    {
     "kod": "sozlesme_pb",
     "sutun": "F",
     "baslik": "Sözleşme Para Birimi",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Para_Birimleri",
     "kontroller": [
      57
     ],
     "aciklama": "Sözleşmenin para birimidir. Bu sözleşmeye ait tüm tutarlar (bu sayfada ve Ödemeler sayfasında) bu para biriminde girilir."
    },
    {
     "kod": "sozlesme_ref",
     "sutun": "G",
     "baslik": "İmzalı Sözleşme PDF Referansı",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Sözleşmenin imzalı kopyalarının PDF referansıdır. Denetim ve takip amacıyla kullanılır."
    },
    {
     "kod": "dusukdeger_kapsaminda",
     "sutun": "H",
     "baslik": "Düşük Değer Muafiyeti Kapsamında mı?",
     "tur": "liste",
     "zorunluluk": "sartli",
     "min": null,
     "max": null,
     "sart": "muafiyet_dusukdeger = Evet ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "muafiyet_dusukdeger",
        "op": "=",
        "deger": "Evet"
       }
      ]
     },
     "liste": "Evet_Hayır",
     "kontroller": [
      8
     ],
     "aciklama": "Dayanak varlığın YENİ hâldeki değeri Başlarken'deki eşiğin altındaysa Evet seçilir. Evet ise sözleşme bilançoya alınmaz, kira gideri doğrusal yazılır. Başlarken'de muafiyet Hayır ise Evet seçilemez."
    },
    {
     "kod": "kiralama_baslangici",
     "sutun": "I",
     "baslik": "Kiralamanın Fiilen Başladığı Tarih",
     "tur": "tarih",
     "zorunluluk": "zorunlu",
     "min": {
      "deger": "2019-01-01",
      "haric": false
     },
     "max": {
      "deger": "2099-12-31",
      "haric": false
     },
     "kontroller": [
      9
     ],
     "aciklama": "Kiraya verenin varlığı kiracının kullanımına hazır hale getirdiği tarihtir (imza tarihi değildir). TFRS16'ya geçişten önce başlamış sözleşmelerde geçiş tarihini girin; ödemeler olarak kalan ödemeleri, oran olarak geçişteki oranı kullanın."
    },
    {
     "kod": "kiralama_sure_tipi",
     "sutun": "J",
     "baslik": "Sözleşme Süre Tipi",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Sözleşme_Süre_Tipi",
     "aciklama": "Süreli: Sözleşmenin belirli bir süresi veya bitiş tarihi var.\nSüresiz: Belirli süre veya bitiş tarihi yok ya da her iki taraf da istediği zaman önemli bir ceza ödemeden feshedebiliyor."
    },
    {
     "kod": "sozlesme_suresi",
     "sutun": "K",
     "baslik": "Sözleşme Süresi (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": {
      "deger": 1200,
      "haric": false
     },
     "sart": "kiralama_sure_tipi = Süreli ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "kiralama_sure_tipi",
        "op": "=",
        "deger": "Süreli"
       }
      ]
     },
     "kontroller": [
      10
     ],
     "aciklama": "Başlangıçtan itibaren sözleşmedeki esas süredir. Uzatma opsiyonları dahil edilmez. Süresiz sözleşmelerde bu alan boş bırakılır."
    },
    {
     "kod": "sozlesme_erkenfesih",
     "sutun": "L",
     "baslik": "Kiracının Erken Fesih Hakkı Var Mı?",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Evet_Hayır",
     "aciklama": "Kiracının tek taraflı fesih hakkı. Kiraya verenin tek taraflı fesih hakkı kiralama süresini etkilemez, bu alana girilmez."
    },
    {
     "kod": "sozlesme_feshedilebiliray",
     "sutun": "M",
     "baslik": "En Erken Fesih Yapılabilecek Ay (İhbar Süresi Dahil)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": {
      "deger": 1200,
      "haric": false
     },
     "sart": "sozlesme_erkenfesih = Evet veya kiralama_sure_tipi = Süresiz ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "sozlesme_erkenfesih",
        "op": "=",
        "deger": "Evet"
       },
       {
        "alan": "kiralama_sure_tipi",
        "op": "=",
        "deger": "Süresiz"
       }
      ]
     },
     "kontroller": [
      11,
      12
     ],
     "aciklama": "Başlangıçtan itibaren, ihbar süresi dahil, en erken sözleşmenin feshedilebileceği ay. Süreli sözleşmelerde, sözleşme süresinden kısa olmalıdır."
    },
    {
     "kod": "sozlesme_kullanim_karari",
     "sutun": "N",
     "baslik": "Uzatma Hariç Makul Ölçüde Kesin Kullanım Süresi (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": null,
     "max": null,
     "sart": "sozlesme_erkenfesih = Evet veya kiralama_sure_tipi = Süresiz ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "sozlesme_erkenfesih",
        "op": "=",
        "deger": "Evet"
       },
       {
        "alan": "kiralama_sure_tipi",
        "op": "=",
        "deger": "Süresiz"
       }
      ]
     },
     "kontroller": [
      12,
      13
     ],
     "aciklama": "Fesih opsiyonu dikkate alınarak varlığın makul ölçüde kesin olarak kullanılacağı süredir (uzatmalar hariç). Ekonomik teşvikler (tadilat yatırımı, taşınma maliyeti, ceza) değerlendirilir. Süresiz sözleşmede tadilat, faaliyet planı vb. ile belirlenir."
    },
    {
     "kod": "sozlesme_uzatma_opsiyonu",
     "sutun": "O",
     "baslik": "Sözleşmede Uzatma Opsiyonu (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": {
      "deger": 1200,
      "haric": false
     },
     "kontroller": [
      14
     ],
     "aciklama": "Sözleşmede kiracıya tanınan toplam uzatma süresidir. Süresiz sözleşmelerde girilmez."
    },
    {
     "kod": "sozlesme_uzatma_karari",
     "sutun": "P",
     "baslik": "Makul Ölçüde Kesin Kullanılacak Uzatma Opsiyonu (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "sart": "sozlesme_uzatma_opsiyonu > 0 ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "sozlesme_uzatma_opsiyonu",
        "op": ">",
        "deger": 0.0
       }
      ]
     },
     "kontroller": [
      15,
      16
     ],
     "aciklama": "Uzatma opsiyonunun makul ölçüde kesin kullanılacak kısmıdır. Makul ölçüde kesin kullanım süresine eklenerek TFRS-16'ya göre kiralama süresi bulunur."
    },
    {
     "kod": "kiralama_suresi",
     "sutun": "Q",
     "baslik": "Kiralama Süresi (Ay) (Otomatik)",
     "tur": "formul",
     "zorunluluk": "formul",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": null,
     "kontroller": [
      17
     ],
     "aciklama": "Otomatik: fesih hakkı varsa makul ölçüde kesin kullanım süresi, yoksa sözleşme süresi + makul ölçüde kesin uzatma. Kontrol amaçlıdır; motor kendisi yeniden hesaplar."
    },
    {
     "kod": "sure_ref",
     "sutun": "R",
     "baslik": "Süre Değerlendirmesine Esas Yargı/Karar Referansı",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Değerlendirilerek sonuca ulaşılan süreye ilişkin kararlara esas hesaplama, toplantı notu, değerlendirme raporu gibi belgelerin referansıdır. Denetim ve takip amacıyla kullanılır."
    },
    {
     "kod": "baslangic_dogrudan",
     "sutun": "S",
     "baslik": "Başlangıç Doğrudan Maliyetleri",
     "tur": "ondalik",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "aciklama": "Kiralama elde edilmeseydi katlanılmayacak ek maliyetlerdir (ör. emlakçı komisyonu). Sözleşme para birimine çevrilerek girilir. KHV'ye eklenir."
    },
    {
     "kod": "baslangic_nakit",
     "sutun": "T",
     "baslik": "Başlangıçtan Önce Ödenmiş Kira (Ödemeler sayfasına ayrıca girilmez)",
     "tur": "ondalik",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "kontroller": [
      55
     ],
     "aciklama": "Kiralama başlangıcından ÖNCE ödenmiş kira (ör. imzada ödenen ilk ay kirası). Ödemeler sayfasına ayrıca girilmez; plan bir sonraki dönemden başlar. Depozito girilmez. KHV'ye eklenir."
    },
    {
     "kod": "baslangic_tesvik",
     "sutun": "U",
     "baslik": "Başlangıçta Alınmış Teşvikler",
     "tur": "ondalik",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "aciklama": "Başlangıçta ya da öncesinde kiraya verenden alınmış teşviklerdir; KHV'den düşülür. İleride alınacak teşvik buraya girilmez; ilgili ödemeden düşülerek Ödemeler sayfasına net tutarla girilir."
    },
    {
     "kod": "baslangic_restorasyon_degeri",
     "sutun": "V",
     "baslik": "Restorasyon ve Söküm Maliyetlerinin Nominal Değeri",
     "tur": "ondalik",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "aciklama": "Sözleşme sonunda varlığı eski haline getirme/söküm maliyetinin, gerçekleşeceği tarihteki tahmini nominal tutarıdır."
    },
    {
     "kod": "baslangic_restorasyon_tarihi",
     "sutun": "W",
     "baslik": "Restorasyon ve Söküm Tarihi",
     "tur": "tarih",
     "zorunluluk": "sartli",
     "min": null,
     "max": {
      "deger": "2099-12-31",
      "haric": false
     },
     "sart": "baslangic_restorasyon_degeri > 0 ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "baslangic_restorasyon_degeri",
        "op": ">",
        "deger": 0.0
       }
      ]
     },
     "kontroller": [
      22,
      23
     ],
     "aciklama": "Sözleşme sonunda varlığı eski haline getirme/söküm maliyetinin, gerçekleşeceği tahmini tarihtir."
    },
    {
     "kod": "baslangic_restorasyon_iskonto",
     "sutun": "X",
     "baslik": "Restorasyon ve Söküm Yıllık İskonto Oranı",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": {
      "deger": 1,
      "haric": false
     },
     "sart": "baslangic_restorasyon_degeri > 0 ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "baslangic_restorasyon_degeri",
        "op": ">",
        "deger": 0.0
       }
      ]
     },
     "aciklama": "TMS 37 karşılık iskonto oranı (vergi öncesi, riskleri yansıtan). Yüzde olarak girin (ör. %8 için 8 yazın)."
    },
    {
     "kod": "sozlesme_iskonto_tipi",
     "sutun": "Y",
     "baslik": "İskonto Oranı",
     "tur": "liste",
     "zorunluluk": "sartli",
     "min": null,
     "max": null,
     "sart": "Sözleşme muaf değilse (düşük değerli veya kısa vadeli değilse)",
     "liste": "İskonto_Türü",
     "aciklama": "Zımni faiz oranı kolayca belirlenebiliyorsa zımni faiz oranı, belirlenemiyorsa alternatif borçlanma faiz oranı kullanılır. Muaf sözleşmelerde boş bırakılabilir."
    },
    {
     "kod": "sozlesme_iskonto_orani",
     "sutun": "Z",
     "baslik": "Yıllık İskonto Oranı (%)",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": {
      "deger": 1,
      "haric": false
     },
     "sart": "Sözleşme muaf değilse",
     "kontroller": [
      19
     ],
     "aciklama": "Yıllık efektif oran; sözleşme para birimi ve süresiyle uyumlu olmalıdır. Yüzde olarak girin (ör. %10 için 10 yazın). Muaf sözleşmelerde boş bırakılabilir."
    },
    {
     "kod": "iskonto_ref",
     "sutun": "AA",
     "baslik": "İskonto Oranı Değerlendirmesine Esas Yargı/Karar Referansı",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Yıllık iskonto oranının belirlenmesine ilişkin çalışmanın veya kararın referansıdır. Denetim ve takip amacıyla kullanılır."
    },
    {
     "kod": "satinalma_opsiyonu_var",
     "sutun": "AB",
     "baslik": "Satınalma Opsiyonu Var mı?",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Evet_Hayır",
     "aciklama": "Sözleşmede kiracıya varlığı satın alma hakkı veren bir opsiyon varsa, kullanılması kesin olmasa da Evet seçilir. Opsiyon varsa sözleşme kısa vadeli muafiyetten yararlanamaz (TFRS 16 Ek A). Bedel, yalnızca kullanılması kesinse sağdaki sütuna girilir."
    },
    {
     "kod": "satinalma_bedeli",
     "sutun": "AC",
     "baslik": "Kullanılacak Satınalma Opsiyonu Bedeli",
     "tur": "ondalik",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "kontroller": [
      25
     ],
     "aciklama": "Yalnızca kullanılması makul ölçüde kesin olan satın alma opsiyonunun bedeli girilir; kira yükümlülüğüne dahil edilir (TFRS 16.27(d)). Opsiyon var ama kullanılması kesin değilse boş bırakılır. Girilirse soldaki sütun Evet olmalıdır."
    },
    {
     "kod": "satinalma_tarihi",
     "sutun": "AD",
     "baslik": "Satınalma Opsiyonunun Kullanılacağı Tarih",
     "tur": "tarih",
     "zorunluluk": "sartli",
     "min": null,
     "max": null,
     "sart": "satinalma_bedeli > 0 ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "satinalma_bedeli",
        "op": ">",
        "deger": 0.0
       }
      ]
     },
     "kontroller": [
      24
     ],
     "aciklama": "Kullanılması makul ölçüde kesin olan satın alma opsiyonunun kullanılacağı tarihtir. Kiralama süresi içinde olmalıdır."
    },
    {
     "kod": "kalintideger_odenecek",
     "sutun": "AE",
     "baslik": "Kalıntı Değer Garantisi Kapsamında Ödenmesi Beklenen Tutar",
     "tur": "ondalik",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "kontroller": [
      26
     ],
     "aciklama": "Garantinin tamamı değil, garanti kapsamında ödenmesi BEKLENEN tutardır. (Garanti tutarı − Beklenen kalıntı değer)."
    },
    {
     "kod": "fesihceza_odenecek",
     "sutun": "AF",
     "baslik": "Erken Fesih Sebebiyle Ödenecek Ceza",
     "tur": "ondalik",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "kontroller": [
      27
     ],
     "aciklama": "Kiralama süresi erken feshi yansıtıyorsa (Erken fesih yapılacaksa) ödenecek cezanın sözleşme para birimindeki tutarıdır."
    },
    {
     "kod": "suresonu_mulkiyet_devri",
     "sutun": "AG",
     "baslik": "Süre Sonunda Mülkiyet Devri",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Evet_Hayır",
     "aciklama": "Kiralama süresi sonunda dayanak varlığın mülkiyeti kiracıya geçiyorsa Evet seçilir. Evet ise amortisman faydalı ömür üzerinden yapılır."
    },
    {
     "kod": "varlik_faydaliomur",
     "sutun": "AH",
     "baslik": "Varlığın Faydalı Ömrü (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": {
      "deger": 2400,
      "haric": false
     },
     "sart": "(suresonu_mulkiyet_devri = Evet veya satinalma_bedeli > 0) ve varlik_sinifi ≠ Arsa ve Araziler ise",
     "kontroller": [
      28
     ],
     "aciklama": "Mülkiyet devri varsa veya satın alma opsiyonunun kullanılması makul ölçüde kesinse zorunludur (Arsa ve Araziler hariç; arsada amortisman ayrılmaz). Aksi halde opsiyoneldir; girilirse kiralama süresi ile faydalı ömürden kısa olanı esas alınır."
    },
    {
     "kod": "kiralamalar_not1",
     "sutun": "AI",
     "baslik": "İlave Notlar / Referanslar",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Serbest notlar. Hesaplamada kullanılmaz."
    }
   ]
  },
  {
   "harf": "C",
   "ad": "C. DEĞİŞİKLİKLER",
   "anahtar": "degisiklikler",
   "bicim": "liste",
   "yapisalKodSatiri": 5,
   "veriBaslangic": 6,
   "alanlar": [
    {
     "kod": "degisiklik_sozlesme_no",
     "sutun": "A",
     "baslik": "Değişen Sözleşme No.",
     "tur": "kimlik",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "kontroller": [
      29,
      30
     ],
     "aciklama": "Değişikliğe konu sözleşmenin numarasıdır; Kiralamalar sayfasında bulunmalıdır. Kısa vadeli veya düşük değerli (muaf) sözleşmeye değişiklik girilmez."
    },
    {
     "kod": "degisiklik_sozlesme_adi",
     "sutun": "B",
     "baslik": "Değişen Sözleşme Adı",
     "tur": "formul",
     "zorunluluk": "formul",
     "min": null,
     "max": null,
     "aciklama": "Sözleşme No.'nun Kiralamalar'daki adı otomatik olarak gelir. Bilgilendirme ve kontrol amaçlıdır."
    },
    {
     "kod": "degisiklik_turu",
     "sutun": "C",
     "baslik": "Değişiklik Türü",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Sözleşme_Değişiklik_Türü",
     "aciklama": "Sözleşme Değişikliği: taraflar kapsam, süre veya bedelde yeni bir şart üzerinde anlaştı. Yeniden Ölçüm: şartlar aynı; bir olay, mevcut opsiyonun kullanımı veya endeks değişimi ölçümü değiştiriyor."
    },
    {
     "kod": "degisiklik_detayi",
     "sutun": "D",
     "baslik": "Değişiklik Detayı",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "bagimliListe": {
      "sutun": "C",
      "eslesme": {
       "Sözleşme Değişikliği": "Sözleşme_Değişikliği_SD"
      },
      "diger": "Sözleşme_Değişikliği_YÖ"
     },
     "kontroller": [
      31,
      34
     ],
     "aciklama": "Seçilen türe göre listelenir. Doldurulacak alanlar detaya göre değişir: zorunlu alan boşsa veya girilmemesi gereken alan doluysa hücre kırmızı yanar."
    },
    {
     "kod": "degisiklik_ref",
     "sutun": "E",
     "baslik": "Değişiklik Türüne İlişkin Yargı/Karar Referansı",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Değişikliğe ilişkin ek protokol, değerlendirme veya karar belgesinin referansıdır. Denetim ve takip amacıyla kullanılır."
    },
    {
     "kod": "olcum_tarihi",
     "sutun": "F",
     "baslik": "Ölçüm Tarihi",
     "tur": "tarih",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": {
      "deger": "2099-12-31",
      "haric": false
     },
     "kontroller": [
      32,
      33,
      42
     ],
     "aciklama": "Sözleşme değişikliğinde tarafların anlaştığı tarih; yeniden ölçümde tetikleyen olayın tarihi; tamamen fesihte varlığın iade edildiği tarih."
    },
    {
     "kod": "odeme_versiyonu",
     "sutun": "G",
     "baslik": "Değişiklik Sırası (Ödeme Planı Versiyonu)",
     "tur": "formul",
     "zorunluluk": "formul",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": null,
     "aciklama": "Otomatik: sözleşmenin değişiklikleri ölçüm tarihine göre sıralanır. Ödemeler sayfasında bu değişiklikten sonraki ödemeler bu versiyon numarasıyla girilir."
    },
    {
     "kod": "yeni_iskonto_orani",
     "sutun": "H",
     "baslik": "Revize Yıllık İskonto Oranı",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": {
      "deger": 1,
      "haric": false
     },
     "sart": "Değişiklik detayına göre (matris)",
     "kontroller": [
      34
     ],
     "aciklama": "Ölçüm tarihindeki alternatif borçlanma (veya zımni) faiz oranıdır. Endeks güncellemesi, KDG değişimi ve tamamen fesihte girilmez; bu durumlarda mevcut oran kullanılır. Yüzde olarak girin (ör. %10 için 10 yazın)."
    },
    {
     "kod": "yeni_sozlesme_suresi",
     "sutun": "I",
     "baslik": "Yeni Sözleşme Süresi (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": {
      "deger": 1200,
      "haric": false
     },
     "sart": "Süre Uzatma, Süre Kısaltma",
     "kontroller": [
      40,
      41
     ],
     "aciklama": "Değişiklik sonrası sözleşme süresi; kiralamanın İLK başlangıç tarihinden itibaren TOPLAM ay. Boşsa önceki değer geçerlidir. Süreyi kısaltan değişiklik yalnızca Süre Kısaltma detayıyla girilir; başka değişiklikle birlikte kısalma bu sürümde desteklenmez."
    },
    {
     "kod": "yeni_erkenfesih",
     "sutun": "J",
     "baslik": "Yeni: Kiracının Erken Fesih Hakkı Var Mı?",
     "tur": "liste",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "liste": "Evet_Hayır",
     "aciklama": "Değişiklik sonrası kiracının erken fesih hakkı. Yalnızca değiştiyse doldurulur; boşsa önceki değer geçerlidir."
    },
    {
     "kod": "yeni_feshedilebiliray",
     "sutun": "K",
     "baslik": "Yeni: En Erken Fesih Yapılabilecek Ay",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": {
      "deger": 1200,
      "haric": false
     },
     "sart": "Erken fesih hakkı varsa (süre ve kapsam türlerinde)",
     "kontroller": [
      37
     ],
     "aciklama": "Değişiklik sonrası en erken fesih ayı; ilk başlangıçtan itibaren toplam ay (ihbar süresi dahil). Erken fesih hakkı varsa zorunludur."
    },
    {
     "kod": "yeni_kullanim_karari",
     "sutun": "L",
     "baslik": "Yeni: Uzatma Hariç Makul Ölçüde Kesin Kullanım Süresi (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": null,
     "max": null,
     "sart": "Erken fesih hakkı varsa; Süre Yeniden Değerlendirmede L veya N",
     "kontroller": [
      37,
      36
     ],
     "aciklama": "Değişiklik sonrası uzatma hariç makul ölçüde kesin kullanım süresi; ilk başlangıçtan itibaren toplam ay. Erken fesih hakkı varsa zorunludur. Yeni sözleşme süresinden uzun olamaz."
    },
    {
     "kod": "yeni_uzatma_opsiyonu",
     "sutun": "M",
     "baslik": "Yeni: Sözleşmede Uzatma Opsiyonu (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": {
      "deger": 1200,
      "haric": false
     },
     "aciklama": "Değişiklik sonrası sözleşmedeki toplam uzatma opsiyonu (ay). Yalnızca değiştiyse doldurulur; boşsa önceki değer geçerlidir."
    },
    {
     "kod": "yeni_uzatma_karari",
     "sutun": "N",
     "baslik": "Yeni: Makul Ölçüde Kesin Kullanılacak Uzatma (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "sart": "Uzatma opsiyonu varsa (süre ve kapsam türlerinde); Süre Yeniden Değerlendirmede L veya N",
     "kontroller": [
      38
     ],
     "aciklama": "Değişiklik sonrası makul ölçüde kesin kullanılacak uzatma (ay). Uzatma opsiyonu varsa zorunludur, opsiyondan büyük olamaz. Erken fesih makul ölçüde kesinse 0 olmalıdır."
    },
    {
     "kod": "kapsam_azalis_orani",
     "sutun": "O",
     "baslik": "Azalan Kapsam Oranı",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": {
      "deger": 1,
      "haric": true
     },
     "sart": "Kapsam Azalışı ise",
     "aciklama": "Vazgeçilen kapsamın oranıdır (0 ile 1 arası). Örn. 1.000 m²'nin 400 m²'si iade edildiyse %40. KHV ve yükümlülük bu oranda azaltılır. Süre kısaltmada girilmez; motor kalan süreye göre hesaplar."
    },
    {
     "kod": "kapsam_dayanagi",
     "sutun": "P",
     "baslik": "Kapsam Oranının Dayanağı",
     "tur": "metin",
     "zorunluluk": "sartli",
     "min": null,
     "max": null,
     "sart": "Kapsam Azalışı ise",
     "aciklama": "Kapsam oranının nasıl belirlendiği. Örn. '400 m² / 1.000 m²'."
    },
    {
     "kod": "fesih_bedeli",
     "sutun": "Q",
     "baslik": "Fesih Bedeli / Cezası",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "sart": "Tamamen Fesih ise (yoksa 0)",
     "kontroller": [
      34
     ],
     "aciklama": "Tamamen fesihte ödenen fesih bedeli veya cezası (sözleşme para biriminde; yoksa 0). Süre yeniden değerlendirmesinde, fesih opsiyonu artık kullanılacaksa ödenecek ceza."
    },
    {
     "kod": "ilave_dogrudan_maliyet",
     "sutun": "R",
     "baslik": "İlave Başlangıç Doğrudan Maliyetleri",
     "tur": "ondalik",
     "zorunluluk": "opsiyonel",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "aciklama": "Değişiklik için katlanılan ek doğrudan maliyetler (ör. komisyon), sözleşme para biriminde. KHV'ye eklenir."
    },
    {
     "kod": "satinalma_kullanilacak",
     "sutun": "S",
     "baslik": "Satın Alma Opsiyonu Kullanılacak Mı?",
     "tur": "liste",
     "zorunluluk": "sartli",
     "min": null,
     "max": null,
     "sart": "Satın Alma Opsiyonunun Yeniden Değerlendirilmesi ise",
     "liste": "Evet_Hayır",
     "aciklama": "Satın alma opsiyonunun kullanılması artık makul ölçüde kesin mi? Evet ise bedel ve tarih zorunludur; Hayır ise daha önce dahil edilen opsiyon ölçümden çıkarılır."
    },
    {
     "kod": "yeni_satinalma_bedeli",
     "sutun": "T",
     "baslik": "Satın Alma Opsiyonu Bedeli",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "sart": "satinalma_kullanilacak = Evet ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "satinalma_kullanilacak",
        "op": "=",
        "deger": "Evet"
       }
      ]
     },
     "kontroller": [
      39
     ],
     "aciklama": "Kullanılacak satın alma opsiyonunun bedeli (sözleşme para biriminde)."
    },
    {
     "kod": "yeni_satinalma_tarihi",
     "sutun": "U",
     "baslik": "Satın Alma Opsiyonu Kullanım Tarihi",
     "tur": "tarih",
     "zorunluluk": "sartli",
     "min": null,
     "max": {
      "deger": "2099-12-31",
      "haric": false
     },
     "sart": "satinalma_kullanilacak = Evet ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "satinalma_kullanilacak",
        "op": "=",
        "deger": "Evet"
       }
      ]
     },
     "kontroller": [
      39
     ],
     "aciklama": "Satın alma opsiyonunun kullanılacağı tarih. Ölçüm tarihinden sonra olmalıdır."
    },
    {
     "kod": "yeni_faydali_omur",
     "sutun": "V",
     "baslik": "Yeni Faydalı Ömür (Ay)",
     "tur": "tamsayi",
     "zorunluluk": "sartli",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": {
      "deger": 2400,
      "haric": false
     },
     "sart": "satinalma_kullanilacak = Evet ise",
     "sartKosulu": {
      "veya": [
       {
        "alan": "satinalma_kullanilacak",
        "op": "=",
        "deger": "Evet"
       }
      ]
     },
     "aciklama": "Değişiklik sonrası faydalı ömür; ilk başlangıçtan itibaren toplam ay. Satın alma opsiyonu kullanılacaksa zorunludur."
    },
    {
     "kod": "yeni_kdg_tutari",
     "sutun": "W",
     "baslik": "Yeni KDG Kapsamında Ödenmesi Beklenen Tutar",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "sart": "KDG Tutar Değişimi ise",
     "aciklama": "Kalıntı değer garantisi kapsamında ödenmesi BEKLENEN yeni tutar (garanti tutarı − beklenen kalıntı değer). İskonto oranı değişmez."
    },
    {
     "kod": "degisiklik_not1",
     "sutun": "X",
     "baslik": "İlave Notlar / Referanslar",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Serbest notlar. Hesaplamada kullanılmaz."
    }
   ]
  },
  {
   "harf": "D",
   "ad": "D. ÖDEMELER",
   "anahtar": "odemeler",
   "bicim": "liste",
   "yapisalKodSatiri": 5,
   "veriBaslangic": 6,
   "alanlar": [
    {
     "kod": "odeme_sozlesme_no",
     "sutun": "A",
     "baslik": "Sözleşme No.",
     "tur": "kimlik",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "kontroller": [
      44
     ],
     "aciklama": "Kiralamalar sayfasındaki Sözleşme No. ile aynı olmalıdır. Bir sözleşmenin farklı tutarlı dönemleri ayrı satırlara, alt alta girilir."
    },
    {
     "kod": "odeme_sozlesme_adi",
     "sutun": "B",
     "baslik": "Sözleşme Adı",
     "tur": "formul",
     "zorunluluk": "formul",
     "min": null,
     "max": null,
     "aciklama": "Kiralamalar sayfasından otomatik gelir. Bilgi ve kontrol amaçlıdır."
    },
    {
     "kod": "odeme_versiyon",
     "sutun": "C",
     "baslik": "Ödeme Planı Versiyonu",
     "tur": "tamsayi",
     "zorunluluk": "zorunlu",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "kontroller": [
      45,
      49
     ],
     "aciklama": "0 = ilk plan. n = Değişiklikler sayfasındaki n. değişiklikten sonra geçerli plan; yalnızca ölçüm tarihinden sonraki ödemeleri içerir. Ödemeyi değiştirmeyen değişiklik için yeni versiyon girilmez."
    },
    {
     "kod": "ilk_odeme_tarihi",
     "sutun": "D",
     "baslik": "İlk Ödeme Tarihi",
     "tur": "tarih",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": {
      "deger": "2099-12-31",
      "haric": false
     },
     "kontroller": [
      47,
      49,
      53
     ],
     "aciklama": "Bu satırdaki ilk ödemenin sözleşmedeki vade tarihi. Kiralama başlangıcından önce olamaz (önceden ödenmiş kira Kiralamalar sayfasına girilir). İlk tarih ay sonuysa sonraki ödemeler de ay sonudur."
    },
    {
     "kod": "odeme_adedi",
     "sutun": "E",
     "baslik": "Ödeme Adedi",
     "tur": "tamsayi",
     "zorunluluk": "zorunlu",
     "min": {
      "deger": 1,
      "haric": false
     },
     "max": {
      "deger": 1200,
      "haric": false
     },
     "kontroller": [
      48
     ],
     "aciklama": "Bu satırda aynı tutarla yapılacak ödeme sayısı (1–1200). Tek Seferlik için 1."
    },
    {
     "kod": "odeme_sikligi",
     "sutun": "F",
     "baslik": "Ödeme Sıklığı",
     "tur": "liste",
     "zorunluluk": "zorunlu",
     "min": null,
     "max": null,
     "liste": "Ödeme_Sıklığı",
     "aciklama": "Ödemelerin sıklığı. Sonraki ödeme tarihleri ilk ödeme tarihinden itibaren hesaplanır."
    },
    {
     "kod": "odeme_tutari",
     "sutun": "G",
     "baslik": "Ödeme Tutarı (Sözleşme Para Birimi, KDV Hariç)",
     "tur": "ondalik",
     "zorunluluk": "zorunlu",
     "min": {
      "deger": 0,
      "haric": false
     },
     "max": null,
     "kontroller": [
      54
     ],
     "aciklama": "Ödeme başına tutar; sözleşme para biriminde, stopaj dahil brüt kira, KDV hariç. Kiraya verenden ileride alınacak teşvik ilgili ödemeden düşülerek net girilir; tutar negatif olamaz. Kirasız dönem boş bırakılmaz, 0 girilir."
    },
    {
     "kod": "son_odeme_tarihi",
     "sutun": "H",
     "baslik": "Son Ödeme Tarihi",
     "tur": "formul",
     "zorunluluk": "formul",
     "min": null,
     "max": null,
     "aciklama": "Otomatik: bu satırdaki son ödemenin tarihi. Kontrol amaçlıdır."
    },
    {
     "kod": "satir_toplami",
     "sutun": "I",
     "baslik": "Satır Toplamı",
     "tur": "formul",
     "zorunluluk": "formul",
     "min": null,
     "max": null,
     "aciklama": "Otomatik: ödeme adedi × ödeme tutarı. Kontrol amaçlıdır."
    },
    {
     "kod": "odemeler_not1",
     "sutun": "J",
     "baslik": "İlave Notlar / Referanslar",
     "tur": "metin",
     "zorunluluk": "opsiyonel",
     "min": null,
     "max": null,
     "aciklama": "Serbest notlar. Hesaplamada kullanılmaz."
    }
   ]
  },
  {
   "harf": "E",
   "ad": "E. DÖVİZ KURLARI",
   "anahtar": "kurlar",
   "bicim": "liste",
   "yapisalKodSatiri": 5,
   "veriBaslangic": 6,
   "alanlar": [
    {
     "kod": "kur_tarihi",
     "sutun": "A",
     "baslik": "Tarih ve Kurlar",
     "tur": "tarih",
     "zorunluluk": "zorunlu",
     "min": {
      "deger": "2018-12-31",
      "haric": false
     },
     "max": {
      "deger": "2099-12-31",
      "haric": false
     },
     "kontroller": [
      56
     ],
     "aciklama": "Kur tarihi. Tüm takvim günleri hazır gelir; kur girilmeyen günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_USD",
     "sutun": "B",
     "baslik": "USD",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_EUR",
     "sutun": "C",
     "baslik": "EUR",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_GBP",
     "sutun": "D",
     "baslik": "GBP",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_CHF",
     "sutun": "E",
     "baslik": "CHF",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_JPY",
     "sutun": "F",
     "baslik": "JPY",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_CAD",
     "sutun": "G",
     "baslik": "CAD",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_AUD",
     "sutun": "H",
     "baslik": "AUD",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_SEK",
     "sutun": "I",
     "baslik": "SEK",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_NOK",
     "sutun": "J",
     "baslik": "NOK",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_DKK",
     "sutun": "K",
     "baslik": "DKK",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_CNY",
     "sutun": "L",
     "baslik": "CNY",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_RUB",
     "sutun": "M",
     "baslik": "RUB",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_SAR",
     "sutun": "N",
     "baslik": "SAR",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_AED",
     "sutun": "O",
     "baslik": "AED",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_QAR",
     "sutun": "P",
     "baslik": "QAR",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_KWD",
     "sutun": "Q",
     "baslik": "KWD",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_PKR",
     "sutun": "R",
     "baslik": "PKR",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_BGN",
     "sutun": "S",
     "baslik": "BGN",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_IRR",
     "sutun": "T",
     "baslik": "IRR",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_RON",
     "sutun": "U",
     "baslik": "RON",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_AZN",
     "sutun": "V",
     "baslik": "AZN",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_KRW",
     "sutun": "W",
     "baslik": "KRW",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_KZT",
     "sutun": "X",
     "baslik": "KZT",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_XDR",
     "sutun": "Y",
     "baslik": "XDR",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_ECU",
     "sutun": "Z",
     "baslik": "ECU",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    },
    {
     "kod": "kur_DEM",
     "sutun": "AA",
     "baslik": "DEM",
     "tur": "ondalik",
     "zorunluluk": "sartli",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "sart": "Fonksiyonel para birimi veya bir sözleşmenin para birimi ise (TRY hariç)",
     "aciklama": "TCMB döviz alış kuru (TL), TCMB'nin yayımladığı birimle girilir: JPY ve IRR 100 birim, diğerleri 1 birim için. Araç JPY ve IRR kurunu 100'e bölerek kullanır. Kur boş günlerde önceki günün kuru kullanılır."
    }
   ]
  },
  {
   "harf": "F",
   "ad": "F. TÜFE (ENDEKS) - TMS29",
   "anahtar": "tufe",
   "bicim": "liste",
   "yapisalKodSatiri": 5,
   "veriBaslangic": 6,
   "alanlar": [
    {
     "kod": "endeks_yili",
     "sutun": "A",
     "baslik": "Yıl ve Aylara Göre Endeks (2025=100)",
     "tur": "tamsayi",
     "zorunluluk": "sonraki_surum",
     "min": null,
     "max": null,
     "aciklama": "TMS 29 için TÜFE endeksi (2025=100). Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_01",
     "sutun": "B",
     "baslik": "Ocak",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_02",
     "sutun": "C",
     "baslik": "Şubat",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_03",
     "sutun": "D",
     "baslik": "Mart",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_04",
     "sutun": "E",
     "baslik": "Nisan",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_05",
     "sutun": "F",
     "baslik": "Mayıs",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_06",
     "sutun": "G",
     "baslik": "Haziran",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_07",
     "sutun": "H",
     "baslik": "Temmuz",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_08",
     "sutun": "I",
     "baslik": "Ağustos",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_09",
     "sutun": "J",
     "baslik": "Eylül",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_10",
     "sutun": "K",
     "baslik": "Ekim",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_11",
     "sutun": "L",
     "baslik": "Kasım",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    },
    {
     "kod": "endeks_ayi_12",
     "sutun": "M",
     "baslik": "Aralık",
     "tur": "ondalik",
     "zorunluluk": "sonraki_surum",
     "min": {
      "deger": 0,
      "haric": true
     },
     "max": null,
     "aciklama": "TMS 29 için aylık TÜFE endeksi. Bu sürümde hesaplamada kullanılmaz."
    }
   ]
  }
 ]
};
})(typeof window !== "undefined" ? window : globalThis);
