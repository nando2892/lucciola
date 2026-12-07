// Richiesta di colloquio dello Spazio psicologia (docs/piazza-backend.md §7, decisione di Alessandro su LUC-28).
// Solo nome, email, fascia oraria e consensi: nessun campo libero, nessun dato del bambino.
// Il backend inoltra la richiesta al professionista, conferma al genitore e registra invio e risposta per misurare i tempi.
import { analizza } from './filtro.js';
import { t } from './testi.js';
import { ErroreApi } from './servizio.js';
import { hashToken, nuovoId, nuovoToken } from './sicurezza.js';

const FASCE = ['mattina', 'pomeriggio', 'sera', 'indifferente'];
const EMAIL_VALIDA = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const CAMPI = ['nome', 'email', 'fascia_oraria', 'consensi'];
const CONSENSI = ['informativa', 'contatto'];
const datiNonValidi = () => new ErroreApi(422, 'dati_non_validi');

export class Colloqui {
  constructor({ db, config, posta }) {
    this.db = db;
    this.config = config;
    this.posta = posta;
    this.versione = config.versioni?.colloquio ?? t('versione.informativa.colloquio');
  }

  // Corpo: {nome, email, fascia_oraria, consensi: {informativa: "<versione>", contatto: true}}. Niente altro.
  #valida(dati) {
    if (Object.keys(dati).some((k) => !CAMPI.includes(k))) throw datiNonValidi();
    const c = dati.consensi;
    if (!c || typeof c !== 'object' || Object.keys(c).some((k) => !CONSENSI.includes(k))) throw datiNonValidi();
    if (c.informativa !== this.versione || c.contatto !== true) throw new ErroreApi(422, 'consenso_mancante');
    if (typeof dati.nome !== 'string') throw datiNonValidi();
    const nome = dati.nome.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
    // Il nome non è un campo libero: niente numeri, email, link (non si può usare per scrivere altro).
    if (nome.length < 2 || nome.length > 60 || /\d/.test(nome) || analizza(nome).privacy.length) throw datiNonValidi();
    if (typeof dati.email !== 'string' || dati.email.length > 254 || !EMAIL_VALIDA.test(dati.email.trim())) throw datiNonValidi();
    if (!FASCE.includes(dati.fascia_oraria)) throw datiNonValidi();
    return { nome, email: dati.email.trim().toLowerCase(), fascia: dati.fascia_oraria };
  }

  async #limiteIp(ip) {
    const { rows } = await this.db.query(
      `select count(*)::int as n from log_tecnico where ip = $1 and evento = 'colloquio' and quando > now() - interval '1 hour'`, [ip]);
    if (rows[0].n >= 3) throw new ErroreApi(429, 'troppe_richieste');
    await this.db.query(`insert into log_tecnico (ip, evento) values ($1, 'colloquio')`, [ip]);
  }

  async richiedi(dati, ip) {
    // Senza un professionista configurato la richiesta non arriverebbe a nessuno: il modulo resta chiuso.
    if (!this.config.colloquiEmail.length) throw new ErroreApi(503, 'colloqui_chiusi');
    const { nome, email, fascia } = this.#valida(dati);
    await this.#limiteIp(ip);
    const id = nuovoId();
    const token = nuovoToken();
    await this.db.query(
      `insert into colloquio (id, nome, email, fascia_oraria, informativa_versione, token_hash) values ($1, $2, $3, $4, $5, $6)`,
      [id, nome, email, fascia, this.versione, hashToken(token)]);
    const valori = {
      nome, email, fascia: t(`psi.modulo.orario.${fascia}`),
      link: `${this.config.urlSito}/api/colloqui/risposta?token=${token}`,
    };
    try {
      for (const a of this.config.colloquiEmail) {
        await this.posta.invia({ a, oggetto: t('psi.email.professionista.oggetto'), testo: t('psi.email.professionista.corpo', valori) });
      }
    } catch (e) {
      // Se non arriva al professionista la richiesta non vale: si cancella e il genitore può riprovare.
      console.error('[colloquio] inoltro fallito:', e.message);
      await this.db.query('delete from colloquio where id = $1', [id]);
      throw new ErroreApi(503, 'invio_non_riuscito');
    }
    await this.db.query('update colloquio set inoltrata_il = now() where id = $1', [id]);
    try {
      await this.posta.invia({ a: email, oggetto: t('psi.email.conferma.oggetto'), testo: t('psi.email.conferma.corpo', { nome }) });
      await this.db.query('update colloquio set conferma_il = now() where id = $1', [id]);
    } catch (e) {
      console.error('[colloquio] conferma al genitore non partita:', e.message);
    }
  }

  // Link "Ho risposto" nell'email del professionista: registra la risposta e chiude la richiesta.
  // Da qui partono i 30 giorni prima della cancellazione. Restituisce false se il link non vale.
  async risposta(token) {
    if (typeof token !== 'string' || !token) return false;
    const { rows } = await this.db.query(
      `update colloquio set risposta_il = coalesce(risposta_il, now()), chiusa_il = coalesce(chiusa_il, now())
       where token_hash = $1 returning id`, [hashToken(token)]);
    return rows.length > 0;
  }
}
