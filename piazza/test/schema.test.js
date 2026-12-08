// B2: il database contiene solo i campi di docs/piazza-backend.md §3 (mappa nel README).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apriDatabase, migra } from '../src/db.js';
import { schemaDiProva } from './aiuto.js';

// Ogni colonna ammessa, con la riga di §3 (o §4) che la giustifica.
const AMMESSE = {
  account: ['id', 'email', 'nome_visibile', 'regione', 'ruolo', 'stato', 'sospeso_fino', 'totp_segreto', 'creato_il',
    // LUC-197: professione e albo dello specialista, per la firma "Rivisto da"
    'professione', 'albo'],
  // v1.1 (LUC-31): solo_team = argomento "Avvisi del Team"; chiusa/fissata §2 5b; scritto_da = chi del team firma "Team Lucciola".
  consenso: ['account_id', 'tipo', 'versione', 'dato_il', 'revocato_il'],
  link_accesso: ['token_hash', 'email', 'scopo', 'iscrizione', 'scade_il'],
  sessione: ['token_hash', 'account_id', 'secondo_fattore_ok', 'scade_il'],
  argomento: ['id', 'ordine', 'solo_team'],
  messaggio: ['id', 'argomento_id', 'discussione_id', 'autore_id', 'cita_id', 'titolo', 'testo', 'stato',
    'modificato_da_moderatore', 'contenuto_forte', 'creato_il', 'modificato_il', 'chiusa_il', 'fissata_il', 'scritto_da'],
  segnalazione: ['id', 'messaggio_id', 'segnalante_id', 'origine', 'motivo', 'priorita', 'nota', 'creata_il',
    'presa_il', 'presa_da', 'chiusa_il', 'esito', 'passata_il'],
  registro: ['id', 'quando', 'azione', 'motivo', 'livello', 'messaggio_id', 'account_id', 'deciso_da', 'automatico',
    'revisione_chiesta_il', 'revisione_decisa_da', 'revisione_esito', 'revisione_decisa_il'],
  messaggio_privato: ['id', 'destinatario_id', 'modello', 'testo', 'inviato_da', 'creato_il', 'letto_il', 'registro_id'],
  allerta: ['id', 'tipo', 'messaggio_id', 'creata_il', 'inviata_il', 'tentativi', 'token_hash', 'confermata_il'],
  log_tecnico: ['ip', 'evento', 'quando'],
  schema_versione: ['nome', 'applicata_il'],
  // §2 5d-5e e Liste A/B modificabili dal pannello.
  impostazione: ['chiave', 'valore', 'cambiata_il'],
  invito: ['id', 'codice_hash', 'usi_max', 'usi', 'scade_il', 'creato_il', 'creato_da'],
  lista_filtro: ['lista', 'voce'],
  // §7 richiesta di colloquio: solo nome, email, fascia oraria, consenso; tempi di invio e risposta.
  colloquio: ['id', 'nome', 'email', 'fascia_oraria', 'informativa_versione', 'consenso_il', 'token_hash', 'inoltrata_il',
    'conferma_il', 'risposta_il', 'chiusa_il'],
  // App genitori (LUC-119). §0.1 passaggio cifrato: solo chiavi pubbliche, hash dei token, pacchetti cifrati, date.
  legame: ['pid', 'chiave_invio', 'token_invio_hash', 'codice_hash', 'chiave_ricezione', 'prova',
    'token_ricezione_hash', 'scade_il', 'ultimo_uso'],
  pacchetto: ['id', 'pid', 'contenuto', 'arrivato'],
  // §2.1 feedback dei genitori; §2.2 pareri dei bambini solo come conteggi anonimi.
  feedback: ['id', 'account_id', 'categoria', 'valutazione', 'testo', 'ricontatto', 'versione', 'sistema', 'contenuto_forte',
    'caso_delicato', 'creato_il'],
  parere: ['settimana', 'attivita', 'fascia', 'domanda', 'risposta', 'numero'],
  // §3.6, §4.2: preferenze, iscrizioni push, limiti delle notifiche (solo la data).
  preferenza: ['account_id', 'regione_notizie', 'citta_notizie', 'canale_app', 'canale_email', 'canale_push', 'temi', 'notizie',
    'disattiva_hash', 'cambiata_il'],
  iscrizione_push: ['id', 'account_id', 'endpoint', 'p256dh', 'auth', 'creata_il'],
  invio_notifica: ['account_id', 'canale', 'giorno'],
  // PR2 candidature dei professionisti; §1.3 Ritrovo.
  candidatura: ['id', 'nome', 'professione', 'albo', 'regione', 'email', 'messaggio', 'informativa_versione', 'ricevuta_il', 'stato',
    'verifica_albo', 'verifica_identita', 'accordo_firmato', 'chiusa_il', 'regole_versione'],
  ritrovo: ['id', 'discussione_id', 'inizio', 'fine', 'creato_da', 'aperto_il', 'chiuso_il'],
  // LUC-163 Domande allo psicologo: collegate all'account del genitore, mai al bambino; conteggio del limite mensile.
  domanda_psicologo: ['id', 'account_id', 'testo', 'stato', 'contenuto_forte', 'caso_delicato', 'presa_da', 'presa_il', 'risposta',
    'risposta_da', 'risposta_il', 'motivo_rifiuto', 'letta_il', 'consenso_faq', 'consenso_faq_il', 'creata_il', 'scade_il',
    'in_ritardo_il', 'promemoria_il', 'sostituto_il',
    // LUC-197: firma dello specialista, risposta da bozza IA approvata, tema emotivo e invito allo psicologo
    'tema_emotivo', 'risposta_firma', 'risposta_professione', 'bozza_ia', 'invito_psicologo'],
  // LUC-197: coda delle bozze IA. Nessun dato del genitore oltre al collegamento alla domanda.
  bozza_ia: ['id', 'tipo', 'domanda_id', 'argomento', 'titolo', 'testo_ia', 'testo', 'modello', 'stato', 'modificata_da',
    'modificata_il', 'decisa_da', 'decisa_il', 'firma_nome', 'firma_professione', 'firma_albo', 'motivo_rifiuto', 'creata_il'],
  // LUC-197: registro delle decisioni sulle bozze, solo numeri (docs/bozze-ia-specialista.md §1.6); stop dell'IA per le risposte.
  bozza_ia_registro: ['id', 'tipo', 'esito', 'spunta', 'deciso_il'],
  ia_fermo: ['ambito', 'fermata_il', 'riattivata_il', 'riattivata_da'],
  domanda_mese: ['account_id', 'mese', 'numero'],
};
AMMESSE.segnalazione.push('feedback_id');
AMMESSE.allerta.push('feedback_id', 'domanda_id');
AMMESSE.segnalazione.push('domanda_id');
AMMESSE.link_accesso.push('codice_hash', 'tentativi');
// Moderazione IA (LUC-196): solo codici, mai testo.
AMMESSE.segnalazione.push('motivo_ia');
AMMESSE.registro.push('adattatore');

test('B2: solo le tabelle e le colonne ammesse', async () => {
  const url = process.env.TEST_DATABASE_URL ? await schemaDiProva(process.env.TEST_DATABASE_URL) : 'pglite://memoria';
  const db = await apriDatabase(url);
  await migra(db);
  const { rows } = await db.query(
    `select table_name, column_name from information_schema.columns where table_schema = current_schema() order by table_name, ordinal_position`);
  const trovate = {};
  for (const r of rows) (trovate[r.table_name] ||= []).push(r.column_name);
  assert.deepEqual(Object.keys(trovate).sort(), Object.keys(AMMESSE).sort());
  for (const [tabella, colonne] of Object.entries(AMMESSE)) assert.deepEqual(trovate[tabella].sort(), [...colonne].sort(), tabella);
  // Nessun campo sul bambino, sul telefono o sull'app, sotto nessun nome.
  const vietate = /bambin|figli|eta$|^eta|scuol|classe|diagnos|foto|telefon|cellular|nascita|app_|dispositiv|cognome/;
  assert.deepEqual(rows.filter((r) => vietate.test(r.column_name)), []);
  // §0.1: per il passaggio cifrato nessuna ora, solo date (l'unica ora è la scadenza dei 10 minuti dell'abbinamento,
  // che la pulizia toglie appena l'abbinamento è fatto). Presenza (CO2): nessuna tabella.
  const tipi = (await db.query(
    `select table_name, column_name, data_type from information_schema.columns
     where table_schema = current_schema() and table_name in ('legame','pacchetto','parere','invio_notifica')`)).rows;
  assert.deepEqual(tipi.filter((r) => r.data_type.startsWith('timestamp')).map((r) => `${r.table_name}.${r.column_name}`), ['legame.scade_il']);
  assert.equal(rows.some((r) => /presenz|online|visto|ultimo_accesso/.test(r.table_name + r.column_name)), false);
  await db.chiudi();
});
