// Testi lato server (email, modelli M1-M4) letti dal file dei testi del sito (G8).
// L'API risponde solo con codici: le frasi per i genitori le mostra il sito da testi/<lingua>.json.
import { readFileSync } from 'node:fs';

const lingua = process.env.LINGUA || 'it';
const TESTI = JSON.parse(readFileSync(new URL(`../../testi/${lingua}.json`, import.meta.url), 'utf8'));

// t('piazza.email.accesso.oggetto', { link }) · sostituisce {nome} con i valori passati.
export function t(chiave, valori = {}) {
  const testo = TESTI[chiave];
  if (typeof testo !== 'string') throw new Error(`Testo mancante: ${chiave}`);
  return testo.replace(/\{([a-z0-9_]+)\}/g, (tutto, nome) => (nome in valori ? String(valori[nome]) : tutto));
}

export const esiste = (chiave) => typeof TESTI[chiave] === 'string';
