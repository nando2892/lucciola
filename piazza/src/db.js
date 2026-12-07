// Accesso al database. In produzione PostgreSQL con il driver `pg`;
// in sviluppo e nei test anche PGlite (PostgreSQL in-process), con DATABASE_URL=pglite://cartella o pglite://memoria.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';

export async function apriDatabase(url) {
  if (url.startsWith('pglite://')) {
    const { PGlite } = await import('@electric-sql/pglite');
    const percorso = url.slice('pglite://'.length);
    if (percorso !== 'memoria') mkdirSync(percorso, { recursive: true });
    const pg = percorso === 'memoria' ? new PGlite() : new PGlite(percorso);
    await pg.waitReady;
    return {
      query: (sql, params) => pg.query(sql, params),
      esegui: (sql) => pg.exec(sql),
      transazione: (fn) => pg.transaction((tx) => fn({ query: (s, p) => tx.query(s, p), esegui: (s) => tx.exec(s) })),
      chiudi: () => pg.close(),
    };
  }
  const { default: pgDriver } = await import('pg');
  const pool = new pgDriver.Pool({ connectionString: url, max: Number(process.env.DB_POOL || 10) });
  return {
    query: (sql, params) => pool.query(sql, params),
    esegui: (sql) => pool.query(sql),
    async transazione(fn) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const risultato = await fn({ query: (s, p) => client.query(s, p), esegui: (s) => client.query(s) });
        await client.query('commit');
        return risultato;
      } catch (e) {
        await client.query('rollback');
        throw e;
      } finally {
        client.release();
      }
    },
    chiudi: () => pool.end(),
  };
}

export async function migra(db) {
  await db.esegui('create table if not exists schema_versione (nome text primary key, applicata_il timestamptz not null default now())');
  const fatte = new Set((await db.query('select nome from schema_versione')).rows.map((r) => r.nome));
  const cartella = new URL('../db/', import.meta.url);
  for (const nome of readdirSync(cartella).filter((f) => f.endsWith('.sql')).sort()) {
    if (fatte.has(nome)) continue;
    const sql = readFileSync(new URL(nome, cartella), 'utf8');
    await db.transazione(async (tx) => {
      await tx.esegui(sql);
      await tx.query('insert into schema_versione (nome) values ($1)', [nome]);
    });
  }
}
