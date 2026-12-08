/* Prova del modello di Misure e formule (js/strumenti/misure.js, LUC-237): spec-strumenti-v2 §12.4 e MF2–MF3.
   Uso: node tools/prova-misure.mjs */
import {createRequire} from 'node:module';
const M=createRequire(import.meta.url)('../js/strumenti/misure.js');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
/* una sequenza di passi dal numero e dall'unità di partenza: ogni passo è un tocco */
function giro(numero,unita,tipo,passi){const out=[];let n=M.leggi(numero),u=unita;const S=M.SCALE[tipo].unita;
  for(const d of passi){n=M.passo(n,d);u=S[S.indexOf(u)+d];out.push(M.testo(n)+' '+u)}return out}
check(JSON.stringify(M.SCALE.lunghezza.unita)==='["km","hm","dam","m","dm","cm","mm"]'&&M.SCALE.lunghezza.princ==='m','MF1: lunghezza km … mm, principale m');
check(JSON.stringify(M.SCALE.capacita.unita)==='["hl","dal","l","dl","cl","ml"]'&&M.SCALE.capacita.princ==='l','MF1: capacità hl … ml (niente kl), principale l');
check(JSON.stringify(M.SCALE.peso.unita)==='["kg","hg","dag","g","dg","cg","mg"]'&&JSON.stringify(M.SCALE.peso.sopra)==='["q","t"]','MF1: peso kg … mg, q e t a parte');
check(JSON.stringify(M.SCALE.euro.unita)==='["euro","decimi","centesimi"]','MF1: euro, decimi, centesimi');
check(giro('2,5','m','lunghezza',[1,1]).join(' → ')==='25 dm → 250 cm','MF2: 2,5 m → 25 dm → 250 cm');
check(giro('3','l','capacita',[1]).join()==='30 dl','MF2: 3 l → 30 dl');
check(giro('1500','g','peso',[-1,-1,-1]).join(' → ')==='150 dag → 15 hg → 1,5 kg','MF2: 1500 g → 15 hg → 1,5 kg (un passo per tocco)');
check(giro('0,75','euro','euro',[1,1]).join(' → ')==='7,5 decimi → 75 centesimi','MF2: 0,75 € → 7,5 decimi → 75 centesimi');
check(giro('4','km','lunghezza',[1,1,1]).join(' → ')==='40 hm → 400 dam → 4000 m','MF2: 4 km → 4000 m in tre passi a destra');
let n=M.passo(M.passo(M.leggi('2,5'),1),1);
check(JSON.stringify(M.pezzi(n))==='[{"c":"2","leggero":false},{"c":"5","leggero":false},{"c":"0","leggero":true}]','gli zeri messi dallo strumento sono leggeri (250)');
n=M.passo(M.leggi('2,5'),-1);
check(M.testo(n)==='0,25'&&M.pezzi(n)[0].leggero,'2,5 un passo a sinistra: 0,25 con lo zero leggero');
check(M.testo(M.passo(n,1))==='2,5','e tornando a destra torna 2,5');
check(M.cambia('5','mm','lunghezza',[1])===null&&M.cambia('5','km','lunghezza',[-1])===null,'MF3: oltre la fine della scala non si va');
check(M.leggi('abc')===null&&M.leggi('2,,5')===null&&M.testo(M.leggi('007'))==='7','numeri scritti male non passano, gli zeri davanti non contano');
for(const m of ok)console.log('✓',m);for(const m of ko)console.log('✗',m);console.log(`\n${ok.length} ok, ${ko.length} ko`);process.exit(ko.length?1:0);
