# Sito demo Italian CooKing

Sito demo preparato da Marco Giordano (by.giordan) per Antonio Ricci, titolare di Italian CooKing:
forni elettrici professionali per pizza costruiti a Firenze, sede a Campi Bisenzio (FI).
Il sito serve come proposta commerciale, insieme alla gestione social.

- Online: https://melodious-dodol-f9909b.netlify.app/ (Netlify, deploy automatico a ogni push su `main`)
- Sito attuale del cliente: https://www.italiancooking.biz
- Lingua dei testi e delle risposte: italiano

## Struttura

Sito statico senza build: HTML, CSS e JS puri.

- `index.html` – pagina unica. Sezioni: hero con forno 3D, dati, Safe Touch (550° dentro / 33° fuori), costruzione con vista esplosa 3D, collezione, "Sul bancone" (realtà aumentata), calcolatore consumi, galleria foto, citazione Firenze, FAQ, form "prova privata", footer
- `css/style.css` – stile luxury: nero caldo, avorio, acciaio; titoli in Sora leggero, testo in Manrope; marchio "Italian CooKing" in Impact (con Anton come ripiego); bottoni a pillola dorati con alone
- `js/esploso.js` (modulo) – vista esplosa con three.js r170 (import map in fondo a `index.html`, caricato solo quando la sezione si avvicina): carica `models/esploso-homeking.glb`, 10 voci (cappa, filtro, cielo, camera, pietra, platea, sportello, comandi, ventola, scocca) con numeri cliccabili, zoom e scheda. Il GLB ha un nodo per pezzo chiamato `ex_<voce>_<dx>_<dy>_<dz>_<pezzo>` (spostamento in mm; niente `:` o `.` perché GLTFLoader li toglie). Si rigenera con `node explode-prep.mjs` in `italiancooking-sorgenti` e poi `gltf-transform optimize explode-raw.glb … --flatten false --join true --join-named false --palette false --instance false --simplify false --compress draco`. La pietra è ricolorata in JS (nel CAD ha un materiale generico chiaro). Se WebGL manca: foto `img/homeking-aperto.webp`
- `js/main.js` – menu, hero 3D (`<model-viewer id="heroMv">` con i GLB veri, camera allontanata del 22% dopo il caricamento perché non copra il titolo), video di sfondo dell'hero (fermo con riduzione animazioni o fuori schermo), collezione, calcolatore, galleria, form, cookie e GA4, braci nell'hero, realtà aumentata
- `models/*.glb` (web e Android) e `models/*.usdz` (iPhone Quick Look): i modelli CAD veri di Antonio (WhatsApp, 7/12/2026), in metri, Y in alto. GLB compressi con `gltf-transform optimize --compress draco --texture-compress webp --texture-size 1024 --simplify false --instance false` (con `--instance` model-viewer inquadra male; meshopt non va perché model-viewer 3.5 non carica il decoder). USDZ fatti con `USDZExporter` di three.js dai GLB originali dopo dedup, weld, simplify 0.5 e texture a 1024. Sorgenti e script in `~/Developer/italiancooking-sorgenti` (non nel repo)
- `video/hero-laboratorio.mp4` – video del laboratorio girato a WhatsApp (832×464, 0–63 s, senza audio, 3,5 MB), poster `img/hero-video-poster.webp`; va sostituito con l'originale in alta qualità appena arriva
- `_headers` (Netlify) e `vercel.json` – content-type corretti per `.glb` e `.usdz`
- `homeking.html`, `powerking.html`, `powerking-max.html` – pagine prodotto (richiesta di Antonio nel vocale del 9/12/2026): forno 3D con realtà aumentata, dati chiave, caratteristiche, scheda tecnica, per chi è, galleria, video del laboratorio, confronto modelli, FAQ, prova privata. **Non modificarle a mano**: si rigenerano con `python3 genera-pagine.py` in `~/Developer/italiancooking-sorgenti` (dati e testi sono lì). Script `js/prodotto.js` (menu, cookie con la stessa chiave `ic_consent` della home, AR, video). I pulsanti "Prenota" portano a `index.html?modello=<nome>#prova`, che preseleziona il modello nel modulo. Struttura presa dalle pagine dei concorrenti indicati da Antonio nel questionario: Stima, Eurochef, Effeuno
- `privacy.html`, `termini.html`, `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `favicon.svg`, `og-image.jpg`
- Realtà aumentata: `<model-viewer>` 3.5.0 da jsDelivr, con `ios-src` per gli USDZ; il pulsante `#arBtn` è fuori dal viewer

## Regole di Marco per i siti

Includere sempre: privacy, termini, CTA chiara, FAQ, robots.txt, sitemap.xml, 404 personalizzata, alt text, analytics, meta title e description, OG tags, favicon, canonical, cookie consent, mobile, accessibilità, test dei form, controllo link rotti, performance.

## Dati dalle schede del cliente

- Camera 41 × 36 × 11 cm, 550 °C, 208/240 V 50/60 Hz, 0,8 kWh per camera in funzione
- HomeKing 59 × 48 × 30 cm, 2,8 kW · PowerKing 59 × 48 × 53 cm, 3,3 kW · PowerKing MAX 59 × 48 × 76 cm, 4,95 kW
- Cappa con filtro a carboni attivi (niente canna fumaria), Safe Touch brevettato, due resistenze per camera (cielo e platea)

## Da fare

- Pagine prodotto: chiedere ad Antonio peso di ogni modello e se vuole una scheda tecnica PDF da scaricare; poi aggiungerli in `genera-pagine.py`
- Il titolo dell'hero ora è "550 °C" in cifre, come chiesto da Antonio

- Far confermare ad Antonio a cosa serve la ventola (scheda 9 della vista esplosa: per ora il testo dice solo dov'è e cita il termostato di sicurezza) e che il filtro a carboni sia la striscia nel portafiltro
- Provare la realtà aumentata su un iPhone vero (USDZ generati, non ancora testati su dispositivo)
- Video dell'hero in alta qualità: chiedere ad Antonio l'originale (come documento o dal Drive del fotografo); altri video nella galleria
- Modello "HA" (35 cm, con e senza cappa, display digitale): file in `italiancooking-sorgenti/web/ha-*.glb`, chiedere ad Antonio cos'è e se va in collezione
- Far confermare al cliente: larghezza 59 o 58 cm; consumi (su Instagram dice meno di 1,50 € in 10 ore, ma con 0,125 €/h per camera vengono circa 2,50 €); com'è fatto davvero l'interno
- Prima del lancio: ID GA4 reale (ora `G-XXXXXXXXXX`), invio del form via email, P.IVA e indirizzo nel footer, revisione di privacy e termini
- Il repository è pubblico: valutare di renderlo privato
