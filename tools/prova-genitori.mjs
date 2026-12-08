#!/usr/bin/env node
/* Prova dell'app genitori (LUC-118) in Chrome headless, contro sito e backend in locale.
   1. cd piazza && DATABASE_URL=pglite://$(mktemp -d) URL_SITO=http://localhost:8091 PORT=8798 npm run dev   (database nuovo: il backend accetta 10 iscrizioni l'ora per indirizzo)
   2. PORTA=8091 API=http://127.0.0.1:8798 node tools/server-locale.mjs
   3. SITO=http://localhost:8091 node tools/prova-genitori.mjs
   Controlla: 360px, accesso con il link via email e con il codice di 6 cifre (AG1), Oggi, Il mio bambino (TU1-TU9, 4 settimane, 8 settimane, scollega),
   Piazza dentro l'app, offline, tastiera, prefers-reduced-motion, nessuna richiesta fuori dall'origine. */
import puppeteer from 'puppeteer-core';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const SITO=process.env.SITO||'http://localhost:8091',REPO=new URL('..',import.meta.url).pathname;
const POSTA=process.env.POSTA_DIR||join(REPO,'piazza/var/posta');
const browser=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const page=await browser.newPage();
await page.setViewport({width:360,height:740,isMobile:true,hasTouch:true});
await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
const errori=[],fuori=[];
page.on('pageerror',e=>errori.push(e.message));
page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errori.push(m.text())});
page.on('request',r=>{const u=new URL(r.url());if(!['localhost','127.0.0.1'].includes(u.hostname)&&u.protocol.startsWith('http'))fuori.push(r.url())});
let n=0;const ok=async(nome,fn)=>{await fn();n++;console.log('ok ·',nome)};
const testo=sel=>page.$eval(sel,e=>e.innerText);
const visibile=sel=>page.$eval(sel,e=>!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length));
const vai=async h=>{await page.evaluate(x=>{location.hash=x},h);await new Promise(r=>setTimeout(r,500))};

await page.goto(SITO+'/genitori/',{waitUntil:'networkidle0'});

await ok('si apre su Oggi a 360px, senza scorrimento orizzontale',async()=>{
  assert.ok(await visibile('[data-view="oggi"] h1'));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=360),true);
  assert.equal(await page.$eval('.ag-nav [data-nav="oggi"]',a=>a.getAttribute('aria-current')),'page');
  assert.ok(await visibile('#agBenvenuto'));
});
await ok('tastiera: il primo Tab porta a "Vai al contenuto" con il focus visibile',async()=>{
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.className),'skip');
  assert.notEqual(await page.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),'none');
});
await ok('tocchi della barra in basso ≥ 48px',async()=>{
  const h=await page.$$eval('.ag-nav a',as=>as.map(a=>a.getBoundingClientRect()).map(r=>Math.min(r.width,r.height)));
  assert.ok(h.every(x=>x>=48),'misure: '+h.join(','));
});

/* l'ultima email arrivata a un indirizzo dopo un certo istante (il backend in locale le salva in piazza/var/posta) */
async function postaPer(indirizzo,dopo=0){
  for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,250));
    for(const f of readdirSync(POSTA).map(f=>join(POSTA,f)).filter(f=>statSync(f).mtimeMs>=dopo).sort((a,b)=>statSync(b).mtimeMs-statSync(a).mtimeMs).slice(0,20)){
      const s=readFileSync(f,'utf8');if(s.includes(indirizzo))return s}}
  assert.fail('email non trovata in '+POSTA);
}

/* accesso: stesso account della Piazza */
const email=`prova-genitori-${Date.now()}@esempio.it`;
await ok('iscrizione e accesso con il link via email',async()=>{
  const r=await page.evaluate(async e=>(await fetch('/api/iscrizione',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'},
    body:JSON.stringify({email:e,nome:'Lucertola',regione:null,consensi:{maggiorenne:true,regolamento:LuTesti.t('versione.regolamento'),informativa:LuTesti.t('versione.informativa.piazza'),art9:true}})})).status,email);
  assert.equal(r,202);
  const link=/https?:\/\/\S+token=\S+/.exec(await postaPer(email))?.[0];
  assert.ok(link,'link non trovato nell\'email');
  await page.goto(link.replace(/^https?:\/\/[^/]+/,SITO),{waitUntil:'networkidle0'});
  await page.goto(SITO+'/genitori/#oggi',{waitUntil:'networkidle0'});
  assert.equal(await visibile('#agBenvenuto'),false);
});

await ok('Piazza dentro l\'app: si apre una discussione con js/piazza.js',async()=>{
  await vai('#piazza');
  assert.ok(await visibile('#pzNuova'));
  await page.type('#pzTitolo','Prova dell\'app genitori');await page.type('#pzTesto','Come organizzate i compiti?');
  await page.click('#pzNuova [type=submit]');await new Promise(r=>setTimeout(r,800));
  assert.match(await testo('#pzNuova .status'),/\S/);
  assert.match(await page.evaluate(()=>location.hash),/^#piazza/);
});

/* LUC-199: cosa vede il genitore quando scrive (regolamento §9), con la finta IA del backend in locale */
await ok('Piazza h24: la riga "Un\'IA legge ogni messaggio" si vede a ogni ora',async()=>{
  await page.waitForFunction(()=>/IA legge ogni messaggio/.test(document.querySelector('#pzStato + [data-vivo]')?.innerText||''),{timeout:5000});
  assert.doesNotMatch(await page.$eval('[data-view="piazza"]',e=>e.innerText),/dalle 8 alle 22/);
});
await ok('§9.3: messaggio non uscito, senza rosso, con il motivo, il testo nel campo, Cambia e Chiedi a una persona',async()=>{
  await vai('#piazza');
  await page.type('#pzTitolo','Una giornata storta');await page.type('#pzTesto','Siete dei cretini, tutti quanti');
  await page.click('#pzNuova [type=submit]');
  await page.waitForFunction(()=>/non è ancora uscito/.test(document.querySelector('#pzNuova .status').innerText),{timeout:5000});
  const r=await page.$eval('#pzNuova .status',e=>({testo:e.innerText,alert:e.classList.contains('alert'),bottoni:[...e.querySelectorAll('button')].map(b=>b.textContent)}));
  assert.match(r.testo,/Alcune parole potrebbero ferire[\s\S]*Il tuo testo è ancora qui[\s\S]*sistema automatico e può sbagliare/);
  assert.equal(r.alert,false);assert.deepEqual(r.bottoni,['Cambia il messaggio','Chiedi a una persona']);
  assert.doesNotMatch(r.testo,/bloccat|violazion|vietat|segnalat/i);
  assert.equal(await page.$eval('#pzTesto',e=>e.value),'Siete dei cretini, tutti quanti');
  await page.click('#pzNuova .status .btn-glow');assert.equal(await page.evaluate(()=>document.activeElement.id),'pzTesto');
  await page.click('#pzNuova .status .btn-ghost');
  await page.waitForFunction(()=>/passato a una persona del team/.test(document.querySelector('#pzNuova .status').innerText),{timeout:5000});
  assert.equal(await page.$eval('#pzNuova .status',e=>e.classList.contains('salvato')),true);
  /* nell'elenco lo vede solo chi l'ha scritto, con l'etichetta */
  await page.waitForFunction(()=>/Solo tu lo vedi · lo legge una persona del team/.test(document.querySelector('#pzDiscussioni').innerText),{timeout:5000});
});
await ok('§9.5: P0 → riquadro con 112, 19696, 114 e Telefono Amico come pulsanti; resta sul messaggio quando lo riapri',async()=>{
  await page.$eval('#pzTitolo',e=>{e.value=''});await page.$eval('#pzTesto',e=>{e.value=''});
  await page.type('#pzTitolo','Non so cosa fare');await page.type('#pzTesto','Mio figlio dice che vuole morire');
  await page.click('#pzNuova [type=submit]');
  await page.waitForFunction(()=>document.querySelector('#pzNuova .status a[href="tel:112"]'),{timeout:5000});
  const tel=await page.$$eval('#pzNuova .status a',as=>as.map(a=>a.getAttribute('href')));
  assert.deepEqual(tel,['tel:112','tel:19696','tel:114','tel:0223272327']);
  assert.equal(await page.$eval('#pzNuova .status',e=>e.classList.contains('alert')),false);
  const h=await page.$$eval('#pzNuova .status a',as=>as.map(a=>a.getBoundingClientRect().height));assert.ok(h.every(x=>x>=44),h.join());
  /* riaperto: etichetta "Solo tu lo vedi" e di nuovo i numeri sotto il messaggio, senza tempi promessi */
  const id=await page.evaluate(async()=>(await (await fetch('/api/piazza/discussioni',{cache:'no-store'})).json()).discussioni.find(x=>x.titolo==='Non so cosa fare').id);
  await vai('#piazza/d/'+id);
  await page.waitForFunction(()=>document.querySelector('#pzPost a[href="tel:19696"]'),{timeout:5000});
  const post=await testo('#pzPost');
  assert.match(post,/Solo tu lo vedi · lo legge una persona del team/);assert.doesNotMatch(post,/12 ore/);
});

/* AG1: su iPhone il link apre Safari, non l'app installata. Dall'app si entra con il codice di 6 cifre della stessa email */
await ok('accesso dall\'app con il codice di 6 cifre dell\'email (AG1)',async()=>{
  assert.equal(await page.evaluate(async()=>(await fetch('/api/esci',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'}})).status),204);
  /* solo l'hash cambierebbe: si ricarica perché la Piazza rilegga la sessione */
  await page.goto(SITO+'/genitori/#piazza',{waitUntil:'networkidle0'});await page.reload({waitUntil:'networkidle0'});
  const prima=Date.now()-1000;
  await page.type('#pzEmailAccesso',email);await page.click('#pzAccesso [type=submit]');
  await page.waitForSelector('#agCodiceAccesso',{visible:true,timeout:5000});
  const mail=await postaPer(email,prima);
  assert.match(mail,/token=\S+&app=genitori/,'il link dell\'email deve portare all\'app genitori');
  const codice=/codice: (\d{6})/.exec(mail)?.[1];assert.ok(codice,'codice non trovato nell\'email');
  /* codice sbagliato: messaggio chiaro, si resta fuori */
  await page.type('#agCodiceAccessoCampo',codice==='000000'?'111111':'000000');await page.click('#agCodiceAccesso [type=submit]');
  await page.waitForFunction(()=>/\S/.test(document.querySelector('#agCodiceAccesso .status').textContent),{timeout:5000});
  assert.match(await testo('#agCodiceAccesso .status'),/codice non va/i);
  await page.$eval('#agCodiceAccessoCampo',e=>{e.value=''});await page.type('#agCodiceAccessoCampo',codice);
  /* l'app ricarica la pagina: si aspetta il documento nuovo (senza il segno messo in quello vecchio) */
  await page.evaluate(()=>{window.__vecchia=1});await page.click('#agCodiceAccesso [type=submit]');
  await page.waitForFunction(()=>!window.__vecchia&&document.readyState==='complete'&&window.LuTesti,{timeout:10000});
  await new Promise(r=>setTimeout(r,800));
  assert.equal(await page.evaluate(()=>location.hash),'#oggi/benvenuto');
  assert.equal(await page.evaluate(async()=>(await fetch('/api/sessione')).status),200);
  assert.equal(await visibile('#agBenvenuto'),false);
});

/* Il mio bambino: si simula un collegamento già fatto e 8 settimane di giorni salvati sul telefono */
await ok('Il mio bambino senza collegamento: passi, consenso, "cosa non vedi"',async()=>{
  await vai('#bambino');
  assert.ok(await visibile('#agBNo'));
  await page.click('#agInquadra');await new Promise(r=>setTimeout(r,200));
  assert.match(await testo('#agCollegaStato'),/consenso/i);
  assert.match(await page.$eval('.ag-cosa',e=>e.textContent),/chat con Lu[\s\S]*Respira con Lu/);
});
/* il bambino è simulato nella pagina con lo stesso js/legame.js: abbinamento vero con il backend, via del codice breve */
await ok('collegamento con il codice breve: 3 figure uguali sui due lati, prova HMAC verificata dal bambino',async()=>{
  const codice=await page.evaluate(async()=>{
    const L=LuLegame,b=await L.nuovaCoppia(),pid=L.casuali(16),codice=L.codiceBreve();
    const r=await fetch('/api/legame',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'},
      body:JSON.stringify({pid:L.b64u(pid),chiave:L.b64u(await L.pubblica(b.publicKey)),codice:await L.hashCodice(codice)})});
    window.__bimbo={b,pid,codice,token:(await r.json()).token};return codice});
  await page.click('#agConsenso');await page.click('#agScrivi');
  await page.type('#agCodiceCampo',codice.slice(0,5).toLowerCase()+'-'+codice.slice(5));
  await page.click('#agCodice [type=submit]');await page.waitForSelector('#agFigure:not([hidden])',{timeout:5000});
  const figGen=await page.$$eval('#agFigureElenco li',l=>l.map(x=>x.innerText.replace(/\s+/g,' ').trim()));
  const figB=await page.evaluate(async()=>{
    const L=LuLegame,x=window.__bimbo,pidS=L.b64u(x.pid);
    const d=await (await fetch('/api/legame/'+pidS+'/genitore',{headers:{Authorization:'Bearer '+x.token}})).json();
    const s=await L.segretoDaCodice(x.codice),pub=L.deb64u(d.chiave);
    if(!await L.provaOk(s,x.pid,pub,L.deb64u(d.prova)))return 'prova non valida';
    const k=await L.chiave(x.b.privateKey,pub,s,x.pid);x.chiave=k.chiave;
    return k.figure.map(f=>(L.FIGURE_SEGNO[f]+' '+LuTesti.t('figura.'+f)).replace(/\s+/g,' ').trim())});
  assert.deepEqual(figGen,figB);
  await page.click('#agFigureSi');await new Promise(r=>setTimeout(r,500));
  assert.ok(await visibile('#agBSi'));
});
/* il server consegna solo i pacchetti arrivati prima di oggi: qui la consegna si simula con pacchetti cifrati dal "bambino" */
await ok('riepilogo: settimana, prima il perché, niente ore né percentuali, TU5-TU9',async()=>{
  const pacchetti=await page.evaluate(async()=>{
    const L=LuLegame,x=window.__bimbo,iso=k=>{const d=new Date();d.setDate(d.getDate()-k);return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
    /* lunedì e martedì della settimana scorsa, un lunedì di due settimane fa e un giorno di 80 giorni fa: così la prova non dipende dal giorno in cui la lanci (LUC-174) */
    const dl=(new Date().getDay()+6)%7,out=[];
    for(const k of [dl+7,dl+6,dl+14,80]){const testo=L.serializza({data:iso(k),attivita:[{c:'game:bdpq',min:15,fatte:2,lucciole:2},{c:'tool:read',min:45,fatte:0,lucciole:0}]});
      out.push({id:crypto.randomUUID(),contenuto:await L.cifra(x.chiave,L.riempi(testo),x.pid)})}
    return out});
  let confermati=null;
  await page.setRequestInterception(true);
  const finto=r=>{const u=r.url();
    if(/\/api\/legame\/[^/]+\/pacchetti$/.test(u)&&r.method()==='GET')return r.respond({status:200,contentType:'application/json',body:JSON.stringify({pacchetti})});
    if(/pacchetti\/conferma$/.test(u)){confermati=JSON.parse(r.postData()).ids;return r.respond({status:204})}
    r.continue()};
  page.on('request',finto);
  await page.click('#agAggiorna');await new Promise(r=>setTimeout(r,800));
  page.off('request',finto);await page.setRequestInterception(false);
  assert.equal(confermati?.length,4,'conferma solo dopo aver salvato');
  await page.click('#agSettPrima');await new Promise(r=>setTimeout(r,300));    // i primi due giorni di prova sono nella settimana scorsa
  const r=await testo('#agRiepilogo');
  const perche=r.indexOf('Allena a riconoscere'),minuti=r.search(/circa \d+ minuti/);
  assert.ok(perche>=0&&minuti>perche,'il perché deve venire prima dei minuti (TU1)');
  assert.doesNotMatch(r,/%|\d{1,2}:\d{2}/);
  assert.match(r,/circa 1,5 ore/,'oltre 60 minuti si parla di ore, arrotondate alla mezz\'ora');
  assert.doesNotMatch(r,/partit/i,'il numero delle partite non si mostra (LUC-121)');
  assert.match(await testo('#agBSi'),/diritto del bambino/);                 // TU6
  assert.match(await testo('#agBSi'),/quale gioco piace di più/);             // TU8
  assert.match(await testo('#agBSi'),/Non è una valutazione né una diagnosi/);// TU9
  const rossi=await page.$$eval('#agBSi *',es=>es.filter(e=>{const m=/rgb\((\d+), (\d+), (\d+)/.exec(getComputedStyle(e).color);return m&&m[1]>180&&m[2]<90&&m[3]<90}).length);
  assert.equal(rossi,0,'niente rosso nel riepilogo (TU4)');
  for(let i=0;i<2;i++){await page.click('#agSettPrima');await new Promise(r=>setTimeout(r,300))}
  assert.equal(await page.$eval('#agSettPrima',b=>b.disabled),true,'si vedono solo 4 settimane');
  assert.match(await testo('#agRiepilogo'),/anche le pause servono/);       // TU5
});
await ok('i giorni più vecchi di 8 settimane si cancellano',async()=>{
  const g=await page.evaluate(()=>LuLegame.leggi('genitore:giorni'));
  assert.equal(g.length,3,'giorni rimasti: '+g);
});
/* Elena (LUC-133): con più di 3 attività la frase di Oggi non deve dire "e e" */
await ok('Oggi: con 5 attività nella settimana, i primi 3 nomi in ordine alfabetico e "e altri ancora", senza "e e" né numeri',async()=>{
  const oggi=await page.evaluate(async()=>{const d=new Date(),iso=new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
    await LuLegame.salva('genitore:giorno:'+iso,{data:iso,attivita:[{c:'game:bdpq',min:5,fatte:1,lucciole:1},{c:'game:syl',min:5,fatte:1,lucciole:1},
      {c:'game:ten',min:5,fatte:1,lucciole:1},{c:'tool:read',min:5,fatte:0,lucciole:0},{c:'tool:ruler',min:5,fatte:0,lucciole:0}]});return iso});
  await vai('#guide');await vai('#oggi');
  const f=await testo('#agOggiBambino');
  assert.match(f,/^Questa settimana ha usato: [^,]+, [^,]+, [^,]+ e altri ancora\.$/,f);
  assert.doesNotMatch(f,/\be e\b|minut|ore\b|%|volte/,f);   // niente "e e" né quantità (una cifra può stare nel nome: "Cornice del 10")
  const nomi=f.replace(/^[^:]+: /,'').replace(/ e altri ancora\.$/,'').split(', ');
  assert.deepEqual(nomi,[...nomi].sort((a,b)=>a.localeCompare(b,'it')));
  await page.evaluate(iso=>LuLegame.cancella('genitore:giorno:'+iso),oggi);
  await vai('#bambino');
});
await ok('scollega e cancella: niente chiave né riepilogo sul telefono',async()=>{
  page.once('dialog',d=>d.accept());await page.click('#agScollega');await new Promise(r=>setTimeout(r,500));
  assert.ok(await visibile('#agBNo'));
  assert.equal(await page.evaluate(async()=>(await LuLegame.leggi('genitore:legame'))??null),null);
  assert.equal(await page.evaluate(async()=>(await LuLegame.leggi('genitore:giorni'))??null),null);
  const st=await page.evaluate(async()=>{const L=LuLegame,x=window.__bimbo;
    const c=await L.cifra(x.chiave,L.riempi(L.serializza({data:'2026-12-01',attivita:[{c:'game:syl',min:5,fatte:1,lucciole:1}]})),x.pid);
    return (await fetch('/api/legame/'+L.b64u(x.pid)+'/pacchetti',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1',Authorization:'Bearer '+x.token},body:JSON.stringify({pacchetti:[c]})})).status});
  assert.equal(st,410,'dopo lo scollegamento il bambino riceve "abbinamento chiuso"');
});
await ok('profilo e feedback si aprono; senza backend nuovo un messaggio chiaro',async()=>{
  await vai('#profilo');assert.ok(await visibile('#agPreferenze'));
  await vai('#feedback');await page.click('#agFeedback [value=giochi]');await page.click('#agFeedback [value=mi_piace]');
  await page.click('#agFeedback [type=submit]');await new Promise(r=>setTimeout(r,500));
  assert.match(await testo('#agFeedback .status'),/Grazie/);
});
/* FB2: una frase della Lista A mostra subito il riquadro con i numeri, letto dallo screen reader (role="alert" con il focus) */
await ok('FB2: Lista A → riquadro con 112, 19696 e 114, role="alert" con il focus, una sola frase sul team',async()=>{
  await page.type('#agFbTesto','A volte penso che voglio morire, sono a pezzi.');
  await page.click('#agFeedback [value=altro]');await page.click('#agFeedback [value=migliorare]');
  await page.click('#agFeedback [type=submit]');
  await page.waitForSelector('#agFeedback .status [role=alert]',{timeout:5000});
  const r=await page.$eval('#agFeedback .status',e=>({tel:[...e.querySelectorAll('a')].map(a=>a.getAttribute('href')),
    focus:document.activeElement.getAttribute('role'),testo:e.innerText,alert:e.classList.contains('alert')}));
  assert.ok(['tel:112','tel:19696','tel:114'].every(x=>r.tel.includes(x)),r.tel.join());
  assert.equal(r.focus,'alert');assert.ok(r.alert);
  assert.match(r.testo,/Il tuo messaggio è importante/);assert.doesNotMatch(r.testo,/al più presto/);
  assert.doesNotMatch(await testo('#agFbAvviso'),/\[|\]/,'niente parentesi quadre nell\'avviso');
  /* il prossimo invio normale toglie il rosso */
  await page.click('#agFeedback [value=giochi]');await page.click('#agFeedback [value=mi_piace]');
  await page.click('#agFeedback [type=submit]');await new Promise(r=>setTimeout(r,600));
  assert.equal(await page.$eval('#agFeedback .status',e=>e.classList.contains('alert')),false);
});
await ok('FB3: il consiglio si vede e si cancella in "I miei dati"; un altro account non lo vede né lo cancella (AG10)',async()=>{
  await page.type('#agFbTesto','Il gioco dello specchio piace molto.');
  await page.click('#agFeedback [value=strumenti]');await page.click('#agFeedback [value=migliorare]');
  await page.click('#agFeedback [type=submit]');await new Promise(r=>setTimeout(r,500));
  await vai('#profilo');await page.waitForSelector('#agConsigli li',{timeout:5000});
  const voci=await page.$$eval('#agConsigli li',l=>l.map(x=>x.innerText));
  assert.equal(voci.length,4);assert.ok(voci.some(v=>/Strumenti · Si può migliorare/.test(v)&&/specchio/.test(v)),voci.join(' | '));
  const id=(await page.evaluate(async()=>(await (await fetch('/api/feedback')).json()).feedback.map(f=>f.id)))[0];
  /* secondo genitore, in un contesto separato: stesso backend, nessun accesso ai dati del primo */
  const ctx2=await browser.createBrowserContext(),p2=await ctx2.newPage();
  await p2.goto(SITO+'/genitori/#oggi',{waitUntil:'networkidle0'});
  const email2=`prova-genitori-2-${Date.now()}@esempio.it`;
  await p2.evaluate(async e=>fetch('/api/iscrizione',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'},
    body:JSON.stringify({email:e,nome:'Ranocchia',regione:null,consensi:{maggiorenne:true,regolamento:LuTesti.t('versione.regolamento'),informativa:LuTesti.t('versione.informativa.piazza'),art9:true}})}),email2);
  const link2=/https?:\/\/\S+token=\S+/.exec(await postaPer(email2))?.[0];
  await p2.goto(link2.replace(/^https?:\/\/[^/]+/,SITO),{waitUntil:'networkidle0'});
  const altro=await p2.evaluate(async id=>({lista:(await (await fetch('/api/feedback')).json()).feedback.length,
    cancella:(await fetch('/api/feedback/'+id,{method:'DELETE',headers:{'X-Lucciola':'1'}})).status,
    senzaCookie:(await fetch('/api/feedback',{credentials:'omit'})).status}),id);
  assert.deepEqual(altro,{lista:0,cancella:404,senzaCookie:401});
  await ctx2.close();
  /* il primo genitore cancella dalla sua lista */
  page.once('dialog',d=>d.accept());
  await page.click('#agConsigli li:first-child button');
  await page.waitForFunction(()=>document.querySelectorAll('#agConsigli li').length===3,{timeout:5000});
  assert.match(await testo('#agConsigliStato'),/cancellato/);
});
/* CO7: il ritrovo lo crea il team (staff con TOTP); qui la risposta di GET /piazza/ritrovi è finta, con la forma di docs/piazza-api.md */
await ok('CO7: la scheda Ritrovo compare solo con un ritrovo di oggi, aperto o in arrivo',async()=>{
  const ctx=await browser.createBrowserContext(),p=await ctx.newPage();await p.setViewport({width:360,height:740,isMobile:true});
  let risposta={acceso:false,ritrovi:[]};
  await p.setRequestInterception(true);
  p.on('request',r=>new URL(r.url()).pathname==='/api/piazza/ritrovi'?r.respond({status:200,contentType:'application/json',body:JSON.stringify(risposta)}):r.continue());
  const apri=async()=>{await p.goto(SITO+'/genitori/#guide',{waitUntil:'networkidle0'});await p.evaluate(()=>{location.hash='#oggi'});await new Promise(r=>setTimeout(r,600))};
  await apri();assert.equal(await p.$eval('#agRitrovo',e=>e.hidden),true,'spento: niente scheda');
  const tra=m=>new Date(Date.now()+m*60000).toISOString();
  /* aperto da 10 minuti, ma mai prima della mezzanotte di oggi (subito dopo mezzanotte inizia alle 00:00) */
  const mezzanotte=new Date().setHours(0,0,0,0),inizio=new Date(Math.max(mezzanotte,Date.now()-600000)).toISOString();
  risposta={acceso:true,ritrovi:[{id:'r1',discussione_id:'d1',titolo:'I compiti delle vacanze',inizio,fine:tra(20),in_corso:true}]};
  await apri();
  assert.equal(await p.$eval('#agRitrovo',e=>e.hidden),false);
  assert.match(await p.$eval('#agRitrovo',e=>e.innerText),/Il tema: I compiti delle vacanze[\s\S]*Il ritrovo è aperto/);
  assert.equal(await p.$eval('#agRitrovoApri',e=>e.getAttribute('href')),'#piazza/d/d1');
  /* il confine della mezzanotte, a qualunque ora: alle 00:00 di oggi è di oggi, un minuto prima è di ieri */
  risposta={acceso:true,ritrovi:[{id:'r3',discussione_id:'d3',titolo:'Da mezzanotte',inizio:new Date(mezzanotte).toISOString(),fine:tra(20),in_corso:true}]};
  await apri();assert.equal(await p.$eval('#agRitrovo',e=>e.hidden),false,'inizia alle 00:00 di oggi: scheda');
  risposta={acceso:true,ritrovi:[{id:'r4',discussione_id:'d4',titolo:'Da ieri',inizio:new Date(mezzanotte-60000).toISOString(),fine:tra(20),in_corso:true}]};
  await apri();assert.equal(await p.$eval('#agRitrovo',e=>e.hidden),true,'iniziato ieri: niente scheda');
  /* in arrivo oggi (se mancano meno di 2 minuti a mezzanotte la prova salta questo controllo) */
  if(new Date(Date.now()+120000).getDate()===new Date().getDate()){
    risposta={acceso:true,ritrovi:[{id:'r2',discussione_id:'d2',titolo:'Il sonno',inizio:tra(1),fine:tra(2),in_corso:false}]};
    await apri();assert.match(await p.$eval('#agRitrovoStato',e=>e.innerText),/inizia alle \d{2}:\d{2}/)}
  /* R-8 (LUC-199): con l'IA ferma o la Piazza protetta il ritrovo in corso finisce qui, quello in arrivo non si mostra */
  risposta={acceso:true,fermo:true,ritrovi:[{id:'r5',discussione_id:'d5',titolo:'I compiti delle vacanze',inizio,fine:tra(20),in_corso:true}]};
  await apri();assert.equal(await p.$eval('#agRitrovo',e=>e.hidden),false);
  assert.match(await p.$eval('#agRitrovoStato',e=>e.innerText),/finisce qui/);assert.equal(await p.$eval('#agRitrovoApri',e=>e.hidden),true);
  risposta={acceso:true,fermo:true,ritrovi:[{id:'r6',discussione_id:'d6',titolo:'Il sonno',inizio:tra(1),fine:tra(2),in_corso:false}]};
  await apri();assert.equal(await p.$eval('#agRitrovo',e=>e.hidden),true,'fermo e non ancora iniziato: niente scheda');
  await ctx.close();
});
await ok('offline: avviso chiaro',async()=>{
  await page.setOfflineMode(true);await page.evaluate(()=>dispatchEvent(new Event('offline')));
  assert.ok(await visibile('#agOffline'));await page.setOfflineMode(false);
});
await ok('nessun errore in console e nessuna richiesta fuori dall\'origine',()=>{
  assert.deepEqual(fuori,[]);assert.deepEqual(errori,[]);
});
await browser.close();
console.log(`\n${n} prove superate`);
