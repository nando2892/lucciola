/* Linea dei numeri (spec-strumenti-v2 §7, disegno linea-numeri.svg e note di Sofia §7; LUC-237).
   Il modello (LuLinea: tratti, salti, striscia) è a parte dall'interfaccia e si prova con node (tools/prova-linea.mjs).
   Il bambino sceglie dove partire (tocco, frecce ‹ ›, tastiera, «Scrivi il numero»), la grandezza del salto e Avanti / Indietro:
   un salto per tocco, con l'arco e la scritta "+10" che restano fino a «Ricomincia». Linea navy, segnaposto triangolo (mai una
   lucciola), niente conteggi né gare. Si salva solo il tratto scelto (lu-linea-tratto); l'adulto può scegliere quello iniziale
   con la stessa chiave. Fase 1 senza decimali */
(function(g){
/* §7.4: tacche (unità, medie, alte), numeri scritti, salti; `fin` = numeri che si vedono insieme sul telefono (Sofia) */
const TRATTI={
  '0-10':{min:0,max:10,fin:10,unit:1,medie:0,alte:5,numeri:1,salti:[1,2]},
  '0-20':{min:0,max:20,fin:20,unit:1,medie:5,alte:10,numeri:1,salti:[1,2,5,10]},
  '0-100':{min:0,max:100,fin:40,unit:1,medie:5,alte:10,numeri:10,salti:[1,2,5,10]},
  '0-1000':{min:0,max:1000,fin:400,unit:10,medie:50,alte:100,numeri:100,salti:[10,50,100]},
  '-20-20':{min:-20,max:20,fin:20,unit:1,medie:5,alte:0,zero:true,numeri:1,salti:[1,2,5,10]}};
/* su 0-1000 «Guarda da vicino» mostra un tratto di 100 con le tacche ogni 1 e il salto da 1 */
const VICINO={fin:100,unit:1,medie:5,alte:10,numeri:10,salti:[1,10,50,100]};
const FASCE={a:['0-10','0-20'],b:['0-10','0-20','0-100'],c:['0-10','0-20','0-100','0-1000','-20-20']};
const INIZIO={a:'0-20',b:'0-100',c:'0-1000'};
function crea(id,vicino=false){const T={...TRATTI[id],...(vicino&&id==='0-1000'?VICINO:{}),id,vicino:vicino&&id==='0-1000'};
  const st={pos:T.min,partenza:T.min,salti:[]};
  /* tocco o numero scritto: il numero più vicino sulla linea; fuori dalla linea → {fuori} */
  function vai(n,{arrotonda=true}={}){if(arrotonda)n=Math.round(n/T.unit)*T.unit;
    if(n<T.min||n>T.max)return{fuori:true};st.pos=st.partenza=n;st.salti=[];return{pos:n}}
  /* un salto: si ferma all'ultimo numero se esce; sotto lo zero su una linea che parte da 0 → L3, altrimenti L2 */
  function salta(s,verso){let a=st.pos+verso*s,msg=null;
    if(a>T.max){a=T.max;msg='fine'}else if(a<T.min){a=T.min;msg=T.min===0?'zero':'fine'}
    if(a===st.pos)return{pos:a,msg,fermo:true};
    st.salti.push({da:st.pos,a,s,verso});st.pos=a;return{pos:a,msg}}
  /* striscia: "23 → +10 → +10 → +10 → 53" e gruppi per la voce: [{n:3,s:10,verso:1}] */
  function striscia(){if(!st.salti.length)return null;const gruppi=[];
    for(const j of st.salti){const u=gruppi[gruppi.length-1];if(u&&u.s===j.s&&u.verso===j.verso)u.n++;else gruppi.push({n:1,s:j.s,verso:j.verso})}
    return{da:st.partenza,a:st.pos,passi:st.salti.map(j=>(j.verso>0?'+':'−')+j.s),gruppi}}
  function ricomincia(){st.partenza=st.pos;st.salti=[]}
  return{T,st,vai,salta,striscia,ricomincia,sposta:d=>vai(st.pos+d*T.unit,{arrotonda:false})}}
const api={TRATTI,FASCE,INIZIO,crea};g.LuLinea=api;if(typeof module==='object'&&module.exports)module.exports=api;

/* ---- interfaccia: la vista data-tool="linea" in app.html ---- */
if(typeof window==='undefined')return;
(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,t,store,speak}=A,P=A.numeri.inParole;
const NS='http://www.w3.org/2000/svg',W=320,PAD=16,Y=74;
const scr=n=>(n<0?'−':'')+Math.abs(n),dici=n=>P(n);
let L=null,ws=0,salto=null,salutato=false;
const svg=$('#lSvg'),mappa=$('#lMappa');
const tratti=()=>FASCE[A.fascia()]||FASCE.b;
const px=()=>(W-2*PAD)/L.T.fin,xDi=n=>PAD+(n-ws)*px();
function nuovo(id,vicino=false,pos=null){L=crea(id,vicino);if(pos!=null&&pos>=L.T.min&&pos<=L.T.max)L.vai(pos);
  if(!L.T.salti.includes(salto))salto=L.T.salti.includes(10)?10:L.T.salti[L.T.salti.length-1];ws=L.T.min;segui(true);dipingiComandi();dipingi()}
/* la finestra segue il segnaposto (sulle linee lunghe si vede un pezzo) */
function segui(centra){const T=L.T;if(T.max-T.min<=T.fin){ws=T.min;return}
  if(centra||L.st.pos<ws||L.st.pos>ws+T.fin)ws=L.st.pos-T.fin/2;ws=Math.max(T.min,Math.min(T.max-T.fin,Math.round(ws/T.unit)*T.unit))}
const el=(n,a,txt)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e};
function dipingi(anima){const T=L.T,p=px();svg.innerHTML='';
  svg.appendChild(el('line',{x1:PAD-8,y1:Y,x2:W-PAD+8,y2:Y,class:'lRiga'}));
  /* numeri scritti: con meno di 24 px tra due numeri, uno sì e uno no più in basso, così non si toccano */
  const sfalsa=T.numeri*p<24,fs=T.numeri*p<18?13:16;
  for(let n=Math.ceil(ws/T.unit)*T.unit;n<=ws+T.fin+1e-9;n+=T.unit){const x=xDi(n),alta=(T.alte&&n%T.alte===0)||(T.zero&&n===0),media=!alta&&T.medie&&n%T.medie===0;
    const h=alta?22:media?14:8;svg.appendChild(el('line',{x1:x,y1:Y-h/2,x2:x,y2:Y+h/2,class:'lTacca'+(alta?' alta':'')+(T.zero&&n===0?' zero':'')}));
    if(n%T.numeri===0)svg.appendChild(el('text',{x,y:Y+28+(sfalsa&&(n/T.numeri)%2?16:0),'font-size':fs,class:'lNum'},scr(n)))}
  /* archi dei salti con la scritta in un ovale bianco */
  L.st.salti.forEach((j,i)=>{const x1=xDi(j.da),x2=xDi(j.a);if(Math.max(x1,x2)<0||Math.min(x1,x2)>W)return;
    const top=Y-22-Math.min(30,Math.abs(x2-x1)/2),m=(x1+x2)/2,d=`M${x1} ${Y-12} Q${m} ${top-14} ${x2} ${Y-12}`;
    const a=el('path',{d,class:'lArco'});svg.appendChild(a);
    if(anima&&i===L.st.salti.length-1&&!A.calmo()){const l=a.getTotalLength();a.style.strokeDasharray=l;a.style.strokeDashoffset=l;a.getBoundingClientRect();a.style.transition='stroke-dashoffset .3s';a.style.strokeDashoffset=0}
    const lab=(j.verso>0?'+':'−')+j.s,lw=14+lab.length*10;
    svg.appendChild(el('rect',{x:m-lw/2,y:top-24,width:lw,height:22,rx:11,class:'lOvale'}));svg.appendChild(el('text',{x:m,y:top-7,class:'lSalto'},lab))});
  /* segnaposto: triangolo navy con la punta sulla linea */
  const xs=xDi(L.st.pos);svg.appendChild(el('path',{d:`M${xs-9} ${Y-30} L${xs+9} ${Y-30} L${xs} ${Y-14} Z`,class:'lPosto'}));
  svg.setAttribute('aria-valuemin',T.min);svg.setAttribute('aria-valuemax',T.max);svg.setAttribute('aria-valuenow',L.st.pos);
  svg.setAttribute('aria-valuetext',dici(L.st.pos));
  $('#lPos').textContent=scr(L.st.pos);$('#lPos').dataset.ascolta=dici(L.st.pos);
  /* striscia dei salti */
  const s=L.striscia(),b=$('#lStriscia');b.hidden=!s;if(s)b.textContent=[scr(s.da),...s.passi,scr(s.a)].join(' → ');
  dipingiMappa()}
/* linea piccola intera (Sofia): tacche delle decine, riquadro sul pezzo che si vede, triangolino sul segnaposto */
function dipingiMappa(){const T=L.T,lunga=T.max-T.min>T.fin;mappa.hidden=!lunga;if(!lunga)return;
  const k=(W-2*PAD)/(T.max-T.min),x=n=>PAD+(n-T.min)*k,s=mappa.querySelector('svg');s.innerHTML='';
  s.appendChild(el('line',{x1:PAD,y1:26,x2:W-PAD,y2:26,class:'lRiga'}));
  const passo=(T.max-T.min)/10;for(let n=T.min;n<=T.max;n+=passo)s.appendChild(el('line',{x1:x(n),y1:20,x2:x(n),y2:32,class:'lTacca'}));
  s.appendChild(el('rect',{x:x(ws),y:6,width:T.fin*k,height:32,rx:6,class:'lPezzo'}));
  s.appendChild(el('path',{d:`M${x(L.st.pos)-6} 8 L${x(L.st.pos)+6} 8 L${x(L.st.pos)} 18 Z`,class:'lPosto'}));
  mappa.setAttribute('aria-valuemin',T.min);mappa.setAttribute('aria-valuemax',T.max-T.fin);mappa.setAttribute('aria-valuenow',ws);
  mappa.setAttribute('aria-valuetext',t('strumento.linea.pezzo.aria',{a:scr(ws),b:scr(ws+T.fin)}))}
const nomeTratto=id=>t({'0-10':'strumento.linea.tratto.0-10','0-20':'strumento.linea.tratto.0-20','0-100':'strumento.linea.tratto.0-100','0-1000':'strumento.linea.tratto.0-1000','-20-20':'strumento.linea.tratto.-20-20'}[id]);
/* Per i grandi: il tratto all'inizio, con la stessa chiave della scelta del bambino (lu-linea-tratto) */
LuStrumenti.registra({id:'linea',impostazioni:(el,app)=>app.sceltaGrandi(el,t('grandi.strumenti.linea.tratto'),'linea-tratto',
  tratti().map(id=>[id,nomeTratto(id)]),INIZIO[app.fascia()]||'0-100')});
function dipingiComandi(){const T=L.T;
  $('#lTratti').innerHTML='';for(const id of tratti()){const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.tratto=id;
    b.textContent=nomeTratto(id);
    b.setAttribute('aria-pressed',id===T.id);$('#lTratti').appendChild(b)}
  $('#lSalti').innerHTML='';for(const s of T.salti){const b=document.createElement('button');b.type='button';b.className='chip';b.dataset.salto=s;b.textContent='+'+s;
    b.setAttribute('aria-label',t('strumento.linea.salto.aria',{s}));b.setAttribute('aria-pressed',s===salto);$('#lSalti').appendChild(b)}
  $('#lVicino').hidden=T.id!=='0-1000';$('#lVicino').setAttribute('aria-pressed',T.vicino);
  $('#lVicino').textContent=t(T.vicino?'strumento.linea.lontano':'strumento.linea.vicino')}
const msg=(k,cambia)=>{const m=$('#lMsg');m.textContent=k?t(k):'';$('#lCambia').hidden=!cambia;if(k)speak(t(k),{tocco:true,lu:true})};
/* il tratto più lungo della fascia, per «Cambia tratto» dopo L2 */
const piuLungo=()=>{const tr=tratti().filter(id=>id!=='-20-20'),i=tr.indexOf(L.T.id);return i>=0&&i<tr.length-1?tr[i+1]:null};
function vaiA(n,dice=true){msg(null);const r=L.vai(n);if(r.fuori){msg('strumento.linea.fine',!!piuLungo());return}segui();dipingi();if(dice)speak(dici(L.st.pos),{tocco:true})}
/* tocco sulla linea o trascinamento col dito per scorrere */
let giu=null;
svg.addEventListener('pointerdown',e=>{giu={x:e.clientX,ws,mosso:false};svg.setPointerCapture&&svg.setPointerCapture(e.pointerId)});
svg.addEventListener('pointermove',e=>{if(!giu)return;const dx=e.clientX-giu.x;if(Math.abs(dx)>8)giu.mosso=true;
  if(giu.mosso&&L.T.max-L.T.min>L.T.fin){const k=W/svg.getBoundingClientRect().width;ws=Math.max(L.T.min,Math.min(L.T.max-L.T.fin,giu.ws-dx*k/px()));dipingi()}});
svg.addEventListener('pointerup',e=>{const g0=giu;giu=null;if(!g0||g0.mosso)return;
  const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width;vaiA(Math.max(L.T.min,Math.min(L.T.max,ws+(x-PAD)/px())))});
/* tastiera (cursore): frecce di un'unità, Pagina su/giù di 10, Inizio e Fine */
svg.addEventListener('keydown',e=>{const u=L.T.unit,d={ArrowRight:u,ArrowUp:u,ArrowLeft:-u,ArrowDown:-u,PageUp:10*u,PageDown:-10*u}[e.key];
  if(d!=null){e.preventDefault();vaiA(Math.max(L.T.min,Math.min(L.T.max,L.st.pos+d)))}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();vaiA(e.key==='Home'?L.T.min:L.T.max)}});
$('#lPrima').onclick=()=>{if(L.st.pos-L.T.unit<L.T.min){msg(L.T.min===0?'strumento.linea.zero':'strumento.linea.fine');return}vaiA(L.st.pos-L.T.unit)};
$('#lDopo').onclick=()=>{if(L.st.pos+L.T.unit>L.T.max){msg('strumento.linea.fine',!!piuLungo());return}vaiA(L.st.pos+L.T.unit)};
/* linea piccola: tocco = va lì; frecce = mezzo pezzo */
function aMappa(nws){const T=L.T;ws=Math.max(T.min,Math.min(T.max-T.fin,Math.round(nws/T.unit)*T.unit));dipingi()}
mappa.addEventListener('click',e=>{const r=mappa.getBoundingClientRect(),T=L.T,x=(e.clientX-r.left)*W/r.width;aMappa(T.min+(x-PAD)/((W-2*PAD)/(T.max-T.min))-T.fin/2)});
mappa.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();aMappa(ws+d*L.T.fin/2)}});
/* salti */
$('#lSalti').addEventListener('click',e=>{const b=e.target.closest('[data-salto]');if(!b)return;salto=+b.dataset.salto;dipingiComandi()});
function salta(verso){msg(null);const r=L.salta(salto,verso);
  if(r.msg){const k=r.msg==='zero'?'strumento.linea.zero':'strumento.linea.fine';segui();dipingi(true);
    if(!r.fermo)speak(dici(r.pos),{tocco:true,onend:()=>msg(k,r.msg==='fine'&&!!piuLungo())});else msg(k,r.msg==='fine'&&!!piuLungo());return}
  segui();dipingi(true);speak(dici(r.pos),{tocco:true})}
$('#lAvanti').onclick=()=>salta(1);$('#lIndietro').onclick=()=>salta(-1);
/* striscia: Lu la legge («Da ventitré, tre salti da dieci: cinquantatré.») */
function voceStriscia(){const s=L.striscia();if(!s)return'';
  const pezzi=s.gruppi.map(g=>t(g.verso>0?(g.n>1?'strumento.linea.striscia.avanti.tanti':'strumento.linea.striscia.avanti.uno'):(g.n>1?'strumento.linea.striscia.indietro.tanti':'strumento.linea.striscia.indietro.uno'),{n:dici(g.n),s:dici(g.s)}));
  return t('strumento.linea.striscia.voce',{a:dici(s.da),salti:pezzi.join(t('strumento.linea.striscia.poi')),b:dici(s.a)})}
$('#lStriscia').onclick=()=>A.ascolta(voceStriscia(),$('#lStriscia'));
$('#lRicomincia').onclick=()=>{msg(null);L.ricomincia();dipingi()};
/* tratti */
function cambiaTratto(id){msg(null);store.set('linea-tratto',id);nuovo(id,false,L.st.pos)}
$('#lTratti').addEventListener('click',e=>{const b=e.target.closest('[data-tratto]');if(b)cambiaTratto(b.dataset.tratto)});
$('#lCambia').onclick=()=>{const id=piuLungo();if(id)cambiaTratto(id)};
$('#lVicino').onclick=()=>{msg(null);nuovo(L.T.id,!L.T.vicino,L.st.pos)};
/* «Scrivi il numero»: il segnaposto ci va e la linea scorre fin lì; fuori dalla linea → L2 */
$('#lScrivi').addEventListener('submit',e=>{e.preventDefault();const v=$('#lNumero').value.trim().replace('−','-');
  if(!/^-?\d+$/.test(v))return;const n=+v;
  if(n<L.T.min||n>L.T.max){msg('strumento.linea.fine',!!piuLungo());return}
  if(n%L.T.unit&&L.T.id==='0-1000'&&!L.T.vicino){nuovo('0-1000',true,n);speak(dici(n),{tocco:true});return}
  L.vai(n,{arrotonda:false});segui(true);dipingi();speak(dici(n),{tocco:true})});
/* apertura: il tratto salvato se è della fascia, altrimenti quello della fascia; Lu dice L1 la prima volta nella sessione */
A.alApri('linea',()=>{const sv=store.get('linea-tratto',null);msg(null);$('#lNumero').value='';
  nuovo(sv&&tratti().includes(sv)?sv:INIZIO[A.fascia()]||'0-100');
  if(!salutato){salutato=true;speak(t('strumento.linea.parti'),{tocco:true,lu:true})}});
});
})(typeof globalThis!=='undefined'?globalThis:this);
