/* Incolonnare (spec-strumenti-v2 §9, decisioni LUC-240, disegno incolonnare.svg e note di Sofia §9; LUC-237).
   Il modello (LuColonna: limiti per fascia, schema, passi) è a parte dall'interfaccia e si prova con node (tools/prova-colonna.mjs).
   Lo strumento mette le cifre nella colonna giusta e guida da destra a sinistra; NON scrive mai il risultato, i riporti o i prestiti
   e non dice mai se una cifra è giusta (IC3). Nulla si salva tranne l'ultima operazione scelta (lu-colonna-op).
   Impostazioni dell'adulto (Per i grandi, Matteo): lu-colonna-segnaposto '-' | '0' (all'inizio '-'), lu-colonna-controlla true | false */
(function(g){
/* §9.4: limiti per fascia */
const LIMITI={a:{piu:99,molt:null,dec:false},b:{piu:9999,molt:{primo:999,cifre:1},dec:false},c:{piu:999999,molt:{primo:9999,cifre:2},dec:{intera:999,cifre:2}}};
/* colonne da destra: unità, decine, centinaia, migliaia, decine e centinaia di migliaia, milioni (999 999 + 1) */
const INTERE=['u','da','h','k','dak','hk','m'],DECIMALI=['d','c'];
const parti=s=>{const [i,d='']=String(s).split(',');return{i:i.replace(/^0+(?=\d)/,''),d}};
/* può il bambino scrivere la cifra k (o la virgola) nel numero `quale` (0 sopra, 1 sotto)? → true | 'lungo' | false */
function puoScrivere(fascia,op,quale,testo,k){const L=LIMITI[fascia]||LIMITI.b,p=parti(testo),conV=testo.includes(',');
  if(k===','){if(!L.dec||op==='x'||conV)return false;if(+p.i>L.dec.intera)return'lungo';return true}
  if(op==='x'){if(!L.molt)return false;if(quale===1)return(testo+k).replace(/^0+/,'').length<=L.molt.cifre?true:'lungo';return +(testo+k)<=L.molt.primo?true:'lungo'}
  if(conV)return p.d.length<L.dec.cifre?true:'lungo';
  const n=+(testo+k);if(n>L.piu)return'lungo';return true}
/* valore come intero scalato (per confrontare 7,3 e 2,45) */
const scala=(s,dec)=>{const p=parti(s);return BigInt(p.i+(p.d.padEnd(dec,'0')))};
/* schema: colonne (da sinistra), righe di cifre, passi da destra a sinistra. {errore:'sopra'} se in − il numero sotto è più grande */
function costruisci(op,a,b,opz={}){const pa=parti(a),pb=parti(b),dec=op==='x'?0:Math.max(pa.d.length,pb.d.length);
  if(op==='-'&&scala(a,dec)<scala(b,dec))return{errore:'sopra'};
  const lenI=op==='x'?pa.i.length+pb.i.length:Math.max(pa.i.length,pb.i.length)+(op==='+'?1:0);
  const intere=INTERE.slice(0,lenI).reverse(),decimali=DECIMALI.slice(0,dec);
  const cols=[...intere.map(id=>({id,tipo:'cifra'})),...(dec?[{id:'virgola',tipo:'virgola'}]:[]),...decimali.map(id=>({id,tipo:'cifra'}))];
  const iDi=id=>cols.findIndex(c=>c.id===id);
  /* una riga con il numero allineato: parte intera a destra delle intere, decimali dopo la virgola; zeri leggeri dove manca una cifra */
  function riga(p){const r=cols.map(()=>null);[...p.i].reverse().forEach((d,j)=>{r[iDi(INTERE[j])]={v:d}});
    decimali.forEach((id,j)=>{r[iDi(id)]=j<p.d.length?{v:p.d[j]}:{v:'0',leggero:true}});if(dec)r[iDi('virgola')]={v:','};return r}
  const righe={a:riga(pa),b:riga(pb)};
  const daDestra=cols.map((c,i)=>i).filter(i=>cols[i].tipo==='cifra').reverse();
  const cifra=(r,i)=>r[i]?r[i].v:null;
  let passi=[];
  if(op!=='x')passi=daDestra.map(i=>({riga:'ris',col:i,tipo:op==='+'?'piu':'meno',a:cifra(righe.a,i),b:cifra(righe.b,i)}));
  else{const nA=pa.i.length,bU=pb.i[pb.i.length-1],due=pb.i.length===2;
    /* prima riga: le cifre del primo numero per le unità del secondo (più la colonna del riporto) */
    const prima=daDestra.slice(0,nA+1).map(i=>({riga:due?'p1':'ris',col:i,tipo:'per',a:cifra(righe.a,i),b:bU}));
    passi=prima;
    if(due){const bD=pb.i[0];
      /* seconda riga: segnaposto sotto le unità, poi le cifre del primo numero per le decine, spostate di un posto */
      const seconda=daDestra.slice(1,nA+2).map((i,j)=>({riga:'p2',col:i,tipo:'per',a:cifra(righe.a,daDestra[j]),b:bD}));
      passi=[...prima,...seconda,...daDestra.map(i=>({riga:'ris',col:i,tipo:'somma'}))]}}
  const segnaposto=op==='x'&&pb.i.length===2?{riga:'p2',col:daDestra[0],v:opz.segnaposto==='0'?'0':'−'}:null;
  return{op,a,b,cols,righe,passi,segnaposto,dec,
    piccole:cols.filter(c=>c.tipo==='cifra').length>5,/* IC9: più di 5 colonne → caselle da 44 per tutto lo schema */
    righeRis:op==='x'&&pb.i.length===2?['p1','p2','ris']:['ris']}}
const api={LIMITI,INTERE,puoScrivere,costruisci};g.LuColonna=api;if(typeof module==='object'&&module.exports)module.exports=api;
/* ---- interfaccia: la vista data-tool="colonna" in app.html ---- */
if(typeof window==='undefined')return;
(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,$$,t,store,speak}=A,P=A.numeri.inParole;
const NOME={u:'strumento.colonna.col.u',da:'strumento.colonna.col.da',h:'strumento.colonna.col.h',k:'strumento.colonna.col.k',dak:'strumento.colonna.col.dak',
  hk:'strumento.colonna.col.hk',m:'strumento.colonna.col.m',d:'strumento.colonna.col.d',c:'strumento.colonna.col.c'};
const LETTERA={u:'u',da:'da',h:'h',k:'k',dak:'dak',hk:'hk',m:'M',d:'d',c:'c',virgola:''};
const SEGNO={'+':'+','-':'−','x':'×'};
const OPNOME={'+':'strumento.colonna.op.addizione','-':'strumento.colonna.op.sottrazione','x':'strumento.colonna.op.moltiplicazione'};
const VOCE={piu:'strumento.colonna.voce.piu',meno:'strumento.colonna.voce.meno',per:'strumento.colonna.voce.per',somma:'strumento.colonna.voce.piu'};
let op=store.get('colonna-op','+'),num=['',''],sel=0,S=null,passo=-1,scritto={},casella=null,salutato=false,fase='numeri';
const fascia=()=>LIMITI[A.fascia()]?A.fascia():'b';
const msg=(k,dici=true)=>{$('#icMsg').textContent=k?t(k):'';if(k&&dici)speak(t(k),{tocco:true,lu:true})};
/* ---- 1. operazione e numeri ---- */
function dipingiOps(){$$('#icOps [data-op]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.op===op);b.hidden=b.dataset.op==='x'&&!LIMITI[fascia()].molt});
  $('#icTasti [data-k=","]').hidden=!(LIMITI[fascia()].dec&&op!=='x')}
function dipingiNumeri(){$('#icNumeri').hidden=fase!=='numeri';['icA','icB'].forEach((id,i)=>{const b=$('#'+id);b.querySelector('.icVal').textContent=num[i]||' ';
  b.setAttribute('aria-pressed',sel===i)});$('#icB .icSegno').textContent=SEGNO[op]}
$('#icOps').addEventListener('click',e=>{const b=e.target.closest('[data-op]');if(!b)return;op=b.dataset.op;store.set('colonna-op',op);nuova();speak(t(OPNOME[op]),{tocco:true})});
$('#icA').onclick=()=>{sel=0;dipingiNumeri()};$('#icB').onclick=()=>{sel=1;dipingiNumeri()};
function nuova(){fase='numeri';num=['',''];sel=0;S=null;passo=-1;scritto={};casella=null;msg(null,false);$('#icScambia').hidden=true;
  $('#icSchema').innerHTML='';$('#icProm').textContent='';$('#icFine').hidden=true;$('#icAvanti').hidden=false;dipingiOps();dipingiNumeri()}
/* ---- 2. lo schema ---- */
function costruisciSchema(){msg(null,false);const r=costruisci(op,num[0],num[1],{segnaposto:store.get('colonna-segnaposto','-')});
  if(r.errore){$('#icScambia').hidden=false;msg('strumento.colonna.sopra');return}
  S=r;fase='passi';scritto={};dipingiNumeri();disegna();
  $('#icProm').textContent=[op==='+'?t('strumento.colonna.riporto'):op==='-'?t('strumento.colonna.prestito'):'',S.dec?t('strumento.colonna.virgola'):''].filter(Boolean).join(' ');
  vaiPasso(0)}
$('#icScambia').onclick=()=>{num=[num[1],num[0]];$('#icScambia').hidden=true;costruisciSchema()};
const k=(r,c)=>r+':'+c;
function disegna(){const g=$('#icSchema'),n=S.cols.length;g.innerHTML='';g.classList.toggle('stretto',S.piccole);
  g.style.gridTemplateColumns=`var(--ic-segno) ${S.cols.map(c=>c.tipo==='virgola'?'var(--ic-virgola)':'var(--ic-cella)').join(' ')}`;
  const tinta=c=>' t-'+S.cols[c].id;
  const cella=(html,cls,c,extra='')=>`<span class="${cls}${c!=null?tinta(c):''}" data-c="${c!=null?c:''}"${extra}>${html}</span>`;
  /* la casella tratteggiata sta dentro una cella con la tinta, così la colonna resta colorata per tutta l'altezza */
  const box=(r,c,cls,aria)=>`<span class="icPosto${tinta(c)}" data-c="${c}"><button type="button" class="icBox ${cls}${tinta(c)}" data-r="${r}" data-c="${c}" aria-label="${aria}"></button></span>`;
  const nomeCol=c=>t(NOME[S.cols[c].id]);
  let h=cella('','icVuota icAngolo',null);S.cols.forEach((c,i)=>{h+=cella(LETTERA[c.id],'icLettera',i,c.tipo==='cifra'?` data-ascolta="${nomeCol(i)}"`:'')});
  /* caselle tratteggiate sopra il primo numero: riporto (+, ×) o prestito (−) */
  const sopra=op==='-'?'pr':'rp',ariaSopra=op==='-'?'strumento.colonna.casella.prestito.aria':'strumento.colonna.casella.riporto.aria';
  h+=cella('','icVuota',null);S.cols.forEach((c,i)=>{const cifra=c.tipo==='cifra',ok=op==='-'?cifra&&S.righe.a[i]:cifra&&i<n-1;
    h+=ok?box(sopra,i,'icSopra',t(ariaSopra,{col:nomeCol(i)})):cella('','icVuota',i)});
  const numero=(r,segno)=>{let x=cella(segno||'','icSegnoCella',null);S.righe[r].forEach((v,i)=>{x+=cella(v?v.v:'','icCifra'+(r==='a'?' icTop':'')+(v&&v.leggero?' leggero':''),i)});return x};
  h+=numero('a');h+=numero('b',SEGNO[op]);
  const ris=(r,linea)=>{let x=cella('',linea?'icVuota linea':'icVuota',null);S.cols.forEach((c,i)=>{
    if(c.tipo==='virgola')x+=cella(',','icCifra'+(linea?' linea':''),i);
    else if(S.segnaposto&&r===S.segnaposto.riga&&i===S.segnaposto.col)x+=cella(S.segnaposto.v,'icCifra leggero segnaposto'+(linea?' linea':''),i);
    else x+=`<button type="button" class="icBox icRis${linea?' linea':''}${tinta(i)}" data-r="${r}" data-c="${i}" aria-label="${t('strumento.colonna.casella.risultato.aria',{col:nomeCol(i)})}"></button>`});return x};
  if(S.righeRis.length===3){h+=cella('','icVuota',null);S.cols.forEach((c,i)=>{h+=c.tipo==='cifra'&&i<n-1?box('rs',i,'icSopra',t('strumento.colonna.casella.riporto.aria',{col:nomeCol(i)})):cella('','icVuota',i)});
    h+=ris('p1',true);h+=ris('p2');h+=ris('ris',true)}
  else h+=ris('ris',true);
  g.innerHTML=h+'<div class="icCornice" aria-hidden="true"></div>';
  /* se a 56 non ci sta (per esempio con la virgola a 360 px), le colonne si toccano: le caselle restano da 56 */
  g.classList.remove('unito');if(g.scrollWidth>g.clientWidth)g.classList.add('unito');rinfresca()}
/* le cifre scritte dal bambino; la cifra sopra con il prestito si segna leggera */
function rinfresca(){$$('#icSchema [data-r]').forEach(b=>{const v=scritto[k(b.dataset.r,b.dataset.c)]||'';b.textContent=v;
    b.classList.toggle('scelta',casella===k(b.dataset.r,b.dataset.c))});
  $$('#icSchema .icTop').forEach(c=>{c.classList.toggle('barrata',!!scritto[k('pr',c.dataset.c)])})}
/* contorno giallo fermo sulla colonna del passo */
function cornice(c){const f=$('#icSchema .icCornice');if(c==null){f.hidden=true;return}f.hidden=false;
  const celle=$$(`#icSchema [data-c="${c}"]`),g=$('#icSchema').getBoundingClientRect(),a=celle[0].getBoundingClientRect(),z=celle[celle.length-1].getBoundingClientRect();
  Object.assign(f.style,{left:a.left-g.left+'px',top:a.top-g.top+'px',width:a.width+'px',height:z.bottom-a.top+'px'})}
function voce(p){const nome=t(NOME[S.cols[p.col].id]);let a=p.a,b=p.b;
  if(p.tipo==='somma'){a=scritto[k('p1',p.col)]||'0';b=S.segnaposto&&p.col===S.segnaposto.col?'0':(scritto[k('p2',p.col)]||'0')}
  if(a==null&&b==null)return nome+'.';
  return t(VOCE[p.tipo],{col:nome,a:P(a==null?'0':a),b:P(b==null?'0':b)})}
function vaiPasso(i){passo=i;const p=S.passi[i];if(!p){fine();return}
  cornice(p.col);casella=k(p.riga,p.col);rinfresca();
  const primaP2=p.riga==='p2'&&(i===0||S.passi[i-1].riga!=='p2');
  speak((primaP2?t('strumento.colonna.segnaposto')+' ':'')+voce(p),{tocco:true});$('#icAvanti').hidden=false}
function fine(){fase='fine';cornice(null);casella=null;rinfresca();$('#icAvanti').hidden=true;$('#icFine').hidden=false;
  $('#icControlla').hidden=store.get('colonna-controlla',true)===false}
$('#icSchema').addEventListener('click',e=>{if(fase!=='passi')return;const b=e.target.closest('[data-r]');
  if(b){casella=k(b.dataset.r,b.dataset.c);rinfresca();return}
  /* tocco su una colonna: il passo di quella colonna nella riga che si sta facendo */
  const c=e.target.closest('[data-c]');if(!c||c.dataset.c==='')return;const col=+c.dataset.c,ora=S.passi[passo];
  const j=S.passi.findIndex(p=>p.col===col&&(!ora||p.riga===ora.riga));if(j>=0&&j!==passo)vaiPasso(j)});
/* ---- tastierino: numeri all'inizio, poi le caselle ---- */
$('#icTasti').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const kk=b.dataset.k;
  if(fase==='numeri'){msg(null,false);
    if(kk==='back'){num[sel]=num[sel].slice(0,-1);dipingiNumeri();return}
    const r=puoScrivere(fascia(),op,sel,num[sel],kk);if(r==='lungo'){msg('strumento.colonna.lungo');return}if(!r)return;
    num[sel]=kk===','?(num[sel]||'0')+',':num[sel]==='0'?kk:num[sel]+kk;dipingiNumeri();return}
  if(fase!=='passi'||!casella||kk===',')return;
  if(kk==='back'){delete scritto[casella];rinfresca();return}
  const v=scritto[casella]||'',max=casella.startsWith('pr:')?2:1;
  /* la casella tiene una cifra sola (il prestito due: il 3 che diventa 13); nell'addizione Lu ricorda il riporto */
  if(v.length>=max){if(op==='+'&&casella.startsWith('ris:'))msg('strumento.colonna.riporto');return}
  scritto[casella]=v+kk;rinfresca()});
$('#icAvanti').onclick=()=>{if(fase==='numeri'){if(sel===0&&num[0]){sel=1;dipingiNumeri();return}if(num[0]&&num[1])costruisciSchema();else{sel=num[0]?1:0;dipingiNumeri()}return}
  if(fase==='passi')vaiPasso(passo+1)};
$('#icNuova').onclick=()=>{nuova();$('#icA').focus()};
/* Passi del problema (§13, PP7): apre Incolonnare con i numeri delle carte già scritti; il bambino tocca Avanti.
   La divisione qui non c'è: resta l'ultima operazione scelta */
window.LuColonnaScrivi=(o,a,b)=>{if(SEGNO[o]&&(o!=='x'||LIMITI[fascia()].molt))op=o;nuova();num=[String(a||''),String(b||'')];sel=num[0]?1:0;dipingiNumeri()};
$('#icControlla').onclick=()=>{const seq=num[0]+op+num[1];A.tool('calc');if(window.LuCalcScrivi)window.LuCalcScrivi(seq)};
addEventListener('resize',()=>{if(fase==='passi'&&S.passi[passo])cornice(S.passi[passo].col)});
/* apertura: l'operazione resta l'ultima scelta; Lu chiede I1 la prima volta nella sessione; l'operazione sparisce alla chiusura */
/* Per i grandi: segnaposto nelle moltiplicazioni (trattino o 0, IC5) e «Controlla con la calcolatrice» (IC7) */
LuStrumenti.registra({id:'colonna',impostazioni:(el,app)=>{
  app.sceltaGrandi(el,t('grandi.strumenti.colonna.segnaposto'),'colonna-segnaposto',[['-',t('grandi.strumenti.colonna.segnaposto.trattino')],['0',t('grandi.strumenti.colonna.segnaposto.zero')]],'-');
  app.sceltaGrandi(el,t('grandi.strumenti.colonna.controlla'),'colonna-controlla',[[true,t('grandi.strumenti.si')],[false,t('grandi.strumenti.no')]],true)}});
A.alApri('colonna',()=>{if(!LIMITI[fascia()].molt&&op==='x')op='+';nuova();
  if(!salutato){salutato=true;speak(t('strumento.colonna.scegli'),{tocco:true,lu:true})}});
});

})(typeof globalThis!=='undefined'?globalThis:this);
