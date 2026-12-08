// API HTTP della Piazza (contratto: docs/piazza-api.md). Solo JSON e codici di errore:
// il testo dei messaggi non viene mai servito come HTML e le frasi per i genitori le mostra il sito.
import { createServer } from 'node:http';
import { ErroreApi, Piazza } from './servizio.js';
import { Colloqui } from './colloqui.js';
import { Legame } from './legame.js';
import { DalVivo } from './dal-vivo.js';
import { Contenuti } from './contenuti.js';
import { Candidature } from './candidature.js';
import { Pareri } from './pareri.js';
import { Notifiche } from './notifiche.js';
import { Domande } from './domande.js';
import { Bozze } from './bozze.js';
import { creaIa } from './ia.js';
import { creaPush } from './push.js';

const COOKIE = 'piazza_sessione';
const LIMITE_CORPO = 32 * 1024;
const DOPO_ACCESSO = '/#genitori/benvenuto';
const DOPO_ACCESSO_APP = '/genitori/#oggi/benvenuto';
const LINK_SCADUTO = '/#genitori/link-scaduto';
const COLLOQUIO_RISPOSTA = '/#psicologia/risposta-registrata';
const COLLOQUIO_LINK_NON_VALIDO = '/#psicologia/link-non-valido';
const EMAIL_DISATTIVATA = '/#genitori/email-disattivate';
const EMAIL_LINK_NON_VALIDO = '/#genitori/link-scaduto';
// Rotte che l'app Android (Capacitor, origine https://localhost) chiama da un'altra origine: CORS senza cookie.
const CORS = /^\/api\/(legame(\/|$)|pareri$)/;
const PARAMETRI = { id: '([0-9a-f-]{36})', pid: '([A-Za-z0-9_-]{22})', slug: '([a-z0-9][a-z0-9-]{2,79})' };

function leggiBearer(req) {
  const m = /^Bearer ([A-Za-z0-9_-]{20,100})$/.exec(req.headers.authorization || '');
  return m ? m[1] : null;
}

function leggiCookie(req) {
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

function cookie(config, valore, maxAge) {
  return [`${COOKIE}=${valore}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAge}`, config.cookieSecure ? 'Secure' : null]
    .filter(Boolean).join('; ');
}

async function leggiCorpo(req) {
  const parti = [];
  let dim = 0;
  for await (const p of req) {
    dim += p.length;
    if (dim > LIMITE_CORPO) throw new ErroreApi(413, 'dati_non_validi');
    parti.push(p);
  }
  if (!dim) return {};
  try {
    const v = JSON.parse(Buffer.concat(parti).toString('utf8'));
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error();
    return v;
  } catch {
    throw new ErroreApi(422, 'dati_non_validi');
  }
}

// Risposte speciali (stato diverso da 200, cookie, redirect).
const vuota = (stato = 204) => ({ stato, corpo: undefined });
const creata = (corpo) => ({ stato: 201, corpo });

// Tabella delle rotte: [metodo, percorso, accesso, funzione]. accesso: pubblico | legame | genitore | staff | team | admin | specialista.
// "legame" = app del bambino o app genitori con il token del passaggio cifrato (Authorization: Bearer), senza cookie.
// "genitore" = qualsiasi account con sessione (anche lo staff); "staff" = moderatore o admin; "team" = staff + Specialista;
// "admin" = amministratore; "specialista" = solo lo Specialista (domande e bozze IA). staff, team, admin e specialista sempre
// con secondo fattore.
function rotte(p, c, config, x) {
  const { legame: l, vivo: v, contenuti: ct, candidature: cand, pareri: par, notifiche: n, domande: dom, bozze: bz } = x;
  return [
    // ---- Passaggio cifrato del riepilogo (§0.1, LUC-110). Nessun cookie, nessun account del bambino. ----
    ['POST', '/api/legame', 'pubblico', async ({ corpo, ip }) => creata(await l.apri(corpo, ip))],
    ['POST', '/api/legame/codice', 'pubblico', ({ corpo, ip }) => l.cercaCodice(corpo, ip)],
    ['GET', '/api/legame/:pid', 'pubblico', ({ params, ip }) => l.chiaveBambino(params.pid, ip)],
    ['POST', '/api/legame/:pid/unisci', 'pubblico', async ({ corpo, params, ip }) => creata(await l.unisci(params.pid, corpo, ip))],
    ['GET', '/api/legame/:pid/genitore', 'legame', ({ params, token }) => l.chiaveGenitore(params.pid, token)],
    ['POST', '/api/legame/:pid/pacchetti', 'legame', async ({ params, token, corpo }) => { await l.ricevi(params.pid, token, corpo); return creata({}); }],
    ['GET', '/api/legame/:pid/pacchetti', 'legame', ({ params, token }) => l.consegna(params.pid, token)],
    ['POST', '/api/legame/:pid/pacchetti/conferma', 'legame', async ({ params, token, corpo }) => { await l.conferma(params.pid, token, corpo); return vuota(); }],
    ['DELETE', '/api/legame/:pid', 'legame', async ({ params, token }) => { await l.chiudi(params.pid, token); return vuota(); }],
    // Pareri anonimi dei bambini sui giochi (FB6): solo conteggi, nessun identificativo.
    ['POST', '/api/pareri', 'pubblico', async ({ corpo, ip }) => { await par.ricevi(corpo, ip); return creata({}); }],

    // ---- Guide e notizie: pubbliche, come nel sito (F4) ----
    ['GET', '/api/guide', 'pubblico', ({ query }) => ct.guide({ tema: query.get('tema') ?? undefined })],
    ['GET', '/api/guide/:slug', 'pubblico', ({ params }) => ct.guida(params.slug)],
    ['GET', '/api/notizie', 'pubblico', ({ query }) => ct.notizie({ regione: query.get('regione') ?? undefined, citta: query.get('citta') ?? undefined })],
    // Candidature dei professionisti (PR2).
    ['POST', '/api/candidature', 'pubblico', async ({ corpo, ip }) => { await cand.invia(corpo, ip); return creata({}); }],
    ['GET', '/api/notifiche/disattiva', 'pubblico', async ({ query }) =>
      ({ stato: 303, intestazioni: { Location: (await n.disattivaEmail(query.get('token'))) ? EMAIL_DISATTIVATA : EMAIL_LINK_NON_VALIDO } })],

    // ---- Piazza dal vivo (§1.2-§1.3, CO1-CO7) ----
    ['GET', '/api/piazza/presenza', 'genitore', () => v.stato()],
    ['POST', '/api/piazza/presenza', 'genitore', async ({ account }) => { v.segnale(account); return v.stato(); }],
    ['GET', '/api/piazza/eventi', 'genitore', ({ account }) => ({ flusso: v.apri(account) })],
    ['GET', '/api/piazza/ritrovi', 'genitore', () => p.ritrovi()],

    // ---- App genitori: feedback e notifiche ----
    ['POST', '/api/feedback', 'genitore', async ({ account, corpo }) => creata(await p.inviaFeedback(account, corpo))],
    ['GET', '/api/feedback', 'genitore', ({ account }) => p.mieiFeedback(account)],
    ['DELETE', '/api/feedback/:id', 'genitore', async ({ account, params }) => { await p.cancellaFeedback(account, params.id); return vuota(); }],
    ['GET', '/api/notifiche', 'genitore', ({ account }) => n.leggi(account)],
    ['POST', '/api/notifiche', 'genitore', ({ account, corpo }) => n.salva(account, corpo)],
    ['POST', '/api/notifiche/push', 'genitore', async ({ account, corpo }) => { await n.iscriviPush(account, corpo); return creata({}); }],
    ['DELETE', '/api/notifiche/push', 'genitore', async ({ account }) => { await n.togliPush(account); return vuota(); }],

    // ---- Domande allo specialista (LUC-163, LUC-197). Interruttori DOMANDE_SPECIALISTA e FAMIGLIA_PLUS. ----
    ['GET', '/api/domande/stato', 'genitore', ({ account }) => dom.stato(account)],
    ['POST', '/api/domande', 'genitore', async ({ account, corpo }) => creata(await dom.invia(account, corpo))],
    ['GET', '/api/domande', 'genitore', ({ account }) => dom.mie(account)],
    ['GET', '/api/domande/:id', 'genitore', ({ account, params }) => dom.leggi(account, params.id)],
    ['DELETE', '/api/domande/:id', 'genitore', async ({ account, params }) => { await dom.cancella(account, params.id); return vuota(); }],
    ['POST', '/api/domande/:id/consenso', 'genitore', ({ account, corpo, params }) => dom.consensoFaq(account, params.id, corpo)],
    ['GET', '/api/specialista/domande', 'specialista', () => dom.coda()],
    ['GET', '/api/specialista/domande/:id', 'specialista', ({ params }) => dom.apri(params.id)],
    ['POST', '/api/specialista/domande/:id/prendi', 'specialista', async ({ account, params }) => { await dom.prendi(account, params.id); return vuota(); }],
    ['POST', '/api/specialista/domande/:id/risposta', 'specialista', async ({ account, corpo, params }) => { await dom.rispondi(account, params.id, corpo); return vuota(); }],
    ['POST', '/api/specialista/domande/:id/rifiuta', 'specialista', async ({ account, corpo, params }) => { await dom.rifiuta(account, params.id, corpo); return vuota(); }],
    ['POST', '/api/specialista/domande/:id/bozza', 'specialista', async ({ params }) => { dom.richiediAccese(); return creata(await bz.nuovaRisposta(params.id)); }],
    // ---- Bozze IA (LUC-197): niente esce senza l'approvazione dello specialista ----
    ['GET', '/api/specialista/bozze', 'specialista', () => bz.elenco()],
    ['POST', '/api/specialista/bozze', 'specialista', async ({ corpo }) => creata(await bz.crea(corpo))],
    ['GET', '/api/specialista/bozze/:id', 'specialista', ({ params }) => bz.apri(params.id)],
    ['POST', '/api/specialista/bozze/:id', 'specialista', ({ account, corpo, params }) => bz.modifica(account, params.id, corpo)],
    ['POST', '/api/specialista/bozze/:id/approva', 'specialista', ({ account, corpo, params }) => bz.approva(account, params.id, corpo)],
    ['POST', '/api/specialista/bozze/:id/rifiuta', 'specialista', ({ account, corpo, params }) => bz.rifiuta(account, params.id, corpo)],
    ['GET', '/api/specialista/bozze/:id/esporta', 'specialista', ({ params }) => bz.esporta(params.id)],
    // Stop dell'IA per le risposte (docs/bozze-ia-specialista.md §1.6): la riaccende un amministratore.
    ['POST', '/api/moderazione/ia/riattiva', 'admin', ({ account }) => bz.riattiva(account)],

    // Richiesta di colloquio (§7): nessuna sessione, 3 richieste l'ora per IP.
    ['POST', '/api/colloqui', 'pubblico', async ({ corpo, ip }) => { await c.richiedi(corpo, ip); return creata({}); }],
    ['GET', '/api/colloqui/risposta', 'pubblico', async ({ query }) =>
      ({ stato: 303, intestazioni: { Location: (await c.risposta(query.get('token'))) ? COLLOQUIO_RISPOSTA : COLLOQUIO_LINK_NON_VALIDO } })],
    // Conferma di lettura dell'allerta (link nell'email del reperibile).
    ['GET', '/api/allerte/conferma', 'pubblico', async ({ query }) =>
      ({ stato: 303, intestazioni: { Location: `${config.urlCodaModeratori}#allerta-${(await p.confermaAllerta(query.get('token'))) ? 'letta' : 'non-valida'}` } })],
    ['GET', '/api/piazza/stato', 'pubblico', () => p.statoPiazza()],

    ['POST', '/api/iscrizione', 'pubblico', async ({ corpo, ip }) => { await p.richiediIscrizione(corpo, ip); return vuota(202); }],
    ['POST', '/api/accesso', 'pubblico', async ({ corpo, ip }) => { await p.richiediAccesso(corpo, ip); return vuota(202); }],
    ['GET', '/api/accesso/verifica', 'pubblico', async ({ query, ip }) => {
      const s = await p.verificaLink(query.get('token'), ip);
      if (!s) return { stato: 303, intestazioni: { Location: LINK_SCADUTO } };
      const dove = s.staff ? config.urlCodaModeratori : query.get('app') === 'genitori' ? DOPO_ACCESSO_APP : DOPO_ACCESSO;
      return { stato: 303, intestazioni: { Location: dove, 'Set-Cookie': cookie(config, s.token, s.maxAge) } };
    }],
    // Codice di 6 cifre dell'email, per l'app installata (AG1). Stessa sessione del link.
    ['POST', '/api/accesso/codice', 'pubblico', async ({ corpo, ip }) => {
      const s = await p.verificaCodice(corpo, ip);
      if (!s) return { stato: 422, corpo: { errore: 'codice_accesso_errato' } };
      return { stato: 200, corpo: await p.sessione(s.account), intestazioni: { 'Set-Cookie': cookie(config, s.token, s.maxAge) } };
    }],
    ['GET', '/api/sessione', 'genitore', ({ account }) => p.sessione(account)],
    ['POST', '/api/esci', 'genitore', async ({ account }) => {
      await p.esci(account);
      return { stato: 204, intestazioni: { 'Set-Cookie': cookie(config, '', 0) } };
    }],

    ['GET', '/api/account/dati', 'genitore', async ({ account }) => ({
      stato: 200, corpo: await p.esporta(account),
      intestazioni: { 'Content-Disposition': 'attachment; filename="piazza-i-miei-dati.json"' },
    })],
    ['POST', '/api/account/consensi', 'genitore', ({ account, corpo }) => p.consensi(account, corpo)],
    ['POST', '/api/account/nome', 'genitore', ({ account, corpo }) => p.cambiaNome(account, corpo)],
    ['DELETE', '/api/account', 'genitore', async ({ account }) => {
      await p.cancellaAccount(account);
      return { stato: 204, intestazioni: { 'Set-Cookie': cookie(config, '', 0) } };
    }],
    ['GET', '/api/account/messaggi', 'genitore', ({ account }) => p.messaggiDalTeam(account)],
    ['POST', '/api/account/revisioni', 'genitore', async ({ account, corpo }) => { await p.chiediRevisione(account, corpo.registro); return creata({}); }],

    ['GET', '/api/piazza/discussioni', 'genitore', ({ account, query }) => p.discussioni(account, query.get('argomento'), query.get('dopo'))],
    ['GET', '/api/piazza/discussioni/:id', 'genitore', ({ account, params }) => p.discussione(account, params.id)],
    ['POST', '/api/piazza/discussioni', 'genitore', async ({ account, corpo }) =>
      creata(await p.pubblica(account, { titolo: corpo.titolo, testo: corpo.testo, argomento: corpo.argomento, firma: corpo.firma, chiedi_persona: corpo.chiedi_persona }))],
    ['POST', '/api/piazza/discussioni/:id/risposte', 'genitore', async ({ account, corpo, params }) =>
      creata(await p.pubblica(account, { testo: corpo.testo, cita: corpo.cita, discussione_id: params.id, firma: corpo.firma, chiedi_persona: corpo.chiedi_persona }))],
    ['PATCH', '/api/piazza/messaggi/:id', 'genitore', ({ account, corpo, params }) => p.modifica(account, params.id, corpo)],
    ['DELETE', '/api/piazza/messaggi/:id', 'genitore', async ({ account, params }) => { await p.cancellaMessaggio(account, params.id); return vuota(); }],
    ['POST', '/api/piazza/messaggi/:id/segnalazioni', 'genitore', async ({ account, corpo, params }) => { await p.segnala(account, params.id, corpo); return creata({}); }],

    ['POST', '/api/moderazione/secondo-fattore', 'genitore', async ({ account, corpo, ip }) => { await p.secondoFattore(account, corpo.codice, ip); return vuota(); }],
    ['GET', '/api/moderazione/coda', 'team', ({ account }) => p.coda(account)],
    ['GET', '/api/moderazione/messaggi/:id', 'team', ({ account, params }) => p.apriMessaggio(account, params.id)],
    ['POST', '/api/moderazione/messaggi/:id/prendi', 'staff', async ({ account, params }) => { await p.prendiInCarico(account, params.id); return vuota(); }],
    ['POST', '/api/moderazione/messaggi/:id/passa', 'staff', async ({ account, params }) => { await p.passaAllPsicologo(account, params.id); return vuota(); }],
    ['POST', '/api/moderazione/discussioni/:id/chiusura', 'staff', async ({ account, corpo, params }) => { await p.chiusuraDiscussione(account, params.id, corpo); return vuota(); }],
    ['POST', '/api/moderazione/discussioni/:id/fissa', 'staff', async ({ account, corpo, params }) => { await p.fissaDiscussione(account, params.id, corpo); return vuota(); }],
    ['POST', '/api/moderazione/discussioni/:id/richiedi-chiusura', 'team', async ({ account, params }) => { await p.richiediChiusura(account, params.id); return creata({}); }],
    ['POST', '/api/moderazione/messaggi/:id/azione', 'staff', ({ account, corpo, params }) => p.azioneMessaggio(account, params.id, corpo)],
    ['POST', '/api/moderazione/messaggi/:id/chiudi', 'staff', async ({ account, corpo, params }) => { await p.chiudiSegnalazioni(account, params.id, corpo); return vuota(); }],
    ['POST', '/api/moderazione/account/:id/messaggio', 'staff', ({ account, corpo, params }) => p.messaggioPrivato(account, params.id, corpo)],
    ['POST', '/api/moderazione/account/:id/sospendi', 'staff', async ({ account, corpo, params }) => { await p.sospendi(account, params.id, corpo); return vuota(); }],
    ['POST', '/api/moderazione/account/:id/escludi', 'staff', async ({ account, corpo, params }) => { await p.escludi(account, params.id, corpo); return vuota(); }],
    ['POST', '/api/moderazione/account/:id/riattiva', 'staff', async ({ account, corpo, params }) => { await p.riattiva(account, params.id, corpo); return vuota(); }],
    ['POST', '/api/moderazione/account/:id/nascondi-tutti', 'staff', ({ account, corpo, params }) => p.nascondiTutti(account, params.id, corpo)],
    ['POST', '/api/moderazione/account/:id/nome', 'staff', ({ account, corpo, params }) => p.cambiaNomeDaModeratore(account, params.id, corpo)],
    ['POST', '/api/moderazione/account/:id/scrivi', 'team', async ({ account, corpo, params }) => { await p.scriviDaPsicologo(account, params.id, corpo); return creata({}); }],
    ['GET', '/api/moderazione/piazza', 'team', async () => ({ ...(await p.statoPiazza()), ...(await p.staff()) })],
    ['POST', '/api/moderazione/modalita', 'staff', ({ account, corpo }) => p.cambiaModalita(account, corpo)],
    ['POST', '/api/moderazione/iscrizioni', 'admin', ({ account, corpo }) => p.cambiaIscrizioni(account, corpo)],
    ['GET', '/api/moderazione/inviti', 'admin', () => p.inviti()],
    ['POST', '/api/moderazione/inviti', 'admin', async ({ account, corpo }) => creata(await p.creaInvito(account, corpo))],
    ['GET', '/api/moderazione/allerte', 'team', () => p.statoAllerte()],
    ['GET', '/api/moderazione/avvisi', 'team', () => p.avvisiAperti()],
    ['POST', '/api/moderazione/allerte/prova', 'staff', () => p.provaAllerte({ forza: true })],
    ['GET', '/api/moderazione/liste', 'team', () => p.liste()],
    ['POST', '/api/moderazione/liste', 'team', ({ account, corpo }) => p.cambiaListe(account, corpo)],
    ['GET', '/api/moderazione/revisioni', 'staff', () => p.revisioniInAttesa()],
    ['POST', '/api/moderazione/revisioni/:id', 'staff', async ({ account, corpo, params }) => { await p.decidiRevisione(account, params.id, corpo); return vuota(); }],
    ['GET', '/api/moderazione/registro', 'staff', ({ query }) => p.registro({ da: query.get('da'), a: query.get('a') })],
    ['GET', '/api/moderazione/report', 'staff', async ({ query }) => ({ ...await p.report(query.get('mese')), domande: await dom.report(query.get('mese')), bozze_ia: await bz.report(query.get('mese')) })],
    // App genitori (LUC-119)
    ['POST', '/api/moderazione/ritrovi', 'staff', async ({ account, corpo }) => creata(await p.creaRitrovo(account, corpo))],
    ['DELETE', '/api/moderazione/ritrovi/:id', 'staff', async ({ account, params }) => { await p.annullaRitrovo(account, params.id); return vuota(); }],
    ['GET', '/api/moderazione/feedback', 'admin', ({ query }) => p.feedbackProdotto({ mese: query.get('mese') ?? undefined })],
    ['GET', '/api/moderazione/pareri', 'admin', ({ query }) => par.riepilogo({ da: query.get('da') ?? undefined })],
    ['GET', '/api/moderazione/candidature', 'admin', () => cand.elenco()],
    ['POST', '/api/moderazione/candidature/:id', 'admin', ({ corpo, params }) => cand.aggiorna(params.id, corpo)],
  ].map(([metodo, percorso, accesso, fn]) => {
    const nomi = [];
    const re = new RegExp(`^${percorso.replace(/:([a-z]+)/g, (_, n) => { nomi.push(n); return PARAMETRI[n]; })}$`);
    return { metodo, re, nomi, accesso, fn };
  });
}

export async function creaApp({ db, config, posta }) {
  const piazza = new Piazza({ db, config, posta });
  const colloqui = new Colloqui({ db, config, posta });
  const contenuti = new Contenuti({ config });
  const push = await creaPush(config);
  const x = {
    legame: new Legame({ db, config }),
    vivo: new DalVivo({ config, piazza }),
    contenuti,
    candidature: new Candidature({ db, config, posta }),
    pareri: new Pareri({ db, config }),
    notifiche: new Notifiche({ db, config, posta, contenuti, push }),
    domande: new Domande({ db, config, piazza, posta }),
  };
  // Bozze IA (LUC-197): adattatore neutro, oggi solo la finta IA locale. Le domande chiedono la bozza all'invio.
  x.bozze = new Bozze({ db, config, ia: creaIa(config), domande: x.domande });
  x.domande.bozze = x.bozze;
  const tabella = rotte(piazza, colloqui, config, x);

  async function gestisci(req, res) {
    const url = new URL(req.url, 'http://piazza.local');
    const intestazioni = {
      'Content-Type': 'application/json; charset=utf-8',
      // Il service worker e i proxy non devono mettere in cache le risposte della Piazza (§4, LUC-17).
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Resource-Policy': 'same-origin',
    };
    if (config.cookieSecure) intestazioni['Strict-Transport-Security'] = 'max-age=31536000';
    // CORS solo per l'app Android sulle rotte del passaggio cifrato e dei pareri: senza cookie (nessun Allow-Credentials).
    const origine = req.headers.origin;
    if (CORS.test(url.pathname) && origine && config.originiApp.includes(origine)) {
      Object.assign(intestazioni, { 'Access-Control-Allow-Origin': origine, Vary: 'Origin', 'Cross-Origin-Resource-Policy': 'cross-origin' });
    }
    const rispondi = (stato, corpo, extra = {}) => {
      res.writeHead(stato, { ...intestazioni, ...extra });
      res.end(corpo === undefined ? '' : JSON.stringify(corpo));
    };
    const rispondiErrore = (stato, codice) => rispondi(stato, { errore: codice });

    try {
      if (req.method === 'OPTIONS') {
        if (!intestazioni['Access-Control-Allow-Origin']) return rispondiErrore(404, 'non_trovato');
        return rispondi(204, undefined, {
          'Access-Control-Allow-Methods': 'GET, POST, DELETE',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Lucciola',
          'Access-Control-Max-Age': '600',
        });
      }
      // Difesa CSRF (contratto): ogni richiesta che cambia dati è JSON e porta X-Lucciola: 1.
      // Un'altra origine non può aggiungere l'intestazione senza CORS, che qui non c'è.
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        if (req.headers['x-lucciola'] !== '1') return rispondiErrore(403, 'vietato');
        const tipo = req.headers['content-type'] || '';
        if (tipo && !tipo.startsWith('application/json')) return rispondiErrore(415, 'dati_non_validi');
      }
      const metodo = req.method === 'HEAD' ? 'GET' : req.method;
      const rotta = tabella.find((r) => r.metodo === metodo && r.re.test(url.pathname));
      if (!rotta) return rispondiErrore(404, 'non_trovato');
      // HEAD (anteprime dei link nelle email) non deve consumare il link di accesso.
      if (req.method === 'HEAD') return rispondi(200);
      const params = Object.fromEntries(rotta.nomi.map((n, i) => [n, url.pathname.match(rotta.re)[i + 1]]));
      const ip = (config.fidatiProxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '';
      const corpo = metodo === 'GET' ? {} : await leggiCorpo(req);
      let account = null;
      const token = rotta.accesso === 'legame' ? leggiBearer(req) : null;
      if (rotta.accesso !== 'pubblico' && rotta.accesso !== 'legame') {
        account = await piazza.autentica(leggiCookie(req));
        if (!account) return rispondiErrore(401, 'non_autenticato');
        if (rotta.accesso !== 'genitore') piazza.verificaStaff(account, rotta.accesso);
      }
      const r = await rotta.fn({ account, corpo, params, query: url.searchParams, ip, token });
      // Flusso dal vivo (Server-Sent Events): la risposta resta aperta.
      if (r && typeof r.flusso === 'function') {
        res.writeHead(200, { ...intestazioni, 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no' });
        return r.flusso(req, res);
      }
      if (r && typeof r.stato === 'number' && ('corpo' in r || 'intestazioni' in r)) return rispondi(r.stato, r.corpo, r.intestazioni);
      return rispondi(200, r);
    } catch (e) {
      if (e instanceof ErroreApi) return rispondi(e.stato, { errore: e.codice, ...e.extra });
      if (e?.code === '22P02') return rispondiErrore(404, 'non_trovato'); // valore non valido per il database
      console.error('[errore]', e);
      return rispondiErrore(500, 'generico');
    }
  }

  const server = createServer((req, res) => { gestisci(req, res); });
  server.on('close', () => x.vivo.ferma());
  return { server, piazza, colloqui, ...x };
}
