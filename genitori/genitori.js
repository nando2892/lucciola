/* App genitori (LUC-118, docs/roadmap-v1.md §7): guscio, Oggi, Il mio bambino, guide, notizie, feedback, profilo.
   La Piazza è js/piazza.js (stesso codice del sito). Abbinamento e cifratura: js/legame.js (LUC-117).
   Regole: testi solo da testi/ (G8); niente tracker; nessuna ora del riepilogo, solo settimane (TU2);
   il riepilogo resta in IndexedDB su questo telefono per 8 settimane (§0.1). Contratto API: docs/piazza-api.md. */
(()=>{
const {t,h}=LuTesti,L=LuLegame;
const API=(document.querySelector('meta[name="lu-api"]')?.content||'/api').replace(/\/$/,'');
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const stato=(box,testo,allarme=false)=>{box.classList.toggle('alert',allarme);box.textContent='';if(testo)box.appendChild(el('p',null,testo))};

/* ---------- chiamate ---------- */
class ErroreApi extends Error{constructor(s,c,d){super(c);this.stato=s;this.codice=c;this.dati=d}}
async function api(metodo,percorso,corpo,token){
  const headers={};
  if(corpo!==undefined||metodo!=='GET'){headers['Content-Type']='application/json';headers['X-Lucciola']='1'}
  if(token)headers.Authorization='Bearer '+token;
  let r;
  try{r=await fetch(API+percorso,{method:metodo,credentials:token?'omit':'same-origin',cache:'no-store',headers,
    body:corpo!==undefined?JSON.stringify(corpo):undefined})}
  catch(e){throw new ErroreApi(0,'rete')}
  if(r.status===204)return null;
  let d=null;try{d=await r.json()}catch(e){}
  if(!r.ok)throw new ErroreApi(r.status,d?.errore||(r.status===401?'non_autenticato':r.status===404?'non_trovato':'generico'),d);
  return d;
}
const messaggioErrore=e=>e.codice==='rete'?t('genitori.offline'):t('genitori.errore');

/* ---------- sessione (stesso account della Piazza) ---------- */
let sessione;
async function chiSono(){
  if(sessione!==undefined)return sessione;
  try{sessione=(await api('GET','/sessione')).genitore||null}catch(e){sessione=e.stato===401?null:undefined}
  return sessione||null;
}

/* ---------- codice di 6 cifre dell'email (AG1) ----------
   Su iPhone il link dell'email apre Safari, che non condivide i cookie con l'app installata:
   dopo "Mandatemi il link" l'app chiede anche il codice, che dà la stessa sessione (POST /accesso/codice). */
document.addEventListener('lu:link-inviato',({detail:{form,email}})=>{
  $('agCodiceAccesso')?.remove();
  const f=el('form','panel');f.id='agCodiceAccesso';f.noValidate=true;
  const campo=el('input');Object.assign(campo,{id:'agCodiceAccessoCampo',inputMode:'numeric',autocomplete:'one-time-code',maxLength:6,required:true});
  const lab=el('label',null,t('genitori.app.codice.campo'));lab.htmlFor=campo.id;
  const st=el('div','status');st.setAttribute('role','status');
  const b=el('button','btn btn-glow btn-small',t('genitori.app.codice.invia'));b.type='submit';
  f.append(el('h3',null,t('genitori.app.codice.titolo')),el('p','note',t('genitori.app.codice.testo')),lab,campo,st,b);
  form.after(f);
  f.addEventListener('submit',async e=>{e.preventDefault();
    const codice=campo.value.replace(/\s/g,'');
    if(!/^\d{6}$/.test(codice)){stato(st,t('genitori.app.codice.errore'),true);campo.focus();return}
    b.disabled=true;
    try{await api('POST','/accesso/codice',{email,codice});
      /* si ricarica come dopo il link, così Piazza e app leggono la nuova sessione */
      history.replaceState(null,'','#oggi/benvenuto');location.reload();return}
    catch(err){stato(st,err.codice==='codice_accesso_errato'?t('piazza.errore.codice_accesso_errato'):messaggioErrore(err),true);campo.focus()}
    b.disabled=false});
});

/* ---------- navigazione ---------- */
const VISTE=['oggi','bambino','piazza','guide','notizie','feedback','profilo'];
let vista='';
/* titolo della scheda dal h1: <br> e a capo diventano uno spazio ("ci è già", non "ci ègià") (LUC-187) */
function testoTitolo(h){
  const c=h.cloneNode(true);c.querySelectorAll('br').forEach(br=>br.replaceWith(' '));
  return c.textContent.replace(/\s+/g,' ').trim();
}
function vai(){
  const [v0,...resto]=location.hash.slice(1).split('/');
  const v=VISTE.includes(v0)?v0:'oggi';
  const cambia=v!==vista,primo=!vista;vista=v;
  document.querySelectorAll('[data-view]').forEach(s=>s.classList.toggle('on',s.dataset.view===v));
  document.querySelectorAll('.ag-nav a').forEach(a=>a.dataset.nav===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const titolo=document.querySelector(`[data-view="${v}"] h1`);
  if(cambia){window.scrollTo(0,0);if(titolo&&v!=='piazza'&&!primo)titolo.focus({preventScroll:true})}   // all'apertura il primo Tab resta su "Vai al contenuto"
  const nome=titolo?testoTitolo(titolo):'';
  document.title=(nome?nome+' · ':'')+t('genitori.meta.titolo');
  /* js/piazza.js ascolta questo evento, come nel sito */
  document.dispatchEvent(new CustomEvent('lu:vista',{detail:{vista:v,resto}}));
  ({oggi:apriOggi,bambino:apriBambino,piazza:apriPiazza,guide:apriGuide,notizie:apriNotizie,feedback:apriFeedback,profilo:apriProfilo})[v](resto);
}

/* ---------- offline (AG1) ---------- */
function rete(){$('agOffline').hidden=navigator.onLine}
addEventListener('online',()=>{rete();vai()});addEventListener('offline',rete);

/* ============ IL MIO BAMBINO ============ */
/* chiavi IndexedDB con prefisso "genitore:" (l'app del bambino usa 'chiave', 'token', 'pid' nello stesso database) */
const K={legame:'genitore:legame',giorni:'genitore:giorni',nome:'genitore:nome',sospeso:'genitore:dascollegare'};
const giornoKey=d=>'genitore:giorno:'+d;
const GIORNI_TENUTI=56,SETTIMANE=4;
const testoAttivita=(c,campo)=>t('genitori.attivita.'+c+'.'+campo);
/* il tempo: "circa N minuti" fino a 60, poi "circa un'ora" o "circa N ore" arrotondato alla mezz'ora (LUC-121) */
function quantoTempo(min){
  if(min<=60)return t('genitori.bambino.minuti',{n:Math.max(5,Math.round(min/5)*5)});
  const ore=Math.round(min/30)/2;
  return ore===1?t('genitori.bambino.ora'):t('genitori.bambino.ore',{n:ore.toLocaleString('it')});
}

const oggiISO=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const piu=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const lunedi=iso=>{const d=new Date(iso+'T12:00:00Z');return piu(iso,-((d.getUTCDay()+6)%7))};
const dataBreve=iso=>new Date(iso+'T12:00:00Z').toLocaleDateString('it',{day:'numeric',month:'long',timeZone:'UTC'});

async function legame(){return L.leggi(K.legame)}
async function giorniSalvati(){return (await L.leggi(K.giorni))||[]}

/* scarica, decifra, salva e solo dopo conferma: il server cancella (§0.1 "Altre regole") */
async function scarica(){
  const lg=await legame();if(!lg||!navigator.onLine)return null;
  await riprovaScollega();
  let d;
  try{d=await api('GET','/legame/'+lg.pid+'/pacchetti',undefined,lg.token)}
  catch(e){if(e.stato===410){await cancellaLocale();return 'chiuso'}throw e}
  const pid=L.deb64u(lg.pid),nuovi=[],letti=[];
  for(const p of d.pacchetti||[]){
    try{const g=L.leggiRiepilogo(await L.decifra(lg.chiave,p.contenuto,pid));
      await L.salva(giornoKey(g.data),g);nuovi.push(g.data)}catch(e){/* pacchetto illeggibile o fuori schema: si scarta */}
    letti.push(p.id);
  }
  if(nuovi.length){const tutti=[...new Set([...(await giorniSalvati()),...nuovi])].sort();await L.salva(K.giorni,tutti)}
  if(letti.length)await api('POST','/legame/'+lg.pid+'/pacchetti/conferma',{ids:letti},lg.token);
  await pulisci();
  return nuovi.length;
}
/* dopo 8 settimane i giorni si cancellano da soli */
async function pulisci(){
  const limite=piu(oggiISO(),-GIORNI_TENUTI),tutti=await giorniSalvati(),via=tutti.filter(d=>d<limite);
  if(!via.length)return;
  await L.cancellaChiavi(via.map(giornoKey));await L.salva(K.giorni,tutti.filter(d=>d>=limite));
}
async function cancellaLocale(){
  const tutti=await giorniSalvati();
  await L.cancellaChiavi([K.legame,K.giorni,K.nome,...tutti.map(giornoKey)]);
}
/* scollegare si può sempre: se manca la rete, il telefono cancella subito e riprova a chiudere sul server più tardi */
async function scollega(){
  const lg=await legame();await cancellaLocale();
  if(!lg)return;
  try{await api('DELETE','/legame/'+lg.pid,undefined,lg.token)}
  catch(e){if(e.stato!==410&&e.stato!==404)await L.salva(K.sospeso,{pid:lg.pid,token:lg.token})}
}
async function riprovaScollega(){
  const s=await L.leggi(K.sospeso);if(!s||!navigator.onLine)return;
  try{await api('DELETE','/legame/'+s.pid,undefined,s.token);await L.cancellaChiavi([K.sospeso])}
  catch(e){if(e.stato===410||e.stato===404)await L.cancellaChiavi([K.sospeso])}
}

/* una settimana: per ogni attività minuti, partite e lucciole sommati. Niente giorni né ore (TU2) */
async function settimana(inizio){
  const somma={};
  for(let i=0;i<7;i++){const g=await L.leggi(giornoKey(piu(inizio,i)));if(!g)continue;
    for(const a of g.attivita){const s=somma[a.c]||(somma[a.c]={min:0,fatte:0,lucciole:0});s.min+=a.min;s.fatte+=a.fatte;s.lucciole+=a.lucciole}}
  return L.CODICI.filter(c=>somma[c]).map(c=>({c,...somma[c]}));
}

let settIndice=0;      // 0 = questa settimana, 3 = la più vecchia che si vede
async function mostraSettimana(){
  const inizio=piu(lunedi(oggiISO()),-7*settIndice),fine=piu(inizio,6);
  $('agSettTitolo').textContent=t('genitori.bambino.settimana',{inizio:dataBreve(inizio),fine:dataBreve(fine)});
  $('agSettDopo').disabled=settIndice===0;$('agSettPrima').disabled=settIndice===SETTIMANE-1;
  const box=$('agRiepilogo');box.textContent='';
  const att=await settimana(inizio);
  /* TU5: settimana vuota = messaggio sereno */
  if(!att.length){box.appendChild(el('p','panel',t('genitori.bambino.vuota')));return}
  for(const [tipo,pref,titolo] of [['game','game:','genitori.bambino.tipo.gioco'],['tool','tool:','genitori.bambino.tipo.strumento']]){
    const gruppo=att.filter(a=>a.c.startsWith(pref));if(!gruppo.length)continue;
    box.appendChild(el('h3','ag-gruppo',t(titolo)));
    const ul=el('ul','ag-attivita');
    for(const a of gruppo){
      const li=el('li');
      li.append(el('h4',null,testoAttivita(a.c,'nome')),el('p','ag-perche',testoAttivita(a.c,'serve')));   // TU1: prima il perché
      const q=[quantoTempo(a.min)];
      if(tipo==='game'){
        if(a.lucciole)q.push(a.lucciole===1?t('genitori.bambino.lucciole.una'):t('genitori.bambino.lucciole',{n:a.lucciole}));
      }
      li.appendChild(el('p','ag-quanto',q.join(' · ')));
      ul.appendChild(li);
    }
    box.appendChild(ul);
    if(tipo==='tool')box.appendChild(el('p','fixed-note',t('genitori.bambino.strumenti.diritto')));  // TU6
  }
}

async function apriBambino(){
  const lg=await legame();
  $('agBNo').hidden=!!lg;$('agBSi').hidden=!lg;$('agFigure').hidden=true;
  const nome=await L.leggi(K.nome);
  $('h-bambino').textContent=nome?t('genitori.bambino.titolo.nome',{nome}):t('genitori.bambino.titolo');
  if(!lg)return;
  $('agNomeCampo').value=nome||'';
  await mostraSettimana();
  try{const n=await scarica();
    if(n==='chiuso'){stato($('agBStato'),t('genitori.scollega.chiuso'));return apriBambino()}
    if(n)await mostraSettimana()}
  catch(e){if(e.codice!=='rete')stato($('agBStato'),messaggioErrore(e),true)}
}
$('agSettPrima').addEventListener('click',()=>{settIndice=Math.min(SETTIMANE-1,settIndice+1);mostraSettimana().then(()=>$('agSettTitolo').focus())});
$('agSettDopo').addEventListener('click',()=>{settIndice=Math.max(0,settIndice-1);mostraSettimana().then(()=>$('agSettTitolo').focus())});
$('agAggiorna').addEventListener('click',async()=>{const st=$('agBStato');
  try{const n=await scarica();
    if(n==='chiuso'){stato(st,t('genitori.scollega.chiuso'));return apriBambino()}
    stato(st,n?t('genitori.app.aggiornato',{n}):t('genitori.app.aggiornato.nessuno'));await mostraSettimana()}
  catch(e){stato(st,messaggioErrore(e),true)}});
$('agNome').addEventListener('submit',async e=>{e.preventDefault();const v=$('agNomeCampo').value.trim();
  if(v)await L.salva(K.nome,v);else await L.cancellaChiavi([K.nome]);
  stato($('agBStato'),t('genitori.app.nome.ok'));apriBambino()});
$('agScollega').addEventListener('click',async()=>{
  if(!confirm(t('genitori.scollega.titolo')+'\n\n'+t('genitori.scollega.cancella')))return;
  await scollega();settIndice=0;await apriBambino();stato($('agBStato'),t('genitori.scollega.fatto'));$('h-bambino').focus()});

/* ---------- collegamento (§0.1.1) ---------- */
const statoCollega=()=>$('agCollegaStato');
function consensoOk(){
  if($('agConsenso').checked)return true;
  stato(statoCollega(),t('genitori.app.consenso.serve'),true);$('agConsenso').focus();return false;
}
/* passi comuni a QR e codice: il genitore crea le sue chiavi, manda la prova, ricava la chiave finale */
async function unisci(pidB,segreto,pubBambino){
  const coppia=await L.nuovaCoppia(),pubGen=await L.pubblica(coppia.publicKey),pid=L.b64u(pidB);
  const p=await L.prova(segreto,pidB,pubGen);
  const {token}=await api('POST','/legame/'+pid+'/unisci',{chiave:L.b64u(pubGen),prova:L.b64u(p)});
  const {chiave,figure}=await L.chiave(coppia.privateKey,pubBambino,segreto,pidB);
  return {pid,token,chiave,figure};
}
async function salvaLegame(lg){await L.salva(K.legame,{pid:lg.pid,token:lg.token,chiave:lg.chiave});
  settIndice=0;await apriBambino();stato($('agBStato'),t('genitori.collega.fatto.titolo')+' '+t('genitori.collega.fatto.quando'));$('h-bambino').focus()}
function erroreCollega(e){
  const c=e.codice,st=statoCollega();
  if(c==='rete')return stato(st,t('genitori.collega.errore.rete'),true);
  if(c==='codice_non_valido')return stato(st,t('genitori.collega.errore.scaduto'),true);
  if(c==='codice_errato'){stato(st,t('genitori.collega.errore.sbagliato'),true);
    if(e.dati?.tentativi!=null)st.appendChild(el('p',null,t('genitori.collega.errore.tentativi',{n:e.dati.tentativi})));return}
  if(c==='codice_bloccato')return stato(st,t('genitori.collega.errore.bloccato'),true);
  if(c==='legame_usato'||c==='codice_usato')return stato(st,t('genitori.collega.errore.usato'),true);
  if(c==='legame_scaduto'||e.stato===410)return stato(st,t('genitori.collega.errore.scaduto'),true);
  if(c==='gia_collegato'||e.stato===409)return stato(st,t('genitori.collega.errore.giacollegato'),true);
  stato(st,messaggioErrore(e),true);
}
/* via del QR: il QR porta pid, segreto e impronta; il server dà la chiave pubblica del bambino, l'impronta la controlla */
async function daQR(testo){
  const q=L.leggiQR(testo);
  if(!q)return stato(statoCollega(),t('genitori.app.qr.nonvalido'),true);
  try{
    const {chiave}=await api('GET','/legame/'+L.b64u(q.pid));
    const pubB=L.deb64u(chiave);
    if(L.b64u(await L.impronta(pubB))!==L.b64u(q.impronta))return stato(statoCollega(),t('genitori.app.qr.impronta'),true);
    await salvaLegame(await unisci(q.pid,q.segreto,pubB));
  }catch(e){erroreCollega(e)}
}
/* via del codice breve (G4): alla fine si confrontano le 3 figure */
let inAttesa=null;
$('agCodice').addEventListener('submit',async e=>{e.preventDefault();
  if(!consensoOk())return;
  const codice=L.normalizzaCodice($('agCodiceCampo').value);
  if(!L.codiceValido(codice)){stato(statoCollega(),t('genitori.collega.errore.sbagliato'),true);$('agCodiceCampo').focus();return}
  const b=e.submitter;if(b)b.disabled=true;
  try{
    /* al server va solo l'hash: il codice intero resta sui due telefoni */
    const {pid,chiave}=await api('POST','/legame/codice',{codice:await L.hashCodice(codice)});
    const lg=await unisci(L.deb64u(pid),await L.segretoDaCodice(codice),L.deb64u(chiave));
    inAttesa=lg;stato(statoCollega(),'');
    const ol=$('agFigureElenco');ol.textContent='';
    /* stesse icone dell'app del bambino (LuLegame.FIGURE_SEGNO), il nome dai testi */
    lg.figure.forEach(f=>{const li=el('li'),ico=el('span','ag-fig-ico',L.FIGURE_SEGNO[f]);ico.setAttribute('aria-hidden','true');
      li.append(ico,el('span',null,t('figura.'+f)));ol.appendChild(li)});
    $('agBNo').hidden=true;$('agFigure').hidden=false;$('agFigureSi').focus();
  }catch(err){erroreCollega(err)}
  if(b)b.disabled=false;
});
$('agFigureSi').addEventListener('click',async()=>{if(inAttesa){const lg=inAttesa;inAttesa=null;await salvaLegame(lg)}});
$('agFigureNo').addEventListener('click',async()=>{
  const lg=inAttesa;inAttesa=null;
  if(lg)try{await api('DELETE','/legame/'+lg.pid,undefined,lg.token)}catch(e){}
  await apriBambino();stato(statoCollega(),t('genitori.collega.figure.diverse'),true);$('agInquadra').focus()});
$('agScrivi').addEventListener('click',()=>{fermaCamera();$('agCodice').hidden=false;$('agCodiceCampo').focus()});

/* fotocamera: BarcodeDetector dove c'è (Chrome Android); altrove (Safari, iPhone) jsQR 1.4.0 salvato in js/vendor/,
   caricato solo adesso, quando il genitore apre la fotocamera (docs/librerie-esterne.md). Nessuna chiamata di rete.
   Il codice breve con le 3 figure resta sempre disponibile. L'app del bambino non chiede mai la fotocamera (AB3) */
const JSQR='../js/vendor/jsqr-1.4.0.js';
function caricaJsQR(){
  if(window.jsQR)return Promise.resolve(true);
  return new Promise(ok=>{const s=document.createElement('script');s.src=JSQR;s.onload=()=>ok(!!window.jsQR);s.onerror=()=>ok(false);document.head.appendChild(s)});
}
/* stessa interfaccia di BarcodeDetector: detect(video) → [{rawValue}] */
function lettoreJsQR(){
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  return {detect:async v=>{const w=v.videoWidth,h=v.videoHeight;if(!w||!h)return[];
    const k=Math.min(1,640/Math.max(w,h));c.width=Math.round(w*k);c.height=Math.round(h*k);x.drawImage(v,0,0,c.width,c.height);
    const r=window.jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height,{inversionAttempts:'dontInvert'});
    return r?[{rawValue:r.data}]:[]}};
}
async function lettoreQR(){
  if(window.LuLettoreQR)return window.LuLettoreQR;
  if('BarcodeDetector' in window){try{if((await BarcodeDetector.getSupportedFormats()).includes('qr_code'))return new BarcodeDetector({formats:['qr_code']})}catch(e){}}
  return (await caricaJsQR())?lettoreJsQR():null;
}
let flusso=null,giro=null;
function fermaCamera(){clearInterval(giro);giro=null;if(flusso){flusso.getTracks().forEach(x=>x.stop());flusso=null}$('agCamera').hidden=true}
$('agFermaCamera').addEventListener('click',()=>{fermaCamera();$('agInquadra').focus()});
$('agInquadra').addEventListener('click',async()=>{
  if(!consensoOk())return;
  const lettore=await lettoreQR();
  if(!lettore||!navigator.mediaDevices?.getUserMedia){stato(statoCollega(),t('genitori.app.camera.no'));$('agCodice').hidden=false;$('agCodiceCampo').focus();return}
  try{flusso=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false})}
  catch(e){stato(statoCollega(),t('genitori.collega.fotocamera.negata'),true);$('agCodice').hidden=false;$('agCodiceCampo').focus();return}
  const v=$('agVideo');v.srcObject=flusso;$('agCamera').hidden=false;await v.play().catch(()=>{});
  giro=setInterval(async()=>{
    try{const r=await lettore.detect(v);if(r&&r[0]){const testo=r[0].rawValue;fermaCamera();await daQR(testo)}}catch(e){}
  },350);
});
addEventListener('hashchange',fermaCamera);

/* ============ OGGI ============ */
async function fraseBambino(){
  const lg=await legame();
  if(!lg)return t('genitori.oggi.bambino.noncollegato');
  /* la settimana in una frase: i nomi in ordine alfabetico (mai per minuti), al massimo 3, senza numeri né confronti (TU3) */
  const att=await settimana(lunedi(oggiISO()));
  if(!att.length)return t('genitori.oggi.bambino.vuota');
  const nomi=att.map(a=>testoAttivita(a.c,'nome')).sort((x,y)=>x.localeCompare(y,'it'));
  /* oltre 3 nomi: "A, B, C e altri ancora" (la "e" è già nel testo: niente ListFormat, che ne aggiungerebbe un'altra) */
  const elenco=nomi.length>3?nomi.slice(0,3).join(', ')+' '+t('genitori.oggi.bambino.altri'):new Intl.ListFormat('it',{type:'conjunction'}).format(nomi);
  return t('genitori.oggi.bambino.frase',{elenco});
}
/* Ritrovo di oggi (CO7): il server lo apre e lo chiude da solo; qui si mostra solo se è oggi */
const ora=iso=>new Date(iso).toLocaleTimeString('it',{hour:'2-digit',minute:'2-digit'});
const giornoLocale=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
async function ritrovo(){
  const box=$('agRitrovo');
  let d;try{d=await api('GET','/piazza/ritrovi')}catch(e){box.hidden=true;return}
  const oggi=giornoLocale(new Date()),adesso=Date.now();
  const r=d?.acceso&&(d.ritrovi||[]).filter(x=>giornoLocale(new Date(x.inizio))===oggi)
    .sort((a,b)=>(b.in_corso-a.in_corso)||(new Date(a.inizio)-new Date(b.inizio)))[0];
  box.hidden=!r;if(!r)return;
  $('agRitrovoTema').textContent=t('genitori.ritrovo.tema',{tema:r.titolo});
  const st=$('agRitrovoStato');st.textContent='';
  if(r.in_corso)st.append(el('p',null,t('genitori.ritrovo.aperto')),el('p','note',t('genitori.ritrovo.revisione')));
  else st.appendChild(el('p',null,new Date(r.fine).getTime()<adesso?t('genitori.ritrovo.finito'):t('genitori.ritrovo.inizia',{ora:ora(r.inizio)})));
  $('agRitrovoApri').href='#piazza/d/'+encodeURIComponent(r.discussione_id);
}
async function apriOggi(resto){
  const st=$('agOggiStato');stato(st,'');
  const s=await chiSono();
  $('agBenvenuto').hidden=!!s||sessione===undefined;
  if(resto[0]==='benvenuto'&&s)stato(st,t('piazza.benvenuto',{nome:s.nome}));
  if(resto[0]==='link-scaduto')stato(st,t('piazza.linkscaduto'),true);
  $('agOggiBambino').textContent=await fraseBambino();
  scarica().then(async n=>{if(n)$('agOggiBambino').textContent=await fraseBambino()}).catch(()=>{});
  presenza();ritrovo();
  /* discussioni nuove (solo iscritti), guide nuove, notizie */
  const ulP=$('agOggiPiazza');ulP.textContent='';
  if(s){try{const d=await api('GET','/piazza/discussioni');
      (d.discussioni||[]).slice(0,3).forEach(x=>{if(x.stato==='cancellato')return;const li=el('li'),a=el('a',null,x.titolo);a.href='#piazza/d/'+encodeURIComponent(x.id);li.appendChild(a);ulP.appendChild(li)})}
    catch(e){}}
  else ulP.appendChild(el('li','note',t('piazza.soloiscritti')));
  const ulG=$('agOggiGuide');ulG.textContent='';
  const guide=await elencoGuide().catch(()=>null);
  if(guide?.length)guide.slice(0,3).forEach(g=>{const li=el('li'),a=el('a',null,g.titolo);a.href='#guide/'+encodeURIComponent(g.id);li.appendChild(a);ulG.appendChild(li)});
  else ulG.appendChild(el('li','note',t('genitori.oggi.guide.nessuna')));
  const ulN=$('agOggiNotizie');ulN.textContent='';
  await caricaZona();
  const nz=await notizie().catch(()=>null);
  if(nz?.notizie.length)nz.notizie.slice(0,3).forEach(n=>ulN.appendChild(el('li',null,n.titolo)));
  else ulN.appendChild(el('li','note',t(nz?'notizie.vuota':'genitori.app.nonpronto')));
}

/* ============ PIAZZA DAL VIVO (CO1-CO6) ============ */
/* "Adesso nella Piazza": solo un numero, nascosto sotto i 5 e dalle 22 alle 8 (anche se il server sbagliasse) */
async function presenza(){
  const box=[...document.querySelectorAll('[data-vivo]')];
  const ora=new Date().getHours(),diGiorno=ora>=8&&ora<22;
  let d=null;try{d=await api('GET','/piazza/presenza')}catch(e){}
  const turno=d?d.in_turno&&diGiorno:diGiorno;
  const riga=d&&diGiorno&&d.numero>=5?t('genitori.online.numero',{n:d.numero}):t('genitori.online.aperta');
  box.forEach(b=>{b.textContent='';
    if(diGiorno)b.append(riga,el('small',null,turno?t('genitori.online.team'):t('genitori.online.fuorifascia')));
    else b.appendChild(el('span',null,t('genitori.online.fuorifascia')))});
}
/* un segnale ogni 60 secondi solo se l'app è aperta, visibile e l'utente è iscritto: il server lo tiene solo in memoria */
setInterval(()=>{if(document.visibilityState==='visible'&&sessione&&navigator.onLine)api('POST','/piazza/presenza').catch(()=>{})},60000);

/* un solo flusso SSE (/api/piazza/eventi) mentre si è nella Piazza: "stato" aggiorna la presenza,
   "risposta" ({id, discussione_id}) arriva solo per messaggi già visibili a tutti (CO3) */
let sorgente=null,nuove=0,aperta=null;
function togliNuove(){nuove=0;$('agNuove')?.remove()}
function chiudiDalVivo(){if(sorgente){sorgente.close();sorgente=null}togliNuove()}
function apriPiazza(resto){
  togliNuove();
  if(!document.querySelector('#pzStato + [data-vivo]')){const p=el('p','ag-vivo');p.dataset.vivo='';$('pzStato')?.after(p)}
  presenza();
  aperta=resto[0]==='d'&&resto[1]?decodeURIComponent(resto[1]):null;
  if(sorgente||!sessione||!('EventSource' in window))return;
  sorgente=new EventSource(API+'/piazza/eventi');
  sorgente.addEventListener('stato',()=>presenza());
  /* risposte nuove: niente testo che si sposta mentre si legge, un pulsante e un annuncio gentile (CO5, CO6) */
  sorgente.addEventListener('risposta',e=>{
    let d={};try{d=JSON.parse(e.data)}catch(x){}
    if(!aperta||d.discussione_id!==aperta)return;
    nuove++;let box=$('agNuove'),b;
    if(!box){box=el('div','status');box.id='agNuove';box.setAttribute('aria-live','polite');
      b=el('button','btn btn-ghost btn-small');b.type='button';box.appendChild(b);$('pzRisposte').after(box);
      b.addEventListener('click',()=>{const id=aperta;togliNuove();
        document.dispatchEvent(new CustomEvent('lu:vista',{detail:{vista:'piazza',resto:['d',encodeURIComponent(id)]}}))})}
    else b=box.querySelector('button');
    b.textContent=nuove===1?t('genitori.online.nuova'):t('genitori.online.nuove',{n:nuove});
  });
  sorgente.onerror=()=>{};   // il browser riprova da solo (retry del server)
}
addEventListener('hashchange',()=>{if(!location.hash.startsWith('#piazza'))chiudiDalVivo()});

/* ============ GUIDE (BL1-BL6) ============ */
/* le ultime guide lette restano sul telefono per leggerle offline (AG1) */
const LETTE='lu-genitori-guide';
const lette=()=>{try{return JSON.parse(localStorage.getItem(LETTE))||{}}catch(e){return {}}};
function ricorda(g){const l=lette();l[g.id]=g;const ids=Object.keys(l);if(ids.length>10)delete l[ids[0]];localStorage.setItem(LETTE,JSON.stringify(l))}
async function elencoGuide(){
  try{return (await api('GET','/guide')).guide||[]}
  catch(e){if(e.codice==='rete')return Object.values(lette());throw e}
}
const nomeAutore=a=>!a||a.team?t('guide.team'):a.nome+(a.titolo?', '+a.titolo:'');
async function apriGuide(resto){
  const ul=$('agGuide'),art=$('agGuida'),st=$('agGuideStato');stato(st,'');if('speechSynthesis' in window)speechSynthesis.cancel();
  if(resto[0]){ul.hidden=true;art.hidden=false;return mostraGuida(decodeURIComponent(resto[0]))}
  ul.hidden=false;art.hidden=true;ul.textContent='';
  try{const g=await elencoGuide();
    if(!navigator.onLine)stato(st,t('guide.offline'));
    if(!g.length)ul.appendChild(el('li','empty',t('genitori.oggi.guide.nessuna')));
    g.forEach(x=>{const li=el('li','thread'),a=el('a');a.href='#guide/'+encodeURIComponent(x.id);
      const sx=el('div');sx.append(el('h3',null,x.titolo),el('div','meta',t('guide.autore')+' '+nomeAutore(x.autore)));a.appendChild(sx);li.appendChild(a);ul.appendChild(li)})}
  catch(e){stato(st,e.stato===404?t('genitori.app.nonpronto'):messaggioErrore(e),true)}
}
const link=(testo,url)=>{const a=el('a',null,testo);a.href=url;a.rel='noopener';a.target='_blank';return a};
/* guida con il modello di docs/app-genitori-community.md §3.4: in breve, sezioni, a casa, specialista, fonti, scheda */
async function mostraGuida(id){
  const art=$('agGuida');art.textContent='';
  const tutte=el('a','back',t('guide.tutte'));tutte.href='#guide';art.appendChild(tutte);
  let g;
  try{g=(await api('GET','/guide/'+encodeURIComponent(id))).guida;ricorda(g)}
  catch(e){g=lette()[id];if(!g){art.appendChild(el('p','empty',e.codice==='rete'?t('guide.offline'):e.stato===404?t('piazza.errore.non_trovato'):t('genitori.app.nonpronto')));return}}
  const h2=el('h2',null,g.titolo);h2.tabIndex=-1;art.appendChild(h2);
  art.appendChild(el('p','ag-guida-meta',t('guide.data',{data:dataBreve(g.pubblicata)})));
  if(g.vecchia)art.appendChild(el('p','fixed-note',t('guide.vecchia',{data:dataBreve(g.riletta||g.pubblicata)})));
  /* "Leggi per me" (BL5) */
  if('speechSynthesis' in window){const b=el('button','btn btn-ghost btn-small',t('guide.ascolta'));b.type='button';
    b.addEventListener('click',()=>{if(speechSynthesis.speaking){speechSynthesis.cancel();return}
      const u=new SpeechSynthesisUtterance(art.innerText);u.lang='it-IT';speechSynthesis.speak(u)});
    art.appendChild(el('p')).appendChild(b)}
  const lista=v=>{const ul=el('ul');(v||[]).forEach(x=>ul.appendChild(el('li',null,x)));return ul};
  art.append(el('h3',null,t('guide.inbreve')),lista(g.in_breve));
  for(const sz of g.sezioni||[]){art.appendChild(el('h3',null,sz.titolo));(sz.paragrafi||[]).forEach(x=>art.appendChild(el('p',null,x)))}
  if(g.a_casa?.length)art.append(el('h3',null,t('guide.casa')),lista(g.a_casa));
  if(g.quando_specialista)art.append(el('h3',null,t('guide.specialista')),el('p',null,g.quando_specialista));
  /* temi emotivi: frase calma e numeri dalla costante unica dei testi (§3.3) */
  if(g.emotivo){const box=el('div','fixed-note');box.appendChild(el('p',null,t('guide.emozioni.aiuto')));
    const n=el('p');n.append(link(t('comune.chiama112'),'tel:112'),' · ',link(t('comune.chiama19696'),'tel:19696'),' · ',link(t('comune.chiama114'),'tel:114'),' · ',link(t('reg.chiama.amico'),'tel:0223272327'));
    n.querySelectorAll('a').forEach(a=>{a.removeAttribute('target');a.removeAttribute('rel')});box.appendChild(n);art.appendChild(box)}
  if(g.fonti?.length){art.appendChild(el('h3',null,t('guide.fonti')));const ul=el('ul');
    g.fonti.forEach(f=>{const li=el('li');f.url?li.appendChild(link(f.titolo,f.url)):li.textContent=f.titolo;ul.appendChild(li)});art.appendChild(ul)}
  /* scheda dell'autore e "Rivista da": professionisti reali con albo verificabile (BL1) */
  const sch=el('div','panel');
  sch.appendChild(el('p',null,t('guide.autore')+' '+nomeAutore(g.autore)));
  if(g.autore?.verifica)sch.appendChild(el('p')).appendChild(link(t('guide.albo'),g.autore.verifica));
  if(g.rivisto_da){sch.appendChild(el('p',null,t('guide.rivista')+' '+g.rivisto_da.nome+', '+g.rivisto_da.titolo));
    if(g.rivisto_da.verifica)sch.appendChild(el('p')).appendChild(link(t('guide.albo'),g.rivisto_da.verifica))}
  if(g.conflitto)sch.appendChild(el('p','note',t('guide.conflitto')+': '+g.conflitto));
  if(g.prossima_revisione)sch.appendChild(el('p','note',t('guide.prossima',{data:dataBreve(g.prossima_revisione)})));
  art.appendChild(sch);
  h2.focus();
}

/* ============ NOTIZIE (NL1-NL6) ============ */
let zona={regione:null,citta:null};
const nomeZona=()=>zona.citta?t('citta.'+zona.citta):zona.regione?t('regione.'+zona.regione):t('notizie.italia');
async function caricaZona(){if(!sessione)return;try{const p=(await api('GET','/notifiche')).preferenze;zona={regione:p.regione_notizie,citta:p.citta_notizie}}catch(e){}}
/* la zona più vicina accesa, altrimenti l'Italia con il messaggio onesto di §4.1 */
async function notizie(){
  const q=new URLSearchParams();if(zona.regione)q.set('regione',zona.regione);if(zona.citta)q.set('citta',zona.citta);
  const d=await api('GET','/notizie'+(q.size?'?'+q:''));
  const z=[d.citta,d.regione].find(x=>x?.accesa);
  return {spenta:!z&&!!(zona.regione||zona.citta),notizie:[...(z?.notizie||[]),...(d.italia||[])]};
}
async function apriNotizie(){
  const ul=$('agNotizie'),st=$('agNotizieStato');ul.textContent='';stato(st,'');
  await caricaZona();
  $('agZona').textContent=t('notizie.zona')+': '+nomeZona();
  try{const d=await notizie();
    if(d.spenta)stato(st,t('notizie.vuota'));     // NL4
    if(!d.notizie.length)ul.appendChild(el('li','empty',t('notizie.vuota')));
    d.notizie.forEach(n=>{const li=el('li','thread'),box=el('div');
      box.append(el('h3',null,n.titolo),el('p',null,n.testo));
      const m=el('p','meta');m.append(t('notizie.data',{data:dataBreve(n.data)}),' · ',t('notizie.scadenza',{data:dataBreve(n.scadenza)}));box.appendChild(m);
      if(n.fonte?.url)box.appendChild(el('p')).appendChild(link(t('notizie.leggi')+' ('+n.fonte.nome+')',n.fonte.url));
      li.appendChild(box);ul.appendChild(li)})}
  catch(e){stato(st,e.stato===404?t('genitori.app.nonpronto'):messaggioErrore(e),true)}
}

/* ============ FEEDBACK (FB1-FB3, FB9) ============ */
const fb=$('agFeedback'),fbTesto=$('agFbTesto');
const conta=()=>{$('agFbConta').textContent=t('genitori.feedback.testo.limite',{n:500-fbTesto.value.length})};
fbTesto.addEventListener('input',conta);
async function apriFeedback(){conta();const s=await chiSono();fb.querySelector('[type=submit]').disabled=!s;
  stato(fb.querySelector('.status'),s?'':t('genitori.app.feedback.entra'))}
fb.addEventListener('submit',async e=>{e.preventDefault();const st=fb.querySelector('.status'),b=e.submitter,f=new FormData(fb);
  if(!f.get('categoria')||!f.get('valutazione')){stato(st,t('genitori.app.feedback.scegli'),true);return}
  if(b)b.disabled=true;
  try{const r=await api('POST','/feedback',{categoria:f.get('categoria'),valutazione:f.get('valutazione'),testo:fbTesto.value.trim()||undefined,
      ricontatto:f.get('ricontatto')==='si',versione:'1',sistema:/iPhone|iPad/.test(navigator.userAgent)?'ios':/Android/.test(navigator.userAgent)?'android':'desktop'});
    fb.reset();conta();
    /* Lista A: riquadro di LUC-8 §5.2 punto 0 con i numeri, poi la riga calda (FB2) */
    /* il riquadro ha role="alert" e prende il focus, così lo screen reader lo legge subito; una sola frase sul team (FB9) */
    if(r?.rischio){st.classList.add('alert');st.innerHTML='';const box=el('div');box.setAttribute('role','alert');box.tabIndex=-1;
      const p=el('p');p.innerHTML=h('genitori.app.feedback.rischio');box.appendChild(p);st.appendChild(box);
      const n=el('p');n.innerHTML='<a href="tel:112"></a> · <a href="tel:19696"></a> · <a href="tel:114"></a> · <a href="tel:0223272327"></a>';
      const [a1,a2,a3,a4]=n.querySelectorAll('a');a1.textContent=t('comune.chiama112');a2.textContent=t('comune.chiama19696');a3.textContent=t('comune.chiama114');a4.textContent=t('reg.chiama.amico');
      box.append(n,el('p',null,t('genitori.feedback.importante')));box.focus()}
    else stato(st,t('genitori.feedback.grazie'))}
  catch(err){stato(st,err.stato===404?t('genitori.app.nonpronto'):messaggioErrore(err),true)}
  if(b)b.disabled=false});

/* ============ PROFILO E PRIVACY ============ */
const REGIONI=['abruzzo','basilicata','calabria','campania','emilia-romagna','friuli-venezia-giulia','lazio','liguria','lombardia','marche','molise','piemonte','puglia','sardegna','sicilia','toscana','trentino-alto-adige','umbria','valle-d-aosta','veneto'];
const CITTA=['bari','bologna','cagliari','catania','firenze','genova','messina','milano','napoli','palermo','reggio-calabria','roma','torino','venezia'];
LuTesti.pronto.then(()=>{
  for(const [sel,lista,pref] of [['agRegione',REGIONI,'regione.'],['agCitta',CITTA,'citta.']])
    lista.forEach(v=>{const o=el('option',null,t(pref+v));o.value=v;$(sel).appendChild(o)});
});
async function apriProfilo(resto){
  const s=await chiSono(),pr=$('agPreferenze'),st=$('agProfiloStato');stato(st,'');
  $('agProfiloEntra').hidden=!!s;pr.hidden=!s;$('agAccount').hidden=!s;
  const lg=await legame(),nome=await L.leggi(K.nome);
  $('agDispositivo').textContent=lg?t('genitori.profilo.dispositivo.si')+(nome?' ('+nome+')':''):t('genitori.profilo.dispositivo.no');
  if(!s)return;
  try{const d=await api('GET','/notifiche'),p=d.preferenze;zona={regione:p.regione_notizie,citta:p.citta_notizie};
    $('agRegione').value=zona.regione||'';$('agCitta').value=zona.citta||'';
    $('agNotApp').checked=!!p.canale_app;$('agNotEmail').checked=!!p.canale_email;
    pr.querySelectorAll('[name=tema]').forEach(c=>c.checked=(p.temi||[]).includes(c.value));
    $('agPushNo').hidden=!!d.push?.disponibili;   // R-16: senza parere del legale le push non si offrono
  }catch(e){stato(pr.querySelector('.status'),e.stato===404?t('genitori.app.nonpronto'):messaggioErrore(e),true)}
  mieiConsigli();
  if(resto[0]==='zona')$('zona').scrollIntoView();
}
/* FB3: i consigli mandati, visibili e cancellabili qui ("I miei dati"); il server li cancella da solo dopo 12 mesi */
const VALUTAZIONE={mi_piace:'piace',migliorare:'migliorare',non_funziona:'nonfunziona'},CATEGORIA={app_genitori:'app'};
async function mieiConsigli(){
  const ul=$('agConsigli'),st=$('agConsigliStato');ul.textContent='';stato(st,'');
  let d;try{d=await api('GET','/feedback')}catch(e){stato(st,e.stato===404?t('genitori.app.nonpronto'):messaggioErrore(e),true);return}
  if(!d.feedback?.length){stato(st,t('genitori.app.consigli.nessuno'));return}
  for(const f of d.feedback){
    const li=el('li','ag-mio-consiglio'),quando=dataBreve(String(f.creato_il).slice(0,10));
    li.append(el('p','ag-mio-consiglio-meta',t('genitori.app.consigli.voce',{data:quando,
      categoria:t('genitori.feedback.categoria.'+(CATEGORIA[f.categoria]||f.categoria)),valutazione:t('genitori.feedback.valutazione.'+VALUTAZIONE[f.valutazione])})));
    if(f.testo)li.appendChild(el('p',null,f.testo));
    const b=el('button','btn btn-ghost btn-small',t('genitori.app.consigli.cancella'));b.type='button';
    b.setAttribute('aria-label',t('genitori.app.consigli.cancella.etichetta',{data:quando}));
    b.addEventListener('click',async()=>{if(!confirm(t('genitori.app.consigli.cancella.conferma')))return;b.disabled=true;
      try{await api('DELETE','/feedback/'+encodeURIComponent(f.id));await mieiConsigli();stato(st,t('genitori.app.consigli.cancellato'));$('consigli').focus()}
      catch(e){b.disabled=false;stato(st,messaggioErrore(e),true)}});
    li.appendChild(b);ul.appendChild(li)}
}
/* la città va con la sua regione (piazza/src/contenuti.js) */
const REGIONE_DI={bari:'puglia',bologna:'emilia-romagna',cagliari:'sardegna',catania:'sicilia',firenze:'toscana',genova:'liguria',messina:'sicilia',milano:'lombardia',
  napoli:'campania',palermo:'sicilia','reggio-calabria':'calabria',roma:'lazio',torino:'piemonte',venezia:'veneto'};
$('agCitta').addEventListener('change',e=>{if(e.target.value)$('agRegione').value=REGIONE_DI[e.target.value]});
$('agRegione').addEventListener('change',e=>{if(REGIONE_DI[$('agCitta').value]!==e.target.value)$('agCitta').value=''});
$('agPreferenze').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  const temi=[...e.target.querySelectorAll('[name=tema]:checked')].map(c=>c.value);
  try{const d=await api('POST','/notifiche',{regione_notizie:$('agRegione').value||null,citta_notizie:$('agCitta').value||null,
      canale_app:$('agNotApp').checked,canale_email:$('agNotEmail').checked,temi});
    const p=d.preferenze||d;zona={regione:p.regione_notizie??null,citta:p.citta_notizie??null};stato(st,t('genitori.app.salvato'))}
  catch(err){stato(st,err.stato===404?t('genitori.app.nonpronto'):messaggioErrore(err),true)}});
$('agEsporta').addEventListener('click',async()=>{const st=$('agProfiloStato');
  try{const r=await fetch(API+'/account/dati',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw new ErroreApi(r.status,'generico');
    const url=URL.createObjectURL(await r.blob()),a=el('a');a.href=url;a.download='lucciola-miei-dati.json';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);stato(st,t('piazza.account.export.ok'))}
  catch(e){stato(st,messaggioErrore(e),true)}});
/* AG9: prima si scollega il telefono del bambino (il server non sa di chi è l'abbinamento), poi si cancella l'account */
$('agCancella').addEventListener('click',async()=>{const st=$('agProfiloStato');
  if(!confirm(t('genitori.profilo.cancella.titolo')+'\n\n'+t('genitori.profilo.cancella.testo')))return;
  try{await scollega();await api('DELETE','/account');sessione=null;localStorage.removeItem(LETTE);
    stato(st,t('piazza.account.cancellato'));apriProfilo([])}
  catch(e){stato(st,messaggioErrore(e),true)}});
$('agEsci').addEventListener('click',async()=>{try{await api('POST','/esci')}catch(e){}sessione=null;location.hash='#oggi'});

/* ---------- avvio ---------- */
rete();
addEventListener('hashchange',vai);
LuTesti.pronto.then(vai);
})();
