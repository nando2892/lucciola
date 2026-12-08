// Finta IA locale per le prove (LUC-196): deterministica, solo regole e liste. Nessun fornitore, nessuna chiave,
// nessuna chiamata di rete. Liste di insulti e spam in config/moderazione-ia.json; Liste A e B dal filtro.
import { readFileSync } from 'node:fs';
import { creaListaEsatta, normalizza } from '../filtro.js';

export const REGOLE = JSON.parse(readFileSync(new URL('../../config/moderazione-ia.json', import.meta.url), 'utf8'));

// Spam: la stessa parola ripetuta molte volte ("compra compra compra…"), almeno metà del messaggio.
function ripetizioni(testo, minimo) {
  const parole = normalizza(testo);
  const conta = new Map();
  for (const p of parole) conta.set(p, (conta.get(p) ?? 0) + 1);
  const max = Math.max(0, ...conta.values());
  return max >= minimo && max * 2 >= parole.length;
}

export function creaIaFinta(regole = REGOLE) {
  const insulti = creaListaEsatta(regole.insulti);
  const spam = creaListaEsatta(regole.spam);
  return {
    nome: 'finta',
    valuta({ titolo, testo, ripetuto, filtro }) {
      const tutto = [titolo, testo].filter(Boolean).join('\n');
      // Lista A prima di tutto: anche con un insulto il messaggio lo legge una persona.
      if (filtro.listaA) return { esito: 'trattieni', priorita: 'P0', motivo: 'rischio' };
      if (filtro.privacy.length) return { esito: 'blocca', motivo: 'dati_bambino', dati: filtro.privacy };
      if (insulti(tutto)) return { esito: 'blocca', motivo: 'insulti' };
      if (ripetuto || spam(tutto) || ripetizioni(tutto, regole.spam_ripetizioni)) return { esito: 'blocca', motivo: 'spam' };
      // Lista B: per chi scrive non cambia nulla (regolamento §5.1); il backend apre il caso delicato (D).
      return { esito: 'pubblica' };
    },
  };
}
