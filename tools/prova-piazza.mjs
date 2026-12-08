#!/usr/bin/env node
/* Prova end-to-end della Piazza (sito + coda moderatori) contro il backend vero, in Chrome headless. Solo in locale.
   1. account staff:      cd piazza && npm run staff -- --email mod@esempio.it --nome "Staff uno" --ruolo moderatore
                          npm run staff -- --email mod2@esempio.it --nome "Responsabile due" --ruolo amministratore
                          npm run staff -- --email psi@esempio.it --nome "Psicologa tre" --ruolo specialista --professione psicologo --albo "Albo Lazio n. 12345"
   2. backend:            cd piazza && URL_SITO=http://localhost:8080 npm run dev   (indirizzi finti @localhost per allerte e colloqui)
   3. sito:               node tools/server-locale.mjs
   4. prova:              S1=<segreto di mod> S2=<segreto di mod2> S3=<segreto di psi> node tools/prova-piazza.mjs
   I limiti per IP del backend (10 iscrizioni l'ora) valgono anche qui: per più giri di fila azzerate piazza/var/db. */
import {spawn} from 'node:child_process';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
const REPO=new URL('..',import.meta.url).pathname.replace(/\/$/,'');
const {codiceTotp}=await import(REPO+'/piazza/src/sicurezza.js');
const BASE=process.env.BASE||'http://localhost:8080';
const POSTA=REPO+'/piazza/var/posta';
const SEGRETI={'mod@esempio.it':process.env.S1,'mod2@esempio.it':process.env.S2,'psi@esempio.it':process.env.S3};
const S=process.env.TMPDIR||'/tmp';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* prima di aprire Chrome: sito e backend devono rispondere, i segreti TOTP devono esserci (istruzioni in testa al file) */
{const manca=[];
  try{const r=await fetch(BASE+'/api/sessione');if(![200,401].includes(r.status))manca.push(`backend dietro ${BASE}/api (risponde ${r.status}): avviate il punto 2`)}
  catch{manca.push(`sito su ${BASE}: avviate i punti 2 e 3`)}
  for(const [e,s] of Object.entries(SEGRETI))if(!s)manca.push(`segreto TOTP di ${e} (variabile S1/S2/S3, punto 1)`);
  if(manca.length){console.error('Prova non avviata. Manca:\n- '+manca.join('\n- '));process.exit(2)}}
const chrome=spawn(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port=9333','--user-data-dir='+S+'/chrome'+Date.now(),'--no-first-run','about:blank'],{stdio:'ignore'});
let ver;for(let i=0;i<50;i++){try{ver=await (await fetch('http://127.0.0.1:9333/json/version')).json();break}catch{await sleep(200)}}
const ws=new WebSocket(ver.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let nid=0;const attese=new Map(),eventi=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&attese.has(m.id)){const {ok,ko}=attese.get(m.id);attese.delete(m.id);m.error?ko(new Error(JSON.stringify(m.error))):ok(m.result)}else eventi.push(m)};
const cdp=(method,params={},sessionId)=>new Promise((ok,ko)=>{const id=++nid;attese.set(id,{ok,ko});ws.send(JSON.stringify({id,method,params,sessionId}))});

let passati=0,falliti=0;const errori=[];
function check(nome,cond,extra=''){if(cond){passati++;console.log('✓',nome)}else{falliti++;console.log('✗',nome,extra)}}

async function nuovaScheda(nome,larghezza=1200){
  const {browserContextId}=await cdp('Target.createBrowserContext');
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await cdp('Target.attachToTarget',{targetId,flatten:true});
  await cdp('Runtime.enable',{},sessionId);await cdp('Page.enable',{},sessionId);
  await cdp('Emulation.setDeviceMetricsOverride',{width:larghezza,height:900,deviceScaleFactor:1,mobile:larghezza<500},sessionId);
  const s={nome,sessionId,
    async ev(expr){const r=await cdp('Runtime.evaluate',{expression:`(async()=>{${expr}})()`,awaitPromise:true,returnByValue:true},sessionId);
      if(r.exceptionDetails)throw new Error(nome+': '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text));return r.result.value},
    async vai(url){await cdp('Page.navigate',{url},sessionId);await sleep(900)},
    async aspetta(expr,ms=6000){const fine=Date.now()+ms;while(Date.now()<fine){try{if(await s.ev('return !!('+expr+')'))return true}catch{}await sleep(150)}return false},
  };
  return s;
}
// errori in console
const consoleErr=()=>eventi.filter(e=>e.method==='Runtime.exceptionThrown'||(e.method==='Runtime.consoleAPICalled'&&e.params.type==='error')).map(e=>JSON.stringify(e.params).slice(0,300));

function ultimoLink(email){
  const f=readdirSync(POSTA).map(x=>join(POSTA,x)).filter(x=>readFileSync(x,'utf8').includes(email)).sort((a,b)=>statSync(b).mtimeMs-statSync(a).mtimeMs)[0];
  const m=f&&readFileSync(f,'utf8').match(/https?:\/\/\S+token=\S+/);return m&&m[0];
}
/* email arrivate a un indirizzo dopo un certo istante (allerte, colloqui) */
const emailA=(a,dopo=0)=>readdirSync(POSTA).map(x=>join(POSTA,x)).filter(x=>statSync(x).mtimeMs>=dopo)
  .map(x=>readFileSync(x,'utf8')).filter(x=>x.startsWith('A: '+a+'\n'));
async function aspettaLink(email,prima){for(let i=0;i<40;i++){const l=ultimoLink(email);if(l&&l!==prima)return l;await sleep(150)}return null}

const tag=Date.now().toString(36);
async function iscrivi(s,email,nome){
  await s.vai(BASE+'/#genitori/iscrizione');
  await s.aspetta("document.getElementById('pzIscrizione') && !document.getElementById('pzIscrizione').hidden");
  const prima=ultimoLink(email);
  await s.ev(`const q=id=>document.getElementById(id);q('pzEmail').value=${JSON.stringify(email)};q('pzNome').value=${JSON.stringify(nome)};
    ['pzMaggiorenne','pzRegole','pzArt9'].forEach(i=>q(i).checked=true);q('pzIscrizione').requestSubmit()`);
  const link=await aspettaLink(email,prima);
  check(`${s.nome}: link di iscrizione arrivato`,!!link);
  await s.vai(link);
  await s.aspetta("location.hash.includes('benvenuto') && document.getElementById('pzStato').textContent.length>0");
  check(`${s.nome}: dopo il link entra nella Piazza`,await s.ev("return location.hash.includes('benvenuto') && !document.getElementById('pzChi').hidden"),await s.ev('return location.href'));
}
async function pubblica(s,titolo,testo){
  await s.vai(BASE+'/#genitori');await s.aspetta("!document.getElementById('pzNuova').hidden");
  await s.ev(`const q=id=>document.getElementById(id);q('pzTitolo').value=${JSON.stringify(titolo)};q('pzTesto').value=${JSON.stringify(testo)};
    q('pzArgomento').value=q('pzArgomento').options[1].value;q('pzNuova').requestSubmit()`);
  await s.aspetta("document.querySelector('#pzNuova .status').textContent.length>0 || document.getElementById('pzStato').textContent.length>0");
  return s.ev("return (document.querySelector('#pzNuova .status').textContent+' | '+document.getElementById('pzStato').textContent)");
}
async function entraStaff(s,email){
  await s.vai(BASE+'/moderazione/');
  await s.aspetta("!document.getElementById('mAccesso').hidden");
  check(`${s.nome}: senza sessione la coda chiede il link`,await s.ev("return !document.getElementById('mAccesso').hidden && document.getElementById('mLavoro').hidden"));
  const prima=ultimoLink(email);
  await s.ev(`document.getElementById('mEmail').value=${JSON.stringify(email)};document.getElementById('mAccesso').requestSubmit()`);
  const link=await aspettaLink(email,prima);check(`${s.nome}: link staff arrivato`,!!link);
  await s.vai(link);
  await s.aspetta("location.pathname.startsWith('/moderazione') && !document.getElementById('mCodice').hidden");
  check(`${s.nome}: dopo il link chiede il secondo fattore`,await s.ev("return location.pathname.startsWith('/moderazione') && !document.getElementById('mCodice').hidden"),await s.ev('return location.href'));
  await s.ev(`document.getElementById('mOtp').value='000000';document.getElementById('mCodice').requestSubmit()`);
  await s.aspetta("document.querySelector('#mCodice .status').textContent.length>0");
  check(`${s.nome}: codice sbagliato rifiutato`,await s.ev("return document.getElementById('mLavoro').hidden && document.querySelector('#mCodice .status').textContent.length>0"));
  await s.ev(`document.getElementById('mOtp').value=${JSON.stringify(codiceTotp(SEGRETI[email]))};document.getElementById('mCodice').requestSubmit()`);
  await s.aspetta("!document.getElementById('mLavoro').hidden && document.getElementById('mCoda').getAttribute('aria-busy')==='false'");
  check(`${s.nome}: con il codice giusto vede la coda`,await s.ev("return !document.getElementById('mLavoro').hidden"));
}
const voceCon=testo=>`[...document.querySelectorAll('#mCoda .voce')].find(v=>v.textContent.includes(${JSON.stringify(testo)}))`;
async function ricaricaCoda(s){await s.ev("document.getElementById('mAggiorna').click()");await sleep(300);await s.aspetta("document.getElementById('mCoda').getAttribute('aria-busy')==='false'")}

try{
  const A=await nuovaScheda('Genitore A'),B=await nuovaScheda('Genitore B'),M=await nuovaScheda('Moderatrice'),M2=await nuovaScheda('Moderatrice 2');
  for(const x of [M,M2])await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`window.TAG='${tag}'`},x.sessionId);
  await iscrivi(A,`anna.${tag}@esempio.it`,'Anna '+tag);
  await iscrivi(B,`bruno.${tag}@esempio.it`,'Bruno '+tag);

  // 1. primo messaggio: in revisione (nuovo account)
  const tit=`Compiti lunghi ${tag}`;
  const es1=await pubblica(A,tit,'Ogni sera i compiti durano due ore. Come fate voi?');
  check('A: primo messaggio va in revisione',/revision|controll|lo legge una persona/i.test(es1),es1);

  // 2. moderatrice: accesso, coda, approva
  await entraStaff(M,'mod@esempio.it');
  check('coda: c\'è il messaggio di A in "R · In revisione"',await M.aspetta(voceCon(tit)+"?.classList.contains('R')"));
  check('coda: riquadro delle allerte in testa alla pagina',await M.ev("return !document.getElementById('mAllerte').hidden && document.getElementById('mAllerteUltima').textContent.length>0"));
  await M.ev(`${voceCon(tit)}.querySelector('.row .btn.primary').click()`);await sleep(400);
  check('coda: "Prendo io" registra la presa in carico',await M.ev(`return ${voceCon(tit)}.querySelector('.status').textContent.length>0`));
  await M.ev(`const v=${voceCon(tit)};v.querySelector('details').open=true;const s=v.querySelector('details select');s.value='verificato_ok';
    [...v.querySelectorAll('details button')].find(b=>b.textContent.includes('Approva')).click()`);
  await M.aspetta(`${voceCon(tit)}.querySelector('.status').textContent.includes('pubblicato')`);
  check('coda: approva pubblica il messaggio',await M.ev(`return ${voceCon(tit)}.querySelector('.status').textContent`).then(x=>/pubblicato/.test(x)));
  await M.ev(`[...${voceCon(tit)}.querySelectorAll('button')].find(b=>b.textContent.includes('nessuna violazione')).click()`);await sleep(600);
  check('coda: chiusa la segnalazione sparisce dalla coda',!(await M.ev(`return !!${voceCon(tit)}`)));

  // 3. B vede la discussione e risponde
  await B.vai(BASE+'/#genitori');await B.aspetta(`[...document.querySelectorAll('#pzDiscussioni h3')].some(h=>h.textContent===${JSON.stringify(tit)})`);
  const href=await B.ev(`return [...document.querySelectorAll('#pzDiscussioni a')].find(a=>a.textContent.includes(${JSON.stringify(tit)})).getAttribute('href')`);
  check('B: vede la discussione approvata',!!href);
  await B.vai(BASE+'/'+href);await B.aspetta("document.getElementById('pzTitoloDiscussione')");
  await B.ev(`document.getElementById('pzRTesto').value='Da noi aiuta fare pause di 10 minuti.';document.getElementById('pzRispondi').requestSubmit()`);
  await B.aspetta("document.querySelector('#pzRispondi .status').textContent.length>0");
  check('B: risposta inviata (in revisione come nuovo account)',await B.ev("return document.querySelector('#pzRispondi .status').textContent").then(x=>x.length>0));

  // 4. A scrive con parole della Lista A → riquadro con i numeri
  const titR=`Non ce la faccio ${tag}`;
  await A.ev("document.getElementById('pzStato').textContent=''");
  await pubblica(A,titR,'A volte penso che voglio morire, sono a pezzi.');
  await A.aspetta("document.querySelector('#pzNuova .status a[href=\"tel:112\"]')");
  check('A: Lista A mostra subito il riquadro 112/19696/114',await A.ev("return [...document.querySelectorAll('#pzNuova .status a')].map(a=>a.getAttribute('href')).join(',')").then(x=>x.includes('tel:112')&&x.includes('tel:19696')&&x.includes('tel:114')));
  check('A: il riquadro P0 ha role="alert" e il fuoco, come FB2 (LUC-215)',await A.ev("const a=document.querySelector('#pzNuova .status [role=alert]');return !!a && a.contains(document.activeElement) && a.tabIndex===-1 && !!a.querySelector('a[href=\"tel:112\"]')"));
  check('A: Lista A resta in revisione ("Il tuo messaggio è importante")',await A.ev("return document.querySelector('#pzNuova .status').textContent.includes('Il tuo messaggio è importante')"));

  // 5. coda: P0 chiuso dietro un clic, M1 ad A, sospensione di B
  await ricaricaCoda(M);
  check('coda: la prima voce è P0',await M.ev(`return document.querySelector('#mCoda .voce')?.classList.contains('P0')`)&&await M.ev(`return !![...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG))`));
  check('coda: il contenuto forte è chiuso',await M.ev("const v=[...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG));return !!v.querySelector('.forte') && !v.textContent.includes('morire')"));
  await M.ev("[...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).querySelector('.forte button').click()");
  await M.aspetta("[...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).textContent.includes('morire')");
  check('coda: con un clic il contenuto forte si apre',await M.ev("return [...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).textContent.includes('morire')"));
  check('coda: il fuoco va sul testo aperto',await M.ev("return document.activeElement?.classList.contains('txt')"));
  check('coda: il P0 mostra l\'allerta partita al reperibile',await M.ev("return [...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).textContent.includes('Lista A')"));
  await M.ev("[...[...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).querySelectorAll('button')].find(b=>b.textContent==='Passa allo Specialista').click()");
  await M.aspetta("/Specialista/.test([...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).querySelector(':scope > .status').textContent)");
  check('coda: P0 passato allo Specialista',await M.ev("return /Specialista/.test([...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).querySelector(':scope > .status').textContent)"));
  // M1 ad A dalla voce P0 (autore A)
  await M.ev(`const v=[...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG));const d=[...v.querySelectorAll('details')].pop();d.open=true;
    const fs=d.querySelector('fieldset');const sel=fs.querySelectorAll('select');sel[0].value='M4';sel[0].dispatchEvent(new Event('change'));sel[2].value='rischio_p0';
    fs.querySelector('.row button').click()`);
  await M.aspetta("![...[...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).querySelectorAll('details')].pop().querySelector('fieldset .txt').hidden");
  check('coda: messaggio M4 mandato con anteprima',await M.ev("return [...[...document.querySelectorAll('#mCoda .voce.P0')].find(v=>v.textContent.includes('Anna '+TAG)).querySelectorAll('details')].pop().querySelector('fieldset .txt').textContent.length>20"));
  // risposta di B in coda (nuovo account) → sospendi B
  const voceB=`[...document.querySelectorAll('#mCoda .voce')].find(v=>v.textContent.includes('Bruno '+TAG))`;
  check('coda: c\'è la risposta di B',await M.ev(`return !!${voceB}`));
  await M.ev(`const v=${voceB};const d=[...v.querySelectorAll('details')].pop();d.open=true;const fs=d.querySelectorAll('fieldset')[1];
    fs.querySelector('select').value='regola_4';fs.querySelector('input').value='3';[...fs.querySelectorAll('button')].find(b=>b.textContent==='Sospendi').click()`);
  await M.aspetta(`${voceB}.querySelector(':scope > .status').textContent.includes('sospeso')`);
  check('coda: sospensione di B registrata',await M.ev(`return ${voceB}.querySelector(':scope > .status').textContent`).then(x=>/sospeso/.test(x)));

  // 6. A legge il messaggio del team nel suo account
  await A.vai(BASE+'/#genitori/account');await A.aspetta("document.querySelectorAll('#pzTeam li').length>0");
  check('A: vede il messaggio del Team nell\'account',await A.ev("return document.getElementById('pzTeam').textContent.length>40"));

  // 7. B sospeso non può scrivere
  await B.vai(BASE+'/'+href);await B.aspetta("document.getElementById('pzTitoloDiscussione')");
  await B.ev("document.querySelector('#pzRispondi .status').textContent=''");
  await B.ev(`document.getElementById('pzRTesto').value='Prova dopo la sospensione';document.getElementById('pzRispondi').requestSubmit()`);
  await B.aspetta("document.querySelector('#pzRispondi .status').textContent.length>0");
  check('B: sospeso, il sito spiega che non può scrivere',await B.ev("return document.querySelector('#pzRispondi .status').textContent").then(x=>/sospeso/i.test(x)),await B.ev("return document.querySelector('#pzRispondi .status').textContent"));

  // 8. revisione: B la chiede con il pulsante accanto al messaggio del team, la stessa moderatrice non può decidere, la seconda sì
  await B.vai(BASE+'/#genitori/account');await B.aspetta("[...document.querySelectorAll('#pzTeam button')].some(b=>b.textContent.includes('revisione'))");
  check('B: accanto alla sospensione c\'è "Chiedo una revisione"',await B.ev("return [...document.querySelectorAll('#pzTeam button')].some(b=>b.textContent.includes('revisione'))"));
  await B.ev("[...document.querySelectorAll('#pzTeam button')].find(b=>b.textContent.includes('revisione')).click()");
  await B.aspetta("document.getElementById('pzTeam').textContent.includes('Richiesta inviata')");
  check('B: revisione chiesta dal sito',await B.ev("return document.getElementById('pzTeam').textContent.includes('Richiesta inviata')"));
  await M.ev("document.querySelector('[data-scheda=revisioni]').click()");await M.aspetta("document.querySelectorAll('#mRevisioni .voce').length>0");
  check('revisioni: il fuoco va sul titolo della scheda',await M.ev("return document.activeElement?.id==='hRevisioni'"));
  await M.ev("[...document.querySelectorAll('#mRevisioni .voce button')].find(b=>b.textContent.includes('Annullo')).click()");
  await M.aspetta("document.querySelector('#mRevisioni .voce .status').textContent.length>0");
  check('revisioni: chi ha deciso non può decidere la revisione',await M.ev("return document.querySelector('#mRevisioni .voce .status').textContent").then(x=>/diversa/.test(x)));
  await entraStaff(M2,'mod2@esempio.it');
  await M2.ev("document.querySelector('[data-scheda=revisioni]').click()");await M2.aspetta("document.querySelectorAll('#mRevisioni .voce').length>0");
  await M2.ev("[...document.querySelectorAll('#mRevisioni .voce button')].find(b=>b.textContent.includes('Annullo')).click()");
  await M2.aspetta("document.getElementById('mStato').textContent.includes('annullato')");
  check('revisioni: la seconda moderatrice annulla',await M2.ev("return document.getElementById('mStato').textContent").then(x=>/annullato/.test(x)));

  // 9. registro e report
  await M2.ev("document.querySelector('[data-scheda=registro]').click()");await M2.aspetta("document.querySelectorAll('#mRegistro tr').length>2");
  const righe=await M2.ev("return [...document.querySelectorAll('#mRegistro tr')].map(r=>r.textContent).join('\\n')");
  check('registro: mostra azioni con motivo dalla lista',/Sospensione/.test(righe)&&/mancanza di rispetto/.test(righe),righe.slice(0,300));
  check('registro: nessun testo dei messaggi',!/morire|compiti durano/.test(righe));
  await M2.ev("document.querySelector('[data-scheda=report]').click();document.getElementById('mReportForm').requestSubmit()");
  await M2.aspetta("document.querySelectorAll('#mReport table').length===8");
  check('report: 8 tabelle di soli numeri (con colloqui e domande)',await M2.ev("return document.querySelectorAll('#mReport table').length")===8);
  check('report: tabella Domande con la riga dei ritardi (§4 domande-specialista)',await M2.ev("const t=[...document.querySelectorAll('#mReport table')].find(x=>x.caption?.textContent==='Domande allo specialista');return !!t&&[...t.querySelectorAll('th')].some(h=>h.textContent==='In ritardo (oltre 3 giorni, o oltre 24 ore se delicate)')"));

  // 10. A cancella la discussione con la risposta di B (approvata prima) → segnaposto
  await M.ev("document.querySelector('[data-scheda=coda]').click()");await ricaricaCoda(M);
  await M.ev(`const v=${voceB};if(v){const d=v.querySelector('details');d.open=true;d.querySelector('select').value='verificato_ok';[...d.querySelectorAll('button')].find(b=>b.textContent.includes('Approva')).click()}`);await sleep(500);
  await A.vai(BASE+'/'+href);await A.aspetta("document.getElementById('pzTitoloDiscussione')");
  await A.ev("window.confirm=()=>true;[...document.querySelectorAll('#pzPost .acts button')].find(b=>b.textContent.includes('Cancella')).click()");await sleep(800);
  check('A: dopo la cancellazione l\'elenco si carica',await A.ev("return !/non ha funzionato/.test(document.getElementById('pzStato').textContent) && document.querySelectorAll('#pzDiscussioni li').length>0"));
  check('A: nell\'elenco la discussione cancellata è un segnaposto',await A.ev("return document.getElementById('pzDiscussioni').textContent.includes('cancellato dall')"));
  await B.vai(BASE+'/'+href);await B.aspetta("document.getElementById('pzTitoloDiscussione')");
  check('B: discussione cancellata con risposte → segnaposto',await B.ev("return document.getElementById('pzTitoloDiscussione').textContent").then(x=>/cancellato/i.test(x)),await B.ev("return document.getElementById('pzPost').textContent"));
  check('B: la sua risposta resta visibile',await B.ev("return document.getElementById('pzRisposte').textContent.includes('pause di 10 minuti')"));

  // 11. Moderazione v1.1 (LUC-29, LUC-31)
  // 11a. prova delle allerte dal pulsante
  const t0=Date.now();
  await M.ev("document.querySelector('[data-scheda=coda]').click();document.getElementById('mProvaAllerte').click()");
  await M.aspetta("document.getElementById('mAllerteStato').textContent.length>0");
  check('allerte: "Prova adesso" parte',await M.ev("return !document.getElementById('mAllerteStato').classList.contains('alert')"));
  await sleep(500);
  check('allerte: la prova arriva a reperibile, secondo di turno e responsabile',['reperibile@localhost','secondo@localhost','responsabile@localhost'].every(a=>emailA(a,t0).some(x=>x.includes('prova giornaliera'))));
  const conf=emailA('reperibile@localhost',t0).find(x=>x.includes('prova giornaliera')).match(/https?:\/\/\S+allerte\/conferma\?token=\S+/)[0];
  await M.vai(conf);await M.aspetta("!document.getElementById('mLavoro').hidden");
  check('allerte: il link "ho letto" porta alla coda con la conferma',await M.ev("return location.hash==='#allerta-letta' && document.getElementById('mStato').textContent.length>0"));
  check('allerte: la coda mostra la prova confermata',await M.aspetta("/confermata/.test(document.getElementById('mAllerteUltima').textContent)"));

  // 11b. lo Psicologo vede solo il caso passato e scrive al genitore
  const PS=await nuovaScheda('Psicologa');
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`window.TAG='${tag}'`},PS.sessionId);
  await entraStaff(PS,'psi@esempio.it');
  check('Psicologo: in coda solo il caso passato',await PS.ev("const v=[...document.querySelectorAll('#mCoda .voce')];return v.length>0 && v.every(x=>x.textContent.includes('Specialista')) && v.some(x=>x.textContent.includes('Anna '+TAG))"));
  check('Psicologo: niente schede di moderazione né "Prendo io"',await PS.ev("return document.querySelector('[data-scheda=registro]').hidden && document.querySelector('[data-scheda=piazza]').hidden && ![...document.querySelectorAll('#mCoda button')].some(b=>b.textContent==='Prendo io')"));
  await PS.ev(`const v=[...document.querySelectorAll('#mCoda .voce')].find(x=>x.textContent.includes('Anna '+TAG));const d=[...v.querySelectorAll('details')].pop();d.open=true;
    d.querySelector('textarea').value='Ciao, sono la psicologa del team. Se ti va, scrivimi qui.';[...d.querySelectorAll('button')].pop().click()`);
  await PS.aspetta("[...document.querySelectorAll('#mCoda .voce')].find(x=>x.textContent.includes('Anna '+TAG)).querySelector(':scope > .status').textContent.length>0");
  await A.vai(BASE+'/#genitori/account');await A.aspetta("document.getElementById('pzTeam').textContent.includes('psicologa del team')");
  check('A: legge il messaggio dello Psicologo con l\'etichetta',await A.ev("const li=[...document.querySelectorAll('#pzTeam li')].find(l=>l.textContent.includes('psicologa del team'));return !!li && li.querySelector('.badge').textContent==='Specialista'"));

  // 11c. A cambia il nome visibile; "Anna Rossi" non va
  await A.ev("document.getElementById('pzNuovoNome').value='Anna Rossi';document.getElementById('pzNomeForm').requestSubmit()");
  await A.aspetta("document.querySelector('#pzNomeForm .status').textContent.length>0");
  check('A: nome e cognome rifiutati',await A.ev("return document.querySelector('#pzNomeForm .status').classList.contains('alert')"));
  await A.ev(`document.getElementById('pzNuovoNome').value='Anna sera ${tag}';document.getElementById('pzNomeForm').requestSubmit()`);
  await A.aspetta(`document.getElementById('pzAccountChi').textContent.includes('Anna sera ${tag}')`);
  check('A: nome visibile cambiato',await A.ev(`return document.getElementById('pzAccountChi').textContent.includes('Anna sera ${tag}')`));

  // 11d. la moderatrice pubblica come "Team Lucciola" negli Avvisi del Team
  const titAvv=`Benvenuti ${tag}`;
  await M.vai(BASE+'/#genitori');await M.aspetta("!document.getElementById('pzNuova').hidden");
  check('team: firma "Team Lucciola" disponibile dopo il secondo fattore',await M.ev("return !document.getElementById('pzFirma').closest('label').hidden && !document.querySelector('#pzArgomento [value=avvisi]').hidden"));
  await M.ev(`const q=id=>document.getElementById(id);q('pzTitolo').value=${JSON.stringify(titAvv)};q('pzTesto').value='Presentatevi in Primi passi. Vi aspettiamo.';
    q('pzArgomento').value='avvisi';q('pzFirma').checked=true;q('pzNuova').requestSubmit()`);
  await M.aspetta("location.hash.startsWith('#genitori/d/')");
  const hrefAvv=await M.ev("return location.hash");
  await B.vai(BASE+'/'+hrefAvv);await B.aspetta("document.getElementById('pzTitoloDiscussione')");
  check('B: l\'avviso è firmato "Team Lucciola", senza il nome di chi l\'ha scritto',await B.ev("const p=document.getElementById('pzPost');return p.textContent.includes('Team Lucciola') && !p.textContent.includes('Staff uno')"));
  check('B: negli Avvisi un genitore non apre discussioni',await B.ev("return document.querySelector('#pzArgomento [value=avvisi]').hidden"));

  // 11e. chiudere la discussione: B la segnala, la moderatrice la chiude dalla coda
  const idAvv=decodeURIComponent(hrefAvv.split('/').pop());
  await B.ev(`await fetch('/api/piazza/messaggi/${idAvv}/segnalazioni',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'},body:JSON.stringify({motivo:4})})`);
  await M.vai(BASE+'/moderazione/');await M.aspetta("!document.getElementById('mLavoro').hidden && document.getElementById('mCoda').getAttribute('aria-busy')==='false'");
  await M.aspetta(voceCon(titAvv));
  await M.ev(`const v=${voceCon(titAvv)};const d=[...v.querySelectorAll('details')].find(x=>x.querySelector('summary').textContent==='Discussione intera');d.open=true;
    [...d.querySelectorAll('button')].find(b=>b.textContent==='Chiudi la discussione').click()`);
  await M.aspetta(`${voceCon(titAvv)}.querySelector(':scope > .status').textContent.length>0`);
  await cdp('Page.reload',{},B.sessionId);await sleep(900);await B.aspetta("document.getElementById('pzTitoloDiscussione')");
  check('B: discussione chiusa, niente modulo di risposta',await B.ev("return !document.getElementById('pzChiusa').hidden && document.getElementById('pzRispondi').hidden"));

  // 11f. modalità protetta e sola lettura dalla scheda "Piazza" (responsabile)
  await M2.ev("document.querySelector('[data-scheda=piazza]').click()");await M2.aspetta("document.getElementById('mModalitaAttuale').textContent.length>0");
  await M2.ev("document.getElementById('mModalita').value='protetta';document.getElementById('mModalita').dispatchEvent(new Event('change'));document.getElementById('mModalitaForm').requestSubmit()");
  await M2.aspetta("document.querySelector('#mModalitaForm .status').textContent.length>0");
  await A.vai(BASE+'/#genitori');await A.aspetta("!document.getElementById('pzModalita').hidden");
  check('A: in modalità protetta l\'avviso in testa con il 112',await A.ev("return document.getElementById('pzModalita').textContent.includes('112') && /lentamente/.test(document.getElementById('pzModalita').textContent)"));
  await A.ev("document.querySelector('#pzNuova .status').textContent='';document.getElementById('pzStato').textContent=''");
  const esP=await pubblica(A,`In protetta ${tag}`,'Oggi come va con i compiti?');
  check('A: in modalità protetta il messaggio aspetta una persona',/lentamente/.test(esP),esP);
  await M2.ev("document.getElementById('mModalita').value='sola_lettura';document.getElementById('mModalita').dispatchEvent(new Event('change'));document.getElementById('mModalitaForm').requestSubmit()");
  await sleep(500);
  await B.vai(BASE+'/#genitori');await B.aspetta("/solo leggere/.test(document.getElementById('pzModalita').textContent)");
  check('B: in sola lettura niente moduli, "Segnala" resta',await B.ev("return document.getElementById('pzNuova').hidden && /Segnala/.test(document.getElementById('pzModalita').textContent)"));
  await M2.ev("document.getElementById('mModalita').value='normale';document.getElementById('mModalita').dispatchEvent(new Event('change'));document.getElementById('mModalitaForm').requestSubmit()");
  await sleep(500);
  await cdp('Page.reload',{},B.sessionId);await sleep(900);await B.aspetta("document.getElementById('pzModalita').hidden");
  check('B: di nuovo normale, l\'avviso sparisce',await B.ev("return document.getElementById('pzModalita').hidden"));

  // 11g. prova chiusa: codice di invito (solo il responsabile)
  check('inviti: la moderatrice non li vede',await M.ev("document.querySelector('[data-scheda=piazza]').click();return document.getElementById('mInviti').hidden"));
  await M2.ev("document.getElementById('mSoloInvito').checked=true;document.getElementById('mSoloInvitoForm').requestSubmit()");await sleep(400);
  await M2.ev("document.getElementById('mUsi').value='1';document.getElementById('mInvitoForm').requestSubmit()");
  await M2.aspetta("!document.getElementById('mCodiceInvito').hidden");
  const codice=(await M2.ev("return document.getElementById('mCodiceInvito').textContent")).match(/[A-Z2-9]{5}-[A-Z2-9]{5}/)?.[0];
  check('inviti: codice creato e mostrato una volta',!!codice);
  const C=await nuovaScheda('Genitore C');
  await C.vai(BASE+'/#genitori/iscrizione');await C.aspetta("!document.getElementById('pzInvitoBox').hidden");
  check('C: in prova chiusa il modulo chiede il codice di invito',await C.ev("return !document.getElementById('pzInvitoBox').hidden"));
  const emailC=`carla.${tag}@esempio.it`,primaC=ultimoLink(emailC);
  await C.ev(`const q=id=>document.getElementById(id);q('pzEmail').value=${JSON.stringify(emailC)};q('pzNome').value='Carla ${tag}';q('pzInvito').value='SBAGL-IATO2';
    ['pzMaggiorenne','pzRegole','pzArt9'].forEach(i=>q(i).checked=true);q('pzIscrizione').requestSubmit()`);
  await C.aspetta("document.querySelector('#pzIscrizione .status').textContent.length>0");
  check('C: codice sbagliato rifiutato',await C.ev("return /codice di invito/.test(document.querySelector('#pzIscrizione .status').textContent)"));
  await C.ev(`const q=id=>document.getElementById(id);q('pzInvito').value=${JSON.stringify(codice.toLowerCase())};q('pzIscrizione').requestSubmit()`);
  const linkC=await aspettaLink(emailC,primaC);
  check('C: con il codice arriva il link',!!linkC);
  if(linkC){await C.vai(linkC);await C.aspetta("location.hash.includes('benvenuto') && !document.getElementById('pzChi').hidden");}
  check('C: entra nella Piazza',await C.ev("return !document.getElementById('pzChi').hidden"));
  await M2.ev("document.getElementById('mSoloInvito').checked=false;document.getElementById('mSoloInvitoForm').requestSubmit()");await sleep(400);

  // 11h. liste del filtro: la moderatrice le legge, non le cambia
  await M.ev("document.querySelector('[data-scheda=liste]').click()");await M.aspetta("document.getElementById('mListaA').value.length>0");
  check('liste: la moderatrice le vede in sola lettura',await M.ev("return document.getElementById('mListaA').readOnly && document.getElementById('mListaA').value.includes('voglio morire') && document.getElementById('mListeSalva').hidden"));
  await PS.ev("document.querySelector('[data-scheda=liste]').click()");await PS.aspetta("document.getElementById('mListaA').value.length>0");
  check('liste: lo Psicologo le può modificare',await PS.ev("return !document.getElementById('mListaA').readOnly && !document.getElementById('mListeSalva').hidden"));

  // 12. Spazio psicologia: richiesta di colloquio verso il backend vero
  const t1=Date.now();
  const st201=await A.ev(`return (await fetch('/api/colloqui',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'},
    body:JSON.stringify({nome:'Anna',email:'anna.colloquio.${tag}@esempio.it',fascia_oraria:'sera',consensi:{informativa:LuTesti.t('versione.informativa.colloquio'),contatto:true}})})).status`);
  check('colloquio: la chiamata del sito riceve 201 (non più 404)',st201===201,st201);
  const st422=await A.ev(`return (await fetch('/api/colloqui',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'},
    body:JSON.stringify({nome:'Anna',email:'x@esempio.it',fascia_oraria:'sera',note:'mio figlio',consensi:{informativa:LuTesti.t('versione.informativa.colloquio'),contatto:true}})})).status`);
  check('colloquio: un campo libero in più viene rifiutato (422)',st422===422,st422);
  await sleep(400);
  const proEmail=emailA('professionista@localhost',t1).find(x=>x.includes(`anna.colloquio.${tag}@esempio.it`));
  check('colloquio: email (finta) al professionista con nome, email e fascia',!!proEmail&&/Di sera/.test(proEmail));
  check('colloquio: conferma al genitore',emailA(`anna.colloquio.${tag}@esempio.it`,t1).length===1);
  const linkRisposta=proEmail?.match(/https?:\/\/\S+colloqui\/risposta\?token=\S+/)?.[0];
  if(linkRisposta){await A.vai(linkRisposta);await A.aspetta("document.getElementById('psRisposta').textContent.length>0")}
  check('colloquio: il link "Ho risposto" registra la risposta e lo dice',await A.ev("return location.hash==='#psicologia/risposta-registrata' && /registrato/.test(document.getElementById('psRisposta').textContent)"));

  // 13. Spazio psicologia: modulo chiuso senza professionisti, campi decisi
  await A.vai(BASE+'/#psicologia');await A.aspetta("document.getElementById('psChiuso')");
  check('psicologia: senza professionisti il modulo è chiuso',await A.ev("return document.getElementById('psForm').hidden && !!document.getElementById('psChiuso')"));
  check('psicologia: solo nome, email, fascia oraria e consensi',await A.ev("return [...document.querySelectorAll('#psForm input,#psForm select,#psForm textarea')].map(e=>e.id).join(',')")==='psNome,psEmail,psFascia,psInformativa,psConsenso');

  // 14. moderazione a 375px: niente scroll orizzontale; utente non staff
  const P=await nuovaScheda('Mobile',375);
  await P.vai(BASE+'/moderazione/');await P.aspetta("!document.getElementById('mAccesso').hidden");
  check('moderazione 375px: niente scroll orizzontale',await P.ev("return document.documentElement.scrollWidth<=375"));
  await A.vai(BASE+'/moderazione/');await A.aspetta("document.getElementById('mStato').textContent.length>0");
  check('moderazione: un genitore vede "solo staff" e nessuna coda',await A.ev("return document.getElementById('mLavoro').hidden && /solo per lo staff/.test(document.getElementById('mStato').textContent)"));
  await M.vai(BASE+'/moderazione/');await M.aspetta("!document.getElementById('mLavoro').hidden");
  check('moderazione: ricaricando, la sessione con secondo fattore resta',await M.ev("return !document.getElementById('mLavoro').hidden"));
  await M.ev("document.querySelector('[data-scheda=coda]').click()");await M.aspetta("document.getElementById('mCoda').getAttribute('aria-busy')==='false'");
}catch(e){falliti++;console.log('✗ eccezione',e.message)}
const ce=consoleErr().filter(x=>!x.includes('favicon'));
check('console senza errori JS',!ce.some(x=>x.includes('exceptionThrown')||x.includes('"type":"error"')&&!x.includes('Failed to load resource')),ce.join('\n'));
console.log(`\n${passati} passati, ${falliti} falliti`);
ws.close();chrome.kill();process.exit(falliti?1:0);
