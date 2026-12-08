/* Tavola pitagorica (ST3, spec-strumenti-v2 §14.2, LUC-237): tocco un numero a sinistra, poi uno in alto; si illuminano riga e colonna.
   Resta il tocco diretto sulla casella. «Nascondi i risultati» (interruttore del bambino): le caselle diventano vuote, il primo tocco
   dice solo la domanda, il secondo scopre il risultato. Con il numero in testa a una riga si nasconde solo quella tabellina.
   Non è un gioco: niente conteggi, niente tempo, niente giusto o sbagliato; la scelta non si salva (riaprendo i risultati si vedono) */
(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,$$,t,speak}=A;
const g=$('#grid10');let pa=null,visti=new Set(),trucco=false;
/* nascosta: false | 'tutte' | numero della riga; scoperte: caselle già viste ("3x4"); chiesta: la casella del primo tocco */
let nascosta=false,scoperte=new Set(),chiesta=null;
g.innerHTML='<span class="corner" aria-hidden="true">×</span>'+[...Array(10)].map((_,i)=>`<button type="button" class="h col" data-c="${i+1}">${i+1}</button>`).join('');
for(let r=1;r<=10;r++){g.insertAdjacentHTML('beforeend',`<button type="button" class="h row" data-r="${r}">${r}</button>`);for(let c=1;c<=10;c++){g.insertAdjacentHTML('beforeend',`<button type="button" data-r="${r}" data-c="${c}"></button>`)}}
const casella=(r,c)=>g.querySelector(`button[data-r="${r}"][data-c="${c}"]:not(.h)`);
const coperta=(r,c)=>!!nascosta&&(nascosta==='tutte'||nascosta===r)&&!scoperte.has(r+'x'+c);
/* caselle vuote, stesso colore, nessun punto di domanda; il lettore di schermo sente la domanda */
function dipingi(){g.querySelectorAll('button:not(.h)').forEach(x=>{const r=+x.dataset.r,c=+x.dataset.c,cop=coperta(r,c);
    x.textContent=cop?'':r*c;x.classList.toggle('vuota',cop);
    x.setAttribute('aria-label',t(cop?'strumento.pita.domanda.voce':'strumento.pita.risultato.voce',{a:r,b:c,ris:r*c}))});
  $$('#grid10 .h.row').forEach(x=>{const scelta=nascosta===+x.dataset.r;x.classList.toggle('riga',scelta);
    if(nascosta)x.setAttribute('aria-pressed',scelta);else x.removeAttribute('aria-pressed');
    if(nascosta)x.setAttribute('aria-label',t('strumento.pita.riga.aria',{n:x.dataset.r}));else x.removeAttribute('aria-label')});
  $('#pNascondi').setAttribute('aria-pressed',!!nascosta);$('#pCopri').hidden=!nascosta}
function illumina(r,c){g.querySelectorAll('button:not(.h)').forEach(x=>{x.classList.toggle('hl',(+x.dataset.r===r&&+x.dataset.c<=c)||(+x.dataset.c===c&&+x.dataset.r<=r));x.classList.remove('pick')});
  casella(r,c).classList.add('pick');$$('#grid10 .h').forEach(x=>x.classList.toggle('sel',+x.dataset.r===r||+x.dataset.c===c))}
function pitaRis(r,c){illumina(r,c);
  /* nascosta: primo tocco solo la domanda, secondo tocco sulla stessa casella il risultato */
  if(coperta(r,c)){if(chiesta!==r+'x'+c){chiesta=r+'x'+c;$('#pRes').textContent=t('strumento.pita.domanda',{a:r,b:c});$('#pTrick').textContent='';
      speak(t('strumento.pita.domanda.voce',{a:r,b:c}));pa=null;$('#pStep').textContent=t('strumento.pita.passo1');return}
    scoperte.add(r+'x'+c);dipingi();casella(r,c).classList.add('pick')}
  chiesta=null;
  $('#pRes').textContent=t('strumento.pita.risultato',{a:r,b:c,ris:r*c});$('#pRes').dataset.ascolta=t('strumento.pita.risultato.voce',{a:r,b:c,ris:r*c});let voce=t('strumento.pita.risultato.voce',{a:r,b:c,ris:r*c});
  /* aiuto commutativo: al massimo una volta per sessione, quando tocca il contrario di una coppia già vista */
  $('#pTrick').textContent='';if(!trucco&&r!==c&&visti.has(c+'x'+r)){trucco=true;const s=t('strumento.pita.trucco',{a:r,b:c});$('#pTrick').textContent=s;voce+='. '+s}
  visti.add(r+'x'+c);speak(voce);pa=null;$('#pStep').textContent=t('strumento.pita.passo1')}
g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  /* con i risultati nascosti il numero in testa alla riga sceglie la tabellina da ripassare (un altro tocco: di nuovo tutte) */
  if(b.classList.contains('row')&&nascosta){const r=+b.dataset.r;nascosta=nascosta===r?'tutte':r;chiesta=null;dipingi();speak(b.textContent);return}
  if(b.classList.contains('row')){pa=+b.dataset.r;$$('#grid10 .h').forEach(x=>x.classList.toggle('sel',x===b));g.querySelectorAll('button:not(.h)').forEach(x=>x.classList.toggle('hl',+x.dataset.r===pa));$('#pStep').textContent=t('strumento.pita.passo2');speak(String(pa));return}
  if(b.classList.contains('col')){if(pa)pitaRis(pa,+b.dataset.c);else{speak(b.textContent)}return}
  pitaRis(+b.dataset.r,+b.dataset.c)});
$('#pNascondi').onclick=()=>{nascosta=nascosta?false:'tutte';scoperte.clear();chiesta=null;pa=null;dipingi();
  if(nascosta)speak(t('strumento.pita.nascondi.spiega'),{tocco:true,lu:true})};
$('#pCopri').onclick=()=>{scoperte.clear();chiesta=null;dipingi()};
/* ogni volta che si apre lo strumento i risultati si vedono (TP4) */
A.alApri('pita',()=>{nascosta=false;scoperte.clear();chiesta=null;pa=null;$('#pRes').textContent='';$('#pTrick').textContent='';
  $('#pStep').textContent=t('strumento.pita.passo1');g.querySelectorAll('.hl,.pick,.sel').forEach(x=>x.classList.remove('hl','pick','sel'));dipingi()});
dipingi();
/* frecce per muoversi nella griglia, un solo elemento nel Tab (audit-a11y A9) */
const gb=[...g.querySelectorAll('button')];gb.forEach((b,i)=>b.tabIndex=i===0?0:-1);
g.addEventListener('keydown',e=>{const i=gb.indexOf(document.activeElement);if(i<0)return;const d={ArrowRight:1,ArrowLeft:-1,ArrowDown:11,ArrowUp:-11}[e.key];if(!d)return;
  e.preventDefault();const j=i+d;
  if(j<0||j>=gb.length)return;gb[i].tabIndex=-1;gb[j].tabIndex=0;gb[j].focus();gb[j].scrollIntoView({block:'nearest',inline:'nearest'})});
});
