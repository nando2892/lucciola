/* App genitori (LUC-118, docs/roadmap-v1.md §7): guscio, Oggi, Il mio bambino, guide, notizie, feedback, profilo,
   Domande allo specialista e Report per la scuola e lo specialista (LUC-165, piano di LUC-159, design LUC-162).
   La Piazza è js/piazza.js (stesso codice del sito). Abbinamento e cifratura: js/legame.js (LUC-117).
   Regole: testi solo da testi/ (G8); niente tracker; nessuna ora del riepilogo, solo settimane (TU2);
   il riepilogo resta in IndexedDB su questo telefono per 8 settimane (§0.1). Contratto API: docs/piazza-api.md. */
(()=>{
const {t,h}=LuTesti,L=LuLegame;
/* Riga di trasparenza "Scritto con l'aiuto dell'IA. Letto, corretto e approvato da …" (LUC-197, docs/bozze-ia-specialista.md §3.2):
   solo se c'era una bozza IA, in testo normale (non piccolo né grigio: G4) */
const professioneDi=p=>LuTesti.ha('piazza.professione.'+p)?t('piazza.professione.'+p):p;
const trasparenzaIa=ia=>t('trasparenza.ia.firma',{firma:[ia.rivista_da.nome,professioneDi(ia.rivista_da.professione),ia.rivista_da.albo].filter(Boolean).join(', ')});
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
const VISTE=['oggi','bambino','piazza','guide','notizie','feedback','profilo','domande','report'];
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
  if(v!=='report')dimenticaReport();   // note e nome del report non sopravvivono all'uscita (D1)
  ({oggi:apriOggi,bambino:apriBambino,piazza:apriPiazza,guide:apriGuide,notizie:apriNotizie,feedback:apriFeedback,profilo:apriProfilo,
    domande:apriDomande,report:apriReport})[v](resto);
}

/* WCAG 2.4.11/2.4.12 (LUC-169): scroll-padding non basta se l'elemento si vede già in parte (es. "Chiama il 114"):
   lo si porta tutto sopra .ag-nav, anello del focus compreso (3px + 3px di offset), senza spingerlo sotto .ag-top */
document.addEventListener('focusin',e=>{
  const x=e.target,nav=document.querySelector('.ag-nav');
  if(!nav||!x.closest?.('[data-view]')||nav.contains(x))return;
  const r=x.getBoundingClientRect(),sotto=r.bottom+8-nav.getBoundingClientRect().top;
  if(sotto<=0||!r.height)return;
  const sopra=r.top-8-(document.querySelector('.ag-top')?.getBoundingClientRect().bottom||0);
  if(sopra>0)window.scrollBy(0,Math.min(sotto,sopra));
});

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
  $('agReportVoceSi').hidden=!famigliaPlus();$('agReportVoceNo').hidden=famigliaPlus();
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
  /* condizione della 0.5 (R-8): con l'IA ferma o la Piazza protetta il ritrovo non parte; se era in corso, finisce qui.
     Il rinvio lo dice il team negli "Avvisi del Team", senza dire perché (docs/app-genitori-community.md §1.3) */
  box.hidden=!r||(d.fermo&&!r.in_corso);if(box.hidden)return;
  $('agRitrovoTema').textContent=t('genitori.ritrovo.tema',{tema:r.titolo});
  const st=$('agRitrovoStato');st.textContent='';
  $('agRitrovoApri').hidden=!!d.fermo;
  if(d.fermo)st.appendChild(el('p',null,t('genitori.ritrovo.chiusoprima')));
  else if(r.in_corso)st.append(el('p',null,t('genitori.ritrovo.aperto')),el('p','note',t('genitori.ritrovo.revisione')));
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
  $('agOggiReport').hidden=!(await legame())||!famigliaPlus();
  schedaDomande(s);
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
/* "Adesso nella Piazza": solo un numero, nascosto sotto i 5 e dalle 22 alle 8 (CO1, anche se il server sbagliasse).
   La moderazione invece è h24 (D3 b, LUC-199): la riga "Un'IA legge ogni messaggio…" si vede sempre, anche di notte */
async function presenza(){
  const box=[...document.querySelectorAll('[data-vivo]')];
  const ora=new Date().getHours(),diGiorno=ora>=8&&ora<22;
  let d=null;try{d=await api('GET','/piazza/presenza')}catch(e){}
  const riga=diGiorno?d&&d.numero>=5?t('genitori.online.numero',{n:d.numero}):t('genitori.online.aperta'):t('genitori.online.fuorifascia');
  box.forEach(b=>{b.textContent='';b.append(riga,el('small',null,t('genitori.online.team')))});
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
  /* firma sotto il titolo, in testo normale (docs/bozze-ia-specialista.md §3.2, G4): con una bozza IA approvata (LUC-197)
     la riga di trasparenza al posto di "Rivista da" */
  if(g.ia?.rivista_da)art.appendChild(el('p','ag-firma',trasparenzaIa(g.ia)));
  else if(g.rivisto_da)art.appendChild(el('p','ag-firma',t('guide.rivista')+' '+g.rivisto_da.nome+', '+g.rivisto_da.titolo));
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
  if(g.rivisto_da?.verifica)sch.appendChild(el('p')).appendChild(link(t('guide.albo'),g.rivisto_da.verifica));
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
      box.appendChild(el('h3',null,n.titolo));
      /* notizia nata da una bozza IA approvata: la riga di trasparenza sotto il titolo (§3.2) */
      if(n.ia?.rivista_da)box.appendChild(el('p','ag-firma',trasparenzaIa(n.ia)));
      box.appendChild(el('p',null,n.testo));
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

/* ============ LUCCIOLA FAMIGLIA: interruttori (piano di LUC-159) ============ */
/* famigliaPlus: nella prova acceso per tutti. Il valore vero arriva dal server (GET /domande/stato) e resta in memoria
   sul telefono, così il report (che funziona anche offline) lo conosce. domandeSpecialista vale solo lato server. */
const FAMIGLIA='lu-genitori-famiglia';
const famigliaPlus=()=>localStorage.getItem(FAMIGLIA)!=='0';
let statoDomande=null;
async function leggiStatoDomande(){
  try{statoDomande=await api('GET','/domande/stato');localStorage.setItem(FAMIGLIA,statoDomande.famiglia_plus===false?'0':'1')}
  catch(e){if(e.codice!=='rete'&&e.stato!==401)statoDomande=null}
  return statoDomande;
}

/* ============ NUMERI DI AIUTO: costante unica (G8) ============ */
const NUMERI={emergenza:'112',telefonoAzzurro:'19696',emergenzaInfanzia:'114',antiviolenza:'1522',telefonoAmico:'02 2327 2327'};
const TEL={emergenza:'comune.chiama112',telefonoAzzurro:'comune.chiama19696',emergenzaInfanzia:'comune.chiama114',antiviolenza:'genitori.app.domande.chiama1522',telefonoAmico:'reg.chiama.amico'};
/* pulsanti-telefono grandi, uno per riga */
function telefoni(box,quali){box.textContent='';
  for(const k of quali){const a=el('a',null,t(TEL[k]));a.href='tel:'+NUMERI[k].replace(/\s/g,'');box.appendChild(a)}}
LuTesti.pronto.then(()=>{
  $('agDomUrgenzaTesto').innerHTML=h('genitori.app.domande.urgenza',NUMERI);
  telefoni($('agDomTel'),['emergenza','telefonoAzzurro','emergenzaInfanzia','antiviolenza']);
});

/* ============ DOMANDE ALLO SPECIALISTA (LUC-197; prima "allo psicologo", LUC-159 §A, rotte di LUC-163 in docs/piazza-api.md) ============ */
/* Il genitore vede limiti, avviso sui dati e numeri di aiuto prima di Invia. Il testo resta solo in memoria
   finché non si invia: niente bozze su disco (LUC-162 §1.3). La domanda è dell'account del genitore, mai del bambino. */
const DOMANDA_MAX=1000;                                // come il backend (POST /domande, 1-1000)
const K_CONSENSO='genitore:domande:consenso';          // il consenso art. 9 si chiede al primo uso (Elena, LUC-160 §5.5)
let capito=false;
const dataDi=iso=>dataBreve(String(iso).slice(0,10));
const statoDomanda=d=>d.stato==='risposta'?'risposta':d.stato==='rifiutata'?'rifiutata':d.stato==='urgente'?'team':'attesa';
/* motivi del rifiuto (codici del backend) → frase dell'app. Solo dove i testi di Giorgio hanno il motivo giusto */
const RIFIUTO={serve_specialista:['valutazione','npia']};

async function schedaDomande(s){
  const box=$('agOggiDomande');box.hidden=true;
  if(!s)return;
  const st=await leggiStatoDomande();
  if(!st?.disponibile||!famigliaPlus())return;
  box.hidden=false;
  try{const d=await api('GET','/domande');$('agOggiDomandeNuova').hidden=!(d.domande||[]).some(x=>x.risposta&&!x.letta_il)}catch(e){}
}

function mostraParte(id){for(const x of ['agDomElenco','agDomForm','agDomUna'])$(x).hidden=x!==id}
async function apriDomande(resto){
  const st=$('agDomStato');
  const s=await chiSono();
  $('agDomEntra').hidden=!!s;
  if(!s){for(const x of ['agDomFamiglia','agDomPausa','agDomElenco','agDomForm','agDomUna'])$(x).hidden=true;return}
  const stD=await leggiStatoDomande();
  const famiglia=famigliaPlus(),attive=!!stD?.disponibile&&famiglia;
  $('agDomFamiglia').hidden=famiglia;
  $('agDomPausa').hidden=!famiglia||attive||!stD;
  if(resto[0]==='nuova'){
    /* a limite raggiunto il modulo non si apre: in #domande c'è già il messaggio (LUC-172) */
    if(!attive||!(stD.rimaste>0)){location.hash='#domande';return}
    return apriNuova();
  }
  if(resto[0])return apriUna(decodeURIComponent(resto[0]));
  mostraParte('agDomElenco');
  /* il contatore arriva dal server: mai un numero scritto a mano */
  $('agDomNuovaBox').hidden=!attive;
  if(attive){const n=stD.rimaste;
    $('agDomRestano').textContent=n>1?t('genitori.app.domande.restano',{n}):n===1?t('genitori.app.domande.restano.una'):t('piazza.errore.limite_domande');
    $('agDomNuovaVai').hidden=n<1}
  await elencoDomande();
}
async function elencoDomande(){
  const ul=$('agDomMie');ul.textContent='';
  let d;try{d=await api('GET','/domande')}catch(e){stato($('agDomStato'),messaggioErrore(e),true);return}
  const mie=d.domande||[];
  $('agDomTutte').hidden=!mie.length&&!(await L.leggi(K_CONSENSO));
  $('agDomCancellaTutte').hidden=!mie.length;
  if(!mie.length){ul.appendChild(el('li','note',t('genitori.app.domande.mie.nessuna')));return}
  /* prima le risposte nuove, poi dalla più recente */
  mie.sort((a,b)=>(!!(b.risposta&&!b.letta_il)-!!(a.risposta&&!a.letta_il))||String(b.creata_il).localeCompare(String(a.creata_il)));
  for(const x of mie){
    const li=el('li'),a=el('a');a.href='#domande/'+encodeURIComponent(x.id);
    const k=statoDomanda(x),nuova=x.risposta&&!x.letta_il;
    const p=el('p','ag-stato');p.dataset.stato=k;
    /* simbolo + parola: lo stato non dipende dal colore */
    p.append(el('span',null,(k==='risposta'?(nuova?'● ':'✓ '):'○ ')),t('genitori.app.domande.mie.voce',{data:dataDi(x.creata_il),stato:t('genitori.app.domande.stato.'+k)}));
    p.firstChild.setAttribute('aria-hidden','true');
    a.append(p,el('p',null,x.testo.length>80?x.testo.slice(0,78)+'…':x.testo));
    /* oltre i 3 giorni (24 ore le delicate) senza risposta: lo diciamo subito, già nell'elenco (LUC-183),
       a grandezza e colore del testo normale e in grassetto, non come nota piccola e grigia (LUC-202) */
    if(k==='attesa'&&x.in_ritardo)a.appendChild(el('p','ag-scuse',t('genitori.app.domande.ritardo')));
    li.appendChild(a);ul.appendChild(li);
  }
}

/* ---------- nuova domanda ---------- */
const domTesto=$('agDomTesto');
const contaDomanda=()=>{$('agDomConta').textContent=t('genitori.app.domande.campo.conta',{n:domTesto.value.length,max:DOMANDA_MAX})};
domTesto.addEventListener('input',()=>{contaDomanda();stato($('agDomDato'),'')});
/* chi risponde (docs/bozze-ia-specialista.md §2.4): se il server sa chi è lo specialista, la prima riga di "Prima di
   scrivere" dice nome e professione. Con logopedista o TNPEE si aggiunge che su emozioni e ansia dà solo un primo orientamento */
const FUORI_COMPETENZA_EMOTIVA=['logopedista','tnpee'];
function rigaChiRisponde(){
  const sp=statoDomande?.specialista,righe=h('genitori.app.domande.limiti.testo').split('<br>');
  if(sp?.nome&&sp.professione){
    righe[0]=h('genitori.app.domande.limiti.chi',{nome:sp.nome,professione:professioneDi(sp.professione)});
    if(FUORI_COMPETENZA_EMOTIVA.includes(sp.professione))righe.splice(1,0,h('genitori.app.domande.limiti.chi.orientamento'));
  }
  $('agDomLimitiTesto').innerHTML=righe.join('<br>');
}
async function apriNuova(){
  mostraParte('agDomForm');
  rigaChiRisponde();
  const consenso=await L.leggi(K_CONSENSO);
  $('agDomConsenso').hidden=!!consenso;$('agDomConsensoSi').checked=false;
  capito=false;$('agDomCapito').setAttribute('aria-pressed','false');
  $('agDomAiuto').textContent=t('genitori.app.domande.campo.aiuto',{max:DOMANDA_MAX});
  contaDomanda();stato($('agDomInvioStato'),'');stato($('agDomDato'),'');
}
$('agDomCapito').addEventListener('click',()=>{capito=true;$('agDomCapito').setAttribute('aria-pressed','true');stato($('agDomInvioStato'),'');domTesto.focus()});
/* uscendo dalla vista la bozza si butta: resta solo in memoria (LUC-162 §1.3) */
addEventListener('hashchange',()=>{if(location.hash!=='#domande/nuova'){domTesto.value='';$('agDomFaq').checked=false}});
$('agDomForm').addEventListener('submit',async e=>{e.preventDefault();
  const st=$('agDomInvioStato'),b=e.submitter;
  if(!$('agDomConsenso').hidden&&!$('agDomConsensoSi').checked){stato(st,t('genitori.app.consenso.serve'),true);$('agDomConsensoSi').focus();return}
  if(!capito){stato(st,t('genitori.app.domande.invia.prima'),true);$('agDomCapito').focus();return}
  const testo=domTesto.value.trim();
  if(!testo){stato(st,t('genitori.app.domande.campo.vuoto'),true);domTesto.setAttribute('aria-invalid','true');domTesto.focus();return}
  if(testo.length>DOMANDA_MAX){stato(st,t('genitori.app.domande.campo.troppo'),true);domTesto.focus();return}
  domTesto.removeAttribute('aria-invalid');
  if(b)b.disabled=true;
  try{
    if(!$('agDomConsenso').hidden)await L.salva(K_CONSENSO,{il:oggiISO()});
    const r=await api('POST','/domande',{testo,consenso_faq:$('agDomFaq').checked});
    domTesto.value='';$('agDomFaq').checked=false;
    /* Lista A: subito il riquadro con i numeri, con il focus; la domanda va al team (via P0), non allo specialista */
    if(r?.rischio){location.hash='#domande';await new Promise(ok=>setTimeout(ok,0));mostraRischio();}
    else{location.hash='#domande';stato($('agDomStato'),t('genitori.app.domande.inviata',{tempo:t('genitori.app.domande.tempo')}));}
  }catch(err){
    if(err.codice==='domanda_con_dati'){
      const box=$('agDomDato');stato(box,t('genitori.app.domande.dato'),true);box.appendChild(el('p',null,t('piazza.errore.domanda_con_dati')));
      const tg=el('button','btn btn-ghost',t('genitori.app.domande.dato.togli'));tg.type='button';tg.addEventListener('click',()=>domTesto.focus());box.appendChild(tg);tg.focus();
    }else if(err.codice==='limite_domande')stato(st,t('piazza.errore.limite_domande'),true);
    else if(err.codice==='non_disponibile')stato(st,t('genitori.app.domande.pausa'),true);
    else stato(st,messaggioErrore(err),true);
  }
  if(b)b.disabled=false;
});
function mostraRischio(){
  const st=$('agDomStato');st.classList.add('alert');st.textContent='';
  const box=el('div');box.setAttribute('role','alert');box.tabIndex=-1;
  const p=el('div');p.innerHTML=h('genitori.app.domande.rischio',NUMERI);box.appendChild(p);
  const tel=el('p','ag-tel');telefoni(tel,['emergenza','telefonoAzzurro','emergenzaInfanzia','antiviolenza','telefonoAmico']);box.appendChild(tel);
  st.appendChild(box);box.focus();
}

/* ---------- una domanda e la sua risposta ---------- */
async function apriUna(id){
  mostraParte('agDomUna');const art=$('agDomUna');art.textContent='';
  const ind=el('a','back',t('genitori.app.domande.mie.titolo'));ind.href='#domande';art.appendChild(el('p')).appendChild(ind);
  let d;
  /* aprirla la segna come letta (GET /domande/:id) */
  try{d=(await api('GET','/domande/'+encodeURIComponent(id))).domanda}
  catch(e){art.appendChild(el('p','empty',e.stato===404?t('piazza.errore.non_trovato'):messaggioErrore(e)));return}
  const k=statoDomanda(d),titolo=el('h2',null,t('genitori.app.domande.campo'));titolo.tabIndex=-1;
  art.append(titolo,el('p','ag-stato',t('genitori.app.domande.mie.voce',{data:dataDi(d.creata_il),stato:t('genitori.app.domande.stato.'+k)})));
  art.lastChild.dataset.stato=k;
  art.appendChild(el('p','panel ag-testo-domanda',d.testo));
  if(k==='risposta'){
    /* risposta arrivata dopo la scadenza: ci scusiamo, prima della risposta (LUC-181) */
    if(d.in_ritardo)art.appendChild(el('p','panel',t('genitori.app.domande.ritardo.risposta')));
    art.appendChild(el('h3',null,t('genitori.app.domande.risposta.titolo')));
    /* firma dello specialista con la professione (LUC-197); se la risposta nasce da una bozza IA, la riga di trasparenza */
    const prof=d.risposta_professione?professioneDi(d.risposta_professione):null;
    const chi=d.risposta_firma||d.risposta_da;
    art.appendChild(el('div','ag-risposta',d.risposta));
    /* in fondo: prima la riga di trasparenza (solo con bozza IA), subito sotto la firma "Risponde …" (§3.2).
       risposta_firma è "nome · albo" (l'albo con il numero di iscrizione, piazza/src/domande.js) */
    const [nome,albo]=(chi||'').split(' · ');
    if(d.bozza_ia&&chi&&prof)art.appendChild(el('p','ag-firma',t('trasparenza.ia.firma',{firma:[nome,prof,albo].filter(Boolean).join(', ')})));
    if(chi)art.appendChild(el('p','ag-firma',(prof?t(albo?'genitori.app.domande.risposta.firma.albo':'genitori.app.domande.risposta.firma',{nome,professione:prof,albo}):chi)+(d.risposta_il?' · '+dataDi(d.risposta_il):'')));
    art.appendChild(el('p','fixed-note',t('genitori.app.domande.risposta.chiusura')));
  }else if(k==='rifiutata'){
    const m=RIFIUTO[d.motivo_rifiuto];
    art.appendChild(el('p','panel',m?t('genitori.app.domande.rifiuto',{motivo:t('genitori.app.domande.rifiuto.motivo.'+m[0]),chi:t('genitori.app.domande.rifiuto.chi.'+m[1])}):t('genitori.app.domande.stato.rifiutata')));
  }else if(k==='attesa')art.appendChild(d.in_ritardo?el('p','panel',t('genitori.app.domande.ritardo')):el('p',null,t('genitori.app.domande.tempo')));
  /* consenso separato alle domande frequenti: si vede e si ritira qui */
  const faq=art.appendChild(el('p','note',d.consenso_faq?t('genitori.app.domande.faq.si'):t('genitori.app.domande.faq.no')));
  const st=el('div','status');st.setAttribute('role','status');
  if(d.consenso_faq){const r=el('button','btn btn-ghost',t('genitori.app.domande.faq.revoca'));r.type='button';
    r.addEventListener('click',async()=>{r.disabled=true;
      try{await api('POST','/domande/'+encodeURIComponent(d.id)+'/consenso',{consenso_faq:false});r.remove();faq.textContent=t('genitori.app.domande.faq.no');stato(st,t('genitori.app.domande.faq.revocata'))}
      catch(e){r.disabled=false;stato(st,messaggioErrore(e),true)}});
    art.appendChild(el('p')).appendChild(r)}
  const c=el('button','btn btn-ghost',t('genitori.app.domande.cancella'));c.type='button';
  c.setAttribute('aria-label',t('genitori.app.domande.cancella.etichetta',{data:dataDi(d.creata_il)}));
  c.addEventListener('click',async()=>{
    if(!confirm(t('genitori.app.domande.cancella.conferma')+(k==='attesa'?'\n\n'+t('genitori.app.domande.cancella.prima'):'')))return;
    c.disabled=true;
    try{await api('DELETE','/domande/'+encodeURIComponent(d.id));location.hash='#domande';stato($('agDomStato'),t('genitori.app.domande.cancellata'))}
    catch(e){c.disabled=false;stato(st,messaggioErrore(e),true)}});
  art.append(st);art.appendChild(el('p')).appendChild(c);
  titolo.focus();
}
/* cancellare tutto, e ritirare il consenso (che cancella anche le domande): diritti sempre disponibili */
async function cancellaTutte(){const d=await api('GET','/domande');for(const x of d.domande||[])await api('DELETE','/domande/'+encodeURIComponent(x.id))}
$('agDomCancellaTutte').addEventListener('click',async()=>{
  if(!confirm(t('genitori.app.domande.cancella.tutte.conferma')))return;
  try{await cancellaTutte();await elencoDomande();stato($('agDomStato'),t('genitori.app.domande.cancellate'));$('h-domande').focus()}
  catch(e){stato($('agDomStato'),messaggioErrore(e),true)}});
$('agDomRitira').addEventListener('click',async()=>{
  if(!confirm(t('genitori.app.domande.consenso.ritira.conferma')))return;
  try{await cancellaTutte();await L.cancellaChiavi([K_CONSENSO]);await elencoDomande();stato($('agDomStato'),t('genitori.app.domande.cancellate'));$('h-domande').focus()}
  catch(e){stato($('agDomStato'),messaggioErrore(e),true)}});

/* ============ REPORT PER LA SCUOLA E LO SPECIALISTA (LUC-159 §B, genitori/report.js) ============ */
/* Tutto su questo telefono: i dati del report non passano mai dalla rete (nessuna chiamata a /api qui).
   Note e nome vivono solo nei campi e in memoria: niente IndexedDB, niente localStorage; uscendo si cancellano (D1, D2).
   Si condivide solo dall'anteprima, che mostra tutto il PDF (D4). */
const R=window.LuReport;
const PDFKIT='../js/vendor/pdfkit-0.21.0.standalone.js',FONT={normale:'../fonts/lexend-400-latin.woff',grassetto:'../fonts/lexend-700-latin.woff'};
let rep=null;            // {modello, byte, pagine, file}: solo in memoria
function caricaPdfKit(){
  if(window.PDFDocument)return Promise.resolve(true);
  return new Promise(ok=>{const s=document.createElement('script');s.src=PDFKIT;s.onload=()=>ok(!!window.PDFDocument);s.onerror=()=>ok(false);document.head.appendChild(s)});
}
/* file statici dell'app (in cache nel service worker): nessun dato esce dal telefono */
const leggiFont=async u=>new Uint8Array(await (await fetch(u)).arrayBuffer());
const grezzo=k=>{const d=el('div');d.innerHTML=h(k).replace(/<strong>/g,'**').replace(/<\/strong>/g,'**').replace(/<br>/g,'\n');return d.textContent};
function dimenticaReport(){
  rep=null;$('agRepNote').value='';$('agRepNome').value='';$('agRepFoglio').textContent='';stato($('agRepFatto'),'');
}
const scelta=nome=>$('agRepForm').querySelector(`[name=${nome}]:checked`).value;
async function giorniReport(p){
  const giorni=[];for(const d of R.giorniDel(p)){const g=await L.leggi(giornoKey(d));if(g)giorni.push(g)}
  return R.riassumi(giorni,p,L.CODICI);
}
async function aggiornaPeriodo(){
  const n=+scelta('periodo'),r=await giorniReport(R.periodo(oggiISO(),n));
  const par=$('agRepParziale');
  par.textContent=r.settimaneConGiorni&&r.settimaneConGiorni<n?(r.settimaneConGiorni===1?t('genitori.app.report.periodo.parziale.una',{tot:n}):t('genitori.app.report.periodo.parziale',{n:r.settimaneConGiorni,tot:n})):'';
  const vuoto=!r.usate.length;$('agRepVuoto').hidden=!vuoto;$('agRepVedi').hidden=vuoto;
  return r;
}
async function apriReport(resto){
  const lg=await legame(),fam=famigliaPlus();
  $('agRepFamiglia').hidden=fam;$('agRepCollega').hidden=!fam||!!lg;
  const anteprima=resto[0]==='anteprima'&&rep&&fam&&lg;
  $('agRepForm').hidden=!fam||!lg||anteprima;$('agRepAnteprima').hidden=!anteprima;
  $('h-report').textContent=t(anteprima?'genitori.app.report.anteprima.titolo':'genitori.app.report.titolo');
  document.title=$('h-report').textContent+' · '+t('genitori.meta.titolo');
  /* senza anteprima pronta (per esempio dopo un aggiornamento della pagina) si torna alle scelte */
  if(resto[0]==='anteprima'&&!anteprima){history.replaceState(null,'','#report');}
  if(!fam||!lg)return;
  if(anteprima)return mostraAnteprima();
  const nome=await L.leggi(K.nome),usa=$('agRepNomeUsa');
  usa.hidden=!nome;if(nome)usa.textContent=t('genitori.app.report.nome.usa',{nome});
  contaNote();await aggiornaPeriodo();
}
$('agRepForm').addEventListener('change',e=>{if(e.target.name==='periodo')aggiornaPeriodo()});
$('agRepNomeUsa').addEventListener('click',async()=>{$('agRepNome').value=(await L.leggi(K.nome))||'';$('agRepNome').focus()});
/* contatore: si vede sempre, il lettore di schermo lo sente solo a 100, 50, 20 e 0 caratteri rimasti */
const note=$('agRepNote');
function contaNote(){const n=R.NOTE_MAX-note.value.length,x=n===1?t('genitori.app.report.note.contatore.uno'):t('genitori.app.report.note.contatore',{n});
  $('agRepNoteConta').textContent=x;if([100,50,20,0].includes(n))$('agRepNoteAnnuncio').textContent=x}
note.addEventListener('input',contaNote);
$('agRepForm').addEventListener('submit',async e=>{e.preventDefault();
  const st=$('agRepStato'),b=$('agRepVedi');if(b.disabled)return;
  b.disabled=true;stato(st,t('genitori.app.report.creo'));
  try{
    const r=await aggiornaPeriodo();if(!r.usate.length)throw new Error('vuoto');
    const modello=R.modello(r,{versione:scelta('versione'),nome:$('agRepNome').value,note:note.value,oggi:oggiISO()},{t,grezzo,tempo:quantoTempo});
    if(!(await caricaPdfKit()))throw new Error('pdfkit');
    const font={normale:await leggiFont(FONT.normale),grassetto:await leggiFont(FONT.grassetto)};
    /* il modello che torna è quello disegnato: note strette se servono per restare in 2 pagine (LUC-180) */
    const {byte,pagine,modello:disegnato}=await R.pdf(modello,{PDFDocument:window.PDFDocument,font,t});
    rep={modello:disegnato,byte,pagine,file:modello.file,settimane:r.periodo.n};stato(st,'');
    location.hash='#report/anteprima';
  }catch(err){stato(st,t('genitori.app.report.errore'),true)}
  b.disabled=false;
});
function mostraAnteprima(){
  const m=rep.modello,versione=t('genitori.app.report.versione.'+m.versione),sett=rep.settimane;
  $('agRepRiassunto').textContent=rep.pagine===1?t('genitori.app.report.anteprima.riassunto.una',{versione,n:sett}):t('genitori.app.report.anteprima.riassunto',{versione,n:sett,pagine:rep.pagine});
  $('agRepOtto').hidden=sett!==8;
  const box=$('agRepFoglio');box.textContent='';box.appendChild(R.html(m));
  $('agRepCondividi').hidden=!puoCondividere();
  stato($('agRepFatto'),'');
  $('h-report').focus();
}
const filePdf=()=>new File([rep.byte],rep.file,{type:'application/pdf'});
const puoCondividere=()=>{try{return !!(navigator.canShare&&navigator.canShare({files:[filePdf()]}))}catch(e){return false}};
function salvaPdf(){
  const url=URL.createObjectURL(new Blob([rep.byte],{type:'application/pdf'})),a=el('a');a.href=url;a.download=rep.file;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
/* Web Share con il file: il genitore sceglie l'app (posta, messaggi, stampa). Il file non passa da noi */
async function condividi(){
  try{await navigator.share({files:[filePdf()],title:rep.modello.titolo});stato($('agRepFatto'),t('genitori.app.report.fatto'))}
  catch(e){if(e.name!=='AbortError')stato($('agRepFatto'),t('genitori.app.report.errore'),true)}
}
$('agRepCondividi').addEventListener('click',()=>{if(rep)condividi()});
$('agRepSalva').addEventListener('click',()=>{if(!rep)return;salvaPdf();stato($('agRepFatto'),t('genitori.app.report.fatto'))});
/* un mailto: non può allegare file: con Web Share si usa quello, altrimenti si salva il PDF e si apre la posta */
$('agRepEmail').addEventListener('click',()=>{if(!rep)return;
  if(puoCondividere())return condividi();
  salvaPdf();stato($('agRepFatto'),t('genitori.app.report.email.salvato'));
  location.href='mailto:?subject='+encodeURIComponent(t('genitori.app.report.email.oggetto'))+'&body='+encodeURIComponent(t('genitori.app.report.email.testo'));
});
$('agRepStampa').addEventListener('click',()=>{if(rep)print()});
$('agRepCambia').addEventListener('click',()=>{location.hash='#report'});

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
