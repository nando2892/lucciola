// Logica della Piazza: iscrizione, discussioni, segnalazioni, moderazione, diritti GDPR.
// Contratto con il sito: docs/piazza-api.md. Gli errori sono solo codici; i testi li mostra il sito.
import { randomBytes, randomInt } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { analizza, copriDati, creaFiltro, LISTE_INIZIALI, voceValida } from './filtro.js';
import { creaCanaliAvviso } from './canali-avviso.js';
import { creaAdattatore, creaModerazioneIa, decisioneFinale } from './moderazione-ia/index.js';
import { t } from './testi.js';
import { hashToken, nuovoId, nuovoToken, verificaTotp } from './sicurezza.js';

export class ErroreApi extends Error {
  // extra: altri campi della risposta di errore, solo numeri o codici (es. {tentativi: 3}).
  constructor(stato, codice, extra = {}) {
    super(codice);
    this.stato = stato;
    this.codice = codice;
    this.extra = extra;
  }
}
const errore = (stato, codice) => new ErroreApi(stato, codice);
const datiNonValidi = () => errore(422, 'dati_non_validi');

const REGIONI = ['nord', 'centro', 'sud'];
const ARGOMENTI_PER_PAGINA = 20;

// LUC-8 §4.2: motivo della segnalazione → priorità.
const PRIORITA_MOTIVO = { 1: 'P1', 2: 'P2', 3: 'P2', 4: 'P3', 5: 'P0' };
// "R · In revisione" (regolamento §4.2): entro 2 ore, quindi prima di P1 (4 ore).
const ORDINE_PRIORITA = { P0: 0, D: 1, R: 2, P1: 3, P2: 4, P3: 5 };

// Motivi ammessi nel registro: codici fissi, mai testo libero (il registro non deve contenere dati dei bambini).
// Il testo leggibile di ogni codice è in testi/it.json → piazza.motivo.<codice>.
export const MOTIVI_REGISTRO = ['regola_1', 'regola_2', 'regola_3', 'regola_4', 'regola_5', 'regola_6', 'regola_7',
  'regola_8', 'rischio_p0', 'caso_delicato', 'account_di_minore', 'recidiva', 'spam_organizzato', 'nessuna_violazione',
  'verificato_ok', 'p1_due_segnalazioni', 'revisione', 'toni_accesi', 'dati_da_togliere', 'richiesta_psicologo',
  'nome_non_adatto', 'turno_scoperto', 'turno_coperto', 'prova_chiusa', 'apertura_a_tutti', 'revisione_liste', 'p0_non_preso',
  // Decisioni della moderazione IA (LUC-196): le scrive solo il sistema.
  'ia_insulti', 'ia_spam', 'ia_dati_bambino', 'ia_rischio', 'ia_caso_delicato', 'ia_dubbio', 'ia_non_disponibile',
  'ia_richiesta_persona'];

// Modelli M1-M3: il moderatore sceglie il dato da una lista fissa (testi in piazza.modello.dato.<codice>),
// così nel messaggio privato non finisce mai un nome.
const DATI_MODELLO = {
  M1: ['nome', 'scuola', 'citta', 'nascita', 'punteggi', 'contatto'],
  M2: ['maestra', 'insegnante', 'istituto', 'professionista'],
  M3: ['farmaci', 'terapie', 'integratori', 'diete'],
  M4: [],
};

// Livelli della scala degli interventi (LUC-8 §3.3) per i quali si può chiedere revisione.
const LIVELLI_REVISIONE = [3, 4, 5];

const EMAIL_VALIDA = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
// "MammaDiLuca", "papà di Giulia", "NonnoMarco": il nome visibile non può contenere il nome del bambino (LUC-8 §2.2).
// "Mamma Stanca" va bene: senza "di" serve la parola attaccata ("MammaLuca") per sembrare un nome.
const PARENTE = '(?:mamma|mami|papa|papà|babbo|nonna|nonno|zia|zio)';
const NOME_CON_BAMBINO = [new RegExp(`^${PARENTE}\\s*(?:di|del|della|de)\\s*\\S`, 'iu'), new RegExp(`^${PARENTE}\\p{Lu}`, 'iu')];
const haNomeDelBambino = (n) => NOME_CON_BAMBINO[0].test(n) || (NOME_CON_BAMBINO[1].test(n) && /^\p{L}+$/u.test(n) && /\p{Lu}/u.test(n.slice(4)));

// Pseudonimo obbligatorio (regolamento v1.2): niente nome e cognome ("Anna Rossi"). Un nome da solo va bene.
const NOMI_PROPRI = new Set(JSON.parse(readFileSync(new URL('../config/nomi-propri.json', import.meta.url), 'utf8')).nomi);
const sembraNomeECognome = (n) => {
  const parole = n.split(/\s+/);
  return parole.length >= 2 && parole.length <= 3 && NOMI_PROPRI.has(parole[0].toLowerCase())
    && parole.slice(1).every((p) => /^\p{Lu}\p{Ll}+$/u.test(p));
};

// staff = moderatore o amministratore; team = staff + Specialista (prima "Psicologo", LUC-197). L'account 'team' ("Team Lucciola") non entra mai.
const ruoloStaff = (a) => a.ruolo === 'moderatore' || a.ruolo === 'amministratore';
const ruoloTeam = (a) => ruoloStaff(a) || a.ruolo === 'specialista';
const RUOLO_API = { genitore: 'genitore', moderatore: 'moderatore', amministratore: 'admin', specialista: 'specialista', team: 'team' };
// Etichette visibili accanto al nome (§2 Account del team): Team Lucciola, Moderatore, Specialista.
const ETICHETTA = { genitore: null, moderatore: 'moderatore', amministratore: 'team', specialista: 'specialista', team: 'team' };
const MODALITA = ['normale', 'protetta', 'sola_lettura'];
// Codici di invito: lettere e cifre facili da dettare (niente 0/O, 1/I/L).
const ALFABETO_INVITO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const normalizzaInvito = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export class Piazza {
  constructor({ db, config, posta }) {
    this.db = db;
    this.config = config;
    this.posta = posta;
    // Moderazione IA prima della pubblicazione (LUC-196) e canali delle allerte al reperibile.
    this.moderazioneIa = creaModerazioneIa({ adattatore: creaAdattatore(config), timeoutMs: config.timeoutIaMs });
    this.canaliAvviso = creaCanaliAvviso(config, posta);
    // Le versioni dei testi accettati stanno nel file dei testi, insieme ai testi stessi.
    this.versioni = {
      maggiorenne: '1',
      regolamento: config.versioni?.regolamento ?? t('versione.regolamento'),
      informativa: config.versioni?.informativa ?? t('versione.informativa.piazza'),
      art9: config.versioni?.art9 ?? t('versione.informativa.piazza'),
    };
    this.filtro = null; // Liste A e B dal database, ricaricate quando lo Psicologo le cambia
    // "pubblicato" {id, discussione_id}: un messaggio è diventato visibile a tutti (discussioni dal vivo, CO3).
    // "stato": la modalità della Piazza è cambiata.
    this.eventi = new EventEmitter();
    this.eventi.setMaxListeners(50);
  }

  // ---------- Impostazioni della Piazza (§2 5d, 5e) e liste del filtro ----------

  async #impostazione(chiave, predefinito, db = this.db) {
    const { rows } = await db.query('select valore from impostazione where chiave = $1', [chiave]);
    return rows[0]?.valore ?? predefinito;
  }

  async #imposta(tx, chiave, valore) {
    await tx.query(
      `insert into impostazione (chiave, valore) values ($1, $2)
       on conflict (chiave) do update set valore = excluded.valore, cambiata_il = now()`, [chiave, String(valore)]);
  }

  async modalita() {
    return this.#impostazione('modalita', 'normale');
  }

  async #soloInvito() {
    return (await this.#impostazione('solo_invito', 'false')) === 'true';
  }

  // Stato pubblico della Piazza: serve al sito per l'avviso della modalità protetta e per il campo del codice di invito.
  async statoPiazza() {
    return { modalita: await this.modalita(), solo_invito: await this.#soloInvito() };
  }

  async #liste(db = this.db) {
    let { rows } = await db.query('select lista, voce from lista_filtro order by lista, voce');
    if (!rows.length) {
      // Primo avvio: le liste validate dallo Psicologo nel repo (config/liste-filtro.json).
      await this.db.transazione(async (tx) => {
        if ((await tx.query('select 1 from lista_filtro limit 1')).rows.length) return;
        for (const [lista, voci] of [['a', LISTE_INIZIALI.lista_a], ['b', LISTE_INIZIALI.lista_b]]) {
          for (const voce of voci) await tx.query('insert into lista_filtro (lista, voce) values ($1, $2) on conflict do nothing', [lista, voce]);
        }
        await this.#imposta(tx, 'liste_versione', LISTE_INIZIALI.versione);
      });
      rows = (await db.query('select lista, voce from lista_filtro order by lista, voce')).rows;
    }
    return {
      versione: await this.#impostazione('liste_versione', LISTE_INIZIALI.versione, db),
      lista_a: rows.filter((r) => r.lista === 'a').map((r) => r.voce),
      lista_b: rows.filter((r) => r.lista === 'b').map((r) => r.voce),
    };
  }

  async #analizza(...testi) {
    if (!this.filtro) this.filtro = creaFiltro(await this.#liste());
    return this.filtro(...testi);
  }

  async liste() {
    return this.#liste();
  }

  // Stesso filtro della Piazza per le Domande allo specialista (domande.js).
  async analizzaTesto(testo) {
    return this.#analizza(testo);
  }

  // Lo Psicologo (o un amministratore) cambia le liste dal pannello, senza un nuovo rilascio (§2).
  async cambiaListe(chi, dati) {
    if (chi.ruolo !== 'specialista' && chi.ruolo !== 'amministratore') throw errore(403, 'vietato');
    const pulisci = (voci) => {
      if (!Array.isArray(voci) || voci.length > 400) throw datiNonValidi();
      const v = voci.map(voceValida);
      if (v.some((x) => x === null)) throw errore(422, 'voce_non_valida');
      return [...new Set(v)];
    };
    const a = pulisci(dati.lista_a);
    const b = pulisci(dati.lista_b);
    // La Lista A non può restare vuota: senza, nessuna allerta P0 partirebbe dal filtro.
    if (!a.length) throw errore(422, 'voce_non_valida');
    const versione = new Date().toISOString().slice(0, 16).replace('T', ' ');
    await this.db.transazione(async (tx) => {
      await tx.query('delete from lista_filtro');
      for (const voce of a) await tx.query(`insert into lista_filtro (lista, voce) values ('a', $1)`, [voce]);
      for (const voce of b) await tx.query(`insert into lista_filtro (lista, voce) values ('b', $1)`, [voce]);
      await this.#imposta(tx, 'liste_versione', versione);
      await this.#registra(tx, { azione: 'liste_filtro', motivo: 'revisione_liste', decisoDa: chi.id });
    });
    this.filtro = null;
    return this.#liste();
  }

  // ---------- Iscrizione e accesso ----------

  async #limiteIp(ip, evento, massimo, minuti) {
    const { rows } = await this.db.query(
      `select count(*)::int as n from log_tecnico where ip = $1 and evento = $2 and quando > now() - make_interval(mins => $3)`,
      [ip, evento, minuti]);
    if (rows[0].n >= massimo) throw errore(429, 'troppe_richieste');
    await this.db.query('insert into log_tecnico (ip, evento) values ($1, $2)', [ip, evento]);
  }

  #validaNome(nome) {
    if (typeof nome !== 'string') throw errore(422, 'nome_non_valido');
    const n = nome.trim();
    if (n.length < 3 || n.length > 30) throw errore(422, 'nome_non_valido');
    // Nome che può far riconoscere il genitore o il figlio: motivo "riconoscibile", il sito mostra la frase del regolamento
    // §9.3 (piazza.esito.blocca.nome, LUC-207). Lunghezza e parole riservate restano con la frase generica.
    if (analizza(n).privacy.length || /\d{4,}/.test(n) || haNomeDelBambino(n) || sembraNomeECognome(n)) {
      throw new ErroreApi(422, 'nome_non_valido', { motivo: 'riconoscibile' });
    }
    if (/lucciola|team|moderat|psicolog|specialist|staff/i.test(n)) throw errore(422, 'nome_non_valido');
    return n;
  }

  #validaRegione(regione) {
    if (regione == null || regione === '') return null;
    if (!REGIONI.includes(regione)) throw datiNonValidi();
    return regione;
  }

  #validaEmail(email) {
    if (typeof email !== 'string' || email.length > 254 || !EMAIL_VALIDA.test(email.trim())) throw datiNonValidi();
    return email.trim().toLowerCase();
  }

  // app = 'genitori': il link porta all'app per i genitori invece che alla Piazza del sito.
  async #mandaLink(email, scopo, iscrizione, nome, app = null) {
    const { rows } = await this.db.query(
      `select count(*)::int as n from link_accesso where email = $1 and scade_il > now()`, [email]);
    if (rows[0].n >= 5) return; // la risposta resta identica: non si rivela nulla
    const token = nuovoToken();
    const codice = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.db.query(
      `insert into link_accesso (token_hash, email, scopo, iscrizione, scade_il, codice_hash)
       values ($1, $2, $3, $4, now() + interval '20 minutes', $5)`,
      [hashToken(token), email, scopo, iscrizione ? JSON.stringify(iscrizione) : null, hashToken(`${email}|${codice}`)]);
    const link = `${this.config.urlSito}/api/accesso/verifica?token=${token}${app ? `&app=${app}` : ''}`;
    await this.posta.invia({
      a: email,
      oggetto: t(`piazza.email.${scopo}.oggetto`),
      testo: t(`piazza.email.${scopo}.corpo`, { link, nome, codice }),
    });
  }

  // Corpo: {email, nome, regione, consensi: {maggiorenne, regolamento: "<versione>", informativa: "<versione>", art9}}
  async richiediIscrizione(dati, ip) {
    const email = this.#validaEmail(dati.email);
    const nome = this.#validaNome(dati.nome);
    const regione = this.#validaRegione(dati.regione);
    const c = dati.consensi || {};
    // Si accettano solo le versioni in vigore di regolamento e informativa.
    const app = this.#validaApp(dati.app);
    if (c.maggiorenne !== true || c.regolamento !== this.versioni.regolamento || c.informativa !== this.versioni.informativa
        || typeof c.art9 !== 'boolean') {
      throw datiNonValidi();
    }
    await this.#limiteIp(ip, 'iscrizione', 10, 60);
    // Prova chiusa (§2 5e): senza un codice di invito valido non si entra. Il codice si consuma al clic sul link.
    let invito = null;
    if (await this.#soloInvito()) {
      invito = (await this.db.query(
        `select id from invito where codice_hash = $1 and usi < usi_max and scade_il > now()`,
        [hashToken(normalizzaInvito(dati.invito))])).rows[0]?.id;
      if (!invito) throw errore(422, 'invito_non_valido');
    }
    const { rows } = await this.db.query('select stato, ruolo from account where email = $1', [email]);
    if (rows[0]?.stato === 'escluso' || rows[0]?.ruolo === 'team') return;
    if (rows[0]) await this.#mandaLink(email, 'accesso', null, undefined, app);
    else await this.#mandaLink(email, 'iscrizione', { nome, regione, art9: c.art9, versioni: this.versioni, invito }, nome, app);
  }

  #validaApp(app) {
    if (app == null) return null;
    if (app !== 'genitori') throw datiNonValidi();
    return app;
  }

  async richiediAccesso(dati, ip) {
    const email = this.#validaEmail(dati.email);
    const app = this.#validaApp(dati.app);
    await this.#limiteIp(ip, 'accesso', 10, 60);
    const { rows } = await this.db.query('select stato, ruolo from account where email = $1', [email]);
    if (rows[0] && rows[0].stato !== 'escluso' && rows[0].ruolo !== 'team') await this.#mandaLink(email, 'accesso', null, undefined, app);
  }

  // Link dell'email: crea la sessione. Restituisce null se il link non vale (scaduto, già usato, inventato).
  async verificaLink(token, ip) {
    await this.#limiteIp(ip, 'conferma_link', 30, 15);
    if (typeof token !== 'string' || !token) return null;
    return this.db.transazione((tx) => this.#consumaLink(tx, hashToken(token)));
  }

  // Codice di 6 cifre dell'email (app installata, AG1): stessa sessione del link. Dopo 5 tentativi sbagliati
  // i codici in attesa per quell'email non valgono più (i link sì). Restituisce null se il codice non vale.
  async verificaCodice(dati, ip) {
    await this.#limiteIp(ip, 'conferma_link', 30, 15);
    const email = this.#validaEmail(dati.email);
    if (typeof dati.codice !== 'string' || !/^\d{6}$/.test(dati.codice)) throw datiNonValidi();
    return this.db.transazione(async (tx) => {
      const l = (await tx.query(
        `select token_hash from link_accesso where email = $1 and codice_hash = $2 and scade_il > now() and tentativi < 5`,
        [email, hashToken(`${email}|${dati.codice}`)])).rows[0];
      if (l) return this.#consumaLink(tx, l.token_hash);
      await tx.query(`update link_accesso set tentativi = tentativi + 1 where email = $1`, [email]);
      // Solo il codice smette di valere: il link resta, così chi conosce un'email non può impedire l'accesso.
      await tx.query(`update link_accesso set codice_hash = null where email = $1 and tentativi >= 5`, [email]);
      return null;
    });
  }

  // Il link (o il codice) si usa una volta: crea l'account dell'iscrizione e la sessione.
  async #consumaLink(tx, tokenHash) {
    const { rows } = await tx.query(
      'delete from link_accesso where token_hash = $1 returning email, scopo, iscrizione, scade_il > now() as valido',
      [tokenHash]);
    const link = rows[0];
    if (!link || !link.valido) return null;
    let account = (await tx.query('select * from account where email = $1', [link.email])).rows[0];
    if (!account && link.scopo === 'iscrizione') {
      const isc = typeof link.iscrizione === 'string' ? JSON.parse(link.iscrizione) : link.iscrizione;
      if (isc.invito) {
        const usato = await tx.query(
          `update invito set usi = usi + 1 where id = $1 and usi < usi_max and scade_il > now() returning id`, [isc.invito]);
        if (!usato.rows.length) return null;
      }
      const id = nuovoId();
      account = (await tx.query(
        `insert into account (id, email, nome_visibile, regione) values ($1, $2, $3, $4) returning *`,
        [id, link.email, isc.nome, isc.regione])).rows[0];
      const tipi = ['maggiorenne', 'regolamento', 'informativa', ...(isc.art9 ? ['art9'] : [])];
      for (const tipo of tipi) {
        await tx.query('insert into consenso (account_id, tipo, versione) values ($1, $2, $3)', [id, tipo, isc.versioni[tipo]]);
      }
    }
    if (!account || account.stato === 'escluso' || account.ruolo === 'team') return null;
    const tokenSessione = nuovoToken();
    const staff = ruoloTeam(account);
    const durata = staff ? `${this.config.durataSessioneStaffOre} hours` : `${this.config.durataSessioneGenitoreGiorni} days`;
    await tx.query(
      `insert into sessione (token_hash, account_id, scade_il) values ($1, $2, now() + $3::interval)`,
      [hashToken(tokenSessione), account.id, durata]);
    return {
      token: tokenSessione,
      maxAge: staff ? this.config.durataSessioneStaffOre * 3600 : this.config.durataSessioneGenitoreGiorni * 86400,
      staff,
      account,
    };
  }

  async autentica(token) {
    if (!token) return null;
    const { rows } = await this.db.query(
      `select a.*, s.secondo_fattore_ok, s.token_hash from sessione s join account a on a.id = s.account_id
       where s.token_hash = $1 and s.scade_il > now()`, [hashToken(token)]);
    const a = rows[0];
    if (!a || a.stato === 'escluso') return null;
    if (a.stato === 'sospeso' && a.sospeso_fino && new Date(a.sospeso_fino) <= new Date()) {
      await this.db.query(`update account set stato = 'attivo', sospeso_fino = null where id = $1`, [a.id]);
      a.stato = 'attivo';
    }
    return a;
  }

  async esci(account) {
    await this.db.query('delete from sessione where token_hash = $1', [account.token_hash]);
  }

  async secondoFattore(account, codice, ip) {
    if (!ruoloTeam(account)) throw errore(403, 'vietato');
    await this.#limiteIp(ip, 'secondo_fattore', 10, 15);
    if (!verificaTotp(account.totp_segreto, codice)) throw errore(401, 'codice_errato');
    await this.db.query('update sessione set secondo_fattore_ok = true where token_hash = $1', [account.token_hash]);
  }

  // ---------- Profilo e diritti GDPR ----------

  async #consensi(accountId, db = this.db) {
    return (await db.query(
      `select tipo, versione, dato_il, revocato_il from consenso where account_id = $1 order by dato_il`, [accountId])).rows;
  }

  async #art9Attivo(accountId) {
    const { rows } = await this.db.query(
      `select revocato_il from consenso where account_id = $1 and tipo = 'art9' order by dato_il desc limit 1`, [accountId]);
    return Boolean(rows[0] && !rows[0].revocato_il);
  }

  async sessione(account) {
    return {
      genitore: {
        nome: account.nome_visibile,
        regione: account.regione,
        art9: await this.#art9Attivo(account.id),
        ruolo: RUOLO_API[account.ruolo],
        stato: account.stato,
        etichetta: ETICHETTA[account.ruolo],
        // Solo per lo specialista (LUC-197): professione e albo della firma.
        ...(account.ruolo === 'specialista' ? { professione: account.professione, albo: account.albo ?? null } : {}),
        // Firmare come "Team Lucciola" e aprire discussioni negli Avvisi: solo il team, dopo il secondo fattore.
        firma_team: ruoloTeam(account) && account.secondo_fattore_ok === true,
      },
    };
  }

  // Il genitore cambia il suo nome visibile (per esempio quando il moderatore glielo chiede, regolamento §4.2).
  async cambiaNome(account, dati) {
    const nome = this.#validaNome(dati.nome);
    await this.db.query('update account set nome_visibile = $2 where id = $1', [account.id, nome]);
    return this.sessione({ ...account, nome_visibile: nome });
  }

  // Corpo: {art9: true|false}. Revocabile in ogni momento (P8); senza art. 9 si legge ma non si scrive.
  async consensi(account, dati) {
    if (typeof dati.art9 !== 'boolean') throw datiNonValidi();
    const attivo = await this.#art9Attivo(account.id);
    if (!dati.art9 && attivo) {
      await this.db.query(
        `update consenso set revocato_il = now() where account_id = $1 and tipo = 'art9' and revocato_il is null`, [account.id]);
    }
    if (dati.art9 && !attivo) {
      await this.db.query(`insert into consenso (account_id, tipo, versione) values ($1, 'art9', $2)`, [account.id, this.versioni.art9]);
    }
    return this.sessione(account);
  }

  async esporta(account) {
    const q = (sql) => this.db.query(sql, [account.id]).then((r) => r.rows);
    return {
      esportato_il: new Date().toISOString(),
      account: {
        email: account.email, nome: account.nome_visibile, regione: account.regione,
        ruolo: RUOLO_API[account.ruolo], stato: account.stato, creato_il: account.creato_il,
      },
      consensi: await this.#consensi(account.id),
      messaggi: await q(`select id, argomento_id as argomento, discussione_id as discussione, cita_id as cita, titolo, testo,
                         stato, modificato_da_moderatore, creato_il, modificato_il from messaggio where autore_id = $1 order by creato_il`),
      segnalazioni_fatte: await q(`select messaggio_id as messaggio, motivo, nota, creata_il, esito from segnalazione
                                   where segnalante_id = $1 order by creata_il`),
      messaggi_dal_team: await q(`select modello, testo, creato_il, letto_il from messaggio_privato
                                  where destinatario_id = $1 order by creato_il`),
      provvedimenti: await q(`select id, quando, azione, motivo, livello, revisione_chiesta_il, revisione_esito
                              from registro where account_id = $1 order by quando`),
      // App genitori (AG9): feedback, preferenze di notizie e notifiche, iscrizioni alle push.
      // Il riepilogo del bambino non c'è: il server non lo ha mai in chiaro e non sa di chi è un abbinamento.
      feedback: await q(`select id, categoria, valutazione, testo, ricontatto, versione, sistema, creato_il
                         from feedback where account_id = $1 order by creato_il`),
      preferenze: (await q(`select regione_notizie, citta_notizie, canale_app, canale_email, canale_push, temi, notizie, cambiata_il
                            from preferenza where account_id = $1`))[0] ?? null,
      iscrizioni_push: await q(`select endpoint, creata_il from iscrizione_push where account_id = $1 order by creata_il`),
      // Domande allo specialista (LUC-163, LUC-197): domande, risposte con la firma e consenso al riuso anonimo.
      domande_specialista: await q(`select id, testo, stato, risposta, risposta_il, risposta_firma, risposta_professione, bozza_ia,
                                         invito_psicologo, motivo_rifiuto, consenso_faq, consenso_faq_il, creata_il
                                  from domanda_psicologo where account_id = $1 order by creata_il`),
    };
  }

  async cancellaAccount(account) {
    await this.db.transazione(async (tx) => {
      const { rows } = await tx.query('select id from messaggio where autore_id = $1', [account.id]);
      for (const { id } of rows) await this.#cancellaMessaggio(tx, id);
      await tx.query('delete from link_accesso where email = $1', [account.email]);
      await tx.query('delete from account where id = $1', [account.id]);
    });
    // Elenco degli id cancellati (solo UUID): serve a riapplicare le cancellazioni dopo un ripristino da backup.
    mkdirSync(dirname(this.config.fileCancellazioni), { recursive: true });
    appendFileSync(this.config.fileCancellazioni, `${new Date().toISOString()} ${account.id}\n`);
  }

  // Cancella un messaggio. Una discussione con risposte di altri resta come segnaposto senza titolo, testo né autore.
  // Le citazioni puntano al messaggio (non copiano il testo): spariscono da sole.
  async #cancellaMessaggio(tx, id) {
    const m = (await tx.query('select id, discussione_id, autore_id from messaggio where id = $1', [id])).rows[0];
    if (!m) return;
    await tx.query(
      `update segnalazione set chiusa_il = now(), esito = 'messaggio_cancellato' where messaggio_id = $1 and chiusa_il is null`, [id]);
    const altri = m.discussione_id ? 0 : (await tx.query(
      `select count(*)::int as n from messaggio where discussione_id = $1 and autore_id is distinct from $2`,
      [id, m.autore_id])).rows[0].n;
    if (altri > 0) {
      await tx.query(`delete from messaggio where discussione_id = $1 and autore_id = $2`, [id, m.autore_id]);
      await tx.query(
        `update messaggio set stato = 'cancellato', titolo = null, testo = null, autore_id = null, contenuto_forte = false
         where id = $1`, [id]);
    } else {
      await tx.query('delete from messaggio where id = $1', [id]);
    }
    // Un segnaposto rimasto senza risposte non serve più.
    if (m.discussione_id) {
      await tx.query(
        `delete from messaggio d where d.id = $1 and d.stato = 'cancellato'
           and not exists (select 1 from messaggio r where r.discussione_id = d.id)`, [m.discussione_id]);
    }
  }

  // ---------- Lettura ----------

  #vista(m, lettore, { conTesto = true } = {}) {
    const radice = m.discussione_id === null;
    const v = {
      id: m.id,
      ...(radice ? { titolo: m.titolo, argomento: m.argomento_id, chiusa: m.chiusa_il !== null, fissata: m.fissata_il !== null } : {}),
      ...(conTesto ? { testo: m.stato === 'cancellato' ? null : m.testo } : {}),
      autore: m.autore_id
        ? { nome: m.nome_visibile, regione: m.regione, team: m.ruolo !== 'genitore', etichetta: ETICHETTA[m.ruolo] ?? null }
        : null,
      creato: m.creato_il,
      modificato: m.modificato_il,
      modificato_da_moderatore: m.modificato_da_moderatore,
      stato: m.stato,
      // Un messaggio firmato "Team Lucciola" lo può modificare chi del team l'ha scritto.
      mio: m.autore_id === lettore.id || (m.scritto_da != null && m.scritto_da === lettore.id),
    };
    if (m.cita_id) v.cita = { id: m.cita_id, testo: m.cita_testo ?? null, autore: m.cita_nome ?? null };
    // Messaggio non ancora uscito, visto solo da chi l'ha scritto (regolamento §9.4-9.6, LUC-199): perché aspetta.
    // rischio = P0 (riquadro con i numeri, resta sul messaggio), ia_ferma = l'IA non ha risposto, persona = tutti gli altri.
    if (m.stato === 'in_revisione' && v.mio) v.trattenuto = m.contenuto_forte ? 'rischio' : m.ia_ferma ? 'ia_ferma' : 'persona';
    return v;
  }

  // Cursore "dopo": data di creazione e id dell'ultima discussione della pagina precedente.
  // Le discussioni fissate (§2 5b) arrivano a parte, in "fissate", solo con la prima pagina.
  async discussioni(lettore, argomento, dopo) {
    if (argomento && !(await this.db.query('select 1 from argomento where id = $1', [argomento])).rows.length) throw datiNonValidi();
    let cursore = null;
    if (dopo) {
      const [data, id] = String(dopo).split('_');
      if (!id || Number.isNaN(Date.parse(data))) throw datiNonValidi();
      cursore = { data, id };
    }
    const { rows } = await this.db.query(
      `select m.*, a.nome_visibile, a.regione, a.ruolo, r.risposte, coalesce(r.ultima, m.creato_il) as ultima,
         (m.stato = 'in_revisione' and exists (select 1 from segnalazione s where s.messaggio_id = m.id
                  and s.motivo_ia = 'ia_non_disponibile' and s.chiusa_il is null)) as ia_ferma
       from messaggio m
       left join account a on a.id = m.autore_id
       left join lateral (select count(*)::int as risposte, max(creato_il) as ultima from messaggio r
                          where r.discussione_id = m.id and r.stato = 'pubblicato') r on true
       where m.discussione_id is null
         and ($1::text is null or m.argomento_id = $1)
         and (m.stato = 'pubblicato' or (m.stato = 'in_revisione' and m.autore_id = $2)
              or (m.stato = 'cancellato' and r.risposte > 0))
         and ($3::timestamptz is null or (m.creato_il, m.id) < ($3::timestamptz, $4::uuid))
         and m.fissata_il is null
       order by m.creato_il desc, m.id desc limit $5`,
      [argomento || null, lettore.id, cursore?.data ?? null, cursore?.id ?? null, ARGOMENTI_PER_PAGINA + 1]);
    const fissate = cursore ? [] : (await this.db.query(
      `select m.*, a.nome_visibile, a.regione, a.ruolo, r.risposte, coalesce(r.ultima, m.creato_il) as ultima,
         (m.stato = 'in_revisione' and exists (select 1 from segnalazione s where s.messaggio_id = m.id
                  and s.motivo_ia = 'ia_non_disponibile' and s.chiusa_il is null)) as ia_ferma
       from messaggio m
       left join account a on a.id = m.autore_id
       left join lateral (select count(*)::int as risposte, max(creato_il) as ultima from messaggio r
                          where r.discussione_id = m.id and r.stato = 'pubblicato') r on true
       where m.discussione_id is null and m.fissata_il is not null and m.stato = 'pubblicato'
         and ($1::text is null or m.argomento_id = $1)
       order by m.fissata_il desc limit 5`, [argomento || null])).rows;
    const pagina = rows.slice(0, ARGOMENTI_PER_PAGINA);
    const ultima = pagina[pagina.length - 1];
    const voce = (m) => ({ ...this.#vista(m, lettore, { conTesto: false }), risposte: m.risposte, ultima: m.ultima });
    return {
      fissate: fissate.map(voce),
      discussioni: pagina.map(voce),
      dopo: rows.length > ARGOMENTI_PER_PAGINA ? `${new Date(ultima.creato_il).toISOString()}_${ultima.id}` : null,
    };
  }

  async discussione(lettore, id) {
    const { rows } = await this.db.query(
      `select m.*, a.nome_visibile, a.regione, a.ruolo,
         (m.stato = 'in_revisione' and exists (select 1 from segnalazione s where s.messaggio_id = m.id
                  and s.motivo_ia = 'ia_non_disponibile' and s.chiusa_il is null)) as ia_ferma,
         case when c.stato = 'pubblicato' then c.testo end as cita_testo,
         case when c.stato = 'pubblicato' then ca.nome_visibile end as cita_nome
       from messaggio m
       left join account a on a.id = m.autore_id
       left join messaggio c on c.id = m.cita_id
       left join account ca on ca.id = c.autore_id
       where (m.id = $1 or m.discussione_id = $1)
         and (m.stato in ('pubblicato', 'cancellato') or (m.stato = 'in_revisione' and m.autore_id = $2))
       order by m.discussione_id nulls first, m.creato_il`,
      [id, lettore.id]);
    const radice = rows[0];
    if (!radice || radice.discussione_id !== null) throw errore(404, 'non_trovato');
    return { discussione: this.#vista(radice, lettore), risposte: rows.slice(1).map((m) => this.#vista(m, lettore)) };
  }

  // ---------- Scrittura ----------

  async #puoScrivere(account) {
    if (account.stato === 'sospeso') throw errore(403, 'sospeso');
    if (account.stato !== 'attivo') throw errore(403, 'vietato');
    if (!ruoloTeam(account) && !(await this.#art9Attivo(account.id))) throw errore(403, 'consenso_mancante');
    // Sola lettura (regolamento §8): nessuno scrive, tranne il team. "Segnala" resta attivo.
    if (!ruoloTeam(account) && (await this.modalita()) === 'sola_lettura') throw errore(403, 'sola_lettura');
  }

  #validaTesto(testo) {
    if (typeof testo !== 'string') throw datiNonValidi();
    // Solo testo: si tolgono i caratteri di controllo, il resto si salva così com'è e si mostra sempre come testo.
    const pulito = testo.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
    if (pulito.length < 1 || pulito.length > 5000) throw datiNonValidi();
    return pulito;
  }

  #validaTitolo(titolo) {
    if (typeof titolo !== 'string') throw datiNonValidi();
    const pulito = titolo.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
    if (pulito.length < 3 || pulito.length > 120) throw datiNonValidi();
    return pulito;
  }

  // ---------- Allerte (§2 Moderatore 5, 5a, 5f) ----------

  #destinatari(tipo) {
    const c = this.config;
    const lista = {
      lista_a: c.reperibili,
      ia_p0: c.reperibili,
      motivo_5: c.reperibili,
      p0_30: [...c.secondiDiTurno, ...c.responsabili],
      p0_60: c.responsabili,
      prova: [...c.reperibili, ...c.secondiDiTurno, ...c.responsabili],
    }[tipo] || [];
    return [...new Set(lista)];
  }

  // Un'allerta riguarda un messaggio della Piazza, un feedback o una domanda allo psicologo (FB2): mai due insieme.
  async #inviaAllerta(tipo, messaggioId, feedbackId = null, domandaId = null) {
    await this.db.query('insert into allerta (id, tipo, messaggio_id, feedback_id, domanda_id) values ($1, $2, $3, $4, $5)',
      [nuovoId(), tipo, messaggioId, feedbackId, domandaId]);
    await this.inviaAllertePendenti();
  }

  // Domanda allo psicologo con una parola della Lista A: allerta al reperibile, come un feedback P0.
  async allertaDomanda(domandaId) {
    await this.#inviaAllerta('lista_a', null, null, domandaId);
  }

  // Notifica: subito, e ogni 30 secondi per i tentativi falliti (B4: meno di 1 minuto).
  // Ogni email ha il link di conferma di lettura. Senza destinatari configurati l'allerta conta come non partita.
  async inviaAllertePendenti() {
    const { rows } = await this.db.query(
      `select * from allerta where inviata_il is null and tentativi < 20 order by creata_il`);
    for (const a of rows) {
      try {
        const destinatari = this.#destinatari(a.tipo);
        const token = nuovoToken();
        await this.db.query('update allerta set token_hash = $2 where id = $1', [a.id, hashToken(token)]);
        const tipo = t(`piazza.allerta.${a.tipo}`);
        const valori = {
          tipo,
          link: a.messaggio_id ? `${this.config.urlCodaModeratori}#messaggio=${a.messaggio_id}`
            : a.feedback_id ? `${this.config.urlCodaModeratori}#feedback=${a.feedback_id}`
              : a.domanda_id ? `${this.config.urlCodaModeratori}#domanda=${a.domanda_id}` : this.config.urlCodaModeratori,
          conferma: `${this.config.urlSito}/api/allerte/conferma?token=${token}`,
        };
        // L'allerta è partita se almeno un canale che raggiunge una persona ce l'ha fatta (canali-avviso.js).
        const avviso = {
          tipo: a.tipo, destinatari, link: valori.link,
          oggetto: t('piazza.email.allerta.oggetto', valori),
          testo: t(a.tipo === 'prova' ? 'piazza.email.allerta.prova' : 'piazza.email.allerta.corpo', valori),
        };
        const errori = [];
        let raggiunta = false;
        for (const canale of this.canaliAvviso) {
          try {
            await canale.invia(avviso);
            if (canale.persona) raggiunta = true;
          } catch (e) {
            errori.push(`${canale.nome}: ${e.message}`);
          }
        }
        if (!raggiunta) throw new Error(errori.join('; ') || `nessun canale per ${a.tipo}`);
        await this.db.query('update allerta set inviata_il = now(), tentativi = tentativi + 1 where id = $1', [a.id]);
      } catch (e) {
        console.error(`[ALLERTA NON PARTITA] ${a.tipo}: ${e.message}. Nuovo tentativo tra poco.`);
        await this.db.query('update allerta set tentativi = tentativi + 1 where id = $1', [a.id]);
      }
    }
  }

  // Link "Ho letto" nell'email dell'allerta. Restituisce false se il link non vale.
  async confermaAllerta(token) {
    if (typeof token !== 'string' || !token) return false;
    const { rows } = await this.db.query(
      `update allerta set confermata_il = coalesce(confermata_il, now()) where token_hash = $1 returning id`, [hashToken(token)]);
    return rows.length > 0;
  }

  // §2 5a: P0 senza "Prendo io". Dopo 30 minuti allerta al secondo di turno e al responsabile, dopo 60 di nuovo
  // al responsabile (LUC-30). Ogni P0 non preso entro 30 minuti va nel registro, senza colpe. Gira ogni minuto.
  async controllaP0() {
    // Valgono anche per i feedback e le domande P0 (FB2: stessi tempi, stesso controllo dei 30 minuti).
    const { rows } = await this.db.query(
      `select messaggio_id, feedback_id, domanda_id, extract(epoch from now() - min(creata_il))::int / 60 as minuti from segnalazione
       where priorita = 'P0' and chiusa_il is null and coalesce(messaggio_id, feedback_id, domanda_id) is not null
       group by messaggio_id, feedback_id, domanda_id having count(presa_il) = 0`);
    const partite = [];
    for (const { messaggio_id: messaggioId, feedback_id: feedbackId, domanda_id: domandaId, minuti } of rows) {
      const id = messaggioId ?? feedbackId ?? domandaId;
      for (const [tipo, soglia] of [['p0_30', this.config.minutiP0Secondo], ['p0_60', this.config.minutiP0Responsabile]]) {
        if (minuti < soglia) continue;
        const nuova = await this.db.transazione(async (tx) => {
          if ((await tx.query('select 1 from allerta where (messaggio_id = $1 or feedback_id = $1 or domanda_id = $1) and tipo = $2', [id, tipo])).rows.length) return false;
          await tx.query('insert into allerta (id, tipo, messaggio_id, feedback_id, domanda_id) values ($1, $2, $3, $4, $5)',
            [nuovoId(), tipo, messaggioId, feedbackId, domandaId]);
          if (tipo === 'p0_30') {
            await tx.query(
              `insert into registro (id, azione, motivo, messaggio_id, automatico) values ($1, 'p0_non_preso', 'p0_non_preso', $2, true)`,
              [nuovoId(), id]);
          }
          return true;
        });
        if (nuova) {
          partite.push(feedbackId ? { feedback_id: feedbackId, tipo } : domandaId ? { domanda_id: domandaId, tipo } : { messaggio_id: messaggioId, tipo });
        }
      }
    }
    if (partite.length) await this.inviaAllertePendenti();
    return partite;
  }

  // §2 5f: prova automatica giornaliera delle allerte. Con forza=true parte subito (pulsante "Prova adesso").
  async provaAllerte({ forza = false } = {}) {
    if (!forza) {
      const { rows } = await this.db.query(`select 1 from allerta where tipo = 'prova' and creata_il > now() - interval '24 hours'`);
      if (rows.length) return null;
    }
    await this.#inviaAllerta('prova', null);
    return this.statoAllerte();
  }

  // Per la coda: ultima prova e allerte non partite (avviso in testa alla pagina dei moderatori).
  async statoAllerte() {
    const prova = (await this.db.query(
      `select creata_il, inviata_il, confermata_il, tentativi from allerta where tipo = 'prova' order by creata_il desc limit 1`)).rows[0] || null;
    const nonPartite = (await this.db.query(
      `select tipo, messaggio_id, creata_il, tentativi from allerta
       where inviata_il is null and tentativi > 0 order by creata_il desc limit 20`)).rows;
    return {
      prova,
      prova_scaduta: !prova || Date.now() - new Date(prova.creata_il) > 26 * 3600_000,
      non_partite: nonPartite,
      destinatari: {
        reperibili: this.config.reperibili.length,
        secondi_di_turno: this.config.secondiDiTurno.length,
        responsabili: this.config.responsabili.length,
        specialisti: this.config.specialisti.length,
      },
    };
  }

  // Notifica nello strumento di moderazione (LUC-196): i P0 aperti che nessuno ha ancora preso e quanti messaggi
  // aspettano una persona. Solo id e tempi: niente testo, niente nomi. La pagina la controlla ogni 30 secondi.
  async avvisiAperti() {
    const { rows } = await this.db.query(
      `select messaggio_id, feedback_id, domanda_id, min(creata_il) as dal,
              extract(epoch from now() - min(creata_il))::int / 60 as minuti
       from segnalazione
       where priorita = 'P0' and chiusa_il is null and coalesce(messaggio_id, feedback_id, domanda_id) is not null
       group by messaggio_id, feedback_id, domanda_id having count(presa_il) = 0
       order by min(creata_il)`);
    const trattenuti = (await this.db.query(`select count(*)::int as n from messaggio where stato = 'in_revisione'`)).rows[0].n;
    // Messaggi fermi perché l'IA non ha risposto (regolamento §8 A): la pagina lo dice in testa.
    const iaFerma = (await this.db.query(
      `select count(*)::int as n from segnalazione where motivo_ia = 'ia_non_disponibile' and chiusa_il is null`)).rows[0].n;
    return {
      p0: rows.map((r) => ({
        ...(r.messaggio_id ? { messaggio_id: r.messaggio_id } : r.feedback_id ? { feedback_id: r.feedback_id } : { domanda_id: r.domanda_id }),
        dal: r.dal, minuti_trascorsi: r.minuti,
      })),
      trattenuti,
      ia_ferma: iaFerma,
      moderazione_ia: this.moderazioneIa.nome,
    };
  }

  async #segnalazioneAutomatica(tx, messaggioId, origine, priorita) {
    await tx.query(
      `insert into segnalazione (id, messaggio_id, origine, priorita) values ($1, $2, $3, $4)`,
      [nuovoId(), messaggioId, origine, priorita]);
  }

  // Moderazione prima della pubblicazione (LUC-196, D3 b): filtro (Liste A e B, dati identificativi), poi l'IA
  // attraverso l'adattatore neutro (moderazione-ia/). Esiti:
  // - blocca: il messaggio non si salva; 422 messaggio_bloccato con il motivo (e i dati da togliere). Nel registro
  //   solo il codice del motivo e l'account, mai il testo. Con "Chiedi a una persona" (chiediPersona, regolamento
  //   §9.3) il genitore lo rimanda: allora si salva e resta trattenuto (R) finché una persona decide;
  // - trattieni: in revisione finché una persona decide (P0 con allerta subito al reperibile, D, R);
  // - pubblica: visibile subito, salvo modalità protetta e primi messaggi di un nuovo account (decide una persona).
  // Se l'IA non risponde il messaggio resta trattenuto. I messaggi del team (moderatori, Psicologo) non passano
  // dal filtro: rispondono ai P0 con i modelli di LUC-8 §5.2, che contengono proprio le parole della Lista A.
  async #decisione(account, titolo, testo, tipo, messaggioId = null, chiediPersona = false) {
    if (ruoloTeam(account)) return { esito: { privacy: [], listaA: false, listaB: false }, ia: null, revisione: null, stato: 'pubblicato' };
    const esito = await this.#analizza(titolo, testo);
    let nuovoAccount = false;
    if (tipo !== 'modifica') {
      const { rows } = await this.db.query(
        `select count(*) filter (where creato_il > now() - interval '1 hour')::int as ora, count(*)::int as totale
         from messaggio where autore_id = $1`, [account.id]);
      if (rows[0].ora >= this.config.maxMessaggiOra) throw errore(429, 'troppi_messaggi');
      nuovoAccount = rows[0].totale < this.config.primiMessaggiInRevisione;
    }
    // Spam: lo stesso testo (non brevissimo: "Grazie!" si ripete) dallo stesso account nelle ultime 24 ore.
    const ripetuto = testo.length >= 40 && (await this.db.query(
      `select 1 from messaggio where autore_id = $1 and testo = $2 and id is distinct from $3
         and stato <> 'cancellato' and creato_il > now() - interval '24 hours' limit 1`,
      [account.id, testo, messaggioId])).rows.length > 0;
    let ia = decisioneFinale(await this.moderazioneIa.valuta({ titolo, testo, tipo, ripetuto, filtro: esito }), esito);
    if (ia.esito === 'blocca' && chiediPersona) ia = { esito: 'trattieni', priorita: 'R', motivo: 'richiesta_persona', bloccato: ia.motivo };
    if (ia.esito === 'blocca') {
      await this.db.query(
        `insert into registro (id, azione, motivo, messaggio_id, account_id, automatico, adattatore)
         values ($1, 'ia_blocca', $2, $3, $4, true, $5)`,
        [nuovoId(), `ia_${ia.motivo}`, messaggioId, account.id, this.moderazioneIa.nome]);
      throw new ErroreApi(422, 'messaggio_bloccato', ia.dati ? { motivo: ia.motivo, dati: ia.dati } : { motivo: ia.motivo });
    }
    let revisione = null;
    // Esito per l'autore (regolamento §9.4-9.6): P0, IA ferma, "Chiedi a una persona", dubbio o caso delicato.
    if (ia.esito === 'trattieni') {
      revisione = ia.priorita === 'P0' ? 'rischio' : ia.motivo === 'ia_non_disponibile' ? 'ia_ferma'
        : ia.motivo === 'richiesta_persona' ? 'chiesto' : 'trattenuto';
    }
    else if ((await this.modalita()) === 'protetta') revisione = 'protetta';
    else if (nuovoAccount) revisione = 'nuovo_account';
    return { esito, ia, revisione, stato: revisione ? 'in_revisione' : 'pubblicato', p0: ia.esito === 'trattieni' && ia.priorita === 'P0' };
  }

  async #dopoFiltro(tx, id, { esito, ia, revisione }, origineExtra) {
    if (esito.listaA) await this.#segnalazioneAutomatica(tx, id, 'lista_a', 'P0');
    if (esito.listaB) await this.#segnalazioneAutomatica(tx, id, 'lista_b', 'D');
    // Trattenuto dall'IA (anche quando non risponde). Un P0 della Lista A ha già la sua segnalazione.
    if (ia?.esito === 'trattieni' && !(ia.priorita === 'P0' && esito.listaA)) {
      await tx.query(
        `insert into segnalazione (id, messaggio_id, origine, priorita, motivo_ia) values ($1, $2, 'ia', $3, $4)`,
        [nuovoId(), id, ia.priorita, ia.motivo]);
    }
    if (ia?.esito === 'trattieni') {
      await tx.query(
        `insert into registro (id, azione, motivo, messaggio_id, automatico, adattatore) values ($1, 'ia_trattieni', $2, $3, true, $4)`,
        [nuovoId(), ia.motivo === 'ia_non_disponibile' ? ia.motivo : `ia_${ia.motivo}`, id, this.moderazioneIa.nome]);
      // "Chiedi a una persona": nel registro anche il blocco che l'IA aveva deciso (solo il codice).
      if (ia.bloccato) {
        await tx.query(
          `insert into registro (id, azione, motivo, messaggio_id, automatico, adattatore) values ($1, 'ia_blocca', $2, $3, true, $4)`,
          [nuovoId(), `ia_${ia.bloccato}`, id, this.moderazioneIa.nome]);
      }
    }
    if (origineExtra) await this.#segnalazioneAutomatica(tx, id, origineExtra, 'P2');
    else if (revisione === 'protetta') await this.#segnalazioneAutomatica(tx, id, 'protetta', 'R');
    else if (revisione === 'nuovo_account') await this.#segnalazioneAutomatica(tx, id, 'nuovo_account', 'R');
  }

  // P0 trattenuto: avviso subito al reperibile (Titolare o socio). Senza testo, solo il tipo e il link alla coda.
  async #allertaP0(id, d) {
    if (d.p0) await this.#inviaAllerta(d.esito.listaA ? 'lista_a' : 'ia_p0', id);
  }

  // Esito per il sito: {id, stato, revisione, rischio}. Con rischio:true il sito mostra subito
  // all'autore il riquadro di LUC-8 §5.2 punto 0 (112, 19696, 114, Telefono Amico).
  #esito(id, d) {
    return { id, stato: d.stato, revisione: d.revisione, rischio: Boolean(d.p0) };
  }

  // L'account ufficiale "Team Lucciola": si crea la prima volta che serve. Non ha accesso (nessun link, nessuna sessione).
  async #accountTeam() {
    const c = (await this.db.query(`select id from account where ruolo = 'team' order by creato_il limit 1`)).rows[0];
    if (c) return c.id;
    const id = nuovoId();
    await this.db.query(
      `insert into account (id, email, nome_visibile, ruolo) values ($1, 'team@piazza.invalid', 'Team Lucciola', 'team')
       on conflict (email) do nothing`, [id]);
    return (await this.db.query(`select id from account where email = 'team@piazza.invalid'`)).rows[0].id;
  }

  // dati.firma = "team": il messaggio esce come "Team Lucciola" (solo team con secondo fattore); chi l'ha scritto
  // resta in scritto_da, visibile solo allo staff.
  async pubblica(account, dati) {
    await this.#puoScrivere(account);
    const testo = this.#validaTesto(dati.testo);
    const comeTeam = dati.firma === 'team';
    if (comeTeam && !(ruoloTeam(account) && account.secondo_fattore_ok)) throw errore(403, 'vietato');
    let titolo = null;
    let argomento;
    let discussioneId = null;
    let citaId = null;
    if (dati.discussione_id) {
      const radice = (await this.db.query(
        `select id, argomento_id, chiusa_il from messaggio where id = $1 and discussione_id is null and stato in ('pubblicato','cancellato')`,
        [dati.discussione_id])).rows[0];
      if (!radice) throw errore(404, 'non_trovato');
      // Discussione chiusa (§2 5b): si legge ma non si risponde più. Il team può scrivere la nota finale.
      if (radice.chiusa_il && !ruoloTeam(account)) throw errore(403, 'discussione_chiusa');
      argomento = radice.argomento_id;
      discussioneId = radice.id;
      if (dati.cita) {
        const c = (await this.db.query(
          `select id from messaggio where id = $1 and (id = $2 or discussione_id = $2) and stato = 'pubblicato'`,
          [dati.cita, discussioneId])).rows[0];
        if (!c) throw errore(404, 'non_trovato');
        citaId = c.id;
      }
    } else {
      titolo = this.#validaTitolo(dati.titolo);
      const arg = (await this.db.query('select id, solo_team from argomento where id = $1', [String(dati.argomento)])).rows[0];
      if (!arg) throw datiNonValidi();
      // "Avvisi del Team": aprono discussioni solo i membri del team (regolamento §1.1).
      if (arg.solo_team && !ruoloTeam(account)) throw errore(403, 'solo_team');
      argomento = arg.id;
    }
    const d = await this.#decisione(account, titolo, testo, discussioneId ? 'risposta' : 'discussione', null, dati.chiedi_persona === true);
    const id = nuovoId();
    const autore = comeTeam ? await this.#accountTeam() : account.id;
    await this.db.transazione(async (tx) => {
      await tx.query(
        `insert into messaggio (id, argomento_id, discussione_id, autore_id, cita_id, titolo, testo, stato, contenuto_forte, scritto_da)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [id, argomento, discussioneId, autore, citaId, titolo, testo, d.stato, Boolean(d.p0), comeTeam ? account.id : null]);
      await this.#dopoFiltro(tx, id, d);
    });
    await this.#allertaP0(id, d);
    if (d.stato === 'pubblicato') this.eventi.emit('pubblicato', { id, discussione_id: discussioneId });
    return this.#esito(id, d);
  }

  async modifica(account, id, dati) {
    await this.#puoScrivere(account);
    const m = (await this.db.query('select * from messaggio where id = $1 and (autore_id = $2 or scritto_da = $2)', [id, account.id])).rows[0];
    if (!m || m.stato === 'cancellato') throw errore(404, 'non_trovato');
    const testo = this.#validaTesto(dati.testo);
    const titolo = m.discussione_id ? null : this.#validaTitolo(dati.titolo ?? m.titolo);
    const d = await this.#decisione(account, titolo, testo, 'modifica', id, dati.chiedi_persona === true);
    // Un messaggio nascosto o in revisione, se modificato, resta in revisione: lo rilegge una persona.
    const eraNascosto = m.stato === 'nascosto';
    if (m.stato !== 'pubblicato') d.stato = 'in_revisione';
    await this.db.transazione(async (tx) => {
      await tx.query(
        `update messaggio set titolo = $2, testo = $3, stato = $4, modificato_il = now(),
           contenuto_forte = contenuto_forte or $5 where id = $1`,
        [id, titolo, testo, d.stato, Boolean(d.p0)]);
      await this.#dopoFiltro(tx, id, d, eraNascosto ? 'modifica' : null);
    });
    await this.#allertaP0(id, d);
    return this.#esito(id, d);
  }

  async cancellaMessaggio(account, id) {
    const m = (await this.db.query('select id from messaggio where id = $1 and (autore_id = $2 or scritto_da = $2)', [id, account.id])).rows[0];
    if (!m) throw errore(404, 'non_trovato');
    await this.db.transazione((tx) => this.#cancellaMessaggio(tx, id));
  }

  async segnala(account, id, dati) {
    const motivo = Number(dati.motivo);
    if (!PRIORITA_MOTIVO[motivo]) throw datiNonValidi();
    const nota = dati.nota == null || String(dati.nota).trim() === '' ? null : String(dati.nota).trim().slice(0, 500);
    const m = (await this.db.query(
      `select id from messaggio where id = $1 and stato = 'pubblicato' and autore_id is distinct from $2`,
      [id, account.id])).rows[0];
    if (!m) throw errore(404, 'non_trovato');
    const gia = await this.db.query(
      `select 1 from segnalazione where messaggio_id = $1 and segnalante_id = $2 and chiusa_il is null`, [id, account.id]);
    if (gia.rows.length) throw errore(409, 'gia_segnalato');
    await this.db.query(
      `insert into segnalazione (id, messaggio_id, segnalante_id, origine, motivo, priorita, nota)
       values ($1, $2, $3, 'genitore', $4, $5, $6)`,
      [nuovoId(), id, account.id, motivo, PRIORITA_MOTIVO[motivo], nota]);
    if (motivo === 1) await this.#nascondiDopoDueP1(id);
    if (motivo === 5) await this.#inviaAllerta('motivo_5', id);
  }

  // LUC-8 §4.2: con 2 segnalazioni P1 (dati di un bambino) di persone diverse il messaggio si nasconde da solo.
  // La revisione umana resta in coda (entro 4 ore).
  async #nascondiDopoDueP1(id) {
    const { rows } = await this.db.query(
      `select count(distinct segnalante_id)::int as n from segnalazione
       where messaggio_id = $1 and motivo = 1 and chiusa_il is null`, [id]);
    if (rows[0].n < 2) return;
    await this.db.transazione(async (tx) => {
      const r = await tx.query(
        `update messaggio set stato = 'nascosto' where id = $1 and stato = 'pubblicato' returning autore_id`, [id]);
      if (!r.rows.length) return;
      await tx.query(
        `insert into registro (id, azione, motivo, messaggio_id, account_id, automatico)
         values ($1, 'nascondi_automatico', 'p1_due_segnalazioni', $2, $3, true)`,
        [nuovoId(), id, r.rows[0].autore_id]);
    });
  }

  // Unico canale privato: dal team al genitore (LUC-8 §5.3).
  // Ogni messaggio che comunica un provvedimento porta l'id del registro: con revisione "possibile" il sito
  // mostra il pulsante per chiedere la revisione (LUC-8 §3.3, POST /account/revisioni).
  async messaggiDalTeam(account) {
    const { rows } = await this.db.query(
      `select p.id, p.modello, p.testo, p.creato_il, p.letto_il, r.id as registro, r.livello,
              r.revisione_chiesta_il, r.revisione_esito
       from messaggio_privato p left join registro r on r.id = p.registro_id
       where p.destinatario_id = $1 order by p.creato_il desc`,
      [account.id]);
    await this.db.query(`update messaggio_privato set letto_il = now() where destinatario_id = $1 and letto_il is null`, [account.id]);
    return {
      messaggi: rows.map((m) => ({
        id: m.id, modello: m.modello, testo: m.testo, creato_il: m.creato_il, letto_il: m.letto_il,
        registro: m.registro ?? null,
        revisione: !m.registro || !LIVELLI_REVISIONE.includes(m.livello) ? null
          : m.revisione_esito ?? (m.revisione_chiesta_il ? 'chiesta' : 'possibile'),
      })),
    };
  }

  async chiediRevisione(account, registroId) {
    const r = (await this.db.query(
      `select * from registro where id = $1 and account_id = $2`, [registroId, account.id])).rows[0];
    if (!r) throw errore(404, 'non_trovato');
    if (!LIVELLI_REVISIONE.includes(r.livello) || r.revisione_chiesta_il) throw errore(409, 'revisione_non_ammessa');
    await this.db.query('update registro set revisione_chiesta_il = now() where id = $1', [registroId]);
  }

  // ---------- Feedback dei genitori (docs/app-genitori-community.md §2.1, FB1-FB3, FB9) ----------

  // Corpo: {categoria, valutazione, testo?, ricontatto?, versione?, sistema?}. Stesso filtro della Piazza:
  // Lista A → P0 nella coda dei moderatori con allerta al reperibile (risposta {rischio:true}: il sito mostra il riquadro);
  // Lista B → coda D. Il feedback non è mai pubblico e non entra nella Piazza.
  async inviaFeedback(account, dati) {
    const CAMPI = ['categoria', 'valutazione', 'testo', 'ricontatto', 'versione', 'sistema'];
    if (Object.keys(dati).some((k) => !CAMPI.includes(k))) throw datiNonValidi();
    if (!['giochi', 'strumenti', 'lu', 'app_genitori', 'piazza', 'altro'].includes(dati.categoria)) throw datiNonValidi();
    if (!['mi_piace', 'migliorare', 'non_funziona'].includes(dati.valutazione)) throw datiNonValidi();
    let testo = null;
    if (dati.testo != null && String(dati.testo).trim() !== '') {
      if (typeof dati.testo !== 'string') throw datiNonValidi();
      testo = dati.testo.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
      if (testo.length > 500) throw datiNonValidi();
    }
    if (dati.ricontatto != null && typeof dati.ricontatto !== 'boolean') throw datiNonValidi();
    if (dati.versione != null && !/^[0-9][0-9.]{0,11}$/.test(String(dati.versione))) throw datiNonValidi();
    if (dati.sistema != null && !['android', 'ios', 'desktop', 'altro'].includes(dati.sistema)) throw datiNonValidi();
    const recenti = (await this.db.query(
      `select count(*)::int as n from feedback where account_id = $1 and creato_il > now() - interval '1 day'`, [account.id])).rows[0].n;
    if (recenti >= 10) throw errore(429, 'troppe_richieste');
    const esito = testo ? await this.#analizza(testo) : { listaA: false, listaB: false, privacy: [] };
    const id = nuovoId();
    await this.db.transazione(async (tx) => {
      await tx.query(
        `insert into feedback (id, account_id, categoria, valutazione, testo, ricontatto, versione, sistema, contenuto_forte, caso_delicato)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [id, account.id, dati.categoria, dati.valutazione, testo, dati.ricontatto === true, dati.versione ?? null, dati.sistema ?? null,
          esito.listaA, esito.listaB]);
      if (esito.listaA) await tx.query(`insert into segnalazione (id, feedback_id, origine, priorita) values ($1, $2, 'lista_a', 'P0')`, [nuovoId(), id]);
      if (esito.listaB) await tx.query(`insert into segnalazione (id, feedback_id, origine, priorita) values ($1, $2, 'lista_b', 'D')`, [nuovoId(), id]);
    });
    if (esito.listaA) await this.#inviaAllerta('lista_a', null, id);
    return { id, rischio: esito.listaA };
  }

  // "I miei dati": il genitore vede e cancella i suoi feedback (FB3).
  async mieiFeedback(account) {
    const { rows } = await this.db.query(
      `select id, categoria, valutazione, testo, ricontatto, creato_il from feedback where account_id = $1 order by creato_il desc`, [account.id]);
    return { feedback: rows };
  }

  async cancellaFeedback(account, id) {
    const { rows } = await this.db.query('delete from feedback where id = $1 and account_id = $2 returning id', [id, account.id]);
    if (!rows.length) throw errore(404, 'non_trovato');
  }

  // Vista del Community Manager e del team prodotto (amministratore): niente feedback della Lista A o B (stanno nella
  // coda dei moderatori), dati identificativi coperti, email solo se il genitore ha detto "puoi ricontattarmi".
  async feedbackProdotto({ mese } = {}) {
    if (mese != null && !/^\d{4}-\d{2}$/.test(String(mese))) throw datiNonValidi();
    const { rows } = await this.db.query(
      `select f.id, f.categoria, f.valutazione, f.testo, f.ricontatto, f.versione, f.sistema, f.creato_il,
              case when f.ricontatto then a.email end as email
       from feedback f join account a on a.id = f.account_id
       where not f.contenuto_forte and not f.caso_delicato
         and ($1::date is null or (f.creato_il >= $1::date and f.creato_il < $1::date + interval '1 month'))
       order by f.creato_il desc limit 500`, [mese ? `${mese}-01` : null]);
    return { feedback: rows.map((r) => ({ ...r, testo: r.testo ? copriDati(r.testo) : null })) };
  }

  // ---------- Ritrovo (§1.3, CO7) ----------
  // Una discussione negli "Avvisi del Team", firmata Team Lucciola, che si apre all'inizio e si chiude alla fine.
  // Interruttore RITROVO. Dalla 0.5 (R-8, D3 b) si accende con IA attiva + un reperibile presente per tutta la mezz'ora,
  // con l'altro raggiungibile: il reperibile lo sa chi crea il ritrovo, il server controlla il resto (#ritrovoFermo).

  #ritrovoAcceso() {
    if (!this.config.ritrovo) throw errore(503, 'ritrovo_spento');
  }

  // Ritrovo fermo (docs/app-genitori-community.md §1.3): un "IA ferma" nell'ultima ora, oppure la Piazza in modalità
  // protetta o in sola lettura. Senza IA il reperibile da solo non regge la revisione dal vivo.
  async #ritrovoFermo() {
    if ((await this.modalita()) !== 'normale') return true;
    return (await this.db.query(
      `select exists (select 1 from segnalazione where motivo_ia = 'ia_non_disponibile' and creata_il > now() - interval '1 hour') as f`)).rows[0].f;
  }

  // Corpo: {discussione: "<id>", inizio: "<data ISO>", fine: "<data ISO>"}. Al massimo 2 ore; la discussione resta chiusa fino all'inizio.
  async creaRitrovo(mod, dati) {
    this.#ritrovoAcceso();
    const inizio = new Date(dati.inizio);
    const fine = new Date(dati.fine);
    if (Number.isNaN(+inizio) || Number.isNaN(+fine) || fine <= inizio || fine - inizio > 2 * 3600_000 || fine < new Date()) throw datiNonValidi();
    const d = (await this.db.query(
      `select m.id, m.argomento_id, a.ruolo from messaggio m join account a on a.id = m.autore_id
       where m.id = $1 and m.discussione_id is null and m.stato = 'pubblicato'`, [String(dati.discussione)])).rows[0];
    if (!d) throw errore(404, 'non_trovato');
    if (d.argomento_id !== 'avvisi' || !['team', 'moderatore', 'amministratore', 'specialista'].includes(d.ruolo)) throw errore(422, 'non_del_team');
    const id = nuovoId();
    await this.db.transazione(async (tx) => {
      await tx.query(`insert into ritrovo (id, discussione_id, inizio, fine, creato_da) values ($1,$2,$3,$4,$5)`, [id, d.id, inizio, fine, mod.id]);
      if (inizio > new Date()) await tx.query(`update messaggio set chiusa_il = coalesce(chiusa_il, now()) where id = $1`, [d.id]);
      await this.#registra(tx, { azione: 'ritrovo', motivo: 'verificato_ok', messaggioId: d.id, decisoDa: mod.id });
    });
    return { id };
  }

  async annullaRitrovo(mod, id) {
    this.#ritrovoAcceso();
    const r = (await this.db.query('delete from ritrovo where id = $1 returning discussione_id', [id])).rows[0];
    if (!r) throw errore(404, 'non_trovato');
  }

  // Ritrovi di oggi e dei prossimi giorni, per il sito e l'app (nessun dato dei partecipanti).
  async ritrovi() {
    if (!this.config.ritrovo) return { acceso: false, ritrovi: [] };
    const { rows } = await this.db.query(
      `select r.id, r.discussione_id, m.titolo, r.inizio, r.fine, now() between r.inizio and r.fine as in_corso
       from ritrovo r join messaggio m on m.id = r.discussione_id
       where r.fine > now() and m.stato = 'pubblicato' order by r.inizio limit 10`);
    // fermo: l'app non lo apre (se è in corso dice che per oggi finisce qui); la discussione resta negli Avvisi del Team.
    return { acceso: true, fermo: await this.#ritrovoFermo(), ritrovi: rows };
  }

  // Ogni minuto: apre i ritrovi iniziati e chiude quelli finiti (CO7, anche in automatico).
  async aggiornaRitrovi() {
    if (!this.config.ritrovo) return { aperti: 0, chiusi: 0 };
    return this.db.transazione(async (tx) => {
      const aperti = (await tx.query(
        `update ritrovo set aperto_il = now() where aperto_il is null and inizio <= now() and fine > now() returning discussione_id`)).rows;
      for (const { discussione_id: d } of aperti) {
        await tx.query('update messaggio set chiusa_il = null where id = $1', [d]);
        await tx.query(`insert into registro (id, azione, motivo, messaggio_id, automatico) values ($1, 'ritrovo_aperto', 'verificato_ok', $2, true)`, [nuovoId(), d]);
      }
      const chiusi = (await tx.query(
        `update ritrovo set chiuso_il = now() where chiuso_il is null and fine <= now() returning discussione_id`)).rows;
      for (const { discussione_id: d } of chiusi) {
        await tx.query('update messaggio set chiusa_il = coalesce(chiusa_il, now()) where id = $1', [d]);
        await tx.query(`insert into registro (id, azione, motivo, messaggio_id, automatico) values ($1, 'ritrovo_chiuso', 'verificato_ok', $2, true)`, [nuovoId(), d]);
      }
      return { aperti: aperti.length, chiusi: chiusi.length };
    });
  }

  // ---------- Moderazione ----------

  // livello: staff (moderatore, amministratore) · team (staff + Specialista) · admin · specialista (domande e bozze IA,
  // solo lo Specialista). Sempre con secondo fattore.
  verificaStaff(account, livello = 'staff') {
    const ok = {
      staff: ruoloStaff(account), team: ruoloTeam(account), admin: account.ruolo === 'amministratore', specialista: account.ruolo === 'specialista',
    }[livello];
    if (!ok) throw errore(403, 'vietato');
    if (!account.secondo_fattore_ok) throw errore(401, 'secondo_fattore');
  }

  // Lo Psicologo vede solo i casi che un moderatore gli ha passato (§2 Psicologo 1).
  async coda(chi) {
    const soloPassati = chi?.ruolo === 'specialista';
    // Ogni voce è un messaggio della Piazza, un feedback dei genitori della Lista A o B (FB2, FB9)
    // oppure una domanda allo psicologo della Lista A (LUC-163).
    const { rows } = await this.db.query(
      `select s.id, s.messaggio_id, s.feedback_id, s.origine, s.motivo, s.motivo_ia, s.priorita, s.nota, s.creata_il, s.presa_il, s.passata_il,
              sa.nome_visibile as segnalante, pa.nome_visibile as presa_da,
              m.stato, m.discussione_id, m.argomento_id, m.titolo, m.testo, m.contenuto_forte, m.autore_id,
              m.chiusa_il, m.fissata_il, sd.nome_visibile as scritto_da_nome,
              aa.nome_visibile as autore_nome, aa.stato as autore_stato, aa.ruolo as autore_ruolo,
              f.categoria as f_categoria, f.valutazione as f_valutazione, f.testo as f_testo, f.contenuto_forte as f_forte,
              f.ricontatto as f_ricontatto, f.creato_il as f_creato, f.account_id as f_autore, fa.nome_visibile as f_autore_nome,
              s.domanda_id, d.creata_il as d_creata, d.contenuto_forte as d_forte, d.testo as d_testo,
              d.account_id as d_autore, da.nome_visibile as d_autore_nome,
              rt.id as ritrovo_id,
              extract(epoch from now() - s.creata_il)::int as secondi
       from segnalazione s
       left join messaggio m on m.id = s.messaggio_id
       left join feedback f on f.id = s.feedback_id
       left join account fa on fa.id = f.account_id
       left join domanda_psicologo d on d.id = s.domanda_id
       left join account da on da.id = d.account_id
       left join account sa on sa.id = s.segnalante_id
       left join account pa on pa.id = s.presa_da
       left join account aa on aa.id = m.autore_id
       left join account sd on sd.id = m.scritto_da
       left join ritrovo rt on rt.discussione_id = coalesce(m.discussione_id, m.id) and now() between rt.inizio and rt.fine
       where s.chiusa_il is null
         and (not $1 or coalesce(s.messaggio_id, s.feedback_id, s.domanda_id) in
              (select coalesce(messaggio_id, feedback_id, domanda_id) from segnalazione where chiusa_il is null and passata_il is not null))
       order by s.creata_il`, [soloPassati]);
    const allerte = (await this.db.query(
      `select coalesce(messaggio_id, feedback_id, domanda_id) as rif, tipo, inviata_il, confermata_il from allerta
       where coalesce(messaggio_id, feedback_id, domanda_id) in
             (select coalesce(messaggio_id, feedback_id, domanda_id) from segnalazione where chiusa_il is null)
       order by creata_il`)).rows;
    const perMessaggio = new Map();
    for (const r of rows) {
      const rif = r.messaggio_id ?? r.feedback_id ?? r.domanda_id;
      // Riferimento cancellato dal genitore (feedback o domanda): la segnalazione resta senza contenuto.
      if (!rif) continue;
      let voce = perMessaggio.get(rif);
      if (!voce) {
        voce = {
          messaggio_id: r.messaggio_id,
          priorita: r.priorita,
          dal: r.creata_il,
          minuti_trascorsi: Math.floor(r.secondi / 60),
          presa_da: r.presa_da,
          passata_psicologo: false,
          allerte: allerte.filter((a) => a.rif === rif)
            .map((a) => ({ tipo: a.tipo, inviata_il: a.inviata_il, confermata_il: a.confermata_il })),
          messaggio: r.messaggio_id ? {
            stato: r.stato, discussione_id: r.discussione_id, argomento: r.argomento_id,
            autore: r.autore_id ? { id: r.autore_id, nome: r.autore_nome, stato: r.autore_stato, etichetta: ETICHETTA[r.autore_ruolo] ?? null } : null,
            scritto_da: r.scritto_da_nome ?? null,
            chiusa: r.chiusa_il != null, fissata: r.fissata_il != null,
            contenuto_forte: r.contenuto_forte,
            // LUC-8 §5.5: i contenuti forti si aprono solo con un clic (GET /moderazione/messaggi/:id).
            titolo: r.contenuto_forte ? null : r.titolo,
            testo: r.contenuto_forte ? null : r.testo,
          } : null,
          segnalazioni: [],
        };
        if (r.feedback_id) {
          // Il feedback non è pubblico: la risposta va sempre in privato, anche con ricontatto = no (FB9).
          voce.feedback_id = r.feedback_id;
          voce.feedback = {
            categoria: r.f_categoria, valutazione: r.f_valutazione, ricontatto: r.f_ricontatto, creato_il: r.f_creato,
            autore: r.f_autore ? { id: r.f_autore, nome: r.f_autore_nome } : null,
            contenuto_forte: r.f_forte,
            testo: r.f_forte ? null : r.f_testo,
          };
        }
        if (r.domanda_id) {
          // Domanda allo psicologo della Lista A: via P0, la risposta va in privato al genitore.
          voce.domanda_id = r.domanda_id;
          voce.domanda = {
            creato_il: r.d_creata,
            autore: r.d_autore ? { id: r.d_autore, nome: r.d_autore_nome } : null,
            contenuto_forte: r.d_forte,
            testo: r.d_forte ? null : r.d_testo,
          };
        }
        // Ritrovo in corso (CO7): i messaggi "R" del ritrovo vanno in testa dopo i P0, con l'avviso a 5 minuti.
        if (r.ritrovo_id) voce.ritrovo = r.ritrovo_id;
        perMessaggio.set(rif, voce);
      }
      if (ORDINE_PRIORITA[r.priorita] < ORDINE_PRIORITA[voce.priorita]) voce.priorita = r.priorita;
      if (r.passata_il) voce.passata_psicologo = true;
      voce.segnalazioni.push({ id: r.id, origine: r.origine, motivo: r.motivo, motivo_ia: r.motivo_ia, priorita: r.priorita, nota: r.nota, segnalante: r.segnalante, creata_il: r.creata_il });
    }
    const ordine = (v) => (v.ritrovo && v.priorita === 'R' ? 0.5 : ORDINE_PRIORITA[v.priorita]);
    for (const v of perMessaggio.values()) if (v.ritrovo) v.avviso_5_minuti = v.priorita === 'R' && v.minuti_trascorsi >= 5;
    return {
      coda: [...perMessaggio.values()].sort((a, b) => ordine(a) - ordine(b) || new Date(a.dal) - new Date(b.dal)),
    };
  }

  async apriMessaggio(chi, id) {
    if (chi.ruolo === 'specialista') await this.#passatoAllPsicologo(id);
    const m = (await this.db.query(
      `select m.id, m.discussione_id, m.argomento_id, m.titolo, m.testo, m.stato, m.contenuto_forte, m.creato_il,
              m.modificato_il, m.autore_id, a.nome_visibile as autore_nome
       from messaggio m left join account a on a.id = m.autore_id where m.id = $1`, [id])).rows[0];
    if (m) return m;
    // Feedback della Lista A o B: lo aprono solo moderatori, reperibile e Psicologo, e solo se è in coda (FB9).
    const f = (await this.db.query(
      `select f.id, true as feedback, f.categoria, f.valutazione, f.testo, f.contenuto_forte, f.ricontatto, f.creato_il,
              f.account_id as autore_id, a.nome_visibile as autore_nome
       from feedback f left join account a on a.id = f.account_id
       where f.id = $1 and exists (select 1 from segnalazione s where s.feedback_id = f.id)`, [id])).rows[0];
    if (f) return f;
    // Domanda allo psicologo della Lista A: solo se è nella coda dei moderatori.
    const d = (await this.db.query(
      `select d.id, true as domanda, d.testo, d.contenuto_forte, d.creata_il as creato_il,
              d.account_id as autore_id, a.nome_visibile as autore_nome
       from domanda_psicologo d left join account a on a.id = d.account_id
       where d.id = $1 and exists (select 1 from segnalazione s where s.domanda_id = d.id)`, [id])).rows[0];
    if (!d) throw errore(404, 'non_trovato');
    return d;
  }

  async #passatoAllPsicologo(rif) {
    const { rows } = await this.db.query(
      `select 1 from segnalazione where (messaggio_id = $1 or feedback_id = $1 or domanda_id = $1) and chiusa_il is null and passata_il is not null`, [rif]);
    if (!rows.length) throw errore(403, 'vietato');
  }

  // "Prendo io" (§2 5a): ferma il controllo dei 30 minuti e vale come conferma di lettura delle allerte del messaggio.
  // L'id può essere di un messaggio o di un feedback (FB2).
  async prendiInCarico(mod, messaggioId) {
    await this.db.transazione(async (tx) => {
      await tx.query(
        `update segnalazione set presa_il = now(), presa_da = $2
         where (messaggio_id = $1 or feedback_id = $1 or domanda_id = $1) and chiusa_il is null and presa_il is null`,
        [messaggioId, mod.id]);
      await tx.query(`update allerta set confermata_il = coalesce(confermata_il, now())
                      where messaggio_id = $1 or feedback_id = $1 or domanda_id = $1`, [messaggioId]);
    });
  }

  // Il moderatore passa un caso P0 o D allo Psicologo: avviso via email senza testo, con il link alla coda.
  async passaAllPsicologo(mod, messaggioId) {
    const n = await this.db.transazione(async (tx) => {
      const { rows } = await tx.query(
        `update segnalazione set passata_il = coalesce(passata_il, now())
         where (messaggio_id = $1 or feedback_id = $1 or domanda_id = $1) and chiusa_il is null returning id`,
        [messaggioId]);
      if (!rows.length) return 0;
      await this.#registra(tx, { azione: 'passa_psicologo', motivo: 'caso_delicato', messaggioId, decisoDa: mod.id });
      return rows.length;
    });
    if (!n) throw errore(404, 'non_trovato');
    for (const a of this.config.specialisti) {
      await this.posta.invia({
        a, oggetto: t('piazza.email.psicologo.oggetto'),
        testo: t('piazza.email.psicologo.corpo', { link: `${this.config.urlCodaModeratori}#messaggio=${messaggioId}` }),
      });
    }
  }

  #validaMotivo(motivo) {
    if (!MOTIVI_REGISTRO.includes(motivo)) throw datiNonValidi();
    return motivo;
  }

  #validaLivello(livello) {
    if (livello == null) return null;
    const n = Number(livello);
    if (!Number.isInteger(n) || n < 0 || n > 5) throw datiNonValidi();
    return n;
  }

  async #registra(tx, { azione, motivo, livello = null, messaggioId = null, accountId = null, decisoDa }) {
    const id = nuovoId();
    await tx.query(
      `insert into registro (id, azione, motivo, livello, messaggio_id, account_id, deciso_da) values ($1,$2,$3,$4,$5,$6,$7)`,
      [id, azione, motivo, livello, messaggioId, accountId, decisoDa]);
    return id;
  }

  // Azioni: nascondi, ripristina, approva (messaggio in revisione → pubblicato), modifica (con nota "modificato dal moderatore").
  async azioneMessaggio(mod, id, dati) {
    const motivo = this.#validaMotivo(dati.motivo);
    const livello = this.#validaLivello(dati.livello);
    const m = (await this.db.query('select * from messaggio where id = $1', [id])).rows[0];
    if (!m || m.stato === 'cancellato') throw errore(404, 'non_trovato');
    let sql;
    let parametri = [];
    if (dati.azione === 'nascondi') sql = `update messaggio set stato = 'nascosto' where id = $1`;
    else if (dati.azione === 'ripristina' || dati.azione === 'approva') sql = `update messaggio set stato = 'pubblicato' where id = $1`;
    else if (dati.azione === 'modifica') {
      sql = `update messaggio set testo = $2, titolo = $3, modificato_da_moderatore = true, modificato_il = now(),
               stato = case when $4 then 'pubblicato' else stato end where id = $1`;
      parametri = [this.#validaTesto(dati.testo), m.discussione_id ? null : this.#validaTitolo(dati.titolo ?? m.titolo), dati.pubblica === true];
    } else throw datiNonValidi();
    const visibile = dati.azione === 'approva' || dati.azione === 'ripristina' || (dati.azione === 'modifica' && dati.pubblica === true);
    const registroId = await this.db.transazione(async (tx) => {
      await tx.query(sql, [id, ...parametri]);
      const rid = await this.#registra(tx, { azione: dati.azione, motivo, livello, messaggioId: id, accountId: m.autore_id, decisoDa: mod.id });
      // Regolamento §9.4 (LUC-207): al genitore avevamo detto "quando esce, te lo diciamo". In revisione ci va solo un
      // messaggio trattenuto all'invio, quindi in_revisione → pubblicato vuol dire che una persona del team l'ha fatto uscire.
      if (visibile && m.stato === 'in_revisione' && m.autore_id) {
        await this.#privato(tx, m.autore_id, 'uscito', t('piazza.esito.trattenuto.uscito'), mod.id, rid);
      }
      // Rimozione (livello 3): l'autore lo sa sempre e può chiedere la revisione dal suo account.
      if (dati.azione === 'nascondi' && LIVELLI_REVISIONE.includes(livello) && m.autore_id) {
        await this.#privato(tx, m.autore_id, 'rimozione', t('piazza.modello.rimozione', { motivo: t(`piazza.motivo.${motivo}`) }), mod.id, rid);
      }
      return rid;
    });
    if (visibile && m.stato !== 'pubblicato') this.eventi.emit('pubblicato', { id, discussione_id: m.discussione_id });
    return { registro_id: registroId };
  }

  async #privato(tx, destinatario, modello, testo, da, registroId = null) {
    await tx.query(
      `insert into messaggio_privato (id, destinatario_id, modello, testo, inviato_da, registro_id) values ($1,$2,$3,$4,$5,$6)`,
      [nuovoId(), destinatario, modello, testo, da, registroId]);
  }

  async chiudiSegnalazioni(mod, messaggioId, dati) {
    const esito = dati.esito;
    if (!['provvedimenti', 'nessuna_violazione'].includes(esito)) throw datiNonValidi();
    const motivo = esito === 'provvedimenti' ? this.#validaMotivo(dati.motivo ?? 'verificato_ok') : 'nessuna_violazione';
    await this.db.transazione(async (tx) => {
      const { rows } = await tx.query(
        `update segnalazione set chiusa_il = now(), esito = $2, presa_il = coalesce(presa_il, now()), presa_da = coalesce(presa_da, $3)
         where (messaggio_id = $1 or feedback_id = $1 or domanda_id = $1) and chiusa_il is null returning segnalante_id`,
        [messaggioId, esito, mod.id]);
      if (!rows.length) throw errore(404, 'non_trovato');
      // Chi ha segnalato riceve un esito generico (LUC-8 §4.3 punto 5).
      const testo = t(`piazza.modello.segnalazione.${esito}`);
      for (const id of new Set(rows.map((r) => r.segnalante_id).filter(Boolean))) {
        await tx.query(
          `insert into messaggio_privato (id, destinatario_id, modello, testo, inviato_da) values ($1, $2, 'esito_segnalazione', $3, $4)`,
          [nuovoId(), id, testo, mod.id]);
      }
      await this.#registra(tx, { azione: 'chiudi_segnalazione', motivo, messaggioId, decisoDa: mod.id });
    });
  }

  async #accountGestibile(mod, accountId) {
    const a = (await this.db.query('select * from account where id = $1', [accountId])).rows[0];
    if (!a) throw errore(404, 'non_trovato');
    if (a.id === mod.id || a.ruolo === 'team' || (ruoloTeam(a) && mod.ruolo !== 'amministratore')) throw errore(403, 'vietato');
    return a;
  }

  async messaggioPrivato(mod, accountId, dati) {
    const a = await this.#accountGestibile(mod, accountId);
    const modello = dati.modello;
    const ammessi = DATI_MODELLO[modello];
    if (!ammessi) throw datiNonValidi();
    if (ammessi.length && !ammessi.includes(dati.dato)) throw datiNonValidi();
    const testo = t(`piazza.modello.${modello}`, {
      dato: ammessi.length ? t(`piazza.modello.dato.${dati.dato}`) : '',
      link: this.config.linkPsicologia,
    });
    await this.db.transazione(async (tx) => {
      await tx.query(
        `insert into messaggio_privato (id, destinatario_id, modello, testo, inviato_da) values ($1,$2,$3,$4,$5)`,
        [nuovoId(), a.id, modello, testo, mod.id]);
      await this.#registra(tx, { azione: 'messaggio_privato', motivo: this.#validaMotivo(dati.motivo), accountId: a.id, decisoDa: mod.id });
    });
    return { testo };
  }

  async sospendi(mod, accountId, dati) {
    const a = await this.#accountGestibile(mod, accountId);
    const motivo = this.#validaMotivo(dati.motivo);
    const giorni = Number(dati.giorni ?? 7);
    if (!Number.isInteger(giorni) || giorni < 1 || giorni > 30) throw datiNonValidi();
    const fino = new Date(Date.now() + giorni * 86400000);
    const testo = t('piazza.modello.sospensione', { data: fino.toLocaleDateString('it-IT'), motivo: t(`piazza.motivo.${motivo}`) });
    await this.db.transazione(async (tx) => {
      await tx.query(`update account set stato = 'sospeso', sospeso_fino = $2 where id = $1`, [a.id, fino]);
      const rid = await this.#registra(tx, { azione: 'sospendi', motivo, livello: 4, accountId: a.id, decisoDa: mod.id });
      await this.#privato(tx, a.id, 'sospensione', testo, mod.id, rid);
    });
    // LUC-8 §3.3: la sospensione si comunica per email.
    await this.posta.invia({ a: a.email, oggetto: t('piazza.email.team.oggetto'), testo });
  }

  async escludi(mod, accountId, dati) {
    const a = await this.#accountGestibile(mod, accountId);
    const motivo = this.#validaMotivo(dati.motivo);
    await this.db.transazione(async (tx) => {
      await tx.query(`update account set stato = 'escluso', sospeso_fino = null where id = $1`, [a.id]);
      await tx.query('delete from sessione where account_id = $1', [a.id]);
      // I messaggi restano salvati come prova (LUC-8 §3.3 livello 5) ma non sono più visibili.
      await tx.query(`update messaggio set stato = 'nascosto' where autore_id = $1 and stato in ('pubblicato','in_revisione')`, [a.id]);
      const rid = await this.#registra(tx, { azione: 'escludi', motivo, livello: 5, accountId: a.id, decisoDa: mod.id });
      await this.#privato(tx, a.id, 'esclusione', t('piazza.modello.esclusione'), mod.id, rid);
    });
    await this.posta.invia({ a: a.email, oggetto: t('piazza.email.team.oggetto'), testo: t('piazza.modello.esclusione') });
  }

  async riattiva(mod, accountId, dati) {
    const a = await this.#accountGestibile(mod, accountId);
    const motivo = this.#validaMotivo(dati.motivo ?? 'revisione');
    await this.db.transazione(async (tx) => {
      await tx.query(`update account set stato = 'attivo', sospeso_fino = null where id = $1`, [a.id]);
      await this.#registra(tx, { azione: 'riattiva', motivo, accountId: a.id, decisoDa: mod.id });
    });
  }

  // §2 5c: contro lo spam, tutti i messaggi visibili o in revisione di un account spariscono in un colpo.
  async nascondiTutti(mod, accountId, dati) {
    const a = await this.#accountGestibile(mod, accountId);
    const motivo = this.#validaMotivo(dati.motivo ?? 'spam_organizzato');
    return this.db.transazione(async (tx) => {
      const { rows } = await tx.query(
        `update messaggio set stato = 'nascosto' where autore_id = $1 and stato in ('pubblicato','in_revisione') returning id`, [a.id]);
      await this.#registra(tx, { azione: 'nascondi_tutti', motivo, accountId: a.id, decisoDa: mod.id });
      return { nascosti: rows.length };
    });
  }

  // Nome visibile non adatto (regolamento §4.2): diventa "Genitore" + numero e l'autore riceve un messaggio.
  async cambiaNomeDaModeratore(mod, accountId, dati) {
    const a = await this.#accountGestibile(mod, accountId);
    const motivo = this.#validaMotivo(dati.motivo ?? 'nome_non_adatto');
    const nome = `Genitore ${1000 + Math.floor(Math.random() * 9000)}`;
    await this.db.transazione(async (tx) => {
      await tx.query('update account set nome_visibile = $2 where id = $1', [a.id, nome]);
      const rid = await this.#registra(tx, { azione: 'cambia_nome', motivo, accountId: a.id, decisoDa: mod.id });
      await this.#privato(tx, a.id, 'nome', t('piazza.modello.nome', { nome }), mod.id, rid);
    });
    return { nome };
  }

  // Lo Psicologo scrive al genitore nello stesso canale team → genitore (§2 Psicologo 1), solo sui casi passati a lui.
  async scriviDaPsicologo(chi, accountId, dati) {
    if (chi.ruolo !== 'specialista' && chi.ruolo !== 'amministratore') throw errore(403, 'vietato');
    const a = (await this.db.query('select id, ruolo from account where id = $1', [accountId])).rows[0];
    if (!a || a.ruolo !== 'genitore') throw errore(404, 'non_trovato');
    if (chi.ruolo === 'specialista') {
      const { rows } = await this.db.query(
        `select 1 from segnalazione s left join messaggio m on m.id = s.messaggio_id left join feedback f on f.id = s.feedback_id
         left join domanda_psicologo d on d.id = s.domanda_id
         where (m.autore_id = $1 or f.account_id = $1 or d.account_id = $1) and s.chiusa_il is null and s.passata_il is not null`, [a.id]);
      if (!rows.length) throw errore(403, 'vietato');
    }
    const testo = this.#validaTesto(dati.testo);
    if (testo.length > 2000) throw datiNonValidi();
    const motivo = this.#validaMotivo(dati.motivo ?? 'caso_delicato');
    await this.db.transazione(async (tx) => {
      const rid = await this.#registra(tx, { azione: 'messaggio_privato', motivo, accountId: a.id, decisoDa: chi.id });
      await this.#privato(tx, a.id, 'psicologo', testo, chi.id, rid);
    });
  }

  async #radice(id) {
    const m = (await this.db.query(
      `select id, autore_id, chiusa_il, fissata_il, stato from messaggio where id = $1 and discussione_id is null`, [id])).rows[0];
    if (!m || m.stato === 'cancellato') throw errore(404, 'non_trovato');
    return m;
  }

  // §2 5b: chiudere (si legge, non si risponde più) o riaprire una discussione.
  async chiusuraDiscussione(mod, id, dati) {
    if (typeof dati.chiusa !== 'boolean') throw datiNonValidi();
    const m = await this.#radice(id);
    const motivo = this.#validaMotivo(dati.motivo ?? (dati.chiusa ? 'toni_accesi' : 'revisione'));
    await this.db.transazione(async (tx) => {
      await tx.query(`update messaggio set chiusa_il = case when $2 then coalesce(chiusa_il, now()) end where id = $1`, [id, dati.chiusa]);
      await this.#registra(tx, { azione: dati.chiusa ? 'chiudi_discussione' : 'riapri_discussione', motivo, messaggioId: id, accountId: m.autore_id, decisoDa: mod.id });
      // La richiesta di chiusura dello Psicologo, se c'era, è fatta.
      if (dati.chiusa) {
        await tx.query(
          `update segnalazione set chiusa_il = now(), esito = 'provvedimenti', presa_da = coalesce(presa_da, $2), presa_il = coalesce(presa_il, now())
           where messaggio_id = $1 and origine = 'richiesta_chiusura' and chiusa_il is null`, [id, mod.id]);
      }
    });
  }

  // §2 5b: fissare in alto una discussione (per esempio il benvenuto negli Avvisi del Team).
  async fissaDiscussione(mod, id, dati) {
    if (typeof dati.fissata !== 'boolean') throw datiNonValidi();
    const m = await this.#radice(id);
    if (m.stato !== 'pubblicato') throw errore(409, 'non_pubblicato');
    await this.db.transazione(async (tx) => {
      await tx.query(`update messaggio set fissata_il = case when $2 then coalesce(fissata_il, now()) end where id = $1`, [id, dati.fissata]);
      await this.#registra(tx, { azione: dati.fissata ? 'fissa' : 'sgancia', motivo: 'verificato_ok', messaggioId: id, decisoDa: mod.id });
    });
  }

  // Lo Psicologo chiede la chiusura di una discussione (regolamento §5.3): entra nella coda come caso D.
  async richiediChiusura(chi, id) {
    const m = await this.#radice(id);
    if (m.chiusa_il) throw errore(409, 'gia_chiusa');
    await this.db.transazione(async (tx) => {
      const gia = await tx.query(`select 1 from segnalazione where messaggio_id = $1 and origine = 'richiesta_chiusura' and chiusa_il is null`, [id]);
      if (!gia.rows.length) await this.#segnalazioneAutomatica(tx, id, 'richiesta_chiusura', 'D');
      await this.#registra(tx, { azione: 'richiesta_chiusura', motivo: 'richiesta_psicologo', messaggioId: id, decisoDa: chi.id });
    });
  }

  // §2 5d, regolamento §8: modalità protetta (tutto in revisione) e sola lettura. Chi legge i messaggi in revisione
  // durante la modalità protetta finisce nel registro (account_id), di default chi la attiva.
  async cambiaModalita(mod, dati) {
    if (!MODALITA.includes(dati.modalita)) throw datiNonValidi();
    let lettore = null;
    if (dati.modalita !== 'normale') {
      lettore = dati.lettore ?? mod.id;
      const l = (await this.db.query('select ruolo from account where id = $1', [lettore])).rows[0];
      if (!l || !ruoloTeam(l)) throw datiNonValidi();
    }
    await this.db.transazione(async (tx) => {
      await this.#imposta(tx, 'modalita', dati.modalita);
      await this.#registra(tx, {
        azione: `modalita_${dati.modalita}`, motivo: dati.modalita === 'normale' ? 'turno_coperto' : 'turno_scoperto',
        accountId: lettore, decisoDa: mod.id,
      });
    });
    this.eventi.emit('stato');
    return this.statoPiazza();
  }

  // §2 5e: prova chiusa solo con invito, poi apertura a tutti senza migrare dati.
  async cambiaIscrizioni(admin, dati) {
    if (typeof dati.solo_invito !== 'boolean') throw datiNonValidi();
    await this.db.transazione(async (tx) => {
      await this.#imposta(tx, 'solo_invito', dati.solo_invito);
      await this.#registra(tx, {
        azione: dati.solo_invito ? 'solo_invito' : 'aperta_a_tutti', motivo: dati.solo_invito ? 'prova_chiusa' : 'apertura_a_tutti', decisoDa: admin.id,
      });
    });
    return this.statoPiazza();
  }

  // Codice di invito: si vede solo adesso, nel database resta l'hash.
  async creaInvito(admin, dati) {
    const usi = Number(dati.usi ?? 1);
    const giorni = Number(dati.giorni ?? 30);
    if (!Number.isInteger(usi) || usi < 1 || usi > 200 || !Number.isInteger(giorni) || giorni < 1 || giorni > 90) throw datiNonValidi();
    const byte = randomBytes(10);
    const grezzo = [...byte].map((b) => ALFABETO_INVITO[b % ALFABETO_INVITO.length]).join('');
    const codice = `${grezzo.slice(0, 5)}-${grezzo.slice(5)}`;
    const id = nuovoId();
    await this.db.transazione(async (tx) => {
      await tx.query(
        `insert into invito (id, codice_hash, usi_max, scade_il, creato_da) values ($1, $2, $3, now() + make_interval(days => $4), $5)`,
        [id, hashToken(normalizzaInvito(codice)), usi, giorni, admin.id]);
      await this.#registra(tx, { azione: 'invito', motivo: 'prova_chiusa', decisoDa: admin.id });
    });
    return { id, codice };
  }

  async inviti() {
    const { rows } = await this.db.query(
      `select i.id, i.usi, i.usi_max, i.scade_il, i.creato_il, a.nome_visibile as creato_da
       from invito i left join account a on a.id = i.creato_da order by i.creato_il desc limit 200`);
    return { ...(await this.statoPiazza()), inviti: rows };
  }

  // Staff che può leggere i messaggi in revisione durante la modalità protetta (scelta nel pannello).
  async staff() {
    const { rows } = await this.db.query(
      `select id, nome_visibile as nome, ruolo from account where ruolo in ('moderatore','amministratore','specialista') order by nome_visibile`);
    return { staff: rows.map((r) => ({ ...r, ruolo: RUOLO_API[r.ruolo] })) };
  }

  async revisioniInAttesa() {
    const { rows } = await this.db.query(
      `select r.id, r.quando, r.azione, r.motivo, r.livello, r.messaggio_id, r.account_id, r.deciso_da,
              d.nome_visibile as deciso_da_nome, r.revisione_chiesta_il
       from registro r left join account d on d.id = r.deciso_da
       where r.revisione_chiesta_il is not null and r.revisione_decisa_il is null order by r.revisione_chiesta_il`);
    return { revisioni: rows };
  }

  async decidiRevisione(mod, registroId, dati) {
    if (!['confermato', 'annullato'].includes(dati.esito)) throw datiNonValidi();
    const r = (await this.db.query('select * from registro where id = $1', [registroId])).rows[0];
    if (!r || !r.revisione_chiesta_il || r.revisione_decisa_il) throw errore(404, 'non_trovato');
    // LUC-8 §3.3: risponde una persona diversa da chi ha deciso.
    if (r.deciso_da === mod.id) throw errore(403, 'stessa_persona');
    await this.db.transazione(async (tx) => {
      await tx.query(
        `update registro set revisione_decisa_da = $2, revisione_esito = $3, revisione_decisa_il = now() where id = $1`,
        [registroId, mod.id, dati.esito]);
      if (dati.esito === 'annullato') {
        if (['sospendi', 'escludi'].includes(r.azione) && r.account_id) {
          await tx.query(`update account set stato = 'attivo', sospeso_fino = null where id = $1`, [r.account_id]);
        }
        if (r.azione === 'nascondi' && r.messaggio_id) {
          await tx.query(`update messaggio set stato = 'pubblicato' where id = $1 and stato = 'nascosto'`, [r.messaggio_id]);
        }
      }
      if (r.account_id) {
        await tx.query(
          `insert into messaggio_privato (id, destinatario_id, modello, testo, inviato_da) values ($1,$2,'esito_revisione',$3,$4)`,
          [nuovoId(), r.account_id, t(`piazza.modello.revisione.${dati.esito}`), mod.id]);
      }
      await this.#registra(tx, { azione: 'revisione', motivo: 'revisione', livello: r.livello, messaggioId: r.messaggio_id, accountId: r.account_id, decisoDa: mod.id });
    });
  }

  async registro({ da, a } = {}) {
    const { rows } = await this.db.query(
      `select r.id, r.quando, r.azione, r.motivo, r.livello, r.messaggio_id, r.account_id, r.automatico,
              d.nome_visibile as deciso_da, r.revisione_chiesta_il, r.revisione_esito, rd.nome_visibile as revisione_decisa_da
       from registro r left join account d on d.id = r.deciso_da left join account rd on rd.id = r.revisione_decisa_da
       where ($1::timestamptz is null or r.quando >= $1) and ($2::timestamptz is null or r.quando < $2)
       order by r.quando desc limit 500`, [da || null, a || null]);
    return { registro: rows };
  }

  // Report mensile con soli numeri (LUC-8 §4.4).
  async report(mese) {
    if (!/^\d{4}-\d{2}$/.test(String(mese))) throw datiNonValidi();
    const p = [`${mese}-01`];
    const periodo = `creata_il >= $1::date and creata_il < ($1::date + interval '1 month')`;
    const q = (sql) => this.db.query(sql, p).then((r) => r.rows);
    return {
      mese,
      segnalazioni_per_priorita: await q(`select priorita, count(*)::int as numero from segnalazione where ${periodo} group by priorita order by priorita`),
      segnalazioni_per_origine: await q(`select origine, count(*)::int as numero from segnalazione where ${periodo} group by origine order by origine`),
      segnalazioni_per_motivo: await q(`select motivo, count(*)::int as numero from segnalazione where ${periodo} and motivo is not null group by motivo order by motivo`),
      minuti_medi_presa_in_carico: await q(`select priorita, round(avg(extract(epoch from presa_il - creata_il)) / 60)::int as minuti
                                            from segnalazione where ${periodo} and presa_il is not null group by priorita order by priorita`),
      casi_p0: (await q(`select count(distinct messaggio_id)::int as n from segnalazione where ${periodo} and priorita = 'P0'`))[0].n,
      casi_delicati: (await q(`select count(distinct messaggio_id)::int as n from segnalazione where ${periodo} and priorita = 'D'`))[0].n,
      azioni: await q(`select azione, count(*)::int as numero from registro
                       where quando >= $1::date and quando < ($1::date + interval '1 month') group by azione order by azione`),
      nuovi_account: (await q(`select count(*)::int as n from account
                               where creato_il >= $1::date and creato_il < ($1::date + interval '1 month')`))[0].n,
      // Regolamento §5.2 e §8: P0 non presi entro 30 minuti e attivazioni della modalità protetta, senza colpe.
      p0_non_presi_30_minuti: (await q(`select count(*)::int as n from registro where azione = 'p0_non_preso'
                                        and quando >= $1::date and quando < ($1::date + interval '1 month')`))[0].n,
      modalita_protetta_attivata: (await q(`select count(*)::int as n from registro where azione in ('modalita_protetta','modalita_sola_lettura')
                                            and quando >= $1::date and quando < ($1::date + interval '1 month')`))[0].n,
      // §7: tempi di risposta alle richieste di colloquio (solo numeri).
      colloqui: (await q(`select count(*)::int as ricevuti, count(risposta_il)::int as con_risposta,
                            round(avg(extract(epoch from risposta_il - consenso_il)) / 60)::int as minuti_medi_risposta
                          from colloquio where consenso_il >= $1::date and consenso_il < ($1::date + interval '1 month')`))[0],
      // LUC-196: decisioni della moderazione IA (blocchi e messaggi trattenuti) per motivo, solo numeri.
      moderazione_ia: await q(`select azione, motivo, count(*)::int as numero from registro where azione in ('ia_blocca','ia_trattieni')
                               and quando >= $1::date and quando < ($1::date + interval '1 month') group by azione, motivo order by azione, motivo`),
    };
  }

  // ---------- Conservazione (§3) ----------

  async pulizia() {
    const passi = {
      log_tecnico: `delete from log_tecnico where quando < now() - interval '30 days'`,
      link_accesso: `delete from link_accesso where scade_il < now()`,
      sessione: `delete from sessione where scade_il < now()`,
      segnalazione: `delete from segnalazione where creata_il < now() - interval '12 months'`,
      registro: `delete from registro where quando < now() - interval '24 months'`,
      allerta: `delete from allerta where creata_il < now() - interval '30 days'`,
      invito: `delete from invito where scade_il < now() - interval '30 days'`,
      // §7: 30 giorni dopo la chiusura, e comunque al massimo 90 giorni.
      colloquio: `delete from colloquio where chiusa_il < now() - interval '30 days' or consenso_il < now() - interval '90 days'`,
      // §0.1: pacchetti non consegnati dopo 14 giorni; abbinamenti mai completati dopo i 10 minuti;
      // abbinamenti fermi da 90 giorni. Dopo l'abbinamento l'ora di scadenza si toglie: resta solo la data dell'ultimo uso.
      pacchetto: `delete from pacchetto where arrivato < current_date - 14`,
      legame_scaduto: `delete from legame where chiave_ricezione is null and scade_il < now()`,
      legame_fermo: `delete from legame where ultimo_uso < current_date - 90`,
      legame_ora: `update legame set scade_il = null where chiave_ricezione is not null and scade_il < now()`,
      // §2.1 feedback 12 mesi; pareri dei bambini (solo conteggi) 24 mesi; limiti delle notifiche 14 giorni.
      feedback: `delete from feedback where creato_il < now() - interval '12 months'`,
      parere: `delete from parere where settimana < current_date - interval '24 months'`,
      invio_notifica: `delete from invio_notifica where giorno < current_date - 14`,
      // PR2: candidature chiuse dopo 90 giorni; quelle mai chiuse dopo 12 mesi. L'accordo firmato si conserva fuori da qui.
      candidatura: `delete from candidatura where chiusa_il < now() - interval '90 days' or ricevuta_il < now() - interval '12 months'`,
      ritrovo: `delete from ritrovo where fine < now() - interval '12 months'`,
      // Domande allo psicologo (LUC-163): provvisorio, CONSERVAZIONE_DOMANDE_MESI (12) finché Elena non dà le regole (LUC-160).
      // Il conteggio del limite mensile serve solo per il mese in corso.
      domanda_psicologo: `delete from domanda_psicologo where creata_il < now() - make_interval(months => ${Math.trunc(this.config.conservazioneDomandeMesi ?? 12)})`,
      domanda_mese: `delete from domanda_mese where mese < date_trunc('month', now() - interval '1 month')`,
    };
    const fatto = {};
    for (const [nome, sql] of Object.entries(passi)) {
      const r = await this.db.query(sql);
      fatto[nome] = r.rowCount ?? r.affectedRows ?? 0;
    }
    return fatto;
  }
}
