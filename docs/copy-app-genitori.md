# Copy dell'app genitori e delle pagine Famiglie (v0.1)

Owner: Giorgio (Copywriter) · Task: LUC-121 · 7 dicembre 2026
Stato: **bozza da approvare**. Paolo approva le frasi "a cosa serve" (§2). Elena rivede tono e G1 (tutto).

## 1. Dove sono i testi

| File | Cosa contiene | Chiavi |
|---|---|---|
| `testi/genitori.it.json` | Tutte le schermate dell'app genitori (roadmap §7.2), frasi "a cosa serve" (TU1), testi fissi TU5-TU9, e le chiavi di Sara (`genitori.online.*`, `genitori.ritrovo.*`, `genitori.feedback.*`, `guide.*`, `notizie.*`, `notifiche.*`) | 273 |
| `testi/famiglie.it.json` | Home rivista con le due porte, viste nuove `app-bambini`, `app-genitori`, `guide`, `notizie` (roadmap §6.1). **Stessi nomi di chiave che Luca usa in `testi/it.json` (LUC-120)**: i valori sostituiscono i suoi testi provvisori; le chiavi che lui non ha ancora sono proposte in più | 90 |

**Perché file separati.** `node tools/testi.mjs controlla` segnala ogni chiave di `it.json` che l'HTML o il JS non usano. Luca sta costruendo le viste in LUC-120: oggi `controlla` fallisce per le sue chiavi nuove, non ancora collegate all'HTML. Non tocco `it.json` né `index.html` mentre lui ci lavora. Quando le viste sono pronte, Luca copia i valori di `famiglie.it.json` in `it.json` e lancia `node tools/testi.mjs allinea`. L'app genitori (Matteo, LUC-118) mette le sue chiavi in `testi/genitori-app.it.json`. I valori vanno presi da `genitori.it.json`.

**Cambi ai testi provvisori del sito (in `famiglie.it.json`):** `appgen.vede.4` dice anche le partite finite. `appgen.nonvede.4` è "Non sai mai a che ora usa l'app": con "vedi solo il giorno" sembrava esserci una vista per giorno, contro TU2. `appgen.nonvede.5` aggiunge le faccine (§0.1.3). `appgen.qr.cifrato` usa "viaggia" al posto di "va cifrato", che si poteva leggere come "deve". `appbimbi.chat.adulto` è stata accorciata. `appbimbi.dati.3` dice "giochi e strumenti". `home.porte.genitori.testo` cita anche l'app per i genitori. In più ci sono la riga TU (`appgen.riepilogo.*`), i blocchi "due app" in home e quelli "senza account" per guide e notizie. Per coerenza con l'app, `guide.rivista` in `it.json` va cambiata da "Riletta da {nome}" a "Rivista da {nome}".

Segnaposto tra graffe: `{n}`, `{nome}`, `{data}`, `{inizio}`, `{fine}`, `{tema}`, `{ora}`, `{giorno}`. Plurali: chiave `.uno`/`.una` per il singolare.

## 2. Frasi "a cosa serve" (TU1) — per Paolo

Regole che ho seguito: una frase sola, verbo "allena" per i giochi (come l'esempio di TU1); per gli strumenti dico cosa **fa** e perché è comodo, mai che "migliora" qualcosa. Niente "potenzia", "recupera", "migliora la lettura". Coerenti con `metodo.giochi.*` e `metodo.attrezzi.*` del sito, già approvati.

| Codice | Nome | Frase |
|---|---|---|
| `game:bdpq` | Specchio | Allena a riconoscere le lettere che si somigliano: b, d, p e q. |
| `game:syl` | Treno delle sillabe | Allena ad ascoltare una parola e a mettere in fila le sue sillabe. |
| `game:ten` | Cornice del 10 | Allena a vedere le quantità a colpo d'occhio, a gruppi di cinque e di dieci. |
| `game:orecchio` | Orecchio fino | Allena ad ascoltare i suoni che si somigliano, come in pala e palla. |
| `game:pezzetti` | Parole a pezzetti | Allena a unire i pezzi di una parola per leggerla tutta intera. |
| `game:rana` | Salta la rana | Allena a capire dove sta un numero sulla linea dei numeri. |
| `tool:read` | Leggi per me | Legge il testo ad alta voce, così può capirlo anche quando leggere da solo stanca. |
| `tool:ruler` | Righello di lettura | Mostra una riga alla volta, per non perdere il segno mentre legge. |
| `tool:pita` | Tavola pitagorica | Dà i risultati delle tabelline, così può pensare al problema senza fermarsi sul calcolo. |
| `tool:font` | Lettere comode | Permette di scegliere il carattere, la grandezza e lo spazio tra le lettere più comodi per leggere. |
| `tool:lista` | La mia lista | Aiuta a mettere in ordine i compiti e a vedere quelli già fatti. |

Orecchio, pezzetti e rana arrivano dopo la v1: le frasi sono pronte per quando il codice esiste. Sotto ogni strumento l'app mostra la frase fissa di TU6.

**Approvate da Paolo (LUC-126)**, con 5 correzioni già applicate (syl, read, ruler, pita, font). "Cornice del 10" resta "a gruppi di cinque e di dieci": il gioco ha anche i livelli fino a 20 e gli amici del 10.

## 3. Testi fissi presi parola per parola

- TU5 → `genitori.bambino.vuota` e `genitori.oggi.bambino.vuota`
- TU6 → `genitori.bambino.strumenti.diritto`
- TU8 → `genitori.bambino.parlane.testo`
- TU9 → `genitori.bambino.avviso`
- Frase per il bambino (§0.1) e frase dopo lo scollegamento: citate in `genitori.cosa.bambinolosa` e `genitori.scollega.bambino`.
- Testi validati da Elena e Paolo nel documento di Sara: avviso del feedback, "Il tuo messaggio è importante…", "La Piazza è aperta", fuori fascia (dalla 1.3 del regolamento la Piazza è controllata h24: il testo di notte è `genitori.online.fuorifascia`, T5, LUC-198), ritrovo spostato, apertura "Domande allo Psicologo", articolo vecchio, frase prima dei numeri di emergenza negli articoli.

## 4. G1: le occorrenze da controllare a mano

La ricerca delle parole di G1 trova **"diagnosi" due volte**, sempre nella frase di Elena (TU9): "Non è una valutazione né una diagnosi". È una negazione che informa, come in `docs/copy-sito.md` §6b. Le lascio. Ho tolto "A cura del Team Lucciola" (la ricerca trova "cura") e scritto "Scritta dal Team Lucciola".

Lunghezza: frasi brevi, di solito entro 15 parole (G2 anche per i genitori). Eccezioni nel §6.

## 5. Cosa ho scelto io (da confermare)

1. **"Il mio bambino"** è il nome della schermata nella spec. Se il genitore dà un nome al profilo, il titolo diventa "La settimana di {nome}" (il nome resta sul suo telefono).
2. **"Dacci un consiglio"** è il nome unico del feedback (spec §7.2). Sara proponeva anche "Suggerisci un miglioramento": due nomi per la stessa cosa confondono.
3. **Scheda "Oggi"** (deciso da Elena, LUC-127): niente numero. "Questa settimana ha usato: {elenco}." Nomi in **ordine alfabetico**, mai per minuti. Oltre 3 nomi: "e altri ancora" (`genitori.oggi.bambino.altri`).
4. **Notifica del riepilogo settimanale (TU7)**: il testo push è generico ("C'è una novità su Lucciola."), l'email dice solo che il riepilogo è nell'app. Nessun dato del bambino esce dall'app.
5. **Consenso art. 9 prima del collegamento** (`genitori.collega.consenso.*`): bozza in parole semplici, va rivista dal legale (R-9).
6. **Niente "ultima sincronizzazione"** in nessun testo (§0.1).

## 6. Revisioni chiuse

**Paolo (LUC-126):** ok sulle 11 frasi TU1, con le correzioni del §2.

**Elena (LUC-127):** ok sul tono, con correzioni vincolanti, tutte applicate:
- Niente numero di partite: si mostrano solo le lucciole (`genitori.bambino.partite*` tolte). `cosa.vedi.3` e `appgen.vede.4`: "una per ogni partita finita".
- "Usato {n} giorni" tolto per sempre: nella settimana non ci sono giorni, né in numero né in nome (TU2, TU4).
- **"Respira con Lu" resta fuori dal riepilogo**, come la chat. Non fa partire l'invio. Detto al genitore in `genitori.cosa.nonvedi.7` e `appgen.nonvede.6`.
- Riscritte: `cosa.nonvedi.1`, `bambino.ritardo.14giorni`, `oggi.bambino.noncollegato`, `ritrovo.spostato` (ora con `{giorno}`), `feedback.ricontatto`, `appgen.nonvede.perche`, `appbimbi.dati.3`, `appgen.lead`, `home.dueapp.titolo`.
- Ore: oltre 60 minuti, "circa un'ora" (`genitori.bambino.ora`) o "circa {n} ore" (`genitori.bambino.ore`), arrotondato alla mezz'ora.
- Per Matteo: cambiando settimana non si mostra mai una differenza (TU3). Il promemoria settimanale parte sempre lo stesso giorno, anche se la settimana è vuota.

**Lunghezza:** due frasi date dai revisori superano 15 parole (`bambino.ritardo.14giorni`, `tool:font.serve`). Le ho lasciate parola per parola.

## 7. Punti aperti

- **Codice dello strumento lista:** le chiavi ora usano `tool:lista`, come `js/legame.js` che manda il riepilogo.

- **Testi dell'app del bambino** per l'area "Per i grandi" (QR, codice breve, icona "I tuoi grandi vedono…") non sono in questo task. Se nessuno li ha, li scrivo io in `testi/app.it.json`.
- **Chiavi di `testi/it.json` da rivedere** quando si rifà la home: `home.sito.*` e `home.spazi.*` (non citano l'app genitori), `metodo.pilastri.genitori.*`, `nav.app` ("Apri l'app": con due app va detto quale).
