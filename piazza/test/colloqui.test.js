// §7 Richiesta di colloquio (decisione di Alessandro su LUC-28, contratto in docs/piazza-api.md).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { avviaAmbiente } from './aiuto.js';
import { t } from '../src/testi.js';

let amb;
before(async () => { amb = await avviaAmbiente(); });
after(() => amb.chiudi());

const RICHIESTA = {
  nome: 'Marta',
  email: 'Marta.Genitore@Esempio.it',
  fascia_oraria: 'pomeriggio',
  consensi: { informativa: t('versione.informativa.colloquio'), contatto: true },
};

test('colloquio: 201, inoltro al professionista, conferma al genitore, tempi registrati', async () => {
  const c = amb.client();
  const r = await c.post('/api/colloqui', RICHIESTA);
  assert.equal(r.status, 201);
  assert.deepEqual(r.body, {});
  const pro = amb.posta.inviate.find((m) => m.a === 'professionista@lucciola.test');
  assert.ok(pro, 'email al professionista');
  assert.match(pro.testo, /Marta/);
  assert.match(pro.testo, /marta\.genitore@esempio\.it/);
  assert.match(pro.testo, new RegExp(t('psi.modulo.orario.pomeriggio').replace(/[()]/g, '.')));
  assert.match(pro.testo, /\/api\/colloqui\/risposta\?token=/);
  const conferma = amb.posta.inviate.find((m) => m.a === 'marta.genitore@esempio.it');
  assert.ok(conferma, 'conferma al genitore');
  assert.doesNotMatch(conferma.testo, /token=/);
  const riga = (await amb.db.query('select * from colloquio')).rows[0];
  assert.equal(riga.email, 'marta.genitore@esempio.it');
  assert.equal(riga.fascia_oraria, 'pomeriggio');
  assert.ok(riga.inoltrata_il && riga.conferma_il);
  assert.equal(riga.risposta_il, null);
  // Nessuna sessione, nessun cookie.
  assert.equal(r.setCookie, null);

  // Il professionista apre "Ho risposto": si registra la risposta e la richiesta si chiude.
  const token = pro.testo.match(/token=([\w-]+)/)[1];
  assert.equal((await c.head(`/api/colloqui/risposta?token=${token}`)).status, 200);
  assert.equal((await amb.db.query('select risposta_il from colloquio')).rows[0].risposta_il, null); // HEAD non conta
  const v = await c.get(`/api/colloqui/risposta?token=${token}`);
  assert.equal(v.status, 303);
  assert.equal(v.headers.get('location'), '/#psicologia/risposta-registrata');
  const dopo = (await amb.db.query('select risposta_il, chiusa_il from colloquio')).rows[0];
  assert.ok(dopo.risposta_il && dopo.chiusa_il);
  assert.equal((await c.get('/api/colloqui/risposta?token=inventato')).headers.get('location'), '/#psicologia/link-non-valido');
});

test('colloquio: solo i campi decisi, nessun campo libero né dato del bambino', async () => {
  const c = amb.client();
  const errore = async (corpo) => { const r = await c.post('/api/colloqui', corpo); return [r.status, r.body?.errore]; };
  assert.deepEqual(await errore({ ...RICHIESTA, note: 'Mio figlio Luca ha la dislessia' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...RICHIESTA, eta_figlio: 8 }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...RICHIESTA, consensi: { ...RICHIESTA.consensi, art9: true } }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...RICHIESTA, consensi: { ...RICHIESTA.consensi, contatto: false } }), [422, 'consenso_mancante']);
  assert.deepEqual(await errore({ ...RICHIESTA, consensi: { ...RICHIESTA.consensi, informativa: '0.1' } }), [422, 'consenso_mancante']);
  assert.deepEqual(await errore({ ...RICHIESTA, fascia_oraria: 'notte' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...RICHIESTA, email: 'non-una-email' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...RICHIESTA, nome: 'Chiamate il 3331234567' }), [422, 'dati_non_validi']);
  assert.deepEqual(await errore({ ...RICHIESTA, nome: 'www.esempio.it' }), [422, 'dati_non_validi']);
  // Senza X-Lucciola (difesa CSRF) non passa.
  const senza = amb.client({ senzaIntestazione: true });
  assert.equal((await senza.post('/api/colloqui', RICHIESTA)).status, 403);
});

test('colloquio: al massimo 3 richieste all\'ora per IP', async () => {
  const c = amb.client();
  for (let i = 0; i < 3; i++) assert.equal((await c.post('/api/colloqui', { ...RICHIESTA, email: `limite${i}@esempio.it` })).status, 201);
  const r = await c.post('/api/colloqui', { ...RICHIESTA, email: 'limite3@esempio.it' });
  assert.equal(r.status, 429);
  assert.equal(r.body.errore, 'troppe_richieste');
  // Un altro IP può ancora scrivere.
  assert.equal((await amb.client().post('/api/colloqui', RICHIESTA)).status, 201);
});

test('colloquio: se l\'email al professionista non parte la richiesta non resta salvata', async () => {
  const invia = amb.posta.invia;
  const errori = console.error;
  amb.posta.invia = async () => { throw new Error('SMTP giù'); };
  console.error = () => {};
  try {
    const prima = (await amb.db.query('select count(*)::int n from colloquio')).rows[0].n;
    const r = await amb.client().post('/api/colloqui', RICHIESTA);
    assert.equal(r.status, 503);
    assert.equal(r.body.errore, 'invio_non_riuscito');
    assert.equal((await amb.db.query('select count(*)::int n from colloquio')).rows[0].n, prima);
  } finally {
    amb.posta.invia = invia;
    console.error = errori;
  }
});

test('colloquio: senza professionista configurato il modulo è chiuso (503)', async () => {
  const amb2 = await avviaAmbiente({ colloquiEmail: [] });
  try {
    const r = await amb2.client().post('/api/colloqui', RICHIESTA);
    assert.equal(r.status, 503);
    assert.equal(r.body.errore, 'colloqui_chiusi');
    assert.equal((await amb2.db.query('select count(*)::int n from colloquio')).rows[0].n, 0);
  } finally {
    await amb2.chiudi();
  }
});

test('colloquio: cancellazione 30 giorni dopo la chiusura (al massimo 90 giorni) e tempi nel report', async () => {
  const { db } = amb;
  await db.query('delete from colloquio');
  const riga = (n, sql = '') => db.query(
    `insert into colloquio (id, nome, email, fascia_oraria, informativa_versione, token_hash, consenso_il, risposta_il, chiusa_il)
     values (gen_random_uuid(), 'Prova', 'p${n}@esempio.it', 'sera', 'x', 'h${n}', ${sql})`);
  await riga(1, `now() - interval '40 days', now() - interval '31 days', now() - interval '31 days'`); // chiusa da più di 30 giorni
  await riga(2, `now() - interval '20 days', now() - interval '29 days', now() - interval '29 days'`); // chiusa da 29 giorni
  await riga(3, `now() - interval '91 days', null, null`); // mai chiusa, oltre 90 giorni
  await riga(4, `now() - interval '2 days', null, null`); // in attesa
  const fatto = await amb.piazza.pulizia();
  assert.equal(fatto.colloquio, 2);
  assert.deepEqual((await db.query('select email from colloquio order by email')).rows.map((r) => r.email), ['p2@esempio.it', 'p4@esempio.it']);

  await db.query('delete from colloquio');
  await riga(5, `now() - interval '2 hours', now() - interval '1 hour', now() - interval '1 hour'`);
  await riga(6, `now(), null, null`);
  const mod = await amb.staff('report-colloqui@lucciola.test');
  await mod.secondoFattore();
  const mese = new Date().toISOString().slice(0, 7);
  const r = (await mod.get(`/api/moderazione/report?mese=${mese}`)).body;
  assert.deepEqual(r.colloqui, { ricevuti: 2, con_risposta: 1, minuti_medi_risposta: 60 });
  assert.equal(/@|Prova/.test(JSON.stringify(r)), false); // solo numeri
});
