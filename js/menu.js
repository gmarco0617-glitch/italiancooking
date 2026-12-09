/* menu a tendina "Collezione" (home e pagine prodotto) */
{
  const drop = document.querySelector(".drop");
  if (drop) {
    const btn = drop.querySelector(".drop-btn"), panel = drop.querySelector(".drop-panel");
    const hover = matchMedia("(hover: hover) and (min-width: 1001px)");
    let t, hoverAt = 0;
    const set = o => { clearTimeout(t); drop.classList.toggle("open", o); btn.setAttribute("aria-expanded", o); };
    btn.addEventListener("click", () => {
      if (hover.matches && Date.now() - hoverAt < 400) return; // appena aperto passandoci sopra: resta aperto
      set(btn.getAttribute("aria-expanded") !== "true");
    });
    drop.addEventListener("mouseenter", () => { if (!hover.matches) return; if (!drop.classList.contains("open")) hoverAt = Date.now(); set(true); });
    drop.addEventListener("mouseleave", () => { if (hover.matches) { clearTimeout(t); t = setTimeout(() => set(false), 180); } });
    drop.addEventListener("focusout", e => { if (!drop.contains(e.relatedTarget) && hover.matches) set(false); });
    document.addEventListener("click", e => { if (!drop.contains(e.target)) set(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && drop.classList.contains("open")) { set(false); btn.focus(); } });
    panel.addEventListener("click", e => { if (e.target.closest("a")) set(false); });
    const nav = document.getElementById("nav"); // chiudendo il menu del telefono si chiude anche la tendina
    if (nav) new MutationObserver(() => { if (!nav.classList.contains("open")) set(false); }).observe(nav, { attributes: true, attributeFilter: ["class"] });
  }
}
