/* Tocca e ascolta + modo silenzioso, in tutti gli strumenti (spec-strumenti-v2 §14.1, note di Sofia 1, 6, 7, 12; LUC-237).
   Tocca e ascolta: un tocco su un testo o un numero che non è un pulsante lo fa leggere a Lu, e il pezzo si accende (giallo chiaro,
   sottolineato navy) finché parla. I pulsanti fanno la loro azione e non parlano. Un pezzo può dire come si legge con data-ascolta
   ("P = l × 4" → "perimetro uguale lato per quattro"); un numero da solo si legge in parole (LuNumeri, §6.4).
   Modo silenzioso: il pulsante Voce nella barra in alto (solo in Strumenti) vale per tutti gli strumenti e si salva sul dispositivo
   (lu-voce-strumenti). Con «Voce no» negli strumenti non parte nessun suono: Tocca e ascolta ingrandisce il pezzo in una nuvoletta
   ferma, Leggi per me colora le parole senza voce, le frasi di Lu ({lu:true}) compaiono come fumetto.
   Alla prima voce negli strumenti, una volta per dispositivo, Lu chiede «Metti le cuffie?» (M2, lu-cuffie-chieste).
   «Solo con le cuffie»: solo nell'app Android, se c'è window.LuNativo.cuffie() (Promise<bool>) e l'evento 'lu-cuffie' (detail: bool).
   Sul web lo stato non c'è. Niente emoji: l'icona è «ascolta» di Sofia. Non registra mai la voce del bambino */
(window.LuModuli=window.LuModuli||[]).push(A=>{const {$,$$,t,store,speak,zitto}=A;
const sez=$('.scr[data-s="strumenti"]'),btn=$('#voceBtn');
const dentro=()=>sez.classList.contains('on');
const nativo=!!(window.LuNativo&&typeof window.LuNativo.cuffie==='function');
let voce=store.get('voce-strumenti','si'),cuffie=false;if(voce==='cuffie'&&!nativo)voce='si';
if(nativo){window.LuNativo.cuffie().then(c=>{cuffie=!!c}).catch(()=>{});addEventListener('lu-cuffie',e=>{cuffie=!!e.detail;if(muto())zitto()})}
const muto=()=>voce==='no'||(voce==='cuffie'&&!cuffie);
const ICO={si:'#ico-ascolta',no:'#ico-voce-no',cuffie:'#ico-cuffie'},
  ARIA={si:'strumento.comune.voce.si.aria',no:'strumento.comune.voce.no.aria',cuffie:'strumento.comune.voce.cuffie.aria'};
/* nome e frase di ogni strumento: le chiavi si scrivono per intero, così il controllo dei testi le vede una per una */
const nome=id=>t(['strumento',id,'nome'].join('.')),frase=id=>t(['strumento',id,'descrizione'].join('.'));
function dipingi(){btn.querySelector('use').setAttribute('href',ICO[voce]);btn.setAttribute('aria-label',t(ARIA[voce]));
  btn.classList.toggle('spenta',voce!=='si')}
btn.onclick=()=>{const giro=nativo?['si','no','cuffie']:['si','no'];voce=giro[(giro.indexOf(voce)+1)%giro.length];store.set('voce-strumenti',voce);
  if(muto())zitto();chiudiNuvola();dipingi();A.annuncia(btn.getAttribute('aria-label'))};
/* il pulsante si vede solo in Strumenti, sempre nello stesso posto (a sinistra di Aa) */
const vedi=()=>{btn.hidden=!dentro();if(btn.hidden){chiudiNuvola();spegni()}};
new MutationObserver(vedi).observe(sez,{attributes:true,attributeFilter:['class']});

/* fumetto: le frasi di Lu scritte, quando Lu non può parlare. Sta in cima allo strumento aperto */
function fumetto(txt){const v=$$('.scr[data-s="strumenti"] [data-tool]').find(d=>!d.hidden)||sez;let f=v.querySelector('.fumettoLu');
  if(!f){f=document.createElement('p');f.className='fumettoLu';f.setAttribute('role','status');const b=v.querySelector('[data-backtool]');
    if(b)b.after(f);else v.prepend(f)}
  f.textContent=txt}
/* Leggi per me con «Voce no»: le parole si colorano alla velocità scelta, senza voce (stessi eventi della voce del telefono) */
let finto=null;
function senzaVoce(text,opt){clearTimeout(finto);const w=[...text.matchAll(/\S+/g)].map(m=>m.index);let i=0;
  const passo=Math.round(380*.9/(opt.rate||.9));
  const via=()=>{if(i<w.length){opt.onb({name:'word',charIndex:w[i++]});finto=setTimeout(via,passo)}else{finto=null;opt.onend&&opt.onend()}};
  opt.onstart&&opt.onstart();via()}

/* M2: «Metti le cuffie?» una volta per dispositivo, alla prima voce in uno strumento */
const box=document.createElement('div');box.className='cuffieBox';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-labelledby','cuffieTesto');
box.innerHTML=`<svg aria-hidden="true"><use href="#ico-cuffie"/></svg><p id="cuffieTesto">${t('strumento.comune.cuffie')}</p>
  <div class="cuffieBtn"><button class="btn y" type="button" id="cuffieOk">${t('strumento.comune.cuffie.ok')}</button>
  <button class="btn" type="button" id="cuffieTogli">${t('strumento.comune.cuffie.togli')}</button></div>`;
sez.prepend(box);let inAttesa=null,daDove=null;
function chiediCuffie(text,opt){inAttesa={text,opt};daDove=document.activeElement;box.hidden=false;box.querySelector('#cuffieOk').focus()}
function chiudiCuffie(){box.hidden=true;const a=inAttesa;inAttesa=null;if(daDove&&daDove.isConnected)daDove.focus();return a}
box.querySelector('#cuffieOk').onclick=()=>{const a=chiudiCuffie();if(a)speak(a.text,a.opt)};
box.querySelector('#cuffieTogli').onclick=()=>{const a=chiudiCuffie();voce='no';store.set('voce-strumenti','no');dipingi();
  A.annuncia(t('strumento.comune.voce.no.aria'));if(a)speak(a.text,a.opt)};
box.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();box.querySelector('#cuffieOk').click()}});

/* prima che Lu parli (app.html, speak): fuori dagli strumenti non cambia niente */
const filtro=(text,opt)=>{if(!dentro())return;
  if(muto()){if(opt.onb)senzaVoce(text,opt);else if(opt.lu)fumetto(text);else opt.onend&&opt.onend();return false}
  if(!store.get('cuffie-chieste',false)){store.set('cuffie-chieste',true);chiediCuffie(text,opt);return false}};
/* zitto() ferma anche le parole colorate senza voce (Stop di Leggi per me, Indietro, cambio di schermata) */
filtro.ferma=()=>{if(finto){clearTimeout(finto);finto=null}};A.filtroVoce(filtro);

/* Tocca e ascolta */
const NO='button,a,input,textarea,select,label,summary,[role="button"],[contenteditable],[data-say],.cuffieBox,.nuvola,[aria-hidden="true"],.sr';
const IN_RIGA=/^(SPAN|B|I|EM|STRONG|SMALL|SUP|SUB|ABBR|MARK|BR|WBR)$/;
let acceso=null,nuvola=null;
const spegni=()=>{if(acceso){acceso.classList.remove('ascoltato');acceso=null}};
function chiudiNuvola(){if(nuvola){nuvola.remove();nuvola=null}}
/* il pezzo: quello con data-ascolta, altrimenti l'elemento toccato se ha solo testo (non un riquadro intero: Lu legge una cosa sola) */
function pezzo(el){const d=el.closest('[data-ascolta]');if(d&&sez.contains(d))return d;
  /* i disegni (SVG: linea dei numeri, figure) hanno i loro comandi: Tocca e ascolta non li legge */
  if(el.closest(NO)||!el.closest('[data-tool]')||el instanceof SVGElement)return null;
  if([...el.children].some(c=>!IN_RIGA.test(c.tagName)))return null;
  const s=el.innerText.trim();return s&&s.length<=200?el:null}
const comeSiLegge=el=>{const s=(el.dataset.ascolta||el.innerText).trim().replace(/\s+/g,' ');
  return /^[-−]?\d[\d  ]*(,\d+)?$/.test(s)?A.numeri.inParole(s):s};
function nuvoletta(el,s){chiudiNuvola();nuvola=document.createElement('div');nuvola.className='nuvola';nuvola.setAttribute('role','status');nuvola.textContent=s;
  document.body.appendChild(nuvola);const r=el.getBoundingClientRect(),n=nuvola.getBoundingClientRect();
  nuvola.style.left=Math.max(8,Math.min(innerWidth-n.width-8,r.left+r.width/2-n.width/2))+'px';
  nuvola.style.top=Math.max(8,r.top-n.height-8)+'px'}
sez.addEventListener('click',e=>{if(nuvola&&!e.target.closest('.nuvola'))chiudiNuvola();
  if(e.target.closest('.nuvola'))return;const el=pezzo(e.target);if(!el)return;
  spegni();const s=el.innerText.trim();
  if(muto()){zitto();nuvoletta(el,s);return}
  acceso=el;el.classList.add('ascoltato');
  if(!speak(comeSiLegge(el),{tocco:true,onend:()=>{if(acceso===el)spegni()}}))spegni()});
/* il pezzo acceso si spegne quando Lu tace (anche se l'ha fermata un altro tocco) */
setInterval(()=>{if(acceso&&!A.parla())spegni()},400);

/* pagina Strumenti: ogni tessera ha accanto «ascolta», che legge la frase senza aprire lo strumento (TA2) */
$$('[data-tool="list"] [data-open-tool]').forEach(tile=>{const id=tile.dataset.openTool,w=document.createElement('div');w.className='tileAscolta';
  tile.before(w);w.appendChild(tile);const b=document.createElement('button');b.type='button';b.className='ascoltaBtn';
  b.setAttribute('aria-label',t('strumento.comune.tessera.ascolta.aria',{nome:nome(id)}));
  b.innerHTML='<svg aria-hidden="true"><use href="#ico-ascolta"/></svg>';b.onclick=()=>A.ascolta(frase(id),b,{lu:true});w.appendChild(b)});
/* in ogni strumento, sotto «← Strumenti»: «Cosa fa» (Lu dice a cosa serve in una frase). Qui andrà anche «Tienilo nei miei» */
$$('.scr[data-s="strumenti"] [data-tool]:not([data-tool="list"])').forEach(v=>{const id=v.dataset.tool,back=v.querySelector('[data-backtool]');if(!back)return;
  const r=document.createElement('div');r.className='toolRiga';const b=document.createElement('button');b.type='button';b.className='chip cosaFa';
  b.innerHTML=`<svg aria-hidden="true"><use href="#ico-ascolta"/></svg><span>${t('strumento.comune.cosafa')}</span>`;
  b.onclick=()=>A.ascolta(frase(id),b,{lu:true});r.appendChild(b);back.after(r)});
/* chiudendo uno strumento o cambiando schermata: niente pezzi accesi né nuvolette */
$$('[data-backtool]').forEach(b=>b.addEventListener('click',()=>{chiudiNuvola();spegni();clearTimeout(finto);$$('.fumettoLu').forEach(f=>f.remove())}));
dipingi();vedi();
});
