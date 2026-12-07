# Librerie esterne salvate nel progetto

Regola: nessuna libreria caricata da altri domini (niente CDN). Ogni file sta nel progetto, ha la versione nel nome, la licenza accanto e una riga qui.

| Libreria | Versione | File | Licenza | Dove si usa | Perché |
|---|---|---|---|---|---|
| jsQR (cozmo/jsQR) | 1.4.0 (fissata) | `js/vendor/jsqr-1.4.0.js` | Apache-2.0, testo in `js/vendor/jsqr-1.4.0.LICENSE.txt` | App genitori (`genitori/genitori.js`), "Inquadra il QR" in Il mio bambino | Safari (iPhone) non ha `BarcodeDetector`: senza jsQR non si legge il QR dell'app del bambino |

## jsQR 1.4.0

- **Origine:** pacchetto npm `jsqr@1.4.0`, file `dist/jsQR.js` senza modifiche. Integrità del pacchetto (npm `dist.integrity`): `sha512-dxLob7q65Xg2DvstYkRpkYtmKm2sPJ9oFhrhmudT1dZvNFFTlroai3AWSpLey/w5vMcLBXRgOJsbXpdN9HzU/A==`. SHA-256 del file: `bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859`. Circa 257 KB.
- **Quando si carica:** solo quando il genitore tocca "Inquadra il QR" e il telefono non ha `BarcodeDetector` per i QR. Non è nell'HTML né nella cache iniziale del service worker.
- **Rete:** nessuna chiamata. Il file legge solo i pixel della fotocamera sul telefono (l'unico URL nel file è in un commento). Verifica di Davide nel pre-QA di LUC-122.
- **Alternativa sempre disponibile:** il codice breve di 10 caratteri con il controllo delle 3 figure (§0.1.1).
- **Decisione:** Chiara (PM), LUC-118, con 4 condizioni: versione fissata e licenza accanto, caricamento solo con la fotocamera, nessuna rete, codice breve sempre disponibile.
- **Aggiornare:** cambiare versione = nuovo file con il nuovo numero, nuova riga qui, di nuovo la verifica di Davide.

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
