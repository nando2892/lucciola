// Account di prova SOLO IN LOCALE (LUC-163): lo psicologo di test per la coda delle Domande allo psicologo.
// Si rifiuta di partire se il database non è locale (PGlite o PostgreSQL su localhost) o con NODE_ENV=production.
// Uso: npm run seed   → stampa l'indirizzo otpauth:// da aggiungere a FreeOTP o Aegis (poi cancellare l'output).
import { leggiConfig } from '../src/config.js';
import { apriDatabase, migra } from '../src/db.js';
import { nuovoId, nuovoSegretoTotp, uriTotp } from '../src/sicurezza.js';

const PSICOLOGO_DI_PROVA = { email: 'psicologa@prova.localhost', nome: 'Psicologa di prova', ruolo: 'psicologo' };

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
const { email, nome, ruolo } = PSICOLOGO_DI_PROVA;
await db.query(
  `insert into account (id, email, nome_visibile, ruolo, totp_segreto) values ($1, $2, $3, $4, $5)
   on conflict (email) do update set ruolo = excluded.ruolo, totp_segreto = excluded.totp_segreto`,
  [nuovoId(), email, nome, ruolo, segreto]);
console.log(`Account di prova pronto: ${email} (${ruolo}). Entra da /moderazione/ con il link in piazza/var/posta, poi apri /psicologo/.`);
console.log('Aggiungi questo codice a un\'app di autenticazione (FreeOTP, Aegis) e poi cancella questo output:');
console.log(uriTotp(segreto, email));
await db.chiudi();
