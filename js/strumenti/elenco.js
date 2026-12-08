/* Elenco unico degli strumenti (LUC-236, voce D; docs/spec-strumenti-v2.md §1.2 R10, §2, §3).
   Una sola tabella guida la pagina Strumenti, "I miei strumenti", la sezione Strumenti di "Per i grandi" e il codice del riepilogo.
   Niente DOM qui: si carica anche in Node (tools/prova-strumenti.mjs) e definisce globalThis.LuStrumenti.
   Fasce: 's' = si vede all'inizio · 'a' = spento all'inizio, l'adulto lo accende · 'm' = mai (solo le formule in fascia A).
   icona = simbolo #ico-<icona> di Sofia (tools/icone-app.mjs). Uno strumento può avere più interruttori (Misure e formule): la tessera si vede se almeno uno è acceso.
   Si vedono solo gli strumenti già costruiti: chi costruisce uno strumento lo registra con LuStrumenti.registra() (js/strumenti/<id>.js)
   o con la sua schermata in app.html (data-tool="<id>"). Uno strumento non costruito non compare da nessuna parte (R2). */
(function(g){
  const GRUPPI=['leggere','scrivere','contare','organizzarmi'];
  const S={a:'s',b:'s',c:'s'},A={a:'a',b:'s',c:'s'};
  /* ordine fisso della pagina (R10): non cambia con l'uso */
  const ELENCO=[
    {id:'read',icona:'leggi',gruppo:'leggere',codice:'tool:read',interruttori:{read:S}},
    {id:'foto',icona:'foto',gruppo:'leggere',codice:'tool:foto',interruttori:{foto:S}},
    {id:'ruler',icona:'righello',gruppo:'leggere',codice:'tool:ruler',interruttori:{ruler:S}},
    {id:'alfa',icona:'alfabeto',gruppo:'scrivere',codice:'tool:alfa',interruttori:{alfa:S}},
    {id:'calc',icona:'calc',gruppo:'contare',codice:'tool:calc',interruttori:{calc:A}},
    {id:'linea',icona:'linea',gruppo:'contare',codice:'tool:linea',interruttori:{linea:S}},
    {id:'colonna',icona:'colonna',gruppo:'contare',codice:'tool:colonna',interruttori:{colonna:A}},
    {id:'pita',icona:'tavola',gruppo:'contare',codice:'tool:pita',interruttori:{pita:A}},
    {id:'misure',icona:'misure',gruppo:'contare',codice:'tool:misure',interruttori:{misure:{a:'a',b:'a',c:'s'},formule:{a:'m',b:'a',c:'s'}}},
    {id:'problema',icona:'problema',gruppo:'contare',codice:'tool:problema',interruttori:{problema:A}},
    {id:'lista',icona:'agenda',gruppo:'organizzarmi',codice:'tool:lista',interruttori:{lista:S}},
    {id:'timer',icona:'timer',gruppo:'organizzarmi',codice:'tool:timer',interruttori:{timer:S}}
  ];
  const MAX_MIEI=4;
  const per=id=>ELENCO.find(s=>s.id===id);
  /* registro degli strumenti costruiti fuori da app.html: {id, init(app, schermata)} */
  const registrati={};
  function registra(def){if(!per(def.id))throw new Error('strumento non in elenco: '+def.id);registrati[def.id]=def}

  /* scelte = {interruttore: true|false} toccate dall'adulto in "Per i grandi" (lu-strumenti).
     Toccato dall'adulto = resta anche se cambia la fascia; mai toccato = segue la fascia; 'm' = sempre spento (§2) */
  function interruttoreAcceso(s,k,fascia,scelte){const f=s.interruttori[k][fascia]||'s';
    if(f==='m')return false;if(scelte&&typeof scelte[k]==='boolean')return scelte[k];return f==='s'}
  const acceso=(id,fascia,scelte)=>{const s=per(id);return !!s&&Object.keys(s.interruttori).some(k=>interruttoreAcceso(s,k,fascia,scelte))};
  /* interruttori che l'adulto vede in "Per i grandi" per questa fascia (le formule in A non ci sono proprio) */
  const interruttori=(id,fascia)=>{const s=per(id);return s?Object.keys(s.interruttori).filter(k=>(s.interruttori[k][fascia]||'s')!=='m'):[]};
  /* "I miei strumenti": al massimo 4, solo quelli accesi, nell'ordine della pagina (non dell'uso) */
  const miei=(lista,fascia,scelte,costruiti)=>ELENCO.filter(s=>(lista||[]).includes(s.id)&&costruiti.includes(s.id)&&acceso(s.id,fascia,scelte)).map(s=>s.id).slice(0,MAX_MIEI);
  const codice=id=>(per(id)||{}).codice||null;

  g.LuStrumenti={GRUPPI,ELENCO,MAX_MIEI,per,registra,registrati,acceso,interruttoreAcceso,interruttori,miei,codice};
})(typeof window!=='undefined'?window:globalThis);
