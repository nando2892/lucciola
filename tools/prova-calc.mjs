/* Prova del motore della Calcolatrice che parla (js/strumenti/calc.js, LUC-237): spec-strumenti-v2 §6.3 e CA3–CA6.
   Uso: node tools/prova-calc.mjs */
import {createRequire} from 'node:module';
const {crea}=createRequire(import.meta.url)('../js/strumenti/calc.js');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
/* "12+7=" → ultimo evento e stato */
function premi(seq,divisione='resto'){const c=crea({divisione});let e;for(const k of seq.match(/back|[0-9,+\-x:=C]/g))e=c.tasto(k);return{e,st:c.stato,c}}
const schermo=(seq,d)=>premi(seq,d).st.schermo;

check(schermo('340+25=')==='365','340 + 25 = 365');
let r=premi('12+7x');check(r.e.tipo==='op'&&r.e.catena&&r.st.schermo==='19','CA3: "12 + 7 ×" mostra 19 prima di andare avanti');
check(schermo('12+7x2=')==='38','CA3: "12 + 7 × 2 =" dà 38 (nessuna precedenza)');
r=premi('17:5=');check(r.st.schermo==='3 resto 2'&&r.e.resto.q==='3'&&r.e.resto.r==='2','CA4: con il resto 17 : 5 = 3 resto 2');
check(schermo('17:5=+1=')==='4','con il resto: l\'operazione nuova parte dal quoziente (3 + 1 = 4)');
check(schermo('20:5=')==='4','con il resto: senza resto mostra solo il numero');
r=premi('10:3=','virgola');check(r.st.schermo==='3,33…'&&r.e.circa,'CA4: con la virgola 10 : 3 = 3,33… e «circa»');
check(schermo('7,5:2=','resto')==='3,75','CA4: 7,5 : 2 dà 3,75 anche con "con il resto"');
check(schermo('1:4=','virgola')==='0,25'&&!premi('1:4=','virgola').e.circa,'con la virgola: 1 : 4 = 0,25 senza «circa»');
r=premi('5:0=');check(r.e.tipo==='errore'&&r.e.codice==='zero','CA5: 5 : 0 = dà l\'errore C2, niente Infinity o NaN');
r=premi('1234567890');check(r.e.tipo==='errore'&&r.e.codice==='lungo'&&r.st.schermo==='123456789','CA5: la 10ª cifra intera non si scrive (C3)');
r=premi('1,234');check(r.e.codice==='lungo'&&r.st.schermo==='1,23','al massimo 2 decimali digitati (C3)');
check(schermo('0,1+0,2=')==='0,3','0,1 + 0,2 = 0,3 (niente 0,30000000000000004)');
check(schermo('2,50+1,20=')==='3,70','2,50 + 1,20 = 3,70 (come nel disegno di Sofia)');
check(schermo('3-5=')==='-5'.replace('5','2'),'3 − 5 = −2');
check(schermo('1,25x1,25=')==='1,56…','1,25 × 1,25 = 1,56… (troncato, con «circa»)');
r=premi('999999999x10=');check(r.e.tipo==='errore'&&r.e.codice==='lungo','risultato oltre 9 cifre: C3, niente notazione 1e+10');
check(schermo('12back')==='1'&&schermo('5back')==='0','⌫ toglie l\'ultima cifra');
check(schermo('12+3C')==='0'&&premi('12+3C').st.op===null,'C cancella tutto');
r=premi('42=');check(r.e.tipo==='uguale'&&r.e.solo==='42','= senza operazione: ripete solo il numero');
check(schermo('12+7=5')==='5','dopo = una cifra comincia un numero nuovo');
check(schermo('12+7=+1=')==='20','dopo = un\'operazione continua dal risultato');
check(schermo('12+x3=')==='36','due operazioni di fila: vale l\'ultima');
check(schermo(',5+1=')==='1,5','la virgola all\'inizio scrive 0,');
check(schermo('007+1=')==='8','gli zeri davanti non contano');
r=premi('1+1=2+2=3+3=4+4=');check(r.st.striscia.length===3&&r.st.striscia[0].riga==='4 + 4 = 8','la striscia tiene le ultime 3 operazioni, la più nuova in cima');
r=premi('17:5=');check(r.st.striscia[0].riga==='17 : 5 = 3 resto 2','striscia: "17 : 5 = 3 resto 2"');
r.c.svuota();check(r.st.striscia.length===0&&r.st.schermo==='0','chiudendo lo strumento la striscia si svuota (CA7)');

for(const m of ok)console.log('✓',m);for(const m of ko)console.log('✗',m);console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
