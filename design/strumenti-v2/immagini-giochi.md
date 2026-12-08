# Immagini per gli item dei giochi (fase 1)

> LUC-223 · Sofia, 8 dicembre 2026 · Per le stime di Matteo e Luca.
> Fonte: colonne "Figura" di `docs/spec-giochi-v2.md` §1.8 e §2.6 (item approvati da Paolo). Conteggio fatto sulle tabelle, non a occhio.

## In breve

| Gioco | Figure diverse | Note |
|---|---|---|
| Completa la parola | **109** | D1 18 · D2 15 · D3 17 · S1 18 · S2 17 · S3 15 · AP 10 · AC 5. Già tolte le 6 che tornano in due famiglie (cappello, gelato, bottiglia, giraffa, bottiglia d'olio, maschera) |
| Pesca il suono | **69** | Tutte le figure di A1, A2, A3, B1, B3 (giuste e "di disturbo"). B2 usa carte con i pallini: nessuna figura |
| Salta sulla linea | **0** | Linea, segnaposto e salto di Lu sono componenti dell'interfaccia (come lo strumento Linea dei numeri) |
| Calcolo con i trucchi | **0** | Cornice del 10, pallini e file sono componenti dell'interfaccia |
| In comune tra i primi due | −17 | palla, pala, notte, gatto, gallo, mucca, mela, luna, cane, topo, rosa, patata, farfalla, pallone, ragno, ape, sole |
| **Totale obbligatorio** | **161** | Senza figura l'item non si usa (§6.2 della spec giochi) |
| Facoltative | +19 | 12 scene per le frasi di H e 7 per le frasi di AC senza figura. La spec le dà come facoltative: si possono fare dopo |
| Sfondi | +2 | Laghetto di Pesca il suono (solo fascia A); sfondo neutro per le carte di B (quasi solo colore) |

**Massimo: 182 disegni** (161 + 19 + 2). Paolo scriveva "circa 190": la differenza sono le figure in comune.

## Stima del mio lavoro (da mettere nella stima generale)

| Tipo | Quante (circa) | Tempo per figura | Totale |
|---|---|---|---|
| Oggetti semplici (palla, chiave, tazza, matita…) | 95 | 15–20 min | 24–32 h |
| Animali (gatto, cigno, ippopotamo, scoiattolo…) | 45 | 30–40 min | 23–30 h |
| Persone e scene (cuoco, scienziata, subacqueo, aula, stazione…) | 21 | 45–60 min | 16–21 h |
| **Obbligatorie** | **161** | | **63–83 h** |
| Facoltative (scene H e AC) + sfondi | 21 | 45 min | ~16 h |

In più: una giornata di prova dello stile su 10 figure, e il giro di controllo con Paolo (parola giusta per la figura) ed Elena (niente infantile in B e C).

## Stile (uguale per tutte le fasce)

- **Un solo stile per A, B e C**: linea navy 3 px (a 120 px), tinte piatte della palette, niente occhioni, niente faccine sugli oggetti; gli animali hanno occhi semplici a punto. Così una figura in comune tra A e B non va disegnata due volte (nota di Elena: in B e C niente infantile).
- File SVG, `viewBox="0 0 120 120"`, colori solo dai token (`design/lucciola-tokens.css`), niente testo dentro la figura (nessuna lettera: regola SU1 di Pesca il suono).
- Nome file = chiave `fig` degli item (`gatto.svg`, `pala.svg`, `notte.svg`); una cartella `img/fig/`.
- Testo alternativo = la parola giusta.

## Coppie che devono distinguersi a colpo d'occhio

Sono il cuore del gioco: le disegno insieme e le mostro a Paolo una accanto all'altra.

- pala / palla · note / notte · torri / tori · cappello / capello · pesce / pesche · lago / l'ago (Completa la parola)
- volpe / polpo / pollo · treno / trono / freno · vela / mela / vaso / naso · lana / rana · letto / tetto · torta / porta · foto / moto (Pesca il suono)

## Figure difficili da riconoscere (da provare prima di disegnarle tutte)

In **Pesca il suono** la figura *è* la risposta: il bambino deve riconoscerla senza leggere. Queste rischiano di essere scambiate per un'altra parola. Le disegno per prime e le proviamo con 3–4 bambini (o almeno con Paolo ed Elena); se non si capiscono, Paolo cambia l'item.

- **freno** (si vede la bici, non il freno) · **fieno** (paglia? erba?) · **spago** (filo? corda?) · **prato** (erba?) · **strada** · **bosco** (albero?) · **fiume** (mare? lago?) · **sale** (la spec dice saliera: ok) · **lama** (coltello o lama-animale: tutti e due si chiamano "lama", va bene, ma scegliamo uno) · **palma** (albero?) · **tasca**.

In **Completa la parola** il problema è minore (Lu dice sempre la parola), ma la figura non deve suggerire un'altra parola: **borsa di cuoio** (si dice "borsa"), **lavagna con un'aula** per *lezione*, **ampolla** per *pozione*, **stazione dei treni**, **squadra con le maglie uguali**.

## Ordine di lavoro proposto

1. **Prototipo LUC-231 (18):** palla, gatto, mela, tazza, luna, cavallo · ragno, foglia, pesce, chiave, funghi, cipolla · bambino con un cane, zaino, due gatti con le ciotole, ape, sole, città. (*zaino* non è nelle tabelle di §1.8: è la figura scelta per H-04 nel prototipo.)
2. **Fascia A** (D1, D2, Pesca A1–A3): ~70, molte in comune.
3. **Fascia B** (S1, S2, Pesca B1, B3): ~65.
4. **Fascia C** (D3, S3, AP, AC): ~45.
5. Facoltative e sfondi.

## Per gli strumenti (non è nella domanda, ma pesa sulla stessa persona)

| Cosa | Quante | Note |
|---|---|---|
| Alfabetiere: parola d'esempio di ogni lettera | 26 | ape, barca, casa… yogurt (§8.4). Una decina in comune con i giochi |
| Suoni difficili: parole d'esempio | ~55 disegnabili su 62 | ~20 in comune con i giochi. **Non disegnabili**: *ognuno, questo, quota, caro, pena, copia* (e *moglie, figli* sono persone): domanda a Paolo nelle Note di Sofia |
| Corsivo con frecce | 52 carte | Minuscole e maiuscole di 26 lettere; modello in `corsivo-frecce.svg` |
| Barre dei Passi del problema | 4 | Metto insieme · Tolgo o resta · Confronto · Gruppi uguali |
| Figure delle formule | 8 | **Fatte**: `formule.svg` |
| Monete e banconote | 15 | Disegno semplificato, non foto (le banconote vere non si riproducono fedeli) |
| Icone di materie, attività, zaino (Agenda) | 27 | Stesso stile di `icone.svg` |
| Icone degli strumenti e dei comandi | 20 | **Fatte**: `icone.svg` |
