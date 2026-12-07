/* Zone d'Italia usate da notizie, "Trova un professionista" e candidatura dei professionisti (LUC-120).
   Solo identificativi: i nomi da mostrare stanno in testi/it.json (regione.<id>, citta.<id>), G8.
   Città: solo le 14 città metropolitane (docs/app-genitori-community.md §4.2). */
window.LuZone=(()=>{
  const regioni=['abruzzo','basilicata','calabria','campania','emilia-romagna','friuli-venezia-giulia','lazio','liguria','lombardia',
    'marche','molise','piemonte','puglia','sardegna','sicilia','toscana','trentino-alto-adige','umbria','valle-d-aosta','veneto'];
  const citta=['bari','bologna','cagliari','catania','firenze','genova','messina','milano','napoli','palermo','reggio-calabria',
    'roma','torino','venezia'];
  /* "Valle d'Aosta" → valle-d-aosta: così i dati possono usare anche il nome per esteso */
  const id=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  /* testi: regione.* citta.* */
  const nome=z=>regioni.includes(z)?LuTesti.t('regione.'+z):citta.includes(z)?LuTesti.t('citta.'+z):z;
  /* riempie una <select> con le regioni in ordine alfabetico del nome mostrato */
  function opzioni(sel,elenco){
    const ord=[...elenco].sort((a,b)=>nome(a).localeCompare(nome(b),'it'));
    for(const z of ord){const o=document.createElement('option');o.value=z;o.textContent=nome(z);sel.appendChild(o)}
  }
  return {regioni,citta,id,nome,opzioni};
})();
