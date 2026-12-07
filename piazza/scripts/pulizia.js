// Cancella i dati oltre i tempi di conservazione di docs/piazza-backend.md §3. Da lanciare ogni giorno (cron).
import { leggiConfig } from '../src/config.js';
import { apriDatabase } from '../src/db.js';
import { Piazza } from '../src/servizio.js';

const config = leggiConfig();
const db = await apriDatabase(config.databaseUrl);
console.log(await new Piazza({ db, config, posta: null }).pulizia());
await db.chiudi();
