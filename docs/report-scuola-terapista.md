# Report per la scuola e per lo specialista: contenuti, parole, mappa PDP (v1.0)

Owner: Paolo (Esperto DSA) · Task: LUC-161 (parent LUC-159) · 7 dicembre 2026
Stato: **pronto per lo sviluppo** (v1.0). Le parole del §5 sono approvate da Elena con correzioni (LUC-167), già applicate. Le decisioni del §7 sono di Chiara (7 dicembre 2026).

Riferimenti: piano di LUC-159 (§B), `docs/roadmap-v1.md` §0.1 (G5, TU1-TU10), `js/legame.js` (lista chiusa dei dati), `genitori/genitori.js` (riepilogo in IndexedDB), `docs/copy-app-genitori.md` §2 (frasi "a cosa serve", approvate in LUC-126).

## 0. Regole che valgono per tutto il report

1. **Solo i dati già sul telefono del genitore** (§1) e le note del genitore. Niente di nuovo dal dispositivo del bambino. Niente server.
2. **Mai** faccine, pareri sui giochi, feedback (G5, §0.1.3). Non sono nel riepilogo e non devono entrarci.
3. **Niente voti, punteggi, livelli, percentuali, confronti, giudizi clinici** (G1, TU3). Il report racconta **cosa ha usato**, non **come è andato**.
4. **Solo settimane, mai giorni o ore** (TU2). Il periodo finisce sempre con l'ultima domenica già passata: la settimana in corso non entra.
5. **Prima il perché, poi il quanto** (TU1). Il tempo è sempre "circa", con la stessa funzione dell'app (`quantoTempo`).
6. **Le lucciole non entrano nel report.** Sono il premio del gioco: per la scuola o per lo specialista sembrerebbero un punteggio.
7. **Il report non dice che tipo di DSA ha il bambino.** L'app non lo sa e non deve scriverlo. Niente "dislessia", "discalculia" riferiti al bambino.
8. Le frasi seguono G2: brevi (di solito entro 15 parole), una cosa per frase, leggibili ad alta voce.
9. **Il nome compare solo nel titolo**, e solo se il genitore lo scrive (D2). Tutte le altre frasi, apertura compresa, non hanno soggetto ("Ha usato…") o sono impersonali ("si usano"), così non serve scegliere tra "il bambino" e "la bambina" (Elena, LUC-167).

## 1. Quali dati ci sono davvero

Fonte: un oggetto per giorno in IndexedDB (`genitore:giorno:<data>`), tenuto 56 giorni (`GIORNI_TENUTI`). Lista chiusa di `serializza()` in `js/legame.js`:

| Dato | Cosa è | Nel report |
|---|---|---|
| `data` | giorno (senza ora) | Solo per sommare per settimana. Il giorno non si mostra mai |
| `c` | codice attività, uno della lista fissa `CODICI` di `js/legame.js` (8 fino alla v1: `game:bdpq`, `game:syl`, `game:ten`, `tool:read`, `tool:ruler`, `tool:pita`, `tool:font`, `tool:lista`; 12 in più dalla fase 1, LUC-236: vedi la tabella sotto) | Sì, con nome e frase "a cosa serve" dai testi |
| `min` | minuti nel giorno, arrotondati a 5 (5-240) | Sì, sommati per settimana e per periodo |
| `fatte` | per i giochi: partite arrivate alla fine | Solo versione specialista, come "partite finite" |
| `lucciole` | lucciole accese (solo giochi) | **No** (regola 6) |

Dati **derivati** (si calcolano, non sono nuovi):
- **Settimane con uso**: in quante settimane del periodo compare l'attività (minuti > 0).
- **Settimane senza giochi né strumenti**: per dire "una settimana di pausa", con il tono di TU5.

**Dati che mancano** (Chiara decide, §7):
- **Note del genitore**: oggi non esistono nell'app genitori. Chiara ha deciso (D1): un campo facoltativo solo nella schermata del report, che **non si salva mai**.
- **Nome, classe, scuola, età del bambino**: non ci sono e non devono arrivare dal bambino (§0.1.2). Chiara ha deciso (D2): nome facoltativo e vuoto di default; classe, scuola, età e data di nascita mai.
- **Orecchio fino, Parole a pezzetti, Salta la rana**: hanno già nome e frase nei testi, ma non sono nei codici di `legame.js` (arrivano dopo la v1). Oggi non possono comparire nel report. Quando ci saranno, entrano da soli con la loro riga del §2.
- **Chat con Lu, Respira con Lu, numeri di aiuto**: **non ci sono e non devono esserci** (§0.1.3). Non è una mancanza.
- **Uso a scuola**: il riepilogo racconta l'uso dell'app, di solito a casa. Il report non può dire se gli strumenti si usano in classe, e lo scrive (§4).

## 2. A cosa serve ogni attività, e dove va nel PDP

Le frasi "a cosa serve" sono quelle già approvate (`genitori.attivita.<codice>.serve`). Nel report si usano le stesse, per non avere due versioni.

**Norme (verificate sul testo ufficiale):**
- **L. 170/2010, art. 5, c. 1**: diritto a "provvedimenti dispensativi e compensativi di flessibilità didattica".
- **L. 170/2010, art. 5, c. 2, lett. b)**: la scuola garantisce "l'introduzione di strumenti compensativi, compresi i mezzi di apprendimento alternativi e le tecnologie informatiche".
- **DM 12 luglio 2011 n. 5669, art. 4, c. 4**: la scuola assicura "l'impiego degli opportuni strumenti compensativi", curando che l'alunno acquisisca "le competenze per un efficiente utilizzo degli stessi". *(È il punto in cui il report è più utile: mostra quali strumenti il bambino sa già usare da solo.)*
- **DM 5669/2011, art. 5, c. 1**: la scuola esplicita gli interventi "anche attraverso la redazione di un Piano didattico personalizzato, con l'indicazione degli strumenti compensativi e delle misure dispensative adottate".
- **Linee guida allegate al DM 5669/2011**: capitolo sulla didattica individualizzata e personalizzata, paragrafo sugli **strumenti compensativi** (esempi citati: sintesi vocale, registratore, videoscrittura con correttore, calcolatrice, tabelle, formulari, mappe concettuali); paragrafo **"Documentazione dei percorsi didattici"** (contenuti del PDP, tra cui "strumenti compensativi utilizzati"). ⚠️ **Numeri di paragrafo da verificare sul PDF ufficiale** prima di stamparli nel report: il sito del Ministero oggi risponde 404 su tutti gli indirizzi noti. Nel PDF, finché non sono verificati, si scrive solo "Linee guida MIUR 2011", senza numero di paragrafo.

| Codice | Nome | A cosa serve (testo dell'app) | Tipo | Nel PDP |
|---|---|---|---|---|
| `tool:read` | Leggi per me | Legge il testo ad alta voce, così può capirlo anche quando leggere da solo stanca. | **Strumento compensativo** | **Sintesi vocale**, citata per nome tra gli esempi delle Linee guida. L. 170 art. 5 c. 2 b) ("tecnologie informatiche"). Va tra gli strumenti compensativi del PDP |
| `tool:ruler` | Righello di lettura | Mostra una riga alla volta, per non perdere il segno mentre legge. | **Strumento compensativo** | Non citato per nome nelle Linee guida (la loro lista è di esempi). Nei modelli di PDP si scrive di solito come "righello o segnariga per la lettura". Va tra gli strumenti compensativi |
| `tool:pita` | Tavola pitagorica | Dà i risultati delle tabelline, così può pensare al problema senza fermarsi sul calcolo. | **Strumento compensativo** | **Tabelle** (esempio delle Linee guida). Nel PDP: "tavola pitagorica". Va tra gli strumenti compensativi |
| `tool:font` | Lettere comode | Permette di scegliere il carattere, la grandezza e lo spazio tra le lettere più comodi per leggere. | **Strumento compensativo** (testi accessibili) | Non citato per nome. Nei PDP si scrive "testi con carattere ad alta leggibilità, più grande e più spaziato", anche nelle verifiche. Va tra gli strumenti compensativi |
| `tool:lista` | La mia lista | Aiuta a mettere in ordine i compiti e a vedere quelli già fatti. | **Aiuto per organizzarsi**, non strumento compensativo in senso stretto | Non sostituisce un'abilità toccata dal DSA. Nel PDP va tra le **strategie per organizzare lo studio** (diario, elenco dei compiti), **non** nella lista degli strumenti compensativi. Vedi nota sotto |
| `tool:foto` | Foto che parla | Legge ad alta voce la pagina fotografata, così può studiare dal libro anche quando leggere stanca. | **Strumento compensativo** | Sintesi vocale con lettura del testo da foto (riconoscimento del testo sul dispositivo). Fase 1, LUC-236 |
| `tool:calc` | Calcolatrice che parla | Fa il calcolo e lo dice ad alta voce, così può pensare al problema senza fermarsi sul conto. | **Strumento compensativo** | Calcolatrice (con sintesi vocale). Fase 1 |
| `tool:linea` | Linea dei numeri | Mostra i numeri in fila, per contare avanti e indietro e fare i calcoli a salti. | **Strumento compensativo** | Linea dei numeri. Fase 1 |
| `tool:alfa` | Alfabetiere | Mostra le lettere nei quattro caratteri e i suoni difficili, da guardare mentre scrive. | **Strumento compensativo** | Tabella dell'alfabeto nei 4 caratteri e dei suoni difficili. Fase 1 |
| `tool:colonna` | Incolonnare | Mette le cifre nelle colonne giuste, così fa le operazioni scritte senza perdersi tra i numeri. | **Strumento compensativo** | Schema per le operazioni in colonna. Fase 1 |
| `tool:misure` | Misure e formule | Mostra le misure e le formule di geometria, da guardare mentre fa gli esercizi. | **Strumento compensativo** | Tabella delle misure e formulario di geometria (**formulari**, esempio delle Linee guida). Fase 1 |
| `tool:problema` | Passi del problema | Legge il problema e lo divide in passi. Il ragionamento e la risposta restano suoi. | **Strumento compensativo** | Schema guida per la soluzione dei problemi, con lettura del testo. Fase 1 |
| `tool:timer` | Timer con pause | Divide i compiti in pezzi brevi con una pausa, per fare fatica un po' alla volta. | **Aiuto per organizzarsi** | Come `tool:lista`: "Altro che usa per organizzarsi", fuori dall'elenco del PDP. Tempi più lunghi e pause sono misure della scuola, non dell'app. Fase 1 |
| `game:bdpq` | Specchio | Allena a riconoscere le lettere che si somigliano: b, d, p e q. | **Gioco** | Non è uno strumento compensativo e non è un trattamento. Nel PDP non va tra gli strumenti. Si può citare tra le "attività svolte a casa", se il team lo vuole |
| `game:syl` | Treno delle sillabe | Allena ad ascoltare una parola e a mettere in fila le sue sillabe. | **Gioco** | Come sopra |
| `game:ten` | Cornice del 10 | Allena a vedere le quantità a colpo d'occhio, a gruppi di cinque e di dieci. | **Gioco** | Come sopra |
| `game:parola` | Completa la parola | Allena l'ortografia: le doppie, i suoni che si scrivono con più lettere, l'h, l'apostrofo e l'accento. | **Gioco** (fase 1) | Come sopra |
| `game:suono` | Pesca il suono | Allena ad ascoltare i suoni delle parole: unirli, trovare il primo, contarli. Si gioca con l'udito e le figure. | **Gioco** (fase 1) | Come sopra |
| `game:linea` | Salta sulla linea | Allena il senso del numero: capire quanto è grande un numero e dove sta sulla linea. | **Gioco** (fase 1) | Come sopra |
| `game:trucchi` | Calcolo con i trucchi | Allena il calcolo a mente con i trucchi: doppi, passaggio dal 10, +9 come +10 −1. | **Gioco** (fase 1) | Come sopra |
| `game:orecchio` | Orecchio fino | Allena ad ascoltare i suoni che si somigliano, come in pala e palla. | **Gioco** (dopo la v1) | Come sopra |
| `game:pezzetti` | Parole a pezzetti | Allena a unire i pezzi di una parola per leggerla tutta intera. | **Gioco** (dopo la v1) | Come sopra |
| `game:rana` | Salta la rana | Allena a capire dove sta un numero sulla linea dei numeri. | **Gioco** (dopo la v1) | Come sopra |

**Perché i giochi non vanno tra gli strumenti compensativi.** Uno strumento compensativo sostituisce o facilita la prestazione toccata dal disturbo **mentre** il bambino studia (legge per lui, gli dà la tabellina). I giochi invece allenano. Dire alla scuola che un gioco "compensa" sarebbe sbagliato. Dire allo specialista che un gioco "tratta" sarebbe una promessa clinica (G1): il trattamento lo decide lo specialista, secondo la linea guida ISS 2022.

**Nota per Giorgio e Matteo (non blocca).** Nell'app genitori l'intestazione del gruppo degli strumenti è "Strumento compensativo" anche per **La mia lista**. Per il PDP è impreciso. Proposta: lasciare la schermata com'è (lì conta il messaggio di TU6), ma nel report la lista va nella riga "Altro che usa per organizzarsi", fuori dall'elenco per il PDP.

Testi nuovi da aggiungere (Giorgio, LUC-164): una chiave per strumento con la **voce da copiare nel PDP**, es. `genitori.report.pdp.tool:read` = "Sintesi vocale (lettura ad alta voce del testo)". Proposte:

| Codice | Voce per il PDP |
|---|---|
| `tool:read` | Sintesi vocale (lettura ad alta voce del testo) |
| `tool:ruler` | Righello di lettura (una riga alla volta) |
| `tool:pita` | Tavola pitagorica |
| `tool:font` | Testi con carattere ad alta leggibilità, più grande e più spaziato |

## 3. "Cosa ha usato più spesso" (al posto di "che cosa è andato meglio")

"Andato meglio" è già un giudizio. Il titolo della sezione è **"Cosa ha usato più spesso"**. Niente "è tornato": è al maschile e il report non sa se è un bambino o una bambina (regola 9). Si scrive come un fatto, mai come un merito.

**Calcolo** (separato per strumenti e per giochi; La mia lista conta tra gli strumenti):
1. Per ogni attività del periodo si contano le **settimane con uso** (minuti > 0).
2. Vince chi ha **più settimane**. È la misura più giusta: dice che ci torna, non che ci passa tanto tempo.
3. A parità di settimane, vince chi ha **più minuti in tutto**.
4. Se c'è ancora parità, si nominano **tutte** le attività pari, in ordine alfabetico, unite da "e".
5. Se nel periodo non c'è nessuno strumento (o nessun gioco), la frase non compare. Niente "non ha usato strumenti".

**Frasi (testi per Giorgio):**
- Strumenti: "Lo strumento usato più spesso: {nome}. In {n} settimane su {tot}."
- Giochi: "Il gioco usato più spesso: {nome}. In {n} settimane su {tot}."
- Con parità: "I giochi usati più spesso: {nome1} e {nome2}. In {n} settimane su {tot}."
- Con il nome (D2: solo se il genitore lo scrive) le frasi non cambiano: il nome sta solo nel titolo, così non serve scegliere il genere.
- Gli aggettivi seguono il nome dell'attività, non il bambino: "Usato" (Leggi per me, Righello, Specchio…), "Usata" (Tavola pitagorica, La mia lista). Giorgio mette il genere accanto a ogni codice.

**Cosa non si scrive mai:** "il preferito" (non lo sappiamo: le faccine non ci sono, ed è giusto così), "il migliore", "è migliorato", "più della settimana prima", "solo", "poco", "troppo". Non ci sono classifiche: si nomina **una** attività per tipo (o le pari), non un elenco ordinato. Le tabelle del report seguono l'ordine fisso dei codici (`LuLegame.CODICI`), **mai** l'ordine per minuti (come TU3).

## 4. Le due versioni

### 4.1 Versione scuola (1 pagina)

Per insegnanti e team del PDP. Linguaggio semplice, niente tabelle per settimana.

| # | Sezione | Contenuto | Dati usati |
|---|---|---|---|
| S1 | Titolo | "Lucciola: cosa ha usato a casa" + periodo ("dal {inizio} al {fine}") + nome solo se il genitore lo scrive (D2) | date del periodo; campo nome |
| S2 | Apertura (fissa) | Frase "non è una valutazione" (§5.1) | — |
| S3 | **Strumenti compensativi usati a casa** | Per ogni strumento compensativo usato nel periodo (read, ruler, pita, font): nome, frase "a cosa serve", "In {n} settimane su {tot}". Sotto, la **voce per il PDP** (§2). Sotto la sezione, la frase fissa sulla norma (§5.3) | codici `tool:*` tranne `lista`; settimane con uso |
| S4 | Altro che usa per organizzarsi | Solo se `tool:lista` o `tool:timer` compaiono: nome, frase, settimane | `tool:lista`, `tool:timer` |
| S5 | Cosa ha usato più spesso | Le frasi del §3 | settimane, minuti |
| S6 | Giochi | Per ogni gioco usato: nome, frase "a cosa serve", "circa {tempo} in tutto". Nota fissa: "I giochi non sono strumenti compensativi: allenano, e si usano quando se ne ha voglia." | codici `game:*`, minuti |
| S7 | Note del genitore | Solo se il genitore le scrive (D1) | note |
| S8 | Chiusura (fissa) | §5.4, con le due frasi in più della versione scuola | — |

**Niente minuti per gli strumenti nella versione scuola**: per il PDP conta **se** e **quanto spesso** il bambino li usa, non per quanti minuti. Un numero di minuti in mano alla scuola si legge facilmente come "poco" o "tanto".

### 4.2 Versione specialista (1-2 pagine)

**Mai più di 2 pagine, anche con 8 settimane.** È un requisito del Titolare per tutte le versioni (LUC-176; annulla l'eccezione delle 3 pagine di LUC-170). Testo continuo a 12 pt e celle a 10,5 pt restano. Per starci, solo nella versione specialista:
- **T6 "A cosa serve ogni attività": una riga per attività** (anche a 4 settimane, che con note lunghe arrivava a 3 pagine). Frase breve, il nome tecnico tra parentesi dove serve allo specialista ("sintesi vocale"). Le voci per il PDP restano nella versione scuola.
- **T3 "In breve" solo fino a 4 settimane.** A 8 settimane le tabelle sono due e il riassunto si legge già nelle colonne (settimane usate, "pausa"). Così la seconda tabella sta nella prima pagina.
- Celle della tabella con 3 pt di margine interno (prima 4) e meno spazio tra le due tabelle delle 8 settimane. Una tabella non si spezza mai tra due pagine.

In tutte le versioni "Creato il …" sta sulla stessa riga del periodo. Prova: `tools/prova-report.mjs`, con i dati del §6, note di 500 caratteri e nome di 30 caratteri: tutte le versioni in 2 pagine.

**Note scritte andando a capo (LUC-180).** Ogni a capo occupa una riga intera, e 9 righe brevi bastavano per la terza pagina. Campo e limite (500 caratteri) non cambiano. Se il foglio supera 2 pagine, solo le note si stringono, un passo alla volta, finché il foglio sta in 2 pagine:
1. come le ha scritte il genitore, 12 pt;
2. come le ha scritte, 10,5 pt (un elenco di 9-12 righe resta un elenco);
3. righe unite con " / ", 12 pt; poi 10,5 pt; poi 10 pt;
4. solo per testi insoliti (tante righe di una lettera, parole lunghe mezza riga): righe unite con "/" e piene fino in fondo, 10 pt.

Le parole restano tutte e uguali (D1): cambiano solo carattere e a capo. Il segno di elenco ("- ", "1. ") resta attaccato alla parola dopo, la "/" a quella prima. L'anteprima mostra le note come nel PDF. Mai sotto 10 pt.
Anche il titolo: se un nome di lettere molto larghe (30 "W") lo porta a 3 righe, il carattere scende da 20 a 18, 16 o 14 pt. Con i nomi veri resta a 20 pt.
Prova: note con molti a capo, caratteri larghi (W, Œ), parole lunghe mezza riga; scuola e specialista, 4 e 8 settimane; dati del §6 e tutte le attività in tutte le settimane.

Per logopedista, neuropsichiatra infantile, neuropsicomotricista, psicologo che segue il bambino. Più dettagli su tempi e attività, sempre senza giudizi.

| # | Sezione | Contenuto | Dati usati |
|---|---|---|---|
| T1 | Titolo | "Lucciola: attività per settimana" + periodo + nome solo se il genitore lo scrive (D2) | date; campo nome |
| T2 | Apertura (fissa) | Frase "non è una valutazione" (§5.1) + "Cosa non c'è in questo report" (§5.2) | — |
| T3 | In breve (solo fino a 4 settimane) | "Ha usato giochi o strumenti in {n} settimane su {tot}." Le frasi del §3. A 8 settimane non c'è: si legge nelle colonne della tabella (LUC-176) | settimane |
| T4 | **Tabella per settimana** | Righe: attività, nell'ordine fisso dei codici. Colonne: le settimane ("12-18 ott"…), poi "In tutto". Cella: minuti (circa). Cella vuota = "—" con testo alternativo "non usato". Settimana senza nulla: colonna con "pausa" | `min` per settimana |
| T5 | Partite finite (giochi) | Per ogni gioco: "{n} partite finite nel periodo". Nota: "Una partita finita vuol dire che il gioco è arrivato alla fine. Non dice quante risposte erano giuste: questo dato non esiste. Si può smettere di giocare quando si vuole: una partita non finita non dice niente." Se la nota non può stare accanto ai numeri, T5 si toglie (Elena) | `fatte` |
| T6 | A cosa serve ogni attività | **Una riga per attività**: nome + frase breve (chiavi `genitori.app.report.serve.breve.*`). I giochi iniziano con "allena a", gli strumenti hanno il nome tecnico tra parentesi dove serve. Le voci PDP sono nella versione scuola (LUC-176) | testi |
| T7 | Note del genitore | Solo se ci sono (D1) | note |
| T8 | Chiusura (fissa) | §5.4 | — |

**Niente frecce, niente colonne "differenza", niente grafici a linee.** La tabella mette le settimane una accanto all'altra perché è il dato, ma il report non le confronta (TU3). Per un PDF accessibile la tabella ha intestazioni di riga e di colonna vere (Sofia, Matteo).

## 5. Parole (con Elena)

Base: proposta di Elena in `docs/domande-psicologo.md` §6 (LUC-160, commit `7518f4f`). Qui la unisco alla mappa PDP. Elena ha approvato con correzioni in LUC-167; le correzioni sono applicate qui sotto. Ogni cambio futuro che riguarda giudizi clinici o emozioni torna a lei.

### 5.1 Frase di apertura (tutte e due le versioni, prima riga sotto il titolo, prima di ogni dato)

Testo di Elena (LUC-167), chiave `genitori.app.report.apertura`:

> **Questo report non è una valutazione.** Racconta quali giochi e strumenti di Lucciola ha usato, e per quanto tempo, più o meno. Non dice com'è andata. Non misura le capacità e non è una diagnosi.

- Nessun `{nome}` nell'apertura: la frase non ha soggetto. Il nome, se il genitore lo scrive, sta solo nel titolo (D2).
- "Questo report" e non "Questo": il soggetto è chiaro anche se la frase si legge da sola ad alta voce. "Com'è andata" è impersonale: "andato" si leggerebbe come riferito al bambino.
- G1: "valutazione", "diagnosi" e "capacità" compaiono solo qui, in negativo (come `docs/copy-sito.md` §6b e TU9). Il controllo automatico (DP12) esclude questa sola chiave.

### 5.2 "Cosa non c'è in questo report" (versione specialista)

> **Cosa non c'è in questo report.** I dati vengono dall'app Lucciola. Il report non contiene quante risposte erano giuste o sbagliate, i tempi di risposta, gli orari, i premi dei giochi, né quello che si scrive o si dice a Lu. È una scelta: nell'app si gioca e si prova, non si fa un test.

*(Testo di Elena. "Test", "giuste" e "sbagliate" qui sono ammessi perché in negativo: è l'unica eccezione per queste parole. Quello che si dice a Lu resta privato: scriverlo in chiaro spiega allo specialista perché non lo trova.)*

### 5.3 Frase fissa sotto gli strumenti (versione scuola)

> Usare gli strumenti compensativi è un diritto (Legge 170/2010, art. 5). Il Piano didattico personalizzato li indica (DM 5669/2011, art. 5).

*(Riprende TU6. "Usarli spesso è una buona notizia" resta solo nell'app: in un foglio per la scuola sembra un giudizio.)*

### 5.4 Chiusura (tutte e due)

Testo di Elena (LUC-167), chiave `genitori.app.report.chiusura`:

> Questi dati raccontano l'uso dell'app, di solito a casa. Non dicono cosa succede in classe. Il PDP lo decidono insieme la scuola e la famiglia, con lo specialista se c'è. La famiglia ha scelto di condividere questo report.

- "con lo specialista **se c'è**": non tutti i bambini ne hanno uno, e la frase non deve far pensare che serva.
- "La famiglia" e non "il genitore": come "Note della famiglia", e non presuppone un solo genitore.
- Non c'è più la frase con "terapie" (G1).

**Versione scuola, subito dopo** (correzione A di Elena, vincolante, chiave `genitori.app.report.chiusura.scuola`):

> Il numero di settimane non dice se uno strumento serve a scuola. Questo lo decide il PDP.
> Anche il parere di chi usa gli strumenti conta.

La prima frase è la più importante del report: evita che "usato in 2 settimane su 8" diventi un motivo per togliere uno strumento dal PDP. La seconda (facoltativa per Elena, la tengo io) ricorda che chi usa gli strumenti ha voce sul suo PDP.

**Versione specialista, una riga in più:** "Per domande, chiedete alla famiglia."

### 5.5 Parole vietate nel foglio

Valgono per testi fissi, frasi generate e titoli delle sezioni (chiavi `genitori.app.report.*`). Davide le cerca in automatico (DP12). La tabella di Elena (§6.1 del suo documento) vale **tutta, parola per parola**. Qui sotto la riporto per gruppi e aggiungo le parole che servono per la parte didattica e per il calcolo del §3 (➕).

| Gruppo | Parole e forme vietate | Perché |
|---|---|---|
| Valutazione | voto, punteggio, punti, stelle, livello, fascia, percentuale, %, percentile, percentuali di riuscita, sopra/sotto la media, media, classifica, giudizio, esito, profilo, test, screening; ➕ prestazione, rendimento, performance, risultato/i riferito al bambino | G1, G5, TU3 |
| Andamento | migliorato, peggiorato, progressi, regressione, recupero; ➕ miglioramento, cresciuto, calato, sceso, trend, andamento, più/meno della settimana prima | Giudizio sull'andamento; TU3 |
| Clinica | diagnosi e valutazione (solo nell'apertura, in negativo), osservazione clinica, terapia, trattamento, riabilitazione, esercizi riabilitativi, potenziamento, deficit, disturbo grave/lieve, compromesso, carente, insufficiente, ritardo, sintomi, segnali, campanello d'allarme, a rischio; ➕ cura/curare, guarire, patologia, deficitario, normale/anormale, nella norma, disturbo (salvo nel titolo della legge) | G1 |
| Etichette e carattere | il dislessico, bambino DSA, pigro, svogliato, distratto, non si impegna; ➕ discalculico, dislessia/discalculia riferite al bambino (regola 7), bravo/a, bravissimo, ottimo, buono, scarso, debole, forte, migliore, peggiore, preferito, impegno, costante, regolare | Etichetta o giudizio. "Bambino con dislessia" solo se lo scrive il genitore nelle note (Elena) |
| Dati che non esistono | errori, sbagliato, risposte corrette, tempo di reazione, velocità di lettura; ➕ lucciole (regola 6) | G5: non passano, e diventerebbero una prova. Eccezione: la frase fissa del §5.2, che dice in negativo che non ci sono |
| Emozioni | fatica, frustrato, triste, ansioso, felice, si diverte; ➕ faticoso, difficile, difficoltà riferite al bambino | Non le misuriamo (faccine escluse, G5) |
| Confronti | come i compagni, per la sua età, rispetto alla classe, rispetto agli altri | Confronto e giudizio |
| Prescrizioni e quantità | dovrebbe, bisogna, si consiglia alla scuola di…; ➕ deve, consigliamo, obiettivo, solo, appena, poco, troppo, tanto, abbastanza, ancora non (riferiti all'uso) | Il foglio non prescrive; TU4: niente obiettivi di minuti |
| Valore legale | certificato, attestato, Lucciola certifica | Non ha valore di certificazione |
| ➕ Elena: valutazione | esito, valutare, test (tranne §5.2), errore/i, sbagliato/i, giusto/corretto (tranne §5.2), abilità, competenza/e, capacità (tranne §5.1) | Sinonimi di valutazione |
| ➕ Elena: confronto con gli altri | coetanei, compagni, per la sua età, rispetto agli altri, come gli altri bambini, atteso/attese | Confronto con una norma: è il più dannoso per un bambino con DSA |
| ➕ Elena: velocità e attenzione | lento/a, veloce, velocità, rapido, attento, attenzione, distratto, concentrato, concentrazione, autonomo, autonomia | A scuola diventano subito un giudizio sulle capacità. L'app non le misura |
| ➕ Elena: merito | bene/male (riferiti all'uso), brillante, complimenti, motivato, motivazione, interesse, volentieri, gli piace, preferisce, si diverte, divertente | Pareri e preferenze (G5) |
| ➕ Elena: emozioni | emozione/i, umore, ansia, ansioso, paura, triste, arrabbiato, frustrato/frustrazione, nervoso, felice, contento, sereno, tranquillo, stanco/stanchezza | L'app non conosce le emozioni del bambino e la chat con Lu è privata. Valgono anche le parole positive. Eccezione: "quando leggere da solo stanca" nella frase approvata di Leggi per me |
| ➕ Elena: clinica | DSA riferito al bambino, BES, disgrafia/disgrafico, disortografia/disortografico, certificazione/certificato, segnali, rischio, screening, sospetto, fragilità, lacuna/e, carenza, disabilità, funzionamento, efficace/efficacia, funziona, provato, evidenze | Niente informazioni cliniche sul bambino, niente promesse sull'efficacia dell'app |
| ➕ Elena: quantità con giudizio | molto, pochissimo, almeno, raramente, sempre, ogni giorno/tutti i giorni, di più/di meno, si consiglia, suggeriamo, raccomandiamo, sarebbe utile, è opportuno | Prescrizioni e quantità con giudizio. "Spesso" solo nelle frasi fisse del §3 |
| ➕ Elena: difficoltà | problema/i (tranne "pensare al problema" nella frase della Tavola pitagorica), ostacolo, blocco, fragile | Come G5 |

**Per Davide (DP12):** la ricerca è **a parola intera** ("test" non deve trovare "testo"; "punti" non "appunti"; "media" non "multimedia"; "cura" non "sicura"). Serve un **elenco di frasi approvate** che fanno eccezione: l'apertura (§5.1: valutazione, diagnosi, capacità); il §5.2 (giuste, sbagliate, test); la nota di T5 ("giuste", in negativo); Leggi per me ("da solo", "stanca"); Tavola pitagorica ("risultati", "problema"; anche "dà i risultati delle tabelline", la riga breve di T6); le frasi del §3 ("spesso"). Le note della famiglia non si controllano.

**Differenze rispetto alla tabella di Elena** (non toccano giudizi clinici né emozioni, tranne dove segnato):
- Nella colonna "Al posto" Elena propone "È tornato spesso a…". Io uso **"usato più spesso"** (§3): "è tornato" è al maschile e il foglio non sa se è un bambino o una bambina.
- Elena propone "minuti, giorni, attività usate". Io uso **settimane**, non giorni: TU2 vuole solo la vista per settimana.
- "Stanca" nella frase già approvata di Leggi per me resta: Elena l'ha messa tra le eccezioni (LUC-167).

**Note del genitore** (regola di Elena, decisione D1): campo facoltativo, massimo 500 caratteri, solo nella schermata del report. Non si salva mai, nemmeno sul telefono: finisce nel PDF e poi si svuota. Sono parole del genitore e restano sue: nessuna correzione automatica. Testo di Elena (LUC-167), con il tu come nell'app genitori:

> **Note per chi legge (facoltative)**
> Scrivi solo quello che vuoi far sapere. Non servono diagnosi, farmaci o altre informazioni sulla salute.
> Scrivi come se tuo figlio o tua figlia potesse leggere.

- Esempio dentro il campo: "A casa usa Leggi per me per studiare storia." (un fatto sull'uso, non un giudizio).
- Sotto il campo: "Massimo 500 caratteri. Le note non vengono salvate." (D1).

**Parola "terapista" nel PDF.** G1 vieta "terapia" nei testi pubblici. Il nome interno resta `terapista`, ma nel pulsante, nel titolo e nel testo del PDF si scrive **"Per lo specialista"** (con sottotitolo "logopedista, neuropsichiatra infantile, neuropsicomotricista, psicologo…": Elena ha aggiunto la neuropsichiatria infantile; tengo la versione senza "Per chi lo segue" per la regola 9). Decisione D3 di Chiara.

## 6. Esempi con i dati di prova

**Dati di prova** (Matteo li usa per i test del PDF). Oggi è lunedì 7 dicembre 2026. Periodo di 8 settimane: dal 12 ottobre al 6 dicembre 2026 (56 giorni, tutti ancora conservati). Periodo di 4 settimane: dal 9 novembre al 6 dicembre. Minuti per settimana, già somma di giorni con minuti multipli di 5:

| Codice | 12-18 ott | 19-25 ott | 26 ott-1 nov | 2-8 nov | 9-15 nov | 16-22 nov | 23-29 nov | 30 nov-6 dic | fatte (8 sett.) |
|---|---|---|---|---|---|---|---|---|---|
| `game:bdpq` | 20 | 25 | 15 | 20 | — | 10 | 15 | — | 3, 4, 2, 3, 0, 2, 2, 0 = 16 |
| `game:syl` | 10 | — | 15 | 20 | — | 20 | 15 | 25 | 1, 0, 2, 3, 0, 3, 2, 4 = 15 |
| `game:ten` | — | 15 | 10 | — | — | 5 | — | 5 | 0, 2, 1, 0, 0, 1, 0, 1 = 5 |
| `tool:read` | 40 | 35 | — | 45 | — | 40 | 55 | 60 | — |
| `tool:ruler` | 15 | — | 10 | — | — | 15 | 10 | — | — |
| `tool:pita` | — | — | 20 | 25 | — | 30 | 25 | 20 | — |
| `tool:font` | 5 | — | — | — | — | — | 5 | — | — |
| `tool:lista` | — | 10 | 15 | 10 | — | 15 | 10 | 10 | — |

La settimana dal 9 al 15 novembre è vuota (pausa), per provare TU5. Specchio e Treno delle sillabe sono pari (6 settimane e 105 minuti ciascuno) per provare la regola 4 del §3. Lucciole: qualsiasi valore, tanto non entrano. Note del genitore di prova: "Da novembre fa i compiti di matematica con la tavola pitagorica sul tablet."

### 6.1 Esempio: versione scuola, 8 settimane

> # Lucciola: cosa ha usato a casa
> Dal 12 ottobre al 6 dicembre 2026 (8 settimane) · Creato il 7 dicembre 2026
>
> **Questo report non è una valutazione.** Racconta quali giochi e strumenti di Lucciola ha usato, e per quanto tempo, più o meno. Non dice com'è andata. Non misura le capacità e non è una diagnosi.
>
> ## Strumenti compensativi usati a casa
> - **Leggi per me.** Legge il testo ad alta voce, così può capirlo anche quando leggere da solo stanca. Usato in 6 settimane su 8.
>   *Per il PDP: Sintesi vocale (lettura ad alta voce del testo).*
> - **Righello di lettura.** Mostra una riga alla volta, per non perdere il segno mentre legge. Usato in 4 settimane su 8.
>   *Per il PDP: Righello di lettura (una riga alla volta).*
> - **Tavola pitagorica.** Dà i risultati delle tabelline, così può pensare al problema senza fermarsi sul calcolo. Usata in 5 settimane su 8.
>   *Per il PDP: Tavola pitagorica.*
> - **Lettere comode.** Permette di scegliere il carattere, la grandezza e lo spazio tra le lettere più comodi per leggere. Usato in 2 settimane su 8.
>   *Per il PDP: Testi con carattere ad alta leggibilità, più grande e più spaziato.*
>
> Usare gli strumenti compensativi è un diritto (Legge 170/2010, art. 5). Il Piano didattico personalizzato li indica (DM 5669/2011, art. 5).
>
> ## Altro che usa per organizzarsi
> - **La mia lista.** Aiuta a mettere in ordine i compiti e a vedere quelli già fatti. Usata in 6 settimane su 8.
>
> ## Cosa ha usato più spesso
> Lo strumento usato più spesso: Leggi per me. In 6 settimane su 8.
> I giochi usati più spesso: Specchio e Treno delle sillabe. In 6 settimane su 8.
>
> ## Giochi
> - **Specchio.** Allena a riconoscere le lettere che si somigliano: b, d, p e q. Circa 2 ore in tutto.
> - **Treno delle sillabe.** Allena ad ascoltare una parola e a mettere in fila le sue sillabe. Circa 2 ore in tutto.
> - **Cornice del 10.** Allena a vedere le quantità a colpo d'occhio, a gruppi di cinque e di dieci. Circa 35 minuti in tutto.
>
> I giochi non sono strumenti compensativi: allenano, e si usano quando se ne ha voglia.
>
> ## Note della famiglia
> Da novembre fa i compiti di matematica con la tavola pitagorica sul tablet.
>
> ---
> Questi dati raccontano l'uso dell'app, di solito a casa. Non dicono cosa succede in classe. Il PDP lo decidono insieme la scuola e la famiglia, con lo specialista se c'è. La famiglia ha scelto di condividere questo report.
>
> Il numero di settimane non dice se uno strumento serve a scuola. Questo lo decide il PDP.
> Anche il parere di chi usa gli strumenti conta.

*(Calcolo di "usato più spesso", strumenti: Leggi per me e La mia lista hanno 6 settimane, ma La mia lista non è nell'elenco degli strumenti compensativi. Nel calcolo del §3 la lista conta: a parità di 6 settimane vince Leggi per me con 275 minuti contro 70.)*

### 6.2 Esempio: versione specialista, 4 settimane

> # Lucciola: attività per settimana
> Dal 9 novembre al 6 dicembre 2026 (4 settimane) · Creato il 7 dicembre 2026
>
> **Questo report non è una valutazione.** Racconta quali giochi e strumenti di Lucciola ha usato, e per quanto tempo, più o meno. Non dice com'è andata. Non misura le capacità e non è una diagnosi.
>
> **Cosa non c'è in questo report.** I dati vengono dall'app Lucciola. Il report non contiene quante risposte erano giuste o sbagliate, i tempi di risposta, gli orari, i premi dei giochi, né quello che si scrive o si dice a Lu. È una scelta: nell'app si gioca e si prova, non si fa un test.
>
> ## In breve
> Ha usato giochi o strumenti in 3 settimane su 4.
> Lo strumento usato più spesso: Leggi per me. In 3 settimane su 4.
> Il gioco usato più spesso: Treno delle sillabe. In 3 settimane su 4.
>
> ## Minuti per settimana (circa)
>
> | Attività | 9-15 nov | 16-22 nov | 23-29 nov | 30 nov-6 dic | In tutto |
> |---|---|---|---|---|---|
> | Specchio (gioco) | pausa | 10 | 15 | — | circa 25 minuti |
> | Treno delle sillabe (gioco) | pausa | 20 | 15 | 25 | circa 60 minuti |
> | Cornice del 10 (gioco) | pausa | 5 | — | 5 | circa 10 minuti |
> | Leggi per me (strumento) | pausa | 40 | 55 | 60 | circa 2,5 ore |
> | Righello di lettura (strumento) | pausa | 15 | 10 | — | circa 25 minuti |
> | Tavola pitagorica (strumento) | pausa | 30 | 25 | 20 | circa 1,5 ore |
> | Lettere comode (strumento) | pausa | — | 5 | — | circa 5 minuti |
> | La mia lista (per organizzarsi) | pausa | 15 | 10 | 10 | circa 35 minuti |
>
> "—" vuol dire che in quella settimana non l'ha usato. "Pausa" vuol dire nessun gioco e nessuno strumento in tutta la settimana.
>
> ## Partite finite
> Specchio: 4 partite finite. Treno delle sillabe: 9. Cornice del 10: 2.
> Una partita finita vuol dire che il gioco è arrivato alla fine. Non dice quante risposte erano giuste: questo dato non esiste. Si può smettere di giocare quando si vuole: una partita non finita non dice niente.
>
> ## A cosa serve ogni attività
> - **Specchio:** allena a riconoscere le lettere che si somigliano: b, d, p e q.
> - **Treno delle sillabe:** allena a ordinare le sillabe di una parola ascoltata.
> - **Cornice del 10:** allena a vedere le quantità a gruppi di cinque e di dieci.
> - **Leggi per me:** legge il testo ad alta voce (sintesi vocale).
> - **Righello di lettura:** mostra una riga alla volta.
> - **Tavola pitagorica:** dà i risultati delle tabelline.
> - **Lettere comode:** fa scegliere carattere, grandezza e spazio tra le lettere.
> - **La mia lista:** mette in ordine i compiti. È un aiuto per organizzarsi.
>
> ## Note della famiglia
> Da novembre fa i compiti di matematica con la tavola pitagorica sul tablet.
>
> ---
> Questi dati raccontano l'uso dell'app, di solito a casa. Non dicono cosa succede in classe. Il PDP lo decidono insieme la scuola e la famiglia, con lo specialista se c'è. La famiglia ha scelto di condividere questo report.
>
> Per domande, chiedete alla famiglia.

*(Controlli sui conti: 4 settimane; Leggi per me 40+55+60 = 155 min → "circa 2,5 ore"; Tavola pitagorica 75 → "circa 1,5 ore"; Treno delle sillabe 60 → "circa 60 minuti"; partite finite nelle ultime 4 settimane: Specchio 0+2+2+0 = 4, Treno 0+3+2+4 = 9, Cornice 0+1+0+1 = 2. Leggi per me, Tavola pitagorica e La mia lista hanno 3 settimane: vince Leggi per me per minuti.)*

### 6.3 Controllo dell'accettazione sugli esempi

- Nessun voto, punteggio, livello, percentuale, confronto o giudizio clinico: ✅ (controllo a mano con la lista del §5.5, comprese le aggiunte di Elena; le sole parole della lista sono nelle frasi approvate che fanno eccezione: apertura, §5.2, nota di T5, "da solo" e "stanca" in Leggi per me, "risultati" e "problema" nella Tavola pitagorica, "spesso" nelle frasi del §3).
- Nessuna frase al maschile o al femminile riferita al bambino (regola 9): ✅
- Versione scuola con la frase "Il numero di settimane non dice se uno strumento serve a scuola"; versione specialista con "una partita non finita non dice niente": ✅
- Nessuna faccina, parere, lucciola, orario o giorno singolo: ✅
- Riferimenti normativi: L. 170/2010 art. 5 e DM 5669/2011 art. 4-5 verificati sul testo ufficiale. Numeri di paragrafo delle Linee guida ⚠️ da verificare (§2), per questo negli esempi non compaiono.

## 7. Decisioni di Chiara (7 dicembre 2026)

Chiara ha accettato tutte le proposte, con due precisazioni (D1: le note non si salvano mai; D2: il nome è vuoto di default).

| # | Domanda | Decisione |
|---|---|---|
| D1 | **Note del genitore** | **Sì.** Campo facoltativo, massimo 500 caratteri, solo nella schermata del report. **Non si salva mai**, nemmeno sul telefono: finisce nel PDF e poi si svuota (scartata l'opzione di salvarlo sul telefono: un dato in più da gestire e cancellare). Sopra il campo il testo di Elena (§5.5). Nessuna correzione automatica delle parole |
| D2 | **Nome del bambino nel PDF** | **Sì.** Campo facoltativo, **vuoto di default**; si riempie con un tocco da `genitore:nome`. Se è vuoto, nel titolo non c'è nessun nome (l'apertura di Elena non ha soggetto). Nel PDF niente classe, scuola, età, data di nascita |
| D3 | **"Terapista" nel PDF** | **Sì.** "Per lo specialista" nel pulsante, nel titolo e nel testo del PDF. Nel codice e nei task il nome resta `terapista` |
| D4 | **Periodo di 8 settimane** | **Sì, ed è un criterio di accettazione.** Il pulsante per condividere si attiva solo dall'anteprima. L'anteprima mostra tutto quello che finisce nel PDF, comprese le settimane 5-8 che "Il mio bambino" non mostra. Lo controlla Davide (LUC-166) |
| D5 | **Numeri di paragrafo delle Linee guida** | **Sì.** Finché qualcuno non li verifica sul PDF ufficiale, nel report solo "Linee guida MIUR 2011". Non blocca la consegna |

## 8. Per Giorgio, Sofia, Matteo, Davide

- **Giorgio (LUC-164):** chiavi `genitori.report.*` con i testi del §3, §4 (titoli), §5.1-5.4, voci PDP del §2. Le frasi "a cosa serve" si riusano (`genitori.attivita.*.serve`).
- **Sofia (LUC-162):** titolo S3 "Strumenti compensativi usati a casa"; versione scuola senza tabella per settimana; versione specialista con una tabella vera. Il PDF parte sempre con la frase di apertura, prima di ogni numero. Niente colori per "poco" o "tanto" (TU4).
- **Matteo (LUC-165):** calcolo del §3 con l'ordine fisso di `LuLegame.CODICI`; periodo che finisce l'ultima domenica passata; `quantoTempo` per i totali; lucciole escluse; i dati di prova del §6.
- **Davide (LUC-166):** controllo delle parole del §5.5 sulle chiavi `genitori.report.*`, a parola intera e con l'elenco delle frasi approvate; la nota di T5 accanto ai numeri delle partite (se manca, T5 si toglie); controllo che nel PDF non ci siano date di singoli giorni, lucciole, faccine; criterio D4: si condivide solo dall'anteprima, e l'anteprima mostra tutto il PDF (anche le settimane 5-8); criterio D1: le note non finiscono in IndexedDB né in localStorage.
