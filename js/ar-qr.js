/* codice QR: dal computer si inquadra con il telefono e si apre la prova sul bancone */
{
  const box = document.getElementById("arQr");
  const phone = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const want = new URLSearchParams(location.search).get("ar");

  if (box && !phone) {
    box.hidden = false;
    box.closest(".ar-view, .pp-view").classList.add("has-qr");
    const code = box.querySelector(".ar-qr-code");
    const url = () => { const u = new URL(location.href); u.search = ""; u.searchParams.set("ar", box.dataset.model); u.hash = box.dataset.hash; return u.href; };
    const draw = () => { const qr = qrcode(0, "M"); qr.addData(url()); qr.make(); code.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); code.title = url(); };
    let asked = false;
    const load = () => { if (asked) return; asked = true; const s = document.createElement("script"); s.src = "js/vendor/qrcode.js"; s.onload = draw; document.head.appendChild(s); };
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { load(); o.disconnect(); } }, { rootMargin: "500px 0px" }).observe(box);
    box.addEventListener("ar-model", () => { if (window.qrcode) draw(); });
  }

  /* arrivo dal QR sul telefono: modello giusto già scelto e pulsante in evidenza (la fotocamera si apre solo con un tocco) */
  if (want && phone) {
    const pick = [...document.querySelectorAll(".ar-picker button")].find(b => b.dataset.src && b.dataset.src.endsWith("/" + want + ".glb"));
    if (pick && pick.getAttribute("aria-pressed") !== "true") pick.click();
    const btn = document.getElementById("arBtn");
    if (btn) {
      btn.classList.add("qr-go");
      btn.textContent = "Tocca qui: il forno appare sul tuo bancone";
      const target = btn.closest(".ar-view, .pp-view") || btn;
      addEventListener("load", () => setTimeout(() => target.scrollIntoView({ block: "center" }), 150), { once: true });
      btn.addEventListener("click", () => btn.classList.remove("qr-go"), { once: true });
    }
  }
}
