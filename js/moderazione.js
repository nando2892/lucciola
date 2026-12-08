/* Coda dei moderatori della Piazza (P9, LUC-8 §4): front-end delle rotte /api/moderazione di docs/piazza-api.md.
   Regole: testo dei messaggi solo con textContent; motivi solo da lista fissa (mai testo libero nel registro);
   i contenuti forti (Lista A) si aprono solo con un clic (LUC-8 §5.5); testi da testi/it.json (G8).
   v1.1 (LUC-29, LUC-31): ruolo Psicologo, "Prendo io" e allerte, discussioni chiuse e fissate, modalità protetta,
   codici di invito, liste del filtro dal pannello.
   LUC-196: avvisi dei P0 non presi e dei messaggi trattenuti dalla moderazione IA, controllati ogni 30 secondi;
   filtro "solo trattenuti"; sui trattenuti una persona decide: approva e pubblica, tieni nascosto, altre azioni. */
(()=>{
const {t}=LuTesti;
const API=(document.querySelector('meta[name="lu-api"]')?.content||'/api').replace(/\/$/,'');
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const bottone=(testo,cls,fn)=>{const b=el('button','btn'+(cls?' '+cls:''),testo);b.type='button';if(fn)b.addEventListener('click',fn);return b};

/* stessa lista di piazza/src/servizio.js MOTIVI_REGISTRO, senza i codici che usa solo il sistema */
const MOTIVI=['regola_1','regola_2','regola_3','regola_4','regola_5','regola_6','regola_7','regola_8',
  'rischio_p0','caso_delicato','account_di_minore','recidiva','spam_organizzato','toni_accesi','dati_da_togliere',
  'richiesta_psicologo','nome_non_adatto','verificato_ok'];
/* modelli M1-M4: il dato si sceglie da una lista fissa, così nel messaggio non finisce mai un nome */
const DATI_MODELLO={M1:['nome','scuola','citta','nascita','punteggi','contatto'],M2:['maestra','insegnante','istituto','professionista'],
  M3:['farmaci','terapie','integratori','diete'],M4:[]};

/* ruolo di chi è entrato: moderatore · admin · specialista (prima psicologo, LUC-197) */
let ruolo=null;
const staff=()=>ruolo==='moderatore'||ruolo==='admin';
const puoListe=()=>ruolo==='specialista'||ruolo==='admin';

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
const statoPagina=$('mStato');
const ora=iso=>iso?new Date(iso).toLocaleString(document.documentElement.lang||'it',{dateStyle:'short',timeStyle:'short'}):'';
const soloOra=iso=>iso?new Date(iso).toLocaleTimeString(document.documentElement.lang||'it',{hour:'2-digit',minute:'2-digit'}):'';

/* ---------- ingresso: link via email, poi secondo fattore ---------- */
function mostraPasso(passo){
  $('mAccesso').hidden=passo!=='accesso';$('mCodice').hidden=passo!=='codice';$('mLavoro').hidden=passo!=='lavoro';
  $('mEsci').hidden=passo==='accesso';
  const f={accesso:'mEmail',codice:'mOtp'}[passo];if(f)$(f).focus();
}
/* lo Psicologo vede solo coda e liste (le altre rotte gli rispondono 403); le candidature solo l'amministratore */
function preparaRuolo(){
  const nascoste=staff()?[]:['revisioni','registro','report','piazza'];
  if(ruolo!=='admin')nascoste.push('candidature');
  document.querySelectorAll('[data-scheda]').forEach(b=>{b.hidden=nascoste.includes(b.dataset.scheda)});
  $('mProvaAllerte').hidden=!staff();
  $('mInviti').hidden=ruolo!=='admin';
  /* Domande allo specialista e bozze IA (LUC-163, LUC-197): pagina a parte, solo per lo Specialista */
  $('mDomande').hidden=ruolo!=='specialista';
}
/* link dell'email al team: /moderazione/#candidatura=<id>. L'id si tiene da parte per un'ora, così vale anche
   dopo l'ingresso con il link via email (che si apre in un'altra scheda del browser). Solo l'id, nessun dato. */
const CHIAVE_CANDIDATURA='lu-mod-candidatura';
function candidaturaDalLink(){
  const m=/^#candidatura=([0-9a-f-]{36})$/i.exec(location.hash);
  try{
    if(m){localStorage.setItem(CHIAVE_CANDIDATURA,JSON.stringify({id:m[1].toLowerCase(),il:Date.now()}));return m[1].toLowerCase()}
    const s=JSON.parse(localStorage.getItem(CHIAVE_CANDIDATURA)||'null');
    if(s&&Date.now()-s.il<36e5)return s.id;
  }catch(e){if(m)return m[1].toLowerCase()}
  return null;
}
const dimenticaCandidatura=()=>{try{localStorage.removeItem(CHIAVE_CANDIDATURA)}catch(e){}};
function entraNelLavoro(){
  preparaRuolo();mostraPasso('lavoro');caricaAllerte();avviaAvvisi();
  const id=candidaturaDalLink();
  if(id&&ruolo==='admin'){candidaturaDaAprire=id;scheda('candidature',true);return}
  if(id){dimenticaCandidatura();stato(statoPagina,t('mod.candidature.soloadmin'),true)}
  scheda('coda');
}
async function avvia(){
  candidaturaDalLink();
  /* conferma di lettura arrivata dal link nell'email dell'allerta */
  if(location.hash==='#allerta-letta')stato(statoPagina,t('mod.allerte.letta'));
  else if(location.hash==='#allerta-non-valida')stato(statoPagina,t('mod.allerte.nonvalida'),true);
  let s;
  try{s=(await api('GET','/sessione')).genitore}
  catch(e){if(e.stato===401){mostraPasso('accesso');return}stato(statoPagina,testoErrore(e),true);return}
  if(!['moderatore','admin','specialista'].includes(s.ruolo)){mostraPasso('nessuno');stato(statoPagina,t('mod.solostaff'),true);$('mEsci').hidden=false;return}
  ruolo=s.ruolo;
  try{await api('GET','/moderazione/coda');entraNelLavoro()}
  catch(e){if(e.codice==='secondo_fattore')mostraPasso('codice');else stato(statoPagina,testoErrore(e),true)}
}
$('mAccesso').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  try{await api('POST','/accesso',{email:$('mEmail').value.trim()});stato(st,t('mod.accesso.inviato'))}
  catch(err){stato(st,testoErrore(err),true)}});
$('mCodice').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  try{await api('POST','/moderazione/secondo-fattore',{codice:$('mOtp').value.trim()});e.target.reset();
    if(!ruolo){try{ruolo=(await api('GET','/sessione')).genitore.ruolo}catch(x){}}
    entraNelLavoro()}
  catch(err){stato(st,testoErrore(err),true);$('mOtp').select()}});
$('mEsci').addEventListener('click',async()=>{try{await api('POST','/esci')}catch(e){}clearInterval(timerAvvisi);ruolo=null;stato(statoPagina,t('mod.uscito'));mostraPasso('accesso')});

/* ---------- allerte: ultima prova giornaliera e allerte non partite (§2 5f) ---------- */
async function caricaAllerte(){
  const avviso=$('mAllerteAvviso');
  try{
    const a=await api('GET','/moderazione/allerte');
    const p=a.prova;
    $('mAllerteUltima').textContent=p?t('mod.allerte.ultima',{quando:ora(p.creata_il),
      esito:t(p.confermata_il?'mod.allerte.esito.confermata':p.inviata_il?'mod.allerte.esito.partita':'mod.allerte.esito.nonpartita')}):t('mod.allerte.nessuna');
    const righe=[];
    if(a.non_partite.length)righe.push(t('mod.allerte.avviso',{n:a.non_partite.length}));
    if(a.prova_scaduta||(p&&!p.inviata_il))righe.push(t('mod.allerte.scaduta'));
    avviso.classList.toggle('alert',righe.length>0);avviso.textContent='';
    righe.forEach(r=>avviso.appendChild(el('p',null,r)));
  }catch(e){gestisciErrore(e,avviso)}
}
$('mProvaAllerte').addEventListener('click',async()=>{const st=$('mAllerteStato');
  try{await api('POST','/moderazione/allerte/prova');stato(st,t('mod.allerte.prova.ok'));caricaAllerte()}catch(e){gestisciErrore(e,st)}});

/* ---------- schede ---------- */
const SCHEDE={coda:['sCoda','hCoda',caricaCoda],revisioni:['sRevisioni','hRevisioni',caricaRevisioni],
  registro:['sRegistro','hRegistro',caricaRegistro],report:['sReport','hReport',()=>{}],
  piazza:['sPiazza','hPiazza',caricaPiazza],liste:['sListe','hListe',caricaListe],
  candidature:['sCandidature','hCandidature',caricaCandidature]};
function scheda(nome,fuoco){
  for(const [k,[sez]] of Object.entries(SCHEDE))$(sez).hidden=k!==nome;
  document.querySelectorAll('[data-scheda]').forEach(b=>{if(b.dataset.scheda===nome)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  SCHEDE[nome][2]();
  if(fuoco)$(SCHEDE[nome][1]).focus();
}
document.querySelector('nav.schede').addEventListener('click',e=>{const b=e.target.closest('[data-scheda]');if(b){stato(statoPagina,'');scheda(b.dataset.scheda,true)}});
/* se la sessione scade a metà lavoro si torna all'ingresso */
function gestisciErrore(e,box){
  if(e.codice==='non_autenticato'){mostraPasso('accesso');stato(statoPagina,t('mod.errore.non_autenticato'),true);return}
  if(e.codice==='secondo_fattore'){mostraPasso('codice');return}
  stato(box||statoPagina,testoErrore(e),true);
}

/* ---------- campi riusati: motivo e livello ---------- */
function campoSelect(id,etichetta,opzioni,{vuota}={}){
  const w=el('div'),l=el('label',null,etichetta),s=el('select');l.htmlFor=s.id=id;
  if(vuota){const o=el('option',null,vuota);o.value='';s.appendChild(o)}
  for(const [v,txt] of opzioni){const o=el('option',null,txt);o.value=v;s.appendChild(o)}
  w.append(l,s);return {w,s};
}
const campoMotivo=(id,pred)=>{const c=campoSelect(id,t('mod.campo.motivo'),MOTIVI.map(m=>[m,t('piazza.motivo.'+m)]),{vuota:t('mod.campo.scegli')});if(pred)c.s.value=pred;c.s.required=true;return c};
const campoLivello=id=>{const c=campoSelect(id,t('mod.campo.livello'),[0,1,2,3,4,5].map(n=>[String(n),t('mod.livello.'+n)]));c.s.value='2';return c};

/* ---------- avvisi (LUC-196): P0 che nessuno ha preso e messaggi trattenuti, ogni 30 secondi ---------- */
const titoloPagina=document.title;
let ultimiP0=-1,timerAvvisi=null;
async function caricaAvvisi(){
  try{
    const a=await api('GET','/moderazione/avvisi');
    $('mAvvisi').hidden=false;
    const n=a.p0.length;
    /* il riquadro con role="alert" cambia solo quando cambia il numero: niente annunci ripetuti ogni 30 secondi */
    if(n!==ultimiP0){ultimiP0=n;stato($('mAvvisiP0'),n?t('mod.avvisi.p0',{n}):'',n>0);document.title=(n?'('+n+' P0) ':'')+titoloPagina}
    $('mAvvisiTrattenuti').textContent=t('mod.avvisi.trattenuti',{n:a.trattenuti})+(a.ia_ferma?' '+t('mod.avvisi.iaferma',{n:a.ia_ferma}):'');
    $('mAvvisiIa').textContent=t('mod.avvisi.ia',{nome:a.moderazione_ia});
  }catch(e){}
}
function avviaAvvisi(){caricaAvvisi();clearInterval(timerAvvisi);timerAvvisi=setInterval(caricaAvvisi,30000)}
$('mVaiTrattenuti').addEventListener('click',()=>{$('mFiltroCoda').value='trattenuti';scheda('coda',true)});

/* ---------- coda ---------- */
const codaEl=$('mCoda');
/* trattenuti = messaggi non ancora pubblicati (IA, Lista A, nuovi account, modalità protetta) e tutti i P0 */
const trattenuto=v=>v.priorita==='P0'||v.messaggio?.stato==='in_revisione';
$('mFiltroCoda').addEventListener('change',()=>caricaCoda());
async function caricaCoda(){
  codaEl.setAttribute('aria-busy','true');codaEl.textContent='';
  try{
    let {coda}=await api('GET','/moderazione/coda');
    if($('mFiltroCoda').value==='trattenuti')coda=coda.filter(trattenuto);
    if(!coda.length)codaEl.appendChild(el('li','empty',t('mod.coda.vuota')));
    coda.forEach(v=>codaEl.appendChild(voce(v)));
    $('hCoda').textContent=t('mod.coda.titolo.n',{n:coda.length});
  }catch(e){gestisciErrore(e)}
  codaEl.setAttribute('aria-busy','false');
}
$('mAggiorna').addEventListener('click',()=>{stato(statoPagina,'');caricaCoda();caricaAllerte();caricaAvvisi()});

function testoMessaggio(box,m){
  box.textContent='';
  if(m.titolo)box.appendChild(el('h3',null,m.titolo));
  box.appendChild(el('div','txt',m.testo??t('mod.messaggio.vuoto')));
}
/* Feedback dei genitori (FB2) e domande allo specialista (LUC-163) della Lista A o B: non sono pubblici, quindi niente
   azioni sul messaggio. Si prende, si passa allo Psicologo, si chiude; la risposta va sempre in privato al genitore. */
function vocePrivata(v){
  const tipo=v.feedback_id?'feedback':'domanda',x=v[tipo],id=v.feedback_id||v.domanda_id,n='p'+id.slice(0,8);
  const li=el('li','voce '+v.priorita);
  const testa=el('h3');testa.append(el('span','prio',v.priorita),t('mod.prio.'+v.priorita));li.appendChild(testa);
  const meta=el('div','meta');
  meta.append(el('span',null,t('mod.coda.attesa',{minuti:v.minuti_trascorsi})),el('span',null,t('mod.coda.tipo.'+tipo)));
  if(x.autore)meta.appendChild(el('span',null,t('mod.coda.autore',{nome:x.autore.nome})));
  meta.appendChild(el('span',null,v.presa_da?t('mod.coda.presada',{nome:v.presa_da}):t('mod.coda.libera')));
  if(v.passata_psicologo)meta.appendChild(el('span',null,t('mod.coda.passata')));
  li.appendChild(meta);
  if(v.allerte&&v.allerte.length){
    const ua=el('ul','segn');ua.setAttribute('aria-label',t('mod.coda.allerte'));
    for(const a of v.allerte)ua.appendChild(el('li',null,t('mod.coda.allerta',{tipo:t('piazza.allerta.'+a.tipo),
      stato:a.confermata_il?t('mod.coda.allerta.letta',{quando:soloOra(a.confermata_il)}):a.inviata_il?t('mod.coda.allerta.inviata',{quando:soloOra(a.inviata_il)}):t('mod.coda.allerta.nonpartita')})));
    li.appendChild(ua);
  }
  const corpo=el('div');li.appendChild(corpo);
  if(x.contenuto_forte){
    const f=el('div','forte');f.appendChild(el('p',null,t('mod.forte.avviso')));
    f.appendChild(bottone(t('mod.forte.apri'),null,async()=>{
      try{const d=await api('GET','/moderazione/messaggi/'+id);testoMessaggio(corpo,d);corpo.querySelector('.txt').tabIndex=-1;corpo.querySelector('.txt').focus()}
      catch(e){gestisciErrore(e)}}));
    corpo.appendChild(f);
  }else testoMessaggio(corpo,x);
  li.appendChild(el('p','lead',t('mod.coda.privato')));
  const st=el('div','status');st.setAttribute('role','status');
  if(!staff()){
    if(x.autore)li.appendChild(scriviAlGenitore(x.autore,n,st));
    li.appendChild(st);
    return li;
  }
  const r=el('div','row');
  if(!v.presa_da)r.appendChild(bottone(t('mod.prendo'),'primary',async e=>{
    try{await api('POST','/moderazione/messaggi/'+id+'/prendi');e.target.remove();stato(st,t('mod.prendo.ok'))}catch(err){gestisciErrore(err,st)}}));
  if((v.priorita==='P0'||v.priorita==='D')&&!v.passata_psicologo)r.appendChild(bottone(t('mod.passa'),null,async e=>{
    try{await api('POST','/moderazione/messaggi/'+id+'/passa');e.target.remove();stato(st,t('mod.passa.ok'))}catch(err){gestisciErrore(err,st)}}));
  li.appendChild(r);
  const c=el('details');c.appendChild(el('summary',null,t('mod.chiudi.titolo')));
  const cm=campoMotivo(n+'cm','rischio_p0');
  const cr=el('div','row');
  const chiudi=esito=>async()=>{try{await api('POST','/moderazione/messaggi/'+id+'/chiudi',esito==='provvedimenti'?{esito,motivo:cm.s.value||'verificato_ok'}:{esito});
    li.remove();stato(statoPagina,t('mod.chiudi.ok'));$('hCoda').focus();caricaCoda()}catch(e){gestisciErrore(e,st)}};
  cr.append(bottone(t('mod.chiudi.provvedimenti'),'primary',chiudi('provvedimenti')),bottone(t('mod.chiudi.nessuna'),null,chiudi('nessuna_violazione')));
  c.append(cm.w,cr);li.appendChild(c);
  li.appendChild(st);
  return li;
}
function voce(v){
  if(!v.messaggio_id)return vocePrivata(v);
  const li=el('li','voce '+v.priorita),m=v.messaggio,id=v.messaggio_id,n='m'+id.slice(0,8);
  const radice=!m.discussione_id;
  const testa=el('h3');testa.append(el('span','prio',v.priorita),t('mod.prio.'+v.priorita));li.appendChild(testa);
  const meta=el('div','meta');
  meta.append(el('span',null,t('mod.coda.attesa',{minuti:v.minuti_trascorsi})),el('span',null,t('mod.stato.'+m.stato)));
  if(m.argomento)meta.appendChild(el('span',null,t('piazza.argomento.'+m.argomento)));
  if(m.autore)meta.appendChild(el('span',null,t('mod.coda.autore',{nome:m.autore.nome})+(m.autore.stato!=='attivo'?' · '+t('mod.account.'+m.autore.stato):'')));
  if(m.discussione_id)meta.appendChild(el('span',null,t('mod.coda.risposta')));
  if(m.chiusa)meta.appendChild(el('span',null,t('mod.discussione.chiusa')));
  if(m.fissata)meta.appendChild(el('span',null,t('mod.discussione.fissata')));
  meta.appendChild(el('span',null,v.presa_da?t('mod.coda.presada',{nome:v.presa_da}):t('mod.coda.libera')));
  if(v.passata_psicologo)meta.appendChild(el('span',null,t('mod.coda.passata')));
  li.appendChild(meta);

  /* allerte partite per questo messaggio (reperibile, secondo di turno, responsabile) e conferma di lettura */
  if(v.allerte&&v.allerte.length){
    const ua=el('ul','segn');ua.setAttribute('aria-label',t('mod.coda.allerte'));
    for(const a of v.allerte)ua.appendChild(el('li',null,t('mod.coda.allerta',{tipo:t('piazza.allerta.'+a.tipo),
      stato:a.confermata_il?t('mod.coda.allerta.letta',{quando:soloOra(a.confermata_il)}):a.inviata_il?t('mod.coda.allerta.inviata',{quando:soloOra(a.inviata_il)}):t('mod.coda.allerta.nonpartita')})));
    li.appendChild(ua);
  }

  /* testo, o riquadro chiuso per i contenuti forti */
  const corpo=el('div');li.appendChild(corpo);
  let modTesto,modTitolo;
  if(m.contenuto_forte){
    const f=el('div','forte');f.appendChild(el('p',null,t('mod.forte.avviso')));
    f.appendChild(bottone(t('mod.forte.apri'),null,async()=>{
      try{const x=await api('GET','/moderazione/messaggi/'+id);testoMessaggio(corpo,x);corpo.querySelector('.txt').tabIndex=-1;corpo.querySelector('.txt').focus();if(modTesto)modTesto.value=x.testo||'';if(modTitolo)modTitolo.value=x.titolo||''}
      catch(e){gestisciErrore(e)}}));
    corpo.appendChild(f);
  }else if(m.stato==='cancellato')corpo.appendChild(el('p','empty',t('mod.messaggio.cancellato')));
  else testoMessaggio(corpo,m);

  /* segnalazioni */
  const ul=el('ul','segn');
  for(const s of v.segnalazioni){
    const txt=s.origine==='genitore'?t('mod.segnalazione.genitore',{motivo:t('piazza.segnala.'+s.motivo),chi:s.segnalante||'—'})
      :t('mod.origine.'+s.origine)+(s.motivo_ia?' · '+t('mod.ia.motivo.'+s.motivo_ia):'');
    const r=el('li',null,txt+' · '+ora(s.creata_il));
    if(s.nota){r.appendChild(el('br'));r.appendChild(el('span',null,t('mod.segnalazione.nota')+' '));r.appendChild(el('q',null,s.nota))}
    ul.appendChild(r);
  }
  li.appendChild(ul);

  const st=el('div','status');st.setAttribute('role','status');

  /* lo Psicologo: scrive al genitore e chiede la chiusura della discussione; non modera */
  if(!staff()){
    const r=el('div','row');
    if(m.stato!=='cancellato'||radice)r.appendChild(bottone(t('mod.psi.chiusura'),null,async()=>{
      try{await api('POST','/moderazione/discussioni/'+(radice?id:m.discussione_id)+'/richiedi-chiusura');stato(st,t('mod.psi.chiusura.ok'))}catch(e){gestisciErrore(e,st)}}));
    li.appendChild(r);
    if(m.autore&&!m.autore.etichetta)li.appendChild(scriviAlGenitore(m.autore,n,st));
    li.appendChild(st);
    return li;
  }

  const azioniRiga=el('div','row');
  if(!v.presa_da)azioniRiga.appendChild(bottone(t('mod.prendo'),'primary',async e=>{
    try{await api('POST','/moderazione/messaggi/'+id+'/prendi');e.target.remove();stato(st,t('mod.prendo.ok'))}catch(err){gestisciErrore(err,st)}}));
  if((v.priorita==='P0'||v.priorita==='D')&&!v.passata_psicologo)azioniRiga.appendChild(bottone(t('mod.passa'),null,async e=>{
    try{await api('POST','/moderazione/messaggi/'+id+'/passa');e.target.remove();stato(st,t('mod.passa.ok'))}catch(err){gestisciErrore(err,st)}}));
  li.appendChild(azioniRiga);

  /* decisione sul messaggio */
  if(m.stato!=='cancellato'){
    const d=el('details'),sm=el('summary',null,t('mod.decidi.titolo'));d.appendChild(sm);
    const mot=campoMotivo(n+'mot',v.priorita==='P0'?'rischio_p0':v.priorita==='D'?'caso_delicato':''),liv=campoLivello(n+'liv');
    d.append(mot.w,liv.w);
    const agisci=azione=>async()=>{
      if(!mot.s.value){stato(st,t('mod.campo.scegli.errore'),true);mot.s.focus();return}
      const corpo={azione,motivo:mot.s.value,livello:Number(liv.s.value)};
      if(azione==='modifica'){corpo.testo=modTesto.value.trim();if(modTitolo)corpo.titolo=modTitolo.value.trim();corpo.pubblica=pub.checked}
      try{await api('POST','/moderazione/messaggi/'+id+'/azione',corpo);stato(st,t('mod.esito.'+azione))}catch(e){gestisciErrore(e,st)}};
    const r=el('div','row');
    /* trattenuto: una persona decide "Approva e pubblica" o "Tieni nascosto" (LUC-196) */
    if(m.stato==='in_revisione')r.appendChild(bottone(t('mod.azione.approva'),null,agisci('approva')));
    if(m.stato!=='nascosto')r.appendChild(bottone(t(m.stato==='in_revisione'?'mod.azione.tieni_nascosto':'mod.azione.nascondi'),'danger',agisci('nascondi')));
    if(m.stato==='nascosto')r.appendChild(bottone(t('mod.azione.ripristina'),null,agisci('ripristina')));
    d.appendChild(r);
    /* modifica con nota "modificato dal moderatore" */
    const fs=el('fieldset');fs.appendChild(el('legend',null,t('mod.modifica.titolo')));
    if(radice){const l=el('label',null,t('mod.modifica.campo.titolo'));modTitolo=el('input');modTitolo.id=l.htmlFor=n+'tit';modTitolo.maxLength=120;modTitolo.value=m.titolo||'';fs.append(l,modTitolo)}
    const l=el('label',null,t('mod.modifica.campo.testo'));modTesto=el('textarea');modTesto.id=l.htmlFor=n+'txt';modTesto.maxLength=5000;modTesto.value=m.testo||'';
    const pl=el('label');const pub=el('input');pub.type='checkbox';pub.checked=m.stato==='in_revisione';pl.append(pub,' '+t('mod.modifica.pubblica'));
    fs.append(l,modTesto,pl,el('div','row'));fs.lastChild.appendChild(bottone(t('mod.modifica.salva'),null,agisci('modifica')));
    d.appendChild(fs);
    li.appendChild(d);
  }

  /* discussione intera: chiudere (si legge, non si risponde) e fissare in alto (§2 5b) */
  if(radice&&m.stato!=='cancellato')li.appendChild(azioniDiscussione(id,m,n,st));

  /* chiusura della segnalazione: chi ha segnalato riceve l'esito generico */
  const c=el('details');c.appendChild(el('summary',null,t('mod.chiudi.titolo')));
  const cm=campoMotivo(n+'cmot','verificato_ok');c.appendChild(cm.w);
  const cr=el('div','row');
  const chiudi=esito=>async()=>{try{await api('POST','/moderazione/messaggi/'+id+'/chiudi',esito==='provvedimenti'?{esito,motivo:cm.s.value||'verificato_ok'}:{esito});
    li.remove();stato(statoPagina,t('mod.chiudi.ok'));$('hCoda').focus();caricaCoda()}catch(e){gestisciErrore(e,st)}};
  cr.append(bottone(t('mod.chiudi.provvedimenti'),'primary',chiudi('provvedimenti')),bottone(t('mod.chiudi.nessuna'),null,chiudi('nessuna_violazione')));
  c.appendChild(cr);li.appendChild(c);

  /* i messaggi del team (con etichetta) non hanno azioni sull'account */
  if(m.autore&&!m.autore.etichetta)li.appendChild(azioniAccount(m.autore,n,st));
  li.appendChild(st);
  return li;
}

function azioniDiscussione(id,m,n,st){
  const d=el('details');d.appendChild(el('summary',null,t('mod.discussione.titolo')));
  const mot=campoMotivo(n+'dmot',m.chiusa?'':'toni_accesi');d.appendChild(mot.w);
  const r=el('div','row');
  let chiusa=!!m.chiusa,fissata=!!m.fissata;
  const bc=bottone('',null,async()=>{
    if(!chiusa&&!mot.s.value){stato(st,t('mod.campo.scegli.errore'),true);mot.s.focus();return}
    const corpo={chiusa:!chiusa};if(mot.s.value)corpo.motivo=mot.s.value;
    try{await api('POST','/moderazione/discussioni/'+id+'/chiusura',corpo);chiusa=!chiusa;aggiorna();stato(st,t(chiusa?'mod.discussione.ok.chiusa':'mod.discussione.ok.riaperta'))}catch(e){gestisciErrore(e,st)}});
  const bf=bottone('',null,async()=>{
    try{await api('POST','/moderazione/discussioni/'+id+'/fissa',{fissata:!fissata});fissata=!fissata;aggiorna();stato(st,t(fissata?'mod.discussione.ok.fissata':'mod.discussione.ok.sganciata'))}catch(e){gestisciErrore(e,st)}});
  const aggiorna=()=>{bc.textContent=t(chiusa?'mod.discussione.riapri':'mod.discussione.chiudi');bf.textContent=t(fissata?'mod.discussione.sgancia':'mod.discussione.fissa');bf.hidden=m.stato!=='pubblicato'&&!fissata};
  aggiorna();r.append(bc,bf);d.appendChild(r);
  return d;
}

/* ---------- lo Psicologo scrive al genitore (canale team → genitore, §2 Psicologo 1) ---------- */
function scriviAlGenitore(a,n,st){
  const d=el('details');d.appendChild(el('summary',null,t('mod.psi.scrivi.titolo')));
  const l=el('label',null,t('mod.psi.scrivi.etichetta')),ta=el('textarea');ta.id=l.htmlFor=n+'psi';ta.maxLength=2000;
  const nota=el('p','lead',t('mod.psi.scrivi.nota'));nota.id=n+'psinota';ta.setAttribute('aria-describedby',nota.id);
  const r=el('div','row');
  r.appendChild(bottone(t('mod.psi.scrivi.invia'),'primary',async()=>{
    const testo=ta.value.trim();if(!testo){stato(st,t('mod.psi.scrivi.vuoto'),true);ta.focus();return}
    try{await api('POST','/moderazione/account/'+a.id+'/scrivi',{testo});ta.value='';stato(st,t('mod.psi.scrivi.ok'))}catch(e){gestisciErrore(e,st)}}));
  d.append(l,ta,nota,r);
  return d;
}

/* ---------- azioni sull'account dell'autore ---------- */
function azioniAccount(a,n,st){
  const d=el('details');d.appendChild(el('summary',null,t('mod.account.titolo',{nome:a.nome})));
  const percorso='/moderazione/account/'+a.id;
  /* messaggio privato da modello */
  const fs=el('fieldset');fs.appendChild(el('legend',null,t('mod.privato.titolo')));
  const mod=campoSelect(n+'mod',t('mod.privato.modello'),Object.keys(DATI_MODELLO).map(k=>[k,t('mod.privato.'+k)]));
  const dato=campoSelect(n+'dato',t('mod.privato.dato'),[]);
  const riempi=()=>{dato.s.textContent='';const lista=DATI_MODELLO[mod.s.value];dato.w.hidden=!lista.length;
    for(const x of lista){const o=el('option',null,t('piazza.modello.dato.'+x));o.value=x;dato.s.appendChild(o)}};
  mod.s.addEventListener('change',riempi);riempi();
  const pm=campoMotivo(n+'pmot');
  const anteprima=el('div','txt');anteprima.hidden=true;
  fs.append(mod.w,dato.w,pm.w,el('div','row'),anteprima);
  fs.querySelector('.row').appendChild(bottone(t('mod.privato.invia'),null,async()=>{
    if(!pm.s.value){stato(st,t('mod.campo.scegli.errore'),true);pm.s.focus();return}
    const corpo={modello:mod.s.value,motivo:pm.s.value};if(DATI_MODELLO[mod.s.value].length)corpo.dato=dato.s.value;
    try{const r=await api('POST',percorso+'/messaggio',corpo);anteprima.textContent=r.testo;anteprima.hidden=false;stato(st,t('mod.privato.ok'))}catch(e){gestisciErrore(e,st)}}));
  d.appendChild(fs);
  /* sospensione, esclusione, riattivazione */
  const fs2=el('fieldset');fs2.appendChild(el('legend',null,t('mod.provvedimento.titolo')));
  const am=campoMotivo(n+'amot');
  const gl=el('label',null,t('mod.sospendi.giorni')),gi=el('input');gi.type='number';gi.min=1;gi.max=30;gi.value=7;gi.id=gl.htmlFor=n+'gg';
  fs2.append(am.w,gl,gi);
  const r=el('div','row');
  const serveMotivo=(sel=am.s)=>{if(sel.value)return true;stato(st,t('mod.campo.scegli.errore'),true);sel.focus();return false};
  if(a.stato!=='escluso')r.appendChild(bottone(t('mod.sospendi'),'danger',async()=>{if(!serveMotivo())return;
    try{await api('POST',percorso+'/sospendi',{motivo:am.s.value,giorni:Number(gi.value)});stato(st,t('mod.sospendi.ok'))}catch(e){gestisciErrore(e,st)}}));
  if(a.stato!=='escluso')r.appendChild(bottone(t('mod.escludi'),'danger',async()=>{if(!serveMotivo()||!confirm(t('mod.escludi.conferma',{nome:a.nome})))return;
    try{await api('POST',percorso+'/escludi',{motivo:am.s.value});stato(st,t('mod.escludi.ok'))}catch(e){gestisciErrore(e,st)}}));
  if(a.stato!=='attivo')r.appendChild(bottone(t('mod.riattiva'),null,async()=>{
    try{await api('POST',percorso+'/riattiva',am.s.value?{motivo:am.s.value}:{});stato(st,t('mod.riattiva.ok'))}catch(e){gestisciErrore(e,st)}}));
  fs2.appendChild(r);d.appendChild(fs2);
  /* spam e nome visibile (§2 5c, regolamento §4.2) */
  const fs3=el('fieldset');fs3.appendChild(el('legend',null,t('mod.altre.titolo')));
  const xm=campoMotivo(n+'xmot');fs3.appendChild(xm.w);
  const r3=el('div','row');
  r3.append(
    bottone(t('mod.nascondi.tutti'),'danger',async()=>{if(!serveMotivo(xm.s)||!confirm(t('mod.nascondi.tutti.conferma',{nome:a.nome})))return;
      try{const x=await api('POST',percorso+'/nascondi-tutti',{motivo:xm.s.value});stato(st,t('mod.nascondi.tutti.ok',{n:x.nascosti}))}catch(e){gestisciErrore(e,st)}}),
    bottone(t('mod.nome.cambia'),null,async()=>{if(!serveMotivo(xm.s))return;
      try{const x=await api('POST',percorso+'/nome',{motivo:xm.s.value});stato(st,t('mod.nome.ok',{nome:x.nome}))}catch(e){gestisciErrore(e,st)}}));
  fs3.appendChild(r3);d.appendChild(fs3);
  return d;
}

/* ---------- revisioni ---------- */
async function caricaRevisioni(){
  const ul=$('mRevisioni');ul.textContent='';
  try{
    const {revisioni}=await api('GET','/moderazione/revisioni');
    if(!revisioni.length)ul.appendChild(el('li','empty',t('mod.revisioni.vuota')));
    for(const r of revisioni){
      const li=el('li','voce'),st=el('div','status');st.setAttribute('role','status');
      li.appendChild(el('h3',null,t('mod.azione.nome.'+r.azione)+' · '+t('piazza.motivo.'+r.motivo)));
      li.appendChild(el('div','meta',t('mod.revisioni.meta',{livello:r.livello??'—',chi:r.deciso_da_nome||'—',quando:ora(r.quando),chiesta:ora(r.revisione_chiesta_il)})));
      const row=el('div','row');
      const decidi=esito=>async()=>{try{await api('POST','/moderazione/revisioni/'+r.id,{esito});li.remove();stato(statoPagina,t('mod.revisioni.ok.'+esito));$('hRevisioni').focus()}catch(e){gestisciErrore(e,st)}};
      row.append(bottone(t('mod.revisioni.conferma'),null,decidi('confermato')),bottone(t('mod.revisioni.annulla'),'primary',decidi('annullato')));
      li.append(row,st);ul.appendChild(li);
    }
  }catch(e){gestisciErrore(e)}
}

/* ---------- registro ---------- */
async function caricaRegistro(){
  const tb=$('mRegistro');tb.textContent='';
  try{
    const {registro}=await api('GET','/moderazione/registro');
    if(!registro.length){const tr=el('tr'),td=el('td','empty',t('mod.registro.vuoto'));td.colSpan=6;tr.appendChild(td);tb.appendChild(tr)}
    for(const r of registro){
      const tr=el('tr');
      const rev=r.revisione_esito?t('mod.revisioni.esito.'+r.revisione_esito,{chi:r.revisione_decisa_da||'—'}):r.revisione_chiesta_il?t('mod.revisioni.inattesa'):'';
      for(const c of [ora(r.quando),t('mod.azione.nome.'+r.azione),t('piazza.motivo.'+r.motivo),r.livello??'',r.automatico?t('mod.registro.automatico'):(r.deciso_da||'—'),rev])tr.appendChild(el('td',null,String(c)));
      tb.appendChild(tr);
    }
  }catch(e){gestisciErrore(e)}
}

/* ---------- report mensile: solo numeri ---------- */
{const d=new Date();$('mMese').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
$('mReportForm').addEventListener('submit',async e=>{e.preventDefault();const box=$('mReport');box.textContent='';
  try{
    const r=await api('GET','/moderazione/report?mese='+encodeURIComponent($('mMese').value));
    const tabella=(titolo,righe)=>{const s=el('div','scroll');const tb=el('table'),cap=el('caption','lead',titolo);cap.style.textAlign='left';tb.appendChild(cap);
      if(!righe.length){const tr=el('tr');tr.appendChild(el('td','empty',t('mod.report.nessuno')));tb.appendChild(tr)}
      for(const [k,v] of righe){const tr=el('tr'),th=el('th',null,k);th.scope='row';tr.append(th,el('td',null,String(v)));tb.appendChild(tr)}
      s.appendChild(tb);return s};
    const col=r.colloqui||{ricevuti:0,con_risposta:0,minuti_medi_risposta:null};
    const dom=r.domande||{ricevute:0,con_risposta:0,ore_medie_risposta:null,in_ritardo:0,in_ritardo_delicate:0,ore_medie_ritardo:null};
    const ore=n=>n==null?'—':t('mod.report.ore',{n});
    box.append(
      tabella(t('mod.report.totali'),[[t('mod.report.p0'),r.casi_p0],[t('mod.report.delicati'),r.casi_delicati],[t('mod.report.nuovi'),r.nuovi_account],
        [t('mod.report.p0nonpresi'),r.p0_non_presi_30_minuti??0],[t('mod.report.protetta'),r.modalita_protetta_attivata??0]]),
      tabella(t('mod.report.priorita'),r.segnalazioni_per_priorita.map(x=>[x.priorita,x.numero])),
      tabella(t('mod.report.origine'),r.segnalazioni_per_origine.map(x=>[t('mod.origine.'+x.origine),x.numero])),
      tabella(t('mod.report.motivo'),r.segnalazioni_per_motivo.map(x=>[t('piazza.segnala.'+x.motivo),x.numero])),
      tabella(t('mod.report.tempi'),r.minuti_medi_presa_in_carico.map(x=>[x.priorita,t('mod.report.minuti',{n:x.minuti})])),
      tabella(t('mod.report.azioni'),r.azioni.map(x=>[t('mod.azione.nome.'+x.azione),x.numero])),
      tabella(t('mod.report.colloqui'),[[t('mod.report.colloqui.ricevuti'),col.ricevuti],[t('mod.report.colloqui.risposta'),col.con_risposta],
        [t('mod.report.colloqui.minuti'),col.minuti_medi_risposta==null?'—':t('mod.report.minuti',{n:col.minuti_medi_risposta})]]),
      tabella(t('mod.report.domande'),[[t('mod.report.domande.ricevute'),dom.ricevute],[t('mod.report.domande.risposta'),dom.con_risposta],
        [t('mod.report.domande.tempo'),ore(dom.ore_medie_risposta)],[t('mod.report.domande.ritardo'),dom.in_ritardo],
        [t('mod.report.domande.ritardo.delicate'),dom.in_ritardo_delicate],[t('mod.report.domande.ritardo.ore'),ore(dom.ore_medie_ritardo)]]));
  }catch(err){gestisciErrore(err)}});

/* ---------- stato della Piazza: modalità protetta e sola lettura (§2 5d), inviti (§2 5e) ---------- */
const lettoreBox=()=>{$('mLettoreBox').hidden=$('mModalita').value==='normale'};
$('mModalita').addEventListener('change',lettoreBox);
async function caricaPiazza(){
  try{
    const p=await api('GET','/moderazione/piazza');
    $('mModalitaAttuale').textContent=t('mod.modalita.attuale',{modalita:t('mod.modalita.'+p.modalita)});
    $('mModalita').value=p.modalita;
    const sel=$('mLettore');sel.textContent='';
    for(const s of p.staff){const o=el('option',null,s.nome);o.value=s.id;sel.appendChild(o)}
    lettoreBox();
    if(ruolo==='admin')caricaInviti();
  }catch(e){gestisciErrore(e)}
}
$('mModalitaForm').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  const modalita=$('mModalita').value,corpo={modalita};if(modalita!=='normale'&&$('mLettore').value)corpo.lettore=$('mLettore').value;
  try{const p=await api('POST','/moderazione/modalita',corpo);
    $('mModalitaAttuale').textContent=t('mod.modalita.attuale',{modalita:t('mod.modalita.'+p.modalita)});stato(st,t('mod.modalita.ok'))}
  catch(err){gestisciErrore(err,st)}});
async function caricaInviti(){
  const tb=$('mInvitiLista');tb.textContent='';
  try{
    const r=await api('GET','/moderazione/inviti');
    $('mSoloInvito').checked=r.solo_invito;
    if(!r.inviti.length){const tr=el('tr'),td=el('td','empty',t('mod.inviti.vuoto'));td.colSpan=4;tr.appendChild(td);tb.appendChild(tr)}
    for(const i of r.inviti){const tr=el('tr');
      for(const c of [ora(i.creato_il),t('mod.inviti.usati',{usi:i.usi,max:i.usi_max}),ora(i.scade_il),i.creato_da||'—'])tr.appendChild(el('td',null,String(c)));
      tb.appendChild(tr)}
  }catch(e){gestisciErrore(e,$('mInvitiStato'))}
}
$('mSoloInvitoForm').addEventListener('submit',async e=>{e.preventDefault();
  try{const r=await api('POST','/moderazione/iscrizioni',{solo_invito:$('mSoloInvito').checked});stato($('mInvitiStato'),t('mod.inviti.solo.ok.'+r.solo_invito))}
  catch(err){gestisciErrore(err,$('mInvitiStato'))}});
$('mInvitoForm').addEventListener('submit',async e=>{e.preventDefault();const out=$('mCodiceInvito');
  try{const r=await api('POST','/moderazione/inviti',{usi:Number($('mUsi').value),giorni:Number($('mGiorni').value)});
    /* il codice si vede solo adesso: nel database resta l'hash */
    out.textContent=t('mod.inviti.codice',{codice:r.codice});out.hidden=false;out.tabIndex=-1;out.focus();caricaInviti()}
  catch(err){out.hidden=true;gestisciErrore(err,$('mInvitiStato'))}});

/* ---------- liste del filtro: le cambiano lo Psicologo o un amministratore, senza nuovo rilascio ---------- */
async function caricaListe(){
  const f=$('mListeForm'),st=f.querySelector('.status');
  const modifica=puoListe();
  $('mListaA').readOnly=$('mListaB').readOnly=!modifica;$('mListeSalva').hidden=!modifica;
  stato(st,modifica?'':t('mod.liste.sololettura'));
  try{const l=await api('GET','/moderazione/liste');mostraListe(l)}catch(e){gestisciErrore(e,st)}
}
function mostraListe(l){
  $('mListeVersione').textContent=t('mod.liste.versione',{versione:l.versione});
  $('mListaA').value=l.lista_a.join('\n');$('mListaB').value=l.lista_b.join('\n');
}
$('mListeForm').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  const voci=id=>$(id).value.split('\n').map(x=>x.trim()).filter(Boolean);
  try{const l=await api('POST','/moderazione/liste',{lista_a:voci('mListaA'),lista_b:voci('mListaB')});mostraListe(l);stato(st,t('mod.liste.ok'))}
  catch(err){gestisciErrore(err,st)}});

/* ---------- candidature dei professionisti (roadmap §6.4 PR3, §6.3): solo l'amministratore ----------
   Nessuno compare nel sito prima della verifica fatta da una persona: Albo, identità, accordo firmato.
   I campi arrivano da un modulo pubblico: si mostrano solo con textContent, il messaggio libero compreso. */
let candidatureCache=[],candidaturaDaAprire=null;
const CONTROLLI=['verifica_albo','verifica_identita','accordo_firmato'];
const CHIUSE=['accettata','respinta','ritirata'];
const testoOCodice=(prefisso,v)=>LuTesti.ha(prefisso+v)?t(prefisso+v):v;
async function caricaCandidature(){
  const ul=$('mCandidature');ul.setAttribute('aria-busy','true');ul.textContent='';
  try{candidatureCache=(await api('GET','/moderazione/candidature')).candidature;mostraCandidature()}
  catch(e){gestisciErrore(e,$('mCandidatureStato'))}
  ul.setAttribute('aria-busy','false');
}
function mostraCandidature(){
  const ul=$('mCandidature'),tutte=$('mCandidatureChiuse').checked;ul.textContent='';
  const aperte=candidatureCache.filter(c=>!CHIUSE.includes(c.stato));
  $('hCandidature').textContent=t('mod.candidature.titolo.n',{n:aperte.length});
  /* la candidatura del link si vede anche se è già chiusa */
  const lista=candidatureCache.filter(c=>tutte||!CHIUSE.includes(c.stato)||c.id===candidaturaDaAprire);
  if(!lista.length)ul.appendChild(el('li','empty',t(tutte?'mod.candidature.vuota.tutte':'mod.candidature.vuota')));
  lista.forEach(c=>ul.appendChild(voceCandidatura(c)));
  if(candidaturaDaAprire){
    const li=document.getElementById('cand-'+candidaturaDaAprire);
    if(li){li.tabIndex=-1;li.scrollIntoView({block:'start'});li.focus()}
    else stato($('mCandidatureStato'),t('mod.candidature.nontrovata'),true);
    candidaturaDaAprire=null;dimenticaCandidatura();
  }
}
$('mCandidatureChiuse').addEventListener('change',mostraCandidature);
$('mCandidatureAggiorna').addEventListener('click',()=>{stato($('mCandidatureStato'),'');caricaCandidature()});

function voceCandidatura(c){
  const li=el('li','voce c-'+c.stato),n='c'+c.id.slice(0,8),chiusa=CHIUSE.includes(c.stato);
  li.id='cand-'+c.id;
  li.appendChild(el('h3',null,c.nome));
  const meta=el('div','meta');
  meta.append(el('span',null,t('mod.candidature.stato.'+c.stato)),el('span',null,t('mod.candidature.ricevuta',{quando:ora(c.ricevuta_il)})));
  if(c.chiusa_il)meta.appendChild(el('span',null,t('mod.candidature.chiusa',{quando:ora(c.chiusa_il)})));
  li.appendChild(meta);
  /* dati della candidatura: etichetta e valore, sempre come testo */
  const dl=el('dl','dati');
  const riga=(chiave,valore)=>{dl.append(el('dt',null,t(chiave)),el('dd',null,valore))};
  riga('mod.candidature.professione',testoOCodice('mod.candidature.professione.',c.professione));
  riga('mod.candidature.albo',c.albo);
  riga('mod.candidature.regione',testoOCodice('regione.',c.regione));
  riga('mod.candidature.email',c.email);
  riga('mod.candidature.versioni',t('mod.candidature.versioni.valore',{informativa:c.informativa_versione||'—',regole:c.regole_versione||'—'}));
  li.appendChild(dl);
  li.appendChild(el('p','lead',t('mod.candidature.messaggio')));
  li.appendChild(c.messaggio?el('div','txt',c.messaggio):el('p','empty',t('mod.candidature.messaggio.vuoto')));

  const st=el('div','status');st.setAttribute('role','status');
  /* lista di controllo di PR3 */
  const fs=el('fieldset','controllo');fs.appendChild(el('legend',null,t('mod.candidature.controllo')));
  const caselle={};
  for(const k of CONTROLLI){
    const l=el('label'),x=el('input');x.type='checkbox';x.id=n+k;x.checked=!!c[k];x.disabled=chiusa;
    l.htmlFor=x.id;l.append(x,el('span',null,t('mod.candidature.'+k)));fs.appendChild(l);caselle[k]=x;
  }
  li.appendChild(fs);
  const completa=()=>CONTROLLI.every(k=>caselle[k].checked);
  const invia=async(corpo,ok)=>{
    try{const r=await api('POST','/moderazione/candidature/'+c.id,corpo);
      Object.assign(c,r);const nuova=voceCandidatura(c);li.replaceWith(nuova);
      const s=nuova.querySelector('.status');stato(s,t(ok));nuova.tabIndex=-1;nuova.focus();
      $('hCandidature').textContent=t('mod.candidature.titolo.n',{n:candidatureCache.filter(x=>!CHIUSE.includes(x.stato)).length})}
    catch(e){gestisciErrore(e,st)}};
  const spunte=()=>Object.fromEntries(CONTROLLI.map(k=>[k,caselle[k].checked]));
  const r=el('div','row');
  if(!chiusa){
    r.appendChild(bottone(t('mod.candidature.salva'),null,()=>invia({...spunte(),...(c.stato==='nuova'?{stato:'in_verifica'}:{})},'mod.candidature.ok.salva')));
    r.appendChild(bottone(t('mod.candidature.accetta'),'primary',()=>{
      if(!completa()){stato(st,t('mod.errore.verifica_incompleta'),true);caselle[CONTROLLI.find(k=>!caselle[k].checked)].focus();return}
      invia({...spunte(),stato:'accettata'},'mod.candidature.ok.accettata')}));
    r.appendChild(bottone(t('mod.candidature.respingi'),'danger',()=>{
      if(!confirm(t('mod.candidature.respingi.conferma',{nome:c.nome})))return;
      invia({...spunte(),stato:'respinta'},'mod.candidature.ok.respinta')}));
    r.appendChild(bottone(t('mod.candidature.ritirata'),null,()=>invia({...spunte(),stato:'ritirata'},'mod.candidature.ok.ritirata')));
  }else r.appendChild(bottone(t('mod.candidature.riapri'),null,()=>invia({stato:'in_verifica'},'mod.candidature.ok.riaperta')));
  li.append(r,st);
  return li;
}

LuTesti.pronto.then(avvia);
})();
