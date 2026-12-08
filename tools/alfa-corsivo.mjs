/* Carte del corsivo per l'Alfabetiere (spec-strumenti-v2 §8.3): da dati/corsivo-frecce.json (Sofia, LUC-238) a js/strumenti/alfa-corsivo.js,
   così l'app le disegna senza scaricare file a parte. Si rilancia quando Sofia rifà le carte (per esempio sulle forme di Playwrite IT Moderna).
   Uso: node tools/alfa-corsivo.mjs            (scrive il file)
        node tools/alfa-corsivo.mjs controlla  (esce con 1 se il file non è allineato al json) */
import {readFileSync,writeFileSync} from 'node:fs';
const p=f=>new URL('../'+f,import.meta.url);
const d=JSON.parse(readFileSync(p('dati/corsivo-frecce.json'),'utf8'));
const lettere={};
for(const [id,l] of Object.entries(d.lettere))lettere[id]=l.tratti.map(t=>t.tipo==='punto'?{n:t.n,tipo:'punto',centro:t.centro,inizio:t.inizio,numero:t.numero}
  :{n:t.n,tipo:'tratto',d:t.d,lunghezza:t.lunghezza,inizio:t.inizio,numero:t.numero});
const dati={versione:d.versione,viewBox:d.viewBox,righe:d.righe,lettere};
const js=`/* Generato da tools/alfa-corsivo.mjs da dati/corsivo-frecce.json (${d.fonte}): non modificare a mano. */
(function(g){const C=${JSON.stringify(dati)};g.LuCorsivo=C;if(typeof module==='object'&&module.exports)module.exports=C})(typeof globalThis!=='undefined'?globalThis:this);
`;
const dove=p('js/strumenti/alfa-corsivo.js');
if(process.argv[2]==='controlla'){let ora='';try{ora=readFileSync(dove,'utf8')}catch(e){}
  if(ora!==js){console.error('✗ js/strumenti/alfa-corsivo.js non è allineato a dati/corsivo-frecce.json: node tools/alfa-corsivo.mjs');process.exit(1)}
  console.log('✓ corsivo allineato ('+Object.keys(lettere).length+' carte)');}
else{writeFileSync(dove,js);console.log('scritto js/strumenti/alfa-corsivo.js ('+Object.keys(lettere).length+' carte, '+js.length+' caratteri)')}
