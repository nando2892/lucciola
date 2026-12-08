/* Foto che parla (LUC-236, voce A; docs/spec-strumenti-v2.md §5, E3 di Elena, Note di Sofia §5).
   Il bambino fotografa la pagina del libro, sceglie i pezzi e li ascolta in "Leggi per me" (passo 3, con la miniatura fissa).
   OCR solo sul dispositivo con Tesseract.js 7.0.0 e il modello italiano dal nostro sito (docs/librerie-esterne.md, 5 condizioni di Davide in LUC-241):
   percorsi tutti locali, workerBlobURL false, modello 4.0.0_best_int, cacheMethod 'none' (la cache offline è del service worker, lucciola-ocr-1).
   Foto e testo solo in memoria: mai in localStorage, IndexedDB, Cache Storage o galleria (FT8). Si cancellano con «Nuova foto» e tornando alla Casa.
   La parte senza DOM (LuFoto) si prova anche in Node: tools/prova-strumenti.mjs. */
(function(g){
  /* righe dello stesso blocco = un paragrafo; "conden-" + "sazione" = "condensazione" quando la riga dopo comincia minuscola (§5.3) */
  const SPEZZATA=/[A-Za-zÀ-ÖØ-öø-ÿ]-$/,MINUSCOLA=/^[a-zà-öø-ÿ]/;
  function attacca(a,b,sep){if(!a)return b;if(!b)return a;return SPEZZATA.test(a)&&MINUSCOLA.test(b)?a.slice(0,-1)+b:a+sep+b}
  const paragrafo=righe=>righe.map(r=>r.replace(/\s+/g,' ').trim()).filter(Boolean).reduce((t,r)=>attacca(t,r,' '),'');
  /* i pezzi scelti, nell'ordine scelto: anche tra due colonne la parola spezzata si riunisce */
  const testo=pezzi=>pezzi.map(p=>p.testo).filter(Boolean).reduce((t,p)=>attacca(t,p,'\n\n'),'');
  /* numero di pagina da solo in un angolo: si toglie */
  const PAGINA=/^(pag\.?\s*)?\d{1,3}$/i;
  const numeroPagina=(p,W,H)=>PAGINA.test(p.testo.trim())&&(p.y1<H*.12||p.y0>H*.88);
  /* com'è andata la foto (§5.4). parole = [{t, c}] con c = fiducia 0–100. luce = media 0–255; nitido = varianza del laplaciano */
  const LUCE_MIN=60,NITIDO_MIN=40;
  function giudica({parole,luce,nitido}){const buone=parole.filter(p=>p.c>=60&&/[A-Za-zÀ-ÿ]{2,}/.test(p.t)),
      media=parole.length?parole.reduce((s,p)=>s+p.c,0)/parole.length:0;
    if(buone.length>=3&&media>=55)return 'ok';
    if(luce<LUCE_MIN)return 'scura';
    if(nitido<NITIDO_MIN)return 'mossa';
    return 'mano'} /* nessun testo stampato: F10 + F11, anche per il giocattolo (E3) */
  /* luce media e nitidezza su una versione piccola in grigi */
  function misura(px,w,h){const gr=new Float32Array(w*h);let s=0;
    for(let i=0;i<w*h;i++){const v=.299*px[i*4]+.587*px[i*4+1]+.114*px[i*4+2];gr[i]=v;s+=v}
    let n=0,m=0,q=0;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,l=4*gr[i]-gr[i-1]-gr[i+1]-gr[i-w]-gr[i+w];n++;m+=l;q+=l*l}
    m/=n||1;return {luce:s/(w*h||1),nitido:n?q/n-m*m:0}}
  /* dopo 2 tentativi di fila non riusciti sulla stessa pagina, niente terza foto: F14 */
  const TENTATIVI=2;

  g.LuFoto={attacca,paragrafo,testo,numeroPagina,giudica,misura,TENTATIVI,LUCE_MIN,NITIDO_MIN};
  if(typeof document==='undefined'||!g.LuStrumenti)return;

  /* dove sta Tesseract, rispetto alla pagina (data-ocr). B1 (pre-QA di Davide): nella build web sta dentro /app/,
     perché il Web Worker è controllato dal service worker solo se il suo indirizzo è dentro l'area del service worker */
  const BASE=new URL(document.currentScript.dataset.ocr||'js/vendor/tesseract-7.0.0/',location.href).href;
  let A,V,corpo,passi,motore=null;
  /* in memoria e basta */
  let foto=null,fotoUrl=null,pag=null,pezzi=[],scelti=[],tentativi=0,giro=0,flusso=null;
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
  const btn=(cls,txt,fn)=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
  const T=(k,v)=>A.t('strumento.foto.'+k,v);
  function frase(txt){const r=el('div','tmFrase fFrase');const p=el('p',null,txt);p.tabIndex=-1;
    const a=btn('spk','',()=>A.ascolta(txt,a));a.setAttribute('aria-label',T('ascolta.aria',{voce:txt}));a.innerHTML='<svg aria-hidden="true"><use href="#ico-ascolta"/></svg>';
    r.append(p,a);return r}
  const nonSalva=()=>el('p','muted fNonSalva',T('nonsalva'));
  /* indicatore dei 3 passi (Sofia §5): il passo fatto ha la spunta */
  function passo(n){passi.innerHTML='';[1,2,3].forEach(i=>{const li=el('li',i<n?'fatto':i===n?'ora':'');li.append(el('span','fNum',i<n?'✓':String(i)),el('span',null,T('passo.'+i)));
    if(i===n)li.setAttribute('aria-current','step');passi.appendChild(li)})}
  function pulisci(){giro++;fermaCamera();if(fotoUrl)URL.revokeObjectURL(fotoUrl);if(pag)URL.revokeObjectURL(pag.url);foto=null;fotoUrl=null;pag=null;pezzi=[];scelti=[]}

  /* Passo 0: stato vuoto (F1) */
  function vuoto(){pulisci();corpo.innerHTML='';passo(1);
    const ill=el('div','fVuoto');ill.innerHTML='<svg aria-hidden="true"><use href="#ico-leggi"/></svg>';
    const file=el('input');file.type='file';file.accept='image/*';file.hidden=true;file.id='fFile';file.onchange=()=>{const f=file.files&&file.files[0];file.value='';if(f)leggi(f)};
    corpo.append(frase(T('f1')),ill,btn('btn y fScatta',T('scatta'),camera),btn('btn w fUsa',T('usa'),()=>file.click()),file,nonSalva())}

  /* Fotocamera: la prima volta Lu spiega prima della richiesta del sistema (F2); se è negata lo strumento resta usabile (F3, FT7) */
  function camera(){if(!A.store.get('foto-cam-spiegato',false)){corpo.innerHTML='';corpo.append(frase(T('f2')),btn('btn y',T('avanti'),()=>{A.store.set('foto-cam-spiegato',true);camera()}),btn('btn w',T('usa'),()=>$file().click()),$file(true));return}
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$file().click();return}
    navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false}).then(inquadra,e=>{
      if(e&&(e.name==='NotAllowedError'||e.name==='SecurityError'))negata();else{$file().click()}})}
  const $file=(nuovo)=>{let f=corpo.querySelector('#fFile');if(!f||nuovo){f=el('input');f.type='file';f.accept='image/*';f.hidden=true;f.id='fFile';f.onchange=()=>{const x=f.files&&f.files[0];f.value='';if(x)leggi(x)}}return f};
  function negata(){corpo.innerHTML='';passo(1);const f=$file(true);
    corpo.append(frase(T('f3')),btn('btn y fUsa',T('usa'),()=>f.click()),f,btn('btn w fScrivi',T('scrivi'),scrivi),nonSalva())}
  const scrivi=()=>{pulisci();A.leggiPerMe({testo:'',da:'foto'})};
  function fermaCamera(){if(flusso){flusso.getTracks().forEach(t=>t.stop());flusso=null}}

  /* Passo 1: inquadra con 4 angoli fermi, scatto a mano: niente scatto automatico, conto alla rovescia o lampo (FT2) */
  function inquadra(s){flusso=s;corpo.innerHTML='';passo(1);const box=el('div','fInquadra'),v=el('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.srcObject=s;v.setAttribute('aria-label',T('anteprima.aria'));
    ['a','b','c','d'].forEach(k=>box.appendChild(el('span','fAngolo '+k)));box.prepend(v);v.play().catch(()=>{});
    const sc=btn('fScatto',null,()=>{if(!v.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);
      fermaCamera();c.toBlob(b=>{if(b)controlla(b)},'image/jpeg',.92)});
    sc.setAttribute('aria-label',T('scatta'));const lab=el('p','fScattoNome',T('scatta'));lab.setAttribute('aria-hidden','true');
    corpo.append(frase(T('f4')),box,sc,lab,nonSalva(),btn('btn w',T('annulla'),vuoto))}
  /* «Va bene questa?» Sì · Rifai */
  function controlla(b){foto=b;fotoUrl=URL.createObjectURL(b);corpo.innerHTML='';passo(1);const im=el('img','fAnteprima');im.src=fotoUrl;im.alt=T('foto.aria');
    const r=el('div','row2');r.append(btn('btn y',T('si'),()=>leggi(b)),btn('btn w',T('rifai'),()=>{pulisci();camera()}));
    corpo.append(im,el('p','fDomanda',T('vabene')),r,nonSalva());corpo.querySelector('.fDomanda').tabIndex=-1;corpo.querySelector('.fDomanda').focus()}

  /* Tesseract si carica solo qui, la prima volta che serve (non è nella cache iniziale) */
  function carica(){if(motore)return motore;
    motore=new Promise((ok,ko)=>{if(window.Tesseract)return ok();const s=document.createElement('script');s.src=BASE+'tesseract.min.js';s.onload=()=>ok();s.onerror=()=>ko(new Error('rete'));document.head.appendChild(s)})
      .then(()=>window.Tesseract.createWorker('ita',1,{workerPath:BASE+'worker.min.js',corePath:BASE+'core/',langPath:BASE+'lang',workerBlobURL:false,cacheMethod:'none',gzip:true}))
      /* pagina automatica (PSM 3): trova colonne, riquadri e didascalie come pezzi separati. Di fabbrica Tesseract.js legge tutto come un solo blocco */
      .then(w=>w.setParameters({tessedit_pageseg_mode:'3'}).then(()=>w))
      .catch(e=>{motore=null;throw e});return motore}
  /* F13: la prima volta, senza rete, il modello non c'è ancora */
  async function modelloPronto(){if(motore||navigator.onLine!==false)return true;try{return !!(window.caches&&await caches.match(BASE+'lang/ita.traineddata.gz'))}catch(e){return false}}

  function immagine(b){return new Promise((ok,ko)=>{const u=URL.createObjectURL(b),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);ok(im)};im.onerror=()=>{URL.revokeObjectURL(u);ko(new Error('immagine'))};im.src=u})}
  function tela(im,ang,max){const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k),c=document.createElement('canvas'),q=ang%180?[h,w]:[w,h];
    c.width=q[0];c.height=q[1];const x=c.getContext('2d');x.translate(q[0]/2,q[1]/2);x.rotate(ang*Math.PI/180);x.drawImage(im,-w/2,-h/2,w,h);return c}
  const parole=d=>(d.blocks||[]).flatMap(b=>(b.paragraphs||[]).flatMap(p=>(p.lines||[]).flatMap(l=>(l.words||[]).map(w=>({t:w.text,c:w.confidence})))));
  function blocchi(d,W,H){return (d.blocks||[]).map(b=>({testo:(b.paragraphs||[]).map(p=>paragrafoDi(p)).filter(Boolean).join(' '),...b.bbox}))
    .filter(p=>p.testo&&/[A-Za-zÀ-ÿ0-9]/.test(p.testo)&&!numeroPagina(p,W,H))}
  const paragrafoDi=p=>paragrafo((p.lines||[]).map(l=>l.text||''));

  /* Riconoscimento: «Sto leggendo la foto» con 3 puntini fermi; dopo 10 secondi F5 e «Lascia stare» */
  async function leggi(b){const io=++giro;fermaCamera();if(!foto||foto!==b){if(fotoUrl)URL.revokeObjectURL(fotoUrl);foto=b;fotoUrl=URL.createObjectURL(b)}
    corpo.innerHTML='';passo(1);const st=el('p','fLegge');st.setAttribute('role','status');st.append(el('span',null,T('leggendo')),el('span','fPunti'));st.lastChild.setAttribute('aria-hidden','true');
    [0,1,2].forEach(()=>st.lastChild.appendChild(el('i')));corpo.append(st,nonSalva());
    const lento=setTimeout(()=>{if(io!==giro)return;corpo.append(frase(T('f5')),btn('btn w fLascia',T('lascia'),vuoto))},10000);
    try{if(!(await modelloPronto())){clearTimeout(lento);if(io===giro)errore('f13');return}
      const im=await immagine(b),pic=tela(im,0,400),m=misura(pic.getContext('2d').getImageData(0,0,pic.width,pic.height).data,pic.width,pic.height);
      const w=await carica();let esito='mano',ris=null;
      /* la foto si raddrizza da sola: se di dritto non si legge, si prova capovolta e di lato */
      for(const ang of [0,180,90,270]){if(io!==giro)return;const c=tela(im,ang,2400),r=await w.recognize(c,{rotateAuto:true},{blocks:true,text:true});
        esito=giudica({parole:parole(r.data),...m});if(esito==='ok'){ris={d:r.data,W:c.width,H:c.height,c};break}if(esito!=='mano')break}
      clearTimeout(lento);if(io!==giro)return;
      if(!ris){errore({scura:'f8',mossa:'f9',mano:'mano'}[esito]);return}
      tentativi=0;pezzi=blocchi(ris.d,ris.W,ris.H);scelti=pezzi.map((p,i)=>i);
      if(!pezzi.length){errore('mano');return}
      /* la pagina dritta, come l'ha letta la macchina: sopra si disegnano i pezzi e diventa la miniatura */
      const pb=await new Promise(r=>ris.c.toBlob(r,'image/jpeg',.9));if(io!==giro)return;pag={W:ris.W,H:ris.H,b:pb,url:URL.createObjectURL(pb)};
      if(pezzi.length===1)vaiALeggere();else scegli()}
    catch(e){clearTimeout(lento);if(io!==giro)return;errore(navigator.onLine===false&&!motore?'f13':'f12')}}

  /* errori della macchina, colpa della macchina (§5.4, R4). F10 e F11 sempre insieme e solo senza testo stampato (E3) */
  function errore(k){if(k!=='f13')tentativi++;corpo.innerHTML='';passo(1);const az=el('div','fAzioni');
    if(k!=='f13'&&tentativi>=TENTATIVI){corpo.append(frase(T('f14')));az.append(btn('btn y fScrivi',T('scrivi'),scrivi),btn('btn w',T('annulla'),()=>{tentativi=0;vuoto()}))}
    else if(k==='mano'){corpo.append(frase(T('f10')),frase(T('f11')));az.append(btn('btn y fRifai',T('rifai'),rifai),btn('btn w fScrivi',T('scrivi'),scrivi))}
    else if(k==='f13'){corpo.append(frase(T('f13')));az.append(btn('btn y fScrivi',T('scrivi'),scrivi))}
    else{corpo.append(frase(T(k)));az.append(btn('btn y fRifai',T('rifai'),rifai))}
    corpo.append(az);const p=corpo.querySelector('.fFrase p');p.focus();A.speak(p.textContent)}
  const rifai=()=>{const t=tentativi;pulisci();tentativi=t;camera()};

  /* Passo 2: i pezzi trovati, tutti scelti in ordine; dopo «Togli tutti» l'ordine dei tocchi è l'ordine di lettura (FT4) */
  function scegli(){const {W,H}=pag;corpo.innerHTML='';passo(2);const msg=frase(T('f6')),box=el('div','fPagina'),im=el('img');im.src=pag.url;im.alt=T('foto.aria');box.appendChild(im);
    const disegna=()=>{box.querySelectorAll('.fPezzo').forEach((b,i)=>{const n=scelti.indexOf(i);b.classList.toggle('scelto',n>=0);b.setAttribute('aria-pressed',n>=0);
      b.firstChild.textContent=n>=0?String(n+1):'';b.setAttribute('aria-label',n>=0?T('pezzo.scelto',{n:n+1,testo:pezzi[i].testo.slice(0,40)}):T('pezzo.no',{testo:pezzi[i].testo.slice(0,40)}))});
      ok.disabled=!scelti.length};
    pezzi.forEach((p,i)=>{const b=btn('fPezzo',null,()=>{const n=scelti.indexOf(i);if(n>=0)scelti.splice(n,1);else scelti.push(i);disegna()});b.appendChild(el('span','fN'));
      const cy=(p.y0+p.y1)/2/H*100,h=(p.y1-p.y0)/H*100;
      /* almeno 44 px da toccare, centrati sul pezzo (la didascalia è bassa) */
      Object.assign(b.style,{left:(p.x0/W*100)+'%',width:((p.x1-p.x0)/W*100)+'%',top:`calc(${cy}% - max(22px, ${h/2}%))`,height:`max(44px, ${h}%)`});box.appendChild(b)});
    const ok=btn('btn y fLeggi',T('leggi'),vaiALeggere),togli=btn('btn w fTogli',T('togli'),()=>{scelti=[];disegna();const p=msg.querySelector('p');p.textContent=T('f7');A.speak(T('f7'),{tocco:true})});
    corpo.append(msg,box,togli,ok,btn('btn w fNuova',T('nuova'),vuoto),nonSalva());disegna()}

  /* Passo 3: "Leggi per me" con la miniatura fissa in alto e il testo grande (A6) */
  function vaiALeggere(){const sc=scelti.map(i=>pezzi[i]);corpo.innerHTML='';A.leggiPerMe({testo:testo(sc),foto:pag.b,daFoto:true})}

  g.LuStrumenti.registra({id:'foto',
    init(app,v){A=app;V=v;passi=el('ol','fPassi');passi.setAttribute('aria-label',T('passi.aria'));corpo=el('div','fCorpo');v.append(el('h2',null,T('nome')),passi,corpo);
      /* tornando alla Casa (o in un'altra parte dell'app) foto e testo si cancellano; passare a un altro strumento no (§5.3) */
      addEventListener('hashchange',()=>{if(/^#?strumenti/.test(location.hash))return;tentativi=0;if(foto||pag){pulisci();corpo.innerHTML=''}})},
    /* tornando da un altro strumento la foto letta c'è ancora: si riparte dalla scelta dei pezzi */
    apri(){if(pag&&pezzi.length){scegli();return}vuoto()},
    chiudi(){fermaCamera();giro++},
    /* «Nuova foto» da "Leggi per me" */
    nuova(){pulisci();tentativi=0;A.tool('foto')},
    vuota:()=>!foto});
})(typeof window!=='undefined'?window:globalThis);
