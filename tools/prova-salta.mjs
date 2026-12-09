/* Prova di Salta sulla linea (js/giochi/linea.js, spec-giochi-v2 §3.8 LI1-LI8, G6 di Elena, note di Sofia).
   Prima il modello (node, numeri confrontati con le tabelle di §3.3 e §3.6), poi il gioco nel browser (Chrome e puppeteer-core).
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-salta.mjs [url dell'app] */
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import puppeteer from 'puppeteer-core';
const require=createRequire(import.meta.url);
const u=f=>new URL('../'+f,import.meta.url);
globalThis.LuNumeri=require('../js/numeri.js');
const SL=require('../js/giochi/linea.js'),T=JSON.parse(readFileSync(u('testi/app.it.json'),'utf8'));
const spec=readFileSync(u('docs/spec-giochi-v2.md'),'utf8');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const t=(k,v={})=>T[k].replace(/\{(\w+)\}/g,(_,x)=>v[x]);
const righe=(da,a)=>{const s=spec.slice(spec.indexOf(da),spec.indexOf(a,spec.indexOf(da)));return s.split('\n').filter(r=>/^\| \*?\*?[ABC]\d/.test(r)).map(r=>r.split('|').slice(1,-1).map(x=>x.replace(/\*\*/g,'').trim()))};
const num=s=>s.split(/,\s|·/).map(x=>x.trim()).filter(Boolean).map(x=>+x.replace('−','-').replace(',','.'));
const L=SL.LIVELLI;

/* ---- modello ---- */
/* §3.3: linee e tolleranze */
const t33=righe('### 3.3','### 3.4');
check(t33.length===7,'§3.3: 7 livelli');
for(const [liv,fa,linea,,tol] of t33){const x=L[liv],[a,b]=linea.replace(/da /,'').replace('−','-').replace('+','').split(/–| a /).map(y=>parseFloat(y));
  check(x&&x.min===a&&x.max===b&&SL.DEF[fa.toLowerCase()].includes(liv),`LI2: ${liv} linea ${linea}, fascia ${fa}`);
  const tt=/± (\d+)/.exec(tol);check(tt?x.tol===+tt[1]:x.tol===0,`LI2: ${liv} tolleranza ${tol}`)}
check(SL.tol(L.C2,.25)===.03&&SL.tol(L.C2,.75)===.03&&SL.tol(L.C2,.7)===0,'LI2: in C2 0,25 e 0,75 ± 0,03, gli altri la tacca esatta');
/* LI7: segnaposto solo in A2, C2, C3 */
check(Object.entries(L).filter(([,x])=>x.segnaposto).map(([k])=>k).join()==='A2,C2,C3','LI7: segnaposto in A2, C2, C3; tocco che salta subito in A1, B1, B2, C1');
check(SL.sposta(L.C2,.2,1)===.25&&SL.sposta(L.C2,.25,1)===.3&&SL.sposta(L.A2,7,-1)===6&&SL.sposta(L.C3,-10,-1)===-10,'LI7: ‹ › di una tacca, in C2 di 0,05; non si esce dalla linea');
/* §3.6: numeri e riferimenti */
const t36=righe('### 3.6','### 3.7');
for(const [liv,nn] of t36){const att=liv==='B2'?[...L.B1.numeri,...num(nn.replace(/come B1, più /,''))]:num(nn);
  check(JSON.stringify(L[liv].numeri)===JSON.stringify(att),`LI2: numeri di ${liv} come §3.6`)}
check(SL.rif(L.A2,3)===5&&SL.rif(L.A2,12)===10&&SL.rif(L.A2,16)===15&&SL.rif(L.A2,15)===10&&SL.rif(L.B1,25)===50&&SL.rif(L.B1,83)===75&&SL.rif(L.C1,240)===250&&SL.rif(L.C2,.25)===.5&&SL.rif(L.C3,-3)===0,'§3.6: riferimento più vicino, mai il numero stesso');
check(Object.values(L).every(x=>!x.numeri.includes(x.rif[0])),'§3.6: mai il riferimento come numero da trovare');
/* tolleranza e tocco */
check(SL.giusto(L.B1,72,62)&&!SL.giusto(L.B1,72,61)&&SL.giusto(L.B2,72,77)&&!SL.giusto(L.B2,72,78)&&SL.giusto(L.C1,700,640)&&!SL.giusto(L.C1,700,639),'LI2: tolleranze ± 10, ± 5, ± 60');
check(SL.giusto(L.A1,7,7)&&!SL.giusto(L.A1,7,6)&&SL.giusto(L.C2,.25,.25)&&!SL.giusto(L.C2,.25,.3)&&!SL.giusto(L.C2,.7,.75),'LI2: tacca esatta in A, C2, C3');
check(SL.tocco(L.A1,.68)===7&&SL.tocco(L.C2,.27)===.3&&SL.tocco(L.C3,.35)===-3&&SL.tocco(L.B1,.724)===72&&SL.tocco(L.C1,1.2)===1000,'§3.2: il tocco va alla tacca più vicina (o al numero intero), mai fuori');
/* LI2: partite senza doppioni e mai due numeri vicini di fila */
let doppi=0,vicini=0;for(const liv of Object.keys(L))for(let i=0;i<60;i++){const x=L[liv],n={A1:5,A2:5,B1:6,B2:6,C1:8,C2:8,C3:8}[liv],p=SL.scegliNumeri(SL.items(liv),n);
  if(new Set(p.map(y=>y.n)).size!==n)doppi++;for(let j=1;j<p.length;j++)if(Math.abs(p[j].n-p[j-1].n)<(x.max-x.min)/5-1e-9)vicini++}
check(doppi===0,'LI2: mai lo stesso numero due volte nella stessa partita ('+doppi+')');
check(vicini===0,'LI2: mai due numeri vicini di fila, almeno 1/5 della linea ('+vicini+')');
/* LI3: articolo giusto */
const ART=[[8,"l'8","l'otto"],[11,"l'11","l'undici"],[80,"l'80","l'ottanta"],[800,"l'800","l'ottocento"],[1,"l'1","l'uno"],[7,'il 7','il sette'],[.7,'lo 0,7','lo zero virgola sette'],[-3,'il −3','il meno tre'],[0,'lo 0','lo zero']];
for(const [n,sc,de] of ART){const x=SL.frasi(t,n<0||n===0?L.C3:n<1?L.C2:n>100?L.C1:n>20?L.B1:L.A2,n);
  check(x.consegna.scritto===`Dove sta ${sc}? Tocca la linea.`&&x.consegna.detto===`Dove sta ${de}? Tocca la linea.`,`LI3: «Dove sta ${sc}?» (${x.consegna.scritto} / ${x.consegna.detto})`)}
{const a=SL.frasi(t,L.C2,.7),b=SL.frasi(t,L.C2,.25),c=SL.frasi(t,L.C3,-3);
  check(a.aiuto1.detto==="Guarda: qui c'è lo zero virgola cinque. Lo zero virgola sette, sette decimi, è prima o dopo?",'§3.6: nell\'aiuto 1 anche «sette decimi»');
  check(/venticinque, un quarto/.test(b.consegna.detto)&&a.aiuto3.scritto==='Salto io: parto dallo 0,5 e arrivo allo 0,7.'&&c.aiuto3.detto==='Salto io: parto dallo zero e arrivo al meno tre.','§3.6: 0,25 «un quarto»; dallo, al');
  check(!SL.frasi(t,L.C3,4).consegna.scritto.includes('+')&&SL.frasi(t,L.C3,4).consegna.detto==='Dove sta il quattro? Tocca la linea.','§3.6: il «+» in C3 non si scrive e non si dice')}
/* §3.5: fascia dello scalino 2 e salti dello scalino 3 */
check(JSON.stringify(SL.banda(L.B1,72))==='[62,82]'&&JSON.stringify(SL.banda(L.A1,7))==='[6,8]'&&JSON.stringify(SL.banda(L.C2,.25))==='[0.15,0.35]'&&JSON.stringify(SL.banda(L.A1,1))==='[0,2]','§3.5: fascia larga il doppio della tolleranza, con le tacche le 3 tacche intorno');
check(SL.salti(L.B1,50,72).join()==='60,70,72'&&SL.salti(L.C1,500,820).join()==='600,700,800,820'&&SL.salti(L.C3,0,-3).join()==='-1,-2,-3'&&SL.salti(L.C2,.5,.25).join()==='0.4,0.3,0.25','§3.5: salti di 1, 10 o 100 dal riferimento al numero');
/* §3.7: chiavi audio per numero; B1 e B2 insieme */
const chiavi=new Set();for(const liv of Object.keys(L))for(const n of L[liv].numeri)chiavi.add(SL.voce(liv,n));
check(chiavi.size===73&&SL.voce('B2',72)===SL.voce('B1',72),'§3.7: 73 consegne per numero, B1 e B2 con gli stessi audio ('+chiavi.size+')');
/* LI1 e GI: frasi senza distanze, senza "sbagliato", consegne ≤ 12 parole, aiuti ≤ 10 */
const testi=Object.keys(T).filter(k=>k.startsWith('gioco.linea.'));
check(!testi.some(k=>/sbagliat|errore|veloce|presto|lontano|distanza|\bno!/i.test(T[k])),'LI1: niente distanze né "sbagliato" nei testi');
const parole=s=>s.replace(/\{[^}]+\}/g,'X').split(/\s+/).filter(w=>/[\p{L}X]/u.test(w)).length;
check(parole(T['gioco.linea.consegna'])<=12&&['aiuto1','aiuto2','aiuto3','giusto.1','giusto.2'].every(k=>parole(T['gioco.linea.'+k])<=10),'GI: consegna ≤ 12 parole, aiuti ≤ 10');

/* ---- nel browser ---- */
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function apri(fascia,liv,indice){const pg=await b.newPage();await pg.setViewport({width:360,height:800,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  pg.on('console',m=>{if(/chiave mancante/.test(m.text()))errs.push(m.text())});
  await pg.evaluateOnNewDocument((f,liv,indice)=>{window.__voce=[];localStorage.setItem('lu-fascia',JSON.stringify(f));
    const i={A1:0,A2:1,B1:0,B2:1,C1:0,C2:1,C3:2}[liv];localStorage.setItem('lu-giochi2',JSON.stringify({['linea-'+f]:{liv:i}}));
    const fe=window.fetch;window.fetch=(x,...r)=>/voce\/indice\.json/.test(String(x))?Promise.resolve(new Response(JSON.stringify(indice))):fe(x,...r);
    window.Audio=class{constructor(src){this.src=src}play(){window.__voce.push('mp3:'+this.src.split('/').pop());setTimeout(()=>this.onended&&this.onended(),20);return Promise.resolve()}pause(){}};
    class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push(u.text);setTimeout(()=>u.onend&&u.onend(),20)}}})},fascia,liv,indice||{});
  await pg.goto(URL_APP+'#giochi',{waitUntil:'networkidle0'});await pg.mouse.click(5,5);pg.errs=errs;
  await pg.$eval('[data-game="linea"]',e=>e.click());await sleep(300);return pg}
const stato=pg=>pg.evaluate(()=>{const v=document.querySelector('[data-sub="linea"]'),s=v.querySelector('.slLinea'),lu=s.querySelector('.slLu');
  return{item:v.querySelector('.gsGioco').dataset.item,hint:v.querySelector('.gsHint').textContent,segno:!!s.querySelector('.slSegno'),rif:!!s.querySelector('.slRif'),banda:!!s.querySelector('.slBanda'),
    posto:!!s.querySelector('.slPosto'),lu:lu&&lu.getAttribute('transform'),toste:!v.querySelector('.gsToste').hidden,fine:!document.querySelector('[data-sub="fine"]').hidden,
    testo:v.textContent}});
const numero=s=>+s.item.split(':')[1];
/* aspetta che lo stato soddisfi la condizione (al massimo 3 s): le animazioni e i testi arrivano dopo un po' */
const finche=async(pg,c)=>{let s;for(let i=0;i<60;i++){s=await stato(pg);if(c(s))break;await sleep(50)}return s};
/* tocca il punto della linea che vale v */
async function tocca(pg,liv,v){const x=L[liv],r=await pg.$eval('.slLinea',e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}});
  const f=(v-x.min)/(x.max-x.min),px=r.x+(18+f*(320-36))*r.w/320;await pg.mouse.click(px,r.y+r.h*.85)}
const aspetta=async(pg,prima)=>{for(let i=0;i<80;i++){await sleep(50);const s=await stato(pg);if(s.fine||s.toste||s.item!==prima)return s}return stato(pg)};
/* un punto lontano dal numero e diverso da dove parte Lu (l'inizio della linea) */
const lontanoDa=(liv,n)=>{const x=L[liv],d=x.max-x.min;return n-x.min>d/2?x.min+d/10:x.max-d/10};

/* A1: il tocco fa saltare subito; fuori niente segno (G6); aiuti 1, 2, 3 nell'ordine; il segno solo allo scalino 3 */
{const pg=await apri('a','A1');let s=await stato(pg);
  check(/^A1:/.test(s.item)&&await pg.$eval('[data-sub="linea"] .gsLivBtn',e=>e.textContent)==='Da 0 a 10','A1 in fascia A, «Da 0 a 10»');
  const h=await pg.$eval('.slLinea',e=>parseFloat(getComputedStyle(e).height));check(h>=64,'LI4: striscia alta almeno 64 px a 360 px ('+h.toFixed(0)+')');
  check(await pg.$eval('.slComandi',e=>e.hidden),'LI7: in A1 niente ‹ › e «Salta qui»');
  const primo=s.item;let n=numero(s),f=lontanoDa('A1',n);const lu0=s.lu;await tocca(pg,'A1',f);s=await finche(pg,x=>x.hint&&x.lu&&x.lu!==lu0);
  check(s.lu!==lu0&&!s.posto,'LI7: in A1 il tocco fa saltare Lu subito');
  check(!s.segno&&s.rif&&s.hint===SL.frasi(t,L.A1,n).aiuto1.scritto,'LI8, §3.5: fuori → niente segno sul posto giusto; scalino 1 con il riferimento e «prima o dopo?»');
  check(!/\d+ (tacche|numeri) |lontano|sbagliat/i.test(s.testo),'LI1: nessun numero di distanza o «sbagliato» sullo schermo');
  check((await pg.evaluate(()=>__voce)).includes(SL.frasi(t,L.A1,n).aiuto1.detto),'aiuto 1 detto con i numeri in parole');
  await tocca(pg,'A1',f);s=await finche(pg,x=>x.banda&&x.hint===T['gioco.linea.aiuto2']);
  check(!s.segno&&s.rif&&s.banda&&s.hint===T['gioco.linea.aiuto2'],'§3.5: scalino 2, la parte giusta si illumina; il riferimento resta; ancora niente segno');
  await tocca(pg,'A1',f);s=await finche(pg,x=>x.hint&&x.hint!==T['gioco.linea.aiuto2']);
  check(s.hint===SL.frasi(t,L.A1,n).aiuto3.scritto,'§3.5: scalino 3, «Salto io: parto dal 5…»');
  s=await finche(pg,x=>x.segno||x.item!=='A1:'+n);
  check(s.segno||s.item!=='A1:'+n,'LI8: allo scalino 3 compare il segno sul posto giusto');
  s=await aspetta(pg,'A1:'+n);
  /* giusto al primo tocco: segno e «Ci sei!» */
  n=numero(s);await tocca(pg,'A1',n);s=await finche(pg,x=>x.segno&&/^(Ci sei!|Proprio lì!)$/.test(x.hint));
  check(s.segno&&/^(Ci sei!|Proprio lì!)$/.test(s.hint),'LI8: dentro la tolleranza compare il segno e «Ci sei!»');
  s=await aspetta(pg,'A1:'+n);const visti=[primo,'A1:'+n];s=await finche(pg,x=>x.fine||x.lu);
  while(!s.fine&&!s.toste){visti.push(s.item);await sleep(150);await tocca(pg,'A1',numero(s));s=await aspetta(pg,s.item)}
  check(s.fine&&visti.length===5&&new Set(visti).size===5,'LI2: 5 prove in A, numeri tutti diversi ('+visti.join(' ')+')');
  check(await pg.$eval('#fineTxt',e=>e.textContent)===T['gioco.linea.fine'],'G2 di Elena: «Ogni numero ha trovato il suo posto.»');
  check(pg.errs.length===0,'nessun errore in pagina (A1): '+pg.errs.join(' | '));await pg.close()}

/* A2: il tocco mette il segnaposto, ‹ › di una tacca, Lu salta solo con «Salta qui»; tastiera */
{const pg=await apri('a','A2');let s=await stato(pg),n=numero(s);
  check(!(await pg.$eval('.slComandi',e=>e.hidden))&&await pg.$eval('.slSalta',e=>e.disabled),'LI7: in A2 ‹ › e «Salta qui» (spento finché non c\'è il segnaposto)');
  const lu0=s.lu;await tocca(pg,'A2',n>10?n-1:n+1);await sleep(100);s=await stato(pg);
  check(s.posto&&s.lu===lu0&&!/\d/.test(await pg.$eval('.slPosto',e=>e.textContent)),'LI7: il tocco mette un segnaposto senza numero, Lu non salta');
  const mm=await pg.$$eval('.slMeno,.slPiu',x=>x.map(b=>getComputedStyle(b).minHeight));check(mm.every(x=>parseFloat(x)>=44),'‹ › alti almeno 44 px');
  await pg.$eval(n>10?'.slPiu':'.slMeno',e=>e.click());await sleep(50);
  check(+(await pg.$eval('.slLinea',e=>e.getAttribute('aria-valuenow')))===n,'LI7: ‹ › spostano il segnaposto di una tacca');
  await pg.$eval('.slSalta',e=>e.click());s=await finche(pg,x=>x.segno);
  check(s.segno&&s.lu!==lu0,'LI7: con «Salta qui» Lu salta, ed è il posto giusto');
  s=await aspetta(pg,'A2:'+n);n=numero(s);
  /* tastiera: frecce + Invio */
  await pg.$eval('.slLinea',e=>e.focus());const da=+(await pg.$eval('.slLinea',e=>e.getAttribute('aria-valuenow')));
  for(let i=0;i<Math.abs(n-da);i++)await pg.keyboard.press(n>da?'ArrowRight':'ArrowLeft');
  await pg.keyboard.press('Enter');s=await finche(pg,x=>x.segno);
  check(s.segno,'LI7: con la tastiera, frecce e Invio, si gioca anche in A2');
  check(pg.errs.length===0,'nessun errore in pagina (A2): '+pg.errs.join(' | '));await pg.close()}

/* B1: tolleranza ± 10; tastiera anche dove il tocco salta subito; voce: consegna con la voce di Lu, aiuti 1 e 3 col telefono */
{const ind={};for(const n of L.B1.numeri)ind[SL.voce('B1',n)]=SL.voce('B1',n)+'.mp3';
  const pg=await apri('b','B1',ind);let s=await stato(pg),n=numero(s);
  check((await pg.evaluate(()=>__voce))[0]==='mp3:'+SL.voce('B1',n)+'.mp3','§3.7: consegna per numero con la voce di Lu (gioco.linea.consegna.B.<n>)');
  await pg.evaluate(()=>__voce.length=0);await tocca(pg,'B1',lontanoDa('B1',n));await sleep(700);
  check((await pg.evaluate(()=>__voce)).every(x=>!x.startsWith('mp3:'))&&(await pg.evaluate(()=>__voce)).length>0,'LUC-219: aiuto 1 con la voce del telefono');
  await tocca(pg,'B1',n+(n>50?-8:8));s=await finche(pg,x=>x.segno);
  check(s.segno,'LI2: in B1 un tocco a 8 dal numero è dentro la tolleranza (± 10)');
  s=await aspetta(pg,'B1:'+n);n=numero(s);
  await pg.$eval('.slLinea',e=>e.focus());await pg.keyboard.press('ArrowRight');await sleep(30);
  check((await stato(pg)).posto,'LI7: in B1 con la tastiera compare il segnaposto');
  const v=+(await pg.$eval('.slLinea',e=>e.getAttribute('aria-valuenow')));
  for(let i=0;i<Math.round(Math.abs(n-v)/5);i++)await pg.keyboard.press(n>v?'ArrowRight':'ArrowLeft');
  await pg.keyboard.press('Enter');
  check((await finche(pg,x=>x.segno)).segno,'LI7: frecce (di 5) e Invio anche in B1');
  /* pre-QA B1 (LUC-252): con VoiceOver e TalkBack il tocco arriva al centro, quindi dopo le frecce servono ‹ › e «Salta qui» */
  s=await aspetta(pg,'B1:'+n);
  if(!s.fine&&!s.toste){n=numero(s);check(await pg.$eval('.slComandi',e=>e.hidden),'B1: senza tastiera niente ‹ › e «Salta qui» (il tocco salta subito)');
    await pg.$eval('.slLinea',e=>e.focus());await pg.keyboard.press('ArrowRight');await sleep(30);
    check(!(await pg.$eval('.slComandi',e=>e.hidden))&&!(await pg.$eval('.slSalta',e=>e.disabled)),'pre-QA B1: dopo le frecce compaiono ‹ › e «Salta qui» anche in B1');
    const w=+(await pg.$eval('.slLinea',e=>e.getAttribute('aria-valuenow')));
    for(let i=0;i<Math.round(Math.abs(n-w)/5);i++)await pg.$eval(n>w?'.slPiu':'.slMeno',e=>e.click());
    await pg.$eval('.slSalta',e=>e.click());
    check((await finche(pg,x=>x.segno)).segno,'pre-QA B1: ‹ › di 5 e «Salta qui» rispondono senza tastiera ('+n+')')}
  check(pg.errs.length===0,'nessun errore in pagina (B1): '+pg.errs.join(' | '));await pg.close()}

/* C3: «È come il termometro» una volta all'inizio; C2: ‹ › di 0,05 fino a 0,25 */
{const pg=await apri('c','C3');const v=await pg.evaluate(()=>__voce);
  check(v[0]===T['gioco.linea.termometro']&&/^Dove sta/.test(v[1]||''),'§3.4: in C3 Lu dice una volta «È come il termometro»');
  const s=await stato(pg);check(!/\+/.test(await pg.$eval('.slLinea',e=>e.textContent)),'§3.6: niente «+» sulla linea di C3');
  check(pg.errs.length===0,'nessun errore in pagina (C3): '+pg.errs.join(' | '));await pg.close()}
{const pg=await apri('c','C2');let s=await stato(pg),giri=0;
  while(!/:0\.(25|75)$/.test(s.item)&&giri<8){await tocca(pg,'C2',numero(s));await pg.$eval('.slSalta',e=>e.click());s=await aspetta(pg,s.item);giri++}
  if(/:0\.(25|75)$/.test(s.item)){const n=numero(s);await tocca(pg,'C2',n-.05);await sleep(50);
    const a=+(await pg.$eval('.slLinea',e=>e.getAttribute('aria-valuenow')));
    await pg.$eval(a<n?'.slPiu':'.slMeno',e=>e.click());await sleep(30);
    check(+(await pg.$eval('.slLinea',e=>e.getAttribute('aria-valuenow')))===n,'LI7: in C2 ‹ › vanno di 0,05 e si arriva a '+n);
    await pg.$eval('.slSalta',e=>e.click());check((await finche(pg,x=>x.segno)).segno,'C2: «Salta qui» su '+n+' è giusto')}
  else check(true,'C2: nessun 0,25 o 0,75 in questa partita');
  check(pg.errs.length===0,'nessun errore in pagina (C2): '+pg.errs.join(' | '));await pg.close()}
await b.close();
for(const m of ko)console.log('✗',m);
console.log(`${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
