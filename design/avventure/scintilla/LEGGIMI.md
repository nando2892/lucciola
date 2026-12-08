# Squadra Scintilla: personaggi (LUC-231, LUC-230)

8 dicembre 2026 · Sofia · per il prototipo di Matteo (LUC-231), poi base per LUC-230.

## File

| File | Cosa |
|---|---|
| `robot-ruggine.svg` | Robot Ruggine con la **Tavola pitagorica** sul petto: eroe di prova per le famiglie (LUC-230) |
| `scheda-prova.md` | Scheda dei 2 personaggi di prova: stile, palette G6, regole, controllo diritti (LUC-230) |
| `tartaruga-turbo.svg` | Tartaruga Turbo con il gadget **Leggi per me** in mano |
| `professor-pasticcio.svg` | Professor Pasticcio con il frullino dei colori |
| `eroe-base.svg` | Supereroe del bambino, versione base (mantello giallo, stella) |
| `scintilla-disegni.js` | Le stesse figure come stringhe da mettere inline, più `mantelli` e `simboli` |
| `scintilla-motion.css` | Un respiro lento. Fermo con `prefers-reduced-motion` e con `.calmo` |
| `anteprima.html` | Tutti i personaggi su crema, su notte e a 64 px |
| `genera_scintilla.py` | Fonte unica: `python3 -I design/avventure/scintilla/genera_scintilla.py` |

Stesso linguaggio della nuova Lu (`design/lu/genera_lu.py`): occhi di Lu, guance corallo, volume con gradienti, solo colori dei token. Niente testo dentro i disegni: i nomi li mette la pagina.

## Supereroe del bambino nell'app

```js
const D = window.SCINTILLA_DISEGNI;
box.innerHTML = D.eroe;                       // aria-hidden: il nome lo scrive la pagina
const svg = box.querySelector('svg');
svg.style.setProperty('--sc-mantello', D.mantelli.salvia);
svg.querySelector('.sc-simbolo path').setAttribute('d', D.simboli.cuore);
```

- **Mantelli (6):** giallo, salvia, cielo, pesca, menta, pervinca. Niente rosso: con la tuta blu ricorderebbe un eroe famoso.
- **Simboli (6):** stella, cuore, foglia, luna, goccia, fiore. Niente lettere e niente fulmine sul petto.
- Per scegliere: bottoni grandi (almeno 48 px) con il campione disegnato **e** il nome scritto ("Mantello salvia", "Simbolo cuore"). Il colore da solo non basta.
- Il viso è "di luce" (crema chiaro) e coperto dalla mascherina: il bambino non deve scegliere colore di pelle, capelli o genere.

## Regole di Elena rispettate (LUC-227)

- **SC5/SC6.** Tartaruga Turbo è grande quanto gli altri, dritta, sorride, guarda avanti. Niente segni di lentezza (scie, lumache, orologi).
- **SC12/SC13.** Il gadget è la piastrella gialla con l'altoparlante, come lo strumento Leggi per me dell'app, tenuto in alto e ben in vista.
- **SC17/SC20.** Il Pasticcio non fa paura: colori chiari, ride, saluta. Mescola solo colori (macchie sul camice, pallini dal frullino). Niente lavagna, bacchetta o occhiali da maestro: è un inventore con gli occhialoni da laboratorio. Il camice troppo lungo e la scarpa che lo pesta sono la sua cosa buffa.
- **SC23.** Mantello e simbolo solo da lista.

## Diritti

Controllati a vista: nessun mantello rosso-blu con lettera sul petto, nessuna maschera con orecchie, nessuna ragnatela, nessun fulmine sul petto. Somiglianze a cui ho pensato:
- **Tartaruga con mascherina:** evitata, perché ricorda le Tartarughe Ninja. Tartaruga Turbo ha occhiali da volo sulla fronte e mantello, niente bandana sugli occhi.
- **Scienziato con capelli bianchi a nuvola:** è un tipo generico, ma l'ho tenuto lontano da Doc di Ritorno al futuro: capelli pervinca, baffi a ricciolo, camice con le macchie di colore.

## Da decidere (non è una cosa di disegno)

Elena (SC3, §8) chiede che **Tartaruga Turbo non sia l'eroe che legge piano**: tartaruga + lentezza è una presa in giro che questi bambini sentono a scuola, e "Turbo" è una parola di velocità. LUC-231 invece le dà proprio "Leggi per me". Il disegno non mostra la lentezza, ma nome e frase "Piano piano, ma ci arrivo" la dicono. Da chiudere con Paolo ed Elena (LUC-228) prima della prova con le famiglie.
