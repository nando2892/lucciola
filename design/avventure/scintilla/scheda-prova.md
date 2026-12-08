# Squadra Scintilla: scheda dei 2 personaggi di prova (LUC-230)

8 dicembre 2026 · Sofia · per la prova del pilota con 4–5 famiglie. **Niente altre illustrazioni finché la prova non è fatta.**

Disegni da guardare: `anteprima.html` (su crema, sul cielo di notte, a 64 px). Fonte unica: `genera_scintilla.py`.

## I 2 personaggi

| | File | Cosa si vede |
|---|---|---|
| **Robot Ruggine** | `robot-ruggine.svg` | Robot di rame lucido con il mantello salvia. Sul petto c'è la **Tavola pitagorica**: la griglia dell'icona dell'app, con una riga e una colonna accese come nello strumento. In mano tiene la chiave inglese, perché la sua forza è riparare. |
| **Il supereroe del bambino** | `eroe-base.svg` + `scintilla-disegni.js` | Lo stesso di LUC-231: cappuccio e mantello del colore scelto, mascherina e distintivo con il simbolo. **6 mantelli** (giallo, salvia, cielo, pesca, menta, pervinca) e **6 simboli** (stella, cuore, foglia, luna, goccia, fiore). Le varianti sono in `anteprima.html`. |

**Perché Robot Ruggine e non Tartaruga Turbo.** Paolo l'ha proposto come eroe di prova (LUC-228): il suo gadget è quello che si vede e si riconosce meglio come strumento dell'app. Tartaruga Turbo, disegnata per LUC-231, per ora non va bene per la prova: Elena l'ha bloccata in LUC-233 (tartaruga + "Piano piano" ripete una presa in giro vera) e in LUC-228 il suo gadget è cambiato (Alfabetiere, non Leggi per me). Il disegno della tartaruga resta nella cartella per il prototipo, ma non va mostrato alle famiglie finché nome e gadget non sono decisi.

## Stile

- Lo stesso della nuova Lu (`design/lu/genera_lu.py`): teste grandi, occhi di Lu, guance corallo, volume dato da trasparenze, contorno di luce.
- **Niente testo dentro i disegni.** I nomi li scrive la pagina, in Lexend. Gli SVG hanno `role="img"` e `aria-label` col nome. Nell'app l'eroe del bambino è `aria-hidden`, perché il nome scelto è già scritto accanto.
- Forme tonde, niente punte, niente armi. La chiave inglese è un attrezzo da lavoro, non si punta contro nessuno (SC21).
- Movimento: solo il respiro lento di `scintilla-motion.css`. È fermo con `prefers-reduced-motion` e con `.calmo`. Niente lampeggi: la lampadina dell'antenna non pulsa.
- Leggibili a 64 px (mappa, gettoni) e sul cielo di notte. La chiave inglese ha un contorno pervinca proprio per non sparire sul navy.

## Palette (G6)

Solo token di `design/lucciola-tokens.css`. Nessun colore nuovo.

| Uso | Token |
|---|---|
| Rame del robot | corallo `#F0604A`, riflessi pesca `#FFB4A6` |
| Mantello del robot | salvia `#24876F` |
| Viso-schermo, giunture, piedi | navy `#1C2340` / corpo `#26305C` |
| Tavola sul petto | bianco, griglia navy, riga e colonna giallo tenue `#FFEDB5`, casella giallo lucciola `#FFC83D` |
| Mantelli del bambino | giallo, salvia, cielo, pesca, menta, pervinca |
| Viso del bambino | crema di luce `#FFEDB5`, perché il bambino non deve scegliere pelle, capelli o genere |

Niente rosso per segnalare qualcosa. Il corallo del robot è un colore del personaggio, non un avviso.

## Regole (Elena, LUC-227)

- **La difficoltà si vede da quello che fa, mai da un segno "diverso"** (SC1, SC12). Robot Ruggine non ha bende, toppe, bulloni storti, ruggine o linee di cigolio. Quando non ricorda una tabellina, usa la Tavola che ha sul petto: è parte del costume, come la calamita di Capitan Calamita.
- **L'eroe resta forte** (SC5, SC6). Il robot è alto e largo quanto gli altri, sta dritto, alza la chiave e sorride guardando avanti. Non è mai disegnato più piccolo, triste, in disparte o dietro un compagno.
- **Il gadget ha il nome e l'icona dello strumento** (SC12): si chiama "Tavola pitagorica" e ha la stessa griglia dell'icona in Strumenti. Non si toglie, non si rompe, non lo ruba nessuno (SC15): in nessun disegno manca o è rovinata.
- **Il nome "Ruggine" non diventa un disegno.** Ruggine è il colore del rame, non uno stato. Elena (SC3) ha tolto "cigola quando conta": anche nei disegni niente suoni di cigolio o pezzi che si staccano mentre fa un conto.
- **Il supereroe del bambino non ha difficoltà né gadget** (SC25). Mantello e simbolo si scelgono solo da lista (SC23): bottoni grandi (almeno 48 px), con il campione **e** il nome scritto ("Mantello salvia"). Il colore da solo non basta.

## Controllo diritti

Controllati a vista, con l'elenco del task:

| Da evitare | Robot Ruggine | Supereroe del bambino |
|---|---|---|
| Mantello rosso-blu con lettera sul petto | Mantello salvia. Sul petto c'è la griglia della Tavola, nessuna lettera. | Nessun mantello rosso, nessuna lettera: il distintivo ha solo un simbolo da lista. |
| Maschera da pipistrello | Nessuna maschera. | Mascherina a occhiali, tonda, senza orecchie. Il cappuccio ha una sola punta morbida (come la goccia di luce di Lu), non due orecchie. |
| Ragnatele | Nessuna. | Nessuna: i simboli sono stella, cuore, foglia, luna, goccia e fiore. |
| Poteri elastici | Le braccia hanno la lunghezza normale e non si allungano. | Le braccia hanno la lunghezza normale. |

**Somiglianze a cui ho pensato:**

- **Iron Man** (armatura rossa e oro). Il robot è corallo, quindi l'ho tenuto lontano: niente oro sul corpo, niente cerchio luminoso al centro del petto, niente visiera a fessura. Ha un viso-schermo tondo con occhi grandi. Il giallo c'è solo nella lampadina e nella Tavola.
- **Wall-E** (robot che ripara, occhi a binocolo, ruggine). Niente binocolo, niente cingoli, niente corpo a cubo arrugginito: testa tonda con l'antenna, gambe e piedi tondi.
- **Baymax** (robot bianco e morbido). Lontano: il nostro è colorato, ha l'antenna e un viso-schermo.
- **Astro Boy** e i robot giapponesi classici. Niente stivali a razzo e niente ciuffo a punte.
- **Supereroe del bambino con il cappuccio a goccia.** Ricorda la forma di Lu, ed è voluto. Non somiglia a Robin (niente mantello giallo con la R) né a Flash (niente fulmine, niente rosso).
- **Simbolo "stella" sul petto.** È una stella a 5 punte piena, generica, senza scritte: non è lo scudo di Capitan America (che ha cerchi rosso-bianco-blu attorno alla stella). Per sicurezza la stella dell'eroe sta su un distintivo bianco con il bordo del colore del mantello, mai su cerchi concentrici.

Nessuna di queste è una copia. Le segnalo perché chi vede i disegni senza contesto potrebbe pensarci. Prima di un uso pubblico (sito, store, stampabili) serve comunque il parere del legale, come per il resto del brand.

## Da decidere, non è una cosa di disegno

- **Tartaruga Turbo**: nome, motto e gadget per il prototipo LUC-231 (proposta di Elena: "Lontra Notizia" oppure "Tartaruga Inchiostro"). Il disegno attuale tiene in mano Leggi per me, mentre in LUC-228 il suo gadget è l'Alfabetiere. Lo ridisegno quando la scelta è fatta.
