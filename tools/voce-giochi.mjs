/* Frasi dei 4 giochi v2 per la voce di Lu (spec-giochi-v2 §1.9, §2.7, §3.7, §4.7; conti dei lotti in LUC-219, generazione LUC-272).
   Le legge tools/voce-lu.py (frasi): stampa un elenco JSON di {id, testo, dire?}. Tutte "per chiave": l'app cerca il file con il suo nome.
   I testi vengono dai modelli dei giochi (js/giochi/*.js) e da testi/*.it.json, così Carlotta dice proprio quello che il gioco scrive.
   Non si registrano (prima versione, LUC-219): aiuti 1 e 3 per numero di Salta sulla linea, aiuti 1 e 3 per item di Calcolo con i trucchi.
   Uso: node tools/voce-giochi.mjs */
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const u=f=>new URL('../'+f,import.meta.url);
globalThis.LuNumeri=require('../js/numeri.js');
const N=globalThis.LuNumeri;
const PA=require('../js/giochi/parola.js'),SL=require('../js/giochi/linea.js'),TR=require('../js/giochi/trucchi.js'),SU=require('../js/giochi/suono.js');
const T=JSON.parse(readFileSync(u('testi/app.it.json'),'utf8')),G=JSON.parse(readFileSync(u('testi/giochi.it.json'),'utf8'));
const t=(k,v={})=>T[k].replace(/\{(\w+)\}/g,(_,x)=>v[x]);
const out=[],visti=new Set();
const add=(id,testo,dire)=>{if(visti.has(id))return;visti.add(id);out.push(dire&&dire!==testo?{id,testo,dire}:{id,testo})};
/* pezzo fisso prima di una parola suonata in fila (§0.1): "Sì! Ascolta: {parola}." → "Sì! Ascolta:" */
const prima=k=>T[k].split(/\s*\{\w+\}/)[0].trim();

/* ---- lotto 1: Completa la parola (§1.9) ---- */
for(const k of ['nome','descrizione','consegna','consegna.frase','aiuto2','fine','famiglia.D','famiglia.S','famiglia.H','famiglia.AP','famiglia.AC'])
  add('gioco.parola.'+k,T['gioco.parola.'+k]);
for(const k of ['giusto.1','giusto.2','aiuto3'])add('gioco.parola.'+k,prima('gioco.parola.'+k));
const itemParola=Object.values(G.parola.item).flat();
for(const a of [...new Set(itemParola.map(it=>it.aiuto))].sort())add('gioco.parola.aiuto1.'+a,T['gioco.parola.aiuto1.'+a]);
/* parola detta piano (§1.9): la doppia separata ("pal... la"), negli altri casi la sillaba col pezzo difficile ("ra... gno");
   se il pezzo sta all'inizio si stacca la prima sillaba ("chia... ve", "sciar... pa", "qua... dro") */
const VOC=/[aeiouàèéìòù]/i;
function piano(it){const p=it.parola.toLowerCase(),[b0,b1]=it.buco;
  if(b1-b0===2&&p[b0]===p[b0+1])return p.slice(0,b0+1)+'... '+p.slice(b0+1);
  if(b0>0)return p.slice(0,b0)+'... '+p.slice(b0);
  let j=0;while(j<p.length&&!VOC.test(p[j]))j++;while(j<p.length&&VOC.test(p[j]))j++;
  let c=0;while(j+c<p.length&&!VOC.test(p[j+c]))c++;
  if(j>=p.length||j+c>=p.length)return p;
  const cut=c>=2&&!(/[lr]/.test(p[j+1])&&!/[lr]/.test(p[j]))?j+1:j;
  return p.slice(0,cut)+'... '+p.slice(cut)}
for(const it of itemParola)if(PA.voce(it).startsWith('gioco.parola.w.'))add(PA.voce(it),it.parola.toLowerCase());
for(const it of itemParola)if(PA.piano(it))add(PA.piano(it),it.parola.toLowerCase()+' (piano)',piano(it));
for(const it of itemParola)if(PA.voce(it).startsWith('gioco.parola.f.'))add(PA.voce(it),PA.leggi(it));

/* ---- lotto 2: Salta sulla linea (§3.7): frasi fisse e consegna per numero, B1 e B2 insieme ---- */
for(const k of ['nome','descrizione','giusto.1','giusto.2','aiuto2','fine','termometro'])add('gioco.linea.'+k,T['gioco.linea.'+k]);
for(const [liv,L] of Object.entries(SL.LIVELLI))for(const n of L.numeri){const f=SL.frasi(t,L,n);add(SL.voce(liv,n),f.consegna.scritto,f.consegna.detto)}

/* ---- lotto 3: Calcolo con i trucchi (§4.7): i segni e i numeri in parole ---- */
for(const k of ['nome','descrizione','consegna','aiuto2','fine','dita'])add('gioco.trucchi.'+k,T['gioco.trucchi.'+k]);
const itemTrucchi=Object.values(G.trucchi.item).flat();
for(const liv of Object.keys(G.trucchi.item)){const k='gioco.trucchi.consegna.trucco.'+liv;add(k,T[k],TR.aVoce(T[k]))}
for(const it of itemTrucchi)add('gioco.trucchi.op.'+it.id,TR.scritta(it,t),TR.detta(it,t));
for(const it of itemTrucchi)add('gioco.trucchi.giusto.'+it.id,t('gioco.trucchi.giusto',{op:TR.scritta(it,t),ris:it.ris}),t('gioco.trucchi.giusto',{op:TR.detta(it,t),ris:N.inParole(it.ris)}));
/* «Ascolta» sotto le risposte (TR7): fino a 20 ci sono già i numero.<n> della Cornice */
for(const n of [...new Set(itemTrucchi.flatMap(it=>it.risposte))].filter(n=>n>20).sort((a,b)=>a-b))add('gioco.trucchi.n.'+n,String(n),N.inParole(n));

/* ---- lotto 4: Pesca il suono (§2.7) ---- */
for(const k of ['nome','descrizione','consegna.sillabe','consegna.suoni','aiuto1','aiuto1.conta','aiuto2','aiuto3.uguali','fine'])add('gioco.suono.'+k,T['gioco.suono.'+k]);
add('gioco.suono.giusto.1',prima('gioco.suono.giusto.1'));add('gioco.suono.aiuto3',prima('gioco.suono.aiuto3'));
const itemSuono=Object.values(G.suono.item).flat();
for(const it of itemSuono)if(it.liv==='A1')add('gioco.suono.sil.'+it.parola,it.sillabe.join(' … '));
/* suoni uno per uno (§2.7): i suoni che si allungano detti lunghi ("sss"), gli altri da soli, separati da una pausa */
const LUNGHI='smnlrfv';
for(const it of itemSuono)if(['A3','B1','B2'].includes(it.liv)){const s=SU.suoni(it);add('gioco.suono.fon.'+it.parola,s.join(' … '),s.map(x=>LUNGHI.includes(x)?x.repeat(3):x).join(' … '))}
for(const it of itemSuono)if(['A2','B2','B3'].includes(it.liv)){const s=SU.stimolo(it,t);add(s.chiave,s.testo)}
const parole=new Set();for(const it of itemSuono)for(const p of [it.parola,it.modello,it.da,...(it.figure||[])])if(p)parole.add(p);
for(const p of parole)add('gioco.suono.w.'+p,p);

process.stdout.write(JSON.stringify(out,null,1)+'\n');
