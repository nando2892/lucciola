/* Testi del sito separati dal codice (criterio G8, docs/roadmap-v1.md).
   Ogni testo visibile ha una chiave; i valori stanno in testi/<lingua>.json.
   Nell'HTML:  data-t="chiave"                       → contenuto dell'elemento
               data-t-attr="placeholder=chiave,..."  → attributi
   Nel JS:     LuTesti.t('chiave', {nome:'Anna'})    → stringa con {nome} sostituito
   Formato dei valori: testo semplice; **parola** = grassetto; a capo = nuova riga.
   L'HTML contiene già il testo italiano come riserva (sito leggibile anche senza JS);
   tools/testi.mjs controlla che riserva e file dei testi coincidano. */
window.LuTesti=(()=>{
  const lingua=(document.documentElement.lang||'it').slice(0,2);
  let T={};
  const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const html=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
  const piatto=s=>s.replace(/\*\*(.+?)\*\*/g,'$1');
  const sost=(s,v)=>v?s.replace(/\{(\w+)\}/g,(m,k)=>k in v?String(v[k]):m):s;
  /* t(): testo semplice, per textContent e attributi */
  function t(k,v){const s=T[k];if(s==null){console.warn('[testi] chiave mancante:',k);return k}return sost(piatto(s),v)}
  /* h(): HTML sicuro con grassetti e a capo; le variabili vengono sempre escapate */
  function h(k,v){const s=T[k];if(s==null){console.warn('[testi] chiave mancante:',k);return esc(k)}
    return html(s).replace(/\{(\w+)\}/g,(m,x)=>v&&x in v?esc(String(v[x])):m)}
  function applica(radice){
    const r=radice||document;
    r.querySelectorAll('[data-t]').forEach(el=>{const s=T[el.dataset.t];if(s==null)return;
      if(el.tagName==='TITLE'||el.tagName==='OPTION')el.textContent=piatto(s);else el.innerHTML=html(s)});
    r.querySelectorAll('[data-t-attr]').forEach(el=>el.dataset.tAttr.split(',').forEach(c=>{
      const [a,k]=c.split('=').map(x=>x.trim());if(T[k]!=null)el.setAttribute(a,piatto(T[k]))}));
  }
  /* l'app usa un suo file (testi/app.it.json): <html data-testi="testi/app."> */
  const base=document.documentElement.dataset.testi||'testi/';
  /* l'app genitori legge anche altri file, separati da virgola: <html data-testi-piu="../testi/genitori.,../testi/genitori-app."> */
  const piu=(document.documentElement.dataset.testiPiu||'').split(',').filter(Boolean);
  const leggi=f=>fetch(f+lingua+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw r.status;return r.json()});
  const pronto=Promise.all([base,...piu].map(leggi))
    .then(tutti=>{T=Object.assign({},...tutti);applica();document.dispatchEvent(new CustomEvent('lu:testi'))})
    .catch(e=>{console.warn('[testi] file dei testi non caricato, resta il testo nell\'HTML',e)});
  return {t,h,applica,pronto,ha:k=>k in T};
})();
