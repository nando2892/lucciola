// Avvio del server della Piazza.
import { leggiConfig } from './config.js';
import { apriDatabase, migra } from './db.js';
import { creaPosta } from './posta.js';
import { creaApp } from './app.js';

const config = leggiConfig();
const db = await apriDatabase(config.databaseUrl);
await migra(db);
const posta = await creaPosta(config);
const { server, piazza, notifiche, vivo, domande } = await creaApp({ db, config, posta });

// Allerte non partite al primo tentativo: nuovo tentativo ogni 30 secondi (B4: meno di 1 minuto).
setInterval(() => piazza.inviaAllertePendenti().catch((e) => console.error('[allerte]', e.message)), 30_000).unref();
// §2 5a: P0 senza "Prendo io" dopo 30 e 60 minuti → allerta al secondo di turno e al responsabile. Ogni minuto.
setInterval(() => piazza.controllaP0().catch((e) => console.error('[P0]', e.message)), 60_000).unref();
// §2 5f: prova delle allerte una volta al giorno (si controlla ogni ora se è già partita).
const prova = () => piazza.provaAllerte().catch((e) => console.error('[prova allerte]', e.message));
setTimeout(prova, 10_000).unref();
setInterval(prova, 3600_000).unref();
// Conservazione dei dati (§3): una volta al giorno.
setInterval(() => piazza.pulizia().catch((e) => console.error('[pulizia]', e.message)), 24 * 3600_000).unref();
// Domande allo specialista (LUC-181): promemoria a 48 ore, sostituto e responsabile a 60. Ogni 10 minuti.
setInterval(() => domande.controllaScadenze().catch((e) => console.error('[domande]', e.message)), 10 * 60_000).unref();

// Ritrovo (CO7): si apre e si chiude da solo all'orario previsto. Ogni minuto.
setInterval(() => piazza.aggiornaRitrovi().catch((e) => console.error('[ritrovo]', e.message)), 60_000).unref();
// Notifiche (AG6): email settimanale e push (spente senza PUSH_ATTIVE). Ogni ora; i limiti e le fasce orarie li controlla il modulo.
setInterval(() => {
  notifiche.settimanale().catch((e) => console.error('[email settimanale]', e.message));
  notifiche.inviaPush().catch((e) => console.error('[push]', e.message));
}, 3600_000).unref();

server.listen(config.porta, () => console.log(`Piazza in ascolto su http://localhost:${config.porta}`));

for (const segnale of ['SIGINT', 'SIGTERM']) {
  process.on(segnale, () => { vivo.ferma(); server.close(async () => { await db.chiudi(); process.exit(0); }); });
}
