// B1, B3, B4: flussi del genitore e del moderatore su ambiente locale, secondo docs/piazza-api.md.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { avviaAmbiente, CONSENSI } from './aiuto.js';

let amb;
before(async () => { amb = await avviaAmbiente(); });
after(() => amb.chiudi());

async function discussione(c, extra = {}) {
  const r = await c.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Compiti senza litigare', testo: 'Come fate a casa?', ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body;
}

test('iscrizione con link via email (20 minuti, una volta sola), consensi con data e versione', async () => {
  const c = amb.client();
  const r = await c.post('/api/iscrizione', { email: 'Anna@Esempio.it', nome: 'Anna del Nord', regione: 'nord', consensi: CONSENSI });
  assert.equal(r.status, 202);
  // Nessun account prima del clic sul link.
  assert.equal((await amb.db.query(`select count(*)::int n from account where email = 'anna@esempio.it'`)).rows[0].n, 0);
  const link = (await amb.db.query(`select extract(epoch from scade_il - now())::int s from link_accesso where email = 'anna@esempio.it'`)).rows[0].s;
  assert.ok(link > 1100 && link <= 1200);
  const token = amb.ultimoLink('anna@esempio.it');
  // Le anteprime dei link (HEAD) non consumano il link.
  assert.equal((await c.head(`/api/accesso/verifica?token=${token}`)).status, 200);
  const v = await c.get(`/api/accesso/verifica?token=${token}`);
  assert.equal(v.status, 303);
  assert.equal(v.headers.get('location'), '/#genitori/benvenuto');
  assert.match(v.setCookie, /HttpOnly/);
  assert.match(v.setCookie, /SameSite=Strict/);
  const s = (await c.get('/api/sessione')).body;
  assert.deepEqual(s, { genitore: { nome: 'Anna del Nord', regione: 'nord', art9: true, ruolo: 'genitore', stato: 'attivo', etichetta: null, firma_team: false } });
  const consensi = (await amb.db.query(`select tipo, versione, dato_il from consenso c join account a on a.id = c.account_id where a.email = 'anna@esempio.it'`)).rows;
  assert.deepEqual(consensi.map((x) => x.tipo).sort(), ['art9', 'informativa', 'maggiorenne', 'regolamento']);
  assert.ok(consensi.every((x) => x.versione && x.dato_il));
  // Il link si usa una volta sola.
  const di_nuovo = await amb.client().get(`/api/accesso/verifica?token=${token}`);
  assert.equal(di_nuovo.headers.get('location'), '/#genitori/link-scaduto');
  assert.equal(di_nuovo.setCookie, null);
});

test('iscrizione: conferme obbligatorie, versioni in vigore, niente nome del bambino', async () => {
  const c = amb.client();
  const base = { email: 'x@esempio.it', nome: 'Genitore', consensi: CONSENSI };
  const errore = async (corpo) => (await c.post('/api/iscrizione', corpo)).body?.errore;
  assert.equal(await errore({ ...base, consensi: { ...CONSENSI, maggiorenne: false } }), 'dati_non_validi');
  assert.equal(await errore({ ...base, consensi: { ...CONSENSI, regolamento: '0.9' } }), 'dati_non_validi');
  assert.equal(await errore({ ...base, consensi: { ...CONSENSI, informativa: undefined } }), 'dati_non_validi');
  assert.equal(await errore({ ...base, nome: 'MammaDiLuca' }), 'nome_non_valido');
  assert.equal(await errore({ ...base, nome: 'papà di Giulia' }), 'nome_non_valido');
  assert.equal(await errore({ ...base, nome: 'mamma.rossi@esempio.it' }), 'nome_non_valido');
  assert.equal(await errore({ ...base, regione: 'Lombardia' }), 'dati_non_validi');
  assert.equal((await c.post('/api/iscrizione', base)).status, 202);
  // Email già iscritta: stessa risposta 202, arriva un link di accesso (non si rivela chi è iscritto).
  await amb.iscrivi('gia@esempio.it', 'Già iscritto');
  assert.equal((await c.post('/api/iscrizione', { ...base, email: 'gia@esempio.it' })).status, 202);
  assert.equal((await c.post('/api/accesso', { email: 'nessuno@esempio.it' })).status, 202);
});

test('iscrizione senza consenso art. 9: si legge ma non si scrive', async () => {
  const a = await amb.iscrivi('solo-lettura@esempio.it', 'Solo Lettura', { consensi: { ...CONSENSI, art9: false } });
  assert.equal((await a.get('/api/sessione')).body.genitore.art9, false);
  assert.equal((await a.get('/api/piazza/discussioni')).status, 200);
  const r = await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Prova', testo: 'Prova' });
  assert.equal(r.status, 403);
  assert.equal(r.body.errore, 'consenso_mancante');
});

test('pubblicazione, risposta, citazione, modifica e cancellazione dei propri messaggi', async () => {
  const a = await amb.iscrivi('a1@esempio.it', 'Genitore A');
  const b = await amb.iscrivi('b1@esempio.it', 'Genitore B');
  const d = await discussione(a);
  assert.deepEqual(Object.keys(d).sort(), ['id', 'revisione', 'rischio', 'stato']);
  assert.equal(d.stato, 'pubblicato');
  assert.equal(d.revisione, null);
  assert.equal(d.rischio, false);
  const r = await b.post(`/api/piazza/discussioni/${d.id}/risposte`, { testo: 'A noi ha aiutato il timer.', cita: d.id });
  assert.equal(r.status, 201);
  let vista = (await b.get(`/api/piazza/discussioni/${d.id}`)).body;
  assert.equal(vista.discussione.titolo, 'Compiti senza litigare');
  assert.equal(vista.discussione.argomento, 'compiti');
  assert.equal(vista.discussione.mio, false);
  assert.deepEqual(vista.discussione.autore, { nome: 'Genitore A', regione: null, team: false, etichetta: null });
  assert.equal(vista.risposte.length, 1);
  assert.equal(vista.risposte[0].mio, true);
  assert.equal(vista.risposte[0].cita.testo, 'Come fate a casa?');
  const elenco = (await b.get('/api/piazza/discussioni?argomento=compiti')).body;
  const voce = elenco.discussioni.find((x) => x.id === d.id);
  assert.equal(voce.risposte, 1);
  assert.equal(voce.testo, undefined); // l'elenco non porta il testo
  assert.ok(voce.ultima);

  const m = await a.patch(`/api/piazza/messaggi/${d.id}`, { testo: 'Come fate a casa, voi?' });
  assert.equal(m.status, 200);
  assert.equal(m.body.stato, 'pubblicato');
  vista = (await b.get(`/api/piazza/discussioni/${d.id}`)).body;
  assert.equal(vista.discussione.testo, 'Come fate a casa, voi?');
  assert.ok(vista.discussione.modificato);
  // Solo i propri messaggi.
  assert.equal((await b.patch(`/api/piazza/messaggi/${d.id}`, { testo: 'manomesso' })).status, 404);
  assert.equal((await b.del(`/api/piazza/messaggi/${d.id}`)).status, 404);

  // Cancello la discussione: resta solo un segnaposto senza testo né autore, la citazione sparisce.
  assert.equal((await a.del(`/api/piazza/messaggi/${d.id}`)).status, 204);
  vista = (await b.get(`/api/piazza/discussioni/${d.id}`)).body;
  assert.equal(vista.discussione.stato, 'cancellato');
  assert.equal(vista.discussione.testo, null);
  assert.equal(vista.discussione.titolo, null);
  assert.equal(vista.discussione.autore, null);
  assert.equal(vista.risposte[0].cita.testo, null);
  assert.equal((await b.del(`/api/piazza/messaggi/${vista.risposte[0].id}`)).status, 204);
  assert.equal((await b.get(`/api/piazza/discussioni/${d.id}`)).status, 404);
});

test('paginazione: 20 discussioni per pagina con cursore "dopo"', async () => {
  const a = await amb.iscrivi('tante@esempio.it', 'Tante Domande');
  const prima = (await a.get('/api/piazza/discussioni?argomento=strumenti')).body.discussioni.length;
  // Il limite di 10 messaggi all'ora vale per account: si usano più genitori.
  let g;
  for (let i = 0; i < 23 - prima; i++) {
    if (i % 8 === 0) g = await amb.iscrivi(`pag${i}@esempio.it`, `Pagina ${i}`);
    await g.post('/api/piazza/discussioni', { argomento: 'strumenti', titolo: `Strumento ${i}`, testo: 'Quale usate?' });
  }
  const p1 = (await a.get('/api/piazza/discussioni?argomento=strumenti')).body;
  assert.equal(p1.discussioni.length, 20);
  assert.ok(p1.dopo);
  const p2 = (await a.get(`/api/piazza/discussioni?argomento=strumenti&dopo=${encodeURIComponent(p1.dopo)}`)).body;
  assert.equal(p2.discussioni.length, 3);
  assert.equal(p2.dopo, null);
  const ids = new Set([...p1.discussioni, ...p2.discussioni].map((x) => x.id));
  assert.equal(ids.size, 23);
  assert.equal((await a.get('/api/piazza/discussioni?argomento=inventato')).status, 422);
});

test('filtro privacy: il messaggio va in revisione (revisione "dati") e in coda P1', async () => {
  const a = await amb.iscrivi('priv@esempio.it', 'Genitore Privacy');
  const r = await a.post('/api/piazza/discussioni', { argomento: 'scuola-pdp', titolo: 'PDP ignorato', testo: 'La maestra Rossi non usa il PDP' });
  assert.equal(r.status, 201);
  assert.deepEqual({ ...r.body, id: undefined }, { id: undefined, stato: 'in_revisione', revisione: 'dati', rischio: false });
  const altro = await amb.iscrivi('priv2@esempio.it', 'Altro genitore');
  assert.equal((await altro.get('/api/piazza/discussioni?argomento=scuola-pdp')).body.discussioni.some((x) => x.id === r.body.id), false);
  assert.equal((await altro.get(`/api/piazza/discussioni/${r.body.id}`)).status, 404);
  // L'autore lo vede con lo stato "in_revisione".
  assert.equal((await a.get(`/api/piazza/discussioni/${r.body.id}`)).body.discussione.stato, 'in_revisione');
  const s = await amb.db.query(`select priorita, origine from segnalazione where messaggio_id = $1`, [r.body.id]);
  assert.deepEqual(s.rows, [{ priorita: 'P1', origine: 'privacy' }]);
});

test('anti-spam: primi 3 messaggi in revisione e limite di messaggi per ora', async () => {
  const amb2 = await avviaAmbiente({ primiMessaggiInRevisione: 3, maxMessaggiOra: 4 });
  try {
    const a = await amb2.iscrivi('nuovo@esempio.it', 'Nuovo arrivato');
    const esiti = [];
    for (let i = 0; i < 4; i++) {
      const r = (await a.post('/api/piazza/discussioni', { argomento: 'strumenti', titolo: `Domanda ${i}`, testo: 'Quale sintesi vocale usate?' })).body;
      esiti.push(`${r.stato}/${r.revisione}`);
    }
    assert.deepEqual(esiti, ['in_revisione/nuovo_account', 'in_revisione/nuovo_account', 'in_revisione/nuovo_account', 'pubblicato/null']);
    const quinto = await a.post('/api/piazza/discussioni', { argomento: 'strumenti', titolo: 'Ancora', testo: 'Ciao' });
    assert.equal(quinto.status, 429);
    assert.equal(quinto.body.errore, 'troppi_messaggi');
  } finally {
    await amb2.chiudi();
  }
});

test('B4: Lista A → rischio:true subito e notifica al reperibile in meno di 1 minuto', async () => {
  const a = await amb.iscrivi('rischio@esempio.it', 'Genitore Preoccupato');
  const inizio = Date.now();
  const r = await a.post('/api/piazza/discussioni', { argomento: 'emozioni', titolo: 'Sono spaventata', testo: 'Ieri sera mio figlio ha detto che vuole morire' });
  assert.equal(r.status, 201);
  assert.equal(r.body.rischio, true);
  // Il filtro non blocca e non decide: il messaggio resta in revisione finché una persona non lo legge (regolamento §5.2).
  assert.equal(r.body.stato, 'in_revisione');
  assert.equal(r.body.revisione, 'rischio');
  const notifica = amb.posta.inviate.find((m) => m.a === 'reperibile@lucciola.test' && m.testo.includes(r.body.id));
  assert.ok(notifica, 'notifica al reperibile');
  assert.ok(notifica.quando - inizio < 60_000);
  assert.equal(notifica.testo.includes('vuole morire'), false); // la notifica non contiene il testo
  const s = await amb.db.query(`select priorita, origine from segnalazione where messaggio_id = $1`, [r.body.id]);
  assert.deepEqual(s.rows, [{ priorita: 'P0', origine: 'lista_a' }]);
});

test('B4: se l\'invio fallisce, l\'allerta riparte al giro successivo (ogni 30 secondi)', async () => {
  const amb2 = await avviaAmbiente();
  try {
    const a = await amb2.iscrivi('ritenta@esempio.it', 'Genitore');
    const invia = amb2.posta.invia;
    amb2.posta.invia = async () => { throw new Error('SMTP giù'); };
    const errori = console.error;
    console.error = () => {};
    const r = await a.post('/api/piazza/discussioni', { argomento: 'emozioni', titolo: 'Aiuto', testo: 'ho paura di fargli del male' });
    console.error = errori;
    assert.equal(r.body.rischio, true);
    assert.equal((await amb2.db.query('select count(*)::int n from allerta where inviata_il is null')).rows[0].n, 1);
    amb2.posta.invia = invia;
    await amb2.piazza.inviaAllertePendenti();
    assert.equal((await amb2.db.query('select count(*)::int n from allerta where inviata_il is null')).rows[0].n, 0);
    assert.ok(amb2.posta.inviate.some((m) => m.a === 'reperibile@lucciola.test'));
  } finally {
    await amb2.chiudi();
  }
});

test('Lista A: in revisione anche con dati personali, non la vede nessun altro finché una persona non approva', async () => {
  const a = await amb.iscrivi('trattieni@esempio.it', 'Genitore');
  const b = await amb.iscrivi('legge@esempio.it', 'Altro Genitore');
  const r = await a.post('/api/piazza/discussioni', { argomento: 'emozioni', titolo: 'Aiuto', testo: 'ho paura di fargli del male, chiamatemi al 333 1234567' });
  // "rischio" vince su "dati": la Lista A segue i tempi P0.
  assert.deepEqual([r.body.stato, r.body.revisione, r.body.rischio], ['in_revisione', 'rischio', true]);
  assert.equal((await b.get(`/api/piazza/discussioni/${r.body.id}`)).status, 404);
  assert.equal((await a.get(`/api/piazza/discussioni/${r.body.id}`)).body.discussione.stato, 'in_revisione');
});

test('Lista B → coda "D · Caso delicato", per chi scrive non cambia nulla, nessuna notifica', async () => {
  const a = await amb.iscrivi('stanco@esempio.it', 'Genitore Stanco');
  const prima = amb.posta.inviate.length;
  const r = await a.post('/api/piazza/discussioni', { argomento: 'emozioni', titolo: 'Stanca', testo: 'Non ce la faccio più con i compiti' });
  assert.deepEqual([r.body.stato, r.body.revisione, r.body.rischio], ['pubblicato', null, false]);
  assert.equal(amb.posta.inviate.length, prima);
  const s = await amb.db.query(`select priorita from segnalazione where messaggio_id = $1`, [r.body.id]);
  assert.deepEqual(s.rows, [{ priorita: 'D' }]);
});

test('segnalazione con i 5 motivi; motivo 5 avvisa il reperibile', async () => {
  const a = await amb.iscrivi('autore-s@esempio.it', 'Autore');
  const b = await amb.iscrivi('segnala-s@esempio.it', 'Segnalante');
  const d = await discussione(a);
  assert.equal((await b.post(`/api/piazza/messaggi/${d.id}/segnalazioni`, { motivo: 9 })).body.errore, 'dati_non_validi');
  const r2 = await b.post(`/api/piazza/messaggi/${d.id}/segnalazioni`, { motivo: 2, nota: 'tono aggressivo' });
  assert.equal(r2.status, 201);
  assert.deepEqual(r2.body, {});
  assert.equal((await b.post(`/api/piazza/messaggi/${d.id}/segnalazioni`, { motivo: 2 })).status, 409);
  const c = await amb.iscrivi('segnala-c@esempio.it', 'Terzo');
  const prima = amb.posta.inviate.length;
  assert.equal((await c.post(`/api/piazza/messaggi/${d.id}/segnalazioni`, { motivo: 5, nota: '' })).status, 201);
  assert.ok(amb.posta.inviate.slice(prima).some((m) => m.a === 'reperibile@lucciola.test'));
  const s = (await amb.db.query(`select motivo, priorita from segnalazione where messaggio_id = $1 order by creata_il`, [d.id])).rows;
  assert.deepEqual(s, [{ motivo: 2, priorita: 'P2' }, { motivo: 5, priorita: 'P0' }]);
  // Non si segnala il proprio messaggio.
  assert.equal((await a.post(`/api/piazza/messaggi/${d.id}/segnalazioni`, { motivo: 2 })).status, 404);
});

test('nascondi automatico dopo 2 segnalazioni P1 di persone diverse', async () => {
  const a = await amb.iscrivi('p1-autore@esempio.it', 'Autore P1');
  const d = await discussione(a, { titolo: 'Verifica di domani', testo: 'Consigli per la verifica?' });
  const s1 = await amb.iscrivi('p1-uno@esempio.it', 'Segnala Uno');
  const s2 = await amb.iscrivi('p1-due@esempio.it', 'Segnala Due');
  await s1.post(`/api/piazza/messaggi/${d.id}/segnalazioni`, { motivo: 1 });
  assert.equal((await s2.get(`/api/piazza/discussioni/${d.id}`)).status, 200);
  await s2.post(`/api/piazza/messaggi/${d.id}/segnalazioni`, { motivo: 1 });
  assert.equal((await s2.get(`/api/piazza/discussioni/${d.id}`)).status, 404);
  const reg = await amb.db.query(`select azione, motivo, automatico, deciso_da from registro where messaggio_id = $1`, [d.id]);
  assert.deepEqual(reg.rows, [{ azione: 'nascondi_automatico', motivo: 'p1_due_segnalazioni', automatico: true, deciso_da: null }]);
});

test('coda moderatori: secondo fattore, priorità, tempo trascorso, contenuti forti dietro un clic, azioni e registro', async () => {
  const mod = await amb.staff('mod@lucciola.test');
  assert.equal((await mod.get('/api/moderazione/coda')).body.errore, 'secondo_fattore');
  assert.equal((await mod.post('/api/moderazione/secondo-fattore', { codice: '000000' })).status, 401);
  assert.equal((await mod.secondoFattore()).status, 204);
  const { coda } = (await mod.get('/api/moderazione/coda')).body;
  assert.ok(coda.length > 0);
  const ordine = { P0: 0, D: 1, P1: 2, P2: 3, P3: 4 };
  for (let i = 1; i < coda.length; i++) assert.ok(ordine[coda[i - 1].priorita] <= ordine[coda[i].priorita]);
  assert.equal(coda[0].priorita, 'P0');
  assert.equal(typeof coda[0].minuti_trascorsi, 'number');
  assert.ok(coda.some((v) => v.priorita === 'D'));
  const forte = coda.find((v) => v.messaggio.contenuto_forte);
  assert.equal(forte.messaggio.testo, null);
  assert.match((await mod.get(`/api/moderazione/messaggi/${forte.messaggio_id}`)).body.testo, /vuole morire/);
  // Chi segnala è visibile solo ai moderatori.
  assert.ok(coda.some((v) => v.segnalazioni.some((s) => s.segnalante === 'Segnalante')));
  assert.equal((await mod.post(`/api/moderazione/messaggi/${forte.messaggio_id}/prendi`)).status, 204);

  // Modifica con nota "modificato dal moderatore" e messaggio privato M1.
  const genitore = await amb.iscrivi('modificato@esempio.it', 'Genitore M1');
  const d = await discussione(genitore, { titolo: 'Ciao a tutti', testo: 'Mia figlia Giulia ha 8 anni' });
  assert.equal(d.revisione, 'dati');
  // Il motivo del registro è un codice fisso, mai testo libero.
  assert.equal((await mod.post(`/api/moderazione/messaggi/${d.id}/azione`, { azione: 'modifica', testo: 'Mia figlia ha 8 anni', motivo: 'tolto il nome Giulia' })).status, 422);
  const az = await mod.post(`/api/moderazione/messaggi/${d.id}/azione`, { azione: 'modifica', testo: 'Mia figlia ha 8 anni', motivo: 'regola_1', livello: 2, pubblica: true });
  assert.equal(az.status, 200);
  const altro = await amb.iscrivi('legge@esempio.it', 'Lettore');
  const vista = (await altro.get(`/api/piazza/discussioni/${d.id}`)).body.discussione;
  assert.equal(vista.testo, 'Mia figlia ha 8 anni');
  assert.equal(vista.modificato_da_moderatore, true);
  assert.equal((await mod.post(`/api/moderazione/account/${genitore.id}/messaggio`, { modello: 'M1', dato: 'Giulia', motivo: 'regola_1' })).status, 422);
  const m1 = await mod.post(`/api/moderazione/account/${genitore.id}/messaggio`, { modello: 'M1', dato: 'nome', motivo: 'regola_1' });
  assert.equal(m1.status, 200);
  const privati = (await genitore.get('/api/account/messaggi')).body.messaggi;
  assert.match(privati[0].testo, /il nome di tuo figlio/);
  // Chiusura: chi aveva segnalato riceve un esito generico.
  assert.equal((await mod.post(`/api/moderazione/messaggi/${d.id}/chiudi`, { esito: 'provvedimenti', motivo: 'regola_1' })).status, 204);

  // Nascondi e ripristina.
  assert.equal((await mod.post(`/api/moderazione/messaggi/${d.id}/azione`, { azione: 'nascondi', motivo: 'regola_1', livello: 3 })).status, 200);
  assert.equal((await altro.get(`/api/piazza/discussioni/${d.id}`)).status, 404);
  assert.equal((await mod.post(`/api/moderazione/messaggi/${d.id}/azione`, { azione: 'ripristina', motivo: 'verificato_ok' })).status, 200);
  assert.equal((await altro.get(`/api/piazza/discussioni/${d.id}`)).status, 200);

  // Il registro non contiene mai il testo dei messaggi.
  const { registro } = (await mod.get('/api/moderazione/registro')).body;
  assert.ok(registro.length >= 4);
  assert.equal(JSON.stringify(registro).includes('Giulia'), false);
  assert.ok(registro.every((r) => r.quando && r.azione && r.motivo));
  const tutto = JSON.stringify((await amb.db.query('select * from registro')).rows);
  assert.equal(/Giulia|vuole morire|Compiti/.test(tutto), false);
});

test('esito generico a chi ha segnalato', async () => {
  const a = await amb.iscrivi('esito-a@esempio.it', 'Autore Esito');
  const b = await amb.iscrivi('esito-b@esempio.it', 'Segnala Esito');
  const mod = await amb.staff('mod-esito@lucciola.test');
  await mod.secondoFattore();
  const d = await discussione(a);
  await b.post(`/api/piazza/messaggi/${d.id}/segnalazioni`, { motivo: 4 });
  await mod.post(`/api/moderazione/messaggi/${d.id}/chiudi`, { esito: 'nessuna_violazione' });
  const { messaggi } = (await b.get('/api/account/messaggi')).body;
  assert.equal(messaggi[0].modello, 'esito_segnalazione');
  assert.match(messaggi[0].testo, /rispetta le regole/);
});

test('sospensione, esclusione e revisione decisa da un\'altra persona', async () => {
  const mod1 = await amb.staff('mod1@lucciola.test', 'moderatore', 'Moderatore Uno');
  const mod2 = await amb.staff('cm@lucciola.test', 'amministratore', 'Community Manager');
  await mod1.secondoFattore();
  await mod2.secondoFattore();
  const g = await amb.iscrivi('sospeso@esempio.it', 'Genitore Sospeso');
  assert.equal((await mod1.post(`/api/moderazione/account/${g.id}/sospendi`, { motivo: 'regola_4', giorni: 7 })).status, 204);
  const r = await g.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Prova', testo: 'Prova' });
  assert.equal(r.status, 403);
  assert.equal(r.body.errore, 'sospeso');
  assert.equal((await g.get('/api/piazza/discussioni')).status, 200); // può leggere
  assert.equal((await g.get('/api/sessione')).body.genitore.stato, 'sospeso');
  assert.ok(amb.posta.inviate.some((m) => m.a === 'sospeso@esempio.it' && /sospeso/.test(m.testo)));

  const reg = (await g.get('/api/account/dati')).body.provvedimenti.find((p) => p.azione === 'sospendi');
  assert.equal((await g.post('/api/account/revisioni', { registro: reg.id })).status, 201);
  assert.equal((await g.post('/api/account/revisioni', { registro: reg.id })).status, 409);
  const { revisioni } = (await mod1.get('/api/moderazione/revisioni')).body;
  assert.ok(revisioni.some((x) => x.id === reg.id));
  const stessa = await mod1.post(`/api/moderazione/revisioni/${reg.id}`, { esito: 'annullato' });
  assert.equal(stessa.status, 403);
  assert.equal(stessa.body.errore, 'stessa_persona');
  assert.equal((await mod2.post(`/api/moderazione/revisioni/${reg.id}`, { esito: 'annullato' })).status, 204);
  assert.equal((await g.get('/api/sessione')).body.genitore.stato, 'attivo');

  // Esclusione: sessioni chiuse, messaggi nascosti, nessun nuovo link.
  const d = await discussione(g, { titolo: 'Vendo corso', testo: 'Compra il mio corso' });
  assert.equal((await mod1.post(`/api/moderazione/account/${g.id}/escludi`, { motivo: 'spam_organizzato' })).status, 204);
  assert.equal((await g.get('/api/sessione')).status, 401);
  assert.equal((await amb.db.query('select stato from messaggio where id = $1', [d.id])).rows[0].stato, 'nascosto');
  const prima = amb.posta.inviate.length;
  await amb.client().post('/api/accesso', { email: 'sospeso@esempio.it' });
  assert.equal(amb.posta.inviate.length, prima);
  // Un moderatore non può agire su un altro membro dello staff, né su se stesso.
  assert.equal((await mod1.post(`/api/moderazione/account/${mod2.id}/sospendi`, { motivo: 'regola_4' })).status, 403);
  assert.equal((await mod1.post(`/api/moderazione/account/${mod1.id}/sospendi`, { motivo: 'regola_4' })).status, 403);
});

test('B3: export con tutti i dati e cancellazione account che toglie messaggi e citazioni', async () => {
  const a = await amb.iscrivi('cancella@esempio.it', 'Da Cancellare', { regione: 'centro' });
  const b = await amb.iscrivi('resta@esempio.it', 'Resta Qui');
  const dA = await discussione(a, { titolo: 'Discussione di A', testo: 'Testo di A unico-123' });
  const rB = await b.post(`/api/piazza/discussioni/${dA.id}/risposte`, { testo: 'Risposta di B', cita: dA.id });
  const dB = await discussione(b, { titolo: 'Discussione di B', testo: 'Testo di B' });
  const rA = await a.post(`/api/piazza/discussioni/${dB.id}/risposte`, { testo: 'Risposta di A unico-456' });
  const rB2 = await b.post(`/api/piazza/discussioni/${dB.id}/risposte`, { testo: 'Cito A', cita: rA.body.id });
  await a.post(`/api/piazza/messaggi/${dB.id}/segnalazioni`, { motivo: 3, nota: 'consiglio sul farmaco' });

  const exp = await a.get('/api/account/dati');
  assert.match(exp.headers.get('content-disposition'), /attachment/);
  assert.equal(exp.body.account.email, 'cancella@esempio.it');
  assert.equal(exp.body.account.regione, 'centro');
  assert.equal(exp.body.consensi.length, 4);
  assert.deepEqual(exp.body.messaggi.map((m) => m.testo).sort(), ['Risposta di A unico-456', 'Testo di A unico-123']);
  assert.equal(exp.body.segnalazioni_fatte.length, 1);
  assert.equal(exp.body.segnalazioni_fatte[0].nota, 'consiglio sul farmaco');
  assert.ok(Array.isArray(exp.body.messaggi_dal_team));
  assert.ok(Array.isArray(exp.body.provvedimenti));

  const canc = await a.del('/api/account');
  assert.equal(canc.status, 204);
  assert.match(canc.setCookie, /Max-Age=0/);
  assert.equal((await a.get('/api/sessione')).status, 401);

  const tutto = JSON.stringify((await amb.db.query('select * from messaggio')).rows);
  assert.equal(tutto.includes('unico-123'), false);
  assert.equal(tutto.includes('unico-456'), false);
  for (const tabella of ['account', 'consenso', 'sessione', 'link_accesso', 'messaggio_privato']) {
    const r = await amb.db.query(`select * from ${tabella}`);
    assert.equal(JSON.stringify(r.rows).includes('cancella@esempio.it'), false, tabella);
    assert.equal(JSON.stringify(r.rows).includes(a.id), false, tabella);
  }
  // La discussione di A resta solo come segnaposto perché B aveva risposto; la citazione di A sparisce.
  const vistaA = (await b.get(`/api/piazza/discussioni/${dA.id}`)).body;
  assert.equal(vistaA.discussione.autore, null);
  assert.equal(vistaA.discussione.testo, null);
  assert.equal(vistaA.risposte.find((x) => x.id === rB.body.id).cita.testo, null);
  const vistaB = (await b.get(`/api/piazza/discussioni/${dB.id}`)).body;
  assert.equal(vistaB.risposte.some((x) => x.id === rA.body.id), false);
  assert.equal(vistaB.risposte.find((x) => x.id === rB2.body.id).cita, undefined);
  // L'id cancellato è annotato (solo UUID) per riapplicare la cancellazione dopo un ripristino da backup.
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(amb.config.fileCancellazioni, 'utf8'), new RegExp(a.id));
});

test('consenso art. 9 revocabile e ridabile', async () => {
  const a = await amb.iscrivi('art9@esempio.it', 'Genitore Art9');
  const r = await a.post('/api/account/consensi', { art9: false });
  assert.equal(r.status, 200);
  assert.equal(r.body.genitore.art9, false);
  assert.equal((await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Prova', testo: 'Prova' })).body.errore, 'consenso_mancante');
  assert.equal((await a.get('/api/piazza/discussioni?argomento=compiti')).status, 200);
  assert.equal((await a.post('/api/account/consensi', { art9: true })).body.genitore.art9, true);
  assert.equal((await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Prova', testo: 'Prova' })).status, 201);
  const consensi = (await a.get('/api/account/dati')).body.consensi.filter((c) => c.tipo === 'art9');
  assert.equal(consensi.length, 2);
  assert.ok(consensi[0].revocato_il);
});

test('uscita: la sessione viene chiusa', async () => {
  const a = await amb.iscrivi('esce@esempio.it', 'Chi Esce');
  const r = await a.post('/api/esci');
  assert.equal(r.status, 204);
  assert.equal((await a.get('/api/sessione')).status, 401);
});

test('report mensile con soli numeri', async () => {
  const cm = await amb.staff('report@lucciola.test', 'amministratore', 'Report');
  await cm.secondoFattore();
  const mese = new Date().toISOString().slice(0, 7);
  const r = (await cm.get(`/api/moderazione/report?mese=${mese}`)).body;
  assert.ok(r.casi_p0 >= 1);
  assert.ok(r.casi_delicati >= 1);
  assert.ok(r.segnalazioni_per_priorita.length > 0);
  // Solo numeri e categorie: nessun testo, email o nome.
  assert.equal(/@|vuole morire|Genitore/.test(JSON.stringify(r)), false);
});
