/* Collegamento app del bambino → app dei grandi (G5, docs/roadmap-v1.md §0.1; schema tecnico di Luca in LUC-110).
   Codice in comune tra app del bambino, Android (Capacitor) e app genitori: solo Web Crypto, nessuna libreria esterna.
   - ECDH P-256 per lo scambio, HKDF-SHA-256 per la chiave, AES-256-GCM per i pacchetti (niente X25519: manca su iOS 16).
   - QR: "LU1.<pid>.<S>.<impronta>" in base64url. pid = 16 byte casuali, S = segreto di 128 bit, impronta = SHA-256 della chiave pubblica del bambino (16 byte).
   - Codice breve di riserva: 10 caratteri senza 0/O/1/I/L. Non porta l'impronta: alla fine i due telefoni mostrano 3 figure da confrontare.
   - Le chiavi private e la chiave AES sono non esportabili (extractable:false) e stanno in IndexedDB ("lu-legame").
   - Una sola strada per il riepilogo: serializza() (lista chiusa di §0.1.2, ordine fisso) → riempi() (1 KB) → cifra().
   Rotte del server: docs/piazza-api.md (piazza/src/legame.js, Luca). Si carica anche in Node (test): definisce globalThis.LuLegame. */
(function(g){
  const C=g.crypto,S=C.subtle,enc=new TextEncoder(),dec=new TextDecoder();
  const VERSIONE='LU1';
  /* codici fissi delle attività (§0.1.2). Respira con Lu e la chat non ci sono di proposito (§0.1.3) */
  /* LUC-236 (F): codici della fase 1 in un solo commit, strumenti (docs/spec-strumenti-v2.md §3) e giochi (docs/spec-giochi-v2.md §0.2).
     Si aggiungono sempre in fondo: l'ordine fissa l'ordine nel pacchetto. tool:font resta per i giorni già salvati (Lettere comode ora è nel pulsante Aa) */
  const CODICI=['game:bdpq','game:syl','game:ten','tool:read','tool:ruler','tool:pita','tool:font','tool:lista',
    'tool:foto','tool:calc','tool:linea','tool:alfa','tool:colonna','tool:timer','tool:misure','tool:problema',
    'game:parola','game:suono','game:linea','game:trucchi'];
  const ALFABETO='23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  /* figure per il controllo del codice breve: codici fissi, i nomi stanno nei testi (figura.<codice>) */
  const FIGURE=['luna','foglia','stella','sole','fiore','pesce','gatto','mela','nuvola','casa','albero','barca','cuore','palla','chiave','farfalla'];
  /* segno mostrato accanto al nome: uguale sui due telefoni. Il cuore è giallo, mai rosso */
  const FIGURE_SEGNO={luna:'🌙',foglia:'🍃',stella:'⭐',sole:'☀️',fiore:'🌸',pesce:'🐟',gatto:'🐱',mela:'🍎',nuvola:'☁️',casa:'🏠',albero:'🌳',barca:'⛵',cuore:'💛',palla:'⚽',chiave:'🔑',farfalla:'🦋'};
  const DIM_PACCHETTO=1024,TAG=16,DIM_CHIARO=DIM_PACCHETTO-TAG;

  const b64u=b=>{let s='';new Uint8Array(b).forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const deb64u=s=>{const t=atob(s.replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(t,c=>c.charCodeAt(0))};
  const casuali=n=>C.getRandomValues(new Uint8Array(n));
  const unisci=(...a)=>{const r=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let o=0;a.forEach(x=>{r.set(x,o);o+=x.length});return r};
  const sha=async b=>new Uint8Array(await S.digest('SHA-256',b));

  function codiceBreve(){let s='';while(s.length<10){for(const b of casuali(16))if(b<248&&s.length<10)s+=ALFABETO[b%31]}return s}
  const normalizzaCodice=s=>String(s||'').toUpperCase().replace(/[^0-9A-Z]/g,'');
  const codiceValido=s=>s.length===10&&[...s].every(c=>ALFABETO.includes(c));

  async function nuovaCoppia(){return S.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits'])}
  async function pubblica(k){return new Uint8Array(await S.exportKey('raw',k))}
  async function impronta(pubRaw){return (await sha(pubRaw)).slice(0,16)}

  function qr(pid,segreto,impr){return [VERSIONE,b64u(pid),b64u(segreto),b64u(impr)].join('.')}
  function leggiQR(s){const p=String(s).split('.');if(p.length!==4||p[0]!==VERSIONE)return null;
    try{const r={pid:deb64u(p[1]),segreto:deb64u(p[2]),impronta:deb64u(p[3])};return r.pid.length===16&&r.segreto.length===16&&r.impronta.length===16?r:null}catch(e){return null}}

  /* segreto usato al posto di S quando si abbina con il codice breve; il server riceve solo hashCodice() */
  const segretoDaCodice=codice=>sha(enc.encode('lucciola-codice-v1|'+codice)).then(h=>h.slice(0,16));
  const hashCodice=codice=>sha(enc.encode('lucciola-server-v1|'+codice)).then(b64u);

  /* prova del genitore: HMAC-SHA-256 con il segreto, su pid e chiave pubblica del genitore. Il server non può falsificarla */
  async function prova(segreto,pid,pubGen){const k=await S.importKey('raw',segreto,{name:'HMAC',hash:'SHA-256'},false,['sign']);
    return new Uint8Array(await S.sign('HMAC',k,unisci(enc.encode('lucciola-legame-v1|'),pid,pubGen)))}
  async function provaOk(segreto,pid,pubGen,p){const k=await S.importKey('raw',segreto,{name:'HMAC',hash:'SHA-256'},false,['verify']);
    return S.verify('HMAC',k,p,unisci(enc.encode('lucciola-legame-v1|'),pid,pubGen))}

  /* chiave finale = HKDF(ECDH, sale = segreto, info = pid). Restituisce anche le 3 figure, uguali sui due telefoni */
  async function chiave(privata,pubAltro,segreto,pid){
    const altro=await S.importKey('raw',pubAltro,{name:'ECDH',namedCurve:'P-256'},false,[]);
    const bits=new Uint8Array(await S.deriveBits({name:'ECDH',public:altro},privata,256));
    const base=await S.importKey('raw',bits,'HKDF',false,['deriveKey']);
    const k=await S.deriveKey({name:'HKDF',hash:'SHA-256',salt:segreto,info:unisci(enc.encode('lucciola-riepilogo-v1|'),pid)},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const h=await sha(unisci(enc.encode('lucciola-figure-v1|'),bits,pid));bits.fill(0);
    return {chiave:k,figure:[h[0]%16,h[1]%16,h[2]%16].map(i=>FIGURE[i])}}

  /* lista chiusa (§0.1.2): data senza ora, codici fissi, minuti multipli di 5 tra 5 e 240, completate, lucciole. Niente altro */
  const dataOk=d=>/^\d{4}-\d{2}-\d{2}$/.test(d);
  function serializza(giorno){
    if(!giorno||!dataOk(giorno.data)||!Array.isArray(giorno.attivita)||!giorno.attivita.length)throw new Error('riepilogo non valido');
    const visti=new Set();
    const att=giorno.attivita.map(a=>{const x={c:a.c,min:a.min,fatte:a.fatte,lucciole:a.lucciole};
      if(!CODICI.includes(x.c)||visti.has(x.c))throw new Error('codice non ammesso: '+x.c);visti.add(x.c);
      if(!Number.isInteger(x.min)||x.min%5||x.min<5||x.min>240)throw new Error('minuti non ammessi');
      for(const k of ['fatte','lucciole'])if(!Number.isInteger(x[k])||x[k]<0||x[k]>99)throw new Error(k+' non ammesso');
      if(x.c.startsWith('tool:')&&x.lucciole)throw new Error('le lucciole vengono solo dai giochi');
      return x}).sort((a,b)=>CODICI.indexOf(a.c)-CODICI.indexOf(b.c));
    return JSON.stringify({v:1,data:giorno.data,attivita:att})}
  function leggiRiepilogo(testo){const o=JSON.parse(testo);const s=serializza(o);if(s!==testo.trimEnd())throw new Error('riepilogo fuori schema');return o}
  /* tutti i pacchetti lunghi uguali (1 KB cifrato): la dimensione non racconta quante attività ci sono */
  function riempi(testo){const b=enc.encode(testo);if(b.length>DIM_CHIARO)throw new Error('riepilogo troppo lungo');const r=new Uint8Array(DIM_CHIARO).fill(0x20);r.set(b);return r}
  async function cifra(k,chiaro,pid){const iv=casuali(12);
    const ct=new Uint8Array(await S.encrypt({name:'AES-GCM',iv,additionalData:pid},k,chiaro));return b64u(unisci(iv,ct))}
  async function decifra(k,pacchetto,pid){const b=deb64u(pacchetto);
    return dec.decode(await S.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:pid},k,b.slice(12)))}

  /* IndexedDB: chiavi non esportabili e stato del collegamento. Nome con prefisso lu- (G5) */
  const DB='lu-legame';
  function db(){return new Promise((ok,ko)=>{const r=g.indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('dati');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})}
  async function op(modo,fn){const d=await db();return new Promise((ok,ko)=>{const tx=d.transaction('dati',modo),r=fn(tx.objectStore('dati'));
    tx.oncomplete=()=>{d.close();ok(r&&r.result)};tx.onerror=()=>{d.close();ko(tx.error)}})}
  const salva=(k,v)=>op('readwrite',s=>s.put(v,k));
  const leggi=k=>op('readonly',s=>s.get(k));
  const cancella=k=>op('readwrite',s=>s.delete(k));
  /* solo le chiavi indicate: sulla stessa origine possono esserci anche quelle dell'app genitori (prefisso "genitore:") */
  const cancellaChiavi=ks=>op('readwrite',s=>{ks.forEach(k=>s.delete(k))});

  g.LuLegame={VERSIONE,CODICI,FIGURE,FIGURE_SEGNO,DIM_PACCHETTO,b64u,deb64u,casuali,codiceBreve,normalizzaCodice,codiceValido,
    nuovaCoppia,pubblica,impronta,qr,leggiQR,segretoDaCodice,hashCodice,prova,provaOk,chiave,
    serializza,leggiRiepilogo,riempi,cifra,decifra,salva,leggi,cancella,cancellaChiavi};
})(typeof window!=='undefined'?window:globalThis);
