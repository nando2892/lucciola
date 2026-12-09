/* Item di "Calcolo con i trucchi" (spec-giochi-v2 §4.6): dalle tabelle della spec di Paolo a testi/giochi.it.json → trucchi.
   Controlla che il conto sia giusto, che la prima risposta sia il risultato, che le 3 risposte siano diverse e che il trucco
   dello scalino 1 in testi/app.it.json (gioco.trucchi.aiuto1.<id>) sia quello della tabella.
   Uso: node tools/trucchi-item.mjs            (scrive testi/giochi.it.json)
        node tools/trucchi-item.mjs controlla  (esce con 1 se i dati non sono allineati alla spec) */
import {readFileSync,writeFileSync} from 'node:fs';
const p=f=>new URL('../'+f,import.meta.url);
const spec=readFileSync(p('docs/spec-giochi-v2.md'),'utf8'),T=JSON.parse(readFileSync(p('testi/app.it.json'),'utf8'));
const sez=spec.slice(spec.indexOf('### 4.6 Item'),spec.indexOf('### 4.7'));
const errori=[],no=m=>errori.push(m),item={};
for(const r of sez.split('\n').filter(r=>/^\| [BC]\d-\d+ /.test(r))){const [id,op,ris,trucco]=r.split('|').slice(1,-1).map(x=>x.trim());
  const liv=id.split('-')[0],risposte=ris.split('·').map(x=>+x.trim());let it;
  const m=op.match(/^(\d+) ([+−×]) (\d+)$/),h=op.match(/^metà di (\d+)$/);
  if(m){const a=+m[1],b=+m[3],s={'+':'+','−':'-','×':'*'}[m[2]];it={id,liv,a,s,b,ris:s==='+'?a+b:s==='-'?a-b:a*b}}
  else if(h)it={id,liv,a:+h[1],s:'meta',ris:+h[1]/2};
  else{no(id+': operazione non capita: '+op);continue}
  it.risposte=risposte;
  if(risposte[0]!==it.ris)no(`${id}: la prima risposta ${risposte[0]} non è ${it.ris}`);
  if(new Set(risposte).size!==3)no(id+': risposte uguali');
  if(T['gioco.trucchi.aiuto1.'+id]!==trucco)no(`${id}: aiuto1 diverso dalla spec («${T['gioco.trucchi.aiuto1.'+id]}» / «${trucco}»)`);
  if(!T['gioco.trucchi.aiuto3.'+id])no(id+': manca aiuto3');
  (item[liv]=item[liv]||[]).push(it)}
for(const l of ['B1','B2','B3','C1','C2','C3'])if((item[l]||[]).length!==12)no(l+': '+(item[l]||[]).length+' item invece di 12');
if(errori.length){console.error(errori.join('\n'));process.exit(1)}
const dati={_nota:'Calcolo con i trucchi (LUC-237): generato da tools/trucchi-item.mjs dalle tabelle di docs/spec-giochi-v2.md §4.6, non modificare a mano. '+
  's: + - * meta; risposte[0] è il risultato. I trucchi (scalino 1 e 3) sono in testi/app.it.json: gioco.trucchi.aiuto1.<id>, aiuto3.<id>.',
  livelli:{a:[],b:['B1','B2','B3'],c:['C1','C2','C3']},item};
const dove=p('testi/giochi.it.json'),G=JSON.parse(readFileSync(dove,'utf8'));
if(process.argv[2]==='controlla'){if(JSON.stringify(G.trucchi)!==JSON.stringify(dati)){console.error('✗ testi/giochi.it.json → trucchi non è allineato alla spec: node tools/trucchi-item.mjs');process.exit(1)}
  console.log('✓ trucchi allineato (72 item)')}
else{G.trucchi=dati;writeFileSync(dove,JSON.stringify(G,null,2)+'\n');console.log('scritto trucchi: 72 item')}
