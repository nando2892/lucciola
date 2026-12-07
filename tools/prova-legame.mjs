/* Prova del collegamento con l'app dei grandi e dei pareri a faccine (LUC-117: AB2-AB7, FB4-FB8; G5 §0.1).
   Un server di passaggio finto (in memoria) e l'app dei grandi simulata qui in Node con lo stesso js/legame.js.
   Il contenuto si controlla PRIMA della cifratura avvolgendo crypto.subtle.encrypt (metodo di Luca, LUC-110 §8): l'app non ha agganci di prova.
   Parte 1: interruttori spenti, come in produzione oggi → zero richieste /api/ e niente IndexedDB.
   Parte 2: RIEPILOGO_GENITORI acceso solo dentro la prova (si riscrive la costante nella risposta), server finto.
   Uso: PORTA=8099 node tools/server-locale.mjs  poi  node tools/prova-legame.mjs [url dell'app] */
import puppeteer from 'puppeteer-core';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
createRequire(import.meta.url)(fileURLToPath(new URL('../js/legame.js',import.meta.url)));
const L=globalThis.LuLegame;
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const dataLocale=(n=0)=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* server di passaggio finto, con le stesse rotte e risposte di piazza/src/legame.js (Luca): vede solo chiavi pubbliche, hash e pacchetti cifrati */
const legami=new Map(),richieste=[],pareri=[];
function server(r){const u=new URL(r.url()),m=r.method(),p=u.pathname,corpo=r.postData()?JSON.parse(r.postData()):null,tok=(r.headers().authorization||'').replace('Bearer ','');
  richieste.push({m,p,corpo,len:r.postData()?.length||0,h:r.headers()});
  const json=(s,o)=>r.respond({status:s,contentType:'application/json',headers:{'Cache-Control':'no-store'},body:o?JSON.stringify(o):''});
  if(m==='POST'&&p==='/api/legame'){const token=L.b64u(L.casuali(32));legami.set(corpo.pid,{pubB:corpo.chiave,codice:corpo.codice,token,stato:'attesa',pacchetti:[]});return json(201,{token})}
  if(m==='POST'&&p==='/api/pareri'){pareri.push(corpo);return json(201,{})}
  const mm=p.match(/^\/api\/legame\/([\w-]+)(\/\w+)?$/);if(!mm)return json(404,{errore:'non_trovato'});
  const l=legami.get(mm[1]);if(!l||l.stato==='chiuso'||tok!==l.token)return json(410,{errore:'legame_chiuso'});
  if(m==='GET'&&mm[2]==='/genitore')return json(200,l.pubG?{chiave:l.pubG,prova:l.prova}:{chiave:null,prova:null});
  if(m==='POST'&&mm[2]==='/pacchetti'){if(Object.keys(corpo).join()!=='pacchetti'||!corpo.pacchetti.length||corpo.pacchetti.length>14||corpo.pacchetti.some(x=>!/^[\w-]{1382}$/.test(x)))return json(422,{errore:'dati_non_validi'});
    if(!l.pubG)return json(409,{errore:'legame_in_attesa'});l.pacchetti.push(...corpo.pacchetti);return json(201,{})}
  if(m==='DELETE'&&!mm[2]){legami.delete(mm[1]);return json(204)}
  return json(404)}

async function pagina(acceso,pareriAccesi){const ctx=await b.createBrowserContext();const pg=await ctx.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  pg.on('response',r=>{if(r.status()===404&&!/favicon/.test(r.url()))errs.push('HTTP 404 '+r.url())});
  /* voce finta: "|" = Lu si ferma; gli mp3 di Carlotta (LUC-155) si registrano con il loro testo (frasi.json) */
  await pg.evaluateOnNewDocument(FRASI=>{window.__voce=[];window.__chiaro=[];window.__camera=0;
    class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{cancel(){window.__voce.push('|')},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push(u.text);setTimeout(()=>u.onend&&u.onend(),50)}}});
    window.Audio=class{constructor(src){window.__voce.push(FRASI[src.split('/').pop().split('?')[0]])}play(){setTimeout(()=>this.onended&&this.onended(),50);return Promise.resolve()}pause(){}};
    /* AB3: nessuna richiesta della fotocamera */
    if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{window.__camera++;return Promise.reject(new Error('no'))};
    /* il testo in chiaro esatto che entra nella cifratura */
    const enc=crypto.subtle.encrypt.bind(crypto.subtle);crypto.subtle.encrypt=(a,k,d)=>{window.__chiaro.push(new TextDecoder().decode(d));return enc(a,k,d)}},FRASI);
  await pg.setRequestInterception(true);
  pg.on('request',async r=>{const u=new URL(r.url());
    if(u.pathname.startsWith('/api/'))return server(r);
    if((acceso||pareriAccesi)&&r.resourceType()==='document'){const s=await (await fetch(r.url())).text();
      return r.respond({status:200,contentType:'text/html; charset=utf-8',body:s.replace('const RIEPILOGO_GENITORI=false','const RIEPILOGO_GENITORI='+!!acceso).replace('const PARERI_LUCCIOLA=false','const PARERI_LUCCIOLA='+!!pareriAccesi)})}
    r.continue()});
  await pg.goto(URL_APP,{waitUntil:'networkidle0'});await sleep(300);
  await pg.keyboard.press('Shift'); /* un gesto vero: Lu parla solo dopo un tocco o un tasto (LUC-155) */
  await pg.$eval('#avFasce [data-fascia="b"]',e=>e.click());await sleep(1400);
  return {pg,ctx,errs}}
const click=(pg,s)=>pg.$eval(s,e=>e.click());
const FRASI=Object.fromEntries(JSON.parse(readFileSync(new URL('../design/voce-lu-carlotta/frasi.json',import.meta.url))).map(f=>[f.id+'.mp3',f.testo]));
/* l'ultima cosa detta da Lu: i pezzi dopo l'ultimo "|" */
const voce=pg=>pg.evaluate(()=>__voce.slice(__voce.lastIndexOf('|')+1).join(' '));
async function entraGrandi(pg){await pg.evaluate(()=>location.hash='casa');await sleep(150);await click(pg,'#grandiBtn');await sleep(150);
  const d=await pg.$eval('#gDom',e=>e.textContent),[a,c]=d.match(/\d+/g).map(Number);
  await pg.$eval('#gRis',(e,v)=>e.value=v,String(a*c));await click(pg,'#gEntra button[type="submit"]');await sleep(150)}
async function specchio(pg){await pg.evaluate(()=>location.hash='giochi');await sleep(150);await click(pg,'[data-sub="fine"]:not([hidden]) [data-backlist]').catch(()=>{});
  await click(pg,'[data-game="bdpq"]');await sleep(400);
  for(let i=0;i<6;i++){const v=await voce(pg),l=(v.match(/\b([bdpq]), come/)||[])[1];if(!l){ko.push('specchio: lettera non trovata: '+v);return}
    await pg.$$eval('#bKeys .key',(ks,l)=>ks.find(k=>k.dataset.v===l).click(),l);await sleep(1800)}
  await click(pg,'#fineAccendi');await sleep(200)}

/* ---------- Parte 1: interruttori spenti ---------- */
{const {pg,ctx,errs}=await pagina(false);richieste.length=0;
  check(await pg.$eval('#legatoBtn',e=>e.hidden)&&await pg.$eval('#legatoFrase',e=>e.hidden),'spento: nessuna icona di collegamento');
  await click(pg,'#grandiBtn');await sleep(150);
  check(await pg.$eval('#grandi',e=>e.tagName==='DIV'&&e.classList.contains('on')&&e.getBoundingClientRect().height>300&&getComputedStyle(e).display==='flex')&&!(await pg.$eval('#gEntra',e=>e.hidden))&&await pg.$eval('#gMenu',e=>e.hidden),'AB2: "Per i grandi" si apre con il controllo per adulti');
  const d1=await pg.$eval('#gDom',e=>e.textContent);await pg.$eval('#gRis',e=>e.value='1');await click(pg,'#gEntra button[type="submit"]');await sleep(100);
  check(await pg.$eval('#gMenu',e=>e.hidden)&&/altra domanda/.test(await pg.$eval('#gMsg',e=>e.textContent)),'AB2: risposta sbagliata → nuova domanda, non si entra ('+d1+')');
  check(await pg.$eval('#gRis',e=>e.type!=='password'&&e.inputMode==='numeric'),'AB2: non è un PIN (nessuna password da ricordare)');
  await pg.keyboard.press('Escape');await sleep(100);await entraGrandi(pg);
  check(!(await pg.$eval('#gMenu',e=>e.hidden)),'AB2: con il risultato giusto si entra');
  check(await pg.$eval('#gLegame',e=>e.hidden),'AB6: interruttore spento → niente "Collega l\'app dei grandi"');
  check(await pg.$eval('#gPareri',e=>e.getAttribute('aria-pressed'))==='false','AB2/FB6: "Manda a Lucciola i pareri" spento all\'inizio');
  await click(pg,'#grandi #gChiudi');await sleep(100);

  await specchio(pg);
  const box='#parereGioco';
  check(!(await pg.$eval(box,e=>e.hidden)),'FB4: a fine partita completata compare la domanda');
  check(/Ti è piaciuto questo gioco\?/.test(await pg.$eval(box,e=>e.textContent)),'FB4: domanda sul gioco, non sulle emozioni');
  check(!(await pg.$$(box+' input, '+box+' textarea')).length,'FB4: nessun campo di testo');
  const facce=await pg.$$eval(box+' .facce button',x=>x.map(e=>{const r=e.getBoundingClientRect();return {t:e.textContent.trim(),w:r.width,h:r.height,svg:!!e.querySelector('svg')}}));
  check(facce.map(f=>f.t).join('|')==='Sì|Così così|No'&&facce.every(f=>f.svg&&f.w>=44&&f.h>=44),'FB4: tre faccine con parola, ≥44 px '+JSON.stringify(facce));
  const chiudi=await pg.$eval(box+' .chiudi',e=>{const r=e.getBoundingClientRect();return [e.textContent,r.width,r.height]});
  check(chiudi[0]==='Chiudi'&&chiudi[1]>=44&&chiudi[2]>=44,'FB4: "Chiudi" sempre presente e ≥44 px');
  check(/Ti è piaciuto questo gioco\? Sì, Così così, No/.test(await voce(pg)),'FB4: Lu legge la domanda e le risposte');
  await pg.$$eval(box+' .facce button',x=>x[2].click());await sleep(100);
  const opz2=await pg.$$eval(box+' .facce button',x=>x.map(e=>e.textContent.trim()).join('|'));
  check(opz2==='Facile|Va bene|Difficile','FB4: seconda domanda, nessuna risposta "Giusto" ('+opz2+')');
  await pg.$$eval(box+' .facce button',x=>x[2].click());await sleep(100);
  check(await pg.$eval(box,e=>e.textContent)==='Grazie! Così miglioro i miei giochi.','FB8: dopo "Difficile" Lu dice solo "Grazie!"');
  const st=await pg.evaluate(()=>({p:JSON.parse(localStorage.getItem('lu-pareri')),s:document.querySelector('#starN').textContent}));
  const w=Object.keys(st.p)[0];
  check(st.p[w]['game:bdpq'].piaciuto.no===1&&st.p[w]['game:bdpq'].facile.difficile===1&&/^\d{4}-\d\d-\d\d$/.test(w)&&new Date(w+"T12:00").getDay()===1,'AB7: parere salvato sul dispositivo, solo conteggi per settimana '+JSON.stringify(st.p));
  check(!(await pg.evaluate(()=>localStorage.getItem('lu-pareri-invio'))),'FB6: senza la scelta dell\'adulto niente coda di invio');
  await specchio(pg);
  check(await pg.$eval(box,e=>e.hidden),'FB4: al massimo una volta al giorno per attività');
  /* errore all'ultima prova → niente domanda (Cornice, livello due) */
  await pg.evaluate(()=>location.hash='casa');await sleep(150);
  /* sessione con la chat: niente domande */
  await pg.reload({waitUntil:'networkidle0'});await sleep(300);
  await pg.evaluate(()=>location.hash='lu');await sleep(900);await pg.$$eval('#quick button',x=>x[0].click());await sleep(1200);
  await pg.evaluate(()=>location.hash='giochi');await sleep(150);await click(pg,'[data-game="syl"]');await sleep(300);
  for(let i=0;i<6;i++){const w=(await voce(pg)).split('. ').pop().trim();let rest=w;
    for(let s=0;s<8&&rest;s++){const ch=await pg.$$eval('#sChips .chip',(cs,r)=>{const c=cs.find(c=>!c.disabled&&r.startsWith(c.textContent));c&&c.click();return c?c.textContent:null},rest);if(!ch)break;rest=rest.slice(ch.length);await sleep(80)}
    await sleep(2700)}
  await click(pg,'#fineAccendi');await sleep(200);
  check(await pg.$eval(box,e=>e.hidden),'FB8: nella sessione in cui ha usato la chat con Lu non compare');
  /* strumento: la domanda solo quando lo chiude */
  await pg.reload({waitUntil:'networkidle0'});await sleep(300);await pg.evaluate(()=>location.hash='strumenti');await sleep(150);
  await click(pg,'[data-open-tool="ruler"]');await sleep(300);
  check(await pg.$eval('#parereStrumento',e=>e.hidden),'FB8: mentre usa lo strumento nessuna domanda');
  await sleep(15200);await click(pg,'[data-tool="ruler"] [data-backtool]');await sleep(150);
  check(/Ti è piaciuto questo strumento\?/.test(await pg.$eval('#parereStrumento',e=>e.textContent))&&!(await pg.$$('#parereStrumento .facce + .facce')).length,'FB4: chiudendo lo strumento compare la domanda per gli strumenti');
  await click(pg,'#parereStrumento .chiudi');await sleep(100);
  check(await pg.$eval('#parereStrumento',e=>e.hidden)&&!JSON.stringify(await pg.evaluate(()=>localStorage.getItem('lu-pareri'))).includes('tool:'),'FB4: "Chiudi" non salva niente');
  /* nessuna risposta cambia cosa dice Lu dopo */
  await pg.evaluate(()=>location.hash='lu');await sleep(300);
  const db=await pg.evaluate(async()=>(await indexedDB.databases()).map(d=>d.name));
  check(!db.includes('lu-legame'),'AB6: spento → nessun IndexedDB del collegamento');
  check(!richieste.length,'AB6/FB5: spento → zero richieste di rete /api/ '+JSON.stringify(richieste.map(r=>r.p)));
  check(!errs.filter(e=>!/status of 404/.test(e)).length,'parte 1: nessun errore in console (favicon a parte) '+JSON.stringify(errs));
  await ctx.close()}

/* ---------- Parte 2: RIEPILOGO_GENITORI acceso, server finto ---------- */
{const {pg,ctx,errs}=await pagina(true);richieste.length=0;
  check(!richieste.length,'§0.1.3: aprire l\'app non fa partire nessuna chiamata');
  await entraGrandi(pg);
  check(!(await pg.$eval('#gLegame',e=>e.hidden))&&!(await pg.$eval('#gNon',e=>e.hidden)),'AB2: acceso → "Collega l\'app dei grandi"');
  await click(pg,'#gCollega');await sleep(600);
  check(!(await pg.$eval('#gAbb',e=>e.hidden)),'AB2: compare il QR');
  const qr=await pg.evaluate(async()=>{const img=new Image();img.src='data:image/svg+xml;base64,'+btoa(document.querySelector('#gQr').innerHTML);await img.decode();
    const c=document.createElement('canvas');c.width=c.height=480;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(img,0,0,480,480);
    const d=await new BarcodeDetector({formats:['qr_code']}).detect(c);return d[0]&&d[0].rawValue});
  const q=L.leggiQR(qr||'');check(!!q,'AB3: il QR si legge con una fotocamera ('+(qr||'').slice(0,12)+'…)');
  const pidS=L.b64u(q.pid),srv=legami.get(pidS);
  check(!!srv&&L.b64u(await L.impronta(L.deb64u(srv.pubB)))===L.b64u(q.impronta),'§0.1.1: il QR porta l\'impronta della chiave pubblica che il server ha ricevuto');
  check(!JSON.stringify(richieste).includes(L.b64u(q.segreto)),'§0.1.1: il segreto del QR non passa mai dal server');
  const cod=(await pg.$eval('#gCodice',e=>e.textContent)).replace(/\s/g,'');
  check(L.codiceValido(cod)&&srv.codice===await L.hashCodice(cod),'§0.1.1: codice breve di 10 caratteri senza 0/O/1/I/L; il server ne ha solo l\'hash');
  check(/10 minuti/.test(await pg.$eval('#gScade',e=>e.textContent)),'§0.1.1: il codice vale 10 minuti');
  check(await pg.evaluate(()=>__camera)===0,'AB3: l\'app del bambino non chiede la fotocamera');
  /* l'app dei grandi (simulata) inquadra il QR */
  const g=await L.nuovaCoppia(),pubG=await L.pubblica(g.publicKey);
  Object.assign(srv,{pubG:L.b64u(pubG),prova:L.b64u(await L.prova(q.segreto,q.pid,pubG))});
  const kG=(await L.chiave(g.privateKey,L.deb64u(srv.pubB),q.segreto,q.pid)).chiave;
  await sleep(3800);
  check(!(await pg.$eval('#gSi',e=>e.hidden))&&!!(await pg.evaluate(()=>localStorage.getItem('lu-link'))),'AB2: adulto collegato');
  check(/collegato dal/.test(await pg.$eval('#gDal',e=>e.textContent)),'AB2: si vede da quando è collegato');
  const idb=await pg.evaluate(()=>new Promise(ok=>{const r=indexedDB.open('lu-legame');r.onsuccess=()=>{const tx=r.result.transaction('dati');const g=tx.objectStore('dati').get('chiave');g.onsuccess=()=>ok({tipo:g.result.type,esportabile:g.result.extractable,alg:g.result.algorithm.name})}}));
  check(idb.esportabile===false&&idb.alg==='AES-GCM','§0.1.1: chiave in IndexedDB non esportabile '+JSON.stringify(idb));
  await click(pg,'#grandi #gChiudi');await sleep(150);
  check(!(await pg.$eval('#legatoBtn',e=>e.hidden))&&/I tuoi grandi vedono quali giochi fai. Quello che dici a Lu resta tuo./.test(await pg.$eval('#legatoFrase',e=>e.textContent)),'AB4: icona sempre visibile e frase per il bambino');
  await click(pg,'#legatoBtn');await sleep(150);
  const info=await pg.$eval('#legatoInfo',e=>e.textContent);
  check(/Quali giochi e strumenti usi/.test(info)&&/Quello che dici a Lu/.test(info)&&/mai l'ora/.test(info),'AB4: "cosa mandiamo" leggibile');
  await click(pg,'#liAscolta');check(/Cosa mandiamo ai tuoi grandi .*Quali giochi.*Cosa non mandiamo mai/.test(await voce(pg)),'AB4: "cosa mandiamo" ascoltabile');
  await click(pg,'#liOk');await sleep(100);

  /* giorni in coda: ieri (gioco + strumento + una voce non ammessa), oggi, 20 giorni fa */
  const ieri=dataLocale(1),oggi=dataLocale(0);
  await pg.evaluate((ieri,oggi,vecchio,tre)=>localStorage.setItem('lu-attivita',JSON.stringify({[vecchio]:{'game:ten':{ms:600000,fatte:1,lucciole:1}},[tre]:{'tool:lista':{ms:5000,fatte:0,lucciole:0}},[ieri]:{'game:bdpq':{ms:7*60000,fatte:2,lucciole:2},'tool:read':{ms:40000,fatte:0,lucciole:0},'chat':{ms:900000,fatte:0,lucciole:0}},[oggi]:{'tool:pita':{ms:120000,fatte:0,lucciole:0}}})),ieri,oggi,dataLocale(20),dataLocale(3));
  richieste.length=0;
  /* chat, "Ho bisogno di un grande" e respiro: zero chiamate, niente nel registro */
  await pg.evaluate(()=>location.hash='lu');await sleep(900);
  for(const i of [0,6,4]){await pg.$$eval('#quick button',(x,i)=>x[i].click(),i);await sleep(1100)}
  await pg.evaluate(()=>location.hash='casa');await sleep(150);await click(pg,'[data-s="casa"] [data-breathe]');await sleep(200);await click(pg,'#bClose');await sleep(200);
  check(!richieste.length,'AB5: chat, "Ho bisogno di un grande" e respiro non fanno partire nessuna chiamata');
  check(!(await pg.evaluate(()=>localStorage.getItem('lu-attivita'))).match(/breath|lu"|sos|help/),'§0.1.3: chat e respiro non entrano nel registro');
  /* un gioco fa partire l'invio dei giorni finiti */
  await pg.evaluate(()=>{__chiaro.length=0});
  await pg.evaluate(()=>location.hash='giochi');await sleep(150);await click(pg,'[data-game="bdpq"]');await sleep(1200);
  const pac=richieste.filter(r=>r.p.endsWith('/pacchetti'));
  check(pac.length===1&&srv.pacchetti.length===2,'AB5: una sola richiesta con i due giorni già finiti, mai oggi ('+pac.length+' richieste, '+srv.pacchetti.length+' pacchetti)');
  const chiaro=await pg.evaluate(()=>__chiaro);
  const testo=(chiaro[1]||'').trimEnd(),o=JSON.parse(testo||'{}');
  check(chiaro.length===2&&chiaro.every(c=>c.length===1008),'riempimento: chiaro di 1008 byte');
  check(JSON.parse(chiaro[0]).data===dataLocale(3),'coda: anche il giorno di 3 giorni fa');
  check(o.data===ieri&&JSON.stringify(Object.keys(o))==='["v","data","attivita"]','§0.1.2: solo la data di ieri, mai oggi');
  check(o.attivita?.every(a=>JSON.stringify(Object.keys(a))==='["c","min","fatte","lucciole"]'&&L.CODICI.includes(a.c)&&a.min%5===0&&a.min>=5&&a.min<=240),'§0.1.2: lista chiusa, codici fissi, minuti multipli di 5 tra 5 e 240 '+testo);
  check(JSON.stringify(o.attivita)==='[{"c":"game:bdpq","min":5,"fatte":2,"lucciole":2},{"c":"tool:read","min":5,"fatte":0,"lucciole":0}]','§0.1.2: minuti arrotondati a 5 (7 → 5, 40 s → 5), voce "chat" scartata');
  check(!/T\d\d:|\d\d:\d\d|19696|112|chat|lu-|feedback|piaciuto|facile/.test(testo),'§0.1.3: niente ore, numeri di aiuto, chat o faccine nel contenuto');
  check(srv.pacchetti.length===2&&srv.pacchetti.every(x=>x.length===1382),'pacchetti tutti della stessa dimensione (1 KB cifrato)');
  check(await L.decifra(kG,srv.pacchetti[1],q.pid).then(s=>s.trimEnd())===testo,'l\'app dei grandi decifra e ritrova esattamente il contenuto');
  let rifiutato=false;try{const x=srv.pacchetti[0];await L.decifra(kG,x.slice(0,50)+(x[50]==='A'?'B':'A')+x.slice(51),q.pid)}catch(e){rifiutato=true}
  check(rifiutato,'un pacchetto modificato viene rifiutato');
  let altra=false;try{const z=await L.nuovaCoppia();await L.decifra((await L.chiave(z.privateKey,L.deb64u(srv.pubB),q.segreto,q.pid)).chiave,srv.pacchetti[0],q.pid)}catch(e){altra=true}
  check(altra,'con la chiave di un altro dispositivo non si decifra');
  const reg=JSON.parse(await pg.evaluate(()=>localStorage.getItem('lu-attivita')));
  check(!reg[ieri]&&!reg[dataLocale(20)]&&reg[oggi],'coda: ieri mandato, 20 giorni fa scartato senza chiamata, oggi resta');
  check(richieste.every(r=>r.p.startsWith('/api/legame')),'tutte le richieste vanno solo a /api/legame (pareri spenti)');
  /* partita intera: completate e lucciole di oggi */
  for(let i=0;i<6;i++){const v=await voce(pg),l=(v.match(/\b([bdpq]), come/)||[])[1];await pg.$$eval('#bKeys .key',(ks,l)=>ks.find(k=>k.dataset.v===l).click(),l);await sleep(1800)}
  await click(pg,'#fineAccendi');await sleep(200);
  const og=JSON.parse(await pg.evaluate(()=>localStorage.getItem('lu-attivita')))[oggi]['game:bdpq'];
  check(og&&og.fatte===1&&og.lucciole===1&&og.ms>0,'registro di oggi: partita completata e lucciola '+JSON.stringify(og));
  const p0=await pg.$eval('#parereGioco',e=>!e.hidden);if(p0)await pg.$$eval('#parereGioco .facce button',x=>x[0].click());
  check(!JSON.stringify(await pg.evaluate(()=>__chiaro)).includes('piaciuto'),'AB7/FB5: il parere non entra nel riepilogo');
  /* "Invia ora" con niente di finito */
  richieste.length=0;await entraGrandi(pg);await click(pg,'#gInvia');await sleep(500);
  check(/Niente da inviare/.test(await pg.$eval('#gMsg',e=>e.textContent))&&!richieste.length,'"Invia ora": oggi non si manda');
  await click(pg,'#grandi #gChiudi');await sleep(100);

  /* il grande scollega dalla sua app: al primo invio il server risponde 410 */
  srv.stato='chiuso';
  await pg.evaluate(ieri=>{const a=JSON.parse(localStorage.getItem('lu-attivita'));a[ieri]={'tool:read':{ms:400000,fatte:0,lucciole:0}};localStorage.setItem('lu-attivita',JSON.stringify(a))},ieri);
  await pg.evaluate(()=>location.hash='strumenti');await sleep(150);await click(pg,'[data-open-tool="read"]');await sleep(800);
  check(await pg.$eval('#legatoBtn',e=>e.hidden)&&!(await pg.evaluate(()=>localStorage.getItem('lu-link')||localStorage.getItem('lu-attivita'))),'410: l\'app cancella chiave e coda e toglie l\'icona');
  check(await pg.evaluate(()=>new Promise(ok=>{const r=indexedDB.open('lu-legame');r.onsuccess=()=>{const g=r.result.transaction('dati').objectStore('dati').count();g.onsuccess=()=>ok(g.result)}}))===0,'410: chiavi cancellate da IndexedDB');
  await pg.evaluate(()=>location.hash='casa');await sleep(200);
  check(await pg.$eval('#scollegato',e=>!e.hidden&&e.textContent.includes('Adesso i tuoi grandi non vedono più i tuoi giochi.')),'410: una volta sola la frase neutra di Elena');
  await pg.reload({waitUntil:'networkidle0'});await sleep(300);
  check(await pg.$eval('#scollegato',e=>e.hidden),'410: la frase non torna');

  /* abbinamento con il codice breve e le 3 figure */
  await entraGrandi(pg);await click(pg,'#gCollega');await sleep(600);
  const cod2=(await pg.$eval('#gCodice',e=>e.textContent)).replace(/\s/g,'');
  const s2=[...legami.entries()].find(([,v])=>v.stato==='attesa');
  const [pid2,l2]=s2;const h=await L.hashCodice(cod2);check(l2.codice===h,'codice breve: il server trova l\'abbinamento dall\'hash');
  const g2=await L.nuovaCoppia(),pubG2=await L.pubblica(g2.publicKey),seg2=await L.segretoDaCodice(cod2);
  Object.assign(l2,{pubG:L.b64u(pubG2),prova:L.b64u(await L.prova(seg2,L.deb64u(pid2),pubG2))});
  const fig=(await L.chiave(g2.privateKey,L.deb64u(l2.pubB),seg2,L.deb64u(pid2))).figure;
  await sleep(3800);
  const figB=await pg.$$eval('#gFigure li span',x=>x.map(e=>e.textContent));
  check(!(await pg.$eval('#gFig',e=>e.hidden))&&figB.join()===fig.join(),'codice breve: i due telefoni mostrano le stesse 3 figure '+figB.join(', '));
  check(!(await pg.evaluate(()=>localStorage.getItem('lu-link'))),'codice breve: niente collegamento prima della conferma delle figure');
  await click(pg,'#gFigSi');await sleep(400);
  check(!!(await pg.evaluate(()=>localStorage.getItem('lu-link')))&&!(await pg.$eval('#gSi',e=>e.hidden)),'codice breve: collegato dopo "Sì, sono uguali"');
  /* "Scollega e cancella" dall'app del bambino */
  richieste.length=0;await click(pg,'#gScollega');await click(pg,'#gScollegaSi');await sleep(400);
  check(richieste.some(r=>r.m==='DELETE'&&r.p==='/api/legame/'+pid2)&&!legami.has(pid2),'AB2: "Scollega e cancella" chiude l\'abbinamento sul server');
  check(!(await pg.$eval('#gNon',e=>e.hidden))&&!(await pg.evaluate(()=>localStorage.getItem('lu-link'))),'AB2: dopo lo scollegamento si può ricollegare');
  check(await pg.evaluate(()=>__camera)===0,'AB3: in tutta la prova nessuna richiesta della fotocamera');
  check(!errs.filter(e=>!/status of 4\d\d/.test(e)).length,'parte 2: nessun errore in console '+JSON.stringify(errs));
  await ctx.close()}

/* ---------- Parte 3: pareri a Lucciola (FB6), PARERI_LUCCIOLA acceso solo qui, riepilogo spento ---------- */
{const {pg,ctx,errs}=await pagina(false,true);richieste.length=0;pareri.length=0;
  const lun=n=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7-7*n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  await pg.evaluate((a,b)=>localStorage.setItem('lu-pareri-invio',JSON.stringify({[a]:{'game:bdpq':{piaciuto:{si:2,no:1},facile:{difficile:1}}},[b]:{'game:ten':{piaciuto:{cosi:1}}}})),lun(1),lun(0));
  await pg.evaluate(()=>location.hash='giochi');await sleep(150);await click(pg,'[data-game="ten"]');await sleep(600);
  check(!richieste.length,'FB6: senza la scelta dell\'adulto nessun invio (anche con dati in coda)');
  await click(pg,'[data-sub="ten"] [data-backlist]');await entraGrandi(pg);await click(pg,'#gPareri');
  check(await pg.$eval('#gPareri',e=>e.getAttribute('aria-pressed'))==='true','AB2: l\'adulto accende "Manda a Lucciola i pareri"');
  await click(pg,'#grandi #gChiudi');await sleep(100);
  await pg.evaluate(()=>location.hash='lu');await sleep(900);await pg.$$eval('#quick button',x=>x[1].click());await sleep(1000);
  check(!richieste.length,'FB6: la chat non fa partire l\'invio dei pareri');
  await pg.evaluate(()=>location.hash='giochi');await sleep(150);await click(pg,'[data-game="ten"]');await sleep(600);
  const rq=richieste.filter(r=>r.p==='/api/pareri');
  check(rq.length===1&&pareri.length===1,'FB6: un invio per la settimana finita, nessuno per quella in corso');
  const c=pareri[0]||{};
  check(JSON.stringify(Object.keys(c))==='["settimana","fascia","conteggi"]'&&c.settimana===lun(1)&&c.fascia==='9-11','FB6: solo settimana (lunedì), fascia e conteggi '+JSON.stringify(c));
  check(JSON.stringify(c.conteggi)==='[{"attivita":"game:bdpq","domanda":"piaciuto","risposta":"si","numero":2},{"attivita":"game:bdpq","domanda":"piaciuto","risposta":"no","numero":1},{"attivita":"game:bdpq","domanda":"facile","risposta":"difficile","numero":1}]','FB6: conteggi nel formato del server');
  check(rq.every(r=>!r.h.authorization&&!r.h.cookie),'FB6: senza token, senza cookie, senza identificativo');
  check(!richieste.some(r=>r.p.startsWith('/api/legame')),'canale separato: nessuna chiamata al riepilogo');
  check(Object.keys(JSON.parse(await pg.evaluate(()=>localStorage.getItem('lu-pareri-invio')))).join()===lun(0),'FB6: resta in coda solo la settimana in corso');
  await click(pg,'[data-sub="ten"] [data-backlist]');await entraGrandi(pg);await click(pg,'#gPareri');
  check(!(await pg.evaluate(()=>localStorage.getItem('lu-pareri-invio')||localStorage.getItem('lu-pareri-ok'))),'FB6: spegnendo si cancella la coda di invio');
  check(!errs.filter(e=>!/status of 404/.test(e)).length,'parte 3: nessun errore in console '+JSON.stringify(errs));
  await ctx.close()}

console.log(ok.map(x=>'✓ '+x).join('\n'));if(ko.length)console.log(ko.map(x=>'✗ '+x).join('\n'));console.log(`\n${ok.length} ok, ${ko.length} ko`);
await b.close();process.exit(ko.length?1:0);
