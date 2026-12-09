/* Item di "Pesca il suono" (spec-giochi-v2 §2.6): dalle tabelle della spec di Paolo a testi/giochi.it.json → suono.
   Controlla che la prima figura sia la giusta, che i pezzi detti da Lu facciano la parola, che ogni figura sia pronta
   in dati/figure.json (§6.2: senza figura l'item non si usa), i suoni contati di B2 e il cambio di B3; in fascia A
   nessuna figura sbagliata comincia con il suono "gemello" della giusta (SU2). Le riserve R1 e R2 non entrano (GI4).
   Uso: node tools/suono-item.mjs            (scrive testi/giochi.it.json)
        node tools/suono-item.mjs controlla  (esce con 1 se i dati non sono allineati alla spec) */
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const p=f=>new URL('../'+f,import.meta.url);
const spec=readFileSync(p('docs/spec-giochi-v2.md'),'utf8'),FIG=JSON.parse(readFileSync(p('dati/figure.json'),'utf8')).figure;
const sez=spec.slice(spec.indexOf('### 2.6 Item'),spec.indexOf('### 2.7'));
const errori=[],no=m=>errori.push(m),item={};
const GEMELLI=[['f','v'],['t','d'],['p','b'],['c','g']],gemelli=(x,y)=>GEMELLI.some(([a,b])=>(x[0]===a&&y[0]===b)||(x[0]===b&&y[0]===a));
const pezzi=s=>s.split('…').map(x=>x.trim());
let liv=null;
for(const r of sez.split('\n')){const h=r.match(/^\*\*([AB]\d) · /);if(h){liv=h[1];continue}
  if(!liv||!/^\| \d+ \|/.test(r))continue;
  const c=r.split('|').slice(1,-1).map(x=>x.trim()),n=+c[0],id=liv+'-'+n,figure=(x=>x.split('·').map(y=>y.trim()))(c[c.length-1]);let it;
  if(liv==='A1'||liv==='A3'||liv==='B1'){it={id,liv,n,parola:figure[0],[liv==='A1'?'sillabe':'suoni']:pezzi(c[1]),figure};
    if(pezzi(c[1]).join('')!==it.parola)no(`${id}: «${c[1]}» non fa ${it.parola}`)}
  else if(liv==='A2')it={id,liv,n,modello:c[1],parola:figure[0],figure};
  else if(liv==='B2'){it={id,liv,n,parola:c[1],conta:+c[2],carte:c[3].split('·').map(x=>+x.trim())};
    if(it.parola.length!==it.conta||!it.carte.includes(it.conta)||new Set(it.carte).size!==3)no(`${id}: ${it.parola} non ha ${it.conta} suoni o le carte non vanno`);
    if(/(.)\1|gn|gl|sc/.test(it.parola))no(id+': niente doppie, gn, gl, sc in B2')}
  else if(liv==='B3'){const [a,b]=c[2].split('→').map(x=>x.trim());it={id,liv,n,da:c[1],a,b,parola:c[3],figure};
    if(!it.da.startsWith(a)||b+it.da.slice(a.length)!==it.parola)no(`${id}: ${a} → ${b} in ${it.da} non fa ${it.parola}`);
    if(figure[0]!==it.parola||!figure.includes(it.da))no(id+': tra le figure servono la parola nuova (prima) e quella di partenza')}
  if(it.figure){if(new Set(it.figure).size!==3)no(id+': figure uguali');
    for(const f of it.figure)if(!FIG[f]||!FIG[f].pronta||!existsSync(p(FIG[f].file)))no(`${id}: la figura «${f}» non è pronta`);
    if(liv[0]==='A')for(const f of it.figure.slice(1))if(gemelli(it.parola,f))no(`${id}: in fascia A «${f}» comincia con il suono gemello di «${it.parola}» (SU2)`)}
  (item[liv]=item[liv]||[]).push(it)}
const QUANTI={A1:14,A2:10,A3:13,B1:12,B2:15,B3:12};
for(const [l,q] of Object.entries(QUANTI))if((item[l]||[]).length!==q)no(`${l}: ${(item[l]||[]).length} item invece di ${q}`);
if(errori.length){console.error(errori.join('\n'));process.exit(1)}
const dati={_nota:'Pesca il suono (LUC-237): generato da tools/suono-item.mjs dalle tabelle di docs/spec-giochi-v2.md §2.6, non modificare a mano. '+
  'figure[0] è la giusta. sillabe (A1) e suoni (A3, B1): i pezzi che dice Lu; conta (B2): quanti suoni. Le riserve R1 e R2 entrano solo con l\'ok di Paolo (GI4). Audio: gioco.suono.sil.<parola>, fon.<parola>, c.<livello>.<n>, w.<parola> (§2.7).',
  livelli:{a:['A1','A2','A3'],b:['B1','B2','B3'],c:[]},item};
const dove=p('testi/giochi.it.json'),G=JSON.parse(readFileSync(dove,'utf8')),tot=Object.values(item).flat().length;
if(process.argv[2]==='controlla'){if(JSON.stringify(G.suono)!==JSON.stringify(dati)){console.error('✗ testi/giochi.it.json → suono non è allineato alla spec: node tools/suono-item.mjs');process.exit(1)}
  console.log(`✓ suono allineato (${tot} item)`)}
else{G.suono=dati;writeFileSync(dove,JSON.stringify(G,null,2)+'\n');console.log(`scritto suono: ${tot} item`)}
