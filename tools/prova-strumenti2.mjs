/* Prova degli strumenti v2 di Luca (LUC-237, spec-strumenti-v2): Tocca e ascolta e modo silenzioso §14.1 (TA1-TA6), Tavola pitagorica §14.2 (TP1-TP4), Calcolatrice §6 (CA1-CA8; il motore è in prova-calc.mjs), Linea dei numeri §7 (LN1-LN7; il modello è in prova-linea.mjs), Alfabetiere §8 (AL1-AL8; i dati in prova-alfa.mjs), Incolonnare §9, Misure e formule §12, Passi del problema §13 (PP1-PP9; il modello è in prova-problema.mjs).
   Serve Chrome e puppeteer-core, come tools/prova-app.mjs.
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-strumenti2.mjs [url dell'app] */
import puppeteer from 'puppeteer-core';
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
/* voce finta, come in prova-app.mjs; fascia B già scelta */
await pg.evaluateOnNewDocument(()=>{window.__voce=[];if(!localStorage.getItem('lu-fascia'))localStorage.setItem('lu-fascia','"b"');
  class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
  Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){window.__voce.push('|')},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push(u.text);setTimeout(()=>u.onend&&u.onend(),30)}}});
  window.Audio=class{constructor(src){window.__voce.push('mp3:'+src.split('/').pop().split('?')[0])}play(){setTimeout(()=>this.onended&&this.onended(),30);return Promise.resolve()}pause(){}}});
await pg.goto(URL_APP+'#strumenti',{waitUntil:'networkidle0'});await pg.mouse.click(5,5);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const click=s=>pg.$eval(s,e=>e.click());
const ultima=()=>pg.evaluate(()=>__voce.filter(x=>x!=='|').slice(-1)[0]||'');
const cas=(r,c)=>`#grid10 button[data-r="${r}"][data-c="${c}"]:not(.h)`;
/* lo spazio delle migliaia è quello stretto (U+202F, CA6): nelle prove si scrive come spazio normale */
const testo=s=>pg.$eval(s,e=>e.textContent.replace(/\u202F/g,' '));

/* ---- Tocca e ascolta e modo silenzioso §14.1 ---- */
const voci=()=>pg.evaluate(()=>__voce.filter(x=>x!=='|').length);
const aria=s=>pg.$eval(s,e=>e.getAttribute('aria-label'));
check(await pg.$eval('#voceBtn',e=>!e.hidden)&&await aria('#voceBtn')==='Voce accesa'&&await pg.$eval('#voceBtn use',e=>e.getAttribute('href'))==='#ico-ascolta','TA3: pulsante Voce nella barra in alto, «Voce accesa», icona ascolta');
check(await pg.$$eval('#stGruppi [data-open-tool]',x=>x.length>0&&x.every(b=>{const w=b.parentElement.querySelector('.stAsc');return w&&w.querySelector('use').getAttribute('href')==='#ico-ascolta'&&/Ascolta/i.test(w.getAttribute('aria-label'))})),'TA2: ogni tessera ha accanto «ascolta» (icona a linea, niente emoji)');
let n0=await voci();await click('[data-open-tool="read"]+.stAsc');await sleep(60);
check(await pg.$eval('.cuffieBox',e=>!e.hidden)&&await voci()===n0&&/cuffie/.test(await testo('#cuffieTesto')),'TA5: alla prima voce Lu chiede «Metti le cuffie?» e intanto non parla');
check(await pg.evaluate(()=>document.activeElement.id)==='cuffieOk','M2: il fuoco va su «Ok»');
await click('#cuffieOk');await sleep(60);
check(await pg.$eval('.cuffieBox',e=>e.hidden)&&/Lu legge ad alta voce/.test(await ultima()),'TA5: con «Ok» Lu dice la frase della tessera');
await sleep(60);await click('[data-open-tool="ruler"]+.stAsc');await sleep(60);
check(await pg.$eval('.cuffieBox',e=>e.hidden)&&await ultima()!==''&&!/cuffie/.test(await ultima()),'TA5: la domanda delle cuffie compare una volta sola');
await click('[data-open-tool="pita"]');await sleep(50);
await click('[data-tool="pita"] .stBarra .btn');await sleep(40);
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
check(await pg.evaluate(()=>LuApp.silenzioso()===true),'LuApp.silenzioso() dice true con «Voce no» (il Timer non suona)');
check(JSON.stringify((await pg.evaluate(()=>Object.keys(localStorage))).filter(k=>/voce|cuffie/.test(k)).sort())==='["lu-cuffie-chieste","lu-voce-strumenti"]','privacy: si salvano solo la scelta Voce e «cuffie già chieste»');
await click('#voceBtn');await sleep(30);
check(await aria('#voceBtn')==='Voce accesa','TA6: sul web il pulsante ha solo 2 stati, niente «solo con le cuffie»');
check(await pg.evaluate(()=>LuApp.silenzioso()===false),'LuApp.silenzioso() dice false con la voce accesa');
/* «Togli la voce» */
await pg.evaluate(()=>localStorage.removeItem('lu-cuffie-chieste'));await pg.reload({waitUntil:'networkidle0'});await pg.mouse.click(5,5);
n0=await voci();await click('[data-open-tool="read"]+.stAsc');await sleep(40);await click('#cuffieTogli');await sleep(40);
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


/* ---- Calcolatrice che parla §6 ---- */
const tasti=async seq=>{for(const k of seq.match(/back|[0-9,+\-x:=C]/g)){await pg.$eval(`#cTasti [data-k="${k}"]`,e=>e.click())}await sleep(40)};
check(!(await pg.$eval('[data-open-tool="calc"]',e=>e.hidden)),'CA8: in fascia B la calcolatrice c\'è');
check(await pg.$eval('[data-open-tool="calc"] use',e=>e.getAttribute('href'))==='#ico-calc','tessera con l\'icona a linea di Sofia, niente emoji');
await click('[data-tool="pita"] [data-backtool]');await sleep(20);
await click('[data-open-tool="calc"]');await sleep(60);
check(/Anche i grandi usano la calcolatrice/.test(await ultima()),'C1: alla prima apertura Lu dice che anche i grandi la usano');
const k=await pg.$$eval('#cTasti [data-k]',x=>x.map(b=>[b.textContent,b.getBoundingClientRect().width,b.getBoundingClientRect().height]));
check(k.map(x=>x[0]).join(' ')==='7 8 9 : 4 5 6 × 1 2 3 − , 0 ⌫ + C =','CA1: solo i tasti di §6.3, nella disposizione di Sofia, segni + − × : e virgola');
check(k.every(([t,w,h])=>h===64&&(t==='='||w===64)),'CA1: tasti di 64 px');
check(await pg.$eval('#cTasti',e=>getComputedStyle(e).columnGap)==='8px','CA1: 8 px di spazio tra i tasti');
await tasti('340+');
check(await ultima()==='trecentoquaranta… più'&&await testo('#cSopra')==='340 +','Lu dice il numero intero e poi il segno');
await tasti('25=');
check(await ultima()==='Trecentoquaranta più venticinque fa trecentosessantacinque.'&&await testo('#cNum')==='365','Lu dice il risultato con tutta l\'operazione');
/* CA2: la tabella di §6.4, numero per numero, poi = */
const TAB=[['0','zero'],['17','diciassette'],['23','ventitré'],['28','ventotto'],['81','ottantuno'],['108','centotto'],['188','centottantotto'],['301','trecentouno'],
  ['1008','milleotto'],['2021','duemilaventuno'],['12500','dodicimilacinquecento'],['21000','ventunomila'],['999999','novecentonovantanovemilanovecentonovantanove'],
  ['1250000','un milione duecentocinquantamila'],['2000000','due milioni'],['0,05','zero virgola zero cinque'],['12,08','dodici virgola zero otto'],['2,50','due virgola cinquanta']];
const sbagli=[];for(const [n,p] of TAB){await tasti('C'+n+'=');const u=await ultima();if(u!==p)sbagli.push(n+' → '+u)}
check(!sbagli.length,'CA2: Lu legge i numeri di §6.4 come scritto '+sbagli.join('; '));
await tasti('C3-8=');check(await ultima()==='Tre meno otto fa meno cinque.'&&await testo('#cNum')==='−5','CA2: −5 «meno cinque»');
await tasti('C12+7x');check(await testo('#cNum')==='19'&&/^diciannove… per$/.test(await ultima()),'CA3: "12 + 7 ×" mostra 19 e Lu lo dice');
await tasti('2=');check(await testo('#cNum')==='38','CA3: "12 + 7 × 2 =" dà 38');
await tasti('C17:5=');check(await testo('#cNum')==='3 resto 2'&&await ultima()==='Diciassette diviso cinque fa tre, resto due.','CA4: con il resto, «Diciassette diviso cinque fa tre, resto due.»');
await pg.evaluate(()=>localStorage.setItem('lu-calc-divisione','"virgola"'));
await tasti('C10:3=');check(await testo('#cNum')==='3,33…'&&/fa circa tre virgola trentatré/.test(await ultima()),'CA4: con la virgola 10 : 3 = 3,33… e Lu dice «circa»');
await pg.evaluate(()=>localStorage.setItem('lu-calc-divisione','"resto"'));
await tasti('C7,5:2=');check(await testo('#cNum')==='3,75','CA4: 7,5 : 2 = 3,75 anche con "con il resto"');
await tasti('C5:0=');check(await testo('#cMsg')==='Dividere per zero non si può: è una regola della matematica.'&&!/Errore|NaN|Infinity/.test(await pg.$eval('[data-tool="calc"]',e=>e.textContent)),'CA5: 5 : 0 mostra C2, mai "Errore", "NaN" o "Infinity"');
await tasti('C1234567890');check(await testo('#cNum')==='123 456 789'&&await testo('#cMsg')==='Questo numero è troppo lungo per me.','CA5: la 10ª cifra non si scrive e compare C3');
await tasti('C9999');const a9=await testo('#cNum');await tasti('C12500');
check(a9==='9999'&&await testo('#cNum')==='12 500'&&!/\./.test(await testo('#cNum')),'CA6: 9999 senza spazio, 12 500 con lo spazio, mai il punto');
await tasti('C1+1=2+2=3+3=4+4=');
const righeC=await pg.$$eval('#cStriscia button',x=>x.map(b=>b.textContent));
check(righeC.length===3&&righeC[0]==='4 + 4 = 8','CA7: la striscia mostra le ultime 3 operazioni');
await click('#cStriscia button:nth-child(2)');await sleep(30);check(await ultima()==='Tre più tre fa sei.','CA7: toccando una riga Lu la rilegge');
await click('#cOgni');await tasti('C4,');check(await ultima()==='virgola','«Dimmi ogni tasto»: Lu dice ogni cifra e la virgola');
check(await pg.evaluate(()=>localStorage.getItem('lu-calc-ognitasto'))==='true','«Dimmi ogni tasto» si salva sul dispositivo');
await click('#cOgni');await click('#cColori');await tasti('C123+4=');
check(await pg.$$eval('#cNum .cifra',x=>x.map(e=>e.className.split(' ')[1]).join(' '))==='h da u','cifre colorate: h da u sopra le cifre del risultato');
await click('#cColori');
await click('#cNum');await sleep(30);check(await ultima()==='centoventisette','Tocca e ascolta: il numero grande si rilegge in parole');
await tasti('C42=');check(await ultima()==='quarantadue','= senza operazione: Lu ripete solo il numero');
await click('[data-tool="calc"] [data-backtool]');await sleep(20);await click('[data-open-tool="calc"]');await sleep(30);
check(await pg.$$eval('#cStriscia button',x=>x.length)===0&&await testo('#cNum')==='0','CA7: dopo la chiusura la striscia è vuota');
check(!/grandi usano/.test(await ultima()),'C1 una volta sola per sessione');
check(JSON.stringify((await pg.evaluate(()=>Object.keys(localStorage))).filter(k=>/calc/.test(k)).sort())==='["lu-calc-divisione","lu-calc-ognitasto"]','privacy: si salva solo «Dimmi ogni tasto» (e la scelta dell\'adulto)');
await click('[data-tool="calc"] [data-backtool]');
await pg.evaluate(()=>{localStorage.setItem('lu-fascia','"a"');localStorage.removeItem('lu-strumenti')});await pg.reload({waitUntil:'networkidle0'});
check(!(await pg.$$('[data-open-tool="calc"]')).length,'CA8: in fascia A la calcolatrice non compare');
await pg.evaluate(()=>localStorage.setItem('lu-strumenti','{"calc":true}'));await pg.reload({waitUntil:'networkidle0'});
check((await pg.$$('[data-open-tool="calc"]')).length===1&&!(await pg.$$('[data-open-tool="pita"]')).length,'CA8: in fascia A compare quando l\'adulto la accende (e solo lei)');


/* ---- Linea dei numeri §7 ---- */
const fascia=async f=>{await pg.evaluate(f=>{localStorage.setItem('lu-fascia',JSON.stringify(f));localStorage.removeItem('lu-linea-tratto');localStorage.removeItem('lu-strumenti')},f);await pg.reload({waitUntil:'networkidle0'});await pg.mouse.click(5,5)};
const apriLinea=async()=>{await click('[data-open-tool="linea"]');await sleep(60)};
const premuto=()=>pg.$eval('#lTratti [aria-pressed="true"]',e=>e.textContent);
const pos=()=>pg.$eval('#lSvg',e=>+e.getAttribute('aria-valuenow'));
const scrivi=async n=>{await pg.$eval('#lNumero',(e,n)=>{e.value=n},String(n));await pg.$eval('#lScrivi',e=>e.requestSubmit());await sleep(40)};
const saltoDa=async s=>{await click(`#lSalti [data-salto="${s}"]`)};
await fascia('a');await apriLinea();
check(await premuto()==='da 0 a 20'&&JSON.stringify(await pg.$$eval('#lSalti [data-salto]',x=>x.map(b=>b.textContent)))==='["+1","+2","+5","+10"]','LN1: in fascia A si apre su 0–20 con i salti 1, 2, 5, 10');
check(/Tocca un numero per partire da lì/.test(await ultima()),'L1: all\'apertura Lu dice da dove si parte');
check(await pg.$$eval('#lSvg text.lNum',x=>x.length)===21&&await pg.$eval('#lMappa',e=>e.hidden),'LN1: su 0–20 tutti i numeri scritti, tutta la linea, niente linea piccola');
check(await pg.$$eval('#lTratti [data-tratto]',x=>x.map(b=>b.dataset.tratto).join())==='0-10,0-20','in A si sceglie tra 0–10 e 0–20');
await click('[data-tool="linea"] [data-backtool]');
await fascia('b');await apriLinea();
check(await premuto()==='da 0 a 100'&&!(await pg.$eval('#lMappa',e=>e.hidden)),'LN1: in fascia B si apre su 0–100, con la linea piccola intera');
const nums=await pg.$$eval('#lSvg text.lNum',x=>x.map(e=>+e.textContent.replace('−','-')));
check(nums.length>0&&nums.every(n=>n%10===0),'LN1: su 0–100 i numeri sono scritti ogni 10');
const tocca=async n=>{const r=await pg.$eval('#lSvg',e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.width]});const ws=await pg.evaluate(()=>0);
  /* il numero n: dalla posizione della sua tacca nella finestra visibile */
  const x=await pg.$$eval('#lSvg line.lTacca',(ls,n)=>{const svg=ls[0].ownerSVGElement,b=svg.getBoundingClientRect(),w=svg.viewBox.baseVal.width;
    const xs=ls.map(l=>+l.getAttribute('x1'));const tx=[...svg.querySelectorAll('text.lNum')].map(t=>[+t.textContent.replace('−','-'),+t.getAttribute('x')]);
    const [a,b2]=[tx[0],tx[tx.length-1]];const xn=a[1]+(n-a[0])*(b2[1]-a[1])/(b2[0]-a[0]);return b.left+xn*b.width/w},n);
  await pg.mouse.click(x,r[1]+r[2]*74/320);await sleep(40)};
const sbagliL=[];for(const n of [0,7,50]){await scrivi(n<40?20:50);await tocca(n);const p=await pos();if(p!==n||(await ultima())!==({0:'zero',7:'sette',50:'cinquanta'})[n])sbagliL.push(n+'→'+p+' '+await ultima())}
check(!sbagliL.length,'LN2: il tocco porta il segnaposto sul numero più vicino e Lu lo dice (0, 7, 50) '+sbagliL.join('; '));
await scrivi(95);await tocca(99);check(await pos()===99&&await ultima()==='novantanove','LN2: 99');
await pg.$eval('#lSvg',e=>e.focus());await pg.keyboard.press('ArrowLeft');await sleep(30);
check(await pos()===98,'tastiera: la freccia sposta di 1 (WCAG 2.5.8)');
await click('#lDopo');await sleep(30);check(await pos()===99&&await ultima()==='novantanove','‹ › da 44 px spostano di 1');
await scrivi(23);await saltoDa(10);for(let i=0;i<3;i++){await click('#lAvanti');await sleep(30)}
check(await pos()===53&&await ultima()==='cinquantatré','LN3: da 23 tre salti +10 arrivano a 53 e Lu dice il numero d\'arrivo');
check(await testo('#lStriscia')==='23 → +10 → +10 → +10 → 53','LN3: striscia "23 → +10 → +10 → +10 → 53"');
check(await pg.$$eval('#lSvg .lArco',x=>x.length)===3&&(await pg.$$eval('#lSvg .lSalto',x=>x.map(e=>e.textContent))).every(x=>x==='+10'),'archi dei salti con la scritta "+10"');
await click('#lStriscia');await sleep(30);check(await ultima()==='Da ventitré, tre salti da dieci: cinquantatré.','LN3: Lu legge la striscia come in §7.3');
await click('#lRicomincia');await sleep(20);check(await pg.$eval('#lStriscia',e=>e.hidden)&&!(await pg.$$eval('#lSvg .lArco',x=>x.length))&&await pos()===53,'«Ricomincia» svuota striscia e archi');
await click('#lTratti [data-tratto="0-20"]');await sleep(30);
check(await pg.evaluate(()=>localStorage.getItem('lu-linea-tratto'))==='"0-20"','si salva il tratto scelto');
await scrivi(18);await saltoDa(5);await click('#lAvanti');await sleep(120);
check(await pos()===20&&await testo('#lMsg')==='Qui la mia linea finisce. Cambiamo tratto?'&&!(await pg.$eval('#lCambia',e=>e.hidden)),'LN4: da 18 un salto +5 si ferma a 20, L2 con «Cambia tratto»');
await scrivi(2);await click('#lIndietro');await sleep(120);
check(await pos()===0&&await testo('#lMsg')==='Questa linea comincia dallo zero.','LN4: da 2 un salto −5 si ferma a 0 e compare L3');
await scrivi(150);check(await testo('#lMsg')==='Qui la mia linea finisce. Cambiamo tratto?','numero scritto fuori dalla linea: L2');
await click('#lCambia');await sleep(30);check(await premuto()==='da 0 a 100'&&await pos()===0,'«Cambia tratto» passa al tratto più lungo della fascia');
await click('[data-tool="linea"] [data-backtool]');
await pg.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await fascia('c');await apriLinea();
check(await premuto()==='da 0 a 1000'&&JSON.stringify(await pg.$$eval('#lSalti [data-salto]',x=>x.map(b=>b.textContent)))==='["+10","+50","+100"]','LN1: in fascia C si apre su 0–1000 con i salti 10, 50, 100');
await scrivi(640);
const map=await pg.$eval('#lMappa',e=>[+e.getAttribute('aria-valuenow'),e.getAttribute('aria-valuetext')]);
check(await pos()===640&&map[0]<=640&&map[0]+400>=640&&await pg.$$eval('#lSvg text.lNum',x=>x.some(e=>e.textContent==='600')),'LN7: «Scrivi il numero» 640 porta lì il segnaposto e fa scorrere la linea');
check(/^Pezzo di linea da \d+ a \d+$/.test(map[1]),'la linea piccola dice al lettore di schermo quale pezzo si vede');
await saltoDa(100);await click('#lAvanti');await sleep(20);
check(await pg.$eval('#lSvg .lArco',e=>!e.style.transition),'LN6: con movimento ridotto l\'arco non si anima');
await pg.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
await click('#lVicino');await sleep(30);check(JSON.stringify(await pg.$$eval('#lSalti [data-salto]',x=>x.map(b=>b.textContent)))==='["+1","+10","+50","+100"]'&&await pos()===740,'0–1000 da vicino: tratto di 100 e anche il salto da 1');
await click('#lVicino');
await click('#lTratti [data-tratto="-20-20"]');await scrivi(3);await saltoDa(5);await click('#lIndietro');await sleep(20);await click('#lIndietro');await sleep(30);
check(await pos()===-7&&await ultima()==='meno sette'&&await testo('#lPos')==='−7','LN5: su −20…+20 da 3 due salti −5 arrivano a −7 e Lu dice «meno sette»');
check(await pg.$eval('#lSvg',e=>e.getAttribute('role')==='slider'&&e.getAttribute('aria-valuetext')==='meno sette'),'la linea è un cursore per il lettore di schermo');
check(!/lucciol/i.test(await pg.$eval('[data-tool="linea"]',e=>e.innerHTML))&&!(await pg.$$('[data-tool="linea"] img')).length,'segnaposto triangolo navy, nessuna lucciola');
await click('[data-tool="linea"] [data-backtool]');

/* ---- Incolonnare (§9, IC1–IC9) ---- */
const fasciaC=async(f,extra={})=>{await pg.evaluate((f,extra)=>{localStorage.setItem('lu-fascia',JSON.stringify(f));localStorage.removeItem('lu-colonna-op');
  localStorage.removeItem('lu-colonna-segnaposto');localStorage.removeItem('lu-colonna-controlla');for(const [k,v] of Object.entries(extra))localStorage.setItem(k,JSON.stringify(v))},f,extra);
  await pg.reload({waitUntil:'networkidle0'});await pg.mouse.click(5,5)};
const apriC=async()=>{await click('[data-open-tool="colonna"]');await sleep(60)};
const icTasti=async s=>{for(const c of s){await pg.$eval(`#icTasti [data-k="${c}"]`,e=>e.click())}};
const imposta=async(o,a,bb)=>{await click(`#icOps [data-op="${o}"]`);await icTasti(a);await click('#icAvanti');await icTasti(bb);await click('#icAvanti');await sleep(60)};
const colonne=()=>pg.$$eval('#icSchema .icLettera',x=>x.map(e=>[e.textContent,e.getBoundingClientRect().left]));
const rigaTop=()=>pg.$$eval('#icSchema .icTop',x=>x.map(e=>[e.textContent,e.getBoundingClientRect().left]));
await fasciaC('b');await apriC();
check(await pg.$eval('[data-tool="colonna"]',e=>!e.hidden),'Incolonnare si apre dalla pagina Strumenti in B');
await imposta('+','47','38');
const L=await colonne(),T=await rigaTop(),posL=Object.fromEntries(L.map(([n,x])=>[n,x]));
const cifraSotto=(arr,c)=>arr.find(([v])=>v===c)?.[1];
check(cifraSotto(T,'4')===posL.da&&cifraSotto(T,'7')===posL.u,'IC1: 47 e 38, cifre allineate sotto da e u, con le lettere sopra');
const tinte=await pg.$$eval('#icSchema [data-c]',x=>x.filter(e=>e.dataset.c!=='').every(e=>{const c=e.className.match(/t-(\w+)/);return c&&e.closest('#icSchema')}));
const uTinta=await pg.evaluate(()=>{const i=[...document.querySelectorAll('#icSchema .icLettera')].findIndex(e=>e.textContent==='u');
  return [...document.querySelectorAll(`#icSchema [data-c="${i}"]`)].filter(e=>!e.classList.contains('icRis')).map(e=>getComputedStyle(e).backgroundColor)});
check(tinte&&uTinta.length>=4&&uTinta.every(c=>c==='rgb(201, 211, 255)'),'IC1: la colonna u ha la sua tinta pervinca per tutta l\'altezza '+JSON.stringify(uTinta));
check(await ultima()==='Unità: sette più otto.','IC2: Lu dice «Unità: sette più otto.» → '+await ultima());
const corn=async()=>pg.$eval('#icSchema .icCornice',e=>[e.hidden,e.getBoundingClientRect().left]);
let cc=await corn();check(!cc[0]&&Math.abs(cc[1]-posL.u)<1,'IC2: il contorno giallo è fermo sulla colonna delle unità');
await click('#icAvanti');await sleep(30);cc=await corn();
check(Math.abs(cc[1]-posL.da)<1&&(await ultima()).startsWith('Decine:'),'IC2: Avanti va a sinistra, sulle decine → '+await ultima());
const vuote=await pg.$$eval('#icSchema [data-r]',x=>x.every(e=>e.textContent===''));
await icTasti('8');const scritta=await pg.$eval('#icSchema .scelta',e=>[e.textContent,e.className]);
check(vuote&&scritta[0]==='8'&&!/giust|sbagl|ok|errore|verde|rosso/.test(scritta[1]),'IC3: lo strumento non scrive cifre e non dice se una cifra è giusta o sbagliata');
const lati=await pg.$$eval('#icSchema .icRis',x=>x.map(e=>parseFloat(getComputedStyle(e).width)));
const sopraB=await pg.$$eval('#icSchema .icSopra',x=>x.map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height,getComputedStyle(e).borderTopStyle]));
check(lati.every(w=>w===56)&&sopraB.length&&sopraB.every(([w,h,s])=>w===44&&h===44&&s==='dashed'),'IC8: caselle da 56, riporto 44 tratteggiato '+JSON.stringify([lati,sopraB[0]]));
await click('#icAvanti');await sleep(30);
for(let i=0;i<5&&await pg.$eval('#icFine',e=>e.hidden);i++){await click('#icAvanti');await sleep(20)}
check(!(await pg.$eval('#icFine',e=>e.hidden))&&!(await pg.$eval('#icControlla',e=>e.hidden)),'IC7: alla fine c\'è «Controlla con la calcolatrice»');
await click('#icControlla');await sleep(80);
check(await pg.$eval('[data-tool="calc"]',e=>!e.hidden)&&await pg.$eval('[data-tool="colonna"]',e=>e.hidden)&&(await testo('#cNum'))==='38'&&/47/.test(await testo('#cSopra')),'IC7: apre la calcolatrice con 47 + 38 già scritto');
await click('[data-tool="calc"] [data-backtool]');
await fasciaC('b',{'lu-colonna-controlla':false});await apriC();await imposta('+','5','4');
for(let i=0;i<4&&await pg.$eval('#icFine',e=>e.hidden);i++){await click('#icAvanti');await sleep(20)}
check(await pg.$eval('#icControlla',e=>e.hidden),'IC7: se l\'adulto lo spegne, «Controlla» non c\'è');
/* IC4 */
await click('#icNuova');await imposta('-','35','58');
check(await pg.$eval('#icScambia',e=>!e.hidden)&&(await testo('#icMsg'))==='In colonna il numero più grande va sopra. Li scambio?','IC4: 35 − 58 dà I6 e propone di scambiare');
await click('#icScambia');await sleep(40);check((await rigaTop()).map(x=>x[0]).join('')==='58','IC4: Scambia mette 58 sopra');
await click('#icNuova');await click('#icOps [data-op="x"]');await icTasti('156');await click('#icAvanti');await icTasti('23');
check((await testo('#icMsg'))==='Questo numero non ci sta nelle mie colonne.'&&(await testo('#icB .icVal'))==='2','IC4: in B 156 × 23 non si imposta (moltiplicatore di una cifra) e compare I7');
/* in C tutte le operazioni; IC5 segnaposto */
await fasciaC('c');await apriC();
const opsC=await pg.$$eval('#icOps [data-op]',x=>x.filter(e=>!e.hidden).length);
await imposta('x','156','23');
const righeR=await pg.$$eval('#icSchema .icRis',x=>[...new Set(x.map(e=>e.dataset.r))]);
const sp=await pg.$eval('#icSchema .segnaposto',e=>[e.textContent,e.dataset.c]).catch(()=>null);
const uIdx=await pg.evaluate(()=>String([...document.querySelectorAll('#icSchema .icLettera')].findIndex(e=>e.textContent==='u')));
check(opsC===3&&righeR.join()==='p1,p2,ris'&&sp&&sp[0]==='−'&&sp[1]===uIdx,'IC5: 156 × 23 in C: due righe dei prodotti, segnaposto − sotto le unità, riga della somma '+JSON.stringify([opsC,righeR,sp]));
await fasciaC('c',{'lu-colonna-segnaposto':'0'});await apriC();await imposta('x','156','23');
check(await pg.$eval('#icSchema .segnaposto',e=>e.textContent)==='0','IC5: con «0» in Per i grandi il segnaposto è 0');
/* IC6 */
await click('#icNuova');await imposta('+','12,5','3,75');
const virg=await pg.$$eval('#icSchema .icCifra',x=>x.filter(e=>e.textContent===',').map(e=>Math.round(e.getBoundingClientRect().left)));
const legg=await pg.$$eval('#icSchema .icTop.leggero',x=>x.map(e=>e.textContent));
check(virg.length===3&&new Set(virg).size===1&&legg.join()==='0','IC6: 12,5 + 3,75 virgola sotto virgola (anche nel risultato), zero leggero dopo 12,5 '+JSON.stringify([virg,legg]));
/* IC9 a 360 px */
await pg.setViewport({width:360,height:780,isMobile:true,hasTouch:true});
await click('#icNuova');await imposta('+','47','38');
const c56=await pg.$$eval('#icSchema .icRis',x=>x.map(e=>Math.round(parseFloat(getComputedStyle(e).height))));
check(c56.every(h=>h===56),'IC9: a 360 px 47 + 38 ha caselle da 56 '+c56);
await click('#icNuova');await imposta('+','12,5','3,75');
const dec=await pg.evaluate(()=>{const g=document.querySelector('#icSchema');return[g.scrollWidth<=g.clientWidth,[...g.querySelectorAll('.icRis')].every(e=>parseFloat(getComputedStyle(e).width)===56)]});
check(dec[0]&&dec[1],'IC9: a 360 px 12,5 + 3,75 ci sta tutto, caselle da 56 '+JSON.stringify(dec));
await click('#icNuova');await imposta('+','999999','1');
const n7=(await colonne()).length,dim=await pg.$$eval('#icSchema .icRis',x=>x.map(e=>[Math.round(parseFloat(getComputedStyle(e).width)),Math.round(parseFloat(getComputedStyle(e).height)),parseFloat(getComputedStyle(e).fontSize)]));
const scorre=await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth||(()=>{const g=document.querySelector('#icSchema');return g.scrollWidth>g.clientWidth})());
check(n7===7&&dim.every(([w,h,f])=>w===44&&h===44&&f>=24)&&!scorre,'IC9: 999 999 + 1 ha 7 colonne da 44 × 44, cifre ≥ 24 px, niente scorrimento '+JSON.stringify([n7,dim[0],scorre]));
for(let i=0;i<3;i++){await click('#icAvanti');await sleep(20)}
const dim2=await pg.$$eval('#icSchema .icRis',x=>x.map(e=>Math.round(parseFloat(getComputedStyle(e).width))));
check(dim2.every(w=>w===44),'IC9: le caselle non cambiano durante i passi');
await click('#icNuova');await icTasti('1234,');
check((await testo('#icMsg'))==='Questo numero non ci sta nelle mie colonne.'&&(await testo('#icA .icVal'))==='1234','IC9: in C 1234,5 non si scrive con la virgola e compare I7');
await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
await fasciaC('a');
check(!(await pg.$$('[data-open-tool="colonna"]')).length,'in A la tessera Incolonnare resta nascosta finché l\'adulto non la accende');
await fasciaC('b');
/* Per i grandi: le impostazioni dei miei strumenti stanno nello spazio data-impostazioni (LUC-236) */
await pg.evaluate(()=>location.hash='casa');await sleep(150);await click('#grandiBtn');await sleep(150);
{const [x,y]=(await pg.$eval('#gDom',e=>e.textContent)).match(/\d+/g).map(Number);await pg.$eval('#gRis',(e,v)=>e.value=v,String(x*y));}
await click('#gEntra button[type="submit"]');await sleep(150);await pg.$eval('#gStrumenti',e=>e.open=true);
const imp=await pg.evaluate(()=>['calc','linea','colonna'].map(id=>[...document.querySelectorAll(`[data-impostazioni="${id}"] .seg`)].map(g=>[...g.children].map(b=>b.textContent+(b.getAttribute('aria-pressed')==='true'?'*':'')).join('|'))));
check(JSON.stringify(imp)===JSON.stringify([['Con il resto*|Con la virgola'],['da 0 a 10|da 0 a 20|da 0 a 100*'],['Trattino*|0','Sì*|No']]),'Per i grandi: divisione, tratto iniziale, segnaposto e «Controlla» '+JSON.stringify(imp));
const impM=await pg.evaluate(()=>[...document.querySelectorAll('[data-impostazioni="misure"] .seg')].map(g=>[...g.children].map(b=>b.textContent+(b.getAttribute('aria-pressed')==='true'?'*':'')).join('|')));
check(JSON.stringify(impM)===JSON.stringify(['Lunghezza*|Capacità*|Peso*|Euro*','Sì*|No']),'Per i grandi: Misure da mostrare e formule inverse '+JSON.stringify(impM));
await pg.$$eval('[data-impostazioni="misure"] .seg',g=>{g[0].children[3].click()});
check(await pg.evaluate(()=>localStorage.getItem('lu-misure-tipi'))==='["lunghezza","capacita","peso"]','Per i grandi: l\'adulto toglie l\'Euro');
await pg.evaluate(()=>localStorage.removeItem('lu-misure-tipi'));
await pg.$$eval('[data-impostazioni="colonna"] .seg',g=>{g[0].children[1].click();g[1].children[1].click()});
check(await pg.evaluate(()=>localStorage.getItem('lu-colonna-segnaposto')==='"0"'&&localStorage.getItem('lu-colonna-controlla')==='false'),'Per i grandi: le scelte di Incolonnare si salvano sul dispositivo');
await pg.evaluate(()=>{localStorage.removeItem('lu-colonna-segnaposto');localStorage.removeItem('lu-colonna-controlla')});

/* ---- Misure e formule (§12, MF1–MF6) ---- */
await fasciaC('c');await click('[data-open-tool="misure"]');await sleep(80);
check(/Qui ci sono le misure e le formule/.test(await ultima()),'M1: Lu dice «Qui ci sono le misure e le formule. Tocca e ascolta.»');
const scala=async tipo=>{await click(`#mfTipi [data-tipo="${tipo}"]`);await sleep(30);return pg.$$eval('#mfScala .mfUnita',x=>x.map(e=>e.textContent+(e.classList.contains('princ')?'*':'')).join(' '))};
const sc=[await scala('lunghezza'),await scala('capacita'),await scala('peso'),await scala('euro')];
check(JSON.stringify(sc)===JSON.stringify(['km hm dam m* dm cm mm','hl dal l* dl cl ml','kg hg dag g* dg cg mg','€* decimi centesimi']),'MF1: le 4 scale nell\'ordine, con l\'unità principale evidenziata '+JSON.stringify(sc));
await click('#mfTipi [data-tipo="peso"]');await sleep(20);
check(await pg.$eval('#mfQT',e=>!e.hidden&&e.textContent==='qt')&&await pg.$$eval('#mfScala .mfFreccia',x=>x.length===6&&x.every(e=>/×10/.test(e.textContent)&&/:10/.test(e.textContent))),'MF1: in C q e t sopra il kg; frecce ×10 e :10 tra gli scalini');
const princ=await pg.$eval('#mfScala .princ',e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).boxShadow]);
check(princ[0]==='rgb(255, 237, 181)'&&/4px/.test(princ[1]),'Sofia: unità principale gialla chiara con bordo navy spesso (non solo colore)');
const cambio=async(n,u,tipo,passi)=>{await click(`#mfTipi [data-tipo="${tipo}"]`);await sleep(20);await pg.$eval('#mfNumero',(e,n)=>{e.value=n},n);
  await pg.$eval('#mfUnitaSel',(e,u)=>{e.value=u},u);await pg.$eval('#mfScrivi',e=>e.requestSubmit());await sleep(20);const out=[];
  for(const d of passi){await click(d>0?'#mfDestra':'#mfSinistra');await sleep(20);out.push(await testo('#mfRis'))}return out};
let r=await cambio('2,5','m','lunghezza',[1,1]);
check(JSON.stringify(r)==='["25 dm","250 cm"]'&&await ultima()==='Venticinque decimetri sono duecentocinquanta centimetri.','MF2: 2,5 m → 25 dm → 250 cm, Lu legge ogni passo '+JSON.stringify([r,await ultima()]));
check(await pg.$$eval('#mfRis .leggero',x=>x.map(e=>e.textContent).join())==='0','MF2: lo zero messo dallo strumento è leggero');
r=await cambio('2,5','m','lunghezza',[1]);check(await ultima()==='Due virgola cinque metri sono venticinque decimetri.','MF2: «Due virgola cinque metri sono venticinque decimetri.» → '+await ultima());
r=await cambio('3','l','capacita',[1]);check(r[0]==='30 dl','MF2: 3 l → 30 dl');
r=await cambio('1500','g','peso',[-1,-1,-1]);check(JSON.stringify(r)==='["150 dag","15 hg","1,5 kg"]','MF2: 1500 g → 15 hg → 1,5 kg '+JSON.stringify(r));
r=await cambio('0,75','euro','euro',[1,1]);check(JSON.stringify(r)==='["7,5 decimi","75 centesimi"]','MF2: 0,75 € → 7,5 decimi → 75 centesimi');
r=await cambio('4','km','lunghezza',[1,1,1]);check(r[2]==='4000 m','MF2: 4 km → 4000 m in tre passi');
r=await cambio('7','m','lunghezza',[]);
check(await testo('#mfRis')==='7 m'&&await pg.$eval('#mfUnitaSel',e=>e.value)==='m','MF3: scrivere il numero non cambia unità da solo');
await click('#mfTipi [data-tipo="euro"]');await sleep(20);
check(await pg.$eval('#mfMonete',e=>!e.hidden)&&await pg.$$eval('#mfSoldi .mfSoldo',x=>x.length)===15,'§12.4: carta con 15 monete e banconote, anche 1 e 2 cent');
/* MF6: Tocca e ascolta su unità, freccia e formula, in parole */
await click('#mfTipi [data-tipo="lunghezza"]');await sleep(20);
await pg.$eval('#mfScala .princ',e=>e.click());await sleep(40);const u1=await ultima();
await pg.$eval('#mfScala .mfFreccia',e=>e.click());await sleep(40);const f1=await ultima();
check(u1==='metro'&&f1==='Verso destra, per dieci. Verso sinistra, diviso dieci.','MF6: Tocca e ascolta su unità e frecce, in parole '+JSON.stringify([u1,f1]));
await click('#mfSchede [data-scheda="formule"]');await sleep(30);
check(await pg.$$eval('#mfFigure .mfFig',x=>x.map(e=>e.lastElementChild.textContent).join())==='Quadrato,Rettangolo,Triangolo,Parallelogramma,Rombo,Trapezio,Poligono regolare,Cerchio','MF4: le 8 figure');
const tutte={};for(const f of ['quadrato','rettangolo','triangolo','parallelogramma','rombo','trapezio','poligono','cerchio']){await click(`#mfFigure [data-fig="${f}"]`);await sleep(15);
  tutte[f]=await pg.$$eval('#mfFormuleFig .mfFormula',x=>x.map(e=>e.firstChild.textContent));await click('#mfFigTutte');await sleep(15)}
check(JSON.stringify(tutte)===JSON.stringify({quadrato:['P = l × 4','A = l × l'],rettangolo:['P = (b + h) × 2','A = b × h'],triangolo:['P = l + l + l','A = b × h : 2'],
  parallelogramma:['P = (b + l) × 2','A = b × h'],rombo:['P = l × 4','A = D × d : 2'],trapezio:['P = B + b + l + l','A = (B + b) × h : 2'],
  poligono:['P = l × numero dei lati','A = P × a : 2'],cerchio:['C = d × 3,14','C = r × 2 × 3,14','A = r × r × 3,14']}),'MF4: perimetro e area identici alla tabella di §12.5');
await click('#mfFigure [data-fig="triangolo"]');await sleep(20);
await pg.$eval('#mfFormuleFig .mfFormula:nth-child(2)',e=>e.click());await sleep(40);
check(await ultima()==='Area del triangolo: base per altezza, diviso due.','MF6: la formula si legge in parole, mai «x» o «due punti»');
check(await pg.$eval('#mfInverse',e=>!e.hidden&&!e.open)&&await pg.$$eval('#mfInverseFig .mfFormula',x=>x.map(e=>e.textContent).join('|'))==='b = A × 2 : h|h = A × 2 : b','MF4: formule inverse sotto, chiuse');
await pg.evaluate(()=>localStorage.setItem('lu-misure-inverse','false'));await click('#mfFigTutte');await click('#mfFigure [data-fig="triangolo"]');await sleep(20);
check(await pg.$eval('#mfInverse',e=>e.hidden),'MF4: con le inverse spente dall\'adulto non ci sono');
check(await pg.$eval('#mfFigDisegno',e=>/C9D3FF|--mf-area/i.test(e.innerHTML))&&await pg.$eval('#mfFigDisegno text',e=>/Atkinson/.test(getComputedStyle(e).fontFamily)),'Sofia: area pervinca, lettere in Atkinson Hyperlegible');
check(!(await pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'Misure e formule: niente scorrimento in orizzontale');
check(JSON.stringify((await pg.evaluate(()=>Object.keys(localStorage))).filter(k=>/misure/.test(k)).sort())==='["lu-misure-inverse","lu-misure-scheda","lu-misure-tipo"]','§12.7: si salvano solo scheda e tipo (e la scelta dell\'adulto)');
await click('[data-tool="misure"] [data-backtool]');
/* MF5: in A le formule non ci sono, neanche accendendo; in B le formule solo dopo l'accensione */
await fasciaC('a',{'lu-strumenti':{misure:true,formule:true}});
check(await pg.$$eval('[data-open-tool="misure"]',x=>x.length>0),'in A Misure c\'è dopo l\'accensione dell\'adulto');
await click('#stGruppi [data-open-tool="misure"]');await sleep(40);
check(await pg.$eval('#mfSchede',e=>e.hidden)&&await pg.$eval('#mfFormule',e=>e.hidden),'MF5: in fascia A la scheda Formule non c\'è, anche se l\'adulto prova ad accenderla');
await click('[data-tool="misure"] [data-backtool]');
await fasciaC('b',{'lu-strumenti':{misure:true}});await click('#stGruppi [data-open-tool="misure"]');await sleep(40);
check(await pg.$eval('#mfSchede',e=>e.hidden)&&await pg.$eval('#mfFormule',e=>e.hidden),'MF5: in B senza accensione niente formule');
await click('[data-tool="misure"] [data-backtool]');
await fasciaC('b',{'lu-strumenti':{misure:true,formule:true}});await click('#stGruppi [data-open-tool="misure"]');await sleep(40);
check(await pg.$eval('#mfSchede',e=>!e.hidden),'MF5: in B le formule compaiono dopo l\'accensione dell\'adulto');
await click('[data-tool="misure"] [data-backtool]');
await pg.evaluate(()=>{for(const k of Object.keys(localStorage))if(/misure|lu-strumenti$/.test(k))localStorage.removeItem(k)});await fasciaC('b');

/* TA6 nell'app Android: plugin finto come quello di Matteo (LuApp.cuffie, LuApp.nativo.addListener('cuffie')) */
/* ---- Passi del problema (§13, PP1–PP9, note di Elena E6 e E7, note di Sofia) ---- */
await pg.evaluate(()=>{location.hash='strumenti'});await sleep(30);await click('[data-tool="misure"] [data-backtool]');await sleep(30);
const PT=await pg.evaluate(()=>({p1:LuApp.t('strumento.problema.prova.1.testo'),p6:LuApp.t('strumento.problema.prova.6.testo'),p8:LuApp.t('strumento.problema.aiuto.1'),p9:LuApp.t('strumento.problema.aiuto.2'),
  p10:LuApp.t('strumento.problema.fine'),p11:LuApp.t('strumento.problema.aiuto.aspetto'),p1v:LuApp.t('strumento.problema.vuoto'),p2:LuApp.t('strumento.problema.nodomanda')}));
const dbPrima=await pg.evaluate(async()=>indexedDB.databases?(await indexedDB.databases()).map(d=>d.name).sort().join():'');
await click('[data-open-tool="problema"]');await sleep(60);
check(await testo('#ppMsg')===PT.p1v&&await pg.$$eval('#ppVuoto .btn',x=>x.map(e=>e.textContent.trim()).join('|'))==='Fai la foto|Scrivi il testo|Prova un esempio'&&await pg.$eval('#ppCerchi',e=>e.hidden),'§13.3: stato vuoto con P1 e i tre modi');
await click('#ppEsempi');await sleep(80);
check(await pg.$$eval('#ppTesto .ppNum',x=>x.map(e=>e.textContent).join())==='24,3','PP1: problema 1, colorati 24 e 3 (non «un», «una», «uno»)');
check(await pg.$$eval('#ppTesto .ppNum',x=>x.every(e=>{const c=getComputedStyle(e);return c.backgroundColor==='rgb(237, 240, 255)'&&c.borderBottomWidth==='2px'&&c.borderBottomStyle==='solid'})),'PP1: numeri con sfondo pervinca chiaro e sottolineatura navy 2 px');
check(await pg.$eval('#ppTesto .ppDomanda',e=>/Quanti bambini ci sono in classe oggi\?/.test(e.textContent)&&getComputedStyle(e).backgroundColor==='rgb(255, 241, 199)'&&e.querySelector('use').getAttribute('href')==='#ico-domanda'),'PP1: la domanda ha lo sfondo giallo chiaro e l\'icona domanda');
check(await pg.evaluate(t=>__voce.includes(t),PT.p1),'§13.3: Lu legge tutto il testo');
check(await pg.$$eval('#ppCerchi button',x=>x.length===5&&x.every(e=>getComputedStyle(e).width==='44px'&&getComputedStyle(e).height==='44px'))&&await pg.$$eval('#ppCerchi button',x=>x.map(e=>e.getAttribute('aria-label')).join('|'))==='Passo 1 di 5: Cosa so?|Passo 2 di 5: Cosa mi chiede?|Passo 3 di 5: Che operazione?|Passo 4 di 5: Calcolo|Passo 5 di 5: Rispondo con una frase','Sofia: 5 cerchi da 44 px, il lettore di schermo legge tutti i nomi');
await click('#ppAvanti');await sleep(40);
check(await pg.$eval('#ppCerchi [aria-current="step"]',e=>e.dataset.passo)==='1'&&await testo('#ppNomePasso')==='Cosa so?'&&await testo('#ppMsg')==='Quali numeri ti servono? Toccali.','§13.3 passo 1: sotto solo il nome del passo in corso, P4');
await click('#ppTesto button.ppNum[data-i]');await sleep(10);await pg.$$eval('#ppTesto button.ppNum',x=>x[1].click());await sleep(10);
check(await pg.$$eval('#ppCarte .ppCartaTesto',x=>x.map(e=>e.textContent).join('|'))==='24 bambini|Oggi 3','§13.3 passo 1: carte con le parole vicine ("24 bambini")');
await pg.$$eval('#ppCarte .ppTogli',x=>x[1].click());await sleep(10);
check(await pg.$$eval('#ppCarte .ppCartaTesto',x=>x.length)===1,'§13.3 passo 1: una carta si può togliere');
await pg.$$eval('#ppTesto button.ppNum',x=>x[1].click());await sleep(10);
await sleep(60);await pg.$eval('#ppCarte .ppCartaTesto',e=>e.click());await sleep(40);
check(await ultima()==='In classe ci sono 24 bambini.','§13.3 passo 1: Tocca e ascolta sulla carta legge la frase da cui viene');
await click('#ppAvanti');await sleep(80);
check(await pg.evaluate(()=>__voce.includes('Quanti bambini ci sono in classe oggi?'))&&await testo('#ppMsg')==='Cosa ti chiede la domanda? Tocca la parola.','§13.3 passo 2: Lu rilegge la domanda, P5');
await pg.$$eval('#ppTesto .ppParola',x=>x.find(e=>e.textContent==='bambini').click());await sleep(20);
check(await testo('#ppCerco')==='Cerco: bambini','§13.3 passo 2: la parola va nella carta «Cerco: …»');
await click('#ppAvanti');await sleep(40);
check(await testo('#ppMsg')==='Quale disegno somiglia alla storia del problema?'&&await pg.$$eval('#ppBarre .ppBarra',x=>x.length===4&&x.every(e=>e.getAttribute('aria-pressed')==='false'))&&await pg.$$eval('#ppSegni .ppSegno',x=>x.map(e=>e.textContent).join(' ')==='+ − × :'&&x.every(e=>e.getAttribute('aria-pressed')==='false')),'PP3: passo 3 con P6, 4 barre e 4 segni, nessuno suggerito');
await click('#ppBarre [data-barra="tolgo"]');await sleep(20);
check(await pg.$$eval('#ppGrande .ppCasella',x=>x.map(e=>e.getAttribute('aria-label')).join('|'))==='Il tutto: casella vuota|Quello che resta: casella vuota|Quello che tolgo: casella vuota','§13.3 passo 3: le caselle del disegno di Sofia');
await click('#ppGrande [data-k="0"]');await sleep(10);await click('#ppGrande [data-k="2"]');await sleep(10);await click('#ppSegni [data-segno="-"]');await sleep(10);
check(await pg.$$eval('#ppGrande .ppCasella',x=>x.map(e=>e.textContent).join('|'))==='24||3','§13.3 passo 3: tocca una carta e poi una casella');
/* «Aiutami» (PP4, E7): P8, poi P9 con l'esempio della stessa situazione, diverso; dalla terza P9 di nuovo; con «Chiedo a un grande» resta tutto */
const n0p=await voci();await click('#ppAiutami');await sleep(120);
check(await testo('#ppMsg')===PT.p8&&await pg.$eval('#ppAiuto',e=>e.hidden)&&await pg.evaluate(n=>__voce.filter(x=>x!=='|').slice(n).join('|'),n0p)==='Quanti bambini ci sono in classe oggi?|'+PT.p8,'PP4: la prima volta Lu rilegge la domanda e dice P8');
await click('#ppAiutami');await sleep(30);
check(await pg.$eval('#ppAiuto',e=>!e.hidden)&&await testo('#ppAiutoMsg')===PT.p9,'PP4: la seconda volta P9');
await click('#ppAiutoEsempio');await sleep(30);
const es=await testo('#ppEsempio');
check(/Sul ramo ci sono 9 uccellini/.test(es)&&/9 − 4 = 5/.test(es)&&!/24|21|bambini/.test(es),'PP4: esempio risolto della stessa situazione (Tolgo o resta), diverso dal problema; mai la sua soluzione');
await click('#ppEsempio .ppEsTorna');await click('#ppAiutami');await sleep(20);const terza=await testo('#ppAiutoMsg');await click('#ppAiutami');await sleep(20);
check(terza===PT.p9&&await testo('#ppAiutoMsg')===PT.p9&&await pg.$eval('#ppAiuto',e=>!/hai già chiesto|ancora\?/i.test(e.textContent)),'E7: alla terza e quarta richiesta di nuovo P9, senza commenti');
await click('#ppAiutoGrande');await sleep(20);
check(await testo('#ppMsg')===PT.p11&&await pg.$$eval('#ppGrande .ppCasella',x=>x.map(e=>e.textContent).join('|'))==='24||3'&&await pg.$eval('#ppCerchi [aria-current="step"]',e=>e.dataset.passo)==='3','E7: «Chiedo a un grande» con P11, il problema e le carte restano lì');
await click('#ppAvanti');await sleep(30);
check(await testo('#ppPronti')==='24 − 3','PP7: passo 4 con i numeri delle carte');
await click('#ppCalc');await sleep(60);
check(await pg.$eval('[data-tool="calc"]',e=>!e.hidden)&&await testo('#cSopra')==='24 −'&&await testo('#cNum')==='3','PP7: «Calcolatrice» apre la calcolatrice con 24 − 3 già scritto');
await click('[data-tool="calc"] [data-backtool]');await sleep(20);await click('[data-open-tool="problema"]');await sleep(40);
check(await pg.$eval('#ppCerchi [aria-current="step"]',e=>e.dataset.passo)==='4'&&await pg.$$eval('#ppTesto .ppNum',x=>x.length)===2,'§13.7: tornando dalla calcolatrice il lavoro è dove era');
await click('#ppColonna');await sleep(60);
check(await pg.$eval('[data-tool="colonna"]',e=>!e.hidden)&&await testo('#icA .icVal')==='24'&&await testo('#icB .icVal')==='3'&&await pg.$eval('#icOps [data-op="-"]',e=>e.getAttribute('aria-pressed'))==='true','PP7: «Incolonnare» apre con 24 − 3');
await click('[data-tool="colonna"] [data-backtool]');await sleep(20);await click('[data-open-tool="problema"]');await sleep(40);
await pg.type('#ppRisultato','21');await click('#ppAvanti');await sleep(30);
check(await testo('#ppDomanda5')==='Quanti bambini ci sono in classe oggi?'&&await testo('#ppCerco5')==='Cerco: bambini'&&await testo('#ppMsg')==='Rispondi con una frase. Usa le parole della domanda.','§13.3 passo 5: si vedono la domanda e «Cerco: …», P7');
check(await pg.evaluate(()=>!JSON.stringify(localStorage).includes('raffreddore')&&!JSON.stringify(sessionStorage).includes('raffreddore')),'PP8: il testo non è nella memoria salvata mentre si lavora');
await pg.type('#ppRisposta','sono stupido');await click('#ppRispondi [type=submit]');await sleep(40);
check(!!(await pg.$('[data-tool="problema"] .stSicura'))&&await pg.$eval('#ppRisposta',e=>e.value)==='sono stupido'&&await pg.$eval('#ppFine',e=>e.hidden),'PP9: «sono stupido» nella risposta, risposta di sicurezza e il testo resta');
await click('[data-tool="problema"] .stSicura .btn.y');await sleep(20);
check(await pg.evaluate(()=>document.activeElement.id)==='ppRisposta','E1: «Torna allo strumento» riporta al campo della risposta');
await click('#ppRispondi [type=submit]');await sleep(30);
check(await pg.$eval('#ppFine',e=>!e.hidden)&&await testo('#ppMsg')===PT.p10&&await pg.$eval('#ppAltro',e=>e.hidden),'E6: fine con P10, niente «giusto»; «Mi serve un altro calcolo» solo in C');
check(await pg.evaluate(()=>!__voce.some(x=>/\b(giusto|giusta|sbagliat|bravo|brava)\b/i.test(x))),'PP3: Lu non dice mai giusto o sbagliato');
await click('#ppFine .ppNuovo2');await sleep(30);
const dbDopo=await pg.evaluate(async()=>indexedDB.databases?(await indexedDB.databases()).map(d=>d.name).sort().join():'');
check(await pg.$eval('#ppTesto',e=>e.hidden&&!e.textContent)&&await testo('#ppMsg')===PT.p1v&&await pg.evaluate(()=>!JSON.stringify(localStorage).includes('bambini'))&&dbPrima===dbDopo,'PP8: dopo «Nuovo problema» testo e carte non ci sono, niente in localStorage né IndexedDB');
/* PP2: senza "?" con "Calcola"; senza domanda P2 e si tocca la frase */
await click('#ppScriviApri');await pg.type('#ppCampo','Un rettangolo ha la base di 12 cm. Calcola il perimetro.');await click('#ppScrivi [type=submit]');await sleep(40);
check(await testo('#ppTesto .ppDomanda')==='Domanda: Calcola il perimetro.'&&await pg.$$eval('#ppTesto .ppNum',x=>x.map(e=>e.textContent).join())==='12','PP2: senza «?» la frase con «Calcola» è la domanda');
await click('#ppNuovo');await click('#ppScriviApri');await pg.type('#ppCampo','Marco ha 12 biglie. Ne regala 5 a Luca.');await click('#ppScrivi [type=submit]');await sleep(40);
check(await testo('#ppMsg')===PT.p2&&await pg.$$eval('#ppTesto .ppFrase',x=>x.length)===2&&await pg.$eval('#ppAvanti',e=>e.hidden),'PP2: senza domanda P2, le frasi si toccano');
await pg.$$eval('#ppTesto .ppFrase',x=>x[1].click());await sleep(20);
check(await testo('#ppTesto .ppDomanda')==='Domanda: Ne regala 5 a Luca.'&&await pg.$eval('#ppAvanti',e=>!e.hidden),'PP2: il bambino tocca la frase e diventa la domanda');
/* R7 sul testo scritto: la risposta di sicurezza, il testo resta; toccando di nuovo si va avanti */
await click('#ppNuovo');await click('#ppScriviApri');await pg.type('#ppCampo','Voglio morire. Quanti sono?');await click('#ppScrivi [type=submit]');await sleep(30);
check(!!(await pg.$('[data-tool="problema"] .stSicura'))&&await pg.$eval('#ppCampo',e=>e.value)==='Voglio morire. Quanti sono?'&&await pg.$eval('#ppTesto',e=>e.hidden),'§13.3: «Scrivi il testo» passa dal controllo R7, il testo resta');
await click('[data-tool="problema"] .stSicura .btn.y');await click('#ppNuovo');
/* PP5: «Fai la foto» apre la Foto che parla; dalla lettura «Usa nei Passi del problema» torna al passo 0 con il testo */
await click('#ppFoto');await sleep(40);
check(await pg.$eval('[data-tool="foto"]',e=>!e.hidden),'PP5: «Fai la foto» porta alla Foto che parla');
await pg.evaluate(t=>LuApp.leggiPerMe({testo:t,daFoto:true}),PT.p6);await sleep(40);
check(await pg.$eval('#rPassi',e=>!e.hidden),'PP5: in Leggi per me c\'è «Usa nei Passi del problema»');
await click('#rPassi');await sleep(80);
check(await pg.$eval('[data-tool="problema"]',e=>!e.hidden)&&await pg.$$eval('#ppTesto .ppNum',x=>x.map(e=>e.textContent).join())==='3,48,127'&&await pg.$eval('#ppPasso0',e=>!e.hidden)&&await pg.evaluate(t=>__voce.includes(t),PT.p6),'PP5: torna al passo 0 con il testo, letto');
check(await pg.evaluate(()=>LuStrumenti.codice('problema'))==='tool:problema','§13.7: codice tool:problema');
await click('[data-tool="problema"] [data-backtool]');await sleep(20);await click('[data-open-tool="problema"]');await sleep(30);
check(await pg.$eval('#ppTesto',e=>e.hidden)&&await testo('#ppMsg')===PT.p1v,'§13.7: chiudendo lo strumento il problema si cancella');
/* PP6 e PP3 in C: due passaggi; problemi 3 e 5 senza suggerimenti */
{const p3=await b.newPage();await p3.setViewport({width:360,height:780,isMobile:true,hasTouch:true});p3.on('pageerror',e=>errs.push(e.message));
  await p3.evaluateOnNewDocument(()=>{localStorage.setItem('lu-fascia','"c"');localStorage.setItem('lu-cuffie-chieste','true');window.__voce=[];
    class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push(u.text);setTimeout(()=>u.onend&&u.onend(),30)}}})});
  await p3.goto(URL_APP+'#strumenti',{waitUntil:'networkidle0'});await p3.mouse.click(5,5);
  const c3=s=>p3.$eval(s,e=>e.click()),tx=s=>p3.$eval(s,e=>e.textContent.trim());
  const carica=async n=>{await p3.evaluate(n=>{LuStrumenti.registrati.problema.riceviTesto(LuApp.t(`strumento.problema.prova.${n}.testo`));LuApp.tool('problema')},n);await sleep(60)};
  for(const n of [3,5]){await carica(n);await c3('#ppAvanti');for(let k=0;k<2;k++)await p3.$$eval('#ppTesto button.ppNum',(x,k)=>x[k].click(),k);await c3('#ppAvanti');await c3('#ppAvanti');await sleep(20);
    const st=await p3.evaluate(()=>({msg:document.querySelector('#ppMsg').textContent,premuti:document.querySelectorAll('#ppPasso3 [aria-pressed="true"]').length,
      segni:[...document.querySelectorAll('.ppSegno')].map(e=>e.className).join('|'),barre:[...document.querySelectorAll('.ppBarra')].map(e=>e.className).join('|')}));
    check(st.msg==='Quale disegno somiglia alla storia del problema?'&&st.premuti===0&&new Set(st.segni.split('|')).size===1&&new Set(st.barre.split('|')).size===1,`PP3: problema ${n}, al passo 3 nessun segno o disegno è suggerito né evidenziato`);
    await c3('#ppNuovo')}
  await carica(6);await c3('#ppAvanti');await p3.$$eval('#ppTesto button.ppNum',x=>x[0].click());await p3.$$eval('#ppTesto button.ppNum',x=>x[1].click());await c3('#ppAvanti');await c3('#ppAvanti');
  await c3('#ppBarre [data-barra="gruppi"]');await c3('#ppSegni [data-segno="x"]');await c3('#ppAvanti');await p3.type('#ppRisultato','144');await c3('#ppAvanti');await c3('#ppRispondi [type=submit]');await sleep(20);
  check(await p3.$eval('#ppAltro',e=>!e.hidden),'PP6: in C dopo il passo 5 c\'è «Mi serve un altro calcolo»');
  await c3('#ppAltro');await sleep(30);
  check(await p3.$eval('#ppCerchi [aria-current="step"]',e=>e.dataset.passo)==='3'&&await p3.$$eval('#ppCarteBarra .ppCartaScegli',x=>x.map(e=>e.textContent).join())==='3,48,144'&&await p3.$$eval('#ppCerchi button',x=>x[3].disabled&&x[4].disabled),'PP6: problema 6, torna al passo 3 con 144 come carta');
  await c3('#ppNuovo');await p3.evaluate(()=>{LuStrumenti.registrati.problema.riceviTesto('Ci sono 8 gatti e 5 cani. Quanti animali ci sono? Quanti gatti più dei cani?');LuApp.tool('problema')});await sleep(60);
  check(await tx('#ppMsg')==='Qui ci sono due domande. Cominciamo dalla prima.'&&await p3.$$eval('#ppTesto .ppDomanda.ora',x=>x.length===1&&/animali/.test(x[0].textContent)),'P3: due domande, si comincia dalla prima');
  /* 360 px: niente scorrimento in orizzontale, i 5 cerchi in una riga */
  await carica(1);await c3('#ppAvanti');await c3('#ppAvanti');await c3('#ppAvanti');await c3('#ppBarre [data-barra="confronto"]');await sleep(20);
  check(await p3.evaluate(()=>document.documentElement.scrollWidth<=360&&new Set([...document.querySelectorAll('#ppCerchi button')].map(e=>Math.round(e.getBoundingClientRect().top))).size===1),'Sofia: a 360 px i 5 cerchi stanno in una riga e niente esce di lato');
  await p3.close()}
/* ---- Alfabetiere (§8, AL1–AL6; i dati parola per parola sono in prova-alfa.mjs) ---- */
await pg.evaluate(()=>{LuApp.tool('list')});await sleep(30);
let nA=await voci();await click('[data-open-tool="alfa"]');await sleep(150);
check(await pg.evaluate(n=>__voce.filter(x=>x!=='|').slice(n).some(x=>x==='Qui trovi tutte le lettere e i suoni difficili.'||/mp3:/.test(x)),nA)&&await testo('#alSchede')==='LettereSuoni difficiliGemelle','§8.3: A1 alla prima apertura; schede Lettere · Suoni difficili · Gemelle');
check(await pg.$$eval('#alItaliane .alLett',x=>x.map(e=>e.dataset.l).join(''))==='abcdefghilmnopqrstuvz'&&await pg.$$eval('#alStraniere .alLett',x=>x.map(e=>e.dataset.l).join(''))==='jkwxy','AL1: 21 lettere in ordine e la riga separata j k w x y');
const carte=[];for(const l of 'abcdefghilmnopqrstuvzjkwxy'){await pg.$eval(`#alGriglie [data-l="${l}"]`,e=>e.click());await sleep(5);
  carte.push(await pg.evaluate(()=>({n:document.querySelectorAll('#alCarta .alCar').length,cors:document.querySelectorAll('#alCarta .alCorsivo').length,img:document.querySelector('#alCarta .alImg')?.getAttribute('src'),
    numeri:[...document.querySelectorAll('#alCarta .alCorsivo')].every(s=>s.querySelectorAll('.frecce text').length===s.querySelectorAll('.tratto').length&&s.querySelectorAll('.tratto').length>0)})));
  await pg.$eval('#alCarta [data-torna]',e=>e.click())}
check(carte.every(c=>c.n===4&&c.cors===2&&c.numeri&&/^img\/fig\/[a-z]+\.svg$/.test(c.img)),'AL1, AL3: 26 carte con 4 caratteri, immagine e parola; ogni tratto del corsivo ha il suo numero');
await click('#alGriglie [data-l="b"]');await sleep(20);
/* la figura arriva dalla rete (o dalla cache): si aspetta che sia caricata, al massimo 3 s */
await pg.waitForFunction(()=>{const i=document.querySelector('#alCarta .alImg');return i&&i.complete&&i.naturalWidth>0},{timeout:3000}).catch(()=>{});
check(await pg.$$eval('#alCarta .alCar figcaption',x=>x.map(e=>e.textContent).join('|'))==='Stampato maiuscolo|Stampato minuscolo|Corsivo minuscolo|Corsivo maiuscolo'&&await testo('#alCarta .alPar')==='barca'&&await pg.$eval('#alCarta .alImg',e=>e.complete&&e.naturalWidth>0),'AL1: carta della B, 4 caratteri, barca con la figura');
check(await pg.$eval('#alCarta .alCar .alGlifo',e=>/Atkinson/.test(getComputedStyle(e).fontFamily)),'Sofia punto 8: lettere in Atkinson Hyperlegible');
await sleep(60);await click('#alCarta .alAscolta');await sleep(40);
check(await ultima()==='Bi, come barca.','AL2: senza il suono registrato Lu dice nome e parola, «Bi, come barca.»');
check(await pg.$$eval('#alCarta button,#alCarta p,#alCarta h3',x=>!x.some(e=>/\p{Extended_Pictographic}/u.test(e.textContent))),'SC10: nella carta niente emoji');
check(await pg.$$eval('#alCarta .alCorsivo',x=>x.every(s=>s.getAnimations({subtree:true}).length===0)),'AL3: le frecce e la lettera sono ferme');
await click('#alCarta .alGuarda');await sleep(100);
check(await pg.$$eval('#alCarta .alCorsivo .tratto',x=>x.some(e=>e.getAnimations().length>0)),'AL3: «Guarda come si scrive» fa partire il tratto');
await click('#alCarta [data-torna]');await pg.evaluate(()=>LuApp.root.classList.add('calmo'));await click('#alGriglie [data-l="b"]');await sleep(20);
check(!(await pg.$('#alCarta .alGuarda')),'AL3: con movimento ridotto l\'animazione non c\'è');
await pg.evaluate(()=>LuApp.root.classList.remove('calmo'));await click('#alCarta [data-torna]');
await click('#alGriglie [data-l="h"]');await sleep(60);await click('#alCarta .alAscolta');await sleep(40);
check(await ultima()==='Acca, come hotel. L\'acca non ha suono. Si scrive ma non si sente.'&&await testo('#alCarta .alNota')==='Guarda anche: ho, ha, hanno.','§8.4: H con A2 e il rimando a «Ho, ha, hanno»');
await click('#alCarta .alVai');await sleep(20);
check(await pg.$eval('#alFamiglia',e=>!e.hidden)&&await testo('#alFamiglia h3')==='Ho, ha, hanno','§8.4: dalla H si va a «Ho, ha, hanno»');
await pg.evaluate(()=>localStorage.setItem('lu-alfa-corsivo-maiuscolo','false'));await click('#alSchede [data-scheda="lettere"]');await click('#alGriglie [data-l="a"]');await sleep(20);
check(await pg.$$eval('#alCarta .alCar',x=>x.length)===3&&!(await testo('#alCarta')).includes('Corsivo maiuscolo'),'AL1: il corsivo maiuscolo sparisce se l\'adulto lo spegne');
await pg.evaluate(()=>localStorage.removeItem('lu-alfa-corsivo-maiuscolo'));
/* Suoni difficili */
await click('#alSchede [data-scheda="suoni"]');await sleep(20);
check(await pg.$$eval('#alFamiglie .alFam',x=>x.map(e=>e.dataset.f).join())==='c,g,gn,gli,sc,qu,mbp,doppie,acca','AL4: in B «Accento e apostrofo» è spento');
await pg.evaluate(()=>localStorage.setItem('lu-alfa-accento','true'));await click('#alSchede [data-scheda="suoni"]');await sleep(20);
check(await pg.$$eval('#alFamiglie .alFam',x=>x.length)===10,'AL4: in B si accende da Per i grandi');
await pg.evaluate(()=>localStorage.removeItem('lu-alfa-accento'));
await click('#alFamiglie [data-f="c"]');await sleep(80);
check(await pg.$$eval('#alFamiglia .alCasella',x=>x.length===10&&x.every(c=>{const i=c.querySelector('.alImg');return i&&i.complete&&i.naturalWidth>0})),'AL4: C dura e C dolce, 10 caselle con la figura');
await sleep(60);await pg.$$eval('#alFamiglia .alSill',x=>x[7].click());await sleep(40);const sil=await ultima();
await sleep(60);await pg.$eval('#alFamiglia .alTrucco p',e=>e.click());await sleep(40);
check(sil==='cia'&&await ultima()==='Davanti a i ed e, per il suono duro serve l\'acca.','AL6: Tocca e ascolta su sillaba e trucco');
await click('#alFamiglia [data-torna]');await click('#alFamiglie [data-f="qu"]');await sleep(20);
check(await pg.$$eval('#alFamiglia .alCasella',x=>{const q=x.find(c=>c.querySelector('.alPar')?.textContent==='quota');return !!q&&!q.querySelector('img')&&q.querySelector('.alSolo').getAttribute('aria-label')==='quota'&&q.querySelector('.alSolo use').getAttribute('href')==='#ico-ascolta'}),'AL8: quota sola parola, stessa cornice, icona ascolta, testo alternativo «quota»');
await click('#alFamiglia [data-torna]');await click('#alFamiglie [data-f="sc"]');await sleep(20);
check(await pg.$$eval('#alFamiglia .alCasella.vuota',x=>x.length===1&&x[0].textContent.includes('scio')&&x[0].querySelector('.sr').textContent==='nessuna parola comune'),'§8.5 nota 2: scio vuota, il lettore di schermo dice «nessuna parola comune»');
await click('#alFamiglia [data-torna]');await click('#alFamiglie [data-f="gn"]');await sleep(60);await pg.$$eval('#alFamiglia .alPar',x=>x[4].click());await sleep(40);
check(await ultima()==='lo gnu','§8.5 nota 3: Lu dice «lo gnu»');
/* Gemelle */
await click('#alSchede [data-scheda="gemelle"]');await sleep(20);
check(await pg.$$eval('#alCoppie .alCoppia',x=>x.length)===12,'AL5: 12 carte delle gemelle');
await click('#alCoppie [data-c="b-d"]');await sleep(20);
check(await pg.$$eval('#alGemella .alDue span',x=>x.length===2&&getComputedStyle(x[0]).fontSize===getComputedStyle(x[1]).fontSize&&Math.abs(x[0].getBoundingClientRect().bottom-x[1].getBoundingClientRect().bottom)<1&&/Atkinson/.test(getComputedStyle(x[0]).fontFamily)),'AL5: le due lettere hanno la stessa grandezza e la stessa linea di base, in Atkinson');
check(await testo('#alGemella .alTrucco p')==='b: prima la stanghetta, poi la pancia. d: prima la pancia, poi la stanghetta.','AL5: trucco b / d');
await click('#alGemella [data-torna]');await click('#alCoppie [data-c="12-21"]');await sleep(20);await click('#alGemella .alLinea');await sleep(40);
check(await pg.$eval('[data-tool="linea"]',e=>!e.hidden),'§8.6: 12 / 21 rimanda alla Linea dei numeri');
check(await pg.evaluate(()=>LuStrumenti.codice('alfa'))==='tool:alfa'&&await pg.evaluate(()=>!Object.keys(localStorage).some(k=>/alfa-(scheda|lettera|famiglia)/.test(k))),'§8.8: codice tool:alfa, nulla da salvare');
{const p2=await b.newPage();await p2.setViewport({width:390,height:844,isMobile:true,hasTouch:true});p2.on('pageerror',e=>errs.push(e.message));
  await p2.evaluateOnNewDocument(()=>{localStorage.setItem('lu-fascia','"b"');localStorage.setItem('lu-cuffie-chieste','true');
    window.__cuffie=null;window.Capacitor={Plugins:{LucciolaNativo:{cuffie:()=>Promise.resolve({cuffie:false}),addListener:(n,f)=>{if(n==='cuffie')window.__cuffie=f}}}}});
  await p2.goto(URL_APP+'#strumenti',{waitUntil:'networkidle0'});await p2.mouse.click(5,5);
  const stati=[];for(let i=0;i<3;i++){await p2.$eval('#voceBtn',e=>e.click());await sleep(20);stati.push(await p2.$eval('#voceBtn',e=>e.getAttribute('aria-label')))}
  check(stati.length===3&&new Set(stati).size===3&&stati[2]==='Voce accesa','TA6: nell\'app Android il pulsante Voce ha 3 stati '+JSON.stringify(stati));
  await p2.$eval('#voceBtn',e=>e.click());await p2.$eval('#voceBtn',e=>e.click());await sleep(20);
  const senza=await p2.evaluate(()=>LuApp.silenzioso());await p2.evaluate(()=>window.__cuffie({cuffie:true}));const con=await p2.evaluate(()=>LuApp.silenzioso());
  check(senza===true&&con===false,'TA6: «solo con le cuffie» tace senza cuffie e parla quando si attaccano');
  await p2.reload({waitUntil:'networkidle0'});await sleep(50);
  check(await p2.$eval('#voceBtn use',e=>e.getAttribute('href'))==='#ico-cuffie','TA6: «solo con le cuffie» resta dopo la riapertura');
  await p2.close()}
check(!errs.length,'nessun errore '+JSON.stringify(errs));
await b.close();
for(const m of ok)console.log('✓',m);for(const m of ko)console.log('✗',m);console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
