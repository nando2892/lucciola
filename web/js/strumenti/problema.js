/* Passi del problema (spec-strumenti-v2 §13, note di Elena E6–E8, note di Sofia §13).
   Lu legge il testo, colora i numeri e la domanda e accompagna 5 passi fissi. Non risolve il problema, non dice l'operazione,
   non usa la regola "parola chiave = operazione", non dice "giusto". Testo, carte e risposta stanno solo in memoria (§13.7).
   Il modello (LuProblema: numeri, domanda, parole vicine) è a parte dall'interfaccia e si prova con node (tools/prova-problema.mjs). */
(function(g){
/* numeri in parole che si colorano (§13.3); "un, uno, una" no: sono quasi sempre articoli.
   Il valore serve solo a mettere il numero nella calcolatrice: metà, doppio e triplo non hanno un numero da scrivere */
const PAROLE={due:2,tre:3,quattro:4,cinque:5,sei:6,sette:7,otto:8,nove:9,dieci:10,undici:11,dodici:12,tredici:13,quattordici:14,quindici:15,
  sedici:16,diciassette:17,diciotto:18,diciannove:19,venti:20,trenta:30,quaranta:40,cinquanta:50,sessanta:60,settanta:70,ottanta:80,novanta:90,
  cento:100,mille:1000,mezzo:'0,5','metà':null,doppio:null,triplo:null,paio:2,dozzina:12,decina:10,centinaio:100};
/* senza "?", la domanda è la frase che comincia così ("Qual è" è Quale senza la e) */
const INIZI=['calcola','trova','scrivi','quanto','quanti','quante','quale','qual'];
/* parole vicine sulla carta: dopo il numero ci si ferma a queste; se subito dopo c'è un verbo si prendono le parole prima */
const STOP=new Set('di da a e ed o in con per tra fra su ogni il lo la i gli le un uno una del dello della dei degli delle al allo alla ai agli alle nel nella nei che ma'.split(' '));
const VERBI=new Set('sono è ha hanno ne ci si'.split(' '));
const RE=/(?:€\s?)?\d+(?:[.,]\d+)*(?:\s?€)?|\p{L}+|[^\p{L}\d]+/gu;
const parolaNumero=s=>Object.prototype.hasOwnProperty.call(PAROLE,s.toLowerCase());
function analizza(testo){testo=String(testo||'').replace(/\s+/g,' ').trim();
  const frasi=[];let f=null,n=0;
  for(const m of testo.matchAll(RE)){const s=m[0];if(!f){f={pezzi:[]};frasi.push(f)}
    const tipo=/\d/.test(s)?'num':/^\p{L}+$/u.test(s)?(parolaNumero(s)?'num':'parola'):'altro';
    f.pezzi.push({tipo,s,i:n++,parola:tipo==='parola'||tipo==='num'&&!/\d/.test(s)});
    if(tipo==='altro'&&/[.?!]/.test(s))f=null}
  frasi.forEach((x,i)=>{x.i=i;x.testo=x.pezzi.map(p=>p.s).join('').trim();x.domanda=false});
  let dom=frasi.filter(x=>/\?/.test(x.testo));
  if(!dom.length)dom=frasi.filter(x=>{const p=x.pezzi.find(p=>p.parola);return p&&INIZI.includes(p.s.toLowerCase())});
  dom.forEach(x=>{x.domanda=true});
  return{testo,frasi,domande:dom.map(x=>x.i),numeri:frasi.flatMap(x=>x.pezzi.filter(p=>p.tipo==='num').map(p=>p.i))}}
/* il numero da scrivere nella calcolatrice: "2,50 €" → "2,50", "1.000" → "1000", "venti" → "20"; null se non c'è */
function cifre(s){s=String(s).replace(/€/g,'').trim();
  if(!/\d/.test(s)){const v=PAROLE[s.toLowerCase()];return v==null?null:String(v)}
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'');
  return s.replace('.',',')}
/* la carta: il numero con accanto le parole vicine nella stessa frase ("24 bambini", "quaderno da 2,50 €") */
function vicine(A,i){const f=A.frasi.find(x=>x.pezzi.some(p=>p.i===i)),k=f.pezzi.findIndex(p=>p.i===i),num=f.pezzi[k].s;
  const dopo=[];for(let j=k+1;j<f.pezzi.length&&dopo.length<2;j++){const p=f.pezzi[j];if(p.tipo==='altro'){if(/[^\s]/.test(p.s))break;continue}
    const w=p.s.toLowerCase();if(STOP.has(w)||(!dopo.length&&VERBI.has(w))||p.tipo==='num')break;dopo.push(p.s)}
  if(dopo.length)return num+' '+dopo.join(' ');
  const prima=[];for(let j=k-1;j>=0&&prima.length<2;j--){const p=f.pezzi[j];if(p.tipo==='altro'){if(/[^\s']/.test(p.s))break;continue}prima.unshift(p.s)}
  return(prima.length?prima.join(' ')+' ':'')+num}
const fraseDi=(A,i)=>A.frasi.find(x=>x.pezzi.some(p=>p.i===i));
/* i numeri per la calcolatrice: prima le caselle del tutto (o della barra grande), poi le altre nell'ordine del disegno;
   con meno di due numeri nelle caselle, le carte nell'ordine in cui il bambino le ha prese */
function ordine(caselle,carte){const piene=caselle.filter(c=>c.v!=null);
  if(piene.length<2)return carte.slice();
  const primo=c=>c.r==='tutto'||c.r==='grande';return[...piene.filter(primo),...piene.filter(c=>!primo(c))].map(c=>c.v)}
const api={PAROLE,INIZI,analizza,cifre,vicine,fraseDi,ordine};g.LuProblema=api;if(typeof module==='object'&&module.exports)module.exports=api;
if(typeof window==='undefined')return;

(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,t,speak}=A;
/* le 4 barre di Sofia (img/strumenti/barre, caselle da dati/strumenti-disegni.json); il titolo dentro il disegno è tolto: il nome è sul pulsante */
const BARRE=[
  {id:'insieme',situazione:'metto-insieme',caselle:[{r:'tutto',x:138,y:40,w:44,h:30},{r:'parte',x:77,y:109,w:44,h:30},{r:'parte',x:213,y:109,w:44,h:30}],
   disegno:'<rect width="320" height="168" rx="16" fill="#FFF4D6"/><rect x="138" y="40" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><path d="M24 96c0-8 4-10 10-10H152.0c4 0 8-2 8-8c0 6 4 8 8 8H286c6 0 10 2 10 10" fill="none" stroke="#1C2340" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="100" width="150" height="48" rx="6" fill="#9FE3CF" stroke="#1C2340" stroke-width="2.5" /><rect x="174" y="100" width="122" height="48" rx="6" fill="#C9D3FF" stroke="#1C2340" stroke-width="2.5" /><rect x="77" y="109" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><rect x="213" y="109" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/>'},
  {id:'tolgo',situazione:'tolgo-resta',caselle:[{r:'tutto',x:138,y:45,w:44,h:30},{r:'resta',x:82,y:111,w:44,h:30},{r:'tolgo',x:218,y:111,w:44,h:30}],
   disegno:'<rect width="320" height="168" rx="16" fill="#FFF4D6"/><rect x="24" y="38" width="272" height="44" rx="6" fill="#FFEDB5" stroke="#1C2340" stroke-width="2.5" /><rect x="138" y="45" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><rect x="24" y="104" width="160" height="44" rx="6" fill="#9FE3CF" stroke="#1C2340" stroke-width="2.5" /><rect x="82" y="111" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><defs><pattern id="tg" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V10" stroke="#5B6280" stroke-width="2"/></pattern></defs><rect x="184" y="104" width="112" height="44" rx="6" fill="url(#tg)" stroke="#1C2340" stroke-width="2.5" stroke-dasharray="7 5"/><rect x="218" y="111" width="44" height="30" rx="8" fill="#FFFFFF"/><rect x="218" y="111" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><path d="M244 156c10 6 24 6 34 0" fill="none" stroke="#1C2340" stroke-width="2" stroke-linecap="round"/><path d="m272 151 7 5-6 6" fill="none" stroke="#1C2340" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'},
  {id:'confronto',situazione:'confronto',caselle:[{r:'grande',x:138,y:47,w:44,h:30},{r:'piccola',x:86,y:111,w:44,h:30},{r:'differenza',x:222,y:111,w:44,h:30}],
   disegno:'<rect width="320" height="168" rx="16" fill="#FFF4D6"/><rect x="24" y="40" width="272" height="44" rx="6" fill="#C9D3FF" stroke="#1C2340" stroke-width="2.5" /><rect x="138" y="47" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><rect x="24" y="104" width="168" height="44" rx="6" fill="#9FE3CF" stroke="#1C2340" stroke-width="2.5" /><rect x="86" y="111" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><rect x="192" y="104" width="104" height="44" rx="6" fill="none" stroke="#1C2340" stroke-width="2" stroke-dasharray="6 5"/><path d="M194 92H294" stroke="#1C2340" stroke-width="2"/><path d="m201 87-7 5 7 5M287 87l7 5-7 5" fill="none" stroke="#1C2340" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="222" y="111" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/>'},
  {id:'gruppi',situazione:'gruppi-uguali',caselle:[{r:'tutto',x:138,y:40,w:44,h:30},{r:'in ogni gruppo',x:36,y:109,w:44,h:30},{r:'gruppi',x:250,y:40,w:46,h:30}],
   disegno:'<rect width="320" height="168" rx="16" fill="#FFF4D6"/><rect x="138" y="40" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><path d="M24 96c0-8 4-10 10-10H152.0c4 0 8-2 8-8c0 6 4 8 8 8H286c6 0 10 2 10 10" fill="none" stroke="#1C2340" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="100" width="68" height="48" rx="6" fill="#FFEDB5" stroke="#1C2340" stroke-width="2.5" /><circle cx="58" cy="124" r="4" fill="#1C2340"/><rect x="92" y="100" width="68" height="48" rx="6" fill="#FFEDB5" stroke="#1C2340" stroke-width="2.5" /><circle cx="126" cy="124" r="4" fill="#1C2340"/><rect x="160" y="100" width="68" height="48" rx="6" fill="#FFEDB5" stroke="#1C2340" stroke-width="2.5" /><circle cx="194" cy="124" r="4" fill="#1C2340"/><rect x="228" y="100" width="68" height="48" rx="6" fill="#FFEDB5" stroke="#1C2340" stroke-width="2.5" /><circle cx="262" cy="124" r="4" fill="#1C2340"/><rect x="36" y="109" width="44" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><path d="M24 158H296" stroke="#1C2340" stroke-width="2"/><path d="M24 153v10M92 153v10M160 153v10M228 153v10M296 153v10" stroke="#1C2340" stroke-width="2"/><rect x="250" y="40" width="46" height="30" rx="8" fill="#FFFFFF" stroke="#1C2340" stroke-width="2" stroke-dasharray="5 4"/><g fill="#1C2340"><circle cx="226" cy="49" r="3"/><circle cx="236" cy="49" r="3"/><circle cx="226" cy="61" r="3"/><circle cx="236" cy="61" r="3"/></g>'}];
const SITUAZIONE={insieme:'strumento.problema.situazione.insieme',tolgo:'strumento.problema.situazione.tolgo',confronto:'strumento.problema.situazione.confronto',gruppi:'strumento.problema.situazione.gruppi'};
const RUOLO={tutto:'strumento.problema.ruolo.tutto',parte:'strumento.problema.ruolo.parte',resta:'strumento.problema.ruolo.resta',tolgo:'strumento.problema.ruolo.tolgo',
  grande:'strumento.problema.ruolo.grande',piccola:'strumento.problema.ruolo.piccola',differenza:'strumento.problema.ruolo.differenza','in ogni gruppo':'strumento.problema.ruolo.ogni',gruppi:'strumento.problema.ruolo.gruppi'};
const SEGNI=[['+','+','strumento.calc.op.piu'],['-','−','strumento.calc.op.meno'],['x','×','strumento.calc.op.per'],[':',':','strumento.calc.op.diviso']];
const ESEMPI=[{s:'insieme',k:'insieme'},{s:'tolgo',k:'tolgo'},{s:'confronto',k:'confronto'},{s:'gruppi',k:'gruppi.per'},{s:'gruppi',k:'gruppi.diviso'}];
const NOMI=[1,2,3,4,5].map(n=>'strumento.problema.passo.'+n);
const V=$('[data-tool="problema"]'),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
/* tutto in memoria: niente store per il testo, le carte, la risposta o gli aiuti (§13.7) */
let S=null,giro=0,scritto='';
const vuoto=()=>({an:null,dom:0,passo:0,max:0,carte:[],cerco:null,barra:null,caselle:[],scelta:null,segno:null,risultato:'',risposta:'',aiuti:0,scegliDomanda:false,fine:false,daFoto:false,controllato:''});
const msg=(k,o={})=>{$('#ppMsg').textContent=k?t(k):'';if(k&&o.dici!==false)speak(t(k),{tocco:true,lu:true})};
/* Lu legge il testo, poi dice la frase (P2 o P3) */
const leggiPoi=(testo,k)=>{$('#ppMsg').textContent=k?t(k):'';const dopo=()=>{if(k&&giro===mio)speak(t(k),{tocco:true,lu:true})},mio=giro;
  if(!speak(testo,{tocco:true,onend:dopo}))dopo()};
const domanda=()=>S&&S.an&&S.an.domande.length?S.an.frasi[S.an.domande[S.dom]]:null;

/* ---- il testo colorato ---- */
function testo(){const box=$('#ppTesto');box.hidden=!S.an;if(!S.an){box.innerHTML='';return}
  const dq=domanda(),qui=S.passo;let h='';
  for(const f of S.an.frasi){let x='';
    for(const p of f.pezzi){
      if(p.tipo==='num'){const preso=S.carte.some(c=>c.i===p.i);
        x+=qui===1?`<button type="button" class="ppNum" data-i="${p.i}" aria-pressed="${preso}">${esc(p.s)}</button>`:`<span class="ppNum">${esc(p.s)}</span>`}
      else if(p.parola&&qui===2&&dq&&f.i===dq.i)x+=`<button type="button" class="ppParola" data-i="${p.i}" aria-pressed="${!!S.cerco&&S.cerco.i===p.i}">${esc(p.s)}</button>`;
      else x+=esc(p.s)}
    x=x.trim();
    if(S.scegliDomanda)h+=`<button type="button" class="ppFrase" data-f="${f.i}">${x}</button> `;
    else if(f.domanda)h+=`<span class="ppDomanda${dq&&f.i===dq.i?' ora':''}"><svg class="ico" aria-hidden="true"><use href="#ico-domanda"/></svg><span class="sr">${esc(t('strumento.problema.domanda.aria'))}: </span>${x}</span> `;
    else h+=`<span class="ppFraseT">${x}</span> `}
  box.innerHTML=h}

/* ---- i 5 cerchi: numero, solo il nome del passo in corso sotto; il lettore di schermo legge tutti i nomi (Sofia) ---- */
function cerchi(){const ol=$('#ppCerchi');ol.hidden=!S.an;$('#ppNomePasso').hidden=!S.an||!S.passo;
  ol.innerHTML=NOMI.map((k,i)=>{const n=i+1;return`<li><button type="button" data-passo="${n}" aria-label="${esc(t('strumento.problema.passo.aria',{n,nome:t(k)}))}"${S.passo===n?' aria-current="step"':''}${n>S.max?' disabled':''}><span aria-hidden="true">${n}</span></button></li>`}).join('');
  $('#ppNomePasso').textContent=S.passo?t(NOMI[S.passo-1]):''}
$('#ppCerchi').addEventListener('click',e=>{const b=e.target.closest('[data-passo]');if(b&&!b.disabled)vai(+b.dataset.passo)});

/* ---- le carte dei numeri ---- */
function carte(dove,scegli){const box=$(dove);box.innerHTML='';
  S.carte.forEach((c,j)=>{const d=document.createElement('div');d.className='ppCarta';
    if(scegli){const b=document.createElement('button');b.type='button';b.className='ppCartaScegli';b.dataset.j=j;b.setAttribute('aria-pressed',S.scelta===j);
      b.innerHTML=`<b>${esc(c.s)}</b>`;b.setAttribute('aria-label',c.testo);d.appendChild(b)}
    else{const s=document.createElement('span');s.className='ppCartaTesto';s.dataset.ascolta=c.frase;s.innerHTML=esc(c.testo).replace(esc(c.s),`<b>${esc(c.s)}</b>`);d.appendChild(s);
      const x=document.createElement('button');x.type='button';x.className='ppTogli';x.dataset.j=j;x.setAttribute('aria-label',t('strumento.problema.carta.togli.aria',{n:c.s}));
      x.innerHTML='<svg class="ico" aria-hidden="true"><use href="#ico-x"/></svg>';d.appendChild(x)}
    box.appendChild(d)});box.hidden=!S.carte.length}
const cerco=dove=>{const c=$(dove);c.hidden=!S.cerco;c.textContent=S.cerco?t('strumento.problema.cerco',{parola:S.cerco.s}):''};

/* ---- passo 3: le barre e il segno ---- */
function barre(){const box=$('#ppBarre');box.innerHTML='';
  BARRE.forEach(b=>{const x=document.createElement('button');x.type='button';x.className='ppBarra';x.dataset.barra=b.id;x.setAttribute('aria-pressed',S.barra===b.id);
    x.innerHTML=`${svg(b,'m')}<span>${esc(t(SITUAZIONE[b.id]))}</span>`;box.appendChild(x)});
  /* le carte si vedono sempre; si mettono nelle caselle quando c'è un disegno */
  const b=BARRE.find(x=>x.id===S.barra),gr=$('#ppGrande');gr.hidden=!b;$('#ppMetti').hidden=!b||!S.carte.length;carte('#ppCarteBarra',true);
  if(!b){gr.innerHTML='';return}
  gr.innerHTML=svg(b,'g')+S.caselle.map((c,k)=>{const L=(c.x+c.w/2)/320*100,T=(c.y-30+c.h/2)/138*100,r=t(RUOLO[c.r]);
    return`<button type="button" class="ppCasella${c.s?' piena':''}" data-k="${k}" style="left:${L}%;top:${T}%" aria-label="${esc(c.s?t('strumento.problema.casella.piena.aria',{ruolo:r,numero:c.s}):t('strumento.problema.casella.vuota.aria',{ruolo:r}))}">${esc(c.s)}</button>`}).join('');}
/* l'id del motivo a righe della barra tolta cambia per ogni disegno: le barre piccole e quella grande stanno nella stessa pagina */
const svg=(b,suf)=>`<svg viewBox="0 30 320 138" aria-hidden="true" focusable="false">${b.disegno.replace(/(id="|url\(#)tg/g,'$1tg'+suf)}</svg>`;
$('#ppBarre').addEventListener('click',e=>{const x=e.target.closest('[data-barra]');if(!x)return;
  if(S.barra!==x.dataset.barra){S.barra=x.dataset.barra;S.caselle=BARRE.find(b=>b.id===S.barra).caselle.map(c=>({...c,v:null,s:''}));S.scelta=S.carte.length?0:null}
  barre();speak(t(SITUAZIONE[S.barra]),{tocco:true})});
/* tocca una carta, poi una casella; toccando una casella piena la carta torna fuori. Lo strumento non dice se va bene */
$('#ppCarteBarra').addEventListener('click',e=>{const b=e.target.closest('[data-j]');if(!b)return;S.scelta=+b.dataset.j;barre()});
$('#ppGrande').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const c=S.caselle[+b.dataset.k];
  if(c.s){c.v=null;c.s='';barre();return}
  const k=S.scelta!=null?S.carte[S.scelta]:null;if(!k)return;c.v=k.cifre;c.s=k.s;
  S.scelta=S.carte.length>1?(S.scelta+1)%S.carte.length:S.scelta;barre();$(`#ppGrande [data-k="${b.dataset.k}"]`).focus()});
function segni(){$('#ppSegni').innerHTML=SEGNI.map(([k,s,n])=>`<button type="button" class="chip ppSegno" data-segno="${k}" aria-pressed="${S.segno===k}" aria-label="${esc(t(n))}">${s}</button>`).join('')}
$('#ppSegni').addEventListener('click',e=>{const b=e.target.closest('[data-segno]');if(!b)return;S.segno=b.dataset.segno;segni();speak(b.getAttribute('aria-label'),{tocco:true})});

/* ---- passo 4: calcolatrice e incolonnare con i numeri delle carte ---- */
const numeri=()=>ordine(S.caselle,S.carte.map(c=>c.cifre)).filter(v=>v!=null);
function calcolo(){const n=numeri(),scrivi=S.segno?n.join(S.segno):n.slice(0,1).join('');
  $('#ppPronti').textContent=n.length?(S.segno?n.join(' '+SEGNI.find(x=>x[0]===S.segno)[1]+' '):n.join('   ')):'';$('#ppPronti').hidden=!n.length;
  $('#ppCalc').hidden=!A.acceso('calc');$('#ppColonna').hidden=!A.acceso('colonna');$('#ppRisultato').value=S.risultato;return scrivi}
$('#ppCalc').onclick=()=>{const s=calcolo();S.via=true;A.tool('calc');if(window.LuCalcScrivi)window.LuCalcScrivi('C'+s)};
$('#ppColonna').onclick=()=>{const n=numeri();S.via=true;A.tool('colonna');if(window.LuColonnaScrivi)window.LuColonnaScrivi(S.segno,n[0]||'',n[1]||'')};
$('#ppRisultato').oninput=e=>{S.risultato=e.target.value.trim()};

/* ---- i passi ---- */
const SEZ=['#ppPasso0','#ppPasso1','#ppPasso2','#ppPasso3','#ppPasso4','#ppPasso5'];
function vai(n,o={}){S.passo=n;S.max=Math.max(S.max,n);S.fine=false;$('#ppAiuto').hidden=true;$('#ppEsempio').hidden=true;giro++;
  SEZ.forEach((s,i)=>{$(s).hidden=i!==n});$('#ppFine').hidden=true;$('#ppAiutami').hidden=!n;$('#ppNuovo').hidden=!S.an;
  $('#ppVuoto').hidden=!!S.an;$('#ppAvanti').hidden=!S.an||n===5||S.scegliDomanda;$('#ppScrivi').hidden=true;$('#ppRispondi [type=submit]').hidden=false;
  cerchi();testo();
  if(n===1){carte('#ppCarte');if(o.dici!==false)msg('strumento.problema.numeri')}
  if(n===2){cerco('#ppCerco');const d=domanda();$('#ppMsg').textContent=t('strumento.problema.cerca');const mio=giro;
    if(o.dici!==false&&d){if(!speak(d.testo,{tocco:true,onend:()=>{if(giro===mio)speak(t('strumento.problema.cerca'),{tocco:true,lu:true})}}))speak(t('strumento.problema.cerca'),{tocco:true,lu:true})}}
  if(n===3){barre();segni();if(o.dici!==false)msg('strumento.problema.disegno')}
  if(n===4){calcolo();msg(null)}
  if(n===5){const d=domanda();$('#ppDomanda5').textContent=d?d.testo:'';cerco('#ppCerco5');$('#ppRisposta').value=S.risposta;if(o.dici!==false)msg('strumento.problema.rispondi')}
  /* il fuoco va sul cerchio del passo: il lettore di schermo dice «Passo 2 di 5: Cosa mi chiede?» */
  if(o.fuoco!==false){const h=n?$('#ppCerchi [aria-current="step"]'):$('#ppTesto');if(h&&!h.hidden){if(!n)h.tabIndex=-1;h.focus()}}}
$('#ppAvanti').onclick=()=>{if(S.passo<5)vai(S.passo+1)};

/* passo 0: il testo arriva dalla foto, scritto o da un esempio */
function carica(txt,o={}){const an=analizza(txt);if(!an.frasi.length)return;
  S={...vuoto(),an,daFoto:!!o.daFoto};S.scegliDomanda=!an.domande.length;vai(0,{fuoco:false});
  leggiPoi(an.testo,S.scegliDomanda?'strumento.problema.nodomanda':an.domande.length>1?'strumento.problema.duedomande':null);$('#ppTesto').tabIndex=-1;$('#ppTesto').focus()}
/* P2: il bambino tocca la frase che è la domanda */
$('#ppTesto').addEventListener('click',e=>{
  const f=e.target.closest('[data-f]');if(f&&S.scegliDomanda){const x=S.an.frasi[+f.dataset.f];x.domanda=true;S.an.domande=[x.i];S.dom=0;S.scegliDomanda=false;vai(0,{fuoco:false});msg(null);$('#ppAvanti').focus();return}
  const nm=e.target.closest('.ppNum[data-i]');if(nm&&S.passo===1){const i=+nm.dataset.i,j=S.carte.findIndex(c=>c.i===i);
    if(j>=0)S.carte.splice(j,1);else{const p=S.an.frasi.flatMap(x=>x.pezzi).find(p=>p.i===i);S.carte.push({i,s:p.s,cifre:cifre(p.s),testo:vicine(S.an,i),frase:fraseDi(S.an,i).testo})}
    testo();carte('#ppCarte');$(`#ppTesto [data-i="${i}"]`).focus();return}
  const pw=e.target.closest('.ppParola');if(pw&&S.passo===2){const i=+pw.dataset.i,p=S.an.frasi.flatMap(x=>x.pezzi).find(p=>p.i===i);
    S.cerco={i,s:p.s};testo();cerco('#ppCerco');$(`#ppTesto [data-i="${i}"]`).focus();speak(p.s,{tocco:true})}});
$('#ppCarte').addEventListener('click',e=>{const x=e.target.closest('.ppTogli');if(!x)return;const c=S.carte[+x.dataset.j];S.carte.splice(+x.dataset.j,1);
  S.caselle.forEach(k=>{if(k.s===c.s&&k.v===c.cifre){k.v=null;k.s=''}});testo();carte('#ppCarte');
  const prossima=$('#ppCarte .ppTogli');(prossima||$(`#ppTesto [data-i="${c.i}"]`)||$('#ppAvanti')).focus()});
$('#ppFoto').onclick=()=>{S.via=true;A.tool('foto')};
$('#ppScriviApri').onclick=()=>{$('#ppScrivi').hidden=false;$('#ppCampo').value=scritto;$('#ppCampo').focus()};
$('#ppCampo').oninput=e=>{scritto=e.target.value};
/* R7: la prima volta con parole forti compare la risposta di sicurezza e il testo resta; toccando di nuovo si va avanti (E1) */
$('#ppScrivi').onsubmit=e=>{e.preventDefault();const txt=$('#ppCampo').value.trim();if(!txt)return;
  if(S.controllato!==txt){const r=A.controllo(txt);if(r){S.controllato=txt;A.sicurezza('problema',r,()=>$('#ppCampo'));return}}
  scritto='';carica(txt)};
let prossimo=0;
$('#ppEsempi').onclick=()=>{const f=A.fascia(),n=f==='c'?8:5;const i=prossimo%n+1;prossimo++;carica(t(`strumento.problema.prova.${i}.testo`))};

/* passo 5: la risposta (R7), poi la fine con P10 (E6). Lu non dice "giusto" */
$('#ppRisposta').oninput=e=>{S.risposta=e.target.value};
$('#ppRispondi').onsubmit=e=>{e.preventDefault();const txt=$('#ppRisposta').value.trim();
  if(txt&&S.controllato!==txt){const r=A.controllo(txt);if(r){S.controllato=txt;A.sicurezza('problema',r,()=>$('#ppRisposta'));return}}
  fine()};
function fine(){S.fine=true;$('#ppFine').hidden=false;$('#ppNuovo').hidden=true;$('#ppRispondi [type=submit]').hidden=true;$('#ppAltro').hidden=A.fascia()!=='c';$('#ppProssima').hidden=!(S.dom+1<S.an.domande.length);
  msg('strumento.problema.fine');$('#ppFine .btn').focus()}
/* problemi a due passaggi (C): si torna al passo 3 con le carte e il risultato di prima come carta nuova */
$('#ppAltro').onclick=()=>{const r=S.risultato.replace(/€/g,'').trim();
  if(r&&/\d/.test(r)&&!S.carte.some(c=>c.cifre===r&&c.risultato))S.carte.push({i:-1-S.carte.length,s:r,cifre:r,testo:r,frase:r,risultato:true});
  S.barra=null;S.caselle=[];S.segno=null;S.scelta=null;S.risultato='';S.risposta='';S.max=3;vai(3)};
/* più domande (P3): una alla volta; le carte restano */
$('#ppProssima').onclick=()=>{S.dom++;S.cerco=null;S.barra=null;S.caselle=[];S.segno=null;S.scelta=null;S.risultato='';S.risposta='';S.max=1;vai(1)};
function nuovo(){giro++;S=vuoto();scritto='';$('#ppCampo').value='';$('#ppRisposta').value='';$('#ppRisultato').value='';const v=V.querySelector('.stSicura');if(v)v.remove();
  vai(0,{fuoco:false});msg('strumento.problema.vuoto')}
$('#ppNuovo').onclick=()=>{nuovo();$('#ppFoto').hidden?$('#ppScriviApri').focus():$('#ppFoto').focus()};
$('#ppFine .ppNuovo2').onclick=$('#ppNuovo').onclick;

/* ---- «Aiutami» (§13.4, E7): P8 la prima volta; poi P9 ogni volta, senza commenti. Mai l'operazione o il risultato ---- */
$('#ppAiutami').onclick=()=>{S.aiuti++;$('#ppEsempio').hidden=true;
  if(S.aiuti===1){$('#ppAiuto').hidden=true;const d=domanda(),mio=++giro;$('#ppMsg').textContent=t('strumento.problema.aiuto.1');
    const p8=()=>{if(giro===mio)speak(t('strumento.problema.aiuto.1'),{tocco:true,lu:true})};
    if(!d||!speak(d.testo,{tocco:true,onend:p8}))p8();return}
  $('#ppMsg').textContent='';$('#ppAiuto').hidden=false;$('#ppAiutoMsg').textContent=t('strumento.problema.aiuto.2');
  speak(t('strumento.problema.aiuto.2'),{tocco:true,lu:true});$('#ppAiutoMsg').focus()};
/* l'esempio della situazione su cui è fermo (se l'ha scelta), altrimenti le 5 carte senza dire quale somiglia */
$('#ppAiutoEsempio').onclick=()=>{$('#ppAiuto').hidden=true;
  if(S.barra){const e=ESEMPI.find(x=>x.s===S.barra&&(S.barra!=='gruppi'||(S.segno===':')===(x.k==='gruppi.diviso')));esempio(e);return}
  const box=$('#ppEsempio');box.hidden=false;box.innerHTML=`<p class="ppEsTit" tabindex="-1">${esc(t('strumento.problema.aiuto.quale'))}</p><div class="ppEsScelta"></div>`;
  ESEMPI.forEach(e=>{const b=document.createElement('button');b.type='button';b.className='btn w ppEsCarta';
    b.innerHTML=`<b>${esc(t(SITUAZIONE[e.s]))}</b><span>${esc(t(`strumento.problema.risolto.${e.k}.testo`))}</span>`;b.onclick=()=>esempio(e);box.querySelector('.ppEsScelta').appendChild(b)});
  speak(t('strumento.problema.aiuto.quale'),{tocco:true,lu:true});box.querySelector('.ppEsTit').focus()};
function esempio(e){const box=$('#ppEsempio'),k=`strumento.problema.risolto.${e.k}`;box.hidden=false;
  box.innerHTML=`<p class="ppEsTit" tabindex="-1"><b>${esc(t(SITUAZIONE[e.s]))}</b></p><ol class="ppEsPassi"><li>${esc(t(k+'.testo'))}</li><li class="ppEsCalc">${esc(t(k+'.calcolo'))}</li><li>${esc(t(k+'.risposta'))}</li></ol>`+
    `<button type="button" class="btn y ppEsTorna">${esc(t('strumento.comune.torna'))}</button>`;
  box.querySelector('.ppEsTorna').onclick=()=>{box.hidden=true;box.innerHTML='';$('#ppAiutami').focus()};
  speak(t(k+'.testo'),{tocco:true});box.querySelector('.ppEsTit').focus()}
/* «Chiedo a un grande»: lo strumento resta com'è, con le carte e il passo (P11) */
$('#ppAiutoGrande').onclick=()=>{$('#ppAiuto').hidden=true;msg('strumento.problema.aiuto.aspetto');$('#ppMsg').tabIndex=-1;$('#ppMsg').focus()};

/* ---- apertura e chiusura ---- */
let pronto=false;
LuStrumenti.registra({id:'problema',
  /* dalla Foto che parla o da Leggi per me: il testo arriva al passo 0, pronto per la lettura (PP5) */
  riceviTesto(txt,o={}){carica(txt,{daFoto:!!o.daFoto});pronto=true},
  apri(){if(pronto){pronto=false;return}S.via=false;$('#ppFoto').hidden=!A.acceso('foto');
    if(!S.an){vai(0,{fuoco:false});msg('strumento.problema.vuoto');return}
    /* tornando dalla calcolatrice o da incolonnare il lavoro è dove era */
    vai(S.passo,{dici:false,fuoco:false})},
  /* chiudendo lo strumento si cancella tutto (§13.7), ma non quando è lui ad aprire foto, calcolatrice o incolonnare */
  chiudi(){zittoLu();if(!S.via)nuovoMuto()}});
const zittoLu=()=>{giro++};
function nuovoMuto(){S=vuoto();scritto='';$('#ppCampo').value='';$('#ppRisposta').value='';$('#ppRisultato').value='';$('#ppTesto').innerHTML=''}
/* uscendo dagli strumenti (Casa, altre parti dell'app) si cancella tutto, anche se il bambino era passato alla calcolatrice */
addEventListener('hashchange',()=>{if(/^#?strumenti/.test(location.hash))return;if(S.an||scritto)nuovoMuto()});
S=vuoto();$('#ppFoto').hidden=!A.acceso('foto');
});
})(typeof globalThis!=='undefined'?globalThis:this);
