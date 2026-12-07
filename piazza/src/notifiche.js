// Preferenze e notifiche dell'app genitori (docs/roadmap-v1.md §7.3 AG6, docs/app-genitori-community.md §3.6, §4.2-§4.4).
// Tutto spento di default. Canali: nell'app (il pallino lo calcola l'app), email settimanale (fornitore UE, dopo D1),
// web push (solo dopo il parere positivo del legale, R-16). Limiti comuni a tutti i canali: al massimo 1 notifica
// al giorno e 3 a settimana, mai tra le 21 e le 8. Testi generici, mai sul figlio o sulla salute.
// Nessuna notifica sull'attività del bambino (TU7): il server non la conosce. Mai notifiche sul dispositivo del bambino.
import { ErroreApi } from './servizio.js';
import { CITTA, REGIONI, TEMI } from './contenuti.js';
import { endpointValido } from './push.js';
import { hashToken, nuovoId, nuovoToken } from './sicurezza.js';
import { orarioItalia, oraDiNotifica } from './orario.js';
import { t } from './testi.js';

const datiNonValidi = () => new ErroreApi(422, 'dati_non_validi');
const CAMPI = ['regione_notizie', 'citta_notizie', 'canale_app', 'canale_email', 'canale_push', 'temi', 'notizie'];
const giornoPrima = (giorno, n) => new Date(Date.parse(`${giorno}T12:00:00Z`) - n * 86400_000).toISOString().slice(0, 10);

export class Notifiche {
  constructor({ db, config, posta, contenuti, push }) {
    this.db = db;
    this.config = config;
    this.posta = posta;
    this.contenuti = contenuti;
    this.push = push;
    this.adesso = config.adesso || (() => new Date());
  }

  async #preferenze(accountId) {
    const r = (await this.db.query(
      `select regione_notizie, citta_notizie, canale_app, canale_email, canale_push, temi, notizie from preferenza where account_id = $1`,
      [accountId])).rows[0];
    return r ?? { regione_notizie: null, citta_notizie: null, canale_app: false, canale_email: false, canale_push: false, temi: [], notizie: false };
  }

  // GET /api/notifiche: preferenze e stato delle push (spente finché il legale non dà l'ok).
  async leggi(account) {
    const iscrizioni = (await this.db.query('select count(*)::int as n from iscrizione_push where account_id = $1', [account.id])).rows[0].n;
    return {
      preferenze: await this.#preferenze(account.id),
      push: { disponibili: this.push.attive, chiave: this.push.pubblica, iscrizioni },
    };
  }

  // POST /api/notifiche: si mandano solo i campi da cambiare. Regione e città facoltative; città solo tra le 14
  // città metropolitane (NL1). Sono separate dalla regione della Piazza e nessun altro genitore le vede (NL2).
  async salva(account, dati) {
    if (!Object.keys(dati).length || Object.keys(dati).some((k) => !CAMPI.includes(k))) throw datiNonValidi();
    const p = { ...(await this.#preferenze(account.id)) };
    if ('regione_notizie' in dati) {
      if (dati.regione_notizie !== null && !REGIONI.includes(dati.regione_notizie)) throw datiNonValidi();
      p.regione_notizie = dati.regione_notizie;
    }
    if ('citta_notizie' in dati) {
      if (dati.citta_notizie !== null && !(dati.citta_notizie in CITTA)) throw datiNonValidi();
      p.citta_notizie = dati.citta_notizie;
    }
    if (p.citta_notizie && p.regione_notizie && CITTA[p.citta_notizie] !== p.regione_notizie) throw datiNonValidi();
    for (const k of ['canale_app', 'canale_email', 'canale_push', 'notizie']) {
      if (k in dati) {
        if (typeof dati[k] !== 'boolean') throw datiNonValidi();
        p[k] = dati[k];
      }
    }
    if ('temi' in dati) {
      if (!Array.isArray(dati.temi) || dati.temi.some((x) => !TEMI.includes(x))) throw datiNonValidi();
      p.temi = [...new Set(dati.temi)];
    }
    if (dati.canale_push === true && !this.push.attive) throw new ErroreApi(403, 'push_spente');
    await this.db.query(
      `insert into preferenza (account_id, regione_notizie, citta_notizie, canale_app, canale_email, canale_push, temi, notizie)
       values ($1,$2,$3,$4,$5,$6,$7,$8)
       on conflict (account_id) do update set regione_notizie = excluded.regione_notizie, citta_notizie = excluded.citta_notizie,
         canale_app = excluded.canale_app, canale_email = excluded.canale_email, canale_push = excluded.canale_push,
         temi = excluded.temi, notizie = excluded.notizie, cambiata_il = now()`,
      [account.id, p.regione_notizie, p.citta_notizie, p.canale_app, p.canale_email, p.canale_push, p.temi, p.notizie]);
    if (!p.canale_push) await this.db.query('delete from iscrizione_push where account_id = $1', [account.id]);
    return this.leggi(account);
  }

  // POST /api/notifiche/push: il permesso del telefono l'app lo chiede solo quando il genitore attiva le push.
  async iscriviPush(account, dati) {
    if (!this.push.attive) throw new ErroreApi(503, 'push_spente');
    if (Object.keys(dati).sort().join() !== 'endpoint,keys' || typeof dati.keys !== 'object' || !dati.keys) throw datiNonValidi();
    const { endpoint, keys } = dati;
    if (typeof endpoint !== 'string' || endpoint.length > 1000 || !endpointValido(endpoint)) throw datiNonValidi();
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(keys.p256dh ?? '') || !/^[A-Za-z0-9_-]{16,30}$/.test(keys.auth ?? '')) throw datiNonValidi();
    await this.db.transazione(async (tx) => {
      await tx.query('delete from iscrizione_push where endpoint = $1', [endpoint]);
      await tx.query('insert into iscrizione_push (id, account_id, endpoint, p256dh, auth) values ($1,$2,$3,$4,$5)',
        [nuovoId(), account.id, endpoint, keys.p256dh, keys.auth]);
    });
  }

  async togliPush(account) {
    await this.db.query('delete from iscrizione_push where account_id = $1', [account.id]);
  }

  // Link "Non mandarmi più queste email" (disattivazione in un tocco). Vale l'ultimo link ricevuto.
  async disattivaEmail(token) {
    if (typeof token !== 'string' || !token) return false;
    const { rows } = await this.db.query(
      `update preferenza set canale_email = false, disattiva_hash = null, cambiata_il = now() where disattiva_hash = $1 returning account_id`,
      [hashToken(token)]);
    return rows.length > 0;
  }

  // Limiti comuni (AG6, BL4): niente se oggi è già partita una notifica o se in 7 giorni ne sono partite 3.
  async #puo(tx, accountId, oggi) {
    const { rows } = await tx.query(
      `select count(*) filter (where giorno = $2::date)::int as oggi, count(*) filter (where giorno > $2::date - 7)::int as settimana
       from invio_notifica where account_id = $1`, [accountId, oggi]);
    return rows[0].oggi === 0 && rows[0].settimana < 3;
  }

  #novita(p, dal) {
    const temi = p.temi;
    const n = this.contenuti.novita(dal, { temi, regione: p.regione_notizie, citta: p.citta_notizie });
    return { guide: temi.length ? n.guide : [], notizie: p.notizie ? n.notizie : [] };
  }

  // Email settimanale: una volta a settimana (di default il sabato), solo se c'è qualcosa di nuovo.
  // Gira ogni ora: parte solo nel giorno scelto e nella fascia consentita.
  async settimanale() {
    if (!this.config.emailSettimanale) return { inviate: 0 };
    const adesso = this.adesso();
    const { giorno: oggi, settimana } = orarioItalia(adesso);
    if (settimana !== this.config.giornoEmailSettimanale || !oraDiNotifica(adesso)) return { inviate: 0 };
    const { rows } = await this.db.query(
      `select p.*, a.email from preferenza p join account a on a.id = p.account_id
       where p.canale_email and a.stato = 'attivo' and a.ruolo = 'genitore'
         and not exists (select 1 from invio_notifica i where i.account_id = p.account_id and i.canale = 'email' and i.giorno > $1::date - 7)`,
      [oggi]);
    let inviate = 0;
    for (const p of rows) {
      const { guide, notizie } = this.#novita(p, giornoPrima(oggi, 7));
      if (!guide.length && !notizie.length) continue;
      const token = nuovoToken();
      const ok = await this.db.transazione(async (tx) => {
        if (!(await this.#puo(tx, p.account_id, oggi))) return false;
        await tx.query(`insert into invio_notifica (account_id, canale, giorno) values ($1, 'email', $2)`, [p.account_id, oggi]);
        await tx.query('update preferenza set disattiva_hash = $2 where account_id = $1', [p.account_id, hashToken(token)]);
        return true;
      });
      if (!ok) continue;
      const elenco = [...guide.map((g) => t('notifiche.email.riga.guida', { titolo: g.titolo })),
        ...notizie.map((n) => t('notifiche.email.riga.notizia', { titolo: n.titolo }))].join('\n');
      try {
        await this.posta.invia({
          a: p.email,
          oggetto: t('notifiche.email.oggetto'),
          testo: t('notifiche.email.corpo', {
            elenco, link: `${this.config.urlSito}${this.config.percorsoAppGenitori}`,
            disattiva: `${this.config.urlSito}/api/notifiche/disattiva?token=${token}`,
          }),
        });
        inviate++;
      } catch (e) {
        console.error('[email settimanale] non partita:', e.message);
        await this.db.query(`delete from invio_notifica where account_id = $1 and canale = 'email' and giorno = $2`, [p.account_id, oggi]);
      }
    }
    return { inviate };
  }

  // Push per guide e notizie nuove: gira ogni ora, dalle 8 alle 21. Spente senza PUSH_ATTIVE (R-16).
  // "Nuovo" = uscito dopo l'ultima push ricevuta da quel genitore (o oggi, la prima volta).
  async inviaPush() {
    if (!this.push.attive) return { inviate: 0 };
    const adesso = this.adesso();
    if (!oraDiNotifica(adesso)) return { inviate: 0 };
    const { giorno: oggi } = orarioItalia(adesso);
    const { rows } = await this.db.query(
      `select p.*, (select to_char(max(giorno), 'YYYY-MM-DD') from invio_notifica i where i.account_id = p.account_id and i.canale = 'push') as ultima
       from preferenza p join account a on a.id = p.account_id
       where p.canale_push and a.stato = 'attivo' and exists (select 1 from iscrizione_push s where s.account_id = p.account_id)`);
    let inviate = 0;
    for (const p of rows) {
      const dal = p.ultima ? giornoPrima(p.ultima, -1) : oggi;
      const { guide, notizie } = this.#novita(p, dal);
      if (!guide.length && !notizie.length) continue;
      const ok = await this.db.transazione(async (tx) => {
        if (!(await this.#puo(tx, p.account_id, oggi))) return false;
        await tx.query(`insert into invio_notifica (account_id, canale, giorno) values ($1, 'push', $2)`, [p.account_id, oggi]);
        return true;
      });
      if (!ok) continue;
      const iscrizioni = (await this.db.query('select id, endpoint from iscrizione_push where account_id = $1', [p.account_id])).rows;
      for (const s of iscrizioni) {
        try {
          const stato = await this.push.invia(s.endpoint);
          if (stato === 404 || stato === 410) await this.db.query('delete from iscrizione_push where id = $1', [s.id]);
        } catch (e) {
          console.error('[push] non partita:', e.message);
        }
      }
      inviate++;
    }
    return { inviate };
  }
}
