#!/usr/bin/env node
/* Prova dell'abbinamento vero tra le due app (LUC-118 con LUC-117), in Chrome headless contro il backend di Luca.
   Due "telefoni" separati (due contesti del browser): l'app del bambino (app.html) e l'app genitori (/genitori/).
   1. cd piazza && DATABASE_URL=pglite://$(mktemp -d) URL_SITO=http://localhost:8091 PORT=8798 npm run dev
   2. PORTA=8091 API=http://127.0.0.1:8798 node tools/server-locale.mjs
   3. SITO=http://localhost:8091 node tools/prova-abbinamento.mjs
   Controlla: il QR mostrato dal bambino si legge e collega senza figure (§0.1.1); il codice breve collega con le stesse
   3 figure (icona e nome) sui due telefoni; su Safari jsQR legge il QR, e se non si carica resta il codice breve.
   RIEPILOGO_GENITORI resta spento in app.html: si accende solo dentro la prova, riscrivendo la costante nella risposta. */
import puppeteer from 'puppeteer-core';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const SITO=process.env.SITO||'http://localhost:8091',REPO=new URL('..',import.meta.url).pathname;
const POSTA=process.env.POSTA_DIR||join(REPO,'piazza/var/posta');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
let n=0;const ok=async(nome,fn)=>{await fn();n++;console.log('ok ·',nome)};
const errori=[];
const segui=(pg,chi)=>{pg.on('pageerror',e=>errori.push(chi+': '+e.message));
  pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errori.push(chi+': '+m.text())})};
const visibile=(pg,sel)=>pg.$eval(sel,e=>!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length));
const aspetta=async(pg,sel,ms=8000)=>{await pg.waitForSelector(sel,{visible:true,timeout:ms})};

/* ---------- telefono del bambino ---------- */
async function bambino(){
  const ctx=await b.createBrowserContext(),pg=await ctx.newPage();segui(pg,'bambino');
  await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await pg.evaluateOnNewDocument(()=>{class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
    Object.defineProperty(window,'speechSynthesis',{value:{cancel(){},getVoices(){return[]},speak(u){setTimeout(()=>u.onend&&u.onend(),20)}}})});
  await pg.setRequestInterception(true);
  pg.on('request',async r=>{
    if(r.resourceType()==='document'&&new URL(r.url()).pathname.endsWith('/app.html')){
      const s=await (await fetch(r.url())).text();
      return r.respond({status:200,contentType:'text/html; charset=utf-8',body:s.replace('const RIEPILOGO_GENITORI=false','const RIEPILOGO_GENITORI=true')})}
    r.continue()});
  await pg.goto(SITO+'/app.html',{waitUntil:'networkidle0'});await sleep(300);
  await pg.$eval('#avFasce [data-fascia="b"]',e=>e.click());await sleep(1400);
  /* "Per i grandi": controllo per adulti, poi "Collega l'app dei grandi" */
  await pg.evaluate(()=>location.hash='casa');await sleep(150);await pg.$eval('#grandiBtn',e=>e.click());await sleep(150);
  const [x,y]=(await pg.$eval('#gDom',e=>e.textContent)).match(/\d+/g).map(Number);
  await pg.$eval('#gRis',(e,v)=>e.value=v,String(x*y));await pg.$eval('#gEntra button[type="submit"]',e=>e.click());await sleep(150);
  await pg.$eval('#gCollega',e=>e.click());await aspetta(pg,'#gAbb');
  return {ctx,pg};
}
/* il QR come lo legge una fotocamera: l'SVG disegnato su un canvas e letto con BarcodeDetector */
const leggiQR=pg=>pg.evaluate(async()=>{const img=new Image();img.src='data:image/svg+xml;base64,'+btoa(document.querySelector('#gQr').innerHTML);await img.decode();
  const c=document.createElement('canvas');c.width=c.height=480;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(img,0,0,480,480);
  const d=await new BarcodeDetector({formats:['qr_code']}).detect(c);return d[0]?.rawValue||null});

/* ---------- telefono del genitore ---------- */
async function postaPer(indirizzo){
  for(let i=0;i<20;i++){await sleep(250);
    for(const f of readdirSync(POSTA).map(f=>join(POSTA,f)).sort((a,c)=>statSync(c).mtimeMs-statSync(a).mtimeMs).slice(0,20)){
      const s=readFileSync(f,'utf8');if(s.includes(indirizzo))return s}}
  assert.fail('email non trovata in '+POSTA);
}
/* lettore: "fotocamera" finta (un canvas) e lettore QR che restituisce window.__qr.
   safari = senza BarcodeDetector e senza lettore finto: la fotocamera finta mostra l'SVG del QR (window.__qrSvg) e lo legge jsQR */
async function genitore({safari=false}={}){
  const ctx=await b.createBrowserContext(),pg=await ctx.newPage();segui(pg,'genitore');
  await pg.setViewport({width:360,height:740,isMobile:true,hasTouch:true});
  await pg.evaluateOnNewDocument(s=>{
    if(s){delete window.BarcodeDetector;
      navigator.mediaDevices.getUserMedia=async()=>{const c=document.createElement('canvas');c.width=c.height=480;const x=c.getContext('2d');
        const img=new Image();img.src='data:image/svg+xml;base64,'+btoa(window.__qrSvg||'<svg xmlns="http://www.w3.org/2000/svg"/>');await img.decode().catch(()=>{});
        const disegna=()=>{x.fillStyle='#fff';x.fillRect(0,0,480,480);x.imageSmoothingEnabled=false;x.drawImage(img,40,40,400,400)};
        disegna();setInterval(disegna,100);return c.captureStream(10)};
      return}
    navigator.mediaDevices.getUserMedia=async()=>{const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').fillRect(0,0,64,64);return c.captureStream(5)};
    window.LuLettoreQR={detect:async()=>window.__qr?[{rawValue:window.__qr}]:[]}},safari);
  await pg.goto(SITO+'/genitori/#oggi',{waitUntil:'networkidle0'});
  const email=`prova-abbinamento-${Date.now()}-${Math.random().toString(36).slice(2,6)}@esempio.it`;
  const r=await pg.evaluate(async e=>(await fetch('/api/iscrizione',{method:'POST',headers:{'Content-Type':'application/json','X-Lucciola':'1'},
    body:JSON.stringify({email:e,nome:'Lucertola',regione:null,app:'genitori',consensi:{maggiorenne:true,regolamento:LuTesti.t('versione.regolamento'),informativa:LuTesti.t('versione.informativa.piazza'),art9:true}})})).status,email);
  assert.equal(r,202);
  const link=/https?:\/\/\S+token=\S+/.exec(await postaPer(email))?.[0];assert.ok(link,'link non trovato');
  await pg.goto(link.replace(/^https?:\/\/[^/]+/,SITO),{waitUntil:'networkidle0'});
  await pg.evaluate(()=>{location.hash='#bambino'});await sleep(500);
  return {ctx,pg};
}

await ok('QR vero: il genitore inquadra il QR dell\'app del bambino, collegati senza figure',async()=>{
  const B=await bambino(),G=await genitore();
  const qr=await leggiQR(B.pg);assert.ok(qr,'il QR del bambino non si legge');
  await G.pg.evaluate(q=>{window.__qr=q},qr);
  await G.pg.click('#agConsenso');await G.pg.click('#agInquadra');
  await aspetta(G.pg,'#agBSi');
  assert.equal(await G.pg.$eval('#agFigure',e=>e.hidden),true,'con il QR non servono le figure');
  /* il bambino se ne accorge al prossimo controllo (ogni 3 secondi) */
  await aspetta(B.pg,'#gSi',10000);
  assert.ok(await B.pg.evaluate(()=>!!localStorage.getItem('lu-link')));
  await B.ctx.close();await G.ctx.close();
});

await ok('codice breve vero: stesse 3 figure, icona e nome, sui due telefoni',async()=>{
  const B=await bambino(),G=await genitore();
  const codice=(await B.pg.$eval('#gCodice',e=>e.textContent)).replace(/\s/g,'');
  await G.pg.click('#agConsenso');await G.pg.click('#agScrivi');
  await G.pg.type('#agCodiceCampo',codice);await G.pg.click('#agCodice [type=submit]');
  await aspetta(G.pg,'#agFigure');
  await aspetta(B.pg,'#gFig',10000);
  const figG=await G.pg.$$eval('#agFigureElenco li',l=>l.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  const figB=await B.pg.$$eval('#gFigure li',l=>l.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
  assert.equal(figG.length,3);assert.deepEqual(figG,figB);
  await G.pg.click('#agFigureSi');await B.pg.$eval('#gFigSi',e=>e.click());
  await aspetta(G.pg,'#agBSi');await aspetta(B.pg,'#gSi');
  await B.ctx.close();await G.ctx.close();
});

await ok('Safari senza BarcodeDetector: jsQR si carica solo con la fotocamera e legge il QR vero del bambino',async()=>{
  const B=await bambino(),G=await genitore({safari:true});
  const richieste=[];G.pg.on('request',r=>richieste.push(r.url()));
  assert.equal(await G.pg.evaluate(()=>!!window.jsQR),false,'jsQR non deve caricarsi all\'apertura');
  await G.pg.evaluate(svg=>{window.__qrSvg=svg},await B.pg.$eval('#gQr',e=>e.innerHTML));
  await G.pg.click('#agConsenso');await G.pg.click('#agInquadra');
  await aspetta(G.pg,'#agBSi',10000);
  assert.ok(richieste.some(u=>u.endsWith('/js/vendor/jsqr-1.4.0.js')),'jsQR caricato dal progetto');
  assert.deepEqual(richieste.filter(u=>!u.startsWith(SITO)&&!u.startsWith('data:')),[],'nessuna richiesta fuori dall\'origine');
  await aspetta(B.pg,'#gSi',10000);
  await B.ctx.close();await G.ctx.close();
});

await ok('se il lettore QR non si carica, l\'app genitori propone il codice breve (resta sempre disponibile)',async()=>{
  const G=await genitore({safari:true});
  /* il service worker scaricherebbe jsQR da solo, senza passare dal blocco: lo si salta e si ricarica */
  await G.pg.setBypassServiceWorker(true);await G.pg.setRequestInterception(true);
  G.pg.on('request',r=>r.url().includes('/js/vendor/jsqr')?r.abort():r.continue());
  await G.pg.reload({waitUntil:'networkidle0'});await sleep(300);
  await G.pg.click('#agConsenso');await G.pg.click('#agInquadra');await sleep(500);
  assert.ok(await visibile(G.pg,'#agCodice'));
  assert.equal(await G.pg.evaluate(()=>document.activeElement.id),'agCodiceCampo');
  assert.ok(await visibile(G.pg,'#agScrivi'),'"Scrivi il codice" sempre visibile');
  await G.ctx.close();
});

await ok('nessun errore in console sui due telefoni',()=>{assert.deepEqual(errori,[])});
await b.close();
console.log(`\n${n} prove superate`);
