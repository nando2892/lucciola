/* Timer con pause (LUC-236, voce C; docs/spec-strumenti-v2.md §11, Note di Sofia §11).
   Un disco che si riempie di luce: niente numeri che corrono, niente rosso, niente "scaduto", nessun conto dei pezzi (TM2, §5.3).
   Il tempo si conta dall'ora di partenza: se l'app va in secondo piano, riaprendo si vede dove si è, senza suoni arretrati (TM5).
   Sul dispositivo resta solo il pezzo in corso (lu-timer-ora, si cancella con «Ferma» e «Ho finito») e il tempo suggerito dall'adulto (lu-timer-imp).
   Al genitore arriva solo tool:timer, mai una durata (TM7). La parte senza DOM (LuTimer) si prova anche in Node: tools/prova-strumenti.mjs. */
(function(g){
  /* §11.4: due tempi per fascia, una pausa; l'adulto sceglie solo quale suggerire (TM1) */
  const TEMPI={a:[5,10],b:[10,15],c:[15,20]},PAUSA={a:3,b:5,c:5};
  const tempi=f=>TEMPI[f]||TEMPI.b;
  /* il tempo suggerito va per primo; un valore che non è della fascia non conta */
  const ordine=(f,sugg)=>{const t=tempi(f);return t.includes(sugg)?[sugg].concat(t.filter(x=>x!==sugg)):t.slice()};
  const quanto=(s,ora)=>s&&s.t0!=null?Math.max(0,Math.min(1,(ora-s.t0)/(s.d*60000))):1;
  /* a parole, mai in minuti (TM2) */
  const dove=p=>p<.4?'inizio':p<.75?'meta':'poco';
  /* movimento ridotto: a scalini di un ottavo (§11.5) */
  const scalino=p=>Math.floor(p*8)/8;
  /* stati: lavoro → fine (T2) → pausa → pausafine (T3) → lavoro. Un pezzo o una pausa che finisce mentre l'app è chiusa passa allo stato dopo */
  function avanza(s,ora){if(!s)return null;if(s.f==='lavoro'&&quanto(s,ora)>=1)return {f:'fine',m:s.m};
    if(s.f==='pausa'&&quanto(s,ora)>=1)return {f:'pausafine',m:s.m};return s}
  const COSE=['respira','acqua','stira','lontano','spalle'];

  g.LuTimer={TEMPI,PAUSA,tempi,ordine,quanto,dove,scalino,avanza,COSE};
  if(typeof document==='undefined'||!g.LuStrumenti)return;

  let A,V,corpo,mini,giro=null,lock=null,audio=null;
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const btn=(cls,txt,fn)=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
  const T=(k,v)=>A.t('strumento.timer.'+k,v);
  const leggi=()=>A.store.get('timer-ora',null),scrivi=s=>s?A.store.set('timer-ora',s):localStorage.removeItem('lu-timer-ora');
  const imp=()=>A.store.get('timer-imp',{});
  const min=m=>T('minuti',{n:m});
  /* frase di Lu con il suo pulsante per riascoltarla */
  function frase(txt,id){const r=el('div','tmFrase');const p=el('p',null,txt);p.id=id;p.tabIndex=-1;
    const a=btn('spk','',()=>A.ascolta(txt,a));a.setAttribute('aria-label',T('ascolta.aria',{voce:txt}));a.innerHTML='<svg aria-hidden="true"><use href="#ico-ascolta"/></svg>';
    r.append(p,a);return r}
  function disco(cls,p){const d=el('div','tmDisco '+cls);d.style.setProperty('--p',A.calmo()?scalino(p):p);return d}

  /* suono leggero, mai nel modo silenzioso (TM4). Il contesto audio nasce al tocco di partenza, così il telefono lo lascia suonare */
  function preparaAudio(){try{const C=window.AudioContext||window.webkitAudioContext;if(C&&!audio)audio=new C();if(audio&&audio.state==='suspended')audio.resume()}catch(e){}}
  function suono(){if(A.silenzioso&&A.silenzioso())return;if(!audio)return;try{const c=audio,o=c.createOscillator(),v=c.createGain(),t0=c.currentTime;
    o.type='sine';o.frequency.value=660;v.gain.setValueAtTime(0,t0);v.gain.linearRampToValueAtTime(.08,t0+.08);v.gain.exponentialRampToValueAtTime(.0001,t0+1.2);
    o.connect(v);v.connect(c.destination);o.start(t0);o.stop(t0+1.3)}catch(e){}}

  /* schermo acceso mentre il timer va, dove il dispositivo lo permette (§11.3). Su Android lo fa anche il plugin nativo (voce G) */
  async function tieniAcceso(si){if(A.nativo){try{await A.nativo.tieniAcceso({si})}catch(e){}return}
    try{if(si&&!lock&&navigator.wakeLock&&!document.hidden){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}
    else if(!si&&lock){const l=lock;lock=null;await l.release()}}catch(e){lock=null}}

  function parti(s){scrivi(s);tieniAcceso(true);giri();vista()}
  function ferma(){A.zitto();scrivi(null);tieniAcceso(false);giri();vista();const b=corpo.querySelector('.tmTempo');if(b)b.focus()}

  /* un solo giro ogni 250 ms, solo mentre c'è un disco che si riempie: aggiorna il disco, il piccolo disco e vede la fine */
  function giri(){const s=leggi(),va=s&&(s.f==='lavoro'||s.f==='pausa');
    if(va&&!giro)giro=setInterval(passo,250);if(!va&&giro){clearInterval(giro);giro=null}miniPaint()}
  function passo(){const s=leggi(),n=avanza(s,Date.now());
    /* il suono e T2 solo se la fine si vede ora: niente suoni arretrati dopo una pausa del telefono (TM5) */
    if(n!==s){const ora=!document.hidden&&Date.now()-(s.t0+s.d*60000)<3000;scrivi(n);tieniAcceso(false);giri();if(ora)suono();vista(ora);return}
    const p=quanto(s,Date.now()),d=corpo.querySelector('.tmDisco');if(d)d.style.setProperty('--p',A.calmo()?scalino(p):p);miniPaint()}

  /* TM6: nelle altre schermate degli strumenti un piccolo disco in alto riporta al timer */
  function miniPaint(){if(!mini)return;const s=leggi();mini.hidden=!s||!V.hidden;if(mini.hidden)return;
    const p=s.f==='lavoro'||s.f==='pausa'?quanto(s,Date.now()):1;mini.firstChild.style.setProperty('--p',A.calmo()?scalino(p):p)}

  function vista(fine){const s=avanza(leggi(),Date.now());if(s!==leggi())scrivi(s);corpo.innerHTML='';const f=A.fascia();
    if(!s){/* T1: due tempi grandi, il suggerito per primo */
      corpo.append(frase(T('t1'),'tmT1'));const r=el('div','tmTempi');
      ordine(f,imp()[f]).forEach(m=>{const b=btn('tmTempo btn y',null,()=>{preparaAudio();parti({f:'lavoro',t0:Date.now(),d:m,m})});
        b.append(el('b',null,String(m)),el('span',null,T('minuti.parola',{n:m})));b.setAttribute('aria-label',min(m));r.appendChild(b)});
      corpo.appendChild(r);return}
    if(s.f==='lavoro'||s.f==='pausa'){const pausa=s.f==='pausa';
      const d=disco(pausa?'tmPausa':'',quanto(s,Date.now())),tocca=btn('tmTocca',null,()=>{const k=dove(quanto(leggi(),Date.now()));const x=T(k);st.textContent=x;A.speak(x,{tocco:true})});
      tocca.setAttribute('aria-label',T(pausa?'pausa.disco.aria':'disco.aria'));tocca.appendChild(d);
      const st=el('p','tmDove');st.setAttribute('role','status');corpo.append(tocca,st);
      /* in pausa prima il disco piccolo, poi le cose da fare: si vedono senza scorrere */
      if(pausa){corpo.appendChild(el('h3',null,T('pausa.titolo')));const c=el('div','tmCose');
        COSE.forEach(k=>{const b=btn('tmCosa',T('pausa.'+k),()=>{s.c=s.c===k?null:k;scrivi(s);c.querySelectorAll('.tmCosa').forEach(x=>x.setAttribute('aria-pressed',x===b&&s.c===k));
          if(k==='respira'&&s.c===k&&A.respira)A.respira();else if(s.c===k)A.speak(T('pausa.'+k),{tocco:true})});
          b.setAttribute('aria-pressed',s.c===k);c.appendChild(b)});corpo.appendChild(c)}
      const az=el('div','tmAzioni');/* N1 (pre-QA di Davide): in pausa anche «Ho finito» */
      if(pausa)az.append(btn('btn y',T('riparto'),()=>{preparaAudio();parti({f:'lavoro',t0:Date.now(),d:s.m,m:s.m})}),btn('btn w',T('finito'),ferma));else az.appendChild(btn('btn w tmFerma',T('ferma'),ferma));
      corpo.appendChild(az);return}
    /* fine del pezzo (T2) o della pausa (T3): disco pieno, nessuna partenza da sola */
    const t2=s.f==='fine';corpo.append(disco(t2?'tmPieno':'tmPausa',1),frase(T(t2?'t2':'t3'),'tmFine'));const az=el('div','tmAzioni');
    if(t2)az.append(btn('btn y',T('si'),()=>{preparaAudio();parti({f:'pausa',t0:Date.now(),d:PAUSA[A.fascia()]||5,m:s.m})}),
      btn('btn w',T('ancora'),()=>{preparaAudio();parti({f:'lavoro',t0:Date.now(),d:s.m,m:s.m})}),btn('btn w',T('finito'),ferma));
    else az.append(btn('btn y',T('riparto'),()=>{preparaAudio();parti({f:'lavoro',t0:Date.now(),d:s.m,m:s.m})}),btn('btn w',T('finito'),ferma));
    corpo.appendChild(az);if(fine&&!V.hidden){const p=corpo.querySelector('#tmFine');p.focus();A.speak(T(t2?'t2':'t3'))}}

  /* "Per i grandi": solo quale dei due tempi della fascia suggerire (TM1) */
  function impostazioni(box,app){A=A||app;const f=A.fascia(),i=imp(),ora=ordine(f,i[f])[0];
    box.appendChild(el('p',null,A.t('grandi.timer.suggerito')));const r=el('div','row');
    tempi(f).forEach(m=>{const b=btn('toggle',min(m),()=>{A.store.set('timer-imp',Object.assign({},imp(),{[f]:m}));box.innerHTML='';impostazioni(box,A);box.querySelector('#gTm-'+m).focus()});
      b.id='gTm-'+m;b.setAttribute('aria-pressed',m===ora);r.appendChild(b)});
    box.append(r,el('p','muted',A.t('grandi.timer.spiega')))}

  g.LuStrumenti.registra({id:'timer',
    init(app,v){A=app;V=v;corpo=el('div','tmCorpo');v.append(el('h2',null,T('nome')),corpo);
      mini=btn('tmMini',null,()=>A.tool('timer'));mini.setAttribute('aria-label',T('mini.aria'));mini.appendChild(el('span','tmDisco'));mini.hidden=true;
      document.querySelector('[data-s="strumenti"]').prepend(mini);
      /* la schermata di un altro strumento si apre e si chiude: il piccolo disco segue */
      new MutationObserver(miniPaint).observe(v,{attributes:true,attributeFilter:['hidden']});
      document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const s=leggi();
        if(s&&avanza(s,Date.now())!==s){scrivi(avanza(s,Date.now()));giri();if(!V.hidden)vista()}else if(s&&(s.f==='lavoro'||s.f==='pausa'))tieniAcceso(true)});
      if(leggi()){scrivi(avanza(leggi(),Date.now()));giri()}},
    apri(){vista();giri()},chiudi(){miniPaint()},impostazioni});
})(typeof window!=='undefined'?window:globalThis);
