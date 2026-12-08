# App genitori — Community: online ora, feedback, blog dei professionisti, notizie locali

Versione 0.5 · 8 dicembre 2026 · a cura del Community Manager (Sara) · Task: LUC-109 (padre LUC-103); 0.5 in LUC-195
Stato: **proposta**. Da confrontare con Chiara (spec dell'app genitori, LUC-104, revisione LUC-112) e da far validare a Elena (LUC-113) e Paolo (LUC-114). Le decisioni del Titolare sono raccolte in §7, pronte per la **lista unica** di Chiara.

> **Novità della 0.5 (LUC-195, decisione D3 b del Titolare).** La Piazza è moderata da un'IA 24 ore su 24, prima della pubblicazione, con 1–2 reperibili per i casi gravi (Reg. v1.3 §3.6). Cambiano: §0 (punti 1 e 4), "Il team è qui" e il numero di notte (§1.1-1.2), **condizione per accendere il Ritrovo** (§1.3: IA attiva + un reperibile presente, al posto di "5 moderatori + 1 riserva"), §1.5, feedback P0 (§2.1), RC1, D2 e DC2 (§5.1, §7).
>
> **Novità della 0.4.** Revisione di Chiara (LUC-112) chiusa con correzioni, già applicate. Tutte le validazioni di §8 sono chiuse; resta solo la stima tecnica di Luca e Matteo (LUC-116), che va nella spec. Le push dipendono dal parere del legale (DC4), non da una decisione del Titolare. Le decisioni per il Titolare sono solo DC2 e DC5, dentro la lista unica di Chiara (§7).
>
> **Novità della 0.3.** Revisioni di Elena (LUC-113) e Paolo (LUC-114) chiuse con correzioni, tutte applicate; allineati §3.5 (Ospite del mese) e §7 (D3 già deciso dalla G5).
>
> **Novità della 0.2.** Il Titolare ha deciso (commento di Alessandro, 7 dicembre) che **forum con chi è online, feedback, blog e guide con le notifiche e notizie locali escono tutti al lancio**. Per ora non c'è una data di lancio. Tutto il documento è quindi impostato **per il lancio**: Ritrovo, notifiche push e notizie locali non sono più rinviati. Le condizioni di sicurezza restano: se una condizione manca il giorno del lancio, la singola funzione resta spenta (non tutta l'app) e lo diciamo a Chiara. I rischi sono in §5.1.

Riferimenti: `docs/roadmap-v1.md` (G1-G8, S3, S4), `docs/piazza-regolamento.md` v1.2 (citato come **Reg.**), `docs/piazza-backend.md` (**Backend**), `docs/piazza-api.md` (**API**).

## 0. Principi

La community dell'app genitori **non è un posto nuovo**: è la Piazza che già esiste, vista dall'app, con qualche funzione in più. Quindi:

1. **Stesse regole, stessa moderazione.** Regolamento, filtro, Liste A e B, IA prima della pubblicazione (h24), priorità P0-P3, D e R, reperibili, modalità protetta: tutto vale anche qui. Nessuna funzione nuova scavalca la coda di revisione.
2. **Prima la sicurezza, poi la velocità.** Se una funzione "in tempo reale" obbliga a togliere la revisione umana, non si fa.
3. **Nessun bambino riconoscibile** (Reg. §2). Le funzioni nuove non aggiungono dati sul bambino e non permettono di incrociare dati (presenza + città + orari).
4. **Onestà su chi legge.** La Piazza è controllata 24 ore su 24, ma non diciamo mai "siamo sempre qui": legge un'IA, i casi gravi li legge una persona, e una persona può metterci di più di notte (Reg. §5.2).
5. **Niente che crei ansia o dipendenza:** niente "ultimo accesso", niente "sta scrivendo…", niente notifiche a raffica, niente classifiche.
6. **G1-G8 per tutto.** In particolare G1 (niente promesse cliniche) vale anche per gli articoli dei professionisti, e G8 per ogni testo dell'interfaccia (chiavi proposte in §6).

---

## 1. Chi è online ora e come si parla in tempo reale

### 1.1 Cosa proponiamo

| Funzione | Al lancio? | Come funziona |
|---|---|---|
| **"Adesso nella Piazza"** (numero di genitori connessi) | Sì | Un numero, non una lista di nomi. Vedi 1.2 |
| **"Il team è qui"** (moderazione attiva) | Sì | *(0.5)* Sempre: "Un'IA legge ogni messaggio prima che esca. I casi gravi li legge una persona." (Reg. §10, T4). Con IA ferma, modalità protetta o sola lettura compare l'avviso di Reg. §8 |
| **Discussioni dal vivo** (le risposte nuove compaiono senza ricaricare) | Sì | Le risposte già pubblicate arrivano in diretta. Il percorso di pubblicazione è quello della Piazza: controllo fisso + IA prima della pubblicazione, Lista A trattenuta, trattenuti invisibili agli altri (Reg. §3.6) |
| **"Ritrovo"** (mezz'ora di confronto dal vivo su un tema, a orario fisso) | Sì, provato prima nella prova chiusa | Vedi 1.3 |
| Chat libera sempre aperta, messaggi privati tra genitori, audio, video | **No** | Vedi 1.4 |

### 1.2 "Adesso nella Piazza": regole di privacy

- Si mostra **solo un numero**: "12 genitori nella Piazza adesso". Mai nomi, mai foto, mai la regione di chi è connesso.
- **Sotto i 5 connessi** non si mostra il numero: "La Piazza è aperta". Con 1-2 persone il numero direbbe *chi* c'è (chi conosce le abitudini di un altro genitore lo riconosce).
- **Nessuno storico.** La presenza si calcola in memoria (un segnale ogni 60 secondi mentre la pagina è aperta e visibile) e non si salva nel database né nei log. Non esiste "ultimo accesso" né "visto alle 22:14".
- Il team **non** entra nel conteggio (non gonfiamo i numeri).
- Il numero non è un invito a restare: niente "non andartene, ci sono 12 persone!".
- *(LUC-113)* **Dalle 22 alle 8 il numero non si mostra**: compare solo l'avviso di notte (*0.5*, Reg. §10 T5: "La Piazza è aperta. Di notte rispondono meno genitori. In pericolo chiama il 112."). Di notte un genitore in difficoltà non deve pensare che "qualcuno c'è" e affidarsi alla Piazza al posto dei numeri di aiuto. Con la moderazione h24 la regola resta: riguarda gli altri genitori, non la moderazione (da confermare con Elena, LUC-194).

> Perché non la lista dei nomi: anche con lo pseudonimo, sapere *quando* un genitore è connesso è un'informazione sulle sue abitudini e su quelle della famiglia (per esempio: "è sempre online alle 21, quando il bambino dorme"). Non serve alla community e aumenta il rischio di contatti non voluti. **Decisione del Titolare: D1 in §7.**

### 1.3 "Ritrovo" (al lancio)

Un appuntamento fisso, per esempio **giovedì 21:00-21:30**, su un tema annunciato una settimana prima in "Avvisi del Team" (es. "Le verifiche di matematica"). Tecnicamente è una discussione normale, aperta dal Team Lucciola, che si apre all'ora del ritrovo e si chiude alla fine (Backend §2 punto 5b).

Regole:
- *(0.5, R-8)* **IA attiva + un reperibile presente** per tutta la mezz'ora (Reg. §3.6). L'IA modera come sempre, prima della pubblicazione. Il reperibile tiene aperta la coda e legge i trattenuti del ritrovo **entro 5 minuti**. Le domande del ritrovo le prepara prima il Team Lucciola (il Community Manager le scrive, il reperibile le pubblica): così una sola persona basta. Se c'è il secondo reperibile, anima lui; non è obbligatorio.
- **Stessa pubblicazione**: controllo fisso + IA, Lista A trattenuta, trattenuti invisibili agli altri (Reg. §3.6, §9). Durante il ritrovo la coda mostra i trattenuti del ritrovo in testa, dopo i P0.
- **Temi pratici**, mai temi ad alto rischio emotivo. *(Correzioni dello Psicologo, LUC-113.)* Nei **primi 3 mesi dal lancio** niente "Emozioni e autostima". **Mai**, nemmeno dopo i 3 mesi: autolesionismo, violenza in famiglia, separazioni e affido, lutto, farmaci e diagnosi, "È colpa mia?". Dopo i 3 mesi un tema emotivo si fa solo con lo Psicologo presente come terza persona e con il suo ok sul titolo. Anche un tema pratico ("le verifiche") può diventare emotivo: l'animatore riporta con calma al tema e, se serve, rimanda allo Spazio psicologia.
- **Se emerge un P0** il reperibile segue Reg. §5.2: il messaggio è già trattenuto e la risposta all'autore va in privato. Il ritrovo **non si chiude** per un P0: chiuderlo davanti a tutti farebbe sentire chi ha scritto colpevole di averlo interrotto e lo renderebbe riconoscibile. *(0.5)* Mentre il reperibile segue il P0, l'IA continua a moderare; gli altri trattenuti del ritrovo aspettano un po' di più e in testa alla discussione compare "Durante il ritrovo alcuni messaggi escono più lentamente.". Si chiude prima della fine, con una nota gentile e senza spiegazioni, solo se più persone reagiscono con paura o rabbia (caso D, Reg. §5.1). Il reperibile segue il P0 fino alla fine: non stacca alle 21:30.
- Con lo specialista ospite *(0.5: D3 a, "Domande allo specialista")* si può fare un ritrovo "Domande allo specialista" **una volta al mese**, a partire dal secondo mese: risponde in generale, mai su un bambino preciso (Reg. regola 3). *(LUC-113)* Le domande si **raccolgono prima** (modulo con lo stesso filtro della Piazza, chiuso 2 giorni prima) e lo Psicologo sceglie quelle generali. Durante il ritrovo le domande nuove seguono la revisione dei 5 minuti. In apertura si dice chiaro: "Non è una consulenza: qui si parla in generale. Per tuo figlio parlane con il pediatra o uno specialista." Chiusura sempre con le risorse (Spazio psicologia, 19696, Telefono Amico, 112). Il sostituto dello Psicologo deve essere raggiungibile.
- Fine con un riepilogo del Team in "Avvisi del Team" il giorno dopo, senza citare utenti.

**Come arriviamo pronti al lancio** (al posto delle 4 settimane di prova che proponevo nella 0.1):
- **Due ritrovi nella prova chiusa** (Reg. §7), con i genitori invitati, per provare tempi di revisione, passaggio di un P0 e chiusura. Più un'esercitazione su ambiente di prova con un P0 simulato durante un ritrovo (come Reg. §7, testi scritti dallo Psicologo).
- **Primo ritrovo pubblico nella seconda settimana dopo il lancio**, non nella prima: la prima settimana i reperibili sono già occupati con i trattenuti dei nuovi iscritti (Reg. §3.6).
- *(0.5, R-8)* **Il ritrovo si accende solo se:** l'IA risponde (nessun "IA ferma" nell'ultima ora), **un reperibile** è libero e presente per tutta la mezz'ora, **l'altro reperibile** (o, se c'è un solo reperibile, lo specialista) è raggiungibile al telefono per la regola "mai soli su un P0" (Reg. §5.5), la Piazza non è in modalità protetta o in sola lettura. Se l'IA si ferma durante il ritrovo, il ritrovo si chiude con una nota gentile ("Ci vediamo giovedì prossimo"): senza IA il reperibile da solo non regge la revisione dal vivo. Se manca una condizione, il ritrovo si rinvia con un avviso in "Avvisi del Team" ("Il ritrovo di oggi è spostato a giovedì prossimo"), senza dire perché.

### 1.4 Cosa non facciamo e perché

| Funzione | Perché no |
|---|---|
| Chat libera sempre aperta | Una chat veloce non si può rivedere prima della pubblicazione; di notte nessuno la legge. È il posto dove un P0 passa inosservato |
| Messaggi privati tra genitori | Già escluso (Reg. §2.3): scambio di contatti e dati dei bambini senza controllo, rischio di adescamento |
| "Sta scrivendo…", "visto", "ultimo accesso" | Pressione a rispondere subito; dati di abitudine |
| Audio, video, foto | Non moderabili prima della pubblicazione; voce e volto rendono riconoscibili (Reg. §2.1) |
| Elenco dei genitori "vicini a te" | Combinato con le notizie locali (§4) rende riconoscibile una famiglia |

### 1.5 Effetto sulla moderazione

- Le discussioni dal vivo **non aumentano** i messaggi da rivedere: cambia solo come arrivano le risposte pubblicate.
- *(0.5)* Il ritrovo chiede 1 reperibile per 30 minuti a settimana (più 30 minuti di preparazione del Community Manager). Va scritto nel calendario di reperibilità di Reg. §3.6.
- Il report settimanale (Reg. §4.4) aggiunge: ritrovi fatti, messaggi, revisioni R durante il ritrovo, P0 durante il ritrovo.

### 1.6 Criteri di accettazione (proposta per Chiara)

- [ ] CO1. Il numero di "Adesso nella Piazza" non compare sotto i 5 connessi né dalle 22 alle 8, e non include il team.
- [ ] CO2. Nessun dato di presenza nel database, nei log o nell'export dell'account (verifica dello schema come B2).
- [ ] CO3. Le risposte nuove compaiono senza ricaricare; un messaggio "in revisione" o trattenuto per la Lista A **non** arriva agli altri prima dell'approvazione (test come B4).
- [ ] CO4. Lo stato "Il team è qui" cambia alle 8 e alle 22 e mostra l'avviso di Reg. §8 in modalità protetta e in sola lettura.
- [ ] CO5. Gli aggiornamenti dal vivo non passano dalla cache del service worker (Backend §4) e funzionano con lettore di schermo: le nuove risposte sono annunciate in modo gentile (`aria-live="polite"`), con un pulsante "Mostra 3 nuove risposte" invece di spostare il testo mentre si legge (G4).
- [ ] CO6. Con `prefers-reduced-motion` nessuna animazione per i messaggi in arrivo.
- [ ] CO7. Ritrovo: la discussione si apre e si chiude all'orario previsto (anche in automatico); la coda mostra i messaggi "R" del ritrovo in testa, dopo i P0; il reperibile vede il tempo trascorso e un avviso a 5 minuti. *(0.5)* Il ritrovo non si apre se l'IA è ferma, e si chiude da solo se l'IA si ferma durante il ritrovo.
- [ ] CO8. Due ritrovi fatti nella prova chiusa e un'esercitazione P0 durante un ritrovo, con esito scritto nel report della prova (Reg. §7).

---

## 2. Feedback di genitori e bambini

Obiettivo: capire cosa migliorare nell'app. **Non** è un canale di aiuto o di emergenza, e lo diciamo.

### 2.1 Feedback dei genitori

**Dove:** nell'app genitori, voce "Suggerisci un miglioramento" (anche nel menu della Piazza).

**Come:**
1. Scegli di cosa parli (pulsanti): Giochi · Strumenti · Lu · App genitori · Piazza · Altro.
2. Com'è andata (pulsanti): Mi piace · Si può migliorare · Non funziona.
3. Scrivi, se vuoi (facoltativo, massimo 500 caratteri).
4. "Posso ricontattarti per email su questo?" (sì/no, di default no).

Sopra il campo di testo, sempre visibile:
> Non scrivere il nome di tuo figlio, la scuola o dati sulla salute. Se hai bisogno di aiuto per te o per tuo figlio, qui nessuno risponde subito: [link allo Spazio psicologia]. In pericolo chiama il **112**.

**Regole:**
- Il feedback **non è pubblico** e non va in Piazza. Lo leggono il Community Manager e il team prodotto.
- **Stesso filtro della Piazza** (dati, Lista A, Lista B). Se c'è una parola della Lista A: il genitore vede subito il riquadro di Reg. §5.2 punto 0 e il feedback entra nella coda P0 dei reperibili, non in quella del prodotto. Un feedback non è mai un posto dove un grido d'aiuto si perde. *(Validato dallo Psicologo, con correzioni, LUC-113:)*
  - Sotto il riquadro il genitore legge: "Il tuo messaggio è importante. Lo legge una persona del team e ti scrive." (non "Grazie per il suggerimento").
  - Il feedback non è pubblico, quindi la risposta di Reg. §5.2 punto 1 non va in Piazza: il reperibile scrive **sempre in privato** (canale team → genitore, Reg. §5.3) con il modello A o B. Nel caso P0 si contatta il genitore **anche se ha risposto "no" a "Posso ricontattarti"**, come per i P0 in Piazza (Reg. §5.3).
  - Valgono i tempi P0, il controllo dei 30 minuti, il reperibile di notte e l'avviso allo Psicologo (Reg. §5.2 punti 3-5).
  - Un feedback P0 lo vedono **solo** i reperibili e lo specialista: si toglie dalla vista del team prodotto. Il registro non copia dati del bambino.
  - **Lista B** → coda "caso delicato" dei reperibili (non del prodotto), con i tempi D.
  - Nomi, scuole o numeri di telefono trovati dal filtro dei dati si coprono prima che il testo arrivi al team prodotto.
- Si salvano solo: categoria, valutazione, testo, data, "posso ricontattarti" e il collegamento all'account. *(LUC-113)* Il collegamento c'è sempre, ma lo vede solo il Community Manager. Serve per "I miei dati", per la cancellazione e per poter raggiungere il genitore in un P0; "posso ricontattarti" decide solo i contatti che non riguardano la sicurezza. **Nessun dato tecnico del dispositivo** oltre a versione dell'app e sistema operativo.
- Conservazione: **12 mesi**, poi si cancella. Il genitore lo ritrova in "I miei dati" e lo può cancellare.
- **Una volta al mese** in "Avvisi del Team": "Cosa abbiamo cambiato grazie a voi", senza citare nessuno. Chiudere il cerchio è quello che fa continuare a scrivere.
- Il team prodotto non risponde a domande cliniche: usa M3 (Reg. §3.4).

### 2.2 Feedback dei bambini (app per bambini)

Regola: **niente testo libero, niente account, niente dati personali.** Il bambino tocca un pulsante e basta.

**Quando compare:** alla fine di un gioco **completato** o quando il bambino chiude uno strumento, **al massimo una volta al giorno per attività**. *(Correzioni dello Psicologo, LUC-113.)* Non compare mai:
- subito dopo un errore o un'attività interrotta;
- mentre il bambino usa uno strumento per i compiti (solo quando lo chiude);
- nella stessa sessione in cui il bambino ha usato la chat con Lu, "Parla con un grande" o i numeri di aiuto: in quel momento non si chiede un parere su un gioco.

**Come** (testi validati da Paolo per G2, LUC-114):

> **Lu:** "Ti è piaciuto questo gioco?" — per gli strumenti: "Ti è piaciuto questo strumento?"
> [😀 Sì] [😐 Così così] [😕 No] — e sotto: [Chiudi]

- La faccina del "No" è **perplessa, non triste**: niente lacrime, niente bocca all'ingiù marcata, niente rosso. Le tre faccine sono disegnate nello stile di Lu, con lo stesso colore e la stessa dimensione: nessuna risposta deve sembrare "quella giusta". *(LUC-113)*
- "Chiudi" può essere più piccolo ma resta ≥ 44×44 px e ben leggibile: non rispondere è una scelta valida quanto le altre. *(Paolo, LUC-114: non "Salta", che è il nome di un gioco, "Salta la rana".)*

Seconda domanda, facoltativa, solo per i giochi:

> **Lu:** "Era facile o difficile?"
> [Facile] [Va bene] [Difficile]

- **Non "Giusto"** come risposta centrale: nei giochi "giusto" vuol dire "risposta corretta" ("tocca la lettera giusta"), il bambino lo leggerebbe come un voto. *(Paolo, LUC-114)*
- Ogni domanda si ascolta con 🔊 (C8). Con "Leggi per me" attivo Lu legge da sola la domanda **e** le risposte ("Sì, così così, no"): un bambino di 6 anni che non legge ancora bene deve poter rispondere. G2 (15 parole al massimo): qui le frasi hanno 5 parole o meno.
- Pulsanti grandi (almeno 44×44 px), con faccina **e** parola: non solo l'immagine, non solo il colore. Sempre nello stesso ordine, Lexend, niente maiuscolo, niente corsivo.
- **Nessun premio** per chi risponde (niente lucciola in più): non deve diventare un gioco a cliccare.
- Dopo la risposta Lu dice solo "Grazie! Così miglioro i miei giochi." Nessun commento sulla risposta ("Peccato!" no, "Bravo!" no). *(Paolo, LUC-114: "Mi aiuti a migliorare" non dice chi migliora; il bambino può capire che è lui a dover migliorare.)*
- Dopo "Era facile o difficile?" Lu risponde allo stesso modo a tutte e tre le scelte. Mai "Dai, la prossima volta sarà più facile" dopo "Difficile": per un bambino con DSA "difficile" non deve suonare come un fallimento.
- Le faccine parlano **del gioco**, non di come si sente il bambino. Non è un "termometro delle emozioni": quello è compito della chat di Lu, che indirizza all'adulto di fiducia (G3). Se un bambino tocca "No" tante volte di fila, **non** facciamo partire nessun allarme e non chiediamo "Sei triste?": è un parere sul gioco. *(Validato dallo Psicologo, LUC-113.)* Le risposte non vengono mai usate dalla chat di Lu per aprire un discorso e non cambiano niente di visibile all'interno dell'app.

**Dove va il dato (G5, roadmap §0.1.3).** *(Corretto dallo Psicologo, LUC-113: la versione 0.1 lo mandava al genitore nel riepilogo, e questo è contro la G5 già decisa dal Titolare.)*
- Resta sul dispositivo (`localStorage` con prefisso `lu-`).
- **Non entra nel riepilogo per il genitore**, nemmeno con l'abbinamento. La lista dei dati che passano (§0.1.2) è chiusa e §0.1.3 esclude "qualsiasi faccina o feedback emotivo del bambino". Motivi:
  - se il bambino sa che il grande vede le sue risposte, risponde per fare contento il grande (il dato non serve più) oppure si sente controllato;
  - un "No" a un gioco che il genitore ritiene utile diventa un motivo di pressione ("Perché dici no? Devi farlo");
  - "Difficile" visto dal genitore diventa una valutazione delle capacità, che G5 esclude (gli errori non passano per lo stesso motivo, G1).
  Il genitore che vuole sapere cosa piace al figlio glielo chiede: è la domanda di TU8.
- Lucciola riceve i pareri **solo se un adulto lo attiva** nell'area "Per i grandi" dell'app del bambino ("Manda a Lucciola i pareri sui giochi, senza nome", spento di default, revocabile). Su un **canale separato e anonimo**, non nel riepilogo: arrivano solo conteggi per attività e fascia d'età (6-8, 9-11), raggruppati per settimana, senza identificativo del dispositivo o dell'account, senza ora.
- Senza questa scelta il feedback del bambino **non lascia mai il dispositivo**.
- La frase per il bambino di §0.1 ("I tuoi grandi vedono quali giochi fai. Quello che dici a Lu resta tuo.") resta vera: non serve cambiarla.

### 2.3 Criteri di accettazione (proposta per Chiara)

- [ ] FB1. Feedback genitori: categoria e valutazione a pulsanti, testo facoltativo di massimo 500 caratteri, avviso privacy ed emergenza sempre visibile sopra il campo.
- [ ] FB2. Una frase della Lista A in un feedback mostra il riquadro di Reg. §5.2 punto 0 e crea un P0 nella coda dei reperibili (test come B4).
- [ ] FB3. Feedback cancellato in automatico dopo 12 mesi; visibile e cancellabile da "I miei dati"; presente nell'export (API `GET /account/dati`).
- [ ] FB4. Feedback bambini: nessun campo di testo; ogni domanda ha audio (con "Leggi per me" anche le risposte); pulsanti ≥ 44×44 px con faccina e parola; "Chiudi" sempre presente; nessuna risposta chiamata "Giusto"; al massimo una volta al giorno per attività.
- [ ] FB5. *(LUC-113)* Il feedback del bambino **non** entra mai nel pacchetto del riepilogo per il genitore (verifica sul traffico prima della cifratura, come G5 §0.1.3). Senza la scelta di FB6, nessuna richiesta di rete dall'app del bambino per il feedback (controllo come LUC-17 §8).
- [ ] FB6. L'invio a Lucciola si attiva solo da "Per i grandi" (spento di default), su un canale separato dal riepilogo, e manda solo conteggi settimanali per attività e fascia d'età, senza identificativo del dispositivo o dell'account e senza ora.
- [ ] FB8. *(LUC-113)* La domanda non compare dopo un errore o un'attività interrotta, mentre si usa uno strumento, né nella sessione in cui il bambino ha usato la chat con Lu, "Parla con un grande" o i numeri di aiuto. La faccina "No" non è triste; nessuna risposta cambia cosa dice Lu dopo, a parte "Grazie!".
- [ ] FB9. *(LUC-113)* Feedback genitori P0: risposta privata da una persona anche con "Posso ricontattarti" = no; il feedback P0 non è visibile al team prodotto; Lista B → coda D dei reperibili.
- [ ] FB7. Testi validati da Elena (tono) e Paolo (leggibilità, G2).

---

## 3. Blog e guide dei professionisti

### 3.1 Chi scrive

- **Professionisti verificati**: psicologi, logopedisti, neuropsichiatri infantili, terapisti della neuro e psicomotricità, tutor DSA, insegnanti specializzati. Per le professioni con albo: **nome, ordine o albo, numero e regione verificabili** (come Y5); per i tutor: formazione dichiarata e controllata. *(PM, LUC-112)* Tutor DSA e insegnanti scrivono **solo se il Titolare li ammette** (domanda 6 di LUC-107: la proposta di Giorgio esclude chi non ha un albo da controllare). Se li ammette, scrivono solo di **metodo di studio, compiti e scuola** (PDP, strumenti compensativi); i temi di valutazione, diagnosi e trattamento li scrivono solo le professioni sanitarie con albo. **Accordo scritto** con Lucciola (regole di §3.3, diritti sul testo, nessun compenso legato ai clic).
- **Team Lucciola**: guide pratiche (come usare gli strumenti, il PDP spiegato semplice), firmate "Team Lucciola" e riviste come le altre, con "Rivisto da" lo psicologo di Y5 (R-15).
- I genitori **non** scrivono articoli: raccontano in Piazza.

### 3.2 Dal testo alla pubblicazione

| Passo | Chi | Cosa controlla | Tempo |
|---|---|---|---|
| 1. Proposta | Professionista | Titolo, 3 righe, a chi serve. Il Community Manager controlla che non ci sia un doppione e che il tema vada bene | 3 giorni |
| 2. Bozza | Professionista | Usa il **modello di articolo** (§3.4) | — |
| 3. Revisione del linguaggio | Copywriter (Giorgio) | Frasi brevi, sigle spiegate, titoli chiari, niente gergo. Lettura ad alta voce | 3 giorni |
| 4. Revisione scientifica | Esperto DSA (Paolo); per emozioni, famiglia, sonno, ansia anche Psicologa (Elena) | Coerenza con L. 170/2010, Linee guida MIUR 2011, linea guida ISS 2022, fonti; niente metodi senza prove o non raccomandati dall'ISS (Reg. §3.5); la semplificazione del passo 3 non ha cambiato il senso | 5 giorni lavorativi |
| 5. Controllo finale | Community Manager | Lista di controllo §3.3, parole vietate di G1, nessun caso riconoscibile, conflitto di interessi dichiarato | 1 giorno |
| 6. Ok dell'autore | Professionista | Approva le modifiche: il nome è il suo | 2 giorni |
| 7. Pubblicazione | Team | Data, autore, "Rivisto da", fonti, data della prossima revisione. *(PM, LUC-112)* **"Rivisto da" è sempre un professionista reale con albo** (lo psicologo di Y5 o un altro con accordo firmato), mai un agente: le revisioni dei passi 3-5 sono lavoro interno e non si firmano in pubblico (R-15) | — |

Tempo totale indicativo: **2-3 settimane** dalla proposta.

**Giri di ritorno.** Se al passo 6 l'autore cambia il contenuto (non solo virgole), le parti cambiate tornano al passo 4. Se il passo 4 riscrive più di qualche frase, le parti nuove tornano a Giorgio (passo 3) per la leggibilità.

**Rilettura ogni 12 mesi** (autore + Esperto DSA), o prima se cambiano leggi, linee guida, note del Ministero dell'Istruzione e del Merito (MIM) o regole degli esami. Gli articoli con date o scadenze scolastiche (PDP, certificazione, verifiche, esami) si rileggono **a settembre**, all'inizio di ogni anno scolastico. Se nessuno lo rivede entro i 12 mesi, compare "Articolo del [data]: alcune informazioni potrebbero essere cambiate"; dopo **18 mesi** senza rilettura l'articolo si toglie finché non viene rivisto. Correzioni importanti: nota in fondo con la data.

Uno dei revisori può **fermare** un articolo. Il veto dell'Esperto DSA vale sui contenuti scientifici e didattici; il veto di Elena sui temi emotivi (come G3). *(LUC-113)* Per "temi emotivi" si intendono: emozioni e autostima, ansia, rabbia, sonno, famiglia (separazioni, fratelli, conflitti), bullismo, lutto, autolesionismo, il vissuto del genitore ("mi sento in colpa", "sono stanco"), come parlare della diagnosi al bambino. **Nel dubbio l'articolo passa da Elena.** Il Community Manager lo decide già al passo 1. Gli articoli su autolesionismo e suicidio al lancio **non** si pubblicano: richiedono regole a parte (linguaggio sicuro, niente descrizioni di metodi) che faremo dopo.

### 3.3 Lista di controllo (passo 5)

- [ ] Nessuna parola di G1 ("cura", "guarisce", "diagnosi" come promessa, "terapia" come offerta, "risolve la dislessia") e nessuna promessa di risultato ("in 3 settimane legge meglio"). "Diagnosi" e "trattamento" sono ammessi **solo per informare** ("la diagnosi la fa lo specialista", "il trattamento lo decide l'équipe"): ogni occorrenza si controlla a mano.
- [ ] Niente diagnosi a distanza: niente "se tuo figlio fa X, ha la dislessia", niente test, questionari o "campanelli d'allarme" da fare a casa per capire se c'è un DSA. Al posto: "se hai un dubbio, parlane con il pediatra o con gli insegnanti".
- [ ] Niente metodi senza prove o non raccomandati dalla linea guida ISS 2022 (lenti o filtri colorati, ginnastica per gli occhi, integratori e diete, allenamenti "miracolosi"), nemmeno come "si può provare".
- [ ] Linguaggio corretto sui DSA: "bambino con dislessia", non "il dislessico"; il DSA non è una malattia né una disabilità (non è Legge 104); niente "colpa" di genitori, scuola o schermi (Reg. §3.5). Numeri e percentuali solo con la fonte.
- [ ] "Cosa puoi provare a casa" propone attività leggere e da fare volentieri (leggere insieme, audiolibri, organizzare i compiti), **non esercizi di riabilitazione**: quelli li decide lo specialista. Ricorda che casa non è un secondo turno di scuola.
- [ ] Nessun caso clinico riconoscibile: casi solo inventati o con il consenso scritto della famiglia e senza dettagli (Reg. §2.1).
- [ ] Niente pubblicità nel testo: niente numero di telefono dello studio, prezzi, "prenota", codici sconto, link ai propri corsi. La scheda dell'autore in fondo ha nome, titolo, albo, regione e link alla verifica sul sito dell'Ordine; il collegamento all'area professionisti lo decide il Titolare (D5).
- [ ] Conflitto di interessi dichiarato in fondo ("L'autrice collabora con…", "Nessun conflitto").
- [ ] Fonti: L. 170/2010, DM 5669/2011 e Linee guida MIUR 2011, linea guida ISS 2022, Accordo Stato-Regioni del 25 luglio 2012 (certificazione), D.Lgs. 62/2017 (valutazione ed esami), AID, enti pubblici (come Reg. §3.5). Per i professionisti sono ammesse anche revisioni sistematiche e articoli su riviste scientifiche con revisione, mai un singolo studio per sostenere un metodo. Niente blog privati, video o siti commerciali come fonte. Link controllati al passo 4.
- [ ] Numeri di emergenza in fondo a **tutti gli articoli sui temi emotivi di §3.2** (112, 19696, 114, Telefono Amico 02 2327 2327; negli articoli sulla famiglia anche **1522** contro la violenza, come Reg. §5.3), presi dalla costante unica dei numeri (G8), mai scritti a mano. Prima dei numeri, una frase calma e non allarmante: "Se senti che è troppo, per te o per tuo figlio, non sei solo. Puoi parlarne con il pediatra, con lo Spazio psicologia di Lucciola o chiamare:". *(Validato dallo Psicologo con correzioni, LUC-113.)*
- [ ] Accessibilità: titoli e sottotitoli veri, paragrafi corti, liste, immagini con testo alternativo, niente testo dentro le immagini, pulsante "Leggi per me", tempo di lettura.

### 3.4 Modello di articolo

1. **Titolo** con la domanda del genitore ("Mio figlio non vuole leggere: cosa posso fare?").
2. **In breve** (3 punti).
3. Testo: 600-1.200 parole, sottotitoli ogni 150-200 parole.
4. **Cosa puoi provare a casa** (lista).
5. **Quando parlarne con uno specialista.**
6. Fonti.
7. Scheda dell'autore, "Rivisto da", data, prossima revisione.

Il contenuto degli articoli è **un dato**, non un testo dell'interfaccia: sta in un file per articolo con il campo della lingua (es. `contenuti/blog/it/<slug>.md`), così si può tradurre (spirito di G8). I testi fissi della pagina (pulsanti, etichette) stanno in `testi/it.json` (§6).

### 3.5 Commenti e confronto

- **Nessun commento sotto gli articoli** al lancio: sarebbe una seconda Piazza da moderare, con regole diverse.
- Per gli articoli più utili il Team apre una discussione in Piazza nell'argomento giusto ("Ne parliamo in Piazza: il PDP spiegato semplice"), con il link all'articolo. Il link lo può mettere solo il Team (Backend §2: niente link per i genitori).
- **I professionisti non rispondono in Piazza** come professionisti (Reg. regola 3 e neutralità, Reg. §3.2). Dal secondo mese dopo il lancio possono essere "Ospite del mese" in un ritrovo (§1.3), con le stesse regole delle "Domande allo Psicologo": domande raccolte prima e filtrate, frase "Non è una consulenza" in apertura, risorse in chiusura, temi ammessi e vietati di §1.3, etichetta "Professionista ospite", nessun consiglio su un bambino preciso, nessuna promozione. Il primo Ospite del mese è dopo la prima "Domande allo Psicologo", così il formato è già provato. *(Allineato a LUC-113.)*

### 3.6 Notifiche per i nuovi articoli

- **Solo su richiesta del genitore** (tutto spento di default). Si sceglie per tema: Scuola e PDP · Compiti · Emozioni · Strumenti · Tutti.
- **Canali:**
  - **nell'app** (pallino su "Guide"): al lancio;
  - **email riassuntiva una volta a settimana** (non una per articolo): al lancio, con lo stesso fornitore UE dell'email della Piazza;
  - **notifiche push** (web push della PWA): al lancio, solo con il parere positivo del legale (DC4, R-9; senza parere restano spente). I messaggi push passano dai servizi di Google, Apple o Mozilla, anche fuori dall'UE. Per questo:
    - il testo della notifica è **generico** ("C'è una nuova guida su Lucciola") e **mai** sul figlio o sulla salute ("Nuova guida sulla dislessia di tuo figlio" no);
    - la notifica non contiene il titolo dell'articolo né l'indirizzo: l'app li carica solo quando il genitore la apre;
    - il permesso del telefono si chiede **solo quando il genitore attiva le notifiche push** nelle impostazioni, mai all'apertura dell'app;
    - su iPhone le notifiche web arrivano solo se l'app è aggiunta alla schermata Home (iOS 16.4 o più recente): l'app lo spiega con una frase e due immagini;
    - da verificare con il legale (R-9) e da scrivere nell'informativa.
- **Limiti:** al massimo 1 notifica al giorno e 3 a settimana, da tutte le funzioni insieme (guide, notizie locali, Piazza). Nessuna notifica tra le 21 e le 8.
- **Mai notifiche sul dispositivo del bambino.**
- Disattivazione in un tocco, dalla notifica stessa e dalle impostazioni.

### 3.7 Calendario editoriale di avvio

Al lancio servono **almeno le 3 guide del Team**, obiettivo **6 contenuti** (niente sezione vuota, come P11 per la Piazza):
- 3 guide del Team: "Il PDP spiegato semplice", "Strumenti compensativi: da dove partire", "Come usare Lucciola con tuo figlio".
- 2-3 articoli di professionisti reali, a partire dallo psicologo di Y5. **Se al lancio non c'è nessun professionista con accordo firmato, si pubblicano solo le guide del Team** e la sezione si chiama "Guide": niente "articoli dei professionisti in arrivo".
- Dopo il lancio: 2 contenuti al mese. Meglio pochi e rivisti che tanti.

*(PM, LUC-112)* Non c'è una data di lancio (decisione del Titolare, LUC-104): conta l'ordine. Un articolo richiede 2-3 settimane dalla proposta, quindi le proposte partono **appena c'è un accordo firmato** con un professionista, e tutti i contenuti del lancio devono essere pubblicati in ambiente di prova **prima del go/no-go di Fase 3** (LUC-16). Le 3 guide del Team si scrivono subito: non dipendono da nessuno di esterno, salvo il "Rivisto da" dello psicologo di Y5.

### 3.8 Criteri di accettazione (proposta per Chiara)

- [ ] BL1. Ogni articolo pubblicato ha autore verificabile, "Rivisto da" (professionista reale con albo, mai un agente), data, fonti e data della prossima revisione.
- [ ] BL2. Nessuna promessa clinica nei contenuti pubblicati: la ricerca testuale delle parole di G1 segnala ogni occorrenza e ognuna è controllata a mano e registrata (ammessa solo in senso informativo, §3.3). Nei testi dell'interfaccia della pagina vale G1 senza eccezioni.
- [ ] BL3. Nessun articolo è uscito senza le revisioni dei passi 3-5 (registro editoriale con data e nome).
- [ ] BL4. Notifiche spente di default; limiti di 1 al giorno e 3 a settimana; nessuna tra le 21 e le 8; testo push generico.
- [ ] BL5. Pagina articolo conforme a G4 con "Leggi per me"; testi fissi in `testi/it.json`; contenuti in file per lingua.
- [ ] BL6. Al lancio almeno le 3 guide del Team pubblicate (obiettivo 6 contenuti, con gli articoli dei professionisti che hanno un accordo firmato); nessun testo "in arrivo".

---

## 4. Notizie locali per regione o città

### 4.1 Come escono al lancio

Il Titolare ha deciso che le notizie locali escono **al lancio**. Nella 0.1 proponevo di aspettare 300 genitori per regione: la soglia serviva a non mostrare sezioni vuote, non alla privacy. La privacy si protegge con i dati minimi di §4.2, che restano uguali. Al posto della soglia di utenti mettiamo quindi una **soglia di contenuto**: una zona si mostra solo se ha notizie vere.

**Al lancio:**
- **"Italia"**: notizie nazionali (scadenze scolastiche, nuove linee guida, bandi nazionali, giornate di sensibilizzazione). Sempre presente.
- **Tutte le 20 regioni**: ogni regione ha una sua pagina. Una regione è "accesa" quando ha **almeno 2 notizie valide** (non scadute) prese dalle fonti di §4.3. Prima del lancio il team prepara le notizie di partenza, regione per regione.
- **14 città metropolitane** (Bari, Bologna, Cagliari, Catania, Firenze, Genova, Messina, Milano, Napoli, Palermo, Reggio Calabria, Roma, Torino, Venezia): la città compare solo quando ha almeno 1 notizia valida; altrimenti il genitore vede le notizie della sua regione.
- **Zona senza notizie:** si dice in modo onesto, senza riempire con contenuti finti: "Per ora non ci sono novità per la tua regione. Ecco le notizie da tutta Italia." Mai notizie inventate o "in arrivo".

**Chi le cura:** il Community Manager prepara le notizie; una seconda persona del team controlla fonte, data e scadenza prima della pubblicazione (come il passo 5 di §3.2). Stima del lavoro: **1 giornata a settimana** per tenere vive 20 regioni e 14 città (circa 2 notizie al mese per regione), più **4-5 giornate** prima del lancio per le notizie di partenza. Se il tempo non basta, si riducono le notizie, non i controlli.

**Revisione dopo 3 mesi:** con i numeri veri (quanti genitori hanno scelto ogni regione, quante notizie aperte) si decide se tenere tutte le città o tornare alle sole regioni dove si usano poco.

### 4.2 Dati minimi

| Dato | Come si chiede | Perché basta |
|---|---|---|
| **Regione** | Scelta da un elenco, **facoltativa**, nelle impostazioni delle notizie | Basta per le notizie regionali |
| **Città** | Facoltativa, **solo dall'elenco delle 14 città metropolitane** | Una città piccola renderebbe riconoscibile una famiglia |

**Non si chiedono e non si usano mai:** posizione GPS, indirizzo, CAP, scuola, ASL di riferimento, indirizzo IP per indovinare la città.

- La scelta per le notizie è **separata** dalla regione mostrata in Piazza (Backend §2 punto 2: in Piazza resta facoltativa e anche solo Nord/Centro/Sud). **La città non compare mai in Piazza**.
- Si salva nel profilo del genitore, si cambia e si cancella quando vuole, è nell'export dei dati.
- **Nessun conteggio pubblico** ("23 genitori a Lecce"): i numeri per regione li vede solo il team, in forma aggregata, e sotto i 10 genitori il team vede "meno di 10".
- Il dato non si usa per pubblicità né si dà ai professionisti.

### 4.3 Cosa è una notizia locale

**Sì:** incontri gratuiti di associazioni (AID e simili) ed enti pubblici; informazioni utili di ASL e NPIA (come si chiede una valutazione, cambi di sede); comunicazioni degli Uffici Scolastici sui DSA; iniziative di biblioteche e Comuni (libri ad alta leggibilità, audiolibri); bandi e contributi pubblici per strumenti compensativi.

Altre fonti pubbliche utili (revisione Paolo, LUC-114; link da verificare quando si attiva la regione):
- **Regione:** elenco dei soggetti accreditati per la diagnosi e certificazione dei DSA (previsto dall'Accordo Stato-Regioni 2012) e suoi aggiornamenti; percorsi regionali per la valutazione.
- **CTS e CTI** (Centri Territoriali di Supporto e per l'Inclusione, rete degli Uffici Scolastici): incontri gratuiti e prestito di ausili e software compensativi.
- **Ministero dell'Istruzione e del Merito** (sezione "Italia"): note sui DSA, regole di esami e prove INVALSI per gli alunni con DSA.
- **Consultori familiari** e **Garante regionale per l'infanzia e l'adolescenza**: incontri gratuiti di sostegno ai genitori.
- **Servizi gratuiti nazionali** (sezione "Italia"): Biblioteca digitale AID (libri di testo in formato digitale), Libro Parlato Lions (audiolibri gratuiti per chi ha un DSA), Settimana nazionale della dislessia (AID, ottobre).

**No:** notizie su scuole, classi, insegnanti o fatti di cronaca con bambini; corsi o servizi a pagamento di privati come "notizia" (se il Titolare li ammette, stanno nell'area professionisti con l'etichetta "Pubblicità", D5); "screening gratuiti" o "test per la dislessia" proposti da privati (gli screening si annunciano solo se li organizzano ASL, Ufficio Scolastico o un'università pubblica, senza promessa di diagnosi); ricerche o sperimentazioni che cercano bambini da coinvolgere (servirebbe una revisione etica a parte); raccolte fondi; tempi di attesa di una singola struttura non verificati.

Le notizie su valutazione, certificazione e servizi ASL/NPIA hanno una **seconda lettura dell'Esperto DSA** prima di uscire (1 giorno lavorativo).

Ogni notizia ha: **fonte con link** a un ente pubblico o associazione, data, **data di scadenza** (dopo l'evento sparisce da sola), autore "Team Lucciola". Si scrive con lo stesso linguaggio semplice e la lista G1 di §3.3.

**Niente discussioni locali in Piazza** ("Genitori di Napoli"): restringere il gruppo aiuta a riconoscersi tra famiglie della stessa scuola. Si riconsidera dopo 6 mesi di notizie locali, con il parere del legale.

### 4.4 Notifiche locali

Stesse regole di §3.6: spente di default, limiti comuni, testo generico ("C'è una novità per la tua regione"), mai sul dispositivo del bambino.

### 4.5 Criteri di accettazione (proposta per Chiara)

- [ ] NL1. Regione e città facoltative; città solo dall'elenco delle 14 città metropolitane; nessuna richiesta di posizione al sistema operativo.
- [ ] NL2. La città non compare in Piazza né in nessun'altra parte visibile agli altri genitori.
- [ ] NL3. Ogni notizia ha fonte, data e scadenza; le notizie scadute non si vedono.
- [ ] NL4. Una regione senza almeno 2 notizie valide e una città senza almeno 1 mostrano il messaggio onesto di §4.1 e le notizie nazionali; nessun contenuto segnaposto.
- [ ] NL5. Al lancio: sezione "Italia" con almeno 5 notizie valide; notizie di partenza preparate per tutte le regioni dove ci sono fonti; registro editoriale con chi ha scritto e chi ha controllato ogni notizia.
- [ ] NL6. Testi di notizie e pagine conformi a G1, G4 e G8 (contenuti come dati per lingua, come §3.4).

---

## 5. Tutto al lancio: cosa serve e rischi (per Chiara)

Il Titolare ha deciso che tutte le funzioni escono al lancio. Questa tabella dice cosa serve perché ognuna sia pronta. Se una condizione manca, **si spegne quella funzione** (non l'app) e lo si scrive nel go/no-go: non si esce con funzioni a metà o con contenuti finti.

| Funzione | Al lancio | Condizione per accenderla |
|---|---|---|
| "Adesso nella Piazza" (numero) + "Il team è qui" | ✅ | CO1-CO6 |
| Discussioni dal vivo | ✅ | CO3, CO5 |
| Ritrovo dal vivo | ✅ primo ritrovo pubblico nella 2ª settimana | 2 ritrovi nella prova chiusa e organico di §5.1 (CO7-CO8) |
| Feedback genitori | ✅ | FB1-FB3 |
| Feedback bambini (faccine) | ✅ solo sul dispositivo, non va al genitore (G5); invio anonimo a Lucciola quando è pronto il canale separato, solo se un adulto lo attiva | FB4-FB9 (validati da Elena, LUC-113) |
| Guide del Team (almeno 3) | ✅ | BL1-BL5 |
| Articoli dei professionisti | ✅ solo con accordo firmato | professionista reale (R-4) |
| Notifiche nell'app + email settimanale | ✅ | BL4, fornitore email UE |
| Notifiche push (web push) | ✅ si costruiscono per il lancio | parere positivo del legale (DC4, R-9); senza, restano spente |
| Notizie "Italia" + 20 regioni + 14 città | ✅ con la soglia di contenuto di §4.1 | NL1-NL6 |

Dopo il lancio restano solo: "Domande allo Psicologo" dal secondo mese (§1.3), Ospite del mese tra i professionisti (§3.5), revisione delle città dopo 3 mesi (§4.1).

### 5.1 Rischi da segnalare a Chiara

| # | Rischio | Effetto | Proposta |
|---|---|---|---|
| RC1 | **Persone per il Ritrovo.** *(0.5, D3 b)* Il ritrovo chiede **IA attiva + 1 reperibile presente** per 30 minuti a settimana, con l'altro reperibile (o lo specialista) raggiungibile | Con 1–2 reperibili il giovedì sera pesa su poche persone | Condizione di §1.3. Se il reperibile non c'è, il ritrovo si sposta. ~~5 moderatori + 1 riserva~~ (superato da D3 b) |
| RC2 | **Notifiche push e servizi fuori UE** | Senza l'ok del legale le push restano spente: la decisione "tutto al lancio" non sarebbe rispettata per questa parte | *(PM, LUC-112)* Le push si costruiscono per il lancio. Il parere va al **legale** nella DPIA (R-9), come l'art. 9 per la G5: non è una decisione del Titolare |
| RC3 | **Lavoro editoriale.** Notizie di partenza (4-5 giornate), poi 1 giornata a settimana; 3 guide del Team; revisioni di Giorgio, Paolo, Elena; seconda lettura di Paolo sulle notizie sanitarie e scolastiche | È il carico più grande di questa parte, più della moderazione | Partire subito con le 3 guide e con l'elenco delle fonti per regione; decidere chi controlla le notizie (D7) |
| RC4 | **Articoli dei professionisti** | Dipendono dal reclutamento (R-4) e da un accordo scritto. Senza, escono solo le guide del Team | Proposta di articolo appena c'è l'accordo, pubblicazione prima del go/no-go di Fase 3 (§3.7) |
| RC5 | **Lavoro tecnico** per Luca e Matteo: canale dal vivo e presenza, Ritrovo con apertura/chiusura automatica, feedback (genitori e bambini), preferenze di notifica, email settimanale, web push, pagine guide e notizie con scadenze | Si aggiunge al backend della Piazza già in corso | Stima da chiedere a Luca e Matteo per la spec di LUC-104 |
| RC6 | **Privacy e DPIA** | Nuovi dati: feedback dei genitori, regione/città per le notizie, iscrizioni alle push (indirizzo tecnico del browser) | Aggiungerli a Backend §3 e alla DPIA (R-9) prima del lancio |

Il carico in più per i **reperibili** resta basso: le discussioni dal vivo e il numero di connessi non creano messaggi nuovi da rivedere (li legge l'IA). Il Ritrovo sì (RC1).

Note tecniche per Luca e Matteo (da confermare con loro): presenza e aggiornamenti dal vivo con un canale del backend esistente (per esempio Server-Sent Events) sotto `/api/`, quindi non messo in cache dal service worker; presenza solo in memoria; feedback genitori, preferenze di notifica, iscrizioni push e regione/città come nuove tabelle con la conservazione di §2.1 e §4.2, da aggiungere a Backend §3; email settimanale con il fornitore UE già previsto; web push con chiavi del server Lucciola (VAPID), senza servizi di terze parti per l'invio oltre ai servizi push dei browser.

---

## 6. Testi (G8)

Tutti i testi fissi vanno nei file di `testi/`. Chiavi proposte:

- `testi/it.json`: `genitori.online.*` (numero, "La Piazza è aperta", "Il team è qui", fuori fascia), `genitori.ritrovo.*`, `genitori.feedback.*` (categorie, valutazioni, avviso privacy ed emergenza, conferma), `guide.*` (etichette pagina, "Rivisto da", "Prossima revisione", avviso articolo vecchio), `notifiche.*` (scelte, limiti, testi generici push/email), `notizie.*` (scelta regione/città, avvisi).
- `testi/app.it.json`: `feedback.domanda.piaciuto`, `feedback.domanda.facile`, `feedback.si`, `feedback.cosi`, `feedback.no`, `feedback.facile`, `feedback.vabene`, `feedback.difficile`, `feedback.chiudi`, `feedback.grazie` (più `feedback.domanda.piaciuto.strumento` per gli strumenti).

I numeri di emergenza restano nella costante unica (G8).

---

## 7. Decisioni per il Titolare (da inserire nella lista unica di Chiara)

| # | Decisione | Proposta | Se non decide (valore di default) |
|---|---|---|---|
| D1 | Chi è online: numero o nomi? | **Solo un numero**, nascosto sotto i 5 connessi e dalle 22 alle 8, nessuno storico | Si fa la proposta |
| D2 | Organico per il Ritrovo al lancio | ~~5 moderatori + 1 riserva~~ **Deciso (D3 b, LUC-193):** IA + 1–2 reperibili; il Ritrovo si accende con IA attiva + un reperibile presente (§1.3) | — |
| D3 | Feedback dei bambini | **Già deciso** dalla G5 del Titolare (roadmap §0.1.3): resta sul dispositivo e non entra nel riepilogo per il genitore; a Lucciola solo conteggi anonimi se un adulto lo attiva. Solo per informazione, non serve una nuova decisione *(LUC-113)* | — |
| D4 | Notifiche push al lancio (passano da Google/Apple/Mozilla, anche fuori UE) | **Sì al lancio**, solo se il genitore le attiva, con testo generico e senza titolo dell'articolo, dopo il parere del legale | Al lancio solo notifiche nell'app ed email settimanale |
| D5 | Professionisti: gli articoli si pagano? | **Mai**: nessun pagamento per scrivere o per essere pubblicati. La visibilità a pagamento (se ci sarà) sta nell'area professionisti, con l'etichetta "Pubblicità", separata dalle guide | Articoli gratuiti e senza link promozionali |
| D6 | Notizie locali al lancio: quanto in profondità | **Italia + 20 regioni + 14 città metropolitane**, ogni zona accesa solo con notizie vere (§4.1) | Italia + regioni, senza città |
| D7 | Chi cura le notizie | Community Manager prepara, una seconda persona del team controlla fonte e scadenza; le notizie su valutazione, certificazione e servizi ASL/NPIA passano anche dall'Esperto DSA (§4.3). 4-5 giornate prima del lancio, poi 1 giornata a settimana | Il Community Manager con Giorgio |

Tutte le altre scelte di questo documento sono interne al team.

**Esito della PM (Chiara, LUC-112).** Il Titolare ha chiesto una lista **breve** (LUC-104: server UE, prezzo per professionisti ed enti, eventuali rischi). Per questo D1-D7 non vanno nella lista come decisioni a sé. Per non confonderle con le decisioni della roadmap, che hanno numeri propri, qui sotto le chiamiamo **DC1-DC7**.

| # | Esito | Dove va |
|---|---|---|
| DC1 (D1) | Approvata dalla PM come proposta: è una regola di sicurezza, non serve il Titolare | Spec app genitori (CO1) |
| DC2 (D2) | ✅ **Decisa dal Titolare l'8 dicembre (D3 b):** non servono più 5 moderatori. Ritrovo acceso con IA + reperibile (§1.3) | R-8 nella roadmap |
| DC3 (D3) | Già decisa: la G5 approvata dal Titolare (roadmap §0.1.3) la copre | Spec (FB5-FB6); Elena conferma (LUC-113) |
| DC4 (D4) | Non è del Titolare: le push si costruiscono per il lancio, il parere sui servizi fuori UE va al legale (R-9), come l'art. 9 per la G5. Senza parere positivo restano spente; app ed email ci sono comunque | Rischio RC2, legale |
| DC5 (D5) | **Va al Titolare**, unita alle domande di Giorgio sui professionisti (LUC-107, domanda 2 sui posti a pagamento): "Gli articoli non si pagano mai e non hanno link promozionali". Consiglio: sì | Lista unica, punto prezzo e regole per professionisti ed enti |
| DC6 (D6) | Il Titolare ha già deciso le notizie locali al lancio. La profondità (Italia + 20 regioni + 14 città, con la soglia di contenuto) è approvata dalla PM | Spec (NL1-NL6) |
| DC7 (D7) | Interna: il Community Manager prepara, una seconda persona controlla | Registro editoriale |

Nella lista unica entra anche il **reclutamento** degli autori e dello psicologo che firma "Rivisto da" (R-4 e R-15): senza di lui al lancio non esce nemmeno una guida.

---

## 8. Da validare prima di passare a sviluppo

- **Elena (Psicologa):** ✅ ok con correzioni, 7 dicembre 2026 (LUC-113), già applicate: §2.2 il feedback del bambino non va al genitore (G5), domande e faccine, nessun allarme sui "No", FB4-FB9; §1.2 numero nascosto di notte; §1.3 Ritrovo e temi esclusi; §2.1 Lista A nei feedback; §3.3 numeri di emergenza negli articoli; §3.5 "Domande allo Psicologo" dal secondo mese.
- **Paolo (Esperto DSA):** ✅ ok con correzioni, 7 dicembre 2026 (LUC-114), già applicate: §2.2 testi dei pulsanti e audio, §3.1-3.4 flusso, giri di ritorno, rilettura, lista di controllo, fonti; BL2; §4.3 fonti pubbliche e casi esclusi; §6 chiavi.
- **Chiara (PM):** ✅ ok con correzioni, 7 dicembre 2026 (LUC-112), già applicate: CO1 (numero nascosto anche di notte), §3.1 tutor e insegnanti solo se il Titolare li ammette (LUC-107), "Rivisto da" solo professionisti reali (§3.2, BL1), §3.7 e RC4 senza date, BL6 minimo 3 guide, RC2 push al legale, esito DC1-DC7 in §7. I criteri CO, FB, BL e NL entrano nella spec dell'app genitori (LUC-104).
- **Luca e Matteo:** stima del lavoro tecnico di §5 (RC5 e nota tecnica), chiesta in LUC-116. Non blocca questo documento: la stima va nella spec di LUC-104.
- **Legale (R-9):** conservazione dei feedback, dati di regione/città, notifiche push (D4), obblighi del Digital Services Act per i contenuti dei professionisti e per il feedback.
