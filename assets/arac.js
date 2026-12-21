const $ = id => document.getElementById(id);
let file = null, result = null, busy = false, run = 0;

/* Hesaplama araç sayfasından gelir: sayfa window.Raporla.hesapla(file) tanımlar,
   sonuç Blob'u döndürür. İndirilecek dosya adı isteğe bağlı: window.Raporla.ciktiAdi */
async function hesapla(file) {
  const R = window.Raporla;
  if (!R || typeof R.hesapla !== "function") throw new Error("Hesaplama henüz bağlanmadı.");
  return R.hesapla(file);
}

/* Aşama durumları: empty | filled | locked | ready | busy | done */
function refresh() {
  const calc = result ? "done" : busy ? "busy" : file ? "ready" : "locked";
  $("s1").dataset.state = file ? "filled" : "empty";
  $("s2").dataset.state = calc;
  $("s3").dataset.state = result ? "ready" : "locked";
  $("calc").disabled = calc !== "ready";
  $("download").disabled = !result;
  $("calcTitle").textContent = { done: "Hesaplandı", busy: "Hesaplanıyor…" }[calc] || "Hesapla";
  $("calcHint").textContent = {
    done: "Sonuç hazır",
    busy: "Lütfen bekleyin",
    ready: "Başlatmak için tıklayın",
    locked: "Önce dosya yükleyin"
  }[calc];
  $("downloadHint").textContent = result ? "Excel dosyanız hazır" : "Hesaplama sonrası açılır";
}

function reset(message = "") {
  run++; result = null; busy = false; $("status").textContent = message;
  if (window.Raporla && window.Raporla.kontrolKutusunuGizle) window.Raporla.kontrolKutusunuGizle(); // araç sayfasındaki kontrol listesi
  refresh();
}

function setFile(f) {
  if (!f) return;
  if (!/\.xlsx$/i.test(f.name)) { $("status").textContent = "Lütfen .xlsx uzantılı bir dosya seçin."; return; }
  file = f;
  $("uploadTitle").textContent = f.name;
  const size = f.size < 1048576 ? Math.max(1, Math.round(f.size / 1024)) + " KB" : (f.size / 1048576).toFixed(1).replace(".", ",") + " MB";
  $("uploadHint").textContent = size + " · değiştirmek için tıklayın";
  reset();
}

$("upload").onclick = () => $("file").click();
$("file").onchange = e => { setFile(e.target.files[0]); e.target.value = ""; };

const drop = $("s1");
drop.ondragover = e => { e.preventDefault(); drop.classList.add("drag"); };
drop.ondragleave = e => { if (!drop.contains(e.relatedTarget)) drop.classList.remove("drag"); };
drop.ondrop = e => { e.preventDefault(); drop.classList.remove("drag"); setFile(e.dataTransfer.files[0]); };
// Kutunun dışına bırakılan dosya sayfayı değiştirmesin
addEventListener("dragover", e => e.preventDefault());
addEventListener("drop", e => e.preventDefault());

$("calc").onclick = async () => {
  reset();
  const mine = run;
  busy = true; refresh();
  try {
    const output = await hesapla(file);
    if (mine !== run) return;
    result = output;
  } catch (err) {
    if (mine !== run) return;
    $("status").textContent = err.message;
  }
  busy = false; refresh();
};

$("download").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(result);
  a.download = (window.Raporla && window.Raporla.ciktiAdi) || "sonuc.xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

refresh();
