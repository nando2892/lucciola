#!/usr/bin/env node
/* Prova del report per la scuola e per lo specialista (LUC-165), senza browser.
   node tools/prova-report.mjs            → controlli + i PDF di prova in $OUT (default: cartella temporanea)
   Controlla sui dati di prova del §6 di docs/report-scuola-terapista.md: periodo, settimane, "usato più spesso",
   partite finite, tempi; niente lucciole, niente "terapista", nome solo nel titolo; PDF con tag, lingua, titolo,
   font incorporato; nessuna chiamata di rete nel codice del report e nella libreria. */
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {OGGI,NOTE,giorni} from './report-prova.mjs';

const REPO=new URL('..',import.meta.url).pathname,require=createRequire(import.meta.url);
const R=require(join(REPO,'genitori/report.js')),PDFDocument=require(join(REPO,'js/vendor/pdfkit-0.21.0.standalone.js'));
const OUT=process.env.OUT||mkdtempSync(join(tmpdir(),'lucciola-report-'));mkdirSync(OUT,{recursive:true});
const CODICI=['game:bdpq','game:syl','game:ten','tool:read','tool:ruler','tool:pita','tool:font','tool:lista'];

/* testi come LuTesti (js/testi.js): t() senza grassetti, grezzo() con */
const T=Object.assign({},...['it','genitori.it','genitori-app.it'].map(f=>JSON.parse(readFileSync(join(REPO,'testi',f+'.json'),'utf8'))));
const sost=(s,v)=>v?s.replace(/\{(\w+)\}/g,(m,k)=>k in v?String(v[k]):m):s;
const t=(k,v)=>{assert.ok(k in T,'chiave mancante: '+k);return sost(T[k].replace(/\*\*(.+?)\*\*/g,'$1'),v)};
const grezzo=k=>T[k];
/* stessa funzione di genitori.js (LUC-121) */
function quantoTempo(min){
  if(min<=60)return t('genitori.bambino.minuti',{n:Math.max(5,Math.round(min/5)*5)});
  const ore=Math.round(min/30)/2;
  return ore===1?t('genitori.bambino.ora'):t('genitori.bambino.ore',{n:ore.toLocaleString('it')});
}
const dip={t,grezzo,tempo:quantoTempo};
const font={normale:readFileSync(join(REPO,'fonts/lexend-400-latin.woff')),grassetto:readFileSync(join(REPO,'fonts/lexend-700-latin.woff'))};

let n=0;const ok=async(nome,fn)=>{await fn();n++;console.log('ok ·',nome)};
const G=giorni();

await ok('periodo: finisce la domenica passata, la settimana in corso non entra',()=>{
  assert.deepEqual(R.periodo(OGGI,8),{n:8,inizio:'2026-10-12',fine:'2026-12-06',
    settimane:['2026-10-12','2026-10-19','2026-10-26','2026-11-02','2026-11-09','2026-11-16','2026-11-23','2026-11-30']});
  assert.equal(R.periodo(OGGI,4).inizio,'2026-11-09');
  assert.equal(R.periodo('2026-12-06',4).fine,'2026-11-29');    // di domenica la settimana è ancora in corso
  assert.equal(R.periodo('2026-12-13',4).fine,'2026-12-06');
  assert.equal(R.etichettaSettimana('2026-11-09'),'9-15 nov');
  assert.equal(R.etichettaSettimana('2026-11-30'),'30 nov-6 dic');
});

const r8=R.riassumi(G,R.periodo(OGGI,8),CODICI),r4=R.riassumi(G,R.periodo(OGGI,4),CODICI);
await ok('somme per settimana come nella tabella del §6',()=>{
  assert.deepEqual(r8.att['tool:read'],{min:275,fatte:0,settimane:6});
  assert.deepEqual(r8.att['tool:lista'],{min:70,fatte:0,settimane:6});
  assert.equal(r8.att['game:bdpq'].min,105);assert.equal(r8.att['game:syl'].min,105);
  assert.equal(r8.att['game:bdpq'].fatte,16);assert.equal(r8.att['game:syl'].fatte,15);assert.equal(r8.att['game:ten'].fatte,5);
  assert.deepEqual(r8.sett.map(s=>s.pausa),[false,false,false,false,true,false,false,false]);
  assert.equal(r8.settimaneUso,7);assert.equal(r4.settimaneUso,3);
  assert.deepEqual([r4.att['game:bdpq'].fatte,r4.att['game:syl'].fatte,r4.att['game:ten'].fatte],[4,9,2]);
  assert.equal(JSON.stringify(r8).includes('lucciole'),false,'le lucciole non entrano nemmeno nei conti');
});
await ok('giorni fuori dal periodo e codici sconosciuti non contano',()=>{
  const r=R.riassumi([...G,{data:'2026-12-07',attivita:[{c:'tool:read',min:60,fatte:0}]},{data:'2026-11-10',attivita:[{c:'chat:lu',min:30}]}],R.periodo(OGGI,4),CODICI);
  assert.equal(r.att['tool:read'].min,155);assert.equal(r.att['chat:lu'],undefined);
});

const scuola8=R.modello(r8,{versione:'scuola',nome:'',note:NOTE,oggi:OGGI},dip),txtS=R.testoDi(scuola8);
const spec4=R.modello(r4,{versione:'terapista',nome:'',note:NOTE,oggi:OGGI},dip),txtT=R.testoDi(spec4);
await ok('versione scuola, 8 settimane: le frasi dell\'esempio §6.1',()=>{
  for(const f of ['Lucciola: cosa ha usato a casa','Dal 12 ottobre al 6 dicembre 2026 (8 settimane) · Creato il 7 dicembre 2026','Questo report non è una valutazione.',
    'Strumenti compensativi usati a casa','Usato in 6 settimane su 8.','Usata in 5 settimane su 8.','Usato in 2 settimane su 8.',
    'Per il PDP: Sintesi vocale (lettura ad alta voce del testo).','Usare gli strumenti compensativi è un diritto',
    'Altro che usa per organizzarsi','Lo strumento usato più spesso: Leggi per me. In 6 settimane su 8.',
    'I giochi usati più spesso: Specchio e Treno delle sillabe. In 6 settimane su 8.','In tutto: circa 35 minuti.',
    'I giochi non sono strumenti compensativi','Note della famiglia',NOTE,'Il numero di settimane non dice se uno strumento serve a scuola.'])
    assert.ok(txtS.includes(f),'manca: '+f);
  /* l'Agenda (tool:lista, prima La mia lista) non è tra gli strumenti compensativi (§2) */
  const s3=scuola8.blocchi.find(b=>b.t==='ul');assert.equal(s3.voci.some(v=>v[0].x.startsWith('Agenda')),false);
  assert.equal(txtS.includes('Minuti per settimana'),false,'niente tabella per settimana nella versione scuola');
  assert.equal(scuola8.blocchi[3].cl,'apertura','l\'apertura viene prima di ogni dato');
});
await ok('versione per lo specialista, 4 settimane: le frasi dell\'esempio §6.2',()=>{
  for(const f of ['Lucciola: attività per settimana','Dal 9 novembre al 6 dicembre 2026 (4 settimane)','Per lo specialista: logopedista',
    'Cosa non c\'è in questo report.','Ha usato giochi o strumenti in 3 settimane su 4.','Lo strumento usato più spesso: Leggi per me. In 3 settimane su 4.',
    'Il gioco usato più spesso: Treno delle sillabe. In 3 settimane su 4.','Specchio: 4 partite finite.','Treno delle sillabe: 9 partite finite.',
    'Cornice del 10: 2 partite finite.','una partita non finita non dice niente','Leggi per me: legge il testo ad alta voce (sintesi vocale).',
    'Agenda: ricorda compiti e zaino. È un aiuto per organizzarsi.',
    'Per domande, chiedete alla famiglia.'])
    assert.ok(txtT.includes(f),'manca: '+f);
  const tab=spec4.blocchi.filter(b=>b.t==='tabella');assert.equal(tab.length,1);
  assert.deepEqual(tab[0].testa,['Attività','9-15 nov','16-22 nov','23-29 nov','30 nov-6 dic','In tutto']);
  const read=tab[0].righe.find(r=>r.th.startsWith('Leggi per me'));
  assert.deepEqual(read.celle.map(c=>c.x),['pausa','40','55','60','circa 2,5 ore']);
  const ruler=tab[0].righe.find(r=>r.th.startsWith('Righello'));assert.deepEqual(ruler.celle[3],{x:'—',alt:'non usato'});
  assert.deepEqual(tab[0].righe.map(r=>r.th.split(' (')[0]),['Specchio','Treno delle sillabe','Cornice del 10','Leggi per me','Righello di lettura','Tavola pitagorica','Lettere comode','Agenda'],'ordine fisso dei codici, mai per minuti');
});
await ok('8 settimane per lo specialista: due tabelle di 4 settimane, totale nell\'ultima',()=>{
  const m=R.modello(r8,{versione:'terapista',oggi:OGGI},dip),tab=m.blocchi.filter(b=>b.t==='tabella');
  assert.equal(tab.length,2);assert.equal(tab[0].testa.includes('In tutto'),false);assert.equal(tab[1].testa.at(-1),'In tutto');
  assert.equal(tab[1].righe.find(r=>r.th.startsWith('Leggi')).celle.at(-1).x,'circa 4,5 ore');
  /* a 8 settimane niente "In breve": si legge nelle colonne, e il foglio resta in 2 pagine (LUC-176) */
  assert.equal(R.testoDi(m).includes('In breve'),false);assert.equal(R.testoDi(spec4).includes('In breve'),true);
});
await ok('"A cosa serve ogni attività" per lo specialista: una riga per attività, per ogni codice (LUC-176)',()=>{
  /* larghezza vera nel PDF: Lexend 12 pt, nome in grassetto, elenco largo 170 mm meno il pallino */
  const d=new PDFDocument({autoFirstPage:false}),o={characterSpacing:.24},largo=(595.28-44*72/25.4)-16;
  d.registerFont('L',font.normale);d.registerFont('LB',font.grassetto);
  for(const c of ['game:bdpq','game:syl','game:ten','game:orecchio','game:pezzetti','game:rana','tool:read','tool:ruler','tool:pita','tool:font','tool:lista',
    'tool:foto','tool:calc','tool:linea','tool:alfa','tool:colonna','tool:timer','tool:misure','tool:problema','game:parola','game:suono','game:linea','game:trucchi']){
    const w=d.font('LB').fontSize(12).widthOfString(t('genitori.attivita.'+c+'.nome')+':',o)+d.font('L').fontSize(12).widthOfString(' '+t('genitori.app.report.serve.breve.'+c),o);
    assert.ok(w<=largo,c+': '+Math.round(w)+' pt su '+Math.round(largo));
  }
  const ul=spec4.blocchi.filter(b=>b.t==='ul').at(-1);assert.equal(ul.voci.length,8);
  assert.equal(R.testoDi(spec4).includes('Nel PDP'),false,'le voci per il PDP sono nella versione scuola');
});
await ok('periodo e nome delle tabelle: "dall\'8", "all\'11" (LUC-177)',()=>{
  const m=(oggi,ver)=>R.modello(R.riassumi(G,R.periodo(oggi,4),CODICI),{versione:ver,oggi},dip);
  const a=m('2026-07-08','terapista'),b=m('2026-10-14','scuola');
  assert.ok(R.testoDi(a).includes('Dall\'8 giugno al 5 luglio 2026 (4 settimane)'));
  assert.deepEqual(R.modello(r8,{versione:'terapista',oggi:OGGI},dip).blocchi.filter(x=>x.t==='tabella').map(x=>x.nome),
    ['Minuti per settimana, dal 12 ottobre all\'8 novembre','Minuti per settimana, dal 9 novembre al 6 dicembre']);
  assert.ok(R.testoDi(b).includes('Dal 14 settembre all\'11 ottobre 2026 (4 settimane)'));
});
await ok('mai lucciole, mai "terapista", mai il tipo di DSA (regole 6, 7, D3)',()=>{
  for(const x of [txtS,txtT])for(const p of [/lucciol[ae]\b(?! sul)/i,/terapist/i,/\bdislessi|\bdiscalcul|\bdisgraf|\bDSA\b/i])assert.equal(p.test(x.replace(/^Lucciola[^\n]*$/gm,'').replace(/Lucciola/g,'')),false,String(p));
});
await ok('nome solo nel titolo; senza nome nessun nome; note solo se scritte (D1, D2)',()=>{
  const m=R.modello(r4,{versione:'scuola',nome:'Anna',note:'',oggi:OGGI},dip),x=R.testoDi(m);
  assert.equal(m.blocchi[0].x[0].x,'Lucciola: cosa ha usato Anna a casa');
  assert.equal(x.split('Anna').length-1,1);assert.equal(x.includes('Note della famiglia'),false);
  assert.equal(m.file,'lucciola-report-scuola-2026-12-07.pdf','niente nome nel nome del file');
  assert.equal(R.pulisci('a'.repeat(600),R.NOTE_MAX).length,500);
  assert.equal(R.pulisci('Bravo 👍 ok',500),'Bravo  ok');
});
await ok('nel codice del report e nella libreria PDF non c\'è nessuna chiamata di rete',()=>{
  for(const f of ['genitori/report.js','js/vendor/pdfkit-0.21.0.standalone.js']){
    const s=readFileSync(join(REPO,f),'utf8');
    assert.equal(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|new WebSocket|EventSource|importScripts|\bimport\s*\(/.test(s),false,f);
  }
});

/* i PDF di prova */
const pdfTesto=b=>{let s=Buffer.from(b).toString('latin1');
  /* i flussi compressi (oggetti, metadati) si aprono per cercare le chiavi */
  for(const m of s.matchAll(/stream\r?\n([\s\S]*?)endstream/g)){try{s+=inflateSync(Buffer.from(m[1],'latin1')).toString('latin1')}catch(e){}}return s};
/* il caso più lungo: nome di 30 caratteri (titolo su due righe) e note di 500 caratteri (LUC-176) */
const LUNGO={nome:'Maria Francesca Ludovica Rossi'.slice(0,R.NOME_MAX),note:(NOTE+' ').repeat(7).slice(0,R.NOTE_MAX),oggi:OGGI};
assert.equal(LUNGO.note.length,500);
for(const [nome,m] of [['scuola-8-settimane',scuola8],['specialista-4-settimane',spec4],['specialista-8-settimane',R.modello(r8,{versione:'terapista',note:NOTE,oggi:OGGI},dip)],
  ...[['scuola',4],['scuola',8],['terapista',4],['terapista',8]].map(([v,n])=>[(v==='scuola'?v:'specialista')+'-'+n+'-settimane-note-lunghe',R.modello(n===4?r4:r8,{versione:v,...LUNGO},dip)])]){
  await ok('PDF '+nome+': tag, lingua it-IT, titolo mostrato, PDF/UA, font incorporato, numero di pagine',async()=>{
    const {byte,pagine}=await R.pdf(m,{PDFDocument,font,t});
    writeFileSync(join(OUT,'lucciola-report-'+nome+'.pdf'),byte);
    const s=pdfTesto(byte);
    assert.ok(s.startsWith('%PDF-1.7'));
    for(const k of ['/StructTreeRoot','/MarkInfo','/Marked true','/Lang (it-IT)','/DisplayDocTitle true','/H1','/H2','/P','/L','/LI','/LBody','/FontFile2','/ToUnicode','pdfuaid:part','/Artifact'])
      assert.ok(s.includes(k),'manca '+k);
    if(m.versione==='terapista')for(const k of ['/Table','/TR','/TH','/TD','/Scope /Column','/Scope /Row','/ActualText'])assert.ok(s.includes(k),'manca '+k);
    assert.ok(/\/Title \d+ 0 R/.test(s)&&/<dc:title>[\s\S]*Lucciola: /.test(s),'titolo nei metadati (Info e XMP)');
    /* tutte le versioni in 1-2 pagine, anche lo specialista a 8 settimane con nome e note lunghi (richiesta del Titolare, LUC-176) */
    assert.ok(pagine>=1&&pagine<=2,'pagine: '+pagine);
    assert.equal(/CreationDate \(D:\d{8}(?!120000)/.test(s),false,'nei metadati solo il giorno, nessun orario');
  });
}

/* note scritte andando a capo, caratteri larghi, parole lunghe mezza riga: sempre 2 pagine, parole tutte (LUC-180).
   Oltre ai dati del §6, il caso più pieno: tutte le attività in tutte le 8 settimane */
const PIENO=[];for(let d=new Date('2026-10-12T12:00:00Z');d<new Date('2026-12-07T12:00:00Z');d.setUTCDate(d.getUTCDate()+1))
  PIENO.push({data:d.toISOString().slice(0,10),attivita:CODICI.map(c=>({c,min:5,fatte:1}))});
const elenco=n=>Array.from({length:n},(_,i)=>'- punto '+(i+1)+' degli appunti').join('\n');
const STRESS={'9 righe':elenco(9),'12 righe':elenco(12),'500 caratteri di a capo':'a\n'.repeat(250),'a capo con righe vuote':'ŒŒ\n\n'.repeat(125),
  '500 W':'W'.repeat(500),'500 Œ':'Œ'.repeat(500),'Œ e a capo':'Œ\n'.repeat(250),'parole di mezza riga':('Œ'.repeat(24)+' ').repeat(20),
  'parole di mezza riga e a capo':('Œ'.repeat(24)+'\n').repeat(20),'testo continuo':LUNGO.note};
const parole=s=>s.replace(/\u00a0/g,' ').split(/[\s/]+/).filter(Boolean);
await ok('note con molti a capo e caratteri larghi: tutte le versioni, 4 e 8 settimane, sempre 2 pagine e parole tutte (LUC-180)',async()=>{
  for(const [dati,G_] of [['§6',G],['pieno',PIENO]])for(const v of ['scuola','terapista'])for(const n of [4,8]){
    const r=R.riassumi(G_,R.periodo(OGGI,n),CODICI);
    for(const [caso,testo] of Object.entries(STRESS)){
      const note=R.pulisci(testo,R.NOTE_MAX),m=R.modello(r,{versione:v,nome:'ŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒŒ',note,oggi:OGGI},dip);
      const {pagine,modello}=await R.pdf(m,{PDFDocument,font,t}),dove=[dati,v,n,caso].join(' · ');
      assert.ok(pagine<=2,dove+': pagine '+pagine);
      const b=modello.blocchi.find(x=>x.cl==='note');
      assert.deepEqual(parole(b.x[0].x),parole(note),dove+': le parole del genitore restano tutte');
      assert.ok(!b.stretto||b.stretto<=2,dove);   // mai sotto 10 pt
      /* fuori dalle note il foglio non cambia */
      assert.deepEqual(modello.blocchi.filter(x=>x!==b),m.blocchi.filter(x=>x.cl!=='note'),dove);
    }
  }
  /* note brevi: come le ha scritte il genitore, a capo compresi, e il PDF non si rifà */
  const m=R.modello(r8,{versione:'terapista',...LUNGO,note:elenco(4)},dip),o=await R.pdf(m,{PDFDocument,font,t});
  assert.equal(o.modello,m);
  /* 9 righe nello specialista a 8 settimane: l'elenco resta un elenco, con il carattere un po' più piccolo */
  const m9=R.modello(R.riassumi(PIENO,R.periodo(OGGI,8),CODICI),{versione:'terapista',...LUNGO,note:elenco(9)},dip),o9=await R.pdf(m9,{PDFDocument,font,t});
  const b9=o9.modello.blocchi.find(x=>x.cl==='note');assert.equal(b9.x[0].x,elenco(9));assert.equal(b9.stretto,1);
});
console.log(`\n${n} controlli superati. PDF in ${OUT}`);
