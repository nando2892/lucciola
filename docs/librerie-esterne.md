# Librerie esterne salvate nel progetto

Regola: nessuna libreria caricata da altri domini (niente CDN). Ogni file sta nel progetto, ha la versione nel nome, la licenza accanto e una riga qui.

| Libreria | Versione | File | Licenza | Dove si usa | Perché |
|---|---|---|---|---|---|
| jsQR (cozmo/jsQR) | 1.4.0 (fissata) | `js/vendor/jsqr-1.4.0.js` | Apache-2.0, testo in `js/vendor/jsqr-1.4.0.LICENSE.txt` | App genitori (`genitori/genitori.js`), "Inquadra il QR" in Il mio bambino | Safari (iPhone) non ha `BarcodeDetector`: senza jsQR non si legge il QR dell'app del bambino |
| PDFKit (foliojs/pdfkit) | 0.21.0 (fissata) | `js/vendor/pdfkit-0.21.0.standalone.js` | MIT, testo in `js/vendor/pdfkit-0.21.0.LICENSE.txt` | App genitori (`genitori/report.js`), "Report per la scuola o lo specialista" | È l'unica libreria PDF in JavaScript che crea PDF con tag (struttura, Lang, titolo): serve per un PDF accessibile creato sul telefono |
| Lexend 400 e 700, sottoinsieme latin (@fontsource/lexend) | 5.3.1 | `fonts/lexend-400-latin.woff`, `fonts/lexend-700-latin.woff` | OFL-1.1, testo in `fonts/OFL.txt` | Font incorporato nel PDF del report | PDFKit non legge il font variabile woff2 del sito: servono i due pesi statici |
| Tesseract.js | 7.0.0 (fissata), con tesseract.js-core 7.0.0 e il modello italiano `4.0.0_best_int` (@tesseract.js-data/ita 1.0.0) | `js/vendor/tesseract-7.0.0/` | Apache-2.0 (tesseract.js e core, testi in `js/vendor/tesseract-7.0.0/tesseract.js-7.0.0.LICENSE.txt` e `core/tesseract.js-core-7.0.0.LICENSE.txt`); modello MIT (pacchetto) e Apache-2.0 (tessdata_best), nota in `lang/ita-1.0.0.LICENSE.txt` | App del bambino (`js/strumenti/foto.js`), Foto che parla | Legge il testo della foto sul telefono, senza mandarla fuori. ML Kit non passa (manda metriche a Google: LUC-241, decisione di Chiara) |
| Playwrite IT Moderna (google/fonts, `ofl/playwriteitmoderna`, commit 8dae7cf365bb) | 1.003 | `fonts/playwrite-it-moderna-1.003.ttf` (variabile, wght 100–400) | OFL-1.1, testo in `fonts/playwrite-it-moderna-1.003.OFL.txt` | Modello delle 52 carte del corsivo dell'Alfabetiere (`img/corsivo/`) | Decisione di Paolo, LUC-240 (spec strumenti §8.3): corsivo della scuola italiana tutto legato, dritto, maiuscole semplici |

## jsQR 1.4.0

- **Origine:** pacchetto npm `jsqr@1.4.0`, file `dist/jsQR.js` senza modifiche. Integrità del pacchetto (npm `dist.integrity`): `sha512-dxLob7q65Xg2DvstYkRpkYtmKm2sPJ9oFhrhmudT1dZvNFFTlroai3AWSpLey/w5vMcLBXRgOJsbXpdN9HzU/A==`. SHA-256 del file: `bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859`. Circa 257 KB.
- **Quando si carica:** solo quando il genitore tocca "Inquadra il QR" e il telefono non ha `BarcodeDetector` per i QR. Non è nell'HTML né nella cache iniziale del service worker.
- **Rete:** nessuna chiamata. Il file legge solo i pixel della fotocamera sul telefono (l'unico URL nel file è in un commento). Verifica di Davide nel pre-QA di LUC-122.
- **Alternativa sempre disponibile:** il codice breve di 10 caratteri con il controllo delle 3 figure (§0.1.1).
- **Decisione:** Chiara (PM), LUC-118, con 4 condizioni: versione fissata e licenza accanto, caricamento solo con la fotocamera, nessuna rete, codice breve sempre disponibile.
- **Aggiornare:** cambiare versione = nuovo file con il nuovo numero, nuova riga qui, di nuovo la verifica di Davide.

## PDFKit 0.21.0 e Lexend per il PDF (LUC-165)

- **Origine:** pacchetto npm `pdfkit@0.21.0`, file `js/pdfkit.standalone.js` senza modifiche (contiene già le sue dipendenze: fontkit, linebreak, pako, crypto-js e altre, con licenze MIT o simili). Integrità del pacchetto (npm `dist.integrity`): `sha512-AMqXGfsLVac+x/OwXY7cGcRMbztphIYm1MZ4kIerVUKU9fja6pA2pxOm2bwKisutu7Gg/4YT2thz2OrNNFYmzg==`. SHA-256 del file: `73cc52b76a8dfd06f3782cc09026c09e0177772952f28a3e8ea36cff45595e11`. Circa 1 MB.
- **Font:** pacchetto npm `@fontsource/lexend@5.3.1` (`sha512-gaHeY5TWiquQA/t7G7fixNChNdzQkUv3/EV9NeqyvvYRMb0b3Bh7SrKFzwDiDV5Ln06a7LlbhMrpNTXo4C/+EA==`), file `files/lexend-latin-400-normal.woff` e `-700-normal.woff` rinominati. SHA-256: `58a869122f3728f254bbfc0dbbf5f5acaeac6c2d3fee6f97143a315883640344` (400), `8195ca0cce2b368e510f402e5d7b654be0a8f6706baebc40a6425c7ccb1ffbc2` (700). Circa 18 KB ciascuno. Sottoinsieme latin: copre l'italiano; i caratteri che il font non ha (per esempio le emoji nelle note) si tolgono, uguali nell'anteprima e nel PDF.
- **Quando si carica:** la libreria solo quando il genitore tocca "Vedi l'anteprima" nel report. Libreria e font sono nella cache del service worker dell'app genitori (`genitori/sw.js` v3), così il report si crea anche offline.
- **Rete:** nessuna chiamata. Nel file non ci sono `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket` né `import()` (controllo in `tools/prova-report.mjs`). Le uniche URL sono nei commenti e negli spazi dei nomi XMP. Nella prova nel browser (`tools/prova-domande-report.mjs`) durante il report non parte nessuna richiesta a `/api` né ad altri domini.
- **Aggiornare:** come per jsQR: nuovo file con il nuovo numero, nuova riga qui, di nuovo la verifica di Davide.

## Playwrite IT Moderna 1.003: modello del corsivo (LUC-238, LUC-240)

- **Origine:** repository google/fonts, `ofl/playwriteitmoderna/PlaywriteITModerna[wght].ttf` (commit 8dae7cf365bb, 17 gennaio 2025), senza modifiche. SHA-256 `7ae45caca857ef73a70be1613ad376239ab32931f7ea808b22daab638edf95f4`. Autori: The Playwrite Project Authors (TypeTogether).
- **Decisione:** Paolo, LUC-240 (spec strumenti §8.3): modello Playwrite IT Moderna per tutte le 52 carte; il modello "Tradizionale" non entra in fase 1.
- **Come si usa:** il font è il **riferimento delle forme**. Le carte restano SVG con tratti "a linea centrale" (`design/strumenti-v2/corsivo.py`), perché le frecce numerate e l'animazione del tratto hanno bisogno del percorso della penna, che un font non dà. Prima di rifare le 52 carte sulle forme di Playwrite: confronto di *b, f, q, r, s, z* e delle maiuscole con 2–3 quaderni veri (`design/strumenti-v2/corsivo-confronto.html`), da far vedere a Paolo.
- **Rete:** nessuna. Il file non si carica da altri domini; oggi non è nell'app, solo nelle anteprime di design.
- **Aggiornare:** nuovo file con il nuovo numero di versione, nuova riga qui.

## Tesseract.js 7.0.0 e il modello italiano (LUC-236, voce A2)

- **Origine:** pacchetti npm, file senza modifiche. Verifica di rete di Davide in `docs/verifica-rete-ocr.md` (LUC-241), che vale con 5 condizioni, tutte rispettate:
  1. percorsi tutti verso il nostro sito (`workerPath`, `corePath`, `langPath`) e `workerBlobURL: false` (`js/strumenti/foto.js`);
  2. le **tre** varianti del motore LSTM nel progetto (`core/`): Tesseract sceglie quella giusta per il telefono. Scelta di Matteo: tre file invece di uno solo, perché la variante più veloce (relaxedsimd) su un telefono recente legge una pagina in meno di un secondo; git salva una volta sola i file uguali in `mobile/` e `web/`;
  3. modello `4.0.0_best_int` (1,6 MB);
  4. `cacheMethod: 'none'`: niente IndexedDB. La copia offline la fa il service worker in una cache a parte (`lucciola-ocr-1`), solo quando la Foto che parla si usa la prima volta; non è nella cache iniziale; nella build web i file stanno in `web/app/vendor/tesseract-7.0.0/`, dentro l'area del service worker (`/app/`), altrimenti il Web Worker non passa dalla cache (B1 del pre-QA di Davide); nell'app (`mobile/`) stanno in `js/vendor/`;
  5. questa riga, con le impronte qui sotto.
- **Pacchetti** (`dist.integrity` di npm): `tesseract.js@7.0.0` `sha512-exPBkd+z+wM1BuMkx/Bjv43OeLBxhL5kKWsz/9JY+DXcXdiBjiAch0V49QR3oAJqCaL5qURE0vx9Eo+G5YE7mA==` · `tesseract.js-core@7.0.0` `sha512-WnNH518NzmbSq9zgTPeoF8c+xmilS8rFIl1YKbk/ptuuc7p6cLNELNuPAzcmsYw450ca6bLa8j3t0VAtq435Vw==` · `@tesseract.js-data/ita@1.0.0` `sha512-Sx19NVYve5VAxEBDL6CWTX+evlvzV+iAS5ejJywcHVsmir/C9Tzw2fExoh97QFc06t48tYZA8VrMobsBzMAEhA==`.
- **File e SHA-256** (uguali a quelli della verifica di Davide, controllati da `tools/prova-strumenti.mjs`):

| File in `js/vendor/tesseract-7.0.0/` | Da | SHA-256 | Peso |
|---|---|---|---|
| `tesseract.min.js` | `tesseract.js/dist/tesseract.min.js` | `000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e` | ~65 KB |
| `worker.min.js` | `tesseract.js/dist/worker.min.js` | `576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d` | ~110 KB |
| `core/tesseract-core-lstm.wasm.js` | `tesseract.js-core` | `eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680` | 3,9 MB |
| `core/tesseract-core-simd-lstm.wasm.js` | `tesseract.js-core` | `c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38` | 3,9 MB |
| `core/tesseract-core-relaxedsimd-lstm.wasm.js` | `tesseract.js-core` | `861a536cf9ef8e63cb644d57bab39c388f37f7d6b6f60024b741c5f6b39a59b3` | 3,9 MB |
| `lang/ita.traineddata.gz` | `@tesseract.js-data/ita/4.0.0_best_int/` | `f702fcfad297ce028ede3626d1467b67939f23ff23595f9badd54681cf25a4d3` | 1,6 MB |

- **Quando si carica:** solo quando il bambino fa (o sceglie) la prima foto nella Foto che parla. Il primo uso scarica circa 5,6 MB dal nostro sito (un motore solo + modello + script): senza rete la prima volta Lu dice F13.
- **Impostazione:** pagina automatica (`tessedit_pageseg_mode` 3), così colonne, riquadri e didascalie diventano pezzi separati (FT4). Di fabbrica Tesseract.js legge tutto come un solo blocco.
- **Rete:** `node tools/prova-rete-tesseract.mjs` (di Davide) sui file del progetto, 8 dicembre 2026: **PASSA**, nessuna richiesta esterna.
- **Aggiornare:** nuova cartella con il nuovo numero, nuova riga qui, nuove impronte, di nuovo la verifica di Davide.

# Crediti

Servizi e materiali di altri che usiamo nel prodotto, anche se non sono codice.

| Cosa | Di chi | Testo dei crediti | Dove si usa |
|---|---|---|---|
| Voce di Lu | ElevenLabs, voce "Carlotta - Fairy Princess" della Voice Library | **Voce di Lu: ElevenLabs (Carlotta)** | mp3 delle frasi fisse di Lu in `web/app/voce/` e `mobile/voce/` |

## Voce di Lu: ElevenLabs (Carlotta)

- **Cosa usiamo:** 412 mp3 creati una volta sola in fase di sviluppo con `tools/voce-lu.py`, solo da testi scritti da noi. L'app non contatta ElevenLabs. Dati della voce in `design/voce-lu-carlotta/voce.json` (LUC-155).
- **Il credito è obbligatorio?** Nei testi letti il 7 dicembre 2026 no (LUC-157):
  - Termini d'uso di ElevenLabs, aggiornati al 9 ottobre 2026 (https://elevenlabs.io/terms-of-use, §1(c) e §4): nessun obbligo di citare ElevenLabs. L'audio creato resta nostro.
  - Voice Library Addendum, aggiornato al 6 marzo 2026 (https://elevenlabs.io/vla): nessun obbligo di citare chi ha creato la voce. Chi condivide una voce rinuncia a compensi da parte di chi la usa.
  - Non siamo riusciti ad aprire le pagine di aiuto di ElevenLabs su pubblicazione e crediti (errore 403/404). In passato dicevano che chi usa il piano gratuito deve citare ElevenLabs. Per questo il credito lo mettiamo comunque.
- **Il piano conta più del credito.** Con il piano gratuito ElevenLabs permette solo l'uso **non commerciale** (Termini §1(c)(i)). L'uso commerciale richiede un piano a pagamento (dallo Starter in su, "Commercial License" in https://elevenlabs.io/pricing). La chiave API del progetto non può leggere il piano (manca il permesso `user_read`): il piano lo sa il Titolare.
- **Voce "Carlotta":** voce condivisa nella Voice Library, "professional", preavviso di ritiro 730 giorni, usabile anche dai piani gratuiti. Se viene ritirata c'è la riserva "Lu 1" (`voce.json`).
- **Dove mostrarlo:** oggi non c'è una pagina crediti. Proposta: chiave `crediti.voce` in `testi/app.it.json` con il testo qui sopra, mostrata in piccolo nella parte per i genitori. Sul sito, una riga in fondo alla pagina o nella privacy (§7 di `docs/privacy-bozza.md` cita già ElevenLabs). Il collegamento nell'app lo fa Matteo (App Developer).
