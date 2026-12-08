#!/usr/bin/env node
/* Icone a linea degli strumenti (LUC-223, Sofia): copia i <symbol id="ico-…"> di design/strumenti-v2/icone.svg in app.html,
   tra i segnaposto STRUMENTI:icone. Le classi del disegno (.i tratto, .dot punto) diventano attributi con currentColor,
   così l'icona prende il colore del testo (navy). Si rilancia quando Sofia cambia un'icona; poi node tools/sync-app.mjs.
   Uso: node tools/icone-app.mjs */
import {readFileSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..');
const svg=readFileSync(join(ROOT,'design/strumenti-v2/icone.svg'),'utf8');
const simboli=[...svg.matchAll(/<symbol id="ico-[\s\S]*?<\/symbol>/g)].map(m=>m[0]
  .replace(/class="i"/g,'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"')
  .replace(/class="dot"/g,'fill="currentColor" stroke="none"').replace(/>\s+</g,'><').replace(/\s+/g,' '));
if(simboli.length<20)throw new Error('icone.svg: trovate solo '+simboli.length+' icone');
const A='<!-- STRUMENTI:icone -->',B='<!-- /STRUMENTI:icone -->',p=join(ROOT,'app.html');
const src=readFileSync(p,'utf8'),i=src.indexOf(A),j=src.indexOf(B);
if(i<0||j<i)throw new Error('mancano i segnaposto '+A+' in app.html');
const out=src.slice(0,i+A.length)+'\n'+simboli.map(s=>'  '+s).join('\n')+'\n'+src.slice(j);
if(out!==src){writeFileSync(p,out);console.log(simboli.length+' icone degli strumenti aggiornate in app.html')}else console.log('app.html era già aggiornato');
