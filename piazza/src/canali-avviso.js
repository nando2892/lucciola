// Canali delle allerte al reperibile (LUC-196): astratti, così SMS o un'app si aggiungono senza toccare la logica
// delle allerte (servizio.js, inviaAllertePendenti). CANALI_AVVISO=email,log (predefinito).
// Ogni canale: { nome, persona, invia({ tipo, destinatari, oggetto, testo, link }) }.
//   persona = true se raggiunge una persona: un'allerta conta come partita solo se almeno uno di questi riesce.
// In locale: email finta (piazza/var/posta) e una riga nel log; la pagina dei moderatori mostra gli avvisi aperti
// (GET /moderazione/avvisi). L'allerta porta solo il tipo e il link alla coda: mai il testo del messaggio, il nome
// di chi l'ha scritto o dati del bambino.
export function creaCanaliAvviso(config, posta) {
  const tutti = {
    email: {
      nome: 'email',
      persona: true,
      async invia({ destinatari, oggetto, testo }) {
        if (!destinatari.length) throw new Error('nessun destinatario');
        for (const a of destinatari) await posta.invia({ a, oggetto, testo });
      },
    },
    log: {
      nome: 'log',
      persona: false,
      invia({ tipo, link }) {
        console.info(`[AVVISO REPERIBILE] ${tipo} · ${link}`);
      },
    },
  };
  return config.canaliAvviso.map((nome) => {
    if (!tutti[nome]) throw new Error(`CANALI_AVVISO non valido: ${nome}`);
    return tutti[nome];
  });
}
