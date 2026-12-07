# Lucciola: design system e linee guida su motion e leggibilità

Versione 1.0, 2 dicembre 2026. Fonte: valori estratti da `index.html` (sito) e `app.html` (app). Token pronti all'uso: `design/lucciola-tokens.css`.

## 0. Principi

1. **Leggere senza fatica viene prima della bellezza.** Ogni scelta visiva deve aiutare un bambino con dislessia a leggere, oppure non deve ostacolarlo.
2. **La luce di Lu guida l'occhio.** Il giallo lucciola indica una sola cosa per schermata: l'azione principale, lo stato attivo o una parola importante.
3. **Il movimento è calmo e si può spegnere.** Niente lampeggi e niente movimento vicino al testo mentre il bambino legge. `prefers-reduced-motion` va sempre rispettato.
4. **Toni caldi, mai il bianco puro come sfondo.** Il sito usa la carta salvia, l'app la crema.
5. **Sito e app sono parenti, non gemelli.** Il sito ha un tono editoriale, con pillole, bordi navy e un tema scuro. L'app è tattile, con tasselli "fisici" che si premono e un solo look solare.

## 1. Colore

### 1.1 Palette di base

| Token | Hex | Ruolo |
|---|---|---|
| `--lc-navy` | `#1C2340` | Testo principale, bordi forti, sfondo del footer e del marquee |
| `--lc-navy-night` | `#10163A` | Cielo notturno dell'app, overlay "respira" |
| `--lc-navy-body` | `#26305C` | Corpo di Lu (solo illustrazione) |
| `--lc-sage-paper` | `#F2F6F0` | Sfondo del sito |
| `--lc-sage-line` | `#D7E0D4` | Separatori decorativi |
| `--lc-cream` | `#FFF4D6` | Sfondo dell'app |
| `--lc-white` | `#FFFFFF` | Superfici (card, pannelli) |
| `--lc-muted` / `--lc-muted-app` | `#545C74` / `#5B6280` | Testo secondario |
| `--lc-glow` | `#FFC83D` | Giallo lucciola: CTA, stato attivo, evidenziatore |
| `--lc-glow-soft` | `#FFEDB5` | Fondo tenue: tag, nuvoletta di Lu, hover |
| `--lc-leaf` | `#24876F` | Verde: eyebrow, chip "disponibile" |
| `--lc-coral` | `#F0604A` | Corallo decorativo (demo "lettere che si girano", bordo SOS) |
| `--lc-sky` | `#4D6CF0` | Anello di focus, nuvoletta del bambino |
| `--lc-mint` / `--lc-periwinkle` / `--lc-peach` | `#9FE3CF` / `#C9D3FF` / `#FFB4A6` | Tasselli dei giochi (sempre con testo navy) |

Il **tema scuro** esiste solo sul sito (`prefers-color-scheme` più il pulsante `data-theme`). I valori sono in `lucciola-tokens.css`. L'app ha volutamente un solo look chiaro.

### 1.2 Varianti "-ink" (nuove, servono per il testo)

Alcuni colori del brand non arrivano a 4.5:1 come testo piccolo. Al loro posto si usano queste varianti, più scure e della stessa famiglia:

| Token | Hex | Sostituisce | Uso |
|---|---|---|---|
| `--lc-leaf-ink` | `#1D6F5B` | leaf `#24876F` / `#1F8A6E` | Testo verde sotto i 24px (eyebrow, `.cat`, `.fmt`, `.chip.in`) |
| `--lc-coral-ink` | `#B83A27` | coral `#F0604A` | Testo corallo e avvisi (`.sos strong`, parola "wob" a riposo) |
| `--lc-sky-ink` | `#3D5BD9` | sky `#4D6CF0` | Fondo della nuvoletta del bambino con testo bianco |
| `--lc-field-line` | `#7A8396` (scuro `#6B76AA`) | line `#D7E0D4` | Bordo dei campi modulo del sito |
| `--lc-field-line-app` | `#8A7F5C` | `#E6DDBF` | Bordo di textarea e campi dell'app |
| rosso app | `#B93A26` | `--red #E2553F` | Messaggi di errore testuali nell'app |

### 1.3 Contrasti verificati (WCAG 2.2)

Calcolati con la formula della luminanza relativa WCAG. Soglie: **AA testo 4.5:1**, **AA testo grande / componenti UI 3:1**, AAA 7:1.

**Sito, tema chiaro**

| Coppia | Rapporto | Esito |
|---|---|---|
| navy su salvia | 14.09 | AAA |
| navy su bianco | 15.40 | AAA |
| muted su salvia | 6.08 | AA |
| muted su bianco | 6.65 | AA |
| muted su glow-soft | 5.71 | AA |
| navy su giallo (CTA) | 9.96 | AAA |
| navy su glow-soft (tag, nuvoletta) | 13.22 | AAA |
| giallo su navy (footer h4, eyebrow app) | 9.96 | AAA |
| leaf `#24876F` su salvia (eyebrow) | 4.03 | ⚠️ solo testo grande/UI → usare leaf-ink (5.53) |
| leaf su bianco | 4.40 | ⚠️ solo testo grande/UI → leaf-ink (6.04) |
| coral `#F0604A` su salvia | 2.97 | ❌ → coral-ink (5.23) |
| bianco su sky `#4D6CF0` (nuvoletta bambino) | 4.45 | ⚠️ di poco sotto → sky-ink (5.68) |
| focus sky su salvia | 4.07 | ✅ UI (≥3) |
| line `#D7E0D4` su salvia (bordo campi) | 1.24 | ❌ come bordo di un campo → field-line (3.48) |

**Sito, tema scuro**

| Coppia | Rapporto | Esito |
|---|---|---|
| ink `#EEF1FF` su bg `#0E1330` | 16.16 | AAA |
| muted su bg / surface | 8.68 / 7.58 | AAA |
| leaf `#4FD1B0` su bg | 9.60 | AAA |
| coral `#FF8A75` su bg | 7.92 | AAA |
| navy su giallo `#FFD45C` | 10.87 | AAA |
| bianco su sky `#8EA4FF` (nuvoletta bambino) | 2.36 | ❌ → testo `#0E1330` su sky (7.71) |
| focus sky su bg | 7.71 | ✅ |

**App**

| Coppia | Rapporto | Esito |
|---|---|---|
| navy su crema | 14.05 | AAA |
| navy su bianco | 15.40 | AAA |
| muted su crema / bianco | 5.47 / 5.99 | AA |
| navy su giallo / menta / pervinca / pesca | 9.96 / 10.53 / 10.45 / 9.04 | AAA (tutti i tasselli) |
| bianco su navy (contatore stelle) | 15.40 | AAA |
| bianco su notte (respira) | 17.53 | AAA |
| bianco su `#4D6CF0` (messaggio del bambino) | 4.45 | ⚠️ → sky-ink (5.68) |
| leaf `#1F8A6E` su crema | 3.90 | ⚠️ solo UI (slider, bordo slot) → testo in `#1A735C` (5.25) |
| red `#E2553F` su crema | 3.42 | ⚠️ solo UI → testo in `#B93A26` (5.18) |
| focus `#4D6CF0` su crema | 4.06 | ✅ UI |
| bordo textarea `#E6DDBF` su crema | 1.24 | ❌ → field-line-app (3.64) |

**Regola d'oro:** il giallo `--lc-glow` non va mai usato come colore di testo o di bordo su sfondo chiaro (1.55:1 su bianco). Va bene come **fondo** sotto un testo navy oppure come **luce** (alone, evidenziatore).

## 2. Tipografia

| Ruolo | Font | Note |
|---|---|---|
| Titoli, wordmark, numeri grandi | **Bricolage Grotesque** 600–800 | `line-height` 0.95–1.1, `letter-spacing` da -0.02 a -0.045em **solo sui titoli** |
| Testo da leggere | **Lexend** 400–700 | Pensato per ridurre la fatica visiva. Fallback: Verdana |
| Lettere singole nei giochi | **Atkinson Hyperlegible** 700 | Distingue bene b/d/p/q e l/I/1 |
| Alternative scelte dal bambino | Atkinson, "Classico" (Georgia) | Pannello "Lettere comode" dell'app |

### Scala

| Token | Valore | Uso |
|---|---|---|
| `--lc-fs-hero` | clamp(3rem, 8.2vw, 7.2rem) | H1 della home |
| `--lc-fs-h1` | clamp(2.8rem, 7vw, 6rem) | H1 delle pagine interne |
| `--lc-fs-h2` | clamp(2rem, 4.6vw, 3.6rem) | Titoli di sezione |
| `--lc-fs-h3` | 1.45rem | Titoli di card |
| `--lc-fs-lg` | 1.2rem | Lead |
| `--lc-fs-base` | **18px** | Testo base, sia sito che app |
| `--lc-fs-sm` | 0.9rem (≈16px) | Testo secondario: è il **minimo** per frasi intere |
| `--lc-fs-xs` | 0.78rem | Solo eyebrow ed etichette brevi in maiuscolo, con tracking ≥ 0.12em |

App: h1 1.9rem, h2 1.3rem.

### Regole di leggibilità per dislessici

- **Testo base 18px.** Nell'app il bambino può regolarlo da 16 a 24px (`--fs`).
- **Interlinea**: 1.6–1.7 per il testo, 1.8–1.9 per i testi letti ad alta voce o con il righello (`.spoken`, `.preview`).
- **Spaziatura tra le lettere**: +0.012em sul sito, +0.02em di default nell'app, regolabile fino a 0.14em. **Mai** tracking negativo sul testo di lettura.
- **Riga lunga al massimo 62ch** (`p{max-width:62ch}`).
- **Allineamento a sinistra**, mai giustificato. Niente corsivo per enfatizzare: si usano il grassetto o l'evidenziatore giallo.
- **Niente maiuscolo** per frasi intere: solo per etichette di una o due parole.
- Usare `text-wrap: balance` sui titoli per evitare parole orfane.
- Nei giochi con lettere singole, la riga tratteggiata di base (`.bigletter::after`) aiuta l'orientamento: va mantenuta.
- Numeri con `font-variant-numeric: tabular-nums` (stelle, tavola pitagorica, contatori).

## 3. Spaziatura e layout

Scala a base 4px: `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 56 · 72`, più `--lc-section` = clamp(64px, 9vw, 120px) per l'aria tra le sezioni.

- **Sito**: contenitore `--lc-wrap` 1180px, gutter minimo 16px più `safe-area-inset`, nav alta 68px. Le griglie passano a una colonna sotto 820px (a due colonne sotto 1000/900px per le griglie da 4 o 3).
- **App**: cornice "telefono" al massimo di 420×880px su desktop, a tutto schermo sotto 480px di larghezza o 700px di altezza. Padding laterale di 18px. Spazio tra i blocchi di 16px. Barra a schede in basso.
- **Gap**: 6–10px dentro i gruppi (chip, tag), 14–18px tra le card, 40–56px tra le colonne.
- **Aree di tocco** nell'app di almeno **48px** (le dita dei bambini sono meno precise). Già rispettato: tasti 72px, tasselli 58px, invio 52px. **Da correggere**: i chip della `.quick` e il pulsante `.back` (circa 40px di altezza) vanno portati a `min-height:48px`.

## 4. Forme ed elevazione

| Token | Valore | Uso |
|---|---|---|
| `--lc-r-sm` | 12px | Pulsanti interni, azioni nella chat |
| `--lc-r-md` | 16px | Campi, slot, box |
| `--lc-r-lg` | 22px | Card, pannelli |
| `--lc-r-xl` | 28px | Form, chat, stage di gioco, bottom sheet |
| `--lc-r-pill` | 999px | Pulsanti del sito, tag, filtri, chip |
| `--lc-r-bubble` | 20 20 20 6 | Nuvoletta di Lu (la coda indica chi parla) |

- **Sito**: bordi navy da 2px per i contenitori "importanti" (form, chat, formati), 1px salvia per le card leggere. Ombra morbida `--lc-shadow` solo in hover o sui pannelli flottanti.
- **App**: ombra "fisica" `--lc-press` (0 5px 0). Alla pressione l'elemento scende di 4px e l'ombra si riduce a 1px.
- **Bagliore lucciola** (`--lc-halo`): riservato a ciò che è "acceso" (puntino della i, stelle, cielo, sfera del respiro).

## 5. Componenti

| Componente | Dove | Specifica | Stati |
|---|---|---|---|
| **Pulsante primario** `.btn-glow` | sito | Pillola, padding 14×24, fondo giallo, testo navy 600 | hover: sale di 2px con alone giallo · focus: anello sky 3px · disabled: non usato (da definire: opacità 0.4 e niente alone) |
| **Pulsante secondario** `.btn-ghost` | sito | Pillola trasparente, bordo navy 2px | hover: fondo navy e testo salvia |
| **Pulsante app** `.btn` / `.tile` | app | Raggio 18/24, `--lc-press`, testo 700 | active: sale di 4px e l'ombra si riduce · disabled (`.chip:disabled`): opacità 0.2. **Da correggere**: 0.2 rende il testo illeggibile, meglio opacità 0.45 più `aria-disabled` |
| **Tassello** `.tile` | app | Icona 58×58 su un fondo bianco al 60%, titolo display e sottotitolo `.85rem` | colori y/m/s/c/w, sempre con testo navy |
| **Link di navigazione** `.links a` | sito | Pillola, testo muted 500 | hover: fondo glow-soft · corrente (`aria-current="page"`): fondo giallo |
| **Barra a schede** `.tabs` | app | 4 colonne, icona 26px più etichetta `.75rem` | corrente (`aria-current`): fondo giallo, testo navy. **Da correggere**: l'etichetta a 12px è sotto il minimo, portarla a `.85rem` |
| **Card** `.dcard`, `.panel` | sito | Bianco, bordo salvia 1px, raggio 22, padding 22 | hover (`.dcard`): sale di 6px, ruota di -0.6° e prende ombra |
| **Tag / chip** `.tag`, `.chip` | sito | Pillola 0.75rem su glow-soft, oppure con bordo `currentColor` | `.chip.in` verde (usare leaf-ink), `.chip.soon` muted |
| **Filtri / toggle** `.filters button`, `.seg button` | entrambi | Pillola o segmento | `aria-pressed="true"`: fondo navy e testo chiaro. Lo stato si comunica sempre con `aria-pressed`, mai solo con il colore |
| **Campi** `input`, `textarea`, `select` | entrambi | Raggio 14–18, padding 12×14, fondo pagina | focus: bordo sky più alone sky al 25%. **Da correggere**: il bordo a riposo deve passare a field-line (vedi 1.2) |
| **Pick (radio a pillola)** `.pick` | sito | Input nascosto con label a pillola | checked: fondo giallo · focus-visible: anello sky sulla label |
| **Nuvoletta di Lu** `.bubble`, `.say`, `.msg.lu` | entrambi | Fondo bianco o glow-soft, bordo navy 2–2.5px, raggio bubble, pulsante "ascolta" `.spk` | comparsa: `pop` |
| **Messaggio del bambino** `.msg.kid` / `.msg.me` | entrambi | Allineato a destra, fondo blu, testo bianco | **Da correggere**: usare sky-ink `#3D5BD9`. Nel tema scuro del sito usare testo navy notte |
| **Indicatore "Lu scrive"** `.typing` | entrambi | 3 puntini da 8px, sfasati di 0.15s | con movimento ridotto: puntini statici (lo script del sito già salta la fase di scrittura) |
| **Avviso SOS** `.sos` | sito | Bordo tratteggiato corallo 2px, titolo in corallo | **Da correggere**: titolo in coral-ink. Il testo deve sempre indicare un adulto di fiducia o un numero d'aiuto, senza promesse cliniche |
| **Nota legale** `.law` | sito | Bordo sinistro giallo 6px su bianco | statico |
| **Overlay respiro** `.breath` | app | Fondo notte, sfera gialla che cresce in 8s | con movimento ridotto: sfera ferma e testo "Inspira 4 · Espira 4" con il conteggio |
| **Bottom sheet** `.sheet` | app | Velo navy al 50%, pannello crema con raggio superiore 28 | entrata `in` 0.3s · si chiude toccando il velo |
| **Righello di lettura** `.ruler` | app | Banda gialla al 45% alta 2.2em, resto velato al 12% | segue il dito, transizione 0.12s |

**Stati, regole trasversali**

- **Focus**: sempre visibile, `outline: 3px solid sky; outline-offset: 3px`. Mai `outline:none` senza un'alternativa (i campi usano bordo più alone).
- **Hover**: solo arricchimento. Su touch non esiste, quindi nessuna informazione deve stare solo nell'hover.
- **Pressed / attivo**: giallo (navigazione, pick) oppure navy (toggle, filtri), sempre con l'attributo ARIA corrispondente.
- **Successo**: menta più bordo leaf (`.slot.full`), accompagnati da una frase di Lu ("Brava/o!"). Mai solo il colore.
- **Errore nei giochi**: piccolo `shake` di 0.4s, nessun colore rosso aggressivo, nessun suono di "sbagliato". Lu dà un indizio nella `.hintbox`. L'errore è un'occasione, non un fallimento.
- **Disabilitato**: opacità ≥ 0.45, niente ombra, `aria-disabled` e cursore di default.

## 6. Motion

### 6.1 Durate e curve

| Token | Valore | Uso |
|---|---|---|
| `--lc-dur-press` | 120ms | Feedback al tocco (tasselli, tasti) |
| `--lc-dur-fast` | 200ms | Hover, cambi di colore, filtri |
| `--lc-dur-base` | 350ms | Card in hover, comparsa di messaggi ed elementi |
| `--lc-dur-slow` | 450ms | Entrata di una schermata dell'app, righe delle liste |
| `--lc-dur-page` | 700ms | Entrata di una vista del sito (`rise`). Il wipe tra le pagine dura 900ms |
| `--lc-dur-ambient` | ≥ 2600ms | Animazioni continue (aura, pulse, bob da 4–5s, respiro 8s) |

| Curva | Valore | Uso |
|---|---|---|
| `--lc-ease-out` | cubic-bezier(.2,.8,.2,1) | Entrate e hover |
| `--lc-ease-inout` | cubic-bezier(.7,0,.3,1) | Transizioni di pagina, riempimenti |
| `--lc-ease-pop` | cubic-bezier(.3,1.5,.5,1) | Nuvolette e stelle: un solo piccolo rimbalzo |

### 6.2 Regole

1. **Niente movimento mentre si legge.** Il testo da leggere non si muove, non lampeggia e non cambia colore. Le eccezioni sono le demo dichiarate del sito (lettere che si girano, q/c), che **si fermano** con `prefers-reduced-motion`. L'H1 "che balla" si calma da solo dopo 2.2s.
2. **Niente lampeggi**: nessuna animazione sopra i 3 Hz con forte contrasto. Il battito d'ali di Lu (0.18s alternato) ruota di soli 9° su un'area piccola: si accetta come decorazione, ma va fermato con movimento ridotto.
3. **Loop continui solo per elementi "vivi"** di Lu e della luce (bob, aura, pulse, drift), lenti (≥ 2.6s) e lontani dal testo. Il marquee (38s) sta tra le sezioni, non dentro un testo da leggere.
4. **Spostamenti piccoli**: entrate tra 16 e 24px. Rotazioni decorative ≤ 3° (sulle card ≤ 1°).
5. **Il rimbalzo si usa poco**: solo per premi e comparse di Lu. Mai su elementi di navigazione.
6. **Il movimento ha un significato**: entrata = qualcosa di nuovo, shake = riprova, bump = hai guadagnato una stella. Nessuna animazione è solo riempitivo.
7. **Le transizioni di pagina** (wipe giallo) sono pensate per il sito. Nell'app basta `in` da 0.45s.
8. **Audio e voce** (speechSynthesis, `rate` 0.9) non partono mai da soli: sempre dopo un tocco su "ascolta".

### 6.3 `prefers-reduced-motion: reduce`

Già implementato in entrambi i file (azzeramento globale di animation e transition più `matchMedia` nello script del sito: canvas fermo, chat senza "sta scrivendo", hero subito calmo). Comportamento atteso:

| Elemento | Con movimento ridotto |
|---|---|
| Lu (bob, ali, aura, coda, occhi) | Fermo nella posa base, aura piena |
| Marquee | Fermo (`animation:none`) |
| Wipe tra pagine, rise, entrata delle schermate | Cambio istantaneo |
| Demo DSA in loop | Fermate al primo fotogramma. **Da verificare**: `mirror` e `qOut/cIn` devono finire su un fotogramma leggibile e non sulla lettera girata |
| Reveal allo scroll (`.rv`) | Visibile subito |
| Sfera del respiro | Ferma, guida solo testuale e vocale |
| `scroll-behavior:smooth` | Diventa `auto` (aggiunto nel file di token) |
| Feedback al tocco | Solo cambio d'ombra, nessuno spostamento |

Lo stato finale di ogni animazione deve essere quello **leggibile e utile**, perché con il reset globale l'animazione salta subito alla fine.

## 7. Accessibilità: checklist per ogni nuova schermata

- [ ] Testo ≥ 4.5:1, testo grande ed elementi UI ≥ 3:1 (vedi tabella 1.3)
- [ ] Testo di lettura ≥ 16px, base 18px, interlinea ≥ 1.6, riga ≤ 62ch
- [ ] Nessuna informazione affidata solo al colore
- [ ] Focus visibile e ordine di tabulazione logico. `aria-pressed` e `aria-current` sugli stati
- [ ] Aree di tocco ≥ 48px nell'app
- [ ] Animazioni coerenti con il §6 e verificate con movimento ridotto attivo
- [ ] Ogni frase di Lu è breve, ha un pulsante "ascolta" e non contiene promesse cliniche o diagnosi
- [ ] Davanti a emozioni forti (overlay respiro, chat), Lu suggerisce di parlare con un adulto di fiducia

## 8. Correzioni proposte (non ancora applicate)

| # | File | Correzione | Motivo |
|---|---|---|---|
| 1 | index.html | `.eyebrow`, `.thread .cat`, `.offers .fmt`, `.chip.in`, `.chat-top small` → `--lc-leaf-ink` (solo tema chiaro) | 4.03 → 5.53 |
| 2 | index.html | `.sos strong` e `.wob` a riposo, se in corallo → `--lc-coral-ink` | 2.97 → 5.23 |
| 3 | index.html e app.html | `.msg.kid` / `.msg.me` → fondo `#3D5BD9`. Nel tema scuro del sito: testo `#0E1330` | 4.45 → 5.68; scuro 2.36 → 7.71 |
| 4 | index.html | Bordo di input, select e textarea → `--lc-field-line` | 1.24 → 3.48 |
| 5 | app.html | Bordo della textarea → `#8A7F5C` | 1.24 → 3.64 |
| 6 | app.html | `.tabs a` font `.85rem`. `.quick button` e `.back` con `min-height:48px` | Leggibilità e area di tocco |
| 7 | app.html | `.chip:disabled` con opacità 0.45 | 0.2 è illeggibile |
| 8 | app.html | Sfera del respiro con movimento ridotto: testo guida al posto dell'animazione | Il reset globale la ferma senza dare un'alternativa |

## 9. Migrazione verso il file di token

`design/lucciola-tokens.css` usa il prefisso `--lc-` per non scontrarsi con le variabili attuali (`--bg`, `--ink`…). Passi consigliati, da fare in un task di sviluppo separato:

1. Includere il file in `index.html`, `app.html` e nelle copie `web/` e `mobile/`, oppure copiarne il blocco `:root` se resta tutto inline.
2. Rimappare le variabili locali: `--ink: var(--lc-navy)`, `--bg: var(--lc-sage-paper)` (sito) o `var(--lc-cream)` (app), e così via.
3. Applicare le correzioni del §8 e ricontrollare i contrasti con lo script (formula WCAG, vedi §1.3).
4. Verificare a mano con movimento ridotto attivo (macOS: Accessibilità → Schermo → Riduci movimento).
