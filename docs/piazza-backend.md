# Piazza genitori — Perimetro minimo del backend v1

Owner: Chiara (PM) · Task: LUC-27 · Sviluppo: Luca (Frontend) · Aggiornato: 2026-12-07 (v1.2: app genitori in locale, LUC-119; v1.1 con le richieste di Sara in LUC-29)
Riferimenti: `docs/roadmap-v1.md` (S3, R-1, R-8, R-9), `docs/piazza-regolamento.md` (LUC-8), `docs/privacy-inventario.md` (LUC-17).

Non è un parere legale. Il fornitore lo approva il Titolare: **nessuno apre account esterni prima del suo ok**.

## 1. Cosa resta fuori dal backend

- **App del bambino:** nessun server. Restano valide G5 e C2: niente dati del bambino fuori dal dispositivo.
- **Sito vetrina** (Metodo, Tutor, Psicologia): resta statico.
- **Nessun collegamento** tra account della Piazza e dati d'uso dell'app (LUC-8 §2.3).

Il backend serve **solo alla Piazza** e, se il Titolare lo approva, alla richiesta di colloquio (§7).

**Dalla v1.2 (LUC-119, solo in locale fino a D1)** lo stesso backend serve anche l'app genitori: passaggio cifrato del riepilogo (`docs/legame-api.md`, §0.1 della roadmap: il server **non** salva riepiloghi leggibili e non collega l'abbinamento all'account), presenza e discussioni dal vivo, Ritrovo, feedback dei genitori, pareri anonimi dei bambini, guide e notizie, candidature dei professionisti, notifiche. Contratto in `docs/piazza-api.md` §"App genitori".

## 2. Funzioni minime

**Genitore**
1. Iscrizione con email e link di accesso (niente password da ricordare). Dichiarazione "ho almeno 18 anni", accettazione di regolamento e informativa, consenso separato art. 9.
2. Nome visibile scelto dal genitore: **pseudonimo obbligatorio**, mai nome e cognome (regolamento v1.2). Il moderatore può cambiarlo o chiederne uno nuovo. Regione facoltativa, anche solo "Nord / Centro / Sud".
3. Leggere le discussioni per argomento. Lista fissa (regolamento §1.1): Primi passi, Compiti a casa, Scuola e PDP, Emozioni e autostima, Strumenti, Avvisi del Team (qui aprono discussioni solo i membri del team, i genitori rispondono).
4. Aprire una discussione (titolo + testo) e rispondere. Solo testo: niente foto, allegati, link cliccabili.
5. Modificare e cancellare i propri messaggi.
6. "Segnala" su ogni messaggio, con i 5 motivi di LUC-8 §4.1 e le conferme previste (motivo 5 con 112, 19696, 114).
7. Cancellare l'account in self-service. I messaggi spariscono anche dalle citazioni (LUC-8 §2.2).
8. Scaricare i propri dati (export semplice in JSON o testo).

**Prima della pubblicazione (automatico, non decide mai da solo)**
- Filtro LUC-8 §2.3: telefono, email, link, "scuola / maestra / istituto" + nome proprio → avviso gentile, poi il messaggio va **in revisione** invece che online.
- Parole della **Lista A** (LUC-8 §5.1) → il messaggio **resta in revisione** finché una persona non lo legge (regolamento §5.2). La risposta automatica appare subito all'autore e parte l'allerta al moderatore e al reperibile.
- Parole della **Lista B** → coda "caso delicato".
- Limiti anti-spam: massimo messaggi per ora per account, primi 3 messaggi di un nuovo account in revisione.
- Le Liste A e B si modificano da pannello, **senza un nuovo rilascio** (lo Psicologo le rivede ogni 3 mesi).

**Moderatore**
1. Coda unica con priorità P0, P1, P2, P3, "D · Caso delicato" e "R · In revisione", con il tempo trascorso visibile. Nella coda i messaggi della Lista A sono nascosti dietro un clic. In "R": approva o rifiuta con un modello.
2. Azioni: nascondi, ripristina, modifica con nota "modificato dal moderatore", messaggio privato all'autore tramite i modelli M1-M4 (unico canale privato: solo moderatore → genitore), sospensione, esclusione.
3. Nascondi automatico dopo 2 segnalazioni P1 (LUC-8 §4.2).
4. Registro delle azioni: data, motivo, azione, chi ha deciso. **Mai copia del testo con dati del bambino.**
5. Notifica al reperibile (email o SMS) solo per Lista A e motivo 5, con **conferma di lettura**.
5a. **"Prendo io"** su ogni P0: se nessuno lo prende entro 30 minuti, parte l'allerta al secondo di turno.
5b. Chiudere una discussione e fissare un messaggio in alto.
5c. "Nascondi tutti i messaggi di questo account" (contro lo spam).
5d. **Modalità protetta** (tutto in revisione) e **sola lettura**, attivabili con un pulsante (regolamento §8).
5e. Codici di invito per la prova chiusa (P11); poi apertura a tutti senza migrare dati.
5f. Prova automatica giornaliera delle allerte, con avviso se una notifica non parte.
6. Revisione dei provvedimenti 3-5 da parte di un'altra persona (LUC-8 §3.3).
7. Report mensile con soli numeri (LUC-8 §4.4).

**Psicologo**
1. Legge i casi D e P0 che gli vengono passati e scrive al genitore nello stesso canale team → genitore dei moderatori.
2. Può chiedere la chiusura di una discussione (regolamento §5.3).

**Account del team:** account ufficiale "Team Lucciola" ed etichette visibili "Team Lucciola", "Moderatore", "Psicologo" accanto al nome.

**Da decidere con il legale:** conservare le prove dei casi di livello 5 anche se l'autore cancella l'account. Oggi è in conflitto con B3 e con il registro senza testo: finché il legale non decide, vale B3.

**Fuori dalla v1:** messaggi privati tra genitori, foto, reazioni o "mi piace", classifiche, ricerca full-text avanzata, app nativa della Piazza. Le notifiche push dell'app genitori ci sono ma restano **spente** finché il legale non dà parere positivo (R-16).

## 3. Dati salvati

| Dato | Perché | Conservazione |
|---|---|---|
| Email del genitore | accesso con link, comunicazioni di servizio | finché l'account esiste |
| Nome visibile, regione facoltativa | mostrarli accanto ai messaggi | finché l'account esiste |
| Data e versione dei consensi (18+, regolamento, informativa, art. 9) | prova del consenso | durata dell'account + termine indicato dal legale |
| Discussioni e risposte (testo) | la community | finché l'autore non le cancella |
| Segnalazioni (motivo, messaggio, data; chi segnala è visibile solo ai moderatori) | moderazione | 12 mesi |
| Registro moderazione (azione, motivo, chi ha deciso) | responsabilità e revisione | 24 mesi, senza testo dei messaggi |
| Log tecnici (IP, data) | sicurezza | massimo 30 giorni |

**Dati nuovi della v1.2 (app genitori, LUC-119).** Da aggiungere alla DPIA (R-9, RC6).

| Dato | Perché | Conservazione |
|---|---|---|
| Codice di accesso di 6 cifre (solo hash) e tentativi | entrare dall'app installata (su iPhone la PWA non ha i cookie di Safari) | come il link: 20 minuti, una volta; nulla dopo 5 tentativi sbagliati |
| **Abbinamento** del passaggio cifrato: chiavi **pubbliche** dei due dispositivi, hash dei due token, hash del codice breve, prova HMAC, scadenza dei 10 minuti, **data** dell'ultimo uso | consegnare il riepilogo (§0.1). Nessun account del bambino, nessun legame con l'account della Piazza | 10 minuti se non completato (poi l'ora si toglie); finché uno dei due scollega; 90 giorni senza uso |
| **Pacchetti cifrati** del riepilogo (tutti di 1 KB) e **data** di arrivo, mai l'ora | passaggio da dispositivo a dispositivo: il server non può leggerli | fino alla conferma del genitore; **al massimo 14 giorni** |
| Feedback del genitore: categoria, valutazione, testo facoltativo (500 caratteri), "posso ricontattarti", versione dell'app e sistema operativo, data, account | migliorare l'app (§2.1). Lista A → coda P0 dei moderatori; il team prodotto vede il testo con i dati coperti | **12 mesi**; cancellabile da "I miei dati"; con l'account |
| Pareri dei bambini: **solo conteggi** per settimana, attività, fascia (6-8, 9-11), domanda e risposta | sapere quali giochi piacciono (§2.2), solo se un adulto lo attiva. Nessun identificativo, nessun IP, nessuna ora | **24 mesi** (proposta, da confermare con il legale) |
| Preferenze: regione e città metropolitana per le notizie, canali (app, email, push), temi, notizie sì/no, hash del link "non mandarmi più email" | notizie e notifiche scelte dal genitore (§3.6, §4.2). Separate dalla regione della Piazza, mai visibili agli altri | finché l'account esiste |
| Iscrizioni alle web push: indirizzo tecnico del browser e sue chiavi, **data** | push (spente fino al parere del legale, R-16) | finché il genitore le spegne o l'account esiste; tolte se il servizio risponde che non valgono più |
| Limiti delle notifiche: canale e **data** di invio | al massimo 1 al giorno e 3 a settimana (AG6) | 14 giorni |
| Candidature dei professionisti: nome, professione, Albo e numero, regione, email, messaggio facoltativo, versione dell'informativa, data, stato e lista di controllo (Albo, identità, accordo) | PR2-PR3. Mai dati di pazienti | **90 giorni** dopo la chiusura; quelle mai chiuse **12 mesi** (proposta, da confermare con il legale). L'accordo firmato si conserva fuori dal backend |
| Ritrovo: discussione, inizio, fine, chi l'ha creato, apertura e chiusura | §1.3, CO7 | 12 mesi |

**Dati nuovi delle Domande allo psicologo (LUC-159, LUC-163).** Da aggiungere alla DPIA e a `docs/privacy-inventario.md` (Elena, LUC-160).

| Dato | Perché | Conservazione |
|---|---|---|
| Domanda allo psicologo: testo (al massimo 1000 caratteri), stato, esito del filtro, data, **account del genitore** (mai il bambino); risposta, chi l'ha scritta, data; motivo del rifiuto (codice fisso); data di lettura | servizio "Domande allo psicologo" (Lucciola Famiglia). Lista A → via P0 dei moderatori, non la coda dello psicologo. Lo psicologo **non** vede chi ha scritto | **12 mesi** (proposta, da confermare con Elena); cancellabile dal genitore (domanda e risposta); con l'account |
| Consenso al riuso come domanda frequente **anonima**: sì/no e data | consenso separato, spento di default, revocabile | come la domanda |
| Numero di domande del mese per account | limite di 2 al mese (`DOMANDE_AL_MESE`) | mese in corso e precedente |

**Non si salvano mai** (v1.2): il riepilogo del bambino in chiaro e la chiave per leggerlo; l'ora di arrivo dei pacchetti, né nel database né nei log (il reverse proxy non deve scrivere log di accesso per `/api/legame`); chi è connesso alla Piazza (la presenza sta solo in memoria, CO2); posizione, CAP, scuola o IP per indovinare la città (NL1).

**Non si salvano:** nome, età, scuola, foto o diagnosi del bambino in nessun campo strutturato; telefono del genitore; dati dell'app; cookie di profilazione; analytics di terze parti. Solo un cookie tecnico di sessione.

Il testo libero può comunque contenere informazioni sulla salute del figlio (es. "mio figlio ha la dislessia"): per questo serve il consenso art. 9 e la moderazione toglie i dati identificativi.

## 4. Sicurezza minima

- HTTPS ovunque, cookie `Secure`, `HttpOnly`, `SameSite`.
- Ruoli separati: genitore, moderatore, specialista (prima psicologo, LUC-197), amministratore. Accesso dei moderatori con secondo fattore.
- Il testo dei messaggi viene mostrato come testo, mai come HTML (niente XSS).
- Backup cifrati in UE, con cancellazione degli account rimossi anche dai backup entro 30 giorni.
- Il service worker della PWA **non** mette in cache le risposte della Piazza (vedi LUC-17 §2).
- Nessuno script di terze parti nelle pagine della Piazza.

## 5. Requisiti GDPR

1. **Titolare del trattamento** indicato con nome e contatto (decisione del Titolare, R-9).
2. **Basi giuridiche:** contratto/servizio per l'account; consenso esplicito art. 9 par. 2 lett. a) per i dati sulla salute nei messaggi.
3. **Informativa specifica della Piazza**, in linguaggio semplice, linkata nel modulo di iscrizione.
4. **DPIA** (valutazione d'impatto): dati sulla salute riferiti a minori in una community → da fare prima del lancio, con il legale.
5. **Nomina del fornitore come responsabile del trattamento** (art. 28) con DPA firmato; dati e backup solo in UE.
6. **Diritti:** accesso, export, rettifica, cancellazione in self-service; per il resto una email del referente privacy.
7. **Registro dei trattamenti** aggiornato e procedura per le violazioni di dati (72 ore al Garante).
8. **Solo maggiorenni:** la Piazza non raccoglie dati di minori di 14 anni; un account di un minore viene chiuso.
9. **Impegno di riservatezza** firmato dai moderatori (LUC-8 §3.1).

## 6. Hosting in UE: proposta

| Opzione | Cosa | Pro | Contro |
|---|---|---|---|
| **A — Consigliata: Scaleway (Parigi) o OVHcloud (Francia)** | Piccola istanza o container + database PostgreSQL gestito, backup in UE. Email transazionale con un fornitore UE (es. Brevo, Francia). | Aziende europee, dati solo in UE, nessun trasferimento extra-UE da gestire; costo stimato basso (ordine di 20-40 €/mese) | Un po' più di lavoro di sviluppo (auth e coda moderazione da scrivere) |
| B — Supabase, regione UE (Francoforte) | Database + autenticazione già pronti | Più veloce da costruire | Azienda USA: servono valutazione dei trasferimenti e clausole contrattuali; meno adatta ai dati art. 9 |
| C — Discourse in self-hosting sulla stessa infrastruttura UE | Forum open source con segnalazioni e moderazione pronte | Moderazione matura | Interfaccia separata dal sito, più difficile rispettare design system e accessibilità per dislessici (G4, G6) |

**Raccomandazione: A.** Il codice va scritto in modo portabile (PostgreSQL standard, nessun servizio proprietario), così cambiare fornitore resta possibile. Costi e contratti li verifica il Titolare prima dell'ok.

## 7. Richiesta di colloquio (Spazio psicologia, Y4)

> **Deciso** da Alessandro (commento su LUC-28): strada consigliata, stesso backend. Implementato in LUC-31 (`POST /api/colloqui`, `docs/piazza-api.md`): solo nome, email, fascia oraria e consensi (informativa e contatto; nessun dato di salute, quindi niente art. 9), cancellazione 30 giorni dopo la chiusura e comunque entro 90 giorni.

Alessandro ha tolto il vincolo "senza backend" solo per la Piazza. La richiesta di colloquio deve però arrivare davvero al professionista. Due strade:
- **Consigliata:** stesso backend, tabella separata, visibile solo al professionista e cancellata dopo la presa in carico (massimo 90 giorni). Al massimo 4 campi, consenso art. 9.
- **Alternativa:** contatto diretto (email o telefono del professionista sulla scheda). Lucciola non salva dati, ma non può controllare i tempi di risposta.

Decisione di Alessandro e del Titolare.

## 8. Criteri di accettazione del backend (per Luca e Davide)

- [ ] B1. Tutte le funzioni di §2 funzionano su ambiente di prova, con test automatici per iscrizione, pubblicazione, segnalazione, nascondi dopo 2 P1, cancellazione account.
- [ ] B2. Il database contiene solo i campi di §3 (verifica dello schema).
- [ ] B3. Cancellando un account spariscono i suoi messaggi e le citazioni; l'export restituisce tutti i suoi dati.
- [ ] B4. Una frase della Lista A resta in revisione, genera la risposta automatica e la notifica al reperibile in meno di 1 minuto. Se nessuno fa "Prendo io" entro 30 minuti, parte l'allerta al secondo di turno.
- [ ] B5. Nessuna richiesta verso domini fuori dal fornitore approvato (controllo come in LUC-17 §8).
- [ ] B6. Prova di sicurezza di base: XSS, accesso a dati di altri utenti, accesso alle funzioni di moderazione senza ruolo.
- [ ] B7. Testi dell'interfaccia nel file dei testi (G8).
- [ ] B8. Istruzioni di installazione e ripristino da backup scritte nel repo.
- [ ] B9. Funzioni 5a-5f, ruolo Psicologo ed etichette del team pronte sull'ambiente di prova **entro l'8 gennaio 2027**, in tempo per l'esercitazione P0 e la prova chiusa del 12 gennaio.

## 9. Avviare il backend in prova (per il QA di LUC-16)

Scritto da Luca (LUC-80) il 5 dicembre 2026 per Davide. Tutto gira sul tuo Mac: niente account esterni, niente email vere, niente segreti veri.
Passi provati il 5 dicembre 2026 su macOS con Node 24: `tools/prova-piazza.mjs` ha dato **88 passati, 0 falliti**.
Dettagli tecnici e tutte le variabili: `piazza/README.md`. Contratto con il sito: `docs/piazza-api.md`.

### 9.1 Cosa serve

- **Node.js 20 o più recente** (`node --version`).
- **Google Chrome** in `/Applications`. Se è altrove: `CHROME=/percorso/di/chrome`.
- **Porte libere: 8080** (sito) e **8787** (backend). Per controllare: `lsof -iTCP:8080 -iTCP:8787 -sTCP:LISTEN` (deve uscire vuoto).
- **Tre finestre del Terminale**, tutte nella cartella del repo: `cd /Users/ferdinandocioffi/Documents/Lucciola`.

### 9.2 Primo avvio (una volta sola)

```sh
cd piazza
npm install
npm test        # deve finire con 62 test passati e 0 falliti
cd ..
```

**Database:** non devi installare niente. Il backend usa **PGlite**, cioè PostgreSQL dentro il processo di Node. I dati vanno in `piazza/var/db`, le email in `piazza/var/posta/`. Entrambe le cartelle sono fuori da git.

### 9.3 Account dello staff e segreti TOTP S1, S2, S3

La prova entra nella coda dei moderatori con tre account. Ognuno ha il suo secondo fattore (TOTP):

| Variabile | Account | Ruolo |
|---|---|---|
| `S1` | `mod@esempio.it` · "Staff uno" | moderatore |
| `S2` | `mod2@esempio.it` · "Responsabile due" | amministratore |
| `S3` | `psi@esempio.it` · "Psicologa tre" | specialista (professione psicologo) |

Email e nomi devono essere **esattamente questi**: la prova li cerca così.

**Finestra 1**. Prima controlla che il backend sia **spento**: PGlite vuole un solo processo alla volta sul database. Poi incolla tutto il blocco:

```sh
cd piazza
nuovo(){ npm run -s staff -- --email "$1" --nome "$2" --ruolo "$3" ${4:+--professione "$4"} | sed -n 's/.*secret=\([A-Z2-7]*\).*/\1/p'; }
export S1=$(nuovo mod@esempio.it "Staff uno" moderatore)
export S2=$(nuovo mod2@esempio.it "Responsabile due" amministratore)
export S3=$(nuovo psi@esempio.it "Psicologa tre" specialista psicologo)
echo "${#S1} ${#S2} ${#S3}"     # deve stampare: 32 32 32
cd ..
```

Cosa succede:
- `npm run staff` crea l'account. Se esiste già, gli dà un **segreto nuovo**.
- Il segreto **non** compare sullo schermo: finisce solo nelle variabili `S1`, `S2`, `S3` di questa finestra. Il comando `echo` stampa solo la lunghezza.
- Se chiudi la finestra, le variabili si perdono. Basta rifare questo passo. I segreti vecchi non valgono più, e va bene così.
- Sono segreti di prova, validi solo sul database del tuo Mac. Comunque **non incollarli** in commenti, issue o chat.
- Se vuoi entrare a mano nella coda (`http://localhost:8080/moderazione/`), lancia `npm run staff` senza il `sed`. Uscirà un indirizzo `otpauth://…`: aggiungilo a FreeOTP o Aegis, poi cancella l'output. Ricorda che così il segreto cambia: dopo, rifai il blocco qui sopra prima di lanciare la prova.

### 9.4 Avviare backend e sito

**Finestra 2: backend.**

```sh
cd piazza
URL_SITO=http://localhost:8080 npm run dev
```

Deve scrivere `Piazza in ascolto su http://localhost:8787`. Lasciala aperta.

`npm run dev` imposta già le variabili per il locale:

| Variabile | Valore in prova | Perché |
|---|---|---|
| `URL_SITO` | `http://localhost:8080` (**la scrivi tu**) | i link nelle email puntano al sito, non alla porta 8787 |
| `DATABASE_URL` | `pglite://./var/db` | database locale |
| `COOKIE_SECURE` | `false` | in locale non c'è HTTPS |
| `POSTA` | `file` | le email vanno in `piazza/var/posta/*.txt`, non partono |
| `REPERIBILI_EMAIL`, `SECONDI_TURNO_EMAIL`, `RESPONSABILI_EMAIL`, `SPECIALISTI_EMAIL`, `COLLOQUI_EMAIL` | `reperibile@localhost`, `secondo@localhost`, `responsabile@localhost`, `psicologo@localhost`, `professionista@localhost` | indirizzi finti: la prova legge queste email nella cartella |

**Finestra 3: sito.** Mette sito e `/api` sulla stessa origine, come farà il reverse proxy in produzione:

```sh
node tools/server-locale.mjs
```

Deve scrivere `sito su http://localhost:8080 · API → http://127.0.0.1:8787 · …`. Lasciala aperta.

Per controllare che funzioni, apri `http://localhost:8080/#genitori` nel browser.

### 9.5 Lanciare la prova end-to-end

**Torna alla Finestra 1**, quella dove hai creato `S1`, `S2`, `S3`:

```sh
node tools/prova-piazza.mjs
```

- Dura qualche minuto e apre Chrome **senza finestra** (headless).
- Fa 88 controlli, ognuno su una riga con `✓` o `✗`. Nell'ordine: iscrizione di due genitori, primo messaggio in revisione, coda e approvazione, risposta, frase della Lista A con il riquadro 112, 19696 e 114, P0 passato allo Psicologo, messaggio M4, sospensione e revisione con due moderatrici, registro senza testo, report, cancellazione con segnaposto, prova delle allerte con conferma di lettura, Psicologo, nome visibile, avviso "Team Lucciola", discussione chiusa, modalità protetta e sola lettura, codice di invito, liste del filtro, richiesta di colloquio, modulo chiuso senza professionisti, 375px, console senza errori.
- **Esito atteso:** `88 passati, 0 falliti`. Il comando esce con 0 se va tutto bene, con 1 se un controllo fallisce.
- Se esce subito con `Prova non avviata. Manca: …`, la riga ti dice cosa manca: backend spento, sito spento oppure `S1`/`S2`/`S3` vuoti (sei nella finestra sbagliata).

### 9.6 Rifare la prova

- Il backend accetta al massimo **10 iscrizioni l'ora dallo stesso IP**, e ogni giro ne fa 3. Dal quarto giro di fila serve azzerare il database:
  1. Ferma il backend (Ctrl+C nella Finestra 2).
  2. `rm -rf piazza/var/db`
  3. Rifai §9.3: gli account dello staff erano nel database.
  4. Riavvia il backend (§9.4).
- Le email vecchie in `piazza/var/posta/` non danno fastidio: ogni giro usa indirizzi nuovi. Per fare pulizia: `rm piazza/var/posta/*.txt`.
- Alla fine: Ctrl+C nelle Finestre 2 e 3.

### 9.7 Facoltativo: PostgreSQL vero invece di PGlite

Serve solo per controllare B1-B8 su un PostgreSQL vero. **Non l'ho provato su questo Mac**, perché Docker qui non c'è. I 62 test erano passati su PostgreSQL 18.1 il 2 dicembre (`piazza/README.md` §6).

```sh
cd piazza
docker compose up -d db        # solo il database, su 127.0.0.1:5432
export DATABASE_URL=postgres://piazza:solo-per-sviluppo-locale@127.0.0.1:5432/piazza
TEST_DATABASE_URL=$DATABASE_URL npm test
```

Per la prova end-to-end usa la **stessa** `DATABASE_URL` sia per il blocco di §9.3 sia per `npm run dev` (§9.4). Esportala in tutte e due le finestre. **Non usare** `docker compose up` senza `db`: il servizio `api` del compose non imposta `URL_SITO` né gli indirizzi finti del secondo di turno, del responsabile e del professionista. Senza questi, i controlli delle allerte e del colloquio falliscono. La password `solo-per-sviluppo-locale` vale solo per questo container locale.

### 9.8 Cosa manca ancora perché dipende dal Titolare

La prova in locale passa, ma per il go/no-go mancano queste cose. Nessuna si sistema con il codice:

| Cosa | Oggi | Cosa vedi nella prova | Chi sblocca |
|---|---|---|---|
| **Professionista dello Spazio psicologia** (Y4, Y5: nome, ordine, numero d'Albo verificabile, regione) | `dati/professionisti.json` è vuoto (`[]`). La v1 non usa segnaposto | Il modulo di colloquio sul sito resta **chiuso** (controllo "senza professionisti il modulo è chiuso"). La chiamata `/api/colloqui` funziona solo perché in locale `COLLOQUI_EMAIL=professionista@localhost` | Titolare e Alessandro: dati reali del professionista e email per `COLLOQUI_EMAIL` |
| **Informativa** della Piazza e del colloquio | `privacy.html` è una **bozza** con i campi `[DA COMPILARE DAL TITOLARE]`. In `testi/it.json`, `versione.informativa.piazza` e `versione.informativa.colloquio` valgono `bozza-2026-12` | L'iscrizione registra il consenso alla versione "bozza" | Titolare con il consulente privacy ([LUC-11](/LUC/issues/LUC-11)). Dopo: aggiornare le due versioni in `testi/it.json` |
| **Fornitore UE** (hosting e SMTP), DPA art. 28, DPIA | Nessun account aperto (§6) | Le email restano nella cartella. **B4 con l'SMTP vero non è ancora provato** | Titolare |
| **Nomi e indirizzi reali** di reperibile, secondo di turno, responsabile, Psicologo e account dello staff (R-8) | Indirizzi finti `@localhost` | Le allerte arrivano a indirizzi finti | Titolare e Sara |
| **Ambiente di prova online** (HTTPS, reverse proxy, backup cifrati, prova di ripristino B8) | Non esiste: dipende dal fornitore | Si prova solo in locale | Dopo l'ok al fornitore |

Quando arriva il professionista, si aggiunge a `dati/professionisti.json` con i campi `nome`, `titolo`, `ordine`, `albo`, `regione` (facoltativi `dsa` e `verifica`) e si rilancia la prova. Il controllo "senza professionisti il modulo è chiuso" **fallirà apposta**: andrà aggiornato insieme al dato. Avvisami e lo sistemo io.
