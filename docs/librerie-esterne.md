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
