# Passaggio cifrato del riepilogo: contratto dell'API

Owner: Luca (backend) · Task: LUC-119 (schema in LUC-110) · Aggiornato: 2026-12-07
Riferimenti: `docs/roadmap-v1.md` §0.1 (G5, decisione del Titolare del 7 dicembre), `js/legame.js` (codice in comune tra app del bambino, Android e app genitori), `piazza/src/legame.js` (server).

Questo documento è il **patto tra le due app e il server** per il riepilogo. Il server fa **solo da passaggio**: riceve pacchetti cifrati, li consegna, li cancella. Non vede mai la chiave e non sa di chi è un abbinamento.

## Regole generali

- **Base:** `/api/legame` sulla stessa origine del sito. L'app Android (Capacitor, origine `https://localhost`) chiama da un'altra origine: per queste rotte, e solo per queste, c'è CORS per `https://localhost` e `capacitor://localhost` (`ORIGINI_APP`), **senza cookie** (nessun `Access-Control-Allow-Credentials`).
- **Formato:** JSON. Le richieste che cambiano dati mandano `Content-Type: application/json` e `X-Lucciola: 1`.
- **Chi chiama:** nessun account. Ogni dispositivo riceve un **token** casuale all'abbinamento e lo manda come `Authorization: Bearer <token>`. Il server salva solo l'hash. Un token sbagliato e un abbinamento chiuso rispondono **allo stesso modo**: 410 `legame_chiuso`.
- **Nessuna ora:** il server salva solo date (arrivo del pacchetto, ultimo uso), mai l'ora, né nel database né nei log tecnici. I limiti anti-abuso di queste rotte stanno solo in memoria. Il reverse proxy di produzione **non** deve scrivere log di accesso per `/api/legame` (da configurare nel deploy, passo 3 della roadmap).
- **Cache:** `Cache-Control: no-store`. Il service worker non intercetta `/api/`.
- **Errori:** `{"errore":"codice"}`; testi in `testi/it.json` (`piazza.errore.<codice>`) e nei file delle app.
- **Formati** (tutti base64url senza `=`, come `LuLegame.b64u`):

| Campo | Contenuto | Lunghezza |
|---|---|---|
| `pid` | 16 byte casuali (`LuLegame.casuali(16)`) | 22 caratteri |
| `chiave` | chiave pubblica P-256 grezza (`LuLegame.pubblica`) | 87 caratteri |
| `prova` | HMAC-SHA-256 (`LuLegame.prova`) | 43 caratteri |
| `codice` | `LuLegame.hashCodice(codice breve normalizzato)`: il codice non arriva mai al server | 43 caratteri |
| pacchetto | iv (12 byte) + `LuLegame.cifra()` di 1 KB = 1036 byte, **tutti uguali** | 1382 caratteri |

## Rotte

| Metodo e percorso | Chi | Corpo | Risposta |
|---|---|---|---|
| `POST /legame` | bambino | `{"pid","chiave","codice"?}` | 201 `{"token"}`. Apre l'abbinamento per **10 minuti**. 409 `pid_usato` o `codice_usato` (si rigenera) |
| `GET /legame/:pid` | genitore (via del QR) | — | 200 `{"chiave"}` del bambino: l'app genitori controlla l'**impronta** del QR prima di unirsi. Solo entro i 10 minuti e solo se nessuno si è ancora unito, altrimenti 410 `legame_scaduto` |
| `POST /legame/codice` | genitore (codice breve) | `{"codice"}` | 200 `{"pid","chiave"}`. 404 `codice_non_valido` (scaduto o già usato), 422 `{"errore":"codice_errato","tentativi":n}`, 423 `codice_bloccato` dopo **5** tentativi sbagliati dallo stesso indirizzo in 10 minuti. Senza impronta: alla fine i due telefoni confrontano le **3 figure** |
| `POST /legame/:pid/unisci` | genitore | `{"chiave","prova"}` | 201 `{"token"}`. **Una volta sola**, entro 10 minuti: altrimenti 410 `legame_scaduto`. La prova la conserva il server per il bambino, ma non sa verificarla |
| `GET /legame/:pid/genitore` | bambino (Bearer) | — | 200 `{"chiave","prova"}` appena il genitore si è unito, `{"chiave":null,"prova":null}` prima. Il bambino controlla la prova con il segreto (`LuLegame.provaOk`). Dopo i 10 minuti 410 `legame_scaduto` |
| `POST /legame/:pid/pacchetti` | bambino (Bearer) | `{"pacchetti":["…"]}` (1-14) | 201 `{}`. Solo giorni già finiti, e solo quando il bambino usa un gioco o uno strumento (§0.1.3). 409 `legame_in_attesa` (genitore non ancora unito), 429 `troppi_pacchetti` (più di 60 in attesa), **410 `legame_chiuso`** se il genitore ha scollegato: l'app cancella chiave e coda e toglie l'icona (non è un comando, è la risposta a un invio) |
| `GET /legame/:pid/pacchetti` | genitore (Bearer) | — | 200 `{"pacchetti":[{"id","contenuto"}]}`: solo i pacchetti arrivati **prima di oggi**, nessuna data nella risposta (il giorno è dentro il pacchetto cifrato) |
| `POST /legame/:pid/pacchetti/conferma` | genitore (Bearer) | `{"ids":["…"]}` | 204. Il server **cancella subito** i pacchetti confermati |
| `DELETE /legame/:pid` | uno dei due (Bearer) | — | 204. Scollegare e cancellare: spariscono abbinamento e pacchetti in attesa |

Un campo in più o un formato diverso → 422 `dati_non_validi`.

## Conservazione (pulizia giornaliera)

| Cosa | Quando si cancella |
|---|---|
| Pacchetto | appena il genitore conferma; **al massimo 14 giorni** dopo l'arrivo |
| Abbinamento non completato | dopo i 10 minuti |
| Ora di scadenza dell'abbinamento | tolta appena l'abbinamento è fatto: resta solo la data dell'ultimo uso |
| Abbinamento fermo | **90 giorni** senza pacchetti né scaricamenti |
| Abbinamento scollegato | subito; il `pid` va in `cancellazioni.log` (solo data e `legame:<pid>`) così un ripristino da backup non lo fa tornare (`npm run riapplica-cancellazioni`) |

**Cancellare l'account dei genitori (AG8, AG9):** il server non sa a quale account appartiene un abbinamento, quindi è l'app genitori a chiamare `DELETE /legame/:pid` prima di `DELETE /api/account`. Se l'account si cancella da un altro dispositivo, l'abbinamento si chiude da solo dopo 90 giorni.

## Come si prova

`piazza/test/legame.test.js` usa la libreria vera `js/legame.js` come client: abbinamento con QR e con codice breve, 3 figure uguali, pacchetti tutti della stessa lunghezza, consegna dal giorno dopo, conferma e cancellazione, uso singolo e 10 minuti, blocco dopo 5 tentativi, **due genitori** (nessuno legge i pacchetti dell'altro, e con la chiave sbagliata non si decifra), **il server non riesce a leggere** (nel database nessun testo in chiaro; con le chiavi pubbliche salvate e una sua chiave non si decifra), nessun log tecnico, nessuna colonna con l'ora oltre ai 10 minuti, CORS solo per l'app Android, conservazione. La verifica di Davide sul traffico prima della cifratura (§0.1.3, AB5) resta da fare sull'app del bambino.
