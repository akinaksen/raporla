/* ---------- Nav: şeffaf başlar, kaydırınca bulanık zemin + aktif bölüm ---------- */
const nav = document.getElementById("nav");
const spy = [...document.querySelectorAll(".nav-links a")].filter(a => a.hash && a.getAttribute("href") === a.hash);
const sections = [...document.querySelectorAll("main > section[id]")]; // sayfadaki sırayla; menü sırası farklı olabilir
function navState(){
  nav.classList.toggle("scrolled", scrollY > 12);
  const y = Math.min(innerHeight * .35, 320); let cur = null; // yüksek ekranlarda kısa bölümler atlanmasın
  sections.forEach(sec => { if (sec.getBoundingClientRect().top <= y) cur = sec; });
  // Sayfa sonunda son bölüm (İletişim) yukarı kadar çıkamaz; yine de aktif sayılır
  if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = sections[sections.length - 1];
  spy.forEach(a => a.classList.toggle("active", !!cur && a.hash === "#" + cur.id));
}
navState(); addEventListener("scroll", navState, {passive:true}); addEventListener("resize", navState);

/* ---------- Mobile menu ---------- */
const burger = document.getElementById("burger");
const links = document.getElementById("navLinks");
burger.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  nav.classList.toggle("menu-open", open);
  burger.setAttribute("aria-expanded", open);
});
links.addEventListener("click", e => {
  if (e.target.closest("a")) { links.classList.remove("open"); nav.classList.remove("menu-open"); burger.setAttribute("aria-expanded", false); }
});
