// Coda delle bozze IA per lo specialista e ruolo Specialista (LUC-197, decisione D3 (a) di LUC-193).
// Regola principale: niente arriva al genitore e niente si pubblica senza l'approvazione firmata di uno specialista.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avviaAmbiente } from './aiuto.js';
import { apriDatabase } from '../src/db.js';
import { creaIa } from '../src/ia.js';
import { leggiConfig } from '../src/config.js';
import { t } from '../src/testi.js';

const ACCESE = { domandeSpecialista: true, famigliaPlus: true };
const DICEMBRE = () => new Date('2026-12-15T10:00:00Z');
const INVITO = t('piazza.domande.invito_psicologo');

async function specialista(amb, email, professione = 'psicologo', nome = 'Anna Specialista', albo = null) {
  const s = await amb.staff(email, 'specialista', nome, { professione, albo });
  await s.secondoFattore();
  return s;
}

test('risposta da bozza IA: il genitore non vede niente finché lo specialista non approva; poi legge il testo corretto con firma e trasparenza', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('bozza-gen@esempio.it', 'Genitore Bozza');
    const inviata = await g.post('/api/domande', { testo: 'Come posso aiutare mio figlio con i compiti di grammatica?' });
    assert.equal(inviata.status, 201);
    const s = await specialista(amb, 'bozza-spec@lucciola.test', 'logopedista', 'Luisa Logopedista', 'Albo dei logopedisti n. 77');

    // La bozza c'è, preparata dalla finta IA locale, accanto alla domanda nella coda dello specialista.
    const d = (await s.get('/api/specialista/domande')).body.domande.find((x) => x.id === inviata.body.id);
    assert.ok(d.bozza, 'la domanda ha la sua bozza');
    assert.equal(d.bozza.modello, 'finta-locale');
    assert.match(d.bozza.testo, /Bozza di prova della finta IA locale/);

    // Il genitore non vede la bozza: né nell'elenco né aprendo la domanda.
    const nonVisibile = async () => {
      const tutto = JSON.stringify([(await g.get('/api/domande')).body, (await g.get(`/api/domande/${d.id}`)).body]);
      assert.equal(tutto.includes('finta IA'), false);
      assert.equal(tutto.includes(d.bozza.id), false);
      const mia = (await g.get(`/api/domande/${d.id}`)).body.domanda;
      assert.deepEqual([mia.stato, mia.risposta, mia.bozza_ia], ['in_attesa', null, false]);
    };
    await nonVisibile();

    // Lo specialista la corregge: ancora niente al genitore.
    const corretta = 'Leggete insieme dieci minuti al giorno e usate schemi colorati per le regole di grammatica.';
    const m = await s.post(`/api/specialista/bozze/${d.bozza.id}`, { testo: corretta });
    assert.equal(m.status, 200);
    assert.deepEqual([m.body.bozza.stato, m.body.bozza.testo], ['da_rivedere', corretta]);
    assert.match(m.body.bozza.testo_ia, /finta IA/, 'il testo dell\'IA resta salvato com\'era');
    assert.equal((await s.post(`/api/specialista/bozze/${d.bozza.id}`, { testo: corretta, extra: 1 })).status, 422);
    assert.equal((await s.post(`/api/specialista/bozze/${d.bozza.id}`, { testo: 'a'.repeat(4001) })).status, 422);
    await nonVisibile();

    // Solo lo specialista: moderatore, amministratore e genitore non entrano nelle bozze.
    const mod = await amb.staff('bozza-mod@lucciola.test');
    await mod.secondoFattore();
    const admin = await amb.staff('bozza-admin@lucciola.test', 'amministratore', 'Responsabile');
    await admin.secondoFattore();
    for (const c of [mod, admin, g]) {
      assert.equal((await c.post(`/api/specialista/bozze/${d.bozza.id}/approva`, {})).status, 403);
      assert.equal((await c.get('/api/specialista/bozze')).status, 403);
    }
    await nonVisibile();

    // Approvata: il genitore legge il testo approvato, con firma, professione e riga di trasparenza.
    const a = await s.post(`/api/specialista/bozze/${d.bozza.id}/approva`, {});
    assert.equal(a.status, 200);
    assert.deepEqual([a.body.bozza.stato, a.body.bozza.firma_nome, a.body.bozza.firma_professione, a.body.bozza.firma_albo],
      ['approvata', 'Luisa Logopedista', 'logopedista', 'Albo dei logopedisti n. 77']);
    const letta = (await g.get(`/api/domande/${d.id}`)).body.domanda;
    assert.deepEqual([letta.stato, letta.risposta, letta.bozza_ia, letta.risposta_professione, letta.invito_psicologo],
      ['risposta', corretta, true, 'logopedista', false]);
    assert.equal(letta.risposta_firma, 'Luisa Logopedista · Albo dei logopedisti n. 77');
    assert.equal(t('piazza.bozze.trasparenza', { nome: 'Luisa', professione: t('piazza.professione.logopedista') }),
      'Bozza preparata con l\'aiuto dell\'IA, rivista e approvata da Luisa, logopedista.');

    // Una volta sola: la bozza è chiusa e la domanda esce dalla coda.
    assert.equal((await s.post(`/api/specialista/bozze/${d.bozza.id}/approva`, {})).status, 409);
    assert.equal((await s.post(`/api/specialista/bozze/${d.bozza.id}`, { testo: 'Altro' })).status, 409);
    assert.equal((await s.get('/api/specialista/domande')).body.domande.some((x) => x.id === d.id), false);
  } finally {
    await amb.chiudi();
  }
});

test('bozza rifiutata: la domanda resta in coda e il genitore non vede niente; nuova bozza o risposta a mano (senza riga di trasparenza)', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('rif-gen@esempio.it', 'Genitore Rifiuto');
    const id = (await g.post('/api/domande', { testo: 'Che cosa posso chiedere alla scuola per il PDP?' })).body.id;
    const s = await specialista(amb, 'rif-spec@lucciola.test');
    const b1 = (await s.get(`/api/specialista/domande/${id}`)).body.domanda.bozza;
    assert.equal((await s.post(`/api/specialista/bozze/${b1.id}/rifiuta`, { motivo: 'perché sì' })).status, 422);
    assert.equal((await s.post(`/api/specialista/bozze/${b1.id}/rifiuta`, { motivo: 'non_adatta' })).body.bozza.stato, 'rifiutata');
    const dopo = (await s.get(`/api/specialista/domande/${id}`)).body.domanda;
    assert.deepEqual([dopo.stato, dopo.bozza], ['in_attesa', null]);
    assert.deepEqual([(await g.get(`/api/domande/${id}`)).body.domanda.risposta], [null]);

    // Nuova bozza su richiesta; una sola aperta per domanda.
    const b2 = await s.post(`/api/specialista/domande/${id}/bozza`);
    assert.equal(b2.status, 201);
    assert.notEqual(b2.body.bozza.id, b1.id);
    assert.equal((await s.post(`/api/specialista/domande/${id}/bozza`)).body.errore, 'bozza_aperta');

    // Risposta scritta a mano: la bozza aperta si chiude, niente riga di trasparenza.
    assert.equal((await s.post(`/api/specialista/domande/${id}/risposta`, { testo: 'Potete chiedere un incontro con il team.' })).status, 204);
    assert.equal((await s.get(`/api/specialista/bozze/${b2.body.bozza.id}`)).body.bozza.motivo_rifiuto, 'superata');
    const letta = (await g.get(`/api/domande/${id}`)).body.domanda;
    assert.deepEqual([letta.risposta, letta.bozza_ia, letta.risposta_firma, letta.risposta_professione],
      ['Potete chiedere un incontro con il team.', false, 'Anna Specialista', 'psicologo']);
    assert.equal((await s.post(`/api/specialista/bozze/${b2.body.bozza.id}/approva`, {})).status, 409);
  } finally {
    await amb.chiudi();
  }
});

test('casi delicati (Lista B) e Lista A: niente bozza dell\'IA', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('del-gen@esempio.it', 'Genitore Delicato');
    const b = await g.post('/api/domande', { testo: 'Mio figlio piange ogni sera prima dei compiti. Come lo aiuto?' });
    const a = await g.post('/api/domande', { testo: 'Mio figlio dice che vuole morire.' });
    assert.equal(a.body.rischio, true);
    const s = await specialista(amb, 'del-spec@lucciola.test');
    const d = (await s.get('/api/specialista/domande')).body.domande.find((x) => x.id === b.body.id);
    assert.deepEqual([d.caso_delicato, d.bozza], [true, null]);
    assert.equal((await s.post(`/api/specialista/domande/${b.body.id}/bozza`)).body.errore, 'bozza_non_ammessa');
    assert.equal((await s.post(`/api/specialista/domande/${a.body.id}/bozza`)).status, 404);
    assert.equal((await amb.db.query('select count(*)::int as n from bozza_ia')).rows[0].n, 0);
  } finally {
    await amb.chiudi();
  }
});

test('regola di Elena: su emozioni, ansia o scuola chi non è psicologo invita a parlarne con uno psicologo', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('emo-gen@esempio.it', 'Genitore Emozioni');
    const g2 = await amb.iscrivi('emo-gen2@esempio.it', 'Genitore Ansia');
    const ansia = (await g.post('/api/domande', { testo: 'Prima delle verifiche mia figlia ha tanta ansia: come posso aiutarla?' })).body.id;
    const scuola = (await g.post('/api/domande', { testo: 'Ogni mattina non vuole andare a scuola. Cosa possiamo fare?' })).body.id;
    const emo2 = (await g2.post('/api/domande', { testo: 'Ha paura di leggere ad alta voce in classe.' })).body.id;
    const compiti = (await g2.post('/api/domande', { testo: 'Quanto tempo dedicare ai compiti di matematica?' })).body.id;
    const logo = await specialista(amb, 'emo-logo@lucciola.test', 'logopedista', 'Luca Logopedista');
    const tnpee = await specialista(amb, 'emo-tnpee@lucciola.test', 'tnpee', 'Teresa Tnpee');
    const psi = await specialista(amb, 'emo-psi@lucciola.test', 'psicologo', 'Paola Psicologa');

    const coda = (await logo.get('/api/specialista/domande')).body.domande;
    const tema = (id) => coda.find((x) => x.id === id).tema_emotivo;
    assert.deepEqual([tema(ansia), tema(scuola), tema(emo2), tema(compiti)], [true, true, true, false]);

    // Logopedista che approva la bozza: l'invito si aggiunge da solo, anche se lo specialista lo dimentica.
    const b = coda.find((x) => x.id === ansia).bozza;
    await logo.post(`/api/specialista/bozze/${b.id}/approva`, { testo: 'Provate a ripassare insieme con calma la sera prima.' });
    const r1 = (await g.get(`/api/domande/${ansia}`)).body.domanda;
    assert.equal(r1.risposta, `Provate a ripassare insieme con calma la sera prima.\n\n${INVITO}`);
    assert.equal(r1.invito_psicologo, true);
    // La bozza approvata registra il testo che il genitore legge davvero.
    assert.equal((await logo.get(`/api/specialista/bozze/${b.id}`)).body.bozza.testo, r1.risposta);

    // TNPEE con risposta a mano che contiene già l'invito: non si ripete.
    await tnpee.post(`/api/specialista/domande/${scuola}/risposta`, { testo: `Parlatene con le maestre.\n\n${INVITO}` });
    const r2 = (await g.get(`/api/domande/${scuola}`)).body.domanda;
    assert.equal(r2.risposta.split(INVITO).length, 2);
    assert.equal(r2.invito_psicologo, true);

    // Psicologo: niente invito. Tema non emotivo: niente invito.
    await psi.post(`/api/specialista/domande/${emo2}/risposta`, { testo: 'Iniziate a leggere a casa davanti a una persona sola.' });
    await logo.post(`/api/specialista/domande/${compiti}/risposta`, { testo: 'Meglio poco e spesso.' });
    const mie = (await g2.get('/api/domande')).body.domande;
    for (const id of [emo2, compiti]) {
      const x = mie.find((d) => d.id === id);
      assert.equal(x.invito_psicologo, false);
      assert.equal(x.risposta.includes(INVITO), false);
    }
  } finally {
    await amb.chiudi();
  }
});

test('IA spenta o non disponibile: la domanda arriva lo stesso, lo specialista scrive a mano; nessun fornitore configurabile', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE, ia: 'spenta' });
  try {
    const g = await amb.iscrivi('spenta-gen@esempio.it', 'Genitore Spenta');
    const r = await g.post('/api/domande', { testo: 'Come organizzo lo zaino per la scuola?' });
    assert.equal(r.status, 201);
    const s = await specialista(amb, 'spenta-spec@lucciola.test');
    assert.equal((await s.get(`/api/specialista/domande/${r.body.id}`)).body.domanda.bozza, null);
    const nuova = await s.post(`/api/specialista/domande/${r.body.id}/bozza`);
    assert.deepEqual([nuova.status, nuova.body.errore], [503, 'ia_non_disponibile']);
    assert.equal((await s.post('/api/specialista/bozze', { tipo: 'guida', argomento: 'Lo zaino' })).status, 503);
    assert.equal((await s.post(`/api/specialista/domande/${r.body.id}/risposta`, { testo: 'Una cartellina per materia.' })).status, 204);
  } finally {
    await amb.chiudi();
  }
  // Solo la finta IA locale o niente: qualsiasi altro valore ferma l'avvio (nessuna chiave, nessun fornitore).
  assert.equal(leggiConfig({}).ia, 'finta');
  assert.equal(creaIa({ ia: 'finta' }).nome, 'finta-locale');
  assert.throws(() => creaIa({ ia: 'openai' }), /nessun fornitore/);
  assert.throws(() => creaIa({ ia: 'https://api.example' }), /nessun fornitore/);
});

test('guide, articoli e notizie: bozza IA → modifica → approvazione con firma; senza approvazione non si esporta né si pubblica', async () => {
  const dati = mkdtempSync(join(tmpdir(), 'lucciola-bozze-'));
  mkdirSync(join(dati, 'guide'));
  mkdirSync(join(dati, 'notizie'));
  const amb = await avviaAmbiente({ cartellaDati: dati, adesso: () => new Date('2026-12-12T09:00:00Z') });
  try {
    const s = await specialista(amb, 'cont-spec@lucciola.test', 'npi', 'Nadia Neuropsichiatra', 'Ordine dei Medici di Roma n. 5');
    // Le bozze dei contenuti non dipendono dall'interruttore delle domande (spento qui).
    for (const c of [{ tipo: 'risposta', argomento: 'x' }, { tipo: 'guida' }, { tipo: 'guida', argomento: 'a'.repeat(301) }, { tipo: 'guida', argomento: 'x', altro: 1 }]) {
      assert.equal((await s.post('/api/specialista/bozze', c)).status, 422, JSON.stringify(c).slice(0, 40));
    }
    const guida = await s.post('/api/specialista/bozze', { tipo: 'guida', argomento: 'Il PDP alla scuola primaria' });
    const notizia = await s.post('/api/specialista/bozze', { tipo: 'notizia', argomento: 'Incontro per genitori a Roma' });
    assert.equal(guida.status, 201);
    assert.deepEqual([guida.body.bozza.stato, guida.body.bozza.modello], ['da_rivedere', 'finta-locale']);
    const id = guida.body.bozza.id;

    // Prima dell'approvazione: non si esporta.
    assert.deepEqual([(await s.get(`/api/specialista/bozze/${id}/esporta`)).status, (await s.get(`/api/specialista/bozze/${id}/esporta`)).body.errore],
      [409, 'non_approvata']);
    const el = (await s.get('/api/specialista/bozze')).body.bozze;
    assert.deepEqual(el.map((b) => b.id).sort(), [id, notizia.body.bozza.id].sort());

    const m = await s.post(`/api/specialista/bozze/${id}`, { titolo: 'Il PDP spiegato', testo: 'Il PDP è un piano.\n\nSi scrive con la scuola.' });
    assert.equal(m.body.bozza.titolo, 'Il PDP spiegato');
    const a = await s.post(`/api/specialista/bozze/${id}/approva`, {});
    assert.deepEqual([a.body.bozza.stato, a.body.bozza.firma_nome, a.body.bozza.firma_professione], ['approvata', 'Nadia Neuropsichiatra', 'npi']);
    assert.equal((await s.post(`/api/specialista/bozze/${notizia.body.bozza.id}/rifiuta`, { motivo: 'sbagliata' })).status, 200);
    assert.equal((await s.get(`/api/specialista/bozze/${notizia.body.bozza.id}/esporta`)).status, 409);

    const { file } = (await s.get(`/api/specialista/bozze/${id}/esporta`)).body;
    assert.deepEqual(file.ia, { bozza: true, modello: 'finta-locale', approvata_il: '2026-12-12',
      rivista_da: { nome: 'Nadia Neuropsichiatra', professione: 'npi', albo: 'Ordine dei Medici di Roma n. 5' } });
    assert.deepEqual(file.sezioni[0].paragrafi, ['Il PDP è un piano.', 'Si scrive con la scuola.']);

    // contenuti.js: un contenuto con "ia" esce solo con l'approvazione; senza, resta fuori.
    const base = {
      lingua: 'it', titolo: 'Il PDP spiegato', in_breve: ['Uno', 'Due', 'Tre'], sezioni: file.sezioni, a_casa: ['Leggere insieme'],
      quando_specialista: 'Se hai un dubbio, parlane con il pediatra.', fonti: [{ titolo: 'L. 170/2010' }], temi: ['scuola-pdp'],
      autore: { team: true }, rivisto_da: { nome: 'Nadia Neuropsichiatra', titolo: 'Neuropsichiatra infantile', albo: 'Ordine dei Medici di Roma n. 5', verifica: 'https://ordine.example/v' },
      pubblicata: '2026-12-12', prossima_revisione: '2027-12-01', conflitto: 'Nessuno', emotivo: false,
      registro: { linguaggio: { chi: 'Giorgio', data: '2026-12-10' }, scientifica: { chi: 'Nadia', data: '2026-12-11' }, controllo: { chi: 'Sara', data: '2026-12-11' } },
    };
    writeFileSync(join(dati, 'guide', 'approvata.it.json'), JSON.stringify({ ...base, id: 'pdp-ia-approvata', ia: file.ia }));
    writeFileSync(join(dati, 'guide', 'non-approvata.it.json'), JSON.stringify({ ...base, id: 'pdp-ia-bozza', ia: { bozza: true, modello: 'finta-locale' } }));
    writeFileSync(join(dati, 'guide', 'professione-falsa.it.json'),
      JSON.stringify({ ...base, id: 'pdp-ia-falsa', ia: { ...file.ia, rivista_da: { nome: 'Agente', professione: 'ia' } } }));
    const c = amb.client();
    assert.deepEqual((await c.get('/api/guide')).body.guide.map((x) => x.id), ['pdp-ia-approvata']);
    assert.deepEqual((await c.get('/api/guide/pdp-ia-approvata')).body.guida.ia.rivista_da.nome, 'Nadia Neuropsichiatra');
    assert.equal((await c.get('/api/guide/pdp-ia-bozza')).status, 404);
  } finally {
    await amb.chiudi();
  }
});

test('migrazione 009: lo psicologo diventa specialista (professione psicologo) senza perdere domande e risposte', async () => {
  const db = await apriDatabase('pglite://memoria');
  try {
    // Applica le migrazioni fino alla 008, come un server di prima di LUC-197.
    await db.esegui('create table schema_versione (nome text primary key, applicata_il timestamptz not null default now())');
    const cartella = new URL('../db/', import.meta.url);
    for (const nome of readdirSync(cartella).filter((f) => f.endsWith('.sql') && f < '009').sort()) {
      await db.esegui(readFileSync(new URL(nome, cartella), 'utf8'));
      await db.query('insert into schema_versione (nome) values ($1)', [nome]);
    }
    const psi = '00000000-0000-4000-8000-000000000001';
    const gen = '00000000-0000-4000-8000-000000000002';
    await db.query(`insert into account (id, email, nome_visibile, ruolo) values ($1, 'psi@x.it', 'Elena Psicologa', 'psicologo'),
                    ($2, 'gen@x.it', 'Genitore', 'genitore')`, [psi, gen]);
    await db.query(`insert into domanda_psicologo (id, account_id, testo, stato, risposta, risposta_da, risposta_il, scade_il)
                    values ('00000000-0000-4000-8000-000000000010', $2, 'Domanda vecchia', 'risposta', 'Risposta vecchia', $1, now(), now()),
                           ('00000000-0000-4000-8000-000000000011', $2, 'Domanda in attesa', 'in_attesa', null, null, null, now())`, [psi, gen]);
    const { migra } = await import('../src/db.js');
    await migra(db);
    const a = (await db.query('select ruolo, professione from account where id = $1', [psi])).rows[0];
    assert.deepEqual(a, { ruolo: 'specialista', professione: 'psicologo' });
    const ds = (await db.query('select testo, stato, risposta, risposta_firma, risposta_professione, bozza_ia from domanda_psicologo order by testo')).rows;
    assert.deepEqual(ds, [
      { testo: 'Domanda in attesa', stato: 'in_attesa', risposta: null, risposta_firma: null, risposta_professione: null, bozza_ia: false },
      { testo: 'Domanda vecchia', stato: 'risposta', risposta: 'Risposta vecchia', risposta_firma: 'Elena Psicologa', risposta_professione: 'psicologo', bozza_ia: false },
    ]);
    // Il ruolo di prima non esiste più, e uno specialista senza professione non si può creare.
    await assert.rejects(db.query(`insert into account (id, email, nome_visibile, ruolo) values (gen_random_uuid(), 'p2@x.it', 'P', 'psicologo')`));
    await assert.rejects(db.query(`insert into account (id, email, nome_visibile, ruolo) values (gen_random_uuid(), 'p3@x.it', 'P', 'specialista')`));
  } finally {
    await db.chiudi();
  }
});

test('report per la scuola e il terapista senza firma; nessun pagamento; nessuna chiave o fornitore IA nel codice', () => {
  const radice = new URL('../../', import.meta.url);
  const leggi = (f) => readFileSync(new URL(f, radice), 'utf8');
  // Il report PDF resta com'era: nessuna firma dello specialista, nessuna bozza IA (docs/report-scuola-terapista.md).
  const report = leggi('genitori/report.js');
  assert.doesNotMatch(report, /risposta_firma|bozza|piazza\.bozze|Rivisto da|specialista\/|firma_nome/i);
  // Niente pagamenti né contratti economici nelle parti nuove.
  const nuovi = ['piazza/src/bozze.js', 'piazza/src/ia.js', 'piazza/src/domande.js', 'js/specialista.js', 'specialista/index.html',
    'piazza/db/009_specialista_bozze_ia.sql'].map(leggi).join('\n');
  assert.doesNotMatch(nuovi, /pagament|prezz|tariff|fattur|stripe|paypal|abbonament|€/i);
  // Nessuna chiave e nessuna chiamata di rete nell'adattatore IA.
  const ia = leggi('piazza/src/ia.js');
  assert.doesNotMatch(ia, /fetch\(|https?:\/\/|api[_-]?key|process\.env/i);
});
