# Giochi e strumenti v2: cosa serve davvero al bambino per i compiti

> LUC-185 · Paolo (Esperto DSA), 8 dicembre 2026 · **Solo analisi e proposta, niente codice.**
> Da rivedere: Elena (aspetto emotivo ed età, §5) e Sofia (come si vedono, §6). Le loro note andranno nei punti segnati **[Elena]** e **[Sofia]**.
> Il riassunto per il Titolare è alla fine (§8).

## 0. In breve

Oggi l'app ha **3 giochi e 5 strumenti**. Sono fatti bene (voce, aiuti a scalini, niente voti, tutto sul dispositivo), ma **coprono poco i compiti veri**:

- per leggere il libro bisogna **riscrivere il testo** a mano in "Leggi per me": chi ha la dislessia non lo farà mai;
- per la matematica c'è solo la **tavola pitagorica**: mancano calcolatrice, linea dei numeri, incolonnare, misure e formule, cioè quello che c'è in quasi ogni PDP della primaria;
- per scrivere non c'è **niente** (né alfabetiere, né aiuto per doppie e suoni difficili, né correttore);
- i giochi allenano solo 3 abilità (b/d/p/q, sillabe, quantità fino a 20). Manca l'ortografia italiana (doppie, gn/gl/sc, h) e il calcolo a mente.

La proposta (§7) aggiunge **9 strumenti e 4 giochi al lancio (P1)**, più altri dopo. Le scelte più importanti sono due: **la foto della pagina letta da Lu** (OCR sul dispositivo) e **il pacchetto matematica** (calcolatrice che parla, linea dei numeri, incolonnare, misure e formule).

---

## 1. Inventario di oggi

Codice letto: `app.html` e `testi/giochi.it.json` sul ramo `build/luc-13-app` (commit `52a95a0`). Fasce d'età dell'app: **A** 6–7 anni, **B** 8–9, **C** 10–11.

### 1.1 Giochi (partite brevi, 5/6/8 prove per fascia, aiuti in 3 scalini, una lucciola alla fine)

| Gioco | Cosa allena | Per quale DSA | Età (livelli) | Cosa gli manca per i compiti |
|---|---|---|---|---|
| **Specchio** (`bdpq`) | Distinguere b, d, p, q: prima la forma, poi il suono, poi la lettera dentro una parola e la parola intera (`dado / bado / pado`) | Dislessia, disortografia | A: forma, b/d, p/q · B: suono, parola · C: parola intera | Va bene come allenamento. Manca il **riferimento da consultare durante i compiti** (vedi strumento "Lettere gemelle", §2). Le confusioni vere sono anche altre: **f/v, t/d, p/b, m/n** (suoni simili) e **6/9, 2/5, 3/ε** (forme). In fascia C ha un solo livello. |
| **Treno delle sillabe** (`syl`) | Rimettere in ordine le sillabe di una parola (`ca-sa`, `far-fal-la`, `qua-dri-fo-glio`) e le parole di una frase | Dislessia, disortografia | A: 2 sillabe · B: 3–4 sillabe · C: sillabe complesse e frasi | Allena la **sintesi sillabica**, ma non la **lettura veloce** delle sillabe, che è il punto debole della dislessia in italiano (vedi §3). Non tocca le **doppie** né i **suoni difficili** (gn, gl, sc, qu/cu), che sono gli errori più comuni nei dettati. |
| **Cornice del 10** (`ten`) | Vedere quanti sono senza contare uno a uno (riga da 5), numeri fino a 20, amici del 10 | Discalculia | A: fino a 10 · B e C: fino a 20 e amici del 10 | In fascia C è troppo facile. Si ferma a 20: mancano **numeri grandi, valore posizionale (h-da-u), calcolo a mente, tabelline con strategie**. |

### 1.2 Strumenti (a 2 tocchi dalla Casa, tutto sul dispositivo)

| Strumento | A cosa serve | Per quale DSA | Età | Cosa gli manca per i compiti |
|---|---|---|---|---|
| **Leggi per me** (`read`) | Sintesi vocale con 3 velocità, la parola letta si colora | Dislessia | Tutte | **Il testo va scritto o incollato.** Il bambino non può copiare una pagina del libro: serve la **foto della pagina** (§2, OCR). Manca "tocca una parola e Lu la legge" e "rileggi questa frase". Da controllare: su Chrome per computer alcune voci italiane ("Google italiano") **funzionano in rete**; bisogna preferire le voci del dispositivo (`localService`). |
| **Righello di lettura** (`ruler`) | Una riga alla volta, fascia colorata, scurisce il resto | Dislessia | Tutte | Funziona solo sul testo dentro l'app (esempio o testo da "Leggi per me"). Con la foto della pagina diventa davvero utile. |
| **Tavola pitagorica** (`pita`) | Tocchi due numeri, si illuminano riga e colonna, Lu legge il risultato; ricorda che 3×4 = 4×3 | Discalculia | Nascosta in fascia A | Va bene. Le tabelline però si iniziano in **seconda** (7 anni, fascia A): un adulto deve poterla accendere anche lì. Utile in più: "nascondi i risultati" per allenarsi da solo. |
| **Lettere comode** (`font`) | Carattere (Lexend, Atkinson, classico), grandezza, spazi, sfondo | Dislessia | Tutte | Completo. Vale per tutta l'app, quindi anche per gli strumenti nuovi. |
| **La mia lista** (`lista`) | Scrivere i compiti e spuntarli | Tutti (organizzazione) | Tutte | Bisogna **scrivere**: per un bambino con disgrafia o in prima è faticoso. Mancano **materie con icone**, il **giorno** ("per domani", "per venerdì"), lo **zaino** da preparare. |
| **Pausa** (`data-breathe`, non è nella lista strumenti) | Respiro guidato con Lu a fine partita | Tutti | Tutte | C'è solo nei giochi. Durante i compiti serve un **timer di lavoro e pausa** (§2). |

**In sintesi:** gli strumenti di oggi servono a **leggere un testo che è già nell'app**. I compiti però stanno **sul libro e sul quaderno**. Il passo più importante è portare in app quello che c'è sulla carta (foto, voce) e coprire la matematica e la scrittura.

---

## 2. Cosa serve davvero a un bambino di 6–11 anni con DSA

### 2.1 Da dove partiamo

- **Legge 170/2010, art. 5:** gli studenti con DSA hanno diritto a strumenti compensativi e a misure dispensative, anche con tecnologie informatiche.
- **Linee guida MIUR 2011 (allegate al DM 5669/2011), §4.3.1 e §4.4:** gli strumenti compensativi "sostituiscono o facilitano la prestazione richiesta nell'abilità deficitaria". Gli esempi citati sono: **sintesi vocale, registratore, programmi di videoscrittura con correttore ortografico, calcolatrice, tabelle, formulari, mappe concettuali**. Nella primaria le Linee guida chiedono anche di **potenziare** le abilità (lettura, scrittura, calcolo) e di introdurre gli strumenti in modo graduale, insegnando al bambino a usarli.
- **Cosa si trova di solito nei PDP della primaria** (dalla mia esperienza con PDP e modelli di scuole e AID): tabella dell'alfabeto nei 4 caratteri, tabella delle sillabe e dei suoni difficili, linea dei numeri, tavola pitagorica, tabella delle misure, formulari di geometria, calcolatrice, sintesi vocale e audiolibri, schemi e mappe, testi più grandi e con meno righe, tempi più lunghi, verifiche orali al posto di quelle scritte.

**Regola per Lucciola:** ogni strumento **aiuta a fare**, non **fa al posto del bambino** quando il compito è proprio imparare quella cosa. Per esempio: la calcolatrice va bene per controllare o per un problema; l'incolonnatore guida i passi ma non scrive il risultato da solo. Quale strumento usare per quale compito lo decide il PDP con la scuola, non l'app. Nell'app lo diciamo ai genitori in modo semplice.

### 2.2 Valutazione degli esempi del Titolare

| Proposta | Serve? | A chi | Perché | Note didattiche |
|---|---|---|---|---|
| **Calcolatrice che parla** | Sì, molto | Discalculia, 8–11 | È nelle Linee guida e in quasi tutti i PDP. Leggere ad alta voce ogni tasto evita gli errori di trascrizione (69 invece di 96) | Tasti grandi, nessun tasto in più (niente %, √, memoria). Lu legge il numero intero ("trecentoquaranta"), non le cifre una a una. Il risultato resta scritto grande |
| **Linea dei numeri** | Sì, molto | Discalculia, 6–9 | Strumento base per contare avanti e indietro, fare addizioni e sottrazioni a salti | Da 0–20 (A) a 0–100 e 0–1000 (B, C), con salti di 1, 2, 5, 10. Anche numeri negativi solo in C (es. temperature) |
| **Tavola pitagorica interattiva** | C'è già | Discalculia, 7–11 | — | Accenderla anche in fascia A (da un adulto). Aggiungere "nascondi i risultati" |
| **Incolonnare le operazioni** | Sì, molto | Discalculia, disgrafia, 7–11 | Incolonnare male è l'errore più frequente nelle operazioni scritte, anche quando il calcolo è giusto | Colonne colorate h-da-u con le lettere sopra, caselle per riporto e prestito. **Non dà il risultato**: guida un passo alla volta e Lu legge le cifre. Il controllo finale si fa con la calcolatrice |
| **Formulari e misure** | Sì | Discalculia, 9–11 | Tabella delle misure e formulari sono nei PDP di quarta e quinta | Scala delle misure (km…mm, l, g, €) con le frecce ×10 e :10; formule di perimetro e area delle figure della primaria, ciascuna con disegno |
| **Foto della pagina letta da Lu (OCR sul dispositivo)** | Sì, **la più utile** | Dislessia, 7–11 | Senza, "Leggi per me" non si usa per i compiti. È ciò che il bambino usa ogni giorno con il libro | Il testo riconosciuto va in "Leggi per me" e nel righello. Funziona bene sul testo stampato, **non sulla scrittura a mano**: va detto. La foto non si salva e non esce dal dispositivo |
| **Dettatura vocale** | Sì, ma dopo | Disgrafia, disortografia, 9–11 | È compensativo per produrre testi (riassunti, temi), ma nella primaria il bambino deve ancora imparare a scrivere | Solo riconoscimento **sul dispositivo** (vedi §4). I sistemi riconoscono peggio le voci dei bambini: va provato. Proposta: P2, con un adulto che la attiva |
| **Mappe concettuali semplici** | Sì, per lo studio | Dislessia, 9–11 | Previste dalle Linee guida per studiare storia, geografia, scienze | Versione semplice: un centro e 3–6 rami, con parola + immagine, Lu legge ogni nodo. Niente editor complicato. P2 |
| **Correttore che segnala senza giudicare** | Sì, ma dopo | Disortografia, 9–11 | È nelle Linee guida (videoscrittura con correttore) | Segna con una linea leggera, mai rosso, mai "errore". Propone di **ascoltare** la parola. Serve un dizionario italiano sul dispositivo (licenza da controllare). P2 |
| **Agenda dei compiti** | Sì, molto | Tutti, 7–11 | Organizzarsi è una difficoltà frequente con i DSA. Aiuta anche il genitore a non fare da "agenda" | Evoluzione della "La mia lista": materia con icona, giorno, "zaino per domani". Si può scrivere poco o niente (icone, dettatura in futuro). Mai "in ritardo" |
| **Timer e pause** | Sì | Tutti, 6–11 | Lavorare a blocchi brevi con pause aiuta attenzione e fatica, soprattutto nella lettura | Il bambino sceglie il tempo (10, 15, 20 minuti). Il tempo si vede come un disco che si svuota piano, senza numeri che corrono, senza rosso e senza suoni forti. Alla fine: pausa con Lu (respiro, già esiste) |
| **Orologio e calendario** | Sì | Discalculia, dislessia, 6–9 | Leggere l'orologio a lancette e ricordare giorni e mesi in ordine sono difficoltà frequenti | Orologio a lancette che si muove con il dito e dice l'ora a parole; giorni, mesi e stagioni in cerchio. Più gioco che strumento |
| **Alfabetiere e sillabe** | Sì, molto | Dislessia, disortografia, disgrafia, 6–9 | È in quasi tutti i PDP di prima, seconda e terza | Ogni lettera in **stampato maiuscolo, stampato minuscolo, corsivo** (con il verso del tratto), immagine e suono. Una pagina dei **suoni difficili**: gn, gl, sc, ch/gh, ci/gi, qu/cu/cqu, le doppie, h di "ho/ha/hanno" |
| **Lettere e numeri che si confondono** | Sì, come riferimento | Dislessia, discalculia, 6–9 | Il gioco Specchio allena, ma durante i compiti serve un "promemoria" da guardare | Una carta per coppia (b/d, p/q, 6/9, 2/5, f/v, t/d…) con un trucco visivo. Si unisce all'alfabetiere e alla linea dei numeri |
| **Problemi di matematica letti e spezzati in passi** | Sì, molto | Dislessia, discalculia, 8–11 | Spesso il bambino sa fare il calcolo ma non capisce il testo del problema | Lu legge il testo (da foto o scritto), colora i **numeri** e la **domanda**, poi guida 5 passi fissi: *Cosa so? Cosa mi chiede? Che operazione? Calcolo. Rispondo con una frase.* **Lu non risolve** il problema e non usa l'AI per farlo. Niente regola "parola chiave = operazione" ("in tutto" = +): sbaglia spesso e la ricerca la sconsiglia. Al passo dell'operazione aiuta un disegno a barre |

### 2.3 Altri strumenti che propongo io

- **"Tocca e ascolta" ovunque:** in ogni strumento, toccare una parola o un numero lo fa leggere a Lu. Piccolo lavoro, grande utilità.
- **Lettura con le sillabe colorate** in "Leggi per me": opzione che separa le sillabe con due colori alternati (aiuta in prima e seconda; sillabazione automatica con regole italiane, si può fare sul dispositivo).
- **Tabella per l'analisi grammaticale** (fascia C): articoli, nomi, verbi con colori e domande guida ("Chi? Che cosa fa?"). È nei PDP di quarta e quinta. P3.
- **Tabelle da stampare:** molte scuole non lasciano usare il telefono in classe, e nelle verifiche le tabelle servono **di carta**. In "Per i grandi", un bottone "Stampa le tabelle" con PDF A4 già pronti dentro l'app (tavola pitagorica, linea dei numeri, alfabetiere e suoni difficili, misure e formule), nello stesso stile ma ben leggibili in bianco e nero. Costa poco e serve molto.

### 2.4 Cosa **non** propongo

- **Registratore della lezione:** è nelle Linee guida, ma in classe registra anche insegnanti e compagni (privacy) e nella primaria si usa poco.
- **Riassunti o risposte fatte dall'AI:** fanno il compito al posto del bambino, e la v1 non usa AI generativa (C1).
- **Tracciare le lettere con il dito:** il tratto sullo schermo è diverso dalla penna sul foglio e non è provato che aiuti la scrittura su carta. Per la disgrafia serve la terapia, non un gioco.

---

## 3. Giochi di allenamento da aggiungere

**Base scientifica, detta con onestà.** In italiano, lingua "trasparente", la dislessia si vede soprattutto nella **lentezza** della lettura più che negli errori (Zoccolotti e colleghi; Tressoldi e colleghi). Le sintesi delle ricerche dicono che gli allenamenti più utili sono quelli su **suoni e lettere** e sulla **lettura di sillabe e parole** (meta-analisi di Galuschka e colleghi, 2014). Per il numero, la **linea dei numeri** e i giochi lineari aiutano il senso del numero (Siegler e Ramani, 2008), e il calcolo migliora con le **strategie** (doppi, amici del 10) più che con la memoria a vuoto. Gli effetti sono **moderati** e non si trasferiscono da soli ai compiti. Quindi: i giochi di Lucciola sono **allenamento e piacere di riuscire**, non riabilitazione né terapia. La riabilitazione resta del logopedista. Questo va scritto anche ai genitori, senza promesse.

Tutti i giochi nuovi seguono le regole di oggi (GI1–GI6): circa 3 minuti, consegna ascoltabile di massimo 12 parole, aiuti a 3 scalini, nessun timer visibile, nessun punteggio, una lucciola alla fine, sfida più grande proposta e mai imposta.

| Gioco | Cosa allena | Base | DSA | Età | Come funziona |
|---|---|---|---|---|---|
| **Pesca il suono** | Consapevolezza fonologica: fondere e separare i suoni (fonemi) | Allenamento fonologico (Galuschka 2014) | Dislessia, disortografia | A, B | Lu dice "s-o-l-e" a pezzi: il bambino tocca l'immagine giusta. Al contrario: Lu dice "sole", il bambino tocca quanti suoni sente o il primo suono |
| **Doppie** | Sentire e scrivere le doppie | Discriminazione uditiva; le doppie sono l'errore ortografico più tipico dell'italiano | Disortografia | B, C | Lu dice una parola (pala / palla, nono / nonno): il bambino sceglie con un'immagine, poi con la scritta. Aiuto: Lu la ridice allungando il suono |
| **Suoni difficili** | gn, gl, sc, ch/gh, qu/cu, h | Ortografia italiana | Disortografia, dislessia | B, C | Lu dice la parola, il bambino sceglie il pezzo che manca (`ba_o` → gn / ni). Una famiglia di suoni per partita |
| **Sillabe lampo** | Lettura veloce di sillabe e parole frequenti | Allenamento sublessicale (Tressoldi) | Dislessia | B, C | La parola compare per poco e poi si copre; il bambino tocca quella uguale. Il tempo di comparsa si adatta da solo e **non si vede mai**. Se sbaglia, la parola resta di più. **[Elena]**: va controllato che non diventi un gioco "di velocità" che mette ansia |
| **Salta sulla linea** | Senso del numero: dove sta un numero | Linea dei numeri (Siegler e Ramani 2008) | Discalculia | A, B, C | Lu dice un numero, il bambino lo mette sulla linea (0–10, 0–100, 0–1000). Aiuto: compaiono i punti di riferimento (5, 50, 500) |
| **Calcolo con i trucchi** | Calcolo a mente con le strategie | Strategie aritmetiche | Discalculia | B, C | Doppi e quasi doppi (6+7 = 6+6+1), passaggio del 10 (8+5 = 8+2+3), tabelline con i trucchi (×5 è metà di ×10, ×9 è ×10 meno uno). Gli aiuti mostrano il trucco con la cornice del 10 |
| **Che ore sono?** | Leggere l'orologio a lancette | — | Discalculia | B | Lu dice un'ora, il bambino sposta le lancette. P3 |
| **Specchio e Cornice del 10, nuovi livelli** | — | — | — | C | Specchio: coppie di suoni simili (f/v, t/d). Cornice: fino a 100 con le decine (h-da-u) |

---

## 4. Vincoli tecnici e privacy (cosa resta sul dispositivo)

Regola: **nessun testo, foto o voce del bambino esce dal dispositivo.** Il riepilogo per i genitori conta solo l'uso (`tool:foto` usato 10 minuti), mai il contenuto.

| Cosa | Come si può fare sul dispositivo | Cosa evitare |
|---|---|---|
| **OCR (foto della pagina)** | App (Capacitor, `capacitor.config.json` c'è già): iPhone con **Apple Vision**, Android con **ML Kit Text Recognition** (modello latino incluso nell'app). Sito/PWA: **Tesseract.js** con il modello italiano salvato nel progetto (diversi MB, si scarica una volta e poi va offline) | Servizi OCR in cloud (Google Cloud Vision, Azure ecc.) |
| **Dettatura** | iPhone: riconoscimento vocale con **solo sul dispositivo** obbligatorio. Android: riconoscitore sul dispositivo (Android 12+). Alternativa: modello Whisper piccolo sul dispositivo (pesante) | **Web Speech API nel browser**: su Chrome manda l'audio ai server di Google. Non va usata |
| **Sintesi vocale** | Già oggi: voci del dispositivo | Le voci "di rete" del browser: scegliere solo voci con `localService` |
| **Correttore** | Dizionario italiano salvato nel progetto | Dizionari in cloud. Licenza del dizionario da verificare (regola di `docs/librerie-esterne.md`) |
| **Foto** | Si legge e si cancella subito. Non va nella galleria | Salvare la foto o il testo per "migliorare il servizio" |

Le librerie nuove seguono `docs/librerie-esterne.md`: versione fissata, licenza accanto, nessuna rete, verifica di Davide. Per l'informativa privacy (LUC-156) serve una riga per fotocamera e microfono.

---

## 5. Aspetto emotivo ed età **[Elena]**

Punti che propongo io e che Elena deve confermare o correggere:

1. **Gli strumenti non sono "per chi non ce la fa".** Nomi neutri e da grandi ("Calcolatrice", "Foto che parla"), mai "aiutino". Il testo fisso TU6 per i genitori vale anche qui.
2. **Fascia C (10–11 anni):** il bambino usa gli strumenti anche in classe, davanti ai compagni. Serve un aspetto meno "infantile" negli strumenti (vedi §6), altrimenti non li userà.
3. **Timer:** lo sceglie il bambino, non mostra secondi, non suona forte, non dice "tempo scaduto". Alla fine propone una pausa, non "sbrigati".
4. **Agenda:** niente "in ritardo", niente compiti in rosso. Se un compito resta lì, Lu non commenta.
5. **Correttore:** mai rosso, mai "sbagliato", mai un numero di errori.
6. **Foto della pagina:** se il riconoscimento non funziona, la colpa è "della foto", mai del bambino ("La foto è un po' scura. Proviamo con più luce?").
7. **Sillabe lampo:** controllare che non metta ansia da velocità (vedi §3).
8. **Fascia A (6–7 anni):** strumenti con poche parole, molte immagini e voce. Alcuni strumenti (incolonnare, misure, formule, mappe, correttore) restano nascosti, come oggi la tavola.
9. **Gli strumenti non accendono lucciole.** Le lucciole restano dei giochi: se la calcolatrice desse premi sembrerebbe una gara, e usarla è un diritto, non un merito.
10. **Emozioni forti durante i compiti** (rabbia, pianto, "sono stupido"): da ogni strumento si arriva a Lu con un tocco, e Lu fa come oggi: accoglie e indirizza a un adulto di fiducia.

---

## 6. Come si vedono **[Sofia]**

Domande per Sofia, non decisioni:

1. Con più di 12 strumenti la schermata "Strumenti" diventa lunga. Proposta: **4 gruppi** con titolo e colore, sulla stessa pagina (così restano a 2 tocchi, ST6): **Leggere** · **Scrivere** · **Contare** · **Organizzarmi**.
2. **"I miei strumenti"** in alto: quelli scelti dal bambino o dal genitore (per esempio quelli scritti nel PDP).
3. Stile un po' più "da grandi" per la fascia C (meno emoji, icone a linea).
4. Foto della pagina: come mostrare la pagina e il testo riconosciuto insieme (testo sopra, foto piccola sotto?).
5. Calcolatrice, linea dei numeri e incolonnare: tasti e caselle grandi (almeno 44×44 px), colori h-da-u coerenti in tutti gli strumenti di matematica (stessi colori anche nella Cornice del 10).

---

## 7. Proposta in ordine di utilità

Difficoltà: **S** = pochi giorni · **M** = 1–2 settimane · **L** = più di 2 settimane (stime da confermare con Matteo e Luca).
Priorità: **P1** = da avere al lancio · **P2** = subito dopo · **P3** = più avanti.

| # | Nome | Tipo | A chi serve | Perché | Difficoltà | Cosa serve | Priorità |
|---|---|---|---|---|---|---|---|
| 1 | **Foto che parla** (foto della pagina → Leggi per me + righello) | Strumento | Dislessia, 7–11 | Rende "Leggi per me" utile per i compiti veri: il libro | **L** | OCR **sul dispositivo** (Vision, ML Kit; Tesseract.js per il web), fotocamera, voce per l'informativa | **P1** |
| 2 | **Calcolatrice che parla** | Strumento | Discalculia, 8–11 | Nelle Linee guida e in quasi ogni PDP | S | Sintesi vocale che c'è già | **P1** |
| 3 | **Linea dei numeri** | Strumento | Discalculia, 6–9 | Base del calcolo nella primaria | S | Niente di nuovo | **P1** |
| 4 | **Alfabetiere e suoni difficili** (con lettere gemelle) | Strumento | Dislessia, disortografia, disgrafia, 6–9 | In quasi ogni PDP del primo ciclo | S–M | Corsivo con il verso del tratto (Sofia), audio delle lettere (voce di Lu) | **P1** |
| 5 | **Incolonnare** | Strumento | Discalculia, disgrafia, 7–11 | Errore più frequente nelle operazioni scritte | M | Niente di nuovo | **P1** |
| 6 | **Agenda dei compiti** (evoluzione di "La mia lista") | Strumento | Tutti, 7–11 | Organizzarsi; uso ogni giorno | M | Solo sul dispositivo come oggi | **P1** |
| 7 | **Timer e pause** | Strumento | Tutti, 6–11 | Lavoro a blocchi, meno fatica | S | Respiro con Lu che c'è già | **P1** |
| 8 | **Misure e formule** | Strumento | Discalculia, 9–11 | Nei PDP di quarta e quinta | S | Disegni delle figure (Sofia) | **P1** |
| 9 | **Passi del problema** (testo letto, numeri e domanda colorati, 5 passi) | Strumento | Dislessia, discalculia, 8–11 | Capire il testo è spesso il vero ostacolo | M | Meglio con la Foto che parla; senza AI | **P1** |
| 10 | **Tocca e ascolta** in tutti gli strumenti | Miglioria | Dislessia, 6–11 | Ascoltare una parola o un numero quando serve | S | Niente di nuovo | **P1** |
| 11 | **Tavola pitagorica**: accendibile in fascia A, "nascondi i risultati" | Miglioria | Discalculia, 7–11 | Le tabelline si iniziano in seconda | S | Interruttore in "Per i grandi" | **P1** |
| 12 | **Doppie** | Gioco | Disortografia, 8–11 | Errore ortografico più tipico dell'italiano | M | Audio delle parole (voce di Lu, nuovi mp3) | **P1** |
| 13 | **Pesca il suono** | Gioco | Dislessia, disortografia, 6–8 | Consapevolezza fonologica, base della lettura | M | Audio a pezzi (voce di Lu) | **P1** |
| 14 | **Salta sulla linea** | Gioco | Discalculia, 6–11 | Senso del numero | M | Riusa la Linea dei numeri | **P1** |
| 15 | **Calcolo con i trucchi** | Gioco | Discalculia, 8–11 | Calcolo a mente con strategie | M | Riusa la Cornice del 10 | **P1** |
| 16 | **Suoni difficili** | Gioco | Disortografia, dislessia, 8–11 | gn, gl, sc, qu/cu, h | M | Audio (voce di Lu) | P2 |
| 17 | **Sillabe lampo** | Gioco | Dislessia, 8–11 | Velocità di lettura | M | Parere di Elena prima di farlo | P2 |
| 18 | **Dettatura** | Strumento | Disgrafia, disortografia, 9–11 | Produrre testi senza la fatica della scrittura | L | Riconoscimento **sul dispositivo**; mai Web Speech API del browser | P2 |
| 19 | **Correttore gentile** | Strumento | Disortografia, 9–11 | Videoscrittura con correttore (Linee guida) | M–L | Dizionario italiano sul dispositivo, licenza da verificare | P2 |
| 20 | **Mappa semplice** | Strumento | Dislessia, 9–11 | Studiare storia, geografia, scienze | L | Niente di nuovo | P2 |
| 21 | **Sillabe colorate** in Leggi per me | Miglioria | Dislessia, 6–8 | Lettura nei primi anni | S–M | Sillabazione italiana sul dispositivo | P2 |
| 22 | **Specchio e Cornice, livelli per la fascia C** | Miglioria | Dislessia, discalculia, 10–11 | Oggi in C sono troppo facili | S | Nuovi item approvati da me | P2 |
| 23 | **Orologio e calendario** (strumento + gioco "Che ore sono?") | Strumento e gioco | Discalculia, dislessia, 6–9 | Tempo e sequenze | M | Niente di nuovo | P3 |
| 24 | **Tabella dell'analisi grammaticale** | Strumento | Dislessia, disortografia, 9–11 | Nei PDP di quarta e quinta | S | Niente di nuovo | P3 |
| 25 | **Tabelle da stampare** (§2.3) | Miglioria | Tutti, 6–11 | A scuola spesso il telefono non si usa; in verifica servono su carta | S | PDF dentro l'app, niente download da internet | P2 (si può anticipare: costa poco) |

**Se il P1 è troppo per il lancio**, l'ordine in cui tagliare è dal basso: prima i giochi 13–15 (passano a P2), poi 9 e 8. **Non toglierei mai** 1, 2, 3, 4: sono quello che un genitore cerca quando legge "strumenti compensativi".

**Prima di costruire:** per ogni strumento P1 scrivo la mini-spec didattica (come per i giochi di LUC-5) e gli item (parole, numeri, misure, formule), e li approvo come previsto da GI4 e ST7.

---

## 8. Riassunto per il Titolare (10 righe)

1. Oggi l'app ha 3 giochi e 5 strumenti: fatti bene, ma servono poco per i compiti veri.
2. Il limite più grande: per farsi leggere un testo il bambino deve prima riscriverlo. Chi ha la dislessia non lo farà.
3. Proposta n. 1: **foto della pagina letta da Lu**, con riconoscimento del testo **sul telefono**, senza mandare nulla fuori. È il lavoro più lungo (L), ma il più utile.
4. Proposta n. 2: **pacchetto matematica**: calcolatrice che parla, linea dei numeri, incolonnare, misure e formule, passi del problema. Sono negli strumenti delle Linee guida 2011 e in quasi ogni PDP della primaria.
5. Proposta n. 3: **scrivere e organizzarsi**: alfabetiere con i suoni difficili, agenda dei compiti, timer con pause.
6. Giochi nuovi al lancio: **Doppie**, **Pesca il suono**, **Salta sulla linea**, **Calcolo con i trucchi**. Hanno basi scientifiche, ma sono allenamento, non terapia.
7. Dopo il lancio (P2): dettatura e correttore (solo sul dispositivo), mappe semplici, altri giochi di ortografia e lettura.
8. In totale al lancio: 9 strumenti nuovi, 2 migliorie e 4 giochi. Se è troppo, si tagliano prima i giochi; calcolatrice, linea, alfabetiere e foto restano.
9. Regola sempre valida: gli strumenti aiutano a fare, non fanno al posto del bambino; cosa usare lo decide il PDP con la scuola.
10. Serve la sua scelta su cosa entra nel P1; poi scrivo le mini-spec e gli item, Elena e Sofia rivedono, Matteo e Luca stimano.
