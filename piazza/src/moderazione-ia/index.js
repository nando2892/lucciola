// Moderazione IA prima della pubblicazione (LUC-196, decisione D3 b del Titolare): ogni discussione e ogni risposta
// dei genitori passa da qui prima di essere visibile. Esiti: pubblica, blocca (con motivo), trattieni (con priorità).
//
// Adattatore neutro: un oggetto { nome, valuta(richiesta, { segnale }) } che restituisce una risposta (anche Promise).
// Oggi c'è solo la finta IA locale (finta.js). Il fornitore vero (server in UE, contratto GDPR) si aggiunge qui
// dopo la scelta del legale e del Titolare: un file nuovo con lo stesso contratto, nessun cambio nel resto del backend.
//
// Richiesta: { titolo: string|null, testo, tipo: 'discussione'|'risposta'|'modifica', ripetuto: boolean,
//              filtro: { listaA, listaB, privacy: ['nome'|'email'|'telefono'|'link'] } }
//   All'adattatore arriva solo il testo del messaggio: mai chi l'ha scritto, il suo account o la sua email.
//   `filtro` è l'esito delle Liste A e B in uso (database) e dei dati identificativi: sono le regole del regolamento.
// Risposta:
//   { esito: 'pubblica' }
//   { esito: 'blocca', motivo: 'insulti'|'spam'|'dati_bambino', dati?: [...] }
//   { esito: 'trattieni', priorita: 'P0'|'D'|'R', motivo: 'rischio'|'caso_delicato'|'dubbio' }
//
// Sicurezza prima di tutto:
// - se l'adattatore sbaglia, non risponde in tempo o risponde in un formato sconosciuto, il messaggio resta
//   trattenuto (R, motivo ia_non_disponibile): mai pubblicato senza controllo;
// - le regole fisse valgono sopra l'IA e non si possono allentare: Lista A → trattieni P0, dati di un bambino → blocca.
import { creaIaFinta } from './finta.js';

export const ESITI = ['pubblica', 'blocca', 'trattieni'];
export const MOTIVI_BLOCCO = ['insulti', 'spam', 'dati_bambino'];
export const MOTIVI_TRATTENUTO = ['rischio', 'caso_delicato', 'dubbio', 'ia_non_disponibile'];
const PRIORITA = ['P0', 'D', 'R'];
const DATI = ['nome', 'email', 'telefono', 'link'];

const nonDisponibile = (guasto) => ({ esito: 'trattieni', priorita: 'R', motivo: 'ia_non_disponibile', guasto });

// Controlla la risposta dell'adattatore. Restituisce la risposta pulita (solo i campi noti) o null.
export function validaRisposta(r) {
  if (!r || typeof r !== 'object' || !ESITI.includes(r.esito)) return null;
  if (r.esito === 'pubblica') return { esito: 'pubblica' };
  if (r.esito === 'blocca') {
    if (!MOTIVI_BLOCCO.includes(r.motivo)) return null;
    const dati = Array.isArray(r.dati) ? [...new Set(r.dati.filter((d) => DATI.includes(d)))] : [];
    return dati.length ? { esito: 'blocca', motivo: r.motivo, dati } : { esito: 'blocca', motivo: r.motivo };
  }
  if (!PRIORITA.includes(r.priorita) || !MOTIVI_TRATTENUTO.includes(r.motivo) || r.motivo === 'ia_non_disponibile') return null;
  return { esito: 'trattieni', priorita: r.priorita, motivo: r.motivo };
}

// Le regole fisse sopra la risposta dell'IA (anche quando l'IA non risponde).
export function decisioneFinale(ia, filtro) {
  const guasto = ia.guasto ? { guasto: ia.guasto } : {};
  if (filtro.listaA) return { esito: 'trattieni', priorita: 'P0', motivo: 'rischio', ...guasto };
  if (ia.esito === 'trattieni' && ia.priorita === 'P0') return ia;
  if (filtro.privacy.length) return { esito: 'blocca', motivo: 'dati_bambino', dati: [...filtro.privacy], ...guasto };
  return ia;
}

export function creaModerazioneIa({ adattatore, timeoutMs = 10000 }) {
  return {
    nome: adattatore.nome,
    async valuta(richiesta) {
      const controllo = new AbortController();
      let timer;
      try {
        const risposta = await Promise.race([
          Promise.resolve().then(() => adattatore.valuta(richiesta, { segnale: controllo.signal })),
          new Promise((_, rifiuta) => {
            timer = setTimeout(() => { controllo.abort(); rifiuta(Object.assign(new Error('timeout'), { codice: 'timeout' })); }, timeoutMs);
          }),
        ]);
        return validaRisposta(risposta) ?? nonDisponibile('risposta_non_valida');
      } catch (e) {
        // Nel log solo il tipo di guasto, mai il testo del messaggio.
        console.error(`[MODERAZIONE IA] ${adattatore.nome}: ${e?.codice ?? 'errore'}. Messaggio trattenuto.`);
        return nonDisponibile(e?.codice === 'timeout' ? 'timeout' : 'errore');
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

// MODERAZIONE_IA=finta (prove, predefinita) · spenta (nessuna IA: tutto trattenuto finché lo legge una persona).
// Nei test config.adattatoreIa sostituisce l'adattatore.
const SPENTA = { nome: 'spenta', valuta() { throw new Error('moderazione IA spenta'); } };

export function creaAdattatore(config) {
  if (config.adattatoreIa) return config.adattatoreIa;
  if (config.moderazioneIa === 'finta') return creaIaFinta();
  if (config.moderazioneIa === 'spenta') return SPENTA;
  throw new Error(`MODERAZIONE_IA non valida: ${config.moderazioneIa}`);
}
