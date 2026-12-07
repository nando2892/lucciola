# Voce di Lu — le prove (LUC-153)

Il Titolare vuole per Lu una voce **dolce e carina da bambina**. Qui ci sono 4 prove da ascoltare, tutte con le stesse 5 frasi.
Sono solo prove: la voce nell'app **non è cambiata**.

> **Esito (7 dicembre 2026, sera):** il Titolare ha ascoltato A e B e le ha **scartate perché suonano robotiche e finte**. La prova C (Qwen3-TTS) è stata fermata prima di generare gli audio. Le nuove prove si fanno con **ElevenLabs**, con l'abbonamento del Titolare, e le prepara la sessione del Titolare. Il resto di questa pagina resta come documentazione.

**Come ascoltare:** aprite `prove.html` nel browser (doppio clic sul file). Ogni prova ha un pulsante grande "Ascolta le 5 frasi" e un pulsante per ogni frase. La prova D usa la voce del dispositivo, quindi va ascoltata sul telefono o sul computer che usano i bambini.

## Le 5 frasi

Testi in `frasi.json`. Quasi tutti vengono da `testi/app.it.json`; il controllo con `docs/regole-lu.md` è in LUC-154 (Giorgio).

| # | Momento | Testo |
|---|---|---|
| 1 | Saluto | Ciao! Sono Lu. Oggi accendiamo tre lucciole insieme? |
| 2 | Dopo un errore | Quasi! Ascolta piano, un pezzo alla volta. Riproviamo insieme? |
| 3 | L'hai trovato tu | Ci sei! L'hai trovato tu. Che forza! |
| 4 | Pausa | Hai lavorato tanto. Il cervello ha bisogno di pause: facciamo un minuto di respiro con la mia luce. |
| 5 | Spiegazione lunga | Trucco di Lu: scrivi piano, poi rileggi ad alta voce con me. Se una parola è difficile, dividila in sillabe: scuo-la. Scuola si scrive con la C! |

## Le prove in breve

| Prova | Motore e voce | Licenza (uso in app) | Velocità | Tono medio | Peso di tutte le frasi di Lu* |
|---|---|---|---|---|---|
| A | Kokoro 82M, `if_sara` | Apache 2.0: sì | 139 parole/min | ~241 Hz | 5,3 MB (2,7 MB a 32 kbps) |
| B | Piper, `it_IT-paola-medium` | dataset CC0, base CC BY 4.0: sì, con attribuzione | 144 parole/min | ~227 Hz | 4,8 MB (2,6 MB a 32 kbps) |
| C | Qwen3-TTS (VoiceDesign + Base 0.6B) | Apache 2.0: sì | fermata, non generata | — | — |
| D | voce del dispositivo, tono 1,15 | **no**: non si può distribuire | rate 0,9 | dipende dal telefono | 0 (è già nel telefono) |

\* Stima su 126 frasi di Lu in `testi/app.it.json` (chat, giochi, saluti: circa 7.350 caratteri) più 100 parole e sillabe dei giochi (`testi/giochi.it.json`), un file ciascuna. Il primo numero è il formato delle prove (MP3 circa 55 kbps), il secondo è lo stesso audio compresso a 32 kbps mono, che per la voce basta. Le frasi con un segnaposto (19, per esempio "È proprio la {lettera}") vanno divise in pezzi o registrate in tutte le varianti: il peso può salire un po'. Calcolo in `misura.py`.

Per confronto: un bambino di 9 anni parla di solito tra 250 e 300 Hz, una donna adulta intorno ai 200 Hz. Per un bambino che fa fatica a leggere conviene stare **sotto le 150 parole al minuto**: per questo le prove A e B sono state rallentate (la prima versione andava a 165–170).

## Come sono fatte

Tutte le voci sono **sintetiche**. Nessuna voce di bambino vero, nessuna clonazione di persone reali.

- **A e B:** la voce italiana femminile adulta viene generata più lenta del normale e poi alzata di circa 2 semitoni insieme alle formanti (fattore 9/8, `genera.py`). Le formanti più alte danno l'idea di una "voce più piccola"; la lentezza iniziale compensa l'accelerazione.
- **C:** Qwen3-TTS crea una voce da una **descrizione scritta** ("una bambina di 9 anni, dolce, calma, che parla piano e chiaro, non stridula", vedi `genera_c.py`). Poi il modello Base ridice tutte le frasi con quella voce sintetica, così resta uguale da una frase all'altra. È il metodo consigliato da Qwen per un personaggio stabile.
- **D:** la pagina usa `speechSynthesis` con gli stessi valori di `speak()` in `web/app/index.html` (it-IT, rate 0,9, pitch 1,15, prima voce italiana locale).

Per rigenerare gli audio servono Python 3.11+ e i modelli (non sono nel repository: pesano 0,4–6 GB):
`pip install kokoro-onnx piper-tts soundfile scipy` → `python genera.py <cartella_modelli>`; `pip install qwen-tts` → `python genera_c.py`.

## Prova A — Kokoro `if_sara`

- **Licenza:** modello Kokoro-82M e voci Apache 2.0 (hexgrad); libreria `kokoro-onnx` MIT. Il fonetizzatore espeak-ng è GPL 3.0, ma serve **solo a generare** gli audio sul nostro computer: nell'app vanno solo i file MP3, che sono nostri.
- **Peso:** circa 5,3 MB per tutte le frasi di Lu; 2,7 MB a 32 kbps.
- **Cosa si può migliorare:**
  - il tono resta un po' basso per una bambina (~241 Hz): si può alzare di 3 semitoni invece di 2, ma oltre si rischia l'effetto "cartone animato";
  - Kokoro in italiano a volte sbaglia gli accenti delle parole rare: andrebbero controllate una a una (si può scrivere la pronuncia a mano);
  - la frase "scuo-la" va controllata: il trattino può diventare una pausa troppo lunga o sparire.

## Prova B — Piper `paola`

- **Licenza:** il modello `it_IT-paola-medium` è addestrato su un dataset CC0 (OHF-Voice) partendo dal modello inglese `hifi_tts_92`, che viene dal dataset Hi-Fi TTS, **CC BY 4.0**. L'uso in app è permesso; per prudenza mettiamo un'attribuzione nei crediti ("Voce basata su Piper, modello paola; dati Hi-Fi TTS, CC BY 4.0"). Il programma Piper è GPL 3.0, ma come per A serve solo a generare gli audio.
- **Peso:** circa 4,8 MB per tutte le frasi di Lu; 2,6 MB a 32 kbps.
- **Cosa si può migliorare:**
  - è la voce più "piatta" delle tre: poca melodia nelle domande e nelle esclamazioni;
  - qualità "medium" a 22 kHz: un po' di fruscio metallico, si sente con le cuffie;
  - tono ~227 Hz: per sembrare una bambina servirebbe alzarlo di più, ma la voce perde naturalezza.

## Prova C — Qwen3-TTS, voce disegnata

- **Licenza:** codice e modelli Qwen3-TTS (Alibaba Qwen) Apache 2.0, uso commerciale permesso. La voce nasce da una descrizione scritta, non da una persona.
- **Stato:** fermata il 7 dicembre prima di generare gli audio (decisione del Titolare: si passa a ElevenLabs). Lo script `genera_c.py` resta solo come riferimento.
- **Cosa si può migliorare:**
  - la voce nasce da un'estrazione casuale: cambiando la descrizione o il "seme" si possono provare altre bambine e scegliere la più adatta;
  - il modello è grande (1,7 miliardi di parametri) e lento su un portatile: va bene perché gli audio si generano una volta sola, non nel telefono;
  - è un modello nuovo: in italiano può ancora inventare o saltare qualche parola. Ogni file va ascoltato prima di metterlo nell'app.

## Prova D — voce del dispositivo (riferimento)

- **Licenza:** le voci di Apple, Google e Microsoft si possono usare in tempo reale sul dispositivo, ma **non si possono registrare e distribuire** nell'app. Serve solo per confronto.
- **Peso:** nessuno.
- **Limiti:** cambia da telefono a telefono, è quasi sempre una voce adulta, su alcuni Android manca la voce italiana. Resta comunque la voce di "Leggi per me", perché lì il testo lo sceglie il bambino.

## Pareri di Elena e Paolo

_Non richiesti: A e B sono state scartate dal Titolare prima dell'ascolto di Elena e Paolo. Le domande restano valide per le prove con ElevenLabs: la voce è calda? È chiara per un bambino con dislessia? Non è infantilizzante? Non è troppo veloce (meglio sotto le 150 parole al minuto)?_

## Opzioni a pagamento (solo informazione)

Non abbiamo creato account e non abbiamo usato questi servizi: li decide il Titolare. I prezzi sono indicativi (listini pubblici fino a metà 2026) e vanno ricontrollati.

| Opzione | Cosa offre | Costo indicativo per tutte le frasi di Lu (~8.000 caratteri) | Note |
|---|---|---|---|
| ElevenLabs | voci molto naturali, "Voice Design" da descrizione, italiano buono | un mese di piano Starter o Creator: circa 5–22 $ | Licenza commerciale solo con piano a pagamento. Verificare le regole su voci che sembrano bambini. |
| Microsoft Azure Speech | voci neurali italiane, controllo fine di tono e velocità (SSML) | circa 15 $ per milione di caratteri: meno di 1 $ | Voci da bambino solo in poche lingue, da verificare per l'italiano. Serve una carta di credito per l'account. |
| Google Cloud Text-to-Speech | voci neurali italiane | circa 16 $ per milione di caratteri: meno di 1 $ | Come Azure: voci adulte, da alzare di tono. |
| Doppiatrice adulta professionista che fa la voce di una bambina | la voce più calda e recitata; Lu diventa un personaggio vero | indicativamente 500–1.500 € (sessione in studio di 2–4 ore, editing, cessione dei diritti per l'app) | Ogni nuova frase richiede una nuova sessione. Serve un contratto con cessione dei diritti di utilizzo. È la scelta di molti prodotti per bambini. |

Con i servizi a pagamento il costo della voce è basso, ma ogni nuova frase di Lu va generata di nuovo con lo stesso servizio: se il servizio cambia voce o prezzi, Lu cambia voce.
