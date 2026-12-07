# Lu: scheda personaggio (LUC-105)

> Stato: **validata da Elena (LUC-115, "ok con modifiche", modifiche applicate)**. In attesa dell'ok del Titolare (via Chiara, LUC-104). Integrata (non pubblicata) nel sito (LUC-106, `tools/lu-sito.py`) e nell'app (LUC-125, `tools/lu-app.py`).
> File: `design/lu/` (SVG, movimento, anteprima). Le forme si cambiano solo nel generatore `design/lu/genera_lu.py`.
> Anteprima: aprire `design/lu/anteprima.html` nel browser (c'è il pulsante "Ferma le animazioni").

## 1. Chi è Lu

Lu è una lucciola bambina di 9 anni (vedi `docs/regole-lu.md`). È **un'amica che conosce i trucchi**: non è una maestra, una dottoressa o una mamma.

- **Carattere**: curiosa, paziente, allegra senza essere chiassosa. Sbaglia anche lei e lo dice. Ride *con* il bambino, mai *del* bambino.
- **La sua luce** è il suo superpotere: si accende quando si impara qualcosa, si fa morbida quando serve calma. La luce non giudica e non misura: non si spegne mai per un errore.
- **Il suo gesto**: si mette la mano sul petto quando ascolta.

## 2. Come è fatta

Stile "giocattolo morbido": forme tonde, volumi con luce e ombra morbide, nessun contorno nero duro.

| Parte | Regola |
|---|---|
| Proporzioni | Testa grande (circa 40% dell'altezza), busto piccolo, pancia-lanterna tonda. Altezza totale circa 4,5 teste con antenne |
| Testa | Blu notte lucido. Luce dall'alto a sinistra, ombra in basso a destra, un lieve riflesso giallo dal basso (la luce della pancia) |
| Occhi | Grandi, bianchi, iride blu notte con bordo blu e **due punti di luce**. Sono la parte che parla di più |
| Segni di riconoscimento | **Ciuffo** ricciolo in cima, **sciarpa salvia** con nodo a destra, **punte delle antenne accese** |
| Pancia-lanterna | Il centro della luce: bianco caldo dentro, giallo lucciola fuori, due righe leggere |
| Ali | Trasparenti, dal bianco al blu tenue, con un riflesso. Due per lato |
| Guance | Rosa corallo, sempre presenti (più forti quando è felice) |

Silhouette di prova: ciuffo + antenne + pancia tonda si riconoscono anche tutti in nero.

## 3. Palette

Solo colori del design system (`design/lucciola-tokens.css`, G6). Il volume è fatto con trasparenze degli stessi colori, non con colori nuovi.

| Uso | Token |
|---|---|
| Corpo, testa, braccia | `--lc-navy-body` #26305C |
| Ombre del volume | `--lc-navy-night` #10163A trasparente |
| Iride | `--lc-navy` #1C2340 → `--lc-sky-ink` #3D5BD9 |
| Luce | `--lc-glow` #FFC83D, `--lc-glow-soft` #FFEDB5, bianco al centro |
| Calore della lanterna, guance, lingua | `--lc-coral` #F0604A trasparente |
| Sciarpa | `--lc-leaf` #24876F, `--lc-leaf-ink` #1D6F5B, filo `--lc-mint` |
| Ali, sopracciglia, contorno di luce | `--lc-sky` trasparente, `--lc-periwinkle` #C9D3FF |
| Coriandoli (solo festa) | `--lc-mint`, `--lc-peach`, `--lc-periwinkle` |

Lu è un'illustrazione decorativa: **mai testo dentro Lu**, nessun testo sopra il bagliore. Funziona su crema (app) e sul cielo di notte: il contorno pervinca e l'aura la staccano dallo sfondo scuro.

## 4. Pose ed espressioni

| File | Quando | Cosa cambia |
|---|---|---|
| `lu-base.svg` | Saluto, nuvolette normali | Sorriso, braccia giù |
| `lu-felice.svg` | Buona notizia, inizio attività | Bocca aperta, saluta con la mano |
| `lu-pensa.svg` | Indizi, "proviamo un altro modo" | Occhi in alto, mano al mento, tre puntini di luce |
| `lu-incoraggia.svg` | Dopo il **primo** errore, prima di riprovare | Sopracciglia alzate, **mano aperta** verso il bambino ("dai, riproviamo insieme"), sorriso, scintilla piccola |
| `lu-festeggia.svg` | Fine attività, stella guadagnata | Occhi a ponte, braccia su, stelle e coriandoli, luce al massimo |
| `lu-calma.svg` | **Solo** sfera del respiro (Lu mostra l'esercizio) | Occhi chiusi, mani sulla pancia, luce morbida (.7), ali giù |
| `lu-ascolta.svg` | Chat, quando il bambino racconta | Testa inclinata, sguardo dritto al bambino, mano sul petto, sorriso piccolo |
| `lu-vicina.svg` | Emozioni forti e pericolo (G3) | Occhi **aperti** e dritti al bambino, palpebra appena abbassata, sopracciglia un po' su al centro, bocca piccola e dritta, mano sul petto, luce ferma (.8), ali giù |
| `lu-icona.svg` | Icona app e PWA (512, maskable) | Solo testa felice e sciarpa, tutto dentro il cerchio sicuro |

Peso: 6-7 KB per posa, 4 KB l'icona.

### Quale posa in quale momento (Elena, LUC-115)

| Momento | Posa |
|---|---|
| Sfera del respiro | **calma**. La frase dice "se vuoi, puoi chiudere gli occhi": non è obbligatorio |
| Chat, racconto normale | **ascolta** |
| Emozioni forti (triste, arrabbiato, paura) | **vicina**, poi ascolta |
| Pericolo / G3 | **solo vicina**, ferma, accanto alla frase sull'adulto di fiducia. La frase G3 viene **prima** di qualsiasi esercizio di respiro |
| Errore (il primo) | **incoraggia** (mano aperta), nessun suono o festa legati all'errore |
| Errore ripetuto (2 di fila sulla stessa cosa) | **pensa** ("proviamo un altro modo"), non di nuovo incoraggia |

La luce di Lu non scende mai sotto `.7` e non si abbassa *perché* il bambino è triste: il bambino non deve sentirsi responsabile di consolarla. Nessuna libreria, funziona offline.

### Cosa Lu fa sempre
- Guarda il bambino (o la cosa da imparare), mai altrove con aria annoiata.
- Davanti a emozioni forti o pericolo usa **vicina** e accompagna la frase che indirizza a un adulto di fiducia (G3). L'espressione non sostituisce mai quella frase.
- Dopo un errore usa **incoraggia** (la prima volta) o **pensa** (se l'errore si ripete): l'errore è un'occasione.

### Cosa Lu non fa mai
- Non è triste, arrabbiata, delusa o spaventata in faccia. Non piange. Non fa la faccia "sbagliato".
- Non punta il dito, non fa "no no" con la mano, non tiene in mano voti, cronometri o classifiche.
- Non indossa camice, occhiali da dottore o oggetti medici (G1).
- Non festeggia la velocità né confronta il bambino con altri.
- Non lampeggia e non si muove mentre il bambino legge.
- Quando un bambino racconta un pericolo o un'emozione forte, Lu non usa espressioni allegre (felice, festeggia, incoraggia) per "addolcire": usa **vicina**, ferma, accanto al messaggio che indirizza a un adulto di fiducia.
- Non chiude gli occhi, non si gira e non guarda altrove mentre il bambino racconta qualcosa di difficile (calma, con gli occhi chiusi, è solo per la sfera del respiro).
- Non fa la faccia sorpresa o spaventata davanti a quello che il bambino racconta.
- Non fa l'occhiolino, non fa "shh" con il dito, nessun gesto da segreto. Lu non tiene segreti con il bambino.
- Non manda cuori o baci, non chiede abbracci: è un'amica, non un affetto da sostituire.
- Non è triste, non supplica e non "ci resta male" quando il bambino chiude l'app o fa una pausa.
- Non sbadiglia, non sembra stanca o annoiata.
- Non è allegra mentre il bambino dice di essere triste, arrabbiato o spaventato (niente "sorridi!", niente festa).
- Non alza il pugno e non fa gesti da gara: incoraggia con la mano aperta.

## 5. Movimento e luce

Tutto in `design/lu/lu-motion.css`. Si applica a Lu **inline** con le classi `lu lu--NOME` (le immagini `<img>` restano ferme).

| Animazione | Come | Durata |
|---|---|---|
| **Volo** | Sale e scende di 6px, l'ombra sotto si stringe | 4,8s in loop |
| **Respiro** | La pancia si gonfia del 3-4% | 4,8s (in **calma** 8s, insieme alla sfera del respiro: 4s dentro, 4s fuori) |
| **Bagliore** | Aura che si allarga piano; cuore della lanterna e punte delle antenne si alternano | 3,6s (in calma 8s) |
| **Ali a riposo** | Si aprono di 5° | 2,8s in loop |
| **Battito d'ali** | ±12°, 2 Hz, **solo a raffica** (classe `lu--vola`, 2,5s): comparsa di Lu o premio | sotto i 3 Hz |
| **Ciglia** | Un battito ogni 6s (non con occhi chiusi) | 6s |
| **Festa** | Due piccoli salti, poi volo normale; stelle che compaiono una volta | 1,2s |
| **Vicina** | Ferma: niente volo, bagliore o ali. Solo il respiro lento e le ciglia | respiro 8s |

Cambio rispetto al Lu di oggi: il battito d'ali continuo da 0,18s (circa 2,8 Hz, sempre acceso) diventa una raffica breve a 2 Hz. A riposo le ali si muovono solo piano.

### Versione ferma
Con `prefers-reduced-motion: reduce` o con "Ferma le animazioni" (classe `.calmo` nell'app, `html[data-motion="off"]` nel sito): **nessuna animazione**, Lu resta nella posa disegnata con aura piena. Ogni SVG è già una posa ferma completa: non serve un'altra versione.

## 6. Accessibilità
- Lu è decorativa: nell'app va con `aria-hidden="true"` (il significato sta nella frase della nuvoletta, con "ascolta"). Da sola come immagine: `alt="Lu"` o `alt=""` se accanto c'è già il nome.
- Le espressioni non portano informazioni da sole: c'è sempre una frase (WCAG 1.4.1).
- Contrasti dentro Lu: occhi e bocca chiari su blu notte (oltre 10:1), quindi leggibili anche piccoli.

## 7. Integrazione (dopo l'ok di Elena)
1. Luca/Matteo: sostituire il `<symbol id="lu">` di `app.html` e il Lu del sito con le nuove pose (gruppi con id prefissati, già generati così).
2. Icone PWA e Android: esportare `lu-icona.svg` in PNG 192 e 512 (`mobile/icons`, `web/app/icons`).
3. Collegare le espressioni ai momenti dell'app e alle risposte della chat secondo la tabella "Quale posa in quale momento" (§4): **vicina** per emozioni forti e G3, **calma** solo nella sfera. Il testo "se vuoi, puoi chiudere gli occhi" va nei file `testi/`.
   App (LUC-125): `python3 -I tools/lu-app.py && node tools/sync-app.mjs`. Logo = testa di Lu; Casa e avvio **base**; fine partita **festeggia** (raffica d'ali quando si accende la lucciola); sfera **calma** con lo stesso ciclo della sfera (6 s in fascia A, 8 s dopo); giochi **base** → **incoraggia** (1° errore) → **pensa** (errore ripetuto) → **felice** (giusta); chat **ascolta**, **vicina** sulle risposte di pericolo, segreto, emozioni forti, dolore, "Ho bisogno di un grande" e "Ho ancora bisogno di aiuto". Accanto al testo (giochi, chat) Lu è ferma: solo respiro e ciglia.
4. QA (Davide): movimento ridotto, Lighthouse, iOS 16 Safari.

## 8. Da validare
- **Elena** (psicologa): **fatto** in LUC-115, "ok con modifiche", tutte applicate (incoraggia a mano aperta, ascolta con sguardo dritto e mano più leggibile, nuova posa vicina, calma solo per la sfera, lista "non fa mai" aggiornata). Elena rivede solo la posa vicina se è diversa dalla sua descrizione: è stata disegnata come descritta.
- **Titolare** (la decisione passa da Chiara, LUC-104): ok al nuovo aspetto di Lu, perché cambia l'immagine del brand e l'icona dell'app.
