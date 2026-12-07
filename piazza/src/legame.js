// Passaggio cifrato del riepilogo: app del bambino → app genitori (docs/roadmap-v1.md §0.1, schema di LUC-110).
// Il server fa solo da passaggio: riceve pacchetti cifrati tutti uguali (1 KB), li consegna dal giorno dopo l'arrivo
// e li cancella appena il genitore conferma di averli salvati (al massimo dopo 14 giorni).
// Non vede mai la chiave: riceve solo le chiavi pubbliche dei due dispositivi e una prova HMAC che non sa verificare.
// Nessun account del bambino, nessun legame con l'account della Piazza, nessuna ora salvata (né nel database né nei log):
// per queste chiamate i limiti anti-abuso stanno solo in memoria.
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ErroreApi } from './servizio.js';
import { hashToken, nuovoId, nuovoToken } from './sicurezza.js';
import { LimiteInMemoria } from './limite.js';

const errore = (stato, codice) => new ErroreApi(stato, codice);
const datiNonValidi = () => errore(422, 'dati_non_validi');

const B64URL = (n) => new RegExp(`^[A-Za-z0-9_-]{${n}}$`);
const PID = B64URL(22);
const CHIAVE = B64URL(87); // P-256 non compressa, 65 byte
const PROVA = B64URL(43); // HMAC-SHA-256, 32 byte
const CONTENUTO = B64URL(1382); // 12 (iv) + 1008 + 16 (tag) = 1036 byte, tutti uguali (js/legame.js)
const HASH = B64URL(43); // hashCodice() di js/legame.js: SHA-256 di "lucciola-server-v1|<codice>"
const MAX_PER_INVIO = 14;
const MAX_IN_ATTESA = 60;
const MAX_ERRORI_CODICE = 5;

const soloCampi = (dati, campi) => {
  if (Object.keys(dati).some((k) => !campi.includes(k))) throw datiNonValidi();
};

export class Legame {
  constructor({ db, config }) {
    this.db = db;
    this.config = config;
    this.limite = new LimiteInMemoria();
  }

  #limite(chiave, massimo, minuti) {
    if (!this.limite.conta(chiave, massimo, minuti * 60_000)) throw errore(429, 'troppe_richieste');
  }

  // Chi chiama: "invio" (app del bambino) o "ricezione" (app genitori), riconosciuto solo dal token.
  // Un token sbagliato e un abbinamento chiuso rispondono allo stesso modo: 410 legame_chiuso.
  async #chi(pid, token, lato) {
    if (!PID.test(pid) || typeof token !== 'string' || !token) throw errore(410, 'legame_chiuso');
    const colonna = lato === 'invio' ? 'token_invio_hash' : 'token_ricezione_hash';
    const l = (await this.db.query(`select * from legame where pid = $1 and ${colonna} = $2`, [pid, hashToken(token)])).rows[0];
    if (!l) throw errore(410, 'legame_chiuso');
    return l;
  }

  // 1. L'app del bambino apre l'abbinamento: chiave pubblica e, per il codice breve, solo hashCodice(codice).
  //    Il codice non arriva mai al server.
  async apri(dati, ip) {
    soloCampi(dati, ['pid', 'chiave', 'codice']);
    if (!PID.test(dati.pid ?? '') || !CHIAVE.test(dati.chiave ?? '')) throw datiNonValidi();
    if (dati.codice != null && !HASH.test(dati.codice)) throw datiNonValidi();
    const codice = dati.codice ?? null;
    this.#limite(`apri:${ip}`, 20, 60);
    const token = nuovoToken();
    // Un codice scaduto e mai usato si libera.
    if (codice) await this.db.query(`delete from legame where codice_hash = $1 and scade_il < now() and chiave_ricezione is null`, [codice]);
    try {
      await this.db.query(
        `insert into legame (pid, chiave_invio, token_invio_hash, codice_hash, scade_il)
         values ($1, $2, $3, $4, now() + interval '10 minutes')`,
        [dati.pid, dati.chiave, hashToken(token), codice]);
    } catch (e) {
      if (e?.code === '23505') throw errore(409, String(e.message).includes('codice') ? 'codice_usato' : 'pid_usato');
      throw e;
    }
    return { token };
  }

  // 2. Via del QR: il QR porta pid, segreto e impronta; l'app genitori chiede qui la chiave pubblica del bambino
  //    e controlla l'impronta prima di unirsi. Solo entro i 10 minuti e solo se nessuno si è ancora unito.
  async chiaveBambino(pid, ip) {
    if (!PID.test(pid)) throw errore(410, 'legame_scaduto');
    this.#limite(`chiave:${ip}`, 30, 60);
    const l = (await this.db.query(
      `select chiave_invio from legame where pid = $1 and scade_il > now() and chiave_ricezione is null`, [pid])).rows[0];
    if (!l) throw errore(410, 'legame_scaduto');
    return { chiave: l.chiave_invio };
  }

  // 2a. Codice breve: il genitore manda hashCodice(codice) e riceve pid e chiave del bambino.
  //     Dopo 5 tentativi sbagliati chi scrive il codice resta bloccato per 10 minuti (G4): il bambino ne mostra uno nuovo.
  async cercaCodice(dati, ip) {
    soloCampi(dati, ['codice']);
    if (!HASH.test(dati.codice ?? '')) throw datiNonValidi();
    this.#limite(`codice:${ip}`, 30, 60);
    const errori = `errori:${ip}`;
    if (this.limite.quanti(errori, 10 * 60_000) >= MAX_ERRORI_CODICE) throw errore(423, 'codice_bloccato');
    const l = (await this.db.query(
      `select pid, chiave_invio from legame where codice_hash = $1 and scade_il > now() and chiave_ricezione is null`, [dati.codice])).rows[0];
    if (l) return { pid: l.pid, chiave: l.chiave_invio };
    this.limite.conta(errori, MAX_ERRORI_CODICE, 10 * 60_000);
    const restano = MAX_ERRORI_CODICE - this.limite.quanti(errori, 10 * 60_000);
    if (restano <= 0) throw errore(423, 'codice_bloccato');
    throw new ErroreApi(422, 'codice_errato', { tentativi: restano });
  }

  // 2b. Il genitore si unisce: una volta sola, entro 10 minuti. Manda la sua chiave pubblica e la prova HMAC
  //     calcolata con il segreto del QR (o del codice): il server la conserva per il bambino ma non sa verificarla.
  async unisci(pid, dati, ip) {
    soloCampi(dati, ['chiave', 'prova']);
    if (!PID.test(pid) || !CHIAVE.test(dati.chiave ?? '') || !PROVA.test(dati.prova ?? '')) throw datiNonValidi();
    this.#limite(`unisci:${ip}`, 30, 60);
    const token = nuovoToken();
    const { rows } = await this.db.query(
      `update legame set chiave_ricezione = $2, prova = $3, token_ricezione_hash = $4, codice_hash = null,
         ultimo_uso = current_date
       where pid = $1 and chiave_ricezione is null and scade_il > now() returning pid`,
      [pid, dati.chiave, dati.prova, hashToken(token)]);
    if (!rows.length) throw errore(410, 'legame_scaduto');
    return { token };
  }

  // 3. Il bambino, mentre il QR è a schermo, chiede la chiave del genitore e controlla la prova con il segreto.
  async chiaveGenitore(pid, token) {
    const l = await this.#chi(pid, token, 'invio');
    if (!l.scade_il || new Date(l.scade_il) <= new Date()) {
      // Finestra dei 10 minuti chiusa: se il genitore non si è unito, l'abbinamento non serve più.
      if (!l.chiave_ricezione) await this.db.query('delete from legame where pid = $1', [pid]);
      throw errore(410, 'legame_scaduto');
    }
    return l.chiave_ricezione ? { chiave: l.chiave_ricezione, prova: l.prova } : { chiave: null, prova: null };
  }

  // 4. L'app del bambino manda i giorni già finiti, solo quando il bambino usa un gioco o uno strumento (§0.1.3).
  //    Dopo lo scollegamento la risposta è 410 legame_chiuso: l'app cancella chiave e coda (non è un comando).
  async ricevi(pid, token, dati) {
    soloCampi(dati, ['pacchetti']);
    const p = dati.pacchetti;
    if (!Array.isArray(p) || p.length < 1 || p.length > MAX_PER_INVIO || p.some((x) => typeof x !== 'string' || !CONTENUTO.test(x))) {
      throw datiNonValidi();
    }
    const l = await this.#chi(pid, token, 'invio');
    if (!l.chiave_ricezione) throw errore(409, 'legame_in_attesa');
    this.#limite(`invio:${pid}`, 30, 24 * 60);
    await this.db.transazione(async (tx) => {
      const n = (await tx.query('select count(*)::int as n from pacchetto where pid = $1', [pid])).rows[0].n;
      if (n + p.length > MAX_IN_ATTESA) throw errore(429, 'troppi_pacchetti');
      for (const contenuto of p) await tx.query('insert into pacchetto (id, pid, contenuto) values ($1, $2, $3)', [nuovoId(), pid, contenuto]);
      await tx.query('update legame set ultimo_uso = current_date where pid = $1', [pid]);
    });
  }

  // 5. Il genitore scarica: solo i pacchetti arrivati prima di oggi, così controllando spesso l'app non capisce
  //    a che ora il bambino ha giocato. Nessuna data nella risposta: il giorno sta dentro il pacchetto cifrato.
  async consegna(pid, token) {
    await this.#chi(pid, token, 'ricezione');
    await this.db.query('update legame set ultimo_uso = current_date where pid = $1', [pid]);
    const { rows } = await this.db.query(
      `select id, contenuto from pacchetto where pid = $1 and arrivato < current_date order by arrivato, id limit 60`, [pid]);
    return { pacchetti: rows };
  }

  // 6. Il genitore conferma di aver salvato: il server cancella subito.
  async conferma(pid, token, dati) {
    soloCampi(dati, ['ids']);
    const ids = dati.ids;
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > 60 || ids.some((x) => !/^[0-9a-f-]{36}$/.test(String(x)))) throw datiNonValidi();
    await this.#chi(pid, token, 'ricezione');
    await this.db.query('delete from pacchetto where pid = $1 and id = any($2::uuid[])', [pid, ids]);
  }

  // Scollegare e cancellare, da tutti e due i lati: spariscono abbinamento e pacchetti in attesa.
  // Il pid finisce nell'elenco delle cancellazioni (solo data e pid) per riapplicarle dopo un ripristino da backup.
  async chiudi(pid, token) {
    let l;
    try {
      l = await this.#chi(pid, token, 'invio');
    } catch {
      l = await this.#chi(pid, token, 'ricezione');
    }
    await this.db.query('delete from legame where pid = $1', [l.pid]);
    mkdirSync(dirname(this.config.fileCancellazioni), { recursive: true });
    appendFileSync(this.config.fileCancellazioni, `${new Date().toISOString().slice(0, 10)} legame:${l.pid}\n`);
  }
}
