/* Agenda dei compiti (LUC-236, voce B; docs/spec-strumenti-v2.md §10, E5 di Elena, Note di Sofia §10). Evoluzione di "La mia lista": stesso id e stesso codice tool:lista.
   Cosa (materia, cosa fare, per quando, pagina, esercizio, nota) e zaino restano solo sul dispositivo (lu-agenda, lu-agenda-imp). Al genitore arrivano solo i minuti.
   Niente "in ritardo", niente rosso, niente numeri, niente notifiche (AG3, AG8). I giorni sono giorni del calendario locale (mezzanotte e ora legale comprese).
   La parte senza DOM (LuAgenda) si prova anche in Node: tools/prova-strumenti.mjs. */
(function(g){
  const MATERIE=['italiano','matematica','inglese','storia','geografia','scienze','tecnologia','arte','musica','motoria','religione','alternativa','civica','altro'];
  /* Religione e Attività alternativa le sceglie l'adulto (§10.4) */
  const MATERIE_INIZIO=MATERIE.filter(m=>m!=='religione'&&m!=='alternativa');
  const COSE=['leggere','scrivere','esercizi','studiare','portare'];
  const OGGETTI=['astuccio','diario','merenda','borraccia','tuta','flauto','biblioteca','firma'];
  const OGGETTI_INIZIO=['astuccio','diario','merenda'];
  const GIORNI_FATTI=3,GIORNI_PASSATI=7;

  /* date come 'AAAA-MM-GG' del calendario locale: a mezzogiorno, così l'ora legale non sposta il giorno */
  const giorno=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
  const daGiorno=s=>{const [a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d,12)};
  const piu=(s,n)=>{const d=daGiorno(s);d.setDate(d.getDate()+n);return giorno(d)};
  const tra=(a,b)=>Math.round((daGiorno(b)-daGiorno(a))/864e5);
  const settimana=s=>daGiorno(s).getDay(); /* 0 domenica … 6 sabato */
  /* «lunedì» è il prossimo lunedì dopo domani (oggi e domani hanno i loro pulsanti) */
  function prossimo(oggi,gs){let d=piu(oggi,2);while(settimana(d)!==gs)d=piu(d,1);return d}

  /* pulizia del giorno: i fatti restano 3 giorni, i passati non spuntati 7 giorni, poi si tolgono senza messaggio e non si riprendono (LUC-260) (AG3, AG4) */
  const pulisci=(compiti,oggi)=>compiti.filter(c=>c.fatto?tra(c.fatto,oggi)<GIORNI_FATTI:!(c.g&&tra(c.g,oggi)>GIORNI_PASSATI));
  /* gruppi della vista (AG2). E5: i passati vanno in fondo a Per oggi, dal più vecchio; la domanda G2 solo sul primo */
  function gruppi(compiti,oggi){const r={oggi:[],domani:[],avanti:[],fatti:[],passati:[]},dom=piu(oggi,1);
    for(const c of pulisci(compiti,oggi)){if(c.fatto)r.fatti.push(c);else if(!c.g)r.avanti.push(c);else if(c.g<oggi)r.passati.push(c);
      else if(c.g===oggi)r.oggi.push(c);else if(c.g===dom)r.domani.push(c);else r.avanti.push(c)}
    const per=(a,b)=>(a.g||'9999').localeCompare(b.g||'9999')||a.n-b.n;
    r.avanti.sort(per);r.passati.sort(per);r.fatti.sort((a,b)=>b.fatto.localeCompare(a.fatto)||a.n-b.n);
    r.oggi=r.oggi.concat(r.passati);r.domanda=r.passati[0]?r.passati[0].n:null;return r}
  /* zaino per domani: materie dei compiti per domani e dell'orario di domani, poi gli oggetti fissi (AG5). Si svuota il giorno dopo */
  function zaino(compiti,imp,oggi){const dom=piu(oggi,1),gs=settimana(dom),ma=new Set();
    pulisci(compiti,oggi).forEach(c=>{if(!c.fatto&&c.g===dom)ma.add(c.m)});((imp.orario||{})[gs]||[]).forEach(m=>ma.add(m));
    return {d:dom,materie:MATERIE.filter(m=>ma.has(m)),oggetti:OGGETTI.filter(o=>(imp.oggetti||OGGETTI_INIZIO).includes(o))}}
  /* le voci di "La mia lista" passano con materia Altro e Nessun giorno (AG6): non si perde niente */
  function daLista(vecchia,oggi){return (vecchia||[]).filter(v=>v&&typeof v.t==='string'&&v.t.trim()).map((v,i)=>({n:i+1,m:'altro',c:null,g:null,nota:v.t.slice(0,80),fatto:v.f?oggi:null}))}

  g.LuAgenda={MATERIE,MATERIE_INIZIO,COSE,OGGETTI,OGGETTI_INIZIO,giorno,piu,tra,settimana,prossimo,pulisci,gruppi,zaino,daLista};
  if(!g.LuStrumenti||!g.document)return;

  let A,V,stato,imp,bozza=null,notaOk='';
  const el=(tag,cl,txt)=>{const e=document.createElement(tag);if(cl)e.className=cl;if(txt!=null)e.textContent=txt;return e};
  const btn=(cl,txt,fn)=>{const b=el('button',cl,txt);b.type='button';b.onclick=fn;return b};
  const oggi=()=>giorno(Date.now());
  const salva=()=>A.store.set('agenda',stato);
  const nome=m=>A.t('strumento.lista.materia.'+m),cosa=c=>A.t('strumento.lista.cosa.'+c),ogg=o=>A.t('strumento.lista.zaino.'+o);
  const quando=(gg,o)=>!gg||gg<o?'':gg===o?A.t('strumento.lista.oggi'):gg===piu(o,1)?A.t('strumento.lista.domani'):A.t('strumento.lista.giorno.'+settimana(gg));
  /* frase costruita che Lu rilegge, senza la nota libera (§10.3) */
  function frase(c,o){const p=[nome(c.m)];if(c.c)p.push(cosa(c.c).toLowerCase());if(c.pag)p.push(A.t('strumento.lista.pagina',{n:c.pag}));
    if(c.es)p.push(A.t('strumento.lista.esercizio',{n:c.es}));const q=quando(c.g,o);if(q)p.push(A.t('strumento.lista.per',{quando:q.toLowerCase()}));return p.join(', ')+'.'}
  function carica(){const o=oggi();stato=A.store.get('agenda',null);
    if(!stato){stato={n:0,compiti:daLista(A.store.get('lista',[]),o),zaino:{d:'',presi:[]}};stato.n=stato.compiti.length;salva()}
    const pul=pulisci(stato.compiti,o);if(pul.length!==stato.compiti.length){stato.compiti=pul;salva()}
    imp=Object.assign({materie:MATERIE_INIZIO,sabato:false,testo:false,orario:{},oggetti:OGGETTI_INIZIO},A.store.get('agenda-imp',{}))}
  const testoLibero=()=>A.fascia()!=='a'||imp.testo; /* AG7: in fascia A la nota si vede solo se l'adulto la mostra */

  /* vista principale (AG2): Per oggi · Per domani · Più avanti · Già fatti (chiuso). Nessun numero accanto ai gruppi */
  function vista(){carica();bozza=null;const o=oggi(),gr=gruppi(stato.compiti,o),box=V.querySelector('.agCorpo');box.innerHTML='';
    const testa=el('div','agTesta');testa.append(btn('btn y','',()=>aggiungi()),btn('btn w agZainoBtn','',zainoVista));
    testa.firstChild.textContent=A.t('strumento.lista.aggiungi');testa.lastChild.textContent=A.t('strumento.lista.zaino');box.appendChild(testa);
    if(!gr.oggi.length&&!gr.domani.length&&!gr.avanti.length){const p=el('p','agVuoto',A.t('strumento.lista.vuota'));box.appendChild(p)}
    for(const k of ['oggi','domani','avanti']){if(!gr[k].length)continue;const s=el('section','agGruppo');s.append(el('h3',null,A.t('strumento.lista.gruppo.'+k)));
      const ul=el('ul','agLista');gr[k].forEach(c=>ul.appendChild(riga(c,o,c.n===gr.domanda)));s.appendChild(ul);box.appendChild(s)}
    if(gr.fatti.length){const d=el('details','agFatti');d.append(el('summary',null,A.t('strumento.lista.gruppo.fatti')));const ul=el('ul','agLista');gr.fatti.forEach(c=>ul.appendChild(riga(c,o,false)));d.appendChild(ul);box.appendChild(d)}
    box.appendChild(el('p','muted',A.t('strumento.lista.dispositivo')))}
  /* spunta: segno oltre al colore (Sofia §10); nello zaino la casella vuota resta, così la riga non si sposta */
  const spunta=(si=true)=>{const x=el('span','agSegno',si?'✓':'');x.setAttribute('aria-hidden','true');return x};
  const svg=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','ico');s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#ico-'+n);s.appendChild(u);return s};
  /* una riga: spunta (piccola luce ferma, niente lodi, AG4), testo che si può ascoltare, e per il passato più vecchio la domanda G2 */
  function riga(c,o,domanda){const li=el('li',c.fatto?'fatto':'');li.dataset.n=c.n;const f=frase(c,o);
    const ck=btn('agCk','',()=>{c.fatto=c.fatto?null:o;salva();vista();const x=V.querySelector(`li[data-n="${c.n}"] .agCk`);if(x)x.focus()});
    ck.setAttribute('aria-pressed',!!c.fatto);ck.setAttribute('aria-label',A.t('strumento.lista.spunta.aria',{voce:f}));if(c.fatto)ck.appendChild(spunta());
    const tx=el('div','agTesto');tx.append(el('b',null,nome(c.m)));const sotto=[c.c&&cosa(c.c),c.pag&&A.t('strumento.lista.pagina.breve',{n:c.pag}),c.es&&A.t('strumento.lista.esercizio.breve',{n:c.es}),!c.fatto&&quando(c.g,o)].filter(Boolean).join(' · ');
    if(sotto)tx.append(el('span',null,sotto));if(c.nota)tx.append(el('span','agNota',c.nota));
    const asc=btn('spk','',()=>A.ascolta(f+(c.nota?' '+c.nota:''),asc));asc.setAttribute('aria-label',A.t('strumento.lista.ascolta.aria',{voce:nome(c.m)}));asc.appendChild(svg('ascolta'));
    li.append(ck,tx,asc);
    if(domanda){const q=el('div','agDomanda');const p=el('p',null,A.t('strumento.lista.passato'));q.append(p,
      btn('btn w',A.t('strumento.lista.passato.togli'),()=>{stato.compiti=stato.compiti.filter(x=>x!==c);salva();vista();V.querySelector('.agTesta .btn').focus()}),
      btn('btn w',A.t('strumento.lista.passato.tieni'),()=>{c.g=null;salva();vista();V.querySelector('.agTesta .btn').focus()}));li.appendChild(q)}
    return li}

  /* aggiungere (AG1): materia → cosa fare (facoltativo) → per quando → «Aggiungi». Pagina, esercizio e nota facoltativi */
  function aggiungi(){bozza={m:null,c:null,g:undefined,pag:'',es:'',nota:''};notaOk='';passo()}
  function scelta(titolo,voci,sel,fn){const s=el('section','agPasso');const h=el('h3',null,titolo);h.tabIndex=-1;const r=el('div','agScelte');r.setAttribute('role','group');r.setAttribute('aria-label',titolo);
    voci.forEach(([v,txt])=>{const b=btn('agScelta',txt,()=>{fn(v);passo({h:h.textContent,b:txt})});b.setAttribute('aria-pressed',sel===v);r.appendChild(b)});s.append(h,r);return s}
  function passo(fuoco){const o=oggi(),box=V.querySelector('.agCorpo');box.innerHTML='';
    box.appendChild(scelta(A.t('strumento.lista.passo.materia'),MATERIE.filter(m=>imp.materie.includes(m)||m==='altro').map(m=>[m,nome(m)]),bozza.m,v=>bozza.m=v));
    box.appendChild(scelta(A.t('strumento.lista.passo.cosa'),COSE.map(c=>[c,cosa(c)]),bozza.c,v=>bozza.c=bozza.c===v?null:v));
    const gs=[1,2,3,4,5].concat(imp.sabato?[6]:[]);
    box.appendChild(scelta(A.t('strumento.lista.passo.quando'),[[o,A.t('strumento.lista.oggi')],[piu(o,1),A.t('strumento.lista.domani')],...gs.map(n=>[prossimo(o,n),A.t('strumento.lista.giorno.'+n)]),[null,A.t('strumento.lista.nessungiorno')]],bozza.g,v=>bozza.g=v));
    const piuBox=el('details','agPiu');piuBox.append(el('summary',null,A.t('strumento.lista.passo.piu')));if(bozza.pag||bozza.es||bozza.nota)piuBox.open=true;
    const num=(k,lab)=>{const l=el('label','agNum');l.append(el('span',null,lab));const i=el('input','campo');i.inputMode='numeric';i.maxLength=4;i.value=bozza[k];i.oninput=()=>{i.value=i.value.replace(/\D/g,'');bozza[k]=i.value};l.appendChild(i);return l};
    piuBox.append(num('pag',A.t('strumento.lista.campo.pagina')),num('es',A.t('strumento.lista.campo.esercizio')));
    if(testoLibero()){const l=el('label','agNum');l.append(el('span',null,A.t('strumento.lista.campo.nota')));const i=el('input','campo agNotaCampo');i.maxLength=80;i.autocomplete='off';i.value=bozza.nota;i.oninput=()=>bozza.nota=i.value;l.appendChild(i);piuBox.appendChild(l)}
    box.appendChild(piuBox);
    const fine=el('div','row2');const ok=btn('btn y agOk',A.t('strumento.lista.aggiungi.fatto'),salvaBozza);ok.disabled=!bozza.m||bozza.g===undefined;
    fine.append(ok,btn('btn w',A.t('strumento.lista.annulla'),()=>{vista();V.querySelector('.agTesta .btn').focus()}));box.appendChild(fine);
    const msg=el('p','note');msg.setAttribute('role','status');msg.textContent=!bozza.m?A.t('strumento.lista.manca.materia'):bozza.g===undefined?A.t('strumento.lista.manca.quando'):'';box.appendChild(msg);
    /* B5 (pre-QA di Davide): dopo una scelta il fuoco resta sul pulsante scelto, così il lettore di schermo dice «premuto» */
    const sec=fuoco&&[...box.querySelectorAll('.agPasso')].find(x=>x.querySelector('h3').textContent===fuoco.h),b=sec&&[...sec.querySelectorAll('.agScelta')].find(x=>x.textContent===fuoco.b);
    (b||box.querySelector('h3')).focus()}
  function salvaBozza(){const nota=bozza.nota.trim().slice(0,80);
    /* R7: la nota scritta passa dal controllo; il compito resta com'è e «Torna allo strumento» riporta al campo (E1). Allo stesso testo non si richiede */
    if(nota&&notaOk!==nota){const r=A.controllo(nota);if(r){notaOk=nota;A.sicurezza('lista',r,()=>V.querySelector('.agNotaCampo')||V.querySelector('.agOk'));return}}
    const o=oggi(),c={n:++stato.n,m:bozza.m,c:bozza.c,g:bozza.g||null,nota,fatto:null};if(+bozza.pag)c.pag=+bozza.pag;if(+bozza.es)c.es=+bozza.es;
    stato.compiti.push(c);salva();vista();A.di(frase(c,o));V.querySelector('.agTesta .btn').focus()}

  /* zaino per domani (AG5): si tocca ogni cosa quando è nello zaino; la casella accesa ha giallo e spunta (Sofia). Domani mattina si svuota */
  function zainoVista(){carica();const o=oggi(),z=zaino(stato.compiti,imp,o);if(stato.zaino.d!==z.d){stato.zaino={d:z.d,presi:[]};salva()}
    const box=V.querySelector('.agCorpo');box.innerHTML='';const h=el('h3',null,A.t('strumento.lista.zaino.titolo'));h.tabIndex=-1;box.append(h,el('p',null,A.t('strumento.lista.zaino.lu')));
    const ul=el('ul','agZaino');[...z.materie.map(m=>['m:'+m,nome(m)]),...z.oggetti.map(x=>['o:'+x,ogg(x)])].forEach(([k,txt])=>{const li=el('li');
      const b=btn('agCk agZ','',()=>{const p=stato.zaino.presi;stato.zaino.presi=p.includes(k)?p.filter(x=>x!==k):p.concat(k);salva();zainoVista();const x=V.querySelector(`[data-k="${k}"]`);if(x)x.focus()});
      b.dataset.k=k;const si=stato.zaino.presi.includes(k);b.setAttribute('aria-pressed',si);b.appendChild(spunta(si));b.append(el('span',null,txt));li.appendChild(b);ul.appendChild(li)});
    box.appendChild(ul);box.appendChild(btn('btn w',A.t('strumento.lista.zaino.chiudi'),()=>{vista();V.querySelector('.agZainoBtn').focus()}));h.focus();A.di(A.t('strumento.lista.zaino.lu'))}

  /* "Per i grandi": materie da mostrare, sabato, nota in fascia A, oggetti fissi, orario della settimana (facoltativo) */
  function impostazioni(box,app){A=A||app;carica();box.innerHTML='';const salvaImp=()=>{A.store.set('agenda-imp',imp);impostazioni(box,app)};
    const tg=(txt,on,fn,id)=>{const b=btn('toggle',txt,fn);b.setAttribute('aria-pressed',!!on);if(id)b.id=id;return b};
    const gruppo=(tit,voci)=>{const d=el('details','agImp');d.append(el('summary',null,tit),...voci);return d};
    box.append(gruppo(A.t('grandi.agenda.materie'),MATERIE.filter(m=>m!=='altro').map(m=>tg(nome(m),imp.materie.includes(m),()=>{imp.materie=imp.materie.includes(m)?imp.materie.filter(x=>x!==m):imp.materie.concat(m);salvaImp();box.querySelector('#gAgM-'+m).focus()},'gAgM-'+m))));
    box.append(tg(A.t('grandi.agenda.sabato'),imp.sabato,()=>{imp.sabato=!imp.sabato;salvaImp();box.querySelector('#gAgSab').focus()},'gAgSab'));
    box.append(tg(A.t('grandi.agenda.testo'),imp.testo,()=>{imp.testo=!imp.testo;salvaImp();box.querySelector('#gAgTesto').focus()},'gAgTesto'));
    box.append(gruppo(A.t('grandi.agenda.oggetti'),OGGETTI.map(o=>tg(ogg(o),imp.oggetti.includes(o),()=>{imp.oggetti=imp.oggetti.includes(o)?imp.oggetti.filter(x=>x!==o):imp.oggetti.concat(o);salvaImp();box.querySelector('#gAgO-'+o).focus()},'gAgO-'+o))));
    const giorni=[1,2,3,4,5].concat(imp.sabato?[6]:[]);
    box.append(gruppo(A.t('grandi.agenda.orario'),[el('p','muted',A.t('grandi.agenda.orario.spiega')),...giorni.map(n=>{const d=el('details','agImp');d.append(el('summary',null,A.t('strumento.lista.giorno.'+n)));
      MATERIE.filter(m=>m!=='altro').forEach(m=>{const on=((imp.orario||{})[n]||[]).includes(m);d.appendChild(tg(nome(m),on,()=>{const o=Object.assign({},imp.orario),a=o[n]||[];o[n]=on?a.filter(x=>x!==m):a.concat(m);imp.orario=o;salvaImp();const x=box.querySelector(`#gAgOr-${n}-${m}`);if(x){x.closest('details').open=true;x.closest('details').parentNode.closest('details').open=true;x.focus()}},`gAgOr-${n}-${m}`))});return d})]))}

  g.LuStrumenti.registra({id:'lista',
    init(app,v){A=app;V=v;const c=el('div','agCorpo');v.append(el('h2',null,A.t('strumento.lista.nome')),c);
      /* mezzanotte: se l'app torna in primo piano in un altro giorno, la vista si rifà */
      document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!V.hidden&&!bozza)vista()})},
    apri(){vista()},chiudi(){bozza=null},impostazioni});
})(typeof window!=='undefined'?window:globalThis);
