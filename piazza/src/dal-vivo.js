// "Adesso nella Piazza" e discussioni dal vivo (docs/app-genitori-community.md §1.2, CO1-CO6).
// La presenza si calcola solo in memoria: nessuna riga nel database, nei log o nell'export (CO2), nessuno storico.
// Gli aggiornamenti dal vivo passano da Server-Sent Events sotto /api/ (mai nella cache del service worker, CO5)
// e portano solo gli id dei messaggi già pubblicati: un messaggio in revisione o trattenuto per la Lista A
// non parte finché una persona non lo approva (CO3). Il testo il sito lo legge con le chiamate di sempre.
import { diNotte } from './orario.js';

const RUOLI_TEAM = new Set(['moderatore', 'amministratore', 'specialista', 'team']);
const MINIMO_VISIBILE = 5; // sotto i 5 connessi il numero direbbe chi c'è (CO1)
const SEGNALE_MS = 90_000; // la pagina manda un segnale ogni 60 secondi mentre è aperta e visibile
const MAX_FLUSSI_PER_ACCOUNT = 4;

export class DalVivo {
  constructor({ config, piazza }) {
    this.config = config;
    this.piazza = piazza;
    this.adesso = config.adesso || (() => new Date());
    this.segnali = new Map(); // account → scadenza del segnale
    this.flussi = new Set(); // {account, res}
    piazza.eventi.on('pubblicato', (e) => this.#manda(e.discussione_id ? 'risposta' : 'discussione', e));
    piazza.eventi.on('stato', () => this.#mandaStato().catch(() => {}));
    this.timer = setInterval(() => this.#mandaStato().catch(() => {}), 60_000);
    this.timer.unref?.();
    this.ping = setInterval(() => { for (const f of this.flussi) f.res.write(': \n\n'); }, 25_000);
    this.ping.unref?.();
  }

  ferma() {
    clearInterval(this.timer);
    clearInterval(this.ping);
    for (const f of this.flussi) f.res.end();
    this.flussi.clear();
  }

  // Il team non entra nel conteggio (non gonfiamo i numeri).
  #conta(account) {
    return !RUOLI_TEAM.has(account.ruolo);
  }

  segnale(account) {
    if (this.#conta(account)) this.segnali.set(account.id, Date.now() + SEGNALE_MS);
  }

  numeroConnessi() {
    const ora = Date.now();
    const presenti = new Set();
    for (const [id, scade] of this.segnali) {
      if (scade > ora) presenti.add(id);
      else this.segnali.delete(id);
    }
    for (const f of this.flussi) if (this.#conta(f.account)) presenti.add(f.account.id);
    return presenti.size;
  }

  // {numero, in_turno, modalita}. numero = null sotto i 5 connessi e dalle 22 alle 8 (CO1).
  // in_turno è sempre true: la moderazione è h24 (IA prima della pubblicazione e reperibile per i P0, LUC-196).
  // Il campo resta per le app già installate.
  async stato() {
    const n = this.numeroConnessi();
    return {
      numero: !diNotte(this.adesso()) && n >= MINIMO_VISIBILE ? n : null,
      in_turno: true,
      modalita: await this.piazza.modalita(),
    };
  }

  // GET /api/piazza/eventi: flusso SSE. Eventi: "stato" (come GET /piazza/presenza, ogni minuto),
  // "discussione" e "risposta" ({id, discussione_id}) quando un messaggio diventa visibile a tutti.
  apri(account) {
    let aperti = 0;
    for (const f of this.flussi) if (f.account.id === account.id) aperti++;
    return async (req, res) => {
      if (aperti >= MAX_FLUSSI_PER_ACCOUNT) {
        res.end(`event: troppi\ndata: {}\n\n`);
        return;
      }
      const f = { account, res };
      this.flussi.add(f);
      req.on('close', () => this.flussi.delete(f));
      res.write('retry: 15000\n\n');
      res.write(`event: stato\ndata: ${JSON.stringify(await this.stato())}\n\n`);
    };
  }

  #manda(evento, dati) {
    const riga = `event: ${evento}\ndata: ${JSON.stringify({ id: dati.id, discussione_id: dati.discussione_id ?? null })}\n\n`;
    for (const f of this.flussi) f.res.write(riga);
  }

  async #mandaStato() {
    if (!this.flussi.size) return;
    const riga = `event: stato\ndata: ${JSON.stringify(await this.stato())}\n\n`;
    for (const f of this.flussi) f.res.write(riga);
  }
}
