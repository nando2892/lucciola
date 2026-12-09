/* Completa la parola (spec-giochi-v2 §1, LUC-237). Item: testi/giochi.it.json → parola (tools/parola-item.mjs, dalle tabelle di §1.8).
   Regola fissa (§1.2, PA1): sullo schermo non compare mai una parola scritta male. Un pezzo non giusto non entra nel buco,
   nemmeno mentre si trascina (nota di Sofia): resta sopra il dito e torna giù piano, senza tremare, senza suono, senza colore (G3 di Elena).
   Una famiglia per partita; partita, scalini, G1 e sfida dal motore comune (js/giochi/motore.js).
   Il modello qui sotto è senza DOM: lo prova tools/prova-parola.mjs */
(function(g){
const ACCENTO=/[àèéìòù']/i;
const parola={
  /* il testo giusto intero: la parola con il pezzo giusto o la frase con la parola giusta */
  giusta:it=>it.parola||it.frase.replace('▢',it.pezzi[0]),
  /* cosa dice Lu (lago / l'ago si dicono dentro una frase breve) */
  leggi:it=>it.leggi||parola.giusta(it),
  /* prima e dopo il buco */
  parti:it=>it.parola?[it.parola.slice(0,it.buco[0]),it.parola.slice(it.buco[1])]:it.frase.split('▢'),
  /* PA1: entra nel buco solo il pezzo giusto */
  entra:(it,pezzo)=>pezzo===it.pezzi[0],
  /* risposta "semplice" (§1.4): il pezzo giusto non ha h, accento o apostrofo e non è più lungo degli altri, mentre un altro pezzo lo è */
  semplice:it=>{const [a,...b]=it.pezzi;return!/h/i.test(a)&&!ACCENTO.test(a)&&b.every(x=>x.length>=a.length)&&b.some(x=>x.length>a.length||/h/i.test(x)||ACCENTO.test(x))},
  /* audio con la voce di Lu (§1.9): parola normale e parola piano per D e S, frase intera per H, AP, AC */
  voce:it=>it.fam==='D'||it.fam==='S'?'gioco.parola.w.'+it.parola.toLowerCase():'gioco.parola.f.'+it.id,
  piano:it=>it.fam==='D'||it.fam==='S'?'gioco.parola.piano.'+it.parola.toLowerCase():null,
  /* nome del pezzo per il lettore di schermo, lettera per lettera (pre-QA B2, LUC-252): letto intero, «ho» e «o», «un'» e «un», «è» e «e»
     suonano uguali. nomi: le lettere dell'Alfabetiere (giochi.it.json → alfa_lettere); "acca, o", "u, enne, apostrofo", "e con l'accento" */
  compita:(pezzo,nomi,t)=>[...pezzo.normalize('NFC')].map(c=>{if(c==="'"||c==='’')return t('gioco.parola.pezzo.apostrofo');
    const base=c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),n=nomi[base]||base;
    return base!==c.toLowerCase()?t('gioco.parola.pezzo.accento',{l:n}):n}).join(', '),
  /* livelli (famiglie) di una fascia, dai dati */
  items:(dati,liv)=>(dati&&dati.item&&dati.item[liv])||[]};
g.LuParola=parola;if(typeof module==='object'&&module.exports){module.exports=parola;return}

(window.LuModuli=window.LuModuli||[]).push(A=>{const {$$,t}=A;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const motore=A.motore.crea(A.store);
  let D=null,P=null,it=null,scelta=null,primo=true,nomi={};
  /* nomi delle famiglie per il bambino: D3 e S3 solo "Doppie" e "Suoni difficili" (G4 di Elena) */
  const SOTTO=['D1','D2','S1','S2'],nomeLiv=l=>t('gioco.parola.famiglia.'+l.replace(/\d$/,''))+(SOTTO.includes(l)?' · '+t('gioco.parola.liv.'+l):'');
  const S=A.schermoGioco({id:'parola',def:()=>D.livelli,nomeLiv,scegliTit:t('gioco.parola.famiglia.scegli'),
    sceltaLiv:l=>{scelta=l;avvia()},riprendi:()=>mostra(),
    riascolta:b=>{if(it)A.ascolta(parola.leggi(it),b,A.voceHa(parola.voce(it))?{chiavi:[parola.voce(it)],testi:[parola.leggi(it)]}:{})}});
  const v=S.v,q=S.q,hint=S.hint,parla=S.parla;
  S.gioco.innerHTML=`<div class="paFig"></div><p class="paParola" lang="it"></p><div class="paPezzi" role="group" aria-labelledby="parolaTit"></div>`;
  const pezziBox=q('.paPezzi');
  const fisso=()=>{const x=A.store.get('parola-famiglia','');const {propri}=A.motore.livelliDi(D.livelli,A.fascia());return propri.includes(x)?x:null};

  /* una partita nuova: famiglia fissata dal grande, scelta dal bambino o proposta dal motore */
  function avvia(){A.item().then(I=>{D=I.parola;if(!D)return;nomi=Object.fromEntries(((I.alfa_lettere||{}).lettere||[]).map(x=>[x.l,x.nome]));const f=fisso();
    P=motore.partita({id:'parola',fascia:A.fascia(),def:D.livelli,fisso:f,livello:f?null:scelta,items:l=>parola.items(D,l),semplice:parola.semplice});
    S.inizio(P,f);primo=true;prossima()})}

  function prossima(){it=P.prossima();
    if(!it){const p=P;P=null;return S.fine(p,t('gioco.parola.fine'))}
    if(!S.toste(P))mostra()}

  function mostra(){S.progresso(P);
    v.classList.toggle('paFrase',!!it.frase);S.gioco.dataset.item=it.id;
    /* figura: testo alternativo = la parola giusta (nota di Sofia); nelle frasi senza figura non c'è il riquadro */
    const fig=q('.paFig');fig.hidden=!it.fig;fig.innerHTML=it.fig?`<img src="img/fig/${esc(it.fig)}.svg" alt="${esc(parola.leggi(it).replace(/[.!?]$/,''))}" width="120" height="120">`:'';
    const [pre,post]=parola.parti(it);
    /* le frasi: il buco non resta da solo a inizio riga, sta attaccato alla parola dopo (nota di Sofia) */
    const [,unito,resto]=post.match(/^(\s?\S*)([\s\S]*)$/);
    q('.paParola').innerHTML=`<span>${esc(pre)}</span><span class="paUnito"><span class="paBuco" role="img" aria-label="${esc(t('gioco.parola.buco.aria'))}"></span>${esc(unito)}</span><span>${esc(resto)}</span>`;
    const pz=A.shuffle(it.pezzi);pezziBox.classList.toggle('tre',pz.length>2);
    pezziBox.innerHTML=pz.map(x=>`<button class="paPezzo" type="button" data-v="${esc(x)}" aria-label="${esc(t('gioco.parola.pezzo.aria',{pezzo:parola.compita(x,nomi,t)}))}">${esc(x)}</button>`).join('');
    /* le lettere di Atkinson possono arrivare dopo: si rimisura quando ci sono */
    larghezza();const ora=it;if(document.fonts)document.fonts.load(getComputedStyle(q('.paParola')).font).then(()=>{if(it===ora&&!q('.paBuco.pieno'))larghezza()},()=>{});
    const cons=t(it.frase?'gioco.parola.consegna.frase':'gioco.parola.consegna');hint(cons);
    /* Lu legge la parola intera (§1.3); alla prima prova prima la consegna */
    if(primo){primo=false;parla(cons+' '+parola.leggi(it),[it.frase?'gioco.parola.consegna.frase':'gioco.parola.consegna',parola.voce(it)])}
    else parla(parola.leggi(it),[parola.voce(it)])}

  /* PA2: il buco è largo come il pezzo più lungo + 24 px, uguale per tutti i pezzi (nota di Sofia) */
  function larghezza(){const b=q('.paBuco'),m=document.createElement('span');m.className='paMisura';q('.paParola').appendChild(m);
    let w=0;for(const x of it.pezzi){m.textContent=x;w=Math.max(w,m.getBoundingClientRect().width/(zoom()||1))}m.remove();b.style.width=Math.ceil(w+24)+'px'}
  const zoom=()=>parseFloat(getComputedStyle(document.documentElement).zoom)||1;

  /* il pezzo giusto entra, sottolineato; Lu rilegge la parola giusta */
  function metti(daLu){const b=q('.paBuco');b.textContent=it.pezzi[0];b.classList.add('pieno');b.style.width='';b.removeAttribute('role');b.removeAttribute('aria-label');
    $$('.paPezzo',v).forEach(x=>{x.disabled=true;if(x.dataset.v===it.pezzi[0])x.classList.add('usato')});
    const k=daLu?'gioco.parola.aiuto3':'gioco.parola.giusto.'+(P.giuste%2?1:2),testo=t(k,{parola:parola.leggi(it).replace(/[.!?]$/,'')});
    hint(testo);S.lu(daLu?'pensa':'felice');
    let fatto=null;const parlo=parla(testo,[k,parola.voce(it)],{onend:()=>fatto&&fatto()});fatto=S.poi(()=>{if(P)prossima()},parlo)}

  function scegli(b){if(!it||!P||P.chiusa||b.disabled)return;const x=b.dataset.v;
    if(parola.entra(it,x)){P.giusta();return metti(false)}
    /* G3: il pezzo resta dov'è (o torna giù), niente scossa, niente suono, niente colore; parte lo scalino */
    const n=P.sbaglio();S.lu(n>1?'pensa':'incoraggia');
    if(n===1){const a=t('gioco.parola.aiuto1.'+it.aiuto);hint(a);const pi=parola.piano(it);
      if(pi){const ch=['gioco.parola.aiuto1.'+it.aiuto,pi];
        if(ch.every(A.voceHa))A.speak(a,{chiavi:ch,testi:[a,parola.giusta(it)]});
        /* senza i file: la voce del telefono dice la parola giusta più piano (come nel prototipo) */
        else A.speak(a,{onend:()=>A.speak(parola.giusta(it),{rate:.55})})}
      else parla(a,['gioco.parola.aiuto1.'+it.aiuto])}
    else if(n===2){const a=t('gioco.parola.aiuto2');hint(a);parla(a,['gioco.parola.aiuto2']);
      $$('.paPezzo',v).forEach(y=>y.classList.toggle('acceso',y.dataset.v===it.pezzi[0]))}
    else metti(true)}

  /* tocco (basta sempre) e trascinamento: il pezzo trascinato resta sopra il dito, mai dentro il buco */
  let tr=null;
  pezziBox.addEventListener('click',e=>{const b=e.target.closest('.paPezzo');if(!b)return;if(tr&&tr.mosso){tr=null;return}tr=null;scegli(b)});
  pezziBox.addEventListener('pointerdown',e=>{const b=e.target.closest('.paPezzo');if(!b||b.disabled||e.button>0)return;
    tr={b,x:e.clientX,y:e.clientY,mosso:false,id:e.pointerId}});
  addEventListener('pointermove',e=>{if(!tr||e.pointerId!==tr.id)return;const dx=e.clientX-tr.x,dy=e.clientY-tr.y;
    if(!tr.mosso&&Math.hypot(dx,dy)<10)return;
    if(!tr.mosso){tr.mosso=true;tr.b.classList.add('trascina');try{tr.b.setPointerCapture(tr.id)}catch(_){}}
    const z=zoom(),h=tr.b.getBoundingClientRect().height/z;
    /* il pezzo sta sopra il dito (la sua base 16 px sopra il punto toccato): sopra il buco non sembra mai una lettera della parola */
    tr.b.style.transform=`translate(${dx/z}px,${dy/z-h/2-16}px)`});
  const lascia=e=>{if(!tr||e.pointerId!==tr.id||!tr.mosso){if(tr&&!tr.mosso)tr=null;return}const b=tr.b,r=q('.paBuco').getBoundingClientRect();
    const sopra=e.clientX>=r.left-12&&e.clientX<=r.right+12&&e.clientY>=r.top-24&&e.clientY<=r.bottom+24;
    /* torna giù piano (250 ms), subito con il movimento ridotto */
    b.classList.remove('trascina');b.classList.toggle('subito',A.calmo());b.style.transform='';
    if(sopra&&e.type==='pointerup')scegli(b);
    setTimeout(()=>{if(tr&&tr.b===b)tr=null},50)};
  addEventListener('pointerup',lascia);addEventListener('pointercancel',lascia);

  A.gioco({id:'parola',avvia,lascia:()=>{S.ferma();P=null;it=null;scelta=null},
    /* "Per i grandi" (§1.3): fissare la famiglia che si fa a scuola; solo le famiglie della fascia */
    impostazioni:(el,app)=>{const f=app.fascia(),l=(D||{}).livelli;const fai=ll=>{el.innerHTML='';
      app.sceltaGrandi(el,t('grandi.giochi.parola.famiglia'),'parola-famiglia',[['',t('grandi.giochi.parola.famiglia.libera')]].concat(ll[f].map(x=>[x,nomeLiv(x)])),'');
      const p=document.createElement('p');p.className='muted';p.textContent=t('grandi.giochi.parola.famiglia.spiega');el.appendChild(p)};
      if(l)fai(l);else app.item().then(I=>{D=I.parola;fai(D.livelli)})}})
});
})(typeof globalThis!=='undefined'?globalThis:this);
