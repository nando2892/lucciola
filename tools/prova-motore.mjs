/* Prova del motore dei giochi v2 (js/giochi/motore.js, LUC-237): regole di spec-giochi-v2 §0 e G1 di Elena.
   Uso: node tools/prova-motore.mjs */
import {createRequire} from 'node:module';
const M=createRequire(import.meta.url)('../js/giochi/motore.js');
const ok=[],ko=[];const check=(c,m)=>(c?ok:ko).push(m);
const memoria=()=>{const m={};return{m,get:(k,d)=>k in m?JSON.parse(m[k]):d,set:(k,v)=>{m[k]=JSON.stringify(v)}}};
const DEF={a:['D1','D2'],b:['D2','S1','S2'],c:['D3','S3','H','AP','AC']};
const items=liv=>Array.from({length:12},(_,i)=>({id:liv+'-'+i,s:i%3===0}));

/* §0.1: 5/6/8 prove; una famiglia per partita */
for(const [f,n] of [['a',5],['b',6],['c',8]]){const st=memoria(),E=M.crea(st),P=E.partita({id:'parola',fascia:f,def:DEF,items});
  check(P.tot===n&&P.prove.length===n,`fascia ${f}: ${n} prove`);
  check(P.prove.every(x=>x.id.startsWith(DEF[f][0]+'-')),`fascia ${f}: tutte della famiglia ${DEF[f][0]}`)}
/* PA4: livelli propri e Ripasso; quelli delle fasce dopo non ci sono */
{const a=M.livelliDi(DEF,'a'),b=M.livelliDi(DEF,'b'),c=M.livelliDi(DEF,'c');
  check(a.ripasso.length===0&&a.propri.join()==='D1,D2','A: solo D1 e D2, nessun Ripasso');
  check(b.ripasso.join()==='D1','B: Ripasso D1 (D2 è già sua)');
  check(c.ripasso.join()==='D1,D2,S1,S2','C: Ripasso D1, D2, S1, S2');
  const st=memoria(),E=M.crea(st),P=E.partita({id:'parola',fascia:'a',def:DEF,items,livello:'H'});
  check(P.livello==='D1','A: una famiglia della C chiesta per sbaglio non si apre (resta D1)')}
/* PA3: circa 1 su 3 semplice */
{const st=memoria(),E=M.crea(st);let tot=0,s=0;for(let i=0;i<50;i++){const P=E.partita({id:'parola',fascia:'c',def:DEF,items,semplice:x=>x.s});tot+=P.tot;s+=P.prove.filter(x=>x.s).length}
  check(Math.abs(s/tot-1/3)<.06,`circa 1 su 3 semplice (${(s/tot).toFixed(2)})`)}
/* scalini: 1, 2, 3; lo scalino 3 chiude la prova e non conta come giusta */
{const st=memoria(),E=M.crea(st),P=E.partita({id:'linea',fascia:'a',def:{a:['1','2']},items});P.prossima();
  check(P.sbaglio()===1&&P.sbaglio()===2&&!P.chiusa,'scalini 1 e 2: la prova resta aperta');
  check(P.sbaglio()===3&&P.chiusa&&P.giuste===0,'scalino 3: la prova si chiude, non è giusta');
  check(P.sbaglio()===3,'dopo la chiusura un altro tocco non cambia niente');
  P.prossima();P.sbaglio();P.giusta();check(P.giuste===1,'giusta dopo lo scalino 1 conta come giusta');
  let err=null;P.prossima();try{P.prossima()}catch(e){err=e}check(err,'non si salta una prova aperta')}
/* G1: 3 prove di fila con lo scalino 3 → proposta una volta sola, prima della prova dopo */
{const st=memoria(),E=M.crea(st),P=E.partita({id:'trucchi',fascia:'c',def:{c:['x']},items});const pr=[];
  for(let i=0;i<8;i++){P.prossima();pr.push(P.proponi);P.sbaglio();P.sbaglio();P.sbaglio()}
  check(pr.join()==='false,false,false,true,false,false,false,false','G1: la proposta compare una volta, alla 4ª prova');
  const Q=E.partita({id:'trucchi',fascia:'c',def:{c:['x']},items});const q=[];
  for(const via of [3,3,0,3,3,0,3,3]){Q.prossima();q.push(Q.proponi);if(via)for(let i=0;i<3;i++)Q.sbaglio();else Q.giusta()}
  check(!q.includes(true),'G1: con una giusta in mezzo la fila riparte')}
/* §0.6: sfida dopo 2 partite di fila quasi tutte giuste; si propone, non si impone; mai giù da soli */
{const st=memoria(),E=M.crea(st);const gioca=(err,opt={})=>{const P=E.partita({id:'parola',fascia:'b',def:DEF,items,...opt});
    for(let i=0;i<P.tot;i++){P.prossima();if(i<err){P.sbaglio();P.sbaglio();P.sbaglio()}else P.giusta()}P.prossima();return[P,P.chiudi()]};
  check(!gioca(0)[1].sfida,'1ª partita perfetta: ancora niente sfida');
  let [P,r]=gioca(1);check(r.sfida&&P.livello==='D2','2ª di fila con 5 su 6: Lu propone la sfida');
  check(E.livello('parola',DEF,'b')==='D2','senza risposta il livello non cambia');
  P.sfidaSi();check(E.livello('parola',DEF,'b')==='S1','"Sì": si passa a S1');
  gioca(6);gioca(6);check(E.livello('parola',DEF,'b')==='S1','partite difficili: non si scende mai da soli');
  gioca(0,{livello:'D1'});[P,r]=gioca(0,{livello:'D1'});check(!r.sfida&&P.ripasso,'Ripasso: niente sfida, il livello non cambia');
  [P,r]=gioca(0,{fisso:'S2'});check(P.livello==='S2'&&!r.sfida,'famiglia fissata dal grande: si gioca quella, niente sfida');
  gioca(0);[P,r]=gioca(0);P.sfidaNo();[P,r]=gioca(0);check(!r.sfida,'"No": la serie riparte da zero')}
/* nessun dato oltre livello, serie e ultimi item (§0.8) */
{const st=memoria(),E=M.crea(st),P=E.partita({id:'suono',fascia:'a',def:{a:['A1']},items});for(let i=0;i<5;i++){P.prossima();P.giusta()}P.prossima();P.chiudi();
  const s=JSON.parse(st.m['giochi2']);check(Object.keys(st.m).join()==='giochi2'&&Object.keys(s['suono-a']).sort().join()==='serie,ultimi','si salva solo livello, serie e ultimi item');}
/* tema (§1.7, PA7): cambia solo la scelta degli item */
{const st=memoria(),E=M.crea(st),P=E.partita({id:'parola',fascia:'a',def:DEF,items,tema:{nome:'giornale',items:x=>x.s}});
  check(P.prove.every(x=>x.s)&&P.tema.nome==='giornale','tema: si pescano solo gli item scelti dal tema, uguali a quelli approvati')}
/* niente ripetizioni dall'ultima partita, se ci sono abbastanza item */
{const st=memoria(),E=M.crea(st),P=E.partita({id:'parola',fascia:'a',def:DEF,items});for(let i=0;i<5;i++){P.prossima();P.giusta()}P.prossima();P.chiudi();
  const Q=E.partita({id:'parola',fascia:'a',def:DEF,items});check(!Q.prove.some(x=>P.prove.find(y=>y.id===x.id)),'la partita dopo usa item nuovi')}
/* pochi item: si ripetono, mai due uguali di fila */
{const pochi=()=>[{id:'x'},{id:'y'}];const st=memoria(),E=M.crea(st);let bene=true;
  for(let i=0;i<30;i++){const P=E.partita({id:'p',fascia:'c',def:{c:['l']},items:pochi});if(P.prove.length!==8||P.prove.some((x,j)=>j&&x.id===P.prove[j-1].id))bene=false}
  check(bene,'2 item per 8 prove: 8 prove, mai due uguali di fila')}
console.log(`${ok.length} ok, ${ko.length} ko`);for(const m of ko)console.log('KO',m);process.exit(ko.length?1:0);
