/* Schermata comune dei giochi v2 (LUC-237): «← Giochi», titolo e pallini della partita (fermi, senza numero), Riascolta con l'icona a linea,
   la famiglia o il livello con la lista e il Ripasso (§0.6), la proposta di G1 di Elena (Pausa · Cambia gioco · Continuo), l'aiuto di Lu.
   Ogni gioco (js/giochi/<id>.js) mette il suo contenuto in S.gioco e decide cosa fare; qui solo le parti uguali per tutti */
(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,t}=A;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* o: {id, def() → livelli per fascia, nomeLiv(l), scegliTit, sceltaLiv(l), riprendi(), riascolta(pulsante)} */
A.schermoGioco=o=>{const id=o.id,v=document.createElement('div');v.className='subview';v.dataset.sub=id;v.hidden=true;
  v.innerHTML=`<button class="back" type="button">${esc(t('app.indietro.giochi'))}</button>
    <div class="stage gsStage" data-gioco>
      <div class="ghead"><h2 id="${id}Tit">${esc(t('gioco.'+id+'.nome'))}</h2><span class="prog" aria-hidden="true"></span></div>
      <p class="sr prova" aria-live="polite"></p>
      <div class="gsBarra">
        <button class="btn w gsLivBtn" type="button" aria-expanded="false" aria-controls="${id}Liv"></button>
        <button class="btn w gsRiascolta" type="button"><svg class="ico" aria-hidden="true"><use href="#ico-ascolta"/></svg><span>${esc(t('gioco.comune.riascolta').replace(/^\S*\s/,''))}</span></button>
      </div>
      <div class="gsLiv card" id="${id}Liv" hidden></div>
      <div class="gsToste card" role="group" aria-labelledby="${id}Toste" hidden>
        <p id="${id}Toste" class="gsTosteTxt" tabindex="-1">${esc(t('gioco.comune.toste'))}</p>
        <div class="gsTosteBtn"><button class="btn s" type="button" data-toste="pausa">${esc(t('gioco.comune.toste.pausa'))}</button>
          <button class="btn w" type="button" data-toste="cambia">${esc(t('gioco.comune.toste.cambia'))}</button>
          <button class="btn y" type="button" data-toste="continuo">${esc(t('gioco.comune.toste.continuo'))}</button></div>
      </div>
      <div class="gsGioco"></div>
      <div class="luHint"><span class="luPosto" aria-hidden="true"></span><p class="hintbox gsHint" id="${id}Hint" role="status" aria-live="polite"></p></div>
    </div>`;
  $('[data-s="giochi"]').appendChild(v);
  const q=s=>v.querySelector(s),gioco=q('.gsGioco'),liv=q('.gsLiv'),btn=q('.gsLivBtn'),toste=q('.gsToste');
  q('.back').onclick=()=>A.sub('list');
  let P=null;
  function lista(){const {propri,ripasso}=A.motore.livelliDi(o.def(),A.fascia());
    const b=l=>`<button class="btn w" type="button" data-liv="${esc(l)}" aria-pressed="${!!P&&P.livello===l}">${esc(o.nomeLiv(l))}</button>`;
    liv.innerHTML=`<p class="muted" id="${id}LivTit">${esc(o.scegliTit)}</p><div class="gsLivLista" role="group" aria-labelledby="${id}LivTit">${propri.map(b).join('')}</div>`+
      (ripasso.length?`<p class="muted" id="${id}RipTit">${esc(t('gioco.comune.ripasso'))}</p><div class="gsLivLista" role="group" aria-labelledby="${id}RipTit">${ripasso.map(b).join('')}</div>`:'')}
  btn.onclick=()=>{const apri=btn.getAttribute('aria-expanded')!=='true';btn.setAttribute('aria-expanded',apri);liv.hidden=!apri;
    if(apri){lista();(liv.querySelector('[aria-pressed="true"]')||liv.querySelector('button')).focus()}};
  liv.onclick=e=>{const b=e.target.closest('[data-liv]');if(!b)return;A.zitto();o.sceltaLiv(b.dataset.liv)};
  toste.onclick=e=>{const b=e.target.closest('[data-toste]');if(!b)return;const k=b.dataset.toste;A.zitto();toste.hidden=true;
    if(k==='cambia')return A.sub('list');gioco.hidden=false;o.riprendi();if(k==='pausa')A.respira()};
  q('.gsRiascolta').onclick=e=>o.riascolta(e.currentTarget);
  /* si va avanti quando Lu ha finito; se il bambino è uscito dai giochi, quando ci torna */
  let dopo=null;
  const S={v,q,gioco,
    hint:x=>A.hint('#'+id+'Hint',x),
    lu:nome=>A.luPosa(q('.luPosto'),nome),
    /* Lu parla: con i file della voce di Lu se ci sono tutti, se no con la voce del telefono (§0.1) */
    parla:(testo,chiavi,opt={})=>A.speak(testo,{...opt,...(chiavi&&chiavi.length&&chiavi.every(A.voceHa)?{chiavi,testi:[testo]}:{})}),
    /* partita nuova: il livello si vede sul pulsante, che sparisce se il grande l'ha fissato */
    inizio:(p,fisso)=>{P=p;btn.hidden=!!fisso;q('.gsRiascolta').hidden=false;q('.luHint').hidden=false;btn.textContent=o.nomeLiv(p.livello);btn.setAttribute('aria-expanded','false');liv.hidden=true;toste.hidden=true;gioco.hidden=false},
    /* nessun livello della fascia da giocare (Pesca il suono in C, o senza i suoni approvati): si apre la lista con il Ripasso */
    scegli:()=>{P=null;btn.hidden=true;btn.setAttribute('aria-expanded','true');q('.gsRiascolta').hidden=true;q('.luHint').hidden=true;toste.hidden=true;gioco.hidden=true;
      q('.prog').innerHTML='';lista();liv.hidden=false;const b=liv.querySelector('button');if(b)b.focus()},
    progresso:p=>{q('.prog').innerHTML=[...Array(p.tot)].map((_,i)=>`<i class="${i<p.n?'ok':''}"></i>`).join('');
      q('.prova').textContent=t('gioco.comune.prova.aria',{n:p.n+1,totale:p.tot});S.lu('base')},
    /* G1 di Elena: dopo 3 prove di fila chiuse da Lu, una proposta sola (pausa, cambio gioco o si continua) */
    toste:p=>{if(!p.proponi)return false;gioco.hidden=true;toste.hidden=false;q('.gsTosteTxt').focus();S.parla(t('gioco.comune.toste'),['gioco.comune.toste']);return true},
    /* fine partita: schermata comune dell'app con la frase del gioco e la sfida del motore */
    fine:(p,testo)=>{const r=p.chiudi();P=null;A.fineGioco({g:id,testo,sfida:r.sfida,ultimaOk:r.ultima==='giusta',sfidaSi:p.sfidaSi,sfidaNo:p.sfidaNo})},
    poi:(fn,parlo,ms=700)=>{clearTimeout(dopo);let via=false;
      const vai=()=>{if(via||v.hidden)return;
        if(!v.closest('.scr').classList.contains('on')){addEventListener('hashchange',function h(){if(!v.closest('.scr').classList.contains('on'))return;removeEventListener('hashchange',h);setTimeout(vai,500)});return}
        via=true;fn()};
      dopo=setTimeout(vai,parlo?9000:2200);return()=>{clearTimeout(dopo);dopo=setTimeout(vai,ms)}},
    ferma:()=>{clearTimeout(dopo);P=null}};
  return S};
});
