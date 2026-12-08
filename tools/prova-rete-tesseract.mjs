// Verifica di rete di Tesseract.js (LUC-241, docs/verifica-rete-ocr.md). Uso:
//   node tools/prova-rete-tesseract.mjs <cartella tesseract.js> <cartella core> <cartella dati ita>
// Le cartelle sono quelle dei pacchetti npm (o quelle salvate nel progetto).
// Serve i file da 127.0.0.1, legge le pagine di prova A e B e registra ogni richiesta del browser,
// anche quelle del Web Worker. Esce con codice 1 se con i percorsi locali parte una richiesta esterna.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const [tjsDir, coreDir, itaDir] = process.argv.slice(2);
if (!itaDir) { console.error('Uso: node tools/prova-rete-tesseract.mjs <tesseract.js> <core> <dati ita>'); process.exit(2); }

const PAGINE = {
  A: 'LA LUCCIOLA LU VOLA NEL PRATO. È SERA E C\'È LA LUNA. LU ACCENDE LA SUA LUCE E SALUTA IL GUFO.',
  B: 'Bianca apre lo zaino: dentro ci sono 3 quaderni, l\'astuccio e una mela. «Perché hai portato la mela?» chiede Tommaso. «È la mia merenda» risponde lei. «Oggi c\'è ginnastica e dopo avrò fame.» Tommaso ride: anche lui ha la merenda, ma l\'ha già mangiata alle 9.',
};

const mappa = {
  '/v/tesseract.min.js': path.join(tjsDir, 'dist/tesseract.min.js'),
  '/v/worker.min.js': path.join(tjsDir, 'dist/worker.min.js'),
};
for (const f of fs.readdirSync(coreDir)) mappa['/v/core/' + f] = path.join(coreDir, f);
mappa['/v/lang/ita.traineddata.gz'] = path.join(itaDir, '4.0.0_best_int/ita.traineddata.gz');

const pagina = `<!doctype html><meta charset="utf-8"><title>prova</title>
<script src="/v/tesseract.min.js"></script>
<canvas id="c" width="1700" height="900"></canvas>`;

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(pagina); }
  const f = mappa[u.pathname];
  if (!f) { res.writeHead(404); return res.end(); }
  const tipo = f.endsWith('.js') ? 'text/javascript' : f.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
  res.writeHead(200, { 'content-type': tipo });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

async function prova(nome, opzioni, { blocca = false } = {}) {
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--no-sandbox'] });
  const richieste = [];
  const registra = (r) => richieste.push(r.url().slice(0, 140));
  browser.on('targetcreated', async (t) => {
    // le richieste dei Web Worker
    if (t.type() === 'worker' || t.type() === 'service_worker') {
      try { const s = await t.createCDPSession(); await s.send('Network.enable'); s.on('Network.requestWillBeSent', (e) => richieste.push('[worker] ' + e.request.url.slice(0, 140))); } catch {}
    }
  });
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    registra(r);
    if (blocca && !r.url().startsWith(base) && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) r.abort(); else r.continue();
  });
  // le richieste dei worker passano anche dal CDP della pagina
  const cdp = await page.target().createCDPSession();
  await cdp.send('Network.enable');
  cdp.on('Network.requestWillBeSent', (e) => richieste.push('[cdp] ' + e.request.url.slice(0, 140)));
  await page.goto(base + '/');
  const esito = await page.evaluate(async (opz, pagine) => {
    const out = {};
    const c = document.getElementById('c');
    const g = c.getContext('2d');
    try {
      const w = await Tesseract.createWorker('ita', 1, opz);
      for (const [k, testo] of Object.entries(pagine)) {
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = '#000'; g.font = (k === 'A' ? '56px' : '40px') + ' Georgia, serif';
        const parole = testo.split(' '); let riga = ''; let y = 80;
        for (const p of parole) {
          if (g.measureText(riga + p).width > c.width - 120) { g.fillText(riga, 60, y); riga = ''; y += k === 'A' ? 80 : 60; }
          riga += p + ' ';
        }
        g.fillText(riga, 60, y);
        const r = await w.recognize(c);
        out[k] = r.data.text.replace(/\s+/g, ' ').trim();
      }
      await w.terminate();
    } catch (e) { out.errore = String(e && e.message || e); }
    const dbs = indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : [];
    out.indexedDB = dbs;
    // cosa c'è dentro idb-keyval (chiavi)
    out.chiavi = await new Promise((res) => {
      const rq = indexedDB.open('keyval-store');
      rq.onsuccess = () => { try { const tx = rq.result.transaction('keyval', 'readonly'); const k = tx.objectStore('keyval').getAllKeys(); k.onsuccess = () => res(k.result); k.onerror = () => res('err'); } catch (e) { res('nessuna: ' + e.message); } };
      rq.onerror = () => res('err');
    });
    out.localStorage = Object.keys(localStorage);
    out.caches = await caches.keys();
    return out;
  }, opzioni, PAGINE);
  await browser.close();
  const esterne = [...new Set(richieste.map((u) => u.replace(/^\[\w+\] /, '')).filter((u) => !u.startsWith(base) && !u.startsWith('blob:') && !u.startsWith('data:')))];
  return { nome, esterne, tutte: [...new Set(richieste)], esito };
}

const locale = {
  workerPath: base + '/v/worker.min.js',
  corePath: base + '/v/core/',
  langPath: base + '/v/lang',
  workerBlobURL: false,
  cacheMethod: 'none',
};
const risultati = [];
risultati.push(await prova('1. predefinite (CDN bloccata, per vedere dove chiama)', {}, { blocca: true }));
risultati.push(await prova('2. tutto locale, cacheMethod none', locale));
risultati.push(await prova('3. tutto locale, cache predefinita (IndexedDB)', { ...locale, cacheMethod: undefined }));
server.close();
for (const r of risultati) {
  console.log('\n=== ' + r.nome);
  console.log('richieste esterne:', r.esterne.length ? r.esterne : 'NESSUNA');
  console.log('richieste totali (uniche):', r.tutte.length);
  for (const u of r.tutte) console.log('   ', u);
  console.log('esito:', JSON.stringify(r.esito, null, 1));
}
const fuori = risultati.slice(1).filter((r) => r.esterne.length || r.esito.errore);
console.log(fuori.length ? '\nNON PASSA: richieste esterne o errori con i percorsi locali' : '\nPASSA: con i percorsi locali nessuna richiesta esterna');
process.exit(fuori.length ? 1 : 0);
