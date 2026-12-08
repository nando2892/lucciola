// "Adesso nella Piazza", discussioni dal vivo e Ritrovo (docs/app-genitori-community.md §1, CO1-CO7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avviaAmbiente } from './aiuto.js';

// 10:00 e 23:00 in Italia (CET, UTC+1).
const GIORNO = () => new Date('2026-12-07T09:00:00Z');
const NOTTE = () => new Date('2026-12-07T22:00:00Z');

// Apre GET /api/piazza/eventi con il cookie del client e raccoglie gli eventi.
async function ascolta(amb, c) {
  const ctrl = new AbortController();
  const r = await fetch(`${amb.base}/api/piazza/eventi`, { headers: { Cookie: c.cookie, 'X-Forwarded-For': '10.5.5.5' }, signal: ctrl.signal });
  const eventi = [];
  const lettore = r.body.getReader();
  let resto = '';
  (async () => {
    try {
      for (;;) {
        const { value, done } = await lettore.read();
        if (done) break;
        resto += new TextDecoder().decode(value);
        const blocchi = resto.split('\n\n');
        resto = blocchi.pop();
        for (const b of blocchi) {
          const ev = /^event: (.+)$/m.exec(b)?.[1];
          const dati = /^data: (.+)$/m.exec(b)?.[1];
          if (ev) eventi.push({ ev, dati: JSON.parse(dati) });
        }
      }
    } catch { /* chiuso */ }
  })();
  const aspetta = async (cond, ms = 2000) => {
    const fine = Date.now() + ms;
    while (Date.now() < fine) {
      const e = eventi.find(cond);
      if (e) return e;
      await new Promise((ok) => setTimeout(ok, 20));
    }
    return null;
  };
  return { r, eventi, aspetta, chiudi: () => ctrl.abort() };
}

test('CO1: il numero non compare sotto i 5 connessi né di notte, e non conta il team', async () => {
  let adesso = GIORNO;
  const amb = await avviaAmbiente({ adesso: () => adesso() });
  try {
    const genitori = [];
    for (let i = 0; i < 4; i++) genitori.push(await amb.iscrivi(`p${i}@esempio.it`, `Genitore ${'abcd'[i]}x`));
    const mod = await amb.staff('mod-p@lucciola.test');
    for (const g of genitori) await g.post('/api/piazza/presenza');
    await mod.post('/api/piazza/presenza'); // il team non conta
    let s = (await genitori[0].get('/api/piazza/presenza')).body;
    assert.deepEqual(s, { numero: null, in_turno: true, modalita: 'normale' });
    const quinto = await amb.iscrivi('p5@esempio.it', 'Genitore Quinto');
    await quinto.post('/api/piazza/presenza');
    s = (await genitori[0].get('/api/piazza/presenza')).body;
    assert.equal(s.numero, 5);
    // Di notte nessun numero (CO1); la moderazione è h24 (LUC-196): in_turno resta true.
    adesso = NOTTE;
    s = (await genitori[0].get('/api/piazza/presenza')).body;
    assert.deepEqual([s.numero, s.in_turno], [null, true]);
    // CO4: in modalità protetta il sito mostra l'avviso di Reg. §8.
    await mod.secondoFattore();
    await mod.post('/api/moderazione/modalita', { modalita: 'protetta' });
    assert.equal((await genitori[0].get('/api/piazza/presenza')).body.modalita, 'protetta');
    // Senza sessione niente.
    assert.equal((await amb.client().get('/api/piazza/presenza')).status, 401);
  } finally {
    await amb.chiudi();
  }
});

test('CO2: nessun dato di presenza nel database né nell\'export', async () => {
  const amb = await avviaAmbiente({ adesso: GIORNO });
  try {
    const a = await amb.iscrivi('pres@esempio.it', 'Genitore Pres');
    const prima = JSON.stringify((await amb.db.query(`select table_name, (xpath('/row/c/text()', query_to_xml('select count(*) as c from ' || table_name, false, true, '')))[1]::text as n
      from information_schema.tables where table_schema = current_schema()`)).rows);
    await a.post('/api/piazza/presenza');
    const e = await ascolta(amb, a);
    await e.aspetta((x) => x.ev === 'stato');
    e.chiudi();
    const dopo = JSON.stringify((await amb.db.query(`select table_name, (xpath('/row/c/text()', query_to_xml('select count(*) as c from ' || table_name, false, true, '')))[1]::text as n
      from information_schema.tables where table_schema = current_schema()`)).rows);
    assert.equal(dopo, prima); // la presenza non ha scritto niente da nessuna parte
    assert.doesNotMatch(JSON.stringify((await a.get('/api/account/dati')).body), /presen|online|visto/);
  } finally {
    await amb.chiudi();
  }
});

test('CO3 e CO5: le risposte pubblicate arrivano dal vivo; quelle in revisione o della Lista A no, finché una persona non approva', async () => {
  const amb = await avviaAmbiente({ adesso: GIORNO });
  try {
    const a = await amb.iscrivi('vivo-a@esempio.it', 'Genitore Vivoa');
    const b = await amb.iscrivi('vivo-b@esempio.it', 'Genitore Vivob');
    const d = await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Compiti lunghi', testo: 'Come fate?' });
    const e = await ascolta(amb, b);
    assert.match(e.r.headers.get('content-type'), /^text\/event-stream/);
    assert.equal(e.r.headers.get('cache-control'), 'no-store');
    const ok = await a.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Noi facciamo pause brevi.' });
    const arrivata = await e.aspetta((x) => x.ev === 'risposta' && x.dati.id === ok.body.id);
    assert.deepEqual(arrivata.dati, { id: ok.body.id, discussione_id: d.body.id }); // solo gli id, mai il testo
    // Lista A: resta trattenuto e non parte nessun evento.
    const rischio = await a.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'non ce la faccio più, vorrei morire' });
    assert.equal(rischio.body.stato, 'in_revisione');
    // Dati personali: bloccato dalla moderazione (LUC-196), non salvato, nessun evento.
    const bloccato = await a.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'scrivetemi a mamma@esempio.it' });
    assert.equal(bloccato.status, 422);
    // Modalità protetta: trattenuto, nessun evento finché una persona non approva.
    const mod = await amb.staff('mod-vivo@lucciola.test');
    await mod.secondoFattore();
    await mod.post('/api/moderazione/modalita', { modalita: 'protetta' });
    const dati = await a.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Anche noi facciamo così' });
    assert.equal(dati.body.stato, 'in_revisione');
    await mod.post('/api/moderazione/modalita', { modalita: 'normale' });
    assert.equal(await e.aspetta((x) => x.dati?.id === rischio.body.id || x.dati?.id === dati.body.id, 400), null);
    // Il moderatore lo approva: ora arriva.
    await mod.post(`/api/moderazione/messaggi/${dati.body.id}/azione`, { azione: 'approva', motivo: 'verificato_ok' });
    assert.ok(await e.aspetta((x) => x.ev === 'risposta' && x.dati.id === dati.body.id));
    assert.equal(e.eventi.some((x) => x.dati?.id === rischio.body.id), false);
    e.chiudi();
  } finally {
    await amb.chiudi();
  }
});

test('CO7: il Ritrovo si apre e si chiude da solo; i messaggi R del ritrovo vanno in coda dopo i P0, con l\'avviso a 5 minuti', async () => {
  const amb = await avviaAmbiente({ ritrovo: true, primiMessaggiInRevisione: 3 });
  try {
    const mod = await amb.staff('mod-ritrovo@lucciola.test');
    await mod.secondoFattore();
    const d = await mod.post('/api/piazza/discussioni', { argomento: 'avvisi', titolo: 'Ritrovo: le verifiche di matematica', testo: 'Ci vediamo giovedì alle 21.', firma: 'team' });
    const inizio = new Date(Date.now() + 60_000);
    const fine = new Date(Date.now() + 31 * 60_000);
    const r = await mod.post('/api/moderazione/ritrovi', { discussione: d.body.id, inizio: inizio.toISOString(), fine: fine.toISOString() });
    assert.equal(r.status, 201);
    const g = await amb.iscrivi('ritrovo@esempio.it', 'Genitore Ritrovo');
    // Prima dell'inizio la discussione è chiusa.
    assert.equal((await g.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Ci sono!' })).status, 403);
    assert.equal((await g.get('/api/piazza/ritrovi')).body.ritrovi[0].in_corso, false);
    // Condizione della 0.5 (R-8, LUC-199): fermo con la Piazza protetta o con un "IA ferma" nell'ultima ora.
    assert.equal((await g.get('/api/piazza/ritrovi')).body.fermo, false);
    assert.equal((await mod.post('/api/moderazione/modalita', { modalita: 'protetta' })).status, 200);
    assert.equal((await g.get('/api/piazza/ritrovi')).body.fermo, true);
    assert.equal((await mod.post('/api/moderazione/modalita', { modalita: 'normale' })).status, 200);
    await amb.db.query(`insert into segnalazione (id, messaggio_id, origine, priorita, motivo_ia, creata_il)
      values (gen_random_uuid(), $1, 'ia', 'R', 'ia_non_disponibile', now() - interval '50 minutes')`, [d.body.id]);
    assert.equal((await g.get('/api/piazza/ritrovi')).body.fermo, true);
    await amb.db.query(`update segnalazione set creata_il = now() - interval '61 minutes' where motivo_ia = 'ia_non_disponibile'`);
    assert.equal((await g.get('/api/piazza/ritrovi')).body.fermo, false);
    await amb.db.query(`delete from segnalazione where motivo_ia = 'ia_non_disponibile'`);
    // Inizio: si apre da sola.
    await amb.db.query(`update ritrovo set inizio = now() - interval '6 minutes'`);
    assert.deepEqual(await amb.piazza.aggiornaRitrovi(), { aperti: 1, chiusi: 0 });
    const m = await g.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Ci sono!' });
    assert.equal(m.body.revisione, 'nuovo_account'); // stessa revisione di sempre: primi 3 messaggi
    // Un P0 e una revisione normale fuori dal ritrovo.
    const altra = await g.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Domanda', testo: 'Una domanda sui compiti' });
    const p0 = await g.post('/api/piazza/discussioni', { argomento: 'emozioni', titolo: 'Aiuto', testo: 'vorrei morire' });
    await amb.db.query(`update segnalazione set creata_il = now() - interval '6 minutes' where messaggio_id = $1`, [m.body.id]);
    const coda = (await mod.get('/api/moderazione/coda')).body.coda;
    assert.deepEqual(coda.slice(0, 3).map((v) => v.messaggio_id), [p0.body.id, m.body.id, altra.body.id]);
    assert.equal(coda[1].avviso_5_minuti, true);
    // Fine: si chiude da sola.
    await amb.db.query(`update ritrovo set fine = now() - interval '1 second'`);
    assert.deepEqual(await amb.piazza.aggiornaRitrovi(), { aperti: 0, chiusi: 1 });
    assert.equal((await g.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Grazie!' })).status, 403);
    // Solo discussioni del team negli Avvisi.
    const r2 = await mod.post('/api/moderazione/ritrovi', { discussione: altra.body.id, inizio: inizio.toISOString(), fine: fine.toISOString() });
    assert.ok([404, 422].includes(r2.status));
    // Un genitore non crea ritrovi.
    assert.equal((await g.post('/api/moderazione/ritrovi', { discussione: d.body.id, inizio: inizio.toISOString(), fine: fine.toISOString() })).status, 403);
  } finally {
    await amb.chiudi();
  }
});

test('Ritrovo spento senza organico (D3): 503 e nessun ritrovo nell\'app', async () => {
  const amb = await avviaAmbiente();
  try {
    const mod = await amb.staff('mod-spento@lucciola.test');
    await mod.secondoFattore();
    const r = await mod.post('/api/moderazione/ritrovi', { discussione: '00000000-0000-4000-8000-000000000000', inizio: new Date().toISOString(), fine: new Date(Date.now() + 60_000).toISOString() });
    assert.deepEqual([r.status, r.body], [503, { errore: 'ritrovo_spento' }]);
    assert.deepEqual((await mod.get('/api/piazza/ritrovi')).body, { acceso: false, ritrovi: [] });
  } finally {
    await amb.chiudi();
  }
});
