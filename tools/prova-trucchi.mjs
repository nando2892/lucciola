/* Prova di Calcolo con i trucchi (js/giochi/trucchi.js, spec-giochi-v2 §4 TR1-TR6, decisione 4 di Paolo: la cornice resta fino ad «Avanti»).
   Prima i dati e il modello (node), poi il gioco nel browser (Chrome e puppeteer-core).
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-trucchi.mjs [url dell'app] */
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import puppeteer from 'puppeteer-core';
const require=createRequire(import.meta.url);
const u=f=>new URL('../'+f,import.meta.url);
globalThis.LuNumeri=require('../js/numeri.js');
const TR=require('../js/giochi/trucchi.js'),T=JSON.parse(readFileSync(u('testi/app.it.json'),'utf8'));
const G=JSON.parse(readFileSync(u('testi/giochi.it.json'),'utf8')).trucchi;
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const t=(k,v={})=>T[k].replace(/\{(\w+)\}/g,(_,x)=>v[x]);
const tutti=Object.values(G.item).flat(),LIV=['B1','B2','B3','C1','C2','C3'];

/* ---- dati e modello ---- */
let allineato=true;try{execFileSync('node',[new URL('trucchi-item.mjs',import.meta.url).pathname,'controlla'],{stdio:'pipe'})}catch{allineato=false}
check(allineato,'TR2: testi/giochi.it.json → trucchi allineato alle tabelle di §4.6');
check(tutti.length===72&&LIV.every(l=>G.item[l].length===12),'TR2: 6 livelli da 12 item');
check(JSON.stringify(G.livelli)==='{"a":[],"b":["B1","B2","B3"],"c":["C1","C2","C3"]}','§4.3: B1-B3 in fascia B, C1-C3 in fascia C, niente in fascia A');
check(tutti.every(it=>it.risposte.length===3&&new Set(it.risposte).size===3&&it.risposte[0]===it.ris),'TR1: 3 risposte diverse, una è il risultato');
const parole=s=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const lunghi1=tutti.filter(it=>parole(T['gioco.trucchi.aiuto1.'+it.id])>10).map(it=>it.id),lunghi3=tutti.filter(it=>parole(T['gioco.trucchi.aiuto3.'+it.id])>12).map(it=>it.id);
check(!lunghi1.length,'§4.4: aiuto1 ≤ 10 parole ('+lunghi1.join(' ')+')');
check(!lunghi3.length,'§4.4: aiuto3 ≤ 12 parole ('+lunghi3.join(' ')+')');
const senzaRis=tutti.filter(it=>!new RegExp('\\b'+it.ris+'\\b').test(T['gioco.trucchi.aiuto3.'+it.id])).map(it=>it.id);
check(!senzaRis.length,'§4.5: lo scalino 3 finisce con il risultato ('+senzaRis.join(' ')+')');
check(LIV.every(l=>T['gioco.trucchi.livello.'+l]&&T['gioco.trucchi.consegna.trucco.'+l]&&parole(T['gioco.trucchi.consegna.trucco.'+l])<=10),'§4.4: nome e «Oggi il trucco è» per ogni livello, ≤ 10 parole');
const testi=Object.keys(T).filter(k=>k.startsWith('gioco.trucchi.'));
check(!testi.some(k=>/veloce|a mente|senza contare|facil|sbagliat/i.test(T[k])),'TR4: mai «veloce», «a mente», «senza contare», «facile», «sbagliato»');
check(T['gioco.trucchi.dita']==='Puoi contare anche con le dita.'&&T['gioco.trucchi.fine']==='Trucchi usati! Accendi la lucciola.','§4.4: «dita» e «fine» come la spec');
check(TR.scritta({a:8,s:'+',b:5},t)==='8 + 5'&&TR.scritta({a:13,s:'-',b:6},t)==='13 − 6'&&TR.scritta({a:7,s:'*',b:9},t)==='7 × 9'&&TR.scritta({a:48,s:'meta'},t)==='metà di 48','scritta: 8 + 5, 13 − 6, 7 × 9, metà di 48');
check(TR.detta({a:8,s:'+',b:5},t)==='otto più cinque'&&TR.detta({a:48,s:'meta'},t)==='metà di quarantotto','detta: i numeri in parole per la voce');
check(TR.aVoce('Da 13 togli 3: sei a 10.')==='Da tredici togli tre: sei a dieci.','aVoce: le cifre diventano parole');
/* TR2: in B3 almeno 3 risultati diversi */
const M=require('../js/giochi/motore.js'),sc=TR.scegli(M.scegli);let pochi=0;
for(let i=0;i<200;i++){const p=sc(G.item.B3,M.PROVE.b||6);if(new Set(p.map(x=>x.ris)).size<3)pochi++}
check(pochi===0,'TR2: in B3 almeno 3 risultati diversi ('+pochi+' partite con meno)');
/* TR5: la cornice ha il disegno per ogni item, la decina piena con «da» */
check(tutti.every(it=>/^<svg /.test(TR.disegno(it))),'TR5: un disegno per ognuno dei 72 item');
check(/>da</.test(TR.disegno(G.item.B2[0]))&&/>da</.test(TR.disegno(G.item.C2[0])),'TR5: la decina ha la scritta «da» (il colore non è l\'unico segno)');

/* ---- nel browser ---- */
/* la voce di Lu finta: le operazioni e il trucco del giorno hanno il loro mp3; ogni parola degli aiuti 1 e 3 ha un pezzo,
   così se il gioco non chiedesse la voce del telefono (TR6, LUC-219) li sentiremmo come mp3 */
const indice={};
for(const it of tutti)for(const k of ['op','giusto'])indice['_'+k+it.id]=`gioco.trucchi.${k}.${it.id}.mp3`;
for(const l of LIV)indice['_c'+l]=`gioco.trucchi.consegna.trucco.${l}.mp3`;
for(const it of tutti)for(const k of ['aiuto1','aiuto3'])for(const w of TR.aVoce(T[`gioco.trucchi.${k}.${it.id}`]).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' '))indice[w]='pezzo.'+w+'.mp3';
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function apri(fascia,i,ind=indice){const pg=await b.newPage();await pg.setViewport({width:360,height:800,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  pg.on('console',m=>{if(/chiave mancante/.test(m.text()))errs.push(m.text())});
  await pg.evaluateOnNewDocument((f,i,indice)=>{window.__voce=[];localStorage.setItem('lu-fascia',JSON.stringify(f));
    if(i!=null)localStorage.setItem('lu-giochi2',JSON.stringify({['trucchi-'+f]:{liv:i}}));
    const fe=window.fetch;window.fetch=(x,...r)=>/voce\/indice\.json/.test(String(x))?Promise.resolve(new Response(JSON.stringify(indice))):fe(x,...r);
    window.Audio=class{constructor(src){this.src=src}play(){window.__voce.push('mp3:'+this.src.split('/').pop().split('?')[0]);setTimeout(()=>this.onended&&this.onended(),20);return Promise.resolve()}pause(){}};
    class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push(u.text);setTimeout(()=>u.onend&&u.onend(),20)}}})},fascia,i,ind);
  await pg.goto(URL_APP+'#giochi',{waitUntil:'networkidle0'});await pg.mouse.click(5,5);pg.errs=errs;return pg}
const gioca=async pg=>{await pg.$eval('[data-game="trucchi"]',e=>e.click());await finche(pg,s=>s.item);return pg};
const stato=pg=>pg.evaluate(()=>{const v=document.querySelector('[data-sub="trucchi"]'),r=[...v.querySelectorAll('.trRisp')];
  return{item:v.querySelector('.gsGioco').dataset.item,hint:v.querySelector('.gsHint').textContent,op:v.querySelector('.trOp').textContent,
    risp:r.map(x=>+x.dataset.n),giusta:r.filter(x=>x.classList.contains('giusta')).map(x=>+x.dataset.n),spente:r.every(x=>x.disabled),
    cornice:!v.querySelector('.trCornice').hidden&&!!v.querySelector('.trCornice svg'),avanti:!v.querySelector('.trAvanti').hidden,
    fuoco:document.activeElement&&document.activeElement.className,toste:!v.querySelector('.gsToste').hidden,fine:!document.querySelector('[data-sub="fine"]').hidden}});
const finche=async(pg,c)=>{let s;for(let i=0;i<60;i++){s=await stato(pg);if(c(s))break;await sleep(50)}return s};
const voce=pg=>pg.evaluate(()=>__voce.splice(0));
const item=id=>tutti.find(x=>x.id===id);
const tocca=(pg,n)=>pg.evaluate(n=>[...document.querySelectorAll('[data-sub="trucchi"] .trRisp')].find(x=>+x.dataset.n===n).click(),n);
const sbagliata=it=>it.risposte.find(n=>n!==it.ris);
const avanti=async(pg,prima)=>{await pg.$eval('[data-sub="trucchi"] .trAvanti',e=>e.click());return finche(pg,s=>s.fine||s.toste||s.item!==prima)};

/* fascia A: il gioco non c'è */
{const pg=await apri('a',null);
  check(await pg.$eval('[data-game="trucchi"]',e=>getComputedStyle(e).display==='none'),'§4.3: in fascia A la scheda di Calcolo con i trucchi non si vede');
  await pg.close()}

/* B2: risposte, cornice dopo la giusta, aiuti, fine */
{const pg=await gioca(await apri('b',1));let s=await stato(pg);const visti=[s.item];
  let it=item(s.item);
  check(it&&it.liv==='B2'&&await pg.$eval('[data-sub="trucchi"] .gsLivBtn',e=>e.textContent)===T['gioco.trucchi.livello.B2'],'B2 in fascia B, con il nome del trucco');
  check(s.op===TR.scritta(it,t)+'\u00a0=\u00a0?','l\'operazione scritta: «'+s.op+'»');
  check(s.risp.length===3&&[...s.risp].sort().join()===[...it.risposte].sort().join(),'TR1: 3 risposte, quelle dell\'item');
  const alt=await pg.$$eval('[data-sub="trucchi"] .trRisp',r=>r.map(x=>x.getBoundingClientRect().height));check(alt.every(h=>h>=64),'TR1: risposte alte almeno 64 px ('+alt.join(' ')+')');
  check(!(await pg.$('[data-sub="trucchi"] input')),'TR1: niente tastiera, nessun campo da scrivere');
  check(await pg.$eval('[data-sub="trucchi"]',e=>e.scrollWidth<=e.clientWidth+1),'360 px: niente esce di lato');
  check(await pg.$eval('[data-sub="trucchi"] .trRisp',(e,a)=>e.getAttribute('aria-label')===a.replace('{n}',e.dataset.n),T['gioco.trucchi.risposta.aria']),'le risposte hanno un nome per il lettore di schermo');
  await sleep(200);let v=await voce(pg);
  check(v.includes('mp3:gioco.trucchi.consegna.trucco.B2.mp3')&&v.includes('mp3:gioco.trucchi.op.'+it.id+'.mp3'),'§4.4: alla prima prova Lu dice il trucco del giorno, poi l\'operazione ('+v.join(' | ')+')');
  /* giusta: la cornice compare e resta, niente passaggio automatico (TR3, decisione 4) */
  await tocca(pg,it.ris);s=await finche(pg,x=>x.hint===t('gioco.trucchi.giusto',{op:TR.scritta(it,t),ris:it.ris}));
  check(s.hint===t('gioco.trucchi.giusto',{op:TR.scritta(it,t),ris:it.ris}),'«'+TR.scritta(it,t)+' fa '+it.ris+'.»');
  check(s.cornice&&s.avanti&&s.spente&&s.giusta.join()===String(it.ris)&&/trAvanti/.test(s.fuoco),'TR3: dopo la giusta la cornice mostra il trucco, «Avanti» ha il fuoco');
  check((await voce(pg)).includes('mp3:gioco.trucchi.giusto.'+it.id+'.mp3'),'«… fa …» con la voce di Lu');
  await sleep(4500);s=await stato(pg);
  check(s.item===visti[0]&&s.cornice&&s.avanti,'TR3: dopo 4,5 s la cornice è ancora lì e la prova non cambia da sola');
  s=await avanti(pg,s.item);it=item(s.item);visti.push(s.item);
  check(!s.cornice&&!s.avanti&&s.risp.length===3,'«Avanti»: la prova dopo, senza cornice');
  /* aiuti nell'ordine di §4.5 */
  const x=sbagliata(it);await voce(pg);await tocca(pg,x);s=await finche(pg,y=>y.hint===T['gioco.trucchi.aiuto1.'+it.id]);
  check(s.hint===T['gioco.trucchi.aiuto1.'+it.id]&&!s.cornice&&!s.giusta.length&&!s.spente,'§4.5 scalino 1: Lu dice il trucco; ancora niente cornice, niente colore sulla risposta');
  await sleep(100);v=await voce(pg);
  check(v.includes(TR.aVoce(T['gioco.trucchi.aiuto1.'+it.id])+' '+T['gioco.trucchi.dita'])&&!v.some(y=>/^mp3:pezzo/.test(y)),'TR6, LUC-219: aiuto 1 con la voce del telefono; TR4: «Puoi contare anche con le dita» al primo aiuto');
  await tocca(pg,x);s=await finche(pg,y=>y.hint===T['gioco.trucchi.aiuto2']);
  check(s.cornice&&!s.avanti&&!s.spente,'§4.5 scalino 2: «Guarda la cornice», la cornice si vede; si può ancora rispondere');
  await voce(pg);await tocca(pg,x);s=await finche(pg,y=>y.hint===T['gioco.trucchi.aiuto3.'+it.id]);
  check(s.hint===T['gioco.trucchi.aiuto3.'+it.id]&&s.giusta.join()===String(it.ris)&&s.spente&&s.cornice&&s.avanti&&/trAvanti/.test(s.fuoco),'§4.5 scalino 3: Lu fa i passi, il risultato si accende, la cornice resta con «Avanti»');
  await sleep(100);v=await voce(pg);
  check(v.includes(TR.aVoce(T['gioco.trucchi.aiuto3.'+it.id]))&&!v.some(y=>/^mp3:pezzo/.test(y)),'TR6, LUC-219: aiuto 3 con la voce del telefono');
  await sleep(1500);check((await stato(pg)).item===it.id,'TR3: anche dopo lo scalino 3 nessun passaggio automatico');
  s=await avanti(pg,s.item);it=item(s.item);visti.push(s.item);
  await voce(pg);await tocca(pg,sbagliata(it));s=await finche(pg,y=>y.hint===T['gioco.trucchi.aiuto1.'+it.id]);await sleep(100);
  check(!(await voce(pg)).some(y=>y.includes(T['gioco.trucchi.dita'])),'TR4: «dita» una volta sola per partita');
  await tocca(pg,it.ris);await finche(pg,y=>y.avanti);
  /* il resto giusto fino alla fine */
  const primi=[];
  for(let g=0;g<20;g++){s=await avanti(pg,s.item);if(s.fine||s.toste)break;it=item(s.item);visti.push(s.item);primi.push(s.risp[0]===it.ris);await tocca(pg,it.ris);s=await finche(pg,y=>y.avanti)}
  check(visti.every(id=>item(id).liv==='B2')&&new Set(visti).size===visti.length,'TR2: un solo trucco nella partita, item tutti diversi ('+visti.join(' ')+')');
  check(primi.length<2||primi.some(y=>!y),'TR1: le risposte cambiano ordine (la giusta non è sempre la prima)');
  if(s.toste){await pg.$eval('[data-sub="trucchi"] .gsToste button:last-child',e=>e.click());s=await finche(pg,y=>y.fine)}
  check(s.fine&&await pg.$eval('#fineTxt',e=>e.textContent)===T['gioco.trucchi.fine'],'§4.4: alla fine «Trucchi usati! Accendi la lucciola.»');
  check(pg.errs.length===0,'nessun errore in pagina (B2): '+pg.errs.join(' | '));await pg.close()}

/* fascia C: ogni livello si apre, il disegno e l'operazione stanno nei 360 px */
for(const [i,l] of [[0,'C1'],[1,'C2'],[2,'C3']]){const pg=await gioca(await apri('c',i));let s=await stato(pg);const it=item(s.item);
  check(it&&it.liv===l,l+' in fascia C');
  await tocca(pg,it.ris);s=await finche(pg,y=>y.avanti);
  /* niente esce di lato anche prima che arrivi il font; con il font caricato l'operazione sta su una riga */
  const larg=await pg.evaluate(()=>{const v=document.querySelector('[data-sub="trucchi"]');return v.scrollWidth<=v.clientWidth+1});
  const riga=await pg.evaluate(()=>document.fonts.ready.then(()=>{const o=document.querySelector('[data-sub="trucchi"] .trOp');return o.getBoundingClientRect().height<parseFloat(getComputedStyle(o).fontSize)*1.6}));
  check(s.cornice&&larg&&riga,l+': la cornice si vede, niente esce di lato, l\'operazione sta su una riga a 360 px ('+s.op+')');
  check(pg.errs.length===0,'nessun errore in pagina ('+l+'): '+pg.errs.join(' | '));await pg.close()}
/* TR7 (LUC-253): «Ascolta» sotto ogni risposta, solo con il file del numero; dice il numero e non risponde */
{let pg=await gioca(await apri('b',0));check((await pg.$$('[data-sub="trucchi"] .trAscolta')).length===0,'TR7: senza i file dei numeri niente «Ascolta» (niente voce del telefono)');await pg.close();
  const ind2={...indice};for(const it of tutti)for(const n of it.risposte)ind2['_n'+n]=`gioco.trucchi.n.${n}.mp3`;
  pg=await gioca(await apri('b',0,ind2));let s=await stato(pg);const it=item(s.item);
  const m=await pg.$$eval('[data-sub="trucchi"] .trPosto',r=>r.map(p=>{const a=p.querySelector('.trRisp').getBoundingClientRect(),b=p.querySelector('.trAscolta').getBoundingClientRect();
    return{w:b.width,h:b.height,gap:b.top-a.bottom,aria:p.querySelector('.trAscolta').getAttribute('aria-label'),n:p.querySelector('.trRisp').dataset.n}}));
  check(m.length===3&&m.every(x=>x.w>=44&&x.h>=44&&x.gap>=8&&x.aria==='Ascolta '+x.n),'TR7: sotto ogni risposta «Ascolta» di almeno 44 px, a 8 px o più, «Ascolta {numero}» ('+m.map(x=>Math.round(x.w)+'×'+Math.round(x.h)+'/'+Math.round(x.gap)).join(' ')+')');
  check(await pg.$eval('[data-sub="trucchi"]',e=>e.scrollWidth<=e.clientWidth+1),'TR7: 360 px, niente esce di lato');
  await sleep(200);await voce(pg);const x=it.risposte[1];await pg.$eval(`[data-sub="trucchi"] .trAscolta[data-n="${x}"]`,e=>e.click());await sleep(120);
  const v=await voce(pg);s=await stato(pg);
  check(v.includes(`mp3:gioco.trucchi.n.${x}.mp3`)&&!s.giusta.length&&!s.spente&&!s.cornice&&s.item===it.id,'TR7: «Ascolta» dice il numero e non risponde, non è uno scalino ('+v.join(' | ')+')');
  check(pg.errs.length===0,'nessun errore in pagina (TR7): '+pg.errs.join(' | '));await pg.close()}
await b.close();
for(const m of ko)console.log('✗',m);
console.log(`${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
