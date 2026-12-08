# Inventario dati e terze parti – Lucciola v1

Stato: **verifica tecnica del codice al 2 dicembre 2026** (LUC-17). Aggiunto il §9 il 7 dicembre 2026 (LUC-108, decisione del Titolare: riepilogo per l'app genitori, non ancora implementato). Aggiornato il §4 il 7 dicembre 2026 (LUC-156: voce di Lu registrata con ElevenLabs, LUC-155). Aggiunto il §10 il 7 dicembre 2026 (LUC-160: "Domande allo psicologo" e report per scuola e terapista, LUC-159; non ancora implementati). Aggiunto il §11 l'8 dicembre 2026 (LUC-194: IA di moderazione e bozze IA, decisioni D3 a e b; non ancora attivi). Non è un parere legale.
File controllati: `index.html`, `app.html`, `web/index.html`, `web/app/index.html`, `web/app/sw.js`, `mobile/index.html`, `mobile/sw.js`, i due `manifest.webmanifest`, `capacitor.config.json`, `package.json`, `.github/workflows/`.

## Obiettivo v1

| Obiettivo | Stato |
|---|---|
| Nessun cookie di profilazione | ✅ Nessun cookie (`document.cookie` non usato da nessuna parte) |
| Nessun tracciamento / analytics | ✅ Nessuno script esterno, nessun pixel, nessun analytics |
| Nessun dato del bambino inviato fuori dal dispositivo | ✅ con una riserva sulla voce (vedi § 4). Con la G5 decisa il 7 dicembre esce solo il riepilogo cifrato del §9, e solo se un genitore abbina i dispositivi con il QR |
| Nessuna richiesta a server esterni | ✅ dopo LUC-17: i font sono serviti dal sito stesso. Anche gli mp3 della voce di Lu (LUC-155) stanno nell'app: l'app non contatta ElevenLabs (§ 4.1) |

## 1. Cosa resta nel dispositivo (localStorage)

Tutto con prefisso `lu-`. Nessun dato esce dal browser. Si cancella svuotando i dati del sito o disinstallando l'app.

| Chiave | Dove | Contenuto | Dato personale? |
|---|---|---|---|
| `lu-theme` | sito | `"light"` o `"dark"` | No, preferenza tecnica |
| `lu-stars` | app | numero di stelline (lucciole accese) | Dato d'uso del bambino, solo sul dispositivo |
| `lu-done` | app | missioni del giorno completate, es. `{"syl":true}` | Dato d'uso del bambino, solo sul dispositivo |
| `lu-font` | app | carattere, grandezza, spaziatura scelti, es. `{"f":"lexend","s":18,"l":0.02}` | Preferenza di accessibilità, solo sul dispositivo |

Non vengono salvati: nome, età, messaggi della chat, testi scritti nel “Leggi per me”.

## 2. Cache della PWA (service worker)

`web/app/sw.js` e `mobile/sw.js` (cache `lucciola-vN`) salvano solo i file dell'app: pagina, manifest, icone, font, testi. Nessun dato inserito dall'utente.
Dal LUC-155 c'è una seconda cache, `lucciola-voce-N`, con gli mp3 della voce di Lu e il loro indice (`voce/indice.json`). Sono file fissi uguali per tutti, scaricati dal sito stesso. Nessun dato inserito dall'utente.
Nota: il service worker mette in cache ogni risposta GET che passa da lui. Oggi passano solo file dell'app. Se in futuro si aggiungono chiamate a un server, va escluso dalla cache tutto ciò che contiene dati personali.

## 3. Moduli e campi di testo

| Campo | Dove | Cosa succede oggi | Attenzione per la versione reale |
|---|---|---|---|
| Chat con Lu (`#say`) | app | Risposte da regole fisse **nel codice**, nessun servizio esterno, nessuna IA online. Messaggi solo a schermo, spariscono ricaricando. | Se si collega un'IA o un server → decisione del Titolare (minori, art. 8 GDPR e art. 2-quinquies Codice privacy). |
| “Leggi per me” (`#rText`) | app | Testo modificabile dal bambino, letto ad alta voce. Non salvato. | Usa solo la voce del dispositivo, mai ElevenLabs: vedi § 4.2. |
| Piazza – Apri una discussione (`#newThread`) | sito | Titolo e argomento restano in memoria della pagina. Non salvati, non inviati. | Una Piazza vera richiede account, moderazione e informativa specifica. |
| Spazio psicologia – Richiesta colloquio (`#bookForm`) | sito | Nome, fascia d'età del figlio, preoccupazioni (incluse “Ansia”, “Diagnosi”), testo libero. **Non inviati, non salvati**: compare solo un messaggio di conferma. | Nella versione reale sono **dati relativi alla salute di un minore** (categorie particolari, art. 9 GDPR). Serve decisione del Titolare prima di attivare l'invio. |

## 4. Voce di Lu

Lu parla in due modi: le sue frasi fisse sono **mp3 registrati prima** (§ 4.1); tutto il resto, compreso il "Leggi per me", usa la **voce del dispositivo** (§ 4.2).

### 4.1 Frasi fisse di Lu: mp3 registrati con ElevenLabs (LUC-155)

Decisione del Titolare (LUC-155): la voce di Lu è "Carlotta", voce della libreria pubblica di **ElevenLabs** (`voice_id` in `design/voce-lu-carlotta/voce.json`).

| Domanda | Risposta |
|---|---|
| Chi usa ElevenLabs | **Solo il team, in fase di sviluppo**, sul computer di sviluppo, con `tools/voce-lu.py`. Gli mp3 si creano una volta sola e si rifanno solo se cambiano i testi. |
| Cosa riceve ElevenLabs | Solo le **412 frasi fisse di Lu scritte da noi** (`testi/app.it.json`, `testi/giochi.it.json`; elenco completo in `design/voce-lu-carlotta/frasi.json`). |
| Cosa non riceve mai | **Nessun dato dei bambini**: niente testi scritti dai bambini (chat, "Leggi per me"), niente dati d'uso, niente dati del dispositivo. **Nessun dato dei genitori.** |
| L'app contatta ElevenLabs? | **No, mai.** Gli mp3 sono file dell'app (`web/app/voce/`, `mobile/voce/`), scaricati dal sito stesso e tenuti nella cache offline `lucciola-voce-N` (§ 2). L'app li suona e basta. |
| Chiave API | Solo sul computer di sviluppo (`~/.config/lucciola/elevenlabs.env`). Non è nel repo, non è nell'app. |
| Se manca un mp3 | L'app usa la voce del dispositivo, come in § 4.2. |

Controllo automatico: `tools/prova-app.mjs` verifica che l'app non faccia **nessuna richiesta fuori dal sito** e che in `app.html`, `web/app/index.html`, `web/app/sw.js`, `mobile/index.html`, `mobile/sw.js` non ci siano indirizzi di ElevenLabs né chiavi.
Per l'informativa: ElevenLabs **non è un fornitore che tratta dati degli utenti** di Lucciola, perché non riceve nulla da loro. Resta da verificare per il Titolare la licenza d'uso commerciale della voce e degli mp3 (non è un tema privacy).

### 4.2 Voce del dispositivo ("Leggi per me" e frasi senza mp3)

Il "Leggi per me" legge il testo scritto o incollato dal bambino: usa **sempre** la voce del dispositivo e non passa mai da ElevenLabs (nel codice: `speak(..., {telefono:true})`).
L'app usa la Web Speech API del browser (`speechSynthesis`). Nella maggior parte dei casi la voce è generata sul dispositivo.
**Riserva:** alcuni browser offrono voci online (es. le voci “Google” in Chrome desktop). Con quelle voci il testo da leggere viene mandato al server del fornitore.

- Mitigazione fatta in LUC-17: l'app sceglie solo voci italiane con `localService === true`.
- Rischio residuo: se sul dispositivo non c'è nessuna voce italiana locale, il browser usa la sua voce predefinita, che potrebbe essere online. Opzioni da decidere: (a) accettare il rischio e scriverlo nell'informativa; (b) disattivare la lettura se non c'è una voce locale (peggiora l'accessibilità).

## 5. Link che aprono altre app

| Link | Dove | Effetto |
|---|---|---|
| `tel:19696` (Telefono Azzurro) | app, chat con Lu | Apre il telefono. L'app non invia dati. |
| `tel:112` | app, chat con Lu | Apre il telefono. L'app non invia dati. |
| `mailto:` | — | Nessuno presente. |

## 6. Terze parti

| Terza parte | Ruolo | Dati che riceve | Note |
|---|---|---|---|
| ~~Google Fonts~~ | ~~font~~ | ~~indirizzo IP a ogni visita~~ | **Rimosso in LUC-17.** I font sono in `fonts/`, `web/fonts/`, `mobile/fonts/` (licenza SIL OFL 1.1, `OFL.txt`). |
| GitHub Pages (GitHub Inc., USA) | hosting del sito e della PWA (cartella `web/`) | IP, user agent, pagina richiesta nei log del server | Tecnicamente inevitabile per ogni hosting. Da indicare nell'informativa. Trasferimento extra-UE: da valutare per il Titolare. |
| GitHub Releases | distribuzione APK Android | IP di chi scarica | Come sopra. |
| Google Play / App Store | eventuale distribuzione futura | secondo i loro termini | Per app per bambini servono le sezioni “Famiglie” / “Kids” e un URL di informativa privacy. |
| Motore di sintesi vocale del sistema | voce di Lu | testo da leggere (solo se la voce è online) | Vedi § 4.2. |
| ElevenLabs | voce di Lu, **solo in fase di sviluppo** | solo le frasi fisse scritte da noi (`frasi.json`); **nessun dato di bambini o genitori** | L'app installata non lo contatta mai. Vedi § 4.1. |

Nessun'altra libreria esterna: niente CDN, niente analytics, niente social, niente mappe, niente video incorporati. Capacitor (`@capacitor/core`, `@capacitor/android`) non ha plugin aggiuntivi e non invia dati.

## 7. Testi del sito da allineare

- `index.html`, sezione Tutor: “Ogni settimana [i genitori] ricevono un riepilogo”. Oggi non esiste. Il Titolare ha approvato il riepilogo (§9): la frase diventa vera solo quando l'app genitori esce. Fino ad allora va tolta o segnata come funzione futura. Il testo nuovo non deve suggerire controllo (es. "vedi quali giochi usa e a cosa servono", non "controlla quanto usa l'app").
- Spazio psicologia: “Ti ricontatta uno psicologo entro due giorni lavorativi”. Il modulo oggi non invia nulla (lo dice già il messaggio di conferma).

## 8. Come ricontrollare

```sh
grep -rnE "https?://" --include='*.html' --include='*.js' --include='*.css' --include='*.webmanifest' . | grep -v www.w3.org
grep -rn "localStorage\|document.cookie\|fetch(\|XMLHttpRequest\|sendBeacon\|WebSocket" --include='*.html' --include='*.js' .
```
Il primo comando non deve trovare indirizzi esterni (a parte i commenti nei file di licenza).
`node tools/prova-app.mjs` controlla anche, con l'app aperta, che non partano richieste fuori dal sito e che nell'app non ci siano indirizzi o chiavi di ElevenLabs (§ 4.1).

## 9. Riepilogo per l'app genitori (LUC-108, deciso dal Titolare il 7 dicembre 2026)

Regole complete in `docs/roadmap-v1.md` §0.1. Qui solo l'elenco dei dati. Parte tecnica validata da Luca (LUC-110). **Niente di questo è attivo oggi:** si sviluppa spento e va riverificato quando viene implementato.

Schema: telefono del bambino → pacchetto **cifrato** → server UE (solo passaggio) → telefono del genitore. La chiave sta nel QR dell'abbinamento e resta solo sui due dispositivi.

### 9.1 Cosa passa (solo se i dispositivi sono abbinati)

| Dato | Esempio | Perché | Dove resta e per quanto |
|---|---|---|---|
| Data (senza ora) | `2027-01-14` | raggruppare per settimana | telefono del genitore, 8 settimane |
| Codice attività | `game:bdpq`, `tool:read` (lista fissa) | mostrare cosa usa e a cosa serve | telefono del genitore, 8 settimane |

**Lista fissa dei codici** (`CODICI` in `js/legame.js`, 20 codici). Fino alla v1: `game:bdpq`, `game:syl`, `game:ten`, `tool:read`, `tool:ruler`, `tool:pita`, `tool:font`, `tool:lista`. Fase 1 (LUC-236, `docs/spec-strumenti-v2.md` §3 e `docs/spec-giochi-v2.md` §0.2): `tool:foto`, `tool:calc`, `tool:linea`, `tool:alfa`, `tool:colonna`, `tool:timer`, `tool:misure`, `tool:problema`, `game:parola`, `game:suono`, `game:linea`, `game:trucchi`. Per gli strumenti passano **solo codice e minuti** (niente testo, foto, numeri, compiti, risultati, durate dei pezzi del timer). Non si registra mai se il bambino ha usato la voce, il modo silenzioso o «Nascondi i risultati». `tool:font` resta solo per i giorni già salvati: Lettere comode ora sta nel pulsante Aa e non conta il tempo.

Se in un giorno ci sono così tante attività che il pacchetto supera 1 KB (18 o più), si lasciano fuori le più brevi di quel giorno: l'invio non si blocca e niente di nuovo esce (`serializzaGiorno()` in `app.html`).
| Minuti per attività, arrotondati a 5 | `15` | tempo d'uso indicativo | telefono del genitore, 8 settimane |
| Attività completate e lucciole accese | `2`, `3` | progresso solo positivo | telefono del genitore, 8 settimane |

Il "perché" di ogni attività non passa: è un testo fisso nell'app genitori.

### 9.2 Cosa non passa mai

Chat con Lu (testi, pulsanti, durata, anche solo il fatto che sia stata usata) · uso di 19696, 112 e "Parla con un grande" · testo del "Leggi per me" · voce · lista dei compiti · errori, risposte e tempi di risposta nei giochi · ore del giorno · nome, età, classe, scuola, foto · preferenze dei caratteri (`lu-font`).

**Tracce indirette da chiudere nel codice (LUC-110):**
- un giorno con solo chat non genera nessun pacchetto né chiamata;
- si inviano solo i giorni già finiti, mai il giorno in corso, così il momento dell'invio non rivela l'ora d'uso;
- l'invio parte solo da un gioco o da uno strumento (o da "Invia ora" di un adulto), mai dall'apertura dell'app: aprire l'app solo per la chat non fa partire nessuna chiamata, nemmeno per i giorni prima;
- il genitore riceve i pacchetti dal giorno dopo l'arrivo.

### 9.3 Nuovi dati sul dispositivo del bambino

| Chiave | Contenuto | Note |
|---|---|---|
| `lu-link` | identificativo casuale dell'abbinamento, token per il server e chiave di cifratura (in IndexedDB, chiave non esportabile) | si cancella scollegando o quando il server risponde "abbinamento chiuso" |
| `lu-coda` | riepiloghi giornalieri non ancora inviati | massimo 14 giorni, poi cancellati |
| `lu-strumenti` | interruttori degli strumenti toccati dall'adulto in "Per i grandi" (`{"pita":true}`) | solo sul dispositivo, mai nel riepilogo (LUC-236) |
| `lu-miei` | "I miei strumenti" scelti (al massimo 4 id, es. `["read","lista"]`) | solo sul dispositivo, mai nel riepilogo (LUC-236) |
| `lu-agenda` | compiti dell'Agenda (materia, cosa fare, giorno, pagina, esercizio, nota, spunta) e zaino di domani | solo sul dispositivo, mai nel riepilogo; i fatti si tolgono dopo 3 giorni, i passati dopo 7 (LUC-236) |
| `lu-agenda-imp` | impostazioni dell'Agenda scelte dall'adulto (materie, sabato, nota scritta, oggetti fissi, orario) | solo sul dispositivo (LUC-236) |
| `lu-timer-ora` | solo il pezzo o la pausa in corso (`{"f":"lavoro","t0":…,"d":10,"m":10}`), per ritrovarlo se l'app si chiude | si cancella con «Ferma» e «Ho finito»; nessuno storico delle durate, mai nel riepilogo (LUC-236) |
| `lu-timer-imp` | quale dei due tempi della fascia il Timer suggerisce per primo (`{"b":15}`) | solo sul dispositivo (LUC-236) |

L'app del bambino **non** chiede il permesso della fotocamera se è lei a mostrare il QR (soluzione consigliata).

**Fotocamera e plugin Android (LUC-236).** La fotocamera la chiede solo la **Foto che parla**, quando il bambino tocca «Fai la foto», dopo che Lu ha spiegato a cosa serve (F2). La foto resta solo in memoria: non va in galleria, su disco o fuori dal telefono (§5.7 della spec strumenti). Nell'app Android il permesso `CAMERA` è l'unico che aggiunge il plugin `native/lucciola-nativo`, che fa solo due cose: tiene acceso lo schermo mentre va il Timer e dice se ci sono le cuffie. Niente rete, niente dati salvati, nessun permesso per le cuffie.

Limite da scrivere nell'informativa: Safari può cancellare il `localStorage` di una PWA **non installata** dopo 7 giorni senza uso. In quel caso l'abbinamento si perde e va rifatto.

### 9.4 Cosa vede il server

Solo pacchetti cifrati che non può leggere (tutti della stessa dimensione, 1 KB), le chiavi pubbliche dei due dispositivi, l'hash dei due token, l'identificativo casuale dell'abbinamento, la **data** (non l'ora) di arrivo e dell'ultimo uso, e i log tecnici (IP, massimo 30 giorni, come la Piazza; per queste chiamate senza ora). Ogni pacchetto si cancella appena il genitore conferma di averlo salvato, o dopo 14 giorni se non viene confermato. Un abbinamento fermo da 90 giorni si cancella. Nessun nome, nessun account del bambino. Il server **non** collega l'abbinamento ai dati della Piazza.

### 9.5 Sul telefono del genitore

Riepiloghi delle ultime 8 settimane, la chiave di cifratura, il nome che il genitore dà al profilo del figlio. "Scollega e cancella tutto" li elimina e cancella i pacchetti in attesa sul server.

### 9.6 Cosa serve prima di attivarlo

1. Base giuridica e DPIA con il legale (R-9): consenso del genitore (art. 8 GDPR, art. 2-quinquies Codice privacy). Per prudenza si tratta come dato relativo alla salute (art. 9), con consenso esplicito separato.
2. Informativa per i genitori e **spiegazione per il bambino** in linguaggio semplice, dentro l'app.
3. Test di QA in CI (proposta di Luca, LUC-110):
   - **test differenziale:** lo scenario A usa un gioco e uno strumento; lo scenario B fa lo stesso e in più chat con frasi forti, 19696, 112, "Parla con un grande", "Leggi per me" e risposte sbagliate. Il contenuto **prima della cifratura** deve essere identico byte per byte. Lo scenario C usa solo la chat: **zero** chiamate. Lo scenario D: un giorno con un gioco, poi un giorno con solo chat; il secondo giorno **zero** chiamate. Il contenuto in chiaro si intercetta nel test attorno a `crypto.subtle.encrypt`, senza codice speciale in produzione;
   - sul traffico intercettato: nessuna ora, nessun `19696`, `112`, `chat`, nessuna frase digitata; minuti multipli di 5;
   - il server conserva solo dati cifrati e nessun orario di arrivo.
4. Service worker: escludere dalla cache le chiamate di sincronizzazione (§2).

## 10. Lucciola Famiglia: Domande allo psicologo e report (LUC-159, LUC-160)

Regole complete in `docs/domande-psicologo.md`. Qui solo i dati. **Niente di questo è attivo oggi.** Le domande sono dietro l'interruttore lato server `domandePsicologo`, **spento in produzione** finché lo psicologo D3 (a) non è nominato; in locale si prova con un account psicologo di test e dati finti.

### 10.1 Domande allo psicologo: cosa si salva

| Dato | Esempio | Perché | Dove e per quanto |
|---|---|---|---|
| Testo della domanda, **con i dati coperti dal filtro** | "Mia figlia, 8 anni, terza, piange prima dei compiti di [nome tolto]…" | rispondere | server UE (Scaleway, Parigi), **12 mesi dalla risposta**; rifiutate 3 mesi |
| Età in anni e classe senza sezione (facoltative) | `8`, `terza primaria` | rispondere in modo adatto | come sopra |
| Risposta dello psicologo e firma (nome, Albo, numero) | — | consegnare la risposta | come sopra |
| Stato e coda (`normale`, `delicata`, `p0`, `rifiutata`…), date di invio e risposta | — | coda, limite mensile, tempi | come sopra |
| Collegamento all'account del genitore (identificativo interno) | — | consegnare la risposta, "I miei dati", raggiungere il genitore in un P0 | come sopra; lo psicologo **non** vede email né nickname |
| Consenso alle domande frequenti (sì/no, data, revoca) | — | prova del consenso separato | finché esiste la domanda; la revoca resta registrata con la data |
| Registro della coda e dei P0 (data, coda, azioni, chi) **senza testo** | — | sicurezza, report mensile | 12 mesi, come le segnalazioni |
| Log tecnici (IP, data) | — | sicurezza | massimo 30 giorni |

**Non si salvano mai:** nome e cognome del bambino (nessun campo); il testo originale prima della copertura dei dati; file, foto, referti, punteggi (nessun caricamento); dati d'uso dell'app del bambino o del riepilogo (§9): lo psicologo **non** li vede e il server non collega le domande all'abbinamento.

**Nessuna terza parte nuova** (fino a D3 a: con l'IA per le bozze vale il §11). Il testo non va per email: l'avviso dice solo "C'è una risposta per te nell'app" (fornitore email UE già previsto, Brevo). Lo psicologo risponde dentro il backend; non esporta le domande.

**Lista A:** la domanda entra nella coda P0 dei moderatori come i feedback (`docs/app-genitori-community.md` §2.1). La vedono solo moderatori di turno, reperibile, responsabile della moderazione e psicologo con sostituto. Nel registro nessun dato del bambino.

### 10.2 Diritti del genitore

- Vede in "I miei dati" tutte le domande e le risposte, le scarica (export `GET /account/dati`) e le **cancella** una per una o tutte: subito dal database, dai backup entro 30 giorni.
- Una domanda P0 cancellata: il testo sparisce, l'allerta resta aperta finché una persona non ha scritto al genitore.
- Revoca del consenso alle domande frequenti in qualsiasi momento: la domanda frequente nata da quella domanda si toglie entro 30 giorni. Lo stesso se la domanda viene cancellata.

### 10.3 Base giuridica e categorie

| Trattamento | Categoria | Base proposta | Da verificare **[legale, D3 (c)]** |
|---|---|---|---|
| Domanda e risposta | **dati relativi alla salute** di un minore (DSA, emozioni, diagnosi): categoria particolare, **art. 9 GDPR**; dati comuni del genitore (account) | **consenso esplicito** del genitore (art. 9.2.a), chiesto al primo uso, **separato** da Piazza e riepilogo; per l'account art. 6.1.b | se basta il consenso di un genitore; art. 2-quinquies e 2-septies Codice privacy; ruolo dello psicologo (autorizzato o responsabile art. 28) nell'accordo Y6; obblighi deontologici di conservazione e di referto |
| Domande frequenti anonime | dati resi anonimi dallo psicologo (riscritti, non il testo del genitore) | **consenso separato**, spento di default, revocabile (art. 7.3) | se la riscrittura basta a renderli anonimi; finché non è confermato si trattano come dati personali |
| Coda P0 e contatto del genitore in un rischio | dati sulla salute; possibili dati su reati (violenza) | il consenso esplicito della domanda; per la segnalazione alle autorità, la base la indica il legale | come per i P0 della Piazza (Reg. §5): base per contattare il genitore e per segnalare |

Da aggiungere a: DPIA (estensione del §9.6), informativa dell'app genitori, `docs/piazza-backend.md` §3 (nuova tabella), §3 di questo inventario quando il modulo sarà attivo. Il vecchio modulo "Richiesta colloquio" (§3) resta separato: le domande scritte non lo sostituiscono.

### 10.4 Report per scuola e terapista

- Si crea **sul telefono del genitore** con i dati già presenti nell'app genitori (riepilogo di §9.5, 8 settimane) e le note del genitore. **Nessun nuovo dato** dal dispositivo del bambino, nessuna faccina o parere sui giochi (G5).
- **Il server non lo vede**: nessuna rotta riceve i dati del report. Le note del genitore restano sul suo telefono.
- Lo condivide il genitore (condividi, email, stampa): da quel momento il PDF è nelle mani di chi lo riceve. Nell'informativa: "Quando condividi il report, decidi tu chi lo riceve."
- Il PDF contiene il nome che il genitore dà al profilo (può lasciarlo vuoto). Parole vietate e frase "non è una valutazione": `docs/domande-psicologo.md` §6.
- Controllo: durante la creazione del PDF **nessuna richiesta di rete** (prova come §8).

## 11. IA di moderazione e bozze IA (D3 a, D3 b, LUC-193, LUC-194)

Regole complete in `docs/bozze-ia-specialista.md`. **Niente di questo è attivo oggi.** Il fornitore lo scelgono il legale e il Titolare; finché manca c'è solo una **finta IA locale** dietro un adattatore neutro (P9): nessun account, nessuna chiave, **nessun testo esce dal server**.

### 11.1 Cosa riceve il fornitore dell'IA

| Servizio | Cosa riceve | Cosa non riceve mai | Categoria |
|---|---|---|---|
| Moderazione della Piazza | titolo e testo di **ogni** messaggio, prima della pubblicazione; un identificativo casuale per la singola chiamata | nickname, email, account, IP, data e ora, altri messaggi della stessa persona | dati comuni; spesso **dati relativi alla salute** del figlio (DSA, emozioni) e talvolta dati che lo identificano (è proprio quello che l'IA deve trovare) |
| Bozze delle risposte alle Domande allo specialista | testo della domanda **con i dati già coperti** dal filtro (§10.1); età e classe se scritte | testo originale, account, data, stato della coda; domande P0 (non vanno mai all'IA) | **dati relativi alla salute di un minore** (art. 9) |
| Bozze di guide, articoli e notizie | argomento, scaletta, fonti pubbliche | nessun dato personale | nessun dato personale |

L'app del bambino e la chat con Lu **non** usano l'IA e non le mandano nulla (§3, §9.2).

### 11.2 Condizioni per il fornitore (da contratto)

- **Contratto GDPR** (DPA, art. 28) con la SRL del Titolare; elenco dei sub-responsabili.
- **Server e trattamento in UE**, anche per i backup e il supporto tecnico.
- **Nessun addestramento** dei modelli con i nostri testi.
- **Conservazione presso il fornitore: zero**, o il minimo per la sicurezza (proposta: al massimo 30 giorni), scritto nel contratto.
- Nessun uso dei testi per altri scopi; cancellazione a fine contratto.

### 11.3 Cosa salviamo noi

| Dato | Perché | Per quanto |
|---|---|---|
| Esito dell'IA per ogni messaggio (pubblica / blocca / trattieni / P0), categoria, versione del modello, data | registro, controllo degli errori, report | 12 mesi, come le segnalazioni; **senza testo** |
| Messaggio trattenuto | lo legge una persona | finché una persona decide; poi come ogni messaggio (`docs/piazza-backend.md` §3) |
| Messaggio bloccato (non pubblicato) | l'autore può correggerlo o chiedere una revisione umana | **30 giorni** (proposta), salvo prove nei casi di livello 5 **[legale]** |
| Bozza IA di una risposta al genitore | lo specialista la corregge | si **cancella** quando lo specialista approva o rifiuta |
| Bozza IA di guide, articoli e notizie, con testo finale e chi ha approvato | dimostrare la revisione umana (AI Act art. 50) | finché il contenuto è pubblicato, più 12 mesi (proposta) |
| Campione settimanale di messaggi pubblicati riletti dal reperibile | trovare i P0 sfuggiti | solo l'esito nel registro, senza testo |

### 11.4 Cosa cambia nei testi

- **Informativa** (Piazza e app genitori): punti 1–6 di `docs/bozze-ia-specialista.md` §4.
- **Consenso** delle Domande allo specialista (§10.3): dice che un'IA prepara la bozza con il testo coperto e che lo specialista la corregge e la firma.
- §10.1 "Nessuna terza parte nuova… Il testo non va a servizi di IA": **non vale più** per le domande dal momento in cui si accende l'IA. Resta vero per i P0, per il report (§10.4) e per l'app del bambino.

### 11.5 Da verificare **[legale, D3 (c)]**

Elenco completo nel commento su LUC-194. In breve: base giuridica per mandare dati sulla salute di minori al fornitore (art. 9); DPIA (controllo sistematico di tutti i messaggi, minori, nuova tecnologia); decisioni automatiche (art. 22 GDPR) per i blocchi; obblighi del DSA sulla moderazione automatica (art. 14 e 17); lettura dell'art. 50 dell'AI Act e formazione sull'IA per lo staff (art. 4); fornitore UE di un gruppo extra-UE.

### 11.6 Come ricontrollare

Con la finta IA locale (configurazione di default) la prova di Davide deve vedere **zero** chiamate verso indirizzi esterni dal backend, come in §8 per l'app.

### 11.7 Dal regolamento della Piazza 1.3 (Sara, LUC-195): punti da chiudere con Elena

Riferimento: `docs/piazza-regolamento.md` §3.6, §5.2, §8, §9.

| Punto | Proposta | Stato |
|---|---|---|
| **Avviso P0 al reperibile** | Email o SMS dal nostro server (non dall'IA, non dal suo fornitore) con **solo** "C'è un messaggio P0 nella Piazza" e il link alla coda: niente testo, niente nickname, niente dati del bambino | allineato con `docs/bozze-ia-specialista.md` §5.1 punto 5. Il fornitore SMS, se serve, è una terza parte nuova **[legale]** |
| **Nome visibile** | Lo controlla l'IA all'iscrizione e a ogni cambio, con una chiamata **a parte** che contiene solo il nome, mai insieme ai messaggi | da decidere con Elena: §11.1 oggi dice che il fornitore non riceve mai il nickname. In alternativa lo controlla solo il filtro fisso e, nel dubbio, una persona |
| **Testo bloccato** | §11.3 propone 30 giorni. Alternativa: non salvarlo (resta nel campo di scrittura del genitore) e salvarlo solo con "Chiedi a una persona"; nel registro esito e motivo senza testo | da decidere con Elena e il legale (DSA art. 17 e 20: motivazione e reclamo) |
| **P0 cancellato dall'autore** | Sparisce per l'autore e per la Piazza; i reperibili lo vedono finché non hanno chiuso il caso, come per le domande (§10.2) | da confermare con Elena e il legale |
| **Campione settimanale** | 30 messaggi pubblicati riletti dal reperibile; nel registro solo l'esito | allineato (§11.3) |
| **IA ferma** | I messaggi restano salvati sul nostro server come trattenuti; quando l'IA torna passano dall'IA in ordine di arrivo. Nessun invio "in coda" presso il fornitore | da scrivere nel contratto: il fornitore non tiene copie dei messaggi rimandati |
| **Informativa** | Aggiungere ai punti di `docs/bozze-ia-specialista.md` §4: "Se il controllo automatico è fermo, i messaggi aspettano e non escono senza controllo"; "Gli avvisi al team per i casi gravi non contengono il testo del messaggio" | proposta per Giorgio ed Elena |
