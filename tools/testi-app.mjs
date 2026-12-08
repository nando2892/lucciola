#!/usr/bin/env node
/* Testi dell'app separati dal codice (G8), come tools/testi.mjs per il sito.
   node tools/testi-app.mjs controlla  → ogni chiave usata in app.html esiste in testi/app.it.json, nessuna è orfana,
                                         il testo di riserva nell'HTML coincide, nessuna frase scritta a mano fuori da data-t
   node tools/testi-app.mjs allinea    → riscrive il testo di riserva di app.html a partire da testi/app.it.json */
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..');
const PAGINA=join(ROOT,'app.html'),FILE_TESTI=join(ROOT,'testi','app.it.json');
/* chiavi pronte per gli strumenti v2 e i 4 giochi nuovi della fase 1 (LUC-219, LUC-239), non ancora nel codice */
const DOPO=['strumento.comune.','strumento.foto.','strumento.calc.','strumento.linea.','strumento.alfa.','strumento.colonna.',
  'strumento.timer.','strumento.misure.','strumento.problema.','strumento.pita.nascondi','strumento.pita.copri','strumento.pita.domanda.',
  'strumento.pita.riga.','strumento.lista.gruppo.','strumento.lista.passo.','strumento.lista.materia.','strumento.lista.cosa.',
  'strumento.lista.giorno.','strumento.lista.rilegge.','strumento.lista.passato','strumento.lista.zaino','grandi.strumenti.','grandi.giochi.',
  'gioco.comune.toste','gioco.comune.ripasso','gioco.parola.','gioco.suono.','gioco.linea.','gioco.trucchi.'];
/* chiavi di copy-app che il codice non usa, con il motivo */
const NON_USATE={};
const cmd=process.argv[2]||'controlla';

const ent={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&nbsp;':' '};
const decode=s=>s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g,m=>ent[m]);
const encode=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const daHtml=s=>decode(s.replace(/<br\s*\/?>\s*/g,'\n').replace(/<\/?(strong|b)>/g,'**').replace(/[ \t]*\n[ \t]*/g,'\n').replace(/[ \t]+/g,' ').trim());
const aHtml=s=>encode(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
const RE_EL=/<([a-z][a-z0-9]*)\b([^>]*?)\sdata-t="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g;

const testi=JSON.parse(readFileSync(FILE_TESTI,'utf8'));
let src=readFileSync(PAGINA,'utf8');

if(cmd==='allinea'){
  const out=src.replace(RE_EL,(m,tag,a1,k,a2)=>k in testi?`<${tag}${a1} data-t="${k}"${a2}>${aHtml(testi[k])}</${tag}>`:m)
    .replace(/<[^>]*data-t-attr="([^"]+)"[^>]*>/g,(tagSrc,spec)=>{
      for(const c of spec.split(',')){const [a,k]=c.split('=').map(x=>x.trim());
        if(k in testi)tagSrc=tagSrc.replace(new RegExp(`(\\s${a}=")[^"]*(")`),`$1${encode(testi[k].replace(/\*\*/g,'')).replace(/"/g,'&quot;')}$2`)}
      return tagSrc});
  if(out!==src){writeFileSync(PAGINA,out);console.log('allineato app.html')}else console.log('app.html era già allineato');
  process.exit(0);
}

const errori=[],avvisi=[],html=new Map();
for(const m of src.matchAll(RE_EL)){const [, , , k, , dentro]=m;
  if(/<(?!\/?(strong|b|br)\b)[a-z]/i.test(dentro))errori.push(`"${k}" contiene elementi annidati: usa solo testo, <strong> e <br>`);
  html.set(k,daHtml(dentro))}
for(const m of src.matchAll(/<[^>]*data-t-attr="([^"]+)"[^>]*>/g))for(const c of m[1].split(',')){
  const [a,k]=c.split('=').map(x=>x.trim());const v=m[0].match(new RegExp(`\\s${a}="([^"]*)"`));html.set(k+'@'+a,v?decode(v[1]):null)}

/* chiavi usate dal JS dentro app.html: t('…'), prefissi t('a.b.'+x), e chiavi citate come stringa (tabelle, catalogo della chat) */
/* più i moduli in file a parte (LUC-237): js/strumenti/<id>.js e js/giochi/<id>.js */
const moduli=['strumenti','giochi'].flatMap(c=>{try{return readdirSync(join(ROOT,'js',c)).filter(f=>f.endsWith('.js')).map(f=>readFileSync(join(ROOT,'js',c,f),'utf8'))}catch(e){return[]}});
const js=[...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).concat(moduli).join('\n');
const usate=new Set(),prefissi=new Set(),citate=new Set();
for(const m of js.matchAll(/\bt\('([^']+)'/g))if(!m[1].endsWith('.'))usate.add(m[1]);
for(const m of js.matchAll(/\bt\('([a-z0-9._\-]+\.)'\s*\+/g))prefissi.add(m[1]);
for(const m of js.matchAll(/'([a-z][a-z0-9_\-]*(?:\.[a-z0-9_\-]+)+)'/g))citate.add(m[1]);
/* chiavi composte con un ternario: t(x?'a.b':'c.d') */
for(const m of js.matchAll(/\bt\(([^()]*?\?[^()]*?)[,)]/g))for(const q of m[1].matchAll(/'([a-z][a-z0-9_\-]*(?:\.[a-z0-9_\-]+)+)'/g))usate.add(q[1]);

for(const [kk,v] of html){const k=kk.split('@')[0];
  if(!(k in testi))errori.push(`chiave dell'HTML mancante in testi/app.it.json: ${k}`);
  else if(v!==null&&v!==testi[k].replace(kk.includes('@')?/\*\*/g:/$^/,''))errori.push(`testo di riserva diverso: ${kk}\n    html:  ${JSON.stringify(v)}\n    testi: ${JSON.stringify(testi[k])}`)}
for(const k of usate)if(!(k in testi))errori.push(`chiave usata nel JS mancante in testi/app.it.json: ${k}`);
const inHtml=new Set([...html.keys()].map(k=>k.split('@')[0]));
const orfane=Object.keys(testi).filter(k=>!inHtml.has(k)&&!usate.has(k)&&!citate.has(k)&&![...prefissi].some(p=>k.startsWith(p))&&!(k in NON_USATE));
for(const k of orfane)(DOPO.some(p=>k.startsWith(p))?avvisi:errori).push(`chiave mai usata: ${k}`);

/* SC7 di spec-strumenti-v2 (con E2 di Elena): parole che non compaiono mai nei testi di strumenti e giochi */
const VIETATE=/(?<![\p{L}])(errore|sbagliat\p{L}*|sbagli|non valido|aiutino|facile|speciale|DSA|dislessia|PDP|scaduto|ritardo|veloce|presto|record|brav[oaie]|bravissim\p{L}*|lent[oaie]|sbrigati|piccolo|piccoli)(?![\p{L}])/iu;
for(const [k,v] of Object.entries(testi))if(/^(strumento|gioco)\./.test(k)&&VIETATE.test(v))errori.push(`parola vietata (SC7) in ${k}: ${JSON.stringify(v)}`);

/* frasi scritte a mano nell'HTML (fuori da data-t, script, style, svg): ce ne devono essere zero */
const nudo=src.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>|<title>[\s\S]*?<\/title>/g,'').replace(RE_EL,'');
for(const m of nudo.matchAll(/>([^<>]*[A-Za-zÀ-ÿ]{3,}[^<>]*)</g))errori.push(`testo scritto nell'HTML fuori da data-t: ${JSON.stringify(m[1].trim())}`);
/* G8 (LUC-42): la chat di Lu legge le frasi con t('chat.…'), nessun catalogo scritto nel codice */
if(/\bLU_CHAT\b/.test(js))errori.push('catalogo LU_CHAT scritto in app.html: le frasi della chat vanno in testi/app.it.json');

if(avvisi.length)console.log(`ℹ ${avvisi.length} chiavi pronte per strumenti e giochi della fase 1, non ancora nel codice`);
if(errori.length){console.error(errori.map(e=>'✗ '+e).join('\n'));console.error(`\n${errori.length} problemi`);process.exit(1)}
console.log(`✓ ${Object.keys(testi).length} testi dell'app, tutti usati e allineati (app.html)`);
