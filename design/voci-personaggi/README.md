# Voci dei personaggi: le prove (LUC-245)

Il Titolare vuole sentire i personaggi della Squadra Scintilla con voci adulte da cartone, non con la voce di Lu o del telefono.
Qui ci sono **2 voci italiane della libreria ElevenLabs per ogni personaggio**, ognuna con 3 battute.

**Come ascoltare:** aprite `prove.html` nel browser (doppio clic sul file). Per ogni personaggio: "Ascolta le 3 battute" con la voce 1 e con la voce 2, oppure una battuta alla volta. In alto c'è Lu (Carlotta) per confronto.

- Personaggi, voci e battute sono in `personaggi.json`. Le battute vengono da `docs/avventure/squadra-scintilla-testi.md` e dal concept §2.2 (Lontra Notizia al posto della tartaruga), senza le didascalie e con i numeri in lettere.
- `genera.py` fa gli mp3 in `audio/` e `dati.js` per la pagina. Usa solo la sintesi: **nessuna voce è stata aggiunta all'account** del Titolare. Chiave in `~/.config/lucciola/elevenlabs.env`, mai nel repo.
- Spesa: 2.288 caratteri (36 audio). Impostazioni uguali per tutte: `eleven_multilingual_v2`, stabilità 0,4, stile 0,45, velocità 0,9.
- Sono solo prove: nell'app parla ancora solo Lu. Quando il Titolare sceglie, le voci scelte si usano per le battute dei personaggi nell'avventura.
