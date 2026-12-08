# Testi: specialista, Piazza con IA h24, trasparenza IA (LUC-198)

Fonte: decisioni del Titolare dell'8 dicembre in LUC-193 (D3 a e b). Autore dei testi: Giorgio.
Stato: **bozza.** I testi sensibili (segnati con ⚠) aspettano l'ok di Elena (LUC-194). I testi della Piazza aspettano la lista di Sara (LUC-195): se la sua lista dice altro, vale la sua e io riallineo.

## 1. Cosa è già cambiato nei file dei testi

Sono cambiati solo i **valori**. Le chiavi restano uguali, così il codice continua a funzionare. Pagine e `web/` riallineate con `node tools/testi.mjs allinea`, `tools/sync-genitori.mjs` e `tools/sync-web.sh`.

### "Domande allo psicologo" → "Domande allo specialista"
Restano 2 domande al mese e la risposta entro 3 giorni (`genitori.app.domande.tempo`, non toccato).

| Chiave | Testo nuovo |
|---|---|
| `genitori.app.domande.voce` | Fai una domanda allo specialista |
| `genitori.app.domande.titolo` | Domande allo specialista |
| `genitori.app.domande.intro` | … Ti risponde per iscritto lo specialista di Lucciola. |
| `genitori.app.domande.consenso.testo` ⚠ | Aggiunto: un'IA aiuta a preparare la bozza, la risposta la controlla, la corregge e la firma sempre lo specialista. |
| `genitori.app.domande.limiti.testo` | Lo specialista di Lucciola, iscritto all'Albo della sua professione. "lo specialista che segue tuo figlio" diventa "chi segue già tuo figlio" (per non confondere le due cose). |
| `genitori.app.domande.pausa.attesa` | lo specialista non può rispondere |
| `genitori.app.domande.risposta.titolo` | Risposta dello specialista |
| `genitori.app.domande.risposta.firma` | `{nome}, {professione} · {albo}, iscrizione n. {numero}` (prima c'era solo l'Albo degli psicologi). Chiave non ancora usata dal codice. |
| `mod.report.domande`, `mod.coda.tipo.domanda`, `mod.dom.titolo.pagina`, `mod.dom.marchio`, `mod.dom.spente`, `mod.dom.solopsicologo` | "psicologo" → "specialista" |
| `piazza.email.domanda.reperibile.corpo` | sentite lo specialista |

### Ruolo nella moderazione: "Psicologo" → "Specialista"
`piazza.etichetta.psicologo`, `piazza.motivo.richiesta_psicologo`, `mod.azione.nome.passa_psicologo`, `mod.azione.nome.richiesta_chiusura`, `mod.coda.passata`, `mod.liste.sololettura`, `mod.origine.richiesta_chiusura`, `mod.passa`, `mod.passa.ok`, `mod.prio.D` ⚠.
I nomi delle chiavi con `psicologo` restano: sono codice (Luca, LUC-197).

### Guide firmate dallo specialista
- `appgen.altro.guide` (in `it.json` e `famiglie.it.json`): Escono solo dopo che uno specialista iscritto all'Albo li ha letti, corretti e approvati.
- `guide.lead`: Ogni guida esce solo dopo che uno specialista iscritto all'Albo l'ha letta, corretta e firmata.

### Piazza h24
| Chiave | Testo nuovo |
|---|---|
| `piazza.moderazione` | Un'intelligenza artificiale (IA) controlla ogni messaggio prima che esca, giorno e notte. I casi gravi li decide sempre una persona del team. |
| `appgen.altro.piazza` (`it.json`, `famiglie.it.json`) | … Un'intelligenza artificiale (IA) controlla ogni messaggio prima che esca, giorno e notte. |
| `reg.noi.1` | … Lo pubblica, lo blocca o lo tiene fermo. |
| `reg.noi.3` ⚠ | Se un messaggio ci preoccupa, resta fermo e avvisiamo subito una persona del team. Le decisioni sui casi gravi le prende sempre una persona. |
| `reg.descrizione` | … e come la moderiamo. |
| `genitori.online.fuorifascia` | Di notte non mostriamo quante persone ci sono. L'IA controlla i messaggi anche adesso. In pericolo chiama il 112. |
| `piazza.avviso.dati` | … Se lo lasciate, il messaggio non esce subito: prima lo controlliamo. |
| `piazza.esito.revisione` | Il messaggio non è ancora pubblicato: prima lo legge una persona del team. Può volerci un po' di tempo. |
| `piazza.esito.revisione.dati` | … il messaggio resta fermo finché una persona del team non lo legge. |
| `piazza.segnala.grazie` | Abbiamo ricevuto la segnalazione e la controlliamo. |
| `piazza.segnala.grazie.5` ⚠ | Abbiamo avvisato subito una persona del team. Se c'è un pericolo adesso, non aspettare: chiama il **112**. … |
| `piazza.modello.M4` ⚠ | … lo specialista del nostro team può scriverti e dirti a chi rivolgerti. |

**Regola usata ovunque:** non scriviamo mai che una persona legge tutto in tempo reale. Legge un'IA; i casi gravi li decide una persona; non promettiamo tempi per la persona. Il 112 resta sempre dove c'era.

Anche `docs/copy-sito.md` §5.1 è aggiornato con la riga nuova.

## 2. Testi nuovi, non ancora usati dal codice

Sono in **`testi/specialista-ia.it.json`**, separati dal codice (G8). Non li ho messi in `it.json` o `genitori-app.it.json` perché `tools/testi.mjs controlla` blocca le chiavi mai usate. Quando Luca (LUC-196, LUC-197) e Matteo (LUC-199) li collegano, spostano le chiavi nel file giusto e cancellano quelle da qui.

| Gruppo | Chiavi | Per chi |
|---|---|---|
| Stati del messaggio: pubblicato, bloccato, fermo, IA non disponibile | `piazza.esito.pubblicato`, `piazza.esito.bloccato`, `piazza.esito.bloccato.dati`, `piazza.esito.bloccato.errore`, `piazza.esito.bloccato.rileggi(.ok)`, `piazza.esito.trattenuto`, `piazza.esito.ia_ferma`, `piazza.ia.ferma.avviso`, `piazza.mio.stato.*` | Luca, Matteo; contenuto da confermare con Sara |
| Riga breve sotto la Piazza | `piazza.ia.riga` | Matteo |
| Trasparenza accanto alla firma ⚠ | `guide.firma.ia`, `genitori.app.domande.risposta.ia` | Luca, Matteo; frase finale di Elena (AI Act art. 50) |
| Chi è lo specialista | `genitori.specialista.chi.titolo`, `.1`-`.4` | Matteo (app genitori) e sito |
| Come usiamo l'IA ⚠ | `genitori.ia.come.titolo`, `.1`-`.5`, `genitori.ia.come.dati` | Matteo e sito |
| Domanda fuori competenza ⚠ | `genitori.app.domande.fuori_competenza` | Luca; regola di Elena |

Note:
- `piazza.esito.trattenuto` è uguale al nuovo `piazza.esito.revisione`: se il codice tiene la chiave vecchia, quella nuova si può cancellare.
- `piazza.esito.bloccato.errore` e `…rileggi` servono solo se Sara prevede il "chiedi di rileggerlo". Se no, si cancellano.
- `genitori.ia.come.dati` **non si pubblica** finché il legale e il Titolare non scelgono il fornitore (UE, contratto GDPR).
- "Fermo" al posto di "trattenuto": parola più semplice per i genitori. Nei testi interni dei moderatori resta "in revisione".

## 3. Cosa non ho cambiato, e perché

| Cosa | Perché | Chi decide |
|---|---|---|
| `mod.prio.R` "In revisione: entro 2 ore dalle 8 alle 22" | Tempi dei moderatori: dipendono dal nuovo regolamento | Sara (LUC-195) |
| `genitori.online.team` "Oggi c'è un moderatore in turno" | Lo stato "Il team è qui" dipende dagli orari nel codice (`piazza/src/orario.js`) | Sara, Luca |
| `mod.piazza.intro` (turni, modalità protetta) | Solo "Psicologo" → "Specialista"; i turni li riscrive Sara | Sara |
| **Spazio psicologia** (`psi.*`, `home.sito.lead`, `home.spazi.famiglia.d`, `piazza.nomedico`, `reg.3.d`…) | È il colloquio di orientamento con uno psicologo, non le Domande. Se lo specialista unico non è psicologo, queste promesse non sono vere | **Chiara / Titolare**: vedi domanda sotto |
| `genitori.app.report.*.terapista.chi` | Elenco di professioni per il report: resta | — |
| Nomi di chiavi, commenti nel codice, `psicologo/` e `js/psicologo.js` | Codice | Luca (LUC-197) |
| `docs/piazza-regolamento.md`, `docs/privacy-inventario.md`, `docs/roadmap-v1.md` | Documenti di Sara, Elena e Chiara | loro |

## 4. Per Elena (ok sui testi ⚠)
1. `genitori.app.domande.consenso.testo`: basta dire che un'IA aiuta a preparare la bozza, o serve un consenso a parte per l'IA sui dati della salute?
2. Frase di trasparenza (`guide.firma.ia`, `genitori.app.domande.risposta.ia`): ho usato le parole del Titolare. Va bene per l'AI Act art. 50?
3. `genitori.app.domande.fuori_competenza` e `piazza.modello.M4`: vanno bene con la tua regola sulle domande fuori competenza?
4. `mod.prio.D` "lo Specialista contatta entro 24 ore": se lo specialista non è psicologo, va bene per i casi delicati?
5. `genitori.ia.come.*` e `genitori.specialista.chi.*`: niente promesse cliniche?

## 5. Per Chiara / Titolare
Lo **Spazio psicologia** promette "un colloquio con uno psicologo". Con un solo specialista che può essere logopedista, TNPEE o neuropsichiatra, resta così (con psicologi della rete professionisti) o va cambiato?
