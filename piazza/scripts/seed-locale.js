// Account di prova SOLO IN LOCALE (LUC-163, LUC-197): lo specialista di test per la coda delle Domande allo specialista
// e delle bozze IA. Professione logopedista: così in locale si vede anche l'invito a parlarne con uno psicologo.
// Si rifiuta di partire se il database non è locale (PGlite o PostgreSQL su localhost) o con NODE_ENV=production.
// Uso: npm run seed   → stampa l'indirizzo otpauth:// da aggiungere a FreeOTP o Aegis (poi cancellare l'output).
import { leggiConfig } from '../src/config.js';
import { apriDatabase, migra } from '../src/db.js';
import { nuovoId, nuovoSegretoTotp, uriTotp } from '../src/sicurezza.js';

const SPECIALISTA_DI_PROVA = { email: 'specialista@prova.localhost', nome: 'Specialista di prova', ruolo: 'specialista', professione: 'logopedista', albo: 'Albo di prova n. 0' };

function databaseLocale(url) {
  if (url.startsWith('pglite://')) return true;
  try {
    return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

const config = leggiConfig();
if (process.env.NODE_ENV === 'production' || !databaseLocale(config.databaseUrl)) {
  console.error('npm run seed vale solo in locale: il database non è locale (o NODE_ENV=production). Nessun account creato.');
  process.exit(1);
}
const db = await apriDatabase(config.databaseUrl);
await migra(db);
const segreto = nuovoSegretoTotp();
const { email, nome, ruolo, professione, albo } = SPECIALISTA_DI_PROVA;
await db.query(
  `insert into account (id, email, nome_visibile, ruolo, totp_segreto, professione, albo) values ($1, $2, $3, $4, $5, $6, $7)
   on conflict (email) do update set ruolo = excluded.ruolo, totp_segreto = excluded.totp_segreto, professione = excluded.professione, albo = excluded.albo`,
  [nuovoId(), email, nome, ruolo, segreto, professione, albo]);
console.log(`Account di prova pronto: ${email} (${ruolo}). Entra da /moderazione/ con il link in piazza/var/posta, poi apri /specialista/.`);
console.log('Aggiungi questo codice a un\'app di autenticazione (FreeOTP, Aegis) e poi cancella questo output:');
console.log(uriTotp(segreto, email));
await db.chiudi();
