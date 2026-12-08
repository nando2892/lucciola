/* Motore comune dei giochi v2 (spec-giochi-v2 §0, LUC-237): solo regole, senza DOM e senza frasi, così lo prova
   tools/prova-motore.mjs. Lo usano Completa la parola, Salta sulla linea, Calcolo con i trucchi e Pesca il suono.
   - partita breve: 5/6/8 prove per fascia (§0.1); una famiglia o un livello per partita;
   - aiuti a 3 scalini (§0.4): lo scalino 3 chiude la prova, che non conta come errore per nessuno;
   - G1 di Elena: 3 prove di fila chiuse con lo scalino 3 → Lu propone pausa o cambio gioco, una volta sola per partita;
   - sfida (§0.6): dopo 2 partite di fila con al massimo una prova non giusta da sola, Lu propone il livello dopo; non si scende mai da soli;
     i livelli delle fasce prima sono "Ripasso" e li sceglie il bambino; quelli delle fasce dopo non esistono (nascosti = assenti);
   - tema (§1.7, fase 2): cambia solo quali item si pescano (per famiglia o per id), mai gli item;
   - si salva solo sul dispositivo (lu-giochi2: livello e serie per gioco e fascia). Nel riepilogo dei grandi va solo "ha giocato" (§0.8) */
(function(g){
const PROVE={a:5,b:6,c:8},FASCE=['a','b','c'];
const mescola=(a,r=Math.random)=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};

/* livelli di un gioco: {a:[...],b:[...],c:[...]}. Per la fascia f: quelli della fascia (in ordine) e il Ripasso (fasce prima, senza doppioni) */
function livelliDi(def,f){const i=FASCE.indexOf(f),propri=def[f]||[];
  const ripasso=[];for(const x of FASCE.slice(0,i))for(const l of def[x]||[])if(!propri.includes(l)&&!ripasso.includes(l))ripasso.push(l);
  return{propri,ripasso}}

/* sceglie n item: circa 1 su 3 con la risposta "semplice" se il gioco lo chiede (§1.4), senza ripetere quelli dell'ultima partita
   se ce ne sono abbastanza; se gli item sono meno di n si ripetono, mai due uguali di fila */
function scegli(items,n,{semplice,ultimi=[],r=Math.random}={}){if(!items.length)return[];
  const nuovi=items.filter(x=>!ultimi.includes(x.id)),base=nuovi.length>=n?nuovi:items;
  let out;
  if(semplice){const s=mescola(base.filter(semplice),r),c=mescola(base.filter(x=>!semplice(x)),r);
    let ns=Math.min(s.length,Math.round(n/3));if(c.length<n-ns)ns=Math.min(s.length,n-c.length);
    out=s.slice(0,ns).concat(c.slice(0,n-ns))}
  else out=mescola(base,r).slice(0,n);
  while(out.length<n)out=out.concat(mescola(items,r)).slice(0,n);
  out=mescola(out,r);for(let i=1;i<out.length;i++)if(out[i].id===out[i-1].id){const j=out.findIndex((x,k)=>k>i&&x.id!==out[i].id&&x.id!==out[i-1].id);if(j>0)[out[i],out[j]]=[out[j],out[i]]}
  return out}

function crea(store){
  const leggi=()=>store.get('giochi2',{}),scrivi=s=>store.set('giochi2',s);
  const chiave=(id,f)=>id+'-'+f;
  /* livello proposto (indice nei livelli propri della fascia); il Ripasso non lo cambia */
  function livello(id,def,f){const s=leggi()[chiave(id,f)]||{},l=def[f]||[];return l[Math.min(s.liv||0,Math.max(0,l.length-1))]}
  function sali(id,def,f){const s=leggi(),k=chiave(id,f),x=s[k]||{},l=def[f]||[];x.liv=Math.min((x.liv||0)+1,l.length-1);x.serie=0;s[k]=x;scrivi(s)}
  function noSfida(id,f){const s=leggi(),k=chiave(id,f);if(s[k]){s[k].serie=0;scrivi(s)}}

  /* una partita. opt: {id, fascia, def (livelli per fascia), livello (scelto dal bambino), fisso (dal grande), items, semplice, scegli, tema, r} */
  function partita(opt){const f=opt.fascia,tot=PROVE[f]||6,def=opt.def||{},{propri,ripasso}=livelliDi(def,f);
    const fisso=opt.fisso||null; /* famiglia fissata dal grande in "Per i grandi" (§1.3) */
    let liv=opt.livello||fisso||livello(opt.id,def,f);
    if(!propri.includes(liv)&&!ripasso.includes(liv))liv=propri[0];
    const inRipasso=ripasso.includes(liv);
    /* items: lista, oppure funzione livello → lista (ogni gioco sa come sono divisi i suoi item) */
    let lista=typeof opt.items==='function'?opt.items(liv):(opt.items||[]);
    if(opt.tema&&opt.tema.items)lista=lista.filter(opt.tema.items);
    const s=leggi(),k=chiave(opt.id,f),ultimi=(s[k]&&s[k].ultimi&&s[k].ultimi[liv])||[];
    /* un gioco può scegliere da sé (Salta sulla linea: mai due numeri vicini di fila, mai lo stesso numero due volte) */
    const prove=(opt.scegli||scegli)(lista,tot,{semplice:opt.semplice,ultimi,r:opt.r});
    const P={id:opt.id,fascia:f,livello:liv,ripasso:inRipasso,tot,prove,n:-1,giuste:0,scalino:0,difila3:0,proposta:false,proponi:false,finita:false,tema:opt.tema||null};
    /* passa alla prova dopo; restituisce l'item o null a fine partita */
    P.prossima=()=>{if(P.n>=0&&!P.chiusa)throw new Error('prova non chiusa');
      P.n++;P.scalino=0;P.chiusa=false;
      /* G1: la proposta arriva prima della prova dopo, una volta sola */
      P.proponi=!P.proposta&&P.difila3>=3&&P.n<P.tot;if(P.proponi)P.proposta=true;
      if(P.n>=P.tot){P.finita=true;return null}return P.prove[P.n]};
    P.item=()=>P.prove[P.n];
    /* risposta giusta del bambino (anche dopo lo scalino 1 o 2: conta come giusta) */
    P.giusta=()=>{if(P.chiusa)return;P.chiusa=true;P.giuste++;P.difila3=0;P.ultima='giusta'};
    /* risposta non giusta: sale di uno scalino (1, 2, 3). Allo scalino 3 Lu fa la mossa e la prova si chiude */
    P.sbaglio=()=>{if(P.chiusa)return P.scalino;P.scalino=Math.min(3,P.scalino+1);if(P.scalino===3){P.chiusa=true;P.difila3++;P.ultima='aiuto3'}return P.scalino};
    /* fine partita: aggiorna la serie (solo sui livelli propri, non in Ripasso) e dice se proporre la sfida */
    P.chiudi=()=>{const s=leggi(),x=s[k]||{};x.ultimi={...(x.ultimi||{}),[liv]:P.prove.map(i=>i.id)};
      let sfida=false;
      if(!inRipasso&&!fisso&&!(P.tema&&P.tema.items)){const bravo=P.giuste>=P.tot-1;x.serie=bravo?(x.serie||0)+1:0;
        const i=propri.indexOf(liv);sfida=x.serie>=2&&i>=0&&i<propri.length-1&&liv===livello(opt.id,def,f)}
      s[k]=x;scrivi(s);return{sfida,ultima:P.ultima}};
    P.sfidaSi=()=>sali(opt.id,def,f);P.sfidaNo=()=>noSfida(opt.id,f);
    return P}
  return{partita,livello,livelliDi}}

const api={PROVE,FASCE,mescola,scegli,livelliDi,crea};
g.LuMotore=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
