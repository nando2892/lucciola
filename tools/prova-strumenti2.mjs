/* Prova degli strumenti v2 di Luca (LUC-237, spec-strumenti-v2): Tocca e ascolta e modo silenzioso §14.1 (TA1-TA6), Tavola pitagorica §14.2 (TP1-TP4).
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

/* ---- Tocca e ascolta e modo silenzioso §14.1 ---- */
const voci=()=>pg.evaluate(()=>__voce.filter(x=>x!=='|').length);
const aria=s=>pg.$eval(s,e=>e.getAttribute('aria-label'));
check(await pg.$eval('#voceBtn',e=>!e.hidden)&&await aria('#voceBtn')==='Voce accesa'&&await pg.$eval('#voceBtn use',e=>e.getAttribute('href'))==='#ico-ascolta','TA3: pulsante Voce nella barra in alto, «Voce accesa», icona ascolta');
check(await pg.$$eval('[data-tool="list"] [data-open-tool]',x=>x.length>0&&x.every(b=>{const w=b.parentElement.querySelector('.ascoltaBtn');return w&&w.querySelector('use').getAttribute('href')==='#ico-ascolta'&&/^Ascolta: /.test(w.getAttribute('aria-label'))})),'TA2: ogni tessera ha accanto «ascolta» (icona a linea, niente emoji)');
let n0=await voci();await click('[data-open-tool="read"]+.ascoltaBtn');await sleep(60);
check(await pg.$eval('.cuffieBox',e=>!e.hidden)&&await voci()===n0&&/cuffie/.test(await testo('#cuffieTesto')),'TA5: alla prima voce Lu chiede «Metti le cuffie?» e intanto non parla');
check(await pg.evaluate(()=>document.activeElement.id)==='cuffieOk','M2: il fuoco va su «Ok»');
await click('#cuffieOk');await sleep(60);
check(await pg.$eval('.cuffieBox',e=>e.hidden)&&/Lu legge ad alta voce/.test(await ultima()),'TA5: con «Ok» Lu dice la frase della tessera');
await sleep(60);await click('[data-open-tool="ruler"]+.ascoltaBtn');await sleep(60);
check(await pg.$eval('.cuffieBox',e=>e.hidden)&&await ultima()!==''&&!/cuffie/.test(await ultima()),'TA5: la domanda delle cuffie compare una volta sola');
await click('[data-open-tool="pita"]');await sleep(50);
await click('[data-tool="pita"] .cosaFa');await sleep(40);
check(/Tocca due numeri/.test(await ultima()),'TA2: «Cosa fa» nello strumento, Lu dice a cosa serve');
await sleep(60);await pg.$eval('#pStep',e=>e.click());
check(await pg.$eval('#pStep',e=>e.classList.contains('ascoltato'))&&await ultima()==='Tocca un numero a sinistra.','TA1: tocco su un testo, Lu lo legge e il pezzo si accende');
await sleep(80);
check(!(await pg.$eval('#pStep',e=>e.classList.contains('ascoltato'))),'TA1: quando Lu tace il pezzo si spegne');
await pg.$eval('#pStep',e=>{const x=document.createElement('span');x.id='provaNum';x.textContent='12 500';e.after(x)});
await click('#provaNum');await sleep(40);
check(await ultima()==='dodicimilacinquecento','TA1: un numero sullo schermo si legge in parole (§6.4)');
await pg.$eval('#provaNum',e=>e.remove());
await click(cas(3,4));await sleep(40);n0=await voci();await click('#pRes');await sleep(40);
check(/^(3 per 4 fa 12|mp3:pita\.3x4\.mp3)$/.test(await ultima()),'TA1: il risultato della Tavola si legge «3 per 4 fa 12», non «3 × 4 = 12»');
n0=await pg.evaluate(()=>__voce.length);await click('#pNascondi');await click('#pNascondi');await sleep(40);
check(await pg.evaluate(n=>__voce.slice(n).filter(x=>x!=='|').every(v=>/Pensa il risultato|pita\.nascondi/.test(v)),n0),'TA1: i pulsanti fanno la loro azione e non leggono il proprio nome');
await sleep(60);n0=await voci();await pg.$eval('[data-tool="pita"]',e=>e.click());await sleep(30);
check(await voci()===n0,'TA1: un tocco su un riquadro intero non fa leggere tutto');
/* Voce no */
await click('#voceBtn');await sleep(80);
check(await aria('#voceBtn')==='Voce spenta'&&await pg.$eval('#voceBtn use',e=>e.getAttribute('href'))==='#ico-voce-no','TA3: «Voce no», il lettore di schermo sente «Voce spenta»');
n0=await voci();await click('#pStep');await sleep(40);
check(await voci()===n0&&await pg.$eval('.nuvola',e=>e.textContent)==='Tocca un numero a sinistra.','TA4: con «Voce no» il pezzo toccato si ingrandisce in una nuvoletta, senza voce');
check(await pg.$eval('.nuvola',e=>parseFloat(getComputedStyle(e).fontSize))>=await pg.$eval('#pStep',e=>parseFloat(getComputedStyle(e).fontSize))*1.4,'TA4: la nuvoletta è circa una volta e mezza più grande');
await pg.$eval('[data-tool="pita"] .back',e=>e.parentElement.click());await sleep(20);
check(!(await pg.$('.nuvola')),'nuvoletta: si chiude con un tocco fuori');
await click(cas(2,5));await click('#pNascondi');await sleep(60);
check(await voci()===n0,'TA3: con «Voce no» la Tavola non fa nessun suono');
check(/Pensa il risultato/.test(await testo('[data-tool="pita"] .fumettoLu')),'TA4: con «Voce no» le frasi di Lu compaiono come fumetto');
await click('#pNascondi');await click('[data-tool="pita"] [data-backtool]');await sleep(20);
await click('[data-open-tool="read"]');await pg.$eval('#rText',e=>{e.value='uno due tre'});await click('#rGo');await sleep(200);
const read=await pg.evaluate(()=>[...document.querySelectorAll('#rOut span')].map(s=>s.className));
check(await voci()===n0&&read.length===3,'TA3: Leggi per me con «Voce no» non parla');
await click('#rGo');await sleep(150);const colorate=await pg.$$eval('#rOut span.now',x=>x.length);await sleep(1200);
check(colorate===1&&await voci()===n0,'TA4: Leggi per me con «Voce no» colora le parole una alla volta');
await click('[data-tool="read"] [data-backtool]');await sleep(20);
await pg.reload({waitUntil:'networkidle0'});await pg.mouse.click(5,5);
check(await aria('#voceBtn')==='Voce spenta','TA3: «Voce no» resta dopo la chiusura');
check(JSON.stringify((await pg.evaluate(()=>Object.keys(localStorage))).filter(k=>/voce|cuffie/.test(k)).sort())==='["lu-cuffie-chieste","lu-voce-strumenti"]','privacy: si salvano solo la scelta Voce e «cuffie già chieste»');
await click('#voceBtn');await sleep(30);
check(await aria('#voceBtn')==='Voce accesa','TA6: sul web il pulsante ha solo 2 stati, niente «solo con le cuffie»');
/* «Togli la voce» */
await pg.evaluate(()=>localStorage.removeItem('lu-cuffie-chieste'));await pg.reload({waitUntil:'networkidle0'});await pg.mouse.click(5,5);
n0=await voci();await click('[data-open-tool="read"]+.ascoltaBtn');await sleep(40);await click('#cuffieTogli');await sleep(40);
check(await aria('#voceBtn')==='Voce spenta'&&await voci()===n0&&/Lu legge ad alta voce/.test(await testo('[data-tool="list"] .fumettoLu')),'TA5: «Togli la voce» mette Voce no e la frase compare scritta');
await click('#voceBtn');
await pg.evaluate(()=>{location.hash='giochi'});await sleep(40);
check(await pg.$eval('#voceBtn',e=>e.hidden),'il pulsante Voce c\'è solo in Strumenti');
await pg.evaluate(()=>{location.hash='strumenti'});await sleep(40);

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
