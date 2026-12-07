# Lucciola — Roadmap v1 con criteri di accettazione

Owner: Chiara (PM) · Task: LUC-2, rivista in LUC-27 e LUC-104 · Aggiornato: 2026-12-07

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
Fase 3 — Validazione e go/no-go  LUC-14 didattica · LUC-15 tono/sicurezza · LUC-16 QA finale
                                 (anche Piazza, backend, app genitori e area Professionisti)
Lancio unico                     tutti i pilastri insieme, senza data fissa, dopo l'ok del Titolare
```

**Regola di perimetro (LUC-104).** Al lancio esce **tutto il pacchetto**: v1 (S1-S4, A1-A3), Lu nuova, area Professionisti ed enti, app genitori completa (§7.1). Non si toglie niente per i tempi. Ogni funzione nuova ha però un **interruttore**: se il giorno del go/no-go manca una condizione di **sicurezza o privacy** di quella funzione (non di tempo), la funzione resta spenta e decide il Titolare se lanciare comunque il resto.

**Un solo lancio pubblico.** Le milestone R1-R4 servono al team per ordinare il lavoro e i test interni (dal più sicuro al più delicato). **Nessuna esce da sola al pubblico.**

| Milestone interna | Contenuto | Pronta quando |
|---|---|---|
| R1 | App: strumenti compensativi (A1) · Sito: Metodo (S1) | criteri A1 e S1 spuntati su ambiente di prova |
| R2 | App: giochi (A2) · Sito: Tutor (S2) | criteri A2 e S2 spuntati |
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
- [ ] P3. Ogni post e ogni risposta hanno "Segnala" con i 5 motivi di LUC-8 §4.1. Le code rispettano i tempi di §4.2 (P0 persona entro 1 ora dalle 8 alle 22; P1 nascosto dopo 2 segnalazioni e revisione entro 4 ore; P2 entro 12 ore; P3 entro 24 ore). Il motivo 5 mostra subito il messaggio con 112, 19696 e 114.
- [ ] P4. Nessun consiglio medico o farmacologico: messaggio fisso in testa alla Piazza che rimanda agli specialisti.
- [ ] P5. **Funzioni minime reali:** iscrizione del genitore, apertura di una discussione, risposta, modifica e cancellazione dei propri messaggi, cancellazione dell'account in self-service. Niente messaggi privati, niente foto, niente allegati (LUC-8 §2.3).
- [ ] P6. **Solo adulti.** All'iscrizione il genitore dichiara di avere almeno 18 anni e accetta regolamento e informativa. Un account che sembra di un minore viene chiuso (LUC-8 §3.3 livello 5, §5.2 punto 6).
- [ ] P7. **Nessun dato sui bambini** nei campi strutturati: si salvano solo i dati della tabella di `docs/piazza-backend.md` §3. Nessun collegamento con i dati dell'app del bambino (LUC-8 §2.3).
- [ ] P8. **Consenso esplicito art. 9** raccolto separatamente al momento dell'iscrizione (LUC-8 §2.2), revocabile.
- [ ] P9. **Strumenti per i moderatori:** coda segnalazioni con priorità, nascondi/ripristina, modifica con nota, sospensione ed esclusione, registro delle azioni senza dati dei bambini, allerta per le parole della Lista A (subito al reperibile) e della Lista B (coda "caso delicato"). Il filtro non blocca e non decide da solo, ma i messaggi della Lista A restano in revisione finché una persona non li legge (regolamento v1.2 §5.2). Più: "Prendo io" sui P0 con allerta al secondo di turno dopo 30 minuti, ruolo Psicologo, chiusura delle discussioni, modalità protetta (`docs/piazza-backend.md` §2).
- [ ] P10. **Persone reali in turno:** al lancio ci sono moderatori umani formati che coprono le 8-22 tutti i giorni, un reperibile per i P0 fuori fascia e uno psicologo con sostituto per l'escalation (LUC-8 §3.1, §5.2-5.3). Organico minimo: 4 moderatori formati a rotazione su 8-15 e 15-22, con un secondo di turno raggiungibile e un reperibile 22-8; uno dei 4 è il responsabile umano della moderazione (regolamento v1.2 §3.6). Gli agenti non gestiscono P0 né casi D. Senza turni coperti la Piazza non apre; se un turno resta scoperto dopo il lancio vale la modalità protetta (§8).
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

---

## 4. Rischi e dipendenze per il CEO

| # | Rischio / dipendenza mancante | Impatto | Proposta |
|---|------------------------------|---------|----------|
| R-1 | **Backend minimo per la Piazza** (rivisto in LUC-27). Alessandro ha annullato "v1 senza backend" per la sola Piazza. Il resto del sito resta statico; l'app resta senza server per tutto tranne il riepilogo per i genitori, che passa cifrato e il server UE non può leggere (G5, §0.1). | Blocca S3 e quindi il lancio | Perimetro in `docs/piazza-backend.md`; sviluppo affidato a Luca. **Il Titolare approva il fornitore UE** prima di aprire qualsiasi account. Proposta: Scaleway (Parigi) o OVHcloud, aziende UE. Da decidere anche come arriva la richiesta di colloquio (Y4): stesso backend (consigliato) o contatto diretto con il professionista. |
| R-2 | **Chat attuale con lacune di sicurezza.** Le regex in app.html non coprono "voglio morire", "mi picchiano", "mi prendono in giro"; "solo" e "per" generano falsi match; il fallback non rimanda a un adulto. | Rischio per il bambino | Già coperto da C3–C6. Chiedo a LUC-3 il set di test e a LUC-12 di sostituire la chat **prima** di qualsiasi pubblicazione dell'app. |
| R-3 | **Privacy e GDPR per minori** (art. 8 GDPR, in Italia consenso dei genitori sotto i 14 anni): manca un'informativa privacy/cookie e nessuno ne è responsabile. | Blocca la pubblicazione | Nuovo task "Privacy policy e cookie" (CEO o consulente esterno). Google Fonts esterni: valutare il self-hosting dei font (anche per l'uso offline). |
| R-4 | **Professionisti reali** (tutor e psicologi iscritti all'Albo) non ancora individuati. | **Blocca il lancio** (Y5). Per i tutor resta valido T3 | Il Titolare recluta almeno uno psicologo specializzato DSA, con contratto. Servono lo psicologo e un sostituto prima della prova chiusa, perché tratta già dati veri. |
| R-5 | **Prezzi** (Famiglia 6,99 €/mese, Pro, Scuola) non hanno un deliverable v1. | Nessuno per v1 | Fuori dalla v1: tutti gli strumenti restano gratis. Pagamenti in v1.1. |
| R-6 | **Ordine fase 1:** LUC-9 (testi sito) è in todo ma dipende da LUC-3, 4, 5 e 8. | Rischio di dover rifare il lavoro | Il Copywriter parte dalle sezioni Metodo e Home e aspetta gli input per Tutor, Psicologia e Piazza. |
| R-7 | **Store Android:** c'è la build CI ma non ci sono un account Play Console né una policy "Families". | Blocca il rilascio sullo store | La v1 esce come PWA; il Play Store va in v1.1 dopo la revisione della Families Policy. |
| R-8 | **Moderatori umani.** Il regolamento di LUC-8 chiede persone in turno 8-22, un reperibile e uno psicologo con sostituto. Gli agenti preparano strumenti e modelli, ma non possono essere i moderatori dei casi P0. | Blocca S3 (P10) | Il Titolare indica chi modera: **almeno 4 moderatori formati** (consigliati 5 + 1 riserva), tutti reperibili a rotazione, e un responsabile umano della moderazione (Sara, LUC-29). Con 2 persone la Piazza non apre. Servono prima della prova chiusa. |
| R-9 | **Titolare del trattamento e revisione legale.** La Piazza tratta dati sulla salute (art. 9) e serve una DPIA. La ricerca segnala anche GDPR e AI Act per l'AI usata da minori. | Blocca il lancio | Il Titolare indica nome o società e contatto, e affida una revisione legale (informativa Piazza, DPIA, contratti con fornitore e professionisti). |
| R-10 | **Piazza vuota al lancio.** Una community senza messaggi non convince e non si può riempire con contenuti finti. | Valore del pilastro | Prova chiusa di 2 settimane con genitori invitati (P11). Piano pronto (regolamento §7): sezioni AID, poi admin di gruppi di genitori, al massimo 10 conoscenti; mai pazienti né scuole. Il Titolare approva canali e testo prima degli inviti. |
| R-11 | **Pacchetto grande, un solo lancio.** Lu nuova, due aree del sito e un'app nuova si sommano alla v1 già pronta: il lancio aspetta il pezzo più lento. | Ritardo del lancio | Ordine di lavoro con le dipendenze in §8: prima i pezzi che bloccano gli altri (abbinamento QR, backend, Lu). Davide prova ogni pezzo appena è pronto, non tutto alla fine. |
| R-12 | **Titolare poco operativo per circa 15 giorni.** Fornitore, professionisti e persone reali dipendono da lui. | Ferma deploy di prova, prova chiusa e lancio | Una sola lista breve (§9). Le scelte che toccano dati, soldi, persone o pubblicazione **non** hanno un default. |
| R-13 | **Cifratura da dispositivo a dispositivo** (G5, §0.1). È la parte tecnica più nuova: chiave nel QR, PWA su iOS e Android, perdita della chiave se si cambia telefono. | "Il mio bambino" non funziona o non protegge i dati | Validazione di Luca in LUC-110 **fatta** (7 dicembre: ECDH P-256 + AES-256-GCM, server di solo passaggio, tre tracce indirette chiuse, test differenziale in CI); prova sui telefoni veri nella prova chiusa. Piano B: interruttore `RIEPILOGO_GENITORI` spento, l'app genitori esce con tutto il resto. |
| R-14 | **Professionisti che si promuovono.** Il codice deontologico degli psicologi limita la pubblicità; per le famiglie non deve sembrare pubblicità. | Fiducia e G1 | Regole di presenza corretta in §6.3; prezzo e professioni ammesse in D2. |
| R-15 | **Guide senza autori reali.** Gli autori e la firma "rivisto da" devono essere persone reali, non agenti. | Sezione Guide vuota (minimo le 3 guide del Team, obiettivo 6 contenuti: BL6) | Lo psicologo reale di Y5 rivede e firma anche le guide del Team. Piano B: solo guide del Team firmate da lui, finché non ci sono accordi con altri professionisti. |
| R-16 | **Notifiche push.** Passano dai servizi di Google, Apple o Mozilla (anche fuori UE); su iPhone arrivano solo se l'app è sulla schermata Home. | Privacy e affidabilità | Testo sempre generico, spente all'inizio, limiti di Sara (§3.6 del suo documento). Parere del legale (R-9), non del Titolare (LUC-112). Le push si costruiscono; senza parere positivo restano spente e restano notifiche nell'app ed email settimanale. |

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
| **Forum con chi è online** | ✔ | La Piazza dentro l'app, "Adesso nella Piazza" (solo il numero, CO1), discussioni dal vivo, "Il team è qui", Ritrovo (§7.5; acceso solo con 5 moderatori + 1 riserva, D3) |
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
| **1** | **App del bambino:** area "Per i grandi", QR, riepilogo cifrato dietro interruttore, feedback a faccine (§7.4) | Matteo | LUC-110 |
| 1 | **Backend in locale:** passaggio cifrato del riepilogo e abbinamento (stima di Luca: circa 17 giornate); poi presenza e discussioni dal vivo, Ritrovo, feedback, guide e notizie, candidature, notifiche email e push (stima della community in LUC-116: circa 48 giornate, 58 con margine, dopo lo scheletro dell'app genitori) | Luca (+ aiuto di LUC-116 sul carico, lo segue Alessandro) | LUC-110, LUC-112 |
| 1 | **App genitori PWA:** schermate di §7.2, a partire da "Il mio bambino" | Matteo | LUC-110; per le parti community LUC-112 |
| 1 | **Sito in due aree** (§6): struttura e viste nuove | Luca | — (i testi arrivano dopo) |
| 2 | Testi definitivi nei file `testi/` (G8), guide e notizie in `dati/` | Luca, Matteo, Giorgio | passo 0 dei testi |
| 2 | Lu nuova nel sito e nell'app (LUC-106) | Luca, Matteo | LUC-105 |
| 2 | Pre-QA di ogni pezzo appena è pronto | Davide | ogni riga del passo 1 |
| **3** | Deploy di prova in UE, email vera e push | Luca | D1 decisa (Scaleway e Brevo), ma **gli account li crea il Titolare**: si parte solo quando passa gli accessi; per le push il parere del legale (D3 c) |
| 3 | Le 3 guide del Team (obiettivo 6 contenuti) e le notizie di partenza scritte e riviste (BL6, NL5) | Giorgio, Elena, Paolo, psicologo reale | D3 (a) |
| **4** | Prova chiusa di 2 settimane (P11): Piazza, app genitori con abbinamento vero, Ritrovo, esercitazione P0 | Sara, moderatori | passo 3; D3 (persone reali e legale); canali e testo degli inviti approvati dal Titolare |
| **5** | QA finale (LUC-16) e verifiche di Elena e Paolo sui testi nuovi | Davide, Elena, Paolo | passo 4 |
| 5 | Go/no-go: Alessandro propone, il Titolare decide; funzioni con interruttore spento scritte con il motivo | Alessandro, Titolare | QA finale |
| **6** | **Lancio unico**, dopo l'ok del Titolare | tutti | go/no-go |

**Cosa ferma il lancio se manca** (non sono date, sono condizioni): accessi a Scaleway e Brevo dal Titolare (D1), persone reali e revisione legale (D3 a-c, e, g), prova chiusa conclusa (P11), QA finale positivo.

---

## 9. Decisioni per il Titolare — una sola lista

> **Stato: risposte del Titolare del 7 dicembre 2026, sera (commento su LUC-104): «come consigliato».** D1 e D2 sono chiuse, come anche D3 (f). Restano aperti solo i punti di D3 sulle persone: (a)-(e) e (g).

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

### 9.2 Ancora aperte (D3, persone e documenti: nessun nome per ora)

Valgono i default sotto. **Senza (a), (b) o (c) non c'è prova chiusa né lancio.** Nei testi non compaiono email né tempi di risposta promessi: il contatto passa dal modulo.

| # | Cosa serve | Perché | Default finché manca |
|---|---|---|---|
| D3 (a) | **Psicologo** iscritto all'Albo con esperienza DSA, più un sostituto, con email (LUC-11) | Firma "Rivisto da" su ogni guida: senza di lui non esce nessuna guida (R-4, R-15) | Le guide restano in bozza; nessuna prova chiusa né lancio |
| D3 (b) | **5 moderatori formati + 1 riserva**, con il responsabile | Con 4 apre la Piazza, ma il Ritrovo resta spento (R-8) | Nessuna prova chiusa né lancio |
| D3 (c) | **Titolare del trattamento e un legale** | Informativa unica, DPIA estesa al riepilogo, parere sulle push, DPA con Scaleway e Brevo, accordo tipo con i professionisti (R-9) | Push spente; nessuna prova chiusa né lancio |
| D3 (d) | **Email e tempi di risposta** per professionisti ed enti | Per i contatti nei testi di `professionisti.html` | Nei testi niente email e niente tempi: si usa solo il modulo |
| D3 (e) | Una persona per la prova con **VoiceOver/TalkBack** e le chiamate 19696/112 (LUC-22) | Criterio del QA finale (G4) | Il QA finale non si chiude |
| D3 (g) | Ok a canali e testo degli **inviti alla prova chiusa**, quando Sara li prepara | Primo contatto con persone esterne | Nessun invito, nessuna prova chiusa |
