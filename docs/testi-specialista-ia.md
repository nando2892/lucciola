# Testi: specialista, Piazza con IA h24, trasparenza IA (LUC-198)

Fonte: decisioni del Titolare dell'8 dicembre in LUC-193 (D3 a e b). Autore dei testi: Giorgio.
Stato: **bozza.** I testi sensibili (segnati con ⚠) aspettano l'ok di Elena (LUC-194). I testi della Piazza seguono il regolamento 1.3 di Sara (`docs/piazza-regolamento.md` §1, §9 e la lista T1-T16 del §10, LUC-195).

## 1. Cosa è già cambiato nei file dei testi

Sono cambiati solo i **valori**. Le chiavi restano uguali, così il codice continua a funzionare. Pagine e `web/` riallineate con `node tools/testi.mjs allinea`, `tools/sync-genitori.mjs` e `tools/sync-web.sh`.

### "Domande allo psicologo" → "Domande allo specialista"
Restano 2 domande al mese e la risposta entro 3 giorni (`genitori.app.domande.tempo`, non toccato).

| Chiave | Testo nuovo |
|---|---|
| `genitori.app.domande.voce` | Fai una domanda allo specialista |
| `genitori.app.domande.titolo` | Domande allo specialista |
| `genitori.app.domande.intro` | … Ti risponde per iscritto lo specialista di Lucciola. |
| `genitori.app.domande.consenso.testo` ⚠ | Come chiede Elena (`docs/bozze-ia-specialista.md` §4 punto 4): prima copriamo i dati che fanno riconoscere, poi l'IA prepara una prima versione, lo specialista la legge, la corregge e la firma. Se c'è un pericolo l'IA non prepara niente. |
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

### Piazza h24 (lista T1-T15 di Sara, regolamento §10)
| # | Chiave | Testo nuovo |
|---|---|---|
| T1 | `piazza.moderazione` | Controllata 24 ore su 24. Un'intelligenza artificiale (IA) legge ogni messaggio prima che esca. I casi gravi li legge sempre una persona del team. C'è anche uno specialista di riferimento. |
| T2 | `appgen.altro.piazza` (`it.json`, `famiglie.it.json`) | … Controllata 24 ore su 24: un'IA legge ogni messaggio prima che esca, i casi gravi li legge una persona. |
| T3 | `reg.noi.1`-`reg.noi.7` | La lista "Cosa facciamo noi" del regolamento §1 (7 punti; aggiunti `reg.noi.5`-`7` e i 3 `<li>` in `regolamento.html`). `reg.descrizione`: "… e come la controlliamo." |
| T4 | `genitori.online.team` | Un'IA legge ogni messaggio prima che esca. I casi gravi li legge una persona. |
| T5 ⚠ | `genitori.online.fuorifascia` | La Piazza è aperta. Di notte rispondono meno genitori, ma l'IA controlla i messaggi anche adesso. In pericolo chiama il 112. |
| T6 | `piazza.segnala.grazie` | Grazie. La legge una persona del team. |
| T7 ⚠ | `piazza.segnala.grazie.5` | Testo del regolamento §4.1: avviso subito a una persona, 112, 19696, 114. |
| T8 | `piazza.esito.revisione` | §9.4 A (salvato, lo legge una persona, di solito entro 12 ore). |
| T8 | `piazza.esito.revisione.dati` | §9.3, motivo "dati di un bambino". |
| T8 | `piazza.esito.revisione.protetta` | §9.6 (il controllo automatico non funziona, 112, 19696, 114). |
| T8 ⚠ | `piazza.esito.revisione.rischio` + `piazza.rischio` | §9.5: il riquadro con i numeri (`piazza.rischio`, tolto "leggerà al più presto") e "Il tuo messaggio è importante… Una persona del team ti risponde." |
| T8 | `piazza.modalita.protetta` | Avviso del §8 A3: "In questo momento i messaggi escono più lentamente…" |
| T9 | `piazza.avviso.dati` | Ci sembra di vedere un nome, un numero o un link. Lo togli? … Finché c'è, il messaggio non esce: puoi toglierlo o chiedere a una persona. |
| T10 | `piazza.etichetta.moderatore`, `piazza.cita.nascosto`, `piazza.modificato.moderatore` | Team Lucciola / Messaggio nascosto dal team. / modificato dal team |
| T11 | `mod.prio.R` | Trattenuti: entro 12 ore |
| T12 | `mod.piazza.intro`, `piazza.motivo.turno_scoperto`, `piazza.motivo.turno_coperto` | Testo del §8 (IA ferma da 15 minuti, nessun reperibile, sola lettura dopo 12 ore); "nessun reperibile", "reperibile di nuovo raggiungibile". |
| — | `piazza.email.psicologo.corpo` | "Un moderatore vi ha passato un caso" → "Vi è arrivato un caso della Piazza." |
| T13 | `docs/copy-sito.md` §5.1 | Come T1. |
| T14 | `docs/piazza-settimana-01.md` | Premi "Segnala": una persona del team riceve subito un avviso. |
| T15 | `docs/copy-app-genitori.md` | Nota: niente più "fuori fascia" di moderazione, il testo di notte è T5. |

**Regola usata ovunque:** legge un'IA, i casi gravi li legge una persona. Mai "moderato da educatori", mai "una persona ti risponde subito", nessun tempo nei P0. Nei testi per il genitore niente *bloccato, rifiutato, violazione, rischio…* (§9.1). Il 112 resta sempre dove c'era.

**Dove mi sono discostato dalla proposta di Sara:**
- `reg.noi.2`: Sara scrive "lo legge sempre una persona, a ogni ora". Ho scritto "**avvisiamo subito una persona del team**, a ogni ora": è quello che succede davvero (l'avviso parte subito, come in §4.1). Con la modalità protetta B un P0 può restare fermo finché torna una persona, quindi "lo legge a ogni ora" sarebbe una promessa.
- `piazza.esito.revisione.protetta`: Sara lo collega al §9.6 (IA ferma). Ma la modalità protetta B (IA attiva, nessun reperibile) usa la stessa chiave e lì "il controllo automatico non funziona" non è vero. Proposta: Luca usa `piazza.esito.iaferma` per A e tiene `revisione.protetta` per B, con il testo del §9.4 A senza "entro 12 ore".
- T13, riga "si mostra solo quando la Piazza è aperta" (`docs/copy-sito.md` §5.2): non l'ho cambiata. Lì "aperta" vuol dire "lanciata" (versione lista d'attesa), non l'orario.
- Nei valori delle chiavi già usate dal codice non ho messo il grassetto (`**…**`) del §9: non so se il codice lo mostra. Nelle chiavi nuove c'è.

T16 (codice: `piazza/src/orario.js`, `dal-vivo.js`, commenti con "moderatore in turno" e "8-22") è di Luca (LUC-196).

Anche `docs/copy-sito.md` §5.1 è aggiornato con la riga nuova.

## 2. Testi nuovi, non ancora usati dal codice

Sono in **`testi/specialista-ia.it.json`**, separati dal codice (G8). Non li ho messi in `it.json` o `genitori-app.it.json` perché `tools/testi.mjs controlla` blocca le chiavi mai usate. Quando Luca (LUC-196, LUC-197) e Matteo (LUC-199) li collegano, spostano le chiavi nel file giusto e cancellano quelle da qui.

| Gruppo | Chiavi | Per chi |
|---|---|---|
| Pubblicato (§9.2) | `piazza.esito.pubblicato` | Luca, Matteo |
| Non uscito, da cambiare (§9.3) | `piazza.esito.blocca.titolo`, `.dati`, `.contatti`, `.parole`, `.pubblicita`, `.nome`, `.comune`, `.nota`, pulsanti `.cambia` e `.chiedi`, `.parte` (lettore di schermo) | Luca, Matteo |
| Dopo "Chiedi a una persona" (§9.4 B) | `piazza.esito.chiedi` | Luca, Matteo |
| Trattenuto (§9.4 A) | `piazza.esito.trattenuto`, `.trattenuto.uscito`, `.trattenuto.24h` | Luca, Matteo |
| IA ferma (§9.6) | `piazza.esito.iaferma`, `.iaferma.dopo`; l'avviso in testa è `piazza.modalita.protetta` | Luca, Matteo |
| Etichette "Solo tu lo vedi" (§9.1, 9.4, 9.6) | `piazza.etichetta.solotu`, `.solotu.persona`, `.solotu.iaferma` | Luca, Matteo |
| Motivo nel registro (§8) | `piazza.motivo.ia_ferma` | Luca |
| Riga breve sotto la Piazza | `piazza.ia.riga` | Matteo |
| Trasparenza accanto alla firma | `trasparenza.ia.firma`: riga definitiva di Elena (§3.2). Solo se c'era una bozza IA; sotto il titolo di guide e notizie, sopra la firma nelle risposte; mai nella Piazza, nel report o nell'app del bambino | Luca, Matteo |
| Chi risponde, nel riquadro "Prima di scrivere" (Elena §2.4) | `genitori.app.domande.limiti.chi`, più `.limiti.chi.orientamento` solo con logopedista o TNPEE | Matteo |
| Come lavoriamo (Elena §3.2) | `come.lavoriamo.ia` ("senza di lui" → "senza la sua firma": lo specialista può essere una donna) | sito |
| Chi è lo specialista | `genitori.specialista.chi.titolo`, `.1`-`.4` | Matteo (app genitori) e sito |
| Come usiamo l'IA ⚠ | `genitori.ia.come.titolo`, `.1`-`.5`, `genitori.ia.come.dati` | Matteo e sito |
| Domanda fuori competenza ⚠ | `genitori.app.domande.competenza`: testo di Elena §2.3, parole semplificate (NPIA spiegata). Segnaposto `{professione}`, `{temi_competenza}`, `{tema_emotivo}` | Luca |

Note:
- `piazza.esito.trattenuto` è uguale a `piazza.esito.revisione` (con il grassetto): se il codice tiene la chiave vecchia, quella nuova si può cancellare.
- Le chiavi sono quelle proposte da Sara in T8. Tolte le mie vecchie `piazza.esito.bloccato*`, `piazza.mio.stato.*`, `piazza.ia.ferma.avviso`: usavano "bloccato" e "non pubblicato", parole che il §9.1 vieta.
- Per il P0 non servono chiavi nuove: il riquadro è `piazza.rischio`, la frase sotto è `piazza.esito.revisione.rischio`, l'etichetta è `piazza.etichetta.solotu.persona`.
- `genitori.ia.come.dati` **non si pubblica** finché il legale e il Titolare non scelgono il fornitore (UE, contratto GDPR).
- Nei testi per il genitore la parola è "salvato" e "non è ancora uscito" (§9.1). "Trattenuto" resta solo nei testi interni.

## 3. Cosa non ho cambiato, e perché

| Cosa | Perché | Chi decide |
|---|---|---|
| **Spazio psicologia** (`psi.*`, `home.sito.lead`, `home.spazi.famiglia.d`, `piazza.nomedico`, `reg.3.d`…) | È il colloquio di orientamento con uno psicologo, non le Domande. Se lo specialista unico non è psicologo, queste promesse non sono vere | **Chiara / Titolare**: vedi domanda sotto |
| `genitori.app.report.*.terapista.chi` | Elenco di professioni per il report: resta | — |
| Nomi di chiavi, commenti nel codice, `psicologo/` e `js/psicologo.js` | Codice | Luca (LUC-197) |
| `docs/piazza-regolamento.md`, `docs/privacy-inventario.md`, `docs/roadmap-v1.md` | Documenti di Sara, Elena e Chiara | loro |

## 4. Per Elena (ok sui testi ⚠)
1. `genitori.app.domande.consenso.testo`: riscritto con il tuo §4 punto 4. "Copriamo i nomi e gli altri dati" va bene per "dati coperti"?
2. ✅ Riga di trasparenza: presa uguale dal tuo §3.2 (`trasparenza.ia.firma`).
3. `genitori.app.domande.competenza`: ho solo spiegato la sigla NPIA. `piazza.modello.M4` va bene con la tua regola?
4. `mod.prio.D` "lo Specialista contatta entro 24 ore": se lo specialista non è psicologo, va bene per i casi delicati?
5. `genitori.ia.come.*` e `genitori.specialista.chi.*`: niente promesse cliniche?
6. Piazza (regolamento §9.5, T5, T7): riquadro P0 e frase "Una persona del team ti risponde", conferma del motivo 5, testo di notte (il numero dei connessi resta nascosto?). Sara propone anche "Hai fatto bene a scriverlo." sotto il P0: per me va bene, se sei d'accordo lo aggiungo.

## 5. Per Chiara / Titolare
Lo **Spazio psicologia** promette "un colloquio con uno psicologo". Con un solo specialista che può essere logopedista, TNPEE o neuropsichiatra, resta così (con psicologi della rete professionisti) o va cambiato?
