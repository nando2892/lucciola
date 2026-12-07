// Limiti anti-abuso tenuti solo in memoria, per le chiamate che non devono lasciare tracce con l'ora:
// passaggio cifrato del riepilogo (§0.1) e pareri anonimi dei bambini (FB6). Si perdono al riavvio, ed è voluto.
export class LimiteInMemoria {
  constructor() {
    this.voci = new Map();
  }

  // true se la richiesta rientra nel limite (e la conta), false se lo supera.
  conta(chiave, massimo, finestraMs, adesso = Date.now()) {
    const recenti = (this.voci.get(chiave) || []).filter((t) => t > adesso - finestraMs);
    if (recenti.length >= massimo) {
      this.voci.set(chiave, recenti);
      return false;
    }
    recenti.push(adesso);
    this.voci.set(chiave, recenti);
    if (this.voci.size > 50_000) this.#sfoltisci(adesso);
    return true;
  }

  quanti(chiave, finestraMs, adesso = Date.now()) {
    return (this.voci.get(chiave) || []).filter((t) => t > adesso - finestraMs).length;
  }

  #sfoltisci(adesso) {
    for (const [k, v] of this.voci) if (!v.length || v[v.length - 1] < adesso - 24 * 3600_000) this.voci.delete(k);
  }
}
