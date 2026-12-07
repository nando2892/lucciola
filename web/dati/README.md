# Dati pubblicati (sito e app genitori)

Contenuti come dati, non come testi dell'interfaccia (G8). Sito e app genitori leggono **gli stessi file**: si pubblica una volta sola (roadmap F4).
Regola fissa: **niente segnaposto e niente contenuti finti**. Se un file è vuoto, la pagina lo dice in modo onesto.

## `professionisti.json` — "Trova un professionista" e Spazio psicologia (F5, Y5, §6.3)

Ci entra solo chi ha passato la **verifica manuale** (Albo, identità, accordo firmato: PR3). Il sito mostra una scheda solo se ha tutti i campi obbligatori.

```json
[{"nome":"Dott.ssa Anna Esempio","cognome":"Esempio","titolo":"Psicologa","ordine":"Ordine degli Psicologi della Lombardia",
  "albo":"12345","regione":"Lombardia","verifica":"https://… (pagina dell'Albo)",
  "citta":"Milano","modalita":"studio|online|entrambi","contatto":"email oppure https://…",
  "dsa":"Due righe su come lavora con i DSA (rilette: stesse regole delle guide)","colloquio":false}]
```

- Obbligatori: `nome`, `titolo` (professione), `ordine`, `albo`, `regione` (nome o id, es. `valle-d-aosta`), `verifica` (link `https://` all'Albo).
- `cognome` serve per l'ordine alfabetico; senza, si usa l'ultima parola del nome.
- `colloquio: true` solo per chi riceve le richieste di colloquio di orientamento (blocco "Chi vi risponde"). Senza nessuno con `colloquio: true` il modulo resta chiuso.
- Mai: stelle, recensioni, "in evidenza", prezzi.

## `guide/<lingua>/indice.json` e `guide/<lingua>/<id>.json` — Guide (BL1-BL6)

`indice.json`: `[{"id":"pdp-spiegato-semplice","titolo":"…","sommario":"…","data":"AAAA-MM-GG","riletta_il":"AAAA-MM-GG"}]`

`<id>.json` (id: solo lettere minuscole, numeri e trattini):

```json
{"id":"pdp-spiegato-semplice","titolo":"Il PDP spiegato semplice","inbreve":["…","…","…"],
 "sezioni":[{"titolo":"…","testo":"Paragrafo.\n\nAltro paragrafo.","punti":["…"]}],
 "autore":"team",
 "riletta_da":{"nome":"…","professione":"Psicologa","ordine":"…","albo":"…","regione":"…","verifica":"https://…"},
 "data":"AAAA-MM-GG","riletta_il":"AAAA-MM-GG","prossima_revisione":"AAAA-MM-GG",
 "fonti":[{"nome":"Legge 170/2010","url":"https://…"}],"conflitto":"Nessun conflitto di interessi.","tema_emotivo":false}
```

- `autore`: `"team"` oppure una persona con gli stessi campi di `riletta_da` (verificabile).
- Una guida esce solo con `riletta_da` completo (professionista reale con Albo, mai un agente: R-15).
- Dopo 12 mesi da `riletta_il` (o `data`) compare l'avviso "alcune informazioni potrebbero essere cambiate"; dopo 18 mesi la guida non si vede più.
- `tema_emotivo: true` aggiunge in fondo la frase calma e i numeri di aiuto (§3.3).

## `notizie/<lingua>.json` — Notizie (NL1-NL6)

```json
[{"id":"…","zona":"italia","titolo":"…","testo":"…","fonte":{"nome":"AID","url":"https://…"},
  "data":"AAAA-MM-GG","scadenza":"AAAA-MM-GG"}]
```

- `zona`: `italia`, una regione (`lombardia`, `valle-d-aosta`…) o una delle 14 città metropolitane (`milano`, `reggio-calabria`…). Elenco in `js/zone.js`.
- Le notizie scadute non si vedono. Una regione si mostra con almeno 2 notizie valide, una città con almeno 1; altrimenti compare il messaggio onesto e le notizie da tutta Italia.
