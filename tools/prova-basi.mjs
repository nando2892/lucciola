/* Prova delle basi comuni della fase 1 (LUC-237): moduli in file a parte (LuModuli/LuApp) e voce per chiave.
   Serve Chrome e puppeteer-core, come tools/prova-app.mjs.
   1. PORTA=8099 node tools/server-locale.mjs     2. node tools/prova-basi.mjs [url dell'app] */
import puppeteer from 'puppeteer-core';
const URL_APP=process.argv[2]||'http://localhost:8099/app.html';
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--no-sandbox']});
const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
/* voce finta, come in prova-app.mjs: "mp3:file" = pezzo con la voce di Lu, il resto = voce del telefono */
await pg.evaluateOnNewDocument(()=>{window.__voce=[];
  class U{constructor(t){this.text=t}}window.SpeechSynthesisUtterance=U;
  Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,cancel(){this.speaking=false;window.__voce.push('|')},getVoices(){return[{lang:'it-IT',localService:true}]},speak(u){window.__voce.push(u.text);setTimeout(()=>u.onend&&u.onend(),50)}}});
  window.Audio=class{constructor(src){this.src=src;window.__voce.push('mp3:'+src.split('/').pop().split('?')[0])}play(){this.t=setTimeout(()=>this.onended&&this.onended(),50);return Promise.resolve()}pause(){clearTimeout(this.t)}};
  /* un modulo che arriva prima dell'app (come un <script src="js/strumenti/x.js">) */
  window.LuModuli=[app=>{window.__prima=app}]});
await pg.goto(URL_APP,{waitUntil:'networkidle0'});
await pg.mouse.click(5,5);
const api=await pg.evaluate(()=>{const a=window.__prima;return a&&['speak','ascolta','zitto','t','store','numeri','motore','win','attVia','attConta','voceHa'].filter(k=>!a[k])});
check(api&&api.length===0,'un modulo in coda prima dell\'avvio riceve LuApp con tutto ('+api+')');
check(await pg.evaluate(()=>{let x=null;window.LuModuli.push(a=>{x=a});return !!x&&x===window.__prima}),'un modulo che arriva dopo l\'avvio parte subito');
check(await pg.evaluate(()=>__prima.fascia()==='b'),'LuApp.fascia segue la fascia dell\'app');
check(await pg.evaluate(()=>__prima.numeri.inParole(12500)==='dodicimilacinquecento'),'LuApp.numeri: numeri in parole');
await pg.evaluate(()=>__prima.vocePronta);
check(await pg.evaluate(()=>__prima.voceHa('numero.7')&&!__prima.voceHa('gioco.inesistente')),'voceHa: c\'è numero.7, non c\'è una chiave inventata');
const dice=async(fn)=>{await pg.evaluate(()=>{__voce=[]});await pg.evaluate(fn);await new Promise(r=>setTimeout(r,250));return pg.evaluate(()=>__voce.filter(x=>x!=='|'))};
let v=await dice(()=>__prima.speak('sette otto',{tocco:true,chiavi:['numero.7','numero.8']}));
check(v.join()==='mp3:numero.7.mp3,mp3:numero.8.mp3','voce per chiave: i due mp3 in fila ('+v+')');
v=await dice(()=>__prima.speak('gatto',{tocco:true,chiavi:['gioco.parola.piano.gatto']}));
check(v.join()==='gatto','chiave che manca: parla la voce del telefono ('+v+')');
v=await dice(()=>__prima.speak('sss',{tocco:true,chiavi:['gioco.suono.s.s'],senzaRipiego:true}));
check(v.length===0,'suono isolato che manca: Lu non dice niente, nessun ripiego ('+v+')');
check(await pg.evaluate(()=>__prima.speak('sss',{tocco:true,chiavi:['gioco.suono.s.s'],senzaRipiego:true}))===false,'senza ripiego speak() risponde false, così il gioco toglie l\'item');
check(!errs.length,'nessun errore '+JSON.stringify(errs));
await b.close();
for(const m of ok)console.log('✓',m);for(const m of ko)console.log('✗',m);console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
