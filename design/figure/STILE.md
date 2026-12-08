# Figure di giochi e Alfabetiere: stile

> LUC-238 · Sofia, 8 dicembre 2026. Vale per tutte le figure in `img/fig/`, in tutte le fasce (A, B, C).
> Modello: le 18 figure del prototipo (palla, gatto, mela, tazza, luna, cavallo, ragno, foglia, pesce, chiave, funghi, cipolla, bambino-cane, zaino, gatti-ciotole, ape, sole, citta).

## Regole

- **Un solo stile per A, B e C.** In B e C niente infantile (nota di Elena): niente occhioni, niente guance rosa sugli oggetti, niente faccine sulle cose.
- File `img/fig/<chiave>.svg`, `viewBox="0 0 120 120"`, `<title>` = testo alternativo (`alt` in `dati/figure.json`). Il disegno sta tra 6 e 114.
- **Filo navy `#1C2340` da 3** (a 120 px) intorno a ogni forma, punte e angoli tondi. Dettagli interni da 2.
- **Tinte piatte**, solo i colori dei token (`design/lucciola-tokens.css`, anche i colori `--lc-fig-*`). Niente sfumature, ombre, trasparenze.
- **Nessuna lettera e nessun numero** dentro la figura (regola SU1 di Pesca il suono). Insegne, libri, calendari: righe al posto delle scritte.
- **Animali:** occhi a punto (navy, raggio 2,5–3), niente bocca o bocca piccola. Solo **ragno** e **drago** possono sorridere (Elena, G4: tanti bambini hanno paura dei ragni).
- **Persone:** testa tonda, occhi a punto, sorriso piccolo da 2. Pelle `--lc-fig-pelle` e `--lc-fig-pelle-scura`, alternate.
- **Riflesso:** una sola curva bianca da 3–4 sugli oggetti lucidi (mela, palla, sole). Facoltativo.
- **Code, manici, raggi:** tubo a due strati (navy 9–12, sopra la tinta 3–6), così hanno il bordo come il resto.
- **Niente sfondo:** la carta del gioco mette il suo. Una riga di terra da 2 solo se serve a capire la scena.
- Leggibile a **56 px** (carta piccola): poche forme grandi, dettagli che si possono perdere.
- File piccoli: meno di 6 KB, si controlla con `python3 -I design/figure/controlla.py`.

## Coppie che devono distinguersi a colpo d'occhio

Si disegnano insieme e si guardano una accanto all'altra (`design/figure/anteprima.html`, in alto):
pala / palla · note / notte · torri / tori · cappello / capello · pesce / pesche · lago / l'ago · volpe / polpo / pollo · treno / trono / freno · vela / mela / vaso / naso · lana / rana · letto / tetto · torta / porta · foto / moto · palla / pallone · casa / cassa · sera / serra · scala / scarpa / sciarpa · spada / spugna · piuma / puma.

- **palla** = palla da gioco a spicchi colorati; **pallone** = pallone da calcio bianco e navy, più grande.
- **pala** = pala da giardino con il manico lungo.
- **notte** = scena (casa, luna, stelle, cielo blu); **note** = due note musicali.
- **capello** = un solo capello lungo, ondulato, su un pettine; **cappello** = cappello.

## Figure da provare (⚑ in anteprima)

In Pesca il suono la figura *è* la risposta. Paolo (LUC-240, spec giochi §2.6) ha già tolto da B1 *prato, palma, freno, strada, bosco, fiume, fieno, spago, tasca, lama*. Si provano le figure giuste di A1, A3 e B1, quelle incerte di A2 e B3 (*sale* = saliera, *botte*, *lana* = gomitolo) e le riserve (*piuma, tigre*): un adulto dice la parola, il bambino indica la figura tra le 3 dell'item. **Passa** se almeno 3 bambini su 4 la indicano subito (con soli adulti: tutti, senza esitare). Se non passa, la ridisegno una volta; se ancora non passa, l'item si toglie e in B1 entra una riserva. L'elenco è `DA_PROVARE` in `design/figure/elenco.py`.

## Alfabetiere: caselle senza figura

Solo *quota* (spec strumenti §8.5, Nota 3): sola parola, stessa cornice delle altre caselle, icona ascolta, testo alternativo = la parola. Coppie delle doppie con due figure: pala/palla, note/notte, tori/torri, capello/cappello, casa/cassa, sera/serra.
