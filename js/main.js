{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const eur = n => n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

  /* menu */
  const menu = $(".menu"), nav = $("#nav");
  menu.addEventListener("click", () => {
    const o = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", o);
    menu.setAttribute("aria-label", o ? "Chiudi il menu" : "Apri il menu");
  });
  nav.addEventListener("click", e => { if (e.target.closest("a")) { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); } });

  /* header solid on scroll */
  const top = $("#top");
  const onScroll = () => top.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* librerie e media pesanti solo dopo che la pagina è visibile (sul telefono fa la differenza) */
  const afterLoad = (fn, idle) => { const go = () => (idle && "requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 0)); document.readyState === "complete" ? go() : addEventListener("load", go, { once: true }); };
  const loadMV = () => { if (customElements.get("model-viewer") || document.querySelector("script[data-mv]")) return; const s = document.createElement("script"); s.type = "module"; s.dataset.mv = ""; s.src = "https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js"; document.head.appendChild(s); };
  afterLoad(loadMV);

  /* forno 3D dell'hero: i modelli CAD veri del cliente in <model-viewer> */
  const heroMv = $("#heroMv");
  const M = {
    1: { page: "homeking.html", short: "HomeKing", src: "models/homeking.glb", label: "59 × 48 × 30 cm · 1 camera · 2,8 kW max", name: "HomeKing a una camera" },
    2: { page: "powerking.html", short: "PowerKing", src: "models/powerking.glb", label: "59 × 48 × 53 cm · 2 camere indipendenti · 3,3 kW max", name: "PowerKing a due camere" },
    3: { page: "powerking-max.html", short: "PowerKing MAX", src: "models/powerking-max.glb", label: "59 × 48 × 76 cm · 3 camere indipendenti · 4,95 kW max", name: "PowerKing MAX a tre camere" }
  };
  let cur = 2;
  if (reduce) heroMv.removeAttribute("auto-rotate");
  heroMv.addEventListener("load", () => {
    /* allontana un po' la camera: con l'inquadratura automatica il forno toccava il titolo */
    heroMv.cameraOrbit = "28deg 76deg auto"; heroMv.jumpCameraToGoal();
    requestAnimationFrame(() => {
      heroMv.cameraOrbit = `28deg 76deg ${(heroMv.getCameraOrbit().radius * 1.22).toFixed(3)}m`;
      heroMv.jumpCameraToGoal();
      heroMv.classList.remove("swap");
    });
  });
  $$(".picker button").forEach(b => b.addEventListener("click", () => {
    const k = +b.dataset.m; if (k === cur) return;
    cur = k;
    $$(".picker button").forEach(x => x.setAttribute("aria-pressed", x === b));
    heroMv.classList.add("swap");
    setTimeout(() => {
      heroMv.setAttribute("src", M[k].src);
      heroMv.setAttribute("alt", `Modello 3D del forno ${M[k].name}. Trascinalo o usa le frecce per ruotarlo.`);
      $("#specline").textContent = M[k].label;
      const more = $("#heroMore"); more.href = M[k].page; more.textContent = `Scheda completa del ${M[k].short}`;
    }, 250);
    track("view_model_3d", { model: M[k].name });
  }));

  /* video di sfondo dell'hero: fermo se l'utente riduce le animazioni o se l'hero non si vede */
  const hv = $("#heroVideo");
  const conn = navigator.connection || {};
  if (hv && !reduce && !conn.saveData && !/2g$/.test(conn.effectiveType || "")) afterLoad(() => {
    hv.src = matchMedia("(max-width: 760px)").matches ? hv.dataset.srcMobile : hv.dataset.src; // sul telefono 0,6 MB invece di 3,5
    hv.preload = "auto";
    new IntersectionObserver(es => { es[0].isIntersecting ? hv.play().catch(() => {}) : hv.pause(); }).observe(hv);
  }, true);

  /* open-door toggle on models */
  $$(".piece .toggle").forEach(b => {
    const pic = b.closest(".piece").querySelector(".pic"), base = b.textContent;
    b.addEventListener("click", () => {
      const on = pic.classList.toggle("show-open");
      b.setAttribute("aria-pressed", on);
      b.textContent = on ? "Chiudi" : base;
    });
  });

  /* modello scelto da una pagina prodotto: index.html?modello=PowerKing#prova */
  const qm = new URLSearchParams(location.search).get("modello");
  if (qm) { const o = [...$("#f-modello").options].find(o => o.text.startsWith(qm + " (")); if (o) $("#f-modello").value = o.text; }

  /* model buttons preselect the form */
  $$("a[data-model]").forEach(a => a.addEventListener("click", () => {
    $("#f-modello").value = a.dataset.model;
    track("select_model", { model: a.dataset.model });
  }));

  /* cost calculator */
  let cams = 2;
  const ore = $("#ore"), gg = $("#gg"), kwh = $("#kwh");
  const calc = () => {
    const p = Math.max(0, parseFloat(String(kwh.value).replace(",", ".")) || 0);
    const h = 0.8 * cams * p;
    $("#ore-v").textContent = ore.value;
    $("#gg-v").textContent = gg.value;
    $("#r-hour").textContent = eur(h);
    $("#r-day").textContent = eur(h * ore.value);
    $("#r-month").textContent = eur(h * ore.value * gg.value);
  };
  $$(".seg button").forEach(b => b.addEventListener("click", () => {
    cams = +b.dataset.cam;
    $$(".seg button").forEach(x => x.setAttribute("aria-pressed", x === b));
    calc();
  }));
  [ore, gg, kwh].forEach(i => i.addEventListener("input", calc));
  calc();

  /* gallery */
  const gal = $("#gallery");
  const step = dir => {
    const items = $$("figure", gal), x = gal.scrollLeft;
    let target = items.find(f => f.offsetLeft - gal.offsetLeft > x + 5);
    if (dir < 0) target = [...items].reverse().find(f => f.offsetLeft - gal.offsetLeft < x - 5) || items[0];
    if (target) gal.scrollTo({ left: target.offsetLeft - gal.offsetLeft, behavior: reduce ? "auto" : "smooth" });
  };
  $("#next").addEventListener("click", () => step(1));
  $("#prev").addEventListener("click", () => step(-1));
  gal.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });

  /* form */
  const form = $("#form");
  const rules = {
    nome: v => v.trim().length >= 3 || "Scrivi nome e cognome.",
    locale: v => v.trim().length >= 2 || "Scrivi il nome del locale.",
    telefono: v => /^[+0-9 ()-]{8,20}$/.test(v.trim()) || "Controlla il numero di telefono.",
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Controlla l'indirizzo email.",
    tipo: v => v !== "" || "Scegli il tipo di locale.",
    citta: v => v.trim().length >= 2 || "Scrivi la città."
  };
  const check = el => {
    const res = rules[el.name](el.value), f = el.closest(".field"), ok = res === true;
    f.classList.toggle("err", !ok);
    el.setAttribute("aria-invalid", !ok);
    f.querySelector(".err-msg").textContent = ok ? "" : res;
    return ok;
  };
  Object.keys(rules).forEach(k => {
    const el = form.elements[k];
    el.addEventListener("blur", () => check(el));
    el.addEventListener("input", () => { if (el.closest(".field").classList.contains("err")) check(el); });
  });
  const esc = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  form.addEventListener("submit", e => {
    e.preventDefault();
    let first = null;
    Object.keys(rules).forEach(k => { if (!check(form.elements[k])) first = first || form.elements[k]; });
    const pv = form.elements.privacy;
    $("#chk").classList.toggle("err", !pv.checked);
    if (!pv.checked) first = first || pv;
    if (first) { first.focus(); return; }
    const d = Object.fromEntries(["nome", "locale", "telefono", "email", "tipo", "modello", "citta", "note"].map(k => [k, form.elements[k].value.trim()]));
    const text = `Ciao, vorrei prenotare una prova del forno.\nNome: ${d.nome}\nLocale: ${d.locale} (${d.tipo}), ${d.citta}\nTelefono: ${d.telefono}\nEmail: ${d.email}\nModello: ${d.modello}` + (d.note ? `\nNote: ${d.note}` : "");
    const ok = $("#ok");
    ok.innerHTML = `<b>Grazie ${esc(d.nome.split(" ")[0])}, richiesta ricevuta.</b> Ti richiamiamo per fissare la prova. Se preferisci, <a href="https://wa.me/393389628147?text=${encodeURIComponent(text)}" rel="noopener">mandacela anche su WhatsApp</a>.`;
    ok.classList.add("show");
    ok.focus();
    track("generate_lead", { business_type: d.tipo, model: d.modello });
    form.reset();
  });

  /* cookie consent + GA4 (loads only after consent and only with a real ID) */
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
  function track(name, params) { if (gaOn && window.gtag) gtag("event", name, params); }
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
  $$('a[href="#prova"]').forEach(a => a.addEventListener("click", () => track("cta_click", { label: a.textContent.trim() })));
}

/* vista esplosa 3D: vedi js/esploso.js */

/* braci che salgono nell'hero */
{
  const cv = document.getElementById("embers");
  if (cv && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const g = cv.getContext("2d"); let W = 0, H = 0, dpr = 1, on = true;
    const N = innerWidth < 700 ? 22 : 46, P = [];
    const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; };
    const spawn = (p, y) => Object.assign(p, { x: W * (.35 + Math.random() * .65), y: y ?? H + 10, r: .6 + Math.random() * 1.8, vy: .25 + Math.random() * .6, sw: Math.random() * 6.28, life: 0, max: 380 + Math.random() * 420 });
    size(); for (let i = 0; i < N; i++) P.push(spawn({}, Math.random() * H));
    addEventListener("resize", size);
    new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(cv);
    (function loop() {
      if (on) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        for (const p of P) {
          p.life++; p.y -= p.vy; p.sw += .02; p.x += Math.sin(p.sw) * .35;
          const t = p.life / p.max, a = Math.sin(Math.min(1, t) * Math.PI) * .85;
          if (t >= 1 || p.y < -10) spawn(p);
          const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
          gr.addColorStop(0, `rgba(255,190,110,${a})`); gr.addColorStop(.35, `rgba(255,120,40,${a * .5})`); gr.addColorStop(1, "rgba(255,90,20,0)");
          g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 5, 0, 7); g.fill();
        }
      }
      requestAnimationFrame(loop);
    })();
  }
}

/* realtà aumentata: cambio modello e messaggio per il computer */
{
  const mv = document.getElementById("mv");
  if (mv) {
    const btns = [...document.querySelectorAll(".ar-picker button")];
    const dims = { "HomeKing": "59 × 48 × 30 cm", "PowerKing": "59 × 48 × 53 cm", "PowerKing MAX": "59 × 48 × 76 cm" };
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => x.setAttribute("aria-pressed", x === b));
      mv.setAttribute("poster", b.dataset.poster);
      const pi = mv.querySelector(".mv-poster"); if (pi) pi.src = b.dataset.poster;
      mv.setAttribute("src", b.dataset.src);
      mv.setAttribute("ios-src", b.dataset.ios);
      mv.setAttribute("alt", `Modello 3D in scala reale del forno ${b.dataset.name}`);
      document.getElementById("arCap").textContent = `${b.dataset.name} · ${dims[b.dataset.name]} · scala reale`;
    }));
    const msg = document.getElementById("arDesk");
    const phone = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
    const ios = /iPhone|iPad/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
    const quickLook = (() => { const a = document.createElement("a"); return !!(a.relList && a.relList.supports && a.relList.supports("ar")); })();
    const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
    document.getElementById("arBtn").addEventListener("click", () => {
      msg.hidden = true;
      if (customElements.get("model-viewer") && mv.canActivateAR) { mv.activateAR(); return; }
      if (ios && quickLook) { // iPhone in Safari: apre direttamente AR Quick Look con il file USDZ
        const a = document.createElement("a"); a.rel = "ar"; a.href = mv.getAttribute("ios-src");
        a.appendChild(document.createElement("img")); document.body.appendChild(a); a.click(); a.remove();
        return;
      }
      msg.textContent = inFrame
        ? "In questa anteprima il telefono non può aprire la fotocamera. Sul sito pubblicato il forno si appoggia sul tuo bancone in grandezza reale."
        : ios ? "Apri il sito con Safari: la prova sul bancone su iPhone si apre da lì, non dalle app che hanno un browser interno."
        : phone ? "Il tuo telefono non supporta la realtà aumentata dal browser. Prova con Chrome aggiornato o con l'app Google."
        : "Apri questa pagina dal telefono: la prova sul bancone funziona con iPhone e Android. Qui puoi ruotarlo e ingrandirlo.";
      msg.hidden = false;
    });
    mv.addEventListener("ar-status", e => { if (e.detail.status === "session-started" && window.gtag) gtag("event", "ar_start", { model: mv.getAttribute("src") }); });
  }
}
