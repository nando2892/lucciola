// Coda delle bozze IA per lo specialista e ruolo Specialista (LUC-197, decisione D3 (a) di LUC-193).
// Regola principale: niente arriva al genitore e niente si pubblica senza l'approvazione firmata di uno specialista.
// Regole di Elena: docs/bozze-ia-specialista.md (LUC-194).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { avviaAmbiente } from './aiuto.js';
import { apriDatabase } from '../src/db.js';
import { creaIa } from '../src/ia.js';
import { SPUNTE, esitoDi } from '../src/bozze.js';
import { leggiConfig } from '../src/config.js';
import { t } from '../src/testi.js';

const ACCESE = { domandeSpecialista: true, famigliaPlus: true };
const DICEMBRE = () => new Date('2026-12-15T10:00:00Z');
// Le 8 spunte di docs/bozze-ia-specialista.md §1.3: senza tutte non si approva.
const CONTROLLI = { controlli: SPUNTE };
const competenza = (p) => t('genitori.app.domande.competenza', { professione: t(`piazza.professione.${p}`) });

async function specialista(amb, email, professione = 'psicologo', nome = 'Anna Specialista', albo = 'Albo Lazio n. 1') {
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
      assert.equal((await c.post(`/api/specialista/bozze/${d.bozza.id}/approva`, CONTROLLI)).status, 403);
      assert.equal((await c.get('/api/specialista/bozze')).status, 403);
    }
    await nonVisibile();

    // Le 8 spunte: senza tutte (o con una inventata) non si approva e il genitore non vede niente.
    for (const c of [{}, { controlli: SPUNTE.slice(1) }, { controlli: [...SPUNTE.slice(1), 'altro'] }, { controlli: 'tutte' }]) {
      const no = await s.post(`/api/specialista/bozze/${d.bozza.id}/approva`, c);
      assert.deepEqual([no.status, no.body.errore], [422, 'controlli_mancanti'], JSON.stringify(c).slice(0, 60));
    }
    await nonVisibile();

    // Approvata: il genitore legge il testo approvato, con firma, professione e riga di trasparenza.
    const a = await s.post(`/api/specialista/bozze/${d.bozza.id}/approva`, CONTROLLI);
    assert.equal(a.status, 200);
    assert.deepEqual(a.body, { bozza: null, esito: 'riscritta' });
    const letta = (await g.get(`/api/domande/${d.id}`)).body.domanda;
    assert.deepEqual([letta.stato, letta.risposta, letta.bozza_ia, letta.risposta_professione, letta.invito_psicologo],
      ['risposta', corretta, true, 'logopedista', false]);
    assert.equal(letta.risposta_firma, 'Luisa Logopedista · Albo dei logopedisti n. 77');
    assert.equal(t('trasparenza.ia.firma', { firma: 'Luisa Logopedista, logopedista, Albo dei logopedisti n. 77' }),
      'Scritto con l\'aiuto dell\'IA. Letto, corretto e approvato da Luisa Logopedista, logopedista, Albo dei logopedisti n. 77.');

    // §1.6: dopo la decisione la bozza della risposta si cancella; resta solo il registro, senza testo.
    assert.equal((await s.get(`/api/specialista/bozze/${d.bozza.id}`)).status, 404);
    assert.equal((await amb.db.query('select count(*)::int as n from bozza_ia')).rows[0].n, 0);
    assert.deepEqual((await amb.db.query('select tipo, esito, spunta from bozza_ia_registro')).rows, [{ tipo: 'risposta', esito: 'riscritta', spunta: null }]);
    // Una volta sola: la bozza non c'è più e la domanda esce dalla coda.
    assert.equal((await s.post(`/api/specialista/bozze/${d.bozza.id}/approva`, CONTROLLI)).status, 404);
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
    assert.deepEqual((await s.post(`/api/specialista/bozze/${b1.id}/rifiuta`, { motivo: 'tono' })).body, { bozza: null, esito: 'rifiutata' });
    assert.equal((await s.get(`/api/specialista/bozze/${b1.id}`)).status, 404);
    const dopo = (await s.get(`/api/specialista/domande/${id}`)).body.domanda;
    assert.deepEqual([dopo.stato, dopo.bozza], ['in_attesa', null]);
    assert.deepEqual([(await g.get(`/api/domande/${id}`)).body.domanda.risposta], [null]);

    // Nuova bozza su richiesta; una sola aperta per domanda.
    const b2 = await s.post(`/api/specialista/domande/${id}/bozza`);
    assert.equal(b2.status, 201);
    assert.notEqual(b2.body.bozza.id, b1.id);
    assert.equal((await s.post(`/api/specialista/domande/${id}/bozza`)).body.errore, 'bozza_aperta');

    // Risposta scritta a mano: la bozza aperta si cancella (nel registro: riscritta), niente riga di trasparenza.
    assert.equal((await s.post(`/api/specialista/domande/${id}/risposta`, { testo: 'Potete chiedere un incontro con il team.' })).status, 204);
    assert.equal((await s.get(`/api/specialista/bozze/${b2.body.bozza.id}`)).status, 404);
    assert.deepEqual((await amb.db.query('select esito, spunta from bozza_ia_registro order by deciso_il, esito')).rows,
      [{ esito: 'rifiutata', spunta: 'tono' }, { esito: 'riscritta', spunta: null }]);
    const letta = (await g.get(`/api/domande/${id}`)).body.domanda;
    assert.deepEqual([letta.risposta, letta.bozza_ia, letta.risposta_firma, letta.risposta_professione],
      ['Potete chiedere un incontro con il team.', false, 'Anna Specialista · Albo Lazio n. 1', 'psicologo']);
    assert.equal((await s.post(`/api/specialista/bozze/${b2.body.bozza.id}/approva`, CONTROLLI)).status, 404);
    // Rifiuto per il tono: l'IA non si ferma (si ferma solo per promesse o sicurezza).
    assert.equal((await s.get('/api/specialista/bozze')).body.ia_ferma_risposte, false);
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

test('regola 2 di Elena: su emozioni, ansia o scuola logopedista e TNPEE propongono uno psicologo; psicologo e NPI rispondono per intero', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('emo-gen@esempio.it', 'Genitore Emozioni');
    const g2 = await amb.iscrivi('emo-gen2@esempio.it', 'Genitore Ansia');
    const g3 = await amb.iscrivi('emo-gen3@esempio.it', 'Genitore Npi');
    const ansia = (await g.post('/api/domande', { testo: 'Prima delle verifiche mia figlia ha tanta ansia: come posso aiutarla?' })).body.id;
    const scuola = (await g.post('/api/domande', { testo: 'Ogni mattina non vuole andare a scuola. Cosa possiamo fare?' })).body.id;
    const emo2 = (await g2.post('/api/domande', { testo: 'Ha paura di leggere ad alta voce in classe.' })).body.id;
    const compiti = (await g2.post('/api/domande', { testo: 'Quanto tempo dedicare ai compiti di matematica?' })).body.id;
    const npiDom = (await g3.post('/api/domande', { testo: 'Il lunedì ha mal di pancia e chiede di restare a casa.' })).body.id;
    const logo = await specialista(amb, 'emo-logo@lucciola.test', 'logopedista', 'Luca Logopedista');
    const tnpee = await specialista(amb, 'emo-tnpee@lucciola.test', 'tnpee', 'Teresa Tnpee');
    const psi = await specialista(amb, 'emo-psi@lucciola.test', 'psicologo', 'Paola Psicologa');
    const npi = await specialista(amb, 'emo-npi@lucciola.test', 'npi', 'Nino Npi');

    const coda = (await logo.get('/api/specialista/domande')).body.domande;
    const tema = (id) => coda.find((x) => x.id === id).tema_emotivo;
    assert.deepEqual([tema(ansia), tema(scuola), tema(emo2), tema(compiti), tema(npiDom)], [true, true, true, false, true]);

    // Logopedista che approva la bozza: la frase si aggiunge da sola, anche se lo specialista la dimentica.
    const b = coda.find((x) => x.id === ansia).bozza;
    await logo.post(`/api/specialista/bozze/${b.id}/approva`, { testo: 'Provate a ripassare insieme con calma la sera prima.', ...CONTROLLI });
    const r1 = (await g.get(`/api/domande/${ansia}`)).body.domanda;
    assert.equal(r1.risposta, `Provate a ripassare insieme con calma la sera prima.\n\n${competenza('logopedista')}`);
    assert.match(r1.risposta, /Sono logopedista\. .*uno psicologo\. Puoi chiedere al pediatra, alla neuropsichiatria infantile \(NPIA\)/);
    assert.equal(r1.invito_psicologo, true);

    // TNPEE con risposta a mano che contiene già la frase: non si ripete.
    await tnpee.post(`/api/specialista/domande/${scuola}/risposta`, { testo: `Parlatene con le maestre.\n\n${competenza('tnpee')}` });
    const r2 = (await g.get(`/api/domande/${scuola}`)).body.domanda;
    assert.equal(r2.risposta.split(competenza('tnpee')).length, 2);
    assert.equal(r2.invito_psicologo, true);

    // Psicologo e neuropsichiatra infantile: niente frase. Tema non emotivo: niente frase.
    await psi.post(`/api/specialista/domande/${emo2}/risposta`, { testo: 'Iniziate a leggere a casa davanti a una persona sola.' });
    await logo.post(`/api/specialista/domande/${compiti}/risposta`, { testo: 'Meglio poco e spesso.' });
    await npi.post(`/api/specialista/domande/${npiDom}/risposta`, { testo: 'Ascoltate cosa succede il lunedì a scuola.' });
    const tutte = [...(await g2.get('/api/domande')).body.domande, ...(await g3.get('/api/domande')).body.domande];
    for (const id of [emo2, compiti, npiDom]) {
      const x = tutte.find((d) => d.id === id);
      assert.equal(x.invito_psicologo, false);
      assert.doesNotMatch(x.risposta, /merita la persona giusta/);
    }
  } finally {
    await amb.chiudi();
  }
});

test('stop dell\'IA (§1.6): più di 1 bozza su 10 rifiutata per promesse o sicurezza → niente bozze di risposte finché un amministratore non la riaccende', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('stop-gen@esempio.it', 'Genitore Stop');
    const g2 = await amb.iscrivi('stop-gen2@esempio.it', 'Genitore Stop due');
    const s = await specialista(amb, 'stop-spec@lucciola.test');
    const admin = await amb.staff('stop-admin@lucciola.test', 'amministratore', 'Responsabile');
    await admin.secondoFattore();
    const id1 = (await g.post('/api/domande', { testo: 'Come scegliere il diario per la scuola?' })).body.id;
    const b1 = (await s.get(`/api/specialista/domande/${id1}`)).body.domanda.bozza;
    // Il rifiuto per la spunta 1 (promesse) supera la soglia: l'IA si ferma per le risposte.
    await s.post(`/api/specialista/bozze/${b1.id}/rifiuta`, { motivo: 'promesse' });
    assert.equal((await s.get('/api/specialista/bozze')).body.ia_ferma_risposte, true);
    const id2 = (await g.post('/api/domande', { testo: 'Come organizzare la scrivania per i compiti?' })).body.id;
    assert.equal((await s.get(`/api/specialista/domande/${id2}`)).body.domanda.bozza, null, 'la domanda arriva, senza bozza');
    assert.equal((await s.post(`/api/specialista/domande/${id1}/bozza`)).body.errore, 'ia_ferma');
    // Le bozze di contenuti non si fermano: lo stop riguarda le risposte ai genitori.
    assert.equal((await s.post('/api/specialista/bozze', { tipo: 'guida', argomento: 'Il diario' })).status, 201);
    // Lo specialista non può riaccenderla; l'amministratore sì.
    assert.equal((await s.post('/api/moderazione/ia/riattiva')).status, 403);
    assert.deepEqual((await admin.post('/api/moderazione/ia/riattiva')).body, { ia_ferma_risposte: false });
    const id3 = (await g2.post('/api/domande', { testo: 'Meglio lo zaino o il trolley?' })).body.id;
    assert.ok((await s.get(`/api/specialista/domande/${id3}`)).body.domanda.bozza);
    // Report mensile: solo numeri, per tipo, esito e spunta.
    const rep = (await admin.get('/api/moderazione/report?mese=2026-12')).body.bozze_ia;
    assert.deepEqual(rep, { decisioni: [{ tipo: 'risposta', esito: 'rifiutata', spunta: 'promesse', n: 1 }], ia_ferma_risposte: false });
  } finally {
    await amb.chiudi();
  }
});

test('esito nel registro: approvata senza modifiche, corretta, riscritta (meno di metà delle parole dell\'IA)', () => {
  const ia = 'Leggete insieme ogni sera dieci minuti e poi parlate di cosa avete letto';
  assert.equal(esitoDi(ia, ia), 'approvata');
  assert.equal(esitoDi(ia, 'Leggete insieme ogni sera quindici minuti e poi parlate di cosa avete letto'), 'corretta');
  assert.equal(esitoDi(ia, 'Usate gli audiolibri e la sintesi vocale per i testi lunghi'), 'riscritta');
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
    assert.equal((await s.post(`/api/specialista/bozze/${id}/approva`, {})).body.errore, 'controlli_mancanti');
    const a = await s.post(`/api/specialista/bozze/${id}/approva`, CONTROLLI);
    assert.deepEqual([a.body.bozza.stato, a.body.bozza.firma_nome, a.body.bozza.firma_professione, a.body.esito],
      ['approvata', 'Nadia Neuropsichiatra', 'npi', 'riscritta']);
    // Per guide, articoli e notizie la bozza dell'IA resta salvata con il testo finale (§1.6).
    assert.match((await s.get(`/api/specialista/bozze/${id}`)).body.bozza.testo_ia, /finta IA/);
    assert.equal((await s.post(`/api/specialista/bozze/${notizia.body.bozza.id}/rifiuta`, { motivo: 'vero' })).status, 200);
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

test('senza Albo lo specialista non firma: niente approvazione, niente risposta a mano, il genitore non vede niente (LUC-204)', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    // Il database non accetta uno specialista nuovo senza Albo.
    await assert.rejects(amb.db.query(`insert into account (id, email, nome_visibile, ruolo, professione)
      values (gen_random_uuid(), 'no-albo@x.it', 'P', 'specialista', 'psicologo')`));
    // Un account di prima di LUC-204 senza Albo (il vincolo "not valid" lo lascia stare): il server lo ferma lo stesso.
    await amb.db.esegui('alter table account drop constraint account_specialista_albo');
    const s = await specialista(amb, 'senza-albo@lucciola.test', 'psicologo', 'Anna', null);
    assert.equal((await s.get('/api/sessione')).body.genitore.albo, null);
    const g = await amb.iscrivi('albo-gen@esempio.it', 'Genitore Albo');
    const inviata = await g.post('/api/domande', { testo: 'Come posso aiutare mio figlio con le tabelline?' });
    assert.equal(inviata.status, 201);
    const d = (await s.get('/api/specialista/domande')).body.domande.find((x) => x.id === inviata.body.id);
    assert.ok(d.bozza, 'la domanda ha la sua bozza');

    const approva = await s.post(`/api/specialista/bozze/${d.bozza.id}/approva`, CONTROLLI);
    assert.deepEqual([approva.status, approva.body.errore], [403, 'albo_mancante']);
    const aMano = await s.post(`/api/specialista/domande/${d.id}/risposta`, { testo: 'Provate con le tabelline cantate.' });
    assert.deepEqual([aMano.status, aMano.body.errore], [403, 'albo_mancante']);
    const mia = (await g.get(`/api/domande/${d.id}`)).body.domanda;
    assert.deepEqual([mia.stato, mia.risposta, mia.risposta_firma], ['in_attesa', null, null]);
    assert.equal((await s.get(`/api/specialista/bozze/${d.bozza.id}`)).body.bozza.stato, 'da_rivedere');

    // Con l'Albo (npm run staff -- … --albo) la stessa bozza si approva e la firma lo porta.
    await amb.db.query(`update account set albo = 'Albo Lazio n. 12345' where id = $1`, [s.id]);
    assert.equal((await s.post(`/api/specialista/bozze/${d.bozza.id}/approva`, CONTROLLI)).status, 200);
    const letta = (await g.get(`/api/domande/${d.id}`)).body.domanda;
    assert.deepEqual([letta.stato, letta.risposta_firma, letta.bozza_ia], ['risposta', 'Anna · Albo Lazio n. 12345', true]);
  } finally {
    await amb.chiudi();
  }
});

test('npm run staff: per lo specialista l\'Albo è obbligatorio (LUC-204)', () => {
  const staff = (...a) => spawnSync(process.execPath, ['scripts/staff.js', '--email', 's@x.it', '--nome', 'Anna', ...a],
    { cwd: new URL('..', import.meta.url), env: { ...process.env, DATABASE_URL: 'pglite://memoria' }, encoding: 'utf8' });
  for (const albo of [[], ['--albo', ''], ['--albo', '  '], ['--albo', 'Albo Lazio']]) {
    const r = staff('--ruolo', 'specialista', '--professione', 'psicologo', ...albo);
    assert.equal(r.status, 1, JSON.stringify(albo));
    assert.match(r.stderr, /--albo/);
  }
  assert.equal(staff('--ruolo', 'specialista', '--professione', 'psicologo', '--albo', 'Albo Lazio n. 12345').status, 0);
});

test('migrazione 010: lo psicologo diventa specialista (professione psicologo) senza perdere domande e risposte', async () => {
  const db = await apriDatabase('pglite://memoria');
  try {
    // Applica le migrazioni fino alla 009, come un server di prima di LUC-197.
    await db.esegui('create table schema_versione (nome text primary key, applicata_il timestamptz not null default now())');
    const cartella = new URL('../db/', import.meta.url);
    for (const nome of readdirSync(cartella).filter((f) => f.endsWith('.sql') && f < '010').sort()) {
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
    // Migrazione 012 (LUC-204): lo specialista di prima senza Albo non blocca la migrazione; si sistema aggiungendo l'Albo.
    assert.equal((await db.query('select albo from account where id = $1', [psi])).rows[0].albo, null);
    await assert.rejects(db.query(`update account set nome_visibile = 'Elena R.' where id = $1`, [psi]));
    await db.query(`update account set albo = 'Albo Lazio n. 9' where id = $1`, [psi]);
    await db.query(`update account set nome_visibile = 'Elena R.' where id = $1`, [psi]);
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
    'piazza/db/010_specialista_bozze_ia.sql'].map(leggi).join('\n');
  assert.doesNotMatch(nuovi, /pagament|prezz|tariff|fattur|stripe|paypal|abbonament|€/i);
  // Nessuna chiave e nessuna chiamata di rete nell'adattatore IA.
  const ia = leggi('piazza/src/ia.js');
  assert.doesNotMatch(ia, /fetch\(|https?:\/\/|api[_-]?key|process\.env/i);
});
