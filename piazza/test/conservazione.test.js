// §3: tempi di conservazione (log 30 giorni, segnalazioni 12 mesi, registro 24 mesi).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avviaAmbiente } from './aiuto.js';
import { nuovoId } from '../src/sicurezza.js';

test('la pulizia toglie solo i dati scaduti', async () => {
  const amb = await avviaAmbiente();
  const { db } = amb;
  try {
    await db.query(`insert into log_tecnico (ip, evento, quando) values ('1.1.1.1','accesso', now() - interval '31 days'), ('2.2.2.2','accesso', now() - interval '29 days')`);
    await db.query(`insert into segnalazione (id, origine, priorita, creata_il) values ($1,'privacy','P1', now() - interval '13 months'), ($2,'privacy','P1', now() - interval '11 months')`, [nuovoId(), nuovoId()]);
    await db.query(`insert into registro (id, azione, motivo, quando) values ($1,'nascondi','regola_1', now() - interval '25 months'), ($2,'nascondi','regola_1', now() - interval '23 months')`, [nuovoId(), nuovoId()]);
    await db.query(`insert into link_accesso (token_hash, email, scopo, scade_il) values ('h1','a@b.it','accesso', now() - interval '1 minute'), ('h2','a@b.it','accesso', now() + interval '5 minutes')`);
    const fatto = await amb.piazza.pulizia();
    assert.equal(fatto.log_tecnico, 1);
    assert.equal(fatto.segnalazione, 1);
    assert.equal(fatto.registro, 1);
    assert.equal(fatto.link_accesso, 1);
    for (const t of ['log_tecnico', 'segnalazione', 'registro', 'link_accesso']) {
      assert.equal((await db.query(`select count(*)::int n from ${t}`)).rows[0].n, 1, t);
    }
  } finally {
    await amb.chiudi();
  }
});
