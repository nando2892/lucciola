/* Prova degli strumenti v2 di Luca (LUC-237, spec-strumenti-v2): per ora Tavola pitagorica §14.2 (TP2-TP4).
   Serve Chrome e puppeteer-core, come tools/prova-app.mjs.
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-strumenti2.mjs [url dell'app] */
import puppeteer from 'puppeteer-core';
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
/* voce finta, come in prova-app.mjs; fascia B già scelta */
await pg.evaluateOnNewDocument(()=>{window.__voce=[];localStorage.setItem('lu-fascia','"b"');
  class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
  Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){window.__voce.push('|')},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push(u.text);setTimeout(()=>u.onend&&u.onend(),30)}}});
  window.Audio=class{constructor(src){window.__voce.push('mp3:'+src.split('/').pop().split('?')[0])}play(){setTimeout(()=>this.onended&&this.onended(),30);return Promise.resolve()}pause(){}}});
await pg.goto(URL_APP+'#strumenti',{waitUntil:'networkidle0'});await pg.mouse.click(5,5);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const click=s=>pg.$eval(s,e=>e.click());
const ultima=()=>pg.evaluate(()=>__voce.filter(x=>x!=='|').slice(-1)[0]||'');
const cas=(r,c)=>`#grid10 button[data-r="${r}"][data-c="${c}"]:not(.h)`;
const testo=s=>pg.$eval(s,e=>e.textContent);

/* ---- Tavola pitagorica §14.2 ---- */
await click('[data-open-tool="pita"]');await sleep(50);
check(await testo(cas(3,4))==='12'&&await pg.$eval('#pNascondi',e=>e.getAttribute('aria-pressed'))==='false','Tavola: all\'apertura i risultati si vedono');
await click('#pNascondi');await sleep(60);
check(/Pensa il risultato.*guardalo pure/.test(await ultima()),'TP1 di Elena: Lu dice che guardare va bene');
check(await pg.$$eval('#grid10 button:not(.h)',x=>x.every(e=>e.textContent==='')),'nascosti: tutte le caselle vuote, senza punto di domanda');
check(await pg.$eval(cas(3,4),e=>e.getAttribute('aria-label'))==='3 per 4?','nascosta: il lettore di schermo sente la domanda, non il risultato');
await click(cas(3,4));await sleep(60);
check(await ultima()==='3 per 4?'&&await testo(cas(3,4))===''&&await pg.$eval(cas(3,4),e=>e.classList.contains('pick')),'TP2: primo tocco, riga e colonna accese e Lu dice solo la domanda');
check(!/12/.test(await testo('#pRes')),'TP2: il risultato non compare al primo tocco');
await click(cas(3,4));await sleep(60);
check(await testo(cas(3,4))==='12'&&/3 per 4 fa 12|pita\.3x4\.mp3/.test(await ultima()),'TP2: secondo tocco, il risultato si scopre e Lu lo dice');
await click(cas(5,5));await sleep(30);await click(cas(6,2));await sleep(30);await click(cas(6,2));await sleep(30);
check(await testo(cas(5,5))===''&&await testo(cas(3,4))==='12','una casella toccata una volta sola resta coperta; quella scoperta resta scoperta');
await click('#pCopri');await sleep(30);
check(await testo(cas(3,4))==='','«Copri di nuovo» copre anche le caselle scoperte');
await click('#grid10 .h.row[data-r="7"]');await sleep(30);
const righe=await pg.$$eval('#grid10 button:not(.h)',x=>x.map(e=>[+e.dataset.r,e.textContent]));
check(righe.filter(([r])=>r===7).every(([,v])=>v==='')&&righe.filter(([r])=>r!==7).every(([r,v])=>v!==''),'TP3: con il 7 in testa si nasconde solo la tabellina del 7');
check(await pg.$eval('#grid10 .h.row[data-r="7"]',e=>e.getAttribute('aria-pressed')==='true'&&e.classList.contains('riga')),'TP3: la riga scelta è segnata (aria-pressed e contorno)');
await click(cas(2,3));await sleep(40);
check(/2 per 3 fa 6|pita\.2x3\.mp3/.test(await ultima()),'fuori dalla riga scelta la Tavola funziona come sempre');
const testoTutto=await pg.$eval('[data-tool="pita"]',e=>e.textContent);
check(!/giust|sbagli|punt|second|\d+ su \d+|scopert[ea] \d/i.test(testoTutto),'TP4: nessun conteggio, tempo o giusto/sbagliato');
await click('[data-tool="pita"] [data-backtool]');await sleep(30);await click('[data-open-tool="pita"]');await sleep(30);
check(await testo(cas(7,3))==='21'&&await pg.$eval('#pNascondi',e=>e.getAttribute('aria-pressed'))==='false'&&await pg.$eval('#pCopri',e=>e.hidden),'TP4: riaprendo lo strumento i risultati si vedono di nuovo');
check(!(await pg.evaluate(()=>Object.keys(localStorage).filter(k=>/pita|nascost|scopert/.test(k)))).length,'Tavola: niente si salva');
await click(cas(4,6));await sleep(40);
check(/4 per 6 fa 24|pita\.4x6\.mp3/.test(await ultima()),'Tavola: tocco diretto sulla casella come prima');

check(!errs.length,'nessun errore '+JSON.stringify(errs));
await b.close();
for(const m of ok)console.log('✓',m);for(const m of ko)console.log('✗',m);console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
