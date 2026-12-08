/* Numeri in parole e numeri scritti (spec-strumenti-v2 §6.4, LUC-237). Li usano Calcolatrice, Linea dei numeri, Incolonnare,
   Misure e formule, Tavola pitagorica e i giochi di matematica. Alla voce del telefono si passa il numero già in parole:
   "12 500" letto da solo può diventare "dodici cinquecento". Prova: node tools/prova-numeri.mjs (tabella di §6.4) */
(function(g){
const U=['zero','uno','due','tre','quattro','cinque','sei','sette','otto','nove','dieci','undici','dodici','tredici','quattordici',
  'quindici','sedici','diciassette','diciotto','diciannove'];
const D=['','','venti','trenta','quaranta','cinquanta','sessanta','settanta','ottanta','novanta'];
/* elisione: ventuno, ventotto, centotto, centottanta (ma centouno, milleuno, milleotto, duemilaotto) */
const unisci=(a,b)=>/^(uno|ott)/.test(b)&&/nt[ai]$/.test(a)||/^ott/.test(b)&&/cento$/.test(a)?a.slice(0,-1)+b:a+b;
function sotto1000(n){if(n<20)return U[n];
  if(n<100){const u=n%10;return u?unisci(D[Math.floor(n/10)],U[u]):D[n/10]}
  const c=Math.floor(n/100),r=n%100,cc=c===1?'cento':U[c]+'cento';return r?unisci(cc,sotto1000(r)):cc}
/* -tré con l'accento solo in fondo a un numero composto: ventitré, centotré, milletré (ma tre, tremila) */
const accento=s=>s.replace(/(\S)tre$/,'$1tré');
function intero(n){if(n<1000)return accento(sotto1000(n));
  if(n<1e6){const m=Math.floor(n/1000),r=n%1000,mm=m===1?'mille':sotto1000(m)+'mila';return accento(r?unisci(mm,sotto1000(r)):mm)}
  const mi=Math.floor(n/1e6),r=n%1e6,mm=mi===1?'un milione':intero(mi)+' milioni';return r?mm+' '+intero(r):mm}
/* il numero arriva come stringa ("12,08", "2,50", "-5") o come numero; la parte decimale si legge come è scritta:
   gli zeri iniziali uno a uno, il resto come numero intero (2,50 → due virgola cinquanta) */
function inParole(x){let s=typeof x==='number'?String(x).replace('.',','):String(x).trim().replace(/\s/g,'').replace('.',',');
  let meno='';if(/^[-−]/.test(s)){s=s.slice(1);meno='meno '}
  const [i,dec]=s.split(','),n=parseInt(i||'0',10);if(!/^\d*$/.test(i||'')||(dec!=null&&!/^\d*$/.test(dec))||isNaN(n))return String(x);
  let out=intero(n);
  if(dec){const z=dec.match(/^0*/)[0],r=dec.slice(z.length);out+=' virgola '+[...z].map(()=>'zero').concat(r?[intero(parseInt(r,10))]:[]).join(' ')}
  return(meno&&(n||+dec)?meno:'')+out}
/* numero scritto: virgola e non punto; migliaia con lo spazio stretto da 5 cifre in su (9999, 12 500; CA6) */
const SP=' ';
function scritto(x){let s=typeof x==='number'?String(x).replace('.',','):String(x).replace('.',',');
  let meno='';if(/^[-−]/.test(s)){s=s.slice(1);meno='−'}
  const [i,dec]=s.split(',');const ii=i.length>4?i.replace(/\B(?=(\d{3})+$)/g,SP):i;return meno+ii+(dec!=null?','+dec:'')}
const api={inParole,scritto,SP};
g.LuNumeri=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
