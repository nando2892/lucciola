#!/usr/bin/env node
/* Prova del sito in due aree (LUC-120: F1-F6, PR1-PR7) in Chrome headless. Solo in locale.
   node tools/prova-sito.mjs                  → finto backend
   node tools/prova-sito.mjs --backend-vero   → il backend di piazza/ (PGlite e posta su file in una cartella temporanea)
   - copia il sito in una cartella temporanea e ci mette dati di PROVA (professionisti, guide, notizie): i dati veri in dati/ restano vuoti;
   - un finto backend su /api/candidature controlla i campi che arrivano dal modulo; con --backend-vero si controlla la riga
     salvata e la conferma a chi si candida, scritta come file (nessuna email esce);
   - ogni vista a 360px, anche con il testo al 200%: niente scroll orizzontale, niente segnaposto {…}, niente errori in console. */
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {cpSync,mkdtempSync,mkdirSync,writeFileSync,rmSync,readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const REPO=new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const PORTA=8093,PORTA_API=8794,BASE=`http://localhost:${PORTA}`;

/* ---------- copia del sito con dati di prova ---------- */
const R=mkdtempSync(join(tmpdir(),'lu-sito-'));
for(const x of ['index.html','professionisti.html','app.html','privacy.html','regolamento.html','css','js','testi','fonts'])cpSync(join(REPO,x),join(R,x),{recursive:true});
mkdirSync(join(R,'dati/guide/it'),{recursive:true});mkdirSync(join(R,'dati/notizie'),{recursive:true});
const oggi=new Date().toISOString().slice(0,10),fra=g=>new Date(Date.now()+g*864e5).toISOString().slice(0,10);
const persona={nome:'Prova Revisore',professione:'Psicologo',ordine:'Ordine di prova',albo:'000',regione:'Lazio',verifica:'https://example.org/albo'};
const pr=(nome,cognome,regione,extra={})=>({nome,cognome,titolo:'Psicologa',ordine:'Ordine di prova',albo:'1',regione,verifica:'https://example.org/'+cognome,...extra});
writeFileSync(join(R,'dati/professionisti.json'),JSON.stringify([
  pr('Dott.ssa Zeta Prova','Zeta','Lombardia',{citta:'Milano',modalita:'entrambi',contatto:'zeta@example.org'}),
  pr('Dott. Alfa Prova','Alfa','lombardia'),
  pr('Dott.ssa Emme Prova','Emme','Lombardia',{modalita:'online'}),
  {nome:'Non Verificato',titolo:'Psicologo',ordine:'X',albo:'2',regione:'Lombardia'},
  pr('Dott. Lazio Prova','Lazio','Lazio'),
]));
writeFileSync(join(R,'dati/guide/it/indice.json'),JSON.stringify([
  {id:'guida-prova',titolo:'GUIDA DI PROVA',sommario:'Sommario di prova',data:oggi},
  {id:'senza-revisore',titolo:'SENZA REVISORE',data:oggi}]));
writeFileSync(join(R,'dati/guide/it/guida-prova.json'),JSON.stringify({id:'guida-prova',titolo:'GUIDA DI PROVA',inbreve:['uno','due','tre'],
  sezioni:[{titolo:'Sezione',testo:'Primo paragrafo.\n\nSecondo paragrafo.',punti:['a','b']}],autore:'team',riletta_da:persona,
  data:oggi,prossima_revisione:fra(365),fonti:[{nome:'Fonte di prova',url:'https://example.org/fonte'}],conflitto:'Nessun conflitto.',tema_emotivo:true}));
writeFileSync(join(R,'dati/guide/it/senza-revisore.json'),JSON.stringify({id:'senza-revisore',titolo:'SENZA REVISORE',autore:'team',data:oggi}));
const nz=(id,zona,scad=fra(30))=>({id,zona,titolo:'NOTIZIA '+id,testo:'Testo',fonte:{nome:'Fonte',url:'https://example.org/'+id},data:oggi,scadenza:scad});
writeFileSync(join(R,'dati/notizie/it.json'),JSON.stringify([nz('it1','italia'),nz('lo1','lombardia'),nz('lo2','lombardia'),
  nz('lo-scaduta','lombardia',fra(-2)),nz('la1','lazio'),nz('mi1','milano')]));

/* ---------- backend: finto (/api/candidature) o vero (piazza/) ---------- */
const VERO=process.argv.includes('--backend-vero');
const POSTA=join(R,'.posta');
let candidatura=null,api;
if(VERO){
  /* solo variabili di prova: database e posta nella cartella temporanea, nessun SMTP */
  api=spawn('node',[join(REPO,'piazza/src/server.js')],{cwd:join(REPO,'piazza'),stdio:'ignore',env:{...process.env,PORT:String(PORTA_API),
    DATABASE_URL:'pglite://'+join(R,'.db'),POSTA:'file',CARTELLA_POSTA:POSTA,COOKIE_SECURE:'false',URL_SITO:BASE,
    CANDIDATURE_EMAIL:'candidature@localhost',REPERIBILI_EMAIL:'reperibile@localhost',SECONDI_TURNO_EMAIL:'secondo@localhost',
    RESPONSABILI_EMAIL:'responsabile@localhost',SPECIALISTI_EMAIL:'specialista@localhost',COLLOQUI_EMAIL:'professionista@localhost'}});
  api.close=()=>api.kill();
  for(let i=0;i<100;i++){try{await fetch(`http://127.0.0.1:${PORTA_API}/api/stato`);break}catch{await sleep(150)}}
}else api=createServer((req,res)=>{let b='';req.on('data',c=>b+=c);req.on('end',()=>{
  if(req.method==='POST'&&req.url==='/api/candidature'){candidatura=JSON.parse(b);res.writeHead(201,{'Content-Type':'application/json'});res.end('{}')}
  else{res.writeHead(404,{'Content-Type':'application/json'});res.end('{"errore":"non_trovato"}')}})}).listen(PORTA_API);
/* email scritte dal backend vero in POSTA: [{a, oggetto, testo}] */
const posta=()=>{try{return readdirSync(POSTA).map(f=>{const [testa,...corpo]=readFileSync(join(POSTA,f),'utf8').split('\n\n');
  return {a:testa.match(/^A: (.*)$/m)?.[1],oggetto:testa.match(/^Oggetto: (.*)$/m)?.[1],testo:corpo.join('\n\n')}})}catch{return []}};
const sito=spawn('node',[join(REPO,'tools/server-locale.mjs')],{env:{...process.env,RADICE:R,PORTA:String(PORTA),API:`http://127.0.0.1:${PORTA_API}`},stdio:'ignore'});
for(let i=0;i<40;i++){try{await fetch(BASE+'/index.html');break}catch{await sleep(150)}}

/* ---------- Chrome ---------- */
const chrome=spawn(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port=9334','--user-data-dir='+join(R,'.chrome'),'--no-first-run','about:blank'],{stdio:'ignore'});
let ver;for(let i=0;i<50;i++){try{ver=await (await fetch('http://127.0.0.1:9334/json/version')).json();break}catch{await sleep(200)}}
const ws=new WebSocket(ver.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let nid=0;const attese=new Map(),eventi=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&attese.has(m.id)){const {ok,ko}=attese.get(m.id);attese.delete(m.id);m.error?ko(new Error(JSON.stringify(m.error))):ok(m.result)}else eventi.push(m)};
const cdp=(method,params={},sessionId)=>new Promise((ok,ko)=>{const id=++nid;attese.set(id,{ok,ko});ws.send(JSON.stringify({id,method,params,sessionId}))});

let passati=0,falliti=0;
function check(nome,cond,extra=''){if(cond){passati++;console.log('✓',nome)}else{falliti++;console.log('✗',nome,extra)}}
async function scheda(larghezza,altezza=640){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  await cdp('Emulation.setDeviceMetricsOverride',{width:larghezza,height:altezza,deviceScaleFactor:1,mobile:larghezza<500},sessionId);
  const s={sessionId,
    async ev(expr){const r=await cdp('Runtime.evaluate',{expression:`(async()=>{${expr}})()`,awaitPromise:true,returnByValue:true},sessionId);
      if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value},
    async vai(url){await cdp('Page.navigate',{url},sessionId);await sleep(700);await s.aspetta("window.LuTesti&&LuTesti.ha('nav.metodo')")},
    async aspetta(expr,ms=5000){const fine=Date.now()+ms;while(Date.now()<fine){try{if(await s.ev('return !!('+expr+')'))return true}catch{}await sleep(120)}return false},
    async tasto(key,code,vk){for(const type of ['keyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:vk},sessionId)},
  };
  return s;
}
const erroriConsole=()=>eventi.filter(e=>e.method==='Runtime.exceptionThrown'||(e.method==='Runtime.consoleAPICalled'&&['error','warn'].includes(e.params.type)))
  .map(e=>JSON.stringify(e.params).slice(0,240));

/* testo al 200% (WCAG 1.4.4): ingrandisce solo il testo, come lo zoom del testo del browser */
const TESTO_200="const s=document.createElement('style');s.id='t200';s.textContent='html{font-size:200%!important}body{font-size:36px!important}';document.head.appendChild(s)";
const FAMIGLIE=['home','metodo','app-bambini','app-genitori','tutor','genitori','psicologia','guide','guida/guida-prova','notizie'];
const PRO=['pro','pro-professionisti','pro-iscrizione','pro-scuole','pro-guide'];

try{
  const A=await scheda(360,640);

  /* F1: le due porte nella prima schermata a 360px; passaggio tra le aree in ogni pagina, da tastiera */
  await A.vai(BASE+'/index.html');
  check('F1 home 360px: le due porte nella prima schermata',await A.ev(`const a=[...document.querySelectorAll('.porte a')];
    return a.length===2&&a.every(x=>{const r=x.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.width>0})`));
  check('F1 porta "professionista" verso professionisti.html',await A.ev("return document.querySelectorAll('.porte a')[1].getAttribute('href')==='professionisti.html'"));
  await A.tasto('Tab','Tab',9);await A.tasto('Tab','Tab',9);await A.tasto('Tab','Tab',9);
  check('F1 da tastiera: il terzo Tab arriva su "Professionisti ed enti"',await A.ev("return document.activeElement.getAttribute('href')==='professionisti.html'&&!!document.activeElement.closest('.aree')"),await A.ev('return document.activeElement.outerHTML.slice(0,120)'));
  await A.tasto('Enter','Enter',13);await sleep(900);
  check('F1 da tastiera: Invio apre l\'area professionisti',await A.ev("return location.pathname.endsWith('/professionisti.html')"));

  /* ogni vista: passaggio tra aree, niente scroll orizzontale, niente segnaposto; anche col testo al 200% */
  for(const [pagina,viste] of [['index.html',FAMIGLIE],['professionisti.html',PRO]])for(const doppio of [false,true]){
    await A.vai(`${BASE}/${pagina}`);if(doppio)await A.ev(TESTO_200);
    const male=[];
    for(const v of viste){
      await A.ev(`location.hash=${JSON.stringify(v)}`);await sleep(550);
      const r=await A.ev(`const on=document.querySelector('.view.on');return {vista:on&&on.dataset.view,
        largo:document.documentElement.scrollWidth,aree:document.querySelectorAll('.aree a').length===2&&!!document.querySelector('.aree a[aria-current]'),
        graffe:(document.body.innerText.match(/\\{[a-z_]+\\}/g)||[]).join(' '),h1:!!(on&&on.querySelector('h1')&&on.querySelector('h1').textContent.trim())}`);
      if(r.vista!==v.split('/')[0])male.push(`${v}: vista mostrata ${r.vista}`);
      if(r.largo>360)male.push(`${v}: scroll orizzontale (${r.largo}px)`);
      if(!r.aree)male.push(`${v}: manca il passaggio tra le aree`);
      if(r.graffe)male.push(`${v}: segnaposto ${r.graffe}`);
      if(!r.h1)male.push(`${v}: titolo h1 vuoto`);
    }
    check(`${pagina} ${doppio?'testo 200%':'360px'}: ${viste.length} viste senza scroll orizzontale, con passaggio tra aree e senza segnaposto`,!male.length,male.join('; '));
  }

  /* F2-F3 */
  await A.vai(BASE+'/index.html#app-genitori');
  check('F3 "L\'app per i genitori" dice cosa non vede: chat, numeri di aiuto, errori, orari',await A.ev(`const t=document.querySelector('[data-view="app-genitori"]').innerText;
    return ['La chat con Lu','I numeri di aiuto','Gli errori','Gli orari'].every(x=>t.includes(x))`));
  check('F2 viste nuove nella barra di navigazione',await A.ev("return ['#app-bambini','#app-genitori','#guide','#notizie'].every(h=>document.querySelector('.links a[href=\"'+h+'\"]'))"));

  /* F4: guide e notizie dagli stessi file dell'app (dati/guide, dati/notizie) */
  await A.vai(BASE+'/index.html#guide');await A.aspetta("document.querySelectorAll('#gdLista li').length");
  check('F4 guide: elenco da dati/guide/it/indice.json',await A.ev("return document.getElementById('gdLista').innerText.includes('GUIDA DI PROVA')"));
  await A.ev("document.querySelector('#gdLista a').click()");await A.aspetta("document.getElementById('h-guida').textContent==='GUIDA DI PROVA'");
  check('F4 guida: titolo, "Rivista da", fonti, Leggi per me',await A.ev(`const c=document.getElementById('gaCorpo').innerText;
    return location.hash==='#guida/guida-prova'&&c.includes('Rivista da Prova Revisore')&&c.includes('Fonte di prova')&&!!document.getElementById('gaLeggi')`));
  check('F4 guida su un tema emotivo: numeri di aiuto in fondo',await A.ev("return !!document.querySelector('#gaCorpo .sos a[href=\"tel:19696\"]')"));
  check('F4 guida: la voce "Guide" resta accesa nella barra',await A.ev("return document.querySelector('.links a[aria-current]')?.getAttribute('href')==='#guide'"));
  await A.ev("location.hash='guida/senza-revisore'");await sleep(600);
  check('BL1 guida senza "Rivista da" verificabile: non si pubblica',await A.ev("return document.getElementById('h-guida').textContent!=='SENZA REVISORE'&&!document.getElementById('gaCorpo').textContent"));
  await A.ev("location.hash='notizie'");await A.aspetta("document.querySelectorAll('#nzLista li').length");
  check('F4 notizie: "Tutta Italia"',await A.ev("const t=document.getElementById('nzLista').innerText;return t.includes('NOTIZIA it1')&&!t.includes('NOTIZIA lo1')"));
  await A.ev("const s=document.getElementById('nzZona');s.value='lombardia';s.dispatchEvent(new Event('change'))");
  check('NL3-NL4 notizie Lombardia: 2 valide + Italia, la scaduta non c\'è',await A.ev("const t=document.getElementById('nzLista').innerText;return t.includes('NOTIZIA lo1')&&t.includes('NOTIZIA lo2')&&t.includes('NOTIZIA it1')&&!t.includes('lo-scaduta')"));
  await A.ev("const s=document.getElementById('nzZona');s.value='lazio';s.dispatchEvent(new Event('change'))");
  check('NL4 regione con una sola notizia: messaggio onesto e notizie da tutta Italia',await A.ev("return document.getElementById('nzStato').innerText.includes('Per ora non ci sono novità')&&!document.getElementById('nzLista').innerText.includes('NOTIZIA la1')"));
  check('NL1 città solo se hanno notizie',await A.ev("const v=[...document.querySelectorAll('#nzZona option')].map(o=>o.value);return v.includes('milano')&&!v.includes('roma')"));

  /* F5: Trova un professionista */
  await A.vai(BASE+'/index.html#psicologia');await A.aspetta("document.getElementById('trRegione').options.length>20");
  await A.ev("const s=document.getElementById('trRegione');s.value='lombardia';s.dispatchEvent(new Event('change'))");
  const nomi=await A.ev("return [...document.querySelectorAll('#trLista h3')].map(h=>h.textContent)");
  check('F5 per regione, in ordine alfabetico, solo verificati',JSON.stringify(nomi)===JSON.stringify(['Dott. Alfa Prova','Dott.ssa Emme Prova','Dott.ssa Zeta Prova']),JSON.stringify(nomi));
  check('F5 ogni scheda ha il link di verifica all\'Albo',await A.ev("return [...document.querySelectorAll('#trLista .prof')].every(c=>c.querySelector('a[href^=\"https://example.org/\"]'))"));
  check('F5 nessuno con colloquio:true → il modulo di colloquio resta chiuso',await A.ev("return document.getElementById('psForm').hidden"));

  /* F6: Ferma animazioni */
  await A.ev("document.getElementById('motionT').click()");
  check('F6 "Ferma animazioni" ferma tutto (data-motion=off)',await A.ev("return document.documentElement.dataset.motion==='off'"));
  await A.ev("document.getElementById('motionT').click()");

  /* PR1-PR2, PR5: area professionisti e candidatura */
  await A.vai(BASE+'/professionisti.html');
  check('PR1 professionisti.html: 5 viste, stesso header e footer',await A.ev(`return [...document.querySelectorAll('.view')].map(v=>v.dataset.view).join()==='pro,pro-professionisti,pro-iscrizione,pro-scuole,pro-guide'
    &&!!document.querySelector('header.nav .brand')&&!!document.querySelector('footer .wordmark')&&getComputedStyle(document.body).fontFamily.includes('Lexend')`));
  check('PR5 regole di §6.3 nella pagina "Per i professionisti"',await A.ev("return document.querySelectorAll('[data-view=\"pro-professionisti\"] ol li').length===6"));
  await A.ev("location.hash='pro-iscrizione'");await A.aspetta("document.getElementById('proRegione').options.length>20");await sleep(600);
  check('PR2 modulo: 6 campi + informativa + regole',await A.ev("return document.querySelectorAll('#proForm input:not([type=checkbox]),#proForm select,#proForm textarea').length===6&&document.querySelectorAll('#proForm input[type=checkbox]').length===2"));
  /* LUC-149 (WCAG 3.3.1): invio vuoto → tutti i campi segnati, testo per campo sotto il campo e collegato, focus sul primo, riepilogo */
  const VUOTO=`const q=id=>document.getElementById(id),obb=['proNome','proProfessione','proAlbo','proRegione','proEmail','proPrivacy','proRegole'];
    const dentro=el=>{const r=el.getBoundingClientRect();return r.height>0&&r.top>=0&&r.bottom<=innerHeight};
    const testi=obb.map(id=>q(id+'Errore').textContent.trim());
    return {focus:document.activeElement.id,
      segnati:obb.every(id=>q(id).getAttribute('aria-invalid')==='true'&&q(id).getAttribute('aria-describedby').split(' ').includes(id+'Errore')),
      testiDiversi:testi.every(Boolean)&&new Set(testi).size===testi.length,nome:testi[0],
      visibile:dentro(q('proNome'))&&dentro(q('proNomeErrore')),
      bordo:getComputedStyle(q('proNome')).borderTopWidth,
      riepilogo:q('proStato').classList.contains('alert')&&q('proStato').innerText.includes('7')}`;
  const vuoto=async()=>{await A.ev("window.scrollTo(0,0);document.getElementById('proForm').requestSubmit()");await sleep(900);return A.ev(VUOTO)};
  for(const t200 of [false,true]){
    if(t200)await A.ev(TESTO_200);
    const v=await vuoto(),dove=t200?' (testo al 200%)':'';
    check('LUC-149 modulo vuoto: focus sul primo campo, 7 campi segnati e collegati'+dove,v.focus==='proNome'&&v.segnati,JSON.stringify(v));
    check('LUC-149 testo diverso per ogni campo, nomina il campo'+dove,v.testiDiversi&&/nome e cognome/i.test(v.nome),JSON.stringify(v));
    check('LUC-149 campo ed errore visibili senza scorrere a 360px'+dove,v.visibile,JSON.stringify(v));
    check('LUC-149 campo segnato non solo dal colore (bordo 3px) e riepilogo con il numero'+dove,v.bordo==='3px'&&v.riepilogo,JSON.stringify(v));
  }
  await A.ev("document.getElementById('t200').remove()");
  await A.ev("const n=document.getElementById('proNome');n.value='Anna';n.dispatchEvent(new Event('input'))");
  check('LUC-149 il segno sparisce quando il campo va bene',await A.ev("const n=document.getElementById('proNome');return !n.hasAttribute('aria-invalid')&&!document.getElementById('proNomeErrore').textContent"));
  await A.ev(`const q=id=>document.getElementById(id);q('proNome').value='Anna Prova';q('proProfessione').value='logopedista';q('proAlbo').value='Ordine TSRM PSTRP Roma n. 1';
    q('proRegione').value='lazio';q('proEmail').value='anna@example.org';q('proPrivacy').checked=true;q('proRegole').checked=true;q('proForm').requestSubmit()`);
  await A.aspetta("document.getElementById('proStato').innerText.includes('Grazie')");
  if(VERO){
    await sleep(300);const m=posta();
    check('PR2 backend vero: avviso al team e conferma a chi si candida (posta su file)',m.some(x=>x.a==='candidature@localhost')
      &&m.some(x=>x.a==='anna@example.org'&&/Gentile Anna Prova/.test(x.testo)),JSON.stringify(m.map(x=>[x.a,x.oggetto])));
  }else check('PR2 candidatura arriva a POST /api/candidature con i soli campi previsti',candidatura&&Object.keys(candidatura).sort().join()==='albo,consensi,email,messaggio,nome,professione,regione'
    &&candidatura.consensi.informativa&&candidatura.consensi.regole&&candidatura.regione==='lazio',JSON.stringify(candidatura));
  check('PR2 conferma a schermo, senza segnaposto',await A.ev("const t=document.getElementById('proStato').innerText;return t.includes('Grazie')&&!/\\{/.test(t)"));
  if(VERO){
    /* un messaggio con un numero di telefono si rifiuta e il modulo lo dice accanto al campo */
    await A.ev(`const q=id=>document.getElementById(id);q('proNome').value='Bruno Prova';q('proProfessione').value='psicologo';q('proAlbo').value='Ordine degli Psicologi del Lazio n. 2';
      q('proRegione').value='lazio';q('proEmail').value='bruno@example.org';q('proMessaggio').value='Chiamatemi al 333 123 4567';q('proPrivacy').checked=true;q('proRegole').checked=true;q('proForm').requestSubmit()`);
    await A.aspetta("document.getElementById('proMessaggio').getAttribute('aria-invalid')==='true'");
    check('PR2 backend vero: messaggio con dati personali rifiutato, focus sul messaggio e testo sotto il campo',await A.ev("return document.activeElement.id==='proMessaggio'&&document.getElementById('proStato').classList.contains('alert')&&/telefono/.test(document.getElementById('proMessaggioErrore').textContent)"));
  }

  /* desktop: le voci della barra non escono dallo schermo */
  const D=await scheda(1280,800);
  for(const p of ['index.html','professionisti.html']){await D.vai(`${BASE}/${p}`);
    check(`${p} 1280px: niente scroll orizzontale`,await D.ev('return document.documentElement.scrollWidth<=1280'))}

  const err=erroriConsole();
  check('nessun errore o avviso in console',!err.length,err.join('\n'));
}catch(e){falliti++;console.log('✗ prova interrotta:',e.message)}
finally{ws.close();chrome.kill();sito.kill();api.close();await new Promise(r=>chrome.exitCode!=null?r():chrome.once('exit',r));
  rmSync(R,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
console.log(`\n${passati} ok, ${falliti} falliti`);process.exit(falliti?1:0);
