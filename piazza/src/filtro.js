// Filtro prima della pubblicazione (LUC-8 §2.3 e §5.1).
// Non blocca e non decide mai da solo: segnala soltanto. Decide sempre una persona.
import { readFileSync } from 'node:fs';

const LISTE = JSON.parse(readFileSync(new URL('../config/liste-filtro.json', import.meta.url), 'utf8'));

// Abbreviazioni comuni nei messaggi scritti di fretta.
const ABBREVIAZIONI = { nn: 'non', x: 'per', ke: 'che', xke: 'perche', xche: 'perche' };

export function normalizza(testo) {
  return testo
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/([a-z])\1{2,}/g, '$1') // "nooo" → "no", "sparireee" → "sparire"
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((t) => ABBREVIAZIONI[t] ?? t);
}

// Distanza di Damerau-Levenshtein ristretta (errori di battitura e lettere scambiate).
function distanza(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// Le parole corte devono essere esatte: con un errore ammesso "botte" troverebbe "notte".
function parolaUguale(parola, modello, minimoFuzzy) {
  if (parola === modello) return true;
  return modello.length >= minimoFuzzy && distanza(parola, modello) <= 1;
}

function iniziaCon(parola, radice, minimoFuzzy) {
  if (parola.startsWith(radice)) return true;
  if (radice.length < minimoFuzzy) return false;
  for (const l of [radice.length - 1, radice.length, radice.length + 1]) {
    if (parola.length >= l && distanza(parola.slice(0, l), radice) <= 1) return true;
  }
  return false;
}

function parolaCorrisponde(parola, modello, minimoFuzzy) {
  const stella = modello.indexOf('*');
  if (stella < 0) return parolaUguale(parola, modello, minimoFuzzy);
  const radice = modello.slice(0, stella);
  const finale = modello.slice(stella + 1);
  if (finale && !(parola.endsWith(finale) && parola.length > radice.length + finale.length - 1)) return false;
  return iniziaCon(finale ? parola.slice(0, parola.length - finale.length) : parola, radice, minimoFuzzy);
}

function compila(voce) {
  const parole = voce.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/);
  return {
    parole,
    // Le frasi di più parole danno contesto: si ammette un errore già da 5 lettere.
    minimoFuzzy: parole.length > 1 ? 5 : 6,
    compatta: parole.length > 1 && !voce.includes('*') ? parole.join('') : null,
  };
}

function trovaInLista(parole, compatto, lista) {
  for (const voce of lista) {
    // Parole attaccate per errore: "farlafinita".
    if (voce.compatta && voce.compatta.length >= 10 && compatto.includes(voce.compatta)) return true;
    for (let i = 0; i + voce.parole.length <= parole.length; i++) {
      if (voce.parole.every((m, k) => parolaCorrisponde(parole[i + k], m, voce.minimoFuzzy))) return true;
    }
  }
  return false;
}

// ---- Dati identificativi (LUC-8 §2.3) ----

const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const LINK = /(https?:\/\/|www\.)\S+|\b[a-z0-9][a-z0-9-]*\.(it|com|net|org|eu|info|io|me|ly|gl|app|site|shop|store)\b/i;
const TELEFONO = /(?:\+|00)?\d(?:[\s.\-/]?\d){8,12}/;
const PAROLE_NON_NOMI = new Set(['primaria', 'elementare', 'elementari', 'media', 'medie', 'secondaria', 'statale',
  'paritaria', 'comprensivo', 'italiano', 'matematica', 'inglese', 'sostegno', 'storia', 'scienze', 'musica', 'religione',
  'dsa', 'pdp', 'asl', 'npia', 'lu', 'lucciola', 'prima', 'seconda', 'terza', 'quarta', 'quinta']);
// Le parole chiave valgono con qualsiasi maiuscola ("Mia figlia", "SCUOLA"); il nome che segue deve iniziare
// con la maiuscola, quindi il resto dell'espressione non può usare il flag "i".
const ci = (parole) => parole.split('|').map((p) => [...p].map((c) => (/\p{L}/u.test(c) ? `[${c}${c.toUpperCase()}]` : c)).join('')).join('|');
const NOME = "(\\p{Lu}[\\p{Ll}'’]+)";
const SCUOLA_NOME = new RegExp(
  `(?<![\\p{L}])(?:${ci('scuola|scuole|maestra|maestre|maestro|istituto|plesso|prof|professore|professoressa|insegnante|liceo|comprensivo|classe|sezione')})` +
  `\\s+(?:(?:${ci('di|del|della|dello|delle|la|il|signora|signor|elementare|media|primaria|statale|comprensivo|paritaria')})\\s+){0,3}${NOME}`, 'gu');
const FIGLIO_NOME = new RegExp(
  `(?<![\\p{L}])(?:${ci('mio figlio|mia figlia|mio bimbo|mia bimba|mio nipote|mia nipote|si chiama')})\\s+${NOME}`, 'gu');

function trovaNomi(testo, regex) {
  for (const m of testo.matchAll(regex)) {
    if (!PAROLE_NON_NOMI.has(m[1].toLowerCase())) return true;
  }
  return false;
}

export function datiIdentificativi(testo) {
  const trovati = [];
  if (EMAIL.test(testo)) trovati.push('email');
  if (LINK.test(testo.replace(EMAIL, ' '))) trovati.push('link');
  if (TELEFONO.test(testo)) trovati.push('telefono');
  if (trovaNomi(testo, SCUOLA_NOME) || trovaNomi(testo, FIGLIO_NOME)) trovati.push('nome');
  return trovati;
}

// Copre email, link, telefoni e nomi trovati dal filtro con "[…]" (feedback dei genitori visto dal team prodotto, FB9).
export function copriDati(testo) {
  const g = (re) => new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
  const nome = (m, n) => (PAROLE_NON_NOMI.has(n.toLowerCase()) ? m : m.slice(0, m.length - n.length) + '[…]');
  return testo
    .replace(g(EMAIL), '[…]')
    .replace(g(LINK), '[…]')
    .replace(g(TELEFONO), '[…]')
    .replace(SCUOLA_NOME, nome)
    .replace(FIGLIO_NOME, nome);
}

// Filtro con le liste date: {lista_a: [...], lista_b: [...]}. Le liste in uso stanno nel database
// (modificabili dal pannello, §2) e partono da config/liste-filtro.json.
// Risultato: cosa ha trovato, mai il testo trovato (non si copia nel registro).
export function creaFiltro(liste) {
  const listaA = liste.lista_a.map(compila);
  const listaB = liste.lista_b.map(compila);
  return (...testi) => {
    const testo = testi.filter(Boolean).join('\n');
    const parole = normalizza(testo);
    const compatto = parole.join('');
    return {
      privacy: datiIdentificativi(testo),
      listaA: trovaInLista(parole, compatto, listaA),
      listaB: trovaInLista(parole, compatto, listaB),
    };
  };
}

// Lista senza tolleranza per gli errori di battitura (insulti e spam della moderazione IA, LUC-196):
// con un errore ammesso "stupido" troverebbe "stupito". Restituisce (testo) → true se una voce c'è.
export function creaListaEsatta(voci) {
  const lista = voci.map((v) => ({ ...compila(v), minimoFuzzy: Infinity }));
  return (testo) => {
    const parole = normalizza(testo);
    return trovaInLista(parole, parole.join(''), lista);
  };
}

// Una voce delle liste: lettere (anche accentate), spazi, apostrofo e '*' per le radici. Niente numeri né simboli.
export function voceValida(voce) {
  if (typeof voce !== 'string') return null;
  const v = voce.trim().toLowerCase().replace(/\s+/g, ' ');
  if (v.length < 2 || v.length > 80 || !/^[\p{Ll}' *]+$/u.test(v) || /^\*|\*\*/.test(v)) return null;
  // una radice deve avere almeno 3 lettere prima di '*', altrimenti trova troppe parole
  if (v.split(' ').some((p) => p.includes('*') && p.indexOf('*') < 3)) return null;
  return v;
}

export const LISTE_INIZIALI = { versione: LISTE.versione, lista_a: LISTE.lista_a, lista_b: LISTE.lista_b };
export const analizza = creaFiltro(LISTE_INIZIALI);
