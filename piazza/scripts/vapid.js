// Crea la coppia di chiavi VAPID per le web push (docs/app-genitori-community.md §3.6). Da usare una volta sola,
// sul server, solo dopo il parere positivo del legale (R-16). La chiave privata va in VAPID_CHIAVE e non entra nel repo.
import { generateKeyPairSync } from 'node:crypto';
import { chiaviVapid } from '../src/push.js';

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const jwk = privateKey.export({ format: 'jwk' });
console.log(`VAPID_CHIAVE='${JSON.stringify(jwk)}'`);
console.log(`# chiave pubblica (la manda il server all'app con GET /api/notifiche): ${chiaviVapid(jwk).pubblica}`);
