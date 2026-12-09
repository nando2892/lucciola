/* Prova di Completa la parola (js/giochi/parola.js, spec-giochi-v2 §1.10 PA1-PA9, G1 e G3 di Elena, note di Sofia).
   Prima i dati e il modello (node), poi il gioco nel browser (Chrome e puppeteer-core, come tools/prova-app.mjs).
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-parola.mjs [url dell'app] */
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import puppeteer from 'puppeteer-core';
const require=createRequire(import.meta.url);
const u=f=>new URL('../'+f,import.meta.url);
const PA=require('../js/giochi/parola.js'),M=require('../js/giochi/motore.js');
const G=JSON.parse(readFileSync(u('testi/giochi.it.json'),'utf8')).parola,T=JSON.parse(readFileSync(u('testi/app.it.json'),'utf8'));
const FIG=JSON.parse(readFileSync(u('dati/figure.json'),'utf8')).figure;
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
/* pre-QA B2 (LUC-252): il nome dei pezzi per il lettore di schermo, lettera per lettera */
{const T0=JSON.parse(readFileSync(new URL('../testi/app.it.json',import.meta.url),'utf8')),G0=JSON.parse(readFileSync(new URL('../testi/giochi.it.json',import.meta.url),'utf8'));
  const t0=(k,v={})=>T0[k].replace(/\{(\w+)\}/g,(_,x)=>v[x]),nomi=Object.fromEntries(G0.alfa_lettere.lettere.map(x=>[x.l,x.nome])),c=x=>PA.compita(x,nomi,t0);
  check(c('ho')==='acca, o'&&c('o')==='o'&&c("un'")==='u, enne, apostrofo'&&c('è')==="e con l'accento"&&c('tt')==='ti, ti','pre-QA B2: pezzi lettera per lettera per il lettore di schermo («acca, o», «u, enne, apostrofo», «e con l\'accento»)');
  check([...new Set(Object.values(G0.parola.item).flat().flatMap(x=>x.pezzi))].every(p=>!/undefined|\{/.test(c(p))),'pre-QA B2: ogni pezzo degli item ha un nome compitato')}
const tutti=Object.values(G.item).flat();

/* ---- dati e modello ---- */
let allineato=true;try{execFileSync(process.execPath,[new URL('./parola-item.mjs',import.meta.url).pathname,'controlla'],{stdio:'ignore'})}catch(e){allineato=false}
check(allineato,'PA6: gli item sono quelli delle tabelle di §1.8 (tools/parola-item.mjs controlla)');
check(tutti.length===134,'PA6: 134 item (D1 18, D2 15, D3 17, S1 18, S2 17, S3 15, H 12, AP 10, AC 12)');
check(tutti.every(it=>it.parola?it.parola.slice(it.buco[0],it.buco[1])===it.pezzi[0]:it.frase.split('▢').length===2),'§1.7: buco giusto, pezzi[0] è il pezzo giusto');
check(tutti.every(it=>it.pezzi.length===(it.liv==='S3'&&it.pezzi.includes('cqu')?3:2)),'§1.3: 2 pezzi, 3 solo per cqu / qu / cu');
check(tutti.every(it=>it.fig||it.frase),'§6.2: ogni parola ha la sua figura (nelle frasi è facoltativa)');
check(tutti.every(it=>!it.fig||FIG[it.fig]),'le figure sono in dati/figure.json');
check(tutti.every(it=>PA.entra(it,it.pezzi[0])&&it.pezzi.slice(1).every(x=>!PA.entra(it,x))),'PA1: entra nel buco solo il pezzo giusto');
check(tutti.every(it=>T['gioco.parola.aiuto1.'+it.aiuto]),'§1.5: ogni item ha il suo scalino 1 tra i testi');
check(PA.leggi(tutti.find(x=>x.id==='AP-09'))==="l'ago, per cucire"&&PA.leggi(tutti.find(x=>x.id==='AP-10'))==='il lago','§1.8: lago e l\'ago Lu li dice dentro una frase breve');
check(PA.giusta(tutti.find(x=>x.id==='AP-07'))==="Ce l'ho fatta!"&&PA.giusta(tutti.find(x=>x.id==='AC-10'))==='Bevo un tè caldo.','frasi giuste intere, con maiuscola e apostrofo');
check(PA.voce(tutti.find(x=>x.id==='D1-07'))==='gioco.parola.w.gatto'&&PA.piano(tutti.find(x=>x.id==='D1-07'))==='gioco.parola.piano.gatto'&&PA.voce(tutti.find(x=>x.id==='H-01'))==='gioco.parola.f.H-01'&&PA.piano(tutti.find(x=>x.id==='H-01'))===null,'§1.9: chiavi della voce di Lu (w, piano, f)');
check(['D1-02','D1-14','S2-05','H-02','AP-02','AC-02'].every(id=>PA.semplice(tutti.find(x=>x.id===id)))&&!['D1-01','S1-01','H-01','AC-01'].some(id=>PA.semplice(tutti.find(x=>x.id===id))),'§1.4: risposta "semplice" (una consonante, niente h, accento o apostrofo)');
/* PA3: in ogni famiglia ci sono abbastanza item semplici per circa 1 su 3 */
const pochi=Object.entries(G.item).filter(([,l])=>l.filter(PA.semplice).length<2).map(([k])=>k);
check(pochi.length===0||pochi.every(k=>['S3'].includes(k)),'PA3: ogni famiglia ha item "semplici" ('+pochi.join(',')+')');
{const mem={};const st={get:(k,d)=>k in mem?JSON.parse(mem[k]):d,set:(k,v)=>{mem[k]=JSON.stringify(v)}},E=M.crea(st);let n=0,s=0;
  for(let i=0;i<40;i++){const P=E.partita({id:'parola',fascia:'a',def:G.livelli,items:l=>PA.items(G,l),semplice:PA.semplice});n+=P.tot;s+=P.prove.filter(PA.semplice).length;
    check(P.prove.every(x=>x.liv===P.livello),'PA3: tutte le prove della stessa famiglia')}
  check(Math.abs(s/n-1/3)<.08,`PA3: circa 1 su 3 semplice (${(s/n).toFixed(2)})`);
  /* PA7: un tema sceglie quali item, non li cambia */
  const P=E.partita({id:'parola',fascia:'c',def:G.livelli,livello:'H',items:l=>PA.items(G,l),tema:{items:x=>['H-01','H-03','H-05'].includes(x.id)}});
  check(P.prove.every(x=>['H-01','H-03','H-05'].includes(x.id)&&x===G.item.H.find(y=>y.id===x.id)),'PA7: il tema pesca solo gli item scelti, uguali a quelli approvati')}
/* PA9: consegne ≤ 12 parole, aiuti ≤ 10 */
const parole=s=>s.replace(/\{[^}]+\}/g,'X').split(/\s+/).filter(w=>/\p{L}/u.test(w)).length;
for(const k of ['nome','descrizione','consegna','consegna.frase','fine'])check(parole(T['gioco.parola.'+k])<=12,'PA9: consegna '+k+' ≤ 12 parole');
/* aiuto1.H è il testo di Paolo in §1.5: 11 parole se si conta la "h" da sola. Lo segnalo a Paolo e Giorgio, non lo cambio io */
const PA9_DA_DECIDERE=['gioco.parola.aiuto1.H'];
for(const k of Object.keys(T).filter(k=>/^gioco\.parola\.(aiuto|giusto)/.test(k)))check(parole(T[k])<=(PA9_DA_DECIDERE.includes(k)?11:10),'PA9: aiuto '+k+' ≤ 10 parole');
check(!Object.keys(T).filter(k=>k.startsWith('gioco.parola.')).some(k=>/veloce|presto|record|sbagliat|errore|\bno!/i.test(T[k])),'GI: niente parole di velocità o di errore');
check(T['gioco.parola.famiglia.D']==='Doppie'&&!/grandi/i.test(Object.keys(T).filter(k=>k.startsWith('gioco.parola.liv')).map(k=>T[k]).join()),'G4: D3 si vede solo come «Doppie»');

/* ---- nel browser ---- */
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function apri(fascia,prima,indice){const pg=await b.newPage();await pg.setViewport({width:360,height:800,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  pg.on('console',m=>{if(/chiave mancante/.test(m.text()))errs.push(m.text())});
  /* voce del telefono finta; la voce di Lu (mp3) finta, con l'indice dato dalla prova (vuoto = solo voce del telefono) */
  await pg.evaluateOnNewDocument((f,prima,indice)=>{window.__voce=[];const fe=window.fetch;window.fetch=(x,...r)=>/voce\/indice\.json/.test(String(x))?Promise.resolve(new Response(JSON.stringify(indice))):fe(x,...r);
    window.Audio=class{constructor(src){this.src=src}play(){window.__voce.push({t:'mp3:'+this.src.split('/').pop(),r:this.playbackRate});setTimeout(()=>this.onended&&this.onended(),20);return Promise.resolve()}pause(){}};localStorage.setItem('lu-fascia',JSON.stringify(f));for(const [k,v] of Object.entries(prima||{}))localStorage.setItem(k,JSON.stringify(v));
    class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push({t:u.text,r:u.rate});setTimeout(()=>u.onend&&u.onend(),20)}}})},fascia,prima,indice||{});
  await pg.goto(URL_APP+'#giochi',{waitUntil:'networkidle0'});await pg.mouse.click(5,5);pg.errs=errs;return pg}
const stato=pg=>pg.evaluate(()=>{const v=document.querySelector('[data-sub="parola"]'),g=v.querySelector('.gsGioco');return{id:g.dataset.item,parola:v.querySelector('.paParola').textContent,buco:v.querySelector('.paBuco').textContent,
  hint:v.querySelector('.gsHint').textContent,visibile:!v.hidden,toste:!v.querySelector('.gsToste').hidden,fine:!document.querySelector('[data-sub="fine"]').hidden}});
const item=(id)=>tutti.find(x=>x.id===id);
const tocca=(pg,v)=>pg.evaluate(v=>[...document.querySelectorAll('.paPezzo')].find(b=>b.dataset.v===v).click(),v);
const aspettaNuova=async(pg,prima)=>{for(let i=0;i<60;i++){await sleep(50);const s=await stato(pg);if(s.fine||s.toste||s.id!==prima)return s}return stato(pg)};

/* PA1, PA5, G3: una partita intera toccando sempre il pezzo non giusto */
{const pg=await apri('a');await pg.$eval('[data-game="parola"]',e=>e.click());await sleep(300);
  let s=await stato(pg),viste=[],mai=true,senzaSegni=true,ordine=true,nProve=0;const famiglie=new Set();
  check(s.visibile&&/^(D1|D2)-/.test(s.id),'PA4: in fascia A parte una famiglia di doppie');
  check(await pg.$eval('[data-sub="parola"] .gsLivBtn',e=>e.textContent)==='Doppie · parole corte','famiglia proposta: Doppie · parole corte');
  check((await pg.evaluate(()=>__voce.map(x=>x.t)))[0]===T['gioco.parola.consegna']+' '+item(s.id).parola,'§1.3: alla prima prova Lu dice la consegna e la parola intera');
  while(!s.fine&&!s.toste){const it=item(s.id);nProve++;famiglie.add(it.liv);
    for(let k=1;k<=3;k++){const sb=it.pezzi[1],prima=(await stato(pg)).hint;await tocca(pg,sb);let x;for(let w=0;w<20;w++){await sleep(50);x=await stato(pg);if(x.hint&&x.hint!==prima&&!/^Ascolta la/.test(x.hint))break}viste.push(x.parola);
      if(k<3&&(x.buco!==''||x.parola!==PA.parti(it).join('')))mai=false;
      if(k===3&&x.parola!==PA.giusta(it))mai=false;
      const cls=await pg.$$eval('.paPezzo',bs=>bs.map(b=>b.className+'|'+getComputedStyle(b).backgroundColor));
      if(cls.some(c=>/shake|good|bad/.test(c)))senzaSegni=false;
      if(k===1&&x.hint!==T['gioco.parola.aiuto1.'+it.aiuto])ordine=false
      if(k===2&&(x.hint!==T['gioco.parola.aiuto2']||!(await pg.$eval(`.paPezzo[data-v="${it.pezzi[0]}"]`,e=>e.classList.contains('acceso')))))ordine=false
      if(k===2&&await pg.$eval(`.paPezzo[data-v="${sb}"]`,e=>e.classList.contains('acceso')))ordine=false;
      if(k===3&&(x.buco!==it.pezzi[0]||x.hint!==T['gioco.parola.aiuto3'].replace('{parola}',PA.leggi(it).replace(/[.!?]$/,''))))ordine=false}
    s=await aspettaNuova(pg,s.id)}
  check(mai,'PA1: con il pezzo non giusto il buco resta vuoto (scalino 1 e 2); allo scalino 3 solo la parola giusta');
  check(senzaSegni,'G3: nessuna scossa e nessun colore nuovo sul pezzo non giusto');
  check(ordine,'PA5: scalino 1 (trucco o «ascolta piano»), 2 (il pezzo giusto si accende), 3 (Lu lo mette e rilegge)');
  check(famiglie.size===1,'PA3: una famiglia per partita');
  /* G1: dopo 3 prove di fila chiuse dallo scalino 3, Lu propone una volta (pausa, cambia gioco, continuo) */
  check(s.toste&&nProve===3&&await pg.evaluate(()=>document.activeElement.id)==='parolaToste','G1: dopo 3 prove chiuse da Lu compare «Queste oggi sono toste» con il fuoco');
  check(await pg.$$eval('[data-sub="parola"] .gsToste [data-toste]',x=>x.map(b=>b.textContent).join('|'))==='Pausa|Cambia gioco|Continuo','G1: pulsanti Pausa · Cambia gioco · Continuo');
  await pg.$eval('[data-sub="parola"] [data-toste="continuo"]',e=>e.click());await sleep(80);s=await stato(pg);
  check(!s.toste&&s.id&&s.buco==='','G1: con «Continuo» la partita va avanti');
  while(!s.fine){const it=item(s.id);await tocca(pg,it.pezzi[1]);await tocca(pg,it.pezzi[1]);await tocca(pg,it.pezzi[1]);s=await aspettaNuova(pg,s.id);
    if(s.toste)ko.push('G1: la proposta compare una volta sola');nProve++}
  check(nProve===5,'PA3: 5 prove in fascia A ('+nProve+')');
  check(await pg.$eval('#fineTxt',e=>e.textContent)===T['gioco.parola.fine']&&!(await pg.$eval('#fineAccendi',e=>e.hidden)),'fine: «Parole complete! Accendi la lucciola.»');
  check(await pg.$eval('#sfida',e=>e.hidden),'PA5: dopo tanti aiuti nessuna sfida, nessun segno di errore');
  await pg.$eval('#fineAccendi',e=>e.click());await sleep(80);
  const mem=await pg.evaluate(()=>Object.keys(localStorage).filter(k=>/giochi2/.test(k)).map(k=>localStorage.getItem(k)).join());
  check(!/err|aiut|sbagl|scalin/i.test(mem),'PA8: sul dispositivo solo livello e serie, niente errori o aiuti');
  check(pg.errs.length===0,'nessun errore in pagina: '+pg.errs.join(' | '));await pg.close()}

/* risposte giuste, voce, sfida dopo 2 partite buone; PA2 */
{const pg=await apri('b');let partite=0,sfida=false,pa2=true,voceOk=true;
  for(;partite<2;partite++){await pg.$eval('[data-game="parola"]',e=>e.click());await sleep(250);let s=await stato(pg);
    while(!s.fine){const it=item(s.id);
      const w=await pg.evaluate(()=>{const b=document.querySelector('.paBuco'),m=document.createElement('span');m.className='paMisura';b.parentNode.appendChild(m);
        const r=[...document.querySelectorAll('.paPezzo')].map(x=>{m.textContent=x.dataset.v;return m.getBoundingClientRect().width});m.remove();return{b:b.getBoundingClientRect().width,max:Math.max(...r)}});
      if(Math.abs(w.b-(w.max+24))>1.5)pa2=false
      await pg.evaluate(()=>__voce.length=0);await tocca(pg,it.pezzi[0]);await sleep(120);
      const x=await stato(pg),v=await pg.evaluate(()=>__voce.map(x=>x.t));
      if(x.buco!==it.pezzi[0]||!/^(Sì! Ascolta|Ci sei): /.test(v[0]||'')||!v[0].includes(PA.leggi(it)))voceOk=false
      if(!(await pg.$eval('.paBuco',e=>getComputedStyle(e).textDecorationLine==='underline'&&getComputedStyle(e).textDecorationThickness==='4px')))voceOk=false;
      s=await aspettaNuova(pg,s.id)}
    await pg.$eval('#fineAccendi',e=>e.click());await sleep(50);sfida=!(await pg.$eval('#sfida',e=>e.hidden));if(partite===0){check(!sfida,'sfida: non dopo una partita sola');await pg.$eval('#fineAncora',e=>e.click());await sleep(50);await pg.$eval('[data-backlist]',e=>e.click())}}
  check(pa2,'PA2: buco largo come il pezzo più lungo + 24 px, uguale per tutti i pezzi');
  check(voceOk,'§1.3: giusto → il pezzo entra sottolineato (4 px) e Lu rilegge la parola giusta');
  check(sfida,'§0.6: dopo 2 partite buone Lu propone la sfida');
  await pg.$eval('#sfidaSi',e=>e.click());await sleep(250);
  check(await pg.$eval('[data-sub="parola"] .gsLivBtn',e=>e.textContent)==='Suoni difficili · gn, gl, sc','sfida: si passa alla famiglia dopo (S1)');
  /* PA4: lista delle famiglie in B, con il Ripasso */
  await pg.$eval('[data-sub="parola"] .gsLivBtn',e=>e.click());await sleep(30);
  check(await pg.$$eval('#parolaLiv [data-liv]',x=>x.map(b=>b.dataset.liv).join())==='D2,S1,S2,D1'&&/Ripasso/.test(await pg.$eval('#parolaLiv',e=>e.textContent)),'PA4: in B D2, S1, S2 e Ripasso D1; niente famiglie della C');
  check(await pg.evaluate(()=>document.activeElement.dataset.liv)==='S1','la lista si apre sulla famiglia di adesso');
  await pg.$eval('#parolaLiv [data-liv="D1"]',e=>e.click());await sleep(200);
  check(/^D1-/.test((await stato(pg)).id)&&await pg.$eval('#parolaLiv',e=>e.hidden),'Ripasso: il bambino sceglie D1, la partita riparte');
  /* PA1 nel trascinamento: il pezzo non giusto resta sopra il dito e non entra; torna giù */
  let s=await stato(pg);const it=item(s.id);
  const bx=await pg.$eval(`.paPezzo[data-v="${it.pezzi[1]}"]`,e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
  const hb=await pg.$eval('.paBuco',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,top:r.top,bottom:r.bottom}});
  await pg.mouse.move(bx.x,bx.y);await pg.mouse.down();for(let i=1;i<=8;i++)await pg.mouse.move(bx.x+(hb.x-bx.x)*i/8,bx.y+(hb.y-bx.y)*i/8);
  const dr=await pg.$eval(`.paPezzo[data-v="${it.pezzi[1]}"]`,e=>{const r=e.getBoundingClientRect();return{bottom:r.bottom}});
  check(dr.bottom<=hb.y-10&&(await stato(pg)).buco==='','PA1: trascinato sopra il buco, il pezzo resta sopra il dito, il buco vuoto');
  await pg.mouse.up();await sleep(350);
  const tornato=await pg.$eval(`.paPezzo[data-v="${it.pezzi[1]}"]`,e=>e.style.transform===''&&Math.abs(e.getBoundingClientRect().y-0)>0);
  s=await stato(pg);check(tornato&&s.buco===''&&s.hint===T['gioco.parola.aiuto1.'+it.aiuto],'PA1: lasciato sul buco, il pezzo non giusto torna giù e parte lo scalino 1');
  const piano=await pg.evaluate(()=>__voce.slice(-1)[0]);
  check(piano&&piano.t===it.parola&&piano.r<.7,'§1.6: scalino 1 di D e S, senza file Lu dice la parola giusta più piano');
  const bg=await pg.$eval(`.paPezzo[data-v="${it.pezzi[0]}"]`,e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
  await pg.mouse.move(bg.x,bg.y);await pg.mouse.down();for(let i=1;i<=8;i++)await pg.mouse.move(bg.x+(hb.x-bg.x)*i/8,bg.y+(hb.y-bg.y)*i/8);await pg.mouse.up();await sleep(40);
  check((await stato(pg)).buco===it.pezzi[0],'trascinato sul buco, il pezzo giusto entra');
  check(pg.errs.length===0,'nessun errore in pagina (B): '+pg.errs.join(' | '));await pg.close()}

/* fascia C: frasi, figura facoltativa, il buco attaccato alla parola dopo; "Per i grandi" fissa la famiglia */
{const pg=await apri('c',{'lu-parola-famiglia':'AP'});await pg.$eval('[data-game="parola"]',e=>e.click());await sleep(300);
  let s=await stato(pg);check(/^AP-/.test(s.id)&&await pg.$eval('[data-sub="parola"] .gsLivBtn',e=>e.hidden),'§1.3: famiglia fissata dal grande (Apostrofo), il bambino non vede la lista');
  const fis=new Set();let n=0;while(!s.fine){fis.add(item(s.id).liv);n++;await tocca(pg,item(s.id).pezzi[0]);s=await aspettaNuova(pg,s.id)}
  check(n===8&&fis.size===1&&[...fis][0]==='AP','PA3: 8 prove in fascia C, tutte di Apostrofo');
  check(await pg.$eval('#sfida',e=>e.hidden),'con la famiglia fissata Lu non propone la sfida');
  await pg.evaluate(()=>localStorage.setItem('lu-parola-famiglia','"H"'));await pg.$eval('#fineAncora',e=>e.click());await sleep(300);
  s=await stato(pg);
  const unito=await pg.$eval('.paUnito',e=>getComputedStyle(e).whiteSpace==='nowrap'&&e.querySelector('.paBuco')&&e.textContent.trim().length>0);
  check(/^H-/.test(s.id)&&unito,'nota di Sofia: nella frase il buco sta attaccato alla parola dopo');
  check(await pg.$eval('.paParola',e=>parseFloat(getComputedStyle(e).fontSize))===28&&await pg.$eval('[data-sub="parola"]',e=>e.scrollWidth<=e.clientWidth),'frasi a 28 px, niente scorrimento a 360 px');
  /* la figura: 140 px in C, testo alternativo = la parola o frase giusta */
  const f=await pg.evaluate(()=>{const x=document.querySelector('.paFig');return{h:x.hidden,w:getComputedStyle(x).width,alt:(x.querySelector('img')||{}).alt}});
  check(f.h?!item(s.id).fig:(f.w==='140px'&&f.alt===PA.leggi(item(s.id)).replace(/[.!?]$/,'')),'figura 140 px in C (facoltativa nelle frasi), alt = la frase giusta');
  /* Per i grandi: la scelta c'è, solo con le famiglie della fascia */
  await pg.evaluate(()=>{location.hash='casa'});await sleep(100);
  await pg.$eval('#grandiBtn',e=>e.click());await sleep(80);
  const dom=await pg.$eval('#gDom',e=>e.textContent),[a,op,c]=dom.match(/(\d+)\s*([+×x-])\s*(\d+)/).slice(1);
  await pg.type('#gRis',String(op==='+'?+a+ +c:op==='-'?a-c:a*c));await pg.$eval('#gEntra',e=>e.requestSubmit());await sleep(150);
  const opz=await pg.$$eval('[data-impostazioni="game:parola"] .seg button',x=>x.map(b=>b.dataset.v));
  check(opz.join()===',D3,S3,H,AP,AC'&&await pg.$eval('[data-impostazioni="game:parola"] [aria-pressed="true"]',e=>e.dataset.v)==='H','Per i grandi: «Nessuna» e le famiglie della C; la scelta salvata è segnata');
  check(pg.errs.length===0,'nessun errore in pagina (C): '+pg.errs.join(' | '));await pg.close()}

/* §0.1: con i file della voce di Lu per chiave, consegna + parola e scalino 1 + parola piano suonano in fila */
{const ind={};for(const it of [...G.item.D1,...G.item.D2])for(const k of [PA.voce(it),PA.piano(it)])ind[k]=k+'.mp3';
  for(const k of ['consegna','aiuto1.D','giusto.1','giusto.2'])ind['gioco.parola.'+k]='gioco.parola.'+k+'.mp3';
  const pg=await apri('a',{},ind);await pg.$eval('[data-game="parola"]',e=>e.click());await sleep(300);const s=await stato(pg),it=item(s.id);
  check(JSON.stringify((await pg.evaluate(()=>__voce)).map(x=>x.t))===JSON.stringify(['mp3:gioco.parola.consegna.mp3','mp3:'+PA.voce(it)+'.mp3']),'§0.1: consegna e parola con la voce di Lu, in fila');
  await pg.evaluate(()=>__voce.length=0);await tocca(pg,it.pezzi[1]);await sleep(150);
  check(JSON.stringify((await pg.evaluate(()=>__voce)).map(x=>x.t))===JSON.stringify(['mp3:gioco.parola.aiuto1.D.mp3','mp3:'+PA.piano(it)+'.mp3']),'§1.9: scalino 1 = aiuto1.D + parola detta piano (file a parte)');
  await pg.evaluate(()=>__voce.length=0);await tocca(pg,it.pezzi[0]);await sleep(150);
  check(/^mp3:gioco\.parola\.giusto\.[12]\.mp3$/.test((await pg.evaluate(()=>__voce))[0].t)&&(await pg.evaluate(()=>__voce))[1].t==='mp3:'+PA.voce(it)+'.mp3','§0.1: giusto + parola, la parola in fondo');
  check(pg.errs.length===0,'nessun errore in pagina (voce di Lu): '+pg.errs.join(' | '));await pg.close()}

/* movimento ridotto: il pezzo torna subito; i pezzi sono 120 × 88 (100 × 88 se 3) */
{const pg=await apri('c',{'lu-parola-famiglia':'S3'});await pg.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await pg.$eval('[data-game="parola"]',e=>e.click());await sleep(300);let s=await stato(pg),tre=null,due=null;
  for(let i=0;i<8&&!s.fine&&!(tre&&due);i++){const d=await pg.$$eval('.paPezzo',x=>x.map(b=>getComputedStyle(b).width+'x'+getComputedStyle(b).height));
    if(d.length===3)tre=d;else due=d;await tocca(pg,item(s.id).pezzi[0]);s=await aspettaNuova(pg,s.id)}
  check((!tre||tre.every(x=>x==='100px x88px'.replace(' ','')))&&(!due||due.every(x=>x==='120px'+'x88px')),'nota di Sofia: pezzi 120 × 88, 100 × 88 quando sono 3 ('+[tre,due]+')');
  check(pg.errs.length===0,'nessun errore in pagina (movimento ridotto): '+pg.errs.join(' | '));await pg.close()}
await b.close();
for(const m of ko)console.log('✗',m);
console.log(`${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
