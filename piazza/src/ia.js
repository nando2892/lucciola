// Adattatore neutro per l'IA (LUC-197; lo stesso serve alla moderazione di LUC-196).
// Oggi c'è solo la finta IA locale: nessun fornitore, nessuna chiave, nessuna rete. Il fornitore vero si sceglie con il
// legale (roadmap §9.2) e si aggiunge qui, dietro la stessa interfaccia, senza toccare chi la usa.
//
// Interfaccia:
//   ia.nome                          → nome del modello, salvato con ogni bozza
//   await ia.bozza({ tipo, testo })  → { titolo, testo }  tipo: risposta (testo = domanda) | guida | articolo | notizia
//                                       (testo = argomento). Lancia ErroreIa se l'IA non risponde.
// Regola: quello che esce da qui è sempre e solo una BOZZA. Pubblica o invia solo uno specialista che approva (bozze.js).
//
// IA=finta (predefinita) · IA=spenta: nessuna bozza (si scrive a mano). Qualsiasi altro valore ferma l'avvio.

export class ErroreIa extends Error {}

export const TIPI_BOZZA = ['risposta', 'guida', 'articolo', 'notizia'];

// Finta IA locale: testi fissi e prevedibili, con l'avviso che sono di prova. Non legge e non manda dati a nessuno.
class FintaIa {
  nome = 'finta-locale';

  async bozza({ tipo, testo }) {
    if (!TIPI_BOZZA.includes(tipo)) throw new ErroreIa(`tipo non previsto: ${tipo}`);
    const breve = testo.replace(/\s+/g, ' ').trim().slice(0, 120);
    if (tipo === 'risposta') {
      return {
        titolo: null,
        testo: [
          '[Bozza di prova della finta IA locale: da rileggere e correggere prima di approvarla.]',
          'Grazie per la domanda. Quello che racconta capita a tante famiglie.',
          'Un primo passo può essere parlarne con calma con gli insegnanti e chiedere come vanno le cose in classe.',
          'Se il dubbio resta, il pediatra può indicarvi lo specialista giusto.',
        ].join('\n\n'),
      };
    }
    const nomi = { guida: 'Guida', articolo: 'Articolo', notizia: 'Notizia' };
    return {
      titolo: `${nomi[tipo]}: ${breve}`.slice(0, 200),
      testo: [
        '[Bozza di prova della finta IA locale: da rileggere, completare con le fonti e correggere prima di approvarla.]',
        `Argomento: ${breve}.`,
        'In breve: tre punti chiari, con parole semplici.',
        'Che cosa fare a casa: un consiglio pratico per volta.',
        'Quando parlarne con uno specialista.',
      ].join('\n\n'),
    };
  }
}

class IaSpenta {
  nome = 'spenta';

  async bozza() {
    throw new ErroreIa('IA spenta');
  }
}

export function creaIa(config) {
  if (config.ia === 'finta') return new FintaIa();
  if (config.ia === 'spenta') return new IaSpenta();
  throw new Error(`IA=${config.ia}: nessun fornitore IA si può usare in questa fase (solo "finta" o "spenta").`);
}
