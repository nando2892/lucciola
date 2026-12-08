// B6: prova di sicurezza di base (XSS, dati di altri utenti, moderazione senza ruolo) e intestazioni.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { avviaAmbiente } from './aiuto.js';

let amb;
before(async () => { amb = await avviaAmbiente({ cookieSecure: true }); });
after(() => amb.chiudi());

const XSS = '<script>alert(1)</script><img src=x onerror=alert(2)>';

test('XSS: il testo si salva e torna come testo dentro JSON, mai come HTML', async () => {
  const a = await amb.iscrivi('xss@esempio.it', 'Genitore Xss');
  const d = await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: `Titolo ${XSS}`, testo: XSS });
  assert.equal(d.status, 201);
  const r = await a.get(`/api/piazza/discussioni/${d.body.id}`);
  assert.equal(r.body.discussione.testo, XSS); // identico: è il sito a mostrarlo con textContent
  assert.match(r.headers.get('content-type'), /^application\/json/);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
  // Nessuna risposta dell'API è HTML.
  for (const p of ['/api/piazza/discussioni', '/api/inesistente', `/api/piazza/discussioni/${d.body.id}`]) {
    assert.doesNotMatch((await a.get(p)).headers.get('content-type'), /html/);
  }
});

test('intestazioni: niente cache, niente indicizzazione, HTTPS, cookie Secure/HttpOnly/SameSite', async () => {
  const c = amb.client();
  await c.post('/api/iscrizione', { email: 'cookie@esempio.it', nome: 'Genitore Cookie', consensi: (await import('./aiuto.js')).CONSENSI });
  const v = await amb.entra(c, 'cookie@esempio.it');
  for (const f of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(v.setCookie.includes(f), f);
  const r = await c.get('/api/sessione');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(r.headers.get('strict-transport-security'), /max-age/);
  assert.equal(r.headers.get('access-control-allow-origin'), null); // nessun CORS
  // Nel database ci sono solo gli hash dei token, mai i token.
  const token = c.cookie.split('=')[1];
  const tutto = JSON.stringify((await amb.db.query('select * from sessione')).rows) + JSON.stringify((await amb.db.query('select * from link_accesso')).rows);
  assert.equal(tutto.includes(token), false);
});

test('senza sessione la Piazza non si legge', async () => {
  const c = amb.client();
  for (const p of ['/api/piazza/discussioni', '/api/sessione', '/api/account/dati', '/api/moderazione/coda']) {
    const r = await c.get(p);
    assert.equal(r.status, 401, p);
    assert.deepEqual(r.body, { errore: 'non_autenticato' });
  }
  // Un cookie inventato non vale.
  assert.equal((await c.get('/api/sessione', { Cookie: 'piazza_sessione=inventato' })).status, 401);
});

test('CSRF: le richieste che cambiano dati senza X-Lucciola: 1 vengono rifiutate', async () => {
  const a = await amb.iscrivi('csrf@esempio.it', 'Genitore Csrf');
  const senza = amb.client({ senzaIntestazione: true });
  const r = await senza.post('/api/iscrizione', { email: 'z@esempio.it' });
  assert.equal(r.status, 403);
  // Con il cookie della vittima ma senza intestazione (come farebbe un modulo di un altro sito).
  const attacco = await fetch(`${amb.base}/api/account`, { method: 'DELETE', headers: { Cookie: a.cookie } });
  assert.equal(attacco.status, 403);
  const modulo = await fetch(`${amb.base}/api/piazza/discussioni`, {
    method: 'POST', headers: { Cookie: a.cookie, 'Content-Type': 'text/plain', 'X-Lucciola': '1' }, body: '{}',
  });
  assert.equal(modulo.status, 415);
  assert.equal((await a.get('/api/sessione')).status, 200);
});

test('dati di altri utenti: messaggi in revisione, modifica, cancellazione, export', async () => {
  const a = await amb.iscrivi('vittima@esempio.it', 'Vittima');
  const b = await amb.iscrivi('curioso@esempio.it', 'Curioso');
  const inRev = await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Privato', testo: 'Non ce la faccio, vorrei morire' });
  assert.equal(inRev.body.stato, 'in_revisione');
  assert.equal((await b.get(`/api/piazza/discussioni/${inRev.body.id}`)).status, 404);
  const pub = await a.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Pubblico', testo: 'Ciao a tutti' });
  assert.equal((await b.patch(`/api/piazza/messaggi/${pub.body.id}`, { testo: 'manomesso' })).status, 404);
  assert.equal((await b.del(`/api/piazza/messaggi/${pub.body.id}`)).status, 404);
  assert.equal((await b.get(`/api/piazza/discussioni/${pub.body.id}`)).body.discussione.testo, 'Ciao a tutti');
  const exp = JSON.stringify((await b.get('/api/account/dati')).body);
  assert.equal(exp.includes('vittima@esempio.it'), false);
  assert.equal(exp.includes('Ciao a tutti'), false);
  // L'email non compare mai nelle viste pubbliche.
  assert.equal(JSON.stringify((await b.get('/api/piazza/discussioni')).body).includes('@'), false);
  // Id non validi non fanno trapelare errori del database.
  assert.deepEqual((await b.get('/api/piazza/discussioni/00000000-0000-0000-0000-00000000000z')).body, { errore: 'non_trovato' });
});

test('funzioni di moderazione senza ruolo o senza secondo fattore', async () => {
  const g = await amb.iscrivi('furbo@esempio.it', 'Genitore Furbo');
  const altro = await amb.iscrivi('bersaglio@esempio.it', 'Bersaglio');
  const d = await altro.post('/api/piazza/discussioni', { argomento: 'compiti', titolo: 'Bersaglio', testo: 'Testo' });
  const chiamate = [
    ['get', '/api/moderazione/coda'],
    ['get', `/api/moderazione/messaggi/${d.body.id}`],
    ['post', `/api/moderazione/messaggi/${d.body.id}/azione`, { azione: 'nascondi', motivo: 'regola_4' }],
    ['post', `/api/moderazione/account/${altro.id}/escludi`, { motivo: 'regola_4' }],
    ['post', `/api/moderazione/account/${altro.id}/messaggio`, { modello: 'M4', motivo: 'caso_delicato' }],
    ['get', '/api/moderazione/registro'],
    ['get', '/api/moderazione/report?mese=2026-12'],
  ];
  for (const [m, p, b] of chiamate) {
    const r = await g[m](p, b);
    assert.equal(r.status, 403, p);
    assert.deepEqual(r.body, { errore: 'vietato' });
  }
  assert.equal((await g.post('/api/moderazione/secondo-fattore', { codice: '123456' })).status, 403);
  // Moderatore senza secondo fattore: nessuna funzione.
  const mod = await amb.staff('mod-senza@lucciola.test');
  for (const [m, p, b] of chiamate) assert.equal((await mod[m](p, b)).status, 401, p);
  assert.equal((await amb.db.query('select stato from messaggio where id = $1', [d.body.id])).rows[0].stato, 'pubblicato');
  // Troppi tentativi sul secondo fattore: blocco temporaneo.
  let ultimo;
  for (let i = 0; i < 11; i++) ultimo = await mod.post('/api/moderazione/secondo-fattore', { codice: '000000' });
  assert.equal(ultimo.status, 429);
});

test('limiti: corpo troppo grande, JSON non valido, troppe iscrizioni dallo stesso IP', async () => {
  const c = amb.client();
  assert.equal((await c.post('/api/accesso', 'x'.repeat(40000))).status, 413);
  assert.equal((await c.post('/api/accesso', '{rotto')).status, 422);
  let ultimo;
  for (let i = 0; i < 11; i++) ultimo = await c.post('/api/accesso', { email: `n${i}@esempio.it` });
  assert.equal(ultimo.status, 429);
});
