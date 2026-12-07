// B8: dopo un ripristino da backup si cancellano di nuovo gli account rimossi dopo la data del backup;
// lo script dello staff crea un moderatore con secondo fattore.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apriDatabase, migra } from '../src/db.js';
import { nuovoId } from '../src/sicurezza.js';

const script = (nome) => new URL(`../scripts/${nome}`, import.meta.url).pathname;

test('riapplica-cancellazioni toglie gli account cancellati dopo il backup, con i loro messaggi', async () => {
  const cartella = mkdtempSync(join(tmpdir(), 'piazza-ripristino-'));
  const url = `pglite://${join(cartella, 'db')}`;
  const tolto = nuovoId();
  const resta = nuovoId();
  // "Backup ripristinato": contiene ancora un account che nel frattempo era stato cancellato.
  let db = await apriDatabase(url);
  await migra(db);
  for (const [id, email] of [[tolto, 'tolto@esempio.it'], [resta, 'resta@esempio.it']]) {
    await db.query(`insert into account (id, email, nome_visibile) values ($1, $2, 'Genitore')`, [id, email]);
  }
  await db.query(`insert into messaggio (id, argomento_id, autore_id, titolo, testo, stato) values ($1, 'compiti', $2, 'Titolo', 'Testo', 'pubblicato')`, [nuovoId(), tolto]);
  // Un abbinamento del passaggio cifrato scollegato dopo il backup (§0.1): non deve tornare.
  await db.query(`insert into legame (pid, chiave_invio, token_invio_hash) values ($1, $2, 'h1'), ($3, $2, 'h2')`,
    ['scollegato_0123456789a', 'A'.repeat(87), 'restaaaaaa_0123456789a']);
  await db.chiudi();
  const elenco = join(cartella, 'cancellazioni.log');
  writeFileSync(elenco, `2026-12-02T10:00:00.000Z ${tolto}\n2026-12-03 legame:scollegato_0123456789a\n`);
  const uscita = execFileSync('node', [script('riapplica-cancellazioni.js')], { env: { ...process.env, DATABASE_URL: url, FILE_CANCELLAZIONI: elenco } }).toString();
  assert.match(uscita, /Account cancellati di nuovo: 1\. Abbinamenti cancellati di nuovo: 1\./);
  db = await apriDatabase(url);
  assert.deepEqual((await db.query('select id from account')).rows.map((r) => r.id), [resta]);
  assert.equal((await db.query('select count(*)::int n from messaggio')).rows[0].n, 0);
  assert.deepEqual((await db.query('select pid from legame')).rows.map((r) => r.pid), ['restaaaaaa_0123456789a']);
  await db.chiudi();
});

test('npm run staff crea un moderatore con secondo fattore', async () => {
  const cartella = mkdtempSync(join(tmpdir(), 'piazza-staff-'));
  const url = `pglite://${join(cartella, 'db')}`;
  const uscita = execFileSync('node', [script('staff.js'), '--email', 'Mod@Lucciola.test', '--nome', 'Moderatrice', '--ruolo', 'moderatore'],
    { env: { ...process.env, DATABASE_URL: url } }).toString();
  assert.match(uscita, /otpauth:\/\/totp\//);
  const db = await apriDatabase(url);
  const { rows } = await db.query('select email, ruolo, totp_segreto from account');
  assert.equal(rows[0].email, 'mod@lucciola.test');
  assert.equal(rows[0].ruolo, 'moderatore');
  assert.match(rows[0].totp_segreto, /^[A-Z2-7]{32}$/);
  await db.chiudi();
});
