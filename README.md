<div align="center">

# Raporla.org

### Finansal raporlamayı kolaylaştıran araçlar.

Karmaşık hesaplamalar ve tekrar eden işler için<br>erişilebilir, şeffaf ve denetlenebilir çözümler.

[![Site](https://img.shields.io/badge/site-raporla.org-1f3a5f)](https://raporla.org)
[![Lisans](https://img.shields.io/badge/lisans-Apache%202.0-blue)](LICENSE)
[![Ücretsiz](https://img.shields.io/badge/kullan%C4%B1m-%C3%BCcretsiz-brightgreen)](https://raporla.org)
[![Sunucu yok](https://img.shields.io/badge/dosyalar-sunucuya%20y%C3%BCklenmez-brightgreen)](#nasıl-çalışır)


</div>

---

| 🔒 Dosyalarınız sizde kalır | 📖 Açık kaynaklıdır | 🆓 Kullanım ücretsizdir | 🛠️ Sahada gelişir |
|---|---|---|---|
| Araçlar tarayıcıda çalışır. Dosyalar bilgisayardan çıkmaz, sunucuya yüklenmez. | Kodun tamamı burada. Varsayımlar ve standart referansları araç sayfalarında. | Ödeme, deneme süresi, kısıtlama yok. Hesap açmak gerekmez. | Sahadaki gerçek ihtiyaçlardan doğar, geri bildirimlerle şekillenir. |

**Hedef:** Herkesin kontrol edip kullanabileceği ortak bir raporlama zemini. Aynı iş için herkesin ayrı şablon ve araç kurması yerine, sonuçları kontrol edilebilen ve geliştiricilere başlangıç noktası olan tek bir zemin.

## Araçlar

| Araç | Ne yapar? |
|---|---|
| [TFRS 16 Hesaplama Aracı](https://raporla.org/araclar/tfrs-16/) | Kira yükümlülüğü ve kullanım hakkı varlığını hesaplar; ödeme ve amortisman tablolarını, muhasebe kayıtlarını hazırlar. |

Her aracın yöntemi, kapsamı ve sınırları kendi sayfasında anlatılır.

> **Garanti verilmez.** Araçlar olduğu gibi sunulur. Çıktılar, finansal tablolara alınmadan önce konusunda yetkin bir kişi tarafından gözden geçirilmelidir. Ayrıntı: [Kullanım Şartları ve Yasal Uyarı](https://raporla.org/yasal/)

## Nasıl çalışır?

Excel şablonu doldurulur ve sayfaya yüklenir; gerisi tarayıcıda olur.

```
Excel şablonu → Okuyucu → Kontrolcü → Hesaplayıcı → Yazıcı → Excel çıktısı
```

Kontrolcü hatalı girdide hesaplamayı durdurur. Yazıcı sonucu, formüllerle birbirine bağlı ve hücre hücre izlenebilen bir Excel dosyası olarak verir. Site tamamen statiktir: HTML, CSS ve saf JavaScript; sunucu tarafı kod yoktur.

## Bilgisayarda çalıştırma

Kurulum gerekmez:

1. Bu sayfanın üstündeki yeşil **Code** düğmesine tıklayın, **Download ZIP**'i seçin.
2. İnen dosyayı bir klasöre çıkarın (sağ tık → Tümünü ayıkla).
3. Klasördeki `index.html` dosyasını çift tıklayarak açın.

## Klasör yapısı

| Klasör | İçerik |
|---|---|
| `assets/` | Bütün araçların ortak katmanı: okuyucu, kontroller, tarih işlemleri, Excel yazıcı, stiller |
| `araclar/<araç>/` | Araca özgü kod ve Excel şablonu |

## Katkı ve iletişim

Hata bildirimi, öneri ve sorular için issue açabilir ya da **[iletisim@raporla.org](mailto:iletisim@raporla.org)** adresine yazabilirsiniz. Bildirime çıktının kapağındaki sürüm bilgisini ve mümkünse kişisel bilgilerden arındırılmış bir örnek dosyayı eklemek incelemeyi hızlandırır.

**Sıradakiler:** TMS 29 enflasyon düzeltmesi · birleşik sözleşme değişiklikleri · yapay zekâ asistanları için MCP sunucusu ve beceri (skill)

## Lisans

[Apache License 2.0](LICENSE). Excel okuma için kullanılan [SheetJS Community Edition](https://sheetjs.com/) da Apache License 2.0 ile lisanslanmıştır.
