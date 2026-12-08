# Lucciola — Roadmap v1 con criteri di accettazione

Owner: Chiara (PM) · Task: LUC-2, rivista in LUC-27, LUC-104, LUC-193 e LUC-219 · Aggiornato: 2026-12-08

> **Revisione LUC-219 (decisione del Titolare dell'8 dicembre): giochi e strumenti in 3 fasi.** Prima del lancio entrano il P1 di Paolo per i compiti (foto della pagina letta da Lu, pacchetto matematica, alfabetiere, agenda, timer, 2 migliorie) e 4 giochi nuovi (nuove sezioni **A4** e **A5**). Subito dopo il lancio, un'avventura pilota: **"La Squadra Scintilla"**. Più avanti le altre avventure, Tracciato, lettura al microfono e pagamento delle avventure. Il piano completo è in **§10**. Cambiano anche §1, R-5, R-17, R-18 e §8.

> **Revisione LUC-104 (nuove richieste del Titolare del 7 dicembre, LUC-103).** Decisioni del Titolare del 7 dicembre: **nessuna data di lancio e nessuna scadenza**, si lavora di seguito su **tutto il pacchetto** senza tagli per i tempi; abbinamento con QR già deciso (G5 e §0.1). Si aggiungono: Lu ridisegnata (LUC-105, LUC-106), sito in due aree **Famiglie** e **Professionisti ed enti** (§6), **app per i genitori** con forum, feedback, guide con notifiche e notizie locali (§7). Al posto del calendario c'è un **ordine di lavoro** (§8). Le decisioni ancora aperte per il Titolare sono **in una sola lista, in §9**. Cambiano anche §1, §4 (R-11-R-16) e §5.

> **Revisione LUC-27 (decisione di Alessandro, CEO, dopo `docs/ricerca-mercato.md`).** La v1 esce con **un solo lancio pubblico** e tutti i pilastri attivi: strumenti, giochi, Metodo, Tutor, Piazza genitori e Spazio psicologia. R1-R4 sono solo milestone interne. La Piazza è una community vera (con backend, vedi `docs/piazza-backend.md`), non una lista d'attesa. Lo Spazio psicologia esce con almeno un professionista iscritto all'Albo. Cambiano §1, S3, S4, §4 (R-1, R-4 e nuovi rischi) e §5. Nuovo criterio G8 (testi separati dal codice).

## 0. Principi (valgono per ogni deliverable)

Questi criteri sono il **gate comune**: nessun deliverable va in rilascio se ne manca uno.

| ID | Criterio verificabile | Chi verifica |
|----|----------------------|--------------|
| G1 | Nessuna promessa clinica o diagnostica: zero occorrenze di "cura", "guarisce", "diagnosi", "terapia", "risolve la dislessia" nei testi rivolti al pubblico (ricerca testuale su index.html e app.html) | Copy + Psicologo |
| G2 | Testi per bambini: frasi di 15 parole al massimo, niente doppie negazioni, ogni testo è leggibile ad alta voce con "Leggi per me" | Esperto DSA |
| G3 | Quando un bambino esprime emozioni forti, Lu lo indirizza **sempre** a un adulto di fiducia (vedi C3 della chat) | Psicologo (veto) |
| G4 | Accessibilità: WCAG 2.2 AA (contrasto ≥ 4.5:1 per il testo, focus visibile, uso completo da tastiera, `prefers-reduced-motion` rispettato), font Lexend/Atkinson, interlinea ≥ 1.5, niente testo giustificato né corsivo lungo | QA |
| G5 | **Privacy minori (decisione del Titolare del 7 dicembre 2026, LUC-108).** Nessun tracker o analytics di terze parti. Chat con Lu, testi, voce, errori e ogni dato che identifica il bambino restano **solo sul dispositivo** (`localStorage` con prefisso `lu-`). L'unica eccezione è il **riepilogo dell'attività** (attività usate, minuti, progressi) verso l'app genitori, e solo se un genitore ha abbinato i due dispositivi con un **QR code**. Il riepilogo passa **cifrato da dispositivo a dispositivo**: il server in UE fa solo da passaggio e non può leggerlo. Il genitore può scollegare e cancellare tutto quando vuole. Regole complete in §0.1 | QA + CEO + Psicologo (veto su §0.1.3 e §0.1.4) |
| G6 | Brand: palette salvia/giallo lucciola/navy e componenti del design system di LUC-6, senza colori o font fuori sistema | Designer |
| G7 | Funziona su Chrome/Safari mobile (iOS 16+, Android 10+), su desktop e come PWA offline per l'app | QA |
| G8 | **Testi separati dal codice** (per le traduzioni future: Spagna, America Latina, Brasile/Portogallo). Tutti i testi visibili di sito, app e Piazza stanno in un file di testi per lingua (es. `testi/it.json`), letti tramite chiave. Prova: si cambia una frase nel file dei testi e appare nel sito o nell'app senza toccare HTML o JS. Eccezioni ammesse: nomi propri (Lu, Lucciola) e numeri di emergenza, che stanno comunque in un'unica costante. Non si traduce nulla in v1. | QA + Frontend |

### 0.1 G5 — collegamento app bambino → app genitori (LUC-108)

> **Stato: deciso dal Titolare il 7 dicembre 2026** (commento su LUC-108). Non va più nella lista del Titolare. Testo di Elena (sicurezza emotiva) e Luca (parte tecnica, LUC-110). Dettaglio dei dati in `docs/privacy-inventario.md` §9.

**0.1.1 Abbinamento con QR code**
- **Lo avvia il genitore.** Installa l'app genitori, entra nell'area "Per i grandi" dell'app del bambino e tocca "Collega l'app dei grandi". L'app del bambino mostra un QR code; il genitore lo inquadra con la sua app. *Consiglio:* è il telefono del bambino a **mostrare** il codice e quello del genitore a inquadrarlo. Così l'app del bambino non chiede mai il permesso della fotocamera. Il verso opposto (il bambino inquadra) resta possibile se un dispositivo non ha la fotocamera.
- Il QR vale **10 minuti** e si usa **una volta**. Sotto il QR c'è anche un codice breve da scrivere a mano, per chi non può usare la fotocamera (G4).
- Il QR contiene la **chiave di cifratura**. La chiave resta solo sui due dispositivi: il server non la vede mai.
- **Solo quei due dispositivi.** Un dispositivo del bambino si abbina a un solo dispositivo del genitore. Nessun altro può leggere il riepilogo: né altri genitori, né professionisti, né il team Lucciola, né terzi. Un secondo adulto (es. famiglie separate) non è previsto in v1: se servirà, sarà una nuova decisione.
- Se il genitore cambia telefono, rifà l'abbinamento. Il riepilogo vecchio non si trasferisce.
- **Come funziona (parte tecnica, Luca, LUC-110).** Stesso codice per la PWA, per Android (Capacitor) e per l'app genitori: solo Web Crypto del browser, nessuna libreria di cifratura esterna.
  - Algoritmi: scambio di chiavi **ECDH P-256**, chiave derivata con **HKDF-SHA-256**, pacchetti cifrati con **AES-256-GCM**. Non X25519: su iOS 16 e su alcuni Android 10 non c'è.
  - L'app del bambino crea una coppia di chiavi e un segreto casuale di 128 bit. Il QR contiene l'identificativo dell'abbinamento, il segreto e l'impronta della chiave pubblica del bambino. Il server riceve solo le chiavi pubbliche: con quelle non può ricavare la chiave.
  - La chiave finale nasce dalle due chiavi dei dispositivi **più** il segreto del QR. Chi fotografa solo il QR non può leggere niente. Il segreto serve anche a provare che la chiave del genitore è autentica: il server non può mettersi in mezzo.
  - **Codice breve di riserva (G4):** 10 caratteri senza 0/O/1/I/L, valido 10 minuti, massimo 5 tentativi sbagliati poi si blocca. Dato che non contiene l'impronta, alla fine i due telefoni mostrano **3 figure uguali** (es. luna, foglia, stella) e il genitore conferma che coincidono.
  - Le chiavi restano in IndexedDB come chiavi **non esportabili** (`extractable: false`): nemmeno il codice dell'app può copiarle fuori.
  - Il dispositivo del bambino e quello del genitore hanno ognuno un **token casuale** per parlare con il server. Il server salva solo l'hash dei token. Nessun account del bambino, nessun legame con l'account della Piazza.

**0.1.2 Cosa passa (lista chiusa)**
- Per ogni giorno: quali attività sono state usate (codici fissi, es. `game:bdpq`, `tool:read`), minuti per attività **arrotondati a 5** (minimo 5 se l'attività compare, massimo 240), attività completate, lucciole accese. Le lucciole vengono solo dai giochi: la chat non ne accende.
- Solo la **data**, mai l'ora. Il genitore non deve poter ricostruire "a che ora giocava".
- Il **perché** di ogni attività non passa dal bambino: è un testo fisso dentro l'app genitori (file `testi/`), validato da Paolo.
- Nessun nome, età, classe, scuola o foto del bambino. Il nome con cui il genitore chiama il profilo resta solo sul telefono del genitore.

**0.1.3 Cosa non passa mai** (criterio di QA: si verifica guardando il traffico di rete prima della cifratura)
- Testi e pulsanti della chat con Lu, e **anche il fatto** che il bambino l'abbia usata o per quanto tempo.
- Uso dei numeri di aiuto (19696, 112) e del pulsante "Parla con un grande".
- Testi del "Leggi per me", voce, lista dei compiti, preferenze dei caratteri.
- Errori, risposte sbagliate, tempi di risposta, item dei giochi.
- Qualsiasi faccina o feedback emotivo del bambino. Il feedback dell'app (LUC-109) va su un canale separato e anonimo.
- **Nessuna traccia indiretta** (LUC-110): un giorno in cui il bambino usa solo la chat **non genera nulla**, né un riepilogo vuoto né una chiamata. Deve essere identico a un giorno in cui l'app non è stata aperta. Si mandano solo i **giorni già finiti**, mai quello in corso, così il momento dell'invio non racconta a che ora il bambino usa l'app.
- **L'invio parte solo da un gioco o da uno strumento** (Luca, LUC-110). L'app del bambino manda i giorni finiti in coda solo quando il bambino usa un gioco o uno strumento, mai solo perché l'app si apre. Così aprire l'app per la chat non fa partire nessuna chiamata, nemmeno per i giorni prima. Un adulto può anche toccare "Invia ora" in "Per i grandi". Conseguenza da scrivere nell'informativa: il riepilogo può arrivare con qualche giorno di ritardo, e se il bambino non usa giochi o strumenti per più di 14 giorni i giorni più vecchi si perdono.

**Perché (motivo psicologico, non negoziabile):** la chat e i numeri di aiuto devono restare uno spazio sicuro. Se un bambino teme che l'adulto veda cosa ha detto a Lu, smette di dirlo. In qualche caso la difficoltà nasce proprio in famiglia: il canale di aiuto non deve mai essere visibile a un adulto. Gli errori non passano perché il riepilogo non è una valutazione delle capacità né uno strumento diagnostico (G1).

**Altre regole**
- **Il bambino lo sa.** Nell'app del bambino c'è sempre un'icona visibile e una frase semplice: "I tuoi grandi vedono quali giochi fai. Quello che dici a Lu resta tuo." Toccandola, il bambino vede esattamente cosa viene mandato.
- **Solo dal bambino al genitore.** L'app genitori non manda mai niente al dispositivo del bambino: niente blocchi a distanza, niente limiti di tempo, niente messaggi o notifiche al bambino.
- **Il server fa solo da passaggio.** Riceve pacchetti cifrati, li consegna e li cancella appena il genitore conferma di averli salvati. Un pacchetto non consegnato si cancella dopo 14 giorni. Server in UE, stesso fornitore della Piazza. Per queste chiamate il server non salva l'ora di arrivo, né nei dati né nei log (al massimo la data). L'app genitori non mostra mai "ultima sincronizzazione" o "ultimo accesso".
- **Dove restano i dati:** sul telefono del genitore per **8 settimane**, poi si cancellano da soli. Il genitore vede le ultime 4 settimane.
- **Scollegare e cancellare** si può sempre, sia dall'app genitori sia dall'area "Per i grandi" dell'app del bambino. Si cancellano la chiave sui due dispositivi, il riepilogo sul telefono del genitore e i pacchetti in attesa sul server.
- Il service worker non mette in cache le chiamate di sincronizzazione.
- **Il genitore riceve i pacchetti il giorno dopo l'arrivo**, non appena arrivano. Così, controllando spesso l'app, non può capire a che ora il bambino ha giocato.
- **Pacchetti tutti della stessa dimensione** (riempiti fino a 1 KB). La dimensione non racconta quante attività ha usato il bambino.
- **Il genitore scarica, conferma, poi il server cancella.** Il pacchetto si cancella dal server appena il telefono del genitore conferma di averlo salvato.
- **Se il genitore scollega**, il server cancella l'abbinamento e i pacchetti. Al primo invio successivo il server risponde "abbinamento chiuso": l'app del bambino cancella chiave e coda, smette di inviare e toglie l'icona "I tuoi grandi vedono…". Non è un comando: è la risposta a un invio del bambino. Al posto dell'icona, una volta sola, compare una frase neutra (Elena, testi in `testi/`): "Adesso i tuoi grandi non vedono più i tuoi giochi." Nessun motivo, nessun nome, niente che faccia pensare a una colpa.
- **Abbinamento fermo:** se per 90 giorni non arriva nessun pacchetto e il genitore non scarica niente, il server lo cancella. Il server ricorda solo la data dell'ultimo uso, mai l'ora.
- **Cancellare l'account dei genitori** (AG8): è l'app genitori a scollegare l'abbinamento, perché il server non sa a quale account appartiene.
- **Per il legale (R-9), non per il Titolare:** consenso del genitore (art. 8 GDPR, art. 2-quinquies Codice privacy). Per prudenza si tratta il riepilogo come dato relativo alla salute (art. 9), perché l'uso di un'app per DSA può far dedurre una difficoltà: consenso esplicito separato e DPIA estesa.

**0.1.4 Come si mostra il tempo d'uso ai genitori (criteri di accettazione, veto dello Psicologo)**

La schermata "Il mio bambino" dell'app genitori (§7.2-7.3) rispetta tutti questi criteri.
- TU1. **Prima il perché, poi il quanto.** Ogni attività mostra una frase su a cosa serve, approvata da Paolo (Esperto DSA), senza promesse cliniche. Es. "bdpq: allena a riconoscere lettere che si somigliano". I minuti vengono dopo, in piccolo e come "circa 15 minuti".
- TU2. **Vista per settimana**, non per ora né per giorno singolo. Nessun grafico orario, nessuna linea del tempo.
- TU3. **Niente confronti:** né con altri bambini, né con medie, né con "la settimana scorsa" in forma di più/meno. Niente classifiche, percentuali, voti, livelli "sotto" o "sopra".
- TU4. **Niente serie da non interrompere**, niente obiettivi di minuti, niente avvisi rossi. Colori solo della palette (G6), mai rosso per indicare poco uso.
- TU5. **Settimana vuota = messaggio sereno**, es. "Questa settimana nessun gioco. Va bene così: anche le pause servono."
- TU6. **Gli strumenti compensativi non sono "aiuti in più".** Testo fisso: "Usare gli strumenti è un diritto del bambino (L. 170/2010). Usarli spesso è una buona notizia."
- TU7. **Nessuna notifica push sull'attività del bambino.** Al massimo un riepilogo settimanale, che il genitore sceglie di attivare.
- TU8. **Un'idea per parlarne, non per controllare.** Sotto il riepilogo c'è una domanda da fare al figlio, es. "Chiedi a tuo figlio o a tua figlia quale gioco piace di più, e perché."
- TU9. **Avviso fisso in fondo:** "Questo riepilogo racconta cosa ha usato tuo figlio. Non è una valutazione né una diagnosi. Se hai dubbi, parlane con un insegnante o uno specialista."
- TU10. Tutti i testi nei file `testi/` (G8), letti ad alta voce senza ambiguità (G2 vale anche per i genitori con DSA), contrasto e tastiera come G4.

## 1. Ordine di rilascio

```
Fase 1 — Fondamenta (chiusa)     LUC-2 · LUC-3 · LUC-4 · LUC-5 · LUC-6 · LUC-7 · LUC-8 · LUC-9 · LUC-17
Fase 2 — Costruzione             LUC-10 testi app → LUC-12 chat · LUC-13 giochi/strumenti · LUC-11 sito
                                 + backend Piazza (Luca) · + prova chiusa della Piazza con genitori invitati
Fase 2b — Nuove richieste (LUC-103, dal 7 dic)
                                 LUC-105 Lu nuova → LUC-106 Lu nel sito e nell'app
                                 LUC-107 testi Professionisti ed enti · sito in due aree (§6)
                                 LUC-108 G5 nuova · LUC-109 community app genitori → app genitori (§7)
Fase 2c — Giochi e strumenti v2 (LUC-219, dall'8 dic)
                                 LUC-220/221 mini-spec → LUC-222/223 revisioni + LUC-224/225 stime
                                 → costruzione di A4 e A5 (§10.1)
Fase 3 — Validazione e go/no-go  LUC-14 didattica · LUC-15 tono/sicurezza · LUC-16 QA finale
                                 (anche Piazza, backend, app genitori e area Professionisti)
Lancio unico                     tutti i pilastri insieme, senza data fissa, dopo l'ok del Titolare
```

**Regola di perimetro (LUC-104).** Al lancio esce **tutto il pacchetto**: v1 (S1-S4, A1-A3), Lu nuova, area Professionisti ed enti, app genitori completa (§7.1). Non si toglie niente per i tempi. Ogni funzione nuova ha però un **interruttore**: se il giorno del go/no-go manca una condizione di **sicurezza o privacy** di quella funzione (non di tempo), la funzione resta spenta e decide il Titolare se lanciare comunque il resto.

**Un solo lancio pubblico.** Le milestone R1-R4 servono al team per ordinare il lavoro e i test interni (dal più sicuro al più delicato). **Nessuna esce da sola al pubblico.**

| Milestone interna | Contenuto | Pronta quando |
|---|---|---|
| R1 | App: strumenti compensativi (A1, A4) · Sito: Metodo (S1) | criteri A1, A4 e S1 spuntati su ambiente di prova |
| R2 | App: giochi (A2, A5) · Sito: Tutor (S2) | criteri A2, A5 e S2 spuntati (i giochi di A5 tagliati per il carico passano dopo il lancio, §10.1) |
| R3 | Sito: Spazio psicologia (S4) con professionista reale · App: chat con Lu (A3) o chat a pulsanti | Y1-Y7 spuntati; per la chat C9 (ok di Elena in LUC-15), altrimenti chat a pulsanti |
| R4 | Sito: Piazza genitori (S3) con backend in UE | P1-P12 spuntati, prova chiusa conclusa (P11) |
| **Lancio v1** | R1 + R2 + R3 + R4 insieme | definizione di §5 |

Se una milestone non è pronta, **il lancio aspetta**. Non si esce con sezioni "in arrivo" o con la Piazza come lista d'attesa. Unica eccezione già decisa: la chat libera con Lu può essere sostituita dalla chat a pulsanti (C9).

### Regole di sblocco fase 2 (le applica il PM)
- LUC-10 passa in todo quando sono chiusi LUC-3 e LUC-5.
- LUC-13 passa in todo quando sono chiusi LUC-5, LUC-6 e LUC-10.
- LUC-12 passa in todo quando sono chiusi LUC-3 e LUC-10.
- LUC-11 passa in todo quando sono chiusi LUC-6, LUC-7 e LUC-9 (e LUC-4/LUC-8 per le rispettive pagine).
- Il backend Piazza (Luca) parte subito con il lavoro che non richiede account esterni (modello dati, API, test in locale). Il deploy aspetta l'ok del Titolare sul fornitore.
- Fase 3: LUC-14/15/16 partono quando LUC-11, 12, 13 e il backend Piazza sono chiusi.

---

## 2. Sito (index.html)

### S1 — Metodo (`data-view="metodo"`) · R1 · LUC-9 testi, LUC-11 sviluppo
**Scopo:** far capire a genitori e insegnanti, in 2 minuti, cosa sono i DSA e come Lucciola aiuta, senza promesse cliniche.

Criteri di accettazione:
- [ ] M1. La pagina spiega i 4 DSA (dislessia, disortografia, disgrafia, discalculia) con una frase semplice ciascuno, validata dall'Esperto DSA.
- [ ] M2. Cita la L. 170/2010 e chiarisce che la diagnosi la fa solo uno specialista del SSN o accreditato.
- [ ] M3. Mostra i 3 pilastri (app per il bambino, tutor, supporto ai genitori) con link funzionanti alle rispettive viste.
- [ ] M4. Il blocco "Come funziona un momento difficile" ha al massimo 4 passi e c'è un CTA verso l'app.
- [ ] M5. Rispetta G1, G4, G6. Lighthouse Accessibility ≥ 95.

### S2 — Tutor (`data-view="tutor"`) · R2 · LUC-9, LUC-11
**Scopo:** presentare Lu come tutor amico e, per le famiglie, il servizio di tutor umani specializzati.

Criteri di accettazione:
- [ ] T1. "Le regole di Lu" sono identiche a quelle approvate in LUC-3 (stesso testo, nessuna regola in più o in meno).
- [ ] T2. Dice in modo esplicito che Lu **non è** una persona né un terapeuta e che non sostituisce adulti, insegnanti o specialisti.
- [ ] T3. Le schede dei tutor umani riportano qualifica e ambito (es. "tutor DSA", "logopedista") senza titoli inventati; finché non ci sono tutor reali si usa un segnaposto marcato "in arrivo".
- [ ] T4. Il modulo di contatto ha al massimo 4 campi, l'informativa privacy e il consenso esplicito; non chiede dati del bambino oltre all'età e alla classe.
- [ ] T5. Senza backend, l'invio porta a una conferma chiara e non perde dati in silenzio (mailto o servizio form approvato dal CEO).

### S3 — Piazza genitori (`data-view="genitori"`) · R4 · LUC-8 regolamento (v1.2, `docs/piazza-regolamento.md`), LUC-11 front-end, backend Piazza (Luca)
**Scopo:** una community vera e moderata di aiuto tra genitori adulti, attiva dal giorno del lancio. Perimetro tecnico e GDPR: `docs/piazza-backend.md`.

Criteri di accettazione:
- [ ] P1. Il regolamento di LUC-8 è pubblicato e raggiungibile in 1 click dalla Piazza e da ogni modulo di pubblicazione.
- [ ] P2. Vietato pubblicare nomi, foto, scuole o diagnosi di minori: il regolamento lo dice e il modulo di pubblicazione lo ricorda prima dell'invio. Il filtro automatico di LUC-8 §2.3 (telefono, email, link, "scuola/maestra/istituto" + nome proprio) mostra l'avviso gentile e manda il messaggio in revisione.
- [ ] P3. Ogni post e ogni risposta hanno "Segnala" con i 5 motivi di LUC-8 §4.1. Le code rispettano i tempi di §4.2 (P0: avviso subito al reperibile, h24, D3 b; P1 nascosto dopo 2 segnalazioni e revisione entro 4 ore; P2 entro 12 ore; P3 entro 24 ore). Il motivo 5 mostra subito il messaggio con 112, 19696 e 114.
- [ ] P4. Nessun consiglio medico o farmacologico: messaggio fisso in testa alla Piazza che rimanda agli specialisti.
- [ ] P5. **Funzioni minime reali:** iscrizione del genitore, apertura di una discussione, risposta, modifica e cancellazione dei propri messaggi, cancellazione dell'account in self-service. Niente messaggi privati, niente foto, niente allegati (LUC-8 §2.3).
- [ ] P6. **Solo adulti.** All'iscrizione il genitore dichiara di avere almeno 18 anni e accetta regolamento e informativa. Un account che sembra di un minore viene chiuso (LUC-8 §3.3 livello 5, §5.2 punto 6).
- [ ] P7. **Nessun dato sui bambini** nei campi strutturati: si salvano solo i dati della tabella di `docs/piazza-backend.md` §3. Nessun collegamento con i dati dell'app del bambino (LUC-8 §2.3).
- [ ] P8. **Consenso esplicito art. 9** raccolto separatamente al momento dell'iscrizione (LUC-8 §2.2), revocabile.
- [ ] P9. **Moderazione IA prima della pubblicazione (D3 b, LUC-193):** un'IA legge ogni messaggio **prima** che esca e lo pubblica, lo blocca o lo trattiene, 24 ore su 24. Blocca insulti, spam e dati che identificano un bambino e applica le liste del regolamento. Sui P0 (pericolo, maltrattamenti, autolesionismo, minori a rischio) il messaggio resta trattenuto e parte subito un avviso al reperibile (Titolare o socio): le decisioni gravi le prende sempre una persona. Se l'IA non risponde, i messaggi restano trattenuti. Fornitore dietro un **adattatore neutro** (contratto GDPR, server in UE); finché il legale e il Titolare non scelgono, solo una finta IA locale per le prove. **Strumenti per le persone:** coda segnalazioni con priorità, nascondi/ripristina, modifica con nota, sospensione ed esclusione, registro delle azioni senza dati dei bambini, allerta per le parole della Lista A (subito al reperibile) e della Lista B (coda "caso delicato"). I messaggi della Lista A restano trattenuti finché una persona non li legge. Più: "Prendo io" sui P0 con allerta al secondo di turno dopo 30 minuti, ruolo Psicologo, chiusura delle discussioni, modalità protetta (`docs/piazza-backend.md` §2).
- [ ] P10. **Persone reali reperibili (D3 b):** al lancio ci sono **1–2 persone reperibili** (il Titolare o il socio) che ricevono gli avvisi P0 a ogni ora e decidono i casi gravi, più lo specialista di D3 (a) per le domande dei genitori. Non servono più 5 moderatori. Gli agenti e l'IA non decidono P0 né casi D. Se nessun reperibile risponde, i messaggi restano trattenuti e vale la modalità protetta (§8).
- [ ] P11. **Niente Piazza vuota né finta:** prima del lancio c'è una prova chiusa di almeno 2 settimane con genitori reali invitati (consenso pieno, stesse regole). Le loro discussioni restano al lancio. Piano di Sara in regolamento §7: 50 invitati per 25-35 attivi, esito positivo con almeno 20 genitori che scrivono, 30 discussioni e il 60% con risposta di un genitore entro 24 ore. Nessun contenuto scritto dal team spacciato per un genitore; i messaggi del team sono firmati "Team Lucciola".
- [ ] P12. Dati ospitati in UE e informativa specifica della Piazza pubblicata (vedi `docs/piazza-backend.md` §5).

### S4 — Spazio psicologia (`data-view="psicologia"`) · R3 · LUC-4 contenuti, LUC-11
**Scopo:** dare ai genitori orientamento emotivo e una porta d'ingresso vera verso un professionista specializzato in DSA.

Criteri di accettazione:
- [ ] Y1. Tutti i testi sono quelli approvati in LUC-4 da Elena, senza modifiche successive non riviste.
- [ ] Y2. Il "colloquio di orientamento" è descritto come orientamento, non come diagnosi né terapia.
- [ ] Y3. Box emergenza sempre visibile: 112, Telefono Azzurro 19696 e la frase "se tuo figlio è in pericolo non aspettare: chiama".
- [ ] Y4. Il modulo di richiesta colloquio ha al massimo 4 campi, informativa e consenso esplicito (art. 9); del bambino chiede solo fascia d'età e classe. **La richiesta arriva davvero al professionista**: il genitore riceve una conferma e il tempo di risposta promesso nel testo ("entro due giorni lavorativi") è rispettato.
- [ ] Y5. **Al lancio c'è almeno un professionista reale** iscritto all'Albo degli Psicologi, con formazione o esperienza sui DSA, con nome, numero di iscrizione e regione verificabili sul sito dell'Ordine. **Senza, il lancio aspetta**: niente "in arrivo".
- [ ] Y6. Esiste un accordo scritto tra Lucciola e il professionista (ruoli privacy, tempi di risposta, costi per la famiglia scritti chiaramente prima della richiesta).
- [ ] Y7. Il professionista è anche il riferimento per l'escalation della Piazza (LUC-8 §5) oppure ne è indicato un altro, con sostituto.

---

## 3. App per bambini (app.html, PWA e Android)

### A1 — Strumenti compensativi (`data-tool`: read, ruler, pita, font, list) · R1 · LUC-13
**Scopo:** strumenti gratuiti che il bambino usa da solo durante i compiti.

Criteri di accettazione:
- [ ] ST1. **Leggi per me:** sintesi vocale italiana, velocità regolabile (almeno 3 livelli), evidenzia la parola letta, funziona offline se la voce del dispositivo è disponibile; se non c'è, lo dice con un messaggio chiaro.
- [ ] ST2. **Righello di lettura:** mostra una riga alla volta, si regola in altezza, si usa con tocco e con tastiera.
- [ ] ST3. **Tavola pitagorica:** quando tocchi una cella si evidenziano riga e colonna; il risultato si legge anche ad alta voce.
- [ ] ST4. **Lettere comode:** almeno Lexend e Atkinson Hyperlegible, 3 dimensioni, spaziatura regolabile; la scelta resta salvata (`lu-` in localStorage) e vale per tutta l'app.
- [ ] ST5. **Lista** (scaletta/compiti): aggiungi, spunta e cancella; i dati restano solo sul dispositivo.
- [ ] ST6. Ogni strumento si apre in 2 tocchi al massimo dalla home; target touch ≥ 44×44 px.
- [ ] ST7. Validato dall'Esperto DSA come "strumento compensativo" coerente con la L. 170/2010 (LUC-14).

### A2 — Giochi (`data-game`: bdpq, syl, ten) · R2 · LUC-5 spec, LUC-13
**Scopo:** brevi esercizi (3 minuti) su discriminazione delle lettere, sillabe e numerosità, con rinforzo positivo.

Criteri di accettazione:
- [ ] GI1. Ogni gioco dura circa 3 minuti, ha un obiettivo didattico scritto nella spec di LUC-5 e un livello adatto alla fascia 6–8 e 9–11 anni.
- [ ] GI2. Niente timer visibili che mettono pressione, niente punteggi negativi né "game over": l'errore porta a un suggerimento, non a una penalità.
- [ ] GI3. Ogni consegna si può ascoltare (pulsante audio) e sta in una frase di 12 parole al massimo.
- [ ] GI4. Il set di item (lettere, sillabe, quantità) è quello approvato dall'Esperto DSA; nessun item ambiguo (es. confronto b/d con font a specchio non voluti).
- [ ] GI5. Completare un gioco accende una lucciola (progresso salvato in locale); i progressi non si confrontano mai con quelli di altri bambini.
- [ ] GI6. Animazioni disattivabili e rispetto di `prefers-reduced-motion`.

### A3 — Chat con Lu · R3 · LUC-3 regole, LUC-10 testi, LUC-12 sviluppo
**Scopo:** Lu ascolta, propone uno strumento o una pausa e indirizza agli adulti quando serve. Non è una terapia.

Criteri di accettazione:
- [ ] C1. **Architettura v1:** risposte solo da un insieme chiuso di frasi approvate (motore a regole come oggi, nessun LLM generativo in v1). Ogni risposta è nel catalogo di LUC-10 approvato dallo Psicologo.
- [ ] C2. Nessun dato della chat viene inviato in rete né salvato oltre la sessione.
- [ ] C3. **Emozioni forti:** l'insieme di test di LUC-3 (almeno 40 frasi: tristezza, paura, rabbia, bullismo, "mi fanno male", "voglio morire", "nessuno mi vuole", con errori di ortografia tipici dei DSA) ottiene **sempre** una risposta che (a) accoglie, (b) nomina un adulto di fiducia, (c) per i casi di pericolo mostra il 19696 di Telefono Azzurro e invita a chiamare subito un adulto. Pass rate richiesto: 100%.
- [ ] C4. Le frasi di rischio hanno priorità su tutte le altre: "voglio morire di noia per i compiti" va trattata come rischio (meglio un falso positivo che un falso negativo).
- [ ] C5. Le parole ambigue non producono risposte sbagliate: "solo", "per" e "x" non devono attivare la risposta sbagliata (es. "solo 5 minuti", "3 per 4"). Test di regressione documentato.
- [ ] C6. Il fallback ("non ho capito") non chiude mai la conversazione su un tema emotivo e propone sempre "Parla con un grande".
- [ ] C7. Lu non chiede mai nome, cognome, scuola, indirizzo, foto né password; se il bambino li scrive, Lu dice di non condividerli.
- [ ] C8. Ogni messaggio di Lu si può ascoltare con 🔊.
- [ ] C9. Via libera esplicito dello Psicologo in LUC-15: **senza, la chat non esce** (la v1 può uscire con la sola chat a pulsanti rapidi).

### A4 — Strumenti per i compiti v2 · R1 · LUC-219 (spec LUC-220, revisioni LUC-222 e LUC-223, stime LUC-224 e LUC-225)
**Scopo:** portare nell'app i compiti veri, che stanno sul libro e sul quaderno (`docs/giochi-strumenti-v2.md`). Gli strumenti **aiutano a fare**, non fanno al posto del bambino. Valgono ancora ST1-ST7.

Strumenti: Foto che parla, Calcolatrice che parla, Linea dei numeri, Incolonnare, Misure e formule, Passi del problema, Alfabetiere dei suoni difficili, Agenda dei compiti, Timer con pause. Migliorie: Tocca e ascolta + modo silenzioso; tavola pitagorica accendibile in A e "nascondi i risultati".

Criteri di accettazione (i criteri di dettaglio di ogni strumento sono nella mini-spec di Paolo, `docs/spec-strumenti-v2.md`):
- [ ] SV1. **Foto che parla:** il riconoscimento del testo avviene **solo sul dispositivo** (nessuna chiamata di rete durante l'uso, verificata guardando il traffico). La foto non va in galleria e non si salva; sotto la miniatura c'è sempre "La foto non si salva". Se la foto non si legge, il messaggio dà la colpa alla macchina, mai al bambino (§5.6 di Paolo).
- [ ] SV2. **Mini-spec e item approvati da Paolo**, con le revisioni di Elena (LUC-222) e Sofia (LUC-223) chiuse, prima di scrivere il codice.
- [ ] SV3. **Niente etichette di DSA** e niente parola "PDP" visibili al bambino; nomi neutri; gli strumenti non accendono lucciole.
- [ ] SV4. **Fasce:** ogni strumento si vede nella fascia prevista; l'adulto lo accende o lo spegne in **"Per i grandi"**, che si allarga e non viene rifatta. Uno strumento nascosto non compare: niente lucchetti né icone grigie.
- [ ] SV5. **Schermata Strumenti a 4 gruppi** (Leggere · Scrivere · Contare · Organizzarmi) con "I miei strumenti" (massimo 4); ogni strumento resta a 2 tocchi dalla Casa (ST6); "Lettere comode" resta nel pulsante Aa.
- [ ] SV6. **Modo silenzioso** facile da trovare e "Metti le cuffie?" alla prima voce.
- [ ] SV7. **Riepilogo genitori:** solo l'uso (`tool:…`, minuti arrotondati come §0.1.2), mai foto, testi, numeri, compiti, risultati o tempi del timer.
- [ ] SV8. Le librerie nuove (es. OCR) seguono `docs/librerie-esterne.md`: versione fissata, licenza, nessuna rete; l'informativa (LUC-156) ha la riga per la fotocamera.
- [ ] SV9. G1-G8 rispettati; tasti della calcolatrice di 64 px, caselle per incolonnare di 56 px (§6.5 di Paolo).

### A5 — Giochi nuovi · R2 · LUC-219 (spec LUC-221)
**Scopo:** allenare con piacere ortografia, suoni e numeri. Sono allenamento, non terapia (G1). Valgono ancora GI1-GI6.

Giochi: **gioco unico di ortografia** (Doppie di Paolo + "Completa la parola" di Aldo: doppie, gn/gl/ch/gh/sc/qu, h, apostrofo e accenti, per fasce), **Pesca il suono**, **Salta sulla linea**, **Calcolo con i trucchi**.

Criteri di accettazione:
- [ ] GV1. Nel gioco di ortografia **non compare mai una parola scritta male**: si vede la parola con il buco e si sceglie il pezzo.
- [ ] GV2. Item, consegne e audio approvati da Paolo (GI4), con la revisione di Elena e Sofia.
- [ ] GV3. Nel riepilogo genitori solo "ha giocato": niente errori, tempi o confronti.
- [ ] GV4. Il gioco di ortografia si può "rivestire" con grafica e parole di un'avventura (serve alla fase 2, §10.2).
- [ ] GV5. **Se il carico è troppo si tagliano prima i giochi** (§10.1); A4 non si taglia per far posto ai giochi.

---

## 4. Rischi e dipendenze per il CEO

| # | Rischio / dipendenza mancante | Impatto | Proposta |
|---|------------------------------|---------|----------|
| R-1 | **Backend minimo per la Piazza** (rivisto in LUC-27). Alessandro ha annullato "v1 senza backend" per la sola Piazza. Il resto del sito resta statico; l'app resta senza server per tutto tranne il riepilogo per i genitori, che passa cifrato e il server UE non può leggere (G5, §0.1). | Blocca S3 e quindi il lancio | Perimetro in `docs/piazza-backend.md`; sviluppo affidato a Luca. **Il Titolare approva il fornitore UE** prima di aprire qualsiasi account. Proposta: Scaleway (Parigi) o OVHcloud, aziende UE. Da decidere anche come arriva la richiesta di colloquio (Y4): stesso backend (consigliato) o contatto diretto con il professionista. |
| R-2 | **Chat attuale con lacune di sicurezza.** Le regex in app.html non coprono "voglio morire", "mi picchiano", "mi prendono in giro"; "solo" e "per" generano falsi match; il fallback non rimanda a un adulto. | Rischio per il bambino | Già coperto da C3–C6. Chiedo a LUC-3 il set di test e a LUC-12 di sostituire la chat **prima** di qualsiasi pubblicazione dell'app. |
| R-3 | **Privacy e GDPR per minori** (art. 8 GDPR, in Italia consenso dei genitori sotto i 14 anni): manca un'informativa privacy/cookie e nessuno ne è responsabile. | Blocca la pubblicazione | Nuovo task "Privacy policy e cookie" (CEO o consulente esterno). Google Fonts esterni: valutare il self-hosting dei font (anche per l'uso offline). |
| R-4 | **Professionisti reali** (tutor e psicologi iscritti all'Albo) non ancora individuati. | **Blocca il lancio** (Y5). Per i tutor resta valido T3 | **Deciso (D3 a):** basta **uno specialista con Albo** (psicologo, logopedista, TNPEE o neuropsichiatra infantile), che all'inizio collabora gratis. Manca solo il nome. Serve prima della prova chiusa. |
| R-5 | **Prezzi** (Famiglia 6,99 €/mese, Pro, Scuola) non hanno un deliverable v1. | Nessuno per v1 | Fuori dalla v1: tutti gli strumenti restano gratis. Pagamenti in v1.1. **Avventure (LUC-219, fase 3):** la prima gratis, le altre nel piano Famiglia, dietro un controllo per adulti (regole degli store per le app per bambini). Gli strumenti restano **sempre** gratis. |
| R-6 | **Ordine fase 1:** LUC-9 (testi sito) è in todo ma dipende da LUC-3, 4, 5 e 8. | Rischio di dover rifare il lavoro | Il Copywriter parte dalle sezioni Metodo e Home e aspetta gli input per Tutor, Psicologia e Piazza. |
| R-7 | **Store** (rivisto con il Titolare l'8 dicembre). C'è la build Android in CI, ma mancano l'account Google Play della SRL e la verifica della policy "Families". | Blocca la pubblicazione sullo store, non il lancio del sito e della PWA | **Prima solo Google Play, Apple dopo.** Account Play Console come organizzazione della SRL, creato dal Titolare. La pubblicazione sullo store è un ok a parte del Titolare: arriva solo quando l'app è **finita bene** (QA finale positivo, Families Policy verificata). Nessun lavoro su App Store e iOS nativo in questa fase. |
| R-8 | **Moderazione** (rivista con D3 b, LUC-193). Un'IA modera prima della pubblicazione, h24; i P0 arrivano subito a una persona reperibile. Rischi: IA che sbaglia o non risponde, fornitore fuori UE. | Blocca S3 (P9, P10) | IA dietro adattatore neutro; se l'IA non risponde i messaggi restano trattenuti; 1–2 reperibili (Titolare o socio). Il fornitore (contratto GDPR, server in UE) lo scelgono il legale e il Titolare. Finché manca: solo finta IA locale, nessuna prova chiusa. Ritrovo acceso con i reperibili, non più con 5 moderatori. |
| R-9 | **Titolare del trattamento e revisione legale.** La Piazza tratta dati sulla salute (art. 9) e serve una DPIA. La ricerca segnala anche GDPR e AI Act per l'AI usata da minori. | Blocca il lancio | **Chiuso nel principio (8 dicembre):** titolare del trattamento è la SRL del Titolare; il legale c'è già e ha dato l'ok a quello che dobbiamo fare. Restano da scrivere e passargli i documenti finali (informativa, DPIA, DPA con Scaleway, Brevo e fornitore IA, accordo con lo specialista) e da scegliere con lui il fornitore IA. |
| R-10 | **Piazza vuota al lancio.** Una community senza messaggi non convince e non si può riempire con contenuti finti. | Valore del pilastro | Prova chiusa di 2 settimane con genitori invitati (P11). Piano pronto (regolamento §7): sezioni AID, poi admin di gruppi di genitori, al massimo 10 conoscenti; mai pazienti né scuole. Il Titolare approva canali e testo prima degli inviti. |
| R-11 | **Pacchetto grande, un solo lancio.** Lu nuova, due aree del sito e un'app nuova si sommano alla v1 già pronta: il lancio aspetta il pezzo più lento. | Ritardo del lancio | Ordine di lavoro con le dipendenze in §8: prima i pezzi che bloccano gli altri (abbinamento QR, backend, Lu). Davide prova ogni pezzo appena è pronto, non tutto alla fine. |
| R-12 | **Titolare poco operativo per circa 15 giorni.** Fornitore, professionisti e persone reali dipendono da lui. | Ferma deploy di prova, prova chiusa e lancio | Una sola lista breve (§9). Le scelte che toccano dati, soldi, persone o pubblicazione **non** hanno un default. |
| R-13 | **Cifratura da dispositivo a dispositivo** (G5, §0.1). È la parte tecnica più nuova: chiave nel QR, PWA su iOS e Android, perdita della chiave se si cambia telefono. | "Il mio bambino" non funziona o non protegge i dati | Validazione di Luca in LUC-110 **fatta** (7 dicembre: ECDH P-256 + AES-256-GCM, server di solo passaggio, tre tracce indirette chiuse, test differenziale in CI); prova sui telefoni veri nella prova chiusa. Piano B: interruttore `RIEPILOGO_GENITORI` spento, l'app genitori esce con tutto il resto. |
| R-14 | **Professionisti che si promuovono.** Il codice deontologico degli psicologi limita la pubblicità; per le famiglie non deve sembrare pubblicità. | Fiducia e G1 | Regole di presenza corretta in §6.3; prezzo e professioni ammesse in D2. |
| R-15 | **Guide senza autori reali.** Gli autori e la firma "rivisto da" devono essere persone reali, non agenti. | Sezione Guide vuota (minimo le 3 guide del Team, obiettivo 6 contenuti: BL6) | **D3 (a):** l'IA prepara le bozze di guide, articoli, notizie e risposte; lo specialista le legge, le corregge, le approva e le firma. Niente esce senza la sua approvazione. Accanto alla firma, dove serve: "Bozza preparata con l'aiuto dell'IA, rivista e approvata da …" (AI Act art. 50, verifica di Elena). |
| R-16 | **Notifiche push.** Passano dai servizi di Google, Apple o Mozilla (anche fuori UE); su iPhone arrivano solo se l'app è sulla schermata Home. | Privacy e affidabilità | Testo sempre generico, spente all'inizio, limiti di Sara (§3.6 del suo documento). Parere del legale (R-9), non del Titolare (LUC-112): il legale c'è e ha dato l'ok al piano (8 dicembre); il paragrafo sulle push dell'informativa passa da lui con i documenti finali. Restano spente finché il genitore non le attiva (AG6). |

| R-17 | **Più lavoro prima del lancio** (LUC-219): 9 strumenti, 2 migliorie e 4 giochi si sommano al pacchetto di LUC-104. | Il lancio aspetta il pezzo più lento (R-11) | Stime di Matteo e Luca (LUC-224, LUC-225) prima di costruire. Se è troppo, **si tagliano prima i giochi** (ordine in §10.1); calcolatrice, linea dei numeri, alfabetiere e foto **restano sempre**. |
| R-18 | **Foto che parla con OCR sul dispositivo.** È lo strumento più lungo (L): Tesseract.js ovunque, anche nell'app Android (ML Kit escluso per le metriche a Google, LUC-241), diversi MB, qualità su foto di libri veri, telefoni vecchi. | Lo strumento più utile potrebbe non funzionare bene ovunque | Stima e prova tecnica di Matteo (LUC-224); librerie secondo `docs/librerie-esterne.md`; **mai OCR in cloud**. Davide lo prova con pagine vere di libri della primaria. |

## 5. Definizione di "v1 rilasciata"
La v1 è rilasciata quando **tutti i pilastri escono insieme in un solo lancio pubblico** e:
- Tutti i criteri G1–G8 sono soddisfatti.
- S1, S2, S3, S4, A1 e A2 hanno **tutti** i criteri spuntati. Per S3 non vale più la lista d'attesa: la Piazza è attiva, moderata e con persone in turno (P10). Per S4 c'è almeno un professionista iscritto all'Albo (Y5).
- A3: la chat con Lu ha tutti i criteri spuntati con l'ok scritto di Elena in LUC-15 (C9); altrimenti esce la chat a pulsanti rapidi e A3 si considera rinviato.
- Il backend della Piazza rispetta `docs/piazza-backend.md` ed è ospitato in UE presso il fornitore approvato dal Titolare.
- LUC-14, LUC-15 e LUC-16 sono chiusi con esito positivo e scritto. LUC-16 copre anche la Piazza (sicurezza del backend, cancellazione account, flusso segnalazioni P0).
- Sono pubblicate l'informativa generale e quella della Piazza, con il titolare del trattamento indicato (R-9).
- **Novità LUC-104:** il sito ha le due aree con tutti i criteri F1-F6 e PR1-PR7 (§6); l'app del bambino ha la Lu nuova e AB1-AB8 (§7.4); l'app genitori ha AG1-AG11 (§7.3) e i criteri della community (§7.5). Una funzione con l'interruttore spento (§1) va scritta nel go/no-go con il motivo.
- Ok del Titolare alla pubblicazione (regola 5: niente push o pubblicazione senza ok).

**Data del lancio:** nessuna (decisione del Titolare del 7 dicembre). Il lancio arriva quando questa definizione è soddisfatta e il Titolare dà l'ok. L'ordine di lavoro è in §8.

---

## 6. Sito in due aree (LUC-104)

Il sito ha **due porte d'ingresso** con la stessa grafica e la stessa Lu: **Famiglie** (genitori e bambini) e **Professionisti ed enti** (B2B e B2G). In alto, su ogni pagina, c'è il passaggio da un'area all'altra. La home chiede subito: "Sei un genitore?" / "Sei un professionista, una scuola o un ente?".

### 6.1 Area Famiglie (`index.html`, viste `data-view`)

| Pagina | Vista | Stato | Contenuto |
|---|---|---|---|
| Home | `home` | esiste, da rivedere | Lu nuova, le due porte, i pilastri, link alle due app |
| Il metodo | `metodo` | esiste (S1) | DSA spiegati, L. 170/2010, niente promesse cliniche |
| L'app per i bambini | `app-bambini` | **nuova** | Strumenti, giochi, chat a pulsanti, cosa resta sul dispositivo, link all'app |
| L'app per i genitori | `app-genitori` | **nuova** | Cosa vede il genitore e cosa **non** vede (§0.1.3), abbinamento con QR, Piazza, guide, notizie, link all'app |
| Lu, il tutor | `tutor` | esiste (S2) | Le regole di Lu, Lu nuova |
| Piazza genitori | `genitori` | esiste (S3) | + "Adesso nella Piazza" e discussioni dal vivo (§7.5) |
| Spazio psicologia | `psicologia` | esiste (S4) | + "Trova un professionista" per regione (F5) |
| Guide | `guide` e `guida/<id>` | **nuova** | Le stesse guide dell'app genitori, leggibili senza account |
| Notizie | `notizie` | **nuova** | Le stesse notizie dell'app genitori: "Italia" e le regioni attive (§7.5) |
| Regolamento, Privacy | `regolamento.html`, `privacy.html` | esistono | Privacy aggiornata con app genitori, abbinamento, notifiche, candidature (R-9) |

### 6.2 Area Professionisti ed enti (`professionisti.html`, testi di LUC-107 in `testi/pro.it.json`)

| Pagina | Vista | Contenuto |
|---|---|---|
| Perché collaborare | `pro` | Cos'è Lucciola, a chi serve, perché conviene: farsi conoscere in modo corretto, aiutare le famiglie, scrivere guide |
| Per i professionisti | `pro-professionisti` | Le professioni ammesse (D2). Cosa ottieni: scheda verificata, guide firmate, elenco per regione. Le regole di §6.3 |
| Come funziona | `pro-iscrizione` | Candidatura, verifica dell'Albo, accordo scritto, prima guida. Modulo di candidatura |
| Scuole ed enti pubblici | `pro-scuole` | Strumenti compensativi gratuiti coerenti con la L. 170/2010, cosa offre Lucciola a scuole ed enti (gratis e senza convenzione, D2 d), contatto dal modulo. Nessun account scuola e nessun dato di alunni |
| Scrivere per Lucciola | `pro-guide` | Le regole per gli autori (`docs/app-genitori-community.md` §3.3): linguaggio semplice, niente promesse cliniche, niente pubblicità nel testo, revisione |

### 6.3 Regole di presenza corretta dei professionisti (sito e app)
1. Compare solo chi è **verificato**: iscrizione all'Albo o all'Ordine controllata sul sito ufficiale, identità, accordo firmato. Professioni ammesse (D2 c, decisa): psicologi e psicoterapeuti, logopedisti, TNPEE, neuropsichiatri infantili.
2. **Scheda uguale per tutti:** nome, professione, Albo e numero, regione e città, studio o online, contatto. Nessun "in evidenza": ordine alfabetico dentro la regione.
3. **Niente recensioni, stelle o "più votati".**
4. Le guide informano, non vendono: niente sconti, prezzi, "prenota" o link ai propri corsi nel testo. Firma e link alla scheda solo in fondo. Nessuno paga per scrivere o per essere pubblicato.
5. I professionisti **non vedono** dati di famiglie o bambini né i riepiloghi. Nella Piazza non fanno consulenze né diagnosi e non ci sono messaggi privati.
6. Nella fase di avvio l'iscrizione è gratuita (D2 a). Se un giorno ci sarà un prezzo, si pagherà per esserci, mai per stare più in alto.

### 6.4 Criteri di accettazione

Area Famiglie:
- [ ] F1. La home mostra le due porte nella prima schermata a 360px; il passaggio Famiglie ↔ Professionisti è in ogni pagina ed è usabile da tastiera.
- [ ] F2. Le viste nuove `app-bambini`, `app-genitori`, `guide` e `notizie` esistono, con testi approvati (Giorgio; Elena per G1) e nei file `testi/` (G8).
- [ ] F3. La pagina "L'app per i genitori" dice in chiaro cosa il genitore **non** vede (chat, numeri di aiuto, errori, orari), con le parole di §0.1.3.
- [ ] F4. Guide e notizie del sito e dell'app sono gli stessi file (`dati/guide/`, `dati/notizie/`): si pubblica una volta sola.
- [ ] F5. "Trova un professionista" legge `dati/professionisti.json`, filtra per regione, mostra solo professionisti verificati con il link di verifica all'Albo, in ordine alfabetico.
- [ ] F6. Lu nuova ovunque (LUC-106); "Ferma animazioni" e `prefers-reduced-motion` fermano tutto; Lighthouse Performance ≥ 85 su mobile e Accessibility ≥ 95.

Area Professionisti ed enti:
- [ ] PR1. `professionisti.html` ha le 5 viste di §6.2, con lo stesso design system, header e footer del sito.
- [ ] PR2. Modulo di candidatura con al massimo 6 campi (nome, professione, Albo e numero, regione, email, messaggio), informativa e consenso. Non chiede mai dati di pazienti. Arriva al backend (`POST /api/candidature`) e chi si candida riceve una conferma.
- [ ] PR3. La verifica è manuale, con una checklist scritta (Albo, identità, accordo). Nessuno compare nel sito prima della verifica.
- [ ] PR4. Testi di LUC-107 approvati da Elena: niente promesse cliniche (G1), niente promesse di "nuovi pazienti" o di numeri di contatti, niente tono pubblicitario verso le famiglie. Nessun segnaposto (`{prezzo_professionisti}`, `{email_enti}` ecc.) resta nei testi pubblicati.
- [ ] PR5. Le regole di §6.3 sono pubblicate nella pagina "Per i professionisti" e accettate nella candidatura.
- [ ] PR6. "Scuole ed enti" promette solo quello che esiste al lancio: app, strumenti e materiali per le famiglie. Niente incontri né progetti con Comuni e ASL (D2 d). Nessuna email e nessun tempo di risposta promesso finché manca D3 (d): il contatto passa dal modulo.
- [ ] PR7. G4, G6, G7, G8 come il resto del sito.

---

## 7. App per i genitori (LUC-104, privacy di LUC-108, community di LUC-109)

**Scopo:** un posto solo dove il genitore capisce cosa fa il figlio nell'app e perché, parla con altri genitori, legge guide di professionisti verificati, riceve notizie utili della sua zona e ci dice come migliorare. **Non è uno strumento di controllo** né di valutazione (§0.1.4).

**Forma tecnica:** PWA separata in `genitori/` (e `web/genitori/`), stesso design system e stesso backend UE della Piazza. **Un solo account** per Piazza e app genitori. Esce come PWA, come l'app del bambino (R-7).

### 7.1 Cosa esce al lancio

Tutto, per decisione del Titolare del 7 dicembre. Ogni riga ha un interruttore per funzione (§1), da usare solo per motivi di sicurezza o privacy.

| Funzione | Al lancio | Regole |
|---|---|---|
| Account e privacy | ✔ | Stesso account della Piazza |
| **Il mio bambino** (cosa usa, per quanto, e perché) | ✔ | §0.1 e TU1-TU10; abbinamento con QR, un solo telefono del genitore |
| **Forum con chi è online** | ✔ | La Piazza dentro l'app, "Adesso nella Piazza" (solo il numero, CO1), discussioni dal vivo, "Il team è qui", Ritrovo (§7.5; acceso con moderazione IA e reperibile, D3 b) |
| **Feedback** di genitori e bambini | ✔ | Genitori nell'app genitori; bambini a faccine nell'app del bambino (§7.4, §7.5) |
| **Blog e guide** dei professionisti | ✔ | Almeno le 3 guide del Team, obiettivo 6 contenuti (BL6); avviso nell'app, email settimanale, push dopo il parere del legale (R-16) |
| **Notizie locali** | ✔ | Italia + 20 regioni + 14 città metropolitane; ogni zona si accende solo con notizie vere (NL4-NL5); mai contenuti segnaposto |

### 7.2 Schermate

1. **Accesso e iscrizione.** Come la Piazza (P5, P6, P8): link via email, 18+, regolamento, informativa, consenso art. 9 separato.
2. **Oggi** (home). Quattro schede: il mio bambino (la settimana in una frase), Piazza ("Adesso nella Piazza" e discussioni nuove), guide nuove, notizie. Più "Dacci un consiglio".
3. **Il mio bambino.** "Collega l'app di tuo figlio" (inquadra il QR o scrivi il codice breve), riepilogo della settimana con TU1-TU10, "Scollega e cancella".
4. **Piazza.** La Piazza del sito dentro l'app, con lo stesso codice (`js/piazza.js`), più le funzioni dal vivo.
5. **Guide.** Elenco, guida, scheda dell'autore con link all'Albo, data, "rivista da".
6. **Notizie.** "Italia" e la regione/città scelta (facoltativa).
7. **Feedback.** Modulo del genitore.
8. **Profilo e privacy.** Notifiche (nell'app, email, push), regione e città per le notizie, esporta i dati, revoca dei consensi, dispositivo collegato, cancella l'account.

### 7.3 Criteri di accettazione dell'app genitori
- [ ] AG1. Si installa come PWA su Android 10+, iOS 16.4+ e desktop; funziona a 360px; offline mostra le ultime guide lette e il riepilogo già scaricato, con un messaggio chiaro per il resto. G4, G6, G7, G8 (chiavi di `docs/app-genitori-community.md` §6).
- [ ] AG2. Un solo account con la Piazza. Il backend salva solo i dati di `docs/piazza-backend.md` §3 più le tabelle nuove di Sara (feedback, preferenze di notifica, regione e città) con la loro conservazione. Il riepilogo del bambino **non** si salva sul server (§0.1). Nessun nome, età o classe del bambino sul server.
- [ ] AG3. **Il mio bambino** rispetta §0.1 e TU1-TU10: abbinamento con QR o codice breve (10 minuti, una volta), un solo telefono del genitore per ogni dispositivo del bambino, riepilogo cifrato da dispositivo a dispositivo e salvato solo sul telefono del genitore per 8 settimane. Le frasi "a cosa serve" sono di Paolo, una per ogni gioco e strumento.
- [ ] AG4. **Piazza:** P1-P12 valgono anche nell'app, più i criteri CO1-CO8 (§7.5). Niente messaggi privati.
- [ ] AG5. **Guide:** criteri BL di §7.5. Ogni guida ha un autore verificato (§6.3) o la firma "Team Lucciola" con il nome dello psicologo reale che l'ha rivista; ha l'ok di Elena per G1 e di Giorgio per la leggibilità; si può ascoltare.
- [ ] AG6. **Notifiche:** spente all'inizio; nell'app, email settimanale e push (solo dopo parere positivo del legale, R-16) con i limiti comuni (al massimo 1 al giorno e 3 a settimana, mai tra le 21 e le 8); testo generico, mai sul figlio o sulla salute; il permesso del telefono si chiede solo quando il genitore attiva le push. **Nessuna notifica sull'attività del bambino** (TU7) e mai notifiche sul dispositivo del bambino.
- [ ] AG7. **Notizie:** criteri NL1-NL6 (§7.5). Nessuna richiesta di posizione al sistema operativo.
- [ ] AG8. **Feedback del genitore:** criteri FB di §7.5 (una frase della Lista A crea un P0).
- [ ] AG9. Cancellare l'account cancella feedback, preferenze e pacchetti in attesa sul server (entro 30 giorni, backup compresi) e scollega il dispositivo; il riepilogo sul telefono si cancella subito. "Esporta i dati" include tutto quello che il server ha su quel genitore.
- [ ] AG10. Sicurezza: ogni API chiede la sessione; un genitore non può leggere dati di un altro (test con due account); il codice breve si blocca dopo 5 tentativi sbagliati; il server non riesce a leggere il riepilogo (verifica di Davide su LUC-110).
- [ ] AG11. Elena dà l'ok scritto su tono, "Il mio bambino", feedback e notifiche (veto, come C9). Nessun tracker o analytics di terze parti.

### 7.4 Cosa cambia nell'app del bambino
- [ ] AB1. Lu nuova (LUC-105/106) con le stesse regole di movimento di GI6.
- [ ] AB2. Area **"Per i grandi"** con un controllo semplice per adulti (non un PIN obbligatorio), validato da Elena e Paolo: "Collega l'app dei grandi" (mostra il QR e il codice breve), adulto collegato, "Scollega e cancella", scelta "Manda a Lucciola i pareri sui giochi, senza nome" (spenta all'inizio).
- [ ] AB3. L'app del bambino **mostra** il QR e non chiede il permesso della fotocamera.
- [ ] AB4. Icona sempre visibile e frase per il bambino quando il dispositivo è collegato (§0.1), con "cosa mandiamo" leggibile e ascoltabile.
- [ ] AB5. Passano solo i dati di §0.1.2, cifrati, e solo per i giorni già finiti. Un giorno con la sola chat non genera nessuna chiamata. Davide lo verifica guardando il traffico di rete durante chat, numeri di aiuto, giochi e strumenti.
- [ ] AB6. L'invio sta dietro l'interruttore `RIEPILOGO_GENITORI`, acceso solo dopo l'esito positivo di LUC-110, di AB5 e l'ok di Elena. Con l'interruttore spento, zero richieste di rete come oggi.
- [ ] AB7. **Feedback a faccine** (`docs/app-genitori-community.md` §2.2): domande sul gioco, faccine con parola e audio, "Salta", niente testo libero, al massimo una volta al giorno per attività; resta sul dispositivo e arriva a Lucciola solo con la scelta di AB2, in forma anonima e aggregata; non entra mai nel riepilogo del genitore.
- [ ] AB8. La chat a pulsanti, i giochi e gli strumenti non cambiano comportamento (regressione di LUC-16).

### 7.5 Criteri della community
I criteri **CO1-CO8** (online ora, discussioni dal vivo, Ritrovo), **FB1-FB9** (feedback), **BL1-BL6** (guide e notifiche) e **NL1-NL6** (notizie locali) sono in `docs/app-genitori-community.md` e fanno parte di questa spec, con le correzioni della PM (LUC-112) e le validazioni di Elena (LUC-113) e Paolo (LUC-114). Se il documento di Sara e questa roadmap dicono cose diverse, vale questa roadmap finché non le allineiamo. Esiti di LUC-112 sulle sue decisioni (DC1-DC7): "online ora" solo come numero, nascosto sotto i 5 e dalle 22 alle 8 (interna); notizie Italia + regioni + città metropolitane (già decise dal Titolare); push al parere del legale; organico per il Ritrovo e articoli mai a pagamento nella lista del Titolare (§9).

---

## 8. Ordine di lavoro (nessuna data, decisione del Titolare del 7 dicembre)

Si lavora di seguito e in parallelo dove si può. Una riga parte quando sono chiuse quelle da cui dipende.

| Passo | Cosa | Chi | Dipende da |
|---|---|---|---|
| **0** | ~~Lista unica delle decisioni (§9) al Titolare~~ **fatto**: D1, D2 e D3 (f) decise il 7 dicembre; restano D3 (a)-(e) e (g) | Chiara, Alessandro | — |
| 0 | Validazione tecnica di abbinamento QR e cifratura (LUC-110) | Luca | — |
| 0 | Community dell'app genitori: revisione (LUC-112) e validazioni (LUC-113, LUC-114) | Chiara, Elena, Paolo | — |
| 0 | Lu nuova: scheda, SVG, espressioni, luce e animazioni (LUC-105), ok di Elena | Sofia, Elena | — |
| 0 | Testi Professionisti ed enti (LUC-107); testi app genitori e nuove pagine Famiglie; revisione G1 di Elena | Giorgio, Elena | — |
| 0 | Frasi "a cosa serve" per ogni gioco e strumento (TU1) e testi a faccine dei bambini (G2) | Paolo | — |
| 0 | Piano QA esteso: app genitori, abbinamento, community, area Professionisti | Davide | — |
| 0 | **Giochi e strumenti v2 (§10.1):** mini-spec e item (LUC-220 strumenti, LUC-221 giochi) | Paolo | — |
| 0 | Revisioni delle mini-spec (LUC-222, LUC-223) e stime (LUC-224, LUC-225); poi Chiara decide i tagli e apre i task di costruzione | Elena, Sofia, Matteo, Luca, Chiara | LUC-220, LUC-221 |
| 0 | ~~Revisioni e stime~~ **fatte** l'8 dicembre: nessun taglio (§10.1) | — | — |
| 1 | **Prototipo Squadra Scintilla** (LUC-231), davanti a tutto il resto | Matteo, Sofia, Elena | — |
| 1 | **Costruzione di A4 e A5** (strumenti, migliorie, giochi), testi rifiniti da Giorgio, audio con la voce di Lu, figure di Sofia, pre-QA di Davide | Matteo, Luca, Sofia, Giorgio, Paolo, Davide | LUC-231 per Matteo |
| **1** | **App del bambino:** area "Per i grandi", QR, riepilogo cifrato dietro interruttore, feedback a faccine (§7.4) | Matteo | LUC-110 |
| 1 | **Backend in locale:** passaggio cifrato del riepilogo e abbinamento (stima di Luca: circa 17 giornate); poi presenza e discussioni dal vivo, Ritrovo, feedback, guide e notizie, candidature, notifiche email e push (stima della community in LUC-116: circa 48 giornate, 58 con margine, dopo lo scheletro dell'app genitori) | Luca (+ aiuto di LUC-116 sul carico, lo segue Alessandro) | LUC-110, LUC-112 |
| 1 | **App genitori PWA:** schermate di §7.2, a partire da "Il mio bambino" | Matteo | LUC-110; per le parti community LUC-112 |
| 1 | **Sito in due aree** (§6): struttura e viste nuove | Luca | — (i testi arrivano dopo) |
| 2 | Testi definitivi nei file `testi/` (G8), guide e notizie in `dati/` | Luca, Matteo, Giorgio | passo 0 dei testi |
| 2 | Lu nuova nel sito e nell'app (LUC-106) | Luca, Matteo | LUC-105 |
| 2 | Pre-QA di ogni pezzo appena è pronto | Davide | ogni riga del passo 1 |
| **3** | Deploy di prova in UE, email vera e push | Luca | D1 decisa (Scaleway e Brevo), ma **gli account li crea il Titolare**: si parte solo quando passa gli accessi e il dominio; per le push il legale ha già dato l'ok (D3 c), restano spente finché il genitore non le attiva (AG6) |
| 3 | Le 3 guide del Team (obiettivo 6 contenuti) e le notizie di partenza scritte e riviste (BL6, NL5) | Giorgio, Elena, Paolo; bozze IA approvate e firmate dallo specialista | nome dello specialista |
| **4** | Prova chiusa di 2 settimane (P11): Piazza, app genitori con abbinamento vero, Ritrovo, esercitazione P0 | Sara, reperibili | passo 3; nome dello specialista e fornitore IA; canali e testo degli inviti approvati dal Titolare |
| **5** | QA finale (LUC-16) e verifiche di Elena e Paolo sui testi nuovi | Davide, Elena, Paolo | passo 4 |
| 5 | Go/no-go: Alessandro propone, il Titolare decide; funzioni con interruttore spento scritte con il motivo | Alessandro, Titolare | QA finale |
| **6** | **Lancio unico** (sito e PWA), dopo l'ok del Titolare | tutti | go/no-go |
| **7** | **Google Play**, quando il Titolare giudica l'app finita bene; Apple dopo, in un passo a parte | Matteo, Titolare (account) | QA finale; account Google Play della SRL; Families Policy verificata; ok separato del Titolare (R-7) |
| **Dopo il lancio** | Avventura pilota "La Squadra Scintilla" (fase 2, §10.2). Il **concept** (LUC-226) si scrive già ora, senza togliere tempo alla fase 1 | Elena, Paolo, Giorgio, Sofia | concept; prova con 4–5 famiglie approvata dal Titolare |

**Cosa ferma il lancio se manca** (non sono date, sono condizioni): accessi a Scaleway e Brevo e dominio dal Titolare (D1), nome dello specialista (D3 a, lo cerca il Titolare), fornitore dell'IA di moderazione (D3 b), ok alla Lu nuova (D4), inviti (D3 g), prova chiusa conclusa (P11), QA finale positivo con la prova VoiceOver/TalkBack del Titolare (D3 e). La pubblicazione sullo store **non** ferma il lancio: è il passo 7.

---

## 9. Decisioni per il Titolare — una sola lista

> **Stato:** risposte del Titolare del 7 dicembre 2026, sera («come consigliato»), informazioni dell'8 dicembre (commenti su LUC-104) e decisioni dell'8 dicembre su D3 (a) e (b) (LUC-193). D1, D2 e D3 (a), (b), (c), (e), (f) sono chiuse. Il legale c'è già e ha dato l'ok al piano; gli store partono con il solo Google Play (aggiornamento del Titolare dell'8 dicembre, LUC-193). Restano aperti: il **nome dello specialista** (lo cerca il Titolare), la **scelta del fornitore IA**, gli **account** (D1, dominio, Google Play, fornitore IA), più D3 (d), (g) e D4.

**Già decise il 7 dicembre e quindi fuori dalla lista:** abbinamento con QR e G5 (§0.1), pacchetto completo al lancio, nessuna data, notizie locali al lancio. **Decise dal team** dentro le regole fisse: "online ora" solo come numero, feedback dei bambini che resta sul dispositivo (§0.1.3). **Al legale, non al Titolare:** art. 9 e DPIA per il riepilogo, notifiche push che passano da servizi fuori UE.

### 9.1 Decise

| # | Decisione del Titolare | Cosa cambia |
|---|---|---|
| D1 | **Sì.** Scaleway (Parigi) per il server, Brevo (Francia) per le email. | Gli account li crea **il Titolare**. Nessun agente crea account, inserisce dati di pagamento o fa deploy finché il Titolare non passa gli accessi. Fino ad allora il backend si sviluppa e si prova solo in locale (§8, passo 3). |
| D2 (a) | **Gratis nella fase di avvio.** Il prezzo si decide quando ci sono almeno 50 professionisti iscritti. | I testi dicono "iscrizione gratuita in questa fase", senza cifre. Il segnaposto `{prezzo_professionisti}` sparisce. Quando si arriva a 50 iscritti, la PM riporta la domanda al Titolare. |
| D2 (b) | **Sì.** Nessuno paga per stare più in alto. Gli articoli non si pagano mai e non hanno link promozionali. | Resta come regola fissa in §6.3 e in BL. La frase "Nessuno paga per stare più in alto" resta nei testi. |
| D2 (c) | **Solo professioni con Albo verificabile:** psicologi e psicoterapeuti, logopedisti, TNPEE, neuropsichiatri infantili. | Il menu "Professione" del modulo ha solo queste voci. Tutor DSA e pedagogisti sono esclusi in v1. |
| D2 (d) | **Scuole ed enti gratis e senza convenzione.** Incontri e progetti con Comuni e ASL **tolti per ora** dai testi. | `{condizioni_enti}` diventa "gratis, senza convenzione". PR6: la pagina promette solo app, strumenti e materiali per le famiglie. |
| D3 (f) | **Ok subito** al commit locale e al push **solo sul ramo `build/luc-13-app`**. | Niente push su `main` e niente pubblicazione del sito. Vale per LUC-13 e LUC-97. |
| D3 (c) | **Titolare del trattamento: la SRL del Titolare**, che esiste già e ha un codice ATECO per vendere software e app. **Legale: c'è già e ha dato l'ok a quello che dobbiamo fare** (aggiornamento dell'8 dicembre). | La SRL compare nell'informativa, nei contratti (DPA con Scaleway, Brevo e fornitore IA, accordo tipo con i professionisti) e nell'account Google Play (Apple più avanti, come Organization con D-U-N-S). I testi finali (informativa, DPIA, DPA) passano comunque dal legale prima della prova chiusa. |
| D3 (a) | **Basta uno specialista con Albo** (psicologo, logopedista, TNPEE o neuropsichiatra infantile), che all'inizio collabora **gratis**: niente pagamenti né contratti economici nel prodotto. **L'IA prepara le bozze** (guide, articoli, notizie, risposte ai genitori); **lo specialista le corregge, le approva e le firma** ("Rivisto da …"). Niente esce senza la sua approvazione. | "Domande allo psicologo" diventa **"Domande allo specialista"** (testi e codice visibile): 2 al mese, risposta entro 3 giorni, promemoria di LUC-181. Domande su emozioni, ansia o rifiuto della scuola: se lo specialista non è psicologo lo dice e propone uno psicologo (regola di Elena). Report PDF invariato e non firmato: lo specialista ne approva **una volta** modello e parole. Trasparenza IA accanto alla firma (AI Act art. 50, Elena). Manca solo il nome. Sotto-task di LUC-193. |
| D3 (b) | **Un'IA modera la Piazza 24 ore su 24**, prima della pubblicazione: pubblica, blocca o trattiene. **P0 trattenuti e avviso subito a un reperibile** (Titolare o socio); le decisioni gravi le prende una persona. **Se l'IA non risponde, tutto resta trattenuto.** Fornitore con contratto GDPR e server in UE (es. Mistral o Claude su cloud UE), lo sceglie il legale con il Titolare. | Bastano IA + 1–2 reperibili, non più 5 moderatori. "Moderata dalle 8 alle 22" diventa h24. Luca costruisce un adattatore neutro con finta IA locale: nessun account, nessuna chiave. Si aggiornano regolamento, Ritrovo (R-8), orari e `docs/privacy-inventario.md`. Sotto-task di LUC-193. |
| D3 (e) | **La prova con VoiceOver/TalkBack la fa il Titolare.** | Davide prepara una guida passo passo molto semplice ([LUC-186](/LUC/issues/LUC-186)). Il risultato entra nel QA finale (LUC-16). |
| D5 | **Giochi e strumenti in 3 fasi** (8 dicembre, LUC-219): P1 di Paolo e 4 giochi prima del lancio; "La Squadra Scintilla" come avventura pilota subito dopo; il resto più avanti. | Nuove sezioni A4, A5 e §10. Prima di contattare le 4–5 famiglie della prova del pilota serve un ok del Titolare su canali e testo, come per D3 (g). |

**Altre informazioni del Titolare (8 dicembre), non sono decisioni aperte:**
- **ElevenLabs:** il Titolare ha un piano a pagamento con crediti, quindi l'uso commerciale della voce di Lu è coperto.
- **Dominio:** lo compra il Titolare. Come per D1, nessun agente compra domini o configura DNS senza i suoi accessi.
- **Store:** **prima solo Google Play**, Apple dopo. Prima di pubblicare negli store il Titolare vuole **finire bene l'app**: si va sullo store solo dopo il QA finale positivo (LUC-16) e la prova chiusa (P11). L'account Google Play lo crea il Titolare.
- **Specialista:** lo sta cercando il Titolare.

### 9.2 Ancora aperte

Valgono i default sotto. **Senza il nome dello specialista o il fornitore IA non c'è prova chiusa né lancio.** Nei testi non compaiono email né tempi di risposta promessi: il contatto passa dal modulo.

| # | Cosa serve | Perché | Default finché manca |
|---|---|---|---|
| Specialista | **Nome dello specialista** con Albo (D3 a). Lo sta cercando il Titolare | Approva e firma le bozze IA; risponde alle domande dei genitori; approva una volta il modello del report | Le bozze restano in coda, non esce nulla; nessuna prova chiusa né lancio |
| Fornitore IA | **Scelta del fornitore IA** per la moderazione (contratto GDPR, server UE), del Titolare con il legale | DPA con il fornitore IA; serve per la moderazione vera | Solo finta IA locale; nessuna prova chiusa né lancio |
| Account | **Account** Scaleway, Brevo, dominio, Google Play (Apple dopo) e fornitore IA, creati dal Titolare | Nessun agente crea account o usa chiavi | Tutto in locale |
| D3 (d) | **Email e tempi di risposta** per professionisti ed enti | Per i contatti nei testi di `professionisti.html` | Nei testi niente email e niente tempi: si usa solo il modulo |
| D3 (g) | Ok a canali e testo degli **inviti alla prova chiusa**, quando Sara li prepara | Primo contatto con persone esterne | Nessun invito, nessuna prova chiusa |
| D6 | **Personaggio della tappa 3 della Squadra Scintilla:** Lontra Notizia (consigliata da Elena) o Tartaruga Torchio (§10.2). Tartaruga Turbo non si può usare (veto di Elena) | Il personaggio va nel prototipo e nella prova con le famiglie | Tartaruga Torchio, con il disegno che c'è già |
| D4 | **Nuova Lu e nuova icona dell'app** (LUC-105, Sofia): anteprima in `design/lu/anteprima.html`, scheda in `design/lu-identita.md`, tono già validato da Elena (LUC-115). Chiesta da Alessandro in una scheda a parte su LUC-103 | Cambia l'immagine del brand e l'icona negli store | Luca e Matteo preparano l'integrazione (LUC-106), ma la Lu nuova non va online. Se il Titolare chiede modifiche, si apre un task per Sofia |

---

## 10. Giochi e strumenti in 3 fasi (decisione del Titolare dell'8 dicembre, LUC-219)

Unisce l'analisi di Paolo (`docs/giochi-strumenti-v2.md`, LUC-185) e le avventure-missione di Aldo (`docs/idee-aldo/avventure/`). Le regole fisse non cambiano: G1-G8, §0.1 per il riepilogo genitori, regole di Elena in §5 del documento di Paolo.

### 10.1 Fase 1 — prima del lancio: strumenti per i compiti e giochi nuovi

**Cosa entra:** il P1 di Paolo (§7 del suo documento) così com'è, cioè gli strumenti di **A4**, e i 4 giochi di **A5**. Il gioco "Doppie" di Paolo e "Completa la parola" di Aldo diventano **un solo gioco di ortografia**, che assorbe anche il gioco "Suoni difficili" (n. 16 di Paolo, che esce dal P2).

**Come si lavora:**

| Passo | Cosa | Chi | Task |
|---|---|---|---|
| a | Mini-spec e item degli strumenti | Paolo | LUC-220 |
| a | Mini-spec e item dei 4 giochi | Paolo | LUC-221 |
| b | Revisione emozioni ed età | Elena | LUC-222 |
| b | Revisione grafica e disegni che servono | Sofia | LUC-223 |
| b | Stima: Foto che parla, agenda, timer, "I miei strumenti", "Per i grandi" | Matteo | LUC-224 |
| b | Stima: pacchetto matematica, alfabetiere, migliorie, 4 giochi | Luca | LUC-225 |
| c | Tagli (se servono) e apertura dei task di costruzione, con Giorgio per i testi e Davide per il pre-QA | Chiara | LUC-219 |

**Ordine di taglio se il carico è troppo** (proposta di Chiara, dentro la regola del Titolare "prima i giochi"):
1. Pesca il suono → dopo il lancio;
2. Calcolo con i trucchi → dopo il lancio;
3. Salta sulla linea → dopo il lancio;
4. il gioco di ortografia si taglia per ultimo, perché serve anche al pilota della fase 2;
5. solo dopo i giochi, e con l'ok del Titolare: Passi del problema, poi Misure e formule (stesso ordine di Paolo).

**Non si tagliano mai:** Foto che parla, Calcolatrice che parla, Linea dei numeri, Alfabetiere.

**Esito di revisioni e stime (8 dicembre):**
- Elena (LUC-222) e Sofia (LUC-223): **ok a tutte le schede, con correzioni**. Nessuna blocca lo sviluppo. Le correzioni sono in fondo a `docs/spec-strumenti-v2.md` e `docs/spec-giochi-v2.md` ("Note di Elena", "Note di Sofia") e valgono come parte della spec.
- Stime: Matteo **38,5 giornate, 44 con margine** (LUC-224); Luca **circa 43 giornate** con le correzioni dopo il QA (LUC-225). In parallelo sono circa 9 settimane, più le figure di Sofia (161 obbligatorie, 63–83 ore, più corsivo e alfabetiere).
- **Nessun taglio.** Il Titolare ha deciso il 7 dicembre: nessuna data e tutto il pacchetto (§8). L'ordine di taglio qui sopra resta solo come riserva, se il Titolare fissa una data.
- **Ordine dei giochi nella costruzione:** Completa la parola (serve anche al pilota) → Salta sulla linea → Calcolo con i trucchi → Pesca il suono per ultimo, perché dipende dai suoni isolati della voce (rischio 2 di Luca).
- **Prima le basi comuni:** Matteo fa l'elenco unico degli strumenti, lo spazio in "Per i grandi" e "Leggi per me" riusabile; Luca divide il codice in file `js/` separati, il motore dei giochi v2, la voce per chiave e i numeri in parole (li fa Luca, non Matteo). Gli strumenti nuovi vanno in `js/strumenti/<id>.js`, per non litigare su `app.html`.
- **Voce:** nei 2 giochi di matematica gli aiuti 1 e 3 usano la voce del telefono nella prima versione (circa 290 audio in meno). Prima di generare gli audio con ElevenLabs, Luca scrive quanti caratteri servono e il Titolare dà l'ok.
- **Librerie (via di Chiara, con condizioni):** Tesseract.js e il modello italiano **salvati nel progetto**, senza CDN, con la verifica di rete di Davide. **Niente ML Kit:** i suoi Termini dicono che manda a Google metriche d'uso con identificativi per installazione, senza un modo di spegnerle (verifica di Davide, `docs/verifica-rete-ocr.md`, LUC-241). Quindi **anche l'app Android usa Tesseract** (FT3: almeno 90 parole giuste su 100 ovunque). La voce A3 di Matteo (2,5 giornate) esce e la prova del traffico non si fa. Tesseract.js 7.0.0 passa con le 5 condizioni di §2 del verbale: con i percorsi locali non fa nessuna richiesta esterna (circa 5,6 MB al primo uso).
- **iPhone nativo** (Apple Vision) resta fuori, come gli store Apple (§8, passo 7). Su iPhone la foto funziona nella PWA con Tesseract.
- Le scelte marcate **[decidere]** nelle note di Sofia (Incolonnare in C, parole dell'alfabetiere che non si disegnano, tacche fitte di Salta sulla linea, cornice del trucco, figure di Pesca il suono) le decide **Paolo** prima che parta il pezzo che le usa.

**Task di costruzione:** vedi i sotto-task di LUC-219 aperti l'8 dicembre (Matteo, Luca, Sofia, Giorgio, Paolo, Davide).

### 10.2 Fase 2 — subito dopo il lancio: avventura pilota "La Squadra Scintilla"

Concept in LUC-226 (Elena), con le regole di Elena (LUC-227), eroi e tappe di Paolo (LUC-228), testi di Giorgio (LUC-229) e 2 personaggi di prova di Sofia (LUC-230). Per ora **solo concept**: niente codice e niente illustrazioni finali. Il concept è chiuso: `docs/avventure/squadra-scintilla-concept.md`.

**Prototipo giocabile (LUC-231, chiesto dal Titolare l'8 dicembre, passa davanti a tutto):** creazione del supereroe e tappa 3 "Il giornale" con Completa la parola, da `app/#avventura-prova`. Con il veto di Elena (concept §2.2), anche nel prototipo:
- **niente "Tartaruga Turbo"** e niente "Piano piano, ma ci arrivo". Il personaggio finale lo sceglie il Titolare: **Lontra Notizia** (consigliata da Elena) o **Tartaruga Torchio** (accettata da Elena senza parole né segni di velocità o lentezza). Intanto il prototipo usa Tartaruga Torchio, perché ha già il disegno;
- **il Pasticcio non buca il giornale**: la macchina stampa solo coriandoli, e il bambino aiuta a finire i titoli scritti a mano;
- gli item sono quelli di Paolo (`docs/spec-giochi-v2.md` §1.11).

**Tappa giocabile nella prova con le famiglie:** la **3** (decisione di Chiara con Matteo), perché usa il gioco della fase 1 che si costruisce per primo e il prototipo esiste già.

Decisioni del Titolare:
- **I supereroi hanno anche loro un DSA**, mostrato con cose concrete e **mai con l'etichetta** (es. uno legge piano e usa "Leggi per me", una confonde b e d e usa il trucco della forma, uno non ricorda le tabelline e usa la tavola pitagorica). Restano supereroi; i gadget sono gli strumenti di Lucciola. Messaggio: usare gli strumenti è normale, anche gli eroi lo fanno.
- **Niente "il DSA è un superpotere".** Il potere viene da impegno, trucchi e squadra. Le regole le scrive Elena.
- **Il cattivo non mescola le lettere**: il Professor Pasticcio mescola colori, suoni e oggetti della città.
- Il bambino crea il suo supereroe: **nome da una lista**, mantello e simbolo. Nessun nome vero.
- Tappe con i giochi della fase 1 più Specchio, Treno delle sillabe e Cornice del 10. **Tracciato e microfono restano fuori.**
- **Prima una prova con 4–5 famiglie** con 1–2 personaggi disegnati, poi tutte le illustrazioni. Nessun contatto prima dell'ok del Titolare su canali e testo (D5).
- **"Per i grandi" esiste già: si allarga**, non se ne fa una nuova. I progressi delle avventure entrano nel riepilogo dell'app genitori con le regole di §0.1 e TU1-TU10: tappe fatte e cosa esercitano, **senza voti e senza tempi**.

Criteri di accettazione del pilota (si completano con il concept):
- [ ] AV1. Nessuna etichetta di DSA verso il bambino; nessuna frase "il DSA è un superpotere" (verifica di Elena).
- [ ] AV2. Il cattivo non mescola lettere o numeri; nessuna parola scritta male a schermo.
- [ ] AV3. Nessun nome vero: il nome del supereroe si sceglie solo da lista; tutto resta sul dispositivo (prefisso `lu-`).
- [ ] AV4. Niente violenza, niente timer, niente game over; emozioni forti → risposta "Paura" approvata e adulto di fiducia (G3).
- [ ] AV5. Nomi, costumi e simboli controllati per i diritti (nessuna somiglianza con personaggi noti).
- [ ] AV6. Prova con 4–5 famiglie fatta, con esito scritto, prima delle illustrazioni complete.

### 10.3 Fase 3 — più avanti

- **Altre avventure:** "La luce degli abissi" e "Il castello di Conte Pomodoro". Per i 6–7 anni il tema horror va rivisto con Elena.
- **Tracciato** (disgrafia): presentato ai genitori come esercizio di **direzione del tratto**, non di scrittura. (Paolo in §2.4 era contrario al tracciare le lettere: la sua revisione serve prima della spec.)
- **Lettura al microfono:** solo con riconoscimento **sul dispositivo** (su Android il riconoscitore nativo offline). Dove non c'è, solo "registra e riascolta". Nessuna registrazione salvata. Mai Web Speech API del browser.
- **Pagamento:** la prima avventura gratis, le altre nel piano Famiglia, dietro un controllo per adulti (regole degli store per le app per bambini). **Gli strumenti restano sempre gratis** (R-5).
- Restano nel P2/P3 di Paolo: Occhio di lucciola, dettatura, correttore gentile, mappa semplice, sillabe colorate, livelli C di Specchio e Cornice, tabelle da stampare, orologio e calendario, analisi grammaticale.
