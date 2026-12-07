// Crea un account dello staff (moderatore, amministratore o psicologo) con secondo fattore TOTP.
// Uso: npm run staff -- --email nome@esempio.it --nome "Sara · Moderatrice" --ruolo moderatore|amministratore|psicologo
import { parseArgs } from 'node:util';
import { leggiConfig } from '../src/config.js';
import { apriDatabase, migra } from '../src/db.js';
import { nuovoId, nuovoSegretoTotp, uriTotp } from '../src/sicurezza.js';

const { values } = parseArgs({ options: { email: { type: 'string' }, nome: { type: 'string' }, ruolo: { type: 'string', default: 'moderatore' } } });
if (!values.email || !values.nome || !['moderatore', 'amministratore', 'psicologo'].includes(values.ruolo)) {
  console.error('Uso: npm run staff -- --email <email> --nome <nome visibile> --ruolo moderatore|amministratore|psicologo');
  process.exit(1);
}
const db = await apriDatabase(leggiConfig().databaseUrl);
await migra(db);
const segreto = nuovoSegretoTotp();
const email = values.email.trim().toLowerCase();
await db.query(
  `insert into account (id, email, nome_visibile, ruolo, totp_segreto) values ($1, $2, $3, $4, $5)
   on conflict (email) do update set ruolo = excluded.ruolo, totp_segreto = excluded.totp_segreto`,
  [nuovoId(), email, values.nome, values.ruolo, segreto]);
console.log(`Account ${values.ruolo} pronto per ${email}.`);
console.log('Aggiungi questo codice a un\'app di autenticazione (es. FreeOTP, Aegis) e poi cancella questo output:');
console.log(uriTotp(segreto, email));
await db.chiudi();
