/* Prova end-to-end dell'app (LUC-13): giochi, strumenti, fascia A, G5 e G8, con una voce finta che registra cosa dice Lu.
   Voce di Lu (LUC-155): anche gli mp3 di Carlotta sono finti (Audio registra il file); voce() li ritraduce in testo con frasi.json.
   Serve Chrome e puppeteer-core (fuori dal progetto):  npm i --no-save puppeteer-core
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-app.mjs [url dell'app]
   CHROME = percorso di Chrome (default: quello di macOS). */
import puppeteer from 'puppeteer-core';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
const errs=[],esterne=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});
pg.on('response',r=>{if(r.status()>=400)errs.push('HTTP '+r.status()+' '+r.url())});
pg.on('request',r=>{const u=new URL(r.url());if(u.host!==new URL(URL_APP).host&&!u.protocol.startsWith('data'))esterne.push(r.url())});
/* voce finta: registra cosa direbbe Lu. "|" = Lu si ferma (cancel); "mp3:file" = pezzo con la voce di Carlotta; il resto = voce del telefono.
   Ogni pezzo mp3 finto dura 400 ms (window.__dura per cambiarlo), così si può provare il secondo tocco che ferma Lu.
   __rotti: prefissi di mp3 che non si caricano (offline e non in cache): errore come nel browser vero */
/* «Metti le cuffie?» (§14.1, M2) già chiesto: la domanda si prova in prova-strumenti2.mjs */
await pg.evaluateOnNewDocument(()=>{window.__voce=[];window.__mp3=[];localStorage.setItem('lu-cuffie-chieste','true');
  class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
  Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){this.speaking=false;window.__voce.push('|')},getVoices(){return[{lang:'it-IT',localService:true,name:'Alice'}]},speak(u){window.__voce.push(u.text);if(location.hash==='#avventura-prova')window.__tel=[...(window.__tel||[]),u.text];this.speaking=true;setTimeout(()=>{u.onstart&&u.onstart();u.onboundary&&u.onboundary({charIndex:0});setTimeout(()=>{this.speaking=false;u.onend&&u.onend()},300)},10)}}});
  window.__rotti=[];
  window.Audio=class{constructor(src){this.src=src;this.paused=true;const f=src.split('/').pop();window.__voce.push('mp3:'+f);window.__mp3.push(this);
      this.rotto=window.__rotti.some(r=>f.startsWith(r));if(this.rotto)setTimeout(()=>this.onerror&&this.onerror(),5)}
    play(){if(this.rotto)return Promise.reject(new Error('MEDIA_ERR_SRC_NOT_SUPPORTED'));this.paused=false;this.suonato=true;this.rate=this.playbackRate;this.t=setTimeout(()=>{this.paused=true;this.onended&&this.onended()},window.__dura||400);return Promise.resolve()}
    pause(){this.paused=true;clearTimeout(this.t)}}});
const FRASI=Object.fromEntries(JSON.parse(readFileSync(new URL('../design/voce-lu-carlotta/frasi.json',import.meta.url))).map(f=>[f.id+'.mp3',f.testo]));
/* l'ultima cosa detta da Lu: i pezzi mp3 dopo l'ultimo "|" si rimettono insieme */
const ultima=()=>pg.evaluate(()=>{const v=__voce,i=v.lastIndexOf('|');return v.slice(i+1)});
const voce=async()=>{const u=await ultima();return u.map(x=>x.startsWith('mp3:')?FRASI[x.slice(4).split('?')[0]]:x).join(' ')};
const daMp3=async()=>{const u=await ultima();return u.length>0&&u.every(x=>x.startsWith('mp3:'))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const click=async s=>{await pg.$eval(s,e=>e.click())};
/* aspetta che una condizione nella pagina sia vera (al massimo ms); se non arriva non si ferma: lo dice il check che segue */
const aspetta=(fn,ms)=>pg.waitForFunction(fn,{timeout:ms,polling:20}).then(()=>true,()=>false);
await pg.goto(URL_APP,{waitUntil:'networkidle0'});await sleep(400);
check(await pg.$eval('#avvio',e=>e.classList.contains('on')),'primo avvio: si apre la scelta della fascia');
check(!(await pg.evaluate(()=>__voce.filter(x=>x!=='|').length)),'voce di Lu: niente audio che parte da solo prima di un tocco (LUC-155)');
/* primo tocco vero (non e.click()), così il browser sa che c'è stato un gesto */
await pg.click('#avFasce [data-fascia="b"]');await sleep(100);
check(await daMp3()&&await voce()==='Fatto, si comincia!','voce di Lu: dopo il tocco "Fatto, si comincia!" con la voce di Carlotta (mp3)');
await sleep(1400);
check(await pg.evaluate(()=>localStorage.getItem('lu-fascia'))==='"b"','fascia salvata in lu-fascia');
check(!(await pg.$eval('#avvio',e=>e.classList.contains('on'))),'dialogo avvio chiuso');
check(await pg.evaluate(()=>document.activeElement.id)==='greet','dopo la scelta della fascia il focus va al saluto di Lu (LUC-52)');
const testo=await pg.evaluate(()=>document.body.innerText);
check(!/\b(app|home|gioco|strumento|respiro|avvio)\.[a-z_.]+/.test(testo),'nessuna chiave grezza visibile');

/* Specchio: partita intera, con 3 errori sulla prima prova */
await pg.evaluate(()=>location.hash='giochi');await sleep(200);await click('[data-game="bdpq"]');await sleep(300);
check(await daMp3()&&(await ultima()).length===2,'voce di Lu: la consegna è ricomposta con due pezzi mp3 (consegna + suono)');
await click('[data-sub="bdpq"] .riascolta');await sleep(50);
check(await pg.evaluate(()=>{const a=__mp3.slice(-2);return a.every(x=>Math.abs(x.playbackRate-.8/.9)<.01)&&a[0].suonato}),'voce di Lu: Riascolta più piano anche con gli mp3');
check(await pg.$eval('[data-sub="bdpq"] .riascolta',e=>e.textContent==='⏹ Ferma Lu'&&e.getAttribute('aria-label')==='Ferma Lu'),'voce di Lu: mentre Lu parla, Riascolta diventa "⏹ Ferma Lu" (LUC-158)');
await click('[data-sub="bdpq"] .riascolta');await sleep(50);
check(await pg.evaluate(()=>__mp3.every(a=>a.paused)&&__voce.at(-1)==='|')&&await pg.$eval('[data-sub="bdpq"] .riascolta',e=>/Riascolta/.test(e.textContent)),'voce di Lu: un secondo tocco su Riascolta ferma Lu e il pulsante torna com\'era');
await click('[data-sub="bdpq"] .riascolta');await sleep(900);
for(let i=0;i<6;i++){
  const v=await voce(),l=(v.match(/\b([bdpq]), come/)||v.match(/comincia\? (\w)/)||[])[1];
  if(!l){ko.push('specchio: lettera non trovata nella voce: '+v);break}
  if(i===0){for(let e=0;e<3;e++){const sb=await pg.$$eval('#bKeys .key',(ks,l)=>{const k=ks.find(k=>k.dataset.v!==l&&!k.disabled);k&&k.click();return !!k},l);await sleep(150)}
    check(/Guarda: la lettera giusta si accende/.test(await pg.$eval('#bHint',e=>e.textContent)),'specchio: 3° aiuto accende la lettera');
    check(await pg.$$eval('#bKeys .key.show',x=>x.length)===1,'specchio: lettera giusta evidenziata');await sleep(3500);continue}
  await pg.$$eval('#bKeys .key',(ks,l)=>ks.find(k=>k.dataset.v===l).click(),l);await sleep(1800)}
check(!(await pg.$eval('[data-sub="fine"]',e=>e.hidden)),'specchio: dopo 6 prove compare la fine partita');
const prima=await pg.$eval('#starN',e=>+e.textContent);await click('#fineAccendi');await sleep(200);
check(await pg.$eval('#starN',e=>+e.textContent)===prima+1,'specchio: la lucciola si accende a fine partita');
check(await pg.evaluate(()=>JSON.parse(localStorage.getItem('lu-done')).bdpq===true),'missione Specchio fatta');

/* Treno: 6 prove giuste */
await click('[data-sub="fine"] [data-backlist]');await click('[data-game="syl"]');await sleep(300);
for(let i=0;i<6;i++){const w=(await voce()).split('. ').pop().trim();let rest=w;
  for(let s=0;s<8&&rest;s++){const ch=await pg.$$eval('#sChips .chip',(cs,r)=>{const c=cs.find(c=>!c.disabled&&r.startsWith(c.textContent));c&&c.click();return c?c.textContent:null},rest);if(!ch){ko.push('treno: sillaba non trovata per '+w);break}rest=rest.slice(ch.length);await sleep(80)}
  await sleep(2700)}
check(!(await pg.$eval('[data-sub="fine"]',e=>e.hidden)),'treno: fine partita dopo 6 prove');
await click('#fineAccendi');

/* Cornice: livello "due" in fascia B */
await click('[data-sub="fine"] [data-backlist]');await click('[data-game="ten"]');await sleep(400);
for(let i=0;i<6;i++){const n=await pg.$$eval('#tFrames .f',x=>x.length);
  if(i===0){await pg.$$eval('#tFrames .f',x=>x[0].click());check(/^1$/.test(await voce()),'cornice: toccando un pallino Lu conta');}
  const r=await pg.$$eval('#tKeys .key',(ks,n)=>{const k=ks.find(k=>+k.textContent===n);if(!k)return ks.map(k=>k.textContent).join(',');k.click();return 'ok'},n);if(r!=='ok')console.log('cornice',i,n,r);await sleep(2600)}
check(!(await pg.$eval('[data-sub="fine"]',e=>e.hidden)),'cornice: fine partita');await click('#fineAccendi');

/* sfida: seconda partita perfetta di Specchio → proposta */
await click('[data-sub="fine"] [data-backlist]');await click('[data-game="bdpq"]');await sleep(300);
for(let i=0;i<6;i++){const v=await voce(),l=(v.match(/\b([bdpq]), come/)||[])[1];await pg.$$eval('#bKeys .key',(ks,l)=>ks.find(k=>k.dataset.v===l).click(),l);await sleep(1800)}
check(!(await pg.$eval('#sfida',e=>e.hidden)),'sfida: proposta dopo 2 partite con almeno 5 su 6');

/* Respiro: "Mi sento meglio" non dà lucciole */
await pg.evaluate(()=>location.hash='casa');await sleep(200);const s0=await pg.$eval('#starN',e=>+e.textContent);
await click('[data-s="casa"] [data-breathe]');await sleep(200);check(await pg.$eval('#breath',e=>e.classList.contains('on')),'respiro aperto');
await click('#bClose');await sleep(100);check(await pg.$eval('#starN',e=>+e.textContent)===s0,'respiro: nessuna lucciola per "Mi sento meglio"');

/* offline, mp3 non in cache: Lu non resta muta, la frase passa alla voce del telefono (LUC-158) */
await pg.evaluate(()=>{__rotti=['gioco.ten.'];location.hash='giochi'});await sleep(200);await click('[data-game="ten"]');await sleep(300);
check(!(await daMp3())&&(await voce()).length>10&&(await ultima()).some(x=>x.startsWith('mp3:gioco.ten.')),'voce di Lu: se l\'mp3 della consegna non si carica, Lu la dice con la voce del telefono');
await pg.evaluate(()=>{__rotti=['gioco.bdpq.suono.','parola.'];location.hash='giochi'});await sleep(200);await click('[data-game="bdpq"]');await sleep(700);
check(await pg.evaluate(()=>{const v=__voce.slice(__voce.lastIndexOf('|')+1);return v.length===3&&/^mp3:gioco\.bdpq\.consegna/.test(v[0])&&/^mp3:(gioco\.bdpq\.suono|parola)\./.test(v[1])&&!v[2].startsWith('mp3:')&&v[2].length>0}),'voce di Lu: se si rompe un pezzo a metà frase, il resto lo dice la voce del telefono');
await pg.evaluate(()=>{__rotti=[];location.hash='casa'});await sleep(200);

/* dialoghi: chiuderli ferma Lu (WCAG 1.4.2); "Cambia età" parla da sola dopo 300 ms */
await click('#fAge');await sleep(400);check(await daMp3(),'cambia età: Lu legge l\'avviso');
await pg.keyboard.press('Escape');await sleep(50);
check(await pg.evaluate(()=>__mp3.every(a=>a.paused)&&__voce.at(-1)==='|'),'voce di Lu: Esc chiude il dialogo e ferma Lu (LUC-158)');
/* app in background: Lu si ferma */
await click('[data-say="#greet"]');await sleep(50);
check(await pg.$eval('[data-say="#greet"]',e=>e.getAttribute('aria-label')==='Ferma Lu'&&e.querySelector('use').getAttribute('href')==='#stopv'),'voce di Lu: mentre Lu parla, il 🔊 del saluto si chiama "Ferma Lu" con l\'icona ⏹');
await pg.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden});await sleep(50);
check(await pg.evaluate(()=>__mp3.every(a=>a.paused)&&__voce.at(-1)==='|')&&await pg.$eval('[data-say="#greet"]',e=>e.getAttribute('aria-label')!=='Ferma Lu'),'voce di Lu: se l\'app va in background Lu si ferma');

/* chat: il 🔊 legge la risposta di Lu con la voce di Carlotta, un secondo tocco la ferma */
await pg.evaluate(()=>location.hash='lu');await sleep(1500);
const ascoltaAria=await pg.$eval('#msgs .spk',e=>e.getAttribute('aria-label'));
await click('#msgs .spk');await sleep(50);
check(await daMp3()&&/Ciao! Sono qui/.test(await voce()),'chat: 🔊 legge la risposta di Lu con la voce di Carlotta');
check(await pg.$eval('#msgs .spk',e=>e.getAttribute('aria-label')==='Ferma Lu'),'chat: mentre Lu parla il 🔊 si chiama "Ferma Lu"');
await click('#msgs .spk');await sleep(50);
check(await pg.evaluate(()=>__mp3.every(a=>a.paused)&&__voce.at(-1)==='|')&&await pg.$eval('#msgs .spk',(e,a)=>e.getAttribute('aria-label')===a,ascoltaAria),'chat: un secondo tocco su 🔊 ferma Lu e il pulsante torna "Ascolta"');

/* LUC-208: toccando un pulsante della chat Lu legge subito la risposta da sola, con la voce di Carlotta */
const rapido=async re=>{const x=await pg.$$('#quick button');for(const h of x)if(re.test(await h.evaluate(e=>e.textContent))){await h.click();return}throw new Error('manca '+re)};
const nVoce=()=>pg.evaluate(()=>__voce.length);
await rapido(/tabellin/i);await sleep(50);
check(await daMp3()&&await voce()===FRASI['chat.tabelline.mp3'],'chat: dopo il tocco di "Le tabelline!" Lu legge da sola la risposta con la voce di Carlotta (LUC-208)');
await rapido(/legg/i);await sleep(50);
check(await daMp3()&&await voce()===FRASI['chat.leggere.mp3']&&await pg.evaluate(()=>__mp3.filter(a=>a.src.includes('chat.tabelline')).every(a=>a.paused)),'chat: una risposta nuova ferma quella di prima (LUC-208)');
await sleep(1000);
/* risposta lunga: quando compare, il suo 🔊 è "Ferma Lu" e un tocco la ferma */
await pg.evaluate(()=>window.__dura=3000);
await rapido(/tabellin/i);await sleep(900);
check(await pg.$eval('#msgs .luMsg:last-child .spk',e=>e.getAttribute('aria-label')==='Ferma Lu'),'chat: mentre Lu legge da sola, il 🔊 della risposta si chiama "Ferma Lu" (LUC-208)');
await click('#msgs .luMsg:last-child .spk');await sleep(50);
check(await pg.evaluate(()=>__mp3.every(a=>a.paused)&&__voce.at(-1)==='|')&&await pg.$eval('#msgs .luMsg:last-child .spk',(e,a)=>e.getAttribute('aria-label')===a,ascoltaAria),'chat: un tocco su "Ferma Lu" ferma la lettura automatica (LUC-208)');
await rapido(/tabellin/i);await sleep(100);await pg.evaluate(()=>location.hash='casa');await sleep(900);
check(await pg.evaluate(()=>__mp3.every(a=>a.paused)),'chat: cambiando schermata Lu smette di leggere (LUC-208)');
await pg.evaluate(()=>{window.__dura=0;location.hash='lu'});await sleep(1000);
/* interruttore "Lu legge le risposte" (Lettere comode): spento, niente audio dopo il tocco; il 🔊 funziona sempre */
await click('#aaBtn');await sleep(100);
check(await pg.$eval('#fLegge',e=>e.getAttribute('aria-pressed'))==='true','lettere comode: "Lu legge le risposte" acceso di default (LUC-208)');
await click('#fLegge');
check(await pg.$eval('#fLegge',e=>e.getAttribute('aria-pressed'))==='false'&&await pg.evaluate(()=>localStorage.getItem('lu-legge'))==='false','lettere comode: "Lu legge le risposte" si spegne e resta salvato sul dispositivo (LUC-208)');
await click('#sheetClose');await sleep(100);
let n0=await nVoce();await rapido(/tabellin/i);await sleep(1000);
check(await pg.evaluate(n=>__voce.slice(n).every(x=>x==='|'),n0),'chat: con "Lu legge le risposte" spento, dopo il tocco nessun audio (LUC-208)');
await click('#msgs .luMsg:last-child .spk');await sleep(50);
check(await daMp3()&&await voce()===FRASI['chat.tabelline.mp3'],'chat: con l\'interruttore spento il 🔊 legge comunque la risposta (LUC-208)');
await sleep(500);await click('#aaBtn');await sleep(100);await click('#fLegge');await click('#sheetClose');await sleep(100);
/* Respira con Lu e Casa: Lu parla dopo il tocco (LUC-208) */
await pg.evaluate(()=>location.hash='casa');await sleep(200);
await pg.click('.scr.on [data-breathe]');await sleep(50);
check(/Segui la luce/.test(await voce()),'respira con Lu: dopo il tocco Lu spiega a voce (LUC-208)');
check(await pg.$eval('#bVoce',e=>{const r=e.getBoundingClientRect();return e.getAttribute('aria-label')==='Ferma Lu'&&r.width>=44&&r.height>=44}),'respira con Lu: mentre Lu accompagna c\'è "Ferma Lu" (≥44px) dentro l\'esercizio (LUC-248)');
await click('#bVoce');n0=await nVoce();await sleep(8600);
check(await pg.evaluate(n=>__voce.slice(n).every(x=>x==='|')&&__mp3.every(a=>a.paused),n0)&&await pg.$eval('#bVoce',e=>e.getAttribute('aria-label')!=='Ferma Lu')&&await pg.$eval('#breath',e=>e.classList.contains('on')),'respira con Lu: dopo "Ferma Lu" due cicli senza voce, l\'esercizio continua (LUC-248)');
await click('#bVoce');await sleep(50);
check(/Inspira|Espira/.test(await voce())&&await pg.$eval('#bVoce',e=>e.getAttribute('aria-label')==='Ferma Lu'),'respira con Lu: toccato di nuovo, Lu riprende a dire Inspira/Espira (LUC-248)');
await click('#bEsci');await sleep(50);
await pg.evaluate(()=>location.hash='lu');await sleep(200);
await pg.click('.tabs a[href="#casa"]');await sleep(100);
check(await daMp3()&&await voce()===await pg.$eval('#greet',e=>e.textContent)&&await pg.$eval('[data-say="#greet"]',e=>e.getAttribute('aria-label')==='Ferma Lu'),'casa: toccando la scheda Lu dice il saluto e il suo 🔊 è "Ferma Lu" (LUC-208)');
/* il saluto ha più pezzi mp3: si aspetta l'evento (il 🔊 della missione diventa "Ferma Lu"), non un tempo fisso (LUC-217) */
await aspetta(()=>document.querySelector('#missAscolta').getAttribute('aria-label')==='Ferma Lu',5000);
check(/Missione di oggi/.test(await voce())&&await pg.$eval('#missAscolta',e=>e.getAttribute('aria-label')==='Ferma Lu'),'casa: dopo il saluto Lu dice la missione e il 🔊 della missione è "Ferma Lu" (LUC-208)');
/* prima del tocco la missione deve essere finita, se no il tocco la ferma invece di leggerla */
await aspetta(()=>document.querySelector('#missAscolta').getAttribute('aria-label')!=='Ferma Lu',10000);
await click('#missAscolta');await sleep(50);
check(/Missione di oggi/.test(await voce())&&await pg.$eval('#missAscolta',e=>e.getAttribute('aria-label')==='Ferma Lu'),'casa: il 🔊 della missione la legge e diventa "Ferma Lu" (LUC-208)');
await click('#missAscolta');await sleep(500);

/* Strumenti */
await pg.evaluate(()=>location.hash='strumenti');await sleep(200);
await click('[data-open-tool="read"]');
/* Leggi per me: il testo del bambino resta sulla voce del telefono, anche se è uguale a una frase registrata */
await pg.$eval('#rText',e=>e.value='Fatto, si comincia!');await click('#rGo');await sleep(20);
check(!(await daMp3())&&await voce()==='Fatto, si comincia!','leggi: il testo del bambino usa la voce del telefono, mai gli mp3');
await click('#rStop');await sleep(20);check(await pg.evaluate(()=>__voce.at(-1)==='|'),'leggi: Ferma ferma la voce');
await click('#rGo');await sleep(20);
check(!(await pg.$eval('#rStop',e=>e.hidden)),'leggi: compare Ferma');await sleep(150);
check(await pg.$$eval('#rRate [aria-pressed="true"]',x=>x[0]?.dataset.v)==='0.85','leggi: parte da Normale');
await pg.$eval('#rText',e=>e.value='');await click('#rGo');check(/Prima scrivi/.test(await pg.$eval('#rMsg',e=>e.textContent)),'leggi: messaggio testo vuoto');
await pg.$eval('#rText',e=>e.value='Una riga di prova.\nSeconda riga.\nTerza riga.');await click('#rRuler');await sleep(200);
check(/Seconda riga/.test(await pg.$eval('#ruleTxt',e=>e.textContent)),'righello: usa il testo di Leggi per me');
const t0=await pg.$eval('#band',e=>e.style.top);await pg.focus('#ruler');await pg.keyboard.press('ArrowDown');await sleep(50);
check(await pg.$eval('#band',e=>e.style.top)!==t0,'righello: si muove con la freccia giù');
await pg.$eval('#rHeight',e=>{e.value=2;e.dispatchEvent(new Event('input'))});check(JSON.parse(await pg.evaluate(()=>localStorage.getItem('lu-righello'))).h===2,'righello: altezza salvata');
await click('#rShade');check(await pg.$eval('#ruler',e=>e.classList.contains('dark')),'righello: scurisci');
await click('#ruler ~ .row2 ~ .card #rColor [data-v="menta"]').catch(()=>click('#rColor [data-v="menta"]'));
await click('[data-tool="ruler"] [data-backtool]');await click('[data-open-tool="pita"]');
await click('#grid10 .h.row[data-r="3"]');await click('#grid10 .h.col[data-c="4"]');
check(await pg.$eval('#pRes',e=>e.textContent)==='3 × 4 = 12','pitagorica: due tocchi 3 e 4');
check(await pg.$$eval('#grid10 button.hl',x=>x.length)===6,'pitagorica: riga e colonna illuminate');
await click('#grid10 button[data-r="4"][data-c="3"]:not(.h)');check(/uguale/.test(await pg.$eval('#pTrick',e=>e.textContent)),'pitagorica: aiuto commutativo');
check(await pg.$eval('#grid10 button[data-r="3"][data-c="4"]:not(.h)',e=>e.getAttribute('aria-label'))==='3 per 4 fa 12','pitagorica: nome accessibile con il risultato');
/* La mia lista è diventata l'Agenda (LUC-236): le prove sono in tools/prova-strumenti.mjs */
await click('[data-tool="pita"] [data-backtool]');await click('[data-open-tool="lista"]');await sleep(50);
check(!!(await pg.$('[data-tool="lista"] .agTesta')),'agenda: si apre dalla pagina Strumenti');
/* LUC-236: Lettere comode non è più nella lista degli strumenti, resta nel pulsante Aa */
await click('[data-tool="lista"] [data-backtool]');check(!(await pg.$('[data-open-tool="font"]')),'lettere comode: fuori dalla lista degli strumenti');await click('#aaBtn');await sleep(100);
await pg.$eval('#fSize',e=>{e.value=28;e.dispatchEvent(new Event('input'))});await pg.$eval('#fLine',e=>{e.value=2;e.dispatchEvent(new Event('input'))});await click('#fFam [data-v="atk"]');await click('#fCalm');
await pg.reload({waitUntil:'networkidle0'});await sleep(300);
const st=await pg.evaluate(()=>({fs:getComputedStyle(document.documentElement).getPropertyValue('--fs'),lh:getComputedStyle(document.body).lineHeight,fam:getComputedStyle(document.body).fontFamily,calmo:document.documentElement.classList.contains('calmo')}));
check(st.fs.trim()==='28px'&&st.fam.includes('Atkinson')&&st.calmo&&parseFloat(st.lh)===56,'lettere comode: salvate e valgono per tutta l\'app '+JSON.stringify(st));

/* tocchi da almeno 44 px su tasti e strumenti */
await pg.evaluate(()=>location.hash='strumenti');await sleep(100);
const piccoli=await pg.$$eval('.scr.on button, .tabs a',x=>x.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim().slice(0,20),Math.round(r.width),Math.round(r.height)]}).filter(([,w,h])=>w<44||h<44));
check(!piccoli.length,'tocchi ≥44px nella lista strumenti '+JSON.stringify(piccoli));

/* fascia A */
await pg.evaluate(()=>{localStorage.setItem('lu-fascia','"a"');localStorage.removeItem('lu-font')});await pg.reload({waitUntil:'networkidle0'});await sleep(300);
await pg.evaluate(()=>location.hash='strumenti');await sleep(100);
check(!(await pg.$('[data-open-tool="pita"]')),'fascia A: la tavola non c\'è, nemmeno nascosta (SC2, TP1)');
check(await pg.$eval('.phone',e=>getComputedStyle(e).textTransform)==='uppercase','fascia A: stampato maiuscolo');
await pg.evaluate(()=>location.hash='giochi');await sleep(100);await click('[data-game="bdpq"]');await sleep(300);
check(await pg.$$eval('[data-sub="bdpq"] .prog i',x=>x.length)===5,'fascia A: partita da 5 prove');
check(await pg.$eval('#bigL',e=>getComputedStyle(e).textTransform)==='none','fascia A: lettere di Specchio minuscole');
check(await pg.$$eval('#bKeys .key',x=>x.length)===2,'fascia A livello 1: solo b e d');

/* service worker (solo nella PWA, anche su localhost): voce in cache, Range dalla cache e dalla rete (LUC-158) */
if(await pg.evaluate(()=>!!document.querySelector('link[rel="manifest"]'))){
  const nV=new Set(Object.values(JSON.parse(readFileSync(new URL('../web/app/voce/indice.json',import.meta.url))))).size;
  const sw=await pg.evaluate(async n=>{await navigator.serviceWorker.ready;for(let i=0;i<120;i++){const c=await caches.open('lucciola-voce-1');if((await c.keys()).length>=n+1)break;await new Promise(r=>setTimeout(r,250))}
    const c=await caches.open('lucciola-voce-1'),k=(await c.keys()).map(r=>r.url),idx=await (await fetch('voce/indice.json')).json(),f=new URL('voce/'+idx['1'],location).href,intero=(await (await c.match(f)).arrayBuffer()).byteLength;
    const g=async r=>{const x=await fetch(f,{headers:{Range:r}});return [x.status,x.headers.get('content-range'),(await x.arrayBuffer()).byteLength]};
    const coda=await g('bytes=-100'),fuori=await g('bytes='+intero+'-');
    await c.delete(f);const rete=await g('bytes=0-1'),diNuovo=!!(await c.match(f));
    return {n:k.length,tutti:k.every(u=>/\?v=[0-9a-f]{8}$|indice\.json$/.test(u)),intero,coda,fuori,rete,diNuovo}},nV);
  check(sw.n===nV+1&&sw.tutti,'service worker: '+sw.n+' file nella cache della voce, mp3 con l\'impronta ?v=');
  check(sw.coda[0]===206&&sw.coda[1]===`bytes ${sw.intero-100}-${sw.intero-1}/${sw.intero}`&&sw.coda[2]===100,'service worker: "bytes=-100" dà gli ultimi 100 byte '+sw.coda);
  check(sw.fuori[0]===416,'service worker: un pezzo fuori dal file dà 416 '+sw.fuori);
  check(sw.rete[0]===206&&sw.rete[2]===2&&sw.diNuovo,'service worker: un mp3 chiesto a pezzi e non in cache si scarica e resta in cache per l\'offline');
  await pg.setBypassServiceWorker(true)}

/* LUC-245: nella Squadra Scintilla (#avventura-prova) parla solo Carlotta, speechSynthesis non parte mai.
   Un giro su tutto quello che Lu dice: apertura, "Non ora", nomi/mantelli/simboli, benvenuto, mappa, introduzione, consegne, 3 aiuti, Leggi per me, Mi fa paura, Respira */
await pg.evaluate(()=>{localStorage.removeItem('lu-avventura');location.hash='avventura-prova'});await sleep(200);
for(const s of ['[data-say="#avvApertura"]','#avvNonOra','#avvCrea','#avvNomiAscolta'])if(await pg.$(s)){await click(s);await sleep(80)}
for(const sel of ['#avvNomi button','#avvMantelli button','#avvSimboli button'])for(const h of await pg.$$(sel)){await h.evaluate(e=>e.click());await sleep(20)}
await click('#avvPronto');await sleep(100);await click('[data-say="#avvMappaVoce"]');await sleep(80);
await click('#avvMappa [data-tappa="3"]');await sleep(100);await click('#avvIntroAscolta');await sleep(80);await click('#avvVia');await sleep(150);
for(let i=0;i<3;i++){await pg.evaluate(()=>{const v=document.querySelector('#avvTitolo .vuoto:not(.pieno)')&&[...document.querySelectorAll('#avvPezzi .chip:not(:disabled)')];if(!v)return;
  const giusto=document.querySelector('#avvTitolo').textContent;v.find(c=>!c.classList.contains('show'))?.click()});await sleep(120)}
await aspetta(()=>document.querySelector('#avvTitolo .vuoto:not(.pieno)'),8000);await click('#avvLeggi');await sleep(80);
await click('#avvPaura');await sleep(80);await click('#avvPauraBox [data-breathe]');await sleep(150);await click('#bClose');await sleep(50);
const telAvv=await pg.evaluate(()=>window.__tel||[]),giro=await pg.evaluate(()=>__voce.filter(x=>x.startsWith('mp3:')).length);
check(!telAvv.length&&giro>40,'Squadra Scintilla: nessuna frase con la voce del telefono (speechSynthesis), solo Carlotta (LUC-245) '+JSON.stringify(telAvv));
await pg.evaluate(()=>{location.hash='casa'});await sleep(100);
/* G8: cambio una frase nel file dei testi e la vedo nell'app senza toccare HTML o JS */
await pg.setRequestInterception(true);
pg.on('request',r=>{if(r.url().endsWith('/testi/app.it.json')){fetch(r.url()).then(x=>x.json()).then(j=>{j['home.missione.titolo']='PROVA G8: frase cambiata';j['home.saluto.fatto']='PROVA G8 anche nel JS';r.respond({status:200,contentType:'application/json',body:JSON.stringify(j)})})}else r.continue()});
await pg.evaluate(()=>location.hash='casa');await pg.reload({waitUntil:'networkidle0'});await sleep(300);
check(/PROVA G8/i.test(await pg.$eval('.mission h2',e=>e.textContent))&&/PROVA G8 anche/i.test(await pg.$eval('#greet',e=>e.textContent)),'G8: le frasi cambiate nel file compaiono nell\'app (HTML e JS)');
await pg.setRequestInterception(false);

/* senza rete */
await pg.setOfflineMode(true);await pg.evaluate(()=>dispatchEvent(new Event('offline')));await sleep(50);
check(!(await pg.$eval('#offline',e=>e.hidden)),'senza rete: compare l\'avviso');await pg.setOfflineMode(false);

check(!esterne.length,'nessuna richiesta fuori dal sito (G5) '+esterne.join(' '));
/* voce di Lu: ogni frase dell'indice ha il suo mp3, mobile/ è allineata e nell'app non c'è traccia di ElevenLabs */
const IDX=JSON.parse(readFileSync(new URL('../web/app/voce/indice.json',import.meta.url))),mp3=new Set(readdirSync(new URL('../web/app/voce/',import.meta.url)));
check(Object.values(IDX).every(f=>mp3.has(f.split('?')[0]))&&Object.keys(IDX).length===Object.keys(FRASI).length,'voce di Lu: '+Object.keys(IDX).length+' frasi, tutte con il loro mp3');
/* se un mp3 si rigenera cambia l'impronta, e chi ha l'app non sente più la frase vecchia dalla cache (LUC-158) */
const sha=f=>createHash('sha1').update(readFileSync(new URL('../web/app/voce/'+f,import.meta.url))).digest('hex').slice(0,8);
check(Object.values(IDX).every(f=>{const [n,v]=f.split('?v=');return v===sha(n)}),'voce di Lu: nell\'indice ogni mp3 ha l\'impronta del suo contenuto');
check(readdirSync(new URL('../mobile/voce/',import.meta.url)).length===mp3.size,'voce di Lu: mp3 copiati anche in mobile/voce/');
check(['app.html','web/app/index.html','web/app/sw.js','mobile/index.html','mobile/sw.js'].every(f=>!/api\.elevenlabs|elevenlabs\.io|xi-api-key|sk_[0-9a-f]{20}/i.test(readFileSync(new URL('../'+f,import.meta.url),'utf8'))),'voce di Lu: l\'app non contatta ElevenLabs e non contiene chiavi');
/* la 416 è quella chiesta apposta al service worker (pezzo fuori dal file) */
const solo404favicon=errs.filter(x=>/^HTTP/.test(x)&&!/^HTTP 416 .*\/voce\//.test(x)).every(x=>/favicon/.test(x));const errori=errs.filter(e=>!(/favicon/.test(e)||(solo404favicon&&/status of 404/.test(e))||/^HTTP 416 .*\/voce\//.test(e)||/status of 416/.test(e)));check(!errori.length,'nessun errore in console '+JSON.stringify(errori));
console.log(ok.map(x=>'✓ '+x).join('\n'));if(ko.length)console.log(ko.map(x=>'✗ '+x).join('\n'));console.log(`\n${ok.length} ok, ${ko.length} ko`);
await b.close();process.exit(ko.length?1:0);
