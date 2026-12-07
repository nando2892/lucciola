// §6.4 PR2, PR3, PR5: candidature dei professionisti (modulo di professionisti.html#pro-iscrizione, js/pro.js).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { avviaAmbiente } from './aiuto.js';
import { t } from '../src/testi.js';

let amb;
before(async () => { amb = await avviaAmbiente({ candidatureEmail: ['candidature@lucciola.test'] }); });
after(() => amb.chiudi());

// Lo stesso corpo che manda js/pro.js.
const CANDIDATURA = {
  nome: 'Giulia Rossi',
  professione: 'logopedista',
  albo: 'Albo dei Logopedisti, Ordine TSRM-PSTRP di Roma, n. 1234',
  regione: 'lazio',
  email: 'Giulia.Rossi@Esempio.it',
  messaggio: '',
  consensi: { informativa: t('versione.informativa.candidatura'), regole: t('versione.regole.professionisti') },
};

test('candidatura: 201, avviso al team, conferma a chi si candida, versioni dei consensi salvate', async () => {
  const prima = amb.posta.inviate.length;
  const r = await amb.client().post('/api/candidature', CANDIDATURA);
  assert.equal(r.status, 201);
  assert.deepEqual(r.body, {});
  assert.equal(r.setCookie, null);
  const nuove = amb.posta.inviate.slice(prima);
  const team = nuove.find((m) => m.a === 'candidature@lucciola.test');
  assert.ok(team, 'avviso al team');
  assert.equal(team.oggetto, t('pro.email.team.oggetto'));
  assert.match(team.testo, /#candidatura=[0-9a-f-]{36}/);
  // L'avviso al team non contiene i dati della candidatura: si leggono nel pannello.
  assert.doesNotMatch(team.testo, /Giulia|esempio\.it/i);
  const conferma = nuove.find((m) => m.a === 'giulia.rossi@esempio.it');
  assert.ok(conferma, 'conferma a chi si candida');
  assert.equal(conferma.oggetto, t('pro.email.conferma.oggetto'));
  assert.match(conferma.testo, /Gentile Giulia Rossi/);
  assert.match(conferma.testo, /Non inviateci dati di pazienti/);
  const riga = (await amb.db.query('select * from candidatura where email = $1', ['giulia.rossi@esempio.it'])).rows[0];
  assert.equal(riga.stato, 'nuova');
  assert.equal(riga.messaggio, null);
  assert.equal(riga.informativa_versione, t('versione.informativa.candidatura'));
  assert.equal(riga.regole_versione, t('versione.regole.professionisti'));
  assert.equal(riga.verifica_albo || riga.verifica_identita || riga.accordo_firmato, false);
});

test('candidatura: solo i 6 campi e i 2 consensi, mai dati di pazienti', async () => {
  const c = amb.client();
  const errore = async (corpo) => { const r = await c.post('/api/candidature', corpo); return [r.status, r.body?.errore]; };
  const n = async () => (await amb.db.query('select count(*)::int as n from candidatura')).rows[0].n;
  const prima = await n();
  // Campi in più: rifiutati, anche se innocui.
  assert.deepEqual(await errore({ ...CANDIDATURA, telefono: '3331234567' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...CANDIDATURA, paziente: 'Luca, 8 anni, dislessia' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...CANDIDATURA, citta: 'roma' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...CANDIDATURA, consensi: { ...CANDIDATURA.consensi, marketing: true } }), [422, 'dati_non_validi']);
  // Consensi mancanti o di una versione vecchia.
  assert.deepEqual(await errore({ ...CANDIDATURA, consensi: undefined }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...CANDIDATURA, consensi: { informativa: CANDIDATURA.consensi.informativa } }), [422, 'consenso_mancante']);
  assert.deepEqual(await errore({ ...CANDIDATURA, consensi: { ...CANDIDATURA.consensi, regole: true } }), [422, 'consenso_mancante']);
  assert.deepEqual(await errore({ ...CANDIDATURA, consensi: { ...CANDIDATURA.consensi, informativa: '0.1' } }), [422, 'consenso_mancante']);
  // Campi obbligatori e valori ammessi.
  for (const k of ['nome', 'professione', 'albo', 'regione', 'email']) {
    const { [k]: _, ...senza } = CANDIDATURA;
    assert.equal((await errore(senza))[0], 422, `senza ${k}`);
  }
  assert.deepEqual(await errore({ ...CANDIDATURA, professione: 'coach' }), [422, 'professione_non_ammessa']);
  assert.deepEqual(await errore({ ...CANDIDATURA, regione: 'roma' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...CANDIDATURA, email: 'non-una-email' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...CANDIDATURA, nome: 'G' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...CANDIDATURA, albo: 'x'.repeat(121) }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...CANDIDATURA, messaggio: 'x'.repeat(1001) }), [422, 'dati_non_validi']);
  // Il messaggio non porta contatti né dati di pazienti.
  assert.deepEqual(await errore({ ...CANDIDATURA, messaggio: 'Seguo un bambino, la mamma risponde al 333 123 4567' }), [422, 'messaggio_con_dati']);
  assert.deepEqual(await errore({ ...CANDIDATURA, messaggio: 'Scrivete a studio.rossi@esempio.it' }), [422, 'messaggio_con_dati']);
  assert.equal(await n(), prima, 'nessuna candidatura salvata');
});

test('candidatura: tutte le professioni del modulo sono ammesse', async () => {
  for (const professione of ['psicologo', 'logopedista', 'tnpee', 'npi']) {
    const r = await amb.client().post('/api/candidature', { ...CANDIDATURA, professione, email: `${professione}@esempio.it`, messaggio: 'Lavoro con bambini con DSA in studio.' });
    assert.equal(r.status, 201, professione);
  }
});

test('candidatura: senza X-Lucciola si rifiuta; al massimo 3 l\'ora per IP', async () => {
  assert.equal((await amb.client({ senzaIntestazione: true }).post('/api/candidature', CANDIDATURA)).status, 403);
  const c = amb.client();
  for (let i = 0; i < 3; i++) assert.equal((await c.post('/api/candidature', { ...CANDIDATURA, email: `ip${i}@esempio.it` })).status, 201);
  const r = await c.post('/api/candidature', { ...CANDIDATURA, email: 'ip3@esempio.it' });
  assert.deepEqual([r.status, r.body?.errore], [429, 'troppe_richieste']);
});

test('candidatura: senza CANDIDATURE_EMAIL il modulo è chiuso (503)', async () => {
  const chiuso = await avviaAmbiente({ candidatureEmail: [] });
  try {
    const r = await chiuso.client().post('/api/candidature', CANDIDATURA);
    assert.deepEqual([r.status, r.body?.errore], [503, 'candidature_chiuse']);
  } finally { await chiuso.chiudi(); }
});

test('PR3: la candidatura si accetta solo con Albo, identità e accordo controllati', async () => {
  const admin = await amb.staff('admin@lucciola.test', 'amministratore', 'Amministratrice');
  await admin.secondoFattore();
  const { candidature } = (await admin.get('/api/moderazione/candidature')).body;
  const id = candidature.find((x) => x.email === 'giulia.rossi@esempio.it').id;
  assert.equal(candidature[0].regole_versione, t('versione.regole.professionisti'));
  const agg = (corpo) => admin.post(`/api/moderazione/candidature/${id}`, corpo);
  assert.deepEqual((await agg({ stato: 'accettata' })).body?.errore, 'verifica_incompleta');
  assert.equal((await agg({ verifica_albo: true, verifica_identita: true })).status, 200);
  assert.deepEqual((await agg({ stato: 'accettata' })).body?.errore, 'verifica_incompleta');
  const ok = await agg({ accordo_firmato: true, stato: 'accettata' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.stato, 'accettata');
  assert.ok(ok.body.chiusa_il);
  // Un genitore o un moderatore non vede le candidature.
  const mod = await amb.staff('mod@lucciola.test');
  await mod.secondoFattore();
  assert.equal((await mod.get('/api/moderazione/candidature')).status, 403);
});
