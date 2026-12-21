/* ==========================================================================
   Raporla.ExcelYaz: araçların ortak .xlsx yazıcısı (bağımlılıksız)
   --------------------------------------------------------------------------
   SpreadsheetML XML'ini doğrudan üretir, tarayıcının CompressionStream'i
   ile zip'ler (yoksa sıkıştırmasız zip). file:// altında da çalışır.

   Kullanım:
     var K = new Raporla.ExcelYaz.Kitap();
     var st = K.stil({ kalin: true, renk: "FFFFFFFF", dolgu: "FF1F3864", bicim: "#,##0.00", kenar: true,
                       yatay: "center", dikey: "center", kaydir: true, boyut: 12, italik: true });
     var S = K.sayfa("Özet");
     S.yaz(satır, sütun, değer, stil)        // 1 tabanlı; değer: sayı | metin | true/false | null
     S.yaz(r, c, { f: "SUM(A1:A3)", v: 6 })  // formül (= olmadan) + önbellek değeri
     S.satir(r, [değerler], [stiller] | stil) // bir satırı topluca yazar (büyük tablolar için)
     S.genislik(c, w); S.yukseklik(r, h); S.dondur(satır, sütun); S.filtre("A4:H100");
     S.birlestir("A1:D1"); S.izgaraGizle(); S.liste("B4", "Ad_Listesi", "Başlık", "Hata mesajı");
     S.kosullu("A5:H100", "AND($A5<>\"\")", { dolgu: "FFDDEBF7", kalin: true, renk: "FFC00000" });
     K.ad("Donem_Basi", "'Özet'!$B$4");
     S.kopru(r, c, "'Hesaplamalar'!A6"); S.grupla(r, true); S.grupOzetUstte(); S.sutunGizle(c);
     K.blob().then(function (blob) { ... });   // bir kez çağrılır (yazılan satırlar bellekten bırakılır)
   Tarihler: Raporla.ExcelYaz.tarihSeri("2026-01-01") → Excel seri numarası (tarih biçimli stil ile yazın).
   ========================================================================== */
(function (kok) {
  "use strict";
  var R = kok.Raporla = kok.Raporla || {};

  /* ---------- yardımcılar ---------- */

  function kacis(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; })
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "");
  }

  function sutunHarfi(c) {
    var s = "";
    while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); }
    return s;
  }
  var HARF_ONBELLEK = [];
  function harf(c) { return HARF_ONBELLEK[c] || (HARF_ONBELLEK[c] = sutunHarfi(c)); }
  function adres(r, c) { return harf(c) + r; }

  function tarihSeri(iso) {
    var p = iso.split("-");
    return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(1899, 11, 30)) / 86400000);
  }

  function sayiMetni(n) {
    // Excel 15-17 anlamlı basamak okur; JS'in en kısa gösterimi yeterli
    return String(n);
  }

  /* ---------- Stiller ---------- */

  var VARSAYILAN_FONT = "Calibri", VARSAYILAN_BOYUT = 12;

  function Stiller() {
    this.fontlar = ['<font><sz val="' + VARSAYILAN_BOYUT + '"/><name val="' + VARSAYILAN_FONT + '"/><family val="2"/></font>'];
    this.dolgular = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
    this.kenarlar = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
    this.bicimler = []; // {id, kod}
    this.xfler = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
    this.dxfler = [];
    this.onbellek = {};
  }
  var HAZIR_BICIM = { "General": 0, "0": 1, "0.00": 2, "#,##0": 3, "#,##0.00": 4, "0%": 9, "0.00%": 10 };
  Stiller.prototype._ekle = function (liste, xml) {
    var i = liste.indexOf(xml);
    if (i === -1) { liste.push(xml); i = liste.length - 1; }
    return i;
  };
  Stiller.prototype._font = function (o) {
    return "<font>" + (o.kalin ? "<b/>" : "") + (o.italik ? "<i/>" : "") + (o.alticizili ? '<u/>' : "") + '<sz val="' + (o.boyut || VARSAYILAN_BOYUT) + '"/>' +
      (o.renk ? '<color rgb="' + o.renk + '"/>' : "") + '<name val="' + VARSAYILAN_FONT + '"/><family val="2"/></font>';
  };
  Stiller.prototype._bicimId = function (kod) {
    if (kod == null) return 0;
    if (HAZIR_BICIM[kod] != null) return HAZIR_BICIM[kod];
    for (var i = 0; i < this.bicimler.length; i++) if (this.bicimler[i].kod === kod) return this.bicimler[i].id;
    var id = 164 + this.bicimler.length;
    this.bicimler.push({ id: id, kod: kod });
    return id;
  };
  Stiller.prototype.stil = function (o) {
    o = o || {};
    var anahtar = JSON.stringify(o);
    if (this.onbellek[anahtar] != null) return this.onbellek[anahtar];
    var fontId = this._ekle(this.fontlar, this._font(o));
    var fillId = o.dolgu ? this._ekle(this.dolgular, '<fill><patternFill patternType="solid"><fgColor rgb="' + o.dolgu + '"/><bgColor indexed="64"/></patternFill></fill>') : 0;
    // kenar: true (dört kenar) ya da { l, r, t, b } (yalnızca istenen kenarlar)
    var renk = o.kenarRenk || "FFBFBFBF", k = o.kenar === true ? { l: 1, r: 1, t: 1, b: 1 } : o.kenar;
    function kx(ad, var_) { return var_ ? "<" + ad + ' style="thin"><color rgb="' + renk + '"/></' + ad + ">" : "<" + ad + "/>"; }
    var borderId = k && (k.l || k.r || k.t || k.b) ? this._ekle(this.kenarlar, "<border>" + kx("left", k.l) + kx("right", k.r) + kx("top", k.t) + kx("bottom", k.b) + "<diagonal/></border>") : 0;
    var numId = this._bicimId(o.bicim);
    var hiza = (o.yatay || o.dikey || o.kaydir) ? '<alignment' + (o.yatay ? ' horizontal="' + o.yatay + '"' : "") +
      (o.dikey ? ' vertical="' + o.dikey + '"' : "") + (o.kaydir ? ' wrapText="1"' : "") + "/>" : "";
    var xf = '<xf numFmtId="' + numId + '" fontId="' + fontId + '" fillId="' + fillId + '" borderId="' + borderId + '" xfId="0"' +
      (numId ? ' applyNumberFormat="1"' : "") + (fontId ? ' applyFont="1"' : "") + (fillId ? ' applyFill="1"' : "") +
      (borderId ? ' applyBorder="1"' : "") + (hiza ? ' applyAlignment="1">' + hiza + "</xf>" : "/>");
    var id = this._ekle(this.xfler, xf);
    this.onbellek[anahtar] = id;
    return id;
  };
  Stiller.prototype.dxf = function (o) {
    var xml = "<dxf>" + ((o.kalin || o.renk) ? "<font>" + (o.kalin ? "<b/>" : "") + (o.renk ? '<color rgb="' + o.renk + '"/>' : "") + "</font>" : "") +
      (o.dolgu ? '<fill><patternFill patternType="solid"><fgColor rgb="' + o.dolgu + '"/><bgColor rgb="' + o.dolgu + '"/></patternFill></fill>' : "") + "</dxf>";
    return this._ekle(this.dxfler, xml);
  };
  Stiller.prototype.xml = function () {
    var b = this.bicimler.map(function (x) { return '<numFmt numFmtId="' + x.id + '" formatCode="' + kacis(x.kod) + '"/>'; });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      (b.length ? '<numFmts count="' + b.length + '">' + b.join("") + "</numFmts>" : "") +
      '<fonts count="' + this.fontlar.length + '">' + this.fontlar.join("") + "</fonts>" +
      '<fills count="' + this.dolgular.length + '">' + this.dolgular.join("") + "</fills>" +
      '<borders count="' + this.kenarlar.length + '">' + this.kenarlar.join("") + "</borders>" +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="' + this.xfler.length + '">' + this.xfler.join("") + "</cellXfs>" +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '<dxfs count="' + this.dxfler.length + '">' + this.dxfler.join("") + "</dxfs>" +
      "</styleSheet>";
  };

  /* ---------- Paylaşılan metinler ---------- */

  function Metinler() { this.liste = []; this.dizin = new Map(); }
  Metinler.prototype.id = function (s) {
    var i = this.dizin.get(s);
    if (i === undefined) { i = this.liste.length; this.liste.push(s); this.dizin.set(s, i); }
    return i;
  };

  /* ---------- Sayfa ---------- */

  function Sayfa(kitap, ad) {
    this.kitap = kitap; this.ad = ad;
    this.satirlar = new Map(); // r → { d: [], s: [] } (sütun 1 tabanlı dizi)
    this.genislikler = {}; this.yukseklikler = {};
    this.donmus = null; this.filtreAraligi = null; this.birlesikler = []; this.izgara = true;
    this.dogrulamalar = []; this.kosullular = []; this.zoom = null; this.sekme = null;
    this.kopruler = []; this.gruplar = {}; this.gizliSutunlar = {}; this.ozetUstte = false;
  }
  Sayfa.prototype._satir = function (r) {
    var s = this.satirlar.get(r);
    if (!s) { s = { d: [], s: [] }; this.satirlar.set(r, s); }
    return s;
  };
  Sayfa.prototype.yaz = function (r, c, deger, stil) {
    var s = this._satir(r);
    s.d[c] = deger; s.s[c] = stil || 0;
    return this;
  };
  Sayfa.prototype.satir = function (r, degerler, stiller) {
    var s = this._satir(r);
    for (var i = 0; i < degerler.length; i++) {
      s.d[i + 1] = degerler[i];
      s.s[i + 1] = Array.isArray(stiller) ? (stiller[i] || 0) : (stiller || 0);
    }
    return this;
  };
  Sayfa.prototype.stilVer = function (r, c, stil) { this._satir(r).s[c] = stil; return this; };
  Sayfa.prototype.genislik = function (c, w) { this.genislikler[c] = w; return this; };
  Sayfa.prototype.yukseklik = function (r, h) { this.yukseklikler[r] = h; return this; };
  Sayfa.prototype.dondur = function (satir, sutun) { this.donmus = { r: satir, c: sutun }; return this; }; // ilk kaydırılan hücre
  Sayfa.prototype.filtre = function (aralik) { this.filtreAraligi = aralik; return this; };
  Sayfa.prototype.birlestir = function (aralik) { this.birlesikler.push(aralik); return this; };
  Sayfa.prototype.izgaraGizle = function () { this.izgara = false; return this; };
  Sayfa.prototype.yakinlik = function (yuzde) { this.zoom = yuzde; return this; };          // görünüm yakınlaştırması (%)
  Sayfa.prototype.sekmeRengi = function (argb) { this.sekme = argb; return this; };         // sayfa sekmesinin rengi
  Sayfa.prototype.liste = function (aralik, kaynak, baslik, hata) { this.dogrulamalar.push({ aralik: aralik, kaynak: kaynak, baslik: baslik, hata: hata }); return this; };
  // Sayfa içi köprü: hücre değeri aynen kalır, tıklayınca hedefe gider (ör. "'Hesaplamalar'!A6")
  Sayfa.prototype.kopru = function (r, c, hedef) { this.kopruler.push({ ref: adres(r, c), hedef: hedef }); return this; };
  // Satır gruplama (anahat düzeyi 1); gizli: grup kapalı gelir
  Sayfa.prototype.grupla = function (r, gizli) { this.gruplar[r] = gizli ? 2 : 1; return this; };
  Sayfa.prototype.grupOzetUstte = function () { this.ozetUstte = true; return this; };
  Sayfa.prototype.sutunGizle = function (c) { this.gizliSutunlar[c] = true; if (this.genislikler[c] == null) this.genislikler[c] = 9; return this; };
  Sayfa.prototype.kosullu = function (aralik, formul, bicim) { this.kosullular.push({ aralik: aralik, formul: formul, dxf: this.kitap.stiller.dxf(bicim) }); return this; };

  Sayfa.prototype._hucreXml = function (r, c, d, st) {
    var ref = adres(r, c), sAttr = st ? ' s="' + st + '"' : "";
    if (d == null || d === "") return st ? '<c r="' + ref + '"' + sAttr + "/>" : "";
    if (typeof d === "number") return isFinite(d) ? '<c r="' + ref + '"' + sAttr + "><v>" + sayiMetni(d) + "</v></c>" : "";
    if (typeof d === "boolean") return '<c r="' + ref + '"' + sAttr + ' t="b"><v>' + (d ? 1 : 0) + "</v></c>";
    if (typeof d === "object" && (d.f != null || d.si != null)) {
      // Paylaşılan formül: ilk hücre formülü ve aralığı taşır (ref), diğerleri yalnızca si ile ona bağlanır.
      // Excel ve LibreOffice ilk hücredeki formülü göreli olarak her hücreye uygular.
      var v = d.v, f = d.ref ? '<f t="shared" ref="' + d.ref + '" si="' + d.si + '">' + kacis(d.f) + "</f>"
        : d.si != null ? '<f t="shared" si="' + d.si + '"/>' : "<f>" + kacis(d.f) + "</f>";
      if (typeof v === "number" && isFinite(v)) return '<c r="' + ref + '"' + sAttr + ">" + f + "<v>" + sayiMetni(v) + "</v></c>";
      if (typeof v === "string") return '<c r="' + ref + '"' + sAttr + ' t="str">' + f + "<v>" + kacis(v) + "</v></c>";
      if (typeof v === "boolean") return '<c r="' + ref + '"' + sAttr + ' t="b">' + f + "<v>" + (v ? 1 : 0) + "</v></c>";
      return '<c r="' + ref + '"' + sAttr + ">" + f + "</c>";
    }
    return '<c r="' + ref + '"' + sAttr + ' t="s"><v>' + this.kitap.metinler.id(String(d)) + "</v></c>";
  };

  // XML'i parça parça üretir (büyük sayfalarda tek dev metin oluşmasın)
  Sayfa.prototype.parcalar = function () {
    var self = this, out = [];
    var bas = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">';
    if (this.sekme || this.ozetUstte) bas += "<sheetPr>" + (this.sekme ? '<tabColor rgb="' + this.sekme + '"/>' : "") + (this.ozetUstte ? '<outlinePr summaryBelow="0"/>' : "") + "</sheetPr>";
    var gorunum = '<sheetViews><sheetView workbookViewId="0"' + (this.izgara ? "" : ' showGridLines="0"') + (this.kitap.sayfalar[0] === this ? ' tabSelected="1"' : "") +
      (this.zoom ? ' zoomScale="' + this.zoom + '" zoomScaleNormal="' + this.zoom + '"' : "") + ">";
    if (this.donmus) {
      var x = this.donmus.c - 1, y = this.donmus.r - 1, sol = adres(this.donmus.r, this.donmus.c);
      var bolme = x && y ? "bottomRight" : y ? "bottomLeft" : "topRight";
      gorunum += "<pane" + (x ? ' xSplit="' + x + '"' : "") + (y ? ' ySplit="' + y + '"' : "") + ' topLeftCell="' + sol + '" activePane="' + bolme + '" state="frozen"/>' +
        '<selection pane="' + bolme + '" activeCell="' + sol + '" sqref="' + sol + '"/>';
    }
    gorunum += "</sheetView></sheetViews>";
    var grupVar = Object.keys(this.gruplar).length > 0;
    bas += gorunum + '<sheetFormatPr defaultRowHeight="15.75"' + (grupVar ? ' outlineLevelRow="1"' : "") + "/>";
    var gs = Object.keys(this.genislikler).map(Number).sort(function (a, b) { return a - b; });
    if (gs.length) bas += "<cols>" + gs.map(function (c) { return '<col min="' + c + '" max="' + c + '" width="' + self.genislikler[c] + '" customWidth="1"' + (self.gizliSutunlar[c] ? ' hidden="1"' : "") + "/>"; }).join("") + "</cols>";
    bas += "<sheetData>";
    out.push(bas);

    // Satırlar artan sırada olmalı (Excel aksi halde dosyayı onarır): hücreli satırlar + yalnızca yükseklik verilmiş satırlar
    var nolarK = {};
    this.satirlar.forEach(function (_, r) { nolarK[r] = true; });
    Object.keys(this.yukseklikler).forEach(function (r) { nolarK[r] = true; });
    var nolar = Object.keys(nolarK).map(Number).sort(function (a, b) { return a - b; });
    var tampon = [];
    nolar.forEach(function (r) {
      var s = self.satirlar.get(r) || { d: [], s: [] }, h = self.yukseklikler[r], g = self.gruplar[r];
      var x = ['<row r="' + r + '"' + (h ? ' ht="' + h + '" customHeight="1"' : "") + (g ? ' outlineLevel="1"' + (g === 2 ? ' hidden="1"' : "") : "") + ">"];
      var n = Math.max(s.d.length, s.s.length);
      for (var c = 1; c < n; c++) { var hx = self._hucreXml(r, c, s.d[c], s.s[c]); if (hx) x.push(hx); }
      x.push("</row>");
      tampon.push(x.join(""));
      if (tampon.length >= 2000) { out.push(tampon.join("")); tampon = []; }
    });
    if (tampon.length) out.push(tampon.join(""));
    this.satirlar = new Map();

    var son = "</sheetData>";
    if (this.filtreAraligi) son += '<autoFilter ref="' + this.filtreAraligi + '"/>';
    if (this.birlesikler.length) son += '<mergeCells count="' + this.birlesikler.length + '">' + this.birlesikler.map(function (a) { return '<mergeCell ref="' + a + '"/>'; }).join("") + "</mergeCells>";
    var oncelik = 1;
    this.kosullular.forEach(function (k) {
      son += '<conditionalFormatting sqref="' + k.aralik + '"><cfRule type="expression" dxfId="' + k.dxf + '" priority="' + (oncelik++) + '"><formula>' + kacis(k.formul) + "</formula></cfRule></conditionalFormatting>";
    });
    if (this.dogrulamalar.length) {
      son += '<dataValidations count="' + this.dogrulamalar.length + '">' + this.dogrulamalar.map(function (d) {
        return '<dataValidation type="list" allowBlank="1" showErrorMessage="1"' + (d.baslik ? ' errorTitle="' + kacis(d.baslik) + '"' : "") +
          (d.hata ? ' error="' + kacis(d.hata) + '"' : "") + ' sqref="' + d.aralik + '"><formula1>' + kacis(d.kaynak) + "</formula1></dataValidation>";
      }).join("") + "</dataValidations>";
    }
    if (this.kopruler.length) {
      son += "<hyperlinks>" + this.kopruler.map(function (k) { return '<hyperlink ref="' + k.ref + '" location="' + kacis(k.hedef) + '" display="' + kacis(k.hedef) + '"/>'; }).join("") + "</hyperlinks>";
    }
    son += '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>';
    out.push(son);
    return out;
  };

  /* ---------- Kitap ---------- */

  function Kitap() {
    this.sayfalar = []; this.adlar = []; this.stiller = new Stiller(); this.metinler = new Metinler();
  }
  Kitap.prototype.stil = function (o) { return this.stiller.stil(o); };
  Kitap.prototype.sayfa = function (ad) {
    if (ad.length > 31 || /[\\\/?*\[\]:]/.test(ad)) throw new Error("Geçersiz sayfa adı: " + ad);
    var s = new Sayfa(this, ad); this.sayfalar.push(s); return s;
  };
  Kitap.prototype.ad = function (ad, ref) { this.adlar.push({ ad: ad, ref: ref }); return this; };

  Kitap.prototype.dosyalar = function () {
    var self = this, d = [];
    var sayfaXml = this.sayfalar.map(function (s) { return s.parcalar(); }); // paylaşılan metinler burada dolar
    d.push({ ad: "[Content_Types].xml", parcalar: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      this.sayfalar.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>'] });
    d.push({ ad: "_rels/.rels", parcalar: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>'] });
    var simdi = new Date().toISOString().replace(/\.\d+Z$/, "Z");
    d.push({ ad: "docProps/core.xml", parcalar: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      "<dc:creator>Raporla.org</dc:creator>" + '<dcterms:created xsi:type="dcterms:W3CDTF">' + simdi + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + simdi + "</dcterms:modified></cp:coreProperties>"] });
    d.push({ ad: "docProps/app.xml", parcalar: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Raporla.org</Application></Properties>'] });
    d.push({ ad: "xl/workbook.xml", parcalar: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
      this.sayfalar.map(function (s, i) { return '<sheet name="' + kacis(s.ad) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</sheets>" +
      (this.adlar.length || this.sayfalar.some(function (s) { return s.filtreAraligi; }) ? "<definedNames>" +
        this.sayfalar.map(function (s, i) {
          if (!s.filtreAraligi) return "";
          var p = s.filtreAraligi.split(":"), mutlak = function (a) { return a.replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2"); };
          return '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + kacis(s.ad.replace(/'/g, "''")) + "'!" + mutlak(p[0]) + ":" + mutlak(p[1]) + "</definedName>";
        }).join("") +
        this.adlar.map(function (a) { return '<definedName name="' + kacis(a.ad) + '">' + kacis(a.ref) + "</definedName>"; }).join("") + "</definedNames>" : "") +
      '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'] });
    d.push({ ad: "xl/_rels/workbook.xml.rels", parcalar: ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      this.sayfalar.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
      '<Relationship Id="rId' + (this.sayfalar.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId' + (this.sayfalar.length + 2) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>'] });
    sayfaXml.forEach(function (p, i) { d.push({ ad: "xl/worksheets/sheet" + (i + 1) + ".xml", parcalar: p }); });
    d.push({ ad: "xl/styles.xml", parcalar: [this.stiller.xml()] });
    var m = this.metinler.liste, ss = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="' + m.length + '" uniqueCount="' + m.length + '">'];
    for (var i = 0; i < m.length; i += 5000) {
      ss.push(m.slice(i, i + 5000).map(function (t) { return (/^\s|\s$/.test(t) ? '<si><t xml:space="preserve">' : "<si><t>") + kacis(t) + "</t></si>"; }).join(""));
    }
    ss.push("</sst>");
    d.push({ ad: "xl/sharedStrings.xml", parcalar: ss });
    return d;
  };

  Kitap.prototype.blob = function () {
    return zipOlustur(this.dosyalar()).then(function (parcalar) {
      return new Blob(parcalar, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    });
  };
  // Node testleri için: Uint8Array
  Kitap.prototype.baytlar = function () {
    return this.blob().then(function (b) { return b.arrayBuffer(); }).then(function (ab) { return new Uint8Array(ab); });
  };

  /* ---------- ZIP ---------- */

  var CRC_TABLO = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crcGuncelle(crc, b) {
    for (var i = 0; i < b.length; i++) crc = CRC_TABLO[(crc ^ b[i]) & 0xFF] ^ (crc >>> 8);
    return crc;
  }

  function dosyaHazirla(dosya) {
    var enc = new TextEncoder(), crc = 0xFFFFFFFF, boyut = 0;
    var sikistir = typeof CompressionStream !== "undefined";
    if (!sikistir) {
      var ham = dosya.parcalar.map(function (p) { var b = enc.encode(p); crc = crcGuncelle(crc, b); boyut += b.length; return b; });
      return Promise.resolve({ ad: dosya.ad, crc: (crc ^ 0xFFFFFFFF) >>> 0, boyut: boyut, veri: ham, sBoyut: boyut, yontem: 0 });
    }
    var cs = new CompressionStream("deflate-raw"), yazici = cs.writable.getWriter(), okuyucu = cs.readable.getReader();
    var cikti = [], sBoyut = 0;
    var oku = (function dongu() {
      return okuyucu.read().then(function (r) {
        if (r.done) return;
        cikti.push(r.value); sBoyut += r.value.length;
        return dongu();
      });
    })();
    var yaz = dosya.parcalar.reduce(function (onceki, p) {
      return onceki.then(function () { var b = enc.encode(p); crc = crcGuncelle(crc, b); boyut += b.length; return yazici.write(b); });
    }, Promise.resolve()).then(function () { return yazici.close(); });
    return Promise.all([yaz, oku]).then(function () {
      return { ad: dosya.ad, crc: (crc ^ 0xFFFFFFFF) >>> 0, boyut: boyut, veri: cikti, sBoyut: sBoyut, yontem: 8 };
    });
  }

  function zipOlustur(dosyalar) {
    var sonuc = [];
    return dosyalar.reduce(function (onceki, d) {
      return onceki.then(function () { return dosyaHazirla(d).then(function (h) { sonuc.push(h); }); });
    }, Promise.resolve()).then(function () {
      var parcalar = [], merkez = [], ofset = 0, enc = new TextEncoder();
      var simdi = new Date();
      var dosTarih = ((simdi.getFullYear() - 1980) << 9) | ((simdi.getMonth() + 1) << 5) | simdi.getDate();
      var dosSaat = (simdi.getHours() << 11) | (simdi.getMinutes() << 5) | (simdi.getSeconds() >> 1);
      sonuc.forEach(function (h) {
        var ad = enc.encode(h.ad);
        var yerel = new DataView(new ArrayBuffer(30));
        yerel.setUint32(0, 0x04034b50, true); yerel.setUint16(4, 20, true); yerel.setUint16(6, 0x0800, true); yerel.setUint16(8, h.yontem, true);
        yerel.setUint16(10, dosSaat, true); yerel.setUint16(12, dosTarih, true); yerel.setUint32(14, h.crc, true);
        yerel.setUint32(18, h.sBoyut, true); yerel.setUint32(22, h.boyut, true); yerel.setUint16(26, ad.length, true); yerel.setUint16(28, 0, true);
        parcalar.push(new Uint8Array(yerel.buffer), ad);
        h.veri.forEach(function (v) { parcalar.push(v); });
        var m = new DataView(new ArrayBuffer(46));
        m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); m.setUint16(6, 20, true); m.setUint16(8, 0x0800, true); m.setUint16(10, h.yontem, true);
        m.setUint16(12, dosSaat, true); m.setUint16(14, dosTarih, true); m.setUint32(16, h.crc, true); m.setUint32(20, h.sBoyut, true);
        m.setUint32(24, h.boyut, true); m.setUint16(28, ad.length, true); m.setUint32(42, ofset, true);
        merkez.push(new Uint8Array(m.buffer), ad);
        ofset += 30 + ad.length + h.sBoyut;
      });
      var mBoyut = merkez.reduce(function (t, b) { return t + b.length; }, 0);
      var son = new DataView(new ArrayBuffer(22));
      son.setUint32(0, 0x06054b50, true); son.setUint16(8, sonuc.length, true); son.setUint16(10, sonuc.length, true);
      son.setUint32(12, mBoyut, true); son.setUint32(16, ofset, true);
      return parcalar.concat(merkez, [new Uint8Array(son.buffer)]);
    });
  }

  R.ExcelYaz = { Kitap: Kitap, tarihSeri: tarihSeri, sutunHarfi: sutunHarfi, adres: adres };
})(typeof window !== "undefined" ? window : globalThis);
