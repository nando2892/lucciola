// Domande allo specialista (LUC-159 §A, LUC-163; prima "Domande allo psicologo", LUC-197). Extra di Lucciola Famiglia:
// domande brevi e non urgenti dei genitori, risponde per iscritto uno specialista iscritto all'Albo (psicologo,
// logopedista, TNPEE o neuropsichiatra infantile). Non è terapia né diagnosi.
// - La domanda è dell'account del genitore, mai del bambino.
// - Stesso filtro della Piazza: Lista A → via P0 dei moderatori (come i feedback), non la coda dello specialista;
//   Lista B → caso delicato nella coda dello specialista; dati identificativi → si chiede di toglierli.
// - Bozze IA (LUC-197): per le domande normali l'IA prepara una bozza di risposta (bozze.js). Il genitore non la vede mai:
//   vede solo la risposta che lo specialista approva, con la sua firma. Per i casi delicati niente bozza: scrive lo specialista.
// - Emozioni, ansia o rifiuto della scuola (tema_emotivo): se risponde un logopedista o un TNPEE, la risposta lo dice e
//   propone uno psicologo (regola 2 di docs/bozze-ia-specialista.md; psicologo e neuropsichiatra infantile rispondono per
//   intero). La frase la aggiunge il server, non si può dimenticare.
// - Al massimo DOMANDE_AL_MESE domande al mese per famiglia (2).
// - Risposta entro ORE_RISPOSTA_DOMANDE (72) ore, ORE_RISPOSTA_DELICATE (24) per la Lista B (LUC-183). Scaduta senza
//   risposta, la domanda è in ritardo: non conta più nel limite del mese e lo specialista può comunque rispondere.
//   Il ritardo si registra alla prima lettura dopo la scadenza (stato, elenco, coda, report): nessun processo a parte.
// - Per mantenere la promessa (LUC-181), controllaScadenze() ogni 10 minuti: dopo ORE_PROMEMORIA (48) ore senza risposta
//   un promemoria agli specialisti, dopo ORE_SOSTITUTO (60) la domanda passa anche al sostituto (se non c'è, alla persona
//   reperibile) e lo sa il responsabile
//   della moderazione. Le delicate nella stessa proporzione delle loro 24 ore. Email senza il testo della domanda.
// - Interruttori: DOMANDE_SPECIALISTA (spento in produzione) e FAMIGLIA_PLUS (attivo per tutti nella prova).
//   Da spenti non si inviano domande e la coda dello specialista è chiusa; leggere, cancellare e revocare il consenso
//   restano sempre possibili (diritti del genitore sui suoi dati).
import { ErroreApi } from './servizio.js';
import { nuovoId } from './sicurezza.js';
import { orarioItalia } from './orario.js';
import { t } from './testi.js';

export const MOTIVI_RIFIUTO = ['fuori_ambito', 'serve_specialista', 'serve_urgenza', 'dati_identificativi', 'ripetuta'];
const datiNonValidi = () => new ErroreApi(422, 'dati_non_validi');
const pulisci = (v) => v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
// risposta_firma e risposta_professione: chi ha risposto, copiati alla risposta. bozza_ia: riga di trasparenza.
const CAMPI_GENITORE = `d.id, d.testo, d.stato, d.risposta, d.risposta_il, coalesce(d.risposta_firma, p.nome_visibile) as risposta_da,
  d.risposta_firma, d.risposta_professione, d.bozza_ia, d.invito_psicologo, d.motivo_rifiuto,
  d.consenso_faq, d.creata_il, d.letta_il, d.scade_il, d.in_ritardo_il is not null as in_ritardo`;
const CAMPI_CODA = `d.id, d.testo, d.stato, d.caso_delicato, d.tema_emotivo, d.consenso_faq, d.creata_il, d.presa_il, p.nome_visibile as presa_da,
  d.scade_il, d.in_ritardo_il is not null as in_ritardo, d.sostituto_il is not null as al_sostituto`;
// Bozza aperta della domanda (una sola, indice bozza_ia_domanda_aperta).
const BOZZA_APERTA = `(select json_build_object('id', b.id, 'testo', b.testo, 'testo_ia', b.testo_ia, 'modello', b.modello,
  'modificata_il', b.modificata_il) from bozza_ia b where b.domanda_id = d.id and b.stato = 'da_rivedere') as bozza`;

// Emozioni, ansia, paura, rifiuto della scuola, fatti difficili (docs/bozze-ia-specialista.md §2.2). Elenco PROVVISORIO, da
// far validare a Elena: "nel dubbio vale la regola", meglio una frase in più che una in meno. Inizi di parola.
const TEMA_EMOTIVO = new RegExp('\\b(' + [
  'emozion', 'ansi[ao]', 'ansie', 'agitat', 'paur', 'panico', 'angosc', 'tristezz', 'trist[eio]', 'piang', 'pianto', 'rabbi',
  'arrabbi', 'nervos', 'umore', 'autostima', 'si sente stupid', 'incubi', 'non dorme', 'mal di pancia', 'rifiut[ao] (di andare a |la )?scuola',
  'non vuole (piu |più )?andare a scuola', 'non vuole entrare (a|in) (scuola|classe)', 'fobia scolare', 'vergogn', 'bullism', 'preso in giro',
  'prendono in giro', 'isolat', 'solo a scuola', 'stress', 'si blocca', 'mal di testa', 'preoccupa', 'diverso', 'crisi',
  'assenze', 'restare a casa', 'sta male', 'lutto', 'separazion', 'escluso', 'esclusa', 'non ce la faccio', 'senso di colpa', 'litighiamo',
  'litigi', 'liti\\b',
].join('|') + ')', 'i');
export const temaEmotivo = (testo) => TEMA_EMOTIVO.test(testo);
// Su emozioni, ansia e rifiuto della scuola rispondono per intero psicologo e neuropsichiatra infantile (regola 2).
export const FUORI_COMPETENZA_EMOTIVA = ['logopedista', 'tnpee'];

// Firma dello specialista: nome visibile, professione e albo dall'account, copiati quando la risposta o la bozza parte.
export const firmaDi = (chi) => ({ nome: chi.nome_visibile, professione: chi.professione, albo: chi.albo ?? null });
// Il mese del limite è quello dell'invio, in Italia.
const meseDi = (quando) => `${orarioItalia(new Date(quando)).giorno.slice(0, 7)}-01`;

export class Domande {
  constructor({ db, config, piazza, posta }) {
    this.db = db;
    this.config = config;
    this.piazza = piazza;
    this.posta = posta;
    this.bozze = null; // collegate da app.js (bozze.js usa a sua volta registraRisposta)
    this.adesso = config.adesso || (() => new Date());
  }

  get #accese() {
    return this.config.domandeSpecialista === true && this.config.famigliaPlus === true;
  }

  #richiediAccese() {
    if (!this.#accese) throw new ErroreApi(503, 'non_disponibile');
  }

  // Per bozze.js: approvare una bozza di risposta vale come rispondere, quindi con le stesse condizioni.
  richiediAccese() {
    this.#richiediAccese();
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

  // Domande scadute senza risposta: le segna in ritardo (una volta sola) e restituisce il posto nel limite del mese.
  async #segnaRitardi() {
    await this.db.transazione(async (tx) => {
      const { rows } = await tx.query(
        `update domanda_psicologo set in_ritardo_il = scade_il
         where stato in ('in_attesa','presa') and in_ritardo_il is null and scade_il <= $1 returning account_id, creata_il`, [this.adesso()]);
      for (const r of rows) {
        await tx.query('update domanda_mese set numero = greatest(numero - 1, 0) where account_id = $1 and mese = $2', [r.account_id, meseDi(r.creata_il)]);
      }
    });
  }

  // ---------- Genitore ----------

  // GET /api/domande/stato: serve all'app per mostrare o nascondere la funzione e il numero di domande rimaste.
  async stato(account) {
    const limite = this.config.domandeAlMese;
    if (!this.#accese) return { disponibile: false, famiglia_plus: this.config.famigliaPlus === true, limite, usate: 0, rimaste: 0, rinnovo: null };
    await this.#segnaRitardi();
    const usate = await this.#usate(account.id);
    return { disponibile: true, famiglia_plus: true, limite, usate, rimaste: Math.max(limite - usate, 0), rinnovo: this.#prossimoMese(),
      specialista: await this.#chiRisponde() };
  }

  // Chi risponde, per il riquadro "Prima di scrivere" (docs/bozze-ia-specialista.md §2.4): nome e professione solo se lo
  // specialista attivo con l'Albo è uno. Se sono di più non sappiamo chi risponderà: null, e l'app lascia la frase generica.
  async #chiRisponde() {
    const { rows } = await this.db.query(
      `select nome_visibile, professione from account where ruolo = 'specialista' and stato = 'attivo' and albo is not null limit 2`);
    return rows.length === 1 ? { nome: rows[0].nome_visibile, professione: rows[0].professione } : null;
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
    // il genitore vede subito il riquadro di urgenza e la domanda va ai moderatori (P0), non allo specialista.
    if (!esito.listaA && esito.privacy.length) throw new ErroreApi(422, 'domanda_con_dati', { dati: esito.privacy });
    const id = nuovoId();
    const limite = this.config.domandeAlMese;
    const adesso = this.adesso();
    const ore = this.config.oreRispostaDomande[esito.listaB ? 'delicata' : 'normale'];
    const scadeIl = esito.listaA ? null : new Date(adesso.getTime() + ore * 3600_000);
    await this.#segnaRitardi();
    await this.db.transazione(async (tx) => {
      if (!esito.listaA) {
        const { rows } = await tx.query(
          `insert into domanda_mese (account_id, mese, numero) values ($1, $2, 1)
           on conflict (account_id, mese) do update set numero = domanda_mese.numero + 1 where domanda_mese.numero < $3
           returning numero`, [account.id, this.#mese(), limite]);
        if (!rows.length) throw new ErroreApi(429, 'limite_domande', { limite, rinnovo: this.#prossimoMese() });
      }
      await tx.query(
        `insert into domanda_psicologo (id, account_id, testo, stato, contenuto_forte, caso_delicato, consenso_faq, consenso_faq_il,
                                        creata_il, scade_il, tema_emotivo)
         values ($1, $2, $3, $4, $5, $6, $7, case when $7 then now() end, $8, $9, $10)`,
        [id, account.id, testo, esito.listaA ? 'urgente' : 'in_attesa', esito.listaA, esito.listaB, consenso, adesso, scadeIl,
          temaEmotivo(testo)]);
      if (esito.listaA) {
        await tx.query(`insert into segnalazione (id, domanda_id, origine, priorita) values ($1, $2, 'lista_a', 'P0')`, [nuovoId(), id]);
      }
    });
    if (esito.listaA) await this.piazza.allertaDomanda(id);
    // Bozza IA solo per le domande normali. Se l'IA non risponde la domanda resta in coda e lo specialista scrive a mano.
    else if (!esito.listaB && this.bozze) await this.bozze.preparaRisposta(id, testo);
    return { id, stato: esito.listaA ? 'urgente' : 'in_attesa', rischio: esito.listaA };
  }

  async mie(account) {
    await this.#segnaRitardi();
    const { rows } = await this.db.query(
      `select ${CAMPI_GENITORE} from domanda_psicologo d left join account p on p.id = d.risposta_da
       where d.account_id = $1 order by d.creata_il desc`, [account.id]);
    return { domande: rows };
  }

  // Aprire una domanda con la risposta la segna come letta.
  async leggi(account, id) {
    await this.#segnaRitardi();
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

  // ---------- Specialista (coda come moderazione/) ----------
  // Lo specialista non vede chi ha scritto: solo il testo della domanda. Le domande della Lista A non arrivano qui.
  // Ogni domanda porta la sua bozza IA aperta, se c'è (bozza: null altrimenti).
  // Ordine: prima le domande delicate (Lista B), poi le altre per scadenza. minuti_alla_scadenza < 0 = in ritardo da tanti minuti.

  #tempi(d) {
    const adesso = this.adesso().getTime();
    return {
      ...d,
      ore_attesa: Math.floor((adesso - new Date(d.creata_il).getTime()) / 3600_000),
      minuti_alla_scadenza: d.scade_il ? Math.floor((new Date(d.scade_il).getTime() - adesso) / 60_000) : null,
    };
  }

  async coda() {
    this.#richiediAccese();
    await this.#segnaRitardi();
    const { rows } = await this.db.query(
      `select ${CAMPI_CODA}, ${BOZZA_APERTA}
       from domanda_psicologo d left join account p on p.id = d.presa_da
       where d.stato in ('in_attesa','presa') order by d.caso_delicato desc, d.scade_il, d.creata_il`);
    return { domande: rows.map((d) => this.#tempi(d)) };
  }

  async #domandaInCoda(id) {
    await this.#segnaRitardi();
    const d = (await this.db.query(
      `select ${CAMPI_CODA}, d.risposta, d.risposta_il, d.risposta_firma, d.bozza_ia, d.invito_psicologo, d.motivo_rifiuto, ${BOZZA_APERTA}
       from domanda_psicologo d left join account p on p.id = d.presa_da
       where d.id = $1 and d.stato <> 'urgente'`, [id])).rows[0];
    if (!d) throw new ErroreApi(404, 'non_trovato');
    return d;
  }

  async apri(id) {
    this.#richiediAccese();
    return { domanda: this.#tempi(await this.#domandaInCoda(id)) };
  }

  async prendi(psi, id) {
    this.#richiediAccese();
    const d = await this.#domandaInCoda(id);
    if (!['in_attesa', 'presa'].includes(d.stato)) throw new ErroreApi(409, 'domanda_chiusa');
    await this.db.query(`update domanda_psicologo set stato = 'presa', presa_da = $2, presa_il = coalesce(presa_il, $3)
                         where id = $1 and stato in ('in_attesa','presa')`, [id, psi.id, this.adesso()]);
  }

  // Corpo: {testo} (al massimo 4000 caratteri). Risposta scritta a mano, senza bozza IA: l'eventuale bozza aperta si chiude.
  // Le risposte del team non passano dal filtro, come i messaggi del team.
  // Anche una domanda in ritardo si può rispondere: resta in ritardo (conta nel report) e non torna nel limite del mese.
  async rispondi(psi, id, dati) {
    this.#richiediAccese();
    if (Object.keys(dati).join() !== 'testo' || typeof dati.testo !== 'string') throw datiNonValidi();
    await this.#domandaInCoda(id);
    await this.db.transazione(async (tx) => {
      await this.registraRisposta(tx, psi, id, dati.testo, false);
      // La bozza aperta non serve più: si cancella e nel registro conta come "riscritta" (docs/bozze-ia-specialista.md §1.6).
      const { rows } = await tx.query(`delete from bozza_ia where domanda_id = $1 and stato = 'da_rivedere' returning id`, [id]);
      if (rows.length && this.bozze) await this.bozze.registra(tx, 'risposta', 'riscritta', null);
    });
  }

  // Unico punto in cui una risposta arriva al genitore: a mano (rispondi) o approvando una bozza IA (bozze.js).
  // Firma dello specialista copiata qui. Tema emotivo e risponde un logopedista o un TNPEE → si aggiunge la frase della
  // regola 2 (genitori.app.domande.competenza), una volta sola.
  async registraRisposta(tx, chi, id, testoGrezzo, bozzaIa) {
    if (chi.ruolo !== 'specialista' || !chi.professione) throw new ErroreApi(403, 'vietato');
    // La firma è nome, professione e Albo (docs/bozze-ia-specialista.md §1.2, §3.2): senza Albo non parte niente (LUC-204).
    if (!chi.albo) throw new ErroreApi(403, 'albo_mancante');
    let testo = pulisci(String(testoGrezzo));
    const d = (await tx.query(`select tema_emotivo from domanda_psicologo where id = $1 and stato in ('in_attesa','presa')`, [id])).rows[0];
    if (!d) throw new ErroreApi(409, 'domanda_chiusa');
    const invito = d.tema_emotivo && FUORI_COMPETENZA_EMOTIVA.includes(chi.professione);
    const frase = invito ? t('genitori.app.domande.competenza', { professione: t(`piazza.professione.${chi.professione}`) }) : '';
    if (invito && !testo.includes(frase)) testo = `${testo}\n\n${frase}`;
    if (pulisci(String(testoGrezzo)).length < 1 || testo.length > 4000) throw datiNonValidi();
    const f = firmaDi(chi);
    const { rows } = await tx.query(
      `update domanda_psicologo set stato = 'risposta', risposta = $2, risposta_da = $3, risposta_il = $4,
              presa_da = coalesce(presa_da, $3), presa_il = coalesce(presa_il, $4),
              risposta_firma = $5, risposta_professione = $6, bozza_ia = $7, invito_psicologo = $8
       where id = $1 and stato in ('in_attesa','presa') returning id`,
      [id, testo, chi.id, this.adesso(), f.albo ? `${f.nome} · ${f.albo}` : f.nome, f.professione, bozzaIa, invito]);
    if (!rows.length) throw new ErroreApi(409, 'domanda_chiusa');
    return testo;
  }

  // Corpo: {motivo} da MOTIVI_RIFIUTO: solo codici, il genitore vede il testo dell'app.
  // Una domanda rifiutata non conta nel limite del mese in cui è stata inviata (se era in ritardo, il posto è già tornato).
  async rifiuta(psi, id, dati) {
    this.#richiediAccese();
    if (Object.keys(dati).join() !== 'motivo' || !MOTIVI_RIFIUTO.includes(dati.motivo)) throw datiNonValidi();
    await this.#domandaInCoda(id);
    await this.db.transazione(async (tx) => {
      const { rows } = await tx.query(
        `update domanda_psicologo set stato = 'rifiutata', motivo_rifiuto = $2, risposta_da = $3, risposta_il = $4,
                presa_da = coalesce(presa_da, $3), presa_il = coalesce(presa_il, $4)
         where id = $1 and stato in ('in_attesa','presa') returning account_id, creata_il, in_ritardo_il`, [id, dati.motivo, psi.id, this.adesso()]);
      if (!rows.length) throw new ErroreApi(409, 'domanda_chiusa');
      // Domanda rifiutata: la bozza non serve più e si cancella (§1.6).
      await tx.query(`delete from bozza_ia where domanda_id = $1 and stato = 'da_rivedere'`, [id]);
      if (rows[0].in_ritardo_il) return;
      await tx.query('update domanda_mese set numero = greatest(numero - 1, 0) where account_id = $1 and mese = $2', [rows[0].account_id, meseDi(rows[0].creata_il)]);
    });
  }

  // ---------- Promemoria e sostituto (LUC-181) ----------
  // Gira ogni 10 minuti (server.js). Ogni passo parte una sola volta per domanda: la colonna si scrive dopo l'invio,
  // quindi se l'email non parte (o mancano gli indirizzi) il controllo successivo ci riprova.
  // Soglia = invio + (scadenza - invio) × ORE_x / ORE_RISPOSTA_DOMANDE: 48 e 60 ore per le normali, 16 e 20 per le delicate.
  async controllaScadenze() {
    const partite = { promemoria: [], sostituto: [] };
    if (!this.#accese) return partite;
    const c = this.config;
    const passi = [
      ['promemoria', 'promemoria_il', c.orePromemoria, c.specialisti],
      // Senza un sostituto nominato la domanda passa alla persona reperibile (REPERIBILI_EMAIL), sempre con il responsabile.
      ['sostituto', 'sostituto_il', c.oreSostituto, [...(c.sostitutiSpecialista.length ? c.sostitutiSpecialista : c.reperibili), ...c.responsabili]],
    ];
    for (const [passo, colonna, ore, indirizzi] of passi) {
      const adesso = this.adesso();
      const { rows } = await this.db.query(
        `select id, creata_il, scade_il from domanda_psicologo
         where stato in ('in_attesa','presa') and scade_il is not null and ${colonna} is null
           and creata_il + (scade_il - creata_il) * $1::float8 <= $2 order by scade_il`,
        [ore / c.oreRispostaDomande.normale, adesso]);
      const destinatari = [...new Set(indirizzi)];
      for (const d of rows) {
        try {
          if (!destinatari.length) throw new Error('nessun indirizzo configurato');
          const valori = {
            ore: Math.floor((adesso - new Date(d.creata_il)) / 3600_000),
            resto: Math.max(Math.ceil((new Date(d.scade_il) - adesso) / 3600_000), 0),
            link: `${c.urlSito}/specialista/`,
          };
          for (const a of destinatari) {
            const chiave = passo === 'sostituto' && !c.sostitutiSpecialista.length ? 'reperibile' : passo;
            await this.posta.invia({ a, oggetto: t(`piazza.email.domanda.${chiave}.oggetto`), testo: t(`piazza.email.domanda.${chiave}.corpo`, valori) });
          }
          await this.db.query(`update domanda_psicologo set ${colonna} = $2 where id = $1 and ${colonna} is null`, [d.id, adesso]);
          partite[passo].push(d.id);
        } catch (e) {
          console.error(`[DOMANDE] ${passo} non partito: ${e.message}. Nuovo tentativo tra 10 minuti.`);
        }
      }
    }
    return partite;
  }

  // ---------- Report mensile (solo numeri, come i colloqui) ----------
  // Domande inviate nel mese, senza la Lista A (via P0, contata nelle segnalazioni). Rifiuto = risposta, per i tempi.
  // Ritardi: quanti (anche delicate a parte) e ore in più in media, fino alla risposta o fino ad adesso (docs/domande-psicologo.md §2).
  async report(mese) {
    await this.#segnaRitardi();
    const { rows } = await this.db.query(
      `select count(*)::int as ricevute, count(risposta_il)::int as con_risposta,
              round(avg(extract(epoch from risposta_il - creata_il)) / 3600)::int as ore_medie_risposta,
              count(in_ritardo_il)::int as in_ritardo,
              count(in_ritardo_il) filter (where caso_delicato)::int as in_ritardo_delicate,
              round(avg(extract(epoch from coalesce(risposta_il, $2) - scade_il)) filter (where in_ritardo_il is not null) / 3600)::int
                as ore_medie_ritardo
       from domanda_psicologo where stato <> 'urgente' and creata_il >= $1::date and creata_il < ($1::date + interval '1 month')`,
      [`${mese}-01`, this.adesso()]);
    return rows[0];
  }
}
