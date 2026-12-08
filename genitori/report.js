/* Report per la scuola e per lo specialista (LUC-165). Contenuti e parole: docs/report-scuola-terapista.md v1.0 (LUC-161),
   design: LUC-162 §2-§3, testi: genitori.app.report.* (LUC-164).
   Tutto succede su questo telefono: in questo file non c'è nessuna chiamata di rete (niente fetch, XHR, beacon).
   - Dati: solo i giorni del riepilogo già in IndexedDB (lista chiusa di js/legame.js) e, se il genitore li scrive, nome e note.
   - Mai lucciole, faccine, orari o giorni singoli (G5, TU2, regola 6). Solo settimane, che finiscono l'ultima domenica passata.
   - Un solo modello del foglio: l'anteprima (HTML) e il PDF nascono dagli stessi blocchi, così il genitore vede
     esattamente quello che condivide (D4).
   - PDF accessibile con PDFKit 0.21.0 (js/vendor/, MIT): tag di struttura, Lang it-IT, titolo mostrato, testo vero
     in Lexend incorporata, logo, linee e numeri di pagina come artefatti.
   Il nome interno della versione per lo specialista resta "terapista" (D3): nei testi si legge "Per lo specialista". */
(function(g,f){if(typeof module==='object'&&module.exports)module.exports=f();else g.LuReport=f()})(typeof self!=='undefined'?self:this,()=>{

/* ---------- date: solo giorni senza ora, calcolate a mezzogiorno UTC (come genitori.js) ---------- */
/* aiuti per organizzarsi (S4): non sono strumenti compensativi, stanno in una sezione loro. Agenda e Timer con pause (LUC-236, spec-strumenti-v2 §3) */
const ORGANIZZARSI=['tool:lista','tool:timer'];
const piu=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const lunedi=iso=>{const d=new Date(iso+'T12:00:00Z');return piu(iso,-((d.getUTCDay()+6)%7))};
const fmt=(iso,o)=>new Date(iso+'T12:00:00Z').toLocaleDateString('it',{timeZone:'UTC',...o});
const anno=iso=>iso.slice(0,4);

/* il periodo finisce sempre l'ultima domenica già passata: la settimana in corso non entra (regola 4) */
function periodo(oggi,n){
  const fine=piu(lunedi(oggi),-1),inizio=piu(fine,-(7*n-1));
  return {n,inizio,fine,settimane:Array.from({length:n},(_,i)=>piu(inizio,7*i))};
}
/* tutti i giorni del periodo, per leggerli da IndexedDB */
const giorniDel=p=>Array.from({length:7*p.n},(_,i)=>piu(p.inizio,i));

/* "9-15 nov", "30 nov-6 dic" (§6.2) */
function etichettaSettimana(lun){
  const dom=piu(lun,6),m1=fmt(lun,{month:'short'}),m2=fmt(dom,{month:'short'});
  return m1===m2?`${+lun.slice(8)}-${+dom.slice(8)} ${m1}`:`${+lun.slice(8)} ${m1}-${+dom.slice(8)} ${m2}`;
}

/* ---------- somme per settimana: minuti e partite finite. Le lucciole non si leggono nemmeno (regola 6) ---------- */
function riassumi(giorni,p,codici){
  const sett=p.settimane.map(inizio=>({inizio,att:{},conGiorni:false}));
  for(const g of giorni||[]){
    if(!g||g.data<p.inizio||g.data>p.fine)continue;
    const s=sett[Math.floor((Date.parse(g.data)-Date.parse(p.inizio))/(7*864e5))];
    s.conGiorni=true;
    for(const a of g.attivita||[]){
      if(!codici.includes(a.c)||!(a.min>0))continue;
      const x=s.att[a.c]||(s.att[a.c]={min:0,fatte:0});x.min+=a.min;x.fatte+=a.fatte||0;
    }
  }
  const att={};
  for(const c of codici){
    const per=sett.map(s=>s.att[c]||null);
    const settimane=per.filter(Boolean).length;
    if(settimane)att[c]={min:per.reduce((t,x)=>t+(x?x.min:0),0),fatte:per.reduce((t,x)=>t+(x?x.fatte:0),0),settimane};
  }
  sett.forEach(s=>{s.pausa=!Object.keys(s.att).length});
  return {periodo:p,sett,att,usate:codici.filter(c=>att[c]),
    settimaneUso:sett.filter(s=>!s.pausa).length,settimaneConGiorni:sett.filter(s=>s.conGiorni).length};
}

/* "Cosa ha usato più spesso" (§3): più settimane, poi più minuti; se resta la parità si nominano tutte, in ordine alfabetico */
function piuSpesso(r,codici,nome){
  if(!codici.length)return null;
  const per=(a,b)=>(r.att[b].settimane-r.att[a].settimane)||(r.att[b].min-r.att[a].min);
  const ordinati=[...codici].sort(per),primo=ordinati[0];
  const pari=ordinati.filter(c=>per(c,primo)===0).map(nome).sort((x,y)=>x.localeCompare(y,'it'));
  return {nomi:pari,settimane:r.att[primo].settimane};
}

/* ---------- testo del genitore: nessuna correzione delle parole; si tolgono solo i caratteri che il font del PDF
   non ha (Lexend latin), così anteprima e PDF restano uguali ---------- */
const FUORI_FONT=/[^\t\n -~ -ÿıŒœˆ˚˜ -⁯€™−]/gu;
const pulisci=(s,max)=>String(s||'').replace(/\r\n?/g,'\n').replace(FUORI_FONT,'').slice(0,max).trim();
const NOTE_MAX=500,NOME_MAX=30;

/* "**grassetto** resto" → pezzi [{x,b}] */
const pezzi=s=>s.split(/\*\*(.+?)\*\*/).map((x,i)=>({x,b:i%2===1})).filter(p=>p.x);

/* ---------- il modello del foglio ----------
   blocchi: {t:'h1'|'h2'|'p', x:[pezzi], cl?} · {t:'ul', voci:[[pezzi], …]} · {t:'tabella', testa:[…], righe:[{th, celle:[{x, alt?}]}]} · {t:'linea'} */
function modello(r,opz,dip){
  /* dip: t (testi), grezzo (testo con i suoi **grassetti**), tempo (quantoTempo dell'app) */
  const {t,tempo}=dip,ver=opz.versione==='terapista'?'terapista':'scuola';
  const nomeA=c=>t('genitori.attivita.'+c+'.nome'),serve=c=>t('genitori.attivita.'+c+'.serve');
  const tot=r.periodo.n;
  const sett=n=>n===1?t('genitori.app.report.settimane.una',{tot}):t('genitori.app.report.settimane',{n,tot});
  const usato=c=>t(t('genitori.app.report.genere.'+c)==='f'?'genitori.app.report.usata':'genitori.app.report.usato',{settimane:sett(r.att[c].settimane)});
  const elenco=v=>v.length<2?v[0]:v.slice(0,-1).join(', ')+' '+t('genitori.app.report.elenco.e')+' '+v[v.length-1];
  const nome=pulisci(opz.nome,NOME_MAX),note=pulisci(opz.note,NOTE_MAX);
  const P=(x,cl)=>({t:'p',x:typeof x==='string'?pezzi(x):x,cl}),H=(t_,x)=>({t:t_,x:pezzi(x)});
  const B=[];

  const giochi=r.usate.filter(c=>c.startsWith('game:')),strumenti=r.usate.filter(c=>c.startsWith('tool:'));
  const compensativi=strumenti.filter(c=>!ORGANIZZARSI.includes(c)),organizzarsi=strumenti.filter(c=>ORGANIZZARSI.includes(c));
  const spesso=[];
  for(const [lista,uno,piu_] of [[strumenti,'strumento','strumenti'],[giochi,'gioco','giochi']]){
    const s=piuSpesso(r,lista,nomeA);if(!s)continue;
    spesso.push(P(s.nomi.length===1?t('genitori.app.report.spesso.'+uno,{nome:s.nomi[0],settimane:sett(s.settimane)})
      :t('genitori.app.report.spesso.'+piu_,{nomi:elenco(s.nomi),settimane:sett(s.settimane)})));
  }

  /* titolo: il nome solo qui, e solo se il genitore lo scrive (D2) */
  const titolo=nome?t(`genitori.app.report.${ver}.titolo.nome`,{nome}):t(`genitori.app.report.${ver}.titolo`);
  const inizio=fmt(r.periodo.inizio,anno(r.periodo.inizio)===anno(r.periodo.fine)?{day:'numeric',month:'long'}:{day:'numeric',month:'long',year:'numeric'});
  const fine=fmt(r.periodo.fine,{day:'numeric',month:'long',year:'numeric'});
  /* "dal 9 novembre", "dall'8 novembre", "all'11 ottobre": 8 e 11 si leggono con la vocale */
  const conArticolo=(prep,data)=>t(`genitori.app.report.data.${prep}${/^(8|11) /.test(data)?'.vocale':''}`,{data});
  /* il periodo apre la riga: "Dal 9 novembre…", "Dall'8 novembre…" (LUC-177) */
  const da=conArticolo('dal',inizio);
  const quando=t('genitori.app.report.periodo',{da:da[0].toUpperCase()+da.slice(1),a:conArticolo('al',fine),n:tot});
  const per=t('genitori.app.report.per.'+ver);
  /* periodo e data di creazione sulla stessa riga: una riga in meno per tutte le versioni (LUC-176) */
  const creato=t('genitori.app.report.creato',{data:fmt(opz.oggi,{day:'numeric',month:'long',year:'numeric'})});
  B.push(H('h1',titolo),P(quando+' · '+creato,'meta'),P(per,'meta'));
  /* prima di ogni numero, la frase "non è una valutazione" (§5.1) */
  B.push(P(dip.grezzo('genitori.app.report.apertura'),'apertura'));

  if(ver==='scuola'){
    if(compensativi.length){
      B.push(H('h2',t('genitori.app.report.scuola.strumenti.titolo')));
      B.push({t:'ul',voci:compensativi.map(c=>[{x:nomeA(c)+'.',b:true},{x:' '+serve(c)+' '+usato(c)},{a:true},
        {x:t('genitori.app.report.pdp',{voce:t('genitori.app.report.pdp.'+c)})}])});
      B.push(P(t('genitori.app.report.scuola.norma')));
    }
    if(organizzarsi.length){
      B.push(H('h2',t('genitori.app.report.scuola.organizzarsi.titolo')));
      B.push({t:'ul',voci:organizzarsi.map(c=>[{x:nomeA(c)+'.',b:true},{x:' '+serve(c)+' '+usato(c)}])});
    }
    if(spesso.length)B.push(H('h2',t('genitori.app.report.spesso.titolo')),...spesso);
    if(giochi.length){
      B.push(H('h2',t('genitori.app.report.giochi.titolo')));
      B.push({t:'ul',voci:giochi.map(c=>[{x:nomeA(c)+'.',b:true},{x:' '+serve(c)+' '+t('genitori.app.report.giochi.tempo',{tempo:tempo(r.att[c].min)})}])});
      B.push(P(t('genitori.app.report.giochi.nota')));
    }
  }else{
    B.push(P([{x:t('genitori.app.report.terapista.manca.titolo'),b:true},{x:' '+t('genitori.app.report.terapista.manca.testo')}]));
    /* T3 solo fino a 4 settimane: a 8 le tabelle sono due e il riassunto si legge già nelle colonne (settimane, "pausa").
       Così la seconda tabella sta nella prima pagina e il foglio resta in 2 pagine (LUC-176) */
    if(tot<=4)B.push(H('h2',t('genitori.app.report.terapista.breve.titolo')),P(t('genitori.app.report.terapista.breve.uso',{settimane:sett(r.settimaneUso)})),...spesso);
    if(r.usate.length){
      B.push(H('h2',t('genitori.app.report.tabella.titolo')));
      /* tabelle di 4 settimane al massimo: a 8 settimane ne servono due, così il testo resta grande (mai sotto 10 pt) */
      for(let da=0;da<tot;da+=4){
        const ss=r.sett.slice(da,da+4),ultima=da+4>=tot;
        /* nome della tabella per il lettore di schermo: nell'anteprima il riquadro può scorrere (LUC-173) */
        const da1=ss[0].inizio,a1=piu(ss[ss.length-1].inizio,6);
        const giorno=anno(da1)===anno(a1)?{day:'numeric',month:'long'}:{day:'numeric',month:'long',year:'numeric'};
        const nomeTab=t('genitori.app.report.tabella.regione',{da:conArticolo('dal',fmt(da1,giorno)),a:conArticolo('al',fmt(a1,giorno))});
        B.push({t:'tabella',ultima,nome:nomeTab,
          testa:[t('genitori.app.report.tabella.attivita'),...ss.map(s=>etichettaSettimana(s.inizio)),...(ultima?[t('genitori.app.report.tabella.tutto')]:[])],
          righe:r.usate.map(c=>({th:t('genitori.app.report.tabella.'+(ORGANIZZARSI.includes(c)?'lista':c.startsWith('game:')?'gioco':'strumento'),{nome:nomeA(c)}),
            celle:[...ss.map(s=>s.pausa?{x:t('genitori.app.report.tabella.pausa')}
              :s.att[c]?{x:String(s.att[c].min)}:{x:t('genitori.app.report.tabella.vuoto'),alt:t('genitori.app.report.tabella.vuoto.alt')}),
              ...(ultima?[{x:tempo(r.att[c].min)}]:[])]}))});
      }
      B.push(P(t('genitori.app.report.tabella.legenda'),'nota'));
    }
    /* T5: i numeri delle partite solo con la nota accanto (Elena) */
    if(giochi.length){
      B.push(H('h2',t('genitori.app.report.partite.titolo')));
      /* una riga per gioco, nello stesso paragrafo */
      B.push(P(giochi.flatMap((c,i)=>{const n=r.att[c].fatte;
        return [...(i?[{a:true}]:[]),{x:n===1?t('genitori.app.report.partite.riga.una',{nome:nomeA(c)}):t('genitori.app.report.partite.riga',{nome:nomeA(c),n})}]})));
      B.push(P(t('genitori.app.report.partite.nota'),'nota'));
    }
    if(r.usate.length){
      B.push(H('h2',t('genitori.app.report.serve.titolo')));
      /* una riga per attività, così il foglio resta in 2 pagine anche a 8 settimane (LUC-176); le voci per il PDP sono nella versione scuola */
      B.push({t:'ul',voci:r.usate.map(c=>[{x:nomeA(c)+':',b:true},{x:' '+t('genitori.app.report.serve.breve.'+c)}])});
    }
  }
  /* note della famiglia: parole del genitore, mai corrette (D1) */
  if(note)B.push(H('h2',t('genitori.app.report.note.titolo')),{t:'p',x:[{x:note}],cl:'note'});
  B.push({t:'linea'},P(t('genitori.app.report.chiusura')));
  B.push(P(ver==='scuola'?t('genitori.app.report.chiusura.scuola'):t('genitori.app.report.chiusura.terapista')));
  B.push(P(t('genitori.app.report.firma'),'firma'));

  return {versione:ver,blocchi:B,titolo,
    titoloDoc:[titolo,per.split(':')[0],quando].join(' · '),
    file:t('genitori.app.report.file.'+ver)+'-'+opz.oggi+'.pdf',
    lingua:'it-IT',oggi:opz.oggi};
}
/* testo di tutto il foglio, per i controlli automatici (parole vietate, niente lucciole) */
const testoDi=m=>m.blocchi.map(b=>b.t==='ul'?b.voci.map(v=>v.map(p=>p.x||'').join('')).join('\n')
  :b.t==='tabella'?[b.testa.join(' '),...b.righe.map(r=>[r.th,...r.celle.map(c=>c.x)].join(' '))].join('\n')
  :(b.x||[]).map(p=>p.x).join('')).join('\n');

/* ---------- anteprima HTML: stesso ordine e stessi blocchi del PDF. I titoli scendono di un livello (h2, h3)
   perché nella pagina l'h1 è "Anteprima" ---------- */
function html(m,doc){
  doc=doc||document;
  const el=(tag,cls)=>{const e=doc.createElement(tag);if(cls)e.className=cls;return e};
  const riempi=(e,pz)=>{for(const p of pz){if(p.a){e.appendChild(el('br'));continue}
    if(p.b){const s=el('strong');s.textContent=p.x;e.appendChild(s)}else e.appendChild(doc.createTextNode(p.x))}return e};
  const art=el('article','ag-foglio');art.setAttribute('lang','it');
  const logo=el('p','ag-foglio-logo');logo.setAttribute('aria-hidden','true');logo.textContent='Lucciola';art.appendChild(logo);
  let id=0;
  for(const b of m.blocchi){
    if(b.t==='h1'){const h=riempi(el('h2'),b.x);h.id='agFoglioTitolo';art.appendChild(h);art.setAttribute('aria-labelledby',h.id)}
    else if(b.t==='h2')art.appendChild(riempi(el('h3'),b.x));
    else if(b.t==='p')art.appendChild(riempi(el('p',b.cl?'ag-foglio-'+b.cl:null),b.x));
    else if(b.t==='ul'){const ul=el('ul');b.voci.forEach(v=>ul.appendChild(riempi(el('li'),v)));art.appendChild(ul)}
    else if(b.t==='linea'){const hr=el('hr');art.appendChild(hr)}
    else if(b.t==='tabella'){
      const box=el('div','ag-foglio-tabella'),tb=el('table'),th=el('thead'),tr=el('tr');tb.id='agTab'+(++id);
      /* il riquadro scorre se la tabella è larga: si raggiunge con Tab e ha un nome (LUC-173) */
      box.setAttribute('role','region');box.tabIndex=0;box.setAttribute('aria-label',b.nome);
      b.testa.forEach(x=>{const c=el('th');c.scope='col';c.textContent=x;tr.appendChild(c)});th.appendChild(tr);tb.appendChild(th);
      const tbody=el('tbody');
      for(const r of b.righe){const riga=el('tr'),h=el('th');h.scope='row';h.textContent=r.th;riga.appendChild(h);
        for(const c of r.celle){const td=el('td');
          if(c.alt){const v=el('span');v.setAttribute('aria-hidden','true');v.textContent=c.x;const a=el('span','sr-only');a.textContent=c.alt;td.append(v,a)}
          else td.textContent=c.x;
          riga.appendChild(td)}
        tbody.appendChild(riga)}
      tb.appendChild(tbody);box.appendChild(tb);art.appendChild(box);
    }
  }
  return art;
}

/* ---------- PDF (A4, LUC-162 §3) ---------- */
const MM=72/25.4,NAVY='#1C2340',GRIGIO='#545C74',GIALLO='#FFC83D';
const PAG={w:595.28,h:841.89,su:20*MM,giu:18*MM,lato:22*MM};
const TESTO={size:12,lineGap:4,characterSpacing:.24};   // 12 pt, interlinea circa 1.5, +0.02em

/* note su molte righe: se il foglio supera 2 pagine, le note si stringono un passo alla volta, prima il carattere
   e poi gli a capo (le righe unite con " / "). Le parole del genitore restano tutte, mai corrette (D1, LUC-180).
   Il segno di elenco ("- ", "1. ") resta attaccato alla parola dopo e la "/" a quella prima: mai "appunti / -" a fine riga.
   Ultimo passo, solo per testi insoliti (parole lunghe mezza riga, tante righe di una lettera): le righe si riempiono
   fino in fondo e si uniscono con "/" senza spazi. Così le note non sono mai più larghe di 500 lettere larghe (Œ, W),
   che stanno sempre nello spazio che resta */
const unisci=(s,tra='\u00a0/ ')=>s.split('\n').map(r=>r.trim().replace(/^([-–—•*]|\d+[.)]) +/,'$1\u00a0')).filter(Boolean).join(tra);
const unite=(b,stretto,tra)=>({...b,x:[{x:unisci(b.x[0].x,tra)}],stretto,unite:true});
const FORME_NOTE=[null,b=>({...b,stretto:1}),b=>unite(b),b=>unite(b,1),b=>unite(b,2),b=>({...unite(b,2,'/'),pieno:true})];

/* PDFDocument: il costruttore di PDFKit; font: {normale, grassetto} come Uint8Array (Lexend 400 e 700); t: i testi.
   Restituisce anche il modello disegnato davvero: l'anteprima mostra le note come nel PDF */
async function pdf(m,dip){
  const i=m.blocchi.findIndex(b=>b.cl==='note');
  let fatto;
  for(const forma of i<0?[null]:FORME_NOTE){
    const m2=!forma?m:{...m,blocchi:m.blocchi.map((b,j)=>j===i?forma(b):b)};
    fatto={...await disegna(m2,dip),modello:m2};
    if(fatto.pagine<=2)break;
  }
  return fatto;
}
function disegna(m,{PDFDocument,font,t}){
  return new Promise((ok,ko)=>{
    const doc=new PDFDocument({size:'A4',pdfVersion:'1.7',subset:'PDF/UA',tagged:true,lang:m.lingua,displayTitle:true,bufferPages:true,
      margins:{top:PAG.su,bottom:PAG.giu,left:PAG.lato,right:PAG.lato},
      /* nessuna ora nei metadati: la data di creazione è il giorno, a mezzogiorno */
      info:{Title:m.titoloDoc,Creator:'Lucciola',CreationDate:new Date(m.oggi+'T12:00:00Z'),ModDate:new Date(m.oggi+'T12:00:00Z')}});
    const parti=[];doc.on('data',x=>parti.push(x));doc.on('error',ko);
    doc.on('end',()=>{const n=parti.reduce((t,x)=>t+x.length,0),u=new Uint8Array(n);let o=0;for(const x of parti){u.set(x,o);o+=x.length}
      ok({byte:u,pagine});});
    doc.registerFont('L',font.normale);doc.registerFont('LB',font.grassetto);
    const W=PAG.w-2*PAG.lato,X=PAG.lato,maxY=()=>PAG.h-PAG.giu;
    const resta=()=>maxY()-doc.y;
    /* righe delle note unite: a capo solo agli spazi normali (lo spazio che non va a capo tiene unite le parole),
       o dove serve se pieno. Ogni riga sta nella larghezza e si scrive senza che PDFKit vada a capo da solo:
       lui andrebbe a capo anche dopo "-" e "/" (LUC-180) */
    const aCapo=(s,w,o,pieno)=>{
      doc.font('L').fontSize(o.size);const sta=r=>doc.widthOfString(r,{characterSpacing:o.characterSpacing})<=w-1;
      const righe=[];let r='';
      for(const p of pieno?[...s]:s.split(' ')){
        const prova=pieno||!r?r+p:r+' '+p;
        if(r&&!sta(prova)){righe.push(r);r=pieno?p.replace(/^[ \u00a0]$/,''):p}else r=prova;
      }
      return [...righe,r];
    };
    const altezza=(pz,w,o)=>{doc.font(o.grassetto?'LB':'L').fontSize(o.size);return doc.heightOfString(pz.map(p=>p.a?'\n':p.x).join(''),{width:w,...o})};
    /* scrive pezzi con grassetto dentro lo stesso paragrafo */
    const scrivi=(pz,x,w,o)=>{
      const righe=[[]];for(const p of pz){if(p.a)righe.push([]);else righe[righe.length-1].push(p)}
      righe.forEach((r,ri)=>{r.forEach((p,i)=>{doc.font(p.b||o.grassetto?'LB':'L').fontSize(o.size).fillColor(o.colore||NAVY);
        doc.text(p.x,i===0?x:undefined,i===0?doc.y:undefined,{...o,width:w,continued:i<r.length-1})});
        if(ri<righe.length-1)doc.moveDown(0)});
    };
    const radice=doc.struct('Document');doc.addStructure(radice);

    m.blocchi.forEach((b,i)=>{
      const dopo=m.blocchi[i+1];
      if(b.t==='h1'){
        doc.y=Math.max(doc.y,PAG.su+6);
        /* il titolo sta in 2 righe: con un nome di lettere molto larghe il carattere scende, mai sotto 14 pt (LUC-180) */
        const due=s=>altezza([{x:'A\nA'}],W,{size:s,lineGap:4,grassetto:true});
        const size=[20,18,16,14].find(s=>altezza(b.x,W,{size:s,lineGap:4,characterSpacing:.2,grassetto:true})<=due(s))||14;
        radice.add(doc.struct('H1',()=>scrivi(b.x,X,W,{size,lineGap:4,characterSpacing:.2,grassetto:true})));
        doc.moveDown(.4);
      }else if(b.t==='h2'){
        /* un titolo non resta mai da solo in fondo alla pagina: almeno 3 righe dopo, o tutta la tabella che segue */
        const poi=dopo&&dopo.t==='tabella'?misuraTabella(dopo).tutta+8:3*20;
        if(resta()<16+altezza(b.x,W,{size:14,grassetto:true})+poi)doc.addPage();else doc.y+=9;
        radice.add(doc.struct('H2',()=>scrivi(b.x,X,W,{size:14,lineGap:3,characterSpacing:.2,grassetto:true})));
        doc.y+=4;
      }else if(b.t==='p'){
        const o=b.cl==='meta'?{...TESTO,size:11,colore:GRIGIO,lineGap:3}:b.cl==='nota'||b.cl==='firma'?{...TESTO,size:10.5,colore:GRIGIO,lineGap:4}
          :b.stretto===1?{...TESTO,size:10.5,lineGap:2.5,characterSpacing:.21}:b.stretto===2?{...TESTO,size:10,lineGap:1,characterSpacing:.2}:TESTO;
        if(b.unite){
          const righe=aCapo(b.x[0].x,W,o,b.pieno),hr=doc.currentLineHeight(true)+o.lineGap,h=righe.length*hr;
          if(h<110&&resta()<h)doc.addPage();
          radice.add(doc.struct('P',()=>{doc.font('L').fontSize(o.size).fillColor(NAVY);
            for(const r of righe){if(resta()<hr)doc.addPage();doc.text(r,X,doc.y,{...o,width:W,lineBreak:false})}}));
          doc.y+=5;return;
        }
        /* i paragrafi brevi non si spezzano tra due pagine */
        const h=altezza(b.x,W,o);if(h<110&&resta()<h)doc.addPage();
        if(b.cl==='apertura'){
          /* barra gialla decorativa a sinistra dell'apertura (artefatto) */
          if(resta()<h+8)doc.addPage();
          doc.y+=6;const y0=doc.y;
          doc.markContent('Artifact',{type:'Layout'});doc.rect(X,y0-2,3*MM,h+4).fill(GIALLO);doc.endMarkedContent();
          radice.add(doc.struct('P',()=>scrivi(b.x,X+6*MM,W-6*MM,o)));
        }else radice.add(doc.struct('P',()=>scrivi(b.x,X,W,o)));
        doc.y+=b.cl==='meta'?1:5;
      }else if(b.t==='ul'){
        const L=doc.struct('L');radice.add(L);
        for(const v of b.voci){
          const h=altezza(v,W-16,TESTO);if(resta()<h)doc.addPage();
          const y0=doc.y;
          L.add(doc.struct('LI',[doc.struct('Lbl',()=>{doc.font('L').fontSize(12).fillColor(NAVY).text('•',X,y0,{width:12,lineBreak:false})}),
            doc.struct('LBody',()=>{doc.y=y0;scrivi(v,X+16,W-16,TESTO)})]));
          doc.x=X;doc.y+=3;
        }
        L.end();doc.y+=2;
      }else if(b.t==='linea'){
        /* la chiusura resta tutta insieme */
        const fine=m.blocchi.slice(i+1).reduce((h,x)=>h+altezza(x.x,W,x.cl==='firma'?{...TESTO,size:10.5}:TESTO)+5,20);
        if(resta()<fine)doc.addPage();
        doc.y+=8;doc.markContent('Artifact',{type:'Layout'});doc.moveTo(X,doc.y).lineTo(X+W,doc.y).lineWidth(.5).strokeColor(NAVY).stroke();doc.endMarkedContent();doc.y+=10;
      }else if(b.t==='tabella')tabella(b);
    });
    radice.end();

    /* tabella vera: TH di colonna nella prima riga, TH di riga nella colonna "Attività", righe mai spezzate */
    /* misure della tabella: prima colonna larga per il nome, "In tutto" solo nell'ultima */
    function misuraTabella(b){
      const o={size:10.5,lineGap:1.5,characterSpacing:.1},pad=3;   // 3 pt: la seconda tabella delle 8 settimane sta nella prima pagina (LUC-176)
      const largo=(xs,bold)=>{doc.font(bold?'LB':'L').fontSize(o.size);return Math.ceil(Math.max(...xs.map(x=>doc.widthOfString(x,o))))+2*pad+1};
      /* prima colonna larga quanto il nome più lungo, così ogni attività sta su una riga (massimo 200 pt);
         "In tutto" larga quanto serve; le settimane si dividono il resto */
      const nc=b.testa.length,sett=nc-1-(b.ultima?1:0);
      const prima=Math.min(200,Math.max(140,largo(b.righe.map(r=>r.th),true)));
      const larga=b.ultima?Math.max(largo(b.righe.map(r=>r.celle[r.celle.length-1].x)),largo([b.testa[nc-1]],true)):0;
      const w=[prima,...Array(sett).fill((W-prima-larga)/sett),...(b.ultima?[larga]:[])];
      const alt=(cells,bold)=>Math.max(...cells.map((x,i)=>{doc.font(bold&&i===0||bold==='tutte'?'LB':'L').fontSize(o.size);return doc.heightOfString(x,{width:w[i]-2*pad,...o})}))+2*pad;
      const hTesta=alt(b.testa,'tutte'),hRighe=b.righe.map(r=>alt([r.th,...r.celle.map(c=>c.x)],true));
      return {w,o,pad,hTesta,hRighe,tutta:hTesta+hRighe.reduce((a,x)=>a+x,0)};
    }
    function tabella(b){
      const {w,o,pad,hTesta,hRighe,tutta}=misuraTabella(b);
      /* la tabella non si spezza: si conta anche lo spazio di 4 pt sopra, se no l'ultima riga finisce da sola nella pagina dopo (LUC-176) */
      if(resta()<tutta+4&&tutta+4<maxY()-PAG.su)doc.addPage();
      doc.y+=4;
      const T=doc.struct('Table');radice.add(T);
      const riga=(celle,h,tipo)=>{
        if(resta()<h)doc.addPage();
        const y=doc.y,TR=doc.struct('TR');T.add(TR);let x=X;
        celle.forEach((c,i)=>{
          const th=tipo==='testa'||i===0,cx=x;
          doc.markContent('Artifact',{type:'Layout'});doc.rect(cx,y,w[i],h).lineWidth(.5).strokeColor(NAVY).stroke();doc.endMarkedContent();
          const op=th?{scope:tipo==='testa'?'Column':'Row'}:c.alt?{actual:c.alt}:{};
          TR.add(doc.struct(th?'TH':'TD',op,()=>{doc.font(th?'LB':'L').fontSize(o.size).fillColor(NAVY).text(c.x,cx+pad,y+pad,{...o,width:w[i]-2*pad})}));
          x+=w[i];
        });
        TR.end();doc.x=X;doc.y=y+h;
      };
      riga(b.testa.map(x=>({x})),hTesta,'testa');
      b.righe.forEach((r,i)=>riga([{x:r.th},...r.celle],hRighe[i]));
      /* tra le due tabelle delle 8 settimane basta poco spazio: la seconda ha la sua riga di intestazione (LUC-176) */
      T.end();doc.y+=b.ultima?10:2;
    }

    /* logo in alto e numeri di pagina in basso: artefatti, il lettore di schermo non li legge */
    const {start,count}=doc.bufferedPageRange(),pagine=count;
    for(let i=start;i<start+count;i++){
      doc.switchToPage(i);const giu=doc.page.margins.bottom;doc.page.margins.bottom=0;
      doc.markContent('Artifact',{type:'Pagination'});
      doc.rect(X,9*MM,3*MM,3*MM).fill(GIALLO);
      doc.font('LB').fontSize(10).fillColor(NAVY).text('Lucciola',X+5*MM,9*MM-1.5,{lineBreak:false});
      doc.font('L').fontSize(10).fillColor(GRIGIO).text(t('genitori.app.report.pagina',{n:i-start+1,tot:count}),X,PAG.h-12*MM,{width:W,align:'right',lineBreak:false});
      doc.endMarkedContent();doc.page.margins.bottom=giu;
    }
    doc.end();
  });
}
return {periodo,giorniDel,riassumi,piuSpesso,modello,html,pdf,testoDi,etichettaSettimana,pulisci,NOTE_MAX,NOME_MAX};
});
