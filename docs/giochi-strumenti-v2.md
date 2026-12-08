# Giochi e strumenti v2: cosa serve davvero al bambino per i compiti

> LUC-185 · Paolo (Esperto DSA), 8 dicembre 2026 · **Solo analisi e proposta, niente codice.**
> Rivisto da Elena (aspetto emotivo ed età, LUC-188) e da Sofia (come si vedono, LUC-189). Le loro note sono già dentro §2, §3, §5, §6 e §7.
> Il riassunto per il Titolare è alla fine (§8).

## 0. In breve

Oggi l'app ha **3 giochi e 5 strumenti**. Sono fatti bene (voce, aiuti a scalini, niente voti, tutto sul dispositivo), ma **coprono poco i compiti veri**:

- per leggere il libro bisogna **riscrivere il testo** a mano in "Leggi per me": chi ha la dislessia non lo farà mai;
- per la matematica c'è solo la **tavola pitagorica**: mancano calcolatrice, linea dei numeri, incolonnare, misure e formule, cioè quello che c'è in quasi ogni PDP della primaria;
- per scrivere non c'è **niente** (né alfabetiere, né aiuto per doppie e suoni difficili, né correttore);
- i giochi allenano solo 3 abilità (b/d/p/q, sillabe, quantità fino a 20). Manca l'ortografia italiana (doppie, gn/gl/sc, h) e il calcolo a mente.

La proposta (§7) aggiunge **9 strumenti e 4 giochi al lancio (P1)**, più altri dopo. Le scelte più importanti sono due: **la foto della pagina letta da Lu** (OCR sul dispositivo) e **il pacchetto matematica** (calcolatrice che parla, linea dei numeri, incolonnare, misure e formule).

**Fasce dell'app:** in tutto il documento uso le fasce **A** (6–7 anni), **B** (8–9) e **C** (10–11). La fascia decide solo **cosa si vede all'inizio**: l'adulto, in "Per i grandi", può accendere o spegnere ogni strumento, perché età e classe non sempre coincidono e molti strumenti seguono il programma della classe.

**Le colonne "Per quale DSA" sono solo per noi.** Il bambino non vede mai etichette di DSA né la parola "PDP" (§5.1).

---

## 1. Inventario di oggi

Codice letto: `app.html` e `testi/giochi.it.json` sul ramo `build/luc-13-app` (commit `52a95a0`).

### 1.1 Giochi (partite brevi, 5/6/8 prove per fascia, aiuti in 3 scalini, una lucciola alla fine)

| Gioco | Cosa allena | Per quale DSA | Fasce (livelli) | Cosa gli manca per i compiti |
|---|---|---|---|---|
| **Specchio** (`bdpq`) | Distinguere b, d, p, q: prima la forma, poi il suono, poi la lettera dentro una parola e la parola intera (`dado / bado / pado`) | Dislessia, disortografia | A: forma, b/d, p/q · B: suono, parola · C: parola intera | Va bene come allenamento. Manca il **riferimento da consultare durante i compiti** (vedi "Lettere gemelle", §2). Le confusioni vere sono anche altre: **f/v, t/d, p/b, m/n** (suoni simili) e **6/9, 2/5, 3/ε** (forme). In fascia C ha un solo livello. |
| **Treno delle sillabe** (`syl`) | Rimettere in ordine le sillabe di una parola (`ca-sa`, `far-fal-la`, `qua-dri-fo-glio`) e le parole di una frase | Dislessia, disortografia | A: 2 sillabe · B: 3–4 sillabe · C: sillabe complesse e frasi | Allena la **sintesi sillabica**, ma non la **lettura rapida** delle sillabe, che è il punto debole della dislessia in italiano (vedi §3). Non tocca le **doppie** né i **suoni difficili** (gn, gl, sc, qu/cu), che sono gli errori più comuni nei dettati. |
| **Cornice del 10** (`ten`) | Vedere quanti sono senza contare uno a uno (riga da 5), numeri fino a 20, amici del 10 | Discalculia | A: fino a 10 · B e C: fino a 20 e amici del 10 | In fascia C è troppo facile. Si ferma a 20: mancano **numeri grandi, valore posizionale (h-da-u), calcolo a mente, tabelline con strategie**. |

### 1.2 Strumenti (a 2 tocchi dalla Casa, tutto sul dispositivo)

| Strumento | A cosa serve | Per quale DSA | Fasce | Cosa gli manca per i compiti |
|---|---|---|---|---|
| **Leggi per me** (`read`) | Sintesi vocale con 3 velocità, la parola letta si colora | Dislessia | A, B, C | **Il testo va scritto o incollato.** Il bambino non può copiare una pagina del libro: serve la **foto della pagina** (§2, OCR). Manca "tocca una parola e Lu la legge" e "rileggi questa frase". Da controllare: su Chrome per computer alcune voci italiane ("Google italiano") **funzionano in rete**; bisogna preferire le voci del dispositivo (`localService`). |
| **Righello di lettura** (`ruler`) | Una riga alla volta, fascia colorata, scurisce il resto | Dislessia | A, B, C | Funziona solo sul testo dentro l'app (esempio o testo da "Leggi per me"). Con la foto della pagina diventa davvero utile. |
| **Tavola pitagorica** (`pita`) | Tocchi due numeri, si illuminano riga e colonna, Lu legge il risultato; ricorda che 3×4 = 4×3 | Discalculia | B, C (nascosta in A) | Va bene. Le tabelline però si iniziano in **seconda** (7 anni, fascia A): un adulto deve poterla accendere anche lì. Utile in più: "nascondi i risultati" per allenarsi da solo. |
| **Lettere comode** (`font`) | Carattere (Lexend, Atkinson, classico), grandezza, spazi, sfondo | Dislessia | A, B, C | Completo. Vale per tutta l'app, quindi anche per gli strumenti nuovi. **Nella v2 esce dalla lista strumenti**: è un'impostazione e resta nel pulsante **Aa** in alto (Sofia, §6.1). |
| **La mia lista** (`lista`) | Scrivere i compiti e spuntarli | Tutti (organizzazione) | A, B, C | Bisogna **scrivere**: per un bambino con disgrafia o in prima è faticoso. Mancano **materie con icone**, il **giorno** ("per domani", "per venerdì"), lo **zaino** da preparare. |
| **Pausa** (`data-breathe`, non è nella lista strumenti) | Respiro guidato con Lu a fine partita | Tutti | A, B, C | C'è solo nei giochi. Durante i compiti serve un **timer di lavoro e pausa** (§2). |

**In sintesi:** gli strumenti di oggi servono a **leggere un testo che è già nell'app**. I compiti però stanno **sul libro e sul quaderno**. Il passo più importante è portare in app quello che c'è sulla carta (foto, voce) e coprire la matematica e la scrittura.

---

## 2. Cosa serve davvero a un bambino di 6–11 anni con DSA

### 2.1 Da dove partiamo

- **Legge 170/2010, art. 5:** gli studenti con DSA hanno diritto a strumenti compensativi e a misure dispensative, anche con tecnologie informatiche.
- **Linee guida MIUR 2011 (allegate al DM 5669/2011), §4.3.1 e §4.4:** gli strumenti compensativi "sostituiscono o facilitano la prestazione richiesta nell'abilità deficitaria". Gli esempi citati sono: **sintesi vocale, registratore, programmi di videoscrittura con correttore ortografico, calcolatrice, tabelle, formulari, mappe concettuali**. Nella primaria le Linee guida chiedono anche di **potenziare** le abilità (lettura, scrittura, calcolo) e di introdurre gli strumenti in modo graduale, insegnando al bambino a usarli.
- **Cosa si trova di solito nei PDP della primaria** (dalla mia esperienza con PDP e modelli di scuole e AID): tabella dell'alfabeto nei 4 caratteri, tabella delle sillabe e dei suoni difficili, linea dei numeri, tavola pitagorica, tabella delle misure, formulari di geometria, calcolatrice, sintesi vocale e audiolibri, schemi e mappe, testi più grandi e con meno righe, tempi più lunghi, verifiche orali al posto di quelle scritte.

**Regola per Lucciola:** ogni strumento **aiuta a fare**, non **fa al posto del bambino** quando il compito è proprio imparare quella cosa. Per esempio: la calcolatrice va bene per controllare o per un problema; l'incolonnatore guida i passi ma non scrive il risultato da solo. Quale strumento usare per quale compito lo decide il PDP con la scuola, non l'app. Nell'app lo diciamo ai genitori in modo semplice.

### 2.2 Valutazione degli esempi del Titolare

"Fasce" = dove lo strumento si vede all'inizio. "Accendibile" = nascosto all'inizio, lo accende l'adulto.

| Proposta | Serve? | A chi (fasce) | Perché | Note didattiche |
|---|---|---|---|---|
| **Calcolatrice che parla** | Sì, molto | Discalculia · B, C; accendibile in A | È nelle Linee guida e in quasi tutti i PDP. Leggere ad alta voce ogni tasto evita gli errori di trascrizione (69 invece di 96). In prima e seconda si sta imparando proprio a calcolare: per questo in A è spenta | Tasti grandi, nessun tasto in più (niente %, √, memoria). Lu legge il numero intero ("trecentoquaranta"), non le cifre una a una. Il risultato resta scritto grande |
| **Linea dei numeri** | Sì, molto | Discalculia · A, B, C | Strumento base per contare avanti e indietro, fare addizioni e sottrazioni a salti | 0–20 (A), 0–100 (B), 0–1000 e numeri negativi (C, per esempio le temperature). Salti di 1, 2, 5, 10 |
| **Tavola pitagorica interattiva** | C'è già | Discalculia · B, C; accendibile in A | — | Accendibile in fascia A da un adulto. Aggiungere "nascondi i risultati" |
| **Incolonnare le operazioni** | Sì, molto | Discalculia, disgrafia · B, C; accendibile in A | Incolonnare male è l'errore più frequente nelle operazioni scritte, anche quando il calcolo è giusto. In seconda (fascia A) le operazioni in colonna si fanno già | Colonne colorate h-da-u con le lettere sopra, caselle per riporto e prestito. **Non dà il risultato**: guida un passo alla volta e Lu legge le cifre. Il controllo finale si fa con la calcolatrice |
| **Formulari e misure** | Sì | Discalculia · misure accendibili in B, visibili in C; formule in C | Le misure iniziano in terza, le formule in quarta. Sono nei PDP | Scala delle misure (km…mm, l, g, €) con le frecce ×10 e :10; formule di perimetro e area delle figure della primaria, ciascuna con disegno |
| **Foto della pagina letta da Lu (OCR sul dispositivo)** | Sì, **la più utile** | Dislessia · A, B, C | Senza, "Leggi per me" non si usa per i compiti. È ciò che il bambino usa ogni giorno con il libro | Il testo riconosciuto va in "Leggi per me" e nel righello. Funziona bene sul testo stampato, **non sulla scrittura a mano**: va detto senza far sentire in colpa chi scrive a mano (§5.6). La foto non si salva e non esce dal dispositivo |
| **Dettatura vocale** | Sì, ma dopo | Disgrafia, disortografia · C; accendibile in B | È compensativo per produrre testi (riassunti, temi), ma nella primaria il bambino deve ancora imparare a scrivere | Solo riconoscimento **sul dispositivo** (vedi §4). I sistemi riconoscono peggio le voci dei bambini: va provato. P2, con un adulto che la attiva. Dopo 2 tentativi non riusciti Lu propone un'altra strada (§5.6) |
| **Mappe concettuali semplici** | Sì, per lo studio | Dislessia · C; accendibile in B | Previste dalle Linee guida per studiare storia, geografia, scienze | Versione semplice: un centro e 3–6 rami, con parola + immagine, Lu legge ogni nodo. Niente editor complicato. P2 |
| **Correttore che segnala senza giudicare** | Sì, ma dopo | Disortografia · C; accendibile in B | È nelle Linee guida (videoscrittura con correttore) | Parte **solo quando il bambino tocca "Controlla"**, mai mentre scrive. Mostra **3 parole per volta**, con una linea puntinata neutra. Chiede "Vuoi ascoltarla?", mai "errore". Serve un dizionario italiano sul dispositivo (licenza da controllare). P2 |
| **Agenda dei compiti** | Sì, molto | Tutti · A, B, C | Organizzarsi è una difficoltà frequente con i DSA. Aiuta anche il genitore a non fare da "agenda" | Evoluzione di "La mia lista": materia con icona, giorno, "zaino per domani". Si può scrivere poco o niente (icone, dettatura in futuro). Mai "in ritardo", niente serie di giorni, niente conteggio dei compiti non fatti (§5.4) |
| **Timer e pause** | Sì | Tutti · A, B, C | Lavorare a blocchi brevi con pause aiuta attenzione e fatica, soprattutto nella lettura | Tempi per fascia: **A 5 o 10 min, B 10 o 15, C 15 o 20**. Un disco che **si riempie di luce**, senza numeri che corrono, senza rosso e senza suoni forti. Alla fine Lu **propone** una pausa (respiro, già esiste), che si può saltare (§5.3) |
| **Orologio e calendario** | Sì | Discalculia, dislessia · A, B | Leggere l'orologio a lancette e ricordare giorni e mesi in ordine sono difficoltà frequenti | Orologio a lancette che si muove con il dito e dice l'ora a parole; giorni, mesi e stagioni in cerchio. Più gioco che strumento |
| **Alfabetiere e sillabe** | Sì, molto | Dislessia, disortografia, disgrafia · A, B, C | È in quasi tutti i PDP; in quarta e quinta molti lo prevedono ancora, soprattutto per il corsivo | Ogni lettera in **stampato maiuscolo, stampato minuscolo, corsivo** (con il verso del tratto), immagine e suono. Una pagina dei **suoni difficili**: gn, gl, sc, ch/gh, ci/gi, qu/cu/cqu, le doppie, h di "ho/ha/hanno". In C con l'aspetto "semplice" (§6.3) |
| **Lettere e numeri che si confondono** | Sì, come riferimento | Dislessia, discalculia · A, B, C | Il gioco Specchio allena, ma durante i compiti serve un "promemoria" da guardare | Una carta per coppia (b/d, p/q, 6/9, 2/5, f/v, t/d…) con un trucco visivo. Si unisce all'alfabetiere e alla linea dei numeri |
| **Problemi di matematica letti e spezzati in passi** | Sì, molto | Dislessia, discalculia · B, C | Spesso il bambino sa fare il calcolo ma non capisce il testo del problema | Lu legge il testo (da foto o scritto), colora i **numeri** e la **domanda**, poi guida 5 passi fissi: *Cosa so? Cosa mi chiede? Che operazione? Calcolo. Rispondo con una frase.* **Lu non risolve** il problema e non usa l'AI per farlo (§5.10). Niente regola "parola chiave = operazione" ("in tutto" = +): sbaglia spesso e la ricerca la sconsiglia. Al passo dell'operazione aiuta un disegno a barre |

### 2.3 Altri strumenti che propongo io

- **"Tocca e ascolta" ovunque:** in ogni strumento, toccare una parola o un numero lo fa leggere a Lu. Piccolo lavoro, grande utilità.
- **Lettura con le sillabe colorate** in "Leggi per me": opzione che separa le sillabe con due colori alternati (aiuta in prima e seconda; sillabazione automatica con regole italiane, si può fare sul dispositivo).
- **Tabella per l'analisi grammaticale** (fascia C): articoli, nomi, verbi con colori e domande guida ("Chi? Che cosa fa?"). È nei PDP di quarta e quinta. P3.
- **Tabelle da stampare:** molte scuole non lasciano usare il telefono in classe, e nelle verifiche le tabelle servono **di carta**. In "Per i grandi", un bottone "Stampa le tabelle" con PDF A4 già pronti dentro l'app (tavola pitagorica, linea dei numeri, alfabetiere e suoni difficili, misure e formule), nello stesso stile ma ben leggibili in bianco e nero. Costa poco e serve molto.

### 2.4 Cosa **non** propongo

- **Registratore della lezione:** è nelle Linee guida, ma in classe registra anche insegnanti e compagni (privacy) e nella primaria si usa poco.
- **Riassunti o risposte fatte dall'AI:** fanno il compito al posto del bambino, e la v1 non usa AI generativa (C1).
- **Tracciare le lettere con il dito:** il tratto sullo schermo è diverso dalla penna sul foglio e non è provato che aiuti la scrittura su carta. Per la disgrafia serve la terapia, non un gioco.

### 2.5 Risposte alle domande di Sofia

- **Migliaia:** nei libri della primaria si trovano sia il punto (1.250) sia lo spazio (1 250), e fino a 4 cifre spesso nessun segno (1250). Propongo: **nessun segno fino a 9999, poi lo spazio** (12 500). Lo spazio è la regola internazionale e **non si confonde con la virgola dei decimali**, il punto invece sì. Lu legge comunque il numero intero.
- **Colori h-da-u:** non c'è una regola unica tra scuole e case editrici. Le due più comuni sono **u blu, da rosso, h verde** e **u rosso, da blu, h verde**. Confermo la tavolozza di Sofia (u blu, da corallo, h verde, k giallo): segue la prima, evita il rosso pieno che in Lucciola non si usa, e le lettere **u da h k** sempre sopra la colonna rendono chiaro l'ordine anche se a scuola usano colori diversi.

---

## 3. Giochi di allenamento da aggiungere

**Base scientifica, detta con onestà.** In italiano, lingua "trasparente", la dislessia si vede soprattutto nella **lentezza** della lettura più che negli errori (Zoccolotti e colleghi; Tressoldi e colleghi). Le sintesi delle ricerche dicono che gli allenamenti più utili sono quelli su **suoni e lettere** e sulla **lettura di sillabe e parole** (meta-analisi di Galuschka e colleghi, 2014). Per il numero, la **linea dei numeri** e i giochi lineari aiutano il senso del numero (Siegler e Ramani, 2008), e il calcolo migliora con le **strategie** (doppi, amici del 10) più che con la memoria a vuoto. Gli effetti sono **moderati** e non si trasferiscono da soli ai compiti. Quindi: i giochi di Lucciola sono **allenamento e piacere di riuscire**, non riabilitazione né terapia. La riabilitazione resta del logopedista. Questo va scritto anche ai genitori, senza promesse.

Tutti i giochi nuovi seguono le regole di oggi (GI1–GI6): circa 3 minuti, consegna ascoltabile di massimo 12 parole, aiuti a 3 scalini, nessun timer visibile, nessun punteggio, una lucciola alla fine, sfida più grande proposta e mai imposta. Nel riepilogo genitori c'è **solo "ha giocato"**: niente errori, tempi o confronti (§5.11).

| Gioco | Cosa allena | Base | DSA | Fasce | Come funziona |
|---|---|---|---|---|---|
| **Pesca il suono** | Consapevolezza fonologica: fondere e separare i suoni (fonemi) | Allenamento fonologico (Galuschka 2014) | Dislessia, disortografia | A, B | Lu dice "s-o-l-e" a pezzi: il bambino tocca l'immagine giusta. Al contrario: Lu dice "sole", il bambino tocca quanti suoni sente o il primo suono. **In B immagini e voce non infantili**: a 9 anni un gioco "da piccoli" si abbandona o fa vergognare |
| **Doppie** | Sentire e scrivere le doppie | Discriminazione uditiva; le doppie sono l'errore ortografico più tipico dell'italiano | Disortografia | B, C | Lu dice una parola (pala / palla, nono / nonno): il bambino sceglie con un'immagine, poi con la scritta. Aiuto: Lu la ridice allungando il suono |
| **Suoni difficili** | gn, gl, sc, ch/gh, qu/cu, h | Ortografia italiana | Disortografia, dislessia | B, C | Lu dice la parola, il bambino sceglie il pezzo che manca (`ba_o` → gn / ni). Una famiglia di suoni per partita |
| **Occhio di lucciola** (era "Sillabe lampo") | Riconoscere sillabe e parole frequenti in un colpo d'occhio | Allenamento sublessicale (Tressoldi) | Dislessia | B, C; **spento all'inizio, lo accende l'adulto** | La parola compare e poi si copre; il bambino tocca quella uguale. Condizioni di Elena in §5.7: "Fammela rivedere" sempre, la risposta non ha tempo, il gioco si regola per far riuscire il bambino quasi sempre, mai parole di velocità |
| **Salta sulla linea** | Senso del numero: dove sta un numero | Linea dei numeri (Siegler e Ramani 2008) | Discalculia | A, B, C | Lu dice un numero, il bambino lo mette sulla linea (0–10, 0–100, 0–1000). Aiuto: compaiono i punti di riferimento (5, 50, 500) |
| **Calcolo con i trucchi** | Calcolo a mente con le strategie | Strategie aritmetiche | Discalculia | B, C | Doppi e quasi doppi (6+7 = 6+6+1), passaggio del 10 (8+5 = 8+2+3), tabelline con i trucchi (×5 è metà di ×10, ×9 è ×10 meno uno). Gli aiuti mostrano il trucco con la cornice del 10 |
| **Che ore sono?** | Leggere l'orologio a lancette | — | Discalculia | B | Lu dice un'ora, il bambino sposta le lancette. P3 |
| **Specchio e Cornice del 10, livelli nuovi per C** | — | — | — | C | Item davvero da quarta e quinta, non "da piccoli" (§5.12). **Specchio C:** coppie di suoni simili (f/v, t/d, p/b) dentro parole lunghe e frasi con due parole vere, una sola giusta nella frase ("Dal tetto Lu **v**ede la città": vede / fede). Mai parole che non esistono (LUC-228). **Cornice C:** migliaia con il valore posizionale (k-h-da-u) e decimi (una cornice piena = 1 intero). I livelli di oggi restano come **"Ripasso"**, che sceglie il bambino e Lu non propone da sola |

### 3.1 Occhio di lucciola: regole del tempo (per la mini-spec)

Elena mi chiede un tempo minimo fisso. Propongo questi valori, **da provare con bambini veri** prima del lancio del gioco:

| | Tempo all'inizio | Tempo minimo (mai sotto) | Quando si accorcia | Quando si allunga |
|---|---|---|---|---|
| **Fascia B** | 2 secondi | 1 secondo | dopo 4 risposte giuste di fila, del 10% | subito dopo 1 errore, del 25% |
| **Fascia C** | 1,5 secondi | 0,7 secondi | dopo 4 risposte giuste di fila, del 10% | subito dopo 1 errore, del 25% |

- Obiettivo: il bambino riesce **in circa 9 prove su 10**. Se in una partita sbaglia più di 2 volte, la partita dopo riparte dal tempo iniziale.
- Parole: 2–3 sillabe, molto frequenti, scelte e approvate da me (GI4). Le alternative tra cui scegliere sono diverse in modo chiaro (non `pala / palla`: quello è il gioco Doppie).
- "Fammela rivedere" fa ricomparire la parola con il tempo iniziale e **non conta come errore**.

---

## 4. Vincoli tecnici e privacy (cosa resta sul dispositivo)

Regola: **nessun testo, foto o voce del bambino esce dal dispositivo.** Il riepilogo per i genitori conta solo l'uso (`tool:foto` usato 10 minuti), mai il contenuto, i risultati o i tempi di risposta.

| Cosa | Come si può fare sul dispositivo | Cosa evitare |
|---|---|---|
| **OCR (foto della pagina)** | App (Capacitor, `capacitor.config.json` c'è già): iPhone con **Apple Vision**, Android con **ML Kit Text Recognition** (modello latino incluso nell'app). Sito/PWA: **Tesseract.js** con il modello italiano salvato nel progetto (diversi MB, si scarica una volta e poi va offline). Tutti danno la posizione delle righe: serve per illuminare la riga letta sulla foto (§6.4) | Servizi OCR in cloud (Google Cloud Vision, Azure ecc.) |
| **Dettatura** | iPhone: riconoscimento vocale con **solo sul dispositivo** obbligatorio. Android: riconoscitore sul dispositivo (Android 12+). Alternativa: modello Whisper piccolo sul dispositivo (pesante) | **Web Speech API nel browser**: su Chrome manda l'audio ai server di Google. Non va usata |
| **Sintesi vocale** | Già oggi: voci del dispositivo | Le voci "di rete" del browser: scegliere solo voci con `localService` |
| **Correttore** | Dizionario italiano salvato nel progetto | Dizionari in cloud. Licenza del dizionario da verificare (regola di `docs/librerie-esterne.md`) |
| **Foto** | Si legge e si cancella subito. Non va nella galleria. Sotto la miniatura c'è sempre "La foto non si salva" | Salvare la foto o il testo per "migliorare il servizio" |

Le librerie nuove seguono `docs/librerie-esterne.md`: versione fissata, licenza accanto, nessuna rete, verifica di Davide. Per l'informativa privacy (LUC-156) serve una riga per fotocamera e microfono.

---

## 5. Aspetto emotivo ed età (rivisto da Elena, LUC-188)

1. **Gli strumenti non sono "per chi non ce la fa".** Nomi neutri e da grandi ("Calcolatrice", "Foto che parla"). Da evitare: "aiutino", "facile", "speciale", "aiuto extra". **Il bambino non vede mai etichette di DSA**: niente "per la dislessia", niente "dal tuo PDP"; nella riga in alto c'è solo "I miei strumenti". Lu può rendere normale l'uso ("Anche i grandi usano la calcolatrice"), mai "così ce la fai anche tu". Il testo fisso TU6 per i genitori vale anche qui.
2. **Fascia C e uso in classe.** Il rischio più grande davanti ai compagni è **la voce di Lu che parla forte**, più dell'aspetto. Negli strumenti c'è un **modo silenzioso** facile da trovare (testo evidenziato senza voce, oppure voce solo con le cuffie) e, alla prima volta che si usa la voce, l'invito "Metti le cuffie?". Negli strumenti niente suoni di festa e niente animazioni di lucciole. In fascia C Lu compare solo quando parla (§6.3).
3. **Timer.** Tempi per fascia: **A 5 o 10 minuti, B 10 o 15, C 15 o 20** (a 6 anni 20 minuti sono troppi, e mostrarli vuol dire suggerirli). Il disco **si riempie di luce**, non si svuota. Niente secondi, niente rosso, niente "tempo scaduto". Il bambino lo ferma quando vuole e Lu non dice niente. Alla fine la pausa è **proposta** e si può saltare; il respiro non è obbligatorio. Il genitore può suggerire un tempo ma **non può imporre un conto alla rovescia**, e la durata non diventa un dato da "migliorare" nel riepilogo.
4. **Agenda.** Niente "in ritardo", niente compiti in rosso. Niente serie di giorni ("5 giorni di fila") e niente conteggio dei compiti non fatti, **nemmeno nella vista genitori**. I compiti vecchi dopo qualche giorno si mettono da parte da soli, oppure Lu chiede in modo neutro: "Lo togliamo dalla lista?". La spunta ha una piccola luce; niente lodi per la quantità ("hai fatto 6 compiti!").
5. **Correttore.** Per un bambino con disortografia una pagina piena di segni è devastante. Il controllo parte **solo quando il bambino tocca "Controlla"**, non mentre scrive, e mostra **3 parole per volta**. Linea puntinata e neutra, mai ondulata rossa. La frase è "Vuoi ascoltarla?", mai "errore" o "sbagliato". Nessun numero, né al bambino né al genitore.
6. **Foto e dettatura: se la macchina non capisce, la colpa è sempre della macchina o di Lu, mai del bambino.**
   - Foto scura o mossa: "La foto è un po' scura. Proviamo con più luce?"
   - Quaderno scritto a mano (caso delicato per chi ha la disgrafia): "Io leggo bene le lettere stampate dei libri. Quelle scritte a mano ancora non le so leggere." Mai un messaggio che faccia pensare "scrivo male".
   - Dettatura (P2): "Non ho sentito bene io, me lo ridici?", mai "Non ho capito cosa hai detto". Dopo **2 tentativi** non riusciti Lu propone un'altra strada (scrivere, o chiedere a un adulto) e non chiede una terza volta.
7. **Occhio di lucciola (era "Sillabe lampo"): si fa in P2 solo con queste condizioni.** La dislessia in italiano è soprattutto lentezza, e questo gioco lavora proprio lì: il bambino sente "è sparita prima che riuscissi a leggerla", che è quello che vive a scuola.
   - Nome nuovo, senza idea di velocità: **"Occhio di lucciola"**.
   - **"Fammela rivedere"** sempre disponibile, senza limiti; non conta come errore.
   - Il gioco si regola per far riuscire il bambino **quasi sempre (circa 9 prove su 10)**, non per trovare il suo limite; tempo minimo fisso per B e C (§3.1). Dopo che la parola si copre, **la risposta non ha tempo**.
   - **Mai** parole di velocità da Lu ("veloce", "più rapido", "record"). Dopo 2 errori di fila il gioco rallenta da solo senza dirlo; se succede ancora, Lu propone "Facciamola durare di più?" oppure una pausa.
   - **Nessun tempo nel riepilogo genitori**: solo "ha giocato".
   - **Spento all'inizio, lo accende l'adulto** in "Per i grandi", perché è il gioco più vicino al lavoro del logopedista. Testo per i genitori: "Se il bambino segue un percorso con il logopedista, chiedete a lui se aggiungerlo."
   - In fascia B si parte più lenti che in C.
8. **Fascia A (6–7 anni).** Strumenti con poche parole, molte immagini e voce. **Incolonnare, tavola e calcolatrice** sono spenti all'inizio ma **l'adulto li può accendere** (in seconda tabelline e colonne si fanno già). Correttore, mappe e formule restano nascosti. "Nascosto" vuol dire che **lo strumento non compare**: niente lucchetti, niente icone grigie, niente "quando sarai grande". Vedere cose chiuse dice al bambino "non sei ancora capace".
9. **Gli strumenti non accendono lucciole.** Le lucciole restano dei giochi: se la calcolatrice desse premi sembrerebbe una gara, e usarla è un diritto, non un merito.
10. **Frustrazione ed emozioni forti durante giochi e strumenti.** Se il bambino scrive o dice frasi come "sono stupido", "non ci riesco mai", "sono lento", valgono le regole di sicurezza della chat. Lu accoglie senza sminuire ("Sembra proprio faticoso"), non risponde "ma no, sei bravissimo!", propone una pausa e, se l'emozione è forte, invita a parlarne con un adulto di fiducia. Da ogni strumento si arriva a Lu con un tocco. Vale soprattutto per Occhio di lucciola, Doppie e Passi del problema.
11. **Passi del problema: quando il bambino chiede "dimmelo tu".** Lu non risolve, ma il "no" non deve sembrare un rifiuto: "Lo troviamo insieme. Guardiamo la domanda: cosa ti chiede?". Dopo 2 richieste propone un aiuto più grande (un passo già fatto come esempio) oppure di chiedere a un adulto.
12. **Riepilogo genitori: solo l'uso, mai i risultati.** Per tutti gli strumenti e i giochi nuovi: niente errori, tempi, confronti tra settimane o con altri bambini. È una regola di privacy (§4) e anche una regola emotiva.
13. **Niente "da piccoli" in fascia C.** Livelli e immagini troppo semplici a 10–11 anni pesano sull'autostima: per Specchio e Cornice servono item davvero di quarta e quinta, e i livelli facili restano come "Ripasso" scelto dal bambino (§3).

---

## 6. Come si vedono (rivisto da Sofia, LUC-189)

Sono idee a parole; i dettagli grafici li decide Sofia quando gli strumenti entrano nel P1.

1. **Schermata Strumenti: 4 gruppi sulla stessa pagina** (Leggere · Scrivere · Contare · Organizzarmi), così si resta a 2 tocchi (ST6).
   - In alto 4 pulsanti che **fanno scorrere** la pagina fino al gruppo, senza aprire un'altra schermata.
   - Tessere in 2 colonne con icona e nome corto (massimo 2 parole); la frase di spiegazione la legge Lu con "Tocca e ascolta" e la legge il lettore di schermo. In fascia A 1 colonna con la frase, perché gli strumenti sono pochi.
   - Ogni gruppo ha un colore (Leggere giallo, Scrivere menta, Contare azzurro, Organizzarmi corallo chiaro) come **striscia a sinistra del titolo** e tinta leggera sulle tessere. Il colore non è mai l'unico segno: ci sono sempre titolo e icona.
   - **"Lettere comode" esce dalla lista**: resta nel pulsante Aa.
   - Gli strumenti nascosti **non si vedono e basta** (§5.8).
   - L'ordine resta **sempre lo stesso** e non cambia con l'uso: chi ha un DSA ricorda il posto delle cose.
2. **"I miei strumenti":** una riga in alto con **4 strumenti al massimo**, tessere della stessa grandezza. Se è vuota non si vede. Li sceglie il genitore in "Per i grandi" (per esempio quelli del PDP) o il bambino con il pulsante **"Tienilo nei miei"** dentro ogni strumento (niente pressione lunga). Il bambino non vede chi l'ha scelto né la parola "PDP". Uno strumento scelto **resta anche nel suo gruppo**.
3. **"Aspetto" per fascia, non un'interfaccia diversa.**
   - Negli strumenti **icone a linea per tutte le fasce** (tratto 2 px, punte arrotondate, navy): le emoji cambiano tra iPhone e Android e sembrano da piccoli. Emoji e disegni restano nei giochi.
   - Fascia C: tessere bianche con la striscia del gruppo, angoli un po' meno tondi, niente maiuscolo e niente punti esclamativi nei titoli, **Lu compare solo quando parla**.
   - **Il testo non diventa più piccolo**: restano Lexend, grandezza e spazi di Lettere comode.
   - In fascia B il bambino può scegliere in Lettere comode **"Aspetto: colorato / semplice"**.
   - In classe gli strumenti sono discreti: niente che si muove o salta, niente suoni non chiesti, "Metti le cuffie?" alla prima voce (§5.2).
4. **Foto che parla, in 3 passi**, con la foto in una **miniatura fissa in alto** e il testo sotto (se la foto stesse sotto un testo lungo, scorrendo si perderebbe):
   1. **Inquadra:** 4 angoli guida e "Tieni il telefono dritto sopra la pagina". Pulsante grande, a mano: niente conto alla rovescia, niente lampo bianco.
   2. **Scegli il pezzo:** i blocchi di testo trovati sono contornati in giallo e il bambino tocca quelli da leggere; all'inizio sono scelti tutti, in ordine di lettura. Una pagina del libro ha riquadri, didascalie ed esercizi: questo passo è il più utile.
   3. **Leggi:** testo grande con Lettere comode, righello e "Leggi per me".
   - P1: la miniatura si tocca e si ingrandisce. P2: mentre Lu legge, sulla foto ingrandita si illumina la riga letta, così il bambino ritrova il punto sul libro.
   - Le parole riconosciute male **non si segnano al bambino** (niente rosso, niente punti interrogativi).
   - Mentre riconosce, Lu mostra "Sto leggendo la foto" con 3 puntini **fermi** che si accendono uno dopo l'altro; con il movimento ridotto resta solo la frase.
   - Sotto la miniatura sempre **"La foto non si salva"**.
5. **Matematica: tasti grandi e una sola tavolozza h-da-u.**
   - 44×44 px è il minimo, non l'obiettivo: **tasti della calcolatrice 64 px** con 8 px di spazio, **caselle per incolonnare 56 px**, **caselle del riporto 44 px**. Calcolatrice 4×4 più un **=** largo, numero grande, virgola per i decimali; migliaia con lo spazio (§2.5).
   - Tavolozza unica: **u** blu `#7E95F7` / `#C9D3FF`, **da** corallo `#FFB4A6`, **h** verde `#9FE3CF`, **k** giallo `#FFC83D`. Cifre sempre navy, mai testo bianco. Le lettere **u da h k** sono sempre sopra la colonna: il colore non è mai l'unico segno (corallo e verde si confondono per chi non distingue bene rosso e verde). Scelta dei colori confermata in §2.5.
   - **Cornice del 10:** pallini pieni blu (unità); il secondo gruppo da 5 si riconosce solo dall'anello navy che c'è già. Nel livello fino a 100, una cornice piena diventa **una decina**: bordo corallo e lettera "da".
   - **Linea dei numeri:** navy e senza colori; tacche delle decine più alte, numeri scritti ogni 10, salti come archi con la scritta "+10" (circa 300 ms, subito con il movimento ridotto).
   - **Incolonnare:** ogni colonna con la sua tinta per tutta l'altezza; la colonna su cui si lavora ha il contorno giallo fermo e si va da destra a sinistra; caselle del riporto con bordo tratteggiato; riga del risultato navy.
   - La calcolatrice resta **neutra**; cifre colorate solo come opzione.
6. **Disegni che Sofia prepara con la mini-spec:** corsivo con una freccia numerata **ferma** per ogni tratto (l'animazione parte solo se il bambino la tocca); figure delle formule con linee navy, lati con le lettere, area con la tinta del gruppo Contare.

---

## 7. Proposta in ordine di utilità

Difficoltà: **S** = pochi giorni · **M** = 1–2 settimane · **L** = più di 2 settimane (stime da confermare con Matteo e Luca).
Priorità: **P1** = da avere al lancio · **P2** = subito dopo · **P3** = più avanti.
Fasce: dove si vede all'inizio; "acc." = l'adulto lo può accendere anche in quella fascia.

| # | Nome | Tipo | A chi serve | Fasce | Perché | Difficoltà | Cosa serve | Priorità |
|---|---|---|---|---|---|---|---|---|
| 1 | **Foto che parla** (foto della pagina → Leggi per me + righello) | Strumento | Dislessia | A, B, C | Rende "Leggi per me" utile per i compiti veri: il libro | **L** | OCR **sul dispositivo** (Vision, ML Kit; Tesseract.js per il web), fotocamera, voce per l'informativa | **P1** |
| 2 | **Calcolatrice che parla** | Strumento | Discalculia | B, C (acc. A) | Nelle Linee guida e in quasi ogni PDP | S | Sintesi vocale che c'è già | **P1** |
| 3 | **Linea dei numeri** | Strumento | Discalculia | A, B, C | Base del calcolo nella primaria | S | Niente di nuovo | **P1** |
| 4 | **Alfabetiere e suoni difficili** (con lettere gemelle) | Strumento | Dislessia, disortografia, disgrafia | A, B, C | In quasi ogni PDP della primaria | S–M | Corsivo con il verso del tratto (Sofia), audio delle lettere (voce di Lu) | **P1** |
| 5 | **Incolonnare** | Strumento | Discalculia, disgrafia | B, C (acc. A) | Errore più frequente nelle operazioni scritte | M | Niente di nuovo | **P1** |
| 6 | **Agenda dei compiti** (evoluzione di "La mia lista") | Strumento | Tutti | A, B, C | Organizzarsi; uso ogni giorno | M | Solo sul dispositivo come oggi | **P1** |
| 7 | **Timer e pause** | Strumento | Tutti | A, B, C (tempi per fascia) | Lavoro a blocchi, meno fatica | S | Respiro con Lu che c'è già | **P1** |
| 8 | **Misure e formule** | Strumento | Discalculia | Misure: C (acc. B) · Formule: C | Nei PDP di terza, quarta e quinta | S | Disegni delle figure (Sofia) | **P1** |
| 9 | **Passi del problema** (testo letto, numeri e domanda colorati, 5 passi) | Strumento | Dislessia, discalculia | B, C | Capire il testo è spesso il vero ostacolo | M | Meglio con la Foto che parla; senza AI | **P1** |
| 10 | **Tocca e ascolta** e **modo silenzioso** in tutti gli strumenti | Miglioria | Dislessia; tutti in classe | A, B, C | Ascoltare una parola quando serve; non farsi sentire dai compagni | S | Niente di nuovo | **P1** |
| 11 | **Tavola pitagorica**: accendibile in fascia A, "nascondi i risultati" | Miglioria | Discalculia | B, C (acc. A) | Le tabelline si iniziano in seconda | S | Interruttore in "Per i grandi" | **P1** |
| 12 | **Doppie** | Gioco | Disortografia | B, C | Errore ortografico più tipico dell'italiano | M | Audio delle parole (voce di Lu, nuovi mp3) | **P1** |
| 13 | **Pesca il suono** | Gioco | Dislessia, disortografia | A, B | Consapevolezza fonologica, base della lettura | M | Audio a pezzi (voce di Lu); immagini non infantili in B | **P1** |
| 14 | **Salta sulla linea** | Gioco | Discalculia | A, B, C | Senso del numero | M | Riusa la Linea dei numeri | **P1** |
| 15 | **Calcolo con i trucchi** | Gioco | Discalculia | B, C | Calcolo a mente con strategie | M | Riusa la Cornice del 10 | **P1** |
| 16 | **Suoni difficili** | Gioco | Disortografia, dislessia | B, C | gn, gl, sc, qu/cu, h | M | Audio (voce di Lu) | P2 |
| 17 | **Occhio di lucciola** (era "Sillabe lampo") | Gioco | Dislessia | B, C, solo se lo accende l'adulto | Riconoscere sillabe e parole frequenti | M | Condizioni di Elena (§5.7) e tempi di §3.1; prova con bambini | P2 |
| 18 | **Dettatura** | Strumento | Disgrafia, disortografia | C (acc. B) | Produrre testi senza la fatica della scrittura | L | Riconoscimento **sul dispositivo**; mai Web Speech API del browser | P2 |
| 19 | **Correttore gentile** | Strumento | Disortografia | C (acc. B) | Videoscrittura con correttore (Linee guida) | M–L | Dizionario italiano sul dispositivo, licenza da verificare | P2 |
| 20 | **Mappa semplice** | Strumento | Dislessia | C (acc. B) | Studiare storia, geografia, scienze | L | Niente di nuovo | P2 |
| 21 | **Sillabe colorate** in Leggi per me | Miglioria | Dislessia | A, B | Lettura nei primi anni | S–M | Sillabazione italiana sul dispositivo | P2 |
| 22 | **Specchio e Cornice, livelli per la fascia C** (+ "Ripasso") | Miglioria | Dislessia, discalculia | C | Oggi in C sono troppo facili e sembrano da piccoli | S | Nuovi item approvati da me (§3) | P2 |
| 23 | **Orologio e calendario** (strumento + gioco "Che ore sono?") | Strumento e gioco | Discalculia, dislessia | A, B | Tempo e sequenze | M | Niente di nuovo | P3 |
| 24 | **Tabella dell'analisi grammaticale** | Strumento | Dislessia, disortografia | C | Nei PDP di quarta e quinta | S | Niente di nuovo | P3 |
| 25 | **Tabelle da stampare** (§2.3) | Miglioria | Tutti | A, B, C | A scuola spesso il telefono non si usa; in verifica servono su carta | S | PDF dentro l'app, niente download da internet | P2 (si può anticipare: costa poco) |

**Se il P1 è troppo per il lancio**, l'ordine in cui tagliare è dal basso: prima i giochi 13–15 (passano a P2), poi 9 e 8. **Non toglierei mai** 1, 2, 3, 4: sono quello che un genitore cerca quando legge "strumenti compensativi".

**Prima di costruire:** per ogni strumento P1 scrivo la mini-spec didattica (come per i giochi di LUC-5) e gli item (parole, numeri, misure, formule), e li approvo come previsto da GI4 e ST7. Le regole di §5 entrano in ogni mini-spec; Elena e Sofia le rivedono.

---

## 8. Riassunto per il Titolare (10 righe)

1. Oggi l'app ha 3 giochi e 5 strumenti: fatti bene, ma servono poco per i compiti veri.
2. Il limite più grande: per farsi leggere un testo il bambino deve prima riscriverlo. Chi ha la dislessia non lo farà.
3. Proposta n. 1: **foto della pagina letta da Lu**, con riconoscimento del testo **sul telefono**, senza mandare nulla fuori. È il lavoro più lungo (L), ma il più utile.
4. Proposta n. 2: **pacchetto matematica**: calcolatrice che parla, linea dei numeri, incolonnare, misure e formule, passi del problema. Sono negli strumenti delle Linee guida 2011 e in quasi ogni PDP della primaria.
5. Proposta n. 3: **scrivere e organizzarsi**: alfabetiere con i suoni difficili, agenda dei compiti, timer con pause.
6. Giochi nuovi al lancio: **Doppie**, **Pesca il suono**, **Salta sulla linea**, **Calcolo con i trucchi**. Hanno basi scientifiche, ma sono allenamento, non terapia.
7. Dopo il lancio (P2): dettatura e correttore (solo sul dispositivo), mappe semplici, altri giochi di ortografia e lettura; "Occhio di lucciola" solo se lo accende l'adulto.
8. In totale al lancio: 9 strumenti nuovi, 2 migliorie e 4 giochi. Se è troppo, si tagliano prima i giochi; calcolatrice, linea, alfabetiere e foto restano.
9. Regole sempre valide: gli strumenti aiutano a fare, non fanno al posto del bambino; niente etichette di DSA, niente voti né tempi ai genitori; cosa usare lo decide il PDP con la scuola.
10. Serve la sua scelta su cosa entra nel P1; poi scrivo le mini-spec e gli item, Elena e Sofia rivedono, Matteo e Luca stimano.
