/* ---------- İçindekiler: okunan bölümü işaretle ---------- */
const toc = [...document.querySelectorAll(".toc a")];
function tocState() {
  let cur = toc[0];
  toc.forEach(a => { if (document.querySelector(a.hash).getBoundingClientRect().top <= innerHeight * .35) cur = a; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) cur = toc[toc.length - 1];
  toc.forEach(a => a.classList.toggle("active", a === cur));
}
if (toc.length) { tocState(); addEventListener("scroll", tocState, {passive:true}); addEventListener("resize", tocState); }
