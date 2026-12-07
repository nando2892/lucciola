#!/usr/bin/env node
/* App genitori (LUC-118): prende dal sito lo stile e il markup della Piazza, così c'è un solo codice (roadmap §7.2 punto 4).
   1. stile di index.html (<style>…</style>)   → genitori/sito.css
   2. vista data-view="genitori" di index.html → genitori/index.html, tra <!-- piazza:inizio --> e <!-- piazza:fine -->,
      con #genitori → #piazza e i link alle pagine del sito una cartella sopra
   3. genitori/ → web/genitori/ (più design/ e i file condivisi che usa)
   Uso: node tools/sync-genitori.mjs */
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync,statSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..'),p=f=>join(ROOT,f);
const sito=readFileSync(p('index.html'),'utf8');

const stile=/<style>([\s\S]*?)<\/style>/.exec(sito);
if(!stile)throw new Error('manca <style> in index.html');
writeFileSync(p('genitori/sito.css'),'/* generato da index.html con tools/sync-genitori.mjs: non modificare qui */\n'+stile[1].trim()+'\n');

const inizio=sito.indexOf('<section class="view" data-view="genitori"');
const fine=sito.indexOf('<section class="view"',inizio+10);
if(inizio<0||fine<0)throw new Error('vista della Piazza non trovata in index.html');
const piazza=sito.slice(inizio,fine).trimEnd()
  .replace('data-view="genitori"','data-view="piazza"')
  .replace(/href="#genitori/g,'href="#piazza')
  .replace(/href="(regolamento|privacy)\.html/g,'href="../$1.html');
const app=readFileSync(p('genitori/index.html'),'utf8');
const A='<!-- piazza:inizio (generato da tools/sync-genitori.mjs: non modificare qui) -->',B='<!-- piazza:fine -->';
const a=app.indexOf(A),b=app.indexOf(B);
if(a<0||b<0)throw new Error('segnaposto della Piazza non trovati in genitori/index.html');
/* testi di riserva dell'HTML uguali ai file dei testi (G8), solo per i testi semplici: senza **, a capo o tag */
const T=Object.assign({},...['it','genitori.it','genitori-app.it'].map(f=>JSON.parse(readFileSync(p(`testi/${f}.json`),'utf8'))));
const esc=v=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const sciogli=v=>v.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
let nuovo=app.slice(0,a+A.length)+'\n'+piazza+'\n'+app.slice(b);
nuovo=nuovo.replace(/(<(\w+)[^>]*?data-t="([\w.:-]+)"[^>]*>)([^<]*)(<\/\2>)/g,(m,apre,tag,k,c,chiude)=>{
  const v=T[k];return v==null||/\*\*|\n/.test(v)||sciogli(c).trim()===v.trim()?m:apre+esc(v)+chiude});
writeFileSync(p('genitori/index.html'),nuovo);

/* copia per il sito pubblicato: web/genitori accanto a web/js, web/testi, web/fonts */
function copia(da,a){mkdirSync(a,{recursive:true});for(const f of readdirSync(da)){const x=join(da,f),y=join(a,f);statSync(x).isDirectory()?copia(x,y):copyFileSync(x,y)}}
copia(p('genitori'),p('web/genitori'));
for(const f of ['js/testi.js','js/piazza.js','js/legame.js','js/vendor/jsqr-1.4.0.js','js/vendor/jsqr-1.4.0.LICENSE.txt','js/vendor/pdfkit-0.21.0.standalone.js','js/vendor/pdfkit-0.21.0.LICENSE.txt','fonts/lexend-400-latin.woff','fonts/lexend-700-latin.woff','fonts/OFL.txt','testi/genitori.it.json','testi/genitori-app.it.json']){mkdirSync(dirname(p('web/'+f)),{recursive:true});copyFileSync(p(f),p('web/'+f))}
console.log('genitori/ e web/genitori/ allineate');
