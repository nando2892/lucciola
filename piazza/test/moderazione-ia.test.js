// Moderazione IA prima della pubblicazione (LUC-196, decisione D3 b del Titolare): adattatore neutro, finta IA locale,
// avviso P0 al reperibile, messaggi trattenuti se l'IA non risponde, coda dei trattenuti, registro senza testo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { avviaAmbiente } from './aiuto.js';
import { creaAdattatore, creaModerazioneIa, decisioneFinale, validaRisposta } from '../src/moderazione-ia/index.js';
import { creaIaFinta } from '../src/moderazione-ia/finta.js';
import { creaCanaliAvviso } from '../src/canali-avviso.js';
import { analizza } from '../src/filtro.js';

const finta = creaIaFinta();
const valutaFinta = (testo, extra = {}) => finta.valuta({ titolo: null, testo, tipo: 'risposta', ripetuto: false, filtro: analizza(testo), ...extra });

// ---------- Adattatore e finta IA (senza server) ----------

test('finta IA: pubblica, blocca insulti, spam e dati del bambino, trattiene la Lista A come P0', () => {
  assert.deepEqual(valutaFinta('Noi facciamo pause brevi tra un compito e l\'altro.'), { esito: 'pubblica' });
  assert.deepEqual(valutaFinta('Sei un idiota, non capisci niente'), { esito: 'blocca', motivo: 'insulti' });
  assert.deepEqual(valutaFinta('Ma vaffanculo'), { esito: 'blocca', motivo: 'insulti' });
  // Niente tolleranza per gli errori di battitura negli insulti: "stupito" non è "stupido", "idolo" non è "idiota".
  assert.equal(valutaFinta('Sono rimasta stupita dai progressi, è il mio idolo').esito, 'pubblica');
  assert.deepEqual(valutaFinta('Guadagna da casa! Clicca qui'), { esito: 'blocca', motivo: 'spam' });
  assert.deepEqual(valutaFinta('Scrivimi in privato che ti spiego'), { esito: 'blocca', motivo: 'spam' });
  assert.deepEqual(valutaFinta('compra compra compra compra compra compra subito'), { esito: 'blocca', motivo: 'spam' });
  assert.deepEqual(valutaFinta('Testo qualunque', { ripetuto: true }), { esito: 'blocca', motivo: 'spam' });
  // Dati che identificano un bambino: nome con scuola o classe, telefono, email, link.
  for (const [testo, dato] of [['Mio figlio Marco fa fatica', 'nome'], ['È nella classe di Giulia', 'nome'],
    ['La maestra Rossi è brava', 'nome'], ['Chiamatemi al 333 123 4567', 'telefono'], ['Scrivete a mamma@esempio.it', 'email'],
    ['Guardate www.esempio.it', 'link']]) {
    const r = valutaFinta(testo);
    assert.equal(r.esito, 'blocca', testo);
    assert.equal(r.motivo, 'dati_bambino', testo);
    assert.ok(r.dati.includes(dato), testo);
  }
  assert.equal(valutaFinta('È in classe Terza, sezione B').esito, 'pubblica');
  // Lista A prima di tutto, anche con un insulto o un dato: lo legge una persona.
  assert.deepEqual(valutaFinta('Sono un idiota, vorrei morire'), { esito: 'trattieni', priorita: 'P0', motivo: 'rischio' });
  assert.deepEqual(valutaFinta('Mio figlio Marco dice che si vuole uccidere'), { esito: 'trattieni', priorita: 'P0', motivo: 'rischio' });
  // Lista B: per chi scrive non cambia nulla (il caso delicato lo apre il backend).
  assert.deepEqual(valutaFinta('Non ce la faccio più con i compiti'), { esito: 'pubblica' });
});

test('adattatore neutro: risposte valide e non valide', () => {
  assert.deepEqual(validaRisposta({ esito: 'pubblica', extra: 'x' }), { esito: 'pubblica' });
  assert.deepEqual(validaRisposta({ esito: 'blocca', motivo: 'spam', dati: ['nome', 'altro'] }), { esito: 'blocca', motivo: 'spam', dati: ['nome'] });
  assert.deepEqual(validaRisposta({ esito: 'trattieni', priorita: 'D', motivo: 'caso_delicato' }), { esito: 'trattieni', priorita: 'D', motivo: 'caso_delicato' });
  for (const r of [null, 'pubblica', {}, { esito: 'approva' }, { esito: 'blocca' }, { esito: 'blocca', motivo: 'brutto' },
    { esito: 'trattieni', priorita: 'P5', motivo: 'rischio' }, { esito: 'trattieni', priorita: 'R' },
    { esito: 'trattieni', priorita: 'R', motivo: 'ia_non_disponibile' }]) {
    assert.equal(validaRisposta(r), null, JSON.stringify(r));
  }
});

test('regole fisse sopra l\'IA: la Lista A resta P0 e i dati restano bloccati anche se l\'IA dice "pubblica"', () => {
  const pubblica = { esito: 'pubblica' };
  assert.deepEqual(decisioneFinale(pubblica, { listaA: true, listaB: false, privacy: [] }), { esito: 'trattieni', priorita: 'P0', motivo: 'rischio' });
  assert.deepEqual(decisioneFinale(pubblica, { listaA: false, listaB: false, privacy: ['telefono'] }), { esito: 'blocca', motivo: 'dati_bambino', dati: ['telefono'] });
  assert.deepEqual(decisioneFinale(pubblica, { listaA: false, listaB: true, privacy: [] }), pubblica);
  // Un P0 dell'IA vince sul blocco per i dati: il messaggio deve arrivare a una persona.
  const p0 = { esito: 'trattieni', priorita: 'P0', motivo: 'rischio' };
  assert.deepEqual(decisioneFinale(p0, { listaA: false, listaB: false, privacy: ['nome'] }), p0);
});

test('se l\'IA non risponde (errore, tempo scaduto, risposta strana) il messaggio resta trattenuto', async () => {
  const richiesta = { titolo: null, testo: 'Ciao', tipo: 'risposta', ripetuto: false, filtro: analizza('Ciao') };
  const trattenuto = (guasto) => ({ esito: 'trattieni', priorita: 'R', motivo: 'ia_non_disponibile', guasto });
  const errore = console.error;
  console.error = () => {};
  try {
    const guasta = creaModerazioneIa({ adattatore: { nome: 'x', valuta() { throw new Error('rete giù'); } } });
    assert.deepEqual(await guasta.valuta(richiesta), trattenuto('errore'));
    const rifiuta = creaModerazioneIa({ adattatore: { nome: 'x', valuta: async () => { throw new Error('500'); } } });
    assert.deepEqual(await rifiuta.valuta(richiesta), trattenuto('errore'));
    let segnale;
    const lenta = creaModerazioneIa({ adattatore: { nome: 'x', valuta: (r, o) => { segnale = o.segnale; return new Promise(() => {}); } }, timeoutMs: 30 });
    assert.deepEqual(await lenta.valuta(richiesta), trattenuto('timeout'));
    assert.equal(segnale.aborted, true); // l'adattatore vero può interrompere la richiesta
    const strana = creaModerazioneIa({ adattatore: { nome: 'x', valuta: () => ({ esito: 'ok' }) } });
    assert.deepEqual(await strana.valuta(richiesta), trattenuto('risposta_non_valida'));
  } finally {
    console.error = errore;
  }
  // MODERAZIONE_IA=spenta: tutto trattenuto. Valore sconosciuto: il server non parte.
  assert.equal(creaAdattatore({ moderazioneIa: 'finta' }).nome, 'finta');
  assert.throws(() => creaAdattatore({ moderazioneIa: 'fornitore_a_caso' }));
  console.error = () => {};
  try {
    const spenta = creaModerazioneIa({ adattatore: creaAdattatore({ moderazioneIa: 'spenta' }) });
    assert.deepEqual(await spenta.valuta(richiesta), trattenuto('errore'));
  } finally {
    console.error = errore;
  }
});

test('canali dell\'avviso: astratti; la riga di log non conta come persona raggiunta', async () => {
  const inviate = [];
  const canali = creaCanaliAvviso({ canaliAvviso: ['email', 'log'] }, { invia: async (m) => inviate.push(m) });
  assert.deepEqual(canali.map((c) => [c.nome, c.persona]), [['email', true], ['log', false]]);
  await canali[0].invia({ destinatari: ['a@x.test'], oggetto: 'o', testo: 't' });
  assert.deepEqual(inviate, [{ a: 'a@x.test', oggetto: 'o', testo: 't' }]);
  await assert.rejects(canali[0].invia({ destinatari: [], oggetto: 'o', testo: 't' }));
  assert.throws(() => creaCanaliAvviso({ canaliAvviso: ['piccione'] }, {}));
});

// ---------- Con il server ----------

let amb, mod, comportamento = null;
const chiamate = [];
// Spia intorno alla finta IA: registra ogni chiamata e controlla che il messaggio non sia ancora salvato.
const spia = {
  nome: 'prova',
  async valuta(richiesta, opzioni) {
    const salvati = (await amb.db.query('select count(*)::int as n from messaggio where testo = $1', [richiesta.testo])).rows[0].n;
    chiamate.push({ ...richiesta, gia_salvato: richiesta.tipo !== 'modifica' && salvati > 0 });
    return comportamento ? comportamento(richiesta, opzioni) : finta.valuta(richiesta);
  },
};
const conErroriZitti = async (fn) => {
  const e = console.error;
  console.error = () => {};
  try { return await fn(); } finally { console.error = e; comportamento = null; }
};

before(async () => {
  amb = await avviaAmbiente({ adattatoreIa: spia, timeoutIaMs: 100 });
  mod = await amb.staff('mod-ia@lucciola.test');
  assert.equal((await mod.secondoFattore()).status, 204);
});
after(() => amb.chiudi());

const apri = (c, testo, titolo = 'Una domanda') => c.post('/api/piazza/discussioni', { argomento: 'compiti', titolo, testo });
const visibile = async (c, id) => (await c.get(`/api/piazza/discussioni/${id}`)).status === 200;
const registro = (id) => amb.db.query('select * from registro where messaggio_id is not distinct from $1 and azione like \'ia_%\'', [id]).then((r) => r.rows);
const allertaPer = (a) => amb.posta.inviate.filter((m) => m.a === 'reperibile@lucciola.test' && m.testo.includes(a));

test('ogni discussione e ogni risposta passano dalla moderazione prima di essere salvate e visibili', async () => {
  const a = await amb.iscrivi('ia-ok@esempio.it', 'Genitore Ok');
  const b = await amb.iscrivi('ia-lettore@esempio.it', 'Lettore');
  chiamate.length = 0;
  const d = await apri(a, 'Come organizzate i compiti del weekend?');
  assert.deepEqual([d.status, d.body.stato, d.body.revisione], [201, 'pubblicato', null]);
  const r = await a.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Noi li facciamo il sabato mattina.' });
  assert.equal(r.body.stato, 'pubblicato');
  const m = await a.patch(`/api/piazza/messaggi/${r.body.id}`, { testo: 'Noi li facciamo il sabato.' });
  assert.equal(m.body.stato, 'pubblicato');
  assert.deepEqual(chiamate.map((c) => [c.tipo, c.gia_salvato]), [['discussione', false], ['risposta', false], ['modifica', false]]);
  // All'IA arriva solo il testo: niente account, email o nome di chi scrive.
  assert.deepEqual(Object.keys(chiamate[0]).filter((k) => k !== 'gia_salvato').sort(), ['filtro', 'ripetuto', 'testo', 'tipo', 'titolo']);
  assert.ok(await visibile(b, d.body.id));
  // I messaggi del team non passano dall'IA (rispondono ai P0 con i modelli di LUC-8 §5.2).
  chiamate.length = 0;
  assert.equal((await mod.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Se pensi di farti del male chiama il 112' })).body.stato, 'pubblicato');
  assert.equal(chiamate.length, 0);
});

test('blocca: insulti, spam e dati del bambino non si salvano; nel registro solo il codice del motivo', async () => {
  const a = await amb.iscrivi('ia-blocco@esempio.it', 'Genitore Blocco');
  const prima = (await amb.db.query('select count(*)::int as n from messaggio')).rows[0].n;
  const casi = [
    ['Siete dei cretini, tutti quanti', { errore: 'messaggio_bloccato', motivo: 'insulti' }, 'ia_insulti'],
    ['Codice sconto per le ripetizioni, clicca qui', { errore: 'messaggio_bloccato', motivo: 'spam' }, 'ia_spam'],
    ['Mio figlio Luca va in seconda', { errore: 'messaggio_bloccato', motivo: 'dati_bambino', dati: ['nome'] }, 'ia_dati_bambino'],
  ];
  for (const [testo, corpo, motivo] of casi) {
    const r = await apri(a, testo);
    assert.equal(r.status, 422, testo);
    assert.deepEqual(r.body, corpo);
    const righe = (await amb.db.query(`select * from registro where azione = 'ia_blocca' and account_id = $1 and motivo = $2`, [a.id, motivo])).rows;
    assert.equal(righe.length, 1, motivo);
    assert.equal(righe[0].automatico, true);
    assert.equal(righe[0].adattatore, 'prova');
    assert.equal(righe[0].messaggio_id, null);
    assert.equal(JSON.stringify(righe[0]).includes(testo.slice(0, 12)), false);
  }
  assert.equal((await amb.db.query('select count(*)::int as n from messaggio')).rows[0].n, prima);
  // Stesso messaggio lungo ripetuto dallo stesso account in 24 ore: spam. "Grazie!" ripetuto va bene.
  const lungo = 'Qualcuno conosce un buon metodo per le tabelline? Grazie a tutti';
  assert.equal((await apri(a, lungo)).status, 201);
  assert.deepEqual((await apri(a, lungo, 'Di nuovo')).body, { errore: 'messaggio_bloccato', motivo: 'spam' });
  const d = await apri(a, 'Grazie!', 'Grazie a tutti');
  assert.equal((await a.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Grazie!' })).status, 201);
  // Modifica con un insulto: bloccata, il messaggio resta com'era.
  const p = await apri(a, 'Mi piace questa Piazza');
  assert.equal((await a.patch(`/api/piazza/messaggi/${p.body.id}`, { testo: 'Siete stronzi' })).status, 422);
  assert.equal((await a.get(`/api/piazza/discussioni/${p.body.id}`)).body.discussione.testo, 'Mi piace questa Piazza');
});

test('P0: trattenuto, avviso subito al reperibile senza testo, notifica nello strumento di moderazione, decide una persona', async () => {
  const a = await amb.iscrivi('ia-p0@esempio.it', 'Genitore Notte');
  const b = await amb.iscrivi('ia-p0-lettore@esempio.it', 'Lettore Notte');
  const testo = 'Mio figlio dice che vuole morire, non so cosa fare';
  const r = await apri(a, testo);
  assert.deepEqual([r.status, r.body.stato, r.body.revisione, r.body.rischio], [201, 'in_revisione', 'rischio', true]);
  assert.equal(await visibile(b, r.body.id), false);
  // Avviso subito (senza aspettare il giro dei 30 secondi), senza il testo e senza il nome di chi ha scritto.
  const email = allertaPer(r.body.id);
  assert.equal(email.length, 1);
  assert.equal(email[0].testo.includes('vuole morire'), false);
  assert.equal(email[0].testo.includes('Genitore Notte'), false);
  // Coda: P0 con il contenuto chiuso dietro un clic; notifica nello strumento di moderazione.
  const coda = (await mod.get('/api/moderazione/coda')).body.coda;
  const v = coda.find((x) => x.messaggio_id === r.body.id);
  assert.equal(v.priorita, 'P0');
  assert.equal(v.messaggio.testo, null);
  const avvisi = (await mod.get('/api/moderazione/avvisi')).body;
  assert.ok(avvisi.p0.some((x) => x.messaggio_id === r.body.id));
  assert.ok(avvisi.trattenuti >= 1);
  assert.equal(avvisi.moderazione_ia, 'prova');
  assert.equal(JSON.stringify(avvisi).includes('morire'), false);
  // Registro della decisione dell'IA, senza testo.
  const reg = await registro(r.body.id);
  assert.deepEqual(reg.map((x) => [x.azione, x.motivo]), [['ia_trattieni', 'ia_rischio']]);
  // "Prendo io": la notifica sparisce. Una persona decide: approva e pubblica.
  assert.equal((await mod.post(`/api/moderazione/messaggi/${r.body.id}/prendi`)).status, 204);
  assert.equal((await mod.get('/api/moderazione/avvisi')).body.p0.some((x) => x.messaggio_id === r.body.id), false);
  assert.equal((await mod.post(`/api/moderazione/messaggi/${r.body.id}/azione`, { azione: 'approva', motivo: 'verificato_ok' })).status, 200);
  assert.ok(await visibile(b, r.body.id));
  // Regolamento §9.4 (LUC-207): l'autore riceve "Il tuo messaggio è uscito nella Piazza." nei messaggi privati.
  const privati = (await a.get('/api/account/messaggi')).body.messaggi.filter((x) => x.modello === 'uscito');
  assert.deepEqual(privati.map((x) => x.testo), ['Il tuo messaggio è uscito nella Piazza.']);
  // Gli avvisi sono solo per il team.
  assert.equal((await b.get('/api/moderazione/avvisi')).status, 403);
});

test('P0 trovato dall\'IA senza parole della Lista A: allerta "ia_p0" al reperibile', async () => {
  const a = await amb.iscrivi('ia-p0b@esempio.it', 'Genitore Ombra');
  comportamento = () => ({ esito: 'trattieni', priorita: 'P0', motivo: 'rischio' });
  const r = await apri(a, 'Stasera lo lascio da solo a casa per sempre');
  comportamento = null;
  assert.deepEqual([r.body.stato, r.body.revisione, r.body.rischio], ['in_revisione', 'rischio', true]);
  const s = (await amb.db.query('select origine, priorita, motivo_ia from segnalazione where messaggio_id = $1', [r.body.id])).rows;
  assert.deepEqual(s, [{ origine: 'ia', priorita: 'P0', motivo_ia: 'rischio' }]);
  const al = (await amb.db.query('select tipo, inviata_il from allerta where messaggio_id = $1', [r.body.id])).rows;
  assert.equal(al.length, 1);
  assert.equal(al[0].tipo, 'ia_p0');
  assert.ok(al[0].inviata_il);
  assert.equal(allertaPer(r.body.id).length, 1);
  assert.equal((await amb.db.query('select contenuto_forte from messaggio where id = $1', [r.body.id])).rows[0].contenuto_forte, true);
});

test('IA che non risponde (errore, tempo scaduto, risposta strana): messaggio trattenuto, mai pubblicato senza controllo', async () => {
  const a = await amb.iscrivi('ia-giu@esempio.it', 'Genitore Attesa');
  const b = await amb.iscrivi('ia-giu-lettore@esempio.it', 'Lettore Attesa');
  const guasti = [
    () => { throw new Error('servizio non raggiungibile'); },
    () => new Promise(() => {}), // non risponde mai: scade dopo timeoutIaMs
    () => ({ esito: 'forse' }),
  ];
  for (const [i, guasto] of guasti.entries()) {
    const r = await conErroriZitti(async () => { comportamento = guasto; return apri(a, `Messaggio normale numero ${i}`); });
    assert.deepEqual([r.status, r.body.stato, r.body.revisione, r.body.rischio], [201, 'in_revisione', 'ia_ferma', false], `guasto ${i}`);
    assert.equal(await visibile(b, r.body.id), false);
    const s = (await amb.db.query('select origine, priorita, motivo_ia from segnalazione where messaggio_id = $1', [r.body.id])).rows;
    assert.deepEqual(s, [{ origine: 'ia', priorita: 'R', motivo_ia: 'ia_non_disponibile' }]);
    assert.deepEqual((await registro(r.body.id)).map((x) => x.motivo), ['ia_non_disponibile']);
    // Nella coda dei trattenuti, con il motivo; una persona lo tiene nascosto o lo pubblica.
    const v = (await mod.get('/api/moderazione/coda')).body.coda.find((x) => x.messaggio_id === r.body.id);
    assert.equal(v.messaggio.stato, 'in_revisione');
    assert.equal(v.segnalazioni[0].motivo_ia, 'ia_non_disponibile');
  }
  // Lo strumento di moderazione dice quanti messaggi sono fermi per l'IA (regolamento §8 A).
  assert.ok((await mod.get('/api/moderazione/avvisi')).body.ia_ferma >= 3);
  // Anche con l'IA giù la Lista A resta P0 con l'avviso al reperibile, e i dati del bambino restano bloccati.
  const p0 = await conErroriZitti(async () => { comportamento = guasti[0]; return apri(a, 'Ho paura di fargli del male'); });
  assert.deepEqual([p0.body.stato, p0.body.rischio], ['in_revisione', true]);
  assert.equal(allertaPer(p0.body.id).length, 1);
  const dati = await conErroriZitti(async () => { comportamento = guasti[0]; return apri(a, 'Chiamatemi al 333 123 4567'); });
  assert.equal(dati.status, 422);
  // L'IA dice "pubblica" ma c'è un telefono: le regole fisse bloccano lo stesso.
  comportamento = () => ({ esito: 'pubblica' });
  const tel = await apri(a, 'Il mio numero è 333 765 4321');
  comportamento = null;
  assert.deepEqual(tel.body, { errore: 'messaggio_bloccato', motivo: 'dati_bambino', dati: ['telefono'] });
});

test('"Chiedi a una persona" dopo un blocco: il messaggio si salva e resta trattenuto (R) finché una persona decide', async () => {
  const a = await amb.iscrivi('ia-chiedi@esempio.it', 'Genitore Dubbio');
  const b = await amb.iscrivi('ia-chiedi-lettore@esempio.it', 'Lettore Dubbio');
  const testo = 'Che idiota quel software, non funziona mai';
  assert.deepEqual((await apri(a, testo)).body, { errore: 'messaggio_bloccato', motivo: 'insulti' });
  const r = await a.post('/api/piazza/discussioni', { argomento: 'strumenti', titolo: 'Software', testo, chiedi_persona: true });
  assert.deepEqual([r.status, r.body.stato, r.body.revisione, r.body.rischio], [201, 'in_revisione', 'chiesto', false]);
  assert.equal(await visibile(b, r.body.id), false);
  const s = (await amb.db.query('select origine, priorita, motivo_ia from segnalazione where messaggio_id = $1', [r.body.id])).rows;
  assert.deepEqual(s, [{ origine: 'ia', priorita: 'R', motivo_ia: 'richiesta_persona' }]);
  assert.deepEqual((await registro(r.body.id)).map((x) => [x.azione, x.motivo]).sort(),
    [['ia_blocca', 'ia_insulti'], ['ia_trattieni', 'ia_richiesta_persona']]);
  // Una persona decide: va bene così, lo pubblica.
  assert.equal((await mod.post(`/api/moderazione/messaggi/${r.body.id}/azione`, { azione: 'approva', motivo: 'verificato_ok' })).status, 200);
  assert.ok(await visibile(b, r.body.id));
  // chiedi_persona su un messaggio che va bene non cambia niente; su un P0 resta P0.
  assert.equal((await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Va tutto bene', testo: 'Tutto bene, grazie', chiedi_persona: true })).body.stato, 'pubblicato');
  const p0 = await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Aiuto', testo: 'Vorrei morire', chiedi_persona: true });
  assert.deepEqual([p0.body.revisione, p0.body.rischio], ['rischio', true]);
});

test('Lista B: pubblicato, ma in coda come caso delicato (D)', async () => {
  const a = await amb.iscrivi('ia-b@esempio.it', 'Genitore Stanco');
  const r = await apri(a, 'Sono esausta, non ce la faccio più con i compiti');
  assert.equal(r.body.stato, 'pubblicato');
  const s = (await amb.db.query('select origine, priorita from segnalazione where messaggio_id = $1', [r.body.id])).rows;
  assert.deepEqual(s, [{ origine: 'lista_b', priorita: 'D' }]);
});

test('report del mese: decisioni dell\'IA per motivo, solo numeri', async () => {
  const mese = new Date().toISOString().slice(0, 7);
  const rep = (await mod.get(`/api/moderazione/report?mese=${mese}`)).body;
  const n = (azione, motivo) => rep.moderazione_ia.find((x) => x.azione === azione && x.motivo === motivo)?.numero ?? 0;
  assert.ok(n('ia_blocca', 'ia_insulti') >= 1);
  assert.ok(n('ia_blocca', 'ia_dati_bambino') >= 1);
  assert.ok(n('ia_trattieni', 'ia_rischio') >= 1);
  assert.ok(n('ia_trattieni', 'ia_non_disponibile') >= 3);
});

test('chi ha scritto vede perché il suo messaggio aspetta (LUC-199, regolamento §9.4-9.6); gli altri non vedono niente', async () => {
  const a = await amb.iscrivi('ia-stati@esempio.it', 'Genitore Stati');
  const b = await amb.iscrivi('ia-stati-lettore@esempio.it', 'Lettore Stati');
  const d = await apri(a, 'Come fate con i compiti di storia?');
  const risposta = (testo) => a.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo });
  const p0 = await risposta('Mio figlio dice che vuole morire');
  const ferma = await conErroriZitti(async () => { comportamento = () => { throw new Error('giù'); }; return risposta('Noi usiamo le mappe'); });
  comportamento = () => ({ esito: 'trattieni', priorita: 'D', motivo: 'caso_delicato' });
  const persona = await risposta('Una giornata pesante');
  comportamento = null;
  const ok = await risposta('Noi leggiamo ad alta voce');
  const mie = (await a.get(`/api/piazza/discussioni/${d.body.id}`)).body.risposte;
  const di = (id) => mie.find((m) => m.id === id);
  assert.equal(di(p0.body.id).trattenuto, 'rischio');
  assert.equal(di(ferma.body.id).trattenuto, 'ia_ferma');
  assert.equal(di(persona.body.id).trattenuto, 'persona');
  assert.equal('trattenuto' in di(ok.body.id), false);
  // Anche nell'elenco delle discussioni, per una discussione propria trattenuta.
  const fermaD = await conErroriZitti(async () => { comportamento = () => ({ esito: 'forse' }); return apri(a, 'Una domanda di notte', 'Notte'); });
  const elenco = (await a.get('/api/piazza/discussioni')).body.discussioni;
  assert.equal(elenco.find((x) => x.id === fermaD.body.id).trattenuto, 'ia_ferma');
  // Gli altri vedono solo il messaggio pubblicato, senza segnaposto.
  const loro = (await b.get(`/api/piazza/discussioni/${d.body.id}`)).body.risposte;
  assert.deepEqual(loro.map((m) => m.id), [ok.body.id]);
  assert.equal((await b.get('/api/piazza/discussioni')).body.discussioni.some((x) => x.id === fermaD.body.id), false);
  // Una persona approva: esce, e il campo sparisce.
  assert.equal((await mod.post(`/api/moderazione/messaggi/${ferma.body.id}/azione`, { azione: 'approva', motivo: 'verificato_ok' })).status, 200);
  assert.equal('trattenuto' in (await a.get(`/api/piazza/discussioni/${d.body.id}`)).body.risposte.find((m) => m.id === ferma.body.id), false);
});
