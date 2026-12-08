/* Prova del modello della Linea dei numeri (js/strumenti/linea.js, LUC-237): spec-strumenti-v2 §7.4 e LN1-LN5.
   Uso: node tools/prova-linea.mjs */
import {createRequire} from 'node:module';
const {TRATTI,FASCE,INIZIO,crea}=createRequire(import.meta.url)('../js/strumenti/linea.js');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
check(INIZIO.a==='0-20'&&INIZIO.b==='0-100'&&INIZIO.c==='0-1000','LN1: A su 0–20, B su 0–100, C su 0–1000');
check(JSON.stringify(TRATTI['0-20'].salti)==='[1,2,5,10]'&&JSON.stringify(TRATTI['0-1000'].salti)==='[10,50,100]'&&JSON.stringify(TRATTI['0-10'].salti)==='[1,2]','LN1: salti della tabella di §7.4');
check(TRATTI['0-100'].numeri===10&&TRATTI['0-1000'].numeri===100&&TRATTI['0-20'].numeri===1,'LN1: numeri scritti ogni 1, 10, 100');
check(FASCE.a.join()==='0-10,0-20'&&FASCE.c.includes('-20-20')&&!FASCE.b.includes('0-1000'),'il bambino sceglie tra i tratti della sua fascia e di quelle prima');
let L=crea('0-100');for(const n of [0,7,50,99])check(L.vai(n+0.3).pos===n,'LN2: il tocco va sul numero più vicino ('+n+')');
L=crea('0-1000');check(L.vai(1000).pos===1000&&L.vai(643).pos===640,'LN2: su 0–1000 il tocco va sulla tacca più vicina (643 → 640)');
L=crea('0-100');L.vai(23);L.salta(10,1);L.salta(10,1);const r=L.salta(10,1);const s=L.striscia();
check(r.pos===53&&[s.da,...s.passi,s.a].join(' → ')==='23 → +10 → +10 → +10 → 53','LN3: da 23 tre salti +10 arrivano a 53, striscia "23 → +10 → +10 → +10 → 53"');
check(s.gruppi.length===1&&s.gruppi[0].n===3,'LN3: per la voce i tre salti uguali sono un gruppo («tre salti da dieci»)');
L=crea('0-20');L.vai(18);let x=L.salta(5,1);check(x.pos===20&&x.msg==='fine','LN4: da 18 un salto +5 si ferma a 20 (L2)');
L.vai(2);x=L.salta(5,-1);check(x.pos===0&&x.msg==='zero','LN4: da 2 un salto −5 si ferma a 0 (L3)');
L=crea('-20-20');L.vai(3);L.salta(5,-1);x=L.salta(5,-1);check(x.pos===-7,'LN5: su −20…+20 da 3 due salti −5 arrivano a −7');
x=crea('-20-20');x.vai(-18);check(x.salta(5,-1).msg==='fine','su −20…+20 sotto −20 è L2, non L3');
L=crea('0-100');L.vai(10);L.salta(5,1);L.ricomincia();check(L.striscia()===null&&L.st.pos===15,'«Ricomincia» svuota la striscia e il segnaposto resta');
L=crea('0-100');L.vai(10);L.salta(5,1);L.vai(40);check(L.striscia()===null,'un punto nuovo comincia una striscia nuova');
check(crea('0-100').vai(150).fuori===true,'numero fuori dalla linea: L2');
L=crea('0-1000',true);check(L.T.salti.includes(1)&&L.T.unit===1&&L.T.fin===100,'0–1000 da vicino: tratto di 100 e salto da 1');
for(const m of ok)console.log('✓',m);for(const m of ko)console.log('✗',m);console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
