#!/usr/bin/env node
/* Squadra Scintilla (LUC-231): copia i personaggi da design/avventure/scintilla/ in app.html, come <template id="pers-…">.
   Si rilancia quando Sofia cambia un disegno (LUC-235). Poi node tools/sync-app.mjs per le build.
   Uso: node tools/scintilla-app.mjs */
import {readFileSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..'),DIR=join(ROOT,'design/avventure/scintilla');
const PERS={tartaruga:'tartaruga-turbo.svg',eroe:'eroe-base.svg',pasticcio:'professor-pasticcio.svg'};
/* Tartaruga Torchio usa il disegno tartaruga-turbo.svg di Sofia (decisione di Chiara ed Elena, LUC-231: nome e frasi cambiano, il disegno resta).
   nell'app i personaggi sono decorativi (il testo accanto dice chi parla): niente role/aria-label, niente commenti */
const pulisci=s=>s.replace(/<\?xml[^>]*>|<!--[\s\S]*?-->/g,'').replace(/\s(role|aria-label)="[^"]*"/g,'')
  .replace('<svg ','<svg aria-hidden="true" focusable="false" ').replace(/>\s+</g,'><').trim();
const tpl=Object.entries(PERS).map(([k,f])=>`<template id="pers-${k}">${pulisci(readFileSync(join(DIR,f),'utf8'))}</template>`).join('\n');
const A='<!-- SCINTILLA:pers -->',B='<!-- /SCINTILLA:pers -->',p=join(ROOT,'app.html');
const src=readFileSync(p,'utf8'),i=src.indexOf(A),j=src.indexOf(B);
if(i<0||j<i)throw new Error('mancano i segnaposto '+A+' in app.html');
const out=src.slice(0,i+A.length)+'\n'+tpl+'\n'+src.slice(j);
if(out!==src){writeFileSync(p,out);console.log('personaggi della Squadra Scintilla aggiornati in app.html')}else console.log('app.html era già aggiornato');
