/* Vista esplosa 3D con i pezzi veri del forno HomeKing (file CAD di Italian CooKing).
   three.js viene caricato solo quando la sezione si avvicina allo schermo.
   Il modello models/esploso-homeking.glb ha un nodo per pezzo, chiamato
   "ex_<voce>_<dx>_<dy>_<dz>_<pezzo>", dove dx/dy/dz è lo spostamento in millimetri da chiuso a esploso
   (niente ":" o "." nei nomi: GLTFLoader li toglie). */
const stage = document.getElementById("exStage");
if (stage) init();

function init() {
  const $ = s => document.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const range = $("#exRange"), card = $("#exCard"), cv = $("#exCanvas");

  const INFO = {
    cappa: ["Cappa di aspirazione", "Il portafiltro corre lungo tutto il bordo superiore, sopra lo sportello: raccoglie fumi e vapori appena escono dalla camera. È integrata nel forno: niente cappe esterne e niente lavori in muratura."],
    filtro: ["Filtro a carboni attivi", "Filtro certificato per trattenere fumi e vapori di cottura. È il motivo per cui il forno si può mettere ovunque nel locale, anche dove la canna fumaria non si può fare."],
    cielo: ["Resistenza cielo", "La resistenza superiore, fissata su due supporti, cuoce condimento e mozzarella. Ha la sua termocoppia e il suo display: la regoli indipendentemente dalla platea, fino a 550 °C."],
    camera: ["Camera di cottura", "41 × 36 cm, alta 11, in acciaio inox, progettata per simulare un forno a cupola. Una lampada interna illumina la cottura. Pizze tonde, quadrate o in teglia in circa un minuto."],
    pietra: ["Pietra refrattaria", "Accumula il calore e lo restituisce alla base della pizza, come nei forni tradizionali: fondo croccante e cornicione che cresce."],
    platea: ["Resistenza platea", "La resistenza inferiore, con la sua termocoppia, scalda la pietra dal basso. Più platea per una base più cotta, meno per gli impasti più delicati."],
    sportello: ["Sportello con tre vetri", "Un vetro esterno nero e due vetri ceramici, con la guarnizione in corda sul bordo: controlli la cottura senza aprire e senza disperdere calore."],
    comandi: ["Pannello comandi", "Due display digitali, uno per il cielo e uno per la platea, con temperature impostabili fino a 550 °C. Sotto, l'interruttore 0/1 e l'interruttore generale con la spia verde."],
    ventola: ["Motore, ventola e termostato", "Montati dietro la camera, sul lato dei comandi. Accanto c'è il termostato di sicurezza, che interviene se la temperatura supera il limite."],
    scocca: ["Scocca Safe Touch", "Carter, fianchi, fondo e pannello posteriore in acciaio inox chirurgico più spesso. Con il sistema brevettato Safe Touch il calore resta dentro: sul frontale abbiamo misurato 33 °C a forno acceso."]
  };
  const ORDER = Object.keys(INFO);
  const RIGHT = new Set(["cappa", "filtro", "comandi", "ventola"]); // numeri a destra del pezzo, gli altri a sinistra

  /* numeri cliccabili sopra il canvas */
  const overlay = document.createElement("div"); overlay.className = "ex-overlay"; stage.appendChild(overlay);
  const tags = ORDER.map((id, i) => {
    const t = document.createElement("button"); t.type = "button"; t.className = "tag2"; t.dataset.part = id;
    t.innerHTML = `<i>${i + 1}</i>`; t.setAttribute("aria-label", `Pezzo ${i + 1}, ${INFO[id][0]}: mostra la descrizione`);
    t.style.opacity = 0; t.style.pointerEvents = "none";
    t.addEventListener("click", ev => { ev.stopPropagation(); select(id); });
    overlay.appendChild(t); return { t, id };
  });

  let e = 0, selId = null, hoverId = null, ready = false, failed = false;
  let rx = .34, ry = -.62;                    // elevazione e rotazione della camera (radianti)
  const view = { tx: 0, ty: 0, tz: 0, dist: 1, shift: 0 }; // punto guardato, distanza, spostamento verticale dell'inquadratura
  let baseDist = 1, baseTarget = [0, 0, 0], closed = { d: 1, c: [0, 0, 0] };
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  /* three.js e modello, caricati quando servono */
  let THREE, renderer, scene, cam, pieces = [], partMats = {}, shadow, box, box2, v3;
  async function load() {
    try {
      THREE = await import("three");
      const [{ GLTFLoader }, { DRACOLoader }, { RoomEnvironment }] = await Promise.all([
        import("three/addons/loaders/GLTFLoader.js"),
        import("three/addons/loaders/DRACOLoader.js"),
        import("three/addons/environments/RoomEnvironment.js")
      ]);
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95;
      scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
      const key = new THREE.DirectionalLight(0xfff1e0, .9); key.position.set(1.5, 3, 2); scene.add(key);
      cam = new THREE.PerspectiveCamera(28, 1, .01, 50);
      box = new THREE.Box3(); box2 = new THREE.Box3(); v3 = new THREE.Vector3();

      const draco = new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
      const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync("models/esploso-homeking.glb");
      const model = gltf.scene;
      box.setFromObject(model); const c = box.getCenter(new THREE.Vector3());
      model.position.set(-c.x, -box.min.y, -c.z); scene.add(model); model.updateMatrixWorld(true);

      model.children.forEach(o => {
        const m = /^ex_([a-z]+)_(-?\d+)_(-?\d+)_(-?\d+)/.exec(o.name); if (!m) return;
        const part = m[1];
        partMats[part] = partMats[part] || [];
        o.traverse(n => {
          if (!n.isMesh) return;
          n.material = (Array.isArray(n.material) ? n.material : [n.material]).map(mt => { const k = mt.clone(); partMats[part].push(k); return k; });
          if (n.material.length === 1) n.material = n.material[0];
        });
        pieces.push({ o, part, base: o.position.clone(), off: new THREE.Vector3(m[2] / 1000, m[3] / 1000, m[4] / 1000) });
      });
      // la pietra nel CAD ha un materiale generico chiaro: colore da refrattario
      (partMats.pietra || []).forEach(mt => { if (mt.color) { mt.color.set(0xb98a62); mt.roughness = .95; mt.metalness = 0; mt.map = null; } });
      // le resistenze si scaldano mentre il forno si apre
      ["cielo", "platea"].forEach(p => (partMats[p] || []).forEach(mt => { if (mt.emissive) mt.emissive.setRGB(1, .28, .06); }));

      // ombra morbida sotto il forno
      const g = document.createElement("canvas"); g.width = g.height = 128;
      const x = g.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(g), transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

      ready = true; fit(); render(); stage.classList.add("ex-ready");
      if (visible && !auto) { auto = true; setTimeout(() => play(1), 300); }
    } catch (err) {
      failed = true; stage.classList.add("ex-fail");
      console.error("Vista esplosa non disponibile:", err);
    }
  }

  /* ingombro del forno esploso: decide distanza e centro dell'inquadratura */
  function fit() {
    if (!ready) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    pieces.forEach(p => p.o.position.copy(p.base).addScaledVector(p.off, 1));
    box.makeEmpty(); pieces.forEach(p => box.expandByObject(p.o));
    const s = box.getBoundingSphere(new THREE.Sphere());
    const fv = cam.fov * Math.PI / 360, fh = Math.atan(Math.tan(fv) * cam.aspect);
    baseDist = s.radius / Math.sin(Math.min(fv, fh)) * .8;
    baseTarget = [s.center.x, s.center.y, s.center.z];
    // da chiuso il forno è molto più piccolo: inquadratura più stretta, che si allarga mentre si apre
    pieces.forEach(p => p.o.position.copy(p.base));
    box.makeEmpty(); pieces.forEach(p => box.expandByObject(p.o));
    const s0 = box.getBoundingSphere(new THREE.Sphere());
    closed = { d: s0.radius / Math.sin(Math.min(fv, fh)) * 1.15 / baseDist, c: [s0.center.x, s0.center.y, s0.center.z] };
    if (!selId) Object.assign(view, { tx: baseTarget[0], ty: baseTarget[1], tz: baseTarget[2], dist: baseDist, shift: 0 });
  }

  function partBox(id, out) {
    out.makeEmpty(); pieces.forEach(p => { if (p.part === id) out.expandByObject(p.o); }); return out;
  }

  function render() {
    range.value = Math.round(e * 100);
    if (!ready) return;
    const k = ease(e);
    pieces.forEach(p => p.o.position.copy(p.base).addScaledVector(p.off, k));
    const focus = selId || hoverId;
    for (const part in partMats) {
      const op = focus && part !== focus ? (selId ? .1 : .14) : 1;
      partMats[part].forEach(mt => {
        mt.transparent = op < 1; mt.opacity = op; mt.depthWrite = op === 1;
        if (part === "cielo" || part === "platea") mt.emissiveIntensity = .55 * k;
      });
    }
    // ombra sotto il pezzo più basso
    box.makeEmpty(); pieces.forEach(p => box.expandByObject(p.o));
    shadow.position.set(box.getCenter(v3).x, box.min.y - .002, v3.z);

    const z = selId ? 1 : 1 - k, d = view.dist * (selId ? 1 : closed.d + (1 - closed.d) * k);
    const tx = view.tx + (closed.c[0] - baseTarget[0]) * (selId ? 0 : z), ty = view.ty + (closed.c[1] - baseTarget[1]) * (selId ? 0 : z), tz = view.tz + (closed.c[2] - baseTarget[2]) * (selId ? 0 : z);
    cam.position.set(tx + d * Math.cos(rx) * Math.sin(ry), ty + d * Math.sin(rx), tz + d * Math.cos(rx) * Math.cos(ry));
    cam.lookAt(tx, ty, tz);
    const w = stage.clientWidth, h = stage.clientHeight;
    cam.setViewOffset(w, h, 0, view.shift * h, w, h);
    cam.updateMatrixWorld();
    renderer.render(scene, cam);

    // numeri: accanto a ciascun pezzo, visibili solo quando il forno è aperto
    const op = Math.max(0, Math.min(1, (k - .45) * 3));
    tags.forEach(({ t, id }) => {
      partBox(id, box2); if (box2.isEmpty()) return;
      const right = RIGHT.has(id), c = box2.getCenter(v3);
      v3.set(right ? box2.max.x : box2.min.x, c.y, box2.max.z).project(cam);
      const px = (v3.x + 1) / 2 * w, py = (1 - v3.y) / 2 * h;
      t.style.transform = `translate(${px + (right ? 16 : -16)}px,${py}px)`;
      t.style.opacity = op; t.style.pointerEvents = op > .5 ? "auto" : "none";
      t.classList.toggle("dim", !!focus && id !== focus);
    });
  }

  /* animazione apertura/chiusura */
  let anim = null;
  function play(to, done) {
    cancelAnimationFrame(anim);
    const from = e, t0 = performance.now(), dur = reduce ? 1 : 1800 * Math.abs(to - from) + 1;
    const step = t => { const p = Math.min(1, (t - t0) / dur); e = from + (to - from) * p; render(); if (p < 1) anim = requestAnimationFrame(step); else if (done) done(); };
    anim = requestAnimationFrame(step);
  }

  /* zoom morbido verso un pezzo */
  let zAnim = null;
  function camTo(to) {
    cancelAnimationFrame(zAnim);
    const from = { ...view }, t0 = performance.now(), dur = reduce ? 1 : 750;
    const step = t => {
      const p = ease(Math.min(1, (t - t0) / dur));
      for (const k in to) view[k] = from[k] + (to[k] - from[k]) * p;
      render(); if (p < 1) zAnim = requestAnimationFrame(step);
    };
    zAnim = requestAnimationFrame(step);
  }
  function zoomTo(id) {
    if (!ready) return;
    const small = matchMedia("(max-width:600px)").matches;
    partBox(id, box2);
    const c = box2.getCenter(new THREE.Vector3()), r = box2.getBoundingSphere(new THREE.Sphere()).radius;
    const dist = Math.max(baseDist * .32, Math.min(baseDist * .8, r / Math.sin(cam.fov * Math.PI / 360) * 1.6));
    camTo({ tx: c.x, ty: c.y, tz: c.z, dist, shift: small ? .2 : .1 });
  }
  const unzoom = () => camTo({ tx: baseTarget[0], ty: baseTarget[1], tz: baseTarget[2], dist: baseDist, shift: 0 });

  /* comandi */
  range.addEventListener("input", () => { cancelAnimationFrame(anim); if (selId) close(); e = range.value / 100; render(); });
  $("#exPlay").addEventListener("click", () => { if (selId) close(); play(e > .5 ? 0 : 1); });

  let visible = false, auto = false, loading = false;
  new IntersectionObserver(es => {
    if (es[0].isIntersecting && !loading) { loading = true; load(); }
  }, { rootMargin: "600px 0px" }).observe(stage);
  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    if (visible && ready && !auto) { auto = true; setTimeout(() => play(1), 400); }
  }, { threshold: .45 }).observe(stage);
  new ResizeObserver(() => { if (!ready) return; fit(); if (selId) zoomTo(selId); render(); }).observe(stage);

  let drag = false, moved = false, lx = 0, ly = 0;
  stage.addEventListener("pointerdown", ev => { if (ev.target.closest(".tag2,.ex-card")) return; drag = true; moved = false; lx = ev.clientX; ly = ev.clientY; });
  addEventListener("pointermove", ev => {
    if (!drag) return;
    if (!moved && Math.abs(ev.clientX - lx) + Math.abs(ev.clientY - ly) > 4) { moved = true; if (selId) close(); }
    if (!moved) return;
    ry -= (ev.clientX - lx) * .008; rx = Math.max(-.05, Math.min(1.1, rx + (ev.clientY - ly) * .005));
    lx = ev.clientX; ly = ev.clientY; render();
  });
  addEventListener("pointerup", ev => { if (drag && !moved && selId && !ev.target.closest(".tag2,.ex-card")) close(); drag = false; });
  stage.addEventListener("keydown", ev => {
    if (ev.key === "ArrowLeft") { ry += .26; render(); ev.preventDefault(); }
    if (ev.key === "ArrowRight") { ry -= .26; render(); ev.preventDefault(); }
    if (ev.key === "ArrowUp") { play(1); ev.preventDefault(); }
    if (ev.key === "ArrowDown") { play(0); ev.preventDefault(); }
    if (ev.key === "Escape") close();
  });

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
      card.hidden = false; zoomTo(id); render();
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
