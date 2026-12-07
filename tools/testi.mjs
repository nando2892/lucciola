#!/usr/bin/env node
/* Testi separati dal codice (G8).
   node tools/testi.mjs controlla   → ogni chiave usata esiste in testi/it.json, nessuna chiave è orfana,
                                      il testo di riserva nell'HTML coincide con il file dei testi
   node tools/testi.mjs allinea     → riscrive il testo di riserva dell'HTML a partire da testi/it.json
   node tools/testi.mjs estrai      → aggiunge a testi/it.json le chiavi dell'HTML che mancano (non sovrascrive)
   Le chiavi usate dal JS si trovano cercando t('…') e h('…') nei file di js/; contano anche quelle del backend in piazza/src.
   Area professionisti (LUC-120): professionisti.html legge testi/it.json + testi/pro.it.json (LUC-107). Il controllo li unisce;
   "allinea" ed "estrai" scrivono solo testi/it.json, il file pro lo cura Giorgio.
   Segnaposto del Titolare ({prezzo_…}, {email_…}, {tempo_risposta_…}, {condizioni_…}, {criterio_…}): una chiave che li contiene
   non può comparire nelle pagine né nel JS finché il Titolare non risponde (D2, D3 d; roadmap PR4). */
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..');
const PAGINE=['index.html','professionisti.html','regolamento.html','moderazione/index.html'];
const FILE_TESTI=join(ROOT,'testi','it.json');
const FILE_PRO=join(ROOT,'testi','pro.it.json');
const SEGNAPOSTO=/\{(prezzo|email|tempo_risposta|condizioni|criterio)_\w+\}/;
/* chiavi di pro.it.json tenute fuori dalla pagina, con il motivo (si stampano a ogni controllo) */
const SOSPESE={
  'pro.iscrizione.costo.titolo':'il costo dipende da D2',
  'pro.iscrizione.costo.nota':'il costo dipende da D2',
  'pro.scuole.cta':'senza email per gli enti (D3 d) il pulsante non porta da nessuna parte',
};
const cmd=process.argv[2]||'controlla';

const ent={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&nbsp;':' '};
const decode=s=>s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g,m=>ent[m]);
const encode=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
/* HTML di riserva → formato del file dei testi */
const daHtml=s=>decode(s.replace(/<br\s*\/?>\s*/g,'\n').replace(/<\/?(strong|b)>/g,'**').replace(/[ \t]*\n[ \t]*/g,'\n').replace(/[ \t]+/g,' ').trim());
/* formato del file dei testi → HTML di riserva */
const aHtml=s=>encode(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');

/* elementi con data-t: il contenuto non deve avere elementi annidati diversi da <strong>/<br> */
const RE_EL=/<([a-z][a-z0-9]*)\b([^>]*?)\sdata-t="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g;
const RE_ATTR=/data-t-attr="([^"]+)"/g;

function leggiPagine(){
  return PAGINE.map(f=>{try{return {f,src:readFileSync(join(ROOT,f),'utf8')}}catch{return null}}).filter(Boolean);
}
function chiaviJs(){
  const dir=join(ROOT,'js'),usate=new Set(),prefissi=new Set(),citate=new Set();
  for(const f of readdirSync(dir).filter(x=>x.endsWith('.js')&&x!=='testi.js')){
    const src=readFileSync(join(dir,f),'utf8');
    for(const m of src.matchAll(/\b[th]\('([^']+)'/g))if(!m[1].endsWith('.'))usate.add(m[1]);
    /* chiavi passate in modo indiretto (ternari, tabelle): basta che compaiano come stringa */
    for(const m of src.matchAll(/'([a-z][a-z0-9_\-]*(?:\.[a-z0-9_\-]+)+)'/g))citate.add(m[1]);
    /* chiavi composte a runtime, es. t('piazza.argomento.'+x): si dichiarano con un commento  testi: prefisso.* */
    for(const m of src.matchAll(/t\('([a-z0-9.\-]+\.)'\s*\+/gi))prefissi.add(m[1]);
  }
  /* chiavi del backend della Piazza (email e modelli dei moderatori, LUC-28 B7): stesso file dei testi */
  const back=join(ROOT,'piazza','src');
  try{for(const f of readdirSync(back,{recursive:true}).filter(x=>/\.m?js$/.test(x))){
    const src=readFileSync(join(back,f),'utf8');
    for(const m of src.matchAll(/['"`]([a-z][a-z0-9_\-]*(?:\.[a-z0-9_\-]+)+)['"`]/g))citate.add(m[1]);
    for(const m of src.matchAll(/['"`]([a-z][a-z0-9_\-]*(?:\.[a-z0-9_\-]+)*\.)(?:['"`]\s*\+|\$\{)/g))prefissi.add(m[1]);
  }}catch{}
  return {usate,prefissi,citate};
}

const soloIt=JSON.parse(readFileSync(FILE_TESTI,'utf8'));
let pro={};try{pro=JSON.parse(readFileSync(FILE_PRO,'utf8'))}catch{}
const testi=cmd==='estrai'?soloIt:{...soloIt,...pro};
const pagine=leggiPagine();
const errori=[];const html=new Map();

for(const {f,src} of pagine){
  for(const m of src.matchAll(RE_EL)){
    const [, , , k, , dentro]=m;
    if(/<(?!\/?(strong|b|br)\b)[a-z]/i.test(dentro))errori.push(`${f}: "${k}" contiene elementi annidati: usa solo testo, <strong> e <br>`);
    const v=daHtml(dentro);
    if(html.has(k)&&html.get(k)!==v)errori.push(`${f}: "${k}" usata con due testi diversi`);
    html.set(k,v);
  }
  /* attributi: data-t-attr="placeholder=chiave" → il valore di riserva è l'attributo nello stesso tag */
  for(const m of src.matchAll(/<[^>]*data-t-attr="([^"]+)"[^>]*>/g))for(const c of m[1].split(',')){
    const [a,k]=c.split('=').map(x=>x.trim());const v=m[0].match(new RegExp(`\\s${a}="([^"]*)"`));
    const val=v?decode(v[1]):null;
    if(html.has(k)&&html.get(k)!==val)errori.push(`${f}: "${k}" usata con due testi diversi`);
    html.set(k,val)}
}

if(cmd==='estrai'){
  let n=0;for(const [k,v] of html)if(!(k in testi)&&v!=null){testi[k]=v;n++}
  const ord=Object.fromEntries(Object.keys(testi).sort().map(k=>[k,testi[k]]));
  for(const k of Object.keys(ord))if(k.startsWith('pro.'))delete ord[k];
  writeFileSync(FILE_TESTI,JSON.stringify(ord,null,2)+'\n');
  console.log(`aggiunte ${n} chiavi a testi/it.json`);process.exit(0);
}

if(cmd==='allinea'){
  for(const {f,src} of pagine){
    const out=src.replace(RE_EL,(m,tag,a1,k,a2,dentro)=>k in testi?`<${tag}${a1} data-t="${k}"${a2}>${aHtml(testi[k])}</${tag}>`:m)
      .replace(/(<[^>]*data-t-attr="([^"]+)"[^>]*>)/g,(tagSrc,_,spec)=>{
        for(const c of spec.split(',')){const [a,k]=c.split('=').map(x=>x.trim());
          if(k in testi)tagSrc=tagSrc.replace(new RegExp(`(\\s${a}=")[^"]*(")`),`$1${encode(testi[k].replace(/\*\*/g,'')).replace(/"/g,'&quot;')}$2`)}
        return tagSrc});
    if(out!==src){writeFileSync(join(ROOT,f),out);console.log('allineato',f)}
  }
  process.exit(0);
}

/* controlla */
const {usate,prefissi,citate}=chiaviJs();
for(const [k,v] of html){
  if(!(k in testi))errori.push(`chiave dell'HTML mancante in testi/it.json: ${k}`);
  else if(v!=null&&v!==testi[k])errori.push(`testo di riserva diverso da testi/it.json: ${k}\n    html:  ${JSON.stringify(v)}\n    testi: ${JSON.stringify(testi[k])}`);
}
for(const k of usate)if(!(k in testi))errori.push(`chiave usata nel JS mancante in testi/it.json: ${k}`);
for(const k of Object.keys(pro))if(k in soloIt)errori.push(`chiave in tutti e due i file (it.json e pro.it.json): ${k}`);
/* segnaposto del Titolare: mai in una chiave pubblicata */
const inAttesa=Object.keys(testi).filter(k=>SEGNAPOSTO.test(testi[k]));
for(const k of inAttesa)if(html.has(k)||usate.has(k)||citate.has(k))errori.push(`segnaposto del Titolare in un testo pubblicato: ${k} = ${JSON.stringify(testi[k])}`);
for(const k of Object.keys(SOSPESE))if(html.has(k)||usate.has(k))errori.push(`chiave sospesa usata nella pagina: ${k} (${SOSPESE[k]})`);
const orfane=Object.keys(testi).filter(k=>!inAttesa.includes(k)&&!(k in SOSPESE)&&!html.has(k)&&!usate.has(k)&&!citate.has(k)&&![...prefissi].some(p=>k.startsWith(p))&&!k.startsWith('titolo.')&&!k.startsWith('tutor.chat.'));
for(const k of orfane)errori.push(`chiave mai usata: ${k}`);

if(errori.length){console.error(errori.map(e=>'✗ '+e).join('\n'));console.error(`\n${errori.length} problemi`);process.exit(1)}
console.log(`✓ ${Object.keys(testi).length} testi, tutti usati e allineati (${pagine.map(p=>p.f).join(', ')} + js/)`);
if(inAttesa.length)console.log(`⏸ ${inAttesa.length} testi con segnaposto del Titolare, non pubblicati: ${inAttesa.join(', ')}`);
for(const [k,m] of Object.entries(SOSPESE))if(k in testi)console.log(`⏸ ${k}: ${m}`);
