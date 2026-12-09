/* Prova di Pesca il suono (js/giochi/suono.js, spec-giochi-v2 §2 SU1-SU6, note di Sofia, G2 di Elena).
   Prima i dati e il modello (node), poi il gioco nel browser (Chrome e puppeteer-core).
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-suono.mjs [url dell'app] */
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import puppeteer from 'puppeteer-core';
const require=createRequire(import.meta.url);
const u=f=>new URL('../'+f,import.meta.url);
const SU=require('../js/giochi/suono.js'),T=JSON.parse(readFileSync(u('testi/app.it.json'),'utf8'));
const D=JSON.parse(readFileSync(u('testi/giochi.it.json'),'utf8')).suono,FIG=JSON.parse(readFileSync(u('dati/figure.json'),'utf8')).figure;
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const t=(k,v={})=>T[k].replace(/\{(\w+)\}/g,(_,x)=>v[x]);
const tutti=Object.values(D.item).flat(),item=id=>tutti.find(x=>x.id===id);

/* ---- dati e modello ---- */
let allineato=true;try{execFileSync('node',[new URL('suono-item.mjs',import.meta.url).pathname,'controlla'],{stdio:'pipe'})}catch{allineato=false}
check(allineato,'SU2: testi/giochi.it.json → suono allineato alle tabelle di §2.6 (figure pronte, gemelli in A, conti di B2 e B3)');
check(tutti.length===76&&JSON.stringify(D.livelli)==='{"a":["A1","A2","A3"],"b":["B1","B2","B3"],"c":[]}','SU2: 76 item, A1-A3 in fascia A, B1-B3 in B, in C solo Ripasso');
check(!tutti.some(it=>(it.suoni||[]).includes('piuma')||it.parola==='piuma'||it.parola==='tigre'),'GI4: le riserve R1 e R2 non entrano senza l\'ok di Paolo');
const figure=[...new Set(tutti.flatMap(it=>it.figure||[]))];
check(figure.every(f=>FIG[f]&&FIG[f].alt===f),'il nome di ogni figura è la sua chiave (dati/figure.json alt), quello che dice il gioco dopo la risposta');
check(SU.serve(item('A1-1')).length===0&&SU.serve(item('A2-1')).length===0&&SU.serve(item('A3-1')).join()==='gioco.suono.fon.sole'&&
  SU.serve(item('B2-1')).join()==='gioco.suono.fon.ape'&&SU.serve(item('B3-1')).join()==='gioco.suono.c.B3.1','SU3: A3, B1, B2 hanno bisogno dei file dei suoni, B3 della consegna (suoni dentro); A1 e A2 no (LUC-253: B3 senza fon)');
check(JSON.stringify(SU.livelli(D,()=>false))==='{"a":["A1","A2"],"b":[],"c":[]}','SU3: senza i suoni approvati restano solo A1 e A2');
check(JSON.stringify(SU.livelli(D,()=>true))===JSON.stringify(D.livelli),'con tutti i file ci sono tutti i livelli');
check(SU.usabili(D,'A3',k=>k!=='gioco.suono.fon.sole').every(it=>it.parola!=='sole')&&SU.usabili(D,'A3',k=>k!=='gioco.suono.fon.sole').length===12,'SU3: un suono che non ha passato l\'ascolto toglie il suo item');
{const a=SU.stimolo(item('A1-1'),t),b=SU.stimolo(item('A3-1'),t),c=SU.stimolo(item('B3-1'),t),d=SU.stimolo(item('A2-1'),t),e=SU.stimolo(item('B2-1'),t);
  check(a.testo==='ca … ne'&&!a.solo&&a.chiave==='gioco.suono.sil.cane','A1: Lu dice «ca … ne» (sillabe: se manca il file, la voce del telefono)');
  check(b.testo==='s … o … l … e'&&b.solo&&c.solo&&c.testo==='Cambia p con c in pane. Cosa senti?','A3 e B3: suoni isolati senza ripiego');
  check(d.testo==='Tocca la figura che comincia come sole.'&&d.chiave==='gioco.suono.c.A2.1'&&e.testo==='Quanti suoni senti in ape?','§2.7: consegne per item c.<livello>.<n>')}
{const a=SU.aiuto3(item('A1-1'),t),b=SU.aiuto3(item('A2-1'),t),c=SU.aiuto3(item('B3-1'),t),d=SU.aiuto3(item('A3-1'),t);
  check(t('gioco.suono.aiuto3',a)==='Ascolta con me: cane, ca … ne.'&&t('gioco.suono.aiuto3',d)==='Ascolta con me: sole, s … o … l … e.'&&d.pezzo.solo,'§2.5 scalino 3: la parola e i suoni (A1 le sillabe)');
  check(t('gioco.suono.aiuto3',b)+' '+b.dopo.testo==='Ascolta con me: sole, sedia. Cominciano uguali.'&&b.dopo.chiave==='gioco.suono.aiuto3.uguali','LUC-253: A2 scalino 3 «Ascolta con me: sole, sedia. Cominciano uguali.»');
  check(t('gioco.suono.aiuto3',c)==='Ascolta con me: pane, cane.'&&!c.pezzo.solo,'LUC-253: B3 scalino 3 le due parole intere, «Ascolta con me: pane, cane.»')}
check(SU.nomePrima(item('A2-1'))&&SU.nomePrima(item('B3-1'))&&!['A1-1','A3-1','B1-1','B2-1'].some(id=>SU.nomePrima(item(id))),'SU5: il nome prima della risposta solo in A2 e B3');
check(T['gioco.suono.fine']==='Hai ascoltato fino in fondo. Accendi la lucciola.','G2 di Elena: «Hai ascoltato fino in fondo.»');
const testi=Object.keys(T).filter(k=>k.startsWith('gioco.suono.'));
check(!testi.some(k=>/sbagliat|errore|veloce|bravo|orecchio/i.test(T[k])),'GI: niente «sbagliato», niente lodi al talento nei testi');

/* ---- nel browser ---- */
const fon={};for(const it of tutti){if(['A3','B1','B2'].includes(it.liv))fon['_f'+it.id]=`gioco.suono.fon.${it.parola}.mp3`;if(it.liv==='B3')fon['_c'+it.id]=`gioco.suono.c.B3.${it.n}.mp3`}
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function apri(fascia,i,indice){const pg=await b.newPage();await pg.setViewport({width:360,height:800,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  pg.on('console',m=>{if(/chiave mancante/.test(m.text()))errs.push(m.text())});
  await pg.evaluateOnNewDocument((f,i,indice)=>{window.__voce=[];localStorage.setItem('lu-fascia',JSON.stringify(f));
    if(i!=null)localStorage.setItem('lu-giochi2',JSON.stringify({['suono-'+f]:{liv:i}}));
    const fe=window.fetch;window.fetch=(x,...r)=>/voce\/indice\.json/.test(String(x))?Promise.resolve(new Response(JSON.stringify(indice))):fe(x,...r);
    window.Audio=class{constructor(src){this.src=src}play(){window.__voce.push('mp3:'+this.src.split('/').pop().split('?')[0]);setTimeout(()=>this.onended&&this.onended(),20);return Promise.resolve()}pause(){}};
    class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push(u.text);setTimeout(()=>{u.onstart&&u.onstart();u.onend&&u.onend()},20)}}})},fascia,i,indice||{});
  await pg.goto(URL_APP+'#giochi',{waitUntil:'networkidle0'});await pg.mouse.click(5,5);pg.errs=errs;
  await pg.$eval('[data-game="suono"]',e=>e.click());await sleep(300);return pg}
const stato=pg=>pg.evaluate(()=>{const v=document.querySelector('[data-sub="suono"]'),sc=[...v.querySelectorAll('.suScelta')];
  return{item:v.querySelector('.gsGioco').dataset.item,hint:v.querySelector('.gsHint').textContent,gioco:!v.querySelector('.gsGioco').hidden,
    scelte:sc.map(x=>({v:x.dataset.v,aria:x.getAttribute('aria-label'),cl:x.className,testo:x.textContent.trim(),alt:x.querySelector('img')&&x.querySelector('img').getAttribute('alt')})),
    ascolta:v.querySelectorAll('.suAscolta').length,lago:!!v.querySelector('.suLago'),conta:v.querySelectorAll('.suConta i').length,
    liste:[...v.querySelectorAll('.gsLiv [data-liv]')].map(x=>x.dataset.liv),livAperto:!v.querySelector('.gsLiv').hidden,
    riascolta:!v.querySelector('.gsRiascolta').hidden,largo:v.scrollWidth<=v.clientWidth+1,
    toste:!v.querySelector('.gsToste').hidden,fine:!document.querySelector('[data-sub="fine"]').hidden}});
const finche=async(pg,c,n=60)=>{let s;for(let i=0;i<n;i++){s=await stato(pg);if(c(s))break;await sleep(50)}return s};
const voce=pg=>pg.evaluate(()=>__voce.splice(0));
const tocca=(pg,v)=>pg.evaluate(v=>document.querySelector(`[data-sub="suono"] .suScelta[data-v="${v}"]`).click(),String(v));
const giustaDi=it=>it.liv==='B2'?it.conta:it.parola,sbagliataDi=it=>it.liv==='B2'?it.carte.find(n=>n!==it.conta):it.figure[1];
/* un suono isolato detto dalla voce del telefono: pezzi di una lettera separati da … */
const isolatoAlTelefono=v=>v.some(x=>!x.startsWith('mp3:')&&/(^|\s)\S … \S( |$|\.)/.test(x));

/* fascia A senza file: A1 e A2, laghetto, figure senza nome prima della risposta */
{const pg=await apri('a',0);let s=await stato(pg);let it=item(s.item);
  check(it&&it.liv==='A1'&&s.lago,'A1 in fascia A, sul laghetto (SU4: solo in A)');
  check(s.scelte.length===3&&s.scelte.every(x=>x.testo===''&&x.alt===''&&/^Figura [123]$/.test(x.aria)),'SU1, SU5: 3 figure senza scritte; prima della risposta il lettore di schermo dice solo «Figura 1, 2, 3»');
  check(s.ascolta===0,'SU5: in A1 nessun pulsante per sentire il nome prima della risposta');
  check(s.largo,'360 px: niente esce di lato (A1)');
  const alt=await pg.$$eval('[data-sub="suono"] .suScelta',r=>r.map(x=>x.getBoundingClientRect().height));check(alt.every(h=>h>=64),'figure toccabili, alte almeno 64 px ('+alt.map(Math.round).join(' ')+')');
  await sleep(150);let v=await voce(pg);
  check(v.includes(T['gioco.suono.consegna.sillabe'])&&v.includes(it.sillabe.join(' … ')),'A1: la consegna, poi Lu dice la parola a sillabe (senza file, voce del telefono) ('+v.join(' | ')+')');
  check(s.hint===T['gioco.suono.consegna.sillabe']&&!s.hint.includes(it.sillabe[0]+' …'),'§2.1: scritta solo la consegna, mai le sillabe');
  /* scalini */
  await pg.click('[data-sub="suono"] .gsLivBtn');s=await stato(pg);
  check(s.liste.join()==='A1,A2','SU3: senza i file dei suoni A3 non c\'è nella lista ('+s.liste.join()+')');
  await pg.click('[data-sub="suono"] .gsLivBtn');
  const x=sbagliataDi(it);await tocca(pg,x);s=await finche(pg,y=>y.hint===T['gioco.suono.aiuto1']);
  check(s.hint===T['gioco.suono.aiuto1']&&s.scelte.every(y=>!/acceso|giusta|pesca/.test(y.cl)),'§2.5 scalino 1: «Ascolta di nuovo, più piano»; la figura toccata non cambia (G3)');
  await sleep(100);v=await voce(pg);check(v.includes(it.sillabe.join(' … ')),'scalino 1: Lu ridice le sillabe');
  await tocca(pg,x);s=await finche(pg,y=>y.hint===T['gioco.suono.aiuto2']);
  check(s.scelte.find(y=>y.v===it.parola).cl.includes('acceso')&&s.scelte.filter(y=>/acceso/.test(y.cl)).length===1,'§2.5 scalino 2: la figura giusta si accende');
  const a3=t('gioco.suono.aiuto3',{parola:it.parola,suoni:it.sillabe.join(' … ')});
  await tocca(pg,x);s=await finche(pg,y=>y.hint===a3);
  check(s.hint===a3&&s.scelte.find(y=>y.v===it.parola).cl.includes('giusta'),'§2.5 scalino 3: «'+a3+'» e la figura giusta si illumina');
  check(s.scelte.every(y=>y.aria===y.v),'SU5: dopo la risposta il lettore di schermo dice il nome delle figure');
  await voce(pg);await tocca(pg,it.figure[2]);await sleep(80);v=await voce(pg);
  check(v.includes(it.figure[2]),'SU5: dopo la risposta toccare una figura fa sentire il suo nome');
  s=await finche(pg,y=>y.item!==it.id,80);check(s.item!==it.id,'scalino 3: si va avanti da soli quando Lu ha finito');
  /* giusta */
  it=item(s.item);await voce(pg);await tocca(pg,giustaDi(it));const g=t('gioco.suono.giusto.1',{parola:it.parola});s=await finche(pg,y=>y.hint===g);
  check(s.hint===g&&s.scelte.find(y=>y.v===it.parola).cl.includes('giusta'),'giusta: «'+g+'», la figura si illumina');
  check(s.scelte.find(y=>y.v===it.parola).cl.includes('pesca'),'la luce di Lu «pesca» la figura giusta dopo il tocco');
  for(let k=0;k<12;k++){s=await finche(pg,y=>y.fine||y.toste||y.item!==it.id,80);if(s.fine||s.toste)break;it=item(s.item);await tocca(pg,giustaDi(it))}
  if(s.toste){await pg.$eval('[data-sub="suono"] .gsToste [data-toste="continuo"]',e=>e.click());s=await finche(pg,y=>y.fine,120)}
  check(s.fine&&await pg.$eval('#fineTxt',e=>e.textContent)===T['gioco.suono.fine'],'G2 di Elena: alla fine «Hai ascoltato fino in fondo. Accendi la lucciola.»');
  check(pg.errs.length===0,'nessun errore in pagina (A1): '+pg.errs.join(' | '));await pg.close()}

/* A2: il nome delle figure si può ascoltare prima di rispondere, e ascoltarlo non è una risposta */
{const pg=await apri('a',1);let s=await stato(pg);const it=item(s.item);
  check(it&&it.liv==='A2'&&s.ascolta===3&&s.scelte.every(y=>y.aria===y.v),'SU5: in A2 sotto ogni figura «Ascolta», e il lettore di schermo dice il nome');
  await sleep(150);let v=await voce(pg);check(v.includes(t('gioco.suono.consegna.primo',{parola:it.modello})),'A2: «Tocca la figura che comincia come '+it.modello+'.»');
  check(s.hint===T['gioco.suono.consegna.ascolta'],'§2.1: il modello non si scrive');
  await pg.$eval(`[data-sub="suono"] .suAscolta[data-nome="${it.figure[1]}"]`,e=>e.click());await sleep(100);v=await voce(pg);s=await stato(pg);
  check(v.includes(it.figure[1])&&s.item===it.id&&s.scelte.every(y=>!/giusta|acceso/.test(y.cl))&&s.hint===T['gioco.suono.consegna.ascolta'],'SU5: «Ascolta» dice il nome e non conta come risposta');
  const a3=t('gioco.suono.aiuto3',{parola:it.modello,suoni:it.parola})+' '+T['gioco.suono.aiuto3.uguali'];
  for(let k=0;k<3;k++)await tocca(pg,it.figure[1]);s=await finche(pg,y=>y.hint===a3);
  check(s.hint===a3,'A2 scalino 3: «'+a3+'»');
  check(pg.errs.length===0,'nessun errore in pagina (A2): '+pg.errs.join(' | '));await pg.close()}

/* fascia B senza file dei suoni: nessun livello B, si apre la lista con il Ripasso */
{const pg=await apri('b',null);const s=await stato(pg);
  check(s.livAperto&&!s.gioco&&!s.riascolta&&s.liste.join()==='A1,A2','SU3: fascia B senza i suoni approvati → lista con il Ripasso A1, A2 ('+s.liste.join()+')');
  await pg.$eval('[data-sub="suono"] .gsLiv [data-liv="A2"]',e=>e.click());const x=await finche(pg,y=>y.item&&y.gioco);
  check(/^A2-/.test(x.item)&&x.riascolta&&!x.lago,'il Ripasso A2 parte; in fascia B niente laghetto (SU4)');
  await pg.close()}

/* fascia B con i suoni approvati */
{const pg=await apri('b',0,fon);let s=await stato(pg);let it=item(s.item);
  check(it&&it.liv==='B1'&&!s.lago&&s.ascolta===0,'B1 con i file dei suoni; niente laghetto; niente nome prima della risposta');
  await sleep(150);let v=await voce(pg);
  check(v.includes('mp3:gioco.suono.fon.'+it.parola+'.mp3')&&!isolatoAlTelefono(v),'SU3: i suoni di «'+it.parola+'» dal file, mai dalla voce del telefono ('+v.join(' | ')+')');
  await tocca(pg,sbagliataDi(it));await finche(pg,y=>y.hint===T['gioco.suono.aiuto1']);await sleep(100);v=await voce(pg);
  check(v.filter(x=>x==='mp3:gioco.suono.fon.'+it.parola+'.mp3').length===1&&!isolatoAlTelefono(v),'scalino 1: i suoni di nuovo dal file');
  await tocca(pg,sbagliataDi(it));await tocca(pg,sbagliataDi(it));await finche(pg,y=>/^Ascolta con me/.test(y.hint));await sleep(150);v=await voce(pg);
  check(v.includes('mp3:gioco.suono.fon.'+it.parola+'.mp3')&&!isolatoAlTelefono(v),'scalino 3: la parola con la voce del telefono (manca il file), i suoni solo dal file');
  check(pg.errs.length===0,'nessun errore in pagina (B1): '+pg.errs.join(' | '));await pg.close()}
{const pg=await apri('b',1,fon);let s=await stato(pg);const it=item(s.item);
  check(it&&it.liv==='B2'&&s.scelte.every(y=>y.testo===''&&y.aria===t('gioco.suono.carta.aria',{n:y.v})),'SU1: carte senza numeri scritti; il lettore di schermo dice «'+t('gioco.suono.carta.aria',{n:4})+'»');
  const pal=await pg.$$eval('[data-sub="suono"] .suCarta',r=>r.map(c=>c.querySelectorAll('.suPallini i').length+':'+c.dataset.v));check(pal.every(x=>x.split(':')[0]===x.split(':')[1]),'B2: 3, 4, 5 pallini in fila');
  check(s.largo&&await pg.$$eval('[data-sub="suono"] .suCarta',r=>r.every(c=>{const a=c.getBoundingClientRect(),z=[...c.querySelectorAll('i')].pop().getBoundingClientRect();return z.right<=a.right-2})),'360 px: i 5 pallini stanno dentro la carta');
  await sleep(100);await voce(pg);await tocca(pg,sbagliataDi(it));s=await finche(pg,y=>y.conta>=it.conta,80);
  check(s.hint===T['gioco.suono.aiuto1.conta']&&s.conta===it.conta,'§2.5 B2 scalino 1: «'+T['gioco.suono.aiuto1.conta']+'», un pallino a ogni suono ('+s.conta+')');
  const v=await voce(pg);check(v.includes('mp3:gioco.suono.fon.'+it.parola+'.mp3')&&!v.some(x=>/\b[345]\b/.test(x)&&!x.startsWith('mp3:')),'B2: i suoni dal file, Lu non conta ad alta voce');
  check(pg.errs.length===0,'nessun errore in pagina (B2): '+pg.errs.join(' | '));await pg.close()}
{const pg=await apri('b',2,fon);const s=await stato(pg);const it=item(s.item);
  check(it&&it.liv==='B3'&&s.ascolta===3&&s.largo,'B3: si può ascoltare il nome delle figure prima (SU5)');
  await sleep(150);const v=await voce(pg);check(v.includes(`mp3:gioco.suono.c.B3.${it.n}.mp3`)&&!v.includes(t('gioco.suono.consegna.cambia',{a:it.a,b:it.b,parola:it.da})),'B3: «Cambia '+it.a+' con '+it.b+'» solo dal file (suoni dentro la consegna)');
  check(pg.errs.length===0,'nessun errore in pagina (B3): '+pg.errs.join(' | '));await pg.close()}

/* fascia C: solo Ripasso, se il bambino lo sceglie */
{const pg=await apri('c',null,fon);const s=await stato(pg);
  check(s.livAperto&&!s.gioco&&s.liste.join()==='A1,A2,A3,B1,B2,B3','§2.1: in C si vede solo come Ripasso ('+s.liste.join()+')');
  await pg.close()}
await b.close();
for(const m of ko)console.log('✗',m);
console.log(`${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
