/* Prova del modello di Incolonnare (js/strumenti/colonna.js, LUC-237): spec-strumenti-v2 §9.4, §9.5, IC1-IC9.
   Uso: node tools/prova-colonna.mjs */
import {createRequire} from 'node:module';
const {puoScrivere,costruisci}=createRequire(import.meta.url)('../js/strumenti/colonna.js');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const riga=(s,r)=>s.righe[r].map(c=>c?c.v:'·').join('');
const ids=s=>s.cols.map(c=>c.id).join(' ');
let s=costruisci('+','47','38');
check(ids(s)==='h da u'&&riga(s,'a')==='·47'&&riga(s,'b')==='·38','IC1: 47 + 38 allineati a destra sotto da e u (più la colonna del riporto)');
check(s.passi.map(p=>s.cols[p.col].id).join()==='u,da,h'&&s.passi[0].a==='7'&&s.passi[0].b==='8','IC2: passi da destra a sinistra, «Unità: sette più otto»');
check(!s.piccole,'IC9: 47 + 38 con caselle da 56');
s=costruisci('+','9999','1');check(ids(s)==='dak k h da u'&&s.passi.length===5,'9999 + 1: la colonna nuova del riporto');
s=costruisci('+','999999','1');check(s.cols.length===7&&s.piccole,'IC9: 999 999 + 1 ha 7 colonne e caselle da 44');
s=costruisci('-','305','128');check(ids(s)==='h da u'&&riga(s,'a')==='305'&&s.passi[1].a==='0','305 − 128: lo zero in mezzo');
s=costruisci('-','1000','1');check(riga(s,'b')==='···1'&&s.passi.length===4,'1000 − 1: prestiti a catena su 4 colonne');
check(costruisci('-','35','58').errore==='sopra','IC4: 35 − 58 dà I6');
s=costruisci('x','23','4');check(ids(s)==='h da u'&&s.passi.length===3&&s.passi.every(p=>p.b==='4'&&p.riga==='ris'),'23 × 4: per una cifra, con la colonna del riporto');
s=costruisci('x','156','23');
check(s.righeRis.join()==='p1,p2,ris'&&s.segnaposto&&s.cols[s.segnaposto.col].id==='u'&&s.segnaposto.v==='−','IC5: 156 × 23 due righe e segnaposto trattino sotto le unità');
check(costruisci('x','156','23',{segnaposto:'0'}).segnaposto.v==='0','IC5: segnaposto 0 se l\'adulto lo sceglie');
const p2=s.passi.filter(p=>p.riga==='p2');check(p2.length===4&&s.cols[p2[0].col].id==='da'&&p2[0].a==='6'&&p2[0].b==='2','IC5: la seconda riga parte dalle decine con 6 per 2');
check(s.passi.filter(p=>p.tipo==='somma').length===s.cols.length,'IC5: poi la riga della somma');
s=costruisci('+','12,5','3,75');
check(ids(s)==='h da u virgola d c'&&riga(s,'a')==='·12,50'&&s.righe.a[5].leggero&&riga(s,'b')==='··3,75','IC6: 12,5 + 3,75 virgola sotto virgola, zero leggero dopo 12,5');
check(!s.passi.some(p=>s.cols[p.col].tipo==='virgola'),'i passi saltano la colonna della virgola');
s=costruisci('-','7,3','2,45');check(riga(s,'a')==='7,30'&&s.righe.a[3].leggero,'7,3 − 2,45: zero leggero nel numero sopra');
check(costruisci('-','2,45','7,3').errore==='sopra','con i decimali il confronto è sul valore');
/* limiti (§9.4) */
check(puoScrivere('a','+',0,'99','9')==='lungo'&&puoScrivere('a','x',1,'','2')===false,'A: fino a 99, niente moltiplicazione');
check(puoScrivere('b','x',1,'2','3')==='lungo'&&puoScrivere('c','x',1,'2','3')===true,'IC4: in B il moltiplicatore ha una cifra (I7), in C anche due');
check(puoScrivere('b','+',0,'9999','1')==='lungo'&&puoScrivere('c','+',0,'99999','9')===true&&puoScrivere('c','+',0,'999999','1')==='lungo','B fino a 9999, C fino a 999 999');
check(puoScrivere('c','+',0,'1234',',')==='lungo'&&puoScrivere('c','+',0,'123',',')===true,'IC9: in C 1234,5 non si scrive con la virgola (I7)');
check(puoScrivere('c','+',0,'3,75','1')==='lungo'&&puoScrivere('b','+',0,'3',',')===false&&puoScrivere('c','x',0,'3',',')===false,'al massimo 2 decimali; virgola solo in C, in + e −');
for(const m of ok)console.log('✓',m);for(const m of ko)console.log('✗',m);console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
