// Pareri dei bambini sui giochi (docs/app-genitori-community.md §2.2, FB5-FB6): canale separato dal riepilogo e anonimo.
// Arrivano solo se un adulto lo ha attivato in "Per i grandi". Solo conteggi per settimana già finita, attività,
// fascia (6-8, 9-11), domanda e risposta: nessun identificativo del dispositivo o dell'account, nessuna ora, nessun IP salvato.
// Il server somma i numeri e non conserva gli invii: due invii uguali non si distinguono.
import { ErroreApi } from './servizio.js';
import { LimiteInMemoria } from './limite.js';
import { lunedi, orarioItalia } from './orario.js';

const ATTIVITA = /^(game|tool):[a-z]{2,12}$/;
const RISPOSTE = { piaciuto: ['si', 'cosi', 'no'], facile: ['facile', 'vabene', 'difficile'] };
const datiNonValidi = () => new ErroreApi(422, 'dati_non_validi');

export class Pareri {
  constructor({ db, config }) {
    this.db = db;
    this.adesso = config.adesso || (() => new Date());
    this.limite = new LimiteInMemoria();
  }

  // Corpo: {settimana: "AAAA-MM-GG" (lunedì di una settimana finita), fascia: "6-8"|"9-11",
  //         conteggi: [{attivita: "game:bdpq", domanda: "piaciuto"|"facile", risposta, numero: 1-7}]}
  async ricevi(dati, ip) {
    if (Object.keys(dati).sort().join() !== 'conteggi,fascia,settimana') throw datiNonValidi();
    const { settimana, fascia, conteggi } = dati;
    const corrente = lunedi(orarioItalia(this.adesso()).giorno);
    if (typeof settimana !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(settimana) || lunedi(settimana) !== settimana) throw datiNonValidi();
    // Solo settimane già finite e non più vecchie di 8 settimane: il momento dell'invio non racconta niente.
    if (settimana >= corrente || settimana < lunedi(new Date(Date.parse(`${corrente}T12:00:00Z`) - 56 * 86400_000).toISOString().slice(0, 10))) {
      throw datiNonValidi();
    }
    if (!['6-8', '9-11'].includes(fascia)) throw datiNonValidi();
    if (!Array.isArray(conteggi) || conteggi.length < 1 || conteggi.length > 60) throw datiNonValidi();
    for (const c of conteggi) {
      if (!c || typeof c !== 'object' || Object.keys(c).sort().join() !== 'attivita,domanda,numero,risposta') throw datiNonValidi();
      if (!ATTIVITA.test(c.attivita ?? '') || !RISPOSTE[c.domanda]?.includes(c.risposta)) throw datiNonValidi();
      // Al massimo una volta al giorno per attività (FB4): in una settimana non più di 7.
      if (!Number.isInteger(c.numero) || c.numero < 1 || c.numero > 7) throw datiNonValidi();
    }
    if (!this.limite.conta(`pareri:${ip}`, 10, 24 * 3600_000)) throw new ErroreApi(429, 'troppe_richieste');
    await this.db.transazione(async (tx) => {
      for (const c of conteggi) {
        await tx.query(
          `insert into parere (settimana, attivita, fascia, domanda, risposta, numero) values ($1,$2,$3,$4,$5,$6)
           on conflict (settimana, attivita, fascia, domanda, risposta) do update set numero = parere.numero + excluded.numero`,
          [settimana, c.attivita, fascia, c.domanda, c.risposta, c.numero]);
      }
    });
  }

  // Per il team prodotto: solo numeri aggregati.
  async riepilogo({ da } = {}) {
    if (da != null && !/^\d{4}-\d{2}-\d{2}$/.test(String(da))) throw datiNonValidi();
    const { rows } = await this.db.query(
      `select settimana, attivita, fascia, domanda, risposta, numero from parere
       where ($1::date is null or settimana >= $1::date) order by settimana desc, attivita, fascia, domanda, risposta limit 5000`, [da ?? null]);
    return { pareri: rows };
  }
}
