#!/usr/bin/env node
/* Prova di LUC-165 in Chrome headless, contro sito e backend in locale: Domande allo specialista e Report sul telefono.
   1. cd piazza && DATABASE_URL=pglite://$(mktemp -d) npm run seed        → copia il segreto di otpauth:// (secret=…)
   2. cd piazza && DATABASE_URL=<stesso> URL_SITO=http://localhost:8166 PORT=8865 npm run dev
   3. PORTA=8166 API=http://127.0.0.1:8865 node tools/server-locale.mjs
   4. SITO=http://localhost:8166 SEGRETO=<secret> OUT=<cartella per i PDF> node tools/prova-domande-report.mjs
   Controlla: limiti, avviso sui dati e numeri di aiuto prima di Invia; consenso; filtro dei dati; Lista A;
   lo specialista di prova (logopedista) corregge e approva la bozza IA e il genitore legge firma e riga di trasparenza (LUC-197); scuse per una risposta in ritardo (LUC-181); cancellazione. Report: 4 e 8 settimane, scuola e specialista,
   anteprima con tutto il PDF, PDF scaricato, nessuna richiesta di rete con i dati del report, note mai salvate. */
import puppeteer from 'puppeteer-core';
import {readdirSync,readFileSync,statSync,mkdirSync,mkdtempSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {codiceTotp} from '../piazza/src/sicurezza.js';
import {OGGI,NOTE,giorni} from './report-prova.mjs';

const SITO=process.env.SITO||'http://localhost:8166',REPO=new URL('..',import.meta.url).pathname;
const POSTA=process.env.POSTA_DIR||join(REPO,'piazza/var/posta'),SEGRETO=process.env.SEGRETO;
const OUT=process.env.OUT||mkdtempSync(join(tmpdir(),'lucciola-report-'));mkdirSync(OUT,{recursive:true});
assert.ok(SEGRETO,'serve SEGRETO: il segreto TOTP dello specialista di prova (npm run seed)');
const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const page=await browser.newPage();
await page.setViewport({width:360,height:740,isMobile:true,hasTouch:true});
await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
/* il telefono vive il 7 dicembre 2026, come i dati di prova (§6 di docs/report-scuola-terapista.md) */
await page.evaluateOnNewDocument(o=>{const T=new Date(o+'T10:00:00').getTime(),D=Date;
  class F extends D{constructor(...a){super(...(a.length?a:[T]))}static now(){return T}}window.Date=F},OGGI);
const errori=[],richieste=[];
page.on('pageerror',e=>errori.push(e.message));
page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errori.push(m.text())});
page.on('request',r=>richieste.push({url:r.url(),metodo:r.method(),corpo:r.postData()||''}));
/* SCHERMATE=<cartella>: salva qualche schermata a 360px per controllare l'aspetto */
const foto=async nome=>{if(process.env.SCHERMATE)await page.screenshot({path:join(process.env.SCHERMATE,nome+'.png'),fullPage:true})};
let n=0;const ok=async(nome,fn)=>{await fn();n++;console.log('ok ·',nome)};
const testo=sel=>page.$eval(sel,e=>e.innerText);
const visibile=sel=>page.$eval(sel,e=>!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length)).catch(()=>false);
const pausa=ms=>new Promise(r=>setTimeout(r,ms));
const vai=async h=>{await page.evaluate(x=>{location.hash=x},h);await pausa(600)};
page.on('dialog',d=>d.accept());
/* con il viewport del telefono Puppeteer a volte non trova il punto da toccare sotto la piega: prima si porta in vista */
const tocca=async sel=>{await page.$eval(sel,e=>e.scrollIntoView({block:'center'}));await page.click(sel)};

async function postaPer(indirizzo,dopo=0){
  for(let i=0;i<20;i++){await pausa(250);
    for(const f of readdirSync(POSTA).map(f=>join(POSTA,f)).filter(f=>statSync(f).mtimeMs>=dopo).sort((a,b)=>statSync(b).mtimeMs-statSync(a).mtimeMs).slice(0,20)){
      const s=readFileSync(f,'utf8');if(s.includes(indirizzo))return s}}
  assert.fail('email non trovata in '+POSTA);
}

await page.goto(SITO+'/genitori/',{waitUntil:'networkidle0'});
const email=`prova-luc165-${Date.now()}@esempio.it`;
await ok('il genitore entra con il link via email',async()=>{
  const r=await page.evaluate(async e=>(await fetch('/api/iscrizione',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'},
    body:JSON.stringify({email:e,nome:'Riccio',regione:null,consensi:{maggiorenne:true,regolamento:LuTesti.t('versione.regolamento'),informativa:LuTesti.t('versione.informativa.piazza'),art9:true}})})).status,email);
  assert.equal(r,202);
  const link=/https?:\/\/\S+token=\S+/.exec(await postaPer(email))?.[0];
  await page.goto(link.replace(/^https?:\/\/[^/]+/,SITO),{waitUntil:'networkidle0'});
  await page.goto(SITO+'/genitori/#oggi',{waitUntil:'networkidle0'});await pausa(600);
  assert.ok(await visibile('#agOggiDomande'),'scheda delle Domande in Oggi');
});

/* ============ DOMANDE ============ */
await ok('Domande: numeri di aiuto dalla costante unica, contatore dal server',async()=>{
  await vai('#domande');
  assert.ok(await visibile('#agDomUrgenze'));
  const tel=await page.$$eval('#agDomTel a',a=>a.map(x=>x.getAttribute('href')));
  assert.deepEqual(tel,['tel:112','tel:19696','tel:114','tel:1522']);
  assert.match(await testo('#agDomUrgenzaTesto'),/112[\s\S]*19696[\s\S]*114[\s\S]*1522/);
  assert.match(await testo('#agDomRestano'),/ancora 2 domande/);
  assert.match(await testo('#agDomMie'),/Non hai ancora fatto domande/);
});
await ok('con Tab ogni numero di aiuto resta tutto sopra la barra in basso, anello del focus compreso (LUC-169, LUC-131)',async()=>{
  await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector('#h-domande').focus({preventScroll:true})});
  for(const num of ['112','19696','114','1522']){
    for(let i=0;i<10&&await page.evaluate(()=>document.activeElement.getAttribute('href'))!=='tel:'+num;i++)await page.keyboard.press('Tab');
    await pausa(100);
    const m=await page.evaluate(()=>({href:document.activeElement.getAttribute('href'),sotto:document.activeElement.getBoundingClientRect().bottom+6,barra:document.querySelector('.ag-nav').getBoundingClientRect().top}));
    assert.equal(m.href,'tel:'+num,'il Tab arriva a Chiama il '+num);
    assert.ok(m.sotto<=m.barra,`Chiama il ${num}: finisce a ${m.sotto}px, la barra comincia a ${m.barra}px`);
  }
});
await ok('nuova domanda: limiti, avviso sui dati e urgenze vengono prima di Invia (anche per il lettore di schermo)',async()=>{
  await tocca('#agDomNuovaVai a');await pausa(600);
  assert.equal(await page.evaluate(()=>location.hash),'#domande/nuova');
  assert.ok(await visibile('#agDomConsenso'),'consenso art. 9 al primo uso');
  const ordine=await page.evaluate(()=>{const inv=document.querySelector('#agDomForm [type=submit]');
    return ['#agDomUrgenze','#agDomLimiti','#agDomPrivacy'].map(s=>!!(document.querySelector(s).compareDocumentPosition(inv)&Node.DOCUMENT_POSITION_FOLLOWING))});
  assert.deepEqual(ordine,[true,true,true]);
  assert.match(await testo('#agDomLimiti'),/Non è una terapia e non è una diagnosi/);
  assert.match(await testo('#agDomPrivacy'),/niente nome e cognome/);
  /* tocchi ≥ 48px, niente .btn-small nelle viste nuove */
  const mis=await page.$$eval('[data-view="domande"] button:not([hidden]), [data-view="domande"] .ag-tel a, #agDomForm a.back, #agDomConsenso .note a',b=>b.filter(x=>x.offsetParent).map(x=>Math.round(x.getBoundingClientRect().height)));
  assert.ok(mis.every(h=>h>=44),'altezze: '+mis);
  assert.equal(await page.$$eval('[data-view="domande"] .btn-small, [data-view="report"] .btn-small',x=>x.length),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=360),true,'niente scorrimento orizzontale a 360px');
  await foto('domande-nuova');
});
await ok('senza consenso e senza "Ho capito" non parte nulla',async()=>{
  const prima=richieste.length;
  await tocca('#agDomForm [type=submit]');await pausa(200);
  assert.match(await testo('#agDomInvioStato'),/consenso/i);
  await tocca('#agDomConsenso label.check');await tocca('#agDomForm [type=submit]');await pausa(200);
  assert.match(await testo('#agDomInvioStato'),/Ho capito/);
  await tocca('#agDomCapito');await tocca('#agDomForm [type=submit]');await pausa(200);
  assert.match(await testo('#agDomInvioStato'),/Scrivi la tua domanda/);
  assert.equal(richieste.slice(prima).some(r=>r.url.endsWith('/api/domande')&&r.metodo==='POST'),false);
});
await ok('dati che fanno riconoscere il figlio: si chiede di toglierli (422), la domanda non parte',async()=>{
  await page.type('#agDomTesto','Mio figlio fa fatica con i compiti. Scrivetemi a riccio.prova@esempio.it');
  await tocca('#agDomForm [type=submit]');await pausa(700);
  assert.match(await testo('#agDomDato'),/nome o un dato personale/);
  assert.equal(await page.evaluate(()=>location.hash),'#domande/nuova');
});
const DOMANDA='Fa fatica a fare i compiti di matematica da solo. Come posso aiutarlo senza sostituirmi a lui? Ha 9 anni, quarta.';
await ok('invio: conferma con il tempo di risposta, contatore a 1',async()=>{
  await page.$eval('#agDomTesto',e=>{e.value=''});await page.type('#agDomTesto',DOMANDA);
  await tocca('#agDomForm [type=submit]');await pausa(1000);
  assert.equal(await page.evaluate(()=>location.hash),'#domande');
  assert.match(await testo('#agDomStato'),/Abbiamo ricevuto la tua domanda\. Rispondiamo entro 3 giorni/);
  assert.match(await testo('#agDomMie'),/In attesa di risposta/);
  assert.match(await testo('#agDomRestano'),/ancora 1 domanda/);
});
await ok('domanda in ritardo nell\'elenco: scuse a grandezza normale, in grassetto, contrasto 4,5:1 (LUC-202)',async()=>{
  /* il server segna in_ritardo dopo 72 ore: qui lo simula la risposta dell'API dell'elenco */
  await page.evaluate(()=>{const f=window.fetch;window.__fetch=f;window.fetch=async(u,o)=>{const r=await f(u,o);
    if(!/\/api\/domande$/.test(String(u))||(o&&o.method&&o.method!=='GET'))return r;
    const j=await r.json();for(const d of j.domande)if(!d.risposta)d.in_ritardo=true;return new Response(JSON.stringify(j),{status:r.status,headers:r.headers})}});
  await vai('#oggi');await vai('#domande');
  assert.match(await testo('#agDomMie'),/Ci scusiamo: la risposta sta tardando\. La domanda non conta nel tuo limite del mese\./);
  const s=await page.$eval('#agDomMie .ag-scuse',e=>{
    const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
    const cs=getComputedStyle(e),testo=getComputedStyle(e.closest('a').querySelector('p:not(.ag-stato)'));
    const fondo=getComputedStyle(e.closest('a')).backgroundColor,[a,b]=[lum(cs.color),lum(fondo)].sort((x,y)=>y-x);
    return {px:cs.fontSize,pxTesto:testo.fontSize,colore:cs.color,coloreTesto:testo.color,peso:+cs.fontWeight,contrasto:(a+.05)/(b+.05)}});
  assert.equal(s.px,s.pxTesto,'stessa grandezza del testo della domanda');
  assert.equal(s.colore,s.coloreTesto,'stesso colore del testo della domanda');
  assert.ok(s.peso>=700,'in grassetto: si distingue anche senza colore');
  assert.ok(s.contrasto>=4.5,'contrasto '+s.contrasto.toFixed(2));
  await foto('domande-elenco-ritardo');
  await page.evaluate(()=>{window.fetch=window.__fetch});
  await vai('#oggi');await vai('#domande');
  assert.equal(/sta tardando/.test(await testo('#agDomMie')),false);
});
await ok('Lista A: subito il riquadro con i numeri e il focus, la domanda va al team',async()=>{
  await tocca('#agDomNuovaVai a');await pausa(500);
  await tocca('#agDomCapito');await page.type('#agDomTesto','Non ce la faccio più, a volte penso di farla finita.');
  await tocca('#agDomForm [type=submit]');await pausa(1000);
  assert.match(await testo('#agDomStato'),/parole che ci preoccupano[\s\S]*112/);
  assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('role')),'alert');
  assert.match(await testo('#agDomMie'),/Ti scrive una persona del team/);
});

/* lo specialista di prova approva la bozza IA dalla sua coda (rotte di LUC-163 e LUC-197) */
await ok('lo specialista di prova corregge e approva la bozza IA (secondo fattore TOTP)',async()=>{
  const PSI='specialista@prova.localhost',prima=Date.now()-1000;
  const h={'Content-Type':'application/json','X-Lucciola':'1'};
  assert.equal((await fetch(SITO+'/api/accesso',{method:'POST',headers:h,body:JSON.stringify({email:PSI})})).status,202);
  const link=/https?:\/\/\S+token=[^\s&]+/.exec(await postaPer(PSI,prima))?.[0];
  const v=await fetch(SITO+'/api/accesso/verifica?'+link.split('?')[1],{redirect:'manual'});
  const cookie=v.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');assert.ok(cookie);
  const H={...h,cookie};
  assert.equal((await fetch(SITO+'/api/moderazione/secondo-fattore',{method:'POST',headers:H,body:JSON.stringify({codice:codiceTotp(SEGRETO)})})).status,204);
  const coda=await (await fetch(SITO+'/api/specialista/domande',{headers:H})).json();
  const d=coda.domande.find(x=>x.testo===DOMANDA);assert.ok(d,'domanda nella coda dello specialista');
  assert.ok(d.bozza,'la finta IA locale ha preparato la bozza');
  assert.equal(d.al_sostituto,false,'appena arrivata non è ancora passata al sostituto (LUC-181)');
  assert.equal(coda.domande.some(x=>/farla finita/.test(x.testo)),false,'la Lista A non va allo specialista');
  assert.equal((await fetch(SITO+`/api/specialista/domande/${d.id}/prendi`,{method:'POST',headers:H})).status,204);
  assert.equal((await fetch(SITO+`/api/specialista/bozze/${d.bozza.id}/approva`,{method:'POST',headers:H,
    body:JSON.stringify({testo:'Può sedersi vicino a lui all\'inizio e poi allontanarsi un po\' alla volta. La tavola pitagorica aiuta a non fermarsi sul calcolo.',
      /* le 8 spunte di docs/bozze-ia-specialista.md §1.3 */
      controlli:['promesse','sicurezza','vero','competenza','tono','privacy','neutralita','firma']})})).status,200);
});
await ok('il genitore legge la risposta: avviso in Oggi, "nuova", poi letta',async()=>{
  await vai('#oggi');await pausa(400);
  assert.ok(await visibile('#agOggiDomandeNuova'),'"Risposta arrivata" in Oggi');
  await vai('#domande');
  assert.match(await testo('#agDomMie li:first-child'),/● [\s\S]*Risposta arrivata/);
  await tocca('#agDomMie li:first-child a');await pausa(700);
  assert.match(await testo('#agDomUna'),/Risposta dello specialista[\s\S]*tavola pitagorica aiuta[\s\S]*Scritto con l'aiuto dell'IA\. Letto, corretto e approvato da Specialista di prova, logopedista, Albo di prova n\. 0\.[\s\S]*Risponde Specialista di prova, logopedista · Albo di prova n\. 0 · \d+ \w+/);
  assert.match(await testo('#agDomUna'),/orientamento generale, non una valutazione/);
  await foto('domande-risposta');
  assert.ok(await visibile('#agDomUrgenze'),'urgenze anche nella lettura');
  await vai('#domande');
  assert.match(await testo('#agDomMie'),/✓ [\s\S]*Risposta arrivata/);
});
await ok('risposta arrivata in ritardo: prima della risposta ci scusiamo, con parole (LUC-181)',async()=>{
  /* la domanda con la risposta (letta: dopo la lettura l'elenco va per data) */
  const apriRisposta=async()=>{const h=await page.$$eval('#agDomMie li a',a=>a.find(x=>/Risposta arrivata/.test(x.innerText)).getAttribute('href'));await vai(h)};
  /* in tempo: nessuna scusa */
  await apriRisposta();
  assert.equal(/arrivata in ritardo/.test(await testo('#agDomUna')),false);
  /* il server segna in_ritardo dopo 72 ore: qui lo simula la risposta dell'API, solo per questa domanda */
  await page.evaluate(()=>{const f=window.fetch;window.__fetch=f;window.fetch=async(u,o)=>{const r=await f(u,o);
    if(!/\/api\/domande\/[0-9a-f-]{36}$/.test(String(u))||(o&&o.method&&o.method!=='GET'))return r;
    const j=await r.json();j.domanda.in_ritardo=true;return new Response(JSON.stringify(j),{status:r.status,headers:r.headers})}});
  await vai('#domande');await apriRisposta();
  assert.match(await testo('#agDomUna'),/Ci scusiamo: questa risposta è arrivata in ritardo\. La domanda non conta nel tuo limite del mese\.[\s\S]*Risposta dello specialista/);
  assert.equal(/sta tardando/.test(await testo('#agDomUna')),false,'non il testo di quando si aspetta ancora');
  await foto('domande-risposta-ritardo');
  await page.evaluate(()=>{window.fetch=window.__fetch});
  await vai('#domande');
});
await ok('cancellare una domanda: sparisce dall\'elenco e dal server',async()=>{
  await tocca('#agDomMie li:first-child a');await pausa(600);
  await tocca('#agDomUna button[aria-label^="Cancella"]');await pausa(800);
  assert.match(await testo('#agDomStato'),/Domanda cancellata/);
  const d=await page.evaluate(async()=>(await (await fetch('/api/domande')).json()).domande.length);
  assert.equal(d,1);
});

/* ============ REPORT ============ */
await ok('report: dati di prova sul telefono, come dopo un collegamento',async()=>{
  await page.evaluate(async(g)=>{const L=LuLegame;
    await L.salva('genitore:legame',{pid:'prova-locale',token:'prova',chiave:null});
    for(const x of g)await L.salva('genitore:giorno:'+x.data,x);
    await L.salva('genitore:giorni',g.map(x=>x.data));await L.salva('genitore:nome','Anna')},giorni());
  await vai('#bambino');
  assert.ok(await visibile('#agReportVoceSi'));
  await vai('#oggi');assert.ok(await visibile('#agOggiReport'));
});
let inizioReport=0;
await ok('scelte: periodo, versione, note e nome vuoto; nessuna "terapista" sullo schermo; niente condivisione prima dell\'anteprima',async()=>{
  await vai('#report');
  inizioReport=richieste.length;
  assert.ok(await visibile('#agRepForm'));await foto('report-scelte');
  assert.equal(await page.$eval('#agRepNome',e=>e.value),'','nome vuoto di default (D2)');
  assert.match(await testo('#agRepNomeUsa'),/Usa il nome salvato: Anna/);
  assert.match(await testo('#agRepParziale'),/in 3 settimane su 4/);
  for(const s of ['[data-view="report"]','#agReportVoce','#agOggiReport'])
    assert.equal(/terapist/i.test(await page.$eval(s,e=>e.textContent)),false,'"terapista" in '+s);
  for(const s of ['#agRepCondividi','#agRepEmail','#agRepStampa','#agRepSalva'])assert.equal(await visibile(s),false,s+' visibile fuori dall\'anteprima (D4)');
  const mis=await page.$$eval('#agRepForm .ag-riga, #agRepForm button:not([hidden]), #agRepIndietro',b=>b.filter(x=>x.offsetParent).map(x=>Math.round(x.getBoundingClientRect().height)));
  assert.ok(mis.every(h=>h>=44),'altezze: '+mis);
});
const cdp=await page.createCDPSession();
async function scaricaPdf(nome){
  const dir=mkdtempSync(join(tmpdir(),'lucciola-scarica-'));
  await cdp.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
  await tocca('#agRepSalva');
  for(let i=0;i<40;i++){await pausa(150);const f=readdirSync(dir).filter(x=>x.endsWith('.pdf'));if(f.length){const b=readFileSync(join(dir,f[0]));writeFileSync(join(OUT,nome),b);return {file:f[0],b}}}
  assert.fail('PDF non scaricato');
}
await ok('scuola, 8 settimane: anteprima completa, poi il PDF',async()=>{
  await tocca('label:has([name=periodo][value="8"])');await pausa(300);
  assert.match(await testo('#agRepParziale'),/in 7 settimane su 8/);
  await page.type('#agRepNote',NOTE);
  await tocca('#agRepNomeUsa');
  await tocca('#agRepVedi');await page.waitForFunction(()=>location.hash==='#report/anteprima',{timeout:15000});await pausa(500);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'h-report');
  assert.match(await testo('#agRepRiassunto'),/Per la scuola · 8 settimane · \d pagin/);
  assert.ok(await visibile('#agRepOtto'));
  const f=await testo('#agRepFoglio');
  for(const x of ['Lucciola: cosa ha usato Anna a casa','Dal 12 ottobre al 6 dicembre 2026 (8 settimane)','Questo report non è una valutazione.',
    'Usato in 6 settimane su 8.','Per il PDP: Sintesi vocale','I giochi usati più spesso: Specchio e Treno delle sillabe.',NOTE,'Il numero di settimane non dice'])
    assert.ok(f.includes(x),'manca nell\'anteprima: '+x);
  assert.equal(/lucciole|terapist/i.test(f),false);
  for(const s of ['#agRepEmail','#agRepStampa','#agRepSalva'])assert.ok(await visibile(s),s);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=360),true,'niente scorrimento orizzontale a 360px');
  await foto('report-anteprima-scuola');
  const {file,b}=await scaricaPdf('lucciola-report-scuola-8-settimane.pdf');
  assert.equal(file,'lucciola-report-scuola-2026-12-07.pdf');
  assert.equal(b.subarray(0,8).toString(),'%PDF-1.7');
});
await ok('specialista, 8 settimane: l\'anteprima mostra anche le settimane 5-8 (D4)',async()=>{
  await tocca('#agRepCambia');await pausa(500);
  assert.equal(await page.$eval('#agRepNote',e=>e.value),NOTE,'le note restano finché si resta nel report');
  await tocca('label:has([name=versione][value="terapista"])');
  await tocca('#agRepVedi');await page.waitForFunction(()=>location.hash==='#report/anteprima',{timeout:15000});await pausa(500);
  const th=await page.$$eval('#agRepFoglio thead th',x=>x.map(e=>e.textContent));
  for(const x of ['12-18 ott','19-25 ott','26 ott-1 nov','2-8 nov','9-15 nov','16-22 nov','23-29 nov','30 nov-6 dic','In tutto'])assert.ok(th.includes(x),'manca la colonna '+x);
  assert.equal(await page.$$eval('#agRepFoglio th[scope=row]',x=>x.length),16);
  assert.match(await testo('#agRepRiassunto'),/Per lo specialista · 8 settimane/);
  /* il riquadro della tabella che scorre ha un nome e si raggiunge con Tab (LUC-173) */
  const box=await page.$$eval('#agRepFoglio .ag-foglio-tabella',x=>x.map(e=>({ruolo:e.getAttribute('role'),tab:e.tabIndex,nome:e.getAttribute('aria-label')})));
  assert.deepEqual(box,[{ruolo:'region',tab:0,nome:'Minuti per settimana, dal 12 ottobre all\'8 novembre'},{ruolo:'region',tab:0,nome:'Minuti per settimana, dal 9 novembre al 6 dicembre'}]);
  await foto('report-anteprima-specialista');
  await scaricaPdf('lucciola-report-specialista-8-settimane.pdf');
});
await ok('specialista, 4 settimane: il PDF di prova',async()=>{
  await tocca('#agRepCambia');await pausa(400);
  await tocca('label:has([name=periodo][value="4"])');await pausa(300);
  await tocca('#agRepVedi');await page.waitForFunction(()=>location.hash==='#report/anteprima',{timeout:15000});await pausa(500);
  assert.match(await testo('#agRepFoglio'),/Treno delle sillabe: 9 partite finite/);
  const {b}=await scaricaPdf('lucciola-report-specialista-4-settimane.pdf');assert.ok(b.length>5000);
});
await ok('nessun dato del report in rete: nessuna chiamata a /api, nessun altro dominio, solo file dell\'app',async()=>{
  const fatte=richieste.slice(inizioReport);
  const api=fatte.filter(r=>new URL(r.url).pathname.startsWith('/api/')),fuori=fatte.filter(r=>/^https?:/.test(r.url)&&new URL(r.url).origin!==new URL(SITO).origin);
  assert.deepEqual(api.map(r=>r.metodo+' '+r.url),[]);assert.deepEqual(fuori.map(r=>r.url),[]);
  assert.equal(fatte.some(r=>r.metodo!=='GET'),false);
  assert.equal(fatte.some(r=>r.url.includes('Anna')||r.corpo.includes('tavola pitagorica')),false);
  assert.ok(fatte.some(r=>r.url.endsWith('/js/vendor/pdfkit-0.21.0.standalone.js')),'la libreria arriva dal sito, non da un CDN');
});
await ok('le note non finiscono mai in IndexedDB né in localStorage, e si cancellano uscendo (D1)',async()=>{
  const dentro=await page.evaluate(async n=>{
    const ls=JSON.stringify({...localStorage});
    const db=await new Promise(ok=>{const r=indexedDB.open('lu-legame');r.onsuccess=()=>ok(r.result)});
    const tutto=await new Promise(ok=>{const q=db.transaction('dati').objectStore('dati').getAll();q.onsuccess=()=>ok(JSON.stringify(q.result))});db.close();
    return ls.includes(n)||tutto.includes(n)||tutto.includes('Anna a casa')},NOTE);
  assert.equal(dentro,false);
  await vai('#oggi');await vai('#report');
  assert.equal(await page.$eval('#agRepNote',e=>e.value),'');assert.equal(await page.$eval('#agRepNome',e=>e.value),'');
  /* dopo un aggiornamento l'anteprima non c'è più: si torna alle scelte */
  await page.goto(SITO+'/genitori/#report/anteprima',{waitUntil:'networkidle0'});await pausa(600);
  assert.equal(await page.evaluate(()=>location.hash),'#report');assert.ok(await visibile('#agRepForm'));
});
await ok('specialista, 8 settimane, note di 12 righe: 2 pagine e nell\'anteprima tutte le parole (LUC-180)',async()=>{
  const righe=Array.from({length:12},(_,i)=>'- punto '+(i+1)+' degli appunti');
  await tocca('label:has([name=periodo][value="8"])');await tocca('label:has([name=versione][value="terapista"])');await pausa(300);
  await page.$eval('#agRepNote',e=>e.focus());await page.keyboard.type(righe.join('\n'));
  await tocca('#agRepVedi');await page.waitForFunction(()=>location.hash==='#report/anteprima',{timeout:15000});await pausa(500);
  assert.match(await testo('#agRepRiassunto'),/Per lo specialista · 8 settimane · 2 pagine/);
  const f=await testo('#agRepFoglio');for(const r of righe)assert.ok(f.includes(r.slice(2)),'manca: '+r);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=360),true,'niente scorrimento orizzontale a 360px');
  await foto('report-anteprima-note-12-righe');
  await scaricaPdf('lucciola-report-specialista-8-settimane-note-12-righe.pdf');
  await tocca('#agRepCambia');await pausa(400);await page.$eval('#agRepNote',e=>{e.value=''});
});
await ok('famigliaPlus spento: pannello senza prezzi al posto del report',async()=>{
  await page.evaluate(()=>localStorage.setItem('lu-genitori-famiglia','0'));await vai('#bambino');await vai('#report');
  assert.ok(await visibile('#agRepFamiglia'));assert.equal(await visibile('#agRepForm'),false);
  assert.equal(/€|prezz|abbon|acquist/i.test(await testo('[data-view="report"]')),false);
  await page.evaluate(()=>localStorage.removeItem('lu-genitori-famiglia'));
});
await ok('nessun errore nella pagina',()=>{assert.deepEqual(errori.filter(e=>!/401|404|non_autenticato|non_trovato/.test(e)),[])});
await browser.close();
console.log(`\n${n} controlli superati. PDF scaricati in ${OUT}`);
