/* ==========================================================================
   Raporla.Tarih: saatsiz tarih yardımcıları (ortak)
   --------------------------------------------------------------------------
   Tarihler hesaplamada "gün numarası" (1970-01-01'den itibaren gün, tamsayı)
   olarak tutulur; saat dilimi ve yaz saati etkisi olmaz. Dışarıya "YYYY-AA-GG".
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};
  var GUN_MS = 86400000;

  function gun(iso) {
    var p = iso.split("-");
    return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / GUN_MS);
  }

  function iso(g) {
    var d = new Date(g * GUN_MS);
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
  }

  function parca(g) {
    var d = new Date(g * GUN_MS);
    return { y: d.getUTCFullYear(), a: d.getUTCMonth(), g: d.getUTCDate() };
  }

  function ayinSonGunu(y, a) { return new Date(Date.UTC(y, a + 1, 0)).getUTCDate(); }

  /* Excel EDATE: n ay ekler; hedef ayda o gün yoksa ayın son günü (31.01 + 1 ay = 28/29.02). */
  function ayEkle(g, n) {
    var p = parca(g);
    var y = p.y + Math.floor((p.a + n) / 12), a = ((p.a + n) % 12 + 12) % 12;
    return Math.round(Date.UTC(y, a, Math.min(p.g, ayinSonGunu(y, a))) / GUN_MS);
  }

  /* Excel EOMONTH(g, n) */
  function aySonu(g, n) {
    var p = parca(g);
    return Math.round(Date.UTC(p.y, p.a + (n || 0) + 1, 0) / GUN_MS);
  }

  function aySonuMu(g) { return aySonu(g, 0) === g; }

  /* Ödeme serisi kuralı (şablondaki Son Ödeme Tarihi formülüyle aynı):
     ilk tarih ay sonuysa sonrakiler de ay sonu, değilse EDATE. */
  function odemeTarihi(ilk, ayAdedi) {
    return aySonuMu(ilk) ? aySonu(ilk, ayAdedi) : ayEkle(ilk, ayAdedi);
  }

  R.Tarih = { gun: gun, iso: iso, ayEkle: ayEkle, aySonu: aySonu, aySonuMu: aySonuMu, odemeTarihi: odemeTarihi };
})(typeof window !== "undefined" ? window : globalThis);
