// Crea un account dello staff (moderatore, amministratore o specialista) con secondo fattore TOTP.
// Uso: npm run staff -- --email nome@esempio.it --nome "Sara · Moderatrice" --ruolo moderatore|amministratore
//      npm run staff -- --email nome@esempio.it --nome "Anna Rossi" --ruolo specialista --professione psicologo|logopedista|tnpee|npi
//                       --albo "Albo Lazio n. 12345"
// Lo specialista (LUC-197, prima "psicologo") firma le risposte e le bozze IA approvate: professione e Albo obbligatori
// (la firma è nome, professione, Albo regione numero: docs/bozze-ia-specialista.md §1.2 e §3.2, LUC-204).
import { parseArgs } from 'node:util';
import { leggiConfig } from '../src/config.js';
import { apriDatabase, migra } from '../src/db.js';
import { nuovoId, nuovoSegretoTotp, uriTotp } from '../src/sicurezza.js';

const PROFESSIONI = ['psicologo', 'logopedista', 'tnpee', 'npi'];
const { values } = parseArgs({ options: {
  email: { type: 'string' }, nome: { type: 'string' }, ruolo: { type: 'string', default: 'moderatore' },
  professione: { type: 'string' }, albo: { type: 'string' },
} });
const specialista = values.ruolo === 'specialista';
const albo = values.albo?.trim() ?? '';
// Albo con il numero di iscrizione: almeno una cifra, al massimo 200 caratteri (vincolo della colonna).
const alboValido = albo.length >= 3 && albo.length <= 200 && /\d/.test(albo);
if (!values.email || !values.nome || !['moderatore', 'amministratore', 'specialista'].includes(values.ruolo)
    || (specialista && (!PROFESSIONI.includes(values.professione) || !alboValido)) || (!specialista && (values.professione || values.albo))) {
  console.error('Uso: npm run staff -- --email <email> --nome <nome visibile> --ruolo moderatore|amministratore|specialista');
  console.error('     con --ruolo specialista anche --professione psicologo|logopedista|tnpee|npi e --albo "Albo <regione> n. <numero>"');
  process.exit(1);
}
const db = await apriDatabase(leggiConfig().databaseUrl);
await migra(db);
const segreto = nuovoSegretoTotp();
const email = values.email.trim().toLowerCase();
await db.query(
  `insert into account (id, email, nome_visibile, ruolo, totp_segreto, professione, albo) values ($1, $2, $3, $4, $5, $6, $7)
   on conflict (email) do update set ruolo = excluded.ruolo, totp_segreto = excluded.totp_segreto,
     professione = excluded.professione, albo = excluded.albo`,
  [nuovoId(), email, values.nome, values.ruolo, segreto, specialista ? values.professione : null, specialista ? albo : null]);
console.log(`Account ${values.ruolo} pronto per ${email}.`);
console.log('Aggiungi questo codice a un\'app di autenticazione (es. FreeOTP, Aegis) e poi cancella questo output:');
console.log(uriTotp(segreto, email));
await db.chiudi();
