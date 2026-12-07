// Dopo un ripristino da backup: cancella di nuovo gli account rimossi dopo la data del backup (§4).
// Legge FILE_CANCELLAZIONI (una riga per account: data e UUID, nessun altro dato). Le righe "legame:<pid>" sono
// abbinamenti scollegati del passaggio cifrato (§0.1): un ripristino non deve farli tornare.
import { existsSync, readFileSync } from 'node:fs';
import { leggiConfig } from '../src/config.js';
import { apriDatabase } from '../src/db.js';
import { Piazza } from '../src/servizio.js';

const config = leggiConfig();
if (!existsSync(config.fileCancellazioni)) {
  console.log('Nessun elenco di cancellazioni: niente da fare.');
  process.exit(0);
}
const db = await apriDatabase(config.databaseUrl);
const piazza = new Piazza({ db, config: { ...config, fileCancellazioni: '/dev/null' }, posta: null });
let n = 0;
let legami = 0;
for (const riga of readFileSync(config.fileCancellazioni, 'utf8').split('\n').filter(Boolean)) {
  const id = riga.split(' ')[1];
  if (id?.startsWith('legame:')) {
    legami += (await db.query('delete from legame where pid = $1 returning pid', [id.slice(7)])).rows.length;
    continue;
  }
  const account = (await db.query('select * from account where id = $1', [id])).rows[0];
  if (!account) continue;
  await piazza.cancellaAccount(account, { conferma: true });
  n++;
}
console.log(`Account cancellati di nuovo: ${n}. Abbinamenti cancellati di nuovo: ${legami}.`);
await db.chiudi();
