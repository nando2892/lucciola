/* Spazio psicologia: "Trova un professionista" per regione (F5), scheda di chi risponde ai colloqui e richiesta di colloquio
   (dati/professionisti.json, docs/piazza-api.md).
   Campi decisi da Alessandro (LUC-28): nome, email, fascia oraria, consenso. Nessun campo libero, nessun dato del bambino.
   Niente segnaposto: senza un professionista reale e verificato (Y5) il modulo resta chiuso. */
(()=>{
const {t}=LuTesti;
const API=(document.querySelector('meta[name="lu-api"]')?.content||'/api').replace(/\/$/,'');
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const form=$('psForm'),statoBox=$('psStato'),box=$('psProf');

function stato(testo,allarme){statoBox.classList.toggle('alert',!!allarme);statoBox.textContent='';if(testo)statoBox.appendChild(el('p',null,testo))}

function scheda(p){
  const c=el('article','prof');
  c.append(el('h3',null,p.nome),el('p',null,p.titolo));
  const albo=el('p','albo',t('psi.prof.albo',{ordine:p.ordine,numero:p.albo,regione:p.regione}));c.appendChild(albo);
  if(p.dsa)c.appendChild(el('p',null,p.dsa));
  if(p.verifica){const a=el('a',null,t('psi.prof.verifica'));a.href=p.verifica;a.rel='noopener';a.target='_blank';const q=el('p');q.appendChild(a);c.appendChild(q)}
  return c;
}
function chiuso(){
  /* nessun professionista configurato: il modulo non può arrivare a nessuno */
  form.hidden=true;box.textContent='';$('psProfTitolo').hidden=true;
  const p=el('p','note',t('psi.modulo.chiuso'));p.id='psChiuso';
  if(!$('psChiuso'))form.after(p);
}
/* Compare solo chi è verificato (§6.3 regola 1, PR3): nel file entra solo dopo la verifica manuale,
   e il sito chiede comunque i dati dell'Albo e il link di verifica sul sito dell'Ordine (F5) */
const verificato=p=>p&&p.nome&&p.titolo&&p.albo&&p.ordine&&p.regione&&/^https:\/\//.test(p.verifica||'');
/* ordine alfabetico per cognome, senza "Dott.ssa" e simili (§6.3 regola 2: nessuno in evidenza) */
const chiave=p=>(p.cognome||p.nome.replace(/^(dott\.?(ssa)?|dr\.?|prof\.?(ssa)?)\s+/i,'').split(/\s+/).slice(-1)[0]).toLocaleLowerCase('it');
const professionisti=Promise.all([LuTesti.pronto,fetch('dati/professionisti.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[])])
  .then(([,lista])=>(Array.isArray(lista)?lista:[]).filter(verificato));
professionisti.then(veri=>{
  /* "Chi vi risponde": solo chi riceve le richieste di colloquio (colloquio: true) */
  const colloquio=veri.filter(p=>p.colloquio===true);
  if(!colloquio.length){chiuso();return}
  box.textContent='';colloquio.forEach(p=>box.appendChild(scheda(p)));
});

/* Trova un professionista (F5): scheda uguale per tutti (§6.3 regola 2), niente stelle né recensioni */
function schedaElenco(p){
  const c=el('article','prof');
  c.append(el('h3',null,p.nome),el('p',null,p.titolo));
  c.appendChild(el('p','albo',t('psi.prof.albo',{ordine:p.ordine,numero:p.albo,regione:LuZone.nome(LuZone.id(p.regione))})));
  if(p.citta)c.appendChild(el('p',null,t('psi.trova.dove',{citta:p.citta,regione:LuZone.nome(LuZone.id(p.regione))})));
  const modo={studio:'psi.trova.modo.studio',online:'psi.trova.modo.online',entrambi:'psi.trova.modo.entrambi'}[p.modalita];
  if(modo)c.appendChild(el('p',null,t(modo)));
  if(p.dsa)c.appendChild(el('p',null,p.dsa));
  if(p.contatto){const q=el('p',null,t('psi.trova.contatto')+' ');
    const a=el('a',null,p.contatto.replace(/^mailto:/,''));
    a.href=/^https:\/\//.test(p.contatto)?p.contatto:'mailto:'+p.contatto.replace(/^mailto:/,'');
    if(a.href.startsWith('https:')){a.rel='noopener';a.target='_blank'}
    q.appendChild(a);c.appendChild(q)}
  const a=el('a',null,t('psi.prof.verifica'));a.href=p.verifica;a.rel='noopener';a.target='_blank';
  const q=el('p');q.appendChild(a);c.appendChild(q);
  const li=el('li');li.appendChild(c);return li;
}
const selRegione=$('trRegione'),lista=$('trLista'),trStato=$('trStato');
professionisti.then(veri=>{
  LuZone.opzioni(selRegione,LuZone.regioni);
  selRegione.addEventListener('change',()=>{
    lista.textContent='';trStato.textContent='';
    const r=selRegione.value;if(!r)return;
    const qui=veri.filter(p=>LuZone.id(p.regione)===r).sort((a,b)=>chiave(a).localeCompare(chiave(b),'it')||a.nome.localeCompare(b.nome,'it'));
    if(!qui.length){trStato.appendChild(el('p',null,t('psi.trova.nessuno')));return}
    qui.forEach(p=>lista.appendChild(schedaElenco(p)));
  });
});

const campi=[['psNome','psi.modulo.errore.nome'],['psEmail','psi.modulo.errore.email'],['psFascia','psi.modulo.errore.orario'],
  ['psInformativa','psi.modulo.errore.informativa'],['psConsenso','psi.modulo.errore.consenso']];
form.addEventListener('submit',async e=>{
  e.preventDefault();
  campi.forEach(([id])=>$(id).removeAttribute('aria-invalid'));
  const sbagliato=campi.find(([id])=>!$(id).checkValidity());
  if(sbagliato){const [id,k]=sbagliato;$(id).setAttribute('aria-invalid','true');stato(t(k),true);$(id).focus();return}
  const b=form.querySelector('[type=submit]');b.disabled=true;stato(t('psi.modulo.invio'));
  const nome=$('psNome').value.trim();
  try{
    const r=await fetch(API+'/colloqui',{method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json','X-Lucciola':'1'},
      body:JSON.stringify({nome,email:$('psEmail').value.trim(),fascia_oraria:$('psFascia').value,
        consensi:{informativa:t('versione.informativa.colloquio'),contatto:true}})});
    if(!r.ok){const e=await r.json().catch(()=>({}));throw e.errore==='colloqui_chiusi'?'chiuso':r.status}
    form.reset();stato(t('psi.modulo.ok',{nome}));
  }catch(err){
    /* il backend dice che nessun professionista riceve le richieste: il modulo si chiude */
    if(err==='chiuso'){stato('');chiuso();b.disabled=false;return}
    stato(t(err===429?'psi.modulo.errore.troppe':'psi.modulo.errore.invio'),true)}
  b.disabled=false;
});

/* link "Ho risposto" dell'email al professionista: il backend registra la risposta e porta qui */
function esitoRisposta(resto){
  const k={'risposta-registrata':'psi.risposta.registrata','link-non-valido':'psi.risposta.nonvalido'}[resto[0]];
  if(!k)return;
  /* riquadro fuori dal modulo: si vede anche quando il modulo è chiuso */
  LuTesti.pronto.then(()=>{const box=$('psRisposta');box.classList.toggle('alert',resto[0]!=='risposta-registrata');
    box.textContent='';box.appendChild(el('p',null,t(k)));box.tabIndex=-1;box.focus()});
}
document.addEventListener('lu:vista',e=>{if(e.detail.vista==='psicologia')esitoRisposta(e.detail.resto)});
{const [v,...resto]=location.hash.slice(1).split('/');if(v==='psicologia')esitoRisposta(resto)}
})();
