// Ambiente di prova: PGlite in memoria (o TEST_DATABASE_URL per PostgreSQL vero), posta in memoria, porta libera.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { leggiConfig } from '../src/config.js';
import { apriDatabase, migra } from '../src/db.js';
import { creaPosta } from '../src/posta.js';
import { creaApp } from '../src/app.js';
import { codiceTotp, nuovoId, nuovoSegretoTotp } from '../src/sicurezza.js';
import { t } from '../src/testi.js';

export const CONSENSI = {
  maggiorenne: true,
  regolamento: t('versione.regolamento'),
  informativa: t('versione.informativa.piazza'),
  art9: true,
};

export async function avviaAmbiente(altro = {}) {
  const config = {
    ...leggiConfig({}),
    databaseUrl: process.env.TEST_DATABASE_URL || 'pglite://memoria',
    posta: 'memoria',
    cookieSecure: false,
    fidatiProxy: true,
    reperibili: ['reperibile@lucciola.test'],
    secondiDiTurno: ['secondo@lucciola.test'],
    responsabili: ['responsabile@lucciola.test'],
    specialisti: ['psicologo@lucciola.test'],
    colloquiEmail: ['professionista@lucciola.test'],
    primiMessaggiInRevisione: 0,
    // Niente righe di log nelle prove: l'allerta parte per email (memoria). LUC-196.
    canaliAvviso: ['email'],
    fileCancellazioni: join(tmpdir(), `piazza-cancellazioni-${process.pid}-${Date.now()}.log`),
    ...altro,
  };
  if (process.env.TEST_DATABASE_URL) config.databaseUrl = await schemaDiProva(process.env.TEST_DATABASE_URL);
  const db = await apriDatabase(config.databaseUrl);
  await migra(db);
  const posta = await creaPosta(config);
  const app = await creaApp({ db, config, posta });
  const { server, piazza } = app;
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  let ip = 0;

  const ambiente = {
    config, db, posta, piazza, base, app,
    client(opzioni = {}) { return creaClient(base, { ip: `10.0.${Math.floor(++ip / 250)}.${ip % 250}`, ...opzioni }); },
    ultimoLink(email) {
      const m = [...posta.inviate].reverse().find((x) => x.a === email && /token=/.test(x.testo));
      return m && m.testo.match(/token=([\w-]+)/)[1];
    },
    async entra(c, email) {
      const r = await c.get(`/api/accesso/verifica?token=${ambiente.ultimoLink(email)}`);
      if (r.status !== 303) throw new Error(`verifica: ${r.status}`);
      return r;
    },
    async iscrivi(email, nome = 'Genitore prova', extra = {}) {
      const c = ambiente.client();
      const r = await c.post('/api/iscrizione', { email, nome, regione: null, consensi: CONSENSI, ...extra });
      if (r.status !== 202) throw new Error(`iscrizione fallita: ${r.status} ${JSON.stringify(r.body)}`);
      const v = await ambiente.entra(c, email);
      if (v.headers.get('location') !== '/#genitori/benvenuto') throw new Error('accesso non riuscito');
      c.id = (await db.query('select id from account where email = $1', [email.toLowerCase()])).rows[0].id;
      return c;
    },
    // Lo specialista (LUC-197) ha sempre professione e Albo (LUC-204): di default psicologo, come il ruolo di prima.
    async staff(email, ruolo = 'moderatore', nome = 'Moderatrice', { professione = 'psicologo', albo = 'Albo Lazio n. 1' } = {}) {
      const segreto = nuovoSegretoTotp();
      const spec = ruolo === 'specialista';
      await db.query(`insert into account (id, email, nome_visibile, ruolo, totp_segreto, professione, albo) values ($1,$2,$3,$4,$5,$6,$7)`,
        [nuovoId(), email, nome, ruolo, segreto, spec ? professione : null, spec ? albo : null]);
      const c = ambiente.client();
      await c.post('/api/accesso', { email });
      await ambiente.entra(c, email);
      c.id = (await db.query('select id from account where email = $1', [email])).rows[0].id;
      c.secondoFattore = () => c.post('/api/moderazione/secondo-fattore', { codice: codiceTotp(segreto) });
      return c;
    },
    async chiudi() {
      app.vivo.ferma();
      await new Promise((r) => server.close(r));
      await db.chiudi();
    },
  };
  return ambiente;
}

// Con PostgreSQL vero ogni ambiente di prova lavora in uno schema suo, così gli ambienti non si disturbano.
export async function schemaDiProva(url) {
  const schema = `prova_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
  const db = await apriDatabase(url);
  await db.esegui(`create schema ${schema}`);
  await db.chiudi();
  return `${url}${url.includes('?') ? '&' : '?'}options=${encodeURIComponent(`-c search_path=${schema}`)}`;
}

// Client che si comporta come js/piazza.js: JSON, X-Lucciola: 1 sulle richieste che cambiano dati, cookie di sessione.
function creaClient(base, { ip, senzaIntestazione = false } = {}) {
  let cookie = '';
  async function richiesta(metodo, percorso, corpo, intestazioni = {}) {
    const h = { 'X-Forwarded-For': ip };
    if (cookie) h.Cookie = cookie;
    if (metodo !== 'GET') {
      h['Content-Type'] = 'application/json';
      if (!senzaIntestazione) h['X-Lucciola'] = '1';
    }
    Object.assign(h, intestazioni);
    const r = await fetch(base + percorso, {
      method: metodo, headers: h, redirect: 'manual',
      body: corpo === undefined ? undefined : (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)),
    });
    const sc = r.headers.get('set-cookie');
    if (sc) {
      const v = sc.split(';')[0];
      cookie = v.endsWith('=') ? '' : v;
    }
    const testo = await r.text();
    let body = null;
    try { body = testo ? JSON.parse(testo) : null; } catch { body = testo; }
    return { status: r.status, body, headers: r.headers, setCookie: sc };
  }
  return {
    get: (p, h) => richiesta('GET', p, undefined, h),
    post: (p, b = {}, h) => richiesta('POST', p, b, h),
    patch: (p, b = {}, h) => richiesta('PATCH', p, b, h),
    del: (p, h) => richiesta('DELETE', p, undefined, h),
    head: (p) => fetch(base + p, { method: 'HEAD', headers: { 'X-Forwarded-For': ip } }),
    get cookie() { return cookie; },
  };
}
