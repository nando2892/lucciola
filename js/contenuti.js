/* Guide e notizie dell'area famiglie (roadmap §6.1, F4). Sono gli stessi file dell'app genitori: si pubblica una volta sola.
   Formato dei file in dati/README.md. Niente segnaposto: senza contenuti veri la pagina lo dice e basta (BL6, NL4).
   - guide:   dati/guide/<lingua>/indice.json + dati/guide/<lingua>/<id>.json   → viste "guide" e "guida/<id>"
   - notizie: dati/notizie/<lingua>.json                                         → vista "notizie" */
(()=>{
const {t}=LuTesti;
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const lingua=(document.documentElement.lang||'it').slice(0,2);
const json=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json()});
const giorno=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'');
const oggi=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const dataIt=d=>new Date(d+'T12:00:00').toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'});
const mesiDa=d=>{const a=new Date(d+'T12:00:00'),b=new Date();return (b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth()};
const https=u=>typeof u==='string'&&/^https:\/\//.test(u);
const stato=(box,testo,allarme)=>{box.classList.toggle('alert',!!allarme);box.textContent='';if(testo)box.appendChild(el('p',null,testo))};
const link=(testo,url)=>{const a=el('a',null,testo);a.href=url;a.rel='noopener';a.target='_blank';return a};

/* ---------- guide ---------- */
/* Una guida esce solo con "Riletta da" un professionista reale e verificabile (BL1, R-15) e la data.
   Dopo 12 mesi senza rilettura compare l'avviso, dopo 18 mesi la guida si toglie (docs/app-genitori-community.md §3.2) */
const persona=p=>p&&p.nome&&p.albo&&p.ordine&&https(p.verifica);
const pubblicabile=g=>g&&g.id&&g.titolo&&giorno(g.data)&&persona(g.riletta_da)&&mesiDa(g.riletta_il||g.data)<18
  &&(g.autore==='team'||persona(g.autore));
let indice=null;
const caricaIndice=()=>indice||(indice=json(`dati/guide/${lingua}/indice.json`).then(l=>Array.isArray(l)?l:[]));

async function elencoGuide(){
  const box=$('gdStato'),ul=$('gdLista');
  try{
    const lista=(await caricaIndice()).filter(g=>g&&g.id&&g.titolo&&giorno(g.data)&&mesiDa(g.riletta_il||g.data)<18)
      .sort((a,b)=>(b.data).localeCompare(a.data));
    ul.textContent='';
    if(!lista.length){stato(box,t('guide.vuoto'));return}
    stato(box,'');
    for(const g of lista){
      const a=el('a');a.href='#guida/'+encodeURIComponent(g.id);a.dataset.go='';
      a.append(el('h2',null,g.titolo));if(g.sommario)a.appendChild(el('p',null,g.sommario));
      a.appendChild(el('p','meta',t('guide.data',{data:dataIt(g.data)})));
      const li=el('li');li.appendChild(a);ul.appendChild(li);
    }
  }catch(e){ul.textContent='';stato(box,t('guide.errore'),true)}
}

function schedaPersona(p){
  const f=el('div');f.append(el('p',null,[p.nome,p.professione].filter(Boolean).join(' · ')),
    el('p','note',t('psi.prof.albo',{ordine:p.ordine,numero:p.albo,regione:p.regione||''}).replace(/ · $/,'')));
  const q=el('p');q.appendChild(link(t('psi.prof.verifica'),p.verifica));f.appendChild(q);return f;
}

async function apriGuida(id){
  const box=$('gaStato'),corpo=$('gaCorpo'),h1=$('h-guida');
  ferma();corpo.textContent='';h1.textContent='';stato(box,'');
  let g=null;
  try{
    const voce=(await caricaIndice()).find(x=>x&&x.id===id);
    if(voce&&/^[a-z0-9-]+$/.test(id))g=await json(`dati/guide/${lingua}/${id}.json`);
  }catch(e){stato(box,t('guide.errore'),true);h1.focus({preventScroll:true});return}
  if(!pubblicabile(g)){h1.textContent=t('guide.nontrovata');h1.focus({preventScroll:true});return}
  h1.textContent=g.titolo;document.title=g.titolo+' · '+t('titolo.guida');

  /* Leggi per me (BL5): voce del dispositivo, nessun servizio esterno */
  const leggi=el('button','btn btn-ghost btn-small',t('guide.leggi'));leggi.type='button';leggi.id='gaLeggi';
  leggi.setAttribute('aria-pressed','false');leggi.addEventListener('click',()=>leggiGuida(leggi));
  const barra=el('p');barra.appendChild(leggi);corpo.appendChild(barra);

  const testo=el('div','prose');testo.id='gaTesto';
  if(Array.isArray(g.inbreve)&&g.inbreve.length){testo.appendChild(el('h2','h2s',t('guide.inbreve')));
    const ul=el('ul');g.inbreve.forEach(x=>ul.appendChild(el('li',null,x)));testo.appendChild(ul)}
  for(const s of g.sezioni||[]){
    if(s.titolo)testo.appendChild(el('h2','h2s',s.titolo));
    String(s.testo||'').split(/\n{2,}/).filter(Boolean).forEach(par=>testo.appendChild(el('p',null,par)));
    if(Array.isArray(s.punti)&&s.punti.length){const ul=el('ul');s.punti.forEach(x=>ul.appendChild(el('li',null,x)));testo.appendChild(ul)}
  }
  corpo.appendChild(testo);

  /* temi emotivi (§3.2): frase calma e numeri di aiuto in fondo, sempre (G3) */
  if(g.tema_emotivo){
    const sos=el('div','sos');sos.setAttribute('role','note');sos.appendChild(el('p',null,t('guide.aiuto')));
    const p=el('p');[['tel:112','comune.chiama112'],['tel:19696','comune.chiama19696'],['tel:114','comune.chiama114'],['tel:0223272327','reg.chiama.amico']]
      .forEach(([h,k],i)=>{if(i)p.append(' · ');const a=el('a',null,t(k));a.href=h;p.appendChild(a)});
    sos.appendChild(p);corpo.appendChild(sos);
  }
  if(Array.isArray(g.fonti)&&g.fonti.length){
    corpo.appendChild(el('h2','h2s',t('guide.fonti')));const ul=el('ul');
    g.fonti.forEach(f=>{const li=el('li');if(https(f.url))li.appendChild(link(f.nome||f.url,f.url));else li.textContent=f.nome||'';ul.appendChild(li)});
    corpo.appendChild(ul);
  }
  /* firma in fondo: autore, chi l'ha riletta, date (§6.3 regola 4: firma e link solo in fondo) */
  const firma=el('div','firma');
  firma.appendChild(el('p',null,t('guide.scritta',{autore:g.autore==='team'?t('guide.team'):g.autore.nome})));
  if(g.autore!=='team')firma.appendChild(schedaPersona(g.autore));
  firma.appendChild(el('p',null,t('guide.rivista',{nome:g.riletta_da.nome})));
  firma.appendChild(schedaPersona(g.riletta_da));
  if(g.conflitto)firma.appendChild(el('p','note',g.conflitto));
  firma.appendChild(el('p','note',t('guide.data',{data:dataIt(g.data)})));
  if(giorno(g.prossima_revisione))firma.appendChild(el('p','note',t('guide.prossima',{data:dataIt(g.prossima_revisione)})));
  if(mesiDa(g.riletta_il||g.data)>=12)stato(box,t('guide.vecchia',{data:dataIt(g.riletta_il||g.data)}));
  corpo.appendChild(firma);
  h1.focus({preventScroll:true});
}

const sintesi='speechSynthesis' in window?speechSynthesis:null;
function ferma(){if(sintesi)sintesi.cancel();const b=$('gaLeggi');if(b){b.textContent=t('guide.leggi');b.setAttribute('aria-pressed','false')}}
function leggiGuida(b){
  if(b.getAttribute('aria-pressed')==='true'){ferma();return}
  const voci=sintesi?sintesi.getVoices().filter(v=>v.lang&&v.lang.startsWith(lingua)):[];
  if(!sintesi||(sintesi.getVoices().length&&!voci.length)){stato($('gaStato'),t('guide.novoce'));return}
  const u=new SpeechSynthesisUtterance($('h-guida').textContent+'. '+$('gaTesto').innerText);
  u.lang='it-IT';if(voci[0])u.voice=voci[0];u.rate=.9;u.onend=ferma;
  sintesi.cancel();sintesi.speak(u);b.textContent=t('guide.ferma');b.setAttribute('aria-pressed','true');
}

/* ---------- notizie ---------- */
/* Valida = fonte con link, data, scadenza non passata (NL3). Una regione si accende con almeno 2 notizie valide,
   una città con almeno 1; altrimenti il messaggio onesto e le notizie da tutta Italia (NL4) */
let notizie=null,zoneFatte=false;
const valida=n=>n&&n.titolo&&n.zona&&giorno(n.data)&&giorno(n.scadenza)&&n.scadenza>=oggi()&&n.fonte&&https(n.fonte.url);

function voceNotizia(n){
  const li=el('li');li.append(el('h2',null,n.titolo));
  if(n.testo)li.appendChild(el('p',null,n.testo));
  const m=el('p','meta');m.append(el('span',null,t('notizie.data',{data:dataIt(n.data)})),el('span',null,t('notizie.scade',{data:dataIt(n.scadenza)})));
  li.appendChild(m);
  const f=el('p','note');f.append(t('notizie.fonte')+' ',link(n.fonte.nome||n.fonte.url,n.fonte.url));li.appendChild(f);
  return li;
}
function mostraNotizie(){
  const z=$('nzZona').value,ul=$('nzLista'),box=$('nzStato');
  const per=x=>notizie.filter(n=>n.zona===x).sort((a,b)=>b.data.localeCompare(a.data));
  const italia=per('italia');let locali=[];
  ul.textContent='';stato(box,'');
  if(z!=='italia'){locali=per(z);
    const accesa=LuZone.citta.includes(z)?locali.length>=1:locali.length>=2;
    if(!accesa){locali=[];stato(box,t('notizie.vuoto.zona'))}}
  const tutte=[...locali,...italia];
  if(!tutte.length&&!box.textContent)stato(box,t('notizie.vuoto'));
  tutte.forEach(n=>ul.appendChild(voceNotizia(n)));
}
async function apriNotizie(){
  try{if(!notizie)notizie=(await json(`dati/notizie/${lingua}.json`).then(l=>Array.isArray(l)?l:[])).filter(valida)}
  catch(e){stato($('nzStato'),t('notizie.errore'),true);return}
  const sel=$('nzZona');
  if(!zoneFatte){zoneFatte=true;
    const gr=el('optgroup');gr.label=t('notizie.regioni');LuZone.opzioni(gr,LuZone.regioni);sel.appendChild(gr);
    /* le città compaiono solo se hanno notizie (§4.1) */
    const conNotizie=LuZone.citta.filter(c=>notizie.some(n=>n.zona===c));
    if(conNotizie.length){const gc=el('optgroup');gc.label=t('notizie.citta');LuZone.opzioni(gc,conNotizie);sel.appendChild(gc)}
    sel.addEventListener('change',mostraNotizie);
  }
  mostraNotizie();
}

document.addEventListener('lu:vista',e=>{
  const {vista,resto}=e.detail;
  if(vista!=='guida')ferma();
  LuTesti.pronto.then(()=>{
    if(vista==='guide')elencoGuide();
    else if(vista==='guida')apriGuida(decodeURIComponent(resto[0]||''));
    else if(vista==='notizie')apriNotizie();
  });
});
/* il router ha già mostrato la prima vista prima che questo file partisse */
{const [v,...resto]=location.hash.slice(1).split('/');if(['guide','guida','notizie'].includes(v))
  document.dispatchEvent(new CustomEvent('lu:vista',{detail:{vista:v,resto}}))}
})();
