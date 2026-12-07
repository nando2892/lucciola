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
const campi=[['proNome','pro.modulo.errore.vuoto'],['proProfessione','pro.modulo.errore.vuoto'],['proAlbo','pro.modulo.errore.vuoto'],
  ['proRegione','pro.modulo.errore.vuoto'],['proEmail','pro.modulo.errore.email'],['proMessaggio',null],
  ['proPrivacy','pro.modulo.errore.spunta'],['proRegole','pro.modulo.errore.spunta']];

form.addEventListener('submit',async e=>{
  e.preventDefault();
  campi.forEach(([id])=>$(id).removeAttribute('aria-invalid'));
  const sbagliato=campi.find(([id])=>!$(id).checkValidity());
  if(sbagliato){const [id,k]=sbagliato;$(id).setAttribute('aria-invalid','true');stato(t(k),true);$(id).focus();return}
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
      if(e.errore==='messaggio_con_dati'){$('proMessaggio').setAttribute('aria-invalid','true');stato(t('pro.modulo.errore.dati'),true);$('proMessaggio').focus();b.disabled=false;return}
      throw r.status}
    form.reset();
    /* pro.modulo.ok.testo contiene ancora {tempo_risposta_pro} (D3 d): finché non c'è la risposta si mostra solo il titolo */
    stato('',false,t('pro.modulo.ok.titolo'));statoBox.tabIndex=-1;statoBox.focus();
  }catch(err){stato(t('pro.modulo.errore.invio'),true)}
  b.disabled=false;
});
})();
