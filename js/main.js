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
  nav.addEventListener("click", e => { if (e.target.tagName === "A") { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); } });

  /* header solid on scroll */
  const top = $("#top");
  const onScroll = () => top.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* forno 3D dell'hero, disegnato su canvas con le foto frontali vere */
  const V = window.View3D;
  const stage = $("#stage"), cv = $("#heroCanvas");
  const hs = new V.Scene(cv);
  const steelTex = V.TEX.steel();
  const M = {
    1: { img: V.loadImg("img/front-1.webp"), ar: 1200 / 547, label: "59 × 48 × 30 cm · 1 camera · 2,8 kW max", name: "HomeKing a una camera" },
    2: { img: V.loadImg("img/front-2.webp"), ar: 848 / 710, label: "59 × 48 × 53 cm · 2 camere indipendenti · 3,3 kW max", name: "PowerKing a due camere" },
    3: { img: V.loadImg("img/front-3.webp"), ar: 611 / 743, label: "59 × 48 × 76 cm · 3 camere indipendenti · 4,95 kW max", name: "PowerKing MAX a tre camere" }
  };
  const W3 = 380, D3 = Math.round(380 * 48 / 59);
  const hb = { w: W3, h: 318, d: D3, pos: [0, -159, 0], skin: {} };
  hs.boxes = [hb]; hs.rx = -12; hs.ry = -32; hs.cy = .84;
  hs.floor = (g, s) => {
    const p = s.project([0, 0, 0]), r = 300 * s.scale;
    const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    gr.addColorStop(0, "rgba(0,0,0,.7)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.save(); g.translate(p[0], p[1]); g.scale(1, .22); g.translate(-p[0], -p[1]);
    g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); g.restore();
  };
  let cur = 2, vel = 0, drag = false, lx = 0, ly = 0, idle = 0;
  function build(k) {
    const m = M[k]; hb.h = Math.round(W3 / m.ar); hb.pos = [0, -hb.h / 2, 0];
    hb.skin = { front: { img: m.img, noShade: true, edge: false, sub: 10 }, left: { img: steelTex }, right: { img: steelTex }, top: { img: steelTex }, back: { color: "#6d7176" } };
    $("#specline").textContent = m.label;
    stage.setAttribute("aria-label", `Modello 3D del forno ${m.name}. Trascina o usa le frecce per ruotarlo.`);
    fit();
  }
  function fit() { hs.resize(); hs.scale = Math.min(1.1, hs.W * .7 / (W3 * 1.25), hs.H * .78 / (hb.h + 170)); }
  const render = () => hs.draw();
  Object.values(M).forEach(m => m.img.addEventListener("load", render));
  build(cur); render();
  addEventListener("resize", () => { fit(); render(); });
  stage.addEventListener("pointerdown", e => { drag = true; lx = e.clientX; ly = e.clientY; vel = 0; });
  addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    hs.ry += dx * .4; hs.rx = Math.max(-35, Math.min(4, hs.rx - dy * .2));
    vel = dx * .4; lx = e.clientX; ly = e.clientY; idle = 0; render();
  });
  addEventListener("pointerup", () => { drag = false; });
  stage.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") { hs.ry -= 15; idle = 0; render(); e.preventDefault(); }
    if (e.key === "ArrowRight") { hs.ry += 15; idle = 0; render(); e.preventDefault(); }
  });
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  (function tick() {
    if (visible && !drag) {
      if (Math.abs(vel) > .05) { hs.ry += vel; vel *= .94; render(); }
      else if (!reduce && ++idle > 120) { hs.ry += .14; render(); }
    }
    requestAnimationFrame(tick);
  })();
  $$(".picker button").forEach(b => b.addEventListener("click", () => {
    const k = +b.dataset.m; if (k === cur) return;
    $$(".picker button").forEach(x => x.setAttribute("aria-pressed", x === b));
    cv.classList.add("swap");
    setTimeout(() => { cur = k; build(k); render(); cv.classList.remove("swap"); }, 300);
    track("view_model_3d", { model: M[k].name });
  }));

  /* open-door toggle on models */
  $$(".piece .toggle").forEach(b => {
    const pic = b.closest(".piece").querySelector(".pic"), base = b.textContent;
    b.addEventListener("click", () => {
      const on = pic.classList.toggle("show-open");
      b.setAttribute("aria-pressed", on);
      b.textContent = on ? "Chiudi" : base;
    });
  });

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

/* ---------- vista esplosa 3D su canvas ---------- */
{
  const stage = document.getElementById("exStage");
  if (stage) {
    const V = window.View3D, $ = s => document.querySelector(s);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const range = $("#exRange"), card = $("#exCard"), cv = $("#exCanvas");
    const sc = new V.Scene(cv); sc.rx = -20; sc.ry = -34; sc.cy = .5; sc.f = 2000;
    const T = { steel: V.TEX.steel(), coil: V.TEX.coil(), filter: V.TEX.filter(), chamber: V.TEX.chamber(),
      door: V.loadImg("img/x-door.webp"), panel: V.loadImg("img/x-panel.webp"), grille: V.loadImg("img/x-grille.webp"), stone: V.loadImg("img/x-stone.webp") };
    const st = { img: T.steel };
    const steel = (over = {}) => ({ front: st, back: { color: "#75797e" }, left: st, right: st, top: st, bottom: { color: "#4a4743" }, ...over });
    const coil = { top: { img: T.coil, noShade: true, sub: 5 }, bottom: { color: "#5a1a0c" }, front: { color: "#c2361a" }, back: { color: "#c2361a" }, left: { color: "#c2361a" }, right: { color: "#c2361a" } };
    const ch = { color: "#cdd0d4", double: true };
    const SK = {
      cappa: steel({ front: { img: T.grille, noShade: true, sub: 6 } }),
      filtro: { top: { img: T.filter, sub: 4 }, front: { color: "#2a2a2a" }, left: { color: "#2a2a2a" }, right: { color: "#2a2a2a" }, back: { color: "#2a2a2a" }, bottom: { color: "#202020" } },
      cielo: coil, platea: coil,
      camera: { top: { color: "#d3d6d9" }, bottom: { color: "#9a9ea3" }, left: { color: "#c4c7cb" }, right: { color: "#c4c7cb" }, back: { color: "#b5b9bd" }, front: { color: "#2e2b28", noShade: true } },
      pietra: { top: { img: T.stone, sub: 5 }, front: { color: "#b0653f" }, left: { color: "#a85d39" }, right: { color: "#a85d39" }, back: { color: "#9a5534" }, bottom: { color: "#8a4a2c" } },
      sportello: { front: { img: T.door, noShade: true, sub: 6 }, back: { color: "#2b2b2b" }, left: { color: "#3a3a3a" }, right: { color: "#3a3a3a" }, top: { color: "#4a4a4a" }, bottom: { color: "#4a4a4a" } },
      comandi: steel({ front: { img: T.panel, noShade: true, sub: 5 } }),
      scocca: steel()
    };
    // id, n, w,h,d, closed x,y,z, offset dx,dy,dz
    const P = [
      ["cappa", 1, 354, 22, 288, 0, -80, 0, 0, -250, 0],
      ["filtro", 2, 300, 8, 228, 0, -64, 0, 0, -185, 0],
      ["cielo", 3, 246, 6, 216, 0, -46, -10, 0, -125, 0],
      ["camera", 4, 246, 66, 216, 0, -8, -10, 0, -20, 0],
      ["pietra", 5, 246, 10, 216, 0, 31, -10, 0, 70, 0],
      ["platea", 6, 246, 6, 216, 0, 45, -10, 0, 130, 0],
      ["sportello", 7, 292, 118, 10, -31, -2, 144, -25, 30, 235],
      ["comandi", 8, 62, 168, 12, 146, 4, 144, 150, 10, 190],
      ["scocca", 9, 354, 8, 288, 0, 88, 0, 0, 210, 0],
      ["scocca", 9, 8, 168, 288, -173, 4, 0, -170, 0, 0],
      ["scocca", 9, 8, 168, 288, 173, 4, 0, 230, 0, 0],
      ["scocca", 9, 354, 168, 8, 0, 4, -140, 0, 0, -190]
    ];
    const parts = P.map(([id, n, w, h, d, x, y, z, dx, dy, dz]) => {
      const b = { id, n, w, h, d, base: [x, y, z], off: [dx, dy, dz], pos: [x, y, z], skin: SK[id], glow: id === "cielo" || id === "platea" };
      return b;
    });
    sc.boxes = parts;
    const overlay = document.createElement("div"); overlay.className = "ex-overlay"; stage.appendChild(overlay);
    const tags = []; const seen = new Set();
    parts.forEach(b => {
      if (seen.has(b.id)) return; seen.add(b.id);
      const right = b.id === "comandi" || b.id === "sportello";
      const t = document.createElement("button"); t.type = "button"; t.className = "tag2"; t.dataset.part = b.id;
      t.innerHTML = `<i>${b.n}</i>`; t.setAttribute("aria-label", `Pezzo ${b.n}: mostra la descrizione`);
      t.addEventListener("click", ev => { ev.stopPropagation(); select(b.id); });
      overlay.appendChild(t); tags.push({ t, b, right });
    });
    let e = 0, baseScale = 1, drag = false, moved = false, lx = 0, ly = 0, selId = null;
    const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const fit = () => { sc.resize(); baseScale = Math.min(1, sc.H / 780, sc.W / 820); if (!selId) sc.scale = baseScale; };
    function render() {
      const k = ease(e);
      parts.forEach(b => { b.pos = b.base.map((v, i) => v + b.off[i] * k); b.alpha = selId && b.id !== selId ? .1 : (hoverId && b.id !== hoverId ? .12 : 1); });
      sc.draw();
      const op = Math.max(0, Math.min(1, (k - .45) * 3));
      tags.forEach(({ t, b, right }) => {
        const p = sc.project([b.pos[0] + (right ? b.w / 2 : -b.w / 2), b.pos[1] + (b.id === "sportello" ? b.h / 2 : -b.h / 2), b.pos[2] + b.d / 2]);
        t.style.transform = `translate(${p[0] + (right ? 16 : -16)}px,${p[1]}px)`;
        t.style.opacity = op; t.style.pointerEvents = op > .5 ? "auto" : "none";
        t.classList.toggle("dim", !!(selId || hoverId) && b.id !== (selId || hoverId));
      });
      range.value = Math.round(e * 100);
    }
    let hoverId = null;
    const imgs = [T.door, T.panel, T.grille, T.stone]; imgs.forEach(i => i.addEventListener("load", render));
    fit(); render();
    let anim = null;
    function play(to, done) {
      cancelAnimationFrame(anim);
      const from = e, t0 = performance.now(), dur = reduce ? 1 : 1800 * Math.abs(to - from) + 1;
      const step = t => { const p = Math.min(1, (t - t0) / dur); e = from + (to - from) * p; render(); if (p < 1) anim = requestAnimationFrame(step); else if (done) done(); };
      anim = requestAnimationFrame(step);
    }
    let zAnim = null;
    function camTo(scale, panX, panY) {
      cancelAnimationFrame(zAnim);
      const s0 = sc.scale, x0 = sc.panX, y0 = sc.panY, t0 = performance.now(), dur = reduce ? 1 : 750;
      const step = t => { const p = ease(Math.min(1, (t - t0) / dur)); sc.scale = s0 + (scale - s0) * p; sc.panX = x0 + (panX - x0) * p; sc.panY = y0 + (panY - y0) * p; render(); if (p < 1) zAnim = requestAnimationFrame(step); };
      zAnim = requestAnimationFrame(step);
    }
    function zoomTo(id) {
      const b = parts.find(p => p.id === id), small = matchMedia("(max-width:600px)").matches;
      const z = baseScale * (small ? 1.3 : 1.9);
      const keep = [sc.scale, sc.panX, sc.panY];
      sc.scale = z; sc.panX = 0; sc.panY = 0;
      const p = sc.project(b.pos);
      [sc.scale, sc.panX, sc.panY] = keep;
      camTo(z, sc.W / 2 - p[0], sc.H * (small ? .27 : .4) - p[1]);
    }
    const unzoom = () => camTo(baseScale, 0, 0);
    range.addEventListener("input", () => { cancelAnimationFrame(anim); if (selId) close(); e = range.value / 100; render(); });
    $("#exPlay").addEventListener("click", () => { if (selId) close(); play(e > .5 ? 0 : 1); });
    let auto = false;
    new IntersectionObserver(es => { if (es[0].isIntersecting && !auto) { auto = true; setTimeout(() => play(1), 400); } }, { threshold: .45 }).observe(stage);
    addEventListener("resize", () => { fit(); if (selId) zoomTo(selId); else render(); });
    stage.addEventListener("pointerdown", ev => { if (ev.target.closest(".tag2,.ex-card")) return; drag = true; moved = false; lx = ev.clientX; ly = ev.clientY; });
    addEventListener("pointermove", ev => {
      if (!drag) return;
      if (!moved && Math.abs(ev.clientX - lx) + Math.abs(ev.clientY - ly) > 4) { moved = true; if (selId) close(); }
      if (!moved) return;
      sc.ry += (ev.clientX - lx) * .4; sc.rx = Math.max(-60, Math.min(10, sc.rx - (ev.clientY - ly) * .25));
      lx = ev.clientX; ly = ev.clientY; render();
    });
    addEventListener("pointerup", ev => { if (drag && !moved && selId && !ev.target.closest(".tag2,.ex-card")) close(); drag = false; });
    stage.addEventListener("keydown", ev => {
      if (ev.key === "ArrowLeft") { sc.ry -= 15; render(); ev.preventDefault(); }
      if (ev.key === "ArrowRight") { sc.ry += 15; render(); ev.preventDefault(); }
      if (ev.key === "ArrowUp") { play(1); ev.preventDefault(); }
      if (ev.key === "ArrowDown") { play(0); ev.preventDefault(); }
      if (ev.key === "Escape") close();
    });
    const INFO = {
      cappa: ["Cappa di aspirazione", "Sta sopra lo sportello e aspira fumi e vapori appena escono dalla camera. È integrata nel forno: niente cappe esterne e niente lavori in muratura."],
      filtro: ["Filtro a carboni attivi", "Filtro certificato per trattenere fumi e vapori di cottura. È il motivo per cui il forno si può mettere ovunque nel locale, anche dove la canna fumaria non si può fare."],
      cielo: ["Resistenza cielo", "La resistenza superiore cuoce condimento e mozzarella. Ha il suo display: la regoli indipendentemente dalla platea, fino a 550 °C."],
      camera: ["Camera di cottura", "41 × 36 cm, alta 11, progettata per simulare un forno a cupola. Pizze tonde, quadrate o in teglia in circa un minuto."],
      pietra: ["Pietra refrattaria", "Accumula il calore e lo restituisce alla base della pizza, come nei forni tradizionali: fondo croccante e cornicione che cresce."],
      platea: ["Resistenza platea", "La resistenza inferiore scalda la pietra dal basso. Più platea per una base più cotta, meno per gli impasti più delicati."],
      sportello: ["Sportello con vetro", "Attraverso il vetro controlli la cottura senza aprire lo sportello e senza disperdere calore."],
      comandi: ["Pannello comandi", "Due display digitali per camera: uno per il cielo e uno per la platea, con temperature impostabili fino a 550 °C."],
      scocca: ["Scocca Safe Touch", "Acciaio inox chirurgico più spesso. Con il sistema brevettato Safe Touch il calore resta dentro: sul frontale abbiamo misurato 33 °C a forno acceso."]
    };
    const ORDER = Object.keys(INFO);
    const items = [...document.querySelectorAll("#exList li")];
    const mark = () => {
      items.forEach(li => li.classList.toggle("on", li.dataset.part === (selId || hoverId)));
      tags.forEach(({ t }) => t.classList.toggle("sel", t.dataset.part === selId));
    };
    function select(id) {
      const go = () => {
        selId = id; hoverId = null; mark();
        const [title, desc] = INFO[id], i = ORDER.indexOf(id);
        $("#exCardN").textContent = i + 1; $("#exCardT").textContent = title; $("#exCardD").textContent = desc;
        $("#exCardC").textContent = `${i + 1} / ${ORDER.length}`;
        card.hidden = false; zoomTo(id);
        if (window.gtag) gtag("event", "explode_part", { part: id });
      };
      if (e < .99) play(1, go); else go();
    }
    function close() { selId = null; card.hidden = true; mark(); unzoom(); }
    const step = d => { const i = ORDER.indexOf(selId); select(ORDER[(i + d + ORDER.length) % ORDER.length]); };
    $("#exClose").addEventListener("click", close);
    $("#exNext").addEventListener("click", () => step(1));
    $("#exPrev").addEventListener("click", () => step(-1));
    items.forEach(li => {
      li.tabIndex = 0;
      if (matchMedia("(hover:hover)").matches) li.addEventListener("mouseenter", () => { if (!selId) { hoverId = li.dataset.part; mark(); render(); } });
      li.addEventListener("click", () => select(li.dataset.part));
      li.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(li.dataset.part); } });
    });
    $("#exList").addEventListener("mouseleave", () => { hoverId = null; mark(); render(); });
  }
}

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
      if (!customElements.get("model-viewer")) mv.style.backgroundImage = `url(${b.dataset.poster})`;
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
