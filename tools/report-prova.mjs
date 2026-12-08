/* Dati di prova del report (LUC-165): la tabella del §6 di docs/report-scuola-terapista.md, trasformata in giorni
   come quelli che l'app genitori salva in IndexedDB (genitore:giorno:<data>, lista chiusa di js/legame.js).
   Oggi = lunedì 7 dicembre 2026. 8 settimane: dal 12 ottobre al 6 dicembre. La settimana 9-15 novembre è vuota (pausa).
   Le lucciole hanno valori qualsiasi: non devono mai finire nel report. Solo per provare in locale. */
export const OGGI='2026-12-07';
export const NOTE='Da novembre fa i compiti di matematica con la tavola pitagorica sul tablet.';
const SETTIMANE=['2026-10-12','2026-10-19','2026-10-26','2026-11-02','2026-11-09','2026-11-16','2026-11-23','2026-11-30'];
/* minuti per settimana (0 = non usato) e partite finite per settimana */
const MINUTI={
  'game:bdpq':[20,25,15,20,0,10,15,0],'game:syl':[10,0,15,20,0,20,15,25],'game:ten':[0,15,10,0,0,5,0,5],
  'tool:read':[40,35,0,45,0,40,55,60],'tool:ruler':[15,0,10,0,0,15,10,0],'tool:pita':[0,0,20,25,0,30,25,20],
  'tool:font':[5,0,0,0,0,0,5,0],'tool:lista':[0,10,15,10,0,15,10,10]};
const FATTE={'game:bdpq':[3,4,2,3,0,2,2,0],'game:syl':[1,0,2,3,0,3,2,4],'game:ten':[0,2,1,0,0,1,0,1]};
const CODICI=['game:bdpq','game:syl','game:ten','tool:read','tool:ruler','tool:pita','tool:font','tool:lista'];
const piu=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};

/* ogni settimana: martedì con la prima metà dei minuti (multipli di 5), giovedì con il resto */
export function giorni(){
  const perGiorno={};
  SETTIMANE.forEach((lun,s)=>{
    for(const c of CODICI){
      const min=MINUTI[c][s];if(!min)continue;
      const a=min>=20?Math.round(min/10)*5:min,b=min-a;
      const fatte=FATTE[c]?.[s]||0;
      for(const [giorno,m,f] of [[piu(lun,1),a,fatte],[piu(lun,3),b,0]]){
        if(!m)continue;
        (perGiorno[giorno]||(perGiorno[giorno]=[])).push({c,min:m,fatte:f,lucciole:c.startsWith('game:')?f*3+1:0});
      }
    }
  });
  return Object.keys(perGiorno).sort().map(data=>({v:1,data,attivita:perGiorno[data]}));
}
