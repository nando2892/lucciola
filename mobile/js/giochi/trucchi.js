/* Calcolo con i trucchi (spec-giochi-v2 §4, LUC-237). Item: testi/giochi.it.json → trucchi (tools/trucchi-item.mjs, dalle tabelle di §4.6);
   trucchi detti da Lu in testi/app.it.json (gioco.trucchi.aiuto1.<id>, aiuto3.<id>).
   - 3 risposte da toccare (64 px), niente tastiera; un trucco per partita; fasce B e C (in A non c'è).
   - La cornice mostra il trucco anche dopo una risposta giusta e resta finché il bambino tocca «Avanti» (TR3, decisione LUC-240).
   - Aiuti 1 e 3 con la voce del telefono nella prima versione (LUC-219); "Puoi contare anche con le dita" una volta per partita (TR4).
   - Cornice: pallini delle unità blu #7E95F7 con il bordo navy, cornice piena = decina con il bordo pesca e la lettera "da" (R17, note di Sofia).
   Il modello qui sotto è senza DOM: lo prova tools/prova-trucchi.mjs */
(function(g){
const N=g.LuNumeri||(typeof require==='function'?require('../numeri.js'):null);
const SEGNO={'+':'+','-':'−','*':'×'},PAROLA={'+':'piu','-':'meno','*':'per'};
/* l'operazione scritta e detta ("8 + 5", "otto più cinque"; "metà di 60") */
const scritta=(it,t)=>it.s==='meta'?t('gioco.trucchi.op.meta',{n:it.a}):it.a+' '+SEGNO[it.s]+' '+it.b;
const detta=(it,t)=>it.s==='meta'?t('gioco.trucchi.op.meta',{n:N.inParole(it.a)}):N.inParole(it.a)+' '+t('gioco.trucchi.op.'+PAROLA[it.s])+' '+N.inParole(it.b);
/* nei testi per la voce i numeri si dicono in parole (§4.7): "All'8" → "All'otto" */
const aVoce=s=>s.replace(/\d+/g,x=>N.inParole(+x));
/* B3: in una partita almeno 3 risultati diversi (TR2) */
function scegli(motoreScegli){return(items,n,o)=>{let out=motoreScegli(items,n,o);
  if(items[0]&&items[0].liv==='B3')for(let i=0;i<60&&new Set(out.map(x=>x.ris)).size<3;i++)out=motoreScegli(items,n,{...o,ultimi:[]});
  return out}}

/* ---- disegno della cornice (SVG come testo): un trucco per livello ---- */
const R=10,P=26,COL={u:'tPu',n:'tPn',via:'tPvia'};
function cornice(x,y,celle,{decina=false,etichetta=''}={}){let s=`<rect x="${x}" y="${y}" width="${5*P+12}" height="${2*P+12}" rx="12" class="tCornice${decina?' tDecina':''}"/>`;
  celle.forEach((c,i)=>{const cx=x+6+P/2+(i%5)*P,cy=y+6+P/2+Math.floor(i/5)*P;s+=pallino(cx,cy,c)});
  if(decina)s+=`<text x="${x+5*P+12-8}" y="${y-6}" class="tDa">da</text>`;
  if(etichetta)s+=`<text x="${x+(5*P+12)/2}" y="${y+2*P+12+22}" class="tEt">${etichetta}</text>`;
  return s}
function pallino(cx,cy,c,r=R){if(!c)return`<circle cx="${cx}" cy="${cy}" r="${r}" class="tPvuoto"/>`;
  if(c==='via'){const k=r*.6;return`<g class="tVia"><circle cx="${cx}" cy="${cy}" r="${r}" class="tPvia"/><path d="M${cx-k} ${cy-k}L${cx+k} ${cy+k}M${cx+k} ${cy-k}L${cx-k} ${cy+k}" class="tX"/></g>`}
  return`<circle cx="${cx}" cy="${cy}" r="${r}" class="${COL[c]}"/>`}
const celle=(...gr)=>{const o=[];for(const [n,c] of gr)for(let i=0;i<n;i++)o.push(c);while(o.length<10)o.push(null);return o};
/* un numero a due cifre: le decine come barre pesca con "da", le unità come pallini piccoli in 2 colonne da 5 */
function barra(x,y,tipo){return`<g class="tBarra${tipo?' t'+tipo:''}"><rect x="${x}" y="${y}" width="16" height="64" rx="5"/><text x="${x+8}" y="${y+36}" class="tDaB">da</text></g>`}
function numero(x,y,n,{via=0,nuovi=0,nuoveUnita=0}={}){let s='',d=Math.floor(n/10),u=n%10,cx=x;
  for(let i=0;i<d;i++){s+=barra(cx,y,i>=d-via?'via':'');cx+=20}
  for(let i=0;i<nuovi;i++){s+=barra(cx,y,'n');cx+=20}
  const tot=u+nuoveUnita;for(let i=0;i<tot;i++)s+=pallino(cx+9+Math.floor(i/5)*16,y+6+(i%5)*13,i<u?'u':'n',6);
  return{s,w:cx-x+(tot?(tot>5?34:18):0)}}
function disegno(it){const W=320;let s='',h=120;
  const {a,b,s:op}=it;
  if(it.liv==='B1'){const m=Math.min(a,b),M=Math.max(a,b);let c1,c2;
    if(M===m){c1=celle([m,'u']);c2=celle([m,'u'])}
    else if(M-m===1){c1=celle([m,'u']);c2=celle([m,'u'],[1,'n'])}
    else{c1=celle([m,'u'],[1,'n']);c2=celle([M-1,'u'],[1,'via'])}
    s=cornice(8,22,c1,{etichetta:String(m===M||M-m===1?m:m+1)})+cornice(166,22,c2,{etichetta:String(M-m>1?m+1:M)});h=130}
  else if(it.liv==='B2'){const serve=10-a;s=cornice(8,22,celle([a,'u'],[serve,'n']),{decina:true,etichetta:'10'})+cornice(166,22,celle([b-serve,'n']),{etichetta:String(b-serve)});h=130}
  else if(it.liv==='B3'){const u=a-10,resto=b-u;const c1=celle([10-resto,'u'],[resto,'via']);
    s=cornice(8,22,c1,{decina:true,etichetta:String(10-resto)})+cornice(166,22,celle([u,'via']),{etichetta:'0'});h=130}
  else if(it.liv==='C1'){const righe=a,col=b===4?4:10;h=righe*24+16;
    for(let r=0;r<righe;r++)for(let c=0;c<col;c++){const k=b===5?(c<5?'u':'via'):b===9?(c<9?'u':'via'):(c<2?'u':'n');
      s+=b===4?pallino(70+c*P,14+r*24,k):pallino(30+c*P*.98,14+r*24,k).replace(`r="${R}"`,'r="9"')}}
  else if(it.liv==='C2'){const dieci=b%10===9,dec=Math.ceil(b/10);
    if(op==='+'){const x=numero(8,16,a,{nuovi:dec,viaUnita:0,nuoveUnita:0});s=x.s;
      /* +9: un pallino torna indietro (si muove in 300 ms; con il movimento ridotto è fermo, con la freccia) */
      if(dieci)s+=`<g class="tTorna">${pallino(8+x.w+20,48,'via',8)}<path d="M${8+x.w+56} 48 H${8+x.w+34} m6 -6 l-6 6 l6 6" class="tFreccia"/></g>`}
    else{const x=numero(8,16,a,{via:dec,nuoveUnita:dieci?1:0});s=x.s}
    h=100}
  else if(it.liv==='C3'){const [x,y]=op==='meta'?[a/2,a/2]:[a,b],n1=numero(8,16,x),n2=numero(170,16,y);
    s=n1.s+n2.s+`<path d="M160 8 V92" class="tMeta"/>`;h=100}
  return`<svg viewBox="0 0 ${W} ${h}" class="tSvg" role="img" aria-hidden="true">${s}</svg>`}
const api={scritta,detta,aVoce,scegli,disegno};
g.LuTrucchi=api;if(typeof module==='object'&&module.exports){module.exports=api;return}

/* ---- interfaccia ---- */
(window.LuModuli=window.LuModuli||[]).push(A=>{const {t}=A;
  const motore=A.motore.crea(A.store);
  let D=null,P=null,it=null,scelta=null,primo=true,dita=false;
  const nomeLiv=l=>t('gioco.trucchi.livello.'+l);
  const S=A.schermoGioco({id:'trucchi',def:()=>D.livelli,nomeLiv,scegliTit:t('gioco.trucchi.livello.scegli'),
    sceltaLiv:l=>{scelta=l;avvia()},riprendi:()=>mostra(),
    riascolta:b=>{if(it)A.ascolta(detta(it,t),b,A.voceHa('gioco.trucchi.op.'+it.id)?{chiavi:['gioco.trucchi.op.'+it.id],testi:[detta(it,t)]}:{})}});
  const q=S.q;
  S.gioco.innerHTML=`<p class="trOp" aria-hidden="true"></p>
    <div class="trRisposte" role="group" aria-labelledby="trucchiTit"></div>
    <div class="trCornice" hidden></div>
    <button class="btn y trAvanti" type="button" hidden>${t('gioco.trucchi.avanti')}</button>`;
  const box=q('.trRisposte'),cor=q('.trCornice'),av=q('.trAvanti');

  function avvia(){A.item().then(I=>{D=I.trucchi;if(!D)return;
    P=motore.partita({id:'trucchi',fascia:A.fascia(),def:D.livelli,livello:scelta,items:l=>D.item[l]||[],scegli:scegli(A.motore.scegli)});
    if(!P.livello){A.sub('list');return}
    S.inizio(P,null);primo=true;dita=false;prossima()})}
  function prossima(){it=P.prossima();if(!it){const p=P;P=null;return S.fine(p,t('gioco.trucchi.fine'))}
    if(!S.toste(P))mostra()}
  function mostra(){S.progresso(P);S.gioco.dataset.item=it.id;
    q('.trOp').textContent=scritta(it,t)+'\u00a0=\u00a0?';cor.hidden=true;cor.innerHTML='';av.hidden=true;
    /* le 3 risposte in ordine che cambia (TR1) */
    /* TR7 (LUC-253): sotto ogni risposta «Ascolta» dice solo il numero; non risponde, non è uno scalino, non si registra.
       Solo con il file del numero (gioco.trucchi.n.<n>, o numero.<n> della Linea): niente voce del telefono per i numeri */
    box.innerHTML=A.shuffle(it.risposte).map(n=>{const k=chiaveNumero(n);return`<div class="trPosto"><button class="trRisp" type="button" data-n="${n}" aria-label="${t('gioco.trucchi.risposta.aria',{n})}">${n}</button>`+
      (k?`<button class="btn w trAscolta" type="button" data-k="${k}" data-n="${n}" aria-label="${t('gioco.trucchi.ascolta.aria',{numero:n})}"><svg class="ico" aria-hidden="true"><use href="#ico-ascolta"/></svg></button>`:'')+'</div>'}).join('');
    const cons=t('gioco.trucchi.consegna');S.hint(cons);
    const op=detta(it,t),ch=['gioco.trucchi.op.'+it.id];
    /* alla prima prova Lu dice il trucco del giorno, poi l'operazione */
    if(primo){primo=false;const k='gioco.trucchi.consegna.trucco.'+P.livello,x=t(k);
      S.parla(aVoce(x),[k],{onend:()=>{if(it&&!P.chiusa)S.parla(op,ch)}})}
    else S.parla(op,ch)}
  /* la cornice con il trucco; il testo per il lettore di schermo è il trucco (scalino 1) */
  function mostraCornice(){cor.innerHTML=disegno(it);cor.hidden=false;cor.setAttribute('role','img');cor.setAttribute('aria-label',t('gioco.trucchi.aiuto1.'+it.id))}
  /* fine della prova: la cornice resta, si va avanti solo con «Avanti» (TR3) */
  function chiudi(){mostraCornice();box.querySelectorAll('.trRisp').forEach(b=>{b.disabled=true;b.classList.toggle('giusta',+b.dataset.n===it.ris)});av.hidden=false;av.focus()}
  const chiaveNumero=n=>['gioco.trucchi.n.'+n,'numero.'+n].find(A.voceHa)||null;
  box.addEventListener('click',e=>{const as=e.target.closest('.trAscolta');
    if(as){A.ascolta(String(as.dataset.n),as,{chiavi:[as.dataset.k],testi:[N.inParole(+as.dataset.n)],senzaRipiego:true});return}
    const b=e.target.closest('.trRisp');if(!b||!it||!P||P.chiusa)return;
    if(+b.dataset.n===it.ris){P.giusta();S.lu('felice');const k='gioco.trucchi.giusto.'+it.id;
      S.hint(t('gioco.trucchi.giusto',{op:scritta(it,t),ris:it.ris}));S.parla(t('gioco.trucchi.giusto',{op:detta(it,t),ris:N.inParole(it.ris)}),[k]);chiudi();return}
    /* non giusta: niente colore, niente scossa (G3); sale lo scalino */
    const n=P.sbaglio();S.lu(n>1?'pensa':'incoraggia');
    if(n===1){const x=t('gioco.trucchi.aiuto1.'+it.id);S.hint(x);
      /* "Puoi contare anche con le dita": una volta, al primo aiuto della partita (TR4) */
      const v=aVoce(x)+(dita?'':' '+t('gioco.trucchi.dita'));dita=true;A.speak(v,{telefono:true})}
    else if(n===2){const x=t('gioco.trucchi.aiuto2');S.hint(x);S.parla(x,['gioco.trucchi.aiuto2']);mostraCornice()}
    else{const x=t('gioco.trucchi.aiuto3.'+it.id);S.hint(x);A.speak(aVoce(x),{telefono:true});chiudi()}});
  av.onclick=()=>{if(!P)return;A.zitto();prossima()};
  A.gioco({id:'trucchi',avvia,lascia:()=>{S.ferma();P=null;it=null;scelta=null}});
});
})(typeof globalThis!=='undefined'?globalThis:this);
