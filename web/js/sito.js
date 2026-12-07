/* Sito vetrina: tema, animazioni, router delle viste, demo della chat. Testi da js/testi.js (G8). */
(()=>{
const {t}=LuTesti;
const root=document.documentElement;
const sysReduce=matchMedia('(prefers-reduced-motion: reduce)');
const still=()=>sysReduce.matches||root.dataset.motion==='off';

/* barra in alto: misura quanto copre davvero (sul telefono va su più righe) e, se occupa più di un quarto
   dello schermo, smette di restare ferma in alto. Così il focus non finisce sotto la barra (LUC-56, WCAG 2.4.11) */
const nav=document.querySelector('.nav');
function navFit(){const h=nav.offsetHeight,flat=h>innerHeight/4;nav.classList.toggle('flat',flat);
  root.style.setProperty('--nav-occ',(flat?0:h)+'px')}
new ResizeObserver(navFit).observe(nav);addEventListener('resize',navFit);navFit();

/* tema chiaro/scuro: il pulsante dice se il tema scuro è attivo */
const themeT=document.getElementById('themeT');
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
try{const v=localStorage.getItem('lu-theme');if(v)root.dataset.theme=v}catch(e){}
themeT.setAttribute('aria-pressed',isDark());
themeT.addEventListener('click',()=>{root.dataset.theme=isDark()?'light':'dark';themeT.setAttribute('aria-pressed',isDark());
  try{localStorage.setItem('lu-theme',root.dataset.theme)}catch(e){}});

/* "Ferma animazioni": stesso effetto di prefers-reduced-motion, ricordato sul dispositivo (audit A1) */
const motionT=document.getElementById('motionT');
try{if(localStorage.getItem('lu-motion')==='off')root.dataset.motion='off'}catch(e){}
motionT.setAttribute('aria-pressed',root.dataset.motion==='off');
motionT.addEventListener('click',()=>{const off=root.dataset.motion!=='off';
  if(off)root.dataset.motion='off';else delete root.dataset.motion;
  motionT.setAttribute('aria-pressed',off);try{localStorage.setItem('lu-motion',off?'off':'on')}catch(e){}
  if(!off)requestAnimationFrame(frame)});

/* Lu (LUC-106): una raffica d'ali quando compare (2,5s a 2 Hz, design/lu/lu-motion.css);
   quando non si vede le sue animazioni si fermano, così il telefono non lavora a vuoto */
function vola(el){if(still())return;el.classList.remove('lu--vola');void el.getBoundingClientRect();el.classList.add('lu--vola');
  clearTimeout(el.voloT);el.voloT=setTimeout(()=>el.classList.remove('lu--vola'),2500)}
const luVista=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('lu-pausa',!e.isIntersecting)));
document.querySelectorAll('svg.lu').forEach(el=>luVista.observe(el));
let luUltima=null;
document.addEventListener('lu:vista',e=>{const v=e.detail.vista;if(v===luUltima)return;luUltima=v;
  const el=document.querySelector(`[data-view="${v}"] svg.lu`);if(el)vola(el)});

/* hero della home (lettere che ballano e lucciole): solo in index.html, non nell'area professionisti */
const hero=document.getElementById('hero');let frame=()=>{};
if(hero){
/* lettere che ballano: il testo vero è nello span .sr-only, qui solo la parte visiva */
const wob=document.getElementById('wob'),wobText=document.getElementById('wobText');
function buildWob(){wob.textContent='';[...wobText.textContent.trim()].forEach(ch=>{const s=document.createElement('span');s.textContent=ch;
  s.style.setProperty('--r',(Math.random()*30-15).toFixed(1));s.style.setProperty('--y',(Math.random()*12-6).toFixed(1));
  s.style.setProperty('--d',(0.5+Math.random()*0.5).toFixed(2)+'s');s.style.setProperty('--dl',(-Math.random()).toFixed(2)+'s');
  if(ch==='b')s.classList.add('flip');wob.appendChild(s)})}
buildWob();document.addEventListener('lu:testi',buildWob);
setTimeout(()=>hero.classList.add('calm'),still()?0:2200);
const dark=()=>hero.classList.remove('calm'),light=()=>hero.classList.add('calm');
wob.addEventListener('pointerenter',dark);wob.addEventListener('pointerleave',light);
wob.addEventListener('click',()=>hero.classList.toggle('calm'));

/* lucciole sullo sfondo dell'hero */
const cv=document.getElementById('flies'),cx=cv.getContext('2d');let W,H,flies=[],mouse={x:-999,y:-999},loopOn=false;
function size(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)}
/* il colore si legge una volta sola e quando cambia il tema: getComputedStyle a ogni fotogramma
   ricalcola gli stili di tutta la pagina e sul telefono blocca il resto (Lighthouse, F6) */
let glow='#FFC83D';
function glowColor(){glow=getComputedStyle(root).getPropertyValue('--glow').trim()||'#FFC83D'}
glowColor();themeT.addEventListener('click',glowColor);matchMedia('(prefers-color-scheme: dark)').addEventListener('change',glowColor);
size();addEventListener('resize',size);
for(let i=0;i<34;i++)flies.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.4,vy:(Math.random()-.5)*.4,p:Math.random()*6.28,s:1.5+Math.random()*2.5});
hero.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top});
hero.addEventListener('pointerleave',()=>{mouse.x=-999});
function draw(){
  const g=glow;cx.clearRect(0,0,W,H);
  for(const f of flies){
    f.p+=.03;f.vx+=(Math.random()-.5)*.05;f.vy+=(Math.random()-.5)*.05;
    const dx=mouse.x-f.x,dy=mouse.y-f.y,d=Math.hypot(dx,dy);
    if(d<220&&d>1){f.vx+=dx/d*.04;f.vy+=dy/d*.04}
    f.vx*=.97;f.vy*=.97;f.x+=f.vx;f.y+=f.vy;
    if(f.x<0)f.x=W;if(f.x>W)f.x=0;if(f.y<0)f.y=H;if(f.y>H)f.y=0;
    const a=.35+.45*(Math.sin(f.p)*.5+.5),rad=f.s*6;
    const gr=cx.createRadialGradient(f.x,f.y,0,f.x,f.y,rad);
    gr.addColorStop(0,g);gr.addColorStop(1,'transparent');
    cx.globalAlpha=a*.55;cx.fillStyle=gr;cx.beginPath();cx.arc(f.x,f.y,rad,0,6.28);cx.fill();
    cx.globalAlpha=a;cx.fillStyle=g;cx.beginPath();cx.arc(f.x,f.y,f.s,0,6.28);cx.fill();
  }
  cx.globalAlpha=1;
}
/* con le animazioni ferme le lucciole restano disegnate ma immobili; fuori dalla home il ciclo si ferma */
/* anche quando l'hero esce dallo schermo il ciclo si ferma, e riparte quando torna visibile */
let heroVisto=true;
function loop(){draw();if(!still()&&heroVisto&&document.querySelector('[data-view="home"]').classList.contains('on'))requestAnimationFrame(loop);else loopOn=false}
frame=()=>{if(loopOn)return;loopOn=true;loop()};
new IntersectionObserver(es=>{heroVisto=es[0].isIntersecting;if(heroVisto)frame()}).observe(hero);
frame();
}

/* router a hash: #vista oppure #vista/sotto-percorso (usato dalla Piazza) */
const views=[...document.querySelectorAll('.view')],names=views.map(v=>v.dataset.view),wipe=document.getElementById('wipe');
let current=null,pending=null;
document.addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(a)pending={x:e.clientX,y:e.clientY}});
/* vista di partenza: la prima della pagina (home nell'area famiglie, pro nell'area professionisti) */
function parse(){const [v,...rest]=location.hash.slice(1).split('/');return {vista:names.includes(v)?v:names[0],resto:rest}}
function show(){
  const {vista,resto}=parse(),first=current===null,same=vista===current;
  const swap=()=>{
    views.forEach(v=>v.classList.toggle('on',v.dataset.view===vista));
    /* una sotto-pagina (es. guida) accende la voce della sua sezione: data-nav="guide" */
    const voce='#'+(views.find(v=>v.dataset.view===vista).dataset.nav||vista);
    document.querySelectorAll('.links a').forEach(a=>{if(a.getAttribute('href')===voce)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
    document.title=t('titolo.'+vista);
    if(!first){scrollTo({top:0,behavior:'instant'});
      /* il focus va sul titolo della vista (audit A11); le sotto-viste della Piazza lo gestiscono da sole */
      if(!resto.length)document.getElementById('h-'+vista)?.focus({preventScroll:true})}
    if(vista==='home')frame();
    if(vista==='tutor')startChat();
    current=vista;
    document.dispatchEvent(new CustomEvent('lu:vista',{detail:{vista,resto}}));
  };
  if(first||same||still()){swap();return}
  const p=pending||{x:innerWidth/2,y:innerHeight/2};pending=null;
  wipe.style.setProperty('--x',p.x+'px');wipe.style.setProperty('--y',p.y+'px');
  wipe.classList.remove('go');void wipe.offsetWidth;wipe.classList.add('go');
  setTimeout(swap,380);
}
addEventListener('hashchange',show);
/* il titolo della pagina si aggiorna anche quando arrivano i testi */
document.addEventListener('lu:testi',()=>{if(current)document.title=t('titolo.'+current)});
/* la prima vista parte a fine script: aprendo direttamente #tutor la chat qui sotto deve essere già pronta */
queueMicrotask(show);

/* demo della chat con Lu: si vede una volta sola, poi "Rivedi" (audit A2) */
const script=[['kid',1],['lu',2],['kid',3],['tool',4],['lu',5],['tool',6],['kid',7],['lu',8]];
const box=document.getElementById('demoChat'),again=document.getElementById('chatAgain');
if(!box)return;
let chatTimer=null,chatDone=false;
function runChat(){
  clearTimeout(chatTimer);box.textContent='';again.hidden=true;let i=0;
  const step=()=>{
    if(current!=='tutor')return;
    if(i>=script.length){chatDone=true;again.hidden=false;return}
    const [who,n]=script[i++];
    const go=()=>{const m=document.createElement('li');m.className='msg '+who;
      const chi=document.createElement('span');chi.className='sr-only';chi.textContent=t('tutor.chat.chi.'+who)+': ';
      m.append(chi,t('tutor.chat.'+n));box.appendChild(m);chatTimer=setTimeout(step,still()?150:1300)};
    if(who==='lu'&&!still()){const ty=document.createElement('li');ty.className='typing';ty.setAttribute('aria-hidden','true');ty.innerHTML='<i></i><i></i><i></i>';box.appendChild(ty);chatTimer=setTimeout(()=>{ty.remove();go()},900)}else go();
  };step();
}
function startChat(){if(!chatDone)LuTesti.pronto.then(runChat)}
again.addEventListener('click',runChat);
})();
