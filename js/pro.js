/* Area professionisti ed enti: modulo di candidatura (roadmap §6.2, PR2).
   6 campi (nome, professione, Albo e numero, regione, email, messaggio) + informativa e regole di §6.3 (PR5).
   Nessun dato di pazienti. La candidatura va al backend (POST /api/candidature); la conferma arriva per email.
   Nessuno compare sul sito per effetto della candidatura: la verifica è manuale (PR3). */
(()=>{
const {t}=LuTesti;
const API=(document.querySelector('meta[name="lu-api"]')?.content||'/api').replace(/\/$/,'');
const $=id=>document.getElementById(id);
const form=$('proForm'),statoBox=$('proStato');
if(!form)return;

LuTesti.pronto.then(()=>LuZone.opzioni($('proRegione'),LuZone.regioni));

function stato(testo,allarme,titolo){
  statoBox.classList.toggle('alert',!!allarme);statoBox.textContent='';
  if(titolo){const b=document.createElement('strong');b.textContent=titolo;statoBox.appendChild(b)}
  if(testo){const p=document.createElement('p');p.textContent=testo;statoBox.appendChild(p)}
}
/* errori per campo (LUC-149, WCAG 3.3.1): il testo sta sotto il campo (<id>Errore, collegato con aria-describedby),
   all'invio si segnano tutti i campi da sistemare e il focus va sul primo; in #proStato resta il riepilogo */
const campi=[['proNome',()=>t('pro.modulo.errore.nome')],['proProfessione',()=>t('pro.modulo.errore.professione')],
  ['proAlbo',()=>t('pro.modulo.errore.albo')],['proRegione',()=>t('pro.modulo.errore.regione')],
  ['proEmail',el=>el.validity.valueMissing?t('pro.modulo.errore.email.vuota'):t('pro.modulo.errore.email')],['proMessaggio',null],
  ['proPrivacy',()=>t('pro.modulo.errore.privacy')],['proRegole',()=>t('pro.modulo.errore.regole')]];
function segna(id,testo){const el=$(id);el.setAttribute('aria-invalid','true');$(id+'Errore').textContent=testo}
function pulisci(id){$(id).removeAttribute('aria-invalid');$(id+'Errore').textContent=''}
function mostra(id){$(id).focus({preventScroll:true});$(id+'Errore').scrollIntoView({block:'center'})}
/* il segno sparisce appena il campo va bene, senza aspettare un nuovo invio */
campi.forEach(([id])=>{const el=$(id);
  el.addEventListener(el.tagName==='INPUT'&&el.type!=='checkbox'?'input':'change',()=>{if(el.hasAttribute('aria-invalid')&&el.checkValidity())pulisci(id)})});

form.addEventListener('submit',async e=>{
  e.preventDefault();
  campi.forEach(([id])=>pulisci(id));
  const sbagliati=campi.filter(([id])=>!$(id).checkValidity());
  if(sbagliati.length){
    sbagliati.forEach(([id,msg])=>segna(id,msg($(id))));
    const n=sbagliati.length;stato(n===1?t('pro.modulo.errore.riepilogo.uno'):t('pro.modulo.errore.riepilogo',{n}),true);
    mostra(sbagliati[0][0]);return}
  const b=form.querySelector('[type=submit]');b.disabled=true;stato(t('pro.modulo.invio'));
  try{
    const r=await fetch(API+'/candidature',{method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json','X-Lucciola':'1'},
      body:JSON.stringify({nome:$('proNome').value.trim(),professione:$('proProfessione').value,albo:$('proAlbo').value.trim(),
        regione:$('proRegione').value,email:$('proEmail').value.trim(),messaggio:$('proMessaggio').value.trim(),
        consensi:{informativa:t('versione.informativa.candidatura'),regole:t('versione.regole.professionisti')}})});
    if(!r.ok){
      /* il backend risponde solo con codici: messaggio_con_dati = telefoni, email o dati personali nel messaggio */
      const e=await r.json().catch(()=>({}));
      if(e.errore==='messaggio_con_dati'){segna('proMessaggio',t('pro.modulo.errore.dati'));stato(t('pro.modulo.errore.riepilogo.uno'),true);mostra('proMessaggio');b.disabled=false;return}
      throw r.status}
    form.reset();
    stato(t('pro.modulo.ok.testo'),false,t('pro.modulo.ok.titolo'));statoBox.tabIndex=-1;statoBox.focus();
  }catch(err){stato(t('pro.modulo.errore.invio'),true)}
  b.disabled=false;
});
})();
