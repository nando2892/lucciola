#!/usr/bin/env node
/* Stile condiviso tra le due aree del sito (LUC-120, PR1). Fonte unica: il blocco <style> di index.html
   (lì lo aggiorna anche tools/lu-sito.py per la Lu nuova). professionisti.html legge la copia in css/sito.css.
   Copia anche il simbolo di Lu della barra (<!-- LU:mark -->…<!-- /LU:mark -->) da index.html a professionisti.html.
   node tools/stile-sito.mjs            → riscrive css/sito.css
   node tools/stile-sito.mjs controlla  → esce con errore se css/sito.css non coincide con index.html */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..');
const src=readFileSync(join(ROOT,'index.html'),'utf8');
const m=src.match(/<style>\n([\s\S]*?)<\/style>/);
if(!m){console.error('✗ blocco <style> non trovato in index.html');process.exit(1)}
const css='/* Generato da tools/stile-sito.mjs a partire da index.html: non modificare a mano. */\n'+m[1];
const file=join(ROOT,'css','sito.css');
const MARK=/<!-- LU:mark -->[\s\S]*?<!-- \/LU:mark -->/;
const mark=src.match(MARK)?.[0];
const filePro=join(ROOT,'professionisti.html');
const pro=readFileSync(filePro,'utf8');
const proNuovo=mark&&MARK.test(pro)?pro.replace(MARK,()=>mark):pro;
if(process.argv[2]==='controlla'){
  let ora='';try{ora=readFileSync(file,'utf8')}catch{}
  const male=[];
  if(ora!==css)male.push('css/sito.css non è allineato a index.html');
  if(proNuovo!==pro)male.push('il simbolo di Lu (LU:mark) di professionisti.html non è quello di index.html');
  if(male.length){console.error(male.map(m=>'✗ '+m).join('\n')+'\n  → node tools/stile-sito.mjs');process.exit(1)}
  console.log('✓ css/sito.css e simbolo di Lu allineati a index.html');
}else{
  mkdirSync(dirname(file),{recursive:true});writeFileSync(file,css);
  if(proNuovo!==pro)writeFileSync(filePro,proNuovo);
  console.log('css/sito.css aggiornato'+(proNuovo!==pro?', simbolo di Lu copiato in professionisti.html':''));
}
