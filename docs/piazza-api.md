# Piazza genitori e richiesta di colloquio: contratto dell'API v1

Owner: Luca (Frontend) · Task: LUC-11 (front-end), LUC-28 (backend v1.0), LUC-31 (backend v1.1), LUC-119 (app genitori, v1.2), LUC-163 e LUC-183 (Domande allo psicologo), LUC-196 (moderazione IA) · Aggiornato: 2026-12-08 (v1.4)
Riferimenti: `docs/piazza-backend.md` (perimetro, dati, GDPR), `docs/legame-api.md` (passaggio cifrato del riepilogo), `docs/app-genitori-community.md` (CO, FB, BL, NL), `docs/piazza-regolamento.md` (LUC-8), `docs/roadmap-v1.md` (S3 P1-P12, S4 Y4).

Questo documento è il **patto tra il sito e il backend**. Il front-end in `js/piazza.js` e `js/psicologia.js` usa solo queste chiamate. Se il backend cambia, cambia prima questo file.

## Regole generali

- **Base:** il sito legge l'indirizzo da `<meta name="lu-api" content="/api">`. Stessa origine del sito: così il cookie di sessione resta `SameSite=Strict` e non servono CORS.
- **Formato:** JSON in UTF-8. Ogni richiesta che cambia dati manda `Content-Type: application/json` e l'intestazione `X-Lucciola: 1`. Il backend rifiuta con 403 le richieste che cambiano dati senza questa intestazione (difesa CSRF semplice).
- **Sessione:** cookie `Secure`, `HttpOnly`, `SameSite=Strict`, creato solo dal link di accesso. Nessun altro cookie.
- **Errori:** stato HTTP + `{"errore":"codice"}`. Il sito mostra il testo `piazza.errore.<codice>` di `testi/it.json`, se esiste, altrimenti un messaggio generico. Codici previsti: `non_autenticato` (401), `consenso_mancante` (403, manca il consenso art. 9 per scrivere), `vietato` (403), `non_trovato` (404), `troppi_messaggi` (429), `dati_non_validi` (422), `sospeso` (403). Dalla v1.1: `sola_lettura` (403, Piazza in sola lettura), `solo_team` (403, "Avvisi del Team"), `discussione_chiusa` (403), `invito_non_valido` (422, prova chiusa). Dalla v1.4: `messaggio_bloccato` (422, con `motivo`, vedi sotto).
- **Testo dei messaggi:** il backend lo salva e lo restituisce come testo semplice. Il sito lo mostra con `textContent`, mai come HTML.
- **Cache:** tutte le risposte hanno `Cache-Control: no-store`. I service worker della PWA non intercettano `/api/` (LUC-17 §2, `piazza-backend.md` §4).
- **Lettura solo da iscritti:** la Piazza non è pubblica e non è indicizzata (LUC-8 §2.2). Tutte le chiamate `/piazza/*` senza sessione rispondono 401.

## Account

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `GET /sessione` | — | 200 `{"genitore":{"nome":"…","regione":"nord\|centro\|sud\|null","art9":true,"ruolo":"genitore\|moderatore\|admin\|specialista","stato":"attivo\|sospeso","etichetta":null\|"team"\|"moderatore"\|"specialista","firma_team":false}}` (solo per lo specialista anche `"professione":"psicologo\|logopedista\|tnpee\|npi"`, LUC-197). `firma_team:true` solo per il team dopo il secondo fattore. Senza sessione: 401 (il sito lo tratta come "non iscritto") |
| `GET /piazza/stato` | — | 200 `{"modalita":"normale\|protetta\|sola_lettura","solo_invito":false}`. Pubblica, senza dati: serve all'avviso della modalità protetta e al campo del codice di invito |
| `POST /iscrizione` | `{"email","nome","regione","consensi":{"maggiorenne":true,"regolamento":"1.1","informativa":"<versione>","art9":true\|false},"invito"?}` | 202 sempre (anche se l'email esiste già: niente enumerazione). Parte l'email con il link. Con `solo_invito:true` serve `invito` (codice, maiuscole e trattini indifferenti): altrimenti 422 `invito_non_valido`. Il codice si consuma al clic sul link |
| `POST /accesso` | `{"email"}` | 202 sempre. Parte l'email con il link, valido 20 minuti, usabile una volta |
| `GET /accesso/verifica?token=…` | — | 303 verso `/#genitori/benvenuto` con il cookie di sessione; 303 verso `/#genitori/link-scaduto` se il token non vale |
| `POST /esci` | — | 204 |
| `GET /account/dati` | — | 200, file JSON con tutti i dati dell'account e i suoi messaggi (`Content-Disposition: attachment`) |
| `POST /account/nome` | `{"nome"}` | 200 `{"genitore":{…}}`. Stesse regole dell'iscrizione (422 `nome_non_valido`) |
| `POST /account/consensi` | `{"art9":false}` | 200 `{"genitore":{…}}`. Senza art. 9 il genitore legge ma non scrive. I messaggi già scritti restano finché non li cancella: **da confermare con il legale (R-9)** |
| `DELETE /account` | — | 204. Cancella account, messaggi e citazioni (B3); chiude la sessione |

Il nome visibile è uno **pseudonimo** (regolamento v1.2): 422 `nome_non_valido` per "mamma/papà di" + nome ("MammaDiLuca", LUC-8 §2.2), per nome e cognome ("Anna Rossi": nome proprio comune seguito da parole con la maiuscola, lista in `piazza/config/nomi-propri.json`), per numeri lunghi, email, link e per le parole del team ("Lucciola", "Team", "Moderatore", "Psicologo"). Un nome da solo ("Anna") va bene.

## Discussioni e risposte

Argomenti (lista fissa, regolamento §1.1): `primi-passi`, `compiti`, `scuola-pdp`, `emozioni`, `strumenti`, `avvisi`. In `avvisi` ("Avvisi del Team") aprono discussioni solo i membri del team (403 `solo_team`); i genitori rispondono.

Oggetto **autore**: `{"nome":"…","regione":"nord|centro|sud|null","team":false,"etichetta":null|"team"|"moderatore"|"specialista"}`. Con un'etichetta il sito la mostra accanto al nome ("Team Lucciola", "Moderatore", "Specialista"). I messaggi firmati dal team hanno autore `{"nome":"Team Lucciola","etichetta":"team"}`: chi li ha scritti lo vede solo lo staff.

Oggetto **messaggio** (discussione o risposta):
```json
{"id":"…","titolo":"… (solo discussioni)","testo":"…","argomento":"compiti (solo discussioni)",
 "autore":{…},"creato":"2026-12-02T20:00:00Z","modificato":null,
 "modificato_da_moderatore":false,"stato":"pubblicato|in_revisione","mio":true}
```
I messaggi `in_revisione` arrivano solo al loro autore. Le discussioni (non le risposte) hanno anche `"chiusa":false,"fissata":false`.

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `GET /piazza/discussioni?argomento=&dopo=` | — | 200 `{"fissate":[…],"discussioni":[{…messaggio senza testo…, "risposte":12, "ultima":"<data>"}],"dopo":"<cursore>\|null"}`, 20 per pagina, dalla più recente. Le discussioni fissate in alto arrivano solo in `fissate` e solo nella prima pagina (al massimo 5) |
| `GET /piazza/discussioni/:id` | — | 200 `{"discussione":{…},"risposte":[{…}]}` |
| `POST /piazza/discussioni` | `{"titolo","testo","argomento","firma"?}` | 201 **esito**. `"firma":"team"` = pubblica come "Team Lucciola" (solo team con secondo fattore, altrimenti 403) |
| `POST /piazza/discussioni/:id/risposte` | `{"testo","cita"?,"firma"?}` | 201 **esito**. Discussione chiusa: 403 `discussione_chiusa` (il team può scrivere la nota finale) |
| `PATCH /piazza/messaggi/:id` | `{"titolo"?,"testo"}` (solo i propri) | 200 **esito** (il filtro riparte) |
| `DELETE /piazza/messaggi/:id` | — (solo i propri) | 204 |
| `POST /piazza/messaggi/:id/segnalazioni` | `{"motivo":1-5,"nota":"…"}` | 201 `{}`. Motivi di LUC-8 §4.1 |

**Esito** della pubblicazione: `{"id":"…","stato":"pubblicato|in_revisione","revisione":null|"rischio"|"ia_ferma"|"chiesto"|"trattenuto"|"protetta"|"nuovo_account","rischio":false}`. Se ci sono più motivi vale il primo di questo elenco.

Dalla v1.4 ogni discussione, risposta e modifica di un genitore passa dalla **moderazione IA prima di essere salvata** (sezione "Moderazione IA" sotto). Tre esiti: pubblica, blocca, trattieni.

- **Bloccato:** 422 `{"errore":"messaggio_bloccato","motivo":"insulti|spam|dati_bambino","dati"?:["nome","email","telefono","link"]}`. Il messaggio **non si salva** (una modifica bloccata lascia il messaggio com'era). Il sito mostra `piazza.errore.messaggio_bloccato.<motivo>` (`.contatti` se in `dati` non c'è `nome`), senza rosso (regolamento §9.1 e §9.3), e il genitore può correggere e inviare di nuovo, oppure premere **"Chiedi a una persona"**: il sito rimanda lo stesso corpo con `"chiedi_persona":true` e il messaggio si salva, trattenuto (R), con `revisione:"chiesto"`. `dati_bambino` = telefono, email, link, "scuola/maestra/istituto/classe" + nome, "mio figlio/mia figlia" + nome (LUC-8 §2.3): fino alla v1.3 questi messaggi andavano in revisione (`revisione:"dati"`, ora tolto).
- `rischio:true` (con `revisione:"rischio"`): P0, cioè parole della Lista A (LUC-8 §5.1) o un rischio trovato dall'IA. Il messaggio **resta trattenuto** finché una persona non lo legge (regolamento §5.2) e parte **subito** l'allerta al reperibile. Il sito mostra **subito** all'autore il riquadro di LUC-8 §5.2 punto 0, con 112, 19696, 114 e Telefono Amico, e sotto "Il tuo messaggio è importante. Prima di pubblicarlo lo legge una persona del team."
- `revisione:"ia_ferma"`: l'IA **non ha risposto** (errore, tempo scaduto, risposta non valida). Il sito mostra `piazza.esito.revisione.ia_ferma` (regolamento §9.6).
- `revisione:"chiesto"`: dopo "Chiedi a una persona" (§9.4 B).
- `revisione:"trattenuto"`: l'IA ha chiesto una persona (caso delicato o dubbio, §9.4 A).
- `revisione:"protetta"`: la Piazza è in modalità protetta (regolamento §8): tutti i messaggi aspettano una persona.
- `revisione:"nuovo_account"`: è tra i primi 3 messaggi dell'account (`piazza-backend.md` §2).
- **`trattenuto`** (LUC-199): nelle letture (`GET /piazza/discussioni`, `GET /piazza/discussioni/:id`) un messaggio proprio `in_revisione` porta `trattenuto: "rischio"|"ia_ferma"|"persona"`. Serve all'app per l'etichetta "Solo tu lo vedi · …" e per lasciare il riquadro con i numeri sotto un P0 (regolamento §9.4-9.6). Gli altri genitori non ricevono il messaggio né il campo.
- In sola lettura `POST`/`PATCH` dei messaggi rispondono 403 `sola_lettura`; "Segnala" e la cancellazione dei propri messaggi restano attivi.
- I messaggi del team (moderatori, Psicologo) non passano dal filtro né dall'IA: rispondono ai P0 con i modelli di LUC-8 §5.2, che contengono proprio parole della Lista A.
- La Lista B non cambia nulla per chi scrive: va solo nella coda "caso delicato".

Il filtro sta **nel backend**, unica fonte delle liste. Dalla v1.1 le Liste A e B stanno nel database e si cambiano dal pannello dei moderatori (Psicologo o amministratore), senza un nuovo rilascio; al primo avvio partono da `piazza/config/liste-filtro.json`. Il sito fa solo un controllo leggero prima dell'invio (telefono, email, link, "scuola/maestra/istituto" + parola con la maiuscola) per mostrare l'avviso prima di pubblicare. Il sito non blocca: se il genitore invia lo stesso, decide il backend (dalla v1.4 il messaggio con dati del bambino è bloccato).

### Moderazione IA prima della pubblicazione (v1.4, LUC-196)

Decisione del Titolare dell'8 dicembre (D3 b, LUC-193): un'IA modera **24 ore su 24** ogni messaggio prima che sia visibile; le decisioni gravi le prende sempre una persona.

**Ordine dei controlli** (`piazza/src/servizio.js`, `#decisione`):
1. Filtro del backend: Liste A e B in uso (database) e dati identificativi.
2. IA attraverso l'**adattatore neutro** (`piazza/src/moderazione-ia/index.js`). All'IA arrivano solo `titolo`, `testo`, `tipo` (`discussione|risposta|modifica`), `ripetuto` (stesso testo di almeno 40 caratteri dallo stesso account nelle ultime 24 ore) e l'esito del filtro: **mai** chi ha scritto, il suo account o la sua email. Risposta: `{"esito":"pubblica"}` · `{"esito":"blocca","motivo":"insulti|spam|dati_bambino","dati"?}` · `{"esito":"trattieni","priorita":"P0|D|R","motivo":"rischio|caso_delicato|dubbio"}`.
3. **Regole fisse sopra l'IA**, che l'IA non può allentare: Lista A → trattieni P0; dati del bambino → blocca (salvo un P0, che deve arrivare a una persona).
4. **Se l'IA non risponde** (errore, oltre `TIMEOUT_IA_MS`, risposta in un formato sconosciuto, `MODERAZIONE_IA=spenta`): trattieni R con motivo `ia_non_disponibile`. Mai pubblicato senza controllo. Le regole fisse valgono anche qui (Lista A → P0 con allerta). Tempo massimo predefinito 10 secondi (regolamento §3.6).
4b. **"Chiedi a una persona"** (`"chiedi_persona":true` nel corpo di `POST` discussioni e risposte e di `PATCH`): se l'esito è "blocca", il messaggio si salva e resta trattenuto (R, `motivo_ia:"richiesta_persona"`); nel registro anche il blocco dell'IA. Su un messaggio che va bene o su un P0 non cambia niente.
5. Poi le regole della Piazza: modalità protetta e primi messaggi di un nuovo account → in revisione.

**Adattatori.** Oggi solo la **finta IA locale** (`moderazione-ia/finta.js`, `MODERAZIONE_IA=finta`): deterministica, regole e liste, nessun fornitore, nessuna chiave, nessuna chiamata di rete (controllato da `test/rete.test.js`). Insulti e spam in `piazza/config/moderazione-ia.json`, senza tolleranza per gli errori di battitura ("stupito" non è "stupido"); mancano apposta le parole che un genitore usa per raccontare un'offesa subita dal figlio. Il fornitore vero (server in UE, contratto GDPR: es. Mistral o Claude su un cloud UE) si aggiunge **dopo** la scelta del legale e del Titolare, con un file nuovo nello stesso formato.

**Coda e registro.** Un messaggio trattenuto dall'IA entra in coda con `origine:"ia"`, la priorità data dall'IA (P0, D o R) e `motivo_ia` (`rischio|caso_delicato|dubbio|ia_non_disponibile|richiesta_persona`); i P0 della Lista A restano `origine:"lista_a"`. Nel registro: `ia_blocca` (con l'account, senza messaggio: non è stato salvato) e `ia_trattieni`, con motivo `ia_insulti|ia_spam|ia_dati_bambino|ia_rischio|ia_caso_delicato|ia_dubbio|ia_non_disponibile|ia_richiesta_persona` e `adattatore` (quale IA ha deciso). Mai il testo. Una persona decide sui trattenuti con "Approva e pubblica", "Tieni nascosto" (azione `nascondi`) o le altre azioni.

**Allerte P0.** Lista A → `lista_a`, P0 dell'IA senza Lista A → `ia_p0`; tutte e due a `REPERIBILI_EMAIL` (il Titolare o il socio), **subito** e poi con i richiami dei 30 e 60 minuti come prima. I canali sono astratti (`piazza/src/canali-avviso.js`, `CANALI_AVVISO`): in locale email finta in `piazza/var/posta` più una riga nel log; un'allerta conta come partita solo se almeno un canale che raggiunge una persona ce l'ha fatta. L'avviso contiene solo il tipo e il link alla coda.

**Ritrovo (R-8, LUC-199).** `GET /piazza/ritrovi` risponde anche `fermo: true|false`: fermo con la Piazza in modalità protetta o in sola lettura, o con un "IA ferma" nell'ultima ora (`docs/app-genitori-community.md` §1.3). L'app non mostra un ritrovo fermo non ancora iniziato; uno in corso dice "Il ritrovo di oggi finisce qui". Il reperibile presente lo controlla chi crea il ritrovo. Da fare (Luca): chiudere da sola la discussione del ritrovo in corso quando l'IA si ferma.

**Orari.** La moderazione è h24: `GET /piazza/presenza` risponde sempre `in_turno:true` (il campo resta per le app già installate). Il numero dei connessi resta nascosto dalle 22 alle 8 (CO1, LUC-113): non riguarda la moderazione ma il non far credere che "qualcuno c'è".

**Non ancora fatto** (regolamento 1.3 di Sara, LUC-195; da pianificare): quando l'IA torna, ripassare dall'IA i messaggi fermi in ordine di arrivo (§8 A); allerta al reperibile dopo 15 minuti di IA ferma e promemoria a 24 ore per i trattenuti non letti (§9.4, §9.7); posizione del dato da togliere ("Parte da togliere", §9.3); controllo del nome visibile con l'IA (in attesa di Elena, `privacy-inventario.md` §11.1); regola dei 5 blocchi in un giorno (§3.3, proposta); avviso al genitore quando il messaggio trattenuto esce. App genitori: Matteo (LUC-199).

## Richiesta di colloquio (Spazio psicologia, Y4)

Deciso da Alessandro su LUC-1 (commento su LUC-28, 2 dicembre 2026): la richiesta passa da questo backend.

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `POST /colloqui` | `{"nome","email","fascia_oraria":"mattina\|pomeriggio\|sera\|indifferente","consensi":{"informativa":"<versione>","contatto":true}}` | 201 `{}`. Il backend inoltra la richiesta al professionista via email (in locale: finto invio in `piazza/var/posta`), manda una conferma al genitore e registra invio e risposta per misurare i tempi. Nessuna sessione richiesta. Limite: 3 richieste all'ora per IP (429 `troppe_richieste`) |
| `GET /colloqui/risposta?token=…` | — | Link "Ho risposto" nell'email al professionista: registra la risposta e chiude la richiesta. 303 verso `/#psicologia/risposta-registrata` (o `/#psicologia/link-non-valido`). `HEAD` non lo consuma |

Solo questi campi: **nessun campo libero** e nessun dato sul bambino o sulla diagnosi. Un campo in più → 422 `dati_non_validi`; consensi mancanti o versione dell'informativa diversa da `versione.informativa.colloquio` → 422 `consenso_mancante`; il nome non può contenere numeri, email o link. Senza professionista configurato (`COLLOQUI_EMAIL`) → 503 `colloqui_chiusi` e il sito chiude il modulo; se l'email al professionista non parte → 503 `invio_non_riuscito` e la richiesta non resta salvata. La richiesta si cancella in automatico 30 giorni dopo la chiusura, e comunque entro 90 giorni. Il report mensile dei moderatori riporta solo i numeri (ricevute, con risposta, minuti medi di risposta).

Stato (2 dicembre 2026): **implementato** (LUC-31). Finché `dati/professionisti.json` è vuoto il sito tiene il modulo chiuso.

## Professionisti (dato statico, non API)

`dati/professionisti.json` è un elenco letto dal sito. Si compila **solo con professionisti reali e verificati** (Y5): niente segnaposto. Campi:

```json
[{"nome":"Dott.ssa …","titolo":"Psicologa","ordine":"Ordine degli Psicologi della Lombardia",
  "albo":"12345","regione":"Lombardia","verifica":"https://… (pagina dell'Ordine)",
  "dsa":"Formazione ed esperienza con bambini con DSA (testo breve approvato da Elena)"}]
```

I testi fissi della scheda (per esempio "Iscritta all'Albo n.") stanno in `testi/it.json`. Il nome, il numero e la regione sono dati.

**Aggiornamento LUC-120.** Lo stesso file alimenta anche "Trova un professionista" (F5). `verifica` diventa obbligatorio; nuovi campi facoltativi `cognome`, `citta`, `modalita`, `contatto`; il blocco "Chi vi risponde" e il modulo di colloquio usano solo le schede con `colloquio: true`. Formato completo in `dati/README.md`.

## Note del backend (LUC-28)

Implementato in `piazza/` (vedi `piazza/README.md`). Rispetto alle tabelle sopra il backend aggiunge:

- **`GET /sessione`**: `genitore.stato` = `attivo|sospeso` (sospeso legge ma non scrive).
- **`GET /accesso/verifica`**: con un account dello staff porta a `/moderazione/` (serve poi il secondo fattore). Le richieste `HEAD` (anteprime dei link nei programmi di posta) non consumano il link. Se qualche programma di posta "apre" i link da solo con `GET` e li consuma, il genitore vede `link-scaduto`: da tenere d'occhio nella prova chiusa; la soluzione sarebbe una pagina di conferma con un pulsante.
- **Risposte con citazione:** `POST /piazza/discussioni/:id/risposte` accetta anche `"cita":"<id>"` (facoltativo). Il messaggio ha allora `"cita":{"id","testo","autore"}`; se il messaggio citato è nascosto `testo` è `null`, se è stato cancellato il campo `cita` sparisce.
- **Discussione cancellata con risposte di altri:** resta come segnaposto `{"stato":"cancellato","titolo":null,"testo":null,"autore":null}` finché ci sono risposte. Il sito dovrebbe mostrare "Messaggio cancellato dall'autore".
- **Altri codici di errore:** `troppe_richieste` (429, troppe richieste di link dallo stesso IP), `gia_segnalato` (409), `revisione_non_ammessa` (409). Testi in `piazza.errore.*`.
- **Account:** `GET /account/messaggi` → `{"messaggi":[{"id","modello","testo","creato_il","letto_il","registro","revisione"}]}` (unico canale privato, solo dal team al genitore: modelli M1-M4, messaggi dello Psicologo, rimozioni, sospensioni, cambio del nome, esiti di segnalazioni e revisioni, e dalla LUC-207 `uscito`: "Il tuo messaggio è uscito nella Piazza." quando una persona del team pubblica un messaggio trattenuto, regolamento §9.4). `registro` è l'id del provvedimento a cui il messaggio si riferisce (o `null`); `revisione` è `null` (non si può chiedere) · `"possibile"` · `"chiesta"` · `"confermato"` · `"annullato"`. Con `"possibile"` il sito mostra il pulsante che manda `POST /account/revisioni` `{"registro":"<id>"}` → 201 (409 `revisione_non_ammessa` se già chiesta o livello sotto 3). Si chiede per rimozioni (livello 3, dal moderatore con "nascondi" e livello 3), sospensioni ed esclusioni (LUC-8 §3.3); l'esclusione chiude l'accesso, quindi lì vale la risposta all'email.

### Moderazione (solo staff, con secondo fattore)

Tutte le chiamate richiedono la sessione di un membro del team e, dopo l'accesso, `POST /moderazione/secondo-fattore` `{"codice":"123456"}` (TOTP). Senza ruolo: 403 `vietato`; senza secondo fattore: 401 `secondo_fattore`. Accesso nella tabella: **staff** = moderatore o admin; **team** = staff + Psicologo; **admin** = solo amministratore. Lo Psicologo vede in coda solo i casi che un moderatore gli ha passato. I motivi sono **codici fissi** (`regola_1`…`regola_8`, `rischio_p0`, `caso_delicato`, `account_di_minore`, `recidiva`, `spam_organizzato`, `nessuna_violazione`, `verificato_ok`): mai testo libero nel registro.

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `GET /moderazione/coda` (team) | — | `{"coda":[{"messaggio_id","priorita":"P0\|D\|R\|P1\|P2\|P3","minuti_trascorsi","presa_da","passata_psicologo","allerte":[{"tipo","inviata_il","confermata_il"}],"messaggio":{…,"chiusa","fissata","scritto_da"},"segnalazioni":[…]}]}`, in ordine di priorità (P0, D, R, P1, P2, P3) e di attesa. "R · In revisione" = primi messaggi di un nuovo account e modalità protetta. Con `contenuto_forte:true` titolo e testo sono `null` |
| `GET /moderazione/messaggi/:id` (team) | — | messaggio completo (il "clic" per aprire i contenuti forti). Lo Psicologo solo sui casi passati |
| `POST /moderazione/messaggi/:id/prendi` (staff) | — | 204, "Prendo io": presa in carico, ferma i richiami dei P0 e conferma la lettura delle allerte del messaggio |
| `POST /moderazione/messaggi/:id/passa` (staff) | — | 204, passa il caso allo Specialista (email senza testo a `SPECIALISTI_EMAIL`) |
| `POST /moderazione/messaggi/:id/azione` | `{"azione":"nascondi\|ripristina\|approva\|modifica","motivo","livello":0-5,"testo"?,"titolo"?,"pubblica"?}` | `{"registro_id"}` |
| `POST /moderazione/messaggi/:id/chiudi` | `{"esito":"provvedimenti\|nessuna_violazione","motivo"?}` | 204; chi ha segnalato riceve l'esito generico |
| `POST /moderazione/account/:id/messaggio` | `{"modello":"M1\|M2\|M3\|M4","dato":"nome\|scuola\|…","motivo"}` | `{"testo"}` |
| `POST /moderazione/account/:id/sospendi` | `{"motivo","giorni":1-30}` | 204, email al genitore |
| `POST /moderazione/account/:id/escludi` | `{"motivo"}` | 204 |
| `POST /moderazione/account/:id/riattiva` | `{"motivo"?}` | 204 |
| `GET /moderazione/revisioni` | — | `{"revisioni":[…]}` |
| `POST /moderazione/revisioni/:id` | `{"esito":"confermato\|annullato"}` | 204; 403 `stessa_persona` se decide chi aveva deciso |
| `GET /moderazione/registro?da=&a=` | — | `{"registro":[…]}` |
| `GET /moderazione/report?mese=AAAA-MM` | — | solo numeri; dalla v1.1 anche `p0_non_presi_30_minuti`, `modalita_protetta_attivata` e `colloqui` (`ricevuti`, `con_risposta`, `minuti_medi_risposta`); dalla v1.3 `domande` (`ricevute`, `con_risposta`, `ore_medie_risposta`, `in_ritardo`, `in_ritardo_delicate`, `ore_medie_ritardo`), per le domande inviate nel mese, senza la Lista A; dalla v1.4 `moderazione_ia` (`[{"azione":"ia_blocca\|ia_trattieni","motivo","numero"}]`); dalla LUC-197 `bozze_ia` (`decisioni`: righe `{tipo, esito, spunta, n}`; `ia_ferma_risposte`) |

#### Moderazione v1.1 (LUC-29, LUC-31)

| Metodo e percorso | Accesso | Corpo | Risposta |
|---|---|---|---|
| `POST /moderazione/discussioni/:id/chiusura` | staff | `{"chiusa":true\|false,"motivo"?}` | 204. Chiusa: si legge, non si risponde (§2 5b). Chiude anche la richiesta dello Psicologo |
| `POST /moderazione/discussioni/:id/fissa` | staff | `{"fissata":true\|false}` | 204 (409 `non_pubblicato` se la discussione non è pubblicata) |
| `POST /moderazione/discussioni/:id/richiedi-chiusura` | team | — | 201. Lo Psicologo chiede la chiusura: entra in coda come D (`origine:"richiesta_chiusura"`); 409 `gia_chiusa` |
| `POST /moderazione/account/:id/nascondi-tutti` | staff | `{"motivo"?}` | `{"nascosti":n}` (§2 5c) |
| `POST /moderazione/account/:id/nome` | staff | `{"motivo"?}` | `{"nome":"Genitore 1234"}`: nome non adatto sostituito, il genitore riceve un messaggio e può sceglierne un altro |
| `POST /moderazione/account/:id/scrivi` | Psicologo o admin | `{"testo","motivo"?}` | 201. Lo Psicologo scrive al genitore nel canale team → genitore, solo se ha un caso passato a lui |
| `GET /moderazione/piazza` | team | — | `{"modalita","solo_invito","staff":[{"id","nome","ruolo"}]}` |
| `POST /moderazione/modalita` | staff | `{"modalita":"normale\|protetta\|sola_lettura","lettore"?}` | `{"modalita","solo_invito"}`. `lettore` = chi legge i messaggi in revisione (id di un membro del team, di default chi attiva): va nel registro (regolamento §8) |
| `POST /moderazione/iscrizioni` | admin | `{"solo_invito":true\|false}` | `{"modalita","solo_invito"}`: prova chiusa e poi apertura a tutti, senza migrare dati (§2 5e) |
| `POST /moderazione/inviti` | admin | `{"usi":1-200,"giorni":1-90}` | 201 `{"id","codice":"ABCDE-FGHJK"}`. Il codice si vede solo qui: nel database resta l'hash |
| `GET /moderazione/inviti` | admin | — | `{"modalita","solo_invito","inviti":[{"id","usi","usi_max","scade_il","creato_il","creato_da"}]}` |
| `GET /moderazione/allerte` | team | — | `{"prova":{"creata_il","inviata_il","confermata_il","tentativi"}\|null,"prova_scaduta","non_partite":[…],"destinatari":{"reperibili","secondi_di_turno","responsabili","psicologi"}}`: la pagina mostra un avviso se una notifica non parte (§2 5f) |
| `POST /moderazione/allerte/prova` | staff | — | come sopra, dopo una prova subito |
| `GET /moderazione/avvisi` | team | — | `{"p0":[{"messaggio_id"\|"feedback_id"\|"domanda_id","dal","minuti_trascorsi"}],"trattenuti":3,"ia_ferma":0,"moderazione_ia":"finta"}`: P0 aperti che nessuno ha ancora preso (spariscono con "Prendo io"), numero dei messaggi in revisione e di quelli fermi perché l'IA non ha risposto. Solo id e tempi. La pagina dei moderatori lo chiede ogni 30 secondi e mostra l'avviso in alto, con il numero dei P0 anche nel titolo della scheda del browser (v1.4) |
| `GET /moderazione/liste` | team | — | `{"versione","lista_a":[…],"lista_b":[…]}` |
| `POST /moderazione/liste` | Psicologo o admin | `{"lista_a":[…],"lista_b":[…]}` | le liste nuove, attive subito. 422 `voce_non_valida`: solo lettere minuscole, spazi, apostrofo e `*` (almeno 3 lettere prima); la Lista A non può restare vuota |
| `GET /allerte/conferma?token=…` | pubblico | — | Link "Ho letto" nell'email dell'allerta: 303 verso `<URL_CODA>#allerta-letta` (o `#allerta-non-valida`) |

**Allerte** (§2 5, 5a, 5f). Lista A, P0 della moderazione IA (`ia_p0`, v1.4) e motivo 5 → `REPERIBILI_EMAIL`. P0 senza "Prendo io" dopo 30 minuti → `SECONDI_TURNO_EMAIL` e `RESPONSABILI_EMAIL`, con una riga `p0_non_preso` nel registro; dopo 60 minuti di nuovo `RESPONSABILI_EMAIL`. Prova giornaliera → tutti e tre. Ogni email ha il link di conferma di lettura e mai il testo del messaggio. Il server controlla i P0 ogni minuto, ritenta le allerte non partite ogni 30 secondi e fa la prova una volta al giorno. Senza destinatari configurati un'allerta conta come **non partita** e la pagina dei moderatori lo dice.

## App genitori (v1.2, LUC-119)

**Solo in locale** finché il Titolare non approva il fornitore (D1). Stesso account e stessa sessione della Piazza. Il passaggio cifrato del riepilogo ha un contratto a parte: `docs/legame-api.md`.

### Accesso dall'app installata

Su iPhone la PWA installata non condivide i cookie con Safari: il link dell'email aprirebbe il sito, non l'app. Per questo:

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `POST /iscrizione`, `POST /accesso` | come sopra, più `"app":"genitori"` facoltativo | 202. Con `app:"genitori"` il link porta a `/genitori/#oggi/benvenuto`. Ogni email ha anche un **codice di 6 cifre** |
| `POST /accesso/codice` | `{"email","codice":"123456"}` | 200 `{"genitore":{…}}` con il cookie di sessione. Vale quanto il link (20 minuti) e una volta sola; dopo **5** tentativi sbagliati i codici in attesa per quell'email non valgono più (il link sì: chi conosce un'email non può bloccare l'accesso). 422 `codice_accesso_errato` |

### Piazza dal vivo (§1, CO1-CO7)

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `GET /piazza/presenza` | — | `{"numero":12\|null,"in_turno":true,"modalita":"normale\|protetta\|sola_lettura"}`. `numero` è `null` sotto i 5 genitori connessi e dalle 22 alle 8 (CO1); il team non conta. Dalla v1.4 `in_turno` è sempre `true` (moderazione h24, LUC-196). Con `modalita` diversa da `normale` il sito mostra l'avviso di Reg. §8 |
| `POST /piazza/presenza` | — | come sopra. Il segnale che la pagina manda ogni 60 secondi mentre è aperta e **visibile**. Vale 90 secondi |
| `GET /piazza/eventi` | — | flusso **Server-Sent Events** (`text/event-stream`, `no-store`). Eventi: `stato` (come `GET /piazza/presenza`, ogni minuto e quando cambia la modalità), `discussione` e `risposta` con `{"id","discussione_id"}` quando un messaggio diventa **visibile a tutti**. Solo id: il testo il sito lo legge con `GET /piazza/discussioni/:id`. Un messaggio in revisione o trattenuto per la Lista A non genera eventi finché una persona non lo approva (CO3). Chi è connesso al flusso conta come presente. Al massimo 4 flussi per account |
| `GET /piazza/ritrovi` | — | `{"acceso":true\|false,"ritrovi":[{"id","discussione_id","titolo","inizio","fine","in_corso"}]}` |

**La presenza non si salva mai** (CO2): sta solo in memoria, non va nel database, nei log o nell'export. Il sito annuncia le risposte nuove con `aria-live="polite"` e un pulsante "Mostra 3 nuove risposte" (CO5, front-end).

**Ritrovo** (§1.3, CO7). È una discussione normale negli "Avvisi del Team", aperta dal team. Si accende solo con `RITROVO=1` (5 moderatori + 1 riserva, D3); spento → 503 `ritrovo_spento`.

| Metodo e percorso | Accesso | Corpo | Risposta |
|---|---|---|---|
| `POST /moderazione/ritrovi` | staff | `{"discussione","inizio","fine"}` (date ISO, al massimo 2 ore) | 201 `{"id"}`. La discussione resta chiusa fino all'inizio; il server la **apre e la chiude da solo** (controllo ogni minuto). 422 `non_del_team` se non è una discussione del team negli Avvisi |
| `DELETE /moderazione/ritrovi/:id` | staff | — | 204 |

Nella coda, durante il ritrovo, i messaggi "R" della sua discussione vengono **subito dopo i P0**, con `"ritrovo":"<id>"` e `"avviso_5_minuti":true` quando aspettano da 5 minuti o più. Stessa pubblicazione di sempre: primi 3 messaggi in revisione, Lista A trattenuta.

### Feedback dei genitori (§2.1, FB1-FB3, FB9)

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `POST /feedback` | `{"categoria":"giochi\|strumenti\|lu\|app_genitori\|piazza\|altro","valutazione":"mi_piace\|migliorare\|non_funziona","testo"?(max 500),"ricontatto"?:false,"versione"?:"1.2.0","sistema"?:"android\|ios\|desktop\|altro"}` | 201 `{"id","rischio":false}`. Con `rischio:true` (Lista A) il sito mostra **subito** il riquadro di Reg. §5.2 punto 0 e sotto "Il tuo messaggio è importante. Lo legge una persona del team e ti scrive." |
| `GET /feedback` | — | `{"feedback":[{"id","categoria","valutazione","testo","ricontatto","creato_il"}]}` ("I miei dati") |
| `DELETE /feedback/:id` | — | 204 (solo i propri, altrimenti 404) |

Stesso filtro della Piazza. **Lista A** → P0 nella coda dei moderatori, allerta al reperibile, stessi tempi e controllo dei 30 minuti; **Lista B** → coda D. In coda la voce ha `"messaggio_id":null`, `"feedback_id"` e `"feedback":{"categoria","valutazione","ricontatto","creato_il","autore":{"id","nome"},"contenuto_forte","testo"}` (testo `null` se contenuto forte: si apre con `GET /moderazione/messaggi/<feedback_id>`). "Prendo io", "Passa allo Psicologo" e "Chiudi" accettano anche l'id del feedback. La risposta va **sempre in privato**, anche con `ricontatto:false` (FB9). Il feedback si cancella dopo 12 mesi.

| Metodo e percorso | Accesso | Risposta |
|---|---|---|
| `GET /moderazione/feedback?mese=AAAA-MM` | admin (Community Manager) | Vista del team prodotto: **senza** i feedback della Lista A o B; nomi, scuole, email, telefoni e link coperti con `[…]`; `email` solo se il genitore ha scelto "posso ricontattarti" |

### Pareri dei bambini sui giochi (§2.2, FB5-FB6)

Canale **separato** dal riepilogo e **anonimo**. L'app del bambino lo usa solo se un adulto lo ha attivato in "Per i grandi". Nessuna sessione, nessun token; CORS come il passaggio cifrato.

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `POST /pareri` | `{"settimana":"AAAA-MM-GG" (lunedì di una settimana già finita, al massimo 8 settimane fa),"fascia":"6-8\|9-11","conteggi":[{"attivita":"game:bdpq","domanda":"piaciuto\|facile","risposta":"si\|cosi\|no\|facile\|vabene\|difficile","numero":1-7}]}` | 201 `{}`. Il server **somma** i numeri e non conserva gli invii: nessun identificativo, nessun IP, nessuna ora. Niente testo libero |
| `GET /moderazione/pareri?da=AAAA-MM-GG` | admin | `{"pareri":[{"settimana","attivita","fascia","domanda","risposta","numero"}]}` |

### Guide e notizie (§3-§4, F4, BL, NL)

Pubbliche (le guide si leggono anche senza account, come nel sito). Un file JSON per contenuto in `dati/guide/` e `dati/notizie/` (`CARTELLA_DATI`), con `"lingua":"it"`: gli **stessi file** per il sito e per l'app. Il server scarta i file incompleti (li scrive nel log) e non mostra mai contenuti segnaposto.

| Metodo e percorso | Risposta |
|---|---|
| `GET /guide?tema=scuola-pdp\|compiti\|emozioni\|strumenti` | `{"guide":[{"id","titolo","in_breve","temi","autore","pubblicata","vecchia"}]}` dalla più recente |
| `GET /guide/:id` | `{"guida":{…}}` completa, senza il registro editoriale. 404 se non c'è, se è futura o se è ritirata |
| `GET /notizie?regione=&citta=` | `{"italia":[…],"regione":{"codice","accesa","notizie"}\|null,"citta":{…}\|null,"zone_accese":{"regioni":[…],"citta":[…]}}`. Regioni: i 20 codici (`lazio`, `emilia-romagna`, `valle-d-aosta`…); città: solo le **14 città metropolitane** (`roma`, `reggio-calabria`…). Una regione è accesa con almeno 2 notizie valide, una città con almeno 1: altrimenti `accesa:false` e il sito mostra il messaggio onesto con le notizie da tutta Italia (NL4) |

**Guida** (`dati/guide/<id>.it.json`): `id` (minuscole e trattini), `lingua`, `titolo`, `in_breve` (3 frasi), `sezioni` (`[{"titolo","paragrafi":[…]}]`), `a_casa`, `quando_specialista`, `fonti` (`[{"titolo","url"?}]`), `temi`, `autore` (`{"team":true}` oppure `{"nome","titolo","albo","verifica":"https://…"}`), `rivisto_da` (**sempre** un professionista reale: `{"nome","titolo","albo","verifica"}`, BL1), `pubblicata`, `riletta`?, `prossima_revisione`, `conflitto`, `emotivo` (true = l'app mostra in fondo i numeri dalla costante unica), `registro` (`{"linguaggio","scientifica","controllo"}` con `{"chi","data"}`, BL3). Dopo 12 mesi dalla pubblicazione o dall'ultima rilettura `vecchia:true` (avviso "alcune informazioni potrebbero essere cambiate"); dopo 18 mesi la guida si toglie da sola.

**Notizia** (`dati/notizie/<id>.it.json`): `id`, `lingua`, `zona` (`italia`, una regione o una città), `titolo`, `testo`, `fonte` (`{"nome","url":"https://…"}`), `data`, `scadenza` (dopo sparisce da sola, NL3), `controllata` (`{"chi","data"}`: la seconda persona, D7).

### Candidature dei professionisti (PR2, PR3, PR5)

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `POST /candidature` | `{"nome","professione","albo","regione","email","messaggio"?,"consensi":{"informativa":"<versione.informativa.candidatura>","regole":"<versione.regole.professionisti>"}}` | 201 `{}`. Email al team (`CANDIDATURE_EMAIL`) e **conferma** a chi si candida. Al massimo i 6 campi: un campo in più → 422. `professione` tra quelle ammesse (`PROFESSIONI_AMMESSE`; senza decisione D2 solo quelle con Albo: `psicologo`, `psicoterapeuta`, `logopedista`, `tnpee`, `neuropsichiatra_infantile`), altrimenti 422 `professione_non_ammessa`. Messaggio con telefoni, email, link o nomi → 422 `messaggio_con_dati` (mai dati di pazienti). 3 l'ora per IP. Senza destinatario → 503 `candidature_chiuse` |
| `GET /moderazione/candidature` (admin) | — | `{"candidature":[…]}` |
| `POST /moderazione/candidature/:id` (admin) | `{"stato"?:"nuova\|in_verifica\|accettata\|respinta\|ritirata","verifica_albo"?,"verifica_identita"?,"accordo_firmato"?}` | la candidatura aggiornata. `accettata` solo con tutte e tre le verifiche, altrimenti 409 `verifica_incompleta`. Nessuno compare nel sito prima: la scheda in `dati/professionisti.json` la scrive una persona |

### Notifiche (AG6, §3.6, §4.2-§4.4)

Tutto **spento** di default. Limiti comuni a tutti i canali: al massimo **1 al giorno e 3 a settimana**, mai **tra le 21 e le 8**. Testi generici, mai sul figlio o sulla salute. **Nessuna notifica sull'attività del bambino** (il server non la conosce) e mai sul dispositivo del bambino.

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `GET /notifiche` | — | `{"preferenze":{"regione_notizie","citta_notizie","canale_app","canale_email","canale_push","temi":[…],"notizie"},"push":{"disponibili":false,"chiave":null,"iscrizioni":0}}` |
| `POST /notifiche` | solo i campi da cambiare | come sopra. Regione e città facoltative e separate dalla regione della Piazza: **nessun altro genitore le vede** (NL2); la città deve stare nella sua regione. `canale_push:true` con le push spente → 403 `push_spente`. Spegnere le push cancella le iscrizioni |
| `POST /notifiche/push` | `{"endpoint","keys":{"p256dh","auth"}}` (da `PushSubscription.toJSON()`) | 201. Solo servizi push dei browser (Google, Mozilla, Apple, Microsoft). Push spente → 503 `push_spente`. L'app chiede il permesso del telefono **solo** quando il genitore attiva le push |
| `DELETE /notifiche/push` | — | 204 |
| `GET /notifiche/disattiva?token=…` | — | link "non mandarmi più email" (in un tocco, vale l'ultimo ricevuto): 303 verso `/#genitori/email-disattivate` (o `/#genitori/link-scaduto`) |

- **Nell'app:** il pallino su "Guide" lo calcola l'app confrontando `GET /guide` con l'ultima volta che il genitore le ha aperte (salvata sul telefono).
- **Email settimanale:** una volta a settimana (`GIORNO_EMAIL_SETTIMANALE`, di default sabato), solo se ci sono guide dei temi scelti o notizie della zona scelta. Con il fornitore SMTP UE dopo D1 (Brevo); in locale finisce in `piazza/var/posta`.
- **Push (R-16): spente** finché il legale non dà parere positivo (`PUSH_ATTIVE=1` e `VAPID_CHIAVE` da `npm run vapid`). Le push partono **senza contenuto**: il service worker mostra un testo generico dei file `testi/` ("C'è una novità su Lucciola") e carica il resto solo quando il genitore apre l'app. Ai servizi push dei browser non arriva né il titolo né l'indirizzo.

### Export e cancellazione (AG9)

`GET /account/dati` contiene anche `feedback`, `preferenze` e `iscrizioni_push`. `DELETE /account` cancella anche feedback, preferenze, iscrizioni push e limiti delle notifiche. I pacchetti in attesa del riepilogo li cancella l'app genitori con `DELETE /legame/:pid` prima di cancellare l'account (`docs/legame-api.md`). Il riepilogo del bambino **non** è nell'export: il server non lo ha mai avuto in chiaro.

### Domande allo specialista (LUC-159 §A, LUC-163, LUC-197; prima "Domande allo psicologo")

Extra di **Lucciola Famiglia**. Domanda breve e non urgente; risponde per iscritto uno **specialista** iscritto all'Albo (psicologo, logopedista, TNPEE o neuropsichiatra infantile), spesso partendo da una bozza dell'IA che approva e firma (sotto). Non è terapia né diagnosi: i limiti, il rimando per le urgenze e l'avviso "non scrivere dati che identificano tuo figlio" li mostra l'app **prima** dell'invio (testi in `testi/genitori-app.it.json`, LUC-164). La domanda è dell'account del genitore, **mai** del bambino.

**Interruttori** (lato server): `DOMANDE_SPECIALISTA` (il vecchio `DOMANDE_PSICOLOGO` vale ancora; spento in produzione finché lo specialista D3(a) non è nominato; acceso con `npm run dev`) e `FAMIGLIA_PLUS` (attivo per tutti nella prova). Se uno dei due è spento: `POST /domande` e le rotte `/specialista/domande*` → 503 `non_disponibile`. Leggere, cancellare e cambiare il consenso restano **sempre** possibili: sono diritti del genitore sui suoi dati.

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `GET /domande/stato` | — | `{"disponibile":true,"famiglia_plus":true,"limite":2,"usate":0,"rimaste":2,"rinnovo":"2027-01-01","specialista":{"nome","professione"}|null}`. `specialista` (LUC-207): chi risponde, solo se lo specialista attivo con l'Albo è uno; l'app lo scrive nella prima riga di "Prima di scrivere" (`genitori.app.domande.limiti.chi`, più `.limiti.chi.orientamento` con logopedista o TNPEE). Con `null` resta la frase generica. Con `disponibile:false` l'app nasconde la funzione (`usate`, `rimaste` a 0, `rinnovo` `null`) |
| `POST /domande` | `{"testo"(1-1000),"consenso_faq"?:false}` | 201 `{"id","stato":"in_attesa\|urgente","rischio":false}`. Con `rischio:true` (Lista A) l'app mostra **subito** il riquadro di urgenza con i numeri della costante unica (G8): la domanda va ai moderatori (via P0), **non** allo specialista. Errori: 422 `domanda_con_dati` con `"dati":["nome","email","telefono","link"]` (togliere i dati che identificano il figlio); 429 `limite_domande` con `"limite":2,"rinnovo":"AAAA-MM-01"`; 503 `non_disponibile` |
| `GET /domande` | — | `{"domande":[{"id","testo","stato":"in_attesa\|presa\|risposta\|rifiutata\|urgente","risposta","risposta_il","risposta_da":"<firma, o nome visibile per le risposte di prima>","risposta_firma":"<nome · albo>","risposta_professione":"psicologo|logopedista|tnpee|npi","bozza_ia":false,"invito_psicologo":false,"motivo_rifiuto","consenso_faq","creata_il","letta_il","scade_il","in_ritardo"}]}`, dalla più recente. `bozza_ia:true` → sotto la risposta la riga di trasparenza `piazza.bozze.trasparenza`; la bozza in sé il genitore **non** la vede mai. `in_ritardo:true` → l'app mostra `genitori.app.domande.ritardo` finché la risposta non arriva, poi `genitori.app.domande.ritardo.risposta` |
| `GET /domande/:id` | — | `{"domanda":{…}}`. Se c'è una risposta (o un rifiuto) la segna come letta. 404 se non è del genitore |
| `DELETE /domande/:id` | — | 204. Cancella domanda **e** risposta. Il posto del mese non torna |
| `POST /domande/:id/consenso` | `{"consenso_faq":true\|false}` | 200 `{"consenso_faq","consenso_faq_il"}`. Consenso **separato** al riuso come domanda frequente anonima: spento di default, revocabile |

- **Limite:** `DOMANDE_AL_MESE` (2) per account e per mese di calendario (ora italiana), si rinnova il 1° del mese. Una domanda **rifiutata** non conta. Una domanda della **Lista A** passa sempre, anche oltre il limite o con dati identificativi: la sicurezza viene prima.
- **Filtro:** lo stesso della Piazza. Dati identificativi → 422; **Lista A** → `stato:"urgente"`, P0 nella coda dei moderatori con allerta al reperibile e controllo dei 30 minuti (come i feedback: in coda `"domanda_id"` e `"domanda":{"creato_il","autore":{"id","nome"},"contenuto_forte","testo":null}`; "Prendo io", "Passa allo Specialista", "Chiudi" e `GET /moderazione/messaggi/:id` accettano l'id della domanda; la risposta al genitore va in privato con `POST /moderazione/account/:id/scrivi`); **Lista B** → `caso_delicato:true` nella coda dello specialista, **senza** bozza IA.
- **Tempo di risposta** (Titolare, 8 dic; `docs/domande-psicologo.md` §2): `scade_il` = invio + 72 ore di calendario (`ORE_RISPOSTA_DOMANDE`), + 24 ore per la Lista B (`ORE_RISPOSTA_DELICATE`); si fissa all'invio. Nessuna scadenza per la Lista A. Alla scadenza senza risposta (o rifiuto) la domanda è **in ritardo**: non conta più nel limite del mese (il posto torna una volta sola, alla prima lettura dopo la scadenza) e lo specialista può comunque rispondere; resta `in_ritardo:true` anche dopo la risposta.
- **Promemoria e sostituto** (LUC-181): ogni 10 minuti il server controlla le domande senza risposta. Dopo `ORE_PROMEMORIA` (48) ore un promemoria a `SPECIALISTI_EMAIL` (vecchio nome: `PSICOLOGI_EMAIL`); dopo `ORE_SOSTITUTO` (60) la domanda passa anche al sostituto, con email a `SOSTITUTI_SPECIALISTA_EMAIL` (vecchio nome: `SOSTITUTI_PSICOLOGO_EMAIL`) (se non c'è un sostituto, alla persona reperibile di `REPERIBILI_EMAIL`) e `RESPONSABILI_EMAIL`. Le delicate nella stessa proporzione delle loro 24 ore (16 e 20). Una volta sola per domanda, senza il testo della domanda, con il link a `/specialista/`; se l'email non parte si riprova al controllo dopo. Una risposta arrivata dopo la scadenza (`stato:"risposta"`, `in_ritardo:true`): l'app mostra `genitori.app.domande.ritardo.risposta`.
- **Conservazione:** 12 mesi (`CONSERVAZIONE_DOMANDE_MESI`), **provvisorio** finché Elena non dà le regole definitive (LUC-160). Le domande sono nell'export (`domande_specialista`, con firma e `bozza_ia`) e si cancellano con l'account.

**Coda dello specialista** (accesso **specialista**: solo il ruolo `specialista`, con secondo fattore; moderatori e amministratori → 403). Pagina `/specialista/` (il vecchio `/psicologo/` rimanda lì). Lo specialista **non vede chi ha scritto**.

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `GET /specialista/domande` | — | `{"domande":[{"id","testo","stato":"in_attesa\|presa","caso_delicato","tema_emotivo","bozza":{"id","testo","testo_ia","modello","modificata_il"}\|null,"consenso_faq","creata_il","presa_il","presa_da","ore_attesa","scade_il","in_ritardo","al_sostituto","minuti_alla_scadenza"}]}`: prima i casi delicati, poi per scadenza. `al_sostituto:true` → "Passata anche al sostituto o alla persona reperibile". `minuti_alla_scadenza` ≤ 0 = in ritardo. Le domande della Lista A non ci sono |
| `GET /specialista/domande/:id` | — | `{"domanda":{…,"risposta","risposta_il","motivo_rifiuto"}}` |
| `POST /specialista/domande/:id/prendi` | — | 204, "La prendo io" |
| `POST /specialista/domande/:id/risposta` | `{"testo"(1-4000)}` | 204. Risposta a mano: chiude la bozza aperta (`motivo_rifiuto:"superata"`), `bozza_ia:false`. 403 `albo_mancante` se l'account non ha l'Albo. 409 `domanda_chiusa` se ha già una risposta o è rifiutata |
| `POST /specialista/domande/:id/rifiuta` | `{"motivo":"fuori_ambito\|serve_specialista\|serve_urgenza\|dati_identificativi\|ripetuta"}` | 204. Solo codici: il genitore vede il testo dell'app (`motivo_rifiuto`) |

| `POST /specialista/domande/:id/bozza` | — | 201 `{"bozza":{…}}`: nuova bozza IA. 409 `bozza_aperta` (ce n'è già una), 409 `bozza_non_ammessa` (caso delicato), 503 `ia_non_disponibile`, 503 `ia_ferma` |

**Bozze IA** (LUC-197, accesso **specialista**). Adattatore neutro `piazza/src/ia.js`: oggi solo la finta IA locale (`IA=finta`, predefinita) o nessuna (`IA=spenta`); qualsiasi altro valore ferma l'avvio. **Niente esce senza approvazione:** la risposta arriva al genitore solo con `approva`, i contenuti si esportano solo approvati. Firma = nome visibile, professione e albo dell'account, copiati all'approvazione. **Senza Albo niente firma** (LUC-204): approvazione e risposta a mano → 403 `albo_mancante`; il database non accetta uno specialista senza Albo (migrazione 011). Regola 2 di Elena: se la domanda ha `tema_emotivo` e risponde un logopedista o un TNPEE, il server aggiunge `genitori.app.domande.competenza` alla risposta (`invito_psicologo:true`). Le bozze delle risposte si **cancellano** alla decisione; resta `bozza_ia_registro` senza testo. Regole: `docs/bozze-ia-specialista.md`, codice: `docs/domande-psicologo.md` §4.7.

| Metodo e percorso | Corpo | Risposta |
|---|---|---|
| `GET /specialista/bozze` | — | `{"bozze":[…],"ia_ferma_risposte":false}`: guide, articoli e notizie da rivedere, poi le ultime 50 decise. Le bozze delle risposte sono nella coda delle domande |
| `POST /specialista/bozze` | `{"tipo":"guida\|articolo\|notizia","argomento"(1-300)}` | 201 `{"bozza":{"id","tipo","argomento","titolo","testo","testo_ia","modello","stato":"da_rivedere",…}}`. 503 `ia_non_disponibile` |
| `GET /specialista/bozze/:id` | — | `{"bozza":{…,"firma_nome","firma_professione","firma_albo","decisa_il","motivo_rifiuto"}}` |
| `POST /specialista/bozze/:id` | `{"testo","titolo"?}` (risposta: solo `testo`, 1-4000; contenuti: fino a 20000) | 200, bozza corretta, ancora `da_rivedere`. `testo_ia` non cambia. 409 `bozza_chiusa` |
| `POST /specialista/bozze/:id/approva` | `{"controlli":["promesse","sicurezza","vero","competenza","tono","privacy","neutralita","firma"],"testo"?,"titolo"?}` (tutte le 8 spunte; testo e titolo = ultime correzioni) | 200 `{"bozza":{…,"stato":"approvata",firma},"esito":"approvata\|corretta\|riscritta"}`. Per una risposta: `{"bozza":null,"esito"}`, la domanda passa a `risposta` con `bozza_ia:true` e la bozza si cancella. 422 `controlli_mancanti`, 403 `albo_mancante` (account senza Albo). 409 `bozza_chiusa`, 409 `domanda_chiusa`, 503 `non_disponibile` (domande spente) |
| `POST /specialista/bozze/:id/rifiuta` | `{"motivo":"<la spunta che non passa>"}` | 200, `esito:"rifiutata"`. Per una risposta la bozza si cancella e la domanda resta in coda. Rifiuti per `promesse` o `sicurezza` oltre 1 su 10 → stop dell'IA per le risposte |
| `POST /moderazione/ia/riattiva` (admin) | — | 200 `{"ia_ferma_risposte":false}`: riaccende le bozze delle risposte dopo lo stop. Con l'IA ferma, `POST /specialista/domande/:id/bozza` → 503 `ia_ferma` |
| `GET /specialista/bozze/:id/esporta` | — | `{"file":{…}}`: il JSON di partenza per `dati/guide` o `dati/notizie`, con `"ia":{"bozza":true,"modello","approvata_il","rivista_da":{"nome","professione","albo"}}`. 409 `non_approvata`. Il file si completa (fonti, registro, date) prima di pubblicarlo: `contenuti.js` scarta un contenuto con `ia` senza approvazione |

Account di prova **solo in locale**: `npm run seed` (specialista logopedista, vedi `piazza/README.md`).

### Altri codici di errore (v1.2)

`codice_accesso_errato` (422), `non_disponibile` (503), `limite_domande` (429), `domanda_con_dati` (422), `push_spente` (403/503), `professione_non_ammessa`, `messaggio_con_dati` (422), `candidature_chiuse` (503), `invio_non_riuscito` (503); per lo staff `ritrovo_spento` (503), `non_del_team` (422), `verifica_incompleta` (409), `domanda_chiusa` (409). Codici del passaggio cifrato in `docs/legame-api.md`. Testi in `piazza.errore.*` e `mod.errore.*`.
