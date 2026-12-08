// Coda delle bozze IA per lo specialista (LUC-197, decisione D3 (a) di LUC-193).
// L'IA (ia.js, oggi solo la finta IA locale) prepara bozze di risposte alle Domande dei genitori, guide, articoli e notizie.
// Lo specialista le apre, le modifica, le approva con la sua firma ("Rivisto da …") o le rifiuta.
// Regola: NIENTE arriva al genitore e niente si pubblica senza approvazione.
// - risposta: il genitore legge solo domanda_psicologo.risposta, scritta da Domande.registraRisposta al momento
//   dell'approvazione. Prima di allora la bozza esiste solo qui.
// - guida, articolo, notizia: si pubblicano dai file di dati/ (contenuti.js). Il file si esporta solo da una bozza approvata,
//   e contenuti.js scarta un contenuto con "ia" senza approvazione.
// Lo specialista non vede chi ha scritto la domanda: come nella coda delle domande.
import { ErroreApi } from './servizio.js';
import { nuovoId } from './sicurezza.js';
import { ErroreIa, TIPI_BOZZA } from './ia.js';
import { firmaDi } from './domande.js';

export const MOTIVI_RIFIUTO_BOZZA = ['sbagliata', 'non_adatta', 'da_riscrivere', 'altro'];
const TIPI_CONTENUTO = TIPI_BOZZA.filter((x) => x !== 'risposta');
const datiNonValidi = () => new ErroreApi(422, 'dati_non_validi');
const pulisci = (v) => v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
const CAMPI = `b.id, b.tipo, b.domanda_id, b.argomento, b.titolo, b.testo, b.testo_ia, b.modello, b.stato, b.modificata_il,
  b.decisa_il, b.firma_nome, b.firma_professione, b.firma_albo, b.motivo_rifiuto, b.creata_il`;

function campiAmmessi(dati, ammessi) {
  if (!dati || typeof dati !== 'object' || Object.keys(dati).some((k) => !ammessi.includes(k))) throw datiNonValidi();
}

function testoValido(v, max) {
  if (typeof v !== 'string') throw datiNonValidi();
  const x = pulisci(v);
  if (x.length < 1 || x.length > max) throw datiNonValidi();
  return x;
}

export class Bozze {
  constructor({ db, config, ia, domande }) {
    this.db = db;
    this.config = config;
    this.ia = ia;
    this.domande = domande;
    this.adesso = config.adesso || (() => new Date());
  }

  // Chiamata da Domande.invia. Non fa mai fallire l'invio: se l'IA non risponde, niente bozza (si scrive a mano).
  async preparaRisposta(domandaId, testo) {
    try {
      const b = await this.ia.bozza({ tipo: 'risposta', testo });
      const x = testoValido(b.testo, 4000);
      await this.db.query(
        `insert into bozza_ia (id, tipo, domanda_id, testo_ia, testo, modello, creata_il) values ($1, 'risposta', $2, $3, $3, $4, $5)
         on conflict do nothing`, [nuovoId(), domandaId, x, this.ia.nome, this.adesso()]);
      return true;
    } catch (e) {
      console.error(`[IA] bozza non preparata: ${e.message}. La domanda resta in coda per la risposta a mano.`);
      return false;
    }
  }

  // POST /api/specialista/domande/:id/bozza: nuova bozza quando non c'è (IA non disponibile all'invio, bozza rifiutata).
  async nuovaRisposta(id) {
    const d = (await this.db.query(
      `select testo, caso_delicato from domanda_psicologo where id = $1 and stato in ('in_attesa','presa')`, [id])).rows[0];
    if (!d) throw new ErroreApi(404, 'non_trovato');
    if (d.caso_delicato) throw new ErroreApi(409, 'bozza_non_ammessa');
    const aperta = await this.db.query(`select 1 from bozza_ia where domanda_id = $1 and stato = 'da_rivedere'`, [id]);
    if (aperta.rows.length) throw new ErroreApi(409, 'bozza_aperta');
    if (!(await this.preparaRisposta(id, d.testo))) throw new ErroreApi(503, 'ia_non_disponibile');
    return this.#una((await this.db.query(`select id from bozza_ia where domanda_id = $1 and stato = 'da_rivedere'`, [id])).rows[0].id);
  }

  // POST /api/specialista/bozze {tipo: guida|articolo|notizia, argomento}: chiede all'IA una bozza di contenuto.
  async crea(dati) {
    campiAmmessi(dati, ['tipo', 'argomento']);
    if (!TIPI_CONTENUTO.includes(dati.tipo)) throw datiNonValidi();
    const argomento = testoValido(dati.argomento, 300);
    let b;
    try {
      b = await this.ia.bozza({ tipo: dati.tipo, testo: argomento });
    } catch (e) {
      if (e instanceof ErroreIa) throw new ErroreApi(503, 'ia_non_disponibile');
      throw e;
    }
    const id = nuovoId();
    await this.db.query(
      `insert into bozza_ia (id, tipo, argomento, titolo, testo_ia, testo, modello, creata_il) values ($1, $2, $3, $4, $5, $5, $6, $7)`,
      [id, dati.tipo, argomento, testoValido(b.titolo, 200), testoValido(b.testo, 20000), this.ia.nome, this.adesso()]);
    return this.#una(id);
  }

  // GET /api/specialista/bozze: guide, articoli e notizie da rivedere, poi le ultime 50 decise.
  // Le bozze delle risposte stanno nella coda delle domande, accanto alla domanda.
  async elenco() {
    const { rows } = await this.db.query(
      `(select ${CAMPI} from bozza_ia b where b.tipo <> 'risposta' and b.stato = 'da_rivedere' order by b.creata_il)
       union all
       (select ${CAMPI} from bozza_ia b where b.tipo <> 'risposta' and b.stato <> 'da_rivedere' order by b.decisa_il desc limit 50)`);
    return { bozze: rows };
  }

  async #una(id, db = this.db) {
    const b = (await db.query(`select ${CAMPI} from bozza_ia b where b.id = $1`, [id])).rows[0];
    if (!b) throw new ErroreApi(404, 'non_trovato');
    return { bozza: b };
  }

  async apri(id) {
    return this.#una(id);
  }

  // PUT /api/specialista/bozze/:id {testo, titolo?}: lo specialista corregge. La bozza resta da rivedere.
  async modifica(chi, id, dati) {
    const b = await this.#aperta(id);
    const { testo, titolo } = this.#valida(b, dati);
    await this.db.query(
      `update bozza_ia set testo = $2, titolo = coalesce($3, titolo), modificata_da = $4, modificata_il = $5
       where id = $1 and stato = 'da_rivedere'`, [id, testo, titolo, chi.id, this.adesso()]);
    return this.#una(id);
  }

  // POST /api/specialista/bozze/:id/approva {testo?, titolo?}: approva la versione che lo specialista vede (con le ultime
  // correzioni, se le manda insieme). Firma "Rivisto da" con nome, professione e albo dello specialista.
  // Per una risposta, solo qui (e con la risposta a mano) il testo arriva al genitore.
  async approva(chi, id, dati = {}) {
    if (!chi.professione) throw new ErroreApi(403, 'vietato');
    const b = await this.#aperta(id);
    const nuovo = Object.keys(dati).length ? this.#valida(b, dati) : { testo: null, titolo: null };
    const f = firmaDi(chi);
    const adesso = this.adesso();
    await this.db.transazione(async (tx) => {
      const { rows } = await tx.query(
        `update bozza_ia set testo = coalesce($2, testo), titolo = coalesce($3, titolo),
                modificata_da = case when $2::text is not null then $4 else modificata_da end,
                modificata_il = case when $2::text is not null then $5 else modificata_il end,
                stato = 'approvata', decisa_da = $4, decisa_il = $5, firma_nome = $6, firma_professione = $7, firma_albo = $8
         where id = $1 and stato = 'da_rivedere' returning tipo, domanda_id, testo`,
        [id, nuovo.testo, nuovo.titolo, chi.id, adesso, f.nome, f.professione, f.albo]);
      if (!rows.length) throw new ErroreApi(409, 'bozza_chiusa');
      if (rows[0].tipo === 'risposta') {
        if (!this.domande) throw new ErroreApi(503, 'non_disponibile');
        await this.domande.richiediAccese();
        const finale = await this.domande.registraRisposta(tx, chi, rows[0].domanda_id, rows[0].testo, true);
        // Il testo approvato è quello che legge il genitore, invito allo psicologo compreso.
        await tx.query('update bozza_ia set testo = $2 where id = $1', [id, finale]);
      }
    });
    return this.#una(id);
  }

  // POST /api/specialista/bozze/:id/rifiuta {motivo}: la bozza non esce. Per una risposta la domanda resta in coda.
  async rifiuta(chi, id, dati) {
    campiAmmessi(dati, ['motivo']);
    if (!MOTIVI_RIFIUTO_BOZZA.includes(dati.motivo)) throw datiNonValidi();
    await this.#aperta(id);
    const { rows } = await this.db.query(
      `update bozza_ia set stato = 'rifiutata', motivo_rifiuto = $2, decisa_da = $3, decisa_il = $4
       where id = $1 and stato = 'da_rivedere' returning id`, [id, dati.motivo, chi.id, this.adesso()]);
    if (!rows.length) throw new ErroreApi(409, 'bozza_chiusa');
    return this.#una(id);
  }

  // GET /api/specialista/bozze/:id/esporta: il file JSON per dati/guide o dati/notizie, SOLO da una bozza approvata.
  // Il file è un punto di partenza: il registro editoriale, le fonti e le date (BL1, BL3, NL3) si completano prima di
  // pubblicarlo, altrimenti contenuti.js lo scarta. Il campo "ia" porta la firma per la riga di trasparenza.
  async esporta(id) {
    const { bozza: b } = await this.#una(id);
    if (b.tipo === 'risposta') throw new ErroreApi(404, 'non_trovato');
    if (b.stato !== 'approvata') throw new ErroreApi(409, 'non_approvata');
    const ia = {
      bozza: true, modello: b.modello, approvata_il: new Date(b.decisa_il).toISOString().slice(0, 10),
      rivista_da: { nome: b.firma_nome, professione: b.firma_professione, albo: b.firma_albo },
    };
    const paragrafi = b.testo.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    if (b.tipo === 'notizia') return { file: { id: null, lingua: 'it', titolo: b.titolo, testo: b.testo, ia } };
    return {
      file: {
        id: null, lingua: 'it', formato: b.tipo, titolo: b.titolo, in_breve: [], sezioni: [{ titolo: b.titolo, paragrafi }],
        a_casa: [], quando_specialista: null, fonti: [], temi: [],
        rivisto_da: { nome: b.firma_nome, titolo: b.firma_professione, albo: b.firma_albo, verifica: null },
        ia,
      },
    };
  }

  async #aperta(id) {
    const { bozza: b } = await this.#una(id);
    if (b.stato !== 'da_rivedere') throw new ErroreApi(409, 'bozza_chiusa');
    return b;
  }

  #valida(b, dati) {
    campiAmmessi(dati, b.tipo === 'risposta' ? ['testo'] : ['testo', 'titolo']);
    return {
      testo: testoValido(dati.testo, b.tipo === 'risposta' ? 4000 : 20000),
      titolo: dati.titolo == null ? null : testoValido(dati.titolo, 200),
    };
  }
}
