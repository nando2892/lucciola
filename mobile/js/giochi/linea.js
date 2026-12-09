/* Salta sulla linea (spec-giochi-v2 §3, LUC-237). Lu dice "Dove sta il 7?", il bambino sceglie un punto e Lu salta lì.
   - A1, B1, B2, C1: il tocco fa saltare Lu subito; A2, C2, C3 (tacche fitte): il tocco mette un segnaposto senza numero, ‹ › lo spostano,
     «Salta qui» conferma (nota di Sofia, decisione LUC-240). Tastiera in tutti i livelli: frecce + Invio.
   - G6 di Elena: il segno sul posto giusto compare solo dentro la tolleranza o allo scalino 3. Fuori, Lu resta dov'è, senza commenti.
   - Nessun numero di distanza, nessun conteggio di tentativi (LI1). Aiuti 1 e 3 con la voce del telefono nella prima versione (LUC-219).
   Il modello qui sotto è senza DOM: lo prova tools/prova-salta.mjs, che confronta i numeri con le tabelle di §3.3 e §3.6 */
(function(g){
const N=g.LuNumeri||(typeof require==='function'?require('../numeri.js'):null);
const LIVELLI={
  A1:{min:0,max:10,unit:1,tacche:1,scritti:[0,10],tol:0,segnaposto:false,rif:[5],salto:1,
    numeri:[1,2,3,4,6,7,8,9]},
  A2:{min:0,max:20,unit:1,tacche:1,scritti:[0,10,20],tol:0,segnaposto:true,rif:[10,5,15],salto:1,
    numeri:[3,6,7,9,11,12,13,14,15,16,18,19]},
  B1:{min:0,max:100,unit:1,tacche:0,scritti:[0,100],tol:10,segnaposto:false,rif:[50,25,75],salto:10,
    numeri:[8,13,18,25,29,35,40,47,56,61,66,72,77,83,90,94]},
  B2:{min:0,max:100,unit:1,tacche:0,scritti:[0,100],tol:5,segnaposto:false,rif:[50,25,75],salto:10,
    numeri:[8,13,18,25,29,35,40,47,56,61,66,72,77,83,90,94,4,33,58,87,97]},
  C1:{min:0,max:1000,unit:1,tacche:0,scritti:[0,1000],tol:60,segnaposto:false,rif:[500,250,750],salto:100,
    numeri:[45,90,150,240,350,380,470,530,610,700,820,930]},
  /* C2: tacche dei decimi; ‹ › vanno di 0,05 così si arriva a 0,25 e 0,75 (± 0,03) */
  C2:{min:0,max:1,unit:.1,passo:.05,tacche:.1,scritti:[0,1],tol:0,segnaposto:true,rif:[.5],salto:.1,
    numeri:[.1,.2,.3,.4,.6,.7,.8,.9,.25,.75]},
  C3:{min:-10,max:10,unit:1,tacche:1,scritti:[-10,0,10],tol:0,segnaposto:true,rif:[0],salto:1,
    numeri:[-8,-6,-5,-3,-1,2,4,5,7,9]}};
const DEF={a:['A1','A2'],b:['B1','B2'],c:['C1','C2','C3']};
const tondo=x=>Math.round(x*1000)/1000;
/* tolleranza: in C2 0,25 e 0,75 stanno a metà tra due tacche (± 0,03) */
const tol=(L,n)=>L===LIVELLI.C2&&Math.round(n*100)%10?.03:L.tol;
const giusto=(L,n,v)=>Math.abs(v-n)<=tol(L,n)+1e-9;
/* riferimento degli aiuti: il primo della lista, poi un altro se il numero gli è più vicino; mai il numero stesso */
function rif(L,n){let best=null;for(const r of L.rif){if(r===n)continue;if(best===null||Math.abs(n-r)<Math.abs(n-best)-1e-9)best=r}return best}
/* dal tocco (0..1 lungo la linea) al numero: con le tacche la tacca più vicina, senza tacche il numero intero più vicino */
function tocco(L,f){const v=L.min+(L.max-L.min)*Math.max(0,Math.min(1,f));return tondo(Math.round(v/L.unit)*L.unit)}
const sposta=(L,v,d)=>tondo(Math.max(L.min,Math.min(L.max,v+d*(L.passo||L.unit))));
/* fascia illuminata dello scalino 2: larga il doppio della tolleranza; con le tacche le 3 tacche intorno */
function banda(L,n){const w=tol(L,n)||L.tacche||L.unit;let a=n-w,b=n+w;
  if(L.tacche&&tol(L,n)){a=n-L.tacche;b=n+L.tacche}
  return[tondo(Math.max(L.min,a)),tondo(Math.min(L.max,b))]}
/* i salti di Lu allo scalino 3: dal riferimento al numero, di 1, 10 o 100 (in C2 di 0,1), l'ultimo più corto se serve */
function salti(L,da,a){const out=[];let x=da;const s=L.salto,verso=a>da?1:-1;
  while(Math.abs(a-x)>1e-9){const p=Math.min(s,Math.abs(a-x));x=tondo(x+verso*p);out.push(x)}return out}
/* numeri della partita: tutti diversi, mai due vicini di fila (almeno 1/5 della linea), se si può non quelli dell'ultima partita */
function scegliNumeri(items,n,{ultimi=[],r=Math.random}={}){const L=LIVELLI[(items[0]||{}).liv];if(!L)return[];const lontano=(L.max-L.min)/5-1e-9;
  const mesc=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
  const prova=base=>{const out=[];const giu=()=>{if(out.length===n)return true;
      for(const x of mesc(base.filter(y=>!out.includes(y)))){const u=out[out.length-1];if(u&&Math.abs(u.n-x.n)<lontano)continue;out.push(x);if(giu())return true;out.pop()}return false};
    return giu()?out:null};
  const nuovi=items.filter(x=>!ultimi.includes(x.id));
  return prova(nuovi.length>=n?nuovi:items)||prova(items)||mesc(items).slice(0,n)}
const items=liv=>(LIVELLI[liv]?LIVELLI[liv].numeri:[]).map(n=>({id:liv+':'+n,liv,n}));

/* numeri scritti e detti (§3.6): niente "+" in C3; i decimali "zero virgola sette", nell'aiuto 1 anche "sette decimi";
   0,25 e 0,75 anche "un quarto" e "tre quarti" */
const scritto=n=>N.scritto(n).replace('-','−');
function detto(L,n,dove){let s=N.inParole(n);
  if(L===LIVELLI.C2){const q={25:'un quarto',75:'tre quarti'}[Math.round(n*100)],d=Math.round(n*10);
    if(q)s+=', '+q;else if(dove==='aiuto1')s+=', '+(d===1?'un decimo':N.inParole(d)+' decimi')}
  return s}
/* articolo giusto dalla parola detta (LI3): lo zero, l'8, l'11, l'80, l'800, il meno tre */
const articolo=parola=>/^zero/.test(parola)?'lo':/^[aeiou]/.test(parola)?"l'":'il';
const PREP={il:['il','dal','al'],"l'":["l'","dall'","all'"],lo:['lo','dallo','allo']};
const conArt=(parola,forma,quale)=>{const a=PREP[articolo(parola)][quale];return a+(a.endsWith("'")?'':' ')+forma};
const maiu=s=>s[0].toUpperCase()+s.slice(1);
/* le frasi di una prova, scritte (con le cifre) e dette (in parole). t = funzione dei testi dell'app */
function frasi(t,L,n){const r=rif(L,n),pn=N.inParole(n),pr=N.inParole(r);
  /* nell'aiuto 1 la lettura in più sta tra due virgole: "Lo zero virgola sette, sette decimi, è prima o dopo?" */
  const v=(k,dove)=>({il_n:conArt(pn,dove?detto(L,n,dove):scritto(n),0),Il_n:maiu(conArt(pn,dove?detto(L,n,dove):scritto(n),0))+(dove==='aiuto1'&&/,/.test(detto(L,n,dove))?',':''),
    il_rif:conArt(pr,dove?N.inParole(r):scritto(r),0),dal_rif:conArt(pr,dove?N.inParole(r):scritto(r),1),al_n:conArt(pn,dove?detto(L,n,dove):scritto(n),2)});
  const due=(k,dove)=>({scritto:t('gioco.linea.'+k,v(k,null)),detto:t('gioco.linea.'+k,v(k,dove))});
  return{consegna:due('consegna','consegna'),aiuto1:due('aiuto1','aiuto1'),aiuto3:due('aiuto3','aiuto3'),rif:r}}
/* §3.7: audio per numero; B1 e B2 hanno gli stessi audio */
const voce=(liv,n)=>'gioco.linea.consegna.'+(liv[0]==='B'?'B':liv)+'.'+String(n).replace('.','_');
const api={LIVELLI,DEF,tol,giusto,rif,tocco,sposta,banda,salti,scegliNumeri,items,scritto,detto,articolo,frasi,voce};
g.LuSalta=api;if(typeof module==='object'&&module.exports){module.exports=api;return}

/* ---- interfaccia ---- */
(window.LuModuli=window.LuModuli||[]).push(A=>{const {t}=A;
  const NS='http://www.w3.org/2000/svg',W=320,H=132,PAD=18,Y=78;
  const motore=A.motore.crea(A.store);
  let P=null,it=null,L=null,scelta=null,lu=null,posto=null,fr=null,termo=false,occupato=false;
  const nomeLiv=l=>t('gioco.linea.liv.'+l);
  const S=A.schermoGioco({id:'linea',def:()=>DEF,nomeLiv,scegliTit:t('gioco.linea.liv.scegli'),
    sceltaLiv:l=>{scelta=l;avvia()},riprendi:()=>mostra(),
    riascolta:b=>{if(fr)A.ascolta(fr.consegna.detto,b,A.voceHa(voce(P.livello,it.n))?{chiavi:[voce(P.livello,it.n)],testi:[fr.consegna.detto]}:{})}});
  const q=S.q;
  S.gioco.innerHTML=`<p class="slConsegna" aria-hidden="true"></p>
    <svg class="slLinea" viewBox="0 0 ${W} ${H}" role="slider" tabindex="0" aria-label="${t('gioco.linea.striscia.aria')}"></svg>
    <div class="slComandi" hidden><button class="btn w slMeno" type="button" aria-label="${t('gioco.linea.sinistra.aria')}">‹</button>
      <button class="btn y slSalta" type="button">${t('gioco.linea.saltaqui')}</button>
      <button class="btn w slPiu" type="button" aria-label="${t('gioco.linea.destra.aria')}">›</button></div>`;
  const svg=q('.slLinea');
  const xDi=n=>PAD+(n-L.min)*(W-2*PAD)/(L.max-L.min);
  const el=(n,a,txt)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;return e};

  function avvia(){P=motore.partita({id:'linea',fascia:A.fascia(),def:DEF,livello:scelta,items,scegli:scegliNumeri});
    L=LIVELLI[P.livello];S.inizio(P,null);termo=P.livello==='C3';lu=L.min;prossima()}
  function prossima(){it=P.prossima();if(!it){const p=P;P=null;return S.fine(p,t('gioco.linea.fine'))}
    if(!S.toste(P))mostra()}
  function mostra(){S.progresso(P);S.gioco.dataset.item=it.id;fr=frasi(t,L,it.n);posto=null;occupato=false;
    it.scalino=0;it.segno=false;it.banda=null;it.vistoRif=false;
    q('.slConsegna').textContent=fr.consegna.scritto.replace(/\?.*$/,'?');q('.slComandi').hidden=!L.segnaposto;q('.slSalta').disabled=true;
    S.hint(fr.consegna.scritto);dipingi();
    /* C3: una volta all'inizio, "È come il termometro" */
    const ch=[voce(P.livello,it.n)];
    if(termo){termo=false;const x=t('gioco.linea.termometro');S.parla(x,['gioco.linea.termometro'],{onend:()=>S.parla(fr.consegna.detto,ch)})}
    else S.parla(fr.consegna.detto,ch)}

  function dipingi(){svg.innerHTML='';
    /* tutta la striscia si tocca (LI4): un rettangolo trasparente alto quanto il disegno */
    svg.appendChild(el('rect',{x:0,y:0,width:W,height:H,class:'slTocca'}));
    if(it.banda){const [a,b]=it.banda;svg.appendChild(el('rect',{x:xDi(a),y:Y-26,width:Math.max(6,xDi(b)-xDi(a)),height:52,rx:8,class:'slBanda'}))}
    svg.appendChild(el('line',{x1:PAD-8,y1:Y,x2:W-PAD+8,y2:Y,class:'lRiga'}));
    if(L.tacche)for(let n=L.min;n<=L.max+1e-9;n=tondo(n+L.tacche)){const alta=L.scritti.includes(n)||(L.max-L.min===20&&n%5===0&&L.min===0),h=alta?22:12;
      svg.appendChild(el('line',{x1:xDi(n),y1:Y-h/2,x2:xDi(n),y2:Y+h/2,class:'lTacca'+(alta?' alta':'')}))}
    else for(const n of L.scritti)svg.appendChild(el('line',{x1:xDi(n),y1:Y-11,x2:xDi(n),y2:Y+11,class:'lTacca alta'}));
    for(const n of L.scritti)svg.appendChild(el('text',{x:xDi(n),y:Y+34,'font-size':16,class:'lNum'},scritto(n)));
    /* scalino 1: il riferimento con il suo numero, per tutta la prova */
    if(it.vistoRif){const x=xDi(fr.rif);svg.appendChild(el('line',{x1:x,y1:Y-18,x2:x,y2:Y+18,class:'slRif'}));
      if(!L.scritti.includes(fr.rif))svg.appendChild(el('text',{x,y:Y+34,'font-size':16,class:'lNum slRifNum'},scritto(fr.rif)))}
    /* il segno sul posto giusto: solo dentro la tolleranza o allo scalino 3 (G6) */
    if(it.segno){const x=xDi(it.n);svg.appendChild(el('circle',{cx:x,cy:Y,r:9,class:'slSegno'}));
      svg.appendChild(el('text',{x,y:Y+(it.vistoRif&&Math.abs(xDi(fr.rif)-x)<30||L.scritti.some(s=>Math.abs(xDi(s)-x)<30)?54:34),'font-size':18,class:'lNum slSegnoNum'},scritto(it.n)))}
    /* segnaposto senza numero */
    if(posto!=null){const x=xDi(posto);svg.appendChild(el('path',{d:`M${x-10} ${Y-34} L${x+10} ${Y-34} L${x} ${Y-16} Z`,class:'lPosto slPosto'}))}
    svg.appendChild(luSvg(xDi(lu)));
    svg.setAttribute('aria-valuemin',L.min);svg.setAttribute('aria-valuemax',L.max);
    const ora=posto!=null?posto:lu;svg.setAttribute('aria-valuenow',ora);svg.setAttribute('aria-valuetext',A.numeri.inParole(ora))}
  /* Lu sulla linea: una lucciola piccola sopra il punto */
  function luSvg(x){const g=el('g',{class:'slLu',transform:`translate(${x} ${Y-16})`});
    g.appendChild(el('ellipse',{cx:-7,cy:-14,rx:7,ry:4,class:'slAla'}));g.appendChild(el('ellipse',{cx:7,cy:-14,rx:7,ry:4,class:'slAla'}));
    g.appendChild(el('circle',{cx:0,cy:-8,r:8,class:'slLuce'}));g.appendChild(el('circle',{cx:0,cy:-18,r:5,class:'slTesta'}));return g}

  /* il salto di Lu: un arco (fermo con il movimento ridotto) */
  function vola(da,a,ms=420){return new Promise(ok=>{const g=svg.querySelector('.slLu');lu=a;
    if(!g||A.calmo()||da===a){dipingi();return ok()}
    const x1=xDi(da),x2=xDi(a),h=Math.min(46,20+Math.abs(x2-x1)/4),k=[];
    for(let i=0;i<=12;i++){const s=i/12,x=x1+(x2-x1)*s,y=Y-16-4*h*s*(1-s);k.push({transform:`translate(${x}px,${y}px)`})}
    g.removeAttribute('transform');const an=g.animate(k,{duration:ms,easing:'ease-in-out'});an.onfinish=()=>{dipingi();ok()}})}

  async function salta(v){if(!it||occupato||P.chiusa)return;occupato=true;posto=null;q('.slSalta').disabled=true;
    await vola(lu,v);
    if(giusto(L,it.n,v)){P.giusta();it.segno=true;dipingi();S.lu('felice');
      const k='gioco.linea.giusto.'+(P.giuste%2?1:2),x=t(k);S.hint(x);let f=null;const parlo=S.parla(x,[k],{onend:()=>f&&f()});f=S.poi(()=>{if(P)prossima()},parlo);return}
    /* fuori: Lu resta dov'è, niente segno, niente distanza; parte lo scalino */
    const n=P.sbaglio();S.lu(n>1?'pensa':'incoraggia');
    if(n===1){it.vistoRif=true;dipingi();S.hint(fr.aiuto1.scritto);A.speak(fr.aiuto1.detto,{telefono:true});occupato=false}
    else if(n===2){it.banda=banda(L,it.n);dipingi();const x=t('gioco.linea.aiuto2');S.hint(x);S.parla(x,['gioco.linea.aiuto2']);occupato=false}
    /* scalino 3: Lu parte dal riferimento e arriva al numero a salti; si va avanti quando ha finito di parlare */
    else{S.hint(fr.aiuto3.scritto);let avanti=null,detto=false;
      const parlo=A.speak(fr.aiuto3.detto,{telefono:true,onend:()=>{detto=true;avanti&&avanti()}});
      await vola(lu,fr.rif,300);for(const x of salti(L,fr.rif,it.n))await vola(lu,x,260);
      it.segno=true;dipingi();avanti=S.poi(()=>{if(P)prossima()},parlo&&!detto);if(detto||!parlo)avanti()}}
  const metti=v=>{posto=v;q('.slSalta').disabled=false;dipingi()};

  /* tocco sulla striscia */
  svg.addEventListener('click',e=>{if(!it||occupato||P.chiusa)return;const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width;
    const v=tocco(L,(x-PAD)/(W-2*PAD));if(L.segnaposto)metti(v);else salta(v)});
  /* tastiera, in tutti i livelli: le frecce muovono il segnaposto, Invio è «Salta qui».
     Nei livelli dove il tocco fa saltare subito, appena il segnaposto si muove con i tasti compaiono anche ‹ › e «Salta qui»:
     con VoiceOver e TalkBack il tocco arriva al centro della striscia, e senza «Salta qui» si potrebbe rispondere solo il centro (pre-QA B1, LUC-252) */
  const passo=d=>d*(L.tacche?1:(L.max-L.min)/20);
  svg.addEventListener('keydown',e=>{if(!it||occupato)return;const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
    if(d){e.preventDefault();q('.slComandi').hidden=false;metti(sposta(L,posto!=null?posto:lu,passo(d)))}
    else if((e.key==='Enter'||e.key===' ')&&posto!=null){e.preventDefault();salta(posto)}});
  q('.slMeno').onclick=()=>{if(it&&!occupato)metti(sposta(L,posto!=null?posto:lu,passo(-1)))};
  q('.slPiu').onclick=()=>{if(it&&!occupato)metti(sposta(L,posto!=null?posto:lu,passo(1)))};
  q('.slSalta').onclick=()=>{if(posto!=null)salta(posto)};

  A.gioco({id:'linea',avvia,lascia:()=>{S.ferma();P=null;it=null;scelta=null}});
});
})(typeof globalThis!=='undefined'?globalThis:this);
