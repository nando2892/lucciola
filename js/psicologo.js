/* Coda dello psicologo: Domande allo psicologo (LUC-159 §A, LUC-163). Front-end delle rotte /api/psicologo/* di docs/piazza-api.md.
   Regole: testo solo con textContent; lo psicologo non vede chi ha scritto; il rifiuto si motiva solo da lista fissa;
   le domande della Lista A non arrivano qui (via P0 dei moderatori); testi da testi/it.json (G8).
   L'accesso (link via email) si fa da moderazione/: stesso cookie, stessa origine. */
(()=>{
const {t}=LuTesti;
const API=(document.querySelector('meta[name="lu-api"]')?.content||'/api').replace(/\/$/,'');
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const bottone=(testo,cls,fn)=>{const b=el('button','btn'+(cls?' '+cls:''),testo);b.type='button';if(fn)b.addEventListener('click',fn);return b};
/* stessa lista di piazza/src/domande.js MOTIVI_RIFIUTO */
const MOTIVI=['fuori_ambito','serve_specialista','serve_urgenza','dati_identificativi','ripetuta'];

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

function mostraPasso(passo){
  $('dAccesso').hidden=passo!=='accesso';$('dCodice').hidden=passo!=='codice';$('dLavoro').hidden=passo!=='lavoro';
  if(passo==='codice')$('dOtp').focus();
}
function gestisciErrore(e,box){
  if(e.codice==='non_autenticato'){mostraPasso('accesso');stato(statoPagina,t('mod.errore.non_autenticato'),true);return}
  if(e.codice==='secondo_fattore'){mostraPasso('codice');return}
  if(e.codice==='non_disponibile'){mostraPasso('nessuno');stato(statoPagina,t('mod.dom.spente'),true);return}
  stato(box||statoPagina,testoErrore(e),true);
}

async function avvia(){
  let s;
  try{s=(await api('GET','/sessione')).genitore}
  catch(e){if(e.stato===401){mostraPasso('accesso');return}stato(statoPagina,testoErrore(e),true);return}
  if(s.ruolo!=='psicologo'){mostraPasso('nessuno');stato(statoPagina,t('mod.dom.solopsicologo'),true);return}
  carica();
}
$('dCodice').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  try{await api('POST','/moderazione/secondo-fattore',{codice:$('dOtp').value.trim()});e.target.reset();carica()}
  catch(err){stato(st,testoErrore(err),true);$('dOtp').select()}});
$('dAggiorna').addEventListener('click',()=>{stato(statoPagina,'');carica()});

const codaEl=$('dCoda');
async function carica(){
  codaEl.setAttribute('aria-busy','true');
  try{
    const {domande}=await api('GET','/psicologo/domande');
    mostraPasso('lavoro');codaEl.textContent='';
    if(!domande.length)codaEl.appendChild(el('li','empty',t('mod.dom.coda.vuota')));
    domande.forEach(d=>codaEl.appendChild(voce(d)));
    $('hDomande').textContent=t('mod.dom.coda.titolo.n',{n:domande.length});
  }catch(e){gestisciErrore(e)}
  codaEl.setAttribute('aria-busy','false');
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
  const st=el('div','status');st.setAttribute('role','status');

  const r=el('div','row');
  if(!d.presa_da)r.appendChild(bottone(t('mod.prendo'),null,async e=>{
    try{await api('POST','/psicologo/domande/'+d.id+'/prendi');e.target.remove();stato(st,t('mod.prendo.ok'))}catch(err){gestisciErrore(err,st)}}));
  li.appendChild(r);

  /* risposta scritta */
  const rd=el('details');rd.appendChild(el('summary',null,t('mod.dom.rispondi.titolo')));
  const l=el('label',null,t('mod.dom.rispondi.etichetta')),ta=el('textarea');ta.id=l.htmlFor=n+'r';ta.maxLength=4000;
  const nota=el('p','lead',t('mod.dom.rispondi.nota'));nota.id=n+'rnota';ta.setAttribute('aria-describedby',nota.id);
  const rr=el('div','row');
  rr.appendChild(bottone(t('mod.dom.rispondi.invia'),'primary',async()=>{
    const testo=ta.value.trim();if(!testo){stato(st,t('mod.dom.rispondi.vuoto'),true);ta.focus();return}
    try{await api('POST','/psicologo/domande/'+d.id+'/risposta',{testo});chiusa(li,'mod.dom.rispondi.ok')}catch(e){gestisciErrore(e,st)}}));
  rd.append(l,ta,nota,rr);li.appendChild(rd);

  /* rifiuto con motivo da lista fissa */
  const fd=el('details');fd.appendChild(el('summary',null,t('mod.dom.rifiuta.titolo')));
  const fl=el('label',null,t('mod.dom.rifiuta.etichetta')),sel=el('select');sel.id=fl.htmlFor=n+'f';sel.required=true;
  const vuota=el('option',null,t('mod.campo.scegli'));vuota.value='';sel.appendChild(vuota);
  for(const m of MOTIVI){const o=el('option',null,t('mod.dom.motivo.'+m));o.value=m;sel.appendChild(o)}
  const fr=el('div','row');
  fr.appendChild(bottone(t('mod.dom.rifiuta.invia'),'danger',async()=>{
    if(!sel.value){stato(st,t('mod.dom.rifiuta.vuoto'),true);sel.focus();return}
    try{await api('POST','/psicologo/domande/'+d.id+'/rifiuta',{motivo:sel.value});chiusa(li,'mod.dom.rifiuta.ok')}catch(e){gestisciErrore(e,st)}}));
  fd.append(fl,sel,fr);li.appendChild(fd);

  li.appendChild(st);
  return li;
}
/* domanda risolta: esce dalla coda, il fuoco torna sul titolo con l'esito annunciato */
function chiusa(li,chiave){li.remove();stato(statoPagina,t(chiave));$('hDomande').focus();carica()}

LuTesti.pronto.then(avvia);
})();
