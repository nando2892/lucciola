/* Item di "Completa la parola" (spec-giochi-v2 §1.7, §1.8): dalle tabelle della spec di Paolo a testi/giochi.it.json → parola,
   così nell'app ci sono solo gli item approvati (GI4, PA6) e nessuno li ricopia a mano.
   Per ogni item controlla che il pezzo giusto nel buco dia la parola o la frase della tabella e che la figura esista (img/fig/).
   Uso: node tools/parola-item.mjs            (scrive testi/giochi.it.json)
        node tools/parola-item.mjs controlla  (esce con 1 se i dati non sono allineati alla spec) */
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const p=f=>new URL('../'+f,import.meta.url);
const spec=readFileSync(p('docs/spec-giochi-v2.md'),'utf8');
const FIG=JSON.parse(readFileSync(p('dati/figure.json'),'utf8')).figure;
const sez=spec.slice(spec.indexOf('### 1.8 Item'),spec.indexOf('### 1.9'));
const proto=JSON.parse(spec.slice(spec.indexOf('```json',spec.indexOf('### 1.11'))+7,spec.indexOf('```',spec.indexOf('```json',spec.indexOf('### 1.11'))+7)));
const errori=[];const no=m=>errori.push(m);
const senzaAccenti=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
/* figure descritte a parole nella colonna "Figura" che non sono il nome del file */
const FIG_DESCR={'tazza di tè':'te','calendario con venerdì':'venerdi'};
function figura(cella,parola){const c=(cella||'').replace(/\s*\(.*\)\s*$/,'').trim();if(!c)return null;
  if(FIG_DESCR[c])return FIG_DESCR[c];
  const k=senzaAccenti(c);if(FIG[k])return k;
  const d=Object.keys(FIG).find(x=>FIG[x].cosa===c);if(d)return d;
  if(parola&&FIG[senzaAccenti(parola)])return senzaAccenti(parola);
  no('figura non trovata: '+cella);return null}
/* trucco dello scalino 1 (chiavi gioco.parola.aiuto1.*, §1.5 e note di §1.8) */
function aiuto(liv,n){
  if(liv==='D3'&&n>=15)return'D.zione';
  if(liv==='S3'&&n<=3)return'S.cqu';if(liv==='S3'&&n<=5)return'S.aquila';
  if(liv[0]==='D')return'D';if(liv[0]==='S')return'S';if(liv==='H')return'H';
  if(liv==='AP')return n<=5?'AP.un':n<=8?'AP.ce':'AP.lago';
  if(liv==='AC')return n<=5?'AC.e':'AC.finale'}
/* lago / l'ago (AP 9 e 10): Lu li dice dentro una frase breve, da soli suonano uguali (§1.8, §1.9) */
const LEGGI={'AP-09':"l'ago, per cucire",'AP-10':'il lago'};
/* figure facoltative di H scelte per il prototipo (§1.11, già approvate) */
const FIG_H=Object.fromEntries(proto.c.filter(x=>x.id.startsWith('H-')).map(x=>[x.id,figura(x.fig)]));

const out={};
for(const m of sez.matchAll(/#### (\w+) — [^\n]*\n([\s\S]*?)(?=\n#### |$)/g)){const liv=m[1],fam=liv.replace(/\d$/,'');
  const righe=m[2].split('\n').filter(r=>/^\| /.test(r));const testa=righe[0].split('|').slice(1,-1).map(x=>x.trim());
  const col=n=>testa.findIndex(x=>x.startsWith(n));
  out[liv]=righe.slice(1).map(r=>{const c=r.split('|').slice(1,-1).map(x=>x.trim()),n=+c[0];
    const id=liv+'-'+String(n).padStart(2,'0'),mostrata=c[col('Frase mostrata')>=0?col('Frase mostrata'):col('Mostrata')];
    const pezzi=c[col('Pezzi')].split(' / ').map(x=>x.trim()),giusto=pezzi[0];
    const cellaFig=col('Figura')>=0?c[col('Figura')]:'';
    const it={id,fam,liv};
    /* parola se nella "Mostrata" non ci sono spazi né punto finale (anche ▢ago e citt▢), altrimenti frase */
    /* in fascia A la tabella è in maiuscolo (D1, D2): i dati sono in minuscolo, il maiuscolo lo fa la schermata */
    const maiu=/^[A-Z▢]+$/.test(mostrata);
    if(!/[ .?!]/.test(mostrata)){const i=mostrata.indexOf('▢');
      it.parola=(maiu?mostrata.toLowerCase():mostrata).replace('▢',maiu?giusto.toLowerCase():giusto);it.buco=[i,i+giusto.length];
      const vera=col('Parola')>=0?c[col('Parola')]:null;if(vera&&vera!==it.parola)no(`${id}: ${it.parola} ≠ ${vera}`)}
    else it.frase=mostrata;
    it.pezzi=pezzi.map(x=>maiu?x.toLowerCase():x);
    if(new Set(it.pezzi).size!==it.pezzi.length)no(id+': pezzi uguali');
    it.fig=it.frase&&fam==='H'?FIG_H[id]||null:figura(cellaFig,it.parola);
    /* coppia minima: colonna Coppia (D1) o "coppia con …" nelle note */
    const cc=col('Coppia')>=0?c[col('Coppia')]:'',nota=r.match(/coppia con ([^)|]+)/);
    it.coppia=cc&&cc!=='—'?cc:nota?nota[1].trim():null;
    it.aiuto=aiuto(liv,n);
    if(LEGGI[id])it.leggi=LEGGI[id];
    /* senza figura l'item non si usa (§6.2), tranne le frasi, dove la figura è facoltativa (§1.8 H, AP, AC; nota di Sofia) */
    if(!it.fig&&!it.frase){no(id+': senza figura, non si usa');return null}
    if(it.fig&&!existsSync(p('img/fig/'+it.fig+'.svg'))){no(id+': manca img/fig/'+it.fig+'.svg, non si usa');return null}
    return it}).filter(Boolean)}

/* controlli: quanti item, buco giusto, prototipo (§1.11) uguale */
const attesi={D1:18,D2:15,D3:17,S1:18,S2:17,S3:15,H:12,AP:10,AC:12};
for(const [k,n] of Object.entries(attesi))if((out[k]||[]).length!==n)no(`${k}: ${(out[k]||[]).length} item invece di ${n}`);
for(const l of Object.values(proto))for(const x of l){const it=Object.values(out).flat().find(y=>y.id===x.id);if(!it){no('prototipo: manca '+x.id);continue}
  if(x.parola&&(x.parola!==it.parola||JSON.stringify(x.buco)!==JSON.stringify(it.buco)))no('prototipo: '+x.id+' diverso');
  if(JSON.stringify(x.pezzi)!==JSON.stringify(it.pezzi))no('prototipo: pezzi di '+x.id+' diversi')}
if(errori.length){console.error(errori.join('\n'));process.exit(1)}

const dati={_nota:"Completa la parola (LUC-237): generato da tools/parola-item.mjs dalle tabelle di docs/spec-giochi-v2.md §1.8, non modificare a mano. "+
  "pezzi[0] è il giusto; buco = [inizio, fine) sulle lettere di parola; nelle frasi il buco è ▢. aiuto = chiave gioco.parola.aiuto1.<aiuto>. leggi = cosa dice Lu se non è la parola o la frase giusta.",
  livelli:{a:['D1','D2'],b:['D2','S1','S2'],c:['D3','S3','H','AP','AC']},item:out};
const dove=p('testi/giochi.it.json'),G=JSON.parse(readFileSync(dove,'utf8'));
if(process.argv[2]==='controlla'){if(JSON.stringify(G.parola)!==JSON.stringify(dati)){console.error('✗ testi/giochi.it.json → parola non è allineato alla spec: node tools/parola-item.mjs');process.exit(1)}
  console.log('✓ parola allineato ('+Object.values(out).flat().length+' item)')}
else{G.parola=dati;writeFileSync(dove,JSON.stringify(G,null,2)+'\n');console.log('scritto parola: '+Object.entries(out).map(([k,v])=>k+' '+v.length).join(', '))}
