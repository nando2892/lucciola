// Web push della PWA dei genitori (docs/app-genitori-community.md §3.6). SPENTE finché il legale non dà parere
// positivo (R-16): con PUSH_ATTIVE diverso da 1 questo modulo non apre nessuna connessione.
// Le push passano dai servizi dei browser (Google, Apple, Mozilla, Microsoft), anche fuori dall'UE. Per questo si mandano
// SENZA contenuto: il service worker mostra un testo generico dal file dei testi ("C'è una novità su Lucciola") e
// carica il resto solo quando il genitore apre l'app. Nessun titolo, nessun indirizzo, niente sul figlio o sulla salute.
// Firma VAPID (RFC 8292) con node:crypto: nessuna libreria e nessun servizio di terze parti oltre al servizio push del browser.
import { createPrivateKey, sign } from 'node:crypto';

// Solo i servizi push dei browser: nessun altro indirizzo può essere usato come destinazione.
const SERVIZI = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/];

export function endpointValido(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.port && SERVIZI.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

const b64 = (b) => Buffer.from(b).toString('base64url');

// VAPID_CHIAVE: la chiave privata P-256 in formato JWK (la genera scripts/vapid.js). La chiave pubblica serve all'app.
export function chiaviVapid(jwk) {
  if (!jwk) return null;
  const k = typeof jwk === 'string' ? JSON.parse(jwk) : jwk;
  const privata = createPrivateKey({ key: k, format: 'jwk' });
  const pubblica = b64(Buffer.concat([Buffer.from([4]), Buffer.from(k.x, 'base64url'), Buffer.from(k.y, 'base64url')]));
  return { privata, pubblica };
}

export function firmaVapid(chiavi, endpoint, contatto, adesso = Date.now()) {
  const testa = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const corpo = b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(adesso / 1000) + 12 * 3600, sub: contatto }));
  const firma = sign('sha256', Buffer.from(`${testa}.${corpo}`), { key: chiavi.privata, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${testa}.${corpo}.${b64(firma)}, k=${chiavi.pubblica}`;
}

// invia(endpoint) → stato HTTP del servizio push. 404 e 410 = iscrizione scaduta, da cancellare.
export async function creaPush(config) {
  const chiavi = config.pushAttive ? chiaviVapid(config.vapidChiave) : null;
  if (!chiavi) return { attive: false, pubblica: null, invia: async () => { throw new Error('push spente'); } };
  const intestazioni = (endpoint) => ({ TTL: '86400', Urgency: 'low', 'Content-Length': '0', Authorization: firmaVapid(chiavi, endpoint, config.vapidContatto) });
  if (config.push === 'memoria') {
    const inviate = [];
    return { attive: true, pubblica: chiavi.pubblica, inviate, invia: async (endpoint) => { inviate.push({ endpoint, intestazioni: intestazioni(endpoint) }); return 201; } };
  }
  const https = await import('node:https');
  return {
    attive: true,
    pubblica: chiavi.pubblica,
    invia: (endpoint) => new Promise((ok, ko) => {
      if (!endpointValido(endpoint)) return ko(new Error('servizio push non ammesso'));
      const r = https.request(endpoint, { method: 'POST', headers: intestazioni(endpoint), timeout: 10_000 }, (res) => {
        res.resume();
        ok(res.statusCode);
      });
      r.on('timeout', () => r.destroy(new Error('timeout')));
      r.on('error', ko);
      r.end();
    }),
  };
}
