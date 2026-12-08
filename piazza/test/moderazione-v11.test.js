// docs/piazza-backend.md v1.1 (richieste di Sara, LUC-29): §2 5a-5f, ruolo Psicologo, Team Lucciola,
// pseudonimo, argomenti fissi, Liste A/B dal pannello, revisione dei provvedimenti dal sito.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { avviaAmbiente, CONSENSI } from './aiuto.js';

let amb, mod, mod2, admin, psi;
before(async () => {
  amb = await avviaAmbiente();
  mod = await amb.staff('mod@lucciola.test', 'moderatore', 'Sara Moderatrice');
  mod2 = await amb.staff('mod2@lucciola.test', 'moderatore', 'Secondo Turno');
  admin = await amb.staff('admin@lucciola.test', 'amministratore', 'Responsabile');
  psi = await amb.staff('psi@lucciola.test', 'specialista', 'Elena Psicologa');
  for (const s of [mod, mod2, admin, psi]) assert.equal((await s.secondoFattore()).status, 204);
});
after(() => amb.chiudi());

const discussione = async (c, extra = {}) => {
  const r = await c.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Compiti e pause', testo: 'Come fate?', ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body;
};
const voce = async (s, id) => (await s.get('/api/moderazione/coda')).body.coda.find((v) => v.messaggio_id === id);
const posta = (a, dopo = 0) => amb.posta.inviate.filter((m) => m.a === a && m.quando >= dopo);

test('5a: P0 senza "Prendo io" → dopo 30 minuti allerta al secondo di turno e al responsabile, dopo 60 di nuovo al responsabile', async () => {
  const a = await amb.iscrivi('p0@esempio.it', 'Genitore Notte');
  const r = await discussione(a, { testo: 'ho paura di fargli del male' });
  assert.equal(r.rischio, true);
  const inizio = Date.now();
  // Prima dei 30 minuti non succede niente.
  assert.deepEqual(await amb.piazza.controllaP0(), []);
  await amb.db.query(`update segnalazione set creata_il = now() - interval '31 minutes' where messaggio_id = $1`, [r.id]);
  assert.deepEqual(await amb.piazza.controllaP0(), [{ messaggio_id: r.id, tipo: 'p0_30' }]);
  assert.equal(posta('secondo@lucciola.test', inizio).length, 1);
  assert.equal(posta('responsabile@lucciola.test', inizio).length, 1);
  assert.doesNotMatch(posta('secondo@lucciola.test', inizio)[0].testo, /male/); // mai il testo del messaggio
  // Non si ripete al giro dopo.
  assert.deepEqual(await amb.piazza.controllaP0(), []);
  // Nel registro, senza colpe (e nel report del mese).
  const reg = (await mod.get('/api/moderazione/registro')).body.registro.filter((x) => x.messaggio_id === r.id && x.azione === 'p0_non_preso');
  assert.equal(reg.length, 1);
  assert.equal(reg[0].automatico, true);
  const mese = new Date().toISOString().slice(0, 7);
  assert.ok((await mod.get(`/api/moderazione/report?mese=${mese}`)).body.p0_non_presi_30_minuti >= 1);

  await amb.db.query(`update segnalazione set creata_il = now() - interval '61 minutes' where messaggio_id = $1`, [r.id]);
  assert.deepEqual(await amb.piazza.controllaP0(), [{ messaggio_id: r.id, tipo: 'p0_60' }]);
  assert.equal(posta('responsabile@lucciola.test', inizio).length, 2);
  assert.equal(posta('secondo@lucciola.test', inizio).length, 1);
  // La coda mostra le allerte partite.
  assert.deepEqual((await voce(mod, r.id)).allerte.map((x) => x.tipo), ['lista_a', 'p0_30', 'p0_60']);
});

test('5a: "Prendo io" entro 30 minuti ferma i richiami e vale come conferma di lettura', async () => {
  const a = await amb.iscrivi('p0preso@esempio.it', 'Genitore Giorno');
  const r = await discussione(a, { testo: 'vuole morire, dice' });
  assert.equal((await mod.post(`/api/moderazione/messaggi/${r.id}/prendi`)).status, 204);
  await amb.db.query(`update segnalazione set creata_il = now() - interval '45 minutes' where messaggio_id = $1`, [r.id]);
  assert.deepEqual(await amb.piazza.controllaP0(), []);
  const v = await voce(mod, r.id);
  assert.equal(v.presa_da, 'Sara Moderatrice');
  assert.ok(v.allerte[0].confermata_il);
});

test('5: conferma di lettura del reperibile con il link nell\'email', async () => {
  const a = await amb.iscrivi('conferma@esempio.it', 'Genitore Conferma');
  const inizio = Date.now();
  const r = await discussione(a, { testo: 'si taglia le braccia' });
  const email = posta('reperibile@lucciola.test', inizio).find((m) => m.testo.includes(r.id));
  const token = email.testo.match(/allerte\/conferma\?token=([\w-]+)/)[1];
  assert.equal((await voce(mod, r.id)).allerte[0].confermata_il, null);
  const c = await amb.client().get(`/api/allerte/conferma?token=${token}`);
  assert.equal(c.status, 303);
  assert.match(c.headers.get('location'), /\/moderazione\/#allerta-letta$/);
  assert.ok((await voce(mod, r.id)).allerte[0].confermata_il);
  assert.match((await amb.client().get('/api/allerte/conferma?token=falso')).headers.get('location'), /allerta-non-valida$/);
});

test('5f: prova giornaliera delle allerte, con avviso se una notifica non parte', async () => {
  const inizio = Date.now();
  const s = await amb.piazza.provaAllerte();
  assert.ok(s.prova.inviata_il);
  assert.equal(s.prova_scaduta, false);
  for (const a of ['reperibile@lucciola.test', 'secondo@lucciola.test', 'responsabile@lucciola.test']) {
    assert.ok(posta(a, inizio).some((m) => /prova giornaliera/i.test(m.testo)), a);
  }
  // Una volta al giorno: il secondo giro non manda niente.
  assert.equal(await amb.piazza.provaAllerte(), null);
  // Se l'invio fallisce, la coda lo dice a tutto lo staff.
  const invia = amb.posta.invia;
  const errori = console.error;
  amb.posta.invia = async () => { throw new Error('SMTP giù'); };
  console.error = () => {};
  try {
    assert.equal((await mod.post('/api/moderazione/allerte/prova')).status, 200);
  } finally {
    amb.posta.invia = invia;
    console.error = errori;
  }
  const st = (await psi.get('/api/moderazione/allerte')).body;
  assert.equal(st.prova.inviata_il, null);
  assert.ok(st.non_partite.some((x) => x.tipo === 'prova'));
  assert.deepEqual(st.destinatari, { reperibili: 1, secondi_di_turno: 1, responsabili: 1, specialisti: 1 });
  await amb.piazza.inviaAllertePendenti();
  assert.equal((await mod.get('/api/moderazione/allerte')).body.non_partite.length, 0);
});

test('5b: chiudere una discussione e fissarla in alto', async () => {
  const a = await amb.iscrivi('chiusa@esempio.it', 'Genitore Chiusa');
  const b = await amb.iscrivi('risponde@esempio.it', 'Genitore Risponde');
  const d = await discussione(a);
  assert.equal((await b.post(`/api/piazza/discussioni/${d.id}/risposte`, { testo: 'Pause di 10 minuti' })).status, 201);
  assert.equal((await mod.post(`/api/moderazione/discussioni/${d.id}/chiusura`, { chiusa: true, motivo: 'toni_accesi' })).status, 204);
  const vista = (await b.get(`/api/piazza/discussioni/${d.id}`)).body;
  assert.equal(vista.discussione.chiusa, true);
  const r = await b.post(`/api/piazza/discussioni/${d.id}/risposte`, { testo: 'Ancora una cosa' });
  assert.deepEqual([r.status, r.body.errore], [403, 'discussione_chiusa']);
  // Il team scrive la nota finale anche a discussione chiusa.
  assert.equal((await mod.post(`/api/piazza/discussioni/${d.id}/risposte`, { testo: 'Chiudiamo qui, grazie a tutti.' })).status, 201);
  // Modificare e cancellare i propri messaggi resta possibile.
  assert.equal((await b.get(`/api/piazza/discussioni/${d.id}`)).body.risposte.find((x) => x.mio) !== undefined, true);
  assert.equal((await mod.post(`/api/moderazione/discussioni/${d.id}/chiusura`, { chiusa: false })).status, 204);
  assert.equal((await b.post(`/api/piazza/discussioni/${d.id}/risposte`, { testo: 'Riaperta, bene' })).status, 201);
  // Un genitore non può chiudere.
  assert.equal((await a.post(`/api/moderazione/discussioni/${d.id}/chiusura`, { chiusa: true })).status, 403);

  // Fissata: arriva in "fissate" (solo nella prima pagina) e non nell'elenco normale.
  assert.equal((await mod.post(`/api/moderazione/discussioni/${d.id}/fissa`, { fissata: true })).status, 204);
  let elenco = (await b.get('/api/piazza/discussioni')).body;
  assert.deepEqual(elenco.fissate.map((x) => x.id), [d.id]);
  assert.equal(elenco.fissate[0].fissata, true);
  assert.equal(elenco.discussioni.some((x) => x.id === d.id), false);
  assert.equal((await mod.post(`/api/moderazione/discussioni/${d.id}/fissa`, { fissata: false })).status, 204);
  elenco = (await b.get('/api/piazza/discussioni')).body;
  assert.deepEqual(elenco.fissate, []);
  assert.ok(elenco.discussioni.some((x) => x.id === d.id));
  const azioni = (await mod.get('/api/moderazione/registro')).body.registro.filter((x) => x.messaggio_id === d.id).map((x) => x.azione);
  for (const x of ['chiudi_discussione', 'riapri_discussione', 'fissa', 'sgancia']) assert.ok(azioni.includes(x), x);
});

test('5c: nascondi tutti i messaggi di un account', async () => {
  const spam = await amb.iscrivi('spam@esempio.it', 'Offerte Belle');
  const altro = await amb.iscrivi('vede@esempio.it', 'Genitore Vede');
  const d1 = await discussione(spam, { titolo: 'Corso miracoloso uno' });
  const d2 = await discussione(spam, { titolo: 'Corso miracoloso due' });
  const r = await mod.post(`/api/moderazione/account/${spam.id}/nascondi-tutti`, { motivo: 'spam_organizzato' });
  assert.equal(r.status, 200);
  assert.equal(r.body.nascosti, 2);
  for (const d of [d1, d2]) assert.equal((await altro.get(`/api/piazza/discussioni/${d.id}`)).status, 404);
  assert.ok((await mod.get('/api/moderazione/registro')).body.registro.some((x) => x.azione === 'nascondi_tutti' && x.account_id === spam.id));
  // Non sugli account dello staff (solo un amministratore può).
  assert.equal((await mod.post(`/api/moderazione/account/${mod2.id}/nascondi-tutti`, {})).status, 403);
});

test('5d: modalità protetta (tutto in revisione) e sola lettura ("Segnala" resta attivo)', async () => {
  const a = await amb.iscrivi('protetta@esempio.it', 'Genitore Protetta');
  const b = await amb.iscrivi('protetta2@esempio.it', 'Genitore Lettore');
  const prima = await discussione(a);
  assert.deepEqual((await amb.client().get('/api/piazza/stato')).body, { modalita: 'normale', solo_invito: false });
  // Un genitore non può cambiare modalità.
  assert.equal((await a.post('/api/moderazione/modalita', { modalita: 'protetta' })).status, 403);
  const r = await mod.post('/api/moderazione/modalita', { modalita: 'protetta', lettore: mod2.id });
  assert.deepEqual(r.body, { modalita: 'protetta', solo_invito: false });
  assert.equal((await amb.client().get('/api/piazza/stato')).body.modalita, 'protetta');
  const d = await discussione(a, { titolo: 'In modalità protetta' });
  assert.deepEqual([d.stato, d.revisione], ['in_revisione', 'protetta']);
  assert.equal((await voce(mod, d.id)).priorita, 'R');
  // Chi legge i messaggi in revisione è nel registro.
  const att = (await mod.get('/api/moderazione/registro')).body.registro.find((x) => x.azione === 'modalita_protetta');
  assert.equal(att.account_id, mod2.id);
  assert.equal(att.motivo, 'turno_scoperto');
  // Il team pubblica comunque (avviso in Avvisi del Team).
  assert.equal((await discussione(mod, { argomento: 'avvisi', titolo: 'Oggi pubblichiamo più lentamente' })).stato, 'pubblicato');

  assert.equal((await mod.post('/api/moderazione/modalita', { modalita: 'sola_lettura' })).status, 200);
  const no = await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Prova', testo: 'Prova' });
  assert.deepEqual([no.status, no.body.errore], [403, 'sola_lettura']);
  assert.equal((await a.post(`/api/piazza/discussioni/${prima.id}/risposte`, { testo: 'x' })).body.errore, 'sola_lettura');
  assert.equal((await a.patch(`/api/piazza/messaggi/${prima.id}`, { testo: 'x' })).body.errore, 'sola_lettura');
  assert.equal((await b.post(`/api/piazza/messaggi/${prima.id}/segnalazioni`, { motivo: 5 })).status, 201);
  assert.equal((await b.get('/api/piazza/discussioni')).status, 200);

  assert.equal((await mod.post('/api/moderazione/modalita', { modalita: 'normale' })).body.modalita, 'normale');
  assert.equal((await discussione(a, { titolo: 'Di nuovo normale' })).stato, 'pubblicato');
  assert.equal((await mod.post('/api/moderazione/modalita', { modalita: 'chiusa' })).status, 422);
  assert.equal((await mod.post('/api/moderazione/modalita', { modalita: 'protetta', lettore: a.id })).status, 422); // solo il team legge
});

test('5e: codici di invito per la prova chiusa, poi apertura a tutti', async () => {
  // Solo l'amministratore.
  assert.equal((await mod.post('/api/moderazione/iscrizioni', { solo_invito: true })).status, 403);
  assert.equal((await mod.post('/api/moderazione/inviti', { usi: 1 })).status, 403);
  assert.equal((await admin.post('/api/moderazione/iscrizioni', { solo_invito: true })).body.solo_invito, true);
  const inv = await admin.post('/api/moderazione/inviti', { usi: 1, giorni: 10 });
  assert.equal(inv.status, 201);
  assert.match(inv.body.codice, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  // Nel database c'è solo l'hash.
  assert.equal((await amb.db.query('select count(*)::int n from invito where codice_hash = $1', [inv.body.codice])).rows[0].n, 0);

  const c = amb.client();
  const base = { email: 'invitata@esempio.it', nome: 'Genitore Invitato', consensi: CONSENSI };
  let r = await c.post('/api/iscrizione', base);
  assert.deepEqual([r.status, r.body.errore], [422, 'invito_non_valido']);
  r = await c.post('/api/iscrizione', { ...base, invito: 'AAAAA-BBBBB' });
  assert.equal(r.body.errore, 'invito_non_valido');
  // Il codice si può scrivere minuscolo e senza trattino.
  r = await c.post('/api/iscrizione', { ...base, invito: inv.body.codice.toLowerCase().replace('-', ' ') });
  assert.equal(r.status, 202);
  await amb.entra(c, 'invitata@esempio.it');
  assert.equal((await c.get('/api/sessione')).body.genitore.nome, 'Genitore Invitato');
  const lista = (await admin.get('/api/moderazione/inviti')).body;
  assert.equal(lista.inviti.find((x) => x.id === inv.body.id).usi, 1);
  // Esaurito.
  r = await amb.client().post('/api/iscrizione', { ...base, email: 'seconda@esempio.it', invito: inv.body.codice });
  assert.equal(r.body.errore, 'invito_non_valido');
  // Apertura a tutti senza migrare dati: l'account invitato resta com'è.
  assert.equal((await admin.post('/api/moderazione/iscrizioni', { solo_invito: false })).body.solo_invito, false);
  assert.equal((await amb.client().post('/api/iscrizione', { ...base, email: 'aperta@esempio.it' })).status, 202);
  assert.equal((await c.get('/api/sessione')).body.genitore.nome, 'Genitore Invitato');
});

test('Psicologo: vede solo i casi passati, scrive al genitore, chiede la chiusura; non modera', async () => {
  const a = await amb.iscrivi('caso@esempio.it', 'Genitore Stanco');
  const d = await discussione(a, { argomento: 'emozioni', titolo: 'Sono esausta', testo: 'non ce la faccio più con i compiti' });
  assert.equal((await voce(mod, d.id)).priorita, 'D');
  assert.equal(await voce(psi, d.id), undefined);
  assert.equal((await psi.get(`/api/moderazione/messaggi/${d.id}`)).status, 403);
  // Il moderatore passa il caso: email allo Psicologo senza testo.
  const inizio = Date.now();
  assert.equal((await mod.post(`/api/moderazione/messaggi/${d.id}/passa`)).status, 204);
  const email = posta('psicologo@lucciola.test', inizio);
  assert.equal(email.length, 1);
  assert.doesNotMatch(email[0].testo, /faccio/);
  const v = await voce(psi, d.id);
  assert.equal(v.passata_psicologo, true);
  assert.equal((await psi.get(`/api/moderazione/messaggi/${d.id}`)).body.testo, 'non ce la faccio più con i compiti');
  // Scrive al genitore nel canale team → genitore.
  assert.equal((await psi.post(`/api/moderazione/account/${a.id}/scrivi`, { testo: 'Ciao, sono la psicologa del team. Ti va di scrivermi?' })).status, 201);
  const msg = (await a.get('/api/account/messaggi')).body.messaggi[0];
  assert.equal(msg.modello, 'psicologo');
  assert.match(msg.testo, /psicologa del team/);
  // Non può scrivere a chi non ha un caso passato a lui.
  const altro = await amb.iscrivi('nessuncaso@esempio.it', 'Genitore Tranquillo');
  assert.equal((await psi.post(`/api/moderazione/account/${altro.id}/scrivi`, { testo: 'Ciao' })).status, 403);
  // Non modera: niente azioni, sospensioni, modalità, registro.
  assert.equal((await psi.post(`/api/moderazione/messaggi/${d.id}/azione`, { azione: 'nascondi', motivo: 'caso_delicato' })).status, 403);
  assert.equal((await psi.post(`/api/moderazione/account/${a.id}/sospendi`, { motivo: 'regola_4' })).status, 403);
  assert.equal((await psi.post('/api/moderazione/modalita', { modalita: 'protetta' })).status, 403);
  assert.equal((await psi.get('/api/moderazione/registro')).status, 403);
  // Chiede la chiusura: entra in coda come D; il moderatore chiude e la richiesta si chiude.
  assert.equal((await psi.post(`/api/moderazione/discussioni/${d.id}/richiedi-chiusura`)).status, 201);
  assert.ok((await voce(mod, d.id)).segnalazioni.some((x) => x.origine === 'richiesta_chiusura'));
  assert.equal((await mod.post(`/api/moderazione/discussioni/${d.id}/chiusura`, { chiusa: true, motivo: 'richiesta_psicologo' })).status, 204);
  assert.equal((await voce(mod, d.id)).segnalazioni.some((x) => x.origine === 'richiesta_chiusura'), false);
  assert.equal((await psi.post(`/api/moderazione/discussioni/${d.id}/richiedi-chiusura`)).status, 409);
  // Senza secondo fattore niente coda, anche per lo Psicologo.
  const psi2 = await amb.staff('psi2@lucciola.test', 'specialista', 'Sostituto');
  assert.equal((await psi2.get('/api/moderazione/coda')).body.errore, 'secondo_fattore');
  assert.equal((await psi2.get('/api/sessione')).body.genitore.ruolo, 'specialista');
});

test('Liste A/B modificabili dal pannello senza nuovo rilascio (Psicologo o amministratore)', async () => {
  const liste = (await psi.get('/api/moderazione/liste')).body;
  assert.ok(liste.lista_a.includes('voglio morire'));
  assert.ok(liste.versione);
  const a = await amb.iscrivi('liste@esempio.it', 'Genitore Liste');
  let r = await discussione(a, { titolo: 'Parola nuova', testo: 'mi sento in un baratro' });
  assert.equal(r.rischio, false);
  // Un moderatore legge ma non cambia.
  assert.equal((await mod.post('/api/moderazione/liste', { lista_a: liste.lista_a, lista_b: liste.lista_b })).status, 403);
  const nuova = await psi.post('/api/moderazione/liste', { lista_a: [...liste.lista_a, 'baratr*'], lista_b: liste.lista_b });
  assert.equal(nuova.status, 200);
  assert.ok(nuova.body.lista_a.includes('baratr*'));
  assert.notEqual(nuova.body.versione, liste.versione);
  r = await discussione(a, { titolo: 'Parola nuova due', testo: 'mi sento in un baratro' });
  assert.deepEqual([r.rischio, r.revisione], [true, 'rischio']);
  // Voci non valide e Lista A vuota rifiutate.
  for (const corpo of [{ lista_a: [], lista_b: [] }, { lista_a: ['<script>'], lista_b: [] }, { lista_a: ['a*'], lista_b: [] }, { lista_a: 'voglio morire', lista_b: [] }]) {
    assert.equal((await psi.post('/api/moderazione/liste', corpo)).status, 422, JSON.stringify(corpo));
  }
  assert.ok((await mod.get('/api/moderazione/registro')).body.registro.some((x) => x.azione === 'liste_filtro' && x.motivo === 'revisione_liste'));
  // Si torna alle liste di prima.
  assert.equal((await admin.post('/api/moderazione/liste', { lista_a: liste.lista_a, lista_b: liste.lista_b })).status, 200);
});

test('Team Lucciola: firma del team, etichette, Avvisi del Team aperti solo dal team', async () => {
  const g = await amb.iscrivi('etichette@esempio.it', 'Genitore Curioso');
  // Un genitore non apre discussioni negli Avvisi, ma risponde.
  const no = await g.post('/api/piazza/discussioni', { argomento: 'avvisi', titolo: 'Avviso finto', testo: 'x' });
  assert.deepEqual([no.status, no.body.errore], [403, 'solo_team']);
  assert.equal((await g.post('/api/piazza/discussioni', { argomento: 'avvisi', titolo: 'Avviso', testo: 'x', firma: 'team' })).status, 403);
  const s = (await mod.get('/api/sessione')).body.genitore;
  assert.deepEqual([s.etichetta, s.firma_team], ['moderatore', true]);
  const av = await discussione(mod, { argomento: 'avvisi', titolo: 'Benvenuti nella Piazza', testo: 'Presentatevi in Primi passi.', firma: 'team' });
  assert.equal(av.stato, 'pubblicato');
  const vista = (await g.get(`/api/piazza/discussioni/${av.id}`)).body.discussione;
  assert.deepEqual(vista.autore, { nome: 'Team Lucciola', regione: null, team: true, etichetta: 'team' });
  assert.equal(vista.mio, false);
  assert.equal(JSON.stringify(vista).includes('Sara'), false); // chi ha scritto non si vede
  assert.equal((await mod.get(`/api/piazza/discussioni/${av.id}`)).body.discussione.mio, true);
  assert.equal((await mod.patch(`/api/piazza/messaggi/${av.id}`, { testo: 'Presentatevi in Primi passi, vi aspettiamo.' })).status, 200);
  assert.equal((await g.post(`/api/piazza/discussioni/${av.id}/risposte`, { testo: 'Grazie!' })).status, 201);
  // Etichette "Moderatore" e "Psicologo" accanto al nome.
  const r1 = await mod.post(`/api/piazza/discussioni/${av.id}/risposte`, { testo: 'Ciao a tutti' });
  const r2 = await psi.post(`/api/piazza/discussioni/${av.id}/risposte`, { testo: 'Ci sono anche io' });
  const risposte = (await g.get(`/api/piazza/discussioni/${av.id}`)).body.risposte;
  assert.equal(risposte.find((x) => x.id === r1.body.id).autore.etichetta, 'moderatore');
  assert.equal(risposte.find((x) => x.id === r2.body.id).autore.etichetta, 'specialista');
  // Il messaggio di risposta a un P0 (modello A di LUC-8 §5.2) contiene parole della Lista A: dal team non va in revisione.
  const p0 = await mod.post(`/api/piazza/discussioni/${av.id}/risposte`, { testo: 'Se pensi di farti del male, chiama subito il 112.' });
  assert.deepEqual([p0.body.stato, p0.body.rischio], ['pubblicato', false]);
  // L'account del team non entra mai.
  assert.equal((await amb.client().post('/api/accesso', { email: 'team@piazza.invalid' })).status, 202);
  assert.equal(amb.ultimoLink('team@piazza.invalid'), undefined);
  // Il moderatore non può agire sull'account del team.
  const team = (await amb.db.query(`select id from account where ruolo = 'team'`)).rows[0].id;
  assert.equal((await mod.post(`/api/moderazione/account/${team}/sospendi`, { motivo: 'regola_4' })).status, 403);
});

test('pseudonimo obbligatorio: niente nome e cognome né nomi del team; il nome si cambia', async () => {
  const c = amb.client();
  const base = { email: 'nomi@esempio.it', consensi: CONSENSI };
  for (const nome of ['Anna Rossi', 'Marco De Luca', 'Team Lucciola', 'Moderatrice Sara', 'Psicologo']) {
    assert.equal((await c.post('/api/iscrizione', { ...base, nome })).body?.errore, 'nome_non_valido', nome);
  }
  for (const nome of ['Anna', 'Anna del Nord', 'Mamma stanca', 'Papà curioso']) {
    assert.equal((await c.post('/api/iscrizione', { ...base, nome })).status, 202, nome);
  }
  const g = await amb.iscrivi('rinomina@esempio.it', 'Nome Provvisorio');
  assert.equal((await g.post('/api/account/nome', { nome: 'Giulia Bianchi' })).body.errore, 'nome_non_valido');
  const r = await g.post('/api/account/nome', { nome: 'Lettrice Notturna' });
  assert.equal(r.status, 200);
  assert.equal(r.body.genitore.nome, 'Lettrice Notturna');
  // Il moderatore sostituisce un nome non adatto con "Genitore" + numero e l'autore riceve un messaggio.
  const m = await mod.post(`/api/moderazione/account/${g.id}/nome`, { motivo: 'nome_non_adatto' });
  assert.match(m.body.nome, /^Genitore \d{4}$/);
  assert.equal((await g.get('/api/sessione')).body.genitore.nome, m.body.nome);
  const msg = (await g.get('/api/account/messaggi')).body.messaggi[0];
  assert.equal(msg.modello, 'nome');
  assert.match(msg.testo, new RegExp(m.body.nome));
});

test('revisione dal sito: il messaggio del team porta l\'id del provvedimento', async () => {
  const g = await amb.iscrivi('provvedimento@esempio.it', 'Genitore Rivede');
  const d = await discussione(g);
  // M1 (livello 1-2): nessuna revisione.
  await mod.post(`/api/moderazione/account/${g.id}/messaggio`, { modello: 'M1', dato: 'nome', motivo: 'regola_1' });
  // Rimozione (livello 3): messaggio automatico con il riferimento al registro.
  const az = await mod.post(`/api/moderazione/messaggi/${d.id}/azione`, { azione: 'nascondi', motivo: 'regola_4', livello: 3 });
  // Sospensione (livello 4).
  await mod.post(`/api/moderazione/account/${g.id}/sospendi`, { motivo: 'recidiva', giorni: 2 });
  let { messaggi } = (await g.get('/api/account/messaggi')).body;
  const [sosp, rim, m1] = messaggi;
  assert.deepEqual([sosp.modello, rim.modello, m1.modello], ['sospensione', 'rimozione', 'M1']);
  assert.equal(rim.registro, az.body.registro_id);
  assert.equal(rim.revisione, 'possibile');
  assert.equal(sosp.revisione, 'possibile');
  assert.equal(m1.revisione, null);
  assert.match(rim.testo, /mancanza di rispetto/);
  // Il genitore (anche sospeso) chiede la revisione con il pulsante: il sito manda l'id che ha ricevuto.
  assert.equal((await g.post('/api/account/revisioni', { registro: rim.registro })).status, 201);
  assert.equal((await g.post('/api/account/revisioni', { registro: rim.registro })).status, 409);
  messaggi = (await g.get('/api/account/messaggi')).body.messaggi;
  assert.equal(messaggi.find((x) => x.id === rim.id).revisione, 'chiesta');
  // Decide un'altra persona; il genitore vede l'esito.
  const rev = (await mod2.get('/api/moderazione/revisioni')).body.revisioni.find((x) => x.id === rim.registro);
  assert.ok(rev);
  assert.equal((await mod2.post(`/api/moderazione/revisioni/${rim.registro}`, { esito: 'annullato' })).status, 204);
  messaggi = (await g.get('/api/account/messaggi')).body.messaggi;
  assert.equal(messaggi.find((x) => x.id === rim.id).revisione, 'annullato');
  // Un genitore non può chiedere la revisione di un provvedimento di un altro.
  const altro = await amb.iscrivi('curioso@esempio.it', 'Genitore Ficcanaso');
  assert.equal((await altro.post('/api/account/revisioni', { registro: sosp.registro })).status, 404);
});
