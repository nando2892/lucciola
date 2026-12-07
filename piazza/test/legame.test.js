// §0.1 passaggio cifrato del riepilogo (LUC-110, AG10): il server fa solo da passaggio e non riesce a leggere il riepilogo.
// Come client si usa la libreria vera delle due app (js/legame.js): stesso codice di PWA, Android e app genitori.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avviaAmbiente } from './aiuto.js';

new Function(readFileSync(new URL('../../js/legame.js', import.meta.url), 'utf8'))();
const L = globalThis.LuLegame;

let amb;
before(async () => { amb = await avviaAmbiente(); });
after(() => amb.chiudi());

const GIORNO = { data: '2026-12-05', attivita: [{ c: 'game:bdpq', min: 15, fatte: 2, lucciole: 2 }, { c: 'tool:read', min: 20, fatte: 0, lucciole: 0 }] };
const nuovoPid = () => L.b64u(L.casuali(16));
const nuovaChiave = async () => L.b64u(await L.pubblica((await L.nuovaCoppia()).publicKey));
// Una sola strada per il contenuto (come nell'app): serializza → riempi → cifra.
const pacchetto = (x, giorno = GIORNO) => L.cifra(x.B.chiave, L.riempi(L.serializza(giorno)), L.deb64u(x.pid));
const apriPacchetto = async (chiave, contenuto, pid) => {
  try { return JSON.parse(await L.decifra(chiave, contenuto, L.deb64u(pid))); } catch { return null; }
};

// Client "app": Bearer, X-Lucciola, origine dell'app Android se serve.
function app(token, origine) {
  const h = { 'X-Forwarded-For': '10.9.9.9', ...(origine ? { Origin: origine } : {}) };
  const r = async (metodo, percorso, corpo) => {
    const res = await fetch(amb.base + percorso, {
      method: metodo,
      headers: { ...h, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(metodo !== 'GET' ? { 'Content-Type': 'application/json', 'X-Lucciola': '1' } : {}) },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const t = await res.text();
    return { status: res.status, body: t ? JSON.parse(t) : null, headers: res.headers };
  };
  return { get: (p) => r('GET', p), post: (p, b = {}) => r('POST', p, b), del: (p) => r('DELETE', p) };
}

// Abbinamento completo come nelle due app: modo "qr" o "codice".
async function abbina(modo = 'qr', ip = '10.9.9.9') {
  // bambino
  const coppiaB = await L.nuovaCoppia();
  const pubB = await L.pubblica(coppiaB.publicKey);
  const pidByte = L.casuali(16);
  const pid = L.b64u(pidByte);
  const codice = L.codiceBreve();
  const segretoQR = L.casuali(16);
  const aperto = await app().post('/api/legame', { pid, chiave: L.b64u(pubB), codice: await L.hashCodice(codice) });
  assert.equal(aperto.status, 201, JSON.stringify(aperto.body));
  const tokenB = aperto.body.token;
  const testoQR = L.qr(pidByte, segretoQR, await L.impronta(pubB));
  // genitore
  let segreto;
  let chiaveBambino;
  if (modo === 'qr') {
    const q = L.leggiQR(testoQR);
    segreto = q.segreto;
    const r = await app().get(`/api/legame/${L.b64u(q.pid)}`);
    assert.equal(r.status, 200);
    chiaveBambino = L.deb64u(r.body.chiave);
    assert.deepEqual([...await L.impronta(chiaveBambino)], [...q.impronta]); // il server non può cambiare la chiave
  } else {
    const r = await app().post('/api/legame/codice', { codice: await L.hashCodice(L.normalizzaCodice(codice)) });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.pid, pid);
    chiaveBambino = L.deb64u(r.body.chiave);
    segreto = await L.segretoDaCodice(codice);
  }
  const coppiaG = await L.nuovaCoppia();
  const pubG = await L.pubblica(coppiaG.publicKey);
  const unito = await app().post(`/api/legame/${pid}/unisci`, { chiave: L.b64u(pubG), prova: L.b64u(await L.prova(segreto, pidByte, pubG)) });
  assert.equal(unito.status, 201);
  const G = await L.chiave(coppiaG.privateKey, chiaveBambino, segreto, pidByte);
  // bambino: chiede la chiave del genitore e controlla la prova
  const k = await app(tokenB).get(`/api/legame/${pid}/genitore`);
  assert.equal(k.status, 200);
  const sB = modo === 'qr' ? segretoQR : await L.segretoDaCodice(codice);
  assert.ok(await L.provaOk(sB, pidByte, L.deb64u(k.body.chiave), L.deb64u(k.body.prova)));
  const B = await L.chiave(coppiaB.privateKey, L.deb64u(k.body.chiave), sB, pidByte);
  assert.deepEqual(G.figure, B.figure);
  return { pid, codice, bambino: app(tokenB), genitore: app(unito.body.token), tokenB, tokenG: unito.body.token, B, G };
}

const ieri = (pid) => amb.db.query(`update pacchetto set arrivato = current_date - 1 where pid = $1`, [pid]);

test('abbinamento con QR: il genitore riceve dal giorno dopo e decifra; il server ha solo byte cifrati', async () => {
  const x = await abbina('qr');
  const p = await pacchetto(x);
  assert.equal((await x.bambino.post(`/api/legame/${x.pid}/pacchetti`, { pacchetti: [p] })).status, 201);
  // Lo stesso giorno il genitore non vede niente (così non capisce a che ora il bambino ha giocato).
  assert.deepEqual((await x.genitore.get(`/api/legame/${x.pid}/pacchetti`)).body, { pacchetti: [] });
  await ieri(x.pid);
  const r = await x.genitore.get(`/api/legame/${x.pid}/pacchetti`);
  assert.equal(r.body.pacchetti.length, 1);
  assert.deepEqual(Object.keys(r.body.pacchetti[0]).sort(), ['contenuto', 'id']); // nessuna data, nessuna ora
  const chiaro = await apriPacchetto(x.G.chiave, r.body.pacchetti[0].contenuto, x.pid);
  assert.equal(chiaro.data, '2026-12-05');
  assert.deepEqual(chiaro.attivita.map((a) => a.c), ['game:bdpq', 'tool:read']);
  // Il server non riesce a leggerlo: nel database niente testo in chiaro, e con le sole chiavi pubbliche non si deriva la chiave.
  const db = JSON.stringify((await amb.db.query('select * from legame l join pacchetto p using (pid) where pid = $1', [x.pid])).rows);
  for (const parola of ['bdpq', 'tool:read', '2026-12-05', x.tokenB, x.tokenG]) assert.equal(db.includes(parola), false, parola);
  // "Il server" con una sua chiave e le chiavi pubbliche salvate: senza il segreto del QR non apre niente.
  const altro = await L.nuovaCoppia();
  const salvata = (await amb.db.query('select chiave_invio, chiave_ricezione from legame where pid = $1', [x.pid])).rows[0];
  for (const pub of [salvata.chiave_invio, salvata.chiave_ricezione]) {
    const finta = await L.chiave(altro.privateKey, L.deb64u(pub), new Uint8Array(16), L.deb64u(x.pid));
    assert.equal(await apriPacchetto(finta.chiave, r.body.pacchetti[0].contenuto, x.pid), null);
  }
  // Tutti i pacchetti hanno la stessa lunghezza, qualunque cosa contengano.
  const pieno = { data: '2026-12-04', attivita: L.CODICI.map((c) => ({ c, min: 240, fatte: 99, lucciole: c.startsWith('game:') ? 99 : 0 })) };
  assert.equal((await pacchetto(x, pieno)).length, p.length);
  // Conferma → il server cancella subito.
  assert.equal((await x.genitore.post(`/api/legame/${x.pid}/pacchetti/conferma`, { ids: [r.body.pacchetti[0].id] })).status, 204);
  assert.equal((await amb.db.query('select count(*)::int n from pacchetto where pid = $1', [x.pid])).rows[0].n, 0);
});

test('codice breve: 5 tentativi sbagliati e si blocca; abbinamento corretto con le 3 figure', async () => {
  const x = await abbina('codice');
  assert.equal(x.G.figure.length, 3);
  // Il codice non arriva mai al server: c'è solo il suo hash.
  assert.equal(JSON.stringify((await amb.db.query('select * from legame')).rows).includes(x.codice), false);
  const altro = L.codiceBreve();
  await app().post('/api/legame', { pid: nuovoPid(), chiave: await nuovaChiave(), codice: await L.hashCodice(altro) });
  const sbagliato = app(null);
  const prova = (c) => fetch(`${amb.base}/api/legame/codice`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Lucciola': '1', 'X-Forwarded-For': '10.7.7.7' }, body: JSON.stringify({ codice: c }) })
    .then(async (r) => [r.status, await r.json()]);
  for (let i = 4; i >= 1; i--) assert.deepEqual(await prova(await L.hashCodice('ZZZZZZZZZZ')), [422, { errore: 'codice_errato', tentativi: i }]);
  assert.deepEqual(await prova(await L.hashCodice('ZZZZZZZZZZ')), [423, { errore: 'codice_bloccato' }]);
  // Bloccato: per 10 minuti anche il codice giusto non passa da quel telefono.
  assert.equal((await prova(await L.hashCodice(altro)))[0], 423);
  assert.ok(sbagliato);
});

test('uso singolo, 10 minuti, un solo telefono del genitore', async () => {
  const x = await abbina('qr');
  const g2 = await nuovaChiave();
  const r = await app().post(`/api/legame/${x.pid}/unisci`, { chiave: g2, prova: 'a'.repeat(43) });
  assert.equal(r.status, 410);
  assert.equal(r.body.errore, 'legame_scaduto');
  // Scaduto: dopo 10 minuti non ci si unisce più.
  const pid = nuovoPid();
  await app().post('/api/legame', { pid, chiave: await nuovaChiave() });
  await amb.db.query(`update legame set scade_il = now() - interval '1 second' where pid = $1`, [pid]);
  assert.equal((await app().post(`/api/legame/${pid}/unisci`, { chiave: g2, prova: 'a'.repeat(43) })).status, 410);
  assert.equal((await app().get(`/api/legame/${pid}`)).status, 410);
  // Dopo l'abbinamento la chiave del bambino non si legge più.
  assert.equal((await app().get(`/api/legame/${x.pid}`)).status, 410);
});

test('nessun genitore legge i pacchetti di un altro; i token sbagliati rispondono come un abbinamento chiuso', async () => {
  const a = await abbina('qr');
  const b = await abbina('qr');
  await a.bambino.post(`/api/legame/${a.pid}/pacchetti`, { pacchetti: [await pacchetto(a)] });
  await ieri(a.pid);
  // Il genitore di b usa il suo token sull'abbinamento di a: 410, niente pacchetti.
  for (const r of [await b.genitore.get(`/api/legame/${a.pid}/pacchetti`), await a.bambino.get(`/api/legame/${a.pid}/pacchetti`),
    await app('inventato-inventato-inventato').get(`/api/legame/${a.pid}/pacchetti`), await app().get(`/api/legame/${a.pid}/pacchetti`)]) {
    assert.equal(r.status, 410);
    assert.deepEqual(r.body, { errore: 'legame_chiuso' });
  }
  // Il bambino non può scaricare né confermare; il genitore non può mandare.
  assert.equal((await a.genitore.post(`/api/legame/${a.pid}/pacchetti`, { pacchetti: [await pacchetto(a)] })).status, 410);
  // E con la chiave di b il pacchetto di a non si apre.
  const p = (await a.genitore.get(`/api/legame/${a.pid}/pacchetti`)).body.pacchetti[0];
  assert.equal(await apriPacchetto(b.G.chiave, p.contenuto, a.pid), null);
  assert.notEqual(await apriPacchetto(a.G.chiave, p.contenuto, a.pid), null);
});

test('solo pacchetti da 1024 byte, nessun campo in più', async () => {
  const x = await abbina('qr');
  for (const corpo of [{ pacchetti: ['abc'] }, { pacchetti: [`${'A'.repeat(1381)}`] }, { pacchetti: [] },
    { pacchetti: [await pacchetto(x)], giorno: '2026-12-05' }, { pacchetti: [await pacchetto(x)], ora: '10:00' }]) {
    assert.equal((await x.bambino.post(`/api/legame/${x.pid}/pacchetti`, corpo)).status, 422);
  }
  assert.equal((await app().post('/api/legame', { pid: nuovoPid(), chiave: await nuovaChiave(), nome: 'Luca' })).status, 422);
});

test('scollegare dal genitore: pacchetti cancellati, il bambino riceve 410 legame_chiuso al primo invio', async () => {
  const x = await abbina('qr');
  await x.bambino.post(`/api/legame/${x.pid}/pacchetti`, { pacchetti: [await pacchetto(x)] });
  assert.equal((await x.genitore.del(`/api/legame/${x.pid}`)).status, 204);
  assert.equal((await amb.db.query('select count(*)::int n from legame where pid = $1', [x.pid])).rows[0].n, 0);
  assert.equal((await amb.db.query('select count(*)::int n from pacchetto where pid = $1', [x.pid])).rows[0].n, 0);
  const r = await x.bambino.post(`/api/legame/${x.pid}/pacchetti`, { pacchetti: [await pacchetto(x)] });
  assert.deepEqual([r.status, r.body], [410, { errore: 'legame_chiuso' }]);
  // Nell'elenco delle cancellazioni solo data (senza ora) e pid.
  const righe = readFileSync(amb.config.fileCancellazioni, 'utf8').trim().split('\n');
  assert.match(righe.at(-1), new RegExp(`^\\d{4}-\\d{2}-\\d{2} legame:${x.pid}$`));
  // Anche dal lato del bambino si può scollegare.
  const y = await abbina('qr');
  assert.equal((await y.bambino.del(`/api/legame/${y.pid}`)).status, 204);
  assert.equal((await y.genitore.get(`/api/legame/${y.pid}/pacchetti`)).status, 410);
});

test('nessuna ora salvata: niente log tecnici, niente righe con l\'ora', async () => {
  const prima = (await amb.db.query('select count(*)::int n from log_tecnico')).rows[0].n;
  const x = await abbina('codice');
  await x.bambino.post(`/api/legame/${x.pid}/pacchetti`, { pacchetti: [await pacchetto(x)] });
  await x.genitore.get(`/api/legame/${x.pid}/pacchetti`);
  assert.equal((await amb.db.query('select count(*)::int n from log_tecnico')).rows[0].n, prima);
  // Dopo l'abbinamento la pulizia toglie anche l'ora di scadenza.
  await amb.db.query(`update legame set scade_il = now() - interval '1 minute' where pid = $1`, [x.pid]);
  await amb.piazza.pulizia();
  assert.equal((await amb.db.query('select scade_il from legame where pid = $1', [x.pid])).rows[0].scade_il, null);
});

test('conservazione: pacchetti dopo 14 giorni, abbinamenti fermi dopo 90, abbinamenti mai completati', async () => {
  const x = await abbina('qr');
  await x.bambino.post(`/api/legame/${x.pid}/pacchetti`, { pacchetti: [await pacchetto(x), await pacchetto(x)] });
  await amb.db.query(`update pacchetto set arrivato = current_date - 15 where id = (select id from pacchetto where pid = $1 limit 1)`, [x.pid]);
  const y = await abbina('qr');
  await amb.db.query(`update legame set ultimo_uso = current_date - 91 where pid = $1`, [y.pid]);
  const z = nuovoPid();
  await app().post('/api/legame', { pid: z, chiave: await nuovaChiave() });
  await amb.db.query(`update legame set scade_il = now() - interval '1 minute' where pid = $1`, [z]);
  const fatto = await amb.piazza.pulizia();
  assert.ok(fatto.pacchetto >= 1 && fatto.legame_fermo >= 1 && fatto.legame_scaduto >= 1);
  assert.equal((await amb.db.query('select count(*)::int n from pacchetto where pid = $1', [x.pid])).rows[0].n, 1);
  assert.equal((await amb.db.query('select count(*)::int n from legame where pid = any($1)', [[y.pid, z]])).rows[0].n, 0);
});

test('CORS solo per l\'app Android, senza cookie, e solo sulle rotte del passaggio', async () => {
  const pre = await fetch(`${amb.base}/api/legame`, { method: 'OPTIONS', headers: { Origin: 'https://localhost', 'Access-Control-Request-Method': 'POST' } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), 'https://localhost');
  assert.match(pre.headers.get('access-control-allow-headers'), /Authorization/);
  assert.equal(pre.headers.get('access-control-allow-credentials'), null);
  const r = await app(null, 'https://localhost').post('/api/legame', { pid: nuovoPid(), chiave: await nuovaChiave() });
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://localhost');
  // Altre origini e altre rotte: niente CORS.
  const altra = await fetch(`${amb.base}/api/legame`, { method: 'OPTIONS', headers: { Origin: 'https://esempio.it' } });
  assert.equal(altra.headers.get('access-control-allow-origin'), null);
  const piazza = await fetch(`${amb.base}/api/sessione`, { headers: { Origin: 'https://localhost' } });
  assert.equal(piazza.headers.get('access-control-allow-origin'), null);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});
