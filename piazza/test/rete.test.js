// B5: nessuna richiesta verso domini esterni. Il server apre connessioni solo verso il database e,
// in produzione, verso il server SMTP configurato (fornitore UE approvato).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { readFileSync, readdirSync } from 'node:fs';
import { avviaAmbiente, CONSENSI } from './aiuto.js';

test('B5: nel codice nessun indirizzo esterno e nessuna chiamata HTTP in uscita', () => {
  const cartella = new URL('../src/', import.meta.url);
  // Anche le sottocartelle: la moderazione IA (moderazione-ia/) non chiama nessun fornitore (LUC-196).
  const file = readdirSync(cartella, { recursive: true }).filter((f) => f.endsWith('.js'));
  assert.ok(file.includes('moderazione-ia/index.js') && file.includes('moderazione-ia/finta.js'));
  for (const f of file) {
    const src = readFileSync(new URL(f, cartella), 'utf8');
    // Unica eccezione: push.js (web push, R-16). Apre https solo con PUSH_ATTIVE=1 e solo verso i servizi push dei browser.
    if (f === 'push.js') {
      assert.match(src, /if \(!chiavi\) return \{ attive: false/);
      assert.match(src, /await import\('node:https'\)/);
      assert.match(src, /if \(!endpointValido\(endpoint\)\) return ko/);
      continue;
    }
    assert.doesNotMatch(src, /\bfetch\(|https?\.request|https?\.get\(|from 'node:https'|import\('node:https'\)|axios|got\(/, f);
    const url = [...src.matchAll(/https?:\/\/[^\s'"`]+/g)].map((m) => m[0]).filter((u) => !/^https?:\/\/(localhost|piazza\.local|\$\{)/.test(u));
    assert.deepEqual(url, [], f);
  }
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['nodemailer', 'pg']);
});

test('B5: durante un flusso completo il server non apre connessioni verso l\'esterno', async () => {
  const amb = await avviaAmbiente();
  const originale = net.Socket.prototype.connect;
  const destinazioni = [];
  net.Socket.prototype.connect = function (...args) {
    // Node passa gli argomenti già normalizzati come [opzioni, callback].
    const primo = Array.isArray(args[0]) ? args[0][0] : args[0];
    const o = typeof primo === 'object' ? primo : { port: primo, host: args[1] };
    destinazioni.push(o.host || o.path || 'sconosciuto');
    return originale.apply(this, args);
  };
  try {
    const a = await amb.iscrivi('rete@esempio.it', 'Genitore Rete', { consensi: CONSENSI });
    const d = await a.post('/api/piazza/discussioni', { argomento: 'emozioni', titolo: 'Aiuto', testo: 'vuole morire' });
    await a.post(`/api/piazza/discussioni/${d.body.id}/risposte`, { testo: 'Visita www.esempio.it' });
    await a.get('/api/account/dati');
    await a.del('/api/account');
  } finally {
    net.Socket.prototype.connect = originale;
    await amb.chiudi();
  }
  assert.ok(destinazioni.length > 0);
  assert.deepEqual([...new Set(destinazioni)], ['127.0.0.1']); // solo il client di prova verso il server locale
});
