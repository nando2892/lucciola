/* App genitori (LUC-118). v4: codici nuovi della fase 1 (strumenti e giochi) con nome, frase e voce per il PDP; Timer con pause tra gli aiuti per organizzarsi nel report (LUC-236). v3: report sul telefono (LUC-165): report.js, PDFKit e Lexend per il PDF in cache, così il report si crea anche offline.
   v2: lettore QR jsQR per Safari, caricato solo con la fotocamera. v1. Il guscio dell'app in cache per l'uso offline (AG1).
   Mai in cache /api/ (sessione, Piazza, abbinamento, pacchetti del riepilogo: §0.1 e piazza-backend.md §4) né altri domini.
   Il riepilogo offline sta in IndexedDB, le ultime guide lette in localStorage: non passano da qui. */
const C='lucciola-genitori-v4',F=['./','index.html','sito.css','genitori.css','genitori.js','report.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png',
  '../js/testi.js','../js/legame.js','../js/piazza.js','../testi/it.json','../testi/genitori.it.json','../testi/genitori-app.it.json',
  '../js/vendor/pdfkit-0.21.0.standalone.js','../fonts/lexend-400-latin.woff','../fonts/lexend-700-latin.woff',
  '../fonts/fonts.css','../fonts/lexend-300-700-latin.woff2','../fonts/lexend-300-700-latin-ext.woff2','../fonts/bricolage-grotesque-400-800-latin.woff2','../fonts/bricolage-grotesque-400-800-latin-ext.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('lucciola-genitori-')&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
/* prima la rete (testi e codice sempre aggiornati), la cache solo se la rete manca */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/api/'))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{})}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
