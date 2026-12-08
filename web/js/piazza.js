/* Piazza dei genitori: front-end dell'API descritta in docs/piazza-api.md.
   Regole: testo dei messaggi solo con textContent; nessuna cache; testi da testi/it.json (G8). */
(()=>{
const {t,h}=LuTesti;
const API=(document.querySelector('meta[name="lu-api"]')?.content||'/api').replace(/\/$/,'');
const $=id=>document.getElementById(id);
/* nome della vista che ospita la Piazza: "genitori" nel sito, "piazza" nell'app genitori (<meta name="lu-piazza-vista">) */
const VISTA=document.querySelector('meta[name="lu-piazza-vista"]')?.content||'genitori',CASA='#'+VISTA;
/* app che chiede il link (<meta name="lu-piazza-app">): "genitori" nell'app installata, che riceve anche il codice di 6 cifre */
const APP=document.querySelector('meta[name="lu-piazza-app"]')?.content||null;
const linkInviato=(form,email)=>document.dispatchEvent(new CustomEvent('lu:link-inviato',{detail:{form,email}}));
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};

let sessione;          // undefined = non ancora chiesta · null = non iscritto · oggetto = genitore
let piazza={modalita:'normale',solo_invito:false};  // GET /piazza/stato: modalità protetta o sola lettura, prova chiusa
let filtro='';
let discussioneId=null;
let dopo=null;          // messaggio da mostrare dopo un cambio di pagina interno alla Piazza

/* ---------- chiamate ---------- */
class ErroreApi extends Error{constructor(stato,codice,motivo,dati){super(codice);this.stato=stato;this.codice=codice;this.motivo=motivo;this.dati=dati}}
async function api(metodo,percorso,corpo){
  let r;
  try{
    r=await fetch(API+percorso,{method:metodo,credentials:'same-origin',cache:'no-store',
      headers:corpo!==undefined||metodo!=='GET'?{'Content-Type':'application/json','X-Lucciola':'1'}:{},
      body:corpo!==undefined?JSON.stringify(corpo):undefined});
  }catch(e){throw new ErroreApi(0,'rete')}
  if(r.status===204)return null;
  let dati=null;try{dati=await r.json()}catch(e){}
  if(!r.ok)throw new ErroreApi(r.status,dati?.errore||(r.status===401?'non_autenticato':'generico'),typeof dati?.motivo==='string'?dati.motivo:null,Array.isArray(dati?.dati)?dati.dati:[]);
  return dati;
}
/* nome visibile che fa riconoscere qualcuno: la frase del regolamento §9.3 (ultima riga), che dice cosa fare */
const testoErrore=e=>e.codice==='nome_non_valido'&&e.motivo==='riconoscibile'?t('piazza.esito.blocca.nome'):LuTesti.ha('piazza.errore.'+e.codice)?t('piazza.errore.'+e.codice):t('piazza.errore.generico');
/* messaggio non uscito dopo il controllo automatico (LUC-196, regolamento §9.3): la frase dice cosa cambiare.
   Dati del bambino: frase diversa se ci sono solo telefono, email o link */
const MOTIVO_BLOCCO={insulti:'piazza.esito.blocca.parole',spam:'piazza.esito.blocca.pubblicita',dati_bambino:'piazza.esito.blocca.dati'};
const motivoBlocco=e=>e.motivo==='dati_bambino'&&e.dati?.length&&!e.dati.includes('nome')?'piazza.esito.blocca.contatti':MOTIVO_BLOCCO[e.motivo];

/* ---------- messaggi di stato ---------- */
function stato(box,testo,{allarme=false,html=false}={}){
  box.classList.toggle('alert',allarme);box.classList.remove('salvato');box.textContent='';
  if(!testo)return;
  const p=el('p');if(html)p.innerHTML=testo;else p.textContent=testo;box.appendChild(p);return box;
}
const statoPagina=$('pzStato');
/* va a un indirizzo della Piazza e poi mostra un messaggio di stato */
function vai(hash,msg){if(location.hash===hash){mostra(hash.split('/').slice(1));if(msg)stato(statoPagina,msg)}else{dopo=msg;location.hash=hash}}
function statoRete(e){
  stato(statoPagina,e.codice==='rete'||e.stato>=500?t('piazza.nonrisponde'):testoErrore(e),{allarme:true});
  if(e.codice==='rete'||e.stato>=500){const b=el('button','btn btn-ghost btn-small',t('comune.riprova'));b.type='button';
    b.addEventListener('click',()=>{sessione=undefined;mostra()});statoPagina.appendChild(b)}
}
/* riquadro di LUC-8 §5.2 punto 0: appare subito a chi ha scritto parole della Lista A (o un P0 dell'IA).
   Regolamento §9.1 e §9.5: niente rosso; prima il testo, poi i numeri come pulsanti che chiamano */
function riquadroRischio(box){
  box.classList.add('salvato');
  const p=el('div');p.innerHTML=h('piazza.rischio');box.appendChild(p);
  const tel=el('p','pz-tel');
  [['tel:112','comune.chiama112'],['tel:19696','comune.chiama19696'],['tel:114','comune.chiama114'],['tel:0223272327','reg.chiama.amico']]
    .forEach(([n,k])=>{const a=el('a','btn btn-ghost btn-small',t(k));a.href=n;tel.appendChild(a)});
  box.appendChild(tel);
  box.appendChild(el('p',null,t('piazza.esito.revisione.rischio')));
}
/* esito dopo l'invio (regolamento §9.2, 9.4-9.6): pubblicato, lo legge una persona, P0, IA ferma, modalità protetta */
const ESITO_TRATTENUTO={chiesto:'piazza.esito.chiedi',ia_ferma:'piazza.esito.iaferma'};
function esitoPubblicazione(box,esito){
  stato(box,'');
  /* P0: come FB2 dell'app genitori, il riquadro ha role="alert" e prende il focus, così lo screen reader legge subito i numeri (LUC-215) */
  if(esito.rischio){box.classList.add('salvato');const a=el('div');a.setAttribute('role','alert');a.tabIndex=-1;box.appendChild(a);riquadroRischio(a);a.focus();return}
  if(esito.stato!=='in_revisione'){stato(box,t('piazza.esito.pubblicato'));return}
  if(esito.revisione==='protetta')stato(box,t('piazza.esito.revisione.protetta'));
  else stato(box,h(ESITO_TRATTENUTO[esito.revisione]||'piazza.esito.trattenuto'),{html:true});
  box.classList.add('salvato');
}

/* ---------- controllo leggero prima dell'invio (LUC-8 §2.3) ---------- */
const sospetti=[
  /(?:\+?\d[\s.\-/]?){8,}/,                                   // telefono
  /[^\s@]+@[^\s@]+\.[a-z]{2,}/i,                               // email
  /(?:https?:\/\/|www\.)\S+|\b[\w-]+\.(?:it|com|net|org|eu)\b/i, // link
  /\b(?:scuola|maestr[ao]|istituto|plesso|prof(?:essor(?:e|essa))?)\s+[A-ZÀ-Ý][a-zà-ÿ']+/ // scuola/maestra + nome proprio
];
const sembraDato=s=>sospetti.some(r=>r.test(s));
/* se il testo sembra contenere un dato, chiede conferma una volta; torna true se si può inviare */
function controllaPrima(form,testi,box){
  if(form.dataset.confermato==='1'||!testi.some(sembraDato))return true;
  stato(box,t('piazza.avviso.dati'));
  const row=el('p');
  const togli=el('button','btn btn-ghost btn-small',t('piazza.avviso.togli'));togli.type='button';
  togli.addEventListener('click',()=>{stato(box,'');form.querySelector('textarea,input').focus()});
  const invia=el('button','btn btn-glow btn-small',t('piazza.avviso.invia'));invia.type='button';
  invia.addEventListener('click',()=>{form.dataset.confermato='1';form.requestSubmit()});
  row.append(togli,' ',invia);box.appendChild(row);togli.focus();
  return false;
}

/* ---------- formattazione ---------- */
const rtf=new Intl.RelativeTimeFormat(document.documentElement.lang||'it',{numeric:'auto'});
function quando(iso){
  const s=(new Date(iso)-Date.now())/1000,a=Math.abs(s);
  if(a<60)return t('piazza.adesso');
  for(const [u,n,fino] of [['minute',60,3600],['hour',3600,86400],['day',86400,604800],['week',604800,2592000]])
    if(a<fino)return rtf.format(Math.round(s/n),u);
  return new Date(iso).toLocaleDateString(document.documentElement.lang||'it',{day:'numeric',month:'long',year:'numeric'});
}
function meta(m,conArgomento){
  const d=el('div','meta');
  if(conArgomento&&m.argomento)d.appendChild(el('span','cat',t('piazza.argomento.'+m.argomento)));
  const chi=el('span',null,m.autore.nome+(m.autore.regione?' · '+t('piazza.regione.'+m.autore.regione):''));d.appendChild(chi);
  /* etichette del team (regolamento §1): Team Lucciola, Moderatore, Psicologo. L'account ufficiale ha già il nome giusto */
  const etichetta=m.autore.etichetta?t('piazza.etichetta.'+m.autore.etichetta):m.autore.team?t('piazza.team'):'';
  if(etichetta&&etichetta!==m.autore.nome)d.appendChild(el('span','badge',etichetta));
  const tm=el('time',null,quando(m.creato));tm.dateTime=m.creato;d.appendChild(tm);
  /* non ancora uscito: lo vede solo chi l'ha scritto (regolamento §9.1), con il perché aspetta */
  if(m.stato==='in_revisione')d.appendChild(el('span','badge wait',t({persona:'piazza.etichetta.solotu.persona',rischio:'piazza.etichetta.solotu.persona',
    ia_ferma:'piazza.etichetta.solotu.iaferma'}[m.trattenuto]||'piazza.etichetta.solotu')));
  if(m.modificato_da_moderatore)d.appendChild(el('span',null,t('piazza.modificato.moderatore')));
  else if(m.modificato)d.appendChild(el('span',null,t('piazza.modificato')));
  return d;
}

/* ---------- pannelli ---------- */
const pannelli={lista:$('pzLista'),discussione:$('pzDiscussione'),account:$('pzAccount')};
function pannello(nome){for(const k in pannelli)pannelli[k].hidden=k!==nome}
const delTeam=()=>!!sessione?.etichetta;
function lato(){
  /* il team scrive senza consenso art. 9 (non racconta di figli) e anche in sola lettura */
  const dentro=!!sessione,scrive=dentro&&(sessione.art9||delTeam())&&(piazza.modalita!=='sola_lettura'||delTeam());
  $('pzEntra').hidden=dentro||sottoVista==='iscrizione';
  $('pzIscrizione').hidden=dentro||sottoVista!=='iscrizione';
  $('pzInvitoBox').hidden=!piazza.solo_invito;$('pzInvito').required=piazza.solo_invito;
  $('pzChi').hidden=!dentro;
  $('pzNuova').hidden=!scrive;
  $('pzRispondi').hidden=!scrive;
  /* "Avvisi del Team" e firma "Team Lucciola": solo il team (la firma dopo il secondo fattore) */
  const avv=$('pzArgomento').querySelector('[value=avvisi]');avv.hidden=avv.disabled=!delTeam();
  for(const id of ['pzFirma','pzRFirma']){$(id).closest('label').hidden=!sessione?.firma_team;if(!sessione?.firma_team)$(id).checked=false}
  if(dentro){$('pzChiTesto').textContent=t(sessione.art9||delTeam()?'piazza.chi.testo':'piazza.chi.sololettura',{nome:sessione.nome})}
  /* modalità protetta e sola lettura (regolamento §8): avviso in testa con i numeri */
  const avviso=$('pzModalita');avviso.hidden=piazza.modalita==='normale';
  if(!avviso.hidden)stato(avviso,h(piazza.modalita==='protetta'?'piazza.modalita.protetta':'piazza.modalita.sola_lettura'),{allarme:true,html:true});
}

/* ---------- elenco ---------- */
const lista=$('pzDiscussioni');
async function caricaLista(){
  pannello('lista');lista.setAttribute('aria-busy','true');lista.textContent='';
  if(!sessione){lista.appendChild(el('li','empty',t('piazza.soloiscritti')));lista.setAttribute('aria-busy','false');return}
  try{
    const d=await api('GET','/piazza/discussioni'+(filtro?'?argomento='+encodeURIComponent(filtro):''));
    const tutte=[...(d.fissate||[]),...d.discussioni];
    if(!tutte.length)lista.appendChild(el('li','empty',t('piazza.vuota')));
    tutte.forEach(x=>{
      const li=el('li','thread'),a=el('a');a.href=CASA+'/d/'+encodeURIComponent(x.id);
      const sx=el('div');
      if(x.stato==='cancellato')sx.appendChild(el('h3','empty',t('piazza.cancellato.autore')));
      else{sx.append(el('h3',null,x.titolo),meta(x,true));
        /* discussioni fissate in alto e chiuse (§2 5b) */
        const m=sx.lastChild;if(x.fissata)m.prepend(el('span','badge',t('piazza.fissata')));if(x.chiusa)m.appendChild(el('span','badge wait',t('piazza.chiusa.breve')))}
      const rep=el('div','rep');rep.append(el('span',null,String(x.risposte)),el('small',null,t(x.risposte===1?'piazza.risposta.una':'piazza.risposte')));
      a.append(sx,rep);li.appendChild(a);lista.appendChild(li);
    });
  }catch(e){statoRete(e)}
  lista.setAttribute('aria-busy','false');
}
$('pzFiltri').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;filtro=b.dataset.cat;
  document.querySelectorAll('#pzFiltri button').forEach(x=>x.setAttribute('aria-pressed',x===b));caricaLista()});

/* ---------- una discussione ---------- */
function azioni(m,box){
  const acts=el('div','acts');
  if(m.mio){
    const mod=el('button','linkbtn',t('piazza.azione.modifica'));mod.type='button';mod.addEventListener('click',()=>modifica(m,box));
    const can=el('button','linkbtn',t('piazza.azione.cancella'));can.type='button';can.addEventListener('click',async()=>{
      if(!confirm(t('piazza.conferma.cancella')))return;
      try{await api('DELETE','/piazza/messaggi/'+encodeURIComponent(m.id));
        if(m.titolo!==undefined&&m.id===discussioneId)vai(CASA,t('piazza.esito.cancellato'));
        else{await apriDiscussione(discussioneId);stato(statoPagina,t('piazza.esito.cancellato'))}}
      catch(e){statoRete(e)}});
    acts.append(mod,can);
  }else{
    const seg=el('button','linkbtn',t('piazza.azione.segnala'));seg.type='button';seg.addEventListener('click',()=>segnala(m.id));
    acts.appendChild(seg);
  }
  return acts;
}
function messaggio(m,primo){
  const box=el('div','post'+(primo?' first':''));
  /* discussione cancellata che ha ancora risposte di altri: resta come segnaposto senza autore né testo */
  if(m.stato==='cancellato'){
    const p=el(primo?'h2':'p','empty',t('piazza.cancellato.autore'));
    if(primo){p.id='pzTitoloDiscussione';p.tabIndex=-1}
    box.appendChild(p);return box;
  }
  if(primo){const h2=el('h2',null,m.titolo);h2.id='pzTitoloDiscussione';h2.tabIndex=-1;box.appendChild(h2)}
  box.appendChild(meta(m,primo));
  if(m.cita){const q=el('blockquote','cita');q.append(el('span','who',t('piazza.cita',{nome:m.cita.autore||''})),el('span',null,m.cita.testo??t('piazza.cita.nascosto')));box.appendChild(q)}
  box.appendChild(el('div','txt',m.testo));
  /* P0: il riquadro con i numeri resta sotto il messaggio, così si ritrovano (§9.5). Nessun tempo promesso */
  if(m.trattenuto==='rischio')riquadroRischio(box.appendChild(el('div','status')));
  /* fermo da più di 24 ore: le scuse (§9.4, ultima riga) */
  else if(m.trattenuto&&Date.now()-new Date(m.modificato||m.creato)>864e5)box.appendChild(el('p','note',t('piazza.esito.trattenuto.24h')));
  box.appendChild(azioni(m,box));
  return box;
}
async function apriDiscussione(id){
  discussioneId=id;pannello('discussione');
  const post=$('pzPost'),risp=$('pzRisposte');post.textContent='';risp.textContent='';
  if(!sessione){post.appendChild(el('p','empty',t('piazza.soloiscritti')));return}
  try{
    const d=await api('GET','/piazza/discussioni/'+encodeURIComponent(id));
    /* discussione chiusa: si legge, non si risponde (il team può ancora scrivere la nota finale) */
    $('pzChiusa').hidden=!d.discussione.chiusa;lato();if(d.discussione.chiusa&&!delTeam())$('pzRispondi').hidden=true;
    post.appendChild(messaggio(d.discussione,true));
    if(!d.risposte.length)risp.appendChild(el('p','empty',t('piazza.nessunarisposta')));
    d.risposte.forEach(r=>risp.appendChild(messaggio(r,false)));
    $('pzTitoloDiscussione').focus({preventScroll:true});
  }catch(e){if(e.stato===404){post.appendChild(el('p','empty',t('piazza.errore.non_trovato')))}else statoRete(e)}
}
function modifica(m,box){
  const f=el('form');f.className='panel';f.style.marginTop='8px';
  const id='pzMod'+m.id;
  if(m.titolo!==undefined){const l=el('label',null,t('piazza.nuova.etichetta'));l.htmlFor=id+'t';const i=el('input');i.id=id+'t';i.required=true;i.maxLength=120;i.value=m.titolo;f.append(l,i)}
  const l=el('label',null,t('piazza.modifica.etichetta'));l.htmlFor=id;const ta=el('textarea');ta.id=id;ta.required=true;ta.maxLength=4000;ta.value=m.testo;
  const st=el('div','status');st.setAttribute('role','status');
  const ok=el('button','btn btn-glow btn-small',t('piazza.modifica.salva'));ok.type='submit';
  const no=el('button','btn btn-ghost btn-small',t('comune.annulla'));no.type='button';no.addEventListener('click',()=>f.remove());
  const row=el('p');row.append(ok,' ',no);
  f.append(l,ta,el('p','remind',t('piazza.promemoria')),st,row);box.appendChild(f);ta.focus();
  f.addEventListener('submit',async e=>{e.preventDefault();
    const corpo={testo:ta.value.trim()};if(m.titolo!==undefined)corpo.titolo=f.querySelector('input').value.trim();
    if(!controllaPrima(f,Object.values(corpo),st))return;
    ok.disabled=true;
    const percorso='/piazza/messaggi/'+encodeURIComponent(m.id);
    try{const es=await api('PATCH',percorso,corpo);await apriDiscussione(discussioneId);esitoPubblicazione(statoPagina,es)}
    catch(err){if(err.codice==='messaggio_bloccato')nonUscito(st,err,ta,async()=>{
        const es=await api('PATCH',percorso,{...corpo,chiedi_persona:true});await apriDiscussione(discussioneId);esitoPubblicazione(statoPagina,es)});
      else stato(st,testoErrore(err),{allarme:true});ok.disabled=false}});
}

/* ---------- segnalazione (LUC-8 §4.1) ---------- */
const dlg=$('pzSegnala'),dlgForm=dlg.querySelector('form'),dlgStato=dlg.querySelector('.status');
let segnalaId=null;
function segnala(id){segnalaId=id;dlgForm.reset();stato(dlgStato,'');dlg.showModal()}
dlgForm.addEventListener('submit',async e=>{
  if(e.submitter?.value!=='invia')return;          // "Annulla" chiude il dialogo
  e.preventDefault();
  const motivo=Number(new FormData(dlgForm).get('motivo'));
  if(!motivo){stato(dlgStato,t('piazza.segnala.scegli'),{allarme:true});return}
  try{
    await api('POST','/piazza/messaggi/'+encodeURIComponent(segnalaId)+'/segnalazioni',{motivo,nota:$('pzSegnalaNota').value.trim()});
    dlg.close();
    if(motivo===5){stato(statoPagina,h('piazza.segnala.grazie.5'),{allarme:true,html:true})}
    else stato(statoPagina,t('piazza.segnala.grazie'));
  }catch(err){stato(dlgStato,testoErrore(err),{allarme:true})}
});

/* ---------- pubblicazione ---------- */
/* non uscito (regolamento §9.3): niente rosso, il testo resta nel campo. Titolo, frase del motivo, cosa si può fare,
   poi [Cambia il messaggio] [Chiedi a una persona] e la nota sul controllo automatico.
   "Chiedi a una persona" lo rimanda con chiedi_persona:true: il messaggio resta salvato finché una persona lo legge */
/* dove sta il dato da togliere (§9.3): il backend dice solo che tipo di dato è, la posizione la cerca il telefono con le
   stesse regole del controllo prima dell'invio. Si mostra evidenziata (<mark>, non sottolineata: sembrerebbe un link) con l'etichetta "Parte da togliere"; "Cambia il
   messaggio" la seleziona nel campo. Il genitore la toglie da solo: niente viene riscritto */
function parteDaTogliere(err,testo){
  if(err.motivo!=='dati_bambino')return null;
  for(const r of sospetti){const m=r.exec(testo);if(m)return {inizio:m.index,fine:m.index+m[0].length,testo:m[0].trim()}}
  return null;
}
function nonUscito(st,err,campo,rimanda){
  stato(st,'');
  const tit=el('p');tit.appendChild(el('strong',null,t('piazza.esito.blocca.titolo')));st.appendChild(tit);
  const k=motivoBlocco(err);if(k)st.appendChild(el('p',null,t(k)));
  const parte=parteDaTogliere(err,campo.value);
  if(parte){const p=el('p');p.append(t('piazza.esito.blocca.parte')+': ',el('mark','pz-parte',parte.testo));st.appendChild(p)}
  st.appendChild(el('p',null,t('piazza.esito.blocca.comune')));
  const row=el('p','pz-azioni');
  const cambia=el('button','btn btn-glow btn-small',t('piazza.esito.blocca.cambia'));cambia.type='button';
  cambia.addEventListener('click',()=>{campo.focus();if(parte&&campo.value.slice(parte.inizio,parte.fine).trim()===parte.testo)campo.setSelectionRange(parte.inizio,parte.fine)});
  const chiedi=el('button','btn btn-ghost btn-small',t('piazza.esito.blocca.chiedi'));chiedi.type='button';
  chiedi.addEventListener('click',async()=>{chiedi.disabled=true;try{await rimanda()}catch(e){chiedi.disabled=false;stato(st,testoErrore(e),{allarme:true})}});
  row.append(cambia,' ',chiedi);st.appendChild(row);
  st.appendChild(el('p','note',t('piazza.esito.blocca.nota')));
}
$('pzNuova').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,st=f.querySelector('.status'),b=f.querySelector('[type=submit]');
  const corpo={titolo:$('pzTitolo').value.trim(),testo:$('pzTesto').value.trim(),argomento:$('pzArgomento').value};
  if($('pzFirma').checked)corpo.firma='team';
  if(!controllaPrima(f,[corpo.titolo,corpo.testo],st))return;
  b.disabled=true;
  try{const es=await api('POST','/piazza/discussioni',corpo);f.reset();delete f.dataset.confermato;
    esitoPubblicazione(st,es);
    if(es.stato==='pubblicato'&&!es.rischio)vai(CASA+'/d/'+encodeURIComponent(es.id),t('piazza.esito.pubblicato'));
    else caricaLista()}
  catch(err){if(err.codice==='messaggio_bloccato')nonUscito(st,err,$('pzTesto'),async()=>{
      const es=await api('POST','/piazza/discussioni',{...corpo,chiedi_persona:true});f.reset();delete f.dataset.confermato;esitoPubblicazione(st,es);caricaLista()});
    else stato(st,testoErrore(err),{allarme:true})}
  b.disabled=false});
$('pzRispondi').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,st=f.querySelector('.status'),b=f.querySelector('[type=submit]');
  const testo=$('pzRTesto').value.trim();
  if(!controllaPrima(f,[testo],st))return;
  b.disabled=true;
  const corpo=$('pzRFirma').checked?{testo,firma:'team'}:{testo},percorso='/piazza/discussioni/'+encodeURIComponent(discussioneId)+'/risposte';
  try{const es=await api('POST',percorso,corpo);f.reset();delete f.dataset.confermato;
    await apriDiscussione(discussioneId);esitoPubblicazione(st,es)}
  catch(err){if(err.codice==='messaggio_bloccato')nonUscito(st,err,$('pzRTesto'),async()=>{
      const es=await api('POST',percorso,{...corpo,chiedi_persona:true});f.reset();delete f.dataset.confermato;await apriDiscussione(discussioneId);esitoPubblicazione(st,es)});
    else stato(st,testoErrore(err),{allarme:true})}
  b.disabled=false});
/* se il testo cambia dopo l'avviso, il controllo riparte */
document.addEventListener('input',e=>{const f=e.target.form;if(f)delete f.dataset.confermato});

/* ---------- accesso e iscrizione ---------- */
$('pzAccesso').addEventListener('submit',async e=>{e.preventDefault();const st=e.target.querySelector('.status');
  const email=$('pzEmailAccesso').value.trim();
  try{await api('POST','/accesso',{email,...(APP?{app:APP}:{})});stato(st,t('piazza.entra.inviato'));linkInviato(e.target,email)}
  catch(err){stato(st,err.codice==='rete'?t('piazza.nonrisponde'):testoErrore(err),{allarme:true})}});
$('pzIscrizione').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,st=f.querySelector('.status'),b=f.querySelector('[type=submit]');
  if(sembraDato($('pzNome').value)){stato(st,t('piazza.campo.nome.errore'),{allarme:true});$('pzNome').focus();return}
  b.disabled=true;const email=$('pzEmail').value.trim();
  try{await api('POST','/iscrizione',{email,...(APP?{app:APP}:{}),nome:$('pzNome').value.trim(),regione:$('pzRegione').value||null,
      consensi:{maggiorenne:$('pzMaggiorenne').checked,regolamento:t('versione.regolamento'),informativa:t('versione.informativa.piazza'),art9:$('pzArt9').checked},
      ...(piazza.solo_invito?{invito:$('pzInvito').value.trim()}:{})});
    f.reset();stato(st,t('piazza.iscrizione.inviata'));linkInviato(f,email)}
  catch(err){stato(st,err.codice==='rete'?t('piazza.nonrisponde'):testoErrore(err),{allarme:true})}
  b.disabled=false});
$('pzEsci').addEventListener('click',async()=>{try{await api('POST','/esci')}catch(e){}sessione=null;vai(CASA,t('piazza.uscito'))});

/* ---------- account ---------- */
async function apriAccount(){
  pannello('account');
  if(!sessione){location.hash=CASA;return}
  $('pzAccountChi').textContent=t('piazza.account.chi',{nome:sessione.nome});
  $('pzRevoca').hidden=!sessione.art9;
  $('h-account').focus({preventScroll:true});
  /* unico canale privato, solo dal team al genitore (modelli M1-M4, esiti di segnalazioni e revisioni) */
  const ul=$('pzTeam');ul.textContent='';
  try{const {messaggi}=await api('GET','/account/messaggi');
    if(!messaggi.length)ul.appendChild(el('li','empty',t('piazza.account.team.vuoto')));
    messaggi.forEach(m=>{const li=el('li');const tm=el('time',null,quando(m.creato_il));tm.dateTime=m.creato_il;
      li.append(el('span','badge',t(m.modello==='psicologo'?'piazza.etichetta.psicologo':'piazza.team')),' ',tm,el('p','txt',m.testo));
      if(m.revisione)li.appendChild(revisione(m));
      ul.appendChild(li)})}
  catch(e){ul.appendChild(el('li','empty',t('piazza.nonrisponde')))}
}
/* revisione di rimozioni, sospensioni ed esclusioni (LUC-8 §3.3): il messaggio porta l'id del provvedimento */
function revisione(m){
  const box=el('div');
  if(m.revisione!=='possibile'){box.appendChild(el('p','note',t('piazza.revisione.'+m.revisione)));return box}
  const b=el('button','btn btn-ghost btn-small',t('piazza.revisione.chiedi'));b.type='button';
  const st=el('div','status');st.setAttribute('role','status');
  b.addEventListener('click',async()=>{b.disabled=true;
    try{await api('POST','/account/revisioni',{registro:m.registro});b.remove();stato(st,t('piazza.revisione.inviata'))}
    catch(e){stato(st,testoErrore(e),{allarme:true});b.disabled=false}});
  box.append(b,st);return box;
}
$('pzNomeForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,st=f.querySelector('.status'),nome=$('pzNuovoNome').value.trim();
  if(sembraDato(nome)){stato(st,t('piazza.campo.nome.errore'),{allarme:true});$('pzNuovoNome').focus();return}
  try{const d=await api('POST','/account/nome',{nome});sessione=d.genitore;f.reset();lato();
    $('pzAccountChi').textContent=t('piazza.account.chi',{nome:sessione.nome});stato(st,t('piazza.account.nome.ok',{nome:sessione.nome}))}
  catch(err){stato(st,testoErrore(err),{allarme:true})}});
const statoAccount=$('pzAccountStato');
$('pzExport').addEventListener('click',async()=>{
  try{const r=await fetch(API+'/account/dati',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw new ErroreApi(r.status,'generico');
    const url=URL.createObjectURL(await r.blob()),a=el('a');a.href=url;a.download='lucciola-piazza-dati.json';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);stato(statoAccount,t('piazza.account.export.ok'))}
  catch(e){stato(statoAccount,t('piazza.nonrisponde'),{allarme:true})}});
$('pzRevoca').addEventListener('click',async()=>{if(!confirm(t('piazza.conferma.revoca')))return;
  try{const d=await api('POST','/account/consensi',{art9:false});sessione=d.genitore;lato();apriAccount();stato(statoAccount,t('piazza.account.art9.ok'))}
  catch(e){stato(statoAccount,testoErrore(e),{allarme:true})}});
$('pzCancella').addEventListener('click',async()=>{if(!confirm(t('piazza.conferma.account')))return;
  try{await api('DELETE','/account');sessione=null;vai(CASA,t('piazza.account.cancellato'))}
  catch(e){stato(statoAccount,testoErrore(e),{allarme:true})}});

/* ---------- navigazione dentro la Piazza ---------- */
let sottoVista='';
async function mostra(resto){
  if(resto)sottoVista=resto[0]||'';
  const [, id]=resto||[];
  if(sessione===undefined){
    try{sessione=(await api('GET','/sessione')).genitore||null}
    catch(e){if(e.stato===401)sessione=null;else{lato();pannello('lista');lista.textContent='';statoRete(e);return}}
  }
  /* modalità della Piazza: si richiede a ogni ingresso, può cambiare durante la giornata */
  try{piazza=await api('GET','/piazza/stato')}catch(e){}
  lato();
  if(sottoVista==='benvenuto'){stato(statoPagina,t('piazza.benvenuto',{nome:sessione?.nome||''}))}
  else if(sottoVista==='link-scaduto'){stato(statoPagina,t('piazza.linkscaduto'),{allarme:true})}
  if(sottoVista==='d'&&id)apriDiscussione(decodeURIComponent(id));
  else if(sottoVista==='account')apriAccount();
  else{caricaLista();if(sottoVista==='iscrizione')$('pzEmail').focus()}
}
function entra(resto){
  const msg=dopo;dopo=null;
  if(!['benvenuto','link-scaduto'].includes(resto[0]||''))stato(statoPagina,msg||'');
  LuTesti.pronto.then(()=>mostra(resto));
}
document.addEventListener('lu:vista',e=>{if(e.detail.vista===VISTA)entra(e.detail.resto)});
/* sito.js parte prima di questo file: se la pagina si apre già sulla Piazza, si entra qui */
{const [v,...resto]=location.hash.slice(1).split('/');if(v===VISTA)entra(resto)}
})();
