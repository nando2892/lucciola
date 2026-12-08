// Configurazione da variabili d'ambiente. Nessun valore segreto nel codice.
export function leggiConfig(env = process.env) {
  const lista = (v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
  const urlSito = (env.URL_SITO || 'http://localhost:8787').replace(/\/$/, '');
  return {
    databaseUrl: env.DATABASE_URL || 'pglite://./var/db',
    porta: Number(env.PORT || 8787),
    // Indirizzo pubblico del sito: i link nelle email puntano a <URL_SITO>/api/accesso/verifica?token=...
    urlSito,
    // Pagina della coda dei moderatori (link nelle allerte e destinazione dello staff dopo l'accesso).
    urlCodaModeratori: env.URL_CODA || `${urlSito}/moderazione/`,
    linkPsicologia: env.LINK_PSICOLOGIA || '/#psicologia',
    cookieSecure: env.COOKIE_SECURE !== 'false',
    fidatiProxy: env.FIDATI_PROXY === '1',
    posta: env.POSTA || 'file', // file | smtp | memoria
    smtpUrl: env.SMTP_URL || '',
    mittente: env.POSTA_MITTENTE || 'Lucciola <piazza@localhost>',
    cartellaPosta: env.CARTELLA_POSTA || './var/posta',
    // Allerte (§2 Moderatore 5, 5a): il reperibile per Lista A e motivo 5; se nessuno preme "Prendo io"
    // entro 30 minuti il secondo di turno e il responsabile della moderazione; a 60 minuti di nuovo il responsabile.
    reperibili: lista(env.REPERIBILI_EMAIL),
    secondiDiTurno: lista(env.SECONDI_TURNO_EMAIL),
    responsabili: lista(env.RESPONSABILI_EMAIL),
    // Avviso allo Specialista quando un moderatore gli passa un caso (regolamento §5.2 punto 3). Nessun testo nell'email.
    // PSICOLOGI_EMAIL è il nome di prima (LUC-197): vale ancora se SPECIALISTI_EMAIL manca.
    specialisti: lista(env.SPECIALISTI_EMAIL ?? env.PSICOLOGI_EMAIL),
    // Canali delle allerte (canali-avviso.js): email al reperibile (Titolare o socio) e una riga nel log.
    canaliAvviso: lista(env.CANALI_AVVISO || 'email,log'),
    // Moderazione IA prima della pubblicazione (LUC-196): finta (regole locali, per le prove) · spenta (tutto trattenuto).
    // Il fornitore vero (UE, contratto GDPR) arriva dopo la scelta del legale e del Titolare. Oltre il tempo massimo
    // il messaggio resta trattenuto.
    moderazioneIa: env.MODERAZIONE_IA || 'finta',
    timeoutIaMs: Number(env.TIMEOUT_IA_MS || 10000),
    minutiP0Secondo: Number(env.MINUTI_P0_SECONDO || 30),
    minutiP0Responsabile: Number(env.MINUTI_P0_RESPONSABILE || 60),
    // Richiesta di colloquio (§7): indirizzo del professionista che riceve le richieste. Vuoto = modulo chiuso.
    colloquiEmail: lista(env.COLLOQUI_EMAIL),
    maxMessaggiOra: Number(env.MAX_MESSAGGI_ORA || 10),
    primiMessaggiInRevisione: Number(env.PRIMI_MESSAGGI_IN_REVISIONE || 3),
    // Versioni di regolamento e informativa: di default quelle del file dei testi (versione.*).
    versioni: {},
    durataSessioneGenitoreGiorni: 30,
    durataSessioneStaffOre: 12,
    fileCancellazioni: env.FILE_CANCELLAZIONI || './var/cancellazioni.log',
    // ---- App genitori (LUC-119) ----
    // Origini dell'app Android (Capacitor): CORS solo per il passaggio cifrato e i pareri dei bambini, senza cookie.
    originiApp: lista(env.ORIGINI_APP || 'https://localhost,capacitor://localhost'),
    // Guide e notizie: dati/guide/*.json e dati/notizie/*.json, gli stessi file del sito (F4).
    cartellaDati: env.CARTELLA_DATI || new URL('../../dati/', import.meta.url).pathname,
    // Ritrovo (§1.3): acceso solo con 5 moderatori + 1 riserva (D3, R-8). Spento di default.
    ritrovo: env.RITROVO === '1',
    // Candidature dei professionisti (PR2): chi le riceve. Vuoto = modulo chiuso (503).
    candidatureEmail: lista(env.CANDIDATURE_EMAIL),
    // D2 (c): senza decisione del Titolare solo le professioni con un Albo da verificare.
    // Gli stessi valori delle <option> di professionisti.html (psicologo comprende gli psicoterapeuti).
    professioniAmmesse: lista(env.PROFESSIONI_AMMESSE || 'psicologo,logopedista,tnpee,npi'),
    // Email settimanale (con il fornitore SMTP UE dopo D1) e giorno della settimana (1 lunedì … 7 domenica).
    emailSettimanale: env.EMAIL_SETTIMANALE !== 'false',
    giornoEmailSettimanale: Number(env.GIORNO_EMAIL_SETTIMANALE || 6),
    percorsoAppGenitori: env.PERCORSO_APP_GENITORI || '/genitori/',
    // Web push: SPENTE finché il legale non dà parere positivo (R-16). VAPID_CHIAVE = JWK della chiave privata (scripts/vapid.js).
    pushAttive: env.PUSH_ATTIVE === '1',
    push: env.PUSH || 'https', // https · memoria (test)
    vapidChiave: env.VAPID_CHIAVE || '',
    vapidContatto: env.VAPID_CONTATTO || 'mailto:privacy@localhost',
    // ---- Lucciola Famiglia (LUC-159) ----
    // famigliaPlus: gli extra per le famiglie. Nella prova attivo per tutti; serve solo a renderli a pagamento più avanti.
    famigliaPlus: env.FAMIGLIA_PLUS !== '0',
    // Domande allo specialista: SPENTE finché lo specialista D3(a) non è nominato. `npm run dev` le accende in locale.
    // DOMANDE_PSICOLOGO è il nome di prima (LUC-197).
    domandeSpecialista: (env.DOMANDE_SPECIALISTA ?? env.DOMANDE_PSICOLOGO) === '1',
    domandeAlMese: Number(env.DOMANDE_AL_MESE || 2),
    // Tempo di risposta (decisione del Titolare, 8 dic: entro 3 giorni). Ore dall'invio; la Lista B (caso delicato) prima.
    oreRispostaDomande: { normale: Number(env.ORE_RISPOSTA_DOMANDE || 72), delicata: Number(env.ORE_RISPOSTA_DELICATE || 24) },
    // Per mantenere i 3 giorni (LUC-181): ore dall'invio senza risposta. Promemoria agli specialisti (SPECIALISTI_EMAIL), poi
    // la domanda passa anche al sostituto, con avviso al responsabile della moderazione. Per le delicate stessa proporzione
    // sulle loro 24 ore (16 e 20 ore). Nessun testo della domanda nelle email.
    orePromemoria: Number(env.ORE_PROMEMORIA || 48),
    oreSostituto: Number(env.ORE_SOSTITUTO || 60),
    sostitutiSpecialista: lista(env.SOSTITUTI_SPECIALISTA_EMAIL ?? env.SOSTITUTI_PSICOLOGO_EMAIL),
    // Bozze IA per lo specialista (LUC-197): finta (IA locale di prova, predefinita) o spenta. Nessun fornitore e nessuna
    // chiave in questa fase: un altro valore ferma l'avvio (ia.js).
    ia: env.IA || 'finta',
    // Provvisorio: le regole definitive di conservazione arrivano da Elena (LUC-160).
    conservazioneDomandeMesi: Number(env.CONSERVAZIONE_DOMANDE_MESI || 12),
  };
}
