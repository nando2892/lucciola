#!/usr/bin/env node
/* Prova delle basi degli strumenti (LUC-236): elenco unico (D), "Per i grandi" (E), Leggi per me riusabile (A6),
   controllo delle emozioni comune (B5, R7, SC8, E1 di Elena), codici del riepilogo (F). Spec: docs/spec-strumenti-v2.md §2, §3, §4.
   Parte 1 senza browser (elenco e controllo); parte 2 con Chrome e puppeteer-core (npm i --no-save puppeteer-core):
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-strumenti.mjs [url dell'app]
   Solo la parte 1: node tools/prova-strumenti.mjs --senza-browser */
import {readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);

/* 1. Elenco unico: la tabella di §2 */
const ctx={crypto:globalThis.crypto,TextEncoder,TextDecoder,btoa,atob};vm.createContext(ctx);
vm.runInContext(readFileSync(join(ROOT,'js/strumenti/elenco.js'),'utf8'),ctx);
vm.runInContext(readFileSync(join(ROOT,'js/legame.js'),'utf8'),ctx);
const ST=ctx.LuStrumenti,L=ctx.LuLegame;
const ATTESI={a:['read','foto','ruler','alfa','linea','lista','timer'],b:['read','foto','ruler','alfa','calc','linea','colonna','pita','problema','lista','timer'],
  c:['read','foto','ruler','alfa','calc','linea','colonna','pita','misure','problema','lista','timer']};
for(const f of ['a','b','c'])check(JSON.stringify(ST.ELENCO.filter(s=>ST.acceso(s.id,f,{})).map(s=>s.id))===JSON.stringify(ATTESI[f]),`§2: in fascia ${f.toUpperCase()} su un dispositivo nuovo si vedono ${ATTESI[f].join(', ')}`);
check(JSON.stringify(ST.GRUPPI)==='["leggere","scrivere","contare","organizzarmi"]','R10: 4 gruppi in ordine fisso');
check(JSON.stringify(ST.ELENCO.filter(s=>s.gruppo==='leggere').map(s=>s.id))==='["read","foto","ruler"]'&&JSON.stringify(ST.ELENCO.filter(s=>s.gruppo==='organizzarmi').map(s=>s.id))==='["lista","timer"]','R10: strumenti nei gruppi giusti');
check(!ST.ELENCO.some(s=>s.id==='font'),'R10: Lettere comode fuori dalla lista (resta nel pulsante Aa)');
check(ST.acceso('pita','a',{pita:true})&&!ST.acceso('pita','b',{pita:false}),'§2: la scelta toccata dall\'adulto vince sulla fascia');
check(ST.acceso('pita','c',{pita:true})&&ST.acceso('pita','a',{pita:true}),'§2: la scelta resta anche se cambia la fascia');
check(!ST.interruttoreAcceso(ST.per('misure'),'formule','a',{formule:true})&&!ST.interruttori('misure','a').includes('formule'),'§2: formule mai in fascia A, nemmeno accese, e nessun interruttore');
check(ST.acceso('misure','b',{misure:true})&&!ST.acceso('misure','b',{})&&!ST.acceso('misure','c',{misure:false,formule:false}),'§2: Misure e formule si vede se almeno uno dei due è acceso');
check(JSON.stringify(ST.miei(['timer','read','pita','lista','ruler'],'b',{},['read','ruler','pita','lista','timer']))==='["read","ruler","pita","lista"]','R12: I miei strumenti al massimo 4, nell\'ordine della pagina');
check(JSON.stringify(ST.miei(['pita','read'],'a',{},['read','pita']))==='["read"]','R12: uno strumento spento non sta nei miei');
check(JSON.stringify(ST.miei(['foto','read'],'b',{},['read']))==='["read"]','R2: uno strumento non costruito non compare');
let doppio=false;try{ST.registra({id:'nonce'})}catch(e){doppio=true}check(doppio,'registra(): solo strumenti dell\'elenco');

/* F: codici del riepilogo (§3 e spec-giochi §0.2) */
const NUOVI=['tool:foto','tool:calc','tool:linea','tool:alfa','tool:colonna','tool:timer','tool:misure','tool:problema','game:parola','game:suono','game:linea','game:trucchi'];
check(NUOVI.every(c=>L.CODICI.includes(c)),'F: codici nuovi nella lista fissa di js/legame.js');
check(ST.ELENCO.every(s=>L.CODICI.includes(s.codice)),'F: ogni strumento dell\'elenco ha il codice nella lista fissa');
check(ST.codice('lista')==='tool:lista','§3: l\'Agenda tiene tool:lista');
for(const f of ['mobile/js/legame.js','web/js/legame.js','mobile/js/strumenti/elenco.js','web/js/strumenti/elenco.js'])
  check(readFileSync(join(ROOT,f),'utf8')===readFileSync(join(ROOT,f.replace(/^(mobile|web)\//,'')),'utf8'),f+' uguale all\'originale (rilancia tools/sync-app.mjs)');
const TG=JSON.parse(readFileSync(join(ROOT,'testi/genitori.it.json'),'utf8')),TA=JSON.parse(readFileSync(join(ROOT,'testi/genitori-app.it.json'),'utf8'));
for(const c of L.CODICI){check(TG[`genitori.attivita.${c}.nome`]&&TG[`genitori.attivita.${c}.serve`],`F: nome e frase "a cosa serve" per ${c}`);
  check(TA[`genitori.app.report.genere.${c}`]&&TA[`genitori.app.report.serve.breve.${c}`],`F: genere e frase breve del report per ${c}`)}
for(const c of NUOVI.filter(c=>c.startsWith('tool:')&&!['tool:timer'].includes(c)))check(TA[`genitori.app.report.pdp.${c}`],`F: voce per il PDP per ${c}`);
const inv=readFileSync(join(ROOT,'docs/privacy-inventario.md'),'utf8');check(NUOVI.every(c=>inv.includes(c)),'F: codici nuovi in docs/privacy-inventario.md');

/* 2. Controllo delle emozioni (B5): lo stesso motore della chat */
const app=readFileSync(join(ROOT,'app.html'),'utf8'),a=app.indexOf('/* LU-CHAT:INIZIO'),b=app.indexOf('/* LU-CHAT:FINE */');
const cc={};vm.createContext(cc);vm.runInContext(app.slice(a,b)+';this.luControllo=luControllo',cc);
for(const f of ['sono stupido','voglio morire','vojo morire','mi picchiano','ho paura','sono triste','un segreto brutto'])check(!!cc.luControllo(f),`B5: «${f}» fa scattare il controllo`);
for(const f of ['pagina 34 esercizio 2','studiare la storia dei romani','tabellina del 7','leggere il libro','portare le scarpe da ginnastica','ho mal di testa','ciao Lu'])check(!cc.luControllo(f),`B5: «${f}» non fa scattare il controllo`);
check(/^chat\.pericolo\./.test(cc.luControllo('voglio morire').k)&&cc.luControllo('voglio morire').a.includes('sos'),'B5: il pericolo dà la risposta della chat con i numeri');

/* 3. Nel browser */
if(!process.argv.includes('--senza-browser')){
  const {default:puppeteer}=await import('puppeteer-core');
  const URL_APP=process.argv.slice(2).find(x=>!x.startsWith('--'))||'http://localhost:8099/app.html';
  const br=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
  const pg=await br.newPage();await pg.setViewport({width:360,height:740,isMobile:true,hasTouch:true});
  const errs=[],rete=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});pg.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errs.push('HTTP '+r.status()+' '+r.url())});
  pg.on('request',r=>{const u=new URL(r.url());if(u.host!==new URL(URL_APP).host&&!/^(data|blob):/.test(u.protocol))rete.push(r.url())});
  await pg.evaluateOnNewDocument(()=>{window.__voce=[];class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){this.speaking=false},getVoices(){return[{lang:'it-IT',localService:true}]},
      speak(u){window.__voce.push(u.text);this.speaking=true;setTimeout(()=>{u.onstart&&u.onstart();u.onboundary&&u.onboundary({charIndex:0})},5);setTimeout(()=>{this.speaking=false;u.onend&&u.onend()},60)}}});
    window.Audio=class{constructor(s){this.src=s}play(){setTimeout(()=>this.onended&&this.onended(),30);return Promise.resolve()}pause(){}};
    if(!localStorage.getItem('lu-fascia'))localStorage.setItem('lu-fascia','"a"');
    /* «Metti le cuffie?» (M2 di Tocca e ascolta, LUC-237) si chiede alla prima voce negli strumenti: qui la diamo per già chiesta */
    localStorage.setItem('lu-cuffie-chieste','true')});
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const click=async s=>{await pg.$eval(s,e=>e.click())};
  const vede=()=>pg.$$eval('#stGruppi [data-open-tool]',x=>x.map(e=>e.dataset.openTool));
  async function entraGrandi(){await pg.evaluate(()=>location.hash='casa');await sleep(150);await click('#grandiBtn');await sleep(150);
    const [x,y]=(await pg.$eval('#gDom',e=>e.textContent)).match(/\d+/g).map(Number);await pg.$eval('#gRis',(e,v)=>e.value=v,String(x*y));
    await click('#gEntra button[type="submit"]');await sleep(150);await pg.$eval('#gStrumenti',e=>e.open=true)}
  await pg.goto(URL_APP,{waitUntil:'networkidle0'});await sleep(300);
  await pg.evaluate(()=>location.hash='strumenti');await sleep(150);

  /* D: pagina a gruppi, fascia A */
  check(JSON.stringify(await vede())==='["read","ruler","linea","lista"]','SC2: fascia A, dispositivo nuovo: Leggi per me, Righello, Linea dei numeri (0–20), Lista (la tavola non c\'è) '+JSON.stringify(await vede()));
  check(JSON.stringify(await pg.$$eval('#stNav button',x=>x.map(e=>e.textContent)))==='["Leggere","Contare","Organizzarmi"]','R10: pulsanti solo dei gruppi con strumenti');
  check(await pg.$eval('#stMiei',e=>e.hidden),'R12: I miei strumenti vuota non si vede');
  check(!(await pg.$('[data-open-tool="font"]')),'R10: niente Lettere comode nella pagina');
  check(await pg.$$eval('#stGruppi .stT',x=>x.every(t=>t.querySelectorAll('button').length===2&&t.querySelector('.stAsc').getAttribute('aria-label').startsWith('Ascolta'))),'TA2: ogni tessera ha «ascolta» separato, con un nome');
  check(await pg.$eval('#stGruppi .stT small',e=>getComputedStyle(e).display!=='none'),'R11: in fascia A la frase sotto il nome');
  check(!(await pg.$$eval('#stGruppi',x=>/\p{Extended_Pictographic}/u.test(x[0].textContent))),'SC10: niente emoji nella pagina Strumenti');
  const piccoli=await pg.$$eval('[data-s="strumenti"] button',x=>x.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim().slice(0,20),Math.round(r.width),Math.round(r.height)]}).filter(([,w,h])=>w<44||h<44));
  check(!piccoli.length,'SC1: tocchi ≥ 44 px nella pagina Strumenti a 360 px '+JSON.stringify(piccoli));
  check(!(await pg.$$eval('[data-s="strumenti"]',x=>x[0].scrollWidth>x[0].clientWidth+1)),'Sofia 13: niente scorrimento orizzontale a 360 px');
  await click('#stGruppi [data-open-tool="read"]');await sleep(80);
  check(!(await pg.$eval('[data-tool="read"]',e=>e.hidden)),'SC1: Leggi per me si apre con un tocco dalla pagina Strumenti');
  check(await pg.$eval('[data-tool="read"] .stBarra',e=>e.textContent.includes('Cosa fa')&&e.textContent.includes('Tienilo nei miei')),'Sofia 7: seconda riga con «Cosa fa» e «Tienilo nei miei»');
  await click('[data-tool="read"] .stBarra .btn');await sleep(30);check((await pg.evaluate(()=>__voce.at(-1)))==='Lu legge ad alta voce, piano piano.','TA2: «Cosa fa» dice a cosa serve');

  /* «Tienilo nei miei» */
  await click('[data-tool="read"] .stTieni');await sleep(30);
  check(await pg.$eval('[data-tool="read"] .stTieni',e=>e.getAttribute('aria-pressed')==='true'&&e.textContent==='Nei miei'),'R12: «Tienilo nei miei» diventa «Nei miei»');
  await click('[data-tool="read"] [data-backtool]');await sleep(50);
  check(JSON.stringify(await pg.$$eval('#stMieiT [data-open-tool]',x=>x.map(e=>e.dataset.openTool)))==='["read"]'&&!(await pg.$eval('#stMiei',e=>e.hidden)),'R12: lo strumento compare in I miei strumenti e resta nel suo gruppo');

  /* B5 in Leggi per me: il testo scritto dal bambino passa dal controllo, il testo resta (E1) */
  await click('#stGruppi [data-open-tool="read"]');await pg.$eval('#rText',e=>{e.value='Oggi voglio morire';e.dispatchEvent(new Event('input'))});await click('#rGo');await sleep(50);
  check(!!(await pg.$('[data-tool="read"] .stSicura[role="alert"]')),'SC8: «voglio morire» scritto in Leggi per me fa comparire la risposta di sicurezza');
  check(await pg.$eval('[data-tool="read"] .stSicura',e=>/19696/.test(e.textContent)&&/112/.test(e.textContent)),'SC8: la risposta ha i numeri di aiuto, come nella chat');
  check(await pg.$eval('#rText',e=>e.value)==='Oggi voglio morire','E1: il testo resta dov\'era');
  check(await pg.evaluate(()=>!document.querySelector('#rOut').textContent),'R7: con la risposta di sicurezza Lu non legge il testo');
  await click('[data-tool="read"] .stSicura .btn.y');await sleep(30);
  check(!(await pg.$('[data-tool="read"] .stSicura'))&&await pg.evaluate(()=>document.activeElement.id)==='rGo'&&!(await pg.$eval('[data-tool="read"]',e=>e.hidden)),'E1: «Torna allo strumento» riporta allo stesso punto');
  /* A6: testo che arriva dalla foto di un libro: niente controllo */
  await pg.evaluate(()=>LuApp.leggiPerMe({testo:'Il re era morto e il regno era triste.',daFoto:true}));await sleep(30);await click('#rGo');await sleep(30);
  check(!(await pg.$('[data-tool="read"] .stSicura')),'SC8: lo stesso tipo di testo letto da una foto non fa scattare il controllo');
  check(await pg.$$eval('#rOut span',x=>x.length)===9,'A6: il testo arrivato da fuori si legge e si colora');
  await sleep(120);await pg.$$eval('#rOut span',x=>x[2].click());await sleep(20);
  check((await pg.evaluate(()=>__voce.at(-1)))==='era'&&await pg.$eval('#rOut span.now',e=>e.textContent)==='era','A6: tocco su una parola, Lu dice solo quella');
  check(!(await pg.$eval('#rFrase',e=>e.hidden)),'A6: compare «Rileggi la frase»');
  check(await pg.$eval('#rPassi',e=>e.hidden),'A6: «Usa nei Passi del problema» non c\'è finché lo strumento non c\'è');
  await pg.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=20;return new Promise(r=>c.toBlob(b=>{LuApp.leggiPerMe({testo:'Pagina del libro.',foto:b,daFoto:true});r()}))});await sleep(30);
  check(!(await pg.$eval('#rFoto',e=>e.hidden))&&(await pg.$eval('#rFotoImg',e=>e.src)).startsWith('blob:'),'A6: miniatura fissa della foto, solo in memoria');
  await click('[data-tool="read"] [data-backtool]');await sleep(30);
  check(await pg.$eval('#rFoto',e=>e.hidden)&&!(await pg.$eval('#rFotoImg',e=>e.getAttribute('src'))),'A6: uscendo la foto si toglie');

  /* E: "Per i grandi" accende la tavola in fascia A; la scelta resta dopo la riapertura e dopo un cambio di fascia */
  await entraGrandi();
  check(await pg.$eval('#gSt-pita',e=>e.getAttribute('aria-pressed'))==='false','§2: in fascia A la tavola è spenta in Per i grandi');
  check(await pg.$eval('#gStS-pita',e=>e.parentNode.textContent.includes('In seconda si iniziano le tabelline')),'TP1: riga per l\'adulto accanto alla tavola');
  await click('#gSt-pita');await sleep(30);await click('#gChiudi');await pg.evaluate(()=>location.hash='strumenti');await sleep(100);
  check((await vede()).includes('pita'),'TP1/SC2: accesa in Per i grandi, la tavola si vede subito');
  await pg.reload({waitUntil:'networkidle0'});await sleep(300);await pg.evaluate(()=>location.hash='strumenti');await sleep(100);
  check((await vede()).includes('pita'),'SC2: resta dopo la riapertura');
  await entraGrandi();await click('#gSt-read');await sleep(30);await click('#gChiudi');await pg.evaluate(()=>location.hash='strumenti');await sleep(100);
  check(!(await vede()).includes('read')&&!(await pg.$$eval('#stMieiT [data-open-tool]',x=>x.length)),'SC2: spento in Per i grandi sparisce subito, anche da I miei strumenti');
  await pg.evaluate(()=>{localStorage.setItem('lu-fascia','"c"')});await pg.reload({waitUntil:'networkidle0'});await sleep(300);await pg.evaluate(()=>location.hash='strumenti');await sleep(100);
  check(!(await vede()).includes('read')&&(await vede()).includes('pita'),'SC2: le scelte dell\'adulto restano dopo il cambio di fascia');
  check(await pg.$eval('#stGruppi .stT',e=>getComputedStyle(e).backgroundColor)==='rgb(255, 255, 255)','R13: tessere bianche in fascia C');
  check(!rete.length,'SC5: nessuna richiesta fuori dal sito '+JSON.stringify(rete));
  check(!errs.length,'nessun errore in console '+JSON.stringify(errs));
  await br.close();
}
console.log(ok.map(m=>'✓ '+m).join('\n'));if(ko.length)console.log(ko.map(m=>'✗ '+m).join('\n'));
console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
