// App genitori (LUC-119): feedback (FB1-FB3, FB9), pareri dei bambini (FB6), guide e notizie (BL1, NL1-NL4),
// candidature (PR2-PR3), notifiche (AG6, BL4), accesso dall'app installata, export e cancellazione (AG9), due account (AG10).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, verify, createPublicKey } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { avviaAmbiente, CONSENSI } from './aiuto.js';
import { t } from '../src/testi.js';

// Sabato 12 dicembre 2026, 10:00 in Italia.
const SABATO = () => new Date('2026-12-12T09:00:00Z');

function cartellaDati() {
  const dir = mkdtempSync(join(tmpdir(), 'lucciola-dati-'));
  mkdirSync(join(dir, 'guide'));
  mkdirSync(join(dir, 'notizie'));
  return dir;
}
const scrivi = (dir, sotto, id, dati) => writeFileSync(join(dir, sotto, `${id}.it.json`), JSON.stringify({ id, lingua: 'it', ...dati }));
const PERSONA = { nome: 'Dott.ssa Prova', titolo: 'Psicologa', albo: 'Ordine degli Psicologi del Lazio n. 1', verifica: 'https://ordine.example/verifica' };
const guida = (extra = {}) => ({
  titolo: 'Il PDP spiegato semplice', in_breve: ['Uno', 'Due', 'Tre'], sezioni: [{ titolo: 'Cos\'è', paragrafi: ['Un piano.'] }],
  a_casa: ['Leggere insieme'], quando_specialista: 'Se hai un dubbio, parlane con il pediatra.', fonti: [{ titolo: 'L. 170/2010' }],
  temi: ['scuola-pdp'], autore: { team: true }, rivisto_da: PERSONA, pubblicata: '2026-12-10', prossima_revisione: '2027-09-01',
  conflitto: 'Nessun conflitto', emotivo: false,
  registro: { linguaggio: { chi: 'Giorgio', data: '2026-12-01' }, scientifica: { chi: 'Paolo', data: '2026-12-03' }, controllo: { chi: 'Sara', data: '2026-12-04' } },
  ...extra,
});
const notizia = (zona, extra = {}) => ({
  zona, titolo: `Incontro gratuito (${zona})`, testo: 'Incontro gratuito per i genitori.', fonte: { nome: 'AID', url: 'https://aid.example/evento' },
  data: '2026-12-09', scadenza: '2026-12-31', controllata: { chi: 'Giorgio', data: '2026-12-08' }, ...extra,
});

test('feedback: Lista A → P0 nella coda dei moderatori con allerta; il team prodotto non lo vede e i dati sono coperti', async () => {
  const amb = await avviaAmbiente({ cartellaDati: cartellaDati() });
  try {
    const a = await amb.iscrivi('fb@esempio.it', 'Genitore Fb');
    const ok = await a.post('/api/feedback', { categoria: 'giochi', valutazione: 'migliorare', testo: 'Il gioco bdpq è lento. Mia figlia Giulia va alla scuola Manzoni, scrivete a fb@esempio.it', ricontatto: true, versione: '1.2.0', sistema: 'android' });
    assert.deepEqual([ok.status, ok.body.rischio], [201, false]);
    // FB1: valori fissi, testo al massimo 500 caratteri, nessun campo in più.
    for (const c of [{ categoria: 'x', valutazione: 'mi_piace' }, { categoria: 'lu', valutazione: 'mi_piace', testo: 'a'.repeat(501) },
      { categoria: 'lu', valutazione: 'mi_piace', telefono: '3331234567' }, { categoria: 'lu', valutazione: 'bello' }]) {
      assert.equal((await a.post('/api/feedback', c)).status, 422);
    }
    const p0 = await a.post('/api/feedback', { categoria: 'altro', valutazione: 'non_funziona', testo: 'non ce la faccio più, voglio morire', ricontatto: false });
    assert.deepEqual([p0.status, p0.body.rischio], [201, true]); // il sito mostra subito il riquadro di Reg. §5.2
    assert.ok(amb.posta.inviate.some((m) => m.a === 'reperibile@lucciola.test' && m.testo.includes(`#feedback=${p0.body.id}`)));
    assert.equal(amb.posta.inviate.some((m) => m.testo.includes('morire')), false); // mai il testo nell'email
    const mod = await amb.staff('mod-fb@lucciola.test');
    await mod.secondoFattore();
    const voce = (await mod.get('/api/moderazione/coda')).body.coda.find((v) => v.feedback_id === p0.body.id);
    assert.equal(voce.priorita, 'P0');
    assert.equal(voce.feedback.testo, null); // contenuto forte: si apre con un clic
    assert.equal(voce.feedback.autore.id, a.id); // si contatta il genitore anche con ricontatto = no (FB9)
    assert.equal((await mod.get(`/api/moderazione/messaggi/${p0.body.id}`)).body.testo, 'non ce la faccio più, voglio morire');
    // Stessi tempi dei P0: "Prendo io" e controllo dei 30 minuti.
    await amb.db.query(`update segnalazione set creata_il = now() - interval '31 minutes' where feedback_id = $1`, [p0.body.id]);
    assert.deepEqual(await amb.piazza.controllaP0(), [{ feedback_id: p0.body.id, tipo: 'p0_30' }]);
    assert.equal((await mod.post(`/api/moderazione/messaggi/${p0.body.id}/prendi`)).status, 204);
    // Il team prodotto (amministratore): niente P0, dati coperti, email solo con "posso ricontattarti".
    const admin = await amb.staff('admin-fb@lucciola.test', 'amministratore', 'Responsabile');
    await admin.secondoFattore();
    const prodotto = (await admin.get('/api/moderazione/feedback')).body.feedback;
    assert.deepEqual(prodotto.map((f) => f.id), [ok.body.id]);
    assert.equal(prodotto[0].email, 'fb@esempio.it');
    assert.doesNotMatch(prodotto[0].testo, /Giulia|Manzoni|fb@esempio/);
    assert.match(prodotto[0].testo, /bdpq è lento/);
    // Un moderatore non vede la vista prodotto.
    assert.equal((await mod.get('/api/moderazione/feedback')).status, 403);
  } finally {
    await amb.chiudi();
  }
});

test('AG10 e FB3: un genitore non vede né cancella i feedback di un altro; export e cancellazione completi', async () => {
  const amb = await avviaAmbiente({ cartellaDati: cartellaDati(), adesso: SABATO });
  try {
    const a = await amb.iscrivi('due-a@esempio.it', 'Genitore Duea');
    const b = await amb.iscrivi('due-b@esempio.it', 'Genitore Dueb');
    const f = await a.post('/api/feedback', { categoria: 'piazza', valutazione: 'mi_piace', testo: 'Bella la Piazza' });
    await a.post('/api/notifiche', { regione_notizie: 'lazio', citta_notizie: 'roma', canale_email: true, temi: ['compiti'] });
    assert.deepEqual((await b.get('/api/feedback')).body, { feedback: [] });
    assert.equal((await b.del(`/api/feedback/${f.body.id}`)).status, 404);
    assert.equal((await b.get('/api/notifiche')).body.preferenze.regione_notizie, null);
    const datiB = (await b.get('/api/account/dati')).body;
    assert.deepEqual([datiB.feedback, datiB.preferenze, datiB.iscrizioni_push], [[], null, []]);
    // Export di a: feedback e preferenze ci sono.
    const datiA = (await a.get('/api/account/dati')).body;
    assert.equal(datiA.feedback[0].testo, 'Bella la Piazza');
    assert.deepEqual([datiA.preferenze.regione_notizie, datiA.preferenze.citta_notizie, datiA.preferenze.temi], ['lazio', 'roma', ['compiti']]);
    // Cancellazione del feedback dal genitore, poi dell'account: non resta niente.
    assert.equal((await a.del(`/api/feedback/${f.body.id}`)).status, 204);
    await a.post('/api/feedback', { categoria: 'lu', valutazione: 'mi_piace' });
    assert.equal((await a.del('/api/account')).status, 204);
    for (const tab of ['feedback', 'preferenza', 'iscrizione_push', 'invio_notifica']) {
      assert.equal((await amb.db.query(`select count(*)::int n from ${tab} where account_id = $1`, [a.id])).rows[0].n, 0, tab);
    }
  } finally {
    await amb.chiudi();
  }
});

test('FB6: pareri dei bambini solo come conteggi anonimi di settimane finite', async () => {
  const amb = await avviaAmbiente({ adesso: SABATO });
  try {
    const c = amb.client();
    const corpo = { settimana: '2026-11-30', fascia: '6-8', conteggi: [{ attivita: 'game:bdpq', domanda: 'piaciuto', risposta: 'si', numero: 3 }] };
    assert.equal((await c.post('/api/pareri', corpo)).status, 201);
    assert.equal((await c.post('/api/pareri', corpo)).status, 201);
    const righe = (await amb.db.query('select * from parere')).rows;
    assert.equal(righe.length, 1);
    assert.equal(righe[0].numero, 6); // si sommano: due invii non si distinguono
    // Settimana in corso, giorno non lunedì, identificativi, testo libero, risposte fuori lista: no.
    for (const x of [{ ...corpo, settimana: '2026-12-07' }, { ...corpo, settimana: '2026-12-01' }, { ...corpo, dispositivo: 'abc' },
      { ...corpo, conteggi: [{ ...corpo.conteggi[0], testo: 'bello' }] }, { ...corpo, conteggi: [{ ...corpo.conteggi[0], risposta: 'giusto' }] },
      { ...corpo, fascia: '7' }, { ...corpo, conteggi: [{ ...corpo.conteggi[0], numero: 8 }] }]) {
      assert.equal((await c.post('/api/pareri', x)).status, 422, JSON.stringify(x));
    }
    // Nessun log con IP o ora.
    assert.equal((await amb.db.query('select count(*)::int n from log_tecnico')).rows[0].n, 0);
  } finally {
    await amb.chiudi();
  }
});

test('guide e notizie: solo complete e non scadute; zone accese con notizie vere; registro editoriale non pubblico', async () => {
  const dir = cartellaDati();
  scrivi(dir, 'guide', 'pdp-spiegato', guida());
  scrivi(dir, 'guide', 'senza-revisore', guida({ rivisto_da: undefined }));
  scrivi(dir, 'guide', 'vecchia', guida({ pubblicata: '2025-11-01' }));
  scrivi(dir, 'guide', 'ritirata', guida({ pubblicata: '2025-05-01' }));
  scrivi(dir, 'guide', 'futura', guida({ pubblicata: '2027-01-10' }));
  scrivi(dir, 'notizie', 'italia-1', notizia('italia'));
  scrivi(dir, 'notizie', 'lazio-1', notizia('lazio'));
  scrivi(dir, 'notizie', 'lazio-2', notizia('lazio'));
  scrivi(dir, 'notizie', 'puglia-1', notizia('puglia'));
  scrivi(dir, 'notizie', 'roma-1', notizia('roma'));
  scrivi(dir, 'notizie', 'scaduta', notizia('italia', { scadenza: '2026-12-01', data: '2026-11-01' }));
  scrivi(dir, 'notizie', 'senza-fonte', notizia('italia', { fonte: { nome: 'x' } }));
  const amb = await avviaAmbiente({ cartellaDati: dir, adesso: SABATO });
  try {
    const c = amb.client(); // pubbliche, come nel sito
    const g = (await c.get('/api/guide')).body.guide;
    assert.deepEqual(g.map((x) => x.id), ['pdp-spiegato', 'vecchia']);
    assert.equal(g.find((x) => x.id === 'vecchia').vecchia, true);
    const una = (await c.get('/api/guide/pdp-spiegato')).body.guida;
    assert.equal(una.rivisto_da.nome, 'Dott.ssa Prova');
    assert.equal(una.registro, undefined);
    assert.equal((await c.get('/api/guide/ritirata')).status, 404);
    assert.equal((await c.get('/api/guide?tema=compiti')).body.guide.length, 0);
    const n = (await c.get('/api/notizie?regione=lazio&citta=roma')).body;
    assert.deepEqual(n.italia.map((x) => x.id), ['italia-1']);
    assert.deepEqual([n.regione.accesa, n.regione.notizie.length, n.citta.accesa], [true, 2, true]);
    assert.equal(n.italia[0].controllata, undefined);
    const p = (await c.get('/api/notizie?regione=puglia')).body;
    assert.deepEqual([p.regione.accesa, p.regione.notizie], [false, []]); // una sola notizia: zona spenta (NL4)
    assert.deepEqual(p.zone_accese, { regioni: ['lazio'], citta: ['roma'] });
    assert.equal((await c.get('/api/notizie?citta=lecce')).status, 422); // solo città metropolitane (NL1)
  } finally {
    await amb.chiudi();
  }
});

test('candidature: 6 campi, mai dati di pazienti, conferma a chi si candida; accettata solo con la lista di controllo', async () => {
  const amb = await avviaAmbiente({ candidatureEmail: ['team@lucciola.test'] });
  try {
    const c = amb.client();
    const base = { nome: 'Anna Bianchi', professione: 'logopedista', albo: 'Albo dei Logopedisti n. 1234', regione: 'toscana',
      email: 'Anna@Esempio.it', consensi: { informativa: t('versione.informativa.candidatura'), regole: t('versione.regole.professionisti') } };
    assert.equal((await c.post('/api/candidature', { ...base, messaggio: 'Lavoro con bambini con DSA da 10 anni.' })).status, 201);
    assert.ok(amb.posta.inviate.some((m) => m.a === 'team@lucciola.test'));
    assert.ok(amb.posta.inviate.some((m) => m.a === 'anna@esempio.it'));
    assert.equal((await c.post('/api/candidature', { ...base, telefono: '3331234567' })).status, 422);
    assert.equal((await c.post('/api/candidature', { ...base, messaggio: 'Seguo Marco, mio figlio si chiama Luca, tel 3331234567' })).body.errore, 'messaggio_con_dati');
    assert.equal((await c.post('/api/candidature', { ...base, professione: 'tutor_dsa' })).body.errore, 'professione_non_ammessa');
    assert.equal((await c.post('/api/candidature', { ...base, consensi: { informativa: t('versione.informativa.candidatura') } })).body.errore, 'consenso_mancante');
    const admin = await amb.staff('admin-cand@lucciola.test', 'amministratore', 'Responsabile');
    await admin.secondoFattore();
    const [cand] = (await admin.get('/api/moderazione/candidature')).body.candidature;
    assert.equal((await admin.post(`/api/moderazione/candidature/${cand.id}`, { stato: 'accettata', verifica_albo: true })).status, 409);
    const ok = await admin.post(`/api/moderazione/candidature/${cand.id}`, { stato: 'accettata', verifica_albo: true, verifica_identita: true, accordo_firmato: true });
    assert.equal(ok.body.stato, 'accettata');
    // Senza destinatario il modulo è chiuso.
    amb.config.candidatureEmail = [];
    assert.equal((await amb.client().post('/api/candidature', base)).status, 503);
  } finally {
    await amb.chiudi();
  }
});

test('notifiche: spente di default, push spente senza parere del legale, email settimanale con limiti e disattivazione in un tocco', async () => {
  const dir = cartellaDati();
  scrivi(dir, 'guide', 'pdp-spiegato', guida());
  scrivi(dir, 'notizie', 'italia-1', notizia('italia'));
  let adesso = SABATO;
  const amb = await avviaAmbiente({ cartellaDati: dir, adesso: () => adesso() });
  try {
    const a = await amb.iscrivi('notif@esempio.it', 'Genitore Notif');
    const n = (await a.get('/api/notifiche')).body;
    assert.deepEqual(n.preferenze, { regione_notizie: null, citta_notizie: null, canale_app: false, canale_email: false, canale_push: false, temi: [], notizie: false });
    assert.deepEqual(n.push, { disponibili: false, chiave: null, iscrizioni: 0 });
    assert.equal((await a.post('/api/notifiche', { canale_push: true })).body.errore, 'push_spente');
    assert.equal((await a.post('/api/notifiche/push', { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'a'.repeat(87), auth: 'b'.repeat(22) } })).status, 503);
    assert.equal((await a.post('/api/notifiche', { citta_notizie: 'lecce' })).status, 422);
    assert.equal((await a.post('/api/notifiche', { regione_notizie: 'puglia', citta_notizie: 'roma' })).status, 422);
    // Senza scelta del genitore nessuna email.
    assert.deepEqual(await amb.app.notifiche.settimanale(), { inviate: 0 });
    await a.post('/api/notifiche', { canale_email: true, temi: ['scuola-pdp'], notizie: true });
    // Mai tra le 21 e le 8.
    adesso = () => new Date('2026-12-12T21:30:00Z');
    assert.deepEqual(await amb.app.notifiche.settimanale(), { inviate: 0 });
    adesso = SABATO;
    assert.deepEqual(await amb.app.notifiche.settimanale(), { inviate: 1 });
    const email = amb.posta.inviate.at(-1);
    assert.equal(email.oggetto, t('notifiche.email.oggetto'));
    assert.match(email.testo, /Il PDP spiegato semplice/);
    assert.doesNotMatch(email.testo, /figli|dislessi|diagnos/i); // testo generico
    // Una volta a settimana.
    assert.deepEqual(await amb.app.notifiche.settimanale(), { inviate: 0 });
    // Disattivazione in un tocco dal link dell'email.
    const token = email.testo.match(/disattiva\?token=([\w-]+)/)[1];
    const r = await amb.client().get(`/api/notifiche/disattiva?token=${token}`);
    assert.equal(r.headers.get('location'), '/#genitori/email-disattivate');
    assert.equal((await a.get('/api/notifiche')).body.preferenze.canale_email, false);
  } finally {
    await amb.chiudi();
  }
});

test('push (solo con PUSH_ATTIVE): senza contenuto, firma VAPID valida, al massimo 1 al giorno, solo verso i servizi push', async () => {
  const dir = cartellaDati();
  scrivi(dir, 'guide', 'pdp-spiegato', guida({ pubblicata: '2026-12-12' }));
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const amb = await avviaAmbiente({ cartellaDati: dir, adesso: SABATO, pushAttive: true, push: 'memoria', vapidChiave: privateKey.export({ format: 'jwk' }) });
  try {
    const a = await amb.iscrivi('push@esempio.it', 'Genitore Push');
    const n = (await a.get('/api/notifiche')).body;
    assert.equal(n.push.disponibili, true);
    assert.equal(n.push.chiave.length, 87);
    const keys = { p256dh: 'a'.repeat(87), auth: 'b'.repeat(22) };
    assert.equal((await a.post('/api/notifiche/push', { endpoint: 'https://attaccante.example/x', keys })).status, 422);
    assert.equal((await a.post('/api/notifiche/push', { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys })).status, 201);
    await a.post('/api/notifiche', { canale_push: true, temi: ['scuola-pdp'] });
    assert.deepEqual(await amb.app.notifiche.inviaPush(), { inviate: 1 });
    assert.deepEqual(await amb.app.notifiche.inviaPush(), { inviate: 0 }); // al massimo 1 al giorno
    const [p] = amb.app.notifiche.push.inviate;
    assert.equal(p.intestazioni['Content-Length'], '0'); // nessun contenuto: niente titoli né dati verso i servizi push
    const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(p.intestazioni.Authorization);
    const [h, c, s] = jwt.split('.');
    assert.equal(JSON.parse(Buffer.from(c, 'base64url')).aud, 'https://fcm.googleapis.com');
    const pub = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: Buffer.from(k, 'base64url').subarray(1, 33).toString('base64url'), y: Buffer.from(k, 'base64url').subarray(33).toString('base64url') }, format: 'jwk' });
    assert.ok(verify('sha256', Buffer.from(`${h}.${c}`), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
    // Spegnere le push cancella le iscrizioni.
    await a.post('/api/notifiche', { canale_push: false });
    assert.equal((await a.get('/api/notifiche')).body.push.iscrizioni, 0);
  } finally {
    await amb.chiudi();
  }
});

test('accesso dall\'app installata: codice di 6 cifre, una volta, 5 tentativi; il link con app=genitori porta all\'app', async () => {
  const amb = await avviaAmbiente();
  try {
    const c = amb.client();
    assert.equal((await c.post('/api/iscrizione', { email: 'pwa@esempio.it', nome: 'Genitore Pwa', consensi: CONSENSI, app: 'genitori' })).status, 202);
    const email = amb.posta.inviate.at(-1);
    const codice = email.testo.match(/codice: (\d{6})/)[1];
    assert.match(email.testo, /app=genitori/);
    // Un codice sbagliato non entra; quello giusto sì, una volta sola.
    assert.equal((await c.post('/api/accesso/codice', { email: 'pwa@esempio.it', codice: codice === '000000' ? '111111' : '000000' })).status, 422);
    const ok = await c.post('/api/accesso/codice', { email: 'PWA@esempio.it', codice });
    assert.equal(ok.status, 200);
    assert.match(ok.setCookie, /HttpOnly/);
    assert.equal(ok.body.genitore.nome, 'Genitore Pwa');
    assert.equal((await c.get('/api/sessione')).status, 200);
    assert.equal((await amb.client().post('/api/accesso/codice', { email: 'pwa@esempio.it', codice })).status, 422);
    // Link con app=genitori → app per i genitori.
    const d = amb.client();
    await d.post('/api/accesso', { email: 'pwa@esempio.it', app: 'genitori' });
    const v = await d.get(`/api/accesso/verifica?token=${amb.ultimoLink('pwa@esempio.it')}&app=genitori`);
    assert.equal(v.headers.get('location'), '/genitori/#oggi/benvenuto');
    // Dopo 5 tentativi sbagliati il codice non vale più, anche quello giusto.
    await d.post('/api/accesso', { email: 'pwa@esempio.it' });
    const giusto = amb.posta.inviate.at(-1).testo.match(/codice: (\d{6})/)[1];
    const sbagliato = giusto === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) await amb.client().post('/api/accesso/codice', { email: 'pwa@esempio.it', codice: sbagliato });
    assert.equal((await amb.client().post('/api/accesso/codice', { email: 'pwa@esempio.it', codice: giusto })).status, 422);
    // Il link della stessa email invece vale ancora.
    assert.equal((await amb.client().get(`/api/accesso/verifica?token=${amb.ultimoLink('pwa@esempio.it')}`)).headers.get('location'), '/#genitori/benvenuto');
    assert.equal((await d.post('/api/accesso', { email: 'pwa@esempio.it', app: 'altro' })).status, 422);
  } finally {
    await amb.chiudi();
  }
});
