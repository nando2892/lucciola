/* Misure e formule (spec-strumenti-v2 §12, disegno formule.svg e note di Sofia §12; LUC-237).
   Il modello (LuMisure: scale, passo della virgola) è a parte dall'interfaccia e si prova con node (tools/prova-misure.mjs).
   Due schede: Misure (scala a scalini con ×10 e :10, «Cambia misura» un passo per tocco: è il bambino a decidere quanti passi,
   lo strumento non sa quale unità gli serve) e Formule (le 8 figure di Sofia, formule con i segni di scuola, lette in parole).
   Formule mai in fascia A (elenco.js). Si salvano solo l'ultima scheda e il tipo di misura (lu-misure-scheda, lu-misure-tipo);
   l'adulto sceglie i tipi da mostrare (lu-misure-tipi) e le formule inverse (lu-misure-inverse) */
(function(g){
/* §12.4: da sinistra (la più grande) a destra (la più piccola); `princ` = unità principale */
const SCALE={
  lunghezza:{unita:['km','hm','dam','m','dm','cm','mm'],princ:'m'},
  capacita:{unita:['hl','dal','l','dl','cl','ml'],princ:'l'},
  peso:{unita:['kg','hg','dag','g','dg','cg','mg'],princ:'g',sopra:['q','t']},
  euro:{unita:['euro','decimi','centesimi'],princ:'euro'}};
const TIPI=['lunghezza','capacita','peso','euro'];
/* un numero come cifre e posto della virgola; `leggere` = zeri messi dallo strumento (si vedono più chiari) */
function leggi(testo){const s=String(testo).trim().replace('.',',');if(!/^\d+(,\d+)?$/.test(s))return null;
  const [i,d='']=s.split(',');const c=(i+d).split('').map(x=>({c:x,leggero:false}));return pulisci({c,v:i.length},false)}
function pulisci(n,coda=true){let {c,v}=n;c=c.slice();
  while(v>1&&c[0].c==='0'){c.shift();v--}
  if(coda)while(c.length>v&&c[c.length-1].c==='0')c.pop();
  return{c,v}}
/* un passo a destra: ×10, la virgola va a destra di un posto; a sinistra: :10 */
function passo(n,dir){let c=n.c.slice(),v=n.v;
  if(dir>0){v++;while(c.length<v)c.push({c:'0',leggero:true})}
  else{v--;if(v<1){c.unshift({c:'0',leggero:true});v=1}}
  return pulisci({c,v})}
const testo=n=>{const i=n.c.slice(0,n.v).map(x=>x.c).join(''),d=n.c.slice(n.v).map(x=>x.c).join('');return d?i+','+d:i};
const pezzi=n=>{const p=n.c.map(x=>({c:x.c,leggero:x.leggero}));if(n.c.length>n.v)p.splice(n.v,0,{c:',',leggero:false});return p};
function cambia(numero,unita,tipo,passi){const S=SCALE[tipo];let n=leggi(numero),i=S.unita.indexOf(unita);if(!n||i<0)return null;
  for(const d of passi){const j=i+d;if(j<0||j>=S.unita.length)return null;n=passo(n,d);i=j}
  return{numero:testo(n),unita:S.unita[i]}}
const api={SCALE,TIPI,leggi,passo,testo,pezzi,cambia};g.LuMisure=api;if(typeof module==='object'&&module.exports)module.exports=api;
if(typeof window==='undefined')return;

(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,$$,t,store,speak}=A,P=A.numeri.inParole;
const FIGURE=[
  {id:'quadrato',nome:'strumento.misure.figura.quadrato',disegno:'<rect x="80" y="30" width="120" height="120" fill="var(--mf-area)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><text x="140" y="176" text-anchor="middle" >l</text><text x="214" y="96" text-anchor="start" >l</text>',
    formule:[{t:'strumento.misure.formula.quadrato.p',v:'strumento.misure.formula.quadrato.p.voce'},{t:'strumento.misure.formula.quadrato.a',v:'strumento.misure.formula.quadrato.a.voce'}],
    inverse:[{t:'strumento.misure.formula.quadrato.inv.l',v:'strumento.misure.formula.quadrato.inv.l.voce'}]},
  {id:'rettangolo',nome:'strumento.misure.figura.rettangolo',disegno:'<rect x="50" y="50" width="180" height="100" fill="var(--mf-area)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><text x="140" y="176" text-anchor="middle" >b</text><text x="244" y="106" text-anchor="start" >h</text>',
    formule:[{t:'strumento.misure.formula.rettangolo.p',v:'strumento.misure.formula.rettangolo.p.voce'},{t:'strumento.misure.formula.rettangolo.a',v:'strumento.misure.formula.rettangolo.a.voce'}],
    inverse:[{t:'strumento.misure.formula.rettangolo.inv.b',v:'strumento.misure.formula.rettangolo.inv.b.voce'},{t:'strumento.misure.formula.rettangolo.inv.h',v:'strumento.misure.formula.rettangolo.inv.h.voce'},{t:'strumento.misure.formula.rettangolo.inv.bp',v:'strumento.misure.formula.rettangolo.inv.bp.voce'}]},
  {id:'triangolo',nome:'strumento.misure.figura.triangolo',disegno:'<path d="M40 150h200L110 30z" fill="var(--mf-area)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M110 30v120" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/><path d="M120 150v-10h-10" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="140" y="176" text-anchor="middle" >b</text><text x="118" y="104" text-anchor="start" >h</text><text x="60" y="90" text-anchor="start" >l</text><text x="184" y="90" text-anchor="start" >l</text>',
    formule:[{t:'strumento.misure.formula.triangolo.p',v:'strumento.misure.formula.triangolo.p.voce',n:'strumento.misure.formula.triangolo.p.nota'},{t:'strumento.misure.formula.triangolo.a',v:'strumento.misure.formula.triangolo.a.voce'}],
    inverse:[{t:'strumento.misure.formula.triangolo.inv.b',v:'strumento.misure.formula.triangolo.inv.b.voce'},{t:'strumento.misure.formula.triangolo.inv.h',v:'strumento.misure.formula.triangolo.inv.h.voce'}]},
  {id:'parallelogramma',nome:'strumento.misure.figura.parallelogramma',disegno:'<path d="M40 150h160l50-110H90z" fill="var(--mf-area)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M90 40v110" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/><path d="M100 150v-10h-10" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="120" y="176" text-anchor="middle" >b</text><text x="98" y="104" text-anchor="start" >h</text><text x="234" y="104" text-anchor="start" >l</text>',
    formule:[{t:'strumento.misure.formula.parallelogramma.p',v:'strumento.misure.formula.parallelogramma.p.voce'},{t:'strumento.misure.formula.parallelogramma.a',v:'strumento.misure.formula.parallelogramma.a.voce'}],
    inverse:[{t:'strumento.misure.formula.parallelogramma.inv.b',v:'strumento.misure.formula.parallelogramma.inv.b.voce'},{t:'strumento.misure.formula.parallelogramma.inv.h',v:'strumento.misure.formula.parallelogramma.inv.h.voce'}]},
  {id:'rombo',nome:'strumento.misure.figura.rombo',disegno:'<path d="M140 20l90 70-90 70-90-70z" fill="var(--mf-area)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M50 90h180M140 20v140" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/><text x="190" y="84" text-anchor="start" >D</text><text x="148" y="136" text-anchor="start" >d</text><text x="196" y="140" text-anchor="start" >l</text>',
    formule:[{t:'strumento.misure.formula.rombo.p',v:'strumento.misure.formula.rombo.p.voce'},{t:'strumento.misure.formula.rombo.a',v:'strumento.misure.formula.rombo.a.voce'}],
    inverse:[{t:'strumento.misure.formula.rombo.inv.D',v:'strumento.misure.formula.rombo.inv.D.voce'},{t:'strumento.misure.formula.rombo.inv.d',v:'strumento.misure.formula.rombo.inv.d.voce'}]},
  {id:'trapezio',nome:'strumento.misure.figura.trapezio',disegno:'<path d="M30 150h220l-60-110h-90z" fill="var(--mf-area)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M100 40v110" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/><path d="M110 150v-10h-10" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="140" y="176" text-anchor="middle" >B</text><text x="145" y="30" text-anchor="middle" >b</text><text x="108" y="104" text-anchor="start" >h</text><text x="48" y="96" text-anchor="start" >l</text><text x="230" y="96" text-anchor="start" >l</text>',
    formule:[{t:'strumento.misure.formula.trapezio.p',v:'strumento.misure.formula.trapezio.p.voce',n:'strumento.misure.formula.trapezio.p.nota'},{t:'strumento.misure.formula.trapezio.a',v:'strumento.misure.formula.trapezio.a.voce'}],
    inverse:[{t:'strumento.misure.formula.trapezio.inv.h',v:'strumento.misure.formula.trapezio.inv.h.voce'}]},
  {id:'poligono',nome:'strumento.misure.figura.poligono',disegno:'<path d="M140 20l70 40v80l-70 40-70-40V60z" fill="var(--mf-area)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M140 100h70" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/><circle cx="140" cy="100" r="3.5" fill="currentColor"/><path d="M200 100v-10h10" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="168" y="92" text-anchor="start" >a</text><text x="226" y="106" text-anchor="start" >l</text>',
    formule:[{t:'strumento.misure.formula.poligono.p',v:'strumento.misure.formula.poligono.p.voce'},{t:'strumento.misure.formula.poligono.a',v:'strumento.misure.formula.poligono.a.voce'}],
    inverse:[]},
  {id:'cerchio',nome:'strumento.misure.figura.cerchio',disegno:'<circle cx="140" cy="95" r="72" fill="var(--mf-area)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M140 95h72" stroke="currentColor" stroke-width="2.5"/><path d="M68 95h72" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/><circle cx="140" cy="95" r="3.5" fill="currentColor"/><text x="176" y="86" text-anchor="start" >r</text><text x="96" y="86" text-anchor="start" >d</text><text x="214" y="30" text-anchor="start" >C</text>',
    formule:[{t:'strumento.misure.formula.cerchio.c',v:'strumento.misure.formula.cerchio.c.voce'},{t:'strumento.misure.formula.cerchio.c2',v:'strumento.misure.formula.cerchio.c2.voce'},{t:'strumento.misure.formula.cerchio.a',v:'strumento.misure.formula.cerchio.a.voce'}],
    inverse:[{t:'strumento.misure.formula.cerchio.inv.r',v:'strumento.misure.formula.cerchio.inv.r.voce'}]}];
const NOMI={'km':['strumento.misure.unita.km','strumento.misure.unita.km.uno'],'hm':['strumento.misure.unita.hm','strumento.misure.unita.hm.uno'],'dam':['strumento.misure.unita.dam','strumento.misure.unita.dam.uno'],'m':['strumento.misure.unita.m','strumento.misure.unita.m.uno'],'dm':['strumento.misure.unita.dm','strumento.misure.unita.dm.uno'],'cm':['strumento.misure.unita.cm','strumento.misure.unita.cm.uno'],'mm':['strumento.misure.unita.mm','strumento.misure.unita.mm.uno'],'hl':['strumento.misure.unita.hl','strumento.misure.unita.hl.uno'],'dal':['strumento.misure.unita.dal','strumento.misure.unita.dal.uno'],'l':['strumento.misure.unita.l','strumento.misure.unita.l.uno'],'dl':['strumento.misure.unita.dl','strumento.misure.unita.dl.uno'],'cl':['strumento.misure.unita.cl','strumento.misure.unita.cl.uno'],'ml':['strumento.misure.unita.ml','strumento.misure.unita.ml.uno'],'kg':['strumento.misure.unita.kg','strumento.misure.unita.kg.uno'],'hg':['strumento.misure.unita.hg','strumento.misure.unita.hg.uno'],'dag':['strumento.misure.unita.dag','strumento.misure.unita.dag.uno'],'g':['strumento.misure.unita.g','strumento.misure.unita.g.uno'],'dg':['strumento.misure.unita.dg','strumento.misure.unita.dg.uno'],'cg':['strumento.misure.unita.cg','strumento.misure.unita.cg.uno'],'mg':['strumento.misure.unita.mg','strumento.misure.unita.mg.uno'],'q':['strumento.misure.unita.q','strumento.misure.unita.q.uno'],'t':['strumento.misure.unita.t','strumento.misure.unita.t.uno'],'euro':['strumento.misure.unita.euro','strumento.misure.unita.euro.uno'],'decimi':['strumento.misure.unita.decimi','strumento.misure.unita.decimi.uno'],'centesimi':['strumento.misure.unita.centesimi','strumento.misure.unita.centesimi.uno']};
const SIGLA={euro:'€',decimi:'decimi',centesimi:'centesimi'};
const TIPO={lunghezza:'strumento.misure.tipo.lunghezza',capacita:'strumento.misure.tipo.capacita',peso:'strumento.misure.tipo.peso',euro:'strumento.misure.tipo.euro'};
/* monete e banconote (§12.4): disegni semplici, non fotografici */
const SOLDI=[[1,'c'],[2,'c'],[5,'c'],[10,'c'],[20,'c'],[50,'c'],[1,'e'],[2,'e'],[5,'b'],[10,'b'],[20,'b'],[50,'b'],[100,'b'],[200,'b'],[500,'b']];
const nomeU=(u,num)=>t(NOMI[u][num==='1'?1:0]);
const parte=k=>{const s=LuStrumenti.per('misure');return LuStrumenti.interruttoreAcceso(s,k,A.fascia(),store.get('strumenti',{}))};
const tipiOk=()=>{const v=store.get('misure-tipi',TIPI).filter(x=>TIPI.includes(x));return v.length?v:TIPI};
let scheda=store.get('misure-scheda','misure'),tipo=store.get('misure-tipo','lunghezza'),num=null,unita=null,figura=null,salutato=false;
const v=$('[data-tool="misure"]');
/* ---- schede ---- */
function dipingiSchede(){const ok=['misure','formule'].filter(parte);if(!ok.includes(scheda))scheda=ok[0]||'misure';
  $('#mfSchede').hidden=ok.length<2;$$('#mfSchede [data-scheda]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scheda===scheda));
  $('#mfMisure').hidden=scheda!=='misure';$('#mfFormule').hidden=scheda!=='formule';if(scheda==='misure')dipingiMisure();else dipingiFormule()}
$('#mfSchede').addEventListener('click',e=>{const b=e.target.closest('[data-scheda]');if(!b)return;scheda=b.dataset.scheda;store.set('misure-scheda',scheda);dipingiSchede()});
/* ---- misure ---- */
function dipingiMisure(){const ok=tipiOk();if(!ok.includes(tipo))tipo=ok[0];
  $('#mfTipi').innerHTML='';ok.forEach(x=>{const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.tipo=x;b.textContent=t(TIPO[x]);
    b.setAttribute('aria-pressed',x===tipo);$('#mfTipi').appendChild(b)});
  const S=SCALE[tipo];
  /* q e t solo nel peso in C, sopra il kg, senza ×10 */
  const qt=$('#mfQT');qt.hidden=!(S.sopra&&A.fascia()==='c');qt.innerHTML='';
  if(!qt.hidden)S.sopra.forEach(u=>{const s=document.createElement('span');s.className='mfUnita';s.textContent=u;s.dataset.ascolta=t(u==='q'?'strumento.misure.q.aria':'strumento.misure.t.aria');qt.appendChild(s)});
  const sc=$('#mfScala'),n=S.unita.length;sc.style.setProperty('--mf-n',n);sc.innerHTML='';
  S.unita.forEach((u,i)=>{const s=document.createElement('span');s.className='mfUnita'+(u===S.princ?' princ':'')+(u===unita?' ora':'');s.style.gridColumn=`${2*i+1} / span 2`;
    s.style.marginTop=(i*6)+'px';s.textContent=SIGLA[u]||u;s.dataset.ascolta=nomeU(u,'1');s.dataset.u=u;sc.appendChild(s)});
  for(let i=0;i<n-1;i++){const s=document.createElement('span');s.className='mfFreccia';s.style.gridColumn=`${2*i+2} / span 2`;
    s.innerHTML='<span>×10\u202F→</span><span>←\u202F:10</span>';s.dataset.ascolta=t('strumento.misure.freccia.destra')+' '+t('strumento.misure.freccia.sinistra');sc.appendChild(s)}
  const sel=$('#mfUnitaSel');sel.innerHTML='';S.unita.forEach(u=>{const o=document.createElement('option');o.value=u;o.textContent=SIGLA[u]||u;sel.appendChild(o)});
  if(!S.unita.includes(unita)){unita=S.princ;num=null}sel.value=unita;
  $('#mfMonete').hidden=tipo!=='euro';dipingiNumero()}
$('#mfTipi').addEventListener('click',e=>{const b=e.target.closest('[data-tipo]');if(!b)return;tipo=b.dataset.tipo;store.set('misure-tipo',tipo);unita=null;num=null;$('#mfNumero').value='';dipingiMisure()});
function dipingiNumero(){const r=$('#mfRis'),S=SCALE[tipo],i=S.unita.indexOf(unita);r.innerHTML='';
  if(num){pezzi(num).forEach(p=>{const s=document.createElement('span');s.textContent=p.c;if(p.leggero)s.className='leggero';r.appendChild(s)});
    const u=document.createElement('span');u.className='mfRisU';u.textContent=' '+(SIGLA[unita]||unita);r.appendChild(u);r.dataset.ascolta=P(testo(num))+' '+nomeU(unita,testo(num))}
  else delete r.dataset.ascolta;
  $('#mfSinistra').disabled=!num||i<=0;$('#mfDestra').disabled=!num||i>=S.unita.length-1;
  $$('#mfScala .mfUnita').forEach(s=>s.classList.toggle('ora',!!num&&s.dataset.u===unita))}
$('#mfScrivi').addEventListener('submit',e=>{e.preventDefault();const n=leggi($('#mfNumero').value);$('#mfMsg').textContent='';
  if(!n||$('#mfNumero').value.replace(/\D/g,'').length>9){num=null;$('#mfMsg').textContent=t('strumento.misure.numero');dipingiNumero();return}
  num=n;unita=$('#mfUnitaSel').value;dipingiNumero();speak(P(testo(num))+' '+nomeU(unita,testo(num))+'.',{tocco:true})});
$('#mfUnitaSel').onchange=()=>{unita=$('#mfUnitaSel').value;if(num)dipingiNumero()};
/* un passo per tocco: Lu dice il prima e il dopo («Due virgola cinque metri sono venticinque decimetri.») */
function fai(d){if(!num)return;const S=SCALE[tipo],i=S.unita.indexOf(unita),j=i+d;if(j<0||j>=S.unita.length)return;
  const a=testo(num),ua=unita;num=passo(num,d);unita=S.unita[j];$('#mfUnitaSel').value=unita;dipingiNumero();
  const f=t('strumento.misure.voce.cambio',{a:P(a),ua:nomeU(ua,a),b:P(testo(num)),ub:nomeU(unita,testo(num))});
  speak(f.charAt(0).toUpperCase()+f.slice(1),{tocco:true})}
$('#mfSinistra').onclick=()=>fai(-1);$('#mfDestra').onclick=()=>fai(1);
/* monete e banconote */
(function(){const box=$('#mfSoldi');SOLDI.forEach(([n,k])=>{const s=document.createElement('span');s.className='mfSoldo '+(k==='b'?'banconota':'moneta')+(k==='c'?' cent':'');
  s.textContent=k==='c'?n+' c':n+' €';s.dataset.ascolta=k==='c'?(n===1?t('strumento.misure.moneta.cent.uno.aria'):t('strumento.misure.moneta.cent.aria',{n})):t('strumento.misure.moneta.euro.aria',{n});box.appendChild(s)})})();
/* ---- formule ---- */
const svg=d=>`<svg viewBox="0 0 280 180" aria-hidden="true">${d}</svg>`;
function dipingiFormule(){const gr=$('#mfFigure'),det=$('#mfFigura');gr.hidden=!!figura;det.hidden=!figura;
  if(!figura){gr.innerHTML='';FIGURE.forEach(f=>{const b=document.createElement('button');b.type='button';b.className='mfFig';b.dataset.fig=f.id;
      b.innerHTML=svg(f.disegno)+'<span></span>';b.lastChild.textContent=t(f.nome);gr.appendChild(b)});return}
  const f=FIGURE.find(x=>x.id===figura);$('#mfFigNome').textContent=t(f.nome);$('#mfFigDisegno').innerHTML=svg(f.disegno);
  const riga=x=>{const p=document.createElement('p');p.className='mfFormula';p.dataset.ascolta=t(x.v);p.textContent=t(x.t);
    if(x.n){const s=document.createElement('small');s.textContent='('+t(x.n)+')';p.appendChild(s)}return p};
  const fl=$('#mfFormuleFig');fl.innerHTML='';f.formule.forEach(x=>fl.appendChild(riga(x)));
  const inv=$('#mfInverse'),il=$('#mfInverseFig');il.innerHTML='';f.inverse.forEach(x=>il.appendChild(riga(x)));
  inv.hidden=!f.inverse.length||store.get('misure-inverse',true)===false;inv.open=false}
$('#mfFigure').addEventListener('click',e=>{const b=e.target.closest('[data-fig]');if(!b)return;figura=b.dataset.fig;dipingiFormule();$('#mfFigTutte').focus()});
$('#mfFigTutte').onclick=()=>{const era=figura;figura=null;dipingiFormule();const b=$(`#mfFigure [data-fig="${era}"]`);if(b)b.focus()};
/* Per i grandi: tipi di misura da mostrare (almeno uno) e formule inverse */
LuStrumenti.registra({id:'misure',impostazioni:(el,app)=>{
  const p=document.createElement('p');p.className='muted';p.id='gImp-misure-tipi';p.textContent=t('grandi.strumenti.misure.tipi');
  const g=document.createElement('div');g.className='seg';g.setAttribute('role','group');g.setAttribute('aria-labelledby',p.id);
  const dip=()=>{const ok=tipiOk();[...g.children].forEach(b=>b.setAttribute('aria-pressed',ok.includes(b.dataset.v)))};
  TIPI.forEach(x=>{const b=document.createElement('button');b.type='button';b.dataset.v=x;b.textContent=t(TIPO[x]);
    b.onclick=()=>{const ok=tipiOk(),nuovi=ok.includes(x)?ok.filter(y=>y!==x):TIPI.filter(y=>ok.includes(y)||y===x);if(nuovi.length)store.set('misure-tipi',nuovi);dip()};g.appendChild(b)});
  el.append(p,g);dip();
  app.sceltaGrandi(el,t('grandi.strumenti.misure.inverse'),'misure-inverse',[[true,t('grandi.strumenti.si')],[false,t('grandi.strumenti.no')]],true)}});
/* apertura: l'ultima scheda e l'ultimo tipo; il numero di «Cambia misura» non si salva. M1 una volta per sessione */
A.alApri('misure',()=>{num=null;figura=null;$('#mfNumero').value='';$('#mfMsg').textContent='';dipingiSchede();
  if(!salutato){salutato=true;speak(t('strumento.misure.benvenuto'),{tocco:true,lu:true})}});
});
})(typeof globalThis!=='undefined'?globalThis:this);
