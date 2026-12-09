/* Pesca il suono (spec-giochi-v2 §2, LUC-237). Lu dice una parola a pezzi, a suoni, una domanda; il bambino tocca 1 di 3 figure
   (in B2 1 di 3 carte con i pallini). Si gioca solo con l'udito e le figure: niente lettere da leggere sulle figure o sulle carte (SU1).
   - Suoni isolati (A3, B1, B2 e la consegna di B3) solo con i file della voce di Lu che hanno passato l'ascolto: se il file manca l'item non c'è (SU3, §0.1).
     Nell'app entrano solo i file approvati, quindi "c'è nell'indice della voce" = "approvato". Un livello con meno di 3 item resta nascosto.
   - Sillabe (A1), consegne e parole intere: se il file manca parla la voce del telefono, come negli altri giochi.
   - Fascia A: le figure stanno ferme su un laghetto, solo la luce di Lu si muove dopo il tocco; fascia B: carte su sfondo neutro (SU4, Sofia).
   - Il nome della figura si sente prima della risposta solo in A2 e B3, con il pulsante sotto la figura; dopo, in tutti i livelli (SU5).
   - Aiuti §2.5: 1 più piano (B2: un pallino si accende con ogni suono), 2 la figura giusta si accende, 3 Lu dice parola e suoni e si va avanti
     (A2: modello e parola giusta, «Cominciano uguali.»; B3: le due parole intere, «pane, cane»; decisioni di Paolo, LUC-253). */
(function(g){
const LIV_FON=['A3','B1','B2'];
const sil='gioco.suono.sil.',fon='gioco.suono.fon.',w='gioco.suono.w.';
/* i suoni di una parola: in A3 e B1 quelli della tabella, in B2 le lettere (parole senza doppie né gn, gl, sc) */
const suoni=it=>it.suoni||it.parola.split('');
const pezzi=a=>a.join(' … ');
/* file che devono esserci per usare l'item (niente ripiego sulla voce del telefono) */
function serve(it){const k=[];if(LIV_FON.includes(it.liv))k.push(fon+it.parola);if(it.liv==='B3')k.push('gioco.suono.c.B3.'+it.n);return k}
const usabili=(D,l,ha)=>(D.item[l]||[]).filter(it=>serve(it).every(ha));
/* livelli che si possono giocare adesso, per fascia */
const MIN=3;
function livelli(D,ha){const o={};for(const [f,l] of Object.entries(D.livelli))o[f]=l.filter(x=>usabili(D,x,ha).length>=MIN);return o}
/* quello che dice Lu per la prova: testo (per la voce del telefono), chiave del file, solo = senza ripiego */
function stimolo(it,t){switch(it.liv){
  case 'A1':return{testo:pezzi(it.sillabe),chiave:sil+it.parola};
  case 'A2':return{testo:t('gioco.suono.consegna.primo',{parola:it.modello}),chiave:'gioco.suono.c.A2.'+it.n};
  case 'B2':return{testo:t('gioco.suono.consegna.conta',{parola:it.parola}),chiave:'gioco.suono.c.B2.'+it.n};
  case 'B3':return{testo:t('gioco.suono.consegna.cambia',{a:it.a,b:it.b,parola:it.da}),chiave:'gioco.suono.c.B3.'+it.n,solo:true};
  default:return{testo:pezzi(suoni(it)),chiave:fon+it.parola,solo:true}}}
/* consegna fissa prima della prima prova (in A2, B2 e B3 la domanda è già la consegna) */
const consegna=it=>({A1:'gioco.suono.consegna.sillabe',A3:'gioco.suono.consegna.suoni',B1:'gioco.suono.consegna.suoni'})[it.liv]||null;
/* scalino 3: «Ascolta con me: {parola}, {suoni}.» In A1 le sillabe; in A2 il modello e la parola giusta, poi «Cominciano uguali.»;
   in B3 la parola di partenza e quella nuova, niente suoni uno alla volta (§2.5, LUC-253) */
function aiuto3(it,t){
  if(it.liv==='A1')return{parola:it.parola,suoni:pezzi(it.sillabe),pezzo:{testo:pezzi(it.sillabe),chiave:sil+it.parola}};
  if(it.liv==='A2')return{parola:it.modello,suoni:it.parola,pezzo:{testo:it.parola,chiave:w+it.parola},dopo:{testo:t('gioco.suono.aiuto3.uguali'),chiave:'gioco.suono.aiuto3.uguali'}};
  if(it.liv==='B3')return{parola:it.da,suoni:it.parola,pezzo:{testo:it.parola,chiave:w+it.parola}};
  return{parola:it.parola,suoni:pezzi(suoni(it)),pezzo:{testo:pezzi(suoni(it)),chiave:fon+it.parola,solo:true}}}
/* il nome della figura si può ascoltare prima della risposta solo dove l'abilità è confrontare i suoni (SU5) */
const nomePrima=it=>it.liv==='A2'||it.liv==='B3';
const api={serve,usabili,livelli,stimolo,consegna,aiuto3,nomePrima,suoni,MIN};
g.LuSuono=api;if(typeof module==='object'&&module.exports){module.exports=api;return}

/* ---- interfaccia ---- */
(window.LuModuli=window.LuModuli||[]).push(A=>{const {t}=A;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const motore=A.motore.crea(A.store);
  let D=null,DEF={a:[],b:[],c:[]},P=null,it=null,scelta=null,primo=true,pallini=[];
  const S=A.schermoGioco({id:'suono',def:()=>DEF,nomeLiv:l=>t('gioco.suono.livello.'+l),scegliTit:t('gioco.suono.livello.scegli'),
    sceltaLiv:l=>{scelta=l;avvia()},riprendi:()=>mostra(),riascolta:b=>{if(it)dici([{...stimolo(it,t)}],null,b)}});
  const q=S.q;
  S.gioco.innerHTML=`<div class="suCampo"><div class="suConta" aria-hidden="true" hidden></div><div class="suScelte" role="group" aria-labelledby="suonoTit"></div></div>`;
  const campo=q('.suCampo'),box=q('.suScelte'),conta=q('.suConta');
  /* il nome della figura è la sua chiave (dati/figure.json: per Pesca il suono alt = chiave, lo controlla tools/prova-suono.mjs) */
  const nome=f=>f;

  /* Lu dice dei pezzi in fila: ogni pezzo con il suo file; se manca, la voce del telefono, tranne i suoni isolati (solo), che si saltano.
     Restituisce true se Lu parla (serve a S.poi per aspettare la fine) */
  function dici(seq,onend,btn,rate){const x=seq.filter(p=>p.chiave&&A.voceHa(p.chiave)||!p.solo);
    if(!x.length){onend&&onend();return false}
    const uno=(i)=>{const p=x[i],fine=()=>i+1<x.length?uno(i+1):onend&&onend();
      const o={...(p.chiave&&A.voceHa(p.chiave)?{chiavi:[p.chiave],testi:[p.testo]}:{}),...(p.solo?{senzaRipiego:true}:{}),rate:p.rate||rate,onstart:p.onstart,onend:fine};
      return i===0&&btn?(A.ascolta(p.testo,btn,o),true):A.speak(p.testo,o)};
    return uno(0)!==false}
  /* frase fissa con la parola in fondo (§0.1): un file per la frase e uno per la parola, se no tutta con la voce del telefono */
  const frase=(testo,k,parola)=>[A.voceHa(k)&&A.voceHa(w+parola)?{testo,chiave:k}:{testo},...(A.voceHa(k)&&A.voceHa(w+parola)?[{testo:parola,chiave:w+parola}]:[])];

  function avvia(){Promise.all([A.item(),A.vocePronta]).then(([I])=>{D=I.suono;if(!D)return;
    DEF=livelli(D,A.voceHa);const f=A.fascia(),{propri,ripasso}=A.motore.livelliDi(DEF,f);
    /* in C (e in B finché non ci sono i suoni approvati) il gioco si apre sulla lista: il Ripasso lo sceglie il bambino */
    if(!scelta&&!propri.length){it=null;if(ripasso.length)S.scegli();else A.sub('list');return}
    P=motore.partita({id:'suono',fascia:f,def:DEF,livello:scelta,items:l=>usabili(D,l,A.voceHa)});
    S.inizio(P,null);primo=true;prossima()})}
  function prossima(){it=P.prossima();if(!it){const p=P;P=null;return S.fine(p,t('gioco.suono.fine'))}
    if(!S.toste(P))mostra()}

  function mostra(){S.progresso(P);S.gioco.dataset.item=it.id;campo.classList.toggle('suLago',A.fascia()==='a');
    conta.hidden=true;conta.innerHTML='';spegni();if(it.liv==='B2')misura(fon+it.parola);
    const prima=nomePrima(it);
    if(it.liv==='B2')box.innerHTML=A.shuffle(it.carte).map(n=>`<button class="suScelta suCarta" type="button" data-v="${n}" aria-label="${esc(t('gioco.suono.carta.aria',{n}))}">
      <span class="suPallini" aria-hidden="true">${'<i></i>'.repeat(n)}</span></button>`).join('');
    else box.innerHTML=A.shuffle(it.figure).map((f,i)=>`<div class="suPosto"><button class="suScelta suFig" type="button" data-v="${esc(f)}"
      aria-label="${esc(prima?nome(f):t('gioco.suono.figura.aria',{n:i+1}))}"><img src="img/fig/${esc(f)}.svg" alt="" width="120" height="120"></button>
      ${prima?`<button class="btn w suAscolta" type="button" data-nome="${esc(f)}" aria-label="${esc(t('gioco.suono.ascolta.aria',{parola:nome(f)}))}"><svg class="ico" aria-hidden="true"><use href="#ico-ascolta"/></svg></button>`:''}</div>`).join('');
    /* scritto solo la consegna, mai la parola dell'item: si gioca con l'udito, niente da leggere (§2.1) */
    const s=stimolo(it,t),k=consegna(it);S.hint(t(k||'gioco.suono.consegna.ascolta'));
    /* alla prima prova la consegna, poi quello che dice Lu */
    dici(primo&&k?[{testo:t(k),chiave:k},s]:[s]);primo=false}

  const giusta=()=>box.querySelector(`.suScelta[data-v="${it.liv==='B2'?it.conta:it.parola}"]`);
  /* fine della prova: la figura giusta si illumina, i nomi si sentono toccando le figure; si va avanti quando Lu ha finito */
  function chiudi(daLu){box.querySelectorAll('.suFig').forEach(b=>b.setAttribute('aria-label',nome(b.dataset.v)));
    const g=giusta();g.classList.add('giusta');if(!daLu&&!A.calmo())g.classList.add('pesca');S.lu(daLu?'pensa':'felice');
    let seq;
    if(daLu){const a=aiuto3(it,t),testo=t('gioco.suono.aiuto3',{parola:a.parola,suoni:a.suoni});S.hint(testo+(a.dopo?' '+a.dopo.testo:''));
      const pre=testo.slice(0,testo.lastIndexOf(a.suoni)).replace(/[\s,]+$/,'');
      seq=[...frase(pre,'gioco.suono.aiuto3',a.parola),a.pezzo,...(a.dopo?[a.dopo]:[])]}
    else{const testo=t('gioco.suono.giusto.1',{parola:it.parola});S.hint(testo);seq=frase(testo,'gioco.suono.giusto.1',it.parola)}
    let fatto=null;const parlo=dici(seq,()=>fatto&&fatto());fatto=S.poi(()=>{if(P)prossima()},parlo)}

  /* B2, scalino 1: Lu ridice la parola a suoni e a ogni suono si accende un pallino (senza contarli ad alta voce) */
  /* ogni pallino va con il suono che rappresenta (§2.5, LUC-253): i tempi del file se ci sono (suono.tempi.<parola>, in ms),
     se no la durata del file divisa per il numero dei suoni; alla fine dell'audio i pallini accesi sono sempre quanti sono i suoni */
  let durata={};
  function misura(k){if(durata[k]!=null||!A.voceUrl)return;durata[k]=0;const a=new Audio();a.preload='metadata';
    a.onloadedmetadata=()=>{if(isFinite(a.duration))durata[k]=a.duration*1000};a.src=A.voceUrl(k)}
  function tempi(it){const x=D.tempi&&D.tempi[it.parola];if(x&&x.length===it.conta)return x;
    const d=durata[fon+it.parola]||it.conta*700;return[...Array(it.conta)].map((_,k)=>k*d/it.conta)}
  const accesi=n=>{conta.hidden=false;while(conta.children.length<n)conta.insertAdjacentHTML('beforeend','<i></i>')};
  function accendi(it){conta.hidden=false;conta.innerHTML='';pallini.forEach(clearTimeout);pallini=tempi(it).map((ms,k)=>setTimeout(()=>accesi(k+1),ms))}
  const spegni=()=>{(pallini||[]).forEach(clearTimeout);pallini=[]};

  box.addEventListener('click',e=>{const sa=e.target.closest('.suAscolta');
    if(sa){A.zitto();return dici([{testo:nome(sa.dataset.nome),chiave:w+sa.dataset.nome}],null,sa)}
    const b=e.target.closest('.suScelta');if(!b||!it||!P)return;
    /* prova chiusa: toccare una figura fa sentire il suo nome (SU5) */
    if(P.chiusa){if(b.classList.contains('suFig'))dici([{testo:nome(b.dataset.v),chiave:w+b.dataset.v}]);return}
    if(b===giusta()){P.giusta();return chiudi(false)}
    /* non giusta: niente colore, niente scossa, niente suono (G3); sale lo scalino */
    const n=P.sbaglio();S.lu(n>1?'pensa':'incoraggia');
    if(n===1){const k=it.liv==='B2'?'gioco.suono.aiuto1.conta':'gioco.suono.aiuto1';S.hint(t(k));
      if(it.liv==='B2'){const x=it;dici([{testo:t(k),chiave:k},{testo:pezzi(suoni(it)),chiave:fon+it.parola,solo:true,onstart:()=>accendi(x)}],()=>{if(it===x){spegni();accesi(x.conta)}})}
      else dici([{testo:t(k),chiave:k},{...stimolo(it,t),rate:.7}])}
    else if(n===2){S.hint(t('gioco.suono.aiuto2'));giusta().classList.add('acceso');dici([{testo:t('gioco.suono.aiuto2'),chiave:'gioco.suono.aiuto2'}])}
    else chiudi(true)});
  A.gioco({id:'suono',avvia,lascia:()=>{S.ferma();spegni();P=null;it=null;scelta=null}});
});
})(typeof globalThis!=='undefined'?globalThis:this);
