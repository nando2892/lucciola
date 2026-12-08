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
  /* livelli (famiglie) di una fascia, dai dati */
  items:(dati,liv)=>(dati&&dati.item&&dati.item[liv])||[]};
g.LuParola=parola;if(typeof module==='object'&&module.exports){module.exports=parola;return}

(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,$$,t}=A;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const motore=A.motore.crea(A.store);
  let D=null,P=null,it=null,scelta=null,dopo=null,ultima={testo:'',chiavi:null},primo=true;
  const v=document.createElement('div');v.className='subview';v.dataset.sub='parola';v.hidden=true;
  v.innerHTML=`<button class="back" type="button" data-t="app.indietro.giochi">${esc(t('app.indietro.giochi'))}</button>
    <div class="stage paStage" data-gioco>
      <div class="ghead"><h2 id="paTit">${esc(t('gioco.parola.nome'))}</h2><span class="prog" aria-hidden="true"></span></div>
      <p class="sr prova" aria-live="polite"></p>
      <div class="paBarra">
        <button class="btn w paFamBtn" type="button" aria-expanded="false" aria-controls="paFam"></button>
        <button class="btn w paRiascolta" type="button"><svg class="ico" aria-hidden="true"><use href="#ico-ascolta"/></svg><span>${esc(t('gioco.comune.riascolta').replace(/^\S*\s/,''))}</span></button>
      </div>
      <div class="paFam card" id="paFam" hidden></div>
      <div class="paToste card" role="group" aria-labelledby="paTosteTxt" hidden>
        <p id="paTosteTxt" tabindex="-1">${esc(t('gioco.comune.toste'))}</p>
        <div class="paTosteBtn"><button class="btn s" type="button" data-toste="pausa">${esc(t('gioco.comune.toste.pausa'))}</button>
          <button class="btn w" type="button" data-toste="cambia">${esc(t('gioco.comune.toste.cambia'))}</button>
          <button class="btn y" type="button" data-toste="continuo">${esc(t('gioco.comune.toste.continuo'))}</button></div>
      </div>
      <div class="paGioco">
        <div class="paFig"></div>
        <p class="paParola" lang="it"></p>
        <div class="paPezzi" role="group" aria-labelledby="paTit"></div>
        <div class="luHint"><span class="luPosto" aria-hidden="true"></span><p class="hintbox paHint" role="status" aria-live="polite"></p></div>
      </div>
    </div>`;
  $('[data-s="giochi"]').appendChild(v);
  const q=s=>v.querySelector(s),pezziBox=q('.paPezzi'),hintEl=q('.paHint');
  q('.back').onclick=()=>A.sub('list');

  /* nomi delle famiglie per il bambino: D3 e S3 solo "Doppie" e "Suoni difficili" (G4 di Elena) */
  const SOTTO=['D1','D2','S1','S2'],nomeLiv=l=>t('gioco.parola.famiglia.'+l.replace(/\d$/,''))+(SOTTO.includes(l)?' · '+t('gioco.parola.liv.'+l):'');
  const fisso=()=>{const x=A.store.get('parola-famiglia','');const {propri}=A.motore.livelliDi(D.livelli,A.fascia());return propri.includes(x)?x:null};

  /* Lu parla: con i file della voce di Lu se ci sono tutti, se no con la voce del telefono (§0.1) */
  function parla(testo,chiavi,opt={}){ultima={testo,chiavi};
    const ok=A.speak(testo,{...opt,...(chiavi&&chiavi.every(A.voceHa)?{chiavi,testi:[testo]}:{})});return ok}
  const hint=x=>A.hint('.paHint',x);

  function famiglie(){const box=q('#paFam'),{propri,ripasso}=A.motore.livelliDi(D.livelli,A.fascia());
    const btn=l=>`<button class="btn w" type="button" data-liv="${l}" aria-pressed="${P&&P.livello===l}">${esc(nomeLiv(l))}</button>`;
    box.innerHTML=`<p class="muted" id="paFamTit">${esc(t('gioco.parola.famiglia.scegli'))}</p><div class="paFamLista" role="group" aria-labelledby="paFamTit">${propri.map(btn).join('')}</div>`+
      (ripasso.length?`<p class="muted" id="paRipTit">${esc(t('gioco.comune.ripasso'))}</p><div class="paFamLista" role="group" aria-labelledby="paRipTit">${ripasso.map(btn).join('')}</div>`:'')}
  q('.paFamBtn').onclick=e=>{const b=e.currentTarget,apri=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',apri);q('#paFam').hidden=!apri;
    if(apri){famiglie();(q('#paFam [aria-pressed="true"]')||q('#paFam button')).focus()}};
  q('#paFam').onclick=e=>{const b=e.target.closest('[data-liv]');if(!b)return;scelta=b.dataset.liv;A.zitto();avvia()};

  q('.paToste').onclick=e=>{const b=e.target.closest('[data-toste]');if(!b)return;const k=b.dataset.toste;A.zitto();q('.paToste').hidden=true;
    if(k==='pausa'){q('.paGioco').hidden=false;mostra();A.respira()}
    else if(k==='cambia')A.sub('list');
    else{q('.paGioco').hidden=false;mostra()}};
  q('.paRiascolta').onclick=e=>{if(it)A.ascolta(parola.leggi(it),e.currentTarget,A.voceHa(parola.voce(it))?{chiavi:[parola.voce(it)],testi:[parola.leggi(it)]}:{})};

  /* una partita nuova: famiglia fissata dal grande, scelta dal bambino o proposta dal motore */
  function avvia(){A.item().then(I=>{D=I.parola;if(!D)return;const f=fisso();
    P=motore.partita({id:'parola',fascia:A.fascia(),def:D.livelli,fisso:f,livello:f?null:scelta,items:l=>parola.items(D,l),semplice:parola.semplice});
    const b=q('.paFamBtn');b.hidden=!!f;b.textContent=nomeLiv(P.livello);b.setAttribute('aria-expanded','false');q('#paFam').hidden=true;
    q('.paToste').hidden=true;q('.paGioco').hidden=false;primo=true;prossima()})}

  function prossima(){clearTimeout(dopo);it=P.prossima();
    if(!it){const p=P,r=p.chiudi();P=null;
      return A.fineGioco({g:'parola',testo:t('gioco.parola.fine'),sfida:r.sfida,ultimaOk:r.ultima==='giusta',sfidaSi:p.sfidaSi,sfidaNo:p.sfidaNo})}
    /* G1 di Elena: dopo 3 prove di fila chiuse da Lu, una proposta sola (pausa, cambio gioco o si continua) */
    if(P.proponi){q('.paGioco').hidden=true;const x=q('.paToste');x.hidden=false;q('#paTosteTxt').focus();parla(t('gioco.comune.toste'),['gioco.comune.toste']);return}
    mostra()}

  function mostra(){const box=v,n=P.n;A.luPosa(q('.luPosto'),'base');
    box.querySelector('.prog').innerHTML=[...Array(P.tot)].map((_,i)=>`<i class="${i<n?'ok':''}"></i>`).join('');
    box.querySelector('.prova').textContent=t('gioco.comune.prova.aria',{n:n+1,totale:P.tot});
    v.classList.toggle('paFrase',!!it.frase);q('.paGioco').dataset.item=it.id;
    /* figura: testo alternativo = la parola giusta (nota di Sofia); nelle frasi senza figura non c'è il riquadro */
    const fig=q('.paFig');fig.hidden=!it.fig;fig.innerHTML=it.fig?`<img src="img/fig/${esc(it.fig)}.svg" alt="${esc(parola.leggi(it).replace(/[.!?]$/,''))}" width="120" height="120">`:'';
    const [pre,post]=parola.parti(it);
    /* le frasi: il buco non resta da solo a inizio riga, sta attaccato alla parola dopo (nota di Sofia) */
    const [,unito,resto]=post.match(/^(\s?\S*)([\s\S]*)$/);
    q('.paParola').innerHTML=`<span>${esc(pre)}</span><span class="paUnito"><span class="paBuco" role="img" aria-label="${esc(t('gioco.parola.buco.aria'))}"></span>${esc(unito)}</span><span>${esc(resto)}</span>`;
    const pz=A.shuffle(it.pezzi);pezziBox.classList.toggle('tre',pz.length>2);
    pezziBox.innerHTML=pz.map(x=>`<button class="paPezzo" type="button" data-v="${esc(x)}" aria-label="${esc(t('gioco.parola.pezzo.aria',{pezzo:x}))}">${esc(x)}</button>`).join('');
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
    hint(testo);A.luPosa(q('.luPosto'),daLu?'pensa':'felice');
    /* si va avanti quando Lu ha finito; se il bambino è uscito dai giochi, quando ci torna */
    let via=false;const vai=()=>{if(via||!P||v.hidden)return;
      if(!v.closest('.scr').classList.contains('on')){addEventListener('hashchange',function h(){if(!v.closest('.scr').classList.contains('on'))return;removeEventListener('hashchange',h);setTimeout(vai,500)});return}
      via=true;prossima()};
    const parlo=parla(testo,[k,parola.voce(it)],{onend:()=>{clearTimeout(dopo);dopo=setTimeout(vai,700)}});
    dopo=setTimeout(vai,parlo?9000:2200)}

  function scegli(b){if(!it||!P||P.chiusa||b.disabled)return;const x=b.dataset.v;
    if(parola.entra(it,x)){P.giusta();return metti(false)}
    /* G3: il pezzo resta dov'è (o torna giù), niente scossa, niente suono, niente colore; parte lo scalino */
    const n=P.sbaglio();A.luPosa(q('.luPosto'),n>1?'pensa':'incoraggia');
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

  A.gioco({id:'parola',avvia,lascia:()=>{clearTimeout(dopo);P=null;it=null;scelta=null},
    /* "Per i grandi" (§1.3): fissare la famiglia che si fa a scuola; solo le famiglie della fascia */
    impostazioni:(el,app)=>{const f=app.fascia(),l=(D||{}).livelli;const fai=ll=>{el.innerHTML='';
      app.sceltaGrandi(el,t('grandi.giochi.parola.famiglia'),'parola-famiglia',[['',t('grandi.giochi.parola.famiglia.libera')]].concat(ll[f].map(x=>[x,nomeLiv(x)])),'');
      const p=document.createElement('p');p.className='muted';p.textContent=t('grandi.giochi.parola.famiglia.spiega');el.appendChild(p)};
      if(l)fai(l);else app.item().then(I=>{D=I.parola;fai(D.livelli)})}})
});
})(typeof globalThis!=='undefined'?globalThis:this);
