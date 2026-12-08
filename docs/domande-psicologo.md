# Domande allo specialista (prima "Domande allo psicologo") — regole, limiti, urgenze, privacy e consenso

> **Aggiornamento LUC-197 (8 dicembre 2026, decisioni del Titolare in LUC-193, D3 (a)).** Il servizio si chiama
> **"Domande allo specialista"**. Risponde uno **Specialista**: psicologo, logopedista, TNPEE o neuropsichiatra infantile,
> iscritto all'Albo. Le risposte possono partire da una **bozza preparata dall'IA**, che lo specialista legge, corregge e
> **approva con la sua firma**: niente arriva al genitore senza approvazione. Restano 2 domande al mese, risposta entro
> 3 giorni e i promemoria di LUC-181. Come funziona nel codice: §4.7. Le regole di Elena su bozze IA e domande fuori
> competenza arrivano da LUC-194 e sostituiscono le righe di questo documento che dicono il contrario (segnate qui sotto).
> Il nome del file resta lo stesso perché molti documenti lo citano.

Versione 0.1 · 7 dicembre 2026 · a cura della Psicologa dell'età evolutiva (Elena) · Task: LUC-160 (padre LUC-159)
Stato: **pronto per Giorgio (testi, LUC-164) e Luca (regole della coda, LUC-163)**. §6 (parole del report) da confermare con Paolo (LUC-161). Non è un parere legale: i punti segnati **[legale]** vanno al legale con la DPIA (D3 c, R-9).

Riferimenti: piano di LUC-159 (regole comuni, interruttori `famigliaPlus` e `domandePsicologo`), `docs/roadmap-v1.md` (G1, G5, G8, Y5-Y7, D3), `docs/piazza-regolamento.md` (**Reg.**, soprattutto §5), `docs/app-genitori-community.md` (**Com.**, §2.1 feedback), `docs/privacy-inventario.md` §10.

---

## 0. In una frase

Un genitore fa **una domanda breve e non urgente** e uno **psicologo iscritto all'Albo** risponde **per iscritto**, in generale e in modo semplice. È un orientamento, **non** una visita, **non** una diagnosi, **non** una terapia. Chi è in pericolo non aspetta la risposta: chiama subito.

Il servizio è acceso solo con l'interruttore lato server `domandeSpecialista` (`DOMANDE_SPECIALISTA`; il vecchio `DOMANDE_PSICOLOGO` vale ancora) (spento in produzione finché D3 (a) non è nominato, §4.1). Con l'interruttore spento il genitore **non vede nulla**: niente voce di menu, niente "in arrivo".

---

## 1. Che cosa si può chiedere e che cosa no

### 1.1 Sì

Domande **brevi e non urgenti** di un genitore (o di chi ha la responsabilità genitoriale) su:

| Tema | Esempi |
|---|---|
| Scuola | "Come parlo con la maestra del PDP?", "Mia figlia non vuole più andare a scuola il lunedì: come posso aiutarla?" |
| Compiti | "I compiti finiscono sempre in lite. Come li organizzo?" |
| Emozioni | "Dice spesso che è stupido. Cosa gli rispondo?", "Si arrabbia tanto prima delle verifiche." |
| Diagnosi (come informazione) | "Come funziona la valutazione per un DSA?", "Come spiego la diagnosi a mio figlio?" |
| PDP | "Cosa posso chiedere nel PDP?", "Quali strumenti compensativi esistono?" |

Massimo **800 caratteri** (circa 120 parole), per tenere la domanda breve. Massimo **2 domande al mese per famiglia** (valore configurabile, piano LUC-159).

### 1.2 No (la domanda si rifiuta con gentilezza, §4.5)

- **Farmaci**: nomi, dosi, se iniziare, smettere o cambiare un farmaco, effetti collaterali. Sempre al medico che li prescrive.
- **Diagnosi a distanza**: "È dislessia?", "Secondo lei ha l'ADHD?", "È autistico?". Nessuno può dirlo da un testo.
- **Leggere referti, punteggi o test** ("QI 98, lettura al 5° percentile: è grave?"). Li spiega chi ha fatto la valutazione.
- **Questioni legali**: separazioni contese, affido, perizie, ricorsi contro la scuola.
- **Altre persone riconoscibili**: un compagno di classe, un insegnante con nome, un altro genitore.
- **Contraddire chi segue già il bambino** ("La logopedista dice X, ha torto?"). Si risponde solo in generale e si invita a parlarne con lei.
- **Nomi di professionisti o centri da consigliare** (neutralità, Reg. §3.2): si indicano solo servizi pubblici e centri accreditati della Regione.
- **Urgenze**: vedi §3. Il servizio non è adatto e lo diciamo prima dell'invio.
- **Domande scritte da un bambino o da un ragazzo** (l'account è solo per adulti): si risponde come in Reg. §5.2 punto 6.

---

## 2. Limiti mostrati prima dell'invio

Il genitore vede **sempre** questo riquadro sopra il campo di testo, **prima** di poter scrivere (non dopo l'invio, non in un link a parte). Il pulsante "Invia" si attiva solo dopo aver toccato "Ho capito" la prima volta; dalle volte dopo il riquadro resta visibile ma senza conferma.

Testi proposti per Giorgio (chiavi in `testi/genitori-app.it.json`, G8). Giorgio può semplificare le parole, non togliere i concetti: ogni cambio di senso torna a me.

**`genitori.app.domande.limiti.titolo`**
> Prima di scrivere

**`genitori.app.domande.limiti.testo`**
> Qui risponde per iscritto uno psicologo iscritto all'Albo.
> È un aiuto per orientarti. **Non è una terapia e non è una diagnosi.**
> Non sostituisce il pediatra, il terapista o lo specialista che segue tuo figlio.
> Non chiedere di farmaci: per quelli parla con il medico.

**`genitori.app.domande.tempo`** (unica chiave per il tempo di risposta, piano LUC-159; decisione del Titolare dell'8 dicembre 2026)
> Rispondiamo entro 3 giorni.

**`genitori.app.domande.urgenza`** (sempre visibile, sotto i limiti; numeri dalla costante, §3.1)
> **Se è urgente, non scrivere qui: chiama.**
> Pericolo adesso: **112**. Un bambino in difficoltà: **Telefono Azzurro 19696** o **114 Emergenza Infanzia**. Violenza in famiglia: **1522**. Sono gratis, giorno e notte.

**`genitori.app.domande.privacy`** (subito sopra il campo di testo)
> Non scrivere dati che identificano tuo figlio: niente nome e cognome, scuola, città, nomi di insegnanti o terapisti, foto o documenti. Puoi scrivere l'età e la classe.

**`genitori.app.domande.ok`** (pulsante): "Ho capito"

**Dopo l'invio** (`genitori.app.domande.inviata`):
> Abbiamo ricevuto la tua domanda. Rispondiamo entro 3 giorni. Ti avvisiamo qui nell'app.

Nessun "Grazie per la tua domanda, ti aiuteremo!": niente promesse di risultato.

**Regola sul tempo** (Titolare, 8 dicembre 2026). Il genitore legge "3 giorni" come giorni di calendario, quindi è così che li contiamo: **72 ore dall'invio**, compresi sabato, domenica e festivi. Una domanda tornata dalla coda P0 per falso allarme (§3.3 punto 5) le conta dalla data di invio originale. Anche il rifiuto (§4.5) arriva entro 3 giorni: è una risposta. Se dopo **3 giorni** la domanda è ancora senza risposta, il genitore riceve subito un messaggio onesto (`genitori.app.domande.ritardo`: "Ci scusiamo: la risposta sta tardando. La domanda non conta nel tuo limite del mese.") e la domanda non conta nel limite mensile. La risposta arriva comunque, il prima possibile. Ogni ritardo va nel report mensile. Non c'è più un obiettivo interno diverso da quello scritto al genitore (i vecchi 5 giorni lavorativi e l'avviso a 10 giorni non valgono più): il tempo che leggiamo noi è quello che legge lui.

Il tempo vale solo per le domande normali. Le domande **"delicate"** (Lista B, §3.3) restano **entro 24 ore**, anche queste di calendario. Per un'urgenza 3 giorni sono troppi: per questo il riquadro `genitori.app.domande.urgenza` sta **subito sotto** la frase sul tempo, e la Lista A ha i suoi tempi (§3.3).

---

## 3. Urgenze

### 3.1 Numeri

Tutti i numeri vengono dalla **costante unica dei numeri (G8)**, mai scritti a mano nei testi o nel codice:

| Chiave proposta | Numero | Per chi |
|---|---|---|
| `emergenza` | 112 | pericolo adesso, per chiunque |
| `antiviolenza` | 1522 | violenza in famiglia o stalking, 24 ore, gratis |
| `emergenzaInfanzia` | 114 | bambini e ragazzi in pericolo, 24 ore, gratis |
| `telefonoAzzurro` | 19696 | bambini e ragazzi, e adulti preoccupati per loro, 24 ore, gratis |
| `telefonoAmico` | 02 2327 2327 | adulto che sta male, ogni giorno 9-24 |

**Nota per Luca e Matteo.** Oggi nell'app genitori i numeri sono scritti a mano nei `tel:` (`genitori/genitori.js`, righe dei riquadri di §3.3 e FB2), e la costante `LU_NUMERI` dell'app bambino ha solo 19696 e 112. Il **1522** non c'è ancora da nessuna parte. Per questa funzione serve una costante unica dei numeri anche nell'app genitori, con tutte e cinque le voci; i testi usano segnaposto (es. `{1522}`) o pulsanti generati dalla costante. Il controllo di `tools/prova-chat.mjs` ("numeri fuori dalla costante") va esteso a `genitori/`.

### 3.2 Rimando immediato (sempre, prima dell'invio)

Il riquadro `genitori.app.domande.urgenza` di §2 è **sempre visibile** nella schermata della domanda, con i numeri come pulsanti che chiamano (≥ 44×44 px). Non dipende dal filtro: è la rete di sicurezza per chi legge e capisce da solo che è urgente.

### 3.3 Parole della Lista A (via P0, come i feedback)

Sul testo passa **lo stesso filtro della Piazza** (Reg. §2.3 dati, Reg. §5.1 Liste A e B), con radici e tolleranza agli errori di ortografia. Il filtro controlla il testo **mentre si scrive e di nuovo sul server** all'invio.

Se c'è una parola della **Lista A**:

1. **Subito, prima di tutto**, il genitore vede il riquadro di rischio (`genitori.app.domande.rischio`), anche di notte:
   > Abbiamo letto parole che ci preoccupano. Se c'è un pericolo adesso, chiama il **112**. Per un bambino in difficoltà: **Telefono Azzurro 19696** o **114 Emergenza Infanzia**. Se c'è violenza in famiglia: **1522**. Se stai male tu: **Telefono Amico 02 2327 2327** (ogni giorno 9-24).
   >
   > Il tuo messaggio è importante. Lo legge una persona del team e ti scrive.
2. La domanda **non va nella coda normale** dello psicologo e **non conta** nel limite mensile. Entra nella **coda P0 dei moderatori**, come i feedback (Com. §2.1, FB2, FB9): stessi tempi P0, controllo dei 30 minuti, reperibile di notte, avviso allo psicologo (Reg. §5.2 punti 0-5).
3. La risponde **una persona**, **sempre in privato** (canale team → genitore, Reg. §5.3), con il modello A o B di Reg. §5.2 punto 1. Mai una risposta automatica al posto della persona.
4. Una domanda P0 la vedono **solo** moderatori di turno, reperibile, responsabile della moderazione e psicologo (titolare e sostituto). Nel registro non si copiano dati del bambino.
5. Se il moderatore decide che è un **falso allarme** ("è caduto e ha un livido"), rimette la domanda nella coda normale dello psicologo, con la sua data di invio originale (non perde il posto), e non dice nulla al genitore oltre alla risposta normale.
6. Una domanda che è stata P0 vero **non diventa mai una domanda frequente**, anche con il consenso di §5.6.

Se c'è una parola della **Lista B**: la domanda va nella coda dello psicologo **in testa**, con l'etichetta "delicata", e va presa in carico **entro 24 ore** (tempi D, Reg. §5.3). Al genitore non compare nessun avviso diverso dal solito: niente allarmi per un "non ce la faccio più" detto per stanchezza.

Se il filtro trova un **dato** (nome, telefono, email, scuola + nome proprio): avviso gentile prima dell'invio ("Sembra che ci sia un nome. Vuoi toglierlo?", Reg. §2.3). Non blocca. Se il genitore invia lo stesso, il dato si copre nel testo salvato (§5.2).

### 3.4 Cosa fa lo psicologo se trova un rischio nella sua coda

Il filtro non trova tutto. Se leggendo una domanda lo psicologo vede un rischio (Reg. §5.1, P0):

1. **Non risponde come a una domanda normale** e non aspetta il proprio turno di risposte. Preme "È un rischio" nella coda: la domanda passa alla coda P0 e parte l'allerta ai moderatori, come al punto 2 di §3.3. Lo psicologo **resta** il riferimento del caso.
2. Scrive al genitore **in privato entro 1 ora** se è tra le 8 e le 22 (entro le 10 se l'ha letta di notte), con il modello A o B di Reg. §5.2. Accoglie senza giudizio, soprattutto quando è il genitore a dire di aver paura di perdere il controllo: chiedere aiuto protegge.
3. Se c'è un **pericolo immediato** e si capisce chi e dove: chiama il **112 senza aspettare** nessuno (Reg. §5.2 punto 4).
4. Negli altri casi di possibile abuso, maltrattamento o violenza tra adulti: propone le risorse (pediatra, NPIA dell'ASL, consultorio familiare, centro di salute mentale per l'adulto, pronto soccorso se acuto, **1522**) e valuta con il responsabile della moderazione e il legale la segnalazione alle autorità. **[legale]** Obblighi di referto o denuncia dello psicologo in questo servizio scritto: da chiarire nell'accordo con D3 (a).
5. Non chiede dettagli su come ci si fa male e non li riscrive nel registro.
6. Annota nel registro solo: data, tipo di rischio (bambino / adulto), azioni fatte, chi le ha fatte. Nessun dato del bambino.
7. Non resta solo: avvisa un secondo (responsabile della moderazione o sostituto), come Reg. §5.5.

Rischio **D** (non immediato: crisi prima dei compiti, rifiuto della scuola, genitore molto provato): risponde **entro 24 ore** come domanda "delicata", con accoglienza e risorse vicine (pediatra, NPIA, consultorio). Se serve, propone il **colloquio di orientamento** dello Spazio psicologia.

---

## 4. Regole per lo psicologo

### 4.1 Chi può rispondere

- Solo uno **psicologo iscritto all'Albo**, con esperienza sui DSA, con nome, numero di iscrizione e regione verificabili sul sito dell'Ordine (Y5). Più un **sostituto** con gli stessi requisiti (Reg. §5.3).
- **Accordo scritto** con Lucciola (Y6): ruoli privacy, tempi, queste regole, riservatezza, nessun compenso legato al numero di risposte.
- **D3 (a) non è ancora nominato.** Fino ad allora l'interruttore `domandePsicologo` resta **spento in produzione**. In locale si prova con l'account psicologo di test, che **non** risponde a domande vere.
- **Bozze IA (D3 a, 8 dicembre 2026):** un'IA può preparare una bozza; lo specialista la corregge, la approva e la firma. Regole in `docs/bozze-ia-specialista.md` §1-2; come funziona nel codice: §4.7 qui sotto (LUC-197). Le risposte ai **P0** le scrive sempre e solo una persona, e le domande P0 non vanno mai all'IA.
- **Copertura dei 3 giorni.** Psicologo e sostituto si dividono i giorni in modo che ogni domanda abbia una risposta entro 72 ore, anche nei fine settimana, nei festivi e in agosto. Il turno è scritto nell'accordo (Y6).
- Se né lo psicologo né il sostituto possono rispettare i 3 giorni (ferie insieme, malattia): **prima** che succeda, le nuove domande si chiudono con un messaggio onesto ("In questo periodo non possiamo ricevere domande. Se è urgente: [numeri]."). Le domande in attesa ricevono l'avviso di ritardo di §2 e non contano nel limite. Meglio chiudere che promettere 3 giorni e non mantenerli.

### 4.2 Tono della risposta

- **Prima accogliere, poi rispondere.** Una frase che riconosce la fatica ("Si sente quanto ci tieni."), mai di circostanza lunga.
- **Linguaggio semplice**: frasi brevi, una idea per frase, niente sigle senza spiegazione (PDP = Piano Didattico Personalizzato). Molti genitori hanno a loro volta un DSA.
- **In generale, non sul singolo bambino**: "Molti bambini con dislessia…", "Di solito aiuta…". Non si descrive né si valuta il figlio di chi scrive.
- **Senza colpe**: né al genitore, né alla scuola, né al bambino.
- **Concreta**: 2-3 cose che il genitore può provare, leggere e da fare volentieri (Com. §3.3: casa non è un secondo turno di scuola).
- **Lunghezza**: 150-350 parole. Meglio breve e chiaro.

Struttura consigliata:
1. Accoglienza (1 frase).
2. Risposta in generale (2-4 frasi).
3. "Cosa puoi provare" (2-3 punti).
4. "Quando parlarne con qualcuno" (chi, §4.4).
5. Chiusura fissa, dalla chiave `genitori.app.domande.risposta.chiusura`:
   > Questa risposta è un orientamento generale, non una valutazione di tuo figlio. Se hai dubbi, parlane con il pediatra o con chi lo segue.
6. Firma: nome, "Psicologa/o iscritta/o all'Albo della regione [regione], n. [numero]" (dati di D3 (a), mai di un agente).

Se la domanda tocca un **tema emotivo** (Com. §3.2: emozioni, ansia, rabbia, sonno, famiglia, bullismo, lutto, vissuto del genitore), sotto la firma compaiono la frase calma e i numeri di Com. §3.3 dalla costante: "Se senti che è troppo, per te o per tuo figlio, non sei solo. Puoi parlarne con il pediatra, con lo Spazio psicologia di Lucciola o chiamare:".

### 4.3 Cosa non scrivere

| Mai | Perché | Al posto |
|---|---|---|
| "È / sembra dislessia", "ha l'ADHD", "non è niente, è normale" | diagnosi a distanza, in un senso o nell'altro | "Solo una valutazione può dirlo. Se hai un dubbio, parlane con il pediatra." |
| Nomi di farmaci, dosi, "potreste provare a sospendere" | non è il nostro ruolo, può essere pericoloso | "Su questo può rispondere solo il medico che lo segue." |
| "Guarisce", "si cura", "migliorerà", "in 3 settimane…" | promessa clinica (G1) | "Con il tempo e gli strumenti giusti molti bambini trovano il loro modo." |
| "Terapia" come offerta, "le consiglio un percorso con me" | non è terapia; niente auto-promozione (R-14) | rimando a servizi pubblici o al colloquio di orientamento |
| "Dovete", "sbagliate", "è perché…" (cause in famiglia) | colpa, giudizio | "Può aiutare…", "Molti genitori trovano utile…" |
| "Il dislessico", "pigro", "svogliato", "testone" | etichette (Com. §3.3) | "bambino con dislessia", "fa più fatica" |
| Metodi senza prove: lenti colorate, ginnastica per gli occhi, integratori, diete | non raccomandati dall'ISS 2022 (Reg. §3.5) | strumenti compensativi, attività leggere |
| Nomi di professionisti o centri privati, link a siti commerciali | neutralità (Reg. §3.2) | NPIA dell'ASL, centri accreditati della Regione, AID |
| "Ti rispondiamo sempre", "scrivimi quando vuoi", contatti personali | promessa che non possiamo tenere; nessun canale privato fuori dal servizio | "Puoi fare un'altra domanda il mese prossimo." |
| Domande di approfondimento sul bambino ("mi dica il nome della scuola", "mi mandi la diagnosi") | raccoglie dati che non vogliamo | rispondere con quello che c'è |

La risposta non contiene mai dati identificativi, anche se il genitore li ha scritti.

### 4.4 Quando rimandare

| Situazione | A chi |
|---|---|
| Primo dubbio su un DSA, sintomi fisici (mal di pancia, sonno, appetito), farmaci | **pediatra** di famiglia |
| Valutazione, certificazione, rivalutazione, peggioramento che preoccupa | **NPIA dell'ASL** (neuropsichiatria dell'infanzia e dell'adolescenza) o centro accreditato della Regione |
| Bambino già seguito (logopedista, terapista, NPI) | **chi lo segue già**: "Porta questa domanda alla prossima visita." |
| PDP, verifiche, rapporti con la classe | **scuola**: coordinatore di classe, referente DSA |
| Coppia, fatica come genitori, conflitti in famiglia | **consultorio familiare** |
| L'adulto che scrive sta molto male | medico di base, **centro di salute mentale**, Telefono Amico |
| Violenza in famiglia | **1522**, e 112 se c'è pericolo |
| La domanda chiede di conoscere il bambino | **colloquio di orientamento** dello Spazio psicologia (Y2) |

Rimandare non è "liberarsi" della domanda: si risponde comunque a quello che si può dire in generale, poi si indica a chi rivolgersi e **perché** ("perché conosce tuo figlio").

### 4.5 Quando rifiutare una domanda

Si rifiuta quando la domanda è tutta in §1.2 e non resta niente da dire in generale. Se una parte si può rispondere, si risponde a quella e si spiega in una frase perché il resto no.

- Il rifiuto **non conta** nel limite mensile.
- Un rifiuto non è mai un silenzio: il genitore riceve sempre un messaggio scritto da una persona. Modello (`genitori.app.domande.rifiuto`, la parte tra parentesi la sceglie lo psicologo da una lista fissa):
  > Grazie per averci scritto. A questa domanda non possiamo rispondere qui, perché [riguarda un farmaco / per capirlo serve una valutazione di persona / riguarda una questione legale]. Ti consigliamo di parlarne con [il medico che lo segue / il pediatra / la NPIA della tua ASL / un avvocato]. Questa domanda non conta nel tuo limite del mese.
- **Domanda scritta da un bambino o un ragazzo**: Reg. §5.2 punto 6 (risposta calma, rimando a un adulto di fiducia e al 19696, poi chiusura dell'account dal responsabile della moderazione).
- **Abuso del servizio** (insulti, pubblicità, domande ripetute per aggirare il limite): avviso, poi decide il responsabile della moderazione con la scala di Reg. §3.3.

### 4.6 Regole della coda (per Luca, LUC-163)

| Coda | Cosa entra | Chi la vede | Tempo |
|---|---|---|---|
| **P0** (dei moderatori) | Lista A; "È un rischio" premuto dallo psicologo | moderatori di turno, reperibile, responsabile, psicologo e sostituto | Reg. §4.2 e §5.2: persona entro 1 ora 8-22, controllo dei 30 minuti |
| **Delicata** (dello psicologo, in testa) | Lista B | psicologo e sostituto | presa in carico entro 24 ore |
| **Normale** (dello psicologo) | il resto, in ordine di arrivo | psicologo e sostituto | risposta entro 3 giorni (72 ore di calendario); a 72 ore senza risposta, avviso di ritardo al genitore (§2) |

- Stati di una domanda: `in_attesa` → `p0` / `delicata` / `normale` → `risposta` / `rifiutata`. Più `cancellata` (dal genitore) e `chiusa` (account chiuso).
- Il limite mensile conta solo le domande `risposta`. Non contano `p0`, `rifiutata`, quelle in ritardo oltre 3 giorni, quelle cancellate dal genitore prima della risposta.
- Lo psicologo vede il testo **con i dati coperti** (§5.2) e **nessun** dato dell'account oltre a un identificativo interno: niente email, niente nickname della Piazza. Il collegamento all'account serve solo per consegnare la risposta, per "I miei dati" e per raggiungere il genitore in un P0.
- Nessun legame con i dati d'uso dell'app del bambino né con il riepilogo (§0.1): lo psicologo **non vede** quali giochi usa il bambino.
- Lo psicologo non può esportare le domande fuori dal backend; nessuna copia per email.
- Il registro (come `moderazione/`): data, coda, stato, chi ha risposto, tempo di risposta. Mai il testo.
- Report mensile per il Titolare: numero di domande per coda, tempi medi, rifiuti per motivo, P0, **ogni ritardo** (normali oltre 72 ore, delicate oltre 24 ore, con le ore in più) (solo numeri).

### 4.7 Bozze IA e firma dello specialista (LUC-197)

**Chi.** Il ruolo dello staff si chiama `specialista` (prima `psicologo`; la migrazione `010_specialista_bozze_ia.sql` cambia gli account esistenti e dà loro la professione `psicologo`, senza perdere domande e risposte). Ogni specialista ha una **professione** (`psicologo`, `logopedista`, `tnpee`, `npi`) e, se vuole, l'**albo** per la firma: `npm run staff -- --ruolo specialista --professione logopedista --albo "…"`.

**Coda.** La pagina è `/specialista/` (il vecchio `/psicologo/` rimanda lì).

Regole di Elena: `docs/bozze-ia-specialista.md` (LUC-194). Qui come sono nel codice.

1. Il genitore manda la domanda. Se è **normale**, l'adattatore IA (`piazza/src/ia.js`) prepara una **bozza** di risposta. Per la **Lista A** niente bozza (§1.2 di Elena). Per i **casi delicati (Lista B)** Elena la permetterebbe con la prima frase e "Quando parlarne con qualcuno" scritte dallo specialista; per ora, per prudenza, **niente bozza** anche qui: scrive lo specialista.
2. La bozza sta nella tabella `bozza_ia`, **fuori** dalla domanda. Il genitore non la vede in nessuna risposta dell'API.
3. Lo specialista la apre accanto alla domanda, la **corregge** (si salva il testo dell'IA e quello corretto), poi:
   - **approva**, solo con **tutte le 8 spunte** di §1.3 di Elena (il server rifiuta con `controlli_mancanti`), una bozza alla volta → solo ora la risposta arriva al genitore, con la **firma** (nome, professione, albo) e, subito sopra, la riga di **trasparenza** `trasparenza.ia.firma`: "Scritto con l'aiuto dell'IA. Letto, corretto e approvato da …" (§3.2 di Elena);
   - **rifiuta** indicando la spunta che non passa → la domanda resta in coda; si può chiedere una nuova bozza o rispondere a mano.
   In tutti e due i casi la bozza della risposta **si cancella** (§1.6): resta solo `bozza_ia_registro`, senza testo (approvata, corretta, riscritta, rifiutata e per quale spunta), che va nel report mensile.
4. La risposta **a mano** resta sempre possibile: cancella l'eventuale bozza aperta (nel registro: riscritta) e non ha la riga di trasparenza.
5. **Stop dell'IA** (§1.6): se più di 1 bozza di risposta su 10 è rifiutata per la spunta 1 (promesse) o 2 (sicurezza), niente più bozze di risposte finché un amministratore non la riaccende (`POST /api/moderazione/ia/riattiva`, dopo che Elena ha riapprovato le istruzioni).
6. Se l'IA non risponde (o è spenta con `IA=spenta`) la domanda arriva lo stesso e lo specialista scrive a mano.

**Guide, articoli e notizie.** Dalla stessa pagina lo specialista chiede una bozza su un argomento, la corregge e la approva con la firma e le 8 spunte. Qui la bozza dell'IA **resta salvata** con il testo finale (§1.6). Solo da una bozza **approvata** si scarica il file per `dati/guide` o `dati/notizie`; il file va completato (fonti, registro editoriale, date: BL1, BL3, NL3). Il server (`contenuti.js`) **scarta** un contenuto con il campo `ia` se manca l'approvazione (data e firma di uno specialista), e l'app genitori mostra la riga di trasparenza.

**Regola 2 di Elena: emozioni, ansia, rifiuto della scuola.** Il server segna queste domande (`tema_emotivo`, elenco di parole **provvisorio** da §2.2 di Elena, A6). Psicologo e neuropsichiatra infantile rispondono per intero. Se risponde un **logopedista** o un **TNPEE**, alla risposta si aggiunge da sola la frase `genitori.app.domande.competenza` (testo provvisorio da §2.3, Giorgio può semplificarlo), una volta sola. Vale per le bozze approvate e per le risposte a mano. Non ancora fatto: una risposta che è **solo** il rimando non conta nel limite del mese (§2.3).

**Cosa non cambia.** 2 domande al mese, risposta entro 3 giorni (24 ore le delicate), promemoria e sostituto di LUC-181, Lista A ai moderatori. Il **report PDF** per scuola e terapista (`docs/report-scuola-terapista.md`) resta com'è e **senza firma**. Nessun pagamento né contratto economico nel prodotto.

**IA: nessun fornitore, nessuna chiave.** `IA=finta` (predefinita) usa testi fissi di prova, senza rete; `IA=spenta` non prepara bozze. Qualsiasi altro valore ferma l'avvio del server. Lo stesso adattatore serve alla moderazione (LUC-196).

---

## 5. Privacy

Dettagli e base giuridica: `docs/privacy-inventario.md` §10.

### 5.1 Dati del bambino

- **Niente nome e cognome del bambino**, mai. Nessun campo per il nome. Si chiede solo, facoltativo, **età in anni** e **classe senza sezione** (Reg. §2.1).
- Niente scuola, città, nomi di insegnanti o terapisti, foto, documenti, referti, punteggi. Nessun caricamento di file.
- Avviso sopra il campo: `genitori.app.domande.privacy` (§2).

### 5.2 Dati coperti

Il filtro dei dati (Reg. §2.3) copre nel testo salvato nomi propri, telefoni, email, link, "scuola/maestra/istituto + nome". Lo psicologo vede `[nome tolto]`. Se lo psicologo trova un dato sfuggito al filtro, lo copre lui con un pulsante, prima di rispondere. Il testo originale non coperto **non si salva**.

### 5.3 Dove e quanto

- Dati in **UE** (server di D1: Scaleway, Parigi; backup cifrati in UE).
- **Domanda e risposta: 12 mesi dalla risposta**, poi si cancellano da sole. Le domande rifiutate: 3 mesi. Proposta, **[legale]** da confermare nella DPIA.
- **Registro** (senza testo): 12 mesi, come le segnalazioni.
- **Log tecnici**: massimo 30 giorni (Backend §3).
- **[legale]** Lo psicologo ha obblighi deontologici di conservare la documentazione delle prestazioni? Se sì, vanno conciliati con la cancellazione da parte del genitore. Proposta: il servizio è **orientamento generale e non una prestazione sul minore** (§4.2), quindi niente cartella; se il legale non è d'accordo, si decide prima di accendere.

### 5.4 Cancellazione da parte del genitore

- In "I miei dati" il genitore vede tutte le sue domande e risposte e le può **cancellare una per una o tutte insieme**, in qualsiasi momento.
- La cancellazione toglie domanda e risposta dal database subito e dai backup entro 30 giorni. Nel registro resta solo la riga senza testo.
- Cancellare l'account cancella tutto.
- Una domanda in coda P0 cancellata dal genitore: il testo sparisce dalla coda, ma l'allerta resta aperta finché una persona non ha scritto al genitore (la sicurezza viene prima; nel registro non c'è il testo).
- Domande e risposte sono nell'export dell'account (`GET /account/dati`).

### 5.5 Base giuridica e categorie (sintesi, dettagli nell'inventario)

Dati relativi alla salute di un minore (**art. 9 GDPR**): DSA, emozioni, diagnosi. Base proposta: **consenso esplicito** del genitore (art. 9.2.a) dato **al primo uso del servizio**, separato da quello della Piazza e da quello del riepilogo (G5). **[legale]** Ruolo dello psicologo (autorizzato o responsabile art. 28), consenso di uno o di entrambi i genitori (art. 31 del Codice deontologico degli psicologi, se il servizio fosse una prestazione).

### 5.6 Consenso separato per le domande frequenti

- Una casella **separata**, **spenta di default**, sotto il campo della domanda, mai pre-selezionata e mai necessaria per inviare:
  **`genitori.app.domande.faq.consenso`**
  > Puoi usare la mia domanda e la risposta, riscritte senza nessun dato, come domanda frequente per aiutare altri genitori.
  **`genitori.app.domande.faq.spiegazione`** (sotto, più piccola)
  > Se dici di no, la tua domanda resta solo tua. Puoi cambiare idea quando vuoi in "I miei dati".
- **Revocabile** in "I miei dati", una domanda alla volta. La revoca o la cancellazione della domanda **tolgono la domanda frequente** nata da quella domanda entro 30 giorni.
- Anche con il consenso: la domanda frequente la **riscrive lo psicologo**, non è mai il testo del genitore; niente età + classe + regione insieme, niente aneddoti; passa da me (tono) e Paolo (contenuti) come le guide, e da G1. Le domande P0 e quelle "delicate" non diventano mai domande frequenti.
- Il consenso non cambia nulla sulla risposta: chi dice no riceve la stessa risposta, negli stessi tempi.

---

## 6. Report per scuola e terapista: parole vietate e frase di apertura

*Con Paolo (LUC-161): questa è la mia proposta sulle parole "non cliniche"; Paolo la completa con la mappa verso strumenti compensativi e PDP. Il report si crea sul telefono del genitore e usa solo i dati del riepilogo (G5): niente faccine, niente errori.*

### 6.1 Parole e frasi vietate nel report (testi fissi e frasi generate)

| Vietato | Perché | Al posto |
|---|---|---|
| Voti, punteggi, percentuali di riuscita, stelle, "livello", "fascia", "sopra/sotto la media", percentili | il report non misura capacità (G1, G5); i giochi non sono test standardizzati | minuti, giorni, attività usate |
| "Migliorato", "peggiorato", "progressi", "regressione", "recupero" come giudizio sul bambino | giudizio clinico sull'andamento | "Ha usato di più…", "È tornato spesso a…" (sull'uso, non sulle capacità) |
| "Deficit", "disturbo grave/lieve", "compromesso", "carente", "insufficiente", "ritardo" | linguaggio clinico o di valutazione | descrizione di cosa ha usato |
| "Diagnosi", "valutazione", "test", "screening", "esito", "profilo", "osservazione clinica" | il report non è niente di questo | "riepilogo d'uso" |
| "Terapia", "trattamento", "riabilitazione", "esercizi riabilitativi", "potenziamento" (come prestazione) | promessa o etichetta clinica (G1) | "giochi", "attività", "strumenti" |
| "Sintomi", "segnali", "campanello d'allarme", "a rischio" | lettura diagnostica | — (non si scrive) |
| "Il dislessico", "bambino DSA", "pigro", "svogliato", "distratto", "non si impegna" | etichetta o giudizio sul carattere | "bambino con dislessia" (solo se lo scrive il genitore nelle note) |
| "Errori", "sbagliato", "risposte corrette", "tempo di reazione", "velocità di lettura" | i dati non passano (G5) e diventerebbero una prova | — |
| "Fatica", "frustrato", "triste", "ansioso", "felice", "si diverte" | stato emotivo del bambino: non lo misuriamo (faccine escluse, G5) | — |
| Confronti con altri bambini, con l'età o con la classe ("come i compagni", "per la sua età") | confronto e giudizio | — |
| "Dovrebbe", "bisogna", "si consiglia alla scuola di…" | il report non prescrive | "Strumenti che usa a casa: …" (il PDP lo decide la scuola con la famiglia) |
| "Certificato", "attestato", "Lucciola certifica" | non ha valore di certificazione | — |

**Note del genitore**: sono parole del genitore e restano sue, ma sopra il campo l'app dice: "Racconta cosa vedi a casa. Evita voti e diagnosi: questo foglio non è una valutazione." Il campo non ha correzione automatica delle parole: niente censura del genitore.

### 6.2 Frase di apertura del PDF (prima riga sotto il titolo, in entrambe le versioni)

**`genitori.app.report.apertura`**
> Questo foglio racconta quali strumenti e giochi di Lucciola ha usato [nome scelto dal genitore] e per quanto tempo. Lo ha preparato la famiglia. **Non è una valutazione, non è una diagnosi e non misura le capacità del bambino.**

Il segnaposto è il nome che il genitore dà al profilo (§0.1, inventario §9.5): il genitore può lasciarlo vuoto ("vostro figlio" / "il bambino"). Il nome non lascia mai il telefono se non nel PDF che il genitore sceglie di condividere.

**Chiusura** (`genitori.app.report.chiusura`, in fondo al PDF):
> Per capire come sta andando a scuola e nelle terapie, contano le osservazioni degli insegnanti e degli specialisti che seguono il bambino.

---

## 7. Criteri di accettazione (per Luca, Matteo, Davide)

- [ ] DP1. Con `domandePsicologo` spento non c'è nessuna traccia del servizio nell'app genitori (né menu, né "in arrivo").
- [ ] DP2. Limiti, tempo, urgenza e avviso privacy di §2 sono visibili **prima** del campo di testo; "Invia" si attiva solo dopo "Ho capito" al primo uso. Il tempo di risposta viene da una sola chiave.
- [ ] DP3. Numeri 112, 1522, 114, 19696 (e Telefono Amico) da una sola costante; nessun numero scritto a mano in `genitori/` (controllo automatico).
- [ ] DP4. Una frase della Lista A mostra subito il riquadro di §3.3, crea un P0 nella coda dei moderatori, **non** entra nella coda normale e non conta nel limite (test come FB2).
- [ ] DP5. Lista B → coda "delicata" in testa; nessun avviso diverso al genitore.
- [ ] DP6. Il dato coperto dal filtro non è salvato in chiaro; lo psicologo non vede email né nickname.
- [ ] DP7. Limite di 2 al mese configurabile; contano solo le domande con risposta.
- [ ] DP8. Consenso alle domande frequenti spento di default, separato, revocabile; la revoca è registrata con la data.
- [ ] DP9. Cancellazione dal genitore: domanda e risposta spariscono subito dal database e sono nell'export prima di cancellarle.
- [ ] DP10. Cancellazione automatica a 12 mesi dalla risposta (3 mesi per le rifiutate).
- [ ] DP11. Nessuna chiamata a servizi esterni con il testo delle domande (oggi nessuna IA esterna: solo la finta IA locale di §4.7; nessuna email con il testo: l'avviso email dice solo "C'è una risposta per te nell'app").
- [ ] DP12. Report: nessuna parola di §6.1 nei testi fissi (ricerca testuale); frase di apertura in entrambe le versioni.
- [ ] DP13. Testi validati da Elena (tono e sicurezza) e Giorgio (leggibilità).
- [ ] DP14. Una domanda normale senza risposta dopo 72 ore dall'invio (calendario, weekend compresi) mostra `genitori.app.domande.ritardo` e non conta nel limite del mese; le domande P0 non generano questo avviso.

## 8. Aperto

| # | Cosa | Chi |
|---|---|---|
| A1 | Nomina dello psicologo e del sostituto, accordo scritto. **Nota per l'accordo:** "3 giorni di calendario" vuol dire coprire anche sabato, domenica, festivi e ferie, con il sostituto quando lo psicologo non c'è (turno scritto, §4.1); lo stesso per le 24 ore delle delicate | Titolare, D3 (a) |
| A2 | Base giuridica, ruolo dello psicologo, consenso di uno o due genitori, conservazione e obblighi deontologici, obblighi di referto | legale, D3 (c) |
| A3 | ~~Tempo di risposta~~ **Deciso** l'8 dicembre 2026: "entro 3 giorni" (commit 7e2b391). Resta da scrivere il turno nell'accordo (A1) | Titolare; turno: D3 (a) |
| A4 | Costante unica dei numeri nell'app genitori con il 1522 | Luca, Matteo |
| A5 | Conferma delle parole di §6 e mappa PDP | Paolo, LUC-161 |
| A6 | Bozze IA (§4.7): elenco provvisorio delle parole del "tema emotivo", testo dell'invito a parlarne con uno psicologo, riga di trasparenza (AI Act art. 50), testo del consenso e dell'informativa sull'uso dell'IA, se lo specialista non psicologo può gestire i casi passati dalla Piazza e cambiare le Liste A/B | Elena (LUC-194), Giorgio (LUC-198), legale |
