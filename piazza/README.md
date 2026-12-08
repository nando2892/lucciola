# Piazza genitori · backend minimo v1.2

Task: LUC-28 (v1.0), LUC-31 (v1.1: richiesta di colloquio e moderazione nuova), LUC-119 (v1.2: app genitori, **solo in locale** fino a D1) · Specifica: `docs/piazza-backend.md` · Contratto con il sito e l'app genitori: `docs/piazza-api.md`, passaggio cifrato: `docs/legame-api.md` · Moderazione: `docs/piazza-regolamento.md` (LUC-8).

Node.js (solo `node:http`, nessun framework) + PostgreSQL standard. Due sole dipendenze: `pg` (database) e `nodemailer` (SMTP). Nessun servizio proprietario, nessuno script di terze parti, nessuna chiamata a domini esterni.

```
piazza/
  db/            migrazioni SQL (schema = solo i campi di §3)
  config/        liste iniziali del filtro (Lista A, Lista B) e nomi propri comuni (pseudonimo)
  src/           server, logica, colloqui, filtro, sicurezza (token, TOTP), posta
  scripts/       migrazioni, pulizia, account staff, backup, ripristino
  test/          90 test automatici (node --test)
```

I testi (email, modelli M1-M4, motivi dei provvedimenti) stanno in `testi/it.json` insieme a quelli del sito (G8). L'API risponde **solo con codici** (`{"errore":"consenso_mancante"}`, `{"stato":"in_revisione","revisione":"dati"}`): le frasi per i genitori le mostra il sito.

## 1. Installazione in locale

Serve Node.js 20 o più recente. Due modi, entrambi senza account esterni.

**A · Senza installare PostgreSQL (PGlite, PostgreSQL in-process)**

```sh
cd piazza
npm install
npm run dev            # API su http://localhost:8787, dati in piazza/var/db
npm test               # 90 test
```

**B · Con PostgreSQL vero (Docker)**

```sh
cd piazza
docker compose up --build        # Postgres 16 + API su http://localhost:8787
# test contro il Postgres del compose:
TEST_DATABASE_URL=postgres://piazza:solo-per-sviluppo-locale@127.0.0.1:5432/piazza npm test
```

Ogni ambiente di prova lavora in uno schema suo: i test non toccano i dati dello sviluppo.

In locale le email **non partono**: finiscono in `piazza/var/posta/*.txt` (link di accesso, allerte, richieste di colloquio). Per entrare nella Piazza si apre il link scritto lì. `npm run dev` imposta indirizzi finti `…@localhost` per reperibile, secondo di turno, responsabile, Psicologo e professionista, così allerte e colloqui si vedono in quella cartella.

**Account dello staff** (moderatori e amministratori hanno sempre il secondo fattore TOTP):

```sh
npm run staff -- --email moderatrice@esempio.it --nome "Sara · Moderatrice" --ruolo moderatore
npm run staff -- --email specialista@esempio.it --nome "Anna Rossi" --ruolo specialista --professione psicologo --albo "Ordine degli Psicologi del Lazio n. 12345"
```

Ruoli: `moderatore`, `amministratore` (responsabile della moderazione: inviti, iscrizioni, liste) e `specialista` (prima `psicologo`, LUC-197; professione `psicologo`, `logopedista`, `tnpee` o `npi`, obbligatoria; vede solo i casi passati da un moderatore, scrive al genitore, chiede la chiusura di una discussione, cambia le liste del filtro, risponde alle Domande e approva con la sua firma le bozze IA). L'account ufficiale **"Team Lucciola"** (ruolo `team`, email `team@piazza.invalid`) si crea da solo la prima volta che qualcuno del team pubblica con `"firma":"team"`; non può entrare.

Lo script stampa un indirizzo `otpauth://` da aggiungere a un'app di autenticazione open source (FreeOTP, Aegis). Poi si entra con il link via email e si manda il codice a `POST /api/moderazione/secondo-fattore`.

### Variabili d'ambiente

| Variabile | Default | A cosa serve |
|---|---|---|
| `DATABASE_URL` | `pglite://./var/db` | `postgres://…` in produzione |
| `PORT` | `8787` | |
| `URL_SITO` | `http://localhost:8787` | base dei link nelle email (`/api/accesso/verifica?token=…`) |
| `URL_CODA` | `<URL_SITO>/moderazione/` | link nelle allerte; lo staff arriva qui dopo l'accesso |
| `COOKIE_SECURE` | `true` | `false` solo in locale senza HTTPS |
| `FIDATI_PROXY` | — | `1` se davanti c'è un reverse proxy che imposta `X-Forwarded-For` |
| `POSTA` | `file` | `file` (cartella) · `smtp` · `memoria` (test) |
| `SMTP_URL`, `POSTA_MITTENTE` | — | SMTP del fornitore UE approvato, es. `smtps://utente:password@smtp.esempio.eu:465` |
| `REPERIBILI_EMAIL` | — | uno o più indirizzi (separati da virgola) per le allerte P0 (Lista A, P0 trovato dalla moderazione IA, motivo 5): il Titolare o il socio reperibile (D3 b) |
| `CANALI_AVVISO` | `email,log` | canali delle allerte (`src/canali-avviso.js`): `email` raggiunge una persona, `log` scrive solo una riga senza dati. L'allerta conta come partita solo se almeno un canale che raggiunge una persona ce l'ha fatta |
| `MODERAZIONE_IA` | `finta` | moderazione prima della pubblicazione (LUC-196, `src/moderazione-ia/`): `finta` (regole e liste locali, per le prove) · `spenta` (nessuna IA: ogni messaggio resta trattenuto finché lo legge una persona). Il fornitore vero (UE, contratto GDPR) si aggiunge dopo la scelta del legale e del Titolare |
| `TIMEOUT_IA_MS` | `10000` | tempo massimo per la risposta dell'IA: oltre, il messaggio resta trattenuto |
| `SECONDI_TURNO_EMAIL` | — | allerta se nessuno preme "Prendo io" su un P0 entro 30 minuti |
| `RESPONSABILI_EMAIL` | — | responsabile della moderazione: P0 non preso a 30 e a 60 minuti |
| `SPECIALISTI_EMAIL` | — | avviso (senza testo) quando un moderatore passa un caso allo Specialista; promemoria delle Domande. Vecchio nome: `PSICOLOGI_EMAIL` |
| `MINUTI_P0_SECONDO`, `MINUTI_P0_RESPONSABILE` | `30`, `60` | soglie dei richiami dei P0 (regolamento §5.2) |
| `COLLOQUI_EMAIL` | — | professionista che riceve le richieste di colloquio; vuoto = modulo chiuso (503) |
| `CANDIDATURE_EMAIL` | — | chi riceve l'avviso delle candidature dei professionisti; vuoto = modulo chiuso (503) |
| `PROFESSIONI_AMMESSE` | `psicologo,logopedista,tnpee,npi` | professioni accettate nella candidatura (D2), come le `<option>` di `professionisti.html` |
| `MAX_MESSAGGI_ORA` | `10` | limite anti-spam per account |
| `PRIMI_MESSAGGI_IN_REVISIONE` | `3` | primi messaggi di un nuovo account letti prima dal team |
| `LINK_PSICOLOGIA` | `/#psicologia` | link nel modello M3 |
| `FILE_CANCELLAZIONI` | `./var/cancellazioni.log` | elenco degli UUID cancellati (e dei `legame:<pid>` scollegati), per il ripristino (§3) |
| `ORIGINI_APP` | `https://localhost,capacitor://localhost` | origini dell'app Android: CORS senza cookie solo per `/api/legame/*` e `/api/pareri` |
| `CARTELLA_DATI` | `../dati` | guide (`guide/*.json`) e notizie (`notizie/*.json`), gli stessi file del sito |
| `RITROVO` | spento | `1` solo con 5 moderatori + 1 riserva (D3) |
| `CANDIDATURE_EMAIL` | — | chi riceve le candidature dei professionisti; vuoto = modulo chiuso (503) |
| `PROFESSIONI_AMMESSE` | solo professioni con Albo | D2 (c) |
| `EMAIL_SETTIMANALE`, `GIORNO_EMAIL_SETTIMANALE` | attiva, `6` (sabato) | email settimanale di guide e notizie, solo a chi la sceglie |
| `PUSH_ATTIVE`, `VAPID_CHIAVE`, `VAPID_CONTATTO` | **spente** | web push: `1` solo dopo il parere positivo del legale (R-16); chiave da `npm run vapid` |
| `DOMANDE_SPECIALISTA` | **spento** (`npm run dev`: acceso) | Domande allo specialista (LUC-159, LUC-197): `1` solo quando lo specialista D3(a) è nominato. Il vecchio nome `DOMANDE_PSICOLOGO` vale ancora |
| `IA` | `finta` | bozze IA per lo specialista (LUC-197): `finta` (finta IA locale, senza rete) o `spenta`. Nessun fornitore e nessuna chiave in questa fase: un altro valore ferma l'avvio |
| `FAMIGLIA_PLUS` | attivo | extra di Lucciola Famiglia; nella prova attivo per tutti, `0` lo spegne |
| `DOMANDE_AL_MESE` | `2` | domande allo specialista al mese per famiglia |
| `ORE_RISPOSTA_DOMANDE`, `ORE_RISPOSTA_DELICATE` | `72`, `24` | tempo di risposta in ore dall'invio. **72 ore sono i 3 giorni promessi** al genitore ("Rispondiamo entro 3 giorni.", decisione del Titolare, 8 dic): se cambiate uno, cambiate anche il testo. Le delicate (Lista B) entro 24 ore |
| `ORE_PROMEMORIA` | `48` | ore senza risposta prima del promemoria agli specialisti (`SPECIALISTI_EMAIL`, vecchio nome `PSICOLOGI_EMAIL`), una volta per domanda. Per le delicate la stessa proporzione: 16 ore |
| `ORE_SOSTITUTO` | `60` | ore senza risposta prima che la domanda passi anche al sostituto: email a `SOSTITUTI_SPECIALISTA_EMAIL` (se è vuota, a `REPERIBILI_EMAIL`) e a `RESPONSABILI_EMAIL`. Per le delicate 20 ore |
| `SOSTITUTI_SPECIALISTA_EMAIL` | — | il sostituto dello specialista (vecchio nome `SOSTITUTI_PSICOLOGO_EMAIL`) (D3 a, Reg. §5.3). Le email di promemoria e sostituto non contengono il testo della domanda; se non partono, si riprova ogni 10 minuti |
| `CONSERVAZIONE_DOMANDE_MESI` | `12` | provvisorio, finché Elena non dà le regole (LUC-160) |

## 2. Come gira in produzione

Un solo processo Node dietro un reverse proxy HTTPS (Caddy o nginx) **sulla stessa origine del sito**: il proxy manda `/api/*` al backend e il resto ai file statici. Così il cookie resta `SameSite=Strict` e non serve CORS.

```sh
npm ci --omit=dev
npm run migra
node src/server.js
```

Il server ritenta ogni 30 secondi le allerte non partite, controlla ogni minuto i P0 senza "Prendo io", fa la prova delle allerte e la pulizia una volta al giorno. In più conviene un cron giornaliero per `npm run pulizia` e `scripts/backup.sh`.

## 3. Backup e ripristino

I backup sono **cifrati** (con [age](https://age-encryption.org), open source) e restano solo nell'infrastruttura UE approvata. Si tengono 30 giorni: così un account cancellato sparisce anche dai backup entro 30 giorni (§4).

**Backup** (ogni notte, da cron):

```sh
DATABASE_URL=postgres://… BACKUP_DESTINATARIO_AGE=age1… BACKUP_DIR=/backup/piazza scripts/backup.sh
```

La chiave privata age **non** sta sul server: la custodiscono il Titolare e una seconda persona.

**Ripristino:**

```sh
# 1. fermare il server
# 2. ripristinare (sostituisce il contenuto del database!)
DATABASE_URL=postgres://… FILE_CANCELLAZIONI=/percorso/cancellazioni.log \
  scripts/ripristino.sh /backup/piazza/piazza-AAAAMMGGTHHMMSSZ.dump.age /percorso/chiave-age.txt
# 3. riavviare il server
```

Lo script ripristina il dump e poi esegue `npm run riapplica-cancellazioni`: gli account cancellati **dopo** la data del backup vengono cancellati di nuovo, con i loro messaggi. Per questo `cancellazioni.log` (solo data e UUID, nessun altro dato) va tenuto **fuori** dal database e copiato a parte; le righe più vecchie di 31 giorni si possono togliere.

Prova del ripristino: da fare a ogni rilascio e almeno una volta prima del lancio sull'ambiente di prova.

## 4. Dati salvati (B2)

Ogni colonna corrisponde a una riga di `docs/piazza-backend.md` §3. Il test `test/schema.test.js` fallisce se compare una colonna non in elenco o un nome che ricorda dati del bambino.

| Tabella | Colonne | Riga di §3 | Conservazione |
|---|---|---|---|
| `account` | email | Email del genitore | finché l'account esiste |
| | nome_visibile, regione (`nord`/`centro`/`sud`, facoltativa) | Nome visibile, regione | finché l'account esiste |
| | ruolo, stato, sospeso_fino | moderazione (ruoli separati, §4) | finché l'account esiste |
| | totp_segreto (solo staff) | §4 secondo fattore dei moderatori | finché l'account esiste |
| `consenso` | tipo, versione, dato_il, revocato_il | Data e versione dei consensi | con l'account (*) |
| `link_accesso` | hash del token, email, dati dell'iscrizione in attesa | accesso con link | 20 minuti |
| `sessione` | hash del token, scadenza, secondo fattore fatto | unico cookie tecnico | 30 giorni genitori, 12 ore staff |
| `argomento` | id, ordine, solo_team ("Avvisi del Team") | lista fissa di Sara (regolamento §1.1) | — |
| `messaggio` | titolo, testo, stato, date, citazione, chiusa/fissata (§2 5b), chi del team ha scritto un messaggio firmato "Team Lucciola" | Discussioni e risposte | finché l'autore non le cancella |
| `segnalazione` | motivo, messaggio, data, chi segnala, nota facoltativa (LUC-8 §4.1), priorità, presa in carico, passata allo Psicologo, motivo della moderazione IA (codice) | Segnalazioni | 12 mesi |
| `registro` | azione, motivo (**codice fisso**, mai testo), livello, chi ha deciso, revisione, quale IA ha deciso (`adattatore`, per blocchi e trattenuti) | Registro moderazione | 24 mesi |
| `messaggio_privato` | modello M1-M4, Psicologo ed esiti, testo, provvedimento a cui si riferisce (per la revisione dal sito) | canale team → genitore (§2 Moderatore 2, Psicologo 1) | finché l'account esiste |
| `allerta` | tipo (Lista A, P0 della moderazione IA, motivo 5, P0 a 30/60 minuti, prova), messaggio, invio, hash del link di conferma, conferma di lettura | notifica al reperibile (§2 5, 5a, 5f) | 30 giorni |
| `impostazione` | modalità (normale, protetta, sola lettura), solo con invito, versione delle liste | §2 5d, 5e | — |
| `invito` | hash del codice, usi, scadenza, chi l'ha creato (nessun legame con gli account) | §2 5e prova chiusa | 30 giorni dopo la scadenza |
| `lista_filtro` | lista (A/B), voce | Liste A e B modificabili dal pannello (§2) | — |
| `colloquio` | nome, email, fascia oraria, versione dell'informativa, data del consenso, hash del link "Ho risposto", date di inoltro, conferma, risposta, chiusura | §7 richiesta di colloquio | 30 giorni dopo la chiusura, al massimo 90 |
| `log_tecnico` | IP, evento, data | Log tecnici | 30 giorni |
| `link_accesso` (v1.2) | hash del codice di 6 cifre, tentativi | accesso dall'app installata | 20 minuti |
| `legame` | pid, chiavi pubbliche, hash dei token e del codice breve, prova, scadenza dei 10 minuti, data dell'ultimo uso | §0.1 passaggio cifrato | 10 minuti / scollegamento / 90 giorni fermo |
| `pacchetto` | pid, contenuto cifrato (1 KB), data di arrivo | §0.1 | conferma del genitore, al massimo 14 giorni |
| `feedback` | account, categoria, valutazione, testo, ricontatto, versione, sistema, esito del filtro, data | feedback dei genitori | 12 mesi |
| `segnalazione`, `allerta` (v1.2) | `feedback_id` | feedback Lista A/B in coda | come sopra |
| `parere` | settimana, attività, fascia, domanda, risposta, numero | pareri anonimi dei bambini | 24 mesi |
| `preferenza` | regione e città per le notizie, canali, temi, notizie, hash del link di disattivazione | notizie e notifiche | con l'account |
| `iscrizione_push` | endpoint, chiavi, data | web push (spente) | con l'account |
| `invio_notifica` | account, canale, data | limiti 1/giorno, 3/settimana | 14 giorni |
| `candidatura` | 6 campi, informativa, data, stato, lista di controllo | candidature dei professionisti | 90 giorni dopo la chiusura, al massimo 12 mesi |
| `ritrovo` | discussione, inizio, fine, chi, apertura, chiusura | Ritrovo | 12 mesi |
| `domanda_psicologo` (LUC-163) | account del genitore (**mai** il bambino), testo (1000), stato, esito del filtro, presa in carico, risposta (4000) e chi l'ha scritta, motivo del rifiuto (**codice fisso**), lettura, consenso FAQ e data, data | Domande allo specialista | 12 mesi (`CONSERVAZIONE_DOMANDE_MESI`, provvisorio fino alle regole di Elena, LUC-160); cancellabile dal genitore; con l'account |
| `bozza_ia` (LUC-197) | tipo, domanda (per le risposte) o argomento, testo dell'IA e testo corretto, modello, stato, chi ha corretto e deciso, firma, motivo del rifiuto (codice) | coda delle bozze IA dello specialista | con la domanda (si cancella con lei); bozze di contenuti: provvisorio, regole da Elena |
| `domanda_mese` | account, mese, numero | limite di domande al mese | mese in corso e precedente |
| `segnalazione`, `allerta` (LUC-163) | `domanda_id` | domanda della Lista A nella via P0 | come sopra |

(*) §3 dice "durata dell'account + termine indicato dal legale": oggi i consensi si cancellano con l'account. Se il legale chiede di conservarli più a lungo, va deciso come (vedi §6).

**Non si salvano:** nome, età, scuola, foto o diagnosi del bambino; telefono del genitore; dati dell'app; cookie di profilazione; analytics. Il registro non contiene mai testo dei messaggi: il motivo è un codice dalla lista `MOTIVI_REGISTRO`, il dato dei modelli M1-M3 si sceglie da una lista fissa ("il nome", "la scuola"…), così un nome non può finirci per sbaglio.

## 5. Come funzionano filtro e moderazione

- **Filtro privacy** (LUC-8 §2.3): telefono, email, link, "scuola / maestra / istituto…" + nome con la maiuscola, "mia figlia / si chiama" + nome. Il sito avvisa prima dell'invio; se il genitore invia lo stesso il messaggio va **in revisione** (`revisione:"dati"`) e in coda P1.
- **Lista A** (LUC-8 §5.1): radici e tolleranza a un errore di battitura nelle parole lunghe ("sucidio", "volio morire"). Risposta `rischio:true` → il sito mostra subito il riquadro con 112, 19696, 114 e Telefono Amico; coda P0; email al reperibile nella stessa richiesta (ritentata ogni 30 secondi se fallisce). **Il messaggio resta in revisione** finché una persona non lo legge (regolamento §5.2, LUC-30). Se nessuno preme "Prendo io" entro 30 minuti parte l'allerta al secondo di turno e al responsabile, a 60 minuti di nuovo al responsabile.
- **Liste A e B** nel database: le cambia lo Psicologo (o un amministratore) dalla scheda "Liste del filtro", senza rilascio. Al primo avvio si caricano da `config/liste-filtro.json`.
- **Messaggi del team**: non passano dal filtro (le risposte ai P0 contengono parole della Lista A). Etichette "Team Lucciola", "Moderatore", "Psicologo"; firma "Team Lucciola" con `"firma":"team"`. In "Avvisi del Team" aprono discussioni solo loro.
- **Modalità protetta** (tutto in revisione, coda "R") e **sola lettura** (scrive solo il team, "Segnala" resta attivo): pulsante nella scheda "Piazza", con chi legge i messaggi nel registro. **Prova chiusa**: iscrizione solo con codice di invito (amministratore), poi apertura a tutti senza migrare dati.
- **Lista B**: coda "D · Caso delicato", per chi scrive non cambia nulla, nessuna notifica.
- **Anti-spam**: massimo 10 messaggi l'ora, primi 3 messaggi in revisione (coda "R · In revisione"), "Nascondi tutti i messaggi di questo account".
- **Segnalazioni**: motivi 1-5 → P1, P2, P2, P3, P0. Motivo 5 → email al reperibile. Due segnalazioni "dati di un bambino" di persone diverse → messaggio nascosto in automatico, revisione umana in coda.
- **Il filtro non blocca e non decide mai da solo**: al massimo manda in revisione; decide sempre una persona.
- **Coda moderatori** (pagina `/moderazione/`, file `moderazione/index.html` + `js/moderazione.js`; API `GET /api/moderazione/coda`): P0, D, R, P1, P2, P3 con minuti trascorsi e stato delle allerte; i messaggi della Lista A arrivano senza testo e si aprono solo con un clic (LUC-8 §5.5). "Passa allo Psicologo" per P0 e D. In testa alla pagina un avviso se una notifica non è partita o se la prova giornaliera manca.
- **Azioni**: nascondi, ripristina, approva, modifica (nota "modificato dal moderatore"), messaggio privato M1-M4, sospensione (con email), esclusione, riattivazione. Ogni azione finisce nel registro. Un moderatore non può agire su altri membri dello staff.
- **Revisione dei provvedimenti 3-5**: la chiede il genitore con il pulsante accanto al messaggio del team nel suo account (il messaggio porta l'id del provvedimento), la decide una persona diversa da chi ha deciso (403 `stessa_persona` altrimenti).
- **Candidatura dei professionisti** (`src/candidature.js`, PR2): solo nome, professione, Albo e numero, regione, email, messaggio facoltativo, più informativa e regole di §6.3 (con le loro versioni); ogni altro campo si rifiuta. Il messaggio con telefoni, email o altri dati personali si rifiuta (`messaggio_con_dati`): mai dati di pazienti. Avviso al team (`CANDIDATURE_EMAIL`) e conferma a chi si candida; in locale le email finiscono in `var/posta/`. 3 candidature l'ora per IP; cancellazione 90 giorni dopo la chiusura (al massimo 12 mesi).
- **Richiesta di colloquio** (`src/colloqui.js`): solo nome, email, fascia oraria e consensi; email al professionista (`COLLOQUI_EMAIL`) con il link "Ho risposto", conferma al genitore, tempi nel report mensile, 3 richieste l'ora per IP, cancellazione 30 giorni dopo la chiusura (al massimo 90).
- **Report mensile** (`GET /api/moderazione/report?mese=AAAA-MM`): solo numeri.

## 6. Criteri di accettazione B1-B9 (ambiente locale)

Verificati il 2 dicembre 2026 con `npm test`: **62/62 su PGlite e 62/62 su PostgreSQL 18.1 vero** (istanza locale separata, `TEST_DATABASE_URL`). v1.1: `test/colloqui.test.js`, `test/moderazione-v11.test.js`.

| | Criterio | Stato in locale | Prova |
|---|---|---|---|
| B1 | Funzioni di §2 con test per iscrizione, pubblicazione, segnalazione, nascondi dopo 2 P1, cancellazione account | ✅ | `test/flussi.test.js` |
| B2 | Solo i campi di §3 | ✅ | `test/schema.test.js`, tabella §4 qui sopra |
| B3 | Cancellazione: spariscono messaggi e citazioni; export completo | ✅ | `test/flussi.test.js` (B3) |
| B4 | Lista A → in revisione, risposta automatica e notifica al reperibile in meno di 1 minuto; senza "Prendo io" entro 30 minuti allerta al secondo di turno | ✅ in locale (email nella stessa richiesta, ritento a 30 s, controllo P0 ogni minuto) | `test/flussi.test.js` (B4), `test/moderazione-v11.test.js` (5a). Da riprovare con l'SMTP vero |
| B5 | Nessuna richiesta verso domini esterni | ✅ | `test/rete.test.js` (controllo del codice e delle connessioni aperte) |
| B6 | XSS, dati di altri utenti, moderazione senza ruolo | ✅ | `test/sicurezza.test.js` |
| B7 | Testi nel file dei testi | ✅ | `test/testi.test.js`, `node tools/testi.mjs controlla` |
| B8 | Istruzioni di installazione e ripristino nel repo | ✅ scritte (questo file) | riapplicazione delle cancellazioni testata (`test/ripristino.test.js`); `backup.sh`/`ripristino.sh` **non ancora eseguiti** qui (mancano `pg_dump` e `age` su questa macchina): prova da fare sull'ambiente di prova |
| B9 | 5a-5f, ruolo Psicologo, etichette del team | ✅ in locale (manca l'ambiente di prova) | `test/moderazione-v11.test.js`, `node tools/prova-piazza.mjs` |

## 6bis. App genitori (v1.2, LUC-119) in locale

Verificata il 7 dicembre 2026 con `npm test`: **90/90 su PGlite** (su questa macchina oggi non c'è un PostgreSQL vero: la prova con `TEST_DATABASE_URL` va rifatta). File: `test/legame.test.js` (passaggio cifrato con la libreria vera `js/legame.js`), `test/dal-vivo.test.js` (CO1-CO3, CO5, CO7), `test/app-genitori.test.js` (feedback, pareri, guide e notizie, candidature, notifiche, push, accesso con codice, due account, export e cancellazione).

| Criterio | Prova |
|---|---|
| §0.1: il server non legge il riepilogo, consegna dal giorno dopo, cancella alla conferma, 14 giorni, nessuna ora | `legame.test.js` |
| AG2, CO2: solo i dati di §3, nessuna presenza salvata, nessuna ora nel passaggio | `schema.test.js`, `dal-vivo.test.js` |
| AG9: export e cancellazione completi | `app-genitori.test.js` |
| AG10: due account, codice breve bloccato dopo 5 tentativi | `app-genitori.test.js`, `legame.test.js` |
| CO3, FB2, FB9: stessa revisione, Lista A trattenuta, feedback P0 in coda | `dal-vivo.test.js`, `app-genitori.test.js` |
| AG6, BL4: notifiche spente, limiti, fascia oraria, push solo con `PUSH_ATTIVE` | `app-genitori.test.js`, `rete.test.js` |
| PR2-PR3: 6 campi, conferma, verifica manuale | `app-genitori.test.js` |
| NL1-NL4, BL1, BL3: zone accese solo con notizie vere, guide complete | `app-genitori.test.js` |

### Domande allo specialista e bozze IA (LUC-163, LUC-197) in locale

`npm run dev` accende `DOMANDE_SPECIALISTA`. Lo specialista di prova si crea **solo in locale** (lo script si ferma se il database non è PGlite o PostgreSQL su localhost, o con `NODE_ENV=production`):

```sh
npm run seed        # specialista@prova.localhost, ruolo specialista, logopedista; stampa l'otpauth:// per FreeOTP o Aegis
```

Si entra da `/moderazione/` (link in `var/posta`, poi codice TOTP) e si apre `/specialista/`: elenco, prendi, bozza IA da correggere e approvare (o rifiutare), risposta a mano, rifiuto con motivo; sotto, le bozze di guide, articoli e notizie. Prove: `test/domande-specialista.test.js`, `test/bozze-ia.test.js`.

## 7. Cosa manca per il deploy

1. **Ok del Titolare sul fornitore UE** (§6: Scaleway o OVHcloud) e sul fornitore SMTP UE. Nessun account è stato aperto.
2. DPA art. 28 con il fornitore, DPIA, informativa della Piazza con il Titolare indicato (R-9).
3. Sull'ambiente di prova: HTTPS, reverse proxy sulla stessa origine del sito, `COOKIE_SECURE=true`, Postgres gestito con backup cifrati in UE, cron di backup e pulizia, **prova di ripristino** (B8), prova di B4 con l'SMTP vero.
4. Nomi reali: indirizzi del reperibile (`REPERIBILI_EMAIL`), account dello staff (R-8).
5. App genitori: parere del legale sulle push (R-16) prima di `PUSH_ATTIVE=1`; conservazione di pareri e candidature (proposte in `docs/piazza-backend.md` §3); reverse proxy **senza log di accesso** per `/api/legame`; organico per `RITROVO=1` (D3).
6. Decisioni aperte: notifica via SMS (oggi solo email), conservazione dei consensi, indirizzi reali di reperibile, secondo di turno, responsabile, Psicologo e professionista del colloquio.
