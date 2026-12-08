/* Alfabetiere e suoni difficili, con le lettere gemelle (spec-strumenti-v2 §8, note di Sofia §8 e punto 8, decisioni di Paolo 2 e 2b).
   Una tabella da guardare mentre scrive: niente esercizi, niente correzioni, nulla da salvare (§8.8).
   Gli item stanno in testi/giochi.it.json (alfa_lettere, alfa_suoni di Giorgio, alfa_gemelle); le carte del corsivo sono quelle di Sofia
   (dati/corsivo-frecce.json, nel modulo generato js/strumenti/alfa-corsivo.js); le figure sono in img/fig/<parola>.svg (LUC-238).
   Il suono delle lettere (fff, mmm…) arriva con gli mp3 dopo l'ascolto di Paolo: finché non c'è, Lu dice solo nome e parola (§8.3). */
(function(g){
/* la carta del corsivo in SVG: rigo di scuola, lettera navy 7 px, filo giallo con la punta, tondo giallo con il numero vicino alla partenza */
let uid=0;
function corsivo(C,id,aria){const tr=C.lettere[id];if(!tr)return'';const R=C.righe,u='alc'+(++uid),w=200;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  let h=`<svg class="alCorsivo" viewBox="${C.viewBox}" role="img" aria-label="${esc(aria)}"><defs><marker id="${u}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1 9 5 1 9z" fill="#FFC83D" stroke="#1C2340" stroke-width="1.2" stroke-linejoin="round"/></marker></defs>`;
  h+=`<g class="rigo"><rect x="0" y="${R.corpo}" width="${w}" height="${R.base-R.corpo}" fill="#FFEDB5"/><path d="M0 ${R.alta}H${w}M0 ${R.bassa}H${w}" stroke="#5B6280" stroke-width="1" stroke-dasharray="4 4"/><path d="M0 ${R.corpo}H${w}" stroke="#5B6280" stroke-width="1.5"/><path d="M0 ${R.base}H${w}" stroke="#5B6280" stroke-width="2.5"/></g>`;
  h+='<g class="lettera">'+tr.map(x=>x.tipo==='punto'?`<circle class="tratto punto" data-n="${x.n}" cx="${x.centro[0]}" cy="${x.centro[1]}" r="6" fill="#1C2340"/>`
    :`<path class="tratto" data-n="${x.n}" data-l="${x.lunghezza}" d="${x.d}" fill="none" stroke="#1C2340" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join('')+'</g>';
  h+='<g class="frecce">'+tr.filter(x=>x.tipo==='tratto').map(x=>`<path d="${x.d}" fill="none" stroke="#FFC83D" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#${u})"/>`).join('');
  h+=tr.map(x=>{const [a,b]=x.inizio,[c,d]=x.numero;return`<path d="M${a} ${b}L${c} ${d}" stroke="#1C2340" stroke-width="1.5"/>`+(x.tipo==='tratto'?`<circle cx="${a}" cy="${b}" r="5" fill="#FFFFFF" stroke="#1C2340" stroke-width="2.5"/>`:'')+
    `<circle cx="${c}" cy="${d}" r="12" fill="#FFC83D" stroke="#1C2340" stroke-width="2"/><text x="${c}" y="${d+5}" text-anchor="middle" font-family="Lexend,Verdana,sans-serif" font-size="14" font-weight="600" fill="#1C2340">${x.n}</text>`}).join('');
  return h+'</g></svg>'}
/* le famiglie che si vedono: "Accento e apostrofo" in C, in B solo se l'adulto lo accende, mai in A (AL4) */
const famiglieVisibili=(fam,fascia,accentoB)=>fam.filter(f=>f.id!=='accento'||fascia==='c'||(fascia==='b'&&accentoB));
const api={corsivo,famiglieVisibili};g.LuAlfa=api;if(typeof module==='object'&&module.exports)module.exports=api;
if(typeof window==='undefined')return;

(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,$$,t,store,speak}=A,C=g.LuCorsivo;
const V=$('[data-tool="alfa"]'),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
let I=null,scheda='lettere',salutato=false;
const maiusc=s=>s.charAt(0).toUpperCase()+s.slice(1);
const ascolta=(testo,aria)=>`<button type="button" class="btn w alAscolta" data-voce="${esc(testo)}" aria-label="${esc(t('strumento.comune.tessera.ascolta.aria',{nome:aria}))}"><svg class="ico" aria-hidden="true"><use href="#ico-ascolta"/></svg></button>`;
const figura=(parola,alt)=>`<img class="alImg" src="img/fig/${encodeURIComponent(parola)}.svg" alt="${esc(alt||parola)}" width="120" height="120" loading="lazy" decoding="async">`;
const corsivoMaiuscolo=()=>store.get('alfa-corsivo-maiuscolo',true)!==false;
const accentoB=()=>store.get('alfa-accento',false)===true;

/* ---- schede: Lettere · Suoni difficili · Gemelle, sempre in quest'ordine ---- */
function schede(){$$('#alSchede [data-scheda]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scheda===scheda));
  ['lettere','suoni','gemelle'].forEach(s=>{$('#alScheda-'+s).hidden=s!==scheda})}
$('#alSchede').addEventListener('click',e=>{const b=e.target.closest('[data-scheda]');if(!b)return;scheda=b.dataset.scheda;schede();elenco()});

/* ---- Lettere: 21 lettere in ordine e, a parte, j k w x y ---- */
function elenco(){if(!I)return;
  if(scheda==='lettere'){$('#alCarta').hidden=true;$('#alGriglie').hidden=false;
    const b=l=>`<button type="button" class="alLett" data-l="${l.l}" aria-label="${esc(t('strumento.alfa.lettera.aria',{l:l.l.toUpperCase()}))}"><span aria-hidden="true">${l.l.toUpperCase()}<small>${l.l}</small></span></button>`;
    $('#alItaliane').innerHTML=I.lettere.filter(l=>!l.straniera).map(b).join('');$('#alStraniere').innerHTML=I.lettere.filter(l=>l.straniera).map(b).join('')}
  if(scheda==='suoni'){$('#alFamiglia').hidden=true;$('#alFamiglie').hidden=false;
    $('#alFamiglie').innerHTML=famiglieVisibili(I.famiglie,A.fascia(),accentoB()).map(f=>`<button type="button" class="chip alFam" data-f="${f.id}">${esc(f.nome)}</button>`).join('')}
  if(scheda==='gemelle'){$('#alGemella').hidden=true;$('#alCoppie').hidden=false;
    $('#alCoppie').innerHTML=I.coppie.map(c=>`<button type="button" class="alCoppia" data-c="${c.id}" aria-label="${esc(c.a+' e '+c.b)}"><span aria-hidden="true">${esc(c.a)} ${esc(c.b)}</span></button>`).join('')}}
const NOTA={dolce:'strumento.alfa.nota.dolce',acca:'strumento.alfa.nota.acca',q:'strumento.alfa.nota.q',w:'strumento.alfa.nota.w'};
const VAI={dolce:l=>l==='c'?'c':'g',acca:()=>'acca'};
function voceLettera(l){let s=maiusc(t('strumento.alfa.voce.lettera',{nome:l.nome,parola:l.parola}));if(l.l==='h')s+=' '+t('strumento.alfa.acca');return s}
function lettera(id){const l=I.lettere.find(x=>x.l===id);if(!l)return;$('#alGriglie').hidden=true;const c=$('#alCarta');c.hidden=false;
  const car=(cls,k,dentro)=>`<figure class="alCar ${cls}"><div class="alGlifo">${dentro}</div><figcaption>${esc(t('strumento.alfa.carattere.'+k))}</figcaption></figure>`;
  const maiu=corsivoMaiuscolo();
  let h=`<button type="button" class="btn w alTutte" data-torna="lettere"><span aria-hidden="true">← </span>${esc(t('strumento.alfa.tutte.lettere'))}</button>`;
  h+=`<div class="alTesta"><h3>${l.l.toUpperCase()} ${l.l}</h3>${ascolta(voceLettera(l),l.l.toUpperCase())}</div>`;
  h+=`<div class="alQuattro${maiu?'':' tre'}">`+car('stampa','stampato.maiuscolo',l.l.toUpperCase())+car('stampa','stampato.minuscolo',l.l)+
    car('corsivo','corsivo.minuscolo',corsivo(C,'min-'+l.l,t('strumento.alfa.corsivo.aria',{l:l.l,carattere:t('strumento.alfa.carattere.corsivo.minuscolo').toLowerCase(),n:C.lettere['min-'+l.l].length})))+
    (maiu?car('corsivo','corsivo.maiuscolo',corsivo(C,'mai-'+l.l,t('strumento.alfa.corsivo.aria',{l:l.l.toUpperCase(),carattere:t('strumento.alfa.carattere.corsivo.maiuscolo').toLowerCase(),n:C.lettere['mai-'+l.l].length}))):'')+'</div>';
  /* l'animazione del tratto parte solo dopo un tocco; con movimento ridotto il pulsante non c'è (AL3) */
  h+=A.calmo()?'':`<button type="button" class="btn w alGuarda"><span>${esc(t('strumento.alfa.guarda'))}</span></button>`;
  h+=`<p class="muted alDiverso">${esc(t('strumento.alfa.corsivo.diverso'))}</p>`;
  h+=`<div class="alParola">${figura(l.parola)}<span class="alPar">${esc(l.parola)}</span></div>`;
  if(l.nota){h+=`<p class="alNota">${esc(t(NOTA[l.nota]))}</p>`;if(VAI[l.nota])h+=`<button type="button" class="btn w alVai" data-f="${VAI[l.nota](l.l)}">${esc(t('strumento.alfa.scheda.suoni'))}</button>`}
  c.innerHTML=h;c.querySelector('h3').tabIndex=-1;c.querySelector('h3').focus()}
$('#alGriglie').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b)lettera(b.dataset.l)});

/* «Guarda come si scrive»: un tratto alla volta, 900 ms ciascuno; il punto in 200 ms. Le frecce restano, più chiare, mentre si scrive */
let anim=[];
function ferma(){anim.forEach(a=>a.cancel());anim=[];$$('#alCarta .alCorsivo').forEach(s=>s.classList.remove('scrive'))}
async function guarda(){ferma();if(A.calmo())return;const giro=anim;
  for(const s of $$('#alCarta .alCorsivo')){s.classList.add('scrive');const tr=[...s.querySelectorAll('.tratto')].sort((a,b)=>a.dataset.n-b.dataset.n);
    tr.forEach(p=>{p.style.opacity='0'});
    for(const p of tr){if(anim!==giro)return;p.style.opacity='';
      const a=p.classList.contains('punto')?p.animate([{opacity:0},{opacity:1}],{duration:200,fill:'none'})
        :p.animate([{strokeDasharray:p.dataset.l,strokeDashoffset:p.dataset.l},{strokeDasharray:p.dataset.l,strokeDashoffset:0}],{duration:900,easing:'linear'});
      anim.push(a);try{await a.finished}catch(e){return}}
    s.classList.remove('scrive')}}
$('#alCarta').addEventListener('click',e=>{
  if(e.target.closest('.alGuarda')){guarda();return}
  const v=e.target.closest('.alVai');if(v){scheda='suoni';schede();elenco();famiglia(v.dataset.f);return}
  if(e.target.closest('[data-torna]'))torna()});

/* ---- Suoni difficili: una carta per famiglia, una parola per sillaba (§8.5, nota 3) ---- */
function casella(s,parola,o={}){
  if(parola==null)return`<div class="alCasella vuota"><span class="alSill">${esc(s)}</span><div class="alFig"></div><span class="sr">${esc(t('strumento.alfa.vuota.aria'))}</span></div>`;
  /* sola parola (quota): stessa cornice, l'icona ascolta al posto della figura, testo alternativo = la parola */
  const fig=o.solo?`<svg class="ico alSolo" role="img" aria-label="${esc(parola)}"><use href="#ico-ascolta"/></svg>`:figura(parola);
  return`<div class="alCasella"><span class="alSill">${esc(s)}</span><div class="alFig">${fig}</div><span class="alPar"${o.voce?` data-ascolta="${esc(o.voce)}"`:''}>${esc(parola)}</span></div>`}
const trucco=f=>`<div class="alTrucco"><h4>${esc(t('strumento.alfa.trucco'))}</h4>${f.trucco.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`;
function famiglia(id){const f=famiglieVisibili(I.famiglie,A.fascia(),accentoB()).find(x=>x.id===id);if(!f)return;
  $('#alFamiglie').hidden=true;const c=$('#alFamiglia');c.hidden=false;
  let h=`<button type="button" class="btn w alTutte" data-torna="suoni"><span aria-hidden="true">← </span>${esc(t('strumento.alfa.tutte.suoni'))}</button><h3 tabindex="-1">${esc(f.nome)}</h3>`;
  if(f.caselle)h+='<div class="alTabella">'+f.caselle.map(([s,p,o])=>casella(s,p,o||{})).join('')+'</div>';
  /* doppie: due parole con la figura; «ascolta» dice le due parole di fila */
  if(f.id==='doppie')h+='<div class="alCoppieParole">'+f.coppie.map(([a,b])=>`<div class="alRiga">${casella('',a)}${casella('',b)}${ascolta(a+'. '+b+'.',a+', '+b)}</div>`).join('')+'</div>';
  else if(f.coppie)h+='<div class="alFrasi">'+f.coppie.map(([a,b])=>`<div class="alRiga"><p>${esc(a)}</p><p>${esc(b)}</p></div>`).join('')+'</div>';
  if(f.esempi)h+='<ul class="alEsempi">'+f.esempi.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>';
  c.innerHTML=h+trucco(f);c.querySelector('h3').focus()}
$('#alFamiglie').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b)famiglia(b.dataset.f)});
$('#alFamiglia').addEventListener('click',e=>{if(e.target.closest('[data-torna]'))torna()});

/* ---- Gemelle: le due lettere grandi, stessa grandezza e stessa linea di base, in Atkinson Hyperlegible (Sofia, punto 8) ---- */
function gemella(id){const g=I.coppie.find(x=>x.id===id);if(!g)return;$('#alCoppie').hidden=true;const c=$('#alGemella');c.hidden=false;
  let h=`<button type="button" class="btn w alTutte" data-torna="gemelle"><span aria-hidden="true">← </span>${esc(t('strumento.alfa.tutte.gemelle'))}</button>`;
  h+=`<h3 class="sr" tabindex="-1">${esc(g.a+' e '+g.b)}</h3><div class="alDue"><span>${esc(g.a)}</span><span>${esc(g.b)}</span></div>`;
  h+=trucco({trucco:[g.trucco]});
  if(g.parole)h+='<div class="alParoleGem">'+g.parole.map(p=>`<span class="alPar">${esc(p)}</span>`).join('')+'</div>';
  if(g.linea&&A.acceso('linea'))h+=`<button type="button" class="btn w alLinea"><svg class="ico" aria-hidden="true"><use href="#ico-linea"/></svg><span>${esc(t('strumento.alfa.linea'))}</span></button>`;
  c.innerHTML=h;c.querySelector('h3').focus()}
$('#alCoppie').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b)gemella(b.dataset.c)});
$('#alGemella').addEventListener('click',e=>{if(e.target.closest('[data-torna]'))torna();if(e.target.closest('.alLinea'))A.tool('linea')});

/* ascolta: Lu dice la frase del pulsante */
V.addEventListener('click',e=>{const b=e.target.closest('.alAscolta');if(b)A.ascolta(b.dataset.voce,b)});
function torna(){ferma();const s=scheda;elenco();const sel={lettere:'#alItaliane .alLett',suoni:'#alFamiglie .alFam',gemelle:'#alCoppie .alCoppia'}[s];const f=$(sel);if(f)f.focus()}

/* ---- Per i grandi: corsivo maiuscolo sì/no; «Accento e apostrofo» acceso in B (in C c'è sempre, in A mai) ---- */
LuStrumenti.registra({id:'alfa',impostazioni:(el,app)=>{
  app.sceltaGrandi(el,t('grandi.strumenti.alfa.corsivo'),'alfa-corsivo-maiuscolo',[[true,t('grandi.strumenti.si')],[false,t('grandi.strumenti.no')]],true);
  if(app.fascia()==='b')app.sceltaGrandi(el,t('grandi.strumenti.alfa.accento'),'alfa-accento',[[true,t('grandi.strumenti.si')],[false,t('grandi.strumenti.no')]],false)}});
/* apertura: si riparte dall'elenco della scheda; Lu dice A1 la prima volta nella sessione */
A.alApri('alfa',()=>{ferma();A.item().then(j=>{I={lettere:j.alfa_lettere.lettere,famiglie:j.alfa_suoni.famiglie,coppie:j.alfa_gemelle.coppie};schede();elenco()});
  if(!salutato){salutato=true;speak(t('strumento.alfa.benvenuto'),{tocco:true,lu:true})}});
schede();
});
})(typeof globalThis!=='undefined'?globalThis:this);
