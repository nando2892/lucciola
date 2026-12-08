// Domande allo specialista (LUC-159 §A, LUC-163, LUC-197): invio, limite mensile, filtro e via P0, risposta dello psicologo,
// cancellazione, consenso FAQ, interruttori spenti, conservazione, seed solo in locale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { avviaAmbiente } from './aiuto.js';

const ACCESE = { domandeSpecialista: true, famigliaPlus: true };
// Martedì 15 dicembre 2026 in Italia; il limite si rinnova il 1° gennaio.
const DICEMBRE = () => new Date('2026-12-15T10:00:00Z');

async function psicologo(amb, email = 'psi-dom@lucciola.test') {
  const p = await amb.staff(email, 'specialista', 'Psicologa');
  await p.secondoFattore();
  return p;
}

test('invio: la domanda va nella coda dello psicologo, che la vede senza sapere chi l\'ha scritta', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('dom-invio@esempio.it', 'Genitore Dom');
    assert.deepEqual((await g.get('/api/domande/stato')).body,
      { disponibile: true, famiglia_plus: true, limite: 2, usate: 0, rimaste: 2, rinnovo: '2027-01-01', specialista: null });
    const r = await g.post('/api/domande', { testo: 'Come posso aiutare mio figlio a fare i compiti senza litigare?' });
    assert.equal(r.status, 201);
    assert.deepEqual([r.body.stato, r.body.rischio], ['in_attesa', false]);
    // Solo i campi previsti, testo al massimo 1000 caratteri; mai campi sul bambino.
    for (const c of [{ testo: '' }, { testo: 'a'.repeat(1001) }, { testo: 'Domanda', eta_bambino: 8 }, { testo: 'Domanda', consenso_faq: 'si' }, {}]) {
      assert.equal((await g.post('/api/domande', c)).status, 422, JSON.stringify(c).slice(0, 40));
    }
    const colonne = (await amb.db.query(`select column_name from information_schema.columns where table_name = 'domanda_psicologo'`)).rows.map((x) => x.column_name);
    assert.equal(colonne.some((c) => /bambin|figli|nome|eta/.test(c)), false);

    const mie = (await g.get('/api/domande')).body.domande;
    assert.equal(mie.length, 1);
    assert.deepEqual([mie[0].stato, mie[0].consenso_faq, mie[0].risposta], ['in_attesa', false, null]);

    const p = await psicologo(amb);
    // Chi risponde (LUC-207, docs/bozze-ia-specialista.md §2.4): solo uno specialista attivo con l'Albo, solo nome e professione.
    // Dopo LUC-204 lo specialista ha sempre l'Albo: per il caso "senza Albo" (account di prima) si toglie il vincolo, come in bozze-ia.test.js.
    await amb.db.esegui('alter table account drop constraint account_specialista_albo');
    await amb.db.query(`update account set albo = null where email = 'psi-dom@lucciola.test'`);
    assert.equal((await g.get('/api/domande/stato')).body.specialista, null);
    await amb.db.query(`update account set albo = 'Ordine degli Psicologi del Lazio n. 12345' where email = 'psi-dom@lucciola.test'`);
    assert.deepEqual((await g.get('/api/domande/stato')).body.specialista, { nome: 'Psicologa', professione: 'psicologo' });
    const coda = (await p.get('/api/specialista/domande')).body.domande;
    assert.equal(coda.length, 1);
    assert.equal(coda[0].testo, 'Come posso aiutare mio figlio a fare i compiti senza litigare?');
    assert.equal(JSON.stringify(coda).includes('dom-invio@esempio.it') || JSON.stringify(coda).includes(g.id) || JSON.stringify(coda).includes('Genitore Dom'), false);
    // Un moderatore, un amministratore e un genitore non entrano nella coda dello psicologo.
    const mod = await amb.staff('mod-dom@lucciola.test');
    await mod.secondoFattore();
    const admin = await amb.staff('admin-dom@lucciola.test', 'amministratore', 'Responsabile');
    await admin.secondoFattore();
    for (const c of [mod, admin, g]) assert.equal((await c.get('/api/specialista/domande')).status, 403);
    // Lo psicologo senza secondo fattore: 401.
    const senza = await amb.staff('psi-senza@lucciola.test', 'specialista', 'Psicologa due');
    assert.deepEqual([(await senza.get('/api/specialista/domande')).status, (await senza.get('/api/specialista/domande')).body.errore], [401, 'secondo_fattore']);
  } finally {
    await amb.chiudi();
  }
});

test('limite: 2 domande al mese per famiglia (configurabile), errore chiaro; una domanda rifiutata non conta', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('dom-limite@esempio.it', 'Genitore Limite');
    const a = await g.post('/api/domande', { testo: 'Prima domanda sulla lettura ad alta voce.' });
    assert.equal((await g.post('/api/domande', { testo: 'Seconda domanda sul PDP.' })).status, 201);
    const oltre = await g.post('/api/domande', { testo: 'Terza domanda sui compiti.' });
    assert.equal(oltre.status, 429);
    assert.deepEqual(oltre.body, { errore: 'limite_domande', limite: 2, rinnovo: '2027-01-01' });
    assert.deepEqual((await g.get('/api/domande/stato')).body.rimaste, 0);
    // Cancellare una domanda non restituisce il posto.
    assert.equal((await g.del(`/api/domande/${a.body.id}`)).status, 204);
    assert.equal((await g.post('/api/domande', { testo: 'Terza domanda sui compiti.' })).status, 429);
    // Un'altra famiglia ha il suo limite.
    const altra = await amb.iscrivi('dom-limite2@esempio.it', 'Genitore Altro');
    assert.equal((await altra.post('/api/domande', { testo: 'Domanda sulla scrittura.' })).status, 201);
    // Rifiutata dallo psicologo → il posto torna.
    const p = await psicologo(amb);
    const seconda = (await g.get('/api/domande')).body.domande.find((d) => d.testo === 'Seconda domanda sul PDP.');
    assert.equal((await p.post(`/api/specialista/domande/${seconda.id}/rifiuta`, { motivo: 'fuori_ambito' })).status, 204);
    assert.equal((await g.get('/api/domande/stato')).body.rimaste, 1);
    assert.equal((await g.post('/api/domande', { testo: 'Domanda nuova sulla lettura.' })).status, 201);
  } finally {
    await amb.chiudi();
  }

  // Il numero si cambia dalla configurazione (DOMANDE_AL_MESE).
  const amb3 = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE, domandeAlMese: 3 });
  try {
    const g = await amb3.iscrivi('dom-tre@esempio.it', 'Genitore Tre');
    for (let i = 1; i <= 3; i++) assert.equal((await g.post('/api/domande', { testo: `Domanda numero ${i} sui compiti.` })).status, 201);
    assert.equal((await g.post('/api/domande', { testo: 'Quarta domanda.' })).status, 429);
  } finally {
    await amb3.chiudi();
  }
});

test('filtro: dati identificativi da togliere; Lista B caso delicato; Lista A nella via P0 e non nella coda dello psicologo', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('dom-filtro@esempio.it', 'Genitore Filtro');
    const dati = await g.post('/api/domande', { testo: 'Mia figlia Giulia va alla scuola Manzoni e non vuole leggere. Scrivetemi a dom@esempio.it' });
    assert.equal(dati.status, 422);
    assert.equal(dati.body.errore, 'domanda_con_dati');
    assert.ok(dati.body.dati.includes('nome') && dati.body.dati.includes('email'));
    assert.equal((await g.get('/api/domande/stato')).body.usate, 0); // non conta nel limite

    // Lista A: riquadro di urgenza subito (rischio:true), P0 con allerta al reperibile, mai il testo nell'email.
    const p0 = await g.post('/api/domande', { testo: 'Non ce la faccio più, a volte vorrei farla finita.' });
    assert.deepEqual([p0.status, p0.body.stato, p0.body.rischio], [201, 'urgente', true]);
    assert.ok(amb.posta.inviate.some((m) => m.a === 'reperibile@lucciola.test' && m.testo.includes(`#domanda=${p0.body.id}`)));
    assert.equal(amb.posta.inviate.some((m) => m.testo.includes('finita')), false);
    assert.equal((await g.get('/api/domande/stato')).body.usate, 0); // la sicurezza non consuma il limite

    const p = await psicologo(amb);
    assert.deepEqual((await p.get('/api/specialista/domande')).body.domande, []);
    assert.equal((await p.get(`/api/specialista/domande/${p0.body.id}`)).status, 404);
    assert.equal((await p.post(`/api/specialista/domande/${p0.body.id}/risposta`, { testo: 'Risposta' })).status, 404);

    const mod = await amb.staff('mod-filtro@lucciola.test');
    await mod.secondoFattore();
    const voce = (await mod.get('/api/moderazione/coda')).body.coda.find((v) => v.domanda_id === p0.body.id);
    assert.equal(voce.priorita, 'P0');
    assert.equal(voce.messaggio_id, null);
    assert.deepEqual([voce.domanda.testo, voce.domanda.contenuto_forte, voce.domanda.autore.id], [null, true, g.id]);
    assert.equal((await mod.get(`/api/moderazione/messaggi/${p0.body.id}`)).body.testo, 'Non ce la faccio più, a volte vorrei farla finita.');
    // Stessi tempi dei P0: richiamo dopo 30 minuti, "Prendo io", "Passa allo Psicologo", lo Psicologo scrive al genitore.
    await amb.db.query(`update segnalazione set creata_il = now() - interval '31 minutes' where domanda_id = $1`, [p0.body.id]);
    assert.deepEqual(await amb.piazza.controllaP0(), [{ domanda_id: p0.body.id, tipo: 'p0_30' }]);
    assert.equal((await mod.post(`/api/moderazione/messaggi/${p0.body.id}/prendi`)).status, 204);
    assert.equal((await mod.post(`/api/moderazione/messaggi/${p0.body.id}/passa`)).status, 204);
    assert.ok((await p.get('/api/moderazione/coda')).body.coda.some((v) => v.domanda_id === p0.body.id));
    assert.equal((await p.post(`/api/moderazione/account/${g.id}/scrivi`, { testo: 'Ti abbiamo letto. Ti scriviamo noi.' })).status, 201);
    assert.equal((await mod.post(`/api/moderazione/messaggi/${p0.body.id}/chiudi`, { esito: 'provvedimenti', motivo: 'rischio_p0' })).status, 204);

    // Lista A anche oltre il limite e con dati identificativi: la domanda passa comunque (sicurezza prima).
    await g.post('/api/domande', { testo: 'Domanda sulla lettura.' });
    await g.post('/api/domande', { testo: 'Domanda sulla scrittura.' });
    const oltre = await g.post('/api/domande', { testo: 'Mio figlio Marco dice che vuole morire.' });
    assert.deepEqual([oltre.status, oltre.body.rischio], [201, true]);

    // Lista B → caso delicato nella coda dello psicologo.
    const g2 = await amb.iscrivi('dom-b@esempio.it', 'Genitore Bi');
    const b = await g2.post('/api/domande', { testo: 'Mio figlio piange ogni sera prima dei compiti e dice che è stupido. Come lo aiuto?' });
    assert.deepEqual([b.status, b.body.stato, b.body.rischio], [201, 'in_attesa', false]);
    const vb = (await p.get('/api/specialista/domande')).body.domande.find((d) => d.id === b.body.id);
    assert.equal(vb.caso_delicato, true);
  } finally {
    await amb.chiudi();
  }
});

test('risposta dello psicologo: prendi, rispondi, il genitore legge; rifiuto con motivo da lista fissa', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('dom-risposta@esempio.it', 'Genitore Risp');
    const d1 = (await g.post('/api/domande', { testo: 'Cosa chiedere alla scuola per il PDP?' })).body.id;
    const d2 = (await g.post('/api/domande', { testo: 'Che voto prenderà mio figlio in pagella?' })).body.id;
    const p = await psicologo(amb);
    assert.equal((await p.get(`/api/specialista/domande/${d1}`)).body.domanda.testo, 'Cosa chiedere alla scuola per il PDP?');
    assert.equal((await p.post(`/api/specialista/domande/${d1}/prendi`)).status, 204);
    const presa = (await p.get('/api/specialista/domande')).body.domande.find((d) => d.id === d1);
    assert.deepEqual([presa.stato, presa.presa_da], ['presa', 'Psicologa']);
    assert.equal((await p.post(`/api/specialista/domande/${d1}/risposta`, { testo: '' })).status, 422);
    assert.equal((await p.post(`/api/specialista/domande/${d1}/risposta`, { testo: 'a'.repeat(4001) })).status, 422);
    assert.equal((await p.post(`/api/specialista/domande/${d1}/risposta`, { testo: 'Potete chiedere un incontro con il team docenti.' })).status, 204);
    const di = await p.post(`/api/specialista/domande/${d1}/risposta`, { testo: 'Di nuovo' });
    assert.deepEqual([di.status, di.body.errore], [409, 'domanda_chiusa']);
    // Fuori dalla coda una volta risolta.
    assert.equal((await p.get('/api/specialista/domande')).body.domande.some((d) => d.id === d1), false);

    // Rifiuto: solo codici fissi.
    assert.equal((await p.post(`/api/specialista/domande/${d2}/rifiuta`, { motivo: 'perché sì' })).status, 422);
    assert.equal((await p.post(`/api/specialista/domande/${d2}/rifiuta`, { motivo: 'fuori_ambito', nota: 'x' })).status, 422);
    assert.equal((await p.post(`/api/specialista/domande/${d2}/rifiuta`, { motivo: 'fuori_ambito' })).status, 204);

    const letta = (await g.get(`/api/domande/${d1}`)).body.domanda;
    assert.deepEqual([letta.stato, letta.risposta, letta.risposta_da], ['risposta', 'Potete chiedere un incontro con il team docenti.', 'Psicologa · Albo Lazio n. 1']);
    assert.ok(letta.letta_il);
    const rif = (await g.get(`/api/domande/${d2}`)).body.domanda;
    assert.deepEqual([rif.stato, rif.motivo_rifiuto, rif.risposta], ['rifiutata', 'fuori_ambito', null]);
    // Un altro genitore non legge le domande altrui.
    const altro = await amb.iscrivi('dom-altro@esempio.it', 'Genitore Altro');
    assert.equal((await altro.get(`/api/domande/${d1}`)).status, 404);
    assert.deepEqual((await altro.get('/api/domande')).body.domande, []);
  } finally {
    await amb.chiudi();
  }
});

test('cancellazione: il genitore cancella domanda e risposta; export e cancellazione dell\'account le comprendono', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('dom-canc@esempio.it', 'Genitore Canc');
    const d = (await g.post('/api/domande', { testo: 'Come spiego la dislessia ai nonni?' })).body.id;
    const p = await psicologo(amb);
    await p.post(`/api/specialista/domande/${d}/risposta`, { testo: 'Con parole semplici, e con esempi.' });
    const altro = await amb.iscrivi('dom-canc2@esempio.it', 'Genitore Altro');
    assert.equal((await altro.del(`/api/domande/${d}`)).status, 404);
    const esportati = (await g.get('/api/account/dati')).body;
    assert.deepEqual(esportati.domande_specialista.map((x) => [x.testo, x.risposta]), [['Come spiego la dislessia ai nonni?', 'Con parole semplici, e con esempi.']]);
    assert.equal((await g.del(`/api/domande/${d}`)).status, 204);
    assert.equal((await amb.db.query('select count(*)::int n from domanda_psicologo where id = $1', [d])).rows[0].n, 0);
    assert.equal((await g.get(`/api/domande/${d}`)).status, 404);

    // Una domanda P0 cancellata chiude la sua voce nella coda dei moderatori.
    const p0 = (await g.post('/api/domande', { testo: 'Ho pensieri di suicidio.' })).body.id;
    assert.equal((await g.del(`/api/domande/${p0}`)).status, 204);
    const mod = await amb.staff('mod-canc@lucciola.test');
    await mod.secondoFattore();
    assert.equal((await mod.get('/api/moderazione/coda')).body.coda.some((v) => v.domanda_id === p0), false);
    assert.equal((await amb.db.query(`select count(*)::int n from segnalazione where esito = 'messaggio_cancellato' and chiusa_il is not null`)).rows[0].n, 1);

    // Cancellando l'account spariscono anche domande e conteggio del mese.
    await g.post('/api/domande', { testo: 'Ultima domanda prima di andare via.' });
    assert.equal((await g.del('/api/account')).status, 204);
    for (const t of ['domanda_psicologo', 'domanda_mese']) {
      assert.equal((await amb.db.query(`select count(*)::int n from ${t} where account_id = $1`, [g.id])).rows[0].n, 0, t);
    }
  } finally {
    await amb.chiudi();
  }
});

test('consenso FAQ: separato, spento di default, si attiva e si revoca; lo psicologo lo vede', async () => {
  const amb = await avviaAmbiente({ ...ACCESE, adesso: DICEMBRE });
  try {
    const g = await amb.iscrivi('dom-faq@esempio.it', 'Genitore Faq');
    const d = (await g.post('/api/domande', { testo: 'Quanto tempo di compiti è giusto?' })).body.id;
    assert.equal((await g.get(`/api/domande/${d}`)).body.domanda.consenso_faq, false);
    for (const c of [{}, { consenso_faq: 'si' }, { consenso_faq: true, altro: 1 }]) {
      assert.equal((await g.post(`/api/domande/${d}/consenso`, c)).status, 422);
    }
    const si = await g.post(`/api/domande/${d}/consenso`, { consenso_faq: true });
    assert.equal(si.status, 200);
    assert.equal(si.body.consenso_faq, true);
    assert.ok(si.body.consenso_faq_il);
    const p = await psicologo(amb);
    assert.equal((await p.get('/api/specialista/domande')).body.domande[0].consenso_faq, true);
    const no = await g.post(`/api/domande/${d}/consenso`, { consenso_faq: false });
    assert.deepEqual(no.body, { consenso_faq: false, consenso_faq_il: null });
    // Si può dare già all'invio.
    const d2 = (await g.post('/api/domande', { testo: 'Come scelgo un buon doposcuola?', consenso_faq: true })).body.id;
    assert.equal((await g.get(`/api/domande/${d2}`)).body.domanda.consenso_faq, true);
    // Solo sulle proprie domande.
    const altro = await amb.iscrivi('dom-faq2@esempio.it', 'Genitore Altro');
    assert.equal((await altro.post(`/api/domande/${d}/consenso`, { consenso_faq: true })).status, 404);
  } finally {
    await amb.chiudi();
  }
});

// ---------- Scadenza di 72 ore, ritardo e coda dello psicologo (LUC-183, docs/domande-psicologo.md §2) ----------
// Orologio finto: si sposta in avanti con avanti(ore).
function orologio(inizio = '2026-12-15T10:00:00Z') {
  let t = new Date(inizio).getTime();
  return { adesso: () => new Date(t), avanti: (ore) => { t += ore * 3600_000; } };
}
const ORE = 3600_000;
const DELICATA = 'Mio figlio piange ogni sera prima dei compiti e dice che è stupido. Come lo aiuto?';
const iso = (v) => new Date(v).toISOString();

test('scadenza: 72 ore dall\'invio (24 per le delicate); coda con le delicate in cima, poi per scadenza', async () => {
  const o = orologio();
  const amb = await avviaAmbiente({ ...ACCESE, adesso: o.adesso });
  try {
    const t0 = o.adesso().getTime();
    const g1 = await amb.iscrivi('dom-scad1@esempio.it', 'Genitore Uno');
    const g2 = await amb.iscrivi('dom-scad2@esempio.it', 'Genitore Due');
    const g3 = await amb.iscrivi('dom-scad3@esempio.it', 'Genitore Tre');
    const n1 = (await g1.post('/api/domande', { testo: 'Come organizzo i compiti del pomeriggio?' })).body.id;
    o.avanti(1);
    const n2 = (await g2.post('/api/domande', { testo: 'Va bene leggere insieme la sera?' })).body.id;
    o.avanti(1);
    const b = (await g3.post('/api/domande', { testo: DELICATA })).body.id;
    // La Lista A non ha scadenza: segue i tempi dei P0.
    const p0 = (await g1.post('/api/domande', { testo: 'Ho pensieri di suicidio.' })).body.id;

    // Il genitore vede la scadenza, e che non è in ritardo.
    const mie = (await g1.get('/api/domande')).body.domande;
    const m1 = mie.find((d) => d.id === n1);
    assert.deepEqual([iso(m1.scade_il), m1.in_ritardo], [new Date(t0 + 72 * ORE).toISOString(), false]);
    assert.equal(mie.find((d) => d.id === p0).scade_il, null);

    const p = await psicologo(amb);
    const coda = (await p.get('/api/specialista/domande')).body.domande;
    assert.deepEqual(coda.map((d) => d.id), [b, n1, n2]);
    const [cb, c1, c2] = coda;
    assert.deepEqual([iso(cb.scade_il), cb.minuti_alla_scadenza, cb.in_ritardo], [new Date(t0 + 26 * ORE).toISOString(), 24 * 60, false]);
    assert.deepEqual([c1.minuti_alla_scadenza, c1.ore_attesa, c1.in_ritardo], [70 * 60, 2, false]);
    assert.equal(c2.minuti_alla_scadenza, 71 * 60);
    assert.equal(JSON.stringify(coda).includes(g1.id), false);

    // Il numero di ore viene dalla configurazione.
    amb.config.oreRispostaDomande = { normale: 48, delicata: 12 };
    const n3 = (await g2.post('/api/domande', { testo: 'Quanto deve durare la pausa dai compiti?' })).body.id;
    assert.equal((await p.get(`/api/specialista/domande/${n3}`)).body.domanda.minuti_alla_scadenza, 48 * 60);
  } finally {
    await amb.chiudi();
  }
});

test('ritardo: alla scadenza senza risposta non conta nel limite, il genitore lo sa, lo psicologo risponde comunque', async () => {
  const o = orologio();
  const amb = await avviaAmbiente({ ...ACCESE, adesso: o.adesso });
  try {
    const g = await amb.iscrivi('dom-ritardo@esempio.it', 'Genitore Ritardo');
    const a = (await g.post('/api/domande', { testo: 'Prima domanda sui compiti.' })).body.id;
    o.avanti(2);
    const b = (await g.post('/api/domande', { testo: 'Seconda domanda sulla lettura.' })).body.id;
    assert.equal((await g.post('/api/domande', { testo: 'Terza domanda.' })).status, 429);

    // Prima della scadenza: niente ritardo, il limite resta pieno.
    o.avanti(72 - 2 - 1 / 60); // un minuto prima delle 72 ore della prima
    assert.equal((await g.get('/api/domande/stato')).body.rimaste, 0);
    assert.equal((await g.get('/api/domande')).body.domande.some((d) => d.in_ritardo), false);
    const p = await psicologo(amb);
    assert.equal((await p.get('/api/specialista/domande')).body.domande.find((d) => d.id === a).minuti_alla_scadenza, 1);

    // Alla scadenza: in ritardo, il posto torna. La seconda non è ancora scaduta.
    o.avanti(1 / 60);
    assert.equal((await g.get('/api/domande/stato')).body.rimaste, 1);
    const mie = (await g.get('/api/domande')).body.domande;
    assert.deepEqual([mie.find((d) => d.id === a).in_ritardo, mie.find((d) => d.id === b).in_ritardo], [true, false]);
    assert.equal((await g.get(`/api/domande/${a}`)).body.domanda.in_ritardo, true);
    // Il posto torna una volta sola, anche leggendo di nuovo.
    await g.get('/api/domande/stato');
    assert.equal((await g.get('/api/domande/stato')).body.rimaste, 1);
    const c = (await g.post('/api/domande', { testo: 'Terza domanda, al posto di quella in ritardo.' })).body.id;
    assert.equal((await g.get('/api/domande/stato')).body.rimaste, 0);

    // Nella coda: "in ritardo", e per scadenza resta prima delle domande non ancora scadute.
    const coda = (await p.get('/api/specialista/domande')).body.domande;
    assert.deepEqual(coda.map((d) => d.id), [a, b, c]);
    assert.deepEqual([coda[0].in_ritardo, coda[0].minuti_alla_scadenza], [true, 0]);

    // Risposta in ritardo: arriva, resta segnata in ritardo, il posto non torna due volte.
    o.avanti(5);
    assert.equal((await p.post(`/api/specialista/domande/${a}/risposta`, { testo: 'Ci scusiamo per l\'attesa. Provate a dividere i compiti in pezzi.' })).status, 204);
    const letta = (await g.get(`/api/domande/${a}`)).body.domanda;
    assert.deepEqual([letta.stato, letta.in_ritardo], ['risposta', true]);
    // Rifiutare una domanda in ritardo non restituisce un secondo posto.
    assert.equal((await g.get('/api/domande')).body.domande.find((d) => d.id === b).in_ritardo, true);
    assert.equal((await p.post(`/api/specialista/domande/${b}/rifiuta`, { motivo: 'fuori_ambito' })).status, 204);
    assert.equal((await amb.db.query('select numero from domanda_mese where account_id = $1', [g.id])).rows[0].numero, 1);
    assert.equal((await g.get('/api/domande/stato')).body.rimaste, 1);

    // Report del mese: solo numeri.
    const mod = await amb.staff('mod-ritardo@lucciola.test');
    await mod.secondoFattore();
    assert.deepEqual((await mod.get('/api/moderazione/report?mese=2026-12')).body.domande,
      { ricevute: 3, con_risposta: 2, ore_medie_risposta: 76, in_ritardo: 2, in_ritardo_delicate: 0, ore_medie_ritardo: 4 });
    assert.equal((await mod.get('/api/moderazione/report?mese=dicembre')).status, 422);
  } finally {
    await amb.chiudi();
  }
});

test('domanda delicata: in ritardo dopo 24 ore, sempre in cima alla coda', async () => {
  const o = orologio();
  const amb = await avviaAmbiente({ ...ACCESE, adesso: o.adesso });
  try {
    const g = await amb.iscrivi('dom-del@esempio.it', 'Genitore Normale');
    const gd = await amb.iscrivi('dom-del2@esempio.it', 'Genitore Delicato');
    const n = (await g.post('/api/domande', { testo: 'Come scelgo i libri per l\'estate?' })).body.id;
    o.avanti(10);
    const d = (await gd.post('/api/domande', { testo: DELICATA })).body.id;
    const p = await psicologo(amb);

    o.avanti(24 - 1 / 60);
    let coda = (await p.get('/api/specialista/domande')).body.domande;
    assert.deepEqual(coda.map((x) => [x.id, x.in_ritardo]), [[d, false], [n, false]]);
    assert.equal((await gd.get('/api/domande/stato')).body.rimaste, 1);

    o.avanti(1 / 60);
    coda = (await p.get('/api/specialista/domande')).body.domande;
    assert.deepEqual(coda.map((x) => [x.id, x.in_ritardo]), [[d, true], [n, false]]);
    assert.equal((await gd.get('/api/domande/stato')).body.rimaste, 2);
    assert.equal((await gd.get(`/api/domande/${d}`)).body.domanda.in_ritardo, true);

    // Anche quando la domanda normale è scaduta, la delicata resta in cima.
    o.avanti(72);
    coda = (await p.get('/api/specialista/domande')).body.domande;
    assert.deepEqual(coda.map((x) => [x.id, x.in_ritardo]), [[d, true], [n, true]]);
    assert.equal((await p.post(`/api/specialista/domande/${d}/risposta`, { testo: 'Ci scusiamo per l\'attesa. Parlatene con chi lo segue.' })).status, 204);
    const mod = await amb.staff('mod-del@lucciola.test');
    await mod.secondoFattore();
    const r = (await mod.get('/api/moderazione/report?mese=2026-12')).body.domande;
    assert.deepEqual([r.in_ritardo, r.in_ritardo_delicate, r.ore_medie_risposta, r.ore_medie_ritardo], [2, 1, 96, 53]);
  } finally {
    await amb.chiudi();
  }
});

// ---------- Promemoria a 48 ore e sostituto a 60 (LUC-181) ----------

test('promemoria a 48 ore e sostituto a 60: una volta sola, senza testo, nuovo tentativo se l\'email non parte', async () => {
  const o = orologio();
  const amb = await avviaAmbiente({ ...ACCESE, adesso: o.adesso, sostitutiSpecialista: ['sostituto@lucciola.test'] });
  const dom = amb.app.domande;
  const email = (a) => amb.posta.inviate.filter((m) => m.a === a && /Domande dei genitori/.test(m.oggetto));
  try {
    const g = await amb.iscrivi('dom-prom@esempio.it', 'Genitore Promemoria');
    const TESTO = 'Come organizzo i compiti quando è stanco?';
    const a = (await g.post('/api/domande', { testo: TESTO })).body.id;
    o.avanti(1);
    const b = (await g.post('/api/domande', { testo: 'Va bene leggere insieme la sera?' })).body.id;

    // Prima delle 48 ore: niente.
    o.avanti(47 - 1 / 60);
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [] });

    // 48 ore: promemoria agli psicologi per la prima, una volta sola.
    o.avanti(1 / 60);
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [a], sostituto: [] });
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [] });
    const [prom] = email('psicologo@lucciola.test');
    assert.equal(email('psicologo@lucciola.test').length, 1);
    assert.match(prom.testo, /da 48 ore\. Mancano 24 ore/);
    assert.match(prom.testo, /\/specialista\//);
    assert.equal(prom.testo.includes(TESTO), false);
    assert.equal(JSON.stringify(amb.posta.inviate).includes(TESTO), false);

    // La seconda ha già una risposta prima delle 48 ore: niente promemoria.
    const p = await psicologo(amb);
    assert.equal((await p.post(`/api/specialista/domande/${b}/risposta`, { testo: 'Sì, leggere insieme aiuta.' })).status, 204);

    // 60 ore: passa anche al sostituto, lo sa il responsabile; nella coda si vede.
    o.avanti(12);
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [a] });
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [] });
    for (const a2 of ['sostituto@lucciola.test', 'responsabile@lucciola.test']) {
      const m = email(a2);
      assert.equal(m.length, 1, a2);
      assert.match(m[0].testo, /da 60 ore\. Mancano 12 ore[\s\S]*sostituto/);
      assert.equal(m[0].testo.includes(TESTO), false);
    }
    assert.equal(email('psicologo@lucciola.test').length, 1);
    const coda = (await p.get('/api/specialista/domande')).body.domande;
    assert.deepEqual(coda.map((d) => [d.id, d.al_sostituto]), [[a, true]]);

    // Risposta dopo la scadenza: il genitore vede che è arrivata in ritardo (app: genitori.app.domande.ritardo.risposta).
    o.avanti(13);
    assert.equal((await p.post(`/api/specialista/domande/${a}/risposta`, { testo: 'Ci scusiamo per l\'attesa. Fate pause brevi.' })).status, 204);
    const letta = (await g.get(`/api/domande/${a}`)).body.domanda;
    assert.deepEqual([letta.stato, letta.in_ritardo], ['risposta', true]);
    assert.equal((await g.get(`/api/domande/${b}`)).body.domanda.in_ritardo, false);
  } finally {
    await amb.chiudi();
  }
});

test('promemoria e sostituto: le delicate a 16 e 20 ore; senza indirizzi o con l\'email che non parte si riprova', async () => {
  const o = orologio();
  const amb = await avviaAmbiente({ ...ACCESE, adesso: o.adesso, specialisti: [], sostitutiSpecialista: ['sostituto@lucciola.test'] });
  const dom = amb.app.domande;
  try {
    const g = await amb.iscrivi('dom-prom-del@esempio.it', 'Genitore Delicato');
    const d = (await g.post('/api/domande', { testo: DELICATA })).body.id;

    o.avanti(16 - 1 / 60);
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [] });
    // 16 ore: il promemoria tocca, ma SPECIALISTI_EMAIL è vuota → non parte e resta da fare.
    o.avanti(1 / 60);
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [] });
    amb.config.specialisti = ['psicologo@lucciola.test'];
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [d], sostituto: [] });

    // 20 ore: la prima volta l'email non parte, la seconda sì.
    o.avanti(4);
    const invia = amb.posta.invia;
    amb.posta.invia = async () => { throw new Error('SMTP non raggiungibile'); };
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [] });
    amb.posta.invia = invia;
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [d] });
    assert.match(amb.posta.inviate.find((m) => m.a === 'sostituto@lucciola.test').testo, /da 20 ore\. Mancano 4 ore/);

    // La Lista A non ha scadenza: segue i P0 dei moderatori, mai questi avvisi.
    await g.post('/api/domande', { testo: 'Ho pensieri di suicidio.' });
    o.avanti(100);
    assert.deepEqual(await dom.controllaScadenze(), { promemoria: [], sostituto: [] });
  } finally {
    await amb.chiudi();
  }
});

test('sostituto: se non è nominato, a 60 ore la domanda passa alla persona reperibile, con il responsabile', async () => {
  const o = orologio();
  const amb = await avviaAmbiente({ ...ACCESE, adesso: o.adesso, sostitutiSpecialista: [] });
  try {
    const g = await amb.iscrivi('dom-reper@esempio.it', 'Genitore Reperibile');
    const TESTO = 'Come lo aiuto con le tabelline?';
    const a = (await g.post('/api/domande', { testo: TESTO })).body.id;
    o.avanti(60);
    assert.deepEqual(await amb.app.domande.controllaScadenze(), { promemoria: [a], sostituto: [a] });
    const avvisi = amb.posta.inviate.filter((m) => /Manca il sostituto/.test(m.oggetto));
    assert.deepEqual(avvisi.map((m) => m.a).sort(), ['reperibile@lucciola.test', 'responsabile@lucciola.test']);
    assert.match(avvisi[0].testo, /persona reperibile/);
    assert.equal(avvisi.some((m) => m.testo.includes(TESTO)), false);
    const p = await psicologo(amb);
    assert.equal((await p.get('/api/specialista/domande')).body.domande[0].al_sostituto, true);
  } finally {
    await amb.chiudi();
  }
});

test('promemoria e sostituto: niente con le domande spente', async () => {
  const o = orologio();
  const amb = await avviaAmbiente({ ...ACCESE, adesso: o.adesso });
  try {
    const g = await amb.iscrivi('dom-prom-off@esempio.it', 'Genitore Spento');
    await g.post('/api/domande', { testo: 'Come organizzo il diario?' });
    amb.config.domandeSpecialista = false;
    o.avanti(70);
    assert.deepEqual(await amb.app.domande.controllaScadenze(), { promemoria: [], sostituto: [] });
    assert.equal(amb.posta.inviate.some((m) => /Domande dei genitori/.test(m.oggetto)), false);
  } finally {
    await amb.chiudi();
  }
});

test('interruttori spenti: niente invio né coda dello psicologo; leggere, cancellare e revocare restano possibili', async () => {
  // Di default (produzione) domandeSpecialista è spento.
  const amb = await avviaAmbiente({ adesso: DICEMBRE });
  try {
    assert.equal(amb.config.domandeSpecialista, false);
    assert.equal(amb.config.famigliaPlus, true);
    const g = await amb.iscrivi('dom-spento@esempio.it', 'Genitore Spento');
    assert.deepEqual((await g.get('/api/domande/stato')).body,
      { disponibile: false, famiglia_plus: true, limite: 2, usate: 0, rimaste: 0, rinnovo: null });
    const r = await g.post('/api/domande', { testo: 'Domanda' });
    assert.deepEqual([r.status, r.body.errore], [503, 'non_disponibile']);
    const p = await psicologo(amb);
    assert.deepEqual([(await p.get('/api/specialista/domande')).status, (await p.get('/api/specialista/domande')).body.errore], [503, 'non_disponibile']);
    // Con una domanda già salvata (interruttore spento dopo l'invio), i diritti del genitore restano.
    amb.config.domandeSpecialista = true;
    const d = (await g.post('/api/domande', { testo: 'Domanda prima dello spegnimento.', consenso_faq: true })).body.id;
    amb.config.domandeSpecialista = false;
    assert.equal((await g.get('/api/domande')).body.domande.length, 1);
    assert.equal((await g.get(`/api/domande/${d}`)).status, 200);
    assert.equal((await g.post(`/api/domande/${d}/consenso`, { consenso_faq: false })).status, 200);
    assert.equal((await p.post(`/api/specialista/domande/${d}/risposta`, { testo: 'Risposta' })).status, 503);
    assert.equal((await g.del(`/api/domande/${d}`)).status, 204);

    // famigliaPlus spento: la funzione non c'è nemmeno con domandeSpecialista acceso.
    amb.config.domandeSpecialista = true;
    amb.config.famigliaPlus = false;
    assert.deepEqual([(await g.get('/api/domande/stato')).body.disponibile, (await g.get('/api/domande/stato')).body.famiglia_plus], [false, false]);
    assert.equal((await g.post('/api/domande', { testo: 'Domanda' })).status, 503);
    assert.equal((await p.get('/api/specialista/domande')).status, 503);
  } finally {
    await amb.chiudi();
  }
});

test('configurazione: domande spente di default, accese da DOMANDE_SPECIALISTA=1 (o dal vecchio DOMANDE_PSICOLOGO=1); famigliaPlus attivo salvo FAMIGLIA_PLUS=0', async () => {
  const { leggiConfig } = await import('../src/config.js');
  assert.deepEqual([leggiConfig({}).domandeSpecialista, leggiConfig({}).famigliaPlus, leggiConfig({}).domandeAlMese], [false, true, 2]);
  const c = leggiConfig({ DOMANDE_SPECIALISTA: '1', FAMIGLIA_PLUS: '0', DOMANDE_AL_MESE: '4' });
  assert.deepEqual([c.domandeSpecialista, c.famigliaPlus, c.domandeAlMese], [true, false, 4]);
  // I nomi di prima (LUC-197) valgono ancora, così un server già configurato non si spegne da solo.
  const vecchi = leggiConfig({ DOMANDE_PSICOLOGO: '1', PSICOLOGI_EMAIL: 'p@x.it' });
  assert.deepEqual([vecchi.domandeSpecialista, vecchi.specialisti], [true, ['p@x.it']]);
  assert.deepEqual(leggiConfig({ SPECIALISTI_EMAIL: 's@x.it', PSICOLOGI_EMAIL: 'p@x.it' }).specialisti, ['s@x.it']);
  // Tempi (LUC-181): 72 ore sono i 3 giorni promessi; promemoria a 48, sostituto a 60.
  const d = leggiConfig({});
  assert.deepEqual([d.oreRispostaDomande.normale, d.orePromemoria, d.oreSostituto, d.sostitutiSpecialista], [72, 48, 60, []]);
  const s = leggiConfig({ ORE_PROMEMORIA: '36', ORE_SOSTITUTO: '54', SOSTITUTI_PSICOLOGO_EMAIL: 'a@x.it, b@x.it' });
  assert.deepEqual([s.orePromemoria, s.oreSostituto, s.sostitutiSpecialista], [36, 54, ['a@x.it', 'b@x.it']]);
});

test('conservazione: la pulizia toglie domande scadute e conteggi dei mesi passati', async () => {
  const amb = await avviaAmbiente({ ...ACCESE });
  try {
    const g = await amb.iscrivi('dom-pulizia@esempio.it', 'Genitore Pulizia');
    await amb.db.query(
      `insert into domanda_psicologo (id, account_id, testo, creata_il) values
         (gen_random_uuid(), $1, 'vecchia', now() - interval '13 months'), (gen_random_uuid(), $1, 'recente', now() - interval '11 months')`, [g.id]);
    await amb.db.query(
      `insert into domanda_mese (account_id, mese, numero) values
         ($1, date_trunc('month', now() - interval '3 months'), 2), ($1, date_trunc('month', now()), 1)`, [g.id]);
    const fatto = await amb.piazza.pulizia();
    assert.equal(fatto.domanda_psicologo, 1);
    assert.equal(fatto.domanda_mese, 1);
    assert.deepEqual((await amb.db.query('select testo from domanda_psicologo')).rows.map((r) => r.testo), ['recente']);
  } finally {
    await amb.chiudi();
  }
});

test('seed: l\'account psicologo di prova si crea solo con un database locale', () => {
  const r = spawnSync(process.execPath, ['scripts/seed-locale.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, DATABASE_URL: 'postgres://piazza:x@db.esempio.eu:5432/piazza' },
    encoding: 'utf8',
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /solo in locale/);
  const prod = spawnSync(process.execPath, ['scripts/seed-locale.js'], {
    cwd: new URL('..', import.meta.url).pathname,
    env: { ...process.env, DATABASE_URL: 'pglite://memoria', NODE_ENV: 'production' },
    encoding: 'utf8',
  });
  assert.equal(prod.status, 1);
});
