/* Prova dei numeri in parole (js/numeri.js, LUC-237): la tabella di spec-strumenti-v2 §6.4 (CA2) e i numeri scritti (CA6).
   Uso: node tools/prova-numeri.mjs */
import {createRequire} from 'node:module';
const {inParole,scritto,SP}=createRequire(import.meta.url)('../js/numeri.js');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
/* §6.4, riga per riga */
const TAB=[[0,'zero'],[11,'undici'],[17,'diciassette'],[21,'ventuno'],[23,'ventitré'],[28,'ventotto'],
  [31,'trentuno'],[38,'trentotto'],[81,'ottantuno'],[88,'ottantotto'],[100,'cento'],[101,'centouno'],[108,'centotto'],
  [180,'centottanta'],[188,'centottantotto'],[200,'duecento'],[301,'trecentouno'],
  [1000,'mille'],[1001,'milleuno'],[1008,'milleotto'],[1100,'millecento'],[2000,'duemila'],[2021,'duemilaventuno'],
  [10000,'diecimila'],[12500,'dodicimilacinquecento'],[21000,'ventunomila'],[100000,'centomila'],
  [999999,'novecentonovantanovemilanovecentonovantanove'],
  [1000000,'un milione'],[1250000,'un milione duecentocinquantamila'],[2000000,'due milioni'],
  ['0,5','zero virgola cinque'],['0,05','zero virgola zero cinque'],['3,45','tre virgola quarantacinque'],
  ['12,08','dodici virgola zero otto'],['2,50','due virgola cinquanta'],[-5,'meno cinque'],['−5','meno cinque']];
for(const [n,p] of TAB){const v=inParole(n);check(v===p,`§6.4 ${n} → «${p}» (esce «${v}»)`)}
/* altri casi che servono agli strumenti */
const ALTRI=[[3,'tre'],[3000,'tremila'],[23000,'ventitremila'],[1003,'milletré'],[103,'centotré'],[2008,'duemilaotto'],
  [1080,'milleottanta'],[118,'centodiciotto'],[71,'settantuno'],[999999999,'novecentonovantanove milioni novecentonovantanovemilanovecentonovantanove'],
  [0.7,'zero virgola sette'],['-0,25','meno zero virgola venticinque'],['12 500','dodicimilacinquecento'],['0','zero'],['-0','zero']];
for(const [n,p] of ALTRI){const v=inParole(n);check(v===p,`${n} → «${p}» (esce «${v}»)`)}
/* CA6: 9999 senza spazio, 12 500 con lo spazio, mai il punto */
for(const [n,s] of [[9999,'9999'],[12500,'12'+SP+'500'],[1250000,'1'+SP+'250'+SP+'000'],['3,75','3,75'],[3.75,'3,75'],[-12500,'−12'+SP+'500']]){
  const v=scritto(n);check(v===s,`scritto ${n} → «${s}» (esce «${v}»)`)}
console.log(`${ok.length} ok, ${ko.length} ko`);for(const m of ko)console.log('KO',m);process.exit(ko.length?1:0);
