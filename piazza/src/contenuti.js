// Guide e notizie locali (docs/app-genitori-community.md §3-§4, roadmap §6.4 F4): un file JSON per contenuto in
// dati/guide/ e dati/notizie/, gli stessi per il sito e per l'app genitori. Si pubblica una volta sola.
// Il server li legge, scarta quelli incompleti (BL1, BL3, NL3) e nasconde quelli scaduti. Nessun contenuto segnaposto:
// una cartella vuota dà un elenco vuoto, e il sito mostra il messaggio onesto (NL4).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ErroreApi } from './servizio.js';
import { orarioItalia } from './orario.js';

export const REGIONI = ['abruzzo', 'basilicata', 'calabria', 'campania', 'emilia-romagna', 'friuli-venezia-giulia', 'lazio',
  'liguria', 'lombardia', 'marche', 'molise', 'piemonte', 'puglia', 'sardegna', 'sicilia', 'toscana', 'trentino-alto-adige',
  'umbria', 'valle-d-aosta', 'veneto'];
// Le 14 città metropolitane (NL1), con la loro regione.
export const CITTA = {
  bari: 'puglia', bologna: 'emilia-romagna', cagliari: 'sardegna', catania: 'sicilia', firenze: 'toscana', genova: 'liguria',
  messina: 'sicilia', milano: 'lombardia', napoli: 'campania', palermo: 'sicilia', 'reggio-calabria': 'calabria', roma: 'lazio',
  torino: 'piemonte', venezia: 'veneto',
};
export const TEMI = ['scuola-pdp', 'compiti', 'emozioni', 'strumenti'];

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{2,79}$/;
const testo = (v, max = 20000) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const url = (v) => typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v) && v.length <= 500;
const persona = (p) => p && testo(p.nome, 120) && testo(p.titolo, 120);
const passo = (p) => p && testo(p.chi, 120) && DATA.test(p.data ?? '');
// Contenuto nato da una bozza IA (LUC-197): si pubblica solo con l'approvazione dello specialista (data e firma), che
// arriva dal file esportato da bozze.js. Serve anche alla riga di trasparenza. Senza "ia" il contenuto è scritto a mano.
const PROFESSIONI = ['psicologo', 'logopedista', 'tnpee', 'npi'];
const iaApprovata = (ia) => ia == null || (ia.bozza === true && DATA.test(ia.approvata_il ?? '') && testo(ia.rivista_da?.nome, 120)
  && PROFESSIONI.includes(ia.rivista_da?.professione));
const piuMesi = (giorno, mesi) => {
  const d = new Date(`${giorno}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + mesi);
  return d.toISOString().slice(0, 10);
};

// BL1: autore verificabile (professionista con albo e link di verifica, oppure "Team Lucciola"), "Rivisto da" con albo
// (mai un agente), data, fonti, prossima revisione. BL3: registro editoriale dei passi 3-5 con nome e data.
function validaGuida(g, file) {
  const ok = SLUG.test(g.id ?? '') && testo(g.lingua, 5) && testo(g.titolo, 200)
    && Array.isArray(g.in_breve) && g.in_breve.length === 3 && g.in_breve.every((x) => testo(x, 300))
    && Array.isArray(g.sezioni) && g.sezioni.length > 0 && g.sezioni.every((s) => testo(s.titolo, 200) && Array.isArray(s.paragrafi) && s.paragrafi.every((p) => testo(p, 3000)))
    && Array.isArray(g.a_casa) && g.a_casa.every((x) => testo(x, 500))
    && testo(g.quando_specialista, 3000)
    && Array.isArray(g.fonti) && g.fonti.length > 0 && g.fonti.every((f) => testo(f.titolo, 300) && (f.url == null || url(f.url)))
    && Array.isArray(g.temi) && g.temi.length > 0 && g.temi.every((t) => TEMI.includes(t))
    && (g.autore?.team === true || (persona(g.autore) && testo(g.autore.albo, 200) && url(g.autore.verifica)))
    && persona(g.rivisto_da) && testo(g.rivisto_da.albo, 200) && url(g.rivisto_da.verifica)
    && DATA.test(g.pubblicata ?? '') && DATA.test(g.prossima_revisione ?? '') && (g.riletta == null || DATA.test(g.riletta))
    && testo(g.conflitto, 500) && typeof g.emotivo === 'boolean'
    && passo(g.registro?.linguaggio) && passo(g.registro?.scientifica) && passo(g.registro?.controllo)
    && iaApprovata(g.ia);
  if (!ok) console.error(`[contenuti] guida non pubblicata, campi mancanti o non validi: ${file}`);
  return ok;
}

// NL3: fonte con link a un ente pubblico o associazione, data, scadenza; controllata da una seconda persona (D7).
function validaNotizia(n, file) {
  const zona = n.zona === 'italia' || REGIONI.includes(n.zona) || n.zona in CITTA;
  const ok = SLUG.test(n.id ?? '') && testo(n.lingua, 5) && zona && testo(n.titolo, 200) && testo(n.testo, 3000)
    && testo(n.fonte?.nome, 200) && url(n.fonte?.url) && DATA.test(n.data ?? '') && DATA.test(n.scadenza ?? '')
    && n.scadenza >= n.data && passo(n.controllata) && iaApprovata(n.ia);
  if (!ok) console.error(`[contenuti] notizia non pubblicata, campi mancanti o non validi: ${file}`);
  return ok;
}

export class Contenuti {
  constructor({ config }) {
    this.cartella = config.cartellaDati;
    this.lingua = config.lingua || 'it';
    this.adesso = config.adesso || (() => new Date());
    this.cache = new Map();
  }

  // Legge una cartella e la tiene in memoria finché nessun file cambia.
  #leggi(nome, valida) {
    const dir = join(this.cartella, nome);
    if (!existsSync(dir)) return [];
    const file = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
    const firma = file.map((f) => `${f}:${statSync(join(dir, f)).mtimeMs}`).join('|');
    const c = this.cache.get(nome);
    if (c && c.firma === firma) return c.voci;
    const voci = [];
    const id = new Set();
    for (const f of file) {
      try {
        const v = JSON.parse(readFileSync(join(dir, f), 'utf8'));
        if (v.lingua !== this.lingua || !valida(v, f)) continue;
        if (id.has(v.id)) { console.error(`[contenuti] id ripetuto: ${v.id}`); continue; }
        id.add(v.id);
        voci.push(v);
      } catch {
        console.error(`[contenuti] file non leggibile: ${f}`);
      }
    }
    this.cache.set(nome, { firma, voci });
    return voci;
  }

  #oggi() {
    return orarioItalia(this.adesso()).giorno;
  }

  // Rilettura ogni 12 mesi: dopo 12 mesi senza rilettura compare l'avviso, dopo 18 la guida si toglie (§3.2).
  #guide() {
    const oggi = this.#oggi();
    return this.#leggi('guide', validaGuida)
      .filter((g) => g.pubblicata <= oggi)
      .map((g) => {
        const base = g.riletta ?? g.pubblicata;
        return { ...g, vecchia: piuMesi(base, 12) <= oggi, ritirata: piuMesi(base, 18) <= oggi };
      })
      .filter((g) => !g.ritirata)
      .sort((a, b) => (a.pubblicata < b.pubblicata ? 1 : a.pubblicata > b.pubblicata ? -1 : a.id.localeCompare(b.id)));
  }

  // GET /api/guide?tema=: elenco senza il testo intero.
  guide({ tema } = {}) {
    if (tema != null && !TEMI.includes(tema)) throw new ErroreApi(422, 'dati_non_validi');
    const voci = this.#guide().filter((g) => !tema || g.temi.includes(tema));
    return {
      guide: voci.map((g) => ({
        id: g.id, titolo: g.titolo, in_breve: g.in_breve, temi: g.temi, autore: g.autore.team ? { team: true } : { nome: g.autore.nome, titolo: g.autore.titolo },
        pubblicata: g.pubblicata, vecchia: g.vecchia,
      })),
    };
  }

  guida(id) {
    const g = this.#guide().find((x) => x.id === id);
    if (!g) throw new ErroreApi(404, 'non_trovato');
    const { registro, ritirata, ...pubblica } = g; // il registro editoriale resta interno (BL3)
    return { guida: pubblica };
  }

  // Notizie valide oggi (non scadute).
  #notizie() {
    const oggi = this.#oggi();
    return this.#leggi('notizie', validaNotizia)
      .filter((n) => n.data <= oggi && n.scadenza >= oggi)
      .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : a.id.localeCompare(b.id)));
  }

  // Una regione è accesa con almeno 2 notizie valide, una città con almeno 1 (NL4). Altrimenti la zona è spenta
  // e il sito mostra il messaggio onesto con le notizie da tutta Italia.
  zoneAccese() {
    const conta = {};
    for (const n of this.#notizie()) conta[n.zona] = (conta[n.zona] || 0) + 1;
    return {
      regioni: REGIONI.filter((r) => (conta[r] || 0) >= 2),
      citta: Object.keys(CITTA).filter((c) => (conta[c] || 0) >= 1),
    };
  }

  // GET /api/notizie?regione=&citta=: nessuna richiesta di posizione, la zona la sceglie il genitore (NL1).
  notizie({ regione, citta } = {}) {
    if (regione != null && !REGIONI.includes(regione)) throw new ErroreApi(422, 'dati_non_validi');
    if (citta != null && !(citta in CITTA)) throw new ErroreApi(422, 'dati_non_validi');
    const tutte = this.#notizie();
    const accese = this.zoneAccese();
    const vista = ({ controllata, lingua, ...n }) => n;
    const zona = (codice, accesa) => (codice ? { codice, accesa, notizie: accesa ? tutte.filter((n) => n.zona === codice).map(vista) : [] } : null);
    return {
      italia: tutte.filter((n) => n.zona === 'italia').map(vista),
      regione: zona(regione, accese.regioni.includes(regione)),
      citta: zona(citta, accese.citta.includes(citta)),
      zone_accese: accese,
    };
  }

  // Per l'email settimanale e le push: cosa è uscito dal giorno dato (compreso).
  novita(dal, { temi = [], regione = null, citta = null } = {}) {
    const guide = this.#guide().filter((g) => g.pubblicata >= dal && (temi.length === 0 || g.temi.some((t) => temi.includes(t))));
    const accese = this.zoneAccese();
    const zone = ['italia', accese.regioni.includes(regione) ? regione : null, accese.citta.includes(citta) ? citta : null].filter(Boolean);
    const notizie = this.#notizie().filter((n) => n.data >= dal && zone.includes(n.zona));
    return { guide, notizie };
  }
}
