// Prova del modello di Passi del problema (js/strumenti/problema.js, spec-strumenti-v2 §13.3, §13.5).
// Uso: node tools/prova-problema.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const P = require('../js/strumenti/problema.js');
const T = JSON.parse(readFileSync(new URL('../testi/app.it.json', import.meta.url), 'utf8'));
let ok = 0, ko = 0;
const prova = (nome, vero, info = '') => { if (vero) ok++; else { ko++; console.log('KO', nome, info); } };
const num = an => an.numeri.map(i => an.frasi.flatMap(f => f.pezzi).find(p => p.i === i).s);
const dom = an => an.domande.map(i => an.frasi[i].testo);

// PP1: problema 1, numeri 24 e 3; "un", "una", "uno" no; la domanda è l'ultima frase
const a1 = P.analizza(T['strumento.problema.prova.1.testo']);
prova('PP1 numeri', JSON.stringify(num(a1)) === '["24","3"]', num(a1));
prova('PP1 domanda', JSON.stringify(dom(a1)) === '["Quanti bambini ci sono in classe oggi?"]', dom(a1));
const art = P.analizza('Un bambino ha una mela e uno zaino. Ne prende due. Quante mele ha?');
prova('PP1 articoli no', JSON.stringify(num(art)) === '["due"]', num(art));

// numeri attesi negli 8 problemi di §13.5 (cifre, virgola, €)
const ATTESI = { 1: ['24', '3'], 2: ['15', '8'], 3: ['4', '6'], 4: ['20', '5'], 5: ['32', '45'], 6: ['3', '48', '127'], 7: ['2,50 €', '1,20 €', '5 €'], 8: ['12', '5'] };
for (const [n, v] of Object.entries(ATTESI)) {
  const an = P.analizza(T[`strumento.problema.prova.${n}.testo`]);
  prova(`problema ${n} numeri`, JSON.stringify(num(an)) === JSON.stringify(v), num(an));
  prova(`problema ${n} una domanda`, an.domande.length === 1 && /\?$/.test(dom(an)[0]), dom(an));
}

// PP2: senza "?" la frase che comincia con Calcola; senza domanda riconoscibile nessuna (P2)
const c = P.analizza('Un rettangolo ha la base di 12 cm e l\'altezza di 5 cm. Calcola il perimetro.');
prova('PP2 Calcola', JSON.stringify(dom(c)) === '["Calcola il perimetro."]', dom(c));
const nessuna = P.analizza('Marco ha 12 biglie. Ne regala 5 a Luca.');
prova('PP2 nessuna domanda', nessuna.domande.length === 0);
prova('PP2 frasi da toccare', nessuna.frasi.length === 2);
// P3: due domande
const due = P.analizza('Ci sono 8 gatti e 5 cani. Quanti animali ci sono? Quanti gatti più dei cani?');
prova('P3 due domande', due.domande.length === 2, dom(due));

// numeri in parole: venti, dozzina, metà; i valori per la calcolatrice
const w = P.analizza('Ho venti caramelle e una dozzina di biscotti. Ne mangio la metà. Quanti ne restano?');
prova('parole', JSON.stringify(num(w)) === '["venti","dozzina","metà"]', num(w));
prova('cifre', P.cifre('2,50 €') === '2,50' && P.cifre('1.000') === '1000' && P.cifre('venti') === '20' && P.cifre('metà') === null && P.cifre('€ 3') === '3');

// carte: le parole vicine nel testo
const carta = (n, numero) => { const an = P.analizza(T[`strumento.problema.prova.${n}.testo`]);
  const i = an.numeri.find(i => an.frasi.flatMap(f => f.pezzi).find(p => p.i === i).s === numero); return P.vicine(an, i); };
prova('carta 24 bambini', carta(1, '24') === '24 bambini', carta(1, '24'));
prova('carta 4 sacchetti', carta(3, '4') === '4 sacchetti', carta(3, '4'));
prova('carta 127', carta(6, '127') === 'alunni sono 127', carta(6, '127'));
prova('carta 2,50 €', carta(7, '2,50 €') === 'quaderno da 2,50 €', carta(7, '2,50 €'));
prova('carta 12 cm', carta(8, '12') === '12 cm', carta(8, '12'));
prova('carta frase', P.fraseDi(a1, a1.numeri[0]).testo === 'In classe ci sono 24 bambini.');

// ordine dei numeri per la calcolatrice: prima il tutto, poi le altre caselle; con meno di due, le carte
prova('ordine tutto', JSON.stringify(P.ordine([{ r: 'tutto', v: '24' }, { r: 'resta', v: null }, { r: 'tolgo', v: '3' }], ['3', '24'])) === '["24","3"]');
prova('ordine carte', JSON.stringify(P.ordine([{ r: 'tutto', v: null }, { r: 'parte', v: '8' }], ['15', '8'])) === '["15","8"]');
prova('ordine gruppi', JSON.stringify(P.ordine([{ r: 'tutto', v: null }, { r: 'in ogni gruppo', v: '48' }, { r: 'gruppi', v: '3' }], ['3', '48', '127'])) === '["48","3"]');

// PP3: nei testi dello strumento non c'è la regola parola chiave = operazione né il risultato
const testi = Object.entries(T).filter(([k]) => k.startsWith('strumento.problema.') && !/\.(prova|risolto)\./.test(k)).map(([, v]) => v).join(' ');
prova('PP3 niente giusto/sbagliato', !/\b(giusto|giusta|sbagliat|bravo|brava|errore)\b/i.test(testi));
prova('PP3 niente "in tutto vuol dire"', !/vuol dire|significa|si usa il|devi fare/i.test(testi));

console.log(`${ok} ok, ${ko} ko`);
process.exit(ko ? 1 : 0);
