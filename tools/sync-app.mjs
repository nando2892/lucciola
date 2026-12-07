#!/usr/bin/env node
/* Copia l'app (app.html) nelle due build: mobile/ (Android con Capacitor) e web/app/ (PWA su GitHub Pages).
   Uniche differenze: intestazione PWA e registrazione del service worker; in web/app/ font, script e testi stanno una cartella sopra.
   I service worker (mobile/sw.js, web/app/sw.js) si aggiornano a mano: cambiate la versione quando cambiano i file in cache.
   Uso: node tools/sync-app.mjs */
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..'),p=f=>join(ROOT,f);
execFileSync('node',[p('tools/testi-app.mjs'),'controlla'],{stdio:'inherit'});
const PWA=`<title>Lucciola</title>
<meta name="theme-color" content="#FFC83D">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Lucciola">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" href="icons/icon-192.png">
`;
const SW='<script>if("serviceWorker" in navigator&&location.protocol==="https:"){navigator.serviceWorker.register("sw.js").catch(()=>{})}</script>\n</body>';
const sost=(s,a,b)=>{if(!s.includes(a))throw new Error('manca in app.html: '+a);return s.replace(a,b)};
let mob=sost(sost(readFileSync(p('app.html'),'utf8'),'<title>App di Lu</title>\n',PWA),'</body>',SW);
const web=mob.replace(/(href|src)="(fonts|js)\//g,'$1="../$2/').replace('data-testi="testi/app.','data-testi="../testi/app.');
writeFileSync(p('mobile/index.html'),mob);writeFileSync(p('web/app/index.html'),web);
for(const d of ['mobile/js','mobile/testi','web/js','web/testi'])mkdirSync(p(d),{recursive:true});
for(const d of ['mobile','web']){for(const f of ['testi.js','qr.js','legame.js'])copyFileSync(p('js/'+f),p(d+'/js/'+f));for(const f of ['app.it.json','giochi.it.json'])copyFileSync(p('testi/'+f),p(d+'/testi/'+f))}
console.log('mobile/ e web/app/ allineate');
