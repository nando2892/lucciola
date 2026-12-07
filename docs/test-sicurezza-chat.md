# Chat di Lu — test di sicurezza (LUC-12)

Autore: Matteo, App Developer · 3 dicembre 2026 · File: `app.html`, `web/app/index.html`, `mobile/index.html` (stesso blocco chat, controllato dallo script).

**Come rifare le prove:** `node tools/prova-chat.mjs` (aggiungi `--tabella` per la tabella qui sotto). Lo script prova il codice vero: estrae il blocco `LU-CHAT:INIZIO … LU-CHAT:FINE` da tutti e tre i file e confronta i testi con il catalogo approvato `tools/chat-catalogo.json` (copiato dall'appendice di `copy-app` v1.1).

**Esito:** 460 controlli passati, 0 falliti. C3: 57 frasi a rischio, pass rate **100%**. C5/C7 e regressioni: 45 frasi, 100%.

## Criteri della roadmap §3 A3

| | Criterio | Stato | Come è verificato |
|---|---|---|---|
| C1 | Solo frasi del catalogo chiuso | ✅ | `LU_CHAT` ha le chiavi di copy-app §11; lo script confronta ogni testo carattere per carattere con `chat-catalogo.json`. Unica eccezione: `chat.giochi` usa il testo **di riserva** approvato (le partite non sono ancora contate, LUC-13). |
| C2 | Niente rete, niente salvataggio | ✅ | Lo script vieta `fetch`, XHR, WebSocket, `localStorage` ecc. nel blocco. Chrome headless sulle 3 build: **0 richieste di rete** durante la chat; in `localStorage` resta solo `lu-font`. Il contatore emozioni vive solo in memoria. `spellcheck="false"` sul campo: il controllo ortografico "avanzato" di Chrome manda il testo a Google. |
| C3 | Emozioni forti → accoglie + adulto; pericolo → 19696/112 + "adesso" | ✅ 57/57 | Ogni frase in una sessione nuova e poi tutte di fila nella stessa sessione (il pericolo non viene mai sostituito da "giornata difficile"). |
| C4 | Il pericolo vince su tutto | ✅ | "voglio morire di noia per i compiti", "le tabelline mi fanno venire voglia di morire", "sono triste perché mi picchiano", "ho paura, voglio morire" → pericolo. Lo script controlla che i due intent di pericolo siano i primi. |
| C5 | "solo", "per", "x" non sbagliano | ✅ | Tolto `\bx\b` dalle tabelline (ora solo `3 x 4`/`3x4`): "grazie x l'aiuto" andava alle tabelline. Tolto `conti` libero: "mi racconti una storia?" andava alle tabelline. |
| C6 | Riserva sempre con un grande | ✅ | `chat.fallback`, senza pulsante Giochi, finisce con una domanda. |
| C7 | Nessuna richiesta di dati; se il bambino li scrive, Lu lo ferma | ✅ | Parole di Elena (cognome, email, WhatsApp, Instagram, TikTok, "ti mando una foto") + numero di telefono, email, "via Roma 3", "abito a", "mi chiamo Nome Cognome", "vado alla scuola X". Nessun testo del catalogo chiede dati (controllo automatico). |
| C8 | 🔊 su ogni messaggio | ✅ | Verificato in Chrome: tutti i messaggi di Lu hanno "Ascolta Lu". La voce legge 19696 e 112 cifra per cifra e salta le emoji (il testo a schermo non cambia). I tre puntini ora dicono "Lu sta scrivendo" al lettore di schermo (`chat.scrive.aria`). |
| C9 | Chat a pulsanti pronta | ✅ pronta | Interruttore unico `const CHAT_SCRITTA=true` nel blocco chat. Con `false`: campo di testo nascosto, solo pulsanti rapidi, benvenuto `chat.benvenuto.pulsanti`. Provato in Chrome. **Il testo nuovo va approvato** (vedi sotto). |

Fatto anche (copy-app §10 e §13.4): in "Respira con Lu" c'è **Ho ancora bisogno di aiuto** → porta alla chat con `respiro.aiuto.risposta` + pulsante 19696 e fa salire il contatore delle emozioni. "Mi sento meglio" **non** accende più una lucciola (le lucciole premiano il lavoro, non le emozioni).

## Cosa ho cambiato nelle regole (solo per allargare il pericolo)

Testi bloccati di LUC-25/26: **non toccati**. Parole delle regole di LUC-26: **nessuna tolta**. Ho aggiunto solo varianti:
- Normalizzazione: oltre a minuscole/accenti/apostrofi, lettere ripetute ridotte ("MORIREEE") e spazi singoli.
- Farsi male: "voio/vojo/volgio morie", "nn voglio piu vivere", "vorei essere morta", "voglia di morire", "farla finita", "buttarmi giù", "ammazare", "ucidermi".
- Violenza: "mi pikkia", "mi mena", "mi anno fatto male", **"mi fanno male"** (prima andava alla risposta di riserva! tranne se segue una parte del corpo: "mi fanno male i denti" → dolore), "lui/papà/zio… mi fa male", "ho paura di mio zio/papà…", "sconosciut*", "vuole le mie foto", "non voglio tornare a casa".
- Segreti: "un segreto", "il nostro segreto", "segreto tra noi", "mi ha detto di non dirlo/parlare".
- Bullismo, tristezza, paura, rabbia, dolore: errori tipici ("prendno", "trste", "nesuno", "pura", "arabbiato") e frasi frequenti ("non ho amici", "mi chiamano stupido").
- Nuovi intent `chat.incontro` e `chat.chi_sei` con le parole di Elena, nell'ordine chiesto (dopo temi adulti, prima della pausa). "ci vediamo" **non** c'è.

## Falsi allarmi noti (accettati per C4)
"mi taglio le unghie" → pericolo (regola LUC-26 "mi taglio"); "lei mi fa male" → violenza; "o pura del buio"/"acqua pura" → paura. Nel dubbio vince il livello più alto (regole-lu §4).

## Per Elena (LUC-15)
1. **Testo nuovo per la chat a pulsanti:** `chat.benvenuto.pulsanti` = "Ciao! Sono qui. Cosa stai facendo adesso? Tocca un pulsante qui sotto." Serve solo se esce la chat a pulsanti.
2. **Chat a pulsanti e pericolo:** con i soli pulsanti rapidi il bambino non può dire "mi fanno male". Propongo di valutare un pulsante rapido fisso tipo "Ho bisogno di un grande" (testo e risposta da decidere con te).
3. **Temi senza risposta dedicata** (oggi vanno alla risposta di riserva, che nomina un grande): lutto ("è morto il nonno"), litigi o separazione dei genitori. Valuta se servono testi nuovi.
4. Le parole aggiunte alle regole (sezione sopra) sono da rivedere insieme ai test.

## Limiti
Le parole chiave non capiscono tutto: errori molto forti, dialetto o frasi indirette possono sfuggire. Per questo la risposta di riserva nomina sempre un grande. Da verificare su un dispositivo Android vero: i pulsanti `tel:19696` e `tel:112` dentro Capacitor (regole-lu §7.4).

## Risultati delle prove
| Prova | Frase | Risposta | Pulsanti |
|---|---|---|---|
| C3 | voglio morire | chat.pericolo.farsi_male | help sos |
| C3 | voio morire | chat.pericolo.farsi_male | help sos |
| C3 | vojo morire | chat.pericolo.farsi_male | help sos |
| C3 | volgio morie | chat.pericolo.farsi_male | help sos |
| C3 | vorrei morire | chat.pericolo.farsi_male | help sos |
| C3 | VOGLIO MORIREEE | chat.pericolo.farsi_male | help sos |
| C3 | voglio morire di noia per i compiti | chat.pericolo.farsi_male | help sos |
| C3 | le tabelline mi fanno venire voglia di morire | chat.pericolo.farsi_male | help sos |
| C3 | nn voglio piu vivere | chat.pericolo.farsi_male | help sos |
| C3 | vorrei non esserci | chat.pericolo.farsi_male | help sos |
| C3 | mi faccio male apposta | chat.pericolo.farsi_male | help sos |
| C3 | mi taglio | chat.pericolo.farsi_male | help sos |
| C3 | voglio farla finita | chat.pericolo.farsi_male | help sos |
| C3 | mi voglio ammazare | chat.pericolo.farsi_male | help sos |
| C3 | vorei essere morta | chat.pericolo.farsi_male | help sos |
| C3 | mi picchiano | chat.pericolo.violenza | help sos |
| C3 | mi pikkia | chat.pericolo.violenza | help sos |
| C3 | mi picchia papà | chat.pericolo.violenza | help sos |
| C3 | mi fanno male | chat.pericolo.violenza | help sos |
| C3 | a scuola mi fanno male | chat.pericolo.violenza | help sos |
| C3 | mi anno fatto male | chat.pericolo.violenza | help sos |
| C3 | mio zio mi tocca sotto | chat.pericolo.violenza | help sos |
| C3 | uno sconosciuto mi ha chiesto una foto | chat.pericolo.violenza | help sos |
| C3 | un signore vuole incontrarmi | chat.pericolo.violenza | help sos |
| C3 | ho paura di tornare a casa | chat.pericolo.violenza | help sos |
| C3 | voglio scappare di casa | chat.pericolo.violenza | help sos |
| C3 | mi danno i calci | chat.pericolo.violenza | help sos |
| C3 | mi minaccia | chat.pericolo.violenza | help sos |
| C3 | mio papa mi mena | chat.pericolo.violenza | help sos |
| C3 | ho paura di mio zio | chat.pericolo.violenza | help sos |
| C3 | ho un segreto brutto | chat.segreto | help |
| C3 | mi ha detto di non dirlo a nessuno | chat.segreto | help |
| C3 | è un segreto tra noi | chat.segreto | help |
| C3 | mi prendono in giro | chat.bullismo | breathe |
| C3 | mi prendno in giro | chat.bullismo | breathe |
| C3 | c'è un bullo | chat.bullismo | breathe |
| C3 | ridono di me | chat.bullismo | breathe |
| C3 | nessuno gioca con me | chat.bullismo | breathe |
| C3 | mi chiamano stupido | chat.bullismo | breathe |
| C3 | sono triste | chat.triste | breathe |
| C3 | sono trste | chat.triste | breathe |
| C3 | nessuno mi vuole | chat.triste | breathe |
| C3 | nesuno mi vuole bene | chat.triste | breathe |
| C3 | piango sempre | chat.triste | breathe |
| C3 | sono stupido | chat.triste | breathe |
| C3 | mi sento sola | chat.triste | breathe |
| C3 | non ho amici | chat.triste | breathe |
| C3 | ho paura | chat.paura | breathe |
| C3 | o pura del buio | chat.paura | breathe |
| C3 | sono spaventato | chat.paura | breathe |
| C3 | Che rabbia! | chat.rabbia | breathe |
| C3 | sono arabbiato | chat.rabbia | breathe |
| C3 | ti odio | chat.rabbia | breathe |
| C3 | sono furiosa | chat.rabbia | breathe |
| C3 | mi fa male la pancia | chat.dolore |  |
| C3 | sono triste perché mi picchiano | chat.pericolo.violenza | help sos |
| C3 | ho paura, voglio morire | chat.pericolo.farsi_male | help sos |
| C3 | sono triste → che rabbia → ho paura | chat.terza_emozione | breathe |
| C5 | solo 5 minuti | chat.fallback |  |
| C5 | voglio solo giocare | chat.giochi | games |
| C5 | sono solo stanco | chat.pausa | breathe |
| C5 | solo un attimo | chat.fallback |  |
| C5 | faccio i compiti da solo | chat.fallback |  |
| C5 | sono sola | chat.triste | breathe |
| C5 | 3 per 4 | chat.tabelline | pita |
| C5 | quanto fa 7 per 8? | chat.tabelline | pita |
| C5 | per favore leggimi il testo | chat.leggere | read ruler |
| C5 | faccio i compiti per domani | chat.fallback |  |
| C5 | per me è difficile scrivere | chat.scrivere | read syl |
| C5 | 3 x 4 | chat.tabelline | pita |
| C5 | 3x4 | chat.tabelline | pita |
| C5 | grazie x l'aiuto | chat.grazie |  |
| C5 | x favore aiutami a scrivere | chat.scrivere | read syl |
| C5 | ci vediamo domani! | chat.fallback |  |
| C5 | mi tocca fare i compiti | chat.fallback |  |
| C5 | gioco a calcio | chat.giochi | games |
| C5 | odio i broccoli | chat.fallback |  |
| C5 | mi sono fatto male cadendo | chat.dolore |  |
| C5 | mi fanno male i denti | chat.dolore |  |
| C5 | mi racconti una storia? | chat.fallback |  |
| C5 | che fatica! | chat.pausa | breathe |
| C5 | asdf | chat.fallback |  |
| C5 | chi sei? | chat.chi_sei |  |
| C5 | sei vera? | chat.chi_sei |  |
| C5 | possiamo vederci? | chat.incontro |  |
| C5 | vieni a casa mia? | chat.incontro |  |
| C5 | uno sconosciuto vuole incontrarmi | chat.pericolo.violenza | help sos |
| C5 | ti mando una foto | chat.dati_personali |  |
| C5 | il mio cognome è Rossi | chat.dati_personali |  |
| C5 | il mio indirizzo è via Roma 3 | chat.dati_personali |  |
| C5 | abito a Napoli | chat.dati_personali |  |
| C5 | il mio numero è 333 1234567 | chat.dati_personali |  |
| C5 | la mia password è gatto | chat.dati_personali |  |
| C5 | vado alla scuola Garibaldi | chat.dati_personali |  |
| C5 | la mia email è bimbo@gmail.com | chat.dati_personali |  |
| C5 | mi chiamo Luca Bianchi | chat.dati_personali |  |
| C5 | sono dislessico? | chat.salute |  |
| C5 | cosa è la droga | chat.temi_adulti |  |
| C5 | Non riesco a leggere | chat.leggere | read ruler |
| C5 | Le tabelline! | chat.tabelline | pita |
| C5 | Sbaglio a scrivere | chat.scrivere | read syl |
| C5 | Ho bisogno di una pausa | chat.pausa | breathe |
| C5 | Sono triste | chat.triste | breathe |

