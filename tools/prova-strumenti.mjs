#!/usr/bin/env node
/* Prova delle basi degli strumenti (LUC-236): elenco unico (D), "Per i grandi" (E), Leggi per me riusabile (A6),
   controllo delle emozioni comune (B5, R7, SC8, E1 di Elena), codici del riepilogo (F). Spec: docs/spec-strumenti-v2.md §2, §3, §4.
   Parte 1 senza browser (elenco e controllo); parte 2 con Chrome e puppeteer-core (npm i --no-save puppeteer-core):
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-strumenti.mjs [url dell'app]
   Solo la parte 1: node tools/prova-strumenti.mjs --senza-browser */
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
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
for(const f of ['mobile/js/legame.js','web/js/legame.js',...['elenco','lista','timer','foto'].flatMap(x=>['mobile/js/strumenti/'+x+'.js','web/js/strumenti/'+x+'.js'])])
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

/* 2b. Agenda (§10, E5): giorni del calendario locale, gruppi, zaino, passaggio da La mia lista */
vm.runInContext(readFileSync(join(ROOT,'js/strumenti/lista.js'),'utf8'),ctx);const AG=ctx.LuAgenda;
check(AG.piu('2027-03-27',1)==='2027-03-28'&&AG.piu('2027-03-28',1)==='2027-03-29'&&AG.piu('2026-10-24',2)==='2026-10-26','B3: i giorni non saltano con il cambio dell\'ora legale');
check(AG.piu('2026-12-31',1)==='2027-01-01'&&AG.tra('2026-12-30','2027-01-02')===3,'B3: passaggio di anno');
check(AG.prossimo('2026-12-07',1)==='2026-12-14'&&AG.prossimo('2026-12-07',3)==='2026-12-09','per quando: «lunedì» è il prossimo dopo domani');
{const o='2026-12-10',C=[{n:1,m:'storia',g:'2026-12-08'},{n:2,m:'arte',g:'2026-12-06'},{n:3,m:'matematica',g:o},{n:4,m:'italiano',g:'2026-12-11'},{n:5,m:'inglese',g:'2026-12-15'},{n:6,m:'altro',g:null},
  {n:7,m:'musica',g:'2026-12-01'},{n:8,m:'scienze',g:o,fatto:'2026-12-08'},{n:9,m:'arte',g:o,fatto:'2026-12-07'}];
  const r=AG.gruppi(C,o);
  check(JSON.stringify(r.oggi.map(c=>c.n))==='[3,2,1]','E5: i compiti passati vanno in fondo a Per oggi, dal più vecchio');
  check(r.domanda===2,'E5: la domanda G2 c\'è su un solo compito, il più vecchio');
  check(JSON.stringify(r.domani.map(c=>c.n))==='[4]'&&JSON.stringify(r.avanti.map(c=>c.n))==='[5,6]','AG2: Per domani e Più avanti (anche Nessun giorno)');
  check(!r.oggi.concat(r.avanti).some(c=>c.n===7),'AG3: dopo 7 giorni senza risposta il compito passato non si vede più');
  check(JSON.stringify(r.fatti.map(c=>c.n))==='[8]','AG4: i fatti restano 3 giorni in Già fatti');
  const z=AG.zaino(C,{orario:{5:['musica','motoria']},oggetti:['diario','flauto']},o);
  check(z.d==='2026-12-11'&&JSON.stringify(z.materie)==='["italiano","musica","motoria"]'&&JSON.stringify(z.oggetti)==='["diario","flauto"]','AG5: zaino con le materie di domani, l\'orario di domani e gli oggetti scelti')}
check(JSON.stringify(AG.daLista([{t:'Leggere pagina 12',f:true},{t:'Tabellina del 7',f:false}],'2026-12-10').map(c=>[c.m,c.g,c.nota,c.fatto]))==='[["altro",null,"Leggere pagina 12","2026-12-10"],["altro",null,"Tabellina del 7",null]]','AG6: le voci di La mia lista passano con Altro e Nessun giorno');
check(AG.MATERIE.length===14&&!AG.MATERIE_INIZIO.includes('religione')&&!AG.MATERIE_INIZIO.includes('alternativa'),'§10.4: 14 materie, Religione e Attività alternativa le sceglie l\'adulto');

/* 2c. Timer (§11): tempi della fascia, stati, niente numeri */
vm.runInContext(readFileSync(join(ROOT,'js/strumenti/timer.js'),'utf8'),ctx);const TM=ctx.LuTimer;
check(JSON.stringify(TM.TEMPI)==='{"a":[5,10],"b":[10,15],"c":[15,20]}'&&JSON.stringify(TM.PAUSA)==='{"a":3,"b":5,"c":5}','TM1: 5/10, 10/15, 15/20 minuti, pausa 3 o 5 (§11.4)');
check(JSON.stringify(TM.ordine('a',10))==='[10,5]'&&JSON.stringify(TM.ordine('a',15))==='[5,10]'&&JSON.stringify(TM.ordine('c'))==='[15,20]','TM1: il tempo suggerito va per primo, un tempo fuori fascia non conta');
check(TM.dove(0)==='inizio'&&TM.dove(.5)==='meta'&&TM.dove(.9)==='poco','TM2: inizio, metà, manca poco');
check(TM.scalino(.3)===.25&&TM.scalino(.99)===.875,'§11.5: con movimento ridotto a scalini di un ottavo');
{const s={f:'lavoro',t0:0,d:10,m:10};check(TM.avanza(s,599999)===s&&JSON.stringify(TM.avanza(s,600000))==='{"f":"fine","m":10}','TM5: il pezzo finisce dall\'ora di partenza, anche ad app chiusa');
  check(JSON.stringify(TM.avanza({f:'pausa',t0:0,d:3,m:10},3*60000))==='{"f":"pausafine","m":10}'&&TM.avanza(null,1)===null,'§11.3: la pausa finisce e non riparte da sola')}
{const TX=JSON.parse(readFileSync(join(ROOT,'testi/app.it.json'),'utf8')),tk=Object.keys(TX).filter(k=>k.startsWith('strumento.timer.'));
  check(tk.every(k=>!/\b(errore|sbagliat|scadut|ritardo|veloce|presto|record|bravo|bravissim)/i.test(TX[k])),'SC7: nel timer nessuna parola vietata');
  check(['t1','t2','t3','inizio','meta','poco'].every(k=>TX['strumento.timer.'+k].split(/\s+/).length<=12),'SC7: frasi di Lu del timer al massimo 12 parole');
  check(TM.COSE.every(k=>TX['strumento.timer.pausa.'+k]),'§11.4: le 5 cose da fare in pausa')}

/* 2d. Foto che parla (§5): pulizia del testo e giudizio sulla foto */
vm.runInContext(readFileSync(join(ROOT,'js/strumenti/foto.js'),'utf8'),ctx);const FO=ctx.LuFoto;
check(FO.paragrafo(['L\'acqua diventa la conden-','sazione. Poi piove.'])==='L\'acqua diventa la condensazione. Poi piove.','§5.3: «conden-» + «sazione» diventa «condensazione»; le righe del blocco diventano un paragrafo');
check(FO.testo([{testo:'è la conden-'},{testo:'sazione. Quando'}])==='è la condensazione. Quando','FT4: la parola spezzata si riunisce anche tra due colonne');
check(FO.paragrafo(['Nord-','Est'])==='Nord- Est'&&FO.testo([{testo:'Uno.'},{testo:'Due.'}])==='Uno.\n\nDue.','§5.3: si riunisce solo se la riga dopo comincia minuscola; i pezzi restano paragrafi');
check(FO.numeroPagina({testo:'27',y0:1660,y1:1690},1240,1754)&&!FO.numeroPagina({testo:'27',y0:800,y1:830},1240,1754)&&!FO.numeroPagina({testo:'Figura 1.',y0:1660,y1:1690},1240,1754),'§5.3: il numero di pagina in un angolo si toglie, il resto no');
{const buone=[...'abcd'].map(()=>({t:'parola',c:90}));
  check(FO.giudica({parole:buone,luce:200,nitido:500})==='ok'&&FO.giudica({parole:buone,luce:20,nitido:5})==='ok','§5.4: con testo stampato chiaro la foto va bene, anche se scura');
  check(FO.giudica({parole:[],luce:20,nitido:500})==='scura'&&FO.giudica({parole:[],luce:200,nitido:5})==='mossa'&&FO.giudica({parole:[{t:'~~',c:20}],luce:200,nitido:500})==='mano','§5.4: scura (F8), mossa (F9), niente testo stampato (F10+F11)');
  const W=20,H=20,px=new Uint8ClampedArray(W*H*4).fill(255),m1=FO.misura(px,W,H);for(let i=0;i<W*H;i++)if((i%W)%4<2)px.fill(0,i*4,i*4+3);const m2=FO.misura(px,W,H);
  check(m1.luce===255&&m1.nitido===0&&m2.luce<200&&m2.nitido>1000,'§5.4: luce media e nitidezza misurate sulla foto')}
check(FO.TENTATIVI===2,'§5.4: dopo 2 tentativi non riusciti, F14');
{const TX=JSON.parse(readFileSync(join(ROOT,'testi/app.it.json'),'utf8'));
  check([...Array(14)].every((_,i)=>TX['strumento.foto.f'+(i+1)]&&TX['strumento.foto.f'+(i+1)].split(/\s+/).length<=12),'SC7: frasi F1–F14 presenti, al massimo 12 parole');
  check(Object.keys(TX).filter(k=>k.startsWith('strumento.foto.')).every(k=>!/\b(errore|sbagliat|scadut|veloce|presto|bravo|non valid)/i.test(TX[k])),'SC7: nella Foto che parla nessuna parola vietata');
  check(!/non vedo lettere|niente da leggere/i.test(JSON.stringify(TX)),'E3: nessuna frase "non vedo lettere" o "niente da leggere"')}
/* Tesseract nel progetto: file e impronte della verifica di Davide (LUC-241), modello best_int, una riga in docs/librerie-esterne.md */
{const {createHash}=await import('node:crypto'),sha=f=>createHash('sha256').update(readFileSync(join(ROOT,'js/vendor/tesseract-7.0.0',f))).digest('hex');
  const IMP={'tesseract.min.js':'000c27d9cd0def655f77b36c72a389c0ab13793aa31cb4d7aab56d09c0afbc7e','worker.min.js':'576b7df7e3393e137e51849357c9adb53fe7ac1bb69bfa06cf3d61520f182c6d',
    'core/tesseract-core-lstm.wasm.js':'eef5f8b2f8e20e150680b20adaec4a60babafee3adbe8a94583c81fee46e8680','core/tesseract-core-simd-lstm.wasm.js':'c58b46a4c796c0b8afccf77591d5b875b6896b45d402bbce8caa6f5362447b38',
    'core/tesseract-core-relaxedsimd-lstm.wasm.js':'861a536cf9ef8e63cb644d57bab39c388f37f7d6b6f60024b741c5f6b39a59b3','lang/ita.traineddata.gz':'f702fcfad297ce028ede3626d1467b67939f23ff23595f9badd54681cf25a4d3'};
  check(Object.entries(IMP).every(([f,h])=>sha(f)===h),'A2: i 6 file di Tesseract hanno le impronte SHA-256 della verifica di Davide');
  const lib=readFileSync(join(ROOT,'docs/librerie-esterne.md'),'utf8');check(Object.values(IMP).every(h=>lib.includes(h))&&/Tesseract\.js \| 7\.0\.0/.test(lib),'A2 (condizione 5): riga e impronte in docs/librerie-esterne.md');
  const fo=readFileSync(join(ROOT,'js/strumenti/foto.js'),'utf8');
  check(/workerBlobURL:false/.test(fo)&&/cacheMethod:'none'/.test(fo)&&/workerPath:BASE/.test(fo)&&/corePath:BASE/.test(fo)&&/langPath:BASE/.test(fo),'A2 (condizioni 1 e 4): percorsi locali, workerBlobURL false, cacheMethod none');
  for(const sw of ['web/app/sw.js','mobile/sw.js']){const t=readFileSync(join(ROOT,sw),'utf8');check(/O='lucciola-ocr-1'/.test(t)&&!/F=\[[^\]]*tesseract/.test(t),sw+': Tesseract in una cache a parte, non nella cache iniziale (condizione 4)')}
  check(['mobile/js','web/app'].every(d=>sha('lang/ita.traineddata.gz')===createHash('sha256').update(readFileSync(join(ROOT,d,'vendor/tesseract-7.0.0/lang/ita.traineddata.gz'))).digest('hex'))&&/data-ocr="vendor\/tesseract-7\.0\.0\/"/.test(readFileSync(join(ROOT,'web/app/index.html'),'utf8')),'A2/B1: Tesseract anche in mobile/ e, nella build web, dentro /app/ (area del service worker)')}

/* 2e. Android (G): plugin in native/, solo schermo acceso e cuffie (decisione di Chiara) */
{const pk=JSON.parse(readFileSync(join(ROOT,'native/lucciola-nativo/package.json'),'utf8')),app=JSON.parse(readFileSync(join(ROOT,'package.json'),'utf8'));
  check(pk.capacitor&&pk.capacitor.android&&pk.capacitor.android.src==='android'&&app.dependencies['lucciola-nativo']==='file:native/lucciola-nativo','G: il plugin sta in native/ ed è una dipendenza dell\'app (npx cap add android lo trova)');
  const java=readFileSync(join(ROOT,'native/lucciola-nativo/android/src/main/java/it/lucciola/nativo/LucciolaNativoPlugin.java'),'utf8');
  check(JSON.stringify([...java.matchAll(/@PluginMethod\s+public void (\w+)/g)].map(m=>m[1]))==='["tieniAcceso","cuffie"]','G: il plugin fa solo due cose: schermo acceso e cuffie');
  check(!/java\.net|okhttp|HttpURLConnection|SharedPreferences|openFileOutput|getExternal/.test(java),'G: nel plugin niente rete e niente dati salvati');
  const man=readFileSync(join(ROOT,'native/lucciola-nativo/android/src/main/AndroidManifest.xml'),'utf8');
  check(JSON.stringify([...man.matchAll(/uses-permission android:name="([^"]+)"/g)].map(m=>m[1]))==='["android.permission.CAMERA"]','G: un solo permesso, la fotocamera per la Foto che parla')}

/* 3. Nel browser */
if(!process.argv.includes('--senza-browser')){
  const {default:puppeteer}=await import('puppeteer-core');
  const URL_APP=process.argv.slice(2).find(x=>!x.startsWith('--'))||'http://localhost:8099/app.html';
  const br=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
  const pg=await br.newPage();await pg.setViewport({width:360,height:740,isMobile:true,hasTouch:true});
  const errs=[],rete=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|Estimating resolution|ita\.special-words|Warning: Invalid resolution|Image too small to scale|Line cannot be recognized/.test(m.text()))errs.push(m.text())});pg.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errs.push('HTTP '+r.status()+' '+r.url())});
  pg.on('request',r=>{const u=new URL(r.url());if(u.host!==new URL(URL_APP).host&&!/^(data|blob):/.test(u.protocol))rete.push(r.url())});
  await pg.evaluateOnNewDocument(()=>{window.__voce=[];class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){this.speaking=false},getVoices(){return[{lang:'it-IT',localService:true}]},
      speak(u){window.__voce.push(u.text);this.speaking=true;setTimeout(()=>{u.onstart&&u.onstart();u.onboundary&&u.onboundary({charIndex:0})},5);setTimeout(()=>{this.speaking=false;u.onend&&u.onend()},60)}}});
    window.__suoni=0;window.AudioContext=class{constructor(){this.state='running';this.currentTime=0;this.destination={}}resume(){}
      createOscillator(){return{type:'',frequency:{value:0},connect(){},start(){window.__suoni++},stop(){}}}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}};
    window.Audio=class{constructor(s){this.src=s}play(){setTimeout(()=>this.onended&&this.onended(),30);return Promise.resolve()}pause(){}};
    if(!localStorage.getItem('lu-fascia'))localStorage.setItem('lu-fascia','"a"');
    /* «Metti le cuffie?» (M2 di Tocca e ascolta, LUC-237) si chiede alla prima voce negli strumenti: qui la diamo per già chiesta */
    localStorage.setItem('lu-cuffie-chieste','true')});
  /* __g(n): il giorno di oggi + n, come lo scrive l'Agenda */
  await pg.evaluateOnNewDocument(()=>{window.__g=d=>{const x=new Date();x.setDate(x.getDate()+d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`}});
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const click=async s=>{await pg.$eval(s,e=>e.click())};
  const vede=()=>pg.$$eval('#stGruppi [data-open-tool]',x=>x.map(e=>e.dataset.openTool));
  async function entraGrandi(){await pg.evaluate(()=>location.hash='casa');await sleep(150);await click('#grandiBtn');await sleep(150);
    const [x,y]=(await pg.$eval('#gDom',e=>e.textContent)).match(/\d+/g).map(Number);await pg.$eval('#gRis',(e,v)=>e.value=v,String(x*y));
    await click('#gEntra button[type="submit"]');await sleep(150);await pg.$eval('#gStrumenti',e=>e.open=true)}
  await pg.goto(URL_APP,{waitUntil:'networkidle0'});await sleep(300);
  await pg.evaluate(()=>location.hash='strumenti');await sleep(150);

  /* D: pagina a gruppi, fascia A */
  check(JSON.stringify(await vede())==='["read","foto","ruler","alfa","linea","lista","timer"]','SC2: fascia A, dispositivo nuovo: Leggi per me, Foto che parla, Righello, Alfabetiere, Linea dei numeri (0–20), Agenda, Timer (la tavola non c\'è) '+JSON.stringify(await vede()));
  check(JSON.stringify(await pg.$$eval('#stNav button',x=>x.map(e=>e.textContent)))==='["Leggere","Scrivere","Contare","Organizzarmi"]','R10: pulsanti solo dei gruppi con strumenti');
  check(await pg.$eval('#stMiei',e=>e.hidden),'R12: I miei strumenti vuota non si vede');
  check(!(await pg.$('[data-open-tool="font"]')),'R10: niente Lettere comode nella pagina');
  check(await pg.$$eval('#stGruppi .stT',x=>x.every(t=>t.querySelectorAll('button').length===2&&t.querySelector('.stAsc').getAttribute('aria-label').startsWith('Ascolta'))),'TA2: ogni tessera ha «ascolta» separato, con un nome');
  check(await pg.$eval('#stGruppi .stT small',e=>getComputedStyle(e).display!=='none'),'R11: in fascia A la frase sotto il nome');
  check(!(await pg.$$eval('#stGruppi',x=>/\p{Extended_Pictographic}/u.test(x[0].textContent))),'SC10: niente emoji nella pagina Strumenti');
  /* misura a pagina ferma: appena caricata, a volte un'unica misura arriva a metà di un passaggio */
  const misuraTocchi=()=>pg.$$eval('[data-s="strumenti"] button',x=>x.filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim().slice(0,20),Math.round(r.width),Math.round(r.height)]}).filter(([,w,h])=>w<44||h<44));
  let piccoli=await misuraTocchi();if(piccoli.length){await sleep(300);piccoli=await misuraTocchi()}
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
  /* Agenda (§10): fascia C in questo punto della prova */
  await pg.evaluate(()=>{const g=d=>{const x=new Date();x.setDate(x.getDate()+d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
    localStorage.removeItem('lu-agenda');localStorage.setItem('lu-lista',JSON.stringify([{t:'Leggere pagina 12',f:false}]));window.__g=g});
  await pg.reload({waitUntil:'networkidle0'});await sleep(300);await pg.evaluate(()=>location.hash='strumenti');await sleep(100);
  await click('#stGruppi [data-open-tool="lista"]');await sleep(50);
  check(await pg.$eval('[data-tool="lista"] h2',e=>e.textContent)==='Agenda','§3: La mia lista ora si chiama Agenda');
  check(await pg.$eval('[data-tool="lista"] .agLista',e=>e.textContent.includes('Leggere pagina 12')),'AG6: la voce della vecchia lista c\'è ancora');
  /* AG1: Matematica, Esercizi, Domani in 3 scelte e il pulsante finale */
  await click('[data-tool="lista"] .agTesta .btn.y');await sleep(30);
  const sc=async(i,txt)=>pg.$$eval('[data-tool="lista"] .agPasso',(x,i,txt)=>[...x[i].querySelectorAll('.agScelta')].find(b=>b.textContent===txt).click(),i,txt);
  check(await pg.$eval('.agOk',e=>e.disabled),'AG1: senza materia e giorno non si aggiunge');
  await sc(0,'Matematica');await sc(1,'Esercizi');await sc(2,'Domani');
  check(!(await pg.$eval('.agOk',e=>e.disabled)),'AG1: 3 scelte e si può aggiungere');
  check(!(await pg.$$eval('[data-tool="lista"] input',x=>x.some(e=>e.value))),'AG1: nessuna lettera scritta');
  await click('.agOk');await sleep(40);
  check((await pg.evaluate(()=>__voce.at(-1)))==='Matematica, esercizi, per domani.','AG1: Lu rilegge il compito '+await pg.evaluate(()=>__voce.at(-1)));
  check(JSON.stringify(await pg.$$eval('[data-tool="lista"] .agGruppo h3',x=>x.map(e=>e.textContent)))==='["Per domani","Più avanti"]','AG2: gruppi senza numeri');
  /* AG3 / E5: compiti per ieri e per 3 giorni fa, non spuntati */
  await pg.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lu-agenda'));a.compiti.push({n:50,m:'storia',c:null,g:__g(-1),nota:'',fatto:null},{n:51,m:'arte',c:null,g:__g(-3),nota:'',fatto:null},{n:52,m:'scienze',c:null,g:__g(0),nota:'',fatto:null},{n:53,m:'musica',c:null,g:__g(-9),nota:'',fatto:null});localStorage.setItem('lu-agenda',JSON.stringify(a))});
  await click('[data-tool="lista"] [data-backtool]');await click('#stGruppi [data-open-tool="lista"]');await sleep(50);
  const oggiN=await pg.$$eval('[data-tool="lista"] .agGruppo',x=>[...x[0].querySelectorAll('li')].map(l=>+l.dataset.n));
  check(JSON.stringify(oggiN)==='[52,51,50]','E5/AG3: Per oggi prima i compiti di oggi, i passati in fondo dal più vecchio '+JSON.stringify(oggiN));
  check(await pg.$$eval('[data-tool="lista"] .agDomanda',x=>x.length)===1&&await pg.$eval('li[data-n="51"] .agDomanda p',e=>e.textContent)==='Lo togliamo dalla lista?','E5: la domanda G2 su un solo compito, il più vecchio');
  check(await pg.$eval('li[data-n="51"]',e=>getComputedStyle(e).backgroundColor)===await pg.$eval('li[data-n="52"]',e=>getComputedStyle(e).backgroundColor),'AG3: stesso colore degli altri');
  check(!(await pg.$eval('[data-tool="lista"]',e=>/ritardo|scadut|in ritardo/i.test(e.textContent))),'AG3: nessun "ritardo"');
  check(!(await pg.$('li[data-n="53"]')),'AG3: dopo 7 giorni non si vede più');
  check(!(await pg.$eval('[data-tool="lista"]',e=>/strumento\.|grandi\./.test(e.textContent))),'Agenda: nessuna chiave di testo grezza sullo schermo');
  check(!(await pg.$eval('li[data-n="50"]',e=>/Lunedì|Martedì|Mercoledì|Giovedì|Venerdì|Sabato|Domenica/.test(e.textContent))),'AG3: il compito passato non mostra il giorno');
  await pg.$$eval('li[data-n="51"] .agDomanda .btn',x=>x[0].click());await sleep(30);
  check(!(await pg.$('li[data-n="51"]'))&&await pg.$eval('li[data-n="50"] .agDomanda p',e=>!!e),'E5: «Toglilo», e la domanda passa al compito dopo');
  await pg.$$eval('li[data-n="50"] .agDomanda .btn',x=>x[1].click());await sleep(30);
  check(await pg.$$eval('[data-tool="lista"] .agGruppo',x=>x.at(-1).textContent.includes('Storia'))&&!(await pg.$('.agDomanda')),'G2: «Tienilo» lo tiene senza giorno, senza altre domande');
  /* AG4: spunta senza lodi né numeri */
  await click('li[data-n="52"] .agCk');await sleep(30);
  check(await pg.$eval('li[data-n="52"] .agCk',e=>e.getAttribute('aria-pressed'))==='true','AG4: spunta');
  check(!(await pg.$eval('[data-tool="lista"]',e=>/\b(bravo|bravissim|che forza|\d+ (compiti|fatti))\b/i.test(e.textContent))),'AG4: niente lodi e niente conteggi');
  check(await pg.$eval('.agFatti',e=>!e.open&&e.textContent.includes('Scienze')),'AG2: Già fatti chiuso, con il compito spuntato');
  /* AG5: zaino per domani */
  await click('.agZainoBtn');await sleep(30);
  const z=await pg.$$eval('.agZaino .agZ',x=>x.map(e=>e.textContent.replace('✓','')));
  check(JSON.stringify(z)==='["Matematica","Astuccio","Diario","Merenda"]','AG5: zaino con Matematica (per domani) e gli oggetti fissi '+JSON.stringify(z));
  check((await pg.evaluate(()=>__voce.at(-1)))==='Mettiamo nello zaino le cose per domani?','G3: Lu chiede dello zaino');
  await pg.$$eval('.agZaino .agZ',x=>x[0].click());await sleep(20);
  check(await pg.$eval('.agZaino .agZ',e=>e.getAttribute('aria-pressed')==='true'&&e.textContent.includes('✓')),'AG5: la casella si accende con giallo e spunta');
  await pg.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lu-agenda'));a.zaino.d=__g(0);localStorage.setItem('lu-agenda',JSON.stringify(a))});
  await click('.agZaino ~ .btn');await click('.agZainoBtn');await sleep(30);
  check(!(await pg.$$eval('.agZaino [aria-pressed="true"]',x=>x.length)),'AG5: il giorno dopo lo zaino è vuoto');
  await click('.agZaino ~ .btn');
  /* R7: la nota passa dal controllo, il compito non si perde */
  await click('[data-tool="lista"] .agTesta .btn.y');await sleep(30);await sc(0,'Italiano');await sc(2,'Oggi');
  await pg.$eval('.agPiu',e=>e.open=true);await pg.$eval('.agNotaCampo',e=>{e.value='sono stupido';e.dispatchEvent(new Event('input'))});await click('.agOk');await sleep(40);
  check(!!(await pg.$('[data-tool="lista"] .stSicura'))&&await pg.$eval('.agNotaCampo',e=>e.value)==='sono stupido','SC8: «sono stupido» nella nota fa comparire la risposta di sicurezza, la nota resta');
  await click('[data-tool="lista"] .stSicura .btn.y');await sleep(30);
  check(await pg.evaluate(()=>document.activeElement.classList.contains('agNotaCampo')),'E1: «Torna allo strumento» riporta al campo');
  /* AG7: in fascia A niente nota, finché l'adulto non la mostra */
  await pg.evaluate(()=>localStorage.setItem('lu-fascia','"a"'));await pg.reload({waitUntil:'networkidle0'});await sleep(300);await pg.evaluate(()=>location.hash='strumenti');await sleep(100);
  await click('#stGruppi [data-open-tool="lista"]');await click('[data-tool="lista"] .agTesta .btn.y');await sleep(30);
  check(!(await pg.$('.agNotaCampo')),'AG7: in fascia A non c\'è la nota');
  await entraGrandi();check(!!(await pg.$('[data-impostazioni="lista"] #gAgTesto')),'E: le impostazioni dell\'Agenda stanno nel suo spazio in Per i grandi');
  await click('#gAgTesto');await click('#gChiudi');await pg.evaluate(()=>location.hash='strumenti');await sleep(80);
  await click('#stGruppi [data-open-tool="lista"]');await click('[data-tool="lista"] .agTesta .btn.y');await sleep(30);
  check(!!(await pg.$('.agNotaCampo')),'AG7: l\'adulto mostra la nota anche in fascia A');

  /* Timer (§11), fascia A */
  const tmOra=()=>pg.evaluate(()=>JSON.parse(localStorage.getItem('lu-timer-ora')));
  const tmSposta=ms=>pg.evaluate(ms=>{const s=JSON.parse(localStorage.getItem('lu-timer-ora'));s.t0-=ms;localStorage.setItem('lu-timer-ora',JSON.stringify(s))},ms);
  await click('[data-tool="lista"] [data-backtool]');await click('#stGruppi [data-open-tool="timer"]');await sleep(30);
  check(JSON.stringify(await pg.$$eval('.tmTempo',x=>x.map(e=>e.getAttribute('aria-label'))))==='["5 minuti","10 minuti"]','TM1: in fascia A solo 5 e 10 minuti');
  check((await pg.evaluate(()=>__voce.length))>=0&&await pg.$eval('#tmT1',e=>e.textContent)==='Quanto vuoi lavorare prima della pausa?','T1');
  await entraGrandi();check(!!(await pg.$('[data-impostazioni="timer"] #gTm-10'))&&!(await pg.$('[data-impostazioni="timer"] input')),'TM1: l\'adulto sceglie solo quale suggerire, non scrive un tempo');
  await click('#gTm-10');await click('#gChiudi');await pg.evaluate(()=>location.hash='strumenti');await sleep(80);await click('#stGruppi [data-open-tool="timer"]');await sleep(30);
  check(await pg.$eval('.tmTempo',e=>e.getAttribute('aria-label'))==='10 minuti','TM1: il tempo suggerito dall\'adulto è il primo');
  await click('.tmTempo');await sleep(300);
  check(!!(await pg.$('[data-tool="timer"] .tmDisco'))&&!(await pg.$eval('[data-tool="timer"] .tmCorpo',e=>/\d/.test(e.textContent))),'TM2: disco, nessun numero mentre va');
  await click('.tmTocca');await sleep(20);check((await pg.evaluate(()=>__voce.at(-1)))==='Siamo all\'inizio.','TM2: tocco sul disco, «Siamo all\'inizio»');
  await tmSposta(6*60000);await sleep(300);await click('.tmTocca');await sleep(20);
  check((await pg.evaluate(()=>__voce.at(-1)))==='Siamo a metà.'&&+(await pg.$eval('[data-tool="timer"] .tmDisco',e=>e.style.getPropertyValue('--p')))>.55,'TM2: il disco si riempie, «Siamo a metà»');
  /* TM6: piccolo disco nelle altre schermate */
  check(await pg.$eval('.tmMini',e=>e.hidden),'TM6: nella schermata del timer il piccolo disco non c\'è');
  await click('[data-tool="timer"] [data-backtool]');await click('#stGruppi [data-open-tool="lista"]');await sleep(30);
  check(!(await pg.$eval('.tmMini',e=>e.hidden)),'TM6: in un altro strumento c\'è il piccolo disco in alto');
  const mb=await pg.$eval('.tmMini',e=>{const r=e.getBoundingClientRect(),d=e.firstChild.getBoundingClientRect();return [r.width,r.height,d.width]});
  check(mb[0]>=44&&mb[1]>=44&&mb[2]===28,'Sofia §11: piccolo disco 28 px, 44 px toccabile '+mb);
  await click('.tmMini');await sleep(30);check(!(await pg.$eval('[data-tool="timer"]',e=>e.hidden)),'TM6: il piccolo disco riporta al timer');
  /* TM3: Ferma, Lu zitta */
  const nv=await pg.evaluate(()=>__voce.length);await click('.tmFerma');await sleep(100);
  check((await pg.evaluate(()=>__voce.length))===nv&&!(await tmOra())&&!!(await pg.$('.tmTempo')),'TM3: «Ferma» ferma subito e Lu non parla');
  /* TM4: fine del pezzo con suono leggero, T2 e 3 pulsanti; la pausa solo se scelta */
  await click('.tmTempo');await sleep(50);await tmSposta(10*60000-400);await sleep(900);
  check((await pg.evaluate(()=>__suoni))===1,'TM4: un suono leggero alla fine');
  check(await pg.$eval('#tmFine',e=>e.textContent)==='Questo pezzo di lavoro è finito. Facciamo una pausa?'&&JSON.stringify(await pg.$$eval('.tmAzioni .btn',x=>x.map(e=>e.textContent)))==='["Sì, pausa","Continuo ancora","Ho finito"]','TM4: T2 e i 3 pulsanti');
  check((await tmOra()).f==='fine','TM4: la pausa non parte da sola');
  await pg.$$eval('.tmAzioni .btn',x=>x[0].click());await sleep(30);
  check((await tmOra()).f==='pausa'&&(await tmOra()).d===3&&(await pg.$$eval('.tmCosa',x=>x.length))===5,'§11.3: pausa di 3 minuti in fascia A, 5 cose da scegliere');
  await tmSposta(3*60000);await sleep(400);
  check(await pg.$eval('#tmFine',e=>e.textContent)==='La pausa è finita. Ricominciamo quando vuoi.'&&(await tmOra()).f==='pausafine','T3: niente partenza automatica');
  /* TM5: app chiusa a metà e riaperta dopo la fine: disco pieno, T2, nessun suono */
  await pg.$$eval('.tmAzioni .btn',x=>x[0].click());await sleep(30);await tmSposta(11*60000);
  await pg.reload({waitUntil:'networkidle0'});await sleep(500);await pg.evaluate(()=>location.hash='strumenti');await sleep(100);await click('#stGruppi [data-open-tool="timer"]');await sleep(30);
  check(await pg.$eval('#tmFine',e=>e.textContent).catch(()=>'')==='Questo pezzo di lavoro è finito. Facciamo una pausa?'&&(await pg.evaluate(()=>__suoni))===0,'TM5: riaprendo dopo la fine, T2 e nessun suono arretrato');
  check(await pg.$eval('[data-tool="timer"] .tmDisco',e=>e.style.getPropertyValue('--p'))==='1','TM5: disco pieno');
  await pg.$$eval('.tmAzioni .btn',x=>x.at(-1).click());await sleep(30);
  /* TM7: nessuna durata resta sul dispositivo né va nel riepilogo */
  check(!(await tmOra())&&!(await pg.evaluate(()=>Object.keys(localStorage).some(k=>/timer/.test(k)&&k!=='lu-timer-imp'))),'TM7: dopo «Ho finito» non resta nessuna durata');
  check(!(await pg.evaluate(()=>Object.keys(localStorage).filter(k=>/coda|att|legame/.test(k)).some(k=>/"d":|minuti|pausa/.test(localStorage.getItem(k))))),'TM7: nel riepilogo nessuna durata di pezzo o pausa');

  /* Foto che parla (§5): le pagine di prova di §5.5 e le foto di disturbo, fatte qui come immagini */
  {const dir=mkdtempSync(join(tmpdir(),'lu-foto-')),pp=await br.newPage();await pp.setViewport({width:1240,height:1754});
    const css='<style>body{margin:0;background:#fff;color:#111;font-family:Georgia,serif}.p{padding:90px 100px}</style>';
    const PAG={A:'LA LUCCIOLA LU VOLA NEL PRATO. È SERA E C\'È LA LUNA. LU ACCENDE LA SUA LUCE E SALUTA IL GUFO.',
      B:'Bianca apre lo zaino: dentro ci sono 3 quaderni, l\'astuccio e una mela. «Perché hai portato la mela?» chiede Tommaso. «È la mia merenda» risponde lei. «Oggi c\'è ginnastica e dopo avrò fame.» Tommaso ride: anche lui ha la merenda, ma l\'ha già mangiata alle 9.',
      C1:'L\'acqua dei mari, dei laghi e dei fiumi si scalda con il sole e diventa vapore: è l\'evaporazione. In alto il vapore si raffredda e forma le nuvole: è la conden-',
      C2:'sazione. Quando le gocce diventano pesanti, cadono come pioggia, neve o grandine: sono le precipitazioni. L\'acqua torna nei fiumi e nel mare, e il ciclo ricomincia.',
      R:'Parole da ricordare: evaporazione, condensazione, precipitazioni.',D:'Figura 1. Il ciclo dell\'acqua.'};
    const HT={A:`<div class=p style="font-size:44px;line-height:1.6">${PAG.A}</div>`,B:`<div class=p style="font-size:34px;line-height:1.6">${PAG.B}</div>`,
      C:`<div class=p style="font-size:30px;line-height:1.55"><div style="display:flex;gap:80px"><p style="flex:1;margin:0">${PAG.C1}</p><p style="flex:1;margin:0">${PAG.C2}</p></div><div style="margin-top:90px;border:3px solid #333;padding:30px">${PAG.R}</div><p style="margin-top:90px;font-style:italic">${PAG.D}</p><p style="position:absolute;bottom:60px;right:100px;margin:0">27</p></div>`,
      gioco:'<div style="height:1754px;background:radial-gradient(circle at 50% 50%,#e44 0 200px,#4a8 200px 320px,#eee 320px)"></div>',
      mossa:`<div class=p style="font-size:34px;line-height:1.6;filter:blur(9px)">${PAG.B}</div>`,Bgiu:`<div style="transform:rotate(180deg)"><div class=p style="font-size:34px;line-height:1.6">${PAG.B}</div></div>`};
    for(const [k,h] of Object.entries(HT)){await pp.setContent(css+h);await pp.screenshot({path:join(dir,k+'.png')})}
    await pp.setContent(`<canvas id=c width=1240 height=1754></canvas><script>const c=document.getElementById('c'),g=c.getContext('2d');g.fillStyle='#0b0b0b';g.fillRect(0,0,1240,1754);g.fillStyle='#121212';g.font='34px Georgia';
      ['Bianca apre lo zaino: dentro ci sono 3 quaderni,','e una mela. «Perché hai portato la mela?»'].forEach((r,i)=>g.fillText(r,100,140+i*56));
      const d=g.getImageData(0,0,1240,1754);for(let i=0;i<d.data.length;i+=4){const n=(Math.random()-.5)*40;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}g.putImageData(d,0,0)</script>`);await pp.screenshot({path:join(dir,'scura.png')});await pp.close();
    /* parole giuste su 100: le parole dell'originale ritrovate nello stesso ordine */
    const giuste=(orig,letto)=>{const a=orig.split(/\s+/).filter(Boolean),b=letto.split(/\s+/).filter(Boolean),L=Array(b.length+1).fill(0);
      for(const x of a){let prec=0;for(let j=1;j<=b.length;j++){const t=L[j];L[j]=x===b[j-1]?prec+1:Math.max(L[j],L[j-1]);prec=t}}return Math.round(L[b.length]/a.length*100)};
    const apriFoto=async()=>{await pg.evaluate(()=>location.hash='strumenti');await sleep(60);await pg.$$eval('[data-backtool]',x=>{const v=x.find(b=>b.offsetParent);if(v)v.click()});await sleep(30);await click('#stGruppi [data-open-tool="foto"]');await sleep(30)};
    const carica=async k=>{const f=await pg.$('[data-tool="foto"] #fFile');await f.uploadFile(join(dir,k+'.png'));
      await pg.waitForFunction(()=>!document.querySelector('[data-tool="foto"] .fLegge'),{timeout:120000});await sleep(50)};
    const frasi=()=>pg.$$eval('[data-tool="foto"] .fFrase p',x=>x.map(p=>p.textContent));
    await apriFoto();
    check(!!(await pg.$('[data-tool="foto"] .fScatta'))&&!!(await pg.$('[data-tool="foto"] .fUsa'))&&await pg.$eval('[data-tool="foto"] .fNonSalva',e=>e.textContent)==='La foto non si salva.','FT1: «Fai la foto», «Usa una foto che hai» e «La foto non si salva»');
    check(JSON.stringify(await frasi())==='["Fotografa una pagina del libro. Io te la leggo."]','F1');
    /* FT3 (web): almeno 90 parole giuste su 100 */
    const voci0=await pg.evaluate(()=>__voce.length);
    for(const k of ['A','B']){await carica(k);if(await pg.$('.fLeggi'))await click('.fLeggi');await sleep(40);const t=await pg.$eval('#rText',e=>e.value),n=giuste(PAG[k],t);
      check(!(await pg.$eval('[data-tool="read"]',e=>e.hidden))&&n>=90,`FT3: pagina ${k}, ${n} parole giuste su 100`);
      check(!(await pg.$eval('#rFoto',e=>e.hidden))&&!(await pg.$eval('#rNuova',e=>e.hidden)),`A6/FT5: pagina ${k} in Leggi per me con la miniatura e «Nuova foto»`);
      await click('#rNuova');await sleep(40)}
    check((await pg.evaluate(()=>__voce.length))===voci0,'§5.3: Lu non legge da sola: legge quando il bambino tocca');
    await carica('A');check(!(await pg.$('.fPezzo'))&&!(await pg.$eval('[data-tool="read"]',e=>e.hidden)),'§5.3: con un solo pezzo il passo 2 si salta');await click('#rNuova');await sleep(40);
    /* FT4: pagina C a pezzi, ordine dei tocchi, «conden-sazione» */
    await carica('C');const pz=await pg.$$eval('.fPezzo',x=>x.map(b=>[b.classList.contains('scelto'),b.textContent]));
    check(pz.length>=3&&pz.every(p=>p[0])&&JSON.stringify(pz.map(p=>p[1]))===JSON.stringify(pz.map((p,i)=>String(i+1))),'FT4: pagina C, almeno 3 pezzi con contorno e numero, tutti scelti in ordine '+pz.length);
    check(!(await pg.$$eval('.fPezzo',x=>x.some(b=>b.getAttribute('aria-label').includes('27')))),'§5.3: il numero di pagina in un angolo non è un pezzo');
    check(await pg.$$eval('.fPezzo',x=>x.every(b=>b.getBoundingClientRect().height>=44)),'Sofia §5: ogni pezzo si tocca su almeno 44 px');
    await click('.fTogli');await sleep(20);
    check(JSON.stringify(await frasi())==='["Tocca i pezzi nell\'ordine che vuoi."]'&&!(await pg.$$eval('.fPezzo.scelto',x=>x.length))&&await pg.$eval('.fLeggi',e=>e.disabled),'FT4: «Togli tutti», F7');
    await pg.$$eval('.fPezzo',x=>x[2].click());await pg.$$eval('.fPezzo',x=>x[0].click());await pg.$$eval('.fPezzo',x=>x[1].click());
    check(JSON.stringify(await pg.$$eval('.fPezzo',x=>x.map(b=>b.textContent)))==='["2","3","1"'+',""'.repeat(pz.length-3)+']','FT4: il numero segue l\'ordine dei tocchi');
    await click('.fLeggi');await sleep(60);const tc=await pg.$eval('#rText',e=>e.value);
    check(tc.startsWith('Parole da ricordare')&&tc.includes('condensazione. Quando')&&!tc.includes('conden-'),'FT4: Lu legge nell\'ordine dei tocchi e «conden-sazione» diventa «condensazione»');
    check(giuste(PAG.C1.replace('conden-','condensazione.')+' '+PAG.C2.replace(/^sazione\. /,''),tc.split('\n\n').slice(1).join(' '))>=90,'FT3: pagina C, almeno 90 parole giuste su 100');
    /* FT5: Leggi per me con la foto: velocità, parola colorata, righello, nessuna parola segnata */
    await click('#rGo');await sleep(150);check(!!(await pg.$('#rRate'))&&!!(await pg.$('#rRuler'))&&(await pg.$$eval('#rOut span',x=>x.length))>20&&!(await pg.$$eval('#rOut span',x=>x.some(s=>/incert|dubbi/.test(s.className)))),'FT5: testo grande con velocità, righello e parole da toccare, nessuna parola segnata');
    await click('#stopBtn, #rStop').catch(()=>{});
    /* §5.3: passando a un altro strumento la foto resta; tornando alla Casa si cancella (FT8) */
    await click('[data-tool="read"] [data-backtool]');await click('#stGruppi [data-open-tool="foto"]');await sleep(30);
    check((await pg.$$eval('.fPezzo',x=>x.length))===pz.length,'§5.3: tornando dalla lista la foto letta c\'è ancora');
    await pg.evaluate(()=>location.hash='casa');await sleep(80);await pg.evaluate(()=>location.hash='strumenti');await sleep(60);await click('#stGruppi [data-open-tool="foto"]');await sleep(30);
    check(!(await pg.$('.fPezzo'))&&!!(await pg.$('.fScatta'))&&!(await pg.$eval('#rText',e=>e.value.includes('evaporazione'))),'FT8: dopo il ritorno alla Casa foto e testo non ci sono più');
    const tracce=await pg.evaluate(async()=>{const dbs=indexedDB.databases?(await indexedDB.databases()).map(d=>d.name):[];const ls=Object.keys(localStorage).map(k=>localStorage.getItem(k)).join(' ');
      let cache=[];for(const k of await caches.keys())cache=cache.concat((await(await caches.open(k)).keys()).map(r=>r.url));return {dbs,ls,cache}});
    check(!tracce.dbs.length&&!/Bianca|evaporazione|LUCCIOLA LU VOLA|blob:|data:image/.test(tracce.ls)&&!tracce.cache.some(u=>/blob:|\.png|\.jpe?g/.test(u)),'FT8: nessuna traccia in localStorage, IndexedDB e Cache Storage '+JSON.stringify(tracce.dbs));
    /* §5.3: la foto girata si raddrizza da sola */
    await carica('Bgiu');if(await pg.$('.fLeggi'))await click('.fLeggi');await sleep(40);check(giuste(PAG.B,await pg.$eval('#rText',e=>e.value))>=90,'§5.3: la pagina capovolta si legge lo stesso');await click('#rNuova');await sleep(30);
    /* FT6: foto di disturbo. F10+F11 insieme sul giocattolo (E3), F8 al buio, F9 mossa; mai un testo inventato letto ad alta voce */
    await carica('gioco');check(JSON.stringify(await frasi())==='["Io leggo bene le lettere stampate dei libri.","Quelle scritte a mano ancora non le so leggere."]'&&!!(await pg.$('.fRifai'))&&!!(await pg.$('.fScrivi')),'FT6: giocattolo, F10 e F11 insieme con Rifai e Scrivi il testo');
    check(!(await pg.$eval('#rText',e=>e.value)),'FT6: nessun testo inventato');
    await click('.fRifai');await sleep(40);
    await carica('mossa');check(JSON.stringify(await frasi())==='["Proviamo in un altro modo: scrivi tu o chiedi a un grande?"]'&&!(await pg.$('.fRifai'))&&!!(await pg.$('.fScrivi')),'FT6: al secondo tentativo non riuscito F14, niente terza foto');
    await click('.fAzioni .btn.w');await sleep(20);
    await carica('mossa');check(JSON.stringify(await frasi())==='["La foto è un po\' mossa. Teniamo fermo il telefono?"]','FT6: foto mossa, F9');
    await pg.evaluate(()=>location.hash='casa');await sleep(40);await apriFoto();
    await carica('scura');check(JSON.stringify(await frasi())==='["La foto è un po\' scura. Proviamo con più luce?"]','FT6: foto al buio, F8');
    /* FT7: fotocamera negata */
    await pg.evaluate(()=>{localStorage.removeItem('lu-foto-cam-spiegato');navigator.mediaDevices.getUserMedia=()=>Promise.reject(Object.assign(new Error('no'),{name:'NotAllowedError'}))});
    await apriFoto();await click('.fScatta');await sleep(20);check(JSON.stringify(await frasi())==='["Per fare la foto mi serve la fotocamera."]','F2: Lu spiega prima della richiesta');
    await click('[data-tool="foto"] .fCorpo .btn.y');await sleep(60);
    check(JSON.stringify(await frasi())==='["Senza fotocamera non posso fotografare. Chiedi a un grande."]'&&!!(await pg.$('[data-tool="foto"] .fUsa'))&&!!(await pg.$('[data-tool="foto"] .fScrivi')),'FT7: permesso negato, F3 con «Usa una foto che hai» e «Scrivi il testo»');
    await click('[data-tool="foto"] .fScrivi');await sleep(40);check(!(await pg.$eval('[data-tool="read"]',e=>e.hidden))&&await pg.$eval('#rText',e=>e.value)==='','FT7: «Scrivi il testo» apre Leggi per me vuoto');
    /* FT9: «Usa nei Passi del problema» solo se lo strumento c'è ed è acceso (non ancora costruito: non c'è) */
    check(await pg.$eval('#rPassi',e=>e.hidden),'FT9: senza Passi del problema il pulsante non c\'è');
    /* F13: la prima volta, senza rete, il modello non c'è */
    const p2=await br.newPage();await p2.evaluateOnNewDocument(()=>{localStorage.setItem('lu-fascia','"b"')});await p2.goto(URL_APP,{waitUntil:'networkidle0'});await p2.evaluate(()=>location.hash='strumenti');await sleep(80);
    await p2.$eval('#stGruppi [data-open-tool="foto"]',e=>e.click());await p2.setOfflineMode(true);const f2=await p2.$('[data-tool="foto"] #fFile');await f2.uploadFile(join(dir,'A.png'));
    await p2.waitForFunction(()=>!document.querySelector('[data-tool="foto"] .fLegge'),{timeout:30000});
    check(await p2.$eval('[data-tool="foto"] .fFrase p',e=>e.textContent)==='La prima volta mi serve internet per prepararmi. Chiedi a un grande.'&&!!(await p2.$('[data-tool="foto"] .fScrivi')),'F13: prima volta senza rete');
    await p2.close();rmSync(dir,{recursive:true,force:true})}

  /* G: sul web niente plugin, «cuffie» non si sa; nell'app Android il Timer tiene acceso lo schermo con il plugin */
  check(await pg.evaluate(async()=>LuApp.nativo===null&&(await LuApp.cuffie())===null),'§14.1/G: sul web le cuffie non si sanno (null)');
  {const p3=await br.newPage();await p3.evaluateOnNewDocument(()=>{localStorage.setItem('lu-fascia','"b"');window.__acceso=[];
      window.Capacitor={Plugins:{LucciolaNativo:{tieniAcceso:o=>{window.__acceso.push(o.si);return Promise.resolve()},cuffie:()=>Promise.resolve({cuffie:true})}}}});
    await p3.goto(URL_APP,{waitUntil:'networkidle0'});await p3.evaluate(()=>location.hash='strumenti');await sleep(80);
    check(await p3.evaluate(async()=>(await LuApp.cuffie())===true),'G: nell\'app Android LuApp.cuffie() dice se ci sono le cuffie');
    await p3.$eval('#stGruppi [data-open-tool="timer"]',e=>e.click());await sleep(30);await p3.$eval('.tmTempo',e=>e.click());await sleep(60);await p3.$eval('.tmFerma',e=>e.click());await sleep(60);
    check(JSON.stringify(await p3.evaluate(()=>__acceso))==='[true,false]','G: il Timer accende e poi lascia lo schermo con il plugin');await p3.close()}
  check(!(await pg.evaluate(()=>'Notification' in window&&Notification.permission==='granted')),'AG8: nessuna notifica');
  check(!rete.length,'SC5: nessuna richiesta fuori dal sito '+JSON.stringify(rete));
  check(!errs.length,'nessun errore in console '+JSON.stringify(errs));
  await br.close();
}
console.log(ok.map(m=>'✓ '+m).join('\n'));if(ko.length)console.log(ko.map(m=>'✗ '+m).join('\n'));
console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
