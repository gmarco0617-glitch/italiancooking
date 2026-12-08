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
- `js/view3d.js` – piccolo motore 3D su canvas 2D, usato da hero e vista esplosa: va bene su iPhone, che non mostrava il 3D fatto in CSS. Le facce con foto sono suddivise in griglia (`sub`) perché non si deformino ruotando
- `js/main.js` – menu, hero 3D (facciata = foto frontali vere `img/front-1/2/3.webp`), vista esplosa (9 parti con numeri cliccabili, zoom e scheda descrittiva), collezione, calcolatore, galleria, form, cookie e GA4, braci nell'hero, realtà aumentata
- `models/*.glb` (Android/web) e `models/*.usdz` (iPhone Quick Look): modelli in scala reale 59 × 48 cm, alti 30/53/76 cm. Ora sono scatole semplici con la foto frontale e vanno sostituiti con i file 3D veri del cliente
- `_headers` (Netlify) e `vercel.json` – content-type corretti per `.glb` e `.usdz`
- `privacy.html`, `termini.html`, `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`, `favicon.svg`, `og-image.jpg`
- Realtà aumentata: `<model-viewer>` 3.5.0 da jsDelivr, con `ios-src` per gli USDZ; il pulsante `#arBtn` è fuori dal viewer

## Regole di Marco per i siti

Includere sempre: privacy, termini, CTA chiara, FAQ, robots.txt, sitemap.xml, 404 personalizzata, alt text, analytics, meta title e description, OG tags, favicon, canonical, cookie consent, mobile, accessibilità, test dei form, controllo link rotti, performance.

## Dati dalle schede del cliente

- Camera 41 × 36 × 11 cm, 550 °C, 208/240 V 50/60 Hz, 0,8 kWh per camera in funzione
- HomeKing 59 × 48 × 30 cm, 2,8 kW · PowerKing 59 × 48 × 53 cm, 3,3 kW · PowerKing MAX 59 × 48 × 76 cm, 4,95 kW
- Cappa con filtro a carboni attivi (niente canna fumaria), Safe Touch brevettato, due resistenze per camera (cielo e platea)

## Da fare

- Sostituire i modelli 3D con i file veri mandati da Antonio: convertire in GLB e USDZ leggeri; se possibile rifare la vista esplosa con i pezzi veri
- Usare i suoi video: uno in loop nello sfondo dell'hero, gli altri nella galleria (comprimerli per il web)
- Far confermare al cliente: larghezza 59 o 58 cm; consumi (su Instagram dice meno di 1,50 € in 10 ore, ma con 0,125 €/h per camera vengono circa 2,50 €); com'è fatto davvero l'interno
- Prima del lancio: ID GA4 reale (ora `G-XXXXXXXXXX`), invio del form via email, P.IVA e indirizzo nel footer, revisione di privacy e termini
- Il repository è pubblico: valutare di renderlo privato
