/* pagine prodotto (homeking.html, powerking.html, powerking-max.html) */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* menu */
  const menu = $(".menu"), nav = $("#nav");
  menu.addEventListener("click", () => {
    const o = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", o);
    menu.setAttribute("aria-label", o ? "Chiudi il menu" : "Apri il menu");
  });
  nav.addEventListener("click", e => { if (e.target.closest("a")) { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); } });

  /* cookie consent + GA4 (stessa chiave della home: la scelta vale per tutto il sito) */
  const GA_ID = "G-XXXXXXXXXX";
  const KEY = "ic_consent";
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const set = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  let gaOn = false;
  function loadGA() {
    if (gaOn || GA_ID.includes("XXXX")) return;
    gaOn = true;
    const s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date()); gtag("config", GA_ID, { anonymize_ip: true });
  }
  const track = (name, params) => { if (gaOn && window.gtag) gtag("event", name, params); };
  const box = $("#cookie");
  const decide = an => { set({ analytics: an, at: Date.now() }); box.classList.remove("show"); if (an) loadGA(); };
  const c = get();
  if (!c) box.classList.add("show"); else if (c.analytics) loadGA();
  $("#ck-yes").addEventListener("click", () => decide(true));
  $("#ck-no").addEventListener("click", () => decide(false));
  $("#ck-set").addEventListener("click", function () {
    const p = $("#ck-prefs");
    if (p.classList.contains("show")) decide($("#ck-an").checked);
    else { p.classList.add("show"); this.textContent = "Salva"; }
  });
  $("#ck-open").addEventListener("click", e => { e.preventDefault(); box.classList.add("show"); });
  $$("a[data-model]").forEach(a => a.addEventListener("click", () => track("cta_click", { label: "prova", model: a.dataset.model })));

  /* librerie e media pesanti solo dopo che la pagina è visibile (sul telefono fa la differenza) */
  const afterLoad = (fn, idle) => { const go = () => (idle && "requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 0)); document.readyState === "complete" ? go() : addEventListener("load", go, { once: true }); };
  const loadMV = () => { if (customElements.get("model-viewer") || document.querySelector("script[data-mv]")) return; const s = document.createElement("script"); s.type = "module"; s.dataset.mv = ""; s.src = "https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js"; document.head.appendChild(s); };
  afterLoad(loadMV);

  /* forno 3D e realtà aumentata */
  const mv = $("#mv");
  if (mv) {
    if (reduce) mv.removeAttribute("auto-rotate");
    mv.addEventListener("load", () => { // un po' d'aria intorno al forno
      mv.cameraOrbit = "28deg 76deg auto"; mv.jumpCameraToGoal();
      requestAnimationFrame(() => { mv.cameraOrbit = `28deg 76deg ${(mv.getCameraOrbit().radius * 1.15).toFixed(3)}m`; mv.jumpCameraToGoal(); });
    });
    const msg = $("#arDesk");
    const ios = /iPhone|iPad/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
    const phone = ios || /Android/i.test(navigator.userAgent);
    const quickLook = (() => { const a = document.createElement("a"); return !!(a.relList && a.relList.supports && a.relList.supports("ar")); })();
    $("#arBtn").addEventListener("click", () => {
      msg.hidden = true;
      track("ar_click", { model: mv.getAttribute("src") });
      if (customElements.get("model-viewer") && mv.canActivateAR) { mv.activateAR(); return; }
      if (ios && quickLook) {
        const a = document.createElement("a"); a.rel = "ar"; a.href = mv.getAttribute("ios-src");
        a.appendChild(document.createElement("img")); document.body.appendChild(a); a.click(); a.remove();
        return;
      }
      msg.textContent = ios ? "Apri il sito con Safari: la prova sul bancone su iPhone si apre da lì, non dalle app che hanno un browser interno."
        : phone ? "Il tuo telefono non supporta la realtà aumentata dal browser. Prova con Chrome aggiornato o con l'app Google."
        : "Apri questa pagina dal telefono: il forno si appoggia sul tuo bancone in grandezza reale. Qui puoi ruotarlo con il mouse.";
      msg.hidden = false;
    });
  }

  /* video del laboratorio: parte solo quando si vede */
  const v = $(".pp-video");
  if (v && !reduce) new IntersectionObserver(es => { es[0].isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { threshold: .2 }).observe(v);
}
