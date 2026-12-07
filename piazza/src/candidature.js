// Candidature dei professionisti (docs/roadmap-v1.md §6.4 PR2, PR3, PR5). Al massimo 6 campi: nome, professione,
// Albo e numero, regione, email, messaggio facoltativo; più informativa e accettazione delle regole di §6.3.
// Non chiede mai dati di pazienti: un messaggio con telefoni, email, link o nomi di bambini si rifiuta.
// La verifica è manuale (Albo, identità, accordo): nessuno compare nel sito prima, e comunque la scheda
// in dati/professionisti.json la scrive una persona.
import { analizza } from './filtro.js';
import { t } from './testi.js';
import { ErroreApi } from './servizio.js';
import { nuovoId } from './sicurezza.js';
import { REGIONI } from './contenuti.js';

const EMAIL_VALIDA = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const CAMPI = ['nome', 'professione', 'albo', 'regione', 'email', 'messaggio', 'consensi'];
const STATI = ['nuova', 'in_verifica', 'accettata', 'respinta', 'ritirata'];
const datiNonValidi = () => new ErroreApi(422, 'dati_non_validi');
const pulisci = (v) => v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();

export class Candidature {
  constructor({ db, config, posta }) {
    this.db = db;
    this.config = config;
    this.posta = posta;
    this.versione = config.versioni?.candidatura ?? t('versione.informativa.candidatura');
    this.versioneRegole = config.versioni?.regoleProfessionisti ?? t('versione.regole.professionisti');
  }

  #valida(d) {
    if (Object.keys(d).some((k) => !CAMPI.includes(k))) throw datiNonValidi();
    const c = d.consensi;
    if (!c || typeof c !== 'object' || Object.keys(c).some((k) => !['informativa', 'regole'].includes(k))) throw datiNonValidi();
    if (c.informativa !== this.versione || c.regole !== this.versioneRegole) throw new ErroreApi(422, 'consenso_mancante');
    for (const k of ['nome', 'professione', 'albo', 'regione', 'email']) if (typeof d[k] !== 'string') throw datiNonValidi();
    const nome = pulisci(d.nome);
    if (nome.length < 2 || nome.length > 80 || /\d/.test(nome) || analizza(nome).privacy.length) throw datiNonValidi();
    // D2 (c): di default solo le professioni con un Albo da verificare.
    if (!this.config.professioniAmmesse.includes(d.professione)) throw new ErroreApi(422, 'professione_non_ammessa');
    const albo = pulisci(d.albo);
    if (albo.length < 3 || albo.length > 120 || analizza(albo).privacy.some((x) => x !== 'nome')) throw datiNonValidi();
    if (!REGIONI.includes(d.regione)) throw datiNonValidi();
    if (d.email.length > 254 || !EMAIL_VALIDA.test(d.email.trim())) throw datiNonValidi();
    let messaggio = null;
    if (d.messaggio != null && String(d.messaggio).trim() !== '') {
      if (typeof d.messaggio !== 'string') throw datiNonValidi();
      messaggio = d.messaggio.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
      if (messaggio.length > 1000) throw datiNonValidi();
      // Nessun dato di pazienti né contatti nel messaggio: si chiede di toglierli.
      if (analizza(messaggio).privacy.length) throw new ErroreApi(422, 'messaggio_con_dati');
    }
    return { nome, professione: d.professione, albo, regione: d.regione, email: d.email.trim().toLowerCase(), messaggio };
  }

  async #limiteIp(ip) {
    const { rows } = await this.db.query(
      `select count(*)::int as n from log_tecnico where ip = $1 and evento = 'candidatura' and quando > now() - interval '1 hour'`, [ip]);
    if (rows[0].n >= 3) throw new ErroreApi(429, 'troppe_richieste');
    await this.db.query(`insert into log_tecnico (ip, evento) values ($1, 'candidatura')`, [ip]);
  }

  // POST /api/candidature: email al team (CANDIDATURE_EMAIL) e conferma a chi si candida.
  async invia(dati, ip) {
    if (!this.config.candidatureEmail.length) throw new ErroreApi(503, 'candidature_chiuse');
    const c = this.#valida(dati);
    await this.#limiteIp(ip);
    const id = nuovoId();
    await this.db.query(
      `insert into candidatura (id, nome, professione, albo, regione, email, messaggio, informativa_versione, regole_versione)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [id, c.nome, c.professione, c.albo, c.regione, c.email, c.messaggio, this.versione, this.versioneRegole]);
    try {
      for (const a of this.config.candidatureEmail) {
        await this.posta.invia({ a, oggetto: t('pro.email.team.oggetto'), testo: t('pro.email.team.corpo', { link: `${this.config.urlCodaModeratori}#candidatura=${id}` }) });
      }
    } catch (e) {
      console.error('[candidatura] avviso al team non partito:', e.message);
      await this.db.query('delete from candidatura where id = $1', [id]);
      throw new ErroreApi(503, 'invio_non_riuscito');
    }
    try {
      await this.posta.invia({ a: c.email, oggetto: t('pro.email.conferma.oggetto'), testo: t('pro.email.conferma.corpo', { nome: c.nome }) });
    } catch (e) {
      console.error('[candidatura] conferma non partita:', e.message);
    }
  }

  // Pannello (amministratore): elenco e lista di controllo di PR3.
  async elenco() {
    const { rows } = await this.db.query(
      `select id, nome, professione, albo, regione, email, messaggio, informativa_versione, regole_versione, ricevuta_il, stato, verifica_albo, verifica_identita,
              accordo_firmato, chiusa_il from candidatura order by ricevuta_il desc limit 500`);
    return { candidature: rows };
  }

  // Corpo: {stato?, verifica_albo?, verifica_identita?, accordo_firmato?}. "accettata" solo con tutta la lista di controllo.
  async aggiorna(id, d) {
    const ammessi = ['stato', 'verifica_albo', 'verifica_identita', 'accordo_firmato'];
    if (!Object.keys(d).length || Object.keys(d).some((k) => !ammessi.includes(k))) throw datiNonValidi();
    if (d.stato != null && !STATI.includes(d.stato)) throw datiNonValidi();
    for (const k of ammessi.slice(1)) if (d[k] != null && typeof d[k] !== 'boolean') throw datiNonValidi();
    const c = (await this.db.query('select * from candidatura where id = $1', [id])).rows[0];
    if (!c) throw new ErroreApi(404, 'non_trovato');
    const nuovo = { ...c, ...Object.fromEntries(Object.entries(d).filter(([, v]) => v != null)) };
    if (nuovo.stato === 'accettata' && !(nuovo.verifica_albo && nuovo.verifica_identita && nuovo.accordo_firmato)) {
      throw new ErroreApi(409, 'verifica_incompleta');
    }
    const chiusa = ['accettata', 'respinta', 'ritirata'].includes(nuovo.stato);
    await this.db.query(
      `update candidatura set stato = $2, verifica_albo = $3, verifica_identita = $4, accordo_firmato = $5,
         chiusa_il = case when $6 then coalesce(chiusa_il, now()) end where id = $1`,
      [id, nuovo.stato, nuovo.verifica_albo, nuovo.verifica_identita, nuovo.accordo_firmato, chiusa]);
    return (await this.db.query('select id, stato, verifica_albo, verifica_identita, accordo_firmato, chiusa_il from candidatura where id = $1', [id])).rows[0];
  }
}
