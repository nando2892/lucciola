// Applica le migrazioni del database (cartella db/).
import { leggiConfig } from '../src/config.js';
import { apriDatabase, migra } from '../src/db.js';

const db = await apriDatabase(leggiConfig().databaseUrl);
await migra(db);
console.log('Migrazioni applicate.');
await db.chiudi();
