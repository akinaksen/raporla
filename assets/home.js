/* ---------- Kaydırınca belirme: yalnızca ilk ekranın altındakiler gizli başlar ---------- */
(function(){
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!("IntersectionObserver" in window) || reduce) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), {threshold:.12, rootMargin:"0px 0px -6% 0px"});
  document.querySelectorAll("[data-reveal]").forEach(n => {
    if (n.getBoundingClientRect().top > innerHeight * .98) { n.classList.add("pre"); io.observe(n); }
  });
})();

/* ---------- Altıgen petek zemini ----------
   data-hex       : zeminin çizileceği bölüm
   data-hex-until : zeminin üstünde biteceği öğe (seçici)
   data-hex-calm  : arkasında peteklerin kısılacağı metinler (seçici) */
document.querySelectorAll("[data-hex]").forEach(host => {
  const cv = document.createElement("canvas"), ctx = cv.getContext("2d");
  cv.className = "hex-bg"; cv.setAttribute("aria-hidden", "true"); host.prepend(cv);

  // Ayarlar
  const R = 30;          // petek yarıçapı (px)
  const MOUSE = 150;     // fare etkisinin yarıçapı (px)
  const SPARK = .012;    // bir peteğin saniyede kendiliğinden parlama olasılığı
  const FADE = .7;       // sönme hızı
  const LIME = "198,255,0";

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const until = host.querySelector(host.dataset.hexUntil);
  let W = 0, H = 0, cells = [], mouse = null, last = 0, frame = 0, visible = true;

  const corners = Array.from({length: 6}, (_, i) => {
    const a = Math.PI / 3 * i + Math.PI / 6;
    return [(R - 2) * Math.cos(a), (R - 2) * Math.sin(a)];
  });
  const hex = c => { corners.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](c.x + x, c.y + y)); ctx.closePath(); };

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    const w = host.clientWidth, h = until ? until.offsetTop : host.clientHeight;
    if (w === W && h === H) return draw(0); // boyut aynıysa petekler korunur
    W = w; H = h;
    cv.style.height = H + "px";
    cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    cells = [];
    const dx = R * Math.sqrt(3), dy = R * 1.5;
    for (let r = 0, y = 0; y < H + R; r++, y += dy)
      for (let x = (r % 2) * dx / 2; x < W + dx; x += dx)
        cells.push({x, y, v: still && Math.random() < .03 ? .4 + Math.random() * .4 : 0});
    draw(0);
  }

  /* Metinlerin arkasında petekleri yumuşakça kısar, okunurluk korunur */
  function calm() {
    const h = host.getBoundingClientRect(), range = document.createRange();
    ctx.save(); ctx.globalCompositeOperation = "destination-out";
    host.querySelectorAll(host.dataset.hexCalm).forEach(el => {
      range.selectNodeContents(el); // kutunun değil, yazının kapladığı alan
      const r = range.getBoundingClientRect();
      ctx.save();
      ctx.translate(r.left - h.left + r.width / 2, r.top - h.top + r.height / 2);
      ctx.scale(r.width * .75, r.height * .95);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, "rgba(0,0,0,.82)"); g.addColorStop(.6, "rgba(0,0,0,.65)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    });
    ctx.restore();
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H); ctx.lineWidth = 1;
    const lit = [];
    ctx.beginPath(); // sönük peteklerin tamamı tek seferde çizilir
    cells.forEach(c => {
      const near = mouse ? Math.max(0, 1 - Math.hypot(c.x - mouse.x, c.y - mouse.y) / MOUSE) : 0;
      c.v = Math.max(0, c.v - dt * FADE, near);
      if (Math.random() < dt * SPARK) c.v = .4 + Math.random() * .4;
      if (c.v > .01) lit.push(c); else hex(c);
    });
    ctx.strokeStyle = "rgba(120,120,135,.2)"; ctx.stroke();
    lit.forEach(c => {
      ctx.beginPath(); hex(c);
      ctx.fillStyle = `rgba(${LIME},${c.v * .16})`; ctx.fill();
      ctx.strokeStyle = `rgba(${LIME},${.12 + c.v * .55})`; ctx.stroke();
    });
    calm();
  }

  function loop(t) {
    draw(Math.min(.05, (t - last) / 1000 || 0)); last = t;
    frame = requestAnimationFrame(loop);
  }
  /* Zemin ekranda değilken animasyon durur */
  function play() {
    cancelAnimationFrame(frame); last = 0;
    if (visible && !still) frame = requestAnimationFrame(loop);
  }

  addEventListener("pointermove", e => {
    const r = host.getBoundingClientRect();
    mouse = {x: e.clientX - r.left, y: e.clientY - r.top};
  }, {passive: true});
  const away = () => mouse = null;
  document.documentElement.addEventListener("pointerleave", away);
  addEventListener("pointercancel", away);
  addEventListener("pointerup", e => { if (e.pointerType !== "mouse") away(); });

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(size);
    [host, ...host.querySelectorAll(":scope > *")].forEach(el => el !== cv && ro.observe(el));
  } else addEventListener("resize", size);
  size();
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; play(); }).observe(cv);
  else play();
});
