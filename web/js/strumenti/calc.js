/* Calcolatrice che parla (spec-strumenti-v2 §6, note di Sofia §6; LUC-237).
   Il motore (LuCalc) è a parte dall'interfaccia, così si prova con node (tools/prova-calc.mjs).
   Numeri come frazioni esatte con BigInt: 0,1 + 0,2 fa 0,3 e non 0,30000000000000004; la divisione con la virgola tronca a 2 cifre
   come a mano, con "…" e «circa» se ce ne sarebbero altre. Una operazione alla volta da sinistra a destra, niente precedenza (CA3).
   Fino a 9 cifre intere e 2 decimali digitati (C3). Nulla si salva tranne «Dimmi ogni tasto» (lu-calc-ognitasto); la striscia delle
   ultime 3 operazioni sta solo in memoria e si svuota alla chiusura. Impostazione dell'adulto (Per i grandi, Matteo): lu-calc-divisione
   'resto' | 'virgola' (all'inizio 'resto' in A e B, 'virgola' in C). In fascia A è spenta finché l'adulto non la accende (elenco.js, lu-strumenti) */
(function(g){
const N=(n,d=1n)=>{if(d<0n){n=-n;d=-d}const a=n<0n?-n:n;let x=a,y=d;while(y){[x,y]=[y,x%y]}x=x||1n;return{n:n/x,d:d/x}};
const abs=v=>v<0n?-v:v;
const OPS={'+':(a,b)=>N(a.n*b.d+b.n*a.d,a.d*b.d),'-':(a,b)=>N(a.n*b.d-b.n*a.d,a.d*b.d),'x':(a,b)=>N(a.n*b.n,a.d*b.d),':':(a,b)=>N(a.n*b.d,a.d*b.n)};
/* "12,5" → 125/10 */
function leggi(s){const [i,dec='']=s.split(',');return N(BigInt((i||'0')+dec),10n**BigInt(dec.length))}
/* valore → testo con la virgola: al massimo 2 decimali troncati; almeno `minDec` decimali (2,50 + 1,20 = 3,70, come nel disegno di Sofia) */
function scrivi(v,minDec=0){const neg=v.n<0n,a=abs(v.n),i=a/v.d,r=a%v.d,due=(r*100n)/v.d,oltre=(r*100n)%v.d!==0n;
  let dec=due.toString().padStart(2,'0');while(dec.length>minDec&&dec.endsWith('0'))dec=dec.slice(0,-1);
  return{testo:(neg&&(i||due)?'-':'')+i+(dec?','+dec:''),circa:oltre,troppo:i>=1000000000n}}
const decimali=s=>(s.split(',')[1]||'').length;
function crea(opz={}){const st={a:null,aTesto:'0',op:null,entry:null,nuovo:false,schermo:'0',sopra:'',striscia:[]};
  const divisione=()=>(typeof opz.divisione==='function'?opz.divisione():opz.divisione)||'resto';
  function reset(){Object.assign(st,{a:null,aTesto:'0',op:null,entry:null,nuovo:false,schermo:'0',sopra:''})}
  /* a op b: {valore, testo, circa, resto:{q,r}} oppure {errore} */
  function calcola(a,aT,op,b,bT){
    if(op===':'&&b.n===0n)return{errore:'zero'};
    if(op===':'&&divisione()==='resto'&&a.d===1n&&b.d===1n&&a.n>=0n&&b.n>0n){const q=a.n/b.n,r=a.n%b.n;
      if(q>=1000000000n)return{errore:'lungo'};
      return{valore:N(q),testo:String(q),resto:r?{q:String(q),r:String(r)}:null,circa:false}}
    const v=OPS[op](a,b),f=scrivi(v,op==='+'||op==='-'?Math.min(2,Math.max(decimali(aT),decimali(bT))):0);
    if(f.troppo)return{errore:'lungo'};
    return{valore:v,testo:f.testo,circa:f.circa,resto:null}}
  function tasto(k){
    if(k==='C'){reset();return{tipo:'cancella'}}
    if(/^[0-9]$/.test(k)||k===','){
      if(st.nuovo){reset()}
      let e=st.entry==null?'':st.entry;
      if(k===','){if(e.includes(','))return{tipo:'nulla'};e=(e||'0')+','}
      else{const [i,dec]=e.split(',');
        if(dec!=null){if(dec.length>=2)return{tipo:'errore',codice:'lungo'}}
        else if(i.replace(/^0+/,'').length>=9)return{tipo:'errore',codice:'lungo'};
        e=e==='0'?k:e+k}
      st.entry=e;st.schermo=e;return{tipo:'cifra',k}}
    if(k==='back'){if(st.entry==null)return{tipo:'nulla'};st.entry=st.entry.slice(0,-1)||null;st.schermo=st.entry||'0';return{tipo:'indietro'}}
    if(OPS[k]){let catena=false;
      if(st.entry!=null){const b=leggi(st.entry),bT=st.entry;
        if(st.a!=null&&st.op){const r=calcola(st.a,st.aTesto,st.op,b,bT);if(r.errore){st.entry=null;st.schermo='0';return{tipo:'errore',codice:r.errore}}
          catena={a:st.aTesto,op:st.op,b:bT,...r};st.striscia.unshift(riga(catena));st.striscia.length=Math.min(3,st.striscia.length);st.a=r.valore;st.aTesto=r.testo}
        else{st.a=b;st.aTesto=bT}}
      else if(st.a==null){st.a=N(0n);st.aTesto='0'}
      st.entry=null;st.nuovo=false;st.op=k;st.schermo=st.aTesto;st.sopra=st.aTesto+' '+k;
      return{tipo:'op',op:k,numero:st.aTesto,catena}}
    if(k==='='){
      if(!st.op||st.entry==null){const n=st.entry!=null?st.entry:st.schermo;return{tipo:'uguale',solo:n}}
      const b=leggi(st.entry),bT=st.entry,r=calcola(st.a,st.aTesto,st.op,b,bT);
      if(r.errore){st.entry=null;st.schermo='0';return{tipo:'errore',codice:r.errore}}
      const op={a:st.aTesto,op:st.op,b:bT,...r};st.striscia.unshift(riga(op));st.striscia.length=Math.min(3,st.striscia.length);
      st.sopra=st.aTesto+' '+st.op+' '+bT+' =';st.schermo=r.resto?r.resto.q+' resto '+r.resto.r:r.testo+(r.circa?'…':'');
      /* un'operazione nuova parte dal risultato (con il resto, dal quoziente) */
      st.a=r.valore;st.aTesto=r.testo;st.op=null;st.entry=null;st.nuovo=true;
      return{tipo:'uguale',...op}}
    return{tipo:'nulla'}}
  const riga=o=>({...o,riga:o.a+' '+o.op+' '+o.b+' = '+(o.resto?o.resto.q+' resto '+o.resto.r:o.testo+(o.circa?'…':''))});
  return{tasto,stato:st,svuota(){st.striscia.length=0;reset()}}}
const api={crea,leggi,scrivi};g.LuCalc=api;if(typeof module==='object'&&module.exports)module.exports=api;
/* interfaccia: la vista data-tool="calc" in app.html. Lu legge il numero intero quando si tocca un'operazione o =, poi il segno;
   poi il risultato con tutta l'operazione, tutto già in parole (§6.4). «Dimmi ogni tasto»: ogni cifra appena toccata */
if(typeof window!=='undefined')(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,t,store,speak}=A,P=A.numeri.inParole,S=A.numeri.scritto;
const OP={'+':'strumento.calc.op.piu','-':'strumento.calc.op.meno','x':'strumento.calc.op.per',':':'strumento.calc.op.diviso'};
const SEGNO={'+':'+','-':'−','x':'×',':':':'};
const calc=api.crea({divisione:()=>store.get('calc-divisione',A.fascia()==='c'?'virgola':'resto')});
const dici=n=>P(String(n).replace('…','')),maiusc=s=>s.charAt(0).toUpperCase()+s.slice(1);
const fraseOp=o=>maiusc(o.resto?t('strumento.calc.voce.resto',{a:dici(o.a),b:dici(o.b),q:dici(o.resto.q),r:dici(o.resto.r)})
  :o.circa&&o.op===':'?t('strumento.calc.voce.circa',{a:dici(o.a),b:dici(o.b),ris:dici(o.testo)})
  :t('strumento.calc.voce.risultato',{a:dici(o.a),op:t(OP[o.op]),b:dici(o.b),ris:(o.circa?'circa ':'')+dici(o.testo)}));
const risultato=o=>o.resto?t('strumento.calc.schermo.resto',{q:S(o.resto.q),r:S(o.resto.r)}):S(o.testo)+(o.circa?'…':'');
const rigaOp=o=>`${S(o.a)} ${SEGNO[o.op]} ${S(o.b)} = ${risultato(o)}`;
/* la riga sopra ("340 + 25 =") scritta e detta */
const sopra=s=>s?s.split(' ').map(x=>SEGNO[x]||(x==='='?'=':S(x))).join(' '):'';
const sopraVoce=s=>s?s.split(' ').filter(x=>x!=='=').map(x=>OP[x]?t(OP[x]):dici(x)).join(' '):'';
let ogni=store.get('calc-ognitasto',false),salutato=false;$('#cOgni').checked=ogni;
$('#cOgni').onchange=e=>{ogni=e.target.checked;store.set('calc-ognitasto',ogni)};
/* cifre colorate (Sofia): solo le cifre intere del risultato, con h da u sopra; spenta all'inizio e non si salva */
function colorate(testo){const [i,dec]=testo.replace('…','').split(','),c=[...i.replace(/\D/g,'')],n=c.length,L=['u','da','h'];
  return(testo.startsWith('-')?'−':'')+c.map((d,j)=>{const p=n-1-j;return p<3?`<span class="cifra ${L[p]}"><small>${L[p]}</small>${d}</span>`:d}).join('')+(dec!=null?','+dec:'')+(testo.endsWith('…')?'…':'')}
function dipingi(e){const st=calc.stato,num=$('#cNum');
  $('#cSopra').textContent=sopra(st.sopra);$('#cSopra').dataset.ascolta=sopraVoce(st.sopra);
  const ris=e&&e.tipo==='uguale'&&e.solo==null;
  if(ris&&!e.resto&&$('#cColori').checked)num.innerHTML=colorate(e.testo+(e.circa?'…':''));
  else num.textContent=ris?risultato(e):S(st.schermo);
  num.dataset.ascolta=ris?(e.resto?t('strumento.calc.schermo.resto',{q:dici(e.resto.q),r:dici(e.resto.r)}):(e.circa?'circa ':'')+dici(e.testo)):dici(st.schermo.replace(/,$/,''));
  const s=$('#cStriscia');s.innerHTML='';
  for(const o of st.striscia){const b=document.createElement('button');b.type='button';b.textContent=rigaOp(o);b.onclick=()=>A.ascolta(fraseOp(o),b);s.appendChild(b)}}
function premi(k){$('#cMsg').textContent='';const e=calc.tasto(k);
  if(e.tipo==='cifra'&&ogni)speak(k===','?t('strumento.calc.virgola'):P(k),{tocco:true});
  if(e.tipo==='op')speak(dici(e.numero)+'… '+t(OP[e.op]),{tocco:true});
  if(e.tipo==='uguale')speak(e.solo!=null?dici(e.solo):fraseOp(e),{tocco:true});
  if(e.tipo==='errore'){const m=t(e.codice==='zero'?'strumento.calc.zero':'strumento.calc.lungo');$('#cMsg').textContent=m;speak(m,{tocco:true,lu:true})}
  if(e.tipo!=='nulla'&&e.tipo!=='errore'||e.codice==='zero')dipingi(e)}
/* Incolonnare «Controlla con la calcolatrice» (IC7): scrive l'operazione senza =, così il bambino vede "340 + 25" e preme = lui */
window.LuCalcScrivi=seq=>{for(const k of String(seq).match(/[0-9,+\-x:=C]/g)||[])calc.tasto(k);dipingi()};
$('#cTasti').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)premi(b.dataset.k)});
/* tastiera fisica: cifre, virgola o punto, + - * x / :, Invio o =, Backspace, Esc o C */
const TAST={'*':'x','x':'x','X':'x','/':':',':':':','.':',',',':',','Enter':'=','=':'=','Backspace':'back','Escape':'C','c':'C','C':'C','+':'+','-':'-'};
$('[data-tool="calc"]').addEventListener('keydown',e=>{if(e.target.matches('input')&&e.key!=='Enter')return;const k=/^[0-9]$/.test(e.key)?e.key:TAST[e.key];
  if(!k||e.ctrlKey||e.metaKey||e.altKey)return;if(e.target.matches('button')&&(e.key==='Enter'))return;e.preventDefault();premi(k)});
/* alla prima apertura della sessione Lu dice C1; chiudendo lo strumento la striscia si svuota (CA7) */
/* Per i grandi: la divisione con il resto o con la virgola (§6.2) */
LuStrumenti.registra({id:'calc',impostazioni:(el,app)=>app.sceltaGrandi(el,t('grandi.strumenti.calc.divisione'),'calc-divisione',
  [['resto',t('grandi.strumenti.calc.divisione.resto')],['virgola',t('grandi.strumenti.calc.divisione.virgola')]],app.fascia()==='c'?'virgola':'resto')});
A.alApri('calc',()=>{calc.svuota();$('#cMsg').textContent='';$('#cColori').checked=false;dipingi();
  if(!salutato){salutato=true;speak(t('strumento.calc.benvenuto'),{tocco:true,lu:true})}});
dipingi();
});

})(typeof globalThis!=='undefined'?globalThis:this);
