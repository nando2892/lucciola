/* Coda dello specialista: Domande allo specialista e bozze IA (LUC-159 §A, LUC-163, LUC-197). Front-end delle rotte
   /api/specialista/* di docs/piazza-api.md.
   Regole: testo solo con textContent; lo specialista non vede chi ha scritto; il rifiuto si motiva solo da lista fissa;
   le domande della Lista A non arrivano qui (via P0 dei moderatori); testi da testi/it.json (G8).
   Bozze IA: il genitore non le vede mai. Escono solo con "Approva", con la firma dello specialista.
   L'accesso (link via email) si fa da moderazione/: stesso cookie, stessa origine. */
(()=>{
const {t}=LuTesti;
const API=(document.querySelector('meta[name="lu-api"]')?.content||'/api').replace(/\/$/,'');
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const bottone=(testo,cls,fn)=>{const b=el('button','btn'+(cls?' '+cls:''),testo);b.type='button';if(fn)b.addEventListener('click',fn);return b};
/* stesse liste di piazza/src/domande.js MOTIVI_RIFIUTO e piazza/src/bozze.js SPUNTE (docs/bozze-ia-specialista.md §1.3) */
const MOTIVI=['fuori_ambito','serve_specialista','serve_urgenza','dati_identificativi','ripetuta'];
const SPUNTE=['promesse','sicurezza','vero','competenza','tono','privacy','neutralita','firma'];

class ErroreApi extends Error{constructor(stato,codice){super(codice);this.stato=stato;this.codice=codice}}
async function api(metodo,percorso,corpo){
  let r;
  try{r=await fetch(API+percorso,{method:metodo,credentials:'same-origin',cache:'no-store',
    headers:metodo!=='GET'?{'Content-Type':'application/json','X-Lucciola':'1'}:{},
    body:corpo!==undefined?JSON.stringify(corpo):undefined})}
  catch(e){throw new ErroreApi(0,'rete')}
  if(r.status===204)return null;
  let dati=null;try{dati=await r.json()}catch(e){}
  if(!r.ok)throw new ErroreApi(r.status,dati?.errore||'generico');
  return dati;
}
const testoErrore=e=>e.codice==='rete'?t('mod.errore.rete'):LuTesti.ha('mod.errore.'+e.codice)?t('mod.errore.'+e.codice)
  :LuTesti.ha('piazza.errore.'+e.codice)?t('piazza.errore.'+e.codice):t('piazza.errore.generico');
function stato(box,testo,allarme=false){box.classList.toggle('alert',allarme);box.textContent='';if(testo)box.appendChild(el('p',null,testo))}
const statoPagina=$('dStato');
/* minuti → "5 ore e 20 minuti", "2 giorni e 3 ore": sempre parole intere, niente abbreviazioni */
function durata(min){
  const g=Math.floor(min/1440),o=Math.floor(min%1440/60),m=min%60;
  const p=(n,uno,tanti)=>n===1?t(uno):t(tanti,{n});
  if(g)return o?t('mod.dom.durata.e',{a:p(g,'mod.dom.giorno','mod.dom.giorni'),b:p(o,'mod.dom.ora','mod.dom.ore')}):p(g,'mod.dom.giorno','mod.dom.giorni');
  if(o)return m?t('mod.dom.durata.e',{a:p(o,'mod.dom.ora','mod.dom.ore'),b:p(m,'mod.dom.minuto','mod.dom.minuti')}):p(o,'mod.dom.ora','mod.dom.ore');
  return p(m,'mod.dom.minuto','mod.dom.minuti');
}
const ora=iso=>iso?new Date(iso).toLocaleString(document.documentElement.lang||'it',{dateStyle:'short',timeStyle:'short'}):'';
const professione=p=>p&&LuTesti.ha('piazza.professione.'+p)?t('piazza.professione.'+p):'';
/* firma per la riga di trasparenza: nome, professione, albo */
const firma=(nome,prof,albo)=>[nome,professione(prof),albo].filter(Boolean).join(', ');

/* Le 8 spunte: "Approva" si attiva solo con tutte (docs/bozze-ia-specialista.md §1.3). Restituisce [fieldset, spunte scelte] */
function controlli(n,bottone){
  const fs=el('fieldset'),caselle=[];fs.appendChild(el('legend',null,t('mod.bozze.controlli.titolo')));
  for(const c of SPUNTE){const l=el('label','spunta'),i=el('input');i.type='checkbox';i.value=c;i.id=n+'c'+c;l.htmlFor=i.id;
    l.append(i,document.createTextNode(t('mod.bozze.spunta.'+c)));fs.appendChild(l);caselle.push(i)}
  const tutte=()=>caselle.every(i=>i.checked);
  /* aria-disabled invece di disabled: il bottone resta raggiungibile con Tab e dice perché non parte */
  const aggiorna=()=>bottone.setAttribute('aria-disabled',String(!tutte()));
  caselle.forEach(i=>i.addEventListener('change',aggiorna));aggiorna();
  return [fs,()=>tutte()?SPUNTE.slice():null];
}

function mostraPasso(passo){
  $('dAccesso').hidden=passo!=='accesso';$('dCodice').hidden=passo!=='codice';
  $('dLavoro').hidden=$('bLavoro').hidden=passo!=='lavoro';
  if(passo==='codice')$('dOtp').focus();
}
function gestisciErrore(e,box){
  if(e.codice==='non_autenticato'){mostraPasso('accesso');stato(statoPagina,t('mod.errore.non_autenticato'),true);return}
  if(e.codice==='secondo_fattore'){mostraPasso('codice');return}
  if(e.codice==='non_disponibile'&&!box){$('dLavoro').hidden=true;stato(statoPagina,t('mod.dom.spente'),true);return}
  stato(box||statoPagina,testoErrore(e),true);
}

let io=null;
async function avvia(){
  let s;
  try{s=(await api('GET','/sessione')).genitore}
  catch(e){if(e.stato===401){mostraPasso('accesso');return}stato(statoPagina,testoErrore(e),true);return}
  io=s;
  if(s.ruolo!=='specialista'){mostraPasso('nessuno');stato(statoPagina,t('mod.dom.solospecialista'),true);return}
  carica();
  /* senza Albo il server non accetta approvazioni né risposte (LUC-204): lo diciamo subito, non al primo invio */
  if(!s.albo)stato(statoPagina,t('mod.errore.albo_mancante'),true);
}
$('dCodice').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  try{await api('POST','/moderazione/secondo-fattore',{codice:$('dOtp').value.trim()});e.target.reset();carica()}
  catch(err){stato(st,testoErrore(err),true);$('dOtp').select()}});
$('dAggiorna').addEventListener('click',()=>{stato(statoPagina,'');carica()});

function carica(){caricaDomande();caricaBozze()}

const codaEl=$('dCoda');
async function caricaDomande(){
  codaEl.setAttribute('aria-busy','true');
  try{
    const {domande}=await api('GET','/specialista/domande');
    mostraPasso('lavoro');codaEl.textContent='';
    if(!domande.length)codaEl.appendChild(el('li','empty',t('mod.dom.coda.vuota')));
    domande.forEach(d=>codaEl.appendChild(voce(d)));
    $('hDomande').textContent=t('mod.dom.coda.titolo.n',{n:domande.length});
  }catch(e){gestisciErrore(e)}
  codaEl.setAttribute('aria-busy','false');
}

/* select con i motivi da lista fissa */
function sceltaMotivo(id,etichetta,motivi,testo){
  const l=el('label',null,t(etichetta)),sel=el('select');sel.id=l.htmlFor=id;sel.required=true;
  const vuota=el('option',null,t('mod.campo.scegli'));vuota.value='';sel.appendChild(vuota);
  for(const m of motivi){const o=el('option',null,testo(m));o.value=m;sel.appendChild(o)}
  return [l,sel];
}

/* Bozza IA di una risposta: si legge, si corregge, si approva (parte al genitore con la firma) o si rifiuta. */
function riquadroBozza(d,li,st,n){
  const b=d.bozza,box=el('div','bozza');
  box.appendChild(el('h4',null,t('mod.dom.bozza.titolo')));
  box.appendChild(el('p','lead',t('mod.dom.bozza.nota')));
  if(b.modificata_il)box.appendChild(el('p','meta',t('mod.dom.bozza.modificata',{quando:ora(b.modificata_il)})));
  const l=el('label',null,t('mod.dom.bozza.etichetta')),ta=el('textarea');ta.id=l.htmlFor=n+'b';ta.maxLength=4000;ta.value=b.testo;ta.style.minHeight='220px';
  const r=el('div','row');
  const ok=bottone(t('mod.dom.bozza.approva'),'primary',async()=>{
    const testo=ta.value.trim();if(!testo){stato(st,t('mod.dom.rispondi.vuoto'),true);ta.focus();return}
    const c=scelte();if(!c){stato(st,t('mod.bozze.controlli.vuoti'),true);return}
    try{await api('POST','/specialista/bozze/'+b.id+'/approva',{testo,controlli:c});chiusa(li,'mod.dom.bozza.approvata')}catch(e){gestisciErrore(e,st)}});
  const [fs,scelte]=controlli(n+'b',ok);
  r.appendChild(ok);
  r.appendChild(bottone(t('mod.dom.bozza.salva'),null,async()=>{
    const testo=ta.value.trim();if(!testo){stato(st,t('mod.dom.rispondi.vuoto'),true);ta.focus();return}
    try{await api('POST','/specialista/bozze/'+b.id,{testo});stato(st,t('mod.dom.bozza.salvata'))}catch(e){gestisciErrore(e,st)}}));
  /* come lo vedrà il genitore: la riga di trasparenza sotto la risposta (AI Act art. 50) */
  if(io?.professione)box.appendChild(el('p','meta',t('mod.dom.bozza.anteprima',{riga:t('trasparenza.ia.firma',{firma:firma(io.nome,io.professione,io.albo)})})));
  box.append(l,ta,fs,r);
  const fd=el('details');fd.appendChild(el('summary',null,t('mod.dom.bozza.rifiuta')));
  const [fl,sel]=sceltaMotivo(n+'bf','mod.bozze.rifiuta.etichetta',SPUNTE,m=>t('mod.bozze.spunta.'+m));
  const fr=el('div','row');
  fr.appendChild(bottone(t('mod.dom.bozza.rifiuta'),'danger',async()=>{
    if(!sel.value){stato(st,t('mod.dom.rifiuta.vuoto'),true);sel.focus();return}
    try{await api('POST','/specialista/bozze/'+b.id+'/rifiuta',{motivo:sel.value});stato(statoPagina,t('mod.dom.bozza.rifiutata'));$('hDomande').focus();caricaDomande()}
    catch(e){gestisciErrore(e,st)}}));
  fd.append(fl,sel,fr);box.appendChild(fd);
  return box;
}

function voce(d){
  const li=el('li','voce'+(d.caso_delicato?' D':'')+(d.in_ritardo?' tardi':'')),n='d'+d.id.slice(0,8);
  const testa=el('h3',null,t('mod.dom.voce.titolo',{quando:ora(d.creata_il)}));li.appendChild(testa);
  const meta=el('div','meta');
  /* scadenza in parole (non solo colore): "Scade tra…" oppure "In ritardo da…" in grassetto */
  const sc=d.minuti_alla_scadenza;
  if(sc!=null){const s=el('strong',null,sc>0?t('mod.dom.scade',{tempo:durata(sc)}):t('mod.dom.ritardo',{tempo:durata(-sc)}));
    if(sc<=0)s.className='ritardo';meta.appendChild(s)}
  meta.appendChild(el('span',null,t('mod.dom.attesa',{ore:d.ore_attesa})));
  if(d.caso_delicato)meta.appendChild(el('span',null,t('mod.dom.delicata')));
  /* dopo 60 ore (20 le delicate) la vede anche il sostituto, o il reperibile se non c'è (LUC-181) */
  if(d.al_sostituto)meta.appendChild(el('strong',null,t('mod.dom.sostituto')));
  meta.appendChild(el('span',null,d.presa_da?t('mod.coda.presada',{nome:d.presa_da}):t('mod.coda.libera')));
  meta.appendChild(el('span',null,t(d.consenso_faq?'mod.dom.faq.si':'mod.dom.faq.no')));
  li.appendChild(meta);
  li.appendChild(el('div','txt',d.testo));
  /* regola di Elena: chi non è psicologo, sui temi emotivi, invita a parlarne con uno psicologo (lo aggiunge il server) */
  if(d.tema_emotivo)li.appendChild(el('p','lead',t('mod.dom.emotivo')));
  const st=el('div','status');st.setAttribute('role','status');

  const r=el('div','row');
  if(!d.presa_da)r.appendChild(bottone(t('mod.prendo'),null,async e=>{
    try{await api('POST','/specialista/domande/'+d.id+'/prendi');e.target.remove();stato(st,t('mod.prendo.ok'))}catch(err){gestisciErrore(err,st)}}));
  /* niente bozza: per i casi delicati la scrive lo specialista; altrimenti si può chiedere all'IA */
  if(!d.bozza&&!d.caso_delicato)r.appendChild(bottone(t('mod.dom.bozza.chiedi'),null,async()=>{
    try{await api('POST','/specialista/domande/'+d.id+'/bozza');stato(statoPagina,t('mod.dom.bozza.pronta'));caricaDomande()}catch(e){gestisciErrore(e,st)}}));
  li.appendChild(r);
  if(d.caso_delicato)li.appendChild(el('p','lead',t('mod.dom.bozza.delicata')));
  if(d.bozza)li.appendChild(riquadroBozza(d,li,st,n));

  /* risposta scritta a mano */
  const rd=el('details');rd.appendChild(el('summary',null,t('mod.dom.rispondi.titolo')));
  const l=el('label',null,t('mod.dom.rispondi.etichetta')),ta=el('textarea');ta.id=l.htmlFor=n+'r';ta.maxLength=4000;
  const nota=el('p','lead',t('mod.dom.rispondi.nota'));nota.id=n+'rnota';ta.setAttribute('aria-describedby',nota.id);
  const rr=el('div','row');
  rr.appendChild(bottone(t('mod.dom.rispondi.invia'),'primary',async()=>{
    const testo=ta.value.trim();if(!testo){stato(st,t('mod.dom.rispondi.vuoto'),true);ta.focus();return}
    try{await api('POST','/specialista/domande/'+d.id+'/risposta',{testo});chiusa(li,'mod.dom.rispondi.ok')}catch(e){gestisciErrore(e,st)}}));
  rd.append(l,ta,nota,rr);li.appendChild(rd);

  /* rifiuto con motivo da lista fissa */
  const fd=el('details');fd.appendChild(el('summary',null,t('mod.dom.rifiuta.titolo')));
  const [fl,sel]=sceltaMotivo(n+'f','mod.dom.rifiuta.etichetta',MOTIVI,m=>t('mod.dom.motivo.'+m));
  const fr=el('div','row');
  fr.appendChild(bottone(t('mod.dom.rifiuta.invia'),'danger',async()=>{
    if(!sel.value){stato(st,t('mod.dom.rifiuta.vuoto'),true);sel.focus();return}
    try{await api('POST','/specialista/domande/'+d.id+'/rifiuta',{motivo:sel.value});chiusa(li,'mod.dom.rifiuta.ok')}catch(e){gestisciErrore(e,st)}}));
  fd.append(fl,sel,fr);li.appendChild(fd);

  li.appendChild(st);
  return li;
}
/* domanda risolta: esce dalla coda, il fuoco torna sul titolo con l'esito annunciato */
function chiusa(li,chiave){li.remove();stato(statoPagina,t(chiave));$('hDomande').focus();caricaDomande()}

/* ---------- Guide, articoli e notizie ---------- */
const aperteEl=$('bAperte'),deciseEl=$('bDecise');
$('bNuova').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  const argomento=$('bArgomento').value.trim();if(!argomento){stato(st,t('mod.bozze.argomento.vuoto'),true);$('bArgomento').focus();return}
  try{await api('POST','/specialista/bozze',{tipo:$('bTipo').value,argomento});e.target.reset();stato(st,t('mod.dom.bozza.pronta'));caricaBozze()}
  catch(err){gestisciErrore(err,st)}});

async function caricaBozze(){
  try{
    const {bozze,ia_ferma_risposte}=await api('GET','/specialista/bozze');
    $('bLavoro').hidden=false;
    $('bFerma').hidden=!ia_ferma_risposte;
    const aperte=bozze.filter(b=>b.stato==='da_rivedere'),decise=bozze.filter(b=>b.stato!=='da_rivedere');
    aperteEl.textContent='';deciseEl.textContent='';
    if(!aperte.length)aperteEl.appendChild(el('li','empty',t('mod.bozze.vuota')));
    aperte.forEach(b=>aperteEl.appendChild(voceBozza(b)));
    decise.forEach(b=>deciseEl.appendChild(voceDecisa(b)));
    $('hBozzeAperte').textContent=t('mod.bozze.da.rivedere',{n:aperte.length});
  }catch(e){if(e.codice!=='non_disponibile')gestisciErrore(e)}
}

function voceBozza(b){
  const li=el('li','voce R'),n='b'+b.id.slice(0,8),st=el('div','status');st.setAttribute('role','status');
  li.appendChild(el('h4',null,t('mod.bozze.voce',{tipo:t('mod.bozze.tipo.'+b.tipo),quando:ora(b.creata_il)})));
  li.appendChild(el('p','lead',t('mod.bozze.nota')));
  li.appendChild(el('p','meta',t('mod.dom.bozza.anteprima.contenuto',{riga:t('trasparenza.ia.firma',{firma:firma(io?.nome,io?.professione,io?.albo)})})));
  const lt=el('label',null,t('mod.bozze.campo.titolo')),ti=el('input');ti.id=lt.htmlFor=n+'t';ti.maxLength=200;ti.value=b.titolo||'';ti.style.width='100%';
  const lx=el('label',null,t('mod.bozze.campo.testo')),ta=el('textarea');ta.id=lx.htmlFor=n+'x';ta.maxLength=20000;ta.value=b.testo;ta.style.minHeight='240px';
  const corpo=()=>({titolo:ti.value.trim(),testo:ta.value.trim()});
  const r=el('div','row');
  const ok=bottone(t('mod.bozze.approva'),'primary',async()=>{
    const c=scelte();if(!c){stato(st,t('mod.bozze.controlli.vuoti'),true);return}
    try{await api('POST','/specialista/bozze/'+b.id+'/approva',{...corpo(),controlli:c});stato(statoPagina,t('mod.bozze.approvata'));$('hBozze').focus();caricaBozze()}catch(e){gestisciErrore(e,st)}});
  const [fs,scelte]=controlli(n,ok);
  r.appendChild(ok);
  r.appendChild(bottone(t('mod.dom.bozza.salva'),null,async()=>{
    try{await api('POST','/specialista/bozze/'+b.id,corpo());stato(st,t('mod.dom.bozza.salvata'))}catch(e){gestisciErrore(e,st)}}));
  const fd=el('details');fd.appendChild(el('summary',null,t('mod.dom.bozza.rifiuta')));
  const [fl,sel]=sceltaMotivo(n+'f','mod.bozze.rifiuta.etichetta',SPUNTE,m=>t('mod.bozze.spunta.'+m));
  const fr=el('div','row');
  fr.appendChild(bottone(t('mod.dom.bozza.rifiuta'),'danger',async()=>{
    if(!sel.value){stato(st,t('mod.dom.rifiuta.vuoto'),true);sel.focus();return}
    try{await api('POST','/specialista/bozze/'+b.id+'/rifiuta',{motivo:sel.value});stato(statoPagina,t('mod.bozze.rifiutata'));$('hBozze').focus();caricaBozze()}catch(e){gestisciErrore(e,st)}}));
  fd.append(fl,sel,fr);
  li.append(lt,ti,lx,ta,fs,r,fd,st);
  return li;
}

function voceDecisa(b){
  const li=el('li','voce'),st=el('div','status');st.setAttribute('role','status');
  li.appendChild(el('h4',null,b.titolo||t('mod.bozze.tipo.'+b.tipo)));
  li.appendChild(el('p','meta',b.stato==='approvata'
    ?t('mod.bozze.stato.approvata',{firma:t('piazza.bozze.firma',{nome:b.firma_nome,professione:professione(b.firma_professione)}),quando:ora(b.decisa_il)})
    :t('mod.bozze.stato.rifiutata',{quando:ora(b.decisa_il)})));
  if(b.stato==='approvata'){const r=el('div','row');
    r.appendChild(bottone(t('mod.bozze.esporta'),null,async()=>{
      try{const {file}=await api('GET','/specialista/bozze/'+b.id+'/esporta');
        const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)+'\n'],{type:'application/json'}));
        a.download=b.tipo+'-'+b.id.slice(0,8)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
      catch(e){gestisciErrore(e,st)}}));
    li.appendChild(r)}
  li.appendChild(st);
  return li;
}

LuTesti.pronto.then(avvia);
})();
