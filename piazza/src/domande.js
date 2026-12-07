// Domande allo psicologo (LUC-159 §A, LUC-163). Extra di Lucciola Famiglia: domande brevi e non urgenti dei genitori,
// risponde per iscritto uno psicologo iscritto all'Albo. Non è terapia né diagnosi.
// - La domanda è dell'account del genitore, mai del bambino.
// - Stesso filtro della Piazza: Lista A → via P0 dei moderatori (come i feedback), non la coda dello psicologo;
//   Lista B → caso delicato nella coda dello psicologo; dati identificativi → si chiede di toglierli.
// - Al massimo DOMANDE_AL_MESE domande al mese per famiglia (2).
// - Interruttori: DOMANDE_PSICOLOGO (spento in produzione) e FAMIGLIA_PLUS (attivo per tutti nella prova).
//   Da spenti non si inviano domande e la coda dello psicologo è chiusa; leggere, cancellare e revocare il consenso
//   restano sempre possibili (diritti del genitore sui suoi dati).
import { ErroreApi } from './servizio.js';
import { nuovoId } from './sicurezza.js';
import { orarioItalia } from './orario.js';

export const MOTIVI_RIFIUTO = ['fuori_ambito', 'serve_specialista', 'serve_urgenza', 'dati_identificativi', 'ripetuta'];
const datiNonValidi = () => new ErroreApi(422, 'dati_non_validi');
const pulisci = (v) => v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
const CAMPI_GENITORE = `d.id, d.testo, d.stato, d.risposta, d.risposta_il, p.nome_visibile as risposta_da, d.motivo_rifiuto,
  d.consenso_faq, d.creata_il, d.letta_il`;

export class Domande {
  constructor({ db, config, piazza }) {
    this.db = db;
    this.config = config;
    this.piazza = piazza;
    this.adesso = config.adesso || (() => new Date());
  }

  get #accese() {
    return this.config.domandePsicologo === true && this.config.famigliaPlus === true;
  }

  #richiediAccese() {
    if (!this.#accese) throw new ErroreApi(503, 'non_disponibile');
  }

  // Primo giorno del mese in Italia: il limite si rinnova il 1° del mese.
  #mese() {
    return `${orarioItalia(this.adesso()).giorno.slice(0, 7)}-01`;
  }

  #prossimoMese() {
    const [a, m] = this.#mese().split('-').map(Number);
    return m === 12 ? `${a + 1}-01-01` : `${a}-${String(m + 1).padStart(2, '0')}-01`;
  }

  async #usate(accountId) {
    const { rows } = await this.db.query('select numero from domanda_mese where account_id = $1 and mese = $2', [accountId, this.#mese()]);
    return rows[0]?.numero ?? 0;
  }

  // ---------- Genitore ----------

  // GET /api/domande/stato: serve all'app per mostrare o nascondere la funzione e il numero di domande rimaste.
  async stato(account) {
    const limite = this.config.domandeAlMese;
    if (!this.#accese) return { disponibile: false, famiglia_plus: this.config.famigliaPlus === true, limite, usate: 0, rimaste: 0, rinnovo: null };
    const usate = await this.#usate(account.id);
    return { disponibile: true, famiglia_plus: true, limite, usate, rimaste: Math.max(limite - usate, 0), rinnovo: this.#prossimoMese() };
  }

  // Corpo: {testo, consenso_faq?: false}. Risposta 201 {id, stato, rischio}.
  async invia(account, dati) {
    this.#richiediAccese();
    if (Object.keys(dati).some((k) => !['testo', 'consenso_faq'].includes(k))) throw datiNonValidi();
    if (typeof dati.testo !== 'string') throw datiNonValidi();
    const testo = pulisci(dati.testo);
    if (testo.length < 1 || testo.length > 1000) throw datiNonValidi();
    if (dati.consenso_faq != null && typeof dati.consenso_faq !== 'boolean') throw datiNonValidi();
    const consenso = dati.consenso_faq === true;
    const esito = await this.piazza.analizzaTesto(testo);
    // Con la Lista A la sicurezza viene prima: la domanda passa anche con dati identificativi o oltre il limite,
    // il genitore vede subito il riquadro di urgenza e la domanda va ai moderatori (P0), non allo psicologo.
    if (!esito.listaA && esito.privacy.length) throw new ErroreApi(422, 'domanda_con_dati', { dati: esito.privacy });
    const id = nuovoId();
    const limite = this.config.domandeAlMese;
    await this.db.transazione(async (tx) => {
      if (!esito.listaA) {
        const { rows } = await tx.query(
          `insert into domanda_mese (account_id, mese, numero) values ($1, $2, 1)
           on conflict (account_id, mese) do update set numero = domanda_mese.numero + 1 where domanda_mese.numero < $3
           returning numero`, [account.id, this.#mese(), limite]);
        if (!rows.length) throw new ErroreApi(429, 'limite_domande', { limite, rinnovo: this.#prossimoMese() });
      }
      await tx.query(
        `insert into domanda_psicologo (id, account_id, testo, stato, contenuto_forte, caso_delicato, consenso_faq, consenso_faq_il)
         values ($1, $2, $3, $4, $5, $6, $7, case when $7 then now() end)`,
        [id, account.id, testo, esito.listaA ? 'urgente' : 'in_attesa', esito.listaA, esito.listaB, consenso]);
      if (esito.listaA) {
        await tx.query(`insert into segnalazione (id, domanda_id, origine, priorita) values ($1, $2, 'lista_a', 'P0')`, [nuovoId(), id]);
      }
    });
    if (esito.listaA) await this.piazza.allertaDomanda(id);
    return { id, stato: esito.listaA ? 'urgente' : 'in_attesa', rischio: esito.listaA };
  }

  async mie(account) {
    const { rows } = await this.db.query(
      `select ${CAMPI_GENITORE} from domanda_psicologo d left join account p on p.id = d.risposta_da
       where d.account_id = $1 order by d.creata_il desc`, [account.id]);
    return { domande: rows };
  }

  // Aprire una domanda con la risposta la segna come letta.
  async leggi(account, id) {
    const { rows } = await this.db.query(
      `update domanda_psicologo set letta_il = coalesce(letta_il, case when stato in ('risposta','rifiutata') then now() end)
       where id = $1 and account_id = $2 returning id`, [id, account.id]);
    if (!rows.length) throw new ErroreApi(404, 'non_trovato');
    const d = (await this.db.query(
      `select ${CAMPI_GENITORE} from domanda_psicologo d left join account p on p.id = d.risposta_da where d.id = $1`, [id])).rows[0];
    return { domanda: d };
  }

  // Cancella domanda e risposta. Il posto del mese non torna (altrimenti il limite non conterebbe).
  async cancella(account, id) {
    await this.db.transazione(async (tx) => {
      await tx.query(
        `update segnalazione set chiusa_il = now(), esito = 'messaggio_cancellato'
         where domanda_id = $1 and chiusa_il is null and exists (select 1 from domanda_psicologo where id = $1 and account_id = $2)`,
        [id, account.id]);
      const { rows } = await tx.query('delete from domanda_psicologo where id = $1 and account_id = $2 returning id', [id, account.id]);
      if (!rows.length) throw new ErroreApi(404, 'non_trovato');
    });
  }

  // Corpo: {consenso_faq: true|false}. Consenso separato al riuso come domanda frequente anonima, revocabile.
  async consensoFaq(account, id, dati) {
    if (Object.keys(dati).join() !== 'consenso_faq' || typeof dati.consenso_faq !== 'boolean') throw datiNonValidi();
    const { rows } = await this.db.query(
      `update domanda_psicologo set consenso_faq = $3, consenso_faq_il = case when $3 then now() end
       where id = $1 and account_id = $2 returning consenso_faq, consenso_faq_il`, [id, account.id, dati.consenso_faq]);
    if (!rows.length) throw new ErroreApi(404, 'non_trovato');
    return rows[0];
  }

  // ---------- Psicologo (coda come moderazione/) ----------
  // Lo psicologo non vede chi ha scritto: solo il testo della domanda. Le domande della Lista A non arrivano qui.

  async coda() {
    this.#richiediAccese();
    const { rows } = await this.db.query(
      `select d.id, d.testo, d.stato, d.caso_delicato, d.consenso_faq, d.creata_il, d.presa_il, p.nome_visibile as presa_da,
              extract(epoch from now() - d.creata_il)::int / 3600 as ore_attesa
       from domanda_psicologo d left join account p on p.id = d.presa_da
       where d.stato in ('in_attesa','presa') order by d.creata_il`);
    return { domande: rows };
  }

  async #domandaInCoda(id) {
    const d = (await this.db.query(
      `select d.id, d.testo, d.stato, d.caso_delicato, d.consenso_faq, d.creata_il, d.presa_il, p.nome_visibile as presa_da,
              d.risposta, d.risposta_il, d.motivo_rifiuto
       from domanda_psicologo d left join account p on p.id = d.presa_da
       where d.id = $1 and d.stato <> 'urgente'`, [id])).rows[0];
    if (!d) throw new ErroreApi(404, 'non_trovato');
    return d;
  }

  async apri(id) {
    this.#richiediAccese();
    return { domanda: await this.#domandaInCoda(id) };
  }

  async prendi(psi, id) {
    this.#richiediAccese();
    const d = await this.#domandaInCoda(id);
    if (!['in_attesa', 'presa'].includes(d.stato)) throw new ErroreApi(409, 'domanda_chiusa');
    await this.db.query(`update domanda_psicologo set stato = 'presa', presa_da = $2, presa_il = coalesce(presa_il, now())
                         where id = $1 and stato in ('in_attesa','presa')`, [id, psi.id]);
  }

  // Corpo: {testo} (al massimo 4000 caratteri). Le risposte del team non passano dal filtro, come i messaggi del team.
  async rispondi(psi, id, dati) {
    this.#richiediAccese();
    if (Object.keys(dati).join() !== 'testo' || typeof dati.testo !== 'string') throw datiNonValidi();
    const testo = pulisci(dati.testo);
    if (testo.length < 1 || testo.length > 4000) throw datiNonValidi();
    await this.#domandaInCoda(id);
    const { rows } = await this.db.query(
      `update domanda_psicologo set stato = 'risposta', risposta = $2, risposta_da = $3, risposta_il = now(),
              presa_da = coalesce(presa_da, $3), presa_il = coalesce(presa_il, now())
       where id = $1 and stato in ('in_attesa','presa') returning id`, [id, testo, psi.id]);
    if (!rows.length) throw new ErroreApi(409, 'domanda_chiusa');
  }

  // Corpo: {motivo} da MOTIVI_RIFIUTO: solo codici, il genitore vede il testo dell'app.
  // Una domanda rifiutata non conta nel limite del mese in cui è stata inviata.
  async rifiuta(psi, id, dati) {
    this.#richiediAccese();
    if (Object.keys(dati).join() !== 'motivo' || !MOTIVI_RIFIUTO.includes(dati.motivo)) throw datiNonValidi();
    await this.#domandaInCoda(id);
    await this.db.transazione(async (tx) => {
      const { rows } = await tx.query(
        `update domanda_psicologo set stato = 'rifiutata', motivo_rifiuto = $2, risposta_da = $3, risposta_il = now(),
                presa_da = coalesce(presa_da, $3), presa_il = coalesce(presa_il, now())
         where id = $1 and stato in ('in_attesa','presa') returning account_id, creata_il`, [id, dati.motivo, psi.id]);
      if (!rows.length) throw new ErroreApi(409, 'domanda_chiusa');
      const mese = `${orarioItalia(new Date(rows[0].creata_il)).giorno.slice(0, 7)}-01`;
      await tx.query('update domanda_mese set numero = greatest(numero - 1, 0) where account_id = $1 and mese = $2', [rows[0].account_id, mese]);
    });
  }
}
