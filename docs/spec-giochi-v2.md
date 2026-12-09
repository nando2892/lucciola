# Spec dei 4 giochi nuovi (fase 1)

> LUC-221 · Paolo (Esperto DSA), 8 dicembre 2026 · Decisione del Titolare in LUC-219.
> Base: `docs/giochi-strumenti-v2.md` (LUC-185, con le note di Elena §5 e di Sofia §6), scheda 2 di Aldo (`docs/idee-aldo/avventure/04-Schede-idea-per-Nando.md`), spec didattica v1 (LUC-5).
> **Gli item di questo documento sono approvati da me (GI4).** Ogni parola o numero nuovo, anche per un'avventura, ripassa da me prima di andare nell'app.

## 0. Regole che valgono per tutti e 4 i giochi

1. **Partita breve:** 5 prove in fascia A, 6 in B, 8 in C (come oggi, `PROVE` in `app.html`). Circa 3 minuti.
2. **Niente timer, niente punteggi, niente "game over".** L'errore porta a un aiuto, mai a una penalità. Alla fine **una lucciola** (GI5).
3. **Consegne di massimo 12 parole**, sempre ascoltabili con 🔊; aiuti di massimo 10 parole (spec LUC-5 §6).
4. **Aiuti a 3 scalini**, uguali in tutti i giochi:
   - **scalino 1:** Lu ridice o dà il trucco (solo voce e parole);
   - **scalino 2:** la risposta giusta **si accende** (contorno giallo spesso + piccola stella ferma: il colore non è mai l'unico segno);
   - **scalino 3:** Lu fa la mossa lei, la spiega e si passa alla prova dopo. La prova è chiusa e **non conta come errore** per nessuno.
5. **Mai parole di velocità** ("veloce", "presto", "record", "più rapido"). Mai "sbagliato", "errore", "no!". Mai rosso.
6. **Sfida più grande:** la regola di oggi (dopo 2 partite di fila quasi tutte giuste senza lo scalino 3, Lu **propone** il livello dopo, non lo impone). Non si scende mai da soli. I livelli più facili restano come **"Ripasso"**, che sceglie il bambino.
7. **Emozioni forti:** se il bambino dice o scrive "sono stupido", "non ci riesco mai" e simili, valgono le regole della chat (`docs/regole-lu.md`): Lu accoglie ("Sembra proprio faticoso"), non risponde "ma sei bravissimo", propone una pausa e, se l'emozione è forte, un adulto di fiducia. Da ogni gioco si arriva a Lu con un tocco (§5.10 di LUC-185).
8. **Cosa vede il genitore:** solo **"ha giocato a …"** (§5.11 e §5.12 di LUC-185). Il gioco usa lo stesso contatore di oggi (`game:<id>`: uso arrotondato e partite finite) e **non aggiunge niente**: niente errori, niente aiuti usati, niente famiglie o livelli, niente tempi di risposta, niente confronti. Vale anche per "Per i grandi" sul telefono del bambino (diverso da quanto proposto nella scheda 5 di Aldo: niente "aiuti usati").
9. **Movimento:** ogni animazione ha una versione ferma con `prefers-reduced-motion` e con l'interruttore dell'app (GI6).
10. **Figure:** quelle tra parentesi sono descrizioni per Sofia; le emoji nei dati sono solo segnaposto. In **fascia B e C figure non infantili** (disegno pulito, niente occhioni né faccine sugli oggetti) e voce di Lu normale, non cantilenata (nota di Elena).
11. **Testo:** fascia A in STAMPATO MAIUSCOLO (come oggi), B e C in minuscolo. Font e spazi di "Lettere comode".

### 0.1 Audio con la voce di Lu (per tutti i giochi)

- Voce: Carlotta, ElevenLabs (`design/voce-lu-carlotta/voce.json`), stessi parametri. Gli audio si generano dalla sessione del Titolare (LUC-214), mai con chiavi nel repository.
- **Un file per frase intera** quando il segnaposto sta in mezzo alla frase o cambia la grammatica. Motivo: in italiano l'articolo cambia con il numero e la parola ("il 7" ma **"l'8"**, "l'11", "l'80", "lo 0,7"), e una frase montata a pezzi ha una cadenza strana che disturba chi fa fatica ad ascoltare.
- **Si possono suonare in fila** una frase fissa e una parola solo quando la parola sta **alla fine, dopo i due punti** ("Lo metto io. Ascolta con me:" + "gatto"). Per questo nelle consegne di questo documento il segnaposto è sempre in fondo, salvo quelle registrate per item.
- Nomi dei file: `gioco.<id>.<chiave>.mp3`, con le stesse chiavi di `testi/app.it.json` e dei dati in `testi/giochi.it.json`. Le chiavi sono indicate in ogni scheda.
- **Se un file manca**, l'app usa la voce del dispositivo come oggi. **Eccezione:** i suoni isolati di "Pesca il suono" (§2) non hanno ripiego; se il file manca, l'item non si usa.
- **Ascolto di controllo:** prima di entrare nell'app si ascoltano tutti i file di parole, suoni e numeri (chi ascolta e come: "Decisioni di Paolo dopo le revisioni", in fondo). Parole con l'accento sbagliato, doppie che non si sentono o suoni isolati poco chiari si rifanno o si tolgono.
- I testi in `testi/app.it.json` già presenti per i vecchi giochi proposti in LUC-5 (`gioco.orecchio.*`, `gioco.pezzetti.*`, `gioco.rana.*`) **non si usano più**: quei giochi sono sostituiti da quelli di questo documento (Orecchio fino → §1, Parole a pezzetti → §2, Salta la rana → §3). Si tolgono quando si aggiungono le chiavi nuove.

### 0.2 Id dei giochi

| Gioco | Id (`data-game`, `game:<id>`) |
|---|---|
| Completa la parola | `parola` |
| Pesca il suono | `suono` |
| Salta sulla linea | `linea` |
| Calcolo con i trucchi | `trucchi` |

---

## 1. Completa la parola (gioco unico di ortografia)

**Nome definitivo: "Completa la parola".** Ho valutato altri nomi più fantasiosi, ma questo è il migliore per chi ha un DSA: **dice esattamente cosa si fa**, non è infantile per la fascia C, non parla di errori e si riveste bene (nel giornale della Squadra Scintilla diventa "completa le parole del giornale" senza cambiare gioco). Unisce "Doppie" (LUC-185) e "Completa la parola" (Aldo, scheda 2) e **assorbe "Suoni difficili"** (#16 del §7 di LUC-185, che esce dal P2).

### 1.1 Obiettivo didattico

Allenare l'**ortografia italiana**: sentire e scrivere le doppie, scegliere la grafia giusta dei suoni che si scrivono con più lettere (gn, gl, sc, ch, gh, qu, cu, cqu) e usare h del verbo avere, apostrofo e accento. Base: le doppie e i digrammi sono gli errori più tipici della disortografia in italiano; la discriminazione uditiva viene prima della scrittura (spec LUC-5, G1). **È allenamento, non riabilitazione.**

Per chi: disortografia, dislessia (per noi; il bambino non vede etichette).

### 1.2 Regola fissa: mai una parola scritta male

- Si vede la parola **con un buco**, sempre della stessa larghezza qualunque sia il pezzo (la larghezza non deve suggerire T o TT): `GA▢O`.
- Il pezzo scelto **non entra mai nel buco se non è quello giusto**: torna al suo posto (fermo con il movimento ridotto) e il buco resta vuoto. **Sullo schermo non compare mai una parola o una frase scritta male**, nemmeno per un attimo, nemmeno nel riepilogo.
- I pezzi da scegliere sono pezzi (T / TT, GN / NI, ho / o). Le coppie di **parole vere** (pala / palla, pesce / pesche, lago / l'ago) vanno bene: si scrive solo quella giusta per la figura.
- Lu legge sempre e solo la **parola giusta**. Gli aiuti a voce non pronunciano mai la forma sbagliata.

### 1.3 Come si gioca

1. Compaiono la figura e la parola con il buco. Lu legge la parola intera (o la frase intera).
2. Sotto ci sono **2 pezzi** (3 solo per cqu / qu / cu), grandi, in ordine che cambia a ogni prova.
3. Il bambino tocca un pezzo (o lo trascina; il tocco basta sempre).
4. Giusto: il pezzo entra, è **sottolineato** e Lu rilegge la parola intera. Si passa alla prova dopo.
5. Non giusto: il pezzo torna giù e parte lo scalino di aiuto (§1.6).

**Una famiglia per partita** (come proponevo per Suoni difficili): mescolare doppie, gn e accenti nella stessa partita confonde. Lu propone la famiglia dopo; il bambino può scegliere dalla lista. In "Per i grandi" l'adulto può **fissare una famiglia** (per esempio quella che si fa a scuola in quella settimana).

### 1.4 Fasce e famiglie

Ho scelto una via di mezzo tra la proposta di Aldo (A doppie, B suoni difficili, C h/apostrofo/accenti) e la mia (doppie in B e C). **Le doppie restano in tutte le fasce**, perché nella disortografia sono l'errore che dura di più, fino alla secondaria; ma in ogni fascia cambiano le parole.

| Fascia | Famiglie | Perché |
|---|---|---|
| **A** (6–7) | **D1** doppie in parole corte · **D2** doppie in parole più lunghe | In prima e seconda si imparano le doppie; lettere maiuscole e parole che si possono disegnare. gn, gl, sc in A sono ancora nel "Treno delle sillabe" |
| **B** (8–9) | **D2** (ripasso) · **S1** gn, gl, sc · **S2** ch, gh, qu, cu | In terza e quarta i suoni difficili sono il cuore dei dettati |
| **C** (10–11) | **D3** doppie "da grandi" · **S3** cqu e parole insidiose · **H** h del verbo avere · **AP** apostrofo e c'è · **AC** accenti | h, apostrofo e accento si spiegano in seconda ma si sbagliano fino alla quinta; in C servono parole e frasi non "da piccoli" |

Le famiglie della fascia prima restano come **Ripasso** (§0, punto 6). In fascia A le famiglie della B e della C **non si vedono** (nascoste vuol dire assenti, §5.8 di LUC-185).

Circa **1 item su 3 ha la risposta "semplice"** (una sola consonante, nessuna h, nessun accento): il bambino deve imparare anche quando **non** si raddoppia.

### 1.5 Consegne (chiavi `gioco.parola.*`)

| Chiave | Testo | Parole |
|---|---|---|
| `nome` | Completa la parola | 3 |
| `descrizione` | Ascolta e scegli il pezzo che manca. | 6 |
| `consegna` | Ascolta la parola e scegli il pezzo che manca. | 9 |
| `consegna.frase` | Ascolta la frase e scegli la parola che manca. | 9 |
| `giusto.1` | Sì! Ascolta: {parola}. | 3 + parola |
| `giusto.2` | Ci sei: {parola}. | 2 + parola |
| `aiuto2` | Guarda: il pezzo giusto si accende. | 6 |
| `aiuto3` | Lo metto io. Ascolta con me: {parola}. | 6 + parola |
| `fine` | Parole complete! Accendi la lucciola. | 5 |
| `famiglia.D` / `S` / `H` / `AP` / `AC` | Doppie · Suoni difficili · L'h di avere · Apostrofo · Accenti | — |

**Scalino 1 per famiglia** (`aiuto1.<famiglia>`), sempre con l'audio della parola detta piano:

| Famiglia | Testo | Note |
|---|---|---|
| D | C'è un suono lungo? Ascolta piano: {parola_piano} | La doppia si sente **allungata** ("gat··to") |
| S | Quale suono senti? Ascolta piano: {parola_piano} | Il suono difficile un po' più lungo |
| H | Trucco: se puoi dire «avevo» o «aveva», serve la h. | Il trucco della scuola: cambiare il tempo del verbo. 10 parole (PA9, decisione LUC-253) |
| AP (un/un') | Trucco: se puoi dire «una», ci vuole l'apostrofo. | per «un'ape» si può dire «una»; per «un orso» no |
| AP (c'è/ce) | Trucco: c'è vuol dire «ci è». | |
| AP (l'/l) | Guarda la figura: è una cosa o due parole? | lago / l'ago |
| AC (è/e) | Trucco: se puoi dire «era», ci vuole l'accento. | Il cielo è blu → era blu |
| AC (finale) | Ascolta dove batte la voce: alla fine? | città, caffè |

### 1.6 Aiuti a 3 scalini

1. **Lu scandisce piano** (famiglie D e S) o **dice il trucco** (H, AP, AC: l'h non si sente, quindi scandire non serve).
2. **Il pezzo giusto si accende.**
3. **Lu lo mette lei**, rilegge la parola e si va avanti.

Il 🔊 **Riascolta** (parola o frase a velocità normale) è sempre disponibile e non è uno scalino.

### 1.7 Gioco neutro, da rivestire (fase 2)

Il motore non sa nulla di temi. I dati di ogni item sono:

```json
{"id":"D1-07","fam":"D","liv":1,"parola":"gatto","buco":[2,4],"pezzi":["tt","t"],"fig":"gatto","coppia":null}
```

- `buco` = posizione delle lettere coperte; `pezzi[0]` è sempre quello giusto (l'ordine sullo schermo si mescola).
- `coppia` = l'altra parola vera della coppia minima, se c'è (`"pala"` per `"palla"`).
- Per le frasi: `"frase":"Io ▢ un cane."`, `"pezzi":["ho","o"]`.
- Un **tema** (per esempio la tappa "giornale" della Squadra Scintilla) cambia solo sfondo, cornice, frase di apertura e quali item si pescano (per famiglia e per id). **Gli item restano quelli approvati.** Una parola a tema nuova (titoli di giornale, ecc.) si aggiunge solo dopo il mio ok.
- I testi delle frasi non nominano mai il DSA e non hanno il bambino o un compagno come "chi sbaglia".

### 1.8 Item

Formato: **parola mostrata** → pezzo giusto / altro pezzo · figura. In fascia A le parole si vedono in maiuscolo.

#### D1 — doppie in parole corte (fascia A)

| # | Parola | Mostrata | Pezzi | Figura | Coppia |
|---|---|---|---|---|---|
| 1 | palla | PA▢A | LL / L | palla | pala |
| 2 | pala | PA▢A | L / LL | pala da giardino | palla |
| 3 | notte | NO▢E | TT / T | luna e stelle sopra una casa | note |
| 4 | note | NO▢E | T / TT | note musicali | notte |
| 5 | torri | TO▢I | RR / R | due torri di un castello | tori |
| 6 | tori | TO▢I | R / RR | due tori in un prato | torri |
| 7 | gatto | GA▢O | TT / T | gatto | — |
| 8 | gallo | GA▢O | LL / L | gallo | — |
| 9 | latte | LA▢E | TT / T | bicchiere di latte | — |
| 10 | tazza | TA▢A | ZZ / Z | tazza | — |
| 11 | sasso | SA▢O | SS / S | sasso | — |
| 12 | penna | PE▢A | NN / N | penna | — |
| 13 | mucca | MU▢A | CC / C | mucca | — |
| 14 | mela | ME▢A | L / LL | mela | — |
| 15 | luna | LU▢A | N / NN | luna | — |
| 16 | cane | CA▢E | N / NN | cane | — |
| 17 | topo | TO▢O | P / PP | topo | — |
| 18 | rosa | RO▢A | S / SS | rosa (fiore) | — |

#### D2 — doppie in parole più lunghe (fascia A; ripasso in B)

| # | Parola | Mostrata | Pezzi | Figura |
|---|---|---|---|---|
| 1 | cavallo | CAVA▢O | LL / L | cavallo |
| 2 | cappello | CA▢ELLO | PP / P | cappello |
| 3 | ombrello | OMBRE▢O | LL / L | ombrello |
| 4 | farfalla | FARFA▢A | LL / L | farfalla |
| 5 | pallone | PA▢ONE | LL / L | pallone |
| 6 | bottone | BO▢ONE | TT / T | bottone |
| 7 | gallina | GA▢INA | LL / L | gallina |
| 8 | cammello | CA▢ELLO | MM / M | cammello |
| 9 | occhiali | O▢HIALI | CC / C | occhiali |
| 10 | pattini | PA▢INI | TT / T | pattini |
| 11 | patata | PA▢ATA | T / TT | patata |
| 12 | matita | MA▢ITA | T / TT | matita |
| 13 | gelato | GE▢ATO | L / LL | gelato |
| 14 | carota | CA▢OTA | R / RR | carota |
| 15 | finestra | FI▢ESTRA | N / NN | finestra |

#### D3 — doppie "da grandi" (fascia C)

| # | Parola | Mostrata | Pezzi | Figura | Note |
|---|---|---|---|---|---|
| 1 | cappello | ca▢ello | pp / p | cappello | coppia con capello |
| 2 | capello | ca▢ello | p / pp | un capello lungo su un pettine | coppia con cappello |
| 3 | bottiglia | bo▢iglia | tt / t | bottiglia | |
| 4 | mozzarella | mo▢arella | zz / z | mozzarella | |
| 5 | spazzolino | spa▢olino | zz / z | spazzolino | |
| 6 | pappagallo | pappaga▢o | ll / l | pappagallo | |
| 7 | coccodrillo | coccodri▢o | ll / l | coccodrillo | |
| 8 | ippopotamo | i▢opotamo | pp / p | ippopotamo | |
| 9 | scoiattolo | scoia▢olo | tt / t | scoiattolo | |
| 10 | accappatoio | acca▢atoio | pp / p | accappatoio | |
| 11 | giraffa | gira▢a | ff / f | giraffa | |
| 12 | elefante | ele▢ante | f / ff | elefante | |
| 13 | galassia | gala▢ia | ss / s | galassia | |
| 14 | piramide | pi▢amide | r / rr | piramide | |
| 15 | stazione | sta▢ione | z / zz | stazione dei treni | trucco: prima di -ione la z è una sola |
| 16 | lezione | le▢ione | z / zz | lavagna con un'aula | stesso trucco |
| 17 | pozione | po▢ione | z / zz | ampolla con liquido colorato | stesso trucco |

Per D3 lo scalino 1 delle righe 15–17 diventa: "Trucco: prima di -ione la z è una sola." (`aiuto1.D.zione`, 9 parole).

#### S1 — gn, gl, sc (fascia B)

| # | Parola | Mostrata | Pezzi | Figura |
|---|---|---|---|---|
| 1 | ragno | ra▢o | gn / ni | ragno |
| 2 | cigno | ci▢o | gn / ni | cigno |
| 3 | legno | le▢o | gn / ni | ceppo di legno |
| 4 | lavagna | lava▢a | gn / ni | lavagna |
| 5 | castagna | casta▢a | gn / ni | castagna |
| 6 | montagna | monta▢a | gn / ni | montagna |
| 7 | foglia | fo▢a | gli / li | foglia |
| 8 | coniglio | coni▢o | gli / li | coniglio |
| 9 | bottiglia | botti▢a | gli / li | bottiglia |
| 10 | aglio | a▢o | gli / li | testa d'aglio |
| 11 | olio | o▢o | li / gli | bottiglia d'olio |
| 12 | Italia | Ita▢a | li / gli | cartina dell'Italia |
| 13 | pesce | pe▢e | sc / sch | pesce (coppia con pesche) |
| 14 | pesche | pe▢e | sch / sc | due pesche (coppia con pesce) |
| 15 | sciarpa | ▢iarpa | sc / s | sciarpa |
| 16 | piscina | pi▢ina | sc / s | piscina |
| 17 | cuscino | cu▢ino | sc / s | cuscino |
| 18 | maschera | ma▢era | sch / sc | maschera di carnevale |

#### S2 — ch, gh, qu, cu (fascia B)

| # | Parola | Mostrata | Pezzi | Figura |
|---|---|---|---|---|
| 1 | chiave | ▢iave | ch / c | chiave |
| 2 | chitarra | ▢itarra | ch / c | chitarra |
| 3 | forchetta | for▢etta | ch / c | forchetta |
| 4 | lumache | luma▢e | ch / c | due lumache |
| 5 | cipolla | ▢ipolla | c / ch | cipolla |
| 6 | ciliegia | ▢iliegia | c / ch | ciliegia |
| 7 | funghi | fun▢i | gh / g | funghi |
| 8 | spaghetti | spa▢etti | gh / g | piatto di spaghetti |
| 9 | ghianda | ▢ianda | gh / g | ghianda |
| 10 | gelato | ▢elato | g / gh | gelato |
| 11 | giraffa | ▢iraffa | g / gh | giraffa |
| 12 | quadro | ▢adro | qu / cu | quadro |
| 13 | quaderno | ▢aderno | qu / cu | quaderno |
| 14 | squalo | s▢alo | qu / cu | squalo |
| 15 | cuore | ▢ore | cu / qu | cuore |
| 16 | cuoco | ▢oco | cu / qu | cuoco |
| 17 | scuola | s▢ola | cu / qu | scuola |

#### S3 — cqu e parole insidiose (fascia C)

| # | Parola | Mostrata | Pezzi | Figura |
|---|---|---|---|---|
| 1 | acqua | a▢a | cqu / qu / cu | bicchiere d'acqua |
| 2 | acquario | a▢ario | cqu / qu / cu | acquario |
| 3 | subacqueo | suba▢eo | cqu / qu / cu | subacqueo |
| 4 | aquilone | a▢ilone | qu / cqu / cu | aquilone |
| 5 | aquila | a▢ila | qu / cqu / cu | aquila |
| 6 | geranio | gera▢o | ni / gn | vaso di gerani |
| 7 | olio | o▢o | li / gli | bottiglia d'olio |
| 8 | scienziata | ▢ienziata | sc / s | scienziata al microscopio |
| 9 | ascensore | a▢ensore | sc / s | ascensore |
| 10 | maschera | ma▢era | sch / sc | maschera di carnevale |
| 11 | conchiglia | con▢iglia | ch / c | conchiglia |
| 12 | cuoio | ▢oio | cu / qu | borsa di cuoio |
| 13 | squadra | s▢adra | qu / cu | squadra con le maglie uguali |
| 14 | ingegnere | inge▢ere | gn / ni | ingegnere con il casco |
| 15 | medaglia | meda▢a | gli / li | medaglia |

Per S3 lo scalino 1 di "acqua, acquario, subacqueo" è: "Trucco: la famiglia di acqua vuole cqu." (`aiuto1.S.cqu`, 7 parole); per "aquilone, aquila": "Aquila e aquilone sono diversi: solo qu." (`aiuto1.S.aquila`, 7 parole).

#### H — h del verbo avere (fascia C)

La frase si vede intera con il buco; Lu legge la frase giusta. Figura facoltativa (scena semplice).

| # | Frase mostrata | Pezzi |
|---|---|---|
| 1 | Io ▢ un cane. | ho / o |
| 2 | Vuoi la pizza ▢ la pasta? | o / ho |
| 3 | Lu ▢ una luce gialla. | ha / a |
| 4 | Vado ▢ scuola a piedi. | a / ha |
| 5 | I gatti ▢ fame. | hanno / anno |
| 6 | Un ▢ ha dodici mesi. | anno / hanno |
| 7 | ▢ freddo? | Hai / Ai |
| 8 | Do il latte ▢ gatti. | ai / hai |
| 9 | Tu ▢ una bici nuova. | hai / ai |
| 10 | La maestra ▢ un libro sui pianeti. | ha / a |
| 11 | Domani ▢ la gita. | ho / o |
| 12 | Penso ▢ te. | a / ha |

#### AP — apostrofo e c'è (fascia C)

| # | Mostrata | Pezzi | Figura / nota |
|---|---|---|---|
| 1 | ▢ape vola sul fiore. | Un' / Un | ape |
| 2 | Nel bosco c'è ▢ orso. | un / un' | orso |
| 3 | Mangio ▢arancia. | un' / un | arancia |
| 4 | Ho disegnato ▢ albero. | un / un' | albero |
| 5 | ▢amica mi aspetta. | Un' / Un | due bambine che si salutano |
| 6 | Oggi ▢ il sole. | c'è / ce | sole |
| 7 | ▢ l'ho fatta! | Ce / C'è | bambino in cima a una salita |
| 8 | Nel cielo ▢ un aereo. | c'è / ce | aereo |
| 9 | ▢ago | l' / l | ago e filo (coppia con lago) |
| 10 | ▢ago | l / l' | lago (coppia con l'ago) |

Nella riga 9 e 10 la parola si scrive in minuscolo e il pezzo "l" senza apostrofo forma "lago": due parole vere. Il bambino capisce quale con la figura e con Lu ("l'ago, per cucire" / "il lago").

#### AC — accenti (fascia C)

| # | Mostrata | Pezzi | Figura / nota |
|---|---|---|---|
| 1 | Il cielo ▢ blu. | è / e | |
| 2 | Pane ▢ latte. | e / è | |
| 3 | Lu ▢ una lucciola. | è / e | |
| 4 | Il mare ▢ calmo. | è / e | |
| 5 | Cane ▢ gatto. | e / è | |
| 6 | citt▢ | à / a | città |
| 7 | caff▢ | è / e | tazzina di caffè |
| 8 | colibr▢ | ì / i | colibrì |
| 9 | venerd▢ | ì / i | calendario con venerdì |
| 10 | Bevo un t▢ caldo. | è / e | tazza di tè |
| 11 | Il gatto è l▢, sul muro. | à / a | |
| 12 | Rispondo di s▢. | ì / i | |

### 1.9 Audio da registrare (Completa la parola)

| Cosa | Quanti | Chiave |
|---|---|---|
| Consegne, giusto, aiuti, fine, nomi delle famiglie (§1.5) | 14 | `gioco.parola.<chiave>` |
| Scalino 1 per famiglia e trucchi (§1.5, §1.8) | 11 | `gioco.parola.aiuto1.<famiglia>[.<trucco>]` |
| **Parola normale**, una per parola di D e S (le parole ripetute tra famiglie una volta sola) | circa 95 | `gioco.parola.w.<parola>` |
| **Parola detta piano** (doppia allungata o suono difficile più lungo) | circa 95 | `gioco.parola.piano.<parola>` |
| **Frase intera giusta** H, AP, AC | 34 | `gioco.parola.f.<id>` |
| Frasi di aiuto 3 con la parola ("Lo metto io. Ascolta con me: gatto.") | **non si registrano**: si suonano in fila `aiuto3` + `w.<parola>` (qui la pausa tra i due pezzi va bene) | |

Note per chi genera gli audio:
- "Parola piano": testo per ElevenLabs con la doppia separata ("gat... to", "pal... la"); per i suoni difficili la sillaba intera ("ra... gno", "pe... sce"). Controllo a orecchio che "pala" e "palla", "note" e "notte" si distinguano bene anche a velocità normale.
- "lago" e "l'ago" si registrano dentro una frase breve ("il lago", "l'ago per cucire"), perché da soli suonano uguali.
- Frasi H/AP/AC: tono normale, nessuna enfasi sulla parola del buco (altrimenti è un suggerimento).

### 1.10 Criteri di accettazione

- [ ] **PA1.** In nessun momento lo schermo mostra una parola o una frase scritta male: un pezzo non giusto non entra mai nel buco (prova: scegliere sempre il pezzo sbagliato per una partita intera e controllare ogni schermata, anche con il movimento ridotto).
- [ ] **PA2.** Il buco ha la stessa larghezza per tutti i pezzi dello stesso item.
- [ ] **PA3.** Una partita ha 5/6/8 prove (A/B/C), tutte della stessa famiglia; circa 1 item su 3 ha la risposta "semplice".
- [ ] **PA4.** Fascia A vede solo D1 e D2; B vede D2, S1, S2; C vede D3, S3, H, AP, AC; le famiglie delle fasce prima sono in "Ripasso". Nessuna famiglia nascosta compare grigia o con un lucchetto.
- [ ] **PA5.** Aiuti nell'ordine di §1.6; dopo lo scalino 3 si passa alla prova dopo senza nessun segno di errore.
- [ ] **PA6.** Item, figure e pezzi sono **solo** quelli di §1.8 (GI4). Lu legge solo parole e frasi giuste.
- [ ] **PA7.** Il motore accetta un tema (sfondo, cornice, frase d'apertura, selezione di item) senza cambiare gli item.
- [ ] **PA8.** Il genitore vede solo "ha giocato a Completa la parola" (§0, punto 8).
- [ ] **PA9.** Consegne ≤ 12 parole, aiuti ≤ 10, tutte ascoltabili; regole GI1–GI6 rispettate.

### 1.11 Selezione per il primo prototipo (LUC-231)

> **Lista buona: questa (decisione LUC-240).** È l'unica lista del prototipo. Il file `dati/completa-la-parola-prova.json` (LUC-234) è **tolto**: aveva parole fuori da §1.8 (torre, piazza, tetto, mappa, lettera, foglio), aiuti più lunghi di 10 parole, un aiuto che fa dire una frase senza senso («va aveva casa») e un trucco diverso da §1.5 per è/e. Anche gli item provvisori di Matteo in `testi/giochi.it.json` → `ortografia` si sostituiscono con questi 18. Gli aiuti sono quelli di §1.5 (scalino 1 per famiglia), non frasi scritte per item.

Sottoinsieme degli item di §1.8, già approvato, per il prototipo di Matteo: 6 per fascia, una partita per fascia. Divisione chiesta da Chiara: A doppie, B suoni difficili, C h, apostrofo e accenti (nella versione completa B e C hanno anche le doppie, §1.4). `pezzi[0]` è il giusto; `buco` è [inizio, fine) sulle lettere di `parola`; in fascia A si mostra in maiuscolo.

```json
{
  "a": [
    {"id":"D1-01","parola":"palla","buco":[2,4],"pezzi":["ll","l"],"fig":"palla","emoji":"⚽"},
    {"id":"D1-07","parola":"gatto","buco":[2,4],"pezzi":["tt","t"],"fig":"gatto","emoji":"🐱"},
    {"id":"D1-14","parola":"mela","buco":[2,3],"pezzi":["l","ll"],"fig":"mela","emoji":"🍎"},
    {"id":"D1-10","parola":"tazza","buco":[2,4],"pezzi":["zz","z"],"fig":"tazza","emoji":"☕"},
    {"id":"D1-15","parola":"luna","buco":[2,3],"pezzi":["n","nn"],"fig":"luna","emoji":"🌙"},
    {"id":"D2-01","parola":"cavallo","buco":[4,6],"pezzi":["ll","l"],"fig":"cavallo","emoji":"🐴"}
  ],
  "b": [
    {"id":"S1-01","parola":"ragno","buco":[2,4],"pezzi":["gn","ni"],"fig":"ragno","emoji":"🕷️"},
    {"id":"S1-07","parola":"foglia","buco":[2,5],"pezzi":["gli","li"],"fig":"foglia","emoji":"🍃"},
    {"id":"S1-13","parola":"pesce","buco":[2,4],"pezzi":["sc","sch"],"fig":"pesce","emoji":"🐟"},
    {"id":"S2-01","parola":"chiave","buco":[0,2],"pezzi":["ch","c"],"fig":"chiave","emoji":"🔑"},
    {"id":"S2-07","parola":"funghi","buco":[3,5],"pezzi":["gh","g"],"fig":"funghi","emoji":"🍄"},
    {"id":"S2-05","parola":"cipolla","buco":[0,1],"pezzi":["c","ch"],"fig":"cipolla","emoji":"🧅"}
  ],
  "c": [
    {"id":"H-01","frase":"Io ▢ un cane.","pezzi":["ho","o"],"fig":"bambino con un cane","emoji":"🐕"},
    {"id":"H-04","frase":"Vado ▢ scuola a piedi.","pezzi":["a","ha"],"fig":"zaino","emoji":"🎒"},
    {"id":"H-05","frase":"I gatti ▢ fame.","pezzi":["hanno","anno"],"fig":"due gatti con le ciotole","emoji":"🐈"},
    {"id":"AP-01","frase":"▢ape vola sul fiore.","pezzi":["Un'","Un"],"fig":"ape","emoji":"🐝"},
    {"id":"AP-06","frase":"Oggi ▢ il sole.","pezzi":["c'è","ce"],"fig":"sole","emoji":"☀️"},
    {"id":"AC-06","parola":"città","buco":[4,5],"pezzi":["à","a"],"fig":"città","emoji":"🏙️"}
  ]
}
```

Per il prototipo bastano le regole di §1.2 (un pezzo non giusto non entra mai nel buco; buco della stessa larghezza per tutti i pezzi), le consegne di §1.5 e gli aiuti di §1.6. Lu legge sempre la parola o la frase **giusta** (voce del dispositivo va bene per il prototipo). Nelle frasi di C la parola di `pezzi[0]` va scritta così com'è, con maiuscola e apostrofo.

---

## 2. Pesca il suono

### 2.1 Obiettivo didattico

Allenare la **consapevolezza fonologica**: unire i pezzi di una parola (fusione), trovare il primo suono, contare i suoni (segmentazione) e cambiarne uno. È la base della lettura e della scrittura; gli allenamenti fonologici sono tra quelli con più prove (Galuschka e colleghi, 2014). **Si gioca solo con l'udito e le figure: nessuna lettera da leggere**, quindi va bene anche per chi non legge ancora bene.

Per chi: dislessia, disortografia. Fasce **A e B** (in C si vede solo come Ripasso, se il bambino lo sceglie).

### 2.2 Come si gioca

Lu dice qualcosa (una parola a pezzi, una parola intera, una domanda). Compaiono **3 figure** (o 3 carte con 3, 4, 5 pallini per contare). Il bambino tocca. Giusto: la figura si illumina e Lu dice la parola intera. Il "pesca" è nell'aspetto: in fascia A le figure galleggiano su un laghetto e Lu le "pesca" con la luce; **in fascia B carte semplici su sfondo neutro**, nessun laghetto, voce normale (nota di Elena).

**Suoni isolati:** si usano soprattutto parole che cominciano con suoni che si possono **allungare** (s, m, n, l, r, f, v): sono più facili da sentire per il bambino e da dire bene per la voce sintetica. I suoni "a scoppio" (p, t, c, b, d, g) si usano poco e solo dove l'audio è chiaro all'ascolto di controllo.

### 2.3 Fasce e livelli

| Livello | Fascia | Cosa fa Lu | Cosa fa il bambino |
|---|---|---|---|
| **A1 · Pezzi grandi** | A | dice la parola a sillabe: "ca … ne" | tocca la figura |
| **A2 · Primo suono** | A | "Tocca la figura che comincia come sole." | tocca la figura |
| **A3 · Suono per suono** | A | dice la parola suono per suono: "s … o … l … e" | tocca la figura |
| **B1 · Suono per suono, parole lunghe** | B | "t … r … e … n … o" | tocca la figura |
| **B2 · Quanti suoni?** | B | dice una parola | tocca la carta con 3, 4 o 5 pallini |
| **B3 · Cambia un suono** | B | "Cambia p con c in pane." | tocca la figura della parola nuova |

### 2.4 Consegne (chiavi `gioco.suono.*`)

| Chiave | Testo | Parole |
|---|---|---|
| `nome` | Pesca il suono | 3 |
| `descrizione` | Ascolta i suoni e trova la parola. | 7 |
| `consegna.sillabe` | Ascolta i pezzi e tocca la figura giusta. | 8 |
| `consegna.primo` | Tocca la figura che comincia come {parola}. | 7 + parola (per item) |
| `consegna.suoni` | Ascolta suono per suono e tocca la figura. | 8 |
| `consegna.conta` | Quanti suoni senti in {parola}? | 5 + parola (per item) |
| `consegna.cambia` | Cambia {a} con {b} in {parola}. Cosa senti? | per item, ≤ 10 |
| `giusto.1` | Sì! Era {parola}. | 2 + parola |
| `aiuto1` | Ascolta di nuovo, più piano. | 5 |
| `aiuto1.conta` | Ascolta: ogni suono accende un pallino. | 7 |
| `aiuto2` | Guarda: la figura giusta si accende. | 6 |
| `aiuto3` | Ascolta con me: {parola}, {suoni}. | 4 + parola e suoni (A1, A3, B1, B2) |
| `aiuto3` in A2 | Ascolta con me: {modello}, {parola}. Cominciano uguali. | 8 (es. «Ascolta con me: sole, sedia. Cominciano uguali.») |
| `aiuto3.uguali` | Cominciano uguali. | 2 (solo A2, dopo le due parole) |
| `aiuto3` in B3 | Ascolta con me: {parola}, {nuova}. | 5 (es. «Ascolta con me: pane, cane.») |
| `fine` | Che orecchio! Accendi la lucciola. | 5 |

### 2.5 Aiuti a 3 scalini

1. Lu ridice più piano (B2: Lu ridice e **un pallino si accende a ogni suono**, senza contarli ad alta voce).
2. La figura (o la carta) giusta si accende.
3. Lu dice la parola intera e poi i suoni uno alla volta, la figura giusta si illumina, si va avanti.
   - **A2:** non ci sono suoni isolati. Lu dice il modello e la parola giusta, poi «Cominciano uguali.»: il bambino sente le due parole vicine e Lu nomina il confronto (decisione LUC-253).
   - **B3:** Lu dice la parola di partenza e la parola nuova («pane, cane»), **non** i suoni uno alla volta. Il compito è sentire *quale* suono cambia: due parole vicine lo fanno sentire meglio di cinque suoni in fila, e si evitano le doppie (tetto, letto, botte), che suono per suono confondono come in B2 (decisione LUC-253).

**B2, scalino 1: quando si accendono i pallini.** Ogni pallino si accende **insieme al suono** che rappresenta, non a tempo fisso: un pallino che arriva prima o dopo il suono insegna a contare male. Nei dati di ogni file `fon.<parola>` di B2 c'è l'elenco dei momenti di inizio dei suoni (in ms), preso da ElevenLabs (risposta con i tempi dei caratteri) o misurato a mano. Finché un file non ha i suoi tempi, il pallino k si accende a k × (durata del file ÷ numero dei suoni), non a 0,75 s fissi. Alla fine dell'audio i pallini accesi sono **sempre** quanti sono i suoni. All'ascolto di controllo (LUC-243) chi ascolta segna anche «i pallini vanno con i suoni: sì / no»; un «no» si corregge nei tempi, non si toglie l'item (decisione LUC-253).

### 2.6 Item

Prima figura = giusta. Le altre due: una con lo **stesso inizio** (per far ascoltare tutta la parola) e una diversa. **In fascia A le figure sbagliate non hanno mai un primo suono "gemello"** (f/v, t/d, p/b, c/g); in B sì, ma solo in B1.

**A1 · Pezzi grandi** (Lu dice le sillabe)

| # | Lu dice | Figure |
|---|---|---|
| 1 | ca … ne | cane · casa · nave |
| 2 | lu … na | luna · lupo · pane |
| 3 | me … la | mela · mare · vela |
| 4 | to … po | topo · torta · lupo |
| 5 | so … le | sole · sedia · mela |
| 6 | ra … na | rana · rosa · lana |
| 7 | va … so | vaso · vela · naso |
| 8 | pe … ra | pera · pane · mela |
| 9 | gat … to | gatto · gallo · tetto |
| 10 | fa … ta | fata · foca · patata |
| 11 | far … fal … la | farfalla · formica · palla |
| 12 | pal … lo … ne | pallone · palla · limone |
| 13 | pa … ta … ta | patata · pane · fata |
| 14 | na … ve | nave · naso · luna |

**A2 · Primo suono** ("Tocca la figura che comincia come …")

| # | Modello | Figure |
|---|---|---|
| 1 | sole | sedia · luna · mela |
| 2 | mela | mano · rana · vaso |
| 3 | luna | lupo · nave · sole |
| 4 | nave | naso · mela · fata |
| 5 | rana | rosa · lana · topo |
| 6 | fata | foca · luna · nave |
| 7 | vaso | vela · casa · luna |
| 8 | sedia | sale · mano · rana |
| 9 | mare | mucca · sole · nave |
| 10 | lana | limone · rosa · mela |

Nota sulla riga 5: "lana" fa rima con "rana" e serve proprio a questo (ascoltare l'inizio, non la fine). Riga 8: "sale" con figura di una saliera, riconoscibile.

**A3 · Suono per suono** (parole di 3–4 suoni)

| # | Lu dice | Figure |
|---|---|---|
| 1 | s … o … l … e | sole · sedia · luna |
| 2 | l … u … n … a | luna · lupo · naso |
| 3 | m … e … l … a | mela · mare · mano |
| 4 | n … a … v … e | nave · naso · mela |
| 5 | r … a … n … a | rana · rosa · lana |
| 6 | n … a … s … o | naso · nave · vaso |
| 7 | v … a … s … o | vaso · vela · naso |
| 8 | f … a … t … a | fata · foca · rana |
| 9 | m … a … r … e | mare · mano · pane |
| 10 | a … p … e | ape · uva · oca |
| 11 | u … v … a | uva · ape · luna |
| 12 | o … c … a | oca · ape · uva |
| 13 | l … u … p … o | lupo · luna · topo |

**B1 · Suono per suono, parole lunghe** (5–6 suoni, gruppi di consonanti)

| # | Lu dice | Figure |
|---|---|---|
| 1 | t … r … e … n … o | treno · trono · tetto |
| 2 | t … r … o … m … b … a | tromba · torta · gamba |
| 3 | b … r … u … c … o | bruco · barca · ruota |
| 4 | p … a … n … d … a | panda · pane · tenda |
| 5 | f … i … o … r … e | fiore · fiamma · cuore |
| 6 | v … o … l … p … e | volpe · vela · polpo |
| 7 | p … o … l … p … o | polpo · volpe · pollo |
| 8 | d … r … a … g … o | drago · ragno · trono |
| 9 | s … p … a … d … a | spada · spugna · pala |
| 10 | c … a … s … c … o | casco · cesto · mosca |
| 11 | f … l … a … u … t … o | flauto · foca · lupo |
| 12 | s … c … a … r … p … a | scarpa · scala · sciarpa |

Qui le coppie "gemelle" ci sono apposta (volpe/polpo, drago/trono).

**Figure a rischio (decisione LUC-240, dopo la nota di Sofia).** Qui la figura *è* la risposta. Ho tolto **subito** le parole che un bambino rischia di chiamare in un altro modo: *prato* (erba), *palma* (albero), *freno* (bici), *strada* come risposte giuste, e *bosco, fiume, fieno, spago, tasca, lama* come figure sbagliate. Al loro posto parole che un bambino di 8–9 anni nomina da solo: *tromba, panda, flauto, scarpa* (giuste) e *torta, gamba, ruota, tenda, fiamma, cuore, spugna, mosca, foca, lupo, scala, sciarpa*. Le figure sbagliate tengono la regola di §2.6 (una con lo stesso inizio, una diversa; *cuore/fiore* e *panda/tenda* fanno anche rima, apposta: si ascolta l'inizio).

**Prova delle figure (Sofia, prima di disegnarle tutte).** Si provano le figure giuste di A1, A3, B1 e quelle di A2 e B3 che Sofia segna come incerte (per esempio *sale* = saliera, *botte*, *lana* = gomitolo). Come si fa: un adulto dice la parola intera e il bambino indica la figura tra le 3 dell'item (è proprio quello che fa nel gioco dopo aver unito i suoni). **Passa** se almeno 3 bambini su 4 la indicano subito; se la prova si fa solo con adulti (Paolo, Elena), passa se la indicano tutti senza esitare. **Se non passa:** prima Sofia ridisegna una volta; se ancora non passa, l'item si toglie e, in B1, entra una riserva:
- R1 · p … i … u … m … a → piuma · piede · puma
- R2 · t … i … g … r … e → tigre · topo · capra

Riserve e sostituzioni le approvo io (GI4); nessun'altra parola entra senza il mio ok.

**B2 · Quanti suoni?** (niente doppie e niente gn, gl, sc: in quelle parole contare i suoni confonde)

| # | Parola | Suoni | Carte |
|---|---|---|---|
| 1 | ape | 3 | 3 · 4 · 5 |
| 2 | uva | 3 | 3 · 4 · 5 |
| 3 | tre | 3 | 3 · 4 · 5 |
| 4 | blu | 3 | 3 · 4 · 5 |
| 5 | mare | 4 | 3 · 4 · 5 |
| 6 | sole | 4 | 3 · 4 · 5 |
| 7 | luna | 4 | 3 · 4 · 5 |
| 8 | nave | 4 | 3 · 4 · 5 |
| 9 | pane | 4 | 3 · 4 · 5 |
| 10 | treno | 5 | 3 · 4 · 5 |
| 11 | piano | 5 | 3 · 4 · 5 |
| 12 | fiore | 5 | 3 · 4 · 5 |
| 13 | lampo | 5 | 3 · 4 · 5 |
| 14 | mondo | 5 | 3 · 4 · 5 |
| 15 | sedia | 5 | 3 · 4 · 5 |

**B3 · Cambia un suono** (la parola nuova è sempre una parola vera con figura)

| # | Parola | Cambia | Nuova parola | Figure |
|---|---|---|---|---|
| 1 | pane | p → c | cane | cane · pane · casa |
| 2 | mela | m → v | vela | vela · mela · vaso |
| 3 | rana | r → l | lana | lana · rana · luna |
| 4 | naso | n → v | vaso | vaso · naso · nave |
| 5 | torta | t → p | porta | porta · torta · pera |
| 6 | letto | l → t | tetto | tetto · letto · torta |
| 7 | notte | n → b | botte | botte · notte · bocca |
| 8 | foto | f → m | moto | moto · foto · mano |
| 9 | cane | c → p | pane | pane · cane · pera |
| 10 | vela | v → m | mela | mela · vela · mare |
| 11 | porta | p → t | torta | torta · porta · tetto |
| 12 | tetto | t → l | letto | letto · tetto · lana |

### 2.7 Audio da registrare (Pesca il suono)

| Cosa | Quanti | Chiave |
|---|---|---|
| Frasi fisse (§2.4, con `aiuto3.uguali`) | 11 | `gioco.suono.<chiave>` |
| Parole a sillabe (A1) | 14 | `gioco.suono.sil.<parola>` |
| Parole suono per suono (A3, B1, B2) | 32 | `gioco.suono.fon.<parola>` |
| Consegne per item: "Tocca la figura che comincia come sole." (A2), "Quanti suoni senti in mare?" (B2), "Cambia p con c in pane. Cosa senti?" (B3) | 37 | `gioco.suono.c.<livello>.<n>` |
| Parole intere (tutte le figure, giuste e non, per "Sì! Era …" e per "tocca e ascolta" sulle figure) | circa 75 | `gioco.suono.w.<parola>` |

**Suono per suono per B2 (decisione LUC-253):** l'aiuto 1 e lo scalino 3 di B2 dicono la parola suono per suono, quindi ogni parola di B2 ha il suo `fon.<parola>`. 8 parole ci sono già (ape, uva, mare, sole, luna, nave da A3; treno, fiore da B1); **si aggiungono 7 file:** `fon.tre`, `fon.blu`, `fon.pane`, `fon.piano`, `fon.lampo`, `fon.mondo`, `fon.sedia`. Per «piano» i suoni sono 5 (p … i … a … n … o), come conta la scuola. Le 9 parole solo di B3 (cane, vela, lana, porta, tetto, botte, moto, torta, letto) **non** hanno `fon`: in B3 lo scalino 3 usa le due parole intere (§2.5). Gli item di B2 restano legati a SU3: senza ok all'ascolto del suo `fon`, l'item non compare.

Note per chi genera gli audio:
- Suoni separati da **pausa di circa 0,6 secondi**; i suoni che si allungano detti lunghi ("sss", "mmm"), quelli a scoppio **senza vocale dopo** ("p", non "pe"). Se ElevenLabs non li dice bene, si prova la sillaba spezzata più lenta; se non va ancora, **l'item si toglie** (§0.1).
- In B3 i suoni dentro la consegna si dicono come suoni ("cambia /p/ con /c/"), non con il nome della lettera ("pi", "ci").
- Toccare una figura fa sentire il suo nome solo **dopo** la risposta (prima darebbe la soluzione per esclusione nei livelli di fusione). In A2 e B3 invece il nome si può ascoltare prima: lì l'abilità è confrontare i suoni.

### 2.8 Criteri di accettazione

- [ ] **SU1.** Nessuna lettera o parola scritta da leggere sulle figure o sulle carte (A e B). I pallini di B2 non hanno numeri scritti accanto, ma il lettore di schermo li legge ("4 pallini").
- [ ] **SU2.** Livelli e item sono quelli di §2.3 e §2.6; in fascia A nessuna figura sbagliata ha un primo suono gemello della giusta.
- [ ] **SU3.** Ogni audio di suoni isolati è approvato da me all'ascolto; se manca, l'item non compare (niente voce del dispositivo per i suoni isolati).
- [ ] **SU4.** Fascia B: niente laghetto, figure non infantili, voce normale.
- [ ] **SU5.** Il nome della figura si sente prima della risposta solo in A2 e B3.
- [ ] **SU6.** Aiuti nell'ordine di §2.5; il genitore vede solo "ha giocato a Pesca il suono"; GI1–GI6 rispettati.

---

## 3. Salta sulla linea

### 3.1 Obiettivo didattico

Allenare il **senso del numero**: capire quanto è grande un numero e dove sta sulla linea. Base: i giochi sulla linea dei numeri migliorano la stima e il confronto dei numeri (Siegler e Ramani, 2008). Riusa la **Linea dei numeri** (strumento #3 del P1): stessa grafica di Sofia (navy, tacche delle decine più alte, numeri scritti ogni 10).

Per chi: discalculia. Fasce **A, B, C**.

### 3.2 Come si gioca

C'è una linea orizzontale con i numeri agli estremi. Lu dice "Dove sta il 7?". Il bambino sceglie un punto e **Lu salta lì** (una lucciola che fa un arco; ferma con il movimento ridotto).

- **In A1, B1, B2, C1** (tacche larghe o tolleranza ampia) il tocco fa saltare Lu subito.
- **In A2, C2, C3** (tacche fitte, una ogni 16 px a 360 px) il tocco mette un **segnaposto senza numero** sulla tacca più vicina; il bambino lo aggiusta con **‹ ›** da 44 px (una tacca per tocco; in C2 mezza tacca, cioè 0,05, così si arriva a 0,25 e 0,75) e conferma con **«Salta qui»**. Solo allora Lu salta. Così il bambino non "sbaglia per la mano" (nota di Sofia, decisione LUC-240).
- **Con la tastiera**, in tutti i livelli: le frecce muovono il segnaposto, Invio è «Salta qui».

Dopo il salto:
- **Dentro la tolleranza:** compare il **segno sul posto giusto**, sotto Lu, e "Ci sei!"; si passa alla prova dopo.
- **Fuori:** Lu resta dove l'ha portata il bambino, **nessun segno sul posto giusto**, nessun commento: parte lo scalino di aiuto e il bambino riprova sullo stesso numero. Lu non dice quanto è lontano (nessun numero di distanza, nessun "sbagliato"). Il segno sul posto giusto compare **solo** quando il bambino ci arriva o allo scalino 3 (G6 di Elena, decisione LUC-240): se ci fosse già, la nuova prova sarebbe solo copiare.

L'area da toccare è **tutta la striscia** della linea, alta almeno 64 px (72 nel disegno di Sofia); con le tacche, il tocco va alla tacca più vicina.

### 3.3 Fasce e livelli

| Livello | Fascia | Linea | Cosa si vede | Tolleranza |
|---|---|---|---|---|
| **A1** | A | 0–10 | tutte le tacche; scritti solo 0 e 10 | tacca esatta |
| **A2** | A | 0–20 | tutte le tacche; scritti 0, 10, 20 | tacca esatta |
| **B1** | B | 0–100 | solo 0 e 100 | ± 10 |
| **B2** | B | 0–100 | solo 0 e 100 | ± 5 |
| **C1** | C | 0–1000 | solo 0 e 1000 | ± 60 |
| **C2** | C | 0–1 | tacche dei decimi; scritti 0 e 1 | tacca esatta (0,25 e 0,75: a metà tra due tacche, ± 0,03) |
| **C3** | C | da −10 a +10 ("come il termometro") | tutte le tacche; scritti −10, 0, +10 | tacca esatta |

Tolleranze da **provare con bambini veri** prima del lancio: l'obiettivo è che il bambino riesca circa 8 volte su 10 al primo o al secondo tentativo.

### 3.4 Consegne (chiavi `gioco.linea.*`)

| Chiave | Testo | Parole |
|---|---|---|
| `nome` | Salta sulla linea | 3 |
| `descrizione` | Dove sta il numero? | 4 |
| `consegna.<n>` | Dove sta il {n}? Tocca la linea. | 6–7, **per numero** (articolo giusto: "l'8") |
| `giusto.1` | Ci sei! | 2 |
| `giusto.2` | Proprio lì! | 2 |
| `aiuto1.<n>` | Guarda: qui c'è il {rif}. Il {n} è prima o dopo? | ≤ 10, per numero |
| `aiuto2` | Il numero sta in questa parte. Riprova. | 7 |
| `aiuto3.<n>` | Salto io: parto dal {rif} e arrivo al {n}. | ≤ 10, per numero |
| `fine` | Hai trovato tutti i posti! Accendi la lucciola. | 8 |
| `termometro` | È come il termometro: sotto lo zero fa freddo. | 9 (si sente una volta all'inizio di C3) |

### 3.5 Aiuti a 3 scalini

1. **Compare il punto di riferimento** più vicino (5 / 10 / 50 / 500 / 0,5 / 0), con il suo numero scritto, e Lu chiede "prima o dopo?". Il riferimento resta per tutta la prova.
2. **La parte giusta della linea si illumina** (una fascia larga il doppio della tolleranza, in A e C2-C3 le 3 tacche intorno).
3. **Lu salta lei**: parte dal riferimento e arriva al numero, a salti (di 1, 10 o 100) se il movimento non è ridotto; all'arrivo compare il segno sul posto giusto; si passa alla prova dopo.

### 3.6 Item

Numeri della partita pescati dalla lista, **mai due vicini di fila** (differenza almeno 1/5 della linea) e mai i riferimenti stessi.

| Livello | Numeri | Riferimento per gli aiuti |
|---|---|---|
| A1 | 1, 2, 3, 4, 6, 7, 8, 9 | 5 |
| A2 | 3, 6, 7, 9, 11, 12, 13, 14, 15, 16, 18, 19 | 10 (poi 5 o 15 se il numero è più vicino) |
| B1 | 8, 13, 18, 25, 29, 35, 40, 47, 56, 61, 66, 72, 77, 83, 90, 94 | 50 (poi 25 o 75) |
| B2 | come B1, più 4, 33, 58, 87, 97 | come B1 |
| C1 | 45, 90, 150, 240, 350, 380, 470, 530, 610, 700, 820, 930 | 500 (poi 250 o 750) |
| C2 | 0,1 · 0,2 · 0,3 · 0,4 · 0,6 · 0,7 · 0,8 · 0,9 · 0,25 · 0,75 | 0,5 |
| C3 | −8, −6, −5, −3, −1, 2, 4, 5, 7, 9 | 0 |

Lettura dei numeri da parte di Lu: interi per esteso ("settantadue"); decimali "zero virgola sette" (consegna: "Dove sta lo zero virgola sette?") e, nell'aiuto 1, anche "sette decimi"; 0,25 "zero virgola venticinque, un quarto"; negativi "meno tre" (consegna: "Dove sta il meno tre?"). Il **"+"** davanti ai positivi in C3 non si scrive e non si dice.

### 3.7 Audio da registrare (Salta sulla linea)

| Cosa | Quanti | Chiave |
|---|---|---|
| Frasi fisse (§3.4: nome, descrizione, giusto, aiuto2, fine, termometro) | 7 | `gioco.linea.<chiave>` |
| Consegna per numero ("Dove sta l'8? Tocca la linea.") | 73 | `gioco.linea.consegna.<livello>.<n>` |
| Aiuto 1 per numero | 73 | `gioco.linea.aiuto1.<livello>.<n>` |
| Aiuto 3 per numero | 73 | `gioco.linea.aiuto3.<livello>.<n>` |

B1 e B2 condividono gli audio degli stessi numeri (il conto sopra conta i numeri diversi una sola volta per fascia).

### 3.8 Criteri di accettazione

- [ ] **LI1.** Nessun numero di distanza, nessun "sbagliato", nessun conteggio di tentativi sullo schermo.
- [ ] **LI2.** Livelli, linee, tolleranze e numeri come §3.3 e §3.6; mai lo stesso numero due volte nella stessa partita, mai due numeri vicini di fila.
- [ ] **LI3.** Ogni consegna ha l'articolo giusto (prova: "l'8", "l'11", "l'80", "l'800" ascoltati uno per uno).
- [ ] **LI4.** L'area da toccare è alta almeno 64 px e funziona con il dito di un bambino su un telefono di 360 px di larghezza (C1 compreso).
- [ ] **LI5.** Grafica e lettura dei numeri uguali allo strumento "Linea dei numeri"; migliaia senza segno fino a 9999 (§2.5 di LUC-185).
- [ ] **LI6.** Aiuti nell'ordine di §3.5; il genitore vede solo "ha giocato a Salta sulla linea"; GI1–GI6 rispettati.
- [ ] **LI7.** In A2, C2 e C3 il tocco mette il segnaposto senza numero, ‹ › lo spostano di una tacca (in C2 di 0,05) e Lu salta solo con «Salta qui»; in A1, B1, B2 e C1 il tocco fa saltare subito. Con la tastiera si gioca a tutti i livelli (frecce + Invio).
- [ ] **LI8.** Dopo un salto fuori dalla tolleranza **non** compare il segno sul posto giusto; compare solo dentro la tolleranza o allo scalino 3.

---

## 4. Calcolo con i trucchi

### 4.1 Obiettivo didattico

Allenare il **calcolo a mente con le strategie**: doppi e quasi doppi, passaggio dal 10, trucchi delle tabelline, +9 come +10 −1, doppi e metà. Il calcolo migliora con le strategie più che con la memoria a vuoto. Riusa la **Cornice del 10** per mostrare i trucchi (tavolozza h-da-u di Sofia: unità blu, decine corallo con la lettera "da").

Per chi: discalculia. Fasce **B e C** (in A la Cornice del 10 basta).

### 4.2 Come si gioca

Compare l'operazione, grande (`8 + 5`), e Lu la legge ("otto più cinque"). Sotto ci sono **3 risultati** da toccare (niente tastiera: scrivere i numeri è un'altra fatica). Giusto: Lu dice l'operazione intera ("otto più cinque fa tredici") e la **cornice mostra il trucco**, anche quando il bambino ha risposto giusto: così il trucco si vede sempre, non solo dopo un errore. **La cornice con il trucco resta ferma finché il bambino tocca «Avanti»** (pulsante da 64 px sotto le risposte); niente passaggio automatico, niente conto alla rovescia. Vale anche dopo lo scalino 3. Chi capisce e legge più piano guarda il trucco quanto gli serve (nota di Sofia, decisione LUC-240).

**Ascoltare un numero senza rispondere (decisione LUC-253).** Toccare un numero vuol dire rispondere, quindi il «tocca e ascolta» non sta sul numero. Sotto ogni risposta c'è un pulsante **«Ascolta»** da 44 px (icona ascolta a linea, come in Pesca il suono A2), lontano almeno 8 px dalla risposta: Lu dice solo il numero («sessantatré»). Serve a chi fatica a passare dalle cifre al nome del numero (63 e 36, 54 e 45 in C1-8). Vale in B e C, prima e dopo la risposta; non è uno scalino e non si registra. Testo per il lettore di schermo: «Ascolta {numero}».

**Un trucco per partita.** Lu non dice mai "a mente veloce" né "senza contare": se il bambino conta con le dita va benissimo.

### 4.3 Fasce e livelli

| Livello | Fascia | Trucco | Lu dice il trucco così (scalino 1, per item) |
|---|---|---|---|
| **B1 · Doppi e quasi doppi** (entro 20) | B | 6+7 = 6+6+1 | "6 più 6 fa 12. Poi ancora 1." |
| **B2 · Passo dal 10** (addizioni) | B | 8+5 = 8+2+3 | "All'8 servono 2 per fare 10. Poi 3." |
| **B3 · Scendo al 10** (sottrazioni) | B | 13−5 = 13−3−2 | "Da 13 togli 3: sei a 10. Poi togli 2." |
| **C1 · Tabelline con i trucchi** | C | ×5 metà di ×10; ×9 = ×10 meno uno; ×4 doppio del doppio | "6 per 10 fa 60. La metà è 30." |
| **C2 · Più 9, meno 9** | C | +9 = +10 −1; +19 = +20 −1 | "Più 10 fa 44. Poi togli 1." |
| **C3 · Doppi e metà grandi** | C | 25+25, metà di 48 | "Metà di 40 è 20, metà di 8 è 4." |

### 4.4 Consegne (chiavi `gioco.trucchi.*`)

| Chiave | Testo | Parole |
|---|---|---|
| `nome` | Calcolo con i trucchi | 4 |
| `descrizione` | Fai i conti con i trucchi di Lu. | 7 |
| `consegna` | Quanto fa? Tocca il numero. | 5 |
| `consegna.trucco.<livello>` | Oggi il trucco è: {nome del trucco}. | per livello, ≤ 10 (es. "Oggi il trucco è: passo dal 10.") |
| `giusto.<id>` | {operazione} fa {risultato}. | per item |
| `aiuto1.<id>` | il trucco della tabella §4.6 | per item, ≤ 10 |
| `aiuto2` | Guarda la cornice: il trucco si vede. | 7 |
| `aiuto3.<id>` | i passi detti da Lu, poi il risultato | per item, ≤ 12 |
| `fine` | Trucchi usati! Accendi la lucciola. | 5 |
| `dita` | Puoi contare anche con le dita. | 6 (Lu lo dice una volta, al primo aiuto della partita) |

### 4.5 Aiuti a 3 scalini

1. **Lu dice il trucco** con i numeri dell'item.
2. **La cornice mostra il trucco**: per 8+5 si riempie la cornice dell'8, 2 pallini dei 5 vanno a completarla (la cornice piena diventa una decina, bordo corallo e "da"), restano 3; per le tabelline si vedono le file (6 file da 5 = metà di 6 file da 10); per +9 si vede +10 e un pallino che torna indietro.
3. **Lu fa i passi** a voce e la cornice li segue, poi il risultato giusto si accende; la cornice resta fino ad «Avanti».

### 4.6 Item

Prima risposta = giusta. Le altre due: in B il giusto **±1** (l'errore tipico di chi conta); in C1 i **multipli vicini** della stessa tabellina; in C2 e C3 il giusto **±10** o **±1** (scritti accanto a ogni item).

**B1 · Doppi e quasi doppi**

| Id | Operazione | Risposte | Trucco (scalino 1) |
|---|---|---|---|
| B1-1 | 6 + 6 | 12 · 11 · 13 | 6 e 6: è un doppio. Fa 12. |
| B1-2 | 7 + 7 | 14 · 13 · 15 | 7 e 7: è un doppio. Fa 14. |
| B1-3 | 8 + 8 | 16 · 15 · 17 | 8 e 8: è un doppio. Fa 16. |
| B1-4 | 9 + 9 | 18 · 17 · 19 | 9 e 9: è un doppio. Fa 18. |
| B1-5 | 6 + 7 | 13 · 12 · 14 | 6 più 6 fa 12. Poi ancora 1. |
| B1-6 | 7 + 8 | 15 · 14 · 16 | 7 più 7 fa 14. Poi ancora 1. |
| B1-7 | 8 + 9 | 17 · 16 · 18 | 8 più 8 fa 16. Poi ancora 1. |
| B1-8 | 5 + 6 | 11 · 10 · 12 | 5 più 5 fa 10. Poi ancora 1. |
| B1-9 | 7 + 6 | 13 · 12 · 14 | 6 più 6 fa 12. Poi ancora 1. |
| B1-10 | 9 + 8 | 17 · 16 · 18 | 8 più 8 fa 16. Poi ancora 1. |
| B1-11 | 4 + 5 | 9 · 8 · 10 | 4 più 4 fa 8. Poi ancora 1. |
| B1-12 | 6 + 8 | 14 · 13 · 15 | 7 più 7 fa 14: uno dà 1 all'altro. |

**B2 · Passo dal 10**

| Id | Operazione | Risposte | Trucco |
|---|---|---|---|
| B2-1 | 8 + 5 | 13 · 12 · 14 | All'8 servono 2 per fare 10. Poi 3. |
| B2-2 | 9 + 4 | 13 · 12 · 14 | Al 9 serve 1 per fare 10. Poi 3. |
| B2-3 | 8 + 6 | 14 · 13 · 15 | All'8 servono 2 per fare 10. Poi 4. |
| B2-4 | 9 + 7 | 16 · 15 · 17 | Al 9 serve 1 per fare 10. Poi 6. |
| B2-5 | 7 + 5 | 12 · 11 · 13 | Al 7 servono 3 per fare 10. Poi 2. |
| B2-6 | 9 + 3 | 12 · 11 · 13 | Al 9 serve 1 per fare 10. Poi 2. |
| B2-7 | 8 + 4 | 12 · 11 · 13 | All'8 servono 2 per fare 10. Poi 2. |
| B2-8 | 7 + 4 | 11 · 10 · 12 | Al 7 servono 3 per fare 10. Poi 1. |
| B2-9 | 9 + 6 | 15 · 14 · 16 | Al 9 serve 1 per fare 10. Poi 5. |
| B2-10 | 8 + 7 | 15 · 14 · 16 | All'8 servono 2 per fare 10. Poi 5. |
| B2-11 | 6 + 5 | 11 · 10 · 12 | Al 6 servono 4 per fare 10. Poi 1. |
| B2-12 | 7 + 6 | 13 · 12 · 14 | Al 7 servono 3 per fare 10. Poi 3. |

**B3 · Scendo al 10**

| Id | Operazione | Risposte | Trucco |
|---|---|---|---|
| B3-1 | 13 − 5 | 8 · 7 · 9 | Da 13 togli 3: sei a 10. Poi togli 2. |
| B3-2 | 12 − 4 | 8 · 7 · 9 | Da 12 togli 2: sei a 10. Poi togli 2. |
| B3-3 | 14 − 6 | 8 · 7 · 9 | Da 14 togli 4: sei a 10. Poi togli 2. |
| B3-4 | 15 − 7 | 8 · 7 · 9 | Da 15 togli 5: sei a 10. Poi togli 2. |
| B3-5 | 11 − 3 | 8 · 7 · 9 | Da 11 togli 1: sei a 10. Poi togli 2. |
| B3-6 | 16 − 8 | 8 · 7 · 9 | Da 16 togli 6: sei a 10. Poi togli 2. |
| B3-7 | 12 − 5 | 7 · 6 · 8 | Da 12 togli 2: sei a 10. Poi togli 3. |
| B3-8 | 14 − 5 | 9 · 8 · 10 | Da 14 togli 4: sei a 10. Poi togli 1. |
| B3-9 | 13 − 6 | 7 · 6 · 8 | Da 13 togli 3: sei a 10. Poi togli 3. |
| B3-10 | 11 − 4 | 7 · 6 · 8 | Da 11 togli 1: sei a 10. Poi togli 3. |
| B3-11 | 15 − 6 | 9 · 8 · 10 | Da 15 togli 5: sei a 10. Poi togli 1. |
| B3-12 | 17 − 9 | 8 · 7 · 9 | Da 17 togli 7: sei a 10. Poi togli 2. |

In una partita di B3 i risultati **non sono tutti 8**: si pescano almeno 3 risultati diversi.

**C1 · Tabelline con i trucchi**

| Id | Operazione | Risposte | Trucco |
|---|---|---|---|
| C1-1 | 6 × 5 | 30 · 25 · 35 | 6 per 10 fa 60. La metà è 30. |
| C1-2 | 8 × 5 | 40 · 35 · 45 | 8 per 10 fa 80. La metà è 40. |
| C1-3 | 7 × 5 | 35 · 30 · 40 | 7 per 10 fa 70. La metà è 35. |
| C1-4 | 9 × 5 | 45 · 40 · 50 | 9 per 10 fa 90. La metà è 45. |
| C1-5 | 7 × 9 | 63 · 54 · 72 | 7 per 10 fa 70. Togli un 7: 63. |
| C1-6 | 4 × 9 | 36 · 27 · 45 | 4 per 10 fa 40. Togli un 4: 36. |
| C1-7 | 8 × 9 | 72 · 63 · 81 | 8 per 10 fa 80. Togli un 8: 72. |
| C1-8 | 6 × 9 | 54 · 45 · 63 | 6 per 10 fa 60. Togli un 6: 54. |
| C1-9 | 3 × 9 | 27 · 18 · 36 | 3 per 10 fa 30. Togli un 3: 27. |
| C1-10 | 6 × 4 | 24 · 20 · 28 | Doppio di 6 fa 12. Doppio di 12 fa 24. |
| C1-11 | 7 × 4 | 28 · 24 · 32 | Doppio di 7 fa 14. Doppio di 14 fa 28. |
| C1-12 | 8 × 4 | 32 · 28 · 36 | Doppio di 8 fa 16. Doppio di 16 fa 32. |

Nella cornice di C1 il risultato scritto ha le cifre con la tavolozza h-da-u solo se il bambino l'ha accesa (§6.5 di LUC-185); di base cifre navy.

**C2 · Più 9, meno 9**

| Id | Operazione | Risposte | Trucco |
|---|---|---|---|
| C2-1 | 34 + 9 | 43 · 42 · 44 | Più 10 fa 44. Poi togli 1. |
| C2-2 | 57 + 9 | 66 · 65 · 67 | Più 10 fa 67. Poi togli 1. |
| C2-3 | 45 + 9 | 54 · 53 · 55 | Più 10 fa 55. Poi togli 1. |
| C2-4 | 68 + 9 | 77 · 76 · 78 | Più 10 fa 78. Poi togli 1. |
| C2-5 | 23 + 19 | 42 · 41 · 52 | Più 20 fa 43. Poi togli 1. |
| C2-6 | 52 + 29 | 81 · 80 · 71 | Più 30 fa 82. Poi togli 1. |
| C2-7 | 41 − 9 | 32 · 31 · 33 | Meno 10 fa 31. Poi rimetti 1. |
| C2-8 | 63 − 9 | 54 · 53 · 55 | Meno 10 fa 53. Poi rimetti 1. |
| C2-9 | 75 − 19 | 56 · 55 · 66 | Meno 20 fa 55. Poi rimetti 1. |
| C2-10 | 36 + 40 | 76 · 66 · 86 | Conta le decine: 30 più 40 fa 70. |
| C2-11 | 58 + 30 | 88 · 78 · 98 | Conta le decine: 50 più 30 fa 80. |
| C2-12 | 82 − 9 | 73 · 72 · 74 | Meno 10 fa 72. Poi rimetti 1. |

**C3 · Doppi e metà grandi**

| Id | Operazione (scritta) | Risposte | Trucco |
|---|---|---|---|
| C3-1 | 25 + 25 | 50 · 40 · 60 | 20 più 20 fa 40. 5 più 5 fa 10. |
| C3-2 | 35 + 35 | 70 · 60 · 80 | 30 più 30 fa 60. 5 più 5 fa 10. |
| C3-3 | 45 + 45 | 90 · 80 · 100 | 40 più 40 fa 80. 5 più 5 fa 10. |
| C3-4 | 15 + 16 | 31 · 30 · 32 | 15 più 15 fa 30. Poi ancora 1. |
| C3-5 | 24 + 25 | 49 · 48 · 50 | 25 più 25 fa 50. Poi togli 1. |
| C3-6 | 40 + 41 | 81 · 80 · 82 | 40 più 40 fa 80. Poi ancora 1. |
| C3-7 | metà di 60 | 30 · 20 · 40 | Metà di 6 è 3. Quindi 30. |
| C3-8 | metà di 48 | 24 · 23 · 25 | Metà di 40 è 20, metà di 8 è 4. |
| C3-9 | metà di 90 | 45 · 40 · 50 | Metà di 80 è 40, metà di 10 è 5. |
| C3-10 | metà di 36 | 18 · 17 · 19 | Metà di 30 è 15, metà di 6 è 3. |
| C3-11 | metà di 70 | 35 · 30 · 40 | Metà di 60 è 30, metà di 10 è 5. |
| C3-12 | 12 + 13 | 25 · 24 · 26 | 12 più 12 fa 24. Poi ancora 1. |

**Scalino 3 (`aiuto3.<id>`)**: è il trucco della tabella seguito dal risultato, per esempio "All'8 servono 2 per fare 10. Poi 3. Fa 13." (≤ 12 parole: dove il trucco è già lungo si toglie "Poi").

### 4.7 Audio da registrare (Calcolo con i trucchi)

| Cosa | Quanti | Chiave |
|---|---|---|
| Frasi fisse (§4.4: nome, descrizione, consegna, aiuto2, fine, dita) | 6 | `gioco.trucchi.<chiave>` |
| "Oggi il trucco è: …" per livello | 6 | `gioco.trucchi.consegna.trucco.<livello>` |
| Operazione letta ("otto più cinque") | 72 | `gioco.trucchi.op.<id>` |
| Giusto ("otto più cinque fa tredici") | 72 | `gioco.trucchi.giusto.<id>` |
| Trucco (scalino 1) | 72 | `gioco.trucchi.aiuto1.<id>` |
| Passi e risultato (scalino 3) | 72 | `gioco.trucchi.aiuto3.<id>` |
| Numeri delle risposte, per il pulsante «Ascolta» sotto ogni risposta (da 6 a 100) | circa 60 | `gioco.trucchi.n.<numero>` (si possono riusare quelli della Linea) |

Nei testi per la voce i segni si scrivono a parole ("più", "meno", "per"), altrimenti la sintesi può leggerli male.

### 4.8 Criteri di accettazione

- [ ] **TR1.** Le risposte sono sempre 3, toccabili (64 px), in ordine che cambia; niente tastiera.
- [ ] **TR2.** Livelli e item come §4.3 e §4.6; in una partita un solo trucco; in B3 almeno 3 risultati diversi.
- [ ] **TR3.** La cornice mostra il trucco anche dopo una risposta giusta e **resta finché il bambino tocca «Avanti»** (anche dopo lo scalino 3); nessun passaggio automatico. Il movimento della cornice è breve e, con il movimento ridotto, fermo.
- [ ] **TR4.** Lu non usa mai "veloce", "a mente", "senza contare", "facile"; dice una volta "Puoi contare anche con le dita".
- [ ] **TR5.** Colori della cornice e lettere "u", "da" come §6.5 di LUC-185; il colore non è mai l'unico segno.
- [ ] **TR6.** Aiuti nell'ordine di §4.5; il genitore vede solo "ha giocato a Calcolo con i trucchi"; GI1–GI6 rispettati.
- [ ] **TR7.** Sotto ogni risposta c'è «Ascolta» (44 px, almeno 8 px dalla risposta): toccarlo fa sentire il numero e **non** risponde, non conta come aiuto, non si registra (§4.2). Senza il file `n.<numero>` approvato il pulsante non compare (niente voce del dispositivo per i numeri, come §0.1).

---

## 5. Riepilogo audio

| Gioco | File da registrare (circa) |
|---|---|
| Completa la parola | 250 |
| Pesca il suono | 170 |
| Salta sulla linea | 225 |
| Calcolo con i trucchi | 360 |
| **Totale** | **circa 1.000 file**, quasi tutti di 1–3 secondi |

A 32 kbps mono (`design/voce-lu/README.md`) sono circa 8–10 MB. Si può ridurre: in "Salta sulla linea" e "Calcolo con i trucchi" gli aiuti 1 e 3 possono usare la voce del dispositivo nella prima versione, e passare alla voce di Lu dopo. **Non si riduce** l'audio di parole, parole piano e suoni isolati: lì la qualità della voce è il cuore del gioco.

## 6. Cosa resta aperto (non blocca lo sviluppo)

1. **Tolleranze di "Salta sulla linea"** e **pausa tra i suoni di "Pesca il suono"**: valori di partenza, da provare con bambini veri (nella prova con 4–5 famiglie di LUC-219, fase 2, o prima se si può).
2. **Figure:** circa 190 disegni diversi tra i 4 giochi (molti in comune tra Completa la parola e Pesca il suono). Lista per Sofia: le colonne "Figura" di §1.8 e §2.6. Fino ad allora emoji segnaposto dove esistono; gli item senza figura non si usano.
3. **Revisioni:** Elena (aspetto emotivo, età, frasi di H e AP), Sofia (come si vedono), stime di Matteo e Luca. Partono alla chiusura di questo task.

---

## Note di Elena (LUC-222)

> Elena (Psicologa dell'età evolutiva), 8 dicembre 2026. Revisione di aspetto emotivo, età e frasi di Lu, sulle regole di `docs/giochi-strumenti-v2.md` §5. Le frasi tra «…» sono **pronte**: Giorgio può rifinirle senza cambiarne il senso.

**Verdetto generale: ok con correzioni.** La regola più delicata, **mai una parola scritta male** in Completa la parola, è scritta bene ed è verificabile (PA1): la approvo così. Aiuti a 3 scalini, nessun tempo, "Puoi contare anche con le dita", figure non infantili in B e C, riepilogo solo uso: tutto in linea con §5. Le correzioni riguardano la fatica dentro una partita e tre frasi di fine.

| Scheda | Verdetto | Correzioni |
|---|---|---|
| §0 Regole comuni | ok con correzioni | G1, G2 |
| §1 Completa la parola | ok con correzioni | G3, G4, G5 |
| §1.8 Frasi di H e AP (richiesta di Paolo) | **ok** | G5 (solo l'aiuto di "l'ago / lago") |
| §1.11 Selezione per il prototipo | ok | G4 (figura del ragno) |
| §2 Pesca il suono | ok con correzioni | G2 (frase di fine) |
| §3 Salta sulla linea | ok con correzioni | G2 (frase di fine), G6 |
| §4 Calcolo con i trucchi | ok | — |

### G1. Quando la partita pesa: Lu propone, non decide (§0)

Il gioco non ha un campo di testo, quindi la regola delle emozioni forti (§0.7) qui scatta poco. Il segnale di fatica che abbiamo è un altro: **lo scalino 3 tante volte di fila**. Regola per tutti e 4 i giochi:
- Se **3 prove di fila** della stessa partita finiscono con lo scalino 3, prima della prova dopo Lu propone una scelta. Il bambino può anche continuare.
  - Lu: «Queste oggi sono toste. Pausa, o cambiamo gioco?» (pulsanti **«Pausa»** · **«Cambia gioco»** · **«Continuo»**)
- La proposta compare **una volta sola** per partita. Non si scende di livello da soli (§0.6) e Lu non nomina il Ripasso come "più facile".
- Non si registra e non va nel riepilogo.

Criterio in più per Davide (GI): chiudere 3 prove di fila con lo scalino 3 fa comparire la frase una volta; con «Continuo» la partita va avanti normale.

### G2. Le frasi di fine devono essere vere anche dopo tanti aiuti (§2.4, §3.4)

Se Lu ha fatto lei metà delle prove, "Che orecchio!" e "Hai trovato tutti i posti!" suonano false, e il bambino lo sente. Poi "che orecchio" loda un talento, non l'impegno. Frasi nuove:
- Pesca il suono, `fine`: «Hai ascoltato fino in fondo. Accendi la lucciola.»
- Salta sulla linea, `fine`: «Ogni numero ha trovato il suo posto. Accendi la lucciola.»

"Parole complete!" e "Trucchi usati!" vanno bene: sono vere comunque.

### G3. Il pezzo che non entra torna giù piano (§1.2, §1.3)

La regola "il pezzo non entra" è giusta. Va detto anche **come** torna: il pezzo torna al suo posto **piano, senza tremare**, senza suono e senza cambiare colore. Un pezzo che vibra o "rimbalza" è un "no" detto con il corpo. Lo stesso vale per i pezzi, le figure e le risposte degli altri 3 giochi.

Criterio in più (PA1): con un pezzo non giusto non c'è nessun movimento di scossa, nessun suono e nessun colore nuovo.

### G4. Nomi e figure in fascia C e nel prototipo

- Il nome della famiglia D3 che vede il bambino è solo **"Doppie"**: "da grandi" resta un nome interno, come "Ripasso" non diventa mai "facile".
- La figura del **ragno** (S1-01, anche nel prototipo) va disegnata simpatica e a linea, non realistica: tanti bambini hanno paura dei ragni. Nel prototipo l'emoji 🕷️ va bene solo come segnaposto.

### G5. Frasi di H e AP (richiesta di Paolo)

Le frasi sono **tutte ok**: concrete, neutre, nessun bambino "che sbaglia", e "Ce l'ho fatta!" con il bambino in cima alla salita è una bella frase da far scrivere giusta. Unica correzione nell'aiuto di "l'ago / lago" (AP l'/l): "è una cosa o due parole?" mescola due idee diverse. Con l'articolo indeterminativo le due parole si sentono diverse:
- Lu: «Guarda la figura: è un ago o un lago?» (`aiuto1.AP.lago`)

### G6. Salta sulla linea: il segno giusto non anticipa la risposta (§3.2)

In §3.2 dopo ogni tocco "compare un segno sul posto giusto", ma subito dopo, fuori dalla tolleranza, il bambino riprova sullo stesso numero: se il segno c'è già, la nuova prova è solo copiare e diventa un piccolo "te l'avevo detto". Proposta: il segno sul posto giusto compare solo **quando il bambino ci arriva** (dentro la tolleranza) o allo **scalino 3**. Fuori dalla tolleranza Lu resta dove ha toccato il bambino, senza commenti, e parte lo scalino 1. (Decisione didattica finale a Paolo.)

## Note di Sofia (LUC-223)

> Sofia (UI/Motion), 8 dicembre 2026. Revisione di **come si vedono** i 4 giochi. Item e didattica non li tocco.
> Disegno della schermata di Completa la parola: `design/strumenti-v2/gioco-completa-la-parola.svg`. Lista e stima delle figure: `design/strumenti-v2/immagini-giochi.md`.
> **Verdetto: ok ai 4 giochi, con correzioni.** Quelle segnate **[decidere]** chiedono una scelta a Paolo.

### Regole comuni (§0)

- **Scalino 2 «la risposta si accende»:** giallo 6 px dentro + **filo navy 2 px fuori** + stellina ferma (giallo con bordo navy) in alto a destra. Il giallo da solo su bianco ha contrasto 1,6:1 (WCAG 1.4.11 chiede 3:1).
- **🔊 Riascolta:** pulsante di 44 px con l'icona **ascolta** a linea e la scritta «Riascolta», non l'emoji (stessa icona degli strumenti).
- **Pallini della partita** in alto: dicono a che prova sei; fermi, senza numero, mai un punteggio.
- **Lettere nei giochi** in Atkinson Hyperlegible (`--lc-f-letter`, come oggi), spaziatura .08em; con Lettere comode vale il carattere scelto.
- **Figure (punto 10):** propongo **un solo stile per tutte le fasce** (linea navy, tinte piatte, niente faccine sugli oggetti, animali con occhi a punto). Così le 17 figure in comune tra i giochi non si disegnano due volte e in B e C niente sembra da piccoli.

### Schede

- **§1 Completa la parola — ok, con correzioni.** Disegno: prova, scalino 2, giusto, frase di C.
  - **Buco:** tratteggiato navy, largo come il pezzo più lungo dell'item **+ 24 px** e alto come le lettere; per *TT / T* in fascia A 108 × 64. Vale PA2.
  - **Pezzi:** 120 × 88 (100 × 88 quando sono 3), in fila, ombra «fisica» dell'app.
  - **Trascinamento e PA1:** mentre il bambino trascina un pezzo sopra il buco, il pezzo **non deve mai comparire dentro il buco** (niente aggancio provvisorio, niente anteprima): resta sopra, un po' spostato, finché non si lascia. Se è giusto entra, se no torna giù (250 ms, subito con movimento ridotto). Altrimenti per un attimo si vede una parola scritta male.
  - **Giusto:** la parola intera con il pezzo **sottolineato** (riga navy 4 px); nessun lampo.
  - **Frasi lunghe (H, AP, AC):** a 28 px «La maestra ▢ un libro sui pianeti.» va su due righe. Il buco non resta mai da solo a inizio riga: sta attaccato alla parola dopo.
  - **Figura:** riquadro 200 × 200 in A, 140 × 140 in B e C; nelle frasi è facoltativa (come dice la spec). Testo alternativo = la parola giusta.
- **§2 Pesca il suono — ok, con correzioni.**
  - **Laghetto in fascia A:** «le figure galleggiano» non deve voler dire che si muovono. Le figure stanno **ferme** su ninfee; si muove solo la luce di Lu che «pesca» la figura toccata, dopo il tocco (300 ms, niente con movimento ridotto). Niente che dondola in attesa (regola GI6 e Elena §5).
  - **B2 · carte con i pallini:** 3 carte 104 × 120, pallini da 16 px **in fila** da sinistra a destra (non come sul dado: si contano nell'ordine dei suoni). Nell'aiuto il pallino acceso diventa giallo con bordo navy.
  - **Testo alternativo e SU5:** se le figure avessero il loro nome come testo alternativo, il lettore di schermo darebbe la risposta nei livelli di fusione. Per A1, A3, B1 propongo «figura 1, 2, 3» prima della risposta e il nome dopo: è l'eccezione «test o esercizio» di WCAG 1.1.1. Da controllare con Davide.
  - **Figure difficili da riconoscere [decidere, Paolo]:** qui la figura *è* la risposta. *freno, fieno, spago, prato, strada, bosco, fiume, palma, tasca, lama* rischiano di essere scambiate. Le disegno per prime e le proviamo; se non si capiscono, Paolo cambia l'item (elenco in `immagini-giochi.md`).
- **§3 Salta sulla linea — ok, con una correzione [decidere].** Stessa grafica dello strumento (`linea-numeri.svg`), striscia toccabile alta 72 px (più dei 64 chiesti).
  - **Tacca esatta con tacche fitte:** in A2 (0–20) a 360 px c'è una tacca ogni **16 px**; in C3 (−10…+10) ogni 16 px; in C2 0,25 va colpito con ± 10 px. Un dito di 6 anni è largo circa 40 px: il bambino «sbaglia» per la mano, non perché non sa dove sta il numero. Proposta: in **A2, C2 e C3** il tocco mette un **segnaposto senza numero**, si aggiusta con ‹ › da 44 px e si conferma con **«Salta qui»**; in A1, B e C1 (tacche larghe o tolleranza ampia) il tocco fa saltare subito. Serve comunque per usare il gioco con la tastiera.
  - Il salto di Lu (arco della lucciola) qui va bene: è un gioco, R3 vale per gli strumenti.
- **§4 Calcolo con i trucchi — ok, con una correzione.**
  - **Cornice del 10:** 2 righe da 5 pallini (24 px), pallini delle unità blu `#7E95F7` con bordo navy; cornice piena = **decina**: bordo pesca spesso + filo navy + lettera **da**. In C1 le file di cornici una sotto l'altra (6 file stanno in 300 px).
  - Risposte: 3 pulsanti 100 × 64 in fila, cifre 32 px.
  - **«La cornice mostra il trucco per un momento» [decidere]:** una cosa che sparisce da sola mette fretta a chi legge e capisce più piano. Propongo che dopo la risposta giusta la cornice con il trucco **resti** finché il bambino tocca «Avanti» (o almeno 4 secondi, se si vuole tenere il passaggio automatico).
  - +9 come +10 −1: il pallino che torna indietro si muove in 300 ms dopo la risposta; con movimento ridotto si vede fermo con una freccia.

### Figure

**161 figure obbligatorie** (109 Completa la parola + 69 Pesca il suono − 17 in comune), **19 facoltative** (scene di H e AC), 2 sfondi. Salta sulla linea e Calcolo con i trucchi non hanno figure. Stima del mio lavoro: **63–83 ore** per le obbligatorie. Dettaglio, coppie da distinguere e ordine di lavoro in `design/strumenti-v2/immagini-giochi.md`.

---

## Decisioni di Paolo dopo le revisioni (LUC-240)

> Paolo (Esperto DSA), 8 dicembre 2026. Decido i punti **[decidere]** delle Note di Sofia e G6 delle Note di Elena. Le decisioni sono già scritte nei paragrafi indicati: questa sezione è il riassunto per Luca e Matteo.

| # | Punto | Decisione | Dove |
|---|---|---|---|
| 3 | Salta sulla linea: tacche fitte | **Sì al segnaposto di Sofia** in A2, C2 e C3: tocco → segnaposto senza numero, ‹ › da 44 px, «Salta qui». In A1, B1, B2, C1 il tocco fa saltare subito. Tastiera in tutti i livelli. In C2 le frecce vanno di 0,05. | §3.2, LI7 |
| 3 | Salta sulla linea: segno giusto (G6) | **Sì alla proposta di Elena:** il segno sul posto giusto compare solo dentro la tolleranza o allo scalino 3. Fuori, Lu resta dove ha scelto il bambino, senza commenti, e parte lo scalino 1. | §3.2, §3.5, LI8 |
| 4 | Calcolo con i trucchi: cornice | **La cornice resta fino ad «Avanti»**, anche dopo lo scalino 3. Niente passaggio automatico, nemmeno dopo 4 secondi: un tempo che scade è una fretta, anche se non si vede. | §4.2, §4.5, TR3 |
| 5 | Pesca il suono: figure a rischio | Tolte **subito** in B1 le risposte *prato, palma, freno, strada* e le figure *bosco, fiume, fieno, spago, tasca, lama*. Regola della prova di Sofia e 2 riserve. | §2.6 (B1) |
| 6 | Completa la parola: due liste | **Buona §1.11.** Tolto `dati/completa-la-parola-prova.json`; gli item provvisori in `testi/giochi.it.json` → `ortografia` si sostituiscono con i 18 di §1.11. | §1.11 |

I punti 1 e 2 (Incolonnare, Alfabetiere) sono in `docs/spec-strumenti-v2.md`, sezione "Decisioni di Paolo dopo le revisioni (LUC-240)".

### Ascolto di controllo degli audio (§0.1, SU3)

Gli audio dei 4 giochi **non sono ancora generati** (8 dicembre): Luca prima scrive quanti caratteri servono e il Titolare dà l'ok (roadmap §10.1). Quando ci sono, l'ascolto funziona così.

**Cosa mi manda Luca:** i file in `mobile/voce/` con le chiavi di questa spec e un elenco (`gioco.<id>` · chiave · testo mandato a ElevenLabs). Prima i lotti nell'ordine di costruzione: Completa la parola, Salta sulla linea, Calcolo con i trucchi, Pesca il suono.

**Chi ascolta:** serve un **orecchio umano**. Io (agente) non posso sentire gli mp3: l'ascolto lo fa il Titolare o una persona che indica, in cuffia e dal telefono, uno per uno, segnando per ogni file ok / non ok e cosa non va con questa tabella. Io decido ok / rifare / togliere sugli esiti e aggiorno i dati. Nessun file di parole, suoni o numeri entra senza questo passaggio.

**Cosa si controlla:**

| Tipo | Va bene se | Se no |
|---|---|---|
| **Suoni isolati** (Pesca il suono A3, B1, B3) | ogni suono si riconosce da solo, senza vocale dopo nei suoni a scoppio ("p", non "pe"); i suoni lunghi sono lunghi ("sss"); la pausa tra i suoni c'è (circa 0,6 s) | una nuova prova (sillaba spezzata più lenta, §2.7); se ancora non va, **l'item si toglie**. Nessun ripiego sulla voce del telefono |
| Parole e sillabe | accento giusto, nessuna lettera in più o in meno | si rifà |
| **Parola normale e parola piano** (Completa la parola D) | la doppia si sente (pala ≠ palla, note ≠ notte, anche a velocità normale); nella parola piano la doppia è allungata | si rifà; se la coppia non si distingue, **si tolgono tutte e due** le parole della coppia |
| Frasi H, AP, AC | tono normale, nessuna enfasi sulla parola del buco; "lago" e "l'ago" dentro la frase | si rifà |
| Numeri (Linea, Trucchi) | articolo giusto ("l'8", "l'11", "l'80", "l'800"), decimali e negativi letti come in §3.6 | si rifà |
| Frasi di Lu | parole identiche al testo approvato, voce calma, niente cantilena in B e C | si rifà |

**Esito:** scrivo nel task di Luca l'elenco dei file con **ok / rifare / togliere** e il motivo.

**Audio del prototipo (LUC-231):** i 18 `ortografia.aiuto1.<id>.mp3` e le parole `parola.torre`, `parola.piazza` ecc. del commit 0cc00ec vengono dalla lista tolta e **non si usano più**. Con la lista di §1.11 l'aiuto 1 è quello per famiglia di §1.5; le parole nuove (palla, mela, tazza, luna, cavallo, ragno, foglia, funghi, cipolla e le 5 frasi di C) passano dallo stesso ascolto. Un file "togliere" toglie l'item dai dati; un suono isolato senza ok non entra nell'app (SU3).

## Decisioni di Paolo sulle scelte di Luca (LUC-253)

> Paolo (Esperto DSA), 9 dicembre 2026. Luca ha costruito i 4 giochi (ramo `luca/luc-237`, commit fef1e24) e mi ha chiesto 5 scelte. Le decisioni sono già scritte nei paragrafi indicati: questa tabella è il riassunto per Luca.

| # | Punto | Decisione | Dove |
|---|---|---|---|
| 1 | Pesca il suono, A2, scalino 3 | Ok al modello + parola giusta, con una frase in più: «Ascolta con me: sole, sedia. Cominciano uguali.» Nuovo file fisso `gioco.suono.aiuto3.uguali`. | §2.4, §2.5, §2.7 |
| 2 | Pesca il suono, file dei suoni in più | **Solo 7, non 16.** B2 ha bisogno del suono per suono: si aggiungono `fon.tre`, `blu`, `pane`, `piano`, `lampo`, `mondo`, `sedia` (le altre 8 parole di B2 ci sono già). **B3 cambia lo scalino 3:** «Ascolta con me: pane, cane.», le due parole intere, niente suoni. Le 9 parole solo di B3 non hanno `fon`. | §2.5, §2.7 |
| 3 | Pesca il suono, B2, tempo dei pallini | Niente 0,75 s fissi: ogni pallino va **con il suono**. Tempi per file nei dati (da ElevenLabs o misurati); senza tempi, durata del file ÷ numero dei suoni. All'ascolto di LUC-243 si controlla anche questo (lo fa l'orecchio umano, io decido sugli esiti). | §2.5 |
| 4 | Calcolo con i trucchi, numeri da ascoltare | **Resta, in un altro modo:** pulsante «Ascolta» da 44 px sotto ogni risposta, come Pesca il suono A2. Toccarlo non risponde, non è uno scalino, non si registra. Nuovo criterio TR7. | §4.2, §4.7, TR7 |
| 5 | Completa la parola, aiuto della famiglia H | **Cambia il testo, la regola PA9 resta:** «Trucco: se puoi dire «avevo» o «aveva», serve la h.» (10 parole). | §1.5 |

Conti audio aggiornati: Pesca il suono passa da circa 160 a circa 170 file (+7 `fon`, +1 frase fissa); i 16 file chiesti nel lotto 4 (LUC-219) scendono a 7.
