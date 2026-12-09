/* Prova del prototipo Squadra Scintilla (LUC-231): #avventura-prova, creazione dell'eroe, mappa, tappa 3 "Il giornale" nelle 3 fasce.
   Stessa voce finta di prova-app.mjs: registra cosa dice Lu ("mp3:file" = voce di Carlotta, il resto = voce del telefono).
   Serve Chrome e puppeteer-core (fuori dal progetto):  npm i --no-save puppeteer-core
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-avventura.mjs [url dell'app] */
import puppeteer from 'puppeteer-core';
import {readFileSync} from 'node:fs';
const URL_APP=(process.argv[2]||'http://localhost:8099/app.html').replace(/#.*$/,'');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const G=JSON.parse(readFileSync(new URL('../testi/giochi.it.json',import.meta.url))).ortografia;
const T=JSON.parse(readFileSync(new URL('../testi/app.it.json',import.meta.url)));
const FRASI=Object.fromEntries(JSON.parse(readFileSync(new URL('../design/voce-lu-carlotta/frasi.json',import.meta.url))).map(f=>[f.id+'.mp3',f.testo]));
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const pg=await b.newPage();await pg.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
const errs=[];
pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/^Failed to load resource/.test(m.text()))errs.push(m.text())}); /* i 4xx li conta 'response' (tranne favicon) */
pg.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errs.push('HTTP '+r.status()+' '+r.url())});
await pg.evaluateOnNewDocument(()=>{window.__voce=[];
  class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
  Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){this.speaking=false;window.__voce.push('|')},getVoices(){return[{lang:'it-IT',localService:true,name:'Alice'}]},speak(u){window.__voce.push(u.text);sessionStorage.setItem('__tel',JSON.stringify([...JSON.parse(sessionStorage.getItem('__tel')||'[]'),u.text]));this.speaking=true;setTimeout(()=>{u.onstart&&u.onstart();setTimeout(()=>{this.speaking=false;u.onend&&u.onend()},100)},10)}}});
  window.Audio=class{constructor(src){this.src=src;window.__voce.push('mp3:'+src.split('/').pop())}
    play(){this.t=setTimeout(()=>{this.onended&&this.onended()},120);return Promise.resolve()}pause(){clearTimeout(this.t)}}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ultima=()=>pg.evaluate(()=>{const v=__voce,i=v.lastIndexOf('|');return v.slice(i+1)});
/* confronto come l'indice della voce: minuscole, senza punteggiatura (voceChiave in app.html) */
const norm=s=>String(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const voce=async()=>norm((await ultima()).map(x=>x.startsWith('mp3:')?FRASI[x.slice(4).split('?')[0]]:x).join(' '));
const daMp3=async()=>{const u=await ultima();return u.length>0&&u.every(x=>x.startsWith('mp3:'))};
const aspetta=(fn,ms,...a)=>pg.waitForFunction(fn,{timeout:ms,polling:20},...a).then(()=>true,()=>false);
const stato=()=>pg.evaluate(()=>({f:document.querySelector('#avvFig').textContent,p:document.querySelector('#avvTitolo').firstChild?.textContent??'',
  vuoto:document.querySelector('#avvTitolo .vuoto')?.textContent,pieno:!!document.querySelector('#avvTitolo .pieno'),pezzi:[...document.querySelectorAll('#avvPezzi .chip')].map(c=>c.dataset.v)}));
const item=(f,s)=>G[f].find(x=>(x.f||'')===s.f&&x.p===s.p);
const tocca=v=>pg.evaluate(v=>[...document.querySelectorAll('#avvPezzi .chip')].find(c=>c.dataset.v===v).click(),v);

await pg.evaluateOnNewDocument(()=>{if(!sessionStorage.getItem('pronto')){localStorage.clear();localStorage.setItem('lu-fascia','"b"');sessionStorage.setItem('pronto','1')}});
await pg.goto(URL_APP+'#avventura-prova',{waitUntil:'networkidle0'});await sleep(300);
check(await pg.$eval('[data-s="avventura-prova"]',e=>e.classList.contains('on')),'#avventura-prova apre il prototipo');
check(await pg.evaluate(()=>{const a=[...document.querySelectorAll('a[href="#avventura-prova"],[data-open="avventura-prova"]')];return a.length===1&&!!a[0].closest('[data-s="giochi"] [data-sub="list"]')}),'il prototipo si apre solo dalla lista dei Giochi (ok del Titolare, 8 dicembre), non dal menu né dalla Casa');
check(await pg.$eval('[data-avv="inizio"]',e=>!e.hidden),'senza eroe si parte dalla schermata d\'avvio');
const APERTURA=T['avv.apertura.1']+' '+T['avv.apertura.2'];
check(await pg.$eval('#avvApertura',e=>e.textContent)===APERTURA,'avvio: l\'apertura di Lu (testi di Giorgio)');
check(!(await pg.evaluate(()=>__voce.filter(x=>x!=='|').length)),'niente voce prima di un tocco');
await pg.click('[data-say="#avvApertura"]');await sleep(60);
check(await voce()===norm(APERTURA),'🔊 Lu legge l\'apertura con la voce di Carlotta');
await pg.click('#avvNonOra');await sleep(60);
check(await pg.$eval('#avvNonOraTxt',e=>!e.hidden)&&await voce()===norm(T['avv.nonora.risposta']),'"Non ora": "La squadra è qui quando vuoi."');
check(await pg.evaluate(()=>[...document.querySelectorAll('[data-s="avventura-prova"] .avvPers svg')].length>=1),'avvio: c\'è il Professor Pasticcio');

/* creazione dell'eroe: solo liste, nessun campo di testo, nessuna domanda sulle difficoltà (SC23, SC25) */
await pg.click('#avvCrea');await sleep(150);
check(await pg.$eval('[data-avv="crea"]',e=>!e.hidden&&!e.querySelector('input,textarea')),'creazione: niente campi di testo');
check(await pg.$eval('#avvPronto',e=>e.disabled),'creazione: "Si parte!" aspetta il nome');
const nomi=await pg.$$eval('#avvNomi button',l=>l.map(x=>x.textContent));
check(nomi.length===30&&nomi.includes('Vela Coraggiosa')&&!nomi.includes('Arcobaleno Tenace')&&!nomi.some(n=>/rapid|turbo|lampo|genio|cervell/i.test(n)),'nomi da lista, senza velocità né intelligenza (SC24): '+nomi.join(', '));
await pg.click('#avvNomi button:nth-child(2)');await sleep(60);
check(await voce()===norm(nomi[1]),'toccando un nome Lu lo legge');
await pg.click('#avvMantelli [data-k="cielo"]');await pg.click('#avvSimboli [data-k="luna"]');await sleep(60);
check(await pg.$eval('#avvEroe',e=>[...e.querySelectorAll('.sc-mantello')].every(x=>x.getAttribute('fill')==='#4D6CF0')&&e.querySelector('.sc-simbolo path').getAttribute('d').startsWith('M15.5 2.5')),'l\'eroe di Sofia mostra mantello e simbolo scelti');
check(await pg.evaluate(()=>{const ids=[...document.querySelectorAll('[data-s="avventura-prova"] [id]')].map(x=>x.id);return ids.length===new Set(ids).size}),'nessun id ripetuto tra le copie dei personaggi');
check(!(await pg.evaluate(()=>/fulmine/i.test(document.querySelector('#avvSimboli').textContent))),'niente fulmine tra i simboli (diritti, Sofia)');
await pg.click('#avvPronto');await sleep(150);
const salvato=await pg.evaluate(()=>JSON.parse(localStorage.getItem('lu-avventura')));
check(JSON.stringify(salvato)==='{"eroe":{"nome":2,"mantello":"cielo","simbolo":"luna"}}','eroe salvato solo sul dispositivo in lu-avventura, solo scelte da lista');
check(await voce()===norm(T['avv.crea.benvenuto'].replace('{nome}',nomi[1])),'benvenuto con il nome dell\'eroe, voce di Carlotta a pezzi');

/* mappa */
check(await pg.$eval('[data-avv="mappa"]',e=>!e.hidden),'dopo la creazione si va alla mappa');
const tappe=await pg.$$eval('#avvMappa button',l=>l.map(x=>({n:x.dataset.tappa,on:!x.disabled,t:x.textContent})));
check(tappe.length===6&&tappe.filter(x=>x.on).map(x=>x.n).join()==='3','mappa: 6 tappe, si gioca solo la 3');
check(tappe.filter(x=>!x.on).every(x=>x.t.includes(T['avv.tappa.arrivo'])),'le altre tappe sono "in arrivo"');
check(!/\d\s*(di|\/)\s*\d|%/.test(await pg.$eval('[data-avv="mappa"]',e=>e.innerText)),'mappa: nessun "3 di 6" né percentuali (SC35)');

/* tappa 3 nelle tre fasce */
const CLINICHE=/dislessi|dsa\b|discalcul|disgraf|disortograf|disturb|deficit|diagnos/i;
check(!Object.entries(T).some(([k,v])=>k.startsWith('avv.')&&CLINICHE.test(v)),'testi della Squadra: nessuna parola clinica (SC1)');
for(const f of ['a','b','c']){
  await pg.evaluate(()=>{location.hash='casa'});await sleep(100);
  await pg.evaluate(f=>{localStorage.setItem('lu-fascia',JSON.stringify(f))},f);await pg.reload({waitUntil:'networkidle0'});
  await pg.evaluate(()=>{location.hash='avventura-prova'});await sleep(200);
  await pg.click('#avvMappa [data-tappa="3"]');await sleep(100);
  check(await pg.$eval('#avvIntro',e=>!e.hidden&&e.querySelector('[data-pers="tartaruga"] svg')&&/Torchio/.test(e.textContent)&&!/Turbo|piano piano|bucat/i.test(e.textContent)),`fascia ${f}: Tartaruga Torchio nell'introduzione`);
  if(f==='a')check(await voce()===norm(T['avv.t3.arrivo']+' '+T['avv.t3.torchio']),'introduzione letta da Lu: macchina dei coriandoli e Tartaruga Torchio');
  await pg.click('#avvVia');await sleep(150);
  const L=G[f];let giocati=0,parolaMp3=true,maiSbagliata=true,primo=true;
  for(let i=0;i<L.length;i++){
    await aspetta(()=>document.querySelector('#avvTitolo .vuoto:not(.pieno)'),8000);
    const s=await stato(),it=item(f,s);if(!it){check(false,`fascia ${f}: item sconosciuto ${s.f} ${s.p}`);break}
    check(JSON.stringify([...s.pezzi].sort())===JSON.stringify([...it.s].sort())&&s.pezzi.length>=2&&s.pezzi.length<=3,`fascia ${f}: ${it.leggi} con 2–3 pezzi`);
    if(primo){check((await voce()).startsWith(norm(T[it.frase?'avv.t3.consegna.frase':'avv.t3.consegna']+' '+it.leggi)),`fascia ${f}: Lu legge consegna e parola`)}
    else{if(!(await daMp3()))parolaMp3=false}
    if(primo){
      /* primo item: 3 errori → aiuto 1 (Lu legge piano), 2 (il pezzo si accende), 3 (lo mette Lu) */
      const sb=it.s.find(x=>x!==it.b);
      await tocca(sb);await sleep(60);
      if((await stato()).vuoto.trim())maiSbagliata=false;
      const a1=T[it.fam==='H'?'avv.parola.aiuto1.H':'gioco.parola.aiuto1.'+it.fam];check(await pg.$eval('#avvHint',e=>e.textContent)===a1&&await voce()===norm(a1),`fascia ${f}: aiuto 1 di Paolo per la famiglia ${it.fam}`);
      if(it.fam==='D'||it.fam==='S')check(await aspetta(w=>__voce.slice(-1)[0]?.includes(w),2000,it.leggi.toLowerCase()==='luna'?'parola.luna':'parola.'),`fascia ${f}: dopo l'aiuto 1 Lu ridice la parola piano`);
      await tocca(sb);await sleep(60);
      check(await pg.$eval('#avvHint',e=>e.textContent)===T['avv.aiuto2']&&await pg.evaluate(b=>[...document.querySelectorAll('#avvPezzi .chip')].find(c=>c.dataset.v===b).classList.contains('show'),it.b),`fascia ${f}: aiuto 2, il pezzo giusto si accende`);
      await tocca(sb);await sleep(60);
      const d=await stato();
      check(d.pieno&&d.vuoto===it.b.trim()&&await pg.$eval('#avvHint',e=>e.textContent)===T['gioco.parola.aiuto3'].replace('{parola}',it.leggi),`fascia ${f}: aiuto 3, il pezzo lo mette Lu`);
      primo=false;
    }else{
      await pg.click('#avvLeggi');await sleep(40);
      if(await voce()!==norm(it.leggi)||!(await daMp3()))parolaMp3=false;
      await tocca(it.b);await sleep(60);
      check((await stato()).vuoto===it.b.trim(),`fascia ${f}: pezzo giusto nel buco`);
    }
    giocati++;
    await aspetta((n,tot)=>{const p=JSON.parse(localStorage.getItem('lu-avventura')).t3;return !p||p.n>=n},6000,giocati);
  }
  check(maiSbagliata,`fascia ${f}: il pezzo sbagliato non entra mai nel buco (niente parole scritte male)`);
  check(parolaMp3,`fascia ${f}: Lu e "Leggi per me" leggono le parole con la voce di Carlotta`);
  check(giocati===L.length&&L.length>=5&&L.length<=6,`fascia ${f}: ${giocati} item giocati`);
  check(await aspetta(()=>!document.querySelector('#avvFine').hidden,8000),`fascia ${f}: fine tappa`);
  check(await pg.$eval('#avvFine .avvGettone',e=>e.textContent)==='IN','a fine tappa il gettone con la sillaba IN');
  check(!/\d+\s*(su|di|\/)\s*\d+|punt|%|second|minut/i.test(await pg.$eval('#avvFine',e=>e.innerText)),`fascia ${f}: a fine tappa niente punteggi né tempi`);
  check(await pg.evaluate(()=>JSON.parse(localStorage.getItem('lu-avventura')).gettoni[3]===true),'gettone salvato');
  await pg.click('#avvFine [data-avv-mappa]');await sleep(100);
}
check(await pg.$eval('#avvGettoni .preso',e=>e.textContent)==='IN','mappa: il gettone IN tra i gettoni');

/* uscire a metà e tornare: la tappa riparte da dove era (SC28) */
await pg.click('#avvMappa [data-tappa="3"]');await sleep(100);await pg.click('#avvVia');await sleep(100);
let s=await stato(),it=item('c',s);await tocca(it.b);
await aspetta(()=>JSON.parse(localStorage.getItem('lu-avventura')).t3?.n===1,6000);
await pg.evaluate(()=>{location.hash='casa'});await sleep(100);await pg.evaluate(()=>{location.hash='avventura-prova'});await sleep(100);
await pg.click('#avvMappa [data-tappa="3"]');await sleep(200);
check(await pg.$eval('#avvGioco',e=>!e.hidden)&&await pg.$$eval('#avvProg i.ok',l=>l.length)===1,'uscire a metà: la tappa riparte dal secondo item');

/* "Mi fa paura" (SC29): risposta approvata, Respira o pausa, l'avventura non riparte da sola */
await pg.click('#avvPaura');await sleep(60);
check(await pg.$eval('#avvPauraBox',e=>!e.hidden)&&await pg.$eval('#avvGioco',e=>getComputedStyle(e.closest('[data-avv]')).display==='none'),'Mi fa paura: la tappa si ferma e compare la risposta');
check(await voce()===norm(T['chat.paura'])&&await daMp3(),'Mi fa paura: Lu dice la risposta approvata Paura');
check(await pg.$eval('#avvPauraBox',e=>!!e.querySelector('[data-breathe]')&&!!e.querySelector('#avvPausa')),'Mi fa paura: "Respira con me" e "Facciamo una pausa"');
await sleep(800);
check(await pg.$eval('#avvPauraBox',e=>!e.hidden),'l\'avventura non riparte da sola');
await pg.click('#avvPauraBox [data-breathe]');await sleep(80);
check(await daMp3(),'Respira con me: Lu spiega con la voce di Carlotta');
await pg.click('#bClose');await sleep(60);
await pg.click('#avvContinua');await sleep(60);
check(await pg.$eval('#avvGioco',e=>getComputedStyle(e.closest('[data-avv]')).display!=='none'),'Continua: si torna alla tappa');
check(await pg.$$eval('.avvFerma button',l=>l.length===3),'in ogni schermata: pausa, Lu e "Mi fa paura" (SC28)');

/* tutti i nomi, mantelli e simboli, e "Ascolta i nomi" */
await pg.click('#avvMappa [data-avv-mappa], [data-avv="tappa"] [data-avv-mappa]').catch(()=>{});await sleep(100);
await pg.evaluate(()=>{location.hash='casa'});await sleep(100);await pg.evaluate(()=>{location.hash='avventura-prova'});await sleep(150);
await pg.click('#avvCambia');await sleep(150);
await pg.click('#avvNomiAscolta');await sleep(60);
check(await daMp3(),'"Ascolta i nomi": i 30 nomi con la voce di Carlotta');
for(const sel of ['#avvNomi button','#avvMantelli button','#avvSimboli button'])
  for(const h of await pg.$$(sel)){await h.click();await sleep(30)}
/* LUC-245: nell'avventura parla solo Carlotta, la voce del telefono non parte mai */
const tel=await pg.evaluate(()=>[...new Set(JSON.parse(sessionStorage.getItem('__tel')||'[]'))]); /* anche prima dei reload */
check(!tel.length,'avventura: la voce del telefono non parte mai (LUC-245) '+JSON.stringify(tel));

check(!errs.length,'nessun errore in console '+JSON.stringify(errs));
await b.close();
ok.forEach(m=>console.log('✓',m));ko.forEach(m=>console.log('✗',m));
console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
