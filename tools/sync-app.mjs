#!/usr/bin/env node
/* Copia l'app (app.html) nelle due build: mobile/ (Android con Capacitor) e web/app/ (PWA su GitHub Pages).
   Uniche differenze: intestazione PWA e registrazione del service worker; in web/app/ font, script e testi stanno una cartella sopra.
   Copia anche gli mp3 della voce di Lu da web/app/voce/ a mobile/voce/ e le figure di img/fig/ in tutte e due (con img/fig/indice.json).
   I service worker (mobile/sw.js, web/app/sw.js) si aggiornano a mano: cambiate la versione quando cambiano i file in cache.
   Uso: node tools/sync-app.mjs */
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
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
/* il service worker si registra anche su localhost, così cache offline e Range si provano in locale (LUC-158) */
const SW='<script>if("serviceWorker" in navigator&&(location.protocol==="https:"||/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname))){navigator.serviceWorker.register("sw.js").catch(()=>{})}</script>\n</body>';
const sost=(s,a,b)=>{if(!s.includes(a))throw new Error('manca in app.html: '+a);return s.replace(a,b)};
/* voce di Lu (LUC-155): gli mp3 stanno in web/app/voce/ (tools/voce-lu.py); nelle build sono accanto a index.html */
let mob=sost(sost(sost(readFileSync(p('app.html'),'utf8'),'<title>App di Lu</title>\n',PWA),'</body>',SW),'data-voce="web/app/voce/"','data-voce="voce/"');
const web=mob.replace(/(href|src)="(fonts|js)\//g,'$1="../$2/').replace('data-testi="testi/app.','data-testi="../testi/app.')
  .replace('data-ocr="js/vendor/tesseract-7.0.0/"','data-ocr="vendor/tesseract-7.0.0/"');
writeFileSync(p('mobile/index.html'),mob);writeFileSync(p('web/app/index.html'),web);
for(const d of ['mobile/js','mobile/testi','web/js','web/testi'])mkdirSync(p(d),{recursive:true});
/* carte del corsivo dell'Alfabetiere: dal json di Sofia al modulo js/strumenti/alfa-corsivo.js (LUC-237) */
execFileSync(process.execPath,[p('tools/alfa-corsivo.mjs')],{stdio:'ignore'});
/* moduli in file a parte (LUC-237): js/numeri.js, js/giochi/ e js/strumenti/ si copiano interi */
const MODULI=['numeri.js',...['giochi','strumenti'].flatMap(c=>{try{return readdirSync(p('js/'+c)).filter(f=>f.endsWith('.js')).map(f=>c+'/'+f)}catch(e){return[]}})];
for(const d of ['mobile','web']){for(const f of ['testi.js','qr.js','legame.js',...MODULI]){mkdirSync(dirname(p(d+'/js/'+f)),{recursive:true});copyFileSync(p('js/'+f),p(d+'/js/'+f))}for(const f of ['app.it.json','giochi.it.json'])copyFileSync(p('testi/'+f),p(d+'/testi/'+f))}
/* Foto che parla: Tesseract.js e il modello italiano (docs/librerie-esterne.md), stessi file in tutte e due le app */
const copiaDir=(da,a)=>{mkdirSync(p(a),{recursive:true});for(const f of readdirSync(p(da),{withFileTypes:true}))f.isDirectory()?copiaDir(da+'/'+f.name,a+'/'+f.name):copyFileSync(p(da+'/'+f.name),p(a+'/'+f.name))};
/* nella build web dentro /app/: il Web Worker di Tesseract passa dal service worker solo se sta nella sua area (B1 di Davide) */
copiaDir('js/vendor/tesseract-7.0.0','mobile/js/vendor/tesseract-7.0.0');copiaDir('js/vendor/tesseract-7.0.0','web/app/vendor/tesseract-7.0.0');
mkdirSync(p('mobile/voce'),{recursive:true});for(const f of readdirSync(p('web/app/voce')))copyFileSync(p('web/app/voce/'+f),p('mobile/voce/'+f));
/* figure di Sofia (img/fig, LUC-238) per l'Alfabetiere e i giochi: nelle build accanto a index.html, con l'elenco per la cache offline */
const FIG=readdirSync(p('img/fig')).filter(f=>f.endsWith('.svg')).sort();
for(const d of ['mobile','web/app']){mkdirSync(p(d+'/img/fig'),{recursive:true});for(const f of FIG)copyFileSync(p('img/fig/'+f),p(d+'/img/fig/'+f));
  writeFileSync(p(d+'/img/fig/indice.json'),JSON.stringify(FIG)+'\n')}
console.log('mobile/ e web/app/ allineate');
